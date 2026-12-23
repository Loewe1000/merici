// Klasse 5 · Kapitel 7 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Brüchen und Dezimalzahlen.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Dazwischen gibt es immer noch eine, das magische Dezimalquadrat, Bruchteile rückwärts,
// Anteile färben, das Muster der Perioden. Alles prüft die App selbst (offene Antworten über eine Bedingung, sonst feste Zahlen).

import type { BlockDef, Content, Inline, Level, Pt, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, guessStep, mk, ng, pick, randInt, retry, sample, shuffle, stp, table, text, wl } from "./util-knobel5";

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
  const ray: Content = { t: "numberline", line: { start: lo, end: hi, step: unit / 10, labelEvery: unit } };
  const step1 = stp(`Nenne drei verschiedene Dezimalzahlen ${between}.`,
    [ray, text("Die erste Zahl ist ", field(sorted[0]), "."), text("Die zweite Zahl ist ", field(sorted[1]), "."), text("Die dritte Zahl ist ", field(sorted[2]), ".")],
    "Zwischen den Strichen mit Zahlen liegen noch kleine Striche. Was bedeuten sie?",
    `Hänge an ${lowerShown} eine weitere Stelle an.`,
    `Zum Beispiel ${sorted.map(fmt).join(", ")}.`,
    [wl("Eine Stelle mehr", `Wenn du an ${lowerShown} eine weitere Stelle anhängst, ergeben sich Zahlen dazwischen.`), wl("Beispiele", "Alle Zahlen größer als die kleinere und kleiner als die größere Grenze passen.", sorted.map(fmt).join("; "))]);
  const steps = [step1];
  const duel = (mine: number, lead: string) => {
    const shown = fmt(mine);
    const digits = String(mine).split(".")[1]?.length ?? 0;
    const bigger = Number((mine + 5 / 10 ** (digits + 1)).toFixed(digits + 1));
    return stp(`${lead} Ich sage ${shown}. Nenne eine größere Zahl, die noch kleiner als ${upperShown} ist.`,
      [text("Meine Zahl ist ", ng(bigger, { width: 9, decimal: true, accept: `x > ${mine} and x < ${hi}`, acceptMessage: `Diese Zahl liegt nicht zwischen ${shown} und ${upperShown}.`, mistakes: [
        mi(mine, "Das ist meine Zahl.", "Du sollst sie übertreffen.", "Hänge an meine Zahl eine Ziffer an.", "Größer als meine.", "gleich", 0),
        mi(hi, `${upperShown} ist die Grenze.`, "Die Grenze selbst zählt nicht.", "Bleibe darunter und hänge eine Ziffer an.", "Die Grenze zählt nicht.", "Grenze genannt", 0),
      ] }), ".")],
      "Hänge hinten noch eine Ziffer an meine Zahl an.",
      "Eine angehängte Ziffer, die nicht null ist, macht die Zahl ein bisschen größer.",
      `Zum Beispiel ${fmt(bigger)}.`,
      [wl("Anhängen", "Hänge an meine Zahl eine Ziffer an.", fmt(bigger)), wl("Prüfen", "Die neue Zahl ist größer als meine und kleiner als die Grenze.", `${shown} < ${fmt(bigger)} < ${upperShown}`)]);
  };
  if (level === 1) {
    steps.unshift(guessStep(`Wie viele Dezimalzahlen liegen zwischen ${lowerShown} und ${upperShown}? Schätze zuerst.`, [], ["keine", "genau neun", "mehr als neun"], 2));
  }
  steps.push(duel(Number((hi - unit / 10).toFixed(places + 1)), "Zahlenduell!"));
  if (level === 3) {
    const bound = upperShown;
    const right = "Nein. Zu jeder Zahl darunter gibt es eine größere Zahl, die auch noch darunter liegt.";
    steps.push(duel(Number((hi - unit / 100).toFixed(places + 2)), "Ich gebe nicht auf."));
    const fb = (message: string, why: string, next: string, short: string, tag: string) => ({ message, why, next, short, row: 0, tag, rule });
    steps.push(stp(`Kann jemand in diesem Duell eine größte Zahl unter ${bound} nennen?`, [choiceK(rng, right, [
      { text: "Ja. Wer genug Neunen schreibt, erreicht die Zahl, nach der direkt die Grenze kommt.", fb: fb("Man kommt nie ans Ende.", "An viele Neunen kannst du immer noch eine Neun hängen.", "Hänge an deine längste Zahl noch eine Neun an.", "Es gibt immer eine größere.", "letzte Neun") },
      { text: "Nein. Darunter liegen nur sehr viele Zahlen, und darum dauert das Suchen zu lange.", fb: fb("Zeit ist nicht das Problem.", "Auch mit unendlich viel Zeit gäbe es keine größte.", "Zeige, wie man jede genannte Zahl übertrifft.", "Jede Zahl lässt sich übertreffen.", "nur zu viele") },
    ])],
      "Nimm irgendeine Zahl darunter. Kannst du sie übertreffen?",
      "Denk an das Duell: Was hast du mit meiner Zahl gemacht?",
      right,
      [wl("Immer noch eine", "Jede Zahl unter der Grenze kann man mit einer weiteren Ziffer übertreffen."), wl("Folgerung", "Darum gibt es keine größte Zahl darunter.")]));
  }
  return { intro: [text("Zwischen zwei Zahlen ist scheinbar kein Platz mehr. Oder doch?")], steps };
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
  const givenCount = level === 1 ? 4 : level === 2 ? 3 : 2;
  const matches = (given: [number, number][]) => variants.filter((v) => given.every(([r, c]) => v[r][c] === target[r][c])).length;
  const given = retry(() => {
    const cells: [number, number][] = [];
    const all: [number, number][] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) all.push([r, c]);
    const chosen = sample(rng, all, givenCount) as [number, number][];
    cells.push(...chosen);
    return matches(cells) === 1 && !cells.some(([r, c]) => r === 1 && c === 1) ? cells : null;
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
  const cardRow: Content = { t: "table", rows: [values.map((v) => [fmt(v)])] };
  const step1 = stp("Diese neun Zahlen kommen in ein Quadrat mit drei Zeilen und drei Spalten. Jede Zeile, Spalte und Diagonale hat dieselbe Summe. Wie groß ist sie?",
    [cardRow, text("Die Summe ist ", sumGap, ".")],
    "Addiere alle neun Zahlen. Auf wie viele Zeilen verteilt sich die Gesamtsumme?",
    `Die Zahlen ergeben zusammen ${fmt(total)}. Teile durch die Zahl der Zeilen.`,
    `${fmt(total)} : 3 = ${fmt(S)}.`,
    [wl("Alle Zahlen addieren", "Zähle alle neun Zahlen zusammen.", `${values.map(fmt).join(" + ")} = ${fmt(total)}`), wl("Auf drei Zeilen verteilen", "Jede der drei Zeilen hat dieselbe Summe.", `${fmt(total)} : 3 = ${fmt(S)}`)]);
  const rows = target.map((row, r) => row.map((k, c) => (isGiven(r, c) ? [fmt(val(k))] : [ng(val(k), { width: 5, mistakes: [
    mi(r3(val(k) + d), "Prüfe die Summe der Zeile und der Spalte.", `Mit dieser Zahl stimmt die Summe der Zeile oder der Spalte nicht, die dein Quadrat verlangt (${fmt(S)}).`, "Berechne die Summe der Zeile ohne dieses Feld und ziehe sie von der magischen Summe ab.", "Summe von Zeile und Spalte prüfen.", "Summe stimmt nicht", 1),
    mi(r3(val(k) - d), "Prüfe die Summe der Zeile und der Spalte.", `Mit dieser Zahl stimmt die Summe der Zeile oder der Spalte nicht, die dein Quadrat verlangt (${fmt(S)}).`, "Berechne die Summe der Zeile ohne dieses Feld und ziehe sie von der magischen Summe ab.", "Summe von Zeile und Spalte prüfen.", "Summe stimmt nicht", 1),
  ] })])));
  const mid = val(5);
  const stepMid = stp("Welche Zahl muss in die Mitte? Überlege, bevor du das Quadrat füllst.",
    [cardRow, text("In die Mitte kommt ", ng(mid, { width: 5, mistakes: [
      mi(val(1), "Die kleinste passt nicht in die Mitte.", "Durch die Mitte gehen vier Linien. Mit der kleinsten Zahl fehlt zweimal zu viel.", "Teile die Zahlen in Paare, die gleich viel ergeben. Welche bleibt übrig?", "Die Mitte bleibt übrig.", "kleinste", 0),
      mi(val(9), "Die größte passt nicht in die Mitte.", "Durch die Mitte gehen vier Linien. Die größte Zahl bräuchte sehr kleine Partner.", "Teile die Zahlen in Paare, die gleich viel ergeben. Welche bleibt übrig?", "Die Mitte bleibt übrig.", "größte", 0),
      mi(val(4), "Daneben liegt die richtige.", "Mit dieser Zahl passen die Paare in den vier Linien nicht.", "Ordne die Zahlen und paare die kleinste mit der größten.", "Knapp daneben.", "Nachbar", 0),
    ] }), ".")],
    "Ordne die Zahlen der Größe nach. Paare die kleinste mit der größten.",
    "Vier Paare ergeben gleich viel. Eine Zahl bleibt allein.",
    `In die Mitte kommt ${fmt(mid)}.`,
    [wl("Paare", "Kleinste und größte Zahl bilden ein Paar, dann die nächsten.", `${fmt(val(1))} + ${fmt(val(9))} = ${fmt(r3(val(1) + val(9)))}`), wl("Mitte", "Vier Linien gehen durch die Mitte, jede mit einem Paar. Übrig bleibt die mittlere Zahl.", `${fmt(S)} : 3 = ${fmt(mid)}`)]);
  const step2 = stp(`Ergänze das Quadrat mit den Zahlen ${list}. Jede Zahl kommt genau einmal vor. Jede Zeile, Spalte und Diagonale hat die Summe ${fmt(S)}.`,
    [table(null, rows)],
    oneGap ? `Suche eine Zeile, Spalte oder Diagonale, in der nur eine Zahl fehlt. Ziehe die beiden bekannten Zahlen von ${fmt(S)} ab.` : isGiven(1, 1) ? "Die Mitte steht schon da. Sieh dir die Linien durch die Mitte an, auf denen noch eine weitere Zahl steht." : "Welches Feld liegt auf den meisten Linien? Beginne mit diesem Feld.",
    isGiven(1, 1) ? `Die Mitte liegt auf vier Linien. Wie viel müssen die beiden anderen Zahlen auf jeder dieser Linien zusammen ergeben, damit die Summe ${fmt(S)} ist?` : `Die Mitte liegt auf vier Linien. Welche Zahl muss dort stehen, wenn jede Linie die Summe ${fmt(S)} hat?`,
    target.map((row) => row.map((k) => fmt(val(k))).join(" ")).join(" / ") + ".",
    [wl("Mitte und Ecken", `Die Mitte liegt auf vier Linien. Sie ist ${fmt(S)} : 3 = ${fmt(val(5))}. Zeilen und Spalten ergänzt du, indem du die bekannten Zahlen von ${fmt(S)} abziehst.`), wl("Zeilen prüfen", "So sieht das fertige Quadrat in jeder Zeile aus.", ...target.map((row) => `${row.map((k) => fmt(val(k))).join(" + ")} = ${fmt(S)}`))]);
  return { intro: [text("Magische Quadrate gibt es auch mit Dezimalzahlen. Jede Zahl wird genau einmal benutzt.")], steps: [step1, stepMid, step2] };
}

// ===========================================================================
// knobel-anteil-bonbons: Die Pflaumendiebe (Bruchteile vom Rest, rückwärts)

const KIDS = ["Mia", "Ben", "Lea", "Tom", "Ida", "Noah", "Ella", "Paul"];
const PART: Record<string, string> = { "1/2": "die Hälfte", "1/3": "ein Drittel", "1/4": "ein Viertel", "1/5": "ein Fünftel", "2/3": "zwei Drittel" };
const partWord = ([p, q]: [number, number]) => PART[`${p}/${q}`];

function plums(n: number): Content {
  const cols = 8;
  return { t: "grid", cols, rows: Math.ceil(n / cols), filled: Array.from({ length: n }, (_, i) => [i % cols, Math.floor(i / cols)] as Pt), caption: "So viele Pflaumen liegen am Ende noch im Korb." };
}

function bonbons(level: Level, rng: Rng): Draft {
  const rule = "Rechne rückwärts: Vom letzten Rest schließt du auf das, was vor diesem Dieb im Korb lag.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const basket = "Nachts schleichen Pflaumendiebe zum Korb. Jeder nimmt nur von dem, was gerade noch darin liegt.";

  if (level === 1) {
    const [na, nb] = sample(rng, KIDS, 2);
    const found = retry(() => {
      const [f1, f2] = pick(rng, [[[1, 2], [1, 2]], [[1, 3], [1, 2]], [[1, 4], [1, 3]], [[1, 4], [2, 3]], [[1, 5], [1, 2]], [[1, 3], [1, 3]]] as [[number, number], [number, number]][]);
      const S = randInt(rng, 6, 48);
      const t1 = (S * f1[0]) / f1[1];
      const t2 = ((S - t1) * f2[0]) / f2[1];
      const R = S - t1 - t2;
      return Number.isInteger(t1) && Number.isInteger(t2) && R >= 3 && R <= 24 ? { f1, f2, S, t1, t2, R } : null;
    });
    const { f1, f2, S, t1, t2, R } = found;
    const story = `${basket} ${na} nimmt ${partWord(f1)}. Danach nimmt ${nb} ${partWord(f2)} vom Rest. Jetzt sind noch ${R} Pflaumen da.`;
    const before2 = S - t1;
    const step0 = guessStep("Wer hat wohl mehr Pflaumen erwischt?", [plums(R)], [na, nb, "beide gleich viele"], t1 > t2 ? 0 : t1 < t2 ? 1 : 2);
    const step1 = stp("Wie viele Pflaumen lagen am Anfang im Korb?",
      [plums(R), text("Am Anfang waren es ", ng(S, { width: 4, mistakes: [
        mi(S - R, "So viele haben die Diebe genommen.", "Gesucht ist der ganze Korb vor dem ersten Dieb.", "Zähle den Rest dazu.", "Der Rest fehlt.", "nur genommen", 1),
        mi(2 * R, "Verdoppeln reicht hier nicht.", "Die Diebe lassen nicht immer die Hälfte übrig.", "Überlege, welcher Teil nach jedem Dieb übrig bleibt.", "Der Teil zählt.", "verdoppelt", 1),
        mi(before2, `So viele lagen vor ${nb} im Korb.`, `Du bist nur einen Dieb zurückgegangen.`, `Gehe auch ${na}s Griff zurück.`, "Ein Dieb fehlt noch.", "ein Schritt", 0),
        mi(R * f1[1] * f2[1], "Du hast nur mit den Nennern malgenommen.", "Der Rest ist nicht der genommene Teil, sondern der übrige.", "Überlege, welcher Teil nach jedem Dieb übrig bleibt.", "Der Rest zählt.", "Nenner malgenommen", 1),
        mi(R + f1[1] + f2[1], "Addieren der Nenner hilft nicht.", "Die Diebe nehmen Anteile, keine festen Anzahlen.", "Überlege, welcher Teil nach jedem Dieb übrig bleibt.", "Anteile, nicht Stück.", "addiert", 1),
      ] }), " Pflaumen.")],
      `Welcher Teil bleibt nach ${nb}s Griff vom Korb übrig?`,
      `Fange beim Ende an. Die ${R} Pflaumen sind nur ein Teil von dem, was ${nb} vorfand.`,
      `${S} Pflaumen.`,
      [wl(`Vor ${nb}`, `${nb} lässt ${f2[1] - f2[0]} von ${f2[1]} Teilen übrig.`, `${R} : ${f2[1] - f2[0]} · ${f2[1]} = ${before2}`), wl(`Vor ${na}`, `${na} lässt ${f1[1] - f1[0]} von ${f1[1]} Teilen übrig.`, `${before2} : ${f1[1] - f1[0]} · ${f1[1]} = ${S}`)]);
    const step2 = stp("Und wie viele hat jeder genommen? Prüfe deine Vermutung.",
      [text(`${na} nahm `, ng(t1, { width: 4, mistakes: [
        mi(t2, `Das ist ${nb}s Anteil.`, "Du hast die beiden vertauscht.", `Rechne ${partWord(f1)} vom ganzen Korb.`, "Vom ganzen Korb.", "vertauscht", 0),
      ] }), ` Pflaumen, ${nb} nahm `, ng(t2, { width: 4, mistakes: [
        ...((S * f2[0]) % f2[1] === 0 ? [mi((S * f2[0]) / f2[1], "Das wäre ein Teil vom ganzen Korb.", `${nb} sieht nur noch den Rest.`, `Rechne ${partWord(f2)} von dem, was nach ${na} übrig war.`, "Vom Rest.", "vom Ganzen", 1)] : []),
        mi(S - t1, "So viele lagen noch im Korb.", `${nb} nimmt nur einen Teil davon.`, `Nimm ${partWord(f2)} vom Rest.`, "Nur ein Teil.", "ganzer Rest", 1),
      ] }), " Pflaumen.")],
      `${nb} rechnet vom Rest, nicht vom ganzen Korb.`,
      "Rechne für jeden den Anteil von dem, was er vorfand.",
      `${na}: ${t1}, ${nb}: ${t2}.`,
      [wl(na, `${na} nimmt vom ganzen Korb.`, `${S} : ${f1[1]} · ${f1[0]} = ${t1}`), wl(nb, `${nb} nimmt vom Rest.`, `${before2} : ${f2[1]} · ${f2[0]} = ${t2}`)]);
    return { intro: [text(story)], steps: [step0, step1, step2] };
  }

  const names = sample(rng, KIDS, 3);
  if (level === 2) {
    const k = randInt(rng, 1, 5);
    const R = 8 * k, S = 27 * k;
    const takes = [9 * k, 6 * k, 4 * k];
    const step0 = guessStep(`Alle drei nehmen ein Drittel. Wer bekommt am meisten?`, [], [names[0], names[2], "alle gleich viel"], 0);
    const step1 = stp(`Am Ende sind ${R} Pflaumen übrig. Wie viele lagen am Anfang im Korb?`,
      [text("Am Anfang waren es ", ng(S, { width: 4, mistakes: [
        mi(2 * R, "Du hast nur die Hälfte dazugerechnet.", "Ein Dieb lässt zwei Drittel übrig. Zu den zwei Teilen fehlt ein dritter.", "Teile den Rest durch die Zahl der übrigen Teile.", "Zwei Drittel bleiben.", "falscher Teil", 0),
        mi(3 * R, "So einfach verdreifacht sich nichts.", "Die Diebe nehmen nacheinander, jeder vom neuen Rest.", "Gehe Dieb für Dieb rückwärts.", "Dieb für Dieb.", "verdreifacht", 0),
        mi((R * 9) / 4, "Du bist nur zwei Diebe zurückgegangen.", "Es waren drei Diebe.", "Gehe noch einen Schritt zurück.", "Ein Dieb fehlt.", "zwei Schritte", 0),
      ] }), " Pflaumen.")],
      "Nach jedem Dieb sind zwei von drei Teilen übrig.",
      "Halbiere den Rest und du hast einen Teil. Drei Teile waren es vorher.",
      `${S} Pflaumen.`,
      [wl(`Vor ${names[2]}`, "Zwei von drei Teilen sind übrig.", `${R} : 2 · 3 = ${12 * k}`), wl(`Vor ${names[1]}`, "Genauso einen Schritt zurück.", `${12 * k} : 2 · 3 = ${18 * k}`), wl(`Vor ${names[0]}`, "Und noch einen Schritt.", `${18 * k} : 2 · 3 = ${S}`)]);
    const step2 = stp("Wie viele Pflaumen hat jeder genommen? Prüfe deine Vermutung.",
      [table(["Dieb", "Pflaumen"], takes.map((t, i) => [[names[i]], [ng(t, { width: 4, mistakes: i === 0 ? [mi(takes[2], "Das ist der kleinste Anteil.", "Der erste findet den vollen Korb.", "Nimm ein Drittel vom ganzen Korb.", "Voller Korb.", "vertauscht", 0)] : [mi(takes[0], `So viel nahm nur ${names[0]}.`, "Später liegt weniger im Korb.", "Nimm ein Drittel vom neuen Rest.", "Vom Rest.", "vom Ganzen", i)] })]]))],
      "Jeder nimmt ein Drittel von dem, was er findet.",
      "Ziehe nach jedem Dieb seinen Anteil ab, bevor du weiterrechnest.",
      takes.map((t, i) => `${names[i]}: ${t}`).join(", ") + ".",
      [wl(names[0], "Ein Drittel vom ganzen Korb.", `${S} : 3 = ${takes[0]}`), wl(names[1], "Ein Drittel vom Rest.", `${18 * k} : 3 = ${takes[1]}`), wl(names[2], "Ein Drittel vom neuen Rest.", `${12 * k} : 3 = ${takes[2]}`)]);
    return { intro: [text(`${basket} Nacheinander kommen ${names[0]}, ${names[1]} und ${names[2]}. Jeder nimmt ein Drittel.`)], steps: [step0, step1, step2] };
  }

  const c = pick(rng, [1, 2]);
  const R = randInt(rng, 1, 6);
  const back = (x: number) => 2 * (x + c);
  const v2 = back(R), v1 = back(v2), S = back(v1);
  const zero = back(back(back(0)));
  const extra = c === 1 ? "und eine Pflaume mehr" : "und zwei Pflaumen mehr";
  const step1 = stp(`Nach ${names[2]} ${R === 1 ? "liegt noch 1 Pflaume" : `liegen noch ${R} Pflaumen`} im Korb. Wie viele waren es am Anfang?`,
    [text("Am Anfang waren es ", ng(S, { width: 4, mistakes: [
      mi(2 * (2 * (2 * R)) + c, "Die Extrapflaumen kommen bei jedem Dieb dazu.", "Du hast nur einmal etwas dazugezählt.", "Zähle bei jedem Dieb die Extrapflaumen dazu und verdopple dann.", "Bei jedem Dieb.", "einmal gezählt", 0),
      mi(8 * R, "Du hast die Extrapflaumen vergessen.", "Jeder Dieb nimmt mehr als die Hälfte.", "Addiere vor dem Verdoppeln die Extrapflaumen.", "Extra zählt.", "nur verdoppelt", 0),
      mi(v1, "Du bist nur zwei Diebe zurückgegangen.", "Es waren drei Diebe.", "Gehe noch einen Schritt zurück.", "Ein Dieb fehlt.", "zwei Schritte", 0),
      mi(2 * (2 * (2 * R - c) - c) - c, "Die Extrapflaumen wurden weggenommen.", "Rückwärts kommen sie wieder dazu.", "Addiere sie, bevor du verdoppelst.", "Rückwärts heißt dazu.", "abgezogen", 0),
    ] }), " Pflaumen.")],
    "Geh rückwärts. Was lag vor dem letzten Dieb im Korb?",
    "Lege die Extrapflaumen zurück. Dann ist die Hälfte übrig. Verdopple.",
    `${S} Pflaumen.`,
    [wl(`Vor ${names[2]}`, "Extra zurücklegen, dann verdoppeln.", `(${R} + ${c}) · 2 = ${v2}`), wl(`Vor ${names[1]}`, "Genauso noch einmal.", `(${v2} + ${c}) · 2 = ${v1}`), wl(`Vor ${names[0]}`, "Und ein letztes Mal.", `(${v1} + ${c}) · 2 = ${S}`)]);
  const step2 = stp("Wie viele müssten am Anfang im Korb liegen, damit er nach allen dreien genau leer ist?",
    [text("Dann müssten es ", ng(zero, { width: 4, mistakes: [
      mi(S - R, "Einfach den Rest abziehen geht nicht.", "Weniger Pflaumen am Anfang verändern auch die Anteile.", "Rechne wieder rückwärts, diesmal mit dem leeren Korb.", "Neu rückwärts rechnen.", "abgezogen", 0),
      mi(back(back(0)), "Das reicht nur für zwei Diebe.", "Es kommen drei.", "Gehe noch einen Schritt zurück.", "Ein Dieb fehlt.", "zwei Schritte", 0),
      mi(3 * c, "Die Hälfte gehört auch dazu.", "Jeder nimmt die Hälfte und noch etwas.", "Rechne rückwärts von null.", "Hälfte mitrechnen.", "nur Extra", 0),
    ] }), " Pflaumen sein.")],
    "Nutze denselben Weg. Was ist am Ende übrig?",
    "Starte bei null und gehe drei Diebe zurück.",
    `${zero} Pflaumen.`,
    [wl("Letzter Dieb", "Er findet so viel, dass nach seinem Griff nichts bleibt.", `(0 + ${c}) · 2 = ${back(0)}`), wl("Die anderen", "Noch zweimal rückwärts.", `(${back(0)} + ${c}) · 2 = ${back(back(0))}`, `(${back(back(0))} + ${c}) · 2 = ${zero}`)]);
  return { intro: [text(`${basket} Nacheinander kommen ${names[0]}, ${names[1]} und ${names[2]}. Jeder nimmt die Hälfte ${extra}.`)], steps: [step1, step2] };
}

// ===========================================================================
// knobel-anteil-faerben: Welcher Anteil ist das wirklich?

/** Figuren im Quadrat 4 · 4: gefärbte Vielecke; Anteil = sixteenths / 16 */
interface Shape { polys: Pt[][]; s: number; how: string }
const HALF: Shape[] = [
  { polys: [[[0, 0], [4, 0], [4, 4]]], s: 8, how: "Die Diagonale teilt das Quadrat in zwei gleiche Dreiecke." },
  { polys: [[[2, 0], [4, 2], [2, 4], [0, 2]]], s: 8, how: "Außen liegen vier kleine Dreiecke, die zusammen so groß wie die Mitte sind." },
  { polys: [[[0, 4], [4, 4], [1, 0]]], s: 8, how: "Das Dreieck hat die ganze Grundseite und die ganze Höhe. Das ist die Hälfte." },
  { polys: [[[0, 0], [4, 0], [2, 2]], [[0, 4], [4, 4], [2, 2]]], s: 8, how: "Zwei von vier gleich großen Dreiecken sind gefärbt." },
  { polys: [[[0, 0], [4, 2], [0, 4]]], s: 8, how: "Grundseite und Höhe sind so lang wie die Quadratseite." },
];
const NOT_HALF: Shape[] = [
  { polys: [[[0, 4], [4, 4], [2, 2]]], s: 4, how: "Es ist eines von vier gleich großen Dreiecken." },
  { polys: [[[0, 0], [3, 0], [3, 3], [0, 3]]], s: 9, how: "Es sind neun von sechzehn Kästchen." },
  { polys: [[[0, 4], [4, 4], [2, 1]]], s: 6, how: "Die Höhe des Dreiecks ist nur drei Kästchen." },
  { polys: [[[0, 0], [4, 2], [4, 4], [0, 4]]], s: 12, how: "Nur das Dreieck oben rechts fehlt. Es ist ein Viertel." },
];
const TRICKY: Shape[] = [
  { polys: [[[0, 0], [4, 2], [2, 4]]], s: 6, how: "Vom Quadrat gehen drei Ecken-Dreiecke ab: 4, 4 und 2 Kästchen." },
  { polys: [[[2, 0], [4, 2], [0, 4]]], s: 6, how: "Vom Quadrat gehen die Ecken-Dreiecke außen ab." },
  { polys: [[[1, 0], [4, 1], [3, 4], [0, 3]]], s: 10, how: "Vom Quadrat gehen vier gleiche Dreiecke mit je anderthalb Kästchen ab." },
  { polys: [[[2, 0], [3, 2], [2, 4], [1, 2]]], s: 4, how: "Die Raute besteht aus vier Dreiecken mit je einem Kästchen Fläche." },
  { polys: [[[1, 0], [3, 0], [4, 1], [4, 3], [3, 4], [1, 4], [0, 3], [0, 1]]], s: 14, how: "Vier kleine Eckdreiecke mit je einem halben Kästchen fehlen." },
  { polys: [[[0, 0], [4, 1], [4, 4], [1, 4]]], s: 12, how: "Zwei Dreiecke mit je zwei Kästchen fehlen." },
];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const reduced = (s: number): [number, number] => [s / gcd(s, 16), 16 / gcd(s, 16)];
const shapePic = (sh: Shape): Content => ({ t: "figure", width: 4, height: 4, grid: true, items: [{ k: "polygon", points: [[0, 0], [4, 0], [4, 4], [0, 4]] }, ...sh.polys.map((points) => ({ k: "polygon" as const, points, fill: true }))] });
/** Spiegelungen und Drehungen, damit die Bilder wechseln */
function turn(rng: Rng, sh: Shape): Shape {
  const t = randInt(rng, 0, 3), m = rng() < 0.5;
  const one = ([x, y]: Pt): Pt => {
    let p: Pt = [m ? 4 - x : x, y];
    for (let i = 0; i < t; i++) p = [4 - p[1], p[0]];
    return p;
  };
  return { ...sh, polys: sh.polys.map((q) => q.map(one)) };
}

function anteilFaerben(level: Level, rng: Rng): Draft {
  const rule = "Zähle ganze und halbe Kästchen. Oder ziehe die weißen Stücke vom ganzen Quadrat ab.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });

  const fracStep = (sh: Shape, lead: string) => {
    const [num, den] = reduced(sh.s);
    const pic = shapePic(sh);
    return stp(lead,
      [pic, text("Gefärbt ist ", { frac: { num: ng(num, { width: 2, mistakes: [
        mi(16 - sh.s, "Das zählt die weißen Kästchen.", "Gefragt ist der gefärbte Teil.", "Zähle die gefärbte Fläche.", "Gefärbtes zählen.", "weiß gezählt", 0),
        mi(sh.s, "Ist das schon der gekürzte Zähler?", "Zähler und Nenner müssen zusammenpassen.", "Prüfe, was dein Nenner zählt.", "Zähler und Nenner passen.", "Zähler", 0),
      ] }), den: ng(den, { width: 2 }), reduce: "any" as const } }, " vom Quadrat.")],
      "Wie viele Kästchen hat das ganze Quadrat? Wie viele davon sind gefärbt?",
      "Schneide in Gedanken die weißen Ecken ab und zähle, was fehlt.",
      `${num}/${den} sind gefärbt.`,
      [wl("Fläche bestimmen", sh.how), wl("Anteil", "Gefärbte Kästchen durch alle Kästchen.", `${sh.s} : 16 gleich ${num} : ${den}`)]);
  };

  if (level === 1) {
    const good = sample(rng, HALF, 2).map((x) => turn(rng, x));
    const bad = sample(rng, NOT_HALF, 2).map((x) => turn(rng, x));
    const all = shuffle(rng, [...good, ...bad]);
    const names = ["A", "B", "C", "D"];
    const answer = all.flatMap((x, i) => (x.s === 8 ? [i] : []));
    const step1 = stp("Welche Figuren sind genau zur Hälfte gefärbt? Schau gut hin.",
      [{ t: "choice", options: names, answer, multiple: true, cards: all.map(shapePic), mistakes: all.map((x, i) => (x.s === 8
        ? { option: i, message: "Eine Figur fehlt noch.", why: "Auch schiefe Figuren können genau die Hälfte sein.", next: "Vergleiche bei jeder Figur das Gefärbte mit dem Weißen.", short: "Es fehlt eine.", row: 0, tag: "vergessen", rule }
        : { option: i, message: "Diese Figur ist nicht die Hälfte.", why: "Weiß und Gefärbt sind hier nicht gleich groß.", next: "Zähle die ganzen und halben Kästchen.", short: "Nicht gleich groß.", row: 1, tag: "falsch gewählt", rule })) }],
      "Hälfte heißt: Gefärbtes und Weißes sind gleich groß.",
      "Passt das Weiße genau auf das Gefärbte?",
      `Zur Hälfte gefärbt: ${answer.map((i) => names[i]).join(" und ")}.`,
      [wl("Halbe Figuren", "Hier sind Gefärbtes und Weißes gleich groß.", ...answer.map((i) => `${names[i]}: 8 von 16 Kästchen`)), wl("Die anderen", "Hier ist es mehr oder weniger.", ...all.flatMap((x, i) => (x.s === 8 ? [] : [`${names[i]}: ${x.s} von 16 Kästchen`])))]);
    const other = pick(rng, bad);
    return { intro: [text("Schiefe Figuren täuschen das Auge. Zähle nach.")], steps: [step1, fracStep(other, "Welcher Anteil dieser Figur ist gefärbt?")] };
  }
  if (level === 2) {
    const [x, y] = sample(rng, TRICKY, 2).map((t) => turn(rng, t));
    const step0 = guessStep("Schätze: Ist mehr oder weniger als die Hälfte gefärbt?", [shapePic(x)], ["mehr als die Hälfte", "genau die Hälfte", "weniger als die Hälfte"], x.s > 8 ? 0 : 2);
    return { intro: [text("Diese Figuren lassen sich nicht einfach abzählen. Schneide und zähle geschickt.")], steps: [step0, fracStep(x, "Welcher Anteil ist gefärbt?"), fracStep(y, "Und bei dieser Figur?")] };
  }
  const found = retry(() => {
    const n = pick(rng, [24, 36, 40, 48, 60]);
    const q = pick(rng, [3, 4, 5, 6]);
    const k = pick(rng, [2, 3, 4]);
    if (n % q) return null;
    const rest = n - n / q;
    if (rest % (k + 1)) return null;
    const blue = rest / (k + 1);
    return blue * k !== n / q ? { n, q, k, yellow: n / q, blue, red: blue * k } : null;
  });
  const { n, q, k, yellow, blue, red } = found;
  const cols = n === 40 ? 8 : n === 60 ? 10 : 6, rows = n / cols;
  const cells: Pt[] = [];
  for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) cells.push([xx, yy]);
  const kWord = k === 2 ? "doppelt" : k === 3 ? "dreimal" : "viermal";
  const qWord = q === 3 ? "ein Drittel" : q === 4 ? "ein Viertel" : q === 5 ? "ein Fünftel" : "ein Sechstel";
  const g = gcd(red, n);
  const step1 = stp("Wie viele Kästchen werden Blau und wie viele Rot?",
    [text("Blau: ", ng(blue, { width: 3, mistakes: [
      mi(yellow, "Das ist Gelb.", "Gelb ist schon bekannt. Gesucht ist ein anderer Teil.", "Was bleibt nach Gelb für Rot und Blau?", "Erst Gelb abziehen.", "Gelb genommen", 1),
      mi((n - yellow) / k, "Blau zählt auch mit.", "Rot und Blau haben zusammen mehr Teile als Rot allein.", "Zeichne Blau als einen Teil und Rot als mehrere.", "Blau mitzählen.", "Teile falsch", 1),
      mi(n / (k + 1), "Gelb wurde vergessen.", "Gelb belegt schon Kästchen.", "Ziehe Gelb zuerst ab.", "Erst Gelb.", "Gelb vergessen", 1),
    ] }), " Kästchen. Rot: ", ng(red, { width: 3, mistakes: [
      mi(n - yellow, "Das ist Rot und Blau zusammen.", "Blau braucht noch Platz.", "Teile den Rest in gleich große Teile.", "Auch Blau braucht Platz.", "Rest ganz", 1),
    ] }), " Kästchen.")],
    "Ziehe zuerst Gelb ab. Wie verteilst du den Rest?",
    `Stell dir Blau als einen Teil vor. Rot sind ${k} solche Teile.`,
    `Blau: ${blue}, Rot: ${red}.`,
    [wl("Gelb", `Gelb ist ${qWord}.`, `${n} : ${q} = ${yellow}`), wl("Rest teilen", "Blau ist ein Teil, Rot mehrere gleiche Teile.", `${n} − ${yellow} = ${n - yellow}`, `${n - yellow} : ${k + 1} = ${blue}`, `${blue} · ${k} = ${red}`)]);
  const step2 = stp("Färbe nun den roten Teil der Flagge. Welche Kästchen du nimmst, ist egal.",
    [{ t: "grid", cols, rows, polygons: [{ points: [[0, 0], [cols, 0], [cols, rows], [0, rows]] }], shade: { gap: "shade", answer: red, cells, mistakes: [
      { count: blue, message: "Das ist Blau.", why: "Gefragt ist der rote Teil.", next: "Nimm die Zahl für Rot.", short: "Rot, nicht Blau.", row: 0, tag: "Blau gefärbt", rule },
      { count: n - yellow, message: "Das ist Rot und Blau zusammen.", why: "Nur Rot ist gefragt.", next: "Lass Platz für Blau.", short: "Nur Rot.", row: 0, tag: "Rest ganz", rule },
    ].filter((m) => m.count !== red) } }],
    "Wie viele Kästchen waren Rot?",
    "Nimm deine Zahl aus dem ersten Schritt.",
    `${red} Kästchen.`,
    [wl("Rot", "So viele Kästchen werden rot.", `${red}`), wl("Probe", "Alle Farben zusammen füllen die Flagge.", `${red} + ${blue} + ${yellow} = ${n}`)]);
  const step3 = stp("Welcher Anteil der Flagge ist rot?",
    [text("Rot ist ", { frac: { num: ng(red / g, { width: 3, mistakes: [mi(blue, "Das zählt Blau.", "Gefragt ist Rot.", "Nimm die roten Kästchen.", "Rot zählen.", "Blau", 0)] }), den: ng(n / g, { width: 3 }), reduce: "any" as const } }, " der Flagge.")],
    "Wie viele Kästchen hat die ganze Flagge?",
    "Rote Kästchen durch alle Kästchen.",
    `${red / g}/${n / g}.`,
    [wl("Anteil", "Rote Kästchen durch alle Kästchen.", `${red} : ${n} gleich ${red / g} : ${n / g}`), wl("Kürzen", "Teile beide Zahlen durch dieselbe Zahl.")]);
  return { intro: [text(`Eine Flagge hat ${n} Kästchen. Rot ist ${kWord} so groß wie Blau. Gelb ist ${qWord} der Flagge. Nichts bleibt weiß.`)], steps: [step1, step2, step3] };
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
  const rule = "Verwandte Brüche haben verwandte Dezimalzahlen. Wer das Muster kennt, muss nicht mehr dividieren.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const q = level === 1 ? 9 : level === 2 ? 11 : 7;
  const len = level === 1 ? 2 : level === 2 ? 4 : 6;
  const digs = (k: number) => digitsOfFraction(k, q, len);
  const shown = (k: number) => `0,${digs(k).join("")}…`;
  const word = (k: number) => digs(k).join("");
  /** Lücken „k/q = 0,☐☐…“ mit Rückmeldung an den ersten beiden Stellen */
  const row = (k: number) => {
    const d = digs(k);
    const near = digitsOfFraction(k === q - 1 ? k - 1 : k + 1, q, len);
    return text(frac(k, q), " = 0,", ...d.map((v, i) => ng(v, { width: 1, mistakes: i < 2 ? [
      mi(near[i], "Das passt zu einem anderen Zähler.", "Du hast die Ziffern eines Nachbarbruchs genommen.", "Schau auf den Zähler und rechne nach.", "Anderer Zähler.", "Nachbarbruch"),
      mi((v + 5) % 10, "Prüfe das Muster.", "Diese Ziffer passt nicht zu dem, was du gesehen hast.", "Vergleiche mit den Beispielen oder teile schriftlich.", "Muster prüfen.", "Muster gebrochen"),
    ].filter((m) => m.value !== v) : [] })), "…");
  };
  const divide = (ks: number[]) => stp(`Teile schriftlich und schreibe die ersten ${len} Stellen auf.`, ks.map(row),
    "Teile den Zähler durch den Nenner. Hänge dabei Nullen an.",
    "Achte auf den Rest. Kommt ein Rest wieder, wiederholen sich die Ziffern.",
    ks.map((k) => `${k}/${q} = ${shown(k)}`).join(" "),
    [wl("Teilen", "Hänge Nullen an und teile weiter.", ...ks.map((k) => `${k} : ${q} = ${shown(k)}`)), wl("Wiederholung", "Die Ziffern wiederholen sich immer wieder.")]);
  const predict = (ks: number[], seen: number[]) => stp("Jetzt ohne schriftliches Teilen: Sage die Ziffern voraus.", ks.map(row),
    "Vergleiche die Zähler mit denen der gerechneten Brüche.",
    level === 1 ? "Welche Ziffer gehört zu welchem Zähler?" : "Wie hängen die Ziffern mit dem Zähler zusammen? Rechne mit dem Neunfachen.",
    ks.map((k) => `${k}/${q} = ${shown(k)}`).join(" "),
    [wl("Muster", level === 1 ? "Die Ziffer ist der Zähler." : "Die zwei Ziffern sind das Neunfache des Zählers.", ...seen.map((k) => `${k}/${q} = ${shown(k)}`)), wl("Anwenden", "Genauso bei den neuen Brüchen.", ...ks.map((k) => `${k}/${q} = ${shown(k)}`))]);

  if (level === 1) {
    const e = pick(rng, [1, 2, 4, 5, 7, 8]);
    const [a, b, c, d] = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8].filter((v) => v !== e), 4);
    const back = stp("Und andersherum: Welcher Bruch ist diese Zahl?",
      [text(`0,${e}${e}${e}… = `, { frac: { num: ng(e, { width: 1, mistakes: [mi(9 - e, "Fast, aber andersherum.", "Die Ziffer steht oben im Bruch.", "Schau auf deine Beispiele.", "Ziffer oben.", "Ergänzung")] }), den: ng(9, { width: 1, mistakes: [mi(10, "Das wäre eine abbrechende Zahl.", "Zehntel haben nur eine Stelle nach dem Komma.", "Welchen Nenner hatten die Beispiele?", "Nicht Zehntel.", "Zehntel")] }), reduce: "any" as const } }, ".")],
      "Welchen Nenner hatten alle Beispiele?",
      "Die Ziffer, die sich wiederholt, steht im Zähler.",
      `${e}/9.`,
      [wl("Muster", "Bei Neunteln ist die Ziffer der Zähler."), wl("Ergebnis", "Der Nenner bleibt gleich.", `${e}/9 = 0,${e}${e}…`)]);
    return { intro: [text("Manche Brüche haben unendlich viele Stellen. Findest du ihr Geheimnis?")], steps: [divide([Math.min(a, b), Math.max(a, b)]), predict([c, d], [a, b]), back] };
  }
  if (level === 2) {
    const [a, b, c] = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3);
    const pos = randInt(rng, 21, 100);
    const p = digs(c)[(pos - 1) % 2];
    const at = stp(`Welche Ziffer steht bei ${c}/11 an der ${pos}. Stelle nach dem Komma?`,
      [text(`Es ist die Ziffer `, ng(p, { width: 1, mistakes: [
        mi(digs(c)[pos % 2], "Das ist die Nachbarstelle.", "Gerade und ungerade Stellen haben verschiedene Ziffern.", "Ist die Stelle gerade oder ungerade?", "Gerade oder ungerade?", "vertauscht"),
      ].filter((m) => m.value !== p) }), ".")],
      "Die Ziffern wechseln sich ab. Was gilt für gerade Stellen?",
      "Die erste, dritte, fünfte Stelle haben dieselbe Ziffer.",
      `Die Ziffer ist ${p}.`,
      [wl("Abwechseln", `Die Periode ist ${word(c).slice(0, 2)}.`), wl("Stelle", pos % 2 ? "Ungerade Stellen haben die erste Ziffer." : "Gerade Stellen haben die zweite Ziffer.", `Ziffer ${p}`)]);
    return { intro: [text("Elftel haben ein verstecktes Muster. Findest du es?")], steps: [divide([Math.min(a, b), Math.max(a, b)]), predict([c], [a, b]), at] };
  }
  const k = pick(rng, [2, 3, 4, 5, 6]);
  const wheel: Content = { t: "wheel", pointer: false, sectors: digs(1).map((v) => ({ color: "green" as const, label: String(v), weight: 1 })) };
  const d = digs(k);
  const spin = stp(`Die Ziffern von 1/7 stehen im Kreis. Schreibe ${k}/7 als Dezimalzahl, ohne ganz zu dividieren.`,
    [wheel, row(k)],
    "Berechne nur die erste Ziffer. Suche sie im Kreis.",
    "Ab dieser Ziffer läufst du im Uhrzeigersinn einmal herum.",
    `${k}/7 = ${shown(k)}`,
    [wl("Erste Ziffer", "Nur eine Division ist nötig.", `${k}0 : 7 = ${d[0]} Rest ${(k * 10) % 7}`), wl("Kreis", "Von dort geht es im Kreis weiter.", shown(k))]);
  const pos = randInt(rng, 20, 100);
  const p = d[(pos - 1) % 6];
  const at = stp(`Welche Ziffer steht bei ${k}/7 an der ${pos}. Stelle nach dem Komma?`,
    [text("Es ist die Ziffer ", ng(p, { width: 1, mistakes: [
      mi(d[pos % 6], "Eine Stelle zu weit.", "Zähle die Stellen ab der ersten Ziffer.", "Prüfe den Rest beim Teilen durch 6.", "Eine zu weit.", "verzählt"),
      mi(d[(pos + 4) % 6], "Eine Stelle zu früh.", "Zähle die Stellen ab der ersten Ziffer.", "Prüfe den Rest beim Teilen durch 6.", "Eine zu früh.", "verzählt"),
      mi(digs(1)[(pos - 1) % 6], "Das ist die Stelle bei einem Siebtel.", "Bei einem anderen Zähler beginnt der Kreis woanders.", "Starte bei deiner ersten Ziffer.", "Anderer Start.", "bei 1/7"),
    ].filter((m) => m.value !== p) }), ".")],
    "Nach wie vielen Stellen beginnt alles von vorn?",
    `Teile ${pos} durch 6 mit Rest.`,
    `Die Ziffer ist ${p}.`,
    [wl("Kreislauf", "Nach sechs Stellen beginnt die Folge neu.", `${pos} : 6 = ${Math.floor(pos / 6)} Rest ${pos % 6}`), wl("Stelle", "Der Rest sagt, die wievielte Ziffer es ist. Bei Rest 0 ist es die sechste.", `Ziffer ${p}`)]);
  return { intro: [text("Die Siebtel haben eine besondere Ziffernfolge. Sie dreht sich im Kreis.")], steps: [divide([1]), spin, at] };
}

export const knobelK5Kap7Blocks: BlockDef[] = [
  block("knobel-dezimal-dazwischen", ALL, dazwischen),
  block("knobel-dezimal-quadrat", ALL, dezimalQuadrat),
  block("knobel-anteil-bonbons", ALL, bonbons),
  block("knobel-anteil-faerben", ALL, anteilFaerben),
  block("knobel-dezimal-periode", ALL, periode),
];
