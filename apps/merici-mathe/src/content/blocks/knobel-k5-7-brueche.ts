// Klasse 5 · Kapitel 7 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Brüchen und Dezimalzahlen.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Dazwischen gibt es immer noch eine, das magische Dezimalquadrat, Bruchteile rückwärts,
// Anteile färben, das Muster der Perioden. Alles prüft die App selbst (offene Antworten über eine Bedingung, sonst feste Zahlen).

import type { BlockDef, Content, Inline, Level, Pt, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, mk, ng, pick, randInt, retry, sample, selK, shuffle, stp, table, text, wl } from "./util-knobel5";

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const frac = (num: number, den: number): Inline => ({ frac: { num, den } });

// ===========================================================================
// knobel-dezimal-dazwischen: Dazwischen gibt es immer noch eine

function dazwischen(level: Level, rng: Rng): Draft {
  const rule = "Zwischen zwei Dezimalzahlen kannst du immer eine weitere Stelle anhängen. Dann liegt die Zahl dazwischen.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const places = level;
  const unit = 10 ** -places;
  // Stufe 3: oft der Randfall 0,999 und 1
  const lo = level === 3 && rng() < 0.4 ? Number((randInt(rng, 0, 8) + 0.999).toFixed(3)) : Number((randInt(rng, 0, 9 * 10 ** places - 1) / 10 ** places).toFixed(places));
  const hi = Number((lo + unit).toFixed(places));
  const f = (x: number) => fmt(Number(x.toFixed(4)));
  const accept = `x > ${lo} and x < ${hi}`;
  const lowerShown = f(lo), upperShown = f(hi);
  const between = `zwischen ${lowerShown} und ${upperShown}`;
  const candidates = Array.from({ length: 9 }, (_, i) => Number((lo + ((i + 1) * unit) / 10).toFixed(places + 1)));
  const examples = sample(rng, candidates, 3);
  const sorted = [...examples].sort((a, b) => a - b);
  const field = (x: number) => ng(x, { width: 7, decimal: true, accept, distinct: "z", acceptMessage: `Diese Zahl liegt nicht ${between}. Vergleiche sie mit den beiden Grenzen.`, mistakes: [
    mi(lo, `${lowerShown} ist die Grenze selbst.`, `Gesucht ist eine Zahl ${between}. Die Grenze zählt nicht mit.`, "Hänge an die kleinere Zahl eine Stelle an. Welche Ziffer machst du daraus?", "Die Grenze zählt nicht.", "Grenze genannt", 0),
    mi(hi, `${upperShown} ist die Grenze selbst.`, `Gesucht ist eine Zahl ${between}. Die Grenze zählt nicht mit.`, "Hänge an die kleinere Zahl eine Stelle an. Welche Ziffer machst du daraus?", "Die Grenze zählt nicht.", "Grenze genannt", 0),
  ] });
  const step1 = stp(`Nenne drei verschiedene Dezimalzahlen ${between}.`,
    [text("Die erste Zahl ist ", field(sorted[0]), "."), text("Die zweite Zahl ist ", field(sorted[1]), "."), text("Die dritte Zahl ist ", field(sorted[2]), ".")],
    `Hänge an ${lowerShown} eine weitere Stelle an. Liegt die neue Zahl noch ${between}?`,
    `Zwischen ${lowerShown} und ${upperShown} liegt nichts mehr, wenn du nur diese Stellen benutzt. Wie viele Stellen brauchst du?`,
    `Zum Beispiel ${sorted.map(fmt).join(", ")}.`,
    [wl("Eine Stelle mehr", `Wenn du an ${lowerShown} eine weitere Stelle anhängst, ergeben sich Zahlen dazwischen.`), wl("Beispiele", "Alle Zahlen größer als die kleinere und kleiner als die größere Grenze passen.", sorted.map(fmt).join("; "))]);
  const steps = [step1];
  if (level >= 2) {
    const i0 = randInt(rng, 0, 3), j0 = randInt(rng, i0 + 3, 8);
    const a = candidates[i0], b = candidates[j0];
    const pl2 = Math.max(String(a).split(".")[1]?.length ?? 0, String(b).split(".")[1]?.length ?? 0);
    const mid = Number(((a + b) / 2).toFixed(pl2 + 1));
    void places;
    const accept2 = `x > ${a} and x < ${b}`;
    const between2 = `zwischen ${fmt(a)} und ${fmt(b)}`;
    steps.push(stp(`Nenne jetzt eine Zahl ${between2}.`,
      [text("Eine Zahl dazwischen ist ", ng(mid, { width: 8, decimal: true, accept: accept2, acceptMessage: `Diese Zahl liegt nicht ${between2}.`, mistakes: [
        mi(a, `${fmt(a)} ist die Grenze selbst.`, "Gesucht ist eine Zahl zwischen den beiden. Die Grenze zählt nicht mit.", "Hänge an die kleinere Zahl eine Stelle an.", "Die Grenze zählt nicht.", "Grenze genannt", 0),
        mi(b, `${fmt(b)} ist die Grenze selbst.`, "Gesucht ist eine Zahl zwischen den beiden. Die Grenze zählt nicht mit.", "Hänge an die kleinere Zahl eine Stelle an.", "Die Grenze zählt nicht.", "Grenze genannt", 0),
      ] }), ".")],
      "Du kannst immer wieder eine Zahl dazwischen finden. Hänge an die kleinere Zahl eine Stelle an.",
      `Wie viele Stellen brauchst du hinter dem Komma, damit zwischen ${fmt(a)} und ${fmt(b)} noch Platz ist?`,
      `Zum Beispiel ${fmt(mid)}.`,
      [wl("Wieder dazwischen", "Auch zwischen diesen beiden Zahlen gibt es noch eine."), wl("Beispiel", "Hänge eine Stelle an die kleinere Zahl an.", fmt(mid))]));
  }
  if (level === 3) {
    const bound = f(hi);
    const prev = f(Number((hi - unit).toFixed(places)));
    const right = `Nein. Zu jeder Zahl unter ${bound} gibt es eine größere Zahl, die auch noch unter ${bound} liegt.`;
    steps.push(stp(`Gibt es eine größte Zahl, die kleiner als ${bound} ist?`, [choiceK(rng, right, [
      { text: `Ja, die größte Zahl ist ${prev}. Danach kommt gleich ${bound}, dazwischen liegt nichts mehr.`, fb: { message: "Es geht noch größer.", why: `Zwischen ${prev} und ${bound} liegen noch weitere Zahlen, zum Beispiel wenn du eine Stelle anhängst.`, next: `Hänge an ${prev} eine weitere Stelle an. Liegt die Zahl noch unter ${bound}?`, short: "Dazwischen gibt es noch Zahlen.", row: 0, tag: "letzte Stelle", rule } },
      { text: `Nein, weil es unter ${bound} nur endlich viele Zahlen gibt und man darum irgendwann alle Zahlen geprüft hat.`, fb: { message: "Es gibt unendlich viele Zahlen unter der Grenze.", why: "Man kann immer eine weitere Stelle anhängen. Darum gibt es kein Ende, und die Zahlen lassen sich nicht alle prüfen.", next: "Hänge an die längste Zahl, die du kennst, eine weitere Stelle an. Gibt es dann noch eine größere?", short: "Es gibt unendlich viele Zahlen.", row: 0, tag: "endlich gedacht", rule } },
      { text: `Ja, die größte Zahl hat sehr viele Neunen hinten. Danach kommt gleich die Grenze ${bound}.`, fb: { message: "Man kommt nie ans Ende.", why: "Auch mit vielen Neunen kannst du noch eine Neun anhängen. Es gibt kein Ende.", next: "Hänge an die längste Zahl, die du kennst, noch eine Neun an. Ist sie größer?", short: "Es gibt immer noch eine größere.", row: 0, tag: "Ende angenommen", rule } },
    ])],
      "Nimm irgendeine Zahl, die kleiner als die Grenze ist. Gibt es noch eine, die zwischen ihr und der Grenze liegt?",
      "Wie viele Stellen hat deine Zahl? Passt hinten noch eine Ziffer dran, sodass sie größer wird?",
      right,
      [wl("Immer noch eine", "Zu jeder Zahl unter der Grenze gibt es eine größere, die auch unter der Grenze liegt."), wl("Folgerung", "Darum gibt es keine größte Zahl, die kleiner als die Grenze ist.")]));
  }
  return { intro: [text(level === 1 ? "Zwischen zwei Zahlen mit einer Nachkommastelle ist noch Platz." : "Zwischen zwei Dezimalzahlen ist immer noch Platz für weitere.")], steps };
}

// ===========================================================================
// knobel-dezimal-quadrat: Das magische Dezimalquadrat

/** das Quadrat 2 7 6 / 9 5 1 / 4 3 8 in den 8 Lagen (Drehen und Spiegeln) */
const LOSHU = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
function squareVariants(): number[][][] {
  const out: number[][][] = [];
  let cur = LOSHU;
  for (let r = 0; r < 4; r++) {
    cur = cur[0].map((_, c) => cur.map((row) => row[c]).reverse());
    out.push(cur, cur.map((row) => [...row].reverse()));
  }
  return out;
}

function dezimalQuadrat(level: Level, rng: Rng): Draft {
  const rule = "In einem magischen Quadrat haben alle Zeilen, Spalten und die beiden Diagonalen dieselbe Summe.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const a = pick(rng, [0.1, 0.2, 0.3, 0.5, 0.05, 0.25]);
  const d = pick(rng, [0.1, 0.2, 0.05, 0.25, 0.3]);
  const val = (k: number) => r3(a + (k - 1) * d);
  const values = Array.from({ length: 9 }, (_, i) => val(i + 1));
  const S = r3(3 * val(5));
  const variants = squareVariants();
  const target = pick(rng, variants);
  const givenCount = level === 1 ? 5 : level === 2 ? 4 : 3;
  const matches = (given: [number, number][]) => variants.filter((v) => given.every(([r, c]) => v[r][c] === target[r][c])).length;
  const given = retry(() => {
    const cells: [number, number][] = [];
    const all: [number, number][] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) all.push([r, c]);
    const chosen = sample(rng, all, givenCount) as [number, number][];
    cells.push(...chosen);
    return matches(cells) === 1 && (level < 3 || !cells.some(([r, c]) => r === 1 && c === 1)) ? cells : null;
  });
  const isGiven = (r: number, c: number) => given.some(([gr, gc]) => gr === r && gc === c);
  const lineCells: [number, number][][] = [[[0, 0], [0, 1], [0, 2]], [[1, 0], [1, 1], [1, 2]], [[2, 0], [2, 1], [2, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 1], [1, 1], [2, 1]], [[0, 2], [1, 2], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 2], [1, 1], [2, 0]]];
  const oneGap = lineCells.some((ln) => ln.filter(([r, c]) => isGiven(r, c)).length === 2);
  const total = r3(values.reduce((s, x) => s + x, 0));
  const list = values.map(fmt).join("; ");
  const sumGap = ng(S, { width: 5, mistakes: [
    mi(total, "Das ist die Summe aller neun Zahlen.", "In einer Zeile stehen nur drei der neun Zahlen. Die Summe aller neun verteilt sich auf drei Zeilen.", "Wie viele Zeilen hat das Quadrat? Alle Zeilen haben dieselbe Summe.", "Die Summe aller Zahlen verteilt sich auf drei Zeilen.", "alles addiert", 0),
    mi(r3(total / 9), "Das ist ein einzelner Durchschnittswert, nicht die Summe einer Zeile.", "Du hast durch neun geteilt. In einer Zeile stehen aber drei Zahlen, die zusammen die Summe ergeben.", "Teile die Summe aller Zahlen durch die Anzahl der Zeilen.", "Durch die Zahl der Zeilen teilen.", "falsch geteilt", 0),
  ] });
  const step1 = stp(`Hier sind neun Zahlen: ${list}. Sie kommen in ein Quadrat mit drei Zeilen und drei Spalten. Jede Zeile, Spalte und Diagonale hat dieselbe Summe. Wie groß ist sie?`,
    [text("Die Summe ist ", sumGap, ".")],
    "Addiere alle neun Zahlen. Auf wie viele Zeilen verteilt sich die Gesamtsumme?",
    `Die Zahlen ergeben zusammen ${fmt(total)}. Teile durch die Zahl der Zeilen.`,
    `${fmt(total)} : 3 = ${fmt(S)}.`,
    [wl("Alle Zahlen addieren", "Zähle alle neun Zahlen zusammen.", `${values.map(fmt).join(" + ")} = ${fmt(total)}`), wl("Auf drei Zeilen verteilen", "Jede der drei Zeilen hat dieselbe Summe.", `${fmt(total)} : 3 = ${fmt(S)}`)]);
  const rows = target.map((row, r) => row.map((k, c) => (isGiven(r, c) ? [fmt(val(k))] : [ng(val(k), { width: 5, mistakes: [
    mi(r3(val(k) + d), "Prüfe die Summe der Zeile und der Spalte.", `Mit dieser Zahl stimmt die Summe der Zeile oder der Spalte nicht, die dein Quadrat verlangt (${fmt(S)}).`, "Berechne die Summe der Zeile ohne dieses Feld und ziehe sie von der magischen Summe ab.", "Summe von Zeile und Spalte prüfen.", "Summe stimmt nicht", 1),
    mi(r3(val(k) - d), "Prüfe die Summe der Zeile und der Spalte.", `Mit dieser Zahl stimmt die Summe der Zeile oder der Spalte nicht, die dein Quadrat verlangt (${fmt(S)}).`, "Berechne die Summe der Zeile ohne dieses Feld und ziehe sie von der magischen Summe ab.", "Summe von Zeile und Spalte prüfen.", "Summe stimmt nicht", 1),
  ] })])));
  const step2 = stp(`Ergänze das Quadrat mit den Zahlen ${list}. Jede Zahl kommt genau einmal vor. Jede Zeile, Spalte und Diagonale hat die Summe ${fmt(S)}.`,
    [table(null, rows)],
    oneGap ? `Suche eine Zeile, Spalte oder Diagonale, in der nur eine Zahl fehlt. Ziehe die beiden bekannten Zahlen von ${fmt(S)} ab.` : isGiven(1, 1) ? "Die Mitte steht schon da. Sieh dir die Linien durch die Mitte an, auf denen noch eine weitere Zahl steht." : "Welches Feld liegt auf den meisten Linien? Beginne mit diesem Feld.",
    isGiven(1, 1) ? `Die Mitte liegt auf vier Linien. Wie viel müssen die beiden anderen Zahlen auf jeder dieser Linien zusammen ergeben, damit die Summe ${fmt(S)} ist?` : `Die Mitte liegt auf vier Linien. Welche Zahl muss dort stehen, wenn jede Linie die Summe ${fmt(S)} hat?`,
    target.map((row) => row.map((k) => fmt(val(k))).join(" ")).join(" / ") + ".",
    [wl("Mitte und Ecken", `Die Mitte liegt auf vier Linien. Sie ist ${fmt(S)} : 3 = ${fmt(val(5))}. Zeilen und Spalten ergänzt du, indem du die bekannten Zahlen von ${fmt(S)} abziehst.`), wl("Zeilen prüfen", "So sieht das fertige Quadrat in jeder Zeile aus.", ...target.map((row) => `${row.map((k) => fmt(val(k))).join(" + ")} = ${fmt(S)}`))]);
  return { intro: [text("Magische Quadrate gibt es auch mit Dezimalzahlen. Jede Zahl wird genau einmal benutzt.")], steps: [step1, step2] };
}

// ===========================================================================
// knobel-anteil-bonbons: Bruchteile von einer Anzahl, auch rückwärts

const WORD: Record<string, string> = { "1/2": "die Hälfte", "1/3": "ein Drittel", "2/3": "zwei Drittel", "1/4": "ein Viertel", "3/4": "drei Viertel", "1/5": "ein Fünftel", "2/5": "zwei Fünftel", "1/6": "ein Sechstel", "5/6": "fünf Sechstel", "1/8": "ein Achtel", "4/5": "vier Fünftel", "3/5": "drei Fünftel", "7/8": "sieben Achtel" };
const wordOf = (p: number, q: number) => WORD[`${p}/${q}`] ?? `${p}/${q}`;
const capOf = (t: string) => t[0].toUpperCase() + t.slice(1);
/** Dativ: "von der Hälfte", "von einem Drittel", "von zwei Dritteln" */
const datOf = (p: number, q: number) => {
  const w = wordOf(p, q);
  if (w === "die Hälfte") return "der Hälfte";
  if (w.startsWith("ein ")) return `einem ${w.slice(4)}`;
  return `${w}n`;
};
const FRACS: [number, number][] = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [1, 6], [1, 8]];

function bonbons(level: Level, rng: Rng): Draft {
  const rule = "Ein Bruchteil einer Anzahl: Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const [thing, plural, gender] = pick(rng, [["Bonbon", "Bonbons", "n"], ["Keks", "Kekse", "n"], ["Gummibärchen", "Gummibärchen", "n"], ["Weintraube", "Weintrauben", "n"]] as [string, string, string][]);
  void thing; void gender;
  const [n1, n2] = sample(rng, ["Mia", "Ben", "Lina", "Tom", "Ida", "Paul"], 2);
  if (level === 1) {
    const found = retry(() => {
      const f1 = pick(rng, FRACS), f2 = pick(rng, FRACS);
      if (f1[1] === f2[1] && f1[0] === f2[0]) return null;
      const N = randInt(rng, 2, 10) * 12;
      const x = (N / f1[1]) * f1[0], y = (N / f2[1]) * f2[0];
      return Number.isInteger(x) && Number.isInteger(y) && x + y < N && N - x - y >= 3 && x !== y ? { f1, f2, N, x, y } : null;
    });
    const { f1, f2, N, x, y } = found;
    const g = (v: number, p: number, q: number) => ng(v, { mistakes: [
      mi(N / q, `Das ist nur ${p === 1 ? "ein Teil" : "ein einzelner Teil"}.`, `Du hast nur durch ${q} geteilt. Bei ${p} von ${q} Teilen musst du das Ergebnis noch mit ${p} malnehmen.`, `Teile erst durch ${q}. Wie viele Teile sind es dann?`, "Mit dem Zähler malnehmen.", "Zähler vergessen", 0),
      mi(N * p, "Hier wird geteilt, nicht multipliziert.", "Du hast mit dem Zähler malgenommen, aber nicht durch den Nenner geteilt.", "Teile die Anzahl zuerst in gleich große Teile.", "Erst durch den Nenner teilen.", "nicht geteilt", 0),
    ] });
    return {
      intro: [text(`Es gibt ${fmt(N)} ${plural}. ${n1} isst ${wordOf(...f1)} davon, ${n2} isst ${wordOf(...f2)} davon.`)],
      steps: [
        stp(`Wie viele ${plural} isst ${n1}, wie viele isst ${n2}?`, [text(`${n1} isst `, g(x, ...f1), ` ${plural}.`), text(`${n2} isst `, g(y, ...f2), ` ${plural}.`)],
          `Teile ${fmt(N)} durch den Nenner. Wie viele Teile gehören zum Bruchteil?`,
          `Wie groß ist ein Teil, wenn du ${fmt(N)} in ${f1[1]} gleiche Teile teilst? Wie viele solche Teile nimmst du?`,
          `${n1} isst ${x} ${plural}, ${n2} isst ${y} ${plural}.`,
          [wl(`Menge von ${n1}`, `${n1} isst ${wordOf(...f1)} von ${fmt(N)}.`, `${fmt(N)} : ${f1[1]} = ${fmt(N / f1[1])}`, `${fmt(N / f1[1])} · ${f1[0]} = ${fmt(x)}`), wl(`Menge von ${n2}`, `${n2} isst ${wordOf(...f2)} von ${fmt(N)}.`, `${fmt(N)} : ${f2[1]} = ${fmt(N / f2[1])}`, `${fmt(N / f2[1])} · ${f2[0]} = ${fmt(y)}`)]),
        stp(`Wie viele ${plural} bleiben übrig?`, [text("Es bleiben ", ng(N - x - y, { mistakes: [
          mi(x + y, "Das ist, was gegessen wurde.", "Du hast zusammengezählt, was die beiden essen. Gefragt ist, was übrig bleibt.", "Ziehe das Gegessene von allen ab.", "Vom Ganzen abziehen.", "Gegessenes genannt", 1),
          mi(N - x, `Auch ${n2} isst etwas.`, `Du hast nur abgezogen, was ${n1} isst. ${n2} isst auch noch etwas.`, "Ziehe beide Mengen ab.", "Beide abziehen.", "eine vergessen", 1),
        ] }), ` ${plural} übrig.`)],
          "Wie viele wurden insgesamt gegessen? Was bleibt von allen übrig?",
          `Zähle ${fmt(x)} und ${fmt(y)} zusammen. Ziehe das Ergebnis von ${fmt(N)} ab.`,
          `${N} − ${x} − ${y} = ${N - x - y}.`,
          [wl("Zusammen gegessen", "Beide Mengen addieren.", `${fmt(x)} + ${fmt(y)} = ${fmt(x + y)}`), wl("Was übrig bleibt", "Vom Ganzen abziehen.", `${fmt(N)} − ${fmt(x + y)} = ${fmt(N - x - y)}`)]),
        stp("Wer isst mehr? Wie viele mehr?", [text(selK([n1, n2], x > y ? 0 : 1, () => ({ message: `${x > y ? n1 : n2} isst mehr.`, why: `Vergleiche ${fmt(x)} und ${fmt(y)}.`, next: "Welche Menge ist größer?", short: "Die größere Menge zählt.", row: 0, tag: "falsches Kind", rule })), " isst mehr, und zwar ", ng(Math.abs(x - y), { mistakes: [
          mi(x + y, "Das ist, was beide zusammen essen.", "Du hast addiert. Gefragt ist der Unterschied.", "Ziehe die kleinere Menge von der größeren ab.", "Abziehen.", "addiert", 1),
          mi(Math.max(x, y), "Das isst das Kind, das mehr isst.", "Du hast die größere Menge genannt. Gefragt ist, um wie viel sie größer ist.", "Ziehe die kleinere Menge von der größeren ab.", "Der Unterschied zählt.", "Menge genannt", 1),
        ] }), ` ${plural} mehr.`)],
          "Wer isst mehr? Wie groß ist der Unterschied?",
          `Vergleiche ${fmt(x)} und ${fmt(y)}.`,
          `${fmt(Math.max(x, y))} − ${fmt(Math.min(x, y))} = ${fmt(Math.abs(x - y))}.`,
          [wl("Vergleichen", `${n1} isst ${fmt(x)}, ${n2} isst ${fmt(y)}.`), wl("Unterschied", "Ziehe die kleinere Menge von der größeren ab.", `${fmt(Math.max(x, y))} − ${fmt(Math.min(x, y))} = ${fmt(Math.abs(x - y))}`)]),
      ],
    };
  }
  if (level === 2) {
    const [p, q] = pick(rng, FRACS.filter(([, qq]) => qq >= 3));
    const part = p * randInt(rng, 1, Math.max(1, Math.floor(15 / p)));
    const X = (part * q) / p;
    const given = part;
    return {
      intro: [text(`Jemand denkt sich eine Zahl. ${wordOf(p, q)[0].toUpperCase()}${wordOf(p, q).slice(1)} dieser Zahl ${p === 1 ? "ist" : "sind"} ${fmt(given)}.`)],
      steps: [
        stp("Wie heißt die Zahl?", [text("Die Zahl ist ", ng(X, { width: 4, mistakes: [
          mi(given * p, "Das ist nur der Teil, nicht das Ganze.", "Du hast mit dem Zähler malgenommen. Gesucht ist aber das Ganze, aus dem der Teil kommt.", `Wenn du ${wordOf(p, q)} kennst, wie findest du dann ein einzelnes Teilstück und dann alle Teile?`, "Vom Teil auf das Ganze schließen.", "Richtung vertauscht", 0),
          ...(p > 1 ? [mi(given * q, `Du brauchst erst den ${p === 2 ? "einzelnen" : "einen"} Teil.`, `Du hast ${fmt(given)} mit dem Nenner malgenommen. Dabei ist ${wordOf(p, q)} aber ${p} Teile, nicht einer.`, `Wie groß ist ein Teil, wenn ${p} Teile zusammen ${fmt(given)} sind?`, "Erst einen Teil bestimmen.", "Teile verwechselt", 0)] : []),
          mi(given + q, "Hier wird multipliziert, nicht addiert.", "Du hast addiert. Ein Bruchteil und das Ganze hängen über Teilen und Malnehmen zusammen.", `Wie viele solche Teile gehören zum Ganzen?`, "Es wird malgenommen.", "addiert", 0),
        ] }), ".")],
        p === 1 ? `Wenn ein Teil ${fmt(given)} groß ist: Wie viele solche Teile braucht man fürs Ganze?` : `Wenn ${p} Teile zusammen ${fmt(given)} sind: Wie groß ist ein Teil? Wie viele Teile gehören zum Ganzen?`,
        p === 1 ? `Das Ganze besteht aus ${q} gleich großen Teilen. Wie groß ist es?` : `Wenn ${p} Teile zusammen ${fmt(given)} sind, wie groß ist dann 1 Teil?`,
        `${wordOf(p, q)[0].toUpperCase()}${wordOf(p, q).slice(1)} der Zahl ${p === 1 ? "ist" : "sind"} ${given}. Es gilt ${given} : ${p} · ${q} = ${X}.`,
        [wl("Ein Teil", p === 1 ? `${capOf(wordOf(p, q))} ist ein Teil: ${fmt(given)}.` : `${p} Teile zusammen sind ${fmt(given)}. Teile durch ${p}.`, p === 1 ? `ein Teil: ${fmt(given)}` : `${fmt(given)} : ${p} = ${fmt(given / p)}`), wl("Das Ganze", `Das Ganze hat ${q} Teile.`, `${fmt(given / p)} · ${q} = ${fmt(X)}`)]),
        stp(`Wie viel ${q - p === 1 ? "ist" : "sind"} ${wordOf(q - p, q)} dieser Zahl?`, [text("Das sind ", ng(X - given, { width: 4, mistakes: [
          mi(given, "Das ist der gegebene Teil.", `Das ist ${wordOf(p, q)}, nicht ${wordOf(q - p, q)}.`, "Ziehe den Teil vom Ganzen ab oder rechne mit dem anderen Bruchteil.", "Der Rest ist ein anderer Teil.", "falscher Teil", 1),
          mi(X, "Das ist das Ganze.", "Das ist die ganze Zahl, nicht nur ein Teil davon.", "Ziehe den gegebenen Teil vom Ganzen ab.", "Ein Teil fehlt.", "Ganzes genannt", 1),
        ] }), ".")],
          "Was fehlt dem gegebenen Teil bis zum Ganzen?",
          "Wie viel fehlt von dem gegebenen Teil bis zum Ganzen?",
          `${X} − ${given} = ${X - given}.`,
          [wl("Rest bestimmen", `${wordOf(q - p, q)[0].toUpperCase()}${wordOf(q - p, q).slice(1)} ${q - p === 1 ? "ist" : "sind"} das, was zum Ganzen fehlt.`, `${fmt(X)} − ${fmt(given)} = ${fmt(X - given)}`), wl("Probe", "Rechne mit dem Bruchteil nach.", `${fmt(X)} : ${q} · ${q - p} = ${fmt(X - given)}`)]),
      ],
    };
  }
  // Stufe 3: zwei Esser, der zweite isst einen Bruchteil vom Rest, am Ende bleiben L
  const found = retry(() => {
    const [p, q] = pick(rng, FRACS), [r, s] = pick(rng, FRACS);
    const X = randInt(rng, 2, 12) * 12;
    const eaten1 = (X / q) * p;
    if (!Number.isInteger(eaten1)) return null;
    const rest = X - eaten1;
    const eaten2 = (rest / s) * r;
    if (!Number.isInteger(eaten2)) return null;
    const left = rest - eaten2;
    return left >= 3 && eaten2 >= 1 && eaten1 >= 1 ? { p, q, r, s, X, rest, left } : null;
  });
  const { p, q, r, s, X, rest, left } = found;
  const w1 = wordOf(p, q), w2 = wordOf(r, s);
  const afterFrac = wordOf(s - r, s), restFrac = wordOf(q - p, q);
  return {
    intro: [text(`${n1} isst ${w1} der ${plural}. ${n2} isst ${w2} vom Rest. Danach bleiben ${fmt(left)} ${plural} übrig.`)],
    steps: [
      { ...stp(`Wie viele ${plural} waren noch da, bevor ${n2} gegessen hat?`,
        [text(`Vorher waren es `, ng(rest, { width: 4, mistakes: [
          mi(left + (left * r) / s, `Hier wurde ${wordOf(r, s)} falsch berechnet.`, `Du hast ${wordOf(r, s)} der übrigen ${plural} zu den übrigen hinzugerechnet. Dabei sind ${fmt(left)} schon ${afterFrac} von dem, was vorher da war, nicht ${wordOf(r, s)}.`, `Aus ${afterFrac} auf das Ganze schließen: ${fmt(left)} sind ${s - r} Teile.`, "Vom Rest auf das Ganze.", "falscher Bruch", 0),
          mi(left + left * r, "So rechnet man nicht zurück.", "Du hast dazugezählt, als wäre das Gegessene so viel wie der Rest mal ein Faktor. Die Verhältnisse stimmen aber nicht.", `${fmt(left)} sind ${s - r} von ${s} Teilen. Wie groß ist ein Teil?`, "Erst einen Teil bestimmen.", "falsch addiert", 0),
        ] }), ` ${plural}.`)],
        `${n2} isst ${w2} vom Rest. Welcher Bruchteil des Rests bleibt übrig?`,
        `Die ${fmt(left)} ${plural} sind ${afterFrac} des Rests. Wie viele sind ${wordOf(1, s)}?`,
        `${left} : ${s - r} · ${s} = ${rest}.`,
        [wl("Ein Teil", `${fmt(left)} sind ${s - r} von ${s} Teilen. Teile durch ${s - r}.`, `${fmt(left)} : ${s - r} = ${fmt(left / (s - r))}`), wl("Alle Teile", `Vorher waren es ${s} solche Teile.`, `${fmt(left / (s - r))} · ${s} = ${fmt(rest)}`)]), keyInstruction: `Wie viele ${plural} hatte ${n2}, bevor ${n2} gegessen hat?` },
      stp(`Bevor ${n2} aß, waren ${fmt(rest)} ${plural} da. Wie viele ${plural} gab es am Anfang?`,
        [text(`Am Anfang waren es `, ng(X, { width: 4, mistakes: [
          mi(X - rest, `Das ist, was ${n1} gegessen hat.`, `Du hast ausgerechnet, wie viel ${n1} gegessen hat. Gefragt ist, wie viele es am Anfang waren.`, `${fmt(rest)} sind ${q - p} von ${q} Teilen. Wie groß ist ein Teil?`, "Erst einen Teil bestimmen.", "falsch zurückgerechnet", 1),
          mi(rest * q, "Du musst durch die Anzahl der Teile teilen.", `Du hast mit dem Nenner malgenommen, ohne vorher durch ${q - p} zu teilen.`, `${fmt(rest)} sind ${q - p} Teile. Teile erst durch ${q - p}.`, "Erst durch den Zähler des Restes teilen.", "nicht geteilt", 1),
        ].filter((m) => m.value !== X) }), ` ${plural}.`)],
        `${n1} isst ${w1} von allen. Welcher Bruchteil von allen ist noch da?`,
        `Die ${fmt(rest)} ${plural} sind ${restFrac} aller ${plural}. Wie viele sind ${wordOf(1, q)}?`,
        `${rest} : ${q - p} · ${q} = ${X}.`,
        [wl("Ein Teil", `${fmt(rest)} sind ${q - p} von ${q} Teilen.`, `${fmt(rest)} : ${q - p} = ${fmt(rest / (q - p))}`), wl("Am Anfang", `Am Anfang waren es ${q} Teile.`, `${fmt(rest / (q - p))} · ${q} = ${fmt(X)}`)]),
    ],
  };
}

// ===========================================================================
// knobel-anteil-faerben: Anteile in Kästchen färben

function anteilFaerben(level: Level, rng: Rng): Draft {
  const rule = "Zuerst die Kästchen in gleich große Teile teilen, dann so viele Teile nehmen, wie der Zähler sagt.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => ({ count: v, message, why, next, short, tag, row, rule });
  const rectOf = (n: number): [number, number] => pick(rng, ([[6, 4], [4, 3], [5, 4], [6, 3], [6, 5], [6, 6], [8, 3], [8, 4], [9, 4], [6, 2], [8, 6]] as [number, number][]).filter(([c, r]) => c * r === n));
  const draw = (cols: number, rows: number, answer: number, mistakes: ReturnType<typeof mi>[]): Content => {
    const cells: Pt[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x, y]);
    return { t: "grid", cols, rows, polygons: [{ points: [[0, 0], [cols, 0], [cols, rows], [0, rows]] }], shade: { gap: "shade", answer, cells, mistakes: mistakes.filter((m, i, all) => m.count !== answer && m.count >= 0 && m.count <= cols * rows && all.findIndex((o) => o.count === m.count) === i) } };
  };
  if (level === 1) {
    const found = retry(() => {
      const n = pick(rng, [12, 18, 20, 24, 30, 36]);
      const f1 = pick(rng, FRACS), f2 = pick(rng, FRACS);
      if ((n * f1[0]) % f1[1] || (n * f2[0]) % f2[1]) return null;
      if (f1[0] === f2[0] && f1[1] === f2[1]) return null;
      return { n, f1, f2 };
    });
    const { n, f1, f2 } = found;
    const [cols, rows] = rectOf(found.n);
    const part = (f: [number, number]) => (n / f[1]) * f[0];
    const mk1 = (f: [number, number]) => stp(`Färbe ${wordOf(...f)} des Rechtecks.`,
      [draw(cols, rows, part(f), [
        mi(f[0], f[0] === 1 ? "Das ist nur 1 Kästchen." : `Das sind nur ${f[0]} Kästchen.`, "Du hast so viele Kästchen gefärbt, wie der Zähler sagt. Aber ein Teil besteht aus mehreren Kästchen.", `Teile die ${n} Kästchen erst in ${f[1]} gleich große Teile. Wie viele Kästchen hat ein Teil?`, "Ein Teil sind mehrere Kästchen.", "Zähler als Anzahl", 0),
        mi(n / f[1], `Das ist nur ein Teil von ${f[1]}.`, `Du hast einen Teil gefärbt. Der Bruch verlangt ${f[0]} Teile.`, `Wie viele Teile von ${f[1]} sollst du färben?`, "Alle verlangten Teile färben.", "ein Teil", 0),
        mi(n - part(f), "Das ist der Rest, nicht der gefragte Teil.", "Du hast den Teil gefärbt, der übrig bleibt. Gefragt ist der Bruchteil selbst.", "Färbe den Bruchteil und lass den Rest weiß.", "Der Bruchteil ist gefragt.", "Rest gefärbt", 0),
      ])],
      `Das Rechteck hat ${n} Kästchen. Teile sie in ${f[1]} gleich große Teile. Wie viele Kästchen sind ein Teil?`,
      `Ein Teil sind ${n} : ${f[1]} Kästchen. Wie viele Teile nimmst du?`,
      `${n} : ${f[1]} · ${f[0]} = ${part(f)}.`,
      [wl("Ein Teil", `Teile die Kästchen in ${f[1]} gleich große Teile.`, `${n} : ${f[1]} = ${n / f[1]}`), wl("Teile nehmen", `Färbe ${f[0]} solche Teile.`, `${n / f[1]} · ${f[0]} = ${part(f)}`)]);
    return { intro: [text(`Ein Rechteck besteht aus ${fmt(n)} Kästchen.`)], steps: [mk1(f1), mk1(f2)] };
  }
  if (level === 2) {
    const found = retry(() => {
      const n = pick(rng, [12, 24, 36, 48]);
      const [a, b] = pick(rng, [[[1, 2], [1, 4]], [[1, 3], [1, 6]], [[1, 4], [1, 6]], [[1, 2], [1, 3]], [[2, 3], [1, 6]], [[1, 2], [1, 6]], [[1, 4], [1, 3]], [[3, 4], [1, 6]]] as [[number, number], [number, number]][]);
      const k = (n * a[0]) / a[1] + (n * b[0]) / b[1];
      return Number.isInteger(k) && k < n ? { n, a, b, k, x: (n * a[0]) / a[1], y: (n * b[0]) / b[1] } : null;
    });
    const { n, a, b, k, x, y } = found;
    const [cols, rows] = rectOf(n);
    return {
      intro: [text(`Ein Rechteck besteht aus ${fmt(n)} Kästchen.`)],
      steps: [stp(`Färbe zusammen ${wordOf(...a)} und ${wordOf(...b)} des Rechtecks.`,
        [draw(cols, rows, k, [
          mi(x, `Das ist nur ${wordOf(...a)}.`, `Du hast nur den ersten Bruchteil gefärbt. Der zweite kommt noch dazu.`, `Wie viele Kästchen sind ${wordOf(...b)}? Färbe auch sie.`, "Beide Teile färben.", "einen Teil vergessen", 0),
          mi(y, `Das ist nur ${wordOf(...b)}.`, `Du hast nur den zweiten Bruchteil gefärbt. Der erste kommt noch dazu.`, `Wie viele Kästchen sind ${wordOf(...a)}? Färbe auch sie.`, "Beide Teile färben.", "einen Teil vergessen", 0),
          mi(a[0] + b[0], "Das sind nur so viele wie die Zähler.", "Du hast die Zähler zusammengezählt. Aber ein Teil besteht aus mehreren Kästchen.", "Wie viele Kästchen hat ein Teil, wenn du durch den Nenner teilst?", "Ein Teil sind mehrere Kästchen.", "Zähler addiert", 0),
        ])],
        `Rechne erst aus, wie viele Kästchen ${wordOf(...a)} sind, dann ${wordOf(...b)}. Addiere.`,
        `${capOf(wordOf(...a))} von ${n} Kästchen. Du rechnest ${n} : ${a[1]} · ${a[0]}. Rechne ebenso für den zweiten Bruchteil.`,
        `${x} + ${y} = ${k} Kästchen.`,
        [wl("Erster Bruchteil", `${capOf(wordOf(...a))} von ${n} Kästchen.`, `${n} : ${a[1]} · ${a[0]} = ${x}`), wl("Zweiter Bruchteil", `${capOf(wordOf(...b))} von ${n} Kästchen.`, `${n} : ${b[1]} · ${b[0]} = ${y}`), wl("Zusammen", "Beide Teile werden gefärbt.", `${x} + ${y} = ${k}`)])],
    };
  }
  // Stufe 3: Bruchteil eines Bruchteils
  const found = retry(() => {
    const n = pick(rng, [24, 36, 48]);
    const [a, b] = pick(rng, [[[3, 4], [1, 2]], [[2, 3], [1, 2]], [[3, 4], [1, 3]], [[2, 3], [3, 4]], [[1, 2], [1, 3]], [[3, 4], [2, 3]], [[1, 2], [1, 4]], [[5, 6], [1, 5]]] as [[number, number], [number, number]][]);
    const first = (n * a[0]) / a[1];
    const k = (first * b[0]) / b[1];
    return Number.isInteger(first) && Number.isInteger(k) && k >= 1 ? { n, a, b, first, k } : null;
  });
  const { n, a, b, first, k } = found;
  const [cols, rows] = rectOf(n);
  return {
    intro: [text(`Ein Rechteck besteht aus ${fmt(n)} Kästchen.`)],
    steps: [stp(`Färbe ${wordOf(...b)} von ${datOf(...a)} des Rechtecks.`,
      [draw(cols, rows, k, [
        mi(first, `Das ist schon ${wordOf(...a)} des Rechtecks.`, `Du hast ${wordOf(...a)} gefärbt, aber noch nicht davon ${wordOf(...b)} genommen.`, `Bestimme erst ${wordOf(...a)} und nimm davon ${wordOf(...b)}.`, "Davon noch einen Teil nehmen.", "nur den ersten Teil", 1),
        mi((n * b[0]) / b[1], `Das ist ${wordOf(...b)} des ganzen Rechtecks.`, `Du hast ${wordOf(...b)} vom ganzen Rechteck genommen. Gemeint ist ${wordOf(...b)} von ${datOf(...a)}.`, `Bestimme erst ${wordOf(...a)} des Rechtecks. Davon nimmst du dann ${wordOf(...b)}.`, "Vom Teil, nicht vom Ganzen.", "falsche Bezugsgröße", 1),
        mi(n - k, "Das ist der Rest.", "Du hast die Kästchen gefärbt, die nicht gemeint sind.", `Färbe ${wordOf(...b)} von ${datOf(...a)}, den Rest lass weiß.`, "Der gesuchte Teil ist gefragt.", "Rest gefärbt", 1),
      ])],
      `Berechne erst, wie viele Kästchen ${wordOf(...a)} des Rechtecks sind. Davon suchst du ${wordOf(...b)}.`,
      `${capOf(wordOf(...a))} von ${n} Kästchen. Du rechnest ${n} : ${a[1]} · ${a[0]}. Nimm davon ${wordOf(...b)}.`,
      `${n} : ${a[1]} · ${a[0]} = ${first}; ${first} : ${b[1]} · ${b[0]} = ${k}.`,
      [wl("Erster Bruchteil", `${capOf(wordOf(...a))} von ${n} Kästchen.`, `${n} : ${a[1]} · ${a[0]} = ${first}`), wl("Davon der zweite", `${capOf(wordOf(...b))} von ${first} Kästchen.`, `${first} : ${b[1]} · ${b[0]} = ${k}`), wl("Ergebnis", `Färbe ${k} Kästchen.`)])],
  };
}

// ===========================================================================
// knobel-dezimal-periode: Das Muster der Neuntel, Elftel und Siebtel

/** Ziffern von p/q nach dem Komma, durch schriftliche Division */
function digitsOfFraction(p: number, q: number, count: number): number[] {
  const out: number[] = [];
  let rem = p % q;
  for (let i = 0; i < count; i++) { rem *= 10; out.push(Math.floor(rem / q)); rem %= q; }
  return out;
}

function periode(level: Level, rng: Rng): Draft {
  const rule = "Bei einer periodischen Dezimalzahl wiederholt sich dieselbe Ziffernfolge immer wieder. Die Stelle bestimmst du über die Länge der Periode.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const first: [number, number] = level === 1 ? pick(rng, [[randInt(rng, 1, 8), 9], [randInt(rng, 1, 8), 9], [1, 3], [2, 3], [1, 6], [5, 6]] as [number, number][]) : level === 2 ? [randInt(rng, 1, 10), 11] : [randInt(rng, 1, 6), 7];
  const [k, q] = first;
  const pre = q === 6 ? 1 : 0;
  const period = level === 1 ? 1 : level === 2 ? 2 : 6;
  const digs = digitsOfFraction(k, q, 120);
  const periodDigits = digs.slice(pre, pre + period);
  const pos = level === 1 ? randInt(rng, 10, 60) : level === 2 ? randInt(rng, 11, 51) : randInt(rng, 20, 99);
  const answer = digs[pos - 1];
  const shownDigits = level === 1 ? 4 : level === 2 ? 6 : 6;
  const gaps: Inline[] = [frac(k, q), " = 0,"];
  for (let i = 0; i < shownDigits; i++) gaps.push(ng(digs[i], { width: 1, mistakes: (i >= pre + period || level >= 2) ? [i >= pre + period ? mi((digs[i] + 1) % 10, "Das passt nicht zum Muster.", "Die Ziffern wiederholen sich. Du hast eine Ziffer gewählt, die nicht in die Folge passt.", "Schau, welche Ziffern sich wiederholen, und setze sie fort.", "Die Folge wiederholt sich.", "Muster gebrochen", 0) : mi((digs[i] + 1) % 10, "Dein Rest war falsch.", "Die Ziffer hängt vom Rest der Division davor ab. Mit einem falschen Rest kommt eine falsche Ziffer heraus.", "Rechne den Rest nach der letzten Ziffer noch einmal.", "Der Rest bestimmt die Ziffer.", "Rest falsch", 0)] : [] }));
  gaps.push("…");
  const stepA = stp(`Schreibe den Bruch als Dezimalzahl. Gib die ersten ${shownDigits} Stellen nach dem Komma an.`, [text(...gaps)],
    `Teile ${k} durch ${q} schriftlich, Stelle für Stelle, und achte auf den Rest.`,
    level === 1 ? `Teile ${k} durch ${q}. Welche Ziffer kommt als erste, und was passiert mit dem Rest?` : `Teile ${k} durch ${q}: Welche Ziffern kommen nacheinander? Wann kehrt der Rest zurück?`,
    `${k}/${q} = 0,${digs.slice(0, shownDigits).join("")}…`,
    [wl("Schriftlich teilen", `Teile ${k} durch ${q}, hänge Nullen an und teile weiter.`, `${k} : ${q} = 0,${digs.slice(0, shownDigits).join("")}…`), wl("Wiederholung erkennen", level === 1 ? "Die Ziffer wiederholt sich immer wieder." : `Die Ziffernfolge ${periodDigits.join("")} wiederholt sich immer wieder.`)]);
  const lenGap = ng(period, { mistakes: [
    mi(period === 1 ? 2 : period - 1, "Zähle noch einmal die Ziffern, die sich wiederholen.", "Du hast zu wenige oder zu viele Ziffern in der Periode gezählt.", "Schreibe die Zahl mit vielen Stellen auf. Wann beginnt dieselbe Folge noch einmal?", "Die ganze Folge zählt.", "falsch gezählt", 1),
    mi(period * 2, "Das ist die Länge von zwei Wiederholungen.", "Du hast die Periode zweimal gezählt. Sie wird nur einmal gezählt.", "Zähle nur eine Wiederholung der Ziffernfolge.", "Nur eine Wiederholung zählen.", "zu lang", 1),
  ].filter((m) => m.value > 0 && m.value !== period) });
  const stepB = stp(`Welche Ziffer steht an der ${pos}. Stelle nach dem Komma?`,
    [text(`Die ${pos}. Stelle ist die Ziffer `, ng(answer, { width: 1, mistakes: [
      mi(digs[pos], "Das ist die nächste Stelle.", "Du bist eine Stelle zu weit gegangen. Die Stelle zählt nach dem Komma ab der ersten Ziffer.", "Prüfe noch einmal, wo bei dir die erste Ziffer nach dem Komma steht.", "Genau abzählen.", "verzählt", 1),
      mi(digs[pos - 2], "Das ist die Stelle davor.", "Du bist eine Stelle zu früh stehen geblieben.", "Zähle die Stellen noch einmal ab der ersten Ziffer nach dem Komma.", "Genau abzählen.", "verzählt", 1),
      mi(digs[0], "Das ist die erste Ziffer.", "Du hast die erste Ziffer genommen. Je nach Stelle steht eine andere Ziffer der Periode dort.", "Wie viele volle Wiederholungen passen bis zu dieser Stelle? Was bleibt übrig?", "Die Stelle in der Periode bestimmen.", "erste Ziffer", 1),
    ].filter((m) => m.value !== answer) }), ".")],
    level === 1 ? "Welche Ziffer wiederholt sich immer wieder? Ab welcher Stelle?" : `Die Folge ${periodDigits.join("")} wiederholt sich immer wieder. Wie oft passt sie in ${pos} Stellen?`,
    level === 1 ? "Ab einer bestimmten Stelle steht überall dieselbe Ziffer." : `Teile ${pos} durch ${period} mit Rest. Der Rest sagt, die wievielte Ziffer der Folge es ist.`,
    level === 1 ? `${pre ? "Ab der 2. Stelle" : "An jeder Stelle"} steht die Ziffer ${answer}.` : `${pos} : ${period} = ${Math.floor(pos / period)} Rest ${pos % period}; die Ziffer ist ${answer}.`,
    [wl("Periode", level === 1 ? "Die Periode besteht aus einer Ziffer." : `Die Periode ist ${periodDigits.join("")}, sie hat ${period} Ziffern.`), wl("Stelle bestimmen", level === 1 ? (pre ? "Ab der 2. Stelle steht überall dieselbe Ziffer." : "An jeder Stelle steht dieselbe Ziffer.") : `Teile die Stelle durch ${period} mit Rest. ${pos % period === 0 ? "Bei Rest 0 ist es die letzte Ziffer der Periode." : `Bei Rest ${pos % period} ist es die ${pos % period}. Ziffer der Periode.`}`, ...(level === 1 ? [] : [`${pos} : ${period} = ${Math.floor(pos / period)} Rest ${pos % period}`]), `Ziffer ${answer}`)]);
  void shuffle;
  const stepLen = stp("Wie viele Ziffern hat die Periode dieser Dezimalzahl?", [text("Die Periode hat ", lenGap, period === 1 ? " Ziffer." : " Ziffern.")],
    "Welche Ziffern wiederholen sich? Zähle sie.",
    "Beginne bei der ersten Ziffer. Wann taucht dieselbe Ziffernfolge noch einmal auf?",
    `Die Periode ${periodDigits.join("")} hat ${period} ${period === 1 ? "Ziffer" : "Ziffern"}.`,
    [wl("Periode suchen", "Die Periode ist die Ziffernfolge, die sich immer wiederholt.", periodDigits.join("")), wl("Länge", "Zähle die Ziffern der Folge.", `${period}`)]);
  return { intro: [text("Manche Brüche haben als Dezimalzahl unendlich viele Stellen. Die Ziffern, die sich immer wiederholen, heißen Periode.")], steps: level === 3 ? [stepA, stepLen, stepB] : [stepA, stepB] };
}

export const knobelK5Kap7Blocks: BlockDef[] = [
  block("knobel-dezimal-dazwischen", ALL, dazwischen),
  block("knobel-dezimal-quadrat", ALL, dezimalQuadrat),
  block("knobel-anteil-bonbons", ALL, bonbons),
  block("knobel-anteil-faerben", ALL, anteilFaerben),
  block("knobel-dezimal-periode", ALL, periode),
];
