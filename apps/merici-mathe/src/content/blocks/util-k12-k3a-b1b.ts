// Jahrgang 12/13 · Kapitel 3.1 (Agent A), Teil 2: bestand-weg-ort, bestand-verlauf-zuordnen.

import type { BlockDef, Content, Level, Rng } from "../types";
import { coin, mcq, mk, num, pick, randInt, retry, rq, step, t, text, tx, wl, type Draft, type Opt } from "./util-k12-k2";
import { al, areaName, fitWin, pieceRows, pwA4, pwAbs, pwIntegral, pwLine, pwPieces, rateCoord, sumTex, unitsOf, utex, type Pw } from "./util-k12-k3a";
import { flaecheWorked, hr, pieceMistakes, pieceText, until, halfInt, type K } from "./util-k12-k3a-b1";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";

const ALL: Level[] = [1, 2, 3];

// ===========================================================================
// bestand-weg-ort

interface MoveCtx {
  id: string;
  u: string;
  tu: string;
  /** Satz zur Bewegung, positive Geschwindigkeiten / mit Richtungswechsel */
  sentPos: (fn: string) => string;
  sentSig: (fn: string) => string;
  /** Beschreibung der Ortsgröße s(t) („der Ort in m, vom Startpunkt aus gemessen“) */
  sDesc: string;
  cells: [number, number][];
  vmax: number;
  /** Anfangsorte (Vielfache) */
  s0: number[];
  aList: number[];
}

const MOVE: MoveCtx[] = [
  {
    id: "aufzug", u: "m", tu: "s", sentPos: (fn) => `Ein Aufzug fährt im Schacht nach oben. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/s.`,
    sentSig: (fn) => `Ein Aufzug fährt im Schacht. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/s (positiv: aufwärts, negativ: abwärts).`,
    sDesc: "die Höhe über dem Erdgeschoss in m", cells: [[1, 1], [2, 1], [1, 2]], vmax: 4, s0: [5, 8, 10, 12, 15, 20, 25], aList: [0.5, 1, 1.5],
  },
  {
    id: "rad", u: "m", tu: "s", sentPos: (fn) => `Ein Radfahrer fährt auf einem geraden Radweg. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/s.`,
    sentSig: (fn) => `Ein Radfahrer fährt auf einem geraden Radweg hin und zurück. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/s (positiv: vorwärts, negativ: rückwärts).`,
    sDesc: "der Ort auf dem Radweg in m, vom Startpunkt aus gemessen", cells: [[1, 1], [2, 1], [1, 2], [2, 2]], vmax: 10, s0: [10, 15, 20, 25, 30, 40, 50], aList: [0.5, 1, 1.5, 2, 2.5],
  },
  {
    id: "spielerin", u: "m", tu: "s", sentPos: (fn) => `Beim Training läuft eine Spielerin an einer Linie entlang. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/s.`,
    sentSig: (fn) => `Beim Training läuft eine Spielerin an einer Linie entlang, vor und zurück. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/s (positiv: vorwärts, negativ: rückwärts).`,
    sDesc: "der Ort auf der Linie in m, vom Startpunkt aus gemessen", cells: [[1, 1], [2, 1], [1, 2]], vmax: 6, s0: [4, 5, 8, 10, 12, 15, 20], aList: [0.5, 1, 1.5, 2],
  },
  {
    id: "roboter", u: "m", tu: "min", sentPos: (fn) => `Ein Transportroboter fährt in einer Halle auf einer geraden Schiene. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/min.`,
    sentSig: (fn) => `Ein Transportroboter fährt in einer Halle auf einer geraden Schiene, vor und zurück. Der Graph zeigt die Geschwindigkeit ${fn}(t) in m/min (positiv: vorwärts, negativ: rückwärts).`,
    sDesc: "der Ort auf der Schiene in m, vom Startpunkt aus gemessen", cells: [[1, 10], [2, 10], [1, 20]], vmax: 60, s0: [10, 15, 20, 30, 40, 50], aList: [5, 10, 15, 20],
  },
];
const mctx = (rng: Rng): MoveCtx => pick(rng, MOVE);
/** Ort vom Nullpunkt aus (s(0) ist der Startort, nicht 0); zählt wie die frühere Fassung „vom Startpunkt aus gemessen“ */
const sText = (now: string): Content => keyLike(text(now.replace("vom Startpunkt aus gemessen", "vom Nullpunkt aus gemessen")), text(now));
const mUnits = (c: MoveCtx) => unitsOf({ u: c.u, tu: c.tu });

function wegOrt(level: Level, rng: Rng): Draft {
  if (level === 1) return wegL1(rng);
  if (level === 2) return wegL2(rng);
  return wegL3(rng);
}

function wegL1(rng: Rng): Draft {
  const c = mctx(rng);
  const k = pick(rng, c.cells);
  const kk: K = { x: k[0], y: k[1] };
  const cell = rq(kk.x * kk.y);
  const pw = until((): Pw => { const a = randInt(rng, 1, 3), h = randInt(rng, 2, 4), b = a + randInt(rng, 2, 4); return [[0, 0], [a, h], [b, h]]; }, (p) => p[1][1] * kk.y <= c.vmax);
  const a = pw[1][0], b = pw[2][0], h = pw[1][1];
  const s0 = pick(rng, c.s0);
  const w1 = rq(0.5 * a * h * cell), wAll = rq((0.5 * a * h + (b - a) * h) * cell);
  const pieces = pwPieces(pw);
  const t1 = rq(a * kk.x), t2 = rq(b * kk.x);
  const intro: Content[] = [sText(`${c.sentPos("v")} Ein Kästchen ist ${t(kk.x)} ${c.tu} breit und ${t(kk.y)} ${ruTextM(c)} hoch. Zu Beginn (t = 0) gilt s(0) = ${t(s0)} ${c.u}; dabei ist s(t) ${c.sDesc}.`), rateCoord(pw, c, "v", kk, { label: true })];
  const s1 = hr(step(`Welche Strecke legt die Bewegung von t = 0 bis t = ${t(t1)} ${c.tu} zurück?`, [{ t: "text", parts: ["Strecke: ", num(w1, { unit: c.u, mistakes: [mk(rq(a * h * cell), "Beim Dreieck wird das Produkt aus Grundseite und Höhe halbiert.", "Du hast Grundseite mal Höhe gerechnet, wie bei einem Rechteck.", "weg.dreieck-halbieren", { tag: "nicht halbiert", rule: "Dreiecksfläche = Grundseite · Höhe : 2.", next: "Teile das Produkt aus Grundseite und Höhe durch 2.", row: 0, short: "Dreieck: durch 2 teilen." })] })] }],
    `Der Graph zeigt v(t) bis t = ${t(t1)} ${c.tu}. Welche Fläche unter dem Graphen gehört zur Strecke?`, `Strecke bis t = ${t(t1)} ${c.tu}: ${t(w1)} ${c.u}.`, [wl("Dreieck", pieceText(pieces[0]), al(pieceRows(pieces[0], 1, mUnits(c), kk)))]), `Bis t = ${t(t1)} ${c.tu} steigt die Geschwindigkeit gleichmäßig von 0 aus. Rechne mit dieser Zeit als Grundseite und der Höhe am Ende.`);
  const s2 = hr(step(`Welche Strecke legt die Bewegung von t = 0 bis t = ${t(t2)} ${c.tu} insgesamt zurück?`, [{ t: "text", parts: ["Strecke: ", num(wAll, { unit: c.u, mistakes: [mk(rq((b - a) * h * cell), "Das ist nur das zweite Stück. Die Strecke umfasst den ganzen Zeitraum.", "Du hast nur das Rechteck gerechnet.", "weg.nur-zweites", { tag: "nur Teil 2", rule: "Die Gesamtstrecke ist die Summe aller Teilflächen.", next: "Addiere auch das erste Stück dazu.", row: 1, short: "Alle Teilflächen addieren." }), mk(w1, "Das ist nur das erste Stück. Die Strecke umfasst den ganzen Zeitraum.", "Du hast nur das Dreieck gerechnet.", "weg.nur-erstes", { tag: "nur Teil 1", rule: "Die Gesamtstrecke ist die Summe aller Teilflächen.", next: "Addiere auch das zweite Stück dazu.", row: 0, short: "Alle Teilflächen addieren." })] })] }],
    `Bis t = ${t(t2)} ${c.tu} sind es zwei Stücke. Welche Flächen addierst du?`, `Strecke: ${t(wAll)} ${c.u}.`, [...flaecheWorked(pieces, c, kk), wl("Gesamtstrecke", "Beide Teilflächen addieren.", `s_{\\text{ges}}=${sumTex([w1, rq(wAll - w1)], utex(c.u))}`)]), `Das erste Stück hat den Inhalt ${t(w1)} ${c.u}. Addiere das zweite Stück dazu.`);
  const pos = s0 + wAll;
  const s3 = hr(step(`Wo befindet sich der Körper bei t = ${t(t2)} ${c.tu}?`, [{ t: "text", parts: [`s(${t(t2)}) = `, num(pos, { unit: c.u, mistakes: [mk(wAll, "Das ist nur die zurückgelegte Strecke. Der Ort schließt die Startposition ein.", "Du hast die Ortsänderung als Ort eingetragen.", "weg.ohne-start", { tag: "Startort fehlt", rule: "Ort = Startort + Ortsänderung.", next: "Addiere die Ortsänderung zum Startort.", row: 0, short: "Ort = Startort + Ortsänderung." })] })] }],
    `Der Startort ist ${t(s0)} ${c.u}. Was kommt zur Strecke aus dem Schritt davor hinzu?`, `s(${t(t2)}) = ${t(s0)} ${c.u} + ${t(wAll)} ${c.u} = ${t(pos)} ${c.u}.`,
    [wl("Ort", "Ort = Startort + Ortsänderung (hier gleich der Strecke, weil v nie negativ ist).", `s(${tx(t2)}\\,${utex(c.tu)})=${sumTex([s0, wAll], utex(c.u))}`)]), `Die Strecke bis dahin ist ${t(wAll)} ${c.u}, der Startort ist ${t(s0)} ${c.u}. Welchen Ort erhältst du?`);
  return { context: `weg1 ${c.id}`, intro, steps: [s1, s2, s3] };
}
const ruTextM = (c: MoveCtx) => `${c.u}/${c.tu}`;

function wegL2(rng: Rng): Draft {
  const c = mctx(rng);
  const k = pick(rng, c.cells);
  const kk: K = { x: k[0], y: k[1] };
  const cell = rq(kk.x * kk.y);
  const target = pick(rng, [1, 1, -1, 0]);
  const pw = until(() => pwA4(rng, pick(rng, ["dreieck-rechteck", "rechteck-dreieck", "trapez"] as const), coin(rng, 0.2)), (p) => {
    const mx = Math.max(...p.map((q) => Math.abs(q[1]))) * kk.y;
    const tot = pwIntegral(p);
    return mx <= c.vmax && Math.sign(tot) === target && halfInt(tot);
  }, (p) => Math.max(...p.map((q) => Math.abs(q[1]))) * kk.y <= c.vmax && halfInt(pwIntegral(p)));
  const pieces = pwPieces(pw);
  const end = pw[pw.length - 1][0];
  const vals = pieces.map((p) => rq(p.area * cell));
  const net = rq(vals.reduce((s, v) => s + v, 0));
  const way = rq(pwAbs(pw) * cell);
  const intro: Content[] = [text(`${c.sentSig("v")} Ein Kästchen ist ${t(kk.x)} ${c.tu} breit und ${t(kk.y)} ${ruTextM(c)} hoch.`), rateCoord(pw, c, "v", kk, { label: true })];
  const tab: Content = {
    t: "table", head: [["Teil"], ["Zeitraum"], ["Ortsänderung"]],
    rows: pieces.map((p, i) => [[areaName(i + 1)], [`von ${t(rq(p.x0 * kk.x))} bis ${t(rq(p.x1 * kk.x))} ${c.tu}`], [num(vals[i], { unit: c.u, mistakes: pieceMistakes(p, i, kk) })]]),
  };
  const s1 = hr(step("Berechne die Ortsänderung in jedem Zeitraum (mit Vorzeichen).", [tab], `Die Tabelle reicht bis t = ${t(rq(end * kk.x))} ${c.tu} und hat ${pieces.length} Teilstücke. Woran erkennst du, ob ein Stück negativ zählt?`, `Ortsänderungen: ${vals.map((v) => t(v)).join("; ")} ${c.u}.`, flaecheWorked(pieces, c, kk)), `Das erste Stück reicht von t = ${t(rq(pieces[0].x0 * kk.x))} bis t = ${t(rq(pieces[0].x1 * kk.x))} ${c.tu}. Seine Höhe liest du an den beiden Enden ab.`);
  const netVal = vals.findIndex((v) => Math.abs(v - net) > 1e-9);
  const s2 = hr(step(`Wie groß ist die Ortsänderung von t = 0 bis t = ${t(rq(end * kk.x))} ${c.tu}?`, [{ t: "text", parts: ["Ortsänderung: ", num(net, { unit: c.u, mistakes: way !== net ? [mk(way, "Ortsänderung: Stücke rückwärts werden abgezogen.", "Du hast alle Beträge addiert. Das ist der zurückgelegte Weg, nicht die Ortsänderung.", "weg.betraege", { tag: "Weg statt Ortsänderung", rule: "Die Ortsänderung addiert die Teilflächen mit Vorzeichen.", next: "Ziehe rückwärts gefahrene Stücke ab.", row: 0, short: "Rückwärts abziehen." })] : [] })] }],
    `Die Bewegung reicht bis t = ${t(rq(end * kk.x))} ${c.tu}. Welche Vorzeichen haben die Teilstücke?`, `Ortsänderung: ${t(net)} ${c.u}.`, [wl("Ortsänderung", "Die Teilflächen werden mit Vorzeichen addiert.", `\\Delta s=${sumTex(vals, utex(c.u))}`)]), netVal >= 0 ? `Die Ortsänderung von ${areaName(netVal + 1)} beträgt ${t(vals[netVal])} ${c.u}. Addiere die übrigen mit Vorzeichen dazu.` : "Addiere die Teilflächen der Tabelle mit ihren Vorzeichen.");
  const s3 = hr(step(`Welchen Weg legt der Körper von t = 0 bis t = ${t(rq(end * kk.x))} ${c.tu} insgesamt zurück?`, [{ t: "text", parts: ["Weg: ", num(way, { unit: c.u, mistakes: way !== net ? [mk(net, "Der Weg zählt auch das Stück rückwärts: Beträge addieren.", "Du hast mit Vorzeichen addiert. Das ist die Ortsänderung, nicht der Weg.", "weg.ortsaenderung", { tag: "Ortsänderung statt Weg", rule: "Der Weg addiert die Beträge aller Teilflächen.", next: "Addiere die Beträge der Stücke.", row: 0, short: "Beträge addieren." })] : [] })] }],
    `Bis t = ${t(rq(end * kk.x))} ${c.tu} geht die Bewegung hin und zurück. Warum zählen beide Stücke positiv?`, `Weg: ${t(way)} ${c.u}.`, [wl("Weg", "Die Beträge aller Teilflächen werden addiert.", `s=${vals.map((v, i) => (i ? "+" : "") + (v < 0 ? `\\left|${tx(v)}\\,${utex(c.u)}\\right|` : `${tx(v)}\\,${utex(c.u)}`)).join("")}=${tx(way)}\\,${utex(c.u)}`)]), `Die Beträge der ersten beiden Stücke sind ${t(Math.abs(vals[0]))} und ${t(Math.abs(vals[1]))} ${c.u}. Addiere auch die übrigen Beträge.`);
  return { context: `weg2 ${c.id}`, intro, steps: [s1, s2, s3] };
}

function wegL3(rng: Rng): Draft {
  const c = mctx(rng);
  const g = retry(() => {
    const cc = pick(rng, [2, 3, 4, 5, 6]);
    const a = pick(rng, c.aList);
    if (a * cc > c.vmax) return null;
    return { cc, a, v0: a * cc };
  });
  const { cc, v0 } = g;
  const s0 = pick(rng, c.s0);
  const T = 2 * cc;
  const way = rq(v0 * cc);
  const pw: Pw = [[0, v0], [T, -v0]];
  const pieces = pwPieces(pw);
  // Zahlenstrahl mit Startmarke und Richtung zu Beginn (nur vorwärts): Umkehrstelle und Länge des Wegs bleiben offen,
  // das Ende des Strahls hängt nur vom Startort ab
  const st = s0 <= 8 ? 1 : s0 <= 25 ? 2 : 5;
  const end = Math.ceil((2 * s0) / st) * st;
  // Zahlen ab 9 Teilstrichen nur an jedem zweiten (auf dem Handy drängten sich Zahlen, „Start“ und Pfeil);
  // „Start“ steht im Pfeil-Text, nicht am Punkt (dort berührte die Pfeilspitze das Wort)
  const wide = end / st > 8;
  const line: Content = keyless({ t: "numberline", line: { start: 0, end, step: st, labelEvery: st * (wide ? 2 : 1) }, unit: c.u, dots: [{ value: s0 }], arrows: [{ from: s0, to: s0 + (wide ? 2 * st : st), label: c.id === "aufzug" ? "ab Start aufwärts" : "ab Start vorwärts" }] });
  // Graph ohne Flächen: gleich große Flächen A₁/A₂ verrieten Rückkehrzeit und Weg – sie stehen im Lösungsweg
  const filled = rateCoord(pw, c, "v", { x: 1, y: 1 }, { auto: true, label: true });
  const intro: Content[] = [sText(`${c.sentSig("v")} Zu Beginn (t = 0) gilt s(0) = ${t(s0)} ${c.u}; dabei ist s(t) ${c.sDesc}. Betrachtet wird der Zeitraum von 0 bis ${t(T)} ${c.tu}.`), keyLike(rateCoord(pw, c, "v", { x: 1, y: 1 }, { auto: true, fill: false }), filled), line];
  const un = mUnits(c);
  const s1 = step("Zu welchem Zeitpunkt kehrt die Bewegung um?", [{ t: "text", parts: ["t = ", num(cc, { unit: c.tu, mistakes: [mk(T, "Das ist das Ende des Zeitraums. Die Umkehr ist dort, wo der Graph die Zeitachse schneidet.", "Du hast das Ende des Graphen genommen, nicht die Nullstelle.", "weg.ende", { tag: "Ende statt Umkehr", rule: "Die Umkehr liegt an der Nullstelle der Geschwindigkeit.", next: "Suche die Stelle, an der v(t) = 0 gilt.", row: 0, short: "Umkehr: Nullstelle von v." })] })] }],
    `Die Geschwindigkeit startet bei ${t(v0)} ${c.u}/${c.tu}. Wo schneidet der Graph die Zeitachse?`, `Die Bewegung kehrt bei t = ${t(cc)} ${c.tu} um.`, [wl("Nullstelle von v", "Die Geschwindigkeit wechselt dort ihr Vorzeichen.", `v(t)=0\\ \\Rightarrow\\ t=${tx(cc)}\\,${utex(c.tu)}`)]);
  const s2 = hr(step(`Zu welchem Zeitpunkt ist der Körper wieder am Startort, also s(t) = ${t(s0)} ${c.u}?`, [{ t: "text", parts: ["t = ", num(T, { unit: c.tu, mistakes: [mk(cc, "Bei t = " + t(cc) + " " + c.tu + " kehrt die Bewegung um. Der Startort ist erst wieder erreicht, wenn der Weg zurück gleich lang ist wie der Weg hin.", "Du hast den Umkehrzeitpunkt eingetragen.", "weg.umkehr", { tag: "Umkehr statt Rückkehr", rule: "Am Startort ist die Ortsänderung wieder 0: Hin- und Rückweg sind gleich lang.", next: "Suche den Zeitpunkt, an dem sich die Flächen über und unter der Achse ausgleichen.", row: 0, short: "Hin und zurück gleich lang." })] })] }],
    `Bis t = ${t(T)} ${c.tu} ist der Körper hin und zurück gefahren. Wann heben sich die Flächen auf?`, `Rückkehr bei t = ${t(T)} ${c.tu}.`,
    [{ ...wl("Flächen", "Die Fläche über der Achse (vorwärts) und die unter der Achse (rückwärts) sind gleich groß.", al(pieces.flatMap((p, i) => pieceRows(p, i + 1, un, { x: 1, y: 1 })))), show: [filled] }, wl("Ortsänderung 0", "Die beiden Flächen heben sich auf: Der Körper ist wieder am Startort.", `\\Delta s=${sumTex(pieces.map((p) => p.area), utex(c.u))}`)]), `Bis t = ${t(cc)} ${c.tu} legt der Körper ${t(rq(way / 2))} ${c.u} zurück. Wie lange braucht er für den Rückweg?`);
  const s3 = hr(step(`Welchen Weg legt der Körper von t = 0 bis t = ${t(T)} ${c.tu} zurück?`, [{ t: "text", parts: ["Weg: ", num(way, { unit: c.u, mistakes: [mk(0, "Der Weg zählt auch das Stück rückwärts: Beträge addieren.", "Du hast die Ortsänderung eingetragen. Vorwärts und rückwärts heben sich dort auf, der Weg aber nicht.", "weg.ortsaenderung", { tag: "Ortsänderung statt Weg", rule: "Der Weg addiert die Beträge aller Teilflächen.", next: "Zähle beide Richtungen positiv.", row: 0, short: "Beträge addieren." }), mk(rq(way / 2), "Das ist nur der Weg in eine Richtung. Die Bewegung geht hin und zurück.", "Du hast nur eine der beiden Flächen gerechnet.", "weg.nur-hin", { tag: "nur ein Stück", rule: "Der Weg umfasst Hin- und Rückweg.", next: "Addiere beide Flächen als Beträge.", row: 0, short: "Hin und zurück addieren." })] })] }],
    `Bis t = ${t(T)} ${c.tu} fährt der Körper hin und zurück. Warum zählen beide Strecken beim Weg positiv?`, `Weg: ${t(way)} ${c.u}.`,
    [wl("Weg", "Die Beträge der beiden Flächen werden addiert.", `s=\\left|${tx(pieces[0].area)}\\,${utex(c.u)}\\right|+\\left|${tx(pieces[1].area)}\\,${utex(c.u)}\\right|=${tx(way)}\\,${utex(c.u)}`)]), `Der Weg bis zur Umkehr beträgt ${t(rq(way / 2))} ${c.u}. Der Rückweg ist genauso lang.`);
  return { context: `weg3 ${c.id}`, intro, steps: [s1, s2, s3] };
}

// ===========================================================================
// bestand-verlauf-zuordnen

interface Seg { len: number; r: number }
const segPoints = (b0: number, segs: Seg[]): Pw => { const pts: Pw = [[0, b0]]; let x = 0, y = b0; for (const s of segs) { x += s.len; y += s.len * s.r; pts.push([x, y]); } return pts; };
const ratePoints = (segs: Seg[]): Pw => { const pts: Pw = []; let x = 0; for (const s of segs) { pts.push([x, s.r], [x + s.len, s.r]); x += s.len; } return pts; };
/** Wert des Streckenzugs an Stellen (für Unterscheidbarkeit der Kärtchen) */
const sampleAt = (pw: Pw, xs: number[]): number[] => xs.map((x) => { let y = pw[0][1]; for (let i = 0; i + 1 < pw.length; i++) if (pw[i + 1][0] > pw[i][0] && x >= pw[i][0] - 1e-9 && x <= pw[i + 1][0] + 1e-9) y = pw[i][1] + ((pw[i + 1][1] - pw[i][1]) * (x - pw[i][0])) / (pw[i + 1][0] - pw[i][0]); return y; });
const distinctPw = (list: Pw[], T: number, min = 0.5): boolean => {
  const xs = [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75, 4.25, 4.75, 5.25, 5.75].filter((x) => x <= T);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = sampleAt(list[i], xs), b = sampleAt(list[j], xs);
    if (!a.some((v, n) => Math.abs(v - b[n]) >= min)) return false;
  }
  return true;
};
/** Kärtchen: Koordinatensystem mit Linienzug, gemeinsames Fenster */
function cardOf(pw: Pw, win: ReturnType<typeof fitWin>, yLabel: string): Content {
  return { t: "coord", ...win, xLabel: "t", yLabel, lines: [pwLine(pw)] };
}

function verlauf(level: Level, rng: Rng): Draft {
  const c: VC = pick(rng, [{ id: "tank", u: "l", tu: "min", V: "V", fn: "r", sit: "In einem Tank ändert sich das Wasservolumen.", st: "Wasservolumen", sc: 5 }, { id: "becken", u: "m³", tu: "h", V: "V", fn: "r", sit: "In einem Becken ändert sich das Wasservolumen.", st: "Wasservolumen", sc: 1 }, { id: "halle", u: "Personen", tu: "h", V: "N", fn: "r", sit: "In einer Halle ändert sich die Zahl der Besucher.", st: "Besucherzahl", sc: 10 }]);
  if (level === 1) return verlaufL1(rng, c);
  if (level === 2) return verlaufL2(rng, c);
  return verlaufL3(rng, c);
}
type VC = { id: string; u: string; tu: string; V: string; fn: string; sit: string; st: string; sc: number };
/** Zahl mit Einheit: „1 Person“, „20 Personen“ */
const nu = (n: number, u: string): string => `${t(n)} ${u === "Personen" && Math.abs(n) === 1 ? "Person" : u}`;
const ruN = (n: number, c: VC): string => `${t(n)} ${c.u === "Personen" && Math.abs(n) === 1 ? "Person" : c.u}/${c.tu}`;

/** Streckenzug mit Faktor sc in y (Einheiten des Kontexts) */
const scaled = (pw: Pw, sc: number): Pw => pw.map(([x, y]) => [x, rq(y * sc)]);

function verlaufL1(rng: Rng, c: VC): Draft {
  const sc = c.sc;
  const r = pick(rng, [1, 1, 2, 2, 0]);
  const T = pick(rng, [3, 4, 5]);
  const b0 = randInt(rng, 1, 4);
  const mkPw = (b: number, rr: number): Pw => scaled(segPoints(b, [{ len: T, r: rr }]), sc);
  const right = mkPw(b0, r);
  const wrongs: { pw: Pw; msg: string; why: string; tag: string }[] = [];
  const negR = r === 0 ? -1 : -r;
  wrongs.push({ pw: mkPw(-negR * T + randInt(rng, 0, 1), negR), msg: r === 0 ? "Die Rate ist 0: Der Bestand fällt nicht, er bleibt gleich." : "Die Rate ist positiv: Der Bestand steigt, er fällt nicht.", why: "Der Graph hat die falsche Richtung.", tag: "falsche Richtung" });
  if (r > 0) wrongs.push({ pw: mkPw(randInt(rng, 1, 5), 0), msg: "Die Rate ist nicht null: Der Bestand ändert sich, er bleibt nicht gleich.", why: "Der Graph ist waagerecht, obwohl die Rate nicht 0 ist.", tag: "waagerecht" });
  else wrongs.push({ pw: mkPw(randInt(rng, 1, 3), 2), msg: "Die Rate ist 0: Der Bestand steigt nicht.", why: "Der Graph steigt, obwohl die Rate 0 ist.", tag: "steigt" });
  wrongs.push({ pw: mkPw(randInt(rng, 1, 3), r === 0 ? 1 : 2 * r), msg: r === 0 ? "Die Rate ist 0: Der Bestand steigt nicht." : "Der Graph steigt schneller, als die Rate es zulässt: Seine Steigung ist die Rate.", why: r === 0 ? "Der Graph steigt, obwohl die Rate 0 ist." : "Die Steigung des Bestandsgraphen ist die Rate; dieser Graph steigt schneller.", tag: "zu steil" });
  const cand = [right, ...wrongs.map((w) => w.pw)];
  if (!distinctPw(cand, T, 0.5 * sc)) return verlaufL1(rng, c);
  const all = cand.flatMap((p) => p.map((q) => q[1]));
  const win = fitWin({ x0: 0, x1: T, y0: Math.min(...all), y1: Math.max(...all), kx: 1 });
  const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
  const names = ["A", "B", "C", "D"];
  const cards = order.map((i) => cardOf(cand[i], win, c.V));
  const rightIdx = order.indexOf(0);
  const rate = scaled(ratePoints([{ len: T, r }]), sc);
  const intro: Content[] = [text(`${c.sit} Der Graph zeigt die Änderungsrate ${c.fn}(t) in ${c.u}/${c.tu}.`), rateCoordPlain(rate, c, fitWin({ x0: 0, x1: T, y0: Math.min(0, r * sc), y1: Math.max(0, r * sc), kx: 1 }))];
  const choiceC: Content = {
    t: "choice", options: names, answer: [rightIdx], cards,
    mistakes: order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: wrongs[i - 1].msg, why: wrongs[i - 1].why, tag: wrongs[i - 1].tag, short: "Die Steigung des Bestandsgraphen ist die Rate.", row: 0 }])),
  };
  const s1 = step("Welcher Graph zeigt den Verlauf des Bestands?", [choiceC], `Die Rate ist konstant ${ruN(r * sc, c)}. Wie muss die Steigung des Bestandsgraphen aussehen?`, `Der Bestand ${r > 0 ? "steigt gleichmäßig" : "bleibt konstant"}: Graph ${names[rightIdx]}.`,
    [wl("Rate deuten", r > 0 ? `Die Rate ist konstant ${ruN(r * sc, c)}: Der Bestand steigt gleichmäßig um ${nu(r * sc, c.u)} pro ${c.tu}.` : "Die Rate ist 0: Der Bestand ändert sich nicht.", `${c.fn}(t)=${tx(r * sc)}\\ \\Rightarrow\\ ${c.V}'(t)=${tx(r * sc)}`)]);
  const s2 = step("Lies am gezeigten Bestandsgraphen ab: Wie groß ist der Anfangsbestand?", [cardOfBig(right, win, c), { t: "text", parts: [`${c.V}(0) = `, num(b0 * sc, { unit: c.u })] }], `Der Graph reicht bis t = ${t(T)} ${c.tu}. An welcher Höhe schneidet er die senkrechte Achse?`, `Der Anfangsbestand beträgt ${nu(b0 * sc, c.u)}.`,
    [wl("Ablesen", "Der Graph beginnt bei t = 0 auf der Höhe des Anfangsbestands.", `${c.V}(0)=${tx(b0 * sc)}\\,${utex(c.u)}`)]);
  return { context: `verlauf1 ${c.id} r=${r}`, intro, steps: [s1, s2] };
}
const rateCoordPlain = (pw: Pw, c: VC, win: ReturnType<typeof fitWin>): Content => ({ t: "coord", ...win, xLabel: `t in ${c.tu}`, yLabel: `${c.fn}(t) in ${c.u}/${c.tu}`, lines: [pwLine(pw, c.fn)] });
const cardOfBig = (pw: Pw, win: ReturnType<typeof fitWin>, c: VC): Content => ({ t: "coord", ...win, xLabel: `t in ${c.tu}`, yLabel: `${c.V}(t) in ${c.u}`, lines: [pwLine(pw, c.V, { dots: true })] });

function verlaufL2(rng: Rng, c: VC): Draft {
  const sc = c.sc;
  type Kind = "hoch" | "tief" | "knick";
  const kind = pick(rng, ["hoch", "tief", "knick", "hoch", "tief"] as Kind[]);
  const l1 = randInt(rng, 2, 3), l2 = randInt(rng, 2, 3);
  const T = l1 + l2;
  const pm = (): number => pick(rng, [2, 3]);
  let r1: number, r2: number;
  if (kind === "hoch") { r1 = pm(); r2 = -pm(); }
  else if (kind === "tief") { r1 = -pm(); r2 = pm(); }
  else { const sg = coin(rng) ? 1 : -1; const a = pm(); let b = pm(); if (b === a) b = a === 2 ? 3 : 2; r1 = sg * a; r2 = sg * b; }
  const segs: Seg[] = [{ len: l1, r: r1 }, { len: l2, r: r2 }];
  const minOf = (ss: Seg[]) => { let y = 0, m = 0; for (const x of ss) { y += x.len * x.r; m = Math.min(m, y); } return m; };
  const b0For = (ss: Seg[]) => -minOf(ss) + randInt(rng, 0, 2) + (minOf(ss) < 0 ? 1 : 0);
  const reverse = coin(rng);
  const mkB = (ss: Seg[]): Pw => scaled(segPoints(b0For(ss), ss), sc);
  const mkR = (ss: Seg[]): Pw => scaled(ratePoints(ss), sc);
  const rightB = mkB(segs);
  const swapped: Seg[] = [{ len: l2, r: r2 }, { len: l1, r: r1 }];
  const neg: Seg[] = segs.map((x) => ({ len: x.len, r: -x.r }));
  const candB: { pw: Pw; msg: string; why: string; tag: string }[] = [
    { pw: mkB(neg), msg: "Wo die Rate positiv ist, steigt der Bestand; wo sie negativ ist, fällt er.", why: "Der Graph verläuft gerade umgekehrt: Steigen und Fallen sind vertauscht.", tag: "Steigen und Fallen vertauscht" },
    { pw: mkR(segs), msg: "Das ist die Rate selbst. Gesucht ist der Bestand: Seine Steigung ist die Rate.", why: "Du hast den Graphen der Rate gewählt, nicht den Bestandsverlauf.", tag: "Rate statt Bestand" },
    { pw: mkB(swapped), msg: "Die Reihenfolge stimmt nicht: Die erste Rate gehört zum ersten Zeitabschnitt.", why: "Die beiden Abschnitte sind vertauscht.", tag: "Abschnitte vertauscht" },
  ];
  const candR: { pw: Pw; msg: string; why: string; tag: string }[] = [
    { pw: mkR(neg), msg: "Wo der Bestand steigt, ist die Rate positiv; wo er fällt, ist sie negativ.", why: "Das Vorzeichen der Rate ist vertauscht.", tag: "Vorzeichen vertauscht" },
    { pw: rightB.map(([x, y]): [number, number] => [x, rq(y - rightB[0][1])]), msg: "Das ist der Bestandsverlauf selbst. Gesucht ist die Rate: die Steigung des Bestandsgraphen.", why: "Du hast den Graphen des Bestands als Rate gewählt.", tag: "Bestand statt Rate" },
    { pw: mkR(swapped), msg: "Die Reihenfolge stimmt nicht: Der erste Zeitabschnitt hat die erste Rate.", why: "Die beiden Abschnitte sind vertauscht.", tag: "Abschnitte vertauscht" },
  ];
  const rightPw = reverse ? mkR(segs) : rightB;
  const cands = reverse ? candR : candB;
  const list = [rightPw, ...cands.map((w) => w.pw)];
  if (!distinctPw(list, T, 0.5 * sc)) return verlaufL2(rng, c);
  const all = list.flatMap((p) => p.map((q) => q[1]));
  const win = fitWin({ x0: 0, x1: T, y0: Math.min(...all), y1: Math.max(...all), kx: 1 });
  const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
  const names = ["A", "B", "C", "D"];
  const cards = order.map((i) => cardOf(list[i], win, reverse ? c.fn : c.V));
  const rightIdx = order.indexOf(0);
  const choiceC: Content = {
    t: "choice", options: names, answer: [rightIdx], cards,
    mistakes: order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: cands[i - 1].msg, why: cands[i - 1].why, tag: cands[i - 1].tag, short: "Die Steigung des Bestandsgraphen ist die Rate.", row: 0 }])),
  };
  const bAll = rightB.map((p) => p[1]);
  const given: Content = reverse
    ? cardOfBig(rightB, fitWin({ x0: 0, x1: T, y0: 0, y1: Math.max(...bAll), kx: 1 }), c)
    : rateCoordPlain(mkR(segs), c, fitWin({ x0: 0, x1: T, y0: Math.min(0, r1 * sc, r2 * sc), y1: Math.max(0, r1 * sc, r2 * sc), kx: 1 }));
  const intro: Content[] = [text(reverse ? `${c.sit} Der Graph zeigt den Bestand ${c.V}(t) in ${c.u}.` : `${c.sit} Der Graph zeigt die Änderungsrate ${c.fn}(t) in ${c.u}/${c.tu}. Der Anfangsbestand ist nicht bekannt.`), given];
  const tl = `t = ${t(l1)} ${c.tu}`;
  const s1 = step(reverse ? "Welcher Graph zeigt die zugehörige Änderungsrate?" : "Welcher Graph zeigt einen möglichen Verlauf des Bestands?", [choiceC], reverse ? `Lies am Bestandsgraphen die Steigung im ersten Abschnitt bis t = ${t(l1)} ${c.tu} ab. Welche Rate gehört dazu?` : `Im ersten Abschnitt bis t = ${t(l1)} ${c.tu} ist die Rate ${ruN(r1 * sc, c)}. Wie verläuft der Bestand dort?`, `Graph ${names[rightIdx]} passt.`,
    [wl("Abschnitte", `Im ersten Abschnitt (bis ${tl}) ist die Rate ${ruN(r1 * sc, c)}, im zweiten ${ruN(r2 * sc, c)}.`, `${c.fn}(t)=${tx(r1 * sc)}\\ \\text{für}\\ t<${tx(l1)}\\,${utex(c.tu)},\\quad ${c.fn}(t)=${tx(r2 * sc)}\\ \\text{für}\\ t>${tx(l1)}\\,${utex(c.tu)}`),
      wl("Steigung", "Die Steigung des Bestandsgraphen stimmt in jedem Abschnitt mit der Rate überein.")]);
  const T_HOCH = "einen Hochpunkt, weil die Rate das Vorzeichen von + nach − wechselt";
  const T_TIEF = "einen Tiefpunkt, weil die Rate das Vorzeichen von − nach + wechselt";
  const T_KEIN = "keinen Extrempunkt, weil die Rate ihr Vorzeichen nicht wechselt";
  const T_MAX = `einen Hochpunkt, weil die Rate bei ${tl} am größten ist`;
  const noExt = { message: "Die Rate wechselt dort ihr Vorzeichen nicht: Es gibt keinen Hoch- oder Tiefpunkt.", why: "Ohne Vorzeichenwechsel der Rate hat der Bestand keinen Extrempunkt.", tag: "kein Vorzeichenwechsel", short: "Extrempunkt nur bei Vorzeichenwechsel der Rate.", row: 0 };
  const hasExt = { message: "Die Rate wechselt dort ihr Vorzeichen: Der Bestand hat einen Extrempunkt.", why: "Ein Vorzeichenwechsel der Rate ergibt einen Hoch- oder Tiefpunkt.", tag: "Vorzeichenwechsel übersehen", short: "Vorzeichenwechsel der Rate = Extrempunkt.", row: 0 };
  const wrongType = (want: string) => ({ message: `Die Rate wechselt hier ${want}: Prüfe, ob der Bestand erst steigt oder erst fällt.`, why: "Hochpunkt und Tiefpunkt sind vertauscht.", tag: "Hoch und Tief vertauscht", short: "Hochpunkt: Rate von + nach −; Tiefpunkt: von − nach +.", row: 0 });
  const maxWhy = { message: "Wo die Rate am größten ist, wächst der Bestand am stärksten. Ein Hochpunkt entsteht beim Vorzeichenwechsel von + nach −.", why: "Der größte Wert der Rate ist nicht dasselbe wie ein Hochpunkt des Bestands.", tag: "Rate und Bestand verwechselt", short: "Hochpunkt: Rate wechselt von + nach −.", row: 0 };
  const optsAll: Opt[] = [
    { text: T_HOCH, ...(kind === "tief" ? wrongType("von − nach +") : kind === "knick" ? noExt : {}) },
    { text: T_TIEF, ...(kind === "hoch" ? wrongType("von + nach −") : kind === "knick" ? noExt : {}) },
    { text: T_KEIN, ...(kind !== "knick" ? hasExt : {}) },
    { text: T_MAX, ...(kind === "knick" ? noExt : maxWhy) },
  ];
  const rightText = kind === "hoch" ? T_HOCH : kind === "tief" ? T_TIEF : T_KEIN;
  const sgnWord = (v: number) => (v > 0 ? "+" : "−");
  const same = r1 * r2 > 0;
  const s2 = hr(step(`Welche Aussage über den Bestand bei ${tl} stimmt?`, [{ t: "text", parts: [`Bei ${tl} hat der Bestand …`] }, mcq(rng, { text: rightText }, optsAll.filter((o) => o.text !== rightText), 4)], `Vergleiche das Vorzeichen der Rate vor und nach ${tl}. Wechselt es dort?`, `Bei ${tl} hat der Bestand ${rightText}.`,
    [wl("Vorzeichen vergleichen", same ? `Vor und nach ${tl} hat die Rate dasselbe Vorzeichen (${sgnWord(r1)}): kein Vorzeichenwechsel.` : `Vor ${tl} hat die Rate das Vorzeichen ${sgnWord(r1)}, danach ${sgnWord(r2)}.`, same ? `${c.fn}(t)${r1 > 0 ? ">" : "<"}0\\ \\text{vor und nach}\\ t=${tx(l1)}\\,${utex(c.tu)}` : `${c.fn}\\ \\text{wechselt von}\\ ${sgnWord(r1)}\\ \\text{nach}\\ ${sgnWord(r2)}`)]), `Die Rate beträgt vor ${tl} ${ruN(r1 * sc, c)}, danach ${ruN(r2 * sc, c)}. Was bedeutet das für den Bestand an dieser Stelle?`);
  return { context: `verlauf2 ${c.id} ${kind}${reverse ? " rev" : ""}`, intro, steps: [s1, s2] };
}

function verlaufL3(rng: Rng, c: VC): Draft {
  const sc = c.sc;
  const negS = coin(rng, 0.3);
  const r0 = pick(rng, [1, 2, 3]);
  const r = negS ? -r0 : r0;
  const T = pick(rng, [4, 5, 6]);
  const b0 = negS ? r0 * T + randInt(rng, 0, 2) : randInt(rng, 2, 5);
  const mkPw = (b: number, rr: number): Pw => scaled(segPoints(b, [{ len: T, r: rr }]), sc);
  const right = mkPw(b0, r);
  const dB = b0 > 1 ? pick(rng, [-1, 1]) : 1;
  const flatter = Math.abs(r) > 1 ? r - Math.sign(r) : r + Math.sign(r) * 2;
  const steeper = r + Math.sign(r);
  const wrongs = [
    { pw: mkPw(b0 + dB, r), msg: "Der Graph hat die richtige Form; prüfe, wo er die senkrechte Achse schneidet (Anfangsbestand) und wie steil er ist.", why: "Die Steigung stimmt, aber der Anfangsbestand nicht.", tag: "falscher Anfangsbestand" },
    { pw: mkPw(b0, steeper), msg: "Der Graph hat den richtigen Anfangsbestand; prüfe, wie steil er ist: Die Steigung ist die Rate.", why: "Der Anfangsbestand stimmt, aber der Graph ist zu steil.", tag: "zu steil" },
    { pw: mkPw(b0, flatter), msg: "Der Graph hat den richtigen Anfangsbestand; prüfe, wie steil er ist: Die Steigung ist die Rate.", why: "Der Anfangsbestand stimmt, aber der Graph ist zu flach.", tag: "zu flach" },
  ];
  const list = [right, ...wrongs.map((w) => w.pw)];
  const lo = Math.min(...list.flatMap((p) => p.map((q) => q[1])));
  if (lo < 0 || !distinctPw(list, T, 0.5 * sc)) return verlaufL3(rng, c);
  const all = list.flatMap((p) => p.map((q) => q[1]));
  const win = fitWin({ x0: 0, x1: T, y0: 0, y1: Math.max(...all), kx: 1 });
  const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
  const names = ["A", "B", "C", "D"];
  const cards = order.map((i) => cardOf(list[i], win, c.V));
  const rightIdx = order.indexOf(0);
  const choiceC: Content = {
    t: "choice", options: names, answer: [rightIdx], cards,
    mistakes: order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: wrongs[i - 1].msg, why: wrongs[i - 1].why, tag: wrongs[i - 1].tag, short: "Anfangsbestand und Steigung müssen beide stimmen.", row: 0 }])),
  };
  const rate = scaled(ratePoints([{ len: T, r }]), sc);
  const intro: Content[] = [text(`${c.sit} Zu Beginn (t = 0) beträgt der Bestand ${nu(b0 * sc, c.u)}. Der Graph zeigt die Änderungsrate ${c.fn}(t) in ${c.u}/${c.tu}.`), rateCoordPlain(rate, c, fitWin({ x0: 0, x1: T, y0: Math.min(0, r * sc), y1: Math.max(0, r * sc), kx: 1 }))];
  const s1 = step("Welcher Graph zeigt den Verlauf des Bestands?", [choiceC], `Der Anfangsbestand ist ${nu(b0 * sc, c.u)}. Welche Steigung gehört zur Rate ${ruN(r * sc, c)}?`, `Graph ${names[rightIdx]}: Er beginnt bei ${nu(b0 * sc, c.u)} und ${r > 0 ? "steigt" : "fällt"} um ${nu(Math.abs(r) * sc, c.u)} pro ${c.tu}.`,
    [wl("Anfangsbestand und Steigung", `Der Graph beginnt bei ${nu(b0 * sc, c.u)}; seine Steigung ist die Rate ${ruN(r * sc, c)}.`, `${c.V}(0)=${tx(b0 * sc)}\\,${utex(c.u)},\\quad ${c.V}'(t)=${c.fn}(t)=${tx(r * sc)}`)]);
  const tq = pick(rng, [2, 3, T]);
  const ans = rq((b0 + r * tq) * sc);
  const s2 = step(`Lies am Bestandsgraphen ab: Wie groß ist der Bestand bei t = ${t(tq)} ${c.tu}?`, [cardOfBig(right, win, c), { t: "text", parts: [`${c.V}(${t(tq)}) = `, num(ans, { unit: c.u, mistakes: [mk(b0 * sc, `Das ist der Anfangsbestand, bei t = 0. Gesucht ist der Bestand bei t = ${t(tq)}.`, "Du hast den Wert bei t = 0 abgelesen.", "verlauf.anfangswert", { tag: "falsche Stelle", rule: "Abgelesen wird an der verlangten Stelle t.", next: `Gehe bei t = ${t(tq)} senkrecht zum Graphen.`, row: 0, short: `An der Stelle t = ${t(tq)} ablesen.` })] })] }],
    `Gehe bei t = ${t(tq)} ${c.tu} senkrecht zum Bestandsgraphen. Welchen Wert liest du dort ab?`, `${c.V}(${t(tq)}) = ${nu(ans, c.u)}.`,
    [wl("Ablesen", "Anfangsbestand plus Rate mal Zeit liefert den Wert, den man im Graphen abliest.", `${c.V}(${tx(tq)}\\,${utex(c.tu)})=${sumTex([b0 * sc, rq(r * tq * sc)], utex(c.u))}`)]);
  return { context: `verlauf3 ${c.id}${negS ? " neg" : ""}`, intro, steps: [s1, s2] };
}

export const k12K3aPart1b: BlockDef[] = [
  { id: "bestand-weg-ort", levels: ALL, generate: wegOrt },
  { id: "bestand-verlauf-zuordnen", levels: ALL, generate: verlauf },
];
