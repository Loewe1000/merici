// Jahrgang 12/13 · Kapitel 9.2 (Datei a, Teil 2): binkoeff-eigenschaften, binkoeff-auswahl, binkoeff-laplace-ziehen.
// Siehe scratchpad q/DESIGN-KAP9.md (9.2). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k8.ts.

import type { BlockDef, Content, Inline, Rng, SelectGap } from "../types";
import {
  type MOpt, type WrongFrac,
  bf, blk, choiceOpts, fml, nf, pick, pm, randInt, rat, sample, selGap, shuffle,  tableOf, text, until, wl,
} from "./util-k12-k8";
import { tf } from "./util-k12-k2a";
import { binomCoef, roundDec, safeRound } from "./util-k12-k9";
import { cntTex, frText, step } from "./util-k12-k9a";

type Draft = ReturnType<BlockDef["generate"]>;
const fact = (a: number): number => (a <= 1 ? 1 : a * fact(a - 1));
const prodDown = (n: number, k: number): number[] => Array.from({ length: k }, (_, i) => n - i);
const spaced = (v: number): string => (v >= 10000 ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : String(v));
const dec3 = (v: number): string => String(roundDec(v, 3)).replace(".", ",");
const dtex3 = (v: number): string => String(roundDec(v, 3)).replace(".", "{,}");

// ===========================================================================
// binkoeff-eigenschaften

function eigStufe1(rng: Rng): Draft {
  const n = randInt(rng, 8, 14);
  const k = randInt(rng, 2, 4);
  const v = binomCoef(n, k);
  const intro = [text(`Gegeben ist $\\binom{${n}}{${k}}=${v}$.`)];
  const s1 = {
    ...step(`Bestimme $\\binom{${n}}{${n - k}}$.`, [text(`(${n} über ${n - k}) = `, nf(v, { mistakes: [pm(binomCoef(n, k + 1), "Die zwei Zahlen unten ergeben zusammen n: Prüfe die Beziehung noch einmal.", `${k} und ${n - k} ergeben zusammen ${n}.`, "Welche Zahl steht in der Symmetrie-Regel an der anderen Stelle?")].filter((m) => m.value !== v) }))],
      `Von ${n} Plätzen sind ${k} mit Einsen belegt. Wie viele bleiben für Nullen?`, `${v}`,
      [wl("Symmetrie", `Eine Auswahl von ${n - k} Plätzen legt zugleich die ${k} übrigen Plätze fest.`, `\\binom{${n}}{${n - k}}=\\binom{${n}}{${k}}=${v}`)]),
    hintRetry: `Rechne ${n} − ${n - k} = ${k}: Die zwei unteren Zahlen ergeben zusammen ${n}. Welchen Wert aus der Aufgabe kannst du daher nutzen?`,
  };
  const m = randInt(rng, 7, 15);
  const kinds = shuffle(rng, [
    { tex: `\\binom{${m}}{0}`, ans: 1, msg: "Auf wie viele Arten wählt man keinen Platz aus?" },
    { tex: `\\binom{${m}}{${m}}`, ans: 1, msg: "Auf wie viele Arten wählt man alle Plätze aus?" },
    { tex: `\\binom{${m}}{1}`, ans: m, msg: "Auf wie viele Arten wählt man genau einen Platz aus?" },
    { tex: `\\binom{${m}}{${m - 1}}`, ans: m, msg: "Genau ein Platz bleibt übrig: Auf wie viele Plätze kann er fallen?" },
  ]).slice(0, 3);
  const opts = ["0", "1", String(m)];
  const slots: SelectGap[] = kinds.map((kd) => selGap(opts, opts.indexOf(String(kd.ans)), Object.fromEntries(opts.map((_, i) => [i, kd.msg]))));
  const tex = `\\begin{aligned}${kinds.map((kd, i) => `${kd.tex}&=\\slot{${i}}`).join("\\\\")}\\end{aligned}`;
  const s2 = step("Wähle jeweils den passenden Wert.", [{ t: "math", tex, slots, align: "left" }], `Bei ${m} Plätzen: Wie viele Möglichkeiten gibt es für keinen, für alle und für genau einen Platz?`, kinds.map((kd) => String(kd.ans)).join("; "),
    [wl("Randwerte", "Nichts oder alles auszuwählen geht genau auf eine Art; einen Platz auf n Arten.", `\\binom{n}{0}=\\binom{n}{n}=1,\\quad \\binom{n}{1}=\\binom{n}{n-1}=n`)]);
  return { intro, steps: [s1, s2], context: `eig1 ${n},${k}` };
}

function pascalRow(m: number): number[] { return Array.from({ length: m + 1 }, (_, j) => binomCoef(m, j)); }
function eigStufe2(rng: Rng): Draft {
  const m = randInt(rng, 4, 7);
  const prev = pascalRow(m);
  const next = pascalRow(m + 1);
  const gapPos = sample(rng, Array.from({ length: m }, (_, i) => i + 1), 3).sort((a, b) => a - b);
  const cells: Inline[] = [];
  next.forEach((v, j) => {
    if (j > 0) cells.push("   ");
    if (gapPos.includes(j)) {
      const a = prev[j - 1], b = prev[j];
      cells.push(nf(v, { mistakes: [a, b].filter((x) => x !== v).map((x) => pm(x, `Über der Lücke stehen ${a} und ${b}: ${a} + ${b} = ${v}.`, "Jede innere Zahl ist die Summe der beiden Zahlen darüber.", "Suche die beiden Zahlen links oben und rechts oben.")) }));
    } else cells.push(String(v));
  });
  const table: Content = tableOf([["Zeile"], ["Zahlen"]], [[[`${m}`], [prev.join("   ")]], [[`${m + 1}`], cells]], true);
  const s1 = {
    ...step(`Ergänze die Zeile ${m + 1} des Pascal-Dreiecks.`, [table], `Ergänze die drei Lücken der Zeile ${m + 1}: Welche zwei Zahlen stehen jeweils darüber?`, gapPos.map((j) => `${next[j]}`).join("; "),
      gapPos.map((j) => wl(`Platz ${j}`, "Summe der beiden Zahlen darüber.", `${prev[j - 1]}+${prev[j]}=${next[j]}`))),
    hintRetry: `Über der ersten Lücke stehen ${prev[gapPos[0] - 1]} und ${prev[gapPos[0]]}. Addiere sie.`,
  };
  const N = randInt(rng, 5, 9);
  const k = randInt(rng, 1, N - 2);
  const s2 = step("Ergänze die Gleichung.", [fml([`\\binom{${N}}{${k}}+\\binom{${N}}{${k + 1}}=\\binom{${N + 1}}{`, nf(k + 1, { mistakes: [pm(k, "Die untere Zahl der Summe auf der rechten Seite ist die größere der beiden.", "Beim Zusammenfassen rückt k um eins nach oben.", "Vergleiche die unteren Zahlen der Summanden.")] }), "}"])],
    `Links stehen ${k} und ${k + 1} unten. Welche untere Zahl gehört zur Summe rechts?`, `(${N + 1} über ${k + 1})`,
    [wl("Pascal-Regel", "Zwei Nachbarn im Dreieck ergeben die Zahl darunter.", `\\binom{${N}}{${k}}+\\binom{${N}}{${k + 1}}=\\binom{${N + 1}}{${k + 1}}`)]);
  const val = binomCoef(N + 1, k + 1);
  const s3 = {
    ...step(`Wie groß ist $\\binom{${N + 1}}{${k + 1}}$?`, [text(`(${N + 1} über ${k + 1}) = `, nf(val, { mistakes: [pm(binomCoef(N, k), `Das ist nur der erste Summand ${binomCoef(N, k)}.`, "Beide Summanden gehören dazu.", "Addiere beide Binomialkoeffizienten.")] }))],
      `Welche zwei Zahlen aus der Gleichung davor ergeben zusammen den gesuchten Wert?`, `${val}`,
      [wl("Werte addieren", "Beide Summanden berechnen und addieren.", `\\binom{${N}}{${k}}+\\binom{${N}}{${k + 1}}=${binomCoef(N, k)}+${binomCoef(N, k + 1)}=${val}`)]),
    hintRetry: `$\\binom{${N}}{${k}}=${binomCoef(N, k)}$. Berechne $\\binom{${N}}{${k + 1}}$ selbst und addiere.`,
  };
  return { steps: [s1, s2, s3], context: `eig2 ${m} ${N},${k}` };
}

// Koeffizienten von (px + c)^3
const cube = (p: number, c: number): number[] => [c ** 3, 3 * p * c * c, 3 * p * p * c, p ** 3];
const polyStr = (co: number[]): string => {
  const parts: string[] = [];
  for (let e = co.length - 1; e >= 0; e--) {
    const a = co[e];
    if (a === 0) continue;
    const term = e === 0 ? String(Math.abs(a)) : `${Math.abs(a) === 1 ? "" : Math.abs(a)}x${e > 1 ? `^${e}` : ""}`;
    parts.push((parts.length === 0 ? (a < 0 ? "-" : "") : a < 0 ? "-" : "+") + term);
  }
  return parts.join("");
};
const polyTexOf = (co: number[]): string => {
  let out = "";
  for (let e = co.length - 1; e >= 0; e--) {
    const a = co[e];
    if (a === 0) continue;
    const body = e === 0 ? String(Math.abs(a)) : `${Math.abs(a) === 1 ? "" : Math.abs(a)}x${e > 1 ? `^{${e}}` : ""}`;
    out += (out === "" ? (a < 0 ? "-" : "") : a < 0 ? "-" : "+") + body;
  }
  return out;
};
function eigStufe3(rng: Rng): Draft {
  const m = pick(rng, [3, 4, 5]);
  const minus = rng() < 0.4;
  const co = Array.from({ length: m + 1 }, (_, j) => (minus && j % 2 === 1 ? -binomCoef(m, j) : binomCoef(m, j)));
  const slots = co.map((c) => nf(c));
  const sign = minus ? "-" : "+";
  const monos = co.map((_, j) => (j === 0 ? `a^{${m}}` : j === m ? `b^{${m}}` : `${m - j === 1 ? "a" : `a^{${m - j}}`}${j === 1 ? "b" : `b^{${j}}`}`));
  const lead = `(a${sign}b)^{${m}}=`;
  const terms = co.map((_, j) => `\\slot{${j}}${monos[j]}`);
  const tex = m === 5 ? `\\begin{aligned}${lead}&${terms.slice(0, 3).join("+")}\\\\&+${terms.slice(3).join("+")}\\end{aligned}` : `${lead}${terms.join("+")}`;
  const mathContent: Content = { t: "math", tex, slots, align: "left" };
  const expandTex = co.map((_, j) => `\\binom{${m}}{${j}}${monos[j]}${minus && j % 2 === 1 ? "\\cdot(-1)" : ""}`).join("+");
  const s1 = {
    ...step(`Ergänze die Koeffizienten von $(a${sign}b)^{${m}}$.${minus ? " Ein Minus gehört in das Feld." : ""}`, [mathContent], `Die Koeffizienten stammen aus der Zeile ${m} des Pascal-Dreiecks${minus ? ", die Vorzeichen wechseln." : "."}`, co.join("; "),
      [wl("Koeffizienten", `Die Koeffizienten sind (${m} über j) für j = 0 bis ${m}.${minus ? " Wegen − b wechselt das Vorzeichen." : ""}`, `(a${sign}b)^{${m}}=${expandTex}`), wl("Ergebnis", "Die Koeffizienten ausgerechnet.", `=${co.map((c, j) => `${c === 1 ? "" : c === -1 ? "-" : c}${monos[j]}`).join("+").replace(/\+-/g, "-")}`)]),
    hintRetry: `In Zeile ${m} des Dreiecks stehen ${m + 1} Einträge. Der erste Eintrag ist eins.`,
  };
  const p = pick(rng, [1, 1, 2]);
  const c = until(() => pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), (x) => p === 1 || Math.abs(x) <= 3);
  const base = p === 1 ? `x${c < 0 ? "-" : "+"}${Math.abs(c)}` : `${p}x${c < 0 ? "-" : "+"}${Math.abs(c)}`;
  const baseTex = p === 1 ? `x${c < 0 ? "-" : "+"}${Math.abs(c)}` : `${p}x${c < 0 ? "-" : "+"}${Math.abs(c)}`;
  const ans = cube(p, c);
  const cP = c < 0 ? `(${c})` : String(c);
  const wrongEdge = [c ** 3, 0, 0, p ** 3];
  const wrongSign = [-(c ** 3), ...ans.slice(1)];
  const wrongNoCoef = [c ** 3, c * c * p, c * p * p, p ** 3];
  const mistakes: NonNullable<ReturnType<typeof tf>["mistakes"]> = [
    { term: polyStr(wrongEdge), message: "Die mittleren Glieder fehlen: Sie kommen aus (3 über 1) und (3 über 2).", why: "Beim Ausmultiplizieren entstehen auch gemischte Glieder.", next: "Nutze die Koeffizienten 1, 3, 3, 1." },
    { term: polyStr(wrongNoCoef), message: "Die Koeffizienten 3 und 3 fehlen.", why: "Die mittleren Glieder werden mit (3 über 1) bzw. (3 über 2) multipliziert.", next: "Multipliziere die mittleren Glieder mit 3." },
    ...(c < 0 ? [{ term: polyStr(wrongSign), message: `Das Vorzeichen von (${c})³ ist negativ.`, why: "Eine negative Zahl hoch 3 bleibt negativ.", next: "Setze die negative Zahl in Klammern ein." }] : []),
  ].filter((m) => m.term !== polyStr(ans));
  const s2 = {
    ...step(`Multipliziere $(${baseTex})^{3}$ aus.`, [text(`(${base.replace(/([+-])/, " $1 ")})³ = `, tf(polyStr(ans), { powers: true, vars: ["x"] }, mistakes, { form: "expanded" }))], `Multipliziere die Koeffizienten 1, 3, 3, 1 mit den passenden Potenzen von ${baseTex}.`, polyStr(ans).replace(/-/g, "−"),
      [wl("Binomische Formel", "Mit den Koeffizienten 1, 3, 3, 1.", `(${baseTex})^{3}=\\binom{3}{0}${p === 1 ? "x" : `(${p}x)`}^{3}+\\binom{3}{1}${p === 1 ? "x" : `(${p}x)`}^{2}\\cdot ${cP}+\\binom{3}{2}${p === 1 ? "x" : `(${p}x)`}\\cdot ${cP}^{2}+\\binom{3}{3}\\cdot ${cP}^{3}`), wl("Ausrechnen", "Potenzen und Koeffizienten zusammenfassen.", `=${polyTexOf(ans)}`)]),
    hintRetry: `Der Summand ohne x ist ${cP.replace(/-/g, "−")}³ = ${String(c ** 3).replace(/-/g, "−")}. Das erste Glied ist ${p === 1 ? "x³" : `${p ** 3}x³`}.`,
  };
  return { steps: [s1, s2], context: `eig3 ${m}${minus} ${p},${c}` };
}
export const eigenschaftenBlock: BlockDef = blk("binkoeff-eigenschaften", (level, rng) => (level === 1 ? eigStufe1(rng) : level === 2 ? eigStufe2(rng) : eigStufe3(rng)));

// ===========================================================================
// binkoeff-auswahl

interface AuswCtx { id: string; text: (n: number, k: number) => string; k: number[] }
const AUSW_NO: AuswCtx[] = [
  { id: "chor", text: (n, k) => `Aus ${n} Chören sollen ${k} zu einem Wettbewerb fahren.`, k: [2, 3] },
  { id: "eis", text: (n, k) => `Aus ${n} Eissorten werden ${k} für einen Becher ausgewählt.`, k: [2, 3] },
  { id: "buch", text: (n, k) => `Aus ${n} Büchern werden ${k} für die Ferien eingepackt.`, k: [2, 3] },
  { id: "team", text: (n, k) => `Aus ${n} Kindern einer Gruppe werden ${k} für ein Quiz ausgelost.`, k: [2, 3] },
  { id: "spiel", text: (n, k) => `Aus ${n} Brettspielen sollen ${k} mit zum Wochenende.`, k: [2, 3] },
];
const AUSW_YES: AuswCtx[] = [
  { id: "gold", text: (n) => `Von ${n} Läufern erhalten der Erste die Goldmedaille und der Zweite die Silbermedaille.`, k: [2] },
  { id: "sprecher", text: (n) => `Aus ${n} Kindern werden eine Klassensprecherin und ein Stellvertreter gewählt.`, k: [2] },
  { id: "podest", text: (n) => `Von ${n} Schwimmern kommen drei auf das Podest (1., 2. und 3. Platz).`, k: [3] },
  { id: "pin", text: (n) => `Ein Code besteht aus ${n} verschiedenen Zeichen, von denen 2 hintereinander eingegeben werden.`, k: [2] },
];
const orderedProd = (n: number, k: number): number => prodDown(n, k).reduce((a, b) => a * b, 1);

function auswStufe1(rng: Rng): Draft {
  const order = rng() < 0.45;
  const c = pick(rng, order ? AUSW_YES : AUSW_NO);
  const k = pick(rng, c.k);
  const n = randInt(rng, k + 2, 7);
  const val = order ? orderedProd(n, k) : binomCoef(n, k);
  const alt = order ? binomCoef(n, k) : orderedProd(n, k);
  const intro = [text(`${c.text(n, k)}`)];
  const s1 = step("Spielt die Reihenfolge der Ausgewählten eine Rolle?", [choiceFixedYN(order, "Vertausche zwei Ausgewählte: Ändert sich das Ergebnis?", "Vertausche zwei Ausgewählte: Es bleibt dieselbe Auswahl.")],
    `Bei ${n} Plätzen und ${k} Ausgewählten: Ändert sich das Ergebnis beim Vertauschen?`, order ? "Ja, die Reihenfolge zählt." : "Nein, die Reihenfolge zählt nicht.",
    [wl("Vertauschen", order ? "Vertauscht man zwei Ausgewählte, ist es ein anderes Ergebnis." : "Vertauscht man zwei Ausgewählte, bleibt es dieselbe Auswahl.")]);
  const s2 = {
    ...step("Wie viele Möglichkeiten gibt es?", [text("Anzahl: ", nf(val, { mistakes: [pm(alt, order ? "Hier zählt die Reihenfolge: Jede Auswahl kommt mehrfach vor." : "Hier zählt die Reihenfolge nicht: Jede Auswahl wurde mehrfach gezählt.", order ? "Die Plätze sind verschieden." : "Dieselben Personen in anderer Reihenfolge sind dieselbe Auswahl.", order ? "Multipliziere die Möglichkeiten für jeden Platz." : "Teile durch die Zahl der Reihenfolgen.")] }))],
      order ? `Bei ${n} Möglichkeiten für den ersten Platz: Wie viele bleiben für den zweiten?` : `Wie oft wird jede der Auswahlen aus ${n} bei Beachtung der Reihenfolge gezählt?`, `${val}`,
      [wl("Zählen", order ? `Für jeden Platz bleibt eine Möglichkeit weniger: ${prodDown(n, k).join(" · ")}.` : `Zuerst mit Reihenfolge ${prodDown(n, k).join(" · ")}, dann durch ${Array.from({ length: k }, (_, i) => k - i).join(" · ")} teilen.`, order ? `${prodDown(n, k).join("\\cdot ")}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}` : `\\binom{${n}}{${k}}=\\frac{${prodDown(n, k).join("\\cdot ")}}{${Array.from({ length: k }, (_, i) => k - i).join("\\cdot ")}}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`)]),
    hintRetry: order ? `Für den ersten Platz gibt es ${n} Möglichkeiten, für den zweiten ${n - 1}.` : `Zähle zuerst mit Reihenfolge: ${prodDown(n, k).join(" · ")} = ${orderedProd(n, k)}. Teile dann durch die Zahl der Reihenfolgen.`,
  };
  return { intro, steps: [s1, s2], context: `ausw1 ${c.id} ${order}` };
}
function choiceFixedYN(yes: boolean, msgYes: string, msgNo: string): Content {
  return { t: "choice", options: ["Ja", "Nein"], answer: [yes ? 0 : 1], mistakes: [{ option: yes ? 1 : 0, message: yes ? msgYes : msgNo }] };
}

const AUSW2: ((n: number, k: number) => string)[] = [
  (n, k) => `Aus ${n} Interessierten werden ${k} Referenten ausgelost.`,
  (n, k) => `Ein Verein hat ${n} Mitglieder. Es werden ${k} für den Vorstand ausgelost, alle mit gleicher Aufgabe.`,
  (n, k) => `Aus ${n} Bewerbungen werden ${k} zu einem Gespräch eingeladen.`,
  (n, k) => `Aus ${n} Kindern werden ${k} für ein Theaterstück ausgewählt, alle mit gleicher Rolle.`,
  (n, k) => `Aus ${n} Bildern werden ${k} für eine Ausstellung ausgewählt.`,
  (n, k) => `Aus ${n} Teilnehmenden eines Workshops sollen ${k} eine Rückmeldung geben.`,
];
function auswStufe2(rng: Rng): Draft {
  const tr = rng() < 0.3;
  const [n, k] = tr ? pick(rng, [[32, 4], [25, 3], [30, 3], [28, 4], [24, 4], [26, 3]] as [number, number][]) : pick(rng, [[8, 3], [9, 3], [10, 3], [10, 4], [11, 3], [12, 3], [12, 4], [9, 4], [8, 4], [11, 4], [13, 3]] as [number, number][]);
  const val = binomCoef(n, k);
  const intro = [text(tr ? `Aus einem Stapel von ${n} Karten werden ${k} Karten gezogen; die Reihenfolge spielt keine Rolle.` : pick(rng, AUSW2)(n, k))];
  const ord = prodDown(n, k).join("\\cdot ");
  const choices: MOpt[] = [
    { text: `$\\binom{${n}}{${k}}$`, ok: true },
    { text: `$${ord}$`, ok: false, msg: "Hier zählt die Reihenfolge nicht: So wird jede Auswahl mehrfach gezählt." },
    { text: `$${k}^{${n}}$`, ok: false, msg: "Hier werden keine Folgen mit Wiederholung gezählt." },
    { text: `$\\binom{${n}}{${k + 1}}$`, ok: false, msg: "Die untere Zahl ist die Zahl der Ausgewählten." },
    { text: `$${n}\\cdot ${k}$`, ok: false, msg: "Das ist kein Zählen von Auswahlen." },
  ];
  const wrongs = shuffle(rng, choices.slice(1)).slice(0, 3);
  const s1 = step("Welcher Ansatz zählt die Möglichkeiten?", [choiceOpts(rng, [choices[0], ...wrongs])], `Bei ${k} von ${n} Ausgewählten: Spielt die Reihenfolge eine Rolle?`, `(${n} über ${k})`,
    [wl("Ansatz", `Die Reihenfolge der ${k} Ausgewählten spielt keine Rolle: Das zählt (n über k).`, `\\binom{${n}}{${k}}`)]);
  const firstProd = n * (n - 1);
  const firstProdTxt = firstProd === val ? `${n} · ${n - 1}` : `${n} · ${n - 1} = ${firstProd}`;
  const s2 = {
    ...step(tr ? "Wie viele Möglichkeiten gibt es? Gib die ganze Zahl ohne Leerzeichen ein." : "Wie viele Möglichkeiten gibt es?", [text("Anzahl: ", nf(val, { mistakes: [pm(orderedProd(n, k), "Hier zählt die Reihenfolge nicht: Jede Auswahl wurde mehrfach gezählt.", `Jede Auswahl kommt ${fact(k)}-mal vor.`, `Teile durch ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`)] }))],
      `Im Zähler stehen ${k} Faktoren von ${n} abwärts. Was gehört in den Nenner?`, `${val}`,
      [wl("Ausrechnen", "Zähler durch k! teilen.", `\\binom{${n}}{${k}}=\\frac{${ord}}{${Array.from({ length: k }, (_, i) => k - i).join("\\cdot ")}}=${cntTex(val, "Möglichkeit", "Möglichkeiten")}`)]),
    hintRetry: `Beginne mit ${firstProdTxt} und multipliziere dann mit ${prodDown(n, k).slice(2).join(" · ")}.`,
  };
  return { intro, steps: [s1, s2], context: `ausw2 ${n},${k}` };
}

function auswStufe3(rng: Rng): Draft {
  const kind = pick(rng, ["podest", "staffel", "gruppen"] as const);
  const who = pick(rng, ["Läufern", "Schwimmerinnen", "Radfahrern", "Sprinterinnen"]);
  let intro: string, n: number, k: number, val: number, ans: number, wrong: number, why: string, hint: string, wk: string;
  if (kind === "gruppen") {
    k = pick(rng, [3, 4]);
    n = 2 * k;
    intro = `${n} Kinder werden in zwei Gruppen zu je ${k} Kindern eingeteilt. Die Gruppen haben keine Namen.`;
    ans = binomCoef(n, k) / 2;
    wrong = binomCoef(n, k);
    val = ans;
    why = "Die Gruppen haben keine Namen: Jede Aufteilung wurde zweimal gezählt.";
    hint = `Bei ${n} Kindern in zwei Gruppen zu je ${k}: Ist das Vertauschen der Gruppen eine neue Aufteilung?`;
    wk = `\\frac{1}{2}\\cdot\\binom{${n}}{${k}}=\\frac{1}{2}\\cdot ${binomCoef(n, k)}=${cntTex(ans, "Aufteilung", "Aufteilungen")}`;
  } else {
    n = randInt(rng, 5, 11);
    k = 3;
    intro = kind === "podest" ? `Von ${n} ${who} erreichen drei das Podest (1., 2. und 3. Platz).` : `Aus ${n} ${who} werden 3 für die Staffel ausgewählt, alle mit gleicher Aufgabe.`;
    ans = kind === "podest" ? orderedProd(n, k) : binomCoef(n, k);
    wrong = kind === "podest" ? binomCoef(n, k) : orderedProd(n, k);
    val = ans;
    why = kind === "podest" ? "Hier zählt die Reihenfolge: Jede Auswahl kommt mehrfach vor." : "Hier zählt die Reihenfolge nicht: Jede Auswahl wurde mehrfach gezählt.";
    hint = `Bei den ${k} Plätzen von ${n} ${who}: Ändert sich das Ergebnis beim Vertauschen zweier?`;
    wk = kind === "podest" ? `${prodDown(n, k).join("\\cdot ")}=${cntTex(ans, "Möglichkeit", "Möglichkeiten")}` : `\\binom{${n}}{${k}}=\\frac{${prodDown(n, k).join("\\cdot ")}}{3\\cdot 2\\cdot 1}=${cntTex(ans, "Möglichkeit", "Möglichkeiten")}`;
  }
  const prodTxt = prodDown(n, k).join("\\cdot ");
  const opts: MOpt[] = kind === "gruppen"
    ? [
      { text: `Die Gruppen sind nicht benannt: $\\binom{${n}}{${k}}:2$`, ok: true },
      { text: `Die Gruppen sind unterscheidbar: $\\binom{${n}}{${k}}$`, ok: false, msg: "Die Gruppen haben keine Namen: Jede Aufteilung wurde zweimal gezählt." },
      { text: `Die Reihenfolge der Kinder zählt: $${prodTxt}$`, ok: false, msg: "Bei der Einteilung in Gruppen kommt es nicht auf eine Reihenfolge der Kinder an." },
      { text: `Die Gruppen sind benannt: $\\binom{${n}}{${k}}\\cdot 2$`, ok: false, msg: "Die Gruppen haben keine Namen: Es wird nichts verdoppelt." },
    ]
    : [
      { text: `Die Reihenfolge zählt: $${prodTxt}$`, ok: kind === "podest", msg: "Hier ändert sich das Ergebnis nicht, wenn man zwei Ausgewählte vertauscht: Die Reihenfolge zählt nicht." },
      { text: `Die Reihenfolge zählt nicht: $\\binom{${n}}{${k}}$`, ok: kind === "staffel", msg: "Hier zählt die Reihenfolge: Vertauschen ergibt ein anderes Ergebnis." },
      { text: `Die Reihenfolge zählt: $${n}\\cdot ${k}$`, ok: false, msg: "Das zählt nicht die Auswahlen aus drei Plätzen." },
      { text: `Die Reihenfolge zählt nicht: $\\binom{${n}}{${k}}:2$`, ok: false, msg: "Es werden keine zwei Gruppen eingeteilt." },
    ];
  const s1 = step("Welche Zählweise passt?", [choiceOpts(rng, opts)], hint, kind === "podest" ? "Die Reihenfolge zählt." : kind === "staffel" ? "Die Reihenfolge zählt nicht." : "Die Gruppen sind nicht benannt.", [wl("Zählweise", why.replace("Hier zählt die Reihenfolge nicht: Jede Auswahl wurde mehrfach gezählt.", "Die Reihenfolge zählt nicht: Jede Auswahl kommt mehrfach in der geordneten Zählung vor."))]);
  const s2 = {
    ...step("Wie viele Möglichkeiten gibt es?", [text("Anzahl: ", nf(val, { mistakes: [pm(wrong, why, "Die Zählweise passt nicht ganz zur Aufgabe.", "Prüfe, ob die Reihenfolge bzw. die Namen der Gruppen eine Rolle spielen.")].filter((m) => m.value !== val) }))],
      `Mit welcher Zählweise aus Schritt 1 rechnest du bei ${n} und ${k}?`, `${val}`, [wl("Ausrechnen", "Mit der gewählten Zählweise.", wk)]),
    hintRetry: kind === "gruppen"
      ? `Beginne mit ${n} · ${n - 1} = ${n * (n - 1)} und multipliziere dann mit ${prodDown(n, k).slice(2).join(" · ")}. Teile danach durch ${Array.from({ length: k }, (_, i) => k - i).join(" · ")}.`
      : kind === "podest"
        ? `Für den ersten Platz gibt es ${n} Möglichkeiten, für den zweiten ${n - 1}. Zähle so bis zum dritten Platz.`
        : `Der Zähler beginnt mit ${n} · ${n - 1} = ${n * (n - 1)}. Im Nenner steht 3 · 2 · 1.`,
  };
  return { intro: [text(intro)], steps: [s1, s2], context: `ausw3 ${kind} ${n}` };
}
export const auswahlBlock: BlockDef = blk("binkoeff-auswahl", (level, rng) => (level === 1 ? auswStufe1(rng) : level === 2 ? auswStufe2(rng) : auswStufe3(rng)));

// ===========================================================================
// binkoeff-laplace-ziehen

function laplaceStufe1(rng: Rng): Draft {
  const N = randInt(rng, 6, 14);
  const g = pick(rng, [2, 3]);
  const num = binomCoef(g, 2), den = binomCoef(N, 2);
  const p = rat(num, den);
  const ctx = pick(rng, [
    `In einer Lostrommel liegen ${N} Lose, darunter ${g} Gewinne. Es werden zwei Lose gleichzeitig gezogen. Gesucht ist die Wahrscheinlichkeit, dass beide Gewinne sind.`,
    `In einer Schachtel liegen ${N} Pralinen, davon ${g} mit Nuss. Zwei Pralinen werden blind gegriffen. Gesucht ist die Wahrscheinlichkeit, dass beide eine Nuss enthalten.`,
    `In einem Beutel liegen ${N} Kugeln, davon ${g} rot. Es werden zwei Kugeln gleichzeitig gezogen. Gesucht ist die Wahrscheinlichkeit, dass beide rot sind.`,
    `In einer Gruppe von ${N} Jugendlichen sind ${g} Linkshänder. Zwei Jugendliche werden zufällig ausgewählt. Gesucht ist die Wahrscheinlichkeit, dass beide Linkshänder sind.`,
    `Unter ${N} Bauteilen sind ${g} defekt. Zwei Bauteile werden zufällig geprüft. Gesucht ist die Wahrscheinlichkeit, dass beide defekt sind.`,
    `Auf einem Stapel liegen ${N} Karten, darunter ${g} Asse. Zwei Karten werden gleichzeitig gezogen. Gesucht ist die Wahrscheinlichkeit, dass beide ein Ass sind.`,
  ]);
  const intro = [text(ctx)];
  const wrong: WrongFrac[] = [[rat(g * g, N * N), "Beim Ziehen ohne Zurücklegen ändert sich die Menge: Das Produkt p · p stimmt nicht."]];
  const s1 = {
    ...step("Ergänze den Ansatz mit Binomialkoeffizienten.", [fml(["P=\\frac{\\binom{", nf(g, { mistakes: [pm(N, "Im Zähler stehen die günstigen Möglichkeiten: Auswahlen unter den gesuchten Elementen.", "Günstig sind nur Auswahlen aus den gesuchten Elementen.", "Wie viele gesuchte Elemente gibt es?")] }), "}{2}}{\\binom{", nf(N, { mistakes: [pm(g, "Im Nenner stehen alle möglichen Auswahlen aus allen Elementen.", "Möglich sind alle Auswahlen aus allen Elementen.", "Wie viele Elemente gibt es insgesamt?")] }), "}{2}}"])],
      `Bei ${N} Elementen, davon ${g} Treffer: Wie viele Paare gibt es insgesamt, wie viele günstige?`, `P = (${g} über 2) / (${N} über 2)`,
      [wl("Ansatz", "Günstige Auswahlen durch alle möglichen Auswahlen.", `P=\\frac{\\binom{${g}}{2}}{\\binom{${N}}{2}}`)]),
    hintRetry: `Günstig sind Paare aus den ${g} Treffern, möglich sind Paare aus allen ${N} Elementen.`,
  };
  const s2 = {
    ...step("Berechne die Wahrscheinlichkeit als Bruch.", [text("P = ", bf(p, wrong))], `Berechne (${g} über 2) und (${N} über 2) und kürze dann.`, `P = ${frText(p)}`,
      [wl("Werte", "Beide Binomialkoeffizienten ausrechnen.", `\\binom{${g}}{2}=${num},\\quad \\binom{${N}}{2}=${den}`), wl("Wahrscheinlichkeit", "Bruch bilden und kürzen.", `P=\\frac{${num}}{${den}}${p.n === num ? "" : `=\\frac{${p.n}}{${p.d}}`}`)]),
    hintRetry: g === 2
      ? "Es gibt nur zwei Treffer, also genau ein günstiges Paar. Im Nenner zählen alle Paare."
      : "$\\binom{3}{2}=3$ sind die günstigen Paare. Im Nenner zählen alle Paare.",
  };
  return { intro, steps: [s1, s2], context: `lap1 ${N},${g}` };
}

function laplaceStufe2(rng: Rng): Draft {
  const { N, d, r } = until(() => ({ N: randInt(rng, 20, 60), d: randInt(rng, 2, 6), r: pick(rng, [2, 3]) }), ({ N: a, d: b, r: c }) => {
    const p = binomCoef(a - b, c) / binomCoef(a, c);
    const naive = ((a - b) / a) ** c;
    return safeRound(p, 3) && roundDec(p, 3) !== roundDec(naive, 3) && p > 0.3;
  });
  const p = binomCoef(N - d, r) / binomCoef(N, r);
  const naive = ((N - d) / N) ** r;
  const intro = [text(`Eine Packung enthält ${N} Bauteile, davon ${d} defekt. Es werden ${r} Bauteile zufällig gleichzeitig geprüft. Gesucht ist die Wahrscheinlichkeit, dass alle ${r} in Ordnung sind.`)];
  const s1 = {
    ...step("Ergänze den Ansatz mit Binomialkoeffizienten.", [fml([`P=\\frac{\\binom{`, nf(N - d, { mistakes: [pm(d, "Zähle die einwandfreien Bauteile, nicht die defekten.", "Günstig sind Auswahlen aus den Bauteilen in Ordnung.", "Wie viele Bauteile sind in Ordnung?"), pm(N, "Im Zähler stehen nur die einwandfreien Bauteile.", "Günstig sind nur Auswahlen aus den Bauteilen in Ordnung.", "Ziehe die defekten ab.")] }), `}{${r}}}{\\binom{`, nf(N), `}{${r}}}`])],
      `Von ${N} Bauteilen sind ${d} defekt. Wie viele Auswahlen von ${r} gibt es, wie viele ohne defekte?`, `P = (${N - d} über ${r}) / (${N} über ${r})`,
      [wl("Ansatz", `Günstig: ${r} Bauteile aus den ${N - d} einwandfreien. Möglich: ${r} Bauteile aus allen ${N}.`, `P=\\frac{\\binom{${N - d}}{${r}}}{\\binom{${N}}{${r}}}`)]),
    hintRetry: `Im Zähler stehen nur die einwandfreien Bauteile, im Nenner alle ${N}. Ziehe dafür die ${d} defekten von den ${N} ab.`,
  };
  const top = prodDown(N - d, r);
  const restTop = top.slice(2);
  const firstTop = top[0] * top[1];
  const s2 = {
    ...step("Berechne die Wahrscheinlichkeit. Runde auf Tausendstel.", [text("P = ", nf(p, { round: 3, mistakes: [pm(naive, "Beim Ziehen ohne Zurücklegen ändert sich die Menge: Das Produkt der Einzelwahrscheinlichkeiten stimmt nicht.", "Nach jedem Zug liegt ein Bauteil weniger in der Packung.", "Rechne mit den Binomialkoeffizienten.")] }))],
      `Von den ${N} Bauteilen sind ${d} defekt: Wie viele gehören in den Zähler, wie viele in den Nenner?`, `P ≈ ${dec3(p)}`,
      [wl("Werte", "Beide Binomialkoeffizienten mit dem Rechner.", `\\binom{${N - d}}{${r}}=${spaced(binomCoef(N - d, r))},\\quad \\binom{${N}}{${r}}=${spaced(binomCoef(N, r))}`), wl("Wahrscheinlichkeit", "Bruch bilden und auf Tausendstel runden.", `P=\\frac{${spaced(binomCoef(N - d, r))}}{${spaced(binomCoef(N, r))}}\\approx ${dtex3(p)}`)]),
    hintRetry: `Im Zähler stehen die ${N - d} einwandfreien Bauteile. Beginne mit ${top[0]} · ${top[1]} = ${firstTop}${restTop.length ? ` und multipliziere dann mit ${restTop.join(" · ")}` : ""}.`,
  };
  return { intro, steps: [s1, s2], context: `lap2 ${N},${d},${r}` };
}

function laplaceStufe3(rng: Rng): Draft {
  const { N, n, r } = until(() => { const n0 = randInt(rng, 4, 6); return { N: randInt(rng, 25, 45), n: n0, r: randInt(rng, 2, Math.min(4, n0 - 1)) }; }, ({ N: a, n: b, r: c }) => {
    const p = (binomCoef(b, c) * binomCoef(a - b, b - c)) / binomCoef(a, b);
    return p >= 0.01 && safeRound(p, 3);
  });
  const num = binomCoef(n, r) * binomCoef(N - n, n - r), den = binomCoef(N, n);
  const p = num / den;
  const lotto = rng() < 0.5;
  const intro = [text(lotto ? `Bei einer Lotterie „${n} aus ${N}“ werden ${n} der ${N} Zahlen gezogen. Du hast ${n} Zahlen getippt. Gesucht ist die Wahrscheinlichkeit für genau ${r} Richtige.` : `Unter ${N} Paketen sind ${n} beschädigt. Es werden ${n} Pakete zufällig gleichzeitig geprüft. Gesucht ist die Wahrscheinlichkeit, dass genau ${r} davon beschädigt sind.`)];
  const w = lotto
    ? { hit: "getippten Zahlen", rest: "nicht getippten Zahlen", nie: "falschen Zahlen", drawn: "gezogenen Zahlen" }
    : { hit: "beschädigten Paketen", rest: "unbeschädigten Paketen", nie: "unbeschädigten Paketen unter den geprüften", drawn: "geprüften Pakete" };
  const s1 = {
    ...step("Ergänze den Ansatz mit Binomialkoeffizienten.", [fml([`P=\\frac{\\binom{${n}}{${r}}\\cdot\\binom{`, nf(N - n, { mistakes: [pm(N, `Die übrigen ${w.drawn} kommen nur aus den ${w.rest}.`, `${r} der ${n} ${w.drawn} sind Treffer, die anderen Nieten.`, `Wie viele Elemente gehören nicht zu den ${w.hit}?`)] }), "}{", nf(n - r, { mistakes: [pm(r, `Gesucht ist die Zahl der ${w.drawn}, die keine Treffer sind.`, `Von ${n} ${w.drawn} sind ${r} Treffer.`, "Wie viele sind keine Treffer?")] }), `}}{\\binom{${N}}{${n}}}`])],
      `Wähle zuerst die ${r} Treffer aus den ${n}. Aus welcher Gruppe kommen die übrigen?`, `P = (${n} über ${r}) · (${N - n} über ${n - r}) / (${N} über ${n})`,
      [wl("Ansatz", `Treffer: ${r} von ${n}. Nieten: ${n - r} von ${N - n}. Alle Möglichkeiten: ${n} aus ${N}.`, `P=\\frac{\\binom{${n}}{${r}}\\cdot\\binom{${N - n}}{${n - r}}}{\\binom{${N}}{${n}}}`)]),
    hintRetry: `Treffer und Nieten werden getrennt gewählt. Für die Nieten zählen nur die Elemente ohne Treffer.`,
  };
  const mistakes = [pm(binomCoef(n, r) / den, "Beide Faktoren im Zähler gehören dazu: die Treffer und die Nieten.", "Der Zähler zählt günstige Auswahlen aus beiden Gruppen.", "Multipliziere die beiden Binomialkoeffizienten im Zähler."), pm(binomCoef(N - n, n - r) / den, "Beide Faktoren im Zähler gehören dazu.", "Der Zähler zählt günstige Auswahlen aus beiden Gruppen.", "Multipliziere die beiden Binomialkoeffizienten im Zähler.")].filter((m) => m.value >= 0.001 && m.value !== p);
  const s2 = {
    ...step("Berechne die Wahrscheinlichkeit. Runde auf Tausendstel.", [text("P = ", nf(p, { round: 3, mistakes }))], `Berechne die drei Binomialkoeffizienten für ${n} aus ${N}.`, `P ≈ ${dec3(p)}`,
      [wl("Werte", "Binomialkoeffizienten mit dem Rechner.", `\\binom{${n}}{${r}}=${binomCoef(n, r)},\\quad \\binom{${N - n}}{${n - r}}=${spaced(binomCoef(N - n, n - r))},\\quad \\binom{${N}}{${n}}=${spaced(den)}`), wl("Wahrscheinlichkeit", "Bruch bilden und auf Tausendstel runden.", `P=\\frac{${binomCoef(n, r)}\\cdot ${spaced(binomCoef(N - n, n - r))}}{${spaced(den)}}\\approx ${dtex3(p)}`)]),
    hintRetry: `$\\binom{${n}}{${r}}=${binomCoef(n, r)}$ zählt die Möglichkeiten für die ${r} Treffer. Die beiden anderen Koeffizienten bestimmst du selbst.`,
  };
  const opts: MOpt[] = [
    { text: `Die ${n - r} übrigen ${w.drawn} werden aus den ${N - n} ${w.rest} gewählt.`, ok: true },
    { text: `${N - n} ist die Zahl der Treffer, die gezogen werden sollen.`, ok: false, msg: `Die Treffer sind ${n}; ${N - n} sind die übrigen Elemente.` },
    { text: `${N - n} Elemente sind keine Treffer, und alle davon müssen gezogen werden, deshalb steht ${N - n} unten.`, ok: false, msg: `Unten steht die Zahl, aus der gewählt wird, und oben die Zahl der Gewählten: Es werden ${n - r} Elemente gewählt, nicht alle ${N - n}.` },
    { text: `Man wählt aus allen ${N} Elementen ${n - r} aus, deshalb gehört ${N - n} in den Zähler.`, ok: false, msg: `Es werden nur aus den ${N - n} Nicht-Treffern gewählt, nicht aus allen ${N} Elementen.` },
  ];
  const s3 = {
    ...step(`Warum steht $\\binom{${N - n}}{${n - r}}$ im Zähler?`, [choiceOpts(rng, opts)], `Von ${n} gezogenen sind ${r} Treffer. Aus welcher Gruppe kommen die übrigen Nieten?`, `Die Nieten werden aus den ${N - n} übrigen Elementen gewählt.`,
      [wl("Begründung", `${r} der ${n} ${w.drawn} sind Treffer, die übrigen ${n - r} kommen aus den ${N - n} ${w.rest}.`, `${n}-${r}=${n - r},\\quad ${N}-${n}=${N - n}`)]),
    hintRetry: `Zuerst werden die ${r} Treffer unter den ${n} gezogenen gewählt. Für den Rest bleibt nur die Gruppe ohne Treffer.`,
  };
  return { intro, steps: [s1, s2, s3], context: `lap3 ${N},${n},${r}` };
}
export const laplaceBlock: BlockDef = blk("binkoeff-laplace-ziehen", (level, rng) => (level === 1 ? laplaceStufe1(rng) : level === 2 ? laplaceStufe2(rng) : laplaceStufe3(rng)));
