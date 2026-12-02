// Jahrgang 12/13 · Kapitel 3.6 (Teil 1, eA): intfkt-wert-bestimmen, intfkt-term-bilden, intfkt-stammfkt-vergleich.
// Alle Zahlen exakt (Brüche, endliche Dezimalzahlen); kein Taschenrechner. Siehe scratchpad q/DESIGN-KAP3.md, 3.6.

import type { BlockDef, Content, Rng, Step } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import {
  N, TG, TC, W, aligned, cl, coordOf, dec, dtex, exInp, exScale, exTex, exText, kCos, kExp, kPow, kSin, nearly, pick, qAdd, qEq, qFrom, qMul, qNeg,
  qDiv, prodTex, qpEval, qpFn, qpInt, qpFromNums, qpTex, qSub, qTex, qTexP, qVal, Qn, Q0, Q1, retry, sample, shuffle, step, tlEx, tlInp, tlInt, tlTex, window2, withConst, withConstTex,
  type Keys, type Opt, type Q, type QP, type TL,
} from "./util-k12-k3c";
import { pmT, tmT } from "./util-k12-k3";
import { mcq } from "./util-k12-k2";

export const intfktBlocks1: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");

// ===========================================================================
// 1. intfkt-wert-bestimmen

/** Nulldurchgänge nur auf Gitterpunkten: Streckenzug (0|0), (a|h1), (z|0), (c|−h2), (e|0) */
interface Pw { pts: [number, number][]; xs: number[] }
function pwRandom(rng: Rng): Pw {
  const a = pick(rng, [1, 2]);
  const z = a + pick(rng, [1, 2]);
  const c = z + pick(rng, [1, 2]);
  const e = c + pick(rng, [1, 2]);
  const h1 = pick(rng, [1, 2, 3]);
  const h2 = pick(rng, [1, 2, 3]);
  return { pts: [[0, 0], [a, h1], [z, 0], [c, -h2], [e, 0]], xs: [a, z, c, e] };
}
/** orientierter Flächeninhalt von 0 bis x (x an einem Eckpunkt), exakt; und Betragssumme */
function pwJ(pts: [number, number][], x: number): { signed: Q; total: Q } {
  let signed = Q0, total = Q0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x1 > x) break;
    const area = Qn((x1 - x0) * (y0 + y1), 2);
    signed = qAdd(signed, area);
    total = qAdd(total, Qn(Math.abs(area.n), area.d));
  }
  return { signed, total };
}

function wertTableU(u: number, xs: number[], gaps: unknown[]): Content {
  return { t: "table", head: [["$x$"], [`$J_{${u}}(x)$`]], rows: xs.map((x, i) => [[String(x).replace("-", "−")], [gaps[i] as never]]) } as Content;
}

function wertLinear(rng: Rng, level: 1 | 2): ReturnType<BlockDef["generate"]> {
  // f(t) = m (t − r), m ∈ {1/2, 1, 2}; Stufe 1: r ≤ 0 mit b = −m r ≥ 0, u = 0; Stufe 2: u ∈ {1, 2}, Werte auch links von u
  const m = pick(rng, [Qn(1, 2), Q1, Qn(2)]);
  const r = level === 1 ? pick(rng, [0, 0, -1, -2]) : pick(rng, [-3, -2, -1]);
  const u = level === 1 ? 0 : pick(rng, [1, 2]);
  const pool = level === 1 ? [1, 2, 3, 4, 5, 6] : [-1, 0, 1, 2, 3, 4].filter((x) => x !== u);
  const xs = retry(() => {
    const s = sample(rng, pool, 4).sort((a, b) => a - b);
    return level === 1 || s.some((x) => x < u) && s.some((x) => x > u) ? s : null;
  });
  const f: QP = qpFromNums([-qVal(m) * r, qVal(m)]);
  const F = qpInt(f);
  const fAt = (x: number) => qpEval(f, Qn(x));
  const J = (x: number) => qSub(qpEval(F, Qn(x)), qpEval(F, Qn(u)));
  const lo = Math.min(...xs, u), hi = Math.max(...xs, u);
  const yHi = qVal(fAt(hi));
  const win = window2(Math.min(lo, r) - 0, hi + 1, 0, yHi, { keepZero: true });
  const gaps = xs.map((x) => {
    const ans = qVal(J(x));
    const mistakes = [] as ReturnType<typeof pmT>[];
    const fx = qVal(fAt(x));
    if (!nearly(fx, ans)) mistakes.push(pmT(cl(fx), "Das ist der Funktionswert f(x), nicht der Flächeninhalt.", "Du hast an der Stelle x die Höhe des Graphen abgelesen.", `Gefragt ist die Fläche zwischen dem Graphen und der t-Achse von t = ${u} bis t = x.`, "Höhe statt Fläche", 0, "Fläche statt Höhe."));
    if (x < u) {
      const flipped = -ans;
      mistakes.push(pmT(cl(flipped), "Links von u wird die Fläche negativ gezählt.", "Für x < u läuft die Integration rückwärts; der orientierte Flächeninhalt wechselt das Vorzeichen.", "Berechne die Fläche zwischen x und u und überlege, welches Vorzeichen sie bekommt.", "Vorzeichen für x < u", 0, "Vorzeichen für x < u."));
    }
    return N(cl(ans), mistakes.filter((mm) => !nearly(mm.value, ans)));
  });
  const coord = coordOf(win, { graphs: [{ fn: qpFn(f), label: "f" }], xLabel: "t", yLabel: "f(t)" });
  const rows = xs.map((x) => {
    const a = Math.min(u, x), b = Math.max(u, x);
    const lhs = `J_{${u}}(${x < 0 ? `-${-x}` : x})`;
    const wTx = b - a === 1 ? "" : `\\cdot ${b - a}`;
    const trap = `\\frac{f(${a < 0 ? `-${-a}` : a})+f(${b < 0 ? `-${-b}` : b})}{2}${wTx}`;
    const vals = `\\frac{${qTexP(fAt(a))}+${qTexP(fAt(b))}}{2}${wTx}`;
    const sign = x < u ? "-" : "";
    return `${lhs}&=${sign}${x < u ? "\\left(" : ""}${trap}${x < u ? "\\right)" : ""}=${sign}${x < u ? "\\left(" : ""}${vals}${x < u ? "\\right)" : ""}=${dtex(qVal(J(x)))}`;
  });
  const worked = [
    W("Fläche bestimmen", level === 1 ? "J₀(x) ist der Inhalt der Fläche zwischen dem Graphen von f und der t-Achse von 0 bis x (Trapez)." : "J(x) ist der orientierte Flächeninhalt zwischen u und x; liegt x links von u, zählt die Fläche negativ.", aligned(rows)),
  ];
  const st: Step = step(
    `Der Graph zeigt f. Bestimme $J_{${u}}(x)=\\int_{${u}}^{x} f(t)\\,\\mathrm{d}t$ für die x-Werte der Tabelle.`,
    [coord, wertTableU(u, xs, gaps)],
    level === 2
      ? `Für $x=${xs.find((x) => x < u)}$ läuft das Integral von der unteren Grenze $${u}$ rückwärts nach $x=${xs.find((x) => x < u)}$: Welches Vorzeichen bekommt der Integralwert?`
      : `Der Graph von $f(t)=${qpTex(f, "t")}$ steigt geradlinig: Welche Höhe hat er bei $t=${u}$ und bei $t=${xs[1]}$?`,
    xs.map((x) => `J(${x}) = ${dec(qVal(J(x)))}`).join("; "),
    worked,
  );
  if (level === 1) {
    const x0 = xs[0];
    st.hintRetry = `Bei $t=0$ ist $f(0)=${dec(qVal(fAt(0)))}$, bei $t=${x0}$ ist $f(${x0})=${dec(qVal(fAt(x0)))}$. Setze beide Höhen in die Trapezformel für $[0; ${x0}]$ ein.`;
  } else {
    const x0 = xs[0];
    st.hintRetry = `Bei $t=${u}$ ist $f(t)=${dec(qVal(fAt(u)))}$, bei $t=${x0}$ ist $f(t)=${dec(qVal(fAt(x0)))}$; die Breite ist ${Math.abs(x0 - u)}.${x0 < u ? ` Weil $x<${u}$ ist, zählt die Fläche negativ.` : ""}`;
  }
  return { steps: [st], context: `linear-${level}` };
}

function wertStreckenzug(rng: Rng): ReturnType<BlockDef["generate"]> {
  const pw = retry(() => pwRandom(rng));
  const { pts, xs } = pw;
  const maxY = Math.max(...pts.map((p) => p[1])), minY = Math.min(...pts.map((p) => p[1]));
  const e = xs[3];
  const win = window2(0, e, minY, maxY);
  const coord = coordOf(win, { lines: [{ points: pts, dots: true, label: "f" }], xLabel: "t", yLabel: "f(t)" });
  const gaps = xs.map((x) => {
    const { signed, total } = pwJ(pts, x);
    const mistakes = qEq(signed, total) ? [] : [pmT(cl(qVal(total)), "Das Stück unter der t-Achse zählt negativ.", "Du hast alle Flächen mit positivem Vorzeichen addiert.", "Prüfe für jedes Teilstück, ob f dort positiv oder negativ ist.", "Fläche unter der Achse", 0, "Fläche unter der Achse negativ zählen.")];
    return N(cl(qVal(signed)), mistakes);
  });
  const a = xs[0], z = xs[1], c = xs[2], h1 = pts[1][1], h2 = -pts[3][1];
  const lines = [
    `J_{0}(${a})&=\\frac{1}{2}\\cdot ${prodTex(a, h1)}=${dtex(qVal(pwJ(pts, a).signed))}`,
    `J_{0}(${z})&=\\frac{1}{2}\\cdot ${prodTex(z, h1)}=${dtex(qVal(pwJ(pts, z).signed))}`,
    `J_{0}(${c})&=\\frac{1}{2}\\cdot ${prodTex(z, h1)}-\\frac{1}{2}\\cdot ${prodTex(c - z, h2)}=${dtex(qVal(pwJ(pts, c).signed))}`,
    `J_{0}(${xs[3]})&=\\frac{1}{2}\\cdot ${prodTex(z, h1)}-\\frac{1}{2}\\cdot ${prodTex(xs[3] - z, h2)}=${dtex(qVal(pwJ(pts, xs[3]).signed))}`,
  ];
  const st = step(
    "Der Graph von f besteht aus Strecken. Bestimme $J_{0}(x)=\\int_{0}^{x} f(t)\\,\\mathrm{d}t$ für die x-Werte der Tabelle.",
    [coord, wertTableU(0, xs, gaps)],
    `Ab $t=${xs[1]}$ liegt der Graph unter der $t$-Achse: Wie zählt dieses Teilstück im Integral?`,
    xs.map((x) => `J(${x}) = ${dec(qVal(pwJ(pts, x).signed))}`).join("; "),
    [W("Teilflächen", "Dreiecke über der t-Achse zählen positiv, Dreiecke darunter negativ.", aligned(lines))],
  );
  return { steps: [st], context: "streckenzug" };
}

intfktBlocks1.push(blk("intfkt-wert-bestimmen", byLevel((_l, r) => wertLinear(r, 1), (_l, r) => wertLinear(r, 2), (_l, r) => wertStreckenzug(r))));

// ===========================================================================
// 2. intfkt-term-bilden: S1 Stammfunktion, S2 F(u), S3 J_u(x)

const keysTB = (it: { f: TL; trig: boolean }): Keys => ({ powers: true, fraction: true, ...(it.f.some((t) => t.k === "exp") ? { exp: true } : {}), ...(it.trig ? { trig: true, pi: true } : {}) });
interface TBItem { f: TL; u: { r: Q; pi: Q }; uTex: string; uInp: string; trig: boolean }

function tbItem(rng: Rng, level: 1 | 2 | 3): TBItem {
  if (level === 1) {
    const n = pick(rng, [1, 2, 2, 3]);
    const a = pick(rng, [1, 2, 3, 4, 6, -1, -2, -3]);
    const withB = rng() < 0.45;
    const b = withB ? pick(rng, [1, 2, 3, 4, 5, -1, -2, -4]) : 0;
    const f: TL = [kPow(a, n), ...(b ? [kPow(b, 0)] : [])];
    const u = pick(rng, [0, 0, 1, 1, -1]);
    return { f, u: { r: Qn(u), pi: Q0 }, uTex: String(u).replace("-", "-"), uInp: String(u), trig: false };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      // Polynom, u ≠ 0
      const n = pick(rng, [2, 3, 3, 4]);
      const a = pick(rng, [1, 2, 3, -1, -2, 4, 5]);
      const b = pick(rng, [1, 2, 3, -1, -2, -3, 4]);
      const f: TL = [kPow(a, n), kPow(b, pick(rng, [0, 1]))];
      const u = pick(rng, [1, 2, -1, -2, 3]);
      return { f, u: { r: Qn(u), pi: Q0 }, uTex: String(u), uInp: String(u), trig: false };
    }
    const k = pick(rng, [1, 1, 2, -1, -2, 0.5, 3]);
    const c = pick(rng, [1, 1, 2, 3, -1, -2, 4]);
    const b = pick(rng, [0, 1, 2, -1, 3, -2]);
    const f: TL = [kExp(c, k), ...(b ? [kPow(b, 0)] : [])];
    const u = pick(rng, [0, 0, 1, -1, 2]);
    return { f, u: { r: Qn(u), pi: Q0 }, uTex: String(u), uInp: String(u), trig: false };
  }
  // Stufe 3: a·sin(kt) bzw. a·cos(kt) (+ c0), u = 0, π/(2k), π/k
  const k = pick(rng, [1, 2, 3, 4, 0.5]);
  const a = pick(rng, [1, 2, 3, 4, -1, -2, -3, 6]);
  const c0 = pick(rng, [0, 0, 1, 2, -1]);
  const kind = rng() < 0.5 ? kSin(a, k) : kCos(a, k);
  const f: TL = [kind, ...(c0 ? [kPow(c0, 0)] : [])];
  const j = pick(rng, [0, 1, 1, 2]); // u = j·π/(2k)
  const upi = qDiv(Qn(j, 2), qFrom(k));
  const piTex = qEq(upi, Q0) ? "0" : qEq(upi, Q1) ? "\\pi" : upi.d === 1 ? `${upi.n}\\pi` : `\\frac{${upi.n === 1 ? "" : upi.n}\\pi}{${upi.d}}`;
  const piInp = qEq(upi, Q0) ? "0" : qEq(upi, Q1) ? "π" : upi.d === 1 ? `${upi.n}π` : `${upi.n === 1 ? "" : upi.n}π/${upi.d}`;
  return { f, u: { r: Q0, pi: upi }, uTex: piTex, uInp: piInp, trig: true };
}

function termBilden(rng: Rng, level: 1 | 2 | 3) {
  const it = retry(() => {
    const x = tbItem(rng, level);
    return x;
  });
  const F = tlInt(it.f);
  const Fx = tlInp(F, "x"), FxTex = tlTex(F, "x");
  const Fu = tlEx(F, it.u);
  const fu = tlEx(it.f, it.u);
  const J = withConst(Fx, exScale(Fu, -1));
  const JTex = withConstTex(FxTex, exScale(Fu, -1));
  const fTex = tlTex(it.f, "t");
  const fHead: Content = { t: "math", tex: `f(t)=${fTex},\\qquad J_{${it.uTex}}(x)=\\int_{${it.uTex}}^{x} f(t)\\,\\mathrm{d}t` };
  const keys = keysTB(it);
  // Fehler S1: f selbst, ohne Division, Vorzeichen bei sin/cos
  const m1 = [] as ReturnType<typeof tmT>[];
  m1.push(tmT(tlInp(it.f, "x"), "Das ist f selbst – gesucht ist eine Stammfunktion.", "Du hast f nicht integriert.", "Welche Funktion hat f als Ableitung?", "nicht integriert", 0, "F′ muss f ergeben."));
  m1.push(tmT(tlInp(F.map((t) => ({ ...t, c: t.k === "pow" && t.n > 0 ? qMul(t.c, Qn(t.n)) : t.c })), "x"), "Beim Integrieren wird der Exponent erhöht und durch den neuen Exponenten geteilt.", "Der Faktor vor x wurde nicht durch den neuen Exponenten geteilt.", "Prüfe durch Ableiten: Kommt f heraus?", "nicht durch neuen Exponenten geteilt", 0, "Durch den neuen Exponenten teilen."));
  if (it.trig) m1.push(tmT(tlInp(F.map((t) => ({ ...t, c: t.k === "cos" ? qNeg(t.c) : t.c })), "x"), "Prüfe das Vorzeichen: Die Ableitung von cos ist −sin.", "Das Vorzeichen der Stammfunktion stimmt nicht.", "Leite deinen Term ab und vergleiche mit f.", "Vorzeichen bei sin/cos", 0, "Vorzeichen bei cos und sin."));
  const s1 = step(
    "Bestimme eine Stammfunktion F von f.",
    [fHead, { t: "math", tex: "F(x)=\\slot{0}", slots: [TG(Fx, ["x"], m1, keys, { upToConstant: true })] }],
    `Für $f(t)=${fTex}$: Welcher Term ergibt abgeleitet wieder $f$? Die Konstante darf 0 sein, $u=${it.uTex}$ kommt erst danach.`,
    `F(x) = ${MINUS(Fx)}`,
    [W("Stammfunktion", "Glied für Glied integrieren.", `F(x)=${FxTex}`)],
  );
  if (it.f.length > 1) {
    s1.hintRetry = `Der erste Summand ergibt integriert $${tlTex(tlInt([it.f[0]]), "x")}$. Behandle den zweiten Summanden genauso.`;
  }
  const m2 = [] as ReturnType<typeof tmT>[];
  m2.push(tmT(exInp(fu), "Das ist f(u). Gesucht ist F(u).", "Du hast u in f statt in F eingesetzt.", "Setze u in die Stammfunktion F ein.", "f(u) statt F(u)", 0, "In F einsetzen."));
  m2.push(tmT(exInp(exScale(Fu, -1)), "Das Vorzeichen: Gesucht ist F(u), nicht −F(u).", "Du hast das Vorzeichen schon mitgenommen.", "Rechne zuerst nur F(u); das Minus kommt erst im nächsten Schritt.", "Vorzeichen F(u)", 0, "Erst F(u)."));
  const uShow = it.uTex === "0" ? "0" : it.uTex;
  const s2 = step(
    `Berechne $F(${uShow})$ (exakter Wert).`,
    [{ t: "math", tex: `F(x)=${FxTex}` }, { t: "math", tex: `F\\left(${uShow}\\right)=\\slot{0}`, slots: [TC(exInp(Fu), m2, keys)] }],
    `$F(x)=${FxTex}$ hat ${it.f.length} Summand${it.f.length === 1 ? "" : "en"}: Welchen Wert bekommt ${it.f.length === 1 ? "er" : "jeder"} bei $x=${uShow}$?`,
    `F(u) = ${MINUS(exInp(Fu))}`,
    [W("Einsetzen", "u in F einsetzen.", `F\\left(${uShow}\\right)=${exTex(Fu) === "0" ? "0" : exTex(Fu)}`)],
  );
  if (F.length > 1) {
    s2.hintRetry = `Der erste Summand von $F$ ergibt bei $x=${uShow}$ ${exText(tlEx([F[0]], it.u))}. Setze den zweiten Summanden genauso ein.`;
  }
  const m3 = [] as ReturnType<typeof tmT>[];
  m3.push(tmT(Fx, "Prüfe J_u(u): Es muss 0 sein.", `Dein Term hat bei x = ${uShow === "0" ? "u" : "u"} nicht den Wert 0.`, "Für die Integralfunktion gilt J_u(x) = F(x) − F(u).", "J(u) nicht 0", 0, "F(u) abziehen."));
  m3.push(tmT(withConst(Fx, Fu), "Das Vorzeichen von F(u): Es wird abgezogen.", "Du hast F(u) addiert statt subtrahiert.", "J_u(x) = F(x) − F(u).", "F(u) addiert", 0, "Minus F(u)."));
  const s3 = step(
    `Gib den Term von $J_{${uShow}}(x)$ an.`,
    [{ t: "math", tex: `J_{${uShow}}(x)=\\slot{0}`, slots: [TG(J, ["x"], m3, keys)] }],
    `Was ziehst du von $F(x)=${FxTex}$ ab, damit $J_{${uShow}}(x)$ bei $x=${uShow}$ null wird?`,
    `J(x) = ${MINUS(J)}`,
    [W("Hauptsatz", "Obere Grenze x und untere Grenze u in F einsetzen.", `J_{${uShow}}(x)=F(x)-F\\left(${uShow}\\right)=${FxTex}-\\left(${exTex(Fu)}\\right)`), W("Zusammenfassen", "Konstante zusammenfassen.", `J_{${uShow}}(x)=${JTex}`)],
  );
  s3.hintRetry = `$F(${uShow})=${exText(Fu)}$. Diesen Wert ziehst du von $F(x)$ ab.`;
  const s4 = step("Warum gilt $J_u(u)=0$?", [mcq(rng, { text: "Weil obere und untere Grenze gleich sind: Das Integral über ein leeres Intervall ist 0." }, [
    { text: "Weil die Stammfunktion F an der Stelle u eine Nullstelle hat.", message: "Nicht F hat dort eine Nullstelle, sondern J_u.", why: "J_u(u) = F(u) − F(u) = 0.", tag: "Nullstelle verwechselt", short: "Gleiche Grenzen: Integral 0.", row: 0 } as Opt,
    { text: "Weil F(u) immer 0 ist.", message: "F(u) ist im Allgemeinen nicht 0; es wird nur abgezogen.", why: "In J_u(x) = F(x) − F(u) steht F(u) als Konstante.", tag: "F(u) = 0 angenommen", short: "Gleiche Grenzen: Integral 0.", row: 0 } as Opt,
  ], 3)], `Setze $x=${uShow}$ in $J_{${uShow}}(x)$ ein: Welche beiden Grenzen stehen dann am Integral?`, "Weil J_u(u) = F(u) − F(u) = 0.", [W("Gleiche Grenzen", "J_u(u) = ∫ᵤᵘ f(t) dt = 0.", "J_{u}(u)=F(u)-F(u)=0")]);
  return { steps: level === 3 ? [s1, s2, s3, s4] : [s1, s2, s3], context: it.trig ? "trig" : level === 1 ? "poly" : "mix" };
}
intfktBlocks1.push(blk("intfkt-term-bilden", byLevel((_l, r) => termBilden(r, 1), (_l, r) => termBilden(r, 2), (_l, r) => termBilden(r, 3))));

// ===========================================================================
// 3. intfkt-stammfkt-vergleich

/** Stammfunktion zu f(x) = m·x bzw. e^x mit Konstante c */
interface Fam { name: "lin" | "exp"; m: Q; c: Q; roots: number }
const famRoots = (fam: Fam): number => {
  if (fam.name === "exp") return qVal(fam.c) < 0 ? 1 : 0;
  const prod = qVal(fam.m) * qVal(fam.c);
  return prod < 0 ? 2 : prod === 0 ? 1 : 0;
};
const famTex = (fam: Fam, name = "F"): string => {
  if (fam.name === "exp") return `${name}(x)=e^{x}${qVal(fam.c) === 0 ? "" : (fam.c.n > 0 ? "+" : "") + qTex(fam.c)}`;
  const q = qMul(fam.m, Qn(1, 2));
  const head = qEq(q, Q1) ? "x^{2}" : qEq(q, Qn(-1)) ? "-x^{2}" : `${qTex(q).startsWith("\\frac") || qTex(q).startsWith("-\\frac") ? qTex(q) : qTex(q)}x^{2}`;
  return `${name}(x)=${head}${qVal(fam.c) === 0 ? "" : (fam.c.n > 0 ? "+" : "") + qTex(fam.c)}`;
};
const famFn = (fam: Fam): string => (fam.name === "exp" ? `exp(x)+${qVal(fam.c)}` : `${cl(qVal(fam.m) / 2, 6)}*x^2+${qVal(fam.c)}`);
const fTexOf = (fam: Fam): string => (fam.name === "exp" ? "f(x)=e^{x}" : `f(x)=${qEq(fam.m, Q1) ? "" : qEq(fam.m, Qn(-1)) ? "-" : qTex(fam.m)}x`);

/** c-Werte für F = m x²/2 + c mit schönen Nullstellen: c = −s·m·x0²/2 */
function cLin(m: Q, s: -1 | 0 | 1, x0: number): Q {
  return qMul(qMul(m, Qn(-s * x0 * x0, 2)), Q1);
}

function vergleichKarten(rng: Rng) {
  const m = pick(rng, [Qn(1), Qn(2), Qn(-1), Qn(1, 2), Qn(-2)]);
  const nRoot = pick(rng, [1, 2, 2, 3]);
  const famsAll: Fam[] = [];
  const x0s = shuffle(rng, [1, 2, 3]);
  // mit Nullstelle(n): s = +1 (zwei Nullstellen), 0 (Berührpunkt)
  const withRoot: Fam[] = [];
  for (let i = 0; i < nRoot; i++) withRoot.push({ name: "lin", m, c: i === 0 && rng() < 0.3 ? Q0 : cLin(m, 1, x0s[i % 3]), roots: 0 });
  const noRoot: Fam[] = [];
  const x1s = shuffle(rng, [1, 2, 3]);
  for (let i = 0; i < 4 - nRoot; i++) noRoot.push({ name: "lin", m, c: cLin(m, -1, x1s[i]), roots: 0 });
  famsAll.push(...withRoot, ...noRoot);
  // doppelte c vermeiden
  const keyC = (f: Fam) => `${f.c.n}/${f.c.d}`;
  if (new Set(famsAll.map(keyC)).size < 4) return null;
  const order = shuffle(rng, famsAll);
  const win = window2(-4, 4, Math.min(...order.map((f) => qVal(f.c))), Math.max(...order.map((f) => qVal(f.c) + Math.abs(qVal(f.m)) * 8)), { keepZero: true });
  // Wurzeln müssen im Fenster liegen
  for (const f of order) for (const x of [-Math.sqrt(Math.max(0, -2 * qVal(f.c) / qVal(f.m)))]) if (!Number.isNaN(x) && Math.abs(x) > 3.9) return null;
  const labels = ["A", "B", "C", "D"];
  const cards: Content[] = order.map((f) => ({ ...coordOf(win, { graphs: [{ fn: famFn({ ...f, m: f.m }) }] }), } as Content));
  const right = order.map((f, i) => (famRoots(f) > 0 ? i : -1)).filter((i) => i >= 0);
  const mistakes = order.map((f, i) => (famRoots(f) === 0 ? { option: i, message: `Der Graph ${labels[i]} schneidet die x-Achse nicht: Eine Integralfunktion hat bei x = u den Wert 0.`, why: "Jede Integralfunktion J_u hat bei x = u eine Nullstelle.", next: "Suche die Graphen, die die x-Achse berühren oder schneiden.", tag: "keine Nullstelle", short: "Eine Nullstelle ist nötig." } : { option: i, message: `Zu ${labels[i]} gibt es eine untere Grenze u mit J_u = F: Der Graph hat eine Nullstelle.`, why: "Hat F eine Nullstelle u, dann ist F(x) = F(x) − F(u) = J_u(x).", next: "Prüfe, ob der Graph die x-Achse trifft.", tag: "Nullstelle vorhanden", short: "Nullstelle vorhanden." })).filter(() => true);
  const choice: Content = { t: "choice", options: labels, answer: right, multiple: true, cards, mistakes: mistakes.filter((_m, i) => famRoots(order[i]) === 0) };
  const fam0 = order[0];
  const qLead = qMul(order[0].m, Qn(1, 2));
  const headTex = qEq(qLead, Q1) ? "x^{2}" : qEq(qLead, Qn(-1)) ? "-x^{2}" : `${qTex(qLead)}x^{2}`;
  const st = step(
    `Die Graphen A bis D gehören zu Stammfunktionen von $${fTexOf(fam0)}$. Welche sind Integralfunktionen von f?`,
    [choice],
    `Die Graphen sind Parabeln $${headTex}+c$: Welche schneiden oder berühren die $x$-Achse?`,
    `Integralfunktionen: ${right.map((i) => labels[i]).join(", ")}.`,
    [W("Nullstelle prüfen", "J_u(u) = 0: Eine Stammfunktion ist nur dann eine Integralfunktion, wenn ihr Graph die x-Achse trifft.", `\\text{Integralfunktionen: ${right.map((i) => labels[i]).join(", ")}}`)],
  );
  return { steps: [st], context: "karten" };
}

const OPT_COUNT = ["keine", "genau eine", "genau zwei"];
function countRoots(f: Fam): number { return famRoots(f); }

function termOptionTex(f: Fam): string { return `$${famTex(f)}$`; }

function pickFamilyLin(rng: Rng, kind: "root1" | "root2" | "root0", m: Q): Fam {
  const x0 = pick(rng, [1, 2, 3, 4]);
  if (kind === "root0") return { name: "lin", m, c: cLin(m, -1, x0), roots: 0 };
  if (kind === "root1") return { name: "lin", m, c: Q0, roots: 0 };
  return { name: "lin", m, c: cLin(m, 1, x0), roots: 0 };
}

function vergleichTerme(rng: Rng) {
  const m = pick(rng, [Qn(1), Qn(2), Qn(-1), Qn(-2), Qn(4), Qn(-4)]);
  const kinds = shuffle(rng, ["root0", "root0", "root1", "root2", "root2"] as const).slice(0, 4);
  const fams = kinds.map((k) => pickFamilyLin(rng, k, m));
  const key = (f: Fam) => `${f.c.n}/${f.c.d}`;
  if (new Set(fams.map(key)).size < 4) return null;
  if (!fams.some((f) => countRoots(f) > 0) || !fams.some((f) => countRoots(f) === 0)) return null;
  const opts = fams.map(termOptionTex);
  const right = fams.map((f, i) => (countRoots(f) > 0 ? i : -1)).filter((i) => i >= 0);
  const mistakes = fams.map((f, i) => (countRoots(f) === 0 ? { option: i, message: "Dieser Graph schneidet die x-Achse nicht.", why: "Eine Integralfunktion J_u braucht eine Stelle u mit F(u) = 0.", next: "Löse F(x) = 0.", tag: "keine Nullstelle", short: "Keine Nullstelle." } : { option: i, message: "Hier gibt es eine Stelle u mit F(u) = 0.", why: "Mit dieser unteren Grenze ist F selbst die Integralfunktion.", next: "Löse F(x) = 0.", tag: "Nullstelle vorhanden", short: "Nullstelle vorhanden." }));
  const pickI = Math.floor(rng() * 4);
  const f = fams[pickI];
  const nRoots = countRoots(f);
  const s1 = step(
    `Alle vier Terme sind Stammfunktionen von $${fTexOf(fams[0])}$. Welche sind Integralfunktionen von f?`,
    [{ t: "choice", options: opts, answer: right, multiple: true, mistakes: mistakes.filter((_m, i) => countRoots(fams[i]) === 0) }],
    `Eine Integralfunktion hat an ihrer unteren Grenze den Wert 0. Löse beim ersten Term $${famTex(fams[0], "F").replace("F(x)", "F(u)").replace(/x/g, "u")}=0$ und prüfe so alle 4.`,
    `Integralfunktionen sind genau die Terme mit Nullstelle: ${right.map((i) => `F${i + 1}`).join(", ")}.`,
    [W("Nullstellen", "F ist Integralfunktion J_u genau dann, wenn F(u) = 0 für ein u gilt.", fams.map((g, i) => `F_{${i + 1}}:\\ \\text{${["keine Nullstelle", "eine Nullstelle", "zwei Nullstellen"][countRoots(g)]}}`).join(",\\ "))],
  );
  const s2 = step(
    `Wie viele untere Grenzen u gibt es, mit denen $${famTex(f)}$ die Integralfunktion $J_u$ von f ist?`,
    [{ t: "choice", options: OPT_COUNT, answer: [nRoots],
      mistakes: [0, 1, 2].filter((i) => i !== nRoots).map((i) => ({ option: i, message: i === 0 ? "Löse F(u) = 0: Die Gleichung hat Lösungen." : i === 1 ? "Prüfe, ob F(u) = 0 eine oder zwei Lösungen hat." : "Prüfe, ob F(u) = 0 wirklich zwei Lösungen hat.", why: "Jede Lösung von F(u) = 0 ist eine mögliche untere Grenze.", next: "Setze F(u) = 0 und löse nach u.", tag: "falsche Anzahl", short: "Lösungen von F(u) = 0 zählen." })) }],
    `Setze $${famTex(f, "F").replace("F(x)", "F(u)").replace(/x/g, "u")}=0$. Prüfe mit der Diskriminante, wie viele Lösungen es gibt.`,
    `F(u) = 0 hat ${nRoots === 0 ? "keine" : nRoots === 1 ? "genau eine" : "genau zwei"} Lösung${nRoots === 1 ? "" : "en"}.`,
    [W("F(u) = 0", "Die unteren Grenzen sind die Nullstellen von F.", `${famTex(f, "F").replace("F(x)", "F(u)").replace(/x/g, "u")}=0`)],
  );
  const rhs = qDiv(qNeg(qMul(f.c, Qn(2))), f.m);
  const lead = qMul(f.m, Qn(1, 2));
  const fuEq = `${famTex(f, "F").replace("F(x)", "F(u)").replace(/x/g, "u")}=0`;
  s2.hintRetry = qEq(f.c, Q0)
    ? `Das ist ein reines Quadrat: Welche Zahl ergibt quadriert 0?`
    : qEq(lead, Q1)
      ? `Setze $${fuEq}$, dann bleibt $u^{2}=${qTex(rhs)}$. Zähle die Lösungen.`
      : `Setze $${fuEq}$ und teile durch $${qTex(lead)}$, dann bleibt $u^{2}=${qTex(rhs)}$. Zähle die Lösungen.`;
  return { steps: [s1, s2], context: "terme" };
}

function vergleichLv3(rng: Rng) {
  const useExp = rng() < 0.3;
  let fams: Fam[]; let wrongTerms: string[];
  if (useExp) {
    const cs = shuffle(rng, [-3, -2, -1, 1, 2, 3, 4, 5]);
    const noRoot = cs.find((c) => c > 0)!;
    const withRoot = cs.filter((c) => c < 0).slice(0, 2);
    fams = [{ name: "exp", m: Q1, c: Qn(noRoot), roots: 0 }, ...withRoot.map((c) => ({ name: "exp" as const, m: Q1, c: Qn(c), roots: 0 }))];
    // vierte Option: keine Stammfunktion (e^{x}·x + c)
    const bad = cs.find((c) => c > 0 && c !== noRoot) ?? 6;
    wrongTerms = [`$F(x)=2e^{x}+${bad}$`];
  } else {
    const m = pick(rng, [Qn(1), Qn(2), Qn(-1), Qn(-2), Qn(4)]);
    const x1 = pick(rng, [1, 2, 3]), x2 = pick(rng, [2, 3, 4]);
    fams = [
      { name: "lin", m, c: cLin(m, -1, pick(rng, [1, 2, 3])), roots: 0 },
      { name: "lin", m, c: cLin(m, 1, x1), roots: 0 },
      { name: "lin", m, c: x2 % 2 === 0 ? Q0 : cLin(m, 1, x2), roots: 0 },
    ];
    // keine Stammfunktion: doppelter Koeffizient, Graph läge ebenfalls ohne Nullstelle
    const wrongM = qMul(m, Qn(2));
    const wrongC = cLin(m, -1, pick(rng, [1, 2, 3]));
    const wf: Fam = { name: "lin", m: wrongM, c: wrongC, roots: 0 };
    wrongTerms = [termOptionTex(wf)];
  }
  const all = [...fams.map((f, i) => ({ text: termOptionTex(f), kind: i === 0 ? "right" : "int" })), ...wrongTerms.map((t) => ({ text: t, kind: "bad" }))];
  if (new Set(all.map((a) => a.text)).size < 4) return null;
  const rightText = all[0].text;
  const mess: Record<string, { message: string; why: string; tag: string }> = {
    int: { message: "Dieser Term hat eine Nullstelle, ist also eine Integralfunktion.", why: "Mit der unteren Grenze u, für die F(u) = 0 gilt, ist F selbst J_u.", tag: "hat eine Nullstelle" },
    bad: { message: "Prüfe durch Ableiten, ob dieser Term überhaupt eine Stammfunktion von f ist.", why: "Die Ableitung dieses Terms ergibt nicht f.", tag: "keine Stammfunktion" },
  };
  const sh = shuffle(rng, all);
  const right = sh.findIndex((a) => a.text === rightText);
  const fHead = fTexOf(fams[0]);
  const s1 = step(
    `Welcher Term ist eine Stammfunktion von $${fHead}$, aber keine Integralfunktion von f?`,
    [{ t: "choice", options: sh.map((a) => a.text), answer: [right],
      mistakes: sh.map((a, i) => (i === right ? null : { option: i, message: mess[a.kind].message, why: mess[a.kind].why, next: "Prüfe zuerst, ob der Term eine Stammfunktion von f ist, und dann, ob er eine Nullstelle hat.", tag: mess[a.kind].tag, short: a.kind === "bad" ? "Keine Stammfunktion." : "Hat eine Nullstelle." })).filter((x): x is NonNullable<typeof x> => !!x) }],
    `Zu $${fHead}$: Leite die 4 Terme ab, prüfe $F(x)=0$ und suche den Term ohne Nullstelle.`,
    "Gesucht: Stammfunktion ohne Nullstelle.",
    [W("Zwei Prüfungen", "Erst ableiten (F′ = f?), dann auf Nullstellen prüfen (F(u) = 0 lösbar?).", `${rightText.replace(/\$/g, "")}`)],
  );
  const rightReasons = [
    "F hat keine Nullstelle, aber jede Integralfunktion J_u hat bei x = u den Wert 0.",
    "Es gibt kein u mit F(u) = 0, doch J_u(u) = 0 gilt für jede Integralfunktion.",
  ];
  const reasons: { text: string; ok: boolean }[] = [
    { text: pick(rng, rightReasons), ok: true },
    { text: "Die Ableitung von F stimmt nicht mit f überein, obwohl F eine Stammfunktion ist.", ok: false },
    { text: "Jede Integralfunktion J_u hat bei x = 0 eine Nullstelle, F dagegen nicht.", ok: false },
    { text: "Stammfunktionen sind grundsätzlich keine Integralfunktionen, weil das Integral fehlt.", ok: false },
  ];
  const opts = shuffle(rng, reasons);
  const s2 = step(
    "Warum ist dieser Term keine Integralfunktion von f?",
    [{ t: "choice", options: opts.map((o) => o.text), answer: [opts.findIndex((o) => o.ok)],
      mistakes: opts.map((o, i) => (o.ok ? null : { option: i, message: "Diese Aussage begründet es nicht.", why: "Für den gewählten Term stimmt die Aussage nicht oder sie erklärt nicht, warum die Bedingung J_u(u) = 0 verletzt ist.", next: "Was muss für jede Integralfunktion J_u gelten?", tag: "anderer Grund", short: "Anderer Grund." })).filter((x): x is NonNullable<typeof x> => !!x) }],
    `Nutze $J_{u}(u)=0$: Welche der 4 Begründungen passt zu $${fHead}$?`,
    reasons[0].text,
    [W("Begründung", "J_u(u) = 0, aber F hat nirgends den Wert 0.", "J_{u}(u)=\\int_{u}^{u} f(t)\\,\\mathrm{d}t=0")],
  );
  return { steps: [s1, s2], context: useExp ? "exp" : "lin" };
}

intfktBlocks1.push(blk("intfkt-stammfkt-vergleich", byLevel((_l, r) => retry(() => vergleichKarten(r)), (_l, r) => retry(() => vergleichTerme(r)), (_l, r) => retry(() => vergleichLv3(r)))));
