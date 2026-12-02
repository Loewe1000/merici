// Jahrgang 12/13 · Kapitel 4.4 (Agent B), Teil 2: schar-extrem, schar-wende.
// Rückwärts gebaut: Familien aus util-k12-k4b-schar.ts (Terme, Punkte, Ortskurven aus einer Quelle, famCheck).

import type { BlockDef, Content, Rng } from "../types";
import { blk, byLevel, coin, pick, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import {
  SCALES, artOf, exprInp, exprText, exprTex, famCub, famCub2, famExpC, famExpD, famExpI, famPar, famRandom, famSqrt, letter, type Expr, type Fam, type PtDef,
} from "./util-k12-k4b-schar";
import { FN, choiceOf, defTex, mathC, mt, posNote, ptTex, selA, slot1, slot2, tfE, tm } from "./util-k12-k4b-sc";

export const schar2Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);

/** gemeinsame Einleitung */
const intro = (fam: Fam, extra = ""): Content[] => [{ t: "text", parts: [`Gegeben ist eine Funktionenschar mit dem Parameter ${fam.L}.${posNote(fam)}${extra}`] }, mathC(defTex(fam))];
const f1Line = (fam: Fam) => `${FN(fam.L)}'(x)=${exprTex(fam.f1)}`;
const f2Line = (fam: Fam) => `${FN(fam.L)}''(x)=${exprTex(fam.f2)}`;

// --- gemeinsame Schritte -------------------------------------------------------------

function f1Step(fam: Fam): ReturnType<typeof step> {
  const L = fam.L;
  const retry = fam.key === "par"
    ? `Leite zuerst das Glied mit $x^{2}$ ab: Aus $x^{2}$ wird $2x$; der Faktor davor bleibt stehen.`
    : fam.key === "cub" || fam.key === "cub2" || fam.key === "sqrt"
      ? `Leite zuerst $x^{3}$ ab: Aus $x^{3}$ wird $3x^{2}$. Danach folgt das Glied mit $x^{2}$ oder $x$.`
      : fam.key === "expC"
        ? `Wende die Produktregel auf $x$ und $e^{-${L}x}$ an; die innere Ableitung bringt den Faktor $-${L}$.`
        : fam.key === "expD"
          ? `Wende die Produktregel auf die Klammer und $e^{-x}$ an. Beim Ableiten wird $e^{-x}$ zu $-e^{-x}$, die innere Ableitung bringt den Faktor $-1$.`
          : `Der Faktor vor $e^{x}$ bleibt beim Ableiten stehen. Beim Glied mit ${L}x fällt x weg, der Faktor davor bleibt als Konstante.`;
  return { ...step("Bilde die erste Ableitung nach x.", [slot1(`${FN(L)}'(x)=`, tfE(fam.f1, L, [mt(fam.dL, `Das ist die Ableitung nach ${L}. Abgeleitet wird nach x.`, `Du hast ${L} als Variable behandelt.`, `${L} ist eine feste Zahl; x ist die Variable.`, 0, `Nach x ableiten, ${L} bleibt stehen.`), mt(fam.f2, "Das ist die zweite Ableitung. Hier genügt eine Ableitung.", "Du hast zweimal abgeleitet.", "Leite f nur einmal nach x ab.", 0, "Nur einmal ableiten.")]))],
    `Bilde die 1. Ableitung von $${exprTex(fam.f)}$; ${L} bleibt eine feste Zahl.`, exprText(fam.f1), [W("Ableiten", `${L} wird wie eine Zahl behandelt.`, f1Line(fam))]), hintRetry: retry };
}
function f2Step(fam: Fam, row = 0, hintText?: string): ReturnType<typeof step> {
  const L = fam.L;
  const retry = fam.key === "expC"
    ? `Beim zweiten Ableiten von $e^{-${L}x}$ kommt ein weiterer Faktor ${L} hinzu.`
    : fam.key === "expD"
      ? `Beim Ableiten wird $e^{-x}$ wieder zu $-e^{-x}$ (Faktor $-1$); die Klammer vereinfacht sich weiter.`
      : fam.key === "expI"
        ? `$e^{x}$ bleibt stehen; das lineare Glied fällt weg.`
        : fam.key === "par"
          ? `Das Glied mit x wird beim Ableiten zu seinem Faktor. Das Glied mit ${L} ohne x ist eine feste Zahl und fällt weg.`
          : fam.key === "cub"
            ? `Aus $x^{2}$ wird $2x$. Beim Glied mit ${L}x bleibt nur der Faktor vor x stehen.`
            : `Aus $x^{2}$ wird $2x$. Das Glied mit ${L} ohne x ist eine feste Zahl und fällt weg.`;
  return { ...step("Bilde die zweite Ableitung nach x.", [slot1(`${FN(L)}''(x)=`, tfE(fam.f2, L, [mt(fam.f1, "Das ist die erste Ableitung. Leite noch einmal ab.", "Du hast nur einmal abgeleitet.", "Leite f′ noch einmal nach x ab.", row, "Zweimal ableiten.")]))],
    hintText ?? `Leite $f'$ aus Schritt 1 noch einmal nach x ab; ${L} bleibt eine feste Zahl.`, exprText(fam.f2), [W("Zweite Ableitung", `${L} ist eine feste Zahl.`, f2Line(fam))]), hintRetry: retry };
}
const ART3: Opt[] = [
  { text: "Tiefpunkt, weil f″ an der Stelle positiv ist", message: "Prüfe das Vorzeichen von f″ an der Stelle.", why: "Das Vorzeichen von f″ entscheidet über die Art.", next: "Setze die Stelle in f″ ein.", short: "Vorzeichen von f″ prüfen." },
  { text: "Hochpunkt, weil f″ an der Stelle negativ ist", message: "Prüfe das Vorzeichen von f″ an der Stelle.", why: "Das Vorzeichen von f″ entscheidet über die Art.", next: "Setze die Stelle in f″ ein.", short: "Vorzeichen von f″ prüfen." },
  { text: "Sattelpunkt, weil f″ an der Stelle gleich 0 ist", message: "f″ ist an dieser Stelle nicht 0.", why: "Bei f″ ≠ 0 liegt ein Extrempunkt vor.", next: "Setze die Stelle in f″ ein.", short: "f″ ist nicht 0." },
];
function artChoice(rng: Rng, art: "H" | "T"): Content {
  const right = art === "T" ? ART3[0] : ART3[1];
  return choiceOf(rng, right.text, ART3.filter((o) => o !== right), 0);
}
const yStep = (fam: Fam, p: PtDef, what: string, hint: string, extraM: ReturnType<typeof tm>[] = [], nm = "E"): ReturnType<typeof step> => {
  const L = fam.L;
  const retry = fam.key === "expI"
    ? `Mit $x_E$ wird $e^{x_E} = ${L}$; setze das zuerst in f ein.`
    : fam.key === "expC"
      ? `Setze die Stelle zuerst in den e-Teil ein; der Exponent wird dabei zu ${L} mal der Stelle.`
      : fam.key === "expD"
        ? `Setze die Stelle zuerst in den Exponenten von $e^{-x}$ ein und vereinfache ihn.`
        : fam.key === "cub2" || fam.key === "sqrt"
          ? `Beginne beim Glied mit $x^{3}$: Setze die Stelle aus Schritt 2 zuerst dort ein. Ein $x^{2}$-Glied gibt es hier nicht.`
          : `Rechne zuerst $\\left(${exprTex(p.x)}\\right)^{2}$ und multipliziere mit dem Faktor vor $x^{2}$.`;
  return { ...step(`Berechne den y-Wert ${what}.`, [slot1(`y_{${nm}}=`, tfE(p.y, L, [mt(p.x, "Das ist die x-Koordinate. Gesucht ist der y-Wert: Setze die Stelle in f ein.", "Du hast die Stelle statt des Funktionswerts genommen.", "Setze die Stelle in den Funktionsterm von f ein.", 0, "y = f(Stelle)."), ...extraM]))],
    hint, exprText(p.y), [W("Einsetzen", "Die Stelle in f einsetzen.", `${FN(L)}\\left(${exprTex(p.x)}\\right)=${exprTex(p.y)}`)]), hintRetry: retry };
};

// ===========================================================================
// schar-extrem

function extremL1(rng: Rng): Draft {
  const L = letter(rng), s = pick(rng, [1, 1, 2, 3]);
  const fam = famPar(L, pick(rng, SCALES), s, pick(rng, [0, 0, s, 2 * s, -s]));
  const p = fam.extr[0], art = artOf(fam, 0);
  return {
    context: `ext1: ${fam.key}`,
    intro: intro(fam, " Bestimme den Extrempunkt."),
    steps: [
      f1Step(fam),
      step("Bestimme die Extremstelle.", [slot1("x_{E}=", tfE(p.x, L, [mt({ sum: p.x.sum.map((t) => ({ ...t, n: -t.n })) }, "Prüfe das Vorzeichen: Löse f′(x) = 0 genau.", "Vorzeichenfehler beim Auflösen.", "Löse f′(x) = 0 nach x auf.", 0, "Vorzeichen beim Auflösen.")]))],
        "Setze f′(x) = 0 und löse nach x.", exprText(p.x), [W("Notwendige Bedingung", "f′(x) = 0 setzen und nach x lösen.", `${exprTex(fam.f1)}=0\\;\\Rightarrow\\;x_{E}=${exprTex(p.x)}`)]),
      step("Welche Art von Extrempunkt liegt vor?", [artChoice(rng, art)], `Bilde $f''$ und setze $x_E = ${exprTex(p.x)}$ aus Schritt 2 ein: Welches Vorzeichen hat $f''$ an der Stelle?`, art === "T" ? ART3[0].text : ART3[1].text, [W("Art", `f″ ist konstant ${exprText(fam.f2)}, also ${art === "T" ? "positiv" : "negativ"}.`, f2Line(fam))]),
      yStep(fam, p, "des Extrempunkts", `Setze $x_E = ${exprTex(p.x)}$ aus Schritt 2 in f ein und rechne den y-Wert aus.`, []),
    ],
  };
}

function extremL2(rng: Rng): Draft {
  const L = letter(rng);
  const fam = famRandom(rng, L, pick(rng, ["cub", "cub", "cub2", "sqrt"]));
  const [p1, p2] = fam.extr;
  const arts = [artOf(fam, 0), artOf(fam, 1)];
  const k = coin(rng) ? 1 : 0;
  const ap = arts[k];
  const wrongSwap = (e: Expr) => mt(e, "Das ist die andere Stelle: x₁ ist die kleinere, x₂ die größere.", "Du hast die Reihenfolge vertauscht.", "Für " + L + " > 0 kannst du die beiden Stellen am Zahlenstrahl ordnen.", 1, "Kleinere Stelle zuerst.");
  const aOpts = ["Hochpunkt", "Tiefpunkt"];
  return {
    context: `ext2: ${fam.key}`,
    intro: intro(fam, " Bestimme die Extrempunkte."),
    steps: [
      f1Step(fam),
      step("Berechne die beiden Extremstellen.", [slot2("x_{1}=", tfE(p1.x, L, [wrongSwap(p2.x)]), ",\\quad x_{2}=", tfE(p2.x, L, [wrongSwap(p1.x)]))],
        `Setze f′(x) = 0 und löse nach x; klammere, wenn möglich, aus. Es gilt ${L} > 0.`, `${exprText(p1.x)}; ${exprText(p2.x)}`,
        [W("Notwendige Bedingung", "f′(x) = 0 lösen.", `${exprTex(fam.f1)}=0\\;\\Rightarrow\\;x_{1}=${exprTex(p1.x)},\\;x_{2}=${exprTex(p2.x)}`)]),
      f2Step(fam, 2),
      step("Bestimme die Art der Extrempunkte.", [text("An der kleineren Stelle liegt ein ", selA(aOpts, arts[0] === "H" ? 0 : 1), ", an der größeren ein ", selA(aOpts, arts[1] === "H" ? 0 : 1), ".")],
        `Setze beide Stellen in f″ ein; das Vorzeichen kann von ${L} abhängen. Es gilt ${L} > 0.`, `${aOpts[arts[0] === "H" ? 0 : 1]}; ${aOpts[arts[1] === "H" ? 0 : 1]}`,
        [W("Vorzeichen", `Mit ${L} > 0 hat f″ an der kleineren Stelle das Vorzeichen ${arts[0] === "H" ? "−" : "+"}, an der größeren ${arts[1] === "H" ? "−" : "+"}.`)]),
      yStep(fam, (k === 0 ? p1 : p2), `des ${ap === "H" ? "Hochpunkts" : "Tiefpunkts"}`, `Setze $x = ${exprTex((k === 0 ? p1 : p2).x)}$ aus Schritt 2 in f ein und fasse zusammen.`, []),
    ],
  };
}

const R3: Record<string, { stelle: string; why: string }> = {
  expC: { stelle: "e^(−kx) ist nie 0: Es genügt, den Klammerterm gleich 0 zu setzen.", why: "x-Wert" },
  expD: { stelle: "e^(−x) ist nie 0: Es genügt, den Klammerterm gleich 0 zu setzen.", why: "x-Wert" },
  expI: { stelle: "Löse die Gleichung mit dem Logarithmus.", why: "x-Wert" },
};
const ART_VZW: Opt[] = [
  { text: "Tiefpunkt: f′ wechselt dort von − nach +", message: "Prüfe, wie sich das Vorzeichen von f′ an der Stelle ändert.", why: "Der Vorzeichenwechsel von f′ oder das Vorzeichen von f″ bestimmen die Art.", next: "Wähle einen Wert links und einen rechts der Stelle.", short: "Vorzeichenwechsel prüfen." },
  { text: "Hochpunkt: f′ wechselt dort von + nach −", message: "Prüfe, wie sich das Vorzeichen von f′ an der Stelle ändert.", why: "Der Vorzeichenwechsel von f′ oder das Vorzeichen von f″ bestimmen die Art.", next: "Wähle einen Wert links und einen rechts der Stelle.", short: "Vorzeichenwechsel prüfen." },
  { text: "Sattelpunkt: f′ wechselt dort das Vorzeichen nicht", message: "An dieser Stelle wechselt f′ das Vorzeichen.", why: "Ohne Wechsel läge ein Sattelpunkt vor, hier wechselt f′.", next: "Wähle einen Wert links und einen rechts der Stelle.", short: "f′ wechselt das Vorzeichen." },
];
function extremL3(rng: Rng): Draft {
  const L = letter(rng);
  const fam = famRandom(rng, L, pick(rng, ["expC", "expD", "expI"]));
  const p = fam.extr[0], art = artOf(fam, 0);
  const right = art === "T" ? ART_VZW[0] : ART_VZW[1];
  return {
    context: `ext3: ${fam.key}`,
    intro: intro(fam, " Bestimme den Extrempunkt."),
    steps: [
      f1Step(fam),
      { ...step("Berechne die Extremstelle.", [slot1("x_{E}=", tfE(p.x, L))], `f′(x) = 0 lösen. ${R3[fam.key].stelle}`, exprText(p.x),
        [W("Notwendige Bedingung", "f′(x) = 0 setzen.", `${exprTex(fam.f1)}=0\\;\\Rightarrow\\;x_{E}=${exprTex(p.x)}`)]),
      ...(fam.key === "expD" ? {} : { hintRetry: fam.key === "expC" ? `Aus $1 - ${L}x = 0$ folgt ${L}x = 1.` : `Bringe zuerst das Glied mit ${L} auf die andere Seite: $e^{x} = ${L}$.` }) },
      step("Welche Art von Extrempunkt liegt vor?", [choiceOf(rng, right.text, ART_VZW.filter((o) => o !== right), 0)], fam.key === "expD" ? `Betrachte $1 - x - ${L}$: Welches Vorzeichen hat $f'$ links und rechts von $x_E = 1 - ${L}$?` : fam.key === "expC" ? `Betrachte $1 - ${L}x$: Welches Vorzeichen hat $f'$ links und rechts von $x_E = 1/${L}$?` : `Betrachte $e^{x} - ${L}$: Welches Vorzeichen hat $f'$ links und rechts von $x_E$ aus Schritt 2?`, right.text,
        [W("Art", "Vorzeichen von f′ links und rechts der Stelle oder f″ an der Stelle.", f2Line(fam))]),
      yStep(fam, p, "des Extrempunkts", fam.key === "expI" ? `Setze $x_E = ${exprTex(p.x)}$ aus Schritt 2 in f ein und vereinfache mit $e^{ln(L)} = L$.` : `Setze $x_E = ${exprTex(p.x)}$ aus Schritt 2 in f ein und vereinfache den e-Term.`, []),
    ],
  };
}
schar2Blocks.push(blk("schar-extrem", byLevel((_l, r) => extremL1(r), (_l, r) => extremL2(r), (_l, r) => extremL3(r))));

// ===========================================================================
// schar-wende

const WBEG: Opt[] = [
  { text: "f″ ist dort 0 und wechselt das Vorzeichen.", message: "Es genügt nicht, dass f″ gleich 0 ist: Es muss auch das Vorzeichen wechseln.", why: "Nur mit Vorzeichenwechsel von f″ liegt eine Wendestelle vor.", next: "Prüfe f″ links und rechts der Stelle.", short: "Vorzeichenwechsel von f″." },
  { text: "f″ ist dort 0, mehr ist nicht nötig.", message: "f″ = 0 allein reicht nicht: Prüfe den Vorzeichenwechsel.", why: "Bei f″ = 0 ohne Wechsel läge keine Wendestelle vor.", next: "Prüfe f″ links und rechts der Stelle.", short: "Vorzeichenwechsel prüfen." },
  { text: "f′ ist dort 0 und wechselt das Vorzeichen.", message: "Das gilt für Extremstellen. Eine Wendestelle betrifft f″.", why: "Extremstellen suchst du mit f′, Wendestellen mit f″.", next: "Welche Ableitung betrifft die Krümmung?", short: "Wendestelle: f″." },
];
function wendeBase(fam: Fam, rng: Rng, withTangent: boolean): { steps: ReturnType<typeof step>[]; w: PtDef } {
  const L = fam.L;
  const w = fam.wende!;
  const steps: ReturnType<typeof step>[] = [
    f2Step({ ...fam }, 0, `Bilde zuerst $f'$ und daraus die 2. Ableitung; ${L} bleibt eine feste Zahl.`),
    step("Bestimme die Wendestelle.", [slot1("x_{W}=", tfE(w.x, L, [mt(fam.extr[0].x, "Das ist eine Extremstelle (f′ = 0). Gesucht ist f″ = 0.", "Du hast f′ = 0 gelöst.", "Setze f″(x) = 0.", 0, "f″ = 0 lösen.")]))],
      "Setze f″(x) = 0 und löse nach x.", exprText(w.x), [W("Notwendige Bedingung", "f″(x) = 0 setzen.", `${exprTex(fam.f2)}=0\\;\\Rightarrow\\;x_{W}=${exprTex(w.x)}`)]),
    step("Warum ist das eine Wendestelle?", [choiceOf(rng, WBEG[0].text, WBEG.slice(1), 0)], `Teste ${L} = 1 und ${L} = 2: Wechselt $f''$ an der Wendestelle das Vorzeichen?`, WBEG[0].text, [W("Hinreichend", "f″ wechselt an der Stelle das Vorzeichen.")]),
    yStep(fam, w, "des Wendepunkts", `Setze $x_W = ${exprTex(w.x)}$ aus Schritt 2 in f ein und fasse zusammen.`, [], "W"),
  ];
  if (withTangent && fam.wTangent) {
    steps.push(step("Bestimme die Gleichung der Wendetangente.", [slot1("w(x)=", tfE(fam.wTangent, L, [mt(fam.f1, "Das ist f′ als Funktion. Setze erst die Wendestelle ein und baue dann die Tangente.", "Du hast die Steigung nicht an der Wendestelle berechnet.", "Berechne f′ an der Wendestelle und nutze y = m(x − x₀) + y₀.", 0, "Steigung an der Stelle berechnen.")]))],
      `Setze die Wendestelle aus Schritt 2 in $f'$ ein: Das ist die Steigung m der Tangente.`, exprText(fam.wTangent),
      [W("Steigung", "f′ an der Wendestelle.", `m=${FN(L)}'\\left(${exprTex(w.x)}\\right)`), W("Tangente", "Punkt-Steigungs-Form.", `w(x)=${exprTex(fam.wTangent)}`)]));
  }
  return { steps, w };
}
function wendeL1(rng: Rng): Draft {
  const L = letter(rng);
  const fam = coin(rng) ? famCub2(L, pick(rng, SCALES), pick(rng, [0, 1, 2, -1, -2])) : famCub(L, pick(rng, SCALES), pick(rng, [1, 1, 2]));
  const { steps } = wendeBase(fam, rng, false);
  return { context: `wen1: ${fam.key}`, intro: intro(fam, " Bestimme den Wendepunkt."), steps };
}
function wendeL2(rng: Rng): Draft {
  const L = letter(rng);
  const fam = coin(rng) ? famCub2(L, pick(rng, SCALES), pick(rng, [0, 1, 2, -1])) : famCub(L, pick(rng, SCALES), pick(rng, [1, 2]));
  const { steps } = wendeBase(fam, rng, true);
  return { context: `wen2: ${fam.key}`, intro: intro(fam, " Bestimme den Wendepunkt und die Wendetangente."), steps };
}
function wendeL3(rng: Rng): Draft {
  const L = letter(rng);
  const fam = coin(rng) ? famExpC(L, pick(rng, [1, 2, 3, -1, -2])) : famExpD(L, pick(rng, [1, 2, 3, -1, -2]));
  const w = fam.wende!, h = fam.extr[0];
  const L1 = L;
  const rel = fam.key === "expC"
    ? { right: "doppelt so weit rechts", wrong: [["gleich weit rechts", `Die Wendestelle ist 2/${L}, die Extremstelle 1/${L}.`], ["halb so weit rechts", `Die Wendestelle ist 2/${L}, die Extremstelle 1/${L}.`]] as [string, string][] }
    : { right: "1 weiter rechts", wrong: [["1 weiter links", "Die Wendestelle ist 2 − " + L + ", die Extremstelle 1 − " + L + "."], ["an derselben Stelle", "Die beiden Stellen unterscheiden sich um 1."]] as [string, string][] };
  void L1;
  const steps = wendeBase(fam, rng, false).steps.filter((_s, i) => i !== 2);
  steps.push(step(`Die Extremstelle ist ${exprText(h.x)}. Wie liegt die Wendestelle dazu?`, [choiceOf(rng, rel.right, rel.wrong.map(([t, m]): Opt => ({ text: t, message: m, why: "Vergleiche die beiden berechneten Stellen.", next: "Setze die beiden Stellen nebeneinander.", short: "Beide Stellen vergleichen." })), 3)],
    `Vergleiche $x_W = ${exprTex(w.x)}$ mit $x_E = ${exprTex(h.x)}$: Setze zwei verschiedene Zahlen für ${L} ein. Was bleibt gleich?`, rel.right, [W("Vergleich", `x_W = ${exprText(w.x)} und x_E = ${exprText(h.x)}.`)]));
  return { context: `wen3: ${fam.key}`, intro: intro(fam, " Bestimme den Wendepunkt."), steps };
}
schar2Blocks.push(blk("schar-wende", byLevel((_l, r) => wendeL1(r), (_l, r) => wendeL2(r), (_l, r) => wendeL3(r))));
void famSqrt; void famExpI; void exprInp; void ptTex; void defTex;
