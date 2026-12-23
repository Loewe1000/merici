// Klasse 9 · Kapitel 2 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Satzgruppe des Pythagoras.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Aufbau: erst vermuten (ohne Wertung), dann am Bild oder offen mit Bedingungsprüfung.

import type { BlockDef, Content, FigureItem, Inline, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, randInt, rd, stepW, text } from "./util-k9-k1";
import { choiceM, sample } from "./util-f7-k7";
import { withRows } from "./knobel-k9-util";
import { table } from "./util-f7-k3a";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;
const pairSet = (answer: Pt[], accept: string, lead: string): Content => ({
  t: "solset", answer, pairs: true, fields: answer.length, noEmpty: true, allLabel: false, signed: false, accept, lead,
});
/** Vermutung ohne Wertung: jede Wahl zählt */
const guess = (options: string[]): Content => ({ t: "choice", options, answer: [0], free: true });
const vermute = (instruction: string, options: string[], worked: WorkedLine[], content: Content[] = []): Step => stepW(
  instruction, [...content, guess(options)],
  "Hier gibt es kein Richtig oder Falsch. Entscheide nach deinem Gefühl.",
  "Ob deine Vermutung stimmt, findest du im nächsten Schritt heraus.",
  worked,
);

// ===========================================================================
// knobel-pyth-tripel: Die Tripel-Fabrik

/** alle ganzzahligen rechtwinkligen Dreiecke mit einer Kathete k: [andere Kathete, Hypotenuse] */
function mitKathete(k: number): Pt[] {
  const out: Pt[] = [];
  // (c − b) · (c + b) = k²
  for (let d = 1; d < k; d++) {
    if ((k * k) % d) continue;
    const s = (k * k) / d;
    if ((s - d) % 2 === 0) out.push([(s - d) / 2, (s + d) / 2]);
  }
  return out;
}

const trip = (m: number, n: number): [number, number, number] => [sq(m) - sq(n), 2 * m * n, sq(m) + sq(n)];

function tripelFabrik(level: Level, rng: Rng) {
  const POOL: Pt[] = [[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [5, 2], [5, 4], [6, 1], [6, 5], [7, 2], [7, 4], [7, 6], [8, 3], [8, 5]];
  let shown: Pt[] = [];
  for (let i = 0; i < 50; i++) { shown = sample(rng, POOL.filter(([m]) => m <= 4), 3).sort((p, q) => p[0] - q[0] || p[1] - q[1]); if (shown.some(([, n]) => n >= 2)) break; }
  const predictPool = POOL.filter(([m, n]) => !shown.some(([sm, sn]) => sm === m && sn === n) && (level === 1 ? m <= 5 : level === 2 ? m >= 4 && m <= 6 : m >= 6));
  const mn: Pt[] = sample(rng, predictPool, level === 1 ? 1 : 2);
  const g = (v: number, wrongs: [number, string][]) => num(v, { width: 3, mistakes: wrongs.map(([value, message]) => ({ value, message })) });
  const rows: (string | Inline | Inline[])[][] = shown.map(([m, n]) => [String(m), String(n), ...trip(m, n).map(String)]);
  for (const [m, n] of mn) {
    const [a, b, c] = trip(m, n);
    rows.push([
      String(m), String(n),
      g(a, [[b, "Diese Zahl gehört in die nächste Spalte."], [sq(m - n), "Vergleiche mit den Zeilen darüber: Dort kommt nicht das Quadrat der Differenz heraus."], [c, "Diese Zahl gehört in die letzte Spalte."]]),
      g(b, [[a, "Diese Zahl gehört in die vorige Spalte."], [m * n, "Vergleiche mit den Zeilen darüber: Dort steht das Doppelte von m · n."], [c, "Diese Zahl gehört in die letzte Spalte."]]),
      g(c, [[sq(m + n), "Vergleiche mit den Zeilen darüber: Dort kommt nicht das Quadrat der Summe heraus."], [a, "Diese Zahl gehört in die erste Spalte."], [m + n, "Prüfe mit den Zeilen darüber: Dort werden m und n erst quadriert."]]),
    ]);
  }
  const step1 = stepW(
    "Die Tripel-Fabrik: Steckst du zwei Zahlen m > n hinein, kommt ein rechtwinkliges Dreieck mit ganzzahligen Seiten heraus. Knacke die Regel der Fabrik.",
    [table(["m", "n", "Kathete a", "Kathete b", "Hypotenuse c"], rows)],
    "Vergleiche in den ersten Zeilen m² und n² mit den drei Seiten. Welche Rechnung mit m und n passt zu jeder Spalte?",
    mn.map(([m, n]) => `m = ${m} und n = ${n} ergibt (${trip(m, n).join(" | ")})`).join("; "),
    mn.map(([m, n], i) => wl(`Zeile mit m = ${m} und n = ${n}`, i === 0 ? "Die Regel lautet a = m² − n², b = 2 · m · n und c = m² + n²." : "Setze ein und rechne die drei Werte aus.", `${m}² − ${n}² = ${sq(m) - sq(n)}`, `2 · ${m} · ${n} = ${2 * m * n}`, `${m}² + ${n}² = ${sq(m) + sq(n)}`)),
  );
  step1.hintRetry = "Die Hypotenuse ist die größte Zahl in jeder Zeile. Welche Rechnung mit m und n ergibt sie in einer vorgegebenen Zeile?";
  const steps: Step[] = [step1];

  // Schritt 2: offen, eine Primzahl-Kathete (nur eine Lösung: b und c sind Nachbarzahlen)
  const p = pick(rng, level === 1 ? [7, 11, 13] : level === 2 ? [17, 19, 23] : [41, 43, 47, 53]);
  const [bp, cp] = mitKathete(p)[0];
  const step2 = stepW(
    `Sonderauftrag: Ein rechtwinkliges Dreieck hat ganzzahlige Seiten, und eine Kathete ist genau ${p} lang. Finde die andere Kathete und die Hypotenuse (b | c).`,
    [pairSet([[bp, cp]], `y^2 - x^2 = ${p * p} and x >= 1 and y > x`, "(b | c)")],
    "c² − b² muss genau so groß sein wie das Quadrat der gegebenen Kathete. Probiere kleine Fälle mit ungeraden Katheten aus. Wie weit liegen b und c auseinander?",
    `(${bp} | ${cp}), denn ${p}² + ${bp}² = ${cp}².`,
    [
      wl("Umschreiben", "c² − b² lässt sich mit der dritten binomischen Formel zerlegen.", `(c − b) · (c + b) = ${p * p}`),
      wl("Teiler wählen", `${p} ist eine Primzahl. Es bleibt nur c − b = 1 und c + b = ${p * p}.`, `b = (${p * p} − 1) : 2 = ${bp}`, `c = ${bp} + 1 = ${cp}`),
    ],
  );
  step2.hintRetry = "Probiere, dass c nur um 1 größer ist als b. Wie groß ist dann c² − b²?";
  steps.push(step2);

  if (level >= 2) {
    const k = pick(rng, level === 2 ? [15, 21, 33, 35, 39] : [45, 63, 75]);
    const need = level;
    const all = mitKathete(k);
    const sols = all.slice(0, need);
    steps.push(stepW(
      `Und jetzt eine Kathete der Länge ${k}. Diesmal gibt es mehrere Dreiecke. Finde ${need === 2 ? "zwei verschiedene" : "drei verschiedene"} (b | c).`,
      [pairSet(sols, `y^2 - x^2 = ${k * k} and x >= 1 and y > x`, "(b | c)")],
      `Denk an die Primzahl von eben. Und was passiert, wenn du ein kleines Dreieck vergrößerst, dessen Kathete ein Teiler von ${k} ist?`,
      `Zum Beispiel ${sols.map(([b, c]) => `(${b} | ${c})`).join(", ")}.`,
      [
        wl("Vergrößern", `Ein Teiler von ${k} führt zu einem kleinen Dreieck, das du mit demselben Faktor vergrößerst.`),
        wl("Probe", "Jedes Paar erfüllt den Satz des Pythagoras.", ...sols.map(([b, c]) => `${k}² + ${b}² = ${fd(sq(k) + sq(b))} = ${c}²`)),
      ],
    ));
  }

  if (level === 3) {
    const fresh = POOL.filter(([m, n]) => ![...shown, ...mn].some(([um, un]) => um === m && un === n));
    const [pm, pn] = pick(rng, fresh.filter(([m]) => m >= 5));
    const good = sample(rng, fresh.filter(([m, n]) => !(m === pm && n === pn)), 3).map(([m, n]) => trip(m, n));
    const bad = trip(pm, pn);
    // Die Endziffer muss den Pfusch verraten (Tipp): +1 ändert sie immer, +2 nicht bei jeder Hypotenuse
    const shift = pick(rng, [1, 2]);
    const fake: [number, number, number] = [bad[0], bad[1], bad[2] + (sq(bad[2] + shift) % 10 === sq(bad[2]) % 10 ? 1 : shift)];
    const tt = (t: [number, number, number]) => `(${t.join(" | ")})`;
    steps.push(stepW(
      "Die Fabrik hat einmal gepfuscht. Eines dieser Dreiecke ist nicht rechtwinklig. Welches?",
      [choiceM(rng, tt(fake), good.map(tt), (option) => {
        const t = good.find((x) => tt(x) === option)!;
        return `Prüfe ${option}: ${fd(sq(t[0]))} + ${fd(sq(t[1]))} und ${fd(sq(t[2]))}. Sind beide Zahlen gleich?`;
      }, 4)],
      "Du musst nicht alles rechnen. Welche letzten Ziffern haben die Quadrate?",
      `${tt(fake)}: ${fd(sq(fake[0]) + sq(fake[1]))} ist nicht ${fd(sq(fake[2]))}.`,
      [wl("Probe", "Quadriere die Katheten und die Hypotenuse und vergleiche.", ...[...good, fake].map((t) => `${fd(sq(t[0]))} + ${fd(sq(t[1]))} = ${fd(sq(t[0]) + sq(t[1]))} gegen ${fd(sq(t[2]))}`))],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-pyth-seil: Das Zwölf-Knoten-Seil

/** alle Katheten-Paare (a < b) mit ganzzahliger Hypotenuse und Umfang u */
function seilDreiecke(u: number): Pt[] {
  const out: Pt[] = [];
  for (let a = 1; a < u; a++) {
    for (let b = a + 1; b < u; b++) {
      const c = u - a - b;
      if (c > b && a * a + b * b === c * c) out.push([a, b]);
    }
  }
  return out;
}
const seilAccept = (u: number) => `x >= 1 and x < y and x + y < ${u} and x^2 + y^2 = (${u} - x - y)^2`;

/** gestrecktes Seil mit 12 Abschnitten und nummerierten Knoten */
const seilBild: Content = {
  t: "figure", width: 14, height: 3,
  items: [
    { k: "segment", from: [1, 1.5], to: [13, 1.5] },
    ...Array.from({ length: 13 }, (_, i): FigureItem => ({ k: "point", at: [1 + i, 1.5] })),
    ...Array.from({ length: 13 }, (_, i): FigureItem => ({ k: "text", at: [1 + i, 2.5], text: String(i) })),
  ],
};

function seil(level: Level, rng: Rng) {
  const steps: Step[] = [];
  // Knoten 0 und 12 sind zusammengebunden; die beiden anderen Ecken liegen an den Knoten i < j
  const corners: Pt[] = [[3, 7], [3, 8], [4, 7], [4, 9], [5, 8], [5, 9]];
  const cornerAccept = corners.map(([i, j]) => `x = ${i} and y = ${j}`).join(" or ");
  const knoten = (): Step => stepW(
    "Die Seilspanner im alten Ägypten knoteten ein Seil in 12 gleich lange Abschnitte und banden Anfang und Ende zusammen. So legten sie rechte Winkel. Eine Ecke liegt am Knoten 0. An welchen beiden Knoten liegen die anderen Ecken (i | j)?",
    [seilBild, pairSet([corners[0]], cornerAccept, "(i | j)")],
    "Die drei Seiten sind zusammen 12 Abschnitte lang. Welche drei Zahlen passen zum Satz des Pythagoras?",
    "Zum Beispiel (3 | 7). Die Seiten sind 3, 4 und 5 Abschnitte lang.",
    [wl("Seitenlängen finden", "Die drei Seiten haben zusammen 12 Abschnitte.", "3 + 4 + 5 = 12", "3² + 4² = 5²"),
      wl("Knoten ablesen", "Von Knoten 0 aus liegt die erste Seite bis Knoten 3, die zweite ist 4 Abschnitte lang und endet bei Knoten 7.")],
  );

  if (level === 1) {
    steps.push(knoten());
    // immer ein vergrößertes 3-4-5-Dreieck, das aus Schritt 1 bekannt ist (andere Dreiecke zählen auch)
    const k = randInt(rng, 2, 30);
    const u = 12 * k, a = 3 * k, b = 4 * k;
    steps.push(stepW(
      `Jetzt ein langes Seil mit ${u} Abschnitten. Wie lang werden die beiden Katheten (a | b), wenn das Dreieck rechtwinklig sein soll? Die kürzere zuerst.`,
      [pairSet([[a, b]], seilAccept(u), "(a | b)")],
      "Welches Dreieck kennst du schon? Wie oft passt sein Umfang in das neue Seil?",
      `(${a} | ${b}) mit Hypotenuse ${u - a - b}.`,
      [wl("Umfang vergleichen", "Vergrößert man ein rechtwinkliges Dreieck, bleibt es rechtwinklig. Sein Umfang wächst mit demselben Faktor."),
        wl("Probe", "Alle drei Seiten zusammen ergeben das Seil.", `${a} + ${b} + ${u - a - b} = ${u}`, `${a}² + ${b}² = ${u - a - b}²`)],
    ));
    return { steps };
  }

  steps.push(vermute(
    "Ein Seil, zwei Knoten-Dreiecke: Kann man mit einem Seil zwei verschiedene rechtwinklige Dreiecke legen? Seiten sind ganze Abschnitte. Vermute.",
    ["Ja, mit manchen Seillängen.", "Nein, die Länge legt das Dreieck fest."],
    [wl("Ausprobieren", "Die 12 Abschnitte erlauben nur ein Dreieck. Bei längeren Seilen kann sich das ändern.")],
  ));
  // Obergrenze N aus Schritt 2 und das Seil aus Schritt 3 (darunter)
  const need = level === 2 ? 2 : 3;
  // nur Längen, die sich mit den Grunddreiecken aus dem Tipp lösen lassen
  const laengen = level === 2 ? [60, 120, 180] : [120];
  const N = level === 2 ? 5 * randInt(rng, 20, 38) : randInt(rng, 121, 170);
  const u = pick(rng, laengen.filter((v) => v < N));
  const passend = laengen.filter((v) => v < N);
  // alle Längen unter N mit genug Dreiecken (vollständig gezählt, damit keine richtige Antwort abgelehnt wird)
  const gueltig = Array.from({ length: Math.ceil(N / 2) }, (_, i) => 2 * i).filter((v) => v >= 12 && v < N && seilDreiecke(v).length >= need);
  steps.push(stepW(
    level === 2
      ? `Finde eine Seillänge unter ${N} Abschnitten, mit der zwei verschiedene rechtwinklige Dreiecke möglich sind.`
      : `Finde eine Seillänge unter ${N} Abschnitten, mit der sogar drei verschiedene rechtwinklige Dreiecke möglich sind.`,
    [text("Das Seil hat ", num(passend[0], { width: 3, accept: gueltig.map((v) => `x = ${v}`).join(" or "), acceptMessage: `Mit dieser Länge gibt es nicht ${level === 2 ? "zwei" : "drei"} verschiedene Dreiecke unter ${N}. Denke an Vielfache von Grunddreiecken.` }), " Abschnitte.")],
    level === 2
      ? "Aus (3 | 4 | 5) entstehen Seile mit 12, 24, 36 Abschnitten. Aus (5 | 12 | 13) entstehen 30, 60, 90. Suche eine gemeinsame Länge."
      : "Die Umfänge der Grunddreiecke sind 12, 30, 40 und 56. Gesucht ist eine Zahl, die durch mehrere davon teilbar ist.",
    `Zum Beispiel ${passend.join(" oder ")} Abschnitte.`,
    level === 2
      ? [wl("Vielfache", "Jedes Grunddreieck liefert alle Vielfachen seines Umfangs.", "3 + 4 + 5 = 12", "5 + 12 + 13 = 30"),
        wl("Gemeinsame Länge", "60 ist Vielfaches von 12 und von 30.", "5 · 12 = 60", "2 · 30 = 60")]
      : [wl("Vielfache sammeln", "Eine gute Länge ist Vielfaches von möglichst vielen Umfängen.", "3 + 4 + 5 = 12", "5 + 12 + 13 = 30", "8 + 15 + 17 = 40"),
        wl("Beispiel", "120 ist durch 12, 30 und 40 teilbar.", "120 : 12 = 10", "120 : 30 = 4", "120 : 40 = 3")],
  ));
  const sols = seilDreiecke(u).slice(0, need);
  steps.push(stepW(
    `Nimm ein Seil mit ${u} Abschnitten. Gib die Katheten (a | b) von ${level === 2 ? "zwei" : "drei"} verschiedenen Dreiecken an, die kürzere zuerst.`,
    [pairSet(sols, seilAccept(u), "(a | b)")],
    `Welche Grunddreiecke passen mit ihrem Umfang in ${u}? Teile ${u} durch den Umfang.`,
    sols.map(([a, b]) => `(${a} | ${b}) mit Hypotenuse ${u - a - b}`).join("; "),
    [wl("Vergrößern", "Teile das Seil durch den Umfang eines Grunddreiecks und vergrößere es mit diesem Faktor."),
      wl("Probe", "Alle Dreiecke brauchen genau dasselbe Seil.", ...sols.flatMap(([a, b]) => [`${a} + ${b} + ${u - a - b} = ${u}`, `${a}² + ${b}² = ${u - a - b}²`]))],
  ));
  return { steps };
}

// ===========================================================================
// knobel-pyth-leiter: Die rutschende Leiter

type Ladder = [a: number, b: number, c: number];
const LEITERN: Ladder[] = [[1.5, 2, 2.5], [3, 4, 5], [2.5, 6, 6.5], [4.5, 6, 7.5], [4, 7.5, 8.5], [0.9, 1.2, 1.5], [1, 2.4, 2.6], [2.1, 2.8, 3.5]];

/** Wand, Boden und Leiter; mit after die Leiter nach dem Rutschen (gestrichelt) */
function leiterBild([a, b, c]: Ladder, labels: boolean, after?: { foot: number; top: number }): Content {
  const maxX = Math.max(a, after?.foot ?? a), maxY = Math.max(b, after?.top ?? b);
  const s = Math.min(8 / maxY, 9 / maxX);
  const H = Math.ceil(maxY * s) + 2, W = Math.ceil(maxX * s) + 4;
  const g = H - 1;
  const P = (x: number, y: number): Pt => [cl(2.2 + x * s), cl(g - y * s)];
  const items: FigureItem[] = [
    { k: "segment", from: [2.2, 0.3], to: [2.2, g], color: "muted" },
    { k: "segment", from: [2.2, g], to: [W - 0.5, g], color: "muted" },
    { k: "right-angle", at: [2.2, g], a: [2.2, 0.3], b: [W - 0.5, g] },
    { k: "segment", from: P(a, 0), to: P(0, b), color: "accent", ...(labels ? { label: `${fd(c)} m` } : {}) },
  ];
  if (after) items.push({ k: "segment", from: P(after.foot, 0), to: P(0, after.top), color: "coral", dashed: true });
  if (labels) items.push({ k: "text", at: [cl(2.2 + (a * s) / 2), g + 0.5], text: `${fd(a)} m` }, { k: "text", at: [1, cl(g - (b * s) / 2)], text: `${fd(b)} m` });
  return { t: "figure", width: W, height: H, items };
}

const vorher = (c: number, a: number, b: number) => `Eine Leiter ist ${fd(c)} m lang und lehnt an einer senkrechten Wand. Ihr Fuß steht ${fd(a)} m vor der Wand, oben reicht sie ${fd(b)} m hoch.`;

function leiter(level: Level, rng: Rng) {
  const L1: Ladder[] = [...LEITERN.filter((l) => l[2] >= 2.5), [2.4, 3.2, 4], [3.6, 4.8, 6], [2, 4.8, 5.2], [1.6, 3, 3.4], [2.8, 4.5, 5.3], [3.3, 5.6, 6.5]];
  const lad: Ladder = level === 1 ? pick(rng, L1)
    : level === 2 ? pick(rng, [[3, 4, 5], [4.5, 6, 7.5], [6, 8, 10], [1.5, 2, 2.5], [2.4, 3.2, 4], [9, 12, 15], [3.6, 4.8, 6], [7.5, 10, 12.5]] as Ladder[])
      : pick(rng, [[5, 12, 13], [2.5, 6, 6.5], [8, 15, 17], [4.5, 6, 7.5], [6, 8, 10], [3, 4, 5]] as Ladder[]);
  const [a, b, c] = lad;
  const m = (v: number) => `${fd(rd(cl(v), 2))} m`;
  const steps: Step[] = [];
  const eq = cl(b - a);

  if (level === 1) {
    // gleiche Strecke oben, einmal am Anfang und einmal ganz am Ende; das letzte Stück unten muss mindestens 3 cm sein
    const d = pick(rng, [0.5, 0.6, 0.8, 1].filter((v) => 2 * v <= b && c - Math.sqrt(c * c - v * v) >= 0.03));
    const top = cl(b - d), foot = Math.sqrt(c * c - top * top), first = foot - a;
    const lowFoot = Math.sqrt(c * c - d * d), last = c - lowFoot;
    steps.push(vermute(
      `${vorher(c, a, b)} Die Leiter rutscht, bis sie flach liegt. Vergleiche zwei Stellen: Ganz am Anfang rutscht das obere Ende ${fd(d)} m nach unten, ganz am Ende noch einmal ${fd(d)} m bis zum Boden. Wann rutscht der Fuß weiter? Vermute.`,
      ["Ganz am Anfang", "Ganz am Ende", "Beide Male gleich weit"],
      [wl("Ausprobieren", "Lass ein Lineal an der Tischkante abrutschen und beobachte das untere Ende.")],
      [leiterBild(lad, true)],
    ));
    const s1 = stepW(
      `Ganz am Anfang: Das obere Ende rutscht von ${fd(b)} m Höhe um ${fd(d)} m nach unten. Um wie viel rutscht dabei der Fuß? Runde auf Hundertstel.`,
      [text("Der Fuß rutscht um ", num(first, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: d, message: "So weit rutscht das obere Ende. Der Fuß rutscht anders weit." }, { value: rd(foot, 2), message: "Das ist der neue Abstand zur Wand. Gefragt ist, wie viel er sich verändert hat." }] }), " weiter.")],
      "Die Leiter bleibt gleich lang. Wie hoch ist das obere Ende danach, und wie weit steht dann der Fuß von der Wand?",
      `√(${fd(c)}² − ${fd(top)}²) − ${fd(a)} ≈ ${m(first)}.`,
      [wl("Neues Dreieck", `Die neue Höhe ist ${fd(b)} m − ${fd(d)} m = ${fd(top)} m.`, `f = √(${fd(c)}² − ${fd(top)}²) ≈ ${m(foot)}`),
        wl("Unterschied", "Ziehe den alten Abstand ab.", `${m(foot)} − ${fd(a)} m ≈ ${m(first)}`)],
    );
    s1.hintShow = [leiterBild(lad, false, { foot, top })];
    steps.push(s1);
    const s2 = stepW(
      `Ganz am Ende: Das obere Ende ist nur noch ${fd(d)} m hoch und rutscht bis zum Boden. Um wie viel rutscht der Fuß jetzt? Runde auf Hundertstel.`,
      [text("Der Fuß rutscht um ", num(last, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: d, message: "So weit rutscht das obere Ende. Der Fuß rutscht anders weit." }, { value: rd(lowFoot, 2), message: "So weit steht der Fuß vorher von der Wand. Wo steht er, wenn die Leiter flach liegt?" }] }), " weiter.")],
      "Wie weit steht der Fuß von der Wand, wenn die Leiter flach liegt? Und wie weit stand er kurz davor?",
      `${fd(c)} − √(${fd(c)}² − ${fd(d)}²) ≈ ${m(last)}. Am Anfang waren es ${m(first)}.`,
      [wl("Kurz vor dem Ende", `Die Höhe ist ${fd(d)} m.`, `f = √(${fd(c)}² − ${fd(d)}²) ≈ ${m(lowFoot)}`),
        wl("Flach am Boden", `Jetzt steht der Fuß ${fd(c)} m von der Wand.`, `${fd(c)} m − ${m(lowFoot)} ≈ ${m(last)}`),
        wl("Vergleich", "Oben ist es beide Male dieselbe Strecke. Unten rutscht der Fuß am Anfang viel weiter als am Ende.")],
    );
    s2.hintShow = [leiterBild([rd(lowFoot, 3), d, c], false, { foot: c, top: 0 })];
    steps.push(s2);
    return { steps };
  }

  if (level === 2) {
    const d = pick(rng, [0.4, 0.5, 0.8, 1, 1.2, 1.5].filter((v) => v <= b - 0.5 && cl(v) !== eq));
    const top = cl(b - d), foot = Math.sqrt(c * c - top * top), slide = foot - a;
    steps.push(vermute(
      `${vorher(c, a, b)} Jetzt rutscht das obere Ende ${fd(d)} m nach unten. Was vermutest du: Um wie viel rutscht der Fuß nach außen?`,
      ["Mehr als oben", "Genau so viel wie oben", "Weniger als oben"],
      [wl("Ausprobieren", "Ein Lineal an der Tischkante zeigt: Unten und oben bewegen sich meist verschieden weit.")],
      [leiterBild(lad, true)],
    ));
    const s = stepW(
      "Um wie viel ist der Fuß nach außen gerutscht? Runde auf Hundertstel.",
      [text("Der Fuß ist um ", num(slide, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: d, message: "So weit ist das obere Ende gerutscht. Der Fuß rutscht anders weit." }, { value: rd(foot, 2), message: "Das ist der neue Abstand zur Wand. Gefragt ist, wie viel er sich verändert hat." }] }), " nach außen gerutscht.")],
      "Die Leiter bleibt gleich lang. Zeichne das neue Dreieck: Welche Seiten kennst du, welche fehlt?",
      `√(${fd(c)}² − ${fd(top)}²) − ${fd(a)} ≈ ${m(slide)}.`,
      [
        wl("Neues Dreieck", `Die Leiter (${fd(c)} m) ist die Hypotenuse, die neue Höhe ${fd(top)} m eine Kathete.`, `f = √(${fd(c)}² − ${fd(top)}²) ≈ ${m(foot)}`),
        wl("Unterschied", "Ziehe den alten Abstand ab.", `${m(foot)} − ${fd(a)} m ≈ ${m(slide)}`),
      ],
    );
    s.hintShow = [leiterBild(lad, false, { foot, top })];
    s.hintRetry = `Rechne ${fd(c)}² − ${fd(top)}². Aus welcher Zahl ziehst du dann die Wurzel?`;
    steps.push(s);
    steps.push(stepW(
      "Die Zaubertrick-Frage: Um wie viel muss das obere Ende rutschen, damit der Fuß genau gleich weit rutscht wie oben (und mehr als 0 m)?",
      [text("Oben und unten je ", num(eq, { width: 4, unit: "m", decimal: true, mistakes: [{ value: a, message: "Prüfe mit dem Satz des Pythagoras: Passt das neue Dreieck zur Leiterlänge?" }, { value: b, message: "Dann läge die Leiter flach. Unten rutscht sie dabei weniger weit." }] }), " weit.")],
      "Vertausche in Gedanken Höhe und Abstand. Passt die Leiter dann wieder an die Wand?",
      `${m(eq)}: Aus ${fd(a)} m Abstand und ${fd(b)} m Höhe werden ${fd(b)} m Abstand und ${fd(a)} m Höhe.`,
      [wl("Spiegelidee", "Die Leiter passt auch, wenn Höhe und Abstand vertauscht sind. Das Dreieck ist dasselbe, nur umgelegt."),
        wl("Rutschweite", "Oben sinkt das Ende von der alten auf die neue Höhe, unten geht der Fuß um dieselbe Strecke nach außen.", `${fd(b)} m − ${fd(a)} m = ${fd(eq)} m`)],
    ));
    steps[steps.length - 1].hintShow = [leiterBild(lad, false, { foot: b, top: a })];
    return { steps };
  }

  // Stufe 3: Fuß wird nach außen gezogen
  const e = pick(rng, [0.4, 0.5, 0.8, 1].filter((v) => cl(v) !== eq));
  const foot2 = cl(a + e), top2 = Math.sqrt(c * c - sq(foot2)), sink = b - top2;
  steps.push(vermute(
    `${vorher(c, a, b)} Jemand zieht den Fuß ${fd(e)} m weiter weg. Was vermutest du: Wie weit sinkt das obere Ende?`,
    ["Mehr als der Fuß wandert", "Genau so weit", "Weniger als der Fuß wandert"],
    [wl("Ausprobieren", "Ein Lineal an der Tischkante zeigt: Unten und oben bewegen sich meist verschieden weit.")],
    [leiterBild(lad, true)],
  ));
  const s = stepW(
    "Um wie viel ist das obere Ende gesunken? Runde auf Hundertstel.",
    [text("Das obere Ende ist um ", num(sink, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: e, message: "So weit ist der Fuß gewandert. Das obere Ende rutscht anders weit." }, { value: rd(top2, 2), message: "Das ist die neue Höhe. Gefragt ist, wie viel sie sich verändert hat." }] }), " gesunken.")],
    "Die Leiter bleibt gleich lang. Welche Seiten des neuen Dreiecks kennst du?",
    `${fd(b)} − √(${fd(c)}² − ${fd(foot2)}²) ≈ ${m(sink)}.`,
    [wl("Neues Dreieck", `Der Fuß steht jetzt ${fd(foot2)} m vor der Wand.`, `h = √(${fd(c)}² − ${fd(foot2)}²) ≈ ${m(top2)}`),
      wl("Unterschied", "Die Absenkung ist die alte Höhe minus die neue.", `${fd(b)} m − ${m(top2)} ≈ ${m(sink)}`)],
  );
  s.hintShow = [leiterBild(lad, false, { foot: foot2, top: top2 })];
  steps.push(s);
  steps.push(stepW(
    "Die Zaubertrick-Frage: Wie weit muss man den Fuß ziehen, damit das obere Ende genau gleich weit sinkt (mehr als 0 m)?",
    [text("Unten und oben je ", num(eq, { width: 4, unit: "m", decimal: true, mistakes: [{ value: a, message: "Prüfe mit dem Satz des Pythagoras: Passt das neue Dreieck zur Leiterlänge?" }] }), " weit.")],
    "Vertausche in Gedanken Höhe und Abstand. Passt die Leiter dann wieder an die Wand?",
    `${m(eq)}: Aus ${fd(a)} m Abstand und ${fd(b)} m Höhe werden ${fd(b)} m Abstand und ${fd(a)} m Höhe.`,
    [wl("Spiegelidee", "Die Leiter passt auch, wenn Höhe und Abstand vertauscht sind."),
      wl("Zugweite", "Der Fuß geht vom alten zum neuen Abstand, das obere Ende sinkt um dieselbe Strecke.", `${fd(b)} m − ${fd(a)} m = ${fd(eq)} m`)],
  ));
  steps[steps.length - 1].hintShow = [leiterBild(lad, false, { foot: b, top: a })];
  return { steps };
}

// ===========================================================================
// knobel-pyth-ameise: Der Weg der Ameise (Stufe 3: Spinne und Fliege)

/** Quader von 0 aus zentriert; Start und Ziel sind Punkte in Szenenkoordinaten */
function quader(a: number, b: number, c: number, unit: string, start: [number, number, number], ziel: [number, number, number], names: [string, string]): Content {
  return {
    t: "solid3d", spread: false,
    parts: [{ shape: "cuboid", a, b, c, ghost: true, labels: { a: `${fd(a)} ${unit}`, b: `${fd(b)} ${unit}`, c: `${fd(c)} ${unit}` } }],
    points: [{ at: start, label: names[0], color: "coral" }, { at: ziel, label: names[1], color: "accent" }],
  };
}

function ameise(level: Level, rng: Rng) {
  if (level === 3) return spinne(rng);
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < 200; i++) {
    a = randInt(rng, 2, level === 1 ? 4 : 6);
    b = randInt(rng, a + 1, level === 1 ? 6 : 9);
    c = randInt(rng, b + 2, level === 1 ? 12 : 14);
    if (Math.hypot(a + c, b) - Math.hypot(a + b, c) > 0.4) break;
  }
  const best = Math.hypot(a + b, c);
  const mid = Math.hypot(a + c, b);
  const worst = Math.hypot(b + c, a);
  const space = Math.sqrt(a * a + b * b + c * c);
  const r1 = (v: number) => fd(rd(cl(v), 1));
  const box = quader(a, b, c, "cm", [-a / 2, -b / 2, 0], [a / 2, b / 2, c], ["Ameise", "Zucker"]);
  const ways = [
    wl("Aufklappen", "Zwei benachbarte Flächen nebeneinander ergeben ein Rechteck. Darin ist der kürzeste Weg eine gerade Strecke."),
    wl("Drei Möglichkeiten", "Vergleiche alle drei Aufklappungen.", `√((${a} + ${b})² + ${c}²) ≈ ${r1(best)} cm`, `√((${a} + ${c})² + ${b}²) ≈ ${r1(mid)} cm`, `√((${b} + ${c})² + ${a}²) ≈ ${r1(worst)} cm`),
  ];
  const steps: Step[] = [vermute(
    "Eine Ameise will von ihrer Ecke zum Zucker in der gegenüberliegenden Ecke. Sie darf nur über die Oberfläche laufen. Was vermutest du über den kürzesten Weg?",
    ["Entlang von drei Kanten.", "Quer über zwei Flächen.", "Quer über drei Flächen."],
    [wl("Ausprobieren", "Zeichne ein paar Wege auf einer Schachtel ein. Welcher sieht am kürzesten aus?")],
    [box],
  )];

  if (level === 1) {
    // gezeigt wird die längste Abwicklung: vorn und oben
    const net: Content = {
      t: "figure", width: a + 4, height: b + c + 2,
      items: [
        { k: "polygon", points: [[2, 1], [2 + a, 1], [2 + a, 1 + b], [2, 1 + b]], fill: "muted" },
        { k: "polygon", points: [[2, 1 + b], [2 + a, 1 + b], [2 + a, 1 + b + c], [2, 1 + b + c]], fill: true },
        { k: "segment", from: [2, 1 + b + c], to: [2 + a, 1], color: "coral", dashed: true },
        { k: "point", at: [2, 1 + b + c], label: "A" },
        { k: "point", at: [2 + a, 1], label: "Z" },
        { k: "text", at: [2 + a / 2, b + c + 1.6], text: `${a} cm` },
        { k: "text", at: [1, 1 + b + c / 2], text: `${c} cm` },
        { k: "text", at: [1, 1 + b / 2], text: `${b} cm` },
      ],
    };
    const s = stepW(
      "Die Ameise klappt die Vorderseite und den Deckel auf und läuft gerade. Wie lang ist dieser Weg? Runde auf Zehntel.",
      [net, text("Der Weg ist ", num(worst, { round: 1, width: 5, unit: "cm", mistakes: [{ value: a + b + c, message: "Das wäre der Weg entlang der Kanten. Die Strecke läuft quer durch das Rechteck." }] }), " lang.")],
      "Die gestrichelte Strecke ist die Hypotenuse. Welche beiden Seiten hat das große Rechteck?",
      `√(${a}² + (${b} + ${c})²) ≈ ${r1(worst)} cm.`,
      [wl("Rechteck lesen", "Die eine Seite ist die Breite, die andere setzt sich aus zwei Kanten zusammen.", `${b} + ${c} = ${b + c}`, `√(${a}² + ${b + c}²) ≈ ${r1(worst)} cm`)],
    );
    steps.push(s);
    steps.push(stepW(
      "Geht es noch kürzer? Du kannst den Quader auch anders aufklappen. Wie lang ist der kürzeste Weg über die Oberfläche? Runde auf Zehntel.",
      [box, text("Der kürzeste Weg ist ", num(best, { round: 1, width: 5, unit: "cm", mistakes: [{ value: rd(worst, 1), message: "Es gibt Aufklappungen, bei denen der Weg kürzer ist." }, { value: rd(mid, 1), message: "Es geht noch kürzer. Probiere die dritte Aufklappung." }, { value: rd(space, 1), message: "Dieser Weg geht durch das Innere des Quaders." }] }), " lang.")],
      "Welche zwei Kanten kann man noch nebeneinander legen? Die dritte steht dann daneben.",
      `Der kürzeste Weg ist ≈ ${r1(best)} cm.`,
      ways,
    ));
  } else {
    const s = stepW(
      "Wie lang ist der kürzeste Weg über die Oberfläche wirklich? Runde auf Zehntel.",
      [box, text("Der kürzeste Weg ist ", num(best, { round: 1, width: 5, unit: "cm", mistakes: [
        { value: a + b + c, message: "Entlang der Kanten ist es länger als quer über die Flächen." },
        { value: rd(worst, 1), message: "Es gibt eine Aufklappung mit kürzerem Weg." },
        { value: rd(mid, 1), message: "Fast. Vergleiche alle drei Aufklappungen." },
        { value: rd(space, 1), message: "Dieser Weg geht durch das Innere des Quaders." },
      ] }), " lang.")],
      "Klappe zwei Flächen flach auf den Tisch. Dann ist der kürzeste Weg eine gerade Strecke. Wie viele Arten aufzuklappen gibt es?",
      `Der kürzeste Weg ist ≈ ${r1(best)} cm.`,
      ways,
    );
    s.hintRetry = "Zwei Kanten liegen in einer Reihe, die dritte steht daneben. Probiere alle drei Wahlen für die dritte Kante.";
    steps.push(s);
  }
  return { steps };
}

/** Spinne und Fliege: Raum L × W × H (W = H), Spinne 1·k unter der Decke, Fliege 1·k über dem Boden */
function spinne(rng: Rng) {
  const [L0, H0, e0] = pick(rng, [[30, 12, 1], [22, 9, 1], [28, 8, 1], [46, 10, 1], [44, 10, 2], [43, 12, 1], [41, 12, 2]] as [number, number, number][]);
  const k = pick(rng, [0.5, 1, 2]);
  const L = L0 * k, H = H0 * k, W = H, e = e0 * k;
  const dx = L + 2 * e, dy = H + W;
  const best = Math.hypot(dx, dy);
  const naive = e + L + (H - e);
  const room = quader(L, W, H, "m", [-L / 2, 0, H - e], [L / 2, 0, e], ["Spinne", "Fliege"]);
  // Abwicklung über fünf Flächen: Seitenwand in der Mitte, Decke oben, Boden unten, Stirnwände an Decke und Boden
  const s = 18 / (L + 2 * W);
  const X = (x: number) => cl(1 + (x + W) * s);
  const Y = (y: number) => cl(1 + (2 * H - y) * s);
  const rect = (x0: number, x1: number, y0: number, y1: number, fill: "muted" | boolean): FigureItem => ({ k: "polygon", points: [[X(x0), Y(y1)], [X(x1), Y(y1)], [X(x1), Y(y0)], [X(x0), Y(y0)]], fill });
  const net: Content = {
    t: "figure", width: 20, height: Math.ceil(3 * H * s) + 2,
    items: [
      rect(0, L, 0, H, true), rect(0, L, H, 2 * H, "muted"), rect(0, L, -H, 0, "muted"),
      rect(-W, 0, H, 2 * H, "muted"), rect(L, L + W, -H, 0, "muted"),
      { k: "text", at: [X(L / 2), Y(H / 2)], text: "Seitenwand" },
      { k: "text", at: [X(L / 2), Y(1.5 * H)], text: "Decke" },
      { k: "text", at: [X(L / 2), Y(-H / 2)], text: "Boden" },
      { k: "point", at: [X(-e), Y(H + W / 2)], label: "S" },
      { k: "point", at: [X(L + e), Y(-H / 2)], label: "F" },
    ],
  };
  const steps: Step[] = [vermute(
    `Ein Raum ist ${fd(L)} m lang, ${fd(W)} m breit und ${fd(H)} m hoch. Die Spinne sitzt in der Mitte der linken Stirnwand, ${fd(e)} m unter der Decke. Die Fliege sitzt in der Mitte der rechten Stirnwand, ${fd(e)} m über dem Boden. Die Spinne krabbelt nur über Wände, Decke und Boden. Was vermutest du?`,
    ["Der gerade Weg über die Decke ist am kürzesten.", "Es gibt einen kürzeren Weg um die Ecken."],
    [wl("Ausprobieren", "Zeichne das Zimmer als Netz und ziehe verschiedene gerade Strecken von der Spinne zur Fliege.")],
    [room],
  )];
  steps.push(stepW(
    "Die Spinne läuft erst geradewegs zur Decke, dann gerade über die Decke und dann die andere Wand hinunter. Wie lang ist dieser Weg?",
    [text("Der Weg ist ", num(naive, { width: 4, unit: "m", decimal: true, mistakes: [{ value: L + H, message: "Die Spinne startet nicht direkt an der Decke. Zähle die drei Teilstrecken einzeln." }] }), " lang.")],
    "Zähle die drei Teilstrecken: hinauf, über die Decke, hinunter.",
    `${fd(e)} + ${fd(L)} + ${fd(H - e)} = ${fd(naive)} m.`,
    [wl("Drei Teilstrecken", "Hinauf zur Decke, über die ganze Länge, hinunter zur Fliege.", `${fd(e)} m + ${fd(L)} m + ${fd(H - e)} m = ${fd(naive)} m`)],
  ));
  const last = stepW(
    "Die Spinne ist schlauer. Sie läuft über fünf Flächen: Stirnwand, Decke, Seitenwand, Boden, Stirnwand. Im Netz ist ihr Weg eine gerade Strecke von S nach F. Wie lang ist sie?",
    [net, text("Der Weg ist ", num(best, { width: 4, unit: "m", decimal: true, mistakes: [{ value: naive, message: "Das ist der Weg über die Decke. Im Netz führt die gerade Strecke schräg." }] }), " lang.")],
    "Miss im Netz getrennt, wie weit S und F waagerecht und senkrecht auseinander liegen. Dabei helfen die Raummaße.",
    `√(${fd(dx)}² + ${fd(dy)}²) = ${fd(best)} m. Das ist kürzer als ${fd(naive)} m.`,
    [wl("Waagerecht", `Von S zur Wandkante sind es ${fd(e)} m, dann die ganze Länge, dann noch einmal ${fd(e)} m.`, `${fd(e)} m + ${fd(L)} m + ${fd(e)} m = ${fd(dx)} m`),
      wl("Senkrecht", `S liegt ${fd(W / 2)} m über der Seitenwand-Oberkante auf der Decke, F ${fd(H / 2)} m unter der Unterkante. Dazwischen liegt die Seitenwand.`, `${fd(W / 2)} m + ${fd(H)} m + ${fd(H / 2)} m = ${fd(dy)} m`),
      wl("Pythagoras", "Die gerade Strecke ist die Hypotenuse.", `√(${fd(dx)}² + ${fd(dy)}²) = ${fd(best)} m`)],
  );
  last.hintRetry = `Waagerecht liegen S und F ${fd(dx)} m auseinander. Wie weit sind sie senkrecht auseinander?`;
  steps.push(last);
  return { steps };
}

export const knobelK9PythagorasBlocks: BlockDef[] = [
  blk("knobel-pyth-tripel", tripelFabrik),
  blk("knobel-pyth-seil", seil),
  blk("knobel-pyth-leiter", leiter),
  blk("knobel-pyth-ameise", ameise),
].map(withRows);
