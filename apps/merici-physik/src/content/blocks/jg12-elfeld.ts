// Jahrgang 12, Kapitel 1 „Elektrisches Feld“, Abschnitte 1.1 bis 1.5 (Katalog docs/physik/plan/KATALOG-JG12-13.md, Block-IDs elfeld-*).
// Alle Blöcke haben drei Stufen; Rechenblöcke nutzen das Rechenschema ggfra (Formeln ohne Naturkonstanten) oder `rechnen` (mit Konstanten).
// Hilfsmittel: Stufen mit Naturkonstanten und krummen Zahlen sind „WTR“ (tools-table.ts), Herleitungen und Umstellungen ohne Rechner.
import type { BlockDef, KraftSzene, Rng, Step } from "../types";
import { bildGap, richtungGap } from "../physik/feldcheck";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { steigungFlaeche, type SteigungFlaecheSpec } from "../physik/steigungFlaeche";
import { intro, step, tabelle, wahl, zahlGap } from "../physik/formatkit";
import { gleichungMath } from "../physik/formelLatex";
import type { FeldQuelle } from "../types";
import {
  R, between, block, fragen, gg, pick, pickN, rechnen, rund, sg, shuffled, umrechnenSchritt,
  type Frage, type Gen, type Rel,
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

const E16 = sg(1.6e-19, "C", "e", 2);

const ladungStrom1: Gen = (rng) => {
  const g = pick(rng, GERAETE);
  const I = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
  const t = pick(rng, [2, 4, 5, 6, 8, 10, 12, 20, 30]);
  return gg(rng, {
    rel: R.QIT, ziel: "Q", vals: { I: [I, "A"], t: [t, "s"] }, stufe: 1, einheit: "C", context: g,
    aufgabe: `Durch ${g} fließt eine Stromstärke von ${sg(I, "A")}. Wie viel Ladung fließt in ${sg(t, "s")} durch das Gerät?`,
    antwort: "In dieser Zeit fließt eine Ladung von {wert}.",
    zusammen: false, antwortsatz: false,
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
  const vorzeichen = (negativ: boolean): Step => step("Welches Vorzeichen hat die Ladung?", [wahl(rng,
    negativ ? "Negativ, weil Elektronen im Überschuss sind." : "Positiv, weil Elektronen fehlen.",
    negativ
      ? [{ text: "Positiv, weil Protonen die größere Ladung haben.", grund: "Protonen und Elektronen tragen den gleichen Ladungsbetrag. Entscheidend ist, welche Teilchen überwiegen." }, { text: "Neutral, weil sich die Ladungen ausgleichen.", grund: "Die Anzahl der Elektronen und Protonen ist hier nicht gleich." }, { text: "Das Vorzeichen lässt sich ohne die Masse nicht bestimmen.", grund: "Für das Vorzeichen zählt nur, ob Elektronen oder Protonen überwiegen." }]
      : [{ text: "Negativ, weil Elektronen die kleinere Masse haben.", grund: "Die Masse entscheidet nicht über das Vorzeichen, sondern der Überschuss oder Mangel an Elektronen." }, { text: "Neutral, weil sich die Ladungen ausgleichen.", grund: "Es fehlen Elektronen, deshalb überwiegt die positive Ladung der Protonen." }, { text: "Positiv, weil Elektronen zugeflossen sind.", grund: "Bei einem Elektronenmangel ist die Ladung positiv, nicht durch zugeflossene Elektronen." }])],
    "Überwiegen Elektronen, ist die Ladung negativ. Fehlen Elektronen, ist sie positiv.",
    negativ ? "Es sind mehr Elektronen als Protonen vorhanden: Die Ladung ist negativ." : "Es fehlen Elektronen: Die positive Ladung der Protonen überwiegt.");
  if (variante === 1) {
    const N = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
    const Q = rund(N * 0.16, 3);
    return {
      context: "Elementarladungen zählen", intro: intro(`Auf ${sache} sitzen ${N} Milliarden überschüssige Elektronen. Die Elementarladung ist ${E16}.`),
      steps: [step("Wie groß ist der Betrag der Ladung? Gib sie in Nanocoulomb an. Runde auf 3 gültige Ziffern.", [{ t: "groesse", draw: { gap: "groesse", answer: Q, unit: "nC", unitMode: "any", relTolerance: 0.02, label: "$Q =$", units: ["nC", "µC", "pC", "C"] } }],
        "Die Ladung ist die Anzahl der Elektronen mal die Ladung eines Elektrons. Eine Milliarde sind $10^{9}$ Stück.",
        `$Q = N \\cdot e$ ergibt ${sg(Q, "nC", "Q")}.`),
        vorzeichen(true)],
    };
  }
  const nC = pick(rng, [0.8, 1.6, 3.2, 4.8, 8, 16]);
  const N = nC / 0.16;
  return {
    context: "Elementarladungen zählen", intro: intro(`Auf ${sache} sitzt eine Ladung vom Betrag ${sg(nC, "nC", "Q")}. Die Elementarladung ist ${E16}.`),
    steps: [step("Wie viele Elementarladungen sind das? Gib die Anzahl in Milliarden an.", [{ t: "text", parts: ["$N =$ ", { gap: "number", answer: rund(N, 3), decimal: true, relTolerance: 0.03, unit: "Milliarden" }] }],
      "Teile die Gesamtladung durch die Ladung einer Elementarladung. Rechne vorher in Coulomb um.",
      `$N = \\frac{Q}{e}$ ergibt ${String(rund(N, 3)).replace(".", ",")} Milliarden.`),
      vorzeichen(false)],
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
      rel: R.QIT, ziel: "I", vals: { Q: [Q, "C"], t: [t, "ms"] }, stufe: 3, einheit: "A", units: ["A", "kA", "mA", "C"], context: "Blitz",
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
    ergebnis: { symbol: "Q", name: "Ladung", einheit: a.qe, units: [a.qe, "C", "V"].filter((u, i, l) => l.indexOf(u) === i) },
    deutung: {
      richtig: "Die Fläche ist die Ladung, die in dieser Zeit durch den Leiter geflossen ist.",
      falsch: [
        { text: "Die Fläche ist die Spannung am Leiter.", grund: "Die Fläche entsteht aus Stromstärke mal Zeit. Das ergibt eine Ladung, keine Spannung." },
        { text: "Die Fläche ist der Widerstand des Leiters, weil die Ladung dort gebremst wird.", grund: "Der Widerstand folgt aus Spannung und Stromstärke, nicht aus der Fläche im Strom-Zeit-Diagramm." },
        { text: "Die Fläche ist die größte Stromstärke.", grund: "Die größte Stromstärke liest du an der höchsten Stelle ab, nicht als Fläche." },
      ],
    },
    ...(stufe === 3 ? { mittel: { symbol: "I_m", name: "mittlere Stromstärke", einheit: a.ye } } : {}),
  };
  const r = steigungFlaeche(spec, rng);
  if (stufe === 1) {
    const form = r.gesamtForm === "rechteck" ? "Der Strom ist während der Zeit konstant." : "Der Strom steigt gleichmäßig an und fällt am Ende steil auf null.";
    r.intro = intro(`Das Diagramm zeigt die Stromstärke durch ${gerät}. ${form}`);
  }
  return { intro: r.intro, steps: r.steps, context: gerät };
};

// ---- elfeld-influenz
const INFL_1: Frage[] = [
  { f: "Ein Körper enthält $2{,}0 \\cdot 10^{13}$ Elektronen und $1{,}8 \\cdot 10^{13}$ Protonen. Wie ist er geladen?", r: "Negativ, denn es überwiegen $2{,}0 \\cdot 10^{12}$ Elektronen.", w: [{ text: "Positiv, denn die Protonen tragen die größere Einzelladung.", grund: "Proton und Elektron tragen den gleichen Ladungsbetrag $e$. Entscheidend ist nur, welches Teilchen überwiegt." }, { text: "Neutral, denn die beiden Zahlen unterscheiden sich nur wenig.", grund: "Der Unterschied von $2{,}0 \\cdot 10^{12}$ Teilchen ist groß genug: Der Körper ist nicht neutral." }, { text: "Negativ, denn Elektronen sind leichter als Protonen und überwiegen deshalb.", grund: "Die Masse entscheidet nicht über das Vorzeichen, sondern der Überschuss an Elektronen." }], h: "Zähle den Unterschied zwischen Elektronen und Protonen. Welches Teilchen überwiegt?", e: "Es sind $2{,}0 \\cdot 10^{12}$ Elektronen mehr als Protonen. Ein Elektron trägt die Ladung $-e$, also ist der Körper negativ geladen." },
  { f: "Ein Körper gibt $4{,}0 \\cdot 10^{12}$ Elektronen ab. Wie ist er danach geladen?", r: "Positiv, denn es fehlen Elektronen.", w: [{ text: "Negativ, denn es sind Elektronen weggegangen.", grund: "Wer Elektronen abgibt, gibt negative Ladung ab. Übrig bleibt ein Überschuss an Protonen." }, { text: "Neutral, denn die Protonen bleiben unverändert.", grund: "Die Protonen bleiben, aber die Elektronen fehlen. Die Ladungen gleichen sich deshalb nicht mehr aus." }, { text: "Positiv, denn es sind Protonen zugeflossen.", grund: "Bei Reibung gehen Elektronen über, nicht Protonen. Die Protonen bleiben im Körper." }], h: "Elektronen tragen negative Ladung. Was bleibt übrig, wenn sie fehlen?", e: "Dem Körper fehlen $4{,}0 \\cdot 10^{12}$ Elektronen. Die positiven Protonen überwiegen: Er ist positiv geladen." },
  { f: "Zwei gleiche Metallkugeln tragen die Ladungen $+3\\,\\mathsf{nC}$ und $-3\\,\\mathsf{nC}$. Sie berühren sich kurz und werden wieder getrennt. Wie sind sie danach geladen?", r: "Beide sind neutral, die Ladungen gleichen sich aus.", w: [{ text: "Beide sind positiv, die negative Ladung ist verschwunden.", grund: "Ladung verschwindet nicht. Die Elektronen der negativen Kugel gleichen die positive Ladung der anderen aus." }, { text: "Die positive Kugel bleibt positiv, die negative bleibt negativ.", grund: "Bei Berührung können Elektronen übergehen. Die Ladungen verteilen sich neu." }, { text: "Beide sind negativ, weil Elektronen beweglich sind.", grund: "Die positive Kugel nimmt Elektronen auf, bis beide Kugeln gleich geladen sind." }], h: "Bei Berührung verteilt sich die Gesamtladung. Wie groß ist sie hier?", e: "Die Gesamtladung ist $+3\\,\\mathsf{nC} + (-3\\,\\mathsf{nC}) = 0$. Beide Kugeln sind danach neutral." },
  { f: "Warum ist die Ladung eines Körpers immer ein ganzzahliges Vielfaches der Elementarladung $e$?", r: "Weil Ladung nur als Elektronen und Protonen vorkommt, jedes mit der Ladung $\\pm e$.", w: [{ text: "Weil man Ladung beliebig teilen kann und $e$ nur eine bequeme, frei gewählte Einheit ist.", grund: "Ladung ist gequantelt: Es gibt keine halben Elektronen. $e$ ist keine frei gewählte Einheit." }, { text: "Weil jedes Atom genau ein Elektron und ein Proton besitzt.", grund: "Atome haben viele Elektronen und Protonen. Die Gesamtladung ist trotzdem ein Vielfaches von $e$." }, { text: "Weil die Masse eines Elektrons ein Vielfaches der Protonenmasse ist.", grund: "Die Ladung hängt nicht von der Masse ab. Entscheidend ist die Anzahl der Ladungsträger." }], h: "Aus welchen geladenen Teilchen besteht Materie, und welche Ladung trägt jedes?", e: "Elektronen tragen $-e$, Protonen $+e$. Jede Ladung ist deshalb ein ganzzahliges Vielfaches von $e$." },
  { f: "Ein Tropfen trägt die Ladung $-1{,}6 \\cdot 10^{-18}\\,\\mathsf{C}$. Wie viele überschüssige Elektronen sind das?", r: "10 Elektronen.", w: [{ text: "1 Elektron.", grund: "$1{,}6 \\cdot 10^{-18}\\,\\mathsf{C}$ ist zehnmal so groß wie die Elementarladung $1{,}6 \\cdot 10^{-19}\\,\\mathsf{C}$." }, { text: "100 Elektronen.", grund: "Teile die Ladung durch $e$: $1{,}6 \\cdot 10^{-18} : 1{,}6 \\cdot 10^{-19} = 10$." }, { text: "Das lässt sich ohne die Masse des Tropfens nicht sagen.", grund: "Für die Anzahl der Elektronen brauchst du nur die Ladung und die Elementarladung." }], h: "Teile die Ladung des Tropfens durch die Elementarladung.", e: "$N = \\frac{1{,}6 \\cdot 10^{-18}\\,\\mathsf{C}}{1{,}6 \\cdot 10^{-19}\\,\\mathsf{C}} = 10$. Es sind 10 überschüssige Elektronen." },
  { f: "Ein positiv geladener Körper wird mit einem neutralen Körper berührt. Welche Ladungen gehen über?", r: "Elektronen vom neutralen zum positiven Körper.", w: [{ text: "Protonen vom positiven zum neutralen Körper.", grund: "In festen Körpern sind Protonen gebunden. Beweglich sind die Elektronen." }, { text: "Elektronen vom positiven zum neutralen Körper.", grund: "Der positive Körper zieht Elektronen an, er gibt sie nicht ab." }, { text: "Es gehen keine Ladungen über, weil der neutrale Körper neutral ist.", grund: "Neutral heißt nur, dass sich positive und negative Ladung ausgleichen. Elektronen können trotzdem übergehen." }], h: "Welche Ladungsträger sind in einem festen Körper beweglich?", e: "Der positive Körper zieht Elektronen aus dem neutralen Körper an. Nach dem Ausgleich ist der neutrale Körper positiv." },
  { f: "Beim Reiben eines Stabes mit einem Tuch bleibt die Gesamtladung von Stab und Tuch null. Warum?", r: "Elektronen werden nur übertragen, nicht erzeugt oder vernichtet.", w: [{ text: "Weil die Reibung keine Ladungen trennen kann.", grund: "Die Reibung trennt Ladungen sehr wohl: Elektronen gehen vom einen Körper auf den anderen über." }, { text: "Weil beide Körper vorher neutral waren und auch nach dem Reiben neutral bleiben.", grund: "Die Körper sind danach entgegengesetzt geladen, nur die Summe bleibt null." }, { text: "Weil sich die Ladungen sofort wieder ausgleichen.", grund: "Die Ladungen bleiben getrennt, solange die Körper sich nicht berühren." }], h: "Woher kommen die Elektronen auf dem einen Körper?", e: "Ladungserhaltung: Die Elektronen fehlen dem einen Körper und sind beim anderen. Die Summe bleibt null." },
  { f: "Ein Körper hat die Ladung $+4{,}8 \\cdot 10^{-19}\\,\\mathsf{C}$. Wie viele Elektronen fehlen ihm?", r: "Es fehlen 3 Elektronen.", w: [{ text: "Es fehlen 5 Elektronen.", grund: "Teile $4{,}8 \\cdot 10^{-19}\\,\\mathsf{C}$ durch $1{,}6 \\cdot 10^{-19}\\,\\mathsf{C}$: Das ergibt 3, nicht 5." }, { text: "Es sind 3 Elektronen zu viel.", grund: "Ein Überschuss an Elektronen würde eine negative Ladung ergeben. Hier ist die Ladung positiv." }, { text: "Es fehlen 48 Elektronen.", grund: "Achte auf die Zehnerpotenzen: $4{,}8 \\cdot 10^{-19}$ ist nur wenig größer als $e$." }], h: "Teile die Ladung durch die Elementarladung. Positiv bedeutet, dass Elektronen fehlen.", e: "$4{,}8 \\cdot 10^{-19} : 1{,}6 \\cdot 10^{-19} = 3$. Es fehlen 3 Elektronen." },
];
const INFL_2: Frage[] = [
  { f: "Ein positiv geladener Stab wird einer ungeladenen Metallkugel auf einem Isolierfuß genähert, ohne sie zu berühren. Was geschieht in der Kugel?", r: "Elektronen wandern zur Seite des Stabes: Dort ist die Kugel negativ, auf der abgewandten Seite positiv.", w: [{ text: "Elektronen wandern von dem Stab weg, weil er sie abstößt: Die Seite am Stab ist dann positiv geladen.", grund: "Der positive Stab zieht Elektronen an. Sie wandern zu ihm hin, nicht von ihm weg." }, { text: "Die Kugel wird insgesamt positiv geladen.", grund: "Bei Influenz wird nur Ladung verschoben. Die Gesamtladung der Kugel bleibt null." }, { text: "Es passiert nichts, weil die Kugel neutral ist.", grund: "Im Metall sind Elektronen frei beweglich. Sie reagieren auch dann, wenn die Kugel insgesamt neutral ist." }], h: "Gegensätzliche Ladungen ziehen sich an. Die Elektronen in Metall sind frei beweglich.", e: "Die frei beweglichen Elektronen werden vom positiven Stab angezogen und wandern zu ihm hin. Die Kugel bleibt insgesamt neutral." },
  { f: "Ein negativ geladener Stab wird einer ungeladenen Metallkugel genähert, ohne sie zu berühren. Wie ist die Ladung auf der Kugel verteilt?", r: "Die Seite am Stab ist positiv, die abgewandte Seite negativ.", w: [{ text: "Die Seite am Stab ist negativ, die abgewandte Seite dagegen positiv geladen.", grund: "Der negative Stab stößt Elektronen ab. Sie wandern auf die abgewandte Seite." }, { text: "Die ganze Kugel ist negativ.", grund: "Die Kugel bleibt insgesamt neutral. Nur die Verteilung ändert sich." }, { text: "Die Ladung bleibt gleichmäßig verteilt.", grund: "Das Feld des Stabes verschiebt die Elektronen. Die Verteilung wird ungleichmäßig." }], h: "Der negative Stab stößt Elektronen ab.", e: "Der Stab drückt die Elektronen auf die abgewandte Seite. Dort sitzt ein Überschuss, an der nahen Seite fehlen Elektronen." },
  { f: "Ein negativ geladener Stab wird an die Kugel eines Elektroskops gehalten, ohne sie zu berühren. Der Zeiger schlägt aus. Warum?", r: "Elektronen werden zum Zeiger und zum Stiel gedrückt, beide sind danach gleichnamig geladen und stoßen sich ab.", w: [{ text: "Der Stab gibt Elektronen an den Zeiger ab.", grund: "Der Stab berührt das Elektroskop nicht. Es findet Influenz statt, kein Ladungsübergang." }, { text: "Protonen wandern aus der Kugel in den Zeiger, weil der negative Stab sie abstößt, und laden den Zeiger positiv auf.", grund: "In Metall sind Protonen gebunden. Beweglich sind nur die Elektronen." }, { text: "Der Zeiger wird vom Stab angezogen.", grund: "Der Stab ist weit von Zeiger und Stiel entfernt. Der Ausschlag entsteht durch die Abstoßung gleichnamiger Ladungen." }], h: "Der Stab berührt das Elektroskop nicht. Welche Ladungen im Metall sind frei beweglich?", e: "Die Elektronen werden vom negativen Stab abgestoßen und wandern in Stiel und Zeiger. Gleichnamige Ladungen stoßen sich ab." },
  { f: "Ein negativ geladener Stab wird an die Kugel eines Elektroskops gehalten, ohne sie zu berühren. Der Zeiger schlägt aus. Danach wird der Stab weit weggenommen. Was zeigt das Elektroskop?", r: "Der Zeiger fällt zurück, weil die Elektronen sich wieder gleichmäßig verteilen.", w: [{ text: "Der Zeiger bleibt ausgeschlagen.", grund: "Ohne den Stab verschwindet die Verschiebung. Die Elektronen verteilen sich wieder gleichmäßig." }, { text: "Der Zeiger schlägt nun nach der anderen Seite aus, weil die Ladung umgepolt wurde.", grund: "Das Elektroskop ist insgesamt neutral. Es gibt keinen Ladungsüberschuss, der einen Ausschlag halten könnte." }, { text: "Das Elektroskop ist jetzt positiv geladen.", grund: "Bei der Influenz wird keine Ladung übertragen. Die Gesamtladung bleibt null." }], h: "Hat sich die Gesamtladung des Elektroskops verändert?", e: "Bei der Influenz wird nur Ladung verschoben. Ohne den Stab verteilen sich die Elektronen wieder, das Elektroskop bleibt neutral." },
  { f: "Ein positiver Stab nähert sich einer Metallkugel. Du erdest die Kugel kurz mit dem Finger, nimmst den Finger weg und danach den Stab. Wie ist die Kugel jetzt geladen?", r: "Negativ, weil beim Erden Elektronen aus der Erde auf die Kugel geflossen sind.", w: [{ text: "Positiv, weil der Stab sie berührt hat.", grund: "Der Stab hat die Kugel nicht berührt. Die Erdung hat Elektronen aus der Erde nachgeliefert." }, { text: "Neutral, weil der Finger die ganze Ladung der Kugel über die Erde abgeleitet hat.", grund: "Der Finger hat Elektronen aus der Erde zugeführt, nicht die Ladung der Kugel abgeleitet." }, { text: "Positiv, weil Elektronen zur Erde geflossen sind.", grund: "Der positive Stab zieht Elektronen an. Sie fließen aus der Erde auf die Kugel, nicht zur Erde." }], h: "Der positive Stab zieht Elektronen an. Die Erde liefert Elektronen nach, solange du die Kugel berührst.", e: "Beim Erden fließen Elektronen aus der Erde auf die Kugel und werden vom Stab festgehalten. Ohne Stab bleibt der Überschuss: Die Kugel ist negativ." },
  { f: "Ein negativer Stab berührt eine Metallkugel. Was bleibt nach der Berührung?", r: "Die Kugel hat Elektronen vom Stab bekommen und ist negativ geladen.", w: [{ text: "Die Kugel ist neutral, weil bei der Berührung nur Ladungen verschoben wurden.", grund: "Bei Berührung gehen Ladungen über. Das ist kein reines Verschieben wie bei der Influenz." }, { text: "Die Kugel ist positiv geladen.", grund: "Der negative Stab gibt Elektronen ab. Die Kugel bekommt dadurch einen Elektronenüberschuss." }, { text: "Der Stab ist danach positiv.", grund: "Der Stab gibt Elektronen ab und bleibt negativ geladen, nur etwas schwächer." }], h: "Bei der Berührung können Ladungen übergehen. Das ist keine Influenz.", e: "Bei Berührung fließen Elektronen auf die Kugel. Die Kugel bleibt auch nach dem Wegnehmen des Stabes geladen." },
  { f: "Ein positiver Stab wird an die Kugel eines Elektroskops gehalten, ohne sie zu berühren. Der Zeiger schlägt aus. Welche Ladungen bewegen sich dabei im Metall?", r: "Elektronen wandern vom Zeiger zur Kugel, Protonen bleiben an ihrem Platz.", w: [{ text: "Protonen wandern von der Kugel in den Zeiger.", grund: "In Metall sind Protonen gebunden. Sie können sich nicht frei bewegen." }, { text: "Elektronen wandern von der Kugel in den Zeiger.", grund: "Der positive Stab zieht Elektronen zur Kugel. Sie wandern also zur Kugel, nicht in den Zeiger." }, { text: "Es bewegen sich keine Ladungen, weil das Metall starr bleibt und nichts leitet.", grund: "Metall ist ein Leiter. Die Elektronen sind frei beweglich und werden vom Stab verschoben." }], h: "Im Metall sind nur die Elektronen frei beweglich. Der positive Stab zieht sie an.", e: "Der positive Stab zieht Elektronen zur Kugel. Im Zeiger fehlen sie dann, deshalb stoßen sich Stiel und Zeiger ab." },
  { f: "Du erdest eine Metallkugel, während ein negativer Stab in der Nähe ist, und entfernst dann zuerst die Erdung und danach den Stab. Wie ist die Kugel geladen?", r: "Positiv, weil beim Erden Elektronen zur Erde abgeflossen sind.", w: [{ text: "Negativ, weil der Stab Elektronen auf die Kugel gedrückt hat.", grund: "Der Stab stößt Elektronen ab. Sie fließen über die Erdung ab, statt auf der Kugel zu bleiben." }, { text: "Neutral, weil die Erde alle Ladung abgeleitet hat.", grund: "Die Erde gleicht nur den Elektronenüberschuss aus. Die positive Ladung der Protonen bleibt." }, { text: "Positiv, weil Protonen aus der Erde auf die Kugel geflossen sind.", grund: "In Metallen und in der Erde sind Elektronen beweglich, nicht Protonen." }], h: "Der negative Stab stößt Elektronen ab. Wohin können sie fließen, solange die Erdung liegt?", e: "Die Elektronen werden vom Stab abgestoßen und fließen über die Erdung ab. Nach dem Entfernen des Stabes bleibt die Kugel positiv." },
];
const INFL_3: Frage[] = [
  { f: "Ein geladener Kamm zieht kleine Papierschnipsel an, die ungeladen sind. Wie lässt sich das mit Elektronen erklären?", r: "Im Papier werden Ladungen verschoben: Die dem Kamm nahe Seite ist ungleichnamig geladen und wird stärker angezogen als die abgewandte abgestoßen.", w: [{ text: "Das Papier gibt Elektronen an den Kamm ab und wird dadurch angezogen, weil es als Leiter die Ladung sofort weitergibt und danach selbst entgegengesetzt geladen ist.", grund: "Papier ist ein Isolator. Elektronen gehen nicht einfach auf den Kamm über." }, { text: "Papier ist ein Leiter, deshalb fließt Ladung auf den Kamm.", grund: "Papier leitet nur schlecht. Die Anziehung entsteht durch eine kleine Verschiebung der Ladung." }, { text: "Der Kamm macht das Papier dauerhaft magnetisch.", grund: "Elektrische Anziehung hat nichts mit Magnetismus zu tun. Die Ladung im Papier wird nur verschoben." }], h: "Die Ladung im Papier ist nicht beweglich wie im Metall, sie lässt sich aber ein wenig verschieben.", e: "Durch die Verschiebung ist die nahe Seite ungleichnamig geladen. Die Anziehung ist stärker, weil die Kraft mit dem Abstand abnimmt." },
  { f: "Beim Reiben eines Stabes mit einem Tuch werden Elektronen übertragen. Welche Aussage über die Gesamtladung von Stab und Tuch ist richtig?", r: "Die Gesamtladung ist weiterhin null: Elektronen wurden nur vom einen zum anderen Körper übertragen.", w: [{ text: "Die Gesamtladung ist größer geworden, weil beim Reiben ständig neue Ladung erzeugt und auf die Körper verteilt wird.", grund: "Ladung kann nicht erzeugt werden. Beim Reiben werden nur Elektronen getrennt und übertragen." }, { text: "Die Gesamtladung ist kleiner geworden, weil Ladung verschwindet.", grund: "Ladung verschwindet nicht. Die fehlenden Elektronen sind auf dem anderen Körper." }, { text: "Die Gesamtladung hängt davon ab, wie lange man reibt.", grund: "Länger reiben bedeutet mehr getrennte Ladung, aber die Summe bleibt null." }], h: "Überlege, woher die Elektronen auf dem einen Körper kommen.", e: "Ladung wird nie erzeugt oder vernichtet, nur getrennt. Die Summe der Ladungen bleibt erhalten." },
  { f: "Ein Elektroskop wird mit einem geladenen Stab berührt und bleibt danach ausgeschlagen. Der Stab war positiv. Was hat sich im Elektroskop verändert?", r: "Dem Elektroskop fehlen Elektronen, sie sind auf den Stab übergegangen.", w: [{ text: "Dem Elektroskop sind Protonen vom Stab zugeflossen, weil der Stab sie abgibt.", grund: "Protonen sind in festen Körpern gebunden. Nur Elektronen können übergehen." }, { text: "Das Elektroskop hat zusätzliche Elektronen.", grund: "Der positive Stab zieht Elektronen an. Das Elektroskop gibt Elektronen ab, es bekommt keine." }, { text: "Die Ladung im Elektroskop wurde nur verschoben.", grund: "Bei Berührung findet ein Ladungsübergang statt. Es ist keine reine Influenz." }], h: "In Metall sind nur die Elektronen beweglich, nie die Protonen.", e: "Bei Berührung fließen Elektronen vom Elektroskop zum positiven Stab. Das Elektroskop ist dann positiv geladen." },
  { f: "Warum kann man mit Influenz einen Körper aufladen, ohne dass der geladene Stab Ladung abgibt?", r: "Durch Erden fließen Elektronen zu oder ab, während der Stab die Ladung im Körper verschiebt. Der Stab behält seine Ladung.", w: [{ text: "Der Stab überträgt seine Ladung über die Luft auf das Papier, weil die Luft zwischen Kamm und Papier den Strom leitet.", grund: "Luft leitet sehr schlecht. Die Ladung gelangt über die Erdung auf den Körper, nicht über die Luft." }, { text: "Bei Influenz entsteht Ladung aus dem Nichts.", grund: "Ladung entsteht nicht. Die Elektronen kommen aus der Erde oder fließen dorthin ab." }, { text: "Der Körper nimmt die Protonen des Stabes auf.", grund: "Protonen sind gebunden. Der Körper bekommt Elektronen oder gibt sie ab." }], h: "Beim Erden ist der Körper kurz mit der Erde verbunden, die viele Elektronen abgeben oder aufnehmen kann.", e: "Der geladene Stab verschiebt die Ladung, die Erdung lässt Elektronen abfließen oder nachströmen. Danach bleibt die Ladung ohne den Stab." },
  { f: "Zwei gleiche Metallkugeln auf Isolierfüßen berühren sich. Ein positiver Stab nähert sich der linken Kugel, dann werden die Kugeln getrennt, danach wird der Stab entfernt. Wie sind die Kugeln geladen?", r: "Die linke Kugel ist negativ, die rechte positiv.", w: [{ text: "Beide Kugeln sind positiv.", grund: "Der Stab zieht Elektronen nach links. Die linke Kugel bekommt einen Überschuss, die rechte einen Mangel." }, { text: "Beide Kugeln sind neutral.", grund: "Beim Trennen bleiben die verschobenen Elektronen auf der linken Kugel zurück." }, { text: "Die linke Kugel ist positiv, die rechte Kugel dagegen negativ geladen.", grund: "Der positive Stab zieht Elektronen zur linken Kugel. Sie wird negativ, nicht positiv." }], h: "Der Stab zieht Elektronen zu sich. Beim Trennen bleiben die verschobenen Elektronen, wo sie sind.", e: "Die Elektronen wandern zur linken Kugel. Nach dem Trennen bleibt sie mit Elektronenüberschuss zurück, der rechten fehlen Elektronen." },
  { f: "Ein Auto lädt sich auf dem Weg auf und zieht beim Aussteigen einen Funken. Was ist die beste Erklärung?", r: "Durch Reibung wurden Elektronen übertragen; beim Berühren gleichen sich die Ladungen über die Hand mit einem Funken aus.", w: [{ text: "Das Auto erzeugt durch die Reibung dauernd neue Ladung, die sich beim Aussteigen über die Hand wieder entlädt und den Funken auslöst.", grund: "Ladung entsteht nicht. Durch Reibung wird sie nur getrennt und beim Berühren ausgeglichen." }, { text: "Die Protonen des Autos fließen durch den Körper ab.", grund: "In Metall sind Elektronen beweglich. Protonen bleiben im Material." }, { text: "Der Funke kommt aus der Batterie.", grund: "Die Batterie liefert Strom im geschlossenen Kreis. Der Funke entsteht durch Ladungsausgleich der Karosserie." }], h: "Wo ist ein Überschuss, wo ein Mangel an Elektronen?", e: "Ladungen werden durch Reibung getrennt. Beim Berühren gleichen sich die Ladungen aus, bei hoher Spannung als Funke." },
  { f: "Warum endet ein Blitzableiter in einer Spitze?", r: "An der Spitze ist das Feld besonders stark; dort werden Ladungen aus der Luft abgeleitet, bevor ein Blitz entsteht.", w: [{ text: "Weil Metall an einer Spitze besonders gut isoliert.", grund: "Metall leitet gut, es isoliert nicht. Die Spitze sammelt die Ladung auf kleiner Fläche." }, { text: "Weil die Spitze den Blitzstrom in Wärme umwandelt.", grund: "Die Spitze leitet den Strom ab. Sie verhindert Blitze nicht durch Umwandlung in Wärme." }, { text: "Weil sich an der Spitze keine Ladungen sammeln können und das Feld dort deshalb besonders schwach bleibt, sodass kein Blitz entsteht.", grund: "An einer Spitze sammelt sich die Ladung sogar besonders dicht. Deshalb ist das Feld dort stark." }], h: "An einer Spitze ist die Ladung auf eine kleine Fläche verteilt. Was folgt daraus für das Feld?", e: "An der Spitze ist das Feld stark. Ladungen aus der Luft werden dort abgeleitet, deshalb entsteht seltener ein Blitz." },
  { f: "Ein geladener Ballon haftet an einer neutralen Wand. Warum fällt er nicht sofort herunter?", r: "Die Wand wird durch Influenz entgegengesetzt geladen; die Anziehung hält den Ballon fest.", w: [{ text: "Die Wand überträgt ihre Ladung sofort auf den Ballon.", grund: "Die Wand ist ein Isolator. Die Ladung wird nur verschoben, nicht übertragen." }, { text: "Der Ballon gibt seine Ladung an die Luft ab und bleibt allein durch die Reibung an der Wand hängen.", grund: "Die Haftung kommt von der elektrischen Anziehung, nicht von der Reibung." }, { text: "Die Wand ist immer gleich geladen wie der Ballon.", grund: "Bei gleicher Ladung würden sich Ballon und Wand abstoßen. Die nahe Seite wird entgegengesetzt geladen." }], h: "Im Isolierstoff der Wand können sich Ladungen ein wenig verschieben.", e: "Die nahe Wandseite wird entgegengesetzt geladen. Die Anziehung ist stärker als die Abstoßung der übrigen Wand." },
];

const bloeckeA: BlockDef[] = [
  block("elfeld-ladung-strom", ladungStrom1, ladungStrom2, ladungStrom3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-ladung-flaeche", ladungFlaeche(1), ladungFlaeche(2), ladungFlaeche(3), { 1: "wtr", 2: "wtr", 3: "wtr" }),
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
  { f: "Zwei positive Punktladungen gleicher Größe stehen nebeneinander. Was gilt genau in der Mitte zwischen ihnen?", situation: "Die Feldlinien zweier gleich großer positiver Ladungen:", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "+"] } }], r: "Die Feldstärke ist 0, weil sich die beiden Felder genau aufheben.", w: [{ text: "Die Feldstärke ist dort am größten, weil beide Felder in dieselbe Richtung zeigen.", grund: "In der Mitte zeigen die Felder der beiden Ladungen in entgegengesetzte Richtungen. Sie heben sich auf." }, { text: "Die Feldlinien verlaufen dort von links nach rechts.", grund: "In der Mitte ist die Summe der Felder null. Dort gibt es keine Feldlinie mit einer Vorzugsrichtung." }, { text: "Dort endet eine Feldlinie, weil die Ladung fehlt.", grund: "Feldlinien enden an negativen Ladungen. In der Mitte zwischen zwei positiven Ladungen endet keine." }], h: "Betrachte die Richtung jedes Einzelfeldes im Mittelpunkt. Beide Ladungen sind gleich groß.", e: "Die Einzelfelder sind in der Mitte gleich groß und entgegengesetzt gerichtet. Ihre Summe ist null: ein neutraler Punkt." },
  { f: "Wo ist die Feldstärke zwischen den beiden Ladungen am größten?", situation: "Eine positive und eine negative Ladung gleicher Größe bilden einen Dipol.", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "In der Nähe der Ladungen, wo die Feldlinien am dichtesten liegen.", w: [{ text: "In der Mitte zwischen den Ladungen.", grund: "In der Mitte ist der Abstand zu beiden Ladungen am größten. Dort liegen die Feldlinien weiter auseinander." }, { text: "Weit entfernt von beiden Ladungen.", grund: "Mit dem Abstand werden die Felder beider Ladungen schwächer. Die Feldlinien liegen dort weit auseinander." }, { text: "Überall gleich, weil die Ladungen gleich groß sind und sich die Felder ausgleichen.", grund: "Die Feldstärke nimmt mit dem Abstand ab. Sie ist nicht überall gleich." }], h: "Je dichter die Feldlinien liegen, desto stärker ist das Feld.", e: "Die Linien liegen nahe den Ladungen am dichtesten. Dort ist die Feldstärke am größten und nimmt nach außen ab." },
  { f: "Was sagt der Abstand der Feldlinien in diesem Bild?", situation: "Das Bild zeigt die Feldlinien einer einzelnen positiven Punktladung.", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+"] } }], r: "Je weiter die Linien auseinanderliegen, desto schwächer ist das Feld.", w: [{ text: "Je weiter die Linien auseinanderliegen, desto stärker ist das Feld an dieser Stelle.", grund: "Dichter liegende Linien bedeuten ein stärkeres Feld. Auseinanderliegende Linien zeigen ein schwächeres Feld." }, { text: "Der Abstand der Linien sagt nichts über die Feldstärke.", grund: "Die Liniendichte ist gerade das Bild für die Feldstärke." }, { text: "Die Linien liegen überall gleich weit auseinander.", grund: "Bei einer Punktladung gehen die Linien nach außen auseinander." }], h: "Je dichter die Feldlinien, desto stärker das Feld.", e: "Bei einer Punktladung gehen die Linien nach außen auseinander. Mit dem Abstand von der Ladung nimmt die Feldstärke ab." },
  { f: "Wie sieht das Feld zwischen den Platten aus?", situation: "Zwei parallele, entgegengesetzt geladene Platten:", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Es ist homogen: Die Linien sind parallel, die Feldstärke überall gleich.", w: [{ text: "Es ist am stärksten an der positiven Platte, weil dort die Feldlinien beginnen.", grund: "Zwischen großen Platten ist das Feld homogen. Es ist nicht an einer Platte stärker." }, { text: "Es ist in der Mitte null.", grund: "Die Felder beider Platten zeigen zwischen den Platten in dieselbe Richtung. Sie heben sich dort nicht auf." }, { text: "Die Feldlinien kreuzen sich in der Mitte.", grund: "Feldlinien schneiden sich nie. An jedem Ort hat das Feld genau eine Richtung." }], h: "Betrachte den Abstand der Linien an verschiedenen Stellen zwischen den Platten.", e: "Parallele Linien im gleichen Abstand bedeuten ein homogenes Feld: überall gleich stark und gleich gerichtet." },
  { f: "Zwei Feldlinien dürfen sich nie schneiden. Warum nicht?", r: "Am Schnittpunkt hätte das Feld zwei verschiedene Richtungen, die Kraft auf die Probeladung wäre nicht eindeutig.", w: [{ text: "Sonst wäre die Feldstärke dort unendlich groß.", grund: "Ein Schnittpunkt würde zwei Richtungen bedeuten. Mit der Größe der Feldstärke hat das nichts zu tun." }, { text: "Feldlinien sind nur Linien im Bild und können sich deshalb nicht überlagern, weil sie sonst keine eindeutige Richtung mehr hätten.", grund: "Feldlinien sind nur ein Bild. Der Grund liegt in der eindeutigen Richtung des Feldes an jedem Ort." }, { text: "Sonst würde die Ladung dort verschwinden.", grund: "Am Schnittpunkt verschwindet keine Ladung. Die Richtung des Feldes wäre nur nicht mehr eindeutig." }], h: "Die Feldlinie gibt die Richtung der Kraft an. Wie viele Richtungen kann die Kraft an einem Ort haben?", e: "An jedem Ort hat das Feld genau eine Richtung. Darum schneiden sich Feldlinien nie." },
  { f: "Zwei negative Punktladungen gleicher Größe stehen nebeneinander. In welche Richtung zeigt das Feld knapp neben der linken Ladung auf der linken Seite?", situation: "Die Feldlinien zweier gleich großer negativer Ladungen:", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["-", "-"] } }], r: "Zur linken Ladung hin, denn Feldlinien enden an negativen Ladungen.", w: [{ text: "Von der linken Ladung weg, nach links, weil beide Ladungen gleichnamig sind.", grund: "Feldlinien beginnen an positiven Ladungen und enden an negativen. Bei einer negativen Ladung zeigen sie zu ihr hin." }, { text: "Nach rechts, zur anderen Ladung.", grund: "Links von der linken Ladung wirkt vor allem ihre eigene Anziehung. Das Feld zeigt zu ihr hin." }, { text: "Es gibt dort kein Feld.", grund: "Das Feld einer Punktladung reicht nach außen. Links von der Ladung ist es vorhanden." }], h: "Feldlinien zeigen die Richtung der Kraft auf eine positive Probeladung.", e: "Eine positive Probeladung wird von der negativen Ladung angezogen: Das Feld zeigt zur Ladung hin." },
  { f: "Eine positive und eine negative Punktladung gleicher Größe stehen nebeneinander. Wie verlaufen die Feldlinien auf der Verbindungslinie zwischen ihnen?", situation: "Die Feldlinien eines Dipols aus positiver und negativer Ladung:", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "Von der positiven zur negativen Ladung.", w: [{ text: "Von der negativen zur positiven Ladung.", grund: "Feldlinien zeigen die Richtung der Kraft auf eine positive Probeladung: von plus nach minus." }, { text: "Von beiden Ladungen nach außen weg.", grund: "Bei ungleichnamigen Ladungen laufen die Linien von der positiven zur negativen, nicht nach außen." }, { text: "Sie verlaufen im Kreis um beide Ladungen.", grund: "Elektrische Feldlinien beginnen und enden an Ladungen. Sie bilden keine geschlossenen Kreise." }], h: "Feldlinien beginnen an positiven Ladungen und enden an negativen.", e: "Auf der Verbindungslinie zeigen beide Einzelfelder in dieselbe Richtung: von der positiven zur negativen Ladung." },
  { f: "Zwei positive Punktladungen gleicher Größe stehen nebeneinander. Wie verlaufen die Feldlinien auf der Verbindungslinie zwischen ihnen?", situation: "Die Feldlinien zweier gleich großer positiver Ladungen:", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "+"] } }], r: "Von der Mitte weg zu beiden Ladungen hin.", w: [{ text: "Von der einen Ladung zur anderen, weil die Feldlinien dort durchlaufen.", grund: "Bei zwei positiven Ladungen gibt es keine negative Ladung, an der die Linien enden könnten." }, { text: "Sie verlaufen alle nach rechts.", grund: "Die Anordnung ist symmetrisch. Die Linien laufen nach beiden Seiten auseinander." }, { text: "Sie kreuzen sich in der Mitte.", grund: "In der Mitte heben sich die Felder auf. Dort kreuzen sich keine Feldlinien." }], h: "Feldlinien beginnen an positiven Ladungen und zeigen von ihnen weg.", e: "Beide Ladungen stoßen eine positive Probeladung ab. Auf der Verbindungslinie zeigen die Feldlinien von der Mitte weg zu den Ladungen hin." },
];

// ---- elfeld-definition
const ctxQ = ["Metallkugel", "kleine Kugel", "geladene Kugel", "Probeladung"];
const defE1: Gen = (rng) => {
  const F = pick(rng, [2, 3, 4, 6, 8, 12, 15, 20]);
  const qq = pick(rng, [1, 2, 3, 4, 5]);
  return gg(rng, {
    rel: R.EFQ, ziel: "E", vals: { F: [F, "mN"], q: [qq, "µC"] }, stufe: 1, einheit: "N/C", units: ["N/C", "V/m", "N", "C"], context: "E aus F und q", namen: { q: "Probeladung" },
    aufgabe: `Auf eine ${pick(rng, ctxQ)} mit der Ladung ${sg(qq, "µC", "q")} wirkt in einem elektrischen Feld die Kraft ${sg(F, "mN", "F")}. Wie groß ist die elektrische Feldstärke an diesem Ort?`,
    antwort: "Die Feldstärke beträgt {wert}.",
    zusammen: true, antwortsatz: false,
  });
};

const defE2: Gen = (rng) => {
  const E = pick(rng, [2, 4, 5, 10, 20, 40]);
  const qq = pick(rng, [1, 2, 4, 5, 10]);
  const neg = rng() < 0.5;
  const r = rechnen(rng, {
    stufe: 2, rel: R.EFQ, ziel: "F", context: "Kraft im Feld",
    vals: { E: [E, "kV/m"], q: [qq, "nC"] }, einheit: "µN", units: ["µN", "N", "mN", "N/C"], relTol: 0.02,
    aufgabe: `In einem homogenen Feld der Stärke ${sg(E, "kV/m", "E")} zeigt die Feldrichtung nach rechts. Eine ${neg ? "negative" : "positive"} Ladung ${sg(qq, "nC", "q")} befindet sich im Feld. Wie groß ist die Kraft auf sie?`,
  });
  const richtig = neg ? "nach links, entgegen der Feldrichtung" : "nach rechts, in Feldrichtung";
  const falsch = neg ? "nach rechts, in Feldrichtung" : "nach links, entgegen der Feldrichtung";
  r.steps.push(step("In welche Richtung zeigt die Kraft auf die Ladung?", [wahl(rng, richtig, [
    { text: falsch, grund: neg ? "Eine negative Ladung wird entgegen der Feldrichtung beschleunigt." : "Eine positive Ladung wird in Feldrichtung beschleunigt." },
    { text: "nach oben, senkrecht zum Feld, weil die Kraft dorthin zeigt", grund: "Die Kraft wirkt längs der Feldlinien, nicht senkrecht dazu." },
    { text: "Es wirkt keine Kraft.", grund: "Die Ladung befindet sich im Feld, also wirkt die Kraft $F = E \\cdot q$." },
  ])],
    "Die Feldrichtung ist die Richtung der Kraft auf eine positive Ladung. Wie ist das bei einer negativen?",
    neg ? "Auf eine negative Ladung wirkt die Kraft entgegen der Feldrichtung." : "Auf eine positive Ladung wirkt die Kraft in Feldrichtung."));
  return r;
};

const defE3: Gen = (rng) => {
  const E = pick(rng, [2000, 3000, 4000, 5000]); // N/C
  const q1 = pick(rng, [1, 2]);
  const q2 = q1 * pick(rng, [5, 10]);
  const E2 = rund(E * pick(rng, [0.7, 0.8, 1.2, 1.3]), 3);
  const F1 = E * q1 * 1e-9 * 1e6, F2 = E2 * q2 * 1e-9 * 1e6; // µN
  const ort = pick(rng, ["zwischen den Platten eines Kondensators", "in der Nähe einer geladenen Kugel", "im Feld einer Metallplatte"]);
  return {
    context: "Probekörper", intro: intro(`Du misst ${ort} die Feldstärke mit zwei Probekörpern. Der kleine Probekörper trägt ${sg(q1, "nC", "q_1")} und erfährt die Kraft ${sg(rund(F1, 3), "µN", "F_1")}. Der große Probekörper trägt ${sg(q2, "nC", "q_2")} und erfährt die Kraft ${sg(rund(F2, 3), "µN", "F_2")}.`),
    steps: [
      step("Berechne aus beiden Messungen die Feldstärke. Runde auf 3 gültige Ziffern.", [
        { t: "groesse", draw: { gap: "groesse", answer: rund(F1 / q1, 3), unit: "kN/C", unitMode: "any", relTolerance: 0.02, label: "$E_{1} =$", units: ["kN/C", "N/C", "kV/m", "µN"] } },
        { t: "groesse", draw: { gap: "groesse", answer: rund(F2 / q2, 3), unit: "kN/C", unitMode: "any", relTolerance: 0.02, label: "$E_{2} =$", units: ["kN/C", "N/C", "kV/m", "µN"] } },
      ], `Die Feldstärke ist die Kraft je Ladung: ${gleichungMath(R.EFQ!.gl, R.EFQ!.sym)}.`, `$E_{1} = \\frac{F_{1}}{q_{1}}$ ergibt ${sg(rund(F1 / q1, 3), "kN/C")}, $E_{2} = \\frac{F_{2}}{q_{2}}$ ergibt ${sg(rund(F2 / q2, 3), "kN/C")}.`),
      step("Die beiden Werte sind verschieden. Welche Erklärung stimmt?", [wahl(rng,
        "Der Wert mit der kleineren Probeladung ist genauer, weil sie das Feld der Quelle weniger stört.",
        [
          { text: "Der Wert mit der größeren Probeladung ist genauer, weil die größere Kraft leichter zu messen ist.", grund: "Eine große Probeladung verschiebt selbst Ladung auf der Quelle und verfälscht das Feld stärker." },
          { text: "Beide Werte sind gleich gut, die Abweichung kommt nur vom Ablesen.", grund: "Die Abweichung ist systematisch: Die Probeladung verändert das Feld der Quelle." },
          { text: "Der Wert mit der größeren Probeladung ist genauer, weil die Feldstärke mit der Ladung wächst.", grund: "Die Feldstärke ist eine Eigenschaft des Ortes. Die Probeladung darf sie nicht verändern." },
        ])],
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
      steigung: { einheit: "µN/nC", units: ["µN/nC", "mN/µC", "N/C", "µN"] },
      ergebnis: { symbol: "E", name: "elektrische Feldstärke", einheit: "kN/C", aus: (m) => m, formel: "$E = m$" },
      deutung: {
        frage: "Was bedeutet die Steigung der Ausgleichsgeraden im Diagramm der Kraft gegen die Ladung?",
        richtig: "Die Steigung ist die elektrische Feldstärke: Sie sagt, wie viel Kraft je Ladung wirkt.",
        falsch: ["Die Steigung ist die Spannung zwischen den Platten, weil die Ladung dort getrennt und verschoben wird.", "Die Steigung ist die Ladung der Quelle.", "Die Steigung ist der Abstand zur Quelle."],
      },
    },
  };
}
const feldMessen = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const E = pick(rng, [2, 3, 4, 5, 6]);
  const { spec, ort } = feldReihe(rng, stufe, E);
  const a = messreihe(spec, rng);
  const steps = [...a.steps];
  if (stufe === 3) {
    const faktor = pick(rng, [0.5, 0.75, 1.5, 2]);
    const EB = rund(E * faktor, 3);
    const qB = pick(rng, [2, 4, 5]);
    const FB = rund(EB * qB, 3);
    steps.push(step(
      `An einem zweiten Ort B misst du mit einem Probekörper der Ladung ${sg(qB, "nC", "q")} die Kraft ${sg(FB, "µN", "F")}. Berechne die Feldstärke an Ort B.`,
      [{ t: "groesse", draw: { gap: "groesse", answer: EB, unit: "kN/C", unitMode: "any", relTolerance: 0.02, label: "$E_{\\mathrm{B}} =$", units: ["kN/C", "N/C", "µN", "nC"] } }],
      "Die Feldstärke ist die Kraft je Ladung. Rechne $\\frac{F}{q}$.", `$E_{\\mathrm{B}} = \\frac{F}{q}$ ergibt ${sg(EB, "kN/C", "E_B")}.`));
  }
  void ort;
  return { intro: a.intro, steps, context: spec.aufgabe.includes("Platten") ? "Platten" : "Kugel" };
};

// ---- elfeld-faraday
const FARADAY_1: Frage[] = [
  { f: "Welche Aussage über den Faraday’schen Käfig stimmt?", r: "Im Inneren eines geschlossenen Metallkäfigs ist das äußere Feld abgeschirmt.", w: [{ text: "Im Inneren des Käfigs ist das Feld doppelt so stark wie außen, weil sich die Felder addieren.", grund: "Die Felder heben sich im Inneren auf. Sie addieren sich nicht." }, { text: "Der Käfig schirmt nur Magnetfelder ab, elektrische Felder dringen ungehindert ein.", grund: "Ein Faraday’scher Käfig schirmt gerade elektrische Felder ab. Magnetfelder werden davon nicht erfasst." }, { text: "Der Käfig muss aus Kunststoff sein, weil Kunststoff die Feldlinien besonders gut isoliert.", grund: "Kunststoff ist ein Isolator. Für die Abschirmung braucht man einen Leiter mit beweglichen Elektronen." }], h: "Überlege, was mit einem äußeren Feld im Inneren eines Metallkäfigs geschieht.", e: "Im Inneren eines geschlossenen Metallkäfigs ist das äußere elektrische Feld null." },
  { f: "Ein Käfig aus Metallgitter steht in einem elektrischen Feld. Wo ist das Feld null?", r: "Im Inneren des Käfigs.", w: [{ text: "Nur an den Stäben des Käfigs, weil dort die Ladung sitzt.", grund: "An den Stäben sitzt die Ladung, aber das Feld ist dort nicht null. Im Inneren heben sich die Felder auf." }, { text: "Direkt außen am Käfig, weil das Metall das Feld zurückwirft.", grund: "Außen ist das äußere Feld weiterhin vorhanden. Abgeschirmt ist nur das Innere." }, { text: "Nirgends, das Feld geht durch die Maschen hindurch.", grund: "Bei kleinen Maschen dringt das Feld nur ein kleines Stück ein. Im Inneren ist es null." }], h: "Der Käfig ist ein Leiter.", e: "Im Inneren eines Leiterkäfigs gibt es kein äußeres Feld." },
  { f: "Wahr oder falsch? Der Käfig schützt nur, wenn er vollständig aus Vollblech besteht.", r: "Falsch: Auch ein Gitter mit kleinen Maschen schirmt gut ab.", w: [{ text: "Wahr: Jedes Loch lässt das Feld ungehindert bis in die Mitte hinein.", grund: "Bei kleinen Maschen dringt das Feld nur bis knapp hinter die Maschen. Die Mitte bleibt feldfrei." }, { text: "Wahr: Ein Gitter schirmt nie ab, nur Vollblech wirkt.", grund: "Ein Gitter mit Maschen klein gegen die Wellenlänge wirkt fast wie Vollblech." }, { text: "Falsch: Der Käfig schirmt grundsätzlich nichts ab.", grund: "Ein geschlossener Leiter schirmt ab. Das gilt auch für ein feinmaschiges Gitter." }], h: "Bei kleinen Maschen dringt das Feld nur ein winziges Stück ein.", e: "Ein Gitter mit kleinen Maschen wirkt nahezu wie Vollmetall." },
  { f: "Der Käfig selbst wird im Feld geladen. Welche Aussage stimmt?", r: "Die Ladungen sitzen nur auf der Außenseite des Käfigs.", w: [{ text: "Die Ladungen verteilen sich gleichmäßig im gesamten Inneren des Käfigs.", grund: "Im Inneren eines Leiters ist das Feld null. Dort sitzt keine überschüssige Ladung." }, { text: "Die Ladungen sammeln sich alle in der Mitte des Käfigs.", grund: "Gleichnamige Ladungen stoßen sich ab und gehen so weit wie möglich nach außen." }, { text: "Es entsteht keine Ladung auf dem Käfig, weil er geschlossen ist.", grund: "Die Ladung sitzt auf der Außenseite. Geschlossen zu sein verhindert das nicht." }], h: "Gleichnamige Ladungen stoßen sich ab und wollen möglichst weit voneinander weg.", e: "Auf einem geladenen Leiter sitzt die Ladung außen." },
  { f: "Wahr oder falsch? Eine Person im Käfig spürt ein starkes äußeres Feld, weil sie die Käfigstäbe berührt.", r: "Falsch: Im Inneren ist das äußere Feld null. Deshalb passiert nichts.", w: [{ text: "Wahr: Die Stäbe leiten das Feld bis in das Innere des Käfigs.", grund: "Die Stäbe leiten die Ladung, nicht das äußere Feld. Im Inneren heben sich die Felder auf." }, { text: "Wahr: Das Feld ist im Inneren stärker als außen, weil es sich dort staut.", grund: "Das Feld wird nicht gestaut. Im Inneren ist es null." }, { text: "Falsch: Der Käfig ist zu klein, um eine Person zu schützen.", grund: "Die Größe spielt keine Rolle. Entscheidend ist der geschlossene leitende Mantel." }], h: "Die Ladung fließt auf der Außenseite des Käfigs.", e: "Das Innere ist feldfrei, deshalb spürt man dort nichts." },
  { f: "Welcher Stoff ist für einen Faraday’schen Käfig geeignet?", r: "Ein elektrischer Leiter, zum Beispiel Kupfer oder Aluminium.", w: [{ text: "Ein Isolator, zum Beispiel Glas oder trockenes Holz, weil er die Feldlinien festhält.", grund: "In einem Isolator sind keine Ladungen frei beweglich. Es entsteht kein Gegenfeld." }, { text: "Ein Magnet, weil er die Feldlinien an sich zieht.", grund: "Magnetismus und elektrische Abschirmung sind verschiedene Erscheinungen." }, { text: "Jedes Material, nur die Dicke der Wand zählt.", grund: "Ohne bewegliche Ladungen schirmt auch eine dicke Wand nicht ab." }], h: "Ladungen müssen sich im Material verschieben können.", e: "Nur in einem Leiter sind Ladungen frei beweglich, nur dann wird das Feld im Inneren aufgehoben." },
  { f: "Ein geschlossener Metallkäfig steht in einem äußeren Feld. Das äußere Feld wird doppelt so stark. Was geschieht im Inneren?", r: "Das Feld bleibt dort null. Die Oberflächenladungen verteilen sich dabei neu.", w: [{ text: "Das Feld im Inneren wird ebenfalls doppelt so stark wie vorher.", grund: "Die Oberflächenladungen verschieben sich so, dass das Gegenfeld zum neuen äußeren Feld passt." }, { text: "Das Feld im Inneren wird halb so stark wie das äußere Feld.", grund: "Im Inneren heben sich äußeres Feld und Gegenfeld vollständig auf." }, { text: "Im Inneren bleibt das Feld null. Das gilt aber nur, wenn der Käfig zusätzlich geerdet ist.", grund: "Ein geschlossener Leiter schirmt auch ohne Erdung ab. Die Erdung ist dafür nicht nötig." }], h: "Was machen die beweglichen Elektronen, wenn das äußere Feld stärker wird?", e: "Die Elektronen verschieben sich weiter, bis das Gegenfeld das stärkere äußere Feld aufhebt. Im Inneren bleibt das Feld null." },
  { f: "Warum schützt ein Faraday’scher Käfig auch dann, wenn er eine kleine Öffnung hat?", r: "Weil das Feld nur ein kleines Stück durch die Öffnung dringt und dahinter schnell schwächer wird.", w: [{ text: "Weil die Öffnung das Feld vollständig in den Käfig hineinlässt.", grund: "Durch eine kleine Öffnung dringt das Feld nur in die Nähe der Öffnung. Das Innere bleibt weitgehend feldfrei." }, { text: "Weil die Öffnung das äußere Feld verstärkt und nach außen lenkt.", grund: "Die Öffnung lenkt das Feld nicht nach außen. Sie lässt es nur ein kleines Stück eindringen." }, { text: "Weil der Käfig dann kein geschlossener Leiter mehr ist und das äußere Feld ungehindert eindringt.", grund: "Der Käfig bleibt ein Leiter. Gerade die beweglichen Ladungen sorgen für die Abschirmung." }], h: "Vergleiche die Öffnung mit der Größe des Käfigs.", e: "Eine kleine Öffnung stört die Abschirmung nur in ihrer Nähe. Der größte Teil des Inneren bleibt feldfrei." },
];
const FARADAY_2: Frage[] = [
  { f: "Warum ist das Innere eines Metallkäfigs im äußeren Feld feldfrei?", r: "Die freien Elektronen verschieben sich, bis ihr Gegenfeld das äußere Feld im Inneren genau aufhebt.", w: [{ text: "Das äußere Feld wird vom Metall zurückgeworfen wie Licht von einem Spiegel.", grund: "Das Metall reflektiert das Feld nicht. Die Elektronen erzeugen ein Gegenfeld." }, { text: "Das Metall zieht alle Feldlinien an sich und leitet sie in den Boden.", grund: "Der Käfig muss nicht geerdet sein. Die Abschirmung entsteht durch die verschobenen Ladungen." }, { text: "Im Metall gibt es keine freien Elektronen, die vom äußeren Feld beeinflusst werden und ein Gegenfeld aufbauen könnten.", grund: "Metall hat viele frei bewegliche Elektronen. Gerade sie erzeugen das Gegenfeld." }], h: "Denke an Influenz: Was geschieht mit beweglichen Ladungen in einem Feld?", e: "Die Ladungen verschieben sich so lange, bis das Gegenfeld das äußere Feld im Inneren aufhebt (Superposition)." },
  { f: "Wie entsteht beim Faraday’schen Käfig das Gegenfeld?", r: "Durch die Ladungen auf der Käfigoberfläche, die durch Influenz getrennt wurden.", w: [{ text: "Durch Protonen, die sich im Metall frei verschieben.", grund: "In Metall sind Protonen gebunden. Beweglich sind die Elektronen." }, { text: "Durch den Strom, der dauernd durch den Käfig zur Erde fließt und dort verschwindet.", grund: "Ein geschlossener Käfig schirmt auch ohne Erdung ab. Es muss kein Strom zur Erde fließen." }, { text: "Durch die Magnetfeldlinien der Erde.", grund: "Das Erdmagnetfeld hat mit der elektrischen Abschirmung nichts zu tun." }], h: "Welche Ladungen sind im Metall beweglich?", e: "Die Elektronen werden verschoben: An der einen Seite überwiegen sie, an der anderen fehlen sie. Diese Oberflächenladungen erzeugen das Gegenfeld." },
  { f: "Das Feld im Inneren ist die Summe aus dem äußeren Feld und dem Feld der Oberflächenladungen. Was gilt für die Summe?", r: "Die Summe ist null.", w: [{ text: "Die Summe ist doppelt so groß wie das äußere Feld.", grund: "Die beiden Felder zeigen im Inneren in entgegengesetzte Richtungen. Sie addieren sich nicht." }, { text: "Die Summe ist halb so groß wie das äußere Feld.", grund: "Das Gegenfeld ist genauso groß wie das äußere Feld, nicht halb so groß." }, { text: "Die Summe ist gleich dem äußeren Feld.", grund: "Das Gegenfeld wirkt dem äußeren Feld entgegen. Wie groß ist dann die Summe im Inneren?" }], h: "Beide Felder haben im Inneren entgegengesetzte Richtung.", e: "Die beiden Felder sind gleich groß und entgegengesetzt gerichtet. Ihre Überlagerung ergibt null." },
  { f: "Bis wann bewegen sich die Elektronen im Käfig, nachdem ein äußeres Feld eingeschaltet wurde?", r: "Bis im Inneren keine Kraft mehr auf sie wirkt.", w: [{ text: "Dauerhaft, solange das äußere Feld anliegt.", grund: "Nach dem Einschwingen sind die Elektronen zwar verschoben, sie bewegen sich aber nicht weiter." }, { text: "Bis alle Elektronen den Käfig verlassen haben und nichts mehr übrig ist.", grund: "Der Käfig ist geschlossen, die Elektronen bleiben im Metall." }, { text: "Bis das äußere Feld wieder abgeschaltet wird.", grund: "Die Bewegung endet schon, sobald das Gegenfeld das äußere Feld im Inneren aufhebt." }], h: "Welche Kraft wirkt im Gleichgewicht noch auf die freien Elektronen?", e: "Die Elektronen bewegen sich, bis die resultierende Kraft null ist. Dann herrscht Gleichgewicht, und das Innere ist feldfrei." },
  { f: "Auf welcher Grundlage beruht der Faraday’sche Käfig?", r: "Auf der Beweglichkeit der Ladungen im Leiter und auf der Superposition von Feldern.", w: [{ text: "Auf der Anziehung zwischen dem Metall des Käfigs und den Magneten in der Umgebung des Käfigs.", grund: "Der Käfig nutzt keine magnetische Anziehung, sondern bewegliche Ladungen im Leiter." }, { text: "Auf der Isolierung gegen Spannung.", grund: "Metall isoliert nicht. Die Abschirmung entsteht durch die verschobenen Ladungen." }, { text: "Auf der Erwärmung des Metalls im Feld.", grund: "Die Erwärmung ist keine Voraussetzung. Entscheidend ist die Verschiebung der Elektronen." }], h: "Es geht um Ladungen im Leiter und um die Überlagerung von Feldern.", e: "Die Ladungen im Leiter verschieben sich. Das Feld der verschobenen Ladungen überlagert sich mit dem äußeren Feld und hebt es im Inneren auf." },
  { f: "Welche Rolle spielt die Erdung eines Faraday’schen Käfigs?", r: "Sie ist für die Abschirmung nicht nötig, kann aber überschüssige Ladung abführen.", w: [{ text: "Ohne Erdung schirmt der Käfig überhaupt nicht ab, weil die Ladung dann nicht abfließen kann.", grund: "Ein geschlossener Leiter schirmt auch ohne Erdung ab. Die Erdung ist nur für die Ladungsableitung nützlich." }, { text: "Die Erdung verstärkt das äußere Feld im Inneren.", grund: "Die Erdung verändert das Feld im Inneren nicht. Es bleibt null." }, { text: "Die Erdung macht den Käfig zu einem Isolator.", grund: "Die Erdung ändert nichts am Leitermaterial. Der Käfig bleibt ein Leiter." }], h: "Schirmt ein geschlossener Leiter auch ohne Verbindung zur Erde ab?", e: "Die Abschirmung entsteht durch die Oberflächenladungen. Die Erdung ist für den Schutz nicht erforderlich, sie leitet nur Ladung ab." },
  { f: "Ein Käfig aus Metallgitter hat Maschen, die viel kleiner sind als die Wellenlänge eines Störfeldes. Wie wirkt er?", r: "Er schirmt das Störfeld fast so gut ab wie ein geschlossenes Blech.", w: [{ text: "Er lässt das Störfeld ungehindert durch, weil er Löcher hat.", grund: "Entscheidend ist die Maschenweite im Vergleich zur Wellenlänge. Kleine Maschen schirmen gut ab." }, { text: "Er verstärkt das Störfeld, weil die Stäbe als Antennen wirken.", grund: "Ein feines Gitter verstärkt das Feld nicht. Es wirkt wie eine leitende Fläche." }, { text: "Er schirmt nur dann ab, wenn die Maschen größer als die Wellenlänge sind.", grund: "Umgekehrt: Die Maschen müssen kleiner als die Wellenlänge sein." }], h: "Vergleiche die Maschenweite mit der Wellenlänge.", e: "Bei Maschen klein gegen die Wellenlänge dringt kaum Feld ein. Der Käfig schirmt fast wie Vollblech ab." },
  { f: "Warum ist im Inneren eines Käfigs aus einem Isolator kein Feldschutz zu erwarten?", r: "Weil im Isolator keine freien Ladungen sind, die ein Gegenfeld aufbauen könnten.", w: [{ text: "Weil ein Isolator das äußere Feld besonders stark verstärkt und in das Innere leitet.", grund: "Ein Isolator verstärkt das Feld nicht. Es fehlen nur die beweglichen Ladungen für das Gegenfeld." }, { text: "Weil ein Isolator immer geerdet ist.", grund: "Die Erdung hat mit dem Material zu tun, nicht mit der Abschirmung durch Ladungsverschiebung." }, { text: "Weil ein Isolator das Feld sofort in Wärme umwandelt.", grund: "Im Isolator wird das Feld nicht umgewandelt. Es fehlt das Gegenfeld der freien Ladungen." }], h: "Welche Ladungen können sich in einem Isolator frei bewegen?", e: "Im Isolator sind die Ladungen gebunden. Es entsteht kein Gegenfeld, deshalb wird das äußere Feld nicht aufgehoben." },
];
const FARADAY_3: Frage[] = [
  { f: "Bei einem Gewitter sitzt du im Auto mit Metallkarosserie. Wie ist das einzuordnen?", r: "Du bist weitgehend geschützt: Das Auto wirkt wie ein Faraday’scher Käfig, der Blitzstrom fließt außen herum.", w: [{ text: "Du bist nicht geschützt, weil die Reifen aus Gummi sind und den Blitzstrom nicht sicher in den Boden ableiten können.", grund: "Die Reifen sind für den Schutz nicht entscheidend. Die Metallkarosserie bildet den Käfig." }, { text: "Du bist nur geschützt, wenn alle Fenster offen sind und der Strom entweichen kann.", grund: "Offene Fenster schwächen den Schutz. Geschlossene Scheiben und die Karosserie bilden den Käfig." }, { text: "Du bist geschützt, weil das Auto den Blitz anzieht und im Inneren speichert.", grund: "Das Auto speichert den Blitz nicht. Der Strom fließt über die Außenhaut ab." }], h: "Die Karosserie ist ein geschlossener Leiter.", e: "Der Strom fließt über die Außenhaut, im Inneren bleibt das Feld klein." },
  { f: "Warum ist das Kabel einer Antenne (Koaxialkabel) von einem Geflecht aus Kupfer umgeben?", r: "Das Geflecht schirmt das innere Signal von äußeren Störfeldern ab.", w: [{ text: "Das Geflecht erhöht die Spannung im Kabel und verstärkt das Signal.", grund: "Das Geflecht verstärkt das Signal nicht. Es hält äußere Störfelder vom Innenleiter fern." }, { text: "Das Geflecht macht das Kabel biegsamer, mehr nicht.", grund: "Die Biegsamkeit ist kein Grund für das Geflecht. Es dient der Abschirmung." }, { text: "Das Geflecht soll das Kabel kühlen, damit es nicht zu warm wird.", grund: "Kühlung ist hier nicht die Aufgabe. Das Geflecht wirkt als Faraday’scher Käfig." }], h: "Das Geflecht umschließt den Innenleiter vollständig.", e: "Das Geflecht wirkt wie ein Faraday’scher Käfig: Äußere Störfelder erreichen den Innenleiter nicht." },
  { f: "Warum hat die Tür eines Mikrowellenherds ein feines Metallgitter?", r: "Das Gitter schirmt die Strahlung ab, die Wellen sind länger als die Maschen. Man sieht trotzdem hinein.", w: [{ text: "Das Gitter erzeugt die Mikrowellen und verteilt sie im Garraum.", grund: "Die Mikrowellen entstehen im Magnetron, nicht im Türgitter." }, { text: "Das Gitter dient nur als Griff an der Tür und hat keine Funktion für die Strahlung im Inneren des Garraums.", grund: "Das Gitter schirmt die Strahlung ab. Es ist kein reiner Griff." }, { text: "Das Gitter kühlt die Speisen, damit sie nicht zu heiß werden.", grund: "Das Gitter kühlt nicht. Es hält die Mikrowellen im Garraum." }], h: "Die Maschen sind viel kleiner als die Wellenlänge.", e: "Ein Gitter mit Maschen deutlich kleiner als die Wellenlänge schirmt ab und lässt trotzdem Licht durch." },
  { f: "Im Aufzug (Metallkabine) ist der Handy-Empfang oft schlecht. Warum?", r: "Die Metallkabine schirmt elektromagnetische Wellen weitgehend ab, ähnlich einem Faraday’schen Käfig.", w: [{ text: "Im Aufzug gibt es keine Luft, deshalb können sich die elektromagnetischen Wellen dort nicht ausbreiten.", grund: "Auch ohne Luft breiten sich elektromagnetische Wellen aus. Die Metallwände schirmen sie ab." }, { text: "Das Metall sendet eigene Wellen aus und stört den Empfang.", grund: "Das Metall sendet keine Wellen aus. Es schirmt die Wellen von außen ab." }, { text: "Die Wellen werden vom Seil des Aufzugs verschluckt.", grund: "Das Seil ist zu dünn, um den Empfang zu erklären. Die Kabinenwände schirmen ab." }], h: "Denke an die Wände der Kabine.", e: "Die leitenden Wände bilden einen Käfig, die Wellen dringen kaum hinein." },
  { f: "Ein Blitz schlägt in ein Flugzeug ein. Warum bleiben die Menschen darin meist unversehrt?", r: "Der Strom fließt über die leitende Außenhaut, im Inneren ist das Feld nahezu null.", w: [{ text: "Der Blitz kann nicht in Flugzeuge einschlagen, weil sie zu hoch fliegen.", grund: "Blitze können Flugzeuge treffen. Die Außenhaut leitet den Strom ab." }, { text: "Die Sitze isolieren die Menschen vom Strom und schützen sie.", grund: "Die Sitze sind nicht der entscheidende Schutz. Die leitende Außenhaut bildet den Käfig." }, { text: "Der Blitzstrom fließt gleichmäßig durch das gesamte Flugzeug, auch durch die Passagiere.", grund: "Der Strom fließt über die Außenhaut. Im Inneren ist das Feld nahezu null." }], h: "Die Außenhaut ist ein geschlossener Leiter.", e: "Die Außenhaut wirkt als Faraday’scher Käfig. Die Ladung bleibt außen." },
  { f: "Ein Käfig hat Maschen von 5 cm. Schirmt er auch Funkwellen mit einer Wellenlänge von 3 cm gut ab?", r: "Nein, die Wellen sind kürzer als die Maschenweite und dringen hindurch.", w: [{ text: "Ja, jeder Käfig schirmt jede Welle unabhängig von ihrer Wellenlänge und der Maschenweite ab.", grund: "Die Maschenweite muss klein gegen die Wellenlänge sein. Bei 5 cm Maschen und 3 cm Wellenlänge dringt die Welle durch." }, { text: "Ja, weil Metall alle Strahlung vollständig reflektiert.", grund: "Metall reflektiert nicht jede Strahlung vollständig. Entscheidend ist das Verhältnis von Maschenweite und Wellenlänge." }, { text: "Nein, weil Metall Funkwellen immer verstärkt.", grund: "Metall verstärkt Funkwellen nicht. Die Wellen kommen durch die zu großen Maschen." }], h: "Die Maschenweite muss klein gegenüber der Wellenlänge sein.", e: "Wellen mit Wellenlänge kleiner als die Maschen kommen durch. Die Abschirmung ist nur für größere Wellenlängen gut." },
  { f: "Warum ist ein Auto mit Metallkarosserie bei Gewitter sicherer als ein Fahrrad?", r: "Die Karosserie bildet einen geschlossenen leitenden Käfig; auf dem Fahrrad fehlt dieser Schutz.", w: [{ text: "Weil das Auto die Reifen gegen den Boden isoliert und der Blitz deshalb nicht in den Innenraum eindringen kann.", grund: "Die Reifen isolieren nur gegen den Boden. Der Schutz kommt von der leitenden Karosserie." }, { text: "Weil ein Fahrrad aus Metall den Blitz besonders stark anzieht und ableitet.", grund: "Ein Fahrrad bietet keinen geschlossenen Käfig. Der Blitz kann durch den Körper fließen." }, { text: "Weil im Auto die Fenster aus Glas sind und Glas den Blitz abhält.", grund: "Glas hält den Blitz nicht ab. Die Metallkarosserie leitet den Strom um das Innere herum." }], h: "Vergleiche die Form von Auto und Fahrrad.", e: "Die geschlossene Metallkarosserie wirkt als Faraday’scher Käfig. Beim Fahrrad fehlt dieser geschlossene Leiter." },
  { f: "Ein Handy in einer geschlossenen Metallhülle bekommt keinen Empfang mehr. Warum?", r: "Die Metallhülle schirmt die Funkwellen ab, ähnlich einem Faraday’schen Käfig.", w: [{ text: "Die Metallhülle saugt die elektrische Energie aus dem Akku.", grund: "Die Hülle entlädt den Akku nicht. Sie hält die Funkwellen von der Antenne fern." }, { text: "Die Metallhülle verstärkt die Funkwellen so stark, dass das Handy übersteuert.", grund: "Die Hülle verstärkt nichts. Sie schirmt die Wellen ab." }, { text: "Das Handy schaltet sich in Metall automatisch aus.", grund: "Das Handy schaltet sich nicht wegen des Metalls aus. Die Antenne empfängt nur keine Wellen mehr." }], h: "Die Hülle umschließt das Handy vollständig.", e: "Die leitende Hülle hält die Funkwellen ab. Das Handy empfängt kein Signal mehr." },
];

bloeckeA.push(
  block("elfeld-feldlinien", feldBild, feldRichtung, (rng) => fragen(rng, FELD_3)),
  block("elfeld-definition", defE1, defE2, defE3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-feldstaerke-messen", feldMessen(1), feldMessen(2), feldMessen(3), { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-faraday", (rng) => fragen(rng, FARADAY_1), (rng) => fragen(rng, FARADAY_2), (rng) => fragen(rng, FARADAY_3)),
);

// ===========================================================================
// 1.3 Das Coulomb’sche Gesetz (nur eA)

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
  const k = pick(rng, ["Zwei kleine Kugeln", "Zwei geladene Metallkugeln", "Zwei Kunststoffkugeln", "Zwei Wattebällchen mit Metallfolie"]);
  return rechnen(rng, {
    stufe: 1, rel: COULOMB, ziel: "F", context: "Coulomb-Kraft",
    vals: { k: KV, Q_1: [Q1, "µC"], Q_2: [Q2, "µC"], r: [r, "m"] }, einheit: "N", units: ["N", "mN", "µN", "kN"],
    aufgabe: `${k} tragen die Ladungen ${sg(Q1, "µC", "Q_1")} und ${sg(Q2, "µC", "Q_2")}. Ihr Abstand beträgt ${sg(r, "m", "r")}. Verwende ${KT.k}. Wie groß ist der Betrag der Kraft zwischen ihnen?`,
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
const faktorText = (f: number): string => ({ 1: "Sie bleibt gleich groß wie vorher.", 4: "Sie wird 4-mal so groß wie vorher.", 0.25: "Sie wird auf ein Viertel verkleinert.", 9: "Sie wird 9-mal so groß wie vorher.", [1 / 9]: "Sie wird auf ein Neuntel verkleinert.", 2: "Sie wird 2-mal so groß wie vorher.", 0.5: "Sie wird halbiert, also halb so groß.", 0.75: "Sie wird auf drei Viertel verkleinert.", 3: "Sie wird 3-mal so groß wie vorher." } as Record<number, string>)[f] ?? `Sie ändert sich um den Faktor ${f}.`;
const faktorGrund = (f: number): string => {
  if (Math.abs(f - 1) < 1e-9) return "Die Änderungen heben sich nur auf, wenn sich Ladungs- und Abstandsfaktor genau ausgleichen. Das ist hier nicht der Fall.";
  if (Math.abs(f - 4) < 1e-9) return "Ein Faktor 4 entsteht nur, wenn der Abstand halbiert wird oder beide Ladungen verdoppelt werden.";
  if (Math.abs(f - 0.25) < 1e-9) return "Ein Viertel entsteht nur, wenn der Abstand verdoppelt wird.";
  if (Math.abs(f - 9) < 1e-9) return "Neun entsteht nur, wenn der Abstand auf ein Drittel verkleinert wird.";
  if (Math.abs(f - 1 / 9) < 1e-9) return "Ein Neuntel entsteht nur, wenn der Abstand verdreifacht wird.";
  if (Math.abs(f - 2) < 1e-9) return "Zwei entsteht nur, wenn eine Ladung verdoppelt wird.";
  if (Math.abs(f - 0.5) < 1e-9) return "Die Hälfte entsteht nur, wenn der Abstand um den Faktor $\\sqrt{2}$ wächst. Hier ändert sich der Abstand anders.";
  if (Math.abs(f - 0.75) < 1e-9) return "Drei Viertel entsteht nur, wenn eine Ladung verdreifacht und der Abstand verdoppelt wird.";
  return "Drei entsteht nur, wenn eine Ladung verdreifacht wird.";
};
const coulombL2: Gen = (rng) => {
  const a = pick(rng, FAKTOREN);
  const alle = [1, 4, 0.25, 9, 1 / 9, 2, 0.5, 0.75, 3];
  const falsch = pickN(rng, alle.filter((x) => Math.abs(x - a.f) > 1e-9), 3).map((x) => ({ text: faktorText(x), grund: faktorGrund(x) }));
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
      step("Welche Bedingung gilt am kräftefreien Punkt?", [wahl(rng, "Am kräftefreien Punkt sind die Beträge der beiden Kräfte gleich groß: $\\frac{Q_{1}}{x^{2}} = \\frac{Q_{2}}{(d - x)^{2}}$.",
        [{ text: "Am kräftefreien Punkt sind die Ladungen gleich groß: $Q_{1} = Q_{2}$, weil sich dann beide Kräfte gegenseitig aufheben und der Punkt in der Mitte liegt.", grund: "Die Ladungen sind verschieden. Kräftefrei heißt hier, dass sich die beiden Kräfte aufheben." }, { text: "Am kräftefreien Punkt sind die Abstände gleich groß: $x = d - x$.", grund: "Gleiche Abstände heben die Kräfte nur bei gleich großen Ladungen auf. Hier sind die Ladungen verschieden." }, { text: "Am kräftefreien Punkt addieren sich die beiden Kräfte zu $2 \\cdot F$.", grund: "Die Kräfte zeigen in entgegengesetzte Richtungen. Kräftefrei ist der Punkt, wenn ihre Summe null ist, nicht $2 \\cdot F$." }])],
        "Auf die dritte Ladung wirken zwei Kräfte in entgegengesetzte Richtungen. Wann ist die Summe null?", "Die Kraft von $Q_{1}$ und die Kraft von $Q_{2}$ müssen gleich groß sein. Der Faktor $k \\cdot q$ kürzt sich weg."),
      step(`Ziehe auf beiden Seiten die Wurzel: $\\frac{x}{d - x} = \\sqrt{\\frac{Q_{1}}{Q_{2}}}$. Wie weit liegt der Punkt von $Q_{1}$ entfernt?`,
        [{ t: "groesse", draw: { gap: "groesse", answer: x, unit: "cm", unitMode: "any", relTolerance: 0.02, label: "$x =$", units: ["cm", "m", "mm", "µm"] } }],
        `Das Verhältnis der Ladungen ist ${n * n}. Bilde daraus die Wurzel, dann fällt das Quadrat weg.`, `$\\sqrt{${n * n}} = ${n}$, also $x = ${n} \\cdot (d - x)$ und $x = \\frac{${n}}{${n + 1}} \\cdot d$. Das ergibt ${sg(x, "cm", "x")}.`),
    ],
  };
};

const REG_STUFEN = { 1: "Modell wählen", 2: "linearisieren", 3: "Exponent" };
void REG_STUFEN;
const regDaten = (rng: Rng, n: number, rs: number[], F0: number): [number, number][] => rs.map((r) => [r, rund(F0 / r ** n * (1 + pick(rng, [-0.02, -0.01, 0, 0.01, 0.02])), 3)] as [number, number]);
const de = (n: number) => String(n).replace(".", ",");
const REG_SAETZE: { rs: number[]; F0: number }[] = [
  ...[1, 2, 3, 4].flatMap((r1) => [144, 288, 576].map((F0) => ({ rs: [r1, 2 * r1, 3 * r1, 4 * r1], F0: F0 * r1 * r1 }))),
  ...[144, 288, 576, 900].map((F0) => ({ rs: [2, 4, 8, 16], F0 })),
  ...[144, 288, 576, 900].map((F0) => ({ rs: [3, 6, 12, 24], F0 })),
];
const coulombRegL1: Gen = (rng) => {
  const { rs, F0 } = pick(rng, REG_SAETZE);
  const dat: [number, number][] = rs.map((r) => [r, rund(F0 / (r * r), 3)]);
  const doppelt = rs.find((r) => rs.includes(2 * r))!;
  return {
    context: "Modell wählen", intro: intro("Du misst die Kraft $F$ zwischen zwei geladenen Kugeln bei verschiedenen Abständen $r$."),
    steps: [step("Welcher Zusammenhang passt zu den Messwerten? Vergleiche, wie sich $F$ ändert, wenn $r$ verdoppelt wird.",
      [tabelle(["Abstand $r$ in cm", "Kraft $F$ in mN"], dat.map(([r, F]) => [[de(r)], [de(F)]])), wahl(rng, "$F$ ist antiproportional zu $r^{2}$.", [{ text: "$F$ ist antiproportional zu $r$, weil die Kraft mit dem Abstand abnimmt.", grund: "Bei doppeltem Abstand wäre die Kraft nur halb so groß. Hier wird sie auf ein Viertel kleiner." }, { text: "$F$ ist proportional zu $r$.", grund: "Die Kraft nimmt ab, wenn der Abstand wächst." }, { text: "$F$ nimmt exponentiell ab.", grund: "Bei einer Exponentialfunktion sinkt die Kraft bei gleichem Zuwachs von $r$ immer um denselben Faktor. Hier gilt eine Potenzfunktion." }])],
      `Doppelter Abstand: um welchen Faktor ändert sich die Kraft? Vergleiche die Zeilen $r = ${doppelt}$ cm und $r = ${2 * doppelt}$ cm.`, "Bei doppeltem Abstand ist die Kraft auf ein Viertel gesunken, bei dreifachem auf ein Neuntel: $F \\sim \\frac{1}{r^{2}}$.")],
  };
};
const REG_L2_SAETZE: { rs: number[]; F0: number }[] = [
  { rs: [2, 3, 4, 6], F0: 144 },
  { rs: [2, 3, 4, 6], F0: 288 },
  { rs: [2, 4, 6, 8], F0: 576 },
  { rs: [3, 4, 6, 12], F0: 576 },
  { rs: [3, 4, 6, 12], F0: 144 },
  { rs: [1, 2, 4, 8], F0: 36 },
  { rs: [5, 10, 15, 20], F0: 2500 },
  { rs: [2, 3, 5, 10], F0: 900 },
];
const coulombRegL2: Gen = (rng) => {
  const { rs, F0 } = pick(rng, REG_L2_SAETZE);
  const dat: [number, number][] = rs.map((r) => [r, rund(F0 / (r * r), 3)]);
  const luecken = pickN(rng, [0, 1, 2, 3], 3);
  return {
    context: "linearisieren", intro: intro("Du vermutest, dass die Kraft $F$ mit $\\frac{1}{r^{2}}$ zusammenhängt. Dazu rechnest du in jeder Zeile das Produkt $F \\cdot r^{2}$ aus."),
    steps: [
      step("Ergänze in der letzten Spalte die fehlenden Werte von $F \\cdot r^{2}$. Gib sie in $\\mathsf{mN \\cdot cm^{2}}$ an.", [tabelle(["Abstand $r$ in cm", "Kraft $F$ in mN", "$F \\cdot r^{2}$ in mN·cm²"], dat.map(([r, F], i) => [[de(r)], [de(F)], luecken.includes(i) ? [zahlGap(rund(F * r * r, 4), { relTolerance: 0.03 })] : [de(rund(F * r * r, 4))]]))],
        "Quadriere den Abstand und multipliziere mit der Kraft.", dat.filter((_, i) => luecken.includes(i)).map(([r, F]) => `$${de(F)} \\cdot ${r}^{2} = ${de(rund(F * r * r, 4))}$`).join("; ") + "."),
      step("Was sagt das Ergebnis über den Zusammenhang?", [wahl(rng, "Das Produkt ist (fast) konstant: $F$ ist antiproportional zu $r^{2}$.", [{ text: "Das Produkt nimmt zu: $F$ ist proportional zu $r$.", grund: "Das Produkt ist nicht gewachsen. Es ist in allen Zeilen ungefähr gleich groß." }, { text: "Das Produkt ist nicht konstant, deshalb gibt es keinen erkennbaren Zusammenhang zwischen Kraft und Abstand.", grund: "Hier ist das Produkt innerhalb der Messgenauigkeit konstant. Genau das bedeutet $F \\sim \\frac{1}{r^{2}}$." }, { text: "Das Produkt ist null. Die Kraft nimmt mit dem Abstand ab.", grund: "Die Kraft wird kleiner, aber nicht null. Das Produkt bleibt konstant." }])],
        "Ist $F \\cdot r^{2}$ immer ungefähr gleich groß?", "Ein konstantes Produkt $F \\cdot r^{2}$ bedeutet $F = \\frac{\\text{konstant}}{r^{2}}$. Trägt man $F$ gegen $\\frac{1}{r^{2}}$ auf, entsteht eine Ursprungsgerade."),
    ],
  };
};
const coulombRegL3: Gen = (rng) => {
  const n = pick(rng, [1, 2, 3, 4]);
  const gesetz = ({ 1: "Eine Größe $X$ nimmt mit dem Abstand $r$ ab.", 2: "Du misst die Kraft zwischen zwei Ladungen.", 3: "Eine Größe $X$ nimmt mit dem Abstand $r$ ab.", 4: "Eine Größe $X$ nimmt mit dem Abstand $r$ ab." } as Record<number, string>)[n]!;
  const F0 = pick(rng, [240, 360, 480, 600]);
  const r1 = pick(rng, [2, 3]);
  const rs = [r1, 2 * r1, 3 * r1, 4 * r1];
  const dat = regDaten(rng, n, rs, F0 * r1 ** n);
  const verh = rund(dat[0]![1] / dat[1]![1], 3);
  const sym = n === 2 ? "F" : "X";
  const name = n === 2 ? "Kraft $F$ in mN" : "Größe $X$ in mN";
  return {
    context: "Exponent", intro: intro(`${gesetz} Es gilt $${sym} \\sim \\frac{1}{r^{n}}$ mit einem unbekannten Exponenten $n$. Bestimme $n$ aus den Messwerten.`),
    steps: [
      step(`Wie viel Mal so groß ist der Wert bei $r = ${r1}$ cm wie bei $r = ${2 * r1}$ cm?`, [tabelle(["Abstand $r$ in cm", name], dat.map(([r, F]) => [[de(r)], [de(F)]])), { t: "text", parts: [`$\\frac{${sym}(${r1}\\,\\mathsf{cm})}{${sym}(${2 * r1}\\,\\mathsf{cm})} =$ `, zahlGap(verh, { relTolerance: 0.1 })] }],
        "Teile den ersten durch den zweiten Wert.", `$\\frac{${de(dat[0]![1])}}{${de(dat[1]![1])}} \\approx ${de(rund(verh, 2))}$`),
      step(`Bei doppeltem Abstand ändert sich der Wert um einen festen Faktor. Welcher Exponent $n$ passt zu $${sym} \\sim \\frac{1}{r^{n}}$?`, [wahl(rng, `$n = ${n}$`, [1, 2, 3, 4].filter((x) => x !== n).slice(0, 3).map((x) => ({ text: `$n = ${x}$`, grund: `Mit $n = ${x}$ wäre das Verhältnis ${2 ** x}. Gemessen ist es etwa ${de(rund(verh, 2))}.` })))],
        "Setze die Exponenten 1 bis 4 ein und vergleiche mit dem gemessenen Verhältnis.", `Das Verhältnis ist etwa ${de(rund(verh, 2))} und $2^{${n}} = ${2 ** n}$, also ist $n = ${n}$.`),
    ],
  };
};

// ---- elfeld-punktladung-feld
const feldEinheit = (E: number): string => (E >= 1000 ? "kV/m" : "V/m");
const punktL1: Gen = (rng) => {
  const Q = pick(rng, [2, 3, 4, 5, 6, 8, 9]), r = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]);
  const t = pick(rng, ["einer kleinen Metallkugel", "einer geladenen Kugel", "einem Kunststoffkügelchen", "einem Staubkorn"]);
  const einheit = feldEinheit(KONST_K * Q * 1e-9 / (r * r));
  return rechnen(rng, { stufe: 1, rel: PKT, ziel: "E", context: "Feld einer Punktladung", vals: { k: KV, Q: [Q, "nC"], r: [r, "m"] }, einheit, units: ["kV/m", "V/m", "MV/m", "N/C"],
    aufgabe: `Auf ${t} sitzt die Ladung ${sg(Q, "nC", "Q")}. Verwende ${KT.k}. Wie groß ist die Feldstärke im Abstand ${sg(r, "m", "r")} von ${t}?`,
    vor: [umrechnenSchritt([{ symbol: "Q", wert: Q, von: "nC", nach: "C" }])] });
};
const punktL2: Gen = (rng) => {
  const Q = pick(rng, [2, 3, 4, 5, 6, 8]), r = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]);
  const einheit = feldEinheit(KONST_K * Q * 1e-9 / (r * r));
  const E = einheit === "kV/m" ? rund(KONST_K * Q * 1e-9 / (r * r) / 1000, 3) : rund(KONST_K * Q * 1e-9 / (r * r), 3);
  const mitUmstellen = rng() < 0.5;
  if (mitUmstellen) {
    return rechnen(rng, { stufe: 2, rel: PKT, ziel: "Q", context: "Ladung aus Feldstärke", vals: { k: KV, E: [E, einheit], r: [r, "m"] }, einheit: "nC", units: ["nC", "µC", "C", "pC"],
      aufgabe: `Im Abstand ${sg(r, "m", "r")} von einer Punktladung misst du die Feldstärke ${sg(E, einheit, "E")}. Verwende ${KT.k}. Wie groß ist die Ladung?`, relTol: 0.03 });
  }
  return rechnen(rng, { stufe: 2, rel: PKT, ziel: "r", context: "Abstand aus Feldstärke", vals: { k: KV, E: [E, einheit], Q: [Q, "nC"] }, einheit: "m", units: ["m", "cm", "mm", "µm"],
    aufgabe: `Eine Punktladung ${sg(Q, "nC", "Q")} erzeugt in einem Punkt die Feldstärke ${sg(E, einheit, "E")}. Verwende ${KT.k}. Wie weit ist der Punkt von der Ladung entfernt?`, relTol: 0.03 });
};
const punktL3: Gen = (rng) => {
  const Q = pick(rng, [2, 3, 4, 5, 8]), r = pick(rng, [0.1, 0.2, 0.3, 0.5]), qq = pick(rng, [1, 2, 5, 10]);
  const einheit = feldEinheit(KONST_K * Q * 1e-9 / (r * r));
  const a = rechnen(rng, { stufe: 3, rel: PKT, ziel: "E", context: "Kraft auf Probekörper", vals: { k: KV, Q: [Q, "nC"], r: [r, "m"] }, einheit, units: ["kV/m", "V/m", "MV/m", "N/C"],
    aufgabe: `Eine Punktladung ${sg(Q, "nC", "Q")} erzeugt ein Feld. Ein Probekörper mit der Ladung ${sg(qq, "nC", "q")} befindet sich im Abstand ${sg(r, "m", "r")}. Verwende ${KT.k}. Berechne zuerst die Feldstärke am Ort des Probekörpers, dann die Kraft auf ihn. Runde auf 3 gültige Ziffern.` });
  const E = KONST_K * Q * 1e-9 / (r * r);
  const F = rund(E * qq * 1e-9 * 1e6, 3);
  a.steps.push(step("Wie groß ist die Kraft auf den Probekörper?", [{ t: "groesse", draw: { gap: "groesse", answer: F, unit: "µN", unitMode: "any", relTolerance: 0.03, label: "$F =$", units: ["µN", "mN", "N", "kN"] } }],
    "Die Kraft ist Ladung mal Feldstärke: $F = q \\cdot E$.", `$F = q \\cdot E$ ergibt ${sg(F, "µN", "F")}.`));
  return a;
};

// ---- elfeld-coulomb: Zusammenbau
bloeckeA.push(
  block("elfeld-coulomb-rechnen", coulombL1, coulombL2, coulombL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-coulomb-regression", coulombRegL1, coulombRegL2, coulombRegL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-punktladung-feld", punktL1, punktL2, punktL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
);

// ===========================================================================
// 1.4 Superposition von Feldern

const pythag: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [7, 24, 25], [12, 16, 20], [10, 24, 26], [15, 20, 25], [20, 21, 29], [9, 40, 41]];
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
      step("Wie groß ist der Betrag der resultierenden Feldstärke?", [{ t: "groesse", draw: { gap: "groesse", answer: betrag, unit: "kV/m", unitMode: "any", relTolerance: 0.01, label: "$E =$", units: ["kV/m", "V/m", "MV/m", "N/C"] } }],
        gleichRichtung ? "Die beiden Felder zeigen in dieselbe Richtung. Was machst du mit den Beträgen?" : "Die beiden Felder zeigen in entgegengesetzte Richtungen. Was machst du mit den Beträgen?",
        gleichRichtung ? `Gleiche Richtung: Die Beträge werden addiert, ${a} + ${b} = ${betrag}.` : `Entgegengesetzte Richtung: Die Beträge werden subtrahiert, ${Math.max(a, b)} − ${Math.min(a, b)} = ${betrag}.`),
      ...(betrag > 0 ? [step("In welche Richtung zeigt die resultierende Feldstärke?", [wahl(rng, `Nach ${ergRichtung}`, [
        { text: `Nach ${ergRichtung === "rechts" ? "links" : "rechts"}`, grund: gleichRichtung ? `Beide Felder zeigen nach ${richtungA}. Die Summe zeigt deshalb ebenfalls nach ${richtungA}.` : "Das schwächere Feld bestimmt nicht die Richtung. Die resultierende Feldstärke zeigt in Richtung des stärkeren Feldes." },
        { text: "Nach oben", grund: "Die beiden Felder liegen auf einer Geraden. Senkrecht dazu entsteht kein Anteil." },
        { text: "Sie ist null.", grund: gleichRichtung ? `Die beiden Felder zeigen in dieselbe Richtung. Die Beträge addieren sich zu ${betrag}.` : `Die Beträge sind verschieden (${Math.max(a, b)} und ${Math.min(a, b)}). Es bleibt ein Rest von ${betrag} übrig.` },
      ])],
        gleichRichtung ? "Beide Felder zeigen in dieselbe Richtung. In welche Richtung zeigt dann die Summe?" : "Das stärkere Feld bestimmt die Richtung.", `Die Feldstärke zeigt nach ${ergRichtung}.`)] : []),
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
  const unit = pick(rng, ["kV/m", "V/m"]);
  const neben = unit === "kV/m" ? "V/m" : "kV/m";
  return {
    context: "Satz des Pythagoras", intro: intro(`Zwei Ladungen erzeugen an einem Punkt $P$ die Feldstärken ${sg(a, unit, "E_1")} nach rechts und ${sg(b, unit, "E_2")} nach oben. Die beiden Felder stehen senkrecht aufeinander.`),
    steps: [
      step("Wie groß ist der Betrag der resultierenden Feldstärke?", [{ t: "groesse", draw: { gap: "groesse", answer: c, unit, unitMode: "any", relTolerance: 0.01, label: "$E_{\\mathrm{res}} =$", units: [unit, neben, "N/C", "MV/m"] } }],
        "Die beiden Felder bilden die Katheten eines rechtwinkligen Dreiecks.", `$E_{\\mathrm{res}} = \\sqrt{E_{1}^{2} + E_{2}^{2}} = \\sqrt{${a}^{2} + ${b}^{2}} = ${c}\\,\\mathsf{${unit.replace("/", "\\,/\\,")}}$.`),
      step(`Eine dritte Ladung erzeugt am Punkt $P$ zusätzlich eine Feldstärke von ${sg(a, unit, "E_3")} nach links. Welche Feldstärke bleibt insgesamt übrig?`,
        [{ t: "groesse", draw: { gap: "groesse", answer: b, unit, unitMode: "any", relTolerance: 0.01, label: "$E =$", units: [unit, neben, "N/C", "MV/m"] } }],
        "Das Feld der dritten Ladung und $E_{1}$ zeigen in entgegengesetzte Richtungen und sind gleich groß. Was bleibt von den beiden ursprünglichen Feldern übrig?",
        `$E_{1}$ und das Feld der dritten Ladung heben sich auf. Es bleibt $E_{2}$ mit ${sg(b, unit, "E_2")} übrig.`),
      step("In welche Richtung zeigt die verbleibende Feldstärke?", [wahl(rng, "Nach oben", [
        { text: "Nach rechts", grund: "Das Feld nach rechts wurde von der dritten Ladung aufgehoben. Es bleibt nur das Feld nach oben." },
        { text: "Nach links", grund: "Nach links zeigt das Feld der dritten Ladung. Es hebt $E_{1}$ auf, bleibt aber nicht übrig." },
        { text: "Sie ist null.", grund: "Aufgehoben wird nur das Feld nach rechts. Das Feld nach oben bleibt bestehen." },
      ])],
        "Welches Feld wurde aufgehoben, welches bleibt?", "Übrig bleibt $E_{2}$ nach oben."),
    ],
  };
};

const PLATTEN_1: Frage[] = [
  { situation: "Zwei große, parallele Platten tragen entgegengesetzte Ladungen.", f: "Welche Richtung hat das Feld zwischen den Platten?", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Es verläuft senkrecht zu den Platten von der positiven zur negativen Platte.", w: [{ text: "Es verläuft parallel zu den Platten, von einem Rand zum anderen.", grund: "Die Feldlinien stehen senkrecht auf den leitenden Platten. Parallel zu den Platten gibt es keinen Anteil." }, { text: "Es verläuft von der negativen zur positiven Platte.", grund: "Die Feldrichtung ist die Kraft auf eine positive Probeladung. Sie zeigt von plus nach minus." }, { text: "Es hat keine feste Richtung, weil sich die Felder überlagern.", grund: "Die Überlagerung ergibt zwischen den Platten eine feste Richtung: von der positiven zur negativen Platte." }], h: "Die Feldrichtung ist die Richtung der Kraft auf eine positive Probeladung.", e: "Zwischen den Platten zeigen die Feldlinien senkrecht von der positiven zur negativen Platte." },
  { situation: "Zwei große, entgegengesetzt geladene Platten stehen parallel zueinander.", f: "Wie ist das Feld in der Mitte zwischen den Platten?", r: "Homogen: überall gleich stark und gleich gerichtet.", w: [{ text: "In der Mitte ist es schwächer als direkt an den Platten.", grund: "Die Felder beider Platten sind im Inneren überall gleich stark. Das Feld wird zur Mitte nicht schwächer." }, { text: "In der Mitte ist es null. Dort heben sich die Felder auf.", grund: "Zwischen entgegengesetzt geladenen Platten zeigen die Einzelfelder in dieselbe Richtung. Sie heben sich nicht auf." }, { text: "Es ist überall gleich stark, aber nicht gleich gerichtet.", grund: "Die Feldlinien sind parallel und gleich gerichtet. Auch die Richtung ist überall gleich." }], h: "Parallele Feldlinien im gleichen Abstand sagen etwas über die Feldstärke.", e: "Im Inneren ist das Feld homogen." },
  { situation: "Das Feld zwischen den Platten entsteht durch Überlagerung der Felder beider Platten.", f: "Wie zeigen die beiden Einzelfelder zwischen den Platten?", r: "In dieselbe Richtung, deshalb addieren sie sich.", w: [{ text: "In entgegengesetzte Richtungen, deshalb subtrahieren sie sich.", grund: "Zwischen den Platten zeigen beide Einzelfelder in dieselbe Richtung. Sie verstärken sich." }, { text: "Senkrecht zueinander, deshalb bilden sie ein Kreuz.", grund: "Beide Felder stehen senkrecht auf den Platten und sind parallel zueinander." }, { text: "Nur eine Platte erzeugt ein Feld, die andere schirmt es ab.", grund: "Jede geladene Platte erzeugt ein Feld. Beide tragen zum Feld zwischen den Platten bei." }], h: "Eine positive Platte lässt das Feld von sich weg zeigen, eine negative zu sich hin.", e: "Die positive Platte lässt das Feld von sich weg zeigen, die negative zu sich hin. Zwischen den Platten haben beide dieselbe Richtung." },
  { situation: "Eine positive Probeladung wird in das Feld zwischen den Platten gebracht.", f: "Wohin wirkt die Kraft auf die Probeladung?", r: "Zur negativen Platte, in Feldrichtung.", w: [{ text: "Zur positiven Platte, entgegen der Feldrichtung.", grund: "Auf eine positive Ladung wirkt die Kraft in Feldrichtung, also zur negativen Platte." }, { text: "Parallel zu den Platten, zum nächsten Rand.", grund: "Die Kraft zeigt in Feldrichtung. Parallel zu den Platten wirkt kein Anteil." }, { text: "Es wirkt keine Kraft, weil das Feld homogen ist.", grund: "Ein homogenes Feld übt auf eine Ladung eine Kraft aus. Homogen heißt nur, dass sie überall gleich groß ist." }], h: "Positive Ladungen werden von der negativen Platte angezogen.", e: "Die Kraft auf eine positive Probeladung zeigt in Feldrichtung, also zur negativen Platte." },
  { f: "Welche Anordnung erzeugt auf der Verbindungslinie zwischen den Ladungen ein Feld, das von der positiven zur negativen Ladung zeigt?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "Ein Dipol aus einer positiven und einer negativen Punktladung.", w: [{ text: "Zwei positive Punktladungen.", grund: "Bei zwei positiven Ladungen zeigt das Feld in der Mitte von beiden weg, nicht von plus nach minus." }, { text: "Eine einzelne negative Punktladung.", grund: "Bei einer einzelnen negativen Ladung zeigt das Feld zu ihr hin, nicht von plus nach minus." }, { text: "Zwei parallele Platten, beide positiv, weil sich die Felder dann zwischen den Platten addieren.", grund: "Bei zwei positiven Platten heben sich die Felder zwischen ihnen auf." }], h: "Betrachte die Richtung der beiden Einzelfelder auf der Verbindungslinie zwischen den Ladungen.", e: "Beim Dipol zeigen beide Einzelfelder zwischen den Ladungen in dieselbe Richtung: von der positiven zur negativen Ladung." },
  { situation: "Zwei große Platten tragen gleich große, entgegengesetzte Ladungen.", f: "Warum ist das Feld zwischen den Platten homogen?", r: "Weil beide Platten im Inneren gleich starke, gleich gerichtete Felder erzeugen.", w: [{ text: "Weil die Platten aus Metall sind und Metall das Feld gleichmäßig verteilt.", grund: "Das Metall sorgt für die Ladungsverteilung auf den Platten. Die Gleichmäßigkeit im Inneren folgt aus der Überlagerung der beiden Felder." }, { text: "Weil die Feldlinien am Rand nach außen gebogen werden und sich dadurch glätten.", grund: "Am Rand wird das Feld gerade nicht homogen. In der Mitte ist es homogen, weil die Einzelfelder dort gleich stark sind." }, { text: "Weil sich die beiden Felder zwischen den Platten aufheben.", grund: "Die Felder zeigen innen in dieselbe Richtung und addieren sich. Sie heben sich außen auf." }], h: "Betrachte die Felder beider Platten einzeln.", e: "Beide Platten erzeugen im Inneren gleich starke Felder in derselben Richtung. Die Summe ist überall gleich." },
  { situation: "Zwei Platten tragen die Ladungen $+Q$ und $-Q$. Nun werden beide Ladungen verdoppelt.", f: "Wie ändert sich das Feld zwischen den Platten?", r: "Es wird doppelt so stark.", w: [{ text: "Es bleibt gleich, weil sich beide Ladungen gleich ändern.", grund: "Beide Einzelfelder werden doppelt so stark und addieren sich. Auch die Summe wird doppelt so stark." }, { text: "Es wird halb so stark, weil sich die Felder stärker aufheben.", grund: "Zwischen den Platten heben sich die Felder nicht auf. Sie verstärken sich." }, { text: "Es wird viermal so stark, weil beide Ladungen verdoppelt werden.", grund: "Die Feldstärke ist proportional zur Ladung, nicht zum Quadrat der Ladung. Sie verdoppelt sich." }], h: "Das Feld einer Platte ist proportional zu ihrer Ladung.", e: "Jedes Einzelfeld verdoppelt sich, also verdoppelt sich auch die Summe." },
  { situation: "Zwischen zwei großen Platten ist das Feld in der Mitte homogen, am Rand nicht.", f: "In welchem Bereich ist das Feld am gleichmäßigsten?", r: "In der Mitte, weit weg von den Rändern.", w: [{ text: "Direkt an den Rändern der Platten, weil dort die Ladung sitzt.", grund: "An den Rändern biegen die Feldlinien nach außen. Dort ist das Feld inhomogen." }, { text: "Direkt an der positiven Platte, weil sie das Feld erzeugt.", grund: "Die Feldstärke ist im homogenen Bereich überall gleich, auch an der positiven Platte." }, { text: "Außerhalb der Platten, weil sich dort die Felder aufheben.", grund: "Außerhalb ist das Feld nahezu null. Dort ist es aber nicht gleichmäßig stark. Der gleichmäßige Bereich liegt innen." }], h: "Wo sind die Feldlinien parallel und gleich dicht?", e: "In der Mitte sind die Feldlinien parallel und gleich dicht. Dort ist das Feld homogen." },
];
const PLATTEN_2: Frage[] = [
  { situation: "Ein Plattenkondensator aus zwei großen Platten ist geladen.", f: "Wie verlaufen die Feldlinien am Rand eines Plattenkondensators?", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Sie biegen nach außen aus: Das Feld ist am Rand nicht mehr homogen.", w: [{ text: "Sie bleiben auch am Rand parallel, weil das Feld überall homogen ist.", grund: "Homogen ist das Feld nur in der Mitte. Am Rand biegen die Linien nach außen." }, { text: "Sie enden am Rand der Platten, außerhalb gibt es kein Feld.", grund: "Am Rand treten die Linien nach außen aus. Sie enden nicht an der Plattenkante." }, { text: "Sie kreuzen sich am Rand, weil sich die Felder dort überlagern.", grund: "Feldlinien kreuzen sich nie. Am Rand wölben sie sich nur nach außen." }], h: "Am Rand fehlt ein Teil der Ladungen, die das Feld geradeaus lenken.", e: "Am Rand wölben sich die Feldlinien nach außen (Randeffekt). Das Feld ist dort inhomogen." },
  { situation: "Du willst die Feldstärke in einem Plattenkondensator messen.", f: "Warum nutzt man für Messungen die Mitte und nicht den Rand?", r: "In der Mitte ist das Feld homogen, am Rand nicht.", w: [{ text: "In der Mitte ist das Feld stärker als am Rand.", grund: "Im homogenen Bereich ist das Feld überall gleich stark. Der Rand ist nur ungleichmäßig, nicht grundsätzlich schwächer." }, { text: "Am Rand gibt es überhaupt kein Feld.", grund: "Am Rand ist das Feld schwach und gekrümmt, aber nicht null." }, { text: "In der Mitte ist die Spannung zwischen den Platten größer.", grund: "Die Spannung liegt zwischen den Platten an und ist überall gleich. Der Unterschied liegt in der Homogenität des Feldes." }], h: "Wo sind die Feldlinien parallel?", e: "Im homogenen Teil ist $E = \\frac{U}{d}$ überall gleich. Am Rand gilt das nicht." },
  { situation: "Das Feld am Rand eines Plattenkondensators ist inhomogen.", f: "Wie kann man den Randeffekt klein halten?", r: "Man wählt Platten, die im Vergleich zum Abstand groß sind.", w: [{ text: "Man vergrößert den Abstand der Platten bei gleicher Plattengröße.", grund: "Ein größerer Abstand macht den Randbereich im Verhältnis wichtiger. Der Randeffekt wird stärker." }, { text: "Man verkleinert die Platten, damit weniger Rand übrig bleibt.", grund: "Kleinere Platten haben im Verhältnis mehr Rand. Der Randeffekt wird stärker." }, { text: "Man dreht eine Platte um 90 Grad.", grund: "Dann stehen die Platten nicht mehr parallel. Es entsteht kein homogenes Feld mehr." }], h: "Der Randeffekt wirkt nur in der Nähe des Randes.", e: "Sind die Platten viel größer als der Abstand, ist fast das gesamte Feld homogen." },
  { situation: "Eine kleine Probeladung wird außerhalb der Platten in die Nähe des Randes gebracht.", f: "Wie verhält sich das Feld dort?", r: "Es ist schwach und gekrümmt.", w: [{ text: "Es ist genauso stark wie zwischen den Platten.", grund: "Außerhalb heben sich die Felder beider Platten weitgehend auf. Das Feld ist dort viel schwächer." }, { text: "Es ist unendlich stark, weil sich die Felder am Rand bündeln.", grund: "Am Rand bündeln sich die Felder nicht. Sie werden schwächer und krümmen sich." }, { text: "Es ist homogen, weil die Platten groß sind.", grund: "Homogen ist nur der Bereich in der Mitte. Am Rand ist das Feld gekrümmt." }], h: "Außerhalb heben sich die Felder beider Platten weitgehend auf.", e: "Am Rand wird das Feld schwächer und krümmt sich." },
  { situation: "Ein Dipol besteht aus einer positiven und einer negativen Punktladung.", f: "Welches Bild gehört zu diesem Dipol?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+", "-"] } }], r: "Die Linien laufen von der positiven zur negativen Ladung in Bögen.", w: [{ text: "Die Linien laufen von beiden Ladungen geradlinig nach außen.", grund: "Das wäre das Bild zweier gleichnamiger Ladungen. Beim Dipol laufen die Linien von plus nach minus." }, { text: "Die Linien laufen nur zwischen den Ladungen, außen gibt es keine.", grund: "Die Feldlinien laufen auch außen in Bögen um die Ladungen herum." }, { text: "Alle Linien enden an der positiven Ladung.", grund: "Feldlinien beginnen an der positiven und enden an der negativen Ladung, nicht umgekehrt." }], h: "Feldlinien beginnen an positiven und enden an negativen Ladungen.", e: "Beim Dipol laufen die Linien in Bögen von der positiven zur negativen Ladung." },
  { situation: "Du vergleichst das Feld im Inneren und außerhalb eines Plattenkondensators.", f: "Warum ist das Feld außerhalb nahezu null?", r: "Weil sich die Felder beider Platten dort aufheben.", w: [{ text: "Weil das Metall die Feldlinien vollständig einschließt.", grund: "Das Metall schirmt nicht nach außen ab. Außerhalb heben sich die Felder beider Platten auf." }, { text: "Weil außerhalb der Platten keine Ladung mehr vorhanden ist.", grund: "Die Ladung sitzt auf den Platten. Ihr Feld wirkt auch außerhalb, hebt sich dort aber auf." }, { text: "Weil die Luft außerhalb der Platten das Feld nicht leitet.", grund: "Für das elektrische Feld ist keine Leitung nötig. Entscheidend ist die Überlagerung der beiden Plattenfelder." }], h: "Außerhalb zeigen die Einzelfelder in entgegengesetzte Richtungen.", e: "Außerhalb sind die Einzelfelder gleich groß und entgegengesetzt gerichtet. Ihre Summe ist nahezu null." },
  { situation: "Zwischen zwei großen Platten ist das Feld homogen.", f: "Warum sind die Feldlinien dort parallel und gleich dicht?", r: "Weil die Feldstärke überall gleich groß und gleich gerichtet ist.", w: [{ text: "Weil die Platten das Feld an den Rändern zusammendrücken.", grund: "Am Rand wird das Feld gerade gestört. In der Mitte ist es ungestört und deshalb homogen." }, { text: "Weil die Feldlinien von der negativen zur positiven Platte laufen.", grund: "Die Richtung ist von plus nach minus. Das erklärt nicht, warum die Linien parallel und gleich dicht sind." }, { text: "Weil sich die Felder der Platten im Inneren aufheben.", grund: "Im Inneren addieren sich die Felder. Sie heben sich außerhalb auf." }], h: "Gleich dichte, parallele Linien bedeuten eine überall gleiche Feldstärke.", e: "Im homogenen Feld sind Betrag und Richtung überall gleich. Daher sind die Feldlinien parallel und gleich dicht." },
  { situation: "Ein Plattenkondensator wird bei fester Spannung mit kleinerem Plattenabstand aufgebaut.", f: "Was geschieht mit dem Feld in der Mitte?", r: "Es wird stärker, weil $E = \\frac{U}{d}$ gilt.", w: [{ text: "Es wird schwächer, weil der Abstand kleiner wird.", grund: "Der Abstand steht im Nenner. Ein kleinerer Abstand macht das Feld stärker." }, { text: "Es bleibt gleich, weil die Spannung gleich bleibt.", grund: "Bei gleicher Spannung hängt das Feld vom Abstand ab: $E = \\frac{U}{d}$." }, { text: "Es wird null. Die Platten stehen dann zu nah beieinander.", grund: "Auch bei kleinem Abstand bleibt ein Feld. Es wird sogar stärker." }], h: "Bei fester Spannung steht der Abstand im Nenner.", e: "Bei gleicher Spannung wächst die Feldstärke, wenn der Abstand kleiner wird." },
];
const PLATTEN_3: Frage[] = [
  { situation: "Ein Plattenkondensator aus zwei großen, entgegengesetzt geladenen Platten hat einen kleinen Abstand.", f: "Wie ist das Feld außerhalb des Kondensators?", r: "Nahezu 0, weil sich die Felder beider Platten dort aufheben.", w: [{ text: "Genauso stark wie zwischen den Platten.", grund: "Außerhalb heben sich die Einzelfelder auf. Zwischen den Platten addieren sie sich." }, { text: "Doppelt so stark wie zwischen den Platten.", grund: "Doppelt so stark ist es innen, wo sich die Einzelfelder addieren. Außen ist es nahezu null." }, { text: "Nur halb so stark wie zwischen den Platten, weil eine Platte fehlt.", grund: "Außerhalb heben sich die Felder vollständig auf. Es bleibt nahezu null übrig." }], h: "Außerhalb zeigen die Einzelfelder beider Platten in entgegengesetzte Richtungen.", e: "Außerhalb sind die Einzelfelder gleich groß und entgegengesetzt gerichtet. Ihre Summe ist nahezu null." },
  { situation: "Ein Plattenkondensator besteht aus zwei großen, entgegengesetzt geladenen Platten.", f: "Wie lässt sich das Feld zwischen den Platten als Überlagerung beschreiben?", r: "Jede Platte erzeugt ein homogenes Feld der halben Stärke. Zwischen den Platten addieren sich die Felder.", w: [{ text: "Nur die positive Platte erzeugt ein Feld, die negative schirmt es ab.", grund: "Beide Platten erzeugen ein Feld. Zwischen den Platten addieren sich die beiden Felder." }, { text: "Beide Platten erzeugen ein Feld der vollen Stärke, das sich innen aufhebt.", grund: "Innen zeigen beide Felder in dieselbe Richtung. Sie heben sich nicht auf, sondern addieren sich." }, { text: "Zwischen den Platten gibt es kein Feld, weil sich die Ladungen der beiden Platten dort vollständig ausgleichen.", grund: "Die Ladungen sitzen auf den Platten. Zwischen ihnen entsteht ein Feld." }], h: "Jede einzelne geladene Platte erzeugt auf beiden Seiten ein Feld.", e: "Innen addieren sich zwei gleich gerichtete Felder, außen heben sie sich auf." },
  { situation: "Du vergleichst das Feld zwischen zwei großen, entgegengesetzt geladenen Platten mit dem Feld außerhalb des Kondensators.", f: "Welche Aussage ist richtig?", r: "Innen ist das Feld homogen und stark, außen schwach.", w: [{ text: "Innen ist das Feld schwach, außen stark.", grund: "Innen addieren sich die Einzelfelder, außen heben sie sich auf. Es ist umgekehrt." }, { text: "Innen und außen ist das Feld gleich stark.", grund: "Innen addieren sich die Felder, außen heben sie sich auf. Die Stärken sind sehr verschieden." }, { text: "Innen gibt es kein Feld, außen ist es stark.", grund: "Zwischen den Platten ist das Feld stark. Außerhalb ist es nahezu null." }], h: "Denke an die Superposition der Plattenfelder.", e: "Das Feld konzentriert sich zwischen den Platten." },
  { situation: "Zwei große Platten sind beide positiv geladen und gleich stark.", f: "Wie ist das Feld in der Mitte zwischen ihnen?", r: "Es ist 0, weil sich die Felder aufheben.", w: [{ text: "Es ist doppelt so stark wie das einer Platte.", grund: "Doppelt so stark wäre es, wenn die Felder in dieselbe Richtung zeigen. Hier zeigen sie entgegengesetzt." }, { text: "Es zeigt von der oberen zur unteren Platte.", grund: "Beide Felder zeigen von ihrer Platte weg. In der Mitte heben sie sich auf, es bleibt keine Richtung." }, { text: "Es ist so stark wie das einer Platte.", grund: "Beide Felder sind gleich groß und entgegengesetzt. Ihre Summe ist null." }], h: "Beide Platten lassen das Feld von sich weg zeigen.", e: "In der Mitte sind die beiden Einzelfelder gleich groß und entgegengesetzt gerichtet: Die Summe ist null." },
  { situation: "Ein Dipol besteht aus einer positiven und einer negativen Punktladung.", f: "Warum ist sein Feld, anders als das eines Plattenkondensators, nicht homogen?", r: "Die Feldstärke ändert sich mit dem Abstand zu den Ladungen, die Linien sind gekrümmt.", w: [{ text: "Weil ein Dipol keine Ladungen trägt und deshalb im Außenraum überhaupt kein Feld hat.", grund: "Ein Dipol besteht aus zwei Ladungen. Er hat ein Feld, es ist nur nicht homogen." }, { text: "Weil ein Dipol sein Feld nur nach außen abstößt.", grund: "Das Feld eines Dipols zeigt von plus nach minus. Es ist gekrümmt, nicht geradlinig nach außen." }, { text: "Weil die Feldlinien beim Dipol parallel verlaufen.", grund: "Beim Dipol sind die Feldlinien gekrümmt und unterschiedlich dicht. Parallel sind sie nur beim Plattenkondensator." }], h: "Beim Plattenkondensator sind die Linien parallel. Und beim Dipol?", e: "Beim Dipol sind die Feldlinien gekrümmt und unterschiedlich dicht, das Feld ist inhomogen." },
  { situation: "Zwischen zwei großen Platten gilt $E = \\frac{U}{d}$.", f: "Warum gilt diese Formel nur in der Mitte und nicht am Rand?", r: "Weil das Feld nur in der Mitte homogen ist.", w: [{ text: "Weil die Spannung am Rand kleiner ist als in der Mitte.", grund: "Die Spannung liegt zwischen den Platten an und ist überall gleich. Der Unterschied liegt in der Homogenität des Feldes." }, { text: "Weil der Abstand am Rand größer ist als in der Mitte.", grund: "Der Plattenabstand ist überall gleich. Am Rand ist das Feld nur nicht mehr homogen." }, { text: "Weil am Rand keine Feldlinien mehr vorhanden sind.", grund: "Am Rand gibt es Feldlinien. Sie sind nur gekrümmt und nicht mehr parallel." }], h: "Die Formel setzt ein homogenes Feld voraus.", e: "Nur im homogenen Bereich ist $E$ überall gleich $\\frac{U}{d}$. Am Rand ist das Feld inhomogen." },
  { situation: "Ein Elektron befindet sich zwischen zwei geladenen Platten und fliegt von der negativen zur positiven Platte.", f: "Wie ändert sich seine Geschwindigkeit?", r: "Es wird beschleunigt, weil die Kraft zur positiven Platte zeigt.", w: [{ text: "Es wird abgebremst, weil das Feld ihm entgegenwirkt.", grund: "Auf ein Elektron wirkt die Kraft entgegen der Feldrichtung, also zur positiven Platte. Es wird beschleunigt." }, { text: "Es bleibt gleich schnell, weil das Feld zwischen den Platten homogen ist und keine Kraft wirkt.", grund: "Ein homogenes Feld übt eine konstante Kraft aus. Das Elektron wird deshalb gleichmäßig beschleunigt." }, { text: "Es wird senkrecht zu seiner Bewegung abgelenkt.", grund: "Die Kraft zeigt in Feldrichtung. Solange es in Feldrichtung fliegt, wird es nicht senkrecht abgelenkt." }], h: "Auf ein Elektron wirkt die Kraft entgegen der Feldrichtung.", e: "Das Elektron wird zur positiven Platte beschleunigt. Seine Geschwindigkeit nimmt zu." },
  { situation: "Zwei große Platten tragen gleich große, gleichnamige Ladungen.", f: "Warum heben sich ihre Felder zwischen den Platten auf, außerhalb aber nicht?", r: "Zwischen den Platten zeigen die Felder entgegengesetzt, außerhalb gleich gerichtet.", w: [{ text: "Zwischen den Platten zeigen die Felder gleich gerichtet, außerhalb entgegengesetzt.", grund: "Es ist umgekehrt: Zwischen den Platten zeigen beide Felder voneinander weg, also entgegengesetzt." }, { text: "Zwischen den Platten ist das Feld stärker, deshalb hebt es sich auf.", grund: "Ein stärkeres Feld hebt sich nicht auf. Zwischen den Platten sind die Felder gleich groß und entgegengesetzt." }, { text: "Außerhalb gibt es keine Feldlinien, deshalb heben sie sich dort nicht auf.", grund: "Außerhalb gibt es Feldlinien. Sie addieren sich dort, weil die Felder gleich gerichtet sind." }], h: "Zeichne die Feldrichtung beider Platten innen und außen.", e: "Zwischen gleichnamig geladenen Platten zeigen die Felder in entgegengesetzte Richtungen. Außerhalb zeigen sie in dieselbe Richtung." },
];

bloeckeA.push(
  block("elfeld-superposition", supL1, supL2, supL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-dipol-platten", (rng) => fragen(rng, PLATTEN_1), (rng) => fragen(rng, PLATTEN_2), (rng) => fragen(rng, PLATTEN_3)),
);

// ===========================================================================
// 1.5 Energie und Spannung im elektrischen Feld

const spannungL1: Gen = (rng) => {
  const qq = pick(rng, [1, 2, 3, 4, 5, 8]);
  const U = pick(rng, [50, 100, 200, 300, 500, 1000]);
  const t = pick(rng, ["Ein Staubkorn", "Eine Metallkugel", "Eine kleine Kugel", "Ein Tropfen"]);
  return gg(rng, { rel: R.UWQ, ziel: "W", vals: { U: [U, "V"], q: [qq, "µC"] }, stufe: 1, einheit: "mJ", units: ["mJ", "J", "µJ", "kJ"], context: "W aus q und U", zusammen: true, antwortsatz: false,
    aufgabe: `${t} mit der Ladung ${sg(qq, "µC", "q")} durchläuft eine Spannung von ${sg(U, "V", "U")}. Welche Energie wird dabei umgesetzt?`,
    antwort: "Es wird eine Energie von {wert} umgesetzt.", namen: { W: "umgesetzte Energie", q: "Ladung" } });
};
const spannungL2: Gen = (rng) => {
  const U = pick(rng, [50, 100, 150, 200, 250, 300, 400, 500, 800, 1000, 1500, 2000, 5000]);
  const t = pick(rng, [{ n: "Elektron", z: 1 }, { n: "Proton", z: 1 }, { n: "α-Teilchen", z: 2 }]);
  const Wev = t.z * U;
  const WJ = rund(Wev * 1.602176634e-19, 3);
  const aufg = `Ein ${t.n} (Ladung $${t.z === 1 ? "" : "2"}e$) durchläuft im Vakuum eine Spannung von ${sg(U, "V", "U")}.`;
  return {
    context: "Elektronenvolt", intro: intro(aufg + ` Es gilt ${q("1\\,\\mathsf{eV} = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}")}.`),
    steps: [
      step(`Welche Energie gewinnt das ${t.n}? Gib sie in Elektronenvolt an.`, [{ t: "groesse", draw: { gap: "groesse", answer: Wev, unit: "eV", unitMode: "any", relTolerance: 0.01, label: "$W =$", units: ["eV", "keV", "J", "V"] } }],
        "Ein Elektronenvolt ist die Energie, die ein Teilchen mit der Ladung $e$ beim Durchlaufen von einem Volt gewinnt.", `$W = q \\cdot U$ ergibt ${sg(Wev, "eV", "W")}${Wev >= 1000 ? `, das sind ${sg(Wev / 1000, "keV")}` : ""}.`),
      step(`Welcher Wert gehört zur Energie von ${sg(Wev, "eV")} in Joule?`, [wahl(rng, sg(WJ, "J"), [
        { text: sg(WJ * 10, "J"), grund: "Der Zehnerfaktor ist zu groß. Ein Elektronenvolt sind $1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$." },
        { text: sg(WJ / 10, "J"), grund: "Der Zehnerfaktor ist zu klein. Ein Elektronenvolt sind $1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$." },
        { text: `$1{,}602 \\cdot 10^{-19}\\,\\mathsf{J} \\cdot ${Wev}$`, grund: "Der Ansatz stimmt, aber das Produkt ist nicht ausgerechnet. Multipliziere die beiden Zahlen noch." },
      ])],
        "Multipliziere die Anzahl der Elektronenvolt mit $1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$.", `${sg(Wev, "eV")} sind ${sg(WJ, "J")}.`),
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
        gleich ? [
          { text: `Das ${teilchen.a}.`, grund: `$W_{\\mathrm{A}}$ und $W_{\\mathrm{B}}$ sind gleich groß. Keines der beiden gewinnt mehr.` },
          { text: `Das ${teilchen.b}.`, grund: `$W_{\\mathrm{A}}$ und $W_{\\mathrm{B}}$ sind gleich groß. Keines der beiden gewinnt mehr.` },
          { text: "Das Teilchen mit der größeren Masse.", grund: "Die gewonnene Energie hängt nur von Ladung und Spannung ab, nicht von der Masse." },
        ] : [
          { text: Wa > Wb ? `Das ${teilchen.b}.` : `Das ${teilchen.a}.`, grund: "Vergleiche deine Ergebnisse $W_{\\mathrm{A}}$ und $W_{\\mathrm{B}}$ aus dem Schritt davor. Zu welchem Teilchen gehört das größere?" },
          { text: "Beide gewinnen gleich viel Energie.", grund: "Sind $W_{\\mathrm{A}}$ und $W_{\\mathrm{B}}$ aus dem Schritt davor wirklich gleich groß?" },
          { text: "Das Teilchen mit der größeren Masse.", grund: "Die gewonnene Energie hängt nur von Ladung und Spannung ab, nicht von der Masse." },
        ])],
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
  const a = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150]);
  // Der Schlüssel „Sie nimmt ab“ gilt nur für b < a. b = 0 wäre zusätzlich die Option „Sie ist bei B null“ richtig.
  const b = pick(rng, [10, 20, 30, 40, 50, 60].filter((x) => x < a));
  const ab = a - b;
  return {
    context: "Spannung zwischen Punkten", intro: intro(`In einem elektrischen Feld hat der Punkt $A$ das Potenzial ${sg(a, "V", "φ_A")} und der Punkt $B$ das Potenzial ${sg(b, "V", "φ_B")}.`),
    steps: [
      step("Wie groß ist die Spannung $U_{\\mathrm{AB}} = \\phi_{\\mathrm{A}} - \\phi_{\\mathrm{B}}$ zwischen den Punkten?", [{ t: "groesse", draw: { gap: "groesse", answer: ab, unit: "V", unitMode: "any", relTolerance: 0.01, label: "$U_{\\mathrm{AB}} =$", units: ["V", "kV", "J", "C"] } }],
        "Die Spannung ist die Differenz der Potenziale.", `${a} V − ${b} V = ${String(ab).replace("-", "−")} V.`),
      step("Eine positive Probeladung wird von $A$ nach $B$ gebracht. Was gilt für ihre potenzielle Energie?", [wahl(rng, "Sie nimmt ab, weil $B$ das kleinere Potenzial hat.", [{ text: "Sie nimmt zu, weil $A$ das größere Potenzial hat.", grund: "Eine positive Ladung läuft von hohem zu niedrigem Potenzial und gibt dabei Energie ab." }, { text: "Sie bleibt gleich, weil die Ladung sich nicht ändert.", grund: "Die potenzielle Energie hängt vom Potenzial des Ortes ab. Zwischen $A$ und $B$ liegt eine Potenzialdifferenz." }, { text: "Bei $B$ ist sie null. $B$ hat das kleinere Potenzial.", grund: "Klein bedeutet nicht null. Die potenzielle Energie sinkt um $q \\cdot U_{\\mathrm{AB}}$, verschwindet aber nicht." }])],
        "Positive Ladungen bewegen sich im Feld von hohem zu niedrigem Potenzial.", "Die potenzielle Energie sinkt beim Weg von $A$ nach $B$; die Differenz wird zu Bewegungsenergie."),
    ],
  };
};
const POT_3: Frage[] = [
  { situation: "Ein Plattenkondensator ist geladen.", f: "Wie verlaufen die Äquipotenzialflächen im homogenen Feld eines Plattenkondensators?", bild: [{ t: "feldlinien", quelle: { art: "kondensator", plus: "oben" } }], r: "Als Ebenen parallel zu den Platten, senkrecht zu den Feldlinien.", w: [{ text: "Als Ebenen senkrecht zu den Platten, parallel zu den Feldlinien.", grund: "Dann würde sich das Potenzial entlang der Fläche ändern. Äquipotenzialflächen stehen senkrecht zu den Feldlinien." }, { text: "Als Kugeln um die Platten, weil die Ladung auf den Platten sitzt.", grund: "Kugelförmig sind die Flächen um eine Punktladung. Zwischen Platten sind es Ebenen parallel zu den Platten." }, { text: "Gar nicht, im Plattenkondensator gibt es kein Potenzial.", grund: "Auch im Plattenkondensator gibt es ein Potenzial. Zwischen den Platten fällt es gleichmäßig ab." }], h: "Auf einer Äquipotenzialfläche ändert sich das Potenzial nicht. Wenn du dich entlang einer Feldlinie bewegst, ändert es sich.", e: "Äquipotenzialflächen stehen immer senkrecht zu den Feldlinien. Im Plattenkondensator sind das Ebenen parallel zu den Platten." },
  { situation: "Eine einzelne positive Punktladung erzeugt ein Feld.", f: "Welche Form haben die Äquipotenzialflächen um eine einzelne Punktladung?", bild: [{ t: "feldlinien", quelle: { art: "ladungen", ladungen: ["+"] } }], r: "Kugelschalen um die Ladung (im Bild Kreise).", w: [{ text: "Ebenen durch die Ladung hindurch.", grund: "Auf einer Ebene durch die Ladung ändert sich das Potenzial. Die Flächen stehen senkrecht zu den radialen Feldlinien." }, { text: "Geraden, die von der Ladung wegführen.", grund: "Geraden radial nach außen sind die Feldlinien, nicht die Äquipotenzialflächen." }, { text: "Würfel um die Ladung, weil das Feld nach allen Seiten zeigt.", grund: "Das Feld ist kugelsymmetrisch. Die Flächen gleichen Potenzials sind deshalb Kugeln." }], h: "Die Feldlinien verlaufen radial. In welcher Richtung ändert sich das Potenzial nicht?", e: "Äquipotenzialflächen stehen senkrecht zu den radialen Feldlinien, also sind es Kugeln um die Ladung." },
  { situation: "Eine Ladung wird im elektrischen Feld bewegt.", f: "Wie viel Arbeit wird verrichtet, wenn eine Ladung entlang einer Äquipotenzialfläche verschoben wird?", r: "Keine, weil die Potenzialdifferenz null ist.", w: [{ text: "Die größtmögliche Arbeit, weil das Feld voll wirkt.", grund: "Die Kraft steht senkrecht zur Bewegung. Entlang der Fläche wird keine Arbeit verrichtet." }, { text: "Genau $q \\cdot E$, weil die Feldstärke zählt.", grund: "Für die Arbeit zählt die Potenzialdifferenz, nicht die Feldstärke allein. Auf der Fläche ist sie null." }, { text: "Das hängt vom gewählten Weg ab.", grund: "Auf einer Äquipotenzialfläche ist die Potenzialdifferenz null. Das gilt unabhängig vom Weg." }], h: "$W = q \\cdot U$. Wie groß ist $U$ auf der Fläche?", e: "Auf einer Äquipotenzialfläche ist $U = 0$, also ist auch $W = q \\cdot U = 0$." },
  { situation: "Feldlinien und Äquipotenzialflächen werden gemeinsam gezeichnet.", f: "In welchem Winkel schneiden Feldlinien die Äquipotenzialflächen?", r: "Immer senkrecht.", w: [{ text: "Parallel, weil beide in dieselbe Richtung zeigen.", grund: "Feldlinien und Äquipotenzialflächen stehen senkrecht aufeinander. Parallel wären sie nicht." }, { text: "Unter 45 Grad, weil sich beide gleichmäßig ändern.", grund: "Der Winkel ist immer 90 Grad, unabhängig von der Feldform." }, { text: "Je nach Ladung verschieden, mal senkrecht, mal schräg.", grund: "Gilt der Winkel zwischen Feldlinien und Äquipotenzialflächen nur bei dieser einen Anordnung?" }], h: "Längs einer Fläche ändert sich das Potenzial nicht.", e: "Feldlinien zeigen in Richtung des größten Potenzialgefälles und stehen deshalb senkrecht auf den Äquipotenzialflächen." },
  { situation: "Zwei Äquipotenzialflächen liegen nah beieinander.", f: "Was sagt das über die Feldstärke dort?", r: "Das Feld ist dort stark, weil sich das Potenzial auf kurzer Strecke stark ändert.", w: [{ text: "Das Feld ist dort schwach, weil wenig Platz zwischen den Flächen ist.", grund: "Ein kleiner Abstand bedeutet ein großes Potenzialgefälle und damit ein starkes Feld." }, { text: "Das Feld ist dort null. Die Flächen berühren sich fast.", grund: "Ein kleiner Abstand bedeutet nicht null Feld. Das Feld wird dort stärker." }, { text: "Das sagt nichts über das Feld, nur über das Potenzial.", grund: "Der Abstand der Flächen ist ein Maß für das Potenzialgefälle und damit für die Feldstärke." }], h: "$E = \\frac{U}{d}$: Was passiert bei kleinem $d$?", e: "Je dichter die Flächen liegen, desto größer ist das Potenzialgefälle und damit die Feldstärke." },
  { situation: "In einem Feld sind Feldlinien und Äquipotenzialflächen eingezeichnet.", f: "Warum steht eine Feldlinie senkrecht auf der Äquipotenzialfläche?", r: "Weil das Feld in Richtung des größten Potenzialgefälles zeigt.", w: [{ text: "Weil die Feldlinie die Fläche nicht schneiden darf.", grund: "Feldlinien schneiden die Flächen. Sie stehen dabei senkrecht." }, { text: "Weil die Ladung auf der Fläche sitzt und das Feld ablenkt.", grund: "Auf einer Äquipotenzialfläche sitzt keine überschüssige Ladung. Der rechte Winkel folgt aus dem Potenzialgefälle." }, { text: "Weil Feldlinien immer gerade verlaufen.", grund: "Feldlinien können gekrümmt sein. Senkrecht stehen sie trotzdem auf den Äquipotenzialflächen." }], h: "Entlang der Fläche ändert sich das Potenzial nicht. Wo ändert es sich am stärksten?", e: "Das Feld zeigt dorthin, wo das Potenzial am stärksten abfällt. Das ist senkrecht zur Fläche." },
  { situation: "Ein Punkt bewegt sich entlang einer Feldlinie durch ein elektrisches Feld.", f: "Wie ändert sich das Potenzial auf diesem Weg?", r: "Es ändert sich am stärksten, weil der Weg in Feldrichtung liegt.", w: [{ text: "Es bleibt gleich, weil der Weg geradlinig ist.", grund: "Gleich bleibt das Potenzial nur auf einer Äquipotenzialfläche, nicht entlang einer Feldlinie." }, { text: "Es ändert sich gar nicht, weil keine Ladung bewegt wird.", grund: "Das Potenzial ist eine Eigenschaft des Ortes. Es ändert sich entlang der Feldlinie auch ohne Ladung." }, { text: "Es ändert sich am schwächsten, weil die Feldlinie senkrecht steht.", grund: "Senkrecht steht die Feldlinie auf den Äquipotenzialflächen. Entlang der Feldlinie ist die Änderung am größten." }], h: "Das Feld zeigt in Richtung des stärksten Potenzialabfalls.", e: "Entlang einer Feldlinie ändert sich das Potenzial am stärksten. Deshalb stehen Feldlinien senkrecht auf den Äquipotenzialflächen." },
  { situation: "Eine Ladung wird entlang einer Äquipotenzialfläche verschoben, obwohl ein Feld vorhanden ist.", f: "Warum ist die verrichtete Arbeit trotzdem null?", r: "Weil die Kraft senkrecht zur Bewegungsrichtung steht.", w: [{ text: "Weil die Ladung dabei keine Energie aufnimmt.", grund: "Die Ladung kann Energie aufnehmen. Hier wird keine Arbeit verrichtet, weil Kraft und Weg senkrecht zueinander stehen." }, { text: "Weil das Feld auf der Fläche null ist.", grund: "Das Feld ist auf der Fläche nicht null. Nur die Potenzialdifferenz ist null." }, { text: "Weil die Fläche keine Ladung trägt.", grund: "Die Arbeit hängt nicht von der Ladung der Fläche ab, sondern von Kraft und Weg." }], h: "Arbeit ist Kraft mal Weg in Kraftrichtung.", e: "Die Kraft steht senkrecht auf der Bewegungsrichtung. In Kraftrichtung wird kein Weg zurückgelegt, also ist die Arbeit null." },
];

// ---- elfeld-e-u-d
const eudL1: Gen = (rng) => {
  const U = pick(rng, [50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000]);
  const d = pick(rng, [1, 2, 2.5, 4, 5, 10]);
  return gg(rng, { rel: R.EUD, ziel: "E", vals: { U: [U, "V"], d: [d, "cm"] }, stufe: 1, einheit: "kV/m", units: ["kV/m", "V/m", "MV/m", "N/C"], context: "E aus U und d", namen: { d: "Plattenabstand" }, zusammen: true, antwortsatz: false,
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
  const txt = (f: number) => ({ 2: "doppelt so groß wie vorher", 0.5: "halb so groß wie vorher", 1: "unverändert, also genauso groß", 6: "6-mal so groß wie vorher", 0.25: "ein Viertel so groß wie vorher", 3: "3-mal so groß wie vorher" } as Record<number, string>)[f]!;
  const grund = (f: number): string => ({ 2: "Ein Faktor 2 entsteht nur, wenn die Spannung verdoppelt oder der Abstand halbiert wird.", 0.5: "Ein Faktor 0,5 entsteht nur, wenn die Spannung halbiert oder der Abstand verdoppelt wird.", 1: "Ein Faktor 1 entsteht nur, wenn sich die Änderungen von Spannung und Abstand genau ausgleichen.", 6: "Ein Faktor 6 entsteht nur, wenn die Spannung verdreifacht und der Abstand halbiert wird.", 0.25: "Ein Viertel entsteht nur, wenn die Spannung halbiert und der Abstand verdoppelt wird.", 3: "Ein Faktor 3 entsteht nur, wenn der Abstand auf ein Drittel verkleinert wird." } as Record<number, string>)[f]!;
  const andere = [2, 0.5, 1, 6, 0.25, 3].filter((x) => x !== a.f);
  return {
    context: "Änderung von U oder d", intro: intro(`Im Plattenkondensator gilt ${gleichungMath(R.EUD!.gl, R.EUD!.sym)}.`),
    steps: [step(`${a.t} Wie ändert sich die Feldstärke zwischen den Platten?`, [wahl(rng, `Sie wird ${txt(a.f)}.`, pickN(rng, andere, 3).map((f) => ({ text: `Sie wird ${txt(f)}.`, grund: grund(f) })))], "Setze die Änderung in $E = \\frac{U}{d}$ ein und vergleiche mit dem Wert davor.", `Mit den neuen Werten ist $E$ ${txt(a.f)}.`)],
  };
};
const eudL3: Gen = (rng) => {
  const d = pick(rng, [2, 4, 5, 10]); // cm
  const Us = pick(rng, [[100, 200, 300, 400, 500], [50, 100, 150, 200, 250], [200, 400, 600, 800, 1000]]);
  const slope = 100 / d; // E in V/m je V
  const rows: [number, number][] = Us.map((U) => [U, rund(slope * U, 4)]);
  const luecken = pickN(rng, [0, 1, 2, 3, 4], 3);
  const mean = rund(rows.reduce((s, [U, E]) => s + E / U, 0) / rows.length, 4);
  return {
    context: "Feldsonde", intro: intro("Du legst an einen Plattenkondensator verschiedene Spannungen $U$ an und misst mit einer Feldsonde die Feldstärke $E$ in der Mitte zwischen den Platten. Der Plattenabstand ist unbekannt."),
    steps: [
      step("Ergänze in der letzten Spalte die fehlenden Werte des Quotienten $\\frac{E}{U}$ in $\\mathsf{\\frac{1}{m}}$.", [tabelle(["Spannung $U$ in V", "Feldstärke $E$ in V/m", "$\\frac{E}{U}$ in 1/m"], rows.map(([U, E], i) => [[String(U)], [de(E)], luecken.includes(i) ? [zahlGap(rund(E / U, 4), { relTolerance: 0.02 })] : [de(rund(E / U, 4))]]))],
        "Teile jede Feldstärke durch die zugehörige Spannung.", rows.filter((_, i) => luecken.includes(i)).map(([U, E]) => `$\\frac{${de(E)}}{${U}} = ${de(rund(E / U, 4))}$`).join("; ") + "."),
      step("Was sagt der Quotient über den Zusammenhang von $E$ und $U$?", [wahl(rng, "Der Quotient ist (fast) konstant: $E$ ist proportional zu $U$.", [{ text: "Der Quotient wächst mit $U$: $E$ wächst schneller als $U$, der Quotient steigt also.", grund: "Der Quotient ist in allen Zeilen gleich geblieben." }, { text: "Der Quotient fällt mit $U$: $E$ wächst langsamer als $U$.", grund: "Der Quotient ist in allen Zeilen gleich geblieben." }, { text: "Es gibt keinen Zusammenhang, weil die Werte streuen.", grund: "Der Quotient ist konstant. Genau das bedeutet $E \\sim U$." }])],
        "Ist der Quotient immer ungefähr gleich groß?", "Ein konstanter Quotient $\\frac{E}{U}$ bedeutet $E \\sim U$: Im Diagramm liegen die Punkte auf einer Ursprungsgeraden."),
      step("Der Quotient $\\frac{E}{U}$ ist der Kehrwert des Plattenabstands. Wie groß ist der Plattenabstand?", [{ t: "groesse", draw: { gap: "groesse", answer: rund(100 / mean, 3), unit: "cm", unitMode: "any", relTolerance: 0.04, label: "$d =$", units: ["cm", "m", "mm", "µm"] } }],
        "Aus $E = \\frac{U}{d}$ folgt $\\frac{E}{U} = \\frac{1}{d}$.", `$d = \\frac{1}{${de(mean)}\\,\\mathsf{\\frac{1}{m}}}$ ergibt ${sg(rund(100 / mean, 3), "cm", "d")}.`),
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
    vals: { q: [KONST_E, "C"], U: [U, "V"], m: [KONST_ME, "kg"] }, einheit: "km/s", units: ["km/s", "m/s", "km/h", "V"],
    aufgabe: `In ${pick(rng, GERAET_E)} startet ein Elektron in Ruhe und durchläuft die Beschleunigungsspannung ${sg(U, "V", "U")}. Die Elementarladung ist ${KT.e}, die Elektronenmasse ${KT.me}. Wie schnell ist das Elektron danach?`,
    hint: "Die elektrische Energie $q \\cdot U$ wird zur Bewegungsenergie. Löse $q \\cdot U = \\frac{1}{2} \\cdot m \\cdot v^{2}$ nach $v$ auf.", formelNennen: true });
};
const ebL2: Gen = (rng) => {
  const t = pick(rng, ["Proton", "α-Teilchen", "Elektron"] as const);
  const T = TEILCHEN[t];
  const U = pick(rng, [100, 200, 300, 500, 800, 1000, 1500, 2000, 3000, 5000]);
  const nachU = rng() < 0.5;
  if (!nachU) {
    return rechnen(rng, { stufe: 2, rel: EB, ziel: "v", context: "Teilchen beschleunigen", vals: { q: [T.q, "C"], U: [U, "V"], m: [T.m, "kg"] }, einheit: "km/s", units: ["km/s", "m/s", "km/h", "V"],
      aufgabe: `Ein ${t} (Ladung ${sg(T.q, "C", "q", 4)}, Masse ${T.mt}) wird aus der Ruhe durch ${sg(U, "V", "U")} beschleunigt. Wie schnell ist es danach? Runde auf 3 gültige Ziffern.` });
  }
  const v = rund(Math.sqrt(2 * T.q * U / T.m) / 1000, 3);
  return rechnen(rng, { stufe: 2, rel: EB, ziel: "U", context: "Spannung aus Geschwindigkeit", vals: { q: [T.q, "C"], v: [v, "km/s"], m: [T.m, "kg"] }, einheit: "V", units: ["V", "kV", "mV", "km/s"], relTol: 0.03,
    aufgabe: `Ein ${t} (Ladung ${sg(T.q, "C", "q", 4)}, Masse ${T.mt}) soll aus der Ruhe auf ${sg(v, "km/s", "v")} beschleunigt werden. Welche Beschleunigungsspannung ist nötig? Runde auf 3 gültige Ziffern.` });
};
const ebL3: Gen = (rng) => {
  const proton = rng() < 0.4;
  const T = proton ? TEILCHEN.Proton : TEILCHEN.Elektron;
  const U = pick(rng, [100, 200, 300, 400, 500, 800, 1000, 1500, 2000]);
  const v0 = rund(Math.sqrt(2 * T.q * U / T.m) / 1000, 3);
  const name = proton ? "Proton" : "Elektron";
  return rechnen(rng, { stufe: 3, rel: EB, ziel: "U", context: "Bremsspannung " + name,
    vals: { q: [T.q, "C"], v: [v0, "km/s"], m: [T.m, "kg"] }, einheit: "V", units: ["V", "kV", "mV", "km/s"], relTol: 0.03,
    aufgabe: `In ${pick(rng, ["einem Versuchsaufbau", "einer Vakuumröhre", "einem Gegenfeldversuch", "einer Messröhre", "einem Teilchendetektor"])} fliegt ein ${name} mit ${sg(v0, "km/s", "v")} auf eine Gegenspannung zu und soll genau zum Stillstand kommen. Die Elementarladung ist ${KT.e}, die Masse des ${name}s ist ${proton ? KT.mp : KT.me}. Welche Bremsspannung ist nötig? Runde auf 3 gültige Ziffern.`,
    hint: "Die gesamte Bewegungsenergie wird in elektrische Energie umgewandelt: $q \\cdot U = \\frac{1}{2} \\cdot m \\cdot v^{2}$." });
};

bloeckeA.push(
  block("elfeld-spannung-definition", spannungL1, spannungL2, spannungL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-potenzial", potL1, potL2, (rng) => fragen(rng, POT_3), { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-e-u-d", eudL1, eudL2, eudL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("elfeld-energiebilanz", ebL1, ebL2, ebL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
);

export const elfeldABlocks: BlockDef[] = bloeckeA;
