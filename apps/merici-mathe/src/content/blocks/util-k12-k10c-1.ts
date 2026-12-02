// Jahrgang 12/13 · Kapitel 10 (Datei c): konfint-idee, konfint-vertraeglichkeit-pruefen, konfint-grafisch (10.4).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (nur importieren), util-k12-k10c.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceOpts, retry, selGap, tableOf, text, wl, mt, type MOpt } from "./util-k12-k8";
import { step } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";
import { confWilson, ellipseCoord, progRel, Z_TABLE, zOfTable, betaOfTable } from "./util-k12-k10";
import { choiceBal, choiceBalPick, mis } from "./util-k12-k10a";
import { nfx as nf, listSel, KCTX, ctxH, bT, conceptStep, edge, edgeAll, grid, kSample, pT, pX, selTable, zT, zX, ivTex, r3, pick, sample, shuffle, type Concept, type Draft } from "./util-k12-k10c";

const dTx = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", "{,}");
const dT = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", ",");
const firstNum = (t: string): string => (t.match(/\d{2,}/) ?? [t.slice(0, 12)])[0];

// ===========================================================================
// konfint-idee

type Sit = (rng: Rng) => string;
const NS = [100, 150, 200, 250, 400, 500, 1000];
const nOf = (rng: Rng): number => pick(rng, NS);
const xOf = (rng: Rng, n: number, lo: number, hi: number): number => Math.round(n * (lo + Math.floor(rng() * Math.round((hi - lo) * 100 + 1)) / 100));
const PROG1: Sit[] = [
  (r) => `Eine faire Münze hat die Wahrscheinlichkeit p = 0,5 für Kopf. Welche Anteile Kopf sind bei ${nOf(r)} Würfen zu erwarten?`,
  (r) => `Eine Maschine erzeugt erfahrungsgemäß ${pick(r, [2, 3, 4, 5, 6])} % Ausschuss. Welche Ausschussanteile sind bei ${nOf(r)} geprüften Teilen zu erwarten?`,
  (r) => `Laut Hersteller keimen ${pick(r, [85, 90, 92, 95])} % der Samen. Welche Keimanteile sind in einer Probe von ${nOf(r)} Samen zu erwarten?`,
  (r) => `Ein Glücksrad zeigt mit der bekannten Wahrscheinlichkeit ${pick(r, [20, 25, 30, 40])} % Rot. Welche Anteile Rot sind bei ${nOf(r)} Drehungen zu erwarten?`,
  (r) => `Eine Strecke ist erfahrungsgemäß zu ${pick(r, [80, 85, 90]) } % pünktlich. Welche Anteile pünktlicher Züge sind unter ${nOf(r)} beobachteten Zügen zu erwarten?`,
  (r) => `Bei einer Wahl erhielt eine Partei ${pick(r, [12, 18, 24, 32, 41])} % der Stimmen. Welche Anteile sind in einer Umfrage unter ${nOf(r)} Wahlberechtigten zu erwarten?`,
  (r) => `Ein Spiel wird mit der bekannten Wahrscheinlichkeit ${pick(r, [15, 25, 35, 45])} % gewonnen. Welche Gewinnanteile sind bei ${nOf(r)} Spielen zu erwarten?`,
];
const CONF1: Sit[] = [
  (r) => { const n = nOf(r); return `Eine Umfrage unter ${n} Personen ergab ${pick(r, [31, 36, 42, 48, 55, 61])} % Zustimmung. Was lässt sich über die Zustimmung in der ganzen Bevölkerung sagen?`; },
  (r) => { const n = nOf(r); return `Von ${n} geprüften Teilen sind ${xOf(r, n, 0.02, 0.08)} defekt. Was lässt sich über den Ausschussanteil der gesamten Produktion sagen?`; },
  (r) => { const n = nOf(r); return `In einer Probe von ${n} Samen keimen ${xOf(r, n, 0.82, 0.95)}. Was lässt sich über den Keimanteil der ganzen Lieferung sagen?`; },
  (r) => { const n = nOf(r); return `Ein Glücksrad wurde ${n}-mal gedreht und zeigte ${xOf(r, n, 0.2, 0.4)}-mal Rot. Was lässt sich über die Wahrscheinlichkeit für Rot sagen?`; },
  (r) => { const n = nOf(r); return `Unter ${n} beobachteten Zügen waren ${xOf(r, n, 0.78, 0.92)} pünktlich. Was lässt sich über die Pünktlichkeit der ganzen Strecke sagen?`; },
  (r) => { const n = nOf(r); return `Bei ${n} Spielen wurden ${xOf(r, n, 0.15, 0.45)} gewonnen. Was lässt sich über die Gewinnwahrscheinlichkeit sagen?`; },
  (r) => { const n = nOf(r); return `${n} Personen wurden nach ihrer Wahlabsicht gefragt, ${xOf(r, n, 0.12, 0.4)} nannten die Partei A. Was lässt sich über den Stimmanteil aller Wahlberechtigten sagen?`; },
];
const PROG2: Sit[] = [
  (r) => `Ein Lieferant garantiert ${pick(r, [2, 3, 4, 5])} % Ausschuss. Welche Ausschussanteile sind in einer Stichprobe von ${nOf(r)} Schrauben zu erwarten?`,
  (r) => `Eine Batterie-Sorte hat erfahrungsgemäß einen Defektanteil von ${pick(r, [1, 2, 3, 4])} %. Welche Defektanteile sind in einer Kiste mit ${nOf(r)} Batterien zu erwarten?`,
  (r) => `Von einer Eiersorte sind bekanntlich ${pick(r, [4, 6, 8])} % beschädigt. Welche Anteile beschädigter Eier sind in ${nOf(r)} geprüften Eiern zu erwarten?`,
  (r) => `Die Reklamationsquote eines Reifenmodells beträgt bekanntlich ${pick(r, [2, 3, 5])} %. Welche Reklamationsanteile sind bei ${nOf(r)} verkauften Reifen zu erwarten?`,
  (r) => `Ein Prüfgerät erkennt Fehler bekanntlich mit ${pick(r, [90, 95, 98])} % Sicherheit. Welche Anteile erkannter Fehler sind bei ${nOf(r)} fehlerhaften Teilen zu erwarten?`,
];
const CONF2: Sit[] = [
  (r) => { const n = nOf(r); return `In einer Stichprobe von ${n} Schrauben sind ${xOf(r, n, 0.02, 0.08)} fehlerhaft. Wie hoch ist der Ausschussanteil der Lieferung vermutlich?`; },
  (r) => { const n = nOf(r); return `Von ${n} geprüften Batterien sind ${xOf(r, n, 0.01, 0.06)} defekt. Wie hoch ist der Defektanteil der Charge vermutlich?`; },
  (r) => { const n = nOf(r); return `Unter ${n} geprüften Eiern sind ${xOf(r, n, 0.03, 0.1)} beschädigt. Wie hoch ist der Anteil beschädigter Eier in der ganzen Lieferung vermutlich?`; },
  (r) => { const n = nOf(r); return `Bei ${n} verkauften Reifen gab es ${xOf(r, n, 0.01, 0.06)} Reklamationen. Wie hoch ist die Reklamationsquote des Modells vermutlich?`; },
  (r) => { const n = nOf(r); return `Ein Prüfgerät erkannte bei ${n} fehlerhaften Teilen ${xOf(r, n, 0.85, 0.97)} Fehler. Wie hoch ist seine Erkennungsquote vermutlich?`; },
];
const KI = ["Prognoseintervall", "Konfidenzintervall"];
const MSG_P = "Hier ist p bekannt: Man sagt voraus, welche Anteile h in der Stichprobe zu erwarten sind.";
const MSG_C = "Hier ist h bekannt: Man schließt von der Stichprobe auf die unbekannte Wahrscheinlichkeit p.";
function ideeTable(rng: Rng, prog: Sit[], conf: Sit[]): { tab: Content[]; rows: { t: string; prog: boolean }[] } {
  const nProg = pick(rng, [1, 2, 3]);
  const rows = shuffle(rng, [...sample(rng, prog, nProg).map((f) => ({ t: f(rng), prog: true })), ...sample(rng, conf, 4 - nProg).map((f) => ({ t: f(rng), prog: false }))]);
  const opts = shuffle(rng, KI);
  const idx = (p: boolean): number => opts.indexOf(p ? KI[0] : KI[1]);
  const tab = listSel("Welches Intervall?", opts, rows.map((r) => ({ label: r.t, ans: idx(r.prog), msgs: { [idx(!r.prog)]: r.prog ? MSG_P : MSG_C } })));
  return { tab, rows };
}
const ideeWorked = (rows: { t: string; prog: boolean }[]) => [
  wl("p oder h?", "Ist p bekannt, sagt man h voraus (Prognoseintervall). Ist h bekannt, schließt man auf p (Konfidenzintervall).", undefined, rows.map((r, i) => `Situation ${i + 1}: ${r.prog ? "p bekannt → Prognoseintervall" : "h bekannt → Konfidenzintervall"}`)),
  wl("Schreibweise", "Das Prognoseintervall hat p als Mittelpunkt, das Konfidenzintervall wird aus h berechnet.", "I_{\\beta}=\\bigl[p-r{;}\\,p+r\\bigr]\\qquad \\bigl[p_{1}{;}\\,p_{2}\\bigr]"),
];
function ideeS1(rng: Rng): Draft {
  const { tab, rows } = ideeTable(rng, PROG1, CONF1);
  const s1 = { ...step("Entscheide für jede Situation, welches Intervall gesucht ist.", tab, `Nimm Situation 1 mit ${firstNum(rows[0].t)}: Sind das Ergebnisse einer Stichprobe oder eine vorher bekannte Quote?`, "Bekanntes p → Prognoseintervall, bekanntes h → Konfidenzintervall.", ideeWorked(rows)), hintRetry: `In Situation 1 ${rows[0].prog ? "ist p vorher bekannt" : "ist nur h aus der Stichprobe bekannt"}. Prüfe die nächste Situation genauso.` };
  return { steps: [s1], context: `idee 1 ${rows.map((r) => (r.prog ? "P" : "K")).join("")}` };
}
const PT: ((a: number) => string)[] = [(a) => `Der Anteil beträgt etwa ${a} %.`, (a) => `Der Anteil liegt bei ${a} %.`, (a) => `Man schätzt den Anteil auf ${a} %.`, (a) => `Vermutlich sind es ${a} %.`, (a) => `Der Anteil in der Gesamtheit beträgt vermutlich etwa ${a} %.`, (a) => `Aufgrund der Stichprobe schätzt man den Anteil auf ${a} %.`];
const IV: ((a: number, b: number) => string)[] = [(a, b) => `Der Anteil liegt zwischen ${a} % und ${b} %.`, (a, b) => `Der Anteil liegt vermutlich im Bereich von ${a} % bis ${b} %.`, (a, b) => `Man schätzt den Anteil auf ${a} % bis ${b} %.`, (a, b) => `Zwischen ${a} % und ${b} % liegt der Anteil vermutlich.`, (a, b) => `Plausibel sind ${a} % bis ${b} %.`, (a, b) => `Der Anteil liegt wohl in [${a} %; ${b} %].`];
function ideeS2(rng: Rng): Draft {
  const { tab, rows } = ideeTable(rng, PROG2, CONF2);
  const pct1 = rows[0].t.match(/(\d+)\s*%/)?.[1];
  const s1 = { ...step("Entscheide für jede Situation, welches Intervall gesucht ist.", tab, `Nimm Situation 1${pct1 ? ` mit der Quote von ${pct1} %` : ""}: Steht die Quote vorher fest oder wird sie aus der Stichprobe geschätzt?`, "Bekannte Quote → Prognoseintervall, geschätzte Quote → Konfidenzintervall.", ideeWorked(rows)), hintRetry: `In Situation 1 ${rows[0].prog ? "steht die Quote schon vorher fest" : "stammt die Quote aus der Stichprobe"}. Prüfe die nächste Situation genauso.` };
  const askInterval = rng() < 0.5;
  const a = pick(rng, [3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]), w = pick(rng, [2, 3, 4, 6]);
  const ptS = PT.map((f) => f(a + w)), ivS = IV.map((f) => f(a, a + 2 * w));
  const mP = "Hier wird nur ein einzelner Wert angegeben: Das ist eine Punktschätzung.";
  const mI = "Hier wird ein Bereich angegeben: Das ist eine Intervallschätzung.";
  const ok = askInterval ? ivS : ptS, bad = askInterval ? ptS : ivS;
  const q = askInterval ? "Welche Aussage ist eine Intervallschätzung?" : "Welche Aussage ist eine Punktschätzung?";
  const c = choiceBalPick(rng, ok.map((t): MOpt => ({ text: t, ok: true })), bad.map((t): MOpt => ({ text: t, ok: false, msg: askInterval ? mP : mI })), 3);
  const s2 = step(q, [c.content], `Nennt eine Aussage einen einzelnen Wert oder einen Bereich von ${a} % bis ${a + 2 * w} %?`, c.ok.text,
    [wl("Unterscheiden", askInterval ? "Eine Intervallschätzung nennt einen Bereich, in dem der gesuchte Anteil vermutlich liegt." : "Eine Punktschätzung nennt genau einen Wert für den gesuchten Anteil.")]);
  return { steps: [s1, s2], context: `idee 2 ${rows.map((r) => (r.prog ? "P" : "K")).join("")} ${askInterval}` };
}
interface FZ { t: string; fest: boolean; msg: string }
const FZ_POOL: FZ[] = [
  { t: "Die Wahrscheinlichkeit p", fest: true, msg: "p ist unbekannt, aber eine feste Zahl; sie ändert sich nicht von Stichprobe zu Stichprobe." },
  { t: "Die relative Häufigkeit h in der Stichprobe", fest: false, msg: "h hängt von der gezogenen Stichprobe ab." },
  { t: "Die Grenzen des Prognoseintervalls", fest: true, msg: "Sie werden aus p und n berechnet und stehen vor der Stichprobe fest." },
  { t: "Die Grenzen des Konfidenzintervalls", fest: false, msg: "Sie werden aus h berechnet, und h hängt von der Stichprobe ab." },
  { t: "Die Trefferzahl in der Stichprobe", fest: false, msg: "Die Trefferzahl ist das Ergebnis des Zufalls." },
  { t: "Der Stichprobenumfang n", fest: true, msg: "n wird vor der Erhebung festgelegt." },
  { t: "Die Länge des Prognoseintervalls", fest: true, msg: "Sie hängt nur von p, n und β ab, nicht von der Stichprobe." },
  { t: "Die Länge des Konfidenzintervalls", fest: false, msg: "Sie hängt von h ab und ändert sich mit der Stichprobe." },
];
const AUSS: { t: string; cat: 0 | 1 | 2 }[] = [
  { t: "Der Mittelpunkt ist die Wahrscheinlichkeit p.", cat: 0 },
  { t: "Man kennt p und sagt vorher, wo h liegen wird.", cat: 0 },
  { t: "Die Grenzen stehen schon fest, bevor die Stichprobe gezogen wird.", cat: 0 },
  { t: "Man kennt h und sucht passende Werte für p.", cat: 1 },
  { t: "Die Grenzen hängen von der gezogenen Stichprobe ab.", cat: 1 },
  { t: "Man gibt einen Bereich für die unbekannte Wahrscheinlichkeit an.", cat: 1 },
  { t: "Mit wachsendem n wird das Intervall schmaler.", cat: 2 },
  { t: "Das Niveau β wird vor der Rechnung gewählt.", cat: 2 },
  { t: "Ein größeres β führt zu einem breiteren Intervall.", cat: 2 },
];
function ideeS3(rng: Rng): Draft {
  const beta = pick(rng, [90, 95, 99]);
  const sel = retry(() => { const l = sample(rng, FZ_POOL, 4); return l.some((x) => x.fest) && l.some((x) => !x.fest) ? l : null; });
  const fz = ["fest", "zufällig"], fo = shuffle(rng, fz);
  const s1 = { ...step("Entscheide für jede Größe: Ist sie fest oder zufällig?", listSel("Ist …", fo, sel.map((x) => ({ label: x.t, ans: fo.indexOf(x.fest ? "fest" : "zufällig"), msgs: { [fo.indexOf(x.fest ? "zufällig" : "fest")]: x.msg } }))),
    `Nimm zuerst „${sel[0].t}“: Ändert sich dieser Wert bei jeder neuen Stichprobe?`, sel.map((x) => `${x.t}: ${x.fest ? "fest" : "zufällig"}`).join("; "),
    [wl("Fest oder zufällig", "Fest ist, was nicht von der gezogenen Stichprobe abhängt. Zufällig ist, was sich mit jeder neuen Stichprobe ändert.", undefined, sel.map((x) => `${x.t}: ${x.fest ? "fest" : "zufällig"}`))]), hintRetry: `„${sel[0].t}“ ist bei jeder neuen Stichprobe ${sel[0].fest ? "gleich" : "anders"}. Prüfe die nächste Zeile mit derselben Frage.` };
  const bT0 = bT(beta);
  const cs: Concept = {
    q: `Ein Konfidenzintervall hat das Niveau ${bT0}. Welche Aussage ist richtig?`,
    ok: [`Bei vielen Stichproben überdecken etwa ${bT0} der berechneten Intervalle die feste Wahrscheinlichkeit p.`, `Das Verfahren liefert in etwa ${bT0} der Fälle ein Intervall, das p enthält.`, `Eine neue Stichprobe liefert ein anderes Intervall; p bleibt dabei dieselbe feste Zahl.`],
    bad: [
      { t: `p ist zufällig und liegt mit ${bT0} im Intervall.`, msg: "p ist eine feste Zahl. Zufällig sind die Intervallgrenzen, denn sie hängen von der Stichprobe ab." },
      { t: `${bT0} aller Stichprobenwerte liegen im Intervall.`, msg: "Das Intervall sagt etwas über die Wahrscheinlichkeit p aus, nicht über einzelne Werte der Stichprobe." },
      { t: "Das Intervall ist bei jeder Stichprobe gleich, nur p schwankt.", msg: "Es ist umgekehrt: p bleibt fest, das Intervall ändert sich mit der Stichprobe." },
      { t: `Die Wahrscheinlichkeit ist zu ${bT0} sicher gleich der relativen Häufigkeit h.`, msg: "h ist nur ein Schätzwert für p und stimmt meist nicht genau mit p überein." },
    ],
    hint: `Beim Niveau ${bT0}: Prüfe bei jeder Aussage, ob sie von p oder von der Stichprobe spricht.`,
    why: "p ist fest, die Grenzen des Konfidenzintervalls sind zufällig. Das Niveau beschreibt, wie oft das Verfahren ein Intervall liefert, das p überdeckt.",
  };
  const s2 = conceptStep(rng, cs);
  const rowsA = sample(rng, AUSS, 3);
  const cats = ["Prognoseintervall", "Konfidenzintervall", "beide"];
  const co = shuffle(rng, cats);
  const rowsB = retry(() => { const l = sample(rng, AUSS, 3); return new Set(l.map((x) => x.cat)).size >= 2 ? l : null; });
  void rowsA;
  const msgC: Record<number, string> = { 0: "Beim Prognoseintervall ist p bekannt, seine Grenzen stehen vor der Stichprobe fest.", 1: "Beim Konfidenzintervall wird aus der Stichprobe auf p geschlossen; die Grenzen sind zufällig.", 2: "Diese Eigenschaft haben beide Intervalle." };
  const s3 = { ...step("Ordne jeder Aussage das passende Intervall zu.", listSel("Gilt für …", co, rowsB.map((x) => ({ label: x.t, ans: co.indexOf(cats[x.cat]), msgs: Object.fromEntries([0, 1, 2].filter((k) => k !== x.cat).map((k) => [co.indexOf(cats[k]), msgC[x.cat]])) }))),
    `Nimm die Aussage „${rowsB[0].t}“: Gilt sie für beide Intervalle oder nur für eines?`, rowsB.map((x) => `${x.t} → ${cats[x.cat]}`).join("; "),
    [wl("Vergleich", "Prognoseintervall: p bekannt, Grenzen feste Zahlen. Konfidenzintervall: h bekannt, Grenzen zufällig.", "I_{\\beta}=\\bigl[p-r{;}\\,p+r\\bigr]\\quad\\text{und}\\quad \\bigl[p_{1}{;}\\,p_{2}\\bigr]", rowsB.map((x) => `${x.t} → ${cats[x.cat]}`))]), hintRetry: `„${rowsB[0].t}“ stimmt für ${rowsB[0].cat === 2 ? "beide Intervalle" : `das ${cats[rowsB[0].cat]}`}. Prüfe die nächste Aussage genauso.` };
  return { steps: [s1, s2, s3], context: `idee 3 ${beta} ${sel.map((x) => x.t.length).join("")}` };
}
export const ideeBlock: BlockDef = blk("konfint-idee", (level, rng) => (level === 1 ? ideeS1(rng) : level === 2 ? ideeS2(rng) : ideeS3(rng)));

// ===========================================================================
// konfint-vertraeglichkeit-pruefen

const NICE_P = [0.1, 0.2, 0.5, 0.8, 0.9];
const sigmaRel = (p: number, n: number): number => Math.sqrt((p * (1 - p)) / n);
function neighbourText(sorted: number[], flags: boolean[], side: "lo" | "hi"): { a: number; b: number } | null {
  for (let i = 0; i + 1 < sorted.length; i++) {
    if (side === "lo" && !flags[i] && flags[i + 1]) return { a: sorted[i], b: sorted[i + 1] };
    if (side === "hi" && flags[i] && !flags[i + 1]) return { a: sorted[i], b: sorted[i + 1] };
  }
  return null;
}
const hText = (c: (typeof KCTX)[number], n: number, h: number): string => kSample(c, n, Math.round(h * n));
function vpS1(rng: Rng): Draft {
  const c = pick(rng, KCTX.filter((k) => k.h[1] - k.h[0] >= 0.4));
  const g = retry(() => {
    const n = pick(rng, [100, 400, 1600]);
    const h = ctxH(rng, c);
    const ps = sample(rng, NICE_P, 4);
    const flags = ps.map((p) => Math.abs(h - p) <= 2 * sigmaRel(p, n) + 1e-12);
    if (ps.some((p) => Math.abs(Math.abs(h - p) - 2 * sigmaRel(p, n)) < 0.003)) return null;
    const k = flags.filter(Boolean).length;
    if (k < 1 || k > 2) return null;
    if (Math.round(h * n) !== h * n && Math.abs(Math.round(h * n) - h * n) > 1e-9) return null;
    return { n, h, ps, flags };
  });
  const { n, h, ps, flags } = g;
  const rows = shuffle(rng, ps.map((p, i) => ({ p, ok: flags[i] })));
  const p1 = rows[0].p;
  const sg = sigmaRel(p1, n), r = 2 * sg;
  const intro = text(`${kSample(c, n, Math.round(h * n))} Daraus ergibt sich die relative Häufigkeit h = ${pT(h)}. Für mehrere Werte p wird geprüft, ob h im Prognoseintervall zum Niveau 95,4 % (z = 2) liegt.`);
  const s1 = { ...step(`Berechne σ_h = √(p(1 − p) : n) für p = ${pT(p1)} und n = ${n}.`, [text("σ_h = ", nf(cl(sg, 6), { mistakes: [mis(cl(p1 * (1 - p1) / n, 6), "Das ist die Varianz. Die Wurzel fehlt noch.", "σ_h ist die Wurzel aus p(1 − p) : n.", "Ziehe die Wurzel.")] }))],
    `Unter der Wurzel stehen p = ${pT(p1)} und n = ${n}. Welche Faktoren lassen sich als Quadrat schreiben?`, pT(sg),
    [wl("Einsetzen", `Für p = ${pT(p1)} und n = ${n}:`, `\\sigma_{h}=\\sqrt{\\frac{${pX(p1)}\\cdot ${pX(cl(1 - p1, 6))}}{${n}}}=${pX(cl(sg, 6))}`)]), hintRetry: `Multipliziere zuerst p · (1 − p): ${pT(p1)} · ${pT(cl(1 - p1, 6))} = ${pT(cl(p1 * (1 - p1), 6))}. Teile das Ergebnis durch n = ${n}.` };
  const lo = cl(p1 - r, 6), hi = cl(p1 + r, 6);
  const s2 = { ...step(`Gib das Prognoseintervall zu p = ${pT(p1)} an (z = 2).`, [text("von ", nf(lo, { mistakes: [mis(cl(p1 - sg, 6), "Der Radius ist z · σ_h mit z = 2, nicht nur σ_h.", "Für 95,4 % gilt z = 2.", "Multipliziere σ_h mit 2.")] }), " bis ", nf(hi, { mistakes: [mis(cl(p1 + sg, 6), "Der Radius ist z · σ_h mit z = 2, nicht nur σ_h.", "Für 95,4 % gilt z = 2.", "Multipliziere σ_h mit 2.")] }))],
    `Mit p = ${pT(p1)} und n = ${n}: Welchen Abstand haben die beiden Grenzen von ${pT(p1)}, wenn z = 2 ist?`, `${pT(lo)} bis ${pT(hi)}`,
    [wl("Intervall", "Mit z = 2 ist der Radius r = 2 · σ_h.", `\\begin{aligned}r&=2\\cdot ${pX(cl(sg, 6))}=${pX(cl(r, 6))}\\\\ I&=\\bigl[${pX(p1)}-${pX(cl(r, 6))}{;}\\,${pX(p1)}+${pX(cl(r, 6))}\\bigr]=\\bigl[${pX(lo)}{;}\\,${pX(hi)}\\bigr]\\end{aligned}`)]), hintRetry: `2 · σ_h = 2 · ${pT(cl(sg, 6))} = ${pT(cl(r, 6))}. Ziehe diesen Radius von p = ${pT(p1)} ab und addiere ihn.` };
  const s3 = { ...step(`Prüfe für jedes p: Ist h = ${pT(h)} im Prognoseintervall zu diesem p?`, [selTable(["Wahrscheinlichkeit p", "h liegt im Intervall"], ["ja", "nein"], rows.map((x) => ({ label: `p = ${pT(x.p)}`, ans: x.ok ? 0 : 1, msgs: { [x.ok ? 1 : 0]: "Vergleiche den Abstand |h − p| mit dem Radius r = 2 · σ_h des Prognoseintervalls." } })))],
    `Wie groß ist der Abstand zwischen h = ${pT(h)} und dem ersten p? Ist er höchstens der Radius?`, rows.map((x) => `p = ${pT(x.p)}: ${x.ok ? "ja" : "nein"}`).join("; "),
    [wl("Abstand und Radius", "h liegt im Intervall zu p, wenn der Abstand höchstens der Radius ist.", "|h-p|\\le 2\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}", rows.map((x) => `p = ${pT(x.p)}: Abstand ${pT(cl(Math.abs(h - x.p), 6))}, Radius ${pT(cl(2 * sigmaRel(x.p, n), 6))} → ${x.ok ? "ja" : "nein"}`))]), hintRetry: `Für das erste p = ${pT(rows[0].p)}: |h − p| = ${pT(cl(Math.abs(h - rows[0].p), 6))} und der Radius 2 · σ_h = ${pT(cl(2 * sigmaRel(rows[0].p, n), 6))}. Vergleiche beide Zahlen.` };
  const sorted = [...rows].sort((a, b) => a.p - b.p);
  const sp = sorted.map((x) => x.p), sf = sorted.map((x) => x.ok);
  const sides: ("lo" | "hi")[] = (["lo", "hi"] as const).filter((sd) => neighbourText(sp, sf, sd));
  const side = pick(rng, sides.length ? sides : (["lo"] as ("lo" | "hi")[]));
  const nb = neighbourText(sp, sf, side)!;
  const opts: MOpt[] = [];
  const bounds = [-Infinity, ...sp, Infinity];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i], b = bounds[i + 1];
    const t = a === -Infinity ? `unterhalb von ${pT(b)}` : b === Infinity ? `oberhalb von ${pT(a)}` : `zwischen ${pT(a)} und ${pT(b)}`;
    opts.push({ text: t, ok: a === nb.a && b === nb.b, msg: "Die Grenze liegt dort, wo die Antwort von „ja“ nach „nein“ wechselt." });
  }
  const s4 = step(`Das Konfidenzintervall besteht aus allen verträglichen p. Wo liegt seine ${side === "lo" ? "untere" : "obere"} Grenze?`, [choiceBal(rng, opts.filter((o) => o.ok), opts.filter((o) => !o.ok), 3)],
    `Bei h = ${pT(h)}: Zwischen welchen beiden p-Werten der Tabelle wechselt die Antwort?`, `zwischen ${pT(nb.a)} und ${pT(nb.b)}`,
    [wl("Grenze eingrenzen", `Ordnet man die Werte p der Größe nach, wechselt die Antwort bei der ${side === "lo" ? "unteren" : "oberen"} Grenze.`, undefined, sorted.map((x) => `p = ${pT(x.p)}: ${x.ok ? "ja" : "nein"}`))]);
  void hText;
  return { intro: [intro], steps: [s1, s2, s3, s4], context: `vertr 1 ${c.id} ${n} ${h}` };
}
function vpRows(rng: Rng, n: number, h: number, z: number): { p: number; ok: boolean }[] | null {
  const k0 = pick(rng, [3, 4, 5]);
  const all = Array.from({ length: 8 }, (_, i) => ({ p: grid(h + 0.02 * (i - k0), 2) })).filter((x) => x.p > 0.03 && x.p < 0.97);
  if (all.length < 8) return null;
  const w = confWilson(h, n, z);
  if (all.some((x) => Math.abs(x.p - w.lo) < 0.005 || Math.abs(x.p - w.hi) < 0.005)) return null;
  const withOk = all.map((x) => ({ p: x.p, ok: x.p >= w.lo && x.p <= w.hi }));
  const drop = sample(rng, withOk, 2);
  const shown = withOk.filter((x) => !drop.includes(x));
  return shown;
}
function vpS2(rng: Rng): Draft {
  const c = pick(rng, KCTX);
  const g = retry(() => {
    const n = pick(rng, [100, 200, 300, 400, 500, 600, 800, 1000]);
    const h = ctxH(rng, c);
    const z = 2;
    const shown = vpRows(rng, n, h, z);
    if (!shown) return null;
    const sorted = [...shown].sort((a, b) => a.p - b.p);
    const sp = sorted.map((x) => x.p), sf = sorted.map((x) => x.ok);
    const k = sf.filter(Boolean).length;
    if (k < 1 || k > 4) return null;
    const sides = (["lo", "hi"] as const).filter((sd) => neighbourText(sp, sf, sd));
    if (!sides.length) return null;
    // Prognoseintervall der Beispielzeile mit rundungssicheren Grenzen
    const probe = pick(rng, shown);
    const pr = progRel(probe.p, n, z);
    if (!edgeAll([pr.lo, pr.hi], 3)) return null;
    return { n, h, z, shown, sorted, sp, sf, sides, probe, pr };
  });
  const { n, h, z, shown, sorted, sp, sf, sides, probe, pr } = g;
  const side = pick(rng, sides);
  const nb = neighbourText(sp, sf, side)!;
  const rows = shuffle(rng, shown);
  const w = confWilson(h, n, z);
  const intro = text(`${kSample(c, n, Math.round(h * n))} Das Niveau beträgt 95,4 % (z = 2). Es werden mehrere Werte für den ${c.rate} geprüft.`);
  const lo3 = r3(pr.lo), hi3 = r3(pr.hi);
  const s1 = { ...step(`Bestimme das Prognoseintervall zu p = ${pT(probe.p)} (n = ${n}, z = 2). Runde auf Tausendstel.`, [text("von ", nf(pr.lo, { round: 3, mistakes: [mis(r3(h - pr.r), "Das Prognoseintervall hat p als Mittelpunkt, nicht h.", "Man kennt p und sagt voraus, wo h liegt.", "Setze p als Mittelpunkt ein.")] }), " bis ", nf(pr.hi, { round: 3, mistakes: [mis(r3(h + pr.r), "Das Prognoseintervall hat p als Mittelpunkt, nicht h.", "Man kennt p und sagt voraus, wo h liegt.", "Setze p als Mittelpunkt ein.")] }))],
    `Für p = ${pT(probe.p)} und n = ${n}: Wie groß ist der Radius bei z = 2?`, `${dT(lo3, 3)} bis ${dT(hi3, 3)}`,
    [wl("Intervall", `Mit p = ${pT(probe.p)}, n = ${n} und z = 2:`, `\\begin{aligned}r&=2\\cdot\\sqrt{\\frac{${pX(probe.p)}\\cdot ${pX(cl(1 - probe.p, 6))}}{${n}}}\\approx ${dTx(pr.r, 4)}\\\\ I&=\\bigl[${pX(probe.p)}-r{;}\\,${pX(probe.p)}+r\\bigr]\\approx ${ivTex(pr.lo, pr.hi)}\\end{aligned}`)]), hintRetry: `Berechne zuerst σ_h = √(${pT(probe.p)} · ${pT(cl(1 - probe.p, 6))} : ${n}) ≈ ${pT(cl(Math.sqrt(probe.p * (1 - probe.p) / n), 4))}. Multipliziere das mit z = 2.` };
  const s2 = { ...step(`Prüfe für jede Zeile: Ist h = ${pT(h)} mit diesem p verträglich?`, [selTable(["Wahrscheinlichkeit p", "h verträglich"], ["ja", "nein"], rows.map((x) => ({ label: `p = ${pT(x.p)}`, ans: x.ok ? 0 : 1, msgs: { [x.ok ? 1 : 0]: "Bestimme das Prognoseintervall zu diesem p und prüfe, ob h darin liegt." } })))],
    `Vergleiche bei jedem p den Abstand zu h = ${pT(h)} mit dem Radius. Bei welchem p ist der Abstand kleiner?`, rows.map((x) => `p = ${pT(x.p)}: ${x.ok ? "ja" : "nein"}`).join("; "),
    [wl("Prüfen", "h ist verträglich mit p, wenn |h − p| höchstens der Radius des Prognoseintervalls zu p ist.", "|h-p|\\le 2\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}", sorted.map((x) => `p = ${pT(x.p)}: Abstand ${dT(Math.abs(h - x.p), 3)}, Radius ${dT(2 * sigmaRel(x.p, n), 3)} → ${x.ok ? "ja" : "nein"}`))]), hintRetry: `Für das erste p = ${pT(rows[0].p)}: |h − p| = ${dT(Math.abs(h - rows[0].p), 3)} und der Radius 2 · σ_h = ${dT(2 * sigmaRel(rows[0].p, n), 3)}. Vergleiche beide Zahlen.` };
  const a = nb.a, b = nb.b;
  const grp = "nb";
  const swap = (v: number, o: number): Mistake[] => [mis(v, "Nenne den kleineren Wert zuerst: Die Werte stehen in der Tabelle von klein nach groß.", "Die Grenze liegt zwischen zwei benachbarten Werten der Tabelle.", "Ordne die Werte p der Größe nach.")].filter(() => v !== o);
  void swap;
  const s3 = step(`Das Konfidenzintervall besteht aus allen verträglichen p. Zwischen welchen beiden Tabellenwerten liegt seine ${side === "lo" ? "untere" : "obere"} Grenze?`,
    [text("zwischen ", nf(a, { accept: `x = ${cl(a)} or x = ${cl(b)}`, distinct: grp }), " und ", nf(b, { accept: `x = ${cl(a)} or x = ${cl(b)}`, distinct: grp }))],
    `Bei h = ${pT(h)}: Zwischen welchen beiden p-Werten der Tabelle wechselt die Antwort?`, `zwischen ${pT(a)} und ${pT(b)}`,
    [wl("Grenze eingrenzen", `Die ${side === "lo" ? "untere" : "obere"} Grenze liegt dort, wo die Antwort wechselt. Das genaue Konfidenzintervall (Gleichungslöser des Geräts):`, `\\bigl[p_{1}{;}\\,p_{2}\\bigr]\\approx ${ivTex(w.lo, w.hi)}`, sorted.map((x) => `p = ${pT(x.p)}: ${x.ok ? "ja" : "nein"}`))]);
  return { intro: [intro], steps: [s1, s2, s3], context: `vertr 2 ${c.id} ${n} ${h} ${side}` };
}
function vpS3(rng: Rng): Draft {
  const c = pick(rng, KCTX);
  const target = pick(rng, [0, 1, 2, 3]); // 0: ab 68,3 verträglich, 1: ab 95, 2: ab 99, 3: bei keinem
  const betas = [{ b: 68.3, z: 1 }, { b: 95, z: 1.96 }, { b: 99, z: 2.58 }];
  const g = retry(() => {
    const n = pick(rng, [500, 800, 1000, 1200, 2000]);
    const h = ctxH(rng, c);
    const sgn = rng() < 0.5 ? -1 : 1;
    const p = grid(h + sgn * (0.01 + Math.floor(rng() * 6) / 100), 2);
    if (p < 0.03 || p > 0.97) return null;
    const s = sigmaRel(p, n);
    const d = Math.abs(h - p);
    const rs = betas.map((x) => x.z * s);
    const flags = rs.map((r) => d <= r);
    if (rs.some((r) => Math.abs(d - r) < 0.12 * r)) return null;
    const first = flags.indexOf(true);
    const t = first < 0 ? 3 : first;
    if (t !== target) return null;
    if (!edge(rs[0], 4)) return null;
    return { n, h, p, s, d, rs, flags };
  });
  const { n, h, p, s, d, rs, flags } = g;
  const intro = text(`${kSample(c, n, Math.round(h * n))} Jemand behauptet, der ${c.rate} betrage p = ${pT(p)}.`);
  const s1 = { ...step("Berechne den Radius des Prognoseintervalls zu p für das Niveau 68,3 % (z = 1). Runde auf Zehntausendstel.", [text("r = ", nf(rs[0], { round: 4, mistakes: [mis(roundDecN(d, 4), "Das ist der Abstand zwischen h und p. Gesucht ist der Radius z · √(p(1 − p) : n).", "Der Radius hängt von p, n und z ab, nicht von h.", "Berechne z · √(p(1 − p) : n)."), mis(roundDecN(s * s, 4), "Das ist die Varianz. Die Wurzel fehlt noch.", "σ_h = √(p(1 − p) : n).", "Ziehe die Wurzel.")] }))],
    `Für p = ${pT(p)} und n = ${n}: Welche Wurzel gehört zum Radius bei z = 1?`, dT(rs[0], 4),
    [wl("Radius", `Mit p = ${pT(p)}, n = ${intT0(n)} und z = 1:`, `r=1\\cdot\\sqrt{\\frac{${pX(p)}\\cdot ${pX(cl(1 - p, 6))}}{${intX0(n)}}}\\approx ${dTx(rs[0], 4)}`)]), hintRetry: `Setze in die Wurzel p = ${pT(p)} und n = ${n} ein: ${pT(p)} · ${pT(cl(1 - p, 6))} = ${pT(cl(p * (1 - p), 6))}. Teile durch n und ziehe dann die Wurzel.` };
  const lab = ["68,3 %", "95 %", "99 %"];
  const s2 = { ...step(`Ist h = ${pT(h)} verträglich mit p = ${pT(p)}? Prüfe für jedes Niveau.`, [selTable(["Niveau", "verträglich"], ["ja", "nein"], betas.map((x, i) => ({ label: `${lab[i]} (z = ${zT(x.z)})`, ans: flags[i] ? 0 : 1, msgs: { [flags[i] ? 1 : 0]: "Vergleiche den Abstand |h − p| mit dem Radius des Prognoseintervalls zu diesem Niveau." } })))],
    `Der Abstand ist |${pT(h)} − ${pT(p)}|. Bei welchem z wird der Radius größer als dieser Abstand?`, betas.map((_x, i) => `${lab[i]}: ${flags[i] ? "ja" : "nein"}`).join("; "),
    [wl("Abstand und Radien", `Der Abstand ist |h − p| = ${dT(d, 4)}.`, "|h-p|\\le z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}", betas.map((_x, i) => `${lab[i]}: Radius ${dT(rs[i], 4)} → ${flags[i] ? "ja" : "nein"}`))]), hintRetry: `Der Abstand ist |${pT(h)} − ${pT(p)}| = ${dT(d, 4)}. Beim Niveau 68,3 % ist der Radius ${dT(rs[0], 4)}.` };
  const first = flags.indexOf(true);
  const optsT = [...lab, "bei keinem der drei Niveaus"];
  const right = first < 0 ? 3 : first;
  const s3 = step("Bei welchem dieser Niveaus ist p mit der Stichprobe erstmals verträglich?", [choiceOpts(rng, optsT.map((t, i): MOpt => ({ text: t, ok: i === right, msg: i === 3 ? "Bei mindestens einem Niveau steht in deiner Tabelle „ja“." : right === 3 || i < right ? "Bei diesem Niveau steht in deiner Tabelle noch „nein“." : "Schon bei einem kleineren Niveau steht in deiner Tabelle „ja“." })))],
    `Bei h = ${pT(h)} und p = ${pT(p)}: Wächst der Radius mit dem Niveau?`, optsT[right],
    [wl("Niveau", "Mit größerem Niveau wächst z und damit der Radius: Ein p wird bei höherem Niveau eher verträglich.", undefined, betas.map((_x, i) => `${lab[i]}: ${flags[i] ? "verträglich" : "nicht verträglich"}`))]);
  return { intro: [intro], steps: [s1, s2, s3], context: `vertr 3 ${c.id} ${n} ${h} ${p}` };
}
const roundDecN = (v: number, d: number): number => cl(v, d);
const intT0 = (v: number): string => String(v);
const intX0 = (v: number): string => String(v);
export const vertraeglichkeitBlock: BlockDef = blk("konfint-vertraeglichkeit-pruefen", (level, rng) => (level === 1 ? vpS1(rng) : level === 2 ? vpS2(rng) : vpS3(rng)));

// ===========================================================================
// konfint-grafisch

type CoordC = Extract<Content, { t: "coord" }>;
const GZ = [1, 1.64, 1.96, 2, 2.58, 3];
const betaOf = (z: number): number => betaOfTable(z);
function curveOk(lo: number, hi: number, minLen: number): boolean { return lo >= 0.06 && hi <= 0.94 && hi - lo >= minLen; }
const pickNZ = (rng: Rng): { n: number; z: number } => ({ n: pick(rng, [20, 25, 30, 40, 50, 60]), z: pick(rng, GZ) });
function grS1(rng: Rng): Draft {
  const g = retry(() => {
    const { n, z } = pickNZ(rng);
    const p = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75]);
    const pr = progRel(p, n, z);
    return curveOk(pr.lo, pr.hi, 0.14) ? { n, z, p, pr } : null;
  });
  const { n, z, p, pr } = g;
  const lo = cl(pr.lo, 2), hi = cl(pr.hi, 2);
  const pic: CoordC = ellipseCoord(n, z, { p });
  const intro = text(`Das Diagramm zeigt für n = ${n} und das Niveau ${bT(betaOf(z))} die beiden Randkurven h = p ± z · √(p(1 − p) : n) und die Diagonale h = p (gestrichelt). Die senkrechte Gerade liegt bei p = ${pT(p)}.`);
  const mk = (): Mistake[] => [mis(p, "Das ist p. Gesucht sind die h-Werte der Schnittpunkte (y-Achse).", "Die Gerade bei p schneidet die Kurven bei den Grenzen des Prognoseintervalls.", "Lies die Höhe der Schnittpunkte ab.")];
  const s1 = step("Lies das Prognoseintervall zu p ab: von … bis …", [text("von ", nf(lo, { tolerance: 0.03, mistakes: mk() }), " bis ", nf(hi, { tolerance: 0.03, mistakes: mk() }))],
    `Die senkrechte Gerade liegt bei p = ${pT(p)}. Lies zuerst am unteren Schnittpunkt den h-Wert ab.`, `von ${dT(lo, 2)} bis ${dT(hi, 2)}`,
    [wl("Ablesen", "Die Schnittpunkte der senkrechten Geraden mit den Randkurven liegen bei den Grenzen des Prognoseintervalls; man liest ihre h-Werte ab.", `I_{\\beta}=\\bigl[p-r{;}\\,p+r\\bigr]\\approx ${ivTex(lo, hi, 2)}`)]);
  return { intro: [intro, pic], steps: [s1], context: `graf 1 ${n} ${z} ${p}` };
}
function grS2(rng: Rng): Draft {
  const g = retry(() => {
    const { n, z } = pickNZ(rng);
    const h = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75]);
    const w = confWilson(h, n, z);
    return curveOk(w.lo, w.hi, 0.14) ? { n, z, h, w } : null;
  });
  const { n, z, h, w } = g;
  const lo = cl(w.lo, 2), hi = cl(w.hi, 2);
  const pic = ellipseCoord(n, z, { h });
  const intro = text(`Das Diagramm zeigt für n = ${n} und das Niveau ${bT(betaOf(z))} die Randkurven h = p ± z · √(p(1 − p) : n) und die Diagonale h = p (gestrichelt). Die waagerechte Gerade liegt bei h = ${pT(h)}.`);
  const s1 = step("Lies das Konfidenzintervall zu h ab: von … bis …", [text("von ", nf(lo, { tolerance: 0.03, mistakes: [mis(hi, "Die untere Grenze steht links: Nenne zuerst den kleineren Wert.", "Das Konfidenzintervall wird von links nach rechts gelesen.", "Lies die p-Werte der Schnittpunkte von links nach rechts ab.")] }), " bis ", nf(hi, { tolerance: 0.03, mistakes: [mis(lo, "Die obere Grenze steht rechts: Nenne zuletzt den größeren Wert.", "Das Konfidenzintervall wird von links nach rechts gelesen.", "Lies die p-Werte der Schnittpunkte von links nach rechts ab.")] }))],
    `Die waagerechte Gerade liegt bei h = ${pT(h)}. Bei welchen p-Werten schneidet sie die Randkurven?`, `von ${dT(lo, 2)} bis ${dT(hi, 2)}`,
    [wl("Ablesen", "Die Schnittpunkte der waagerechten Geraden mit den Randkurven liegen bei den Grenzen des Konfidenzintervalls; man liest ihre p-Werte ab.", `\\bigl[p_{1}{;}\\,p_{2}\\bigr]\\approx ${ivTex(lo, hi, 2)}`)]);
  const qs: { q: string; ok: string[]; right: "obere" | "untere"; mk: string }[] = [
    { q: "Welche Kurve liefert die untere Grenze des Konfidenzintervalls?", ok: ["die obere Randkurve", "die obere der beiden Kurven"], right: "obere", mk: "Lege eine waagerechte Gerade ins Bild: Welche Kurve trifft sie links, bei kleinerem p?" },
    { q: "Welche Kurve liefert die obere Grenze des Konfidenzintervalls?", ok: ["die untere Randkurve", "die untere der beiden Kurven"], right: "untere", mk: "Lege eine waagerechte Gerade ins Bild: Welche Kurve trifft sie rechts, bei größerem p?" },
    { q: "Welche Kurve liefert die obere Grenze des Prognoseintervalls?", ok: ["die obere Randkurve", "die obere der beiden Kurven"], right: "obere", mk: "Lege eine senkrechte Gerade ins Bild: Welche Kurve liegt dort höher?" },
    { q: "Welche Kurve liefert die untere Grenze des Prognoseintervalls?", ok: ["die untere Randkurve", "die untere der beiden Kurven"], right: "untere", mk: "Lege eine senkrechte Gerade ins Bild: Welche Kurve liegt dort tiefer?" },
  ];
  const Q = pick(rng, qs);
  const other = Q.right === "obere" ? ["die untere Randkurve", "die untere der beiden Kurven"] : ["die obere Randkurve", "die obere der beiden Kurven"];
  const bads: MOpt[] = [...other.map((t): MOpt => ({ text: t, ok: false, msg: Q.mk })), { text: "die gestrichelte Diagonale h = p", ok: false, msg: "Die Diagonale zeigt h = p. Sie ist selbst keine Grenze, sondern liegt zwischen den Randkurven." }, { text: "keine der Kurven, die Grenzen liest man an der Diagonalen ab", ok: false, msg: "Die Grenzen liest man an den Schnittpunkten mit den Randkurven ab." }];
  const c2 = choiceBalPick(rng, Q.ok.map((t): MOpt => ({ text: t, ok: true })), bads, 3);
  const isKonf = Q.q.includes("Konfidenz");
  const s2 = step(Q.q, [c2.content], isKonf
    ? `Zeichne bei h = ${pT(h)} eine waagerechte Gerade. Welche Kurve trifft sie weiter links, welche weiter rechts?`
    : `Zeichne bei p = ${pT(h)} eine senkrechte Gerade. Welche Kurve liegt dort höher, welche tiefer?`, c2.ok.text,
    [wl("Kurven zuordnen", Q.q.includes("Konfidenz") ? "Beim Konfidenzintervall liest man waagerecht ab: Die obere Randkurve wird links getroffen, also bei der unteren Grenze." : "Beim Prognoseintervall liest man senkrecht ab: Die obere Randkurve liefert die obere Grenze.")]);
  const len = cl(hi - lo, 2);
  const s3 = step("Wie lang ist das Konfidenzintervall?", [text("Länge = ", nf(len, { tolerance: 0.04, mistakes: Math.abs(h - len) > 0.07 ? [mis(h, "Das ist h, nicht die Länge des Intervalls.", "Die Länge ist obere Grenze minus untere Grenze.", "Subtrahiere die beiden abgelesenen p-Werte.")] : [] }))],
    `Bei h = ${pT(h)}: Subtrahiere den kleineren abgelesenen p-Wert vom größeren.`, dT(len, 2),
    [wl("Länge", "Die Länge ist die Differenz der beiden Grenzen.", `L=${pX(hi)}-${pX(lo)}=${pX(len)}`)]);
  return { intro: [intro, pic], steps: [s1, s2, s3], context: `graf 2 ${n} ${z} ${h}` };
}
function grS3(rng: Rng): Draft {
  const g = retry(() => {
    const n = pick(rng, [40, 50, 60, 80]);
    const z = pick(rng, [2.58, 3]);
    const p = pick(rng, [0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65]);
    const pr = progRel(p, n, z);
    return curveOk(pr.lo, pr.hi, 0.2) ? { n, z, p, pr } : null;
  });
  const { n, z, p, pr } = g;
  const lo = cl(pr.lo, 2), hi = cl(pr.hi, 2);
  const pic = ellipseCoord(n, z, { p });
  const intro = text(`Das Diagramm zeigt für n = ${n} und das Niveau ${bT(betaOf(z))} (z = ${zT(z)}) die Randkurven h = p ± z · √(p(1 − p) : n) und die Diagonale h = p (gestrichelt). Die senkrechte Gerade liegt bei p = ${pT(p)}.`);
  const s1 = step("Lies das Prognoseintervall zu p ab: von … bis …", [text("von ", nf(lo, { tolerance: 0.03, mistakes: [mis(p, "Das ist p. Gesucht sind die h-Werte der Schnittpunkte.", "Die Gerade bei p schneidet die Kurven bei den Grenzen des Prognoseintervalls.", "Lies die Höhe der Schnittpunkte ab.")] }), " bis ", nf(hi, { tolerance: 0.03, mistakes: [mis(p, "Das ist p. Gesucht sind die h-Werte der Schnittpunkte.", "Die Gerade bei p schneidet die Kurven bei den Grenzen des Prognoseintervalls.", "Lies die Höhe der Schnittpunkte ab.")] }))],
    `Bei p = ${pT(p)}: Welche Höhen haben die Schnittpunkte mit den beiden Randkurven?`, `von ${dT(lo, 2)} bis ${dT(hi, 2)}`,
    [wl("Ablesen", "Die Schnittpunkte der senkrechten Geraden mit den Randkurven zeigen die Grenzen des Prognoseintervalls.", `I_{\\beta}\\approx ${ivTex(lo, hi, 2)}`)]);
  const changes: { q: string; right: string }[] = [
    { q: `Die Stichprobe hat statt n = ${n} nun den Umfang n = ${n * 4}. Wie ändert sich das Konfidenzintervall zu einem gegebenen h?`, right: "kürzer" },
    { q: `Die Stichprobe hat statt n = ${n} nun den Umfang n = ${Math.round(n / 2)}. Wie ändert sich das Konfidenzintervall zu einem gegebenen h?`, right: "länger" },
    { q: `Das Niveau wird von ${bT(betaOf(z))} auf 68,3 % gesenkt. Wie ändert sich das Konfidenzintervall zu einem gegebenen h?`, right: "kürzer" },
    ...(z < 3 ? [{ q: `Das Niveau wird von ${bT(betaOf(z))} auf 99,7 % erhöht, die Stichprobe bleibt gleich. Wie ändert sich das Konfidenzintervall?`, right: "länger" }] : [{ q: `Das Niveau wird von ${bT(betaOf(z))} auf 95 % gesenkt, die Stichprobe bleibt gleich. Wie ändert sich das Konfidenzintervall?`, right: "kürzer" }]),
    { q: `Statt der gegebenen Stichprobe gibt es eine mit gleichem n und gleichem Niveau, aber anderem h. Ändert sich die Länge des Konfidenzintervalls von h = 0,5 zu h = 0,2?`, right: "kürzer" },
  ];
  const Q = pick(rng, changes);
  const lens = ["länger", "kürzer", "gleich lang"];
  const hVariant = Q.q.includes("anderem h");
  const s2 = step(Q.q, [choiceOpts(rng, lens.map((t): MOpt => ({ text: t, ok: t === Q.right, msg: t === "gleich lang" ? "Überlege: Verändert sich der Radius z · √(p(1 − p) : n)? Er hängt von n, z und h ab." : "Überlege, wie sich der Radius z · √(p(1 − p) : n) ändert, wenn sich n, z oder h ändert." })))],
    hVariant
      ? `Bei n = ${n}: Wird h(1 − h) bei h = 0,2 kleiner als bei h = 0,5?`
      : `Der Radius ist z · √(p(1 − p) : n) mit n = ${n}. Welche der Größen z, n, p ändert sich in der Frage?`, Q.right,
    [wl("Länge", "Je größer n, desto kleiner der Radius; je größer z, desto größer der Radius; bei p nahe 0,5 ist der Radius am größten.", "r=z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}")]);
  const which = rng() < 0.5 ? "obere" : "untere";
  const sgn = which === "obere" ? "+" : "-";
  const base = "z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}";
  const okT = `$p${sgn}${base}$`;
  const other = sgn === "+" ? "-" : "+";
  const bads: MOpt[] = [
    { text: `$p${other}${base}$`, ok: false, msg: `Beim Vorzeichen „${other}“ liegt die Kurve ${which === "obere" ? "unter" : "über"} der Diagonalen.` },
    { text: `$p${sgn}\\sqrt{\\frac{p\\,(1-p)}{n}}$`, ok: false, msg: "Dann fehlt der Faktor z: Die Kurven wären für alle Niveaus gleich." },
    { text: `$p${sgn}z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n^{2}}}$`, ok: false, msg: "Unter der Wurzel steht n, nicht n²." },
    { text: `$p${sgn}z\\cdot\\frac{p\\,(1-p)}{n}$`, ok: false, msg: "Die Wurzel fehlt: Der Radius ist z mal die Wurzel aus p(1 − p) : n." },
  ];
  const c3 = choiceBalPick(rng, { text: okT, ok: true }, bads, 3);
  const s3 = { ...step(`Welche Gleichung gehört zur ${which === "obere" ? "oberen" : "unteren"} Randkurve?`, [c3.content], `Bei n = ${n} und p = ${pT(p)}: Liegt die ${which} Randkurve über oder unter h = p?`, `h = p ${sgn} z · √(p(1 − p) : n)`,
    [wl("Randkurve", `Die ${which} Randkurve liegt ${which === "obere" ? "über" : "unter"} der Diagonalen: Man ${which === "obere" ? "addiert" : "subtrahiert"} den Radius.`, `h=p${sgn}z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}`)]), hintRetry: `Bei n = ${n} und p = ${pT(p)} ist der Radius ≈ ${dT(cl(z * Math.sqrt((p * (1 - p)) / n), 2), 2)}. Wird er bei der ${which === "obere" ? "oberen" : "unteren"} Randkurve addiert oder abgezogen?` };
  void mt;
  return { intro: [intro, pic], steps: [s1, s2, s3], context: `graf 3 ${n} ${z} ${p} ${which}` };
}
export const grafischBlock: BlockDef = blk("konfint-grafisch", (level, rng) => (level === 1 ? grS1(rng) : level === 2 ? grS2(rng) : grS3(rng)));
void [Z_TABLE, zOfTable, zX, tableOf, selGap, dTx, ivTex];
