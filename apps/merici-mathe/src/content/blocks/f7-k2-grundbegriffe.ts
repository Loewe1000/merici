// Klasse 7 · Kapitel 2, Abschnitt 2.1 Grundbegriffe (siehe f7-k2-prozent.ts).

import type { Content, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { pick, randInt, shuffle, text } from "./util-k1b";
import { fgap, fr, m, reduce } from "./util-k7b";
import { NAMES, alsoPct, dreisatz, eur, fmt, mkStep as step, nf, ngap, pc, pgap } from "./util-f7-k2";
import { Draft, draw, choiceM, selM, matchM, isInt, maxDec, r6, DAT, BEGRIFFE } from "./f7-k2-basis";
// Hilfen für die Lösungswege dieser Datei -------------------------------------

/**
 * Lösungsweg anhängen und JEDER Fehlermeldung des Schritts ein `row` geben (Zeile im Lösungsweg).
 * rowOf: feste Zeile oder Funktion von der Meldung auf die Zeile.
 */
function withWorked(s: Step, worked: WorkedLine[], rowOf: number | "keep" | ((message: string) => number)): Step {
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (Array.isArray(o.mistakes)) for (const mm of o.mistakes as { message: string; row?: number }[]) if (rowOf !== "keep") mm.row = typeof rowOf === "number" ? rowOf : rowOf(mm.message);
      Object.values(o).forEach(walk);
    }
  };
  walk(s.content);
  return { ...s, worked };
}

/** Zahl für TeX (Dezimalkomma, Tausenderabstand) */
const tn = (x: number) => nf(x).replace(",", "{,}").replace(/[\u202F\u00A0\u2009 ]/g, "\\,");
const tfrac = (a: number | string, b: number | string) => `\\frac{${a}}{${b}}`;

const DEN_NAME: Record<number, string> = { 3: "Drittel", 4: "Viertel", 5: "Fünftel", 8: "Achtel", 10: "Zehntel", 20: "Zwanzigstel", 100: "Hundertstel" };
const NUM_WORD: Record<number, string> = { 1: "ein", 2: "zwei", 3: "drei" };
/** Bruch in Worten („drei Viertel“, „die Hälfte“) */
const fw = (num: number, den: number): string => (num === 1 && den === 2 ? "die Hälfte" : `${NUM_WORD[num]} ${DEN_NAME[den]}`);

/** bequemer Prozentsatz als Bruch (Zähler, Nenner); 5 % läuft über 10 % */
const EASY: Record<number, [number, number]> = { 1: [1, 100], 5: [1, 20], 10: [1, 10], 20: [1, 5], 25: [1, 4], 40: [2, 5], 50: [1, 2], 75: [3, 4] };

/** Kopfrechnen mit dem Bruch: Erklärsatz und je Rechnung eine Zeile (Regelkasten B, Punkt 4) */
function kopf(ptxt: string, num: number, den: number, G: number, unit: string, five = false): { text: string; calc: string[]; result: number } {
  const v = (x: number) => (unit === "€" ? eur(Math.round(x * 100)) : `${nf(r6(x))}${unit ? " " + unit : ""}`);
  const result = r6((G / den) * num);
  if (five) {
    return { text: `${ptxt} sind die Hälfte von 10 %. Teile durch 10 und halbiere dann.`, calc: [`${v(G)} : 10 = ${v(G / 10)}`, `${v(G / 10)} : 2 = ${v(result)}`], result };
  }
  if (num === 1) {
    return { text: `${ptxt} sind ${fw(num, den)}. Teile durch ${den}.`, calc: [`${v(G)} : ${den} = ${v(result)}`], result };
  }
  const part = G / den;
  return { text: `${ptxt} sind ${fw(num, den)}. Teile durch ${den} und nimm mal ${num}.`, calc: [`${v(G)} : ${den} = ${v(part)}`, `${v(part)} · ${num} = ${v(result)}`], result };
}
/** kopf() für einen bequemen ganzzahligen Prozentsatz */
const kopfP = (p: number, G: number, unit: string) => kopf(`${p} %`, EASY[p][0], EASY[p][1], G, unit, p === 5);

// ===========================================================================
// 2.1 Grundbegriffe der Prozentrechnung
// ===========================================================================


// pgrund-begriffe --------------------------------------------------------

interface BegCtx { key: string; u: string; uOne: string; ud: string; verb: string; verbOne: string; where: string; at: string; G: [number, number, number] }

const BEG_CTX: BegCtx[] = [
  { key: "bus", at: "In der Klasse 7b", u: "Kinder", uOne: "Kind", ud: "Kindern", verb: "fahren mit dem Bus", verbOne: "fährt mit dem Bus", where: "der Klasse 7b", G: [20, 32, 1] },
  { key: "verein", at: "Im Sportverein", u: "Mitglieder", uOne: "Mitglied", ud: "Mitgliedern", verb: "spielen Handball", verbOne: "spielt Handball", where: "des Sportvereins", G: [100, 600, 20] },
  { key: "umfrage", at: "Bei einer Umfrage", u: "Befragte", uOne: "Befragter", ud: "Befragten", verb: "nennen Schwimmen als Lieblingssport", verbOne: "nennt Schwimmen als Lieblingssport", where: "einer Umfrage", G: [50, 400, 10] },
  { key: "tombola", at: "Bei der Tombola", u: "Lose", uOne: "Los", ud: "Losen", verb: "sind Gewinne", verbOne: "ist ein Gewinn", where: "der Tombola", G: [100, 500, 50] },
  { key: "fahrrad", at: "Beim Fahrradcheck", u: "Fahrräder", uOne: "Fahrrad", ud: "Fahrrädern", verb: "haben eine kaputte Lampe", verbOne: "hat eine kaputte Lampe", where: "beim Fahrradcheck", G: [40, 200, 10] },
  { key: "aepfel", at: "In der Kiste", u: "Äpfel", uOne: "Apfel", ud: "Äpfeln", verb: "haben braune Stellen", verbOne: "hat braune Stellen", where: "der Kiste", G: [40, 120, 10] },
  { key: "schule", at: "An der Schule", u: "Kinder", uOne: "Kind", ud: "Kindern", verb: "kommen mit dem Fahrrad", verbOne: "kommt mit dem Fahrrad", where: "der Schule", G: [400, 1000, 50] },
  { key: "aufgaben", at: "Im Test", u: "Aufgaben", uOne: "Aufgabe", ud: "Aufgaben", verb: "löst Ole richtig", verbOne: "löst Ole richtig", where: "im Test", G: [20, 50, 1] },
];

interface Beg3 { key: string; make: (rng: Rng) => { sentence: string; G: string; W: string; P: string } }

const BEG3: Beg3[] = [
  {
    key: "pilze", make: (rng) => {
      const p = pick(rng, [10, 20]);
      const G = pick(rng, [500, 1000, 1500, 2000, 2500, 3000]);
      const unknown = pick(rng, ["G", "W"]);
      const Gs = unknown === "G" ? "x Gramm" : `${fmt(G)} g`;
      const Ws = unknown === "W" ? "x Gramm" : `${fmt((G * p) / 100)} g`;
      return { sentence: `Aus ${Gs} frischen Pilzen werden ${Ws} Trockenpilze. Trockenpilze haben nur noch ${p} % der ursprünglichen Masse.`, G: `${Gs} frische Pilze`, W: `${Ws} Trockenpilze`, P: `${p} %` };
    },
  },
  {
    key: "rosinen", make: (rng) => {
      const G = pick(rng, [2, 4, 6, 8, 10, 12]);
      const unknown = pick(rng, ["G", "W", "P"]);
      const Gs = unknown === "G" ? "x kg" : `${G} kg`;
      const Ws = unknown === "W" ? "x kg" : `${fmt(G / 4)} kg`;
      const Ps = unknown === "P" ? "x %" : "25 %";
      return { sentence: `Beim Trocknen von ${Gs} Weintrauben entstehen ${Ws} Rosinen. Die Rosinen wiegen nur noch ${Ps} der Trauben.`, G: `${Gs} Weintrauben`, W: `${Ws} Rosinen`, P: Ps };
    },
  },
  {
    key: "taschengeld", make: (rng) => {
      const [a, b] = shuffle(rng, NAMES).slice(0, 2);
      const p = pick(rng, [120, 125, 150, 200]);
      const G = pick(rng, [12, 16, 20, 24, 28, 32, 40]);
      const unknown = pick(rng, ["G", "W", "P"]);
      const Gs = unknown === "G" ? "x €" : `${G} €`;
      const Ws = unknown === "W" ? "x €" : `${fmt((G * p) / 100)} €`;
      const Ps = unknown === "P" ? "x %" : `${p} %`;
      return { sentence: `${a} bekommt ${Ws} Taschengeld im Monat. Das sind ${Ps} von ${b}s Taschengeld, das ${Gs} beträgt.`, G: `${Gs} (${b})`, W: `${Ws} (${a})`, P: Ps };
    },
  },
  {
    key: "dorf", make: (rng) => {
      const p = pick(rng, [110, 120, 125, 150]);
      const G = pick(rng, [800, 1200, 1600, 2000, 2400, 3200]);
      const unknown = pick(rng, ["G", "W"]);
      const Gs = unknown === "G" ? "x" : fmt(G);
      const Ws = unknown === "W" ? "x" : fmt((G * p) / 100);
      return { sentence: `Ein Dorf in der Heide hat heute ${Ws} Einwohner. Das sind ${p} % der Einwohnerzahl von vor 20 Jahren. Damals waren es ${Gs} Einwohner.`, G: `${Gs} Einwohner (früher)`, W: `${Ws} Einwohner (heute)`, P: `${p} %` };
    },
  },
  {
    key: "holz", make: (rng) => {
      const p = pick(rng, [60, 70, 80]);
      const G = pick(rng, [50, 100, 150, 200, 250]);
      const unknown = pick(rng, ["G", "W"]);
      const Gs = unknown === "G" ? "x kg" : `${G} kg`;
      const Ws = unknown === "W" ? "x kg" : `${fmt((G * p) / 100)} kg`;
      return { sentence: `Frisch geschlagenes Brennholz wiegt ${Gs}. Nach zwei Jahren Trocknen wiegt es nur noch ${Ws}, das sind ${p} % des Frischgewichts.`, G: `${Gs} (frisch)`, W: `${Ws} (getrocknet)`, P: `${p} %` };
    },
  },
  {
    key: "welpe", make: (rng) => {
      const p = pick(rng, [200, 300, 400, 250]);
      const G = pick(rng, [200, 300, 400, 500, 600]);
      const unknown = pick(rng, ["G", "W", "P"]);
      const Gs = unknown === "G" ? "x Gramm" : `${G} g`;
      const Ws = unknown === "W" ? "x Gramm" : `${fmt((G * p) / 100)} g`;
      const Ps = unknown === "P" ? "x %" : `${p} %`;
      return { sentence: `Ein Hundewelpe wog bei der Geburt ${Gs}. Nach drei Wochen wiegt er ${Ws}, das sind ${Ps} seines Geburtsgewichts.`, G: `${Gs} (Geburt)`, W: `${Ws} (nach drei Wochen)`, P: Ps };
    },
  },
];

export function begriffe(level: Level, rng: Rng): Draft {
  let sentence: string;
  let items: { label: string; term: number }[];
  let context: string;
  let hidden = "";
  let strip: Content | null = null;
  if (level === 3) {
    const c = pick(rng, BEG3);
    hidden = c.key;
    const x = c.make(rng);
    sentence = x.sentence;
    items = [{ label: x.G, term: 0 }, { label: x.W, term: 1 }, { label: x.P, term: 2 }];
    context = "versteckt: " + c.key;
  } else {
    const c = pick(rng, BEG_CTX);
    const p = pick(rng, level === 1 ? [10, 20, 25, 50, 30, 40, 60, 75] : [15, 35, 45, 12, 8, 65, 70, 80, 5]);
    const opts: number[] = [];
    for (let G = c.G[0]; G <= c.G[1]; G += c.G[2]) if (isInt((G * p) / 100)) opts.push(G);
    const G = opts.length ? pick(rng, opts) : 100;
    const W = (G * p) / 100;
    const unknown = pick(rng, ["G", "W", "P"]);
    const Gs = unknown === "G" ? "x" : fmt(G);
    const Ws = unknown === "W" ? "x" : fmt(W);
    const Ps = unknown === "P" ? "x %" : `${p} %`;
    const one = W === 1 && unknown !== "W";
    const uTxt = one ? c.uOne : c.u;
    const verbTxt = one ? c.verbOne : c.verb;
    if (level === 1) {
      sentence = `${Ps} von ${Gs} ${c.ud} ${c.where} ${verbTxt}. ${one ? "Das ist" : "Das sind"} ${Ws} ${uTxt}.`;
    } else {
      sentence = pick(rng, [
        `${Ws} ${uTxt} ${c.where} ${verbTxt}. Das sind ${Ps} von allen ${Gs} ${c.ud}.`,
        `${c.at}: ${Ws} von ${Gs} ${c.ud} ${verbTxt}. Das sind ${Ps}.`,
      ]);
    }
    items = [{ label: `${Gs} ${c.u}`, term: 0 }, { label: `${Ws} ${uTxt}`, term: 1 }, { label: Ps, term: 2 }];
    context = "begriffe: " + c.key;
    if (unknown !== "P") strip = { t: "strip", labels: [Ps, `${100 - p} %`], values: [p, 100 - p], colors: ["green", "gray"], showValues: false, scale: true };
  }
  const shown = shuffle(rng, items);
  const bigW = hidden === "taschengeld" || hidden === "dorf" || hidden === "welpe";
  // p über 100 % steht fest für Taschengeld, Dorf und Welpe, auch wenn p gesucht ist (x %)
  const overHundred = bigW || Number.parseFloat(items[2].label.replace(",", ".")) > 100;
  const gUnknown = /^x\b/.test(items[0].label);
  // Meldung je richtigem Begriff (0 = G, 1 = W, 2 = p %); „auch wenn dort x steht“ nur, wenn dort wirklich x steht
  const why = (term: number): string => term === 0
    ? `Das Ganze (100 %) ist der Grundwert G${gUnknown ? ", auch wenn dort x steht" : ". Mit ihm wird verglichen"}.`
    : term === 1
      ? (overHundred ? "Der Prozentwert W wird mit dem Ganzen verglichen. Hier ist er größer als G, weil p % über 100 % liegt." : "Der Teil vom Ganzen ist der Prozentwert W.")
      : "Die Angabe mit dem %-Zeichen ist der Prozentsatz p %.";
  return {
    context,
    intro: [text(sentence)],
    steps: [withWorked(step(
      "Ordne jeder Angabe den passenden Begriff zu.",
      [matchM(shown.map((i) => i.label), BEGRIFFE, shown.map((i) => i.term), why, (term) => (term === 0 ? 0 : term === 2 ? 1 : 2)), ...(strip ? [strip] : [])],
      hidden === "holz"
        ? "Womit wird verglichen, mit dem frischen oder dem getrockneten Holz? Das ist das Ganze (100 %)."
        : bigW
          ? "Von welcher Angabe werden die Prozente genommen? Das ist das Ganze (100 %)."
          : `Welche Angabe ist das Ganze (100 %): ${shown.map((i) => i.label).join(", ")}? Welche hat das %-Zeichen?`,
      `Das Ganze (100 %) ist der Grundwert G, hier ${items[0].label}. Der Teil davon ist der Prozentwert W, die Angabe mit % ist der Prozentsatz p %. Ein x steht für die gesuchte Größe.`,
      overHundred
        ? "Ist die Angabe mit dem %-Zeichen größer oder kleiner als 100 %? Was heißt das für W und G?"
        : level === 3
          ? `Lies den Satz: ${items[2].label} wovon? Wovon werden die Prozente genommen?`
          : `Die Angabe ${items[2].label} ist p %. Welche der beiden anderen Zahlen ist das Ganze, mit dem verglichen wird?`,
    ), [
      { title: "Grundwert G", text: level === 3 ? `Die ${items[2].label} beziehen sich auf ${items[0].label}. Mit diesem Wert wird verglichen, darum ist er das Ganze (100 %), der Grundwert G.${gUnknown ? " Das x steht für die gesuchte Größe." : ""}` : `Das Ganze entspricht 100 %. Es ist der Grundwert G.${gUnknown ? " Das x steht für die gesuchte Größe." : ""}`, calc: [`G = ${items[0].label}`] },
      { title: "Prozentsatz p %", text: "Die Angabe mit dem %-Zeichen ist der Prozentsatz p %.", calc: [`p % = ${items[2].label}`] },
      { title: "Prozentwert W", text: overHundred ? "Der Prozentwert W wird mit dem Ganzen verglichen. Weil p % über 100 % liegt, ist W größer als G." : `Die Angabe ${items[1].label} ist der Teil vom Ganzen. Das ist der Prozentwert W.`, calc: [`W = ${items[1].label}`] },
    ], 0)],
  };
}


// pgrund-anteil-figur --------------------------------------------------------

const rowwise = (cols: number, rows: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out.push([x, y]);
  return out;
};

/** k zufällige Kästchen (nicht zusammenhängend, damit man zählen muss) */
const scattered = (rng: Rng, cols: number, rows: number, k: number) => shuffle(rng, rowwise(cols, rows)).slice(0, k);

export function anteilFigur(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const k = draw(() => randInt(rng, 3, 97), (x) => x % 10 !== 0);
    const cells = rowwise(10, 10);
    const fullRows = Math.floor(k / 10);
    const singles = k % 10;
    if (rng() < 0.5) {
      const filled = rng() < 0.5 ? cells.slice(0, k) : cells.map(([x, y]) => [y, x] as [number, number]).slice(0, k);
      return {
        steps: [withWorked(step(
          "Gib den gefärbten Anteil des Hunderterfeldes als Bruch mit dem Nenner 100 und in Prozent an.",
          [
            { t: "grid", cols: 10, rows: 10, filled },
            text(fr(fgap(k, [m(100 - k, "Das sind die weißen Kästchen. Gesucht ist der gefärbte Anteil.")]), 100), " = ", pgap(k, [m(100 - k, "Das ist der weiße Anteil. Gesucht ist der gefärbte.")])),
          ],
          "Zähle reihenweise. Wie viele volle Zehner siehst du, wie viele einzelne Kästchen bleiben?",
          `${k} von 100 Kästchen sind gefärbt. Das ist der Bruch mit dem Nenner 100 und damit ${k} %.`,
          "Der Zähler ist die Zahl der gefärbten Kästchen. Wie viel Prozent sind das bei einem Nenner von 100?",
        ), [
          { title: "Gegeben und gesucht", text: "Das ganze Feld hat 100 Kästchen und entspricht 100 %. Gesucht ist der gefärbte Anteil." },
          { title: "Gefärbte Kästchen zählen", text: "Zähle die vollen Zehnerreihen und die einzelnen Kästchen.", calc: [fullRows > 0 ? `${fullRows} · 10 + ${singles} = ${k} Kästchen` : `${k} Kästchen`] },
          { title: "Bruch aufstellen", text: "Der Zähler ist die Anzahl der gefärbten Kästchen. Der Nenner ist die Anzahl aller Kästchen, also 100." },
          { title: "In Prozent", text: `Ein Hundertstel ist 1 %. Also sind ${k} Hundertstel genau ${k} %.`, math: `${tfrac(k, 100)} = ${k}\\,\\%` },
          { title: "Antwort", text: `${k} % des Hunderterfeldes sind gefärbt.` },
        ], (msg) => (msg.startsWith("Das sind") ? 1 : 3))],
      };
    }
    const rowsTxt = fullRows === 1 ? "1 volle Reihe" : `${fullRows} volle Reihen`;
    const singlesTxt = singles === 1 ? "1 einzelnes Kästchen" : `${singles} einzelne`;
    return {
      steps: [withWorked(step(
        `Färbe ${k} % des Hunderterfeldes.`,
        [{ t: "grid", cols: 10, rows: 10, shade: { gap: "shade", answer: k, cells } }],
        "Das Hunderterfeld hat 100 Kästchen. Wie viele Kästchen sind 1 %?",
        `1 % ist 1 Kästchen, also sind ${k} % genau ${k} Kästchen (${rowsTxt} und ${singlesTxt}).`,
        fullRows > 0 ? "Ein Kästchen ist 1 %. Färbe zuerst eine volle Reihe, das sind 10 %." : "Ein Kästchen ist 1 %. Färbe die Kästchen einzeln.",
      ), [
        { title: "Gegeben und gesucht", text: `Das ganze Feld hat 100 Kästchen und entspricht 100 %. Gefärbt werden sollen ${k} %.` },
        { title: "1 % bestimmen", text: "100 Kästchen entsprechen 100 %. Also ist ein Kästchen 1 %.", calc: ["100 Kästchen : 100 = 1 Kästchen"] },
        { title: "Kästchen zählen", text: `${k} % sind ${k} Kästchen. Das sind ${fullRows > 0 ? `${rowsTxt} und ${singlesTxt}` : singlesTxt}.`, calc: [`${k} · 1 Kästchen = ${k} Kästchen`] },
        { title: "Antwort", text: `Färbe ${k} Kästchen.` },
      ], 1)],
    };
  }
  if (level === 2) {
    const [cols, rows] = pick(rng, [[5, 4], [4, 5], [10, 2], [5, 5], [8, 5], [10, 4], [5, 8]] as [number, number][]);
    const n = cols * rows;
    const e = 100 / n;
    const k = draw(() => randInt(rng, 1, n - 1), (x) => x * 2 !== n && x * 4 !== n);
    const p = r6(k * e);
    const teil = (x: number) => (x === 1 ? "1 Teil" : `${x} Teile`);
    if (rng() < 0.55) {
      const red = reduce({ num: k, den: n });
      const g = k / red.num;
      return {
        steps: [withWorked(step(
          "Gib den gefärbten Anteil als vollständig gekürzten Bruch und in Prozent an.",
          [
            { t: "grid", cols, rows, filled: scattered(rng, cols, rows, k) },
            text("gefärbt: ", { frac: { num: fgap(red.num, [m(n - k, "Das sind die weißen Teile.")]), den: fgap(red.den, [m(100, "Die Figur hat keine 100 Teile. Zähle alle Teile.")]), reduce: "error" } }, " = ", pgap(p, [m(k, `${k} ist die Anzahl der gefärbten Teile. Wie viel Prozent sind das von ${n} Teilen?`), m(r6(100 - p), "Das ist der weiße Anteil.")])),
          ],
          `Die Figur hat ${cols} Spalten und ${rows} Reihen. Wie viele Teile sind das, und wie viele davon sind gefärbt?`,
          `${k} von ${n} Teilen sind gefärbt. Das ist der Bruch ${red.num}/${red.den} und damit ${pc(p)}.`,
          red.den !== n
            ? `Rechne ${cols} · ${rows}, das sind alle Teile. Kürze dann den Bruch und überlege, wie viel Prozent ein Teil ist.`
            : "Schreibe den Bruch: gefärbte Teile durch alle Teile. Überlege dann, wie viel Prozent ein Teil ist.",
        ), [
          { title: "Gegeben und gesucht", text: `Die Figur ist das Ganze (100 %). Sie hat ${cols} Spalten und ${rows} Reihen.`, calc: [`${cols} · ${rows} = ${n} Teile`] },
          { title: "Gefärbte Teile zählen", text: "Zähle die gefärbten Teile.", calc: [`${teil(k)} gefärbt`] },
          { title: "Bruch aufstellen und kürzen", text: g === 1 ? "Gefärbte Teile durch alle Teile. Der Bruch lässt sich nicht kürzen." : `Gefärbte Teile durch alle Teile. Kürze mit ${g}.`, math: g === 1 ? tfrac(k, n) : `${tfrac(k, n)} = ${tfrac(red.num, red.den)}` },
          { title: "In Prozent", text: "Ein Teil ist 100 % geteilt durch die Anzahl aller Teile. Nimm das mal die Anzahl der gefärbten Teile.", calc: [`100 % : ${n} = ${nf(e)} %`, `${k} · ${nf(e)} % = ${nf(p)} %`] },
          { title: "Antwort", text: `${nf(p)} % der Figur sind gefärbt.` },
        ], (msg) => (msg.startsWith("Das sind die weißen") ? 1 : msg.includes("keine 100") ? 0 : 3))],
      };
    }
    const dec = !isInt(e);
    return {
      steps: [withWorked(step(
        `Färbe ${pc(p)} der Figur.`,
        [{ t: "grid", cols, rows, shade: { gap: "shade", answer: k, cells: rowwise(cols, rows) } }],
        `Die Figur hat ${n} Teile. Wie viel Prozent ist 1 Teil?`,
        `1 Teil entspricht ${nf(e)} %. Also sind ${pc(p)} genau ${teil(k)}.`,
        `Teile 100 % durch die ${n} Teile. Wie viel Prozent ist dann 1 Teil?`,
      ), [
        { title: "Gegeben und gesucht", text: `Die Figur hat ${n} Teile und entspricht 100 %. Gesucht ist die Anzahl der Teile für ${pc(p)}.` },
        { title: "1 Teil in Prozent", text: "Teile 100 % durch die Anzahl aller Teile.", calc: [`100 % : ${n} = ${nf(e)} %`] },
        dec
          ? { title: "Teile zählen", text: `Wie oft passt ${nf(e)} % in ${pc(p)}? Multipliziere beide Zahlen mit 10, dann teilst du ganze Zahlen.`, calc: [`${nf(p * 10)} : ${nf(e * 10)} = ${teil(k)}`] }
          : { title: "Teile zählen", text: `Wie oft passt ${nf(e)} % in ${pc(p)}?`, calc: [`${pc(p)} : ${nf(e)} % = ${teil(k)}`] },
        { title: "Antwort", text: `Färbe ${teil(k)}.` },
      ], 2)],
    };
  }
  const p = pick(rng, [25, 20, 50, 40, 75, 10, 120, 150, 125, 60, 30, 80]);
  const k = draw(() => pick(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24]), (x) => isInt((x * 100) / p) && (x * 100) / p <= 60 && (x * 100) / p >= 4 && maxDec(x / p, 1) && x / p >= 0.1);
  const whole = (k * 100) / p;
  const widths = [6, 5, 4, 3, 2].filter((w) => k % w === 0 && k / w <= 4);
  const w = widths.length ? widths[0] : k;
  const one = r6(k / p);
  const ku = (x: number) => `${nf(x)} Kästchen`;
  // Bei winzigem 1 %-Wert (unter 0,1 Kästchen) ist der Dreisatz nicht anschaulich: dann nur die Formel
  const ds = one >= 0.1 && maxDec(one, 1);
  const F = ds ? 2 : 1;
  const wegF = ds ? "Weg 2: Formel" : "Formel";
  return {
    context: "figur-ganzes",
    steps: [withWorked(step(
      `Die gefärbte Figur ist ${pc(p)} eines Ganzen. Aus wie vielen Kästchen besteht das Ganze?`,
      [
        { t: "grid", cols: w, rows: k / w, filled: rowwise(w, k / w) },
        text("Das Ganze hat ", ngap(whole, "Kästchen", [
          m(r6((k * p) / 100), `Du hast ${pc(p)} von ${k} berechnet. Die ${k} Kästchen sind aber schon die ${pc(p)}. Gesucht sind 100 %.`),
          m(k, `Die Figur zeigt ${pc(p)}, nicht das Ganze.`),
          m(r6(whole - k), "Das ist nur der Teil, der noch fehlt. Gesucht ist die ganze Figur (100 %)."),
        ]), "."),
      ],
      `${pc(p)} sind ${ku(k)}. Wie viele Kästchen sind dann 1 %?`,
      `${k} Kästchen entsprechen ${pc(p)}. Also entsprechen 100 % genau ${ku(whole)}.`,
      "Du kannst auch die Formel nutzen. Was steht im Zähler der Formel für G, was im Nenner?",
    ), [
      { title: "Gegeben und gesucht", text: `Gegeben: ${ku(k)} entsprechen ${pc(p)}. Gesucht ist das Ganze (100 %).${ds ? ` ${ZWEI_WEGE}` : ""}` },
      ...(ds ? [{
        title: "Weg 1: Dreisatz",
        text: "Rechne von dem gegebenen Prozentsatz auf 1 % und dann auf 100 %.",
        show: [dreisatz(["Prozent", "Kästchen"], [
          { left: [pc(p)], right: [ku(k)] },
          { left: ["1 %"], right: [ku(one)], op: [`: ${p}`] },
          { left: ["100 %"], right: [ku(whole)], op: ["· 100"] },
        ])],
      } as WorkedLine] : []),
      { title: wegF, text: "Die Kästchen sind der Prozentwert W, der Prozentsatz ist p. Setze beides ein.", math: `G = ${tfrac("W \\cdot 100", "p")}` },
      { title: "Eingesetzt", text: "Setze die Zahlen ein und rechne aus.", math: `G = ${tfrac(`${k}\\,\\text{Kästchen} \\cdot 100`, p)} = ${tn(whole)}\\,\\text{Kästchen}` },
      { title: "Antwort", text: `Das Ganze besteht aus ${ku(whole)}.` },
    ], (msg) => (msg.startsWith("Du hast") ? F : 0))],
  };
}

// pgrund-bequeme-saetze ------------------------------------------------------

interface Bequem { p: number; label: Inline[]; text: string; num: number; den: number; dec?: number }

const BEQ: Record<string, Bequem> = {
  "50": { p: 50, label: ["50 %"], text: "50 %", num: 1, den: 2, dec: 0.5 },
  "25": { p: 25, label: ["25 %"], text: "25 %", num: 1, den: 4, dec: 0.25 },
  "10": { p: 10, label: ["10 %"], text: "10 %", num: 1, den: 10, dec: 0.1 },
  "20": { p: 20, label: ["20 %"], text: "20 %", num: 1, den: 5, dec: 0.2 },
  "75": { p: 75, label: ["75 %"], text: "75 %", num: 3, den: 4, dec: 0.75 },
  "1": { p: 1, label: ["1 %"], text: "1 %", num: 1, den: 100, dec: 0.01 },
  "5": { p: 5, label: ["5 %"], text: "5 %", num: 1, den: 20, dec: 0.05 },
  "33": { p: 100 / 3, label: [fr(1, 3, 33), " %"], text: "33⅓ %", num: 1, den: 3 },
  "66": { p: 200 / 3, label: [fr(2, 3, 66), " %"], text: "66⅔ %", num: 2, den: 3 },
  "12": { p: 12.5, label: ["12,5 %"], text: "12,5 %", num: 1, den: 8 },
  "37": { p: 37.5, label: ["37,5 %"], text: "37,5 %", num: 3, den: 8 },
};

const BEQ_UNITS: { u: string; key: string; base: number[] }[] = [
  { u: "€", key: "geld", base: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30] },
  { u: "kg", key: "masse", base: [1, 2, 3, 4, 5, 6, 8, 10, 12] },
  { u: "m", key: "laenge", base: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20] },
  { u: "min", key: "zeit", base: [1, 2, 3, 4, 5, 6, 8, 10, 12] },
  { u: "km", key: "strecke", base: [1, 2, 3, 4, 5, 6, 8, 10, 12] },
  { u: "ml", key: "volumen", base: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20] },
];

export function bequemeSaetze(level: Level, rng: Rng): Draft {
  const rowsP = level === 1
    ? shuffle(rng, ["50", "25", "10"])
    : level === 2
      ? shuffle(rng, ["20", "75", "1"])
      : shuffle(rng, ["33", "66", "12"]);
  const decCol = level < 3;
  const decLine = rowsP.length; // Zeile „Dezimalzahlen“ im Lösungsweg
  let firstGiven = 0;
  const givenOf: number[] = [];
  const rows: Inline[][][] = rowsP.map((key, rowIdx) => {
    const b = BEQ[key];
    const given = level === 3 ? (key === "33" || key === "66" ? 0 : pick(rng, [0, 1])) : pick(rng, [0, 1, 2]);
    givenOf.push(given);
    if (rowIdx === 0) firstGiven = given;
    const unreduced = level === 3 ? [] : [{ ...m(b.p, "Du hast nicht vollständig gekürzt. Teile Zähler und Nenner durch dieselbe Zahl."), row: rowIdx }];
    const denMist = level === 3 ? [{ ...m(100, key === "66" ? "100 ist nicht die Zahl der Teile. Ein Teil ist 33⅓ %. Wie viele solche Teile ergeben 100 %? Das ist der Nenner." : `Im Nenner steht, in wie viele gleiche Teile 100 % geteilt wird. Wie oft passt ${b.text} in 100 %?`), row: rowIdx }] : [{ ...m(100, "Kürze vollständig."), row: rowIdx }];
    const percentCell: Inline[] = given === 0 ? b.label : [pgap(b.p, [{ ...m(b.num, b.den === 8 ? "Ein Achtel von 100 % ist nicht 1 %. Teile 100 % in acht gleiche Teile." : "Der Zähler allein ist nicht der Prozentsatz. Erweitere den Bruch auf den Nenner 100."), row: rowIdx }])];
    const fracCell: Inline[] = given === 1 ? [fr(b.num, b.den)] : [fr(fgap(b.num, unreduced), fgap(b.den, denMist))];
    const row: Inline[][] = [level === 3 && given === 0 ? b.label : percentCell, fracCell];
    if (decCol) row.push(given === 2 ? [nf(b.dec!)] : [ngap(b.dec!, undefined, [{ ...m(b.p, "Als Dezimalzahl: Prozent heißt Hundertstel, also durch 100 teilen."), row: decLine }])]);
    return row;
  });
  const firstB = BEQ[rowsP[0]];
  const bw = (b: Bequem) => fw(b.num, b.den);
  const bruchTip = (b: Bequem) => (b.den === 2 ? "der Bruch ein Halb" : `der Bruch ${bw(b)}`);
  const tableHint = firstB.den === 100 && firstGiven === 0
    ? "Was bedeutet 1 Prozent? Schreibe es als Bruch."
    : level === 3 && firstGiven === 0
      ? (rowsP[0] === "66" ? "66⅔ % sind zwei Teile zu je 33⅓ %. In wie viele solche Teile lässt sich 100 % zerlegen?" : `${firstB.text} ist ein gleicher Teil von 100 %. In wie viele solche Teile lässt sich 100 % zerlegen?`)
    : firstB.den === 100 && firstGiven === 2
      ? "Wie viele Hundertstel sind 0,01? Schreibe sie als Bruch."
    : firstGiven === 0
    ? `Welcher Bruch gehört zu ${firstB.text}, also zu ${firstB.text.replace(" %", "")} von 100${decCol ? "? Und welche Dezimalzahl" : ""}?`
    : firstGiven === 2
      ? `In der ersten Zeile steht die Dezimalzahl ${nf(firstB.dec!)}. Wie viele Hundertstel sind das?`
      : firstB.den === 100
        ? `In der ersten Zeile steht ${bruchTip(firstB)}. Wie viel Prozent und welche Dezimalzahl sind das?`
        : firstB.den === 8
          ? `In der ersten Zeile steht ${bruchTip(firstB)}. Wie viel Prozent ist ein Achtel von 100 %?`
          : `In der ersten Zeile steht ${bruchTip(firstB)}. Erweitere den Bruch auf Hundertstel${decCol ? " und schreibe die Dezimalzahl" : ""}.`;
  const tableRetry = firstB.den === 100 && firstGiven === 0
    ? "Prozent heißt Hundertstel. Wie schreibst du ein Hundertstel als Bruch?"
    : firstB.den === 100 && firstGiven === 2
      ? "Im Nenner steht 100. Der Zähler sagt, wie viele Hundertstel es sind."
    : firstGiven === 0
    ? firstB.den === 3
      ? (firstB.num === 1 ? "Nimm 33⅓ % zwei- und dreimal. Bei welcher Zahl kommst du auf 100 %?" : `${firstB.text} ist das Doppelte von 33⅓ %. Wann kommst du mit 33⅓ % auf 100 %?`)
      : firstB.den === 8
        ? "Wie oft musst du 12,5 % nehmen, bis du 100 % hast? Das ist der Nenner des Bruchs."
        : `Schreibe ${firstB.text} als Bruch mit dem Nenner 100. Kürze dann Zähler und Nenner mit derselben Zahl.`
    : firstGiven === 2
      ? `Schreibe ${nf(firstB.dec!)} als Bruch mit dem Nenner 100. Prüfe dann, ob du kürzen kannst.`
      : firstB.den === 100
        ? "Der Nenner ist schon 100. Was bedeutet der Zähler dann für den Prozentsatz?"
        : firstB.den === 8
          ? firstB.num === 1
            ? "Teile 100 % in acht gleiche Teile. Wie viel Prozent ist ein Teil?"
            : `Ein Achtel von 100 % ist 12,5 %. Wie viele Achtel brauchst du?`
          : `Schreibe ${bw(firstB)} als Bruch mit dem Nenner 100. Der Zähler steht dann für die Prozent.`;
  // Lösungsweg je Zeile in der Richtung, in der die Zeile gegeben ist (Prozent, Bruch oder Dezimalzahl)
  const rowLine = (key: string, given: number): WorkedLine => {
    const b = BEQ[key];
    const pTex = `${tn(b.p)}\\,\\%`;
    if (key === "33" || key === "66" || key === "12" || key === "37") {
      if (given === 1) {
        return { title: b.text, text: key === "12" ? "Teile 100 % in acht gleiche Teile. Ein Achtel ist 12,5 %." : `${fw(b.num, b.den)} von 100 % sind ${b.text}.`, calc: key === "12" ? ["100 % : 8 = 12,5 %"] : [] };
      }
      const why: Record<string, [string, string[]]> = {
        "33": ["Dreimal 33⅓ % sind 100 %. Darum ist 33⅓ % ein Drittel.", ["3 · 33⅓ % = 100 %"]],
        "66": ["66⅔ % sind das Doppelte von 33⅓ %. Das sind zwei Drittel.", ["2 · 33⅓ % = 66⅔ %"]],
        "12": ["Achtmal 12,5 % sind 100 %. Darum ist 12,5 % ein Achtel.", ["8 · 12,5 % = 100 %"]],
        "37": ["37,5 % sind dreimal 12,5 %. Das sind drei Achtel.", ["3 · 12,5 % = 37,5 %"]],
      };
      return { title: b.text, text: why[key][0], calc: why[key][1] };
    }
    if (given === 1) {
      if (b.den === 100) return { title: bw(b), text: "Der Nenner ist schon 100. Der Zähler ist der Prozentsatz.", math: `${tfrac(1, 100)} = 1\\,\\%` };
      const f = 100 / b.den;
      return { title: bw(b), text: `Erweitere mit ${f}, dann steht im Nenner 100. Der Zähler ist der Prozentsatz.`, math: `${tfrac(b.num, b.den)} = ${tfrac(b.num * f, 100)} = ${pTex}` };
    }
    if (given === 2) {
      const g = b.p / b.num;
      return { title: nf(b.dec!), text: `${nf(b.dec!)} sind ${tn(b.p)} Hundertstel, also ${b.text}.${b.den === 100 ? " Der Bruch lässt sich nicht kürzen." : ` Kürze mit ${g}.`}`, math: b.den === 100 ? `${nf(b.dec!).replace(",", "{,}")} = ${tfrac(1, 100)} = 1\\,\\%` : `${nf(b.dec!).replace(",", "{,}")} = ${tfrac(b.p, 100)} = ${tfrac(b.num, b.den)}` };
    }
    const why: Record<string, string> = {
      "50": "50 % heißt 50 von 100. Kürze mit 50. Das ist die Hälfte.",
      "25": "25 % heißt 25 von 100. Kürze mit 25. Das ist ein Viertel.",
      "10": "10 % heißt 10 von 100. Kürze mit 10. Das ist ein Zehntel.",
      "20": "20 % heißt 20 von 100. Kürze mit 20. Das ist ein Fünftel.",
      "75": "75 % heißt 75 von 100. Kürze mit 25. Das sind drei Viertel.",
      "1": "1 % heißt 1 von 100. Der Bruch lässt sich nicht kürzen. Das ist ein Hundertstel.",
      "5": "5 % heißt 5 von 100. Kürze mit 5. Das ist ein Zwanzigstel.",
    };
    return { title: b.text, text: why[key], math: b.den === 100 ? `1\\,\\% = ${tfrac(1, 100)}` : `${pTex} = ${tfrac(b.p, 100)} = ${tfrac(b.num, b.den)}` };
  };
  const decRows = rowsP.filter((_, i) => givenOf[i] !== 2);
  const tableWorked: WorkedLine[] = [
    ...rowsP.map((key, i) => rowLine(key, givenOf[i])),
    ...(decCol && decRows.length ? [{ title: "Dezimalzahlen", text: "Prozent heißt Hundertstel. Teile den Prozentsatz durch 100.", calc: decRows.map((k) => `${BEQ[k].text} : 100 = ${nf(BEQ[k].dec!)}`) }] : []),
  ];
  const tableStep = withWorked(step(
    level === 3 ? "Fülle die Tabelle aus." : "Fülle die Tabelle aus. Kürze die Brüche vollständig.",
    [{ t: "table", head: decCol ? [["Prozentsatz"], ["Bruch"], ["Dezimalzahl"]] : [["Prozentsatz"], ["Bruch"]], rows }],
    tableHint,
    `Bequeme Prozentsätze sind Brüche mit kleinem Nenner. ${rowsP.map((k) => `${BEQ[k].text} sind ${bw(BEQ[k])}${decCol ? ` (${nf(BEQ[k].dec!)})` : ""}.`).join(" ")}`,
    tableRetry,
  ), tableWorked, "keep");
  const key = pick(rng, rowsP);
  const b = BEQ[key];
  const unit = pick(rng, BEQ_UNITS);
  const G1 = level === 3
    ? b.den * pick(rng, [4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40]) * pick(rng, [1, 1, 10])
    : b.den * pick(rng, unit.base) * (b.den >= 20 ? 1 : pick(rng, [1, 1, 10]));
  // G = 100 würde W = p ergeben (der Prozentsatz ließe sich abschreiben)
  const G = G1 === 100 ? 200 : G1;
  const W = (G / b.den) * b.num;
  const five = key === "5";
  const kl = kopf(b.text, b.num, b.den, G, unit.u, five);
  const oneWord = fw(1, b.den);
  const GU = `${fmt(G)} ${unit.u}`;
  const calcStep = withWorked(step(
    "Berechne im Kopf mit dem Bruch.",
    [text(...b.label, ` von ${fmt(G)} ${unit.u} = `, ngap(W, unit.u, [
      { ...m(r6(G / b.den), b.num > 1 ? `Das ist erst ${oneWord}. Du brauchst ${bw(b)}.` : `Das ist ${oneWord}.`), row: 0 },
      { ...m(r6(G - W), `Das ist der Rest. Gesucht sind die ${b.text}.`), row: 0 },
    ]))],
    five
      ? `Wie viel sind 10 % von ${GU}? Was ist die Hälfte davon?`
      : `Du kennst ${b.text} als ${bw(b)}. Wie rechnest du damit ${GU}?`,
    five
      ? `5 % sind die Hälfte von 10 %. ${GU} : 10 = ${nf(G / 10)} ${unit.u}, die Hälfte davon sind ${nf(W)} ${unit.u}.`
      : b.num > 1
        ? `${b.text} sind ${bw(b)}. ${GU} : ${b.den} = ${nf(r6(G / b.den))} ${unit.u}, das mal ${b.num} sind ${nf(W)} ${unit.u}.`
        : `${b.text} sind ${bw(b)}. ${GU} : ${b.den} = ${nf(W)} ${unit.u}.`,
    five
      ? `Rechne ${GU} : 10. Halbiere das Ergebnis danach.`
      : b.num > 1
        ? `${b.text} sind ${bw(b)}. Rechne ${GU} : ${b.den}.`
        : `Teile ${GU} in so viele gleiche Teile, wie der Nenner angibt.`,
  ), [
    { title: `${b.text} von ${GU}`, text: kl.text, calc: kl.calc },
    { title: "Antwort", text: `${b.text} von ${GU} sind ${unit.u === "€" ? eur(Math.round(W * 100)) : `${nf(W)} ${unit.u}`}.` },
  ], 0);
  return { context: "bequem: " + unit.key, steps: [tableStep, calcStep] };
}

// pgrund-ueberschlag ---------------------------------------------------------

const UEB_UNITS = ["€", "kg", "km", "m", "ha", "Punkte", "Einwohner", "ml"];

/** 4 Auswahlwerte: richtig + 3 verschiedene Ablenker (mit gezielter Rückmeldung) */
function estimateChoiceM(rng: Rng, correct: string, wrong: [string, string][]): Content {
  const seen = new Set<string>([correct]);
  const uniq = wrong.filter(([w]) => (seen.has(w) ? false : (seen.add(w), true))).slice(0, 3);
  return choiceM(rng, correct, uniq);
}

/** leicht verschobene „krumme“ Zahl in der Nähe von x (±1 … ±4 %) */
function wobble(rng: Rng, x: number, decimals: number, amp = 0.02, bump = 3): number {
  const f = 1 + (rng() < 0.5 ? -1 : 1) * (0.005 + rng() * amp);
  const y = x * f;
  const scaled = Math.round(y * 10 ** decimals);
  const r = scaled / 10 ** decimals;
  return r === x ? r + 1 / 10 ** Math.max(decimals, 0) * (x >= 10 ? bump : 1) : r;
}

export function ueberschlag(level: Level, rng: Rng): Draft {
  const u = pick(rng, UEB_UNITS);
  const tu = `\\,\\text{${u}}`;
  const q = (x: number) => (u === "€" ? `${nf(x)} €` : `${nf(x)} ${x === 1 && u === "Punkte" ? "Punkt" : u}`);
  const qD = (x: number) => (u === "€" ? `${nf(x)} €` : `${nf(x)} ${DAT[u] ?? u}`);
  /** Nachbar-Prozentsatz als typischer Rundungsfehler */
  const other = (p0: number) => pick(rng, [5, 10, 20, 25, 50, 75].filter((x) => x !== p0 && Math.abs(x - p0) <= 30));
  if (level === 1) {
    const p0 = pick(rng, [10, 20, 25, 50, 1, 5, 75]);
    const G0 = pick(rng, [200, 300, 400, 500, 600, 800, 1000, 1200, 2000, 4000]);
    const est = (G0 * p0) / 100;
    const pw = p0 === 1 ? wobble(rng, 1, 2) : wobble(rng, p0, pick(rng, [1, 2]));
    // Prozentsatz „natürlich“: bis 10 % mit einer Stelle, sonst ganze Prozent
    const p = p0 <= 10 ? Math.round(pw * 10) / 10 : Math.round(pw);
    const G = wobble(rng, G0, 0);
    // nur EIN Stellenwert-Ablenker (sonst ist die Lösung die Mitte einer ×10-Kette)
    // Stellenwert-Ablenker: in der Hälfte der Aufgaben zur Lösung, sonst zum falschen Prozentsatz – der ×10-Partner verrät nichts
    const big = rng() < 0.5;
    const onSol = rng() < 0.5;
    const op = other(p0);
    const oth = r6((G0 * op) / 100);
    const tenX = (v: number): string => q(big ? r6(v * 10) : r6(v / 10));
    const tenMsg = big ? "Stellenwert: Das ist 10-mal zu groß." : "Stellenwert: Das ist 10-mal zu klein.";
    const wrong: [string, string][] = [
      [q(oth), p === p0 ? `Du hast mit ${pc(op)} gerechnet. ${pc(p0)} sind ${fw(EASY[p0][0], EASY[p0][1])}.` : `Du hast mit ${pc(op)} gerechnet. Der nächste bequeme Prozentsatz bei ${pc(p)} ist ${pc(p0)}.`],
      onSol ? [tenX(est), tenMsg] : [tenX(oth), `Das passt nicht zu ${pc(p)}. Runde den Prozentsatz und rechne mit dem Bruch.`],
      [q(G0 - est), `${q(G0 - est)} sind ${q(G0)} minus ${pc(p0)}. Das sind die übrigen ${nf(100 - p0)} %.`],
      [q(est * 2), "Das ist doppelt so viel wie der gesuchte Anteil."],
      // Notnagel, falls oben Werte zusammenfallen
      [tenX(est), tenMsg],
    ].map(([o, msg]) => (o === q(G0) ? [o, `Das ist der ganze Grundwert (100 %). Gesucht sind nur die ${pc(p0)}.`] : [o, msg])) as [string, string][];
    const same = p === p0;
    return {
      steps: [withWorked(step(
        `Überschlage: ${pc(p)} von ${qD(G)} sind ungefähr …`,
        [estimateChoiceM(rng, q(est), wrong)],
        `Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}? Welche runde Zahl liegt nahe bei ${qD(G)}?`,
        `${same ? `${pc(p)} sind ${fw(EASY[p0][0], EASY[p0][1])}` : `${pc(p)} sind ungefähr ${pc(p0)}`} und ${q(G)} sind ungefähr ${q(G0)}. ${pc(p0)} von ${qD(G0)} sind ${q(est)}.`,
        same ? `${pc(p)} sind ${fw(EASY[p0][0], EASY[p0][1])}. Rechne mit einer runden Zahl nahe ${qD(G)}.` : `Runde ${pc(p)} auf ${pc(p0)}. Rechne dann ${pc(p0)} von einer runden Zahl nahe ${qD(G)}.`,
      ), [
        { title: "Gegeben und gesucht", text: `Gegeben: G = ${q(G)}, p % = ${pc(p)}. Gesucht: W ungefähr.` },
        { title: "Runden", text: same ? "Der Prozentsatz ist schon bequem. Runde nur den Grundwert." : "Runde beide Zahlen auf Werte, mit denen du im Kopf rechnen kannst.", calc: same ? [`${q(G)} ≈ ${q(G0)}`] : [`${pc(p)} ≈ ${pc(p0)}`, `${q(G)} ≈ ${q(G0)}`] },
        { title: `${pc(p0)} von ${qD(G0)}`, text: kopfP(p0, G0, u).text, calc: kopfP(p0, G0, u).calc },
        { title: "Antwort", text: `${pc(p)} von ${qD(G)} sind ungefähr ${q(est)}.` },
      ], 2)],
    };
  }
  if (level === 2) {
    const { p0, G0 } = draw(() => ({ p0: pick(rng, [10, 20, 25, 50, 75, 5, 40]), G0: pick(rng, [200, 400, 500, 600, 800, 1000, 2000]) }), (x) => (x.G0 * x.p0) / 100 >= 20);
    const W0 = (G0 * p0) / 100;
    const G = wobble(rng, G0, 0);
    const W = wobble(rng, W0, 0);
    const big0 = rng() < 0.5;
    const onSol = rng() < 0.5;
    const oth = other(p0);
    const tenP = (v: number): [string, string] => (big0 && v * 10 <= 100 ? [pc(v * 10), "Stellenwert: Das ist 10-mal zu groß."] : [pc(r6(v / 10)), "Stellenwert: Das ist 10-mal zu klein."]);
    const big = big0 && p0 * 10 <= 100;
    const wrong: [string, string][] = [
      [pc(oth), "Runde beide Werte und bilde den Bruch Teil durch Ganzes. Welcher bequeme Prozentsatz passt dazu?"],
      onSol ? tenP(p0) : [tenP(oth)[0], `Rechne Teil durch Ganzes mit den gerundeten Werten: ${q(W0)} von ${q(G0)}.`],
      [pc(100 - p0), `Das ist der Anteil, der übrig bleibt. Gesucht sind ${pc(p0)}, der Teil selbst.`],
      [pc(Math.round(G0 / W0)), "Du hast Ganzes durch Teil gerechnet. Rechne Teil durch Ganzes."],
      [pc(p0 * 2), "Das ist doppelt so viel. Prüfe den Bruch Teil durch Ganzes."],
      big ? [pc(r6(p0 / 10)), "Stellenwert: Das ist 10-mal zu klein."] : [pc(p0 * 10), "Stellenwert: Das ist 10-mal zu groß."],
    ];
    return {
      steps: [withWorked(step(
        `Überschlage: Wie viel Prozent sind ${q(W)} von ${qD(G)} ungefähr?`,
        [estimateChoiceM(rng, pc(p0), wrong)],
        `Runde ${q(W)} und ${q(G)} auf bequeme Zahlen. Welchen Bruch bilden sie, wenn du Teil durch Ganzes rechnest?`,
        `${q(W)} sind ungefähr ${q(W0)} und ${q(G)} sind ungefähr ${q(G0)}. Der gekürzte Bruch ist ${reduce({ num: W0, den: G0 }).num}/${reduce({ num: W0, den: G0 }).den}, das sind ${pc(p0)}.`,
        `Runde ${q(W)} auf ${q(W0)} und ${q(G)} auf ${q(G0)}. Bilde dann den Bruch Teil durch Ganzes.`,
      ), [
        { title: "Gegeben und gesucht", text: `Gegeben: W = ${q(W)}, G = ${q(G)}. Gesucht: p % ungefähr.` },
        { title: "Runden", text: "Runde beide Zahlen auf Werte, mit denen du im Kopf rechnen kannst.", calc: [`${q(W)} ≈ ${q(W0)}`, `${q(G)} ≈ ${q(G0)}`] },
        { title: "Bruch kürzen", text: "Teil durch Ganzes ergibt einen Bruch. Kürze ihn, bis du einen bequemen Bruch erkennst.", math: `${tfrac(`${tn(W0)}${tu}`, `${tn(G0)}${tu}`)} = ${tfrac(reduce({ num: W0, den: G0 }).num, reduce({ num: W0, den: G0 }).den)}` },
        { title: "In Prozent", text: `${pc(p0)} sind ${fw(EASY[p0][0], EASY[p0][1])}. So kommst du vom Bruch auf den Prozentsatz.`, math: `${tfrac(EASY[p0][0], EASY[p0][1])} = ${p0}\\,\\%` },
        { title: "Antwort", text: `${q(W)} von ${qD(G)} sind ungefähr ${pc(p0)}.` },
      ], 2)],
    };
  }
  if (rng() < 0.3) {
    if (rng() < 0.5) {
      const p0 = pick(rng, [150, 125]);
      const G0 = p0 === 150 ? pick(rng, [200, 400, 600, 800, 1000]) : pick(rng, [400, 800, 1200]);
      const W0 = (G0 * p0) / 100;
      const p = wobble(rng, p0, 1);
      const W = wobble(rng, W0, 0);
      const wrong: [string, string][] = [
        [q(r6(W0)), "Das ist der gegebene Prozentwert. Bei mehr als 100 % ist der Grundwert kleiner als er."],
        [q(r6(W0 - G0)), "Das ist nur der Teil über 100 %. Gesucht ist der ganze Grundwert (100 %)."],
        [q(r6(W0 + G0)), "Du hast den Grundwert zum Prozentwert addiert."],
        [q(r6(G0 / 10)), "Stellenwert: Das ist 10-mal zu klein."],
        [q(r6(G0 * 10)), "Stellenwert: Das ist 10-mal zu groß."],
      ];
      const part = p0 === 150 ? 3 : 5;
      return {
        steps: [withWorked(step(
          `Überschlage: ${q(W)} sind ${pc(p)} des Grundwerts. Der Grundwert ist ungefähr …`,
          [estimateChoiceM(rng, q(G0), wrong)],
          `Der Prozentwert ist größer als der Grundwert. Wie kannst du ${pc(p)} in 100 % und einen bequemen Rest zerlegen?`,
          p0 === 150
            ? `${pc(p)} sind ungefähr 150 %, das sind 100 % und 50 %. ${q(W0)} besteht aus drei gleichen Teilen zu 50 %. Zwei davon sind ${q(G0)}.`
            : `${pc(p)} sind ungefähr 125 %, das sind 100 % und 25 %. ${q(W0)} besteht aus fünf gleichen Teilen zu 25 %. Vier davon sind ${q(G0)}.`,
          p0 === 150
            ? `Rechne ${q(W0)} : 3. Wie viel Prozent des Grundwerts sind das?`
            : `Rechne ${q(W0)} : 5. Wie viel Prozent des Grundwerts sind das?`,
        ), [
          { title: "Gegeben und gesucht", text: `Gegeben: W = ${q(W)}, p % = ${pc(p)}. Gesucht: G ungefähr.` },
          { title: "Runden", text: "Runde beide Zahlen auf Werte, mit denen du im Kopf rechnen kannst.", calc: [`${pc(p)} ≈ ${p0} %`, `${q(W)} ≈ ${q(W0)}`] },
          p0 === 150
            ? { title: "150 % zerlegen", text: "150 % sind das Ganze und noch die Hälfte, also drei Hälften. Teile den Prozentwert durch 3, das sind 50 %. Das Doppelte davon sind 100 %.", calc: [`${q(W0)} : 3 = ${q(W0 / part)}`, `${q(W0 / part)} · 2 = ${q(G0)}`] }
            : { title: "125 % zerlegen", text: "125 % sind das Ganze und noch ein Viertel, also fünf Viertel. Teile den Prozentwert durch 5, das sind 25 %. Das Vierfache davon sind 100 %.", calc: [`${q(W0)} : 5 = ${q(W0 / part)}`, `${q(W0 / part)} · 4 = ${q(G0)}`] },
          { title: "Antwort", text: `Der Grundwert ist ungefähr ${q(G0)}.` },
        ], 2)],
      };
    }
    const G0 = pick(rng, [400, 800, 1200, 2000]);
    const W0 = G0 / 200;
    const p = wobble(rng, 0.5, 2);
    const wrong: [string, string][] = [
      [q(r6(W0 * 100)), `${q(W0)} sind 1 % von ${qD(r6(W0 * 100))}. 0,5 % ist nur die Hälfte von 1 %.`],
      [q(r6(W0 * 10)), `${q(W0)} sind 10 % von ${qD(r6(W0 * 10))}, nicht 0,5 %.`],
      [q(r6(G0 / 10)), `${q(W0)} sind dann 5 % von ${qD(r6(G0 / 10))}, nicht 0,5 %.`],
      [q(r6(G0 * 10)), `${q(W0)} sind dann 0,05 % von ${qD(r6(G0 * 10))}, nicht 0,5 %.`],
    ];
    return {
      steps: [withWorked(step(
        `Überschlage: ${q(W0)} sind ${pc(p)} des Grundwerts. Der Grundwert ist ungefähr …`,
        [estimateChoiceM(rng, q(G0), wrong)],
        `Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}? Wie viel ist dann 1 %?`,
        `${pc(p)} sind ungefähr 0,5 %. Das ist die Hälfte von 1 %, also sind 1 % genau ${q(W0 * 2)}. 100 % sind ${q(G0)}.`,
        `Runde ${pc(p)} auf 0,5 %. Das ist die Hälfte von 1 %.`,
      ), [
        { title: "Gegeben und gesucht", text: `Gegeben: W = ${q(W0)}, p % = ${pc(p)}. Gesucht: G ungefähr.` },
        { title: "Runden", text: "Runde den Prozentsatz auf einen bequemen Wert.", calc: [`${pc(p)} ≈ 0,5 %`] },
        { title: "Von 0,5 % auf 100 %", text: "0,5 % ist die Hälfte von 1 %. Also ist 1 % das Doppelte von W. Dann sind 100 % das Hundertfache davon.", calc: [`${q(W0)} · 2 = ${q(W0 * 2)}`, `${q(W0 * 2)} · 100 = ${q(G0)}`] },
        { title: "Antwort", text: `Der Grundwert ist ungefähr ${q(G0)}.` },
      ], 2)],
    };
  }
  const { p0, G0 } = draw(() => ({ p0: pick(rng, [10, 20, 25, 50, 5, 75]), G0: pick(rng, [200, 300, 400, 500, 600, 800, 1000, 1200]) }), (x) => (x.G0 * x.p0) / 100 >= 20 && isInt((x.G0 * x.p0) / 100) && ((x.G0 * x.p0) / 100) % 10 === 0);
  const W0 = (G0 * p0) / 100;
  const p = Math.round(wobble(rng, p0, pick(rng, [1, 2])) * 10) / 10;
  const W = wobble(rng, W0, 0, 0.008, 1);
  const big = rng() < 0.5;
  const onSol = rng() < 0.5;
  const tiny = rng() < 0.5; // „p % vom Prozentwert“ ist immer die kleinste Option – nur in der Hälfte der Aufgaben
  const oth = r6((W0 * 100) / other(p0));
  const okDec = (x: number) => maxDec(x, 1);
  // Partner des Stellenwert-Ablenkers: Lösung oder ein (darstellbarer) falscher Wert
  const base = onSol ? G0 : okDec(oth) ? oth : G0 + W0;
  const tenX = (v: number): string => q(big ? r6(v * 10) : r6(v / 10));
  const tenMsg = big ? "Stellenwert: Das ist 10-mal zu groß." : "Stellenwert: Das ist 10-mal zu klein.";
  const wrong: [string, string][] = ([
    [q(oth), `Welcher bequeme Prozentsatz liegt am nächsten an ${pc(p)}?`],
    tiny
      ? [q(r6((W0 * p0) / 100)), `Du hast den Prozentsatz vom Prozentwert berechnet. ${q(W)} sind schon der Teil. Gesucht ist das Ganze (100 %).`]
      : [q(G0 + W0), "Du hast den Prozentwert zum Grundwert addiert. Der Prozentwert ist schon ein Teil des Grundwerts."],
    [tenX(base), onSol ? tenMsg : `Das passt nicht zu ${pc(p)}. Runde den Prozentsatz und rechne mit dem Bruch.`],
    [q(r6(W0 * 2)), "Prüfe, wie oft der bequeme Prozentsatz in 100 % passt."],
    [q(r6((W0 * 100) / (p0 === 50 ? 25 : 50))), `Welcher bequeme Prozentsatz liegt am nächsten an ${pc(p)}?`],
    big ? [q(r6(G0 / 10)), "Stellenwert: Das ist 10-mal zu klein."] : [q(G0 * 10), "Stellenwert: Das ist 10-mal zu groß."],
  ] as [string, string][]).filter(([x]) => !x.includes(",") || x.split(",")[1].replace(/\D/g, "").length <= 1);
  return {
    steps: [withWorked(step(
      `Überschlage: ${q(W)} sind ${pc(p)} des Grundwerts. Der Grundwert ist ungefähr …`,
      [estimateChoiceM(rng, q(G0), wrong)],
      p0 === 75 ? `Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}? Welcher Bruch ist das?` : `Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}? Wie oft passt er in 100 %?`,
      p0 === 75
        ? `${pc(p)} sind ungefähr 75 %, das sind drei Viertel. ${q(W0)} : 3 sind ${q(W0 / 3)}, das ist ein Viertel. Mal 4 sind ${q(G0)}.`
        : `${pc(p)} sind ungefähr ${p0} % und ${q(W)} sind ungefähr ${q(W0)}. ${p0} % passen ${100 / p0}-mal in 100 %, also sind 100 % ungefähr ${q(G0)}.`,
      p0 === 75
        ? `Runde ${q(W)} auf ${q(W0)} und ${pc(p)} auf 75 %. Welcher Bruch ist 75 %?`
        : `Runde ${q(W)} auf ${q(W0)} und ${pc(p)} auf ${pc(p0)}.`,
    ), [
      { title: "Gegeben und gesucht", text: `Gegeben: W = ${q(W)}, p % = ${pc(p)}. Gesucht: G ungefähr.` },
      { title: "Runden", text: "Runde beide Zahlen auf Werte, mit denen du im Kopf rechnen kannst.", calc: [`${pc(p)} ≈ ${p0} %`, `${q(W)} ≈ ${q(W0)}`] },
      p0 === 75
        ? { title: "75 % zu 100 %", text: "75 % sind drei Viertel vom Grundwert. Teile den Prozentwert durch 3, das ist ein Viertel. Mal 4 ist das Ganze.", calc: [`${q(W0)} : 3 = ${q(W0 / 3)}`, `${q(W0 / 3)} · 4 = ${q(G0)}`] }
        : p0 === 5
          ? { title: "5 % zu 100 %", text: "5 % sind die Hälfte von 10 %. Verdopple den Prozentwert, das sind 10 %. Mal 10 ist das Ganze.", calc: [`${q(W0)} · 2 = ${q(W0 * 2)}`, `${q(W0 * 2)} · 10 = ${q(G0)}`] }
          : { title: `${p0} % zu 100 %`, text: `${p0} % sind ${fw(EASY[p0][0], EASY[p0][1])} vom Grundwert. Der Grundwert ist also ${EASY[p0][1]}-mal so groß wie der Prozentwert.`, calc: [`${q(W0)} · ${EASY[p0][1]} = ${q(G0)}`] },
      { title: "Antwort", text: `Der Grundwert ist ungefähr ${q(G0)}.` },
    ], 2)],
  };
}

// pgrund-plausibel -----------------------------------------------------------

const PLAUS = ["könnte stimmen", "könnte nicht stimmen"];
const STIMMT = ["stimmt", "stimmt nicht"];

/** Aussage mit Urteil, Begründung (Fehlermeldung und Lösungsweg) und Rechnung; p0 = bequemer Prozentsatz, mit dem überschlagen wird */
interface Stmt { s: string; ok: boolean; text: string; calc: string[]; p0?: number }

const BEQ_P = [10, 20, 25, 50, 75];

export function plausibel(level: Level, rng: Rng): Draft {
  const u = pick(rng, ["", " €", " kg", " m", " km", " l"]);
  const q = (x: number) => nf(x) + u;
  const unitTxt = u.trim();
  // Zahl mit Einheit im Lösungsweg (Geld mit zwei Stellen bei Cent)
  const qe = (x: number) => (unitTxt === "€" ? eur(Math.round(x * 100)) : q(x));
  const krumm = () => draw(() => randInt(rng, 12, 88), (x) => x % 5 !== 0);
  /** Zerlegung eines Prozentsatzes über 100 %: das Ganze plus ein bequemer Rest */
  const over = (p: number, G: number): { text: string; calc: string[]; total: number } => {
    const r = p - 100;
    if (r === 100) return { text: "200 % sind das Doppelte vom Ganzen. Rechne mal 2.", calc: [`${qe(G)} · 2 = ${qe(G * 2)}`], total: G * 2 };
    const k = kopfP(r, G, unitTxt);
    return { text: `${p} % sind das Ganze und noch ${r} % dazu. ${k.text}`, calc: [...k.calc, `${qe(G)} + ${qe(k.result)} = ${qe(G + k.result)}`], total: G + k.result };
  };
  /** richtig, bequemer Prozentsatz */
  const trueEasy = (): Stmt => {
    const p = pick(rng, BEQ_P);
    const G = pick(rng, [40, 60, 80, 120, 160, 200, 240, 360, 400]) * pick(rng, [1, 1, 10]);
    const W = (G * p) / 100;
    if (level === 1) {
      return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: true, text: `Der Prozentwert ${qe(W)} ist kleiner als das Ganze ${qe(G)}. Das passt zu ${p} %, denn das sind weniger als 100 %.`, calc: [] };
    }
    const k = kopfP(p, G, unitTxt);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: true, text: k.text, calc: k.calc };
  };
  /** richtig, krummer Prozentsatz (Stufe 1: nur größer/kleiner; Stufe 2: höchstens 3 Prozentpunkte neben einem bequemen Wert) */
  const trueHard = (): Stmt => {
    if (level === 1) {
      const p = krumm();
      const G = draw(() => randInt(rng, 3, 90) * 10, (g) => g !== 100 && isInt((g * p) / 100));
      const W = (G * p) / 100;
      return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: true, text: `Der Prozentwert ${qe(W)} ist kleiner als das Ganze ${qe(G)}. Das passt zu ${p} %, denn das sind weniger als 100 %.`, calc: [] };
    }
    const p0 = pick(rng, BEQ_P);
    const p = p0 + pick(rng, p0 === 10 ? [-2, -1, 1, 2] : [-3, -2, -1, 1, 2, 3]);
    const G = draw(() => randInt(rng, 3, 45) * 20, (g) => g !== 100 && isInt((g * p) / 100));
    const W = (G * p) / 100;
    const k = kopfP(p0, G, unitTxt);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: true, text: `Rechne mit ${p0} %, das liegt nahe bei ${p} %. ${k.text} ${qe(W)} liegt nahe an ${qe(k.result)}.`, calc: [`${p} % ≈ ${p0} %`, ...k.calc], p0 };
  };
  /** falsch: Prozentwert größer als Grundwert bei p < 100 % (krummer oder bequemer Prozentsatz) */
  const bigger = (easy: boolean): Stmt => {
    const p = easy ? pick(rng, BEQ_P) : krumm();
    const G = easy ? pick(rng, [40, 60, 80, 120, 160, 200, 240, 360, 400]) : randInt(rng, 120, 900);
    const W = randInt(rng, G + 10, Math.round(G * 1.4));
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, text: `${p} % sind weniger als 100 %. Der Prozentwert muss kleiner als ${qe(G)} sein, hier steht aber ${qe(W)}.`, calc: [] };
  };
  const offByEstimate = (): Stmt => {
    const p0 = pick(rng, [10, 25, 50, 75, 20]);
    const p = p0 + pick(rng, [-2, -1, 1, 2]);
    let G = randInt(rng, 10, 45) * 20;
    if (G === 100) G = 120;
    const exact = (G * p) / 100;
    const W = Math.round(exact * pick(rng, [0.4, 0.5, 1.8, 2.2, 2.5]));
    const k = kopfP(p0, G, unitTxt);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, text: `Rechne mit ${p0} %, das liegt nahe bei ${p} %. ${k.text} ${qe(W)} liegt weit daneben.`, calc: [`${p} % ≈ ${p0} %`, ...k.calc], p0 };
  };
  const over100True = (): Stmt => {
    const p = pick(rng, [110, 120, 125, 150, 200]);
    const G = pick(rng, [20, 40, 60, 80, 140, 120, 160]);
    const W = (G * p) / 100;
    const o = over(p, G);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: true, text: o.text, calc: o.calc };
  };
  const over100False = (): Stmt => {
    const p = pick(rng, [110, 120, 150, 200]);
    const G = pick(rng, [20, 40, 50, 60, 80, 120]);
    if (rng() < 0.5) {
      const W = G - pick(rng, [2, 5, 10]);
      return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, text: `${p} % sind mehr als 100 %. Der Prozentwert muss größer als ${qe(G)} sein, hier steht aber ${qe(W)}.`, calc: [] };
    }
    const exact = (G * p) / 100;
    const W = exact + pick(rng, [-2, -1, 1, 2]);
    const o = over(p, G);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, text: `${o.text} Das ergibt ${qe(exact)}, nicht ${qe(W)}.`, calc: o.calc };
  };
  const nearMiss = (): Stmt => {
    const p = pick(rng, [10, 25, 50, 20]);
    const G = draw(() => randInt(rng, 11, 99) * (p === 10 ? 1 : 4), (g) => g !== 100 && (isInt((g * p) / 100) || p === 10));
    const exact = r6((G * p) / 100);
    const W = exact + pick(rng, [-1, 1]);
    const k = kopfP(p, G, unitTxt);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, text: `${k.text} Das ergibt genau ${qe(exact)}, nicht ${qe(W)}.`, calc: k.calc };
  };
  let makers: (() => Stmt)[];
  if (level === 1) {
    // Bequem und krumm kommen bei beiden Urteilen vor: Entscheidend ist nur „W größer als G?“
    const pool = [() => bigger(true), () => bigger(false), trueEasy, trueHard];
    makers = shuffle(rng, [...pool, pick(rng, pool)]).slice(0, 4);
  } else if (level === 2) makers = shuffle(rng, [offByEstimate, offByEstimate, trueHard, trueHard, pick(rng, [() => bigger(false), trueHard, offByEstimate])]).slice(0, 4);
  else makers = shuffle(rng, [over100True, over100False, nearMiss, pick(rng, [over100True, trueEasy, nearMiss, over100False])]);
  const stmts = makers.map((f) => f());
  if (new Set(stmts.map((s) => s.s)).size < stmts.length) return plausibel(level, rng);
  const opts = level === 3 ? STIMMT : PLAUS;
  const pFirst = Number.parseFloat(stmts[0].s);
  const pcF = stmts[0].s.split(" ").slice(0, 2).join(" ");
  const gTxt = (stmts[0].s.split(" von ")[1] ?? "").split(" sind ")[0] ?? "";
  const verdict = (s: Stmt) => (s.ok ? opts[0] : opts[1]);
  const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const last = stmts[stmts.length - 1];
  const gLast = (last.s.split(" von ")[1] ?? "").split(" sind ")[0] ?? "";
  const first = stmts[0];
  // Ein Tipp für alle Zeilen (Plan), der zweite Tipp nennt den ersten Zwischenschritt einer Zeile
  const hintP = level === 1
    ? `Prüfe bei jeder Aussage: Muss der Prozentwert bei ${last.s.split(" ")[0]} % kleiner oder größer als der Grundwert sein?`
    : level === 2
      ? `Welcher bequeme Prozentsatz liegt nahe bei ${pcF}? Wie groß wäre dann der Prozentwert?`
      : pFirst > 100
        ? `Zerlege ${pcF} in 100 % und einen bequemen Rest. Wie viel ist der Rest vom Grundwert ${gTxt}?`
        : `Welcher Bruch passt zu ${pcF}? Wie viel ist das von ${gTxt}?`;
  const retryP = level === 1
    ? `Vergleiche in der letzten Aussage den Prozentwert ${(last.s.split(" sind ")[1] ?? "").replace(/\.$/, "")} mit dem Grundwert ${gLast}. Passt das zu ${last.s.split(" ").slice(0, 2).join(" ")}?`
    : level === 2
      ? (first.p0 ? `Runde ${pcF} auf ${first.p0} %. Wie viel sind ${first.p0} % von ${gTxt}?` : `Der Prozentsatz ${pcF} ist kleiner als 100 %. Vergleiche den Prozentwert in der ersten Aussage mit ${gTxt}.`)
      : pFirst > 100
        ? (pFirst === 200 ? "200 % sind das Doppelte vom Ganzen. Wie viel ist das in der ersten Aussage?" : `Zerlege ${pcF} in 100 % und ${nf(pFirst - 100)} %. Wie viel sind ${nf(pFirst - 100)} % von ${gTxt}?`)
        : (EASY[pFirst] ? `Wie viel ist ${fw(EASY[pFirst][0], EASY[pFirst][1])} von ${gTxt}? Vergleiche mit der ersten Aussage.` : `Rechne ${pcF} von ${gTxt} aus und vergleiche.`);
  const nOk = stmts.filter((s) => s.ok).length;
  const selR = (s: Stmt, i: number) => {
    const g = selM(opts, s.ok ? 0 : 1, () => `Die Aussage ${verdict(s)}. ${s.text}`);
    return { ...g, ...(g.mistakes ? { mistakes: g.mistakes.map((x) => ({ ...x, row: i })) } : {}) };
  };
  return {
    steps: [withWorked(step(
      level === 1 ? "Könnte die Aussage stimmen? Entscheide ohne genaues Rechnen." : level === 2 ? "Könnte die Aussage stimmen? Überschlage mit einem bequemen Prozentsatz." : "Stimmt die Aussage genau? Rechne mit bequemen Prozentsätzen nach.",
      [{ t: "table", head: [["Aussage"], ["Urteil"]], rows: stmts.map((s, i) => [[s.s], [selR(s, i)]]) }],
      hintP,
      `Bei ${nOk} von ${stmts.length} Aussagen gilt: ${opts[0]}. Bei den übrigen gilt: ${opts[1]}.`,
      retryP,
    ), stmts.map((s): WorkedLine => ({ title: s.s.replace(" sind ", " = ").replace(/\.$/, ""), text: `${upper(verdict(s))}. ${s.text}`, ...(s.calc.length ? { calc: s.calc } : {}) })), "keep")],
  };
}

// pgrund-je-desto -------------------------------------------------------------

const GK = ["größer", "kleiner"];

/** Wert mit Einheit (Geld mit zwei Stellen bei Cent) */
const vu = (x: number, u: string): string => (u === "€" ? eur(Math.round(x * 100)) : `${nf(x)} ${u}`);

/** Dreisatz-Schema für W gesucht (Prozent | Wert), mit Einheit */
const dsW = (G: number, p: number, W: number, u: string): Content => dreisatz(["Prozent", "Wert"], [
  { left: ["100 %"], right: [vu(G, u)] },
  { left: ["1 %"], right: [vu(G / 100, u)], op: [": 100"] },
  { left: [pc(p)], right: [vu(W, u)], op: [`· ${nf(p)}`] },
]);
/** Formel für W, eingesetzt (höchstens zwei Gleichheitszeichen) */
const fW = (G: number, p: number, W: number, u: string): string => `W = ${tfrac(`${tn(G)}\\,\\text{${u}} \\cdot ${tn(p)}`, 100)} = ${tn(W)}\\,\\text{${u}}`;
/** Dreisatz-Schema für p % gesucht (Wert | Prozent), `one` = Einheit im Singular */
const dsP = (G: number, W: number, p: number, u: string, one: string): Content => dreisatz(["Wert", "Prozent"], [
  { left: [`${fmt(G)} ${u}`], right: ["100 %"] },
  { left: [`1 ${one}`], right: [pc(100 / G)], op: [`: ${fmt(G)}`] },
  { left: [`${fmt(W)} ${u}`], right: [pc(p)], op: [`· ${fmt(W)}`] },
]);
const fP = (G: number, W: number, p: number, u: string): string => `p = ${tfrac(`${tn(W)}\\,\\text{${u}}`, `${tn(G)}\\,\\text{${u}}`)} \\cdot 100 = ${alsoPct(tn(p))}`;
/** Einheit im Dativ („von 40 Punkten“) */
const dat = (u: string): string => DAT[u] ?? u;
const ZWEI_WEGE = "Dafür gibt es zwei Wege. Du brauchst nur einen davon.";

export function jeDesto(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kind = pick(rng, ["pW", "GW", "Gp"]);
    const dirWord = pick(rng, ["größer", "kleiner"]);
    // G = 100 bleibt draußen: Dann wären Prozentsatz und Prozentwert zahlengleich
    const G = pick(rng, [200, 300, 400, 500, 600, 800, 1000]);
    const p = pick(rng, [10, 20, 25, 50]);
    const u = pick(rng, ["€", "kg", "m", "Punkte"]);
    const q = (x: number) => `${nf(x)} ${u}`;
    const calc = (pp: number, gg: number) => `${pp} % von ${nf(gg)} ${DAT[u] ?? u} = ${q((pp * gg) / 100)}`;
    const p2 = p * 2;
    const G2 = G * 2;
    // Beispiele: gleiches G, verschiedene p · gleiches p, verschiedene G · gleiches W · alles verschieden
    const ex = (a: string, b: string): [string, string[]] => [`${a} und ${b}`, [a, b]];
    const exPW = ex(calc(p, G), calc(p2, G));
    const exGW = ex(calc(p, G), calc(p, G2));
    const exGp = ex(calc(p2, G), calc(p, G2));
    const exMix = ex(calc(p, G), calc(p2, G + 100));
    // Die Aussage hat eine Lücke für die Richtung (größer/kleiner): Das Kind wählt Beispiel UND Richtung
    const d0 = GK.indexOf(dirWord);
    let head: string;
    let tail: string;
    let dirAnswer: number;
    let correct: [string, string[]];
    if (kind === "pW") {
      head = `Bei gleichem Grundwert gilt: Je ${dirWord} der Prozentsatz, desto `;
      tail = " der Prozentwert.";
      dirAnswer = d0;
      correct = exPW;
    } else if (kind === "GW") {
      head = `Bei gleichem Prozentsatz gilt: Je ${dirWord} der Grundwert, desto `;
      tail = " der Prozentwert.";
      dirAnswer = d0;
      correct = exGW;
    } else {
      head = `Bei gleichem Prozentwert gilt: Je ${dirWord} der Grundwert, desto `;
      tail = " der Prozentsatz.";
      dirAnswer = 1 - d0;
      correct = exGp;
    }
    const exWhy: [string, string][] = [
      [exPW[0], "In diesem Beispiel ist der Grundwert in beiden Rechnungen gleich."],
      [exGW[0], "In diesem Beispiel ist der Prozentsatz in beiden Rechnungen gleich."],
      [exGp[0], "In diesem Beispiel ist der Prozentwert in beiden Rechnungen gleich."],
      [exMix[0], "In diesem Beispiel ist keine Größe in beiden Rechnungen gleich."],
    ];
    const wrong = exWhy.filter(([e]) => e !== correct[0]);
    const same = kind === "pW" ? "Grundwert" : kind === "GW" ? "Prozentsatz" : "Prozentwert";
    return {
      steps: [withWorked(step(
        "Vervollständige den Satz und wähle das Zahlenbeispiel, das zur Aussage passt.",
        [text(head, selM(GK, dirAnswer, () => "Schau im passenden Beispiel: Wird die eine Größe größer, was passiert dann mit der anderen?"), tail), choiceM(rng, correct[0], wrong)],
        `Die Aussage beginnt mit „Bei gleichem ${same}“. Welches Beispiel hat diese Größe gleich, und wie ändern sich die anderen beiden?`,
        `Das passende Beispiel hat in beiden Rechnungen denselben ${same}. Die anderen beiden Größen ändern sich, und daran siehst du die Richtung.`,
        `Streiche alle Beispiele, in denen sich der ${same} ändert. Schau beim übrigen Beispiel, wie sich die anderen Größen verändern.`,
      ), [
        { title: "Worauf es ankommt", text: `Die Aussage beginnt mit „Bei gleichem ${same}“. Im Beispiel muss der ${same} in beiden Rechnungen gleich sein.` },
        { title: "Passendes Beispiel", text: `Hier bleibt der ${same} gleich. Die anderen beiden Größen ändern sich.`, calc: correct[1] },
        { title: "Antwort", text: kind === "pW" ? "Beim gleichen Grundwert wächst der Prozentwert mit dem Prozentsatz. Die Aussage passt also zu diesem Beispiel." : kind === "GW" ? "Beim gleichen Prozentsatz wächst der Prozentwert mit dem Grundwert. Die Aussage passt also zu diesem Beispiel." : "Beim gleichen Prozentwert gehört zum größeren Grundwert der kleinere Prozentsatz. Die Aussage passt also zu diesem Beispiel." },
      ], (msg) => (msg.startsWith("Schau im passenden") ? 2 : 1))],
    };
  }
  if (level === 1 || rng() < 0.3) {
    // gleicher Grundwert, verschiedene Prozentsätze (Stufe 2 gelegentlich: gleicher Prozentsatz, verschiedene Grundwerte)
    const variant = level === 1 ? "pW" : "GW";
    if (variant === "pW") {
      const item = pick(rng, [
        { key: "jacke", t: (G: number, a: number, b: number) => `Eine Jacke kostet in zwei Läden ${G} €. Laden A gibt ${a} % Rabatt, Laden B gibt ${b} % Rabatt.`, u: "€", what: "Rabatt in Euro" },
        { key: "tablet", t: (G: number, a: number, b: number) => `Ein Tablet kostet ${G} €. Im Onlineshop gibt es ${a} % Rabatt, im Laden ${b} %.`, u: "€", what: "Rabatt in Euro" },
        { key: "test", t: (G: number, a: number, b: number) => `Im Test gibt es ${G} Punkte. Mia erreicht ${a} %, Ole ${b} %.`, u: "Punkte", what: "Punktzahl" },
        { key: "saft", t: (G: number, a: number, b: number) => `Zwei Getränke haben je ${G} ml. Getränk A besteht zu ${a} % aus Saft, Getränk B zu ${b} %.`, u: "ml", what: "Saftmenge" },
      ]);
      const [a, b] = draw(() => [pick(rng, [10, 20, 25, 30, 40, 50]), pick(rng, [10, 20, 25, 30, 40, 50])], ([x, y]) => x !== y);
      const G = pick(rng, item.u === "ml" ? [200, 300, 400, 500, 1000] : item.u === "Punkte" ? [20, 40, 60, 80] : [80, 120, 160, 200, 240, 400, 600]);
      const wa = (G * a) / 100;
      const wb = (G * b) / 100;
      const dir = pick(rng, [0, 1]);
      const bigP = dir === 0 ? "größer" : "kleiner";
      return {
        context: "je-desto: " + item.key,
        intro: [text(item.t(G, a, b))],
        steps: [withWorked(step(
          "Berechne beide Prozentwerte und vervollständige den Satz.",
          [
            text(`${a} % von ${nf(G)} ${dat(item.u)} = `, ngap(wa, item.u, [m(a, "Das ist der Prozentsatz. Gesucht ist der Prozentwert."), m(r6(G / 100), "Das ist erst 1 %. Du brauchst den Prozentwert zu dem ganzen Prozentsatz.")])),
            text(`${b} % von ${nf(G)} ${dat(item.u)} = `, ngap(wb, item.u, [m(b, "Das ist der Prozentsatz. Gesucht ist der Prozentwert."), m(r6(G / 100), "Das ist erst 1 %. Du brauchst den Prozentwert zu dem ganzen Prozentsatz.")])),
            text(`Bei gleichem Grundwert gilt: Je ${bigP} der Prozentsatz, desto `, selM(GK, dir, () => "Vergleiche deine beiden Ergebnisse: Gehört zum größeren Prozentsatz der größere oder der kleinere Prozentwert?"), " der Prozentwert."),
          ],
          `Das Ganze sind ${nf(G)} ${item.u}. Wie bekommst du daraus ${a} % und ${b} %?`,
          `${a} % von ${nf(G)} ${dat(item.u)} sind ${vu(wa, item.u)} und ${b} % sind ${vu(wb, item.u)}. Zum größeren Prozentsatz gehört der größere Prozentwert.`,
          `Wie viel sind 1 % von ${vu(G, item.u)}? Wie oft brauchst du das für ${a} %?`,
        ), [
          { title: "Gegeben und gesucht", text: `Gegeben: G = ${vu(G, item.u)} in beiden Fällen, p % = ${a} % und ${b} %. Gesucht: beide Prozentwerte W. ${ZWEI_WEGE}` },
          { title: "Weg 1: Dreisatz", text: "Rechne von 100 % auf 1 % und dann auf den Prozentsatz. Das machst du für beide Prozentsätze.", show: [dsW(G, a, wa, item.u), dsW(G, b, wb, item.u)] },
          { title: "Weg 2: Formel", text: `Setze G und ${a} % in die Formel ein. Mit ${b} % geht es genauso.`, math: fW(G, a, wa, item.u) },
          { title: "Antwort", text: `Bei ${a} % ist der Prozentwert ${vu(wa, item.u)}, bei ${b} % ist er ${vu(wb, item.u)}. Je ${bigP} der Prozentsatz, desto ${bigP} der Prozentwert.` },
        ], (msg) => (msg.startsWith("Vergleiche") ? 3 : msg.startsWith("Das ist erst") ? 1 : 0))],
      };
    }
    const p = pick(rng, [10, 20, 25, 50]);
    const [G1, G2] = draw(() => [pick(rng, [40, 80, 120, 160, 200, 240, 400]), pick(rng, [40, 80, 120, 160, 200, 240, 400])], ([x, y]) => x !== y);
    const dir = pick(rng, [0, 1]);
    const word = dir === 0 ? "größer" : "kleiner";
    const w1 = (G1 * p) / 100;
    const w2 = (G2 * p) / 100;
    return {
      context: "je-desto: gleicher-p",
      intro: [text(`Zwei Fahrräder werden beide um ${p} % billiger. Fahrrad A kostet vorher ${G1} €, Fahrrad B ${G2} €.`)],
      steps: [withWorked(step(
        "Berechne beide Prozentwerte und vervollständige den Satz.",
        [
          text(`${p} % von ${G1} € = `, ngap(w1, "€", [m(p, "Das ist der Prozentsatz. Gesucht ist der Prozentwert."), m(r6(G1 / 100), "Das ist erst 1 %. Du brauchst den Prozentwert zu dem ganzen Prozentsatz.")])),
          text(`${p} % von ${G2} € = `, ngap(w2, "€", [m(p, "Das ist der Prozentsatz. Gesucht ist der Prozentwert."), m(r6(G2 / 100), "Das ist erst 1 %. Du brauchst den Prozentwert zu dem ganzen Prozentsatz.")])),
          text(`Bei gleichem Prozentsatz gilt: Je ${word} der Grundwert, desto `, selM(GK, dir, () => "Vergleiche deine beiden Ergebnisse: Gehört zum größeren Grundwert der größere oder der kleinere Prozentwert?"), " der Prozentwert."),
        ],
        `Das Ganze sind ${vu(G1, "€")} und ${vu(G2, "€")}. Wie bekommst du daraus ${p} %?`,
        `${p} % von ${G1} € sind ${nf(w1)} € und von ${G2} € sind es ${nf(w2)} €. Zum größeren Grundwert gehört der größere Prozentwert.`,
        `Wie viel sind 1 % von ${vu(G1, "€")}? Wie oft brauchst du das für ${p} %?`,
      ), [
        { title: "Gegeben und gesucht", text: `Gegeben: p % = ${p} %, G = ${G1} € und ${G2} €. Gesucht: beide Prozentwerte W. ${ZWEI_WEGE}` },
        { title: "Weg 1: Dreisatz", text: `Rechne von 100 % auf 1 % und dann auf ${p} %. Das machst du für beide Grundwerte.`, show: [dsW(G1, p, w1, "€"), dsW(G2, p, w2, "€")] },
        { title: "Weg 2: Formel", text: `Setze ${G1} € und ${p} % in die Formel ein. Mit ${G2} € geht es genauso.`, math: fW(G1, p, w1, "€") },
        { title: "Antwort", text: `Bei ${G1} € ist der Prozentwert ${vu(w1, "€")}, bei ${G2} € ist er ${vu(w2, "€")}. Je ${word} der Grundwert, desto ${word} der Prozentwert.` },
      ], (msg) => (msg.startsWith("Vergleiche") ? 3 : msg.startsWith("Das ist erst") ? 1 : 0))],
    };
  }
  // Stufe 2: gleicher Prozentwert, verschiedene Grundwerte → umgekehrt
  const item = pick(rng, [
    { key: "klassen", u: "Kinder", one: "Kind", t: (W: number, G1: number, G2: number) => `Im Kurs A (${G1} Kinder) und im Kurs B (${G2} Kinder) spielen je ${W} Kinder ein Instrument.`, a: "Kurs A", b: "Kurs B", ia: "im Kurs A", ib: "im Kurs B" },
    { key: "vereine", u: "Mitglieder", one: "Mitglied", t: (W: number, G1: number, G2: number) => `Der Schachverein hat ${G1} Mitglieder, der Tennisverein ${G2}. In beiden Vereinen sind ${W} Mitglieder jünger als 14.`, a: "Schachverein", b: "Tennisverein", ia: "im Schachverein", ib: "im Tennisverein" },
    { key: "tests", u: "Punkte", one: "Punkt", t: (W: number, G1: number, G2: number) => `Tim hat im Mathetest (${G1} Punkte) und im Englischtest (${G2} Punkte) jeweils ${W} Punkte.`, a: "Mathetest", b: "Englischtest", ia: "im Mathetest", ib: "im Englischtest" },
    { key: "beete", u: "m²", one: "m²", t: (W: number, G1: number, G2: number) => `Der Schulgarten A ist ${G1} m² groß, Garten B ${G2} m². In beiden wachsen auf ${W} m² Kartoffeln.`, a: "Garten A", b: "Garten B", ia: "im Garten A", ib: "im Garten B" },
  ]);
  const opts: [number, number, number][] = [];
  // G = 100 bleibt draußen (sonst wäre der Prozentsatz gleich dem Teil): bei Beeten (mal 10) und Vereinen (mal 2 oder 4) entfallen die passenden Größen
  const sizes = item.key === "klassen" ? [20, 24, 25, 28, 30, 32] : item.key === "beete" ? [20, 25, 40, 50] : item.key === "vereine" ? [10, 20, 40] : [10, 20, 25, 40, 50];
  for (const W of [2, 3, 4, 5, 6, 7, 8, 10, 12]) for (const G1 of sizes) for (const G2 of sizes) {
    if (G1 !== G2 && W < Math.min(G1, G2) && maxDec((W * 100) / G1, 1) && maxDec((W * 100) / G2, 1)) opts.push([W, G1, G2]);
  }
  const [W, G1, G2] = pick(rng, opts);
  const scale = item.key === "beete" ? 10 : item.key === "vereine" ? pick(rng, [2, 4]) : 1;
  const w = W * scale, g1 = G1 * scale, g2 = G2 * scale;
  const dir = pick(rng, [0, 1]);
  const word = dir === 0 ? "größer" : "kleiner";
  const other = word === "größer" ? "kleiner" : "größer";
  const p1 = (w * 100) / g1;
  const p2 = (w * 100) / g2;
  // Der Dreisatz über „1 Einheit“ geht nur auf, wenn 100 : G ein endlicher Dezimalbruch ist
  const okDs = maxDec(100 / g1, 1) && maxDec(100 / g2, 1);
  const iF = okDs ? 2 : 1; // Zeile der Formel im Lösungsweg
  const pMist = (p: number): Mistake[] => (p === w ? [] : [m(w, "Du hast den Teil als Prozentsatz hingeschrieben. Teile Teil durch Ganzes und rechne mal 100.")]);
  return {
    context: "je-desto: " + item.key,
    intro: [text(item.t(w, g1, g2))],
    steps: [withWorked(step(
      "Berechne beide Prozentsätze, vervollständige den Satz und begründe ihn.",
      [
        text(item.a),
        text(`${w} ${item.u} von ${g1} ${dat(item.u)} = `, pgap(p1, pMist(p1))),
        text(item.b),
        text(`${w} ${item.u} von ${g2} ${dat(item.u)} = `, pgap(p2, pMist(p2))),
        text(`Bei gleichem Prozentwert gilt: Je ${word} der Grundwert, desto `, selM(GK, 1 - dir, () => "Vergleiche deine beiden Prozentsätze: Gehört zum größeren Grundwert der größere oder der kleinere Prozentsatz?"), " der Prozentsatz."),
        text("Warum?"),
        choiceM(rng, "Weil derselbe Teil in einem größeren Ganzen ein kleinerer Anteil ist.", [
          ["Weil mit einem größeren Grundwert auch der Prozentwert größer wird.", "Der Prozentwert ist in beiden Rechnungen derselbe."],
          ["Weil bei größeren Zahlen auch der Prozentsatz immer größer ist.", "Der Anteil hängt davon ab, wie groß das Ganze ist."],
        ]),
      ],
      "Welche Zahl ist der Teil, welche das Ganze? Bilde daraus den Bruch.",
      `${w} von ${g1} sind ${nf(p1)} % und ${w} von ${g2} sind ${nf(p2)} %. Zum größeren Grundwert gehört der kleinere Prozentsatz, denn derselbe Teil ist in einem größeren Ganzen ein kleinerer Anteil.`,
      `Schreibe ${w} von ${g1} als Bruch. Wie viel Prozent ist das?`,
    ), [
      { title: "Gegeben und gesucht", text: `Gegeben: W = ${w} ${item.u} in beiden Fällen, G = ${g1} ${item.u} und ${g2} ${item.u}. Gesucht: beide Prozentsätze p %.${okDs ? ` ${ZWEI_WEGE}` : ""}` },
      ...(okDs ? [{ title: "Weg 1: Dreisatz", text: "Rechne vom Ganzen (100 %) auf 1 Einheit und dann auf den Teil. Das machst du für beide Grundwerte.", show: [dsP(g1, w, p1, item.u, item.one), dsP(g2, w, p2, item.u, item.one)] } as WorkedLine] : []),
      { title: okDs ? "Weg 2: Formel" : "Formel", text: `Setze W und ${g1} ${item.u} in die Formel ein. Mit ${g2} ${dat(item.u)} geht es genauso.`, math: fP(g1, w, p1, item.u) },
      { title: "Antwort", text: `${item.ia.charAt(0).toUpperCase() + item.ia.slice(1)} sind es ${nf(p1)} %, ${item.ib} ${nf(p2)} %.` },
      { title: "Begründung", text: `Je ${word} der Grundwert, desto ${other} der Prozentsatz. Derselbe Teil ist in einem größeren Ganzen ein kleinerer Anteil. Darum gehört zum größeren Grundwert der kleinere Prozentsatz.` },
    ], (msg) => (msg.startsWith("Vergleiche") ? iF + 1 : msg.startsWith("Der Prozentwert ist in beiden") || msg.startsWith("Der Anteil hängt") ? iF + 2 : iF))],
  };
}
