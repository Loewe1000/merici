// Klasse 8 · Kapitel 4 · Lineare Funktionen: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Offene Antworten (zum Beispiel „Nenne eine Steigung …“) prüft die App über eine Bedingung (accept, distinct) oder die Lage
// gesetzter Punkte (onLine); Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, GridPointGap, NumberGap, Pt, TermGap } from "../types";
import {
  ALL, block, choose, dot, type Draft, fmt, gcd, mk, pick, randInt, retry, sample, keyedChoice, selectM, sgap, st, table, text, ugap,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

const pa = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const clean = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
const eur = (v: number) => (Number.isInteger(v) ? `${v} €` : `${v.toFixed(2).replace(".", ",")} €`);
/** Funktionsterm für die Anzeige: „−2x − 3“, „x + 1“, „0,5x“ */
const fxText = (m: number, b: number) => `${m === 1 ? "" : m === -1 ? "−" : fmt(m)}x${b === 0 ? "" : b > 0 ? ` + ${fmt(b)}` : ` − ${fmt(-b)}`}`;
/** höchstens zwei Nachkommastellen, echt zwischen lo und hi, möglichst nah an lo + part · (hi − lo) */
const between = (lo: number, hi: number, part: number, not?: number) => {
  const want = (lo + part * (hi - lo)) * 100;
  const all: number[] = [];
  for (let k = Math.floor(lo * 100) + 1; k / 100 < hi - 1e-9; k++) if (k / 100 > lo + 1e-9 && (not === undefined || Math.abs(k / 100 - not) > 1e-9)) all.push(k);
  return all.sort((u, v) => Math.abs(u - want) - Math.abs(v - want))[0] / 100;
};
const sgnWord = (v: number) => (v < 0 ? "nach unten" : "nach oben");

// ===========================================================================
// knobel-lin-bedingung: Geraden mit Bedingung

function bedingung(level: Lvl, rng: () => number): Draft {
  // Gerade durch P(0 | b), Nullstelle zwischen p und q (gleiches Vorzeichen)
  const cfg = retry(() => {
    const bAbs = level === 1 ? pick(rng, [4, 6, 8, 9, 10, 12]) : randInt(rng, 2, 12);
    const b = level === 3 && rng() < 0.5 ? -bAbs : bAbs;
    const side = level === 3 && rng() < 0.5 ? -1 : 1;
    const p = randInt(rng, 1, 7), q = randInt(rng, p + 1, 8);
    if (level === 1 && (bAbs % p !== 0 || bAbs % q !== 0 || q / p < 1.4)) return null;
    if (level >= 2 && (!clean(bAbs / p) || !clean(bAbs / q))) return null;
    if (level >= 2 && Number.isInteger(bAbs / p) && Number.isInteger(bAbs / q)) return null;
    return { b, side, p: side * p, q: side * q };
  });
  const { b, side } = cfg;
  const lo0 = Math.min(cfg.p, cfg.q), hi0 = Math.max(cfg.p, cfg.q); // Stellen, lo0 < hi0
  const slopeAt = (x: number) => -b / x;
  const [mLo, mHi] = [slopeAt(lo0), slopeAt(hi0)].sort((u, v) => u - v);
  const win = side > 0
    ? { xMin: -2, xMax: 9 } : { xMin: -9, xMax: 2 };
  const winY = b > 0 ? { yMin: -2, yMax: Math.max(10, b + 2) } : { yMin: Math.min(-10, b - 2), yMax: 2 };
  const coord: Content = {
    t: "coord", ...win, ...winY,
    points: [{ at: [0, b], label: "P", place: "ne" }],
    vlines: [{ x: lo0, label: `x = ${fmt(lo0)}` }, { x: hi0, label: `x = ${fmt(hi0)}` }],
  };
  const intro = [
    text(`Eine Gerade geht durch den Punkt P(0 | ${fmt(b)}). Sie soll die x-Achse zwischen x = ${fmt(lo0)} und x = ${fmt(hi0)} schneiden.`),
    coord,
  ];
  const mk2 = (v: number, msg: string) => (clean(v) && Math.abs(v) > 1e-9 ? [mk(v, msg)] : []);
  const gapSlope = (m: number, x0: number): NumberGap => sgap(m, {
    width: 5, decimal: true,
    mistakes: [
      ...mk2(-m, "Prüfe das Vorzeichen: Läuft die Gerade nach rechts nach oben oder nach unten? Was heißt das für die Steigung?"),
      ...mk2(x0 / b, "Die Steigung ist die Änderung nach oben geteilt durch die Änderung nach rechts, nicht umgekehrt."),
    ],
  });
  const step2 = st(
    `Die Gerade geht durch P und trifft die x-Achse genau an einer Grenze. Welche Steigung hat sie, wenn sie die x-Achse bei x = ${fmt(lo0)} trifft? Und welche bei x = ${fmt(hi0)}?`,
    [text(`Bei x = ${fmt(lo0)}: m = `, gapSlope(slopeAt(lo0), lo0), `   Bei x = ${fmt(hi0)}: m = `, gapSlope(slopeAt(hi0), hi0))],
    "Zeichne ein Steigungsdreieck zwischen P und dem Punkt auf der x-Achse. Wie weit geht es nach rechts oder links, wie weit nach oben oder unten?",
    `Von P(0 | ${fmt(b)}) bis zum Punkt (${fmt(lo0)} | 0): ${fmt(Math.abs(b))} Kästchen ${sgnWord(-b)}, ${fmt(Math.abs(lo0))} Kästchen ${lo0 > 0 ? "nach rechts" : "nach links"}. Teile die Änderung nach oben durch die Änderung nach rechts.`,
    `Steigung = Änderung nach oben : Änderung nach rechts.; Bei x = ${fmt(lo0)}:\n${pa(-b)} : ${pa(lo0)} = ${fmt(slopeAt(lo0))};\nBei x = ${fmt(hi0)}:\n${pa(-b)} : ${pa(hi0)} = ${fmt(slopeAt(hi0))}`,
  );
  step2.keyInstruction = `Die Gerade geht durch P und trifft die x-Achse genau an einer Grenze. Welche Steigung hat sie dann bei x = ${fmt(lo0)} und welche bei x = ${fmt(hi0)}?`;
  const slopeAccept = `x > ${dot(mLo)} and x < ${dot(mHi)}`;
  const slopeField = (answer: number): NumberGap => sgap(answer, {
    width: 6, decimal: true, accept: slopeAccept, distinct: "m",
    acceptMessage: `Mit dieser Steigung trifft die Gerade die x-Achse nicht zwischen ${fmt(lo0)} und ${fmt(hi0)}. Vergleiche sie mit den beiden Grenz-Steigungen.`,
    mistakes: [mk(mLo, "Das ist eine Grenz-Steigung. Dann trifft die Gerade die x-Achse genau an der Grenze, nicht dazwischen."), mk(mHi, "Das ist eine Grenz-Steigung. Dann trifft die Gerade die x-Achse genau an der Grenze, nicht dazwischen.")],
  });
  // Beispiel-Lösungen mit höchstens zwei Nachkommastellen
  const short = (v: number, other: number) => (clean(v) ? v : other);
  const exM = short((mLo + mHi) / 2, between(mLo, mHi, 0.5));
  const exM2 = short(Number((mLo + (mHi - mLo) / 4).toPrecision(6)), between(mLo, mHi, 0.25, exM));
  const step3 = st(
    `Nenne zwei verschiedene Steigungen m, bei denen y = m · x + ${fmt(b)} die x-Achse zwischen x = ${fmt(lo0)} und x = ${fmt(hi0)} schneidet.`.replace("+ −", "− "),
    [text("m = ", slopeField(exM), "   m = ", slopeField(exM2))],
    "Die beiden Steigungen aus dem letzten Schritt sind die Grenzen. Welche Zahlen liegen dazwischen?",
    `Die Grenzen sind ${fmt(mLo)} und ${fmt(mHi)}. Nimm eine Zahl zwischen ihnen, zum Beispiel die Mitte.`,
    `Erlaubt sind alle Steigungen zwischen ${fmt(mLo)} und ${fmt(mHi)}.; Zum Beispiel ${fmt(exM)}.`,
  );
  const step4 = st(
    "Die Nullstelle rückt weiter von der y-Achse weg, die Gerade geht weiter durch P. Was passiert mit der Steigung? Welche Begründung stimmt?",
    [keyedChoice(choose(rng, "Der Abstand von P zur x-Achse bleibt gleich, der Weg zur Seite wird länger, also wird die Gerade flacher.", [
      "Die Steigung hängt nur vom Punkt P ab.",
      "Die Gerade wird steiler, denn sie muss weiter nach rechts ansteigen.",
      "Die Steigung ist Höhe geteilt durch Strecke. Die Strecke wird länger und die Höhe wächst mit, deshalb bleibt die Steigung bei jeder Nullstelle gleich.",
    ], [
      "Das stimmt nicht: Ändert sich das Ziel auf der x-Achse, ändert sich das Steigungsdreieck und damit die Steigung.",
      `Vergleiche deine zwei Grenz-Steigungen: ${fmt(slopeAt(lo0))} bei x = ${fmt(lo0)} und ${fmt(slopeAt(hi0))} bei x = ${fmt(hi0)}. Welche ist betragsmäßig kleiner?`,
      "Der Abstand von P zur x-Achse ist immer derselbe. Was ändert sich dann am Steigungsdreieck?",
    ]), "Die Höhe von P bleibt gleich, der Weg zur x-Achse wird länger, also wird die Gerade flacher.", [
      "Die Steigung hängt nur vom Punkt P ab.",
      "Die Gerade wird steiler, denn sie muss weiter nach rechts ansteigen.",
      "Die Steigung ist Höhe geteilt durch Strecke. Die Strecke wird länger und die Höhe wächst mit, deshalb bleibt die Steigung bei jeder Nullstelle gleich.",
    ])],
    "Vergleiche die beiden Grenz-Steigungen. Welche ist betragsmäßig kleiner, und welche Stelle gehört dazu?",
    "Der Abstand von P zur x-Achse bleibt gleich. Das Steigungsdreieck wird zur Seite länger. Was geschieht mit der Steilheit?",
    "Gleicher Abstand zur x-Achse, aber ein längerer Weg zur Seite bedeutet eine flachere Gerade.; Deshalb hat die weiter entfernte Stelle den kleineren Betrag der Steigung.",
  );
  step4.keyInstruction = "Wie hängen die Steigung und die Lage der Nullstelle zusammen? Welche Begründung stimmt?";
  return { intro, steps: [step2, step3, step4] };
}

// ===========================================================================
// knobel-lin-ausreisser: Welcher Punkt gehört nicht dazu?

function ausreisser(level: Lvl, rng: () => number): Draft {
  const letters = ["A", "B", "C", "D", "E"];
  const cfg = retry(() => {
    const m = level === 1 ? pick(rng, [1, 2, 3, -1, -2]) : level === 2 ? pick(rng, [-3, -2, -1, 1, 2, 3, 0.5, -0.5]) : pick(rng, [-2, -1.5, -0.5, 0.5, 1.5, 2.5, -2.5]);
    const b = randInt(rng, -3, 3);
    // x-Werte: Stufe 1 aufeinanderfolgend, sonst verschiedene Schrittweiten (bei Bruch-Steigung gerade Schritte)
    const step = Number.isInteger(m) ? 1 : 2;
    const x0 = randInt(rng, -4, 0);
    let xs = Array.from({ length: 5 }, (_, i) => x0 + i * step);
    if (level === 3) xs = sample(rng, Array.from({ length: 11 }, (_, i) => x0 - 1 + i * (Number.isInteger(m) ? 1 : 2)).filter((x) => Math.abs(x) <= 7), 5).sort((u, v) => u - v);
    const ys = xs.map((x) => m * x + b);
    if (ys.some((y) => !Number.isInteger(y) || Math.abs(y) > 9)) return null;
    // Ausreißer: kleine Abweichung in y
    const idx = randInt(rng, 0, 4);
    const delta = pick(rng, [-2, -1, 1, 2]);
    const bad = ys[idx] + delta;
    if (Math.abs(bad) > 9) return null;
    const pts: Pt[] = xs.map((x, i) => [x, i === idx ? bad : ys[i]] as Pt);
    // auf der Geraden müssen zwei freie Gitterpunkte für den neuen Punkt F bleiben (Stufe 4)
    let free = 0;
    for (let x = -9; x <= 9; x++) if (Number.isInteger(m * x + b) && Math.abs(m * x + b) <= 9 && !xs.includes(x)) free++;
    if (free < 2) return null;
    // der Ausreißer liegt nicht auf der Geraden durch die anderen vier und ist nicht gerade der erste/letzte, damit man nicht nur an den Rändern sucht
    return { m, b, xs, pts, idx };
  });
  const { m, b, xs, pts, idx } = cfg;
  const label = (i: number) => `${letters[i]}(${fmt(pts[i][0])} | ${fmt(pts[i][1])})`;
  const good = [0, 1, 2, 3, 4].filter((i) => i !== idx);
  const slopeOf = (i: number, j: number) => (pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]);
  const rows = pts.map((p, i) => [`${letters[i]}`, `${fmt(p[0])}`, `${fmt(p[1])}`]);
  const intro = [text("Fünf Punkte sind gegeben. Vier von ihnen liegen auf einer Geraden, ein Punkt nicht. Du findest ihn, ohne zu zeichnen."), table(["Punkt", "x", "y"], rows)];
  const options = [0, 1, 2, 3, 4].map(label);
  const wrongHint = (option: string) => {
    const i = options.indexOf(option);
    const partner = good.find((g) => g !== i) as number;
    const second = good.find((g) => g !== i && g !== partner) as number;
    return `Die Steigung von ${letters[i]} nach ${letters[partner]} ist ${fmt(slopeOf(i, partner))}, von ${letters[i]} nach ${letters[second]} ist sie auch ${fmt(slopeOf(i, second))}. Das spricht dafür, dass ${letters[i]} auf der Geraden liegt. Bei welchem Punkt kommt eine andere Steigung heraus?`;
  };
  const step1 = st(
    "Welcher Punkt liegt nicht auf der Geraden durch die anderen vier? Prüfe es mit den Steigungen zwischen den Punkten.",
    [{ t: "choice", options, answer: [idx], mistakes: options.flatMap((o, i) => (i === idx ? [] : [{ option: i, message: wrongHint(o) }])) }],
    "Auf einer Geraden ist die Steigung zwischen je zwei Punkten gleich. Berechne die Steigung zwischen verschiedenen Punktpaaren, nicht nur zwischen Nachbarn.",
    "Vergleiche die Steigungen verschiedener Paare. Bei welcher Rechnung kommt etwas anderes heraus als sonst?",
    `Zwischen je zwei der vier anderen Punkte ist die Steigung ${fmt(m)}.; Der Punkt ${letters[idx]} weicht ab, seine Steigungen zu den anderen Punkten sind anders.`,
  );
  const wrongSlopes = [slopeOf(idx, good[0]), slopeOf(idx, good[1])].filter((v) => clean(v) && Math.abs(v - m) > 1e-9);
  const step2 = st(
    `Wie groß ist die Steigung der Geraden durch die vier Punkte, die zusammenpassen?`,
    [text("m = ", sgap(m, { width: 5, decimal: true, mistakes: wrongSlopes.map((v) => mk(v, `Dafür hast du den Punkt ${letters[idx]} benutzt, der nicht auf der Geraden liegt. Nimm zwei Punkte, die zusammenpassen.`)) }))],
    "Wähle zwei der vier Punkte aus, die zusammenpassen. Berechne y₂ − y₁ und x₂ − x₁.",
    `Die Steigung ist (y₂ − y₁) : (x₂ − x₁). Nimm zum Beispiel ${letters[good[0]]} und ${letters[good[1]]}.`,
    `Zum Beispiel mit ${letters[good[0]]} und ${letters[good[1]]}: (${fmt(pts[good[1]][1])} − ${pa(pts[good[0]][1])}) : (${fmt(pts[good[1]][0])} − ${pa(pts[good[0]][0])}) = ${fmt(m)}.`,
  );
  const eq: TermGap = {
    gap: "term", answer: `${dot(m)}x${b === 0 ? "" : b > 0 ? `+${b}` : `${b}`}`, vars: ["x"], fraction: true, width: 12,
    mistakes: [
      ...(b !== 0 ? [{ term: `${dot(m)}x`, message: "Der y-Achsenabschnitt fehlt. Lies b ab oder setze einen der Punkte ein." }] : []),
      ...(b !== 0 ? [{ term: `${dot(m)}x${-b > 0 ? "+" : ""}${-b}`, message: "Prüfe das Vorzeichen von b: Setze einen der Punkte in deine Gleichung ein. Stimmt sie?" }] : []),
    ],
  };
  const step3 = st(
    "Schreibe die Gleichung der Geraden auf.",
    [text("f(x) = ", eq)],
    "Die Gleichung hat die Form f(x) = m · x + b. Die Steigung kennst du. Wie bekommst du b?",
    `Setze einen der vier Punkte, zum Beispiel ${label(good[0])}, in f(x) = ${fmt(m)} · x + b ein und löse nach b.`,
    `m = ${fmt(m)}, b = ${fmt(b)}, also f(x) = ${fxText(m, b)}.; Probe mit ${label(good[0])}: ${fmt(m)} · ${pa(pts[good[0]][0])} ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b))} = ${fmt(pts[good[0]][1])}.`,
  );
  // neuen Punkt auf die Gerade setzen
  const winX = { xMin: -9, xMax: 9 }, winY = { yMin: -9, yMax: 9 };
  const free = retry(() => {
    const cand: Pt[] = [];
    for (let x = -9; x <= 9; x++) {
      const y = m * x + b;
      if (Number.isInteger(y) && Math.abs(y) <= 9 && !xs.includes(x)) cand.push([x, y]);
    }
    return cand.length >= 2 ? cand : null;
  });
  const [n1, n2] = sample(rng, free, 2);
  const place: GridPointGap[] = [{ gap: "gridpoint", label: "F", answer: n1, onLine: [n1, n2], awayFrom: good.map((g) => pts[g]) }];
  const gridContent: Content = { t: "coord", ...winX, ...winY, points: pts.map((p, i) => ({ at: p, label: letters[i] })), place };
  const step4 = st(
    `Setze einen neuen Punkt F so, dass er auf der Geraden liegt. Er soll nicht auf einem der Punkte ${good.map((g) => letters[g]).join(", ")} liegen.`,
    [gridContent],
    `Gehe von einem Punkt der Geraden mit der Steigung ${fmt(m)} weiter: Wie viele Kästchen nach rechts, wie viele nach oben oder unten?`,
    `Setze für x eine Zahl in f(x) = ${fxText(m, b)} ein. Dort steht dann dein Punkt (x | f(x)).`,
    "Jeder Punkt (x | f(x)) liegt auf der Geraden.; Zum Beispiel " + `(${fmt(n1[0])} | ${fmt(n1[1])}).`,
  );
  step4.keyInstruction = `Setze einen neuen Punkt F so, dass er auf die Gerade fällt. Er soll nicht auf einem der Punkte ${good.map((g) => letters[g]).join(", ")} liegen.`;
  return { intro, steps: [step1, step2, step3, step4] };
}

// ===========================================================================
// knobel-lin-tarife: Zwei Handytarife

function tarife(level: Lvl, rng: () => number): Draft {
  const cfg = retry(() => {
    if (level === 1) {
      const a = pick(rng, [0.05, 0.1, 0.15, 0.2]);
      const b = Math.round((a + pick(rng, [0.05, 0.1, 0.15])) * 100) / 100;
      const g = pick(rng, [3, 4, 5, 6, 8, 9, 10, 12, 15]);
      const x0 = g / (b - a);
      return Math.abs(x0 - Math.round(x0)) < 1e-9 && x0 >= 20 && x0 <= 100 ? { gA: g, a, gB: 0, b, x0: Math.round(x0) } : null;
    }
    if (level === 2) {
      const a = pick(rng, [0.05, 0.08, 0.1, 0.12, 0.15]);
      const b = Math.round((a + pick(rng, [0.05, 0.1, 0.15])) * 100) / 100;
      const gB = pick(rng, [1, 2, 3]);
      const gA = gB + pick(rng, [2, 3, 4, 5, 6]);
      const x0 = (gA - gB) / (b - a);
      return Math.abs(x0 - Math.round(x0)) < 1e-9 && x0 >= 20 && x0 <= 120 ? { gA, a, gB, b, x0: Math.round(x0) } : null;
    }
    // Stufe 3: Tarif A: Flatrate (feste Summe), Tarif B: Minutenpreis
    const f = pick(rng, [6, 8, 9, 10, 12, 15, 18, 20]);
    const b = pick(rng, [0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3]);
    const x0 = f / b;
    return Math.abs(x0 - Math.round(x0)) < 1e-9 && x0 >= 30 && x0 <= 160 ? { gA: f, a: 0, gB: 0, b, x0: Math.round(x0) } : null;
  });
  const swap = rng() < 0.5; // Tarif A ist mal der mit Grundgebühr, mal der nur mit Minutenpreis
  const { x0 } = cfg;
  const [gA, a, gB, b] = swap ? [cfg.gB, cfg.b, cfg.gA, cfg.a] : [cfg.gA, cfg.a, cfg.gB, cfg.b];
  const flat = level === 3;
  const costA = (x: number) => gA + a * x;
  const costB = (x: number) => gB + b * x;
  const termStr = (g: number, r: number) => `${g === 0 ? "" : dot(g)}${g === 0 ? "" : r === 0 ? "" : "+"}${r === 0 ? "" : `${dot(r)}x`}`;
  const desc = (name: string, g: number, r: number) => (r === 0
    ? `${name} ist eine Flatrate: ${eur(g)} im Monat, so viel man auch telefoniert.`
    : g === 0 ? `${name} hat keine Grundgebühr und kostet ${eur(r)} je Minute.` : `${name} hat ${eur(g)} Grundgebühr im Monat und kostet ${eur(r)} je Minute.`);
  const descA = desc("Tarif A", gA, a);
  const descB = desc("Tarif B", gB, b);
  const intro = [text(`${descA} ${descB} Die Zahl x steht für die Minuten im Monat, f(x) und g(x) für die Kosten in Euro.`)];
  const termA = termStr(gA, a);
  const termB = termStr(gB, b);
  const mkTerm = (answer: string, wrong: { term: string; message: string }[]): TermGap => ({ gap: "term", answer, vars: ["x"], fraction: true, width: 12, mistakes: wrong.filter((w) => w.term !== answer) });
  void flat;
  const eqA = mkTerm(termA, [
    ...(a > 0 && gA > 0 ? [{ term: `${dot(gA)}x`, message: "Die Grundgebühr zahlt man einmal, nicht für jede Minute. Sie wird nicht mit x multipliziert." }] : []),
    ...(a > 0 && gA > 0 ? [{ term: `${dot(a)}+${dot(gA)}x`, message: "Die Grundgebühr gehört nicht zu x: Sie wird einmal bezahlt. Der Preis je Minute wird mit x multipliziert." }] : []),
  ]);
  const eqB = mkTerm(termB, b === 0
    ? [{ term: `${dot(gB)}x`, message: "Eine Flatrate kostet immer gleich viel, x kommt nicht vor." }]
    : gB > 0
    ? [{ term: `${dot(gB)}x`, message: "Die Grundgebühr zahlt man einmal, nicht für jede Minute." }, { term: `${dot(b)}+${dot(gB)}x`, message: "Der Preis je Minute wird mit x multipliziert, die Grundgebühr wird einmal bezahlt." }]
    : [{ term: `${dot(b)}+x`, message: "Der Preis je Minute wird mit x multipliziert, nicht addiert." }]);
  const step1 = st(
    "Schreibe die beiden Kostenfunktionen auf: f(x) für Tarif A und g(x) für Tarif B.",
    [text("f(x) = ", eqA), text("g(x) = ", eqB)],
    "Welche Kosten fallen einmal an, und welche hängen von den Minuten ab? Die Kosten je Minute werden mit x multipliziert.",
    flat ? "Bei einer Flatrate hängen die Kosten nicht von x ab. Wie schreibt man dann f(x)?" : "Schreibe zuerst die Kosten für 10 Minuten auf. Wie ändert sich die Rechnung, wenn du 10 durch x ersetzt?",
    `f(x) = ${termA.replace("+", " + ")}.; g(x) = ${termB.replace("+", " + ")}.`.replace(/(\d)\.(\d)/g, "$1,$2"),
  );
  const step2 = st(
    "Bei wie vielen Minuten kosten beide Tarife gleich viel? Setze f(x) und g(x) gleich.",
    [text("Beide Tarife kosten bei ", sgap(x0, { width: 4, signed: false, unit: "Minuten", mistakes: [
      ...(a === 0 ? [mk(Math.round(gA / (b + 0.0)), "")].filter((v) => v.message) : []),
      ...(gA - gB > 0 && a > 0 ? [mk(Math.round((gA - gB) / (b + a)), "Beim Auflösen wird x-Glied von x-Glied abgezogen, nicht addiert. Forme die Gleichung noch einmal um.")] : []),
      ...(Math.round(costA(x0)) !== x0 ? [mk(Math.round(costA(x0)), "Das sind die Kosten in Euro. Gesucht sind die Minuten, bei denen die Kosten gleich sind.")] : []),
    ] }), " gleich viel.")],
    "Setze die beiden Terme gleich und löse die Gleichung nach x.",
    "Bringe die Glieder mit x auf eine Seite und die Zahlen auf die andere. Welche Gleichung entsteht, und durch welche Zahl teilst du dann?",
    `Gleichsetzen: ${termA.replace("+", " + ")} = ${termB.replace("+", " + ")}.; Glieder mit x auf eine Seite, Zahlen auf die andere: ${fmt(Math.round(Math.abs(gA - gB) * 100) / 100)} = ${fmt(Math.round(Math.abs(b - a) * 100) / 100)}x.; Durch ${fmt(Math.round(Math.abs(b - a) * 100) / 100)} teilen: x = ${x0}.`.replace(/(\d)\.(\d)/g, "$1,$2"),
  );
  // welcher Tarif ist günstiger?
  const before = Math.max(5, Math.round((x0 * 0.5) / 5) * 5), after = Math.round((x0 * 1.6) / 10) * 10 === x0 ? x0 + 20 : Math.round((x0 * 1.6) / 10) * 10;
  const aCheaperBefore = costA(before) < costB(before);
  const step3 = st(
    "Welcher Tarif ist bei wenigen und welcher bei vielen Minuten günstiger? Prüfe beide Stellen.",
    [{ t: "text", parts: [`Bei ${before} Minuten ist `, selectM(["Tarif A", "Tarif B"], aCheaperBefore ? 0 : 1, () => `Rechne die Kosten bei ${before} Minuten für beide Tarife aus und vergleiche.`), ` günstiger. Bei ${after} Minuten ist `, selectM(["Tarif A", "Tarif B"], aCheaperBefore ? 1 : 0, () => `Rechne die Kosten bei ${after} Minuten für beide Tarife aus und vergleiche.`), " günstiger."] }],
    "Setze die Minuten in f(x) und g(x) ein und vergleiche die beiden Ergebnisse.",
    `Bei ${before} Minuten: f(${before}) und g(${before}). Welcher Wert ist kleiner?`,
    `Bei ${before} Minuten: f = ${fmt(Math.round(costA(before) * 100) / 100)} €, g = ${fmt(Math.round(costB(before) * 100) / 100)} €.; Bei ${after} Minuten: f = ${fmt(Math.round(costA(after) * 100) / 100)} €, g = ${fmt(Math.round(costB(after) * 100) / 100)} €.`,
  );
  const steps = [step1, step2, step3];
  if (flat) {
    steps.push(st(
      `Ab wie vielen ganzen Minuten im Monat ist ${swap ? "Tarif B" : "Tarif A"} (die Flatrate) günstiger als ${swap ? "Tarif A" : "Tarif B"}? Berechne dazu, wo beide Tarife gleich viel kosten.`,
      [text("Ab ", sgap(x0 + 1, { width: 4, signed: false, unit: "Minuten", mistakes: [mk(x0, `Bei ${x0} Minuten kosten beide Tarife gleich viel, die Flatrate ist dann nicht günstiger.`)] }), " ist die Flatrate günstiger.")],
      "Bei der Schnittstelle kosten beide gleich viel. Ab wann ist die Flatrate günstiger, nicht nur gleich teuer?",
      "Wann wird der Minutentarif teurer als die Flatrate?",
      `Bei ${x0} Minuten kosten beide Tarife ${eur(Math.round(costA(x0) * 100) / 100)}.; Mit einer Minute mehr wird der Minutentarif teurer: ab ${x0 + 1} Minuten ist die Flatrate günstiger.`,
    ));
  } else {
    const c = pick(rng, [30, 40, 50, 60, 80, 100, 150].filter((v) => Math.abs(v - x0) >= 10));
    const diff = Math.round(Math.abs(costA(c) - costB(c)) * 100) / 100;
    steps.push(st(
      `Ein Kind telefoniert etwa ${c} Minuten im Monat. Wie viel spart es im Monat, wenn es den günstigeren Tarif nimmt?`,
      [text("Es spart ", sgap(diff, { width: 5, signed: false, decimal: true, money: true, mistakes: [mk(Math.round(Math.max(costA(c), costB(c)) * 100) / 100, "Das ist der Preis des teureren Tarifs. Wie viel Euro ist der Unterschied?")] }), " im Monat.")],
      `Rechne die Kosten beider Tarife bei ${c} Minuten aus. Was ist der Unterschied?`,
      `f(${c}) und g(${c}) berechnen, dann das kleinere vom größeren abziehen.`,
      `f(${c}) = ${fmt(Math.round(costA(c) * 100) / 100)} €, g(${c}) = ${fmt(Math.round(costB(c) * 100) / 100)} €.; Unterschied: ${fmt(diff)} €.`,
    ));
  }
  // Knobelkern (rückwärts): feste Gebühr bzw. Minutenpreis so wählen, dass sich die Tarife bei m Minuten treffen
  {
    const [fixName, otherName] = swap ? ["Tarif B", "Tarif A"] : ["Tarif A", "Tarif B"];
    const [r0, h0, q0] = [cfg.a, cfg.gB, cfg.b]; // erster Tarif: g0 + r0 x, zweiter: h0 + q0 x
    if (flat) {
      const F = cfg.gA;
      const m = pick(rng, [20, 25, 40, 50, 60, 80, 100, 120].filter((v) => Math.abs(v - x0) >= 10 && Math.abs((F / v) * 100 - Math.round((F / v) * 100)) < 1e-9));
      const price = Math.round((F / m) * 100) / 100;
      steps.push(st(
        `${fixName} ist die Flatrate mit ${eur(F)} im Monat. Wie hoch müsste der Minutenpreis von ${otherName} sein, damit sich beide Tarife genau bei ${m} Minuten treffen?`,
        [text(`Der Minutenpreis müsste `, sgap(price, { width: 5, signed: false, decimal: true, money: true, mistakes: [mk(cfg.b, "Das ist der alte Minutenpreis. Rechne aus, was bei der neuen Minutenzahl gelten muss.")] }), " betragen.")],
        `Was kosten beide Tarife, wenn sie sich bei ${m} Minuten treffen? Wie berechnest du daraus den Preis für eine Minute?`,
        `Welche Rechnung gilt für ${otherName} bei ${m} Minuten, und wie groß soll das Ergebnis sein?`,
        `Beide Tarife kosten bei ${m} Minuten ${eur(F)}.; ${m} · Minutenpreis = ${eur(F)}, also ${eur(F)} : ${m} = ${eur(price)}.`.replace(/(\d)\.(\d)/g, "$1,$2"),
      ));
    } else {
      const m = pick(rng, [20, 30, 40, 50, 60, 80, 100].filter((v) => Math.abs(v - x0) >= 10));
      const newFee = Math.round((h0 + (q0 - r0) * m) * 100) / 100;
      steps.push(st(
        `Wie hoch müsste die Grundgebühr von ${fixName} sein, damit sich beide Tarife genau bei ${m} Minuten treffen (die Minutenpreise bleiben gleich)?`,
        [text("Die Grundgebühr müsste ", sgap(newFee, { width: 5, signed: false, decimal: true, money: true, mistakes: [mk(Math.round(cfg.gA * 100) / 100, "Das ist der alte Wert. Rechne aus, was bei der neuen Minutenzahl gelten muss.")] }), " betragen.")],
        `Wie viel kostet ${otherName} bei ${m} Minuten? Wie hoch sind bei ${m} Minuten die Minutenkosten von ${fixName}?`,
        `Was soll ${fixName} bei ${m} Minuten kosten, und wie viel davon sind Minutenkosten?`,
        `${otherName} kostet bei ${m} Minuten ${eur(Math.round((h0 + q0 * m) * 100) / 100)}.; Die Minutenkosten von ${fixName} sind ${eur(Math.round(r0 * m * 100) / 100)}, also ist die feste Gebühr ${eur(newFee)}.`,
      ));
    }
  }
  void ugap; void gcd;
  return { intro, steps };
}

export const k8Knobel4Blocks: BlockDef[] = [
  block("knobel-lin-bedingung", ALL, bedingung),
  block("knobel-lin-ausreisser", ALL, ausreisser),
  block("knobel-lin-tarife", ALL, tarife),
];
