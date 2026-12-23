// Klasse 10 · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu exponentiellen Zusammenhängen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Zahlenlücken, Auswahl mit Rückmeldung und eine Exponentialkurve zum Zeichnen.

import type { BlockDef, CurveGap, Level, Rng } from "../types";
import { coord } from "./util-k8-k4";
import { NAMES } from "./util-k10-k3";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, retry, rgap, S, shuffle, tab, text, wl } from "./util-knobel-k10";

const dgap = (answer: number, mistakes: ReturnType<typeof mr>[] = [], extra = {}) => num(answer, { width: 3, signed: false, decimal: false, mistakes, ...extra });

// ===========================================================================
// knobel-exp-seerosen: Seerosen

const FRAC = { 2: "einem Viertel", 3: "einem Achtel", 4: "einem Sechzehntel", 5: "einem Zweiunddreißigstel" } as Record<number, string>;
const FRAC3 = { 2: "einem Neuntel", 3: "einem Siebenundzwanzigstel", 4: "einem Einundachtzigstel" } as Record<number, string>;

function seerosen(level: Level, rng: Rng): Draft {
  const T = pick(rng, [18, 20, 22, 24, 26, 28, 30, 32, 36, 40]);
  if (level === 3) {
    const k = pick(rng, [2, 3, 4]);
    return {
      steps: [
        S(`Die Fläche der Seerosen wird jeden Tag dreimal so groß. Nach ${T} Tagen ist der Teich ganz bedeckt. Wann war er zu einem Drittel bedeckt?`,
          [text("Jeden Tag verdreifacht sich die bedeckte Fläche."), line("Am Tag ", dgap(T - 1, [mr(T / 3, "Die Fläche wächst nicht gleichmäßig. Sie wird jeden Tag mit 3 malgenommen. Wie groß war sie am Tag davor?", 0)]))],
          "Was musst du mit der Fläche eines Tages rechnen, um die Fläche des nächsten Tages zu bekommen?", "Wie groß war die Fläche einen Tag vor dem Ende, verglichen mit der Fläche am Ende?",
          [wl("Einen Tag zurück", "Verdreifacht sich die Fläche, dann war sie einen Tag vorher ein Drittel so groß.", undefined, [`Tag ${T} voll, Tag ${T - 1} ein Drittel`])]),
        S(`Wann war er zu ${FRAC3[k]} bedeckt?`, [line("Am Tag ", dgap(T - k, [mr(T - 1, "Das ist der Tag mit einem Drittel. Gefragt ist ein kleinerer Anteil.", 0)]))],
          "Jeden Tag zurück macht die Fläche zu einem Drittel der Fläche am Tag danach.", `Wie oft musst du die ganze Fläche durch 3 teilen, bis nur noch ${FRAC3[k].replace("einem", "ein")} übrig ist?`,
          [wl("Mehrere Tage zurück", `Pro Tag zurück wird die Fläche durch 3 geteilt. Nach ${k} Tagen zurück ist sie nur noch ${FRAC3[k].replace("einem", "ein")} der ganzen Fläche.`, undefined, [`${T} − ${k} = ${T - k}`])]),
        S("Wann war der Teich halb bedeckt?", [pickOne(rng, `Zwischen Tag ${T - 1} und Tag ${T}.`, [
          [`Zwischen Tag ${T - 2} und Tag ${T - 1}.`, `Am Tag ${T - 1} ist es erst ein Drittel. Wann kommt die Hälfte?`],
          [`Zwischen Tag ${T / 2} und Tag ${T / 2 + 1}.`, "So würde die Fläche gleichmäßig wachsen. Sie wächst aber mit dem Faktor 3 pro Tag."],
          [`Zwischen Tag ${T - 3} und Tag ${T - 2}.`, `Am Tag ${T - 2} ist es nur ein Neuntel. Das ist weniger als die Hälfte.`],
        ], 0)], "Vergleiche ein Drittel und ganz mit der Hälfte.", "Welchen Anteil hatte der Teich am vorletzten Tag, welchen am letzten?",
        [wl("Zwischen zwei Tagen", `Ein Drittel ist weniger als die Hälfte, ganz ist mehr. Die Hälfte wird also zwischen Tag ${T - 1} und Tag ${T} erreicht.`)]),
      ],
    };
  }
  if (level === 1) {
    const k = pick(rng, [2, 3, 4]);
    return {
      steps: [
        S(`Die Fläche der Seerosen verdoppelt sich jeden Tag. Nach ${T} Tagen ist der Teich ganz bedeckt. Wann war er halb bedeckt?`,
          [text("Jeden Tag verdoppelt sich die bedeckte Fläche."), line("Am Tag ", dgap(T - 1, [mr(T / 2, "So würde die Fläche gleichmäßig wachsen. Sie verdoppelt sich aber jeden Tag. Wie groß war sie einen Tag vor dem Ende?", 0)]))],
          "Was passiert mit der Fläche von einem Tag zum nächsten?", "Wie groß war die Fläche einen Tag vor dem Ende, verglichen mit der Fläche am Ende?",
          [wl("Einen Tag zurück", "Verdoppelt sich die Fläche jeden Tag, dann war sie einen Tag vor dem Ende halb so groß.", undefined, [`Tag ${T} voll, Tag ${T - 1} halb voll`])]),
        S(`Wann war der Teich zu ${FRAC[k]} bedeckt?`, [line("Am Tag ", dgap(T - k, [mr(T - 1, "Das ist der Tag mit der Hälfte. Gefragt ist ein kleinerer Anteil.", 0), mr(T / 2 ** k, "Die Fläche wächst nicht gleichmäßig, sondern verdoppelt sich jeden Tag.", 0)]))],
          "Jeden Tag zurück halbiert die Fläche.", `Wie oft musst du die ganze Fläche halbieren, bis nur noch ${FRAC[k].replace("einem", "ein")} übrig ist?`,
          [wl("Mehrere Tage zurück", `Pro Tag zurück halbiert sich die Fläche. Nach ${k} Tagen zurück ist sie nur noch ${FRAC[k].replace("einem", "ein")} der ganzen Fläche.`, undefined, [`${T} − ${k} = ${T - k}`])]),
        S(`Der Teich wäre doppelt so groß. Wann ist er dann voll?`, [text(`Die Fläche der Seerosen verdoppelt sich jeden Tag, sie bedeckt am Tag ${T} den kleinen Teich genau. Der große Teich hat die doppelte Fläche.`), line("Am Tag ", dgap(T + 1, [mr(2 * T, "So würde die Fläche gleichmäßig wachsen. Sie verdoppelt sich aber jeden Tag.", 0), mr(T, "Der große Teich braucht mehr Fläche als der kleine.", 0)]))],
          "Wie viel Fläche kommt am letzten Tag dazu?", "Wie viele Verdopplungen braucht die Fläche, um doppelt so groß zu werden?",
          [wl("Eine Verdopplung mehr", `Doppelte Fläche heißt eine Verdopplung mehr, also einen Tag länger: ${T} + 1 = ${T + 1}.`)]),
      ],
    };
  }
  const k = pick(rng, [3, 4, 5]);
  const j = pick(rng, [1, 2, 3]);
  const lilies = 2 ** j;
  const pctK = 100 / 2 ** k;
  return {
    steps: [
      S(`Die Fläche verdoppelt sich jeden Tag. Am Tag ${T} ist der Teich ganz bedeckt. Wie viel Prozent sind es am Tag ${T - k}?`,
        [line("Am Tag " + (T - k) + ": ", num(pctK, { width: 6, unit: "%", signed: false, mistakes: [mr(100 / k, `Die Fläche wird nicht in ${k} gleiche Teile geteilt. Sie halbiert sich ${k}-mal.`, 0)] }))],
        "Wie viele Tage liegen zwischen dem gefragten Tag und dem vollen Teich?", "Wie oft hat sich die Fläche bis zum vollen Teich verdoppelt, und was heißt das rückwärts für den Anteil?",
        [wl("Mehrmals halbieren", `Von Tag ${T - k} bis Tag ${T} sind es ${k} Verdopplungen. Rückwärts halbierst du ${k}-mal.`, undefined, [`100 % : 2^${k} = ${fmt(pctK)} %`])]),
      S(`Am ersten Tag wachsen ${lilies} Seerosen statt einer. Jede verdoppelt ihre Fläche täglich. Wann ist der Teich voll?`,
        [text(`Mit einer Seerose ist der Teich am Tag ${T} voll. Jede Seerose verdoppelt ihre Fläche täglich.`), line("Voll am Tag ", dgap(T - j, [mr(T / lilies, "So würde sich die Zeit durch die Zahl der Seerosen teilen. Das Wachstum ist aber nicht gleichmäßig, sondern verdoppelt sich täglich.", 0)]))],
        `Mit ${lilies} Seerosen startest du mit der ${lilies}-fachen Fläche. Wie viele Verdopplungen stecken da schon drin?`, `Wie oft musst du 1 verdoppeln, um ${lilies} zu erreichen?`,
        [wl("Vorsprung", `${lilies} Seerosen entsprechen ${j === 1 ? "schon einer Verdopplung. Du sparst einen Tag." : `schon ${j} Verdopplungen. Du sparst ${j} Tage.`}`, undefined, [`${T} − ${j} = ${T - j}`])]),
      S("Wann ist der Teich dann halb voll?", [line("Halb voll am Tag ", dgap(T - j - 1, [mr(T - j, "Das ist der Tag, an dem er ganz voll ist.", 0), mr(T - 1, "Das gilt für nur eine Seerose.", 0)]))],
        "Halb voll ist einen Tag vor ganz voll.", "An welchem Tag ist er ganz voll, und was war einen Tag davor?",
        [wl("Einen Tag früher", `Ganz voll ist Tag ${T - j}, halb voll ist einen Tag früher.`, undefined, [`${T - j} − 1 = ${T - j - 1}`])]),
    ],
  };
}

// ===========================================================================
// knobel-exp-ueberholt: Wer überholt wen?

interface Race { start: number; startB: number; d: number; p: number; n: number }
const lin = (r: Race, n: number) => r.start + r.d * n;
const exp = (r: Race, n: number) => r.startB * (1 + r.p / 100) ** n;

function race(rng: Rng, lowStart: boolean): Race {
  return retry(() => {
    const start = pick(rng, [1000, 2000, 500]);
    const startB = lowStart ? Math.round((start * pick(rng, [0.5, 0.6, 0.8])) / 10) * 10 : start;
    const d = (start / 1000) * pick(rng, [100, 100, 80, 120]);
    const p = pick(rng, lowStart ? [7, 8, 9, 10] : [5, 6, 7]);
    const r: Race = { start, startB, d, p, n: 0 };
    let n = 1;
    while (n <= 60 && exp(r, n) <= lin(r, n)) n++;
    r.n = n;
    return n >= 10 && n <= 40 ? r : null;
  });
}

function ueberholt(level: Level, rng: Rng): Draft {
  const r = race(rng, level === 3);
  const years = [10, 20, 30];
  const eur = (v: number) => `${fmt(v)} €`;
  const intro = text(level === 3
    ? `Anlage A beginnt mit ${eur(r.start)} und bekommt jedes Jahr ${eur(r.d)} dazu. Anlage B beginnt mit ${eur(r.startB)} und wächst jedes Jahr um ${r.p} %.`
    : `Beide Anlagen beginnen mit ${eur(r.start)}. Anlage A bekommt jedes Jahr ${eur(r.d)} dazu. Anlage B wächst jedes Jahr um ${r.p} %.`);
  const tableStep = S("Berechne, wie viel Geld Anlage B nach 10, 20 und 30 Jahren hat. Runde auf ganze Euro.", [intro, tab(["Jahre", "Anlage A", "Anlage B"], years.map((y) => [
    String(y), eur(lin(r, y)), [rgap(exp(r, y), 0, [mr(lin(r, y), "Das ist der Wert von Anlage A. Bei B wächst das Geld jedes Jahr um den Prozentsatz, nicht um denselben Betrag.", 0)], { unit: "€", width: 6 })],
  ]))],
    "Mit welchem Faktor wird das Guthaben von B jedes Jahr multipliziert? Was bedeutet das nach 10 Jahren?",
    "Wie oft wird dieser Faktor nach 10 Jahren angewendet, und mit welchem Betrag startet B?",
    [wl("Wachstumsfaktor", `Wachstum um ${r.p} % heißt: mal ${fmt(1 + r.p / 100)} pro Jahr. Nach n Jahren: ${fmt(r.startB)} € mal ${fmt(1 + r.p / 100)}ⁿ.`, undefined, years.map((y) => `${y} Jahre: ${fmt(r.startB)} · ${fmt(1 + r.p / 100)}^${y} ≈ ${fmt(Math.round(exp(r, y)))} €`))]);
  const yearStep = S("In welchem Jahr hat Anlage B zum ersten Mal mehr Geld als Anlage A?", [intro, line("Im Jahr ", dgap(r.n, [mr(r.n - 1, "In diesem Jahr hat A noch mehr Geld. Prüfe mit dem Taschenrechner.", 0), mr(r.n + 1, "Ein Jahr früher hat B schon mehr. Prüfe mit dem Taschenrechner.", 0)]))],
    "Schau in die Tabelle: Wer liegt nach 10, 20 und 30 Jahren vorn? Zwischen welchen Jahren könnte es wechseln?", `Nach ${years[1]} Jahren hat A ${eur(lin(r, 20))} und B ${eur(Math.round(exp(r, 20)))}. Wer liegt vorn, und in welche Richtung musst du suchen?`,
    [wl("Jahr suchen", `Man vergleicht die beiden Werte Jahr für Jahr, bis B vorn liegt.`, undefined, [`Jahr ${r.n - 1}: A = ${eur(lin(r, r.n - 1))}, B ≈ ${eur(Math.round(exp(r, r.n - 1)))}`, `Jahr ${r.n}: A = ${eur(lin(r, r.n))}, B ≈ ${eur(Math.round(exp(r, r.n)))}`])]);
  if (level === 1) return { steps: [tableStep, yearStep] };
  const why = S("Warum überholt B die Anlage A irgendwann?", [pickOne(rng,
    "Der Zuwachs von B wird jedes Jahr größer, der von A bleibt gleich.", [
      ["B hat am Anfang weniger Zuwachs als A, also bleibt A immer vorn.", "Am Anfang kann A vorn liegen, aber vergleiche den Zuwachs von B in einem späten Jahr mit dem in einem frühen."],
      ["Der Zuwachs von B bleibt gleich, nur ist er etwas größer als der von A.", "B wächst um denselben Prozentsatz, nicht um denselben Betrag. Der Betrag wird jedes Jahr größer."],
      ["Der Zuwachs von A wird jedes Jahr kleiner, deshalb holt B auf.", "A bekommt jedes Jahr denselben Betrag dazu. Er wird nicht kleiner."],
    ], 0)], "Vergleiche den Zuwachs in einem frühen Jahr mit dem Zuwachs in einem späten Jahr.", `Wie groß ist ${r.p} % von ${eur(r.startB)} und wie groß ist ${r.p} % von ${eur(Math.round(exp(r, 20)))}?`,
  [wl("Wachstum erklären", "Prozentuales Wachstum bezieht sich immer auf das, was schon da ist. Deshalb wird der Zuwachs von Jahr zu Jahr größer, während A jedes Jahr gleich viel dazubekommt.")]);
  return { steps: [tableStep, yearStep, why] };
}

// ===========================================================================
// knobel-exp-plusminus: Plus 50 Prozent, minus 50 Prozent

function plusminus(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const p = pick(rng, [10, 20, 25, 30, 40, 50, 60]);
    const S0 = pick(rng, [60, 80, 120, 160, 180, 200, 240, 400]);
    const up = S0 * (1 + p / 100), down = up * (1 - p / 100);
    const change = -(p * p) / 100;
    return {
      steps: [
        S(`Ein Preis von ${fmt(S0)} € steigt um ${p} % und fällt danach um ${p} %. Wie viel kostet es am Ende?`,
          [line("Nach dem Anstieg: ", num(up, { width: 5, unit: "€", signed: false, mistakes: [mr(S0 + p, `Prozent sind ein Teil vom Preis, nicht ${p} €.`, 0)] })), line("Nach dem Fallen: ", num(down, { width: 5, unit: "€", signed: false, mistakes: [mr(S0, "So wäre der Preis wieder derselbe. Das Fallen bezieht sich aber auf den schon erhöhten Preis.", 1)] }))],
          "Auf welchen Preis bezieht sich das Fallen: auf den alten oder auf den schon erhöhten?", "Mit welchem Preis startet die zweite Rechnung?",
          [wl("Anstieg", `Anstieg um ${p} % heißt mal ${fmt(1 + p / 100)}.`, undefined, [`${fmt(S0)} · ${fmt(1 + p / 100)} = ${fmt(up)}`]), wl("Fallen", `Fallen um ${p} % heißt mal ${fmt(1 - p / 100)}, bezogen auf den neuen Preis.`, undefined, [`${fmt(up)} · ${fmt(1 - p / 100)} = ${fmt(down)}`])]),
        S("Um wie viel Prozent hat sich der Preis insgesamt verändert? Ein Minus bedeutet billiger.",
          [line("Veränderung: ", num(change, { width: 5, unit: "%", mistakes: [mr(0, "Das Fallen bezieht sich auf einen größeren Preis als der Anstieg, deshalb heben sie sich nicht auf.", 0), mr(-change, "Prüfe das Vorzeichen: Der Preis ist niedriger als am Anfang.", 0)] }))],
          "Wie vergleichst du den Endpreis mit dem Anfangspreis?", "Welcher Preis ist der Endpreis, welcher der Anfangspreis?",
          [wl("Gesamtfaktor", `Gesamtfaktor ${fmt(1 + p / 100)} · ${fmt(1 - p / 100)} = ${fmt((1 + p / 100) * (1 - p / 100))}. Das sind ${fmt(Math.abs(change))} % weniger.`)]),
      ],
    };
  }
  if (level === 2) {
    const q = pick(rng, [20, 36, 50, 60, 75, 80, 84]);
    const S0 = pick(rng, [40, 50, 80, 120, 160, 200, 250]);
    const after = S0 * (1 - q / 100);
    const back = (100 * q) / (100 - q);
    return {
      steps: [
        S(`Ein Preis von ${fmt(S0)} € fällt um ${q} %. Wie viel kostet es danach?`, [line("Danach: ", num(after, { width: 5, unit: "€", signed: false, mistakes: [mr(S0 - q, `Prozent sind ein Teil vom Preis, nicht ${q} €.`, 0)] }))],
          "Wie viel Prozent des Preises bleiben nach dem Fallen?", "Mit welchem Faktor multiplizierst du den Preis beim Fallen?", [wl("Fallen", `Es bleiben ${100 - q} % vom Preis.`, undefined, [`${fmt(S0)} · ${fmt(1 - q / 100)} = ${fmt(after)}`])]),
        S("Um wie viel Prozent muss er danach steigen, um wieder den alten Preis zu erreichen?",
          [line("Anstieg: ", num(back, { width: 5, unit: "%", signed: false, mistakes: [mr(q, `Der Anstieg bezieht sich auf den kleineren Preis ${fmt(after)} €, deshalb braucht er mehr als ${q} %.`, 0)] }))],
          `Wie viel fehlt bis ${fmt(S0)} €? Auf welchen Preis beziehen sich die Prozent des Anstiegs?`, "Wie groß ist der Preis nach dem Fallen, und wie groß ist der Preis, den du wieder erreichen willst?",
          [wl("Rückweg", `Der Anstieg bezieht sich auf den neuen Preis ${fmt(after)} €. Es fehlen ${fmt(S0 - after)} €.`, undefined, [`${fmt(S0 - after)} : ${fmt(after)} = ${fmt(back / 100)} = ${fmt(back)} %`])]),
        S("Warum reichen nicht dieselben Prozent wie beim Fallen?", [pickOne(rng, "Beim Steigen bezieht man die Prozent auf den kleineren Preis.", [
          ["Beim Steigen zählen Prozent weniger als beim Fallen, deshalb braucht man mehr.", "Ein Prozent ist immer ein Hundertstel. Entscheidend ist, auf welchen Preis es sich bezieht."],
          ["Beim Steigen bezieht man die Prozent auf den größeren Preis.", `Nach dem Fallen ist der Preis kleiner (${fmt(after)} € statt ${fmt(S0)} €). Darauf beziehen sich die Prozent.`],
          ["Beide Rechnungen beziehen sich auf denselben Preis.", `Probiere es: ${q} % mehr als ${fmt(after)} € ergibt nicht ${fmt(S0)} €.`],
        ], 0)], "Auf welchen Preis beziehen sich die Prozent beim Fallen, auf welchen beim Steigen?", "Wie groß ist der Preis vor dem Fallen, wie groß danach?",
        [wl("Anderer Grundwert", "Die Prozente bezogen sich beim Fallen auf den großen Preis, beim Steigen auf den kleinen. Auf den kleineren Preis muss deshalb ein größerer Prozentsatz kommen.")]),
      ],
    };
  }
  const p = pick(rng, [10, 15, 20, 25, 30, 40]);
  const S0 = pick(rng, [150, 200, 250, 400, 500, 800]);
  const up = S0 * (1 + p / 100) ** 3, down = up * (1 - p / 100) ** 3;
  const total = ((down / S0) - 1) * 100;
  return {
    steps: [
      S(`Ein Preis von ${fmt(S0)} € steigt drei Jahre lang jedes Jahr um ${p} %. Wie viel kostet er dann? Runde auf Cent.`, [line("Nach drei Jahren: ", rgap(up, 2, [mr(S0 * (1 + 3 * p / 100), `Das wäre gleichbleibender Zuwachs von ${p} % des Startpreises. Jedes Jahr wird aber vom neuen Preis gerechnet.`, 0)], { unit: "€", width: 7 }))],
        "Mit welchem Faktor wächst der Preis in einem Jahr?", "Wie oft wendest du diesen Faktor an, und mit welchem Preis startest du?", [wl("Dreimal steigen", `Dreimal mal ${fmt(1 + p / 100)}.`, undefined, [`${fmt(S0)} · ${fmt(1 + p / 100)}³ ≈ ${fmt(Math.round(up * 100) / 100)} €`])]),
      S(`Dann fällt der Preis drei Jahre lang jedes Jahr um ${p} %. Wie viel kostet er danach? Rechne mit dem genauen Preis weiter und runde auf Cent.`, [line("Danach: ", rgap(down, 2, [mr(S0, "So wäre der Preis wieder derselbe. Jedes Fallen bezieht sich aber auf den vorigen Preis.", 0)], { unit: "€", width: 7, roundSlack: 1 }))],
        "Mit welchem Faktor fällt der Preis in einem Jahr, und bei welchem Preis beginnt das Fallen?", "Wie oft wendest du den Faktor an?",
        [wl("Dreimal fallen", `Dreimal mal ${fmt(1 - p / 100)}.`, undefined, [`${fmt(Math.round(up * 100) / 100)} · ${fmt(1 - p / 100)}³ ≈ ${fmt(Math.round(down * 100) / 100)} €`])]),
      S("Um wie viel Prozent hat sich der Preis insgesamt verändert? Runde auf Zehntel. Ein Minus bedeutet billiger.",
        [line("Veränderung: ", rgap(total, 1, [mr(0, "Er ist nicht wieder beim Startpreis. Vergleiche den Endpreis mit dem Anfangspreis.", 0)], { unit: "%", width: 6 }))],
        "Der Gesamtfaktor ist (1 + Prozentsatz) hoch 3 mal (1 − Prozentsatz) hoch 3.", `Vergleiche ${fmt(Math.round(down * 100) / 100)} € mit ${fmt(S0)} €.`,
        [wl("Gesamtfaktor", `Gesamtfaktor = ${fmt(Math.round((down / S0) * 10000) / 10000)}. Das sind ${fmt(Math.abs(Math.round(total * 10) / 10))} % weniger.`)]),
    ],
  };
}

// ===========================================================================
// knobel-exp-72: Die 72er-Regel

/** genaue Verdopplungszeit in Jahren */
const exactTime = (p: number) => Math.log(2) / Math.log(1 + p / 100);
const tenth = (v: number) => Math.round(v * 10) / 10;
/** Unterschied zwischen Faustregel und genauer Zeit, so wie beide in der Tabelle stehen */
const gap72 = (p: number) => Math.abs(tenth(exactTime(p)) - tenth(72 / p));

function regel72(level: Level, rng: Rng): Draft {
  if (level === 1 || level === 2) {
    const pool = level === 1 ? [1, 2, 3, 4, 6, 8, 9, 12, 18, 24] : [5, 7, 8, 9, 10, 12, 15, 18, 20, 24];
    const ps = retry(() => {
      const t = shuffle(rng, pool).slice(0, 3).sort((a, b) => a - b);
      if (level === 2) return t;
      // eindeutig größter Unterschied, damit die Vergleichsfrage nur eine Antwort hat
      const [first, next] = t.map(gap72).sort((x, y) => y - x);
      return first - next > 0.15 ? t : null;
    });
    const rows = ps.map((p) => [`${p} %`, [rgap(72 / p, 1, [mr(exactTime(p), "Das ist die genaue Zeit aus der letzten Spalte. Hier geht es um die Faustregel: 72 geteilt durch den Zinssatz.", 0)], { width: 5 })], [rgap(exactTime(p), 1, [mr(72 / p, "So viele Jahre sagt die Faustregel. Gesucht ist die genaue Zeit: Löse q hoch n = 2 mit dem Logarithmus.", 1)], { width: 5 })]]);
    const first = S("Bestimme für jeden Zinssatz die Verdopplungszeit nach der Faustregel und die genaue Zeit. Runde beide auf Zehntel.",
      [text("Faustregel: Bei einem Zinssatz von p % verdoppelt sich ein Guthaben ungefähr nach 72 : p Jahren. Genau: Löse qⁿ = 2 mit dem Logarithmus. Dabei ist q der Wachstumsfaktor."), tab(["Zinssatz", "Faustregel (Jahre)", "genau (Jahre)"], rows.map((r) => [r[0] as string, r[1] as never, r[2] as never]))],
      "Wie berechnest du die Faustregel? Wie löst du q hoch n = 2 nach n auf?", `Welcher Wachstumsfaktor q gehört zu ${ps[0]} %? Wie bekommst du die Hochzahl aus q hoch n = 2 mit dem Logarithmus?`,
      [wl("Faustregel", "72 geteilt durch den Zinssatz in Prozent.", undefined, ps.map((p) => `72 : ${p} ≈ ${fmt(tenth(72 / p))}`)), wl("Genau", "Aus q hoch n = 2 folgt n = ln(2) : ln(q).", undefined, ps.map((p) => `ln(2) : ln(${fmt(1 + p / 100)}) ≈ ${fmt(tenth(exactTime(p)))}`))]);
    const pw = ps.reduce((best, p) => (gap72(p) > gap72(best) ? p : best), ps[0]);
    const second = level === 1
      ? S("In welcher Zeile liegen die Faustregel und die genaue Zeit am weitesten auseinander?", [pickOne(rng, `${pw} %`, ps.filter((x) => x !== pw).map((x): [string, string] => [`${x} %`, `Bei ${x} % ist der Unterschied in Jahren kleiner als in einer anderen Zeile.`]), 0, 3)],
        "Berechne in jeder Zeile den Unterschied der beiden Zahlen.", "In welcher Zeile ist der Unterschied am größten?", [wl("Vergleich", `Bei ${pw} % liegen die beiden Zahlen am weitesten auseinander.`)])
      : S(`Wie groß ist bei ${pw} % der Wachstumsfaktor nach ${fmt(tenth(72 / pw))} Jahren (laut Faustregel)? Runde auf drei Nachkommastellen.`,
        [line("Faktor: ", rgap((1 + pw / 100) ** tenth(72 / pw), 3, [mr(2, "Genau 2 wäre es, wenn die Faustregel exakt wäre. Rechne mit dem Taschenrechner.", 0)], { width: 6 }))],
        "Zu welchem Zeitpunkt vergleichst du das Guthaben mit dem Doppelten?", "Welcher Wachstumsfaktor gehört zum Zinssatz, und wie oft wird er angewendet?",
        [wl("Probe", `Der Faktor ${fmt(1 + pw / 100)} hoch ${fmt(tenth(72 / pw))} liegt nahe bei 2.`, undefined, [`${fmt(1 + pw / 100)} hoch ${fmt(tenth(72 / pw))} ≈ ${fmt(Math.round((1 + pw / 100) ** tenth(72 / pw) * 1000) / 1000)}`])]);
    return { steps: [first, second] };
  }
  const pL3 = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15]);
  const kidL3 = pick(rng, NAMES);
  const hiR = pick(rng, [80, 90, 100]);
  const exact = Math.log(2) / Math.log(1 + pL3 / 100);
  return {
    steps: [
      S(`${kidL3} legt Geld zu ${pL3} % Zinsen an. Wie lange dauert es genau, bis sich das Guthaben verdoppelt? Löse (1 + ${fmt(pL3 / 100)})ⁿ = 2 mit dem Logarithmus. Runde auf Zehntel.`, [line("n ≈ ", rgap(exact, 1, [mr(72 / pL3, "Das ist die Faustregel. Gefragt ist die genaue Rechnung mit dem Logarithmus.", 0)], { unit: "Jahre", width: 6 }))],
        "Was musst du in q hoch n = 2 mit dem Logarithmus tun?", "Was musst du in q hoch n = 2 tun, um n zu bekommen?",
        [wl("Genaue Verdopplungszeit", "Aus q hoch n = 2 folgt n = ln(2) : ln(q).", undefined, [`n = ln(2) : ln(${fmt(1 + pL3 / 100)}) ≈ ${fmt(Math.round(exact * 10) / 10)} Jahre`])]),
      S(`Multipliziere die genaue Zeit mit dem Zinssatz: ${pL3} · n. Rechne mit dem genauen n aus dem Taschenrechner und runde auf Zehntel. Bei der Faustregel müsste immer 72 herauskommen.`, [text("Wenn die Faustregel genau wäre, käme für jeden Zinssatz dieselbe Zahl heraus."), line("Zinssatz mal Zeit ≈ ", rgap(pL3 * exact, 1, Math.abs(72 - pL3 * exact) > 0.8 ? [mr(72, "Das wäre das Ergebnis der Faustregel. Hier zählt die genaue Zeit.", 0)] : [], { width: 6, roundSlack: 6 }))],
        "Multipliziere deine genaue Zeit mit dem Zinssatz in Prozent.", "Wie weit liegt das Ergebnis von 72 entfernt?",
        [wl("Prüfen", "Bei sehr kleinen Zinssätzen nähert sich das Produkt dem Wert 100 · ln(2) ≈ 69,3, bei größeren Zinssätzen wird es größer.", undefined, [`${pL3} · n mit dem genauen n ≈ ${fmt(Math.round(pL3 * exact * 10) / 10)}`])]),
      S("Warum nimmt man trotzdem 72 als Faustregel?", [pickOne(rng, "72 passt für mittlere Zinssätze gut und hat viele Teiler.", [
        ["72 ist genau der Wert 100 · ln(2), nur anders geschrieben.", "100 · ln(2) ist etwa 69,3, nicht 72."],
        ["72 gilt exakt für jeden Zinssatz, 69,3 nur für kleine.", "Auch 72 ist nur eine Näherung. Dein Ergebnis zeigt, dass das Produkt vom Zinssatz abhängt."],
        ["69,3 ist falsch, weil der Logarithmus zu ungenau ist.", "69,3 ist der genaue Grenzwert für sehr kleine Zinssätze."],
      ], 0)], "Durch welche Zinssätze lässt sich 72 ohne Rest teilen? Wie nah lag dein Ergebnis bei 72?", "Bei welchen Zinssätzen liegt das Produkt in der Nähe von 72?", [wl("Bequem", "72 liegt in der Mitte der üblichen Werte und ist durch viele Zinssätze teilbar.")]),
      S("Bei welchem Zinssatz liegt Zinssatz mal genaue Zeit am weitesten von 72 entfernt?", [pickOne(rng, `Bei ${hiR} % (sehr hoher Zins)`, [
        ["Bei 2 % (kleiner Zins)", `Bei 2 % ergibt Zinssatz mal Zeit etwa ${fmt(Math.round(2 * Math.log(2) / Math.log(1.02) * 10) / 10)}. Das liegt nah bei 72.`],
        ["Bei 6 % (mittlerer Zins)", `Bei 6 % ergibt Zinssatz mal Zeit etwa ${fmt(Math.round(6 * Math.log(2) / Math.log(1.06) * 10) / 10)}. Das liegt nah bei 72.`],
        ["Bei 15 % (recht hoher Zins)", `Bei 15 % ergibt Zinssatz mal Zeit etwa ${fmt(Math.round(15 * Math.log(2) / Math.log(1.15) * 10) / 10)}. Das liegt noch recht nah bei 72.`],
      ], 0)], "Wie verändert sich das Produkt aus Zinssatz und genauer Zeit, wenn der Zinssatz immer größer wird?", "Welchen Wert hat das Produkt bei einem Zinssatz von 100 %, wenn das Guthaben nach genau 1 Jahr doppelt so groß ist?",
      [wl("Grenze der Regel", "Die Faustregel ist nur für kleine und mittlere Zinssätze gut. Je größer der Zinssatz, desto weiter liegt das Produkt von 72 entfernt.")]),
    ],
  };
}

// ===========================================================================
// knobel-exp-kurve: Die Kurve durch zwei Punkte

function kurve(level: Level, rng: Rng): Draft {
  const bList: Record<Level, number[]> = { 1: [2, 3, 4, 1.5, 5], 2: [0.5, 0.25, 0.2, 0.4, 0.75, 0.6], 3: [2, 0.5, 1.5, 0.25] };
  const grid = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9 && v >= 0.5;
  const X1 = level === 1 ? 0 : 1;
  const { a, b, n } = retry(() => {
    const b = pick(rng, bList[level]);
    const a = pick(rng, [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 24, 25, 32]);
    const n = level === 3 ? 2 : pick(rng, [2, 3]);
    const xs = [X1, level === 3 ? 3 : X1 + n, level === 1 ? 1 : 2];
    const ys = xs.map((x) => a * b ** x);
    return ys.every((y) => grid(y) && y <= 26) && a <= 26 ? { a, b, n } : null;
  });
  const fnm = pick(rng, ["f", "g", "h"]);
  // nicht A und B: So heißen die beiden Anfasser beim Zeichnen
  const [pn, qn] = pick(rng, [["P", "Q"], ["C", "D"], ["R", "S"]]);
  const x1 = X1, x2 = level === 3 ? 3 : X1 + n;
  const y1 = a * b ** x1, y2 = a * b ** x2;
  const bAt = level === 1 ? 1 : 2;
  const yB = a * b ** bAt;
  const ymax = Math.max(y1, y2, yB, a);
  const gap: CurveGap = { gap: "curve", kind: "exp", label: fnm, answer: { a, b, c: 0 }, snapY: 0.5, ...(bAt !== 1 ? { bAt } : {}) };
  const window = { xMin: -2, xMax: 4, yMin: -1, yMax: Math.ceil(ymax) + 1 };
  const pts = [{ at: [x1, y1] as [number, number], label: pn }, { at: [x2, y2] as [number, number], label: qn }];
  const baseText = (v: number) => (v === 0.5 ? "0,5" : fmt(v));
  const bGap = num(b, { width: 4, signed: false, decimal: true, mistakes: [mr(y2 / y1, "Das ist das Verhältnis der beiden y-Werte, also b hoch den Abstand der x-Werte.", 0), mr(y2 - y1, "Beim exponentiellen Wachstum wird mit b malgenommen, nicht addiert.", 0)] });
  const bStep = S(`Eine Funktion ${fnm}(x) = a · bˣ geht durch die Punkte ${pn}(${fmt(x1)} | ${fmt(y1)}) und ${qn}(${fmt(x2)} | ${fmt(y2)}). Bestimme b.`,
    [text(`Von ${pn} zu ${qn} ändert sich x um ${x2 - x1}.`), line("b = ", bGap)],
    `Bei jedem Schritt von x um 1 wird y mit b malgenommen. Von ${pn} zu ${qn} sind es ${x2 - x1} Schritte.`, `Teile den zweiten y-Wert durch den ersten. Das Ergebnis ist b hoch ${x2 - x1}. Welche Zahl hoch ${x2 - x1} ergibt das?`,
    [wl("Verhältnis", `Von x = ${fmt(x1)} bis x = ${fmt(x2)} sind es ${x2 - x1} Schritte. Das Verhältnis der y-Werte ist b hoch ${x2 - x1}.`, undefined, [`${fmt(y2)} : ${fmt(y1)} = ${fmt(y2 / y1)}`, `b = ${baseText(b)}`])]);
  const drawStep = S(`Zeichne den Graphen von ${fnm}. Setze den Anfasser A auf die y-Achse und den Anfasser B bei x = ${bAt}.`, [text(`Der Graph von ${fnm}(x) = a · bˣ geht durch ${pn} und ${qn}.`), coord(window, { points: pts, draw: [gap] })],
    `Der Anfasser A liegt bei x = 0. Der Anfasser B liegt bei x = ${bAt}. Wo liegt der Graph dort?`, `Setze b = ${baseText(b)} ein und rechne ${fnm}(${bAt}) aus. Den y-Wert bei x = 0 kennst du aus a.`,
    [wl("Anfasser", `Bei x = 0 ist ${fnm} gleich a = ${fmt(a)}. Bei x = ${bAt} ist ${fnm} gleich ${fmt(a)} · ${baseText(b)}${bAt === 1 ? "" : "^" + bAt} = ${fmt(yB)}.`)]);
  const aStep = S("Bestimme a.", [text(`b = ${baseText(b)}.`), line("a = ", num(a, { width: 3, signed: false, decimal: true, mistakes: [mr(y1, `Das ist ${fnm} an der Stelle des Punktes ${pn}. Gesucht ist ${fnm} bei x = 0.`, 0)] }))],
    `Setze ${pn} in ${fnm}(x) = a · ${baseText(b)}ˣ ein.`, `${fnm}(${fmt(x1)}) = a · ${baseText(b)}^${fmt(x1)} muss ${fmt(y1)} ergeben.`, [wl("a bestimmen", `a · ${baseText(b)}^${fmt(x1)} = ${fmt(y1)}.`, undefined, [`a = ${fmt(a)}`])]);
  return { steps: level === 1 ? [bStep, drawStep] : [bStep, aStep, drawStep] };
}

// ===========================================================================

export const knobelK10ExponentiellBlocks: BlockDef[] = [
  block("knobel-exp-seerosen", seerosen),
  block("knobel-exp-ueberholt", ueberholt),
  block("knobel-exp-plusminus", plusminus),
  block("knobel-exp-72", regel72),
  block("knobel-exp-kurve", kurve),
];
