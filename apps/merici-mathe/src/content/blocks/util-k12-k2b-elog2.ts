// Jahrgang 12/13 · Kapitel 2.6 Exponentialgleichungen und natürlicher Logarithmus (Teil 2):
// elog-ausklammern, elog-substitution, elog-wachstum-modell, elog-fehlersuche. Siehe scratchpad q/DESIGN-KAP2.md, 2.6.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import {
  ensure, near, C, S, T, blk, chc, coin, div, fmt, lnC, mathGap, mathOf, mis, nIn, nTex, nn, nnR, pick, randInt, retry, shuffle, text, tm, withRetry, wl, type Keys, type TMis,
} from "./util-k12-k2b";
import { divK, kC } from "./util-k12-k2b-elog";
import { G, R as Row, fixRowStep, rowsContent, type RRow, type RS } from "./util-k12-fehlerab";

export const elog2Blocks: BlockDef[] = [];
const nz = (rng: Rng, lo: number, hi: number): number => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });
const KE: Keys = { exp: true, ln: true, fraction: true };
const lnIn = (a: number): string => lnC(a).inp;

// ===========================================================================
// 5. elog-ausklammern

interface Sol { tex: string; val: number }
const solSetTex = (sols: Sol[]): string => `L=\\{${sols.map((s) => s.tex).join(";\\ ")}\\}`;
const sortSols = (sols: Sol[]) => [...sols].sort((a, b) => a.val - b.val);
const sig = (sols: Sol[]) => sortSols(sols).map((s) => s.val.toFixed(6)).join("|");
const lnSol = (c: number, k: number): Sol => ({ tex: divK(lnC(c), k).tex, val: Math.log(c) / k });
const zeroSol: Sol = { tex: "0", val: 0 };
const numSol = (v: number): Sol => ({ tex: nTex(v), val: v });

/** vier verschiedene Lösungsmengen: richtig + Ablenker (Teilmenge, falscher Wert, Zusatzwert) */
function solOptions(rng: Rng, right: Sol[], wrongs: Sol[]): { options: string[]; correct: number } {
  const cands: Sol[][] = [];
  if (right.length >= 2) right.forEach((_, i) => cands.push(right.filter((__, j) => j !== i)));
  wrongs.forEach((w) => { cands.push([...right, w]); cands.push([w]); right.forEach((_, i) => cands.push(right.map((r, j) => (j === i ? w : r)))); });
  const seen = new Set([sig(right)]);
  const picked: Sol[][] = [];
  for (const c of shuffle(rng, cands)) { if (c.length && !seen.has(sig(c))) { seen.add(sig(c)); picked.push(c); if (picked.length === 3) break; } }
  const all = shuffle(rng, [right, ...picked]);
  return { options: all.map((s) => `$${solSetTex(sortSols(s))}$`), correct: all.indexOf(right) };
}

const FACTOR_NEXT = "Setze jeden Faktor einzeln gleich 0; e hoch (…) wird nie 0.";

function setStep(rng: Rng, eq: string, right: Sol[], wrongs: Sol[], hint: string, why: string, worked: ReturnType<typeof wl>[]): ReturnType<typeof S> {
  const { options, correct } = solOptions(rng, right, wrongs.filter((w) => !right.some((r) => Math.abs(r.val - w.val) < 1e-9)));
  const mc = chc(rng, options, correct, Object.fromEntries(options.map((_, i) => [i, { message: "Diese Lösungsmenge stimmt nicht.", why, next: FACTOR_NEXT, short: "Diese Menge passt nicht." }])), { keep: true });
  return S("Welche Lösungsmenge gehört zur Gleichung?", [mathOf(eq), mc], hint, `$${solSetTex(sortSols(right))}$`, worked);
}

function ausklammernTask(level: number, rng: Rng) {
  if (level === 1) {
    const a = nz(rng, -5, 5), k = pick(rng, [1, 2, -1, 3, 1, 2]);
    const kx = k === 1 ? "x" : k === -1 ? "-x" : `${k}x`;
    const t = pick(rng, ["m1", "e", "none", "none", "m1"]);
    const f2 = t === "m1" ? `e^{${kx}}-1` : t === "e" ? `e^{${kx}}-e` : `e^{${kx}}+${randInt(rng, 1, 4)}`;
    const lin = `x${a < 0 ? "+" : "-"}${Math.abs(a)}`;
    const second: Sol | null = t === "m1" ? zeroSol : t === "e" ? numSol(1 / k) : null;
    const right = second && Math.abs(second.val - a) > 1e-9 ? [numSol(a), second] : [numSol(a)];
    const f2f = (x: number) => (t === "m1" ? Math.exp(k * x) - 1 : t === "e" ? Math.exp(k * x) - Math.E : 1);
    ensure(right.every((s0) => near((s0.val - a) * f2f(s0.val), 0, 1e-9)) && (second !== null || Math.abs(f2f(a)) > 0), "Nullstellen L1");
    const wrongs: Sol[] = [zeroSol, numSol(1), numSol(-a), lnSol(2, 1), numSol(a + 1)];
    const eq = `\\left(${lin}\\right)\\left(${f2}\\right)=0`;
    const eqShown = coin(rng) ? eq : `f(x)=\\left(${lin}\\right)\\left(${f2}\\right)`;
    const asNull = eqShown !== eq;
    const opts = [`$${lin}$`, `$${f2}$`, `$e^{${kx}}$`, `$x$`];
    const solvable = second !== null;
    const missing: Record<number, { message: string; why: string; next: string; short: string }> = solvable ? { 1: { message: "Prüfe auch die Faktoren, die du nicht angekreuzt hast.", why: "Jeder Faktor wird einzeln untersucht: Kann er 0 werden?", next: "Setze jeden Faktor gleich 0 und prüfe, ob die Gleichung eine Lösung hat.", short: "Jeden Faktor einzeln prüfen." } } : {};
    const mc1 = chc(rng, opts, solvable ? [0, 1] : [0], {
      1: { message: solvable ? "" : "e hoch (…) plus eine positive Zahl ist immer größer als 0.", why: "e hoch (…) ist immer positiv, plus eine positive Zahl bleibt positiv.", next: "Kann e hoch (…) plus eine positive Zahl 0 werden?", short: "Dieser Faktor ist nie 0." },
      2: { message: "e hoch (…) ist nie 0.", why: "Eine Potenz mit der Basis e ist immer größer als 0.", next: "Welche Faktoren können überhaupt 0 werden?", short: "e^(…) ist nie 0." },
      3: { message: "Der Faktor x kommt in der Gleichung nicht vor.", why: "Nur die Faktoren des Produkts zählen.", next: "Lies die Faktoren in den Klammern ab.", short: "x ist kein Faktor." },
    }, { multiple: true, missing });
    const s1 = S(asNull ? "Welche Faktoren können 0 werden, wenn f(x) = 0 ist?" : "Welche Faktoren können 0 werden?", [mathOf(eqShown), mc1], `In $${eqShown}$ stehen 2 Klammern: Welche kann für ein x gleich 0 werden?`, solvable ? "Beide Klammern können 0 werden." : "Nur die Klammer mit x kann 0 werden.",
      [wl("Nullprodukt", "Ein Produkt ist genau dann 0, wenn einer seiner Faktoren 0 ist.", `(${lin})\\left(${f2}\\right)=0`), wl("Faktoren prüfen", solvable ? "Beide Klammern können 0 werden." : "Die zweite Klammer ist immer positiv.", solvable ? `${lin}=0\\ \\text{ oder }\\ ${f2}=0` : `${f2}>0`)]);
    const s2 = setStep(rng, eq, right, wrongs, `In $${eq}$: Setze jede Klammer einzeln gleich 0. Welchen x-Wert liefert sie?`, "Jede Lösung eines Faktors ist eine Lösung der Gleichung; nur lösbare Faktoren zählen.",
      [wl("Erster Faktor", "Aus dem ersten Faktor.", `${lin}=0\\Rightarrow x=${nTex(a)}`), wl("Zweiter Faktor", solvable ? "Aus dem zweiten Faktor." : "Der zweite Faktor wird nie 0.", solvable ? `${f2}=0\\Rightarrow x=${second!.tex}` : `${f2}>0`), wl("Lösungsmenge", "Alle Lösungen zusammen.", solSetTex(sortSols(right)))]);
    return { context: `l1-${t}`, intro: [text(asNull ? "Bestimme die Nullstellen von f." : "Löse die Gleichung.")], steps: [s1, s2] };
  }
  if (level === 2) {
    const j = pick(rng, [1, 2, 3, 1, 2]);
    const k = pick(rng, [1, 2, -1]);
    const c = pick(rng, [3, 4, 5, 8, 9]);
    const m = k + j;
    if (m === 0 || m === k) return ausklammernTask(level, rng);
    const e1 = `e^{${m === 1 ? "" : m}x}`, e0 = `e^{${k === 1 ? "" : k === -1 ? "-" : k}x}`;
    const eq = `${e1}-${c}${e0}=0`;
    const inner = `e^{${j === 1 ? "" : j}x}-${c}`;
    const jx = j === 1 ? "x" : `${j}x`;
    const sol = lnSol(c, j);
    ensure(near(Math.exp(m * sol.val), c * Math.exp(k * sol.val), 1e-9), "Ausklammern L2");
    const inp = `e^(${j === 1 ? "" : j}x)-${c}`;
    const s1 = withRetry(S("Klammere die kleinere Hochzahl aus.", [mathOf(eq), mathGap(`${e1}-${c}${e0}=${e0}\\left(\\slot{0}\\right)`, T(inp, KE, [
      tm(`e^(${m === 1 ? "" : m}x)-${c}`, "Die Potenz e hoch (…) wird beim Ausklammern durch e hoch (kleinere Hochzahl) geteilt.", "Beim Ausklammern von e^(kx) bleibt vom ersten Summanden e^((m−k)x) übrig.", "Teile beide Summanden durch den ausgeklammerten Faktor und subtrahiere die Hochzahlen.", "Die Hochzahl wurde nicht verkleinert.", { tag: "Hochzahl nicht verkleinert", code: "ausklammern.hochzahl" }),
      tm(`e^(${j === 1 ? "" : j}x)+${c}`, "Das Vorzeichen vor der Zahl stimmt nicht.", "Der zweite Summand hat ein Minus: Es bleibt in der Klammer.", "Teile jeden Summanden einzeln durch den Faktor.", "Vorzeichen übernehmen.", { tag: "Vorzeichen", code: "ausklammern.vorzeichen" }),
    ]))], `In $${eq}$: Welche der Potenzen $${e1}$ und $${e0}$ hat die kleinere Hochzahl?`, `$${e1}-${c}${e0}=${e0}\\left(${inner}\\right)$`,
      [wl("Ausgangsterm", "Beide Summanden enthalten eine Potenz von e.", eq), wl("Ausklammern", "Die Potenz mit der kleineren Hochzahl wird ausgeklammert.", `${e0}\\left(${inner}\\right)=0`)]),
      `Nach dem Ausklammern von $${e0}$ bleibt vom ersten Summanden $e^{${jx}}$ übrig. Teile den zweiten Summanden genauso.`);
    const wrongs: Sol[] = [lnSol(c, 1), { tex: sol.tex.startsWith("-") ? sol.tex.slice(1) : `-${sol.tex}`, val: -sol.val }, numSol(c / j), zeroSol, lnSol(c * c, 1)];
    const s2 = setStep(rng, `${e0}\\left(${inner}\\right)=0`, [sol], wrongs, `In $${e0}(${inner})=0$: Der Faktor $${e0}$ wird nie 0. Was muss dann für $${inner}$ gelten?`, "Nur die Klammer kann 0 werden. Aus e hoch (jx) = c folgt jx = ln(c).",
      [wl("Nullprodukt", "e hoch (…) ist nie 0, also muss die Klammer 0 sein.", `${inner}=0`), wl("Isolieren", "e hoch (…) auf eine Seite.", `e^{${jx}}=${c}`), wl("Logarithmieren", "ln anwenden, dann nach x auflösen.", `${jx}=\\ln(${c})\\Rightarrow x=${sol.tex}`)]);
    return { context: `l2-j${j}-k${k}`, intro: [text("Löse die Gleichung.")], steps: [s1, s2] };
  }
  const n = pick(rng, [1, 2, 2, 3]), k = pick(rng, [1, 2, 3, -1, -2]), c = pick(rng, [2, 3, 4, 5, 10]);
  const kx = k === 1 ? "x" : k === -1 ? "-x" : `${k}x`;
  const xn = n === 1 ? "x" : `x^{${n}}`;
  const eq = `${xn}e^{${kx}}-${c}${xn}=0`;
  const sol = lnSol(c, k);
  ensure(near(Math.exp(k * sol.val), c, 1e-9), "Ausklammern L3");
  const s1 = withRetry(S("Klammere den gemeinsamen Faktor aus.", [mathOf(eq), mathGap(`${xn}e^{${kx}}-${c}${xn}=${xn}\\left(\\slot{0}\\right)`, T(`e^(${k === 1 ? "" : k === -1 ? "-" : k}x)-${c}`, KE, [
    tm(`${xn.replace("^{", "^").replace("}", "")}*e^(${k === 1 ? "" : k}x)-${c}`, "Der Faktor steht schon vor der Klammer.", "Beim Ausklammern von x^n bleibt in der Klammer nur e^(…) − c.", "Teile jeden Summanden durch x^n.", "Der Faktor x^n bleibt nicht noch einmal in der Klammer.", { tag: "Faktor doppelt", code: "ausklammern.doppelt" }),
    tm(`e^(${k === 1 ? "" : k === -1 ? "-" : k}x)+${c}`, "Das Vorzeichen vor der Zahl stimmt nicht.", "Der zweite Summand hat ein Minus: Es bleibt in der Klammer.", "Teile jeden Summanden einzeln durch den Faktor.", "Vorzeichen übernehmen.", { tag: "Vorzeichen", code: "ausklammern.vorzeichen" }),
  ]))], `In $${eq}$: Welcher Faktor steckt in beiden Summanden, und was bleibt nach dem Teilen?`, `$${xn}\\left(e^{${kx}}-${c}\\right)=0$`,
    [wl("Ausgangsterm", "Beide Summanden enthalten dieselbe Potenz von x.", eq), wl("Ausklammern", "Die Potenz von x wird ausgeklammert.", `${xn}\\left(e^{${kx}}-${c}\\right)=0`)]),
    `Der erste Summand ergibt geteilt durch $${xn}$ den Rest $e^{${kx}}$. Nimm den zweiten Summanden genauso.`);
  const wrongs: Sol[] = [lnSol(c, 1), numSol(0), { tex: sol.tex.startsWith("-") ? sol.tex.slice(1) : `-${sol.tex}`, val: -sol.val }, lnSol(c * 2, k)];
  const s2 = setStep(rng, `${xn}\\left(e^{${kx}}-${c}\\right)=0`, [zeroSol, sol], wrongs.filter((w) => Math.abs(w.val) > 1e-9 || false), `In $${xn}\\cdot e^{${kx}}-${c}${xn}=0$: Welche 2 Lösungen liefern der x-Faktor und die Klammer?`, `Der Faktor ${xn} wird für x = 0 zu 0; die Klammer liefert x = ln(c) durch k.`,
    [wl("Erster Faktor", "Die Potenz von x ist 0 für x = 0.", `${xn}=0\\Rightarrow x=0`), wl("Zweiter Faktor", "Die Klammer ist 0 für:", `e^{${kx}}=${c}\\Rightarrow x=${sol.tex}`), wl("Lösungsmenge", "Beide Lösungen gehören dazu.", solSetTex(sortSols([zeroSol, sol])))]);
  return { context: `l3-n${n}-k${k}`, intro: [text("Löse die Gleichung.")], steps: [s1, s2] };
}
elog2Blocks.push(blk("elog-ausklammern", (level, rng) => ausklammernTask(level, rng)));

// ===========================================================================
// 6. elog-substitution

function pickRoots(level: number, rng: Rng): [number, number] {
  return retry(() => { const r = pickRoots0(level, rng); return r[0] + r[1] !== 0 ? r : null; });
}
function pickRoots0(level: number, rng: Rng): [number, number] {
  const pos = [2, 3, 4, 5, 6, 8, 9];
  if (level === 1) {
    const r = rng();
    if (r < 0.12) { const z = pick(rng, pos); return [z, z]; }
    if (r < 0.28) return [-pick(rng, [1, 2, 3, 4]), pick(rng, pos)];
    const a = pick(rng, pos), b = retry(() => { const v = pick(rng, pos); return v !== a ? v : null; });
    return a < b ? [a, b] : [b, a];
  }
  if (level === 2) {
    const r = rng();
    if (r < 0.2) return [0, pick(rng, pos)];
    return [-pick(rng, [1, 2, 3, 4, 5, 6]), pick(rng, [2, 3, 4, 5, 6])];
  }
  return [-pick(rng, [1, 2, 3, 4, 5, 6, 15]), pick(rng, [2, 3, 4, 5, 6, 9])];
}

const lnTexZ = (z: number): string => `\\ln(${nTex(z)})`;
const zMath = (z: number) => `z=${nTex(z)}`;

function substTask(level: number, rng: Rng) {
  const [z1, z2] = pickRoots(level, rng);
  ensure(z1 <= z2, "Reihenfolge der Wurzeln");
  const p = -(z1 + z2), q = z1 * z2;
  ensure(near(z1 * z1 + p * z1 + q, 0) && near(z2 * z2 + p * z2 + q, 0), "Wurzeln der quadratischen Gleichung");
  const pTex = (v: number) => (v === 0 ? "" : `${v > 0 ? "+" : "-"}${Math.abs(v) === 1 ? "" : Math.abs(v)}`);
  let eq: string, ctx: string;
  if (level < 3) {
    eq = `e^{2x}${p === 0 ? "" : `${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}e^{x}`}${q === 0 ? "" : `${q > 0 ? "+" : "-"}${Math.abs(q)}`}=0`;
    ctx = `n${level}`;
  } else if (rng() < 0.5) {
    // e^(2x) + P e^x = Q  (Q = −z1·z2 > 0)
    const P = p, Q = -q;
    eq = `e^{2x}${P === 0 ? "" : `${P > 0 ? "+" : "-"}${Math.abs(P) === 1 ? "" : Math.abs(P)}e^{x}`}=${Q}`;
    ctx = "n3-rhs";
  } else {
    // e^x − s − t/e^x = 0 → z² − s z − t = 0, p = −s, q = −t
    const s = -p, t = -q;
    eq = `e^{x}${s === 0 ? "" : `${s > 0 ? "-" : "+"}${Math.abs(s)}`}-\\frac{${t}}{e^{x}}=0`;
    ctx = "n3-bruch";
  }
  const norm = `z^{2}+\\slot{0}z+\\slot{1}=0`;
  const pM: Mistake[] = [mis(-p, "Prüfe das Vorzeichen von p.", "In z² + p·z + q = 0 steht p genau so, wie es in der Gleichung vor e^x steht (nach Umformen auf 0).", "Bringe alles auf eine Seite, bevor du p und q abliest.", 0, "Vorzeichen von p.")];
  const qM: Mistake[] = [mis(-q, "Prüfe das Vorzeichen von q.", "Beim Umformen auf die Form „… = 0“ wechselt q das Vorzeichen, wenn es auf der anderen Seite stand.", "Bringe alles auf eine Seite, bevor du q abliest.", 0, "Vorzeichen von q.")];
  const s1 = S("Substituiere und schreibe die Gleichung als quadratische Gleichung in z.", [mathOf(eq), mathGap(norm, nn(p, pM, { decimal: true }), nn(q, qM, { decimal: true }))],
    ctx === "n3-bruch" ? `In $${eq}$: Multipliziere zuerst mit $e^{x}$. Welche Potenz von e steht dann in jedem Summanden?` : `In $${eq}$: Schreibe $e^{2x}$ als $(e^{x})^{2}$. Welcher Term wiederholt sich dann?`, `$z^2${pTex(p)}z${q === 0 ? "" : `${q > 0 ? "+" : "-"}${Math.abs(q)}`}=0$`,
    [wl("Substitution", "Setze z = e^x. Dann ist e^(2x) = z².", "z=e^{x},\\quad e^{2x}=z^{2}"), ...(level === 3 ? [wl("Normalform", ctx === "n3-bruch" ? "Mit e^x multiplizieren und alles auf eine Seite." : "Alles auf eine Seite bringen.", `z^{2}${pTex(p)}z${q === 0 ? "" : `${q > 0 ? "+" : "-"}${Math.abs(q)}`}=0`)] : [wl("Quadratische Gleichung", "Die Gleichung hat jetzt nur noch z.", `z^{2}${pTex(p)}z${q === 0 ? "" : `${q > 0 ? "+" : "-"}${Math.abs(q)}`}=0`)])]);
  const zM = (v: number): Mistake[] => [mis(-v, "Prüfe das Vorzeichen der Lösung.", "Aus (z − z₀)(z − z₁) = 0 folgt z = z₀ bzw. z = z₁ mit dem Vorzeichen, das die Probe bestätigt.", "Setze deine Zahlen in die quadratische Gleichung ein.", 0, "Vorzeichen der Lösung.")].filter((m) => m.value !== v);
  const disc = p * p - 4 * q;
  const discRetry = disc !== z1 && disc !== z2
    ? `Rechne zuerst die Diskriminante aus: ${nTex(p)} zum Quadrat minus das Vierfache von ${nTex(q)}, das ergibt ${nTex(disc)}. Ziehe daraus die Wurzel.`
    : undefined;
  const s2 = withRetry(S("Löse die quadratische Gleichung. Gib z₁ ≤ z₂ an.", [mathOf(`z^{2}${pTex(p)}z${q === 0 ? "" : `${q > 0 ? "+" : "-"}${Math.abs(q)}`}=0`), text("z₁ = ", nn(z1, zM(z1), { decimal: true }), ",  z₂ = ", nn(z2, zM(z2), { decimal: true }))],
    `In z²${pTex(p)}z${q === 0 ? "" : (q > 0 ? "+" : "−") + nTex(Math.abs(q))}=0: Welche zwei Zahlen haben das Produkt ${nTex(q)} und die Summe ${nTex(-p)}?`, `$z_1=${nTex(z1)},\\ z_2=${nTex(z2)}$`,
    [wl("Linearfaktoren", "Zerlege die quadratische Gleichung.", `\\left(z-${par(z1)}\\right)\\left(z-${par(z2)}\\right)=0`), wl("Lösungen", "Jeder Faktor wird 0.", `z_1=${nTex(z1)},\\ z_2=${nTex(z2)}`)]), discRetry);
  const opts = [`$z_1=${nTex(z1)}$`, `$z_2=${nTex(z2)}$`];
  const useful = [z1 > 0, z2 > 0].map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
  const missing: Record<number, { message: string; why: string; next: string; short: string }> = {};
  const wrong: Record<number, { message: string; why: string; next: string; short: string }> = {};
  [z1, z2].forEach((z, i) => {
    if (z > 0) missing[i] = { message: "Prüfe auch die Lösungen, die du nicht angekreuzt hast.", why: "e hoch x kann jeden positiven Wert annehmen.", next: "Prüfe bei jeder Lösung, ob z positiv ist.", short: "Positive z sind verwendbar." };
    else wrong[i] = { message: z === 0 ? "e hoch x ist nie 0." : "e hoch x ist nie negativ.", why: "z = e^x ist immer größer als 0; null und negative Werte ergeben keine Lösung für x.", next: "Prüfe das Vorzeichen von z.", short: "z muss positiv sein." };
  });
  const mc3 = chc(rng, opts, useful, wrong, { keep: true, multiple: true, missing });
  const s3 = S("Welche Lösungen für z kommen als Werte von e hoch x infrage?", [mc3], `Von z₁ = ${nTex(z1)} und z₂ = ${nTex(z2)}: Welche Werte sind als e hoch x möglich?`, useful.length === 2 ? "Beide." : useful.length === 1 ? `Nur z = ${nTex(useful[0] === 0 ? z1 : z2)}.` : "Keine.",
    [wl("Bedingung", "e hoch x ist immer positiv, also muss z > 0 sein.", "z=e^{x}>0"), wl("Prüfen", useful.length === 2 ? "Beide z sind positiv." : `Nur z = ${nTex(useful[0] === 0 ? z1 : z2)} ist positiv.`, useful.map((i) => zMath(i === 0 ? z1 : z2)).join(",\\ "))]);
  const goodSols = [...new Set(useful.map((i) => (i === 0 ? z1 : z2)))].map((z) => ({ tex: lnTexZ(z), val: Math.log(z) }));
  const unusable = [z1, z2].filter((z) => z <= 0);
  const undef = (z: number): Sol => ({ tex: z === 0 ? "\\ln(0)" : `\\ln\\left(${nTex(z)}\\right)`, val: -1e6 - z });
  const pool: Sol[][] = [
    [...new Set([z1, z2])].map((z) => ({ tex: nTex(z), val: z + 2000 })),
    [...goodSols, ...unusable.map(undef)],
    goodSols.map((s) => ({ tex: `-${s.tex}`, val: -s.val })),
    ...(unusable.length ? [[...new Set(useful.map((i) => (i === 0 ? z1 : z2)))].map((z) => ({ tex: nTex(z), val: z + 4000 }))] : []),
    goodSols.map((s) => ({ tex: s.tex.replace("\\ln", "2\\ln"), val: 2 * s.val })),
    [...goodSols, { tex: lnTexZ(Math.max(Math.abs(z1), Math.abs(z2)) + 1), val: Math.log(Math.max(Math.abs(z1), Math.abs(z2)) + 1) }],
    [...new Set(useful.map((i) => (i === 0 ? z1 : z2)))].map((z) => ({ tex: lnTexZ(z + 1), val: Math.log(z + 1) })),
  ];
  const seen = new Set([sig(goodSols)]);
  const same: Sol[][] = [], other: Sol[][] = [];
  for (const c of shuffle(rng, pool)) { if (!c.length || seen.has(sig(c))) continue; seen.add(sig(c)); (c.length === goodSols.length ? same : other).push(c); }
  const picked = [...same.slice(0, 2), ...other.slice(0, 1), ...same.slice(2), ...other.slice(1)].slice(0, 3);
  const all = shuffle(rng, [goodSols, ...picked]);
  const msgs4 = Object.fromEntries(all.map((_, i) => [i, { message: "Diese Lösungsmenge stimmt nicht.", why: "Nur positive z liefern Lösungen x = ln(z). Aus z = e^x folgt x = ln(z).", next: "Rechne die verwendbaren z mit ln zurück.", short: "x = ln(z) für jedes verwendbare z." }]));
  const mc4 = chc(rng, all.map((s) => `$${solSetTex(sortSols(s))}$`), all.indexOf(goodSols), msgs4, { keep: true });
  const s4 = S("Gib die Lösungsmenge der ursprünglichen Gleichung an.", [mathOf(eq), mc4], `In $${eq}$: Für welchen der z-Werte ist ln(z) definiert?`, `$${solSetTex(sortSols(goodSols))}$`,
    [wl("Rücksubstitution", "x = ln(z) für jedes verwendbare z.", useful.map((i) => `e^{x}=${nTex(i === 0 ? z1 : z2)}\\Rightarrow x=${lnTexZ(i === 0 ? z1 : z2)}`).join(",\\ ")), wl("Lösungsmenge", "Nur diese Werte gehören dazu.", solSetTex(sortSols(goodSols)))]);
  return { context: ctx, intro: [text("Löse die Gleichung durch Substitution.")], steps: [s1, s2, s3, s4] };
}
const par = (v: number) => (v < 0 ? `\\left(${nTex(v)}\\right)` : nTex(v));
elog2Blocks.push(blk("elog-substitution", (level, rng) => substTask(level, rng)));

// ===========================================================================
// 7. elog-wachstum-modell

interface WCtx { key: string; fn: string; unit: string; unitTex: string; t: string; tTex: string; tLong: string; growth: boolean; intro: () => string; ask: (target: string) => string; c: number[]; k: number[]; cmax: number }

const WCTX: WCtx[] = [
  { key: "bakt", fn: "N", unit: "Tausend", unitTex: "\\text{Tausend}", t: "h", tTex: "\\text{h}", tLong: "Stunden", growth: true, c: [2, 3, 4, 5], k: [0.3, 0.4, 0.5, 0.6], cmax: 60,
    intro: () => "Die Anzahl der Bakterien in einer Kultur wächst (t in Stunden, N in Tausend):", ask: (T) => `Wann sind ${T} Tausend Bakterien erreicht?` },
  { key: "algen", fn: "A", unit: "m²", unitTex: "\\text{m}^{2}", t: "d", tTex: "\\text{d}", tLong: "Tagen", growth: true, c: [4, 5, 8, 10], k: [0.2, 0.25, 0.3, 0.35], cmax: 200,
    intro: () => "Die von Algen bedeckte Fläche eines Teichs wächst (t in Tagen, A in m²):", ask: (T) => `Nach wie vielen Tagen sind ${T} m² bedeckt?` },
  { key: "hefe", fn: "H", unit: "g", unitTex: "\\text{g}", t: "h", tTex: "\\text{h}", tLong: "Stunden", growth: true, c: [10, 20, 25, 50], k: [0.1, 0.15, 0.2, 0.25], cmax: 600,
    intro: () => "Die Masse einer Hefekultur wächst (t in Stunden, H in g):", ask: (T) => `Wann beträgt die Masse ${T} g?` },
  { key: "wirkstoff", fn: "W", unit: "mg", unitTex: "\\text{mg}", t: "h", tTex: "\\text{h}", tLong: "Stunden", growth: false, c: [100, 200, 250, 400, 500], k: [0.1, 0.2, 0.25, 0.4], cmax: 600,
    intro: () => "Die Wirkstoffmenge im Blut nimmt ab (t in Stunden, W in mg):", ask: (T) => T },
  { key: "stadt", fn: "E", unit: "Tausend", unitTex: "\\text{Tausend}", t: "a", tTex: "\\text{a}", tLong: "Jahren", growth: false, c: [20, 25, 40, 80], k: [0.01, 0.02, 0.025, 0.03], cmax: 100,
    intro: () => "Die Einwohnerzahl einer Stadt sinkt (t in Jahren, E in Tausend):", ask: (T) => T },
  { key: "probe", fn: "m", unit: "mg", unitTex: "\\text{mg}", t: "a", tTex: "\\text{a}", tLong: "Jahren", growth: false, c: [100, 200, 400, 500], k: [0.02, 0.05, 0.1], cmax: 600,
    intro: () => "Die Masse einer radioaktiven Probe nimmt ab (t in Jahren, m in mg):", ask: (T) => T },
];
const RHO: [number, string, string][] = [[0.5, "die Hälfte", "2"], [0.25, "ein Viertel", "4"], [0.2, "ein Fünftel", "5"], [0.1, "ein Zehntel", "10"]];
const roundN = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;

function modelTask(level: number, rng: Rng) {
  if (level === 1 || level === 2) {
    const growth = level === 1;
    const ctx = pick(rng, WCTX.filter((c) => c.growth === growth));
    const c = pick(rng, ctx.c);
    let k: number, R: number, tVal: number, rhoTxt = "", Ttxt = "", rho = 0;
    if (growth) {
      ({ k, R, tVal } = retry(() => { const kk = pick(rng, ctx.k), RR = pick(rng, [2, 3, 4, 5, 6, 8, 10]); const t = Math.log(RR) / kk; return t >= 1 && t <= 40 && c * RR <= ctx.cmax ? { k: kk, R: RR, tVal: t } : null; }));
      Ttxt = fmt(c * R);
    } else {
      ({ k, R, tVal, rho, rhoTxt } = retry(() => { const kk = pick(rng, ctx.k), [r, txt, inv] = pick(rng, RHO); const t = Math.log(Number(inv)) / kk; return t >= 1 && t <= 100 ? { k: kk, R: Number(inv), tVal: t, rho: r, rhoTxt: txt } : null; }));
      Ttxt = `Wann ist nur noch ${rhoTxt} der Anfangsmenge vorhanden?`;
      if (ctx.key === "stadt") Ttxt = `Wann ist die Einwohnerzahl auf ${rhoTxt} des Anfangswerts gesunken?`;
    }
    const sgn = growth ? "" : "-";
    const kT = `${sgn}${nTex(k)}`;
    const f = `${ctx.fn}(t)=${c}\\cdot e^{${kT}t}`;
    const q = growth ? ctx.ask(fmt(c * R)) : (ctx.key === "wirkstoff" ? `Wann ist nur noch ${rhoTxt} der Anfangsmenge im Blut?` : Ttxt);
    const isoVal = growth ? R : rho;
    const expTex = `e^{${kT}t}`;
    const tExact = div(lnC(R), C(k));
    const kTexU = `${sgn}${nTex(k)}\\,\\tfrac{1}{${ctx.tTex}}`;
    const eqIso = growth ? `${nTex(c * R)}=${c}\\cdot ${expTex}` : `${c}\\cdot ${expTex}=${nTex(c * rho)}`;
    const s1 = S("Teile durch den Anfangswert: Welchen Wert hat e hoch (…)?", [mathOf(growth ? `${nTex(c * R)}=${c}\\cdot ${expTex}` : `${c}\\cdot ${expTex}=${nTex(c * rho)}`), mathGap(`${expTex}=\\slot{0}`, nn(isoVal, [mis(growth ? c * R : c * rho, "Teile zuerst durch den Anfangswert.", "Links soll nur noch die e-Potenz stehen.", "Teile beide Seiten durch die Zahl vor e.", 0, "Erst durch den Anfangswert teilen.")], { decimal: true }))],
      `In $${eqIso}$: Durch welche Zahl teilst du beide Seiten?`, `$${expTex}=${nTex(isoVal)}$`,
      [wl("Modell", "Die Funktion mit Einheiten:", `${ctx.fn}(t)=${c}\\,${ctx.unitTex}\\cdot e^{${kTexU}\\cdot t}`), wl("Zielwert", growth ? `Wert ${fmt(c * R)} ${ctx.unit} einsetzen und durch ${fmt(c)} ${ctx.unit} teilen.` : `Vom Anfangswert ${fmt(c)} ${ctx.unit} ist ${rhoTxt} übrig: Teile durch ${fmt(c)} ${ctx.unit}.`, `\\frac{${nTex(growth ? c * R : c * rho)}\\,${ctx.unitTex}}{${c}\\,${ctx.unitTex}}=${expTex}`), wl("Ergebnis", "Die Einheiten kürzen sich.", `${expTex}=${nTex(isoVal)}`)]);
    const m2: TMis[] = [tm(growth ? nIn(R) : nIn(rho), "ln fehlt: t steht in der Hochzahl.", "Aus e hoch (…) = Zahl folgt „… = ln(Zahl)“.", "Wende auf beiden Seiten ln an.", "ln auf beiden Seiten.", { tag: "ln vergessen", code: "elog.ln-fehlt" }), tm(lnIn(R), "t steht noch nicht allein.", "Nach dem Logarithmieren ist k · t = ln(…); noch durch k teilen.", "Stelle nach t um.", "Noch durch k teilen.", { tag: "nicht aufgelöst", code: "elog.nicht-aufgeloest" })];
    const s2 = withRetry(S(`Löse nach t. Gib die Zeit exakt an.`, [mathOf(`${expTex}=${nTex(isoVal)}`), text("t = ", T(tExact.inp, kC(["t"]), m2))],
      `In $${expTex} = ${nTex(isoVal)}$: Wie holst du t aus der Hochzahl?`, `$t=${tExact.tex}$`,
      [wl("Logarithmieren", "ln hebt e hoch (…) auf.", growth ? `${kT}\\,\\tfrac{1}{${ctx.tTex}}\\cdot t=\\ln(${nTex(R)})` : `${kT}\\,\\tfrac{1}{${ctx.tTex}}\\cdot t=\\ln(${nTex(rho)})=-\\ln(${nTex(R)})`), wl("Auflösen", "Durch k teilen; die Einheit ergibt die Zeiteinheit.", `t=\\frac{\\ln(${nTex(R)})}{${nTex(k)}}\\,${ctx.tTex}`)]),
      `Nach dem Logarithmieren steht $${kT}\\,t=\\ln(${nTex(isoVal)})$. Stelle diese Gleichung nach t um.`);
    const s3 = S(`Berechne t.`, [text("t ≈ ", nnR(tVal, 2, [mis(Math.log(R), "Du hast nur den Logarithmus gerechnet; es fehlt die Division durch k.", "Der Zähler allein ist noch nicht die Zeit.", "Teile durch k.", 0, "Noch durch k teilen.")], { decimal: true, unit: ctx.t }))],
      `Der exakte Wert ist $${tExact.tex}$. Berechne zuerst ln(${nTex(R)}): Welche Zahl erhältst du?`, `$t\\approx ${nTex(roundN(tVal, 2))}\\,${ctx.tTex}$`,
      [wl("Exakter Wert", "Aus dem vorigen Schritt:", `t=\\frac{\\ln(${nTex(R)})}{${nTex(k)}}\\,${ctx.tTex}`), wl("Ergebnis", `Gerundet auf Hundertstel in ${ctx.tLong}.`, `t\\approx ${nTex(roundN(tVal, 2))}\\,${ctx.tTex}`)]);
    return { context: `l${level}-${ctx.key}`, intro: [text(ctx.intro()), mathOf(f), text(q)], steps: [s1, s2, s3] };
  }
  // Stufe 3: k aus zwei Werten, dann Zeitpunkt
  const ctx = pick(rng, WCTX);
  const g = ctx.growth;
  const { c0, r, t1, Rt } = retry(() => {
    const cc = pick(rng, ctx.c), rr = g ? pick(rng, [1.5, 1.6, 1.8, 2, 2.4, 2.5, 3, 1.25]) : pick(rng, [0.8, 0.75, 0.6, 0.5, 0.9, 0.4]);
    const tt = pick(rng, [2, 3, 4, 5, 6, 10]);
    const RR = g ? pick(rng, [4, 5, 8, 10, 20]) : pick(rng, [0.3, 0.2, 0.1, 0.05]);
    const k = Math.log(rr) / tt, tg = Math.log(RR) / k;
    const ok = Number.isInteger(roundN(cc * rr, 6)) && Number.isInteger(roundN(cc * RR, 6)) && tg >= 1 && tg <= 80 && (g ? RR > rr : RR < rr) && cc * RR <= ctx.cmax * 2;
    return ok ? { c0: cc, r: rr, t1: tt, Rt: RR } : null;
  });
  const c1 = roundN(c0 * r, 6), Tg = roundN(c0 * Rt, 6);
  const kVal = Math.log(r) / t1;
  ensure(near(c0 * Math.exp(kVal * t1), c1), "k aus zwei Werten");
  const tg = Math.log(Rt) / kVal;
  ensure(near(c0 * Math.exp(kVal * tg), Tg), "Zielzeit L3");
  const sent = `${ctx.fn}(0) = ${fmt(c0)} ${ctx.unit}, nach ${t1} ${ctx.t === "d" ? "Tagen" : ctx.t === "a" ? "Jahren" : "Stunden"}: ${ctx.fn}(${t1}) = ${fmt(c1)} ${ctx.unit}`;
  const intro: Content[] = [text(g ? (ctx.key === "bakt" ? "Eine Bakterienkultur wächst exponentiell." : ctx.key === "algen" ? "Die Algenfläche auf einem Teich wächst exponentiell." : "Eine Hefekultur wächst exponentiell.") : (ctx.key === "wirkstoff" ? "Der Wirkstoff im Blut wird exponentiell abgebaut." : ctx.key === "stadt" ? "Die Einwohnerzahl einer Stadt sinkt exponentiell." : "Eine radioaktive Probe zerfällt exponentiell.")), mathOf(`${ctx.fn}(t)=${nTex(c0)}\\,${ctx.unitTex}\\cdot e^{k\\cdot t}`), text(`Gemessen: ${sent}.`)];
  const kExact = div(lnC(r), C(t1));
  const kRound = roundN(kVal, 3);
  const s1 = withRetry(S("Bestimme die Konstante k exakt.", [mathOf(`${nTex(c1)}\\,${ctx.unitTex}=${nTex(c0)}\\,${ctx.unitTex}\\cdot e^{k\\cdot ${t1}\\,${ctx.tTex}}`), text("k = ", T(kExact.inp, kC(["k"]), [tm(lnIn(r), "Noch durch die Zeit teilen.", `Aus e^(k·${t1}) = ${fmt(r)} folgt k · ${t1} = ln(${fmt(r)}).`, `Teile durch ${t1}.`, "Durch die Zeit teilen.", { tag: "nicht durch t geteilt", code: "elog.nicht-aufgeloest" }), tm(`ln(${nIn(c1)})/${t1}`, "Erst durch den Anfangswert teilen.", "Der Quotient c₁ : c₀ steht im Logarithmus, nicht c₁ allein.", "Teile beide Seiten durch den Anfangswert.", "Erst durch den Anfangswert teilen.", { tag: "nicht isoliert", code: "elog.ln-fehlt" })]), ` 1/${ctx.t}`)],
    `In $${nTex(c1)}=${nTex(c0)}\\cdot e^{k\\cdot ${t1}}$: Was teilst du zuerst weg, bevor du logarithmierst?`, `$k=${kExact.tex}\\,\\tfrac{1}{${ctx.tTex}}$`,
    [wl("Modell", "Die Messwerte werden eingesetzt:", `${nTex(c1)}\\,${ctx.unitTex}=${nTex(c0)}\\,${ctx.unitTex}\\cdot e^{k\\cdot ${t1}\\,${ctx.tTex}}`), wl("Durch den Anfangswert teilen", `Teile durch ${fmt(c0)} ${ctx.unit}.`, `${nTex(r)}=e^{k\\cdot ${t1}\\,${ctx.tTex}}`), wl("Logarithmieren", "Dann nach k auflösen.", `k=\\frac{\\ln(${nTex(r)})}{${t1}\\,${ctx.tTex}}`)]),
    `Teile $${nTex(c1)}$ durch $${nTex(c0)}$: Das ergibt $${nTex(r)}$. Was steht nach dem Logarithmieren da?`);
  const s2 = S("Berechne k.", [text("k ≈ ", nnR(kVal, 3, [mis(Math.log(r), "Noch durch die Zeit teilen.", "Der Logarithmus allein ist noch nicht k.", `Teile durch ${t1}.`, 0, "Durch die Zeit teilen.")], { decimal: true, signed: true, unit: `1/${ctx.t}` }))],
    `In $${nTex(c1)}=${nTex(c0)}\\cdot e^{k\\cdot ${t1}}$: Tippe den exakten Wert aus Schritt 1 ein und runde auf 3 Stellen.`, `$k\\approx ${nTex(kRound)}\\,\\tfrac{1}{${ctx.tTex}}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `k=\\frac{\\ln(${nTex(r)})}{${t1}\\,${ctx.tTex}}`), wl("Näherung", "Gerundet auf drei Nachkommastellen.", `k\\approx ${nTex(kRound)}\\,\\tfrac{1}{${ctx.tTex}}`)]);
  const tgR = Math.log(Rt) / kRound;
  const s3 = withRetry(S(g ? `Wann sind ${fmt(Tg)} ${ctx.unit} erreicht?` : `Wann sind nur noch ${fmt(Tg)} ${ctx.unit} übrig?`, [text("t ≈ ", nn(roundN(tgR, 1), [mis(Math.log(Rt), "Noch durch k teilen.", "Der Logarithmus allein ist noch nicht die Zeit.", "Teile durch k.", 0, "Durch k teilen.")], { decimal: true, unit: ctx.t, tolerance: Math.round((Math.abs(tg - tgR) + 0.06) * 100) / 100 }))],
    `In $${ctx.fn}(t)=${nTex(c0)}\\cdot e^{k\\cdot t}$: Setze $${nTex(Tg)}$ ein. Welchen Faktor vor e teilst du weg?`, `$t\\approx ${nTex(roundN(tgR, 1))}\\,${ctx.tTex}$`,
    [wl("Zielwert", "Einsetzen und durch den Anfangswert teilen:", `\\frac{${nTex(Tg)}\\,${ctx.unitTex}}{${nTex(c0)}\\,${ctx.unitTex}}=e^{k\\cdot t}`), wl("Auflösen", "ln anwenden und durch k teilen.", `t=\\frac{\\ln(${nTex(Tg / c0)})}{${nTex(kRound)}\\,\\tfrac{1}{${ctx.tTex}}}\\approx ${nTex(roundN(tgR, 1))}\\,${ctx.tTex}`)]),
    Math.abs(Rt - roundN(tgR, 1)) > 1e-9
      ? `Teile $${nTex(Tg)}$ durch $${nTex(c0)}$: Das ergibt $${nTex(Rt)}$. Was steht nach dem Logarithmieren da?`
      : `Teile $${nTex(Tg)}$ durch $${nTex(c0)}$. Was steht nach dem Logarithmieren da?`);
  return { context: `l3-${ctx.key}`, intro, steps: [s1, s2, s3] };
}
elog2Blocks.push(blk("elog-wachstum-modell", (level, rng) => modelTask(level, rng)));

// ===========================================================================
// 8. elog-fehlersuche

const FS_KINDS: Record<number, string[]> = {
  1: ["Beim Umstellen wurde die Zahl mit falschem Vorzeichen übernommen.", "ln vergessen: x steht in der Hochzahl.", "Der Faktor vor e fehlt ganz (die Division fehlt).", "Der Faktor vor e wurde mit der rechten Seite multipliziert statt geteilt.", "Die Zahl ohne e wurde gar nicht auf die andere Seite gebracht.", "e hoch benutzt, wo der Logarithmus gebraucht wird."],
  2: ["Beim Isolieren des ln falsch gerechnet.", "ln einer Summe in eine Summe von ln zerlegt.", "e hoch (u − v) in e^u − e^v zerlegt.", "Beim Auflösen nach x das Vorzeichen falsch.", "Beim Isolieren des ln wurde die Zahl nicht abgezogen.", "Beim Auflösen nach x wurde die Zahl nicht abgezogen."],
  3: ["Produktregel falsch angewendet.", "Innere Ableitung vergessen.", "Beim Zusammenfassen einen Faktor vergessen.", "Beim Einsetzen den Faktor e hoch k vergessen.", "Beim Ausklammern die Klammer falsch gesetzt.", "Beim Einsetzen das Vorzeichen im Exponenten falsch."],
};
/** Zeile, in der die Fehlerart je Stufe auftritt (Zeilen 2–4); Fehlerzeile wird gleichmäßig auf (2), (3), (4) verteilt */
const FS_KIND_AT: Record<number, number[][]> = { 1: [[0, 4], [2, 3], [1, 5]], 2: [[0, 4], [1, 2], [3, 5]], 3: [[0, 1], [2, 4], [3, 5]] };
/** Korrektur der Fehlerzeile: dieselbe Zeile mit Eingabefeldern (Zahlen- oder Termfelder) */
interface Fix { row: RRow; ans: string }
interface FsCase { lines: string[]; wrongAt: number; rightLine: string; wrongLine: string; hint: string; fix: Fix }
const rowOf = (line: string): RRow => { const i = line.indexOf("="); return Row(line.slice(0, i), line.slice(i + 1)); };
const leaMsg = (p: number): string => `Das ist Leas Wert aus Zeile (${p}): Hier steckt der Fehler.`;
/** Zahlenfeld mit Leas Fehlwert (falls vorhanden) */
const gapN = (v: number, p: number, lea: number[] = [], o: { par?: boolean } = {}) => G(v, { w: Math.max(2, String(v).length), ...o, wrong: lea.filter((x) => x !== v).map((x) => ({ v: x, msg: leaMsg(p) })) });
/** Termfeld mit Leas falschem Term als gezielter Meldung */
const gapT = (answer: string, plain: string, p: number, why: string, lea: string[] = []): RS => ({ s: true, slot: T(answer, KE, lea.map((t) => tm(t, `Das ist Leas Term aus Zeile (${p}): Hier steckt der Fehler.`, why, "Rechne die Zeile noch einmal aus der Zeile davor.", "Das ist der Term aus Leas fehlerhafter Zeile."))), plain });
const numbered = (lines: string[]) => lines.map((l, i) => `\\text{(${i + 1})}\\quad ${l}`);
const sg = (v: number) => (v < 0 ? "-" : "+");
const kxT = (k: number) => (k === 1 ? "x" : k === -1 ? "-x" : `${k}x`);
const ab = (v: number) => nTex(Math.abs(v));

/** richtige Kette plus Ersatzzeilen ab Zeile p (Fehler und folgerichtige Weiterrechnung) */
function chain(right: string[], wrongFrom: string[], p: number, fix: Fix): FsCase {
  const lines = [...right.slice(0, p - 1), ...wrongFrom];
  return { lines, wrongAt: p, rightLine: right[p - 1], wrongLine: wrongFrom[0], fix, hint: `Beginne bei Zeile (1) mit $${right[0]}$: Welche Zeile folgt nicht aus der vorigen?` };
}

function fsCaseL1(rng: Rng, kind: number, p: number): FsCase {
  const c = pick(rng, [2, 3, 4, 5]), d = randInt(rng, 1, 6), R = randInt(rng, 2, 9);
  const b = c * R + d;
  const why = FS_KINDS[1][kind];
  const right = [`${c}e^{x}+${d}=${b}`, `${c}e^{x}=${b - d}`, `e^{x}=${R}`, `x=\\ln(${R})`];
  // Fehlerzeile (2): c·e^x = … ; (3): e^x = … ; (4): x = …
  const fix = (lea: number[]): Fix => (p === 2 ? { row: Row(`${c}e^{x}`, [gapN(b - d, p, lea)]), ans: fmt(b - d) } : p === 3 ? { row: Row("e^{x}", [gapN(R, p, lea)]), ans: fmt(R) } : { row: Row("x", [gapT(`ln(${R})`, `\\ln(${R})`, p, why, lea.map(String).concat(kind === 5 ? [`e^(${R})`] : []))]), ans: `ln(${R})` });
  if (kind === 0) return chain(right, [`${c}e^{x}=${b + d}`, `e^{x}=\\frac{${b + d}}{${c}}`, `x=\\ln\\frac{${b + d}}{${c}}`], p, fix([b + d]));
  if (kind === 2) return chain(right, [`e^{x}=${b - d}`, `x=\\ln(${b - d})`], p, fix([b - d]));
  if (kind === 3) return chain(right, [`e^{x}=${c * (b - d)}`, `x=\\ln(${c * (b - d)})`], p, fix([c * (b - d)]));
  if (kind === 4) return chain(right, [`${c}e^{x}=${b}`, `e^{x}=\\frac{${b}}{${c}}`, `x=\\ln\\frac{${b}}{${c}}`], p, fix([b]));
  if (kind === 5) return chain(right, [`x=e^{${R}}`], p, fix([]));
  return chain(right, [`x=${R}`], p, fix([R]));
}
function fsCaseL2(rng: Rng, kind: number, p: number): FsCase {
  const a = randInt(rng, 1, 6), c = randInt(rng, 1, 4), b = c + randInt(rng, 1, 3), E = b - c;
  const why = FS_KINDS[2][kind];
  const right = [`\\ln(x+${a})+${c}=${b}`, `\\ln(x+${a})=${E}`, `x+${a}=e^{${E}}`, `x=e^{${E}}-${a}`];
  // Fehlerzeile (2): ln(x+a) = … ; (3): x + a = e^… ; (4): x = …
  const fix = (lea: number[], leaT: string[] = []): Fix => (p === 2 ? { row: Row(`\\ln(x+${a})`, [gapN(E, p, lea)]), ans: fmt(E) } : p === 3 ? { row: Row(`x+${a}`, ["e^{", gapN(E, p, lea), "}"]), ans: fmt(E) } : { row: Row("x", [gapT(`e^(${E})-${a}`, `e^{${E}}-${a}`, p, why, leaT)]), ans: `e^${E} − ${a}` });
  if (kind === 0) return chain(right, [`\\ln(x+${a})=${b + c}`, `x+${a}=e^{${b + c}}`, `x=e^{${b + c}}-${a}`], p, fix([b + c]));
  if (kind === 1) return chain(right, [`\\ln(x)+\\ln(${a})=${E}`, `\\ln(x)=${E}-\\ln(${a})`], p, fix([]));
  if (kind === 2) return chain(right, [`x+${a}=e^{${b}}-e^{${c}}`, `x=e^{${b}}-e^{${c}}-${a}`], p, fix([]));
  if (kind === 4) return chain(right, [`\\ln(x+${a})=${b}`, `x+${a}=e^{${b}}`, `x=e^{${b}}-${a}`], p, fix([b]));
  if (kind === 5) return chain(right, [`x=e^{${E}}`], p, fix([], [`e^(${E})`]));
  return chain(right, [`x=e^{${E}}+${a}`], p, fix([], [`e^(${E})+${a}`]));
}
function fsCaseL3(rng: Rng, kind: number, p: number): FsCase {
  const nm = pick(rng, ["f", "g", "h"]);
  const a = pick(rng, [2, 3, 4, 5]), k = pick(rng, [2, 3, -1, -2]), ak = a * k;
  const e = `e^{${kxT(k)}}`, kk = k < 0 ? `(${k})` : `${k}`;
  const f1 = `${nm}'(x)`, f1v = `${nm}'(1)`;
  const right = [`${nm}(x)=${a}x\\,${e}`, `${f1}=${a}\\,${e}+${a}x\\cdot ${kk}\\,${e}`, `${f1}=\\left(${a}${sg(ak)}${ab(ak)}x\\right)${e}`, `${f1v}=\\left(${a}${sg(ak)}${ab(ak)}\\right)e^{${k}}`];
  // Fehlerzeile (2): Produktregel mit u′ = a und innerer Ableitung k ; (3): Klammer (a ± |ak|·x) ; (4): Einsetzen mit Hochzahl k
  const fix = (lea: number[]): Fix => (p === 2
    ? { row: Row(f1, [gapN(a, p), `\\,${e}+${a}x\\cdot `, gapN(k, p, lea, { par: true }), `\\,${e}`]), ans: `${fmt(a)} und ${fmt(k)}` }
    : p === 3 ? { row: Row(f1, [`\\left(${a}${sg(ak)}`, gapN(Math.abs(ak), p, lea), `x\\right)${e}`]), ans: fmt(Math.abs(ak)) }
      : { row: Row(f1v, [`\\left(${a}${sg(ak)}${ab(ak)}\\right)e^{`, gapN(k, p, lea), "}"]), ans: fmt(k) });
  if (kind === 0) return chain(right, [`${f1}=${ak}\\,${e}`, `${f1}=${ak}\\,${e}`, `${f1v}=${ak}\\,e^{${k}}`].slice(0, 5 - p), p, fix([]));
  if (kind === 1) return chain(right, [`${f1}=${a}\\,${e}+${a}x\\,${e}`, `${f1}=\\left(${a}+${a}x\\right)${e}`, `${f1v}=${2 * a}\\,e^{${k}}`], p, fix([1]));
  if (kind === 2) return chain(right, [`${f1}=\\left(${a}${sg(k)}${Math.abs(k) === 1 ? "" : ab(k)}x\\right)${e}`, `${f1v}=\\left(${a}${sg(k)}${ab(k)}\\right)e^{${k}}`], p, fix([Math.abs(k)]));
  if (kind === 4) return chain(right, [`${f1}=\\left(${a}${sg(ak)}${ab(ak)}\\right)x\\,${e}`, `${f1v}=\\left(${a}${sg(ak)}${ab(ak)}\\right)e^{${k}}`], p, fix([]));
  if (kind === 5) return chain(right, [`${f1v}=\\left(${a}${sg(ak)}${ab(ak)}\\right)e^{${-k}}`], p, fix([-k]));
  return chain(right, [`${f1v}=${a}${sg(ak)}${ab(ak)}`], p, fix([]));
}

function fehlersuchTask(level: number, rng: Rng) {
  const kinds = FS_KINDS[level];
  const p = randInt(rng, 2, 4);
  const kind = pick(rng, FS_KIND_AT[level][p - 2]);
  const cs = level === 1 ? fsCaseL1(rng, kind, p) : level === 2 ? fsCaseL2(rng, kind, p) : fsCaseL3(rng, kind, p);
  ensure(cs.lines.length === 4, "vier Zeilen");
  const shown = numbered(cs.lines);
  const wrongLabel = cs.wrongAt;
  const labels = ["Zeile (2)", "Zeile (3)", "Zeile (4)"];
  const mc1 = chc(rng, labels, wrongLabel - 2, Object.fromEntries(labels.map((_, i) => [i, { message: `In Zeile (${i + 2}) steht noch kein erster Fehler.`, why: "Der erste Fehler steht in der ersten Zeile, die nicht mehr zur vorigen passt; spätere Zeilen können folgerichtig weitergerechnet sein.", next: "Prüfe die Zeilen der Reihe nach: Folgt jede Zeile richtig aus der vorigen?", short: "Hier steht noch kein erster Fehler." }])));
  const lea = cs.lines.map(rowOf);
  const s1 = S("In welcher Zeile steht der erste Fehler?", [mc1], cs.hint, `Zeile (${wrongLabel}).`,
    [wl("Nachrechnen", "Jede Zeile wird aus der vorigen nachgerechnet.", cs.lines.slice(0, wrongLabel - 1).join("\\\\ ")), wl("Richtig wäre", `In Zeile (${wrongLabel}) muss stehen:`, cs.rightLine), wl("Fehlerhafte Zeile", "Dort steht aber:", `\\err{${cs.wrongLine}}`)]);
  const mc2 = chc(rng, kinds, kind, Object.fromEntries(kinds.map((_, i) => [i, { message: "Das ist ein anderer Fehler.", why: "Vergleiche die fehlerhafte Zeile mit der richtigen: Was ist anders?", next: "Schreibe die richtige Zeile auf und lege sie neben die falsche.", short: "Das ist ein anderer Fehler." }])));
  const s2 = S(`Was wurde in Zeile (${wrongLabel}) falsch gemacht?`, [mathOf(shown[wrongLabel - 1]), mc2], `Rechne Zeile (${wrongLabel - 1}) nach: Entsteht Zeile (${wrongLabel}) durch dieselbe Umformung auf beiden Seiten?`, kinds[kind],
    [wl("Richtig wäre", "So muss die Zeile lauten:", cs.rightLine), wl("Fehlerart", kinds[kind], `\\err{${cs.wrongLine}}`)]);
  const s3 = fixRowStep({
    ok: lea.map((r, i) => (i === p - 1 ? cs.fix.row : r)), lea, errRow: p - 1, why: kinds[kind], rowName: (i) => `Zeile (${i + 1})`,
    hint: `Zeile (${wrongLabel}) muss aus Zeile (${wrongLabel - 1}) folgen: Was ergibt die Rechnung dort?`, answer: cs.fix.ans,
  });
  return { context: `l${level}-k${kind}-z${p}`, intro: [text(level === 3 ? "Lea leitet eine Funktion ab. Genau eine Zeile ihrer Rechnung ist der erste Fehler; danach hat sie folgerichtig weitergerechnet." : "Lea löst eine Gleichung. Genau eine Zeile ihrer Rechnung ist der erste Fehler; danach hat sie folgerichtig weitergerechnet."), rowsContent(lea)], steps: [s1, s2, s3] };
}
elog2Blocks.push(blk("elog-fehlersuche", (level, rng) => fehlersuchTask(level, rng)));
