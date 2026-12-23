// Klasse 8 · Kapitel 1 · Gleichungen (Wiederholung): Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Muster: erst vermuten (Auswahl ohne Wertung), dann rechnen oder ausprobieren, dann die Überraschung begründen.
// Offene Antworten prüft die App über eine Bedingung (accept, distinct).

import type { BlockDef, Content, FigureItem, Pt, SliderGap, Step } from "../types";
import {
  ALL, block, choose, type Draft, fmt, lcm, mk, NAMES_K8, pick, randInt, retry, sample, sgap, st, tex, text,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

/** Vermutung ohne Wertung: Jede Wahl ist richtig */
const guess = (instruction: string, options: string[], content: Content[] = [], answer = 0): Step => st(
  instruction,
  [...content, { t: "choice", options, answer: [answer], free: true }],
  "Hier gibt es noch kein Richtig oder Falsch. Entscheide dich nach Gefühl.",
  "Wähle eine Möglichkeit. Danach prüfst du sie.",
  "Eine Vermutung zählt nie als Fehler.; Im nächsten Schritt prüfst du sie.",
);

const poly = (x: number, y: number, w: number, h: number, extra: Partial<Extract<FigureItem, { k: "polygon" }>> = {}): FigureItem =>
  ({ k: "polygon", points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as Pt[], ...extra });
const note = (x: number, y: number, t: string): FigureItem => ({ k: "text", at: [x, y], text: t });

// ===========================================================================
// knobel-gl-bruchsumme: Das Rätsel vom Grabstein (Diophant)

type Life = { x: number; fr: number[]; c1: number; son: number; c2: number };

const lifeList = (level: Lvl): Life[] => {
  const out: Life[] = [];
  const add = (fr: number[], son: number, lo: number, hi: number, minRest: number, maxRest: number) => {
    const L = [...fr, ...(son ? [son] : [])].reduce(lcm, 1);
    for (let x = L; x <= hi; x += L) {
      if (x < lo) continue;
      const rest = x - fr.reduce((s, d) => s + x / d, 0) - (son ? x / son : 0);
      if (rest < minRest || rest > maxRest) continue;
      if (!son) out.push({ x, fr, c1: rest, son: 0, c2: 0 });
      else for (let c1 = 3; c1 <= rest - 3; c1++) out.push({ x, fr, c1, son, c2: rest - c1 });
    }
  };
  if (level === 1) {
    for (const fr of [[2, 3], [2, 4], [2, 6], [3, 4], [3, 6], [4, 6], [3, 5], [4, 5], [2, 5], [5, 6], [2, 8], [4, 8]]) add(fr, 0, 30, 96, 6, 60);
  } else if (level === 2) {
    for (const fr of [[2, 4, 8], [3, 4, 6], [4, 5, 10], [2, 5, 10], [3, 6, 9], [4, 6, 8], [4, 6, 12], [5, 6, 10], [2, 6, 12], [3, 5, 15], [4, 7, 14], [6, 7, 14]]) add(fr, 0, 36, 100, 5, 60);
  } else {
    for (const fr of [[6, 12, 7], [4, 6, 12], [6, 8, 12], [4, 8, 12], [5, 6, 10], [4, 7, 14], [6, 9, 12], [5, 10, 15], [4, 5, 10], [7, 8, 14]]) for (const son of [2, 3]) add(fr, son, 40, 96, 6, 20);
  }
  return out;
};
const LIVES: Record<Lvl, Life[]> = { 1: lifeList(1), 2: lifeList(2), 3: lifeList(3) };

const PART_WORD: Record<number, string> = { 2: "die Hälfte", 3: "ein Drittel", 4: "ein Viertel", 5: "ein Fünftel", 6: "ein Sechstel", 7: "ein Siebtel", 8: "ein Achtel", 9: "ein Neuntel", 10: "ein Zehntel", 12: "ein Zwölftel", 14: "ein Vierzehntel", 15: "ein Fünfzehntel", 16: "ein Sechzehntel" };

const strip = (labels: string[]): Content => ({
  t: "figure", width: labels.length * 6 + 2, height: 6,
  items: [
    ...labels.map((l, i) => poly(1 + i * 6, 1, 6, 3, { fill: i % 2 ? "muted" : "accent", label: l })),
    note(2.5, 5, "Geburt"), note(labels.length * 6 - 0.5, 5, "Tod"),
  ],
});

function bruchsumme(level: Lvl, rng: () => number): Draft {
  const life = pick(rng, LIVES[level]);
  const { x, fr, c1, son, c2 } = life;
  const who = pick(rng, [["der", "Er"], ["die", "Sie"]] as const);
  const phases = level === 1 ? ["als Kind", "auf Reisen"] : ["als Kind", "in der Lehre", "auf Reisen"];
  const sentences = fr.map((d, i) => `${PART_WORD[d].charAt(0).toUpperCase()}${PART_WORD[d].slice(1)} des Lebens war ${who[1].toLowerCase()} ${phases[i]}.`);
  const tail = son
    ? [`Nach ${c1} weiteren Jahren kam ein Sohn zur Welt.`, `Der Sohn wurde genau ${son === 2 ? "halb" : "ein Drittel"} so alt wie ${who[0] === "die" ? "die Mutter" : "der Vater"}.`, `Nach seinem Tod vergingen noch ${c2} Jahre bis zum eigenen Tod.`]
    : [`Die letzten ${c1} Jahre lebte ${who[1].toLowerCase()} zu Hause.`];
  const parts = [...fr.map((d) => `1/${d}`), ...(son ? [`${c1} J.`, `Sohn 1/${son}`, `${c2} J.`] : [`${c1} J.`])];
  const intro = [text(`Auf einem alten Grabstein steht das Leben ${who[0] === "der" ? "eines Gelehrten" : "einer Gelehrten"} als Rätsel. ${[...sentences, ...tail].join(" ")}`), strip(parts), text("Die Lebenslinie ist nicht maßstäblich.")];
  const stepGuess = guess("Vermute zuerst: Wie alt wurde diese Person?", ["unter 40", "40 bis 59", "60 bis 79", "80 oder älter"], [], x < 40 ? 0 : x < 60 ? 1 : x < 80 ? 2 : 3);
  const fracSum = [...fr, ...(son ? [son] : [])];
  const L = fracSum.reduce(lcm, 1);
  const rest = c1 + c2;
  const eqTxt = `${fracSum.map((d) => `x/${d}`).join(" + ")} + ${rest} = x`;
  const stepAge = st(
    "Löse das Rätsel. Wie alt wurde die Person?",
    [text("Alter: ", sgap(x, { width: 4, signed: false, unit: "Jahre", mistakes: [mk(rest, "Das sind nur die Jahre, die nicht als Bruchteil angegeben sind. Die Bruchteile gehören auch zum Leben.")] }))],
    "Alle Lebensabschnitte sind ganze Jahre. Durch welche Zahlen muss das Alter dann teilbar sein? Oder nenne das Alter x.",
    `Nenne das Alter x. Addiere alle Abschnitte. Zusammen ergeben sie x.`,
    `Die Abschnitte zusammen sind das ganze Leben: ${eqTxt}.; Mit ${L} multiplizieren und nach x auflösen: x = ${x}. Probe: ${fracSum.map((d) => `${x}/${d} = ${x / d}`).join(", ")}.`,
  );
  // Steinmetz: welche Alter sind überhaupt möglich?
  let stepStone: Step;
  if (level < 3) {
    // verwitterter Stein: Nur ein Alter im Bereich der Chronik ist durch alle Nenner teilbar
    const set = pick(rng, level === 1 ? [[4, 6], [6, 8], [6, 9], [4, 10], [8, 12], [6, 10]] : [[3, 4, 8], [4, 6, 9], [4, 5, 10], [3, 5, 6], [4, 6, 10], [3, 6, 8]]);
    const M = set.reduce(lcm, 1);
    const { age, lo } = retry(() => {
      const age = M * randInt(rng, 1, Math.floor(96 / M));
      const lo = age - randInt(rng, 2, M - 2);
      return age >= 30 && lo >= 20 ? { age, lo } : null;
    });
    const hi = lo + M;
    const places = level === 1 ? ["als Kind", "auf Reisen"] : ["als Kind", "in der Lehre", "auf Reisen"];
    // Alter im Bereich, bei denen nur ein Teil der Abschnitte aufgeht
    const partly = Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i).filter((v) => v !== age && set.some((d) => v % d === 0));
    stepStone = st(
      `Ein zweiter Grabstein ist verwittert. Lesbar ist noch: ${set.map((d, i) => `${PART_WORD[d]} des Lebens ${places[i]}`).join(", ")}. Die letzten Jahre zu Hause fehlen. Eine alte Chronik verrät nur: Die Person wurde älter als ${lo} und jünger als ${hi} Jahre. Alle Abschnitte sind ganze Jahre. Wie alt wurde sie?`,
      [text("Alter: ", sgap(age, { width: 4, signed: false, unit: "Jahre", mistakes: partly.map((v) => mk(v, `Bei ${v} Jahren ist ${PART_WORD[set.find((d) => v % d !== 0)!]} davon keine ganze Zahl von Jahren.`)) }))],
      "Die letzten Jahre kennst du nicht. Was verraten die Bruchteile trotzdem über das Alter?",
      `Jeder Abschnitt ist eine ganze Zahl von Jahren. Prüfe die Zahlen zwischen ${lo} und ${hi} darauf.`,
      `Das Alter muss ${set.map((d) => `durch ${d}`).join(" und ")} teilbar sein, also durch ${M}.; Zwischen ${lo} und ${hi} gibt es nur eine solche Zahl: ${age}.`,
    );
  } else {
    // verwitterter Stein: Unter allen Altern bis 100 ergibt nur eines eine Quadratzahl als Rest
    const set = pick(rng, [[2, 3, 10], [2, 3, 15], [2, 4, 7], [2, 4, 10], [2, 5, 6], [2, 6, 12], [2, 6, 15], [3, 4, 6], [3, 5, 6], [3, 5, 15], [3, 6, 10], [3, 6, 12], [4, 6, 12], [5, 6, 10]]);
    const M = set.reduce(lcm, 1);
    const share = M - set.reduce((s, d) => s + M / d, 0);
    const ages = Array.from({ length: Math.floor(100 / M) }, (_, i) => M * (i + 1));
    const rests = ages.map((a) => (a / M) * share);
    const hit = rests.findIndex((r) => Number.isInteger(Math.sqrt(r)));
    const age = ages[hit], last = rests[hit];
    const places = ["als Kind", "in der Lehre", "auf Reisen"];
    stepStone = st(
      `Ein zweiter Grabstein ist verwittert. Lesbar ist noch: ${set.map((d, i) => `${PART_WORD[d]} des Lebens ${places[i]}`).join(", ")}. Die letzten Jahre zu Hause fehlen. Eine alte Chronik verrät: Ihre Anzahl war eine Quadratzahl, und die Person wurde höchstens 100 Jahre alt. Alle Abschnitte sind ganze Jahre. Wie alt wurde sie?`,
      [text("Alter: ", sgap(age, { width: 4, signed: false, unit: "Jahre", mistakes: [mk(last, "Das sind nur die letzten Jahre zu Hause. Gefragt ist das ganze Leben.")] }))],
      "Welche Alter sind überhaupt möglich, wenn alle Abschnitte ganze Jahre sind? Schreibe zu jedem die letzten Jahre auf.",
      `Das Alter muss durch ${set[0]}, ${set[1]} und ${set[2]} teilbar sein. Ziehe für jedes mögliche Alter die drei Abschnitte ab. Wo bleibt eine Quadratzahl?`,
      `Möglich sind die Alter ${ages.join(", ")}.; Dazu gehören die letzten Jahre ${rests.join(", ")}.; Nur ${last} ist eine Quadratzahl, also ${age} Jahre.`,
    );
  }
  return { intro, steps: [stepGuess, stepAge, stepStone] };
}

// ===========================================================================
// knobel-gl-parameter: Die unlösbare Gleichung

function parameter(level: Lvl, rng: () => number): Draft {
  const sg = (v: number) => (v < 0 ? `− ${-v}` : `+ ${v}`);
  const gp = (v: number) => (v < 0 ? `+(${v})` : `+${v}`);
  // Stufe 1: a · x + q = p · x + c, sabotiert nur mit a = p
  // Stufe 2/3: a · (x − k) + b = feste Seite durch (k | b): x = k passt zu jedem a
  const p = pick(rng, [2, 3]);
  const q = randInt(rng, 1, 5);
  const c = retry(() => { const v = randInt(rng, -5, 5); return v === 0 || v === q ? null : v; });
  const { k, b, e, j } = retry(() => {
    const k = pick(rng, [-3, -2, 2, 3]);
    const b = randInt(rng, 1, 6);
    const j = level === 3 ? pick(rng, [-2, -1, 1, 2]) : 0;
    const e = b - p * (k + j);
    return e !== 0 && k + j !== 0 && Math.abs(e) <= 9 ? { k, b, e, j } : null;
  });
  const inner = (v: number) => `(x ${sg(v)})`;
  const rightTex = level === 1 ? `${p}x ${sg(c)}` : level === 2 ? `${p}x ${sg(e)}` : `${p} \\cdot ${inner(j)} ${sg(e)}`;
  const eq = level === 1 ? `a \\cdot x + ${q} = ${rightTex}` : `a \\cdot ${inner(-k)} + ${b} = ${rightTex}`;
  const fixed = level === 1 ? `${p}*x+(${c})` : level === 2 ? `${p}*x${gp(e)}` : `${p}*(x${gp(j)})${gp(e)}`;
  const moving = level === 1 ? `p*x+${q}` : `p*(x${gp(-k)})+${b}`;
  const intro = [text("Du darfst die Zahl a frei wählen. Dein Ziel: die Gleichung sabotieren, bis sie gar keine Lösung mehr hat."), tex(eq)];
  const stepGuess = guess("Vermute zuerst: Kannst du a so wählen, dass keine Zahl x die Gleichung löst?", ["Ja, das geht", "Nein, egal welches a ich nehme"], [], level === 1 ? 0 : 1);
  const lo = -3, hi = 7;
  const start = retry(() => { const v = randInt(rng, lo, hi); return Math.abs(v - p) >= 3 ? v : null; });
  const goal = level === 1 ? "Geraden sind noch nicht parallel" : "Geraden liegen noch nicht aufeinander";
  const slider: SliderGap = {
    gap: "slider", fn: moving, min: lo, max: hi, step: 1, start, answer: p, label: "a",
    hintHigh: `Die ${goal}. Probiere ein kleineres a.`,
    hintLow: `Die ${goal}. Probiere ein größeres a.`,
  };
  const plot = { t: "coord" as const, xMin: -6, xMax: 6, yMin: -12, yMax: 12, yStep: 2, yLabelEvery: 4, graphs: [{ fn: fixed, color: "coral" as const, dashed: true }] };
  const steps: Step[] = [stepGuess];
  if (level === 1) {
    steps.push(st(
      "Jede Seite ist eine Gerade. Die orange gestrichelte bleibt fest, die mit a verstellst du. Sabotiere: Stelle a so ein, dass keine Zahl x die Gleichung löst.",
      [{ ...plot, sliders: [slider] }],
      "Die Gleichung stimmt dort, wo beide Geraden dieselbe Höhe haben. Wann passiert das nirgends, auch nicht außerhalb des Bildes?",
      "Verstelle a in kleinen Schritten und beobachte, wie sich die Gerade dreht.",
      `Für a = ${p} sind beide Geraden gleich steil.; Sie sind parallel und treffen sich nie.`,
    ));
    steps.push(st(
      "Wie viele Zahlen a machen die Gleichung unlösbar?",
      [choose(rng, "Genau eine: Nur dann sind die Geraden parallel.", [
        "Unendlich viele: Fast jede Zahl sabotiert die Gleichung.",
        "Zwei: eine etwas zu große und eine etwas zu kleine.",
        "Keine: Irgendwo treffen sich zwei Geraden immer.",
      ], [
        "Nimm eine solche Zahl und verlängere die Geraden. Sind sie verschieden steil, was passiert dann irgendwann?",
        "Ist die Gerade steiler oder flacher als die feste, schneiden sie sich. Probiere es am Regler.",
        "Stelle den Regler so ein, dass beide gleich steil sind. Treffen sie sich dann?",
      ])],
      "Was passiert mit zwei Geraden, die verschieden steil sind, wenn man sie weit genug verlängert?",
      "Für welche Steigung treffen sie sich nie? Wie viele solche Steigungen gibt es?",
      `Verschieden steile Geraden schneiden sich immer irgendwo.; Nur a = ${p} macht beide gleich steil.`,
    ));
    const [u, v, w] = retry(() => {
      const u = randInt(rng, 3, 7), v = randInt(rng, 1, 3), w = randInt(rng, 1, 6);
      return u - v !== p && u - v >= 2 ? [u, v, w] as const : null;
    });
    const m = u - v;
    steps.push(st(
      "Jetzt ohne Bild: Für welches a hat diese Gleichung keine Lösung?",
      [tex(`a \\cdot x + ${w + q} = ${u}x + ${w} − ${v === 1 ? "" : v}x`), text("a = ", sgap(m, { width: 3, mistakes: [mk(u, "Rechts steht noch ein zweites Glied mit x. Fasse zuerst zusammen.")] }))],
      "Wie steil ist die rechte Seite wirklich?",
      "Fasse die rechte Seite zusammen. Vergleiche dann die Zahlen vor dem x und die Zahlen ohne x.",
      `Rechts steht zusammengefasst ${m === 1 ? "" : m}x + ${w}.; Mit a = ${m} sind die Seiten gleich steil, aber ${w + q} ist nicht ${w}.`,
    ));
  } else {
    steps.push(st(
      "Jede Seite ist eine Gerade. Die orange gestrichelte bleibt fest, die mit a verstellst du. Sabotiere: Parallele Geraden treffen sich nie. Stelle a so ein, dass beide Geraden gleich steil sind. Was passiert?",
      [{ ...plot, sliders: [slider] }, choose(rng, "Sie liegen aufeinander: Jede Zahl x ist eine Lösung.", [
        "Sie sind parallel: Keine Zahl x ist eine Lösung.",
        "Sie schneiden sich einmal: Genau eine Zahl x ist Lösung.",
        "Sie liegen aufeinander: Darum gibt es gar keine Lösung.",
      ], [
        "Schau genau hin: Ist zwischen den beiden Geraden wirklich ein Abstand?",
        "Sind die Geraden gleich steil, können sie sich nicht kreuzen. Was siehst du?",
        "Liegen die Geraden aufeinander, haben sie bei jedem x dieselbe Höhe. Was heißt das für die Gleichung?",
      ])],
      "Verstelle a, bis sich die Gerade so wenig wie möglich von der festen unterscheidet. Schau dann genau hin.",
      "Vergleiche die Höhen beider Geraden an mehreren Stellen x.",
      `Für a = ${p} sind beide Geraden gleich steil.; Sie liegen sogar aufeinander, also ist jede Zahl eine Lösung.`,
    ));
    // drei sehr verschiedene a: Alle Geraden laufen durch denselben Punkt der festen Geraden
    const fan = [-2, 0, 6].map((a) => ({ fn: moving.replace("p", `(${a})`) }));
    steps.push(st(
      "Die Sabotage ist gescheitert. Hier siehst du drei Geraden für drei andere Werte von a. Welche Zahl x löst die Gleichung bei jedem a?",
      [{ ...plot, graphs: [...plot.graphs, ...fan] }, text("x = ", sgap(k, { width: 3, mistakes: [mk(-k, "Schau auf der x-Achse nach, auf welcher Seite von 0 der Punkt liegt."), mk(b, "Das ist die Höhe des Punktes. Gefragt ist die Stelle auf der x-Achse.")].filter((m, i, all) => m.value !== k && all.findIndex((o) => o.value === m.value) === i) }))],
      "Gibt es einen Punkt, durch den alle Geraden laufen?",
      "Lies ab, an welcher Stelle der x-Achse dieser Punkt liegt.",
      `Alle Geraden mit a laufen durch den Punkt (${fmt(k)} | ${b}).; Er liegt auf der festen Geraden, also ist x = ${fmt(k)} immer eine Lösung.`,
    ));
    steps.push(st(
      `Warum ist es bei x = ${fmt(k)} egal, welche Zahl a ist? Schau auf die Gleichung.`,
      [tex(eq), choose(rng, "Die Klammer mit a wird dort 0, also fällt a weg.", [
        "Dort ist x gleich 0, und deshalb fällt a aus der Rechnung.",
        "Dort ist a genauso groß wie die Steigung der festen Geraden.",
        "Die feste Gerade passt sich an dieser Stelle jedem a an.",
      ], [
        `Die Stelle ist x = ${fmt(k)} und nicht x = 0. Setze sie in die Klammer ein.`,
        "Du kannst a am Regler beliebig wählen. Der Punkt bleibt trotzdem stehen.",
        "Rechts kommt gar kein a vor. Die feste Gerade ändert sich nie. Was passiert links?",
      ])],
      "Wo steht a in der Gleichung, und womit wird a malgenommen?",
      `Setze x = ${fmt(k)} in die Klammer ${inner(-k)} ein. Was kommt heraus?`,
      `Für x = ${fmt(k)} ist die Klammer ${inner(-k)} gleich 0.; a mal 0 ist immer 0. Links bleibt ${b}, und rechts kommt auch ${b} heraus.`,
    ));
    // Sabotage gelingt erst, wenn man noch eine zweite Zahl verstellen darf
    const b0 = b;
    const eq2 = `a \\cdot ${inner(-k)} + b = ${rightTex}`;
    steps.push(st(
      "Jetzt darfst du auch die Zahl b wählen. Sabotiere: Welche a und b machen die Gleichung unlösbar?",
      [tex(eq2), text("a = ", sgap(p, { width: 3, signed: true, mistakes: [] }), "   b = ", sgap(b0 + 1, {
        width: 3, signed: true, accept: `x != ${b0}`, acceptMessage: "Mit diesem b gibt es Lösungen. Vergleiche die Höhen der beiden Geraden.",
      }))],
      "Zwei Geraden treffen sich nie, wenn sie gleich steil und verschieden hoch sind.",
      "Wähle zuerst a so, dass beide Seiten gleich steil sind. Ändere dann b.",
      `Mit a = ${p} sind beide Seiten gleich steil.; Ist b nicht ${b0}, dann sind sie verschieden hoch und es gibt keine Lösung.`,
    ));
  }
  return { intro, steps };
}

// ===========================================================================
// knobel-gl-saft: Saft und Wasser

/** Gläser als Kästchenreihen: ein Kästchen ist ein Becher */
const glasses = (rows: { name: string; juice: number; water: number }[]): Content => {
  const most = Math.max(...rows.map((r) => r.juice + r.water));
  return {
    t: "figure", width: 6 + most * 2 + 1, height: rows.length * 4 + 1,
    items: rows.flatMap((r, row): FigureItem[] => [
      note(3, 2 + row * 4, r.name),
      ...Array.from({ length: r.juice + r.water }, (_, i) => poly(6 + i * 2, 1 + row * 4, 2, 2, { fill: i < r.juice ? "coral" : "accent" })),
    ]),
  };
};
const terminates = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
const r2 = (v: number) => Math.round(v * 100) / 100;

function saftLoeffel(rng: () => number): Draft {
  const [V, s] = pick(rng, [[100, 25], [60, 20], [80, 20], [120, 30], [150, 30], [200, 50], [90, 10], [40, 10], [60, 15], [70, 30], [180, 20], [150, 50]]);
  const drink = pick(rng, ["Orangensaft", "Apfelsaft", "Traubensaft", "Kirschsaft"]);
  const kid = pick(rng, NAMES_K8);
  const back = (s * s) / (V + s); // Saft im zurückgeschöpften Löffel
  const moved = (s * V) / (V + s);
  const intro = [text(`${kid} hat ein Glas mit ${V} ml ${drink} und ein Glas mit ${V} ml Wasser. Zuerst kommt ein Löffel mit ${s} ml Saft ins Wasserglas. Dann wird umgerührt. Danach wandert ein Löffel mit ${s} ml der Mischung zurück ins Saftglas.`)];
  const stepGuess = guess("Vermute zuerst: Ist am Ende mehr Wasser im Saftglas oder mehr Saft im Wasserglas?", ["mehr Wasser im Saftglas", "mehr Saft im Wasserglas", "gleich viel"], [], 2);
  const stepBack = st(
    "Wie viel Saft steckt in dem Löffel, der zurückwandert?",
    [text("Saft im Löffel: ", sgap(back, { width: 4, decimal: true, signed: false, unit: "ml", mistakes: [mk(s, "Im Löffel ist nicht nur Saft. Vorher war schon Wasser im Glas."), mk(moved, "Das ist der Wasseranteil des Löffels.")].filter((m) => Math.abs(m.value - back) > 1e-9) }))],
    "Nach dem ersten Löffel ist das Wasserglas eine Mischung. Welcher Anteil davon ist Saft?",
    `Im Wasserglas sind jetzt ${V + s} ml, davon ${s} ml Saft. Der Löffel nimmt ${s} ml mit demselben Anteil.`,
    `Saftanteil im Wasserglas: ${s} von ${V + s}.; Im Löffel: ${s} · ${s} : ${V + s} = ${fmt(back)} ml Saft.`,
  );
  const stepBoth = st(
    "Rechne nach: Wie viel Wasser ist am Ende im Saftglas, und wie viel Saft im Wasserglas?",
    [text("Wasser im Saftglas: ", sgap(moved, { width: 4, decimal: true, signed: false, unit: "ml", mistakes: [mk(back, "Das ist der Saft im Löffel. Der Rest des Löffels ist Wasser.")].filter((m) => Math.abs(m.value - moved) > 1e-9) })),
      text("Saft im Wasserglas: ", sgap(moved, { width: 4, decimal: true, signed: false, unit: "ml", mistakes: [mk(s, "Ein Teil des Safts ist mit dem zweiten Löffel wieder zurückgewandert.")] }))],
    "Schau auf den zweiten Löffel: Wie viel Wasser nimmt er mit, wie viel Saft bringt er zurück?",
    `Von den ${s} ml im Löffel sind ${fmt(back)} ml Saft. Der Rest ist Wasser.`,
    `Wasser im Saftglas: ${s} − ${fmt(back)} = ${fmt(moved)} ml.; Saft im Wasserglas: ${s} − ${fmt(back)} = ${fmt(moved)} ml. Beides ist gleich.`,
  );
  const stepWhy = st(
    "Gleich viel! Warum muss das so sein, auch bei einem anderen Löffel?",
    [choose(rng, "Jedes Glas hat wieder gleich viel. Fehlender Saft steht durch Wasser ersetzt.", [
      "Beim Zurückschöpfen ist der Löffel gleich groß, also trägt er gleich viel Saft wie vorher.",
      "Das Umrühren verteilt Saft und Wasser gleichmäßig auf beide Gläser.",
      "Das klappt nur, weil hier die Zahlen passend gewählt sind, sonst wäre es ungleich.",
    ], [
      "Der zweite Löffel trägt auch Wasser mit, also weniger Saft als der erste. Zähle, was jedes Glas am Ende enthält.",
      "Am Ende sind die Gläser nicht gleich gemischt. Zähle, wie voll jedes Glas ist.",
      "Probiere es mit einem anderen Löffel. Überlege: Wie voll sind beide Gläser am Ende?",
    ])],
    "Wie viel Flüssigkeit ist am Anfang und am Ende in jedem Glas?",
    "Im Saftglas fehlt etwas Saft. Womit ist der Platz jetzt gefüllt, und wo ist dieser Saft?",
    `Beide Gläser enthalten am Ende wieder ${V} ml.; Was im Saftglas an Saft fehlt, ist genau durch Wasser ersetzt, und dieser Saft ist im Wasserglas.`,
  );
  return { intro, steps: [stepGuess, stepBack, stepBoth, stepWhy] };
}

function saft(level: Lvl, rng: () => number): Draft {
  if (level === 3) return saftLoeffel(rng);
  const kid = pick(rng, NAMES_K8);
  const drink = pick(rng, ["Apfelsaft", "Orangensaft", "Johannisbeersaft", "Traubensaft"]);
  // Stufe 1: beide Gläser bekommen je einen Becher mehr; Stufe 2: freie Verhältnisse
  const { a, b, c, d, add } = retry(() => {
    let a: number, b: number, c: number, d: number;
    if (level === 1) {
      [a, b] = pick(rng, [[1, 2], [2, 3], [1, 3], [2, 5], [1, 4], [2, 4], [4, 5], [1, 5]]);
      c = a + 1; d = b + 1;
    } else {
      a = randInt(rng, 2, 6); b = randInt(rng, a + 1, 9); c = randInt(rng, 2, 7); d = randInt(rng, 2, 10);
      if (c >= d || a * (c + d) === c * (a + b) || (c >= a && d <= b) || (c <= a && d >= b) || (a + b) === (c + d)) return null;
    }
    // Wasser, das dem stärkeren Glas fehlt, damit es wie das schwächere schmeckt
    const [hs, hw, ls, lw] = c / (c + d) > a / (a + b) ? [c, d, a, b] : [a, b, c, d];
    const add = (hs * lw) / ls - hw;
    return terminates(add) && add > 0 && lcm(a + b, c + d) <= 60 ? { a, b, c, d, add } : null;
  });
  const swap = rng() < 0.5;
  const g = swap ? [{ name: "Glas A", juice: c, water: d }, { name: "Glas B", juice: a, water: b }] : [{ name: "Glas A", juice: a, water: b }, { name: "Glas B", juice: c, water: d }];
  const share = (r: { juice: number; water: number }) => r.juice / (r.juice + r.water);
  const strong = share(g[0]) > share(g[1]) ? g[0] : g[1];
  const weak = strong === g[0] ? g[1] : g[0];
  const H = lcm(a + b, c + d);
  const inH = (r: { juice: number; water: number }) => (r.juice * H) / (r.juice + r.water);
  const intro = [text(`${kid} mischt ${drink} mit Wasser. In den Bildern ist ein Kästchen ein Becher: Beige ist Saft, Blau ist Wasser.`), glasses(g),
    ...(level === 1 ? [text(`In beiden Gläsern ist genau ${b - a === 1 ? "ein Becher" : `${b - a} Becher`} mehr Wasser als Saft.`)] : [])];
  const stepGuess = guess("Vermute zuerst: Welches Glas schmeckt stärker nach Saft?", ["Glas A schmeckt stärker", "Glas B schmeckt stärker", "beide schmecken gleich"], [], strong === g[0] ? 0 : 1);
  const stepSame = st(
    `Jetzt fair vergleichen: Stell dir beide Mischungen in gleich großen Kannen mit je ${H} Bechern vor. Wie viele Becher Saft sind in jeder Kanne?`,
    g.map((r) => text(`${r.name}: `, sgap(inH(r), { width: 3, signed: false, unit: "Becher Saft", mistakes: [mk(r.juice, "So viel Saft ist in dem kleinen Glas. Wie oft passt das Glas in die große Kanne?")].filter((m) => m.value !== inH(r)) }))),
    "Wie oft passt ein Glas in die Kanne? So oft nimmst du auch den Saft.",
    `Glas A hat ${g[0].juice + g[0].water} Becher. Wie viele Gläser füllen die Kanne mit ${H} Bechern?`,
    g.map((r) => `${r.name}: ${H} : ${r.juice + r.water} = ${H / (r.juice + r.water)} Gläser, also ${H / (r.juice + r.water)} · ${r.juice} = ${inH(r)} Becher Saft`).join(".; ") + ".",
  );
  const stepDecide = st(
    "Jetzt entscheide: Welches Glas schmeckt stärker nach Saft?",
    [choose(rng, strong.name, [weak.name, "beide gleich"], [
      `Vergleiche den Saft in den beiden Kannen. Beide Kannen sind gleich groß.`,
      "Sind in beiden Kannen wirklich gleich viele Becher Saft?",
    ])],
    "Schau auf deine beiden Kannen: Sie sind gleich groß. Worin unterscheiden sie sich?",
    "In welcher gleich großen Kanne steckt mehr Saft?",
    `In der Kanne von ${strong.name} sind ${inH(strong)} Becher Saft, bei ${weak.name} nur ${inH(weak)}.; Also schmeckt ${strong.name} stärker.`,
  );
  const stepWater = st(
    `${strong.name} ist stärker. Wie viele Becher Wasser muss man dazugießen, damit es genauso schmeckt wie ${weak.name}?`,
    [text(sgap(r2(add), { width: 4, signed: false, decimal: true, unit: "Becher", mistakes: [mk(r2(weak.water - strong.water), "Hier zählt nicht der Unterschied beim Wasser, sondern das Verhältnis von Saft zu Wasser.")].filter((m) => m.value > 0 && Math.abs(m.value - add) > 1e-9) }), " Wasser")],
    `Das Verhältnis Saft zu Wasser soll wie in ${weak.name} sein. Der Saft in ${strong.name} bleibt gleich.`,
    `${strong.name} hat ${strong.juice} Becher Saft. Wie viel Wasser gehört dazu, wenn es wie bei ${weak.name} (${weak.juice} : ${weak.water}) sein soll?`,
    `${weak.juice} : ${weak.water} = ${strong.juice} : x, also x = ${fmt(r2((strong.juice * weak.water) / weak.juice))}.; Davon sind ${strong.water} Becher schon da, also ${fmt(r2(add))} Becher dazu.`,
  );
  return { intro, steps: [stepGuess, stepSame, stepDecide, stepWater] };
}

// ===========================================================================
// knobel-gl-aufholjagd: Die rastlose Fliege

function aufholjagd(level: Lvl, rng: () => number): Draft {
  const [n1, n2] = sample(rng, NAMES_K8, 2);
  if (level === 1) {
    const { v1, v2, t, D, f } = retry(() => {
      const v1 = pick(rng, [10, 12, 14, 15, 16, 18, 20]);
      const v2 = pick(rng, [8, 10, 12, 14, 16, 18]);
      const t = pick(rng, [0.5, 1, 1.5, 2, 2.5]);
      const D = (v1 + v2) * t;
      const f = pick(rng, [24, 25, 30, 32, 36, 40]);
      return Number.isInteger(D) && Number.isInteger(f * t) && f > Math.max(v1, v2) + 2 && v1 !== v2 && f * t !== D ? { v1, v2, t, D, f } : null;
    });
    const intro = [text(`${n1} und ${n2} stehen ${D} km voneinander entfernt und fahren mit dem Rad aufeinander zu. ${n1} fährt ${v1} km pro Stunde, ${n2} fährt ${v2} km pro Stunde. Eine Fliege startet bei ${n1}, fliegt mit ${f} km pro Stunde zu ${n2}, dreht sofort um, fliegt zurück zu ${n1} und so weiter, bis sich die beiden treffen.`)];
    return {
      intro,
      steps: [
        guess("Vermute zuerst: Wie weit fliegt die Fliege insgesamt?", [`weniger als ${D} km`, `genau ${D} km`, `mehr als ${D} km`], [], f * t < D ? 0 : 2),
        st(
          "Wie weit fliegt die Fliege, bis sich die beiden treffen?",
          [text(sgap(f * t, { width: 4, signed: false, decimal: true, unit: "km", mistakes: [mk(D, "Das ist der Abstand am Anfang. Die Fliege fliegt hin und her, mit ihrem eigenen Tempo."), mk(r2((f * D) / v1), `So lange wäre die Fliege unterwegs, wenn nur ${n1} fahren würde. Beide kommen sich näher.`)].filter((m) => Math.abs(m.value - f * t) > 1e-9) }))],
          "Du musst nicht jede einzelne Hin- und Rückstrecke addieren. Was bleibt bei der Fliege die ganze Zeit gleich?",
          "Die Fliege fliegt ohne Pause. Wie lange dauert es, bis sich die beiden treffen? Um wie viel Kilometer schrumpft ihr Abstand in einer Stunde?",
          `Der Abstand schrumpft je Stunde um ${v1 + v2} km. Nach ${fmt(t)} h treffen sie sich.; So lange fliegt auch die Fliege.; ${f} · ${fmt(t)} = ${fmt(f * t)} km.`,
        ),
        st(
          "Nun fahren beide doppelt so schnell, und auch die Fliege fliegt doppelt so schnell. Wie weit fliegt sie jetzt?",
          [text(sgap(f * t, { width: 4, signed: false, decimal: true, unit: "km", mistakes: [mk(2 * f * t, "Die Fliege ist schneller, aber wie lange dauert es jetzt, bis sich die beiden treffen?")] }))],
          "Wann treffen sie sich jetzt? Was passiert dabei mit der Flugzeit?",
          "Halbiert sich die Zeit und verdoppelt sich das Tempo, was geschieht mit dem Weg?",
          `Die Fahrzeit halbiert sich auf ${fmt(t / 2)} h, das Tempo der Fliege ist ${2 * f} km pro Stunde.; ${2 * f} · ${fmt(t / 2)} = ${fmt(f * t)} km, also gleich weit.`,
        ),
      ],
    };
  }
  const { v1, v2, h, t, d, f } = retry(() => {
    const v1 = pick(rng, [8, 10, 12, 15, 16, 20]);
    const v2 = v1 + pick(rng, [2, 3, 4, 5, 6, 8]);
    const h = level === 2 ? pick(rng, [0.5, 1, 1.5, 2]) : pick(rng, [0.25, 0.5, 0.75, 1, 1.25, 1.5]);
    const t = (v1 * h) / (v2 - v1);
    const d = v2 * t;
    const f = pick(rng, [18, 20, 24, 25, 28, 30, 32, 40]);
    const ok = Number.isInteger(t * 2) && t >= 0.5 && t <= 5 && Number.isInteger(d / 5) && d <= 120 && f > v2 && Number.isInteger(f * t);
    return ok && (level !== 2 || Number.isInteger(h * 2)) ? { v1, v2, h, t, d, f } : null;
  });
  if (level === 2) {
    const intro = [text(`${n1} startet mit dem Rad und fährt ${v1} km pro Stunde. ${fmt(h)} Stunden später startet ${n2} am selben Ort mit ${v2} km pro Stunde hinterher. Der Hund von ${n2} läuft mit ${f} km pro Stunde los, sobald ${n2} startet: immer zwischen ${n2} und ${n1} hin und her, bis ${n2} ${n1} einholt.`)];
    const yMax = Math.ceil((d + 10) / 10) * 10;
    const xMax = Math.ceil(h + t + 0.5);
    return {
      intro,
      steps: [
        st(
          `Wie weit läuft der Hund, bis ${n2} ${n1} einholt?`,
          [text(sgap(f * t, { width: 4, signed: false, unit: "km", mistakes: [mk(d, `Das ist der Weg von ${n2}. Der Hund ist schneller.`), mk(f * (t + h), `Der Hund läuft erst los, als ${n2} startet.`)] }))],
          "Die vielen Hin- und Rückstrecken musst du nicht einzeln rechnen. Was weißt du über die Zeit?",
          `Der Hund läuft so lange, wie ${n2} unterwegs ist. Wie lange ist das?`,
          `Beim Einholen sind beide gleich weit.; ${v1} · (t + ${fmt(h)}) = ${v2} · t, also t = ${fmt(t)} h.; So lange läuft auch der Hund.; ${f} · ${fmt(t)} = ${fmt(f * t)} km.`,
        ),
        st(
          `Prüfe es im Diagramm. Die Linie zeigt, wie weit ${n1} gekommen ist. Zeichne in Gedanken die Linie von ${n2} dazu und setze den Punkt, an dem ${n2} ${n1} einholt.`,
          [{ t: "coord", xMax, yMax, xStep: 0.5, yStep: 5, xLabelEvery: 1, yLabelEvery: 10, xLabel: "Zeit in h", yLabel: "Weg in km",
            lines: [{ points: [[0, 0], xMax * v1 <= yMax ? [xMax, xMax * v1] : [Math.round((yMax / v1) * 1000) / 1000, yMax]], label: n1 }],
            place: [{ gap: "gridpoint", label: "T", answer: [h + t, d], mistakes: [{ at: [t, d] as Pt, message: `Die Zeit zählt ab dem Start von ${n1}. ${n2} ist erst später losgefahren.` }] }] }],
          `${n2} startet erst bei ${fmt(h)} h auf der Zeitachse. Wie steil steigt die Linie dann?`,
          `Die Linie von ${n2} beginnt bei (${fmt(h)} | 0) und gewinnt ${v2} km je Stunde. Wo erreicht sie die Linie von ${n1}?`,
          `${n2} ist nach ${fmt(h)} h gestartet und holt ${n1} nach ${fmt(t)} h Fahrzeit ein: ${v1} · (t + ${fmt(h)}) = ${v2}t.; t = ${fmt(t)}, also der Punkt (${fmt(h + t)} | ${d}).`,
        ),
        st(
          "Warum genügt die Laufzeit, obwohl der Hund dauernd umdreht?",
          [choose(rng, "Er läuft immer gleich schnell, also zählt nur, wie lange er läuft.", [
            "Hin- und Rückwege heben sich auf, übrig bleibt der Weg nach vorn.",
            "Die Wege werden immer kürzer und sind zusammen so lang wie die Fahrt.",
            `Er läuft so weit wie ${n2}, nur eben in kürzerer Zeit und zickzack.`,
          ], [
            "Beim Wegmessen zählt jeder gelaufene Meter, auch rückwärts. Was bleibt beim Hund gleich?",
            "Wie weit sie zusammen sind, hängt von Tempo und Zeit ab. Vergleiche das Tempo mit dem von " + n2 + ".",
            "Der Hund läuft die ganze Zeit mit höherem Tempo als " + n2 + ". Was folgt daraus für seinen Weg?",
          ])],
          "Was ist am Hund immer gleich, egal wie oft er umdreht?",
          "Denk an einen Kilometerzähler am Hund. Wovon hängt sein Stand ab?",
          "Der Weg ist Tempo mal Zeit.; Die Richtung spielt dafür keine Rolle.",
        ),
      ],
    };
  }
  // Stufe 3: aus dem Weg des Hundes auf den Vorsprung schließen
  const S = f * t;
  const min = Math.round(h * 60);
  return {
    intro: [text(`${n1} fährt mit ${v1} km pro Stunde los. Einige Zeit später fährt ${n2} mit ${v2} km pro Stunde hinterher. Der Hund von ${n2} läuft ab dem Start von ${n2} mit ${f} km pro Stunde zwischen den beiden hin und her, bis ${n2} ${n1} einholt. Am Ende zeigt sein Halsband: ${fmt(S)} km gelaufen.`)],
    steps: [
      guess("Vermute zuerst: Kann man allein daraus den Vorsprung von " + n1 + " berechnen?", ["Ja, das reicht", "Nein, dafür fehlt eine Angabe"], [], 0),
      st(
        `Wie lange war ${n2} unterwegs, bis ${n2} ${n1} eingeholt hat?`,
        [text("t = ", sgap(t, { width: 4, signed: false, decimal: true, unit: "h", mistakes: [mk(r2(S / v2), "Das Tempo auf dem Halsband ist das Tempo des Hundes.")].filter((m) => Math.abs(m.value - t) > 1e-9) }))],
        "Der Hund läuft die ganze Zeit. Welche Größen kennst du von ihm?",
        `Der Hund läuft mit ${f} km pro Stunde und kommt auf ${fmt(S)} km. Wie lange dauert das?`,
        `${fmt(S)} : ${f} = ${fmt(t)} h.; Genauso lange ist ${n2} unterwegs.`,
      ),
      st(
        `Wie viele Minuten Vorsprung hatte ${n1}?`,
        [text("Vorsprung: ", sgap(min, { width: 4, signed: false, unit: "min", mistakes: [mk(Math.round(t * 60), `Das ist die Fahrzeit von ${n2}. Gefragt ist, wie viel früher ${n1} gestartet ist.`)].filter((m) => m.value !== min) }))],
        `Nach ${fmt(t)} Stunden haben beide denselben Weg. Wie lange war ${n1} dafür unterwegs?`,
        `${n2} fährt ${v2} km pro Stunde. Rechne zuerst den Weg aus, dann die Zeit von ${n1} für diesen Weg.`,
        `Weg: ${v2} · ${fmt(t)} = ${fmt(d)} km. ${n1} braucht dafür ${fmt(d)} : ${v1} = ${fmt(t + h)} h.; Vorsprung: ${fmt(t + h)} − ${fmt(t)} = ${fmt(h)} h = ${min} min.`,
      ),
    ],
  };
}

export const k8Knobel1Blocks: BlockDef[] = [
  block("knobel-gl-bruchsumme", ALL, bruchsumme),
  block("knobel-gl-parameter", ALL, parameter),
  block("knobel-gl-saft", ALL, saft),
  block("knobel-gl-aufholjagd", ALL, aufholjagd),
];

