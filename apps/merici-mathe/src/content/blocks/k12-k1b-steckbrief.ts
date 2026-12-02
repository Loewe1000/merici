// Jahrgang 12/13 · Kapitel 1 LGS (1.3, Streifzug Mischungsrechnung)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP1.md.
// Mehrschrittig: je Schritt eigene Prüfung, eigener Tipp, eigene typische Fehler. Kein Taschenrechner, außer wo der Block es sagt.
// Bausteine: util-k12-k1b.ts (Ansatz, Bedingungen, LGS-Lösungsweg). eA-Blöcke: util-k12-k1b-ea.ts, Mischungsrechnung: util-k12-k1b-gemisch.ts.

import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { arch, throwPath, type ThrowOpts } from "@schule/luecken/src/content/sketchkit";
import { equivalentEquations, parseEquation } from "@schule/luecken/src/content/term";
import type { BlockDef, Content, EquationGap, Inline, MathContent, Mistake, Pt, Rng, SketchContent, SketchItem, Step, TermGap } from "../types";
import {
  polyWin,
  polyCoord,
  ansatzText,
  ansatzTexOf,
  ansatzWorked,
  blk,
  coefFieldsStep,
  fmtQ,
  txp,
  rowTex,
  isTerminating,
  evalTex,
  derive,
  trim,
  pickFixed,
  cond,
  condText,
  condTex,
  condWorked,
  derInput,
  derText,
  derTex,
  eqAnswer,
  eqGap,
  eqMistakes,
  eqOf,
  eqText,
  fmt,
  funcWorked,
  gaussWorked,
  isInt,
  leftTex,
  mis,
  mkAnsatz,
  nn,
  pick,
  pickMany,
  pickOne,
  polyAnswer,
  polyOf,
  polyPlain,
  polyT,
  probeWorked,
  r6,
  randInt,
  retry,
  ROMAN,
  sample,
  shuffle,
  step,
  text,
  tfPoly,
  tg,
  txf,
  valueOf,
  wl,
  coin,
  type Ansatz,
  type Cond,
  type Opt,
  type Poly,
  coefRow,
  solveConds,
  gaussRows,
} from "./util-k12-k1b";
import {
  fname,
  sub,
  prime,
  rule,
  ansatzMath,
  derMath,
  supOf,
  ffac,
  derMistakes,
  HINT0,
  HINT1X,
  HINT1M,
  HINT2,
  coefMistakes,
  solveSteps,
  chainRows,
  derRetryText,
  polyDerRetry,
  eqRetryText,
  fnRetryText,
  ptT,
  half,
  cubicOf,
  coefOk,
  artOf,
  type Steck,
} from "./util-k12-k1b-steck";
import {
  k12SteckbriefEa,
} from "./util-k12-k1b-ea";
import {
  k12Gemisch,
} from "./util-k12-k1b-gemisch";

export const k12SteckbriefBlocks: BlockDef[] = [];
const def = (id: string, gen: (level: 1 | 2 | 3, rng: Rng) => ReturnType<BlockDef["generate"]>) => k12SteckbriefBlocks.push(blk(id, gen));

// ===========================================================================
// steckbrief-ansatz-ableitungen

def("steckbrief-ansatz-ableitungen", (level, rng) => {
  const derStep = (name: string, an: Ansatz, o: number, v: string, keys: string[]): Step => {
    const base = step(`Bilde die Ableitung ${name}${sub(o)}.`,
      [o === 1 ? ansatzMath(name, an, v) : derMath(name, an, 1, v), text(`${name}${sub(o)}(${v}) = `, tg(derInput(an, o, v), keys, { mistakes: derMistakes(an, o, v) }))],
      o === 1 ? `${name} hat ${an.exps.length} Summanden. Beginne beim ersten: Was wird aus der Hochzahl ${an.exps[0]}?` : `Leite jeden Summanden von ${name}′ noch einmal ab. Aus der Hochzahl ${Math.max(an.exps[0] - 1, 0)} wird welche Zahl?`, `${name}${sub(o)}(${v}) = ${derText(an, o, v)}`,
      [wl("Regel", `Hochzahl nach vorn, dann um 1 senken; ein Summand ohne ${v} fällt weg.`, rule(v)),
        wl("Ableiten", "Jeder Summand wird einzeln abgeleitet.", `\\begin{aligned}${name}${prime(o - 1)}(${v})&=${derTex(an, o - 1, v)}\\\\${name}${prime(o)}(${v})&=${derTex(an, o, v)}\\end{aligned}`)]);
    const r = derRetryText(an, o, v);
    return r ? { ...base, hintRetry: r } : base;
  };
  const letters = pick(rng, [["a", "b", "c", "d", "e"], ["a", "b", "c", "d", "e"], ["p", "q", "r", "s", "t"], ["k", "l", "m", "n", "o"]]);
  const name = fname(rng, letters);
  const v = coin(rng, 0.25) ? "t" : "x";
  const keys = [letters[0], letters[1], letters[2], v];
  if (level === 1) {
    const an = mkAnsatz(pick(rng, [[3, 2, 1, 0], [3, 2, 1, 0], [2, 1, 0], [3, 2, 0], [3, 1, 0], [4, 3, 2]]), letters);
    return { context: "ansatz-ableitung grad " + an.exps[0], steps: [derStep(name, an, 1, v, keys), derStep(name, an, 2, v, keys)] };
  }
  type Sym = "achse" | "punkt" | "punktd";
  const kinds2: [number, Sym][] = [[4, "achse"], [3, "punkt"], [2, "achse"], [4, "achse"], [3, "punkt"], [3, "punktd"]];
  const kinds3: [number, Sym][] = [[5, "punkt"], [6, "achse"], [5, "punktd"], [3, "punktd"], [6, "achse"], [5, "punkt"]];
  const [deg, sym] = pick(rng, level === 2 ? kinds2 : kinds3);
  const exps: number[] = [];
  for (let e = deg; e >= (sym === "achse" ? 0 : 1); e -= 2) exps.push(e);
  if (sym === "punktd") exps.push(0);
  const an = mkAnsatz(exps, letters);
  const L = letters;
  const base = exps.filter((e) => e > 0 || sym === "achse");
  const asText = (list: number[]) => ansatzText(mkAnsatz(list, L), v);
  const cand: Opt[] = [
    { text: asText(Array.from({ length: Math.min(deg + 1, 4) }, (_, i) => deg - i)), message: "Das ist der Ansatz ohne Symmetrie.", why: "Die Symmetrie spart Summanden: Der allgemeine Ansatz enthält auch Hochzahlen, die zur Symmetrie nicht passen.", next: "Welche Hochzahlen kommen bei dieser Symmetrie vor?", short: "Nur Hochzahlen, die zur Symmetrie passen." },
    { text: asText([deg, deg - 1, sym === "achse" ? 0 : 1]), message: sym === "achse" ? "Bei Achsensymmetrie kommen nur gerade Hochzahlen vor." : "Bei Punktsymmetrie kommen nur ungerade Hochzahlen vor (plus ggf. die Verschiebung).", why: "Eine Hochzahl mit der falschen Parität zerstört die Symmetrie.", next: "Prüfe jede Hochzahl: gerade oder ungerade?", short: "Gerade bzw. ungerade Hochzahlen." },
    { text: asText(Array.from({ length: 3 }, (_, i) => deg - 1 - 2 * i).filter((e) => e >= (sym === "achse" ? 1 : 0))), message: sym === "achse" ? "Das gehört zur Punktsymmetrie (ungerade Hochzahlen)." : "Das gehört zur Achsensymmetrie (gerade Hochzahlen).", why: "Gerade und ungerade Hochzahlen gehören zu verschiedenen Symmetrien.", next: "Welche Symmetrie steht in der Aufgabe?", short: "Symmetrieart beachten." },
    ...(sym === "punkt" ? [{ text: asText([...base, 0]), message: "Ein konstantes Glied verschiebt den Graphen: Dann ist er nicht mehr punktsymmetrisch zum Ursprung.", why: "Bei Punktsymmetrie zum Ursprung gilt f(0) = 0: Es gibt kein konstantes Glied.", next: "Prüfe, ob f(0) = 0 sein muss.", short: "Kein konstantes Glied." }]
      : sym === "punktd" ? [{ text: asText(base), message: "Der Graph ist zu einem Punkt auf der y-Achse symmetrisch, nicht zum Ursprung: Es kommt ein konstantes Glied dazu.", why: "Das konstante Glied d verschiebt den Symmetriepunkt von (0 | 0) nach (0 | d).", next: "Welche Verschiebung braucht der Ansatz?", short: "Konstantes Glied d." }]
        : [{ text: asText(base.slice(0, -1)), message: "Das konstante Glied fehlt: Bei Achsensymmetrie ist es erlaubt.", why: "Die Achsensymmetrie schließt das konstante Glied (Hochzahl 0) nicht aus.", next: "Gehört die Hochzahl 0 zu den geraden Hochzahlen?", short: "Hochzahl 0 ist gerade." }]),
  ].filter((o, i, a) => a.findIndex((p2) => p2.text === o.text) === i && o.text !== ansatzText(an, v));
  const symText = sym === "achse" ? "achsensymmetrisch zur y-Achse" : sym === "punkt" ? "punktsymmetrisch zum Ursprung" : "punktsymmetrisch zu einem Punkt auf der y-Achse";
  const rule1 = sym === "achse" ? `Der Grad ist ${deg}. Welche geraden Hochzahlen von 0 bis ${deg} gehören zum Ansatz?` : sym === "punkt" ? `Der Grad ist ${deg}. Welche ungeraden Hochzahlen bis ${deg} gehören zum Ansatz?` : `Der Grad ist ${deg}, der Symmetriepunkt liegt auf der y-Achse. Welche ungeraden Hochzahlen und welches konstante Glied gehören dazu?`;
  const s1 = step("Wähle den passenden Ansatz.", [text(`Der Graph von ${name} ist ${symText}, der Grad ist ${deg}.`), pickOne(rng, { text: ansatzText(an, v) }, sample(rng, cand, Math.min(3, cand.length)))],
    rule1, `${name}(${v}) = ${ansatzText(an, v)}`,
    [wl("Symmetrie", sym === "achse" ? `Achsensymmetrie zur y-Achse: ${name}(−${v}) = ${name}(${v}), also nur gerade Hochzahlen.` : sym === "punkt" ? `Punktsymmetrie zum Ursprung: ${name}(−${v}) = −${name}(${v}), also nur ungerade Hochzahlen.` : "Punktsymmetrie zu einem Punkt auf der y-Achse: ungerade Hochzahlen und ein konstantes Glied, das den Symmetriepunkt verschiebt.", sym === "achse" ? `${name}(-${v})=${name}(${v})` : sym === "punkt" ? `${name}(-${v})=-${name}(${v})` : `${name}(-${v})-${an.L[an.L.length - 1]}=-\\left(${name}(${v})-${an.L[an.L.length - 1]}\\right)`),
      wl("Ansatz", `Vom Grad ${deg} abwärts nur die passenden Hochzahlen.`, `${name}(${v})=${ansatzTexOf(an, v)}`)]);
  return { context: `ansatz-ableitung ${sym} ${deg}`, steps: [s1, derStep(name, an, 1, v, keys), derStep(name, an, 2, v, keys)] };
});

// ===========================================================================
// steckbrief-bedingung-uebersetzen

const ptTxt = (n: string, x: number, y: number) => `${n}(${fmt(x)} | ${fmt(y)})`;
const ptTexS = (n: string, x: number, y: number) => `${n}\\left(${txf(x)}\\mid ${txf(y)}\\right)`;

interface Stmt { kind: string; sentence: (name: string) => string; conds: Cond[]; wrong: Opt[]; word: string; num?: { label: string; value: number }; tex: string }
const lhsF = (name: string, o: number, x: number) => `${name}${sub(o)}(${fmt(x)})`;
const eqO = (name: string, o: number, x: number, y: number): string => `${lhsF(name, o, x)} = ${fmtQ(y)}`;
const wrongOpt = (text: string, message: string, why: string, next: string, short: string): Opt => ({ text, message, why, next, short, row: 1 });

function stmtOf(kind: string, rng: Rng, name: string, fixed?: [number, number]): Stmt {
  const x = fixed ? fixed[0] : pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const y = fixed ? fixed[1] : retry(() => { const v = randInt(rng, -8, 8); return v !== 0 && v !== x ? v : null; });
  const swap = (o: number) => wrongOpt(eqO(name, o, y, x), "Die erste Koordinate ist die Stelle x, die zweite der Funktionswert.", "Bei einem Punkt P(x | y) wird x in die Funktion eingesetzt, y ist der Funktionswert.", "Lies den Punkt noch einmal: Was ist x, was ist y?", "x und y nicht vertauschen.");
  if (kind === "punkt") {
    return { kind, sentence: (n) => `Der Graph von ${n} geht durch den Punkt ${ptTxt("P", x, y)}.`, conds: [cond(0, x, y)], word: "Punkt",
      tex: `${ptTexS("P", x, y)}\\;\\Rightarrow\\; ${name}(${txf(x)})=${txf(y)}`,
      wrong: [swap(0), wrongOpt(eqO(name, 1, x, y), `Ein Punkt auf dem Graphen betrifft ${name}, nicht ${name}′.`, `${name}′ beschreibt die Steigung. Ein Punkt sagt etwas über den Funktionswert.`, `Setze die Stelle in ${name} ein.`, `Punkt: ${name}, nicht ${name}′.`), wrongOpt(eqO(name, 1, x, 0), "Die Steigung ist hier nicht angegeben.", "Von der Steigung ist in der Aufgabe nicht die Rede.", "Welche Angabe steht im Text?", "Nur die genannten Angaben."), wrongOpt(eqO(name, 0, x, 0), "Der Funktionswert ist y, nicht 0.", `Die Nullstelle wäre ${name}(x) = 0. Hier ist ein Punkt mit anderem y-Wert gegeben.`, "Lies den y-Wert ab.", "Funktionswert aus dem Punkt.")] };
  }
  if (kind === "extrem") {
    const hoch = coin(rng);
    const word = hoch ? "Hochpunkt" : "Tiefpunkt";
    const L = hoch ? "H" : "T";
    return { kind, sentence: (n) => `Der Graph von ${n} hat den ${word} ${ptTxt(L, x, y)}.`, conds: [cond(0, x, y), cond(1, x, 0)], word,
      tex: `${ptTexS(L, x, y)}\\;\\Rightarrow\\; ${name}(${txf(x)})=${txf(y)},\\; ${name}'(${txf(x)})=0`,
      wrong: [swap(0), wrongOpt(eqO(name, 2, x, 0), `${name}″ = 0 gehört zum Wendepunkt.`, "Ein Extrempunkt hat die Steigung 0; die zweite Ableitung entscheidet erst über die Art.", "Welche Ableitung ist an einem Extrempunkt 0?", `Extrempunkt: ${name}′ = 0.`), wrongOpt(eqO(name, 1, x, y), "Die Steigung im Extrempunkt ist 0, nicht y.", "Der y-Wert gehört zum Funktionswert, nicht zur Steigung.", "Was ist die Steigung im höchsten oder tiefsten Punkt?", "Steigung 0 am Extrempunkt."), wrongOpt(eqO(name, 1, y, 0), "Die Stelle ist x, nicht y.", "Die Ableitung wird an der Stelle des Extrempunkts betrachtet.", "Welche Zahl ist die Stelle?", "Stelle x einsetzen.")] };
  }
  if (kind === "wende") {
    return { kind, sentence: (n) => `Der Graph von ${n} hat den Wendepunkt ${ptTxt("W", x, y)}.`, conds: [cond(0, x, y), cond(2, x, 0)], word: "Wendepunkt",
      tex: `${ptTexS("W", x, y)}\\;\\Rightarrow\\; ${name}(${txf(x)})=${txf(y)},\\; ${name}''(${txf(x)})=0`,
      wrong: [wrongOpt(eqO(name, 1, x, 0), `${name}′ = 0 gehört zu einem Extrempunkt.`, `Ein Wendepunkt ist eine Stelle, an der sich die Krümmung ändert: ${name}″ = 0.`, "Welche Ableitung ist in einem Wendepunkt 0?", `Wendepunkt: ${name}″ = 0.`), swap(0), wrongOpt(eqO(name, 2, x, y), `In einem Wendepunkt ist ${name}″ gleich 0.`, "Der y-Wert gehört zum Funktionswert, nicht zur zweiten Ableitung.", `Setze für ${name}″ den Wert 0.`, `${name}″ ist 0.`), wrongOpt(eqO(name, 2, y, 0), "Die Stelle ist x, nicht y.", "Die zweite Ableitung wird an der Stelle des Wendepunkts betrachtet.", "Welche Zahl ist die Stelle?", "Stelle x einsetzen.")] };
  }
  if (kind === "yachse") {
    return { kind, sentence: (n) => `Der Graph von ${n} schneidet die y-Achse bei ${fmt(y)}.`, conds: [cond(0, 0, y)], word: "y-Achsenabschnitt",
      tex: `\\text{y-Achsenabschnitt }${txf(y)}\\;\\Rightarrow\\; ${name}(0)=${txf(y)}`,
      wrong: [wrongOpt(eqO(name, 0, y, 0), "Auf der y-Achse ist x gleich 0.", "Der Schnittpunkt mit der y-Achse hat die x-Koordinate 0.", "Welche Stelle liegt auf der y-Achse?", "x = 0 auf der y-Achse."), wrongOpt(eqO(name, 1, 0, y), "Der y-Achsenabschnitt ist ein Funktionswert, keine Steigung.", `${name}′ beschreibt die Steigung, der Schnittpunkt ist ein Punkt des Graphen.`, `Setze x = 0 in ${name} ein.`, `${name}, nicht ${name}′.`), wrongOpt(eqO(name, 0, 0, 0), "Der Funktionswert bei 0 ist hier nicht 0.", `${name}(0) = 0 hieße: Der Graph geht durch den Ursprung.`, "Lies den Wert im Text ab.", "Funktionswert aus dem Text."), wrongOpt(eqO(name, 0, y, y), "Bei x = 0 nimmt der Graph den genannten Wert an.", "Die Stelle ist 0, der Wert ist der Funktionswert.", "Welche Stelle liegt auf der y-Achse?", "Stelle 0.")] };
  }
  if (kind === "nullst") {
    return { kind, sentence: (n) => `Der Graph von ${n} hat bei x = ${fmt(x)} eine Nullstelle.`, conds: [cond(0, x, 0)], word: "Nullstelle",
      tex: `\\text{Nullstelle bei }x=${txf(x)}\\;\\Rightarrow\\; ${name}(${txf(x)})=0`,
      wrong: [wrongOpt(eqO(name, 1, x, 0), `${name}′ = 0 gehört zu einem Extrempunkt.`, "Eine Nullstelle ist ein Punkt auf der x-Achse: Der Funktionswert ist 0.", `Setze ${name}(x) = 0.`, `Nullstelle: ${name}(x) = 0.`), wrongOpt(eqO(name, 0, 0, x), "Die Nullstelle ist die Stelle x, nicht der Funktionswert.", "Bei einer Nullstelle ist der Funktionswert 0.", "Wo steht die 0: bei x oder bei f(x)?", "Funktionswert 0."), wrongOpt(eqO(name, 2, x, 0), `${name}″ = 0 gehört zu einer Wendestelle.`, "Eine Nullstelle sagt nichts über die Krümmung.", `Setze ${name}(x) = 0.`, `Nullstelle: ${name}(x) = 0.`), wrongOpt(eqO(name, 0, x, x), "Bei einer Nullstelle ist der Funktionswert 0.", "x und f(x) sind verschieden.", `Setze ${name}(x) = 0.`, "Funktionswert 0.")] };
  }
  if (kind === "sattel") {
    return { kind, sentence: (n) => `Der Graph von ${n} hat den Sattelpunkt ${ptTxt("S", x, y)}.`, conds: [cond(0, x, y), cond(1, x, 0), cond(2, x, 0)], word: "Sattelpunkt",
      tex: `${ptTexS("S", x, y)}\\;\\Rightarrow\\; ${name}(${txf(x)})=${txf(y)},\\; ${name}'(${txf(x)})=0,\\; ${name}''(${txf(x)})=0`,
      wrong: [swap(0), wrongOpt(eqO(name, 2, x, y), `${name}″ ist im Sattelpunkt 0.`, "Der y-Wert gehört zum Funktionswert, nicht zur zweiten Ableitung.", `Setze für ${name}″ den Wert 0.`, `${name}″ = 0 im Sattelpunkt.`), wrongOpt(eqO(name, 1, x, y), "Die Steigung im Sattelpunkt ist 0.", "Der y-Wert gehört zum Funktionswert.", `Setze für ${name}′ den Wert 0.`, `${name}′ = 0 im Sattelpunkt.`), wrongOpt(eqO(name, 1, y, 0), "Die Stelle ist x, nicht y.", "Beide Ableitungen werden an der Stelle des Sattelpunkts betrachtet.", "Welche Zahl ist die Stelle?", "Stelle x einsetzen.")] };
  }
  if (kind === "normale") {
    const n = pick(rng, [2, -2, 0.5, -0.5, 4, -4, 5, -5]);
    const t = r6(-1 / n);
    return { kind, sentence: (nm) => `Die Normale im Punkt ${ptTxt("P", x, y)} des Graphen von ${nm} hat die Steigung ${fmt(n)}.`, conds: [cond(0, x, y), cond(1, x, t)], word: "Normale", num: { label: `${name}′(${fmt(x)}) = `, value: t },
      tex: `\\text{Tangente senkrecht zur Normalen: } ${name}'(${txf(x)})=-\\frac{1}{${txf(n)}}=${txf(t)}`,
      wrong: [wrongOpt(eqO(name, 1, x, n), "n ist die Steigung der Normalen, nicht der Tangente.", `${name}′ ist die Steigung der Tangente. Die Normale steht senkrecht auf ihr.`, "Berechne aus der Steigung der Normalen die der Tangente.", "Tangente, nicht Normale."), wrongOpt(eqO(name, 1, x, 1 / n), "Der Kehrwert allein reicht nicht: Das Vorzeichen wechselt auch.", "Für senkrechte Geraden gilt m₁ · m₂ = −1.", "Bilde den negativen Kehrwert.", "Negativer Kehrwert."), wrongOpt(eqO(name, 1, x, -n), "Senkrecht heißt: Kehrwert und anderes Vorzeichen, nicht nur anderes Vorzeichen.", "Für senkrechte Geraden gilt m₁ · m₂ = −1.", "Bilde den negativen Kehrwert.", "Negativer Kehrwert."), swap(0)] };
  }
  if (kind === "parallel") {
    const m = pick(rng, [-3, -2, -1, 1, 2, 3, 0.5, -0.5]);
    const t = pick(rng, [-4, -2, -1, 1, 2, 3, 5]);
    const line = `y = ${m === 1 ? "" : m === -1 ? "−" : fmt(m)}x ${t < 0 ? "−" : "+"} ${fmt(Math.abs(t))}`;
    return { kind, sentence: (nm) => `Die Tangente im Punkt ${ptTxt("P", x, y)} des Graphen von ${nm} ist parallel zur Geraden ${line}.`, conds: [cond(0, x, y), cond(1, x, m)], word: "parallel", num: { label: `${name}′(${fmt(x)}) = `, value: m },
      tex: `\\text{parallel zu }y=mx+t\\;\\Rightarrow\\; ${name}'(${txf(x)})=m=${txf(m)}`,
      wrong: [wrongOpt(eqO(name, 1, x, t), "Die Steigung steht vor dem x, nicht allein am Ende.", "Bei y = mx + t ist m die Steigung und t der y-Achsenabschnitt.", "Lies die Steigung der Geraden ab.", "Steigung vor dem x."), wrongOpt(eqO(name, 1, x, -1 / m), "Parallel heißt gleiche Steigung. Der negative Kehrwert gehört zu senkrecht.", "Parallele Geraden haben dieselbe Steigung.", "Übernimm die Steigung der Geraden.", "Parallel: gleiche Steigung."), wrongOpt(eqO(name, 0, x, m), `Die Steigung gehört zu ${name}′, nicht zu ${name}.`, `${name}′(x) ist die Steigung der Tangente.`, `Setze die Steigung bei ${name}′ ein.`, `${name}′, nicht ${name}.`), swap(0)] };
  }
  if (kind === "waagerecht") {
    return { kind, sentence: (nm) => `Die Tangente im Punkt ${ptTxt("P", x, y)} des Graphen von ${nm} verläuft waagerecht.`, conds: [cond(0, x, y), cond(1, x, 0)], word: "waagerecht",
      tex: `\\text{waagerechte Tangente}\\;\\Rightarrow\\; ${name}'(${txf(x)})=0`,
      wrong: [wrongOpt(eqO(name, 2, x, 0), `${name}″ = 0 gehört zu einer Wendestelle.`, "Waagerecht heißt Steigung 0: Das ist die erste Ableitung.", "Welche Ableitung ist die Steigung?", `Steigung = ${name}′.`), wrongOpt(eqO(name, 1, x, y), "Waagerecht heißt Steigung 0, nicht y.", "Der y-Wert ist der Funktionswert.", `Setze für ${name}′ den Wert 0.`, "Steigung 0."), swap(0), wrongOpt(eqO(name, 0, x, 0), "Der Punkt liegt bei dem genannten y-Wert, nicht auf der x-Achse.", `${name}(x) = 0 wäre eine Nullstelle.`, "Lies den Punkt noch einmal.", "Funktionswert aus dem Punkt.")] };
  }
  // wendetangente (Steigung im Wendepunkt)
  const m = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  return { kind: "wendetan", sentence: (nm) => `Der Graph von ${nm} hat im Wendepunkt ${ptTxt("W", x, y)} die Steigung ${fmt(m)}.`, conds: [cond(0, x, y), cond(2, x, 0), cond(1, x, m)], word: "Wendepunkt mit Steigung",
    tex: `${ptTexS("W", x, y)}\\;\\Rightarrow\\; ${name}(${txf(x)})=${txf(y)},\\; ${name}''(${txf(x)})=0,\\; ${name}'(${txf(x)})=${txf(m)}`,
    wrong: [wrongOpt(eqO(name, 2, x, m), `Die Steigung gehört zu ${name}′, nicht zu ${name}″.`, `In einem Wendepunkt ist ${name}″ = 0; die Steigung ist ${name}′.`, "Ordne jeder Angabe die richtige Ableitung zu.", `Steigung = ${name}′.`), wrongOpt(eqO(name, 1, x, 0), "Die Steigung im Wendepunkt ist hier nicht 0.", `${name}′ = 0 gehört zu einem Extrempunkt; die Steigung steht im Text.`, "Lies die Steigung im Text ab.", "Steigung aus dem Text."), wrongOpt(eqO(name, 0, x, m), "m ist die Steigung, nicht der Funktionswert.", "Der Funktionswert im Wendepunkt ist der y-Wert des Punktes.", "Ordne jeder Zahl ihre Bedeutung zu.", `Steigung = ${name}′.`), swap(0)] };
}

def("steckbrief-bedingung-uebersetzen", (level, rng) => {
  const name = fname(rng);
  const pickMs = (st: Stmt[], extraWrong: Opt[] = []) => {
    const correct: Opt[] = st.flatMap((s) => s.conds.map((c) => ({ text: condText(name, c) })));
    const wrongAll = [...st.flatMap((s) => s.wrong), ...extraWrong].filter((o) => !correct.some((c) => c.text === o.text));
    const take = Math.min(wrongAll.length, Math.max(3, 6 - correct.length));
    return pickMany(rng, correct, sample(rng, wrongAll, take));
  };
  const worked = (st: Stmt[]): ReturnType<typeof wl>[] => [
    wl("Angaben lesen", `Jede Angabe wird zu einer oder mehreren Gleichungen für ${name}, ${name}′ oder ${name}″.`, undefined, st.map((s) => s.sentence(name))),
    wl("Bedingungen", `Punkt: ${name}. Steigung und Extrempunkt: ${name}′. Wendepunkt: ${name}″.`, `\\begin{aligned}${st.map((s) => s.tex.replace("\\;\\Rightarrow\\;", "&\\Rightarrow")).join("\\\\")}\\end{aligned}`),
  ];
  if (level === 1) {
    const kind = pick(rng, ["extrem", "extrem", "wende", "punkt", "yachse", "nullst"]);
    const st = stmtOf(kind, rng, name);
    const n = st.conds.length;
    const s1 = step("Wähle die Gleichungen, die zur Angabe gehören.", [text(st.sentence(name)), pickMs([st])], `Beginne mit (${fmt(st.conds[0].x)} | ${fmt(st.conds[0].y)}): Welche Ableitung gehört zu einem Punkt, welche zu einer Steigung?`, st.conds.map((c) => condText(name, c)).join("; "), worked([st]));
    const s2 = step("Wie viele Gleichungen ergibt die Angabe?", [text(st.sentence(name)), text("Anzahl: ", nn(n, [mis(n === 1 ? 2 : 1, n === 1 ? "Eine Angabe über einen Punkt allein liefert nur eine Gleichung." : "Der Punkt allein liefert nur eine Gleichung; die Art des Punktes liefert eine zweite.", "Zähle jede Aussage der Angabe einzeln: Punkt, Steigung, Krümmung.", "Schreibe die Gleichungen aus Schritt 1 untereinander und zähle.", 0, "Alle Gleichungen zählen.")], { decimal: false }))],
      `Schreibe die Gleichungen zu (${fmt(st.conds[0].x)} | ${fmt(st.conds[0].y)}) aus Schritt 1 untereinander und zähle sie.`, `${n} Gleichung${n === 1 ? "" : "en"}`, [wl("Zählen", "Jede Gleichung aus Schritt 1 zählt einmal.", undefined, st.conds.map((c) => condText(name, c))), wl("Ergebnis", `Die Angabe liefert ${n} Gleichung${n === 1 ? "" : "en"}.`)]);
    return { context: "bedingung " + st.kind, steps: [s1, s2] };
  }
  if (level === 2) {
    const ans = pick(rng, [{ deg: 3, sym: "punkt", exps: [3, 1] }, { deg: 4, sym: "achse", exps: [4, 2, 0] }, { deg: 2, sym: "keine", exps: [2, 1, 0] }, { deg: 3, sym: "keine", exps: [3, 2, 1, 0] }, { deg: 3, sym: "punkt", exps: [3, 1] }, { deg: 4, sym: "achse", exps: [4, 2, 0] }] as const);
    const k = ans.exps.length;
    const case3 = pick(rng, [0, 1, 2]); // 0 = genau, 1 = zu wenig, 2 = zu viele
    const target = case3 === 1 ? k - 1 - (k > 3 && coin(rng, 0.3) ? 1 : 0) : k;
    const menu = ans.sym === "punkt" ? ["extrem", "punkt", "nullst"] : ans.sym === "keine" && ans.deg === 3 ? ["extrem", "wende", "punkt", "yachse", "nullst"] : ["extrem", "punkt", "yachse", "nullst"];
    const anS = mkAnsatz([...ans.exps]);
    const comp = retry(() => {
      const list: Stmt[] = [];
      let total = 0;
      for (let i = 0; i < 4 && total < target; i++) {
        const st = stmtOf(pick(rng, menu), rng, name);
        list.push(st); total += st.conds.length;
      }
      const absx = list.map((s2) => Math.abs(s2.conds[0].x));
      if (!(total === target && list.length >= 1 && new Set(absx).size === absx.length && list.every((s2) => s2.conds[0].x !== 0 || ans.sym !== "punkt"))) return null;
      if (case3 === 1) return list;
      // lösbar und die genannte Art muss zur berechneten Funktion passen
      const sol = solveConds(anS, list.flatMap((s2) => s2.conds));
      if (!sol || sol[0] === 0) return null;
      const f = polyOf(anS, sol);
      if (!list.every((s2) => (s2.kind !== "extrem" ? true : artOf(f, s2.conds[0].x) === s2.word))) return null;
      if (case3 === 0) return list;
      // überbestimmt, aber verträglich: ein weiterer Punkt der berechneten Funktion
      const x1 = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
      const y1 = valueOf(f, 0, x1);
      if (absx.includes(Math.abs(x1)) || !isTerminating(y1, 1) || Math.abs(y1) > 20 || y1 === x1) return null;
      return [...list, stmtOf("punkt", rng, name, [x1, y1])];
    });
    const symTxt = ans.sym === "punkt" ? ", ihr Graph ist punktsymmetrisch zum Ursprung" : ans.sym === "achse" ? ", ihr Graph ist achsensymmetrisch zur y-Achse" : "";
    const intro = `${name} ist eine ganzrationale Funktion vom Grad ${ans.deg}${symTxt}. ${comp.map((s, i) => (i ? s.sentence(name).replace(`Der Graph von ${name} `, "Er ") : s.sentence(name))).join(" ")}`;
    const an = mkAnsatz([...ans.exps]);
    const total = comp.reduce((acc, s) => acc + s.conds.length, 0);
    const s1 = step("Wähle die Gleichungen, die die Angaben liefern.", [text(intro), pickMs(comp)], `Beginne mit der Angabe (${fmt(comp[0].conds[0].x)} | ${fmt(comp[0].conds[0].y)}): Welche Gleichung liefert sie?`, comp.flatMap((s) => s.conds.map((c) => condText(name, c))).join("; "), worked(comp));
    const s2 = step("Wie viele Koeffizienten hat der Ansatz?", [text(intro), text("Anzahl: ", nn(k, [mis(ans.deg + 1, ans.sym === "keine" ? "Der Ansatz hat Summanden für alle Hochzahlen von 0 bis zum Grad." : ans.sym === "punkt" ? "Bei Punktsymmetrie kommen nur ungerade Hochzahlen vor." : "Bei Achsensymmetrie kommen nur gerade Hochzahlen vor.", ans.sym === "keine" ? "Zähle die Hochzahlen von 0 bis zum Grad (einschließlich 0)." : "Die Symmetrie spart Summanden: Nur eine Sorte Hochzahlen bleibt.", "Schreibe den Ansatz mit allen passenden Hochzahlen auf und zähle die Summanden.", 0, "Nur passende Hochzahlen zählen.")], { decimal: false }))],
      ans.sym === "keine" ? `Der Grad ist ${ans.deg}. Welche Hochzahlen von 0 bis ${ans.deg} gehören zum Ansatz?` : `Der Grad ist ${ans.deg}, der Graph ist ${ans.sym === "punkt" ? "punktsymmetrisch" : "achsensymmetrisch"}. Welche Hochzahlen bleiben?`, `${k} Koeffizienten`,
      [wl("Ansatz", ans.sym === "keine" ? "Alle Hochzahlen von 0 bis zum Grad." : "Nur die Hochzahlen, die zur Symmetrie passen.", `${name}(x)=${ansatzTexOf(an)}`), wl("Zählen", `Der Ansatz hat ${k} Koeffizienten.`)]);
    const opt = ["Die Angaben reichen genau aus.", "Die Angaben reichen nicht aus.", "Es gibt mehr Angaben als nötig."];
    const right = case3 === 0 ? 0 : case3 === 1 ? 1 : 2;
    const msgs: Record<number, string> = { 0: "Vergleiche die Zahl der Gleichungen mit der Zahl der Koeffizienten.", 1: "Mit zu wenigen Gleichungen bleiben Koeffizienten frei.", 2: "Mehr Gleichungen als Koeffizienten: Die Angaben müssen sich nicht widersprechen, sind aber überflüssig." };
    const s3 = step("Reichen die Angaben?", [text(`Gleichungen: ${total}, Koeffizienten: ${k}.`), pickFixed(opt.map((t, i) => (i === right ? { text: t } : { text: t, message: msgs[i], why: "Eine eindeutige Lösung braucht genau so viele passende Gleichungen wie Koeffizienten.", next: "Vergleiche die beiden Zahlen.", row: 1, short: "Gleichungen und Koeffizienten vergleichen." })), right)],
      `Vergleiche die ${total} Gleichungen mit den ${k} Koeffizienten.`, opt[right],
      [wl("Vergleich", `${total} Gleichung${total === 1 ? "" : "en"} und ${k} Koeffizienten.`), wl("Ergebnis", opt[right])]);
    return { context: `bedingung zahl ${ans.sym} ${ans.deg} fall ${case3}`, steps: [s1, s2, s3] };
  }
  const kind = pick(rng, ["sattel", "normale", "parallel", "waagerecht", "wendetan", "normale", "parallel"]);
  const st = stmtOf(kind, rng, name);
  const s1 = step("Wähle die Gleichungen, die zur Angabe gehören.", [text(st.sentence(name)), pickMs([st])],
    kind === "normale" ? `Die Normale im Punkt (${fmt(st.conds[0].x)} | ${fmt(st.conds[0].y)}) steht senkrecht auf der Tangente. Welche Steigung hat die Tangente?` : kind === "parallel" ? `Die Tangente im Punkt (${fmt(st.conds[0].x)} | ${fmt(st.conds[0].y)}) ist parallel zur angegebenen Geraden. Was haben parallele Geraden gemeinsam?` : `Beginne mit (${fmt(st.conds[0].x)} | ${fmt(st.conds[0].y)}): Welche Gleichung liefert dieser Punkt?`, st.conds.map((c) => condText(name, c)).join("; "), worked([st]));
  let s2: Step;
  if (st.num) {
    const v = st.num.value;
    s2 = step(kind === "normale" ? "Berechne die Steigung der Tangente." : "Gib die Steigung der Tangente an.", [text(st.sentence(name)), text(st.num.label, nn(v, kind === "normale" ? [mis(r6(-1 / v), "Das ist die Steigung der Normalen, nicht der Tangente.", "Normale und Tangente stehen senkrecht aufeinander: m₁ · m₂ = −1.", "Bilde den negativen Kehrwert der Normalensteigung.", 1, "Tangente, nicht Normale."), mis(r6(1 / v), "Der Kehrwert allein reicht nicht: Das Vorzeichen wechselt auch.", "Für senkrechte Geraden gilt m₁ · m₂ = −1.", "Bilde den negativen Kehrwert.", 1, "Negativer Kehrwert.")] : [mis(r6(-1 / v), "Parallel heißt gleiche Steigung; der negative Kehrwert gehört zu senkrecht.", "Parallele Geraden haben dieselbe Steigung.", "Übernimm die Steigung der Geraden.", 1, "Parallel: gleiche Steigung.")], { decimal: true }))],
      kind === "normale" ? `Senkrechte Geraden: Das Produkt der Steigungen ist −1. Die Normale hat die Steigung ${fmt(-1 / v)}.` : `Die Gerade hat die Steigung ${fmt(v)}. Was heißt parallel für die Tangentensteigung?`, `${name}′(${fmt(st.conds[0].x)}) = ${fmt(v)}`,
      [wl("Regel", kind === "normale" ? "Senkrechte Geraden: m₁ · m₂ = −1." : "Parallele Geraden: gleiche Steigung.", kind === "normale" ? "m_1\\cdot m_2=-1" : "m_1=m_2"), wl("Ergebnis", `Die Tangente hat die Steigung ${fmt(v)}.`)]);
  } else {
    const n = st.conds.length;
    s2 = step("Wie viele Gleichungen ergibt die Angabe?", [text(st.sentence(name)), text("Anzahl: ", nn(n, [mis(n === 3 ? 2 : 3, "Zähle jede Aussage der Angabe einzeln: Punkt, Steigung, Krümmung.", `Jede Aussage über ${name}, ${name}′ oder ${name}″ ist eine eigene Gleichung.`, "Schreibe die Gleichungen aus Schritt 1 untereinander und zähle.", 0, "Alle Gleichungen zählen.")], { decimal: false }))],
      `Zähle die Gleichungen aus Schritt 1 zu (${fmt(st.conds[0].x)} | ${fmt(st.conds[0].y)}).`, `${n} Gleichungen`, [wl("Zählen", "Jede Gleichung aus Schritt 1 zählt einmal.", undefined, st.conds.map((c) => condText(name, c))), wl("Ergebnis", `Die Angabe liefert ${n} Gleichungen.`)]);
  }
  return { context: "bedingung " + st.kind, steps: [s1, s2] };
});

// ===========================================================================
// steckbrief-gleichung-aufstellen

def("steckbrief-gleichung-aufstellen", (level, rng) => {
  const name = fname(rng);
  const x = level === 3 ? pick(rng, [-3, -2, -1, -0.5, 0.5, 1, 2, 3]) : pick(rng, [-3, -2, -1, 1, 2, 3]);
  const anExps = level === 1 ? pick(rng, [[3, 2, 1, 0], [3, 2, 1, 0], [2, 1, 0], [3, 1]]) : level === 2 ? pick(rng, [[3, 2, 1, 0], [3, 2, 1, 0], [3, 1], [2, 1, 0], [4, 2, 0]]) : pick(rng, [[3, 2, 1, 0], [4, 2, 0], [4, 3, 2], [3, 2, 1, 0]]);
  const an = mkAnsatz(anExps);
  const o = (level - 1) as 0 | 1 | 2;
  const y = level === 1 ? retry(() => { const v = randInt(rng, -9, 9); return v !== x ? v : null; }) : level === 2 ? pick(rng, [0, 0, -4, -3, -2, -1, 1, 2, 3, 4, 5]) : pick(rng, [0, 0, 0, -6, -3, 2, 4, 6]);
  const c = cond(o, x, y);
  const stmt = level === 1
    ? (y === 0 ? `Der Graph von ${name} hat bei x = ${fmt(x)} eine Nullstelle.` : `Der Graph von ${name} geht durch den Punkt P(${fmt(x)} | ${fmt(y)}).`)
    : level === 2 ? (y === 0 ? pick(rng, [`Der Graph von ${name} hat bei x = ${fmt(x)} eine waagerechte Tangente.`, `Der Graph von ${name} hat bei x = ${fmt(x)} eine Extremstelle.`]) : `Der Graph von ${name} hat an der Stelle x = ${fmt(x)} die Steigung ${fmt(y)}.`)
      : (y === 0 ? `Der Graph von ${name} hat bei x = ${fmt(x)} eine Wendestelle.` : `Die zweite Ableitung von ${name} hat an der Stelle x = ${fmt(x)} den Wert ${fmt(y)}.`);
  const keys = [an.L[0], an.L[1], an.L[2] ?? "c", "x"];
  const eTop = Math.max(...an.exps.map((e) => e - o));
  const xPow = x < 0 ? `(${fmt(x)})` : fmt(x);
  const firstLetter = an.L[0];
  const fTop = ffac(an.exps[0], o);
  const powVal = r6(x ** eTop);
  const coefVal = r6(fTop * powVal);
  const firstTerm = `${fTop === 1 ? "" : fTop}${firstLetter} · ${eTop === 1 ? xPow : `${xPow}${supOf(eTop)}`}`;
  const firstVal = coefVal === 1 ? firstLetter : coefVal === -1 ? `−${firstLetter}` : `${fmt(coefVal)}${firstLetter}`;
  const eqRetry = eTop === 1
    ? `Rechne zuerst ${xPow}¹ = ${xPow}. Damit wird aus ${firstTerm} der Summand ${firstVal}.`
    : `Rechne zuerst ${xPow}${supOf(eTop)} = ${fmt(powVal)}. Damit wird aus ${firstTerm} der Summand ${firstVal}.`;
  const eqStep = (): Step => ({
    ...step("Stelle die Gleichung für die Koeffizienten auf.", [ansatzMath(name, an), ...(level > 1 ? [derMath(name, an, o)] : []), text(stmt), text("Gleichung: ", eqGap(eqAnswer(an, c), eqMistakes(an, c, name, level > 1 ? 2 : 1)))],
      level === 1 ? `Setze x = ${fmt(x)} in ${name}(x) ein. Was ergibt ${xPow}${supOf(eTop)}?` : `Setze x = ${fmt(x)} in ${name}${sub(o)}(x) ein. Was ergibt ${xPow}${supOf(eTop)}?`, eqText(an, c),
      [ansatzWorked(name, an, o), condWorked(name, an, c, "Bedingung einsetzen", "x", false)]),
    hintRetry: eqRetry,
  });
  if (level === 1) return { context: `gleichung o0 ${an.exps.length}`, steps: [eqStep()] };
  const dTop = an.exps[0];
  const dPow = dTop - 1;
  const derRetry = o === 2
    ? `Die ${dTop} rückt beim ersten Ableiten als Faktor nach vorn, die Hochzahl wird ${dPow}. Danach leitest du den neuen Summanden noch einmal ab.`
    : `Nimm beim Ableiten die Hochzahl ${dTop} als Faktor vor ${firstLetter} und senke die Hochzahl auf ${dPow}.`;
  const s1: Step = {
    ...step(`Bilde die Ableitung ${name}${sub(o)}.`, [ansatzMath(name, an), text(stmt), text(`${name}${sub(o)}(x) = `, tg(derInput(an, o), keys, { mistakes: derMistakes(an, o) }))],
      `Beim Ableiten bleibt die Stelle x = ${fmt(x)} noch außen vor. ${o === 1 ? `Was wird aus ${an.L[0]}x${supOf(an.exps[0])}?` : `Welche Hochzahl hat ${an.L[0]}x${supOf(an.exps[0])} nach dem ersten Ableiten?`}`, `${name}${sub(o)}(x) = ${derText(an, o)}`,
      [wl("Regel", "Hochzahl nach vorn, dann um 1 senken.", rule()), ansatzWorked(name, an, o, "Ableiten")]),
    hintRetry: derRetry,
  };
  const s2 = eqStep();
  s2.content = [derMath(name, an, o), text(stmt), text("Gleichung: ", eqGap(eqAnswer(an, c), eqMistakes(an, c, name, 1)))];
  s2.worked = [wl("Ableitung", `Die Ableitung steht oben: x einsetzen.`, `${name}${prime(o)}(x)=${derTex(an, o)}`), condWorked(name, an, c, "Bedingung einsetzen", "x", false)];
  return { context: `gleichung o${o} ${an.exps.join("")}`, steps: [s1, s2] };
});

// ===========================================================================
// steckbrief-extrempunkt

/** Stufe-1-Familien mit zwei oder drei Unbekannten (Extrempunkt/Scheitel); liefert den Steckbrief samt Anzahl Gleichungen */
export function extremL1(rng: Rng, name: string, fam: "kubik" | "parabel0" | "biquad" | "parabel" = pick(rng, ["kubik", "kubik", "parabel0", "parabel0", "biquad", "parabel"] as const)): Steck & { fam: string; art: string } {
  let an: Ansatz, f: Poly, x0: number, art: string, intro: string;
  const labelsPoint = (L: string, x: number, y: number) => [`${ptT(L, x, y)} liegt auf dem Graphen`, `${L} hat die Steigung 0`];
  if (fam === "kubik") {
    const r = retry(() => { const a = pick(rng, [1, -1, 2, -2, 3, -3]); const x = pick(rng, [1, 2, -1, -2]); const y = -2 * a * x ** 3; return Math.abs(y) <= 20 ? { a, x } : null; });
    an = mkAnsatz([3, 1]); f = polyOf(an, [r.a, -3 * r.a * r.x * r.x]); x0 = r.x;
    art = artOf(f, x0)!;
    intro = `Der Graph einer ganzrationalen Funktion 3. Grades ist punktsymmetrisch zum Ursprung und hat den ${art} ${ptT(art === "Hochpunkt" ? "H" : "T", x0, valueOf(f, 0, x0))}.`;
  } else if (fam === "parabel0") {
    const r = retry(() => { const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5, 3, -3]); const x = pick(rng, [1, 2, 3, 4, -1, -2, -3]); const y = -a * x * x; return Math.abs(y) <= 18 && isInt(2 * a * x) ? { a, x } : null; });
    an = mkAnsatz([2, 1]); f = polyOf(an, [r.a, -2 * r.a * r.x]); x0 = r.x;
    art = r.a < 0 ? "Hochpunkt" : "Tiefpunkt";
    intro = `Die Parabel geht durch den Ursprung und hat den Scheitelpunkt ${ptT("S", x0, valueOf(f, 0, x0))}.`;
  } else if (fam === "biquad") {
    const r = retry(() => { const a = pick(rng, [1, -1, 2, -2]); const x = pick(rng, [1, 1, 1, 2]); return Math.abs(a * x ** 4) <= 20 ? { a, x } : null; });
    an = mkAnsatz([4, 2]); f = polyOf(an, [r.a, -2 * r.a * r.x * r.x]); x0 = r.x;
    art = artOf(f, x0)!;
    intro = `Der Graph einer ganzrationalen Funktion 4. Grades ist achsensymmetrisch zur y-Achse, geht durch den Ursprung und hat den ${art} ${ptT(art === "Hochpunkt" ? "H" : "T", x0, valueOf(f, 0, x0))}.`;
  } else {
    const r = retry(() => { const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5]); const x = pick(rng, [1, 2, 3, -1, -2, -3]); const y = randInt(rng, -6, 6); const p = polyOfPar(a, x, y); return coefOk(p, 12, true) && Math.abs(valueOf(p, 0, 0)) <= 12 && valueOf(p, 0, 0) !== y ? { a, x, y } : null; });
    an = mkAnsatz([2, 1, 0]); f = polyOfPar(r.a, r.x, r.y); x0 = r.x;
    art = r.a < 0 ? "Hochpunkt" : "Tiefpunkt";
    intro = `Die Parabel hat den Scheitelpunkt ${ptT("S", x0, r.y)} und schneidet die y-Achse bei ${fmt(f[0])}.`;
  }
  const y0 = valueOf(f, 0, x0);
  const L = fam === "parabel0" || fam === "parabel" ? "S" : art === "Hochpunkt" ? "H" : "T";
  const conds = [cond(0, x0, y0), cond(1, x0, 0), ...(fam === "parabel" ? [cond(0, 0, f[0])] : [])];
  const labels = [...labelsPoint(L, x0, y0), ...(fam === "parabel" ? [`y-Achsenabschnitt ${fmt(f[0])}`] : [])];
  return { name, an, f, conds, sentence: intro, labels, hints: [HINT0, HINT1X, HINT0], fam, art };
}
function polyOfPar(a: number, x0: number, y0: number): Poly { return [r6(a * x0 * x0 + y0), r6(-2 * a * x0), a]; }

/** Kubik mit Extrempunkt, y-Achsenabschnitt und einem weiteren Punkt (vier Bedingungen); halves = Koeffizienten dürfen Halbe sein */
export function kubikExtrem(rng: Rng, name: string, halves: boolean, claim?: "Hochpunkt" | "Tiefpunkt" | "echt"): Steck & { art: "Hochpunkt" | "Tiefpunkt"; r1: number } {
  return retry(() => {
    const a = pick(rng, halves ? [1, -1, 2, -2, 0.5, -0.5] : [1, -1, 2, -2]);
    const r1 = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const r2 = retry(() => { const v = randInt(rng, -3, 3); return v !== r1 ? v : null; });
    const d = halves ? retry(() => { const v = randInt(rng, -6, 8); return v !== 0 ? v : null; }) : randInt(rng, -4, 4);
    const f = cubicOf(a, r1, r2, d);
    if (!coefOk(f, 12, halves)) return null;
    const ye = valueOf(f, 0, r1);
    if (Math.abs(ye) > 22) return null;
    const x1 = retry(() => { const v = randInt(rng, -3, 4); return v !== 0 && v !== r1 ? v : null; });
    const y1 = valueOf(f, 0, x1);
    if (Math.abs(y1) > 24 || (halves && !isInt(y1) && !half(y1))) return null;
    const art = artOf(f, r1);
    if (!art) return null;
    const an = mkAnsatz([3, 2, 1, 0]);
    const word = claim === undefined || claim === "echt" ? art : claim;
    const L = word === "Hochpunkt" ? "H" : "T";
    const conds = [cond(0, 0, d), cond(0, r1, ye), cond(1, r1, 0), cond(0, x1, y1)];
    const sentence = `Der Graph einer ganzrationalen Funktion 3. Grades hat den ${word} ${ptT(L, r1, ye)}, schneidet die y-Achse bei ${fmt(d)} und geht durch ${ptT("P", x1, y1)}.`;
    const labels = [`y-Achsenabschnitt ${fmt(d)}`, `${ptT(L, r1, ye)} liegt auf dem Graphen`, `${L} hat die Steigung 0`, `${ptT("P", x1, y1)} liegt auf dem Graphen`];
    return { name, an, f, conds, sentence, labels, hints: [HINT0, HINT0, HINT1X, HINT0], tr: halves, art, r1 };
  });
}

def("steckbrief-extrempunkt", (level, rng) => {
  const name = fname(rng);
  if (level === 1) {
    const S = extremL1(rng, name, "kubik");
    return { context: "extrem " + S.fam, intro: [text(S.sentence)], steps: solveSteps(S, S.conds.length === 3 ? [[0], [1, 2]] : [[0], [1]]) };
  }
  // Stufe 2 und 3: Kubik allgemein
  const S = kubikExtrem(rng, name, level === 3);
  if (level === 2) {
    // Schritt 1: d aus dem y-Achsenabschnitt, dann drei Gleichungen
    const d = S.f[0];
    const sd = step("Bestimme d.", [{ t: "math", tex: `${S.name}(x)=ax^{3}+bx^{2}+cx+d` }, text("Der Graph schneidet die y-Achse bei " + fmt(d) + ". Es gilt d = ", nn(d, [mis(-d, "Der y-Achsenabschnitt ist der Funktionswert bei x = 0.", "Bei x = 0 bleibt im Ansatz nur d übrig.", "Setze x = 0 in den Ansatz ein.", 0, "f(0) = d.")].filter((m) => m.value !== d)))],
      `${S.name}(x) hat den Grad ${Math.max(...S.an.exps)}. Was bleibt bei x = 0 übrig?`, `d = ${fmt(d)}`, [wl("Einsetzen", "Bei x = 0 fallen alle Summanden mit x weg.", `${S.name}(0)=a\\cdot 0^{3}+b\\cdot 0^{2}+c\\cdot 0+d=d`), wl("Ergebnis", `Der y-Achsenabschnitt ist ${fmt(d)}: d = ${fmt(d)}.`, `d=${txf(d)}`)]);
    const rest = solveSteps(S, [[1, 2, 3]]);
    return { context: "extrem kubik 2", intro: [text(S.sentence)], steps: [sd, ...rest] };
  }
  return { context: "extrem kubik 3", intro: [text(S.sentence)], steps: solveSteps(S, [[0, 1, 2, 3]]) };
});

// ===========================================================================
// steckbrief-wendepunkt

def("steckbrief-wendepunkt", (level, rng) => {
  const name = fname(rng);
  if (level === 1) {
    const r = retry(() => {
      const a = pick(rng, [1, -1, 2, -2, 3, -3]); const m = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); const x1 = pick(rng, [1, 2, -1, -2]);
      const y1 = a * x1 ** 3 + m * x1;
      return Math.abs(y1) <= 22 && y1 !== 0 ? { a, m, x1, y1 } : null;
    });
    const an = mkAnsatz([3, 1]);
    const f = polyOf(an, [r.a, r.m]);
    const sentence = `Der Graph einer ganzrationalen Funktion 3. Grades ist punktsymmetrisch zum Ursprung. Die Wendetangente im Ursprung hat die Steigung ${fmt(r.m)}, und der Graph geht durch ${ptT("P", r.x1, r.y1)}.`;
    const S: Steck = { name, an, f, conds: [cond(1, 0, r.m), cond(0, r.x1, r.y1)], sentence, labels: [`Steigung ${fmt(r.m)} im Ursprung`, `${ptT("P", r.x1, r.y1)} liegt auf dem Graphen`], hints: [HINT1M, HINT0] };
    return { context: "wende kubik 1", intro: [text(sentence)], steps: solveSteps(S, [[0], [1]]) };
  }
  if (level === 2) {
    const r = retry(() => {
      const a = pick(rng, [1, -1, 2, -2, 3, -3]); const xe = pick(rng, [1, -1, 2, -2]); const d = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
      const c = -3 * a * xe * xe; const f = [d, c, 0, a].map(r6);
      const ye = valueOf(f, 0, xe);
      return Math.abs(c) <= 12 && Math.abs(ye) <= 22 && ye !== d ? { a, xe, d, f, ye } : null;
    });
    const an = mkAnsatz([3, 2, 1, 0]);
    const art = artOf(r.f, r.xe)!;
    const L = art === "Hochpunkt" ? "H" : "T";
    const sentence = `Der Graph einer ganzrationalen Funktion 3. Grades hat den Wendepunkt ${ptT("W", 0, r.d)} und den ${art} ${ptT(L, r.xe, r.ye)}.`;
    const S: Steck = { name, an, f: r.f, sentence,
      conds: [cond(0, 0, r.d), cond(2, 0, 0), cond(0, r.xe, r.ye), cond(1, r.xe, 0)],
      labels: [`${ptT("W", 0, r.d)} liegt auf dem Graphen`, "W ist Wendepunkt", `${ptT(L, r.xe, r.ye)} liegt auf dem Graphen`, `${L} hat die Steigung 0`],
      hints: [HINT0, HINT2, HINT0, HINT1X] };
    return { context: "wende kubik 2", intro: [text(sentence)], steps: solveSteps(S, [[0], [1], [2, 3]]) };
  }
  const S = retry(() => {
    const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5]); const w = pick(rng, [1, -1, 2, -2]); const xe = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
    if (xe === w || xe === 0) return null;
    const r2 = 2 * w - xe;
    const d = pick(rng, [-8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8, 9, 11]);
    const f = cubicOf(a, xe, r2, d);
    if (!coefOk(f, 14, true) || f[2] !== r6(-3 * a * w)) return null;
    const yw = valueOf(f, 0, w);
    if (Math.abs(yw) > 25 || !(isInt(yw) || half(yw))) return null;
    const an = mkAnsatz([3, 2, 1, 0]);
    const sentence = `Der Graph einer ganzrationalen Funktion 3. Grades hat den Wendepunkt ${ptT("W", w, yw)}, eine Extremstelle bei x = ${fmt(xe)} und schneidet die y-Achse bei ${fmt(d)}.`;
    const st: Steck = { name, an, f, sentence,
      conds: [cond(0, w, yw), cond(2, w, 0), cond(1, xe, 0), cond(0, 0, d)],
      labels: [`${ptT("W", w, yw)} liegt auf dem Graphen`, "W ist Wendepunkt", `Extremstelle bei x = ${fmt(xe)}`, `y-Achsenabschnitt ${fmt(d)}`],
      hints: [HINT0, HINT2, HINT1X, HINT0], tr: true };
    return st;
  });
  return { context: "wende kubik 3", intro: [text(S.sentence)], steps: solveSteps(S, [[0, 1, 2, 3]], { coefHint: "Von den 4 Gleichungen enthält Zeile II nur a und b. Löse sie nach b auf." }) };
});

// ===========================================================================
// steckbrief-probe-art

const ARTEN: Opt[] = [{ text: "Hochpunkt" }, { text: "Tiefpunkt" }, { text: "Sattelpunkt" }];
function artChoice(name: string, answer: number, why: string[], opt: { why?: string; next?: string; short?: string; row?: number } = {}): Content {
  const detail = { why: opt.why ?? `Das Vorzeichen von ${name}″ an der Stelle entscheidet über die Krümmung und damit über die Art.`, next: opt.next ?? "Prüfe das Vorzeichen des Wertes aus dem vorigen Schritt.", short: opt.short ?? `Vorzeichen von ${name}″ beachten.`, row: opt.row ?? 1 };
  return pickFixed(ARTEN.map((o, i) => (i === answer ? o : { ...o, message: why[i], ...detail, ...(i === 2 && !opt.why ? { why: `Ein Sattelpunkt hat ${name}″ = 0; hier ist ${name}″ nicht 0.` } : {}) })), answer);
}
const artIdx = (art: string) => ARTEN.findIndex((o) => o.text === art);

/** f aus der Familie Kubik (Extremstelle r1) oder Biquadrat (Extremstellen 0, ±m) */
function artFunction(rng: Rng, kind: "kubik" | "biquad"): { f: Poly; x0: number } {
  if (kind === "kubik") {
    return retry(() => {
      const a = pick(rng, [1, -1, 2, -2]); const r1 = pick(rng, [-3, -2, -1, 1, 2, 3]); const r2 = retry(() => { const v = randInt(rng, -3, 3); return v !== r1 ? v : null; });
      const f = cubicOf(a, r1, r2, randInt(rng, -4, 5));
      return coefOk(f, 12, false) && Math.abs(valueOf(f, 0, r1)) <= 25 ? { f, x0: r1 } : null;
    });
  }
  const m = pick(rng, [1, 1, 2]); const a = pick(rng, [1, -1, 2, -2]); const c = randInt(rng, -3, 3);
  const f = trim([c, 0, -2 * a * m * m, 0, a]);
  return { f, x0: pick(rng, [-m, 0, m]) };
}

def("steckbrief-probe-art", (level, rng) => {
  const name = fname(rng);
  const f2 = (f: Poly) => derive(f, 2);
  const secondStep = (f: Poly, x0: number): Step => {
    const v = valueOf(f, 2, x0);
    return step(`Berechne ${name}″(${fmt(x0)}).`, [{ t: "math", tex: `${name}''(x)=${polyT(f2(f))}` }, text(`${name}″(${fmt(x0)}) = `, nn(v, [mis(valueOf(f, 1, x0), `Setze in ${name}″ ein, nicht in ${name}′.`, "Die zweite Ableitung ist der Term oben.", `Setze ${fmt(x0)} in ${name}″(x) ein.`, 0, `In ${name}″ einsetzen.`), mis(-v, "Prüfe das Vorzeichen beim Einsetzen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern: Setze die Stelle in Klammern ein.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== v && m.value !== 0)))],
      `Setze ${fmt(x0)} in ${name}″(x) ein.`, `${name}″(${fmt(x0)}) = ${fmt(v)}`,
      [wl("Einsetzen", `Setze x = ${fmt(x0)} in die zweite Ableitung ein.`, `${name}''(${txf(x0)})=${polyT(f2(f)).replace(/x/g, `\\left(${txf(x0)}\\right)`)}`), wl("Ergebnis", `${name}″(${fmt(x0)}) = ${fmt(v)}`, `${name}''(${txf(x0)})=${txf(v)}`)]);
  };
  const tfStep = (o: number, f: Poly, label: string): Step => {
    const g = derive(f, o);
    const ms: NonNullable<TermGap["mistakes"]> = [];
    if (o === 2) ms.push({ term: polyAnswer(derive(f, 1)), message: "Das ist erst die erste Ableitung: Leite noch einmal ab.", why: "Für die Art des Extrempunkts braucht man die zweite Ableitung.", next: "Leite das Ergebnis noch einmal ab.", row: 1, short: "Zweimal ableiten." });
    if (o === 1) ms.push({ term: polyAnswer(f), message: "Das ist die Funktion selbst: Leite sie ab.", why: `${name}′ erhält man durch Ableiten: Hochzahl nach vorn, um 1 senken.`, next: "Leite jeden Summanden einzeln ab.", row: 1, short: "Ableiten." });
    const deg = f.length - 1;
    const base = step(`Bilde die Ableitung ${name}${sub(o)}.`, [{ t: "math", tex: `${name}(x)=${polyT(f)}` }, text(`${name}${sub(o)}(x) = `, tfPoly(g, { mistakes: ms }))],
      o === 1 ? `${name}(x) hat den Grad ${deg}. Leite jeden Summanden einzeln ab: Was wird aus der Hochzahl ${deg}?` : `${name}(x) hat den Grad ${deg}. Leite zweimal ab: Was wird aus der Hochzahl ${deg}?`, `${name}${sub(o)}(x) = ${polyPlain(g)}`,
      [wl("Regel", "Hochzahl nach vorn, dann um 1 senken.", rule()), wl("Ableiten", label, `\\begin{aligned}${name}${prime(Math.max(o - 1, 0))}(x)&=${polyT(derive(f, o - 1))}\\\\${name}${prime(o)}(x)&=${polyT(g)}\\end{aligned}`)]);
    const r = polyDerRetry(f, o);
    return r ? { ...base, hintRetry: r } : base;
  };
  if (level === 1) {
    const { f, x0 } = artFunction(rng, "kubik");
    const art = artOf(f, x0)!;
    const v = valueOf(f, 2, x0);
    const s3 = step("Welche Art von Extrempunkt liegt vor?", [text(`Es gilt ${name}′(${fmt(x0)}) = 0 und ${name}″(${fmt(x0)}) = ${fmt(v)}.`), artChoice(name, artIdx(art), [`${name}″ < 0 heißt Rechtskurve: Hochpunkt.`, `${name}″ > 0 heißt Linkskurve: Tiefpunkt.`, `Ein Sattelpunkt hätte ${name}″ = 0.`].map((m, i) => (i === artIdx(art) ? "" : m)))],
      `${name}″(${fmt(x0)}) = ${fmt(v)}. Was sagt das Vorzeichen über die Wölbung und die Art?`, art,
      [wl("Vorzeichen", `${name}″(${fmt(x0)}) = ${fmt(v)} ist ${v < 0 ? "negativ" : "positiv"}.`), wl("Art", v < 0 ? `${name}″ < 0: Rechtskurve, der Graph ist nach unten gewölbt: Hochpunkt.` : `${name}″ > 0: Linkskurve, der Graph ist nach oben gewölbt: Tiefpunkt.`)]);
    return { context: "probe-art 1 " + art, intro: [text(`Die Funktion ${name} hat bei x = ${fmt(x0)} eine Extremstelle. Bestimme die Art des Extrempunkts.`)], steps: [tfStep(2, f, "Zweimal ableiten."), secondStep(f, x0), s3] };
  }
  if (level === 2) {
    const quart = coin(rng);
    const a = pick(rng, [1, -1, 2, -2]); const s = quart ? pick(rng, [-2, -1, 1, 2]) : pick(rng, [-2, -1, 1, 2, 3]); const vv = randInt(rng, -4, 5);
    let p: Poly = [1];
    for (let i = 0; i < (quart ? 4 : 3); i++) p = mulX(p, s);
    const f = trim(p.map((c) => c * a).map((c, i) => (i === 0 ? c + vv : c)));
    const left = valueOf(f, 1, s - 1), right = valueOf(f, 1, s + 1);
    const art = quart ? (a > 0 ? "Tiefpunkt" : "Hochpunkt") : "Sattelpunkt";
    const s2 = step(`Was folgt aus dem Wert von ${name}″?`, [text(`${name}′(${fmt(s)}) = 0 und ${name}″(${fmt(s)}) = 0.`), pickOne(rng, { text: "Es ist noch nichts gezeigt." }, [
      { text: "Es liegt ein Hochpunkt vor.", message: `Mit ${name}″ = 0 ist noch nichts entschieden.`, why: `${name}″ = 0 ist weder Hoch- noch Tiefpunkt-Beweis.`, next: `Prüfe stattdessen, ob ${name}′ an der Stelle das Vorzeichen wechselt.`, row: 1, short: `${name}″ = 0 entscheidet nichts.` },
      { text: "Es liegt ein Tiefpunkt vor.", message: `Mit ${name}″ = 0 ist noch nichts entschieden.`, why: `${name}″ = 0 ist weder Hoch- noch Tiefpunkt-Beweis.`, next: `Prüfe stattdessen, ob ${name}′ an der Stelle das Vorzeichen wechselt.`, row: 1, short: `${name}″ = 0 entscheidet nichts.` },
    ])],
      `${name}″(${fmt(s)}) = 0: Was liefert das Kriterium über die Art?`, "keine Aussage", [wl("Kriterium", `Hochpunkt: ${name}′ = 0 und ${name}″ < 0. Tiefpunkt: ${name}′ = 0 und ${name}″ > 0.`, "f'(x_0)=0,\\; f''(x_0)<0 \\Rightarrow \\text{Hochpunkt}"), wl("Hier", `${name}″ ist 0: keines der beiden Kriterien trifft zu. Das Vorzeichen von ${name}′ muss untersucht werden.`)]);
    const stepsV = step(`Prüfe das Vorzeichen von ${name}′ links und rechts.`, [{ t: "math", tex: `${name}'(x)=${polyT(derive(f, 1))}` }, text(`${name}′(${fmt(s - 1)}) = `, nn(left, [mis(r6(-left), "Prüfe das Vorzeichen beim Einsetzen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== left && left !== 0)), `   ${name}′(${fmt(s + 1)}) = `, nn(right, [mis(r6(-right), "Prüfe das Vorzeichen beim Einsetzen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== right && right !== 0)))],
      `Setze ${fmt(s - 1)} und ${fmt(s + 1)} in ${name}′ ein: Welches Vorzeichen steht links, welches rechts?`, `${name}′(${fmt(s - 1)}) = ${fmt(left)}, ${name}′(${fmt(s + 1)}) = ${fmt(right)}`,
      [wl("Links", `Setze x = ${fmt(s - 1)} in ${name}′ ein.`, `${name}'(${txf(s - 1)})=${txf(left)}`), wl("Rechts", `Setze x = ${fmt(s + 1)} in ${name}′ ein.`, `${name}'(${txf(s + 1)})=${txf(right)}`)]);
    const s5 = step("Welche Art von Punkt liegt vor?", [text(`Vorzeichen von ${name}′: links ${left < 0 ? "−" : "+"}, rechts ${right < 0 ? "−" : "+"}.`), artChoice(name, artIdx(art), [
      `${name}′ wechselt von + nach −: Hochpunkt.`, `${name}′ wechselt von − nach +: Tiefpunkt.`, `Bei einem Sattelpunkt wechselt ${name}′ das Vorzeichen nicht.`,
    ].map((m, i) => (i === artIdx(art) ? "" : m)), { why: `Das Vorzeichen von ${name}′ links und rechts entscheidet über die Art des Punktes.`, next: `Vergleiche das Vorzeichen von ${name}′ links und rechts.`, short: `Vorzeichenwechsel von ${name}′ prüfen.` })],
      `Vergleiche die Vorzeichen von ${name}′ bei x = ${fmt(s - 1)} und x = ${fmt(s + 1)}. Wechseln sie?`, art,
      [wl("Vorzeichenwechsel", `${name}′ links: ${left < 0 ? "negativ" : "positiv"}, rechts: ${right < 0 ? "negativ" : "positiv"}.`), wl("Art", art === "Sattelpunkt" ? "Kein Vorzeichenwechsel: Sattelpunkt." : art === "Hochpunkt" ? "Wechsel von + nach −: Hochpunkt." : "Wechsel von − nach +: Tiefpunkt.")]);
    return { context: "probe-art 2 " + (quart ? "quartik" : "kubik"), intro: [text(`Prüfe, ob die Funktion ${name} an der Stelle x = ${fmt(s)} einen Extrempunkt hat, und bestimme seine Art.`)], steps: [tfStep(2, f, "Zweimal ableiten."), secondStep(f, s), s2, stepsV, s5] };
  }
  const kind = coin(rng) ? "kubik" : "biquad";
  const { f, x0 } = artFunction(rng, kind);
  const trueArt = artOf(f, x0)!;
  const claimedArt = coin(rng) ? trueArt : trueArt === "Hochpunkt" ? "Tiefpunkt" : "Hochpunkt";
  const v = valueOf(f, 2, x0);
  const s1 = tfStep(1, f, "Ableiten.");
  const s2 = secondStep(f, x0);
  const s3 = step("Welche Art von Extrempunkt liegt vor?", [text(`${name}′(${fmt(x0)}) = 0 und ${name}″(${fmt(x0)}) = ${fmt(v)}.`), artChoice(name, artIdx(trueArt), [`${name}″ < 0 heißt Rechtskurve: Hochpunkt.`, `${name}″ > 0 heißt Linkskurve: Tiefpunkt.`, `Ein Sattelpunkt hätte ${name}″ = 0.`].map((m, i) => (i === artIdx(trueArt) ? "" : m)))],
    `${name}″(${fmt(x0)}) = ${fmt(v)}. Was sagt das Vorzeichen über die Wölbung und die Art?`, trueArt,
    [wl("Steigung", `Es gilt ${name}′(${fmt(x0)}) = 0: Im Extrempunkt ist die Steigung 0.`, `${name}'(${txf(x0)})=${txf(valueOf(f, 1, x0))}`), wl("Vorzeichen", `${name}″(${fmt(x0)}) = ${fmt(v)} ist ${v < 0 ? "negativ" : "positiv"}.`), wl("Art", v < 0 ? `${name}″ < 0: Hochpunkt.` : `${name}″ > 0: Tiefpunkt.`)]);
  const ok = claimedArt === trueArt;
  const s4 = step("Stimmt die Bedingung des Steckbriefs?", [text(`Verlangt war ein ${claimedArt}.`),
    pickFixed([{ text: "Ja, die Bedingung ist erfüllt.", ...(ok ? {} : { message: `Die Probe zeigt einen ${trueArt}, verlangt war ein ${claimedArt}.`, why: "Eine Lösung muss auch die Art des Extrempunkts erfüllen, die der Steckbrief verlangt.", next: "Vergleiche die Art aus der Probe mit der Angabe im Steckbrief.", row: 1, short: "Art vergleichen." }) },
      { text: "Nein, die Bedingung ist nicht erfüllt.", ...(ok ? { message: `Verlangt war ein ${claimedArt}, und genau das liegt vor.`, why: "Die Art aus der Probe stimmt mit dem Steckbrief überein.", next: "Vergleiche die Art aus der Probe mit der Angabe im Steckbrief.", row: 1, short: "Art vergleichen." } : {}) }], ok ? 0 : 1)],
    `Der Steckbrief verlangt einen ${claimedArt}. Welche Art hat die Probe bei x = ${fmt(x0)} ergeben?`, ok ? "ja" : "nein", [wl("Vergleich", `Verlangt: ${claimedArt}. Probe: ${trueArt}.`), wl("Ergebnis", ok ? "Die Bedingung ist erfüllt." : "Die Bedingung ist nicht erfüllt.")]);
  return { context: `probe-art 3 ${kind} ${ok ? "ja" : "nein"}`, intro: [text(`Der Steckbrief verlangt für ${name} bei x = ${fmt(x0)} einen ${claimedArt}. Prüfe, ob die Funktion das erfüllt.`)], steps: [s1, s2, s3, s4] };
});

/** p · (x − r) */
function mulX(p: Poly, r: number): Poly {
  const out = new Array(p.length + 1).fill(0);
  p.forEach((c, i) => { out[i + 1] += c; out[i] -= r * c; });
  return out;
}

// ===========================================================================
// steckbrief-existenz

const EXIST = ["Es gibt genau eine solche Funktion.", "Es gibt keine solche Funktion.", "Es gibt unendlich viele solche Funktionen."];
function existChoice(answer: number, row = 1, rng: Rng | null = null): Content {
  const msg = ["Die Gleichungen bestimmen alle Koeffizienten und sind verträglich.", "Die Angaben widersprechen sich.", "Es bleiben Koeffizienten frei: Die Gleichungen reichen nicht aus."];
  const why = ["Genau eine Lösung gibt es nur, wenn so viele passende Gleichungen wie Koeffizienten vorliegen und alle Bedingungen erfüllt werden.", "Keine Lösung gibt es, wenn sich Bedingungen widersprechen oder die verlangte Art nicht passt.", "Unendlich viele Lösungen gibt es, wenn weniger Gleichungen als Koeffizienten vorliegen."];
  const opts = EXIST.map((t, i) => (i === answer ? { text: t } : { text: t, message: msg[i], why: why[i], next: "Zähle die Gleichungen und die Koeffizienten und prüfe die Probe.", row, short: "Gleichungen, Koeffizienten und Probe prüfen." }));
  return rng ? pickOne(rng, opts[answer], opts.filter((_, i) => i !== answer)) : pickFixed(opts, answer);
}

def("steckbrief-existenz", (level, rng) => {
  const name = fname(rng);
  const cntStep = (instr: string, show: Content[], value: number, other: number, hint: string, lines: ReturnType<typeof wl>[], label: string): Step =>
    step(instr, [...show, text(label, nn(value, [mis(other, "Zähle noch einmal ab.", "Jede Aussage und jeder Buchstabe zählt genau einmal.", "Schreibe die Gleichungen bzw. die Koeffizienten untereinander auf und zähle.", 0, "Noch einmal zählen.")].filter((m) => m.value !== value), { decimal: false }))],
      hint, `${value}`, lines);
  if (level === 1) {
    const S = extremL1(rng, name);
    const under = coin(rng, 0.4);
    const P = S.conds[0];
    const conds = under ? (S.fam === "parabel" ? S.conds.slice(0, 2) : [S.conds[0]]) : S.conds;
    const sentence = !under ? S.sentence
      : S.fam === "kubik" ? `Der Graph einer ganzrationalen Funktion 3. Grades ist punktsymmetrisch zum Ursprung und geht durch ${ptT("P", P.x, P.y)}.`
      : S.fam === "parabel0" ? `Die Parabel geht durch den Ursprung und durch ${ptT("P", P.x, P.y)}.`
      : S.fam === "biquad" ? `Der Graph einer ganzrationalen Funktion 4. Grades ist achsensymmetrisch zur y-Achse, geht durch den Ursprung und durch ${ptT("P", P.x, P.y)}.`
      : `Die Parabel hat den Scheitelpunkt ${ptT("S", P.x, P.y)}.`;
    const k = S.an.exps.length;
    const intro: Content[] = [text(sentence), ansatzMath(name, S.an)];
    const condLines = under && S.fam !== "parabel" ? [`Punkt: ${condText(name, conds[0])}`] : conds.map((c) => condText(name, c));
    const s1 = cntStep("Wie viele Gleichungen liefern die Angaben?", [], conds.length, conds.length === k ? k + 1 : k, `Beginne mit (${fmt(conds[0].x)} | ${fmt(conds[0].y)}): Welche Gleichungen entstehen daraus?`, [wl("Angaben", "Jede Angabe liefert Gleichungen für die Koeffizienten.", undefined, condLines), wl("Zählen", `Es sind ${conds.length} Gleichung${conds.length === 1 ? "" : "en"}.`)], "Anzahl der Gleichungen: ");
    const s2 = cntStep("Wie viele Koeffizienten hat der Ansatz?", [], k, k + 1, `Der Grad ist ${Math.max(...S.an.exps)}. Welche Hochzahlen stehen im Ansatz ${name}(x)?`, [wl("Ansatz", "Jede Hochzahl des Ansatzes hat einen Koeffizienten.", `${name}(x)=${ansatzTexOf(S.an)}`), wl("Zählen", `Es sind ${k} Koeffizienten.`)], "Anzahl der Koeffizienten: ");
    const ans = conds.length === k ? 0 : 2;
    const s3 = step("Wie viele solche Funktionen gibt es?", [text(`Gleichungen: ${conds.length}, Koeffizienten: ${k}.`), existChoice(ans, 1, rng)], `Vergleiche die ${conds.length} Gleichungen mit den ${k} Koeffizienten.`, EXIST[ans],
      [wl("Vergleich", `${conds.length} Gleichung${conds.length === 1 ? "" : "en"} und ${k} Koeffizienten.`), wl("Ergebnis", EXIST[ans])]);
    return { context: `existenz 1 ${S.fam} ${under ? "unter" : "genau"}`, intro, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    const claim = coin(rng) ? "echt" as const : ("flip" as const);
    const S0 = kubikExtrem(rng, name, false);
    const claimed = claim === "echt" ? S0.art : S0.art === "Hochpunkt" ? "Tiefpunkt" : "Hochpunkt";
    const L = claimed === "Hochpunkt" ? "H" : "T";
    const c1 = S0.conds[1];
    const sentence = `Der Graph einer ganzrationalen Funktion 3. Grades hat den ${claimed} ${ptT(L, c1.x, c1.y)}, schneidet die y-Achse bei ${fmt(S0.conds[0].y)} und geht durch ${ptT("P", S0.conds[3].x, S0.conds[3].y)}.`;
    const S = { ...S0, sentence };
    const rows = S.conds.map((c) => eqOf(S.an, c));
    const gw = gaussWorked(S.an.L, rows);
    const coefs = S.an.exps.map((e) => S.f[e] ?? 0);
    const probe = probeWorked(name, S.f, S.conds);
    const s1 = step("Löse das Gleichungssystem der vier Bedingungen.", [ansatzMath(name, S.an), text(...coefFieldsStep(S.an, coefs, coefs.map((_, i) => coefMistakesFor(coefs, i, gw.lines.length))))],
      `Aus den 4 Bedingungen entstehen 4 Gleichungen. Beginne mit der Gleichung für den y-Achsenabschnitt.`, S.an.L.map((l, i) => `${l} = ${fmt(coefs[i])}`).join(", "), [...gw.lines, probe]);
    const v = valueOf(S.f, 2, c1.x);
    const s2 = step(`Berechne ${name}″(${fmt(c1.x)}).`, [{ t: "math", tex: `${name}(x)=${polyT(S.f)}` }, text(`${name}″(${fmt(c1.x)}) = `, nn(v, [mis(-v, "Prüfe das Vorzeichen beim Einsetzen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== v && v !== 0)))],
      `Leite zweimal ab und setze ${fmt(c1.x)} ein.`, `${name}″(${fmt(c1.x)}) = ${fmt(v)}`,
      [wl("Zweite Ableitung", "Zweimal ableiten.", `${name}''(x)=${polyT(derive(S.f, 2))}`), wl("Einsetzen", `Setze x = ${fmt(c1.x)} ein.`, `${name}''(${txf(c1.x)})=${txf(v)}`)]);
    const ok = claimed === S.art;
    const ans = ok ? 0 : 1;
    const s3 = step("Gibt es die gesuchte Funktion?", [text(`Verlangt ist ein ${claimed}. Es gilt ${name}″(${fmt(c1.x)}) = ${fmt(v)}.`), existChoice(ans, 1, rng)], `Verlangt ist ein ${claimed}; ${name}″(${fmt(c1.x)}) = ${fmt(v)}. Welche Art zeigt das?`, EXIST[ans],
      [wl("Probe", `${name}″(${fmt(c1.x)}) = ${fmt(v)} ist ${v < 0 ? "negativ: Hochpunkt" : "positiv: Tiefpunkt"}.`), wl("Ergebnis", ok ? "Die Art passt zum Steckbrief: Es gibt genau eine Funktion." : `Verlangt war ein ${claimed}, die Probe zeigt einen ${S.art}: Es gibt keine solche Funktion.`)]);
    return { context: `existenz 2 ${ok ? "ja" : "nein"}`, intro: [text(sentence)], steps: [s1, s2, s3] };
  }
  const which = pick(rng, ["viele", "keine", "genau"] as const);
  if (which === "viele") {
    const c = pick(rng, [-3, -2, -1, 1, 2, 3, 4]); const x1 = pick(rng, [1, 2, -1, -2]); const k = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); const y1 = c + k * x1;
    const al = pick(rng, [-2, -1, 0, 1, 2, 3]);
    const bOf = (a: number) => k - x1 * a;
    const sentence = `Eine Parabel ${name}(x) = ax² + bx + c schneidet die y-Achse bei ${fmt(c)} und geht durch ${ptT("P", x1, y1)}.`;
    const eqShow = `${leftTex([x1 * x1, x1], ["a", "b"])}=${y1 - c}`;
    const bAns = polyAnswerA(k, -x1);
    const bMs: NonNullable<TermGap["mistakes"]> = [
      { term: polyAnswerA(-k, x1), message: "Beim Umstellen wechseln alle Vorzeichen auf der anderen Seite.", why: "Wenn b allein steht, ändert sich das Vorzeichen jedes Summanden, der die Seite wechselt.", next: "Stelle die Gleichung Schritt für Schritt nach b um.", row: 1, short: "Vorzeichen beim Umstellen." },
      { term: polyAnswerA(k, x1), message: "Der a-Term wechselt beim Umstellen die Seite und damit das Vorzeichen.", why: "Der Term mit a steht links neben b; nach dem Umstellen steht er mit anderem Vorzeichen rechts.", next: "Subtrahiere zuerst den a-Term auf beiden Seiten.", row: 1, short: "Vorzeichen des a-Terms." },
      { term: polyAnswerA(y1 - c, -x1 * x1), message: "Teile am Ende alle Summanden durch den Faktor vor b.", why: "Der Faktor vor b gilt für die ganze Gleichung, nicht nur für eine Seite.", next: "Teile beide Seiten, also jeden Summanden, durch den Faktor vor b.", row: 1, short: "Durch den Faktor vor b teilen." },
    ].filter((m, i, arr) => m.term !== bAns && arr.findIndex((q) => q.term === m.term) === i);
    const s1 = step("Untersuche die Angaben.", [text(sentence), { t: "math", tex: eqShow }, text("b = ", tg(bAns, ["a"], { mistakes: bMs, powers: false }))],
      `Setze P(${fmt(x1)} | ${fmt(y1)}) und c = ${fmt(c)} in die Gleichung ein. Welcher Term mit a steht dann links?`, `b = ${polyPlainA(k, -x1)}`,
      [wl("Einsetzen", `P einsetzen: f(${fmt(x1)}) = ${fmt(y1)}, mit c = ${fmt(c)}.`, `a\\cdot ${txp(x1)}^{2}+b\\cdot ${txp(x1)}+${txf(c)}=${txf(y1)}`), wl("Umstellen", "Stelle nach b um.", `\\begin{aligned}${eqShow}\\\\b&=${polyTexA(k, -x1)}\\end{aligned}`)]);
    const s2 = step("Wie viele solche Funktionen gibt es?", [text(`Die Parabel hat die Form ${name}(x) = ax² + bx + c.`), existChoice(2, 1, rng)], `Die Parabel hat 3 Koeffizienten. Wie viele Angaben stehen in der Aufgabe?`, EXIST[2], [wl("Zählen", "Zwei Bedingungen, drei Koeffizienten: Ein Koeffizient bleibt frei."), wl("Ergebnis", EXIST[2])]);
    const s3 = step(`Wähle a = ${fmt(al)}.`, [text(`Für a = ${fmt(al)} gilt b = `, nn(bOf(al), [mis(-bOf(al), "Setze a in die Gleichung für b ein und achte auf die Vorzeichen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Setze a in Klammern ein.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== bOf(al) && bOf(al) !== 0)))],
      `Setze a = ${fmt(al)} in deine Gleichung für b ein.`, `b = ${fmt(bOf(al))}`, [wl("Einsetzen", `Setze a = ${fmt(al)} in b = ${polyPlainA(k, -x1)} ein.`, `b=${polyTexA(k, -x1).replace(/a/g, `\\left(${txf(al)}\\right)`)}`), wl("Ergebnis", `b = ${fmt(bOf(al))}`)]);
    const fv = [c, bOf(al), al];
    const s4 = step("Gib die Funktion an.", [text(`${name}(x) = `, tfPoly(trim(fv), { mistakes: al === bOf(al) ? [] : [{ term: polyAnswer(trim([c, al, bOf(al)])), message: "a gehört zu x², b zu x.", why: "Die Koeffizienten stehen bei bestimmten Hochzahlen: a bei x², b bei x.", next: "Setze a und b in ax² + bx + c ein.", row: 1, short: "a bei x², b bei x." }] }))],
      "Setze deine drei Werte in ax² + bx + c ein. Passt der Punkt P aus der Aufgabe?", `${name}(x) = ${polyPlain(trim(fv))}`, [wl("Einsetzen", "Setze a, b und c ein.", `${name}(x)=${txf(al)}x^{2}+${txp(bOf(al))}x+${txf(c)}`), wl("Ergebnis", `${name}(x) = ${polyPlain(trim(fv))}`)]);
    const s4r = fnRetryText(trim(fv));
    return { context: "existenz 3 viele", steps: [s1, s2, s3, s4r ? { ...s4, hintRetry: s4r } : s4] };
  }
  if (which === "keine") {
    const variant = pick(rng, ["ursprung", "punkt", "achse"] as const);
    let an: Ansatz, sentence: string, need: number, why: string, line: string;
    if (variant === "ursprung") {
      an = mkAnsatz(pick(rng, [[3, 1], [5, 3, 1]]));
      const c0 = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 5]);
      sentence = `Der Graph einer ganzrationalen Funktion ${Math.max(...an.exps)}. Grades ist punktsymmetrisch zum Ursprung und geht durch ${ptT("P", 0, c0)}.`;
      need = 0; why = `P(0 | ${fmt(c0)})`; line = `${name}(0)=0`;
      return build(an, sentence, need, "x = 0", why, line, `Der Graph ist punktsymmetrisch zum Ursprung, geht aber durch P(0 | ${fmt(c0)}). Was müsste ${name}(0) sein?`, `Punktsymmetrie zum Ursprung legt den Wert bei x = 0 fest. Was verlangt die Angabe P(0 | ${fmt(c0)})?`);
    }
    const x1 = pick(rng, [1, 2, 3]); const y1 = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 6]);
    const sym = variant === "punkt" ? "punkt" : "achse";
    const y2 = retry(() => { const v = randInt(rng, -6, 6); return v !== (sym === "punkt" ? -y1 : y1) ? v : null; });
    an = mkAnsatz(sym === "punkt" ? [3, 1] : [4, 2, 0]);
    sentence = `Der Graph einer ganzrationalen Funktion ${sym === "punkt" ? "3" : "4"}. Grades ist ${sym === "punkt" ? "punktsymmetrisch zum Ursprung" : "achsensymmetrisch zur y-Achse"} und geht durch ${ptT("P", x1, y1)} und ${ptT("Q", -x1, y2)}.`;
    need = sym === "punkt" ? -y1 : y1;
    return build(an, sentence, need, `x = ${fmt(-x1)}`, `Q(${fmt(-x1)} | ${fmt(y2)})`, sym === "punkt" ? `${name}(${txf(-x1)})=-${name}(${txf(x1)})=${txf(-y1)}` : `${name}(${txf(-x1)})=${name}(${txf(x1)})=${txf(y1)}`, sym === "punkt" ? `Punktsymmetrie zum Ursprung: Was folgt aus P(${fmt(x1)} | ${fmt(y1)}) für f(${fmt(-x1)})?` : `Achsensymmetrie zur y-Achse: Was folgt aus P(${fmt(x1)} | ${fmt(y1)}) für f(${fmt(-x1)})?`);
    function build(an2: Ansatz, sent: string, need2: number, at: string, qtxt: string, line2: string, hint2: string, hintStep?: string) {
      const xq = at === "x = 0" ? 0 : Number(at.slice(4).replace("−", "-").replace(",", "."));
      const s1 = step("Untersuche die Angaben.", [text(sent), ansatzMath(name, an2), text(`Wegen der Symmetrie müsste ${name}(${fmt(xq)}) = `, nn(need2, [mis(-need2, "Prüfe, ob Punkt- oder Achsensymmetrie vorliegt.", "Bei Punktsymmetrie wechselt der Funktionswert das Vorzeichen, bei Achsensymmetrie nicht.", "Welche Symmetrie steht in der Aufgabe?", 0, "Symmetrieart beachten.")].filter((m) => m.value !== need2 && need2 !== 0)), " gelten.")],
        hintStep ?? hint2, `${name}(${fmt(xq)}) = ${fmt(need2)}`, [wl("Symmetrie", hint2), wl("Folgerung", `Der Wert an der Stelle ${fmt(xq)} ist festgelegt.`, line2)]);
      const s2 = step("Gibt es die gesuchte Funktion?", [text(`Außerdem ist ${qtxt} gegeben.`), existChoice(1, 1, rng)], `Vergleiche den verlangten Wert mit der Angabe ${qtxt}.`, EXIST[1], [wl("Vergleich", `Verlangt: ${name}(${fmt(xq)}) = ${fmt(need2)}. Gegeben: ${qtxt}.`), wl("Ergebnis", EXIST[1])]);
      return { context: "existenz 3 keine " + variant, steps: [s1, s2] };
    }
  }
  // genau eine: achsensymmetrisch Grad 4 mit Extrempunkt und y-Achsenabschnitt
  const a = pick(rng, [1, -1, 2, -2]); const c = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const an = mkAnsatz([4, 2, 0]);
  const f = polyOf(an, [a, -2 * a, c]);
  const art = artOf(f, 1)!;
  const L = art === "Hochpunkt" ? "H" : "T";
  const sentence = `Der Graph einer ganzrationalen Funktion 4. Grades ist achsensymmetrisch zur y-Achse, hat den ${art} ${ptT(L, 1, valueOf(f, 0, 1))} und schneidet die y-Achse bei ${fmt(c)}.`;
  const conds = [cond(0, 1, valueOf(f, 0, 1)), cond(1, 1, 0), cond(0, 0, c)];
  const k = 3;
  const s1 = cntStep("Untersuche die Angaben.", [text(sentence)], 3, 2, `Welche Eigenschaften des Graphen legt der ${art} ${ptT(L, 1, valueOf(f, 0, 1))} fest, welche der y-Achsenabschnitt ${fmt(c)}? Jede Eigenschaft ergibt eine Gleichung.`, [wl("Angaben", "Jede Angabe liefert Gleichungen für die Koeffizienten.", undefined, conds.map((cc) => condText(name, cc))), wl("Zählen", "Es sind 3 Gleichungen.")], "Anzahl der Gleichungen: ");
  const s2 = cntStep("Wie viele Koeffizienten hat der Ansatz?", [ansatzMath(name, an)], k, 5, "Der Grad ist 4. Welche geraden Hochzahlen von 0 bis 4 gehören zum Ansatz?", [wl("Ansatz", "Achsensymmetrie: gerade Hochzahlen 4, 2 und 0.", `${name}(x)=${ansatzTexOf(an)}`), wl("Zählen", "Es sind 3 Koeffizienten.")], "Anzahl der Koeffizienten: ");
  const s3 = step("Wie viele solche Funktionen gibt es?", [text("Gleichungen: 3, Koeffizienten: 3."), existChoice(0, 1, rng)], "3 Gleichungen für 3 Koeffizienten: Reicht das, und passen die Bedingungen zusammen?", EXIST[0], [wl("Vergleich", "3 Gleichungen und 3 Koeffizienten."), wl("Ergebnis", EXIST[0]), probeWorked(name, f, conds)]);
  return { context: "existenz 3 genau", steps: [s1, s2, s3] };
});

/** Koeffizientenfehler für Gruppen von Feldern */
function coefMistakesFor(vals: number[], i: number, row: number): Mistake[] { return coefMistakes(vals, i, row); }
/** k + m·a als Term-Feld-Text (Variable a) */
function polyAnswerA(k: number, m: number): string { return (k === 0 ? "" : String(k).replace("-", "-")) + (m === 0 ? "" : (m < 0 ? "-" : k === 0 ? "" : "+") + (Math.abs(m) === 1 ? "" : String(Math.abs(m))) + "a") || "0"; }
const polyPlainA = (k: number, m: number): string => polyAnswerA(k, m).replace(/-/g, " − ").replace(/\+/g, " + ").trim().replace(/^ − /, "−").replace(/\s+/g, " ");
const polyTexA = (k: number, m: number): string => (k === 0 ? "" : String(k)) + (m === 0 ? "" : (m < 0 ? "-" : k === 0 ? "" : "+") + (Math.abs(m) === 1 ? "" : String(Math.abs(m))) + "a");

// ===========================================================================
// steckbrief-graph-ablesen

/** Zahlfelder für einen abgelesenen Punkt „(☐ | ☐)“ */
function readPoint(label: string, x: number, y: number, row = 0): Inline[] {
  return [`${label}(`, nn(x, [mis(y, "Erst x (nach rechts), dann y (nach oben).", "Die erste Koordinate liest man waagerecht ab, die zweite senkrecht.", "Gehe vom Punkt senkrecht zur x-Achse, dann waagerecht zur y-Achse.", row, "x und y nicht vertauschen.")].filter((m) => m.value !== x)), " | ", nn(y, [mis(x, "Erst x (nach rechts), dann y (nach oben).", "Die erste Koordinate liest man waagerecht ab, die zweite senkrecht.", "Gehe vom Punkt senkrecht zur x-Achse, dann waagerecht zur y-Achse.", row, "x und y nicht vertauschen.")].filter((m) => m.value !== y)), ")"];
}
const readStep = (instr: string, content: Content[], hint: string, ans: string, lines: ReturnType<typeof wl>[]): Step => step(instr, content, hint, ans, lines);

def("steckbrief-graph-ablesen", (level, rng) => {
  const name = fname(rng);
  const readLines = (x: number, y: number) => [wl("x-Wert", `Gehe vom Punkt senkrecht zur x-Achse: x = ${fmt(x)}.`), wl("y-Wert", `Gehe vom Punkt waagerecht zur y-Achse: y = ${fmt(y)}.`)];
  const readTip = (what: string) => `Lies am ${what} zuerst die x-Koordinate an der Gitterlinie ab, dann die y-Koordinate.`;
  if (level === 1) {
    const fam = pick(rng, ["kubik", "kubik", "parabel"]);
    let an: Ansatz, f: Poly, x0: number, sentence: string, L: string, kind: string;
    if (fam === "kubik") {
      const [a, m] = pick(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [0.5, 2], [-0.5, 2]] as const);
      an = mkAnsatz([3, 1]); f = polyOf(an, [a, -3 * a * m * m]);
      x0 = coin(rng) ? m : -m;
      sentence = `Der Graph von ${name} ist punktsymmetrisch zum Ursprung: ${name}(x) = ${ansatzText(an)}.`;
      L = artOf(f, x0) === "Hochpunkt" ? "H" : "T"; kind = "kubik";
    } else {
      const [a, x] = retry(() => { const aa = pick(rng, [1, -1, 2, -2, 0.5, -0.5]); const xx = pick(rng, [1, 2, 3, -1, -2, -3]); return Math.abs(aa * xx * xx) <= 9 && isInt(2 * aa * xx) ? [aa, xx] as const : null; });
      an = mkAnsatz([2, 1]); f = polyOf(an, [a, -2 * a * x]); x0 = x;
      sentence = `Die Parabel ${name} geht durch den Ursprung: ${name}(x) = ${ansatzText(an)}.`;
      L = "S"; kind = "parabel";
    }
    const y0 = valueOf(f, 0, x0);
    const R = Math.abs(x0) + 1;
    const win = polyWin([f], -R, R, Math.max(11, Math.ceil(Math.abs(y0)) + 2), 1);
    const S: Steck = { name, an, f, conds: [cond(0, x0, y0), cond(1, x0, 0)], sentence, labels: [`${ptT(L, x0, y0)} liegt auf dem Graphen`, `${L} hat die Steigung 0`], hints: [HINT0, HINT1X] };
    const word = L === "H" ? "Hochpunkt" : L === "T" ? "Tiefpunkt" : "Scheitelpunkt";
    const read = readStep(`Lies den ${word} ${x0 > 0 ? "rechts" : "links"} von der y-Achse ab.`, [text(...readPoint(L, x0, y0))], readTip(word), ptT(L, x0, y0), readLines(x0, y0));
    return { context: `graph-ablesen ${kind}`, intro: [text(sentence), graph(f, win)], steps: [read, ...solveSteps(S, [[0], [1]])] };
  }
  if (level === 2) {
    const S0 = retry(() => {
      const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5]);
      const p = pick(rng, [-3, -2, -1, 0, 1, 2]); const q = p + pick(rng, [2, 3, 4]);
      const d = randInt(rng, -3, 4);
      const f = cubicOf(a, p, q, d);
      if (!coefOk(f, 9, true)) return null;
      const yp = valueOf(f, 0, p), yq = valueOf(f, 0, q);
      if (!isInt(yp) || !isInt(yq) || Math.abs(yp) > 9 || Math.abs(yq) > 9 || yp === yq) return null;
      return { f, p, q, yp, yq };
    });
    const an = mkAnsatz([3, 2, 1, 0]);
    const win = polyWin([S0.f], Math.min(S0.p, 0) - 1, S0.q + 1, Math.max(11, Math.ceil(Math.max(Math.abs(S0.yp), Math.abs(S0.yq))) + 2), 1);
    const artP = artOf(S0.f, S0.p)!, artQ = artOf(S0.f, S0.q)!;
    const lp = artP === "Hochpunkt" ? "H" : "T", lq = artQ === "Hochpunkt" ? "H" : "T";
    const sentence = `Der Graph der ganzrationalen Funktion ${name} hat den Grad 3.`;
    const S: Steck = { name, an, f: S0.f, sentence,
      conds: [cond(0, S0.p, S0.yp), cond(1, S0.p, 0), cond(0, S0.q, S0.yq), cond(1, S0.q, 0)],
      labels: [`${ptT(lp, S0.p, S0.yp)} liegt auf dem Graphen`, `${lp} hat die Steigung 0`, `${ptT(lq, S0.q, S0.yq)} liegt auf dem Graphen`, `${lq} hat die Steigung 0`], hints: [HINT0, HINT1X, HINT0, HINT1X], tr: true };
    const first = lp === lq ? [artP, artQ] : [artP, artQ];
    const s1 = readStep(`Lies den ${first[0]} ab.`, [text(...readPoint(lp, S0.p, S0.yp))], readTip(first[0]), ptT(lp, S0.p, S0.yp), readLines(S0.p, S0.yp));
    const s2 = readStep(`Lies den ${first[1]} ab.`, [text(...readPoint(lq, S0.q, S0.yq))], readTip(first[1]), ptT(lq, S0.q, S0.yq), readLines(S0.q, S0.yq));
    return { context: `graph-ablesen kubik-zwei ${artP}`, intro: [text(sentence), graph(S0.f, win)], steps: [s1, s2, ...solveSteps(S, [[0, 1, 2, 3]])] };
  }
  const r = retry(() => { const [a, m] = pick(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [0.5, 2], [-0.5, 2]] as const); const c = pick(rng, [-3, -2, -1, 0, 1, 2, 3]); return { a, m, c }; });
  const an = mkAnsatz([4, 2, 0]);
  const f = polyOf(an, [r.a, -2 * r.a * r.m * r.m, r.c]);
  const x0 = coin(rng) ? r.m : -r.m;
  const y0 = valueOf(f, 0, x0);
  const art = artOf(f, x0)!;
  const L = art === "Hochpunkt" ? "H" : "T";
  const edge = Math.max(Math.abs(valueOf(f, 0, -(r.m + 1))), Math.abs(valueOf(f, 0, r.m + 1)));
  const win = polyWin([f], -(r.m + 1), r.m + 1, Math.max(10, Math.ceil(Math.max(Math.abs(y0), edge)) + 2), 1);
  const sentence = `Der Graph einer ganzrationalen Funktion 4. Grades ${name} ist achsensymmetrisch zur y-Achse.`;
  const ansOpt = (exps: number[]) => ({ text: ansatzText(mkAnsatz(exps)) });
  const s1 = step("Wähle den passenden Ansatz.", [pickOne(rng, ansOpt([4, 2, 0]), [
    { ...ansOpt([4, 3, 2, 1]), message: "Das ist der allgemeine Ansatz ohne Symmetrie.", why: "Der Graph ist achsensymmetrisch: Es kommen nur gerade Hochzahlen vor.", next: "Welche Hochzahlen sind gerade?", row: 0, short: "Nur gerade Hochzahlen." },
    { ...ansOpt([4, 2, 1]), message: "Bei Achsensymmetrie kommen nur gerade Hochzahlen vor.", why: "Die Hochzahl 1 ist ungerade; sie würde die Symmetrie zerstören.", next: "Prüfe jede Hochzahl: gerade oder ungerade?", row: 0, short: "Nur gerade Hochzahlen." },
    { ...ansOpt([3, 1]), message: "Das passt zur Punktsymmetrie zum Ursprung, nicht zur Achsensymmetrie.", why: "Ungerade Hochzahlen gehören zur Punktsymmetrie.", next: "Welche Symmetrie hat der Graph?", row: 0, short: "Symmetrieart beachten." },
  ])], "Der Grad ist 4. Welche geraden Hochzahlen von 0 bis 4 gehören zum Ansatz?", `${name}(x) = ${ansatzText(an)}`, [wl("Symmetrie", "Achsensymmetrie: f(−x) = f(x), also nur gerade Hochzahlen.", `${name}(-x)=${name}(x)`), wl("Ansatz", "Hochzahlen 4, 2 und 0.", `${name}(x)=${ansatzTexOf(an)}`)]);
  const s2 = readStep(`Lies den ${art} ${x0 > 0 ? "rechts" : "links"} von der y-Achse ab.`, [text(...readPoint(L, x0, y0))], readTip(art), ptT(L, x0, y0), readLines(x0, y0));
  const s3 = readStep("Lies den y-Achsenabschnitt ab.", [text("Der Graph schneidet die y-Achse bei ", nn(r.c, [mis(y0, "Auf der y-Achse liest man die Höhe bei x = 0 ab.", "Der y-Achsenabschnitt ist der Funktionswert bei x = 0, nicht der Extremwert.", "Gehe an der y-Achse entlang und lies den Schnittpunkt ab.", 0, "Schnittpunkt mit der y-Achse.")].filter((m) => m.value !== r.c)), ".")],
    `${name} schneidet die y-Achse. Wo liegt dieser Punkt?`, `${fmt(r.c)}`, [wl("Ablesen", "Der Graph schneidet die y-Achse in der Höhe des y-Achsenabschnitts."), wl("Ergebnis", `Der y-Achsenabschnitt ist ${fmt(r.c)}.`, `${name}(0)=${txf(r.c)}`)]);
  const S: Steck = { name, an, f, sentence, conds: [cond(0, x0, y0), cond(1, x0, 0), cond(0, 0, r.c)], labels: [`${ptT(L, x0, y0)} liegt auf dem Graphen`, `${L} hat die Steigung 0`, `y-Achsenabschnitt ${fmt(r.c)}`], hints: [HINT0, HINT1X, HINT0] };
  return { context: `graph-ablesen biquad ${art}`, intro: [text(sentence), graph(f, win)], steps: [s1, s2, s3, ...solveSteps(S, [[0, 1, 2]])] };
});

function graph(f: Poly, win: ReturnType<typeof polyWin>): Content { return polyCoord([f], win); }

// ===========================================================================
// steckbrief-parameter-anpassen

/** Koeffizient i eines Terms mit Parameter: Zahl oder Parameterbuchstabe */
type Cf = number | "p";
interface PTerm { cs: Cf[]; p: string; t: number; name: string }
const numOf = (c: Cf, t: number) => (c === "p" ? t : c);
const polyFrom = (T: PTerm): Poly => trim(T.cs.map((c) => numOf(c, T.t)));
/** TeX der Funktion mit Parameter: x^{3}+bx^{2}-3x */
function termTex(T: PTerm, o = 0, v = "x"): string {
  const parts: string[] = [];
  for (let i = T.cs.length - 1; i >= o; i--) {
    const f = ffac(i, o), c = T.cs[i];
    if (f === 0) continue;
    if (c === "p") parts.push((parts.length ? "+" : "") + (f === 1 ? "" : String(f)) + T.p + (i - o === 0 ? "" : i - o === 1 ? v : `${v}^{${i - o}}`));
    else if (c !== 0) { const k = r6(c * f); const body = i - o === 0 ? "" : i - o === 1 ? v : `${v}^{${i - o}}`; parts.push((k < 0 ? "-" : parts.length ? "+" : "") + (Math.abs(k) === 1 && body ? "" : String(Math.abs(k))) + body); }
  }
  return parts.join("") || "0";
}
/** dasselbe als Term-Feld-Text */
function termInput(T: PTerm, o = 0, v = "x"): string {
  const parts: string[] = [];
  for (let i = T.cs.length - 1; i >= o; i--) {
    const f = ffac(i, o), c = T.cs[i];
    if (f === 0) continue;
    const body = i - o === 0 ? "" : i - o === 1 ? v : v + supOf(i - o);
    if (c === "p") parts.push((parts.length ? "+" : "") + (f === 1 ? "" : String(f)) + T.p + body);
    else if (c !== 0) { const k = r6(c * f); parts.push((k < 0 ? "-" : parts.length ? "+" : "") + (Math.abs(k) === 1 && body ? "" : String(Math.abs(k))) + body); }
  }
  return parts.join("") || "0";
}
/** Wert an der Stelle x aufgeteilt in Zahl und Faktor vor dem Parameter: (n, k) mit f^{(o)}(x) = n + k·p */
function splitAt(T: PTerm, o: number, x: number): { n: number; k: number } {
  let n = 0, k = 0;
  T.cs.forEach((c, i) => { const f = ffac(i, o); if (f === 0 || i < o) return; const w = f * x ** (i - o); if (c === "p") k += w; else n += c * w; });
  return { n: r6(n), k: r6(k) };
}
/** Gleichung f^{(o)}(x) = y als Eingabe: „8+4b-6=-2“ (Zahlen zusammengefasst, Parameter einzeln) */
function eqSym(T: PTerm, o: number, x: number, y: number): string {
  const { n, k } = splitAt(T, o, x);
  return `${n === 0 ? "" : String(n)}${k === 0 ? "" : (k < 0 ? "-" : n === 0 ? "" : "+") + (Math.abs(k) === 1 ? "" : String(Math.abs(k))) + T.p}${n === 0 && k === 0 ? "0" : ""}=${String(y)}`;
}
const eqTexSym = (T: PTerm, o: number, x: number, y: number): string => {
  const { n, k } = splitAt(T, o, x);
  const left = `${n === 0 ? "" : txf(n)}${k === 0 ? "" : (k < 0 ? "-" : n === 0 ? "" : "+") + (Math.abs(k) === 1 ? "" : txf(Math.abs(k))) + T.p}`;
  return `${left || "0"}=${txf(y)}`;
};
/** Einsetzen ohne Zusammenfassen: −16+4+2b+1 */
const subTexSym = (T: PTerm, o: number, x: number): string => {
  const parts: string[] = [];
  for (let i = T.cs.length - 1; i >= o; i--) {
    const f = ffac(i, o), c = T.cs[i];
    if (f === 0) continue;
    const w = f * x ** (i - o);
    if (c === "p") parts.push((w < 0 ? "-" : parts.length ? "+" : "") + (Math.abs(w) === 1 ? "" : String(Math.abs(w))) + T.p);
    else if (c !== 0) { const k = r6(c * w); parts.push((k < 0 ? "-" : parts.length ? "+" : "") + String(Math.abs(k))); }
  }
  return parts.join("") || "0";
};

/** Summand als Text: 3bx², −x, 7 */
const monoOf = (coef: number, letter: string, p: number, v = "x") => {
  const sign = coef < 0 ? "−" : "";
  const abs = Math.abs(coef);
  const body = `${letter}${p === 0 ? "" : p === 1 ? v : v + supOf(p)}`;
  return `${sign}${abs === 1 && body ? "" : fmt(abs)}${body}`;
};

/** erste Ableitung mit Ergebnis, z. B. „Aus bx² wird 2bx“ */
function paramDerRetry(T: PTerm, o: number): string | undefined {
  const items = T.cs.map((c, i) => ({ c, i })).filter(({ c, i }) => c !== 0 && i >= o && ffac(i, o) !== 0);
  if (items.length < 2) return undefined;
  const { c, i } = items[items.length - 1];
  const f = ffac(i, o);
  const src = c === "p" ? monoOf(1, T.p, i) : monoOf(c, "", i);
  const dst = c === "p" ? monoOf(f, T.p, i - o) : monoOf(r6(c * f), "", i - o);
  const head = o === 2 ? `Beim zweiten Ableiten wird aus ${src} der Summand ${dst}.` : `Aus ${src} wird ${dst}.`;
  return `${head} Den nächsten Summanden leitest du genauso ab.`;
}

/** erster Summand beim Einsetzen, z. B. „Aus bx wird 2b“ */
function paramEqRetry(T: PTerm, o: number, x: number): string | undefined {
  const items = T.cs.map((c, i) => ({ c, i })).filter(({ c, i }) => c !== 0 && i >= o && ffac(i, o) !== 0);
  if (items.length < 2) return undefined;
  const { c, i } = items[items.length - 1];
  const f = ffac(i, o), w = f * x ** (i - o);
  const src = c === "p" ? monoOf(f, T.p, i - o) : monoOf(r6(c * f), "", i - o);
  const dst = c === "p" ? monoOf(r6(w), T.p, 0) : fmt(r6(c * w));
  return `Setze x = ${fmt(x)} ein: Aus ${src} wird ${dst}. Welcher Summand kommt als nächstes?`;
}

/** Umstellen nach dem Parameter, ohne die Lösung zu nennen */
function paramSolRetry(T: PTerm, o: number, x: number, y: number): string | undefined {
  const { n, k } = splitAt(T, o, x);
  if (k === 0 || Math.abs(k) === 1) return undefined;
  const sol = r6((y - n) / k);
  if (sol === 0) return undefined;
  if (n === 0) return undefined;
  if (n === sol) return `Bringe die Zahl ohne ${T.p} auf die andere Seite: ${fmt(k)}${T.p} = ${fmt(r6(y - n))}. Durch welche Zahl teilst du beide Seiten?`;
  return `Bringe ${fmt(n)} auf die andere Seite: ${fmt(k)}${T.p} = ${fmt(r6(y - n))}. Durch welche Zahl teilst du beide Seiten?`;
}

/** Parameter im Ansatz ersetzen, z. B. „Aus bx wird −2x“ */
function paramFnRetry(T: PTerm, sol: number): string | undefined {
  const i = T.cs.indexOf("p");
  if (i < 0 || T.cs.filter((c) => c !== 0).length < 2) return undefined;
  return `Ersetze ${T.p} im Glied ${monoOf(1, T.p, i)} durch ${fmt(sol)}. So wird daraus ${monoOf(sol, "", i)}.`;
}

function symMistakes(T: PTerm, o: number, v = "x"): NonNullable<TermGap["mistakes"]> {
  const out: NonNullable<TermGap["mistakes"]> = [];
  const add = (term: string, message: string, why: string, short: string) => { if (term !== termInput(T, o, v) && !out.some((m) => m.term === term)) out.push({ term, message, why, next: "Leite jeden Summanden einzeln ab; der Parameter bleibt wie eine Zahl stehen.", row: 1, short }); };
  add(termInput({ ...T, cs: T.cs.map((c, i) => (c === "p" && i > 0 ? ("p" as Cf) : c)) }, o, v).replace(new RegExp(`\\d+(${T.p})`), "$1"), "Die Hochzahl wird auch beim Parameterglied zum Faktor.", "Aus bx² wird 2bx: Die 2 aus der Hochzahl bleibt als Faktor stehen.", "Auch bei b die Hochzahl vorziehen.");
  if (o >= 1) add(termInput({ ...T, cs: T.cs }, 0, v), `Das ist noch die Funktion selbst: Leite ${o === 1 ? "einmal" : "zweimal"} ab.`, "Für Steigung und Krümmung braucht man die Ableitung.", "Ableiten.");
  if (o === 2) add(termInput(T, 1, v), "Das ist erst die erste Ableitung: Leite noch einmal ab.", "Für die Krümmung braucht man die zweite Ableitung.", "Zweimal ableiten.");
  return out;
}

/** Fehlgleichung ist lesbar und weder gleichwertig zur Lösung noch zu einer schon vorhandenen */
const okEq = (eq: string, other: string): boolean => { const a = parseEquation(eq), b = parseEquation(other); return a.ok && b.ok && !equivalentEquations(a, b); };
const PNAMES = ["a", "b", "c", "k", "t"];
function paramTask(rng: Rng, o: 0 | 1 | 2, name: string): { T: PTerm; x0: number; y: number; sentence: (nm: string) => string; kind: string } {
  return retry(() => {
    const p = pick(rng, PNAMES);
    const j = o === 0 ? pick(rng, [1, 2, 3]) : o === 1 ? pick(rng, [1, 2, 3]) : pick(rng, [2, 3]);
    const t = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const cs: Cf[] = [pick(rng, [0, 0, -2, -1, 1, 2, 3]), pick(rng, [-3, -2, -1, 1, 2, 3, 4]), pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [1, 1, -1, 2, -2])];
    cs[j] = "p";
    if (j !== 3 && cs[3] === 0) return null;
    const T0: PTerm = { cs, p, t, name };
    let x0: number, y: number, sentence: (nm: string) => string, kind: string;
    if (o === 0) {
      x0 = pick(rng, [-2, -1, 1, 2, 3]); y = valueOf(polyFrom(T0), 0, x0);
      if (Math.abs(y) > 24 || (j === 1 && false)) return null;
      sentence = (nm) => `Der Graph von ${nm} geht durch den Punkt ${ptT("P", x0, y)}.`; kind = "punkt";
    } else if (o === 1) {
      x0 = pick(rng, [-2, -1, 1, 2]); const sl = splitAt(T0, 1, x0); if (sl.k === 0) return null; y = valueOf(polyFrom(T0), 1, x0);
      if (Math.abs(y) > 20) return null;
      sentence = (nm) => (y === 0 ? `Der Graph von ${nm} hat an der Stelle x = ${fmt(x0)} eine waagerechte Tangente.` : `Der Graph von ${nm} hat an der Stelle x = ${fmt(x0)} die Steigung ${fmt(y)}.`); kind = "steigung";
    } else {
      // Wendestelle: Parameter aus f″(w) = 0
      const w = pick(rng, [-2, -1, 1, 2]); const sl = splitAt(T0, 2, w); if (sl.k === 0) return null;
      const need = -sl.n / sl.k; // gewünschter Parameterwert
      if (!Number.isInteger(need) || need === 0 || Math.abs(need) > 9) return null;
      T0.t = need; x0 = w; y = 0;
      sentence = (nm) => `Der Graph von ${nm} hat bei x = ${fmt(w)} eine Wendestelle.`; kind = "wende";
    }
    if (o !== 2 && splitAt(T0, o, x0).k === 0) return null;
    { const sp = splitAt(T0, o, x0); if (sp.n === 0 && Math.abs(sp.k) === 1) return null; }
    return { T: T0, x0, y, sentence, kind };
  });
}

def("steckbrief-parameter-anpassen", (level, rng) => {
  const name = fname(rng);
  const o = (level - 1) as 0 | 1 | 2;
  const { T, x0, y, sentence, kind } = paramTask(rng, o, name);
  const p = T.p;
  const f = polyFrom(T);
  const head: Content = { t: "math", tex: `${name}(x)=${termTex(T)}` };
  const stmt = sentence(name);
  const eqAns = eqSym(T, o, x0, y);
  const equationStep = (derived: boolean): Step => {
    const mistakes: NonNullable<EquationGap["mistakes"]> = [];
    const sh = splitAt(T, o, x0);
    const addEq = (eq: string, message: string, why: string, short: string) => { if (okEq(eq, eqAns) && !mistakes.some((m) => !okEq(eq, m.equation))) mistakes.push({ equation: eq, message, why, next: "Setze die Stelle ein und fasse die Zahlen zusammen; der Parameter bleibt stehen.", row: 0, short }); };
    if (o >= 1) addEq(eqSym(T, o - 1, x0, y), `Die Bedingung betrifft ${name}${sub(o)}, nicht ${name}${sub(o - 1)}.`, o === 1 ? "Eine Steigung gehört zur ersten Ableitung." : "Eine Wendestelle gehört zur zweiten Ableitung.", "Die richtige Ableitung benutzen.");
    if (y !== 0) addEq(eqSym(T, o, x0, -y), "Prüfe das Vorzeichen der Zahl aus der Angabe.", "Der Wert steht in der Aufgabe mit Vorzeichen.", "Vorzeichen der Angabe.");
    addEq(`${sh.n === 0 ? "" : String(sh.n)}${(-sh.k < 0 ? "-" : sh.n === 0 ? "" : "+")}${Math.abs(sh.k) === 1 ? "" : String(Math.abs(sh.k))}${p}=${String(y)}`, "Prüfe das Vorzeichen des Parameter-Gliedes beim Einsetzen.", "Beim Einsetzen negativer Stellen kann sich das Vorzeichen des Parameter-Gliedes ändern.", "Vorzeichen beim Einsetzen.");
    const intro = derived ? [{ t: "math", tex: `${name}${prime(o)}(x)=${termTex(T, o)}` } as Content] : [head];
    const base = step("Stelle die Gleichung für den Parameter auf.", [...intro, text(stmt), text("Gleichung: ", { gap: "equation", answer: eqAns, vars: [p], form: "model", ...(mistakes.length ? { mistakes } : {}) })],
      o === 0 ? `Setze den Punkt (${fmt(x0)} | ${fmt(y)}) in ${name}(x) ein: Welcher Term mit ${p} bleibt stehen?` : `Setze ${fmt(x0)} in ${name}${sub(o)} ein: Welcher Term mit ${p} bleibt stehen?`,
      eqAns.replace("=", " = ").replace(/-/g, "−"),
      [wl("Einsetzen", `Setze x = ${fmt(x0)} in ${name}${sub(o)} ein.`, `${name}${prime(o)}(${txf(x0)})=${subTexSym(T, o, x0)}`), wl("Zusammenfassen", "Fasse die Zahlen zusammen.", eqTexSym(T, o, x0, y))]);
    const r = paramEqRetry(T, o, x0);
    return r ? { ...base, hintRetry: r } : base;
  };
  const steps: Step[] = [];
  if (o >= 1) {
    const base = step(`Bilde die Ableitung ${name}${sub(o)}.`, [head, text(stmt), text(`${name}${sub(o)}(x) = `, tg(termInput(T, o), [p, "x"], { mistakes: symMistakes(T, o) }))],
      `${name} hat den Grad ${T.cs.length - 1}. Leite jeden Summanden einzeln ab; ${p} bleibt wie eine Zahl stehen.`, `${name}${sub(o)}(x) = ${termInput(T, o).replace(/-/g, "−")}`,
      [wl("Regel", "Hochzahl nach vorn, dann um 1 senken; der Parameter bleibt stehen.", rule()), wl("Ableiten", "Jeder Summand wird einzeln abgeleitet.", `\\begin{aligned}${name}(x)&=${termTex(T)}\\\\${name}${prime(o)}(x)&=${termTex(T, o)}\\end{aligned}`)]);
    const r = paramDerRetry(T, o);
    steps.push(r ? { ...base, hintRetry: r } : base);
  }
  steps.push(equationStep(o >= 1));
  const sol = T.t;
  const sp = splitAt(T, o, x0);
  const solHint = sp.n === 0
    ? `Vor ${p} steht der Faktor ${fmt(Math.abs(sp.k))}. Durch welche Zahl teilst du beide Seiten?`
    : `In der Gleichung steht vor ${p} der Faktor ${fmt(Math.abs(sp.k))}. Welchen Summanden ohne ${p} bringst du zuerst auf die andere Seite?`;
  const solBase = step(`Berechne ${p}.`, [{ t: "math", tex: eqTexSym(T, o, x0, y) }, text(`${p} = `, nn(sol, [mis(-sol, "Löse die Gleichung nach dem Parameter auf und achte auf die Vorzeichen.", "Beim Umstellen wechselt ein Summand mit der Seite das Vorzeichen.", "Bringe die Zahlen auf die rechte Seite und teile durch den Faktor vor dem Parameter.", 0, "Vorzeichen beim Umstellen.")].filter((m) => m.value !== sol && sol !== 0)))],
    solHint, `${p} = ${fmt(sol)}`,
    [wl("Gleichung", "Löse die Gleichung nach dem Parameter.", eqTexSym(T, o, x0, y)), wl("Ergebnis", `${p} = ${fmt(sol)}`, `${p}=${txf(sol)}`)]);
  const solRetry = paramSolRetry(T, o, x0, y);
  steps.push(solRetry ? { ...solBase, hintRetry: solRetry } : solBase);
  if (o === 0) {
    const fnBase = step(`Gib die Funktion ${name} an.`, [head, text(`${name}(x) = `, tfPoly(f, { mistakes: [] }))], `Setze ${p} = ${fmt(sol)} in $${name}(x)=${termTex(T)}$ ein.`, `${name}(x) = ${polyPlain(f)}`,
      [wl("Einsetzen", `Setze ${p} = ${fmt(sol)} ein.`, `${name}(x)=${termTex({ ...T, cs: T.cs.map((c) => (c === "p" ? ("p" as Cf) : c)) }).replace(new RegExp(T.p, "g"), `\\left(${txf(sol)}\\right)`)}`), wl("Ergebnis", `${name}(x) = ${polyPlain(f)}`, `${name}(x)=${polyT(f)}`)]);
    const fnRetry = paramFnRetry(T, sol);
    steps.push(fnRetry ? { ...fnBase, hintRetry: fnRetry } : fnBase);
  } else {
    // Stufe 2: Probe der Steigung; Stufe 3: Wert an der Wendestelle
    const v = valueOf(f, 0, x0);
    steps.push(step(o === 2 ? `Bestimme den Wendepunkt.` : `Berechne den Funktionswert an der Stelle ${fmt(x0)}.`, [{ t: "math", tex: `${name}(x)=${polyT(f)}` }, text(o === 2 ? `Wendepunkt W(${fmt(x0)} | ` : `${name}(${fmt(x0)}) = `, nn(v, [mis(-v, "Setze die Stelle in den Funktionsterm ein und achte auf die Vorzeichen.", "Beim Einsetzen negativer Zahlen geht leicht ein Vorzeichen verloren.", "Rechne mit Klammern.", 0, "Vorzeichen beim Einsetzen.")].filter((m) => m.value !== v && v !== 0)), o === 2 ? ")" : "")],
      `Setze ${fmt(x0)} in ${name}(x) ein. Was ist ${name}(${fmt(x0)})?`, o === 2 ? `W(${fmt(x0)} | ${fmt(v)})` : `${name}(${fmt(x0)}) = ${fmt(v)}`,
      [wl("Einsetzen", `Setze x = ${fmt(x0)} ein.`, `${name}(${txf(x0)})=${polyT(f).replace(/x/g, `\\left(${txf(x0)}\\right)`)}`), wl("Ergebnis", `Der Wert ist ${fmt(v)}.`, `${name}(${txf(x0)})=${txf(v)}`)]));
  }
  return { context: `parameter ${kind} ${p}`, steps };
});

// ===========================================================================
// steckbrief-system-deuten

const NUMS = (v: number) => (v < 0 ? `−${fmt(-v)}` : fmt(v));
/** Zahlenschema als Formel: a b c d | y mit Kopfzeile */
function schemaTex(an: Ansatz, rows: { c: number[]; r: number }[]): MathContent {
  const n = an.exps.length;
  const head = an.L.map((l) => l).join(" & ") + " & ";
  const body = rows.map((row) => row.c.map((v) => txf(v)).join(" & ") + " & " + txf(row.r)).join(" \\\\ ");
  return { t: "math", tex: `\\left(\\begin{array}{${"c".repeat(n)}|c} ${head} \\\\ \\hline ${body} \\end{array}\\right)` };
}
const rowStr = (row: { c: number[]; r: number }) => `${row.c.map(NUMS).join("   ")}  |  ${NUMS(row.r)}`;

function nearMiss(c: Cond): Cond[] {
  const out: Cond[] = [];
  if (c.x !== 0) out.push(cond(c.o, -c.x, c.y));
  if (c.o > 0) out.push(cond((c.o - 1) as 0 | 1, c.x, c.y));
  if (c.o < 2) out.push(cond((c.o + 1) as 1 | 2, c.x, c.y));
  if (c.o === 0 && c.y !== c.x && c.y !== 0) out.push(cond(0, c.y, c.x));
  return out;
}
function nearMessage(right: Cond, wrong: Cond): { message: string; why: string; next: string; short: string } {
  if (wrong.o === right.o && wrong.x === -right.x) return right.o === 0 ? { message: "Die Vorzeichen der Zahlen verraten die Stelle: ungerade Hochzahlen behalten das Vorzeichen von x.", why: "Die Zahlen links sind Potenzen der Stelle x: x³, x², x, 1 (bei f). Ihre Vorzeichen zeigen, ob x positiv oder negativ ist.", next: "Prüfe, ob x² und x³ in der Zeile gleiche oder verschiedene Vorzeichen haben.", short: "Vorzeichen der Potenzen deuten." } : { message: "Das Vorzeichen der Zahl vor b bzw. c verrät die Stelle.", why: right.o === 1 ? "In f′ steht vor b der Faktor 2x: sein Vorzeichen ist das Vorzeichen von x." : "In f″ steht vor a der Faktor 6x: sein Vorzeichen ist das Vorzeichen von x.", next: "Vergleiche das Vorzeichen des Faktors mit x.", short: "Vorzeichen der Stelle." };
  if (wrong.o !== right.o) return { message: "Die Zahlen gehören zu einer anderen Ableitung.", why: "Bei f stehen die Potenzen x³, x², x, 1; bei f′ die Faktoren 3x², 2x, 1, 0; bei f″ die Faktoren 6x, 2, 0, 0.", next: "Vergleiche die Zeile mit den Faktoren von f, f′ und f″: Welche Spalten sind 0?", short: "Ableitungsordnung erkennen." };
  return { message: "Die Zahl rechts ist der Funktionswert, nicht die Stelle.", why: "Rechts vom Strich steht y; die Stelle ergibt sich aus den Zahlen links.", next: "Welche Zahl gehört zur Stelle, welche zum Wert?", short: "Stelle und Wert unterscheiden." };
}

/** Zeile ungekürzt: Faktoren aus dem Ableiten stehen so da, wie sie entstehen */
const rawRow = (an: Ansatz, c: Cond) => ({ c: coefRow(an, c), r: c.y });

def("steckbrief-system-deuten", (level, rng) => {
  const name = fname(rng);
  if (level === 1) {
    const an = mkAnsatz(pick(rng, [[3, 2, 1, 0], [3, 2, 1, 0], [2, 1, 0]]));
    const x = pick(rng, [-3, -2, -1, 1, 2, 3]); const y = pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8]);
    const c = cond(0, x, y);
    const row = rawRow(an, c);
    const opts = nearMiss(c).filter((w) => !(w.o === 0 && w.x === c.x && w.y === c.y));
    const wrong: Opt[] = sample(rng, opts, Math.min(3, opts.length)).map((w) => ({ text: condText(name, w), ...nearMessage(c, w), row: 1 }));
    const s1 = step("Welche Bedingung gehört zur Zeile?", [{ t: "math", tex: `${name}(x)=${ansatzTexOf(an)}` }, schemaTex(an, [row]), pickOne(rng, { text: condText(name, c) }, wrong)],
      `Vergleiche die ${an.exps.length} Zahlen links vom Strich mit den Potenzen der Stelle. Welche Stelle passt?`, condText(name, c),
      [wl("Zahlen lesen", "Die Zahlen links sind x hoch die Hochzahl der Spalte: Daraus ergibt sich die Stelle.", rowTex(row.c, row.r, an.L)), wl("Bedingung", `Zur Stelle ${fmt(x)} gehört der Funktionswert ${fmt(y)}.`, condTex(name, c))]);
    const deg = Math.max(...an.exps);
    const s2 = step("Welchen Grad hat der Ansatz?", [schemaTex(an, [row]), pickFixed([2, 3, 4].map((g) => (g === deg ? { text: `Grad ${g}` } : { text: `Grad ${g}`, message: "Zähle die Spalten: Jede Spalte gehört zu einem Koeffizienten.", why: "Zum Grad n gehören n + 1 Koeffizienten, also n + 1 Spalten.", next: "Zähle die Spalten links vom Strich und ziehe 1 ab.", row: 0, short: "Spalten zählen." })), deg - 2)],
      `Das Schema hat ${an.exps.length} Spalten. Welcher Grad gehört dazu?`, `Grad ${deg}`, [wl("Spalten zählen", `Das Schema hat ${an.exps.length} Spalten.`), wl("Grad", `Bei ${an.exps.length} Koeffizienten ist der Grad ${deg}.`)]);
    return { context: `system-deuten 1 grad ${deg}`, steps: [s1, s2] };
  }
  if (level === 2) {
    const an = mkAnsatz(pick(rng, [[3, 2, 1, 0], [3, 2, 1, 0], [3, 2, 1, 0], [2, 1, 0]]));
    const conds = retry(() => {
      const list: Cond[] = [];
      while (list.length < 3) {
        const o = pick(rng, [0, 0, 1, 1, 2]) as 0 | 1 | 2;
        const x = pick(rng, [-2, -1, 1, 2, 3]);
        const y = o === 0 ? pick(rng, [-6, -4, -3, -2, 2, 3, 4, 5, 7]) : pick(rng, [0, 0, -3, 2, 4, -6]);
        if (!list.some((c) => c.o === o && c.x === x)) list.push(cond(o, x, y));
      }
      return new Set(list.map((c) => rawRow(an, c).c.join())).size === 3 && list.some((c) => c.o === 0) ? list : null;
    });
    const rows = conds.map((c) => rawRow(an, c));
    const wrongPool: Cond[] = conds.slice(0, 2).flatMap((c) => sample(rng, nearMiss(c), 1)).filter((w) => !conds.some((c) => c.o === w.o && c.x === w.x && c.y === w.y));
    const rightAll = shuffle(rng, [...conds, ...wrongPool.filter((w, i, arr) => arr.findIndex((v) => condText(name, v) === condText(name, w)) === i && !conds.some((c) => condText(name, c) === condText(name, w))).slice(0, 2)]);
    const left = rows.map((r) => rowStr(r));
    const rightText = rightAll.map((c) => condText(name, c));
    const answer = conds.map((c) => rightAll.indexOf(c));
    const ms: { left: number; right: number; message: string; why: string; next: string; row: number; short: string }[] = [];
    conds.forEach((c, i) => rightAll.forEach((w, j) => { if (!conds.includes(w) && nearMiss(c).some((nm) => nm.o === w.o && nm.x === w.x && nm.y === w.y)) ms.push({ left: i, right: j, ...nearMessage(c, w), row: 1 }); }));
    const s1 = step("Ordne jeder Zeile ihre Bedingung zu.", [{ t: "math", tex: `${name}(x)=${ansatzTexOf(an)}` }, schemaTex(an, rows), { t: "match", left, right: rightText, answer, ...(ms.length ? { mistakes: ms } : {}) }],
      `Ordne die ${conds.length} Zeilen den Ableitungen zu: Woran erkennst du ${[...new Set(conds.map((c) => c.o))].sort().map((o) => `${name}${prime(o)}`).join(" und ")}?`, conds.map((c, i) => `${ROMAN[i]}: ${condText(name, c)}`).join("; "),
      [wl("Ableitungen", "Die Spalten gehören zu a, b, c, … Bei f stehen die Potenzen von x, bei f′ und f″ die Faktoren aus dem Ableiten.", `\\begin{aligned}${name}(x)&=${ansatzTexOf(an)}\\\\${name}'(x)&=${derTex(an, 1)}\\\\${name}''(x)&=${derTex(an, 2)}\\end{aligned}`),
        wl("Zuordnen", "Jede Zeile gehört zu genau einer Bedingung.", undefined, conds.map((c, i) => `${rowStr(rows[i])}  ⇒  ${condText(name, c)}`))]);
    return { context: `system-deuten 2 ${conds.map((c) => c.o).join("")}`, steps: [s1] };
  }
  // Stufe 3: zwei Ableitungszeilen, Stelle aus den Faktoren erschließen
  const an = mkAnsatz([3, 2, 1, 0]);
  const [o1, o2] = pick(rng, [[1, 2], [2, 1], [1, 1]] as const);
  const mkc = (o: 1 | 2): Cond => { const x = pick(rng, [-3, -2, -1, 1, 2, 3]); return cond(o, x, o === 1 ? pick(rng, [0, 0, 0, -3, 6]) : 0); };
  const c1 = mkc(o1), c2 = retry(() => { const c = mkc(o2); return c.x === c1.x ? null : c; });
  const rowOf = (c: Cond) => rawRow(an, c);
  const wordOf = (c: Cond) => (c.o === 1 && c.y === 0 ? `Extremstelle bei x = ${fmt(c.x)}` : c.o === 2 ? `Wendestelle bei x = ${fmt(c.x)}` : `Steigung ${fmt(c.y)} bei x = ${fmt(c.x)}`);
  const choiceFor = (c: Cond, label: string): Step => {
    const row = rowOf(c);
    const nums = row.c.filter((v) => v !== 0).map(NUMS);
    const numTxt = nums.length > 1 ? `${nums.slice(0, -1).join(", ")} und ${nums[nums.length - 1]}` : nums[0] ?? "";
    const wrong: Opt[] = nearMiss(c).filter((w) => !(w.o === c.o && w.x === c.x && w.y === c.y)).map((w) => ({ text: condText(name, w), ...nearMessage(c, w), row: 1 }));
    const wrongMore: Opt[] = c.o === 1 ? [{ text: condText(name, cond(1, c.x, c.y === 0 ? 1 : 0)), message: "Die Zahl rechts vom Strich ist der Wert der Ableitung.", why: "Rechts steht, welchen Wert f′ an der Stelle haben soll.", next: "Lies die Zahl rechts vom Strich ab.", row: 1, short: "Zahl rechts beachten." }] : [];
    return step(`Welche Bedingung gehört zur ${label} Zeile?`, [{ t: "math", tex: `${name}(x)=${ansatzTexOf(an)}` }, schemaTex(an, [row]), pickOne(rng, { text: condText(name, c) }, sample(rng, [...wrong, ...wrongMore], Math.min(4, wrong.length + wrongMore.length)))],
      `Vergleiche ${numTxt} mit den Faktoren von ${name}, ${name}′ und ${name}″: Zu welcher Ableitung passen sie?`, condText(name, c),
      [wl("Ableitung", c.o === 1 ? "Die Zeile gehört zu den Faktoren 3x², 2x, 1 von f′." : "Die Zeile gehört zu den Faktoren 6x, 2 von f″.", `${name}${prime(c.o)}(x)=${derTex(an, c.o)}`),
        wl("Stelle", `Aus den Zahlen der Zeile ergibt sich x = ${fmt(c.x)}.`, c.o === 1 ? `3x^{2}=${txf(3 * c.x * c.x)},\\; 2x=${txf(2 * c.x)}` : `6x=${txf(6 * c.x)}`),
        wl("Bedingung", condText(name, c), condTex(name, c))]);
  };
  const s1 = choiceFor(c1, "ersten"), s2 = choiceFor(c2, "zweiten");
  const truth = `${wordOf(c1)} und ${wordOf(c2)}`;
  const swapW = (c: Cond) => (c.o === 1 ? wordOf(cond(2, c.x, 0)) : wordOf(cond(1, c.x, 0)));
  const sets = [
    { text: `${swapW(c1)} und ${wordOf(c2)}`, message: "Prüfe, welche Ableitung zu welcher Zeile gehört.", why: "Die Zeile von f′ führt zu einer Extremstelle (Steigung 0), die von f″ zu einer Wendestelle.", next: "Welche Ableitung gehört zu welcher Zeile?", row: 1, short: "Extrem- und Wendestelle unterscheiden." },
    { text: `${wordOf(c1)} und ${swapW(c2)}`, message: "Prüfe, welche Ableitung zu welcher Zeile gehört.", why: "Die Zeile von f′ führt zu einer Extremstelle (Steigung 0), die von f″ zu einer Wendestelle.", next: "Welche Ableitung gehört zu welcher Zeile?", row: 1, short: "Extrem- und Wendestelle unterscheiden." },
    { text: `${wordOf(cond(c1.o as 1 | 2, -c1.x, c1.y))} und ${wordOf(c2)}`, message: "Prüfe das Vorzeichen der Stelle.", why: "Die Vorzeichen der Zahlen verraten, ob x positiv oder negativ ist.", next: "Vergleiche das Vorzeichen der Zahl vor 2x bzw. 6x mit dem Faktor.", row: 1, short: "Vorzeichen der Stelle." },
  ].filter((o, i, a) => o.text !== truth && a.findIndex((p2) => p2.text === o.text) === i && new Set(o.text.split(" und ").map((h) => h.replace(/ bei x = .*/, ""))).size === 2);
  const s3 = step("Welche Aussage über den Graphen folgt?", [schemaTex(an, [rowOf(c1), rowOf(c2)]), pickOne(rng, { text: truth }, sets)],
    `Verbinde die beiden Ergebnisse für x = ${fmt(c1.x)} und x = ${fmt(c2.x)}.`, truth, [wl("Zeile 1", wordOf(c1)), wl("Zeile 2", wordOf(c2))]);
  return { context: `system-deuten 3 ${c1.o}${c2.o}`, steps: [s1, s2, s3] };
});

// ===========================================================================
// steckbrief-sachkontext (Parabeln im Sachzusammenhang, alle Größen in m)

const term3 = (v: number) => isTerminating(v, 3);
const tx1 = (v: number) => fmt(v);
/** Lösungsweg-Zeile „Bedingung mit Einheit“: Angabe in m, dann Einsetzen */
const sachCond = (name: string, an: Ansatz, c: Cond, title: string): ReturnType<typeof wl> => condWorked(name, an, c, title, "x", false, "m");

interface SachCtx { key: string; start: string; text: (nm: string, v: Record<string, number>) => string; what: string }
const QUELLEN: (SachCtx & { h0: number[]; p: number[]; d: number[] })[] = [
  { key: "fontaene", start: "der Düse", what: "Der Strahl", h0: [0.5, 1], p: [1, 2], d: [1, 1.5, 2, 3], text: (_n, v) => `Der Wasserstrahl einer Fontäne verlässt die Düse in ${tx1(v.h0)} m Höhe. In ${tx1(v.p)} m waagerechter Entfernung von der Düse erreicht er mit ${tx1(v.h1)} m seinen höchsten Punkt.` },
  { key: "schlauch", start: "dem Schlauchende", what: "Der Strahl", h0: [1, 1.2], p: [2, 5], d: [0.5, 1, 1.5], text: (_n, v) => `Der Wasserstrahl aus einem Gartenschlauch tritt in ${tx1(v.h0)} m Höhe aus. Seinen höchsten Punkt erreicht er in ${tx1(v.p)} m Entfernung in ${tx1(v.h1)} m Höhe.` },
  { key: "sprenger", start: "dem Sprenger", what: "Der Strahl", h0: [0.3, 0.5], p: [1, 2, 5], d: [0.5, 1, 1.5], text: (_n, v) => `Das Wasser eines Rasensprengers tritt in ${tx1(v.h0)} m Höhe aus. In ${tx1(v.p)} m Entfernung hat der Strahl seinen höchsten Punkt in ${tx1(v.h1)} m Höhe.` },
  { key: "brunnen", start: "der Düse", what: "Der Strahl", h0: [0.5, 1], p: [2], d: [1, 2, 3, 4], text: (_n, v) => `Ein Springbrunnen im Park wirft das Wasser aus einer Düse in ${tx1(v.h0)} m Höhe. In ${tx1(v.p)} m Entfernung erreicht der Strahl mit ${tx1(v.h1)} m den höchsten Punkt.` },
  { key: "spritze", start: "dem Rohr", what: "Der Löschstrahl", h0: [1, 1.5], p: [5, 10], d: [1, 2, 3], text: (_n, v) => `Der Strahl einer Feuerwehrspritze verlässt das Rohr in ${tx1(v.h0)} m Höhe und erreicht in ${tx1(v.p)} m Entfernung mit ${tx1(v.h1)} m seinen höchsten Punkt.` },
];
interface WurfCtx { key: string; c: number[]; w: number[]; a: number[]; text: (v: Record<string, number>) => string; what: string }
const WUERFE: WurfCtx[] = [
  { key: "kugel", c: [2], w: [14, 16, 18, 20, 22], a: [-0.05, -0.04, -0.06, -0.08], what: "Die Kugel", text: (v) => `Beim Kugelstoßen verlässt die Kugel die Hand in ${tx1(v.c)} m Höhe und landet ${tx1(v.w)} m entfernt auf dem Boden. In ${tx1(v.m)} m Entfernung ist sie ${tx1(v.H)} m hoch.` },
  { key: "speer", c: [2], w: [40, 50, 60, 70], a: [-0.01, -0.02, -0.008, -0.01], what: "Der Speer", text: (v) => `Ein Speer wird aus ${tx1(v.c)} m Höhe abgeworfen und landet ${tx1(v.w)} m entfernt auf dem Boden. In ${tx1(v.m)} m Entfernung fliegt er ${tx1(v.H)} m hoch.` },
  { key: "fussball", c: [0], w: [20, 25, 30, 40], a: [-0.01, -0.02, -0.016, -0.008], what: "Der Ball", text: (v) => `Ein Fußball wird vom Boden abgeschossen und landet ${tx1(v.w)} m entfernt. In ${tx1(v.m)} m Entfernung ist er ${tx1(v.H)} m hoch.` },
  { key: "golf", c: [0], w: [100, 120, 150], a: [-0.004, -0.005, -0.003], what: "Der Golfball", text: (v) => `Ein Golfball wird vom Boden abgeschlagen und landet ${tx1(v.w)} m entfernt. In ${tx1(v.m)} m Entfernung ist er ${tx1(v.H)} m hoch.` },
];
interface BogenCtx { key: string; r: number[]; H: number[]; text: (r: number, H: number) => string; what: string; ask: string }
const BOEGEN: BogenCtx[] = [
  { key: "bruecke", r: [20, 25, 40, 50], H: [5, 8, 10, 12, 15, 16, 20, 24, 25], what: "Der Brückenbogen", ask: "über dem Wasser", text: (r, H) => `Der Bogen einer Brücke ist parabelförmig. Er ist ${tx1(2 * r)} m breit und an der höchsten Stelle ${tx1(H)} m hoch. Der Ursprung liegt in der Mitte der Wasserlinie.` },
  { key: "tunnel", r: [4, 5, 6], H: [4, 5, 6], what: "Der Tunnel", ask: "über der Fahrbahn", text: (r, H) => `Der Querschnitt eines Tunnels ist parabelförmig. Er ist ${tx1(2 * r)} m breit und in der Mitte ${tx1(H)} m hoch. Der Ursprung liegt in der Mitte der Fahrbahn.` },
  { key: "tor", r: [1.5, 2, 2.5], H: [3, 3.5, 4], what: "Das Tor", ask: "über dem Boden", text: (r, H) => `Ein Torbogen ist parabelförmig. Er ist ${tx1(2 * r)} m breit und in der Mitte ${tx1(H)} m hoch. Der Ursprung liegt in der Mitte am Boden.` },
  { key: "gewaechshaus", r: [3, 4], H: [3, 4, 4.5], what: "Das Gewächshaus", ask: "über dem Boden", text: (r, H) => `Der Querschnitt eines Gewächshauses ist parabelförmig. Es ist ${tx1(2 * r)} m breit und in der Mitte ${tx1(H)} m hoch. Der Ursprung liegt in der Mitte am Boden.` },
  { key: "halle", r: [10, 12.5, 15], H: [8, 10, 12], what: "Die Halle", ask: "über dem Hallenboden", text: (r, H) => `Das Dach einer Halle hat einen parabelförmigen Querschnitt. Die Halle ist ${tx1(2 * r)} m breit und in der Mitte ${tx1(H)} m hoch. Der Ursprung liegt in der Mitte am Hallenboden.` },
  { key: "durchfahrt", r: [2, 2.5, 3], H: [3, 4, 5], what: "Die Durchfahrt", ask: "über der Straße", text: (r, H) => `Die Durchfahrt eines Stadttors ist parabelförmig. Sie ist ${tx1(2 * r)} m breit und in der Mitte ${tx1(H)} m hoch. Der Ursprung liegt in der Mitte der Straße.` },
];
// Sachskizzen (Phase 2, keyless): Punkte mit den Namen aus dem Text (Austritt, Abwurf …), ohne Zahlen an Austritt, Scheitel, Lande- und Messpunkt; das Koordinatensystem erst im Lösungsweg,
// wo seine Lage gefragt ist (Stufen 1 und 2)
/** Wurfbahn maßstäblich (Abwurf bei x = 0); flache Bahnen überhöht – das steht dann im Bild */
function wurfBahn(start: number, apex: [number, number], o: Omit<ThrowOpts, "size">): SketchContent {
  const [ax, ay] = apex, land = ax + Math.sqrt(ay / ((ay - start) / ax ** 2));
  const f = ay / land >= 0.3 ? 1 : Math.min(5, Math.ceil(0.45 / (ay / land)));
  const sk = throwPath({ ...o, size: { start: start * f, apex: [ax, ay * f] } });
  return f === 1 ? sk : { ...sk, items: [...sk.items, { k: "text", at: [sk.width - 0.1, sk.height - 0.05], text: `Höhe ${f}-fach überhöht`, place: "sw", color: "muted" }] };
}
/** Parabelbogen mit Breite und Höhe; Brücke: Bogen über der Wasserlinie; außerhalb des zeichenbaren Seitenverhältnisses mit Hinweis */
function bogenSkizze(key: string, span: number, rise: number, links: boolean): Content {
  const r = (6.8 * rise) / span, scaled = r >= 0.9 && r <= 6;
  const sk = arch({ kind: "hall", size: [span, rise], span: `${fmt(span)} m`, rise: `${fmt(rise)} m`, axes: links ? "foot" : "center", axisLabels: ["x", "y"], origin: "O", vertex: "S" });
  // Achsen am linken Fußpunkt: Der Höhenpfeil rückt weiter nach rechts, sonst säße „x“ der Achse an seiner Pfeilspitze
  const shift = links ? 0.8 : 0;
  const items: SketchItem[] = sk.items.map((it) => (key === "bruecke" && it.k === "ground" ? { k: "level", y: it.from[1], water: true }
    : shift && it.k === "dim" && it.color === "coral" ? { ...it, offset: (it.offset ?? 0) - shift }
    : shift && it.k === "ground" ? { ...it, to: [it.to[0] + shift, it.to[1]] as Pt } : it));
  if (!scaled) items.push({ k: "text", at: [0.2, sk.height - 0.1], text: "nicht maßstäblich", place: "se", color: "muted" });
  return keyless({ ...sk, width: sk.width + shift, items });
}
const koord = (rng: Rng, correct: string, wrongs: [string, string][]): Content => pickOne(rng, { text: correct }, wrongs.map(([t, m]) => ({ text: t, message: m, why: "Für einfache Bedingungen sollte ein bekannter Punkt auf der y-Achse liegen und die Höhen über dem Boden direkt ablesbar sein.", next: "Welche Lage des Ursprungs macht die Angaben der Aufgabe zu einfachen Gleichungen?", row: 0, short: "Ursprung günstig wählen." })));

def("steckbrief-sachkontext", (level, rng) => {
  const probe = (name: string, f: Poly, conds: Cond[]) => probeWorked(name, f, conds);
  const coefNN = (an: Ansatz, f: Poly) => an.exps.map((e) => f[e] ?? 0);
  const retryOf = (st: Step, r?: string): Step => (r ? { ...st, hintRetry: r } : st);
  if (level === 1) {
    const ctx = pick(rng, QUELLEN);
    const par = retry(() => {
      const h0 = pick(rng, ctx.h0), p = pick(rng, ctx.p), d = pick(rng, ctx.d);
      const a = -d / (p * p);
      return term3(a) && term3(2 * d / p) ? { h0, p, d, a, h1: r6(h0 + d) } : null;
    });
    const name = "f";
    const an = mkAnsatz([2, 1, 0]);
    const f = trim([par.h0, r6(-2 * par.a * par.p), par.a]);
    const conds = [cond(0, 0, par.h0), cond(0, par.p, par.h1), cond(1, par.p, 0)];
    const labels = [`Austritt: f(0) = ${fmt(par.h0)} (m)`, `höchster Punkt: f(${fmt(par.p)}) = ${fmt(par.h1)} (m)`, `der höchste Punkt hat die Steigung 0`];
    const S: Steck = { name, an, f, conds, sentence: ctx.text(name, { ...par }), labels, hints: [HINT0, HINT0, HINT1X] };
    const jet = (axes: boolean) => keyless(wurfBahn(par.h0, [par.p, par.h1], { variant: ctx.key === "fontaene" || ctx.key === "brunnen" ? "fountain" : "ball", start: "Austritt", apex: "höchster Punkt", ...(axes ? { axes: ["x", "f(x)"] as [string, string] } : {}) }));
    const s1 = step("Lege das Koordinatensystem so fest, dass der Austritt auf der y-Achse liegt.", [koord(rng, `Der Ursprung liegt am Boden direkt unter ${ctx.start}.`, [["Der Ursprung liegt im höchsten Punkt des Strahls.", "Dann liegt der Austritt bei negativem x und f(0) ist nicht mehr die Austrittshöhe."], ["Der Ursprung liegt dort, wo das Wasser auf den Boden trifft.", "Diese Stelle ist in der Aufgabe nicht angegeben."]])],
      `Der Austritt liegt in ${fmt(par.h0)} m Höhe. Wohin legst du den Ursprung?`, "Ursprung am Boden unter dem Austritt",
      [wl("Koordinaten", "x ist die waagerechte Entfernung, f(x) die Höhe über dem Boden, beides in m.", "x\\text{ in m},\\; f(x)\\text{ in m}"), { ...wl("Wahl", `Der Austritt liegt bei (0 | ${fmt(par.h0)}).`, `A\\left(0\\mid ${txf(par.h0)}\\right)\\,\\text{m}`), show: [jet(true)] }]);
    const eqs = [text(`${ROMAN[0]}: ${labels[0]}   `, eqGap(eqAnswer(an, conds[0]), eqMistakes(an, conds[0], name, 1))), text(`${ROMAN[1]}: ${labels[1]}   `, eqGap(eqAnswer(an, conds[1]), eqMistakes(an, conds[1], name, 2))), text(`${ROMAN[2]}: ${labels[2]}   `, eqGap(eqAnswer(an, conds[2]), eqMistakes(an, conds[2], name, 3)))];
    const s2 = step("Stelle die Gleichungen für die Koeffizienten auf.", [{ t: "math", tex: `f(x)=ax^{2}+bx+c\\qquad f'(x)=2ax+b` }, ...eqs], `Der Austritt liegt bei (0 | ${fmt(par.h0)}) m. Welche Punkte und Steigungen stehen sonst im Text?`, conds.map((c, i) => `${ROMAN[i]}: ${eqText(an, c)}`).join("; "),
      [ansatzWorked(name, an, 1), sachCond(name, an, conds[0], "Austritt"), sachCond(name, an, conds[1], "höchster Punkt"), sachCond(name, an, conds[2], "Steigung 0")]);
    const rows = gaussRows(an, conds);
    const gw = gaussWorked(an.L, rows);
    const cf = coefNN(an, f);
    const s3 = step("Löse das Gleichungssystem.", [chainRows(an, conds.map((c) => ({ c: coefRow(an, c), r: c.y }))), text(...coefFieldsStep(an, cf, cf.map((_, i) => coefMistakes(cf, i, gw.lines.length))))], "Von den 3 Gleichungen enthält eine nur c. Setze c in die anderen ein.", an.L.map((l, i) => `${l} = ${fmt(cf[i])}`).join(", "), [...gw.lines, probe(name, f, conds)]);
    const s4 = step("Gib die Funktion an.", [text("f(x) = ", tfPoly(f, { mistakes: [] })), text("(x und f(x) in m)")], `Setze a, b und c in den Ansatz ein. Prüfe mit dem Austritt (0 | ${fmt(par.h0)}).`, `f(x) = ${polyPlain(f)}`, [funcWorked(name, an, f), wl("Einheit", "x und f(x) sind Längen in m.", "x\\text{ in m},\\; f(x)\\text{ in m}")]);
    const xq = retry(() => { const v = pick(rng, [par.p / 2, par.p * 1.5, par.p * 2, par.p / 4]); return v > 0 && v !== par.p && term3(v) && term3(valueOf(f, 0, v)) ? v : null; });
    const hq = valueOf(f, 0, xq);
    const s5 = step("Beantworte die Frage.", [text(`${ctx.what} ist in ${fmt(xq)} m Entfernung `, nn(hq, [mis(par.h1, "Das ist die Höhe des höchsten Punktes, nicht die Höhe an der gefragten Stelle.", "Die Höhe hängt von der Entfernung ab: Setze die gefragte Entfernung für x ein.", "Berechne f(x) für die gefragte Entfernung.", 0, "f an der gefragten Stelle berechnen.")].filter((m) => m.value !== hq), { unit: "m" }), " hoch.")],
      `Setze x = ${fmt(xq)} m in die Funktionsgleichung ein.`, `f(${fmt(xq)}) = ${fmt(hq)} m`,
      [wl("Einsetzen", `Setze x = ${fmt(xq)} m ein.`, `f(${txf(xq)})=${evalTex(f, xq)}\\quad \\text{(in m)}`), wl("Ergebnis", `Der Strahl ist ${fmt(hq)} m hoch.`, `f(${txf(xq)})=${txf(hq)}\\,\\text{m}`)]);
    return { context: "sach 1 " + ctx.key, intro: [text(S.sentence), jet(false)], steps: [s1, retryOf(s2, eqRetryText(an, conds[0])), s3, retryOf(s4, fnRetryText(f)), s5] };
  }
  if (level === 2) {
    const ctx = pick(rng, WUERFE);
    const par = retry(() => {
      const c = pick(rng, ctx.c), w = pick(rng, ctx.w), a = pick(rng, ctx.a);
      const b = -(c + a * w * w) / w;
      if (!term3(b) || b <= 0) return null;
      const peak = c + (b * b) / (-4 * a);
      if (peak > (ctx.key === "golf" ? 40 : ctx.key === "speer" ? 25 : ctx.key === "fussball" ? 12 : 8) || peak < 2) return null;
      const m = pick(rng, [Math.round(w / 4), Math.round(w / 3), Math.round(w / 2), Math.round((2 * w) / 3)]);
      const H = r6(a * m * m + b * m + c);
      if (!isTerminating(H, 2)) return null;
      return { c, w, a, b, m, H };
    });
    const name = "f";
    const an = mkAnsatz([2, 1, 0]);
    const f = trim([par.c, par.b, par.a].map(r6));
    const conds = [cond(0, 0, par.c), cond(0, par.w, 0), cond(0, par.m, par.H)];
    const labels = [`Abwurf: f(0) = ${fmt(par.c)} (m)`, `Landung: f(${fmt(par.w)}) = 0 (m)`, `Messpunkt: f(${fmt(par.m)}) = ${fmt(par.H)} (m)`];
    const sentence = ctx.text({ ...par, w: par.w, m: par.m });
    const startWord = par.c === 0 ? "am Abwurfpunkt auf dem Boden" : "am Boden unter dem Abwurfpunkt";
    const bahn = (axes: boolean) => keyless(wurfBahn(par.c, [-par.b / (2 * par.a), par.c - (par.b * par.b) / (4 * par.a)], { start: "Abwurf", landing: "Landung", marks: [{ x: par.m, label: "Messpunkt" }], ...(axes ? { axes: ["x", "f(x)"] as [string, string] } : {}) }));
    const s1 = step("Lege das Koordinatensystem so fest, dass der Abwurf auf der y-Achse liegt.", [koord(rng, `Der Ursprung liegt ${startWord}.`, [["Der Ursprung liegt dort, wo die Flugbahn endet.", "Dann hat der Abwurf eine negative x-Koordinate; das macht die Gleichungen unübersichtlich."], ["Der Ursprung liegt im höchsten Punkt der Flugbahn.", "Der höchste Punkt ist in der Aufgabe nicht angegeben."]])],
      `Der Abwurf liegt in ${fmt(par.c)} m Höhe. Wohin legst du den Ursprung?`, "Ursprung am Boden unter dem Abwurf",
      [wl("Koordinaten", "x ist die waagerechte Entfernung, f(x) die Höhe über dem Boden, beides in m.", "x\\text{ in m},\\; f(x)\\text{ in m}"), { ...wl("Wahl", `Der Abwurf liegt bei (0 | ${fmt(par.c)}).`, `A\\left(0\\mid ${txf(par.c)}\\right)\\,\\text{m}`), show: [bahn(true)] }]);
    const s2 = step("Stelle die Gleichungen für die Koeffizienten auf.", [{ t: "math", tex: "f(x)=ax^{2}+bx+c" }, ...conds.map((c, i) => text(`${ROMAN[i]}: ${labels[i]}   `, eqGap(eqAnswer(an, c), eqMistakes(an, c, name, 1 + i))))], `Der Abwurf liegt bei (0 | ${fmt(par.c)}) m. Welche Punkte und Steigungen stehen sonst im Text?`, conds.map((c, i) => `${ROMAN[i]}: ${eqText(an, c)}`).join("; "),
      [ansatzWorked(name, an, 0), sachCond(name, an, conds[0], "Abwurf"), sachCond(name, an, conds[1], "Landung"), sachCond(name, an, conds[2], "Messpunkt")]);
    const rows = gaussRows(an, conds);
    const gw = gaussWorked(an.L, rows);
    const cf = coefNN(an, f);
    const s3 = step("Löse das Gleichungssystem.", [chainRows(an, conds.map((c) => ({ c: coefRow(an, c), r: c.y }))), text(...coefFieldsStep(an, cf, cf.map((_, i) => coefMistakes(cf, i, gw.lines.length))))], "Von den 3 Gleichungen enthält eine nur c. Setze c in die anderen ein und löse das übrige System.", an.L.map((l, i) => `${l} = ${fmt(cf[i])}`).join(", "), [...gw.lines, probe(name, f, conds)]);
    const s4 = step("Gib die Funktion an.", [text("f(x) = ", tfPoly(f, { mistakes: [] })), text("(x und f(x) in m)")], `Setze a, b und c in den Ansatz ein. Prüfe mit der Landung (${fmt(par.w)} | 0).`, `f(x) = ${polyPlain(f)}`, [funcWorked(name, an, f), wl("Einheit", "x und f(x) sind Längen in m.", "x\\text{ in m},\\; f(x)\\text{ in m}")]);
    const xq = retry(() => { const v = pick(rng, [Math.round(par.w / 5), Math.round(par.w / 2), Math.round((3 * par.w) / 4), Math.round((4 * par.w) / 5)]); return v !== par.m && v > 0 && v < par.w && term3(valueOf(f, 0, v)) ? v : null; });
    const hq = valueOf(f, 0, xq);
    const s5 = step("Beantworte die Frage.", [text(`${ctx.what} ist in ${fmt(xq)} m Entfernung `, nn(hq, [mis(par.H, "Das ist die Höhe an der Messstelle aus der Aufgabe.", "Die Höhe hängt von der Entfernung ab: Setze die gefragte Entfernung für x ein.", "Berechne f(x) für die gefragte Entfernung.", 0, "f an der gefragten Stelle berechnen.")].filter((m) => m.value !== hq), { unit: "m" }), " hoch.")],
      `Setze x = ${fmt(xq)} m in die Funktionsgleichung ein.`, `f(${fmt(xq)}) = ${fmt(hq)} m`,
      [wl("Einsetzen", `Setze x = ${fmt(xq)} m ein.`, `f(${txf(xq)})=${evalTex(f, xq)}\\quad \\text{(in m)}`), wl("Ergebnis", `Die Höhe beträgt ${fmt(hq)} m.`, `f(${txf(xq)})=${txf(hq)}\\,\\text{m}`)]);
    return { context: "sach 2 " + ctx.key, intro: [text(sentence), bahn(false)], steps: [s1, retryOf(s2, eqRetryText(an, conds[0])), s3, retryOf(s4, fnRetryText(f)), s5] };
  }
  const ctx = pick(rng, BOEGEN);
  const par = retry(() => {
    const r = pick(rng, ctx.r), H = pick(rng, ctx.H);
    const a = -H / (r * r);
    return term3(a) && term3(2 * H / r) && !(ctx.key === "bruecke" && H > r) ? { r, H, a } : null;
  });
  const links = coin(rng);
  const name = "f";
  const an = links ? mkAnsatz([2, 1]) : mkAnsatz([2, 0], ["a", "c"]);
  const f = links ? polyOf(an, [par.a, 2 * par.H / par.r]) : polyOf(an, [par.a, par.H]);
  const conds = links ? [cond(0, 2 * par.r, 0), cond(0, par.r, par.H)] : [cond(0, 0, par.H), cond(0, par.r, 0)];
  const labels = links ? [`rechter Fußpunkt: f(${fmt(2 * par.r)}) = 0 (m)`, `Scheitel: f(${fmt(par.r)}) = ${fmt(par.H)} (m)`] : [`Scheitel: f(0) = ${fmt(par.H)} (m)`, `Rand: f(${fmt(par.r)}) = 0 (m)`];
  const origin = links ? " Der Ursprung liegt am linken Fußpunkt." : "";
  const intro = ctx.text(par.r, par.H).replace(/ Der Ursprung liegt [^.]*\./, "") + (links ? origin : (ctx.text(par.r, par.H).match(/ Der Ursprung liegt [^.]*\./) ?? [""])[0]);
  const ansText = links ? "f(x) = ax² + bx" : "f(x) = ax² + c";
  const wrongA: Opt[] = links ? [
    { text: "f(x) = ax² + c", message: "Der Ursprung liegt am Fußpunkt: Die Mitte liegt nicht auf der y-Achse, ein Ansatz ohne x-Glied passt nicht.", why: "Ein Ansatz ax² + c ist nur symmetrisch zur y-Achse; hier liegt die Symmetrieachse bei x = Halbbreite.", next: "Wo liegt der Ursprung, wo die Symmetrieachse?", row: 0, short: "Ursprung am Fußpunkt." },
    { text: "f(x) = ax² + bx + c", message: "Der Fußpunkt liegt im Ursprung: Es gilt f(0) = 0, das konstante Glied fällt weg.", why: "Bei x = 0 ist die Höhe 0, also c = 0.", next: "Was ist f(0) am linken Fußpunkt?", row: 0, short: "f(0) = 0." },
    { text: "f(x) = ax²", message: "Mit nur ax² wäre die Scheitelstelle im Ursprung, nicht in der Mitte des Bogens.", why: "Der Scheitel liegt bei x = Halbbreite; dafür braucht man das x-Glied.", next: "Wo liegt der höchste Punkt?", row: 0, short: "x-Glied nötig." },
  ] : [
    { text: "f(x) = ax² + bx + c", message: "Der Bogen ist symmetrisch zur y-Achse: Der Summand bx fällt weg.", why: "Bei Symmetrie zur y-Achse kommen nur gerade Hochzahlen vor.", next: "Welche Hochzahlen kommen bei Achsensymmetrie vor?", row: 0, short: "Nur gerade Hochzahlen." },
    { text: "f(x) = ax² + bx", message: "Die Höhe in der Mitte ist nicht 0: Das konstante Glied wird gebraucht.", why: "Bei x = 0 ist die Höhe die Scheitelhöhe, nicht 0.", next: "Was ist f(0) in der Aufgabe?", row: 0, short: "Konstantes Glied nötig." },
    { text: "f(x) = ax²", message: "Der Scheitel liegt nicht im Ursprung, sondern in der Höhe über der Mitte.", why: "Mit f(0) = 0 läge der höchste Punkt am Boden.", next: "Was ist f(0) in der Aufgabe?", row: 0, short: "Scheitel in der Höhe." },
  ];
  const s1 = step("Wähle den passenden Ansatz.", [text(intro), bogenSkizze(ctx.key, 2 * par.r, par.H, links), pickOne(rng, { text: ansText }, wrongA)],
    links ? `Der Bogen ist ${fmt(2 * par.r)} m breit. Wo liegt der Ursprung, wo der Scheitel?` : `Der Bogen ist ${fmt(2 * par.r)} m breit und ${fmt(par.H)} m hoch. Welche Hochzahlen passen zur Symmetrie?`, ansText,
    links ? [wl("Fußpunkt", "Am linken Fußpunkt ist x = 0 und die Höhe 0: Das konstante Glied fehlt.", "f(0)=0"), wl("Ansatz", "Hochzahlen 2 und 1.", "f(x)=ax^{2}+bx")] : [wl("Symmetrie", "Symmetrie zur y-Achse: nur gerade Hochzahlen.", "f(-x)=f(x)"), wl("Ansatz", "Hochzahlen 2 und 0.", "f(x)=ax^{2}+c")]);
  const s2 = step("Stelle die Gleichungen auf.", [{ t: "math", tex: links ? "f(x)=ax^{2}+bx" : "f(x)=ax^{2}+c" }, ...conds.map((c, i) => text(`${ROMAN[i]}: ${labels[i]}   `, eqGap(eqAnswer(an, c), eqMistakes(an, c, name, 1 + i))))], `Der Bogen ist ${fmt(2 * par.r)} m breit und ${fmt(par.H)} m hoch. Welche Punkte stehen im Text?`, conds.map((c, i) => `${ROMAN[i]}: ${eqText(an, c)}`).join("; "),
    [ansatzWorked(name, an, 0), sachCond(name, an, conds[0], links ? "rechter Fußpunkt" : "Scheitel"), sachCond(name, an, conds[1], links ? "Scheitel" : "Rand")]);
  const rows = gaussRows(an, conds);
  const gwL = gaussWorked(an.L, rows);
  const wrongTerm = links ? polyAnswer(trim([0, par.a * 1, par.H > 0 ? -2 * par.H / par.r : 0])) : polyAnswer(trim([par.H, 0, -par.a]));
  const s3 = step("Gib die Funktion an.", [text("f(x) = ", tfPoly(f, { mistakes: [{ term: wrongTerm, message: "Der Bogen ist oben am höchsten: Welches Vorzeichen hat a?", why: "Ein Bogen, der in der Mitte am höchsten ist, gehört zu einer nach unten geöffneten Parabel.", next: "Setze den Rand in deinen Term ein: Kommt 0 heraus?", row: 1, short: "a ist negativ." }] })), text("(x und f(x) in m)")],
    links ? "Löse das System aus den 2 Gleichungen für a und b." : `Setze c = ${fmt(par.H)} und löse die Randbedingung nach a.`, `f(x) = ${polyPlain(f)}`, [...gwL.lines, funcWorked(name, an, f)]);
  const xq = retry(() => { const v = links ? pick(rng, [par.r / 2, par.r / 4, (3 * par.r) / 2, (7 * par.r) / 4, par.r + par.r / 2 + 1]) : pick(rng, [par.r / 2, par.r / 4, (3 * par.r) / 4, par.r - 1, par.r - 2]); return v > 0 && v < (links ? 2 * par.r : par.r) && v !== par.r && term3(v) && term3(valueOf(f, 0, v)) ? v : null; });
  const hq = valueOf(f, 0, xq);
  // „waagerechte Entfernung“: die Zahl ist ein Abstand auf dem Boden, keine Höhe (zählt wie die frühere Fassung)
  const hGap = nn(hq, [mis(par.H, "Das ist die Höhe des Scheitels, nicht an der gefragten Stelle.", "Die Höhe hängt von der Entfernung ab: Setze sie für x ein.", "Berechne f(x) für die gefragte Entfernung.", 0, "f an der gefragten Stelle berechnen.")].filter((m) => m.value !== hq), { unit: "m" });
  const where = links ? "vom linken Fußpunkt" : "von der Mitte";
  const s4 = step("Beantworte die Frage.", [keyLike(text(`${ctx.what} ist in ${fmt(xq)} m waagerechter Entfernung ${where} `, hGap, ` ${ctx.ask}.`), text(`${ctx.what} ist ${fmt(xq)} m ${where} entfernt `, hGap, ` ${ctx.ask}.`))],
    `Setze x = ${fmt(xq)} m in die Funktionsgleichung ein.`, `f(${fmt(xq)}) = ${fmt(hq)} m`,
    [wl("Einsetzen", `Setze x = ${fmt(xq)} m ein.`, `f(${txf(xq)})=${evalTex(f, xq)}\\quad \\text{(in m)}`), wl("Ergebnis", `Die Höhe beträgt ${fmt(hq)} m.`, `f(${txf(xq)})=${txf(hq)}\\,\\text{m}`)]);
  return { context: "sach 3 " + ctx.key + (links ? " links" : ""), steps: [s1, retryOf(s2, eqRetryText(an, conds[0])), retryOf(s3, fnRetryText(f)), s4] };
});

k12SteckbriefBlocks.push(...k12SteckbriefEa, ...k12Gemisch);

