// Klasse 7 · Kapitel 4 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu kongruenten Figuren.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Offene Antworten werden über Bedingungen geprüft (accept, sum), Begründungen
// sind eine Auswahl mit eigener Rückmeldung je falscher Option, Konstruktionen nutzen Zirkel und Punkt setzen.

import type { CircleGap, Content, FigureItem, GridPointGap, Pt, Step } from "../types";
import {
  ALL, block, choiceBal, coin, fmt, type Inline, mk, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const deg = (x: number) => (x * Math.PI) / 180;
const r1 = (v: number) => Math.round(v * 10) / 10;

// ===========================================================================
// knobel-kong-reichen: Reichen diese Angaben?

type Verdict = 0 | 1 | 2; // 0 = genau ein Dreieck, 1 = mehrere Dreiecke, 2 = kein Dreieck
interface Case { given: string; verdict: Verdict; test: string; kind: string }

const cm = (v: number) => `${fmt(v)} cm`;
const EXPL: Record<string, string> = {
  "sss": "ist die längste Seite kürzer als die beiden anderen zusammen, also gibt es genau ein Dreieck (sss)",
  "sss-nein": "sind die beiden kürzeren Seiten zusammen nicht länger als die dritte, also gibt es kein Dreieck",
  "sws": "legen zwei Seiten und der eingeschlossene Winkel das Dreieck fest, also gibt es genau eines (sws)",
  "wsw": "legen eine Seite und die beiden anliegenden Winkel das Dreieck fest (wsw)",
  "sww": "ergibt sich über die Winkelsumme der dritte Winkel, also legen eine Seite und zwei Winkel das Dreieck fest (wsw)",
  "wsw-nein": "ergeben die beiden Winkel zusammen mindestens 180°, also gibt es kein Dreieck",
  "ssW": "liegt der Winkel der längeren Seite gegenüber, also gibt es genau ein Dreieck (SsW)",
  "ssw": "liegt der Winkel der kürzeren Seite gegenüber, der Kreis schneidet den Schenkel zweimal, also gibt es zwei Dreiecke",
  "www": "legen drei Winkel nur die Form fest, nicht die Größe, also gibt es viele verschiedene Dreiecke",
};

function caseSss(rng: Rng): Case {
  const [a, b, c] = retry(() => {
    const s = [randInt(rng, 3, 9), randInt(rng, 3, 9), randInt(rng, 3, 9)];
    const m = Math.max(...s);
    return s.reduce((p, q) => p + q, 0) - m > m && new Set(s).size > 1 ? s : null;
  });
  return { kind: "sss", given: `a = ${cm(a)}, b = ${cm(b)}, c = ${cm(c)}`, verdict: 0, test: "Zeichne die längste Seite und schlage um ihre Enden Kreise mit den beiden anderen Seiten. Wie viele verschiedene Dreiecke entstehen?" };
}
function caseSssNo(rng: Rng): Case {
  const a = randInt(rng, 2, 4), b = randInt(rng, 2, 4);
  const c = a + b + randInt(rng, 1, 3);
  return { kind: "sss-nein", given: `a = ${cm(a)}, b = ${cm(b)}, c = ${cm(c)}`, verdict: 2, test: `Lege die Seiten ${cm(a)} und ${cm(b)} hintereinander. Reichen sie zusammen bis zur dritten Seite?` };
}
function caseSws(rng: Rng): Case {
  const a = randInt(rng, 3, 8), b = randInt(rng, 3, 8), g = pick(rng, [35, 40, 50, 55, 65, 70, 80, 100]);
  return { kind: "sws", given: `a = ${cm(a)}, b = ${cm(b)}, γ = ${g}°`, verdict: 0, test: "Der Winkel γ liegt zwischen den Seiten a und b. Zeichne ihn und trage die beiden Seiten ab. Gibt es eine zweite Möglichkeit?" };
}
function caseWsw(rng: Rng): Case {
  const c = randInt(rng, 4, 9), al = pick(rng, [30, 40, 50, 60, 70]), be = pick(rng, [35, 45, 55, 65, 75]);
  return { kind: "wsw", given: `c = ${cm(c)}, α = ${al}°, β = ${be}°`, verdict: 0, test: "Die Seite c liegt zwischen den Winkeln α und β. Zeichne c und trage die Winkel an den Enden ab. Wo treffen sich die Schenkel?" };
}
function caseWswNo(rng: Rng): Case {
  const c = randInt(rng, 4, 9);
  const [al, be] = retry(() => { const x = pick(rng, [95, 100, 110, 120, 130]), y = pick(rng, [60, 70, 80, 85, 90]); return x + y >= 180 ? [x, y] : null; });
  return { kind: "wsw-nein", given: `c = ${cm(c)}, α = ${al}°, β = ${be}°`, verdict: 2, test: `Rechne α + β = ${al + be}°. Wie groß ist die Winkelsumme im Dreieck?` };
}
function caseSww(rng: Rng): Case {
  const a = randInt(rng, 4, 9), al = pick(rng, [30, 40, 50, 60]), be = pick(rng, [45, 55, 65, 75]);
  return { kind: "sww", given: `a = ${cm(a)}, α = ${al}°, β = ${be}°`, verdict: 0, test: "Berechne zuerst den dritten Winkel γ. Wie liegt dann die Seite a zu zwei bekannten Winkeln?" };
}
function caseSsW(rng: Rng): Case {
  const a = randInt(rng, 4, 6), b = a + randInt(rng, 1, 3);
  const be = pick(rng, [40, 50, 60, 70]);
  return { kind: "ssW", given: `a = ${cm(a)}, b = ${cm(b)}, β = ${be}°`, verdict: 0, test: "Der Winkel β liegt der Seite b gegenüber. Ist b die längere oder die kürzere der beiden gegebenen Seiten?" };
}
function caseSsw(rng: Rng): Case {
  const a = randInt(rng, 5, 8);
  const b = a + randInt(rng, 1, 3);
  const al = retry(() => { const v = pick(rng, [25, 30, 35, 40, 45]); return b * Math.sin(deg(v)) < a - 0.4 ? v : null; });
  return { kind: "ssw", given: `a = ${cm(a)}, b = ${cm(b)}, α = ${al}°`, verdict: 1, test: "Der Winkel α liegt der Seite a gegenüber. Zeichne α und die Seite b. Schneidet der Kreis um C mit dem Radius a den freien Schenkel einmal oder zweimal?" };
}
function caseWww(rng: Rng): Case {
  const [al, be] = retry(() => { const x = pick(rng, [30, 40, 50, 60]), y = pick(rng, [50, 60, 70, 80]); return x !== 90 && y !== 90 && 180 - x - y !== 90 ? [x, y] : null; });
  return { kind: "www", given: `α = ${al}°, β = ${be}°, γ = ${180 - al - be}°`, verdict: 1, test: "Zeichne ein Dreieck mit diesen Winkeln und dann ein zweites, doppelt so großes. Haben beide dieselben Winkel?" };
}

function reichen(level: Level, rng: Rng): Draft {
  const makers: ((rng: Rng) => Case)[] = level === 1
    ? [caseSss, caseSws, caseWww, caseSssNo]
    : level === 2
      ? [caseSws, caseWsw, caseSsw, caseSsW, caseWww]
      : [caseSss, caseWswNo, caseSsw, caseSsW, caseSww, caseWww];
  // Reihenfolge mischen; bei Stufe 1 und 2 eine passende Auswahl aus einer Sammlung
  let chosen = makers;
  if (level === 1) {
    const first = pick(rng, [caseSss, caseSws]);
    const last = pick(rng, [caseWsw, caseSws]);
    chosen = [first, caseWww, caseSssNo, last === first ? caseWsw : last]; // immer vier verschiedene Zeilen
  }
  if (level === 2) chosen = [caseSws, pick(rng, [caseWsw, caseSww]), caseSsw, caseSsW, caseWww];
  if (level === 3) chosen = [pick(rng, [caseSss, caseSws]), caseWswNo, caseSsw, caseSsW, pick(rng, [caseSww, caseWsw]), caseWww];
  const cases = shuffle(rng, chosen).map((m) => m(rng));
  const OPTIONS = ["genau ein Dreieck", "mehrere verschiedene Dreiecke", "kein Dreieck"];
  const rows: Inline[][][] = cases.map((c) => [[c.given], [selectM(OPTIONS, c.verdict, () => `Prüfe die Angaben mit einer Zeichnung. ${c.test}`)]]);
  const grid: Content = { t: "table", head: [["Angaben"], ["Es gibt …"]], rows };
  const wwwCase = cases.find((c) => c.kind === "www")!;
  const why = choiceBal(rng, "Man kann das Dreieck vergrößern oder verkleinern, die Winkel bleiben gleich.", [
    "Drei Winkel sind zu wenig Zahlen, man braucht mindestens vier Angaben.",
    "Winkel kann man nicht genau genug zeichnen.",
    "Ein Dreieck mit drei Winkeln ist immer rechtwinklig.",
    "Die Winkelsumme ist zu klein.",
    "Beim Vergrößern ändert sich die Winkelsumme, und dann passen die drei Winkel nicht mehr zusammen.",
  ], (option) => option.startsWith("Drei Winkel") || option.startsWith("Aus drei Winkeln")
    ? "Bei einem Dreieck mit drei Seiten reichen drei Angaben. Es kommt auf die Art der Angaben an. Was fehlt bei drei Winkeln?"
    : option.startsWith("Beim Vergrößern")
      ? "Zeichne ein doppelt so großes Dreieck mit denselben Winkeln. Wie groß ist dann die Winkelsumme?"
    : option.startsWith("Winkel kann") || option.startsWith("Die Winkelsumme")
      ? "Das ist keine Frage des Zeichnens oder der Winkelsumme. Auch mit genauen Winkeln lassen sich viele Dreiecke zeichnen. Warum?"
      : `Prüfe es mit den Winkeln ${wwwCase.given}. Ist einer davon 90°?`, 4);
  return {
    intro: [text("Mit drei Angaben kann man oft ein Dreieck zeichnen, aber nicht immer so, dass es eindeutig ist.")],
    steps: [
      { ...step("Wie viele Dreiecke gibt es mit diesen Angaben?", [grid],
        `Zeichne zuerst die Angaben der ersten Zeile (${cases[0].given}). Entsteht ein Dreieck, und lassen sich noch andere zeichnen?`,
        cases.map((c) => `Bei ${c.given} ${EXPL[c.kind]}.`).join("; ")),
        hintRetry: `Prüfe bei „${cases[0].given}“ zuerst, ob es überhaupt ein Dreieck gibt. Frage danach, ob die Angaben es festlegen: Passt ein Kongruenzsatz?` },
      step("Warum reichen drei Winkel nicht, um ein Dreieck festzulegen?", [why],
        `Die Winkel ${wwwCase.given} gehören zu einem Dreieck. Wie viele verschieden große Dreiecke kannst du damit zeichnen?`,
        "Aus drei Winkeln kann man zwei Dreiecke verschiedener Größe zeichnen, ohne dass sich ein Winkel ändert.; Dreiecke mit gleichen Winkeln sind nur ähnlich, aber nicht kongruent."),
    ],
  };
}

// ===========================================================================
// knobel-kong-streichholz: Streichholz-Dreiecke

/** alle nicht kongruenten Dreiecke (a ≤ b ≤ c) mit ganzzahligen Seiten und Umfang n */
function triples(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 1; a <= n; a++) for (let b = a; b <= n; b++) {
    const c = n - a - b;
    if (c >= b && a + b > c) out.push([a, b, c]);
  }
  return out;
}

function streichholz(level: Level, rng: Rng): Draft {
  const n = retry(() => {
    const v = level === 1 ? pick(rng, [9, 12, 13, 14, 15]) : level === 2 ? randInt(rng, 16, 21) : randInt(rng, 18, 26);
    return triples(v).length >= 3 ? v : null;
  });
  const all = triples(n);
  const maxSide = Math.floor((n - 1) / 2);
  const two = sample(rng, all, 2);
  const f = (name: string, t: [number, number, number]): Content => text(`${name}: `, ...shuffle(rng, t).flatMap((v, i): Inline[] => [i ? " und " : "", sgap(v, {
    width: 2,
    accept: `x >= 1 and x <= ${maxSide}`,
    acceptMessage: "Diese Seite passt nicht. Jede Seite hat mindestens 1 Streichholz und ist kürzer als die beiden anderen zusammen, sonst schließt sich das Dreieck nicht.",
    sum: { group: name, total: n, family: "streich", message: `Zusammen sind es nicht ${fmt(n)} Streichhölzer. Rechne die drei Seiten zusammen.` },
  })]));
  // Beispiel, das nicht geht: c mindestens n/2
  const bad = ((): [number, number, number] => { const c = Math.ceil(n / 2); const a = 2; return [a, n - a - c, c]; })();
  const bad0 = bad[0] + bad[1] <= bad[2];
  const reason = choiceBal(rng, "Zwei Seiten zusammen sind nicht länger als die dritte.", [
    "Die Streichhölzer reichen nicht für ein Dreieck.",
    "Alle drei Seiten müssen verschieden lang sein.",
    "Die längste Seite muss doppelt so lang sein wie die kürzeste.",
    "Die Seiten sind nicht gleich lang.",
    "Bei einem Dreieck muss die längste Seite genauso lang sein wie die beiden anderen zusammen.",
  ], (option) => option.startsWith("Die Streichhölzer")
    ? `Mit ${fmt(n)} Streichhölzern hast du selbst Dreiecke gelegt. Was ist bei (${bad.join(", ")}) anders?`
    : option.startsWith("Alle drei") || option.includes("nicht gleich lang")
      ? `Zähle die Seiten deiner Dreiecke: Gibt es welche mit zwei gleich langen Seiten? Prüfe dann (${bad.join(", ")}): Wie lang sind die beiden kürzeren Seiten zusammen?`
      : option.startsWith("Bei einem Dreieck muss die längste Seite genauso lang")
        ? `${bad[0]} + ${bad[1]} ist ${bad[0] + bad[1] === bad[2] ? "genau" : "kleiner als"} ${bad[2]}. Würde sich das Dreieck dann schließen? Probiere es mit Streichhölzern.`
        : `Vergleiche in (${bad.join(", ")}) die beiden kürzeren Seiten zusammen mit der längsten Seite.`, 4);
  void bad0;
  // Fehler: auch den Fall a + b = c mitzählen (das Dreieck ist dann nur eine Strecke)
  const withEqual = ((): number => { let cnt = 0; for (let a = 1; a <= n; a++) for (let b = a; b <= n; b++) { const c = n - a - b; if (c >= b && a + b >= c) cnt++; } return cnt; })();
  const steps: Step[] = [
    { ...step(`Du legst Dreiecke mit genau ${n} Streichhölzern. Jede Seite besteht aus ganzen Streichhölzern. Finde zwei Dreiecke, die nicht kongruent sind. Die Reihenfolge ist egal.`,
      [f("Dreieck 1", two[0]), f("Dreieck 2", two[1])],
      `Die drei Seiten ergeben zusammen ${fmt(n)}. Wie lang darf eine einzelne Seite höchstens sein, damit sich ein Dreieck schließt?`,
      `Zusammen müssen die Seiten ${fmt(n)} ergeben, und jede Seite muss kürzer sein als die Summe der beiden anderen.; Zum Beispiel ${two[0].join(", ")} und ${two[1].join(", ")}.`),
      hintRetry: `Die beiden kürzeren Seiten müssen zusammen länger sein als die längste. Wie lang darf die längste dann höchstens sein, wenn alle drei ${fmt(n)} ergeben?` },
  ];
  if (level >= 2) {
    steps.push(step(`Warum lässt sich mit (${bad.join(", ")}) kein Dreieck legen?`, [reason],
      `Welche Summe aus zwei Seiten musst du mit der dritten Seite vergleichen? Rechne ${bad[0]} + ${bad[1]}.`,
      `Die zwei kürzeren Seiten ${fmt(bad[0])} und ${fmt(bad[1])} sind zusammen ${fmt(bad[0] + bad[1])} lang. Das ist nicht länger als ${fmt(bad[2])}.; In jedem Dreieck müssen zwei Seiten zusammen länger sein als die dritte.`));
  }
  if (level === 3) {
    steps.push({ ...step(`Wie viele nicht kongruente Dreiecke gibt es mit ${n} Streichhölzern insgesamt?`, [text("Anzahl: ", sgap(all.length, { width: 2, mistakes: [mk(withEqual, "Du zählst einen Fall mit, in dem sich das Dreieck nicht schließt. Prüfe bei jeder Möglichkeit, ob zwei Seiten zusammen länger sind als die dritte.")] }))],
      "Gehe nach der kürzesten Seite vor: Prüfe für 1, 2, 3, … welche Längen der beiden anderen Seiten möglich sind.",
      `Alle Möglichkeiten: ${all.map((t) => `(${t.join(", ")})`).join(", ")}.; Das sind ${fmt(all.length)} verschiedene Dreiecke.`),
      hintRetry: "Ordne die Seiten der Größe nach (a ≤ b ≤ c) und beginne mit der kürzesten Seite 1." });
  }
  return { steps };
}

// ===========================================================================
// knobel-kong-karte: Der Kartenfehler

type V2 = [number, number];

/** Rechtwinkliges Dreieck mit Katheten p und q: Ecken [Scheitel, Endpunkt 1, Endpunkt 2], gedreht um k mal 90°, optional gespiegelt */
function rightTri(p: number, q: number, k: number, mirror: boolean): [V2, V2, V2] {
  const rot = (v: V2): V2 => { let [x, y] = v; for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [x, y]; };
  const e1 = rot(mirror ? [0, q] : [p, 0]);
  const e2 = rot(mirror ? [p, 0] : [0, q]);
  const pts: V2[] = [[0, 0], e1, e2];
  const minX = Math.min(...pts.map((v) => v[0])), minY = Math.min(...pts.map((v) => v[1]));
  return pts.map(([x, y]) => [x - minX, y - minY]) as [V2, V2, V2];
}

function karte(level: Level, rng: Rng): Draft {
  // Kongruentes Paar (p, q) und ein Dreieck, das nur ähnlich aussieht
  const [p, q] = level === 1 ? pick(rng, [[3, 4], [2, 5], [2, 4], [3, 5], [4, 5], [2, 3]]) : level === 2 ? pick(rng, [[3, 4], [2, 3], [4, 3], [3, 2]]) : pick(rng, [[2, 3], [1, 2], [2, 1], [3, 2], [1, 3]]);
  const decoy: V2 = level === 1
    ? pick(rng, [[p + 1, q], [p, q + 1]] as V2[])
    : level === 2
      ? ((p * q === 12) ? [2, 6] : (p * q === 6) ? [1, 6] : [p, q + 2]) as V2
      : [2 * p, 2 * q];
  const labels = shuffle(rng, ["A", "B", "C"]);
  // zwei Positionen des Paars, eine Position für das Dreieck daneben
  const slots = shuffle(rng, [0, 1, 2]);
  const pairSlots = [slots[0], slots[1]];
  const orient = () => ({ k: randInt(rng, 0, 3), mirror: coin(rng) });
  const oA = orient();
  const oB = retry(() => { const o = orient(); return o.k !== oA.k || o.mirror !== oA.mirror ? o : null; });
  const oD = orient();
  const W = 8; // Breite eines Feldes
  const tris = [0, 1, 2].map((slot): { pts: V2[]; label: string; role: "a" | "b" | "d" } => {
    const role: "a" | "b" | "d" = slot === pairSlots[0] ? "a" : slot === pairSlots[1] ? "b" : "d";
    const [pp, qq, o] = role === "d" ? [decoy[0], decoy[1], oD] : role === "a" ? [p, q, oA] : [p, q, oB];
    const t = rightTri(pp, qq, o.k, o.mirror);
    return { pts: t.map(([x, y]) => [x + slot * W + 1, y + 1] as V2), label: labels[slot], role };
  });
  const polygons = tris.map((t) => ({ points: t.pts as Pt[], label: t.label }));
  const board: Content = { t: "coord", xMax: 3 * W + 1, yMax: 8, xLabel: "x", yLabel: "y", polygons };
  const same = tris.filter((t) => t.role !== "d").map((t) => t.label).sort();
  const pairText = (x: string[]) => `Dreieck ${x[0]} und Dreieck ${x[1]}`;
  const pairs = [["A", "B"], ["A", "C"], ["B", "C"]].map(pairText);
  const rightPair = pairText(same);
  const other = tris.find((t) => t.role === "d")!.label;
  const choice1 = ((): Content => {
    const options = pairs;
    const answer = options.indexOf(rightPair);
    return {
      t: "choice", options, answer: [answer],
      mistakes: options.flatMap((o, i) => i === answer ? [] : [{
        option: i,
        message: `Zähle bei ${o.replace(" und ", " und bei ")} die Kästchen der beiden Seiten am rechten Winkel. Sind es dieselben Zahlen?`,
      }]),
    };
  })();
  const decoyHint = level === 2 ? `Flächeninhalt allein reicht nicht: Auch Dreiecke mit verschiedenen Seiten können ${fmt(p * q / 2)} Kästchen groß sein.` : level === 3 ? "Gleiche Form genügt nicht, auch die Größe muss gleich sein." : "Die Katheten müssen paarweise gleich lang sein.";
  const satz: Content = level === 1
    ? choiceBal(rng, `Beide Dreiecke haben die Katheten ${p} und ${q} und den rechten Winkel dazwischen: sws.`, [
      "wsw: eine Seite und zwei Winkel sind gleich.",
      "SsW: zwei Seiten und ein anderer Winkel sind gleich.",
      "Es gibt keinen passenden Satz.",
      `Die schräge Seite kann man Kästchen für Kästchen abzählen. Zusammen mit den Katheten ${p} und ${q} sind alle drei Seiten bekannt, also gilt sss.`,
    ], (option) => option.startsWith("sss") || option.includes("also gilt sss")
      ? "Die schrägen Seiten kannst du auf dem Gitter nicht abzählen. Welche Seiten kannst du lesen?"
      : option.startsWith("wsw")
        ? "Winkel kannst du hier nur an den rechten Winkeln ablesen. Welche Stücke kannst du noch lesen?"
        : "Welche zwei Seiten kannst du ablesen, und wie liegt der rechte Winkel zu ihnen?", 4)
    : level === 2
      ? choiceBal(rng, `Der Flächeninhalt ${fmt(p * q / 2)} kommt bei verschiedenen Dreiecken vor, zum Beispiel mit Katheten ${p} und ${q} oder ${decoy[0]} und ${decoy[1]}.`, [
        `Beide Dreiecke haben den Flächeninhalt ${fmt(p * q / 2)} Kästchen, also sind sie kongruent.`,
        "Das dritte Dreieck hat einen anderen rechten Winkel.",
        "Man darf Flächeninhalte nicht abzählen.",
        "Das dritte Dreieck ist gedreht.",
        "Bei gleichem Flächeninhalt sind die Dreiecke kongruent, sobald sie außerdem einen gleich großen Winkel haben, und alle drei haben einen rechten Winkel.",
      ], (option) => option.includes("also sind sie kongruent")
        ? `Vergleiche die Katheten von Dreieck ${other} mit denen der anderen. Sind sie gleich, obwohl der Flächeninhalt gleich ist?`
        : "Vergleiche die Katheten aller drei Dreiecke. Was unterscheidet das dritte Dreieck?", 4)
      : choiceBal(rng, `Dreieck ${other} hat die Katheten ${2 * p} und ${2 * q}: gleiche Form, aber doppelte Größe. Kongruente Dreiecke sind gleich groß.`, [
        `Dreieck ${other} hat dieselbe Form wie die beiden anderen, also ist es auch kongruent.`,
        "Es sind alle drei Dreiecke kongruent, weil sie einen rechten Winkel haben.",
        "Man kann es nicht sagen.",
        `Dreieck ${other} ist ein Spiegelbild der anderen, und Spiegelbilder sind nie kongruent.`,
        "Dreiecke mit doppelten Seitenlängen sind immer kongruent zu den kleineren, weil sie nur vergrößert wurden und alle Winkel gleich bleiben.",
      ], (option) => option.includes("dieselbe Form") || option.includes("weil sie einen rechten Winkel") || option.includes("vergrößert")
        ? `Zähle die Katheten von Dreieck ${other} und der anderen Dreiecke. Sind sie gleich lang oder nur im selben Verhältnis?`
        : "Vergleiche die Katheten aller drei Dreiecke Kästchen für Kästchen.", 4);
  const satzFrage = level === 1 ? "Mit welchem Kongruenzsatz kannst du das begründen?" : level === 2 ? "Warum reicht gleicher Flächeninhalt nicht? Welche Aussage stimmt?" : "Warum ist Dreieck " + other + " nicht kongruent zu den anderen? Welche Aussage stimmt?";
  return {
    intro: [text("Auf einer Karte sind drei Dreiecke eingezeichnet. Alle haben einen rechten Winkel. Zwei von ihnen sind kongruent.")],
    steps: [
      { ...step("Welche beiden Dreiecke sind kongruent?", [board, choice1],
        "Lies bei jedem Dreieck die Längen der beiden Seiten am rechten Winkel ab. Zähle dazu Kästchen.",
        `Die Katheten von ${rightPair.replace("Dreieck ", "").replace("Dreieck ", "")} sind ${fmt(p)} und ${fmt(q)} Kästchen lang. Das dritte Dreieck hat andere Katheten.; ${decoyHint}`),
        hintRetry: "Zähle die Katheten bei allen drei Dreiecken. Welche beiden Dreiecke haben dieselben Zahlen?" },
      step(satzFrage, [satz],
        level === 1 ? "Welche Stücke der zwei Dreiecke kannst du auf dem Gitter ablesen: Seiten, Winkel, welche?" : "Vergleiche die Katheten aller drei Dreiecke und rechne die Flächeninhalte aus.",
        level === 1 ? "Beide Dreiecke haben zwei gleich lange Katheten und den rechten Winkel dazwischen.; Das ist der Kongruenzsatz sws (zwei Seiten und der eingeschlossene Winkel)."
          : level === 2 ? `Die Dreiecke mit Katheten ${p} und ${q} haben den Flächeninhalt ${fmt(p * q / 2)}, das Dreieck mit ${decoy[0]} und ${decoy[1]} auch.; Gleicher Flächeninhalt reicht nicht für Kongruenz.`
            : `Dreieck ${other} hat die Katheten ${2 * p} und ${2 * q}, die anderen ${p} und ${q}.; Gleiche Form genügt nicht, kongruente Dreiecke sind gleich groß.`),
    ],
  };
}

// ===========================================================================
// knobel-kong-zweimal: Zwei Dreiecke aus denselben Angaben (SsW mit Winkel gegenüber der kürzeren Seite)

const seg = (from: Pt, to: Pt, extra: Record<string, unknown> = {}): FigureItem => ({ k: "segment", from, to, ...extra } as FigureItem);
const pointItem = (at: Pt, label: string): FigureItem => ({ k: "point", at, label });
const rpt = (p: Pt): Pt => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];

function zweimal(level: Level, rng: Rng): Draft {
  // Fälle: 2 = zwei Dreiecke, 1 = eines (a ≥ b), 0 = keines (a < b · sin α)
  const kind: 0 | 1 | 2 = level === 1 ? 2 : (pick(rng, level === 2 ? [1, 2] : [0, 1, 2]) as 0 | 1 | 2);
  const alpha = pick(rng, [30, 35, 40, 45]);
  const b = pick(rng, [8, 10, 12]); // in Kästchen, 1 Kästchen = 0,5 cm
  const s = b * Math.sin(deg(alpha));
  const a = retry(() => {
    const v = kind === 2 ? randInt(rng, Math.ceil(s) + 1, b - 1) : kind === 1 ? randInt(rng, b + 1, b + 2) : randInt(rng, 2, Math.floor(s) - 1);
    if (kind === 2) { const h = Math.sqrt(v * v - s * s); return h >= 1.5 ? v : null; }
    return v >= 2 ? v : null;
  });
  const disc = a * a - s * s;
  const sq = disc > 0 ? Math.sqrt(disc) : 0;
  const base = b * Math.cos(deg(alpha));
  const d1 = base - sq, d2 = base + sq;
  const dx = 2, dy = Math.ceil(s) + 2;
  const sh = (p: Pt): Pt => [p[0] + dx, p[1] + dy];
  const A: Pt = sh([0, 0]);
  const C: Pt = sh([base, -s]);
  const far = Math.max(d2, b) + 3;
  const rayEnd: Pt = sh([far, 0]);
  const items: FigureItem[] = [
    seg(A, rayEnd), seg(A, C), pointItem(A, "A"), pointItem(C, "C"),
    { k: "angle", at: A, a: rayEnd, b: C, label: `${alpha}°`, r: 2.6 } as FigureItem,
  ];
  const roles: Pt[] = [];
  const places: GridPointGap[] = [];
  const mistakesAt = (p: Pt[]): GridPointGap["mistakes"] => [
    { at: A, message: "A ist der Scheitel des Winkels, nicht der gesuchte Schnittpunkt." },
    { at: C, message: "C ist der Mittelpunkt des Kreises, nicht der Schnittpunkt." },
  ].filter(() => p.length >= 0);
  const circle: CircleGap = { gap: "circle", center: C, r: a, label: "Kreis um C" };
  if (kind === 2) {
    const B1: Pt = sh([d1, 0]), B2: Pt = sh([d2, 0]);
    roles.push(B1, B2);
    places.push(
      { gap: "gridpoint", label: "B₁", answer: rpt(B1), tolerance: 0.3, accept: [rpt(B2)], onCircles: [0], rayFrom: [A, rayEnd], distinctFrom: [1], mistakes: mistakesAt([]) },
      { gap: "gridpoint", label: "B₂", answer: rpt(B2), tolerance: 0.3, accept: [rpt(B1)], onCircles: [0], rayFrom: [A, rayEnd], distinctFrom: [0], mistakes: mistakesAt([]) },
    );
  } else if (kind === 1) {
    const B: Pt = sh([d2, 0]);
    roles.push(B);
    places.push({ gap: "gridpoint", label: "B", answer: rpt(B), tolerance: 0.3, onCircles: [0], rayFrom: [A, rayEnd], mistakes: mistakesAt([]) });
  }
  const width = Math.ceil(Math.max(far + dx, dx + a + base) + 2);
  const height = Math.ceil(dy + 2);
  const fig = (extra: Partial<Extract<Content, { t: "figure" }>>): Content => ({ t: "figure", width, height, grid: true, items, ...extra } as Content);
  const dist = (p: Pt) => p[0] - A[0];
  const cmOf = (kaestchen: number) => r1(kaestchen * 0.5);
  const steps: Step[] = [];
  const ctext = `${fmt(cmOf(a))} cm`;
  const bText = `${fmt(cmOf(b))} cm`;
  const countChoice: Content = {
    t: "choice", options: ["kein Dreieck", "genau ein Dreieck", "zwei verschiedene Dreiecke"], answer: [kind],
    mistakes: [0, 1, 2].filter((i) => i !== kind).map((i) => ({
      option: i,
      message: i === 0 ? "Prüfe, ob der Kreis um C den freien Schenkel überhaupt erreicht. Ist der Abstand von C zum Schenkel kleiner als der Radius?"
        : i === 1 ? "Der Kreis um C schneidet den freien Schenkel vielleicht öfter. Wie oft liegt ein Schnittpunkt auf dem Strahl, nicht dahinter?"
          : "Wie oft schneidet der Kreis um C den Schenkel auf der richtigen Seite von A? Zähle die Schnittpunkte auf dem Strahl.",
    })),
  };
  const intro = text(`Gegeben sind α = ${alpha}°, b = AC = ${bText} und a = BC = ${ctext}. Der Winkel α liegt bei A, die Seite a liegt ihm gegenüber. Der Punkt C und der Schenkel von A aus sind schon gezeichnet. Ein Kästchen sind 0,5 cm.`);
  if (level >= 2) steps.push({ ...step("Wie viele verschiedene Dreiecke ABC gibt es mit diesen Angaben?", [fig({}), countChoice],
    `Der Punkt B liegt auf dem freien Schenkel und hat von C den Abstand ${ctext}. Wie oft kann das passieren?`,
    kind === 2 ? "Der Kreis um C mit dem Radius a schneidet den Schenkel zweimal, auf dem Strahl liegen beide Schnittpunkte. Es gibt zwei verschiedene Dreiecke."
      : kind === 1 ? "Der Kreis um C schneidet den Strahl nur einmal. Der zweite Schnittpunkt liegt hinter A, also nicht auf dem Schenkel. Es gibt genau ein Dreieck."
        : "Der Kreis um C erreicht den Schenkel nicht, denn a ist kürzer als der Abstand von C zum Schenkel. Es gibt kein Dreieck."),
    hintRetry: "Zeichne den Kreis um C mit dem Radius a. Wo schneidet er den freien Schenkel?" });
  steps.push({ ...step(level === 1 ? "Zeichne den Kreis um C mit dem Radius a und setze alle Punkte B, die zu einem Dreieck passen. Beschrifte sie B₁ und B₂." : "Zeichne den Kreis um C mit dem Radius a und setze alle Punkte B, die zu einem Dreieck passen.",
    [fig({ compass: [circle], ...(places.length ? { place: places } : {}) })],
    `B liegt auf dem freien Schenkel und ist ${ctext} von C entfernt. Wo ist das?`,
    kind === 2 ? "Der Kreis um C mit dem Radius a schneidet den Schenkel in zwei Punkten B₁ und B₂.; Zu jedem der beiden Punkte gehört ein Dreieck ABC mit den gegebenen Angaben."
      : kind === 1 ? "Der Kreis um C mit dem Radius a schneidet den Strahl nur einmal.; Der zweite Schnittpunkt liegt auf der anderen Seite von A, er gehört nicht zum Schenkel."
        : "Der Kreis um C mit dem Radius a erreicht den Schenkel nicht.; Es gibt keinen Schnittpunkt, also kein Dreieck."),
    hintRetry: `Stich mit dem Zirkel in C ein und stelle den Radius ${ctext} ein. Welche Punkte des Schenkels liegen auf dem Kreis?` });
  {
    const tol = 0.2;
    let measure: Step;
    if (kind === 2) {
      const f1 = cmOf(d1), f2 = cmOf(d2);
      const geo = fig({ tool: "geodreieck", items: [...items, seg(C, sh([d1, 0])), seg(C, sh([d2, 0])), pointItem(sh([d1, 0]), "B₁"), pointItem(sh([d2, 0]), "B₂")] } as never);
      measure = { ...step("Miss die Strecken AB₁ und AB₂.",
        [geo, text("AB₁ = ", sgap(f1, { width: 4, decimal: true, unit: "cm", tolerance: tol })), text("AB₂ = ", sgap(f2, { width: 4, decimal: true, unit: "cm", tolerance: tol }))],
        "Lege das Geodreieck an A an. Beachte, dass ein Kästchen 0,5 cm ist, und miss bis B₁ und bis B₂.",
        `Gemessen ergeben sich etwa ${fmt(f1)} cm und ${fmt(f2)} cm.; Beide Strecken passen zu den Angaben, also gibt es zwei verschiedene Dreiecke.`),
        hintRetry: "B₁ ist der Punkt näher an A, B₂ der weiter entfernte. Miss von A aus." };
    } else if (kind === 1) {
      const f2 = cmOf(d2);
      const geo = fig({ tool: "geodreieck", items: [...items, seg(C, sh([d2, 0])), pointItem(sh([d2, 0]), "B")] } as never);
      measure = { ...step("Miss die Strecke AB.",
        [geo, text("AB = ", sgap(f2, { width: 4, decimal: true, unit: "cm", tolerance: tol }))],
        "Lege das Geodreieck an A an. Beachte, dass ein Kästchen 0,5 cm ist, und miss bis B.",
        `Gemessen ergibt sich etwa ${fmt(f2)} cm.; Der zweite Schnittpunkt lag hinter A, deshalb gibt es genau ein Dreieck.`),
        hintRetry: "Miss von A aus bis zum Punkt B, den du auf dem Schenkel gesetzt hast." };
    } else {
      const F: Pt = [C[0], A[1]];
      const fs = cmOf(s);
      const geo = fig({ tool: "geodreieck", items: [...items, seg(C, F, { dashed: true }), pointItem(F, "F")] } as never);
      measure = { ...step("Miss den kürzesten Abstand von C zum Schenkel, die Strecke CF.",
        [geo, text("CF = ", sgap(fs, { width: 4, decimal: true, unit: "cm", tolerance: tol }))],
        "Der kürzeste Abstand ist das Lot von C auf den Schenkel. Lege das Geodreieck so an, dass die Kante auf dem Schenkel liegt, und beachte, dass ein Kästchen 0,5 cm ist.",
        `Gemessen ergibt sich etwa ${fmt(fs)} cm.; Der Radius a = ${ctext} ist kürzer, der Kreis erreicht den Schenkel nicht, also gibt es kein Dreieck.`),
        hintRetry: "Das Lot steht senkrecht auf dem Schenkel. Miss von C aus bis zum Fußpunkt F." };
    }
    steps.push(measure);
  }
  const why = kind === 2
    ? choiceBal(rng, `Der Winkel α liegt der kürzeren Seite gegenüber. Der Kreis um C schneidet den Schenkel dann zweimal.`, [
      "Der Winkel α ist zu klein, deshalb passt er zu zwei Seiten.",
      "Die Seite a ist länger als b, deshalb gibt es zwei Dreiecke.",
      "Bei SsW gibt es immer zwei Dreiecke, egal wo der Winkel liegt.",
      "Es gibt nur ein Dreieck.",
      "Zu jeder Seite und jedem Winkel gibt es zwei Dreiecke, weil man den Schenkel nach links oder nach rechts legen kann.",
    ], (option) => option.startsWith("Der Winkel α ist")
      ? "Die Größe des Winkels allein erklärt es nicht. Vergleiche a und b: Welche Seite ist länger?"
      : option.startsWith("Die Seite a ist")
        ? `Vergleiche ${ctext} und ${bText}: Welche der beiden Seiten ist die längere?`
        : "Es kommt darauf an, wo der Winkel liegt. Liegt er der längeren Seite gegenüber, gibt es nur ein Dreieck.", 4)
    : kind === 1
      ? choiceBal(rng, "Der Winkel α liegt der längeren Seite gegenüber. Der zweite Schnittpunkt liegt hinter A.", [
        "Der Winkel α ist zu groß, deshalb gibt es nur ein Dreieck.",
        "Der Kreis um C ist zu klein, deshalb erreicht er den Schenkel nur einmal.",
        "Bei SsW gibt es immer genau ein Dreieck, egal wo der Winkel liegt.",
        "Der Kreis um C ist zu groß.",
        "Der Winkel α ist kleiner als 90°, deshalb gibt es bei SsW immer nur ein Dreieck, auch wenn die Seite a kürzer als b wäre.",
      ], (option) => option.startsWith("Der Winkel α ist")
        ? `Die Größe von α allein entscheidet nicht. Vergleiche die Seiten ${ctext} und ${bText}.`
        : option.startsWith("Der Kreis um C ist zu klein")
          ? "Der Kreis ist groß genug, er schneidet die Gerade durch den Schenkel sogar zweimal. Wo liegt der andere Schnittpunkt?"
        : option.startsWith("Der Kreis um C ist zu groß")
          ? "Die Größe allein erklärt es nicht. Vergleiche a und b und schau, wo die Schnittpunkte liegen."
          : "Bei SsW kommt es auf die Lage des Winkels an. Gegenüber welcher Seite liegt α hier?", 4)
      : choiceBal(rng, "Die Seite a ist kürzer als der Abstand von C zum Schenkel, der Kreis erreicht ihn nicht.", [
        "Der Winkel α ist zu klein, man kann ihn nicht anlegen.",
        "Die Seite a ist kürzer als b, und dann gibt es nie ein Dreieck.",
        "Man braucht einen dritten Winkel, damit es ein Dreieck gibt.",
        "Die Seite b ist länger als a, deshalb kann sich das Dreieck nur schließen, wenn man den Winkel α noch größer macht.",
      ], (option) => option.startsWith("Der Winkel")
        ? "Der Winkel lässt sich anlegen, er ist schon gezeichnet. Was passiert mit dem Kreis um C?"
        : option.startsWith("Die Seite a ist kürzer als b")
          ? "Auch wenn a kürzer als b ist, kann es Dreiecke geben. Entscheidend ist, ob a bis zum Schenkel reicht."
        : option.startsWith("Die Seite b")
          ? "Die Seite b ist schon gezeichnet. Entscheidend ist die Seite a: Reicht sie bis zum Schenkel?"
          : "Mit der Seite a und dem Winkel α wäre ein Dreieck festgelegt, wenn der Kreis den Schenkel erreichte. Erreicht er ihn?", 4);
  steps.push(step("Welche Begründung stimmt?", [why],
    kind === 0 ? "Vergleiche den Radius des Kreises mit dem Abstand von C zum freien Schenkel." : "Vergleiche die Längen von a und b. Gegenüber welcher Seite liegt der Winkel α?",
    kind === 2 ? `Der Winkel α liegt der kürzeren Seite a gegenüber (a = ${ctext} ist kürzer als b = ${bText}).; Dann schneidet der Kreis um C den Schenkel zweimal, und es gibt zwei verschiedene Dreiecke.`
      : kind === 1 ? `Der Winkel α liegt der längeren Seite a gegenüber (a = ${ctext} ist länger als b = ${bText}).; Der zweite Schnittpunkt liegt hinter A, also ist das Dreieck eindeutig (Kongruenzsatz SsW).`
        : "Der Kreis erreicht den Schenkel nicht.; Mit diesen Angaben gibt es kein Dreieck."));
  void dist; void roles; void table;
  return { intro: [intro], steps };
}

// ===========================================================================

export const k7Knobel4Blocks: BlockDef[] = [
  block("knobel-kong-reichen", ALL, reichen),
  block("knobel-kong-streichholz", ALL, streichholz),
  block("knobel-kong-karte", ALL, karte),
  block("knobel-kong-zweimal", ALL, zweimal),
];
