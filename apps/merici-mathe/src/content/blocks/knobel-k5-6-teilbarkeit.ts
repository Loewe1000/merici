// Klasse 5 · Kapitel 6 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zur Teilbarkeit.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Fehlende Ziffer, Wer bin ich?, die Lampen, zwei Regeln mit demselben Anfang.
// Offene Antworten prüft die App über eine Bedingung (accept mit allen passenden Zahlen, distinct); sonst feste Zahlen.

import type { BlockDef, Content, Level, Pt, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, guessStep, mk, ng, pick, randInt, retry, sample, selK, shuffle, stp, text, wl } from "./util-knobel5";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
const NAMES = ["Anna", "Ben", "Cara", "Dilan", "Emil", "Fiona", "Jonas", "Lea", "Mia", "Noah", "Paula", "Tim"];
// ===========================================================================
// knobel-teil-fehlende-ziffer: Der zerrissene Kassenzettel

const DIV_HELP: Record<number, string> = {
  6: "durch 2 und durch 3", 12: "durch 3 und durch 4", 15: "durch 3 und durch 5", 18: "durch 2 und durch 9",
  36: "durch 4 und durch 9", 45: "durch 5 und durch 9", 72: "durch 8 und durch 9",
};
const PARTS: Record<number, [number, number]> = { 6: [2, 3], 12: [3, 4], 15: [3, 5], 18: [2, 9], 36: [4, 9], 45: [5, 9], 72: [8, 9] };
const orList = (vals: number[]) => vals.map((v) => `x = ${v}`).join(" or ");
const WHO = ["Die Klasse 5a", "Die Klasse 5b", "Der Sportverein", "Die Theater-AG", "Der Chor"];

function fehlendeZiffer(level: Level, rng: Rng): Draft {
  const rule = "Ist eine Zahl durch ein Produkt aus zwei Zahlen ohne gemeinsamen Teiler teilbar, so ist sie durch beide teilbar. Prüfe beide Regeln einzeln.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const who = pick(rng, level === 3 ? ["Eine Stiftung", "Eine große Stadt", "Ein Konzertveranstalter"] : WHO);
  if (level === 1) {
    const found = retry(() => {
      const d = pick(rng, [6, 12, 15]);
      const pos = d === 12 ? 1 : d === 6 ? 2 : randInt(rng, 0, 1);
      const digits = [randInt(rng, 1, 9), randInt(rng, 0, 9), randInt(rng, 0, 9)];
      if (d === 15) digits[2] = pick(rng, [0, 5]);
      const numWith = (x: number) => Number(digits.map((y, i) => (i === pos ? x : y)).join(""));
      const range = Array.from({ length: 10 }, (_, x) => x).filter((x) => pos !== 0 || x > 0);
      const ok = range.filter((x) => numWith(x) % d === 0);
      return ok.length === (d === 15 ? 3 : 2) ? { d, pos, digits, ok, numWith, range } : null;
    });
    const { d, pos, digits, ok, numWith, range } = found;
    const shown = digits.map((x, i) => (i === pos ? "■" : String(x))).join("");
    const [p, q] = PARTS[d];
    const wrong = shuffle(rng, range.filter((x) => !ok.includes(x))).sort((x, y) => Number(numWith(y) % p === 0 || numWith(y) % q === 0) - Number(numWith(x) % p === 0 || numWith(x) % q === 0)).slice(0, 2);
    const gap = (v: number) => ng(v, { width: 2, accept: orList(ok), distinct: "z", acceptMessage: `Mit dieser Ziffer geht es nicht auf. Prüfe ${DIV_HELP[d]} einzeln.`,
      mistakes: wrong.map((x) => mi(x, "Nur eine Regel passt.", "Bei dieser Ziffer ist höchstens eine der beiden Teilbarkeiten erfüllt.", `Prüfe die Zahl ${DIV_HELP[d]}.`, "Beide Regeln prüfen.", "nur eine Regel")) });
    const step1 = stp(`Welche Ziffern können unter dem Riss stehen? Es sind ${ok.length === 2 ? "zwei" : "drei"}.`,
      ok.map((v, i) => text(`Möglichkeit ${i + 1}: `, gap(v), ".")),
      `Welche beiden Regeln stecken in „durch ${d} teilbar“?`,
      `Die Zahl muss ${DIV_HELP[d]} teilbar sein. Fange mit einer Regel an und streiche dann.`,
      `Passend sind ${ok.join(" und ")}.`,
      [wl("Zwei Regeln", `Durch ${d} teilbar heißt ${DIV_HELP[d]} teilbar.`, `${p} · ${q} = ${d}`), wl("Ziffern prüfen", "Nur diese Ziffern erfüllen beide Regeln.", ...ok.map((x) => `${numWith(x)} : ${d} = ${numWith(x) / d}`))]);
    const small = numWith(ok[0]) / d, big = numWith(ok[ok.length - 1]) / d;
    const step2 = stp(`Nimm den größten passenden Betrag. Wie viel Euro bekommt jedes der ${d} Kinder?`,
      [text("Jedes Kind bekommt ", ng(big, { width: 4, unit: "€", mistakes: [
        mi(small, "Das ist der kleinste Betrag.", "Gesucht ist der größte passende Betrag.", "Nimm die größte Ziffer, die du gefunden hast.", "Größten Betrag nehmen.", "kleinsten genommen", 0),
        mi(numWith(ok[ok.length - 1]), "Das ist der ganze Betrag.", "Er wird noch auf die Kinder verteilt.", "Teile den Betrag durch die Zahl der Kinder.", "Teilen.", "nicht geteilt", 0),
      ] }), ".")],
      "Setze die größte Ziffer ein und teile.",
      "Dividiere den größten Betrag durch die Zahl der Kinder.",
      `${numWith(ok[ok.length - 1])} : ${d} = ${big}.`,
      [wl("Größter Betrag", "Die größte passende Ziffer ergibt den größten Betrag.", `${numWith(ok[ok.length - 1])} €`), wl("Verteilen", "Teile durch die Zahl der Kinder.", `${numWith(ok[ok.length - 1])} € : ${d} = ${big} €`)]);
    return { intro: [text(`${who} hat ${shown} € eingesammelt und ohne Rest auf ${d} Kinder verteilt. Eine Ziffer des Kassenzettels ist unter einem Riss.`)], steps: [step1, step2] };
  }
  const found = retry(() => {
    const d = pick(rng, level === 2 ? [12, 15, 18, 36, 45] : [36, 45, 72]);
    const mid = level === 2 ? [randInt(rng, 0, 9), randInt(rng, 0, 9)] : [randInt(rng, 0, 9), randInt(rng, 0, 9), randInt(rng, 0, 9)];
    const make = (first: number, last: number) => Number(`${first}${mid.join("")}${last}`);
    const all: number[] = [];
    for (let f = 1; f <= 9; f++) for (let l = 0; l <= 9; l++) if (make(f, l) % d === 0) all.push(make(f, l));
    return all.length >= 2 && all.length <= (level === 2 ? 5 : 8) ? { d, mid, make, all } : null;
  });
  const { d, mid, all } = found;
  const shown = `■${mid.join("")}■`;
  const [p, q] = PARTS[d];
  const lo = all[0], hi = all[all.length - 1];
  const near = (v: number, mod: number, other: number) => {
    for (let n = v - 1; n > v - 200; n--) if (n % mod === 0 && n % other !== 0 && String(n).slice(1, -1) === mid.join("")) return n;
    return -1;
  };
  const single = (v: number) => [near(v, p, q), near(v, q, p)].filter((x) => x > 0 && !all.includes(x)).map((x, i) => mi(x, "Nur eine Regel passt.", "Diese Zahl erfüllt nur eine der beiden Teilbarkeiten.", `Prüfe ${DIV_HELP[d]} einzeln.`, "Beide Regeln prüfen.", i ? "nur zweite Regel" : "nur erste Regel"));
  const intro = [text(`${who} hat ${shown} € ohne Rest auf ${d} Personen verteilt. Von der Summe sind die erste und die letzte Ziffer zerrissen.`)];
  const rows = [wl("Zwei Regeln", `Durch ${d} teilbar heißt ${DIV_HELP[d]} teilbar.`, `${p} · ${q} = ${d}`)];
  const listWorked = wl("Alle Möglichkeiten", "Erst die letzte Ziffer bestimmen, dann die erste über die andere Regel.", ...all.map((n) => `${fmt(n)} : ${d} = ${fmt(n / d)}`));
  if (level === 2) {
    const gap = (v: number) => ng(v, { width: 5, accept: orList(all), distinct: "z", acceptMessage: `Diese Summe passt nicht zum Zettel oder ist nicht durch ${d} teilbar.`, mistakes: single(v) });
    const step1 = stp("Wie viel Geld kann es gewesen sein? Nenne zwei verschiedene Summen.",
      [text("Zum Beispiel ", gap(all[0]), " € oder ", gap(all[1]), " €.")],
      `Welche Regel für ${d} schränkt die letzte Ziffer am stärksten ein?`,
      `Suche zuerst eine passende letzte Ziffer. Dann die erste mit der anderen Regel.`,
      `Zum Beispiel ${fmt(all[0])} und ${fmt(all[1])}.`, [...rows, listWorked]);
    const step2 = stp("Wie viele verschiedene Summen sind möglich?",
      [text("Es gibt ", ng(all.length, { width: 2, mistakes: [
        mi(all.length - 1, "Eine fehlt noch.", "Prüfe jede letzte Ziffer, die möglich ist.", "Gehe die letzten Ziffern der Reihe nach durch.", "Eine vergessen.", "vergessen"),
        mi(all.length + 1, "Das ist eine zu viel.", "Eine deiner Zahlen erfüllt nicht beide Regeln.", "Prüfe jede Zahl mit beiden Regeln.", "Eine passt nicht.", "zu viel"),
      ] }), " Möglichkeiten.")],
      "Gehe alle erlaubten letzten Ziffern durch.",
      "Für jede letzte Ziffer gibt es höchstens wenige erste Ziffern.",
      `Es sind ${all.length}.`, [listWorked, wl("Zählen", `Das sind ${all.length} Summen.`)]);
    return { intro, steps: [step1, step2] };
  }
  const gapEnd = (answer: number, kind: "kleinste" | "größte") => ng(answer, { width: 7, mistakes: [
    ...single(answer),
    mi(kind === "kleinste" ? all[1] : all[all.length - 2], `Es gibt eine ${kind === "kleinste" ? "kleinere" : "größere"} Summe.`, "Deine Zahl passt, aber eine andere liegt noch weiter außen.", `Beginne mit der ${kind === "kleinste" ? "kleinsten" : "größten"} ersten Ziffer.`, "Nicht am Rand.", "nicht extrem"),
  ] });
  const one = (kind: "kleinste" | "größte", v: number) => stp(`Wie groß ist die ${kind} Summe, die zum Zettel passt?`,
    [text(`Die ${kind} Summe ist `, gapEnd(v, kind), " €.")],
    `Welche Regel bestimmt die letzte Ziffer, und welche die erste?`,
    `Probiere erste Ziffern ${kind === "kleinste" ? "ab 1 aufwärts" : "ab 9 abwärts"} und suche dazu die letzte.`,
    `${fmt(v)} €.`, [...rows, wl("Außen suchen", `Die ${kind} Summe steht ganz ${kind === "kleinste" ? "vorn" : "hinten"} in der Liste.`, `${fmt(v)} : ${d} = ${fmt(v / d)}`)]);
  return { intro, steps: [one("kleinste", lo), one("größte", hi)] };
}

// ===========================================================================
// knobel-teil-wer-bin-ich: Wer bin ich? (Zahlenrätsel)

interface Clue { text: string; holds: (n: number) => boolean; why: string }

function zahlenRaetsel(level: Level, rng: Rng): Draft {
  const bound = level === 1 ? pick(rng, [50, 60, 80, 100]) : level === 2 ? pick(rng, [100, 150, 200]) : pick(rng, [300, 400, 500]);
  const clueCount = level === 1 ? 3 : 4;
  const mkClues = (n: number): Clue[] => {
    const out: Clue[] = [{ text: `Ich bin kleiner als ${fmt(bound)}.`, holds: (x) => x < bound, why: `${fmt(bound)} ist die obere Grenze.` }];
    for (const d of [2, 3, 4, 5, 6, 8, 9, 7, 11]) {
      if (n % d === 0) out.push({ text: `Ich bin durch ${d} teilbar.`, holds: (x) => x % d === 0, why: `Sie ist nicht durch ${d} teilbar.` });
      else if (level === 3 && d <= 6) out.push({ text: `Ich bin nicht durch ${d} teilbar.`, holds: (x) => x % d !== 0, why: `Sie ist durch ${d} teilbar.` });
    }
    out.push({ text: `Meine Quersumme ist ${digitSum(n)}.`, holds: (x) => digitSum(x) === digitSum(n), why: `Die Quersumme ist nicht ${digitSum(n)}.` });
    out.push({ text: `Meine Einerziffer ist ${n % 10}.`, holds: (x) => x % 10 === n % 10, why: `Die Einerziffer ist nicht ${n % 10}.` });
    if (n >= 20) out.push({ text: `Ich bin größer als ${fmt(Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20) < 1 ? 1 : Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20))}.`, holds: (x) => x > (Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20) < 1 ? 1 : Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20)), why: "Sie ist zu klein." });
    out.push({ text: n % 2 === 0 ? "Ich bin gerade." : "Ich bin ungerade.", holds: (x) => (x % 2 === 0) === (n % 2 === 0), why: n % 2 === 0 ? "Sie ist ungerade." : "Sie ist gerade." });
    return out;
  };
  const universe = Array.from({ length: 3 * bound }, (_, i) => i + 1);
  const solve = (cl: Clue[]) => universe.filter((x) => cl.every((c) => c.holds(x)));
  const without = (cl: Clue[], i: number) => cl.filter((_, j) => j !== i);
  // Stufe 1 und 3: jede Karte ist nötig. Stufe 2: genau eine Karte ist überflüssig.
  const attempt = () => {
    const n = randInt(rng, 12, bound - 1);
    const pool = mkClues(n);
    const chosen = shuffle(rng, [pool[0], ...sample(rng, pool.slice(1), clueCount - 1)]);
    const cands = solve(chosen);
    if (cands.length !== 1) return null;
    const free = chosen.flatMap((_, i) => (solve(without(chosen, i)).length === 1 ? [i] : []));
    if (level === 2) {
      if (free.length !== 1 || chosen[free[0]].text.startsWith("Ich bin kleiner")) return null;
      // die überflüssige Karte darf nicht schon aus einer einzigen anderen folgen (sonst sieht man es sofort)
      const extra = chosen[free[0]];
      const obvious = chosen.some((c, j) => j !== free[0] && universe.every((x) => x >= bound || !c.holds(x) || extra.holds(x)));
      return obvious ? null : { n, chosen, free: free[0] };
    }
    if (free.length) return null;
    if (level === 1) return { n, chosen, free: -1 };
    // Stufe 3: eine Karte, ohne die mindestens eine weitere Zahl passt
    const drop = chosen.findIndex((c, i) => !c.text.startsWith("Ich bin kleiner") && solve(without(chosen, i)).length >= 2 && solve(without(chosen, i)).length <= 12);
    return drop >= 0 ? { n, chosen, free: drop } : null;
  };
  const found = retry(() => {
    for (let i = 0; i < 60; i++) { const out = attempt(); if (out) return out; }
    return null;
  });
  const { n, chosen, free } = found;
  const cards: Content = { t: "table", head: [["Karte"], ["Aussage"]], rows: chosen.map((c, i) => [[String(i + 1)], [c.text]]) };
  const seen = new Set<number>();
  const mist = chosen.flatMap((c, i) => {
    const cand = Array.from({ length: bound - 1 }, (_, k) => k + 1).filter((x) => x !== n && without(chosen, i).every((o) => o.holds(x)) && !c.holds(x));
    return cand.length && !seen.has(cand[0]) && seen.add(cand[0]) ? [mk(cand[0], {
      message: "Eine Aussage passt nicht.", why: `Zu dieser Zahl passt die Aussage auf Karte ${i + 1} nicht.`,
      next: "Prüfe die Zahl mit jeder Karte nacheinander.", short: `Karte ${i + 1} stimmt nicht.`, row: 1, tag: "Aussage verletzt", rule: "Alle Aussagen müssen gleichzeitig stimmen.",
    })] : [];
  }).slice(0, 3);
  const zero = () => mk(0, {
    message: "Meine Zahl ist größer als 0.", why: "Das steht über den Karten.",
    next: "Suche eine Zahl ab 1.", short: "Größer als 0.", row: 0, tag: "Null", rule: "Gesucht ist eine Zahl größer als 0.",
  });
  const trace = (() => { let cand = Array.from({ length: bound - 1 }, (_, i) => i + 1); return chosen.map((c, i) => { cand = cand.filter((x) => c.holds(x)); return `Nach Karte ${i + 1} bleiben ${cand.length > 8 ? cand.slice(0, 8).join(", ") + " …" : cand.join(", ")}.`; }); })();
  const step1 = stp("Wer bin ich? Alle Karten stimmen.", [cards, text("Ich bin die Zahl ", ng(n, { width: 4, mistakes: [zero(), ...mist] }), ".")],
    "Welche Karte lässt am wenigsten Zahlen übrig? Fange mit ihr an.",
    "Schreibe die Zahlen zu einer Karte auf. Streiche dann mit den anderen Karten.",
    `Die gesuchte Zahl ist ${n}.`,
    [wl("Karte für Karte", "Jede Karte streicht Zahlen.", ...trace), wl("Die Zahl", `Nur ${fmt(n)} erfüllt alle Karten.`)]);
  const steps = [step1];
  if (level === 2) {
    const names = chosen.map((_, i) => `Karte ${i + 1}`);
    const rest = without(chosen, free);
    steps.push(stp("Eine Karte braucht man gar nicht. Welche?",
      [cards, { t: "choice", options: names, answer: [free], mistakes: names.flatMap((_, i) => (i === free ? [] : [{ option: i, message: "Diese Karte braucht man.", why: "Ohne sie passen mehrere Zahlen.", next: "Lass die Karte weg und suche eine zweite Zahl.", short: `Ohne ${names[i]} gibt es mehr Lösungen.`, row: 0, tag: "nötige Karte", rule: "Eine Karte ist überflüssig, wenn die anderen schon nur eine Zahl zulassen." }])) }],
      "Lass immer eine Karte weg. Passt dann noch eine zweite Zahl?",
      "Prüfe, ob die übrigen Karten auch ohne die fragliche Karte nur eine Zahl zulassen.",
      `Karte ${free + 1} ist überflüssig.`,
      [wl("Weglassen", `Ohne Karte ${free + 1} bleibt nur ${fmt(n)}.`, rest.map((c) => c.text).join(" ")), wl("Folgerung", "Die anderen Karten legen die Zahl schon fest.")]));
  }
  if (level === 3) {
    const others = solve(without(chosen, free)).filter((x) => x !== n);
    const dropped = chosen[free];
    steps.push(stp(`Karte ${free + 1} geht verloren. Nenne eine andere Zahl, die zu allen übrigen Karten passt.`,
      [cards, text("Auch die Zahl ", ng(others[0], { width: 4, accept: orList(others), acceptMessage: "Diese Zahl passt nicht zu allen übrigen Karten.", mistakes: [zero(), mk(n, { message: "Das war die alte Zahl.", why: "Gesucht ist eine andere Zahl.", next: "Suche eine Zahl, die die verlorene Karte nicht erfüllt.", short: "Eine andere Zahl finden.", row: 0, tag: "alte Zahl", rule: "Ohne eine Bedingung passen mehr Zahlen." })] }), " würde passen.")],
      "Die neue Zahl muss die verlorene Aussage nicht erfüllen.",
      "Gehe die Zahlen zu den übrigen Karten durch.",
      `Zum Beispiel ${others[0]}.`,
      [wl("Ohne die Karte", `Die Aussage „${dropped.text}“ fällt weg.`), wl("Weitere Zahlen", "Diese passen jetzt auch.", others.slice(0, 8).join(", "))]));
  }
  return { intro: [text("Zahlenrätsel: Meine Zahl ist größer als 0. Jede Karte enthält eine wahre Aussage über sie.")], steps };
}

// ===========================================================================
// knobel-teil-lampen: Die Lampen

const divisors = (n: number) => { const d: number[] = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };

function lampGrid(n: number, shade?: { answer: number; exact: Pt[] }): Content {
  const cols = 5, rows = Math.ceil(n / cols);
  const cells: Pt[] = Array.from({ length: n }, (_, i) => [i % cols, Math.floor(i / cols)] as Pt);
  return {
    t: "grid", cols, rows,
    polygons: cells.map(([x, y], i) => ({ points: [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]] as Pt[], label: String(i + 1) })),
    ...(shade ? { shade: { gap: "shade" as const, answer: shade.answer, exact: shade.exact, cells } } : {}),
  };
}
const lit = (n: number, upTo = n) => divisors(n).filter((d) => d <= upTo).length % 2 === 1;
const cellOf = (n: number): Pt => [(n - 1) % 5, Math.floor((n - 1) / 5)];

function lampen(level: Level, rng: Rng): Draft {
  const rule = "Eine Lampe wird von jedem Kind geschaltet, dessen Nummer ein Teiler der Lampennummer ist. Ungerade oft geschaltet heißt: Sie leuchtet.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const story = "Alle Lampen sind aus. Kind 1 schaltet jede Lampe um, Kind 2 jede zweite, Kind 3 jede dritte, und so weiter.";
  const all = (N: number) => Array.from({ length: N }, (_, i) => i + 1);
  const rightWhy = "Teiler kommen paarweise vor. Nur bei Quadratzahlen ist ein Teiler sein eigener Partner.";
  const whyStep = (row: string) => stp("Warum haben ausgerechnet diese Zahlen eine ungerade Anzahl von Teilern?",
    [choiceK(rng, rightWhy, [
      { text: "Diese Zahlen sind besonders groß und haben darum besonders viele Teiler, so dass am Ende ein Teiler übrig bleibt.", fb: { message: "Die Größe entscheidet nicht.", why: "Auch große andere Zahlen haben eine gerade Anzahl von Teilern.", next: "Zähle die Teiler von 9 und von 10.", short: "Größe ist nicht der Grund.", row: 1, tag: "Größe" } },
      { text: "Diese Zahlen sind abwechselnd gerade und ungerade, und darum wechselt auch ihre Lampe am Ende nicht mehr zurück.", fb: { message: "Gerade oder ungerade ist nicht der Grund.", why: "Es kommt nur darauf an, wie viele Teiler eine Zahl hat.", next: "Schreibe die Teiler von 16 als Paare auf.", short: "Auf die Teiler kommt es an.", row: 1, tag: "gerade Zahl" } },
    ])],
    "Schreibe die Teiler von 16 als Paare auf.",
    "Bei welchem Teiler ist der Partner er selbst?",
    rightWhy,
    [wl("Teilerpaare", "Zu jedem Teiler gehört ein Partner. Zusammen ergeben sie die Zahl.", row), wl("Quadratzahl", "Bei Quadratzahlen ist ein Teiler sein eigener Partner. Darum bleibt eine ungerade Anzahl.")]);
  const countSteps = (N: number) => {
    const k = Math.floor(Math.sqrt(N));
    return stp(`Jetzt sind es ${fmt(N)} Lampen und ${fmt(N)} Kinder. Wie viele Lampen leuchten am Ende?`,
      [text("Es leuchten ", ng(k, { width: 3, mistakes: [
        mi(k - 1, "Eine Lampe fehlt.", "Prüfe, ob du alle bis zum Ende hast.", "Schreibe die leuchtenden Nummern auf.", "Eine fehlt.", "vergessen"),
        mi(k + 1, "Das ist eine zu viel.", "Die nächste passende Nummer liegt schon hinter dem Ende.", "Prüfe die letzte Nummer.", "Zu groß.", "zu viel"),
        mi(Math.round(N / 2), "So viele leuchten nicht.", "Eine gerade Anzahl von Teilern ist viel häufiger.", "Welche Nummern waren vorhin an?", "Nur wenige.", "geschätzt"),
      ] }), " Lampen.")],
      "Welche Nummern waren vorhin an? Was haben sie gemeinsam?",
      "Die Nummern 1, 4, 9 haben etwas gemeinsam. Suche alle bis zum Ende.",
      `Es leuchten ${k} Lampen.`,
      [wl("Muster", "Es leuchten die Quadratzahlen.", "1 · 1 = 1, 2 · 2 = 4, 3 · 3 = 9"), wl("Zählen", `Die größte Quadratzahl bis ${fmt(N)} gehört zur Zahl ${k}.`, `${k} · ${k} = ${k * k}`)]);
  };
  const finalStep = (lead: string, N: number) => {
    const final = all(N).filter((n) => lit(n));
    return stp(`${lead} Welche Lampen leuchten am Ende? Färbe sie.`,
      [lampGrid(N, { answer: final.length, exact: final.map(cellOf) })],
      "Eine Lampe wird nur von den Kindern geschaltet, deren Nummer in ihre Nummer passt.",
      "Zähle für jede Lampe die Teiler. Ungerade viele: Sie leuchtet.",
      `Es leuchten ${final.join(", ")}.`,
      [wl("Teiler zählen", "Ungerade viele Teiler heißt an.", ...final.map((n) => `Die Teiler von ${n} sind ${divisors(n).join(", ")}.`)), wl("Muster", "Es sind genau die Quadratzahlen.")]);
  };
  if (level === 1) {
    const N = pick(rng, [15, 20]);
    const kids = pick(rng, [3, 4]);
    const early = all(N).filter((n) => lit(n, kids));
    const step1 = stp(`Erst einmal sind nur die Kinder 1 bis ${kids} dran. Färbe alle Lampen, die danach leuchten.`,
      [lampGrid(N, { answer: early.length, exact: early.map(cellOf) })],
      "Gehe Kind für Kind vor. Jedes Mal wechselt eine Lampe.",
      "Kind 1 macht alle an. Kind 2 schaltet jede zweite wieder aus. Dann weiter.",
      `Es leuchten ${early.join(", ")}.`,
      [wl("Kind für Kind", "Schalte der Reihe nach um."), wl("Ergebnis", "Diese Lampen sind jetzt an.", early.join(", "))]);
    const step2 = finalStep(`Nun machen alle ${N} Kinder mit.`, N);
    const M = pick(rng, [50, 100, 150, 200, 300]);
    return { intro: [text(story)], steps: [step1, step2, countSteps(M)] };
  }
  if (level === 2) {
    const N = pick(rng, [100, 200, 400, 500]);
    const step0 = guessStep(`Es gibt ${fmt(N)} Lampen und ${fmt(N)} Kinder. Was schätzt du: Wie viele Lampen leuchten am Ende?`, [],
      ["ungefähr die Hälfte", "ungefähr ein Drittel", "nur ganz wenige"], 2);
    const sq = pick(rng, [9, 16, 25, 36]);
    const other = pick(rng, [12, 18, 20, 24, 30].filter((x) => x !== sq));
    const prime = pick(rng, [7, 11, 13, 17]);
    const lamps = shuffle(rng, [sq, other, prime]);
    const dc = (n: number) => divisors(n).length;
    const lampStep = stp("Untersuche drei Lampen. Wie oft wird jede geschaltet?",
      lamps.map((n) => text(`Lampe ${n} wird `, ng(dc(n), { mistakes: [
        mi(dc(n) - 2, "Kind 1 und das Kind mit der Lampennummer fehlen.", "Jede Zahl ist durch eins und durch sich selbst teilbar.", "Zähle beide dazu.", "Eins und die Zahl zählen.", "Ränder vergessen"),
        mi(dc(n) - 1, "Ein Teiler fehlt.", "Du hast einen Teiler übersehen.", "Suche die Teiler als Paare.", "Ein Teiler fehlt.", "vergessen"),
      ] }), " Mal geschaltet.")),
      "Lampe n wird von allen Kindern geschaltet, deren Nummer in n passt.",
      "Schreibe alle Teiler der Lampennummer auf.",
      lamps.map((n) => `Lampe ${n} wird ${dc(n)}-mal geschaltet.`).join(" "),
      [wl("Teiler suchen", "Jeder Teiler ist ein Kind, das schaltet.", ...lamps.map((n) => `Die Teiler von ${n} sind ${divisors(n).join(", ")}.`)), wl("Anzahl", "Ungerade viele bedeutet an.", ...lamps.map((n) => `Lampe ${n} ist ${lit(n) ? "an" : "aus"}.`))]);
    const small = finalStep("Probiere es klein: 20 Lampen und 20 Kinder.", 20);
    return { intro: [text(story)], steps: [step0, lampStep, small, countSteps(N), whyStep("16 = 1 · 16 = 2 · 8 = 4 · 4")] };
  }
  const k = randInt(rng, 11, 18);
  const lo = pick(rng, [100, 150, 200]), hi = lo + pick(rng, [150, 200, 250, 300]);
  const between = all(hi).filter((x) => x >= lo && lit(x));
  const step1 = stp(`Es gibt sehr viele Lampen und Kinder. Welche Nummer hat die ${k}. Lampe, die am Ende leuchtet?`,
    [text(`Es ist Lampe `, ng(k * k, { width: 4, mistakes: [
      mi((k - 1) * (k - 1), "Das ist eine Lampe davor.", "Du hast eine Lampe zu früh aufgehört.", "Zähle die leuchtenden Lampen durch.", "Eine weiter.", "verzählt"),
      mi((k + 1) * (k + 1), "Das ist eine Lampe danach.", "Du bist eine zu weit gegangen.", "Zähle die leuchtenden Lampen durch.", "Eine zurück.", "verzählt"),
      mi(2 * k, "Verdoppeln hilft nicht.", "Die leuchtenden Nummern wachsen immer schneller.", "Schreibe die ersten vier leuchtenden auf.", "Muster prüfen.", "verdoppelt"),
    ] }), ".")],
    "Welche Nummern haben eine ungerade Anzahl von Teilern? Probiere kleine Zahlen.",
    "Schreibe die leuchtenden Lampen unter den ersten zehn auf.",
    `${k} · ${k} = ${k * k}.`,
    [wl("Muster", "Leuchtende Nummern sind 1, 4, 9, 16: die Quadratzahlen."), wl("Die gesuchte", `Die ${k}. Quadratzahl.`, `${k} · ${k} = ${k * k}`)]);
  const step2 = stp(`Wie viele Lampen mit Nummern von ${lo} bis ${hi} leuchten?`,
    [text("Es leuchten ", ng(between.length, { width: 3, mistakes: [
      mi(between.length - 1, "Eine fehlt.", "Prüfe den Anfang und das Ende.", "Schreibe die Quadratzahlen im Bereich auf.", "Eine fehlt.", "vergessen"),
      mi(between.length + 1, "Eine ist zu viel.", "Eine deiner Zahlen liegt außerhalb.", "Prüfe den Anfang und das Ende.", "Außerhalb.", "zu viel"),
      mi(Math.floor(Math.sqrt(hi)), "Das sind alle bis zum Ende.", "Die Lampen vor dem Bereich gehören nicht dazu.", "Ziehe die früheren ab.", "Erst ab dem Anfang.", "alle"),
    ] }), " Lampen.")],
    "Welche Quadratzahlen liegen in diesem Bereich?",
    "Suche die erste und die letzte Quadratzahl im Bereich.",
    `Es sind ${between.length}: ${between.join(", ")}.`,
    [wl("Erste und letzte", `Die erste ist ${between[0]}, die letzte ${between[between.length - 1]}.`), wl("Zählen", "Das sind alle dazwischen.", between.join(", "))]);
  return { intro: [text(story)], steps: [step1, step2, whyStep("36 = 1 · 36 = 2 · 18 = 3 · 12 = 4 · 9 = 6 · 6")] };
}

// ===========================================================================
// knobel-teil-zwei-regeln: Zwei Regeln, derselbe Anfang

const genitive = (name: string) => (/[sxz]$/.test(name) ? `${name}’` : `${name}s`);

function zweiRegeln(level: Level, rng: Rng): Draft {
  // Stufe 2 nur mit Verdoppeln: dann ist jede gesuchte Zahl in beiden Folgen nach höchstens 12 Zahlen erreicht oder überholt.
  const r = level === 1 ? pick(rng, [2, 3]) : level === 2 ? 2 : pick(rng, [2, 3, 4]);
  const a = level === 1 ? randInt(rng, 1, 6) : randInt(rng, 1, level === 2 ? 9 : 5);
  const [nameA, nameB] = sample(rng, NAMES, 2);
  const d1 = a * (r - 1), d2 = a * r * (r - 1), e = d2 - d1;
  const seqA = Array.from({ length: 12 }, (_, i) => a * r ** i);
  const seqB = [a, a * r, a * r * r];
  let diff = d2;
  while (seqB.length < 12) { diff += e; seqB.push(seqB[seqB.length - 1] + diff); }
  const q = seqA.slice(0, 3);
  const rule = "Mit den ersten Zahlen ist nicht festgelegt, wie es weitergeht. Zwei Regeln können denselben Anfang haben.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const table4: Content = { t: "table", head: [["Kind"], ["1."], ["2."], ["3."], ["4."]], rows: [[[nameA], [fmt(seqA[0])], [fmt(seqA[1])], [fmt(seqA[2])], [fmt(seqA[3])]], [[nameB], [fmt(seqB[0])], [fmt(seqB[1])], [fmt(seqB[2])], [fmt(seqB[3])]]] };
  const step0 = guessStep(`Beide beginnen mit ${q.map(fmt).join(", ")}. ${nameA} schreibt als nächste Zahl ${fmt(seqA[3])}, ${nameB} schreibt ${fmt(seqB[3])}. Wer hat recht?`,
    [table4], [`Nur ${nameA}`, `Nur ${nameB}`, "Beide können recht haben"], 2);
  const idx = level === 3 ? [4, 5] : [4];
  const stepB = stp(`${nameB} hat eine Regel. Finde sie und schreibe ${genitive(nameB)} nächste ${idx.length === 1 ? "Zahl" : "Zahlen"} auf.`,
    [table4, ...idx.map((i) => text(`Die ${i + 1}. Zahl von ${nameB} ist `, ng(seqB[i], { width: 6, mistakes: [
      mi(seqA[i], `Das passt zu ${nameA}.`, `Du hast die Regel von ${nameA} benutzt. ${nameB} geht anders vor.`, "Schau auf die Unterschiede zwischen den Zahlen.", `Nicht ${genitive(nameA)} Regel.`, "Regeln vertauscht"),
      mi(seqB[i - 1] + (seqB[i - 1] - seqB[i - 2]), "Der Unterschied bleibt nicht gleich.", "Die Unterschiede wachsen von Schritt zu Schritt.", "Rechne die Unterschiede aus und schau, wie sie wachsen.", "Der Unterschied wächst.", "Unterschied gleich"),
    ] }), "."))],
    `Schreibe die Unterschiede zwischen ${genitive(nameB)} Nachbarzahlen auf.`,
    "Wie ändern sich die Unterschiede? Setze das fort.",
    `${idx.map((i) => fmt(seqB[i])).join(", ")}.`,
    [wl("Unterschiede", "Von Zahl zu Zahl wachsen die Unterschiede immer um dasselbe.", `${fmt(seqB[1] - seqB[0])}, ${fmt(seqB[2] - seqB[1])}, ${fmt(seqB[3] - seqB[2])}`), wl("Weiter", `${nameB} addiert den nächsten Unterschied.`, ...idx.map((i) => `${fmt(seqB[i - 1])} + ${fmt(seqB[i] - seqB[i - 1])} = ${fmt(seqB[i])}`))]);
  const stepA = stp(`Und wie geht es bei ${nameA} weiter?`,
    idx.map((i) => text(`Die ${i + 1}. Zahl von ${nameA} ist `, ng(seqA[i], { width: 6, mistakes: [
      mi(seqB[i], `Das passt zu ${nameB}.`, `Du hast ${genitive(nameB)} Regel benutzt.`, `Schau bei ${nameA}: Was passiert von Zahl zu Zahl?`, `Nicht ${genitive(nameB)} Regel.`, "Regeln vertauscht"),
      mi(seqA[i - 1] + (seqA[i - 1] - seqA[i - 2]), "So wächst die Folge nicht.", "Sie wird nicht immer um denselben Betrag größer.", "Vergleiche jede Zahl mit ihrer Vorgängerin beim Malnehmen.", "Malnehmen statt addieren.", "addiert"),
    ] }), ".")),
    `Womit muss ${nameA} jede Zahl malnehmen?`,
    "Teile die zweite Zahl durch die erste. Stimmt das auch danach?",
    idx.map((i) => fmt(seqA[i])).join(", ") + ".",
    [wl("Regel erkennen", `${nameA} nimmt jedes Mal dieselbe Zahl mal.`, `${fmt(seqA[1])} : ${fmt(seqA[0])} = ${r}`), wl("Weiter", "Wende die Regel an.", ...idx.map((i) => `${fmt(seqA[i - 1])} · ${r} = ${fmt(seqA[i])}`))]);
  if (level === 1) {
    const g = seqA[4] - seqB[4];
    const stepD = stp("Wie weit liegen die fünften Zahlen auseinander?",
      [text("Sie unterscheiden sich um ", ng(g, { width: 5, mistakes: [
        mi(seqA[3] - seqB[3], "Das ist der Unterschied der vierten Zahlen.", "Gesucht sind die fünften Zahlen.", "Nimm die beiden letzten Zahlen.", "Fünfte Zahlen.", "vierte genommen"),
        mi(seqA[4] + seqB[4], "Addiert statt verglichen.", "Der Unterschied ist das Ergebnis einer Subtraktion.", "Ziehe die kleinere Zahl ab.", "Abziehen.", "addiert"),
      ] }), ".")],
      "Ziehe die kleinere Zahl von der größeren ab.",
      "Nimm die beiden fünften Zahlen aus deinen Antworten.",
      `${fmt(seqA[4])} − ${fmt(seqB[4])} = ${fmt(g)}.`,
      [wl("Fünfte Zahlen", `${nameA} hat ${fmt(seqA[4])}, ${nameB} hat ${fmt(seqB[4])}.`), wl("Unterschied", "Gleicher Anfang, und doch wachsen die Folgen auseinander.", `${fmt(seqA[4])} − ${fmt(seqB[4])} = ${fmt(g)}`)]);
    return { intro: [text("Zwei Kinder setzen dieselbe Zahlenfolge fort.")], steps: [step0, stepB, stepA, stepD] };
  }
  if (level === 2) {
    // beide Folgen weit genug rechnen, damit jede gesuchte Zahl nur bei einem Kind vorkommt
    const longB = [...seqB];
    const longA = [...seqA];
    const pickPlace = (own: number[], other: number[], places: number[]) => pick(rng, places.filter((p) => !other.includes(own[p - 1])));
    const pa = pickPlace(longA, longB, [6, 7]);
    const pb = pickPlace(longB, longA, [7, 8, 9]);
    const targets = shuffle(rng, [{ who: 0, place: pa, value: longA[pa - 1] }, { who: 1, place: pb, value: longB[pb - 1] }]);
    const find = stp("Wer schreibt diese Zahlen irgendwann auf? Und als wievielte Zahl?",
      targets.map((t) => text(`Die Zahl ${fmt(t.value)} schreibt `, selK([nameA, nameB], t.who, () => ({
        message: "Bei diesem Kind kommt die Zahl nicht vor.", why: "Die Zahl wird übersprungen.", next: "Rechne beide Folgen weiter, bis sie an der Zahl vorbei sind.",
        short: "Beide Folgen weiterrechnen.", row: 0, tag: "falsches Kind", rule,
      })), " als ", ng(t.place, { width: 3, mistakes: [
        mi(t.place - 1, "Eine Stelle zu früh.", "Die erste Zahl zählt als Stelle 1.", "Zähle die Zahlen von Anfang an durch.", "Von 1 an zählen.", "zu früh"),
        mi(t.place + 1, "Eine Stelle zu spät.", "Du hast eine Zahl zu viel gezählt.", "Zähle die Zahlen von Anfang an durch.", "Von 1 an zählen.", "zu spät"),
      ] }), ". Zahl.")),
      "Rechne beide Folgen weiter. Schreibe über jede Zahl ihre Stelle.",
      `Wie geht es bei ${nameA} weiter, wie bei ${nameB}? Höre auf, wenn du an der Zahl vorbei bist.`,
      targets.map((t) => `Die Zahl ${fmt(t.value)} schreibt ${[nameA, nameB][t.who]} als ${t.place}. Zahl.`).join(" "),
      [wl(nameA, "Jedes Mal mal dieselbe Zahl.", longA.slice(0, pa).map(fmt).join(", ")), wl(nameB, "Die Unterschiede wachsen gleichmäßig.", longB.slice(0, pb).map(fmt).join(", "))]);
    return { intro: [text("Zwei Kinder setzen dieselbe Zahlenfolge fort.")], steps: [step0, stepB, stepA, find] };
  }
  const limit = pick(rng, [100, 200, 500, 1000]);
  const place = seqA.findIndex((v, i) => v - seqB[i] > limit) + 1;
  const stepL = stp(`Ab der wievielten Zahl liegt ${nameA} um mehr als ${fmt(limit)} über ${nameB}?`,
    [text("Ab der ", ng(place, { width: 3, mistakes: [
      mi(place - 1, "Dort ist der Abstand noch zu klein.", "An dieser Stelle ist die Grenze noch nicht überschritten.", "Rechne beide Folgen eine Zahl weiter.", "Noch nicht.", "zu früh"),
      mi(place + 1, "Schon vorher ist es so weit.", "Prüfe auch die Stelle davor.", "Vergleiche die Stelle davor.", "Schon früher.", "zu spät"),
    ] }), ". Zahl.")],
    "Rechne beide Folgen weiter und vergleiche Zahl für Zahl.",
    "Lege eine Tabelle an: Zahl von beiden und der Unterschied.",
    `Ab der ${place}. Zahl.`,
    [wl("Beide weiterrechnen", "Vergleiche Stelle für Stelle.", ...seqA.slice(3, place).map((v, i) => `${fmt(v)} − ${fmt(seqB[i + 3])} = ${fmt(v - seqB[i + 3])}`)), wl("Ergebnis", `Zum ersten Mal mehr als ${fmt(limit)} ist es bei der ${place}. Zahl.`)]);
  return { intro: [text("Zwei Kinder setzen dieselbe Zahlenfolge fort. Erst sieht alles ähnlich aus.")], steps: [step0, stepB, stepA, stepL] };
}

export const knobelK5Kap6Blocks: BlockDef[] = [
  block("knobel-teil-fehlende-ziffer", ALL, fehlendeZiffer),
  block("knobel-teil-wer-bin-ich", ALL, zahlenRaetsel),
  block("knobel-teil-lampen", ALL, lampen),
  block("knobel-teil-zwei-regeln", ALL, zweiRegeln),
];

void ({} as Content);
