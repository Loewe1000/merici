// Jahrgang 12, Kapitel 2 „Magnetisches Feld“, zweiter Teil: Hall-Effekt (Herleitung, Anwendung), Felder von Spule und Leiter, Wien-Filter,
// spezifische Ladung des Elektrons (sim-messen am Fadenstrahlrohr), Teilchen in kombinierten Feldern.
import type { BlockDef, Rng } from "../types";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { dreifingerLoesung } from "../physik/dreifinger";
import { intro, selectGap, step, wahl, zuordnen } from "../physik/formatkit";
import { SIM_MESSEN_STANDARD, simMessen, type SimMessenSpec } from "../physik/simMessen";
import { K } from "../../sim/fadenstrahl/physik";
import {
  R, between, block, fragen, gg, herleitungStufen, pick, pickN, rechnen, rund, sg, umrechnenSchritt,
  type Frage, type Gen, type Rel, type Wert,
} from "./jg12-kit";
import { MU0, KT_MU0, achse, dfGap, dfStep, rn, RZ } from "./jg12-magfeld";

const de = (n: number) => String(n).replace(".", ",");

// ---- hall-herleitung
const HALL_H = {
  zeilen: [
    { tex: "$F_{\\mathrm{L}} = q \\cdot v \\cdot B$", grund: "Lorentzkraft auf einen Ladungsträger, der sich quer zum Magnetfeld bewegt" },
    { tex: "$F_{\\mathrm{el}} = q \\cdot E_{\\mathrm{H}}$", grund: "Kraft des elektrischen Gegenfeldes, das die verschobenen Ladungen aufbauen" },
    { tex: "$q \\cdot E_{\\mathrm{H}} = q \\cdot v \\cdot B$", grund: "Im Gleichgewicht sind die beiden Kräfte gleich groß" },
    { tex: "$E_{\\mathrm{H}} = v \\cdot B$", grund: "Die Ladung $q$ steht auf beiden Seiten und kürzt sich heraus" },
    { tex: "$U_{\\mathrm{H}} = E_{\\mathrm{H}} \\cdot b = B \\cdot v \\cdot b$", grund: "Das Gegenfeld ist homogen, die Spannung ist Feldstärke mal Breite $b$ des Plättchens" },
  ],
  luecken: [
    { f: "Wie lautet die Gleichgewichtsbedingung für die Ladungsträger?", r: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", w: ["$F_{\\mathrm{el}} + F_{\\mathrm{L}} = 0$ mit gleich gerichteten Kräften", "$F_{\\mathrm{el}} = 2 \\cdot F_{\\mathrm{L}}$", { text: "$F_{\\mathrm{el}} \\cdot F_{\\mathrm{L}} = 1$", grund: "Im Gleichgewicht sind die Beträge der beiden entgegengesetzten Kräfte gleich." }], h: "Die Ladungsträger werden nicht mehr zur Seite geschoben.", e: "Gleichgewicht heißt: gleich große, entgegengesetzte Kräfte." },
    { f: "Welche Zeile folgt, wenn du in $q \\cdot E_{\\mathrm{H}} = q \\cdot v \\cdot B$ durch $q$ teilst?", r: "$E_{\\mathrm{H}} = v \\cdot B$", w: ["$E_{\\mathrm{H}} = \\frac{v}{B}$", "$E_{\\mathrm{H}} = q \\cdot v \\cdot B$", { text: "$E_{\\mathrm{H}} = \\frac{B}{v}$", grund: "Beim Teilen durch $q$ bleiben $v$ und $B$ im Produkt stehen." }], h: "$q$ steht auf beiden Seiten als Faktor.", e: "Die Ladung kürzt sich heraus: $E_{\\mathrm{H}} = v \\cdot B$." },
  ] as { f: string; r: string; w: (string | { text: string; grund: string })[]; h: string; e: string }[],
};
const hallH = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const k = `${pick(rng, ["Durch ein dünnes Plättchen fließt Strom", "Ein Halbleiterplättchen wird von Strom durchflossen", "In einer Hallsonde fließt Strom durch ein Plättchen", "Ein Metallstreifen liegt quer zu einem Magnetfeld und führt Strom", "Ein Plättchen steht senkrecht zu den Feldlinien und wird von Strom durchflossen", "Eine Hallsonde liegt in einem homogenen Magnetfeld"])}. ${pick(rng, ["Leite die Hallspannung her.", "Begründe, wie die Hallspannung zustande kommt und wovon sie abhängt.", "Leite $U_{\\mathrm{H}}$ aus dem Kräftegleichgewicht her.", "Zeige, dass die Hallspannung das Produkt $B \\cdot v \\cdot b$ ist."])}`;
  return herleitungStufen(rng, { aufgabe: k, ...HALL_H }, stufe);
};

// ---- hall-anwenden
const hallL1: Gen = (rng) => {
  const B = pick(rng, [0.2, 0.5, 1, 1.5]), v = pick(rng, [0.1, 0.2, 0.5, 1, 2, 5]), b = pick(rng, [5, 10, 20]);
  return gg(rng, { rel: R.HALL, ziel: "U_H", vals: { B: [B, "T"], v: [v, "mm/s"], b: [b, "mm"] }, stufe: 1, einheit: "µV", units: ["µV", "mV", "V", "T"], context: "U_H berechnen", namen: { U_H: "Hallspannung", v: "Driftgeschwindigkeit", b: "Breite des Plättchens", B: "magnetische Flussdichte" },
    aufgabe: `Durch ein Metallplättchen der Breite ${sg(b, "mm", "b")} fließen die Ladungsträger mit der Driftgeschwindigkeit ${sg(v, "mm/s", "v")}. Das Magnetfeld hat ${sg(B, "T", "B")}. Wie groß ist die Hallspannung?`, antwort: "Die Hallspannung beträgt {wert}." });
};
const hallL2: Gen = (rng) => {
  const B = pick(rng, [0.1, 0.2, 0.4, 0.5, 0.8, 1, 1.5]), v = pick(rng, [0.2, 0.5, 1, 2, 5]), b = pick(rng, [5, 10, 20]);
  const U = rund(B * v * 1e-3 * b * 1e-3 * 1e6, 3);
  return gg(rng, { rel: R.HALL, ziel: "B", vals: { U_H: [U, "µV"], v: [v, "mm/s"], b: [b, "mm"] }, stufe: 2, einheit: "mT", units: ["mT", "T", "µT", "µV"], context: "B mit der Hallsonde", namen: { U_H: "gemessene Hallspannung", v: "Driftgeschwindigkeit", b: "Breite des Plättchens", B: "magnetische Flussdichte" },
    aufgabe: `Mit einer Hallsonde (Plättchenbreite ${sg(b, "mm", "b")}, Driftgeschwindigkeit ${sg(v, "mm/s", "v")}) misst du die Hallspannung ${sg(U, "µV", "U_H")}. Wie groß ist die magnetische Flussdichte am Messort?`, antwort: "Die magnetische Flussdichte beträgt {wert}." });
};
const HALL_AW3: { t: string; f: number }[] = [
  { t: "Die Stromstärke im Plättchen wird verdoppelt (Magnetfeld und Dicke gleich).", f: 2 }, { t: "Die Stromstärke wird halbiert.", f: 0.5 }, { t: "Das Plättchen wird bei gleicher Stromstärke halb so dick.", f: 2 },
  { t: "Das Plättchen wird bei gleicher Stromstärke doppelt so dick.", f: 0.5 }, { t: "Das Magnetfeld wird verdreifacht.", f: 3 }, { t: "Stromstärke und Dicke werden beide verdoppelt.", f: 1 }, { t: "Die Stromstärke wird verdoppelt und die Dicke halbiert.", f: 4 },
];
const ft = (f: number) => (f === 1 ? "Sie bleibt gleich." : f === 0.5 ? "Sie halbiert sich." : `Sie wird ${f}-mal so groß.`);
const hallL3: Gen = (rng) => {
  const a = pickN(rng, HALL_AW3, 2);
  return { context: "Dicke oder Stromstärke", intro: intro("In einer Hallsonde mit der Dicke $d$ des Plättchens und der Dichte $n$ der Ladungsträger gilt $U_{\\mathrm{H}} = \\frac{B \\cdot I}{n \\cdot e \\cdot d}$."),
    steps: a.map((x) => step(`${x.t} Wie ändert sich die Hallspannung?`, [wahl(rng, ft(x.f), [1, 2, 3, 0.5, 4].filter((y) => y !== x.f).slice(0, 3).map(ft))], "Setze die Änderung in die Formel ein. Welche Größen stehen im Zähler, welche im Nenner?", `Die Hallspannung ändert sich um den Faktor ${de(x.f)}.`)) };
};

// ---- magf-spule-formel
const SPU: Rel = { gl: "B = (μ_0 · μ_r · N · I) / l", links: "B", rechts: "μ_0*μ_r*N*I/l", sym: ["B", "μ_0", "μ_r", "N", "I", "l"], loes: { I: "B*l/(μ_0*μ_r*N)", N: "B*l/(μ_0*μ_r*I)" },
  falsch: [{ gleichung: "B = (μ_0 · μ_r · N · l) / I", grund: "Je länger die Spule bei gleicher Windungszahl, desto schwächer das Feld: $l$ steht im Nenner." }, { gleichung: "B = (μ_0 · N · I) · l", grund: "Je länger die Spule bei gleicher Windungszahl, desto schwächer das Feld." }, { gleichung: "B = (μ_0 · μ_r · I) / (N · l)", grund: "Mehr Windungen verstärken das Feld: $N$ steht im Zähler." }] };
const MUR1: Wert = [1, "1"];
const spuleSatz = (rng: Rng) => {
  const v = pick(rng, [
    { n: "die Stromstärke", g: "größer", r: "größer", f: "kleiner" }, { n: "die Stromstärke", g: "kleiner", r: "kleiner", f: "größer" },
    { n: "die Windungszahl (bei gleicher Länge)", g: "größer", r: "größer", f: "kleiner" }, { n: "die Windungszahl (bei gleicher Länge)", g: "kleiner", r: "kleiner", f: "größer" },
    { n: "die Länge der Spule (bei gleicher Windungszahl)", g: "größer", r: "kleiner", f: "größer" }, { n: "die Länge der Spule (bei gleicher Windungszahl)", g: "kleiner", r: "größer", f: "kleiner" },
    { n: "die Permeabilitätszahl des Kerns", g: "größer", r: "größer", f: "kleiner" }, { n: "die Permeabilitätszahl des Kerns", g: "kleiner", r: "kleiner", f: "größer" },
  ]);
  return { parts: [`Je ${v.g} ${v.n}, desto `, selectGap(rng, v.r, [v.f]), " ist die Flussdichte im Inneren der Spule."], erkl: `Aus $B = \\frac{\\mu_{0} \\cdot \\mu_{\\mathrm{r}} \\cdot N \\cdot I}{l}$ folgt: Ist ${v.n} ${v.g}, ist $B$ ${v.r}.` };
};
const spuleL1: Gen = (rng) => {
  const s = [spuleSatz(rng), spuleSatz(rng), spuleSatz(rng)];
  return { context: "je-desto", intro: intro("Die Flussdichte im Inneren einer langen Spule hängt von mehreren Größen ab: $B = \\frac{\\mu_{0} \\cdot \\mu_{\\mathrm{r}} \\cdot N \\cdot I}{l}$."),
    steps: s.map((x) => step("Ergänze den Satz.", [{ t: "text", parts: x.parts as never }], "Schau, ob die Größe in der Formel im Zähler oder im Nenner steht.", x.erkl)) };
};
const spuleL2: Gen = (rng) => {
  const N = pick(rng, [100, 200, 300, 500, 600, 1000]), I = pick(rng, [0.5, 1, 1.5, 2, 3, 4]), l = pick(rng, [10, 20, 25, 30, 40, 50]);
  return rechnen(rng, { stufe: 2, rel: SPU, ziel: "B", context: "B berechnen", vals: { μ_0: [MU0, "T·m/A"], μ_r: MUR1, N: [N, "1"], I: [I, "A"], l: [l, "cm"] }, einheit: "mT", units: ["mT", "T", "µT", "A"],
    aufgabe: `Eine lange Spule ohne Kern hat ${N} Windungen und die Länge ${sg(l, "cm", "l")}. Durch sie fließt der Strom ${sg(I, "A", "I")}. Verwende ${KT_MU0}. Wie groß ist die Flussdichte im Inneren der Spule? Für Luft gilt $\\mu_{\\mathrm{r}} = 1$.`,
    vor: [umrechnenSchritt([{ symbol: "l", wert: l, von: "cm", nach: "m" }])] });
};
const spuleL3: Gen = (rng) => {
  const N = pick(rng, [200, 300, 500, 600, 1000]), l = pick(rng, [20, 25, 30, 40, 50]), B = pick(rng, [2, 3, 4, 5, 8, 10]);
  const mur = pick(rng, [1, 1, 200, 400]);
  return rechnen(rng, { stufe: 3, rel: SPU, ziel: "I", context: mur === 1 ? "Strom für B (Luft)" : "Strom für B (Eisenkern)", vals: { μ_0: [MU0, "T·m/A"], μ_r: [mur, "1"], N: [N, "1"], B: [B, "mT"], l: [l, "cm"] }, einheit: "A", units: ["A", "mA", "kA", "mT"],
    aufgabe: `Eine Spule mit ${N} Windungen und der Länge ${sg(l, "cm", "l")} ${mur === 1 ? "hat keinen Kern" : `hat einen Eisenkern mit $\\mu_{\\mathrm{r}} = ${mur}$`}. Verwende ${KT_MU0}. Im Inneren soll die Flussdichte ${sg(B, "mT", "B")} entstehen. Welche Stromstärke ist nötig?`, relTol: 0.03 });
};

// ---- magf-hallsonde-messreihe
const SONDE_MSG = ["Du misst mit einer Hallsonde die Flussdichte im Inneren einer Spule bei verschiedenen Stromstärken.", "Mit einer Hallsonde misst du, wie die Flussdichte im Inneren einer langen Spule von der Stromstärke abhängt.", "Du stellst verschiedene Stromstärken ein und misst die Flussdichte in der Spule mit einer Hallsonde."];
const sondeL1: Gen = (rng) => {
  const spec: MessreiheSpec = {
    aufgabe: pick(rng, SONDE_MSG),
    stufe: 1, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "B", name: "Flussdichte", einheit: "mT" }, xs: pick(rng, [[0.5, 1, 1.5, 2, 2.5, 3], [1, 2, 3, 4, 5, 6]]), modell: "proportional", params: [pick(rng, [0.8, 1, 1.5, 1.6, 2, 3, 4, 5])], rauschen: 0.03,
    steigung: { einheit: "mT/A", units: ["mT/A", "mT", "A", "A/mT"] },
    deutung: { richtig: "Die Steigung gibt an, um wie viele Millitesla die Flussdichte je Ampere wächst.", falsch: ["Die Steigung ist die Windungszahl der Spule.", "Die Steigung ist die Länge der Spule.", "Die Steigung ist die größte Stromstärke."] },
  };
  const a = messreihe(spec, rng);
  return { intro: a.intro, steps: a.steps, context: "B gegen I" };
};
const sondeL2: Gen = (rng) => {
  const N = pick(rng, [300, 400, 500, 600, 800, 1000]);
  const slope = pick(rng, [1, 1.5, 2, 3, 4, 5]);
  const a = messreihe({
    aufgabe: `Eine Spule ohne Kern hat ${N} Windungen. Du misst mit der Hallsonde die Flussdichte in ihrem Inneren bei verschiedenen Stromstärken. Bestimme aus den Messwerten die Länge der Spule. Verwende ${KT_MU0}.`,
    stufe: 2, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "B", name: "Flussdichte", einheit: "mT" }, xs: pick(rng, [[0.5, 1, 1.5, 2, 2.5, 3], [1, 2, 3, 4, 5, 6]]), modell: "proportional", params: [slope], rauschen: 0.03,
    steigung: { einheit: "mT/A", units: ["mT/A", "mT", "A", "A/mT"] },
    ergebnis: { symbol: "l", name: "Länge der Spule", einheit: "cm", aus: (m) => (MU0 * N) / (m * 1e-3) * 100, formel: `$l = \\frac{\\mu_{0} \\cdot N}{m}$ mit $N = ${N}$` },
    deutung: { richtig: "Die Steigung ist $\\frac{\\mu_{0} \\cdot N}{l}$: Sie sagt, wie stark das Feld je Ampere Stromstärke wächst.", falsch: ["Die Steigung ist die Windungszahl.", "Die Steigung ist die Länge der Spule.", "Die Steigung ist die Permeabilitätszahl."] },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: "Länge aus Steigung" };
};
const sondeL3: Gen = (rng) => {
  const N = pick(rng, [300, 400, 500, 600]), l = pick(rng, [25, 30, 40, 50]);
  const slope = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1]); // mT je mA = T je A
  const mur = rund(slope * (l / 100) / (MU0 * N), 3);
  const a = messreihe({
    aufgabe: `Eine Spule mit ${N} Windungen und der Länge ${sg(l, "cm", "l")} enthält einen Eisenkern. Du misst mit der Hallsonde die Flussdichte im Inneren bei verschiedenen Stromstärken. Bestimme aus den Messwerten die Permeabilitätszahl des Eisens. Verwende ${KT_MU0}.`,
    stufe: 3, x: { symbol: "I", name: "Stromstärke", einheit: "mA" }, y: { symbol: "B", name: "Flussdichte", einheit: "mT" }, xs: [100, 200, 300, 400, 500, 600], modell: "proportional", params: [slope], rauschen: 0.03,
    steigung: { einheit: "mT/mA", units: ["mT/mA", "mT", "mA", "mA/mT"] },
    deutung: { richtig: "Die Steigung ist $\\frac{\\mu_{0} \\cdot \\mu_{\\mathrm{r}} \\cdot N}{l}$: Sie ist um den Faktor $\\mu_{\\mathrm{r}}$ größer als ohne Kern.", falsch: ["Die Steigung ist die Permeabilitätszahl.", "Die Steigung ist die Windungszahl.", "Die Steigung ist die größte Flussdichte."] },
  }, rng);
  const steps = [...a.steps, step("Berechne die Permeabilitätszahl $\\mu_{\\mathrm{r}}$ des Kerns aus der Steigung $m$ der Ausgleichsgeraden. Beachte: $1\\,\\mathsf{\\frac{mT}{mA}} = 1\\,\\mathsf{\\frac{T}{A}}$.", [{ t: "text", parts: ["$\\mu_{\\mathrm{r}} =$ ", { gap: "number", answer: mur, decimal: true, relTolerance: 0.12 }] }],
    "Löse $m = \\frac{\\mu_{0} \\cdot \\mu_{\\mathrm{r}} \\cdot N}{l}$ nach $\\mu_{\\mathrm{r}}$ auf. Rechne $l$ in Metern.", `$\\mu_{\\mathrm{r}} = \\frac{m \\cdot l}{\\mu_{0} \\cdot N}$ ergibt etwa ${String(mur).replace(".", ",")}. Der Eisenkern verstärkt das Feld um diesen Faktor.`)];
  return { intro: a.intro, steps, context: "Eisenkern" };
};

// ---- magf-leiter-feld
const lfSatz = (rng: Rng) => {
  const v = pick(rng, [
    { n: "die Stromstärke im Leiter", g: "größer", r: "stärker", f: "schwächer" }, { n: "die Stromstärke im Leiter", g: "kleiner", r: "schwächer", f: "stärker" },
    { n: "der Abstand vom Leiter", g: "größer", r: "schwächer", f: "stärker" }, { n: "der Abstand vom Leiter", g: "kleiner", r: "stärker", f: "schwächer" },
  ]);
  return { parts: [`Je ${v.g} ${v.n}, desto `, selectGap(rng, v.r, [v.f]), " ist das Magnetfeld."], erkl: `Für das Feld eines geraden Leiters gilt $B \\sim \\frac{I}{r}$: Ist ${v.n} ${v.g}, ist das Feld ${v.r}.` };
};
const leiterfeldL1: Gen = (rng) => {
  const s = pickN(rng, [0, 1, 2, 3].map(() => lfSatz(rng)), 3);
  return { context: pick(rng, ["Strom und Abstand", "Leiterfeld", "Gerader Leiter"]), intro: intro(pick(rng, ["Ein langer, gerader Leiter führt Strom.", "Durch einen langen Draht fließt Strom.", "Ein gerader Leiter wird von Strom durchflossen."])),
    steps: s.map((x) => step("Ergänze den Satz.", [{ t: "text", parts: x.parts as never }], "Das Feld nimmt mit der Stromstärke zu und mit dem Abstand ab.", x.erkl)) };
};
const leiterfeldL2: Gen = (rng) => {
  const B1 = pick(rng, [40, 60, 80, 120, 150, 240]), r1 = pick(rng, [1, 2, 3, 4, 5]);
  const k = pick(rng, [2, 3, 0.5, 4, 5]);
  const B2 = rund(B1 / k, 4);
  return { context: "Abstand ändern", intro: intro(`Im Abstand ${sg(r1, "cm", "r_1")} von einem langen, geraden Leiter misst du die Flussdichte ${sg(B1, "µT", "B_1")}.`),
    steps: [step(`Wie groß ist die Flussdichte im Abstand ${sg(rund(r1 * k, 4), "cm", "r_2")}? Die Stromstärke bleibt gleich.`, [{ t: "groesse", draw: { gap: "groesse", answer: B2, unit: "µT", unitMode: "any", relTolerance: 0.02, label: "$B_{2} =$", units: ["µT", "mT", "T", "cm"] } }],
      "Die Flussdichte ist antiproportional zum Abstand: Wird der Abstand $k$-mal so groß, wird $B$ auf den $k$-ten Teil kleiner.", `$B \\sim \\frac{1}{r}$: Der Abstand wird ${de(k)}-mal so groß, also ist $B_{2} = \\frac{B_{1}}{${de(k)}}$ = ${sg(B2, "µT", "B_2")}.`)] };
};
const leiterfeldL3: Gen = (rng) => {
  const gleich = rng() < 0.5;
  const B1 = pick(rng, [40, 60, 80, 100, 120]);
  const f = pick(rng, [0.5, 1, 1.5, 2]); // I2/I1 bei gleichem Abstand
  const B2 = B1 * f;
  const ges = gleich ? Math.abs(B1 - B2) : B1 + B2;
  return { context: gleich ? "gleicher Strom" : "Gegenstrom", intro: intro(`Zwei lange, parallele Leiter liegen in der Zeichenebene im Abstand ${sg(10, "cm")}. Ein Punkt $P$ liegt genau in der Mitte zwischen ihnen. Leiter 1 erzeugt dort ${sg(B1, "µT", "B_1")}. Die Stromstärke in Leiter 2 ist das ${de(f)}-Fache der Stromstärke in Leiter 1. Die Ströme fließen ${gleich ? "in dieselbe Richtung" : "in entgegengesetzte Richtungen"}.`),
    steps: [
      step("Wie groß ist die Flussdichte von Leiter 2 am Punkt $P$?", [{ t: "groesse", draw: { gap: "groesse", answer: B2, unit: "µT", unitMode: "any", relTolerance: 0.02, label: "$B_{2} =$", units: ["µT", "mT", "T", "A"] } }],
        "Beide Leiter sind gleich weit von $P$ entfernt. Dann ist das Feld proportional zur Stromstärke.", `$B_{2} = ${de(f)} \\cdot B_{1}$ = ${sg(B2, "µT", "B_2")}.`),
      step("Wie verhalten sich die beiden Felder in der Mitte zwischen den Leitern?", [wahl(rng, gleich ? "Sie haben entgegengesetzte Richtung und subtrahieren sich." : "Sie haben dieselbe Richtung und addieren sich.", [gleich ? "Sie haben dieselbe Richtung und addieren sich." : "Sie haben entgegengesetzte Richtung und subtrahieren sich.", "Sie stehen senkrecht aufeinander.", "Sie sind immer null."])],
        "Rechte-Hand-Regel für beide Leiter: Welche Richtung hat das Feld zwischen den Leitern?", gleich ? "Bei gleicher Stromrichtung zeigen die Felder zwischen den Leitern entgegengesetzt." : "Bei Gegenstrom zeigen die Felder zwischen den Leitern in dieselbe Richtung."),
      step("Wie groß ist die resultierende Flussdichte am Punkt $P$?", [{ t: "groesse", draw: { gap: "groesse", answer: ges, unit: "µT", unitMode: "any", relTolerance: 0.02, label: "$B =$", units: ["µT", "mT", "T", "A"] } }],
        gleich ? "Subtrahiere die Beträge." : "Addiere die Beträge.", gleich ? `${de(Math.max(B1, B2))} µT − ${de(Math.min(B1, B2))} µT = ${de(ges)} µT.` : `${de(B1)} µT + ${de(B2)} µT = ${de(ges)} µT.`),
    ] };
};

// ===========================================================================
// 2.5 Elektronen haben eine Masse

// ---- ladtr-wien-filter
const wienL1: Gen = (rng) => {
  const s = between(rng, 0, 5);
  const e = pick(rng, [0, 1, 2, 3, 4, 5].filter((i) => achse(i) !== achse(s)));
  const kraft = e ^ 1;
  const gap = dfGap("positiv", { strom: s, kraft }, ["feld"]);
  const o = dreifingerLoesung(gap);
  return { intro: [], context: "Richtung von B", steps: [dfStep(`Positiv geladene Teilchen fliegen ${rn(s)} durch einen Wien-Filter. Das elektrische Feld zeigt ${rn(e)}. Die Teilchen mit der richtigen Geschwindigkeit sollen geradeaus durchfliegen. Dazu muss die magnetische Kraft der elektrischen Kraft entgegenwirken. In welche Richtung muss das Magnetfeld zeigen?`, gap, "Teilchen",
    "Die elektrische Kraft auf positive Teilchen zeigt in Richtung von $E$. Die magnetische Kraft muss entgegengesetzt zeigen. Rechte Hand: Daumen in Bewegungsrichtung, Mittelfinger in Richtung der magnetischen Kraft, Zeigefinger zeigt das Feld.", `Die magnetische Kraft zeigt ${rn(kraft)}. Daumen ${RZ[s]}, Mittelfinger ${RZ[kraft]}: Der Zeigefinger zeigt ${rn(o.feld)}.`)] };
};
const wienL2: Gen = (rng) => {
  const E = pick(rng, [2, 4, 5, 10, 20, 50]), B = pick(rng, [1, 2, 4, 5, 10, 20]);
  return gg(rng, { rel: R.VEB, ziel: "v", vals: { E: [E, "kV/m"], B: [B, "mT"] }, stufe: 2, einheit: "km/s", units: ["km/s", "m/s", "Mm/s", "kV/m"], context: "Auswahlgeschwindigkeit", namen: { v: "ausgewählte Geschwindigkeit", E: "elektrische Feldstärke", B: "magnetische Flussdichte" },
    aufgabe: `In einem Wien-Filter herrscht ein elektrisches Feld mit ${sg(E, "kV/m", "E")} und ein dazu senkrechtes Magnetfeld mit ${sg(B, "mT", "B")}. Welche Geschwindigkeit haben die Teilchen, die den Filter ungehindert passieren?`, antwort: "Die Teilchen haben die Geschwindigkeit {wert}." });
};
const WIEN_3: Frage[] = [
  { f: "Ein Teilchen im Wien-Filter ist schneller als die Auswahlgeschwindigkeit $\\frac{E}{B}$. Was geschieht mit ihm?", r: "Die magnetische Kraft überwiegt die elektrische, das Teilchen wird in Richtung der magnetischen Kraft abgelenkt.", w: ["Die elektrische Kraft überwiegt, das Teilchen wird in Feldrichtung abgelenkt.", "Es fliegt geradeaus durch.", "Es bleibt im Filter stehen."], h: "Die magnetische Kraft $q \\cdot v \\cdot B$ wächst mit der Geschwindigkeit, die elektrische $q \\cdot E$ nicht.", e: "Bei $v > \\frac{E}{B}$ ist $q \\cdot v \\cdot B > q \\cdot E$. Die Kräfte heben sich nicht auf, das Teilchen wird abgelenkt." },
  { f: "Ein Teilchen im Wien-Filter ist langsamer als $\\frac{E}{B}$. Was geschieht mit ihm?", r: "Die elektrische Kraft überwiegt, das Teilchen wird in Richtung der elektrischen Kraft abgelenkt.", w: ["Die magnetische Kraft überwiegt.", "Es fliegt geradeaus durch.", "Es wird beschleunigt, bis es $\\frac{E}{B}$ erreicht."], h: "Die magnetische Kraft ist bei kleiner Geschwindigkeit klein.", e: "Bei $v < \\frac{E}{B}$ ist die magnetische Kraft kleiner als die elektrische, die Kräfte heben sich nicht auf." },
  { f: "Warum kommt es auf die Ladung des Teilchens nicht an, ob es den Wien-Filter passiert?", r: "Die Ladung steht in der elektrischen und in der magnetischen Kraft und kürzt sich heraus.", w: ["Weil sich Ladungen nicht im Feld bewegen.", "Weil das Magnetfeld nur auf neutrale Teilchen wirkt.", "Weil die Masse die Ladung ausgleicht."], h: "Schreibe beide Kräfte auf und setze sie gleich.", e: "$q \\cdot E = q \\cdot v \\cdot B$ gibt $v = \\frac{E}{B}$ ohne $q$." },
  { f: "Der Wien-Filter lässt nur Teilchen mit einer bestimmten ... durch.", r: "Geschwindigkeit", w: ["Masse", "Ladung", "Farbe"], h: "Das Gleichgewicht der Kräfte legt eine einzige Größe fest.", e: "Der Filter wählt eine Geschwindigkeit aus: $v = \\frac{E}{B}$." },
  { f: "Du verdoppelst die elektrische Feldstärke und lässt $B$ gleich. Wie ändert sich die Auswahlgeschwindigkeit?", r: "Sie verdoppelt sich.", w: ["Sie halbiert sich.", "Sie bleibt gleich.", "Sie vervierfacht sich."], h: "Betrachte $v = \\frac{E}{B}$.", e: "$v = \\frac{E}{B}$ ist proportional zu $E$." },
  { f: "Du verdoppelst die magnetische Flussdichte und lässt $E$ gleich. Wie ändert sich die Auswahlgeschwindigkeit?", r: "Sie halbiert sich.", w: ["Sie verdoppelt sich.", "Sie bleibt gleich.", "Sie wird zu null."], h: "Betrachte $v = \\frac{E}{B}$.", e: "$v = \\frac{E}{B}$ ist antiproportional zu $B$." },
];

// ---- ladtr-wien-herleitung
const WIEN_H = {
  zeilen: [
    { tex: "$F_{\\mathrm{el}} = q \\cdot E$", grund: "Elektrische Kraft auf die Ladung im Feld" },
    { tex: "$F_{\\mathrm{L}} = q \\cdot v \\cdot B$", grund: "Lorentzkraft auf das Teilchen, das sich senkrecht zum Magnetfeld bewegt" },
    { tex: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", grund: "Bedingung für geradlinige Bewegung: Die Kräfte sind gleich groß und entgegengesetzt" },
    { tex: "$q \\cdot E = q \\cdot v \\cdot B$", grund: "Die beiden Kräfte werden eingesetzt" },
    { tex: "$v = \\frac{E}{B}$", grund: "Teilen durch $q \\cdot B$: Die Ladung kürzt sich heraus" },
  ],
  luecken: [
    { f: "Wie lautet die Bedingung für das geradlinige Durchfliegen?", r: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", w: ["$F_{\\mathrm{el}} > F_{\\mathrm{L}}$", "$F_{\\mathrm{el}} < F_{\\mathrm{L}}$", { text: "$F_{\\mathrm{el}} = 0$", grund: "Die elektrische Kraft ist ungleich 0 und wird von der Lorentzkraft aufgehoben." }], h: "Das Teilchen soll weder nach der einen noch nach der anderen Seite abgelenkt werden.", e: "Gleichgewicht der Kräfte, die Richtung ändert sich nicht." },
    { f: "Welche Zeile folgt, wenn du $q \\cdot E = q \\cdot v \\cdot B$ nach $v$ umstellst?", r: "$v = \\frac{E}{B}$", w: ["$v = E \\cdot B$", { text: "$v = \\frac{B}{E}$", grund: "Zähler und Nenner sind vertauscht: Die elektrische Feldstärke steht oben." }, "$v = \\frac{q \\cdot E}{B}$"], h: "Teile durch $q$ und durch $B$.", e: "$q$ kürzt sich, es bleibt $v = \\frac{E}{B}$." },
  ] as { f: string; r: string; w: (string | { text: string; grund: string })[]; h: string; e: string }[],
};
const wienH = (stufe: 1 | 2 | 3): Gen => (rng) => herleitungStufen(rng, { aufgabe: `${pick(rng, ["Teilchen durchfliegen einen Wien-Filter, in dem ein elektrisches und ein magnetisches Feld senkrecht aufeinander stehen.", "Ein Geschwindigkeitsfilter besteht aus gekreuzten elektrischen und magnetischen Feldern.", "In einem Wien-Filter werden geladene Teilchen nach ihrer Geschwindigkeit ausgewählt.", "Ein Teilchenstrahl durchläuft ein Gebiet mit gekreuztem E- und B-Feld.", "Vor einem Massenspektrometer steht ein Wien-Filter.", "Geladene Teilchen fliegen senkrecht zu zwei gekreuzten Feldern."])} ${pick(rng, ["Leite die Geschwindigkeit her, mit der die Teilchen geradeaus fliegen.", "Zeige, bei welcher Geschwindigkeit die Teilchen nicht abgelenkt werden.", "Leite die Auswahlgeschwindigkeit her.", "Begründe, welche Geschwindigkeit der Filter auswählt."])}`, ...WIEN_H }, stufe);

// ---- ladtr-spez-ladung
const PRINZIP = [
  { s: "Beschleunigung der Elektronen", w: "Die Elektronen durchlaufen die Spannung $U$ und gewinnen die Energie $e \\cdot U$." },
  { s: "Kreisbahn der Elektronen", w: "Die Lorentzkraft steht senkrecht zur Geschwindigkeit und wirkt als Zentripetalkraft." },
  { s: "Helmholtz-Spulen", w: "Sie erzeugen ein nahezu homogenes Magnetfeld, das aus dem Spulenstrom folgt." },
  { s: "Leuchtspur im Rohr", w: "Das Restgas im Rohr leuchtet entlang der Bahn auf und macht sie sichtbar." },
  { s: "Messgrößen", w: "Spannung, Spulenstrom und Bahnradius werden gemessen." },
  { s: "Glühkathode", w: "Sie sendet Elektronen aus, die danach beschleunigt werden." },
  { s: "Beschleunigungsspannung", w: "Sie legt fest, mit welcher Energie die Elektronen in das Magnetfeld eintreten." },
  { s: "Umpolen der Spulen", w: "Es kehrt die Richtung der Lorentzkraft um, die Bahn dreht sich dann in die andere Richtung." },
];
const spezL1: Gen = (rng) => {
  const p = pickN(rng, PRINZIP, 4);
  return { context: "Prinzip", intro: intro("Mit dem Fadenstrahlrohr bestimmst du die spezifische Ladung $\\frac{e}{m}$ des Elektrons."),
    steps: [step("Ordne jedem Teil des Versuchs seine Aufgabe zu.", [zuordnen(rng, p.map((x) => ({ links: x.s, rechts: x.w })), pickN(rng, PRINZIP.filter((x) => !p.includes(x)), 1).map((x) => x.w))],
      "Überlege, welcher Teil das Elektron beschleunigt, welcher es auf die Kreisbahn zwingt und was man misst.", p.map((x) => `${x.s}: ${x.w}`).join(" "))] };
};
const spezL2: Gen = (rng) => {
  const B = pick(rng, [1, 1.2, 1.5, 1.8, 2]) , r = pick(rng, [2, 3, 4, 5]);
  const U = rund((K.e / K.m) * (B * 1e-3 * r * 1e-2) ** 2 / 2, 3);
  const em = (2 * U) / ((B * 1e-3) ** 2 * (r * 1e-2) ** 2);
  return { context: "e/m berechnen", intro: intro(`Im Fadenstrahlrohr werden Elektronen mit der Spannung ${sg(U, "V", "U_B")} beschleunigt. Ein Helmholtz-Spulenpaar erzeugt das Magnetfeld ${sg(B, "mT", "B")}. Die Elektronen laufen auf einer Kreisbahn mit dem Radius ${sg(r, "cm", "r")}.`),
    steps: [
      step("Welche Gleichung folgt aus $e \\cdot U_{\\mathrm{B}} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ und $e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}$ für die spezifische Ladung?", [wahl(rng, "$\\frac{e}{m} = \\frac{2 \\cdot U_{\\mathrm{B}}}{B^{2} \\cdot r^{2}}$", [{ text: "$\\frac{e}{m} = \\frac{U_{\\mathrm{B}}}{B \\cdot r}$", grund: "Die Gleichung folgt aus dem Quadrat der Geschwindigkeit: $B$ und $r$ stehen im Quadrat, und der Faktor 2 fehlt." }, "$\\frac{e}{m} = \\frac{B^{2} \\cdot r^{2}}{2 \\cdot U_{\\mathrm{B}}}$", "$\\frac{e}{m} = 2 \\cdot U_{\\mathrm{B}} \\cdot B^{2} \\cdot r^{2}$"])],
        "Eliminiere die Geschwindigkeit $v$: Stelle die zweite Gleichung nach $v$ um und setze in die erste ein.", "Die Herleitung führt auf $\\frac{e}{m} = \\frac{2 \\cdot U_{\\mathrm{B}}}{B^{2} \\cdot r^{2}}$."),
      step("Berechne die spezifische Ladung. Gib sie in Einheiten von $10^{11}\\,\\mathsf{\\frac{C}{kg}}$ an.", [{ t: "text", parts: ["$\\frac{e}{m} =$ ", { gap: "number", answer: rund(em / 1e11, 3), decimal: true, relTolerance: 0.03 }, " $\\cdot\\,10^{11}\\,\\mathsf{\\frac{C}{kg}}$"] }],
        "Rechne die Flussdichte in Tesla und den Radius in Metern.", `$\\frac{e}{m} = \\frac{2 \\cdot ${de(U)}\\,\\mathsf{V}}{(${de(B)}\\,\\mathsf{mT})^{2} \\cdot (${r}\\,\\mathsf{cm})^{2}}$ ergibt etwa ${de(rund(em / 1e11, 3))} $\\cdot\\,10^{11}\\,\\mathsf{\\frac{C}{kg}}$. Der Literaturwert ist $1{,}76 \\cdot 10^{11}\\,\\mathsf{\\frac{C}{kg}}$.`),
    ] };
};
const spezL3: Gen = (rng) => {
  for (let i = 0; i < 40; i++) {
    const spec: SimMessenSpec = pick(rng, [{ strom: 1.5, spannungen: [100, 200, 300] }, { strom: 1.5, spannungen: [150, 250, 350] }, { strom: 1.2, spannungen: [100, 150, 200] }, { strom: 1.8, spannungen: [120, 200, 280] }, { strom: 2, spannungen: [200, 300, 400] }, SIM_MESSEN_STANDARD]) as SimMessenSpec;
    try {
      const a = simMessen(spec, rng);
      const step5 = step("Mit der spezifischen Ladung kannst du die Masse des Elektrons bestimmen. Die Elementarladung ist $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$. Berechne $m = \\frac{e}{e/m}$ aus deinem Wert und gib sie in Einheiten von $10^{-31}\\,\\mathsf{kg}$ an.",
        [{ t: "text", parts: ["$m =$ ", { gap: "number", answer: rund(K.m * 1e31, 3), decimal: true, relTolerance: 0.1 }, " $\\cdot\\,10^{-31}\\,\\mathsf{kg}$"] }],
        "Teile die Elementarladung durch die spezifische Ladung aus der Auswertung.", `$m = \\frac{e}{e/m}$ ergibt etwa $9{,}1 \\cdot 10^{-31}\\,\\mathsf{kg}$ (Literaturwert $9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$).`);
      return { intro: a.intro, steps: [...a.steps, step5], context: `Spulenstrom ${spec.strom} A` };
    } catch { /* anderer Aufbau */ }
  }
  throw new Error("spezL3: kein ablesbarer Aufbau");
};

// ---- ladtr-fadenstrahl-herleitung
const FADEN_H = {
  zeilen: [
    { tex: "$e \\cdot U_{\\mathrm{B}} = \\frac{1}{2} \\cdot m \\cdot v^{2}$", grund: "Energiebilanz: Die Elektronen gewinnen beim Beschleunigen die Bewegungsenergie" },
    { tex: "$e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}$", grund: "Die Lorentzkraft wirkt als Zentripetalkraft auf der Kreisbahn" },
    { tex: "$v = \\frac{e \\cdot B \\cdot r}{m}$", grund: "Die Kräftegleichung wird nach $v$ umgestellt (Kürzen durch $v$)" },
    { tex: "$e \\cdot U_{\\mathrm{B}} = \\frac{1}{2} \\cdot m \\cdot \\left(\\frac{e \\cdot B \\cdot r}{m}\\right)^{2}$", grund: "Die Geschwindigkeit $v$ wird in die Energiebilanz eingesetzt" },
    { tex: "$\\frac{e}{m} = \\frac{2 \\cdot U_{\\mathrm{B}}}{B^{2} \\cdot r^{2}}$", grund: "Nach $\\frac{e}{m}$ umstellen und kürzen" },
  ],
  luecken: [
    { f: "Welche Kraft liefert die Zentripetalkraft auf der Kreisbahn im Magnetfeld?", r: "Die Lorentzkraft $F_{\\mathrm{L}} = e \\cdot v \\cdot B$", w: ["Die Gewichtskraft des Elektrons", { text: "Die elektrische Kraft $e \\cdot E$", grund: "Im Fadenstrahlrohr gibt es auf der Kreisbahn kein elektrisches Feld, nur das Magnetfeld." }, "Die Reibung im Restgas"], h: "Nur das Magnetfeld wirkt auf der Bahn.", e: "Die Lorentzkraft steht senkrecht zur Geschwindigkeit und zeigt zum Kreismittelpunkt." },
    { f: "Welche Zeile erhältst du aus $e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}$ nach dem Umstellen nach $v$?", r: "$v = \\frac{e \\cdot B \\cdot r}{m}$", w: ["$v = \\frac{m}{e \\cdot B \\cdot r}$", { text: "$v = e \\cdot B \\cdot r \\cdot m$", grund: "Die Masse steht im Nenner." }, "$v = \\frac{e \\cdot B}{m \\cdot r}$"], h: "Teile durch $v$, dann multipliziere mit $r$ und teile durch $m$.", e: "$e \\cdot B = \\frac{m \\cdot v}{r}$, also $v = \\frac{e \\cdot B \\cdot r}{m}$." },
  ] as { f: string; r: string; w: (string | { text: string; grund: string })[]; h: string; e: string }[],
};
const fadenH = (stufe: 1 | 2 | 3): Gen => (rng) => herleitungStufen(rng, { aufgabe: `${pick(rng, ["Elektronen werden im Fadenstrahlrohr mit der Spannung $U_{\\mathrm{B}}$ beschleunigt und laufen im Magnetfeld auf einer Kreisbahn.", "Im Fadenstrahlrohr laufen Elektronen nach dem Beschleunigen auf einem Kreis.", "Ein Helmholtz-Spulenpaar lenkt den Elektronenstrahl im Fadenstrahlrohr auf eine Kreisbahn.", "Aus Beschleunigungsspannung, Flussdichte und Radius soll die spezifische Ladung folgen.", "Der Elektronenstrahl im Fadenstrahlrohr zeichnet eine leuchtende Kreisbahn.", "Du misst im Fadenstrahlrohr den Radius der Bahn bei bekannter Spannung und bekanntem Feld."])} ${pick(rng, ["Leite eine Gleichung für $\\frac{e}{m}$ her.", "Leite her, wie man $\\frac{e}{m}$ aus $U_{\\mathrm{B}}$, $B$ und $r$ berechnet.", "Bestimme $\\frac{e}{m}$ aus den Messgrößen.", "Zeige, wie die spezifische Ladung des Elektrons aus dem Versuch folgt."])}`, ...FADEN_H }, stufe);

// ---- ladtr-felder-kombination
const KOMB_1: Frage[] = [
  { f: "Ein geladenes Teilchen fliegt senkrecht zu den Feldlinien in ein homogenes elektrisches Feld. Welche Bahn beschreibt es?", r: "Eine Parabel.", w: ["Einen Kreis.", "Eine Gerade.", "Eine Spirale."], h: "Die Kraft hat immer dieselbe Richtung und denselben Betrag.", e: "Quer zur Flugrichtung wirkt eine konstante Kraft: Die Bahn ist wie beim waagerechten Wurf eine Parabel." },
  { f: "Ein geladenes Teilchen fliegt senkrecht zu den Feldlinien in ein homogenes Magnetfeld. Welche Bahn beschreibt es?", r: "Einen Kreis.", w: ["Eine Parabel.", "Eine Gerade.", "Eine Hyperbel."], h: "Die Lorentzkraft steht immer senkrecht zur Geschwindigkeit.", e: "Die Kraft ändert nur die Richtung der Geschwindigkeit, nicht ihren Betrag: Kreisbahn." },
  { f: "Ein Teilchen fliegt parallel zu den Feldlinien in ein homogenes Magnetfeld. Welche Bahn beschreibt es?", r: "Es fliegt geradeaus weiter, weil keine Lorentzkraft wirkt.", w: ["Es läuft auf einem Kreis.", "Es läuft auf einer Parabel.", "Es bleibt stehen."], h: "Die Lorentzkraft verschwindet, wenn $v$ parallel zu $B$ ist.", e: "$F_{\\mathrm{L}} = q \\cdot v \\cdot B \\cdot \\sin(\\alpha)$ mit $\\alpha = 0$ ist null." },
  { f: "Ein Teilchen fliegt parallel zu den Feldlinien in ein homogenes elektrisches Feld. Wie verändert sich seine Bewegung?", r: "Es wird schneller oder langsamer, die Bahn bleibt eine Gerade.", w: ["Es läuft auf einem Kreis.", "Es läuft auf einer Parabel.", "Es wird nicht beeinflusst."], h: "Die elektrische Kraft wirkt in oder gegen die Flugrichtung.", e: "Die Kraft ist parallel zur Bewegung: Der Betrag der Geschwindigkeit ändert sich, die Richtung bleibt." },
  { f: "Welche Größe ändert die elektrische Kraft auf ein Teilchen im Plattenkondensator, nicht aber die magnetische Kraft im Magnetfeld?", r: "Die Ruhe des Teilchens: Auf ruhende Teilchen wirkt nur die elektrische Kraft.", w: ["Die Masse des Teilchens.", "Die Farbe der Platten.", "Die Temperatur des Teilchens."], h: "Die Lorentzkraft ist proportional zu $v$.", e: "Ein ruhendes Teilchen spürt keine Lorentzkraft, wohl aber die elektrische Kraft." },
  { f: "Wie viel Energie nimmt ein Teilchen auf einer Kreisbahn im Magnetfeld auf?", r: "Keine, die Lorentzkraft verrichtet keine Arbeit.", w: ["Die Energie $q \\cdot v \\cdot B \\cdot r$.", "Genau $\\frac{1}{2} \\cdot m \\cdot v^{2}$ je Umlauf.", "Sie nimmt mit jedem Umlauf zu."], h: "Wie steht die Kraft zur Bewegungsrichtung?", e: "Kraft senkrecht zur Bewegung: keine Arbeit, der Betrag der Geschwindigkeit bleibt." },
];
const KOMB_2: Frage[] = [
  { f: "In einem Wien-Filter fliegen Teilchen mit der Geschwindigkeit $v = \\frac{E}{B}$ ein. Welche Bahn beschreiben sie?", r: "Eine Gerade, weil sich elektrische und magnetische Kraft aufheben.", w: ["Eine Parabel.", "Einen Kreis.", "Eine Spirale."], h: "Welche Kräfte wirken, und wie groß sind sie?", e: "Bei $F_{\\mathrm{el}} = F_{\\mathrm{L}}$ ist die resultierende Kraft null: Die Teilchen fliegen geradeaus." },
  { f: "Die Teilchen sind in einem Wien-Filter genau so schnell wie $\\frac{E}{B}$. Nun werden $E$ und $B$ beide verdoppelt. Was geschieht?", r: "Die Teilchen fliegen weiter geradeaus, denn $\\frac{E}{B}$ bleibt gleich.", w: ["Die Teilchen werden abgelenkt.", "Die Teilchen werden schneller.", "Die Teilchen bleiben stehen."], h: "Berechne die neue Auswahlgeschwindigkeit.", e: "$\\frac{2 \\cdot E}{2 \\cdot B} = \\frac{E}{B}$." },
  { f: "Elektrisches und magnetisches Feld stehen senkrecht zueinander und senkrecht zur Flugrichtung. Welche der Kräfte ändert bei Teilchen mit $v = \\frac{E}{B}$ ihre Richtung nicht?", r: "Beide Kräfte haben konstante Richtung und heben sich auf.", w: ["Nur die elektrische Kraft.", "Nur die magnetische Kraft.", "Keine der beiden Kräfte."], h: "Die Teilchen fliegen geradeaus.", e: "Beide Kräfte bleiben konstant, ihre Summe ist null." },
  { f: "Ein Teilchenstrahl durchläuft zuerst einen Wien-Filter und dann ein reines Magnetfeld. Was passiert im Magnetfeld?", r: "Die Teilchen laufen auf einem Kreisbogen. Der Radius hängt von $\\frac{m}{q}$ ab.", w: ["Sie fliegen geradeaus weiter.", "Sie laufen auf einer Parabel.", "Alle Teilchen laufen auf demselben Kreis."], h: "Im reinen Magnetfeld wirkt nur die Lorentzkraft.", e: "Kreisbahn mit $r = \\frac{m \\cdot v}{q \\cdot B}$. Bei gleichem $v$ ordnet $r$ die Teilchen nach $\\frac{m}{q}$." },
  { f: "Welche Bahn hat ein Teilchen, das schräg zu den Feldlinien in ein Magnetfeld fliegt?", r: "Eine Schraubenlinie: Kreisbewegung senkrecht zum Feld und gleichförmige Bewegung entlang des Feldes.", w: ["Eine Parabel.", "Eine Gerade.", "Ein ebener Kreis."], h: "Zerlege die Geschwindigkeit in eine Komponente parallel und eine senkrecht zu $B$.", e: "Die parallele Komponente bleibt, die senkrechte erzeugt die Kreisbewegung." },
  { f: "Im Gleichgewichtsfall $q \\cdot E = q \\cdot v \\cdot B$ wird die Ladung des Teilchens verdoppelt. Was geschieht?", r: "Nichts, das Gleichgewicht bleibt bestehen, denn $q$ kürzt sich heraus.", w: ["Das Teilchen wird abgelenkt.", "Das Teilchen wird schneller.", "Das Teilchen bleibt stehen."], h: "Steht $q$ auf beiden Seiten?", e: "Beide Kräfte wachsen im selben Verhältnis." },
];
const KOMB_3: Frage[] = [
  { f: "In einem Wien-Filter wird die elektrische Spannung erhöht, $B$ bleibt gleich. Ein Teilchen, das vorher geradeaus flog, fliegt jetzt ...", r: "in Richtung der elektrischen Kraft abgelenkt, denn die elektrische Kraft ist jetzt größer als die magnetische.", w: ["in Richtung der magnetischen Kraft abgelenkt.", "weiter geradeaus.", "schneller geradeaus."], h: "Vergleiche $q \\cdot E$ mit $q \\cdot v \\cdot B$.", e: "Nach der Erhöhung ist $E > v \\cdot B$, also überwiegt die elektrische Kraft." },
  { f: "In einem Wien-Filter wird die Spannung der Platten halbiert, $B$ bleibt gleich. Welche Geschwindigkeit wählt der Filter nun aus?", r: "Die halbe Geschwindigkeit, denn $v = \\frac{E}{B}$ ist proportional zu $E$.", w: ["Die doppelte Geschwindigkeit.", "Dieselbe Geschwindigkeit.", "Die vierfache Geschwindigkeit."], h: "Die Feldstärke ist $E = \\frac{U}{d}$.", e: "Halbe Spannung bedeutet halbe Feldstärke und damit halbe Auswahlgeschwindigkeit." },
  { f: "Ein Wien-Filter lässt Teilchen mit der Geschwindigkeit $v_{0}$ durch. Teilchen mit $2 \\cdot v_{0}$ ...", r: "werden abgelenkt, weil die magnetische Kraft dann doppelt so groß wie die elektrische ist.", w: ["fliegen ebenfalls geradeaus.", "werden gar nicht beeinflusst.", "werden schneller."], h: "Wie verändert sich die Lorentzkraft bei doppelter Geschwindigkeit?", e: "$q \\cdot 2 \\cdot v_{0} \\cdot B = 2 \\cdot q \\cdot E$: Die Kräfte heben sich nicht auf." },
  { f: "Du möchtest Teilchen mit der doppelten Geschwindigkeit durchlassen und änderst nur das Magnetfeld. Was machst du?", r: "Du halbierst die Flussdichte $B$.", w: ["Du verdoppelst die Flussdichte $B$.", "Du lässt $B$ gleich.", "Du vervierfachst die Flussdichte $B$."], h: "Betrachte $v = \\frac{E}{B}$.", e: "Bei gleichem $E$ gehört zur doppelten Geschwindigkeit die halbe Flussdichte." },
  { f: "Ein Elektron und ein Proton haben beide die Geschwindigkeit $\\frac{E}{B}$. Was geschieht beim Durchfliegen des Filters?", r: "Beide fliegen geradeaus durch, denn der Filter wählt nach der Geschwindigkeit aus.", w: ["Nur das Elektron fliegt durch.", "Nur das Proton fliegt durch.", "Beide werden abgelenkt."], h: "Die Masse und die Ladung kürzen sich heraus.", e: "Die Auswahlgeschwindigkeit hängt weder von Masse noch von Ladung ab." },
  { f: "Du polst das elektrische Feld im Wien-Filter um. Was musst du tun, damit Teilchen derselben Geschwindigkeit weiter geradeaus fliegen?", r: "Auch die Richtung des Magnetfeldes umkehren.", w: ["Nichts, die Teilchen fliegen weiter geradeaus.", "Die Geschwindigkeit der Teilchen verdoppeln.", "Das Magnetfeld ausschalten."], h: "Die beiden Kräfte müssen weiter entgegengesetzt sein.", e: "Beide Kraftrichtungen müssen umgekehrt werden, damit sie sich weiter aufheben." },
];

export const magfeldBBlocks: BlockDef[] = [
  block("hall-herleitung", hallH(1), hallH(2), hallH(3)),
  block("hall-anwenden", hallL1, hallL2, hallL3),
  block("magf-spule-formel", spuleL1, spuleL2, spuleL3),
  block("magf-hallsonde-messreihe", sondeL1, sondeL2, sondeL3),
  block("magf-leiter-feld", leiterfeldL1, leiterfeldL2, leiterfeldL3),
  block("ladtr-wien-filter", wienL1, wienL2, (rng) => fragen(rng, WIEN_3)),
  block("ladtr-wien-herleitung", wienH(1), wienH(2), wienH(3)),
  block("ladtr-spez-ladung", spezL1, spezL2, spezL3),
  block("ladtr-fadenstrahl-herleitung", fadenH(1), fadenH(2), fadenH(3)),
  block("ladtr-felder-kombination", (rng) => fragen(rng, KOMB_1), (rng) => fragen(rng, KOMB_2), (rng) => fragen(rng, KOMB_3)),
];
