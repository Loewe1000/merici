// Klasse 10 · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu exponentiellen Zusammenhängen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Erst vermuten, dann prüfen. Zahlenlücken und Auswahl mit Rückmeldung.

import type { BlockDef, Content, Level, Rng } from "../types";
import { NAMES } from "./util-k10-k3";
import { block, type Draft, fmt, guess, line, mr, num, pic, pick, pickOne, randInt, retry, rgap, sample, S, tab, text, wl } from "./util-knobel-k10";

const dgap = (answer: number, mistakes: ReturnType<typeof mr>[] = [], extra = {}) => num(answer, { width: 3, signed: false, decimal: false, mistakes, ...extra });

// ===========================================================================
// knobel-exp-seerosen: Seerosen

const FRAC = { 2: "einem Viertel", 3: "einem Achtel", 4: "einem Sechzehntel", 5: "einem Zweiunddreißigstel" } as Record<number, string>;
const FRAC3 = { 2: "einem Neuntel", 3: "einem Siebenundzwanzigstel", 4: "einem Einundachtzigstel" } as Record<number, string>;

/** vier Teiche: die letzten vier Tage, der Anteil halbiert sich rückwärts (Bild im Lösungsweg) */
const ponds = (T: number): Content => pic(16, 5, [1 / 8, 1 / 4, 1 / 2, 1].flatMap((f, i) => {
  const c: [number, number] = [2 + 4 * i, 3];
  return [
    { k: "circle" as const, center: c, r: 1.7, ...(f === 1 ? { fill: "g3" as const } : {}) },
    ...(f < 1 ? [{ k: "sector" as const, center: c, r: 1.7, from: 90, to: 90 + 360 * f, fill: "g3" as const }] : []),
    { k: "text" as const, at: [c[0], 0.5] as [number, number], text: `Tag ${T - 3 + i}` },
  ];
}), `Vier Teiche an den letzten vier Tagen: ein Achtel, ein Viertel, die Hälfte und ganz bedeckt.`);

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
          [{ ...wl("Einen Tag zurück", "Verdoppelt sich die Fläche jeden Tag, dann war sie einen Tag vor dem Ende halb so groß.", undefined, [`Tag ${T} voll, Tag ${T - 1} halb voll`]), show: [ponds(T)] }]),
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
  const m = pick(rng, [3, 4]);
  const part = m === 3 ? "sieben Achtel" : "15 Sechzehntel";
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
      guess(`Wieder wächst nur eine Seerose, voll wäre der Teich am Tag ${T}. Am Tag ${T - 1} fischt ein Gärtner ${part} aller Seerosen heraus. Wie viel später wird der Teich voll?`,
        ["nur ein paar Tage", `etwa ${T} Tage, also doppelt so spät`, "noch viel später"], [], 0),
      S("Rechne nach: An welchem Tag ist der Teich jetzt voll?",
        [text(`Am Tag ${T - 1} ist der Teich halb voll. Dann nimmt der Gärtner ${part} heraus. Der Rest verdoppelt sich weiter jeden Tag.`),
          line("Voll am Tag ", dgap(T + m, [mr(T - 1 + m, `Vergiss nicht: Vor dem Fischen war der Teich nur halb voll, nicht ganz voll.`, 1), mr(2 * T, "Die Seerosen fangen nicht von vorn an. Wie groß ist der Rest, und wie oft muss er sich verdoppeln?", 1)]))],
        "Welcher Anteil des Teichs ist nach dem Fischen noch bedeckt?", "Nimm von der Hälfte den übrig gebliebenen Teil. Wie oft muss er sich verdoppeln, bis 1 erreicht ist?",
        [wl("Was bleibt", `Von der halben Fläche bleibt nur ein Teil von ${2 ** m} übrig.`, undefined, [`1/2 : ${2 ** m} = 1/${2 ** (m + 1)}`]),
          wl("Wieder verdoppeln", `Bis zum ganzen Teich sind es ${m + 1} Verdopplungen ab Tag ${T - 1}.`, undefined, [`${T - 1} + ${m + 1} = ${T + m}`])]),
    ],
  };
}

// ===========================================================================
// knobel-exp-ueberholt: Wer überholt wen?

interface Race { start: number; startB: number; d: number; p: number; n: number }
const exp = (r: Race, n: number) => r.startB * (1 + r.p / 100) ** n;
/** erstes Jahr, in dem B mehr hat als eine Anlage mit dem Zuwachs d (höchstens 80) */
const overtake = (r: Race, d: number) => { let n = 1; while (n <= 80 && exp(r, n) <= r.start + d * n) n++; return n; };

function race(rng: Rng, lowStart: boolean): Race {
  return retry(() => {
    const start = pick(rng, [1000, 2000, 500]);
    const startB = lowStart ? Math.round((start * pick(rng, [0.6, 0.8])) / 10) * 10 : start;
    const d = (start / 1000) * pick(rng, [100, 100, 80, 120]);
    const p = pick(rng, lowStart ? [7, 8, 9, 10] : [5, 6, 7]);
    const r: Race = { start, startB, d, p, n: 0 };
    r.n = overtake(r, d);
    return r.n >= 10 && r.n <= 40 && overtake(r, 2 * d) <= 80 ? r : null;
  });
}

/** beide Verläufe als Graph, nur zur Bestätigung im Lösungsweg */
function raceGraph(r: Race, d: number, n: number, a: string, b: string): Content {
  const xStep = n > 45 ? 10 : 5;
  const xMax = Math.ceil((n + 4) / xStep) * xStep;
  const top = Math.max(exp(r, xMax), r.start + d * xMax);
  const yStep = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000].find((v) => top / v <= 12) ?? 2000000;
  return { t: "coord", xMax, yMax: Math.ceil(top / yStep) * yStep, xStep, yStep, xLabel: "Jahre", yLabel: "Euro", grid: true, keyAs: [],
    graphs: [{ fn: `${r.start} + ${d}*x`, label: a }, { fn: `${r.startB} * ${1 + r.p / 100}^x`, label: b, color: "coral" }] };
}

function ueberholt(level: Level, rng: Rng): Draft {
  const r = race(rng, level === 3);
  const [a, b] = sample(rng, NAMES, 2);
  const eur = (v: number) => `${fmt(Math.round(v))} €`;
  const factor = fmt(1 + r.p / 100);
  const story = text(level === 3
    ? `${a} hat ${eur(r.start)} und legt jedes Jahr ${eur(r.d)} dazu. ${b} hat nur ${eur(r.startB)}, bekommt darauf aber jedes Jahr ${r.p} % Zinsen.`
    : `Oma schenkt ${a} und ${b} je ${eur(r.start)}. ${a} legt jedes Jahr ${eur(r.d)} ins Sparschwein dazu. ${b} legt nichts dazu, bekommt aber jedes Jahr ${r.p} % Zinsen.`);
  const bet = guess(`Wann hat ${b} mehr Geld als ${a}?`, ["nach ungefähr 3 Jahren", "nach ungefähr 10 bis 20 Jahren", "nach mehr als 20 Jahren", "nie"], [story], 3);
  const worked = (d: number, n: number) => [
    wl("Faktor", `${r.p} % Zinsen heißt: jedes Jahr mal ${factor}.`, undefined, [`${b}: ${fmt(r.startB)} · ${factor}ⁿ`]),
    { ...wl("Jahr suchen", `Vergleiche die beiden Jahr für Jahr. Im Graphen siehst du, wo ${b} vorbeizieht.`, undefined, [`Jahr ${n - 1}: ${eur(r.start + d * (n - 1))} gegen ${eur(exp(r, n - 1))}`, `Jahr ${n}: ${eur(r.start + d * n)} gegen ${eur(exp(r, n))}`]), show: [raceGraph(r, d, n, a, b)] },
  ];
  const yearStep = (d: number, n: number, question: string, extraContent: Content[]) => S(question,
    [...extraContent, line("Im Jahr ", dgap(n, [mr(n - 1, `In diesem Jahr hat ${a} noch mehr Geld. Prüfe mit dem Taschenrechner.`, 1), mr(n + 1, `Ein Jahr früher hat ${b} schon mehr. Prüfe mit dem Taschenrechner.`, 1)]))],
    `Berechne das Guthaben von beiden in einem Jahr deiner Wahl. Wer liegt vorn, und in welche Richtung musst du weitersuchen?`,
    `Probiere in Zehnerschritten: Wie steht es nach 10, 20 und 30 Jahren? Dazwischen kannst du dann genauer suchen.`,
    worked(d, n));
  const first = yearStep(r.d, r.n, `In welchem Jahr hat ${b} zum ersten Mal mehr Geld als ${a}?`, [story]);
  if (level === 1) return { steps: [bet, first] };
  if (level === 2) {
    const why = S(`Warum überholt ${b} irgendwann, obwohl der Vorsprung von ${a} am Anfang wächst?`, [pickOne(rng,
      `Der Zuwachs von ${b} wird jedes Jahr größer, der von ${a} bleibt gleich.`, [
        [`Der Zuwachs von ${b} ist schon im ersten Jahr größer als der von ${a}.`, "Rechne beide Zuwächse im ersten Jahr aus und vergleiche."],
        [`Der Zuwachs von ${b} bleibt gleich, ist aber etwas größer als der von ${a}.`, "Prozente vom wachsenden Guthaben ergeben jedes Jahr einen anderen Betrag."],
        [`Der Zuwachs von ${a} wird jedes Jahr kleiner, der von ${b} bleibt gleich.`, `${a} legt jedes Jahr denselben Betrag dazu.`],
      ], 0)], "Vergleiche den Zuwachs in einem frühen Jahr mit dem Zuwachs in einem späten Jahr.", `Wie groß sind ${r.p} % vom Anfangsbetrag, und wie groß sind sie nach vielen Jahren?`,
    [wl("Wachstum erklären", "Prozente beziehen sich auf das, was schon da ist. Deshalb wird der Zuwachs immer größer.")]);
    return { steps: [bet, first, why] };
  }
  const n2 = overtake(r, 2 * r.d);
  const bet2 = guess(`${a} legt ab jetzt von Anfang an doppelt so viel dazu, also ${eur(2 * r.d)} im Jahr. Wie viel später zieht ${b} vorbei?`,
    ["nur einige Jahre später", "erst nach doppelt so vielen Jahren", "gar nicht mehr"], [], 2);
  const second = yearStep(2 * r.d, n2, `${a} legt jedes Jahr ${eur(2 * r.d)} dazu. In welchem Jahr hat ${b} jetzt zum ersten Mal mehr?`, [text(`Bei ${b} bleibt alles gleich: ${eur(r.startB)} und ${r.p} % Zinsen.`)]);
  return { steps: [bet, first, bet2, second] };
}

// ===========================================================================
// knobel-exp-plusminus: Prozent rauf, Prozent runter

/** Anstiege in ganzen Prozent, bei denen auch der aufhebende Rückgang eine ganze Zahl ist */
const CLEAN_UP = Array.from({ length: 9900 }, (_, i) => i + 1).filter((p) => (100 * p) % (100 + p) === 0);

function plusminus(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const p = pick(rng, [10, 20, 25, 30, 40, 50, 60]);
    const S0 = pick(rng, [60, 80, 120, 160, 180, 200, 240, 400]);
    const up = S0 * (1 + p / 100), down = up * (1 - p / 100);
    const change = -(p * p) / 100;
    const story = text(`Ein Laden erhöht den Preis einer Jacke um ${p} %. Später wirbt er: „Jetzt ${p} % billiger!“ Vorher kostete sie ${fmt(S0)} €.`);
    return {
      steps: [
        guess("Was kostet die Jacke jetzt, verglichen mit ganz am Anfang?", ["mehr als am Anfang", "genauso viel", "weniger als am Anfang"], [story], 1),
        S("Rechne nach. Wie viel kostet die Jacke am Ende, und wie hat sich der Preis insgesamt verändert? Ein Minus bedeutet billiger.",
          [story, line("Endpreis: ", num(down, { width: 5, unit: "€", signed: false, mistakes: [mr(S0, "Das Fallen bezieht sich auf den schon erhöhten Preis, nicht auf den alten.", 1)] })),
            line("Veränderung: ", num(change, { width: 5, unit: "%", mistakes: [mr(0, "Die beiden Prozentsätze beziehen sich auf verschieden große Preise.", 1), mr(-change, "Prüfe das Vorzeichen: Ist die Jacke teurer oder billiger geworden?", 1)] }))],
          "Auf welchen Preis bezieht sich „billiger“: auf den alten oder auf den erhöhten?", "Berechne erst den erhöhten Preis. Von ihm geht die zweite Änderung aus.",
          [wl("Anstieg", `Anstieg um ${p} % heißt mal ${fmt(1 + p / 100)}.`, undefined, [`${fmt(S0)} € · ${fmt(1 + p / 100)} = ${fmt(up)} €`]), wl("Fallen", `Fallen um ${p} % heißt mal ${fmt(1 - p / 100)}, bezogen auf den neuen Preis.`, undefined, [`${fmt(up)} € · ${fmt(1 - p / 100)} = ${fmt(down)} €`]), wl("Vergleich", `Insgesamt sind es ${fmt(Math.abs(change))} % weniger als am Anfang.`)]),
      ],
    };
  }
  if (level === 2) {
    const q = pick(rng, [20, 36, 50, 60, 75, 80]);
    const S0 = pick(rng, [50, 80, 120, 160, 200, 250]);
    const after = S0 * (1 - q / 100);
    const back = (100 * q) / (100 - q);
    const story = text(`Im Ausverkauf fällt der Preis eines Fahrrads um ${q} %. Vorher waren es ${fmt(S0)} €. Danach soll wieder der alte Preis gelten.`);
    return {
      steps: [
        guess("Um wie viel Prozent muss der Preis steigen, damit er wieder so hoch ist wie vorher?", ["um weniger Prozent, als er gefallen ist", "um genau so viele Prozent", "um mehr Prozent, als er gefallen ist"], [story], 0),
        S("Berechne den nötigen Anstieg.", [story, line("Anstieg: ", num(back, { width: 5, unit: "%", signed: false, mistakes: [mr(q, "Der Anstieg bezieht sich auf den kleineren Preis, deshalb reichen dieselben Prozent nicht.", 1)] }))],
          "Auf welchen Preis beziehen sich die Prozent des Anstiegs?", "Berechne zuerst den Preis im Ausverkauf. Wie viel fehlt von dort bis zum alten Preis?",
          [wl("Ausverkauf", `Es bleiben ${100 - q} % vom Preis.`, undefined, [`${fmt(S0)} € · ${fmt(1 - q / 100)} = ${fmt(after)} €`]),
            wl("Rückweg", "Der fehlende Betrag wird mit dem neuen, kleineren Preis verglichen.", undefined, [`${fmt(S0 - after)} € : ${fmt(after)} € = ${fmt(back / 100)} = ${fmt(back)} %`])]),
        S("Warum reichen nicht dieselben Prozent wie beim Fallen?", [pickOne(rng, "Beim Steigen zählen die Prozent vom kleineren Preis.", [
          ["Beim Steigen ist ein Prozent weniger als beim Fallen.", "Ein Prozent ist immer ein Hundertstel. Entscheidend ist, wovon."],
          ["Beim Steigen zählen die Prozent vom größeren Preis.", "Nach dem Fallen ist der Preis kleiner. Davon wird gerechnet."],
          ["Beide Male zählen die Prozent vom selben Preis.", "Probiere es mit den Preisen aus der Aufgabe aus."],
        ], 0)], "Von welchem Preis werden die Prozent beim Fallen gerechnet, von welchem beim Steigen?", "Wie groß ist der Preis vor dem Fallen, wie groß danach?",
        [wl("Anderer Grundwert", "Die Prozente bezogen sich beim Fallen auf den großen Preis, beim Steigen auf den kleinen.")]),
      ],
    };
  }
  const p = pick(rng, [10, 20, 30, 40, 50]);
  const S0 = pick(rng, [100, 200, 300, 400, 500]);
  const end = S0 * (1 + p / 100) * (1 - p / 100);
  const story = text(`Zwei Läden verkaufen dieselbe Spielkonsole für ${fmt(S0)} €. Laden A erhöht erst um ${p} % und senkt dann um ${p} %. Laden B senkt erst um ${p} % und erhöht dann um ${p} %.`);
  const price = (first: number) => num(end, { width: 5, unit: "€", signed: false, mistakes: [mr(S0, "Die zweite Änderung bezieht sich auf den neuen Preis, nicht auf den alten.", first)] });
  const cond = CLEAN_UP.map((v) => `x = ${v}`).join(" or ");
  const gapUp = (answer: number) => num(answer, { width: 4, unit: "%", signed: false, decimal: false, accept: cond, distinct: "p",
    acceptMessage: "Bei diesem Anstieg ist der Rückgang zum alten Preis keine ganze Zahl. Rechne ihn nach." });
  return {
    steps: [
      guess("Wo ist die Konsole am Ende billiger?", ["in Laden A", "in Laden B", "in beiden gleich"], [story], 0),
      S("Rechne nach. Was kostet die Konsole am Ende in jedem Laden?", [story, line("Laden A: ", price(0)), line("Laden B: ", price(0))],
        "Mit welchem Faktor rechnest du bei einer Erhöhung, mit welchem bei einer Senkung?", "Schreibe für beide Läden die Rechnung mit den zwei Faktoren auf. Was fällt dir auf?",
        [wl("Faktoren", "Beide Läden nehmen mit denselben zwei Zahlen mal, nur in anderer Reihenfolge.", undefined, [`A: ${fmt(S0)} € · ${fmt(1 + p / 100)} · ${fmt(1 - p / 100)} = ${fmt(end)} €`, `B: ${fmt(S0)} € · ${fmt(1 - p / 100)} · ${fmt(1 + p / 100)} = ${fmt(end)} €`])]),
      S("Knobelfrage: Ein Preis steigt und fällt danach genau auf den alten Preis zurück. Beide Prozentsätze sind ganze Zahlen. Nenne zwei verschiedene Anstiege, für die das geht.",
        [line("Erster Anstieg: ", gapUp(25)), line("Zweiter Anstieg: ", gapUp(100))],
        "Welche Faktoren heben sich auf? Denke an Brüche und ihre Kehrwerte.", "Ein Anstieg auf 5/4 wird durch den Faktor 4/5 aufgehoben. Welche anderen Faktoren haben einen Kehrwert mit ganzen Prozenten?",
        [wl("Kehrwert", "Der zweite Faktor muss der Kehrwert des ersten sein. Beide müssen ganze Prozente ergeben.", undefined, ["1,25 · 0,8 = 1, also +25 % und −20 %", "2 · 0,5 = 1, also +100 % und −50 %"])]),
    ],
  };
}

// ===========================================================================
// knobel-exp-72: Die 72er-Regel

/** genaue Verdopplungszeit in Jahren */
const exactTime = (p: number) => Math.log(2) / Math.log(1 + p / 100);
const tenth = (v: number) => Math.round(v * 10) / 10;

function regel72(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pool = [2, 3, 4, 6, 8, 9, 12];
    const ps = sample(rng, pool, 3).sort((x, y) => x - y);
    const next = pick(rng, [2, 3, 4, 6, 8, 9, 12, 18, 24].filter((v) => !ps.includes(v)));
    const prod = (p: number) => tenth(p * tenth(exactTime(p)));
    return {
      steps: [
        S("So lange dauert es, bis sich Geld auf dem Konto verdoppelt. Rechne für jede Zeile Zinssatz mal Jahre. Fällt dir etwas auf?",
          [tab(["Zinssatz", "Jahre bis doppelt", "Zinssatz mal Jahre"], ps.map((p) => [`${p} %`, fmt(tenth(exactTime(p))), [rgap(prod(p), 1, [mr(tenth(p + tenth(exactTime(p))), "Hier soll malgenommen werden, nicht addiert.", 0)], { width: 5 })]]))],
          "Nimm in jeder Zeile den Zinssatz ohne Prozentzeichen mal die Jahre.", "Vergleiche die drei Ergebnisse miteinander.",
          [wl("Produkte", "Die Produkte sind fast gleich, obwohl Zinssätze und Zeiten sehr verschieden sind.", undefined, ps.map((p) => `${p} · ${fmt(tenth(exactTime(p)))} = ${fmt(prod(p))}`))]),
        S("Erfinde eine Faustzahl: Welche glatte Zahl passt zu allen drei Zeilen ungefähr?",
          [line("Meine Faustzahl: ", num(72, { width: 4, signed: false, decimal: false, accept: "x >= 69 and x <= 74", acceptMessage: "Diese Zahl passt nicht zu deinen Ergebnissen. Wähle eine Zahl in ihrer Nähe." }))],
          "Schau auf deine drei Ergebnisse. Wo liegen sie?", "Gesucht ist eine ganze Zahl, die möglichst nah bei allen dreien liegt.",
          [wl("Faustzahl", "Alle Produkte liegen um 70. Banken rechnen gern mit 72, weil man 72 durch viele Zahlen teilen kann.")]),
        S(`Nutze die berühmte Faustzahl 72: Nach wie vielen Jahren hat sich Geld bei ${next} % ungefähr verdoppelt?`,
          [line("Nach etwa ", num(72 / next, { width: 4, unit: "Jahren", signed: false, decimal: false, mistakes: [mr(72 * next, "Zinssatz mal Jahre soll 72 ergeben. Gesucht sind die Jahre.", 0), mr(100 / next, "Das wäre gleichmäßiges Wachstum ohne Zinseszins.", 0)] }))],
          "Welche Zahl mal Zinssatz ergibt die Faustzahl?", "Stelle die Frage um: Zinssatz mal Jahre ist 72.",
          [wl("Faustregel", "Jahre bis zum Doppelten sind ungefähr 72 durch den Zinssatz.", undefined, [`72 : ${next} = ${fmt(72 / next)}`])]),
      ],
    };
  }
  if (level === 2) {
    const [p, k] = pick(rng, [[6, 3], [9, 3], [12, 3], [8, 4], [12, 4]] as [number, number][]);
    const G = pick(rng, [500, 1000, 2000, 3000, 5000]);
    const T = 72 / p, years = k * T, p2 = (72 * (k + 1)) / years;
    const story = text(`Ein Urgroßvater legt ${fmt(G)} € zu ${p} % Zinsen an und vergisst sie ${years} Jahre lang.`);
    return {
      steps: [
        guess(`Wie viel Geld ist nach ${years} Jahren ungefähr da?`, ["ein bisschen mehr als doppelt so viel", "etwa drei- bis viermal so viel", "mindestens achtmal so viel"], [story], 0),
        S("Rechne es ohne Taschenrechner aus. Die 72er-Regel hilft: Bei p % verdoppelt sich Geld etwa alle 72 : p Jahre.",
          [story, line("Ungefähr ", num(G * 2 ** k, { width: 7, unit: "€", signed: false, decimal: false, mistakes: [mr(G * (1 + (p * years) / 100), "Das wäre ohne Zinseszins. Die Zinsen bringen selbst Zinsen.", 1), mr(G * 2 * k, "Jede Verdopplung nimmt den ganzen Betrag mal 2, nicht plus denselben Betrag.", 1)] }))],
          "Wie lange dauert eine Verdopplung, und wie oft passt das in die Zeit?", "Nach einer Verdopplungszeit ist es doppelt so viel. Was ist nach der zweiten da?",
          [wl("Verdopplungszeit", "Mit der 72er-Regel.", undefined, [`72 : ${p} = ${T}`, `${years} : ${T} = ${k}`]), wl("Verdoppeln", `${k}-mal verdoppeln.`, undefined, [`${fmt(G)} € · 2^${k} = ${fmt(G * 2 ** k)} €`])]),
        S(`Wie hoch müsste der Zinssatz sein, damit in denselben ${years} Jahren doppelt so viel herauskommt wie eben?`,
          [line("Zinssatz: ", num(p2, { width: 4, unit: "%", signed: false, decimal: false, mistakes: [mr(2 * p, "Doppelter Zins ergäbe doppelt so viele Verdopplungen, also viel mehr als das Doppelte.", 0)] }))],
          "Wie viele Verdopplungen mehr braucht man für das Doppelte?", "Du brauchst eine Verdopplung mehr in derselben Zeit. Wie lang darf dann eine Verdopplung dauern?",
          [wl("Eine Verdopplung mehr", "Doppelt so viel Geld bedeutet nur eine Verdopplung zusätzlich.", undefined, [`${years} : ${k + 1} = ${fmt(years / (k + 1))} Jahre je Verdopplung`, `72 : ${fmt(years / (k + 1))} = ${p2} %`])]),
      ],
    };
  }
  // Grenze der 72: Fürs Verdreifachen braucht es eine andere Faustzahl. Selbst finden und benutzen.
  const ps = sample(rng, [2, 3, 4, 6, 8, 9, 12], 3).sort((x, y) => x - y);
  const triple = (p: number) => tenth(Math.log(3) / Math.log(1 + p / 100));
  const prod = (p: number) => tenth(p * triple(p));
  // Höchstens 76 Jahre, damit die Dauer glaubhaft bleibt
  const [p, T, k] = pick(rng, [[6, 19, 2], [6, 19, 3], [6, 19, 4], [3, 38, 2]] as [number, number, number][]);
  const G = pick(rng, [100, 200, 500, 1000, 2000]);
  const years = k * T;
  return {
    steps: [
      S("Die 72 gilt fürs Verdoppeln. So lange dauert es, bis sich Geld verdreifacht. Rechne für jede Zeile Zinssatz mal Jahre.",
        [tab(["Zinssatz", "Jahre bis dreifach", "Zinssatz mal Jahre"], ps.map((z) => [`${z} %`, fmt(triple(z)), [rgap(prod(z), 1, [mr(tenth(z + triple(z)), "Hier soll malgenommen werden, nicht addiert.", 0)], { width: 6 })]]))],
        "Nimm in jeder Zeile den Zinssatz ohne Prozentzeichen mal die Jahre.", "Vergleiche die drei Ergebnisse miteinander.",
        [wl("Produkte", "Auch hier liegen die Produkte nah beieinander.", undefined, ps.map((z) => `${z} · ${fmt(triple(z))} = ${fmt(prod(z))}`))]),
      S("Erfinde die Faustzahl fürs Verdreifachen: Welche ganze Zahl passt zu allen drei Zeilen ungefähr?",
        [line("Meine Faustzahl: ", num(114, { width: 4, signed: false, decimal: false, accept: "x >= 110 and x <= 118", acceptMessage: "Diese Zahl passt nicht zu deinen Ergebnissen. Wähle eine Zahl in ihrer Nähe.", mistakes: [mr(72, "Das ist die Zahl fürs Verdoppeln. Schau auf deine neuen Ergebnisse.", 0)] }))],
        "Wo liegen deine drei Ergebnisse?", "Gesucht ist eine ganze Zahl, die möglichst nah bei allen dreien liegt.",
        [wl("Faustzahl", "Die Produkte liegen zwischen 110 und 117. Man kann gut mit 114 rechnen, weil man 114 durch 2, 3 und 6 teilen kann.")]),
      S(`Rechne jetzt mit 114 und ohne Taschenrechner: ${fmt(G)} € liegen ${years} Jahre lang zu ${p} % Zinsen auf dem Konto. Wie viel ist das ungefähr?`,
        [line("Ungefähr ", num(G * 3 ** k, { width: 7, unit: "€", signed: false, decimal: false, mistakes: [mr(G * 3 * k, "Jede Verdreifachung nimmt den ganzen Betrag mal 3, nicht plus denselben Betrag.", 1), mr(G * (1 + (p * years) / 100), "Das wäre ohne Zinseszins. Die Zinsen bringen selbst Zinsen.", 1), mr(G * 2 ** k, "Hier wird verdreifacht, nicht verdoppelt.", 1)] }))],
        "Wie lange dauert eine Verdreifachung bei diesem Zinssatz?", "Zinssatz mal Jahre ist 114. Wie oft passt diese Zeit in die ganze Dauer?",
        [wl("Verdreifachungszeit", "Mit der neuen Faustzahl.", undefined, [`114 : ${p} = ${T}`, `${years} : ${T} = ${k}`]), wl("Verdreifachen", `${k}-mal verdreifachen.`, undefined, [`${fmt(G)} € · 3^${k} = ${fmt(G * 3 ** k)} €`])]),
    ],
  };
}

// ===========================================================================
// knobel-exp-kurve: Die verschmierten Messwerte

const clock = (h: number) => `${h} Uhr`;
/** Laborbuch: nur zwei Zeilen lesbar */
const log = (rows: [number, number][]): Content => tab(["Uhrzeit", "Bakterien"], rows.map(([h, v]) => [clock(h), fmt(v)]));

function kurve(level: Level, rng: Rng): Draft {
  const clockGap = (s: number, b: number, h1: number) => num(s, { width: 3, unit: "Uhr", signed: false, decimal: false, mistakes: [
    mr(s + 1, `Um diese Uhrzeit sind es noch mehr als eines. Gehe noch weiter zurück.`, 1), mr(s - 1, "Jetzt bist du zu weit zurückgegangen: Ein Bakterium gibt es erst später.", 1), mr(h1 - b, "Zähle die Schritte zurück, nicht die Bakterien.", 1)] });
  const graph = (s: number, b: number, per: number, pts: [number, number][]): Content => {
    const xMax = Math.ceil((pts[1][0] + 1) / 2) * 2, xMin = Math.floor(s / 2) * 2;
    const yStep = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((v) => pts[1][1] / v <= 12) ?? 10000;
    return { t: "coord", xMin, xMax, yMax: Math.ceil(pts[1][1] / yStep) * yStep, yStep, xLabel: "Uhr", yLabel: "Anzahl", keyAs: [],
      graphs: [{ fn: `${b}^((x-${s})/${per})`, domain: [s, pts[1][0]] }], points: pts.map((p, i) => ({ at: p, label: i === 0 ? "P" : "Q", place: "nw" as const })) };
  };
  if (level === 1) {
    const b = pick(rng, [2, 3]);
    const k = b === 2 ? randInt(rng, 4, 7) : randInt(rng, 3, 5);
    const g = pick(rng, [2, 3]);
    const s = randInt(rng, 6, 10);
    const h1 = s + k, h2 = h1 + g;
    const rows: [number, number][] = [[h1, b ** k], [h2, b ** (k + g)]];
    return {
      steps: [
        S("Wann war es ein einziges Bakterium?", [text("Im Labor hat jemand Kaffee verschüttet. Nur zwei Zeilen sind noch lesbar. Die Anzahl wird jede Stunde mit derselben Zahl malgenommen."), log(rows), line("Um ", clockGap(s, b, h1))],
          "Wie oft wurde zwischen den beiden Messungen malgenommen, und womit?", `Von ${clock(h1)} bis ${clock(h2)} sind es ${g} Stunden. Welche Zahl ${g}-mal als Faktor macht aus ${b ** k} die ${b ** (k + g)}?`,
          [wl("Faktor", `In ${g} Stunden wird ${g}-mal mit derselben Zahl malgenommen.`, undefined, [`${fmt(b ** (k + g))} : ${fmt(b ** k)} = ${b ** g}`, `Faktor je Stunde: ${b}`]),
            { ...wl("Zurück", `Rückwärts wird geteilt. Von ${fmt(b ** k)} bis 1 sind es ${k} Schritte.`, undefined, [`${h1} − ${k} = ${s}`]), show: [graph(s, b, 1, rows)] }]),
      ],
    };
  }
  if (level === 2) {
    // Messungen am selben Tag
    const { d, k, j, s } = retry(() => {
      const d = pick(rng, [2, 3]), k = randInt(rng, 3, 5), j = pick(rng, [2, 3]), s = randInt(rng, 1, 5);
      return s + d * (k + j) <= 23 ? { d, k, j, s } : null;
    });
    const h1 = s + d * k, h2 = h1 + d * j;
    const rows: [number, number][] = [[h1, 2 ** k], [h2, 2 ** (k + j)]];
    return {
      steps: [
        S("Wann war es ein einziges Bakterium?", [text("Nur zwei Zeilen im Laborbuch sind lesbar. Diese Bakterien verdoppeln sich regelmäßig, aber nicht jede Stunde."), log(rows), line("Um ", clockGap(s, 2, h1))],
          "Wie oft hat sich die Anzahl zwischen den Messungen verdoppelt?", "Teile die Zeit zwischen den Messungen durch die Zahl der Verdopplungen. So lange dauert eine.",
          [wl("Verdopplungszeit", `In ${d * j} Stunden gibt es ${j} Verdopplungen.`, undefined, [`${fmt(2 ** (k + j))} : ${2 ** k} = ${2 ** j}`, `${d * j} : ${j} = ${d} Stunden je Verdopplung`]),
            { ...wl("Zurück", `Von 1 bis ${2 ** k} sind es ${k} Verdopplungen.`, undefined, [`${h1} − ${k} · ${d} = ${s}`]), show: [graph(s, 2, d, rows)] }]),
      ],
    };
  }
  const q = pick(rng, [2, 3, 4, 5]);
  const c = pick(rng, [20, 50, 80, 100, 200]);
  const g = pick(rng, [2, 3]);
  const h1 = randInt(rng, 8, 11);
  const mid = h1 + g, h2 = h1 + 2 * g, later = h2 + g;
  const v1 = c, v2 = c * q * q, linear = (v1 + v2) / 2;
  const top = [100, 200, 500, 1000, 2000, 5000].find((v) => (c * q ** 3) / v <= 12) ?? 10000;
  const story = text("Zwei Messwerte einer Bakterienkultur sind lesbar. Sie wächst exponentiell, also in gleichen Zeiten immer mit demselben Faktor.");
  const rows: [number, number][] = [[h1, v1], [h2, v2]];
  const gapOf = (v: number, row: number, wrong: ReturnType<typeof mr>[] = []) => num(v, { width: String(v).length + 2, signed: false, decimal: false, mistakes: wrong.map((w) => ({ ...w, row })) });
  return {
    steps: [
      guess(`Wie viele Bakterien waren es um ${clock(mid)}, genau in der Mitte?`, [`genau ${fmt(linear)}`, `weniger als ${fmt(linear)}`, `mehr als ${fmt(linear)}`], [story, log(rows)], 0),
      S(`Berechne die Anzahl um ${clock(mid)}.`, [log(rows), line(`Um ${clock(mid)}: `, gapOf(c * q, 1, [mr(linear, "So wäre es bei gleichem Zuwachs. Hier bleibt aber der Faktor gleich.", 1)]))],
        "Beide Hälften der Zeit sind gleich lang. Was ist dann in beiden gleich?", "In jeder Hälfte wird mit derselben Zahl malgenommen. Welche Zahl zweimal hintereinander ergibt den ganzen Faktor?",
        [wl("Ganzer Faktor", "Von der ersten bis zur zweiten Messung.", undefined, [`${fmt(v2)} : ${fmt(v1)} = ${q * q}`]), wl("Halbe Zeit", `Zweimal derselbe Faktor, also ${q} · ${q}.`, undefined, [`${fmt(v1)} · ${q} = ${fmt(c * q)}`])]),
      S(`Und um ${clock(later)}?`, [line(`Um ${clock(later)}: `, gapOf(c * q ** 3, 0, [mr(v2 + (v2 - v1) / 2, "So wäre es bei gleichem Zuwachs. Hier zählt der Faktor.", 0)]))],
        "Wie weit ist diese Uhrzeit von der zweiten Messung entfernt?", "Der gleiche Zeitabschnitt wie vorhin bringt wieder denselben Faktor.",
        [{ ...wl("Noch ein Abschnitt", `Wieder ${g} Stunden, also noch einmal mal ${q}.`, undefined, [`${fmt(v2)} · ${q} = ${fmt(c * q ** 3)}`]), show: [{ t: "coord", xMin: h1 - 1, xMax: later + 1, yStep: top, yMax: Math.ceil((c * q ** 3) / top) * top, xLabel: "Uhr", yLabel: "Anzahl", keyAs: [], graphs: [{ fn: `${c} * ${q}^((x-${h1})/${g})`, domain: [h1, later] }], dots: [[h1, v1], [mid, c * q], [h2, v2], [later, c * q ** 3]] }] }]),
    ],
  };
}

// ===========================================================================

export const knobelK10ExponentiellBlocks: BlockDef[] = [
  block("knobel-exp-seerosen", seerosen),
  block("knobel-exp-ueberholt", ueberholt),
  block("knobel-exp-plusminus", plusminus),
  block("knobel-exp-72", regel72),
  block("knobel-exp-kurve", kurve),
];
