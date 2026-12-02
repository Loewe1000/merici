// Jahrgang 12/13 · Kapitel 4.2 (eA): modfkt-sinus-sachkontext, modfkt-exp-gleichungen. Siehe scratchpad q/DESIGN-KAP4.md.

import type { BlockDef, Content, IntervalGap, Rng } from "../types";
import { W, aligned, blk, byLevel, choiceOf, cl, coin, fm, N, pick, pm, retry, shuffle, slotMath, step, tx, tp, type Opt } from "./util-k12-k4a";
import { Qn, qVal, qSub, qAdd, qMul } from "./util-k12-k3c";
import { clockText, piTex, sinModel, sinTex, sinVal, type SinModel } from "./util-k12-k4a-sin";

export const modfkt2Blocks: BlockDef[] = [];
const tN = (v: number) => fm(v).replace(/-/g, "−");
/** Zahl auf d Stellen gerundet, Endnullen bleiben (für Anzeige in Texten) */
const rd = (v: number, d: number) => Number(v.toFixed(d)) + 0;
const nearHalfAt = (v: number, d: number, margin = 0.06) => { const f = Math.abs(v * 10 ** d) % 1; return Math.abs(f - 0.5) < margin; };

// ===========================================================================
// 11. modfkt-sinus-sachkontext

interface SM { kind: "temp" | "wasser"; m: SinModel; fn: string; yU: string; hiLabel: string; loLabel: string }
function sachModel(rng: Rng, level: 1 | 2 | 3): SM {
  return retry(() => {
    if (level === 3 || coin(rng, 0.7)) {
      const a = level === 3 ? pick(rng, [4, 6, 8]) : pick(rng, [4, 5, 6, 7, 8]), d = pick(rng, [9, 10, 11, 12, 13, 14, 15]);
      const tH = level === 3 ? pick(rng, [12, 13, 14, 15]) : pick(rng, [13, 14, 15, 16]);
      return { kind: "temp", m: sinModel(a, d, Qn(24), Qn(tH)), fn: "T", yU: "°C", hiLabel: "höchste Temperatur", loLabel: "niedrigste Temperatur" };
    }
    const a = pick(rng, [1, 1.5, 2, 2.5]), d = pick(rng, [3, 3.5, 4, 4.5]);
    const tH = pick(rng, [1, 2, 3, 4, 5]);
    return { kind: "wasser", m: sinModel(a, d, Qn(12), Qn(tH)), fn: "h", yU: "m", hiLabel: "höchster Wasserstand", loLabel: "niedrigster Wasserstand" };
  });
}
const modelIntro = (s: SM): Content[] => [
  { t: "text", parts: [s.kind === "temp" ? `Die Temperatur T(t) in °C an einem Sommertag wird durch dieses Modell beschrieben (t in h seit 0 Uhr):` : `Der Wasserstand h(t) in m an einer Küste wird durch dieses Modell beschrieben (t in h seit 0 Uhr, 0 ≤ t < 12):`] },
  { t: "math", tex: sinTex(s.m, s.fn), align: "left" },
];
const argVal = (m: SinModel, t: number) => (qVal(m.bk) * t + qVal(m.ck)) * Math.PI;

function sachL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const s = sachModel(rng, 1);
    const hh = s.kind === "temp" ? pick(rng, [5, 6, 7, 8, 9, 10, 11, 13, 17, 19, 20, 22]) : pick(rng, [1, 2, 4, 5, 6, 7, 8, 9, 10, 11]);
    const mm = pick(rng, [15, 30, 45]);
    const t = hh + mm / 60;
    const v = sinVal(s.m, t);
    if (nearHalfAt(v, 1)) return null;
    const deg = s.m.a * Math.sin(argVal(s.m, t) * (Math.PI / 180) / Math.PI * Math.PI) + s.m.d; // Argument in Grad gelesen
    const degv = s.m.a * Math.sin((argVal(s.m, t)) * Math.PI / 180) + s.m.d;
    void deg;
    const clock = clockText(t);
    const st1 = { ...step(`Welcher Zeitwert t gehört zu ${clock}?`, [...modelIntro(s), slotMath("t=\\slot{0}\\ \\text{h}", [N(t, [pm(hh + mm / 100, "Die Minuten sind keine Dezimalstellen: 30 min sind 0,5 h.", "Du hast die Minuten direkt hinter das Komma geschrieben.", "Teile die Minuten durch 60.", 0, "Minuten umrechnen.")].filter((m) => Math.abs(m.value - t) > 1e-9))])],
      "Rechne die Minuten in Stunden um (durch 60 teilen).", `t = ${tN(t)} h`, [W("Umrechnen", "Uhrzeit in Stunden seit 0 Uhr (t in h).", `${mm}\\,\\text{min}=\\frac{${mm}}{60}\\,\\text{h}=${tx(mm / 60)}\\,\\text{h}\\Rightarrow t=${tx(t)}\\,\\text{h}`)]), hintRetry: `${mm} min sind ${mm}/60 h = ${tN(mm / 60)} h. Addiere die vollen Stunden dazu.` };
    const mists = [pm(cl(degv, 1), "Der Wert passt nicht zum Bogenmaß: Prüfe die Einstellung deines Taschenrechners (RAD).", "Der Rechner stand auf Gradmaß (DEG).", "Stelle den Taschenrechner auf Bogenmaß (RAD).", 0, "Rechner auf RAD stellen.")].filter((x) => Math.abs(x.value - v) > 0.06);
    const st2 = { ...step(`Berechne ${s.fn}(${tN(t)}) auf Zehntel genau.`, [...modelIntro(s), slotMath(`${s.fn}\\left(${tx(t)}\\right)=\\slot{0}`, [N(v, mists, { round: 1, unit: s.yU })])],
      `Stelle den Taschenrechner auf Bogenmaß (RAD) und setze $t=${tN(t).replace(",", "{,}")}$ h ein.`, `${s.fn}(${tN(t)}) ≈ ${tN(rd(v, 1))} ${s.yU}`,
      [W("Einsetzen", "t in das Modell einsetzen (Rechner im Bogenmaß; t in h).", `${s.fn}\\left(${tx(t)}\\,\\text{h}\\right)=${tx(s.m.a)}\\,\\text{${s.yU}}\\cdot\\sin\\left(${piTex(s.m.bk)}\\cdot ${tx(t)}${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)}\\right)+${tx(s.m.d)}\\,\\text{${s.yU}}\\approx ${tx(rd(v, 1))}\\,\\text{${s.yU}}`)]), hintRetry: `Rechne zuerst das Argument aus: $${piTex(s.m.bk)}\\cdot ${tx(t)}${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)}$. Dann nimmst du den Sinus im Bogenmaß.` };
    return { steps: [st1, st2], context: `ss1 ${s.kind}` };
  });
}

function sachL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const s = sachModel(rng, 2);
    const p = qVal(s.m.p), tH = qVal(s.m.tH), tT = (tH + p / 2) % p;
    const hi = s.m.d + s.m.a, lo = s.m.d - s.m.a;
    const t0 = 0, v0 = sinVal(s.m, t0);
    if (nearHalfAt(v0, 1)) return null;
    const first = s.kind === "wasser" ? " (erstes Hochwasser nach 0 Uhr)" : "";
    const firstLow = s.kind === "wasser" ? " (erstes Niedrigwasser nach 0 Uhr)" : "";
    const unitS = s.yU;
    const mkTime = (ans: number, other: number) => N(ans, [pm(other, "Das ist die Uhrzeit des anderen Extremums.", "Hoch- und Tiefpunkt sind vertauscht.", "Der Hochpunkt des Sinus liegt beim Argument π/2, der Tiefpunkt bei 3π/2.", 0, "Hoch und Tief verwechselt.")].filter((m) => Math.abs(m.value - ans) > 1e-9));
    const st1 = { ...step(`Bestimme den größten Wert${first} und die Uhrzeit, zu der er auftritt.`, [...modelIntro(s), { t: "text", parts: [`${s.hiLabel}: `, N(hi, [pm(s.m.a, "Das ist nur der Anteil a; die Mitte d kommt dazu.", "Du hast nur die Amplitude genommen.", "Der größte Sinuswert ist 1: Höchstwert = a + d.", 0, "a + d.")], { unit: unitS }), " um ", mkTime(tH, tT), " Uhr"] }],
      "Der Sinus hat höchstens den Wert 1: Höchstwert = a + d. Der Hochpunkt liegt dort, wo das Argument π/2 ist.", `${tN(hi)} ${unitS} um ${tN(tH)} Uhr`,
      [W("Hochpunkt", "Der Sinus ist am größten, wenn sein Argument π/2 ist (t in h).", aligned([`${s.fn}_{\\max}&=${tx(s.m.a)}\\,\\text{${unitS}}+${tx(s.m.d)}\\,\\text{${unitS}}=${tx(hi)}\\,\\text{${unitS}}`, `${piTex(s.m.bk)}\\,t${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)}&=\\frac{\\pi}{2}\\Rightarrow t=${tx(tH)}\\,\\text{h}`]))]), hintRetry: `Setze die Zahlen des Modells in b·t + c = π/2 ein: $${piTex(s.m.bk)}\\cdot t${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)} = \\frac{\\pi}{2}$. Löse nach t auf.` };
    const st2 = { ...step(`Bestimme den kleinsten Wert${firstLow} und die Uhrzeit, zu der er auftritt.`, [...modelIntro(s), { t: "text", parts: [`${s.loLabel}: `, N(lo, [pm(s.m.d, "Das ist die Mitte d; der kleinste Wert ist d − a.", "Du hast nur die Mitte genommen.", "Der kleinste Sinuswert ist −1: Tiefstwert = d − a.", 0, "d − a.")], { unit: unitS }), " um ", mkTime(tT, tH), " Uhr"] }],
      "Der Sinus hat mindestens den Wert −1: Tiefstwert = d − a. Der Tiefpunkt liegt dort, wo das Argument 3π/2 ist.", `${tN(lo)} ${unitS} um ${tN(tT)} Uhr`,
      [W("Tiefpunkt", "Der Sinus ist am kleinsten, wenn sein Argument 3π/2 ist (t in h).", aligned([`${s.fn}_{\\min}&=${tx(s.m.d)}\\,\\text{${unitS}}-${tx(s.m.a)}\\,\\text{${unitS}}=${tx(lo)}\\,\\text{${unitS}}`, `${piTex(s.m.bk)}\\,t${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)}&=\\frac{3\\pi}{2}\\Rightarrow t=${tx(tT)}\\,\\text{h}`]))]), hintRetry: `Setze die Zahlen des Modells in b·t + c = 3π/2 ein: $${piTex(s.m.bk)}\\cdot t${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)} = \\frac{3\\pi}{2}$. Löse nach t auf.` };
    const st3 = { ...step(`Berechne ${s.fn}(0) auf Zehntel genau.`, [...modelIntro(s), slotMath(`${s.fn}(0)=\\slot{0}`, [N(v0, [pm(s.m.d, "Bei t = 0 ist der Sinus nicht 0: Das Argument ist c.", "Du hast sin(0) = 0 angenommen.", "Das Argument bei t = 0 ist c.", 0, "Argument ist c.")].filter((m) => Math.abs(m.value - v0) > 0.06), { round: 1, unit: unitS })])],
      "Setze t = 0 ein; das Argument ist dann c.", `${s.fn}(0) ≈ ${tN(rd(v0, 1))} ${unitS}`, [W("Einsetzen", "t = 0 einsetzen (Rechner im Bogenmaß).", `${s.fn}(0)=${tx(s.m.a)}\\,\\text{${unitS}}\\cdot\\sin\\left(${piTex(s.m.ck)}\\right)+${tx(s.m.d)}\\,\\text{${unitS}}\\approx ${tx(rd(v0, 1))}\\,\\text{${unitS}}`)]), hintRetry: `Bei t = 0 wird das Argument $c = ${piTex(s.m.ck)}$. Berechne sin(c) im Bogenmaß und setze es in a·sin(c) + d ein.` };
    return { steps: [st1, st2, st3], context: `ss2 ${s.kind}` };
  });
}

// Stufe 3: Zeitraum über einer Grenze (Temperatur, Periode 24 h)
const ZI: Record<string, { right: string; wrongs: string[]; theta: number }> = {
  "0.5": { right: "\\frac{\\pi}{6}<z<\\frac{5\\pi}{6}", wrongs: ["\\frac{\\pi}{3}<z<\\frac{2\\pi}{3}", "\\frac{\\pi}{6}<z<\\frac{7\\pi}{6}", "-\\frac{\\pi}{6}<z<\\frac{\\pi}{6}"], theta: 4 },
  "0": { right: "0<z<\\pi", wrongs: ["\\pi<z<2\\pi", "0<z<\\frac{\\pi}{2}", "-\\frac{\\pi}{2}<z<\\frac{\\pi}{2}"], theta: 6 },
  "-0.5": { right: "-\\frac{\\pi}{6}<z<\\frac{7\\pi}{6}", wrongs: ["\\frac{\\pi}{6}<z<\\frac{5\\pi}{6}", "-\\frac{\\pi}{3}<z<\\frac{4\\pi}{3}", "\\frac{7\\pi}{6}<z<\\frac{11\\pi}{6}"], theta: 8 },
};
function sachL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const q = pick(rng, [0.5, 0, -0.5]);
    const s = sachModel(rng, 3);
    if (s.kind !== "temp") return null;
    const g = s.m.d + s.m.a * q;
    if (Math.abs(g - Math.round(g)) > 1e-9) return null;
    const info = ZI[String(q)];
    const tH = qVal(s.m.tH), w = info.theta;
    const lo = tH - w, hi = tH + w;
    if (lo <= 0 || hi >= 24) return null;
    const zTex = `z=${piTex(s.m.bk)}t${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)}`;
    const grenze: Content = { t: "text", parts: [`Wann ist es wärmer als ${tN(g)} °C? (Ein Tag, 0 ≤ t ≤ 24)`] };
    const wrongs: Opt[] = info.wrongs.map((x) => ({ text: `$${x}$`, message: "Mit diesem Bereich ist sin(z) > " + (q === 0 ? "0" : q === 0.5 ? "½" : "−½") + " nicht erfüllt.", why: "Der Bereich passt nicht zu den Werten des Sinus.", next: "Zeichne die Sinuskurve und markiere, wo sie über der Grenze liegt.", short: "Sinuskurve skizzieren." }));
    const qTxt = q === 0 ? "0" : q === 0.5 ? "\\frac{1}{2}" : "-\\frac{1}{2}";
    const st1 = { ...step("Für welche Werte von z gilt der Ansatz sin(z) > Grenze (eine Periode)?", [...modelIntro(s), { t: "math", tex: `\\sin(z)>${qTxt},\\qquad ${zTex}` }, choiceOf(rng, `$${info.right}$`, wrongs)],
      `Skizziere sin(z) über eine Periode und markiere, wo die Kurve über $${qTxt}$ liegt.`, `Richtig ist $${info.right}$.`,
      [W("Ansatz", `Die Temperatur liegt über ${tN(g)} °C, wenn sin(z) über ${tN(q)} liegt.`, `${tx(s.m.d)}\\,{}^{\\circ}\\text{C}+${tx(s.m.a)}\\,{}^{\\circ}\\text{C}\\cdot\\sin(z)>${tx(g)}\\,{}^{\\circ}\\text{C}\\Rightarrow\\sin(z)>${qTxt}`)]), hintRetry: `Suche die beiden Stellen, an denen sin(z) die Grenze $${qTxt}$ genau trifft. Zwischen ihnen liegt die Kurve darüber.` };
    const ik = { gap: "interval", answer: `]${lo}; ${hi}[`, mistakes: [{ interval: `]${lo}; ${tH + w - 1}[`, message: "Prüfe die obere Grenze: Rechne beide Grenzen für z in t um.", why: "Die obere Grenze des z-Intervalls wird über z = b·t + c in t umgerechnet; ein Schritt von 1 im z-Bereich ist nicht 1 h.", next: `Forme die obere Grenze $z=${info.right.split("<z<")[1]}$ nach t um.`, short: "Beide Grenzen umrechnen." }] } as IntervalGap;
    const st2 = { ...step("Gib den Zeitraum t als Intervall an (t in h, offene Grenzen).", [...modelIntro(s), grenze, { t: "text", parts: ["Zeitraum: ", ik] }],
      `Setze die beiden Grenzen in $${zTex}$ ein und löse jeweils nach $t$ auf.`, `t ∈ ]${lo}; ${hi}[`,
      [W("Nach t auflösen", `Beide Grenzen für z nach t umrechnen (t in h).`, aligned([`${info.right.split("<z<")[0]}&<${piTex(s.m.bk)}t${s.m.ck.n === 0 ? "" : s.m.ck.n < 0 ? "" : "+"}${s.m.ck.n === 0 ? "" : piTex(s.m.ck)}<${info.right.split("<z<")[1]}`, `${tx(lo)}\\,\\text{h}&<t<${tx(hi)}\\,\\text{h}`]))]), hintRetry: `Forme z = b·t + c nach t um: t = (z − c)/b. Setze zuerst die untere Grenze aus Schritt 1 ein.` };
    const st3 = { ...step("Wie viele Stunden ist es in diesem Zeitraum wärmer als die Grenze?", [...modelIntro(s), grenze, slotMath("\\text{Dauer}=\\slot{0}\\ \\text{h}", [N(hi - lo, [pm(hi, "Die Dauer ist die Differenz der Grenzen, nicht die obere Grenze.", "Du hast die Uhrzeit des Endes genommen.", "Ziehe die untere von der oberen Grenze ab.", 0, "Differenz bilden.")])])],
      `Subtrahiere die untere von der oberen Zeitgrenze; die Differenz ist die Dauer.`, `${tN(hi - lo)} h`, [W("Dauer", "Differenz der Zeitgrenzen.", `${tx(hi)}\\,\\text{h}-${tx(lo)}\\,\\text{h}=${tx(hi - lo)}\\,\\text{h}`)]), hintRetry: `Die beiden Grenzen aus Schritt 2 stehen schon fest. Ziehe die frühere von der späteren ab.` };
    return { steps: [st1, st2, st3], context: `ss3 q=${q}` };
  });
}
modfkt2Blocks.push(blk("modfkt-sinus-sachkontext", byLevel((_l, r) => sachL1(r), (_l, r) => sachL2(r), (_l, r) => sachL3(r))));
void qSub; void qAdd; void qMul; void shuffle; void tp;

// ===========================================================================
// 12. modfkt-exp-gleichungen: h(t) = c0 + a·t·e^(b·t) aus Messwerten

interface ExpCtx { name: string; fn: string; yU: string; tU: string; c0: number; noun: string; sub: string; dec: number }
const EXPCTX = {
  wirk: { name: "Wirkstoffkonzentration", fn: "c", yU: "mg/l", tU: "h", c0: 0, noun: "die Konzentration", sub: "Ein Wirkstoff wird eingenommen; die Konzentration c(t) im Blut folgt einem Modell.", dec: 1 },
  pegel: { name: "Flusspegel", fn: "h", yU: "m", tU: "h", c0: 1.2, noun: "der Pegel", sub: "Nach Starkregen steigt der Pegel h(t) eines Flusses; der Grundpegel beträgt c₀ m.", dec: 2 },
  schad: { name: "Schadstoffkonzentration", fn: "c", yU: "mg/l", tU: "h", c0: 0.8, noun: "die Konzentration", sub: "Nach einem Unfall gelangt ein Schadstoff in einen See; die Konzentration c(t) hat den Hintergrundwert c₀ mg/l.", dec: 2 },
  grund: { name: "Grundwasserstand", fn: "h", yU: "m", tU: "h", c0: 2.5, noun: "der Stand", sub: "Nach einem Regenguss verändert sich der Grundwasserstand h(t) eines Brunnens; ohne Regen beträgt er c₀ m.", dec: 2 },
} satisfies Record<string, ExpCtx>;
type EKey = keyof typeof EXPCTX;

interface ExpPlan {
  ctx: ExpCtx; key: EKey; a: number; b: number; t1: number; t2: number;
  m1: number; m2: number;
  // exakte Kette aus den gerundeten Messwerten
  q: number; X: number; bEst: number; aEst: number;
}
const PAIRS: [number, number][] = [[1, 3], [2, 4], [2, 6], [1, 4], [3, 6]];
function expPlan(rng: Rng, level: 1 | 2 | 3): ExpPlan {
  return retry(() => {
    const key: EKey = level === 1 ? "wirk" : pick(rng, ["pegel", "schad", "grund"] as EKey[]);
    const ctx = EXPCTX[key];
    const a = pick(rng, [2, 3, 4, 5, 6, 8]), b = pick(rng, [-0.25, -0.5, -1]);
    const [t1, t2] = level === 1 ? [pick(rng, [1, 2, 3]), pick(rng, [4, 5, 6])] : pick(rng, PAIRS);
    const d = level === 1 ? 1 : 2;
    const m1 = rd(ctx.c0 + a * t1 * Math.exp(b * t1), level === 1 ? 1 : 2), m2 = rd(ctx.c0 + a * t2 * Math.exp(b * t2), 2);
    if (level >= 2 && (m2 - ctx.c0 < 0.5 || m1 - ctx.c0 < 0.5)) return null;
    if (Math.max(m1, m2) > 14) return null;
    void d;
    const q = (m1 - ctx.c0) / (m2 - ctx.c0), X = (q * t2) / t1, bEst = -Math.log(X) / (t2 - t1);
    const aEst = (m1 - ctx.c0) / (t1 * Math.exp(bEst * t1));
    return { ctx, key, a, b, t1, t2, m1, m2, q, X, bEst, aEst };
  });
}
const U = (u: string) => `\\,\\text{${u}}`;
const fmtD = (v: number, d: number) => tx(rd(v, d));
const expB = (b: number): string => `\\mathrm{e}^{${b === -1 ? "-t" : `${tx(b)}t`}}`;
const tb = (t: number): string => (t === 1 ? "b" : `${tx(t)}b`);
const eqAns = (a: string, t: number, b: number, m: number) => `${a}*${t}*e^(${cl(b * t)})=${cl(m)}`;

function expL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const p = expPlan(rng, 1);
    const { ctx, a, b, t1, m1 } = p;
    const aEx = m1 / (t1 * Math.exp(b * t1));
    if (nearHalfAt(aEx, 1, 0.08)) return null;
    const t3 = pick(rng, [3, 4, 5, 6].filter((x) => x !== t1));
    const hv = (av: number) => av * t3 * Math.exp(b * t3);
    const h3 = hv(aEx), h3r = hv(rd(aEx, 1));
    if (nearHalfAt(h3, 2, 0.08) || Math.abs(rd(h3, 2) - rd(h3r, 2)) > 0.0101) return null;
        const intro: Content[] = [{ t: "text", parts: [`${ctx.sub} Es gilt dieses Modell (t in h, c in mg/l). Nach ${t1} h werden ${tN(m1)} mg/l gemessen.`] }, { t: "math", tex: `c(t)=a\\,t\\,${expB(b)}`, align: "left" }];
    const s1 = step("Stelle die Gleichung für a auf (Messwert einsetzen).", [...intro, { t: "text", parts: ["Gleichung: ", { gap: "equation", answer: eqAns("a", t1, b, m1), vars: ["a"], exp: true, form: "model" } as never] }],
      `Setze t = ${tN(t1)} h und ${tN(m1)} mg/l in $c(t)$ ein; $\\mathrm{e}^{bt}$ ist dann eine feste Zahl.`, `a · ${t1} · e^(${tN(b * t1)}) = ${tN(m1)}`,
      [W("Einsetzen", "Zeit und Messwert in das Modell einsetzen (t in h, c in mg/l).", `${tx(m1)}\\,\\text{mg/l}=a${t1 === 1 ? "" : `\\cdot ${tx(t1)}\\,\\text{h}`}\\cdot\\mathrm{e}^{${tx(b * t1)}}`)]);
    const mA = [pm(m1, "Der Messwert ist nicht a: a wird mit $t\\cdot\\mathrm{e}^{bt}$ multipliziert.", "Du hast den Messwert als a eingetragen.", "Teile den Messwert durch $t\\cdot\\mathrm{e}^{bt}$.", 0, "Durch t·e^(b·t) teilen.")];
    const s2 = { ...step("Berechne a auf Zehntel genau. Rechne danach mit dem ungerundeten a weiter.", [...intro, slotMath("a=\\slot{0}", [N(aEx, mA, { round: 1, unit: "mg/(l·h)" })])], `Teile ${tN(m1)} mg/l durch $${tN(t1)}\\cdot\\mathrm{e}^{b\\cdot ${tN(t1)}}$.`, `a ≈ ${tN(rd(aEx, 1))}`,
      [W("Auflösen", "Nach a umstellen (c in mg/l, t in h).", `a=\\frac{${tx(m1)}\\,\\text{mg/l}}{${tx(t1)}\\,\\text{h}\\cdot\\mathrm{e}^{${tx(b * t1)}}}\\approx ${fmtD(aEx, 1)}\\,\\tfrac{\\text{mg}}{\\text{l}\\cdot\\text{h}}`)]), hintRetry: `Berechne zuerst ${t1}·e^(${tN(b * t1)}). Teile dann ${tN(m1)} durch dieses Ergebnis.` };
    const s3 = { ...step(`Berechne die Konzentration nach ${t3} h auf Hundertstel genau (mit dem ungerundeten a).`, [...intro, slotMath(`c\\left(${tx(t3)}\\right)=\\slot{0}`, [N(h3, [], { round: 2, roundSlack: 1, unit: "mg/l" })])], `Setze dein a und t = ${t3} h in c(t) ein und runde auf Hundertstel.`, `c(${t3}) ≈ ${tN(rd(h3, 2))} mg/l`,
      [W("Einsetzen", "Mit dem Wert für a (t in h, c in mg/l).", `c\\left(${tx(t3)}\\,\\text{h}\\right)\\approx ${fmtD(aEx, 1)}\\,\\tfrac{\\text{mg}}{\\text{l}\\cdot\\text{h}}\\cdot ${tx(t3)}\\,\\text{h}\\cdot\\mathrm{e}^{${tx(b * t3)}}\\approx ${fmtD(h3, 2)}\\,\\text{mg/l}`)]), hintRetry: `Setze t = ${t3} h und dein a ein. Berechne zuerst ${t3}·e^(${tN(b * t3)}).` };
    void a;
    return { steps: [s1, s2, s3], context: `ex1 b=${b} t=${t1}` };
  });
}

function expL23(rng: Rng, level: 2 | 3): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const p = expPlan(rng, level);
    const { ctx, t1, t2, m1, m2, q, X, bEst, aEst } = p;
    const c0 = ctx.c0, D = t2 - t1;
    // rundungsfolge: alternative Kette mit gerundeten Zwischenwerten
    const qR = rd(q, 2), XR = rd(qR * t2 / t1, 2), bR = rd(-Math.log(XR) / D, 2), aR = rd((m1 - c0) / (t1 * Math.exp(bR * t1)), 2);
    const within = (x: number, y: number, d: number) => Math.abs(rd(x, d) - rd(y, d)) <= 1.0001 * 10 ** -d;
    if (!within(q, qR, 2) || !within(X, XR, 2) || !within(bEst, bR, 2) || !within(aEst, aR, 2)) return null;
    if ([q, X, bEst, aEst].some((v, i) => nearHalfAt(v, 2, i === 0 ? 0.03 : 0.03))) return null;
    const tm_ = -1 / bEst, hmax = c0 + aEst * tm_ * Math.exp(-1);
    if (level === 3 && (nearHalfAt(tm_, 1, 0.05) || nearHalfAt(hmax, 2, 0.03))) return null;
    if (level === 3 && (!within(tm_, -1 / bR, 1) || !within(hmax, c0 + aR * (-1 / bR) * Math.exp(-1), 2))) return null;
    if (level === 3 && (Math.abs(tm_ - t1) < 0.4 || Math.abs(tm_ - t2) < 0.4 || Math.abs(hmax - m1) < 0.1 || Math.abs(hmax - m2) < 0.1)) return null;
    const c0s = tN(c0), yU = ctx.yU;
    const intro: Content[] = [{ t: "text", parts: [`${ctx.sub.replace("c₀", c0s)} Es gilt dieses Modell (t in h, ${ctx.fn} in ${yU}). Gemessen werden ${ctx.fn}(${t1}) = ${tN(m1)} ${yU} und ${ctx.fn}(${t2}) = ${tN(m2)} ${yU}.`] },
      { t: "math", tex: `${ctx.fn}(t)=${tx(c0)}+a\\,t\\,\\mathrm{e}^{bt}`, align: "left" }];
    const unitRow = (n: number, m: number) => `${ctx.fn}\\left(${tx(n)}\\,\\text{h}\\right)-${tx(c0)}\\,\\text{${yU}}=${tx(m)}\\,\\text{${yU}}-${tx(c0)}\\,\\text{${yU}}=${tx(cl(m - c0, 6))}\\,\\text{${yU}}`;
    const s1 = { ...step(`Bilde den Quotienten (${ctx.fn}(t₁) − Grundwert) : (${ctx.fn}(t₂) − Grundwert) auf Hundertstel genau. Dabei kürzt sich a.`, [...intro, slotMath("q=\\slot{0}", [N(q, [pm(rd((m1) / (m2), 2), "Der Grundwert muss in beiden Messwerten zuerst abgezogen werden.", "Du hast die Messwerte ohne Abzug des Grundwerts dividiert.", "Subtrahiere zuerst den Grundwert von beiden Messwerten.", 0, "Grundwert abziehen.")].filter((x) => Math.abs(x.value - q) > 0.015), { round: 2, roundSlack: 1 })])],
      `Ziehe von ${tN(m1)} und ${tN(m2)} den Grundwert ${tN(c0)} ab und teile die Gleichungen.`, `q ≈ ${tN(rd(q, 2))}`,
      [W("Quotient", "Beide Gleichungen nach Abzug des Grundwerts teilen.", aligned([unitRow(t1, m1), unitRow(t2, m2), `q&=\\frac{${tx(cl(m1 - c0, 6))}}{${tx(cl(m2 - c0, 6))}}\\approx ${fmtD(q, 4)}`]))]), hintRetry: `Ziehe zuerst den Grundwert ${tN(c0)} ab: ${tN(m1)} − ${tN(c0)} = ${tN(cl(m1 - c0, 6))} und ${tN(m2)} − ${tN(c0)} = ${tN(cl(m2 - c0, 6))}.` };
    const s2 = { ...step("Berechne den Wert von X = q · t₂ : t₁ auf Hundertstel genau. Er ist gleich dem Faktor, der beim Teilen der Gleichungen übrig bleibt. Rechne mit dem ungerundeten q weiter.", [...intro, slotMath("X=q\\cdot\\frac{" + t2 + "}{" + t1 + "}=\\mathrm{e}^{-" + D + "b}=\\slot{0}", [N(X, [pm(rd(q, 2), "Die Zeiten kürzen sich nicht: t₂/t₁ bleibt im Quotienten stehen.", "Du hast den Faktor t₂/t₁ vergessen.", "Beim Teilen der Gleichungen bleibt t₂/t₁ übrig.", 0, "t₂/t₁ beachten.")].filter((x) => Math.abs(x.value - X) > 0.03), { round: 2, roundSlack: 1 })])],
      `Beim Teilen der Gleichungen kürzt sich $a$. Welches Verhältnis steht vor $\\mathrm{e}^{−${tN(D)}b}$: ${tN(t1)}/${tN(t2)} oder ${tN(t2)}/${tN(t1)}?`, `${tN(rd(X, 2))}`,
      [W("Quotient der Faktoren", "a kürzt sich, es bleibt der Quotient der Zeit-Faktoren.", aligned([`q&=\\frac{a${t1 === 1 ? "" : `\\cdot ${tx(t1)}`}\\,\\mathrm{e}^{${tb(t1)}}}{a\\cdot ${tx(t2)}\\,\\mathrm{e}^{${tb(t2)}}}=\\frac{${tx(t1)}}{${tx(t2)}}\\,\\mathrm{e}^{-${D === 1 ? "" : D}b}\\;(t\\text{ in h})`, `\\mathrm{e}^{-${D}b}&=q\\cdot\\frac{${tx(t2)}}{${tx(t1)}}\\approx ${fmtD(X, 4)}`]))]), hintRetry: `Im Quotienten bleibt der Faktor t₂/t₁ stehen. Setze t₂ = ${tN(t2)} h und t₁ = ${tN(t1)} h ein.` };
    const s3 = { ...step("Berechne b auf Hundertstel genau (Einheit 1/h). Rechne mit dem ungerundeten Wert weiter.", [...intro, slotMath("b=\\slot{0}", [N(bEst, [pm(-bEst, "Prüfe das Vorzeichen: Mit ln erhältst du −Δt·b, also ist b negativ.", "Das Vorzeichen von b ging verloren.", "Aus $\\mathrm{e}^{-\\Delta t\\cdot b}=X$ folgt $-\\Delta t\\cdot b=\\ln(X)$.", 0, "Vorzeichen.")], { round: 2, roundSlack: 1, unit: "1/h" })])],
      `Wende ln(·) auf beide Seiten an: $\\mathrm{e}^{−${tN(D)}\\cdot b}$ wird zu $−${tN(D)}\\cdot b$.`, `b ≈ ${tN(rd(bEst, 2))} 1/h`,
      [W("Logarithmieren", "Auf beide Seiten ln anwenden (Δt = " + D + " h).", `-${D}\\,\\text{h}\\cdot b=\\ln(${fmtD(X, 4)})\\Rightarrow b=-\\frac{\\ln(${fmtD(X, 4)})}{${D}\\,\\text{h}}\\approx ${fmtD(bEst, 4)}\\,\\tfrac{1}{\\text{h}}`)]), hintRetry: `Der Logarithmus ergibt ln(X) = −${tN(D)}·b. Der Faktor −${tN(D)} muss noch weg.` };
    const s4 = { ...step(`Berechne a auf Hundertstel genau (Einheit ${yU}/h). Rechne mit dem ungerundeten b weiter.`, [...intro, slotMath("a=\\slot{0}", [N(aEst, [pm(m1 - c0, "Der Messwert abzüglich Grundwert ist nicht a: a wird mit $t\\cdot\\mathrm{e}^{bt}$ multipliziert.", "Du hast nicht durch $t\\cdot\\mathrm{e}^{bt}$ geteilt.", "Setze b ein und löse nach a auf.", 0, "Durch t·e^(bt) teilen.")], { round: 2, roundSlack: 1, unit: `${yU}/h` })])],
      `Setze b in die Gleichung mit ${tN(m1)} ${yU} bei t = ${tN(t1)} h ein.`, `a ≈ ${tN(rd(aEst, 2))}`,
      [W("Auflösen", "b einsetzen und nach a umstellen.", `a=\\frac{${tx(cl(m1 - c0, 6))}\\,\\text{${yU}}}{${tx(t1)}\\,\\text{h}\\cdot\\mathrm{e}^{${t1 === 1 ? fmtD(bEst, 4) : `${fmtD(bEst, 4)}\\cdot ${tx(t1)}`}}}\\approx ${fmtD(aEst, 4)}\\,\\tfrac{\\text{${yU}}}{\\text{h}}`)]), hintRetry: `Setze b und t = ${tN(t1)} h in a·t·e^(bt) = ${tN(cl(m1 - c0, 6))} ein. Teile danach durch ${tN(t1)}·e^(b·${tN(t1)}).` };
    if (level === 2) return { steps: [s1, s2, s3, s4], context: `ex2 ${p.key}` };
    const s5 = { ...step("Zu welchem Zeitpunkt ist der Wert am größten? Runde auf Zehntel (t in h). Rechne mit dem ungerundeten b weiter.", [...intro, slotMath("t_{\\max}=\\slot{0}", [N(tm_, [pm(1 / bEst, "Die Zeit muss positiv sein: Beachte das Vorzeichen von b.", "Du hast 1/b statt −1/b genommen.", "Das Maximum von $a\\,t\\,\\mathrm{e}^{bt}$ liegt bei $t=-\\frac{1}{b}$.", 0, "Vorzeichen.")], { round: 1, roundSlack: 1, unit: "h" })])],
      "Der größte Wert entsteht, wenn die Ableitung von $a\\,t\\,\\mathrm{e}^{bt}$ gleich 0 ist: Was folgt daraus für $t$?", `t ≈ ${tN(rd(tm_, 1))} h`, [W("Maximum", "f′ = 0 führt auf t = −1/b (Kapitel 2).", `t_{\\max}=-\\frac{1}{b}=-\\frac{1}{${fmtD(bEst, 4)}\\,\\tfrac{1}{\\text{h}}}\\approx ${fmtD(tm_, 1)}\\,\\text{h}`)]), hintRetry: `Für das Maximum muss die Ableitung 0 sein. Leite mit der Produktregel ab.` };
    const s6 = { ...step(`Wie groß ist der größte Wert in ${yU}? Runde auf Hundertstel. Rechne mit den ungerundeten Werten weiter.`, [...intro, slotMath(`${ctx.fn}_{\\max}=\\slot{0}`, [N(hmax, [pm(hmax - c0, `Das ist nur der Anteil $a\\,t\\,\\mathrm{e}^{bt}$; der Grundwert ${c0s} kommt dazu.`, "Du hast den Grundwert vergessen.", "Addiere den Grundwert.", 0, "Grundwert addieren.")].filter((x) => Math.abs(x.value - hmax) > 0.03), { round: 2, roundSlack: 1, unit: yU })])],
      `Setze die Zeit aus Schritt 5 in ${ctx.fn}(t) ein und addiere den Grundwert ${tN(c0)}.`, `${tN(rd(hmax, 2))} ${yU}`, [W("Maximalwert", "$t_{\\max}$ einsetzen (Grundwert nicht vergessen).", `${ctx.fn}_{\\max}=${tx(c0)}\\,\\text{${yU}}+a\\cdot t_{\\max}\\cdot\\mathrm{e}^{-1}\\approx ${fmtD(hmax, 4)}\\,\\text{${yU}}`)]), hintRetry: `Setze die Zeit aus Schritt 5 in e^(bt) ein: Dieser Faktor wird zu einer festen Zahl. Danach multiplizierst du mit a und addierst den Grundwert.` };
    return { steps: [s1, s2, s3, s4, s5, s6], context: `ex3 ${p.key}` };
  });
}
modfkt2Blocks.push(blk("modfkt-exp-gleichungen", byLevel((_l, r) => expL1(r), (_l, r) => expL23(r, 2), (_l, r) => expL23(r, 3))));
void U;
