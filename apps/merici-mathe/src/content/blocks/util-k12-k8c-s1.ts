// Jahrgang 12/13 · Kapitel 8.6 (Teil C, 3): simul-zufallszahlen, simul-plan, simul-ergebnis-eintragen.
// Siehe scratchpad q/DESIGN-KAP8.md (0.6, 8.6). Es gibt keinen Zufallsgenerator in der App: Listen kommen aus dem Seed (exakt prüfbar),
// eigene Simulationen werden mit einem Toleranzband (4σ, NumberGap.accept) geprüft; Anleitungen nennen keine Befehle.

import type { Content, Inline, Rng, SelectGap } from "../types";
import { blk } from "./util-k12-k8";
import {
  type Draft, type MOpt, type Rat,
  bf, between, bern, choiceOpts, countOf, dText, ints, nf, pick, pm, randInt, rat, relBand, rEq, rText, rTex, rVal, shuffle, step, text, until, wl, probOf, sample, range,
} from "./util-k12-k8c";

/** Reihenfolge der Kärtchen, die nicht schon die richtige ist */
const notSorted = (rng: Rng, n: number): number[] => until(() => shuffle(rng, range(0, n - 1)), (o) => o.some((v, i) => v !== i));
const pct = (p: number): string => `${dText(Math.round(p * 1000) / 10)} %`.replace(",0 %", " %");
const grp = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
const num2 = (v: number): string => (Math.round(v * 100) / 100).toFixed(2).replace(".", ",");
const tableOfRows = (head: string[] | null, rows: Inline[][][]): Content => ({ t: "table", ...(head ? { head: head.map((h) => [h]) } : {}), rows });

// ===========================================================================
// simul-zufallszahlen

interface Zctx { setup: (p: string) => string; unit: string }
const ZCTX: Zctx[] = [
  { setup: (p) => `Ein Basketballspieler trifft jeden Freiwurf mit der Wahrscheinlichkeit ${p}. Die Würfe werden simuliert: Jede Zufallszahl steht für einen Wurf.`, unit: "Würfe" },
  { setup: (p) => `Ein Impfstoff schützt mit der Wahrscheinlichkeit ${p}. Die Impfungen werden simuliert: Jede Zufallszahl steht für eine geimpfte Person.`, unit: "Personen" },
  { setup: (p) => `Ein Sensor schlägt bei einer Störung mit der Wahrscheinlichkeit ${p} Alarm. Jede Zufallszahl steht für eine Störung.`, unit: "Störungen" },
  { setup: (p) => `Bei einer Befragung stimmt jede Person mit der Wahrscheinlichkeit ${p} zu. Jede Zufallszahl steht für eine befragte Person.`, unit: "Befragte" },
];
const P_REAL = [rat(1, 5), rat(1, 4), rat(3, 10), rat(2, 5), rat(3, 5), rat(7, 10), rat(3, 4), rat(4, 5), rat(9, 10)];
const dec = (r: Rat): string => dText(rVal(r));

function zahlL1(rng: Rng): Draft {
  const c = pick(rng, ZCTX);
  const p = pick(rng, P_REAL);
  const q = rat(p.d - p.n, p.d);
  const intro: Content[] = [text(`${c.setup(pct(rVal(p)))} Die Zufallszahlen liegen im Intervall von 0 bis 1 (1 gehört nicht dazu).`)];
  const pd = dec(p), qd = dec(q);
  const rightForms = [`Eine Zahl kleiner als ${pd} ist ein Treffer.`, `Eine Zahl zwischen 0 und ${pd} ist ein Treffer.`];
  const half = rat(p.n, p.d * 2);
  const wrongPool: MOpt[] = [
    { text: `Eine Zahl größer als ${pd} ist ein Treffer.`, ok: false, msg: `Dann wäre die Trefferwahrscheinlichkeit ${qd}.`, why: "Der Bereich über der Grenze ist der Rest des Intervalls.", next: "Wie lang ist der Abschnitt von 0 bis zur Grenze?" },
    { text: `Eine Zahl kleiner als ${qd} ist ein Treffer.`, ok: false, msg: `Dann wäre die Trefferwahrscheinlichkeit ${qd}.`, why: "Die Grenze muss gleich der Wahrscheinlichkeit sein.", next: "Wie lang ist der Abschnitt von 0 bis zur Grenze?" },
    { text: `Eine Zahl kleiner als ${dec(rat(p.n, p.d * 10))} ist ein Treffer.`, ok: false, msg: `Dann wäre die Trefferwahrscheinlichkeit ${dec(rat(p.n, p.d * 10))}.`, why: "Der Abschnitt ist zu kurz.", next: "Wie lang ist der Abschnitt von 0 bis zur Grenze?" },
    ...(rVal(half) * 1000 % 1 === 0 ? [{ text: `Eine Zahl kleiner als ${dec(half)} ist ein Treffer.`, ok: false, msg: `Dann wäre die Trefferwahrscheinlichkeit ${dec(half)}.`, why: "Der Abschnitt ist zu kurz.", next: "Wie lang ist der Abschnitt von 0 bis zur Grenze?" } as MOpt] : []),
  ];
  const s1 = step("Wann ist die Zufallszahl ein Treffer?", [...intro, choiceOpts(rng, [{ text: pick(rng, rightForms), ok: true }, ...sample(rng, wrongPool, 3)])],
    `Die Trefferwahrscheinlichkeit ist ${pct(rVal(p))}. Wie lang muss der Treffer-Abschnitt im Intervall von 0 bis 1 sein?`, `Treffer: Zahl kleiner als ${pd}`,
    [wl("Zuordnung", "Die Länge des Treffer-Abschnitts im Intervall der Länge 1 ist gleich der Wahrscheinlichkeit.", `p=${rTex(p, "dec")}`)]);
  // Liste von 8 Zahlen, eine nahe an der Grenze
  const pv = rVal(p);
  const nums = until(() => {
    const l = Array.from({ length: 8 }, () => randInt(rng, 1, 99) / 100);
    const nearIdx = randInt(rng, 0, 7);
    l[nearIdx] = Math.round((pv + (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 3) / 100) * 100) / 100;
    return l;
  }, (l) => l.every((x) => x > 0 && x < 1 && Math.abs(x - pv) > 1e-9) && new Set(l).size === 8 && (() => { const k = l.filter((x) => x < pv).length; return k >= 2 && k <= 6; })());
  const hits = nums.map((x) => x < pv - 1e-9);
  const k = hits.filter(Boolean).length;
  const rows: Inline[][][] = nums.map((x, i) => [[num2(x)], [{ gap: "select", options: ["ja", "nein"], answer: hits[i] ? 0 : 1, mistakes: [{ option: hits[i] ? 1 : 0, message: hits[i] ? `Die Zahl ${num2(x)} ist kleiner als die Grenze ${pd}.` : `Die Zahl ${num2(x)} ist nicht kleiner als die Grenze ${pd}.` }] } as SelectGap]]);
  const tbl = tableOfRows(["Zufallszahl", "Treffer?"], rows);
  const s2 = step("Entscheide für jede Zufallszahl, ob sie ein Treffer ist (nach der Zuordnung aus Schritt 1).", [...intro, tbl],
    `Vergleiche jede Zahl mit der Grenze aus Schritt 1. Welche liegen knapp darüber oder darunter?`, `${k} Treffer`,
    [wl("Treffer", `Treffer sind die Zahlen kleiner als ${pd}.`, undefined, nums.filter((_, i) => hits[i]).map(num2))]);
  const near = nums.filter((x) => Math.abs(x - pv) <= 0.031 && x > pv - 1e-9);
  const nearBelow = nums.filter((x) => x < pv && pv - x <= 0.031);
  s2.hintRetry = `Die Grenze ist ${pd}. Prüfe bei jeder Zahl, ob sie kleiner als ${pd} ist.`;
  const s3 = step("Wie viele Treffer enthält die Liste?", [tbl.t === "table" ? { ...tbl, rows: nums.map((x, i) => [[num2(x)], [hits[i] ? "Treffer" : "kein Treffer"]]) } as Content : tbl, text("Anzahl: ", nf(k, { unit: "Treffer", width: 4, mistakes: nearBelow.length ? [pm(k - 1, "Prüfe die Zahlen nahe an der Grenze genau.", "Eine Zahl knapp unter der Grenze wurde nicht gezählt.", "Eine Zahl knapp unter der Grenze ist noch ein Treffer.")] : near.length ? [pm(k + 1, "Prüfe die Zahlen nahe an der Grenze genau.", "Eine Zahl knapp über der Grenze wurde mitgezählt.", "Nur Zahlen kleiner als die Grenze sind Treffer.")] : [] }))],
    "Vergleiche jede Zahl mit der Grenze aus Schritt 1: Kleiner als die Grenze heißt Treffer. Zähle die Treffer.", `${k}`,
    [wl("Anzahl", "Die Treffer aus der Liste.", `${k}\\ \\text{Treffer}`)]);
  const s4 = step("Berechne die relative Häufigkeit der Treffer in dieser Liste als Dezimalzahl.", [tbl.t === "table" ? { ...tbl, rows: nums.map((x, i) => [[num2(x)], [hits[i] ? "Treffer" : "kein Treffer"]]) } as Content : tbl, text("Relative Häufigkeit: ", nf(rat(k, 8), { decimal: true, width: 6, mistakes: [pm(k, "Du hast die Anzahl selbst eingetragen. Teile sie durch die Länge der Liste.", "Du hast die Anzahl selbst eingetragen.", "Die relative Häufigkeit ist Anzahl durch Länge der Liste.")] }))],
    "Wie viele Treffer stehen in der Liste, und wie lang ist die Liste?", `${dText(k / 8)}`,
    [wl("Relative Häufigkeit", "Treffer geteilt durch 8 Zahlen.", `h=\\frac{${k}}{8}=${rTex(rat(k, 8), "dec")}`)]);
  void c;
  s4.hintRetry = `Die Liste hat 8 Zahlen. Zähle zuerst die Treffer in der Liste.`;
  return { steps: [s1, s2, s3, s4], context: `real p=${pd}` };
}

const facesText = (a: number, b: number): string => (a === b ? `Die Augenzahl ${a} ist ein Treffer.` : b === a + 1 ? `Die Augenzahlen ${a} und ${b} sind Treffer.` : `Die Augenzahlen ${a} bis ${b} sind Treffer.`);
function zahlL2(rng: Rng): Draft {
  const reroll = rng() < 0.45;
  const c = pick(rng, ZCTX);
  let p: Rat, d: number, m: number;
  let right: string, wrongs: [string, Rat][];
  if (!reroll) {
    d = 6;
    const k = pick(rng, [2, 4, 5]);
    m = k;
    p = rat(k, 6);
    const high = rng() < 0.4;
    const txt = (kk: number): string => (high ? facesText(7 - kk, 6) : facesText(1, kk));
    right = txt(k);
    wrongs = [1, 2, 3, 4, 5].filter((kk) => kk !== k && kk !== 3).map((kk): [string, Rat] => [txt(kk), rat(kk, 6)]);
  } else {
    d = pick(rng, [4, 5]);
    const mm = pick(rng, range(2, d - 1).filter((x) => x * 2 !== d));
    m = mm;
    p = rat(mm, d);
    const txt = (kk: number): string => `Bei einer Zahl über ${d} wird noch einmal gewürfelt. ${facesText(1, kk)}`;
    right = txt(mm);
    const alt = range(1, d - 1).filter((kk) => kk !== mm).map((kk): [string, Rat] => [txt(kk), rat(kk, d)]);
    const noReroll = Math.round(6 * rVal(p));
    wrongs = [...alt, [facesText(1, Math.max(1, noReroll)), rat(Math.max(1, noReroll), 6)]];
  }
  const wr = wrongs.filter(([, q]) => !rEq(q, p));
  const intro: Content[] = [text(`${c.setup(pct(rVal(p)))} Dafür wird ein Würfel benutzt.`)];
  const opts: MOpt[] = [{ text: right, ok: true }, ...sample(rng, wr, 3).map(([t, q]): MOpt => ({ text: t, ok: false, msg: `Damit erhält man die Wahrscheinlichkeit ${rText(q, "frac")}.`, why: `Gesucht ist ${rText(p, "frac")}.`, next: "Wie viele gleich wahrscheinliche Augen sollen Treffer sein?" }))];
  const s1 = step("Welche Zuordnung passt zur Trefferwahrscheinlichkeit?", [...intro, choiceOpts(rng, opts)],
    reroll ? `Bei ${pct(rVal(p))} Trefferwahrscheinlichkeit: Wie viele Augenzahlen bleiben übrig, und wie viele davon sind Treffer?` : `Bei ${pct(rVal(p))} Trefferwahrscheinlichkeit: Wie viele der sechs Augenzahlen müssen Treffer sein?`, right,
    [wl("Zuordnung", reroll ? `Es bleiben ${d} gleich wahrscheinliche Augenzahlen, ${m} davon sind Treffer.` : `${m} von 6 Augenzahlen sind Treffer.`, `p=\\frac{${m}}{${d}}=${rTex(p, "frac")}`)]);
  const list = until(() => ints(rng, 12, 1, 6), (l) => { const h = l.filter((x) => x <= m).length; const v = l.filter((x) => x <= d).length; return reroll ? h >= 2 && h < v && v >= 7 && v < 12 : h >= 2 && h <= 10; });
  const hitsN = list.filter((x) => x <= m).length;
  const valid = list.filter((x) => x <= d).length;
  const listTxt = list.join(", ");
  const info = reroll ? ` Würfe über ${d} werden nicht gewertet (es wird wiederholt).` : "";
  const s2 = step("Wie viele Treffer enthält diese Liste von 12 Würfen? Benutze die Zuordnung aus Schritt 1.", [text(`Würfe: ${listTxt}.${info}`), text("Anzahl: ", nf(hitsN, { unit: "Treffer", width: 4, mistakes: reroll && valid !== hitsN ? [pm(valid, "Zähle nur die Zahlen, die Treffer sind.", "Du hast alle gültigen Würfe gezählt.", "Treffer sind nur die Zahlen der Zuordnung.")] : [] }))],
    "In der Liste stehen 12 Würfe. Wie viele erfüllen die Zuordnung aus Schritt 1?", `${hitsN} Treffer`,
    [wl("Treffer", `Treffer sind die Zahlen von 1 bis ${m}.`, undefined, [list.filter((x) => x <= m).join(", ")])]);
  if (reroll) {
    const frac = rat(hitsN, valid);
    if (frac.d === 1) return zahlL2(rng);
    const s3 = step("Berechne den Anteil der Treffer unter den gültigen Würfen der Liste als Bruch.", [text(`Würfe: ${listTxt}.${info}`), text("Anteil: ", bf(frac, [[rat(hitsN, 12), "Die Würfe über " + d + " zählen nicht mit; teile durch die Zahl der gültigen Würfe."]]))],
      "Wie viele der 12 Würfe sind gültig?", `${rText(frac, "frac")}`,
      [wl("Gültige Würfe", `${valid} Würfe sind höchstens ${d}.`, `h=\\frac{${hitsN}}{${valid}}=${rTex(frac, "frac")}`)]);
    return { steps: [s1, s2, s3], context: `wuerfel nachwuerfeln ${rText(p, "frac")}` };
  }
  const frac = rat(hitsN, 12);
  if (frac.d === 1) return zahlL2(rng);
  const s3 = step("Berechne die relative Häufigkeit der Treffer als Bruch.", [text(`Würfe: ${listTxt}.`), text("Relative Häufigkeit: ", bf(frac, [[rat(hitsN, 6), "Die Liste hat 12 Würfe, nicht 6."]]))],
    "Wie viele Treffer enthält die Liste, und wie viele Würfe sind es?", `${rText(frac, "frac")}`,
    [wl("Relative Häufigkeit", "Treffer durch 12 Würfe.", `h=\\frac{${hitsN}}{12}=${rTex(frac, "frac")}`)]);
  return { steps: [s1, s2, s3], context: `wuerfel ${rText(p, "frac")}` };
}

function zahlL3(rng: Rng): Draft {
  const N = pick(rng, [10, 20, 50, 100]);
  const k = until(() => randInt(rng, Math.max(2, Math.round(N * 0.1)), Math.round(N * 0.9)), (x) => x * 2 !== N && x < N);
  const p = rat(k, N);
  const c = pick(rng, ZCTX);
  const intro: Content[] = [text(`${c.setup(pct(rVal(p)))} Dafür werden ganze Zufallszahlen von 1 bis ${N} benutzt, alle gleich wahrscheinlich.`)];
  const rng2 = (a: number, b: number): string => (a === b ? `Die Zahl ${a}` : `Die Zahlen ${a} bis ${b}`);
  const verb = (a: number, b: number): string => `${rng2(a, b)} ${a === b ? "ist ein Treffer" : "sind Treffer"}.`;
  const wrongKs = [k - 1, k + 1, k - 2, k + 2].filter((x) => x >= 2 && x < N);
  const pc = Math.round(rVal(p) * 100);
  const opts: MOpt[] = [
    { text: verb(1, k), ok: true },
    ...sample(rng, wrongKs, 2).map((kk): MOpt => ({ text: verb(1, kk), ok: false, msg: `Das sind ${kk} von ${N} Zahlen, also ${dec(rat(kk, N))}.`, why: `Gesucht sind ${k} von ${N} Zahlen.`, next: `Wie viele der ${N} Zahlen sollen Treffer sein?` })),
    ...(pc !== k ? [{ text: verb(1, pc), ok: false, msg: pc > N ? `Die Zufallszahlen gehen nur bis ${N}.` : `Das sind ${pc} von ${N} Zahlen, also ${dec(rat(pc, N))}.`, why: "Der Prozentwert ist nicht die Anzahl der Zahlen.", next: `Wie viele der ${N} Zahlen sollen Treffer sein?` } as MOpt] : [{ text: verb(k, N - 1 > k ? N - 1 : N), ok: false, msg: "Dieser Bereich hat eine andere Länge.", why: `Gesucht sind ${k} von ${N} Zahlen.`, next: "Zähle die Zahlen des Bereichs." } as MOpt]),
  ];
  const s1 = step("Welche Zuordnung passt zur Trefferwahrscheinlichkeit?", [...intro, choiceOpts(rng, opts)],
    `Wie viele der ${N} Zahlen sollen Treffer sein?`, verb(1, k),
    [wl("Zuordnung", `${k} von ${N} Zahlen sind Treffer.`, `p=\\frac{${k}}{${N}}=${rTex(p, "dec")}`)]);
  const j = pick(rng, wrongKs);
  const s2 = step(`Ein Kind ordnet den Zahlen 1 bis ${j} Treffer zu. Welche Trefferwahrscheinlichkeit simuliert es damit? Gib sie als Dezimalzahl an.`, [...intro, text("Wahrscheinlichkeit: ", nf(rat(j, N), { decimal: true, width: 6, mistakes: [pm(rVal(p), "Das ist die gewünschte Wahrscheinlichkeit, nicht die des Kindes.", "Du hast die Zuordnung aus Schritt 1 genommen.", `Zähle, wie viele Zahlen das Kind zuordnet.`)] }))],
    `Wie viele der ${N} Zahlen sind bei diesem Kind Treffer?`, `${dec(rat(j, N))}`,
    [wl("Simulierte Wahrscheinlichkeit", `${j} von ${N} Zahlen.`, `p'=\\frac{${j}}{${N}}=${rTex(rat(j, N), "dec")}`)]);
  const list = until(() => ints(rng, 20, 1, N), (l) => { const h = l.filter((x) => x <= k).length; return h >= 3 && h <= 15; });
  const h = list.filter((x) => x <= k).length;
  const rows: Inline[][][] = [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3].map((cc) => [String(list[r * 4 + cc])]));
  const boundary = list.filter((x) => x === k + 1 || x === k).length;
  const s3 = step(`Wie viele der 20 Zufallszahlen sind Treffer? Benutze die Zuordnung aus Schritt 1.`, [tableOfRows(null, rows), text("Anzahl: ", nf(h, { unit: "Treffer", width: 4, mistakes: boundary ? [pm(list.filter((x) => x < k).length, `Die Zahl ${k} gehört noch zu den Treffern.`, "Die Grenze wurde nicht mitgezählt.", "Treffer sind die Zahlen von 1 bis " + k + " einschließlich.")].filter((m) => m.value !== h) : [] }))],
    "Die Tafel zeigt 20 Zahlen. Welche liegen höchstens bei der Grenze aus Schritt 1?", `${h} Treffer`,
    [wl("Treffer", `Treffer sind die Zahlen von 1 bis ${k}.`, undefined, [list.filter((x) => x <= k).join(", ")])]);
  return { steps: [s1, s2, s3], context: `ganz N=${N}` };
}
export const zufallszahlenBlock = blk("simul-zufallszahlen", (level, rng) => (level === 1 ? zahlL1(rng) : level === 2 ? zahlL2(rng) : zahlL3(rng)));

// ===========================================================================
// simul-plan

/** Mengen von Augenzahlen als Text */
const faceSet = (s: number[]): string => {
  const a = [...s].sort((x, y) => x - y);
  if (a.length === 1) return `die ${a[0]}`;
  const contiguous = a.every((v, i) => i === 0 || v === a[i - 1] + 1);
  if (a.length === 3 && a.join() === "2,4,6") return "gerade Augenzahlen";
  if (a.length === 3 && a.join() === "1,3,5") return "ungerade Augenzahlen";
  if (contiguous) return a.length === 2 ? `${a[0]} und ${a[1]}` : `${a[0]} bis ${a[a.length - 1]}`;
  return a.join(", ");
};
interface P1 { p: Rat; scene: string; hit: string }
const P1S: P1[] = [
  { p: rat(1, 2), scene: "Ein Münzwurf (Wappen oder Zahl) soll mit einem Würfel nachgebildet werden. Wappen ist der Treffer.", hit: "Wappen" },
  { p: rat(1, 3), scene: "Ein Glücksrad hat drei gleich große Sektoren (rot, grün, blau) und soll mit einem Würfel nachgebildet werden. „rot“ ist der Treffer.", hit: "rot" },
  { p: rat(2, 3), scene: "Ein Spiel wird mit der Wahrscheinlichkeit 2/3 gewonnen. Es soll mit einem Würfel nachgebildet werden. Ein Gewinn ist der Treffer.", hit: "Gewinn" },
  { p: rat(5, 6), scene: "Ein Zug ist an fünf von sechs Tagen pünktlich. Das soll mit einem Würfel nachgebildet werden. „pünktlich“ ist der Treffer.", hit: "pünktlich" },
  { p: rat(1, 6), scene: "Ein Los gewinnt mit der Wahrscheinlichkeit 1/6. Das soll mit einem Würfel nachgebildet werden. Ein Gewinn ist der Treffer.", hit: "Gewinn" },
];
function planL1(rng: Rng): Draft {
  const sc = pick(rng, P1S);
  const n = sc.p.n * (6 / sc.p.d);
  const faces = range(1, 6);
  const pickFaces = (size: number): number[] => {
    const forms: number[][] = [];
    for (let a = 1; a + size - 1 <= 6; a++) forms.push(range(a, a + size - 1));
    if (size === 3) forms.push([2, 4, 6], [1, 3, 5]);
    return pick(rng, forms);
  };
  const rightSet = pickFaces(n);
  const sizes = shuffle(rng, [1, 2, 3, 4, 5].filter((x) => x !== n)).slice(0, 3);
  const opts: MOpt[] = [{ text: `Treffer sind ${faceSet(rightSet)}.`, ok: true },
    ...sizes.map((sz): MOpt => { const s = pickFaces(sz); return { text: `Treffer sind ${faceSet(s)}.`, ok: false, msg: `Damit erhält man die Wahrscheinlichkeit ${sz}/6.`, why: `Gesucht ist ${rText(sc.p, "frac")}.`, next: "Wie viele der sechs Augenzahlen müssen Treffer sein?" }; })];
  void faces;
  const intro: Content[] = [text(sc.scene)];
  const s1 = step("Wie kann man den Vorgang mit dem Würfel nachbilden? Wähle die passende Zuordnung.", [...intro, choiceOpts(rng, opts)],
    `Beim Treffer „${sc.hit}“: Wie viele der sechs Augenzahlen müssen Treffer sein?`, `Treffer: ${faceSet(rightSet)}`,
    [wl("Zuordnung", `${n} von 6 Augenzahlen sind Treffer.`, `p=\\frac{${n}}{6}=${rTex(sc.p, "frac")}`)]);
  const cards = ["Würfel werfen", "der Augenzahl „Treffer“ oder „kein Treffer“ zuordnen", "Treffer zählen", "relative Häufigkeit berechnen"];
  const order = notSorted(rng, 4);
  const sortC: Content = { t: "sort", items: order.map((i) => cards[i]), answer: [0, 1, 2, 3].map((i) => order.indexOf(i)), direction: "Der Ablauf einer Simulation von oben (zuerst) nach unten (zuletzt)." };
  const s2 = step("Bringe den Ablauf der Simulation in die richtige Reihenfolge.", [...intro, sortC],
    "Bevor du zählen kannst: Was muss für die sechs Augenzahlen festgelegt sein?", "Würfeln, zuordnen, zählen, relative Häufigkeit.",
    [wl("Ablauf", "Zuerst entsteht ein Ergebnis, dann wird es eingeordnet, danach gezählt und zuletzt ausgewertet.", undefined, cards.map((c, i) => `${i + 1}. ${c}`))]);
  const nn = pick(rng, [12, 24, 30, 60, 120]);
  const exp = (nn * sc.p.n) / sc.p.d;
  const s3 = step(`Der Würfel wird ${nn}-mal geworfen. Wie viele Treffer erwartest du ungefähr?`, [...intro, text("Erwartete Trefferzahl: ", nf(exp, { unit: "Treffer", width: 4, mistakes: [pm(nn - exp, "Das ist die erwartete Zahl der Nicht-Treffer.", "Du hast mit dem Gegenereignis gerechnet.", "Rechne mit der Trefferwahrscheinlichkeit.", 0, "Multipliziere die Zahl der Würfe mit der Trefferwahrscheinlichkeit.")] }))],
    `Bei ${nn} Würfen und der Trefferwahrscheinlichkeit ${rText(sc.p, "frac")}: Wie viele Treffer erwartest du?`, `${exp} Treffer – ${nn} · ${rText(sc.p, "frac")}`,
    [wl("Erwartung", "Würfe mal Wahrscheinlichkeit.", `${nn}\\cdot ${rTex(sc.p, "frac")}=${exp}`)]);
  return { steps: [s1, s2, s3], context: `plan1 ${rText(sc.p, "frac")}` };
}

interface P2 { scene: (p: string) => string; hit: string; atom: string }
const P2S: P2[] = [
  { scene: (p) => `Eine Korbwerferin trifft jeden Freiwurf mit der Wahrscheinlichkeit ${p}.`, hit: "ein Korb", atom: "Wurf" },
  { scene: (p) => `Ein Impfstoff schützt mit der Wahrscheinlichkeit ${p}.`, hit: "eine geschützte Person", atom: "Impfung" },
  { scene: (p) => `Ein Sensor meldet eine Störung mit der Wahrscheinlichkeit ${p} richtig.`, hit: "eine richtige Meldung", atom: "Störung" },
  { scene: (p) => `Eine befragte Person stimmt mit der Wahrscheinlichkeit ${p} zu.`, hit: "eine Zustimmung", atom: "Befragung" },
  { scene: (p) => `Eine Lieferung kommt mit der Wahrscheinlichkeit ${p} pünktlich an.`, hit: "eine pünktliche Lieferung", atom: "Lieferung" },
  { scene: (p) => `An einem Tag scheint mit der Wahrscheinlichkeit ${p} die Sonne.`, hit: "ein sonniger Tag", atom: "Tag" },
];
const PCT_GRID: { pc: number; M: number; k: number }[] = [{ pc: 60, M: 5, k: 3 }, { pc: 70, M: 10, k: 7 }, { pc: 75, M: 4, k: 3 }, { pc: 80, M: 5, k: 4 }, { pc: 90, M: 10, k: 9 }, { pc: 85, M: 20, k: 17 }, { pc: 65, M: 20, k: 13 }, { pc: 40, M: 5, k: 2 }];
const zText = (M: number, k: number): string => `Zufallszahlen von 1 bis ${M}: ${k === 1 ? "die 1 ist ein Treffer" : k === 2 ? "1 und 2 sind Treffer" : `1 bis ${k} sind Treffer`}.`;
function planL2(rng: Rng): Draft {
  const sc = pick(rng, P2S);
  const g = pick(rng, PCT_GRID);
  const p = g.pc / 100;
  const intro: Content[] = [text(`${sc.scene(`${g.pc} %`)} Die Abläufe sollen simuliert werden. Als Treffer zählt ${sc.hit}.`)];
  const right = zText(g.M, g.k);
  const wrongsAll: { t: string; q: number }[] = [];
  for (const kk of [g.k - 1, g.k + 1, g.k + 2, g.k - 2]) if (kk >= 1 && kk < g.M) wrongsAll.push({ t: zText(g.M, kk), q: kk / g.M });
  for (const M2 of [10, 20, 8, 5, 4, 100]) { if (M2 === g.M) continue; for (const kk of [Math.round(p * M2) + 1, Math.round(p * M2) - 1]) if (kk >= 1 && kk < M2 && Math.abs(kk / M2 - p) > 1e-9) wrongsAll.push({ t: zText(M2, kk), q: kk / M2 }); }
  const uniq = [...new Map(wrongsAll.map((w) => [w.t, w])).values()];
  const opts: MOpt[] = [{ text: right, ok: true }, ...sample(rng, uniq, 3).map((w): MOpt => ({ text: w.t, ok: false, msg: `Damit erhält man die Wahrscheinlichkeit ${dText(Math.round(w.q * 1000) / 1000)}.`, why: `Gesucht ist ${dText(p)}.`, next: "Welcher Anteil der Zufallszahlen soll Treffer sein?" }))];
  const s1 = step("Welches Zufallsgerät mit welcher Zuordnung passt zur Trefferwahrscheinlichkeit?", [...intro, choiceOpts(rng, opts)],
    `${g.pc} % von ${g.M}: Wie viele der Zahlen 1 bis ${g.M} müssen Treffer sein?`, right,
    [wl("Zuordnung", `${g.k} von ${g.M} Zahlen sind Treffer.`, `p=\\frac{${g.k}}{${g.M}}=${dTex2(p)}`)]);
  const reps = pick(rng, [100, 200, 500]);
  const cards = ["die Zuordnung von Zufallszahlen zu „Treffer“ und „kein Treffer“ festlegen", `${grp(reps)} Zufallszahlen erzeugen`, "jede Zufallszahl als Treffer oder kein Treffer einordnen", "die Treffer zählen", `die Trefferzahl durch ${grp(reps)} teilen`];
  const order = notSorted(rng, 5);
  const sortC: Content = { t: "sort", items: order.map((i) => cards[i]), answer: [0, 1, 2, 3, 4].map((i) => order.indexOf(i)), direction: "Der Ablauf einer Simulation von oben (zuerst) nach unten (zuletzt)." };
  const s2 = step(`Die Simulation soll mit ${grp(reps)} Wiederholungen laufen. Bringe den Ablauf in die richtige Reihenfolge.`, [...intro, sortC],
    `Bevor die ${grp(reps)} Zahlen entstehen: Was muss für sie festgelegt sein?`, "Festlegen, erzeugen, einordnen, zählen, relative Häufigkeit.",
    [wl("Ablauf", "Erst Zuordnung, dann erzeugen, einordnen, zählen und zuletzt die relative Häufigkeit bilden.", undefined, cards.map((c, i) => `${i + 1}. ${c}`))]);
  // Plan mit 1–2 Fehlern
  const errKinds = shuffle(rng, ["zuordnung", "zaehlen", "anzahl"]).slice(0, rng() < 0.5 ? 1 : 2);
  const kBad = until(() => g.k + pick(rng, [-2, -1, 1, 2]), (x) => x >= 1 && x < g.M);
  const nPlan = errKinds.includes("anzahl") ? pick(rng, [10, 20, 30]) : reps;
  const plan = `Plan: Erzeuge ${grp(nPlan)} Zufallszahlen von 1 bis ${g.M}. Zuordnung: ${(() => { const kk = errKinds.includes("zuordnung") ? kBad : g.k; return kk === 1 ? "die 1 ist ein Treffer" : kk === 2 ? "1 und 2 sind Treffer" : `1 bis ${kk} sind Treffer`; })()}. Zähle ${errKinds.includes("zaehlen") ? "die Fälle ohne Treffer" : "die Treffer"}. Teile durch ${grp(nPlan)}.`;
  const claims: (MOpt & { planWhy?: string })[] = [
    { text: `Die Zuordnung passt nicht zu ${g.pc} %.`, ok: errKinds.includes("zuordnung"), msg: "Prüfe, wie viele der Zufallszahlen Treffer sind und wie viele insgesamt erzeugt werden.", why: "Die Zuordnung ist richtig.", next: "Vergleiche den Anteil der Treffer-Zahlen mit der Wahrscheinlichkeit.", planWhy: `Im Plan sind ${kBad} von ${g.M} Zahlen Treffer; verlangt sind ${g.k} von ${g.M} (${g.pc} %).` },
    { text: `Es werden nicht die Treffer gezählt.`, ok: errKinds.includes("zaehlen"), msg: "Es wird das Richtige gezählt.", why: "Gezählt wird, was zur relativen Häufigkeit der Treffer gehört.", next: "Was wird in dem Plan gezählt?", planWhy: "Der Plan zählt die Fälle ohne Treffer; die relative Häufigkeit bezieht sich aber auf die Treffer." },
    { text: `${grp(nPlan)} Wiederholungen sind für ein verlässliches Ergebnis zu wenig.`, ok: errKinds.includes("anzahl"), msg: `${grp(nPlan)} Wiederholungen reichen für ein brauchbares Ergebnis.`, why: "Die Zahl der Wiederholungen ist ausreichend.", next: "Wie stark schwankt die relative Häufigkeit bei so vielen Wiederholungen?", planWhy: `Bei nur ${grp(nPlan)} Wiederholungen schwankt die relative Häufigkeit noch stark.` },
    { text: `Die Zufallszahlen müssten bei 0 beginnen.`, ok: false, msg: "Die Zufallszahlen können bei 1 beginnen; wichtig ist nur die passende Zuordnung.", why: "Der Beginn bei 1 ist kein Fehler.", next: "Prüfe Zuordnung, Zählregel und Zahl der Wiederholungen einzeln." },
  ];
  const all = shuffle(rng, claims);
  const choice: Content = { t: "choice", multiple: true, options: all.map((o) => o.text), answer: all.flatMap((o, i) => (o.ok ? [i] : [])), mistakes: all.map((o, i) => (o.ok ? { option: i, message: "Dieser Fehler steckt im Plan: Prüfe die Zuordnung, Zählregel und Zahl der Wiederholungen.", why: o.planWhy ?? "Du hast diesen Fehler nicht angekreuzt." } : { option: i, message: o.msg!, why: o.why!, next: o.next! })) };
  const s3 = step("Welche Fehler enthält dieser Plan?", [...intro, text(plan), choice],
    `Vergleiche den Plan mit ${g.pc} % Trefferwahrscheinlichkeit und mit ${grp(reps)} Wiederholungen. Stimmen Zuordnung, Zählregel und Zahl der Wiederholungen?`, `Fehler: ${errKinds.join(", ")}`,
    [wl("Prüfung", "Zuordnung, Zählregel, Wiederholungen einzeln prüfen.", undefined, errKinds.map((e) => (e === "zuordnung" ? "Zuordnung passt nicht zur Wahrscheinlichkeit" : e === "zaehlen" ? "Es wird das Falsche gezählt" : "Zu wenige Wiederholungen")))]);
  s3.hintRetry = `Vergleiche die ${g.M} Zahlen mit der Trefferzahl ${g.k}. Prüfe dann die Zahl der Wiederholungen.`;
  return { steps: [s1, s2, s3], context: `plan2 ${sc.atom}` };
}
const dTex2 = (v: number): string => dText(v).replace(",", "{,}");

interface P3 { id: string; scene: (m: number, ev: string) => string; right: string; wrongs: string[]; person: string; events: { text: string; short: string }[]; ms: number[]; complex?: boolean }
const EV3 = [
  { text: "Wie oft sind mindestens zwei Treffer dabei?", short: "mindestens zwei Treffer" },
  { text: "Wie oft ist höchstens ein Treffer dabei?", short: "höchstens ein Treffer" },
  { text: "Wie oft sind genau zwei Treffer dabei?", short: "genau zwei Treffer" },
];
const P3S: P3[] = [
  { id: "partei", scene: (m, ev) => `Eine Partei erhält ein Drittel der Stimmen. ${m} zufällig ausgewählte Personen werden befragt. ${ev}`, right: "Würfel: 1 und 2 bedeuten „Partei gewählt“.", wrongs: ["Würfel: 1 bis 3 bedeuten „Partei gewählt“.", "Würfel: nur die 1 bedeutet „Partei gewählt“.", "Würfel: 1 bis 4 bedeuten „Partei gewählt“."], person: "Befragung", events: EV3, ms: [3, 4, 5] },
  { id: "freiwurf", scene: (m, ev) => `Ein Basketballspieler trifft jeden Freiwurf mit der Wahrscheinlichkeit 3/4. Er wirft ${m}-mal. ${ev}`, right: "Zufallszahlen von 1 bis 4: 1 bis 3 bedeuten „Treffer“.", wrongs: ["Zufallszahlen von 1 bis 4: 1 und 2 bedeuten „Treffer“.", "Zufallszahlen von 1 bis 5: 1 bis 3 bedeuten „Treffer“.", "Zufallszahlen von 1 bis 4: nur die 1 bedeutet „Treffer“."], person: "Serie", events: EV3, ms: [3, 4, 5, 6] },
  { id: "umfrage", scene: (m, ev) => `Bei einer Umfrage stimmen 40 % der Personen einem Vorschlag zu. ${m} zufällig ausgewählte Personen werden befragt. ${ev}`, right: "Zufallszahlen von 1 bis 5: 1 und 2 bedeuten „Zustimmung“.", wrongs: ["Zufallszahlen von 1 bis 5: 1 bis 3 bedeuten „Zustimmung“.", "Zufallszahlen von 1 bis 4: 1 und 2 bedeuten „Zustimmung“.", "Zufallszahlen von 1 bis 5: nur die 1 bedeutet „Zustimmung“."], person: "Umfrage", events: EV3.map((e) => ({ ...e, text: e.text.replace("Treffer", "Zustimmungen") })), ms: [3, 5, 6, 8] },
  { id: "keimung", scene: (m, ev) => `Ein Samenkorn keimt mit der Wahrscheinlichkeit 0,8. Es werden ${m} Samenkörner ausgesät. ${ev}`, right: "Zufallszahlen von 1 bis 5: 1 bis 4 bedeuten „keimt“.", wrongs: ["Zufallszahlen von 1 bis 5: 1 bis 3 bedeuten „keimt“.", "Zufallszahlen von 1 bis 10: 1 bis 9 bedeuten „keimt“.", "Zufallszahlen von 1 bis 8: 1 bis 6 bedeuten „keimt“."], person: "Aussaat", events: EV3.map((e) => ({ ...e, text: e.text.replace("Treffer", "Keimlinge") })), ms: [3, 4, 5, 6] },
  { id: "ueberbuchung", scene: (m) => `Eine Fluggesellschaft verkauft ${m} Tickets für 100 Plätze. Jede Person erscheint mit der Wahrscheinlichkeit 0,92 zum Flug. Wie oft erscheinen mehr als 100 Personen?`, right: "Zufallszahlen von 1 bis 100: 1 bis 92 bedeuten „erscheint“.", wrongs: ["Zufallszahlen von 1 bis 100: 1 bis 8 bedeuten „erscheint“.", "Zufallszahlen von 1 bis 100: 1 bis 90 bedeuten „erscheint“.", "Zufallszahlen von 1 bis 10: 1 bis 9 bedeuten „erscheint“."], person: "Flug", events: [{ text: "", short: "mehr als 100 Personen erscheinen" }], ms: [104, 105, 108, 110, 112], complex: true },
];
const P3_EINZEL: Record<string, { p: string; label: string }> = {
  partei: { p: "1/3", label: "Partei gewählt" },
  freiwurf: { p: "3/4", label: "Treffer" },
  umfrage: { p: "40 %", label: "Zustimmung" },
  keimung: { p: "0,8", label: "keimt" },
  ueberbuchung: { p: "0,92", label: "erscheint" },
};
function planL3(rng: Rng): Draft {
  const sc = until(() => pick(rng, P3S), (x) => (x.complex ? rng() < 0.4 : true));
  const m = pick(rng, sc.ms);
  const ev = pick(rng, sc.events);
  const intro: Content[] = [text(`${sc.scene(m, ev.text)} Das soll durch eine Simulation geschätzt werden.`)];
  const opts: MOpt[] = [{ text: sc.right, ok: true }, ...sc.wrongs.map((w): MOpt => ({ text: w, ok: false, msg: "Mit dieser Zuordnung passt die Trefferwahrscheinlichkeit nicht.", why: "Der Anteil der Treffer-Zahlen muss gleich der gegebenen Wahrscheinlichkeit sein.", next: "Welcher Anteil der Zufallszahlen soll Treffer sein?" }))];
  const s1 = step("Wie kann man eine einzelne Person oder einen einzelnen Versuch simulieren?", [...intro, choiceOpts(rng, opts)],
    `Ein einzelner Versuch hat die Wahrscheinlichkeit ${P3_EINZEL[sc.id].p} für „${P3_EINZEL[sc.id].label}“. Welcher Anteil der Zufallszahlen soll dann dafür stehen?`, sc.right,
    [wl("Zuordnung", "Der Anteil der Treffer-Zahlen ist gleich der Wahrscheinlichkeit.")]);
  const reps = pick(rng, [200, 500, 1000, 2000]);
  const cards = [`pro ${sc.person} ${m} Zufallszahlen erzeugen`, `zählen, ob ${ev.short} sind`.replace(" sind", sc.complex ? "" : " dabei sind").replace("zählen, ob mehr als 100 Personen erscheinen", "zählen, ob mehr als 100 Personen erscheinen"), `das ${grp(reps)}-mal wiederholen`, `die relative Häufigkeit der Durchgänge bilden, bei denen das eintritt`];
  const order = notSorted(rng, 4);
  const sortC: Content = { t: "sort", items: order.map((i) => cards[i]), answer: [0, 1, 2, 3].map((i) => order.indexOf(i)), direction: "Der Ablauf von oben (zuerst) nach unten (zuletzt)." };
  const s2 = step("Bringe den Ablauf der Simulation in die richtige Reihenfolge.", [...intro, sortC],
    `Wie viele Zufallszahlen braucht ein Durchgang bei ${m} Versuchen?`, "Ein Durchgang, zählen, wiederholen, relative Häufigkeit.",
    [wl("Ablauf", "Erst ein vollständiger Durchgang, dann Wiederholung und Auswertung.", undefined, cards.map((c, i) => `${i + 1}. ${c}`))]);
  const total = m * reps;
  const s3 = step(`Wie viele Zufallszahlen werden insgesamt erzeugt, wenn der Durchgang ${grp(reps)}-mal läuft?`, [...intro, text("Anzahl: ", nf(total, { unit: "Zufallszahlen", width: 7, mistakes: [pm(reps, `Pro Durchgang brauchst du ${m} Zufallszahlen.`, "Du hast nur die Zahl der Durchgänge angegeben.", "Pro Durchgang entstehen mehrere Zufallszahlen.", 0, "Multipliziere die Zufallszahlen je Durchgang mit der Zahl der Durchgänge.")] }))],
    `Ein Durchgang hat ${m} Zufallszahlen, und es gibt ${grp(reps)} Durchgänge. Wie viele Zahlen entstehen insgesamt?`, `${total}`,
    [wl("Gesamtzahl", "Je Durchgang und Wiederholung.", `${m}\\cdot ${reps}=${total}`)]);
  const cx = sc.complex || m >= 4;
  const oR = cx
    ? "Die exakte Rechnung mit allen Pfaden wäre zu aufwendig."
    : "Hier könnte man mit dem Baum auch exakt rechnen; die Simulation liefert einen Schätzwert.";
  const wr = cx
    ? ["Eine Simulation liefert immer das exakte Ergebnis, daher simuliert man.", "Eine Simulation ist immer genauer als eine Rechnung.", "Bei so vielen Personen ist keine Wahrscheinlichkeit definiert."]
    : ["Eine Simulation liefert immer das exakte Ergebnis, daher ist sie besser.", "Hier ist keine Rechnung möglich, also bleibt nur die Simulation.", "Eine Simulation ist immer genauer als eine Rechnung, deshalb wählt man sie."];
  const s4 = step("Warum simuliert man hier?", [...intro, choiceOpts(rng, [{ text: oR, ok: true }, ...wr.map((w): MOpt => ({ text: w, ok: false, msg: "Eine Simulation liefert nur einen Schätzwert und ersetzt die Rechnung nicht immer.", why: "Das Ergebnis einer Simulation schwankt von Durchlauf zu Durchlauf.", next: "Was liefert eine Simulation: einen Schätzwert oder den exakten Wert?" }))])],
    "Wäre die exakte Rechnung mit dem Baum hier noch überschaubar, oder wird sie zu aufwendig?", oR,
    [wl("Begründung", cx ? "Bei so vielen Stufen lohnt sich die Simulation." : "Rechnen wäre möglich, die Simulation gibt eine Näherung.")]);
  s4.hintRetry = `Bei ${m} Versuchen hat der Baum 2^${m}${m <= 10 ? ` = ${2 ** m}` : ""} Pfade. Prüfe, ob eine exakte Rechnung noch schnell geht.`;
  return { steps: [s1, s2, s3, s4], context: `plan3 ${sc.id}` };
}
export const planBlock = blk("simul-plan", (level, rng) => (level === 1 ? planL1(rng) : level === 2 ? planL2(rng) : planL3(rng)));

// ===========================================================================
// simul-ergebnis-eintragen

const sumN = (o: number[]): number => o.reduce((a, b) => a + b, 0);
const outsOf = (k: number, m: number): number[][] => { let out: number[][] = [[]]; for (let i = 0; i < k; i++) out = out.flatMap((o) => range(1, m).map((v) => [...o, v])); return out; };
interface Sim { k: number; m: number; text: string; f: (o: number[]) => boolean; errs: ((o: number[]) => boolean)[]; kind: string }
const SIMS2: Sim[] = [
  { k: 2, m: 6, kind: "ge8", text: "die Augensumme mindestens 8 ist", f: (o) => sumN(o) >= 8, errs: [(o) => sumN(o) > 8, (o) => sumN(o) === 8] },
  { k: 2, m: 6, kind: "ge9", text: "die Augensumme mindestens 9 ist", f: (o) => sumN(o) >= 9, errs: [(o) => sumN(o) > 9, (o) => sumN(o) === 9] },
  { k: 2, m: 6, kind: "ge10", text: "die Augensumme mindestens 10 ist", f: (o) => sumN(o) >= 10, errs: [(o) => sumN(o) > 10, (o) => sumN(o) === 10] },
  { k: 2, m: 6, kind: "pasch", text: "beide Würfel dieselbe Zahl zeigen", f: (o) => o[0] === o[1], errs: [(o) => o[0] === 6 && o[1] === 6] },
  { k: 2, m: 6, kind: "diff3", text: "sich die beiden Zahlen um mindestens 3 unterscheiden", f: (o) => Math.abs(o[0] - o[1]) >= 3, errs: [(o) => Math.abs(o[0] - o[1]) >= 4] },
  { k: 2, m: 6, kind: "sechs", text: "mindestens eine 6 dabei ist", f: (o) => o[0] === 6 || o[1] === 6, errs: [(o) => o[0] === 6 && o[1] === 6, (o) => (o[0] === 6) !== (o[1] === 6)] },
  { k: 2, m: 6, kind: "le5", text: "die Augensumme höchstens 5 ist", f: (o) => sumN(o) <= 5, errs: [(o) => sumN(o) < 5, (o) => sumN(o) === 5] },
  { k: 2, m: 6, kind: "eq7", text: "die Augensumme genau 7 ist", f: (o) => sumN(o) === 7, errs: [(o) => sumN(o) >= 7, (o) => sumN(o) === 8] },
  { k: 2, m: 6, kind: "min3", text: "die kleinere der beiden Zahlen mindestens 3 ist", f: (o) => Math.min(...o) >= 3, errs: [(o) => Math.min(...o) >= 4, (o) => Math.max(...o) >= 3] },
  { k: 2, m: 6, kind: "diff1", text: "sich die beiden Zahlen um genau 1 unterscheiden", f: (o) => Math.abs(o[0] - o[1]) === 1, errs: [(o) => Math.abs(o[0] - o[1]) === 2, (o) => Math.abs(o[0] - o[1]) <= 1] },
  { k: 2, m: 4, kind: "v-versch", text: "die beiden Vierseitwürfel verschiedene Zahlen zeigen", f: (o) => o[0] !== o[1], errs: [(o) => o[0] < o[1]] },
  { k: 2, m: 4, kind: "v-le4", text: "die Augensumme höchstens 4 ist", f: (o) => sumN(o) <= 4, errs: [(o) => sumN(o) < 4, (o) => sumN(o) === 4] },
  { k: 2, m: 4, kind: "v-gleich", text: "beide Vierseitwürfel dieselbe Zahl zeigen", f: (o) => o[0] === o[1], errs: [(o) => o[0] === 4 && o[1] === 4] },
  { k: 2, m: 4, kind: "v-ge6", text: "die Augensumme mindestens 6 ist", f: (o) => sumN(o) >= 6, errs: [(o) => sumN(o) > 6, (o) => sumN(o) === 6] },
];
const SIMS3: Sim[] = [
  { k: 3, m: 6, kind: "ge12", text: "die Augensumme mindestens 12 ist", f: (o) => sumN(o) >= 12, errs: [(o) => sumN(o) > 12, (o) => sumN(o) === 12] },
  { k: 3, m: 6, kind: "le8", text: "die Augensumme höchstens 8 ist", f: (o) => sumN(o) <= 8, errs: [(o) => sumN(o) < 8, (o) => sumN(o) === 8] },
  { k: 3, m: 6, kind: "eq10", text: "die Augensumme genau 10 ist", f: (o) => sumN(o) === 10, errs: [(o) => sumN(o) === 11, (o) => sumN(o) >= 10] },
  { k: 3, m: 6, kind: "versch", text: "alle drei Zahlen verschieden sind", f: (o) => new Set(o).size === 3, errs: [(o) => new Set(o).size >= 2] },
  { k: 3, m: 6, kind: "sechs", text: "mindestens eine 6 dabei ist", f: (o) => o.includes(6), errs: [(o) => o.filter((v) => v === 6).length >= 2] },
  { k: 3, m: 6, kind: "ge13", text: "die Augensumme mindestens 13 ist", f: (o) => sumN(o) >= 13, errs: [(o) => sumN(o) > 13, (o) => sumN(o) === 13] },
  { k: 3, m: 6, kind: "eq9", text: "die Augensumme genau 9 ist", f: (o) => sumN(o) === 9, errs: [(o) => sumN(o) === 10, (o) => sumN(o) >= 9] },
  { k: 3, m: 6, kind: "zwei", text: "genau zwei Zahlen gleich sind", f: (o) => new Set(o).size === 2, errs: [(o) => new Set(o).size === 3, (o) => new Set(o).size <= 2] },
  { k: 3, m: 6, kind: "min", text: "die kleinste Zahl mindestens 2 ist", f: (o) => Math.min(...o) >= 2, errs: [(o) => Math.min(...o) >= 3, (o) => Math.min(...o) === 2] },
  { k: 3, m: 4, kind: "v-versch", text: "alle drei Vierseitwürfel verschiedene Zahlen zeigen", f: (o) => new Set(o).size === 3, errs: [(o) => new Set(o).size >= 2] },
  { k: 3, m: 4, kind: "v-vier", text: "mindestens ein Vierseitwürfel eine 4 zeigt", f: (o) => o.includes(4), errs: [(o) => o.filter((v) => v === 4).length >= 2] },
  { k: 3, m: 4, kind: "v-gleich", text: "alle drei Vierseitwürfel dieselbe Zahl zeigen", f: (o) => o[0] === o[1] && o[1] === o[2], errs: [(o) => o[0] === o[1]] },
];
const devText = (s: Sim): string => (s.k === 2 ? (s.m === 6 ? "zwei Würfeln" : "zwei Vierseitwürfeln (Augenzahlen 1 bis 4)") : s.m === 6 ? "drei Würfeln" : "drei Vierseitwürfeln (Augenzahlen 1 bis 4)");
const probSim = (s: Sim, f: (o: number[]) => boolean): Rat => { const outs = outsOf(s.k, s.m); return rat(outs.filter(f).length, outs.length); };
/** Anzahl der Wiederholungen so, dass typische Fehlwerte mindestens 5σ vom richtigen Wert entfernt liegen */
function repsFor(rng: Rng, s: Sim, ns: number[]): number {
  const p = rVal(probSim(s, s.f));
  const errs = s.errs.map((e) => rVal(probSim(s, e))).concat([1 - p]);
  const ok = (n: number): boolean => errs.every((e) => Math.abs(e - p) >= 5 * Math.sqrt((p * (1 - p)) / n));
  const good = ns.filter(ok);
  return good.length ? pick(rng, good) : ns[ns.length - 1];
}
/** Vorab-Einschätzung: genau eine Spanne enthält das Band, die anderen enthalten p nicht */
function rangeOpts(rng: Rng, p: number, lo: number, hi: number): MOpt[] {
  const f2 = (v: number): string => dText(Math.round(v * 100) / 100).padEnd(4, "0").replace(/^(\d),(\d)$/, "$1,$20");
  const mkTxt = (a: number, b: number): string => `zwischen ${num2(a)} und ${num2(b)}`;
  void f2;
  const half = Math.max(0.12, Math.ceil(Math.max(p - lo, hi - p) * 20) / 20 + 0.03);
  const right = { a: Math.max(0, Math.round((p - half) * 20) / 20), b: Math.min(1, Math.round((p + half) * 20) / 20) };
  const wrongs: { a: number; b: number }[] = [];
  const w = Math.max(0.1, right.b - right.a);
  const cand = [[right.b + 0.05, right.b + 0.05 + w], [right.a - 0.05 - w, right.a - 0.05], [right.b + 0.05 + w + 0.05, right.b + 0.05 + 2 * w + 0.05], [Math.max(0, p / 3 - 0.05), p / 3 + 0.1]];
  for (const [a, b] of cand) { const aa = Math.round(a * 20) / 20, bb = Math.round(b * 20) / 20; if (aa >= 0 && bb <= 1 && aa < bb && (p < aa - 0.02 || p > bb + 0.02)) wrongs.push({ a: aa, b: bb }); }
  const take = shuffle(rng, wrongs).slice(0, 3);
  return [{ text: mkTxt(right.a, right.b), ok: true }, ...take.map((x): MOpt => ({ text: mkTxt(x.a, x.b), ok: false, msg: "Dieser Bereich liegt weit weg von dem, was bei dieser Wahrscheinlichkeit zu erwarten ist.", why: "Die relative Häufigkeit schwankt nur wenig um die Wahrscheinlichkeit.", next: "Schätze zuerst die Wahrscheinlichkeit des Ereignisses." }))];
}
function simL1(rng: Rng): Draft {
  const p = pick(rng, [0.75, 0.8, 0.85, 0.9, 0.95]);
  const n = 20;
  const E = Math.round(n * (1 - p));
  const lst = bern(rng, n, p, n - 8, n - 1);
  const F = lst.filter((x) => !x).length;
  const ranges: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 8], [9, 12], [13, 20]];
  const rightIdx = ranges.findIndex(([a, b]) => E >= a && E <= b);
  const others = shuffle(rng, ranges.map((_, i) => i).filter((i) => i !== rightIdx)).slice(0, 3);
  const opts: MOpt[] = [{ text: `etwa ${ranges[rightIdx][0]} bis ${ranges[rightIdx][1]}`.replace(/(\d) bis \1/, "$1"), ok: true }, ...others.map((i): MOpt => ({ text: `etwa ${ranges[i][0]} bis ${ranges[i][1]}`, ok: false, msg: `Bei ${n} Würfen mit dieser Trefferquote sind es im Mittel ${n} mal ${dText(Math.round((1 - p) * 100) / 100)}.`, why: "Rechne die erwartete Zahl der Fehlwürfe aus.", next: "Wie viele von 20 Würfen sind im Mittel Fehlwürfe?" }))];
  const intro: Content[] = [text(`Ein Basketballspieler trifft jeden Freiwurf mit der Wahrscheinlichkeit ${pct(p)}. Eine Simulation von 20 Würfen liefert die Liste (T = Treffer, F = Fehlwurf):`), text(lst.map((x) => (x ? "T" : "F")).join(" "))];
  const s1 = step("Wie viele Fehlwürfe erwartest du bei 20 Würfen?", [...intro, choiceOpts(rng, opts)],
    `Die Trefferquote ist ${pct(p)}. Wie wahrscheinlich ist dann ein Fehlwurf?`, `etwa ${E}`,
    [wl("Erwartung", "Fehlwurf-Wahrscheinlichkeit mal Zahl der Würfe.", `20\\cdot ${dTex2(Math.round((1 - p) * 100) / 100)}=${E}`)]);
  s1.hintRetry = `Die Trefferquote ist ${pct(p)}, also ist die Fehlwurf-Wahrscheinlichkeit ${pct(1 - p)}.`;
  const s2 = step("Wie viele Fehlwürfe enthält die Liste?", [...intro, text("Anzahl: ", nf(F, { unit: F === 1 ? "Fehlwurf" : "Fehlwürfe", width: 4, mistakes: [pm(n - F, "Das ist die Zahl der Treffer. Gesucht sind die Fehlwürfe (F).", "Du hast die Treffer gezählt.", "Zähle nur die F.", 0, "Zähle nur die Buchstaben F in der Liste.")] }))],
    "Zähle in der Liste nur die F, nicht die T.", `${F}`,
    [wl("Zählen", "Alle F in der Liste.", `${F}\\ \\text{${F === 1 ? "Fehlwurf" : "Fehlwürfe"}}`)]);
  const h = rat(F, n);
  const s3 = step("Berechne die relative Häufigkeit der Fehlwürfe in dieser Liste als Dezimalzahl.", [...intro, text("Relative Häufigkeit: ", nf(h, { decimal: true, width: 6, mistakes: [pm(F / 100, "Teile die Anzahl durch 20 (Länge der Liste), nicht durch 100.", "Du hast durch 100 geteilt.", "Die Liste hat 20 Würfe.", 0, "Teile die Zahl der Fehlwürfe durch die Länge der Liste (20).")] }))],
    "Wie viele F stehen in der Liste, und wie viele Zeichen hat sie?", `${dText(rVal(h))}`,
    [wl("Relative Häufigkeit", "Anzahl durch 20.", `h=\\frac{${F}}{20}=${rTex(h, "dec")}`)]);
  s3.hintRetry = `In der Liste ${F === 1 ? "steht 1 Fehlwurf" : `stehen ${F} Fehlwürfe`}. Die Liste hat 20 Zeichen.`;
  return { steps: [s1, s2, s3], context: `liste ${pct(p)}` };
}

const stmts = (p: number, n: number): { q: string; right: string; wrongs: { t: string; why: string; next: string }[] }[] => [
  { q: `Die simulierte relative Häufigkeit weicht etwas von ${num2(p)} ab. Das ist …`, right: "normal; mit mehr Wiederholungen weicht sie im Allgemeinen weniger ab.", wrongs: [
    { t: "ein Zeichen, dass die Rechnung falsch ist und noch einmal geprüft werden muss.", why: "Eine kleine zufällige Abweichung ist kein Rechenfehler.", next: "Prüfe zuerst, ob du das Richtige gezählt hast; eine kleine Abweichung bleibt normal." },
    { t: "ein Zeichen, dass die Simulation falsch durchgeführt wurde und wiederholt werden muss.", why: "Die Durchführung kann richtig sein, trotzdem weicht der Schätzwert zufällig ab.", next: "Wiederhole die Simulation und vergleiche die relativen Häufigkeiten." },
    { t: "nur bei weniger als 1 000 Wiederholungen möglich; bei mehr stimmt es immer genau.", why: "Auch bei vielen Wiederholungen bleibt eine kleine zufällige Abweichung.", next: "Wie verhält sich die Schwankung, wenn du die Wiederholungen erhöhst?" },
  ] },
  { q: `Du wiederholst die Simulation mit ${grp(n)} Wiederholungen noch einmal. Die neue relative Häufigkeit ist …`, right: "wieder in der Nähe der Wahrscheinlichkeit, aber meist nicht genau dieselbe wie vorher.", wrongs: [
    { t: "genau dieselbe wie vorher, da der Zufall gleich bleibt.", why: "Zufallszahlen erzeugen bei jedem Lauf neue Werte.", next: "Wiederhole die Simulation und vergleiche die beiden relativen Häufigkeiten." },
    { t: "genau gleich der Wahrscheinlichkeit, wenn richtig gezählt wurde.", why: "Der Schätzwert trifft die Wahrscheinlichkeit nur ungefähr.", next: "Vergleiche den Schätzwert mit der Wahrscheinlichkeit." },
    { t: "immer größer als die erste, da die Simulation besser wird.", why: "Es gibt keine Aufwärtsrichtung der Simulation.", next: "Vergleiche die neue relative Häufigkeit mit der alten, ohne eine bestimmte Richtung zu erwarten." },
  ] },
  { q: `Mit der doppelten Zahl von Wiederholungen …`, right: "schwankt die relative Häufigkeit im Allgemeinen weniger.", wrongs: [
    { t: "stimmt die relative Häufigkeit genau mit der Wahrscheinlichkeit überein.", why: "Der Schätzwert trifft die Wahrscheinlichkeit nur ungefähr.", next: "Vergleiche den Schätzwert mit der Wahrscheinlichkeit." },
    { t: "schwankt die relative Häufigkeit im Allgemeinen stärker.", why: "Mehr Wiederholungen verringern die Schwankung im Allgemeinen.", next: "Vergleiche die Streuung bei wenigen und bei vielen Wiederholungen." },
    { t: "ändert sich an der Schwankung der relativen Häufigkeit nichts.", why: "Mit mehr Wiederholungen wird die Schwankung im Allgemeinen kleiner.", next: "Erhöhe die Zahl der Wiederholungen und beobachte die Schwankung." },
  ] },
];
const simNote = (n: number, s: Sim): string => `Simuliere ${grp(n)} Würfe mit ${devText(s)}. Zähle, bei wie vielen davon ${s.text}, und berechne die relative Häufigkeit.`;

function simL2(rng: Rng): Draft {
  const s = pick(rng, SIMS2);
  const n = repsFor(rng, s, [200, 250, 300, 400, 500, 600]);
  const pq = probSim(s, s.f);
  const p = rVal(pq);
  const outs = outsOf(s.k, s.m);
  const good = outs.filter(s.f).length;
  const band = relBand(n, p);
  const intro: Content[] = [text(simNote(n, s))];
  const s1 = step("Schätze zuerst, bevor du simulierst: In welchem Bereich liegt die relative Häufigkeit ungefähr?", [...intro, choiceOpts(rng, rangeOpts(rng, p, band.lo, band.hi))],
    `Bei ${grp(n)} Würfen: Wie wahrscheinlich ist das Ereignis ungefähr, und wie breit ist die Schwankung?`, "Bereich um die Wahrscheinlichkeit",
    [wl("Einschätzung", "Die relative Häufigkeit liegt meistens nahe an der Wahrscheinlichkeit.", `h\\approx p`)]);
  s1.hintRetry = `Die Wahrscheinlichkeit des Ereignisses ist ${num2(p)}. Bei ${grp(n)} Würfen liegt die relative Häufigkeit meist in der Nähe.`;
  const s2 = step(`Simuliere und trage die relative Häufigkeit ein (auf Hundertstel gerundet).`, [...intro, text("Relative Häufigkeit: ", nf(Math.round(p * 100) / 100, { decimal: true, width: 6, accept: between(band.lo, band.hi), mistakes: [pm(1 - p, "Dein Ergebnis liegt weit weg von dem, was bei dieser Wahrscheinlichkeit zu erwarten ist.", "Hier wurde vermutlich das Gegenteil gezählt.", `Prüfe, ob du gezählt hast, wie oft ${s.text}.`, 0, `Zähle die Treffer des Ereignisses und teile durch die Zahl der Wiederholungen.`)].filter((m) => m.value < band.lo || m.value > band.hi) }))],
    `Bei wie vielen der ${grp(n)} Würfe gilt: ${s.text}? Hast du diese Zahl durch ${grp(n)} geteilt?`, `etwa ${num2(p)}`,
    [wl("Simulation", "Das Ergebnis schwankt von Durchlauf zu Durchlauf; richtig ist, was in der Nähe der Wahrscheinlichkeit liegt.", `h=\\frac{\\text{Treffer}}{${n}}\\approx ${dTex2(Math.round(p * 100) / 100)}`)]);
  const s3 = step(`Wie viele der ${outs.length} gleich wahrscheinlichen Ergebnisse sind günstig (${"wenn " + s.text})?`, [...intro, text("Anzahl: ", nf(good, { width: 4, mistakes: [pm(outs.length - good, "Das sind die Ergebnisse, bei denen das Ereignis nicht eintritt.", "Du hast die ungünstigen Ergebnisse gezählt.", "Zähle die Ergebnisse, bei denen das Ereignis eintritt.", 0, "Zähle die Ergebnisse, bei denen das Ereignis eintritt.")] }))],
    `Es gibt ${outs.length} gleich wahrscheinliche Ergebnisse. Welche davon erfüllen die Bedingung?`, `${good}`,
    [wl("Zählen", `${good} von ${outs.length} Ergebnissen.`, `\\frac{${good}}{${outs.length}}`)]);
  const s4 = step("Berechne die Wahrscheinlichkeit exakt als gekürzten Bruch.", [...intro, text("Wahrscheinlichkeit: ", bf(pq, [[rat(good, 36), "Es gibt " + outs.length + " Ergebnisse, nicht 36."]], { reduce: "error" }))],
    `Wie viele Ergebnisse sind günstig? Welcher Bruch entsteht daraus?`, `${rText(pq, "frac")}`,
    [wl("Exakter Wert", "Anzahl günstiger durch Anzahl aller Ergebnisse.", `P=\\frac{${good}}{${outs.length}}=${rTex(pq, "frac")}\\approx ${dTex2(Math.round(p * 100) / 100)}`)]);
  const sm = pick(rng, stmts(Math.round(p * 100) / 100, n));
  const s5 = step(sm.q, [...intro, choiceOpts(rng, [{ text: sm.right, ok: true }, ...sm.wrongs.map((w): MOpt => ({ text: w.t, ok: false, msg: "Eine Simulation liefert einen Schätzwert, der zufällig schwankt.", why: w.why, next: w.next }))])],
    `Bei ${grp(n)} Wiederholungen: Schwankt die relative Häufigkeit stärker oder weniger stark als bei wenigen?`, sm.right,
    [wl("Begründung", "Die relative Häufigkeit schwankt zufällig; mit mehr Wiederholungen wird die Schwankung im Allgemeinen kleiner.")]);
  s5.hintRetry = `Der erwartete Wert ist ${num2(p)}. Bei ${grp(n)} Wiederholungen streut er um diesen Wert.`;
  return { steps: [s1, s2, s3, s4, s5], context: `sim2 ${s.kind}` };
}

function simL3(rng: Rng): Draft {
  const s = pick(rng, SIMS3);
  const n = repsFor(rng, s, [500, 1000, 1500, 2000]);
  const pq = probSim(s, s.f);
  const p = rVal(pq);
  const outs = outsOf(s.k, s.m);
  const good = outs.filter(s.f).length;
  const band = relBand(n, p);
  const intro: Content[] = [text(simNote(n, s))];
  const s1 = step("Schätze zuerst: In welchem Bereich liegt die relative Häufigkeit ungefähr?", [...intro, choiceOpts(rng, rangeOpts(rng, p, band.lo, band.hi))],
    `Bei ${grp(n)} Wiederholungen: Wie wahrscheinlich ist das Ereignis ungefähr?`, "Bereich um die Wahrscheinlichkeit",
    [wl("Einschätzung", "Die relative Häufigkeit liegt meistens nahe an der Wahrscheinlichkeit.", `h\\approx p`)]);
  s1.hintRetry = `Die Wahrscheinlichkeit des Ereignisses ist ${num2(p)}. Bei ${grp(n)} Durchgängen liegt die relative Häufigkeit meist in der Nähe.`;
  const s2 = step("Simuliere und trage die relative Häufigkeit ein (auf Hundertstel gerundet).", [...intro, text("Relative Häufigkeit: ", nf(Math.round(p * 100) / 100, { decimal: true, width: 6, accept: between(band.lo, band.hi), mistakes: [pm(1 - p, "Dein Ergebnis liegt weit weg von dem, was bei dieser Wahrscheinlichkeit zu erwarten ist.", "Hier wurde vermutlich das Gegenteil gezählt.", `Prüfe, ob du gezählt hast, wie oft ${s.text}.`, 0, `Zähle die Wiederholungen, bei denen das Ereignis eintritt, und teile durch ${n}.`)].filter((m) => m.value < band.lo || m.value > band.hi) }))],
    `Prüfe bei jedem Durchgang, ob gilt: ${s.text}. Wie viele der ${grp(n)} Durchgänge erfüllen das?`, `etwa ${num2(p)}`,
    [wl("Simulation", "Das Ergebnis schwankt von Durchlauf zu Durchlauf.", `h=\\frac{\\text{günstige Wiederholungen}}{${n}}\\approx ${dTex2(Math.round(p * 100) / 100)}`)]);
  const s3 = step(`Von den ${outs.length} gleich wahrscheinlichen Ergebnissen sind ${good} günstig. Gib die Wahrscheinlichkeit als gekürzten Bruch an.`, [...intro, text("Wahrscheinlichkeit: ", bf(pq, [[rat(good, 100), `Es gibt ${outs.length} Ergebnisse.`]], { reduce: "error" }))],
    `Wie viele der ${outs.length} Ergebnisse sind günstig? Welcher Bruch entsteht daraus?`, `${rText(pq, "frac")}`,
    [wl("Exakter Wert", "Anzahl günstiger durch Anzahl aller Ergebnisse.", `P=\\frac{${good}}{${outs.length}}=${rTex(pq, "frac")}`)]);
  const n2 = n * 10;
  const O: { q: string; right: string; wrongs: { t: string; why: string; next: string }[] }[] = [
    { q: `Mit ${grp(n2)} Wiederholungen statt ${grp(n)} …`, right: "liegt die relative Häufigkeit im Allgemeinen näher an der Wahrscheinlichkeit.", wrongs: [
      { t: "stimmt die relative Häufigkeit genau mit der Wahrscheinlichkeit überein.", why: "Der Schätzwert trifft die Wahrscheinlichkeit nur ungefähr.", next: "Vergleiche den Schätzwert mit der Wahrscheinlichkeit." },
      { t: "liegt die relative Häufigkeit im Allgemeinen weiter von der Wahrscheinlichkeit entfernt als vorher.", why: "Mehr Wiederholungen verringern den Abstand zur Wahrscheinlichkeit im Allgemeinen.", next: "Vergleiche die Streuung bei wenigen und bei vielen Wiederholungen." },
      { t: "ändert sich an der Genauigkeit der relativen Häufigkeit im Allgemeinen nichts.", why: "Mit mehr Wiederholungen wird die Schwankung im Allgemeinen kleiner.", next: "Erhöhe die Zahl der Wiederholungen und beobachte die Schwankung." },
    ] },
    { q: `Für eine genauere Schätzung der Wahrscheinlichkeit sollte man …`, right: "die Zahl der Wiederholungen erhöhen.", wrongs: [
      { t: "die Simulation nur einmal mit wenigen Wiederholungen durchführen.", why: "Wenige Wiederholungen schwanken stark.", next: "Erhöhe die Zahl der Wiederholungen." },
      { t: "den Zufallsgenerator so einstellen, dass genau der exakte Wert herauskommt.", why: "Der Zufallsgenerator liefert immer neue zufällige Werte.", next: "Schätze die Wahrscheinlichkeit über die relative Häufigkeit vieler Wiederholungen." },
      { t: "die Simulation abbrechen, sobald der Wert nahe an der Wahrscheinlichkeit liegt.", why: "Ein einzelner naher Wert kann Zufall sein; die Schätzung braucht viele Wiederholungen.", next: "Führe alle geplanten Wiederholungen durch." },
    ] },
    { q: `Zwei Simulationen mit je ${grp(n)} Wiederholungen liefern verschiedene Ergebnisse. Das bedeutet …`, right: "dass beide Werte Schätzungen sind, die um die Wahrscheinlichkeit schwanken.", wrongs: [
      { t: "dass genau eine der beiden Simulationen falsch durchgeführt wurde.", why: "Verschiedene Ergebnisse sind bei Simulationen normal.", next: "Vergleiche beide Werte mit der Wahrscheinlichkeit." },
      { t: "dass die Wahrscheinlichkeit genau der Mittelwert der beiden Werte ist.", why: "Der Mittelwert zweier Schätzungen ist nicht automatisch die Wahrscheinlichkeit.", next: "Vergleiche die Schätzwerte mit der berechneten Wahrscheinlichkeit." },
      { t: "dass man diese Art von Simulation nicht auswerten kann.", why: "Gerade die Schwankung zeigt, dass die Simulation funktioniert.", next: "Erhöhe die Zahl der Wiederholungen, um die Schwankung zu verringern." },
    ] },
  ];
  const sm = pick(rng, O);
  const s4 = step(sm.q, [...intro, choiceOpts(rng, [{ text: sm.right, ok: true }, ...sm.wrongs.map((w): MOpt => ({ text: w.t, ok: false, msg: "Eine Simulation liefert einen Schätzwert, der zufällig schwankt.", why: w.why, next: w.next }))])],
    "Wird die Schätzung mit mehr Wiederholungen genauer oder ungenauer?", sm.right,
    [wl("Begründung", "Mehr Wiederholungen verringern die Schwankung im Allgemeinen, ohne sie aufzuheben.")]);
  s4.hintRetry = `Mehr Wiederholungen verringern die Schwankung, beseitigen sie aber nicht. Prüfe jede Aussage daran.`;
  return { steps: [s1, s2, s3, s4], context: `sim3 ${s.kind}` };
}
export const ergebnisBlock = blk("simul-ergebnis-eintragen", (level, rng) => (level === 1 ? simL1(rng) : level === 2 ? simL2(rng) : simL3(rng)));
void [probOf, countOf, rTex, rEq, tableOfRows];
