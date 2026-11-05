// Jahrgang 12, Kapitel 2 „Magnetisches Feld“ (Block-IDs magf-*, hall-*, ladtr-wien-*, ladtr-spez-ladung, ladtr-fadenstrahl-herleitung, ladtr-felder-kombination;
// Katalog docs/physik/plan/KATALOG-JG12-13.md). Alle Blöcke haben drei Stufen. Nutzt die gebauten Formate feldlinien, dreifinger-regel, ggfra,
// messreihe, herleitung, versuch-planen, messunsicherheit und sim-messen (Fadenstrahlrohr).
import type { BlockDef, DreifingerGap, FeldQuelle, Rng } from "../types";
import { RAUM_RICHTUNGEN } from "../types";
import { kompassGap, richtungGap, bildGap } from "../physik/feldcheck";
import { dreifingerLoesung, RAUM_NAME } from "../physik/dreifinger";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { messunsicherheit } from "../physik/rechenformate";
import { versuchPlanen } from "../physik/begriffsformate";
import { bahnkurve } from "../physik/kernformate";
import { intro, step, wahl, zuordnen } from "../physik/formatkit";
import { gleichungMath } from "../physik/formelLatex";
import {
  R, between, block, fragen, gg, pick, pickN, rechnen, rund, sg, shuffled, umrechnenSchritt,
  type Frage, type Gen, type Rel,
} from "./jg12-kit";
import { KONST_E, KONST_ME, KONST_MP, KT } from "./jg12-elfeld";

const de = (n: number) => String(n).replace(".", ",");
export const MU0 = 1.25663706e-6;
export const KT_MU0 = sg(MU0, "T·m/A", "μ_0", 4);

// ===========================================================================
// Dreifinger-Hilfen

/** Achse einer Raumrichtung: 0 senkrecht, 1 waagerecht, 2 zur Betrachterin */
export const achse = (i: number) => [0, 0, 1, 1, 2, 2][i]!;
export const richtungen = (rng: Rng): [number, number] => {
  const a = between(rng, 0, 5);
  const b = pick(rng, [0, 1, 2, 3, 4, 5].filter((i) => achse(i) !== achse(a)));
  return [a, b];
};
export const rn = (i: number) => RAUM_NAME[RAUM_RICHTUNGEN[i]!];
export const RZ = ["↑", "↓", "←", "→", "⊗", "⊙"];
export const dfGap = (ladung: "positiv" | "negativ", gegeben: DreifingerGap["gegeben"], gesucht: DreifingerGap["gesucht"]): DreifingerGap => ({ gap: "dreifinger", ladung, gegeben, gesucht });
export const dfStep = (instruction: string, gap: DreifingerGap, stromName: string, hint: string, explanation: string) =>
  step(instruction, [{ t: "dreifinger", draw: gap, stromName }], hint, explanation);

// ===========================================================================
// 2.1 Das magnetische Feld

// ---- magf-kompass-richtung
const MAG_QUELLEN: { text: string; q: FeldQuelle }[] = [
  { text: "des Stabmagneten (Nordpol links)", q: { art: "stab", nord: "links" } }, { text: "des Stabmagneten (Nordpol rechts)", q: { art: "stab", nord: "rechts" } },
  { text: "des Hufeisenmagneten (Nordpol links)", q: { art: "hufeisen", nord: "links" } }, { text: "des Hufeisenmagneten (Nordpol rechts)", q: { art: "hufeisen", nord: "rechts" } },
  { text: "der Erde", q: { art: "erde" } },
];
const LEITER_QUELLEN: { text: string; q: FeldQuelle }[] = [
  { text: "um den Leiter, in dem der Strom aus der Zeichenebene heraus fließt (⊙)", q: { art: "leiter", strom: "heraus" } },
  { text: "um den Leiter, in dem der Strom in die Zeichenebene hinein fließt (⊗)", q: { art: "leiter", strom: "hinein" } },
  { text: "der Spule, in deren vorderen Windungen der Strom nach oben fließt", q: { art: "spule", vorne: "oben" } },
  { text: "der Spule, in deren vorderen Windungen der Strom nach unten fließt", q: { art: "spule", vorne: "unten" } },
];
const kompassStep = (rng: Rng, x: { text: string; q: FeldQuelle }) => step(
  pick(rng, [`Drehe die Kompassnadeln im Magnetfeld ${x.text} in die Feldrichtung. Der rote Teil ist der Nordpol der Nadel.`, `Stelle die Nadeln im Feld ${x.text} so ein, dass ihr roter Nordpol in die Feldrichtung zeigt.`, `Wohin zeigen die Nadeln im Magnetfeld ${x.text}? Drehe sie in die richtige Richtung.`]),
  [{ t: "feldlinien", quelle: x.q, draw: kompassGap(x.q) }],
  "Die Nadel stellt sich entlang der Feldlinie ein, ihr roter Nordpol zeigt in die Richtung des Magnetfeldes. Außerhalb eines Magneten verlaufen die Feldlinien vom Nordpol zum Südpol.",
  x.q.art === "leiter" ? "Das Feld verläuft in Kreisen um den Leiter. Die Richtung folgt aus der Rechte-Hand-Regel: Daumen in Stromrichtung, die Finger zeigen die Feldrichtung." : x.q.art === "spule" ? "Innen zeigt das Feld zum Nordpol der Spule, außen vom Nordpol weg. Rechte-Hand-Regel: Finger in Stromrichtung, Daumen zum Nordpol." : "Der Nordpol der Nadel zeigt zum Südpol des Magneten.");
const kompassL1: Gen = (rng) => { const q = pickN(rng, MAG_QUELLEN, 2); return { intro: [], steps: q.map((x) => kompassStep(rng, x)), context: q[0]!.q.art }; };
const kompassL2: Gen = (rng) => { const q = pickN(rng, LEITER_QUELLEN, 2); return { intro: [], steps: q.map((x) => kompassStep(rng, x)), context: q[0]!.q.art }; };
const KOMPASS_3: Frage[] = [
  { f: "Eine Kompassnadel liegt unter einem geraden Leiter, in dem kein Strom fließt. Sie zeigt nach Norden. Wohin schlägt sie aus, wenn der Strom eingeschaltet wird und das Feld des Leiters gleich stark wie das Erdfeld ist?", r: "Sie dreht sich um etwa 45 Grad, weil das Feld des Leiters senkrecht zum Erdfeld steht und beide gleich stark sind.", w: ["Sie bleibt in Nordrichtung, weil das Erdfeld stärker ist.", "Sie dreht sich um 90 Grad.", "Sie dreht sich um 180 Grad."], h: "Die Nadel zeigt in Richtung des Gesamtfeldes aus beiden Quellen. Zeichne die beiden Pfeile.", e: "Zwei gleich lange, senkrechte Pfeile haben als Summe einen Pfeil unter 45 Grad." },
  { f: "Zwei gleiche Stabmagnete liegen so, dass ihre Nordpole einander zugewandt sind. Wie zeigt eine Kompassnadel genau in der Mitte zwischen den Nordpolen?", r: "Es gibt dort keine Vorzugsrichtung, das Feld ist null (neutraler Punkt).", w: ["Der rote Pol der Nadel zeigt zum linken Nordpol.", "Der rote Pol der Nadel zeigt zum rechten Nordpol.", "Die Nadel zeigt senkrecht zur Verbindungslinie."], h: "Die Felder beider Nordpole sind in der Mitte gleich groß und entgegengesetzt.", e: "In der Mitte heben sich die Felder beider Magnete auf." },
  { f: "Zwei gleiche Stabmagnete liegen mit entgegengesetzten Polen einander zugewandt (Nordpol gegenüber Südpol). In welche Richtung zeigt die Nadel genau in der Mitte?", r: "Vom Nordpol des einen Magneten zum Südpol des anderen: Beide Felder zeigen in dieselbe Richtung.", w: ["Quer zur Verbindungslinie.", "Entgegengesetzt zur Verbindungslinie, vom Südpol zum Nordpol.", "Es gibt keine Vorzugsrichtung."], h: "Feldlinien verlaufen außen vom Nordpol zum Südpol. Betrachte beide Magnete.", e: "Beide Felder haben in der Mitte die gleiche Richtung und addieren sich." },
  { f: "Im Erdfeld zeigt eine Kompassnadel nach Norden. Du stellst einen Stabmagneten so neben die Nadel, dass sein Nordpol auf die Nadel zeigt. Wie ändert sich die Richtung des roten Poles der Nadel?", r: "Der rote Pol dreht sich vom Nordpol des Magneten weg, denn gleichnamige Pole stoßen sich ab.", w: ["Der rote Pol dreht sich zum Nordpol des Magneten hin.", "Die Nadel bleibt unverändert.", "Die Nadel kippt senkrecht aus der Ebene."], h: "Gleichnamige Magnetpole stoßen sich ab.", e: "Der rote Nadelpol ist ein Nordpol, er wird vom Nordpol des Magneten abgestoßen." },
  { f: "Ein Leiter verläuft senkrecht durch die Zeichenebene, der Strom fließt zu dir hin (⊙). Du hältst eine Kompassnadel rechts vom Leiter in die Zeichenebene. Wohin zeigt der rote Pol, wenn das Leiterfeld viel stärker ist als das Erdfeld?", r: "Nach oben, denn die Feldlinien laufen gegen den Uhrzeigersinn.", w: ["Nach unten.", "Nach links, zum Leiter hin.", "Nach rechts, vom Leiter weg."], h: "Rechte-Hand-Regel: Daumen zu dir hin, die Finger krümmen sich gegen den Uhrzeigersinn.", e: "Rechts vom Leiter zeigen die Feldlinien nach oben." },
  { f: "Eine Spule und ein Stabmagnet liegen nebeneinander. Die Spule ist abgeschaltet. Was zeigt eine Kompassnadel zwischen ihnen?", r: "Nur das Feld des Stabmagneten (und der Erde), denn ohne Strom hat die Spule kein Feld.", w: ["Das Feld der Spule, weil sie Kupfer enthält.", "Gar keine Richtung, weil die Spule alles abschirmt.", "Immer nach Norden."], h: "Ohne Strom entsteht kein Magnetfeld in der Spule.", e: "Nur Ströme erzeugen ein Feld in der Spule; der Magnet bestimmt die Nadelrichtung." },
];

// ---- magf-feldlinien-leiter
const LS_BILD: { text: string; q: FeldQuelle }[] = [
  { text: "eines geraden Leiters, in dem der Strom aus der Zeichenebene heraus fließt", q: { art: "leiter", strom: "heraus" } },
  { text: "eines geraden Leiters, in dem der Strom in die Zeichenebene hinein fließt", q: { art: "leiter", strom: "hinein" } },
  { text: "einer Spule, in deren vorderen Windungen der Strom nach oben fließt", q: { art: "spule", vorne: "oben" } },
  { text: "einer Spule, in deren vorderen Windungen der Strom nach unten fließt", q: { art: "spule", vorne: "unten" } },
];
const leiterBild: Gen = (rng) => {
  const ziel = pick(rng, LS_BILD);
  const andere = pickN(rng, [{ art: "stab", nord: "links" }, { art: "stab", nord: "rechts" }, { art: "leiter", strom: "heraus" }, { art: "leiter", strom: "hinein" }, { art: "spule", vorne: "oben" }, { art: "spule", vorne: "unten" }].filter((x) => JSON.stringify(x) !== JSON.stringify(ziel.q)) as FeldQuelle[], 2);
  const bilder = shuffled(rng, [{ ...ziel.q }, { ...ziel.q, umgekehrt: true }, ...andere]) as (FeldQuelle & { umgekehrt?: boolean })[];
  const richtig = bilder.findIndex((b) => !b.umgekehrt && JSON.stringify(b) === JSON.stringify(ziel.q));
  return { intro: [], context: ziel.q.art, steps: [step(`Welches Bild zeigt das Magnetfeld ${ziel.text}?`, [{ t: "feldlinien", draw: bildGap(bilder, richtig) }],
    "Nutze die Rechte-Hand-Regel: Beim geraden Leiter zeigt der Daumen in Stromrichtung, die Finger zeigen die Feldrichtung. Bei der Spule zeigen die Finger in Stromrichtung, der Daumen zum Nordpol.", "Die Feldlinien des Leiters sind Kreise um den Leiter. Bei der Spule verlaufen sie innen gerade und außen in Bögen von Nord- zu Südpol.")] };
};
const leiterRichtung: Gen = (rng) => {
  const q = pickN(rng, LS_BILD, 2);
  return { intro: [], context: q[0]!.q.art, steps: q.map((x, i) => step(`Strom fließt: Ergänze die Richtung der Feldlinien ${x.text}. Tippe jede Marke an, bis der Pfeil richtig zeigt.`,
    [{ t: "feldlinien", quelle: x.q, draw: richtungGap(x.q, i === 0 ? 3 : between(rng, 2, 4)) }],
    x.q.art === "leiter" ? "Rechte-Hand-Regel: Daumen in Stromrichtung, die Finger krümmen sich in Feldrichtung." : "Rechte-Hand-Regel: Finger in Stromrichtung, der Daumen zeigt zum Nordpol. Innen verlaufen die Feldlinien zum Nordpol.",
    x.q.art === "leiter" ? "Strom aus der Ebene heraus: gegen den Uhrzeigersinn. Strom in die Ebene hinein: im Uhrzeigersinn." : "Innerhalb der Spule zeigt das Feld zum Nordpol, außen verlaufen die Feldlinien vom Nordpol zum Südpol zurück.")) };
};
const LEITER_3: Frage[] = [
  { f: "Zwei lange, parallele Leiter führen Strom in dieselbe Richtung. Wie ist das Magnetfeld in der Mitte zwischen ihnen?", r: "Die Felder haben dort entgegengesetzte Richtung. Bei gleich großen Strömen ist das Feld in der Mitte null.", w: ["Die Felder addieren sich, das Feld ist doppelt so stark.", "Das Feld in der Mitte ist am stärksten.", "Zwischen den Leitern gibt es nie ein Magnetfeld."], h: "Zeichne die Kreise um beide Leiter und die Richtung zwischen ihnen.", e: "Zwischen zwei gleichgerichteten Strömen zeigen die Felder in entgegengesetzte Richtungen und heben sich in der Mitte auf." },
  { f: "Zwei lange, parallele Leiter führen gleich große Ströme in entgegengesetzte Richtungen. Wie ist das Feld in der Mitte zwischen ihnen?", r: "Die Felder haben dieselbe Richtung und addieren sich: Das Feld ist dort besonders stark.", w: ["Die Felder heben sich auf, das Feld ist null.", "Das Feld ist genauso stark wie das eines einzelnen Leiters.", "Es gibt zwischen den Leitern kein Feld."], h: "Beachte die Rechte-Hand-Regel für beide Leiter.", e: "Bei Gegenstrom zeigen beide Felder zwischen den Leitern in dieselbe Richtung." },
  { f: "Zwei Leiter mit Gegenstrom liegen nebeneinander (Hin- und Rückleiter eines Kabels). Wie ist das Feld weit außerhalb?", r: "Es ist schwach, weil sich die Felder beider Leiter nahezu aufheben.", w: ["Es ist doppelt so stark wie bei einem Leiter.", "Es ist stärker als zwischen den Leitern.", "Es ist unendlich groß."], h: "Aus großer Entfernung liegen beide Leiter praktisch an derselben Stelle.", e: "Außen sind die Beträge fast gleich, die Richtungen entgegengesetzt." },
  { f: "Welche Form haben die Feldlinien um einen langen, geraden Leiter?", r: "Konzentrische Kreise um den Leiter, in einer Ebene senkrecht zum Leiter.", w: ["Gerade Linien parallel zum Leiter.", "Linien, die radial vom Leiter wegführen.", "Spiralen entlang des Leiters."], h: "Das Feld hat keinen Anfang und kein Ende.", e: "Die Feldlinien sind geschlossene Kreise um den Leiter." },
  { f: "Wie verlaufen die Feldlinien im Inneren einer langen Spule?", r: "Parallel zur Achse und annähernd homogen.", w: ["Als Kreise um die Achse.", "Radial nach außen.", "Gar nicht, im Inneren ist kein Feld."], h: "Das Spuleninnere ähnelt dem Feld zwischen den Platten eines Kondensators.", e: "Im Inneren einer langen Spule ist das Feld nahezu homogen." },
  { f: "Du kehrst die Stromrichtung in einer Spule um. Was geschieht mit dem Magnetfeld?", r: "Das Feld hat danach die entgegengesetzte Richtung: Nord- und Südpol tauschen die Plätze.", w: ["Das Feld bleibt gleich.", "Das Feld verschwindet.", "Das Feld wird doppelt so stark."], h: "Die Rechte-Hand-Regel verknüpft Stromrichtung und Feldrichtung.", e: "Umpolen vertauscht Nord- und Südpol der Spule." },
];

// ---- magf-leiterkraft
const kraftL1: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const gap = dfGap("positiv", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap);
  const ort = pick(rng, ["Ein Leiter in einer Stromwaage", "Ein Leiterstück zwischen den Polen eines Magneten", "Ein Draht in einem Versuch zur Leiterschaukel", "Ein Leiter in einem Lautsprecher"]);
  return { intro: [], context: "Richtung der Kraft", steps: [dfStep(`${ort}: Die technische Stromrichtung zeigt ${rn(s)}, das Magnetfeld zeigt ${rn(f)}. In welche Richtung wirkt die Kraft auf den Leiter?`, gap, "Strom im Leiter",
    "Rechte Hand: Daumen in Stromrichtung, Zeigefinger in Feldrichtung, der Mittelfinger zeigt die Kraft.", `Daumen ${RZ[s]}, Zeigefinger ${RZ[f]}: Der Mittelfinger zeigt ${rn(o.kraft)} (${RZ[o.kraft]}).`)] };
};
const kraftL2: Gen = (rng) => {
  const B = pick(rng, [20, 40, 50, 80, 100, 150, 200, 300]), I = pick(rng, [1, 2, 3, 4, 5, 8, 10]), l = pick(rng, [2, 3, 4, 5, 8, 10]);
  return gg(rng, { rel: R.FBIL, ziel: "F", vals: { B: [B, "mT"], I: [I, "A"], l: [l, "cm"] }, stufe: 2, einheit: "mN", units: ["mN", "N", "µN", "mT"], context: "Betrag der Kraft", namen: { l: "Länge im Feld", B: "magnetische Flussdichte" },
    aufgabe: `Ein Leiterstück der Länge ${sg(l, "cm", "l")} steht senkrecht zu einem homogenen Magnetfeld mit ${sg(B, "mT", "B")}. Es fließt der Strom ${sg(I, "A", "I")}. Wie groß ist die Kraft auf den Leiter?`,
    antwort: "Auf den Leiter wirkt eine Kraft von {wert}." });
};
const kraftL3: Gen = (rng) => {
  const alpha = pick(rng, [30, 45, 60]);
  const B = pick(rng, [50, 80, 100, 150, 200]), I = pick(rng, [2, 3, 4, 5, 6]), l = pick(rng, [5, 8, 10, 12]);
  const sin = Math.sin((alpha * Math.PI) / 180);
  const Bp = rund(B * sin, 4);
  const F = rund((B * sin * 1e-3) * I * (l * 1e-2) * 1000, 3);
  return { context: "Winkel zwischen B und Leiter", intro: intro(`Ein gerader Leiter der Länge ${sg(l, "cm", "l")} im Magnetfeld mit ${sg(B, "mT", "B")} bildet mit den Feldlinien den Winkel ${sg(alpha, "°", "α")}. Es fließt der Strom ${sg(I, "A", "I")}.`.replace("\\,\\mathsf{\\mathsf{°}}", "^{\\circ}")),
    steps: [
      step("Wie groß ist die Komponente des Magnetfeldes senkrecht zum Leiter? Sie gilt für die Kraft. Es gilt $B_{\\perp} = B \\cdot \\sin(\\alpha)$.", [{ t: "groesse", draw: { gap: "groesse", answer: Bp, unit: "mT", unitMode: "any", relTolerance: 0.02, label: "$B_{\\perp} =$", units: ["mT", "T", "µT", "A"] } }],
        `Berechne $\\sin(${alpha}^{\\circ})$ mit dem Taschenrechner.`, `$B_{\\perp} = ${B}\\,\\mathsf{mT} \\cdot \\sin(${alpha}^{\\circ})$ ergibt ${sg(Bp, "mT")}.`),
      step("Wie groß ist die Kraft auf den Leiter? Es gilt $F = B_{\\perp} \\cdot I \\cdot l$.", [{ t: "groesse", draw: { gap: "groesse", answer: F, unit: "mN", unitMode: "any", relTolerance: 0.03, label: "$F =$", units: ["mN", "N", "µN", "mT"] } }],
        "Rechne die Länge in Meter und die Flussdichte in Tesla um.", `$F = ${de(Bp)}\\,\\mathsf{mT} \\cdot ${I}\\,\\mathsf{A} \\cdot ${l}\\,\\mathsf{cm}$ ergibt ${sg(F, "mN", "F")}. Bei $\\alpha = 90^{\\circ}$ wäre die Kraft am größten.`),
    ] };
};

// ===========================================================================
// 2.2 Quantitative Beschreibung des Magnetfeldes

const BDEF: Rel = { gl: "B = F / (I · l)", links: "B", rechts: "F/(I*l)", sym: ["B", "F", "I", "l"], loes: { F: "B*I*l", I: "F/(B*l)", l: "F/(B*I)" },
  falsch: [{ gleichung: "B = (F · I) / l", grund: "Die Flussdichte ist die Kraft je Stromstärke und Länge: $I$ und $l$ stehen beide im Nenner." }, { gleichung: "B = F · I · l", grund: "Die Kraft wird durch $I \\cdot l$ geteilt, nicht damit multipliziert." }, { gleichung: "B = (I · l) / F", grund: "Zähler und Nenner sind vertauscht: Die Kraft steht oben." }] };
const defL1: Gen = (rng) => {
  const F = pick(rng, [2, 3, 4, 6, 8, 10, 12, 20]), I = pick(rng, [1, 2, 4, 5]), l = pick(rng, [2, 4, 5, 10]);
  return gg(rng, { rel: BDEF, ziel: "B", vals: { F: [F, "mN"], I: [I, "A"], l: [l, "cm"] }, stufe: 1, einheit: "mT", units: ["mT", "T", "µT", "mN"], context: "B berechnen", namen: { B: "magnetische Flussdichte", l: "Länge im Feld" },
    aufgabe: `Auf einen Leiter der Länge ${sg(l, "cm", "l")} wirkt senkrecht zu einem homogenen Magnetfeld bei der Stromstärke ${sg(I, "A", "I")} die Kraft ${sg(F, "mN", "F")}. Wie groß ist die magnetische Flussdichte?`, antwort: "Die magnetische Flussdichte beträgt {wert}." });
};
const defL2: Gen = (rng) => {
  const B = pick(rng, [0.2, 0.35, 0.5, 1.2, 2.5, 4.7, 8, 12, 25, 40]);
  const faelle: [string, string, number][] = [["mT", "µT", 1000], ["T", "mT", 1000], ["mT", "T", 0.001]];
  const [von, nach, f] = pick(rng, faelle);
  const wert = von === "T" ? rund(B / 10, 3) : B;
  return { context: "Einheiten", intro: intro(`Die magnetische Flussdichte hat die Einheit Tesla: $1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{N}{A \\cdot m}}$. Die Analogie zur elektrischen Feldstärke: $E = \\frac{F}{q}$ und $B = \\frac{F}{I \\cdot l}$.`),
    steps: [
      umrechnenSchritt([{ symbol: "B", wert, von, nach }]),
      step("Welche Größe im Nenner von $B = \\frac{F}{I \\cdot l}$ entspricht in der Analogie der Probeladung $q$ von $E = \\frac{F}{q}$?", [wahl(rng, "Das Produkt $I \\cdot l$ (Stromstärke mal Länge), die bewegte Ladung im Leiterstück.", [{ text: "Die Kraft $F$.", grund: "Die Kraft steht in beiden Formeln im Zähler." }, { text: "Die Länge $l$ allein.", grund: "Die Probeladung entspricht dem Produkt aus Stromstärke und Länge." }, "Die Spannung $U$."])],
        "Beide Feldstärken sind eine Kraft je „Probe“. Bei $B$ ist die Probe ein stromdurchflossenes Leiterstück.", "Ein Leiterstück der Länge $l$ mit der Stromstärke $I$ spielt die Rolle der Probeladung." ),
    ].map((s) => s) };
  void f;
};
const defL3: Gen = (rng) => {
  const l = pick(rng, [4, 5, 8, 10]); // cm
  const B = pick(rng, [20, 30, 40, 50, 80, 100, 150]); // mT
  const xs = [1, 2, 3, 4, 5, 6];
  const spec: MessreiheSpec = {
    aufgabe: `Mit einer Stromwaage misst du die Kraft auf einen Leiter der Länge ${sg(l, "cm", "l")} im homogenen Feld eines Magneten bei verschiedenen Stromstärken. Bestimme aus den Messwerten die magnetische Flussdichte.`,
    stufe: 3, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "F", name: "Kraft", einheit: "mN" }, xs, modell: "proportional", params: [B * l / 100], rauschen: 0.03,
    steigung: { einheit: "mN/A", units: ["mN/A", "mN", "A", "A/mN"] },
    ergebnis: { symbol: "B", name: "magnetische Flussdichte", einheit: "mT", aus: (m) => (m / l) * 100, formel: `$B = \\frac{m}{l}$ mit $l = ${l}\\,\\mathsf{cm}$` },
    deutung: { frage: "Was bedeutet die Steigung im Diagramm der Kraft gegen die Stromstärke?", richtig: "Die Steigung ist das Produkt $B \\cdot l$: Sie sagt, wie viel Kraft je Ampere Stromstärke wirkt.", falsch: ["Die Steigung ist die Stromstärke bei der Kraft 1 mN.", "Die Steigung ist die Länge des Leiters.", "Die Steigung ist die Spannung der Quelle."] },
  };
  const a = messreihe(spec, rng);
  return { intro: a.intro, steps: a.steps, context: "Stromwaage" };
};

// ---- magf-stromwaage-planen
const waageAufbau = [
  { teil: "Stromquelle", rolle: "liefert den einstellbaren Strom durch den Leiter" }, { teil: "Magnet (Hufeisenmagnet)", rolle: "erzeugt das homogene Magnetfeld" },
  { teil: "Regelwiderstand", rolle: "stellt die Stromstärke in kleinen Schritten ein" }, { teil: "Stativ mit Aufhängung", rolle: "hält den Leiter beweglich im Feld" }, { teil: "Polschuhe", rolle: "machen das Feld zwischen den Polen möglichst homogen" },
  { teil: "Leiterschaukel oder Leiterschleife", rolle: "trägt den Strom im Feld und erfährt die Kraft" }, { teil: "Waage oder Kraftmesser", rolle: "misst die Kraft auf den Leiter" }, { teil: "Amperemeter", rolle: "misst die Stromstärke im Leiter" },
];
const waageL1: Gen = (rng) => {
  const t = pickN(rng, waageAufbau, between(rng, 3, 4));
  return { context: "Aufbau", intro: intro("Mit einer Stromwaage untersuchst du die Kraft auf einen stromdurchflossenen Leiter im Magnetfeld."),
    steps: [step("Ordne jedem Bauteil der Stromwaage seine Aufgabe zu.", [zuordnen(rng, t.map((x) => ({ links: x.teil, rechts: x.rolle })), pickN(rng, waageAufbau.filter((x) => !t.includes(x)), 1).map((x) => x.rolle))],
      "Überlege, welche Größe das Bauteil liefert oder misst.", t.map((x) => `${x.teil}: ${x.rolle}.`).join(" "))] };
};
const WAAGE_VAR = [
  { frage: "Hängt die Kraft auf den Leiter von der Stromstärke ab?", veraendern: "die Stromstärke", messen: "die Kraft auf den Leiter", gleich: ["die Länge des Leiters im Feld", "die Stärke des Magnetfeldes", "der Winkel zwischen Leiter und Feld"] },
  { frage: "Hängt die Kraft auf den Leiter von seiner Länge im Feld ab?", veraendern: "die Länge des Leiters im Feld", messen: "die Kraft auf den Leiter", gleich: ["die Stromstärke", "die Stärke des Magnetfeldes", "der Winkel zwischen Leiter und Feld"] },
  { frage: "Hängt die Kraft auf den Leiter von der Stärke des Magnetfeldes ab?", veraendern: "die Stärke des Magnetfeldes", messen: "die Kraft auf den Leiter", gleich: ["die Stromstärke", "die Länge des Leiters im Feld", "der Winkel zwischen Leiter und Feld"] },
];
const waageL2: Gen = (rng) => {
  const v = pick(rng, WAAGE_VAR);
  const a = versuchPlanen({ frage: v.frage, phasen: [`Frage: ${v.frage}`, pick(rng, [`Vermutung: Je größer ${v.veraendern}, desto größer die Kraft.`, `Vermutung: Wenn ${v.veraendern} wächst, wächst auch die Kraft.`, `Vermutung: Die Kraft hängt von ${v.veraendern} ab und wächst mit ihr.`]), pick(rng, ["Aufbau: Leiterschaukel im Magnetfeld, Stromquelle, Amperemeter und Kraftmesser.", "Aufbau: Leiter an einer Stromwaage zwischen den Polen eines Magneten, dazu Netzgerät und Amperemeter.", "Aufbau: Leiterschleife an einer Waage im Feld, Stromquelle mit Regler und Strommesser."]), `Durchführung: Du änderst ${v.veraendern} in Schritten und misst jedes Mal die Kraft.`, "Auswertung: Du trägst die Kraft gegen die veränderte Größe in ein Diagramm ein."],
    veraendern: v.veraendern, messen: v.messen, gleich: v.gleich, geraete: [{ groesse: "Stromstärke", geraet: "Amperemeter" }, { groesse: "Kraft auf den Leiter", geraet: "Kraftmesser" }, { groesse: "Länge des Leiters", geraet: "Lineal" }], extraGeraete: ["Voltmeter", "Thermometer"] }, rng);
  return { intro: intro(pick(rng, ["Mit einer Stromwaage untersuchst du die Kraft auf einen stromdurchflossenen Leiter im Magnetfeld.", "Du planst einen Versuch mit der Stromwaage: Ein Leiter hängt in einem Magnetfeld und wird von Strom durchflossen.", "Im Praktikum steht eine Stromwaage mit Hufeisenmagnet, Leiterschleife und Kraftmesser bereit.", "Eine Leiterschaukel hängt zwischen den Polen eines Magneten. Du untersuchst die Kraft auf sie.", "Mit einem Magneten, einer Leiterschleife und einer Waage untersuchst du die Kraft auf stromdurchflossene Leiter."])), steps: a.steps.slice(1), context: v.veraendern };
};
const waageL3: Gen = (rng) => {
  const werte = Array.from({ length: 5 }, () => pick(rng, [4.8, 5.0, 5.2, 5.1, 4.9, 5.3, 5.0, 4.7]));
  const a = messunsicherheit({
    stufe: 3, aufgabe: "Du liest bei der Stromwaage fünfmal die Kraft ab, die bei gleicher Stromstärke auf den Leiter wirkt.", symbol: "F", name: "Kraft", einheit: "mN", werte, skalenteil: 0.1,
    quellen: [{ text: "Der Nullpunkt des Kraftmessers ist verstellt.", art: "systematisch" }, { text: "Die Stromstärke schwankt leicht von Messung zu Messung.", art: "zufällig" }, { text: "Das Amperemeter zeigt immer 3 % zu viel an.", art: "systematisch" }, { text: "Du liest die Skala mal von links, mal von rechts ab.", art: "zufällig" }],
  }, rng);
  return { intro: a.intro, steps: a.steps, context: "Messunsicherheit" };
};

// ---- magf-lorentz
const FLOR: Rel = { gl: "F = q · v · B", links: "F", rechts: "q*v*B", sym: ["F", "q", "v", "B"], loes: { v: "F/(q*B)", B: "F/(q*v)" },
  falsch: [{ gleichung: "F = (q · v) / B", grund: "Die Lorentzkraft wächst mit der Flussdichte: $B$ steht im Zähler." }, { gleichung: "F = q · B", grund: "Die Geschwindigkeit fehlt: Ruhende Ladungen spüren keine Lorentzkraft." }, { gleichung: "F = (q · B) / v", grund: "Je schneller das Teilchen, desto größer die Kraft: $v$ steht im Zähler." }] };
const lorL1: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const neg = rng() < 0.5;
  const t = neg ? "Elektron" : pick(rng, ["Proton", "positiv geladenes Ion", "α-Teilchen"]);
  const gap = dfGap(neg ? "negativ" : "positiv", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap);
  return { intro: [], context: neg ? "negativ" : "positiv", steps: [dfStep(`Ein ${t} bewegt sich ${rn(s)} durch ein Magnetfeld, das ${rn(f)} zeigt. In welche Richtung wirkt die Lorentzkraft?`, gap, t,
    neg ? "Wende die Regel wie für eine positive Ladung an und kehre dann um, denn das Elektron ist negativ." : "Rechte Hand: Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung, der Mittelfinger zeigt die Kraft.",
    neg ? `Für eine positive Ladung käme die Kraft ${rn(dreifingerLoesung({ ...gap, ladung: "positiv" }).kraft)}. Das ${t} ist negativ: Die Kraft zeigt ${rn(o.kraft)}.` : `Daumen ${RZ[s]}, Zeigefinger ${RZ[f]}: Der Mittelfinger zeigt ${rn(o.kraft)}.`)] };
};
const lorL2: Gen = (rng) => {
  const v = pick(rng, [1, 2, 3, 5, 8, 10, 20, 30]), B = pick(rng, [1, 2, 5, 10, 20, 50]);
  const t = pick(rng, ["Elektron", "Proton"]);
  return rechnen(rng, { stufe: 2, rel: FLOR, ziel: "F", context: "Betrag der Lorentzkraft", vals: { q: [KONST_E, "C"], v: [v, t === "Elektron" ? "Mm/s" : "km/s"], B: [B, "mT"] }, einheit: "fN", units: ["fN", "pN", "N", "mT"],
    aufgabe: `Ein ${t} fliegt mit ${sg(v, t === "Elektron" ? "Mm/s" : "km/s", "v")} senkrecht zu den Feldlinien durch ein Magnetfeld mit ${sg(B, "mT", "B")}. Die Elementarladung ist ${KT.e}. Wie groß ist die Lorentzkraft?`,
    vor: [umrechnenSchritt([{ symbol: "B", wert: B, von: "mT", nach: "T" }])] });
};
const lorL3: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const neg = rng() < 0.5;
  const pos = dreifingerLoesung(dfGap("positiv", { strom: s, feld: f }, ["kraft"])).kraft;
  const opp = (i: number) => i ^ 1;
  const tatsaechlich = neg ? opp(pos) : pos;
  return { context: neg ? "Elektron erkannt" : "positives Teilchen erkannt", intro: intro(`Ein Teilchen fliegt ${rn(s)} durch ein Magnetfeld, das ${rn(f)} zeigt. Es wird ${rn(tatsaechlich)} abgelenkt.`),
    steps: [
      dfStep("Für eine positive Ladung gilt die Regel mit der rechten Hand. In welche Richtung würde ein positives Teilchen abgelenkt?", dfGap("positiv", { strom: s, feld: f }, ["kraft"]), "Teilchen", "Rechte Hand: Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung.", `Ein positives Teilchen würde ${rn(pos)} abgelenkt.`),
      step("Welches Vorzeichen hat die Ladung des Teilchens?", [wahl(rng, neg ? "Negativ (zum Beispiel ein Elektron): Es wird entgegengesetzt zur Vorhersage für eine positive Ladung abgelenkt." : "Positiv (zum Beispiel ein Proton): Es wird so abgelenkt, wie die Regel es für eine positive Ladung sagt.",
        [neg ? "Positiv: Es wird so abgelenkt, wie die Regel es für eine positive Ladung sagt." : "Negativ: Es wird entgegengesetzt zur Vorhersage für eine positive Ladung abgelenkt.", { text: "Das Vorzeichen lässt sich aus der Ablenkung nicht bestimmen.", grund: "Vergleiche die beobachtete Richtung mit der Vorhersage für eine positive Ladung." }])],
        "Vergleiche die beobachtete Ablenkung mit der Vorhersage für eine positive Ladung.", neg ? "Die beobachtete Ablenkung ist entgegengesetzt: Die Ladung ist negativ." : "Die beobachtete Ablenkung stimmt mit der Vorhersage überein: Die Ladung ist positiv."),
    ] };
};

// ---- magf-kreisbahn
const RAD: Rel = { gl: "r = (m · v) / (q · B)", links: "r", rechts: "m*v/(q*B)", sym: ["r", "m", "v", "q", "B"], loes: { v: "r*q*B/m", B: "m*v/(q*r)", m: "r*q*B/v" },
  falsch: [{ gleichung: "r = (q · B) / (m · v)", grund: "Zähler und Nenner sind vertauscht: Der Radius wächst mit Masse und Geschwindigkeit." }, { gleichung: "r = (m · v) · (q · B)", grund: "Je stärker das Feld und je größer die Ladung, desto enger die Bahn: $q \\cdot B$ steht im Nenner." }, { gleichung: "r = (m · v^2) / (q · B)", grund: "Die Geschwindigkeit steht nur in der ersten Potenz." }] };
const kreisL1: Gen = (rng) => {
  const t = pick(rng, ["Elektron", "Proton"] as const);
  const a = bahnkurve({ art: "b-feld", teilchen: t, v: { wert: t === "Elektron" ? pick(rng, [10, 20, 30]) : pick(rng, [100, 200, 300]), einheit: t === "Elektron" ? "Mm/s" : "km/s" }, B: { wert: pick(rng, [1, 2, 5]), einheit: "mT" } }, rng);
  const form = a.steps[0]!;
  const vE = t === "Elektron" ? "Mm/s" : "km/s";
  const vW = t === "Elektron" ? pick(rng, [10, 20, 30, 40]) : pick(rng, [100, 200, 300, 500]);
  const BW = pick(rng, [1, 2, 5, 10]);
  return { intro: intro(`Ein ${t} fliegt mit ${sg(vW, vE, "v")} senkrecht zu den Feldlinien in ein homogenes Magnetfeld mit ${sg(BW, "mT", "B")}.`), steps: [form, step("Warum bleibt der Betrag der Geschwindigkeit auf der Bahn gleich?", [wahl(rng, "Die Lorentzkraft steht immer senkrecht zur Geschwindigkeit. Sie ändert nur die Richtung, verrichtet aber keine Arbeit.", [{ text: "Die Lorentzkraft ist so klein, dass sie nichts bewirkt.", grund: "Sie ist groß genug, um die Bahn zu krümmen. Sie ändert nur nicht den Betrag der Geschwindigkeit." }, "Die Lorentzkraft zeigt in Bewegungsrichtung und beschleunigt das Teilchen.", "Das Magnetfeld bremst das Teilchen ab."])],
    "Wie steht die Lorentzkraft zur Bewegungsrichtung?", "Eine Kraft senkrecht zur Bewegung ändert nur die Richtung der Geschwindigkeit: gleichförmige Kreisbewegung.")], context: t };
};
const kreisL2: Gen = (rng) => {
  const t = pick(rng, ["Elektron", "Proton"] as const);
  const v = t === "Elektron" ? pick(rng, [5, 10, 20, 30]) : pick(rng, [100, 200, 500, 1000]);
  const B = pick(rng, [1, 2, 5, 10, 20]);
  const TT = t === "Elektron" ? { m: KONST_ME, mt: KT.me } : { m: KONST_MP, mt: KT.mp };
  return rechnen(rng, { stufe: 2, rel: RAD, ziel: "r", context: "Radius " + t, vals: { m: [TT.m, "kg"], v: [v, t === "Elektron" ? "Mm/s" : "km/s"], q: [KONST_E, "C"], B: [B, "mT"] }, einheit: "cm", units: ["cm", "mm", "m", "mT"],
    aufgabe: `Ein ${t} fliegt mit ${sg(v, t === "Elektron" ? "Mm/s" : "km/s", "v")} senkrecht zu den Feldlinien durch ein homogenes Magnetfeld mit ${sg(B, "mT", "B")}. Die Elementarladung ist ${KT.e}, die Masse des ${t}s ist ${TT.mt}. Welchen Radius hat die Kreisbahn?` });
};
const kreisL3: Gen = (rng) => {
  const faelle = [
    { t: "Die Geschwindigkeit wird verdoppelt (Feld gleich).", f: 2 }, { t: "Die Geschwindigkeit wird halbiert (Feld gleich).", f: 0.5 }, { t: "Die Flussdichte wird verdoppelt (Geschwindigkeit gleich).", f: 0.5 },
    { t: "Die Flussdichte wird verdreifacht (Geschwindigkeit gleich).", f: 1 / 3 }, { t: "Geschwindigkeit und Flussdichte werden beide verdoppelt.", f: 1 }, { t: "Die Geschwindigkeit wird verdoppelt und die Flussdichte halbiert.", f: 4 },
  ];
  const a = pick(rng, faelle);
  const ft = (f: number) => (f === 1 ? "Er bleibt gleich." : f === 2 ? "Er wird doppelt so groß." : f === 4 ? "Er wird 4-mal so groß." : f === 0.5 ? "Er halbiert sich." : "Er sinkt auf ein Drittel.");
  const B = pick(rng, [0.5, 1, 2, 5, 10]);
  const TT = rund(2 * Math.PI * KONST_ME / (KONST_E * B * 1e-3) * 1e9, 3);
  return { context: "Veränderung und Umlaufdauer", intro: intro(`Ein Elektron läuft auf einer Kreisbahn im Magnetfeld. Für den Radius gilt ${gleichungMath(RAD.gl, RAD.sym)}.`),
    steps: [
      step(`${a.t} Wie ändert sich der Radius der Bahn?`, [wahl(rng, ft(a.f), [1, 2, 4, 0.5, 1 / 3].filter((x) => Math.abs(x - a.f) > 1e-9).slice(0, 3).map(ft))], "Setze die Änderung in die Formel ein. Welche Größen stehen im Zähler, welche im Nenner?", `Der Radius ändert sich um den Faktor ${a.f === 1 / 3 ? "$\\frac{1}{3}$" : de(a.f)}.`),
      step("Wovon hängt die Umlaufdauer $T = \\frac{2 \\cdot \\pi \\cdot r}{v}$ nicht ab?", [wahl(rng, "Von der Geschwindigkeit: Der Radius wächst mit $v$, und beides kürzt sich heraus.", [{ text: "Von der Masse des Teilchens.", grund: "Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: die Masse geht ein." }, { text: "Von der Flussdichte $B$.", grund: "Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: $B$ geht ein." }, "Von der Ladung des Teilchens."])],
        "Setze $r = \\frac{m \\cdot v}{q \\cdot B}$ in die Umlaufdauer ein.", "$T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: Die Geschwindigkeit kürzt sich weg. Schnellere Teilchen laufen auf größeren Kreisen und brauchen gleich lange."),
      step(`Berechne die Umlaufdauer eines Elektrons bei ${sg(B, "mT", "B")}. Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{e \\cdot B}$ mit ${KT.me} und ${KT.e}.`, [{ t: "groesse", draw: { gap: "groesse", answer: TT, unit: "ns", unitMode: "any", relTolerance: 0.03, label: "$T =$", units: ["ns", "µs", "ms", "mT"] } }],
        "Rechne die Flussdichte in Tesla um und setze Masse und Ladung ein.", `$T = \\frac{2 \\cdot \\pi \\cdot m}{e \\cdot B}$ ergibt ${sg(TT, "ns", "T")}.`),
    ] };
};

// ---- magf-teilchen-transfer
const TEILCHEN_T: { n: string; m: number; q: number; dativ: string }[] = [
  { n: "Proton", m: 1.007, q: 1, dativ: "einem Proton" }, { n: "Deuteron", m: 2.014, q: 1, dativ: "einem Deuteron" }, { n: "α-Teilchen", m: 4.0015, q: 2, dativ: "einem α-Teilchen" }, { n: "Helium-Ion He⁺", m: 4.0026, q: 1, dativ: "einem einfach geladenen Helium-Ion" },
  { n: "Lithium-Ion Li⁺", m: 7.016, q: 1, dativ: "" }, { n: "Neon-Ion Ne⁺", m: 19.99, q: 1, dativ: "" }, { n: "Kohlenstoff-Ion C²⁺", m: 12, q: 2, dativ: "" }, { n: "Argon-Ion Ar⁺", m: 39.96, q: 1, dativ: "" },
];
const transferL1: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const t = pick(rng, ["Proton", "α-Teilchen", "positiv geladenes Ion", "Lithium-Ion Li⁺"]);
  const gap = dfGap("positiv", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap);
  return { intro: [], context: t, steps: [dfStep(`Ein ${t} fliegt ${rn(s)} durch ein Magnetfeld, das ${rn(f)} zeigt. In welche Richtung wirkt die Kraft?`, gap, t, "Das Teilchen ist positiv geladen: Rechte Hand, Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung, Mittelfinger zeigt die Kraft.", `Die Kraft zeigt ${rn(o.kraft)}.`)] };
};
const transferL2: Gen = (rng) => {
  const [a, b] = pickN(rng, TEILCHEN_T, 2);
  const verh = rund((b!.m / b!.q) / (a!.m / a!.q), 3);
  return { context: `${a!.n} und ${b!.n}`, intro: intro(`Ein ${a!.n} und ein ${b!.n} fliegen mit derselben Geschwindigkeit senkrecht in dasselbe homogene Magnetfeld. Das ${a!.n} hat die Masse ${de(a!.m)} u und die Ladung $${a!.q === 1 ? "" : a!.q}e$, das ${b!.n} die Masse ${de(b!.m)} u und die Ladung $${b!.q === 1 ? "" : b!.q}e$.`),
    steps: [
      step("Wovon hängt der Radius bei gleichem $v$ und $B$ ab?", [wahl(rng, "Vom Verhältnis $\\frac{m}{q}$ aus Masse und Ladung: $r \\sim \\frac{m}{q}$.", [{ text: "Nur von der Masse: $r \\sim m$.", grund: "Die Ladung geht ebenfalls ein: Eine größere Ladung bedeutet eine stärkere Kraft und einen kleineren Radius." }, "Nur von der Ladung: $r \\sim q$.", "Vom Produkt $m \\cdot q$."])],
        "Aus $r = \\frac{m \\cdot v}{q \\cdot B}$ bleiben $v$ und $B$ gleich.", "Bei gleichem $v$ und $B$ gilt $r \\sim \\frac{m}{q}$."),
      step(`Wie viel Mal so groß ist der Radius des ${b!.n}s wie der des ${a!.n}s?`, [{ t: "text", parts: [`$\\frac{r_{${b!.n === "α-Teilchen" ? "\\alpha" : "2"}}}{r_{1}} \\approx$ `.replace(/\{\\alpha\}/, "{\\alpha}"), { gap: "number", answer: verh, decimal: true, relTolerance: 0.05 }] }],
        "Bilde den Quotienten aus $\\frac{m}{q}$ des zweiten und $\\frac{m}{q}$ des ersten Teilchens.", `$\\frac{m_{2} / q_{2}}{m_{1} / q_{1}}$ ergibt etwa ${de(verh)}.`.replace(" / ", " : ")),
    ] };
};
const transferL3: Gen = (rng) => {
  const B = pick(rng, [0.2, 0.4, 0.5, 0.8, 1]), v = pick(rng, [100, 200, 250, 400, 500]), r = pick(rng, [5, 8, 10, 12, 15, 20]);
  return rechnen(rng, { stufe: 3, rel: RAD_M, ziel: "m", context: "Massenspektrometer",
    vals: { q: [KONST_E, "C"], B: [B, "T"], r: [r, "cm"], v: [v, "km/s"] }, einheit: "u", units: ["u", "kg", "g", "T"],
    aufgabe: `In einem Massenspektrometer treten einfach positiv geladene Ionen mit der Geschwindigkeit ${sg(v, "km/s", "v")} aus einem Wien-Filter in ein homogenes Magnetfeld mit ${sg(B, "T", "B")} ein. Sie laufen auf einem Halbkreis mit dem Radius ${sg(r, "cm", "r")}. Die Elementarladung ist ${KT.e}. Welche Masse hat ein Ion? Gib sie in der atomaren Masseneinheit $\\mathsf{u}$ an ($1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$).`, relTol: 0.03 });
};
const RAD_M: Rel = { ...RAD, gl: "m · v = q · B · r", links: "", rechts: "q*B*r/v", sym: ["m", "q", "B", "r", "v"], loes: { m: "q*B*r/v" }, falsch: [{ gleichung: "m · v = (q · B) / r", grund: "Der Radius steht im Zähler: Größere Bahnen gehören zu größeren Massen." }, { gleichung: "m = q · B · r · v", grund: "Die Geschwindigkeit steht im Nenner: Bei gleicher Masse laufen schnellere Teilchen auf größeren Kreisen." }, { gleichung: "m · r = q · B · v", grund: "Der Radius steht auf der Seite mit der Ladung und dem Magnetfeld, die Masse auf der Seite der Geschwindigkeit." }] };

// ===========================================================================
// 2.3 Der Hall-Effekt

const hallEntstehung1: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const gap = dfGap("negativ", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap).kraft;
  return { context: "Pluspol bestimmen", intro: intro(`Durch ein dünnes Metallplättchen fließt Strom. Die Elektronen bewegen sich ${rn(s)}, das Magnetfeld zeigt ${rn(f)}. Die Lorentzkraft verschiebt die Elektronen zu einer Seite des Plättchens.`),
    steps: [
      dfStep("In welche Richtung wirkt die Lorentzkraft auf die Elektronen?", gap, "Elektronen", "Elektronen sind negativ: Wende die Regel für positive Ladung an und kehre um.", `Die Kraft auf die Elektronen zeigt ${rn(o)}.`),
      step("Welche Seite des Plättchens wird negativ, welche positiv?", [wahl(rng, `Die Seite ${rn(o)} wird negativ (Elektronen sammeln sich dort), die gegenüberliegende Seite wird positiv.`, [`Die Seite ${rn(o)} wird positiv, die gegenüberliegende negativ.`, { text: "Beide Seiten bleiben neutral.", grund: "Die Elektronen werden zu einer Seite gedrückt: Dort überwiegen sie, auf der anderen Seite fehlen sie." }, "Das Plättchen wird insgesamt negativ geladen."])],
        "Wo sammeln sich die Elektronen?", "Die Elektronen häufen sich auf der Seite an, zu der die Kraft zeigt. Dort entsteht der Minuspol, gegenüber der Pluspol."),
    ] };
};
const HALL_2: Frage[] = [
  { f: "Warum steigt die Hallspannung nicht immer weiter an, obwohl die Lorentzkraft die Ladungsträger weiter zur Seite drückt?", r: "Die verschobenen Ladungen bauen ein elektrisches Gegenfeld auf. Seine Kraft wirkt der Lorentzkraft entgegen, bis beide gleich groß sind.", w: ["Die Ladungsträger werden irgendwann aufgebraucht.", "Das Magnetfeld schwächt sich mit der Zeit ab.", "Die Lorentzkraft wird bei höherer Spannung kleiner."], h: "Getrennte Ladungen erzeugen ein elektrisches Feld.", e: "Im Gleichgewicht gilt $F_{\\mathrm{el}} = F_{\\mathrm{L}}$. Dann werden keine Ladungsträger mehr zur Seite gedrückt." },
  { f: "Welche Gleichung beschreibt das Kräftegleichgewicht an den Ladungsträgern?", r: "$q \\cdot E_{\\mathrm{H}} = q \\cdot v \\cdot B$", w: ["$E_{\\mathrm{H}} = v + B$", "$q \\cdot E_{\\mathrm{H}} = \\frac{q \\cdot v}{B}$", "$q \\cdot U_{\\mathrm{H}} = v \\cdot B$"], h: "Links steht die elektrische Kraft, rechts die Lorentzkraft.", e: "$F_{\\mathrm{el}} = q \\cdot E_{\\mathrm{H}}$ und $F_{\\mathrm{L}} = q \\cdot v \\cdot B$ sind im Gleichgewicht gleich." },
  { f: "Die Hallspannung wird zwischen zwei Seiten des Plättchens gemessen. Wie liegen die Messpunkte zur Stromrichtung?", r: "Quer zur Stromrichtung und quer zum Magnetfeld.", w: ["In Stromrichtung vorn und hinten.", "Parallel zum Magnetfeld.", "Es spielt keine Rolle, wo gemessen wird."], h: "Die Lorentzkraft wirkt senkrecht zu Strom und Feld.", e: "Die Ladungen werden senkrecht zu $v$ und $B$ verschoben, dort entsteht die Spannung." },
  { f: "Was geschieht mit der Hallspannung, wenn das Magnetfeld ausgeschaltet wird?", r: "Sie verschwindet, weil dann keine Lorentzkraft mehr wirkt und die Ladungen sich wieder gleichmäßig verteilen.", w: ["Sie bleibt bestehen.", "Sie verdoppelt sich.", "Sie wechselt das Vorzeichen."], h: "Ohne Magnetfeld gibt es keine Lorentzkraft.", e: "Ohne $B$ ist $U_{\\mathrm{H}} = B \\cdot v \\cdot b = 0$." },
  { f: "Welche Kraft wirkt auf die Ladungsträger im Gleichgewicht quer zur Stromrichtung insgesamt?", r: "Keine: Die elektrische Kraft und die Lorentzkraft sind gleich groß und entgegengesetzt.", w: ["Nur die Lorentzkraft.", "Nur die elektrische Kraft.", "Die doppelte Lorentzkraft."], h: "Im Gleichgewicht bleiben die Ladungsträger auf ihrer Bahn.", e: "Die Ladungsträger fließen dann geradeaus weiter, die Hallspannung ist konstant." },
  { f: "Wie hängt das elektrische Gegenfeld $E_{\\mathrm{H}}$ mit der Hallspannung zusammen?", r: "Es ist ein homogenes Feld mit der Breite $b$ des Plättchens: $E_{\\mathrm{H}} = \\frac{U_{\\mathrm{H}}}{b}$.", w: ["$E_{\\mathrm{H}} = U_{\\mathrm{H}} \\cdot b$", "$E_{\\mathrm{H}} = \\frac{b}{U_{\\mathrm{H}}}$", "$E_{\\mathrm{H}} = U_{\\mathrm{H}} + b$"], h: "Wie hängen Feldstärke und Spannung im Plattenkondensator zusammen?", e: "Wie beim Plattenkondensator gilt $E = \\frac{U}{d}$, hier mit dem Abstand $b$ der Seiten." },
];
const HALL_3: Frage[] = [
  { f: "Ein Plättchen leitet mit positiven Ladungsträgern (Löchern). Strom und Magnetfeld haben dieselbe Richtung wie bei Elektronen. Wie unterscheidet sich die Hallspannung?", r: "Das Vorzeichen ist umgekehrt: Die positiven Träger laufen in Stromrichtung und werden zur anderen Seite gedrückt als Elektronen.", w: ["Das Vorzeichen ist gleich.", "Es entsteht keine Hallspannung.", "Der Betrag ist doppelt so groß."], h: "Bei gleicher technischer Stromrichtung bewegen sich Elektronen und positive Träger entgegengesetzt.", e: "Die Lorentzkraft hat bei entgegengesetzter Bewegungsrichtung und entgegengesetztem Vorzeichen dieselbe Richtung ... die Träger sammeln sich auf derselben Seite, aber mit anderem Vorzeichen: Die Hallspannung kehrt ihr Vorzeichen um." },
  { f: "Mit dem Vorzeichen der Hallspannung kann man herausfinden ...", r: "ob der Strom in einem Material von positiven oder negativen Ladungsträgern getragen wird.", w: ["wie warm das Material ist.", "wie schwer das Material ist.", "welche Farbe das Material hat."], h: "Das Vorzeichen hängt von der Ladung der Träger ab.", e: "Aus dem Vorzeichen von $U_{\\mathrm{H}}$ folgt die Art der Ladungsträger (Elektronen oder Löcher)." },
  { f: "Du drehst das Magnetfeld um (Nord- und Südpol vertauscht). Was geschieht mit der Hallspannung?", r: "Sie wechselt das Vorzeichen, der Betrag bleibt gleich.", w: ["Sie bleibt unverändert.", "Sie verschwindet.", "Sie wird doppelt so groß."], h: "Die Lorentzkraft wechselt die Richtung.", e: "Bei umgekehrtem $B$ werden die Ladungsträger zur anderen Seite gedrückt." },
  { f: "Das Plättchen wird mit Elektronen als Ladungsträgern betrieben. Du kehrst die Stromrichtung um. Was geschieht mit dem Vorzeichen der Hallspannung?", r: "Es wechselt, weil sich die Elektronen in die andere Richtung bewegen und zur anderen Seite gedrückt werden.", w: ["Es bleibt gleich.", "Es gibt keine Hallspannung mehr.", "Der Betrag verdoppelt sich."], h: "Prüfe die Dreifinger-Regel mit umgekehrter Bewegungsrichtung.", e: "Umgekehrter Strom bedeutet umgekehrte Lorentzkraft, also vertauschte Pole." },
  { f: "Metalle haben viele freie Elektronen, Halbleiter nur wenige. Was bedeutet das für die Hallspannung bei gleichem Strom?", r: "Im Halbleiter ist die Hallspannung viel größer, weil die wenigen Ladungsträger sich schnell bewegen müssen.", w: ["Im Metall ist sie viel größer.", "Sie ist in beiden gleich.", "Im Halbleiter gibt es keine Hallspannung."], h: "Bei gleicher Stromstärke braucht man bei weniger Trägern eine größere Driftgeschwindigkeit.", e: "$U_{\\mathrm{H}} = B \\cdot v \\cdot b$ mit größerem $v$ bei wenigen Trägern. Deshalb nutzt man Halbleiter in Hallsonden." },
];

const hallEntstehung: Gen[] = [hallEntstehung1, (rng) => fragen(rng, HALL_2), (rng) => fragen(rng, HALL_3)];

export const magfeldABlocks: BlockDef[] = [
  block("magf-kompass-richtung", kompassL1, kompassL2, (rng) => fragen(rng, KOMPASS_3)),
  block("magf-feldlinien-leiter", leiterBild, leiterRichtung, (rng) => fragen(rng, LEITER_3)),
  block("magf-leiterkraft", kraftL1, kraftL2, kraftL3),
  block("magf-definition", defL1, defL2, defL3),
  block("magf-stromwaage-planen", waageL1, waageL2, waageL3),
  block("magf-lorentz", lorL1, lorL2, lorL3),
  block("magf-kreisbahn", kreisL1, kreisL2, kreisL3),
  block("magf-teilchen-transfer", transferL1, transferL2, transferL3),
  block("hall-entstehung", hallEntstehung[0]!, hallEntstehung[1]!, hallEntstehung[2]!),
];
