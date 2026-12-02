// Jahrgang 12/13 · Kapitel 4.4 (Agent B), Teil 3: schar-ortskurve, schar-bedingung-parameter.
// Ortskurven rückwärts aus den Familien (util-k12-k4b-schar.ts); die Ortskurve selbst wird nie gezeichnet.

import type { BlockDef, Content, EquationGap, Pt, Rng } from "../types";
import { N, blk, byLevel, cl, coin, fitWin, inWin, pick, randInt, retry, step, text, winCoord, wl, type Draft, type Opt } from "./util-k12-k2c";
import { artName, artOf, evExpr, exprInp, exprTex, exprText, E, T0, graphFn, famRandom, letter, mono, poly, type Expr, type Fam, type PtDef } from "./util-k12-k4b-schar";
import { FN, choiceOf, defTex, mathC, mt, pm, ptTex, slot1, tf, tfE, tm, KEYS_ALL } from "./util-k12-k4b-sc";
import { TG } from "./util-k12-k3c";

export const schar3Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const dsp = (s: string) => s.replace(/-/g, "−");
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (n: number) => String(n).replace(/\d/g, (c) => SUB[Number(c)]);
const supE = (n: number) => (n === 1 ? "" : String(n).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]));

// ===========================================================================
// schar-ortskurve

interface Cand { p: PtDef; name: string; kind: "extr" | "wende"; art: string }
function candidates(fam: Fam): Cand[] {
  const out: Cand[] = [];
  fam.extr.forEach((p, i) => { if (p.orts) out.push({ p, name: artOf(fam, i) === "H" ? "H" : "T", kind: "extr", art: artName(artOf(fam, i)) }); });
  if (fam.wende?.orts) out.push({ p: fam.wende, name: "W", kind: "wende", art: "Wendepunkt" });
  return out;
}
/** Bild: drei Scharkurven und die zugehörigen Punkte; null, wenn kein sinnvolles Fenster */
function schaBild(fam: Fam, cand: Cand): { coord: Content; ok: boolean } | null {
  const L = fam.L;
  const lv = fam.samples.length > 3 ? [fam.samples[0], fam.samples[Math.floor(fam.samples.length / 2)], fam.samples[fam.samples.length - 1]] : fam.samples.slice(0, 3);
  const pts: [number, number][] = lv.map((v) => [evExpr(cand.p.x, { [L]: v, x: 0 }), evExpr(cand.p.y, { [L]: v, x: 0 })]);
  const xsP = pts.map((q) => q[0]);
  let xLo = Math.floor(Math.min(...xsP) - 1.2), xHi = Math.ceil(Math.max(...xsP) + 1.2);
  while (xHi - xLo < 4) { xLo -= 1; xHi += 1; }
  if (xHi - xLo < 4 || xHi - xLo > 14) return null;
  const fns = lv.map((v) => (x: number) => evExpr(fam.f, { [L]: v, x }));
  const w = fitWin(fns, xLo, xHi, pts, [], { maxSpan: 40, yCap: Math.max(3, 2 * Math.max(...pts.map((q) => Math.abs(q[1])))) });
  if (!w) return null;
  if (!pts.every(([x, y]) => inWin(w, x, y, 0.08))) return null;
  const graphs = lv.map((v) => ({ fn: graphFn(exprInp(fam.f), L, v), label: `${L}=${String(v).replace(".", ",")}`.slice(0, 7) }));
  const points = pts.map(([x, y], i) => ({ at: [x, y] as Pt, label: `${cand.name}${sub(i + 1)}` }));
  return { coord: winCoord(w, graphs, { points }), ok: true };
}

function ortsBase(rng: Rng, level: 1 | 2 | 3): Draft {
  const L = letter(rng);
  const keys = level === 1 ? ["par", "cub2", "sqrt"] : level === 2 ? ["cub", "cub2", "expC", "par", "sqrt"] : ["expC", "expD", "expI", "sqrt", "cub"];
  const { fam, cand, bild } = retry(() => {
    const f = famRandom(rng, L, pick(rng, keys));
    const cs = candidates(f);
    if (!cs.length) return null;
    const c = pick(rng, cs);
    const b = schaBild(f, c);
    return b ? { fam: f, cand: c, bild: b } : null;
  });
  const p = cand.p;
  const pName = `${cand.name}_{${L}}`;
  const tMist = p.tOfX ? [tm("x", `Löse die Gleichung x = ${exprText(p.x)} nach ${L} auf: ${L} ist nicht gleich x.`, `Du hast ${L} und x gleichgesetzt.`, `Forme x = ${exprText(p.x)} nach ${L} um.`, 0, `${L} aus der x-Gleichung bestimmen.`)] : [];
  const oMist = [mt(p.y, `Das ist y in Abhängigkeit von ${L}. Die Ortskurve ist eine Gleichung in x: Ersetze ${L}.`, `In der Ortskurve darf ${L} nicht mehr vorkommen.`, `Setze ${L} aus Schritt 1 in die y-Koordinate ein.`, 1, `${L} durch den Term in x ersetzen.`)];
  const steps: ReturnType<typeof step>[] = [];
  const intro: Content[] = [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}.${fam.pos ? ` Sei ${L} > 0.` : ""}`] }, mathC(defTex(fam)), bild.coord];
  if (level === 3) {
    steps.push(step(`Bestimme die x-Koordinate des ${cand.art}s (in Abhängigkeit von ${L}).`, [slot1("x=", tfE(p.x, L))], cand.kind === "extr" ? "Setze f′(x) = 0 und löse nach x." : "Setze f″(x) = 0 und löse nach x.", exprText(p.x),
      [W(cand.kind === "extr" ? "Notwendige Bedingung" : "Wendestelle", cand.kind === "extr" ? "f′(x) = 0 lösen." : "f″(x) = 0 lösen.", `${exprTex(cand.kind === "extr" ? fam.f1 : fam.f2)}=0\\;\\Rightarrow\\;x=${exprTex(p.x)}`)]));
    steps.push(step(`Bestimme die y-Koordinate des ${cand.art}s (in Abhängigkeit von ${L}).`, [slot1("y=", tfE(p.y, L, [mt(p.x, "Das ist die x-Koordinate. Gesucht ist der Funktionswert an dieser Stelle.", "Du hast die Stelle statt des y-Werts angegeben.", "Setze die Stelle in f ein.", 0, "y = f(Stelle).")]))], `Setze $x = ${exprTex(p.x)}$ aus Schritt 1 in f ein und fasse zusammen.`, exprText(p.y),
      [W("Einsetzen", "x-Koordinate in f einsetzen.", `${FN(L)}\\left(${exprTex(p.x)}\\right)=${exprTex(p.y)}`)]));
  } else {
    intro.push(mathC(`${ptTex(cand.name, L, p.x, p.y)}`));
  }
  steps.push(step(`Löse x nach ${L} auf.`, [slot1(`${L}=`, tfE(p.tOfX!, L, tMist))], exprText(p.x) === L ? `Lies die x-Koordinate des Punktes in der Formel oben ab. Steht ${L} dort schon allein, oder musst du noch etwas wegrechnen?` : `Aus $x = ${exprTex(p.x)}$ soll ${L} allein auf einer Seite stehen: Welche Rechnung brauchst du dafür?`, exprText(p.tOfX!),
    [W(`${L} bestimmen`, `Die x-Koordinate nach ${L} auflösen.`, `x=${exprTex(p.x)}\\;\\Rightarrow\\;${L}=${exprTex(p.tOfX!)}`)]));
  const subst = exprTex(p.y).replace(new RegExp(L, "g"), `\\left(${exprTex(p.tOfX!)}\\right)`);
  steps.push({ ...step(`Bestimme die Gleichung der Ortskurve der ${cand.kind === "wende" ? "Wendepunkte" : cand.art + "e"}.`, [slot1("y=", tfE(p.orts!, L, oMist))], level === 3 ? `Ersetze ${L} durch deinen Term aus Schritt 3 und fasse zusammen.` : `Ersetze in $y = ${exprTex(p.y)}$ den Parameter ${L} durch deinen Term aus Schritt 1.`, exprText(p.orts!),
    [W("Einsetzen", `${L} ersetzen.`, `y=${exprTex(p.y)}\\;\\Rightarrow\\;y=${exprTex(p.orts!)}`)]), hintRetry: `Setze $${L} = ${exprTex(p.tOfX!)}$ aus Schritt ${level === 3 ? 3 : 1} in $y = ${exprTex(p.y)}$ ein: $y = ${subst}$.` });
  void pName;
  return { context: `ort${level}: ${fam.key}/${cand.name}`, intro, steps };
}
schar3Blocks.push(blk("schar-ortskurve", byLevel((_l, r) => ortsBase(r, 1), (_l, r) => ortsBase(r, 2), (_l, r) => ortsBase(r, 3))));

// ===========================================================================
// schar-bedingung-parameter

/** Gleichungsfeld */
export const eq = (answer: string, vars: string[], mistakes: NonNullable<EquationGap["mistakes"]> = []): EquationGap => {
  const g: EquationGap = { gap: "equation", answer, vars, width: 16, form: "model", exp: true, ln: true, roots: true, powers: true, fraction: true };
  if (mistakes.length) g.mistakes = mistakes;
  return g;
};
const numTerm = (c: number, body: string, bodyI: string, first: boolean): { tex: string; inp: string } => {
  const a = Math.abs(c);
  const co = a === 1 ? "" : String(a);
  return { tex: (c < 0 ? "-" : first ? "" : "+") + co + body, inp: (c < 0 ? "-" : first ? "" : "+") + co + bodyI };
};
void numTerm;

function bedL1(rng: Rng): Draft {
  const L = letter(rng);
  const c = pick(rng, [1, 1, 2, 3]), k = pick(rng, [1, 2, 3, 4]), r = pick(rng, [0, 0, -2, 1, -3]);
  const n = r + c * k * k;
  // f = c(x² − 2Lx) + n, Tiefpunkt T(L | n − cL²)
  const f: Expr = poly(T0(c, "x^{2}", "x^2"), mono(-2 * c, L, 1, 1), T0(n));
  const y = poly(mono(-c, L, 2, 0), T0(n));
  const x = E([mono(1, L, 1, 0)]);
  const f1 = poly(T0(2 * c, "x", "x"), mono(-2 * c, L, 1, 0));
  const cond = r === 0 ? "Der Tiefpunkt liegt auf der x-Achse." : `Der Tiefpunkt liegt auf der Geraden y = ${dsp(String(r))}.`;
  const yI = exprInp(y);
  const eqAns = `${yI}=${r}`;
  const sol = [-k, k];
  return {
    context: "bed1: tiefpunkt",
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}. Der Tiefpunkt der Schar ist T(${L} | y). ${cond}`] }, mathC(`${FN(L)}(x)=${exprTex(f)}`)],
    steps: [
      { ...step("Bestimme die y-Koordinate des Tiefpunkts (in Abhängigkeit vom Parameter).", [slot1("y_{T}=", tfE(y, L, [mt(x, "Das ist die x-Koordinate. Gesucht ist der y-Wert: Setze die Stelle in f ein.", "Du hast die Stelle statt des Funktionswerts genommen.", `Setze x = ${L} in ${FN(L)} ein.`, 0, "y = f(Stelle)."), mt(f1, "Das ist die Ableitung. Gesucht ist der Funktionswert an der Stelle.", "Du hast f′ statt f benutzt.", "Setze die Stelle in f ein.", 0, "In f einsetzen.")]))],
        `Setze $x = ${L}$ in $${exprTex(f)}$ ein und fasse zusammen.`, exprText(y), [W("Einsetzen", `Tiefpunkt bei x = ${L}.`, `${FN(L)}(${L})=${exprTex(y)}`)]), hintRetry: `Setze $x = ${L}$ ein: Aus $x^{2}$ wird $${L}^{2}$, aus dem Glied mit $x$ wird $-${2 * c}${L}^{2}$. Fasse dann zusammen.` },
      step("Stelle die Gleichung für die Bedingung auf.", [text(eq(eqAns, [L], [{ equation: `${L}=${k}`, message: "Hier steht schon eine Lösung. Gesucht ist die Gleichung, aus der man sie berechnet.", why: "Gesucht ist die Bedingung für den Tiefpunkt, nicht schon der Parameterwert.", next: `Setze die y-Koordinate des Tiefpunkts gleich ${r}.`, short: "Bedingung statt Lösung." }]))],
        r === 0 ? "Auf der x-Achse ist die y-Koordinate 0." : `Auf der Geraden y = ${dsp(String(r))} hat der Tiefpunkt die y-Koordinate ${dsp(String(r))}.`, `${dsp(yI)} = ${dsp(String(r))}`,
        [W("Bedingung", "y-Koordinate gleich dem geforderten Wert.", `${exprTex(y)}=${r}`)]),
      { ...step(`Für welche Werte von ${L} gilt das?`, [{ t: "solset", answer: sol, signed: true, mistakes: [{ value: k * k, message: "Das ist das Quadrat. Ziehe aus beiden Seiten die Wurzel.", why: `${L}² = ${k * k} hat zwei Lösungen: ${L} = ±√${k * k}.`, next: "Ziehe auf beiden Seiten die Wurzel und beachte beide Vorzeichen.", short: "± Wurzel ziehen." }] }],
        `Bringe $${L}^{2}$ allein auf eine Seite: Welche zwei Werte erfüllt ${L} dann?`, sol.map((v) => dsp(String(v))).join("; "),
        [W("Auflösen", `${L}² gleich einer Zahl.`, `${exprTex(y)}=${r}\\;\\Rightarrow\\;${L}^{2}=${cl((n - r) / c)}\\;\\Rightarrow\\;${L}=\\pm ${k}`), W("Probe", `Für ${L} = ${k}: T(${k} | ${dsp(String(r))}).`)]), hintRetry: `Ziehe zuerst die Wurzel: $${L}^{2} = ${k * k}$ ergibt $${L} = \\pm\\sqrt{${k * k}}$. Prüfe beide Vorzeichen.` },
    ],
  };
}

function bedL2(rng: Rng): Draft {
  const L = letter(rng);
  const expo = coin(rng);
  if (expo) {
    // f = e^(Lx) − n x²; Wendepunkt auf der y-Achse (Wendestelle x = 0): L² − 2n = 0
    const k = pick(rng, [2, 3, 4, 5, 6]), n = (k * k) / 2;
    if (!Number.isInteger(n)) return bedL2(rng);
    const f = E([T0(1, `e^{${L}x}`, `e^(${L}x)`), T0(-n, "x^{2}", "x^2")]);
    const f2 = E([T0(1, `${L}^{2}e^{${L}x}`, `${L}^2*e^(${L}x)`), T0(-2 * n)]);
    const e0 = `${L}^2-${2 * n}`;
    return {
      context: "bed2: exp",
      intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L} > 0. Der Wendepunkt liegt auf der y-Achse.`] }, mathC(`${FN(L)}(x)=${exprTex(f)}`)],
      steps: [
        { ...step("Bilde die zweite Ableitung.", [slot1(`${FN(L)}''(x)=`, tfE(f2, L, [mt(E([T0(1, `${L}e^{${L}x}`, `${L}*e^(${L}x)`), T0(-2 * n, "x", "x")]), "Hier fehlt eine Ableitung: Du hast nur einmal abgeleitet. Leite noch einmal ab.", "Du hast f′ statt f″ angegeben.", "Leite f′ noch einmal nach x ab.", 0, "Zweimal ableiten.")]))],
          `Leite $${exprTex(f)}$ zweimal nach $x$ ab: Welcher Faktor kommt bei $e^{${L}x}$ jedes Mal dazu?`, exprText(f2), [W("Ableiten", "Kettenregel für e^{Lx}.", `${FN(L)}''(x)=${exprTex(f2)}`)]), hintRetry: `Leite zuerst $e^{${L}x}$ ab: Der Faktor ${L} kommt einmal, beim zweiten Mal noch einmal dazu, also ${L}².` },
        { ...step("Stelle die Gleichung für die Bedingung auf (Wendestelle x = 0).", [text(eq(`${e0}=0`, [L], [{ equation: `${L}^2*e^0-${2 * n}=0`, message: "e⁰ ist 1: Vereinfache.", why: "e⁰ = 1; der Exponentialfaktor fällt damit aus der Bedingung heraus.", next: `Ersetze e⁰ durch 1 und fasse ${L}² − ${2 * n} = 0 zusammen.`, remark: true }]))],
          "Auf der y-Achse ist x = 0: Setze x = 0 in f″ ein und setze das Ergebnis gleich 0.", `${L}² − ${2 * n} = 0`, [W("Bedingung", "f″(0) = 0 mit e⁰ = 1.", `${FN(L)}''(0)=${L}^{2}-${2 * n}=0`)]), hintRetry: `Setze $x = 0$ ein: $e^{0} = 1$, der erste Term wird also ${L}².` },
        { ...step(`Bestimme ${L} (mit ${L} > 0).`, [text(`${L} = `, N(k, [pm(k * k, `Das ist ${L}². Ziehe noch die Wurzel.`, "Du hast die Wurzel nicht gezogen.", `Aus ${L}² = Zahl folgt ${L} = √Zahl.`, 0, "Wurzel ziehen.")]))],
          `Ziehe aus der Gleichung aus Schritt 2 die Wurzel: Welche der beiden Zahlen ist positiv?`, String(k), [W("Auflösen", "Wurzel ziehen, positive Lösung.", `${L}^{2}=${2 * n}\\;\\Rightarrow\\;${L}=${k}`)]), hintRetry: `Setze in der Gleichung aus Schritt 2 $${L}^{2} = ${2 * n}$ an. Welche beiden Werte erfüllen das, und welcher bleibt wegen ${L} > 0?` },
      ],
    };
  }
  // f = L x³ − m x²: Wendestelle x = w
  const w = pick(rng, [1, 2, 3]), k0 = pick(rng, [1, 2, 3]);
  const mm = 3 * w * k0;
  const f = E([mono(1, L, 1, 3), T0(-mm, "x^{2}", "x^2")]);
  const f2 = poly(mono(6, L, 1, 1), T0(-2 * mm));
  const e1 = `6${L}*${w}-${2 * mm}=0`;
  return {
    context: "bed2: kubik",
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L} > 0. Die Wendestelle liegt bei x = ${w}.`] }, mathC(`${FN(L)}(x)=${exprTex(f)}`)],
    steps: [
      { ...step("Bilde die zweite Ableitung.", [slot1(`${FN(L)}''(x)=`, tfE(f2, L, [mt(poly(mono(3, L, 1, 2), T0(-2 * mm, "x", "x")), "Das ist die erste Ableitung. Leite noch einmal ab.", "Du hast nur einmal abgeleitet.", "Leite f′ noch einmal nach x ab.", 0, "Zweimal ableiten.")]))],
        `Bilde die 2. Ableitung von $${exprTex(f)}$; ${L} bleibt eine feste Zahl.`, exprText(f2), [W("Ableiten", `${L} bleibt stehen.`, `${FN(L)}''(x)=${exprTex(f2)}`)]), hintRetry: `Leite zuerst $x^{3}$ ab: Aus $x^{3}$ wird $3x^{2}$, beim zweiten Mal $6x$; der Faktor ${L} bleibt.` },
      { ...step(`Stelle die Gleichung für die Bedingung auf (Wendestelle x = ${w}).`, [text(eq(e1, [L]))], `Setze x = ${w} in f″ ein und das Ergebnis gleich 0.`, `6${L}·${w} − ${2 * mm} = 0`, [W("Bedingung", `f″(${w}) = 0.`, `${FN(L)}''(${w})=${6 * w}${L}-${2 * mm}=0`)]), hintRetry: `Setze $x = ${w}$ ein: Aus $6${L}x$ wird $${6 * w}${L}$. Die Konstante bleibt stehen.` },
      { ...step(`Bestimme ${L}.`, [text(`${L} = `, N(k0, [pm(mm / 3, `Das ist ${dsp(String(mm))} : 3. Teile noch durch ${w}.`, "Du hast nicht vollständig aufgelöst.", `Aus ${6 * w}${L} = ${2 * mm} folgt ${L} = ${2 * mm} : ${6 * w}.`, 0, "Durch den Faktor vor dem Parameter teilen.")].filter((m) => w !== 1 && m.value !== k0)))],
        `Löse die Gleichung aus Schritt 2 nach ${L} auf.`, String(k0), [W("Auflösen", `${6 * w}${L} = ${2 * mm}.`, `${L}=\\frac{${2 * mm}}{${6 * w}}=${k0}`)]), hintRetry: `Bringe zuerst $${2 * mm}$ auf die andere Seite: $${6 * w}${L} = ${2 * mm}$. Teile dann durch ${6 * w}.` },
    ],
  };
}

function bedL3(rng: Rng): Draft {
  const L = letter(rng);
  if (coin(rng)) {
    // f = e^(x−L) − x + n: Extrempunkt (L | 1 − L + n) auf der x-Achse → L = n + 1
    const n = pick(rng, [1, 2, 3, 4, 5, 6]);
    const f = E([T0(1, `e^{x-${L}}`, `e^(x-${L})`), T0(-1, "x", "x"), T0(n)]);
    const f1 = E([T0(1, `e^{x-${L}}`, `e^(x-${L})`), T0(-1)]);
    const xE = E([mono(1, L, 1, 0)]);
    const yE = poly(T0(1), T0(-1, L, L), T0(n));
    const sol = n + 1;
    return {
      context: "bed3: exp-b",
      intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}. Der Extrempunkt liegt auf der x-Achse.`] }, mathC(`${FN(L)}(x)=${exprTex(f)}`)],
      steps: [
        { ...step("Bilde die erste Ableitung.", [slot1(`${FN(L)}'(x)=`, tfE(f1, L, [mt(E([T0(1, `e^{x-${L}}`, `e^(x-${L})`)]), "Die Ableitung von −x ist −1; sie fehlt.", "Das Glied −x wurde nicht abgeleitet.", "Leite jedes Glied einzeln ab.", 0, "Jedes Glied ableiten.")]))],
          `Bilde die 1. Ableitung gliedweise; $e^{x-${L}}$ bleibt beim Ableiten erhalten.`, exprText(f1), [W("Ableiten", "Gliedweise.", `${FN(L)}'(x)=${exprTex(f1)}`)]), hintRetry: `Aus dem Glied $-x$ wird beim Ableiten $-1$; der e-Teil bleibt unverändert.` },
        step("Bestimme die Extremstelle.", [slot1("x_{E}=", tfE(xE, L, [mt(E([T0(0)]), `Löse e^(x − ${L}) = 1: Das gilt, wenn der Exponent 0 ist.`, "Der Exponent muss 0 sein, nicht die Stelle.", `Setze x − ${L} = 0.`, 0, "Exponent gleich 0.")]))],
          `Setze f′(x) = 0: Wann ist e^(x − ${L}) = 1?`, exprText(xE), [W("Notwendige Bedingung", "e^{x-L} = 1 ⇒ Exponent 0.", `\\mathrm{e}^{x-${L}}=1\\;\\Rightarrow\\;x=${L}`)]),
        { ...step("Berechne die y-Koordinate des Extrempunkts.", [slot1("y_{E}=", tfE(yE, L, [mt(xE, "Das ist die x-Koordinate. Gesucht ist der y-Wert.", "Du hast die Stelle statt des Funktionswerts angegeben.", "Setze die Stelle in f ein; denke an e⁰ = 1.", 0, "y = f(Stelle).")]))],
          `Setze $x_E = ${exprTex(xE)}$ aus Schritt 2 in f ein; beachte $e^{0} = 1$.`, exprText(yE), [W("Einsetzen", "x = L in f.", `${FN(L)}(${L})=\\mathrm{e}^{0}-${L}+${n}=${exprTex(yE)}`)]), hintRetry: `Setze $x_E = ${L}$ ein: Der Exponent wird 0, also ist $e^{0} = 1$.` },
        { ...step(`Für welches ${L} liegt der Extrempunkt auf der x-Achse?`, [text(`${L} = `, N(sol, [pm(n, `Das ist nur die Konstante. Löse ${exprText(yE)} = 0.`, "Die Gleichung wurde nicht vollständig gelöst.", "Setze die y-Koordinate gleich 0 und löse nach dem Parameter.", 2, "y-Koordinate gleich 0 setzen.")]))],
          "Setze die y-Koordinate gleich 0.", String(sol), [W("Bedingung", "y_E = 0.", `${exprTex(yE)}=0\\;\\Rightarrow\\;${L}=${sol}`)]), hintRetry: `Die y-Koordinate lautet $1 - ${L} + ${n}$. Setze diesen Term gleich 0.` },
      ],
    };
  }
  // f = (x − L)e^x: Extrempunkt (L − 1 | −e^(L−1)) auf y = −e^r → L = r + 1
  const r = pick(rng, [1, 2, 3, 4]);
  const f = E([T0(1, "x", "x"), T0(-1, L, L)], { tex: "e^{x}", inp: "e^(x)" });
  const f1 = E([T0(1, "x", "x"), T0(-1, L, L), T0(1)], { tex: "e^{x}", inp: "e^(x)" });
  const xE = poly(T0(-1), mono(1, L, 1, 0));
  const yE = E([T0(-1, `e^{${L}-1}`, `e^(${L}-1)`)]);
  const sol = r + 1;
  return {
    context: "bed3: xe",
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}. Der Extrempunkt liegt auf der Geraden y = −e${supE(r)}.`] }, mathC(`${FN(L)}(x)=${exprTex(f)}`)],
    steps: [
      { ...step("Bilde die erste Ableitung.", [slot1(`${FN(L)}'(x)=`, tfE(f1, L, [mt(E([T0(1)], { tex: "e^{x}", inp: "e^(x)" }), "Das ist nur die Ableitung des zweiten Faktors. Wende die Produktregel an.", "Der erste Faktor wurde nicht mitabgeleitet.", "Produktregel: (u·v)′ = u′·v + u·v′.", 0, "Produktregel anwenden.")]))],
        `Wende die Produktregel auf die 2 Faktoren $(x - ${L})$ und $e^{x}$ an: Welche Ableitung hat jeder?`, exprText(f1), [W("Produktregel", "u′·v + u·v′.", `${FN(L)}'(x)=1\\cdot\\mathrm{e}^{x}+(x-${L})\\mathrm{e}^{x}=${exprTex(f1)}`)]), hintRetry: `Leite zuerst $(x - ${L})$ ab: Das ergibt 1; $e^{x}$ bleibt stehen. Addiere dann $x - ${L}$ mal $e^{x}$.` },
      step("Bestimme die Extremstelle.", [slot1("x_{E}=", tfE(xE, L, [mt(E([mono(1, L, 1, 0)]), `Löse x − ${L} + 1 = 0: Das ergibt nicht x = ${L}.`, "Die 1 aus der Ableitung wurde vergessen.", "Der Klammerterm ist x − p + 1.", 0, "Klammer gleich 0 setzen.")]))],
        "e^x ist nie 0: Setze den Klammerterm gleich 0.", exprText(xE), [W("Notwendige Bedingung", "Klammer gleich 0.", `x-${L}+1=0\\;\\Rightarrow\\;x_{E}=${exprTex(xE)}`)]),
      step("Berechne die y-Koordinate des Extrempunkts.", [slot1("y_{E}=", tfE(yE, L, [mt(xE, "Das ist die x-Koordinate. Gesucht ist der y-Wert.", "Du hast die Stelle statt des Funktionswerts angegeben.", "Setze die Stelle in f ein.", 0, "y = f(Stelle).")]))],
        `Setze $x_E = ${exprTex(xE)}$ aus Schritt 2 in f ein und fasse zusammen.`, exprText(yE), [W("Einsetzen", "x_E in f.", `${FN(L)}(${L}-1)=(-1)\\mathrm{e}^{${L}-1}=${exprTex(yE)}`)]),
      { ...step(`Für welches ${L} liegt der Extrempunkt auf der Geraden y = −e${supE(r)}?`, [text(`${L} = `, N(sol, [pm(r, "Das ist der Exponent der Geraden. Vergleiche die Exponenten: " + L + " − 1 = " + r + ".", "Du hast die Exponenten nicht gleichgesetzt.", `Setze ${L} − 1 gleich dem Exponenten der Geraden.`, 2, "Exponenten vergleichen.")]))],
        `Setze die y-Koordinate −e^(${L}−1) gleich −e${supE(r)}: Was folgt für die Exponenten?`, String(sol), [W("Bedingung", "Gleiche Basis, gleiche Exponenten.", `-\\mathrm{e}^{${L}-1}=-\\mathrm{e}^{${r}}\\;\\Rightarrow\\;${L}-1=${r}\\;\\Rightarrow\\;${L}=${sol}`)]), hintRetry: `Vergleiche zuerst die Exponenten: ${L} - 1 = ${r}. Bringe dann die 1 auf die andere Seite.` },
    ],
  };
}
schar3Blocks.push(blk("schar-bedingung-parameter", byLevel((_l, r) => bedL1(r), (_l, r) => bedL2(r), (_l, r) => bedL3(r))));
void TG; void KEYS_ALL; void tf; void randInt; void choiceOf; void ({} as Opt); void ({} as Draft);
