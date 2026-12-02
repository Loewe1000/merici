// Jahrgang 12/13 · Kapitel 6.4 (Datei k12-k6c): ebene-lage-sachkontext, ebene-lage-wuerfel.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.4.

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { cleanTidy } from "./util-k12-k5s";
import {
  W, regIn, ptInput, vecInput, texPt, texVec, texPl, mt, mx, text, tn, tp, cl, fm, pick, coin, randInt, randV, step, shuffle, N, pm,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, primitivePl, plFromNormal, plFromPoints, plFromParam, anyPoint, lineVsPlane, onPl, retry, txtPl, nearHalf, space, box3, planePiece,
  rowEqTex, mulTex, tSolve, type Pl, type V3, type Wrong,
} from "./util-k12-k6";
import { randPl6, nf, mixChoice, vT, take, type NFWrong } from "./util-k12-k6a";
import { kgSame, fracInput, kgInput2 } from "./util-k12-k6c";
import { axesOf, boxOf, planePiece as clipPlane, taskFigs, workedFigT, type P3 } from "./util-k12-k6-skizze";

export const ge2Blocks: BlockDef[] = [];
const reg = regIn(ge2Blocks);

const ptTxt = (name: string, p: readonly number[]): string => `${name}(${p.map(fm).join(" | ")})`;
/** p + t·u als TeX; u = 0 → nur p */
const lin = (p: number, u: number): string => (u === 0 ? tn(p) : rowEqTex(p, u));
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));

// ===========================================================================
// 3. ebene-lage-sachkontext

interface Scn {
  kind: "shadow" | "ray";
  E: Pl;
  /** Startpunkt: Mastspitze S (shadow) bzw. Quelle Q (ray) */
  P: V3;
  /** Fußpunkt des Mastes (nur shadow) */
  F?: V3;
  /** Masthöhe in m (nur shadow) */
  h?: number;
  u: V3;
  t: number;
  D: V3;
  ctx: number;
}
const SHADOW_CTX = [
  { surf: "Die Dachfläche eines Schuppens", pole: "Ein Antennenmast" },
  { surf: "Ein gleichmäßig geneigter Hang", pole: "Ein Strommast" },
  { surf: "Die Dachfläche eines Carports", pole: "Eine Fahnenstange" },
];
const RAY_CTX = [
  { start: "L", what: (E: string) => `Ein Laserstrahl wird vom Punkt L aus in Richtung u ausgesandt und trifft eine Glasscheibe in der Ebene ${E}.`, name: "Laserstrahl" },
  { start: "Q", what: (E: string) => `Ein Lichtstrahl geht vom Punkt Q aus in Richtung u und trifft einen ebenen Spiegel in der Ebene ${E}.`, name: "Lichtstrahl" },
  { start: "B", what: (E: string) => `Eine Bohrung beginnt im Punkt B und verläuft in Richtung u. Sie trifft eine schräge Wand in der Ebene ${E}.`, name: "Bohrung" },
];

function shadowScn(rng: Rng, tMax: number): Scn | null {
  const tilt = randInt(rng, 0, 1);
  const n: V3 = [0, 0, pick(rng, [2, 3, 4])];
  n[tilt] = pick(rng, [-3, -2, -1, 1, 2, 3]);
  if (gcdV(n) !== 1) return null;
  const F: V3 = [randInt(rng, 0, 6), randInt(rng, 0, 6), randInt(rng, 2, 6)];
  const E = plFromNormal(n, F);
  if (Math.abs(E.d) > 40) return null;
  const h = randInt(rng, 2, 6);
  const S: V3 = [F[0], F[1], F[2] + h];
  const u: V3 = [randInt(rng, -3, 3), randInt(rng, -3, 3), -pick(rng, [1, 1, 2])];
  const un = dotV(n, u);
  if (un === 0 || (u[0] === 0 && u[1] === 0)) return null;
  const t = (E.d - dotV(n, S)) / un;
  if (!Number.isInteger(t) || t < 1 || t > tMax) return null;
  const D = addV(S, mulV(u, t));
  { const c = lineVsPlane({ p: S, u }, E); if (c.rel !== "schneidet" || c.t !== t || !c.D!.every((x, i) => x === D[i]) || !onPl(E, F)) return null; }
  if (D[2] < 1 || D.some((x) => x < -3 || x > 14)) return null;
  return { kind: "shadow", E, P: S, F, h, u, t, D, ctx: randInt(rng, 0, SHADOW_CTX.length - 1) };
}
function rayScn(rng: Rng, tMax: number): Scn | null {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -20, dHi: 24 });
  const D = anyPoint(E, rng, 0, 8);
  if (!D) return null;
  const u = randV(rng, -3, 3);
  if (isZeroV(u) || dotV(u, E.n) === 0 || gcdV(u) !== 1) return null;
  const t = randInt(rng, 1, tMax);
  const Q = subV(D, mulV(u, t));
  if (Q.some((x) => x < 0 || x > 12) || onPl(E, Q)) return null;
  { const c = lineVsPlane({ p: Q, u }, E); if (c.rel !== "schneidet" || c.t !== t || !c.D!.every((x, i) => x === D[i])) return null; }
  return { kind: "ray", E, P: Q, u, t, D, ctx: randInt(rng, 0, RAY_CTX.length - 1) };
}
const scnOk = (rng: Rng, tMax: number): Scn => { const shadow = rng() < 0.55; return retry(() => (shadow ? shadowScn(rng, tMax) : rayScn(rng, tMax))); };

const eqIn = (E: Pl) => `$${texPl(E)}$`;
function scnIntro(s: Scn): Content[] {
  const out: Content[] = [];
  if (s.kind === "shadow") {
    const c = SHADOW_CTX[s.ctx];
    out.push(text(`${c.surf} liegt in der Ebene ${eqIn(s.E)}. Alle Koordinaten sind in m angegeben.`));
    out.push(text(`${c.pole} steht senkrecht im Fußpunkt $F$ und ist ${s.h} m hoch (Spitze $S$). Das Sonnenlicht fällt in Richtung $\\vec{u}$. Der Strahl durch $S$ hat die Gleichung $\\vec{x}=\\vec{S}+t\\cdot\\vec{u}$.`));
    out.push(mt(`\\begin{aligned}&${texPt("F", s.F!)}\\\\&${texPt("S", s.P)}\\\\&\\vec{u}=${texVec(s.u)}\\end{aligned}`));
  } else {
    const c = RAY_CTX[s.ctx];
    out.push(text(`${c.what(eqIn(s.E))} Der Strahl hat die Gleichung $\\vec{x}=\\vec{${c.start}}+t\\cdot\\vec{u}$. Alle Koordinaten sind in m angegeben.`));
    out.push(mt(`\\begin{aligned}&${texPt(c.start, s.P)}\\\\&\\vec{u}=${texVec(s.u)}\\end{aligned}`));
  }
  const sc = sacScene(s, "task");
  if (sc) out.push(...taskFigs(sc, "m"));
  return out;
}
const startName = (s: Scn): string => (s.kind === "shadow" ? "S" : RAY_CTX[s.ctx].start);
const startNoun = (s: Scn): string => (s.kind === "shadow" ? "Die Mastspitze" : "Der Startpunkt");

/** Terme n_i·(p_i + t·u_i) m, je Zeile einer (Vorzeichen vorn) */
function substRows(E: Pl, p: readonly number[], u: readonly number[]): string[] {
  const parts: string[] = [];
  [0, 1, 2].forEach((i) => {
    if (E.n[i] === 0) return;
    if (p[i] === 0 && u[i] === 0) return;
    const inner = `\\left(${lin(p[i], u[i])}\\right)\\,\\text{m}`;
    const term = mulTex(E.n[i], inner);
    parts.push(parts.length === 0 || term.startsWith("-") ? term : `+${term}`);
  });
  return parts;
}
function scnWorked(s: Scn, withLen = false) {
  const { E, P, u, t, D } = s;
  const pn = dotV(P, E.n), un = dotV(u, E.n);
  const nm = startName(s);
  const lines = [
    W("Gerade des Strahls", `${startNoun(s)} ist der Stützpunkt, u die Richtung.`, `\\vec{x}=${texVec(P, { unit: "m" })}+t\\cdot ${texVec(u, { unit: "m" })}`),
    W("In die Ebene einsetzen", "Die Koordinaten der Geraden in die Gleichung von E einsetzen.", `\\begin{aligned}${(() => { const r = substRows(E, P, u); return r.map((x, q) => `&${x}${q === r.length - 1 ? `=${tn(E.d)}\\,\\text{m}` : ""}`).join("\\\\"); })()}\\\\&\\left(${rowEqTex(pn, un)}\\right)\\text{ m}=${tn(E.d)}\\,\\text{m}\\\\&${tSolve(E.d, pn, un, t)}\\end{aligned}`),
    W("Auftreffpunkt", "t in die Geradengleichung einsetzen.", `D\\colon\\ \\vec{x}=${texVec(P, { unit: "m" })}+${tp(t)}\\cdot ${texVec(u, { unit: "m" })}=${texVec(D, { unit: "m" })}`),
  ];
  void nm; void withLen;
  return lines;
}
function lenInfo(s: Scn): { v: V3; len: number; from: string } {
  const from = s.kind === "shadow" ? "F" : RAY_CTX[s.ctx].start;
  const v = subV(s.D, s.kind === "shadow" ? s.F! : s.P);
  return { v, len: Math.sqrt(dotV(v, v)), from };
}
function lenWorked(s: Scn) {
  const { v, len, from } = lenInfo(s);
  const sq = v.map((c) => `\\left(${tn(Math.abs(c))}\\,\\text{m}\\right)^{2}`).join("+");
  const sum = dotV(v, v);
  return W("Länge", `Betrag des Vektors von ${from} nach D.`, `\\begin{aligned}\\left|\\overrightarrow{${from}D}\\right|&=\\sqrt{${sq}}\\\\&=\\sqrt{${tn(sum)}\\,\\text{m}^{2}}\\\\&\\approx ${tn(cl(Math.round(len * 10) / 10, 1))}\\,\\text{m}\\end{aligned}`);
}
/**
 * Sachskizze: Fläche als Ebenenstück um Fuß-/Start- und Auftreffpunkt, Mast F–S (Schatten) bzw. Startpunkt, Richtung u als kurzer Pfeil.
 * mode "task": Auftreffpunkt offen (S1/S2) · "given": D gegeben, Strahl S → D gestrichelt (S3) · "solved": Strahl bis D, D markiert (Lösungsweg)
 */
function sacScene(s: Scn, mode: "task" | "given" | "solved", ext?: { S2: V3; D2: V3 }) {
  const nm = startName(s);
  const { lo, hi } = boxOf([s.P, s.D, ...(s.F ? [s.F] : []), ...(ext ? [ext.S2, ext.D2] : [])], 1);
  const pl = clipPlane(s.E.n, s.E.d, lo, hi, { label: "E", color: "accent" });
  if (!pl) return null;
  // Pfeil reicht etwa halb bis zur Fläche: Richtung sichtbar, Auftreffpunkt offen
  const half = s.u.map((x) => Math.round(x * 0.5 * s.t * 100) / 100) as P3;
  const sun = s.kind === "shadow" && mode === "given";
  if (ext) {
    // verlängerter Mast bis S′, neuer Strahl in derselben Richtung bis kurz vor die Fläche – D′ bleibt offen
    const lead = subV(ext.D2, ext.S2).map((x) => Math.round(x * 0.7 * 100) / 100) as P3;
    return {
      axes: axesOf(lo, hi), planes: [pl],
      points: [...(s.F ? [{ at: s.F, label: "F", place: "w" as const }] : []), { at: s.P, label: nm }, { at: ext.S2, label: "S′" }, { at: s.D, label: "D" }],
      segments: [
        // Mast F–S und die Verlängerung S–S′ (zwei Stücke: S liegt sonst mitten auf einer Strecke)
        ...(s.F ? [{ from: s.F, to: s.P, color: "ink" as const }] : []),
        { from: s.P, to: ext.S2, color: "ink" as const },
        { from: s.P, to: s.D, color: "coral" as const, dashed: true, arrow: true },
        { from: ext.S2, to: addV(ext.S2, lead), color: "coral" as const, arrow: true, label: "Licht" },
      ],
    };
  }
  const c = {
    axes: axesOf(lo, hi), planes: [pl],
    points: [
      ...(s.F ? [{ at: s.F, label: "F", place: "w" as const }] : []),
      { at: s.P, label: nm },
      ...(mode !== "task" ? [{ at: s.D, label: "D", color: "g3" as const }] : []),
    ],
    segments: [
      ...(s.F ? [{ from: s.F, to: s.P, color: "ink" as const }] : []),
      mode === "task" ? { from: s.P, to: addV(s.P, half), arrow: true, color: "coral" as const, label: "u" } : { from: s.P, to: s.D, color: "coral" as const, dashed: mode === "given", ...(sun ? { arrow: true, label: "Licht" } : {}) },
    ],
  };
  return c;
}
function sacS1(s: Scn): ReturnType<typeof step> {
  const { E, P, u, t } = s;
  const pn = dotV(P, E.n), un = dotV(u, E.n);
  const st = step(`Für welchen Wert von t trifft der Strahl die Ebene E (Auftreffpunkt D)?`, [...scnIntro(s), mx().t("t=").gap(nf(t, ([[-t, "Prüfe die Vorzeichen beim Einsetzen in die Ebenengleichung und beim Auflösen nach t.", "Multipliziere die Klammern mit Vorzeichen aus und bringe die Zahl ohne t auf die andere Seite.", "Vorzeichen", "Nach dem Einsetzen entsteht eine Gleichung der Form n·p + t·(n·u) = d.", "Vorzeichen beim Umstellen beachten."]] as NFWrong[]).concat(Number.isInteger((E.d + pn) / un) && (E.d + pn) / un !== t ? [[(E.d + pn) / un, "Prüfe das Vorzeichen des Stützpunkt-Anteils beim Umstellen: Die Zahl ohne t kommt auf die andere Seite.", "Subtrahiere den Anteil ohne t auf beiden Seiten und teile durch den Faktor von t.", "Umstellung", "n·p + t·(n·u) = d nach t auflösen.", "Zahl ohne t zuerst auf die andere Seite."]] : []), { width: 3 })).done("left")],
    "Setze die Koordinaten x₁, x₂, x₃ der Geraden (Stützpunkt + t · Richtung) in die Ebenengleichung ein und löse die entstehende Gleichung nach t.", `t = ${fm(t)}`, scnWorked(s).slice(0, 2));
  st.hintRetry = `Setze den Startpunkt ein, dann steht links $${tn(pn)}+t\\cdot ${tp(un)}$ und rechts $${tn(E.d)}$. Stelle danach nach t um.`;
  return st;
}
function sacS2(s: Scn): ReturnType<typeof step> {
  const { P, u, t, D } = s;
  const wr: Wrong[] = [
    { v: P, message: `Das ist der Startpunkt ${startName(s)}; gesucht ist der Punkt, an dem der Strahl die Ebene trifft.`, why: "Der Startpunkt liegt im Allgemeinen nicht in der Ebene; der Auftreffpunkt entsteht erst mit dem berechneten t.", tag: "Startpunkt", short: "D liegt auf der Geraden x = Startpunkt + t · u und in E." },
    { v: u, message: "Das ist der Richtungsvektor; der Auftreffpunkt ist ein Punkt der Geraden.", why: "Der Richtungsvektor beschreibt nur die Richtung des Strahls, nicht einen Punkt.", tag: "Richtungsvektor", short: "Setze t in die Geradengleichung ein." },
    { v: mulV(u, t), message: "Das ist nur t · u; der Stützpunkt gehört noch dazu.", why: "Jeder Punkt der Geraden ist Stützvektor plus t mal Richtungsvektor.", tag: "t · u allein", short: "Stützvektor und t · u addieren." },
    { v: [t, t, t], message: "t ist nur der Parameter; setze ihn in die Geradengleichung ein.", why: "Der Parameter t ist kein Punkt, sondern gibt an, wie oft der Richtungsvektor an den Stützpunkt gesetzt wird.", tag: "nur t", short: "t in x = Startpunkt + t · u einsetzen." },
  ];
  if (t !== 1) wr.push({ v: addV(P, u), message: "Das ist der Punkt für t = 1; hier wird mit dem berechneten Wert von t multipliziert.", why: "Hier wurde der Richtungsvektor nur einmal addiert.", tag: "t = 1", short: "Das berechnete t einsetzen." });
  const st = step("Berechne den Auftreffpunkt D (Koordinaten in m).", [...scnIntro(s), ptInput(D, { name: "D", width: 3, wrongs: wr })], `Der Strahl startet bei $\\vec{${startName(s)}}=${texVec(P, { unit: "m" })}$. Welchen Punkt erreichst du von dort mit dem t aus Schritt 1?`, ptTxt("D", D), [scnWorked(s)[2], ...workedFigT("Kontrolle im Bild", "Der Strahl trifft E im Punkt D; das Bild lässt sich drehen.", sacScene(s, "solved"), "m")]);
  st.hintRetry = `Multipliziere $t=${fm(t)}$ mit $\\vec{u}=${texVec(u)}$: $${texVec(mulV(u, t))}$. Addiere danach den Startpunkt.`;
  return st;
}
function sacLen(s: Scn): ReturnType<typeof step> {
  const { v, len, from } = lenInfo(s);
  const fromPt = s.kind === "shadow" ? s.F! : s.P;
  const st = step(`Berechne die Länge ${s.kind === "shadow" ? "des Schattens vom Fußpunkt F bis D" : `der Strecke von ${from} bis D`} auf Zehntel Meter.`, [...scnIntro(s), mx().t(`\\left|\\overrightarrow{${from}D}\\right|=`).num(len, [pm(dotV(v, v), "Das ist die Quadratsumme; ziehe daraus noch die Wurzel.", "Das ist die Summe der Quadrate, noch ohne Wurzel.", "Ziehe die Wurzel.", 0), pm(Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]), "Das ist die Summe der Beträge der Komponenten. Die Länge ist die Wurzel aus der Summe der Quadrate.", "Summe der Beträge statt Wurzel aus Quadratsumme.", "Quadriere jede Komponente, addiere, ziehe die Wurzel.", 0)].filter((m) => Math.abs(m.value - len) > 0.06), { round: 1, unit: "m", width: 4 }).done("left")],
    `$\\vec{${from}}=${texVec(fromPt, { unit: "m" })}$, $D=${texVec(s.D, { unit: "m" })}$: Bilde $\\overrightarrow{${from}D}$. Quadriere die drei Komponenten, addiere und ziehe die Wurzel.`, `${fm(Math.round(len * 10) / 10)} m`, [lenWorked(s)]);
  st.hintRetry = `Ziehe zuerst die Punkte voneinander ab: $\\overrightarrow{${from}D}=${texVec(v)}$. Quadriere dann die drei Komponenten und addiere.`;
  return st;
}
function sacL1(rng: Rng): Draft | null {
  const s = scnOk(rng, 4);
  return { intro: [], steps: [sacS1(s), sacS2(s)], context: `sac1-${s.kind}-${s.ctx}` };
}
function sacL2(rng: Rng): Draft | null {
  const s = scnOk(rng, 4);
  const { len } = lenInfo(s);
  if (nearHalf(len, 1, 0.04) || len > 20 || Math.abs(len - Math.round(len)) < 0.04) return null;
  return { intro: [], steps: [sacS1(s), sacS2(s), sacLen(s)], context: `sac2-${s.kind}-${s.ctx}` };
}
function sacL3(rng: Rng): Draft | null {
  const s = retry(() => shadowScn(rng, 3));
  const dir = subV(s.D, s.P);
  const nm = startName(s);
  const intro: Content[] = s.kind === "shadow"
    ? [text(`${SHADOW_CTX[s.ctx].surf} liegt in der Ebene ${eqIn(s.E)}. ${SHADOW_CTX[s.ctx].pole} steht senkrecht im Fußpunkt $F$ und ist ${s.h} m hoch. Der Schatten der Spitze $S$ trifft ${s.ctx === 1 ? "den Hang" : "die Fläche"} im Punkt $D$.`), mt(`\\begin{aligned}${texPt("F", s.F!)}&,\\ ${texPt("S", s.P)}\\\\${texPt("D", s.D)}&\\end{aligned}`), ...(() => { const sc = sacScene(s, "given"); return sc ? taskFigs(sc, "m") : []; })()]
    : [text(`${RAY_CTX[s.ctx].name === "Bohrung" ? "Eine Bohrung" : s.ctx === 0 ? "Ein Laserstrahl" : "Ein Lichtstrahl"} geht vom Punkt $${nm}$ aus und trifft die Ebene ${eqIn(s.E)} im Punkt $D$. Alle Koordinaten sind in m angegeben.`), mt(`\\begin{aligned}${texPt(nm, s.P)}&,\\ ${texPt("D", s.D)}\\end{aligned}`)];
  const s1 = step(`Gib den Vektor an, der von ${nm} nach D zeigt (Richtung des Strahls).`, [...intro, vecInput(dir, { lead: `\\overrightarrow{${nm}D}=`, wrongs: [{ v: mulV(dir, -1), message: `Das ist der Gegenvektor (von D nach ${nm}); „Spitze minus Fuß“ heißt D − ${nm}.`, why: "Der Verbindungsvektor zeigt von der Quelle/Spitze zum Auftreffpunkt.", tag: "Gegenvektor", short: `D − ${nm} rechnen (Spitze minus Fuß).` }, { v: s.D, message: "Das ist der Ortsvektor von D; der Strahl läuft von " + nm + " nach D.", why: "Der Ortsvektor beginnt im Ursprung, der Richtungsvektor beim Startpunkt.", tag: "Ortsvektor", short: `D − ${nm} statt den Ortsvektor von D.` }, { v: addV(s.D, s.P), message: "Du hast addiert; ein Verbindungsvektor entsteht durch Subtrahieren.", why: "Der Verbindungsvektor ist die Differenz der Ortsvektoren.", tag: "addiert", short: "D − Startpunkt zeilenweise subtrahieren." }] })],
    `Rechne $D=${texVec(s.D, { unit: "m" })}$ minus $\\vec{${nm}}=${texVec(s.P, { unit: "m" })}$ komponentenweise. Welche drei Komponenten ergeben sich?`, `(${dir.map(fm).join(" | ")})ᵀ`, [W("Verbindungsvektor", "Spitze minus Fuß.", `\\overrightarrow{${nm}D}=${texVec(s.D, { unit: "m" })}-${texVec(s.P, { unit: "m" })}=${texVec(dir, { unit: "m" })}`)]);
  s1.hintRetry = `In x₁ rechnest du $${s.D[0]} - (${fm(s.P[0])})$. Verfahre mit x₂ und x₃ genauso.`;
  // Optionen: positives Vielfaches (richtig), Gegenrichtung, ein Vorzeichen geändert, Ortsvektor
  const ks = [1, 2, 3, 0.5].filter((k) => dir.every((c) => Number.isInteger(c * k)));
  const k = pick(rng, ks);
  const right = mulV(dir, k);
  const kf = pick(rng, [1, 2, 3, 0.5].filter((x) => dir.every((c) => Number.isInteger(c * x))));
  const flip = retry(() => { const v: V3 = [...dir] as V3; const i = randInt(rng, 0, 2); if (v[i] === 0) return null; v[i] = -v[i]; return mulV(v, kf); });
  const neg = mulV(dir, -pick(rng, [1, 2, 3, 0.5].filter((x) => dir.every((c) => Number.isInteger(c * x)))));
  const wrongs = [
    { text: `$${texVec(neg)}$`, message: "Dieser Vektor zeigt in die Gegenrichtung (vom Boden zur Lichtquelle), nicht in Richtung des Strahls." },
    { text: `$${texVec(flip)}$`, message: "Hier ist das Vorzeichen einer Komponente verändert: Der Vektor ist kein Vielfaches des Richtungsvektors." },
    { text: `$${texVec(s.D)}$`, message: "Das ist der Ortsvektor von D, nicht die Richtung des Strahls." },
  ].filter((w, i, a) => a.findIndex((x) => x.text === w.text) === i && w.text !== `$${texVec(right)}$`);
  if (wrongs.length < 3) return null;
  const s2 = step("Welcher Vektor zeigt in dieselbe Richtung wie der Strahl?", [...intro, mixChoice(rng, { text: `$${texVec(right)}$` }, wrongs)], `Prüfe, ob alle Komponenten einer Option denselben positiven Faktor zu $\\vec{u}=${texVec(s.u)}$ haben.`, `$${vT(right)}$`.replace(/\$/g, ""), [
    W("Vielfache prüfen", k === 1 ? "Der Vektor ist der Richtungsvektor selbst." : `Alle Komponenten sind mit demselben positiven Faktor ${fm(k)} multipliziert.`, `${texVec(right)}=${k === 1 ? "" : `${tn(k)}\\cdot `}${texVec(dir)}`),
  ]);
  // Mast verlängern: gleicher Strahl (Richtung dir), neue Spitze S′
  const n = s.E.n, un = dotV(n, dir);
  const cand = [1, 2, 3, 4, 5].map((dz) => { const S2 = addV(s.P, [0, 0, dz]); const tau = (s.E.d - dotV(n, S2)) / un; return { dz, S2, tau }; }).filter((q) => Number.isInteger(q.tau) && q.tau >= 1 && q.tau <= 6 && addV(q.S2, mulV(dir, q.tau))[2] >= 1);
  if (!cand.length) return null;
  const q = pick(rng, cand);
  const D2 = addV(q.S2, mulV(dir, q.tau));
  // Bild zu Schritt 3 und 4: Mast bis S′ verlängert, neuer Strahl (D′ offen) – statt des Bildes aus der Einleitung
  const sc2 = s.kind === "shadow" ? sacScene(s, "given", { S2: q.S2, D2 }) : null;
  const fig2 = sc2 ? taskFigs(sc2, "m") : [];
  const ext: Content[] = [text(`Der Mast wird um ${q.dz} m verlängert (neue Spitze $S'$). Das Sonnenlicht fällt in dieselbe Richtung; der Strahl durch $S'$ hat die Gleichung $\\vec{x}=\\vec{S'}+t\\cdot\\overrightarrow{${nm}D}$.`), mt(`${texPt("S'", q.S2)}`), ...fig2];
  const introText = fig2.length ? intro.filter((c) => !(c.t === "coord3" || (c.t === "text" && "keyAs" in c))) : intro;
  const pn2 = dotV(n, q.S2);
  const wk = [
    W("Neue Spitze", `Der Mast ist ${q.dz} m länger: x₃ von S wächst um ${q.dz}.`, `S'=${texVec(q.S2, { unit: "m" })}`),
    W("In die Ebene einsetzen", "Strahl durch S′ in die Gleichung von E einsetzen.", `\\begin{aligned}${(() => { const r = substRows(s.E, q.S2, dir); return r.map((x, i) => `&${x}${i === r.length - 1 ? `=${tn(s.E.d)}\\,\\text{m}` : ""}`).join("\\\\"); })()}\\\\&\\left(${rowEqTex(pn2, un)}\\right)\\text{ m}=${tn(s.E.d)}\\,\\text{m}\\\\&${tSolve(s.E.d, pn2, un, q.tau)}\\end{aligned}`),
    W("Schattenpunkt", "t einsetzen.", `D'=${texVec(q.S2, { unit: "m" })}+${tp(q.tau)}\\cdot ${texVec(dir, { unit: "m" })}=${texVec(D2, { unit: "m" })}`),
  ];
  const s3 = step("Für welchen Wert von t trifft der neue Strahl die Ebene E?", [...introText, ...ext, mx().t("t=").gap(nf(q.tau, [[-q.tau, "Prüfe die Vorzeichen beim Einsetzen in die Ebenengleichung und beim Auflösen nach t.", "Subtrahiere den Anteil ohne t auf beiden Seiten und teile durch den Faktor von t.", "Vorzeichen", "n·S′ + t·(n·u) = d nach t auflösen.", "Vorzeichen beim Umstellen beachten."]], { width: 3 })).done("left")], `Der neue Strahl startet bei $\\vec{S'}=${texVec(q.S2, { unit: "m" })}$ in derselben Richtung wie der alte. Welche Gleichung entsteht in E?`, `t = ${fm(q.tau)}`, wk.slice(0, 2));
  s3.hintRetry = `Setze den neuen Startpunkt ein, dann steht links $${tn(pn2)}+t\\cdot ${tp(un)}$ und rechts $${tn(s.E.d)}$. Stelle danach nach t um.`;
  const s4 = step("Berechne den neuen Schattenpunkt D′ (Koordinaten in m).", [...introText, ...ext, ptInput(D2, { name: "D'", width: 3, wrongs: [{ v: q.S2, message: "Das ist die neue Spitze; gesucht ist der Punkt, an dem der Strahl die Ebene trifft.", why: "Der Schattenpunkt entsteht erst, wenn t in die Geradengleichung eingesetzt wird.", tag: "neue Spitze", short: "t in x = S′ + t · u einsetzen." }, { v: s.D, message: "Das ist der Schattenpunkt der alten Spitze S.", why: "Die neue Spitze S′ liegt höher, deshalb trifft der Strahl die Ebene an einer anderen Stelle.", tag: "alter Schattenpunkt", short: "Mit der neuen Spitze S′ rechnen." }, { v: mulV(dir, q.tau), message: "Das ist nur t · Richtungsvektor; der Stützpunkt gehört noch dazu.", why: "Jeder Punkt der Geraden ist Stützvektor plus t mal Richtungsvektor.", tag: "t · u allein", short: "Stützpunkt und t · u addieren." }] })], `Der neue Strahl startet bei $\\vec{S'}=${texVec(q.S2, { unit: "m" })}$. Welchen Punkt erreichst du mit dem t aus Schritt 3?`, ptTxt("D'", D2), [wk[2]]);
  s4.hintRetry = `Multipliziere $t=${fm(q.tau)}$ mit der Richtung $\\overrightarrow{${nm}D}$ und addiere dann $\\vec{S'}=${texVec(q.S2, { unit: "m" })}$.`;
  return { intro: [], steps: [s1, s2, s3, s4], context: `sac3-${s.kind}-${s.ctx}` };
}
reg("ebene-lage-sachkontext", sacL1, sacL2, sacL3);

// ===========================================================================
// 4. ebene-lage-wuerfel

const BASE: V3[] = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"];
interface Cube { a: number; V: V3[]; P: V3[] }
const FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const lab = (i: number, pair: readonly number[]): string => { if (i < 8) return NAMES[i]; if (i === 8) return "Z"; const ex = pair.filter((q) => q > 8); return ex.length > 1 && ex[1] === i ? "L" : "K"; };
const nm0 = (i: number): string => (i < 8 ? NAMES[i] : i === 8 ? "Z" : i < 15 ? "M" : "K");
function cubeOfS(a: number, s: number): Cube {
  const V: V3[] = BASE.map(() => [0, 0, 0] as V3);
  for (let i = 0; i < 4; i++) { V[i] = mulV(BASE[(i + s) % 4], a); V[4 + i] = mulV(BASE[4 + ((i + s) % 4)], a); }
  const Z = mulV(BASE[6], a / 2) as V3;
  const P: V3[] = [...V, Z, ...FACES.map((f) => mulV(f.reduce((acc, i) => addV(acc, V[i]), [0, 0, 0] as V3), 0.25) as V3), ...EDGES.map((e) => mulV(addV(V[e[0]], V[e[1]]), 0.5) as V3)];
  return { a, V, P };
}
const idxCombos = (n: number, k: number): number[][] => {
  const out: number[][] = [];
  const rec = (start: number, cur: number[]) => { if (cur.length === k) { out.push([...cur]); return; } for (let i = start; i < n; i++) rec(i + 1, [...cur, i]); };
  rec(0, []);
  return out;
};
const TRI = idxCombos(8, 3);
const PAIRS = idxCombos(27, 2);
const nz = (v: readonly number[]) => v.filter((x) => x !== 0).length;
interface CubeProb { cube: Cube; tri: number[]; pair: number[]; E: Pl; num: number; den: number; D: V3; corner: boolean }
const tableCache = new Map<string, Map<string, { tri: number[]; pair: number[] }[]>>();
/** alle Kombinationen (Ebene durch drei Ecken, Gerade durch zwei Punkte) mit Schnittparameter t = num/den, nach Art und Wert geordnet */
function cubeTable(cube: Cube, s: number): Map<string, { tri: number[]; pair: number[] }[]> {
  const ck = `${cube.a}|${s}`;
  const hit = tableCache.get(ck);
  if (hit) return hit;
  const m = new Map<string, { tri: number[]; pair: number[] }[]>();
  for (const tri of TRI) {
    const E = primitivePl(plFromPoints(cube.V[tri[0]], cube.V[tri[1]], cube.V[tri[2]]));
    if (nz(E.n) === 1) continue;
    const corner = nz(E.n) === 3 && [[0, 1], [0, 2], [1, 2]].every(([x, y]) => nz(subV(cube.V[tri[x]], cube.V[tri[y]])) === 2);
    for (const pair of PAIRS) {
      if (pair.some((i) => tri.includes(i))) continue;
      const P1 = cube.P[pair[0]], P2 = cube.P[pair[1]];
      const u = subV(P2, P1);
      const num0 = E.d - dotV(P1, E.n), den0 = dotV(u, E.n);
      if (den0 === 0) continue;
      const g = gcdI(num0, den0) || 1, sg = den0 < 0 ? -1 : 1;
      const num = (sg * num0) / g, den = (sg * den0) / g;
      if (num <= 0 || num >= den || den > 6) continue;
      if (!u.every((x) => Number.isInteger((x * num) / den))) continue;
      const key = `${corner ? "c" : "o"}${num}/${den}`;
      (m.get(key) ?? m.set(key, []).get(key)!).push({ tri, pair });
    }
  }
  tableCache.set(ck, m);
  return m;
}
export function cubeProblem(rng: Rng, kind: "corner" | "other"): CubeProb | null {
  const L = kind === "corner" ? "c" : "o";
  const want = pick(rng, kind === "corner" ? ["1/4", "1/3", "1/2", "2/3", "3/4"] : ["1/3", "1/2", "2/3"]);
  const s = rng() < 0.5 ? 0 : randInt(rng, 1, 3);
  let cube: Cube | null = null, tab: ReturnType<typeof cubeTable> | null = null, key = "";
  for (const a of shuffle(rng, [6, 8])) {
    const c = cubeOfS(a, s), t = cubeTable(c, s);
    if (t.has(L + want)) { cube = c; tab = t; key = L + want; break; }
  }
  if (!cube || !tab) {
    cube = cubeOfS(pick(rng, [6, 8]), s); tab = cubeTable(cube, s);
    const keys = [...tab.keys()].filter((k) => k[0] === L);
    if (!keys.length) return null;
    key = pick(rng, keys);
  }
  const { tri, pair } = pick(rng, tab.get(key)!);
  const [num, den] = key.slice(1).split("/").map(Number);
  const E = primitivePl(plFromPoints(cube.V[tri[0]], cube.V[tri[1]], cube.V[tri[2]]));
  const P1 = cube.P[pair[0]], P2 = cube.P[pair[1]];
  const r = lineVsPlane({ p: P1, u: subV(P2, P1) }, E);
  if (r.rel !== "schneidet" || !r.D || !r.D.every((x) => Number.isInteger(x)) || Math.abs(num / den - r.t!) > 1e-9 || !onPl(E, r.D)) return null;
  return { cube, tri, pair, E, num, den, D: r.D, corner: kind === "corner" };
}
export function cubeFig(p: CubeProb): Coord3Content | null {
  const { cube, tri, pair } = p;
  const a = cube.a;
  const pts = [...cube.V.map((v, i) => ({ at: v, label: NAMES[i] })), ...pair.filter((i) => i >= 8).map((i) => ({ at: cube.P[i], label: lab(i, pair), color: "coral" as const }))];
  const pl = { points: tri.map((i) => cube.V[i]), color: "accent" as const };
  const fig = space({ points: pts, segments: [...box3([0, 0, 0], [a, a, a]), { from: cube.P[pair[0]], to: cube.P[pair[1]], dashed: true, color: "coral" as const }], planes: [pl] });
  return cleanTidy(fig);
}
const nmOf = (idx: number[]) => idx.map((i) => NAMES[i]).join("");
function tFracTex(num: number, den: number, num0: number, den0: number): string {
  return num0 === num && den0 === den ? `t=\\frac{${tn(num)}}{${tn(den)}}` : `t=\\frac{${tn(num0)}}{${tn(den0)}}=\\frac{${tn(num)}}{${tn(den)}}`;
}
function cubeWorked(p: CubeProb) {
  const { cube, pair, E, num, den, D } = p;
  const P1 = cube.P[pair[0]], P2 = cube.P[pair[1]];
  const u = subV(P2, P1);
  const num0 = E.d - dotV(P1, E.n), den0 = dotV(u, E.n);
  const [n1, n2] = [lab(pair[0], pair), lab(pair[1], pair)];
  return [
    W("Gerade", `Die Gerade geht durch ${n1} und ${n2}.`, `g\\colon\\ \\vec{x}=${texVec(P1)}+t\\cdot ${texVec(u)}`),
    W("In ε einsetzen", "Die Koordinaten der Geraden in die Gleichung von ε einsetzen und nach t auflösen.", `\\begin{aligned}${[0, 1, 2].filter((i) => E.n[i] !== 0 && !(P1[i] === 0 && u[i] === 0)).map((i, k) => `${k > 0 && E.n[i] > 0 ? "+" : ""}${E.n[i] === 1 ? "" : E.n[i] === -1 ? "-" : tn(E.n[i]) + "\\cdot "}\\left(${lin(P1[i], u[i])}\\right)`).join("")}&=${tn(E.d)}\\\\${rowEqTex(dotV(P1, E.n), den0)}&=${tn(E.d)}\\\\${tFracTex(num, den, num0, den0)}\\end{aligned}`),
    W("Schnittpunkt", "t einsetzen.", `S=${texVec(P1)}+\\frac{${tn(num)}}{${tn(den)}}\\cdot ${texVec(u)}=${texVec(D)}`),
  ];
}
const cubeIntro = (p: CubeProb, withEq: boolean): Content[] => {
  const { cube, tri, pair, E } = p;
  const c: Content[] = [text(`Ein Würfel mit der Kantenlänge ${cube.a} hat die Ecken $A$ bis $H$.`), space(cubeFig(p)!)];
  const extra = pair.filter((i) => i >= 8).map((i) => (i === 8 ? "$Z$ ist der Mittelpunkt des Würfels." : i >= 15 ? `$${lab(i, pair)}$ ist der Mittelpunkt der Kante $${EDGES[i - 15].map((q) => NAMES[q]).join("")}$.` : `$${lab(i, pair)}$ ist der Mittelpunkt der Fläche $${FACES[i - 9].map((q) => NAMES[q]).join("")}$.`)).join(" ");
  c.push(text(`Die Ebene $\\varepsilon$ geht durch die Ecken $${nmOf(tri).split("").join(",\\,")}$${withEq ? ` und hat die Gleichung $${texPl(E, "")}$` : ""}. ${extra} Die Gerade $g$ geht durch $${lab(pair[0], pair)}$ und $${lab(pair[1], pair)}$ und hat die Gleichung $\\vec{x}=\\vec{${lab(pair[0], pair)}}+t\\cdot\\overrightarrow{${lab(pair[0], pair)}${lab(pair[1], pair)}}$.`));
  return c;
};
const cubeCoords = (p: CubeProb): Content => mt(`\\begin{aligned}${p.cube.V.map((v, i) => `${texPt(NAMES[i], v)}`).reduce((acc, x, i) => acc + (i % 2 === 0 ? (i > 0 ? "\\\\" : "") + "&" + x : ",\\ " + x), "")}\\end{aligned}`);
function cwL12(kind: "corner" | "other") {
  return (rng: Rng): Draft | null => {
    const p = cubeProblem(rng, kind);
    if (!p) return null;
    if (!cubeFig(p)) return null;
    const { cube, tri, pair, E, num, den, D } = p;
    const A = cube.V[tri[0]], B = cube.V[tri[1]], C = cube.V[tri[2]];
    const AB = subV(B, A), AC = subV(C, A);
    const given = [...cubeIntro(p, false), cubeCoords(p)];
    const s1 = step("Gib die Koordinatengleichung der Ebene ε an.", [...given, kgInput2(E, kgSame(E), { name: "\\varepsilon" })], `Die Ebene geht durch $${NAMES[tri[0]]}=${texVec(A)}$, $${NAMES[tri[1]]}=${texVec(B)}$ und $${NAMES[tri[2]]}=${texVec(C)}$. Bilde von ${NAMES[tri[0]]} aus zwei Verbindungsvektoren, ihr Vektorprodukt ist ein Normalenvektor der Ebene.`, txtPl(E), [
      W("Verbindungsvektoren", "Spitze minus Fuß.", `\\begin{aligned}\\overrightarrow{${NAMES[tri[0]]}${NAMES[tri[1]]}}&=${texVec(AB)}\\\\\\overrightarrow{${NAMES[tri[0]]}${NAMES[tri[2]]}}&=${texVec(AC)}\\end{aligned}`),
      W("Normalenvektor und d", "Das Vektorprodukt ist ein Normalenvektor; d aus einem Punkt (Gleichung gekürzt).", `\\begin{aligned}\\vec{n}&=\\overrightarrow{${NAMES[tri[0]]}${NAMES[tri[1]]}}\\times\\overrightarrow{${NAMES[tri[0]]}${NAMES[tri[2]]}}=${texVec(crossV(AB, AC))}\\\\d&=\\vec{n}\\cdot\\vec{${NAMES[tri[0]]}}=${tn(dotV(crossV(AB, AC), A))}\\\\&\\Rightarrow\\ ${texPl(E)}\\end{aligned}`),
    ]);
    const u = subV(cube.P[pair[1]], cube.P[pair[0]]);
    const num0 = E.d - dotV(cube.P[pair[0]], E.n), den0 = dotV(u, E.n);
    void num0; void den0;
    const s2 = step(`Für welchen Wert von t trifft die Gerade g durch ${lab(pair[0], pair)} und ${lab(pair[1], pair)} die Ebene ε?`, [...given, mt(texPl(E, "\\varepsilon")), fracInput("t=", num, den)], `Der Würfel hat die Kantenlänge ${cube.a}; g läuft durch ${lab(pair[0], pair)} und ${lab(pair[1], pair)}. Welche Gleichung entsteht beim Einsetzen in ε?`, `$t=\\frac{${num}}{${den}}$`, cubeWorked(p).slice(0, 2));
    const s3 = step("Berechne den Schnittpunkt S von g und ε.", [...given, mt(texPl(E, "\\varepsilon")), ptInput(D, { name: "S", width: 3, wrongs: [{ v: cube.P[pair[0]], message: `Das ist der Punkt ${lab(pair[0], pair)}, der Stützpunkt von g.`, why: "Der Stützpunkt liegt auf der Geraden, aber nur der Punkt zum berechneten t liegt auch in ε.", tag: "Stützpunkt", short: "t in die Geradengleichung einsetzen." }, { v: u, message: "Das ist der Richtungsvektor; der Schnittpunkt ist ein Punkt der Geraden.", why: "Der Richtungsvektor beschreibt nur die Richtung, nicht einen Punkt.", tag: "Richtungsvektor", short: "Stützpunkt und t · Richtungsvektor addieren." }, { v: mulV(u, num / den), message: "Das ist nur t · u; der Stützpunkt gehört noch dazu.", why: "Jeder Geradenpunkt ist Stützvektor plus t mal Richtungsvektor.", tag: "t · u allein", short: "Stützpunkt und t · u addieren." }] })], `Der Würfel hat die Kantenlänge ${cube.a}. Welchen Punkt erreichst du von ${lab(pair[0], pair)} aus mit dem t aus Schritt 2?`, ptTxt("S", D), [cubeWorked(p)[2]]);
    s1.hintRetry = `Zuerst $\\overrightarrow{${NAMES[tri[0]]}${NAMES[tri[1]]}}=${texVec(AB)}$ und $\\overrightarrow{${NAMES[tri[0]]}${NAMES[tri[2]]}}=${texVec(AC)}$. Bilde daraus das Vektorprodukt.`;
    s2.hintRetry = `Zuerst $\\vec{u}=\\overrightarrow{${lab(pair[0], pair)}${lab(pair[1], pair)}}=${texVec(u)}$. Setze dann die Gerade in ε ein.`;
    s3.hintRetry = `Multipliziere $t=\\frac{${num}}{${den}}$ mit $\\vec{u}=${texVec(u)}$. Addiere danach ${lab(pair[0], pair)}.`;
    return { intro: [], steps: [s1, s2, s3], context: `cw${kind}-${cube.a}` };
  };
}
function cwL3(rng: Rng): Draft | null {
  const p = cubeProblem(rng, rng() < 0.5 ? "corner" : "other");
  if (!p || !cubeFig(p)) return null;
  const { cube, pair, num, den } = p;
  const given = [...cubeIntro(p, true)];
  const s1 = step(`Für welchen Wert von t trifft die Gerade g durch ${lab(pair[0], pair)} und ${lab(pair[1], pair)} die Ebene ε?`, [...given, fracInput("t=", num, den)], `Der Würfel hat die Kantenlänge ${cube.a}; g läuft durch ${lab(pair[0], pair)} und ${lab(pair[1], pair)}. Welche Gleichung entsteht beim Einsetzen in ε?`, `$t=\\frac{${num}}{${den}}$`, cubeWorked(p).slice(0, 2));
  s1.hintRetry = `Zuerst $\\vec{u}=\\overrightarrow{${lab(pair[0], pair)}${lab(pair[1], pair)}}=${texVec(subV(cube.P[pair[1]], cube.P[pair[0]]))}$. Setze dann die Gerade in ε ein.`;
  const rt = `${num} : ${den - num}`;
  const pool = [rt, `${den - num} : ${num}`, `${num} : ${den}`, `1 : ${den}`, `1 : ${den - 1}`, `${den} : ${num}`, `1 : 1`, `2 : 1`, `1 : 2`, `1 : 3`, `3 : 1`, `2 : 3`, `3 : 2`].filter((x, i, a) => a.indexOf(x) === i);
  const wr: { text: string; message: string; why?: string; tag?: string; rule?: string }[] = [];
  if (`${den - num} : ${num}` !== rt) wr.push({ text: `${den - num} : ${num}`, message: `Das Verhältnis ist vertauscht: Von ${lab(pair[0], pair)} aus kommt zuerst der Teil mit t.`, why: "Von A aus ist der erste Abschnitt der Anteil t, der zweite der Rest 1 − t.", tag: "Verhältnis vertauscht", rule: "Teilverhältnis t : (1 − t), vom Stützpunkt aus gezählt." });
  if (`${num} : ${den}` !== rt) wr.push({ text: `${num} : ${den}`, message: "Das ist das Verhältnis des ersten Stücks zur ganzen Strecke, nicht zum Rest.", why: "Das zweite Stück ist der Rest 1 − t, nicht die ganze Strecke.", tag: "Anteil statt Verhältnis", rule: "Verhältnis der beiden Teilstücke, nicht Teil zur Gesamtstrecke." });
  for (const x of shuffle(rng, pool)) { if (wr.length >= 3) break; if (x !== rt && !wr.some((w) => w.text === x)) wr.push({ text: x, message: "Das passt nicht zu dem Wert von t aus Schritt 1: Der Punkt teilt die Strecke im Verhältnis t : (1 − t).", why: "Das Verhältnis folgt direkt aus dem Parameterwert t.", tag: "passt nicht zu t", rule: "Teilverhältnis t : (1 − t)." }); }
  const s2 = step(`In welchem Verhältnis teilt der Schnittpunkt die Strecke von ${lab(pair[0], pair)} nach ${lab(pair[1], pair)} (von ${lab(pair[0], pair)} aus gesehen)?`, [...given, mixChoice(rng, { text: rt }, wr.slice(0, 3))], "Der Parameterwert t ist der Anteil der Strecke vom Stützpunkt bis zum Schnittpunkt; der Rest ist 1 − t.", rt, [
    W("Teilverhältnis", "Anteil t, Rest 1 − t.", `t:(1-t)=\\frac{${tn(num)}}{${tn(den)}}:\\frac{${tn(den - num)}}{${tn(den)}}=${tn(num)}:${tn(den - num)}`),
  ]);
  return { intro: [], steps: [s1, s2], context: `cw3-${cube.a}` };
}
const cwL1 = (rng: Rng): Draft | null => cwL12(rng() < 0.5 ? "corner" : "other")(rng);
reg("ebene-lage-wuerfel", cwL1, cwL12("other"), cwL3);

void nm0; void take; void coin; void kgSame; void plFromParam; void crossV; void N; void txtPl; void planePiece; void anyPoint;
