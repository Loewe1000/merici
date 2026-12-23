// Klasse 9 · Kapitel 2 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Satzgruppe des Pythagoras.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Offene Antworten (mehrere richtige Lösungen) prüft das Lösungsmengen-Feld mit Bedingung;
// Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, randInt, rd, sel, shuffle, stepW, text } from "./util-k9-k1";
import { choiceM, multiChoiceM, sample } from "./util-f7-k7";
import { withRows } from "./knobel-k9-util";
import { table } from "./util-f7-k3a";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;
const pairSet = (answer: Pt[], accept: string, lead: string): Content => ({
  t: "solset", answer, pairs: true, fields: answer.length, noEmpty: true, allLabel: false, accept, lead,
});

// ===========================================================================
// knobel-pyth-tripel: Die Tripel-Fabrik

/** alle ganzzahligen rechtwinkligen Dreiecke (a < b) mit Hypotenuse c ≤ max */
function tripel(max: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let c = 5; c <= max; c++) {
    for (let a = 1; a < c; a++) {
      const b = Math.round(Math.sqrt(c * c - a * a));
      if (a < b && a * a + b * b === c * c) out.push([a, b, c]);
    }
  }
  return out;
}

function tripelFabrik(level: Level, rng: Rng) {
  const max = level === 1 ? pick(rng, [13, 15, 17, 20]) : level === 2 ? pick(rng, [20, 25, 26, 29, 30]) : pick(rng, [30, 35, 40, 41, 50]);
  const need = level === 1 ? 3 : level === 2 ? 4 : 5;
  const all = tripel(max);
  const hyps = [...new Set(all.map(([, , c]) => c))];
  const sols = sample(rng, all, need);
  const accept = hyps.map((c) => `x >= 1 and x < y and x^2 + y^2 = ${c * c}`).join(" or ");
  const [a0, b0, c0] = sols[0];
  const step1 = stepW(
    `Finde ${need === 3 ? "drei" : need === 4 ? "vier" : "fünf"} verschiedene rechtwinklige Dreiecke, deren drei Seiten ganze Zahlen sind und deren Hypotenuse höchstens ${max} lang ist. Gib die beiden Katheten (a | b) an, die kürzere zuerst.`,
    [pairSet(sols.map(([a, b]) => [a, b] as Pt), accept, "(a | b)")],
    "Probiere für die Katheten kleine Zahlen. Wann ist a² + b² selbst eine Quadratzahl?",
    `Zum Beispiel (${a0} | ${b0}), denn ${a0}² + ${b0}² = ${sq(a0)} + ${sq(b0)} = ${sq(c0)} = ${c0}².`,
    [
      wl("Bedingung aufschreiben", "Die Katheten a und b und die Hypotenuse c müssen a² + b² = c² erfüllen, alle drei als ganze Zahlen."),
      wl("Probieren", "Beginne mit kleinen Katheten, zum Beispiel a = 3. Prüfe, ob a² + b² eine Quadratzahl ist, die höchstens so groß wie das Quadrat der erlaubten Hypotenuse ist.", `${a0}² + ${b0}² = ${sq(a0)} + ${sq(b0)} = ${sq(c0)}`),
      wl("Weitere Dreiecke", "Wenn du ein Dreieck gefunden hast, findest du ein weiteres, indem du alle Seiten mit derselben Zahl multiplizierst.", ...sols.map(([a, b, c]) => `(${a} | ${b} | ${c}): ${sq(a)} + ${sq(b)} = ${sq(c)}`)),
    ],
  );
  step1.hintRetry = "Du kennst (3 | 4 | 5). Was passiert, wenn du alle drei Seiten mit derselben Zahl multiplizierst?";

  // Schritt 2: Tabelle zu m und n, die Regel erkennt das Kind selbst
  const POOL: Pt[] = [[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [5, 2], [5, 4], [6, 1], [6, 5], [7, 2], [7, 4], [7, 6], [8, 3], [8, 5]];
  let shown: Pt[] = [];
  for (let i = 0; i < 50; i++) { shown = sample(rng, POOL.filter(([m]) => m <= 4), 3).sort((p, q) => p[0] - q[0] || p[1] - q[1]); if (shown.some(([, n]) => n >= 2)) break; }
  const predictPool = POOL.filter(([m, n]) => !shown.some(([sm, sn]) => sm === m && sn === n) && (level === 1 ? m <= 5 : level === 2 ? m >= 4 && m <= 6 : m >= 6));
  const mn: Pt[] = sample(rng, predictPool, level === 1 ? 1 : 2);
  const g = (v: number, wrongs: [number, string][]) => num(v, { width: 3, mistakes: wrongs.map(([value, message]) => ({ value, message })) });
  const trip = (m: number, n: number): [number, number, number] => [sq(m) - sq(n), 2 * m * n, sq(m) + sq(n)];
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
  const step2 = stepW(
    "Aus zwei Zahlen m > n entsteht jeweils ein rechtwinkliges Dreieck mit ganzzahligen Seiten. Die ersten Zeilen sind vorgegeben. Erkenne die Regel und fülle die letzten Zeilen aus.",
    [table(["m", "n", "Kathete a", "Kathete b", "Hypotenuse c"], rows)],
    "Vergleiche in den ersten Zeilen m² und n² mit den drei Seiten. Welche Rechnung mit m und n passt zu jeder Spalte?",
    mn.map(([m, n]) => `m = ${m} und n = ${n} ergibt (${sq(m) - sq(n)} | ${2 * m * n} | ${sq(m) + sq(n)})`).join("; "),
    [
      ...mn.map(([m, n], i) => wl(`Zeile mit m = ${m} und n = ${n}`, i === 0 ? "Die Regel lautet a = m² − n², b = 2 · m · n und c = m² + n². Setze ein und rechne die drei Werte aus." : "Setze ein und rechne die drei Werte aus.", `${m}² − ${n}² = ${sq(m)} − ${sq(n)} = ${sq(m) - sq(n)}`, `2 · ${m} · ${n} = ${2 * m * n}`, `${m}² + ${n}² = ${sq(m)} + ${sq(n)} = ${sq(m) + sq(n)}`)),
    ],
  );
  step2.hintRetry = "Die Hypotenuse ist die größte Zahl in jeder Zeile. Welche Rechnung mit m und n ergibt sie in einer vorgegebenen Zeile?";
  const steps: Step[] = [step1, step2];

  if (level === 3) {
    // keine Zeile aus Schritt 2 wiederverwenden, sonst findet man den Fehler durch Vergleichen
    const fresh = POOL.filter(([m, n]) => ![...shown, ...mn].some(([um, un]) => um === m && un === n));
    const [pm, pn] = pick(rng, fresh.filter(([m]) => m >= 5));
    const cand = sample(rng, fresh.filter(([m, n]) => !(m === pm && n === pn)), 3);
    const good = cand.map(([m, n]) => trip(m, n));
    const bad = trip(pm, pn);
    // nur die Hypotenuse leicht vergrößern: Das Dreieck gibt es, man muss nachrechnen
    const fake: [number, number, number] = [bad[0], bad[1], bad[2] + pick(rng, [1, 2])];
    const tt = (t: [number, number, number]) => `(${t.join(" | ")})`;
    steps.push(stepW(
      "Vier Zeilen einer solchen Tabelle wurden mit der Regel berechnet, aber in einer hat sich ein Rechenfehler eingeschlichen. Welches Dreieck ist nicht rechtwinklig?",
      [choiceM(rng, tt(fake), good.map(tt), (option) => {
        const t = good.find((x) => tt(x) === option)!;
        return `Prüfe ${option}: ${fd(sq(t[0]))} + ${fd(sq(t[1]))} = ${fd(sq(t[0]) + sq(t[1]))} und ${fd(sq(t[2]))}. Sind beide Zahlen gleich?`;
      }, 4)],
      "Prüfe bei jedem Tripel, ob a² + b² gleich c² ist.",
      `${tt(fake)}: ${fd(sq(fake[0]) + sq(fake[1]))} ist nicht ${fd(sq(fake[2]))}.`,
      [wl("Probe", "Quadriere die Katheten und die Hypotenuse und vergleiche.", ...[...good, fake].map((t) => `${fd(sq(t[0]))} + ${fd(sq(t[1]))} = ${fd(sq(t[0]) + sq(t[1]))} gegen ${fd(sq(t[2]))}`))],
    ));
  }

  // letzter Schritt: warum funktioniert die Regel?
  const [m1, n1] = mn[0] ?? shown[0];
  const right = "(m² − n²)² + (2mn)² = (m² + n²)²";
  const aa = sq(m1) - sq(n1), bb = 2 * m1 * n1, cc = sq(m1) + sq(n1);
  const wrongs: [string, number, number][] = [
    ["(m − n)² + (2mn)² = (m + n)²", sq(m1 - n1) + sq(bb), sq(m1 + n1)],
    ["(m² − n²) + 2mn = m² + n²", aa + bb, cc],
    ["(m² + n²)² + (2mn)² = (m² − n²)²", sq(cc) + sq(bb), sq(aa)],
    ["(m² − n²)² + (2mn)² = m² + n²", sq(aa) + sq(bb), cc],
    ["(m² − n²)² + (2mn)² = (m² + n²)² − (2mn)²", sq(aa) + sq(bb), sq(cc) - sq(bb)],
  ];
  steps.push(stepW(
    "Warum funktioniert die Regel immer? Welche Gleichung muss gelten?",
    [choiceM(rng, right, [wrongs[4], pick(rng, [wrongs[0], wrongs[1], wrongs[3]]), wrongs[2]].map(([o]) => o), (option) => {
      const w = wrongs.find(([o]) => o === option);
      return w ? `Probe mit m = ${m1}, n = ${n1}: Links kommt ${fd(w[1])} heraus, rechts ${fd(w[2])}. Das ist nicht gleich.` : "Probiere die Gleichung mit Zahlen aus.";
    }, 4)],
    "Welche Seiten sind die Katheten, welche ist die Hypotenuse? Wie lautet damit der Satz des Pythagoras?",
    `a² + b² = c² mit a = m² − n², b = 2mn und c = m² + n²: ${right}.`,
    [wl("Satz des Pythagoras", "Einsetzen der drei Terme in a² + b² = c² liefert die Gleichung.", right), wl("Warum sie stimmt", `Ausmultipliziert gilt links m⁴ − 2m²n² + n⁴ + 4m²n² = m⁴ + 2m²n² + n⁴. Das ist (m² + n²)², also die rechte Seite.`)],
  ));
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

function seil(level: Level, rng: Rng) {
  const pool: number[] = [];
  for (let u = 12; u <= 200; u += 2) {
    const n = seilDreiecke(u).length;
    if (level === 1 ? [12, 24, 30, 36, 40, 48, 56, 72, 80, 96].includes(u) && n === 1 : level === 2 ? n === 2 && u <= 150 : n >= 3) pool.push(u);
  }
  const u = pick(rng, pool);
  const all = seilDreiecke(u);
  const need = level === 1 ? 1 : level === 2 ? 2 : 3;
  const sols = level === 3 ? sample(rng, all, 3) : all;
  const accept = `x >= 1 and x < y and x + y < ${u} and x^2 + y^2 = (${u} - x - y)^2`;
  const [a0, b0] = sols[0];
  const c0 = u - a0 - b0;
  const thing = pick(rng, ["Ein Seil hat", "Eine Wäscheleine ist in", "Ein Maßband ist in", "Eine Schnur ist in"]);
  const parts = `${thing} ${u} gleich lange Abschnitte${thing.startsWith("Ein Seil") ? "" : " eingeteilt"}.`;
  const step1 = stepW(
    `${parts} Du legst daraus ein Dreieck, dessen Ecken an den Abschnittsgrenzen liegen. Jede Seite besteht aus einer ganzen Zahl von Abschnitten, und das Dreieck ist rechtwinklig. Gib ${need === 1 ? "die beiden Katheten" : need === 2 ? "für zwei verschiedene Dreiecke die Katheten" : "für drei verschiedene Dreiecke die Katheten"} (a | b) an, die kürzere zuerst.`,
    [pairSet(sols.map(([a, b]) => [a, b] as Pt), accept, "(a | b)")],
    `Wie viele Abschnitte bleiben für die Hypotenuse übrig, wenn die Katheten a und b schon gelegt sind? Welche Gleichung muss dann gelten?`,
    `Zum Beispiel (${a0} | ${b0}) mit Hypotenuse ${c0}: ${a0} + ${b0} + ${c0} = ${u} und ${sq(a0)} + ${sq(b0)} = ${sq(c0)}.`,
    [
      wl("Hypotenuse bestimmen", `Zusammen haben die drei Seiten ${u} Abschnitte. Für die Hypotenuse bleiben also ${u} − a − b Abschnitte.`),
      wl("Satz des Pythagoras", "Die beiden Katheten und die Hypotenuse müssen a² + b² = c² erfüllen."),
      wl("Probieren", `Beginne bei kleinen Katheten und prüfe beide Bedingungen.`, ...sols.flatMap(([a, b]) => [`${a} + ${b} + ${u - a - b} = ${u}`, `${sq(a)} + ${sq(b)} = ${sq(u - a - b)}`])),
    ],
  );
  // Fingerabdruck wie vor der sprachlichen Korrektur
  step1.keyInstruction = step1.instruction.replace("Eine Schnur ist in", "Ein Gummiband ist in").replace("Du legst daraus ein Dreieck", "Du legst sie als Dreieck");
  step1.hintRetry = `Wähle eine kleine Kathete a und suche b so, dass ${u} − a − b die Hypotenuse wird und a² + b² = c² gilt. Probiere mehrere Werte für b.`;
  const steps: Step[] = [step1];

  if (level >= 2) {
    const [ta, tb, tc] = pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]] as [number, number, number][]);
    const k = level === 2 ? pick(rng, [2, 3]) : pick(rng, [4, 5, 6]);
    const u0 = ta + tb + tc;
    steps.push(stepW(
      `Mit ${u0} Abschnitten legst du das Dreieck (${ta} | ${tb} | ${tc}). Jetzt hast du ein Seil mit ${k * u0} Abschnitten und willst ein Dreieck mit denselben Winkeln legen. Gib seine Katheten (a | b) an, die kürzere zuerst.`,
      [pairSet([[k * ta, k * tb]], `x = ${k * ta} and y = ${k * tb}`, "(a | b)")],
      `Der Umfang ist ${k} mal so groß wie vorher. Wie ändert sich jede einzelne Seite, wenn das Dreieck dieselben Winkel behalten soll?`,
      `Jede Seite wird ${k} mal so lang: (${k * ta} | ${k * tb} | ${k * tc}).`,
      [wl("Umfang vergleichen", `Der Umfang wächst von ${u0} auf ${k * u0}, das ist der Faktor ${k}.`, `${k * u0} : ${u0} = ${k}`), wl("Seiten vergrößern", "Gleiche Winkel heißt: Alle Seiten wachsen mit demselben Faktor.", `${k} · ${ta} = ${k * ta}`, `${k} · ${tb} = ${k * tb}`, `${k} · ${tc} = ${k * tc}`), wl("Probe", "Die Hypotenuse ergibt sich aus dem Rest des Umfangs und stimmt.", `${k * ta} + ${k * tb} + ${k * tc} = ${k * u0}`)],
    ));
    steps[1].hintRetry = "Wievielmal so groß ist der neue Umfang wie vorher? Was folgt daraus für jede einzelne Seite?";
  }
  return { steps };
}

// ===========================================================================
// knobel-pyth-leiter: Die rutschende Leiter

const LEITERN: [number, number, number][] = [[1.5, 2, 2.5], [3, 4, 5], [2.5, 6, 6.5], [4.5, 6, 7.5], [4, 7.5, 8.5], [0.9, 1.2, 1.5], [1, 2.4, 2.6], [2.1, 2.8, 3.5]];

function leiter(level: Level, rng: Rng) {
  // Stufe 3 zieht den Fuß bis zu 1 m nach außen: nur Leitern, bei denen das obere Ende dann noch deutlich über dem Boden bleibt
  const [a, b, c] = pick(rng, level === 3 ? LEITERN.filter((l) => l[2] >= 3.5) : LEITERN);
  const thing = c <= 3 ? pick(rng, ["Ein Besenstiel", "Eine Stange"]) : "Eine Leiter";
  const dMax = level === 1 ? [0.5, 1] : [0.5, 1, 1.5];
  const noun = thing === "Ein Besenstiel" ? "Der Besenstiel" : thing === "Eine Stange" ? "Die Stange" : "Die Leiter";
  const his = thing === "Ein Besenstiel" ? "Sein" : "Ihr";
  const m = (v: number) => `${fd(rd(cl(v), 2))} m`;
  const canon = ["weiter als", "genauso weit wie", "weniger weit als"];
  const words = shuffle(rng, canon);
  const base = `${thing} von ${fd(c)} m Länge lehnt an einer senkrechten Wand. ${his} Fuß steht ${fd(a)} m von der Wand entfernt, das obere Ende ist ${fd(b)} m hoch.`;
  const oldBase = base.replace("Sein Fuß", "Ihr Fuß");
  const steps: Step[] = [];

  if (level < 3) {
    // oben bleiben mindestens 0,5 m, sonst liegt die Stange fast flach
    const d = pick(rng, dMax.filter((v) => v <= b - 0.5));
    const top = b - d, foot = Math.sqrt(c * c - top * top), slide = foot - a;
    const right = slide > d + 0.005 ? canon[0] : slide < d - 0.005 ? canon[2] : canon[1];
    steps.push(stepW(
      `${base} Das obere Ende rutscht um ${fd(d)} m nach unten, der Fuß wandert dabei nach außen. Schätze zuerst, ohne zu rechnen: Rutscht der Fuß weiter, genauso weit oder weniger weit als das obere Ende?`,
      [text("Der Fuß rutscht ", sel(words, words.indexOf(right), Object.fromEntries(words.map((_, i) => [i, "Vergleiche, wie weit sich das obere Ende und der Fuß bewegen. Hilft eine Zeichnung?"]).filter((_, i) => i !== words.indexOf(right)))), " das obere Ende.")],
      "Vergleiche, wie weit sich oben und unten bewegen.",
      `Nachgerechnet: Der Fuß rutscht ${right} das obere Ende.`,
      [wl("Schätzen und prüfen", "Das Ergebnis siehst du erst nach der Rechnung in den nächsten Schritten.", `Oben ${fd(d)} m, am Fuß ${fd(rd(slide, 2))} m`)],
    ));
    steps[0].keyInstruction = steps[0].instruction.replace(base, oldBase);
    if (level === 1) {
      steps.push(stepW(
        "Wie hoch ist das obere Ende nach dem Rutschen?",
        [text("Das obere Ende ist jetzt ", num(top, { width: 3, unit: "m", decimal: true }), " hoch.")],
        `Das obere Ende war ${fd(b)} m hoch und rutscht um ${fd(d)} m nach unten.`,
        `${fd(top)} m.`,
        [wl("Neue Höhe", `Die Höhe verringert sich um ${fd(d)} m.`, `${fd(b)} m − ${fd(d)} m = ${fd(top)} m`)],
      ));
    }
    steps.push(stepW(
      `Wie weit steht der Fuß nach dem Rutschen von der Wand entfernt? Runde auf Hundertstel.`,
      [text("Der Fuß steht jetzt ", num(foot, { round: 2, width: 5, unit: "m", mistakes: [{ value: a, message: `So weit stand der Fuß vorher. ${noun} steht jetzt flacher, der Fuß ist also weiter außen.` }, { value: c - top, message: `${noun}, die Wand und der Boden bilden ein rechtwinkliges Dreieck. Subtrahiere nicht einfach die Längen.` }] }), " von der Wand entfernt.")],
      `${noun} (${fd(c)} m) ist die Hypotenuse. Die Höhe ist jetzt ${fd(top)} m. Welche Seite fehlt?`,
      `Fußabstand = √(${fd(c)}² − ${fd(top)}²) ≈ ${m(foot)}.`,
      [
        wl("Dreieck erkennen", `${noun} ist die Hypotenuse. Die Wandhöhe (${fd(top)} m) und der Fußabstand sind die Katheten.`),
        wl("Pythagoras umstellen", "Der Fußabstand f erfüllt f² = Länge² − Höhe².", `f² = ${fd(c)}² − ${fd(top)}² = ${fd(rd(sq(c) - sq(top), 4))}`),
        wl("Wurzel ziehen", "Ziehe die Wurzel und runde auf Hundertstel.", `f = √${fd(rd(sq(c) - sq(top), 4))} ≈ ${m(foot)}`),
      ],
    ));
    steps[steps.length - 1].hintRetry = `Rechne ${fd(c)}² − ${fd(top)}². Aus welcher Zahl ziehst du dann die Wurzel?`;
    steps.push(stepW(
      "Um wie viel Meter ist der Fuß nach außen gerutscht? Runde auf Hundertstel.",
      [text("Der Fuß ist um ", num(slide, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: d, message: `Das obere Ende ist um ${fd(d)} m gerutscht. Der Fuß rutscht anders weit. Vergleiche den neuen und den alten Fußabstand.` }, { value: rd(foot, 2), message: "Das ist der neue Abstand zur Wand. Gefragt ist, wie viel er sich verändert hat." }] }), " nach außen gerutscht.")],
      `Vergleiche den neuen Fußabstand mit dem alten Abstand von ${fd(a)} m.`,
      `${m(slide)}.`,
      [wl("Unterschied bilden", "Die Verschiebung ist der neue Abstand minus der alte.", `${m(foot)} − ${fd(a)} m ≈ ${m(slide)}`), wl("Vergleich mit dem oberen Ende", `Oben ${fd(d)} m, am Fuß ${m(slide)}. Der Fuß rutscht ${right} das obere Ende.`)],
    ));
    return { steps };
  }

  // Stufe 3: Der Fuß wird nach außen gezogen, wie weit sinkt das obere Ende?
  const e = pick(rng, [0.5, 1]);
  const foot2 = a + e, top2 = Math.sqrt(c * c - sq(foot2)), sink = b - top2;
  const right = sink > e + 0.005 ? canon[0] : sink < e - 0.005 ? canon[2] : canon[1];
  steps.push(stepW(
    `${base} Jemand zieht den Fuß ${fd(e)} m weiter von der Wand weg. ${noun} rutscht dabei nach unten. Schätze zuerst, ohne zu rechnen: Sinkt das obere Ende weiter, genauso weit oder weniger weit, als der Fuß wandert?`,
    [text("Das obere Ende sinkt ", sel(words, words.indexOf(right), Object.fromEntries(words.map((_, i) => [i, "Vergleiche, wie weit sich das obere Ende und der Fuß bewegen. Hilft eine Zeichnung?"]).filter((_, i) => i !== words.indexOf(right)))), " der Fuß wandert.")],
    "Vergleiche, wie weit sich oben und unten bewegen.",
    `Nachgerechnet: Das obere Ende sinkt ${right} der Fuß wandert.`,
    [wl("Schätzen und prüfen", "Das Ergebnis siehst du erst nach der Rechnung.", `Fuß ${fd(e)} m, oben ${m(sink)}`)],
  ));
  steps.push(stepW(
    "Wie hoch ist das obere Ende jetzt? Runde auf Hundertstel.",
    [text("Das obere Ende ist jetzt ", num(top2, { round: 2, width: 5, unit: "m", mistakes: [{ value: b - e, message: "Das obere Ende sinkt nicht um dieselbe Strecke, um die der Fuß wandert. Rechne mit dem Satz des Pythagoras." }] }), " hoch.")],
    `Der Fuß steht jetzt ${fd(foot2)} m von der Wand. ${noun} (${fd(c)} m) ist die Hypotenuse. Welche Kathete fehlt?`,
    `Höhe = √(${fd(c)}² − ${fd(foot2)}²) ≈ ${m(top2)}.`,
    [
      wl("Neuer Fußabstand", `Der Fuß wird um ${fd(e)} m nach außen gezogen.`, `${fd(a)} m + ${fd(e)} m = ${fd(foot2)} m`),
      wl("Pythagoras umstellen", "Die Höhe h erfüllt h² = Länge² − Fußabstand².", `h² = ${fd(c)}² − ${fd(foot2)}² = ${fd(rd(sq(c) - sq(foot2), 4))}`),
      wl("Wurzel ziehen", "Ziehe die Wurzel und runde auf Hundertstel.", `h = √${fd(rd(sq(c) - sq(foot2), 4))} ≈ ${m(top2)}`),
    ],
  ));
  steps.push(stepW(
    "Um wie viel Meter ist das obere Ende nach unten gerutscht? Runde auf Hundertstel.",
    [text("Das obere Ende ist um ", num(sink, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: e, message: `Der Fuß ist um ${fd(e)} m gewandert. Das obere Ende rutscht anders weit. Vergleiche die Höhen vorher und nachher.` }] }), " nach unten gerutscht.")],
    `Vergleiche die neue Höhe mit der alten Höhe von ${fd(b)} m.`,
    `${m(sink)}.`,
    [wl("Unterschied bilden", "Die Absenkung ist die alte Höhe minus die neue.", `${fd(b)} m − ${m(top2)} ≈ ${m(sink)}`), wl("Vergleich mit dem Fuß", `Fuß ${fd(e)} m, oben ${m(sink)}. Das obere Ende sinkt ${right} der Fuß wandert.`)],
  ));
  steps[0].keyInstruction = `${oldBase} Jemand zieht den Fuß ${fd(e)} m weiter von der Wand weg. Die Leiter rutscht dabei nach unten. Schätze zuerst, ohne zu rechnen: Das obere Ende sinkt weiter, genauso weit oder weniger weit als der Fuß wandert?`;
  steps[1].keyInstruction = "Wie hoch ist das obere Ende der Leiter jetzt? Runde auf Hundertstel.";
  steps[1].hintRetry = `Der Fußabstand ist jetzt ${fd(foot2)} m. Welcher Wert fehlt im Dreieck, und wie bekommst du ihn?`;
  return { steps };
}

// ===========================================================================
// knobel-pyth-ameise: Der Weg der Ameise

function ameise(level: Level, rng: Rng) {
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < 200; i++) {
    a = randInt(rng, 2, level === 1 ? 4 : 6);
    b = randInt(rng, a + 1, level === 1 ? 6 : 9);
    c = randInt(rng, b + 2, level === 1 ? 12 : 16);
    const s = [Math.hypot(a + b, c), Math.hypot(a + c, b), Math.hypot(b + c, a)].sort((p, q) => p - q);
    if (s[1] - s[0] > 0.4 && s[2] - s[1] > 0.4) break;
  }
  type Way = { name: string; x: number; y: number; z: number; k1: number; len: number; rect: string };
  const raw = shuffle(rng, [[a, b, c], [a, c, b], [b, c, a]] as [number, number, number][]);
  const ways: Way[] = raw.map(([x, y, z], i) => ({ name: `Weg ${"ABC"[i]}`, x, y, z, k1: x + y, len: Math.hypot(x + y, z), rect: `${x + y} cm × ${z} cm` }));
  const diag = Math.sqrt(a * a + b * b + c * c);
  const shortest = ways.reduce((p, q) => (q.len < p.len ? q : p));
  const r1 = (v: number) => fd(rd(cl(v), 1));
  const base = `Ein Quader ist ${a} cm breit, ${b} cm tief und ${c} cm hoch. Eine Ameise läuft nur über die Oberfläche von einer Ecke zur gegenüberliegenden Ecke.`;
  const workedWay = (w: Way) => wl(w.name, "Die Kanten in einer Reihe werden zu einer Rechteckseite addiert. Die Diagonale ist die Hypotenuse.", `${w.x} cm + ${w.y} cm = ${w.k1} cm`, `Länge = √(${w.k1}² + ${w.z}²) = √${fd(sq(w.k1) + sq(w.z))} ≈ ${r1(w.len)} cm`);
  const steps: Step[] = [];

  // Schritt 1: Welche Rechtecke entstehen beim Aufklappen? (die Idee der Aufgabe)
  const rightRects = ways.map((w) => w.rect);
  const wrongRects = [`${a} cm × ${b} cm`, `${a + b + c} cm × ${a} cm`, `${a + b} cm × ${a + c} cm`].filter((t) => !rightRects.includes(t)).slice(0, 3);
  steps.push(stepW(
    `${base} Klappt man zwei benachbarte Flächen nebeneinander auf, liegt der Weg als gerade Strecke in einem Rechteck. Welche Rechteckmaße gehören zu den drei möglichen Aufklappungen? Wähle alle aus.`,
    [multiChoiceM(rng, rightRects, wrongRects, (_option, isCorrect) => isCorrect
      ? "Prüfe alle Paare von Kanten: Zwei Kanten liegen beim Aufklappen in einer Reihe, die dritte steht daneben. Passt dieses Maß dazu?"
      : "Das Rechteck besteht aus zwei aufgeklappten Flächen. Eine Seite setzt sich aus zwei Kanten zusammen, die andere ist eine einzelne Kante. Passt dieses Maß dazu?")],
    `Zwei der drei Kantenlängen (${a} cm, ${b} cm, ${c} cm) liegen beim Aufklappen in einer Reihe. Welche Paare gibt es?`,
    `Die Rechtecke sind ${rightRects.join(", ")}.`,
    [wl("Kanten in einer Reihe", "Von den drei Kanten liegen zwei in einer Reihe, die dritte steht daneben. Es gibt drei Möglichkeiten.", ...ways.map((w) => `${w.x} cm + ${w.y} cm = ${w.k1} cm, daneben ${w.z} cm`))],
  ));

  if (level === 1) {
    steps.push(stepW(
      `Die drei Rechtecke heißen ${ways.map((w) => `${w.name} (${w.rect})`).join(", ")}. Berechne die Länge jedes Weges. Runde auf Zehntel.`,
      ways.map((w) => text(`${w.name} ist `, num(w.len, { round: 1, width: 5, unit: "cm", mistakes: [{ value: w.k1 + w.z, message: "Die Ameise läuft die gerade Strecke quer über das Rechteck, nicht an den Kanten entlang. Nutze den Satz des Pythagoras." }] }), " lang.")),
      "Die Länge ist die Diagonale eines Rechtecks. Welche beiden Seiten sind die Katheten?",
      ways.map((w) => `${w.name} ≈ ${r1(w.len)} cm`).join("; "),
      ways.map(workedWay),
    ));
    steps[1].hintRetry = `Für ${ways[0].name} sind die Katheten ${ways[0].k1} cm und ${ways[0].z} cm. Wie berechnest du daraus die Hypotenuse?`;
  } else if (level === 2) {
    const names = ways.map((w) => w.rect);
    steps.push(stepW(
      "Schätze zuerst, ohne zu rechnen: Bei welchem Rechteck ist die Diagonale am kürzesten?",
      [text("Am kürzesten ist die Diagonale im Rechteck ", sel(names, names.indexOf(shortest.rect), Object.fromEntries(names.map((_, i) => [i, "Vergleiche die beiden Seiten des Rechtecks: Wie weit liegen sie auseinander? Welche Form hat die kürzeste Diagonale?"]).filter((_, i) => i !== names.indexOf(shortest.rect)))), ".")],
      "Ein Rechteck mit fast gleich langen Seiten hat bei gleichem Umfang die kürzere Diagonale. Vergleiche die Seiten.",
      `Am kürzesten ist ${shortest.rect}.`,
      [wl("Schätzen", "Die Diagonale ist am kürzesten, wenn die beiden Seiten ähnlich lang sind.", `${shortest.rect}`)],
    ));
    steps.push(stepW(
      `Berechne die Länge jedes Weges. Runde auf Zehntel.`,
      ways.map((w) => text(`Im Rechteck ${w.rect} ist der Weg `, num(w.len, { round: 1, width: 5, unit: "cm" }), " lang.")),
      "Die Länge ist die Diagonale des Rechtecks. Welche Seiten sind die Katheten?",
      ways.map((w) => `${w.rect} ergibt ${r1(w.len)} cm`).join("; "),
      ways.map(workedWay),
    ));
  } else {
    steps.push(stepW(
      `Bestimme für jeden Weg die Länge. Jeweils zwei Kanten liegen in einer Reihe, die dritte steht daneben. ${ways.map((w) => `Bei ${w.name} steht die Kante mit ${w.z} cm daneben.`).join(" ")} Runde auf Zehntel.`,
      ways.map((w) => text(`${w.name} hat die Seite `, num(w.k1, { width: 3, unit: "cm" }), `, daneben ${w.z} cm. Die Länge des Weges ist `, num(w.len, { round: 1, width: 5, unit: "cm" }), ".")),
      "Addiere bei jedem Weg zuerst die beiden Kanten in einer Reihe. Dann ist der Weg die Hypotenuse.",
      ways.map((w) => `${w.name} ≈ ${r1(w.len)} cm`).join("; "),
      ways.map(workedWay),
    ));
    steps[steps.length - 1].keyInstruction = `Bestimme für jeden Weg die Länge. Jeweils zwei Kanten liegen in einer Reihe: ${ways.map((w) => `${w.name} mit ${w.x} cm und ${w.y} cm, daneben ${w.z} cm`).join("; ")}. Runde auf Zehntel.`;
  }

  if (level !== 2) {
    const names = ways.map((w) => w.name);
    steps.push(stepW(
      "Welcher Weg ist am kürzesten?",
      [{ t: "text", parts: ["Der kürzeste Weg ist ", sel(names, names.indexOf(shortest.name), Object.fromEntries(names.map((_, i) => [i, "Vergleiche die Längen der drei Wege noch einmal."]).filter((_, i) => i !== names.indexOf(shortest.name)))), "."] } as Content],
      "Vergleiche die drei Längen.",
      `${shortest.name} ist mit ${r1(shortest.len)} cm am kürzesten.`,
      [wl("Längen vergleichen", "Der kürzeste Weg ist der mit der kleinsten Länge.", ...ways.map((w) => `${w.name} ≈ ${r1(w.len)} cm`))],
    ));
  }

  if (level === 3) {
    steps.push(stepW(
      "Die Raumdiagonale läuft durch das Innere des Quaders von Ecke zu Ecke. Sie ist die Hypotenuse eines Dreiecks mit der Flächendiagonale als einer Kathete. Wie lang ist sie, und um wie viel Zentimeter ist sie kürzer als der kürzeste Weg auf der Oberfläche? Runde beide Werte auf Zehntel.",
      [text("Die Raumdiagonale ist ", num(diag, { round: 1, width: 5, unit: "cm" }), " lang."), text("Sie ist um ", num(shortest.len - diag, { round: 1, roundSlack: 1, width: 5, unit: "cm" }), " kürzer.")],
      `Die Flächendiagonale der Grundfläche ${a} cm × ${b} cm ist √(${a}² + ${b}²). Sie und die Höhe ${c} cm sind die Katheten.`,
      `Raumdiagonale = √(${a}² + ${b}² + ${c}²) ≈ ${r1(diag)} cm, Unterschied ≈ ${r1(shortest.len - diag)} cm.`,
      [
        wl("Raumdiagonale", "Erst die Flächendiagonale der Grundfläche, dann noch einmal Pythagoras mit der Höhe.", `d² = ${a}² + ${b}² + ${c}² = ${sq(a) + sq(b) + sq(c)}`, `d = √${sq(a) + sq(b) + sq(c)} ≈ ${r1(diag)} cm`),
        wl("Unterschied", "Ziehe die Raumdiagonale vom kürzesten Weg auf der Oberfläche ab.", `${r1(shortest.len)} cm − ${r1(diag)} cm ≈ ${r1(shortest.len - diag)} cm`),
      ],
    ));
  }

  const right = "Sie läuft durch das Innere des Quaders, die Ameise bleibt auf der Oberfläche.";
  steps.push(stepW(
    `Die Raumdiagonale ist ${level === 3 ? "kürzer als jeder Weg auf der Oberfläche" : `√(${a}² + ${b}² + ${c}²) ≈ ${r1(diag)} cm lang, also kürzer als jeder Weg auf der Oberfläche`}. Warum nimmt die Ameise diesen Weg nicht?`,
    [choiceM(rng, right, [
      "Sie ist auf dem Papier kürzer, aber die Ameise kann Kanten nicht überqueren.",
      "Sie gibt es nur bei einem Würfel, bei einem Quader gibt es keine solche Linie.",
      "Sie ist länger als die drei Wege, nur die Rechnung sieht kürzer aus.",
    ], (option) => option.startsWith("Sie ist auf dem Papier")
      ? "Die drei Wege oben führen über Kanten. Die Ameise kann also um Kanten laufen."
      : option.startsWith("Sie gibt es nur")
        ? "Jeder Quader hat Raumdiagonalen, nicht nur der Würfel."
        : `Vergleiche die Zahlen: Die Raumdiagonale ist ${r1(diag)} cm lang, der kürzeste Weg auf der Oberfläche ${r1(shortest.len)} cm.`, 4)],
    "Wo verläuft die Raumdiagonale: außen oder innen?",
    right,
    [wl("Raumdiagonale", "Sie verbindet zwei gegenüberliegende Ecken und läuft durch das Innere des Quaders. Die Ameise kann sie nicht gehen.")],
  ));
  return { steps };
}

export const knobelK9PythagorasBlocks: BlockDef[] = [
  blk("knobel-pyth-tripel", tripelFabrik),
  blk("knobel-pyth-seil", seil),
  blk("knobel-pyth-leiter", leiter),
  blk("knobel-pyth-ameise", ameise),
].map(withRows);
