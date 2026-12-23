// Klasse 8 · Kapitel 6 · Mehrstufige Zufallsexperimente: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Erst vermuten (Auswahl ohne Wertung, free), dann zählen und rechnen. Brüche prüft die App nach dem Wert.

import type { BlockDef, Content, SketchContent, SketchItem, Step } from "../types";
import {
  ALL, block, choose, type Draft, fmt, mk, pick, randInt, sample, sgap, st, table, text, ugap,
} from "./util-knobel-k8";
import { fgap, type Fr, fr, wf, wfs } from "./util-k8-k6";

type Lvl = 1 | 2 | 3;
const ft = (a: Fr) => (a[1] === 1 ? `${a[0]}` : `${a[0]}/${a[1]}`);
const guess = (question: string, options: string[], right: number, before: Content[] = []): Step => st(
  question,
  [...before, { t: "choice", options, answer: [right], free: true }],
  "Hier gibt es kein Falsch. Schätze aus dem Bauch.",
  "Wähle das, was dir am wahrscheinlichsten vorkommt.",
  "Ob deine Vermutung stimmt, zeigt sich gleich.",
);

// ===========================================================================
// knobel-zuf-wege: Der abgenutzte Türcode

/** Tastenfeld, die glänzenden Tasten sind gefärbt */
function keypad(shiny: number[]): SketchContent {
  const items: SketchItem[] = [];
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach((key, i) => {
    const col = key === 0 ? 1 : i % 3, row = key === 0 ? 3 : Math.floor(i / 3);
    const x = 3 + col * 1.4, y = (3 - row) * 1.4 + 0.1;
    items.push({ k: "rect", at: [x, y], w: 1.2, h: 1.2, label: String(key), ...(shiny.includes(key) ? { fill: "coral" as const, color: "coral" as const } : {}) });
  });
  return { t: "sketch", width: 10, height: 5.7, items, alt: `Tastenfeld, glänzende Tasten: ${[...shiny].sort((a, b) => a - b).join(", ")}` };
}
const keyList = (k: number[]) => { const s = [...k].sort((a, b) => a - b); return `${s.slice(0, -1).join(", ")} und ${s[s.length - 1]}`; };

/** Codes der Länge len, in denen jede von k Tasten mindestens einmal vorkommt */
const codes = (len: number, k: number): number => {
  const choose2 = (n: number, r: number) => { let v = 1; for (let i = 0; i < r; i++) v = v * (n - i) / (i + 1); return Math.round(v); };
  let s = 0;
  for (let j = 0; j <= k; j++) s += (j % 2 ? -1 : 1) * choose2(k, j) * (k - j) ** len;
  return s;
};

function wege(level: Lvl, rng: () => number): Draft {
  const len = level + 2;
  const digits = sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], level === 3 ? 5 : len);
  const count = (k: number, hint: string, retry: string, expl: string, wrong: { value: number; message: string }[]): Step => {
    const keys = digits.slice(0, k);
    return st(
      `${k} Tasten glänzen: ${keyList(keys)}. Der Code hat ${len} Ziffern, jede glänzende Taste kommt darin vor. Wie viele Codes sind möglich?`,
      [keypad(keys), text(ugap(codes(len, k), { width: 4, mistakes: wrong.filter((w) => w.value !== codes(len, k)) }), " Codes")],
      hint, retry, expl,
    );
  };
  const perm = (k: number) => Array.from({ length: k }, (_, i) => k - i).join(" · ");
  const distinctStep = count(len <= 4 ? len : 5, "Wähle erst die erste Ziffer, dann die zweite. Wie viele bleiben jedes Mal übrig?", "Stell dir einen Baum vor: Nach jeder Wahl gibt es einen Ast weniger.",
    `Jede Taste genau einmal:\n${perm(len <= 4 ? len : 5)} = ${codes(len, len <= 4 ? len : 5)}.`,
    [{ value: len ** len, message: "Dabei zählst du auch Codes, in denen eine Taste fehlt." }, { value: len * len, message: "Die Wahlen werden nicht so verrechnet. Überlege, wie viele Äste nach jeder Ziffer bleiben." }]);
  const intro = [text(`Ein Türschloss mit Tastenfeld. Die oft benutzten Tasten glänzen. Ein Dieb weiß: Der Code hat ${len} Ziffern und benutzt genau die glänzenden Tasten.`)];
  if (level === 1) {
    const step0 = guess("Vermute: Welches Schloss hat mehr mögliche Codes?", ["das mit 3 glänzenden Tasten", "das mit 2 glänzenden Tasten", "beide gleich viele"], 2,
      [text(`Schloss 1: Es glänzen ${keyList(digits)}. Schloss 2: Es glänzen nur ${keyList(digits.slice(0, 2))}. Beide Codes haben 3 Ziffern.`)]);
    const two = count(2, "Schreibe alle Codes auf, die nur diese beiden Ziffern benutzen. Welche musst du streichen?", "Eine Ziffer kommt doppelt vor. Welche, und an welcher Stelle steht die andere?",
      `Eine Ziffer kommt zweimal vor. Die einzelne Ziffer hat 3 mögliche Plätze, und es gibt 2 Möglichkeiten, welche einzeln ist.;\n3 · 2 = 6.`,
      [{ value: 8, message: "Auch Codes mit nur einer Ziffer sind dabei. Dann würde eine Taste nicht glänzen." }, { value: 2, message: "Die Reihenfolge zählt: Die einzelne Ziffer kann an verschiedenen Stellen stehen." }, { value: 3, message: "Welche Ziffer doppelt vorkommt, kannst du auch noch wählen." }]);
    const why = st(
      "Warum hat das Schloss mit nur 2 Tasten genauso viele Codes?",
      [choose(rng, "Eine Ziffer kommt doppelt vor, und man darf wählen, welche und wo die andere steht.", [
        "Die Zahl der Codes hängt nur davon ab, wie viele Ziffern der Code hat, nie von den Tasten.",
        "Bei 2 Tasten darf jede Stelle frei gewählt werden, auch wenn eine Taste dabei gar nicht vorkommt.",
        "Zwei Tasten lassen sich immer genauso oft anordnen wie drei, auch bei längeren Codes.",
      ], [
        "Bei 4-stelligen Codes wäre das anders. Schau, wie die Codes mit 2 Tasten aussehen.",
        "Dann würden manche Tasten nicht glänzen. Jede glänzende Taste kommt vor.",
        "Bei 4 Ziffern gibt es andere Zahlen. Schau, was die doppelte Ziffer erlaubt.",
      ])],
      "Schreibe die Codes mit zwei Ziffern auf und ordne sie.",
      "Schau, welche Ziffer jeweils allein steht und an welchem Platz.",
      "3 Plätze für die einzelne Ziffer, 2 Möglichkeiten, welche Ziffer das ist.",
    );
    return { intro, steps: [step0, distinctStep, two, why] };
  }
  if (level === 2) {
    const step0 = guess("Vermute: Ist ein Schloss mit 4 glänzenden Tasten sicherer als eines mit 3 glänzenden?", ["Ja, 4 Tasten ergeben mehr Codes.", "Nein, 3 Tasten ergeben mehr Codes.", "Beide ergeben gleich viele."], 1,
      [text(`Beide Codes haben 4 Ziffern. Beim einen glänzen ${keyList(digits)}, beim anderen nur ${keyList(digits.slice(0, 3))}.`)]);
    const three = count(3, "Eine Ziffer kommt doppelt vor. Wähle zuerst, welche, und dann die Plätze.", "Wie viele Möglichkeiten gibt es, 2 von 4 Plätzen für die doppelte Ziffer zu wählen?",
      `Welche Ziffer doppelt ist: 3 Möglichkeiten.;\nIhre 2 Plätze von 4: 6 Möglichkeiten.;\nDie beiden anderen Ziffern auf die Restplätze: 2 Möglichkeiten.;\n3 · 6 · 2 = 36.`,
      [{ value: 81, message: "Dabei zählst du auch Codes, in denen eine Taste fehlt." }, { value: 12, message: "Die doppelte Ziffer kann an mehr Plätzen stehen. Zähle die Platzpaare." }, { value: 18, message: "Die beiden einzelnen Ziffern kann man noch vertauschen." }, { value: 72, message: "Die beiden gleichen Ziffern kann man nicht unterscheiden. Zähle jeden Code nur einmal." }]);
    const two = count(2, "Zähle alle Codes aus zwei Ziffern und streiche die, in denen eine Taste fehlt.", "Jede der 4 Stellen hat 2 Möglichkeiten. Welche Codes benutzen nur eine Ziffer?",
      `2 · 2 · 2 · 2 = 16 Codes aus zwei Ziffern.;\n2 davon benutzen nur eine Ziffer.;\n16 − 2 = 14.`,
      [{ value: 16, message: "Auch Codes mit nur einer Ziffer sind dabei. Die glänzende zweite Taste fehlt dann." }, { value: 6, message: "Eine Ziffer kann auch dreimal vorkommen." }]);
    const why = st(
      "Die Überraschung: 3 Tasten geben mehr Codes als 4. Warum?",
      [choose(rng, "Die doppelte Ziffer schafft neue Wahl: welche sie ist und auf welchen Plätzen sie steht.", [
        "Je weniger Tasten glänzen, desto mehr Codes gibt es immer, bei jeder Länge des Codes.",
        "Bei 3 Tasten darf der Dieb jede Ziffer so oft wählen, wie er möchte, auch nur eine einzige.",
        "Mit 4 Tasten kann man nicht alle Reihenfolgen eintippen, weil jede Taste nur einmal vorkommt.",
      ], [
        "Mit 2 Tasten sind es nur 14. Also nicht immer.",
        "Jede glänzende Taste kommt vor, sonst würde sie nicht glänzen.",
        "Alle Reihenfolgen sind möglich. Vergleiche, was bei 3 Tasten zusätzlich gewählt wird.",
      ])],
      "Was muss man bei 3 Tasten entscheiden, was bei 4 Tasten nicht vorkommt?",
      "Vergleiche die Rechnung für 3 und für 4 Tasten.",
      "Bei 4 Tasten ordnet man nur: 24 Codes. Bei 3 Tasten wählt man zusätzlich die doppelte Ziffer: 36 Codes.",
    );
    return { intro, steps: [step0, distinctStep, three, two, why] };
  }
  const step0 = guess("Vermute: Bei wie vielen glänzenden Tasten gibt es die meisten Codes mit 5 Ziffern?", ["bei 2 Tasten", "bei 3 Tasten", "bei 4 Tasten", "bei 5 Tasten"], 2);
  const two = count(2, "Zähle alle Codes aus zwei Ziffern und streiche die, in denen eine Taste fehlt.", "Jede der 5 Stellen hat 2 Möglichkeiten.",
    "2 · 2 · 2 · 2 · 2 = 32 Codes aus zwei Ziffern, 2 benutzen nur eine.;\n32 − 2 = 30.", [{ value: 32, message: "Auch Codes mit nur einer Ziffer sind dabei." }]);
  const four = count(4, "Eine Ziffer kommt doppelt vor. Wähle, welche, und ihre beiden Plätze.", "Wie viele Platzpaare gibt es bei 5 Plätzen? Wie ordnet man die drei anderen Ziffern?",
    "Doppelte Ziffer: 4 Möglichkeiten.;\nIhre 2 Plätze von 5: 10 Möglichkeiten.;\nDrei andere Ziffern anordnen:\n3 · 2 · 1 = 6;\n4 · 10 · 6 = 240.",
    [{ value: 1024, message: "Dabei zählst du auch Codes, in denen eine Taste fehlt." }, { value: 40, message: "Die drei anderen Ziffern kann man noch anordnen." }, { value: 480, message: "Die beiden gleichen Ziffern kann man nicht unterscheiden. Zähle jeden Code nur einmal." }]);
  const three = count(3, "Zwei Fälle: eine Ziffer dreimal, oder zwei Ziffern je zweimal. Zähle jeden Fall.", "Alle 3 · 3 · 3 · 3 · 3 Codes, davon abziehen, was eine Taste auslässt. Vorsicht beim doppelten Abziehen.",
    "Alle Codes aus 3 Ziffern: 243.;\nJe Paar von Tasten 32 Codes, 3 Paare: 96.;\nDie 3 Codes aus nur einer Ziffer wurden zweimal abgezogen.;\n243 − 96 + 3 = 150.",
    [{ value: 243, message: "Dabei zählst du auch Codes, in denen eine Taste fehlt." }, { value: 147, message: "Die Codes aus nur einer Ziffer hast du zu oft abgezogen." }, { value: 60, message: "Es gibt auch Codes, in denen zwei Ziffern je zweimal vorkommen." }]);
  return { intro, steps: [step0, distinctStep, two, four, three] };
}

// ===========================================================================
// knobel-zuf-mindestens: Zwei Wetten, die beide „eigentlich 100 %“ versprechen (Stufe 3: de Méré)

const NAMES = ["Lena", "Ben", "Mia", "Tim", "Hanna", "Ole", "Emma", "Finn", "Aylin", "Jonas", "Nele", "Paul", "Ida", "Luca", "Greta", "Milan"];

/** „= 25 %“ bzw. „≈ 29,6 %“ */
const percent = (v: number) => `${Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9 ? "=" : "≈"} ${fmt(Math.round(v * 1000) / 10)} %`;
/** Wette mit b Versuchen und der Trefferchance 1/b: ein Münzwurf-Paar (b = 2) oder ein Glücksrad */
function bet(b: number, face: string) {
  const none = (b - 1) ** b, all = b ** b;
  return {
    b, none, all, p: fr(all - none, all),
    hit: b === 2 ? face : "das Gewinnfeld",
    what: b === 2 ? `wirft eine Münze 2-mal. Gewonnen ist mit mindestens einmal ${face}.` : `dreht ein Glücksrad mit ${b} gleich großen Feldern ${b}-mal. Gewonnen ist, wenn das eine Gewinnfeld mindestens einmal kommt.`,
  };
}

function mindestens(level: Lvl, rng: () => number): Draft {
  if (level === 3) return demere(rng);
  const names = sample(rng, NAMES, 2);
  const face = pick(rng, ["Kopf", "Zahl"]);
  const sizes = level === 1 ? [2, pick(rng, [3, 4])] : [3, 4];
  const swap = rng() < 0.5;
  const bets = (swap ? [...sizes].reverse() : sizes).map((b) => bet(b, face));
  const good = bets[0].b < bets[1].b ? 0 : 1;
  const bad = 1 - good;
  const G = bets[good], L = bets[bad];
  const intro = [
    text(`${names[0]} ${bets[0].what}`),
    text(`${names[1]} ${bets[1].what}`),
    text(`Beide jubeln: „${bets[0].b} · 1/${bets[0].b} = 1 und ${bets[1].b} · 1/${bets[1].b} = 1. Ich gewinne zu 100 %!“`),
  ];
  const step0 = guess("Vermute: Wer hat die bessere Wette?", [names[0], names[1], "Beide sind gleich gut."], good);
  const chance = (i: number) => {
    const k = bets[i], b = k.b;
    return st(
      `Rechne nach: Wie groß ist die Chance wirklich, dass ${names[i]} gewinnt? Gib einen Bruch an.`,
      [text("P(gewonnen) = ", fgap(k.p, wfs(
        wf(fr(1, 1), "Die Wette kann auch verloren gehen. Also sind es keine 100 %."),
        wf(fr(k.none, k.all), "Das ist die Chance, dass es nie klappt."),
      )))],
      "Wann verliert man die Wette? Dieser Fall ist leichter zu berechnen als der Gewinnfall.",
      "Wie wahrscheinlich ist es, dass es in keinem Versuch klappt? Was bleibt dann für den Rest?",
      `Nie ${k.hit}:\n${Array(b).fill(`${b - 1}/${b}`).join(" · ")} = ${k.none}/${k.all};\nMindestens einmal:\n1 − ${k.none}/${k.all} = ${ft(k.p)}`,
    );
  };
  const why = st(
    "Keine Wette hat 100 %. Was sagt die Rechnung „Anzahl der Versuche mal Trefferchance = 1“ wirklich?",
    [choose(rng, "Im Schnitt gibt es einen Treffer je Spiel. Manche Spiele haben mehrere, dafür haben andere keinen.", [
      "In jedem Spiel gibt es genau einen Treffer, man weiß nur vorher nicht, bei welchem Versuch er kommt.",
      "Die Chance, mindestens einmal zu treffen, ist bei beiden Spielen genau gleich groß, nämlich die Hälfte.",
      "Nach einem Fehlversuch steigt die Trefferchance, bis am Ende ganz sicher ein Treffer dabei ist.",
    ], [
      "Dann wäre die Chance doch 100 %. Du hast gerade etwas anderes ausgerechnet.",
      "Vergleiche mit deinen beiden Brüchen.",
      "Münze und Glücksrad merken sich nichts. Jeder Versuch hat dieselbe Chance.",
    ])],
    "Stell dir sehr viele Spiele vor und zähle alle Treffer zusammen.",
    "Manche Spiele haben zwei Treffer. Was folgt für die anderen, wenn der Schnitt 1 bleibt?",
    "Im Schnitt ist es ein Treffer je Spiel.;\nSpiele mit 2 oder mehr Treffern müssen durch Spiele ohne Treffer ausgeglichen werden. Deshalb sind es keine 100 %.",
  );
  let need = 1;
  while (((L.b - 1) / L.b) ** need >= G.none / G.all) need++;
  const catchUp = st(
    `${names[bad]} will aufholen und öfter drehen. Wie oft muss ${names[bad]} mindestens drehen, damit die Chance größer ist als bei ${names[good]}?`,
    [text(sgap(need, { width: 3, signed: false, mistakes: [
      mk(need - 1, `Damit reicht es noch nicht. Vergleiche die Chance zu verlieren mit der von ${names[good]}.`),
      mk(need + 1, "Es geht schon mit weniger Drehungen."),
    ] }), " Drehungen")],
    "Vergleiche die Chancen zu verlieren. Welche soll kleiner sein?",
    `${names[good]} verliert mit ${G.none}/${G.all}. Nimm die Drehungen von ${names[bad]} eine nach der anderen dazu.`,
    `${names[good]} verliert mit:\n${G.none}/${G.all} ${percent(G.none / G.all)};\n${names[bad]} verliert bei ${need - 1} Drehungen mit:\n${(L.b - 1) ** (need - 1)}/${L.b ** (need - 1)} ${percent(((L.b - 1) / L.b) ** (need - 1))};\nBei ${need} Drehungen:\n${(L.b - 1) ** need}/${L.b ** need} ${percent(((L.b - 1) / L.b) ** need)};\nAlso ${need} Drehungen.`,
  );
  return { intro, steps: [step0, chance(0), chance(1), why, catchUp] };
}

function demere(rng: () => number): Draft {
  const nm = pick(rng, NAMES);
  const eye = pick(rng, [{ face: "Sechs", pair: "Doppelsechs" }, { face: "Eins", pair: "Doppeleins" }, { face: "Fünf", pair: "Doppelfünf" }]);
  const intro = [
    text(`${nm} kennt zwei alte Glücksspiele.`),
    text(`Wette A: Ein Würfel wird 4-mal geworfen. Gewonnen ist mit mindestens einer ${eye.face}.`),
    text(`Wette B: Zwei Würfel werden 24-mal zusammen geworfen. Gewonnen ist mit mindestens einer ${eye.pair}.`),
    text(`${nm} meint: „4 · 1/6 und 24 · 1/36 sind gleich. Also sind die Wetten gleich gut.“`),
  ];
  const step0 = guess("Vermute: Stimmt das?", ["Ja, beide Wetten sind gleich gut.", "Nein, Wette A ist besser.", "Nein, Wette B ist besser."], 1);
  const stepA = st(
    "Wette A: Wie groß ist die Chance zu gewinnen? Gib einen Bruch an.",
    [text("P(gewonnen) = ", fgap(fr(671, 1296), wfs(wf(fr(2, 3), "Hier wurde addiert. Spiele mit mehreren Treffern zählst du so mehrfach."), wf(fr(625, 1296), "Das ist die Chance zu verlieren."))))],
    "Berechne zuerst die Chance zu verlieren.",
    `Wie wahrscheinlich ist es, 4-mal hintereinander keine ${eye.face} zu werfen?`,
    "Verlieren:\n5/6 · 5/6 · 5/6 · 5/6 = 625/1296;\nGewinnen:\n1 − 625/1296 = 671/1296",
  );
  const stepB = st(
    `Wette B ist zu groß zum Rechnen. Fang klein an: Wie groß ist die Chance auf mindestens eine ${eye.pair} bei nur 2 Würfen mit beiden Würfeln?`,
    [text("P(gewonnen) = ", fgap(fr(71, 1296), wfs(wf(fr(2, 36), "Hier wurde addiert. Der Fall mit zwei Treffern zählt so doppelt."), wf(fr(1225, 1296), "Das ist die Chance zu verlieren."))))],
    `Wie groß ist die Chance, mit beiden Würfeln einmal keine ${eye.pair} zu werfen?`,
    "Verlieren heißt: beim ersten Wurf nicht und beim zweiten Wurf nicht. Danach fehlt nur noch ein Schritt.",
    `Ein Wurf ohne ${eye.pair}:\n35/36;\nZweimal ohne:\n35/36 · 35/36 = 1225/1296;\nMindestens eine:\n1 − 1225/1296 = 71/1296`,
  );
  const decide = st(
    "So geht es auch mit 24 und 25 Würfen. Ein Rechner liefert die Werte in der Tabelle. Welche Wetten gewinnt man öfter, als man sie verliert?",
    [
      table(["Wette", "Chance zu gewinnen"], [["A", "671/1296"], ["B mit 24 Würfen", "49,1 %"], ["B mit 25 Würfen", "50,6 %"]]),
      choose(rng, "Wette A und Wette B mit 25 Würfen, aber nicht Wette B mit 24 Würfen.", [
        "Alle drei, denn jede Chance liegt ganz nah bei der Hälfte.",
        "Nur Wette A, denn bei B liegt die Chance auch mit 25 Würfen unter der Hälfte.",
        "Wette B mit 24 und mit 25 Würfen, weil man dort viel öfter werfen darf.",
      ], [
        "Nah an der Hälfte reicht nicht. Liegt jeder Wert darüber?",
        "Vergleiche 50,6 % mit der Hälfte.",
        "Viele Würfe helfen nur, wenn die Chance über die Hälfte kommt. Vergleiche die Werte mit 50 %.",
      ]),
    ],
    "Öfter gewinnen als verlieren heißt: Die Chance ist größer als die Hälfte.",
    "Welcher Bruch ist die Hälfte von 1296? Vergleiche dann alle drei Werte mit 50 %.",
    "A:\n671/1296 ≈ 51,8 %;\nB mit 24 Würfen liegt mit 49,1 % knapp unter der Hälfte.;\nEin einziger Wurf mehr hebt B auf 50,6 %.",
  );
  const why = st(
    "4 · 1/6 = 24 · 1/36: Im Schnitt gibt es in A und in B gleich viele Treffer. Warum gewinnt man B mit 24 Würfen trotzdem seltener?",
    [choose(rng, "Bei B kommen öfter mehrere Treffer in dasselbe Spiel, deshalb gehen mehr Spiele leer aus.", [
      "Bei B sind die Würfel zu zweit und beeinflussen sich, deshalb kommt der Pasch seltener als gedacht.",
      "Bei B wird öfter geworfen, und mit jedem Wurf wird die Chance auf einen Treffer kleiner.",
      "Die Rechnung mit dem Schnitt ist falsch, in Wahrheit gibt es bei B weniger Treffer als bei A.",
    ], [
      "Die beiden Würfel wissen nichts voneinander.",
      "Jeder Wurf hat dieselbe Chance von 1/36.",
      "Im Schnitt stimmt sie. Es kommt darauf an, wie sich die Treffer auf die Spiele verteilen.",
    ])],
    "Ein Spiel mit zwei Treffern zählt nur einmal als gewonnen.",
    "Gleich viele Treffer werden auf viele Spiele verteilt. Wann bekommen besonders viele Spiele etwas ab?",
    "Gewonnen zählt je Spiel nur einmal.;\nBei B landen etwas öfter mehrere Treffer im selben Spiel.;\nDann bleiben mehr Spiele ohne Treffer.",
  );
  return { intro, steps: [step0, stepA, stepB, decide, why] };
}

// ===========================================================================
// knobel-zuf-fair: Ist das fair?

function urn(r: number, w: number): SketchContent {
  const n = r + w, cols = Math.min(n, 5), rows = Math.ceil(n / cols);
  const items: SketchItem[] = [{ k: "poly", open: true, points: [[0.3, rows * 1.3 + 0.7], [0.3, 0.2], [cols * 1.3 + 0.7, 0.2], [cols * 1.3 + 0.7, rows * 1.3 + 0.7]] }];
  for (let i = 0; i < n; i++) {
    const at: [number, number] = [1.15 + (i % cols) * 1.3, 1 + Math.floor(i / cols) * 1.3];
    items.push({ k: "circle", center: at, r: 0.55, ...(i < r ? { fill: "coral" as const, color: "coral" as const } : {}) });
    items.push({ k: "text", at, text: i < r ? "r" : "w", bold: true });
  }
  return { t: "sketch", width: cols * 1.3 + 1, height: rows * 1.3 + 1, items, alt: `Urne mit ${r} roten und ${w} weißen Kugeln` };
}
const balls = (n: number, color: "rote" | "weiße") => (n === 1 ? `1 ${color}` : `${n} ${color}`);

function fair(level: Lvl, rng: () => number): Draft {
  // Die Start-Urne ist in Stufe 2 und 3 nie selbst eine der gesuchten fairen Urnen (oder ihr Spiegelbild).
  const [r, w] = pick(rng, (level === 1 ? [[3, 1], [2, 2], [4, 1], [3, 2], [1, 3], [3, 3]] : level === 2 ? [[2, 4], [4, 2], [5, 2], [4, 4], [2, 5], [5, 3]] : [[7, 5], [5, 3], [6, 2], [7, 3], [9, 6], [8, 4]]) as [number, number][]);
  const [anna, ben] = pick(rng, [["Anna", "Ben"], ["Lea", "Tim"], ["Mia", "Jonas"], ["Hanna", "Ole"], ["Emma", "Finn"]]);
  const n = r + w;
  const without: Fr = fr(r * (r - 1) + w * (w - 1), n * (n - 1));
  const withR: Fr = fr(r * r + w * w, n * n);
  const intro = [
    text(`In der Urne liegen ${balls(r, "rote")} und ${balls(w, "weiße")} Kugeln. Zwei Kugeln werden gezogen, die erste nicht zurückgelegt. Gleiche Farbe: ${anna} gewinnt. Verschiedene Farben: ${ben} gewinnt.`),
    urn(r, w),
  ];
  const d = without[0] * 2 - without[1];
  const step0 = guess("Bauchentscheidung: Wer möchtest du sein?", [anna, ben, "egal, beide haben dieselbe Chance"], d > 0 ? 0 : d < 0 ? 1 : 2);
  const step1 = st(
    `Prüfe dein Gefühl: Wie groß ist die Chance, dass ${anna} gewinnt?`,
    [text("P(gleiche Farbe) = ", fgap(without, wfs(
      wf(withR, "So wäre es mit Zurücklegen. Beim zweiten Zug fehlt aber eine Kugel."),
      wf(fr(r * r + w * w, n * (n - 1)), `Auch die Zahl der passenden Kugeln wird beim zweiten Zug kleiner.`),
    )))],
    "Zwei Wege führen zu gleicher Farbe. Zeichne sie als Baum.",
    "Wie viele Kugeln dieser Farbe liegen nach dem ersten Zug noch in der Urne?",
    `Rot, rot:\n${r}/${n} · ${r - 1}/${n - 1};\nWeiß, weiß:\n${w}/${n} · ${w - 1}/${n - 1}.;\nZusammen ${ft(without)}.`,
  );
  const step2 = st(
    "Und wenn die erste Kugel vor dem zweiten Zug zurückgelegt wird?",
    [text("P(gleiche Farbe) = ", fgap(withR, wfs(wf(without, "So war es ohne Zurücklegen."))))],
    "Was liegt beim zweiten Zug in der Urne?",
    "Beide Züge sehen jetzt gleich aus.",
    `${r}/${n} · ${r}/${n} + ${w}/${n} · ${w}/${n} = ${ft(withR)}.;\nMit Zurücklegen ist gleiche Farbe nie seltener als die Hälfte.`,
  );
  const pair: Record<number, [number, number]> = { 3: [1, 6], 6: [3, 10], 10: [6, 15] };
  const R = level === 1 ? 3 : level === 2 ? 6 : 10;
  const [w1, w2] = pair[R];
  let step3: Step;
  if (level === 1) {
    step3 = st(
      "Ohne Zurücklegen: Mit 3 roten und 1 weißen Kugel ist das Spiel fair. Es geht bei 3 roten noch mit einer anderen Zahl weißer Kugeln. Welche?",
      [text(ugap(6, { width: 2, mistakes: [mk(1, "Das ist die bekannte Lösung. Gesucht ist die andere."), mk(3, "Probiere es: Bei 3 und 3 ist gleiche Farbe seltener als die Hälfte.")] }), " weiße Kugeln")],
      "Probiere größere Zahlen und vergleiche die Paare mit gleicher und mit verschiedener Farbe.",
      "Zähle Paare: Wie viele Paare aus zwei roten gibt es, wie viele gemischte?",
      "Bei 3 roten und 6 weißen:\n3 · 2 + 6 · 5 = 36 von 9 · 8 = 72. Genau die Hälfte.",
    );
  } else {
    const field = (v: number) => sgap(v, { width: 3, signed: false, accept: `x = ${w1} or x = ${w2}`, distinct: "w", acceptMessage: "Mit dieser Zahl ist das Spiel ohne Zurücklegen nicht fair. Rechne die Chance nach." });
    step3 = st(
      `Fülle die Urne fair: Bei ${R} roten Kugeln gibt es genau zwei Zahlen weißer Kugeln, mit denen das Spiel ohne Zurücklegen fair ist. Finde beide.`,
      [text(field(w1), " oder ", field(w2), " weiße Kugeln")],
      "Fair heißt: Es gibt genauso viele gemischte Paare wie gleichfarbige. Probiere Zahlen kleiner und größer als die der roten.",
      "Jede rote Kugel kann mit jeder weißen ein gemischtes Paar bilden. Zähle das und die gleichfarbigen Paare.",
      `Fair sind ${R} rote mit ${w1} weißen und ${R} rote mit ${w2} weißen Kugeln.;\nProbe:\n${R * (R - 1)} + ${w1 * (w1 - 1)} = 2 · ${R} · ${w1}.`,
    );
  }
  const step4 = level === 3
    ? st(
      "Die fairen Urnen: (1 | 3), (3 | 6), (6 | 10), (10 | 15). Wie geht die Reihe weiter? Gib die nächsten beiden an.",
      [text("(15 | ", ugap(21, { width: 3, mistakes: [mk(20, "Schau auf die Abstände: 2, 3, 4, 5, …"), mk(25, "25 ist eine Quadratzahl. Gesucht ist die Zahl der zweiten Farbe.")] }), ") und danach (21 | ", ugap(28, { width: 3 }), ")")],
      "Schau auf die Abstände zwischen 1, 3, 6, 10 und 15.",
      "Die Abstände wachsen jedes Mal um 1.",
      "1, 3, 6, 10, 15, 21, 28 sind die Dreieckszahlen.;\nZwei benachbarte bilden zusammen eine faire Urne.",
    )
    : st(
      `Schau auf die fairen Urnen (1 | 3), (3 | 6), (6 | 10). Wie viele Kugeln liegen jeweils insgesamt darin? Was fällt auf?`,
      [choose(rng, "Die Gesamtzahl ist immer eine Quadratzahl: 4, 9, 16.", [
        "Die Gesamtzahl ist immer eine gerade Zahl und wird jedes Mal verdoppelt.",
        "Die Gesamtzahl wächst immer um dieselbe Zahl, nämlich um 5 Kugeln.",
        "Die Gesamtzahl ist immer das Dreifache der kleineren Farbe in der Urne.",
      ], [
        "Addiere die Paare: Ist 9 gerade?",
        "Addiere die Paare und vergleiche die Abstände.",
        "Prüfe es am Paar (3 | 6) und am Paar (6 | 10).",
      ])],
      "Addiere die beiden Zahlen jedes Paares.",
      "Kennst du die drei Summen aus dem Einmaleins?",
      "1 + 3 = 4, 3 + 6 = 9, 6 + 10 = 16.;\nFair ist eine Urne, wenn (r − w)² = r + w ist. Dann ist die Gesamtzahl eine Quadratzahl.",
    );
  return { intro, steps: [step0, step1, step2, step3, step4] };
}

// ===========================================================================
// knobel-zuf-pascal: Wege zur Eisdiele (Pascal'sches Dreieck)

const binom = (n: number, k: number): number => (k < 0 || k > n ? 0 : k === 0 || k === n ? 1 : binom(n - 1, k - 1) + binom(n - 1, k));

/** Straßennetz mit a Blöcken nach rechts und b nach unten */
function city(a: number, b: number, block?: [number, number]): SketchContent {
  const d = 1.6, top = b * d + 1;
  const items: SketchItem[] = [];
  for (let i = 0; i <= a; i++) items.push({ k: "line", from: [1 + i * d, 1], to: [1 + i * d, top] });
  for (let j = 0; j <= b; j++) items.push({ k: "line", from: [1, 1 + j * d], to: [1 + a * d, 1 + j * d] });
  items.push({ k: "mark", at: [1, top], label: "Start", place: "nw", color: "accent" });
  items.push({ k: "mark", at: [1 + a * d, 1], label: "Eis", place: "se", color: "coral" });
  if (block) {
    const at: [number, number] = [1 + block[0] * d, top - block[1] * d];
    items.push({ k: "circle", center: at, r: 0.42, fill: "coral", color: "coral" }, { k: "text", at, text: "X", bold: true });
  }
  return { t: "sketch", width: a * d + 2.4, height: b * d + 2, items, alt: `Straßennetz: ${a} Blöcke nach rechts, ${b} nach unten${block ? `, gesperrt ${block[0]} nach rechts und ${block[1]} nach unten` : ""}` };
}

function pascal(level: Lvl, rng: () => number): Draft {
  const [a, b] = pick(rng, (level === 1 ? [[3, 2], [2, 3], [4, 2], [2, 4]] : level === 2 ? [[3, 3], [4, 3], [3, 4]] : [[4, 4], [5, 3], [3, 5]]) as [number, number][]);
  const who = pick(rng, ["Lena", "Ben", "Mia", "Tim", "Hanna", "Ole", "Emma", "Finn", "Aylin", "Jonas", "Nele", "Paul"]);
  const total = binom(a + b, a);
  const at = (i: number, j: number) => binom(i + j, i);
  const intro = [text(`${who} geht vom Start zur Eisdiele, ${a} Blöcke nach rechts und ${b} nach unten. Erlaubt sind nur Schritte nach rechts und nach unten.`), city(a, b)];
  const step0 = guess("Schätze: Wie viele verschiedene Wege gibt es?", [`${a + b}`, `${a * b}`, `mehr als ${a * b}`], 2);
  const rows = Array.from({ length: b + 1 }, (_, j) => Array.from({ length: a + 1 }, (_, i) => (i === 0 && j === 0 ? "Start" : i === 0 || j === 0 ? "1" : [ugap(at(i, j), { width: 3, mistakes: [mk(at(i - 1, j) * at(i, j - 1), "Die Wege von links und von oben werden nicht vervielfacht. Sie kommen als verschiedene Wege zusammen.")] })])));
  const step1 = st(
    "Trage an jeder Kreuzung ein, wie viele Wege vom Start dorthin führen. Die Tabelle zeigt das Straßennetz.",
    [table(null, rows)],
    "Von wo kann man eine Kreuzung betreten?",
    "Man kommt nur von links oder von oben. Wie viele Wege bringt jeder Nachbar mit?",
    `Jede Kreuzung: Zahl von links plus Zahl von oben.;\nBei der Eisdiele steht ${total}.;\nDas ist das Pascal'sche Dreieck, um die Ecke gedreht.`,
  );
  const bx = randInt(rng, 1, a - 1), by = randInt(rng, 1, b - 1);
  const through = at(bx, by) * binom(a - bx + (b - by), a - bx);
  const step2 = st(
    `Baustelle! Die Kreuzung X (${bx} nach rechts, ${by} nach unten) ist gesperrt. Wie viele Wege bleiben bis zur Eisdiele?`,
    [city(a, b, [bx, by]), text(ugap(total - through, { width: 4, mistakes: [mk(total, "Einige Wege liefen über X."), mk(total - at(bx, by), "Hinter X gehen die Wege noch weiter auseinander. Jeder Weg bis X kann verschieden enden.")] }), " Wege")],
    "Fülle das Netz in Gedanken neu aus. Was steht an der gesperrten Kreuzung?",
    "Zähle die Wege über X: Wege bis X und Wege von X bis zur Eisdiele. Wie verbindet man die beiden Zahlen?",
    `Bis X gibt es ${at(bx, by)} Wege, von X zur Eisdiele ${binom(a - bx + b - by, a - bx)}.;\nÜber X führen ${at(bx, by)} · ${binom(a - bx + b - by, a - bx)} = ${through}.;\n${total} − ${through} = ${total - through}.`,
  );
  const all = 2 ** (a + b);
  const step3 = st(
    `Jetzt ohne Ziel: An jeder Kreuzung wirft ${who} eine Münze, Kopf heißt nach rechts, Zahl nach unten. Stell dir vor, die Straßen gehen immer weiter und es gibt keine Baustelle. Wie wahrscheinlich steht ${who} nach ${a + b} Blöcken an der Eisdiele?`,
    [text("P = ", fgap(fr(total, all), wfs(wf(fr(total, 2 * (a + b)), "Die Zahl der Münzfolgen verdoppelt sich bei jedem Wurf."), wf(fr(1, all), "Es gibt mehr als eine Münzfolge, die dorthin führt."))))],
    "Jede Münzfolge ist ein Weg. Wie viele Folgen gibt es insgesamt, wie viele enden an der Eisdiele?",
    `Bei jedem der ${a + b} Würfe gibt es 2 Möglichkeiten. Die günstigen Folgen hast du oben gezählt.`,
    `Alle Folgen: ${all}.;\nZur Eisdiele führen die ${total} Wege mit genau ${a}-mal Kopf.;\nP = ${total}/${all}${ft(fr(total, all)) === `${total}/${all}` ? "" : ` = ${ft(fr(total, all))}`}.`,
  );
  return { intro, steps: [step0, step1, step2, step3] };
}

export const k8Knobel6Blocks: BlockDef[] = [
  block("knobel-zuf-wege", ALL, wege),
  block("knobel-zuf-mindestens", ALL, mindestens),
  block("knobel-zuf-fair", ALL, fair),
  block("knobel-zuf-pascal", ALL, pascal),
];
