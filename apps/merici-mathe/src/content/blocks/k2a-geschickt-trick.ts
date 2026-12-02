// Kapitel 2.1 Addieren und Subtrahieren: Lohnt sich ein Trick? (Klasse 5, nur natürliche Zahlen, im Kopf)
// Stufe 1: Plus, zweistellig, genau eine von vier Aufgaben hat einen Trick (Einfachwahl).
// Stufe 2: Plus und Minus, zweistellig, null bis drei von vier Aufgaben haben einen Trick (Mehrfachwahl mit „keine davon“).
// Stufe 3: dreistellig, rund heißt Hunderterzahl, mit Scheinfällen (Mehrfachwahl mit „keine davon“).
// Danach wird in jeder Stufe eine Aufgabe ausgerechnet (eine mit Trick; gibt es keine, eine ohne Trick).
//
// Fester Maßstab. Ob eine Aufgabe einen Trick hat, bestimmt judge() allein aus den Zahlen, nie aus der Bauart:
//   Plus:  Eine Zahl liegt nahe bei einer runden Zahl, oder beide Zahlen zusammen ergeben eine runde Zahl.
//   Minus: Die Zahl, die abgezogen wird, liegt nahe bei einer runden Zahl.
//   Rund = Zehnerzahl (Stufe 1, 2) bzw. Hunderterzahl (Stufe 3). Fast rund = 1 bis 2 bzw. 1 bis 3 UNTER einer runden Zahl (39, 398).
//   Knapp darüber (41, 402) ist kein Trick: stellenweise rechnen ist dort genauso bequem, es gibt keinen Übertrag und nichts auszugleichen.
// Ohne Trick enden Zahlen auf 1 bis 7 (Stufe 1, 2) bzw. haben mittlere Zehner und Einer 1 bis 7 (Stufe 3). Scheinfälle (Stufe 3):
//   „einer“: Die Einer ergeben 10, die letzten beiden Stellen aber nicht 100 (Summe nur eine Zehnerzahl).
//   „weit“:  Eine Zahl liegt 4 bis 7 unter oder 1 bis 3 über einer Hunderterzahl (nicht fast rund).
// Rechenzeichen wie im Buch: + −   (Minus als U+2212)

import type { BlockDef, Level, Mistake, Rng } from "../types";
import { calcSlips, chance, fmt, guardReveals, lt, mistake, NAMES, num, pick, randInt, shuffle, step, text, withChoiceMistakes, type Draft, type OptionMistake } from "./util-k2a";
import type { Kind } from "./k2-kinds";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate: (level: Level, rng: Rng) => guardReveals(generate(level, rng), id) });

/** Gedankenstriche der gemeinsamen Hinweistexte werden zu Satzenden (App-Texte ohne „ – “) */
const noDash = (t: string) => t.replace(/ – (\p{L})/gu, (_, c: string) => `. ${c.toUpperCase()}`).replace(/ – /g, ". ");
const slips = (a: number, op: Sign, b: number): Mistake[] => calcSlips(a, op, b, "Bei", true).map((s) => mistake(s.value, noDash(s.message), noDash(s.why), s.kind));

type Sign = "+" | "−";
interface Item { a: number; op: Sign; b: number }
interface Scale { unit: 10 | 100; maxD: number }
const TENS: Scale = { unit: 10, maxD: 2 };
const HUNDREDS: Scale = { unit: 100, maxD: 3 };

const ones = (n: number) => n % 10;
const last2 = (n: number) => n % 100;
const showItem = (it: Item) => `${fmt(it.a)} ${it.op} ${fmt(it.b)}`;
const unitWord = (s: Scale) => (s.unit === 10 ? "Zehnerzahl" : "Hunderterzahl");
const nearWords = (s: Scale) => (s.unit === 10 ? "nur 1 oder 2 unter einer Zehnerzahl" : "höchstens 3 unter einer Hunderterzahl");

// ---------------------------------------------------------------------------
// Der Maßstab

interface Near { h: number; d: number; above: boolean }
function nearInfo(n: number, s: Scale): Near | null {
  const r = n % s.unit;
  const d = r === 0 ? 0 : s.unit - r;
  if (d < 1 || d > s.maxD) return null;
  return { h: n + d, d, above: false };
}

type Verdict = ({ kind: "near"; n: number; other: number; first: boolean } & Near) | { kind: "sum" } | { kind: "none" };

function judge(it: Item, s: Scale): Verdict {
  const na = it.op === "+" ? nearInfo(it.a, s) : null;
  if (na) return { kind: "near", n: it.a, other: it.b, first: true, ...na };
  const nb = nearInfo(it.b, s);
  if (nb) return { kind: "near", n: it.b, other: it.a, first: false, ...nb };
  if (it.op === "+" && (it.a + it.b) % s.unit === 0) return { kind: "sum" };
  return { kind: "none" };
}

// ---------------------------------------------------------------------------
// Aufgaben erzeugen

type Make = "plusNear" | "plusSum" | "minusNear" | "plainPlus" | "plainMinus" | "einer" | "weitPlus" | "weitMinus";
const EXPECT: Record<Make, Verdict["kind"]> = { plusNear: "near", plusSum: "sum", minusNear: "near", plainPlus: "none", plainMinus: "none", einer: "none", weitPlus: "none", weitMinus: "none" };

const NEAR_ONES = [8, 9];
const MID_ONES = [1, 2, 3, 4, 5, 6, 7];
const PLAIN_ONES = [1, 2, 3, 4, 5, 6, 7];
const FAR_ENDS = [1, 2, 3, 93, 94, 95, 96];

const tensNum = (rng: Rng, onesOf: readonly number[], lo: number, hi: number) => 10 * randInt(rng, lo, hi) + pick(rng, onesOf);
/** dreistellig, mittlere Zehner (1 bis 8), Einer 1 bis 7: weder fast rund noch nahe an einer Hunderterzahl */
const hundredsNum = (rng: Rng, lo = 1, hi = 8) => 100 * randInt(rng, lo, hi) + 10 * randInt(rng, 1, 8) + pick(rng, MID_ONES);
const nearBig = (rng: Rng) => 100 * randInt(rng, 2, 8) - randInt(rng, 1, 3);
const farBig = (rng: Rng) => { const e = pick(rng, FAR_ENDS); return 100 * randInt(rng, 1, 8) + e; };

function makeSmall(rng: Rng, kind: Make): Item | null {
  switch (kind) {
    case "plusNear": {
      const n = tensNum(rng, NEAR_ONES, 1, 8), o = tensNum(rng, MID_ONES, 1, 8);
      return chance(rng, 0.5) ? { a: n, op: "+", b: o } : { a: o, op: "+", b: n };
    }
    case "plusSum": {
      const o = pick(rng, [3, 4, 5, 6, 7]);
      const a = 10 * randInt(rng, 1, 8) + o, b = 10 * randInt(rng, 1, 8) + 10 - o;
      return a === b ? null : { a, op: "+", b };
    }
    case "minusNear": {
      const b = tensNum(rng, NEAR_ONES, 1, 7), a = tensNum(rng, MID_ONES, 2, 9);
      return a - b >= 20 ? { a, op: "−", b } : null;
    }
    case "plainPlus": {
      const a = tensNum(rng, PLAIN_ONES, 1, 8), b = tensNum(rng, PLAIN_ONES, 1, 8);
      return ones(a) + ones(b) === 10 ? null : { a, op: "+", b };
    }
    case "plainMinus": {
      const a = tensNum(rng, PLAIN_ONES, 2, 9), b = tensNum(rng, PLAIN_ONES, 1, 7);
      return a - b >= 20 && ones(a) !== ones(b) ? { a, op: "−", b } : null;
    }
    default: return null;
  }
}

function makeBig(rng: Rng, kind: Make): Item | null {
  const plus = (x: number, y: number): Item | null => (x + y < 1000 ? (chance(rng, 0.5) ? { a: x, op: "+", b: y } : { a: y, op: "+", b: x }) : null);
  const minus = (a: number, b: number): Item | null => (a - b >= 200 ? { a, op: "−", b } : null);
  switch (kind) {
    case "plusNear": return plus(nearBig(rng), hundredsNum(rng));
    case "plusSum": {
      const a = hundredsNum(rng), b = 100 * randInt(rng, 1, 8) + (100 - last2(a));
      return a + b < 1000 ? { a, op: "+", b } : null;
    }
    case "minusNear": return minus(hundredsNum(rng, 2, 9), nearBig(rng));
    case "einer": {
      const a = hundredsNum(rng), b = 100 * randInt(rng, 1, 8) + 10 * randInt(rng, 1, 8) + (10 - ones(a));
      return last2(a) + last2(b) !== 100 && a + b < 1000 ? { a, op: "+", b } : null;
    }
    case "weitPlus": return plus(farBig(rng), hundredsNum(rng));
    case "weitMinus": return minus(hundredsNum(rng, 2, 9), farBig(rng));
    case "plainPlus": {
      const a = hundredsNum(rng), b = hundredsNum(rng);
      return ones(a) + ones(b) === 10 ? null : plus(a, b);
    }
    case "plainMinus": {
      const a = hundredsNum(rng, 2, 9), b = hundredsNum(rng);
      return ones(a) === ones(b) ? null : minus(a, b);
    }
  }
}

/** Gewichtete Zahl der Treffer: 0 selten, 1 und 2 oft, 3 selten */
function hitCount(rng: Rng): number {
  const r = rng() * 10;
  return r < 2 ? 0 : r < 6 ? 1 : r < 9 ? 2 : 3;
}

function makeSet(rng: Rng, level: Level): Item[] {
  const big = level === 3;
  const s = big ? HUNDREDS : TENS;
  const hitKinds: Make[] = level === 1 ? ["plusNear", "plusSum"] : ["plusNear", "plusSum", "minusNear"];
  const plainKinds: Make[] = level === 1 ? ["plainPlus"] : ["plainPlus", "plainMinus"];
  const fakeKinds: Make[] = ["einer", "weitPlus", "weitMinus"];
  for (let attempt = 0; attempt < 2000; attempt++) {
    const hits = level === 1 ? 1 : hitCount(rng);
    const kinds: Make[] = [];
    for (let i = 0; i < hits; i++) kinds.push(pick(rng, hitKinds));
    for (let i = 0; i < 4 - hits; i++) kinds.push(big && i === 0 ? pick(rng, fakeKinds) : pick(rng, big ? [...plainKinds, ...fakeKinds] : plainKinds));
    const items: Item[] = [];
    let valid = true;
    for (const kind of kinds) {
      const it = (big ? makeBig : makeSmall)(rng, kind);
      if (!it || judge(it, s).kind !== EXPECT[kind]) { valid = false; break; }
      items.push(it);
    }
    if (!valid) continue;
    if (new Set(items.map(showItem)).size < items.length) continue;
    if (new Set(items.flatMap((it) => [it.a, it.b])).size < items.length * 2) continue;
    if (level >= 2 && (!items.some((it) => it.op === "+") || !items.some((it) => it.op === "−"))) continue;
    return shuffle(rng, items);
  }
  throw new Error("kopf-trick-erkennen: keine passende Aufgabenmenge gefunden");
}

// ---------------------------------------------------------------------------
// Texte zu den Aufgaben

const dirWord = (n: Near) => (n.above ? "über" : "unter");

/** Zeile im Lösungsweg zu einer Aufgabe der Auswahl (nennt die Aufgabe, damit die Rückmeldung die Zeile findet) */
function choiceLine(it: Item, v: Verdict, s: Scale, fake?: "einer" | "weit") {
  const t = showItem(it);
  if (v.kind === "near") return lt("Fast rund", `Bei ${t} liegt ${fmt(v.n)} nur ${v.d} ${dirWord(v)} ${fmt(v.h)}. Das ist fast rund, ein Trick hilft.`);
  if (v.kind === "sum") {
    return lt("Zusammen rund", s.unit === 10
      ? `Bei ${t} ergeben die Einer ${ones(it.a)} und ${ones(it.b)} zusammen 10. Die Zahlen werden zusammen rund, ein Trick hilft.`
      : `Bei ${t} ergeben die letzten beiden Stellen ${last2(it.a)} und ${last2(it.b)} zusammen 100. Die Zahlen werden zusammen rund, ein Trick hilft.`);
  }
  if (fake === "einer") return lt("Kein Trick", `Bei ${t} ergeben die Einer zusammen 10, die letzten beiden Stellen aber ${last2(it.a) + last2(it.b)}. Die Summe ist nur eine Zehnerzahl, keine Hunderterzahl. Hier hilft kein Trick.`);
  if (fake === "weit") {
    const far = nearestFar(it);
    return lt("Kein Trick", far.above
      ? `Bei ${t} liegt ${fmt(far.n)} ${far.d} über ${fmt(far.h)}. Fast rund heißt hier nur wenig unter einer Hunderterzahl. Hier hilft kein Trick.`
      : `Bei ${t} liegt ${fmt(far.n)} genau ${far.d} unter ${fmt(far.h)}. Das sind mehr als 3, also nicht fast rund. Hier hilft kein Trick.`);
  }
  if (it.op === "+") return lt("Kein Trick", s.unit === 10
    ? `Bei ${t} ist keine Zahl fast rund. Die Einer ergeben zusammen ${ones(it.a) + ones(it.b)}, nicht 10. Hier hilft kein Trick.`
    : `Bei ${t} ist keine Zahl fast rund. Die letzten beiden Stellen ergeben zusammen ${last2(it.a) + last2(it.b)}, nicht 100. Hier hilft kein Trick.`);
  return lt("Kein Trick", `Bei ${t} ist die Zahl, die du abziehst, nicht fast rund. Hier hilft kein Trick.`);
}

/** die Zahl eines Scheinfalls „weit“ (4 bis 7 unter oder 1 bis 3 über einer Hunderterzahl) */
function nearestFar(it: Item): { n: number; d: number; above: boolean; h: number } {
  const n = [it.a, it.b].find((x) => FAR_ENDS.includes(last2(x)))!;
  const h = Math.round(n / 100) * 100;
  return { n, h, d: Math.abs(n - h), above: n > h };
}

/** Fehlerhinweis, wenn eine Aufgabe ohne Trick angekreuzt wurde (nennt nie die Lösung der Rechenaufgabe) */
function falsePositive(it: Item, s: Scale, fake?: "einer" | "weit"): OptionMistake {
  const t = showItem(it);
  const nearWhy = `Mit einer runden Zahl wird die Rechnung hier nicht leichter.`;
  if (fake === "einer") {
    return [t, "Das sieht nur so aus.", `Die Einer von ${t} ergeben zusammen 10. Die letzten beiden Stellen ergeben aber zusammen ${last2(it.a) + last2(it.b)}, nicht 100. Die Summe wird nur zu einer Zehnerzahl, nicht zu einer Hunderterzahl.`, "ges.runde-zahl"];
  }
  if (fake === "weit") {
    const far = nearestFar(it);
    return [t, far.above ? "Das ist nicht fast rund." : "Das ist zu weit weg.", far.above
      ? `Bei ${t} liegt ${fmt(far.n)} ${far.d} über ${fmt(far.h)}. Fast rund heißt hier nur wenig unter einer Hunderterzahl. ${nearWhy}`
      : `Bei ${t} liegt ${fmt(far.n)} genau ${far.d} unter ${fmt(far.h)}. Fast rund heißt höchstens 3 unter einer Hunderterzahl. ${nearWhy}`, "hilf.hilfszahl"];
  }
  if (it.op === "+") {
    return [t, "Hier hilft kein Trick.", s.unit === 10
      ? `Bei ${t} liegt keine Zahl ${nearWords(s)}. Die Einer ${ones(it.a)} und ${ones(it.b)} ergeben zusammen ${ones(it.a) + ones(it.b)}, nicht 10. Die Zahlen werden also auch nicht zusammen rund.`
      : `Bei ${t} liegt keine Zahl ${nearWords(s)}. Die letzten beiden Stellen ergeben zusammen ${last2(it.a) + last2(it.b)}, nicht 100. Die Zahlen werden also auch nicht zusammen rund.`, "ges.runde-zahl"];
  }
  return [t, "Hier hilft kein Trick.", `Bei ${t} liegt die Zahl, die du abziehst, nicht ${nearWords(s)}. ${nearWhy}`, "hilf.hilfszahl"];
}

// ---------------------------------------------------------------------------
// Rechnen

/** „100, 10 und 7“ */
const wordList = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);

/** Teile einer Zahl nach Stellen, größte zuerst, ohne Nullen: 394 → 300, 90, 4 */
function placeParts(n: number): number[] {
  const out: number[] = [];
  for (let u = 100; u >= 1; u /= 10) {
    const p = (Math.floor(n / u) % 10) * u;
    if (p) out.push(p);
  }
  return out;
}

interface Calc { value: number; mistakes: Mistake[]; hintRetry: string; explanation: string; worked: ReturnType<typeof lt>[] }

function calcFor(it: Item, v: Verdict, s: Scale): Calc {
  const t = showItem(it);
  const value = it.op === "+" ? it.a + it.b : it.a - it.b;
  if (v.kind === "near") {
    const { n, other, h, d, above } = v;
    const plus = it.op === "+";
    const sign: Sign = plus === above ? "+" : "−";
    const helper = plus ? other + h : other - h;
    const answerIsPlus = sign === "+";
    const opWord = plus ? "addierst" : "ziehst";
    const missing = above ? "zu wenig" : "zu viel";
    const fix = plus ? (answerIsPlus ? "Zähle sie dazu" : "Nimm sie wieder weg") : (answerIsPlus ? "Zähle sie wieder dazu" : "Ziehe sie noch ab");
    const mistakes: Mistake[] = [
      mistake(helper, "Gleiche den Unterschied noch aus.", `Die Rechnung mit ${fmt(h)} ist erst die Hilfsaufgabe. ${fmt(n)} und ${fmt(h)} unterscheiden sich um ${d}. Diesen Unterschied musst du noch ausgleichen.`, "hilf.ausgleich-fehlt"),
      mistake(answerIsPlus ? helper - d : helper + d, "Gleiche in die andere Richtung aus.",
        plus
          ? (above ? `${fmt(n)} ist größer als ${fmt(h)}. Mit ${fmt(h)} hast du also zu wenig addiert. Am Ende musst du etwas dazuzählen, nicht wegnehmen.` : `${fmt(n)} ist kleiner als ${fmt(h)}. Mit ${fmt(h)} hast du also zu viel addiert. Am Ende musst du etwas wegnehmen, nicht dazuzählen.`)
          : (above ? `${fmt(n)} ist größer als ${fmt(h)}. Mit ${fmt(h)} hast du also zu wenig abgezogen. Am Ende musst du noch etwas abziehen, nicht dazuzählen.` : `${fmt(n)} ist kleiner als ${fmt(h)}. Mit ${fmt(h)} hast du also zu viel abgezogen. Am Ende musst du etwas dazuzählen, nicht noch einmal abziehen.`),
        "hilf.ausgleich-richtung"),
    ];
    if (!above) {
      // Einerziffer statt Abstand zur runden Zahl
      mistakes.push(mistake(plus ? helper - ones(n) : helper + ones(n), `Gleiche nur um den Abstand zu ${fmt(h)} aus.`, `Du hast ${ones(n)} ${plus ? "abgezogen" : "dazugezählt"}. Das ist die Einerziffer von ${fmt(n)}. Der Abstand zu ${fmt(h)} ist aber kleiner.`, "hilf.ausgleich-menge"));
    }
    mistakes.push(...slips(it.a, it.op, it.b));
    const first = plus ? `${fmt(other)} + ${fmt(h)}` : `${fmt(other)} − ${fmt(h)}`;
    return {
      value,
      mistakes,
      hintRetry: `Nimm statt ${fmt(n)} die runde Zahl ${fmt(h)}. Rechne zuerst ${first} und gleiche dann den Unterschied von ${d} aus.`,
      explanation: `${t} = ${first} ${sign} ${d} = ${fmt(helper)} ${sign} ${d} = ${fmt(value)}`,
      worked: [
        lt("Zahl anschauen", `${fmt(n)} liegt nur ${d} ${dirWord({ h, d, above })} ${fmt(h)}. Rechne zuerst mit ${fmt(h)}.`),
        lt("Hilfsaufgabe", `Rechne ${first} = ${fmt(helper)}.`),
        lt("Ausgleichen", `Mit ${fmt(h)} ${opWord} du ${d} ${missing}. ${fix}. Rechne ${fmt(helper)} ${sign} ${d} = **${fmt(value)}**.`),
      ],
    };
  }
  if (v.kind === "sum") {
    const c = s.unit - last2(it.a) % s.unit;
    const rest = it.b - c;
    const first = it.a + c;
    return {
      value,
      mistakes: slips(it.a, "+", it.b),
      hintRetry: `Zerlege ${fmt(it.b)} in ${fmt(c)} und ${fmt(rest)}. Rechne zuerst ${fmt(it.a)} + ${fmt(c)}, dann kommt ${fmt(rest)} dazu.`,
      explanation: `${t} = ${fmt(it.a)} + ${fmt(c)} + ${fmt(rest)} = ${fmt(first)} + ${fmt(rest)} = ${fmt(value)}`,
      worked: [
        lt("Zahlen anschauen", `${fmt(it.a)} braucht noch ${fmt(c)} bis zur nächsten ${unitWord(s)}. In ${fmt(it.b)} stecken genau diese ${fmt(c)}.`),
        lt("Zerlegen", `Zerlege ${fmt(it.b)} in ${fmt(c)} und ${fmt(rest)}.`),
        lt("Rechnen", `Rechne ${fmt(it.a)} + ${fmt(c)} = ${fmt(first)}. Dann rechne ${fmt(first)} + ${fmt(rest)} = **${fmt(value)}**.`),
      ],
    };
  }
  // ohne Trick: stellenweise rechnen
  const parts = placeParts(it.b);
  let running = it.a;
  const steps = parts.map((p, i) => {
    const before = running;
    running = it.op === "+" ? running + p : running - p;
    const result = i === parts.length - 1 ? `**${fmt(running)}**` : fmt(running);
    return lt(i === parts.length - 1 ? "Ergebnis" : "Rechenschritt", `Rechne ${fmt(before)} ${it.op} ${fmt(p)} = ${result}.`);
  });
  return {
    value,
    mistakes: slips(it.a, it.op, it.b),
    hintRetry: `Zerlege ${fmt(it.b)} in ${wordList(parts.map(fmt))}. ${it.op === "+" ? "Addiere die Teile nacheinander" : "Ziehe die Teile nacheinander ab"}, beginne mit ${fmt(parts[0])}.`,
    explanation: `${t} = ${fmt(it.a)} ${it.op} ${parts.map(fmt).join(` ${it.op} `)} = ${fmt(value)}`,
    worked: [
      lt("Zahlen anschauen", `Bei ${t} hilft kein Trick. Rechne Schritt für Schritt.`),
      lt("Zerlegen", `Zerlege ${fmt(it.b)} in ${parts.map(fmt).join(" + ")}.`),
      ...steps,
    ],
  };
}

// ---------------------------------------------------------------------------
// Die Übung

function trickErkennen(level: Level, rng: Rng): Draft {
  const s = level === 3 ? HUNDREDS : TENS;
  const name = pick(rng, NAMES);
  const items = makeSet(rng, level);
  const verdicts = items.map((it) => judge(it, s));
  const hitAt = verdicts.flatMap((v, i) => (v.kind === "none" ? [] : [i]));
  // Scheinfall-Art je Aufgabe (nur Stufe 3, nur ohne Trick), aus den Zahlen bestimmt
  const fakes = items.map((it, i): "einer" | "weit" | undefined => {
    if (level !== 3 || verdicts[i].kind !== "none") return undefined;
    if ([it.a, it.b].some((x) => FAR_ENDS.includes(last2(x)))) return "weit";
    if (it.op === "+" && ones(it.a) + ones(it.b) === 10) return "einer";
    return undefined;
  });
  const none = level >= 2;
  const options = [...items.map(showItem), ...(none ? ["keine davon"] : [])];
  const noneAt = items.length;
  const answer = hitAt.length ? hitAt : [noneAt];
  const wrong: OptionMistake[] = items.flatMap((it, i): OptionMistake[] => (verdicts[i].kind === "none" ? [falsePositive(it, s, fakes[i])] : []));
  if (none && hitAt.length) {
    const firstKind: Kind = verdicts[hitAt[0]].kind === "near" ? "hilf.hilfszahl" : "ges.runde-zahl";
    wrong.push(["keine davon", "Prüfe jede Aufgabe einzeln.", s.unit === 10
      ? `Es gibt mindestens eine Aufgabe mit Trick. Prüfe bei jeder Aufgabe, ob eine Zahl ${nearWords(s)} liegt. Prüfe bei Plus auch, ob die Einer zusammen 10 ergeben.`
      : `Es gibt mindestens eine Aufgabe mit Trick. Prüfe bei jeder Aufgabe, ob eine Zahl ${nearWords(s)} liegt. Prüfe bei Plus auch, ob die letzten beiden Stellen zusammen 100 ergeben.`, firstKind]);
  }
  const base = withChoiceMistakes({ t: "choice", options, answer, ...(level >= 2 ? { multiple: true as const } : {}) }, wrong);
  // jede falsche Wahl zeigt auf die Zeile ihrer Aufgabe im Lösungsweg (Option i = Zeile i, „keine davon“ = Schlusszeile)
  const node = base.t === "choice" && base.mistakes ? { ...base, mistakes: base.mistakes.map((m) => ({ ...m, row: m.option })) } : base;

  const q = `kann ${name} schnell im Kopf rechnen, weil eine Zahl fast rund ist oder ${level === 1 ? "die " : ""}Zahlen zusammen rund werden?`;
  const places = level === 3 ? "die letzten beiden Stellen" : "die Einer";
  const hintOne = `Schau dir ${places} der Zahlen an. Was fällt dir auf?`;
  const retryOne = level === 1
    ? "Fast rund erkennst du an den Einern 8 oder 9. Zusammen rund werden zwei Zahlen, wenn ihre Einer 10 ergeben."
    : level === 2
      ? "Prüfe jede Aufgabe einzeln. Fast rund erkennst du an den Einern 8 oder 9. Bei Plus werden zwei Zahlen zusammen rund, wenn ihre Einer 10 ergeben. Bei Minus zählt nur die Zahl, die du abziehst."
      : "Prüfe jede Aufgabe einzeln. Fast rund erkennst du an den letzten beiden Stellen 97, 98 oder 99. Bei Plus werden zwei Zahlen zusammen rund, wenn die letzten beiden Stellen zusammen 100 ergeben. Bei Minus zählt nur die Zahl, die du abziehst.";

  const targetAt = hitAt.length ? pick(rng, hitAt) : pick(rng, items.map((_, i) => i));
  const target = items[targetAt];
  const calc = calcFor(target, verdicts[targetAt], s);

  return {
    intro: [
      text(`${name} rechnet gern im Kopf.`),
      text(`Rund heißt hier: eine ${unitWord(s)} wie ${s.unit === 10 ? "30 oder 80" : "300 oder 700"}. Fast rund heißt: ${nearWords(s)}.`),
    ],
    steps: [
      {
        ...step(
          level === 1 ? `Bei welcher Aufgabe ${q}` : `Bei welchen Aufgaben ${q} Wähle alle aus. Es können mehrere oder keine passen.`,
          [node],
          hintOne,
          hitAt.length ? `Ein Trick hilft bei ${hitAt.map((i) => options[i]).join(" und bei ")}.` : "Bei keiner Aufgabe hilft ein Trick.",
          [
            ...items.map((it, i) => choiceLine(it, verdicts[i], s, fakes[i])),
            lt("Antwort", hitAt.length ? "Du wählst die Aufgaben, bei denen ein Trick hilft. Alle anderen rechnest du Schritt für Schritt." : "Bei keiner Aufgabe hilft ein Trick. Wähle keine davon."),
          ],
        ),
        hintRetry: retryOne,
      },
      {
        ...step(
          `Berechne ${showItem(target)} im Kopf.`,
          [text(`${showItem(target)} = `, num(calc.value, calc.mistakes))],
          `Schau dir ${places} von ${fmt(target.a)} und ${fmt(target.b)} an. Was fällt dir auf?`,
          calc.explanation,
          calc.worked,
        ),
        hintRetry: calc.hintRetry,
      },
    ],
  };
}

export const geschicktTrickBlocks: BlockDef[] = [
  block("kopf-trick-erkennen", [1, 2, 3], trickErkennen),
];
