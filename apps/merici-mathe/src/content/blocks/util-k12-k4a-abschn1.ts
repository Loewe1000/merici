// Jahrgang 12/13 · Kapitel 4.1 (eA): abschn-funktionswerte, abschn-nahtstelle-pruefen. Siehe scratchpad q/DESIGN-KAP4.md.

import type { BlockDef, Content, Rng } from "../types";
import {
  P, at, blk, byLevel, choiceOf, cl, coin, condText, condTex, dval, fm, fname, inPiece, makePw, N, pick, pieceIndex, pm, pwAt, pwMath, randInt, retry, selGap, seamKind,
  shuffle, slotMath, step, evalChain, taylor, tp, tx, val, W, aligned, differs, text, derive, mul, add, scale, trim, type Pw, type Poly, type Opt, type Seam,
} from "./util-k12-k4a";

export const abschnBlocks1: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");
const tN = (v: number) => MINUS(fm(v));

// ===========================================================================
// 1. abschn-funktionswerte

type Fam = "lin" | "quad" | "const";
function mkPoly(rng: Rng, fam: Fam): Poly {
  if (fam === "lin") return [randInt(rng, -5, 5), pick(rng, [1, 2, 3, -1, -2, -3])];
  if (fam === "quad") return [randInt(rng, -4, 9), 0, pick(rng, [1, -1, 1, -1, 2])];
  return [pick(rng, [-3, -2, -1, 1, 2, 3, 4, 5])];
}
/** Anzeige im Aufgabentext: Zeilen mit Funktionsname */
const pwShow = (pw: Pw): Content => pwMath(pw);

/** Term des Stücks als Option (Formel) */
const optTerm = (p: Poly): string => `$${P(p)}$`;

function fvL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const nm = fname(rng);
  const s = randInt(rng, -3, 3);
  const own = pick(rng, ["L", "R"] as const);
  const famL = pick(rng, ["lin", "quad"] as Fam[]);
  const famR = famL === "lin" ? pick(rng, ["quad", "lin", "const"] as Fam[]) : pick(rng, ["lin", "const"] as Fam[]);
  const [pl, pr] = retry(() => { const a = mkPoly(rng, famL), b = mkPoly(rng, famR); return JSON.stringify(a) === JSON.stringify(b) ? null : [a, b]; });
  const pw = makePw(nm, [pl, pr], [s], [own]);
  const leftFirst = coin(rng);
  const pL = s - randInt(rng, 1, 3), pR = s + randInt(rng, 1, 3);
  const pts = leftFirst ? [pL, pR] : [pR, pL];
  const idx = (x: number) => pieceIndex(pw, x);
  const other = (x: number) => val(pw.pieces[1 - idx(x)].p, x);
  const mkStep = (x: number, kind: "which" | "value"): ReturnType<typeof step> => {
    const i = idx(x), pc = pw.pieces[i], oc = pw.pieces[1 - i];
    const sub = `${nm}\\left(${tx(x)}\\right)`;
    if (kind === "which") {
      const wrong: Opt = { text: optTerm(oc.p), message: `Dieser Term gilt für ${condText(oc)}. Die Stelle ${tN(x)} liegt nicht in diesem Bereich.`, why: "Du hast den Term des anderen Bereichs gewählt.", next: `Vergleiche ${tN(x)} mit der Grenze ${tN(s)}.`, short: "Bereich der Stelle prüfen." };
      return { ...step(`Welcher Term gilt für x = ${tN(x)}?`, [choiceOf(rng, optTerm(pc.p), [wrong])], `Liegt ${tN(x)} links oder rechts der Grenze ${tN(s)}?`, `Die Stelle ${tN(x)} liegt im Bereich ${condText(pc)}.`,
        [W("Bereich bestimmen", `${tN(x)} liegt im Bereich ${condText(pc)}.`, `${tx(x)}\\in\\left\\{x\\,\\middle|\\,${condTex(pc)}\\right\\}`.replace("\\middle|", "\\mid"))]), hintRetry: `Die Grenze ist ${tN(s)}. ${tN(x)} ist ${x < s ? "kleiner" : "größer"} als ${tN(s)}, also gilt ${condText(pc)}; welcher Term steht dort?` };
    }
    const ans = val(pc.p, x);
    return { ...step(`Berechne ${nm}(${tN(x)}).`, [slotMath(`${sub}=\\slot{0}`, [N(ans, mis1(pm(other(x), `Das ist der Term für ${condText(oc)}. Die Stelle ${tN(x)} liegt in einem anderen Bereich.`, "Du hast in den Term des falschen Bereichs eingesetzt.", "Setze in den Term ein, der für diese Stelle gilt.", 0, "Anderer Term eingesetzt."), ans))])],
      `Setze ${tN(x)} in den Term ein, dessen Bedingung sie enthält.`, `${nm}(${tN(x)}) = ${tN(ans)}`,
      [W("Einsetzen", `Es gilt der Term für ${condText(pc)}.`, evalChain(sub, pc.p, x))]), hintRetry: `Die Bedingung ${condText(pc)} enthält ${tN(x)}, also gilt der Term $${P(pc.p)}$. Setze ${tN(x)} dort ein.` };
  };
  const steps = [mkStep(pts[0], "which"), mkStep(pts[0], "value"), mkStep(pts[1], "value")];
  return { intro: [pwShow(pw)], steps, context: `fw1 ${famL}/${famR}` };
}
const mis1 = (m: ReturnType<typeof pm>, ans: number) => (differs(m.value, ans) ? [m] : []);

// ---- Stufe 2: drei Teile, Stellen an den Nahtstellen

/** Nullstellen eines Stücks vom Typ a x² + c, m x + b, Konstante: rationale Werte, sonst null */
export function rootsOf(p: Poly, c = 0): number[] | null {
  const q = trim(p);
  if (q.length === 1) return [];
  if (q.length === 2) { const r = (c - q[0]) / q[1]; return Math.abs(r * 2 - Math.round(r * 2)) < 1e-9 ? [cl(r, 9)] : null; }
  if (q.length === 3 && q[1] === 0) {
    const r2 = (c - q[0]) / q[2];
    if (r2 < -1e-12) return [];
    const r = Math.sqrt(r2);
    if (Math.abs(r - Math.round(r * 2) / 2) > 1e-9) return null;
    const rr = Math.round(r * 2) / 2;
    return rr === 0 ? [0] : [-rr, rr];
  }
  return null;
}
interface Zeros { zeros: number[]; trap: { x: number; piece: number }[]; byPiece: { all: number[]; kept: number[] }[] }
export function zerosOf(pw: Pw, c = 0): Zeros | null {
  const byPiece: Zeros["byPiece"] = [];
  const trap: Zeros["trap"] = [];
  const zeros: number[] = [];
  for (let i = 0; i < pw.pieces.length; i++) {
    const rs = rootsOf(pw.pieces[i].p, c);
    if (rs === null) return null;
    const kept = rs.filter((r) => inPiece(pw.pieces[i], r));
    rs.filter((r) => !kept.includes(r)).forEach((x) => trap.push({ x, piece: i }));
    byPiece.push({ all: rs, kept });
    zeros.push(...kept);
  }
  return { zeros: zeros.sort((a, b) => a - b), trap, byPiece };
}
const frm = (c: number) => (c === 0 ? "0" : tx(c));
function zerosWorked(pw: Pw, z: Zeros, c: number, nm: string): ReturnType<typeof W> {
  const rows: string[] = [];
  pw.pieces.forEach((pc, i) => {
    const eq = `${P(pc.p)}=${frm(c)}`;
    const all = z.byPiece[i].all;
    const note = (r: number) => (inPiece(pc, r) ? `\\left(${condTex(pc)}\\;\\checkmark\\right)` : `\\left(\\text{nicht in }${condTex(pc)}\\right)`);
    if (!all.length) rows.push(`${eq}&\\Rightarrow\\text{keine Lösung}`);
    else rows.push(`${eq}&\\Rightarrow ${all.length === 1 ? `x=${tx(all[0])}\\;${note(all[0])}` : `x=\\pm ${tx(all[1])}\\;${note(all[1])}`}`);
  });
  void nm;
  return W("Teil für Teil lösen", "Jede Gleichung wird nur im zugehörigen Bereich gelöst; Lösungen außerhalb zählen nicht.", aligned(rows));
}

function fvL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const nm = fname(rng);
  const wantTrap = rng() < 0.6;
  return retry(() => {
    const s1 = randInt(rng, -3, 1), s2 = s1 + randInt(rng, 2, 4);
    const own = [pick(rng, ["L", "R"] as const), pick(rng, ["L", "R"] as const)];
    const p0: Poly = [randInt(rng, -6, 6), pick(rng, [1, 2, -1, -2])];
    const p1 = coin(rng) ? mkPoly(rng, "const") : mkPoly(rng, "lin");
    const q = pick(rng, [1, 2, 3, 4]), a = pick(rng, [1, -1, 2]);
    const p2: Poly = coin(rng) ? [-a * q * q, 0, a] : mkPoly(rng, "lin");
    const pw = makePw(nm, [p0, p1, p2], [s1, s2], own);
    const z = zerosOf(pw);
    if (!z || z.zeros.length < 1 || z.zeros.length > 3) return null;
    z.trap = z.trap.filter((t) => !z.zeros.includes(t.x));
    if (wantTrap !== (z.trap.length > 0)) return null;
    if (z.zeros.some((r) => r === s1 || r === s2)) return null;
    if (pw.pieces.some((pc) => Math.abs(pc.p[0] ?? 0) > 12)) return null;
    const seamPick = rng() < 0.5 ? 0 : 1;
    const x0 = pw.seams[seamPick];
    const seamPieceIdx = pieceIndex(pw, x0);
    const wrongs: Opt[] = pw.pieces.map((pc, i) => ({ text: optTerm(pc.p), ...(i === seamPieceIdx ? {} : { message: `Bei x = ${tN(x0)} gilt dieser Term nicht: Er gehört zu ${condText(pc)}.`, why: "Die Nahtstelle gehört nur zu dem Bereich, in dessen Bedingung ein ≤ bzw. ≥ steht.", next: "Suche die Bedingung, in der die Grenze selbst enthalten ist.", short: "Nur ≤ und ≥ schließen die Grenze ein." }) }));
    if (new Set(wrongs.map((w) => w.text)).size < 3) return null;
    const right = wrongs[seamPieceIdx];
    const s1c = { ...step(`Welcher Term gilt an der Stelle x = ${tN(x0)}?`, [choiceOf(rng, right.text, wrongs.filter((_, i) => i !== seamPieceIdx))],
      `Welche der drei Bedingungen enthält x = ${tN(x0)} selbst?`, `Bei x = ${tN(x0)} gilt ${condText(pw.pieces[seamPieceIdx])}.`,
      [W("Zuständigkeit", `Nur eine Bedingung enthält x = ${tN(x0)}.`, `x=${tx(x0)}\\Rightarrow ${condTex(pw.pieces[seamPieceIdx])}`)]), hintRetry: `Nur ${condText(pw.pieces[seamPieceIdx])} enthält x = ${tN(x0)} selbst. Welcher Term gehört zu dieser Bedingung?` };
    const vals = pw.seams.map((x) => pwAt(pw, x));
    const wrongAt = (j: number) => { const x = pw.seams[j]; const i = pieceIndex(pw, x); return pw.pieces.map((pc, k) => (k === i ? null : val(pc.p, x))).filter((v): v is number => v !== null && differs(v, vals[j])); };
    const gaps = pw.seams.map((x, j) => N(vals[j], wrongAt(j).slice(0, 2).map((v) => pm(v, `Das ist der Wert des anderen Stücks bei x = ${tN(x)}.`, "Das ≤ bzw. ≥ in der Bedingung schließt die Grenze ein; der Term des anderen Stücks gilt hier nicht.", "Suche die Bedingung, in der die Grenze selbst enthalten ist (≤ bzw. ≥).", 0, "Falscher Bereich."))));
    const s2c = { ...step("Berechne die Funktionswerte an den Nahtstellen.", [slotMath(`${nm}\\left(${tx(pw.seams[0])}\\right)=\\slot{0},\\qquad ${nm}\\left(${tx(pw.seams[1])}\\right)=\\slot{1}`, gaps)],
      `Setze ${tN(pw.seams[0])} und ${tN(pw.seams[1])} jeweils in den Term mit der passenden Bedingung ein.`, `${nm}(${tN(pw.seams[0])}) = ${tN(vals[0])}; ${nm}(${tN(pw.seams[1])}) = ${tN(vals[1])}`,
      pw.seams.map((x, j) => { const pc = pw.pieces[pieceIndex(pw, x)]; void j; return W(`Naht x = ${tN(x)}`, `Zuständig: ${condText(pc)}.`, evalChain(`${nm}\\left(${tx(x)}\\right)`, pc.p, x)); })), hintRetry: `Für x = ${tN(pw.seams[0])}: ${condText(pw.pieces[pieceIndex(pw, pw.seams[0])])}; für x = ${tN(pw.seams[1])}: ${condText(pw.pieces[pieceIndex(pw, pw.seams[1])])}. Setze die Stellen dort ein.` };
    const solMist = z.trap.slice(0, 2).map((t) => ({ value: t.x, message: `x = ${tN(t.x)} löst die Gleichung des Stücks, liegt aber nicht in dessen Bereich ${condText(pw.pieces[t.piece])}.`, why: "Eine Lösung zählt nur, wenn sie zum Bereich ihres Terms gehört.", next: "Prüfe jede Lösung mit der Bedingung des Stücks.", short: "Lösung außerhalb des Bereichs." }));
    const s3c = { ...step(`Bestimme alle Nullstellen von ${nm}.`, [{ t: "solset", answer: z.zeros, fields: 3, decimal: true, signed: true, mistakes: solMist }],
      `Löse die Gleichung für jeden der drei Terme. Prüfe jede Lösung mit den Grenzen ${tN(pw.seams[0])} und ${tN(pw.seams[1])}.`, `Nullstellen: ${z.zeros.map(tN).join("; ")}`, [zerosWorked(pw, z, 0, nm)]), hintRetry: `Beginne mit dem ersten Stück: ${P(pw.pieces[0].p)} = 0. Bringe die Zahl danach auf die andere Seite und prüfe die Lösung mit ${condText(pw.pieces[0])}.` };
    return { intro: [pwShow(pw)], steps: [s1c, s2c, s3c], context: `fw2 trap=${wantTrap}` };
  });
}

// ---- Stufe 3: e-Stück

function fvL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  const nm = fname(rng);
  return retry(() => {
    const [a, m] = pick(rng, [[2, 2], [4, 2], [4, 4], [3, 3], [6, 2], [6, 3], [8, 2]] as [number, number][]);
    const s2 = pick(rng, [2, 3, 4]);
    const c0 = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    const quad: Poly = [c0, 0, -1];
    const vq = val(quad, s2);
    const cont = rng() < 0.65;
    const mr = pick(rng, [1, 2, 3, -1, -2]);
    const vr = cont ? vq : vq + pick(rng, [-2, -1, 1, 2]);
    const right: Poly = [vr - mr * s2, mr];
    const pw = makePw(nm, [[a], quad, right], [0, s2], ["L", "R"]);
    const showRows = [`${nm}(x)&=${tx(a)}\\,\\mathrm{e}^{x} &&\\text{für } x\\le 0`, `${nm}(x)&=${P(quad)} &&\\text{für } 0<x<${tx(s2)}`, `${nm}(x)&=${P(right)} &&\\text{für } x\\ge ${tx(s2)}`];
    const s1 = { ...step(`Berechne ${nm}(−ln(${m})).`, [slotMath(`${nm}\\left(-\\ln(${m})\\right)=\\slot{0}`, [N(a / m, [pm(a * m, `Es gilt $\\mathrm{e}^{-\\ln(${m})}=\\frac{1}{${m}}$, nicht ${m}.`, "Das Minus im Exponenten bedeutet den Kehrwert.", "Schreibe $\\mathrm{e}^{-\\ln(m)}$ als Kehrwert von $\\mathrm{e}^{\\ln(m)}$.", 0, "Kehrwert fehlt.")])])],
      `Schreibe den Kehrwert von $\\mathrm{e}^{\\ln(${m})}$ hin; der Faktor ${a} bleibt davor.`, `${nm}(−ln(${m})) = ${tN(a / m)}`,
      [W("Zuständiger Term", `−ln(${m}) ≈ ${tN(-Math.log(m)).replace(/(,\d\d)\d+/, "$1")} ist kleiner als 0: Es gilt der erste Term.`, `${nm}\\left(-\\ln(${m})\\right)=${tx(a)}\\,\\mathrm{e}^{-\\ln(${m})}=${tx(a)}\\cdot\\frac{1}{${m}}=${tx(a / m)}`)]), hintRetry: `Es gilt $\\mathrm{e}^{\\ln(${m})}=${m}$, also ist $\\mathrm{e}^{-\\ln(${m})}$ der Kehrwert von ${m}. Multipliziere diesen Kehrwert mit ${a}.` };
    const vS = pwAt(pw, s2);
    const s2c = { ...step(`Berechne ${nm}(${tN(s2)}).`, [slotMath(`${nm}\\left(${tx(s2)}\\right)=\\slot{0}`, [N(vS, differs(vq, vS) ? [pm(vq, `Bei x = ${tN(s2)} gilt der dritte Term (x ≥ ${tN(s2)}), nicht der mittlere.`, "Die Grenze gehört zum Bereich mit ≥.", "Prüfe, in welcher Bedingung die Grenze enthalten ist.", 0, "Mittlerer Term eingesetzt.")] : [])])],
      `Welche Bedingung enthält x = ${tN(s2)} selbst: ≤, < oder ≥?`, `${nm}(${tN(s2)}) = ${tN(vS)}`,
      [W("Einsetzen", `Bei x = ${tN(s2)} gilt x ≥ ${tN(s2)}.`, evalChain(`${nm}\\left(${tx(s2)}\\right)`, right, s2))]), hintRetry: `Die Grenze ${tN(s2)} gehört zu x ≥ ${tN(s2)}, also zum rechten Term ${P(right)}. Setze ${tN(s2)} dort ein.` };
    // Gleichung f(x) = c
    const cands = [0, val(quad, 1), val(quad, 2), val(right, s2 + 1), val(right, s2 + 2), val(right, s2 + 3), val(right, s2 + 4)];
    for (const c of shuffle(rng, cands)) {
      if (c > 0 && c <= a) continue;
      // e-Stück: a·e^x = c hat für c ≤ 0 und c > a keine Lösung
      const zz = zerosOf({ ...pw, pieces: [{ ...pw.pieces[0], p: [1] }, pw.pieces[1], pw.pieces[2]] }, c);
      if (!zz) continue;
      const keptAll = [...zz.byPiece[1].kept, ...zz.byPiece[2].kept];
      zz.trap = zz.trap.filter((t) => t.piece > 0 && !keptAll.includes(t.x));
      const sol = [...zz.byPiece[1].kept, ...zz.byPiece[2].kept].sort((x, y) => x - y);
      if (sol.length < 1 || sol.length > 2) continue;
      const trapQ = zz.byPiece[1].all.length > zz.byPiece[1].kept.length;
      if (c === vS && !trapQ && cont) { /* ok */ }
      const mist = zz.trap.filter((t) => t.piece > 0).slice(0, 2).map((t) => ({ value: t.x, message: `x = ${tN(t.x)} löst die Gleichung des Stücks, liegt aber nicht in dessen Bereich ${condText(pw.pieces[t.piece])}.`, why: "Eine Lösung zählt nur, wenn sie zum Bereich ihres Terms gehört.", next: "Prüfe jede Lösung mit der Bedingung des Stücks.", short: "Lösung außerhalb des Bereichs." }));
      const rows = [`${tx(a)}\\,\\mathrm{e}^{x}=${frm(c)}&\\Rightarrow\\text{keine Lösung }(c\\le 0\\text{ bzw. }c>${tx(a)})`];
      [1, 2].forEach((i) => {
        const pc = pw.pieces[i];
        const all = zz.byPiece[i].all;
        const note = (r: number) => (inPiece(pc, r) ? `\\left(${condTex(pc)}\\;\\checkmark\\right)` : `\\left(\\text{nicht in }${condTex(pc)}\\right)`);
        rows.push(`${P(pc.p)}=${frm(c)}&\\Rightarrow ${!all.length ? "\\text{keine Lösung}" : all.length === 1 ? `x=${tx(all[0])}\\;${note(all[0])}` : `x=\\pm ${tx(all[1])}\\;${note(all[1])}`}`);
      });
      const s3 = { ...step(`Löse die Gleichung ${nm}(x) = ${tN(c)}.`, [{ t: "solset", answer: sol, fields: 3, decimal: true, signed: true, mistakes: mist }],
        `Löse ${nm}(x) = ${tN(c)} in jedem Bereich und prüfe die Lösung an den Grenzen 0 und ${tN(s2)}.`, `L = {${sol.map(tN).join("; ")}}`, [W("Teil für Teil lösen", "Jede Lösung muss zum Bereich ihres Terms gehören.", aligned(rows))]), hintRetry: `Beginne mit dem mittleren Stück: $${P(quad)}$ = ${tN(c)}. Stelle die Gleichung nach x² um und prüfe die Lösungen mit ${condText(pw.pieces[1])}.` };
      return { intro: [mathLines(showRows)], steps: [s1, s2c, s3], context: `fw3 c=${c}` };
    }
    return null;
  });
}
const mathLines = (rows: string[]): Content => ({ t: "math", tex: aligned(rows), align: "left" });

abschnBlocks1.push(blk("abschn-funktionswerte", byLevel((_l, r) => fvL1(r), (_l, r) => fvL2(r), (_l, r) => fvL3(r))));

// ===========================================================================
// 2. abschn-nahtstelle-pruefen

const SEAM_TEXT: Record<Seam, string> = { sprung: "nicht stetig (die Stücke treffen sich nicht)", knick: "stetig, aber mit Knick (Steigungen verschieden)", ruck: "stetig und knickfrei, aber mit Krümmungsruck", glatt: "stetig, knickfrei und ruckfrei (alles gleich)" };

/** h entsteht aus g durch Taylor bis Ordnung first−1 und Abweichung d in Ordnung first (+ freier höherer Term) */
function joinPoly(g: Poly, x0: number, first: number, d: number, extra: number): Poly {
  const base = first === 0 ? [0] : taylor(g, x0, first - 1);
  let fact = 1; for (let i = 2; i <= first; i++) fact *= i;
  let pw: Poly = [1]; for (let i = 0; i < first; i++) pw = mul(pw, [-x0, 1]);
  let out = add(base, scale(pw, (dval(g, x0, first) + d) / fact));
  // freier höherer Term (x − x0)^2 bzw. ^3, damit h nicht immer eine Gerade ist
  if (extra !== 0) { const e = first < 2 ? 2 : first + 1; let q: Poly = [1]; for (let i = 0; i < e; i++) q = mul(q, [-x0, 1]); out = add(out, scale(q, extra)); }
  return trim(out);
}
const polyOk = (p: Poly) => p.every((c) => Math.abs(c * 2 - Math.round(c * 2)) < 1e-9 && Math.abs(c) <= 30);

/** g, h und Nahtstelle; kind bestimmt die höchste erfüllte Ordnung */
export function seamPair(rng: Rng, kind: Seam, gKind: "quad" | "cubic", lin: boolean, maxOrd = 2): { g: Poly; h: Poly; x0: number } {
  return retry(() => {
    const x0 = randInt(rng, -2, 2);
    const g: Poly = gKind === "quad" ? [randInt(rng, -3, 3), randInt(rng, -3, 3), pick(rng, [1, -1, 2])] : [randInt(rng, -3, 3), randInt(rng, -2, 2), pick(rng, [0, 1, -1, 2]), pick(rng, [1, -1, 2])];
    const first = kind === "sprung" ? 0 : kind === "knick" ? 1 : kind === "ruck" ? 2 : 3;
    let h: Poly;
    if (kind === "glatt") h = taylor(g, x0, maxOrd);
    else h = joinPoly(g, x0, first, pick(rng, first === 2 ? [2, -2] : [1, 2, 3, -1, -2, -3]), lin ? 0 : pick(rng, [0, 1, -1]));
    if (lin && trim(h).length > 2) return null;
    if (!polyOk(g) || !polyOk(h) || trim(g).length < 3) return null;
    const sk = seamKind(g, h, x0);
    if (maxOrd === 1 ? (sk === "ruck" ? "glatt" : sk) !== kind : sk !== kind) return null;
    if (kind === "ruck" && gKind === "quad") return null;
    return { g, h, x0 };
  });
}
const ghTex = (g: Poly, h: Poly, x0: number): string =>
  aligned([`g(x)&=${P(g)} &&\\text{für } x\\le ${tx(x0)}`, `h(x)&=${P(h)} &&\\text{für } x>${tx(x0)}`]);
const ghIntro = (g: Poly, h: Poly, x0: number): Content[] => [{ t: "text", parts: ["Die Funktion f besteht aus zwei Stücken:"] }, { t: "math", tex: ghTex(g, h, x0).replace(/g\(x\)/, "f(x)=g(x)").replace(/h\(x\)/, "f(x)=h(x)"), align: "left" }];

function nahtGaps(g: Poly, h: Poly, x0: number, ord: number, other: (n: number) => number | null): { content: Content; ans: [number, number] } {
  const a = dval(g, x0, ord), b = dval(h, x0, ord);
  const nm = ord === 0 ? "" : ord === 1 ? "'" : "''";
  const mistakes = (v: number): ReturnType<typeof pm>[] => {
    const alt = other(ord);
    const out: ReturnType<typeof pm>[] = [];
    if (alt !== null && ord > 0) out.push(pm(alt, ord === 1 ? "Das ist der Funktionswert; gesucht ist die Steigung." : "Das ist die Steigung; gesucht ist die zweite Ableitung.", "Du hast eine Ableitung zu wenig gebildet.", ord === 1 ? "Leite jedes Stück ab und setze die Nahtstelle ein." : "Leite die Ableitung noch einmal ab.", 0, "Eine Ableitung fehlt."));
    return out.filter((m) => differs(m.value, v));
  };
  return { content: slotMath(`g${nm}\\left(${tx(x0)}\\right)=\\slot{0},\\qquad h${nm}\\left(${tx(x0)}\\right)=\\slot{1}`, [N(a, mistakes(a)), N(b, mistakes(b))]), ans: [a, b] };
}

function derivTex(p: Poly, x0: number, ord: number, nm: string): string {
  const dp = derive(p, ord);
  const pr = ord === 0 ? "" : ord === 1 ? "'" : "''";
  if (ord === 0) return evalChain(`${nm}\\left(${tx(x0)}\\right)`, p, x0);
  return `${nm}${pr}(x)=${P(dp)}\\Rightarrow ${evalChain(`${nm}${pr}\\left(${tx(x0)}\\right)`, dp, x0)}`;
}

function fazitStep(rng: Rng, kind: Seam, opts: Seam[], hint: string, workedRows: string[], ordNames: string): ReturnType<typeof step> {
  const whyOf = (o: Seam): string =>
    o === "sprung" ? "Die Funktionswerte beider Stücke sind an der Nahtstelle gleich: Es gibt keinen Sprung."
      : o === "knick" ? (kind === "knick" ? "Die Steigungen sind verschieden: Der Übergang hat einen Knick." : "Die Steigungen beider Stücke sind an der Nahtstelle gleich: Es gibt keinen Knick.")
        : o === "ruck" ? (kind === "ruck" ? "Die Krümmungen sind verschieden: Es gibt einen Krümmungsruck." : "Die Krümmungen beider Stücke sind an der Nahtstelle gleich: Es gibt keinen Krümmungsruck.")
          : kind === "sprung" ? "Die Funktionswerte sind verschieden: Es gibt einen Sprung."
            : kind === "knick" ? "Die Steigungen sind verschieden: Es gibt einen Knick."
              : "Die Krümmungen sind verschieden: Es gibt einen Krümmungsruck.";
  const wrongs: Opt[] = opts.filter((o) => o !== kind).map((o) => ({ text: SEAM_TEXT[o], message: o === "sprung" || kind === "sprung" ? "Vergleiche die Funktionswerte der beiden Stücke." : "Prüfe der Reihe nach: Wert, Steigung, Krümmung. Die höchste Stufe, die übereinstimmt, entscheidet.", why: whyOf(o), next: "Lege die Zahlen nebeneinander und prüfe, bis zu welcher Ableitung sie gleich sind.", short: "Werte vergleichen." }));
  return step("An der Nahtstelle ist f …", [choiceOf(rng, SEAM_TEXT[kind], wrongs)], hint, SEAM_TEXT[kind] + ".", [W("Vergleich", ordNames, aligned(workedRows))]);
}
const eqRow = (name: string, a: number, b: number) => `${name}&:\\quad ${tx(a)}${differs(a, b) ? "\\neq" : "="}${tx(b)}`;

function nahtL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const kind = pick(rng, ["sprung", "knick", "knick", "glatt", "glatt"] as Seam[]);
  const { g, h, x0 } = seamPair(rng, kind, "quad", true, 1);
  const s1 = nahtGaps(g, h, x0, 0, () => null);
  const s2 = nahtGaps(g, h, x0, 1, (o) => (o > 0 ? val(g, x0) : null));
  // zweite Auswahl: ohne Krümmung: Sprung · Knick · knickfrei
  const opts: Seam[] = ["sprung", "knick", "glatt"];
  const fazit = kind === "glatt" ? "glatt" : kind;
  const st1Hint = [s1.ans[0], s1.ans[1]].some((a) => Math.abs(a - x0) < 1e-9)
    ? `Setze $x=${x0}$ in g und in h ein und vergleiche die beiden Werte.`
    : `Setze x = ${tN(x0)} in g und in h ein.`;
  const st1 = { ...step("Berechne die Funktionswerte beider Stücke an der Nahtstelle.", [...ghIntro(g, h, x0), s1.content], st1Hint, `g = ${tN(s1.ans[0])}; h = ${tN(s1.ans[1])}`, [W("Funktionswerte", "Beide Stücke an der Nahtstelle auswerten.", aligned([derivTex(g, x0, 0, "g"), derivTex(h, x0, 0, "h")]))]), hintRetry: `Bei x = ${tN(x0)} gehört zu g der Term $${P(g)}$ und zu h der Term $${P(h)}$. Setze die Stelle in beide Terme ein.` };
  const st2 = { ...step("Berechne die Steigungen beider Stücke an der Nahtstelle.", [...ghIntro(g, h, x0), s2.content], `Leite g und h ab und setze x = ${tN(x0)} in beide Ableitungen ein.`, `g′ = ${tN(s2.ans[0])}; h′ = ${tN(s2.ans[1])}`, [W("Steigungen", "Erst ableiten, dann einsetzen.", aligned([derivTex(g, x0, 1, "g"), derivTex(h, x0, 1, "h")]))]), hintRetry: `Die Ableitungen sind g′(x) = $${P(derive(g, 1))}$ und h′(x) = $${P(derive(h, 1))}$. Setze ${tN(x0)} in beide ein.` };
  const labels = { sprung: SEAM_TEXT.sprung, knick: SEAM_TEXT.knick, glatt: "stetig und knickfrei" } as Record<string, string>;
  const valEq = !differs(s1.ans[0], s1.ans[1]), slopeEq = !differs(s2.ans[0], s2.ans[1]);
  const whyOf = (o: Seam): string =>
    o === "sprung" ? `Die Funktionswerte sind gleich (${tN(s1.ans[0])} = ${tN(s1.ans[1])}): Es gibt keinen Sprung.`
      : o === "knick" ? (valEq ? `Die Steigungen sind gleich (${tN(s2.ans[0])} = ${tN(s2.ans[1])}): Es gibt keinen Knick.` : `Die Funktionswerte sind verschieden (${tN(s1.ans[0])} ≠ ${tN(s1.ans[1])}): Die Stücke treffen sich nicht.`)
        : (!valEq ? `Die Funktionswerte sind verschieden (${tN(s1.ans[0])} ≠ ${tN(s1.ans[1])}): Es liegt ein Sprung vor.` : !slopeEq ? `Die Steigungen sind verschieden (${tN(s2.ans[0])} ≠ ${tN(s2.ans[1])}): Es gibt einen Knick.` : `Werte und Steigungen sind gleich: Der Übergang ist knickfrei.`);
  const wrongs: Opt[] = opts.filter((o) => o !== fazit).map((o) => ({ text: labels[o], message: "Vergleiche die berechneten Werte: erst die Funktionswerte, dann die Steigungen.", why: whyOf(o), next: "Sind die Werte gleich? Sind danach die Steigungen gleich?", short: "Werte und Steigungen vergleichen." }));
  const st3 = { ...step("An der Nahtstelle ist f …", [...ghIntro(g, h, x0), choiceOf(rng, labels[fazit], wrongs)], `Sind g(${tN(x0)}) und h(${tN(x0)}) gleich? Und danach die Steigungen?`, labels[fazit] + ".",
    [W("Vergleich", "Erst Werte, dann Steigungen vergleichen.", aligned([eqRow("g(x_0)\\text{ und }h(x_0)", s1.ans[0], s1.ans[1]), eqRow("g'(x_0)\\text{ und }h'(x_0)", s2.ans[0], s2.ans[1])]))]) };
  return { steps: [st1, st2, st3], context: `nt1 ${kind}` };
}

function nahtL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const kind = pick(rng, ["glatt", "ruck", "ruck", "knick", "glatt"] as Seam[]);
  const { g, h, x0 } = seamPair(rng, kind, "cubic", false);
  const mk = (ord: number, label: string) => {
    const gaps = nahtGaps(g, h, x0, ord, (o) => (o > 0 ? dval(g, x0, o - 1) : null));
    return { ...step(label, [...ghIntro(g, h, x0), gaps.content], ord === 0 ? `Setze x = ${tN(x0)} in g und in h ein.` : ord === 1 ? `Leite g und h ab und setze x = ${tN(x0)} in beide Ableitungen ein.` : `Leite g′ und h′ noch einmal ab und setze x = ${tN(x0)} ein.`, `g = ${tN(gaps.ans[0])}; h = ${tN(gaps.ans[1])}`,
      [W(ord === 0 ? "Funktionswerte" : ord === 1 ? "Steigungen" : "Krümmungen", ord === 0 ? "Beide Stücke an der Nahtstelle auswerten." : "Erst ableiten, dann einsetzen.", aligned([derivTex(g, x0, ord, "g"), derivTex(h, x0, ord, "h")]))]), hintRetry: ord === 0 ? `Bei x = ${tN(x0)} gehört zu g der Term $${P(g)}$ und zu h der Term $${P(h)}$. Setze die Stelle in beide Terme ein.` : ord === 1 ? `Die Ableitungen sind g′(x) = $${P(derive(g, 1))}$ und h′(x) = $${P(derive(h, 1))}$. Setze ${tN(x0)} in beide ein.` : `Die zweiten Ableitungen sind g″(x) = $${P(derive(g, 2))}$ und h″(x) = $${P(derive(h, 2))}$. Setze ${tN(x0)} in beide ein.` };
  };
  const rows = [0, 1, 2].map((o) => eqRow(o === 0 ? "f" : o === 1 ? "f'" : "f''", dval(g, x0, o), dval(h, x0, o)));
  const fz = { ...fazitStep(rng, kind, ["sprung", "knick", "ruck", "glatt"], `Vergleiche bei x = ${tN(x0)} Wert, Steigung und Krümmung: Bis zu welcher Stufe stimmen sie überein?`, rows.map((r, i) => `\\text{${["Wert", "Steigung", "Krümmung"][i]}}&:\\quad ${r.split(":\\quad ")[1]}`), "Alle drei Ebenen nebeneinander legen.") };
  const fz2 = { ...fz, content: [...ghIntro(g, h, x0), ...fz.content] };
  return { steps: [mk(0, "Berechne die Funktionswerte an der Nahtstelle."), mk(1, "Berechne die Steigungen an der Nahtstelle."), mk(2, "Berechne die Krümmungen an der Nahtstelle."), fz2], context: `nt2 ${kind}` };
}

// Stufe 3: Familie A (e-Stück, x0 = 0) und Familie B (zwei Nahtstellen, Differenzentabelle)
function nahtL3A(rng: Rng): ReturnType<BlockDef["generate"]> {
  const [a, k] = pick(rng, [[4, 0.5], [8, 0.5], [2, 1], [4, 1], [2, 2], [1, 2], [8, 0.25], [3, 1]] as [number, number][]);
  const glatt = rng() < 0.4;
  const d = glatt ? 0 : pick(rng, [2, -2, 1, -1]);
  const gv = [a, a * k, a * k * k];
  const h: Poly = [gv[0], gv[1], (gv[2] + d) / 2];
  if (!polyOk(h)) return nahtL3A(rng);
  const kind: Seam = glatt ? "glatt" : "ruck";
  const kTex = k === 1 ? "" : tx(k);
  const gTex = `${tx(a)}\\,\\mathrm{e}^{${kTex}x}`;
  const intro: Content[] = [{ t: "text", parts: ["Die Funktion f besteht aus zwei Stücken:"] }, { t: "math", tex: aligned([`f(x)&=${gTex} &&\\text{für } x\\le 0`, `f(x)&=${P(h)} &&\\text{für } x>0`]), align: "left" }];
  const ordSteps = [0, 1, 2].map((o) => {
    const ge = gv[o], he = dval(h, 0, o);
    const pr = o === 0 ? "" : o === 1 ? "'" : "''";
    const mist: ReturnType<typeof pm>[] = [];
    if (o === 1) mist.push(pm(a, "Beim Ableiten von e^(kx) kommt der Faktor k aus dem Exponenten dazu.", "Du hast den Faktor k der inneren Ableitung vergessen.", "Kettenregel: $(\\mathrm{e}^{kx})'=k\\cdot\\mathrm{e}^{kx}$.", 0, "Faktor k fehlt."));
    if (o === 2) mist.push(pm(a * k, "Auch die zweite Ableitung hat den Faktor k noch einmal: k².", "Du hast nur einmal mit k multipliziert.", "Leite k·a·e^(kx) noch einmal ab.", 0, "k² fehlt."));
    const slots = [N(ge, mist.filter((m) => differs(m.value, ge))), N(he)];
    const retryText = o === 0
      ? `Bei x = 0 wird e⁰ zu 1; links bleibt der Faktor ${a} stehen. Setze x = 0 rechts in $${P(h)}$ ein.`
      : o === 1
        ? (k === 1
          ? `Bei k = 1 ist die Ableitung links $${a}\\cdot\\mathrm{e}^{x}$. Setze x = 0 ein, rechts leitest du $${P(h)}$ ab.`
          : `Links kommt beim Ableiten der Faktor $${kTex}$ aus dem Exponenten dazu. Setze x = 0 ein, rechts leitest du $${P(h)}$ ab.`)
        : (k === 1
          ? `Bei k = 1 ist die zweite Ableitung links wieder $${a}\\cdot\\mathrm{e}^{x}$. Setze x = 0 ein, rechts $${P(h)}$ zweimal ableiten.`
          : `Links kommt der Faktor $${kTex}$ ein zweites Mal dazu. Setze danach x = 0 ein, rechts $${P(h)}$ zweimal ableiten.`);
    return { ...step(o === 0 ? "Berechne die Funktionswerte bei x = 0." : o === 1 ? "Berechne die Steigungen bei x = 0." : "Berechne die Krümmungen bei x = 0.", [...intro, slotMath(`f_{\\text{links}}${pr}(0)=\\slot{0},\\qquad f_{\\text{rechts}}${pr}(0)=\\slot{1}`, slots)],
      o === 0 ? `Setze x = 0 in beide Terme ein; e⁰ = 1, links bleibt der Faktor ${a}.` : o === 1 ? (k === 1 ? `Leite $${gTex}$ ab und setze x = 0 ein.` : `Leite $${gTex}$ mit der Kettenregel ab und setze x = 0 ein.`) : `Leite $${gTex}$ zweimal ab und setze x = 0 ein.`, `links ${tN(ge)}; rechts ${tN(he)}`,
      [W(o === 0 ? "Funktionswerte" : o === 1 ? "Steigungen" : "Krümmungen", "Beide Stücke bei x = 0.", aligned([`f_{\\text{links}}${pr}(0)&=${o === 0 ? `${tx(a)}\\,\\mathrm{e}^{0}` : [a === 1 ? "" : tx(a), k === 1 ? "" : o === 1 ? tp(k) : `${tp(k)}^{2}`, "\\mathrm{e}^{0}"].filter(Boolean).join("\\cdot ")}=${tx(ge)}`, `f_{\\text{rechts}}${pr}(0)&=${tx(he)}`]))]), hintRetry: retryText };
  });
  const rows = [0, 1, 2].map((o) => `\\text{${["Wert", "Steigung", "Krümmung"][o]}}&:\\quad ${tx(gv[o])}${differs(gv[o], dval(h, 0, o)) ? "\\neq" : "="}${tx(dval(h, 0, o))}`);
  const eqA = (o: number) => !differs(gv[o], dval(h, 0, o));
  const fz = { ...fazitStep(rng, kind, ["sprung", "knick", "ruck", "glatt"], `Stimmen bei x = 0 Wert, Steigung und Krümmung von $${gTex}$ mit dem Polynom $${P(h)}$ rechts überein?`, rows, "Alle drei Ebenen nebeneinander legen."), hintRetry: `Bei x = 0 ist der Wert ${eqA(0) ? "gleich" : "verschieden"}, die Steigung ${eqA(1) ? "gleich" : "verschieden"} und die Krümmung ${eqA(2) ? "gleich" : "verschieden"}. Prüfe die höchste gleiche Stufe.` };
  return { steps: [...ordSteps, { ...fz, content: [...intro, ...fz.content] }], context: `nt3A ${kind}` };
}

export interface Three { ps: Poly[]; seams: number[]; actual: Seam[]; dif: number[][] }
export function build3(rng: Rng, kinds: Seam[], gentle = false): Three {
  return retry(() => {
    const s1 = randInt(rng, -2, 0), s2 = s1 + randInt(rng, 2, 3);
    const p0: Poly = [randInt(rng, -2, 3), pick(rng, [1, 2, -1, -2, 0.5 * 2])];
    const diff = (k: Seam) => (k === "sprung" ? [pick(rng, [-2, -1, 1, 2]), pick(rng, [0, 1, -1])] : k === "knick" ? [0, pick(rng, [-2, -1, 1, 2, 3])] : [0, 0]);
    const [dv1, ds1] = diff(kinds[0]);
    const c2 = pick(rng, [1, -1, 2, -2, 1, 1]);
    const v1 = val(p0, s1) + dv1, sl1 = dval(p0, s1, 1) + ds1;
    const p1 = trim(add(add([v1 - sl1 * s1 + 0], [0, sl1]), scale(mul([-s1, 1], [-s1, 1]), c2)));
    const [dv2, ds2] = diff(kinds[1]);
    const v2 = val(p1, s2) + dv2, sl2 = dval(p1, s2, 1) + ds2;
    const p2: Poly = [v2 - sl2 * s2, sl2];
    const ps = [p0, p1, p2];
    if (!ps.every(polyOk)) return null;
    const seams = [s1, s2];
    const actual = seams.map((s, i) => { const a = dval(ps[i], s, 0), b = dval(ps[i + 1], s, 0); const c = dval(ps[i], s, 1), d = dval(ps[i + 1], s, 1); return differs(a, b) ? "sprung" : differs(c, d) ? "knick" : "glatt"; }) as Seam[];
    const dif = seams.map((s, i) => [cl(val(ps[i + 1], s) - val(ps[i], s)), cl(dval(ps[i + 1], s, 1) - dval(ps[i], s, 1))]);
    if (gentle && ps.some((p) => trim(p).some((c) => Math.abs(c) > 12))) return null;
    return { ps, seams, actual, dif };
  });
}

function nahtL3B(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const kinds = [pick(rng, ["sprung", "knick", "glatt", "knick"] as Seam[]), pick(rng, ["sprung", "knick", "glatt", "knick"] as Seam[])];
    const { ps, seams, actual, dif } = build3(rng, kinds);
    const [s1, s2] = seams;
    const nm = fname(rng);
    const pw = makePw(nm, ps, seams, ["L", "L"]);
    const intro: Content[] = [pwMath(pw)];
    const gaps = dif.map((d) => [N(d[0]), N(d[1])]);
    const tab: Content = { t: "table", head: [["Nahtstelle"], ["Wert rechts − Wert links"], ["Steigung rechts − Steigung links"]], rows: seams.map((s, i) => [[`x = ${tN(s)}`], [gaps[i][0]], [gaps[i][1]]]) };
    const st1 = { ...step("Berechne an jeder Nahtstelle die Differenz von rechts minus links.", [...intro, tab], `Bilde bei x = ${tN(seams[0])} und x = ${tN(seams[1])} jeweils rechts minus links, erst für die Werte, dann für die Steigungen.`, dif.map((d, i) => `x = ${tN(seams[i])}: ${tN(d[0])}; ${tN(d[1])}`).join("; "),
      seams.map((s, i) => W(`Naht x = ${tN(s)}`, "Rechtes Stück minus linkes Stück.", aligned([`${nm}_{\\text{rechts}}(${tx(s)})-${nm}_{\\text{links}}(${tx(s)})&=${tx(val(ps[i + 1], s))}-${tp(val(ps[i], s))}=${tx(dif[i][0])}`, `${nm}_{\\text{rechts}}'(${tx(s)})-${nm}_{\\text{links}}'(${tx(s)})&=${tx(dval(ps[i + 1], s, 1))}-${tp(dval(ps[i], s, 1))}=${tx(dif[i][1])}`])))), hintRetry: `Beginne bei x = ${tN(seams[0])}: rechter Wert minus linker Wert, dann rechte Steigung minus linke. Verfahre bei x = ${tN(seams[1])} genauso.` };
    const L = ["nicht stetig", "stetig, aber mit Knick", "stetig und knickfrei"];
    const order = shuffle(rng, [0, 1, 2]);
    const opts = order.map((i) => L[i]);
    const idx = (k: Seam) => order.indexOf(k === "sprung" ? 0 : k === "knick" ? 1 : 2);
    const sel1 = (i: number) => selGap(opts, idx(actual[i]), Object.fromEntries(opts.map((name, j) => [j,
      name === L[0] ? (actual[i] === "sprung" ? `Der Wertunterschied ist ${tN(dif[i][0])} ≠ 0.` : `Bei x = ${tN(seams[i])} sind die Werte gleich (Unterschied 0): kein Sprung.`)
        : name === L[1] ? (actual[i] === "sprung" ? `Der Wertunterschied ist ${tN(dif[i][0])} ≠ 0: Die Stücke treffen sich nicht.` : actual[i] === "knick" ? `Der Steigungsunterschied ist ${tN(dif[i][1])} ≠ 0.` : `Der Steigungsunterschied ist 0: kein Knick.`)
          : (actual[i] === "glatt" ? "Wert- und Steigungsunterschied sind 0." : actual[i] === "knick" ? `Der Steigungsunterschied ist ${tN(dif[i][1])} ≠ 0: Es gibt einen Knick.` : `Der Wertunterschied ist ${tN(dif[i][0])} ≠ 0: Die Stücke treffen sich nicht.`)])));
    const st2 = { ...step("Beurteile jede Nahtstelle.", [...intro, tab.t === "table" ? { ...tab, rows: tab.rows.map((r, i) => [r[0], [tN(dif[i][0])], [tN(dif[i][1])]]) } : tab, { t: "text", parts: [`Bei x = ${tN(s1)} ist f `, sel1(0), `. Bei x = ${tN(s2)} ist f `, sel1(1), "."] }],
      `Lies bei x = ${tN(seams[0])} und x = ${tN(seams[1])} zuerst den Wertunterschied ab, dann den Steigungsunterschied.`, actual.map((k, i) => `x = ${tN(seams[i])}: ${k === "sprung" ? L[0] : k === "knick" ? L[1] : L[2]}`).join("; "),
      [W("Beurteilung", "Erst auf den Wertunterschied schauen, dann auf den Steigungsunterschied.", aligned(seams.map((s, i) => `x=${tx(s)}&:\\quad ${tx(dif[i][0])}${differs(dif[i][0], 0) ? "\\neq" : "="}0,\\ ${tx(dif[i][1])}${differs(dif[i][1], 0) ? "\\neq" : "="}0\\Rightarrow\\text{${actual[i] === "sprung" ? L[0] : actual[i] === "knick" ? L[1] : L[2]}}`)))]), hintRetry: `An x = ${tN(seams[0])} ist der Wertunterschied ${tN(dif[0][0])} und der Steigungsunterschied ${tN(dif[0][1])}. Welche Beurteilung passt dazu?` };
    return { steps: [st1, st2], context: `nt3B ${actual.join("/")}` };
  });
}

abschnBlocks1.push(blk("abschn-nahtstelle-pruefen", byLevel((_l, r) => nahtL1(r), (_l, r) => nahtL2(r), (_l, r) => (rng_ok(r) ? nahtL3A(r) : nahtL3B(r)))));
function rng_ok(r: Rng): boolean { return r() < 0.5; }
void at; void text; void cl;
