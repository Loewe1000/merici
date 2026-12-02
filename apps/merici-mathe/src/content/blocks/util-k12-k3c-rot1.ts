// Jahrgang 12/13 · Kapitel 3.7 (Teil 1, eA): rotation-koerper-deuten, rotation-zylindersumme.
// Maße ganzzahlig bzw. endliche Dezimalzahlen; kein Taschenrechner. Körper werden benannt (Profilfläche im Koordinatensystem).

import type { BlockDef, Content, Rng } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import { N, TG, W, aligned, cl, coordOf, dec, dtex, pick, qInp, qMul, qSub, qText, qTex, qVal, Qn, retry, step, window2, qFrom, type Q } from "./util-k12-k3c";
import { mcq } from "./util-k12-k2";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { pmT } from "./util-k12-k3";

export const rotBlocks1: BlockDef[] = [];
const T = (v: number) => dtex(v);

// ===========================================================================
// 1. rotation-koerper-deuten

const BODIES = ["Zylinder", "Kegel", "Kegelstumpf", "Kugel", "Halbkugel"];
const BODY_MSG: Record<string, string> = {
  Zylinder: "waagerecht verlaufen (konstanter Abstand zur x-Achse)",
  Kegel: "eine Gerade sein, die an der x-Achse endet",
  Kegelstumpf: "eine Gerade sein, die an beiden Enden Abstand zur x-Achse hat",
  Kugel: "ein Halbkreis sein, der beidseitig der y-Achse liegt",
  Halbkugel: "ein Viertelkreis sein",
  Hohlzylinder: "ein Streifen sein, der nicht an der x-Achse anliegt",
};

function bodyChoice(rng: Rng, right: string, extra: string[] = [], row = 0) {
  const names = [...BODIES, ...extra];
  const wrongs = names.filter((n) => n !== right).map((n) => ({
    text: n,
    message: `Für ${n === "Kegelstumpf" || n === "Kegel" || n === "Zylinder" || n === "Hohlzylinder" ? "einen" : "eine"} ${n} müsste die Profillinie ${BODY_MSG[n]}.`,
    why: "Entscheidend ist, wie weit der Rand der Fläche von der x-Achse entfernt ist – das ist der Radius.",
    next: "Beschreibe, wie sich der Abstand der Profillinie zur x-Achse von links nach rechts ändert.",
    tag: "falscher Körper",
    short: "Radius entlang der Achse.",
  }));
  return mcq(rng, right, wrongs.map((w) => ({ ...w, row })), wrongs.length + 1);
}

/** Profilfläche: Graph nur über der Fläche (links kein Stummel an der Achsenbeschriftung); zählt wie die frühere Fassung */
function regionCoord(w: ReturnType<typeof window2>, fn: string, from: number, to: number): Content {
  const old = coordOf(w, { graphs: [{ fn, label: "f" }], areas: [{ fn, from, to, sign: "pos" }] }) as Content;
  return keyLike(coordOf(w, { graphs: [{ fn, label: "f", domain: [from, to] }], areas: [{ fn, from, to, sign: "pos" }] }) as Content, old);
}

const LE = " LE";

/** Rotationskörper zur Profilfläche (Schieber „Drehen“): nur im Lösungsweg, vor der Wahl würde er die Antwort zeigen */
type Dim3 = { from: [number, number, number]; to: [number, number, number]; text: string; color?: "coral" | "blue" };
// Achsen ohne Zahlen (die Ticks drängten sich am Ursprung); Radius und Höhe stehen als Maßpfeile am Körper
const revolveOf = (fn: string, from: number, to: number, dims?: Dim3[]): Content => ({ t: "solid3d", axes: true, numbers: false, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn, from, to, sweep: true }], view: { az: 10, el: 14 }, ...(dims ? { dims } : {}) } as Content);
const withBody = (line: ReturnType<typeof W>, fn: string, from: number, to: number, dims?: Dim3[]) => ({ ...line, show: [revolveOf(fn, from, to, dims)] });
/** Radius r (an der Stelle xr) und Höhe h (unter dem Körper) als Maßpfeile ohne Zahlen */
const rhDims = (xr: number, R: number, L: number): Dim3[] => [
  { from: [xr, 0, 0], to: [xr, 0, R], text: "r", color: "coral" },
  { from: [0, 0, -R - 0.35], to: [L, 0, -R - 0.35], text: "h", color: "blue" },
];
function rBox(_label: string, ans: number, mist: ReturnType<typeof pmT>[] = []) { return N(ans, mist); }

function deutenLv1(rng: Rng) {
  const kind = pick(rng, ["rect", "tri1", "tri2"] as const);
  const R = pick(rng, [1, 2, 3, 4]), L = pick(rng, [2, 3, 4, 5, 6, 7]);
  const w = window2(0, L + 1, 0, R + 1);
  let fn: string, right: string;
  if (kind === "rect") { fn = String(R); right = "Zylinder"; }
  else if (kind === "tri1") { fn = `${cl(R / L, 6)}*x`; right = "Kegel"; }
  else { fn = `${R}-${cl(R / L, 6)}*x`; right = "Kegel"; }
  // Dreiecke nur mit sauberer Steigung (R/L endlich oder Gitterpunkte)
  const s1 = step(
    "Die gefärbte Fläche rotiert um die x-Achse. Welcher Körper entsteht?",
    [regionCoord(w, fn, 0, L), bodyChoice(rng, right)],
    `Verfolge den Rand der Fläche von $x=0$ bis $x=${L}$: Wie verändert sich sein Abstand zur $x$-Achse?`,
    right,
    [withBody(W("Profil lesen", kind === "rect" ? "Der Abstand zur x-Achse ist überall gleich: Zylinder." : "Der Abstand wächst bzw. schrumpft gleichmäßig auf 0: Kegel.", `\\text{${right}}`), fn, 0, L, rhDims(kind === "tri1" ? L : 0, R, L))],
  );
  const a0 = kind === "rect" ? R : kind === "tri1" ? 0 : R;
  const aL = kind === "rect" ? R : kind === "tri1" ? R : 0;
  s1.hintRetry = `Bei $x=0$ ist der Abstand zur $x$-Achse ${a0} LE, bei $x=${L}$ sind es ${aL} LE. Prüfe, ob er gleich bleibt oder gleichmäßig wächst oder schrumpft.`;
  const s2 = step(
    "Gib Radius r und Höhe h des Körpers in Längeneinheiten (LE) an.",
    [{ t: "text", parts: ["r = ", rBox("r", R, [pmT(L, "Das ist die Länge entlang der x-Achse, also die Höhe.", "Radius und Höhe sind vertauscht.", "Der Radius ist der Abstand zur Drehachse.", "Radius und Höhe vertauscht", 0, "Radius = Abstand zur Achse.")]), LE, ", h = ", rBox("h", L, [pmT(R, "Das ist der größte Abstand zur Achse, also der Radius.", "Radius und Höhe sind vertauscht.", "Die Höhe liegt entlang der Drehachse.", "Radius und Höhe vertauscht", 0, "Höhe entlang der x-Achse.")]), LE] }],
    `Welcher Abstand zur $x$-Achse ist der Radius, und welche Strecke bis $x=${L}$ ist die Höhe?`,
    `r = ${R} LE, h = ${L} LE`,
    [W("Maße", "Radius = größter Abstand zur x-Achse, Höhe = Länge entlang der x-Achse.", `r=${R}\\,\\text{LE},\\quad h=${L}\\,\\text{LE}`)],
  );
  return { steps: [s1, s2], context: kind };
}

function deutenLv2(rng: Rng) {
  const kind = pick(rng, ["trap", "halb", "viertel", "integral"] as const);
  if (kind === "trap") {
    const r1 = pick(rng, [1, 2, 3]), r2 = pick(rng, [3, 4, 5]), L = pick(rng, [2, 3, 4, 5]);
    const flip = rng() < 0.5;
    const a = flip ? r2 : r1, b = flip ? r1 : r2;
    if ((b - a) % L !== 0 && Math.abs(((b - a) / L) * 4 - Math.round(((b - a) / L) * 4)) > 1e-9) return null;
    const fn = `${a}+${cl((b - a) / L, 6)}*x`.replace("+-", "-");
    const w = window2(0, L + 1, 0, Math.max(a, b) + 1);
    const s1 = step("Die gefärbte Fläche rotiert um die x-Achse. Welcher Körper entsteht?", [regionCoord(w, fn, 0, L), bodyChoice(rng, "Kegelstumpf")], `An den Enden ist der Abstand zur Achse ${a} LE und ${b} LE groß: Welcher Körper entsteht?`, "Kegelstumpf", [withBody(W("Profil lesen", "Der Radius ist an beiden Enden größer als 0 und ändert sich gleichmäßig: Kegelstumpf.", "\\text{Kegelstumpf}"), fn, 0, L)]);
    const small = Math.min(a, b), big = Math.max(a, b);
    const s2 = step("Gib den kleineren Radius, den größeren Radius und die Höhe in LE an.", [{ t: "text", parts: ["kleiner Radius ", N(small), LE, ", größerer Radius ", N(big), LE, ", Höhe ", N(L), LE] }], `Lies an $x=0$ und $x=${L}$ die Abstände zur $x$-Achse ab: Das sind die beiden Radien.`, `${small} LE, ${big} LE, ${L} LE`, [W("Maße", "Radien an den Enden ablesen, Höhe = Länge entlang der x-Achse.", `r_{1}=${small}\\,\\text{LE},\\ r_{2}=${big}\\,\\text{LE},\\ h=${L}\\,\\text{LE}`)]);
    return { steps: [s1, s2], context: "trap" };
  }
  if (kind === "halb" || kind === "viertel") {
    const R = pick(rng, [2, 3, 4, 5]);
    const full = kind === "halb";
    const w = window2(full ? -R - 1 : 0, R + 1, 0, R + 1);
    const fn = `sqrt(${R * R}-x^2)`;
    const right = full ? "Kugel" : "Halbkugel";
    const s1 = step("Die gefärbte Fläche rotiert um die x-Achse. Welcher Körper entsteht?", [regionCoord(w, fn, full ? -R : 0, R), bodyChoice(rng, right)], full ? `Der Bogen reicht von $x=${-R}$ bis $x=${R}$: Welcher Körper entsteht bei der Drehung?` : `Der Bogen reicht von $x=0$ bis $x=${R}$: Welcher Körper entsteht bei der Drehung?`, right, [withBody(W("Profil lesen", full ? "Ein Halbkreis um die x-Achse gedreht ergibt eine Kugel." : "Ein Viertelkreis um die x-Achse gedreht ergibt eine Halbkugel.", `\\text{${right}}`), fn, full ? -R : 0, R)]);
    const s2 = step("Wie groß ist der Radius des Körpers in LE?", [{ t: "text", parts: ["r = ", N(R, [pmT(2 * R, "Das ist der Durchmesser.", "Du hast die ganze Breite der Fläche genommen.", "Der Radius reicht vom Mittelpunkt zum Rand.", "Durchmesser statt Radius", 0, "Radius, nicht Durchmesser.")]), LE] }], "Der Bogen hat bei $x=0$ seinen höchsten Punkt: Wie weit liegt er über der $x$-Achse?", `r = ${R} LE`, [W("Radius", "Der höchste Punkt des Bogens liegt R über der Achse.", `r=${R}\\,\\text{LE}`)]);
    return { steps: [s1, s2], context: kind };
  }
  // Integral → Zylinder
  const R = pick(rng, [2, 3, 4]), L = pick(rng, [3, 4, 5, 6, 7]);
  const s1 = step(`Das Volumen eines Rotationskörpers ist $V=\\pi\\int_{0}^{${L}} ${R * R}\\,\\mathrm{d}x$. Welcher Körper ist es?`, [bodyChoice(rng, "Zylinder")], `Der Integrand ${R * R} ist konstant: Welchen Radius hat damit jeder Querschnitt?`, "Zylinder", [withBody(W("Integrand", "f(x)² = konstant, also ist der Radius konstant.", `f(x)^{2}=${R * R}\\ \\Rightarrow\\ f(x)=${R}`), String(R), 0, L)]);
  s1.hintRetry = `Aus $f(x)^{2}=${R * R}$ folgt $f(x)=${R}$. Welcher Körper hat an jeder Stelle diesen Radius?`;
  const s2 = step("Gib Radius und Höhe in LE an.", [{ t: "text", parts: ["r = ", N(R, [pmT(R * R, "Das ist r², der Integrand.", "Der Integrand ist f(x)², nicht f(x).", "Ziehe die Wurzel aus dem Integranden.", "r² statt r", 0, "r = √(r²).")]), LE, ", h = ", N(L), LE] }], `Ziehe aus dem Integranden ${R * R} die Wurzel; die Strecke von $0$ bis ${L} ist die Höhe.`, `r = ${R} LE, h = ${L} LE`, [W("Maße", "r² = Integrand, h = obere minus untere Grenze.", `r=\\sqrt{${R * R}}=${R}\\,\\text{LE},\\ h=${L}-0=${L}\\,\\text{LE}`)]);
  return { steps: [s1, s2], context: "integral" };
}

function deutenLv3(rng: Rng) {
  const kind = pick(rng, ["kegel", "hohl", "faktor"] as const);
  if (kind === "kegel") {
    const m = pick(rng, [1, 2, 3, 0.5, 1.5, 4]), L = pick(rng, [2, 3, 4, 5, 6]);
    const mm = m * m;
    const s1 = step(`Das Volumen eines Rotationskörpers ist $V=\\pi\\int_{0}^{${L}} ${mm === 1 ? "" : T(mm)}x^{2}\\,\\mathrm{d}x$. Welcher Körper ist es?`, [bodyChoice(rng, "Kegel")], `Wie ändert sich $f(x)$, wenn $f(x)^2=${mm === 1 ? "" : T(mm)}x^2$ gilt?`, "Kegel", [W("Integrand", "f(x)² = m²x², also f(x) = m·x: Der Radius wächst gleichmäßig von 0.", `f(x)=${T(m)}\\,x`)]);
    s1.hintRetry = `Der Radius wächst von $0$ bei $x=0$ bis ${dec(m * L)} LE bei $x=${L}$. Welcher Körper passt zu einem gleichmäßig wachsenden Radius?`;
    const s2 = step("Gib Radius und Höhe des Kegels in LE an.", [{ t: "text", parts: ["r = ", N(cl(m * L), [pmT(mm * L * L, "Das ist r², nicht r.", "Du hast nicht die Wurzel gezogen.", "Der Radius ist f an der Stelle der oberen Grenze.", "r² statt r", 0, "f(L) berechnen.")]), LE, ", h = ", N(L), LE] }], `Der Radius ist $f$ an der Stelle $x=${L}$, die Höhe reicht von $0$ bis $${L}$.`, `r = ${dec(m * L)} LE, h = ${L} LE`, [W("Maße", "r = f(L), h = L.", `r=f(${L})=${m === 1 ? "" : `${T(m)}\\cdot `}${L}=${T(m * L)}\\,\\text{LE},\\ h=${L}\\,\\text{LE}`)]);
    return { steps: [s1, s2], context: "kegel" };
  }
  if (kind === "hohl") {
    const R = pick(rng, [3, 4, 5, 6]), r = pick(rng, [1, 2, 3, 4].filter((x) => x < R)), L = pick(rng, [2, 3, 4, 5, 6]);
    const rightT = `Zylinder mit r = ${R}, aus dem ein Zylinder mit r = ${r} ausgebohrt ist`;
    const opts = [
      { text: `Zylinder mit r = ${R}, aus dem ein Kegel mit r = ${r} ausgebohrt ist`, message: "Der Innenteil hat in jedem Querschnitt denselben Radius: ein Zylinder, kein Kegel.", why: "Der zweite Summand r² ist konstant.", tag: "Kegel im Innern" },
      { text: `Zylinder mit r = ${R} und ein Zylinder mit r = ${r} nebeneinander`, message: "Das Minus im Integranden bedeutet: Der innere Körper wird weggenommen, nicht angefügt.", why: "Die Querschnittsfläche ist π(R² − r²): ein Kreisring.", tag: "addiert statt subtrahiert" },
      { text: `Zylinder mit dem Radius ${R - r}`, message: "Die Radien werden nicht vor dem Quadrieren subtrahiert: R² − r² ist nicht (R − r)².", why: "Die Querschnittsfläche ist ein Kreisring.", tag: "Radien subtrahiert" },
    ].map((o) => ({ ...o, next: "Beschreibe den Querschnitt: Kreis mit Radius R, aus dem ein Kreis mit Radius r fehlt.", short: "Kreisring." }));
    const s1 = step(`Für das Volumen eines Rotationskörpers gilt $V=\\pi\\int_{0}^{${L}} \\left(${R}^{2}-${r}^{2}\\right)\\mathrm{d}x$. Welcher Körper ist es?`, [mcq(rng, rightT, opts, opts.length + 1)], `Welcher Radius gehört zu $\\pi\\cdot${R}^2$, welcher zu $\\pi\\cdot${r}^2$? Prüfe für jede Möglichkeit, welcher Körper zu diesen beiden Radien passt.`, rightT, [W("Integrand", "Außenzylinder minus Innenzylinder.", `\\pi\\left(${R}^{2}-${r}^{2}\\right)\\cdot ${L}`)]);
    const s2 = step("Gib Außenradius und Innenradius in LE an.", [{ t: "text", parts: ["Außenradius ", N(R, [pmT(R * R, "Das ist R², nicht R.", "Du hast nicht die Wurzel gezogen.", "Der Integrand ist R² − r².", "R² statt R", 0, "Wurzel ziehen.")]), LE, ", Innenradius ", N(r), LE] }], `Ziehe aus $${R}^2$ und $${r}^2$ die Wurzel: Welche beiden Radien stecken im Integranden?`, `${R} LE, ${r} LE`, [W("Maße", `R² = ${R * R}, r² = ${r * r}.`, `R=\\sqrt{${R * R}}=${R}\\,\\text{LE},\\ r=\\sqrt{${r * r}}=${r}\\,\\text{LE}`)]);
    return { steps: [s1, s2], context: "hohl" };
  }
  const k = pick(rng, [2, 3, 4, 5, 0.5]);
  const ans = k * k;
  const s0 = step(`Eine Fläche rotiert um die x-Achse und erzeugt einen Körper mit dem Volumen $V$. Jetzt wird jeder Funktionswert mit ${dec(k)} multipliziert ($f$ wird durch $${T(k)}\\cdot f$ ersetzt). Mit welchem Faktor ändert sich der Radius jedes Querschnitts?`, [{ t: "text", parts: ["Faktor: ", N(k)] }], `Der Radius eines Querschnitts ist $r=f(x)$. Setze in $r$ den neuen Wert $${T(k)}f(x)$ ein und vergleiche mit dem alten Radius.`, `Faktor ${dec(k)}`, [W("Radius", "Radius = f(x).", `r_{\\text{neu}}=${T(k)}\\cdot f(x)`)]);
  const s1 = step("Mit welchem Faktor ändert sich das Volumen?", [{ t: "text", parts: ["Faktor: ", N(ans, [pmT(k, "Das ist der Faktor für den Radius, nicht für das Volumen.", "Im Integral steht f(x)² – der Faktor wird mit quadriert.", "Setze k·f in π∫ f² ein.", "Faktor für Radius", 0, "Quadrat beachten.")])] }], `Der Radius wird mit ${dec(k)} multipliziert: Wie wirkt sich das auf $f(x)^2$ im Integral aus?`, `Faktor ${dec(ans)}`, [W("Integrand", "(k·f)² = k²·f².", `V_{\\text{neu}}=\\pi\\int\\left(${T(k)}\\cdot f(x)\\right)^{2}\\mathrm{d}x=${T(k)}^{2}\\cdot V=${T(ans)}\\cdot V`)]);
  return { steps: [s0, s1], context: "faktor" };
}

rotBlocks1.push(blk("rotation-koerper-deuten", byLevel((_l, r) => retry(() => deutenLv1(r)), (_l, r) => retry(() => deutenLv2(r)), (_l, r) => retry(() => deutenLv3(r)))));

// ===========================================================================
// 2. rotation-zylindersumme

const PAIRS: [number, number][] = [[3, 3], [4, 4], [5, 5], [6, 3], [4, 2], [2, 4], [3, 2], [6, 2]];

interface ZS { m: Q; b: Q; L: number; n: number; mode: "unter" | "ober" }
const fOf = (z: ZS, x: number): number => qVal(z.m) * x + qVal(z.b);

function zyl(rng: Rng, level: 1 | 2 | 3) {
  const [L, n] = pick(rng, PAIRS);
  const dx = L / n;
  const m = pick(rng, [Qn(1), Qn(2), Qn(1, 2), Qn(3), Qn(3, 2)]);
  const b = level === 2 ? pick(rng, [Qn(1), Qn(2)]) : Qn(0);
  const mode = pick(rng, ["unter", "ober"] as const);
  const z: ZS = { m, b, L, n, mode };
  const xs = Array.from({ length: n }, (_, i) => cl(mode === "unter" ? i * dx : (i + 1) * dx));
  const rs = xs.map((x) => cl(fOf(z, x)));
  const sum = cl(dx * rs.reduce((s, r) => s + r * r, 0));
  if (Math.abs(sum * 1000 - Math.round(sum * 1000)) > 1e-6) return null;
  const fTex = `f(x)=${b.n === 0 ? "" : ""}${qVal(m) === 1 ? "" : T(qVal(m))}x${b.n === 0 ? "" : "+" + T(qVal(b))}`;
  const topY = fOf(z, L);
  const w = window2(0, L + 1, 0, topY + 1);
  const rects: { points: [number, number][]; fill: boolean; hatch: "accent" }[] = xs.map((x, i) => {
    const x0 = cl(i * dx), x1 = cl((i + 1) * dx);
    const h = fOf(z, x);
    return { points: [[x0, 0], [x0, h], [x1, h], [x1, 0]], fill: false, hatch: "accent" as const };
  });
  // x-Achse höchstens jede ganze Zahl beschriften („3“ und „3,5“ liefen auf dem Handy zusammen); zählt wie vorher
  const coord0 = coordOf(w, { graphs: [{ fn: `${cl(qVal(m), 6)}*x+${cl(qVal(b), 6)}`, label: "f" }], polygons: rects as never });
  const coord = keyLike({ ...coord0, xLabelEvery: Math.max(1, w.xStep) } as Content, coord0);
  const word = mode === "unter" ? "Untersumme (die Zylinder liegen innerhalb des Körpers)" : "Obersumme (die Zylinder umschließen den Körper)";
  const intro: Content = { t: "text", parts: [`Die Fläche unter dem Graphen von $${fTex}$ über $[0; ${L}]$ rotiert um die x-Achse. Das Volumen wird mit ${n} gleich breiten Zylindern angenähert: ${word}.`] };
  const sA = step("Wie breit ist jeder Zylinder?", [coord, { t: "text", parts: ["Δx = ", N(dx, [pmT(L, "Das ist die Länge des ganzen Intervalls.", "Du hast nicht durch die Anzahl der Zylinder geteilt.", "Teile die Länge durch die Anzahl der Zylinder.", "ganze Länge", 0, "Länge : Anzahl.")]), " LE"] }], `Die ${n} Zylinder füllen das Intervall von $0$ bis ${L}. Wie viel Länge entfällt auf einen Streifen?`, `Δx = ${dec(dx)} LE`, [W("Breite", "Länge : Anzahl.", `\\Delta x=\\frac{${L}}{${n}}=${T(dx)}`)]);
  const head: Content[] = [coord];
  const tableRows = xs.map((x, i) => [[`${i + 1}`], [dec(x)], [N(rs[i], mode === "unter" && i + 1 < n ? [pmT(cl(fOf(z, xs[i] + dx)), "Das ist der Radius am rechten Rand; hier gilt die Untersumme (linker Rand).", "Du hast die falsche Stelle des Streifens genommen.", "Welche Seite des Streifens ist für die Untersumme maßgeblich?", "falscher Rand", 0, "Linker Rand.")] : mode === "ober" && i > 0 ? [pmT(cl(fOf(z, xs[i] - dx)), "Das ist der Radius am linken Rand; hier gilt die Obersumme (rechter Rand).", "Du hast die falsche Stelle des Streifens genommen.", "Welche Seite des Streifens ist für die Obersumme maßgeblich?", "falscher Rand", 0, "Rechter Rand.")] : [])]] as never);
  const sB = step("Bestimme den Radius jedes Zylinders.", [...head, { t: "table", head: [["Nr."], ["Stelle x"], ["Radius r"]], rows: tableRows } as Content], `Der erste Streifen reicht von $0$ bis ${T(dx)}: Welche Kante liefert bei der ${mode === "unter" ? "Untersumme" : "Obersumme"} den Radius?`, `Radien: ${rs.map(dec).join("; ")}`, [W("Radien", `f an der Stelle des ${mode === "unter" ? "linken" : "rechten"} Randes.`, aligned(xs.map((x, i) => `r_{${i + 1}}&=f(${T(x)})=${T(rs[i])}`)))]);
  const sumTex = rs.map((r) => `${T(r)}^{2}`).join("+");
  const sC = step(
    `Berechne das Volumen der ${mode === "unter" ? "Untersumme" : "Obersumme"} als Vielfaches von $\\pi$.`,
    [{ t: "text", parts: ["V ≈ ", N(sum, [pmT(rs.reduce((s, r) => s + r * r, 0), "Der Faktor Δx fehlt: Jeder Zylinder hat die Höhe Δx.", "Du hast nur die Radiusquadrate addiert.", "Zylinder: V = π · r² · Δx.", "Δx fehlt", 0, "Mal Δx.")]), "π"] }],
    `Ein Zylinder hat das Volumen $\\pi\\cdot r^2\\cdot\\Delta x$. Welches $r^2$ gehört zum ersten der ${n} Streifen von $0$ bis $${L}$?`,
    `V ≈ ${dec(sum)}π`,
    [W("Zylindersumme", "π · Δx · (Summe der Radiusquadrate).", `V\\approx\\pi${dx === 1 ? "" : `\\cdot ${T(dx)}`}\\cdot\\left(${sumTex}\\right)=${T(sum)}\\,\\pi`)],
  );
  const positives = rs.filter((r) => r > 0).length;
  if (positives > 1) {
    const kIdx = rs.findIndex((r) => r > 0);
    const r0 = rs[kIdx];
    sC.hintRetry = `Der Zylinder an der Stelle $x=${T(xs[kIdx])}$ hat $r^{2}\\cdot\\Delta x=${T(r0)}^{2}\\cdot${T(dx)}=${T(r0 * r0 * dx)}$. Addiere die übrigen ${n - 1} Zylinder genauso.`;
  }
  // drehbarer Körper mit den Zylinderscheiben; Radius je Scheibe als Maß ohne Zahl (die Werte werden in der Tabelle bestimmt).
  // Achsen ohne Zahlen und kurz (y nur angedeutet, z nur nach oben): weniger Beschriftung, größerer Körper
  const R = fOf(z, L);
  const body = keyless<Content>({ t: "solid3d", axes: { pos: [L + 0.6, 0.8, R + 0.6], neg: [0, 0, 0] }, numbers: false, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn: `${cl(qVal(m), 6)}*x+${cl(qVal(b), 6)}`, from: 0, to: L, discs: { n, mode: mode === "unter" ? "under" : "over" }, color: "blue" }],
    // flacher Blick fast von vorn: die gleich breiten Scheiben stehen nebeneinander; Radius je Scheibe als Maß (ohne Zahl)
    view: { az: -10, el: 12 }, dims: xs.flatMap((x, i) => (fOf(z, x) > 1e-9 ? [{ from: [cl((i + 0.5) * dx), 0, 0] as [number, number, number], to: [cl((i + 0.5) * dx), 0, -cl(fOf(z, x))] as [number, number, number], ...(n <= 4 ? { text: `r${"₁₂₃₄₅₆₇₈₉"[i] ?? ""}` } : {}), color: "coral" as const }] : [])) });
  if (level < 3) return { intro: [intro, body], steps: [sA, sB, sC], context: `${mode}` };
  // Stufe 3: Vergleich mit dem Kegelvolumen
  const coneQ = qMul(qMul(m, m), Qn(L ** 3, 3));
  const sumQ = qFrom(sum);
  const dq = mode === "unter" ? qSub(coneQ, sumQ) : qSub(sumQ, coneQ);
  const sD = step(
    `Der Körper ist ein Kegel mit $r=${T(fOf(z, L))}$ und $h=${L}$. Wie groß ist der Unterschied zwischen dem exakten Kegelvolumen und der Zylindersumme? Gib ihn als Vielfaches von $\\pi$ an.`,
    [{ t: "math", tex: "\\Delta V=\\slot{0}\\,\\pi", slots: [TG(qInp(dq), ["x"], [{ term: qInp(sumQ), message: "Das ist die Zylindersumme, nicht der Unterschied.", why: "Der Kegelwert fehlt in deiner Rechnung.", next: "Berechne zuerst V = ⅓·π·r²·h.", tag: "Zylindersumme statt Differenz", row: 0, short: "Kegelvolumen abziehen." } as never], { fraction: true, powers: true, exp: true })] }],
    `Der Kegel hat $r=${T(fOf(z, L))}$ und $h=${L}$: Was kommt mit $V=\\frac{1}{3}\\pi r^2 h$ heraus?`,
    `ΔV = ${qText(dq)}π`,
    [withBody(W("Kegelvolumen", "V = ⅓ π r² h.", `V_{\\text{Kegel}}=\\frac{1}{3}\\pi\\cdot ${T(fOf(z, L))}^{2}\\cdot ${L}=${qTex(coneQ)}\\,\\pi`), `${cl(qVal(m), 6)}*x`, 0, L, rhDims(L, R, L)), W("Unterschied", mode === "unter" ? "Die Untersumme ist kleiner als das Kegelvolumen." : "Die Obersumme ist größer als das Kegelvolumen.", `\\Delta V=${mode === "unter" ? `${qTex(coneQ)}-${T(sum)}` : `${T(sum)}-${qTex(coneQ)}`}=${qTex(dq)}`)],
  );
  sD.hintRetry = `Mit $r=${T(fOf(z, L))}$ und $h=${L}$ ergibt $V_{\\text{Kegel}}=\\frac{1}{3}\\pi r^{2}h$ den Wert $${qTex(coneQ)}\\,\\pi$. Bilde daraus und aus der Zylindersumme die Differenz.`;
  return { intro: [intro, body], steps: [sB, sC, sD], context: `kegel-${mode}` };
}

rotBlocks1.push(blk("rotation-zylindersumme", byLevel((_l, r) => retry(() => zyl(r, 1)), (_l, r) => retry(() => zyl(r, 2)), (_l, r) => retry(() => zyl(r, 3)))));
