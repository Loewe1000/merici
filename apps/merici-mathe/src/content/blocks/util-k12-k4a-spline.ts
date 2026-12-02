// Jahrgang 12/13 · Streifzug Splines (eA): spline-bedingungen-zaehlen, spline-pruefen. Siehe scratchpad q/DESIGN-KAP4.md.
// Natürliche kubische Splines durch drei Stützpunkte (0|y₀), (1|y₁), (2|y₂), exakt (Brüche).

import type { BlockDef, Content, Rng } from "../types";
import { W, aligned, blk, byLevel, choiceOf, cl, coordOf, differs, dval, fm, N, pick, pm, polyFn, retry, shuffle, slotMath, step, tx, window2, add, scale, trim, mul, val, type Opt, type Poly } from "./util-k12-k4a";
import { polyTex, derive, substTex } from "./util-k12-k4a";

export const splineBlocks: BlockDef[] = [];
const tN = (v: number) => fm(v).replace(/-/g, "−");

// ===========================================================================
// 15. spline-bedingungen-zaehlen

const CTX = [
  { art: "Eine", noun: "Achterbahnstrecke" }, { art: "Eine", noun: "Straßenführung" }, { art: "Ein", noun: "Schriftzug" }, { art: "Ein", noun: "Radweg" },
  { art: "Eine", noun: "Bobbahn" }, { art: "Eine", noun: "Skaterbahn" }, { art: "Eine", noun: "Wasserrutsche" }, { art: "Eine", noun: "Schienenstrecke" },
  { art: "Eine", noun: "Skipiste" }, { art: "Ein", noun: "Kanal" },
];
const REST: Record<number, string> = {
  0: "An den Rändern sind keine zusätzlichen Bedingungen gegeben.",
  1: "Nur am linken Rand ist f″ = 0 vorgegeben.",
  2: "An beiden Rändern ist f″ = 0 vorgegeben.",
  3: "An beiden Rändern ist f″ = 0 vorgegeben; außerdem ist am linken Rand f′ = 0 vorgegeben.",
};
const ROWS = ["Funktionswerte an den Stützstellen", "gleiche Steigung an den inneren Stützstellen", "gleiche Krümmung an den inneren Stützstellen", "Randbedingungen"];

function zaehlL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const n = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
  const c = pick(rng, CTX);
  const left = ["Streckenzug", "Polynom durch alle Punkte", "kubischer Spline"];
  const rightTxt = ["nur Funktionswerte an den Stützstellen, Stücke vom Grad 1", "ein Term höheren Grades durch alle Punkte", "Funktionswert, f′ und f″ an den inneren Stützstellen stimmen überein"];
  const order = shuffle(rng, [0, 1, 2]);
  const s1 = step("Ordne jedem Verfahren seine Beschreibung zu.", [{ t: "text", parts: [`${c.art} ${c.noun} soll durch ${n} Stützpunkte laufen.`] }, { t: "match", left, right: order.map((i) => rightTxt[i]), answer: left.map((_, i) => order.indexOf(i)),
    mistakes: [{ left: 0, right: order.indexOf(1), message: "Ein Streckenzug besteht aus Geradenstücken, nicht aus einem Term höheren Grades.", why: "Du hast das Polynom gemeint.", next: "Streckenzug: Stücke vom Grad 1.", short: "Streckenzug = Grad 1." }, { left: 2, right: order.indexOf(0), message: "Beim Spline stimmen nicht nur die Werte überein, sondern auch Steigung und Krümmung.", why: "Du hast den Streckenzug gemeint.", next: "Beim Spline gehen die Stücke glatt ineinander über.", short: "Spline: glatt." }] }],
    `Bei ${n} Stützpunkten: Welches Verfahren nutzt nur Werte, welches auch Ableitungen?`, "Streckenzug ↔ nur Werte, Polynom ↔ ein Term, Spline ↔ Werte, f′ und f″ stimmen überein.",
    [W("Zuordnung", "Jedes Verfahren hat seine eigene Bedingung.", aligned(["\\text{Streckenzug}&\\leftrightarrow\\text{nur Funktionswerte, Stücke vom Grad 1}", "\\text{Polynom}&\\leftrightarrow\\text{ein Term höheren Grades durch alle Punkte}", "\\text{Spline}&\\leftrightarrow\\text{Wert, }f^{\\prime}\\text{ und }f^{\\prime\\prime}\\text{ stimmen an den inneren Stützstellen überein}"]))]);
  const mist = [pm(3 * (n - 1), "Jeder Abschnitt hat vier Koeffizienten, nicht drei.", "Du hast mit drei Koeffizienten je Abschnitt gerechnet.", "Ein Polynom dritten Grades hat die Koeffizienten a, b, c und d.", 0, "Vier Koeffizienten.")];
  const s2 = step(`Wie viele Abschnitte hat der Spline, und wie viele Unbekannte (Koeffizienten) sind zu bestimmen?`, [{ t: "text", parts: [`${c.art} ${c.noun} soll durch ${n} Stützpunkte laufen.`] }, slotMath("\\text{Abschnitte}=\\slot{0},\\qquad\\text{Unbekannte}=\\slot{1}", [N(n - 1, [pm(n, "Zwischen n Stützpunkten liegen n − 1 Abschnitte.", "Du hast die Stützpunkte gezählt.", "Zähle die Lücken zwischen den Punkten.", 0, "Abschnitte, nicht Punkte.")]), N(4 * (n - 1), mist)])],
    `Jeder Abschnitt zwischen den ${n} Stützpunkten ist ein Polynom dritten Grades mit vier Koeffizienten.`, `${n - 1} Abschnitte; ${4 * (n - 1)} Unbekannte`,
    [W("Zählen", `${n} Stützpunkte ergeben ${n - 1} Abschnitte mit je vier Koeffizienten.`, `n=${n}\\Rightarrow\\text{Abschnitte }n-1=${n - 1},\\;\\text{Unbekannte }4\\cdot ${n - 1}=${4 * (n - 1)}`)]);
  return { steps: [s1, s2], context: `sz1 n=${n}` };
}

function zaehlRows(n: number, r: number, withGaps: boolean, wrong: (i: number, v: number) => ReturnType<typeof pm>[] = () => []): Content {
  const vals = [2 * (n - 1), n - 2, n - 2, r];
  return { t: "table", head: [["Bedingungsart"], ["Anzahl"]], rows: ROWS.map((lab, i) => [[lab], [withGaps ? N(vals[i], wrong(i, vals[i]).filter((m) => differs(m.value, vals[i]))) : tN(vals[i])]]) } as Content;
}

function zaehlL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const n = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
  const c = pick(rng, CTX);
  const r = pick(rng, [2, 2, 1, 3]);
  const mw = (i: number) => (i === 0 ? [pm(n, "Jeder der Abschnitte erfüllt zwei Werte: einen am linken, einen am rechten Ende.", "Du hast nur die Stützpunkte gezählt.", `Rechne 2 mal die Zahl der Abschnitte (${n - 1}).`, 0, "Zwei Werte je Abschnitt.")] : i === 1 || i === 2 ? [pm(n - 1, "Steigung und Krümmung müssen nur an den inneren Stützstellen übereinstimmen.", "Du hast die Randpunkte mitgezählt.", "Innere Stützstellen: ohne die beiden Randpunkte.", 0, "Nur innere Stellen.")] : []);
  const intro: Content = { t: "text", parts: [`${c.art} ${c.noun} soll durch ${n} Stützpunkte laufen; der Verlauf wird durch einen kubischen Spline beschrieben. ${REST[r]}`] };
  const s1 = step("Zähle die Bedingungen je Art.", [intro, zaehlRows(n, r, true, mw)],
    `Bei ${n} Stützpunkten trifft jeder Abschnitt zwei davon; innere Stützstellen sind die ohne die Ränder.`, ROWS.map((row, i) => `${row}: ${tN([2 * (n - 1), n - 2, n - 2, r][i])}`).join("; "),
    [W("Zählen", `${n} Stützpunkte, ${n - 1} Abschnitte, ${n - 2} innere Stützstellen.`, aligned([`\\text{Werte}&:\\ 2\\cdot ${n - 1}=${2 * (n - 1)}`, `\\text{Steigung}&:\\ ${n - 2}`, `\\text{Krümmung}&:\\ ${n - 2}`, `\\text{Rand}&:\\ ${r}`]))]);
  const unknown = 4 * (n - 1), total = unknown - 2 + r;
  const s2 = { ...step("Wie viele Bedingungen sind es insgesamt?", [intro, zaehlRows(n, r, false), slotMath("\\text{Summe}=\\slot{0}", [N(total, [pm(4 * n, "Mit vier mal der Zahl der Stützpunkte hast du zu viele Bedingungen gezählt.", "Du hast die Stützpunkte statt der Abschnitte genommen.", "Addiere die Zahlen der Tabelle.", 0, "Tabelle addieren.")])])],
    `Addiere die vier Anzahlen der Tabelle; die ${n} Stützpunkte zählst du nicht mit.`, `${total} Bedingungen`, [W("Summe", "Alle Bedingungen addieren.", `${2 * (n - 1)}+${n - 2}+${n - 2}+${r}=${total}`)]), hintRetry: `Addiere zuerst die beiden inneren Zeilen: ${n - 2} + ${n - 2} = ${2 * (n - 2)}.` };
  const O = ["genau eine Lösung", "im Allgemeinen keine Lösung", "unendlich viele Lösungen"];
  const right = total === unknown ? 0 : total > unknown ? 1 : 2;
  const wrong = (i: number): Opt => ({ text: O[i], message: total === unknown ? "Gleich viele Gleichungen wie Unbekannte: Das System ist eindeutig lösbar." : total < unknown ? "Es fehlen Bedingungen: Das System hat einen Spielraum." : "Es gibt mehr Bedingungen als Unbekannte.", why: `${unknown} Unbekannte stehen ${total} Bedingungen gegenüber: ${total === unknown ? "Die Anzahlen sind gleich." : total < unknown ? "Es gibt weniger Bedingungen als Unbekannte." : "Es gibt mehr Bedingungen als Unbekannte."}`, next: "Vergleiche die Zahl der Unbekannten (4 je Abschnitt) mit der Zahl der Bedingungen.", short: "Anzahlen vergleichen." });
  const s3 = { ...step("Was folgt aus der Anzahl der Bedingungen für das Gleichungssystem?", [{ t: "text", parts: [`${unknown} Unbekannte, ${total} Bedingungen.`] }, choiceOf(rng, O[right], [0, 1, 2].filter((i) => i !== right).map(wrong))],
    `Vergleiche ${unknown} Unbekannte mit ${total} Bedingungen.`, O[right], [W("Vergleich", "Unbekannte und Bedingungen vergleichen.", `${total}${total === unknown ? "=" : total > unknown ? ">" : "<"}${unknown}`)]) };
  return { steps: [s1, s2, s3], context: `sz2 n=${n} r=${r}` };
}

function zaehlL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  const n = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
  const r = pick(rng, [0, 1, 2, 3]);
  const c = pick(rng, CTX);
  const unknown = 4 * (n - 1), cond = 2 * (n - 1) + 2 * (n - 2) + r;
  const intro: Content = { t: "text", parts: [`${c.art} ${c.noun} soll durch ${n} Stützpunkte laufen. ${REST[r]}`] };
  const mw = (i: number) => (i === 0 ? [pm(n, "Jeder Abschnitt erfüllt zwei Werte.", "Du hast nur die Stützpunkte gezählt.", "Rechne 2 mal die Zahl der Abschnitte.", 0, "Zwei Werte je Abschnitt.")] : i === 1 || i === 2 ? [pm(n - 1, "Steigung und Krümmung müssen nur an den inneren Stützstellen übereinstimmen.", "Du hast die Randpunkte mitgezählt.", "Innere Stützstellen: ohne die beiden Randpunkte.", 0, "Nur innere Stellen.")] : []);
  const s1 = step("Zähle die Bedingungen je Art.", [intro, zaehlRows(n, r, true, mw)], `Zähle für jede Art einzeln; bei ${n} Stützpunkten stehen die Randbedingungen im Text.`, ROWS.map((row, i) => `${row}: ${tN([2 * (n - 1), n - 2, n - 2, r][i])}`).join("; "),
    [W("Zählen", `${n} Stützpunkte, ${n - 1} Abschnitte, ${n - 2} innere Stützstellen.`, aligned([`\\text{Werte}&:\\ ${2 * (n - 1)}`, `\\text{Steigung}&:\\ ${n - 2}`, `\\text{Krümmung}&:\\ ${n - 2}`, `\\text{Rand}&:\\ ${r}`]))]);
  const s2 = step("Wie viele Unbekannte und wie viele Bedingungen gibt es?", [intro, slotMath("\\text{Unbekannte}=\\slot{0},\\qquad\\text{Bedingungen}=\\slot{1}", [N(unknown, [pm(3 * (n - 1), "Jeder Abschnitt hat vier Koeffizienten, nicht drei.", "Du hast mit drei Koeffizienten je Abschnitt gerechnet.", "Ein Polynom dritten Grades hat vier Koeffizienten.", 0, "Vier Koeffizienten.")]), N(cond, [pm(unknown, "Das ist die Zahl der Unbekannten; zähle die Bedingungen aus der Tabelle.", "Du hast die Unbekannten eingetragen.", "Addiere die Zahlen aus der Tabelle.", 0, "Bedingungen summieren.")].filter((m) => differs(m.value, cond)))])],
    `Vier Koeffizienten je Abschnitt bei ${n} Stützpunkten; die Bedingungen stehen in der Tabelle aus Schritt 1.`, `${unknown} Unbekannte; ${cond} Bedingungen`, [W("Vergleich", "Vier Koeffizienten je Abschnitt; Bedingungen aus Schritt 1.", `4\\cdot ${n - 1}=${unknown},\\quad ${2 * (n - 1)}+${n - 2}+${n - 2}+${r}=${cond}`)]);
  const O = ["unendlich viele Lösungen", "genau eine Lösung", "im Allgemeinen keine Lösung"];
  const right = cond < unknown ? 0 : cond === unknown ? 1 : 2;
  const msgs = [`${cond} Gleichungen für ${unknown} Unbekannte lassen einen Spielraum.`, `${cond} Gleichungen für ${unknown} Unbekannte: Die Anzahlen stimmen nicht überein.`, `${cond} Gleichungen für ${unknown} Unbekannte: Es sind nicht mehr Gleichungen als Unbekannte.`];
  void msgs;
  const wrong = (i: number): Opt => ({ text: O[i], message: cond < unknown ? "Es fehlen Bedingungen: Das System ist unterbestimmt und hat einen Spielraum." : cond > unknown ? "Es gibt zu viele Bedingungen: Das System ist überbestimmt." : "Die Anzahlen stimmen überein: Das System ist eindeutig lösbar.", why: `${cond} Bedingungen stehen ${unknown} Unbekannten gegenüber: ${cond < unknown ? "Es gibt weniger Bedingungen als Unbekannte." : cond > unknown ? "Es gibt mehr Bedingungen als Unbekannte." : "Die Anzahlen stimmen überein."}`, next: "Vergleiche die Zahl der Unbekannten mit der Zahl der Bedingungen.", short: "Anzahlen vergleichen." });
  const s3 = { ...step("Was folgt für das Gleichungssystem?", [{ t: "text", parts: [`${unknown} Unbekannte, ${cond} Bedingungen.`] }, choiceOf(rng, O[right], [0, 1, 2].filter((i) => i !== right).map(wrong))], `Vergleiche ${unknown} Unbekannte mit ${cond} Bedingungen: weniger, gleich viel oder mehr?`, O[right], [W("Folgerung", "Anzahlen vergleichen.", `${cond}${cond < unknown ? "<" : cond === unknown ? "=" : ">"}${unknown}`)]) };
  return { steps: [s1, s2, s3], context: `sz3 n=${n} r=${r}` };
}
splineBlocks.push(blk("spline-bedingungen-zaehlen", byLevel((_l, r) => zaehlL1(r), (_l, r) => zaehlL2(r), (_l, r) => zaehlL3(r))));

// ===========================================================================
// 16. spline-pruefen

interface Sp { y: number[]; M1: number; s1: Poly; s2u: Poly }
function makeSpline(y: number[]): Sp {
  const M1 = 1.5 * (y[0] - 2 * y[1] + y[2]);
  const s1: Poly = [y[0], y[1] - M1 / 6 - y[0], 0, M1 / 6];
  const s2u: Poly = [y[1], -M1 / 3 - y[1] + y[2], M1 / 2, -M1 / 6];
  return { y, M1, s1, s2u };
}
/** Polynom in u = x − 1 als Polynom in x */
const toX = (pu: Poly): Poly => { let out: Poly = [0]; let pw: Poly = [1]; trim(pu).forEach((c) => { out = add(out, scale(pw, c)); pw = mul(pw, [-1, 1]); }); return trim(out); };
const niceCoef = (p: Poly) => p.every((c) => Math.abs(c * 12 - Math.round(c * 12)) < 1e-9 && Math.abs(c) <= 12);

function splineCoord(sp: Sp): Content {
  const s2x = toX(sp.s2u);
  const ys = [sp.y[0], sp.y[1], sp.y[2]];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  for (let k = 0; k <= 40; k++) { const x = k / 20; lo = Math.min(lo, val(x <= 1 ? sp.s1 : s2x, x)); hi = Math.max(hi, val(x <= 1 ? sp.s1 : s2x, x)); }
  const w = window2(0, 2, lo, hi, { keepZero: true, padX: 0.5 });
  return coordOf(w, { graphs: [{ fn: polyFn(sp.s1.map((c) => cl(c, 6))), domain: [0, 1] }, { fn: polyFn(s2x.map((c) => cl(c, 6))), domain: [1, 2] }], dots: [[0, ys[0]], [1, ys[1]], [2, ys[2]]], vlines: [{ x: 1 }] }) as Content;
}
const spTex = (s1: Poly, s2u: Poly): string => aligned([`s_{1}(x)&=${polyTex(s1)} &&\\text{für } 0\\le x\\le 1`, `s_{2}(x)&=${polyTex(s2u, { v: "(x-1)" })} &&\\text{für } 1\\le x\\le 2`]);

function pruefTable(label: string, l: number, r: number, mist: ReturnType<typeof pm>[], mistR: ReturnType<typeof pm>[]): Content {
  return { t: "table", head: [["Größe"], ["s₁"], ["s₂"]], rows: [[[label], [N(l, mist.filter((m) => differs(m.value, l)))], [N(r, mistR.filter((m) => differs(m.value, r)))]]] } as Content;
}

function pruefen(rng: Rng, level: 1 | 2 | 3): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const y = [pick(rng, [-2, -1, 0, 1, 2, 3]), pick(rng, [-2, -1, 0, 1, 2, 3, 4]), pick(rng, [-2, -1, 0, 1, 2, 3])];
    if ((y[0] + y[2]) % 2 !== 0) return null;
    const sp = makeSpline(y);
    if (Math.abs(sp.M1) < 1e-9) return null;
    let { s1, s2u } = sp;
    let violated: "w" | "s" | "k" | null = null;
    if (rng() < (level === 3 ? 0.67 : 0.4)) {
      violated = level === 1 ? pick(rng, ["s", "w"] as const) : pick(rng, ["k", "s", "w"] as const);
      const d = pick(rng, [-2, -1, 1, 2]);
      const idx = violated === "w" ? 0 : violated === "s" ? 1 : 2;
      const q = [...s2u];
      q[idx] += violated === "k" ? d / 2 : d;
      q[3] -= violated === "k" ? d / 2 : d;
      s2u = q;
    }
    if (!niceCoef(s1) || !niceCoef(s2u)) return null;
    const cd = splineCoord({ ...sp, s1, s2u });
    const intro: Content[] = [{ t: "text", parts: ["Durch die Stützpunkte (0 | " + tN(y[0]) + "), (1 | " + tN(y[1]) + ") und (2 | " + tN(y[2]) + ") ist eine Kurve s aus zwei Teilen gegeben, die durch diese Punkte laufen soll:"] }, { t: "math", tex: spTex(s1, s2u), align: "left" }, cd];
    const s2x = toX(s2u);
    const v1 = val(s1, 1), v2 = val(s2u, 0);
    const d1 = dval(s1, 1, 1), d2 = dval(s2u, 0, 1);
    const c1 = dval(s1, 1, 2), c2 = dval(s2u, 0, 2);
    void s2x;
    const tableMist = (ord: number, a: number, b: number) => {
      const lower = ord === 1 ? [pm(v1, "Das ist der Funktionswert; gesucht ist die Steigung.", "Du hast nicht abgeleitet.", "Leite jeden Teil ab und setze die Stelle ein.", 0, "Ableiten.")] : ord === 2 ? [pm(d1, "Das ist die Steigung; gesucht ist die Krümmung.", "Du hast nur einmal abgeleitet.", "Leite noch einmal ab.", 0, "Zweimal ableiten.")] : [];
      void a; void b;
      return lower;
    };
    const mkTab = (label: string, ord: number, a: number, b: number): Content => ({ t: "table", head: [["Größe"], ["s₁"], ["s₂"]], rows: [[[label], [N(a, tableMist(ord, a, b).filter((m) => differs(m.value, a)))], [N(b, [...tableMist(ord, a, b), ...(ord === 1 ? [pm(cl(d1 + 0, 6), "Beim zweiten Teil steht die Klammer (x − 1): Setze x = 1, also u = 0.", "Du hast in die Klammer x = 1 anders eingesetzt.", "Setze x = 1 ein; die Klammer wird 0.", 0, "Klammer wird 0.")] : [])].filter((m) => differs(m.value, b)))]]] } as Content);
    void pruefTable;
    const wSub = (ord: number) => {
      const pr = "'".repeat(ord);
      const p1 = derive(s1, ord), p2 = derive(s2u, ord);
      const r1 = ord === 0 ? v1 : ord === 1 ? d1 : c1, r2 = ord === 0 ? v2 : ord === 1 ? d2 : c2;
      return aligned([ord === 0 ? `s_{1}(1)&=${substTex(s1, 1)}=${tx(r1)}` : `s_{1}${pr}(x)&=${polyTex(p1)}\\Rightarrow s_{1}${pr}(1)=${tx(r1)}`, ord === 0 ? `s_{2}(1)&=${tx(r2)}\\;\\text{(die Klammern werden 0)}`
        : `s_{2}${pr}(x)&=${polyTex(p2, { v: "(x-1)" })}\\Rightarrow s_{2}${pr}(1)=${tx(r2)}`]);
    };
    const steps = [] as ReturnType<typeof step>[];
    const sub = (ord: number, title: string, text: string) => W(title, text, wSub(ord));
    steps.push({ ...step("Berechne die Funktionswerte beider Teile an der Stützstelle x = 1.", [...intro, mkTab("Wert bei x = 1", 0, v1, v2)], `Setze x = 1 in beide Teile ein und vergleiche die Werte.`, `s₁(1) = ${tN(v1)}; s₂(1) = ${tN(v2)}`, [sub(0, "Funktionswerte", "Beide Teile bei x = 1.")]), hintRetry: `Bei x = 1 wird (x − 1) in s₂ zu 0. Danach setzt du x = 1 in s₁ ein.` });
    steps.push(step("Berechne die Steigungen beider Teile bei x = 1.", [...intro, mkTab("Steigung bei x = 1", 1, d1, d2)], `Leite beide Teile ab, setze x = 1 ein und vergleiche die Steigungen.`, `s₁′(1) = ${tN(d1)}; s₂′(1) = ${tN(d2)}`, [sub(1, "Steigungen", "Erst ableiten, dann einsetzen.")]));
    if (level === 1) {
      const ok = !differs(v1, v2) && !differs(d1, d2);
      const O = ["ja", "nein"]; const order = shuffle(rng, [0, 1]);
      steps.push(step("Gehen die beiden Teile an der Stelle x = 1 stetig und knickfrei ineinander über?", [...intro, { t: "choice", options: order.map((i) => O[i]), answer: [order.indexOf(ok ? 0 : 1)] }], `Vergleiche bei x = 1 die Werte und Steigungen von $s_{1}$ und $s_{2}$.`, ok ? "ja" : "nein", [W("Vergleich", "Werte und Steigungen vergleichen.", aligned([`\\text{Werte}&:\\ ${tx(v1)}${differs(v1, v2) ? "\\neq " : "="}${tx(v2)}`, `\\text{Steigungen}&:\\ ${tx(d1)}${differs(d1, d2) ? "\\neq " : "="}${tx(d2)}`]))]));
      return { steps, context: `sp1` };
    }
    steps.push(step("Berechne die Krümmungen beider Teile bei x = 1.", [...intro, mkTab("Krümmung bei x = 1", 2, c1, c2)], `Leite noch einmal ab, setze x = 1 ein und vergleiche die Krümmungen.`, `s₁″(1) = ${tN(c1)}; s₂″(1) = ${tN(c2)}`, [sub(2, "Krümmungen", "Zweimal ableiten, dann einsetzen.")]));
    if (level === 2) {
      const r0 = dval(s1, 0, 2), r2 = dval(s2u, 1, 2);
      steps.push(step("Prüfe die Randbedingungen: Berechne s₁″(0) und s₂″(2).", [...intro, slotMath("s_{1}''(0)=\\slot{0},\\qquad s_{2}''(2)=\\slot{1}", [N(r0), N(r2)])], `Setze x = 0 und x = 2 in die zweiten Ableitungen ein: Ist $s''$ an beiden Rändern 0?`, `s₁″(0) = ${tN(r0)}; s₂″(2) = ${tN(r2)}`,
        [W("Ränder", "Zweite Ableitungen an den Rändern.", aligned([`s_{1}''(0)&=${tx(r0)}`, `s_{2}''(2)&=${tx(r2)}`]))]));
      const ok = !differs(r0, 0) && !differs(r2, 0);
      const O = ["ja", "nein"]; const order = shuffle(rng, [0, 1]);
      steps.push(step("Ist s ein kubischer Spline mit s″ = 0 an den Rändern?", [...intro, { t: "choice", options: order.map((i) => O[i]), answer: [order.indexOf(ok ? 0 : 1)] }], `Vergleiche an x = 1 zuerst die Werte, dann die Steigungen und Krümmungen; prüfe zum Schluss $s''(0)$ und $s''(2)$.`, ok ? "ja" : "nein", [W("Fazit", ok ? "Werte, Steigungen, Krümmungen und Ränder stimmen überein." : `${differs(v1, v2) ? `Die Funktionswerte sind verschieden (${tx(v1)} ≠ ${tx(v2)}).` : differs(d1, d2) ? `Die Steigungen sind verschieden (${tx(d1)} ≠ ${tx(d2)}).` : differs(c1, c2) ? `Die Krümmungen sind verschieden (${tx(c1)} ≠ ${tx(c2)}).` : `Die Randbedingung ist verletzt (s₁″(0) = ${tx(r0)}, s₂″(2) = ${tx(r2)}).`}`, ok ? "s\\text{ ist ein natürlicher Spline}" : "s\\text{ ist kein natürlicher Spline}")]));
      return { steps, context: "sp2" };
    }
    const cond = [["Funktionswert", differs(v1, v2)], ["erste Ableitung", differs(d1, d2)], ["zweite Ableitung", differs(c1, c2)]] as [string, boolean][];
    const badC = cond.find((c) => c[1]);
    const bad = badC ? badC[0] : "keine Bedingung";
    const names = ["Funktionswert", "erste Ableitung", "zweite Ableitung", "keine Bedingung"];
    const wrongs: Opt[] = names.filter((c) => c !== bad).map((c) => ({ text: c, message: c === "keine Bedingung" ? "Eine der Tabellen zeigt verschiedene Zahlen." : `Die ${c === "Funktionswert" ? "Funktionswerte" : c === "erste Ableitung" ? "Steigungen" : "Krümmungen"} stimmen überein.`, why: "Diese Bedingung ist erfüllt.", next: "Vergleiche die drei Tabellen nacheinander.", short: "Tabellen vergleichen." }));
    steps.push(step("Welche Bedingung an der Stützstelle x = 1 ist verletzt (oder keine)?", [...intro, choiceOf(rng, bad, wrongs)], `Vergleiche an (1 | ${tN(y[1])}) die Werte, dann die Steigungen, dann die Krümmungen in den Tabellen.`, bad, [W("Vergleich", badC ? "Die erste Bedingung, bei der die Zahlen verschieden sind." : "Alle drei Paare sind gleich: s ist an der Naht ein Spline.", aligned([`${tx(v1)}&${differs(v1, v2) ? "\\neq" : "="}${tx(v2)}`, `${tx(d1)}&${differs(d1, d2) ? "\\neq" : "="}${tx(d2)}`, `${tx(c1)}&${differs(c1, c2) ? "\\neq" : "="}${tx(c2)}`]))]));
    void violated;
    return { steps, context: `sp3 ${bad}` };
  });
}
splineBlocks.push(blk("spline-pruefen", byLevel((_l, r) => pruefen(r, 1), (_l, r) => pruefen(r, 2), (_l, r) => pruefen(r, 3))));
