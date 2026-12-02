// Jahrgang 12/13 · Kapitel 10 (Datei c): konfint-sachkontext-umfrage, konfint-laenge-umfang, konfint-fehlersuche (10.4).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (nur importieren), util-k12-k10c.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceOpts, retry, tableOf, text, wl, mt, type MOpt } from "./util-k12-k8";
import { step } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";
import { roundDec, safeRound } from "./util-k12-k9";
import { Z_TABLE, betaOfTable, confApprox, confWilson, progRel } from "./util-k12-k10";
import { choiceBal, choiceBalPick, mis } from "./util-k12-k10a";
import { G, R, fixRowStep, rowsContent, type RRow } from "./util-k12-fehlerab";
import { nfx as nf, KCTX, bT, conceptStep, ctxH, edge, edgeAll, grid, intT, kHr, kSample, pT, pX, r3, selTable, zT, zX, pick, sample, shuffle, type Draft } from "./util-k12-k10c";

const dT = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", ",");
const dX = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", "{,}");
const ZS = Z_TABLE.map((r) => r.z);
const sqrtT = (m: string, n: string): string => `\\sqrt{\\frac{${m}\\,(1-${m})}{${n}}}`;

// ===========================================================================
// konfint-sachkontext-umfrage

const NS1 = [100, 200, 250, 400, 500, 800];
function threeDec(h: number): boolean { return Math.abs(h * 1000 - Math.round(h * 1000)) < 1e-9; }
const eqMath = (h: number, n: number, z: number): Content => mt(`\\begin{aligned}p_{1}:&\\;p+${zX(z)}\\cdot ${sqrtT("p", String(n))}=${pX(h)}\\\\ p_{2}:&\\;p-${zX(z)}\\cdot ${sqrtT("p", String(n))}=${pX(h)}\\end{aligned}`);
const NAEH = (w: string): string => `Das ist die Näherungsformel h ± z · √(h(1 − h) : n). ${w}`;
function ivFields(lo: number, hi: number, apLo: number, apHi: number, extra = ""): Content {
  const m = (v: number, ans: number): Mistake[] => (r3(v) === r3(ans) ? [] : [mis(r3(v), NAEH("Hier sind die beiden Gleichungen zu lösen."), "Die Gleichungen haben p unter der Wurzel.", "Löse die Gleichungen mit dem Gerät." + extra)]);
  return text("von ", nf(lo, { round: 3, mistakes: m(apLo, lo) }), " bis ", nf(hi, { round: 3, mistakes: m(apHi, hi) }));
}
function smS1(rng: Rng): Draft {
  const g = retry(() => {
    const c = pick(rng, KCTX);
    const n = pick(rng, NS1);
    const x = Math.round(ctxH(rng, c) * n);
    const h = cl(x / n, 6);
    if (!threeDec(h)) return null;
    const w2 = confWilson(h, n, 2), a2 = confApprox(h, n, 2), w3 = confWilson(h, n, 3), a3 = confApprox(h, n, 3);
    if (!edgeAll([w2.lo, w2.hi, w3.lo, w3.hi], 3)) return null;
    if ([w2.lo - a2.lo, w2.hi - a2.hi, w3.lo - a3.lo, w3.hi - a3.hi].some((d) => Math.abs(d) < 0.002)) return null;
    if (w3.lo < 0.01 || w3.hi > 0.99) return null;
    return { c, n, x, h, w2, a2, w3, a3 };
  });
  const { c, n, x, h, w2, a2, w3, a3 } = g;
  const intro = text(`${kSample(c, n, x)} Man möchte auf den ${c.rate} schließen.`);
  const s1 = step("Berechne die relative Häufigkeit h der Stichprobe.", [text("h = ", nf(h, { mistakes: [mis(cl(x / n * 100, 6), "Das ist der Wert in Prozent. Gefragt ist der Anteil als Dezimalzahl.", "h ist die Trefferzahl geteilt durch den Stichprobenumfang.", "Gib den Anteil als Dezimalzahl an.")] }))],
    `${x} Treffer bei einem Umfang von ${n}: Welche Zahl teilst du durch welche?`, pT(h), [wl("Anteil", `Die Stichprobe hat den Umfang ${n}.`, `h=\\frac{${x}}{${n}}=${pX(h)}`)]);
  const s2 = { ...step("Bestimme das Konfidenzintervall zum Niveau 95,4 % (z = 2). Runde auf Tausendstel.", [eqMath(h, n, 2), ivFields(w2.lo, w2.hi, a2.lo, a2.hi)],
    `Bei h = ${pT(h)} und n = ${n}: Welche beiden Gleichungen ergeben die Grenzen bei z = 2?`, `${dT(w2.lo, 3)} bis ${dT(w2.hi, 3)}`,
    [wl("Grenzen", "Der Gleichungslöser liefert die Lösungen der beiden Gleichungen:", `\\bigl[p_{1}{;}\\,p_{2}\\bigr]\\approx \\bigl[${dX(w2.lo, 3)}{;}\\,${dX(w2.hi, 3)}\\bigr]`)]), hintRetry: `Der Radius bei p = h = ${pT(h)} ist etwa ${dT(2 * Math.sqrt((h * (1 - h)) / n), 3)}. Damit startest du den Gleichungslöser für beide Grenzen.` };
  const s3 = { ...step("Bestimme das Konfidenzintervall zum Niveau 99,7 % (z = 3). Runde auf Tausendstel.", [eqMath(h, n, 3), ivFields(w3.lo, w3.hi, a3.lo, a3.hi)],
    `Bei h = ${pT(h)}: Was ändert sich, wenn z statt 2 jetzt 3 ist?`, `${dT(w3.lo, 3)} bis ${dT(w3.hi, 3)}`,
    [wl("Grenzen", "Mit größerem z wird das Intervall länger:", `\\bigl[p_{1}{;}\\,p_{2}\\bigr]\\approx \\bigl[${dX(w3.lo, 3)}{;}\\,${dX(w3.hi, 3)}\\bigr]`)]), hintRetry: `Der Radius bei p = h = ${pT(h)} ist mit z = 3 etwa ${dT(3 * Math.sqrt((h * (1 - h)) / n), 3)}. Damit startest du den Gleichungslöser für beide Grenzen.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `sk 1 ${c.id} ${n} ${x}` };
}
const QC = ["led", "retoure", "keim", "zug", "helm"];
function smS2(rng: Rng): Draft {
  const g = retry(() => {
    const c = pick(rng, KCTX.filter((k) => QC.includes(k.id)));
    const n = pick(rng, [150, 200, 250, 300, 400, 500, 600, 800]);
    const x = Math.round(ctxH(rng, c) * n);
    const h = x / n;
    const w = confWilson(h, n, 2), a = confApprox(h, n, 2);
    if (!edgeAll([w.lo, w.hi], 3) || Math.abs(w.lo - a.lo) < 0.002 || Math.abs(w.hi - a.hi) < 0.002) return null;
    if (w.lo < 0.005 || w.hi > 0.99) return null;
    const inside = rng() < 0.5;
    const cand = Array.from({ length: 99 }, (_, i) => (i + 1) / 100).filter((v) => (inside ? v > w.lo + 0.003 && v < w.hi - 0.003 : (v < w.lo - 0.003 && v > 0.004) || (v > w.hi + 0.003 && v < 0.995)));
    if (!cand.length) return null;
    const claim = pick(rng, cand);
    const N = pick(rng, [2000, 5000, 10000, 20000, 50000]);
    if (!edge(w.lo * N, 0) || !edge(w.hi * N, 0)) return null;
    return { c, n, x, h, w, a, claim, inside, N };
  });
  const { c, n, x, w, a, claim, inside, N } = g;
  const intro = text(`${kSample(c, n, x)} Das Niveau beträgt 95,4 % (z = 2).`);
  const s1 = { ...step("Bestimme das Konfidenzintervall für den Anteil in der Gesamtheit. Runde auf Tausendstel.", [ivFields(w.lo, w.hi, a.lo, a.hi)],
    `Bei ${x} Treffern unter ${n}: Welche beiden Gleichungen mit p unter der Wurzel brauchst du?`, `${dT(w.lo, 3)} bis ${dT(w.hi, 3)}`,
    [wl("Grenzen", "Beide Gleichungen mit p unter der Wurzel werden gelöst:", `\\bigl[p_{1}{;}\\,p_{2}\\bigr]\\approx \\bigl[${dX(w.lo, 3)}{;}\\,${dX(w.hi, 3)}\\bigr]`)]), hintRetry: `Der Radius bei p = h = ${pT(x / n)} ist etwa ${dT(2 * Math.sqrt((x / n) * (1 - x / n) / n), 3)}. Damit startest du den Gleichungslöser für beide Grenzen.` };
  const opts = ["ja", "nein"];
  const s2 = { ...step(`Ist ein Anteil von ${Math.round(claim * 100)} % für den ${c.rate} mit der Stichprobe plausibel?`, [choiceOpts(rng, opts.map((o): MOpt => ({ text: o === "ja" ? "Ja, er ist plausibel." : "Nein, er ist nicht plausibel.", ok: (o === "ja") === inside, msg: "Vergleiche den Wert mit den Grenzen deines Konfidenzintervalls: Plausibel sind genau die Werte im Intervall." })), false, true)],
    `Liegt ${Math.round(claim * 100)} % zwischen deinen beiden Grenzen?`, inside ? "ja" : "nein",
    [wl("Vergleichen", `${pT(claim)} ${inside ? "liegt im" : "liegt nicht im"} Intervall.`, `${pX(claim)}${inside ? "\\in" : "\\notin"}\\bigl[${dX(w.lo, 3)}{;}\\,${dX(w.hi, 3)}\\bigr]`)]), hintRetry: `Dein Intervall reicht von ${dT(w.lo, 3)} bis ${dT(w.hi, 3)}. Vergleiche ${Math.round(claim * 100)} % damit.` };
  const loN = Math.round(w.lo * N), hiN = Math.round(w.hi * N);
  const tolN = cl(0.0006 * N + 0.5, 2);
  const s3 = { ...step(`${kHr(c, N)} Gib eine untere und eine obere Zahl an (ganze ${c.unit}; Rechnen mit den gerundeten Grenzen aus Schritt 1 ist erlaubt).`, [text("zwischen ", nf(loN, { tolerance: tolN, mistakes: [mis(Math.round(a.lo * N), "Das wurde mit der Näherungsformel gerechnet. Nimm die Grenzen des Konfidenzintervalls aus den Gleichungen.", "Die Gleichungen haben p unter der Wurzel.", "Multipliziere die Grenze der Gleichungen mit der Anzahl.")].filter((m) => Math.abs(m.value - loN) > tolN) }), " und ", nf(hiN, { tolerance: tolN, mistakes: [mis(Math.round(a.hi * N), "Das wurde mit der Näherungsformel gerechnet. Nimm die Grenzen des Konfidenzintervalls aus den Gleichungen.", "Die Gleichungen haben p unter der Wurzel.", "Multipliziere die Grenze der Gleichungen mit der Anzahl.")].filter((m) => Math.abs(m.value - hiN) > tolN) }), ` ${c.unit}`)],
    `Bei ${intT(N)} ${c.unit}: Welche beiden Grenzen multiplizierst du mit dieser Zahl?`, `${intT(loN)} bis ${intT(hiN)}`,
    [wl("Hochrechnen", "Untere und obere Grenze werden mit der Gesamtzahl multipliziert:", `\\begin{aligned}${dX(w.lo, 3)}\\cdot ${String(N).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,")}&\\approx ${String(loN).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,")}\\,\\text{${c.unit}}\\\\ ${dX(w.hi, 3)}\\cdot ${String(N).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,")}&\\approx ${String(hiN).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,")}\\,\\text{${c.unit}}\\end{aligned}`)]), hintRetry: `Die untere Grenze ist ${dT(w.lo, 3)}, die obere ${dT(w.hi, 3)}. Multipliziere beide mit ${intT(N)}.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `sk 2 ${c.id} ${n} ${x} ${claim} ${N}` };
}
const MAJ = ["buerger", "fahrgast", "stream", "bio", "helm"];
function smS3(rng: Rng): Draft {
  const g = retry(() => {
    const c = pick(rng, KCTX.filter((k) => MAJ.includes(k.id)));
    const n = pick(rng, [500, 800, 1000, 1200, 1500, 2000]);
    const x = Math.round((0.48 + Math.floor(rng() * 12) / 100) * n);
    const h = x / n;
    const z = pick(rng, [1.96, 2.58]);
    const w = confWilson(h, n, z), a = confApprox(h, n, z);
    if (!edgeAll([w.lo, w.hi], 3)) return null;
    if (Math.abs(w.lo - 0.5) < 0.004 || Math.abs(w.hi - 0.5) < 0.004) return null;
    if (w.hi < 0.5) return null;
    const maj = w.lo > 0.5;
    return { c, n, x, h, z, w, a, maj };
  });
  const { c, n, x, z, w, a, maj } = g;
  const intro = text(`${kSample(c, n, x)} Das Niveau beträgt ${bT(betaOfTable(z))} (z = ${zT(z)}). Es soll geprüft werden, ob mehr als die Hälfte der ${c.rate.includes("unter allen") ? c.rate.split("unter allen ")[1] : "Gesamtheit"} zu dieser Gruppe gehört.`);
  const s1 = { ...step("Bestimme das Konfidenzintervall. Runde auf Tausendstel.", [ivFields(w.lo, w.hi, a.lo, a.hi)],
    `Bei ${n} Befragten und ${x} Treffern: Welche beiden Gleichungen ergeben die Grenzen?`, `${dT(w.lo, 3)} bis ${dT(w.hi, 3)}`,
    [wl("Grenzen", "Der Gleichungslöser liefert:", `\\bigl[p_{1}{;}\\,p_{2}\\bigr]\\approx \\bigl[${dX(w.lo, 3)}{;}\\,${dX(w.hi, 3)}\\bigr]`)]), hintRetry: `Der Radius bei p = h = ${pT(x / n)} ist etwa ${dT(z * Math.sqrt((x / n) * (1 - x / n) / n), 3)}. Damit startest du den Gleichungslöser für beide Grenzen.` };
  const okT = maj ? ["Ja, denn alle Werte des Konfidenzintervalls liegen über 50 %.", "Ja, denn die untere Grenze ist größer als 50 %."] : ["Nein, denn 50 % ist mit der Stichprobe verträglich.", "Nein, denn der Wert 50 % liegt im Konfidenzintervall."];
  const badT: MOpt[] = [
    { text: "Ja, denn die relative Häufigkeit h der Stichprobe ist größer als 50 %.", ok: false, msg: "h ist nur ein Schätzwert. Entscheidend ist, ob das ganze Intervall über 50 % liegt." },
    { text: "Nein, denn die Stichprobe ist zu klein für eine Aussage.", ok: false, msg: "Das Konfidenzintervall berücksichtigt den Stichprobenumfang schon: Prüfe, wo 50 % im Intervall liegt." },
    { text: maj ? "Nein, denn 50 % liegt im Konfidenzintervall." : "Ja, denn die obere Grenze ist größer als 50 %.", ok: false, msg: maj ? "Prüfe die untere Grenze: Liegt sie über oder unter 0,5?" : "Entscheidend ist die untere Grenze: Liegt sie über 50 %?" },
  ];
  const c2 = choiceBalPick(rng, okT.map((t): MOpt => ({ text: t, ok: true })), badT, 3);
  const s2 = { ...step("Folgt aus dem Intervall, dass mehr als die Hälfte zu dieser Gruppe gehört?", [c2.content], `Bei n = ${n}: Liegt 0,5 in deinem Intervall oder darunter?`, c2.ok.text,
    [wl("Mehrheit?", maj ? "Die untere Grenze liegt über 0,5: Alle verträglichen Werte liegen über der Hälfte." : "0,5 liegt im Intervall: Ein Anteil von höchstens 50 % ist mit der Stichprobe verträglich.", `${dX(w.lo, 3)}${maj ? ">" : "\\le"}0{,}5${maj ? "" : `\\le ${dX(w.hi, 3)}`}`)]), hintRetry: `Die untere Grenze ist ${dT(w.lo, 3)}. Vergleiche sie mit 0,5.` };
  const pc = (v: number): number => Math.round(v * 100);
  const cands: { t: string; ok: boolean; msg: string }[] = [];
  cands.push({ t: "Ein Anteil von 50 % ist mit der Stichprobe verträglich.", ok: w.lo <= 0.5 && 0.5 <= w.hi, msg: "Prüfe, ob 0,5 zwischen den Grenzen liegt." });
  const insideV = Array.from({ length: 99 }, (_, i) => i + 1).filter((v) => v !== 50 && v / 100 > w.lo + 0.002 && v / 100 < w.hi - 0.002);
  const mid = insideV.length ? insideV[Math.floor(insideV.length / 2)] : pc((w.lo + w.hi) / 2) + 1;
  cands.push({ t: `Ein Anteil von ${mid} % ist mit der Stichprobe verträglich.`, ok: true, msg: "Dieser Wert liegt zwischen den Grenzen: Er ist verträglich." });
  const out = pc(w.hi) + 3;
  cands.push({ t: `Ein Anteil von ${out} % ist mit der Stichprobe nicht verträglich.`, ok: true, msg: "Dieser Wert liegt über der oberen Grenze: Er ist nicht verträglich." });
  cands.push({ t: "Der Anteil in der Gesamtheit liegt sicher im Intervall.", ok: false, msg: "Sicher ist das nicht: Das Intervall überdeckt den wahren Anteil nur mit der Sicherheitswahrscheinlichkeit." });
  cands.push({ t: "Eine zweite Stichprobe gleicher Größe liefert dasselbe Intervall.", ok: false, msg: "Die Grenzen hängen von der Stichprobe ab und ändern sich mit ihr." });
  cands.push({ t: "Mit einer größeren Stichprobe würde das Intervall kürzer.", ok: true, msg: "Je größer n, desto kürzer das Konfidenzintervall." });
  cands.push({ t: `Die Mehrheit (mehr als 50 %) ist durch die Stichprobe gesichert.`, ok: maj, msg: maj ? "Die untere Grenze liegt über 0,5: Eine Mehrheit folgt." : "Die untere Grenze liegt nicht über 0,5: Eine Mehrheit folgt nicht." });
  const pickSet = retry(() => { const l = sample(rng, cands, 4); const k = l.filter((v) => v.ok).length; return k >= 1 && k <= 3 ? l : null; });
  const s3 = step("Welche Aussagen folgen aus dem Konfidenzintervall? Wähle alle aus.", [{ t: "choice", options: pickSet.map((v) => v.t), answer: pickSet.flatMap((v, i) => (v.ok ? [i] : [])), multiple: true, mistakes: pickSet.map((v, i) => ({ option: i, message: v.msg })) }],
    `Bei n = ${n}: Welche Aussagen passen zu den Grenzen aus Schritt 1?`, `${pickSet.filter((v) => v.ok).length} richtig`,
    [wl("Prüfen", "Jede Aussage wird mit dem Intervall verglichen.", undefined, pickSet.map((v) => `${v.t}: ${v.ok ? "richtig" : "falsch"}`))]);
  return { intro: [intro], steps: [s1, s2, s3], context: `sk 3 ${c.id} ${n} ${x} ${z}` };
}
export const sachkontextBlock: BlockDef = blk("konfint-sachkontext-umfrage", (level, rng) => (level === 1 ? smS1(rng) : level === 2 ? smS2(rng) : smS3(rng)));

// ===========================================================================
// konfint-laenge-umfang

const lenH = (h: number, n: number, z: number): number => 2 * z * Math.sqrt((h * (1 - h)) / n);
function lenRows(head: [string, string], rows: { label: string; gap: ReturnType<typeof nf> }[]): Content {
  return tableOf([[head[0]], [head[1]]], rows.map((r) => [[r.label], [r.gap]]));
}
const WORD: Record<number, string> = { 4: "auf die Hälfte", 9: "auf ein Drittel", 16: "auf ein Viertel", 25: "auf ein Fünftel", 100: "auf ein Zehntel" };
const MULT: Record<number, string> = { 4: "vervierfacht", 9: "verneunfacht", 16: "versechzehnfacht", 25: "verfünfundzwanzigfacht", 100: "verhundertfacht" };
function lenWorked(h: number, z: number, ns: number[]): ReturnType<typeof wl>[] {
  return [wl("Länge", "Die Länge des Konfidenzintervalls nach der Näherungsformel ist L = 2 · r mit r = z · √(h(1 − h) : n).", `L=2\\cdot ${zX(z)}\\cdot\\sqrt{\\frac{${pX(h)}\\cdot ${pX(cl(1 - h, 6))}}{n}}`,
    ns.map((n) => `n = ${intT(n)}: L = ${dT(lenH(h, n, z), 4).replace(/0+$/, "").replace(/,$/, "")}`))];
}
function lgS1(rng: Rng): Draft {
  const seq = pick(rng, [[25, 100, 400], [100, 400, 1600], [400, 1600, 6400]]);
  const z = pick(rng, [1, 2, 3]);
  const c = pick(rng, KCTX.filter((k) => k.h[1] - k.h[0] >= 0.4));
  const Ls = seq.map((n) => cl(lenH(0.5, n, z), 6));
  const intro = text(`Bei einer Umfrage ist die relative Häufigkeit h = 0,5 (${c.rate}). Das Niveau ist ${bT(betaOfTable(z))} (z = ${zT(z)}). Die Länge des Konfidenzintervalls nach der Näherungsformel ist L = 2 · z · √(h(1 − h) : n).`);
  const s1 = { ...step("Berechne die Länge L für jeden Stichprobenumfang n.", [lenRows(["n", "Länge L"], seq.map((n, i) => ({ label: String(n), gap: nf(Ls[i], { mistakes: [mis(cl(Ls[i] / 2, 6), "Das ist der Radius r. Die Länge ist 2 · r.", "Die Länge reicht von h − r bis h + r.", "Verdopple den Radius.")] }) })))],
    `Setze h = 0,5 in h(1 − h) ein. Was steht dann unter der Wurzel bei n = ${seq[0]}?`, Ls.map((l) => dT(l, 4)).join(" | "), lenWorked(0.5, z, seq)), hintRetry: `Bei h = 0,5 ist h · (1 − h) = 0,25. Bei n = ${seq[0]} steht unter der Wurzel 0,25 : ${seq[0]} = ${pT(cl(0.25 / seq[0], 6))}.` };
  const [i, j] = pick(rng, [[0, 1], [1, 2], [0, 2]] as [number, number][]);
  const k = seq[j] / seq[i];
  const opts = Object.keys(WORD).map(Number).filter((v) => v <= 100 && [4, 9, 16, 25].includes(v)).map((v) => WORD[v]);
  void opts;
  const wordsAll = [WORD[4], WORD[9], WORD[16], WORD[25], "bleibt gleich"];
  const c2 = choiceBalPick(rng, { text: WORD[k], ok: true }, wordsAll.filter((w) => w !== WORD[k]).map((t): MOpt => ({ text: t, ok: false, msg: t === "bleibt gleich" ? "Die Längen in deiner Tabelle sind verschieden." : "Vergleiche die beiden Längen in deiner Tabelle." })), 3);
  const s2 = step(`Der Umfang wird von n = ${seq[i]} auf n = ${seq[j]} ${MULT[k]}. Wie ändert sich die Länge L?`, [c2.content], `Vergleiche die Längen zu n = ${seq[i]} und n = ${seq[j]}. Welche ist kleiner?`, WORD[k],
    [wl("Vergleich", `L fällt von ${dT(Ls[i], 4).replace(/0+$/, "")} auf ${dT(Ls[j], 4).replace(/0+$/, "")}: ${WORD[k]}.`, `\\frac{L(${seq[j]})}{L(${seq[i]})}=\\frac{${pX(Ls[j])}}{${pX(Ls[i])}}=\\frac{1}{${Math.round(Math.sqrt(k))}}`)]);
  return { intro: [intro], steps: [s1, s2], context: `lg 1 ${seq.join("-")} ${z}` };
}
function lgS2(rng: Rng): Draft {
  const g = retry(() => {
    const k = pick(rng, [4, 9, 10]);
    const n0 = k === 4 ? pick(rng, [25, 50, 75, 100]) : k === 9 ? pick(rng, [20, 25, 30, 40]) : pick(rng, [20, 30, 40, 50]);
    const seq = [n0, n0 * k, n0 * k * k].slice(0, k === 4 ? 3 : 3);
    const h = pick(rng, [0.2, 0.25, 0.3, 0.4]);
    const z = pick(rng, ZS);
    const Ls = seq.map((n) => lenH(h, n, z));
    if (!Ls.every((l) => edge(l, 3))) return null;
    const f = Math.sqrt(k);
    if (!safeRound(f, 2, [Ls[0] / roundDec(Ls[1], 3), roundDec(Ls[0], 3) / roundDec(Ls[1], 3)])) return null;
    if (Math.abs(z - f) < 1e-9) return null;
    return { k, seq, h, z, Ls };
  });
  const { k, seq, h, z, Ls } = g;
  const c = pick(rng, KCTX);
  const f = Math.sqrt(k);
  const intro = text(`Für den ${c.rate} wird mit h = ${pT(h)} und dem Niveau ${bT(betaOfTable(z))} (z = ${zT(z)}) die Länge des Konfidenzintervalls nach der Näherungsformel L = 2 · z · √(h(1 − h) : n) verglichen.`);
  const s1 = { ...step("Berechne die Länge L für jeden Stichprobenumfang n. Runde auf Tausendstel.", [lenRows(["n", "Länge L"], seq.map((n, i) => ({ label: intT(n), gap: nf(Ls[i], { round: 3, roundLabel: "gerundet" }) })))],
    `Setze h = ${pT(h)} in h(1 − h) ein. Was steht unter der Wurzel bei n = ${intT(seq[0])}?`, Ls.map((l) => dT(l, 3)).join(" | "), lenWorked(h, z, seq)), hintRetry: `Bei h = ${pT(h)} ist h · (1 − h) = ${pT(cl(h * (1 - h), 6))}. Bei n = ${intT(seq[0])} steht unter der Wurzel ${pT(cl((h * (1 - h)) / seq[0], 6))}.` };
  const s2 = { ...step(`Um welchen Faktor ist L für n = ${intT(seq[0])} größer als für n = ${intT(seq[1])}? Runde auf Hundertstel.`, [text("Faktor = ", nf(f, { round: 2 }))],
    `Wie ändert sich L, wenn n von ${intT(seq[0])} auf ${intT(seq[1])} wächst?`, dT(f, 2),
    [wl("Faktor", `Der Umfang wird ${k}-mal so groß, die Länge sinkt um den Faktor √${k}.`, `\\frac{L(${seq[0]})}{L(${seq[1]})}=\\sqrt{\\frac{${seq[1]}}{${seq[0]}}}=\\sqrt{${k}}\\approx ${dX(f, 2)}`)]), hintRetry: `Die Länge zu n = ${intT(seq[0])} ist ${dT(Ls[0], 3)}, zu n = ${intT(seq[1])} ist ${dT(Ls[1], 3)}. Bilde den Quotienten der beiden Werte.` };
  const kk = pick(rng, [4, 9, 16, 25, 100].filter((v) => v !== k));
  const words = [...[4, 9, 16, 25, 100].map((v) => WORD[v]), "bleibt gleich"];
  const c3 = choiceBalPick(rng, { text: WORD[kk], ok: true }, words.filter((w) => w !== WORD[kk]).map((t): MOpt => ({ text: t, ok: false, msg: t === "bleibt gleich" ? "Die Länge hängt über √n von n ab; sie ändert sich." : "Die Länge sinkt mit dem Faktor √k, wenn der Umfang das k-Fache wird." })), 3);
  const s3 = step(`Der Umfang wird ${MULT[kk]}. Wie ändert sich die Länge L?`, [c3.content], `Bei n = ${seq[0]}: Wie hängt L von n ab, proportional, zu √n oder zu 1 : √n?`, WORD[kk],
    [wl("Gesetz", `L ist proportional zu 1 : √n. Bei ${kk}-fachem Umfang sinkt L auf ${WORD[kk].replace("auf ", "")}.`, `L\\sim\\frac{1}{\\sqrt{n}}\\;\\Rightarrow\\;\\frac{L_{\\text{neu}}}{L_{\\text{alt}}}=\\frac{1}{\\sqrt{${kk}}}=\\frac{1}{${Math.round(Math.sqrt(kk))}}`)]);
  return { intro: [intro], steps: [s1, s2, s3], context: `lg 2 ${c.id} ${seq.join("-")} ${h} ${z}` };
}
const LS3: { t: string; ok: boolean; msg: string }[] = [
  { t: "Bei zehnfachem Umfang wird die Länge etwa auf ein Drittel kleiner.", ok: true, msg: "Die Länge sinkt mit dem Faktor √10 ≈ 3,2." },
  { t: "Bei vierfachem Umfang wird die Länge halbiert.", ok: true, msg: "Die Länge sinkt mit dem Faktor √4 = 2." },
  { t: "Bei gleichem n und gleichem Niveau ist das Intervall bei h = 0,5 am längsten.", ok: true, msg: "Der Wert h(1 − h) ist bei h = 0,5 am größten." },
  { t: "Ein höheres Niveau liefert bei gleicher Stichprobe ein längeres Intervall.", ok: true, msg: "Mit größerem Niveau wächst z und damit der Radius." },
  { t: "Die Länge hängt nur von h, aber nicht von n ab.", ok: false, msg: "Die Länge hängt über √n von n ab." },
  { t: "Bei doppeltem Umfang wird die Länge halbiert.", ok: false, msg: "Bei doppeltem Umfang sinkt die Länge nur um den Faktor √2." },
  { t: "Doppeltes Niveau bedeutet doppelte Länge.", ok: false, msg: "Das Niveau geht über z in die Länge ein, nicht proportional." },
  { t: "Je kleiner h ist, desto länger ist das Intervall bei gleichem n.", ok: false, msg: "Bei h nahe 0 ist h(1 − h) klein: Das Intervall wird kürzer." },
  { t: "Das Intervall ist bei h = 0,1 länger als bei h = 0,5.", ok: false, msg: "Der Wert h(1 − h) ist bei h = 0,5 größer als bei h = 0,1." },
];
function lgS3(rng: Rng): Draft {
  const g = retry(() => {
    const trip = pick(rng, [[0.5, 0.3, 0.1], [0.5, 0.2, 0.05], [0.4, 0.2, 0.1], [0.3, 0.15, 0.05], [0.5, 0.25, 0.1]]);
    const n = pick(rng, [50, 80, 100, 120, 150, 200]);
    const z = pick(rng, ZS.filter((v) => v > 1));
    const Ls = trip.map((h) => lenH(h, n, z));
    if (!Ls.every((l) => edge(l, 3))) return null;
    return { trip: shuffle(rng, trip), n, z };
  });
  const { trip, n, z } = g;
  const Ls = trip.map((h) => lenH(h, n, z));
  const intro = text(`Bei einer Stichprobe vom Umfang n = ${n} und dem Niveau ${bT(betaOfTable(z))} (z = ${zT(z)}) wird die Länge des Konfidenzintervalls nach der Näherungsformel L = 2 · z · √(h(1 − h) : n) für verschiedene h verglichen.`);
  const s1 = { ...step("Berechne die Länge L für jedes h. Runde auf Tausendstel.", [lenRows(["h", "Länge L"], trip.map((h, i) => ({ label: pT(h), gap: nf(Ls[i], { round: 3, roundLabel: "gerundet" }) })))],
    `Mit n = ${n} und z = ${zT(z)}: Wie groß ist L bei h = ${pT(trip[0])}?`, Ls.map((l) => dT(l, 3)).join(" | "),
    [wl("Längen", `Mit n = ${n} und z = ${zT(z)}:`, `L=2\\cdot ${zX(z)}\\cdot\\sqrt{\\frac{h\\,(1-h)}{${n}}}`, trip.map((h, i) => `h = ${pT(h)}: L ≈ ${dT(Ls[i], 3)}`))]), hintRetry: `Bei h = ${pT(trip[0])} ist h · (1 − h) = ${pT(cl(trip[0] * (1 - trip[0]), 6))}. Setze diesen Wert in die Formel für L ein.` };
  const big = trip[Ls.indexOf(Math.max(...Ls))];
  const c2 = choiceBalPick(rng, { text: `h = ${dT(big, 2)}`, ok: true }, trip.filter((h) => h !== big).map((h): MOpt => ({ text: `h = ${dT(h, 2)}`, ok: false, msg: "Vergleiche die Längen in deiner Tabelle." })).concat([{ text: "bei allen drei h ist L gleich", ok: false, msg: "Die Längen in deiner Tabelle sind verschieden." }]), 3);
  const s2 = step("Bei welchem h ist die Länge am größten?", [c2.content], `Bei welchem der h-Werte ${trip.map((h) => pT(h)).join(", ")} ist L am größten?`, `h = ${pT(big)}`,
    [wl("Vergleich", "Der Wert h(1 − h) ist am größten, wenn h am nächsten an 0,5 liegt.", `h\\,(1-h)\\le\\frac{1}{4}`)]);
  const nk = pick(rng, [1, 2, 3]);
  const sel = [...sample(rng, LS3.filter((v) => v.ok), nk), ...sample(rng, LS3.filter((v) => !v.ok), 4 - nk)];
  const order = shuffle(rng, sel);
  const s3 = step("Welche Aussagen sind richtig? Wähle alle aus.", [{ t: "choice", options: order.map((v) => v.t), answer: order.flatMap((v, i) => (v.ok ? [i] : [])), multiple: true, mistakes: order.map((v, i) => ({ option: i, message: v.msg })) }],
    `Bei n = ${n} und z = ${zT(z)}: Welche Aussagen folgen aus L = 2 · z · √(h(1 − h) : n)?`, `${nk} richtig`,
    [wl("Prüfen", "Jede Aussage wird an der Formel für L geprüft.", undefined, order.map((v) => `${v.t}: ${v.ok ? "richtig" : "falsch"}`))]);
  return { intro: [intro], steps: [s1, s2, s3], context: `lg 3 ${trip.join("-")} ${n} ${z}` };
}
export const laengeBlock: BlockDef = blk("konfint-laenge-umfang", (level, rng) => (level === 1 ? lgS1(rng) : level === 2 ? lgS2(rng) : lgS3(rng)));

// ===========================================================================
// konfint-fehlersuche

type CK = "z" | "sigma" | "r" | "iv";
const WRONG_Z: Record<number, number> = { 1: 1.64, 2: 1.96, 3: 2.58, 1.64: 1.96, 1.96: 2, 2.58: 3 };
const r4 = (v: number): number => roundDec(v, 4);
interface Chain { rows: RRow[]; r: number; lo: number; hi: number; z: number; sigma: number }
/** vier Zeilen einer Rechnung mit höchstens einem Fehler in Zeile `err` (0 = z, 1 = σ, 2 = r, 3 = Intervall); m = p (Prognose) bzw. h (Näherung) */
function chain(sym: "p" | "h", m: number, n: number, z0: number, err: CK | null): Chain {
  const z = err === "z" ? WRONG_Z[z0] : z0;
  const exact = Math.sqrt((m * (1 - m)) / n);
  const sg = r4(err === "sigma" ? (m * (1 - m)) / n : exact);
  const r = r4(err === "r" ? sg / z : z * sg);
  const lo = r4(m - r), hi = err === "iv" ? r4(m + 2 * r) : r4(m + r);
  const a = pX(m), b = pX(cl(1 - m, 6)), N = String(n);
  const sgT = `${pX(sg)}`, zT_ = `${zX(z)}`;
  const rows: RRow[] = [
    R([`z`], [G(z)]),
    R(["\\sigma_{h}"], [err === "sigma" ? `\\frac{${a}\\cdot ${b}}{${N}}\\approx ` : `\\sqrt{\\frac{${a}\\cdot ${b}}{${N}}}\\approx `, G(sg, { round: 4 })]),
    R(["r"], [err === "r" ? `\\frac{\\sigma_{h}}{z}=\\frac{${sgT}}{${zT_}}\\approx ` : `z\\cdot\\sigma_{h}=${zT_}\\cdot ${sgT}\\approx `, G(r, { round: 4 })]),
    R(["I"], [`\\bigl[${sym}-r{;}\\,${sym}${err === "iv" ? "+2r" : "+r"}\\bigr]=\\bigl[`, G(lo, { round: 4 }), `{;}\\,`, G(hi, { round: 4 }), `\\bigr]`]),
  ];
  return { rows, r, lo, hi, z, sigma: sg };
}
const chainMath = (c: Chain): Content => rowsContent(c.rows);
const CK_LIST: CK[] = ["z", "sigma", "r", "iv"];
const lineOk = (k: CK, sym: string): string => ({
  z: "Zeile 1 ist richtig: Der Faktor z passt zum Niveau.",
  sigma: `Zeile 2 ist richtig: σ_h wurde richtig aus der Wurzel berechnet.`,
  r: "Zeile 3 ist richtig: Der Radius ist z mal σ_h.",
  iv: `Zeile 4 ist richtig: Das Intervall reicht von ${sym} − r bis ${sym} + r.`,
})[k];
const LINE_NAME: Record<CK, string> = { z: "z", sigma: "σ_h", r: "r", iv: "das Intervall" };
const ERR_WHY: Record<CK, string> = { z: "Zum angegebenen Niveau gehört ein anderer z-Wert.", sigma: "Die Wurzel fehlt: σ_h ist die Wurzel aus p(1 − p) : n.", r: "Der Radius ist z mal σ_h, nicht σ_h geteilt durch z.", iv: "Das Intervall reicht von p − r bis p + r, es ist symmetrisch." };
function lineChoice(rng: Rng, err: CK, sym: string): Content {
  void rng;
  const errIdx = CK_LIST.indexOf(err);
  return { t: "choice", options: ["Zeile 1", "Zeile 2", "Zeile 3", "Zeile 4"], answer: [errIdx], mistakes: CK_LIST.map((k, i) => ({ option: i, message: lineOk(k, sym) })).filter((m) => m.option !== errIdx) };
}
function fsS1(rng: Rng): Draft {
  const err = pick(rng, CK_LIST);
  const p = pick(rng, [0.5, 0.2, 0.8, 0.1, 0.9]);
  const n = pick(rng, [100, 400, 1600]);
  const z0 = pick(rng, err === "r" ? [2, 3] : [1, 2, 3]);
  const c = chain("p", p, n, z0, err), ok = chain("p", p, n, z0, null);
  const intro = text(`Lea berechnet das Prognoseintervall für p = ${pT(p)} und n = ${n} zum Niveau ${bT(betaOfTable(z0))}. Ihre Rechnung enthält genau einen Fehler.`);
  const s1 = step("In welcher Zeile steckt der Fehler?", [chainMath(c), lineChoice(rng, err, "p")], `Rechne mit p = ${pT(p)} und n = ${n} Zeile für Zeile nach. Wo weicht das Ergebnis ab?`, `Zeile ${CK_LIST.indexOf(err) + 1}`,
    [wl("Fehler finden", `Der Fehler steckt in Zeile ${CK_LIST.indexOf(err) + 1} (${LINE_NAME[err]}). ${ERR_WHY[err]}`, undefined, [])]);
  const fixHint = err === "z" ? `Vergleiche z = ${zT(c.z)} in Zeile 1 mit der Tabelle für ${bT(betaOfTable(z0))}.`
    : err === "sigma" ? `Setze p = ${pT(p)} und n = ${n} in σ_h = √(p(1 − p) : n) ein.`
      : err === "r" ? `Rechne in Zeile 3 mit z = ${zT(c.z)} und σ_h aus Zeile 2: r = z · σ_h.`
        : `Prüfe in Zeile 4 bei p = ${pT(p)}, ob beide Grenzen den Abstand r von p haben.`;
  const fixRetry = err === "z" ? `Übernimm den Tabellenwert zu ${bT(betaOfTable(z0))} in Zeile 1 und rechne das Intervall neu.`
    : err === "sigma" ? `Rechne zuerst ${pT(p)} · ${pT(cl(1 - p, 6))} = ${pT(cl(p * (1 - p), 6))}. Teile das durch n = ${n} und ziehe dann die Wurzel.`
      : err === "r" ? `In Zeile 2 steht σ_h = ${dT(c.sigma, 4)}, in Zeile 1 z = ${zT(c.z)}. Bilde daraus den Radius.`
        : `Der Radius in Zeile 3 ist ${dT(c.r, 4)}. Ziehe ihn von p = ${pT(p)} ab und addiere ihn.`;
  const s2 = { ...fixRowStep({ ok: ok.rows, lea: c.rows, errRow: CK_LIST.indexOf(err), why: ERR_WHY[err], hint: fixHint }), hintRetry: fixRetry };
  return { intro: [intro], steps: [s1, s2], context: `fs 1 ${err} ${p} ${n} ${z0}` };
}
type FK = "hUnder" | "nNoSqrt" | "noZ" | "centerH";
const FK_NAME: Record<FK, string> = { hUnder: "h unter der Wurzel", nNoSqrt: "n statt √n", noZ: "z vergessen", centerH: "Mittelpunkt h" };
function twoCalc(p: number, h: number, n: number, z: number, e: FK | null): { tex: string; r: number; lo: number; hi: number } {
  const m = e === "hUnder" ? h : p;
  let sg = Math.sqrt((m * (1 - m)) / n);
  if (e === "nNoSqrt") sg = Math.sqrt(p * (1 - p)) / n;
  const r = e === "noZ" ? sg : z * sg;
  const c = e === "centerH" ? h : p;
  const sq = e === "hUnder" ? `\\sqrt{\\frac{${pX(h)}\\cdot ${pX(cl(1 - h, 6))}}{${n}}}` : e === "nNoSqrt" ? `\\frac{\\sqrt{${pX(p)}\\cdot ${pX(cl(1 - p, 6))}}}{${n}}` : `\\sqrt{\\frac{${pX(p)}\\cdot ${pX(cl(1 - p, 6))}}{${n}}}`;
  const rowR = e === "noZ" ? `r&=\\sigma_{h}=${sq}\\approx ${pX(r4(r))}` : `r&=${zX(z)}\\cdot ${sq}\\approx ${pX(r4(r))}`;
  const tex = `\\begin{aligned}${rowR}\\\\ I&=\\bigl[${pX(c)}-${pX(r4(r))}{;}\\,${pX(c)}+${pX(r4(r))}\\bigr]\\\\ &\\approx\\bigl[${dX(c - r, 3)}{;}\\,${dX(c + r, 3)}\\bigr]\\end{aligned}`;
  return { tex, r, lo: c - r, hi: c + r };
}
function fsS2(rng: Rng): Draft {
  const g = retry(() => {
    const p = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.6, 0.65, 0.7, 0.75, 0.8]);
    const n = pick(rng, [100, 150, 200, 250, 300, 400, 500]);
    const z = pick(rng, [1.64, 1.96, 2, 2.58]);
    const h = grid(p + (rng() < 0.5 ? -1 : 1) * (0.03 + Math.floor(rng() * 4) / 100), 2);
    const e = pick(rng, ["hUnder", "nNoSqrt", "noZ", "centerH"] as FK[]);
    const A = twoCalc(p, h, n, z, null), B = twoCalc(p, h, n, z, e);
    if (!edgeAll([A.lo, A.hi, A.hi - A.lo], 3)) return null;
    if (Math.abs(A.lo - B.lo) < 0.005 || Math.abs(A.hi - B.hi) < 0.005) return null;
    if (!safeRound(A.lo, 3, [r4(p) - r4(A.r)]) || !safeRound(A.hi, 3, [r4(p) + r4(A.r)])) return null;
    return { p, n, z, h, e, A, B };
  });
  const { p, n, z, h, e, A, B } = g;
  const aFirst = rng() < 0.5;
  // Beschriftung nach Reihenfolge: oben steht immer Rechnung A (vorher trug die richtige Rechnung bei aFirst = false das Etikett A, als richtig galt aber B)
  const names = ["A", "B"];
  const rightName = aFirst ? "A" : "B";
  const first = aFirst ? A : B, second = aFirst ? B : A;
  const intro = text(`Zwei Schüler berechnen das Prognoseintervall zu p = ${pT(p)} und n = ${n} zum Niveau ${bT(betaOfTable(z))} (z = ${zT(z)}). In der Stichprobe war h = ${pT(h)}.`);
  const s1 = step("Welche Rechnung passt zur Definition des Prognoseintervalls?", [text(`Rechnung ${names[0]}:`), { t: "math", tex: first.tex, align: "left" }, text(`Rechnung ${names[1]}:`), { t: "math", tex: second.tex, align: "left" },
    { t: "choice", options: ["Rechnung A", "Rechnung B"], answer: [rightName === "A" ? 0 : 1], mistakes: [{ option: rightName === "A" ? 1 : 0, message: "Prüfe Wurzel, Faktor und Mittelpunkt: Das Prognoseintervall wird aus p berechnet." }] }],
    `Setze p = ${pT(p)} und n = ${n} in r = z · √(p(1 − p) : n) ein: Welche Rechnung stimmt in Wurzel, Faktor z und Mittelpunkt mit dieser Formel überein?`, `Rechnung ${rightName}`,
    [wl("Definition", "Prognoseintervall: p ± z · √(p(1 − p) : n), der Mittelpunkt ist p.", "I=\\Bigl[p-z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}{;}\\,p+z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}\\Bigr]")]);
  s1.hintRetry = `Für p = ${pT(p)} ist p(1 − p) = ${String(cl(p * (1 - p), 4)).replace(".", ",")}. Teile durch n = ${n}, ziehe die Wurzel und multipliziere mit z = ${zT(z)}.`;
  const errOpts = shuffle(rng, ["hUnder", "nNoSqrt", "noZ", "centerH"] as FK[]).map((k) => FK_NAME[k]);
  const wrongName = rightName === "A" ? "B" : "A";
  const s2 = step(`Welcher Fehler steckt in Rechnung ${wrongName}?`, [selTable(["Rechnung", "Fehler"], errOpts, [{ label: `Rechnung ${wrongName}`, ans: errOpts.indexOf(FK_NAME[e]), msgs: Object.fromEntries(errOpts.map((o, j) => [j, `Prüfe in Rechnung ${wrongName}: „${o}“ – trifft das zu?`] as [number, string]).filter((_, j) => j !== errOpts.indexOf(FK_NAME[e]))) }])],
    `Vergleiche bei p = ${pT(p)}, n = ${n} und h = ${pT(h)} Wurzel, Faktor und Mittelpunkt.`, FK_NAME[e],
    [wl("Fehler", `In Rechnung ${wrongName}: ${FK_NAME[e]}.`)]);
  const lenA = A.hi - A.lo;
  const s3 = { ...step("Wie lang ist das Intervall der richtigen Rechnung? Runde auf Tausendstel.", [text("Länge ≈ ", nf(lenA, { round: 3, mistakes: [mis(r3(B.hi - B.lo), `Das ist die Länge des Intervalls aus Rechnung ${wrongName}.`, `Rechnung ${wrongName} enthält einen Fehler.`, "Rechne mit der richtigen Rechnung.")].filter((m) => m.value !== r3(lenA)) }))],
    `Mit p = ${pT(p)} und z = ${zT(z)}: Wie hängen Länge und Radius zusammen?`, dT(lenA, 3),
    [wl("Länge", `Mit p = ${pT(p)} und z = ${zT(z)}:`, `L=2\\cdot r\\approx ${dX(lenA, 3)}`)]), hintRetry: `Die richtige Rechnung hat den Radius ${dT(A.r, 4)}. Verdopple ihn für die Länge des Intervalls.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `fs 2 ${p} ${n} ${z} ${h} ${e} ${rightName}` };
}
function fsS3(rng: Rng): Draft {
  const g = retry(() => {
    const n = pick(rng, [400, 900, 1600]);
    const p = grid(0.15 + Math.floor(rng() * 70) / 100, 2);
    const d = (0.01 + Math.floor(rng() * 6) / 100) * (rng() < 0.5 ? -1 : 1);
    const h = grid(p + d, 2);
    if (h <= 0.05 || h >= 0.95) return null;
    const z = 2;
    const rA = z * Math.sqrt((p * (1 - p)) / n), rB = z * Math.sqrt((h * (1 - h)) / n);
    const dist = Math.abs(h - p);
    if (Math.abs(dist - rA) < 0.04 * rA || Math.abs(dist - rB) < 0.04 * rB) return null;
    if (!edge(2 * rB, 3)) return null;
    const okA = dist <= rA, okB = dist <= rB;
    if (!safeRound(2 * rB, 3, [2 * r4(rB)])) return null;
    return { n, p, h, z, rA, rB, okA, okB };
  });
  const { n, p, h, z, rA, rB, okA, okB } = g;
  const ivA = progRel(p, n, z), ivB = confApprox(h, n, z);
  const intro = text(`Gefragt ist: Ist p = ${pT(p)} mit einer Stichprobe vom Umfang n = ${n} und h = ${pT(h)} verträglich (Niveau 95,4 %, z = 2)? Zwei Wege führen zu einer Antwort. Weg A: Ist h im Prognoseintervall zu p = ${pT(p)}? Weg B: Ist p im Intervall h ± z · √(h(1 − h) : n)?`);
  const A = `\\begin{aligned}\\text{A: }I&=\\bigl[${pX(p)}-${dX(rA, 3)}{;}\\,${pX(p)}+${dX(rA, 3)}\\bigr]\\\\ &=\\bigl[${dX(ivA.lo, 3)}{;}\\,${dX(ivA.hi, 3)}\\bigr]\\\\ \\text{B: }I&=\\bigl[${pX(h)}-${dX(rB, 3)}{;}\\,${pX(h)}+${dX(rB, 3)}\\bigr]\\\\ &=\\bigl[${dX(ivB.lo, 3)}{;}\\,${dX(ivB.hi, 3)}\\bigr]\\end{aligned}`;
  const VAR: string[][] = [["Beide Wege: p ist verträglich", "Beide Wege kommen zu dem Schluss: p ist verträglich"], ["Beide Wege: p ist nicht verträglich", "Beide Wege schließen: p ist nicht verträglich"], ["Nur Weg A: p ist verträglich", "Weg A hält p für verträglich, Weg B nicht"], ["Nur Weg B: p ist verträglich", "Weg B hält p für verträglich, Weg A nicht"]];
  const combos = VAR.map((v) => pick(rng, v));
  const ans = okA && okB ? 0 : !okA && !okB ? 1 : okA ? 2 : 3;
  const s1 = step("Zu welchen Entscheidungen kommen die beiden Wege? Hier sind beide Intervalle berechnet.", [{ t: "math", tex: A, align: "left" }, choiceOpts(rng, combos.map((t, i): MOpt => ({ text: t, ok: i === ans, msg: "Prüfe jeden Weg einzeln: Liegt h im Intervall von Weg A? Liegt p im Intervall von Weg B?" })), false, true)],
    `Liegt h = ${pT(h)} in Intervall A? Liegt p = ${pT(p)} in Intervall B?`, combos[ans],
    [wl("Entscheidung", "Weg A prüft h gegen das Intervall zu p, Weg B prüft p gegen das Intervall zu h.", undefined, [`Weg A: h = ${pT(h)} ${okA ? "liegt im" : "liegt nicht im"} Intervall`, `Weg B: p = ${pT(p)} ${okB ? "liegt im" : "liegt nicht im"} Intervall`])]);
  const ek = pick(rng, CK_LIST.filter((k) => k !== "sigma" || n <= 900));
  const z0 = 2;
  const c = chain("h", h, n, z0, ek), ok = chain("h", h, n, z0, null);
  const s2 = step("Leas dritte Rechnung zu Weg B enthält einen Fehler. In welcher Zeile steckt er?", [chainMath(c), lineChoice(rng, ek, "h")], `Rechne mit h = ${pT(h)} und n = ${n} Zeile für Zeile nach. Wo weicht das Ergebnis ab?`, `Zeile ${CK_LIST.indexOf(ek) + 1}`,
    [wl("Fehler finden", `Der Fehler steckt in Zeile ${CK_LIST.indexOf(ek) + 1} (${LINE_NAME[ek]}). ${ERR_WHY[ek].replace("p(1 − p)", "h(1 − h)").replace("von p − r bis p + r", "von h − r bis h + r")}`, undefined, [])]);
  const fixRetry = ek === "z" ? `In Zeile 1 steht z = ${zT(c.z)}. Schlage zu 95,4 % den passenden z-Wert in der Tabelle nach und setze ihn dort ein.`
    : ek === "sigma" ? `Rechne zuerst ${pT(h)} · ${pT(cl(1 - h, 6))} = ${pT(cl(h * (1 - h), 6))}. Teile das durch n = ${n} und ziehe dann die Wurzel.`
      : ek === "r" ? `In Zeile 2 steht σ_h = ${dT(c.sigma, 4)}, in Zeile 1 z = ${zT(c.z)}. Bilde daraus den Radius.`
        : `Der Radius in Zeile 3 ist ${dT(c.r, 4)}. Ziehe ihn von h = ${pT(h)} ab und addiere ihn.`;
  const s3 = { ...fixRowStep({ ok: ok.rows, lea: c.rows, errRow: CK_LIST.indexOf(ek), why: ERR_WHY[ek].replace("p(1 − p)", "h(1 − h)").replace("von p − r bis p + r", "von h − r bis h + r"), hint: `Setze in der fehlerhaften Zeile h = ${pT(h)} und n = ${n} ein. Welches Ergebnis gehört dorthin?` }), hintRetry: fixRetry };
  void Z_TABLE;
  return { intro: [intro], steps: [s1, s2, s3], context: `fs 3 ${n} ${p} ${h} ${ek}` };
}
export const fehlersucheBlock: BlockDef = blk("konfint-fehlersuche", (level, rng) => (level === 1 ? fsS1(rng) : level === 2 ? fsS2(rng) : fsS3(rng)));
void [choiceBal, conceptStep, tableOf, zX, shuffle];
