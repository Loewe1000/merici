// Klasse 7 · Kapitel 1 Zuordnungen (1.1–1.6 + Streifzug Tabellenkalkulation)
// Siehe docs/AUFGABEN-LEITFADEN.md.
// Dreisatz-Tabellen: Operatoren stehen als Text („↓ : 4“) bzw. als Lücken (Rechenzeichen + Zahl) zwischen den Zeilen.

import type { BlockDef, Content, Inline, Level, Mistake, Pt, Rng, SelectGap, Step, VesselShape, WorkedLine } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { vesselCards, vesselRow } from "@schule/luecken/src/content/sketchkit";
import {
  LETTERS, NAMES, W, choice, cnt, decOk, dropAnswers, eur2, f, finishSteps, fixedChoiceM, g, gcd, hTable, hTableRows, isInt, lv, m, mg, money, om, pick, randInt, rnd,
  schema, schemaChain, schemaMarks, schemaShow, sel, shuffle, sortedSample, step, text, type Draft, type Op, type OptMistake, type SchemaRow,
} from "./util-f7-k1";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({
  id, levels: [1, 2, 3],
  generate: (level, rng) => { const draft = generate(level, rng); return { ...draft, steps: finishSteps(draft.steps) }; },
});
const name = (rng: Rng) => pick(rng, NAMES);
/** Fehlerwert mit fester Zeile im Lösungsweg */
const mr = (value: number, message: string, row: number): Mistake => ({ ...m(value, message), row });

// ===========================================================================
// 1.1 Zuordnungen
// ===========================================================================

// zuord-groessen-benennen ----------------------------------------------------

interface SizeCtx {
  id: string;
  a: string;
  b: string;
  extra: string;
  make: (rng: Rng, n: string) => { intro: string; extra: string; fwd: string; bwd: string };
}

const SIZE_CTX: SizeCtx[] = [
  {
    id: "eis", a: "Anzahl der Kugeln", b: "Preis", extra: "Anzahl der Sorten",
    make: (rng, n) => {
      const p = pick(rng, [1.2, 1.4, 1.5, 1.6, 1.8]);
      return { intro: `In der Eisdiele kostet eine Kugel Eis ${eur2(p)}.`, extra: `Es gibt ${randInt(rng, 16, 30)} Sorten.`, fwd: `${n} kauft ${randInt(rng, 2, 5)} Kugeln. Wie viel muss ${n} bezahlen?`, bwd: `${n} hat ${randInt(rng, 5, 9)} € dabei. Wie viele Kugeln kann ${n} höchstens kaufen?` };
    },
  },
  {
    id: "tanken", a: "getankte Menge in Litern", b: "Preis", extra: "Größe des Tanks",
    make: (rng) => {
      const fam = pick(rng, ["Schulz", "Yilmaz", "Becker", "Nowak", "Hoffmann", "Krüger"]);
      const price = pick(rng, [1.69, 1.74, 1.79, 1.84, 1.89]);
      const liters = randInt(rng, 20, 40);
      return { intro: `An der Tankstelle kostet 1 Liter Benzin ${eur2(price)}.`, extra: `Der Tank von Familie ${fam} fasst ${pick(rng, [45, 50, 55, 60])} Liter.`, fwd: `Familie ${fam} tankt ${randInt(rng, 20, 40)} Liter. Wie viel muss sie bezahlen?`, bwd: `Familie ${fam} tankt für genau ${eur2(price * liters)}. Wie viele Liter bekommt sie?` };
    },
  },
  {
    id: "wandern", a: "Wanderzeit", b: "zurückgelegte Strecke", extra: "Anzahl der Kinder",
    make: (rng) => {
      const v = pick(rng, [3, 4, 5]);
      return { intro: `Die Klasse 7${pick(rng, ["a", "b", "c", "d"])} wandert durch den Harz. Sie schafft etwa ${v} km pro Stunde.`, extra: `Es wandern ${randInt(rng, 24, 30)} Kinder mit.`, fwd: `Wie weit kommt die Klasse in ${randInt(rng, 2, 5)} Stunden?`, bwd: `Wie lange braucht die Klasse für ${v * randInt(rng, 2, 4)} km?` };
    },
  },
  {
    id: "badewanne", a: "Zeit", b: "Wassermenge in der Wanne", extra: "Wassertemperatur",
    make: (rng) => {
      const r = pick(rng, [10, 12, 15]);
      return { intro: `In eine Badewanne fließen pro Minute ${r} Liter Wasser.`, extra: `Das Wasser ist ${randInt(rng, 36, 39)} °C warm.`, fwd: `Wie viel Wasser ist nach ${randInt(rng, 3, 8)} Minuten in der Wanne?`, bwd: `Nach wie vielen Minuten sind ${r * randInt(rng, 5, 9)} Liter in der Wanne?` };
    },
  },
  {
    id: "kopien", a: "Anzahl der Kopien", b: "Kosten", extra: "Anzahl der Kopierer",
    make: (rng, n) => {
      const cents = pick(rng, [20, 25, 30, 40]);
      const copies = randInt(rng, Math.ceil(300 / cents), Math.floor(600 / cents));
      return { intro: `Im Copyshop kostet eine Farbkopie ${cents} ct.`, extra: `Dort stehen ${randInt(rng, 3, 8)} Kopierer.`, fwd: `${n} braucht ${randInt(rng, 6, 15)} Kopien für ein Referat. Wie viel kostet das?`, bwd: `${n} hat ${eur2(cents * copies / 100)} dabei. Wie viele Kopien bekommt ${n} dafür?` };
    },
  },
  {
    id: "schwimmen", a: "Anzahl der Bahnen", b: "geschwommene Strecke", extra: "Wassertemperatur",
    make: (rng, n) => ({ intro: "Im Hallenbad ist eine Bahn 25 m lang.", extra: `Das Wasser hat ${randInt(rng, 26, 29)} °C.`, fwd: `${n} schwimmt ${randInt(rng, 8, 20)} Bahnen. Wie viele Meter sind das?`, bwd: `${n} will ${pick(rng, [300, 400, 500, 600, 800, 1000])} m schwimmen. Wie viele Bahnen sind das?` }),
  },
  {
    id: "kerze", a: "Brenndauer", b: "Länge der Kerze", extra: "Preis der Kerze",
    make: (rng) => {
      const len = pick(rng, [18, 20, 24, 25, 30]);
      return { intro: `Eine Kerze ist ${len} cm lang. Sie brennt pro Stunde 2 cm ab.`, extra: `Sie hat ${eur2(pick(rng, [2.5, 3.2, 3.9, 4.5]))} gekostet.`, fwd: `Wie lang ist die Kerze nach ${randInt(rng, 2, 6)} Stunden?`, bwd: `Nach wie vielen Stunden ist die Kerze nur noch ${len - 2 * randInt(rng, 3, 7)} cm lang?` };
    },
  },
  {
    id: "klassenfahrt", a: "Anzahl der Kinder", b: "Gesamtkosten", extra: "Dauer der Fahrt",
    make: (rng) => {
      const p = pick(rng, [180, 210, 240, 260]);
      return { intro: `Eine Klassenfahrt nach ${pick(rng, ["Juist", "Norderney", "Goslar", "Berlin", "Bremen"])} kostet ${p} € pro Kind.`, extra: `Sie dauert ${randInt(rng, 3, 5)} Tage.`, fwd: `Wie viel kostet die Fahrt für ${randInt(rng, 22, 29)} Kinder zusammen?`, bwd: `Zusammen kostet die Fahrt ${f(p * randInt(rng, 22, 29))} €. Wie viele Kinder fahren mit?` };
    },
  },
  {
    id: "pizza", a: "Anzahl der Personen", b: "Anzahl der Stücke pro Person", extra: "Preis der Pizza",
    make: (rng) => ({ intro: "Eine große Partypizza hat 24 Stücke.", extra: `Sie kostet ${pick(rng, [18, 20, 22, 25])} €.`, fwd: `${pick(rng, [3, 4, 6, 8])} Freunde teilen sie gerecht. Wie viele Stücke bekommt jeder?`, bwd: `Jeder soll ${pick(rng, [2, 3, 4, 6])} Stücke bekommen. Wie viele Personen können mitessen?` }),
  },
  {
    id: "kuchen", a: "Anzahl der Kuchen", b: "Mehlmenge", extra: "Backzeit",
    make: (rng, n) => ({ intro: "Für einen Rührkuchen braucht man 250 g Mehl.", extra: `Er backt ${pick(rng, [40, 45, 50, 55])} Minuten im Ofen.`, fwd: `${n} backt ${randInt(rng, 2, 5)} Kuchen für das Schulfest. Wie viel Mehl braucht ${n}?`, bwd: `${n} hat noch ${pick(rng, [750, 1000, 1250, 1500])} g Mehl. Wie viele Kuchen kann ${n} damit backen?` }),
  },
  {
    id: "fahrrad", a: "Fahrzeit", b: "zurückgelegte Strecke", extra: "Gewicht des Fahrrads",
    make: (rng, n) => {
      const v = pick(rng, [12, 14, 15, 16, 18]);
      return { intro: `${n} fährt mit dem Rad gleichmäßig ${v} km pro Stunde.`, extra: `Das Rad wiegt ${randInt(rng, 11, 15)} kg.`, fwd: `Wie weit kommt ${n} in ${randInt(rng, 2, 4)} Stunden?`, bwd: `Wie lange braucht ${n} für ${v * randInt(rng, 2, 4)} km?` };
    },
  },
  {
    id: "parkhaus", a: "Parkdauer", b: "Parkgebühr", extra: "Anzahl der Stellplätze",
    make: (rng) => {
      const p = pick(rng, [1.5, 2, 2.5]);
      return { intro: `Im Parkhaus am Bahnhof kostet jede angefangene Stunde ${eur2(p)}.`, extra: `Es hat ${pick(rng, [240, 320, 450, 500])} Stellplätze.`, fwd: `Wie viel kostet es, ${randInt(rng, 2, 6)} Stunden zu parken?`, bwd: `Frau ${pick(rng, ["Weber", "Kaya", "Meyer", "Schmidt"])} hat ${eur2(p * randInt(rng, 3, 6))} bezahlt. Wie lange hat sie höchstens geparkt?` };
    },
  },
];

function groessenBenennen(level: Level, rng: Rng): Draft {
  const c = pick(rng, SIZE_CTX);
  const s = c.make(rng, name(rng));
  const backward = level === 1 ? rng() < 0.3 : level === 2 ? rng() < 0.45 : rng() < 0.7;
  const from = backward ? c.b : c.a;
  const to = backward ? c.a : c.b;
  const question = backward ? s.bwd : s.fwd;
  const questionNumber = question.match(/\d+(?:[.,]\d+)?/)?.[0];
  const hint = questionNumber
    ? `In der Frage steht die Zahl ${questionNumber}. Zu welcher Größe gehört sie, und welche Größe ist gesucht?`
    : "In der Frage steht eine Zahl. Zu welcher Größe gehört sie, und welche Größe ist gesucht?";
  const explanation = `Bekannt ist: ${from}. Gesucht ist: ${to}. Also ${from} → ${to}.`;
  const worked = [
    W("Bekannte Größe", `In der Frage ist schon gegeben: ${from}. Diese Größe steht am Anfang des Pfeils.`),
    W("Gesuchte Größe", `Die Frage will wissen: ${to}. Diese Größe steht am Ende des Pfeils.`),
    W("Zuordnung", "Der Pfeil führt von der bekannten zur gesuchten Größe.", `${from} → ${to}`),
  ];
  if (level === 3) {
    const options = shuffle(rng, [`${from} → ${to}`, `${to} → ${from}`, `${c.extra} → ${to}`, `${from} → ${c.extra}`]);
    const mistakes = options.flatMap((option, index) => {
      if (option === `${from} → ${to}`) return [];
      const extraIsUsed = option.includes(c.extra);
      const message = extraIsUsed
        ? "Die Zusatzgröße gehört nicht zu der Zuordnung, nach der die Frage fragt."
        : "Der Pfeil muss bei der Größe beginnen, die in der Frage bereits bekannt ist.";
      return [{
        option: index,
        message,
        why: extraIsUsed
          ? "Die Zusatzangabe ist eine weitere Information, aber weder die bekannte noch die gesuchte Größe dieser Frage."
          : "Du hast die Richtung vertauscht: Die bekannte Größe steht am Anfang der Zuordnung, die gesuchte am Ende.",
        tag: extraIsUsed ? "Zusatzangabe" : "Pfeilrichtung",
        rule: "Der Pfeil führt von der bekannten zur gesuchten Größe.",
        next: "Markiere zuerst die bekannte Größe in der Frage und danach die Größe, nach der gefragt wird.",
        short: extraIsUsed ? "Ordne nur die bekannte und die gesuchte Größe zu." : "Beginne beim bekannten Wert.",
        row: extraIsUsed ? 0 : 2,
      }];
    });
    return {
      intro: [text(`${s.intro} ${s.extra}`)],
      steps: [step(`Welche Zuordnung passt zur Frage? „${question}“`, [{ t: "choice", options, answer: [options.indexOf(`${from} → ${to}`)], mistakes }], hint, explanation, worked)],
      context: "zuord: " + c.id,
    };
  }
  const cards = shuffle(rng, [c.a, c.b, c.extra]);
  const sizeSelect = (role: "known" | "asked") => {
    const answer = role === "known" ? from : to;
    return {
      gap: "select" as const,
      options: cards,
      answer: cards.indexOf(answer),
      mistakes: cards.flatMap((option, index) => index === cards.indexOf(answer) ? [] : [{
        option: index,
        message: option === c.extra
          ? "Die Zusatzgröße gehört nicht zu der in der Frage gesuchten Zuordnung."
          : role === "known"
            ? "Diese Größe wird in der Frage gesucht; die Ausgangsgröße ist die bereits bekannte Angabe."
            : "Diese Größe ist in der Frage bereits bekannt; gesucht ist die Größe am Ende des Pfeils.",
        why: option === c.extra
          ? "Die Zusatzangabe beschreibt den Kontext, beantwortet aber weder die Frage nach der bekannten noch nach der gesuchten Größe."
          : "Die beiden Größen gehören in umgekehrter Reihenfolge zu bekannt und gesucht.",
        tag: option === c.extra ? "Zusatzangabe" : "Pfeilrichtung",
        rule: "Die Zuordnung führt von der bekannten zur gesuchten Größe.",
        next: "Unterscheide die Angabe, die schon feststeht, von der Größe, nach der gefragt wird.",
        short: option === c.extra ? "Nutze die Zusatzangabe nicht als Teil des Pfeils." : "Prüfe bekannt und gesucht.",
        row: option === c.extra ? 0 : role === "known" ? 0 : 1,
      }]),
    };
  };
  return {
    intro: [text(`${s.intro} ${s.extra}`)],
    steps: [step(
      `${question} Ergänze die passende Zuordnung.`,
      [text("Ausgangsgröße → zugeordnete Größe:"), text(sizeSelect("known"), "  →  ", sizeSelect("asked"))],
      hint,
      explanation,
      worked,
    )],
    context: "zuord: " + c.id,
  };
}

// zuord-wertepaare-ablesen ---------------------------------------------------

/** Wertepaar ( x | y ) als zentrierte Formel; open = welche Stellen Lücken sind (die anderen stehen als Zahl im Paar) */
function pairMath(x: number, y: number, open: { x: boolean; y: boolean }, mx: Mistake[] = [], my: Mistake[] = [], dec = false): Content {
  const slots = [...(open.x ? [g(x, mx, { dec, width: 3 })] : []), ...(open.y ? [g(y, my, { dec, width: 3 })] : [])];
  const xs = open.x ? "\\slot{0}" : texNum(x);
  const ys = open.y ? `\\slot{${open.x ? 1 : 0}}` : texNum(y);
  return { t: "math", tex: `\\left(\\,${xs}\\;\\middle|\\;${ys}\\,\\right)`, slots };
}
const texNum = (v: number) => f(v).replace(",", "{,}").replace(/\u202F/g, "\\,");

interface TableCtx { id: string; xHead: string; yHead: string; xs: (rng: Rng) => number[]; ys: (rng: Rng, xs: number[]) => number[]; xWord: (x: number) => string; yWord: (y: number) => string }

const PAIR_TABLES: TableCtx[] = [
  {
    id: "temperatur", xHead: "Uhrzeit (h)", yHead: "Temperatur (°C)",
    xs: (rng) => pick(rng, [[6, 8, 10, 12, 14, 16], [8, 10, 12, 14, 16, 18], [7, 9, 11, 13, 15, 17]]),
    ys: (rng, xs) => { let t = randInt(rng, 6, 12); return xs.map((_, i) => (i < 4 ? (t += i === 0 ? 0 : randInt(rng, 2, 4)) : (t -= randInt(rng, 1, 3)))); },
    xWord: (x) => `${x} Uhr`, yWord: (y) => `${y} °C`,
  },
  {
    id: "pflanze", xHead: "Woche", yHead: "Höhe (cm)",
    xs: () => [1, 2, 3, 4, 5, 6],
    ys: (rng, xs) => { let h = randInt(rng, 2, 5); return xs.map((_, i) => (h += i === 0 ? 0 : randInt(rng, 2, 6))); },
    xWord: (x) => `Woche ${x}`, yWord: (y) => `${y} cm`,
  },
  {
    id: "akku", xHead: "Ladezeit (min)", yHead: "Akkustand (%)",
    xs: () => [0, 10, 20, 30, 40, 50],
    ys: (rng, xs) => { let a = randInt(rng, 3, 15); return xs.map((_, i) => (a = Math.min(100, a + (i === 0 ? 0 : randInt(rng, 12, 18))))); },
    xWord: (x) => `${x} Minuten`, yWord: (y) => `${y} %`,
  },
  {
    id: "sparen", xHead: "Woche", yHead: "Erspartes (€)",
    xs: () => [1, 2, 3, 4, 5, 6],
    ys: (rng, xs) => { let s = randInt(rng, 5, 20); return xs.map((_, i) => (s += i === 0 ? 0 : pick(rng, [0, 3, 4, 5, 6, 8]))); },
    xWord: (x) => `Woche ${x}`, yWord: (y) => `${y} €`,
  },
  {
    id: "radtour", xHead: "Fahrzeit (h)", yHead: "Strecke (km)",
    xs: () => [0, 1, 2, 3, 4, 5],
    ys: (rng, xs) => { let s = 0; return xs.map((_, i) => (s += i === 0 ? 0 : randInt(rng, 10, 18))); },
    xWord: (x) => `${x} h`, yWord: (y) => `${y} km`,
  },
  {
    id: "schulweg", xHead: "Zeit (min)", yHead: "Weg (m)",
    xs: () => [0, 2, 4, 6, 8, 10],
    ys: (rng, xs) => { let s = 0; return xs.map((_, i) => (s += i === 0 ? 0 : 10 * randInt(rng, 12, 25))); },
    xWord: (x) => `${x} min`, yWord: (y) => `${f(y)} m`,
  },
];

interface BarCtx { id: string; one: string; title: string; xHead: string; labels: string[]; xNums: number[]; unit: string; yWord: string; stepY: number; max: number }
const PAIR_BARS: BarCtx[] = [
  { id: "kinderprogramm", one: "Kind", title: "Kinder beim Ferienprogramm", xHead: "Tag", labels: ["1", "2", "3", "4", "5", "6"], xNums: [1, 2, 3, 4, 5, 6], unit: "Kinder", yWord: "Kinder", stepY: 5, max: 50 },
  { id: "regentage", one: "Tag", title: "Regentage pro Monat", xHead: "Monat", labels: ["1", "2", "3", "4", "5", "6"], xNums: [1, 2, 3, 4, 5, 6], unit: "Tage", yWord: "Regentage", stepY: 2, max: 20 },
  { id: "geschwister", one: "Kind", title: "Geschwister in der 7b", xHead: "Anzahl der Geschwister", labels: ["0", "1", "2", "3", "4"], xNums: [0, 1, 2, 3, 4], unit: "Kinder", yWord: "Kinder", stepY: 2, max: 14 },
  { id: "tore", one: "Tor", title: "Tore pro Spieltag", xHead: "Spieltag", labels: ["1", "2", "3", "4", "5", "6"], xNums: [1, 2, 3, 4, 5, 6], unit: "Tore", yWord: "Tore", stepY: 2, max: 16 },
  { id: "ausleihen", one: "Buch", title: "Ausleihen in der Bücherei", xHead: "Woche", labels: ["1", "2", "3", "4", "5"], xNums: [1, 2, 3, 4, 5], unit: "Bücher", yWord: "Bücher", stepY: 5, max: 60 },
  { id: "sonne", one: "Stunde", title: "Sonnenstunden pro Tag", xHead: "Tag", labels: ["1", "2", "3", "4", "5", "6", "7"], xNums: [1, 2, 3, 4, 5, 6, 7], unit: "Stunden", yWord: "Stunden", stepY: 2, max: 14 },
  { id: "pakete", one: "Paket", title: "Gepackte Pakete pro Stunde", xHead: "Stunde", labels: ["1", "2", "3", "4", "5", "6"], xNums: [1, 2, 3, 4, 5, 6], unit: "Pakete", yWord: "Pakete", stepY: 5, max: 60 },
];

interface RuleCtx {
  id: string;
  rule: string;
  xHead: string;
  yHead: string;
  /** zwei Fragen: Text zum Ausgangswert, Ausgangswert als Zahl, zugeordneter Wert */
  hint: string;
  /** note = Rechenzeilen im Lösungsweg (eine Zeile je Eintrag) */
  make: (rng: Rng) => { rule: string; items: { ask: string; x: number; y: number; wrong: Mistake[]; note: string | string[] }[]; why: string };
}

const pl = cnt;

const RULE_CTX: RuleCtx[] = [
  {
    id: "parkhaus", rule: "", xHead: "Parkdauer in Minuten", yHead: "Preis in €",
    hint: "Rechne die Parkdauer in Minuten um. Wie viele Stunden sind angefangen? Gibt es einen Höchstbetrag?",
    make: (rng) => {
      const p = pick(rng, [1.5, 2, 2.5]);
      const cap = p * pick(rng, [5, 6]);
      const h1 = randInt(rng, 1, 3);
      const m1 = pick(rng, [10, 15, 20, 30, 40, 45]);
      const x1 = 60 * h1 + m1;
      const h2 = randInt(rng, 7, 10);
      return {
        rule: `Im Parkhaus kostet jede angefangene Stunde ${eur2(p)}. Am Tag zahlt man höchstens ${eur2(cap)}.`,
        items: [
          { ask: `${h1} h ${m1} min`, x: x1, y: p * (h1 + 1), note: [`${h1} h ${m1} min = ${h1} · 60 min + ${m1} min = ${x1} min`, `${h1} h ${m1} min sind ${pl(h1 + 1, "angefangene Stunde", "angefangene Stunden")}: ${h1 + 1} · ${eur2(p)} = ${eur2(p * (h1 + 1))}`, `Wertepaar: (${x1} | ${f(p * (h1 + 1))})`], wrong: [m(p * h1, `„Angefangen“ heißt: Auch die ${h1 + 1}. Stunde wird ganz bezahlt.`)] },
          { ask: `${h2} Stunden`, x: 60 * h2, y: cap, note: [`${h2} h = ${h2} · 60 min = ${60 * h2} min`, `${h2} · ${eur2(p)} = ${eur2(p * h2)}`, `${eur2(p * h2)} > ${eur2(cap)}, also Preis: ${eur2(cap)}`, `Wertepaar: (${60 * h2} | ${f(cap)})`], wrong: [{ ...m(cap, `Mehr als ${eur2(cap)} kostet es am Tag nicht.`), above: true }, m(h2, "Die Parkdauer steht in Minuten: 1 h = 60 min.")] },
        ],
        why: `${h1} h ${m1} min = ${x1} min sind ${pl(h1 + 1, "angefangene Stunde", "angefangene Stunden")}: ${h1 + 1} · ${eur2(p)} = ${eur2(p * (h1 + 1))}. ${h2} h = ${60 * h2} min; dort greift der Höchstbetrag ${eur2(cap)}.`,
      };
    },
  },
  {
    id: "tretboot", rule: "", xHead: "Fahrzeit in Minuten", yHead: "Preis in €",
    hint: "Wie viele halbe Stunden sind angefangen? Auch eine nur kurz genutzte halbe Stunde wird ganz bezahlt.",
    make: (rng) => {
      const p = pick(rng, [3, 4, 5]);
      const x1 = pick(rng, [20, 40, 50, 70, 80, 100]);
      const x2 = pick(rng, [35, 55, 65, 85, 95].filter((v) => v !== x1));
      const k = (x: number) => Math.ceil(x / 30);
      const msg = "„Angefangen“ heißt: Auch eine nur teilweise genutzte halbe Stunde wird ganz bezahlt.";
      return {
        rule: `Ein Tretboot kostet für jede angefangene halbe Stunde ${p} €.`,
        items: [
          { ask: `${x1} Minuten`, x: x1, y: p * k(x1), note: `${x1} min sind ${pl(k(x1), "angefangene halbe Stunde", "angefangene halbe Stunden")}: ${k(x1)} · ${p} € = ${p * k(x1)} €`, wrong: [m(p * Math.floor(x1 / 30), msg)] },
          { ask: `${x2} Minuten`, x: x2, y: p * k(x2), note: `${x2} min sind ${pl(k(x2), "angefangene halbe Stunde", "angefangene halbe Stunden")}: ${k(x2)} · ${p} € = ${p * k(x2)} €`, wrong: [m(p * Math.floor(x2 / 30), msg)] },
        ],
        why: `${x1} min sind ${pl(k(x1), "angefangene halbe Stunde", "angefangene halbe Stunden")} → ${p * k(x1)} €; ${x2} min sind ${pl(k(x2), "angefangene halbe Stunde", "angefangene halbe Stunden")} → ${p * k(x2)} €.`,
      };
    },
  },
  {
    id: "fahrradverleih", rule: "", xHead: "Leihdauer in Stunden", yHead: "Preis in €",
    hint: "Rechne Stunden mal Preis pro Stunde. Ist das mehr als der Höchstbetrag?",
    make: (rng) => {
      const p = pick(rng, [3, 4, 5]);
      const cap = p * pick(rng, [4, 5]);
      const x1 = randInt(rng, 2, 3);
      const x2 = randInt(rng, 6, 9);
      return {
        rule: `Der Fahrradverleih nimmt ${p} € pro Stunde, aber höchstens ${cap} € am Tag.`,
        items: [
          { ask: `${x1} Stunden`, x: x1, y: p * x1, note: `${x1} · ${p} € = ${p * x1} €`, wrong: [m(p + x1, "Malnehmen: Stunden · Preis pro Stunde.")] },
          { ask: `${x2} Stunden`, x: x2, y: cap, note: [`${x2} · ${p} € = ${p * x2} €`, `${p * x2} € > ${cap} €`, `Preis: ${cap} €`], wrong: [{ ...m(cap, `Mehr als ${cap} € kostet es am Tag nicht.`), above: true }] },
        ],
        why: `${x1} · ${p} € = ${p * x1} €. Bei ${x2} Stunden wären es ${p * x2} €. Das ist mehr als der Höchstbetrag, also kostet es ${cap} €.`,
      };
    },
  },
  {
    id: "buecherei", rule: "", xHead: "Verspätung in Tagen", yHead: "Gebühr in €",
    hint: "Wie viele Wochen sind angefangen? Eine Woche hat 7 Tage. Gibt es einen Höchstbetrag?",
    make: (rng) => {
      const p = pick(rng, [0.5, 1]);
      const cap = p === 0.5 ? 5 : 8;
      const x1 = pick(rng, [3, 9, 10, 12, 16, 17, 20]);
      const x2 = pick(rng, [90, 100, 120]);
      const k = (x: number) => Math.ceil(x / 7);
      return {
        rule: `Die Bücherei nimmt für jede angefangene Woche Verspätung ${eur2(p)}, höchstens aber ${cap} €.`,
        items: [
          { ask: `${x1} Tage`, x: x1, y: p * k(x1), note: `${x1} Tage sind ${pl(k(x1), "angefangene Woche", "angefangene Wochen")}: ${k(x1)} · ${eur2(p)} = ${eur2(p * k(x1))}`, wrong: [m(p * Math.floor(x1 / 7), "„Angefangen“ heißt: Auch eine nur teilweise begonnene Woche zählt ganz.")] },
          { ask: `${x2} Tage`, x: x2, y: cap, note: [`${k(x2)} · ${eur2(p)} = ${eur2(p * k(x2))}`, `${eur2(p * k(x2))} > ${cap} €`, `Gebühr: ${cap} €`], wrong: [{ ...m(cap, `Mehr als ${cap} € kostet es nicht.`), above: true }] },
        ],
        why: `${x1} Tage sind ${pl(k(x1), "angefangene Woche", "angefangene Wochen")}: ${k(x1)} · ${eur2(p)} = ${eur2(p * k(x1))}. Bei ${x2} Tagen gilt der Höchstbetrag ${cap} €.`,
      };
    },
  },
];

function wertepaareAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, PAIR_TABLES);
    const xs = c.xs(rng);
    const ys = c.ys(rng, xs);
    let [i, j] = shuffle(rng, [1, 2, 3, 4, 5]).slice(0, 2);
    // Die zweite Frage nennt nur einen y-Wert. Dafür muss genau eine Tabellenzeile passen.
    if (ys.filter((y) => y === ys[j]).length > 1) {
      const uniqueOtherRows = ys
        .map((y, index) => ({ y, index }))
        .filter(({ y, index }) => index !== i && y !== ys[i] && ys.filter((candidate) => candidate === y).length === 1)
        .map(({ index }) => index);
      if (!uniqueOtherRows.length) return wertepaareAblesen(level, rng);
      j = pick(rng, uniqueOtherRows);
    }
    // leicht: ein Wert des Paars steht schon da – gesucht ist der passende andere aus der Tabelle
    return {
      intro: [hTable(c.xHead, c.yHead, xs.map((x) => [f(x)]), ys.map((y) => [f(y)]))],
      steps: [step(
        "Vervollständige die Wertepaare mit der Tabelle.",
        [
          pairMath(xs[i], ys[i], { x: false, y: true }, [], [m(xs[i], "Gesucht ist der Wert darunter: der zugeordnete Wert.")]),
          pairMath(xs[j], ys[j], { x: true, y: false }, [m(ys[j], "Gesucht ist der Wert darüber: der Ausgangswert.")]),
        ],
        `Erstes Paar: Suche ${f(xs[i])} in der oberen Zeile und lies in derselben Spalte unten ab. Zweites Paar: Suche ${f(ys[j])} in der unteren Zeile und lies in derselben Spalte oben ab.`,
        `(${f(xs[i])} | ${f(ys[i])}) und (${f(xs[j])} | ${f(ys[j])})`,
        [
          W("Erstes Paar", `In der oberen Zeile steht ${f(xs[i])}. Der Wert direkt darunter gehört dazu.`, `(${f(xs[i])} | ${f(ys[i])})`),
          W("Zweites Paar", `In der unteren Zeile steht ${f(ys[j])}. Der Wert direkt darüber ist der Ausgangswert.`, `(${f(xs[j])} | ${f(ys[j])})`),
          W("Reihenfolge", "Im Wertepaar steht zuerst der Ausgangswert, dann der zugeordnete Wert."),
        ],
      )],
      context: "tabelle: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, PAIR_BARS);
    const stepY = c.stepY;
    const values = c.id === "geschwister"
      ? [randInt(rng, 2, 6), randInt(rng, 8, 13), randInt(rng, 5, 10), randInt(rng, 1, 4), randInt(rng, 0, 2)]
      : c.labels.map(() => (stepY === 2 ? randInt(rng, 1, c.max - 1) : 5 * randInt(rng, 1, c.max / 5 - 1)));
    // mindestens ein Wert zwischen zwei Linien (Achsenschritt 2) bzw. alle verschieden genug
    const [i, j] = shuffle(rng, c.labels.map((_, k) => k)).slice(0, 2).sort((a, b) => a - b);
    if (stepY === 2 && values[i] % 2 === 0) values[i] += c.id === "geschwister" && values[i] > 0 ? -1 : 1;
    const max = Math.max(c.max, Math.ceil((Math.max(...values) + 1) / stepY) * stepY);
    return {
      intro: [{ t: "bars", orientation: "vertical", title: c.title, labels: c.labels, values, axisStep: stepY, max, unit: c.unit }],
      steps: [step(
        `Lies die Wertepaare (${c.xHead} | ${c.yWord}) für die Säulen „${c.labels[i]}“ und „${c.labels[j]}“ ab.`,
        [
          pairMath(c.xNums[i], values[i], { x: true, y: true }, [m(values[i], "Zuerst kommt der Ausgangswert unter der Säule, dann die Höhe der Säule.")], [m(values[i] + 1, "Schau genau: Welche Linie liegt direkt unter bzw. über dem Säulenende?"), m(values[i] - 1, "Schau genau: Welche Linie liegt direkt unter bzw. über dem Säulenende?")]),
          pairMath(c.xNums[j], values[j], { x: true, y: true }, [m(values[j], "Zuerst kommt der Ausgangswert unter der Säule, dann die Höhe der Säule.")], [m(values[j] + stepY, `Eine Linie steht für ${stepY} ${c.unit}. Zähle noch einmal.`), m(values[j] - stepY, `Eine Linie steht für ${stepY} ${c.unit}. Zähle noch einmal.`)]),
        ],
        `Eine Linie auf der Hochachse bedeutet ${stepY} ${c.unit}. Zähle vom Säulenende aus die Linien bis zur beschrifteten Achse.`,
        `(${c.xNums[i]} | ${values[i]}) und (${c.xNums[j]} | ${values[j]})`,
        [
          W("Achse lesen", `Eine Linie auf der Hochachse steht für ${stepY} ${c.unit}.`),
          W(`Säule ${c.labels[i]}`, `Die Säule ${c.labels[i]} erreicht ${cnt(values[i], c.one, c.unit)}. Der Ausgangswert steht unter der Säule.`, `(${c.xNums[i]} | ${values[i]})`),
          W(`Säule ${c.labels[j]}`, `Die Säule ${c.labels[j]} erreicht ${cnt(values[j], c.one, c.unit)}.`, `(${c.xNums[j]} | ${values[j]})`),
        ],
      )],
      context: "säulen: " + c.id,
    };
  }
  const c = pick(rng, RULE_CTX);
  const r = c.make(rng);
  return {
    intro: [text(r.rule)],
    steps: [step(
      `Gib die Wertepaare (${c.xHead} | ${c.yHead}) für ${r.items.map((it) => it.ask).join(" und ")} an.`,
      r.items.map((it) => pairMath(it.x, it.y, { x: true, y: true }, [], it.wrong, true)),
      c.hint,
      r.why,
      [
        W("Regel lesen", r.rule),
        ...r.items.map((it) => W(`Wertepaar für ${it.ask}`, `${c.xHead.includes("Minuten") && /\bh\b|Stunde/.test(it.ask) ? "Ich rechne die Zeit in Minuten um und wende" : "Ich wende"} die Regel auf ${it.ask} an.`, ...(Array.isArray(it.note) ? it.note : [it.note]))),
      ],
    )],
    context: "vorschrift: " + c.id,
  };
}

/** erster Buchstabe groß („jede Karte“ → „Jede Karte“) */
const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// zuord-tabelle-vorschrift ---------------------------------------------------

const PIECE_CTX = [
  { id: "hefte", one: "Heft", many: "Hefte", thing: "Ein Heft", each: "jedes Heft", head: "Anzahl der Hefte", prices: [0.8, 0.9, 1.2, 1.3, 1.5] },
  { id: "broetchen", one: "Brötchen", many: "Brötchen", thing: "Ein Brötchen", each: "jedes Brötchen", head: "Anzahl der Brötchen", prices: [0.35, 0.4, 0.45, 0.55, 0.6] },
  { id: "kino", one: "Karte", many: "Karten", thing: "Eine Kinokarte", each: "jede Karte", head: "Anzahl der Karten", prices: [7.5, 8, 8.5, 9, 9.5] },
  { id: "freibad", one: "Eintritt", many: "Eintritte", thing: "Ein Eintritt ins Freibad", each: "jeder Eintritt", head: "Anzahl der Eintritte", prices: [3, 3.5, 4, 4.5] },
  { id: "postkarten", one: "Postkarte", many: "Postkarten", thing: "Eine Postkarte", each: "jede Postkarte", head: "Anzahl der Postkarten", prices: [0.7, 0.9, 1.1, 1.2] },
  { id: "eis", one: "Kugel", many: "Kugeln", thing: "Eine Kugel Eis", each: "jede Kugel", head: "Anzahl der Kugeln", prices: [1.2, 1.4, 1.5, 1.6, 1.8] },
  { id: "muffin", one: "Muffin", many: "Muffins", thing: "Ein Muffin beim Kuchenbasar", each: "jeder Muffin", head: "Anzahl der Muffins", prices: [1.2, 1.5, 1.8, 2.5] },
];

interface StaffelInfo {
  rule: string; head: string; xs: number[]; price: (x: number) => number; noCap: (x: number) => number; linear: (x: number) => number; why: string; capMsg: string; linMsg: string;
  /** Grundpreis, Zuschlag je weitere Einheit, Höchstbetrag, Anzahl der Einheiten im Grundpreis, Einheit (Einzahl/Mehrzahl), Geldformat, Name des Höchstbetrags */
  b: number; a: number; cap: number; thr: number; u1: string; uN: string; fmt: (v: number) => string; capWord: string;
}
interface StaffelCtx { id: string; make: (rng: Rng) => StaffelInfo }

/** Standardfall „Grundpreis + Zuschlag je weitere Einheit, höchstens Höchstbetrag“ */
function staffelInfo(o: { rule: string; head: string; xs: number[]; b: number; a: number; cap: number; thr: number; u1: string; uN: string; fmt?: (v: number) => string; capWord: string; capMsg: string; linMsg: string; why: string }): StaffelInfo {
  const fmt = o.fmt ?? eur2;
  const noCap = (x: number) => rnd(o.b + o.a * (x - o.thr));
  return {
    ...o, fmt,
    price: (x) => Math.min(o.cap, noCap(x)), noCap, linear: (x) => rnd(o.b + o.a * (x - o.thr + 1)),
  };
}
/** Rechenzeilen zu x Einheiten im Lösungsweg (über dem Höchstbetrag: Vergleich und Ergebnis je in eigener Zeile) */
function staffelLine(r: StaffelInfo, x: number): { text: string; calc: string[] } {
  const extra = Math.max(0, x - r.thr);
  const un = rnd(r.b + r.a * extra);
  const unit = x === 1 ? r.u1 : r.uN;
  const capped = un > r.cap + 1e-9;
  const text = extra === 0
    ? `Bei ${x} ${unit} gilt nur der Grundpreis.`
    : `Zum Grundpreis kommen ${extra} weitere ${extra === 1 ? r.u1 : r.uN} dazu${capped ? ", aber der Höchstbetrag begrenzt den Preis" : ""}.`;
  const sum = extra === 0 ? r.fmt(r.b) : `${r.fmt(r.b)} + ${extra} · ${r.fmt(r.a)} = ${r.fmt(un)}`;
  return { text, calc: capped ? [sum, `${r.fmt(un)} > ${r.fmt(r.cap)}`, `Preis: ${r.fmt(r.cap)}`] : [sum] };
}

const STAFFEL_CTX: StaffelCtx[] = [
  {
    id: "zonen",
    make: (rng) => {
      const b = pick(rng, [1.8, 2, 2.2, 2.4, 2.6]);
      const a = pick(rng, [0.6, 0.7, 0.8, 0.9, 1]);
      const cap = rnd(b + a * pick(rng, [3, 4]));
      return staffelInfo({
        rule: `Im Nahverkehr kostet eine Fahrt in 1 Zone ${eur2(b)}. Jede weitere Zone kostet ${eur2(a)} mehr. Mehr als ${eur2(cap)} kostet eine Fahrt nie.`,
        head: "Anzahl der Zonen", xs: [1, 2, 3, 4, 5, 6], b, a, cap, thr: 1, u1: "Zone", uN: "Zonen", capWord: "Höchstpreis",
        why: `Preis = ${money(b)} € + (Zonen − 1) · ${money(a)} €, höchstens ${eur2(cap)}.`,
        capMsg: `Mehr als ${eur2(cap)} kostet keine Fahrt.`, linMsg: `Die erste Zone kostet ${eur2(b)}. Erst ab der zweiten Zone kommen je ${eur2(a)} dazu.`,
      });
    },
  },
  {
    id: "fahrradverleih",
    make: (rng) => {
      const b = pick(rng, [5, 6, 7, 8]);
      const a = pick(rng, [2, 2.5, 3, 3.5]);
      const cap = rnd(b + a * pick(rng, [3, 4]));
      return staffelInfo({
        rule: `Beim Fahrradverleih kostet die erste Stunde ${eur2(b)}, jede weitere Stunde ${eur2(a)}. Der Tagespreis beträgt höchstens ${eur2(cap)}.`,
        head: "Leihdauer (h)", xs: [1, 2, 3, 4, 5, 6], b, a, cap, thr: 1, u1: "Stunde", uN: "Stunden", capWord: "Tagespreis",
        why: `Preis = ${money(b)} € + (Stunden − 1) · ${money(a)} €, höchstens ${eur2(cap)}.`,
        capMsg: `Der Tagespreis ist höchstens ${eur2(cap)}.`, linMsg: `Die erste Stunde kostet ${eur2(b)}. Erst ab der zweiten Stunde kommen je ${eur2(a)} dazu.`,
      });
    },
  },
  {
    id: "parkhaus",
    make: (rng) => {
      const b = pick(rng, [2.5, 3, 3.5, 4]);
      const a = pick(rng, [1, 1.5, 2, 2.5]);
      const cap = rnd(b + a * pick(rng, [3, 4]));
      return staffelInfo({
        rule: `Im Parkhaus kostet die erste Stunde ${eur2(b)}, jede weitere Stunde ${eur2(a)}. Am Tag zahlt man höchstens ${eur2(cap)}.`,
        head: "Parkdauer (h)", xs: [1, 2, 3, 4, 5, 6], b, a, cap, thr: 1, u1: "Stunde", uN: "Stunden", capWord: "Tageshöchstpreis",
        why: `Preis = ${money(b)} € + (Stunden − 1) · ${money(a)} €, höchstens ${eur2(cap)}.`,
        capMsg: `Am Tag zahlt man höchstens ${eur2(cap)}.`, linMsg: `Die erste Stunde kostet ${eur2(b)}. Erst ab der zweiten Stunde kommen je ${eur2(a)} dazu.`,
      });
    },
  },
  {
    id: "kanu",
    make: (rng) => {
      const b = pick(rng, [6, 8, 9, 10]);
      const a = pick(rng, [3, 4, 4.5, 5]);
      const cap = rnd(b + a * pick(rng, [2, 3, 4]));
      return staffelInfo({
        rule: `Ein Kanuverleih berechnet für die erste Stunde ${eur2(b)}, für jede weitere Stunde ${eur2(a)}. Ein ganzer Tag kostet höchstens ${eur2(cap)}.`,
        head: "Mietdauer (h)", xs: [1, 2, 3, 4, 5, 6], b, a, cap, thr: 1, u1: "Stunde", uN: "Stunden", capWord: "Tagespreis",
        why: `Preis = ${money(b)} € + (Stunden − 1) · ${money(a)} €, höchstens ${eur2(cap)}.`,
        capMsg: `Ein ganzer Tag kostet höchstens ${eur2(cap)}.`, linMsg: `Die erste Stunde kostet ${eur2(b)}. Erst ab der zweiten Stunde kommen je ${eur2(a)} dazu.`,
      });
    },
  },
  {
    id: "erlebnisbad",
    make: (rng) => {
      const b = pick(rng, [4, 4.5, 5, 6]);
      const a = pick(rng, [1, 1.5, 2]);
      const cap = rnd(b + a * pick(rng, [3, 4, 5]));
      return staffelInfo({
        rule: `Im Erlebnisbad kostet die erste Stunde ${eur2(b)}, jede weitere Stunde ${eur2(a)}. Die Tageskarte kostet ${eur2(cap)} und wird nie überschritten.`,
        head: "Badezeit (h)", xs: [1, 2, 3, 4, 5, 6], b, a, cap, thr: 1, u1: "Stunde", uN: "Stunden", capWord: "Tageskarte",
        why: `Preis = ${money(b)} € + (Stunden − 1) · ${money(a)} €, höchstens ${eur2(cap)}.`,
        capMsg: `Mehr als die Tageskarte (${eur2(cap)}) zahlt niemand.`, linMsg: `Die erste Stunde kostet ${eur2(b)}. Erst ab der zweiten Stunde kommen je ${eur2(a)} dazu.`,
      });
    },
  },
  {
    id: "kletterhalle",
    make: (rng) => {
      const b = pick(rng, [9, 10, 12, 14]);
      const a = pick(rng, [3, 4, 5, 6]);
      const cap = rnd(b + a * pick(rng, [2, 3]));
      return staffelInfo({
        rule: `In der Kletterhalle kosten die ersten zwei Stunden zusammen ${b} €, jede weitere angefangene Stunde ${a} €. Die Tageskarte kostet ${cap} €.`,
        head: "Kletterzeit (h)", xs: [2, 3, 4, 5, 6, 7], b, a, cap, thr: 2, u1: "Stunde", uN: "Stunden", fmt: (v) => (Number.isInteger(v) ? `${v} €` : eur2(v)), capWord: "Tageskarte",
        why: `Preis = ${b} € + (Stunden − 2) · ${a} €, aber nie mehr als die Tageskarte (${cap} €).`,
        capMsg: `Mehr als die Tageskarte (${cap} €) zahlt niemand.`, linMsg: `Die ersten zwei Stunden kosten zusammen ${b} €.`,
      });
    },
  },
];

function tabelleVorschrift(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, PIECE_CTX);
    const p = pick(rng, c.prices);
    const xs = sortedSample(rng, [2, 3, 4, 5, 6, 7, 8, 10, 12], randInt(rng, 4, 5));
    const what = (x: number) => `${x} ${x === 1 ? c.one : c.many}`;
    const prices = xs.map((x) => p * x);
    const whyOptions = [
      `Weil ${c.each} gleich viel kostet: Zum Doppelten gehört das Doppelte.`,
      `Weil die Anzahl der ${c.many} immer größer wird.`,
      `Weil der Preis mit der Anzahl wächst, aber nicht gleichmäßig.`,
    ];
    return {
      intro: [text(`${c.thing} kostet ${eur2(p)}.`)],
      steps: [
        { ...step(
          "Vervollständige die Tabelle.",
          [hTable(c.head, "Preis (€)", xs.map((x) => [f(x)]), xs.map((x) => [mg(p * x, dropAnswers([m(p * (x - 1), `Das ist der Preis für ${what(x - 1)}. Zähle noch einmal.`), m(p * (x + 1), `Das ist der Preis für ${what(x + 1)}. Zähle noch einmal.`)], prices))]))],
          `Was musst du mit ${f(xs[0])} und ${eur2(p)} tun, damit du den Preis für ${what(xs[0])} bekommst?`,
          `Preis = Anzahl · Einzelpreis (${eur2(p)}): ` + xs.map((x) => `${what(x)} kosten ${eur2(p * x)}`).join(", "),
          [
            W("Regel", `Der Preis ist die Anzahl mal der Einzelpreis (${eur2(p)}).`),
            ...xs.map((x) => W(what(x), `Anzahl mal Einzelpreis.`, `${x} · ${eur2(p)} = ${eur2(p * x)}`)),
          ],
        ), hintRetry: `Nimm ${what(xs[0])} aus der Tabelle. Rechne ${f(xs[0])} · ${eur2(p)}.` },
        { ...step(
          "Warum ist diese Zuordnung proportional?",
          [(() => {
            const node = choice(rng, [whyOptions[0]], whyOptions.slice(1)) as Extract<Content, { t: "choice" }>;
            node.mistakes = node.options.flatMap((o, k) => o === whyOptions[0] ? [] : [om(
              k,
              "Überlege: Was passiert mit dem Preis, wenn du die doppelte Anzahl kaufst?",
              `„${o}“ begründet die Proportionalität nicht. ${cap1(c.each)} kostet gleich viel (${eur2(p)}): Zum Doppelten gehört der doppelte Preis.`,
              `${cap1(c.each)} kostet ${eur2(p)}. Der Preis ist das Gleichvielfache der Anzahl.`,
              1,
              { tag: "Begründung verfehlt", rule: "Proportional heißt: Zu jeder Anzahl gehört das Gleichvielfache des Einzelpreises.", next: "Verdopple eine Anzahl aus der Tabelle und prüfe, ob sich der Preis ebenfalls verdoppelt." },
            )]);
            return node;
          })()],
          `Der Preis ist ${eur2(p)} pro ${c.one}. Verdopple eine Anzahl und prüfe, ob sich der Preis auch verdoppelt.`,
          `${cap1(c.each)} kostet ${eur2(p)}. Zum Doppelten gehört der doppelte Preis.`,
          [
            W("Einzelpreis", `${cap1(c.each)} kostet ${eur2(p)}.`),
            W("Begründung", "Damit gehört zum Doppelten das Doppelte: Die Zuordnung ist proportional.", `${eur2(p)} · 2 = ${eur2(2 * p)}`),
          ],
        ), hintRetry: `Rechne 1 · ${eur2(p)} und 2 · ${eur2(p)}. Vergleiche die beiden Ergebnisse.` },
      ],
      context: "vorschrift: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, STAFFEL_CTX);
    const r = c.make(rng);
    const prices = r.xs.map((x) => r.price(x));
    return {
      intro: [text(r.rule)],
      steps: [{ ...step(
        "Vervollständige die Tabelle.",
        [hTable(r.head, "Preis (€)", r.xs.map((x) => [f(x)]), r.xs.map((x) => [mg(r.price(x), [...dropAnswers([m(r.linear(x), r.linMsg)], prices), { ...m(r.cap, r.capMsg), above: true, tag: "Höchstpreis übersehen", rule: `Mehr als ${r.fmt(r.cap)} zahlt man nie.` }])]))],
        `Nimm für ${r.thr + 1} ${r.uN} den Grundpreis und addiere einmal ${r.fmt(r.a)}.`,
        r.why + " Tabelle: " + r.xs.map((x) => `${x} ${x === 1 ? r.u1 : r.uN} ${x === 1 ? "kostet" : "kosten"} ${eur2(r.price(x))}`).join(", "),
        [
          W("Regel lesen", `${r.fmt(r.b)} gelten für ${r.thr === 1 ? `die erste ${r.u1}` : `die ersten ${r.thr} ${r.uN}`}. Jede weitere ${r.u1} kostet ${r.fmt(r.a)} mehr. Mehr als ${r.fmt(r.cap)} kostet es nicht.`),
          ...r.xs.map((x) => { const l = staffelLine(r, x); return W(`${x} ${x === 1 ? r.u1 : r.uN}`, l.text, ...l.calc); }),
        ],
      ), hintRetry: `Bei ${r.thr + 2} ${r.uN} kommt der Zuschlag ${r.fmt(r.a)} zweimal zum Grundpreis ${r.fmt(r.b)} dazu. Ist die Summe größer als ${r.fmt(r.cap)}, gilt ${r.fmt(r.cap)}.` }],
      context: "staffel: " + c.id,
    };
  }
  if (rng() < 0.5) {
    const p = pick(rng, [3, 4, 5, 6]);
    const xs = sortedSample(rng, [15, 20, 25, 30, 40, 45, 50, 60, 70, 75, 80, 90, 100, 110], 5);
    const halves = (x: number) => Math.ceil(x / 30);
    const what = pick(rng, [["ein Tretboot", "Tretboot"], ["ein Kanu", "Kanu"], ["ein Ruderboot", "Ruderboot"]]);
    const hs = (x: number) => pl(halves(x), "angefangene halbe Stunde", "angefangene halbe Stunden");
    const bootWhy = [
      "Weil jede angefangene halbe Stunde voll bezahlt wird.",
      "Weil 35 Minuten auf ganze 60 Minuten aufgerundet werden.",
      "Weil jede Fahrt pauschal abgerechnet wird.",
    ];
    return {
      intro: [text(`Am See kostet ${what[0]} für jede angefangene halbe Stunde ${p} €.`)],
      steps: [
        { ...step(
          "Vervollständige die Tabelle.",
          [hTable("Fahrzeit (min)", "Preis (€)", xs.map((x) => [f(x)]), xs.map((x) => [g(p * halves(x), dropAnswers([m(p * Math.floor(x / 30), "„Angefangen“ heißt: Auch eine nur teilweise genutzte halbe Stunde wird ganz bezahlt."), m(rnd((p * x) / 30), "Hier wird nicht minutengenau abgerechnet, sondern je angefangene halbe Stunde.")], xs.map((v) => p * halves(v))))]))],
          `Teile ${f(xs[0])} Minuten in halbe Stunden: Ein angefangener Abschnitt zählt schon ganz.`,
          `Jede angefangene halbe Stunde kostet ${p} €: ` + xs.map((x) => `${x} Minuten zählen als ${hs(x)}, das kostet ${p * halves(x)} €`).join(", "),
          [
            W("Abrechnung", `Bezahlt wird jede angefangene halbe Stunde (${p} €). Auch ein kurzer Rest zählt als ganze halbe Stunde.`),
            ...xs.map((x) => W(`${x} Minuten`, `${x} Minuten sind ${hs(x)}.`, `${halves(x)} · ${p} € = ${p * halves(x)} €`)),
          ],
        ), hintRetry: `Zum Beispiel zählen ${f(xs[xs.length - 1])} Minuten als ${hs(xs[xs.length - 1])}. Rechne so für jede Zeile: Anzahl der angefangenen halben Stunden mal ${p} €.` },
        step(
          "Warum kosten 35 Minuten so viel wie eine angefangene halbe Stunde?",
          [(() => {
            const node = choice(rng, [bootWhy[0]], bootWhy.slice(1)) as Extract<Content, { t: "choice" }>;
            node.mistakes = node.options.flatMap((o, k) => o === bootWhy[0] ? [] : [om(
              k,
              "Lies die Preisregel: Wird minutengenau abgerechnet oder in angefangenen halben Stunden?",
              `„${o}“ trifft nicht zu. Abgerechnet wird in angefangenen halben Stunden: 35 Minuten sind die zweite angefangene halbe Stunde und werden voll bezahlt.`,
              `35 Minuten beginnen die zweite halbe Stunde. Sie wird voll bezahlt.`,
              1,
              { tag: "Abrechnung verfehlt", rule: "Bei „jede angefangene halbe Stunde“ zählt jeder begonnene Abschnitt voll.", next: "Zähle, wie viele halbe Stunden in der Fahrzeit angefangen sind." },
            )]);
            return node;
          })()],
          "35 Minuten sind eine halbe Stunde plus 5 Minuten. Wie viele halbe Stunden sind damit angefangen, und was kostet die zweite?",
          "Jeder begonnene Abschnitt von 30 Minuten wird voll bezahlt. Deshalb kosten 35 Minuten zwei angefangene halbe Stunden.",
          [
            W("Regel lesen", `Bezahlt wird je angefangene halbe Stunde ${p} €.`),
            W("Rest zählt voll", "5 Minuten über einer vollen halben Stunde beginnen schon die nächste halbe Stunde. Sie wird ganz bezahlt.", `2 · ${p} € = ${2 * p} €`),
          ],
        ),
      ],
      context: "staffel: boot",
    };
  }
  // Staffelpreise: Einzelkarte oder Mehrfachkarte – der günstigste Preis
  const base = pick(rng, [
    { id: "bus", singles: [2.5, 3], multi: 3, save: [1, 1.5], what: "Eine Busfahrt", card: "3er-Karte", visits: "Fahrten" },
    { id: "bus4", singles: [2.5, 3], multi: 4, save: [1.5, 2], what: "Eine Busfahrt", card: "4er-Karte", visits: "Fahrten" },
    { id: "schwimmbad", singles: [3.5, 4, 4.5], multi: 5, save: [2.5, 3], what: "Ein Eintritt ins Hallenbad", card: "5er-Karte", visits: "Besuche" },
    { id: "kletter", singles: [6, 7, 8], multi: 3, save: [2, 3], what: "Ein Eintritt in die Boulderhalle", card: "3er-Karte", visits: "Besuche" },
    { id: "kino", singles: [8, 8.5, 9], multi: 4, save: [4, 5, 6], what: "Eine Kinokarte", card: "4er-Karte", visits: "Kinobesuche" },
    { id: "minigolf", singles: [4, 4.5, 5], multi: 3, save: [1.5, 2, 3], what: "Eine Runde Minigolf", card: "3er-Karte", visits: "Runden" },
  ]);
  const single = pick(rng, base.singles);
  const c = { ...base, single, multiPrice: rnd(base.multi * single - pick(rng, base.save)) };
  const costOf = (n: number, k: number) => rnd(k * c.multiPrice + Math.max(0, n - k * c.multi) * c.single);
  const best = (n: number) => {
    let min = Infinity;
    for (let k = 0; k * c.multi <= n + c.multi; k++) min = Math.min(min, costOf(n, k));
    return rnd(min);
  };
  /** günstigste Kombination als Text und Rechnung */
  const combo = (n: number) => {
    let bestK = 0;
    for (let k = 0; k * c.multi <= n + c.multi; k++) if (costOf(n, k) < costOf(n, bestK) - 1e-9) bestK = k;
    const rest = Math.max(0, n - bestK * c.multi);
    const cards = bestK === 0 ? "" : `${bestK} ${bestK === 1 ? c.card : c.card.replace("-Karte", "-Karten")}${bestK * c.multi > n ? " (nicht ganz genutzt)" : ""}`;
    const singles = rest > 0 ? `${rest} ${rest === 1 ? "Einzelkarte" : "Einzelkarten"}` : "";
    const calc = bestK === 0
      ? `${n} · ${eur2(c.single)} = ${eur2(best(n))}`
      : `${bestK} · ${eur2(c.multiPrice)}${rest > 0 ? ` + ${rest} · ${eur2(c.single)}` : ""} = ${eur2(best(n))}`;
    return { text: [cards, singles].filter(Boolean).join(" und ") || "nur Einzelkarten", calc };
  };
  const xs = [1, 2, 3, 4, 5, 6, 7, 8].filter((x) => x <= c.multi * 2 + 1).slice(0, 7);
  const shown = sortedSample(rng, xs.slice(1), 5);
  const bestAll = shown.map(best);
  const cardCost = rnd(c.multi * c.single);
  const compareOpts = [c.card, `${c.multi} Einzelkarten`, "Beide kosten gleich viel"];
  const compareStep = { ...step(
    `Vergleiche für genau ${c.multi} ${c.visits}: Was ist günstiger, eine ${c.card} oder ${c.multi} Einzelkarten?`,
    [(() => {
      const node = choice(rng, [compareOpts[0]], compareOpts.slice(1)) as Extract<Content, { t: "choice" }>;
      node.mistakes = node.options.flatMap((o, k) => o === compareOpts[0] ? [] : [om(
        k,
        `Rechne beide Möglichkeiten für genau ${c.multi} ${c.visits} aus und vergleiche die Preise.`,
        `${c.multi} Einzelkarten kosten ${c.multi} · ${eur2(c.single)} = ${eur2(cardCost)}. Die ${c.card} kostet ${eur2(c.multiPrice)}. Das ist weniger.`,
        `${c.multi} Einzelkarten: ${eur2(cardCost)}, ${c.card}: ${eur2(c.multiPrice)}.`,
        1,
        { tag: "Preisvergleich", rule: "Man vergleicht Angebote für dieselbe Anzahl. Die Mehrfachkarte ist günstiger, wenn sie weniger kostet als die gleich vielen Einzelkarten.", next: "Rechne die Einzelkarten und die Mehrfachkarte für dieselbe Anzahl aus und vergleiche." },
      )]);
      return node;
    })()],
    `Die ${c.card} kostet ${eur2(c.multiPrice)} für ${c.multi} ${c.visits}. Rechne den Preis für ${c.multi} Einzelkarten und vergleiche.`,
    `Für genau ${c.multi} ${c.visits} sind ${c.multi} Einzelkarten teurer (${eur2(cardCost)}) als die ${c.card} (${eur2(c.multiPrice)}).`,
    [
      W("Einzelkarten", `Für ${c.multi} ${c.visits} mit Einzelkarten: ${c.multi} · ${eur2(c.single)} = ${eur2(cardCost)}.`, `${c.multi} · ${eur2(c.single)} = ${eur2(cardCost)}`),
      W("Mehrfachkarte", `Die ${c.card} kostet ${eur2(c.multiPrice)}. Das ist weniger als ${eur2(cardCost)}.`, `${eur2(c.multiPrice)} < ${eur2(cardCost)}`),
    ],
  ), hintRetry: `Rechne ${c.multi} · ${eur2(c.single)}. Ist das mehr oder weniger als ${eur2(c.multiPrice)}?` };
  return {
    intro: [text(`${c.what} kostet ${eur2(c.single)}. Eine ${c.card} kostet ${eur2(c.multiPrice)}. Man darf eine ${c.card} auch kaufen, wenn man sie nicht ganz ausnutzt.`)],
    steps: [compareStep, { ...step(
      "Trage jeweils den günstigsten Preis ein.",
      [hTable(`Anzahl der ${c.visits}`, "Preis (€)", shown.map((x) => [f(x)]), shown.map((x) => [mg(best(x), dropAnswers([m(rnd(x * c.single), `Das ist der Preis mit lauter Einzelkarten. Geht es mit der ${c.card} günstiger?`)], bestAll))]))],
      `Nimm eine Anzahl aus der Tabelle: ${c.multi} Einzelkarten zu ${eur2(c.single)} oder eine ${c.card} für ${eur2(c.multiPrice)}. Was ist günstiger?`,
      "Günstigster Preis je Anzahl: " + shown.map((x) => `${x} ${c.visits} kosten höchstens ${eur2(best(x))}`).join(", "),
      [
        W("Möglichkeiten", `Man kann nur Einzelkarten kaufen (je ${eur2(c.single)}) oder eine ${c.card} (${eur2(c.multiPrice)}) und den Rest einzeln. Die ${c.card} darf man auch kaufen, wenn man sie nicht ganz ausnutzt.`),
        ...shown.map((x) => { const cb = combo(x); return W(`${x} ${c.visits}`, `Am günstigsten: ${cb.text}. Nur Einzelkarten wären ${eur2(x * c.single)}.`, cb.calc); }),
      ],
    ), hintRetry: `Die ${c.card} kostet ${eur2(c.multiPrice)} für ${c.multi} ${c.visits}. Vergleiche mit dem Preis für ${c.multi} Einzelkarten.` }],
    context: "staffel: " + c.id,
  };
}

// zuord-darstellung-wechseln -------------------------------------------------

const CHART_CTX = [
  { id: "ausleihen", title: "Ausleihen in der Schulbücherei", head: "Tag", labels: ["Mo", "Di", "Mi", "Do", "Fr"], unit: "Bücher", min: 10, max: 80, s1: [5, 10], s2: [10, 20] },
  { id: "pfandflaschen", title: "Gesammelte Pfandflaschen", head: "Klasse", labels: ["7a", "7b", "7c", "7d"], unit: "Flaschen", min: 50, max: 400, s1: [50], s2: [50, 100] },
  { id: "sonnenstunden", title: "Sonnenstunden auf Norderney", head: "Monat", labels: ["Apr", "Mai", "Jun", "Jul", "Aug"], unit: "Stunden", min: 160, max: 240, s1: [20], s2: [20, 40] },
  { id: "laeufer", title: "Runden beim Spendenlauf", head: "Kind", labels: ["Ali", "Bea", "Carl", "Dana", "Emil"], unit: "Runden", min: 4, max: 30, s1: [2, 5], s2: [4, 10] },
  { id: "besucher", title: "Besucher im Tierpark", head: "Tag", labels: ["Mo", "Di", "Mi", "Do", "Fr", "Sa"], unit: "Besucher", min: 200, max: 1200, s1: [100, 200], s2: [100, 200] },
  { id: "tore", title: "Tore in der Hallenrunde", head: "Mannschaft", labels: ["Löwen", "Adler", "Haie", "Füchse"], unit: "Tore", min: 4, max: 30, s1: [2, 5], s2: [4, 10] },
  { id: "muell", title: "Gesammelter Müll beim Strandputz", head: "Gruppe", labels: ["A", "B", "C", "D", "E"], unit: "kg", min: 10, max: 60, s1: [5, 10], s2: [10, 20] },
];
type ChartCtx = (typeof CHART_CTX)[number];

/** Werte im realistischen Bereich des Kontexts: Vielfache von step (half: auch halbe Schritte) */
function chartValues(rng: Rng, c: ChartCtx, stepY: number, half: boolean): number[] {
  const unit = half ? stepY / 2 : stepY;
  const lo = Math.max(1, Math.ceil(c.min / unit));
  const hi = Math.floor(c.max / unit);
  return c.labels.map(() => unit * randInt(rng, lo, hi));
}

const RULE_WORDS: Record<number, string> = { 2: "Doppeltes", 3: "Dreifaches", 4: "Vierfaches", 5: "Fünffaches", 6: "Sechsfaches" };

const PIE_CTX = [
  { id: "schulweg", q: "Wie kommst du zur Schule?", head: "Schulweg", cats: ["zu Fuß", "Rad", "Bus", "Auto", "Bahn"] },
  { id: "sport", q: "Welchen Sport machst du am liebsten?", head: "Sportart", cats: ["Fußball", "Turnen", "Tennis", "Reiten", "Handball"] },
  { id: "haustier", q: "Welches Haustier hast du?", head: "Haustier", cats: ["Hund", "Katze", "Hase", "Fische", "keins"] },
  { id: "snack", q: "Was isst du in der Pause?", head: "Pausensnack", cats: ["Brot", "Obst", "Müsli", "Joghurt", "nichts"] },
  { id: "fach", q: "Was ist dein Lieblingsfach?", head: "Fach", cats: ["Mathe", "Sport", "Kunst", "Musik", "Bio"] },
];
/** nur ½, ¼ und ⅛ – gut am Kreis zu erkennen */
const PIE_SHARES = [[4, 2, 1, 1], [2, 2, 2, 1, 1], [4, 2, 2], [2, 1, 2, 1, 2], [4, 1, 1, 2], [2, 4, 1, 1], [2, 2, 4], [1, 4, 1, 2]];

/** Schritt mit kindgerechterer Anweisung; der Fingerabdruck bleibt bei der früheren Fassung */
const stepK = (old: string, instruction: string, ...rest: Parameters<typeof step> extends [string, ...infer R] ? R : never): Step => ({ ...step(instruction, ...rest), keyInstruction: old });

function darstellungWechseln(level: Level, rng: Rng): Draft {
  if (level === 1 || (level === 2 && rng() < 0.5)) {
    const c = pick(rng, CHART_CTX);
    const stepY = pick(rng, level === 1 ? c.s1 : c.s2);
    const count = c.labels.length;
    const values = chartValues(rng, c, stepY, level === 2);
    if (level === 2 && values.every((v) => v % stepY === 0)) values[randInt(rng, 0, count - 1)] += stepY / 2;
    const max = Math.ceil((Math.max(...values) + 1) / stepY) * stepY;
    return {
      intro: [{ t: "bars", orientation: level === 1 ? "vertical" : "horizontal", title: c.title, labels: c.labels, values, axisStep: stepY, max, unit: c.unit }],
      steps: [stepK(
        "Übertrage die Werte aus dem Diagramm in die Tabelle.",
        "Lies jede Säule bzw. jeden Balken ab und schreibe die Zahl in die Tabelle.",
        [hTable(c.head, c.unit, c.labels.map((l) => [l]), values.map((v) => [g(v, [m(v + stepY, `Eine Linie bedeutet ${stepY} ${c.unit}. Zähle noch einmal.`), m(v - stepY, `Eine Linie bedeutet ${stepY} ${c.unit}. Zähle noch einmal.`), ...(v % stepY !== 0 ? [m(v - stepY / 2, "Das Balkenende liegt genau zwischen zwei Linien – nimm die Mitte."), m(v + stepY / 2, "Das Balkenende liegt genau zwischen zwei Linien – nimm die Mitte.")] : [])])]))],
        `Jede Linie bedeutet ${stepY} ${c.unit}. Zähle bis zum Balkenende und lies dort ab${level === 2 ? ", bei einem Ende zwischen zwei Linien nimm die Mitte" : ""}.`,
        c.labels.map((l, i) => `${l}: ${values[i]}`).join(", "),
        [
          W("Achse lesen", `Auf der Achse steht jede Linie für ${stepY} ${c.unit}. Daran liest man jedes ${level === 1 ? "Säulenende" : "Balkenende"} ab.${level === 2 ? ` Liegt ein Ende zwischen zwei Linien, ist es genau die Mitte.` : ""}`),
          ...c.labels.map((l, i) => W(l, `Das ${level === 1 ? "Säulenende" : "Balkenende"} von ${l} liegt bei ${f(values[i])} ${c.unit}.`, `${l}: ${f(values[i])} ${c.unit}`)),
        ],
      )],
      context: "diagramm: " + c.id,
    };
  }
  if (level === 2) {
    const k = randInt(rng, 2, 6);
    const xs = sortedSample(rng, [1, 2, 3, 4, 5, 6, 7], 3);
    const rules = [
      { rule: `Jeder Zahl wird ihr ${RULE_WORDS[k]} zugeordnet.`, fn: (x: number) => k * x },
      { rule: `Jeder Zahl wird die um ${k} größere Zahl zugeordnet.`, fn: (x: number) => x + k },
      { rule: "Jeder Zahl wird das Produkt mit sich selbst zugeordnet.", fn: (x: number) => x * x },
      { rule: `Jeder Zahl wird das Doppelte, vermindert um 1, zugeordnet.`, fn: (x: number) => 2 * x - 1 },
    ];
    const used = shuffle(rng, rules).slice(0, 3);
    const pairText = (r: (typeof rules)[number]) => xs.map((x) => `${x} → ${r.fn(x)}`).join(";  ");
    if (new Set(used.map(pairText)).size < 3) return darstellungWechseln(level, rng);
    const labels = ["Tabelle A", "Tabelle B", "Tabelle C"];
    const right = shuffle(rng, labels);
    // gezielte Rückmeldung je falscher Paarung: an einer Zahl, bei der sich beide Vorschriften unterscheiden
    const pairMistakes = used.flatMap((r, i) => used.flatMap((other, j) => {
      if (i === j) return [];
      const x = xs.find((v) => r.fn(v) !== other.fn(v)) ?? xs[0];
      return [{
        left: i, right: right.indexOf(labels[j]),
        message: `Rechne die Vorschrift „${r.rule}“ für eine Zahl der ${labels[j]} aus und vergleiche.`,
        why: `Setzt du ${x} in diese Vorschrift ein, kommt ${r.fn(x)} heraus. In ${labels[j]} steht bei ${x} aber ${other.fn(x)}.`,
        tag: "Tabelle passt nicht", rule: "Eine Tabelle passt nur, wenn die Vorschrift für jede Zahl der Tabelle den Wert daneben ergibt.",
        next: "Wähle eine Zahl aus der Tabelle, wende die Vorschrift an und vergleiche mit dem Wert daneben.",
        short: `Bei ${x} ergibt diese Vorschrift ${r.fn(x)}, die gewählte Tabelle zeigt ${other.fn(x)}.`, row: i + 1,
      }];
    }));
    const worked: WorkedLine[] = [
      W("Vorschrift prüfen", "Setze eine Zahl aus der Tabelle in die Vorschrift ein und vergleiche das Ergebnis mit dem Wert daneben."),
      ...used.map((r, i) => W(labels[i], `Alle Wertepaare der ${labels[i]} erfüllen die Vorschrift „${r.rule}“.`, xs.map((x) => `${x} → ${r.fn(x)}`).join(";  "))),
    ];
    return {
      steps: [stepK(
        "Ordne jeder Wortvorschrift die passende Wertetabelle zu.",
        "Welche Tabelle passt zu welcher Vorschrift? Verbinde beide.",
        [
          ...used.flatMap((r, i): Content[] => [text({ bold: `${labels[i]}:` }), hTable("x", "y", xs.map((x) => [f(x)]), xs.map((x) => [f(r.fn(x))]))]),
          { t: "match", left: used.map((r) => r.rule), right, answer: used.map((_, i) => right.indexOf(labels[i])), mistakes: pairMistakes },
        ],
        "Nimm eine Vorschrift und rechne mit einer Zahl aus der Tabelle. Beispiel: „Jeder Zahl wird ihr Doppeltes zugeordnet“ – aus 3 wird 6. Steht in der Tabelle neben 3 eine 6? Prüfe dann noch eine zweite Zahl, denn manchmal passt ein Paar zu zwei Vorschriften.",
        used.map((r, i) => `${r.rule} → ${labels[i]}`).join(" · "),
        worked,
      )],
      context: "vorschrift ↔ tabelle",
    };
  }
  const c = pick(rng, PIE_CTX);
  const shares = pick(rng, PIE_SHARES);
  const total = pick(rng, [24, 32]);
  const cls = `7${pick(rng, ["a", "b", "c", "d"])}`;
  const cats = shuffle(rng, c.cats).slice(0, shares.length);
  const counts = shares.map((e) => (total * e) / 8);
  const frWord = (e: number) => ["", "ein Achtel", "ein Viertel", "drei Achtel", "die Hälfte"][e];
  // Einteilung wie im Bild: nur Viertel und Hälften → in Vierteln reden, sonst in Achteln
  const den = shares.every((e) => e % 2 === 0) ? 4 : 8;
  const part = den === 4 ? "Viertel" : "Achtel";
  const parts = shares.map((e) => (e * den) / 8);
  const partOptions = [
    `Weil der ganze Kreis in ${den} gleich große ${part} geteilt ist.`,
    `Weil genau ${den} Kinder geantwortet haben.`,
    `Weil jeder Kreis ein ${part} des Diagramms ist.`,
  ];
  return {
    intro: [text(`In der ${cls} wurden alle ${total} Kinder gefragt: „${c.q}“`), { t: "pie", labels: cats, values: shares }],
    steps: [
      { ...stepK(
        "Wie viele Kinder haben jeweils so geantwortet? Vervollständige die Tabelle.",
        "Wie viele Kinder gehören zu jedem Stück des Kreises? Trage die Anzahl ein.",
        // Kategorien untereinander: vier Spalten mit Feldern passen nicht aufs Handy
        [{ t: "table", head: [[c.head], ["Anzahl"]], rowHeads: true, rows: cats.map((x, i) => [[x], [g(counts[i], dropAnswers([m(total / shares.length, "Die Teile sind nicht gleich groß. Welcher Anteil des Kreises ist es genau?"), m(parts[i], `Du hast die ${part} gezählt. Wie viele Kinder sind ein ${part}?`), m(total / shares[i], "Rechne: Anteil · Anzahl aller Kinder.")], counts))]]) }],
        `Der ganze Kreis steht für alle ${total} Kinder. In wie viele gleich große Teile ist er geteilt?`,
        cats.map((x, i) => `${x}: ${frWord(shares[i])} von ${total} = ${counts[i]}`).join("; "),
        [
          W("Ganzer Kreis", `Der ganze Kreis sind alle ${total} Kinder. Er ist in ${den} gleich große ${part} geteilt.`, `${total} : ${den} = ${total / den}`),
          ...cats.map((x, i) => W(x, `${x} nimmt ${frWord(shares[i])} des Kreises ein, also ${parts[i]} ${part}.`, `${parts[i]} · ${total / den} = ${counts[i]}`)),
        ],
      ), hintRetry: (() => {
        const q = total / den;
        if (!counts.includes(q) && !counts.includes(den)) return `Der Kreis ist in ${den} gleich große Teile geteilt. Auf ein ${part} entfallen ${total} : ${den} = ${q} Kinder.`;
        if (!counts.includes(den)) return `Der Kreis ist in ${den} gleich große Teile geteilt. Auf ein ${part} entfallen ${total} : ${den} Kinder.`;
        const denWord = den === 4 ? "vier" : "acht";
        return `Der Kreis ist in ${denWord} gleich große Teile geteilt. Auf ein ${part} entfallen ${total} geteilt durch ${denWord} Kinder.`;
      })() },
      stepK(
        `Was bedeutet der Kreis? Warum ergeben alle Anteile zusammen ${den} ${part}?`,
        `Warum ergeben alle Stücke zusammen ${den} ${part}? Wähle die richtige Antwort.`,
        [(() => {
          const node = choice(rng, [partOptions[0]], partOptions.slice(1)) as Extract<Content, { t: "choice" }>;
          node.mistakes = node.options.flatMap((o, k) => o === partOptions[0] ? [] : [om(
            k,
            "Der Kreis zeigt Anteile aller Antworten. Woraus setzen sich diese Anteile zusammen?",
            `„${o}“ beschreibt nicht die Einteilung des Kreises. Der ganze Kreis steht für alle ${total} Kinder und ist in ${den} gleich große ${part} geteilt.`,
            `Der Kreis steht für alle ${total} Kinder.`,
            1,
            { tag: "Kreis falsch gedeutet", rule: `Ein Kreisdiagramm zeigt Anteile des Ganzen. Alle Anteile zusammen ergeben das Ganze, hier ${den} ${part}.`, next: `Zähle die ${part} im Kreis zusammen: Sie ergeben den ganzen Kreis.` },
          )]);
          return node;
        })()],
        `Welche der drei Begründungen passt zum Kreis mit den ${total} Kindern? Prüfe, ob sie die Einteilung des Kreises beschreibt.`,
        `Der ganze Kreis steht für alle ${total} Kinder und ist in ${den} ${part} geteilt. Alle Anteile zusammen ergeben ${den} ${part}.`,
        [
          W("Ganzen Kreis deuten", `Der Kreis steht für alle ${total} Kinder der Klasse.`),
          W("Anteile zusammenzählen", `Die Anteile im Kreis sind ${part}. Alle Anteile zusammen ergeben wieder den ganzen Kreis, also ${den} ${part}.`, parts.join(" + ") + ` = ${den}`),
        ],
      ),
    ],
    context: "kreis: " + c.id,
  };
}

// zuord-doppelskala ----------------------------------------------------------

interface ScaleCtx { id: string; intro: string; u1: string; u2: string; w1: string; w2: string; end: number; step: number; every: number; r: number; rs?: number[]; far: number[] }

const SCALE_CTX: ScaleCtx[] = [
  { id: "meilen", intro: "Auf einer Karte aus England stehen Entfernungen in Meilen. Die Doppelskala rechnet in Kilometer um.", u1: "mi", u2: "km", w1: "Meilen", w2: "Kilometer", end: 50, step: 5, every: 10, r: 1.6, far: [80, 100, 150, 200, 250, 300] },
  { id: "pfund", intro: "Für die Klassenfahrt nach London: Die Doppelskala rechnet Pfund in Euro um (4 £ ≈ 5 €).", u1: "£", u2: "€", w1: "Pfund", w2: "Euro", end: 40, step: 4, every: 8, r: 1.25, far: [80, 120, 160, 200, 240] },
  { id: "käse", intro: "Am Käsestand hängt eine Doppelskala: Masse und Preis.", u1: "kg", u2: "€", w1: "kg", w2: "Euro", end: 5, step: 0.5, every: 1, r: 12, rs: [12, 14, 16, 18, 20], far: [8, 10, 12, 15, 20] },
  { id: "zoll", intro: "Bildschirmgrößen werden in Zoll angegeben. Die Doppelskala rechnet in Zentimeter um (1 Zoll ≈ 2,5 cm).", u1: "Zoll", u2: "cm", w1: "Zoll", w2: "Zentimeter", end: 20, step: 2, every: 4, r: 2.5, far: [24, 32, 40, 48, 60] },
  { id: "benzin", intro: "An der Tankstelle hängt eine Doppelskala für den Literpreis.", u1: "ℓ", u2: "€", w1: "Liter", w2: "Euro", end: 50, step: 5, every: 10, r: 1.8, rs: [1.6, 1.7, 1.8, 1.9, 2], far: [60, 80, 100, 120, 150] },
  { id: "yards", intro: "Beim American Football werden Entfernungen in Yards gemessen. Die Doppelskala rechnet in Meter um (10 yd ≈ 9 m).", u1: "yd", u2: "m", w1: "Yards", w2: "Meter", end: 50, step: 5, every: 10, r: 0.9, far: [100, 150, 200, 250, 300] },
  { id: "unzen", intro: "Ein Rezept aus den USA gibt Mengen in Unzen an. Die Doppelskala rechnet in Gramm um (1 oz ≈ 30 g).", u1: "oz", u2: "g", w1: "Unzen", w2: "Gramm", end: 10, step: 1, every: 2, r: 30, far: [12, 16, 20, 24, 30] },
  { id: "fuss", intro: "In den USA werden Höhen in Fuß angegeben. Die Doppelskala rechnet in Meter um (10 ft ≈ 3 m).", u1: "ft", u2: "m", w1: "Fuß", w2: "Meter", end: 50, step: 5, every: 10, r: 0.3, far: [100, 200, 300, 400, 500] },
];

function doppelskala(level: Level, rng: Rng): Draft {
  const base = pick(rng, SCALE_CTX);
  const c = { ...base, r: base.rs ? pick(rng, base.rs) : base.r };
  const ticks = Array.from({ length: Math.round(c.end / c.step) }, (_, i) => rnd((i + 1) * c.step));
  const labeled = ticks.filter((t) => isInt(rnd(t / c.every)));
  const unlabeled = ticks.filter((t) => !isInt(rnd(t / c.every)));
  const scale2 = { start: 0, end: rnd(c.end * c.r), step: rnd(c.step * c.r), labelEvery: rnd(c.every * c.r), unit: c.u2 };
  const line = { start: 0, end: c.end, step: c.step, labelEvery: c.every };
  const conv = (v: number) => rnd(v * c.r);
  const back = (v: number) => rnd(v / c.r);
  const mist = (v: number) => [m(v, `Das ist der Wert auf der oberen Skala. Lies darunter in ${c.w2} ab.`), m(rnd(conv(v) + c.step * c.r), "Zähle die Teilstriche noch einmal. Du bist einen zu weit."), m(rnd(conv(v) - c.step * c.r), "Zähle die Teilstriche noch einmal. Du bist einen zu kurz.")];
  if (level === 1) {
    // unten nur jede zweite Marke beschriftet; gefragt wird genau dort, wo unten keine Zahl steht (nicht abschreibbar)
    const between = labeled.filter((t) => rnd(t / c.every) % 2 === 1);
    const vals = sortedSample(rng, between, Math.min(between.length, randInt(rng, 2, 3)));
    const sparse = { ...scale2, labelEvery: rnd(2 * c.every * c.r) };
    return {
      intro: [text(c.intro)],
      steps: [step(
        `Lies an den Pfeilen ab: Wie viel ${c.w2} sind das?`,
        [{ t: "numberline", line, unit: c.u1, scale2: sparse, labelGaps: vals.map((v) => ({ value: v, gap: g(conv(v), dropAnswers(mist(v), vals.map(conv)), { unit: c.u2 }) })) }],
        `Unten ist jeder Teilstrich ${f(c.step * c.r)} ${c.u2} wert. Zähle unten von der letzten beschrifteten Zahl bis zum Pfeil die Teilstriche.`,
        vals.map((v) => `${f(v)} ${c.u1} ≙ ${f(conv(v))} ${c.u2}`).join("; "),
        [
          W("Skalen lesen", `Oben steht die Skala in ${c.w1} (${c.u1}), unten die in ${c.w2} (${c.u2}). Zusammengehörige Werte liegen senkrecht übereinander.`),
          ...vals.map((v) => W(`${f(v)} ${c.u1}`, v + c.every <= c.end + 1e-9
            ? `Vom Pfeil bei ${f(v)} ${c.u1} senkrecht nach unten. Die Stelle liegt genau zwischen ${f(conv(v - c.every))} ${c.u2} und ${f(conv(v + c.every))} ${c.u2}.`
            : `Vom Pfeil bei ${f(v)} ${c.u1} senkrecht nach unten. Die Stelle liegt ${f(conv(c.every))} ${c.u2} nach ${f(conv(v - c.every))} ${c.u2}.`, `${f(v)} ${c.u1} ≙ ${f(conv(v))} ${c.u2}`)),
        ],
      )],
      context: "doppelskala: " + c.id,
    };
  }
  if (level === 2) {
    const [a, b] = sortedSample(rng, unlabeled, 2);
    const [p1, p2] = shuffle(rng, ticks.filter((t) => t !== a && t !== b)).slice(0, 2);
    const answers = [conv(a), conv(b), p1, p2];
    return {
      intro: [text(c.intro), { t: "numberline", line, unit: c.u1, scale2 }],
      steps: [step(
        "Lies an der Doppelskala ab und vervollständige die Tabelle.",
        [{
          t: "table", head: [[c.u1], [c.u2]],
          rows: [
            [[f(a)], [g(conv(a), dropAnswers(mist(a), answers))]],
            [[f(b)], [g(conv(b), dropAnswers(mist(b), answers))]],
            [[g(p1, dropAnswers([m(conv(p1), `Gesucht ist der Wert in ${c.w1} (obere Skala).`)], answers))], [f(conv(p1))]],
            [[g(p2, dropAnswers([m(conv(p2), `Gesucht ist der Wert in ${c.w1} (obere Skala).`)], answers))], [f(conv(p2))]],
          ],
        }],
        `Gehe oben von der letzten beschrifteten Zahl bis zum gesuchten Wert und zähle die Teilstriche. Unten zählst du genauso viele Teilstriche.`,
        [a, b, p1, p2].map((v) => `${f(v)} ${c.u1} ≙ ${f(conv(v))} ${c.u2}`).join("; "),
        [
          W("Teilstriche vergleichen", `Ein Teilstrich oben sind ${f(c.step)} ${c.u1}, unten ${f(rnd(c.step * c.r))} ${c.u2}.`),
          ...[a, b].map((v) => W(`${f(v)} ${c.u1}`, `${f(v)} ${c.u1} sind ${cnt(rnd(v / c.step), "Teilstrich", "Teilstriche")}. Unten ist jeder Teilstrich ${f(rnd(c.step * c.r))} ${c.u2}.`, `${f(rnd(v / c.step))} · ${f(rnd(c.step * c.r))} ${c.u2} = ${f(conv(v))} ${c.u2}`)),
          ...[p1, p2].map((v) => W(`${f(conv(v))} ${c.u2}`, `Auf der unteren Skala den Wert ${f(conv(v))} ${c.u2} suchen und senkrecht nach oben lesen.`, `${f(conv(v))} ${c.u2} ≙ ${f(v)} ${c.u1}`)),
        ],
      )],
      context: "doppelskala: " + c.id,
    };
  }
  const x = pick(rng, c.far);
  const y2 = pick(rng, c.far.filter((v) => v !== x).map(conv).filter((v) => isInt(v) || decOk(v, 1)));
  const x2 = back(y2);
  return {
    intro: [text(c.intro), { t: "numberline", line, unit: c.u1, scale2 }],
    steps: [{ ...step(
      "Rechne um.",
      [text(`${f(x)} ${c.u1} ≙ `, g(conv(x), dropAnswers([m(x, "Das ist der Ausgangswert. Rechne um."), m(rnd(x / c.r), "Andersherum: Die zweite Skala hat größere Zahlen.")], [conv(x), x2]), { unit: c.u2 })), text(`${f(y2)} ${c.u2} ≙ `, g(x2, dropAnswers([m(y2, "Das ist der Ausgangswert. Rechne um."), m(conv(y2), "Andersherum: Die obere Skala hat die kleineren Zahlen.")], [conv(x), x2]), { unit: c.u1 }))],
      `Nimm ein Wertepaar von der Skala, etwa ${f(c.every)} ${c.u1} ≙ ${f(c.every * c.r)} ${c.u2}. Wievielmal so groß ist ${f(x)} ${c.u1}?`,
      `${f(x)} ${c.u1} sind das ${f(x / c.every)}-Fache von ${f(c.every)} ${c.u1}, also ${f(x / c.every)} · ${f(c.every * c.r)} ${c.u2} = ${f(conv(x))} ${c.u2}. ${f(y2)} ${c.u2} sind das ${f(y2 / (c.every * c.r))}-Fache von ${f(c.every * c.r)} ${c.u2}, also ${f(x2)} ${c.u1}.`,
      [
        W("Wertepaar ablesen", `Die Skala endet bei ${f(c.end)} ${c.u1}. ${f(x)} ${c.u1} liegt darüber. Deshalb rechne ich mit dem ablesbaren Paar ${f(c.every)} ${c.u1} ≙ ${f(c.every * c.r)} ${c.u2}.`),
        W(`${f(x)} ${c.u1} umrechnen`, `${f(x)} ${c.u1} sind das ${f(x / c.every)}-Fache von ${f(c.every)} ${c.u1}. Dann ist auch der Wert unten das ${f(x / c.every)}-Fache.`, `${f(x / c.every)} · ${f(c.every * c.r)} ${c.u2} = ${f(conv(x))} ${c.u2}`),
        W(`${f(y2)} ${c.u2} umrechnen`, `${f(y2)} ${c.u2} sind das ${f(y2 / (c.every * c.r))}-Fache von ${f(c.every * c.r)} ${c.u2}. Dann ist auch der Wert oben das ${f(y2 / (c.every * c.r))}-Fache von ${f(c.every)} ${c.u1}.`, `${f(y2 / (c.every * c.r))} · ${f(c.every)} ${c.u1} = ${f(x2)} ${c.u1}`),
      ],
    ), hintRetry: `Rechne ${f(x)} : ${f(c.every)}. So vielmal so groß ist ${f(x)} ${c.u1} gegenüber ${f(c.every)} ${c.u1}.` }],
    context: "doppelskala hoch: " + c.id,
  };
}

// zuord-rueckwaerts ----------------------------------------------------------

interface BackCtx {
  id: string;
  make: (rng: Rng) => { intro: string; xHead: string; yHead: string; xs: number[]; y: (x: number) => number; yFmt: (y: number) => string; dec: boolean; up: boolean };
  ask: { exact: (y: string) => string; most?: (y: string) => string; least?: (y: string) => string };
  unit: string;
  one: string;
}

const BACK_CTX: BackCtx[] = [
  {
    id: "zonen", unit: "Zonen", one: "Zone",
    make: (rng) => {
      const b = pick(rng, [1.8, 2, 2.2, 2.4]);
      const a = pick(rng, [0.6, 0.7, 0.8, 0.9]);
      return { intro: "Fahrpreise im Nahverkehr:", xHead: "Zonen", yHead: "Preis (€)", xs: [1, 2, 3, 4, 5, 6], y: (x) => rnd(b + a * (x - 1)), yFmt: money, dec: true, up: true };
    },
    ask: { exact: (y) => `Ein Ticket kostet ${y} €. Für wie viele Zonen gilt es?`, most: (y) => `Ben hat ${y} € dabei. Wie viele Zonen kann er höchstens fahren?` },
  },
  {
    id: "buecher", unit: "Bücher", one: "Buch",
    make: (rng) => {
      const d = pick(rng, [2, 3, 4, 5]);
      return { intro: "Gleich dicke Bücher werden nebeneinandergestellt:", xHead: "Anzahl Bücher", yHead: "Breite (cm)", xs: [1, 2, 3, 4, 5, 6], y: (x) => d * x, yFmt: f, dec: false, up: true };
    },
    ask: { exact: (y) => `Die Bücher nehmen ${y} cm Platz ein. Wie viele Bücher sind es?`, most: (y) => `Ein Regalfach ist ${y} cm breit. Wie viele Bücher passen höchstens hinein?` },
  },
  {
    id: "sparen", unit: "Wochen", one: "Woche",
    make: (rng) => {
      const s = pick(rng, [10, 15, 20, 25, 30]);
      const w = pick(rng, [4, 5, 6, 8]);
      return { intro: "So wächst das Ersparte auf dem Sparbuch:", xHead: "Wochen", yHead: "Erspartes (€)", xs: [0, 1, 2, 3, 4, 5, 6], y: (x) => s + w * x, yFmt: f, dec: false, up: true };
    },
    ask: { exact: (y) => `Nach wie vielen Wochen sind ${y} € gespart?`, least: (y) => `Nach wie vielen Wochen sind es zum ersten Mal mindestens ${y} €?` },
  },
  {
    id: "kerze", unit: "Stunden", one: "Stunde",
    make: (rng) => {
      const l = pick(rng, [20, 24, 25, 30, 36]);
      const r = pick(rng, [2, 3]);
      return { intro: "Eine Kerze brennt ab:", xHead: "Brenndauer (h)", yHead: "Länge (cm)", xs: [0, 1, 2, 3, 4, 5, 6], y: (x) => l - r * x, yFmt: f, dec: false, up: false };
    },
    ask: { exact: (y) => `Nach wie vielen Stunden ist die Kerze ${y} cm lang?` },
  },
  {
    id: "tretboot", unit: "Stunden", one: "Stunde",
    make: (rng) => {
      const p = pick(rng, [6, 7, 8, 9, 10, 12]);
      return { intro: "Preise für ein Tretboot (abgerechnet wird jede angefangene Stunde):", xHead: "Stunden", yHead: "Preis (€)", xs: [1, 2, 3, 4, 5], y: (x) => p * x, yFmt: f, dec: false, up: true };
    },
    ask: { exact: (y) => `Mia hat ${y} € bezahlt. Wie viele Stunden ist sie gefahren?`, most: (y) => `Mia hat ${y} € dabei. Wie viele Stunden kann sie höchstens fahren?` },
  },
  {
    id: "abo", unit: "Monate", one: "Monat",
    make: (rng) => {
      const p = pick(rng, [8, 9, 10, 12]);
      return { intro: "Ein Streaming-Abo kostet jeden Monat gleich viel:", xHead: "Monate", yHead: "Kosten (€)", xs: [1, 2, 3, 4, 5, 6], y: (x) => p * x, yFmt: f, dec: false, up: true };
    },
    ask: { exact: (y) => `Insgesamt wurden ${y} € bezahlt. Wie viele Monate läuft das Abo schon?`, most: (y) => `Ole hat ${y} € übrig. Für wie viele Monate reicht das Abo höchstens?` },
  },
  {
    id: "planschbecken", unit: "Minuten", one: "Minute",
    make: (rng) => {
      const k = pick(rng, [10, 12, 15, 20]);
      return { intro: "So füllt sich ein Planschbecken mit dem Gartenschlauch:", xHead: "Zeit (min)", yHead: "Wasser (ℓ)", xs: [0, 1, 2, 3, 4, 5, 6], y: (x) => k * x, yFmt: f, dec: false, up: true };
    },
    ask: { exact: (y) => `Im Becken sind ${y} Liter. Wie lange läuft der Schlauch schon?`, least: (y) => `Nach wie vielen Minuten sind zum ersten Mal mindestens ${y} Liter im Becken?` },
  },
];

interface StackCtx { id: string; unit: string; make: (rng: Rng) => { intro: string; xHead: string; yHead: string; xs: number[]; y: (x: number) => number; ask: string; answer: number; why: string; mistakes: Mistake[]; lines?: WorkedLine[] } }

const STACK_CTX: StackCtx[] = [
  {
    id: "münzen", unit: "Münzen",
    make: (rng) => {
      const d = 2;
      const cm = pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]);
      return { intro: "Ein Stapel aus 1-Euro-Münzen:", xHead: "Anzahl Münzen", yHead: "Höhe (mm)", xs: [1, 2, 3, 4, 5], y: (x) => d * x, ask: `Wie viele Münzen braucht man für einen ${cm} cm hohen Stapel?`, answer: (cm * 10) / d, why: `${cm} cm = ${cm * 10} mm; ${cm * 10} : ${d} = ${(cm * 10) / d} Münzen`, mistakes: [m(cm / d, `Achte auf die Einheit: ${cm} cm sind ${cm * 10} mm.`)] };
    },
  },
  {
    id: "treppe", unit: "Stufen",
    make: (rng) => {
      const h = pick(rng, [14, 15, 16, 18, 20, 22]);
      const n = pick(rng, [12, 14, 15, 16, 18, 20, 24].filter((k) => (h * k) % 10 === 0));
      const total = h * n;
      return { intro: "Höhe einer Treppe:", xHead: "Stufen", yHead: "Höhe (cm)", xs: [1, 2, 3, 4], y: (x) => h * x, ask: `Die Treppe führt ${f(total / 100)} m nach oben. Wie viele Stufen hat sie?`, answer: n, why: `${f(total / 100)} m = ${total} cm; ${total} : ${h} = ${n} Stufen`, mistakes: [m(rnd(total / 100 / h), `Rechne erst in cm um: ${f(total / 100)} m = ${total} cm.`)] };
    },
  },
  {
    id: "stühle", unit: "Stühle",
    make: (rng) => {
      const b = pick(rng, [70, 75, 80, 85, 90]);
      const a = pick(rng, [4, 5, 6]);
      const n = randInt(rng, 10, 16);
      const total = b + a * (n - 1);
      return { intro: "Stapelstühle im Musikraum:", xHead: "Anzahl Stühle", yHead: "Höhe (cm)", xs: [1, 2, 3, 4], y: (x) => b + a * (x - 1), ask: `Wie viele Stühle sind im Stapel, wenn er ${f(total)} cm hoch ist?`, answer: n, why: `Der erste Stuhl ist ${b} cm hoch, jeder weitere ${a} cm: (${total} − ${b}) : ${a} = ${n - 1} weitere, also ${n} Stühle.`, lines: [W("Erster Stuhl", `Der erste Stuhl ist ${b} cm hoch. Jeder weitere Stuhl macht den Stapel nur ${a} cm höher.`), W("Weitere Stühle", `Ohne den ersten Stuhl bleiben ${total - b} cm für die weiteren Stühle.`, `(${total} − ${b}) : ${a} = ${n - 1}`), W("Alle Stühle", "Der erste Stuhl kommt dazu.", `${n - 1} + 1 = ${n} Stühle`)], mistakes: [m(n - 1, "Du hast nur die weiteren Stühle gezählt. Der erste Stuhl gehört auch dazu."), m(rnd(total / a), `Der erste Stuhl ist ${b} cm hoch, erst jeder weitere macht den Stapel nur ${a} cm höher.`)] };
    },
  },
  {
    id: "papier", unit: "Blatt",
    make: (rng) => {
      // Druckerpapier: 10 Blatt ≈ 1 mm; Tonkarton: 10 Blatt ≈ 3 mm
      const karton = rng() < 0.4;
      const per = karton ? 3 : 1;
      const mm = karton ? 3 * pick(rng, [5, 10, 15, 20, 25, 30]) : 10 * pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]) + pick(rng, [0, 0, 5]);
      const shown = mm % 10 === 0 ? `${mm / 10} cm` : `${f(mm / 10)} cm`;
      const n = (mm / per) * 10;
      return { intro: karton ? "Ein Stapel Tonkarton:" : "Ein Stapel Druckerpapier:", xHead: "Anzahl Blatt", yHead: "Höhe (mm)", xs: [10, 20, 30, 40], y: (x) => (per * x) / 10, ask: `Wie viele Blatt sind in einem ${shown} hohen Stapel?`, answer: n, why: `${shown} = ${mm} mm; je ${per} mm sind 10 Blatt, also ${mm} : ${per} · 10 = ${f(n)} Blatt`, mistakes: [m(mm / per, `Das sind die ${per === 1 ? "Millimeter" : "10er-Päckchen"}. Wie viele Blatt sind das?`), m(rnd(mm / 10 / per * 10), `Rechne erst in mm um: ${shown} = ${mm} mm.`)] };
    },
  },
  {
    id: "becher", unit: "Becher",
    make: (rng) => {
      const b = pick(rng, [8, 10, 12, 14]);
      const a = pick(rng, [1, 2, 3]);
      const n = randInt(rng, 15, 30);
      const total = b + a * (n - 1);
      return { intro: "Ineinandergesteckte Pappbecher:", xHead: "Anzahl Becher", yHead: "Höhe (cm)", xs: [1, 2, 3, 4], y: (x) => b + a * (x - 1), ask: `Der Stapel ist ${total} cm hoch. Wie viele Becher sind es?`, answer: n, why: `(${total} − ${b}) : ${a} = ${n - 1} weitere Becher, dazu der erste: ${n} Becher.`, lines: [W("Erster Becher", `Der erste Becher ist ${b} cm hoch. Jeder weitere Becher macht den Stapel nur ${a} cm höher.`), W("Weitere Becher", `Ohne den ersten Becher bleiben ${total - b} cm für die weiteren Becher.`, `(${total} − ${b}) : ${a} = ${n - 1}`), W("Alle Becher", "Der erste Becher kommt dazu.", `${n - 1} + 1 = ${n} Becher`)], mistakes: [m(n - 1, "Den ersten Becher nicht vergessen!"), m(rnd(total / b), "Nur der erste Becher ist so hoch – jeder weitere macht den Stapel nur ein kleines Stück höher.")] };
    },
  },
  {
    id: "mauer", unit: "Reihen",
    make: (rng) => {
      // Ziegel 6,5 cm plus 1 cm Fuge: 7,5 cm je Reihe
      const n = pick(rng, [16, 20, 24, 28, 32, 40]);
      const total = 7.5 * n;
      return { intro: "Höhe einer Ziegelmauer (Ziegel und Fuge zusammen):", xHead: "Reihen", yHead: "Höhe (cm)", xs: [1, 2, 3, 4], y: (x) => 7.5 * x, ask: `Die Mauer soll ${f(total / 100)} m hoch werden. Wie viele Reihen sind nötig?`, answer: n, why: `${f(total / 100)} m = ${f(total)} cm; ${f(total)} : 7,5 = ${n} Reihen`, lines: [W("Einheit angleichen", `${f(total / 100)} m sind ${f(total)} cm, denn die Tabelle rechnet in cm.`, `${f(total / 100)} m = ${f(total)} cm`), W("Reihen zählen", "Jede Reihe ist 7,5 cm hoch. Es wird geteilt, wie oft 7,5 cm in die Gesamthöhe passt.", `${f(total)} : 7,5 = ${n} Reihen`)], mistakes: [m(rnd(total / 100 / 7.5), `Rechne erst in cm um: ${f(total / 100)} m = ${f(total)} cm.`)] };
    },
  },
  {
    id: "regal", unit: "Bücher",
    make: (rng) => {
      const d = pick(rng, [3, 4, 5, 6]);
      const w = pick(rng, [60, 80, 90, 120, 150].filter((v) => v % d === 0));
      return { intro: "Gleich dicke Bücher im Regal:", xHead: "Anzahl Bücher", yHead: "Breite (cm)", xs: [1, 2, 3, 4], y: (x) => d * x, ask: `Ein Regalbrett ist ${f(w / 100)} m lang. Wie viele Bücher passen höchstens nebeneinander?`, answer: w / d, why: `${f(w / 100)} m = ${w} cm; ${w} : ${d} = ${w / d} Bücher`, lines: [W("Einheit angleichen", `${f(w / 100)} m sind ${w} cm, denn die Tabelle rechnet in cm.`, `${f(w / 100)} m = ${w} cm`), W("Bücher zählen", `Jedes Buch ist ${d} cm breit. Es wird geteilt, wie oft ${d} cm in ${w} cm passen.`, `${w} : ${d} = ${w / d} Bücher`)], mistakes: [m(rnd(w / 100 / d), `Rechne erst in cm um: ${f(w / 100)} m = ${w} cm.`)] };
    },
  },
];

function rueckwaerts(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, STACK_CTX);
    const r = c.make(rng);
    return {
      intro: [text(r.intro), hTable(r.xHead, r.yHead, r.xs.map((x) => [f(x)]), r.xs.map((x) => [f(r.y(x))]))],
      steps: [step(r.ask, [text(g(r.answer, r.mistakes), ` ${c.unit}`)], "Vergleiche zwei benachbarte Spalten: Wie viel kommt unten jeweils dazu? Achte auf die Einheit der Frage.", r.why, r.lines)],
      context: "stapel: " + c.id,
    };
  }
  const c = pick(rng, BACK_CTX.filter((b) => level === 1 || b.ask.most || b.ask.least));
  const r = c.make(rng);
  const ys = r.xs.map(r.y);
  const table = hTable(r.xHead, r.yHead, r.xs.map((x) => [f(x)]), ys.map((y) => [r.yFmt(y)]));
  if (level === 1) {
    const i = randInt(rng, 1, r.xs.length - 1);
    return {
      intro: [text(r.intro), table],
      steps: [step(c.ask.exact(r.yFmt(ys[i])), [text(g(r.xs[i], [m(ys[i], "Gesucht ist der Ausgangswert in der oberen Zeile.")]), ` ${c.unit}`)], `In der unteren Zeile steht ${r.yFmt(ys[i])}. Welcher Ausgangswert steht direkt darüber?`, `${r.yFmt(ys[i])} steht unter ${r.xs[i]}.`, [
        W("Wert suchen", `In der unteren Zeile (${r.yHead}) steht der Wert ${r.yFmt(ys[i])}.`),
        W("Ausgangswert ablesen", `Direkt darüber, in der oberen Zeile (${r.xHead}), steht der gesuchte Ausgangswert.`, `${r.yFmt(ys[i])} gehört zu ${f(r.xs[i])}`),
      ])],
      context: "rückwärts: " + c.id,
    };
  }
  const i = randInt(rng, 1, r.xs.length - 2);
  const lo = Math.min(ys[i], ys[i + 1]);
  const hi = Math.max(ys[i], ys[i + 1]);
  const q = r.dec ? rnd(lo + Math.round(((hi - lo) / 2) * 10) / 10) : lo + randInt(rng, 1, hi - lo - 1);
  if (q <= lo || q >= hi) return rueckwaerts(level, rng);
  const qText = r.dec ? money(q) : f(q);
  const u = (n: number) => `${f(n)} ${n === 1 ? c.one : c.unit}`;
  if (c.ask.most) {
    return {
      intro: [text(r.intro), table],
      steps: [step(c.ask.most(qText), [text(g(r.xs[i], [m(r.xs[i + 1], `Für ${u(r.xs[i + 1])} reicht es nicht mehr: ${r.yFmt(ys[i + 1])} ist mehr als ${qText}.`)]), ` ${c.unit}`)], `${qText} liegt zwischen ${r.yFmt(ys[i])} und ${r.yFmt(ys[i + 1])}. Welcher der beiden Werte reicht noch?`, `${qText} liegt zwischen ${r.yFmt(ys[i])} und ${r.yFmt(ys[i + 1])}. Es reicht also höchstens für ${u(r.xs[i])}.`, [
        W("Einordnen", `${qText} steht nicht in der Tabelle. Es liegt zwischen ${r.yFmt(ys[i])} und ${r.yFmt(ys[i + 1])}.`, `${r.yFmt(ys[i])} < ${qText} < ${r.yFmt(ys[i + 1])}`),
        W("Höchstens", `Nur ${r.yFmt(ys[i])} reicht noch. Bei ${r.yFmt(ys[i + 1])} wäre es schon mehr als ${qText}. Das gehört zu ${u(r.xs[i])}.`),
      ])],
      context: "höchstens: " + c.id,
    };
  }
  return {
    intro: [text(r.intro), table],
    steps: [step(c.ask.least!(qText), [text(g(r.xs[i + 1], [m(r.xs[i], `Nach ${u(r.xs[i])} ist es noch nicht so weit (${r.yFmt(ys[i])}).`)]), ` ${c.unit}`)], `${qText} liegt zwischen ${r.yFmt(ys[i])} und ${r.yFmt(ys[i + 1])}. Welcher der beiden Werte reicht zum ersten Mal?`, `${qText} liegt zwischen ${r.yFmt(ys[i])} und ${r.yFmt(ys[i + 1])}. Zum ersten Mal erreicht ist es nach ${u(r.xs[i + 1])}.`, [
      W("Einordnen", `${qText} steht nicht in der Tabelle. Es liegt zwischen ${r.yFmt(ys[i])} und ${r.yFmt(ys[i + 1])}.`, `${r.yFmt(ys[i])} < ${qText} < ${r.yFmt(ys[i + 1])}`),
      W("Zum ersten Mal", `Nach ${u(r.xs[i])} sind es erst ${r.yFmt(ys[i])} – noch zu wenig. Erst der nächste Wert ${r.yFmt(ys[i + 1])} reicht. Das gehört zu ${u(r.xs[i + 1])}.`),
    ])],
    context: "mindestens: " + c.id,
  };
}

// zuord-darstellung-fehler ---------------------------------------------------

function darstellungFehler(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, PIECE_CTX);
    const p = pick(rng, c.prices);
    const xs = sortedSample(rng, [1, 2, 3, 4, 5, 6, 8, 10], 5);
    const ys = xs.map((x) => rnd(p * x));
    const w = randInt(rng, 0, 4);
    const wrong = pick(rng, [rnd(ys[w] + p), rnd(ys[w] - p), rnd(p + xs[w]), rnd(ys[w] + 1), rnd(ys[w] + 0.1)].filter((v) => v > 0 && Math.abs(v - ys[w]) > 1e-9 && !ys.includes(v)));
    const shown = ys.map((y, i) => (i === w ? wrong : y));
    const options = xs.map((x) => `${x} ${x === 1 ? c.one : c.many}`);
    const pickMistakes = options.flatMap((_, k) => k === w ? [] : [om(
      k,
      "Rechne diese Spalte nach: Anzahl mal Preis für ein Stück.",
      `${xs[k]} · ${money(p)} € = ${eur2(ys[k])} – dieser Wert in der Tabelle ist richtig.`,
      `Bei ${xs[k]} ${xs[k] === 1 ? c.one : c.many} stimmt die Tabelle: ${xs[k]} · ${money(p)} € = ${eur2(ys[k])}.`,
      0,
      { tag: "Wert stimmt", rule: "Ein Tabellenwert ist richtig, wenn Anzahl mal Einzelpreis genau ihn ergibt.", next: "Rechne die Spalten der Reihe nach nach und suche die Abweichung." },
    )]);
    return {
      intro: [text(`${c.thing} kostet ${eur2(p)}. ${pick(rng, NAMES)} hat eine Preistabelle angelegt.`), hTable(c.head, "Preis (€)", xs.map((x) => [f(x)]), shown.map((y) => [money(y)]))],
      steps: [
        { ...step("Welcher Wert in der Tabelle ist falsch?", [fixedChoiceM(options, w, pickMistakes)], `Nimm den Einzelpreis ${eur2(p)} und rechne eine Spalte nach der anderen: Anzahl · Preis.`, `${xs[w]} · ${money(p)} € = ${eur2(ys[w])}, nicht ${eur2(wrong)}.`, [
          W("Spalten nachrechnen", `Jeder Preis muss Anzahl mal Einzelpreis (${eur2(p)}) sein.`, ...xs.map((x, i) => `${x} · ${money(p)} € = ${eur2(ys[i])}${i === w ? ` – in der Tabelle steht ${eur2(wrong)}` : " – stimmt"}`)),
          W("Falscher Wert", `In der Spalte mit ${options[w]} weicht der Tabellenwert vom Ergebnis der Rechnung ab.`, `${eur2(wrong)} ≠ ${eur2(ys[w])}`),
        ]), hintRetry: `Die Spalte ${xs[(w + 1) % 5]} stimmt: ${xs[(w + 1) % 5]} · ${money(p)} € = ${eur2(ys[(w + 1) % 5])}. Rechne die anderen Spalten genauso nach.` },
        step(`Wie viel ${xs[w] === 1 ? "kostet" : "kosten"} ${cnt(xs[w], c.one, c.many)} richtig?`, [text(mg(ys[w], [m(wrong, "Das ist der falsche Wert aus der Tabelle.")]), " €")], `Nimm die Anzahl ${xs[w]} aus dieser Spalte. Multipliziere sie mit ${eur2(p)}.`, `${xs[w]} · ${money(p)} € = ${eur2(ys[w])}`, [
          W("Ansatz", `Der Preis für ${options[w]} ist die Anzahl mal der Preis für ein Stück.`),
          W("Rechnung", "Anzahl mal Einzelpreis.", `${xs[w]} · ${money(p)} € = ${eur2(ys[w])}`),
        ]),
      ],
      context: "fehler: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, CHART_CTX);
    const stepY = pick(rng, c.s1);
    const values = chartValues(rng, c, stepY, false);
    const w = randInt(rng, 0, c.labels.length - 1);
    const shift = pick(rng, values[w] > 2 * stepY ? [-2, -1, 1, 2] : [1, 2]) * stepY;
    const barValues = values.map((v, i) => (i === w ? v + shift : v));
    const max = Math.ceil((Math.max(...barValues) + 1) / stepY) * stepY;
    const pickMistakes = c.labels.flatMap((l, k) => k === w ? [] : [om(
      k,
      `Lies die Säule ${l} noch einmal ab und vergleiche mit der Tabelle.`,
      `Bei ${l} stehen in der Tabelle ${values[k]} ${c.unit} und die Säule reicht bis ${values[k]} ${c.unit}. Beides passt zusammen.`,
      `Bei ${l} zeigen Tabelle und Säule denselben Wert (${values[k]} ${c.unit}).`,
      1,
      { tag: "Säule stimmt", rule: "Eine Säule passt zur Tabelle, wenn ihr Ende genau bei dem Tabellenwert liegt.", next: "Vergleiche eine Säule nach der anderen mit dem Wert in der Tabelle." },
    )]);
    return {
      intro: [hTable(c.head, c.unit, c.labels.map((l) => [l]), values.map((v) => [f(v)])), { t: "bars", orientation: "vertical", title: c.title, labels: c.labels, values: barValues, axisStep: stepY, max, unit: c.unit }],
      steps: [step(
        "Eine Säule passt nicht zur Tabelle. Welche?",
        [fixedChoiceM(c.labels, w, pickMistakes)],
        `Eine Linie steht für ${stepY} ${c.unit}. Prüfe Säule für Säule, ob ihr Ende genau beim Tabellenwert liegt.`,
        `Bei ${c.labels[w]} steht ${values[w]} in der Tabelle, die Säule zeigt aber ${values[w] + shift}.`,
        [
          W("Achse lesen", `Eine Linie der Hochachse steht für ${stepY} ${c.unit}. So liest man das Ende jeder Säule ab.`),
          W("Säulen vergleichen", "Bei allen anderen Kategorien liegt das Säulenende genau beim Tabellenwert."),
          W("Abweichung", `Bei ${c.labels[w]} steht ${values[w]} ${c.unit} in der Tabelle, die Säule zeigt aber ${values[w] + shift} ${c.unit}.`, `${values[w]} ≠ ${values[w] + shift}`),
        ],
      )],
      context: "fehler: " + c.id,
    };
  }
  // Stufe 3: Gesamtzahl oder vertauschte Richtung
  const cls = `7${pick(rng, ["a", "b", "c", "d", "e"])}`;
  const counts = [randInt(rng, 2, 6), randInt(rng, 8, 13), randInt(rng, 5, 10), randInt(rng, 1, 4), randInt(rng, 0, 2)];
  const sum = counts.reduce((a, b) => a + b, 0);
  const table = hTable("Anzahl Geschwister", "Anzahl Kinder", [0, 1, 2, 3, 4].map((x) => [String(x)]), counts.map((n) => [String(n)]));
  if (rng() < 0.5) {
    const diff = pick(rng, [-2, -1, 0, 1, 2]);
    const size = sum - diff;
    const opts = [`Ja, es sind genau ${size} Kinder.`, "Nein, in der Tabelle sind zu viele Kinder.", "Nein, in der Tabelle fehlen Kinder."];
    const ans = diff === 0 ? 0 : diff > 0 ? 1 : 2;
    const rel = diff === 0 ? "=" : diff > 0 ? ">" : "<";
    const relText = `${sum} ${rel} ${size}`;
    const wrongWhy = (k: number) => diff === 0
      ? `${sum} und ${size} sind gleich groß: Es sind weder zu viele noch zu wenige Kinder erfasst.`
      : k === 0 ? `Die Tabelle erfasst ${sum} Kinder, die Klasse hat ${size}. Diese beiden Zahlen sind nicht gleich.`
        : `Vergleiche die Zahlen: ${relText}. Danach richtet sich, ob Kinder fehlen oder zu viele erfasst sind.`;
    const pickMistakes = opts.flatMap((_, k) => k === ans ? [] : [om(
      k,
      "Vergleiche deine Summe mit der Klassengröße noch einmal genau.",
      wrongWhy(k),
      `Summe und Klassengröße: ${relText}.`,
      0,
      { tag: k === 0 ? "Summe ≠ Klassengröße" : "Vergleich verdreht", rule: "Sind in der Tabelle weniger Kinder als in der Klasse, fehlen welche; sind es mehr, sind es zu viele.", next: "Setze die Summe und die Klassengröße nebeneinander und vergleiche, welche größer ist." },
    )]);
    return {
      intro: [text(`Alle ${size} Kinder der ${cls} wurden gefragt, wie viele Geschwister sie haben.`), table],
      steps: [
        { ...step("Wie viele Kinder sind in der Tabelle erfasst?", [text(g(sum, [m(0 * counts[0] + 1 * counts[1] + 2 * counts[2] + 3 * counts[3] + 4 * counts[4], "Das ist die Anzahl aller Geschwister. Gefragt ist die Anzahl der Kinder – addiere nur die untere Zeile."), m(10, "Addiere die Werte der unteren Zeile.")]), " Kinder")], `Addiere nur die untere Zeile: ${counts.join(" + ")}. Die obere Zeile zählt die Geschwister, nicht die Kinder.`, `${counts.join(" + ")} = ${sum}`, [
          W("Untere Zeile addieren", "Die untere Zeile sagt, wie viele Kinder in jeder Spalte erfasst sind. Alle Spalten zusammen ergeben die erfassten Kinder.", `${counts.join(" + ")} = ${sum}`),
          W("Ergebnis", `In der Tabelle sind ${sum} Kinder erfasst.`),
        ]), hintRetry: `Addiere zuerst ${counts[0]} + ${counts[1]} = ${counts[0] + counts[1]}. Zähle dann die restlichen Werte dazu.` },
        step(`Passt die Tabelle zur Klasse mit ${size} Kindern?`, [fixedChoiceM(opts, ans, pickMistakes)], `Vergleiche deine Summe mit den ${size} Kindern der Klasse. Ist sie kleiner, fehlen Kinder.`, diff === 0 ? `${sum} = ${size}, die Tabelle kann stimmen.` : `Die Tabelle erfasst ${sum} Kinder, die Klasse hat aber ${size}.`, [
          W("Zahlen vergleichen", `Die Tabelle erfasst ${sum} Kinder, die Klasse hat ${size} Kinder.`, relText),
          W("Urteil", diff === 0 ? "Beide Zahlen sind gleich – die Tabelle kann stimmen." : diff > 0 ? "In der Tabelle sind mehr Kinder erfasst, als es in der Klasse gibt: Es sind zu viele Kinder erfasst." : "In der Tabelle sind weniger Kinder erfasst, als es in der Klasse gibt: Es fehlen Kinder."),
        ]),
      ],
      context: "fehler: summe",
    };
  }
  const i = pick(rng, [1, 2, 3].filter((k) => counts[k] !== k && counts[k] > 0 && !(counts[k] <= 4 && counts[counts[k]] === k) && counts[k - 1] !== counts[k] && counts[k + 1] !== counts[k]));
  if (i === undefined) return darstellungFehler(level, rng);
  const kind = pick(rng, [0, 1, 2]); // 0 stimmt · 1 vertauscht · 2 andere Spalte
  const j = pick(rng, [i - 1, i + 1]);
  const who = pick(rng, NAMES);
  const kids = (n: number) => (n === 1 ? "1 Kind hat" : `${n} Kinder haben`);
  const sib = (n: number) => (n === 1 ? "ein Geschwisterkind" : `${n} Geschwister`);
  const claim = kind === 0 ? `${kids(counts[i])} ${sib(i)}.` : kind === 1 ? `${kids(i)} ${sib(counts[i])}.` : `${kids(counts[j])} ${sib(i)}.`;
  const opts = ["Das stimmt.", "Das stimmt nicht: Ausgangswert und zugeordneter Wert sind vertauscht.", "Das stimmt nicht: Der Wert gehört zu einer anderen Spalte."];
  const why = [`In der Spalte ${i} steht ${counts[i]}: ${kids(counts[i])} ${sib(i)}.`, "Die Aussage vertauscht die beiden Werte.", `Die ${counts[j]} steht in der Spalte ${j}, nicht in der Spalte ${i}.`];
  const wrongWhy = (k: number): string => {
    if (k === 0) return kind === 1 ? `In der Spalte ${i} steht ${counts[i]}. Die Aussage macht daraus „${kids(i)} ${sib(counts[i])}“ – das ist etwas anderes.` : `Die ${counts[j]} steht in der Spalte ${j}, nicht in der Spalte ${i}, zu der die Aussage sie stellt.`;
    if (k === 1) return kind === 0 ? `In der Spalte ${i} steht ${counts[i]}: ${kids(counts[i])} ${sib(i)}. Genau das sagt die Aussage, sie ist richtig herum formuliert.` : `Die Zahl ${counts[j]} steht in einer anderen Spalte (${j}). Die Werte sind nicht einfach vertauscht, es ist die falsche Spalte gewählt.`;
    return kind === 0 ? `Die ${counts[i]} steht wirklich in der Spalte ${i}, die Aussage trifft zu.` : `Die Zahlen ${i} und ${counts[i]} gehören zur selben Spalte ${i}, nur ihre Rollen sind in der Aussage vertauscht.`;
  };
  const pickMistakes = opts.flatMap((_, k) => k === kind ? [] : [om(
    k,
    "Suche die passende Spalte in der Tabelle und lies beide Zahlen ab: oben der Ausgangswert, unten der zugeordnete Wert.",
    wrongWhy(k),
    k === 0 ? `Die Aussage passt nicht zur Tabelle: In Spalte ${i} steht ${counts[i]}.` : k === 1 ? `Die Aussage ist nicht bloß vertauscht.` : `Die Zahlen gehören zu derselben Spalte.`,
    kind === 0 ? 1 : 2,
    { tag: k === 0 ? "Aussage ungeprüft" : k === 1 ? "Richtung geraten" : "Spalte geraten", rule: "Oben steht der Ausgangswert (Geschwister), unten der zugeordnete Wert (Kinder).", next: "Suche die Spalte, lies oben und unten ab und vergleiche mit der Aussage." },
  )]);
  const correctClaim = `${kids(counts[i])} ${sib(i)}.`;
  const fixOptions = [correctClaim, `${kids(i)} ${sib(counts[i])}.`, `${kids(counts[j])} ${sib(i)}.`].filter((o, k, arr) => arr.indexOf(o) === k);
  const fixAnswer = fixOptions.indexOf(correctClaim);
  const fixMistakes = fixOptions.flatMap((o, k) => k === fixAnswer ? [] : [om(
    k,
    "Vergleiche die Aussage mit der Tabelle: Welche Zahl steht oben, welche unten – und in welcher Spalte?",
    `„${o}“ passt nicht zur Tabelle. In der Spalte ${i} steht oben ${i}, unten ${counts[i]}: ${correctClaim}`,
    `In der Spalte ${i}: oben ${i}, unten ${counts[i]}.`,
    1,
    { tag: "Aussage falsch gestellt", rule: "Oben steht der Ausgangswert (Anzahl der Geschwister), unten der zugeordnete Wert (Anzahl der Kinder).", next: "Lies die Spalte von oben nach unten und stelle die Aussage mit den richtigen Rollen." },
  )]);
  const fixStep: Step = step(
    "Wie muss die Aussage richtig lauten?",
    [fixedChoiceM(fixOptions, fixAnswer, fixMistakes)],
    "Vergleiche die Aussage mit jeder Spalte: Steht oben die Zahl der Geschwister und unten die Zahl der Kinder?",
    correctClaim,
    [
      W("Spalte lesen", `In der Spalte ${i} steht oben ${i} (Anzahl Geschwister) und unten ${counts[i]} (Anzahl Kinder).`),
      W("Aussage richtig stellen", "Ausgangswert zuerst, zugeordneter Wert danach.", correctClaim),
    ],
  );
  fixStep.showIf = { step: 0, equals: opts.flatMap((_, k) => (k === kind ? [] : [k])) };
  return {
    intro: [text(`In der ${cls} wurde gefragt, wie viele Geschwister die Kinder haben.`), table],
    steps: [step(
      `${who} liest ab: „${claim}“ Was meinst du?`,
      [fixedChoiceM(opts, kind, pickMistakes)],
      "Lies oben die Anzahl der Geschwister und unten die Anzahl der Kinder. Welche Spalte passt zur Aussage?",
      kind === 0 ? why[0] : `${why[0]} ${why[kind]}`,
      [
        W("Tabelle lesen", "Die obere Zeile zeigt den Ausgangswert (Anzahl der Geschwister), die untere den zugeordneten Wert (Anzahl der Kinder)."),
        W(`Spalte ${i}`, `Bei ${i === 1 ? "einem Geschwisterkind" : `${i} Geschwistern`} steht in der Tabelle ${counts[i]}: ${kids(counts[i])} ${sib(i)}.`),
        W("Aussage prüfen", kind === 0 ? "Die Aussage sagt genau das. Sie stimmt." : kind === 1 ? `Die Aussage nennt ${i} und ${counts[i]}, aber in vertauschter Rolle. Sie stimmt nicht.` : `Die Zahl ${counts[j]} steht in der Spalte ${j}, nicht in der Spalte ${i}. Sie stimmt nicht.`),
      ],
    ), fixStep],
    context: "fehler: richtung",
  };
}

// ===========================================================================
// 1.3 Proportionale Zuordnungen · 1.4 Dreisatz (direkt proportional)
// ===========================================================================

/** Sachkontext einer proportionalen Zuordnung: y = k · x */
interface PC {
  id: string;
  xHead: string;
  yHead: string;
  /** „3 kg“, „3 Hefte“ */
  xU: (x: number) => string;
  /** „7,50 €“, „45 Seiten“ */
  yU: (y: number) => string;
  ks: number[];
  xs: number[];
  money: boolean;
  /** x darf eine Kommazahl sein (kg, m, ℓ) */
  decX: boolean;
  sent: (x: string, y: string, n: string) => string;
  askY: (x: string, n: string) => string;
  askX: (y: string, n: string) => string;
  kUnit: string;
  /** Einheit hinter der Lücke für y bzw. x */
  yUnit: string;
  xUnit: string;
  /** Einheit/Ding im Singular: „1 Heft“, „1 kg“ */
  one: string;
}

const stk = (one: string, many: string) => (x: number) => (x === 1 ? `1 ${one}` : `${f(x)} ${many}`);

const PROP: PC[] = [
  {
    id: "äpfel", xHead: "Masse (kg)", yHead: "Preis (€)", xU: (x) => `${f(x)} kg`, yU: eur2, ks: [1.8, 2.2, 2.4, 2.5, 2.8, 3.2], xs: [2, 3, 4, 5, 6], money: true, decX: true,
    sent: (x, y) => `${x} Äpfel kosten ${y}.`, askY: (x) => `Wie viel kosten ${x} Äpfel?`, askX: (y) => `Wie viel Kilogramm Äpfel bekommt man für ${y}?`, kUnit: "€ pro kg", yUnit: "€", one: "kg", xUnit: "kg",
  },
  {
    id: "hefte", xHead: "Anzahl Hefte", yHead: "Preis (€)", xU: stk("Heft", "Hefte"), yU: eur2, ks: [0.8, 0.9, 1.2, 1.3, 1.5], xs: [2, 3, 4, 5, 6, 8, 10], money: true, decX: false,
    sent: (x, y) => `${x} kosten ${y}.`, askY: (x) => `Wie viel kosten ${x}?`, askX: (y) => `Wie viele Hefte bekommt man für ${y}?`, kUnit: "€ pro Heft", yUnit: "€", one: "Heft", xUnit: "Hefte",
  },
  {
    id: "benzin", xHead: "Benzin (ℓ)", yHead: "Preis (€)", xU: (x) => `${f(x)} Liter`, yU: eur2, ks: [1.7, 1.8, 1.9], xs: [10, 20, 25, 30, 40, 50], money: true, decX: false,
    sent: (x, y) => `${x} Benzin kosten ${y}.`, askY: (x) => `Wie viel kosten ${x} Benzin?`, askX: (y) => `Wie viele Liter Benzin bekommt man für ${y}?`, kUnit: "€ pro Liter", yUnit: "€", one: "Liter", xUnit: "ℓ",
  },
  {
    id: "wasserhahn", xHead: "Zeit (h)", yHead: "Wasser (ℓ)", xU: stk("Stunde", "Stunden"), yU: (y) => `${f(y)} Liter`, ks: [0.6, 0.8, 0.9, 1.2, 1.5], xs: [2, 3, 4, 5, 6, 8, 10, 12], money: false, decX: false,
    sent: (x, y) => `Ein tropfender Wasserhahn verliert in ${x} ${y} Wasser.`, askY: (x) => `Wie viel Wasser verliert er in ${x}?`, askX: (y) => `Nach wie vielen Stunden hat er ${y} verloren?`, kUnit: "Liter pro Stunde", yUnit: "ℓ", one: "Stunde", xUnit: "h",
  },
  {
    id: "radtour", xHead: "Zeit (h)", yHead: "Strecke (km)", xU: stk("Stunde", "Stunden"), yU: (y) => `${f(y)} km`, ks: [12, 14, 15, 16, 18], xs: [2, 3, 4, 5], money: false, decX: true,
    sent: (x, y, n) => `${n} fährt gleichmäßig schnell und schafft in ${x} ${y}.`, askY: (x, n) => `Wie weit kommt ${n} in ${x}?`, askX: (y, n) => `Wie lange braucht ${n} für ${y}?`, kUnit: "km pro Stunde", yUnit: "km", one: "Stunde", xUnit: "h",
  },
  {
    id: "stoff", xHead: "Länge (m)", yHead: "Preis (€)", xU: (x) => `${f(x)} m`, yU: eur2, ks: [4.5, 6, 7.5, 8, 12], xs: [2, 3, 4, 5, 6], money: true, decX: true,
    sent: (x, y) => `${x} Stoff kosten ${y}.`, askY: (x) => `Wie viel kosten ${x} Stoff?`, askX: (y) => `Wie viel Meter Stoff bekommt man für ${y}?`, kUnit: "€ pro Meter", yUnit: "€", one: "m", xUnit: "m",
  },
  {
    id: "drucker", xHead: "Zeit (min)", yHead: "Seiten", xU: stk("Minute", "Minuten"), yU: (y) => `${f(y)} Seiten`, ks: [12, 15, 18, 20, 24], xs: [2, 3, 4, 5, 6, 8], money: false, decX: false,
    sent: (x, y) => `Ein Drucker schafft in ${x} ${y}.`, askY: (x) => `Wie viele Seiten schafft er in ${x}?`, askX: (y) => `Wie lange braucht er für ${y}?`, kUnit: "Seiten pro Minute", yUnit: "Seiten", one: "Minute", xUnit: "min",
  },
  {
    id: "münzen", xHead: "Anzahl Münzen", yHead: "Masse (g)", xU: stk("1-Euro-Münze", "1-Euro-Münzen"), yU: (y) => `${f(y)} g`, ks: [7.5], xs: [4, 6, 8, 10, 12, 20], money: false, decX: false,
    sent: (x, y) => `${x} wiegen zusammen ${y}.`, askY: (x) => `Wie viel wiegen ${x}?`, askX: (y) => `Wie viele 1-Euro-Münzen wiegen zusammen ${y}?`, kUnit: "g pro Münze", yUnit: "g", one: "Münze", xUnit: "Münzen",
  },
  {
    id: "kino", xHead: "Anzahl Karten", yHead: "Preis (€)", xU: stk("Kinokarte", "Kinokarten"), yU: eur2, ks: [7.5, 8, 8.5, 9], xs: [2, 3, 4, 5, 6], money: true, decX: false,
    sent: (x, y) => `${x} kosten ${y}.`, askY: (x) => `Wie viel kosten ${x}?`, askX: (y) => `Wie viele Kinokarten bekommt man für ${y}?`, kUnit: "€ pro Karte", yUnit: "€", one: "Karte", xUnit: "Karten",
  },
  {
    id: "saft", xHead: "Saft (ℓ)", yHead: "Preis (€)", xU: (x) => `${f(x)} Liter`, yU: eur2, ks: [1.2, 1.4, 1.6, 2.4], xs: [2, 3, 4, 5, 6], money: true, decX: true,
    sent: (x, y) => `${x} Apfelsaft kosten im Hofladen ${y}.`, askY: (x) => `Wie viel kosten ${x} Apfelsaft?`, askX: (y) => `Wie viele Liter Apfelsaft bekommt man für ${y}?`, kUnit: "€ pro Liter", yUnit: "€", one: "Liter", xUnit: "ℓ",
  },
  {
    id: "pfannkuchen", xHead: "Personen", yHead: "Mehl (g)", xU: stk("Person", "Personen"), yU: (y) => `${f(y)} g`, ks: [50, 60, 75, 80], xs: [2, 3, 4, 5, 6, 8], money: false, decX: false,
    sent: (x, y) => `Für Pfannkuchen für ${x} braucht man ${y} Mehl.`, askY: (x) => `Wie viel Mehl braucht man für ${x}?`, askX: (y) => `Für wie viele Personen reichen ${y} Mehl?`, kUnit: "g pro Person", yUnit: "g", one: "Person", xUnit: "Personen",
  },
  {
    id: "babysitten", xHead: "Zeit (h)", yHead: "Lohn (€)", xU: stk("Stunde", "Stunden"), yU: eur2, ks: [9, 10, 12, 12.5], xs: [2, 3, 4, 5, 6], money: true, decX: true,
    sent: (x, y, n) => `${n} bekommt fürs Babysitten in ${x} ${y}.`, askY: (x, n) => `Wie viel bekommt ${n} für ${x}?`, askX: (y, n) => `Wie lange muss ${n} für ${y} babysitten?`, kUnit: "€ pro Stunde", yUnit: "€", one: "Stunde", xUnit: "h",
  },
];

/** Einheit aus einer Kopfzeile: „Käse (g)“ → „g“ */
const unitOf = (head: string) => /\((.+)\)/.exec(head)?.[1] ?? "";

const yCell = (c: PC, y: number) => (c.money ? money(y) : f(y));
const yText = (c: PC, y: number) => c.yU(y);

// prop-tabelle-vervielfachen -------------------------------------------------

const INT_PROP = [
  { id: "hände", xHead: "Hände", yHead: "Finger", k: 5 },
  { id: "fahrräder", xHead: "Fahrräder", yHead: "Räder", k: 2 },
  { id: "dreiräder", xHead: "Dreiräder", yHead: "Räder", k: 3 },
  { id: "spinnen", xHead: "Spinnen", yHead: "Beine", k: 8 },
  { id: "wochen", xHead: "Wochen", yHead: "Tage", k: 7 },
  { id: "kisten", xHead: "Kisten Wasser", yHead: "Flaschen", k: 12 },
  { id: "eierkartons", xHead: "Eierkartons", yHead: "Eier", k: 6 },
  { id: "stunden", xHead: "Stunden", yHead: "Minuten", k: 60 },
  { id: "tische", xHead: "Tische", yHead: "Stühle", k: 4 },
  { id: "stifte", xHead: "Packungen", yHead: "Buntstifte", k: 24 },
  { id: "bahnen", xHead: "Bahnen", yHead: "Meter", k: 25 },
];

const HALF_CTX = [
  { id: "käse", xHead: "Käse (g)", yHead: "Preis (€)", base: 100, ys: [1.2, 1.4, 1.6, 1.8, 2.2, 2.4], money: true },
  { id: "wurst", xHead: "Aufschnitt (g)", yHead: "Preis (€)", base: 100, ys: [1.4, 1.6, 1.8, 2.6], money: true },
  { id: "äpfel", xHead: "Äpfel (kg)", yHead: "Preis (€)", base: 2, ys: [3.6, 4.4, 4.8, 5.2], money: true },
  { id: "stoff", xHead: "Stoff (m)", yHead: "Preis (€)", base: 2, ys: [9, 12, 15, 16], money: true },
  { id: "radtour", xHead: "Zeit (h)", yHead: "Strecke (km)", base: 2, ys: [24, 28, 30, 32, 36], money: false },
  { id: "nüsse", xHead: "Nüsse (g)", yHead: "Preis (€)", base: 200, ys: [2.4, 2.8, 3.2, 3.6], money: true },
];

function tabelleVervielfachen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, INT_PROP);
    const xs = [1, ...sortedSample(rng, [2, 3, 4, 5, 6, 7, 8, 10], 4)];
    // Weiterführung: eine Menge außerhalb der Tabelle – hier zeigt sich, ob vervielfacht oder addiert wird
    const far = pick(rng, [9, 11, 12, 15, 20].filter((v) => !xs.includes(v)));
    return {
      steps: [
        { ...step(
          "Die Zuordnung ist proportional. Vervollständige die Tabelle.",
          [hTable(c.xHead, c.yHead, xs.map((v) => [f(v)]), xs.map((v, i) => (i === 0 ? [f(c.k)] : [g(c.k * v, [m(c.k + v, "Nicht addieren: Zum Doppelten gehört das Doppelte, zum Dreifachen das Dreifache.")])])))],
          `Unter der 1 steht ${c.k}. Oben steht ${f(xs[1])}, das ${f(xs[1])}-Fache von 1: Welche Zahl ist das ${f(xs[1])}-Fache von ${c.k}?`,
          xs.slice(1).map((v) => `${v} · ${c.k} = ${c.k * v}`).join("; "),
        ), hintRetry: `Für ${f(xs[1])} rechnest du ${f(xs[1])} · ${c.k}. Bei ${xs.slice(2).map(f).join(", ").replace(/, ([^,]*)$/, " und $1")} nimmst du die ${c.k} so oft, wie die Zahl oben sagt.` },
        step(
          `Diese Menge steht nicht in der Tabelle. Ergänze.`,
          [{ t: "text", parts: [`${f(far)} ${c.xHead} → `, g(c.k * far, [
            m(c.k + far, `Nicht addieren: Zu ${f(far)} gehört das ${far}-Fache von ${c.k}.`),
            m(c.k * (far - 1), `Fast: Das ist das ${far - 1}-Fache. Zu ${f(far)} gehört das ${far}-Fache von ${c.k}.`),
          ]), ` ${c.yHead}`] }],
          `Zu 1 gehört ${c.k}. Mit welcher Zahl vervielfachst du ${c.k}, wenn du ${f(far)} statt 1 nimmst?`,
          `${far} · ${c.k} = ${c.k * far}`,
          [
            W("Vom Wert für 1", `Zu 1 gehört ${c.k}. Zu ${f(far)} gehört das ${far}-Fache.`, `${far} · ${c.k} = ${c.k * far}`),
            W("Probe", `Rückwärts geteilt muss wieder ${f(far)} herauskommen.`, `${c.k * far} : ${c.k} = ${far}`),
          ],
        ),
      ],
      context: "vervielfachen: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, HALF_CTX);
    const y0 = pick(rng, c.ys);
    const facs = shuffle(rng, [0.5, 1.5, 2, 3, 2.5, 5, 7.5, 10]).slice(0, 4).sort((a, b) => a - b);
    const all = [1, ...facs].sort((a, b) => a - b);
    const cell = (v: number) => (c.money ? money(v) : f(v));
    const ux = unitOf(c.xHead);
    const uy = unitOf(c.yHead);
    const half = c.base / 2;
    // Weg für die ganze Tabelle: erst der Wert für die halbe Ausgangsmenge, alle Mengen oben sind Vielfache davon
    const hint = `Zu ${f(c.base)} ${ux} gehören ${cell(y0)} ${uy}. Bestimme zuerst, was zu ${f(half)} ${ux} gehört, denn alle Mengen oben sind Vielfache davon.`;
    const q2 = facs.find((q) => q !== 0.5) ?? facs[0];
    const retry = `${f(half)} ${ux} ist die Hälfte von ${f(c.base)} ${ux}, also gehört dazu die Hälfte von ${cell(y0)} ${uy}. ${f(q2 * c.base)} ${ux} sind ${f(q2 * 2)}-mal so viel wie ${f(half)} ${ux}.`;
    return {
      steps: [{ ...step(
        "Die Zuordnung ist proportional. Vervollständige die Tabelle.",
        [hTable(c.xHead, c.yHead, all.map((q) => [f(q * c.base)]), all.map((q) => (q === 1 ? [cell(y0)] : [g(rnd(q * y0), q < 1
          ? [m(rnd(y0 / q), "Andersherum: Zur halben Menge gehört der halbe Wert."), m(y0, `Die Menge ist nur halb so groß wie ${f(c.base)} – dann ist auch der Wert nur halb so groß.`)]
          : [m(rnd(y0 / q), "Andersherum: Zur größeren Menge gehört auch der größere Wert."), m(rnd(q * y0 * 2), `Prüfe: Wievielmal so groß wie ${f(c.base)} ist die Menge?`), m(rnd(y0 * Math.floor(q)), `${f(q * c.base)} ist das ${f(q)}-Fache von ${f(c.base)} – denk an die Hälfte.`)], { dec: c.money })])))],
        hint,
        facs.map((q) => `${f(q * c.base)}: ${f(q)} · ${cell(y0)} = ${cell(q * y0)}`).join("; "),
      ), hintRetry: retry }],
      context: "vervielfachen: " + c.id,
    };
  }
  const c = pick(rng, PROP.filter((p) => p.decX));
  const k = pick(rng, c.ks);
  const known = pick(rng, [2, 4]);
  let xs = sortedSample(rng, [0.5, 1.5, 2.5, 3, 5, 6, 7.5, 8], 4).filter((x) => x !== known);
  xs = [...xs.slice(0, 4), known].sort((a, b) => a - b);
  const unknownX = new Set(shuffle(rng, xs.filter((x) => x !== known)).slice(0, 2));
  return {
    steps: [{ ...step(
      "Die Zuordnung ist proportional. Vervollständige die Tabelle.",
      [hTable(
        c.xHead, c.yHead,
        xs.map((x) => (unknownX.has(x) ? [g(x, [m(rnd(x * k), "Das ist der Wert unten. Gesucht ist der Ausgangswert oben."), m(known, "Das ist der bekannte Ausgangswert. Teile den unteren Wert durch den Faktor.")], { dec: true })] : [f(x)])),
        xs.map((x) => (x === known || unknownX.has(x) ? [yCell(c, x * k)] : [g(rnd(x * k), [m(rnd(x + k * known - known), "Nicht addieren – überlege, mit welcher Zahl du multiplizieren musst."), m(rnd(known * k), "Das ist der Wert zur bekannten Menge. Rechne mit dem Faktor weiter.")], { dec: true })])),
      )],
      `Halbiere oder vervielfache das bekannte Paar ${f(known)} und ${yCell(c, known * k)}. Wie kommst du auf den gesuchten Wert?`,
      xs.map((x) => `${f(x)} → ${yCell(c, x * k)}`).join("; "),
      [
        W("Bekanntes Paar", `Aus der Tabelle bekannt: ${f(known)} gehört zu ${yCell(c, known * k)}. Von hier aus wird vervielfacht oder geteilt.`),
        ...xs.filter((x) => x !== known).map((x) => {
          const q = rnd(x / known);
          // krummer Faktor (z. B. 1,875): niemand rechnet damit – dann lieber über den Wert für 1
          const bequem = Math.abs(q * 2 - Math.round(q * 2)) < 1e-9;
          const one = `${yText(c, known * k)} : ${f(known)} = ${yText(c, k)}`;
          if (!bequem) {
            return unknownX.has(x)
              ? W(`Unten ${yCell(c, x * k)}`, `Erst den Wert für 1 bestimmen: Zu ${f(known)} gehört ${yCell(c, known * k)}. Teilst du durch ${f(known)}, erhältst du den Wert für 1. Dann fragst du: Wie oft passt dieser Wert für 1 in ${yCell(c, x * k)}?`, one, `${yText(c, x * k)} : ${yText(c, k)} = ${c.xU(x)}`)
              : W(`Oben ${f(x)}`, `Erst den Wert für 1 bestimmen: Zu ${f(known)} gehört ${yCell(c, known * k)}. Teilst du durch ${f(known)}, erhältst du den Wert für 1. Dann rechnest du mal ${f(x)}.`, one, `${f(x)} · ${yText(c, k)} = ${yText(c, x * k)}`);
          }
          return unknownX.has(x)
            ? W(`Unten ${yCell(c, x * k)}`, `${yCell(c, x * k)} ist das ${f(q)}-Fache von ${yCell(c, known * k)}. Dann ist auch der Ausgangswert oben das ${f(q)}-Fache von ${f(known)}.`, `${f(q)} · ${c.xU(known)} = ${c.xU(x)}`)
            : W(`Oben ${f(x)}`, `${f(x)} ist das ${f(q)}-Fache von ${f(known)}. Dann ist auch der Wert unten das ${f(q)}-Fache von ${yCell(c, known * k)}.`, `${f(q)} · ${yText(c, known * k)} = ${yText(c, x * k)}`);
        }),
      ],
    ), hintRetry: `Rechne zuerst den Wert für 1: ${yCell(c, known * k)} : ${f(known)}. Von dort kommst du mit Malnehmen oder Teilen zu jeder Spalte.` }],
    context: "vervielfachen: " + c.id,
  };
}

// prop-quotient-pruefen ------------------------------------------------------

const PROP_YESNO = ["proportional", "nicht proportional"];

function quotientPruefen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const c = pick(rng, PROP.filter((p) => (level === 1 ? p.ks.some(isInt) : p.ks.some((k) => !isInt(k)))));
    const k = pick(rng, c.ks.filter((q) => (level === 1 ? isInt(q) : !isInt(q))));
    const xs = sortedSample(rng, c.xs.length >= 4 ? c.xs : [2, 3, 4, 5, 6], 4);
    const prop = rng() < 0.5;
    const w = randInt(rng, 1, 3);
    const kw = level === 1 ? k + pick(rng, [-1, 1]) : rnd(k + pick(rng, [-0.1, 0.1, 0.2]));
    const ys = xs.map((x, i) => rnd((!prop && i === w ? kw : k) * x));
    const qs = xs.map((x, i) => rnd(ys[i] / x));
    const calc = xs.map((x, i) => `${yText(c, ys[i])} : ${c.xU(x)} = ${f(qs[i])} ${c.kUnit}`);
    const wrongPick = prop ? 1 : 0;
    return {
      intro: [text(`${pick(rng, NAMES)} hat eine Tabelle angelegt. Prüfe, ob die Zuordnung proportional ist.`)],
      steps: [
        step(
          "Berechne die Quotienten y : x.",
          [hTableRows(c.xHead, xs.map((x) => [f(x)]), [{ head: c.yHead, cells: ys.map((y) => [yCell(c, y)]) }, { head: "y : x", cells: qs.map((q, i) => [g(q, [{ ...m(rnd(xs[i] / ys[i]), "Andersherum: Teile den unteren Wert durch den oberen."), row: i + 1 }], { dec: level === 2 })]) }])],
          `Teile jede untere Zahl durch die obere, beginnend mit ${yCell(c, ys[0])} : ${f(xs[0])}.`,
          xs.map((x, i) => `${yCell(c, ys[i])} : ${f(x)} = ${f(qs[i])}`).join("; "),
          [
            W("Vorgehen", "Für jede Spalte wird der untere Wert (y) durch den oberen Wert (x) geteilt."),
            ...xs.map((x, i) => W(`Spalte ${f(x)}`, `Untere Zahl durch obere Zahl teilen.`, calc[i])),
          ],
        ),
        step("Ist die Zuordnung proportional?", [fixedChoiceM(PROP_YESNO, prop ? 0 : 1, [om(
          wrongPick,
          "Schau dir alle Quotienten aus dem ersten Schritt an: Sind sie gleich?",
          prop ? `Alle Quotienten sind ${f(k)}, also gleich. Damit gilt die Bedingung für proportional in jeder Spalte.` : `Bei ${f(xs[w])} ist der Quotient ${f(qs[w])} und nicht ${f(k)}. Ein einziger abweichender Quotient genügt: Dann sind nicht alle gleich.`,
          prop ? `Alle Quotienten sind gleich (${f(k)}).` : `Bei ${f(xs[w])} weicht der Quotient ab: ${f(qs[w])} statt ${f(k)}.`,
          1,
          { tag: prop ? "Quotienten gleich übersehen" : "Abweichung übersehen", rule: "Proportional heißt: Alle Quotienten y : x sind gleich.", next: "Vergleiche die Quotienten der Reihe nach mit dem ersten." },
        )])], "Sind die Quotienten aus Schritt 1 alle gleich? Was folgt daraus für die Zuordnung?", prop ? `Alle Quotienten sind ${f(k)} – die Zuordnung ist proportional.` : `Bei ${f(xs[w])} ist der Quotient ${f(qs[w])} statt ${f(k)} – nicht proportional.`, [
          W("Quotienten vergleichen", "Bei einer proportionalen Zuordnung müssen alle Quotienten y : x gleich sein.", `y : x = ${qs.map(f).join(" | ")}`),
          W("Urteil", prop ? `Alle Quotienten sind ${f(k)}. Die Zuordnung ist proportional.` : `Bei ${f(xs[w])} ist der Quotient ${f(qs[w])} statt ${f(k)}. Die Quotienten sind nicht alle gleich – nicht proportional.`),
        ]),
      ],
      context: "quotient: " + c.id,
    };
  }
  // Stufe 3: Messwerte (annähernd proportional), genau proportionale Preislisten oder je-mehr-desto-mehr ohne Proportionalität
  const opts3 = ["genau proportional", "proportional bis auf kleine Messfehler", "nicht proportional"];
  const hint3aFor = (yFirst: string, xFirst: string) => `Beginne mit ${yFirst} : ${xFirst}. Was kommt gerundet heraus?`;
  const hint3bFor = (quotients: number[], source: "messung" | "preisliste" | "regel") =>
    `Vergleiche die gerundeten Quotienten ${quotients.map(f).join(" | ")}. ${source === "regel" ? "Fallen die Unterschiede zufällig aus oder folgen sie einer Regel?" : "Stammen die Werte aus einer Preisliste oder aus einer Messung?"}`;
  const instr3 = "Berechne die Quotienten y : x und runde auf eine Nachkommastelle.";
  const u = rng();
  if (u < 0.5) {
    const c = pick(rng, [
      { id: "alu", intro: "Verschieden große Würfel aus Aluminium wurden gewogen:", xHead: "Volumen (cm³)", yHead: "Masse (g)", k: 2.7 },
      { id: "eisen", intro: "Verschieden große Eisenstücke wurden gewogen:", xHead: "Volumen (cm³)", yHead: "Masse (g)", k: 7.9 },
      { id: "kreis", intro: "An runden Dosen wurden Durchmesser und Umfang gemessen:", xHead: "Durchmesser (mm)", yHead: "Umfang (mm)", k: 3.1 },
      { id: "feder", intro: "An eine Feder werden Gewichte gehängt und die Verlängerung gemessen:", xHead: "Masse (g)", yHead: "Verlängerung (mm)", k: 0.4 },
      { id: "schritt", intro: "Ole misst, wie weit er mit einer Anzahl Schritte kommt:", xHead: "Schritte", yHead: "Strecke (m)", k: 0.7 },
    ]);
    for (let tries = 0; tries < 50; tries++) {
      const xs = sortedSample(rng, c.k < 1 ? [20, 40, 50, 100, 200] : [10, 20, 40, 50], 4);
      const ys = xs.map((x) => Math.round(c.k * x + (rng() - 0.5) * Math.max(1, c.k * x * 0.03)));
      const qs = xs.map((x, i) => ys[i] / x);
      const r1 = qs.map((q) => Math.round(rnd(q * 10)) / 10);
      if (r1.some((q) => Math.abs(q - c.k) > 1e-9)) continue;
      if (qs.every((q) => Math.abs(q - c.k) < 1e-9)) continue;
      if (qs.some((q) => !decOk(q, 3))) continue;
      return {
        intro: [text(c.intro)],
        steps: [
          step(instr3, [hTableRows(c.xHead, xs.map((x) => [f(x)]), [{ head: c.yHead, cells: ys.map((y) => [f(y)]) }, { head: "y : x ≈", cells: r1.map((q, i) => [g(q, [{ ...m(rnd(qs[i]), "Runde noch auf eine Nachkommastelle."), row: i + 1 }], { dec: true })]) }])], hint3aFor(f(ys[0]), f(xs[0])), xs.map((x, i) => `${f(ys[i])} : ${f(x)} = ${f(rnd(qs[i]))} ≈ ${f(r1[i])}`).join("; "), [
            W("Vorgehen", "Für jede Spalte wird der untere Wert durch den oberen geteilt und auf eine Nachkommastelle gerundet."),
            ...xs.map((x, i) => W(`Spalte ${f(x)}`, "Teilen und runden.", `${f(ys[i])} : ${f(x)} = ${f(rnd(qs[i]))} ≈ ${f(r1[i])}`)),
          ]),
          step("Wie beurteilst du die Zuordnung?", [fixedChoiceM(opts3, 1, [
            om(0, "Prüfe: Sind die Quotienten wirklich alle genau gleich – und woher stammen die Werte?", "Die gerundeten Quotienten sind gleich, die ungerundeten aber nicht ganz. Die Werte wurden gemessen, und beim Messen gibt es kleine Ungenauigkeiten.", "Gerundet gleich, ungerundet nicht ganz: Gemessene Werte sind nie ganz genau.", 1, { tag: "Messung ignoriert", rule: "Gemessene Werte streuen ein wenig. Sind die Quotienten fast gleich, gilt die Zuordnung als proportional bis auf Messfehler.", next: "Lies im Text nach, woher die Werte stammen, und schau, ob die Quotienten ungerundet ganz gleich sind." }),
            om(2, "Prüfe: Wie stark weichen die Quotienten voneinander ab?", `Die Quotienten liegen alle sehr nah bei ${f(c.k)}. Solche kleinen Abweichungen entstehen beim Messen und sprechen nicht gegen eine proportionale Zuordnung.`, `Die Abweichungen sind nur klein (alle Quotienten nahe ${f(c.k)}).`, 1, { tag: "Abweichung überschätzt", rule: "Deutlich verschiedene Quotienten sprechen gegen proportional, kleine Abweichungen bei Messwerten nicht.", next: "Vergleiche den größten und den kleinsten Quotienten: Ist der Unterschied groß?" }),
          ])], hint3bFor(r1, "messung"), `Gerundet sind alle Quotienten ${f(c.k)}. Die kleinen Abweichungen kommen vom Messen – die Messwerte passen zu einer proportionalen Zuordnung.`, [
            W("Quotienten vergleichen", `Die gerundeten Quotienten sind alle ${f(c.k)}. Ungerundet weichen sie ein wenig voneinander ab.`, `y : x ≈ ${r1.map(f).join(" | ")}`),
            W("Woher stammen die Werte?", "Die Werte wurden gemessen. Beim Messen entstehen kleine Fehler, deshalb sind die Quotienten nie ganz genau gleich."),
            W("Urteil", "Die Quotienten sind fast gleich: proportional bis auf kleine Messfehler."),
          ]),
        ],
        context: "messung: " + c.id,
      };
    }
  }
  if (u < 0.75) {
    // genau proportionale Preisliste: alle Quotienten stimmen genau überein
    const c = pick(rng, PROP.filter((p) => p.money && p.id !== "babysitten" && p.id !== "benzin"));
    const k = pick(rng, c.ks);
    const xs = sortedSample(rng, c.xs.length >= 4 ? c.xs : [2, 3, 4, 5, 6], 4);
    const ys = xs.map((x) => rnd(k * x));
    const r1 = xs.map(() => rnd(Math.round(k * 10) / 10));
    if (Math.abs(r1[0] - k) > 1e-9) return quotientPruefen(level, rng);
    return {
      intro: [text(`Ein Geschäft hat eine Preisliste ausgehängt (${c.xHead} → ${c.yHead}):`)],
      steps: [
        step(instr3, [hTableRows(c.xHead, xs.map((x) => [f(x)]), [{ head: c.yHead, cells: ys.map((y) => [yCell(c, y)]) }, { head: "y : x ≈", cells: r1.map((q, i) => [g(q, [{ ...m(rnd(xs[i] / ys[i]), "Andersherum: Teile den unteren Wert durch den oberen."), row: i + 1 }], { dec: true })]) }])], hint3aFor(yCell(c, ys[0]), f(xs[0])), xs.map((x, i) => `${yCell(c, ys[i])} : ${f(x)} = ${f(r1[i])}`).join("; "), [
          W("Vorgehen", "Für jede Spalte wird der untere Wert durch den oberen geteilt und auf eine Nachkommastelle gerundet."),
          ...xs.map((x, i) => W(`Spalte ${f(x)}`, "Teilen und runden.", `${yCell(c, ys[i])} : ${f(x)} = ${f(r1[i])}`)),
        ]),
        step("Wie beurteilst du die Zuordnung?", [fixedChoiceM(opts3, 0, [
          om(1, "Prüfe: Wurden die Werte gemessen oder stammen sie aus einer Preisliste?", `Die Werte stehen in einer Preisliste, sie wurden nicht gemessen. Alle Quotienten sind genau ${f(k)} – es gibt keine Abweichungen, die man mit Messfehlern erklären müsste.`, `Preisliste, nicht gemessen: Alle Quotienten sind genau ${f(k)}.`, 1, { tag: "Messfehler vermutet", rule: "Messfehler gibt es nur bei gemessenen Werten. Sind alle Quotienten genau gleich, ist die Zuordnung genau proportional.", next: "Prüfe, ob die Quotienten ganz genau gleich sind und woher die Werte kommen." }),
          om(2, "Prüfe noch einmal, ob die Quotienten wirklich verschieden sind.", `Alle Quotienten sind gleich (${f(k)}). Damit ist die Bedingung für proportional in jeder Spalte erfüllt.`, `Alle Quotienten sind gleich (${f(k)}).`, 1, { tag: "Quotienten gleich übersehen", rule: "Proportional heißt: Alle Quotienten y : x sind gleich.", next: "Vergleiche die Quotienten der Reihe nach mit dem ersten." }),
        ])], hint3bFor(r1, "preisliste"), `Alle Quotienten sind genau ${f(k)}. Die Werte stehen in einer Preisliste, es gibt keine Messfehler.`, [
          W("Quotienten vergleichen", `Alle Quotienten sind gleich: ${f(k)}.`, `y : x = ${r1.map(f).join(" | ")}`),
          W("Woher stammen die Werte?", "Die Werte stehen in einer Preisliste. Sie wurden nicht gemessen, also gibt es keine Messfehler."),
          W("Urteil", "Alle Quotienten stimmen genau überein: genau proportional."),
        ]),
      ],
      context: "genau: " + c.id,
    };
  }
  const c = pick(rng, [
    { id: "taxi", intro: (a: number, b: number) => `Ein Taxi kostet ${eur2(a)} Grundgebühr und ${eur2(b)} pro Kilometer.`, xHead: "Strecke (km)", yHead: "Preis (€)", xs: sortedSample(rng, [1, 2, 4, 5, 8, 10], 4), money: true, fn: (a: number, b: number) => (x: number) => rnd(a + b * x), ab: () => [pick(rng, [3, 4, 5]), pick(rng, [2, 2.5])], reason: "Die Grundgebühr wird schon bei der kürzesten Strecke fällig. Deshalb steigt der Preis nicht im gleichen Verhältnis wie die Strecke." },
    { id: "handy", intro: (a: number, b: number) => `Ein Handytarif kostet ${eur2(a)} im Monat plus ${eur2(b)} für jedes GB Daten.`, xHead: "Daten (GB)", yHead: "Preis (€)", xs: sortedSample(rng, [1, 2, 3, 4, 5, 10], 4), money: true, fn: (a: number, b: number) => (x: number) => rnd(a + b * x), ab: () => [pick(rng, [4, 5, 6]), pick(rng, [2, 3])], reason: "Die monatliche Grundgebühr fällt immer an. Deshalb steigt der Preis nicht im gleichen Verhältnis wie die Datenmenge." },
    { id: "bremsweg", intro: () => "Faustregel für den Bremsweg eines Autos:", xHead: "Tempo (km/h)", yHead: "Bremsweg (m)", xs: sortedSample(rng, [20, 30, 40, 50, 60, 80, 100], 4), money: false, fn: () => (x: number) => (x / 10) * (x / 10), ab: () => [0, 0], reason: "Der Bremsweg wächst schneller als das Tempo: Bei doppeltem Tempo wird er vierfach." },
    { id: "fläche", intro: () => "Quadrate mit verschiedenen Seitenlängen:", xHead: "Seitenlänge (cm)", yHead: "Flächeninhalt (cm²)", xs: sortedSample(rng, [1, 2, 3, 4, 5, 6, 8], 4), money: false, fn: () => (x: number) => x * x, ab: () => [0, 0], reason: "Der Flächeninhalt wächst schneller als die Seitenlänge: Bei doppelter Seitenlänge wird er vierfach." },
  ]);
  const [a, b] = c.ab();
  const fn = c.fn(a, b);
  const xs = c.xs;
  const ys = xs.map(fn);
  const qs = xs.map((x, i) => rnd(ys[i] / x));
  if (qs.some((q) => !decOk(q, 2))) return quotientPruefen(level, rng);
  const r1 = qs.map((q) => Math.round(rnd(q * 10)) / 10);
  const cell = (v: number) => (c.money ? money(v) : f(v));
  const qmin = Math.min(...qs), qmax = Math.max(...qs);
  return {
    intro: [text(c.intro(a, b))],
    steps: [
      step(instr3, [hTableRows(c.xHead, xs.map((x) => [f(x)]), [{ head: c.yHead, cells: ys.map((y) => [cell(y)]) }, { head: "y : x ≈", cells: r1.map((q, i) => [g(q, r1[i] !== qs[i] ? [{ ...m(qs[i], "Runde noch auf eine Nachkommastelle."), row: i + 1 }] : [], { dec: true })]) }])], hint3aFor(cell(ys[0]), f(xs[0])), xs.map((x, i) => `${cell(ys[i])} : ${f(x)} = ${f(qs[i])}${r1[i] !== qs[i] ? ` ≈ ${f(r1[i])}` : ""}`).join("; "), [
        W("Vorgehen", "Für jede Spalte wird der untere Wert durch den oberen geteilt und auf eine Nachkommastelle gerundet."),
        ...xs.map((x, i) => W(`Spalte ${f(x)}`, "Teilen und runden.", `${cell(ys[i])} : ${f(x)} = ${f(qs[i])}${r1[i] !== qs[i] ? ` ≈ ${f(r1[i])}` : ""}`)),
      ]),
      step("Wie beurteilst du die Zuordnung?", [fixedChoiceM(opts3, 2, [
        om(0, "Prüfe: Sind die Quotienten wirklich alle gleich?", `Die Quotienten sind verschieden: Sie reichen von ${f(qmin)} bis ${f(qmax)}. Genau proportional müssten alle gleich sein.`, `Die Quotienten reichen von ${f(qmin)} bis ${f(qmax)}: nicht alle gleich.`, 1, { tag: "Quotienten verschieden", rule: "Proportional heißt: Alle Quotienten y : x sind gleich.", next: "Vergleiche den größten und den kleinsten Quotienten." }),
        om(1, "Prüfe: Sind die Abweichungen der Quotienten klein genug für Messfehler?", `Die Quotienten unterscheiden sich stark (${f(qmin)} bis ${f(qmax)}), und sie folgen einer Regel. Das sind keine zufälligen Messfehler.`, `Die Abweichungen (${f(qmin)} bis ${f(qmax)}) sind zu groß und haben eine Ursache.`, 1, { tag: "Regel als Messfehler", rule: "Messfehler sind klein und zufällig. Große, regelmäßige Unterschiede sprechen gegen proportional.", next: "Überlege, ob die Unterschiede zufällig wirken oder einer Regel folgen." }),
      ])], hint3bFor(r1, "regel"), `Die Quotienten ${qs.map(f).join(", ")} sind verschieden. Je mehr, desto mehr – aber nicht proportional.`, [
        W("Quotienten vergleichen", "Bei einer proportionalen Zuordnung müssten alle Quotienten gleich sein.", `y : x = ${qs.map(f).join(" | ")}`),
        W("Woher kommen die Unterschiede?", c.reason),
        W("Urteil", "Die Quotienten sind deutlich verschieden: nicht proportional, obwohl der Wert mit x wächst."),
      ]),
    ],
    context: "nicht prop: " + c.id,
  };
}

// prop-faktor-bestimmen ------------------------------------------------------

function faktorBestimmen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const intCtx = [...INT_PROP.map((c) => ({ id: c.id, xHead: c.xHead, yHead: c.yHead, k: c.k })), { id: "zahlen", xHead: "x", yHead: "y", k: randInt(rng, 3, 9) }];
    const c = pick(rng, intCtx);
    const xs = sortedSample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10], 3);
    const x = xs[0];
    const correctPair = `(${f(x)} | ${f(c.k * x)})`;
    const sumPair = `(${f(x)} | ${f(c.k + x)})`;
    const swapPair = `(${f(c.k * x)} | ${f(x)})`;
    return {
      intro: [text("Die Zuordnung ist proportional."), hTable(c.xHead, c.yHead, xs.map((v) => [f(v)]), xs.map((v) => [f(c.k * v)]))],
      steps: [
        { ...step(
          "Bestimme den Proportionalitätsfaktor und ergänze die Zuordnungsvorschrift.",
          [text("y = ", g(c.k, [mr(c.k * xs[0] - xs[0], "Nicht die Differenz – der Faktor ist der Quotient y : x.", 0)], { width: 3 }), " · x")],
          `Nimm aus der Tabelle das Paar ${f(x)} und ${f(c.k * x)} und teile die größere Zahl durch die kleinere.`,
          `${f(c.k * xs[0])} : ${xs[0]} = ${c.k}, also y = ${c.k} · x`,
        ) },
        { ...step(
          "Welches Wertepaar gehört zur Vorschrift?",
          [(() => {
            const node = choice(rng, [correctPair], [sumPair, swapPair]) as Extract<Content, { t: "choice" }>;
            node.mistakes = node.options.flatMap((o, k) => o === correctPair ? [] : [om(
              k,
              "Prüfe das Wertepaar an der Vorschrift y = k · x.",
              o === swapPair ? "Die beiden Werte sind vertauscht: Erst steht der Ausgangswert, dann der zugeordnete Wert."
                : `Das ist die Summe statt des Produkts: Zu ${f(x)} gehört ${c.k} · ${f(x)} = ${f(c.k * x)}.`,
              o === swapPair ? "Erst Ausgangswert, dann zugeordneter Wert." : `Zu ${f(x)} gehört ${c.k} · ${f(x)} = ${f(c.k * x)}, nicht ${c.k} + ${f(x)}.`,
              1,
              { tag: "Wertepaar falsch", rule: "Ein Wertepaar gehört zur Vorschrift, wenn y = k · x gilt. Im Paar steht zuerst x, dann y.", next: "Setze den ersten Wert in die Vorschrift ein und vergleiche mit dem zweiten Wert des Paares." },
            )]);
            return node;
          })()],
          `Nimm den Faktor aus Schritt 1 und multipliziere ihn mit ${f(x)}. Vergleiche das Ergebnis mit dem zweiten Wert der Paare.`,
          correctPair,
          [
            W("Vorschrift prüfen", `Zu ${f(x)} gehört ${c.k} · ${f(x)} = ${f(c.k * x)}.`, correctPair),
            W("Reihenfolge", "Im Wertepaar steht zuerst der Ausgangswert, dann der zugeordnete Wert.", correctPair),
          ],
        ), hintRetry: `Setze ${f(x)} in y = ${c.k} · x ein: ${c.k} · ${f(x)}. Vergleiche mit dem zweiten Wert der Paare.` },
      ],
      context: "faktor: " + c.id,
    };
  }
  const c = pick(rng, level === 2 ? PROP.filter((p) => p.ks.some((k) => !isInt(k))) : PROP);
  const n = name(rng);
  const k = pick(rng, level === 2 ? c.ks.filter((q) => !isInt(q)) : c.ks);
  const x1 = pick(rng, c.xs.filter((x) => x > 1));
  const y1 = rnd(k * x1);
  const inv = rnd(x1 / y1);
  if (level === 2) {
    return {
      intro: [text(c.sent(c.xU(x1), yText(c, y1), n))],
      steps: [{ ...step(
        "Bestimme den Proportionalitätsfaktor k und ergänze die Zuordnungsvorschrift.",
        [text("y = ", g(k, [mr(inv, `Andersherum: Gesucht ist ${c.kUnit}, also ${c.yUnit} geteilt durch ${c.xUnit}.`, 0)], { dec: true }), " · x"), text(`(x: ${c.xHead}, y: ${c.yHead}, k in ${c.kUnit})`)],
        `Wie viel gehört zu 1 ${c.one}? Teile ${yText(c, y1)} durch ${f(x1)}.`,
        `${yCell(c, y1)} geteilt durch ${f(x1)} ergibt k = ${f(k)} (${c.kUnit}); die Vorschrift heißt y gleich ${f(k)} mal x`,
        [
          W("Auf 1 umrechnen", `Gegeben: ${c.xU(x1)} → ${yText(c, y1)}. Der Wert für 1 ${c.one} ist der ${f(x1)}-te Teil davon.`, `${yText(c, y1)} : ${c.xU(x1)} = ${f(k)} ${c.kUnit}`),
          W("Vorschrift", `Dieser Wert ist der Faktor k. Zu jedem x gehört das k-Fache.`, `y = ${f(k)} · x`),
        ],
      ) }],
      context: "faktor: " + c.id,
    };
  }
  const x2 = pick(rng, [7, 9, 11, 12, 13, 15, 25, 35].filter((x) => x !== x1));
  return {
    intro: [text(c.sent(c.xU(x1), yText(c, y1), n))],
    steps: [
      { ...step("Bestimme den Proportionalitätsfaktor k.", [text("k = ", g(k, [mr(inv, "Andersherum – teile den zugeordneten Wert durch den Ausgangswert.", 0)], { dec: true }), ` ${c.kUnit}`)], `Teile ${yText(c, y1)} durch ${f(x1)}: So viel gehört zu 1 ${c.one}.`, `${yCell(c, y1)} geteilt durch ${f(x1)} ergibt k = ${f(k)} ${c.kUnit}`, [
        W("Auf 1 umrechnen", `Gegeben: ${c.xU(x1)} → ${yText(c, y1)}. Der Wert für 1 ${c.one} ist der ${f(x1)}-te Teil davon.`, `${yText(c, y1)} : ${c.xU(x1)} = ${f(k)} ${c.kUnit}`),
        W("Faktor festhalten", `Dieser Wert ist der Proportionalitätsfaktor k.`, `k = ${f(k)} ${c.kUnit}`),
      ]) },
      { ...step(c.askY(c.xU(x2), n), [text(g(rnd(k * x2), [mr(rnd(y1 + (x2 - x1)), "Nicht addieren – rechne y = k · x.", 1), mr(rnd(y1 * x2), `Erst durch ${f(x1)} teilen, dann mit ${x2} malnehmen.`, 1)], { dec: true }), ` ${c.yUnit}`)], `Nimm den Faktor aus Schritt 1. Multipliziere ihn mit ${f(x2)}.`, `${f(k)} mal ${x2} ergibt ${yText(c, k * x2)}`, [
        W("In y = k · x einsetzen", `Für x = ${x2} rechnet man das ${x2}-Fache von k.`, `y = ${f(k)} · ${x2}`),
        W("Ausrechnen", `Gesucht ist der Wert zu ${c.xU(x2)}.`, `${f(k)} ${c.kUnit} · ${f(x2)} = ${yText(c, k * x2)}`),
      ]), hintRetry: `Die Vorschrift ist y = ${f(k)} · x. Setze für x die ${f(x2)} ein.` },
    ],
    context: "faktor: " + c.id,
  };
}

// prop-situation-beurteilen --------------------------------------------------

const SIT_PROP = [
  "Anzahl gekaufter Brötchen → Preis (jedes Brötchen kostet 45 ct)",
  "Anzahl der Bahnen → geschwommene Strecke",
  "getankte Liter → Preis an der Tankstelle",
  "Fahrzeit bei gleichbleibendem Tempo → Strecke",
  "Anzahl Kisten → Anzahl Flaschen (je 12 Flaschen)",
  "Seitenlänge eines Quadrats → Umfang",
  "Arbeitszeit → Lohn (fester Stundenlohn)",
  "Anzahl Kopien → Preis (jede Kopie 10 ct)",
  "Masse Kartoffeln → Preis (1,20 € pro kg)",
  "Anzahl Personen → Mehl für Pfannkuchen (nach Rezept)",
];
const SIT_CLEAR_NOT = [
  "Alter eines Kindes → Körpergröße",
  "Uhrzeit → Temperatur",
  "Tag im Juli → Anzahl der Badegäste",
  "Anzahl Personen → Anteil an einer Pizza",
  "Schuhgröße → Körpergröße",
];
const SIT_MORE_NOT = [
  "Seitenlänge eines Quadrats → Flächeninhalt",
  "Taxifahrt: Strecke → Preis (mit Grundgebühr)",
  "Parkdauer → Gebühr (je angefangene Stunde)",
  "Anzahl Pizzen → Preis (jede dritte Pizza gratis)",
  "Handy: Datenmenge → Rechnung (mit Grundgebühr)",
  "Alter eines Baums → Höhe",
  "Anzahl Fahrten → Preis (10er-Karte günstiger)",
];
const SIT_TRAP = [
  { s: "Prepaid-Handy: telefonierte Minuten → Restguthaben", p: false },
  { s: "Prepaid-Handy: telefonierte Minuten → verbrauchtes Guthaben (9 ct pro Minute)", p: true },
  { s: "Kerze (brennt gleichmäßig): Brenndauer → Restlänge der Kerze", p: false },
  { s: "Kerze (brennt gleichmäßig): Brenndauer → abgebrannte Länge", p: true },
  { s: "Tankfüllung: gefahrene Kilometer → Benzin im Tank", p: false },
  { s: "gefahrene Kilometer → verbrauchtes Benzin (gleichmäßige Fahrt)", p: true },
];
const STATEMENTS = [
  { s: "Bei einer proportionalen Zuordnung gehört zum Doppelten das Doppelte.", p: true },
  { s: "Je mehr, desto mehr – dann ist die Zuordnung immer proportional.", p: false },
  { s: "Bei einer proportionalen Zuordnung sind alle Quotienten y : x gleich.", p: true },
  { s: "Bei einer proportionalen Zuordnung gehört zu 0 der Wert 0.", p: true },
  { s: "Bei einer proportionalen Zuordnung ist die Differenz y − x immer gleich.", p: false },
  { s: "Eine Grundgebühr verhindert, dass die Zuordnung proportional ist.", p: true },
  { s: "Der Graph einer proportionalen Zuordnung ist eine Gerade durch den Ursprung.", p: true },
  { s: "Wird der Ausgangswert um 1 größer, verdoppelt sich der zugeordnete Wert.", p: false },
  { s: "Bei einer proportionalen Zuordnung gehört zur Hälfte die Hälfte.", p: true },
  { s: "Wird x um 2 größer, dann wird bei einer proportionalen Zuordnung auch y um 2 größer.", p: false },
  { s: "Bei einer proportionalen Zuordnung gilt y = k · x mit einem festen Faktor k.", p: true },
  { s: "Zum Dreifachen gehört bei einer proportionalen Zuordnung das Dreifache.", p: true },
  { s: "Wenn zu 0 der Wert 0 gehört, ist die Zuordnung sicher proportional.", p: false },
  { s: "Bei einer proportionalen Zuordnung sind alle Produkte x · y gleich.", p: false },
  { s: "Jede Gerade im Koordinatensystem gehört zu einer proportionalen Zuordnung.", p: false },
];

/** Begründungen zu den Zuordnungen und Aussagen (für gezielte Fehlerkarten und den Lösungsweg) */
const SIT_WHY: Record<string, string> = {
  "Anzahl gekaufter Brötchen → Preis (jedes Brötchen kostet 45 ct)": "Jedes Brötchen kostet gleich viel: Doppelt so viele Brötchen kosten doppelt so viel, und für 0 Brötchen zahlt man 0 ct.",
  "Anzahl der Bahnen → geschwommene Strecke": "Jede Bahn ist gleich lang: Doppelt so viele Bahnen ergeben die doppelte Strecke, und 0 Bahnen sind 0 m.",
  "getankte Liter → Preis an der Tankstelle": "Jeder Liter kostet gleich viel: Zum Doppelten gehört das Doppelte, zu 0 Litern gehören 0 €.",
  "Fahrzeit bei gleichbleibendem Tempo → Strecke": "Bei gleichem Tempo ist die Strecke in der doppelten Zeit doppelt so lang, und in 0 Stunden legt man 0 km zurück.",
  "Anzahl Kisten → Anzahl Flaschen (je 12 Flaschen)": "Jede Kiste enthält gleich viele Flaschen: Doppelt so viele Kisten enthalten doppelt so viele Flaschen.",
  "Seitenlänge eines Quadrats → Umfang": "Der Umfang ist 4 mal die Seitenlänge: Doppelte Seitenlänge ergibt den doppelten Umfang.",
  "Arbeitszeit → Lohn (fester Stundenlohn)": "Bei festem Stundenlohn ist der Lohn für die doppelte Arbeitszeit doppelt so hoch, und für 0 Stunden gibt es 0 €.",
  "Anzahl Kopien → Preis (jede Kopie 10 ct)": "Jede Kopie kostet gleich viel: Doppelt so viele Kopien kosten doppelt so viel.",
  "Masse Kartoffeln → Preis (1,20 € pro kg)": "Jedes Kilogramm kostet gleich viel: Die doppelte Masse kostet den doppelten Preis.",
  "Anzahl Personen → Mehl für Pfannkuchen (nach Rezept)": "Nach Rezept braucht jede Person gleich viel Mehl: Doppelt so viele Personen brauchen doppelt so viel Mehl.",
  "Alter eines Kindes → Körpergröße": "Kinder wachsen nicht gleichmäßig: Mit doppeltem Alter ist ein Kind nicht doppelt so groß.",
  "Uhrzeit → Temperatur": "Die Temperatur folgt keiner festen Regel: Zur doppelten Uhrzeit ist sie nicht doppelt so hoch.",
  "Tag im Juli → Anzahl der Badegäste": "Die Zahl der Badegäste hängt vom Wetter ab, nicht gleichmäßig vom Datum.",
  "Anzahl Personen → Anteil an einer Pizza": "Je mehr Personen, desto kleiner ist jeder Anteil: Zum Doppelten gehört die Hälfte, nicht das Doppelte.",
  "Schuhgröße → Körpergröße": "Die doppelte Schuhgröße bedeutet nicht die doppelte Körpergröße: Beides hängt nicht gleichmäßig zusammen.",
  "Seitenlänge eines Quadrats → Flächeninhalt": "Bei doppelter Seitenlänge wird der Flächeninhalt vier Mal so groß, nicht doppelt.",
  "Taxifahrt: Strecke → Preis (mit Grundgebühr)": "Schon bei 0 km fällt die Grundgebühr an: Zu 0 gehört nicht 0 €, und der doppelte Preis gehört nicht zur doppelten Strecke.",
  "Parkdauer → Gebühr (je angefangene Stunde)": "Schon eine angefangene Stunde kostet voll: Der Preis springt in Stufen und wächst nicht gleichmäßig mit der Parkdauer.",
  "Anzahl Pizzen → Preis (jede dritte Pizza gratis)": "Wegen der Gratis-Pizza wächst der Preis nicht gleichmäßig: Zum Doppelten gehört nicht immer das Doppelte.",
  "Handy: Datenmenge → Rechnung (mit Grundgebühr)": "Die Grundgebühr fällt auch bei 0 GB an: Zu 0 gehört nicht 0 €.",
  "Alter eines Baums → Höhe": "Ein Baum wächst nicht gleichmäßig: Mit doppeltem Alter ist er nicht doppelt so hoch.",
  "Anzahl Fahrten → Preis (10er-Karte günstiger)": "Mit der 10er-Karte sinkt der Preis je Fahrt: Der Preis wächst nicht im gleichen Verhältnis wie die Fahrtenzahl.",
  "Prepaid-Handy: telefonierte Minuten → Restguthaben": "Das Restguthaben sinkt, wenn man telefoniert: Zu 0 Minuten gehört das volle Guthaben, nicht 0.",
  "Prepaid-Handy: telefonierte Minuten → verbrauchtes Guthaben (9 ct pro Minute)": "Jede Minute verbraucht gleich viel: Doppelt so viele Minuten verbrauchen doppelt so viel, und 0 Minuten verbrauchen 0 ct.",
  "Kerze (brennt gleichmäßig): Brenndauer → Restlänge der Kerze": "Die Restlänge wird kürzer: Zu 0 Stunden gehört die volle Länge, nicht 0.",
  "Kerze (brennt gleichmäßig): Brenndauer → abgebrannte Länge": "In der doppelten Zeit brennt doppelt so viel ab, und nach 0 Stunden ist nichts abgebrannt.",
  "Tankfüllung: gefahrene Kilometer → Benzin im Tank": "Der Tankinhalt nimmt beim Fahren ab: Zu 0 km gehört der volle Tank, nicht 0 ℓ.",
  "gefahrene Kilometer → verbrauchtes Benzin (gleichmäßige Fahrt)": "Bei gleichmäßiger Fahrt verbraucht die doppelte Strecke doppelt so viel Benzin.",
  "Bei einer proportionalen Zuordnung gehört zum Doppelten das Doppelte.": "Das ist die Grundeigenschaft: Zu 2 · x gehört 2 · y.",
  "Je mehr, desto mehr – dann ist die Zuordnung immer proportional.": "Auch ein Taxipreis mit Grundgebühr wächst mit der Strecke, ist aber nicht proportional.",
  "Bei einer proportionalen Zuordnung sind alle Quotienten y : x gleich.": "Der Quotient y : x ist der Proportionalitätsfaktor k und bei allen Wertepaaren derselbe.",
  "Bei einer proportionalen Zuordnung gehört zu 0 der Wert 0.": "Wegen y = k · x ist bei x = 0 auch y = 0.",
  "Bei einer proportionalen Zuordnung ist die Differenz y − x immer gleich.": "Bei y = 2 · x ist y − x = x, das ändert sich. Gleich bleibt der Quotient y : x.",
  "Eine Grundgebühr verhindert, dass die Zuordnung proportional ist.": "Mit Grundgebühr gehört zu 0 nicht der Wert 0. Deshalb ist die Zuordnung nicht proportional.",
  "Der Graph einer proportionalen Zuordnung ist eine Gerade durch den Ursprung.": "Wegen y = k · x liegen alle Punkte auf einer Geraden, die durch (0 | 0) geht.",
  "Wird der Ausgangswert um 1 größer, verdoppelt sich der zugeordnete Wert.": "Wird x um 1 größer, wächst y um k. Der zugeordnete Wert verdoppelt sich nicht.",
  "Bei einer proportionalen Zuordnung gehört zur Hälfte die Hälfte.": "Zu x : 2 gehört y : 2, das ist dieselbe Eigenschaft wie beim Doppelten.",
  "Wird x um 2 größer, dann wird bei einer proportionalen Zuordnung auch y um 2 größer.": "Wird x um 2 größer, wächst y um 2 · k. Nur bei k = 1 wächst y ebenfalls um 2.",
  "Bei einer proportionalen Zuordnung gilt y = k · x mit einem festen Faktor k.": "Das ist die Zuordnungsvorschrift einer proportionalen Zuordnung.",
  "Zum Dreifachen gehört bei einer proportionalen Zuordnung das Dreifache.": "Zu 3 · x gehört 3 · y, wie beim Doppelten.",
  "Wenn zu 0 der Wert 0 gehört, ist die Zuordnung sicher proportional.": "Auch y = x · x hat bei 0 den Wert 0, ist aber nicht proportional. Es müssen alle Quotienten gleich sein.",
  "Bei einer proportionalen Zuordnung sind alle Produkte x · y gleich.": "Gleiche Produkte gehören zu antiproportionalen Zuordnungen. Bei proportionalen sind die Quotienten gleich.",
  "Jede Gerade im Koordinatensystem gehört zu einer proportionalen Zuordnung.": "Nur Geraden durch den Ursprung gehören dazu. Die Gerade y = x + 2 ist nicht proportional.",
  // antiproportionale Zuordnungen
  "Anzahl Kinder → Fruchtgummis pro Kind (eine Tüte wird gerecht geteilt)": "Doppelt so viele Kinder: Jedes bekommt halb so viele Fruchtgummis. Das Produkt aus Kinderzahl und Stück pro Kind bleibt gleich.",
  "Anzahl gleicher Pumpen → Zeit, bis ein Becken leer ist": "Doppelt so viele Pumpen brauchen nur halb so lange. Das Produkt aus Pumpenzahl und Zeit bleibt gleich.",
  "Geschwindigkeit → Fahrzeit für eine feste Strecke": "Doppeltes Tempo halbiert die Fahrzeit auf derselben Strecke.",
  "Anzahl Pferde → Tage, die ein Heuvorrat reicht": "Doppelt so viele Pferde fressen den Vorrat in der halben Zeit.",
  "Anzahl Personen → Anteil jedes Einzelnen an den Kosten eines Geschenks": "Doppelt so viele Personen teilen sich die Kosten: Jeder zahlt nur die Hälfte.",
  "Anzahl Gläser → Saftmenge pro Glas (ein voller Krug)": "Doppelt so viele Gläser: In jedes kommt halb so viel Saft.",
  "Länge eines Rechtecks → Breite (Flächeninhalt immer 24 cm²)": "Länge mal Breite ist immer 24 cm²: Die doppelte Länge gehört zur halben Breite.",
  "Alter eines Kindes → Schuhgröße": "Die Schuhgröße wächst mit dem Alter nicht gleichmäßig und irgendwann gar nicht mehr. Zum Doppelten gehört weder das Doppelte noch die Hälfte.",
  "gefahrene Kilometer → Benzin, das noch im Tank ist": "Der Tank ist bei 0 km noch voll und wird kontinuierlich leerer. Zum Doppelten gehört weder das Doppelte noch die Hälfte.",
  "Brenndauer einer Kerze → Restlänge der Kerze": "Bei 0 Stunden ist die Kerze noch ganz da. Zum Doppelten gehört weder das Doppelte noch die Hälfte.",
  "Tage seit Ferienbeginn → Tage bis Ferienende": "Die Summe beider Werte bleibt gleich, nicht das Produkt. Zum Doppelten gehört weder das Doppelte noch die Hälfte.",
  "Anzahl gelesener Seiten → Seiten, die noch fehlen": "Die Summe (alle Seiten) bleibt gleich, nicht das Produkt. Es ist weder proportional noch antiproportional.",
  "Alter eines Autos → Wert des Autos": "Der Wert fällt mit dem Alter, aber nicht nach der Regel „doppelt so alt – halber Wert“.",
  "Anzahl Musiker → Dauer eines Musikstücks": "Die Dauer bleibt immer gleich, unabhängig von der Zahl der Musiker: weder das Doppelte noch die Hälfte.",
  "Anzahl Kinder, die zusammen gehen → Zeit für den Schulweg": "Die Zeit hängt nicht von der Zahl der Kinder ab: Sie bleibt gleich.",
  "Rechtecke mit Flächeninhalt 36 cm²: Länge → Umfang": "Der Umfang hängt von Länge und Breite ab und ändert sich nicht nach „doppelt – halb“. Weder Produkt noch Quotient bleiben gleich.",
  "Rechtecke mit Umfang 20 cm: Länge → Breite": "Länge plus Breite ist immer 10 cm: Die Summe bleibt gleich, nicht das Produkt.",
  "Anzahl Spieler → Karten pro Spieler (32 Karten, jeder bekommt gleich viele)": "Doppelt so viele Spieler: Jeder bekommt halb so viele Karten. Das Produkt bleibt 32.",
  "Anzahl gleich schnell arbeitender Maler → Zeit, um einen langen Zaun zu streichen": "Doppelt so viele Maler brauchen nur halb so lange.",
  "Anzahl Eier im Topf → Kochzeit": "Die Eier kochen gleichzeitig: Die Kochzeit bleibt gleich, unabhängig von der Anzahl.",
  "Anzahl Kinder → Gesamtpreis der Eintrittskarten (jede Karte kostet 5 €)": "Jede Karte kostet gleich viel: Doppelt so viele Kinder zahlen doppelt so viel.",
  "Rechtecke mit Flächeninhalt 36 cm²: Länge → Breite": "Länge mal Breite ist immer 36 cm²: Die doppelte Länge gehört zur halben Breite.",
};
const whyOf = (s: string) => SIT_WHY[s] ?? "";
const labelOf = (s: string, i: number) => (s.includes(" → ") ? s.split(" → ")[0].replace(/^Handy: /, "") : `Aussage ${i + 1}`);

/** Auswahl in der Tabelle mit gezielter Fehlerkarte zur falschen Option */
function judgeSelect(options: string[], ok: number, s: string, row: number, message: string, rule: string, next: string): SelectGap {
  return sel(options, ok, options.flatMap((_, k) => k === ok ? [] : [om(k, message, whyOf(s), whyOf(s), row, { tag: "Beurteilung", rule, next })]));
}

function situationTable(rows: { s: string; ok: number }[], options: string[]): Content {
  return {
    t: "table", head: [["Zuordnung"], ["Beurteilung"]],
    rows: rows.map((r, i) => [[r.s], [judgeSelect(options, r.ok, r.s, i + 1, "Prüfe an dieser Zuordnung: Gehört zum Doppelten das Doppelte, und gehört zu 0 der Wert 0?", "Proportional heißt: Zum Doppelten gehört das Doppelte und zu 0 der Wert 0.", "Stell dir den doppelten Ausgangswert vor: Was passiert mit dem zugeordneten Wert?")]]),
  };
}

function situationBeurteilen(level: Level, rng: Rng): Draft {
  const trap = SIT_TRAP;
  let rows: { s: string; p: boolean }[];
  const nP = randInt(rng, 2, 3);
  if (level === 1) rows = [...shuffle(rng, SIT_PROP).slice(0, nP).map((s) => ({ s, p: true })), ...shuffle(rng, SIT_CLEAR_NOT).slice(0, 5 - nP).map((s) => ({ s, p: false }))];
  else if (level === 2) rows = [...shuffle(rng, SIT_PROP).slice(0, nP - 1).map((s) => ({ s, p: true })), ...shuffle(rng, SIT_MORE_NOT).slice(0, 6 - nP).map((s) => ({ s, p: false }))];
  else {
    const st = shuffle(rng, STATEMENTS).slice(0, 4);
    if (rng() < 0.5) {
      const opts = ["stimmt", "stimmt nicht"];
      return {
        steps: [step(
          "Stimmen die Aussagen?",
          [{ t: "table", head: [["Aussage"], ["Beurteilung"]], rows: st.map((r, i) => [[r.s], [judgeSelect(opts, r.p ? 0 : 1, r.s, i + 1, "Prüfe die Aussage an einem Beispiel: Brötchenpreis (proportional) oder Taxi mit Grundgebühr (nicht proportional).", "Proportional heißt: y = k · x, also gleiche Quotienten, zum Doppelten das Doppelte, zu 0 der Wert 0.", "Suche ein Beispiel, an dem du die Aussage ausprobieren kannst.")]]) }],
          "Prüfe jede Aussage an einem Beispiel: Brötchenpreis oder Taxi mit Grundgebühr. Welches Beispiel passt?",
          st.map((r) => `${r.p ? "stimmt" : "stimmt nicht"}: ${r.s}`).join(" "),
          [
            W("Prüfregel", "Bei einer proportionalen Zuordnung gilt y = k · x: gleiche Quotienten, zum Doppelten das Doppelte, zu 0 der Wert 0. Jede Aussage wird daran geprüft."),
            ...st.map((r, i) => W(`Aussage ${i + 1}`, whyOf(r.s), `→ ${r.p ? "stimmt" : "stimmt nicht"}`)),
          ],
        )],
        context: "aussagen",
      };
    }
    rows = [...shuffle(rng, trap).slice(0, 3), ...shuffle(rng, [...SIT_MORE_NOT.map((s) => ({ s, p: false })), ...SIT_PROP.map((s) => ({ s, p: true }))]).slice(0, 2)];
  }
  rows = shuffle(rng, rows);
  return {
    steps: [step(
      "Ist die Zuordnung proportional? Wähle aus.",
      [situationTable(rows.map((r) => ({ s: r.s, ok: r.p ? 0 : 1 })), PROP_YESNO)],
      "Frage dich: Gehört zum Doppelten wirklich das Doppelte? Und gehört zu 0 der Wert 0?",
      rows.map((r) => `${r.s}: ${r.p ? "proportional" : "nicht proportional"}`).join(" · "),
      [
        W("Prüfregel", "Proportional ist eine Zuordnung, wenn zum Doppelten das Doppelte gehört und zu 0 der Wert 0."),
        ...rows.map((r, i) => W(labelOf(r.s, i), whyOf(r.s), `→ ${r.p ? "proportional" : "nicht proportional"}`)),
      ],
    )],
    context: `situation L${level}`,
  };
}

// dreisatz-direkt-schema -----------------------------------------------------

const valT = (v: number, fmt: (v: number) => string = f) => ({ v, show: "text" as const, fmt });
const valG = (v: number, mistakes: Mistake[] = [], dec = true) => ({ v, show: "gap" as const, mistakes, dec });

function direktSchema(level: Level, rng: Rng): Draft {
  const n = name(rng);
  if (level < 3) {
    // Stufe 1: ganzzahliger Wert für 1 · Stufe 2: auch Kommazahlen
    const c = pick(rng, PROP.filter((p) => (level === 1 ? p.ks.some(isInt) : p.id !== "benzin")));
    const k = pick(rng, level === 1 ? c.ks.filter(isInt) : c.ks);
    const [x1, x2] = shuffle(rng, c.xs.filter((x) => x > 1 && x <= 12)).slice(0, 2);
    if (x2 === undefined) return direktSchema(level, rng);
    const y1 = rnd(k * x1);
    const y2 = rnd(k * x2);
    const yf = (v: number) => yCell(c, v);
    // Beim proportionalen Dreisatz rechnet man rechts genauso wie links – die rechte Operatorspalte entfällt.
    const rows: SchemaRow[] = [
      { left: null, x: valT(x1), y: valT(y1, yf), right: null },
      { left: { op: ":", n: x1, show: "text" }, x: valT(1), y: valG(k, [m(rnd(y1 * x1), "Von oben nach unten wird geteilt – rechts genauso wie links.")]), right: null },
      { left: { op: "·", n: x2, show: "text" }, x: valT(x2), y: valG(y2, [m(rnd(k + x2), "Malnehmen, nicht addieren."), m(rnd((y1 * x1) / x2), "Das wäre antiproportional gerechnet. Hier gilt: mehr → mehr."), m(rnd(y1 + x2 - x1), "Nicht addieren – rechne mit dem Wert für 1.")]), right: null },
    ];
    return {
      intro: [text(c.sent(c.xU(x1), yText(c, y1), n) + " " + c.askY(c.xU(x2), n))],
      steps: [{ ...step(
        level === 1 ? "Fülle die Dreisatz-Tabelle aus: erst den Wert für 1, dann den gesuchten Wert." : "Fülle die Dreisatz-Tabelle aus.",
        [schema(c.xHead, c.yHead, rows)],
        `Erst auf 1 ${c.one} zurückrechnen (teilen), dann auf ${c.xU(x2)} hochrechnen (malnehmen). In der rechten Spalte rechnest du genauso wie links.`,
        `Erst auf 1 ${c.one} zurückrechnen: ${yCell(c, y1)} : ${x1} = ${yCell(c, k)}. Dann hochrechnen: ${yCell(c, k)} · ${x2} = ${yCell(c, y2)}.`,
        [
          W("Auf 1 zurückrechnen", `Links geht es von ${x1} auf 1 durch Teilen durch ${x1}. Rechts wird genauso gerechnet.`, `${yText(c, y1)} : ${x1} = ${yText(c, k)}`),
          { ...W(`Auf ${x2} hochrechnen`, `Links geht es von 1 auf ${x2} durch Malnehmen mit ${x2}. Rechts wird genauso gerechnet.`, `${yText(c, k)} · ${x2} = ${yText(c, y2)}`), show: [schemaShow(c.xHead, c.yHead, [f(x1), "1", f(x2)], [yCell(c, y1), yCell(c, k), yCell(c, y2)], [{ op: ":", n: x1 }, { op: "·", n: x2 }], [x1, 1, x2])] },
        ],
      ), hintRetry: `Rechne ${yCell(c, y1)} : ${x1}, das ist der Wert für 1. Danach nimmst du diesen Wert mit ${x2} mal.` }],
      context: "schema: " + c.id,
    };
  }
  // Stufe 3: gesucht ist der Ausgangswert – über einen passenden Zwischenwert
  const c = pick(rng, [
    { id: "steine", intro: (a: string, b: string) => `${a} Pflastersteine wiegen zusammen ${b}.`, ask: (b: string) => `Wie viele Steine wiegen zusammen ${b}?`, left: "Masse (kg)", right: "Anzahl Steine", per: [6, 10, 9, 8], perY: [2, 4, 3, 2], unit: "kg", yUnit: "Steine", yWord: "Steine" },
    { id: "hefte", intro: (a: string, b: string) => `${a} Hefte kosten ${b}.`, ask: (b: string) => `Wie viele Hefte bekommt man für ${b}?`, left: "Preis (€)", right: "Anzahl Hefte", per: [1.8, 2.4, 3.6], perY: [2, 3, 4], unit: "€", yUnit: "Hefte", yWord: "Hefte" },
    { id: "papier", intro: (a: string, b: string) => `${a} Blatt Papier wiegen ${b}.`, ask: (b: string) => `Wie viele Blatt wiegen ${b}?`, left: "Masse (g)", right: "Anzahl Blatt", per: [50, 100, 25], perY: [10, 20, 5], unit: "g", yUnit: "Blatt", yWord: "Blatt" },
    { id: "saft", intro: (a: string, b: string) => `${a} Flaschen Saft enthalten zusammen ${b}.`, ask: (b: string) => `Wie viele Flaschen braucht man für ${b}?`, left: "Saft (ℓ)", right: "Flaschen", per: [1.5, 2, 3], perY: [2, 4, 4], unit: "ℓ", yUnit: "Flaschen", yWord: "Flaschen" },
    { id: "münzen", intro: (a: string, b: string) => `${a} Münzen wiegen zusammen ${b}.`, ask: (b: string) => `Wie viele Münzen wiegen ${b}?`, left: "Masse (g)", right: "Anzahl Münzen", per: [15, 30, 45], perY: [2, 4, 6], unit: "g", yUnit: "Münzen", yWord: "Münzen" },
  ]);
  const i = randInt(rng, 0, c.per.length - 1);
  const mh = c.per[i];
  const nh = c.perY[i];
  const [a, b] = shuffle(rng, [2, 3, 4, 5, 7]).slice(0, 2);
  const m1 = rnd(a * mh), n1 = a * nh, mt = rnd(b * mh), nt = b * nh;
  const mTxt = (v: number) => (c.unit === "€" ? eur2(v) : `${f(v)} ${c.unit}`);
  const mCell = (v: number) => (c.unit === "€" ? money(v) : f(v));
  const midMist = [m(n1 * a, "Links wird geteilt – rechts auch.")];
  const endMist = [m(rnd(n1 * b), `Erst auf ${mCell(mh)} ${c.unit} zurückrechnen, dann hochrechnen.`)];
  // frühere Fassung (Zwischenwert links vorgegeben) – nur noch für den Fingerabdruck
  const before = schema(c.left, c.right, [
    { left: null, x: valT(m1, mCell), y: valT(n1), right: null },
    { left: { op: ":", n: a, show: "numgap" }, x: valT(mh, mCell), y: valG(nh, midMist, false), right: null },
    { left: { op: "·", n: b, show: "numgap" }, x: valT(mt, mCell), y: valG(nt, endMist, false), right: null },
  ]);
  // Das Kind wählt den Zwischenwert selbst (über 1, über den Musterwert …) oder rechnet direkt (mittlere Zeile leer)
  const rows: SchemaRow[] = [
    { left: null, x: valT(m1, mCell), y: valT(n1), right: null },
    { left: { op: ":", n: a, show: "free" }, x: { v: mh, show: "gap", dec: true, money: c.unit === "€" }, y: valG(nh, midMist, true), right: null },
    { left: { op: "·", n: b, show: "free" }, x: valT(mt, mCell), y: valG(nt, endMist, false), right: null },
  ];
  const q = mt / m1;
  const direct = decOk(q, 2) ? `${mCell(m1)} · ${f(q)} = ${mCell(mt)} und ${n1} · ${f(q)} = ${nt}` : null;
  return {
    intro: [text(`${c.intro(f(n1), mTxt(m1))} ${c.ask(mTxt(mt))}`)],
    steps: [{
      ...step(
        "Fülle die Dreisatz-Tabelle aus. Wähle deinen Zwischenwert selbst – oder lass die mittlere Zeile leer und rechne direkt. Rechts rechnest du genauso wie links.",
        [schemaChain(c.left, c.right, rows, { free: [1] }, before)],
        `Suche einen Zwischenwert, der in ${mCell(m1)} und in ${mCell(mt)} ohne Rest aufgeht. Rechts rechnest du genauso.`,
        `${mCell(m1)} : ${a} = ${mCell(mh)} und ${n1} : ${a} = ${nh}; ${mCell(mh)} · ${b} = ${mCell(mt)} und ${nh} · ${b} = ${nt} ${c.yWord}`,
        [
          W("Zum Zwischenwert", `Links ist von ${mCell(m1)} auf ${mCell(mh)} durch ${a} geteilt worden. Rechts wird genauso gerechnet.`, `${n1} ${c.yUnit} : ${a} = ${nh} ${c.yUnit}`),
          { ...W("Zum Zielwert", `Links wird von ${mCell(mh)} auf ${mCell(mt)} mit ${b} malgenommen. Rechts wird genauso gerechnet.`, `${nh} ${c.yUnit} · ${b} = ${nt} ${c.yUnit}`), show: [schemaShow(c.left, c.right, [mCell(m1), mCell(mh), mCell(mt)], [f(n1), f(nh), f(nt)], [{ op: ":", n: a }, { op: "·", n: b }], [m1, mh, mt])] },
          direct
            ? W("Andere Wege", `Jeder andere Zwischenwert ist auch richtig, wenn du links und rechts dasselbe rechnest. Oder direkt in einem Schritt: ${mCell(mt)} ist das ${f(q)}-Fache von ${mCell(m1)}.`, direct)
            : W("Andere Wege", "Jeder andere Zwischenwert ist auch richtig, wenn du links und rechts dasselbe rechnest – zum Beispiel über 1."),
        ],
      ),
      hintRetry: `Links teilst du ${mCell(m1)} durch ${a}, rechts rechnest du dieselbe Division: ${f(n1)} : ${a}.`,
      keyInstruction: "Fülle die Dreisatz-Tabelle aus. Der Zwischenwert links ist schon vorgegeben, rechts rechnest du genauso.",
    }],
    context: "schema rückwärts: " + c.id,
  };
}

// dreisatz-direkt-berechnen --------------------------------------------------

const RECIPES = [
  { id: "muffins", what: "Muffins", base: [12], ing: [["Mehl", "g", 250], ["Zucker", "g", 150], ["Butter", "g", 100], ["Eier", "", 2], ["Milch", "ml", 200]] as [string, string, number][] },
  { id: "waffeln", what: "Waffeln", base: [8, 10], ing: [["Mehl", "g", 200], ["Zucker", "g", 60], ["Butter", "g", 100], ["Eier", "", 2], ["Milch", "ml", 300]] as [string, string, number][] },
  { id: "pfannkuchen", what: "Pfannkuchen", base: [6, 8], ing: [["Mehl", "g", 300], ["Eier", "", 4], ["Milch", "ml", 500], ["Salz", "Prisen", 2]] as [string, string, number][] },
  { id: "kekse", what: "Kekse", base: [20, 30], ing: [["Mehl", "g", 300], ["Zucker", "g", 100], ["Butter", "g", 200], ["Eier", "", 2]] as [string, string, number][] },
];

/** Lösungsweg Rezept: Dreisatz-Tabelle mit der ersten Zutat (Faktor bzw. über den gemeinsamen Teiler), dann alle Zutaten genauso */
function recipeWorked(r: (typeof RECIPES)[number], base: number, target: number): WorkedLine[] {
  const [z0, u0, a0] = r.ing[0];
  const amt = (a: number, u: string) => `${f(a)}${u ? " " + u : ""}`;
  const head = `${z0}${u0 ? ` (${u0})` : ""}`;
  const q = target / base;
  const t = gcd(base, target);
  const way: { op: Op; n: number }[] = isInt(q) ? [{ op: "·", n: q }] : isInt(1 / q) ? [{ op: ":", n: 1 / q }] : [{ op: ":", n: base / t }, { op: "·", n: target / t }];
  const xs = way.length === 1 ? [base, target] : [base, t, target];
  const calcOf = (a: number) => (way.length === 1 ? `${a} ${way[0].op} ${way[0].n}` : `${a} : ${base / t} · ${target / t}`);
  return [
    {
      title: "Dreisatz-Tabelle",
      text: way.length === 1
        ? `${target} ${r.what} sind ${way[0].op === "·" ? `${f(q)}-mal so viele` : "halb so viele"} wie ${base}. Rechts rechnest du genauso wie links – hier für ${z0}.`
        : `Rechne über ${t} ${r.what} (${t} passt in ${base} und in ${target}): erst : ${base / t}, dann · ${target / t}. Rechts rechnest du genauso wie links – hier für ${z0}.`,
      show: [schemaShow(`Anzahl ${r.what}`, head, xs.map(f), xs.map((x) => f((a0 * x) / base)), way, xs)],
    },
    W("Alle Zutaten genauso", "Jede Zutat wird mit denselben Rechenschritten umgerechnet.", ...r.ing.map(([z, u, a]) => `${z}: ${calcOf(a)} = ${amt((a * target) / base, u)}`)),
  ];
}

function direktBerechnen(level: Level, rng: Rng): Draft {
  const n = name(rng);
  if (level === 3 && rng() < 0.5) {
    const r = pick(rng, RECIPES);
    const base = pick(rng, r.base);
    const target = pick(rng, [base / 2, base * 1.5, base * 2.5, base * 3].filter((t) => isInt(t) && r.ing.every(([, u, a]) => isInt((a * t) / base) && !(u === "Prisen" && (a * t) / base === 1))));
    if (target === undefined) return direktBerechnen(level, rng);
    const q = target / base;
    return {
      intro: [text(`Ein Rezept für ${base} ${r.what}:`), { t: "table", head: [["Zutat"], ["Menge"]], rows: r.ing.map(([z, u, a]) => [[z], [`${a}${u ? " " + u : ""}`]]) }],
      steps: [{ ...step(
        `${n} möchte ${target} ${r.what} backen. Wie viel braucht ${n} von jeder Zutat?`,
        [{ t: "table", head: [["Zutat"], [`für ${target} ${r.what}`]], rows: r.ing.map(([z, u, a]): Inline[][] => [[z], [g((a * target) / base, [m(a + target - base, "Nicht addieren – alle Mengen werden mit demselben Faktor vervielfacht.")]), u ? " " + u : ""]]) }],
        `Wievielmal so viele ${r.what} sind ${target} im Vergleich zu ${base}?` + (gcd(base, target) !== target && gcd(base, target) !== base ? ` Oder: Wie viel braucht man für ${gcd(base, target)} ${r.what}?` : ""),
        `${target} : ${base} = ${f(q)}; ` + r.ing.map(([z, u, a]) => `${z}: ${a} · ${f(q)} = ${f((a * target) / base)}${u ? " " + u : ""}`).join("; "),
        recipeWorked(r, base, target),
      ), hintRetry: `Teile ${target} durch ${base} = ${f(q)}. Nimm jede Menge aus der Tabelle mit diesem Faktor mal.` }],
      context: "rezept: " + r.id,
    };
  }
  // Stufe 1: glatte Werte (ganzzahliger Wert für 1 oder Preis mit höchstens einer Nachkommastelle), Stufe 2: Kommazahlen
  const s1ok = (p: PC, q: number) => isInt(q) || (p.money && decOk(q, 1));
  const c = pick(rng, level === 2 ? PROP.filter((p) => p.ks.some((k) => !isInt(k))) : level === 1 ? PROP.filter((p) => p.id !== "benzin" && p.ks.some((q) => s1ok(p, q))) : PROP);
  const k = pick(rng, level === 2 ? c.ks.filter((q) => !isInt(q)) : level === 1 ? c.ks.filter((q) => s1ok(c, q)) : c.ks);
  const small = c.xs.filter((x) => x <= (level === 1 ? 6 : 12));
  let [x1, x2] = shuffle(rng, small.length >= 2 ? small : c.xs).slice(0, 2);
  if (level === 2 && rng() < 0.5) [x1, x2] = [pick(rng, [4, 5, 8, 10]), pick(rng, [3, 7, 9])];
  if (x1 === x2) return direktBerechnen(level, rng);
  const y1 = rnd(k * x1);
  const y2 = rnd(k * x2);
  const backwards = level === 3;
  const mist = [m(k, `Das ist der Wert für 1 ${c.one}. Rechne noch hoch.`), m(rnd(y1 + (x2 - x1)), "Nicht addieren – rechne über den Wert für 1."), m(rnd(y1 * x2), `Erst durch ${f(x1)} teilen, dann malnehmen.`), m(rnd((y1 * x1) / x2), "So rechnet man bei antiproportionalen Zuordnungen. Hier gilt: mehr → mehr.")];
  if (!backwards) {
    const doubleText = (v: number) => `${yText(c, v)}`;
    const correctD = `Zu ${c.xU(2 * x2)} gehören ${doubleText(2 * y2)}.`;
    const addD = `Zu ${c.xU(2 * x2)} gehören ${doubleText(y2 + x2)}.`;
    const sameD = `Zu ${c.xU(2 * x2)} gehören ${doubleText(y2)}.`;
    return {
      intro: [text(c.sent(c.xU(x1), yText(c, y1), n))],
      steps: [
        { ...step(c.askY(c.xU(x2), n), [text(g(y2, mist, { dec: c.money || !isInt(y2) || level > 1 }), ` ${c.yUnit}`)], `Wie viel gehört zu 1 ${c.one}? Rechne dann auf ${c.xU(x2)} hoch.`, `${yCell(c, y1)} : ${f(x1)} = ${yCell(c, k)}; ${yCell(c, k)} · ${f(x2)} = ${yCell(c, y2)} ${c.yUnit}`, [
          { title: "Dreisatz-Tabelle", text: `Erst auf 1 ${c.one} zurückrechnen, dann auf ${c.xU(x2)} hochrechnen. Rechts rechnest du genauso wie links.`, show: [schemaShow(c.xHead, c.yHead, [f(x1), "1", f(x2)], [yCell(c, y1), yCell(c, k), yCell(c, y2)], [{ op: ":", n: x1 }, { op: "·", n: x2 }], [x1, 1, x2])] },
          W("Auf 1 zurückrechnen", `Teile durch ${f(x1)}: So viel gehört zu 1 ${c.one}.`, `${yText(c, y1)} : ${f(x1)} = ${yText(c, k)}`),
          W(`Auf ${c.xU(x2)} hochrechnen`, `Nimm mit ${f(x2)} mal.`, `${yText(c, k)} · ${f(x2)} = ${yText(c, y2)}`),
        ]), hintRetry: `Rechne zuerst ${yCell(c, y1)} : ${f(x1)} = ${yCell(c, k)}. Mit diesem Wert für 1 rechnest du dann ${c.xU(x2)} hoch.` },
        step(
          `Für ${c.xU(x2)} gilt ${yText(c, y2)}. Was gilt dann für die doppelte Menge?`,
          [(() => {
            const node = choice(rng, [correctD], [addD, sameD]) as Extract<Content, { t: "choice" }>;
            node.mistakes = node.options.flatMap((o, j) => o === correctD ? [] : [om(
              j,
              "Überlege: Wenn die Ausgangsmenge doppelt so groß ist – wird der zugeordnete Wert dann auch doppelt so groß?",
              o === sameD ? `Der zugeordnete Wert bleibt nicht gleich. Bei proportionalen Zuordnungen gehört zum Doppelten das Doppelte: ${correctD}` : `Nicht addieren: Bei proportionalen Zuordnungen wird der zugeordnete Wert mit demselben Faktor vervielfacht. ${correctD}`,
              o === sameD ? "Zum Doppelten gehört ein größerer Wert." : "Zum Doppelten gehört das Doppelte.",
              1,
              { tag: "Nicht verdoppelt", rule: "Bei proportionalen Zuordnungen gehört zum Doppelten das Doppelte.", next: "Verdopple die Ausgangsmenge und verdopple auch den zugeordneten Wert." },
            )]);
            return node;
          })()],
          `Die Menge wird doppelt so groß. Was passiert dann mit ${yText(c, y2)}?`,
          correctD,
          [
            { ...W("Doppelte Menge", `Die doppelte Menge ist ${c.xU(2 * x2)}. Dazu gehört der doppelte Wert.`, correctD), show: [schemaShow(c.xHead, c.yHead, [f(x2), f(2 * x2)], [yCell(c, y2), yCell(c, 2 * y2)], [{ op: "·", n: 2 }], [x2, 2 * x2])] },
            W("Begründung", "Proportional heißt: Zu jeder Menge gehört das Gleichvielfache.", correctD),
          ],
        ),
      ],
      context: "dreisatz: " + c.id,
    };
  }
  return {
    intro: [text(c.sent(c.xU(x1), yText(c, y1), n))],
    steps: [{ ...step(c.askX(yText(c, y2), n), [text(g(x2, [m(rnd(y2 * k), `Teile ${f(y2)} durch den Wert für 1 ${c.one} – nicht malnehmen.`), m(rnd(x1 + y2 - y1), "Nicht addieren – rechne über den Wert für 1.")], { dec: true }), ` ${c.xUnit}`)], `Wie viel gehört zu 1 ${c.one}? Wie oft passt das in ${yText(c, y2)}?`, `${yCell(c, y1)} : ${f(x1)} = ${yCell(c, k)}; ${yCell(c, y2)} : ${yCell(c, k)} = ${f(x2)} ${c.xUnit}`, [
      { title: "Dreisatz-Tabelle", text: `Erst auf 1 ${c.one} zurückrechnen. Dann: Wievielmal so viel wie der Wert für 1 ${c.one} ist ${yText(c, y2)}? Links und rechts wird genauso gerechnet.`, show: [schemaShow(c.xHead, c.yHead, [f(x1), "1", f(x2)], [yCell(c, y1), yCell(c, k), yCell(c, y2)], [{ op: ":", n: x1 }, { op: "·", n: x2 }], [x1, 1, x2])] },
      W("Auf 1 zurückrechnen", `Teile durch ${f(x1)}: So viel gehört zu 1 ${c.one}.`, `${yText(c, y1)} : ${f(x1)} = ${yText(c, k)}`),
      W("Wievielmal so viel?", `${yText(c, y2)} ist ${f(x2)}-mal so viel wie ${yText(c, k)}. Also nimmst du auch links mit ${f(x2)} mal.`, `${yCell(c, y2)} : ${yCell(c, k)} = ${f(x2)}`, `1 ${c.one} · ${f(x2)} = ${c.xU(x2)}`),
    ]), hintRetry: `Rechne zuerst ${yCell(c, y1)} : ${f(x1)} = ${yCell(c, k)}. Dann teilst du ${yText(c, y2)} durch diesen Wert für 1.` }],
    context: "dreisatz rückwärts: " + c.id,
  };
}

// dreisatz-hilfswert ---------------------------------------------------------

interface HelpCtx { id: string; sent: (x: string, y: string) => string; ask: (x: string) => string; left: string; right: string; money: boolean; rates: number[]; gds: number[]; big: boolean; dec: boolean }

const HELP_CTX: HelpCtx[] = [
  { id: "käse", sent: (x, y) => `${x} g Käse kosten ${y}.`, ask: (x) => `Wie viel kosten ${x} g?`, left: "Käse (g)", right: "Preis (€)", money: true, rates: [0.012, 0.014, 0.016, 0.018], gds: [50, 100], big: true, dec: false },
  { id: "papier", sent: (x, y) => `${x} Blatt Papier wiegen ${y} g.`, ask: (x) => `Wie viel wiegen ${x} Blatt?`, left: "Anzahl Blatt", right: "Masse (g)", money: false, rates: [5, 4.5], gds: [10, 20, 50], big: true, dec: false },
  { id: "schrauben", sent: (x, y) => `${x} Schrauben wiegen ${y} g.`, ask: (x) => `Wie viel wiegen ${x} Schrauben?`, left: "Schrauben", right: "Masse (g)", money: false, rates: [3, 4, 6], gds: [5, 10, 20, 25], big: true, dec: false },
  { id: "zug", sent: (x, y) => `Ein Zug fährt in ${x} Minuten ${y} km.`, ask: (x) => `Wie weit fährt er in ${x} Minuten?`, left: "Zeit (min)", right: "Strecke (km)", money: false, rates: [1.5, 2], gds: [5, 10, 15, 20], big: false, dec: false },
  { id: "brötchen", sent: (x, y) => `${x} Brötchen kosten ${y}.`, ask: (x) => `Wie viel kosten ${x} Brötchen?`, left: "Brötchen", right: "Preis (€)", money: true, rates: [0.4, 0.45, 0.5], gds: [2, 3, 4, 5], big: false, dec: false },
  { id: "saft", sent: (x, y) => `${x} Packungen Saft kosten ${y}.`, ask: (x) => `Wie viel kosten ${x} Packungen?`, left: "Packungen", right: "Preis (€)", money: true, rates: [1.2, 1.3, 1.6], gds: [2, 3, 4], big: false, dec: false },
  { id: "käse-kg", sent: (x, y) => `${x} kg Käse kosten ${y}.`, ask: (x) => `Wie viel kosten ${x} kg?`, left: "Käse (kg)", right: "Preis (€)", money: true, rates: [14, 16, 18, 22], gds: [0.1, 0.2], big: false, dec: true },
  { id: "stoff", sent: (x, y) => `${x} m Stoff kosten ${y}.`, ask: (x) => `Wie viel kosten ${x} m?`, left: "Stoff (m)", right: "Preis (€)", money: true, rates: [8, 12, 16], gds: [0.1, 0.25, 0.5], big: false, dec: true },
  { id: "saft-l", sent: (x, y) => `${x} ℓ Saft kosten ${y}.`, ask: (x) => `Wie viel kosten ${x} ℓ?`, left: "Saft (ℓ)", right: "Preis (€)", money: true, rates: [1.2, 1.6, 2], gds: [0.1, 0.25, 0.5], big: false, dec: true },
  { id: "leiste", sent: (x, y) => `${x} m einer Holzleiste wiegen ${y} g.`, ask: (x) => `Wie viel wiegen ${x} m?`, left: "Länge (m)", right: "Masse (g)", money: false, rates: [300, 400, 500], gds: [0.1, 0.2, 0.5], big: false, dec: true },
];

function hilfswert(level: Level, rng: Rng): Draft {
  const deci = level === 3 && rng() < 0.5;
  const c = pick(rng, HELP_CTX.filter((h) => (level === 3 ? (deci ? h.dec : h.big) : !h.dec)));
  const cell = (v: number) => (c.money ? money(v) : f(v));
  const txt = (v: number) => (c.money ? eur2(v) : f(v));
  const headUnit = (h: string) => h.match(/\(([^)]+)\)/)?.[1];
  const lu = headUnit(c.left), ru = headUnit(c.right);
  const lt = (v: number) => (lu ? `${f(v)} ${lu}` : f(v));
  const rt = (v: number) => (c.money ? eur2(v) : ru ? `${f(v)} ${ru}` : f(v));
  const rate = pick(rng, c.rates);
  if (level === 1) {
    const unit = pick(rng, c.gds);
    const fac = pick(rng, [2, 2, 3, 4, 5, 10]);
    const down = rng() < 0.5;
    const j = pick(rng, [1, 2, 3]);
    const x1 = down ? unit * j * fac : unit * j;
    const x2 = down ? unit * j : unit * j * fac;
    const y1 = rnd(rate * x1);
    const y2 = rnd(rate * x2);
    const op: Op = down ? ":" : "·";
    const whyOptions = [
      `Weil ${f(x1)} mit ${op} ${fac} direkt auf ${f(x2)} führt: Rechts rechnet man mit demselben Faktor.`,
      "Weil man den Wert für 1 hier nicht ausrechnen kann.",
      "Weil man rechts immer das Gegenteil von links rechnen muss.",
    ];
    return {
      intro: [text(`${c.sent(f(x1), txt(y1))} ${c.ask(f(x2))}`)],
      steps: [
        { ...step(
          "Rechne geschickt in einem Schritt, ohne den Umweg über 1. Fülle die Tabelle aus.",
          [schema(c.left, c.right, [
            { left: null, x: valT(x1), y: valT(y1, cell), right: null },
            { left: { op, n: fac, show: "gap", policy: "same" }, x: valT(x2), y: valG(y2, [m(down ? rnd(y1 * fac) : rnd(y1 / fac), "Rechts rechnest du dasselbe wie links."), m(down ? rnd(y1 - fac) : rnd(y1 + fac), "Nicht addieren oder subtrahieren – rechne mit demselben Faktor wie links.")]), right: null },
          ])],
          `Wie kommst du links von ${f(x1)} direkt zu ${f(x2)}? Rechts rechnest du genauso.`,
          `${f(x1)} ${op} ${fac} = ${f(x2)}, also ${cell(y1)} ${op} ${fac} = ${cell(y2)}`,
          [
            W("Links rechnen", `Von ${f(x1)} kommst du mit ${op} ${fac} direkt auf ${f(x2)}.`, `${lt(x1)} ${op} ${fac} = ${lt(x2)}`),
            { ...W("Rechts genauso", `Rechts rechnest du dasselbe: ${op} ${fac}.`, `${rt(y1)} ${op} ${fac} = ${rt(y2)}`), show: [schemaShow(c.left, c.right, [f(x1), f(x2)], [cell(y1), cell(y2)], [{ op, n: fac }], [x1, x2])] },
          ],
        ), hintRetry: down
          ? `Rechne ${f(x1)} : ${f(x2)}. Mit demselben Faktor teilst du auch ${cell(y1)}.`
          : `Rechne ${f(x2)} : ${f(x1)}. Mit demselben Faktor nimmst du ${cell(y1)} mal.` },
        step(
          `Warum reicht hier ein einziger Rechenschritt – ohne den Umweg über 1?`,
          [(() => {
            const node = choice(rng, [whyOptions[0]], whyOptions.slice(1)) as Extract<Content, { t: "choice" }>;
            node.mistakes = node.options.flatMap((o, k) => o === whyOptions[0] ? [] : [om(
              k,
              "Überlege, in welchem Verhältnis die beiden linken Werte zueinander stehen.",
              `„${o}“ beschreibt den Grund nicht. ${f(x1)} und ${f(x2)} sind über den Faktor ${fac} verbunden – deshalb kann man rechts denselben Faktor verwenden.`,
              `Der Faktor ${fac} verbindet die beiden Werte.`,
              1,
              { tag: "Grund verfehlt", rule: "Reicht ein Faktor von einem Ausgangswert direkt zum anderen, braucht man den Zwischenschritt über 1 nicht.", next: "Prüfe, mit welcher Zahl du den einen linken Wert multiplizierst oder teilst, um den anderen zu erhalten." },
            )]);
            return node;
          })()],
          `Vergleiche ${f(x1)} und ${f(x2)}: Wievielmal so groß ist der zweite?`,
          `${f(x2)} ist über den Faktor ${fac} mit ${f(x1)} verbunden – rechts wird derselbe Faktor verwendet.`,
          [
            W("Faktor erkennen", `${f(x1)} und ${f(x2)} hängen über den Faktor ${fac} zusammen.`),
            W("Vorteil", "Weil der Faktor direkt passt, kann man rechts in einem Schritt rechnen und den Umweg über 1 sparen."),
          ],
        ),
      ],
      context: "hilfswert: " + c.id,
    };
  }
  let gd: number, a: number, b: number;
  if (level === 2) {
    gd = pick(rng, c.gds);
    [a, b] = pick(rng, [[2, 7], [3, 7], [2, 5], [4, 7], [3, 5], [5, 7], [4, 9], [2, 9], [3, 8], [5, 8], [3, 4], [5, 6]]);
  } else if (deci) {
    gd = pick(rng, c.gds);
    [a, b] = pick(rng, [[3, 8], [3, 7], [9, 4], [3, 5], [7, 3], [6, 5]]);
  } else {
    gd = pick(rng, [15, 25, 35, 45, 85, 12].filter((v) => isInt(rnd(v * rate * 100))));
    [a, b] = pick(rng, [[10, 7], [10, 3], [4, 9], [6, 5], [8, 3], [3, 10]]);
  }
  if (rng() < 0.5) [a, b] = [b, a];
  const yh = rnd(rate * gd);
  const x1 = rnd(a * gd), x2 = rnd(b * gd), y1 = rnd(a * yh), y2 = rnd(b * yh);
  const decoys = [1, rnd(Math.abs(x2 - x1)), rnd(gd * 2), rnd(x1 / 2), rnd(gd / 2)].filter((v) => v > 0 && Math.abs(v - gd) > 1e-9);
  const opts = [f(gd), ...shuffle(rng, [...new Set(decoys.map(f))].filter((d) => d !== f(gd))).slice(0, 3)];
  const shuffled = shuffle(rng, opts);
  const optMistakes = shuffled.flatMap((label, k) => {
    if (label === f(gd)) return [];
    const d = Number(label.replace(",", "."));
    const doesNotFit = !isInt(rnd(x1 / d)) || !isInt(rnd(x2 / d));
    const bad = !isInt(rnd(x1 / d)) ? x1 : x2;
    return [om(
      k,
      "Prüfe: Passt dieser Zwischenwert ohne Rest in beide Zahlen – und gibt es einen noch größeren?",
      doesNotFit ? `${f(bad)} geteilt durch ${label} ergibt keine natürliche Zahl, das geht nicht ohne Rest auf. Der Zwischenwert muss beide Zahlen ohne Rest teilen.` : `${label} teilt beide Zahlen ohne Rest, aber es gibt einen größeren gemeinsamen Teiler. Mit ihm braucht man weniger Rechenschritte.`,
      doesNotFit ? `${f(bad)} : ${label} geht nicht ohne Rest auf.` : `${label} teilt beide Zahlen, aber ein größerer Teiler ist geschickter.`,
      doesNotFit ? 0 : 1,
      { tag: doesNotFit ? "Kein gemeinsamer Teiler" : "Nicht der größte", rule: "Ein geschickter Zwischenwert teilt beide Zahlen ohne Rest und ist möglichst groß.", next: "Teile beide Zahlen durch den Zwischenwert und prüfe, ob es ohne Rest aufgeht." },
    )];
  });
  return {
    intro: [text(`${c.sent(f(x1), txt(y1))} ${c.ask(f(x2))}`)],
    steps: [
      step(
        `Über welchen Zwischenwert rechnest du von ${f(x1)} nach ${f(x2)} am geschicktesten?`,
        [{ t: "choice", options: shuffled, answer: [shuffled.indexOf(f(gd))], mistakes: optMistakes }],
        `Geschickt ist der größte Wert, durch den man ${f(x1)} und ${f(x2)} ohne Rest teilen kann.`,
        `${f(x1)} = ${a} · ${f(gd)} und ${f(x2)} = ${b} · ${f(gd)} – über ${f(gd)} rechnet es sich am leichtesten.`,
        [
          W("Beide Zahlen zerlegen", `Ein geschickter Zwischenwert passt in ${f(x1)} und in ${f(x2)} ohne Rest.`, `${f(x1)} = ${a} · ${f(gd)}`, `${f(x2)} = ${b} · ${f(gd)}`),
          W("Größten wählen", `${f(gd)} ist der größte Wert, der in beide Zahlen ohne Rest passt. Darüber rechnet es sich am leichtesten.`),
        ],
      ),
      { ...step(
        "Fülle die Dreisatz-Tabelle über den Zwischenwert aus. Rechts rechnest du genauso wie links.",
        [schema(c.left, c.right, [
          { left: null, x: valT(x1), y: valT(y1, cell), right: null },
          { left: { op: ":", n: a, show: "numgap" }, x: valT(gd), y: valG(yh, [m(rnd(y1 * a), "Links wird geteilt – rechts auch.")]), right: null },
          { left: { op: "·", n: b, show: "numgap" }, x: valT(x2), y: valG(y2, [m(rnd(yh + b), "Malnehmen, nicht addieren.")]), right: null },
        ])],
        `Mit welcher Zahl kommst du von ${f(x1)} auf ${f(gd)}? Und von ${f(gd)} auf ${f(x2)}?`,
        `: ${a} → ${cell(yh)}; · ${b} → ${cell(y2)}`,
        [
          W("Zum Zwischenwert", `Links ist von ${f(x1)} auf ${f(gd)} durch ${a} geteilt worden. Rechts wird genauso gerechnet.`, `${rt(y1)} : ${a} = ${rt(yh)}`),
          { ...W("Zum Zielwert", `Links wird von ${f(gd)} auf ${f(x2)} mit ${b} malgenommen. Rechts wird genauso gerechnet.`, `${rt(yh)} · ${b} = ${rt(y2)}`), show: [schemaShow(c.left, c.right, [f(x1), f(gd), f(x2)], [cell(y1), cell(yh), cell(y2)], [{ op: ":", n: a }, { op: "·", n: b }], [x1, gd, x2])] },
        ],
      ), hintRetry: `Teile ${f(x1)} durch ${f(gd)}. Das Ergebnis ist die Zahl, durch die du auch ${cell(y1)} teilst.` },
    ],
    context: "hilfswert: " + c.id,
  };
}

// dreisatz-preisvergleich ----------------------------------------------------

const PACK_CTX = [
  { id: "joghurt", item: "Becher Joghurt", pl: "Becher", cents: [45, 50, 55, 60] },
  { id: "eier", item: "Eier", pl: "Eier", cents: [25, 30, 35] },
  { id: "saft", item: "Kartons Saft", pl: "Kartons", cents: [110, 120, 130, 150, 190] },
  { id: "batterien", item: "Batterien", pl: "Batterien", cents: [60, 75, 80, 90] },
  { id: "teelichter", item: "Teelichter", pl: "Teelichter", cents: [10, 12, 15] },
  { id: "muffins", item: "Muffins", pl: "Muffins", cents: [80, 90, 120] },
  { id: "stifte", item: "Bleistifte", pl: "Bleistifte", cents: [35, 40, 45, 50] },
  { id: "pudding", item: "Becher Pudding", pl: "Becher", cents: [40, 45, 50, 55] },
];
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

function preisvergleich(level: Level, rng: Rng): Draft {
  const c = pick(rng, PACK_CTX);
  const opt2 = ["Angebot A", "Angebot B", "Beide sind gleich günstig"];
  if (level === 1) {
    const [n1, n2] = pick(rng, [[4, 8], [6, 12], [5, 10], [3, 6], [4, 12], [5, 20]]);
    const p1 = rnd(n1 * pick(rng, c.cents) / 100);
    const r = n2 / n1;
    const p2 = rnd(p1 * r + pick(rng, [-0.4, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.5]));
    const big = rnd(p1 * r);
    const ans = p2 < big ? 1 : p2 > big ? 0 : 2;
    return {
      intro: [text(`Angebot A: ${n1} ${c.item} für ${eur2(p1)}. Angebot B: ${n2} ${c.item} für ${eur2(p2)}.`)],
      steps: [
        { ...step(`Wie viel kosten ${n2} ${c.pl} mit Angebot A?`, [text(mg(big, [m(rnd(p1 + (n2 - n1)), "Nicht addieren – rechne den Packungspreis mal die Anzahl der Packungen."), m(rnd(p1 * n2), "Nicht mit der Anzahl der Stück malnehmen – multipliziere mit der Anzahl der Packungen.")]), " €")], `Wie viele Packungen A brauchst du für ${n2} ${c.pl}?`, `${r} · ${eur2(p1)} = ${eur2(big)}`, [
          W("Packungen zählen", `${n2} ${c.pl} sind das ${r}-Fache von ${n1} ${c.pl}. Man braucht also ${r} Packungen von Angebot A.`),
          { ...W("Preis berechnen", "Anzahl der Packungen mal Preis einer Packung.", `${r} · ${eur2(p1)} = ${eur2(big)}`), show: [schemaShow(`Anzahl ${c.pl}`, "Preis A (€)", [f(n1), f(n2)], [money(p1), money(big)], [{ op: "·", n: r }], [n1, n2])] },
        ]), hintRetry: `Rechne ${n2} : ${n1} = ${f(r)}. So viele Packungen A brauchst du, nimm ${eur2(p1)} mal diese Zahl.` },
        step("Welches Angebot ist günstiger?", [fixedChoiceM(opt2, ans, opt2.flatMap((_, k) => k === ans ? [] : [om(
          k, "Vergleiche die beiden Preise für dieselbe Menge noch einmal genau.",
          `Für ${n2} ${c.pl} kostet Angebot A ${eur2(big)} und Angebot B ${eur2(p2)}. Ob A, B oder beide günstiger sind, entscheidet der Vergleich dieser beiden Zahlen.`,
          `A: ${eur2(big)} und B: ${eur2(p2)} – ${ans === 2 ? "beide Preise sind gleich" : `${eur2(Math.min(big, p2))} < ${eur2(Math.max(big, p2))}`}.`, 1,
          { tag: "Preisvergleich", rule: "Man vergleicht Angebote nur für dieselbe Menge.", next: "Schreibe beide Preise für dieselbe Menge untereinander und vergleiche sie." },
        )]))], `Vergleiche die Preise für ${n2} ${c.pl}.`, `A: ${eur2(big)}, B: ${eur2(p2)} – ${ans === 2 ? "gleich teuer" : opt2[ans] + " ist günstiger"}.`, [
          W("Preise vergleichen", `Für ${n2} ${c.pl} kostet Angebot A ${eur2(big)} und Angebot B ${eur2(p2)}.`, `A: ${eur2(big)} | B: ${eur2(p2)}`),
          W("Urteil", ans === 2 ? "Beide kosten gleich viel." : `${opt2[ans]} ist günstiger, denn ${eur2(Math.min(big, p2))} < ${eur2(Math.max(big, p2))}.`),
        ]),
      ],
      context: "preis: " + c.id,
    };
  }
  if (level === 2) {
    let n1: number, n2: number;
    do { [n1, n2] = shuffle(rng, [4, 6, 8, 9, 10, 12, 15]).slice(0, 2); } while (lcm(n1, n2) > 36 || n1 % n2 === 0 || n2 % n1 === 0);
    const L = lcm(n1, n2);
    const base = pick(rng, c.cents);
    const p1 = rnd((n1 * base) / 100 + pick(rng, [0, 0.1, 0.2]));
    let p2 = rnd((n2 * base) / 100 + pick(rng, [-0.2, -0.1, 0.1, 0.3]));
    if (Math.abs((L / n1) * p1 - (L / n2) * p2) < 1e-9) p2 = rnd(p2 + 0.1);
    const t1 = rnd((L / n1) * p1), t2 = rnd((L / n2) * p2);
    let wrongA = rnd(p1 + (L - n1));
    let wrongB = rnd(p2 + (L - n2));
    if (Math.abs(wrongA - wrongB) < 1e-9 || Math.abs(wrongA - t2) < 1e-9 || Math.abs(wrongB - t1) < 1e-9) {
      wrongA = rnd(p1 + L);
      wrongB = rnd(p2 + L);
    }
    return {
      intro: [text(`Angebot A: ${n1} ${c.item} für ${eur2(p1)}. Angebot B: ${n2} ${c.item} für ${eur2(p2)}.`)],
      steps: [
        { ...step(`Rechne beide Angebote auf ${L} ${c.pl} um.`, [text(`A: ${L} ${c.pl} kosten `, mg(t1, [m(wrongA, `Nicht addieren – ${L} ${c.pl} sind das ${L / n1}-Fache von ${n1} ${c.pl}.`)]), " €"), text(`B: ${L} ${c.pl} kosten `, mg(t2, [m(wrongB, `Nicht addieren – ${L} ${c.pl} sind das ${L / n2}-Fache von ${n2} ${c.pl}.`)]), " €")], `${L} ist ein Vielfaches von ${n1} und von ${n2}. Wie viele Packungen brauchst du jeweils?`, `A: ${L / n1} · ${eur2(p1)} = ${eur2(t1)}; B: ${L / n2} · ${eur2(p2)} = ${eur2(t2)}`, [
          { ...W("Angebot A hochrechnen", `${L} ${c.pl} sind das ${L / n1}-Fache von ${n1} ${c.pl}.`, `${L / n1} · ${eur2(p1)} = ${eur2(t1)}`), show: [schemaShow(`Anzahl ${c.pl}`, "Preis A (€)", [f(n1), f(L)], [money(p1), money(t1)], [{ op: "·", n: L / n1 }], [n1, L])] },
          { ...W("Angebot B hochrechnen", `${L} ${c.pl} sind das ${L / n2}-Fache von ${n2} ${c.pl}.`, `${L / n2} · ${eur2(p2)} = ${eur2(t2)}`), show: [schemaShow(`Anzahl ${c.pl}`, "Preis B (€)", [f(n2), f(L)], [money(p2), money(t2)], [{ op: "·", n: L / n2 }], [n2, L])] },
        ]), hintRetry: `Für ${L} ${c.pl} brauchst du ${L} : ${n1} = ${f(L / n1)} Packungen A. Nimm diese Zahl mal ${eur2(p1)}.` },
        step("Welches Angebot ist günstiger?", [fixedChoiceM(opt2.slice(0, 2), t1 < t2 ? 0 : 1, [om(
          t1 < t2 ? 1 : 0, `Vergleiche die beiden Preise für ${L} ${c.pl} noch einmal genau.`,
          `Für ${L} ${c.pl} kostet Angebot A ${eur2(t1)} und Angebot B ${eur2(t2)}. Günstiger ist das Angebot mit dem kleineren Preis für dieselbe Menge.`,
          `A: ${eur2(t1)} und B: ${eur2(t2)} – ${eur2(Math.min(t1, t2))} < ${eur2(Math.max(t1, t2))}.`, 1,
          { tag: "Preisvergleich", rule: "Man vergleicht Angebote nur für dieselbe Menge.", next: "Vergleiche die Preise, die du im ersten Schritt berechnet hast." },
        )])], "Vergleiche die beiden Preise aus Schritt 1: Welcher ist für dieselbe Menge kleiner?", `${eur2(Math.min(t1, t2))} < ${eur2(Math.max(t1, t2))} – ${t1 < t2 ? "A" : "B"} ist günstiger.`, [
          W("Preise vergleichen", `Für ${L} ${c.pl} kostet Angebot A ${eur2(t1)} und Angebot B ${eur2(t2)}.`, `A: ${eur2(t1)} | B: ${eur2(t2)}`),
          W("Urteil", `${eur2(Math.min(t1, t2))} < ${eur2(Math.max(t1, t2))}, also ist Angebot ${t1 < t2 ? "A" : "B"} günstiger.`),
        ]),
      ],
      context: "preis: " + c.id,
    };
  }
  if (rng() < 0.65) {
    const sizes = pick(rng, [[4, 6, 10], [2, 4, 6], [4, 8, 12], [3, 6, 10], [4, 6, 12]]);
    const b0 = pick(rng, c.cents);
    const cents = shuffle(rng, [0.9, 1, 1.1, 1.2].map((q) => Math.round(b0 * q))).slice(0, 3);
    if (new Set(cents).size < 3) return preisvergleich(level, rng);
    const prices = sizes.map((s, i) => rnd((s * cents[i]) / 100));
    const best = cents.indexOf(Math.min(...cents));
    const labels = ["Packung A", "Packung B", "Packung C"];
    return {
      intro: [text(`Im Supermarkt gibt es ${c.item} in drei Packungsgrößen:`), { t: "table", head: [["Packung"], ["Inhalt"], ["Preis"]], rows: sizes.map((s, i) => [[labels[i]], [`${s} ${c.pl}`], [eur2(prices[i])]]) }],
      steps: [
        { ...step("Berechne jeweils den Preis für 1 Stück in Cent.", [{ t: "table", head: [["Packung"], ["Preis für 1 Stück"]], rows: sizes.map((s, i): Inline[][] => [[labels[i]], [g(cents[i], dropAnswers([m(rnd(prices[i] * 100 * s), "Teilen, nicht malnehmen."), m(prices[i], "Das ist der Packungspreis in Euro. Rechne ihn erst in Cent um und teile dann durch die Stückzahl.")], cents)), " ct"]]) }], `Rechne ${labels[0]} in Cent um und teile durch ${sizes[0]}.`, sizes.map((s, i) => `${labels[i]}: ${Math.round(prices[i] * 100)} ct : ${s} = ${cents[i]} ct`).join("; "), [
          W("In Cent umrechnen", "Die Preise stehen in Euro, gerechnet wird in Cent.", labels.map((l, i) => `${l}: ${Math.round(prices[i] * 100)} ct`).join(", ")),
          ...sizes.map((s, i) => W(labels[i], `Packungspreis durch die Stückzahl teilen.`, `${Math.round(prices[i] * 100)} ct : ${s} = ${cents[i]} ct`)),
        ]), hintRetry: `Wandle zuerst um: ${eur2(prices[0])} sind ${Math.round(prices[0] * 100)} ct. Teile diese Cent durch ${sizes[0]} Stück.` },
        step("Welche Packung ist am günstigsten?", [fixedChoiceM(labels, best, labels.flatMap((l, k) => k === best ? [] : [om(
          k, "Vergleiche die Stückpreise aller drei Packungen noch einmal.",
          `${l} kostet ${cents[k]} ct pro Stück, ${labels[best]} nur ${cents[best]} ct. Am günstigsten ist die Packung mit dem kleinsten Stückpreis.`,
          `${l}: ${cents[k]} ct, ${labels[best]}: ${cents[best]} ct – der kleinere Stückpreis gewinnt.`, 1,
          { tag: "Stückpreis", rule: "Die günstigste Packung hat den kleinsten Preis für 1 Stück.", next: "Vergleiche nicht die Packungspreise, sondern die Stückpreise aus dem ersten Schritt." },
        )]))], "Vergleiche die drei Stückpreise in Cent. Welcher ist am kleinsten?", `${labels[best]} hat mit ${cents[best]} ct den kleinsten Stückpreis.`, [
          W("Stückpreise vergleichen", "Die Packungen sind verschieden groß. Deshalb vergleicht man den Preis für 1 Stück.", labels.map((l, i) => `${l}: ${cents[i]} ct`).join(" | ")),
          W("Urteil", `${labels[best]} hat mit ${cents[best]} ct den kleinsten Stückpreis und ist am günstigsten.`),
        ]),
      ],
      context: "drei packungen: " + c.id,
    };
  }
  // Mengenrabatt: „Nimm 3, zahl 2“ – der Dreisatz stimmt nur bei Vielfachen von 3
  const p = pick(rng, [0.6, 0.9, 1.2, 1.5]);
  const want = pick(rng, [6, 7, 8, 9, 10, 11, 12]);
  const pay = Math.floor(want / 3) * 2 + (want % 3);
  const naive = rnd(((2 * p) / 3) * want);
  const who = name(rng);
  const thing = c.id === "pudding" ? "Becher Pudding" : "Schokoriegel";
  const ok = want % 3 === 0;
  return {
    intro: [text(`Ein ${thing} kostet ${eur2(p)}. Aktion: Nimm 3, zahl 2!`), text(`${who} rechnet mit dem Dreisatz: 3 Stück kosten ${eur2(2 * p)}, also kosten ${want} Stück ${eur2(2 * p)} : 3 · ${want} = ${eur2(naive)}.`)],
    steps: [
      step(`Stimmt das Ergebnis von ${who}?`, [fixedChoiceM(["Ja, das stimmt.", "Nein, das stimmt nicht."], ok ? 0 : 1, [om(
        ok ? 1 : 0, "Zähle: Wie viele volle Dreierpacks sind es, und bleiben einzelne Stück übrig?",
        ok ? `${want} Stück sind genau ${want / 3} volle Dreierpacks. In jedem gilt „Nimm 3, zahl 2“, also passt der Dreisatz hier.` : `${want} Stück sind ${Math.floor(want / 3)} Dreierpacks und ${want % 3} ${want % 3 === 1 ? "einzelnes Stück" : "einzelne Stück"}, die voll bezahlt werden. Der Dreisatz nimmt aber für alle den Rabatt an.`,
        ok ? `${want} : 3 = ${want / 3}: keine Reststücke.` : `${want} : 3 = ${Math.floor(want / 3)} Rest ${want % 3}: Die Reststücke kosten den vollen Preis.`, 1,
        { tag: "Rabatt nicht gezählt", rule: "Der Dreisatz passt nur, wenn zum Doppelten das Doppelte gehört. Der Aktionspreis gilt nur für volle Dreierpacks.", next: "Teile die Stückzahl durch 3 und schau, ob ein Rest bleibt." },
      )])], "Wie viele volle Dreierpacks sind es? Was kosten die übrigen Stück?", ok ? `${want} Stück sind genau ${want / 3} volle Dreierpacks – hier passt der Dreisatz zufällig.` : `${want} Stück sind ${Math.floor(want / 3)} Dreierpacks und ${want % 3} ${want % 3 === 1 ? "einzelnes Stück" : "einzelne Stück"} zum vollen Preis – der Preis ist nicht proportional.`, [
        W("Dreierpacks zählen", `${want} Stück geteilt durch 3 ergibt ${Math.floor(want / 3)} volle Dreierpacks${want % 3 ? ` und ${want % 3} übrige Stück` : ""}.`, `${want} : 3 = ${Math.floor(want / 3)}${want % 3 ? ` Rest ${want % 3}` : ""}`),
        W("Urteil", ok ? "Es bleibt kein Rest. Der Aktionspreis gilt für alle Stück, der Dreisatz stimmt hier zufällig." : "Die übrigen Stück kosten den vollen Preis. Der Dreisatz nimmt für alle Stück den Rabatt an und ist deshalb zu niedrig."),
      ]),
      { ...step(`Wie viel kosten ${want} Stück wirklich?`, [text(mg(rnd(pay * p), [m(naive, "Das ist das Dreisatz-Ergebnis. Die übrigen Stück kosten den vollen Preis."), m(rnd(want * p), "Bei der Aktion bekommst du in jedem Dreierpack ein Stück geschenkt.")]), " €")], "Zähle die Dreierpacks (je 2 Stück bezahlen) und die übrigen Stück (voll bezahlen).", `${Math.floor(want / 3)} · 2 + ${want % 3} = ${pay} Stück bezahlen: ${pay} · ${eur2(p)} = ${eur2(pay * p)}`, [
        W("Dreierpacks und Rest", `${want} Stück sind ${Math.floor(want / 3)} Dreierpacks${want % 3 ? ` und ${want % 3} einzelne Stück` : ""}.`),
        W("Bezahlte Stück", "In jedem Dreierpack zahlt man nur 2 Stück, die übrigen Stück zahlt man voll.", `${Math.floor(want / 3)} · 2 + ${want % 3} = ${pay}`),
        W("Preis", `Bezahlte Stück mal Preis je Stück (${eur2(p)}).`, `${pay} · ${eur2(p)} = ${eur2(pay * p)}`),
      ]), hintRetry: `Zähle zuerst die bezahlten Stück: ${Math.floor(want / 3)} · 2 + ${want % 3} = ${pay}. Nimm diese Zahl mal ${eur2(p)}.` },
    ],
    context: "rabatt",
  };
}

// dreisatz-anwendbar-pruefen -------------------------------------------------

const APPLY_OPTS = ["Das Ergebnis passt.", "Das Ergebnis passt nicht – der Dreisatz ist hier nicht anwendbar.", "Das Ergebnis ist nur eine grobe Schätzung."];
const APPLY_WHY = [
  "Der Dreisatz setzt voraus, dass zum Doppelten das Doppelte gehört. Das gilt nicht, sobald etwas nur einmal anfällt, ein Rabatt gilt, die Zeit nicht von der Anzahl abhängt oder der Wert ungleichmäßig verläuft.",
  "Der Dreisatz ist nicht schon deshalb falsch, weil er benutzt wurde. Er passt, wenn zum Doppelten wirklich das Doppelte gehört und der Wert gleichmäßig bleibt. Prüfe, ob das in der Geschichte so ist.",
  "Von einer Schätzung spricht man, wenn der Wert von Fall zu Fall schwankt (Wetter, Tempo, Tore). Prüfe, ob das in der Geschichte vorkommt oder ob alles gleichmäßig abläuft.",
];
const APPLY_TAG = ["Rechnung geglaubt", "Dreisatz abgelehnt", "Schwankung angenommen"];

interface ApplyCase { id: string; make: (rng: Rng, n: string) => { story: string; calc: string; ans: number; why: string; hint?: string } }

const APPLY_L1: ApplyCase[] = [
  { id: "taxi", make: (rng, n) => { const a = pick(rng, [3, 4, 5]); const b = 2; const x = pick(rng, [2, 3, 4]); const y = a + b * x; return { story: `Eine Taxifahrt über ${x} km kostet ${y} € (${a} € Grundgebühr, ${b} € pro km).`, calc: `${n} rechnet: ${2 * x} km kosten dann 2 · ${y} € = ${2 * y} €.`, ans: 1, why: `Die Grundgebühr wird nur einmal bezahlt: ${a} € + ${2 * x} · ${b} € = ${a + 2 * b * x} €.`, hint: `Die Fahrt über ${x} km kostet ${y} €, darin ${a} € Grundgebühr. Wird die Grundgebühr bei ${2 * x} km wieder fällig?` }; } },
  { id: "fahrradverleih", make: (rng, n) => { const a = pick(rng, [5, 6]); const b = pick(rng, [2, 3]); const y = a + b * 2; return { story: `Ein Leihrad kostet ${a} € Grundgebühr plus ${b} € pro Stunde. 2 Stunden kosten ${y} €.`, calc: `${n} rechnet: 4 Stunden kosten 2 · ${y} € = ${2 * y} €.`, ans: 1, why: `Die Grundgebühr fällt nur einmal an: ${a} € + 4 · ${b} € = ${a + 4 * b} €.`, hint: `2 Stunden kosten ${y} €, darin ${a} € Grundgebühr. Wird die Grundgebühr bei 4 Stunden wieder fällig?` }; } },
  { id: "handy", make: (rng, n) => { const a = pick(rng, [5, 6, 8, 10]); const b = pick(rng, [2, 3]); const g1 = pick(rng, [1, 2]); const q = pick(rng, [2, 3]); const y = a + b * g1; return { story: `Ein Handytarif kostet ${a} € im Monat plus ${b} € pro GB. Mit ${g1} GB zahlt man ${y} €.`, calc: `${n} rechnet: ${q * g1} GB kosten ${q} · ${y} € = ${q * y} €.`, ans: 1, why: `${a} € + ${q * g1} · ${b} € = ${a + b * q * g1} € – die Grundgebühr zählt nur einmal.`, hint: `Mit ${g1} GB zahlt man ${y} €, darin ${a} € Grundgebühr. Wird die Grundgebühr bei ${q * g1} GB wieder fällig?` }; } },
  { id: "äpfel", make: (rng, n) => { const k = pick(rng, [2.4, 2.8, 3.2]); return { story: `Äpfel kosten ${eur2(k)} pro kg. 2 kg kosten ${eur2(2 * k)}.`, calc: `${n} rechnet: 5 kg kosten ${eur2(2 * k)} : 2 · 5 = ${eur2(5 * k)}.`, ans: 0, why: "Der Preis ist proportional zur Masse – der Dreisatz passt.", hint: `2 kg kosten ${eur2(2 * k)}. Wie oft passen 2 kg in 5 kg, und lässt sich der Preis mit demselben Faktor hochrechnen?` }; } },
  { id: "hefte", make: (rng, n) => { const k = pick(rng, [0.9, 1.2, 1.5]); return { story: `3 Hefte kosten ${eur2(3 * k)}.`, calc: `${n} rechnet: 7 Hefte kosten ${eur2(3 * k)} : 3 · 7 = ${eur2(7 * k)}.`, ans: 0, why: "Jedes Heft kostet gleich viel – proportional, der Dreisatz passt.", hint: `3 Hefte kosten ${eur2(3 * k)}. Wie oft passen 3 Hefte in 7 Hefte, und gilt der Faktor auch für den Preis?` }; } },
  { id: "benzin", make: (rng, n) => { const k = pick(rng, [1.7, 1.8, 1.9]); return { story: `20 Liter Benzin kosten ${eur2(20 * k)}.`, calc: `${n} rechnet: 35 Liter kosten ${eur2(20 * k)} : 20 · 35 = ${eur2(35 * k)}.`, ans: 0, why: "Der Preis ist proportional zur Menge – der Dreisatz passt.", hint: `20 Liter kosten ${eur2(20 * k)}. Wie oft passen 20 Liter in 35 Liter, und gilt der Faktor auch für den Preis?` }; } },
];

const APPLY_L2: ApplyCase[] = [
  { id: "tore", make: (rng, n) => { const t = pick(rng, [8, 10, 12]); return { story: `Der Fußballverein hat in den ersten 4 Spielen ${t} Tore geschossen.`, calc: `${n} rechnet: In allen 30 Spielen schießt er ${t} : 4 · 30 = ${(t / 4) * 30} Tore.`, ans: 2, why: "Tore pro Spiel schwanken stark – der Dreisatz liefert nur einen Durchschnittswert als Schätzung." }; } },
  { id: "parken", make: (rng, n) => { const a = pick(rng, [3, 4]); const b = pick(rng, [1, 2]); const y = a + b; return { story: `Im Parkhaus kostet die erste Stunde ${a} €, jede weitere ${b} €. 2 Stunden kosten ${y} €.`, calc: `${n} rechnet: 6 Stunden kosten ${y} € : 2 · 6 = ${3 * y} €.`, ans: 1, why: `Die erste Stunde ist teurer: ${a} € + 5 · ${b} € = ${a + 5 * b} €. Der Preis ist nicht proportional.` }; } },
  { id: "eintritt", make: (rng, n) => { const e = pick(rng, [4, 5]); const card = e * 10 - pick(rng, [8, 10]); return { story: `Ein Eintritt ins Hallenbad kostet ${e} €, eine 10er-Karte ${card} €.`, calc: `${n} rechnet: 1 Eintritt kostet ${e} €, also kosten 10 Eintritte 10 · ${e} € = ${10 * e} €.`, ans: 1, why: `Mit der 10er-Karte zahlt man nur ${card} € – wegen des Mengenrabatts ist der Preis nicht proportional.` }; } },
  { id: "wandern", make: (rng, n) => { const v = pick(rng, [4, 5]); return { story: `Familie ${pick(rng, ["Kaya", "Meyer", "Wolf"])} wandert in der ersten Stunde ${v} km.`, calc: `${n} rechnet: In 7 Stunden schafft die Familie 7 · ${v} km = ${7 * v} km.`, ans: 2, why: "Mit Pausen, Bergen und müden Beinen bleibt das Tempo nicht gleich – nur eine grobe Schätzung." }; } },
  { id: "regen", make: (rng, n) => { const r = pick(rng, [12, 15, 18]); return { story: `In der ersten Juniwoche hat es ${r} Liter pro Quadratmeter geregnet.`, calc: `${n} rechnet: Im ganzen Juni (4 Wochen) regnet es 4 · ${r} ℓ = ${4 * r} ℓ pro Quadratmeter.`, ans: 2, why: "Das Wetter ist jede Woche anders – das Ergebnis ist nur eine grobe Schätzung." }; } },
  { id: "kino", make: (rng, n) => { const k = pick(rng, [8, 8.5, 9]); return { story: `4 Kinokarten kosten ${eur2(4 * k)}.`, calc: `${n} rechnet: 6 Karten kosten ${eur2(4 * k)} : 4 · 6 = ${eur2(6 * k)}.`, ans: 0, why: "Jede Karte kostet gleich viel – der Dreisatz passt genau." }; } },
  { id: "drucker", make: (rng, n) => { const k = pick(rng, [15, 20]); return { story: `Ein Drucker druckt in 3 Minuten ${3 * k} Seiten.`, calc: `${n} rechnet: In 5 Minuten druckt er ${3 * k} : 3 · 5 = ${5 * k} Seiten.`, ans: 0, why: "Der Drucker arbeitet gleichmäßig – proportional, der Dreisatz passt." }; } },
];

const APPLY_L3: ApplyCase[] = [
  { id: "schulweg", make: (rng, n) => { const t = pick(rng, [15, 21, 24, 30]); return { story: `Drei Kinder gehen zusammen zur Schule. Sie brauchen ${t} Minuten.`, calc: `${n} rechnet: Zu zweit brauchen sie ${t} : 3 · 2 = ${f(rnd((t / 3) * 2))} Minuten.`, ans: 1, why: `Die Zeit hängt gar nicht von der Anzahl der Kinder ab – zu zweit brauchen sie auch ${t} Minuten.` }; } },
  { id: "eier", make: (rng, n) => { const t = pick(rng, [6, 7, 8, 10]); return { story: `Ein Ei ist nach ${t} Minuten im Topf hart gekocht.`, calc: `${n} rechnet: 4 Eier im selben Topf brauchen 4 · ${t} = ${4 * t} Minuten.`, ans: 1, why: `Alle Eier kochen gleichzeitig – auch 4 Eier brauchen etwa ${t} Minuten.` }; } },
  { id: "orchester", make: (rng, n) => { const t = pick(rng, [30, 40, 45]); return { story: `Ein Orchester mit 40 Musikern spielt eine Sinfonie in ${t} Minuten.`, calc: `${n} rechnet: 80 Musiker spielen sie in ${t} : 2 = ${f(t / 2)} Minuten.`, ans: 1, why: `Mehr Musiker spielen nicht schneller – das Stück dauert immer ${t} Minuten.` }; } },
  { id: "wäsche", make: (rng, n) => { const t = pick(rng, [2, 3, 4]); return { story: `Ein T-Shirt trocknet auf der Leine in ${t} Stunden.`, calc: `${n} rechnet: 5 T-Shirts brauchen 5 · ${t} = ${5 * t} Stunden.`, ans: 1, why: `Die T-Shirts trocknen gleichzeitig – alle sind nach etwa ${t} Stunden trocken.` }; } },
  { id: "alter", make: (rng, n) => { const h = pick(rng, [130, 140, 150]); return { story: `${n} ist mit 10 Jahren ${h} cm groß.`, calc: `${n} rechnet: Mit 30 Jahren ist ${n} 3 · ${h} cm = ${f(3 * h)} cm groß.`, ans: 1, why: "Man wächst nicht gleichmäßig weiter – Alter und Größe sind nicht proportional." }; } },
  { id: "tore", make: (rng, n) => { const t = pick(rng, [8, 10, 12]); return { story: `Eine Mannschaft hat in 4 Spielen ${t} Tore geschossen.`, calc: `${n} rechnet: In 10 Spielen sind es etwa ${t} : 4 · 10 = ${(t / 4) * 10} Tore.`, ans: 2, why: "Tore pro Spiel schwanken – als Schätzung ist das Ergebnis brauchbar." }; } },
  { id: "saft", make: (rng, n) => { const k = pick(rng, [1.2, 1.4]); return { story: `6 Liter Apfelsaft kosten im Hofladen ${eur2(6 * k)}.`, calc: `${n} rechnet: 4 Liter kosten ${eur2(6 * k)} : 6 · 4 = ${eur2(4 * k)}.`, ans: 0, why: "Jeder Liter kostet gleich viel – der Dreisatz passt." }; } },
  { id: "hahn", make: (rng, n) => { const l = pick(rng, [3, 6, 9]); return { story: `Ein tropfender Wasserhahn verliert gleichmäßig ${l} Liter in 12 Stunden.`, calc: `${n} rechnet: In 4 Stunden sind es ${l} : 12 · 4 = ${f(l / 3)} Liter.`, ans: 0, why: "Der Hahn tropft gleichmäßig – proportional, der Dreisatz passt." }; } },
  { id: "papier", make: (rng, n) => { const g0 = pick(rng, [45, 50]); return { story: `10 Blatt Druckerpapier wiegen ${g0} g.`, calc: `${n} rechnet: 500 Blatt wiegen ${g0} : 10 · 500 = ${f(g0 * 50)} g.`, ans: 0, why: "Jedes Blatt wiegt gleich viel – der Dreisatz passt." }; } },
  { id: "radtour", make: (rng, n) => { const km = pick(rng, [15, 18, 20]); return { story: `${n} ist in der ersten Stunde einer Radtour ${km} km gefahren.`, calc: `${n} rechnet: In 6 Stunden schaffe ich 6 · ${km} km = ${6 * km} km.`, ans: 2, why: "Pausen, Wind und müde Beine ändern das Tempo – das Ergebnis ist nur eine grobe Schätzung." }; } },
];

function anwendbarPruefen(level: Level, rng: Rng): Draft {
  const c = pick(rng, lv(level, APPLY_L1, APPLY_L2, APPLY_L3));
  const n = name(rng);
  const r = c.make(rng, n);
  const options = level === 1 ? APPLY_OPTS.slice(0, 2) : APPLY_OPTS;
  return {
    intro: [text(r.story), text(r.calc)],
    steps: [step("Passt der Dreisatz hier? Wähle die beste Beurteilung.", [fixedChoiceM(options, r.ans, options.flatMap((_, k) => k === r.ans ? [] : [om(
      k,
      "Prüfe an der Geschichte: Gibt es eine Grundgebühr, einen Rabatt, eine feste Zeit oder einen Wert, der von Fall zu Fall schwankt?",
      APPLY_WHY[k],
      r.why, 1,
      { tag: APPLY_TAG[k], rule: "Der Dreisatz passt nur, wenn zum Doppelten das Doppelte gehört und der Wert gleichmäßig bleibt.", next: "Stell dir den doppelten Ausgangswert vor: Gehört wirklich der doppelte zugeordnete Wert dazu?" },
    )]))], r.hint ?? "Prüfe an der Geschichte: Gibt es eine Grundgebühr, einen Rabatt oder eine feste Zeit? Bleibt der Wert gleichmäßig?", r.why, [
      W("Rechnung ansehen", `${r.calc} Das gilt nur, wenn zum Doppelten wirklich das Doppelte gehört.`),
      W("Geschichte prüfen", r.why),
      W("Urteil", APPLY_OPTS[r.ans]),
    ])],
    context: "anwendbar: " + c.id,
  };
}

// dreisatz-doppelt -----------------------------------------------------------

const DOUBLE_CTX = [
  { id: "stühle", oneA: "1 Arbeiter", oneT: "1 Tag", tDat: "Tagen", a: "Arbeiter", t: "Tage", y: "Stühle", assume: "Alle Arbeiter arbeiten gleich schnell.", sent: (a: number, t: number, y: number) => `${a} Arbeiter bauen in ${t} Tagen ${y} Stühle.`, ask: (a: number, t: number) => `Wie viele Stühle bauen ${a} Arbeiter in ${t} Tagen?`, rates: [2, 3, 4] },
  { id: "kühe", oneA: "1 Kuh", oneT: "1 Tag", tDat: "Tagen", a: "Kühe", t: "Tage", y: "Liter Milch", assume: "Jede Kuh gibt gleich viel Milch.", sent: (a: number, t: number, y: number) => `${a} Kühe geben in ${t} Tagen ${f(y)} Liter Milch.`, ask: (a: number, t: number) => `Wie viel Milch geben ${a} Kühe in ${t} Tagen?`, rates: [20, 25, 30] },
  { id: "druck", oneA: "1 Maschine", oneT: "1 Minute", tDat: "Minuten", a: "Maschinen", t: "Minuten", y: "Plakate", assume: "Alle Druckmaschinen drucken gleich schnell.", sent: (a: number, t: number, y: number) => `${a} Druckmaschinen drucken in ${t} Minuten ${f(y)} Plakate.`, ask: (a: number, t: number) => `Wie viele Plakate drucken ${a} Maschinen in ${t} Minuten?`, rates: [10, 12, 15] },
  { id: "pferde", oneA: "1 Pferd", oneT: "1 Tag", tDat: "Tagen", a: "Pferde", t: "Tage", y: "kg Heu", assume: "Jedes Pferd frisst gleich viel.", sent: (a: number, t: number, y: number) => `${a} Pferde fressen in ${t} Tagen ${f(y)} kg Heu.`, ask: (a: number, t: number) => `Wie viel Heu fressen ${a} Pferde in ${t} Tagen?`, rates: [8, 10, 12] },
  { id: "zeltlager", oneA: "1 Kind", oneT: "1 Tag", tDat: "Tagen", a: "Kinder", t: "Tage", y: "Liter Wasser", assume: "Jedes Kind trinkt gleich viel.", sent: (a: number, t: number, y: number) => `Im Zeltlager trinken ${a} Kinder in ${t} Tagen ${f(y)} Liter Wasser.`, ask: (a: number, t: number) => `Wie viel trinken ${a} Kinder in ${t} Tagen?`, rates: [2, 3] },
  { id: "kraniche", oneA: "1 Kind", oneT: "1 Stunde", tDat: "Stunden", a: "Kinder", t: "Stunden", y: "Kraniche", assume: "Alle Kinder falten gleich schnell.", sent: (a: number, t: number, y: number) => `${a} Kinder falten in ${t} Stunden ${f(y)} Papierkraniche.`, ask: (a: number, t: number) => `Wie viele Kraniche falten ${a} Kinder in ${t} Stunden?`, rates: [6, 8, 10, 12] },
  { id: "bäcker", oneA: "1 Bäcker", oneT: "1 Stunde", tDat: "Stunden", a: "Bäcker", t: "Stunden", y: "Brötchen", assume: "Alle Bäcker backen gleich schnell.", sent: (a: number, t: number, y: number) => `${a} Bäcker backen in ${t} Stunden ${f(y)} Brötchen.`, ask: (a: number, t: number) => `Wie viele Brötchen backen ${a} Bäcker in ${t} Stunden?`, rates: [40, 50, 60] },
];

type Cell = { v: number; gap: boolean; mistakes?: Mistake[] };
function doubleTable(c: (typeof DOUBLE_CTX)[number], rows: { op: Inline[]; a: Cell; t: Cell; y: Cell }[]): Content {
  const cell = (x: Cell): Inline[] => (x.gap ? [g(x.v, x.mistakes ?? [])] : [f(x.v)]);
  return { t: "table", head: [[""], [c.a], [c.t], [c.y]], rows: rows.map((r) => [r.op, cell(r.a), cell(r.t), cell(r.y)]), arrows: { left: true, unit: 1, result: rows.length - 1 } };
}
/** Lösungsweg: ausgefüllte Tabelle eines Dreisatz-Schritts (zählt nicht zum Fingerabdruck), Pfeile links und rechts */
function doubleShow(c: (typeof DOUBLE_CTX)[number], rows: [number, number, number][], ops: [Op, number][]): Content {
  return {
    t: "table", head: [[""], [c.a], [c.t], [c.y], [""]],
    rows: rows.map(([a, t, y], i) => [[i ? `↓ ${ops[i - 1][0]} ${ops[i - 1][1]}` : ""], [f(a)], [f(t)], [f(y)], [i ? `↓ ${ops[i - 1][0]} ${ops[i - 1][1]}` : ""]]),
    arrows: { left: true, right: true, unit: 1, result: rows.length - 1 }, keyAs: [],
  };
}

function doppelt(level: Level, rng: Rng): Draft {
  const c = pick(rng, DOUBLE_CTX);
  const r = pick(rng, c.rates);
  let a1: number, a2: number, t1: number, t2: number;
  do {
    [a1, a2] = shuffle(rng, [2, 3, 4, 5, 6, 8]).slice(0, 2);
    [t1, t2] = shuffle(rng, [2, 3, 4, 5, 6, 7]).slice(0, 2);
  } while (a1 === a2 || t1 === t2);
  const y1 = r * a1 * t1, yMid = r * a2 * t1, y2 = r * a2 * t2;
  const intro = [text(`${c.sent(a1, t1, y1)} ${c.assume} ${c.ask(a2, t2)}`)];
  const naive = [m(y1 * a2 * t2, "Du hast nur malgenommen. Erst auf 1 zurückrechnen (teilen)!"), m(y1 + (a2 - a1) + (t2 - t1), "Nicht addieren – rechne in zwei Dreisatz-Schritten."), m(y1 * a2, `Du hast nur die Anzahl der ${c.a} geändert – die ${c.t} sind auch andere.`)];
  if (level === 3) {
    return {
      intro,
      steps: [{ ...step("Berechne das Ergebnis.", [text(g(y2, naive), ` ${c.y}`)], `Rechne in zwei Schritten: erst von ${a1} auf ${a2} ${c.a}, dann von ${t1} auf ${t2} ${c.t}.`, `${a1} → ${a2} ${c.a}: ${y1} : ${a1} · ${a2} = ${yMid}; ${t1} → ${t2} ${c.t}: ${yMid} : ${t1} · ${t2} = ${y2}`, [
        { ...W(`Erst die Anzahl der ${c.a} ändern`, `Die ${c.t} bleiben gleich: von ${a1} auf ${a2}.`, `${y1} ${c.y} : ${a1} = ${r * t1} ${c.y}; ${r * t1} ${c.y} · ${a2} = ${yMid} ${c.y}`), show: [doubleShow(c, [[a1, t1, y1], [1, t1, r * t1], [a2, t1, yMid]], [[":", a1], ["·", a2]])] },
        { ...W(`Dann die ${c.t} ändern`, `Von ${t1} auf ${t2}.`, `${yMid} ${c.y} : ${t1} = ${r * a2} ${c.y}; ${r * a2} ${c.y} · ${t2} = ${y2} ${c.y}`), show: [doubleShow(c, [[a2, t1, yMid], [a2, 1, r * a2], [a2, t2, y2]], [[":", t1], ["·", t2]])] },
      ]), hintRetry: `Rechne zuerst ${y1} : ${a1} = ${r * t1} ${c.y}. Nimm das dann mit ${a2} mal.` }],
      context: "doppelt: " + c.id,
    };
  }
  // Stufe 2: die Zahlen der Rechenschritte sind Lücken („beide Schritte selbst“)
  const op = (sign: Op, nn: number, gapOp: boolean): Inline[] => (gapOp ? [`↓ ${sign} `, g(nn, [], { width: 3 })] : [`↓ ${sign} ${nn}`]);
  const first = (gap: boolean) => doubleTable(c, [
    { op: [""], a: { v: a1, gap: false }, t: { v: t1, gap: false }, y: { v: y1, gap: false } },
    { op: op(":", a1, gap && level === 2), a: { v: 1, gap: false }, t: { v: t1, gap: false }, y: { v: r * t1, gap } },
    { op: op("·", a2, gap && level === 2), a: { v: a2, gap: false }, t: { v: t1, gap: false }, y: { v: yMid, gap, mistakes: [m(r * t1 + a2, "Malnehmen, nicht addieren.")] } },
  ]);
  const second = doubleTable(c, [
    { op: [""], a: { v: a2, gap: false }, t: { v: t1, gap: false }, y: { v: yMid, gap: false } },
    { op: op(":", t1, level === 2), a: { v: a2, gap: false }, t: { v: 1, gap: false }, y: { v: r * a2, gap: true } },
    { op: op("·", t2, level === 2), a: { v: a2, gap: false }, t: { v: t2, gap: false }, y: { v: y2, gap: true, mistakes: naive } },
  ]);
  const s1 = step(`Ändere zuerst die Anzahl der ${c.a} (die ${c.t} bleiben gleich).`, [first(true)], `Teile durch ${a1}: So viel schafft ${c.oneA} in ${t1} ${c.tDat}. Nimm dann mal ${a2}.`, `${y1} : ${a1} = ${r * t1}; ${r * t1} · ${a2} = ${yMid}`, [
    W("Auf 1 zurückrechnen", `Teile durch ${a1}: So viel schafft ${c.oneA} in ${t1} ${c.tDat}.`, `${y1} ${c.y} : ${a1} = ${r * t1} ${c.y}`),
    { ...W(`Auf ${a2} ${c.a} hochrechnen`, `Nimm mit ${a2} mal.`, `${r * t1} ${c.y} · ${a2} = ${yMid} ${c.y}`), show: [doubleShow(c, [[a1, t1, y1], [1, t1, r * t1], [a2, t1, yMid]], [[":", a1], ["·", a2]])] },
  ]);
  const s2 = step(`Ändere jetzt die Anzahl der ${c.t}.`, [second], `Teile durch ${t1}: So viel schaffen ${a2} ${c.a} in ${c.oneT}. Nimm dann mal ${t2}.`, `${yMid} : ${t1} = ${r * a2}; ${r * a2} · ${t2} = ${y2}`, [
    W(`Auf ${c.oneT}`, `Teile durch ${t1}: So viel schaffen ${a2} ${c.a} in ${c.oneT}.`, `${yMid} ${c.y} : ${t1} = ${r * a2} ${c.y}`),
    { ...W(`Auf ${t2} ${c.t} hochrechnen`, `Nimm mit ${t2} mal.`, `${r * a2} ${c.y} · ${t2} = ${y2} ${c.y}`), show: [doubleShow(c, [[a2, t1, yMid], [a2, 1, r * a2], [a2, t2, y2]], [[":", t1], ["·", t2]])] },
  ]);
  if (level === 1) {
    return { intro: [...intro, text("Der erste Schritt ist schon gerechnet:"), first(false)], steps: [{ ...s2, instruction: `Ändere jetzt die Anzahl der ${c.t}.` }], context: "doppelt: " + c.id };
  }
  return { intro, steps: [s1, s2], context: "doppelt: " + c.id };
}

// dreisatz-punkt-gerade ------------------------------------------------------

function punktGerade(level: Level, rng: Rng): Draft {
  const pt = (label: string, x: number | null, y: number | null, gx: number, gy: number, mx: Mistake[] = [], my: Mistake[] = []): Content =>
    text(`${label}(`, x === null ? g(gx, mx, { dec: level === 3, width: 3 }) : f(x), " | ", y === null ? g(gy, my, { dec: level === 3, width: 3 }) : f(y), ")");
  let px: number, py: number, k: number;
  let qs: number[], ry: number;
  if (level === 1) {
    k = randInt(rng, 2, 9); px = 1; py = k;
    qs = sortedSample(rng, [2, 3, 4, 5, 6, 7, 8, 10], 2);
    ry = k * pick(rng, [3, 4, 5, 6, 9, 12].filter((v) => !qs.includes(v)));
  } else if (level === 2) {
    px = pick(rng, [2, 2, 4, 5]);
    py = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v !== px && gcd(v, px) === 1));
    k = py / px;
    const ms = sortedSample(rng, [2, 3, 4, 5, 6, 7], 2);
    qs = ms.map((mm) => mm * px);
    ry = py * pick(rng, [3, 4, 5, 6, 7, 8, 9].filter((v) => !ms.includes(v)));
  } else {
    px = pick(rng, [0.5, 1.5, 2.5]); k = pick(rng, [2, 4, 6, 1.2, 0.6].filter((q) => decOk(px * q, 1))); py = rnd(px * k);
    qs = sortedSample(rng, [3.5, 4.5, 5, 6, 7.5], 2);
    ry = rnd(k * pick(rng, [2.5, 3.5, 5.5, 8].filter((v) => !qs.includes(v))));
  }
  const rx = rnd(ry / k);
  const inv = (x: number) => [m(rnd(x / k), "Andersherum: Der y-Wert ist das k-fache des x-Werts."), m(rnd(x + py - px), "Nicht addieren – auf einer Ursprungsgeraden wird vervielfacht.")];
  return {
    intro: [text(`Der Punkt P(${f(px)} | ${f(py)}) liegt auf dem Graphen einer proportionalen Zuordnung (Ursprungsgerade).`)],
    steps: [{ ...step(
      "Ergänze die fehlenden Koordinaten der Punkte auf dieser Geraden.",
      [pt("Q", qs[0], null, qs[0], rnd(k * qs[0]), [], inv(qs[0])), pt("R", qs[1], null, qs[1], rnd(k * qs[1]), [], inv(qs[1])), pt("S", null, ry, rx, ry, [m(rnd(ry * k), "Hier ist x gesucht: Teile den y-Wert durch k.")])],
      `Rechne k aus $P(${f(px).replace(",", "{,}")} \\mid ${f(py).replace(",", "{,}")})$: Wie oft passt der $x$-Wert von $P$ in den $y$-Wert? Bei $S$ teilst du den $y$-Wert durch k.`,
      `k = ${f(py)} : ${f(px)} = ${f(k)}; Q(${f(qs[0])} | ${f(k * qs[0])}), R(${f(qs[1])} | ${f(k * qs[1])}), S(${f(rx)} | ${f(ry)})`,
      [
        W("Faktor aus P", `Zu ${f(px)} gehört ${f(py)}.`, `k = ${f(py)} : ${f(px)} = ${f(k)}`),
        ...qs.map((x, i) => {
          const q = rnd(x / px);
          return decOk(q, 2)
            ? W(`Punkt ${"QR"[i]}`, `x = ${f(x)} ist das ${f(q)}-Fache von ${f(px)}, also ist y das ${f(q)}-Fache von ${f(py)}.`, `${f(q)} · ${f(py)} = ${f(rnd(k * x))} → ${"QR"[i]}(${f(x)} | ${f(rnd(k * x))})`)
            : W(`Punkt ${"QR"[i]}`, `Auf der Ursprungsgeraden gilt y = k · x.`, `${f(k)} · ${f(x)} = ${f(rnd(k * x))} → ${"QR"[i]}(${f(x)} | ${f(rnd(k * x))})`);
        }),
        W("Punkt S", `Hier ist der y-Wert gegeben, gesucht ist x: x = y : k.`, `${f(ry)} : ${f(k)} = ${f(rx)} → S(${f(rx)} | ${f(ry)})`),
      ],
    ), hintRetry: (() => {
      const ks = f(k);
      const plain = (v: number) => f(v).replace(/[.,\s]/g, "");
      const answers = [rnd(k * qs[0]), rnd(k * qs[1]), rx].map(plain);
      return answers.includes(plain(k))
        ? `Rechne zuerst ${f(py)} : ${f(px)}. Mit diesem k rechnest du dann die fehlenden y-Werte aus.`
        : `Rechne zuerst ${f(py)} : ${f(px)} = ${ks}. Mit diesem k rechnest du dann die fehlenden y-Werte aus.`;
    })() }],
    context: `punkt L${level}`,
  };
}

// ===========================================================================
// 1.5 Antiproportionale Zuordnungen · 1.6 Dreisatz (antiproportional)
// ===========================================================================

/** Sachkontext einer antiproportionalen Zuordnung: x · y = K */
interface AC {
  id: string;
  xHead: string;
  yHead: string;
  /** mögliche Produkte K */
  Ks: number[];
  /** mögliche Ausgangswerte */
  xs: number[];
  money: boolean;
  /** y darf Kommazahl sein */
  decY: boolean;
  xUnit: string;
  yUnit: string;
  sent: (x: number, y: string) => string;
  ask: (x: number) => string;
  /** Frage nach x bei gegebenem y */
  askX?: (y: string) => string;
  /** „Für 1 Pferd würde der Vorrat … reichen“ */
  total: string;
  totalUnit: string;
  meaning: [string, string, string];
  /** „Mehr Kinder – jedes zahlt weniger.“ */
  rel: string;
}

const ANTI: AC[] = [
  {
    id: "geschenk", xHead: "Personen", yHead: "Betrag pro Person (€)", Ks: [36, 48, 60, 72, 84, 90, 120], xs: [2, 3, 4, 5, 6, 8, 10, 12], money: true, decY: true, xUnit: "Kinder", yUnit: "€",
    sent: (x, y) => `${x} Kinder legen für ein Geschenk zusammen. Jedes zahlt ${y}.`, ask: (x) => `Wie viel zahlt jedes Kind, wenn ${x} Kinder mitmachen?`, askX: (y) => `Wie viele Kinder müssen mitmachen, damit jedes nur ${y} zahlt?`,
    total: "Das Geschenk kostet insgesamt", totalUnit: "€", rel: "Mehr Kinder – jedes zahlt weniger.", meaning: ["der Gesamtpreis des Geschenks", "der Betrag pro Person", "die Anzahl der Personen"],
  },
  {
    id: "fruchtgummi", xHead: "Kinder", yHead: "Stück pro Kind", Ks: [24, 36, 48, 60, 72], xs: [2, 3, 4, 6, 8, 12], money: false, decY: false, xUnit: "Kinder", yUnit: "Stück",
    sent: (x, y) => `Eine Tüte Fruchtgummis wird gerecht geteilt. Bei ${x} Kindern bekommt jedes ${y}.`, ask: (x) => `Wie viele bekommt jedes Kind, wenn ${x} Kinder teilen?`, askX: (y) => `Wie viele Kinder teilen, wenn jedes ${y} bekommt?`,
    total: "In der Tüte sind insgesamt", totalUnit: "Stück", rel: "Mehr Kinder – jedes bekommt weniger.", meaning: ["die Anzahl aller Fruchtgummis in der Tüte", "die Anzahl Fruchtgummis pro Kind", "die Anzahl der Kinder"],
  },
  {
    id: "futter", xHead: "Pferde", yHead: "Tage", Ks: [120, 180, 240, 360], xs: [2, 3, 4, 5, 6, 8, 10, 12], money: false, decY: false, xUnit: "Pferde", yUnit: "Tage",
    sent: (x, y) => `Ein Heuvorrat reicht für ${x} Pferde ${y}.`, ask: (x) => `Wie lange reicht er für ${x} Pferde?`, askX: (y) => `Wie viele Pferde können versorgt werden, wenn der Vorrat ${y} reichen soll?`,
    total: "Für 1 Pferd würde der Vorrat so viele Tage reichen:", totalUnit: "Tage", rel: "Mehr Pferde – der Vorrat reicht kürzer.", meaning: ["wie lange der Vorrat für ein einziges Pferd reichen würde", "die Anzahl der Pferde", "wie viele Tage der Vorrat für alle Pferde reicht"],
  },
  {
    id: "fahrt", xHead: "Tempo (km/h)", yHead: "Fahrzeit (h)", Ks: [120, 180, 240, 360], xs: [40, 60, 80, 90, 120], money: false, decY: true, xUnit: "km/h", yUnit: "h",
    sent: (x, y) => `Mit durchschnittlich ${x} km/h dauert eine Fahrt ${y}.`, ask: (x) => `Wie lange dauert sie mit durchschnittlich ${x} km/h?`, askX: (y) => `Wie schnell muss man im Schnitt fahren, damit die Fahrt ${y} dauert?`,
    total: "Die Strecke ist so lang:", totalUnit: "km", rel: "Schneller – die Fahrt dauert kürzer.", meaning: ["die Länge der Strecke", "die Geschwindigkeit", "die Fahrzeit"],
  },
  {
    id: "gläser", xHead: "Gläser", yHead: "Saft pro Glas (ml)", Ks: [1200, 1500, 1800, 2000], xs: [5, 6, 8, 10, 12], money: false, decY: false, xUnit: "Gläser", yUnit: "ml",
    sent: (x, y) => `Ein Krug Saft reicht für ${x} Gläser mit je ${y}.`, ask: (x) => `Wie viel kommt in jedes Glas, wenn man ${x} Gläser gleich voll füllt?`, askX: (y) => `Wie viele Gläser kann man mit je ${y} füllen?`,
    total: "Im Krug sind insgesamt", totalUnit: "ml", rel: "Mehr Gläser – in jedes kommt weniger.", meaning: ["die gesamte Saftmenge im Krug", "die Saftmenge in einem Glas", "die Anzahl der Gläser"],
  },
  {
    id: "pumpen", xHead: "Pumpen", yHead: "Zeit (h)", Ks: [12, 24, 36, 48, 60], xs: [2, 3, 4, 5, 6, 8], money: false, decY: true, xUnit: "Pumpen", yUnit: "h",
    sent: (x, y) => `${x} gleiche Pumpen leeren ein Becken in ${y}.`, ask: (x) => `Wie lange brauchen ${x} Pumpen?`, askX: (y) => `Wie viele Pumpen braucht man, um das Becken in ${y} zu leeren?`,
    total: "Eine Pumpe allein bräuchte so viele Stunden:", totalUnit: "h", rel: "Mehr Pumpen – das Becken ist schneller leer.", meaning: ["die Zeit, die eine Pumpe allein bräuchte", "die Anzahl der Pumpen", "die Zeit, die alle Pumpen zusammen brauchen"],
  },
  {
    id: "flyer", xHead: "Helfer", yHead: "Zeit (min)", Ks: [120, 180, 240, 360], xs: [2, 3, 4, 5, 6, 8], money: false, decY: false, xUnit: "Helfer", yUnit: "min",
    sent: (x, y) => `${x} Helfer tüten die Einladungen zum Schulfest in ${y} ein.`, ask: (x) => `Wie lange brauchen ${x} Helfer, wenn alle gleich schnell arbeiten?`, askX: (y) => `Wie viele Helfer braucht man, um in ${y} fertig zu sein?`,
    total: "Ein Helfer allein bräuchte so viele Minuten:", totalUnit: "min", rel: "Mehr Helfer – sie sind schneller fertig.", meaning: ["die Zeit, die ein Helfer allein bräuchte", "die Anzahl der Helfer", "die Zeit, die alle zusammen brauchen"],
  },
  {
    id: "bus", xHead: "Kinder", yHead: "Buskosten pro Kind (€)", Ks: [240, 360, 480, 600], xs: [12, 15, 16, 20, 24, 30], money: true, decY: true, xUnit: "Kinder", yUnit: "€",
    sent: (x, y) => `Ein Reisebus für den Ausflug wird geteilt. Bei ${x} Kindern zahlt jedes ${y}.`, ask: (x) => `Wie viel zahlt jedes Kind, wenn ${x} Kinder mitfahren?`, askX: (y) => `Wie viele Kinder fahren mit, wenn jedes ${y} zahlt?`,
    total: "Der Bus kostet insgesamt", totalUnit: "€", rel: "Mehr Kinder – jedes zahlt weniger.", meaning: ["der Gesamtpreis für den Bus", "der Preis pro Kind", "die Anzahl der Kinder"],
  },
];

const aY = (c: AC, v: number) => (c.money ? money(v) : f(v));
/** Zahl mit Einheit, wenn die Einheit eine Maßeinheit ist (Kinder, Pferde … bleiben Zähler ohne Einheit) */
const uq = (text: string, unit: string) => (/^(km\/h|km|h|min|ml|€|ℓ|g|kg|m)$/.test(unit) ? `${text} ${unit}` : text);
const aYT = (c: AC, v: number) => (c.money ? eur2(v) : c.yUnit === "h" ? hours(v) : `${f(v)} ${c.yUnit}`);
function hours(v: number): string {
  if (isInt(v)) return v === 1 ? "1 Stunde" : `${f(v)} Stunden`;
  return `${f(v)} Stunden`;
}
/** y = K / x mit höchstens 2 Nachkommastellen (bzw. ganzzahlig) */
const okY = (c: AC, K: number, x: number) => (c.decY ? decOk(K / x, 2) && (c.money || decOk(K / x, 2)) : isInt(K / x));
const antiMist = (c: AC, K: number, x0: number, y0: number, x: number): Mistake[] => [
  m(rnd((y0 * x) / x0), `Das wäre proportional gerechnet. Hier gilt: ${c.rel}`),
  m(rnd(y0 - (x - x0)), "Nicht subtrahieren – rechne über das Produkt x · y."),
  m(K, `Das ist das Produkt (${f(K)}). Teile es noch durch ${f(x)}.`),
];

// antiprop-tabelle-ergaenzen -------------------------------------------------

function antiTabelle(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Start bei 2 oder 3; die anderen Werte sind das 2-, 3-, 4-, 5- oder 10-Fache
    const c = pick(rng, ANTI.filter((a) => ["geschenk", "fruchtgummi", "futter", "flyer"].includes(a.id)));
    const b = pick(rng, [2, 3]);
    const y0 = pick(rng, c.id === "futter" ? [60, 120] : c.id === "flyer" ? [60, 120] : c.id === "geschenk" ? [20, 30, 40, 60] : [20, 30, 40, 60]);
    const K = b * y0;
    const mults = sortedSample(rng, [2, 3, 4, 5, 10].filter((q) => isInt(y0 / q)), 3);
    const xs = [b, ...mults.map((q) => b * q)];
    return {
      intro: [text(`Die Zuordnung ist antiproportional: doppelt so viele – halb so viel. ${c.rel}`)],
      steps: [{ ...step(
        "Vervollständige die Tabelle.",
        [hTable(c.xHead, c.yHead, xs.map((x) => [f(x)]), xs.map((x, i) => (i === 0 ? [aY(c, y0)] : [g(rnd(K / x), [m(y0 * (x / b), "Das wäre proportional. Hier gilt: doppelt so viele – halb so viel."), m(y0 - (x - b), "Nicht subtrahieren – teile durch den Faktor."), m(K, "Das wäre der Wert für 1. Teile noch.")], { dec: c.money })])))],
        `Bei ${b} sind es ${aYT(c, y0)}. Wie oft steckt ${b} in ${xs[1]}, und was heißt das für den Wert?`,
        mults.map((q) => `${b * q} ist das ${q}-Fache von ${b}: ${aY(c, y0)} : ${q} = ${aY(c, y0 / q)}`).join("; "),
      ), hintRetry: `Vergleiche ${b} und ${xs[1]}: ${xs[1]} : ${b} = ${xs[1] / b}. So vielmal so viele, also teilst du ${aYT(c, y0)} durch ${xs[1] / b}.` }],
      context: "anti-tabelle: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, ANTI);
    for (let t = 0; t < 40; t++) {
      const K = pick(rng, c.Ks);
      const xs = sortedSample(rng, c.xs.filter((x) => okY(c, K, x) && isInt(K / x) || (c.money && decOk(K / x, 2))), 4);
      if (xs.length < 4) continue;
      const i0 = randInt(rng, 0, 3);
      const y0 = rnd(K / xs[i0]);
      return {
        intro: [text("Die Zuordnung ist antiproportional.")],
        steps: [{ ...step(
          "Vervollständige die Tabelle.",
          [hTable(c.xHead, c.yHead, xs.map((x) => [f(x)]), xs.map((x, i) => (i === i0 ? [aY(c, y0)] : [g(rnd(K / x), antiMist(c, K, xs[i0], y0, x), { dec: c.money || c.decY })])))],
          `Berechne aus ${f(xs[i0])} und ${aY(c, y0)} das Produkt. Es ist bei allen Paaren gleich.`,
          `${f(xs[i0])} · ${aY(c, y0)} = ${f(K)}; ` + xs.filter((_, i) => i !== i0).map((x) => `${f(K)} : ${f(x)} = ${aY(c, K / x)}`).join("; "),
        ), hintRetry: `Rechne zuerst ${f(xs[i0])} · ${aY(c, y0)}. Dieses Produkt teilst du durch jeden oberen Wert.` }],
        context: "anti-tabelle: " + c.id,
      };
    }
  }
  // Stufe 3: Kommazahlen, Rechtecke, auch Ausgangswerte fehlen
  if (rng() < 0.5) {
    const A = pick(rng, [12, 18, 24, 36, 30, 20]);
    const cand = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 7.5, 10, 12].filter((a) => decOk(A / a, 2) && A / a >= 1);
    const ls = sortedSample(rng, cand, 5);
    const gapX = new Set(shuffle(rng, [1, 2, 3, 4]).slice(0, 2));
    return {
      intro: [text(`Alle Rechtecke in der Tabelle haben den Flächeninhalt ${A} cm².`)],
      steps: [{ ...step(
        "Vervollständige die Tabelle.",
        [hTable("Länge (cm)", "Breite (cm)",
          ls.map((l, i) => (gapX.has(i) ? [g(l, [m(rnd(A - A / l), "Nicht subtrahieren: Länge · Breite = Flächeninhalt.")], { dec: true })] : [f(l)])),
          ls.map((l, i) => (gapX.has(i) ? [f(A / l)] : [g(rnd(A / l), [m(rnd(A - l), "Nicht subtrahieren: Länge · Breite = Flächeninhalt."), m(rnd(2 * A / l), "Beim Rechteck gilt Länge · Breite = Flächeninhalt – nichts verdoppeln.")], { dec: true })])))],
        `Länge · Breite ist immer ${A}. Teile ${A} durch den bekannten Wert.`,
        ls.map((l) => `${f(l)} · ${f(A / l)} = ${A}`).join("; "),
      ), hintRetry: gapX.has(0)
        ? `In der ersten Spalte ist die Breite ${f(A / ls[0])} bekannt. Teile ${A} durch diese Breite.`
        : `In der ersten Spalte ist die Länge ${f(ls[0])} bekannt. Teile ${A} durch diese Länge.` }],
      context: "anti-tabelle: rechteck",
    };
  }
  const c = pick(rng, ANTI.filter((a) => a.decY));
  for (let t = 0; t < 60; t++) {
    const K = pick(rng, c.Ks);
    const xs = sortedSample(rng, c.xs.filter((x) => decOk(K / x, 2)), 5);
    if (xs.length < 5 || xs.every((x) => isInt(K / x))) continue;
    const i0 = xs.findIndex((x) => isInt(K / x));
    if (i0 < 0) continue;
    const y0 = K / xs[i0];
    const gapX = new Set(shuffle(rng, [0, 1, 2, 3, 4].filter((i) => i !== i0)).slice(0, 1));
    return {
      intro: [text("Die Zuordnung ist antiproportional.")],
      steps: [{ ...step(
        "Vervollständige die Tabelle.",
        [hTable(c.xHead, c.yHead,
          xs.map((x, i) => (gapX.has(i) ? [g(x, [m(rnd((x * y0) / K), "Umgekehrt: Teile das Produkt durch den bekannten Wert.")])] : [f(x)])),
          xs.map((x, i) => (i === i0 || gapX.has(i) ? [aY(c, K / x)] : [g(rnd(K / x), antiMist(c, K, xs[i0], y0, x), { dec: true })])))],
        `Berechne aus ${f(xs[i0])} und ${aY(c, y0)} das Produkt. Fehlt oben ein Wert, teile das Produkt durch den unteren Wert.`,
        `${f(xs[i0])} · ${aY(c, y0)} = ${f(K)}; ` + xs.filter((_, i) => i !== i0).map((x, _i) => (gapX.has(xs.indexOf(x)) ? `${f(K)} : ${aY(c, K / x)} = ${f(x)}` : `${f(K)} : ${f(x)} = ${aY(c, K / x)}`)).join("; "),
      ), hintRetry: `Rechne zuerst ${f(xs[i0])} · ${aY(c, y0)} = ${f(K)}. Mit diesem Produkt kommst du an jede fehlende Stelle.` }],
      context: "anti-tabelle: " + c.id,
    };
  }
  return antiTabelle(2, rng);
}

// antiprop-produkt-pruefen ---------------------------------------------------

const ANTI_YESNO = ["antiproportional", "nicht antiproportional"];

function produktPruefen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const c = level === 1 ? null : pick(rng, ANTI);
    const K = c ? pick(rng, c.Ks) : pick(rng, [12, 24, 60]);
    const pool = c ? c.xs.filter((x) => okY(c, K, x) && (c.money || isInt(K / x))) : [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].filter((x) => isInt(K / x) && x < K);
    if (pool.length < 4) return produktPruefen(level, rng);
    const xs = sortedSample(rng, pool, 4);
    const anti = level === 1 ? rng() < 0.6 : rng() < 0.5;
    const w = randInt(rng, 1, 3);
    const ys = xs.map((x) => rnd(K / x));
    // Ausreißer deutlich (mindestens 15 %), damit er nicht wie ein Messfehler wirkt
    if (!anti) {
      const q = pick(rng, [1.2, 1.25, 1.5, 0.8, 0.75]);
      ys[w] = c && c.money ? rnd(Math.round(ys[w] * q * 2) / 2) : Math.round(ys[w] * q);
      if (Math.abs(ys[w] * xs[w] - K) < 0.15 * K || ys[w] <= 0) return produktPruefen(level, rng);
    }
    const ps = xs.map((x, i) => rnd(x * ys[i]));
    const xHead = c ? c.xHead : "x", yHead = c ? c.yHead : "y";
    const cell = (v: number) => (c ? aY(c, v) : f(v));
    return {
      intro: [text("Prüfe, ob die Zuordnung antiproportional ist.")],
      steps: [
        step("Berechne die Produkte x · y.", [hTableRows(xHead, xs.map((x) => [f(x)]), [{ head: yHead, cells: ys.map((y) => [cell(y)]) }, { head: "x · y", cells: ps.map((p, i) => [g(p, [mr(rnd(ys[i] / xs[i]), "Multiplizieren, nicht teilen.", i + 1), mr(rnd(xs[i] + ys[i]), "Multiplizieren, nicht addieren.", i + 1)], { dec: !!c && c.money })]) }])], `Multipliziere in jeder Spalte oben mit unten, beginnend mit ${f(xs[0])} · ${cell(ys[0])}.`, xs.map((x, i) => `${f(x)} · ${cell(ys[i])} = ${f(ps[i])}`).join("; "), [
          W("Vorgehen", "Für jede Spalte wird der obere Wert mit dem unteren Wert multipliziert."),
          ...xs.map((x, i) => W(`Spalte ${f(x)}`, "Oben mal unten.", `${f(x)} · ${cell(ys[i])} = ${f(ps[i])}`)),
        ]),
        step("Ist die Zuordnung antiproportional?", [fixedChoiceM(ANTI_YESNO, anti ? 0 : 1, [om(
          anti ? 1 : 0, "Schau dir alle Produkte aus dem ersten Schritt an: Sind sie gleich?",
          anti ? `Alle Produkte sind ${f(K)}, also gleich. Damit gilt die Bedingung für antiproportional in jeder Spalte.` : `Bei ${f(xs[w])} ist das Produkt ${f(ps[w])} und nicht ${f(K)}. Ein einziges abweichendes Produkt genügt: Dann sind nicht alle gleich.`,
          anti ? `Alle Produkte sind gleich (${f(K)}).` : `Bei ${f(xs[w])} weicht das Produkt ab: ${f(ps[w])} statt ${f(K)}.`, 1,
          { tag: anti ? "Produkte gleich übersehen" : "Abweichung übersehen", rule: "Antiproportional heißt: Alle Produkte x · y sind gleich.", next: "Vergleiche die Produkte der Reihe nach mit dem ersten." },
        )])], `Vergleiche die ${xs.length} Produkte aus Schritt 1: Sind alle gleich oder weicht eins ab?`, anti ? `Alle Produkte sind ${f(K)} – antiproportional.` : `Bei ${f(xs[w])} ist das Produkt ${f(ps[w])} statt ${f(K)} – nicht antiproportional.`, [
          W("Produkte vergleichen", "Bei einer antiproportionalen Zuordnung müssen alle Produkte x · y gleich sein.", `x · y = ${ps.map(f).join(" | ")}`),
          W("Urteil", anti ? `Alle Produkte sind ${f(K)}. Die Zuordnung ist antiproportional.` : `Bei ${f(xs[w])} ist das Produkt ${f(ps[w])} statt ${f(K)}. Nicht alle Produkte sind gleich – nicht antiproportional.`),
        ]),
      ],
      context: "produkt: " + (c ? c.id : "zahlen"),
    };
  }
  const opts = ["genau antiproportional", "antiproportional bis auf Rundungen", "nicht antiproportional"];
  const kind = pick(rng, ["summe", "runde", "tank", "echt"]);
  const prodMist = (x: number, y: number) => [m(rnd(x + y), "Multiplizieren, nicht addieren."), m(rnd(Math.abs(x - y)), "Multiplizieren, nicht subtrahieren.")];
  if (kind === "runde" || kind === "echt") {
    const D = pick(rng, [600, 900, 1000, 1200]);
    const round = kind === "runde";
    const pool = [60, 70, 80, 90, 100, 120, 150, 200].filter((v) => D / v >= 3 && D / v <= 20 && (round || decOk(D / v, 1)));
    const xs = sortedSample(rng, pool, 4);
    if (xs.length < 4) return produktPruefen(level, rng);
    const ys = xs.map((v) => Math.round(rnd((D / v) * 10)) / 10);
    if (round && ys.every((y, i) => rnd(y * xs[i]) === D)) return produktPruefen(level, rng);
    const ps = xs.map((x, i) => rnd(x * ys[i]));
    return {
      intro: [text(`Laufzeiten für eine ${D}-m-Strecke bei verschiedenen Tempos (Zeit auf eine Nachkommastelle):`)],
      steps: [
        step("Berechne die Produkte x · y.", [hTableRows("Tempo (m/min)", xs.map((x) => [f(x)]), [{ head: "Zeit (min)", cells: ys.map((y) => [f(y)]) }, { head: "x · y", cells: ps.map((p, i) => [g(p, prodMist(xs[i], ys[i]).map((mm) => ({ ...mm, row: i + 1 })), { dec: true })]) }])], `Multipliziere oben mal unten, beginnend mit ${f(xs[0])} · ${f(ys[0])}.`, xs.map((x, i) => `${x} · ${f(ys[i])} = ${f(ps[i])}`).join("; "), [
          W("Vorgehen", "Für jede Spalte wird der obere Wert mit dem unteren Wert multipliziert."),
          ...xs.map((x, i) => W(`Spalte ${f(x)}`, "Oben mal unten.", `${x} · ${f(ys[i])} = ${f(ps[i])}`)),
        ]),
        step("Wie beurteilst du die Zuordnung?", [fixedChoiceM(opts, round ? 1 : 0, round ? [
          om(0, "Prüfe: Sind die Produkte wirklich alle genau gleich?", `Die Produkte weichen um ein paar Einheiten von ${D} ab. Die Zeiten sind nämlich auf eine Nachkommastelle gerundet.`, `Nicht ganz genau gleich, aber alle nahe ${D}: gerundete Zeiten.`, 1, { tag: "Rundung übersehen", rule: "Sind die Produkte nur wegen des Rundens nicht ganz gleich, gilt die Zuordnung als antiproportional bis auf Rundungen.", next: "Vergleiche die Produkte mit dem genauen Wert und überlege, woher kleine Abweichungen kommen." }),
          om(2, "Prüfe: Wie stark weichen die Produkte voneinander ab?", `Alle Produkte liegen sehr nah bei ${D}. Die kleinen Abweichungen kommen vom Runden der Zeiten und nicht von einer anderen Regel.`, `Alle Produkte liegen nahe bei ${D}: nur Rundungsunterschiede.`, 1, { tag: "Abweichung überschätzt", rule: "Deutlich verschiedene Produkte sprechen gegen antiproportional, kleine Rundungsunterschiede nicht.", next: "Vergleiche das größte und das kleinste Produkt: Ist der Unterschied groß?" }),
        ] : [
          om(1, "Prüfe: Stammen die Abweichungen der Produkte von einer Rundung?", `Alle Produkte sind genau ${D}. Es gibt keine Abweichung, die man Rundung nennen könnte.`, `Alle Produkte sind genau ${D}.`, 1, { tag: "Rundung vermutet", rule: "Sind alle Produkte genau gleich, ist die Zuordnung genau antiproportional.", next: "Prüfe, ob die Produkte wirklich ganz genau gleich sind." }),
          om(2, "Prüfe noch einmal, ob die Produkte wirklich verschieden sind.", `Alle Produkte sind gleich (${D}). Damit ist die Bedingung für antiproportional in jeder Spalte erfüllt.`, `Alle Produkte sind gleich (${D}).`, 1, { tag: "Produkte gleich übersehen", rule: "Antiproportional heißt: Alle Produkte x · y sind gleich.", next: "Vergleiche die Produkte der Reihe nach mit dem ersten." }),
        ])], `Vergleiche die ${xs.length} Produkte: Liegen alle genau bei ${D}, nur fast oder ganz verschieden?`, round ? `Die Produkte liegen alle nahe bei ${D}. Die Abweichungen kommen vom Runden – bis auf Rundungen antiproportional.` : `Alle Produkte sind genau ${D} – antiproportional.`, [
          W("Produkte vergleichen", round ? `Die Produkte liegen alle nahe bei ${D}, sind aber nicht ganz gleich.` : `Alle Produkte sind gleich: ${D}.`, `x · y = ${ps.map(f).join(" | ")}`),
          W("Woher kommen Abweichungen?", round ? "Die Zeiten sind auf eine Nachkommastelle gerundet. Deshalb sind die Produkte nicht ganz genau gleich." : "Es gibt keine Abweichung, die man erklären müsste."),
          W("Urteil", round ? "Die Produkte sind fast gleich: antiproportional bis auf Rundungen." : "Alle Produkte stimmen genau überein: genau antiproportional."),
        ]),
      ],
      context: "produkt: " + kind,
    };
  }
  let xs: number[], ys: number[], intro: string, xHead: string, yHead: string, why: string;
  if (kind === "summe") {
    xs = sortedSample(rng, [10, 20, 30, 100, 200, 300], 4);
    ys = xs.map((x) => 365 - x);
    intro = "In einem Jahr (365 Tage) gilt:";
    xHead = "Tage seit Silvester"; yHead = "Tage bis Silvester";
    why = "Die Produkte sind verschieden. Hier ist die Summe immer 365 – je mehr, desto weniger, aber nicht antiproportional.";
  } else {
    const T = pick(rng, [40, 45, 50, 60]);
    const v = pick(rng, [5, 6, 8]);
    xs = sortedSample(rng, [100, 200, 300, 400, 500].filter((d) => T - (v * d) / 100 > 0 && isInt((v * d) / 100)), 4);
    if (xs.length < 4) return produktPruefen(level, rng);
    ys = xs.map((d) => T - (v * d) / 100);
    intro = `Ein Auto startet mit ${T} Litern im Tank und verbraucht ${v} Liter auf 100 km.`;
    xHead = "gefahrene Strecke (km)"; yHead = "Benzin im Tank (ℓ)";
    why = "Die Produkte sind verschieden. Je weiter man fährt, desto weniger ist im Tank – aber nicht antiproportional.";
  }
  const ps = xs.map((x, i) => x * ys[i]);
  return {
    intro: [text(intro)],
    steps: [
      step("Berechne die Produkte x · y.", [hTableRows(xHead, xs.map((x) => [f(x)]), [{ head: yHead, cells: ys.map((y) => [f(y)]) }, { head: "x · y", cells: ps.map((p, i) => [g(p, prodMist(xs[i], ys[i]).map((mm) => ({ ...mm, row: i + 1 })))]) }])], `Multipliziere oben mal unten, beginnend mit ${f(xs[0])} · ${f(ys[0])}.`, xs.map((x, i) => `${f(x)} · ${f(ys[i])} = ${f(ps[i])}`).join("; "), [
        W("Vorgehen", "Für jede Spalte wird der obere Wert mit dem unteren Wert multipliziert."),
        ...xs.map((x, i) => W(`Spalte ${f(x)}`, "Oben mal unten.", `${f(x)} · ${f(ys[i])} = ${f(ps[i])}`)),
      ]),
      step("Wie beurteilst du die Zuordnung?", [fixedChoiceM(opts, 2, [
        om(0, "Prüfe: Sind die Produkte wirklich alle gleich?", `Die Produkte sind verschieden: Sie reichen von ${f(Math.min(...ps))} bis ${f(Math.max(...ps))}. Genau antiproportional müssten alle gleich sein.`, `Die Produkte reichen von ${f(Math.min(...ps))} bis ${f(Math.max(...ps))}: nicht alle gleich.`, 1, { tag: "Produkte verschieden", rule: "Antiproportional heißt: Alle Produkte x · y sind gleich.", next: "Vergleiche das größte und das kleinste Produkt." }),
        om(1, "Prüfe: Sind die Abweichungen der Produkte klein genug für Rundungsfehler?", `Die Produkte unterscheiden sich stark (${f(Math.min(...ps))} bis ${f(Math.max(...ps))}). Das sind keine Rundungsfehler, sondern eine andere Regel.`, `Die Abweichungen sind zu groß für Rundungen.`, 1, { tag: "Regel als Rundung", rule: "Rundungsfehler sind klein. Große Unterschiede sprechen gegen antiproportional.", next: "Überlege, ob die Unterschiede nur vom Runden kommen oder viel größer sind." }),
      ])], `Vergleiche die ${xs.length} Produkte: genau gleich, fast gleich oder ganz verschieden?`, why, [
        W("Produkte vergleichen", "Bei einer antiproportionalen Zuordnung müssten alle Produkte gleich sein.", `x · y = ${ps.map(f).join(" | ")}`),
        W("Woher kommen die Unterschiede?", why),
        W("Urteil", "Die Produkte sind deutlich verschieden: nicht antiproportional."),
      ]),
    ],
    context: "produkt: " + kind,
  };
}

// antiprop-vorschrift --------------------------------------------------------

function antiVorschrift(level: Level, rng: Rng): Draft {
  const c = pick(rng, ANTI);
  const K = pick(rng, c.Ks);
  const pool = c.xs.filter((x) => isInt(K / x) || (c.money && decOk(K / x, 2)));
  const xs = sortedSample(rng, pool, 3);
  if (xs.length < 3) return antiVorschrift(level, rng);
  const table = hTable(c.xHead, c.yHead, xs.map((x) => [f(x)]), xs.map((x) => [aY(c, K / x)]));
  const ruleStep = { ...step(
    "Bestimme das Produkt k und ergänze die Zuordnungsvorschrift.",
    [text("y = ", g(K, [m(rnd(K / xs[0]), "Das ist ein y-Wert aus der Tabelle. Gesucht ist das Produkt x · y."), m(rnd(K * xs[0]), "Malnehmen ist der falsche Schritt: Bei antiproportionalen Zuordnungen ist das Produkt x · y konstant."), m(rnd(xs[0] + K / xs[0]), "Nicht addieren: Bilde das Produkt x · y aus einem Wertepaar.")], { width: 4 }), " : x")],
    `Multipliziere ein Wertepaar aus der Tabelle, etwa ${f(xs[0])} · ${aY(c, K / xs[0])}.`,
    `${f(xs[0])} · ${aY(c, K / xs[0])} = ${f(K)}, also y = ${f(K)} : x`,
    [
      W("Produkt bilden", "Bei einer antiproportionalen Zuordnung ist das Produkt x · y bei jedem Wertepaar gleich. Man nimmt ein Wertepaar aus der Tabelle.", `${f(xs[0])} · ${aY(c, K / xs[0])} = ${f(K)}`),
      W("Vorschrift aufschreiben", `Das Produkt ist der feste Wert k in y = k : x.`, `y = ${f(K)} : x`),
    ],
  ), hintRetry: `Bei x = ${f(xs[0])} steht y = ${aY(c, K / xs[0])}. In y = k : x heißt das: ${aY(c, K / xs[0])} = k : ${f(xs[0])}.` };
  if (level === 1) return { intro: [text("Die Zuordnung ist antiproportional."), table], steps: [ruleStep], context: "anti-vorschrift: " + c.id };
  if (level === 2) {
    return {
      intro: [text("Die Zuordnung ist antiproportional."), table],
      steps: [
        ruleStep,
        step(`Was bedeutet k = ${f(K)} in dieser Situation?`, [(() => {
          const node = choice(rng, [c.meaning[0]], c.meaning.slice(1)) as Extract<Content, { t: "choice" }>;
          node.mistakes = node.options.flatMap((o, k) => k === node.answer[0] ? [] : [om(
            k, "Denk an k = x · y: Was steht in der Tabelle bei jedem Wertepaar für das Produkt?",
            `„${o}“ ist einer der beiden Faktoren x oder y und ändert sich von Wertepaar zu Wertepaar. Das Produkt k dagegen bleibt immer gleich.`,
            `„${o}“ ist ein Faktor des Produkts, nicht das Produkt selbst.`, 1,
            { tag: "Faktor statt Produkt", rule: "k = x · y ist das Produkt aus Ausgangswert und zugeordnetem Wert.", next: "Überlege, was das Produkt aus den beiden Größen dieser Situation bedeutet." },
          )]);
          return node;
        })()], `Was bedeutet der feste Wert ${f(K)} hier? Stell dir vor, x wäre 1.`, `x · y = ${f(K)} gibt an: ${c.meaning[0]}.`, [
          W("Produkt betrachten", `In y = ${f(K)} : x ist ${f(K)} das Produkt x · y bei jedem Wertepaar.`),
          W("Bedeutung", `Für x = 1 ist y = ${f(K)}. Das bedeutet: ${c.meaning[0]}.`),
        ]),
      ],
      context: "anti-bedeutung: " + c.id,
    };
  }
  // Stufe 3: Punkte prüfen
  const k = pick(rng, [8, 12, 18, 24, 30, 36]);
  const divs = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12].filter((d) => isInt(k / d));
  const good = shuffle(rng, divs).slice(0, 2).map((x) => ({ x, y: k / x }));
  const decGood = pick(rng, [0.5, 1.5, 2.5, 5, 4, 8, 16].filter((x) => decOk(k / x, 2) && !isInt(k / x)).concat([]));
  if (decGood !== undefined) good.push({ x: decGood, y: rnd(k / decGood) });
  const bad = [
    { x: pick(rng, [3, 7, 9]), y: 0 }, { x: pick(rng, divs), y: 0 }, { x: 2, y: 0 },
  ].map((p, i) => ({ x: p.x, y: i === 0 ? rnd(Math.round((k / p.x) * 10) / 10 + 0.1) : i === 1 ? k * p.x : rnd(k - 2) }));
  const all = [...good, ...bad].filter((p, i, arr) => arr.findIndex((q) => q.x === p.x && q.y === p.y) === i);
  const lab = (p: { x: number; y: number }) => `(${f(p.x)} | ${f(p.y)})`;
  const correct = all.filter((p) => Math.abs(p.x * p.y - k) < 1e-9).map(lab);
  const wrong = all.filter((p) => Math.abs(p.x * p.y - k) > 1e-9).map(lab);
  if (correct.length < 2 || wrong.length < 2) return antiVorschrift(level, rng);
  const pointsNode = choice(rng, correct, wrong, true) as Extract<Content, { t: "choice" }>;
  const allLabels = all.map(lab);
  pointsNode.mistakes = pointsNode.options.map((label, oi) => {
    const p = all[allLabels.indexOf(label)];
    const ok = Math.abs(p.x * p.y - k) < 1e-9;
    const row = allLabels.indexOf(label) + 1;
    return om(
      oi,
      ok ? "Prüfe auch die Punkte, die du nicht angekreuzt hast: Rechne x · y." : "Rechne für diesen Punkt x · y und vergleiche mit dem festen Wert k.",
      ok ? `${f(p.x)} · ${f(p.y)} = ${f(p.x * p.y)}. Das ist der feste Wert k, also gehört der Punkt zur Zuordnung.` : `${f(p.x)} · ${f(p.y)} = ${f(p.x * p.y)}. Das ist nicht der feste Wert k, also liegt der Punkt nicht auf dem Graphen.`,
      `${f(p.x)} · ${f(p.y)} = ${f(p.x * p.y)}${ok ? " ✓" : " ✗"}`,
      row,
      { tag: ok ? "Punkt vergessen" : "Punkt nicht geprüft", rule: `Ein Punkt gehört zu y = ${k} : x, wenn x · y = ${k} ist.`, next: "Multipliziere bei jedem Punkt x mit y und vergleiche mit k." },
    );
  });
  return {
    intro: [text(`Eine antiproportionale Zuordnung hat die Vorschrift y = ${k} : x.`)],
    steps: [step(
      "Welche Punkte gehören zur Zuordnung? Wähle alle aus.",
      [pointsNode],
      `Ein Punkt gehört dazu, wenn x · y = ${k} ist.`,
      all.map((p) => `${f(p.x)} · ${f(p.y)} = ${f(p.x * p.y)}${Math.abs(p.x * p.y - k) < 1e-9 ? " ✓" : " ✗"}`).join("; "),
      [
        W("Bedingung", `Aus y = ${k} : x folgt x · y = ${k}. Ein Punkt gehört genau dann dazu, wenn das Produkt seiner Koordinaten ${k} ist.`),
        ...all.map((p) => W(lab(p), "x mal y rechnen und mit k vergleichen.", `${f(p.x)} · ${f(p.y)} = ${f(p.x * p.y)}${Math.abs(p.x * p.y - k) < 1e-9 ? " ✓" : " ✗"}`)),
      ],
    )],
    context: "anti-punkte",
  };
}

// antiprop-situation ---------------------------------------------------------

const GROUPS3 = ["proportional", "antiproportional", "keins von beiden"];
const SIT_ANTI = [
  "Anzahl Kinder → Fruchtgummis pro Kind (eine Tüte wird gerecht geteilt)",
  "Anzahl gleicher Pumpen → Zeit, bis ein Becken leer ist",
  "Geschwindigkeit → Fahrzeit für eine feste Strecke",
  "Anzahl Pferde → Tage, die ein Heuvorrat reicht",
  "Anzahl Personen → Anteil jedes Einzelnen an den Kosten eines Geschenks",
  "Anzahl Gläser → Saftmenge pro Glas (ein voller Krug)",
  "Länge eines Rechtecks → Breite (Flächeninhalt immer 24 cm²)",
];
const SIT_NEITHER_EASY = ["Uhrzeit → Temperatur", "Alter eines Kindes → Körpergröße", "Alter eines Kindes → Schuhgröße", "Tag im Juli → Anzahl der Badegäste"];
const SIT_NEITHER_LESS = [
  "gefahrene Kilometer → Benzin, das noch im Tank ist",
  "Brenndauer einer Kerze → Restlänge der Kerze",
  "Tage seit Ferienbeginn → Tage bis Ferienende",
  "Anzahl gelesener Seiten → Seiten, die noch fehlen",
  "Alter eines Autos → Wert des Autos",
];
const REASONS = ["Zum Doppelten gehört das Doppelte.", "Zum Doppelten gehört die Hälfte.", "Der Wert bleibt immer gleich.", "Der Wert ändert sich, aber weder so noch so."];
const SIT_TRAPS3 = [
  { s: "Anzahl Musiker → Dauer eines Musikstücks", g: 2, r: 2 },
  { s: "Anzahl Kinder, die zusammen gehen → Zeit für den Schulweg", g: 2, r: 2 },
  { s: "Rechtecke mit Flächeninhalt 36 cm²: Länge → Umfang", g: 2, r: 3 },
  { s: "Rechtecke mit Umfang 20 cm: Länge → Breite", g: 2, r: 3 },
  { s: "Anzahl Spieler → Karten pro Spieler (32 Karten, jeder bekommt gleich viele)", g: 1, r: 1 },
  { s: "Anzahl gleich schnell arbeitender Maler → Zeit, um einen langen Zaun zu streichen", g: 1, r: 1 },
  { s: "Anzahl Eier im Topf → Kochzeit", g: 2, r: 2 },
  { s: "Anzahl Kinder → Gesamtpreis der Eintrittskarten (jede Karte kostet 5 €)", g: 0, r: 0 },
  { s: "Rechtecke mit Flächeninhalt 36 cm²: Länge → Breite", g: 1, r: 1 },
];

const antiTable = (rows: { s: string; g: number }[]): Content => ({
  t: "table", head: [["Zuordnung"], ["Art"]],
  rows: rows.map((r, i) => [[r.s], [judgeSelect(GROUPS3, r.g, r.s, i + 1, "Was passiert mit dem zugeordneten Wert, wenn sich der Ausgangswert verdoppelt: das Doppelte, die Hälfte oder etwas anderes?", "Proportional: zum Doppelten das Doppelte. Antiproportional: zum Doppelten die Hälfte. Sonst: keins von beiden.", "Verdopple den Ausgangswert in Gedanken und überlege, was mit dem zugeordneten Wert geschieht.")]]),
});
const antiWorked = (rows: { s: string; g: number }[]) => [
  W("Prüfregel", "Zum Doppelten das Doppelte: proportional. Zum Doppelten die Hälfte: antiproportional. Passt keins von beiden: keins von beiden."),
  ...rows.map((r, i) => W(labelOf(r.s, i), whyOf(r.s), `→ ${GROUPS3[r.g]}`)),
];

/**
 * Rechteck-Schar ohne Maße (F057): gleiche Fläche bzw. gleicher Umfang, maßstäblich zueinander und nach der Länge (Breite
 * im Bild) geordnet – man sieht, wie die Breite mit der Länge wechselt, aber keine Zahl. Zählt nicht zum Fingerabdruck.
 */
function rectFamily(sizes: [number, number][], caption: string, labels?: string[], note?: string): Content {
  const k = 0.3, gap = 0.7, top = Math.max(...sizes.map(([, b]) => b)) * k;
  let x = 0.5;
  const rects = sizes.map(([a, b]) => { const r = { k: "rect" as const, at: [x, 0.4] as Pt, w: a * k, h: b * k, fill: "accent" as const }; x += a * k + gap; return r; });
  // Lösungsweg: unter jedem Rechteck sein Wert (Umfang bzw. Seiten)
  const under = labels ? rects.map((r, i) => ({ k: "text" as const, at: [r.at[0] + r.w / 2, 0.25] as Pt, text: labels[i], place: "s" as const }))
    : note ? [{ k: "text" as const, at: [(x - gap + 0.5) / 2, 0.2] as Pt, text: note, place: "s" as const, color: "muted" as const }] : [];
  return keyless({ t: "sketch", width: x - gap + 0.5, height: top + 0.9, items: [...rects, ...under, { k: "text", at: [(x - gap + 0.5) / 2, top + 0.65], text: caption, bold: true }] });
}
/** Rechteck-Schar zu einer Zeile der Tabelle: Überschrift nennt die Zeile (das Bild gehört nur zu ihr); solved = mit Werten */
function familyFor(rowText: string, solved = false): Content | null {
  const fam = RECT_FAMILIES.find((f) => f.test.test(rowText));
  if (!fam) return null;
  const to = rowText.replace(/^.*→\s*/, "");
  // Lösungsweg: unter den Rechtecken nur die Zahlen (schmal, stoßen nicht aneinander); was sie bedeuten, steht in der Überschrift
  const labels = solved ? fam.sizes.map(([a, b]) => (to === "Umfang" ? `${2 * (a + b)} cm` : `${a} · ${b}`)) : undefined;
  const caption = solved ? `${fam.caption} – darunter ${to === "Umfang" ? "der Umfang" : "Länge · Breite"}` : fam.caption;
  return rectFamily(fam.sizes, caption, labels, `gehört zur Zeile: Länge → ${to}`);
}
const RECT_FAMILIES: { test: RegExp; sizes: [number, number][]; caption: string }[] = [
  { test: /^Rechtecke mit Flächeninhalt 36 cm²/, sizes: [[3, 12], [4, 9], [6, 6], [9, 4], [12, 3]], caption: "Rechtecke mit 36 cm² Flächeninhalt" },
  { test: /^Rechtecke mit Umfang 20 cm/, sizes: [[2, 8], [4, 6], [5, 5], [6, 4], [8, 2]], caption: "Rechtecke mit 20 cm Umfang" },
];

function antiSituation(level: Level, rng: Rng): Draft {
  let rows: { s: string; g: number }[];
  const hint = "Verdopple in jeder Zeile den linken Wert. Was passiert dann mit dem rechten Wert?";
  if (level === 1) rows = [...shuffle(rng, SIT_ANTI).slice(0, 2).map((s) => ({ s, g: 1 })), ...shuffle(rng, SIT_PROP).slice(0, 2).map((s) => ({ s, g: 0 })), { s: pick(rng, SIT_NEITHER_EASY), g: 2 }];
  else if (level === 2) rows = [...shuffle(rng, SIT_ANTI).slice(0, 2).map((s) => ({ s, g: 1 })), { s: pick(rng, SIT_PROP), g: 0 }, ...shuffle(rng, SIT_NEITHER_LESS).slice(0, 2).map((s) => ({ s, g: 2 }))];
  else {
    const traps = shuffle(rng, SIT_TRAPS3).slice(0, 4);
    rows = shuffle(rng, [...traps, { s: pick(rng, SIT_NEITHER_LESS), g: 2 }]);
    const t = traps[0];
    // je passender Zeile eine Rechteck-Schar, überschrieben mit genau dieser Zeile (F057); im Lösungsweg mit den Werten
    const families = rows.flatMap((r) => familyFor(r.s) ?? []);
    const worked = antiWorked(rows).map((w, i) => { const f = i > 0 ? familyFor(rows[i - 1].s, true) : null; return f ? { ...w, show: [f] } : w; });
    return {
      steps: [
        step("Ordne jede Zuordnung ein.", [...families, antiTable(rows)], hint, rows.map((r) => `${r.s}: ${GROUPS3[r.g]}`).join(" · "), worked),
        step(`Welche Begründung passt zu „${t.s}“?`, [fixedChoiceM(REASONS, t.r, REASONS.flatMap((o, k) => k === t.r ? [] : [om(
          k, "Stell dir vor, der Ausgangswert verdoppelt sich. Was passiert wirklich mit dem zugeordneten Wert?",
          `„${o}“ trifft bei dieser Zuordnung nicht zu. ${whyOf(t.s)}`,
          whyOf(t.s), 1,
          { tag: "Begründung passt nicht", rule: "Proportional: zum Doppelten das Doppelte. Antiproportional: zum Doppelten die Hälfte. Sonst: keins von beiden.", next: "Probiere die Verdopplung an einem Zahlenbeispiel aus dieser Situation aus." },
        )]))], "Stell dir vor, der Ausgangswert verdoppelt sich. Was passiert mit dem zugeordneten Wert?", `${REASONS[t.r]} Also: ${GROUPS3[t.g]}.`, [
          W("Ausgangswert verdoppeln", `Bei „${t.s}“ wird der Ausgangswert doppelt so groß. Was geschieht mit dem zugeordneten Wert?`, whyOf(t.s)),
          W("Begründung", REASONS[t.r], `→ ${GROUPS3[t.g]}`),
        ]),
      ],
      context: "anti-situation L3",
    };
  }
  rows = shuffle(rng, rows);
  return {
    steps: [step("Ordne jede Zuordnung ein.", [antiTable(rows)], hint, rows.map((r) => `${r.s}: ${GROUPS3[r.g]}`).join(" · "), antiWorked(rows))],
    context: `anti-situation L${level}`,
  };
}

// antiprop-gesamtgroesse -----------------------------------------------------

function pickAntiPair(rng: Rng, c: AC, needInt = false): { K: number; x1: number; x2: number } | null {
  for (let t = 0; t < 40; t++) {
    const K = pick(rng, c.Ks);
    const pool = c.xs.filter((x) => (needInt || !c.money ? isInt(K / x) : decOk(K / x, 2)) && (c.decY ? decOk(K / x, 2) : isInt(K / x)));
    if (pool.length < 2) continue;
    const [x1, x2] = shuffle(rng, pool).slice(0, 2);
    return { K, x1, x2 };
  }
  return null;
}

function gesamtgroesse(level: Level, rng: Rng): Draft {
  if (level === 3 && rng() < 0.5) {
    const A = pick(rng, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 60, 64, 72, 80, 90, 96, 100]);
    const pairs: [number, number][] = [];
    for (let a = 1; a * a <= A; a++) if (A % a === 0) pairs.push([a, A / a]);
    const what = pick(rng, [
      { id: "beet", t: `Ein rechteckiges Beet soll ${A} m² groß werden. Die Seiten sollen ganze Meter lang sein.`, u: "m" },
      { id: "plättchen", t: `Aus ${A} quadratischen Plättchen soll ein Rechteck gelegt werden.`, u: "Plättchen" },
      { id: "rechteck", t: `Gesucht sind alle Rechtecke mit ganzzahligen Seitenlängen (in cm) und dem Flächeninhalt ${A} cm².`, u: "cm" },
      { id: "terrasse", t: `Eine rechteckige Terrasse soll ${A} m² groß werden. Die Seiten sollen ganze Meter lang sein.`, u: "m" },
      { id: "kacheln", t: `Aus ${A} gleich großen Kacheln soll ein Rechteck gelegt werden. Alle Kacheln werden verwendet.`, u: "Kacheln" },
    ]);
    return {
      intro: [text(what.t)],
      steps: [step(
        "Trage alle Möglichkeiten ein – die kürzere Seite zuerst, der Größe nach. Nicht benötigte Zeilen bleiben leer.",
        [{ t: "table", head: [["kürzere Seite"], ["längere Seite"]], rows: [...pairs.map(([a, b]): Inline[][] => [[g(a, [m(b, "Hier steht die längere Seite. Trage zuerst die kürzere Seite ein.")])], [g(b, [m(A - a, "Länge · Breite ergibt den Flächeninhalt – nicht die Summe."), m(a, "Die Seiten sind vertauscht – links steht die kürzere Seite.")])]]), ...Array.from({ length: 6 - pairs.length }, (): Inline[][] => [[{ gap: "number", answer: 0, blank: true, width: 4 }], [{ gap: "number", answer: 0, blank: true, width: 4 }]])] }],
        `Welche Zahlenpaare ergeben multipliziert ${A}? Probiere die Zahlen der Größe nach, bis die kürzere Seite größer als die längere wäre.`,
        pairs.map(([a, b]) => `${a} · ${b}`).join(", ") + ` – ${pairs.length} Möglichkeiten`,
        [
          W("Bedingung", `Die beiden Seiten müssen multipliziert ${A} ergeben. Sie sind ganze Zahlen, also sucht man Zahlenpaare mit dem Produkt ${A}.`),
          W("Paare finden", "Man probiert 1, 2, 3 … der Reihe nach aus. Sobald die kürzere Seite größer wäre als die längere, ist man fertig.", ...pairs.map(([a, b]) => `${a} · ${b} = ${A}`)),
          W("Anzahl", `Es gibt ${pairs.length} Möglichkeiten.`),
        ],
      )],
      context: "gesamt: " + what.id,
    };
  }
  if (level === 3) {
    // Zwischendurch ändert sich die Anzahl
    const n1 = pick(rng, [6, 8, 10, 12, 15]);
    const d1 = pick(rng, [20, 24, 30, 36]);
    const after = pick(rng, [2, 4, 5, 6, 8].filter((d) => d < d1));
    const extra = pick(rng, [2, 3, 4, 5, 6].filter((e) => isInt((n1 * (d1 - after)) / (n1 + e))));
    if (extra === undefined) return gesamtgroesse(level, rng);
    const rest = (n1 * (d1 - after)) / (n1 + extra);
    return {
      intro: [text(`Ein Futtervorrat reicht für ${n1} Pferde ${d1} Tage. Nach ${after} Tagen kommen ${extra} Pferde dazu.`)],
      steps: [{ ...step(
        "Wie viele Tage reicht der restliche Vorrat dann noch?",
        [text(g(rest, [m((n1 * d1) / (n1 + extra), `Nach ${after} Tagen ist schon ein Teil gefressen. Wie viel reicht der Rest für ${n1} Pferde?`), m(rnd(((d1 - after) * (n1 + extra)) / n1), "Mehr Pferde – der Vorrat reicht kürzer, nicht länger.")]), " Tage")],
        `Für wie viele Tage reicht der Rest noch bei ${n1} Pferden? Rechne dann auf ${n1 + extra} Pferde um.`,
        `Rest: ${d1 - after} Tage für ${n1} Pferde = ${n1 * (d1 - after)} Pferde-Tage; ${n1 * (d1 - after)} : ${n1 + extra} = ${rest} Tage`,
        [
          W("Restvorrat", `Nach ${after} Tagen ist ein Teil verbraucht. Der Rest reicht für ${n1} Pferde noch ${d1 - after} Tage.`, `${d1} − ${after} = ${d1 - after}`),
          W("Pferde-Tage", `Der Rest entspricht ${n1} Pferden für ${d1 - after} Tage. Diese Gesamtgröße bleibt gleich, egal wie viele Pferde fressen.`, `${n1} · ${d1 - after} = ${n1 * (d1 - after)}`),
          W("Neue Pferdezahl", `Jetzt fressen ${n1 + extra} Pferde. Die Gesamtgröße wird durch die neue Zahl geteilt.`, `${n1 * (d1 - after)} : ${n1 + extra} = ${rest} Tage`),
        ],
      ), hintRetry: `Rechne zuerst ${d1} − ${after} = ${d1 - after} Tage für ${n1} Pferde: ${n1} · ${d1 - after} = ${n1 * (d1 - after)} Pferde-Tage. Diese Zahl teilst du dann durch ${n1 + extra}.` }],
      context: "gesamt: vorrat-wechsel",
    };
  }
  const c = pick(rng, ANTI);
  const p = pickAntiPair(rng, c);
  if (!p) return gesamtgroesse(level, rng);
  const { K, x1, x2 } = p;
  const y1 = rnd(K / x1), y2 = rnd(K / x2);
  const meaningStep = step(
    `Was bedeutet k = ${f(K)} in dieser Situation?`,
    [(() => {
      const node = choice(rng, [c.meaning[0]], c.meaning.slice(1)) as Extract<Content, { t: "choice" }>;
      node.mistakes = node.options.flatMap((o, k) => k === node.answer[0] ? [] : [om(
        k, "Denk an k = x · y: Was steht in der Tabelle bei jedem Wertepaar für das Produkt?",
        `„${o}“ ist einer der beiden Faktoren x oder y und ändert sich von Wertepaar zu Wertepaar. Das Produkt k dagegen bleibt immer gleich ${f(K)}.`,
        `„${o}“ ist ein Faktor des Produkts, nicht das Produkt selbst.`, 1,
        { tag: "Faktor statt Produkt", rule: "k = x · y ist das Produkt aus Ausgangswert und zugeordnetem Wert.", next: "Überlege, was das Produkt aus den beiden Größen dieser Situation bedeutet." },
      )]);
      return node;
    })()],
    `Was bedeutet der feste Wert ${f(K)} hier? Stell dir vor, x wäre 1.`,
    `${f(K)} ist das Produkt x · y und bedeutet: ${c.meaning[0]}.`,
    [
      W("Produkt deuten", `Bei jedem Wertepaar ist x · y = ${f(K)}. Das Produkt beschreibt hier: ${c.meaning[0]}.`),
      W("Bedeutung", `Für x = 1 wäre y = ${f(K)}. Das Produkt steht hier für: ${c.meaning[0]}.`),
    ],
  );
  if (level === 1) {
    const final = step(c.ask(x2), [text(g(y2, antiMist(c, K, x1, y1, x2), { dec: c.money || c.decY }), ` ${c.yUnit}`)], `Teile die Gesamtgröße ${f(K)} durch ${f(x2)}.`, `${f(K)} : ${f(x2)} = ${aY(c, y2)} ${c.yUnit}`, [
      W("Ansatz", `Das Produkt x · y bleibt gleich. Für ${f(x2)} als neuen Wert gilt also ${f(x2)} · y = ${f(K)}.`),
      W("Rechnung", "Die Gesamtgröße wird durch den neuen Wert geteilt.", `${uq(f(K), c.totalUnit)} : ${uq(f(x2), c.xUnit)} = ${aY(c, y2)} ${c.yUnit}`),
    ]);
    return {
      intro: [text(`${c.sent(x1, aYT(c, y1))} ${c.ask(x2)}`)],
      steps: [
        { ...step("Berechne zuerst die Gesamtgröße.", [text(`${c.total} `, g(K, [m(rnd(y1 / x1), "Multiplizieren, nicht teilen: x · y."), m(rnd(x1 + y1), "Multiplizieren, nicht addieren.")], { width: 4 }), ` ${c.totalUnit}`)], `Multipliziere die beiden bekannten Werte: ${f(x1)} · ${aY(c, y1)}.`, `${f(x1)} · ${aY(c, y1)} = ${f(K)} ${c.totalUnit}`, [
          W("Gesamtgröße", "Bei einer antiproportionalen Zuordnung ist das Produkt x · y immer gleich. Es ist die Gesamtgröße, die aufgeteilt wird."),
          W("Rechnung", "Die beiden bekannten Werte werden multipliziert.", `${uq(f(x1), c.xUnit)} · ${uq(aY(c, y1), c.yUnit)} = ${f(K)} ${c.totalUnit}`),
        ]), hintRetry: `Die Gesamtgröße ist das Produkt ${f(x1)} · ${aY(c, y1)}. Aufgeteilt wird sie danach durch ${f(x2)}.` },
        final,
        meaningStep,
      ],
      context: "gesamt: " + c.id,
    };
  }
  // Stufe 2: Rückwärtsfrage – gesucht ist die Anzahl (der Ausgangswert)
  if (!c.askX || !isInt(x2)) return gesamtgroesse(level, rng);
  return {
    intro: [text(c.sent(x1, aYT(c, y1)))],
    steps: [{ ...step(
      c.askX(aYT(c, y2)),
      [text(g(x2, [m(rnd((x1 * y2) / y1), `Das wäre proportional gerechnet. ${c.rel}`), m(K, `Das ist die Gesamtgröße ${f(K)}. Teile sie noch durch ${aY(c, y2)}.`), m(rnd(y2 * K), "Teilen, nicht malnehmen.")]), ` ${c.xUnit}`)],
      `Welche zwei bekannten Werte aus der Aufgabe musst du multiplizieren? Was ergibt ${f(x1)} · ${aY(c, y1)}?`,
      `${f(x1)} · ${aY(c, y1)} = ${f(K)}; ${f(K)} : ${aY(c, y2)} = ${f(x2)} ${c.xUnit}`,
      [
        W("Produkt bilden", "Bei einer antiproportionalen Zuordnung bleibt x · y bei jedem Wertepaar gleich.", `${f(x1)} ${c.xUnit} · ${aY(c, y1)} ${c.yUnit} = ${aY(c, K)} ${c.totalUnit}`),
        W("Durch den neuen Wert teilen", "Die Gesamtgröße wird durch den neuen zugeordneten Wert geteilt.", `${aY(c, K)} ${c.totalUnit} : ${aY(c, y2)} ${c.yUnit} = ${f(x2)} ${c.xUnit}`),
      ],
    ), hintRetry: y2 === 1 ? `Rechne zuerst das Produkt ${f(x1)} · ${aY(c, y1)}. Teile es dann durch ${aY(c, y2)}.` : `Rechne zuerst ${f(x1)} · ${aY(c, y1)} = ${f(K)} ${c.totalUnit}. Teile das Ergebnis dann durch ${aY(c, y2)}.` }, meaningStep],
    context: "gesamt rückwärts: " + c.id,
  };
}

// dreisatz-anti-schema -------------------------------------------------------

/** Lösungsweg: antiproportionale Dreisatz-Tabelle x1 → 1 → x2 (rechts jeweils das Gegenteil von links) */
function antiShow(c: AC, x1: number, x2: number, K: number): Content {
  return schemaShow(c.xHead, c.yHead, [f(x1), "1", f(x2)], [aY(c, rnd(K / x1)), aY(c, K), aY(c, rnd(K / x2))], [{ op: ":", n: x1, right: { op: "·", n: x1 } }, { op: "·", n: x2, right: { op: ":", n: x2 } }], [x1, 1, x2]);
}

function antiSchema(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, [
      { id: "maschinen", intro: (x: number, y: number) => `${x} gleiche Maschinen brauchen für einen Auftrag ${y} Tage.`, ask: (y: number) => `Wie viele Maschinen braucht man, um in ${y} Tagen fertig zu sein?`, left: "Zeit (Tage)", right: "Maschinen", ys: [2, 3, 4, 6], rel: "Weniger Zeit – dafür braucht man mehr Maschinen.", max: 30 },
      { id: "helfer", intro: (x: number, y: number) => `${x} Helfer stellen die Stühle fürs Schulfest in ${y} Stunden auf.`, ask: (y: number) => `Wie viele Helfer braucht man, um in ${y} Stunden fertig zu sein?`, left: "Zeit (h)", right: "Helfer", ys: [2, 3, 4], rel: "Weniger Zeit – dafür braucht man mehr Helfer.", max: 12 },
      { id: "pumpen", intro: (x: number, y: number) => `${x} gleiche Pumpen leeren ein Becken in ${y} Stunden.`, ask: (y: number) => `Wie viele Pumpen braucht man, um es in ${y} Stunden zu leeren?`, left: "Zeit (h)", right: "Pumpen", ys: [2, 3, 4, 6], rel: "Weniger Zeit – dafür braucht man mehr Pumpen.", max: 20 },
      { id: "busse", intro: (x: number, y: number) => `${x} Busse fahren je ${y}-mal, um alle Gäste zum Festplatz zu bringen.`, ask: (y: number) => `Wie viele Busse braucht man, wenn jeder nur ${y}-mal fahren soll?`, left: "Fahrten pro Bus", right: "Busse", ys: [2, 3, 4, 6], rel: "Weniger Fahrten pro Bus – dafür braucht man mehr Busse.", max: 20 },
    ]);
    for (let t = 0; t < 60; t++) {
      const x1 = randInt(rng, 2, 6), y1 = pick(rng, [4, 6, 8, 9, 12]);
      if (x1 === y1) continue;
      const K = x1 * y1;
      const y2 = pick(rng, c.ys.filter((v) => v !== y1 && isInt(K / v) && K / v <= c.max && K / v !== x1));
      if (y2 === undefined) continue;
      const x2 = K / y2;
      const lu = c.left.match(/\(([^)]+)\)/)?.[1] ?? "";
      const ru = c.right.match(/\(([^)]+)\)/)?.[1] ?? c.right;
      const midMist = [m(rnd(x1 / y1), "Antiproportional: Links wird geteilt, rechts malgenommen.")];
      const endMist = [m(K * y2, "Antiproportional: Links wird malgenommen, rechts geteilt."), m(rnd((x1 * y2) / y1), `Das wäre proportional gerechnet. ${c.rel}`)];
      return {
        intro: [text(`${c.intro(x1, y1)} ${c.ask(y2)}`)],
        steps: [{
          ...step(
            "Fülle die Dreisatz-Tabelle aus: Rechenschritte links, Rechenzeichen rechts und die Werte. Wähle deinen Zwischenwert selbst – oder lass die mittlere Zeile leer und rechne direkt. Der gesuchte Wert steht rechts.",
            [schemaChain(c.left, c.right, [
              { left: null, x: valT(y1), y: valT(x1), right: null },
              { left: { op: ":", n: y1, show: "free" }, x: { v: 1, show: "gap", dec: true }, y: valG(K, midMist, true), right: { op: "·", n: y1, show: "signSame" } },
              { left: { op: "·", n: y2, show: "free" }, x: valT(y2), y: valG(x2, endMist, false), right: { op: ":", n: y2, show: "signSame" } },
            ], { anti: true, free: [1] }, schema(c.left, c.right, [
              { left: null, x: valT(y1), y: valT(x1), right: null },
              { left: { op: ":", n: y1, show: "numgap" }, x: valT(1), y: valG(K, midMist, false), right: { op: "·", n: y1, show: "signSame" } },
              { left: { op: "·", n: y2, show: "numgap" }, x: valT(y2), y: valG(x2, endMist, false), right: { op: ":", n: y2, show: "signSame" } },
            ]))],
            `Links gehst du von ${y1} zu ${y2}. Welche Zwischenzahl teilt beide ohne Rest?`,
            `${y1} → 1: links : ${y1}, rechts · ${y1} → ${K}; 1 → ${y2}: links · ${y2}, rechts : ${y2} → ${x2}`,
            [
              W("Auf 1 zurückrechnen", `Links wird durch ${y1}${lu ? ` ${lu}` : ""} geteilt. Antiproportional: Rechts wird das Gegenteil gerechnet, also mit ${y1} malgenommen.`, `${x1} ${ru} · ${lu ? `${y1} ${lu}` : y1} = ${K}`),
              { ...W(`Auf ${y2} hochrechnen`, `Links wird mit ${y2}${lu ? ` ${lu}` : ""} malgenommen. Rechts wird das Gegenteil gerechnet, also durch ${y2} geteilt.`, `${K} : ${lu ? `${y2} ${lu}` : y2} = ${x2} ${ru}`), show: [schemaShow(c.left, c.right, [f(y1), "1", f(y2)], [f(x1), f(K), f(x2)], [{ op: ":", n: y1, right: { op: "·", n: y1 } }, { op: "·", n: y2, right: { op: ":", n: y2 } }], [y1, 1, y2])] },
              W("Andere Wege", "Jeder andere Zwischenwert ist auch richtig – oder du rechnest direkt in einem Schritt. Wichtig ist nur: Rechts rechnest du immer das Gegenteil von links, mit derselben Zahl."),
            ],
          ),
          hintRetry: `Links teilst du zuerst durch ${y1}. Rechts nimmst du dann mit ${y1} mal, statt zu teilen.`,
          keyInstruction: "Fülle die Dreisatz-Tabelle aus: Zahlen links, Rechenzeichen rechts und die Werte. Der gesuchte Wert steht rechts.",
        }],
        context: "anti-schema rückwärts: " + c.id,
      };
    }
  }
  const c = pick(rng, level === 1 ? ANTI.filter((a) => !a.money) : ANTI.filter((a) => a.decY));
  for (let t = 0; t < 60; t++) {
    const K = pick(rng, c.Ks);
    const pool = c.xs.filter((x) => (level === 1 ? isInt(K / x) : decOk(K / x, 2)));
    if (pool.length < 2) continue;
    const [x1, x2] = shuffle(rng, pool).slice(0, 2);
    const y1 = rnd(K / x1), y2 = rnd(K / x2);
    if (level === 2 && isInt(y1) && isInt(y2)) continue;
    if (x1 === y1) continue;
    const cell = (v: number) => aY(c, v);
    // Stufe 1: links die Zahlen als Lücken, rechts nur das Rechenzeichen · Stufe 2: links vorgegeben, rechts das Rechenzeichen
    const left = level === 1 ? "numgap" : "text";
    const right = level === 1 ? "signSame" : "sign";
    return {
      intro: [text(`${c.sent(x1, aYT(c, y1))} ${c.ask(x2)}`)],
      steps: [{ ...step(
        level === 1 ? "Fülle die Dreisatz-Tabelle aus: Zahlen links, Rechenzeichen rechts und die Werte." : "Ergänze die Rechenzeichen rechts und die Werte.",
        [schema(c.xHead, c.yHead, [
          { left: null, x: valT(x1), y: valT(y1, cell), right: null },
          { left: { op: ":", n: x1, show: left }, x: valT(1), y: valG(K, [m(rnd(y1 / x1), "Antiproportional: Rechts wird das Gegenteil gerechnet – malnehmen statt teilen.")], c.money || c.decY), right: { op: "·", n: x1, show: right } },
          { left: { op: "·", n: x2, show: left }, x: valT(x2), y: valG(y2, [m(rnd(K * x2), "Antiproportional: Links malnehmen heißt rechts teilen."), m(rnd((y1 * x2) / x1), `Das wäre proportional gerechnet. ${c.rel}`)], true), right: { op: ":", n: x2, show: right } },
        ])],
        `Links gehst du von ${x1} auf 1 und dann auf ${x2}. Rechts rechnest du jeweils das Gegenteil.`,
        `links : ${x1} → rechts · ${x1}: ${aY(c, y1)} · ${x1} = ${f(K)}; links · ${x2} → rechts : ${x2}: ${f(K)} : ${x2} = ${cell(y2)}`,
        [
          W("Auf 1 zurückrechnen", `${c.rel} Links wird durch ${x1} geteilt, rechts deshalb mit ${x1} malgenommen.`, `${uq(aY(c, y1), c.yUnit)} · ${uq(String(x1), c.xUnit)} = ${uq(f(K), c.totalUnit)}`),
          { ...W(`Auf ${x2} hochrechnen`, `Links wird mit ${x2} malgenommen, rechts deshalb durch ${x2} geteilt.`, `${uq(f(K), c.totalUnit)} : ${uq(String(x2), c.xUnit)} = ${uq(cell(y2), c.yUnit)}`), show: [antiShow(c, x1, x2, K)] },
        ],
      ), hintRetry: `Links: ${x1} : ${x1} = 1. Rechts rechnest du dafür ${aY(c, y1)} · ${x1}.` }],
      context: "anti-schema: " + c.id,
    };
  }
  return antiSchema(level, rng);
}

// dreisatz-anti-berechnen ----------------------------------------------------

function antiBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, [
      { id: "waffeln", xh: "Anzahl Kinder", yh: "Herzen je Kind", sent: (x: number, y: number) => `Ein Teller Waffelherzen wird gerecht verteilt. Bei ${x} Kindern bekommt jedes ${y} Herzen.`, ask: (x: number) => `Wie viele Herzen bekommt jedes Kind, wenn es ${x} Kinder sind?`, unit: "Herzen", sc: 1, more: "Mehr Kinder – jedes bekommt weniger.", less: "Weniger Kinder – jedes bekommt mehr." },
      { id: "fruchtgummi", xh: "Anzahl Kinder", yh: "Stück je Kind", sent: (x: number, y: number) => `Eine Tüte Fruchtgummis wird gerecht geteilt. Bei ${x} Kindern bekommt jedes ${y} Stück.`, ask: (x: number) => `Wie viele bekommt jedes Kind bei ${x} Kindern?`, unit: "Stück", sc: 1, more: "Mehr Kinder – jedes bekommt weniger.", less: "Weniger Kinder – jedes bekommt mehr." },
      { id: "murmeln", xh: "Anzahl Kinder", yh: "Murmeln je Kind", sent: (x: number, y: number) => `Murmeln werden gerecht verteilt: ${x} Kinder bekommen je ${y} Murmeln.`, ask: (x: number) => `Wie viele Murmeln bekommt jedes, wenn ${x} Kinder mitspielen?`, unit: "Murmeln", sc: 1, more: "Mehr Kinder – jedes bekommt weniger.", less: "Weniger Kinder – jedes bekommt mehr." },
      { id: "pizza", xh: "Anzahl Personen", yh: "Stücke je Person", sent: (x: number, y: number) => `Partypizzen werden aufgeteilt: Bei ${x} Personen bekommt jede ${y} Stücke.`, ask: (x: number) => `Wie viele Stücke bekommt jede Person bei ${x} Personen?`, unit: "Stücke", sc: 1, more: "Mehr Personen – jede bekommt weniger.", less: "Weniger Personen – jede bekommt mehr." },
      { id: "pferde", xh: "Anzahl Pferde", yh: "Zeit (Tage)", sent: (x: number, y: number) => `Ein Heuvorrat reicht für ${x} Pferde ${y} Tage.`, ask: (x: number) => `Wie lange reicht er für ${x} Pferde?`, unit: "Tage", sc: 1, more: "Mehr Pferde – der Vorrat reicht kürzer.", less: "Weniger Pferde – der Vorrat reicht länger." },
      { id: "fahrt", xh: "Tempo (km/h)", yh: "Zeit (h)", sent: (x: number, y: number) => `Bei ${x} km/h dauert eine Fahrt ${y} Stunden.`, ask: (x: number) => `Wie lange dauert sie bei ${x} km/h?`, unit: "h", sc: 10, more: "Schneller – die Fahrt dauert kürzer.", less: "Langsamer – die Fahrt dauert länger." },
    ]);
    const fac = pick(rng, [2, 3]);
    const up = rng() < 0.6;
    const xSmall = randInt(rng, 2, 4);
    const ySmall = randInt(rng, 2, 6) * (up ? fac : 1);
    const [u1, u2] = up ? [xSmall, xSmall * fac] : [xSmall * fac, xSmall];
    const K = up ? xSmall * ySmall : xSmall * fac * ySmall;
    const y1 = K / u1, y2 = K / u2;
    if (!isInt(y2)) return antiBerechnen(level, rng);
    const x1 = u1 * c.sc, x2 = u2 * c.sc;
    const rel = up ? c.more : c.less;
    const hint = up
      ? `Wievielmal so groß ist ${x2} wie ${x1}? Wird der gesuchte Wert dann größer oder kleiner als ${y1}?`
      : `Wievielmal so groß ist ${x1} wie ${x2}? Wird der gesuchte Wert dann größer oder kleiner als ${y1}?`;
    return {
      intro: [text(`${c.sent(x1, y1)} ${c.ask(x2)}`)],
      steps: [{ ...step("Berechne.", [text(g(y2, [m(y1 * (u2 / u1), `Das wäre proportional gerechnet. ${rel}`), m(y1 - (x2 - x1), "Nicht subtrahieren – wievielmal so viele sind es?")]), ` ${c.unit}`)], hint, `${x1} → ${x2} ist ${up ? "· " + fac : ": " + fac}, also ${y1} ${up ? ": " + fac : "· " + fac} = ${y2}`, [
        W("Faktor bestimmen", up ? `${x2} ist das ${fac}-Fache von ${x1}.` : `${x2} ist der ${fac}. Teil von ${x1}.`, `${x1} ${up ? "·" : ":"} ${fac} = ${x2}`),
        { ...W("Antiproportional rechnen", `${rel} Deshalb wird rechts das Gegenteil gerechnet: ${up ? "geteilt" : "malgenommen"}.`, `${y1} ${c.unit} ${up ? ":" : "·"} ${fac} = ${y2} ${c.unit}`), show: [schemaShow(c.xh, c.yh, [f(x1), f(x2)], [f(y1), f(y2)], [{ op: up ? "·" : ":", n: fac, right: { op: up ? ":" : "·", n: fac } }], [x1, x2])] },
      ]), hintRetry: y2 === fac ? `Bilde den Faktor ${up ? `${x2} : ${x1}` : `${x1} : ${x2}`}. Antiproportional ändert sich der Wert umgekehrt: Rechne ${y1} ${up ? ":" : "·"} diesen Faktor.` : `Rechne ${up ? `${x2} : ${x1}` : `${x1} : ${x2}`} = ${fac}. Der neue Wert ist ${fac}-mal so ${up ? "klein" : "groß"}, also ${y1} ${c.unit} ${up ? ":" : "·"} ${fac}.` }],
      context: "anti-rechnen: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, ANTI);
    for (let t = 0; t < 40; t++) {
      const K = c.money ? pick(rng, [30.6, 40.8, 61.2, 36, 45, 54, 72]) : pick(rng, c.Ks);
      const pool = c.xs.concat(c.money ? [3, 4, 5, 6] : []).filter((x) => (c.money ? decOk(K / x, 2) : c.decY ? decOk(K / x, 2) : isInt(K / x)));
      const uniq = [...new Set(pool)];
      if (uniq.length < 2) continue;
      const [x1, x2] = shuffle(rng, uniq).slice(0, 2);
      const y1 = rnd(K / x1), y2 = rnd(K / x2);
      if (x2 % x1 === 0 || x1 % x2 === 0) continue;
      return {
        intro: [text(`${c.sent(x1, aYT(c, y1))} ${c.ask(x2)}`)],
        steps: [{ ...step("Berechne mit dem Dreisatz.", [text(g(y2, antiMist(c, K, x1, y1, x2), { dec: true }), ` ${c.yUnit}`)], `Rechne zuerst auf 1 zurück: Für 1 ist es ${x1}-mal so viel.`, `${aY(c, y1)} · ${x1} = ${aY(c, K)}; ${aY(c, K)} : ${x2} = ${aY(c, y2)} ${c.yUnit}`, [
          W("Gesamtgröße bilden", `Für 1 wäre es ${x1}-mal so viel. Das Produkt x · y bleibt gleich.`, `${aY(c, y1)} ${c.yUnit} · ${x1} ${c.xUnit} = ${aY(c, K)} ${c.totalUnit}`),
          { ...W("Durch den neuen Wert teilen", "Die Gesamtgröße wird durch den neuen Ausgangswert geteilt.", `${aY(c, K)} ${c.totalUnit} : ${x2} ${c.xUnit} = ${aY(c, y2)} ${c.yUnit}`), show: [antiShow(c, x1, x2, K)] },
        ]), hintRetry: `Rechne zuerst ${aY(c, y1)} · ${x1} = ${aY(c, K)}. Teile das Ergebnis dann durch ${x2}.` }],
        context: "anti-rechnen: " + c.id,
      };
    }
    return antiBerechnen(level, rng);
  }
  const kind = pick(rng, ["zuflüsse", "fahrt", "futter", "helfer"]);
  if (kind === "fahrt") {
    const v1 = pick(rng, [40, 50, 60, 80]);
    const tMin = pick(rng, [180, 240, 300, 360]);
    const D = (v1 * tMin) / 60;
    const v2 = pick(rng, [80, 90, 100, 120].filter((v) => v !== v1 && isInt(((D / v) * 60) / 30)));
    if (v2 === undefined) return antiBerechnen(level, rng);
    const t2 = rnd(D / v2);
    return {
      intro: [text(`Mit durchschnittlich ${v1} km/h dauert eine Fahrt ${tMin} Minuten.`)],
      steps: [{ ...step(`Wie viele Stunden dauert sie mit durchschnittlich ${v2} km/h?`, [text(g(t2, [m(rnd((tMin * v1) / v2), "Das Ergebnis ist in Minuten. Gefragt ist in Stunden."), m(rnd((tMin / 60) * (v2 / v1)), "Schneller fahren – kürzere Fahrzeit. Das war proportional gerechnet.")], { dec: true }), " h")], `Rechne ${tMin} min zuerst in Stunden um. Wie lang ist die Strecke bei ${v1} km/h?`, `${tMin} min = ${f(tMin / 60)} h; Strecke ${v1} · ${f(tMin / 60)} = ${f(D)} km; ${f(D)} : ${v2} = ${f(t2)} h`, [
        W("Einheit angleichen", "Die Zeit steht in Minuten, gerechnet wird in Stunden.", `${tMin} min = ${f(tMin / 60)} h`),
        W("Strecke berechnen", "Strecke = Tempo · Zeit.", `${v1} km/h · ${f(tMin / 60)} h = ${f(D)} km`),
        W("Neue Fahrzeit", "Bei höherem Tempo wird die Strecke in kürzerer Zeit zurückgelegt: Strecke : Tempo.", `${f(D)} km : ${v2} km/h = ${f(t2)} h`),
        (() => {
          // Dreisatz über den gemeinsamen Teiler der Geschwindigkeiten (bzw. direkt mit dem Faktor)
          const gv = gcd(v1, v2), t1h = tMin / 60;
          const direct = gv === v1;
          return {
            title: "Als Dreisatz", text: `Antiproportional: ${direct ? `Links wird mit ${v2 / v1} malgenommen, rechts geteilt.` : `über ${gv} km/h – links erst teilen, dann malnehmen, rechts jeweils das Gegenteil.`}`,
            show: [direct
              ? schemaShow("Tempo (km/h)", "Zeit (h)", [f(v1), f(v2)], [f(t1h), f(t2)], [{ op: "·", n: v2 / v1, right: { op: ":", n: v2 / v1 } }], [v1, v2])
              : schemaShow("Tempo (km/h)", "Zeit (h)", [f(v1), f(gv), f(v2)], [f(t1h), f(rnd((t1h * v1) / gv)), f(t2)], [{ op: ":", n: v1 / gv, right: { op: "·", n: v1 / gv } }, { op: "·", n: v2 / gv, right: { op: ":", n: v2 / gv } }], [v1, gv, v2])],
          };
        })(),
      ]), hintRetry: `Wandle zuerst ${tMin} min in Stunden um: ${tMin} : 60 = ${f(tMin / 60)}. Dann rechnest du die Strecke aus: ${v1} · ${f(tMin / 60)}.` }],
      context: "anti-schwer: fahrt",
    };
  }
  const n1 = pick(rng, [2, 3, 4, 6]);
  const t1 = pick(rng, [4, 6, 8, 12]);
  const K = n1 * t1;
  const t2 = pick(rng, [1, 2, 3, 4, 6, 8].filter((t) => t < t1 && isInt(K / t) && K / t !== n1 && (kind !== "futter" || t >= 2)));
  if (t2 === undefined) return antiBerechnen(level, rng);
  const n2 = K / t2;
  const cfg = {
    zuflüsse: { xh: "Zeit (h)", yh: "Zuflüsse", intro: `Mit ${n1} gleichen Zuflüssen ist ein Wasserbecken in ${t1} Stunden gefüllt.`, ask: `Wie viele Zuflüsse braucht man, damit es in ${t2 * 60} Minuten voll ist?`, unit: "Zuflüsse", time2: `${t2 * 60} min`, timeEq: `${t2 * 60} min = ${t2} h`, why: `${t2 * 60} min = ${t2} h; ${n1} · ${t1} = ${K}; ${K} : ${t2} = ${n2}` },
    futter: { xh: "Zeit (Wochen)", yh: "Ziegen", intro: `Ein Futtervorrat reicht für ${n1} Ziegen ${t1} Wochen.`, ask: `Für wie viele Ziegen reicht er ${t2 * 7} Tage?`, unit: "Ziegen", time2: `${t2 * 7} Tage`, timeEq: `${t2 * 7} Tage = ${t2} Wochen`, why: `${t2 * 7} Tage = ${t2} Wochen; ${n1} · ${t1} = ${K}; ${K} : ${t2} = ${n2}` },
    helfer: { xh: "Zeit (h)", yh: "Helfer", intro: `${n1} Helfer bauen die Zelte fürs Sommerlager in ${t1} Stunden auf.`, ask: `Wie viele Helfer braucht man, um in ${t2 * 60} Minuten fertig zu sein?`, unit: "Helfer", time2: `${t2 * 60} min`, timeEq: `${t2 * 60} min = ${t2} h`, why: `${t2 * 60} min = ${t2} h; ${n1} · ${t1} = ${K}; ${K} : ${t2} = ${n2}` },
  }[kind as "zuflüsse" | "futter" | "helfer"];
  return {
    intro: [text(cfg.intro)],
    steps: [{ ...step(cfg.ask, [text(g(n2, [m(rnd((n1 * t2) / t1), "Weniger Zeit – dafür braucht man mehr, nicht weniger."), m(rnd(K / (kind === "futter" ? t2 * 7 : t2 * 60)), "Rechne die Zeit zuerst in dieselbe Einheit um.")]), ` ${cfg.unit}`)], `Rechne ${cfg.time2} in ${kind === "futter" ? "Wochen" : "Stunden"} um. Gesucht ist die Anzahl der ${cfg.unit}.`, cfg.why, [
      W("Einheit angleichen", `Die zweite Zeit ist in einer anderen Einheit angegeben.`, cfg.timeEq),
      W("Gesamtgröße bilden", `Das Produkt aus Anzahl und Zeit bleibt gleich.`, `${n1} · ${t1} = ${K}`),
      { ...W("Neue Anzahl", `Die Gesamtgröße wird durch die neue Zeit geteilt.`, `${K} : ${t2} = ${n2} ${cfg.unit}`), show: [schemaShow(cfg.xh, cfg.yh, [f(t1), "1", f(t2)], [f(n1), f(K), f(n2)], [{ op: ":", n: t1, right: { op: "·", n: t1 } }, { op: "·", n: t2, right: { op: ":", n: t2 } }], [t1, 1, t2])] },
    ]), hintRetry: t2 === 1 ? `Rechne zuerst ${cfg.timeEq}. Von dort kommst du mit ${n1} · ${t1} auf die Gesamtgröße.` : n2 === t2 ? `Rechne zuerst ${cfg.timeEq}. Dann ${n1} · ${t1} = ${K}. Diese Gesamtgröße teilst du durch ${t2}.` : `Rechne zuerst ${cfg.timeEq}. Dann ${n1} · ${t1} = ${K} und teile durch ${t2}.` }],
    context: "anti-schwer: " + kind,
  };
}

// dreisatz-anti-zweischritt --------------------------------------------------

function antiZweischritt(level: Level, rng: Rng): Draft {
  const c = pick(rng, ANTI);
  const facs = lv(level, [2], [3, 4], [1.5, 2.5]);
  for (let t = 0; t < 80; t++) {
    const fac = pick(rng, facs);
    const K = pick(rng, c.Ks);
    const up = rng() < 0.5;
    const x1 = pick(rng, c.xs.concat(c.id === "fahrt" ? [] : [10, 16, 20]));
    const x2 = up ? rnd(x1 * fac) : rnd(x1 / fac);
    const [lo, hi] = c.id === "fahrt" ? [30, 130] : c.id === "gläser" ? [5, 12] : [2, 40];
    if (!isInt(x2) || x2 < lo || x2 > hi) continue;
    const y1 = rnd(K / x1), y2 = rnd(K / x2);
    if (!(c.money || c.decY ? decOk(y1, 2) && decOk(y2, 2) : isInt(y1) && isInt(y2))) continue;
    if (y2 < 2 || y1 < 2) continue;
    const opL: Op = up ? "·" : ":";
    const opR: Op = up ? ":" : "·";
    return {
      intro: [text(`${c.sent(x1, aYT(c, y1))} ${c.ask(x2)}`)],
      steps: [step(
        "Rechne direkt mit einem Faktor (größer als 1), ohne den Umweg über 1. Ergänze die Rechenschritte und das Ergebnis.",
        [schema(c.xHead, c.yHead, [
          { left: null, x: valT(x1), y: valT(y1, (v) => aY(c, v)), right: null },
          { left: { op: opL, n: fac, show: "gap" }, x: valT(x2), y: valG(y2, [m(up ? rnd(y1 * fac) : rnd(y1 / fac), `Antiproportional: Rechts rechnest du das Gegenteil von links. ${c.rel}`), ...antiMist(c, K, x1, y1, x2).slice(1)], true), right: { op: opR, n: fac, show: "signSame" } },
        ])],
        `Mit welcher Zahl kommst du links von ${f(x1)} direkt auf ${f(x2)}? Rechts rechnest du mit derselben Zahl das Gegenteil.`,
        `${f(x1)} ${opL} ${f(fac)} = ${f(x2)}, also ${aY(c, y1)} ${opR} ${f(fac)} = ${aY(c, y2)}`,
        [
          W("Faktor links", `Von ${f(x1)} kommst du mit ${opL} ${f(fac)} direkt auf ${f(x2)}.`, `${f(x1)} ${opL} ${f(fac)} = ${f(x2)}`),
          { ...W("Gegenteil rechts", `Antiproportional: Rechts rechnest du mit derselben Zahl das Gegenteil (${opR}). ${c.rel}`, `${aY(c, y1)} ${c.yUnit} ${opR} ${f(fac)} = ${aY(c, y2)} ${c.yUnit}`), show: [schemaShow(c.xHead, c.yHead, [f(x1), f(x2)], [aY(c, y1), aY(c, y2)], [{ op: opL, n: fac, right: { op: opR, n: fac } }], [x1, x2])] },
        ],
      )],
      context: "anti-faktor: " + c.id,
    };
  }
  return antiZweischritt(level, rng);
}

// dreisatz-art-waehlen -------------------------------------------------------

const ART = ["direkt proportional", "antiproportional", "nicht berechenbar"];
const ART_HINT = "Verdopple den Ausgangswert: Bleibt der zugeordnete Wert gleich, halbiert er sich, verdoppelt er sich oder ändert er sich unregelmäßig?";

/** cat: 0 der Wert hängt nicht von der anderen Größe ab · 1 Grundgebühr/Stufen · 2 keine feste Regel */
const NOT_CALC = [
  { s: "Ein Brief mit 2 Seiten kostet 0,95 € Porto. Wie viel kostet ein Brief mit 6 Seiten?", cat: 1, why: "Das Porto hängt vom Gewicht in Stufen ab, nicht von der Seitenzahl – nicht berechenbar." },
  { s: "Ein Orchester mit 40 Musikern spielt ein Stück in 12 Minuten. Wie lange brauchen 60 Musiker?", cat: 0, why: "Mehr Musiker spielen nicht schneller – das Stück dauert gleich lang. Kein Dreisatz." },
  { s: "Drei Kinder gehen in 20 Minuten zur Schule. Wie lange brauchen sechs Kinder?", cat: 0, why: "Die Zeit hängt nicht von der Anzahl der Kinder ab – kein Dreisatz." },
  { s: "Mit 12 Jahren springt Ali 3,40 m weit. Wie weit springt er mit 24 Jahren?", cat: 2, why: "Alter und Sprungweite sind nicht proportional – nicht berechenbar." },
  { s: "Ein Ei kocht in 7 Minuten hart. Wie lange brauchen 5 Eier im selben Topf?", cat: 0, why: "Die Eier kochen gleichzeitig – kein Dreisatz." },
  { s: "Ein Taxi kostet für 5 km 14 €. Wie viel kostet es für 10 km?", cat: 1, why: "Wegen der Grundgebühr ist der Preis nicht proportional – ohne Tarif nicht berechenbar." },
  { s: "Um 8 Uhr ist es 12 °C warm. Wie warm ist es um 16 Uhr?", cat: 2, why: "Die Temperatur folgt keiner festen Regel – nicht berechenbar." },
  { s: "Mit 6 Jahren wiegt ein Kind 20 kg. Wie viel wiegt es mit 12 Jahren?", cat: 2, why: "Das Gewicht wächst nicht gleichmäßig mit dem Alter – nicht berechenbar." },
  { s: "Eine Sonnenblume ist nach 2 Wochen 8 cm hoch. Wie hoch ist sie nach 10 Wochen?", cat: 2, why: "Pflanzen wachsen nicht gleichmäßig schnell – nicht berechenbar." },
  { s: "Eine Läuferin braucht für 100 m 14 Sekunden. Wie lange braucht sie für 400 m?", cat: 2, why: "Auf längeren Strecken wird man langsamer – das Tempo ist nicht gleichmäßig, nicht berechenbar." },
  { s: "Ein Paket bis 2 kg kostet 4,50 € Porto. Wie viel kostet ein Paket mit 4 kg?", cat: 1, why: "Das Porto steigt in Stufen (Gewichtsklassen), nicht gleichmäßig – nicht berechenbar." },
  { s: "Ein Paar Schuhe der Größe 38 kostet 60 €. Wie viel kostet ein Paar der Größe 76?", cat: 0, why: "Der Preis hängt nicht von der Schuhgröße ab – kein Dreisatz." },
  { s: "Ein Schwimmer schafft 50 m in 40 Sekunden. Wie lange braucht er für 1000 m?", cat: 2, why: "Über lange Strecken lässt die Kraft nach, das Tempo ist nicht gleichmäßig – nicht berechenbar." },
];
const NOT_CALC_REASONS = ["Der Wert bleibt gleich oder hängt gar nicht von der anderen Größe ab.", "Es gibt eine Grundgebühr oder Stufen, deshalb wächst der Wert nicht gleichmäßig.", "Der Wert verändert sich ohne feste Regel."];

function artWaehlen(level: Level, rng: Rng): Draft {
  const n = name(rng);
  const kind = level === 3 ? pick(rng, [0, 1, 2]) : pick(rng, [0, 1]);
  const artMistakes = (right: number, opts: string[], story: string): OptMistake[] => opts.flatMap((_, k) => k === right ? [] : [om(
    k,
    "Stell dir vor, der Ausgangswert verdoppelt sich: Was passiert mit dem zugeordneten Wert?",
    right === 0 && k === 1 ? "Hier wird der zugeordnete Wert größer, wenn der Ausgangswert größer wird: doppelt so viel – doppelt so viel. Bei „antiproportional“ würde er kleiner."
      : right === 0 && k === 2 ? "Der Zusammenhang ist gleichmäßig und hat eine feste Regel. Deshalb lässt er sich mit dem Dreisatz berechnen."
        : right === 1 && k === 0 ? "Hier wird der zugeordnete Wert kleiner, wenn der Ausgangswert größer wird: doppelt so viel – halb so viel. Bei „direkt proportional“ würde er wachsen."
          : right === 1 && k === 2 ? "Der Zusammenhang ist gleichmäßig und hat eine feste Regel: Doppelt so viel – halb so viel. Deshalb lässt er sich mit dem Dreisatz berechnen."
            : k === 0 ? "Zum Doppelten gehört hier nicht das Doppelte: Es gibt keinen gleichmäßigen Zusammenhang."
              : "Zum Doppelten gehört hier nicht die Hälfte: Es gibt keinen gleichmäßigen Zusammenhang.",
    story, 1,
    { tag: k === 2 ? "Regel übersehen" : right === 2 ? "Regel angenommen" : "Richtung vertauscht", rule: "Doppelt – doppelt: direkt proportional. Doppelt – halb: antiproportional. Sonst: nicht berechenbar.", next: "Probiere die Verdopplung an einem Zahlenbeispiel aus der Aufgabe aus." },
  )]);
  if (kind === 2) {
    const c = pick(rng, NOT_CALC);
    return {
      intro: [text(c.s)],
      steps: [
        step("Welche Art von Zuordnung liegt vor?", [fixedChoiceM(ART, 2, artMistakes(2, ART, c.why))], ART_HINT, c.why, [
          W("Verdoppeln", "Verdopple in Gedanken den Ausgangswert und überlege, was mit dem zugeordneten Wert passiert."),
          W("Urteil", c.why, "→ nicht berechenbar"),
        ]),
        step("Warum lässt sich der gesuchte Wert nicht mit dem Dreisatz berechnen?", [fixedChoiceM(NOT_CALC_REASONS, c.cat, NOT_CALC_REASONS.flatMap((r, k) => k === c.cat ? [] : [om(
          k, "Lies die Aufgabe noch einmal: Wovon hängt der gesuchte Wert wirklich ab?",
          `„${r}“ trifft hier nicht zu. ${c.why}`,
          c.why, 1,
          { tag: "Begründung passt nicht", rule: "Ein Dreisatz braucht einen gleichmäßigen Zusammenhang: doppelt – doppelt oder doppelt – halb.", next: "Vergleiche die drei Begründungen mit dem, was in der Aufgabe passiert." },
        )]))], "Überlege: Ändert sich der Wert überhaupt, oder gibt es eine Grundgebühr oder Stufen, oder gibt es keine feste Regel?", c.why, [
          W("Zusammenhang prüfen", "Der Dreisatz braucht einen gleichmäßigen Zusammenhang zwischen den beiden Größen."),
          W("Begründung", c.why),
        ]),
      ],
      context: "art: nicht berechenbar",
    };
  }
  let intro: string, answer: number, unit: string, why: string, mist: Mistake[], dec: boolean, id: string;
  let calcLines: WorkedLine[];
  if (kind === 0) {
    const c = pick(rng, PROP);
    const k = pick(rng, c.ks);
    const [x1, x2] = shuffle(rng, c.xs).slice(0, 2);
    const y1 = rnd(k * x1);
    answer = rnd(k * x2); unit = c.yUnit; dec = c.money || !isInt(answer); id = c.id;
    intro = `${c.sent(c.xU(x1), yText(c, y1), n)} ${c.askY(c.xU(x2), n)}`;
    why = `Zum Doppelten gehört das Doppelte: direkt proportional.|${yCell(c, y1)} : ${f(x1)} · ${f(x2)} = ${yCell(c, answer)}`;
    mist = [m(rnd((y1 * x1) / x2), "Das war antiproportional gerechnet. Hier gehört zum Doppelten das Doppelte.")];
    calcLines = [
      W("Auf 1 zurückrechnen", `Bei direkt proportionalen Zuordnungen rechnet man über den Wert für 1: geteilt durch ${f(x1)}.`, `${yText(c, y1)} : ${f(x1)} = ${yText(c, k)}`),
      { ...W(`Auf ${f(x2)} hochrechnen`, `Dann wird mit ${f(x2)} malgenommen.`, `${yText(c, k)} · ${f(x2)} = ${yText(c, answer)}`), show: [schemaShow(c.xHead, c.yHead, [f(x1), "1", f(x2)], [yCell(c, y1), yCell(c, k), yCell(c, answer)], [{ op: ":", n: x1 }, { op: "·", n: x2 }], [x1, 1, x2])] },
    ];
  } else {
    const c = pick(rng, ANTI);
    const p = pickAntiPair(rng, c);
    if (!p) return artWaehlen(level, rng);
    const y1 = rnd(p.K / p.x1);
    answer = rnd(p.K / p.x2); unit = c.yUnit; dec = c.money || c.decY; id = c.id;
    intro = `${c.sent(p.x1, aYT(c, y1))} ${c.ask(p.x2)}`;
    why = `Zum Doppelten gehört die Hälfte: antiproportional.|${f(p.x1)} · ${aY(c, y1)} = ${f(p.K)}; ${f(p.K)} : ${f(p.x2)} = ${aY(c, answer)}`;
    mist = [m(rnd((y1 * p.x2) / p.x1), "Das war proportional gerechnet. Hier gilt: mehr → weniger.")];
    calcLines = [
      W("Produkt berechnen", "Bei antiproportionalen Zuordnungen bleibt das Produkt x · y gleich.", `${f(p.x1)} · ${aY(c, y1)} = ${f(p.K)}`),
      { ...W(`Durch ${f(p.x2)} teilen`, "Das Produkt wird durch den neuen Ausgangswert geteilt.", `${f(p.K)} : ${f(p.x2)} = ${aY(c, answer)}`), show: [antiShow(c, p.x1, p.x2, p.K)] },
    ];
  }
  const [whyArt, whyCalc] = why.split("|");
  const options = level === 1 ? ART.slice(0, 2) : ART;
  const choose = step("Welche Art von Zuordnung liegt vor?", [fixedChoiceM(options, kind, artMistakes(kind, options, whyArt))], level === 1 ? "Gehört zum Doppelten das Doppelte oder die Hälfte?" : ART_HINT, whyArt, [
    W("Verdoppeln", "Verdopple in Gedanken den Ausgangswert und überlege, was mit dem zugeordneten Wert passiert."),
    W("Urteil", whyArt),
  ]);
  if (level === 1) return { intro: [text(intro)], steps: [choose], context: "art: " + id };
  return {
    intro: [text(intro)],
    steps: [choose, step("Berechne jetzt den gesuchten Wert.", [text(g(answer, mist, { dec }), ` ${unit}`)], kind === 0 ? "Rechne über den Wert für 1: teilen, dann malnehmen." : "Rechne über das Produkt: malnehmen, dann teilen.", whyCalc, calcLines)],
    context: "art: " + id,
  };
}

// dreisatz-anti-fehler -------------------------------------------------------

const ROWS = ["Zeile 2 (auf 1 zurückrechnen)", "Zeile 3 (auf den gesuchten Wert rechnen)"];
const ERR_KIND = ["Es wurde antiproportional gerechnet, obwohl die Zuordnung proportional ist.", "Es wurde proportional gerechnet, obwohl die Zuordnung antiproportional ist.", "In der Rechnung steckt nur ein Rechenfehler."];

function shownSchema(xHead: string, yHead: string, rows: { l: string; x: number; y: string; r: string }[]): Content {
  return { t: "table", head: [[""], [xHead], [yHead], [""]], rows: rows.map((r) => [[r.l], [f(r.x)], [r.y], [r.r]]), arrows: { left: true, right: true, ...schemaMarks(rows.map((r) => r.x)) } };
}

/** Auswahl „Was ist hier falsch?“ mit gezielter Fehlerkarte je falscher Option (kind = richtige Option in ERR_KIND) */
function errChoice(rng: Rng, kind: number, why: string): Content {
  const node = choice(rng, [ERR_KIND[kind]], ERR_KIND.filter((_, i) => i !== kind)) as Extract<Content, { t: "choice" }>;
  const reasons: Record<string, string> = {
    "0>1": "Hier gehört zum Doppelten das Doppelte: proportional. Die Rechnung ist aber so angelegt, als wäre die Zuordnung antiproportional (rechts das Gegenteil von links).",
    "0>2": "Die Rechenschritte sind richtig ausgeführt. Der Fehler liegt schon in der Wahl der Rechenarten, nicht im Rechnen.",
    "1>0": "Hier gehört zum Doppelten die Hälfte: antiproportional. Die Rechnung ist aber so angelegt, als wäre die Zuordnung proportional (rechts dasselbe wie links).",
    "1>2": "Die Rechenschritte sind richtig ausgeführt. Der Fehler liegt schon in der Wahl der Rechenarten, nicht im Rechnen.",
    "2>0": "Die Rechenarten passen zu der Zuordnung, nur ein Ergebnis in der Rechnung stimmt nicht.",
    "2>1": "Die Rechenarten passen zu der Zuordnung, nur ein Ergebnis in der Rechnung stimmt nicht.",
  };
  node.mistakes = node.options.flatMap((o, k) => {
    const wrongKind = ERR_KIND.indexOf(o);
    if (wrongKind === kind) return [];
    return [om(
      k, "Prüfe zuerst, ob die Zuordnung proportional oder antiproportional ist, dann die Rechenarten, dann die Zahlen.",
      reasons[`${kind}>${wrongKind}`],
      why, 1,
      { tag: "Fehlerart verwechselt", rule: "Fehler können in der Wahl der Rechenarten (proportional/antiproportional) oder im Ausrechnen stecken.", next: "Vergleiche die Rechenarten mit der Art der Zuordnung, bevor du die Zahlen nachrechnest." },
    )];
  });
  return node;
}

function antiFehler(level: Level, rng: Rng): Draft {
  const n = name(rng);
  if (level === 1) {
    const c = pick(rng, ANTI.filter((a) => !a.money));
    const p = pickAntiPair(rng, c, true);
    if (!p || !isInt(p.K / p.x2)) return antiFehler(level, rng);
    const { K, x1, x2 } = p;
    const y1 = K / x1, y2 = K / x2;
    let wrongRow = rng() < 0.5 ? 0 : 1;
    if (wrongRow === 0 && !decOk(y1 / x1, 2)) wrongRow = 1;
    const r2y = wrongRow === 0 ? rnd(y1 / x1) : K;
    const r3y = wrongRow === 0 ? rnd(r2y * x2) : rnd(K * x2);
    const shown = shownSchema(c.xHead, c.yHead, [
      { l: "", x: x1, y: aY(c, y1), r: "" },
      { l: `↓ : ${x1}`, x: 1, y: f(r2y), r: wrongRow === 0 ? `↓ : ${x1}` : `↓ · ${x1}` },
      { l: `↓ · ${x2}`, x: x2, y: f(r3y), r: `↓ · ${x2}` },
    ]);
    return {
      intro: [text(`${c.sent(x1, aYT(c, y1))} ${c.ask(x2)}`), text(`${n} hat so gerechnet:`), shown],
      steps: [
        step("In welcher Zeile rechnet die rechte Seite zum ersten Mal falsch?", [fixedChoiceM(ROWS, wrongRow, [om(
          1 - wrongRow, "Prüfe die Zeilen von oben nach unten: Steht rechts jeweils das Gegenteil von links?",
          wrongRow === 0 ? `Schon in Zeile 2 steht rechts dasselbe wie links („: ${x1}“). Gefragt ist die Zeile, in der es zum ersten Mal falsch ist, und das ist früher als Zeile 3.` : `In Zeile 2 steht links „: ${x1}“ und rechts „· ${x1}“ – das ist das Gegenteil und deshalb richtig. Der erste Fehler kommt erst danach.`,
          wrongRow === 0 ? `Zeile 2: links „: ${x1}“, rechts auch „: ${x1}“ – schon hier falsch.` : `Zeile 2 ist richtig (links „: ${x1}“, rechts „· ${x1}“).`,
          wrongRow === 0 ? 1 : 2,
          { tag: "Zeile verwechselt", rule: "Bei antiproportionalen Zuordnungen steht rechts jeweils das Gegenteil von links.", next: "Prüfe Zeile 2 zuerst: Steht rechts das Gegenteil von links?" },
        )])], `Prüfe die Zeilen von oben nach unten: Steht rechts jeweils das Gegenteil von links, etwa „: ${x1}“ und „· ${x1}“?`, wrongRow === 0 ? `In Zeile 2 steht links „: ${x1}“ – rechts müsste „· ${x1}“ stehen.` : `In Zeile 3 steht links „· ${x2}“ – rechts müsste „: ${x2}“ stehen.`, [
          W("Regel", "Bei antiproportionalen Zuordnungen muss rechts immer das Gegenteil von links stehen: links teilen, rechts malnehmen und umgekehrt."),
          W("Zeile 2", wrongRow === 0 ? `Links steht „: ${x1}“, rechts aber auch „: ${x1}“. Rechts müsste „· ${x1}“ stehen. Hier ist der erste Fehler.` : `Links steht „: ${x1}“ und rechts „· ${x1}“. Das ist das Gegenteil und richtig.`),
          W("Zeile 3", wrongRow === 0 ? "Auch hier steht rechts dasselbe wie links, aber der erste Fehler war schon in Zeile 2." : `Links steht „· ${x2}“, rechts aber auch „· ${x2}“. Rechts müsste „: ${x2}“ stehen. Hier ist der erste Fehler.`),
        ]),
        wrongRow === 0
          ? step(
            "Zeile 2 ist die erste falsche Zeile. Welcher Wert gehört rechts in diese Zeile?",
            [text(`Zeile 2:  ↓ : ${x1}   rechts ↓ · `, g(K, [m(r2y, "Das ist der Wert aus der falschen Zeile – rechts wird nicht geteilt, sondern malgenommen."), m(rnd((y1 * x2) / x1), "Das wäre proportional. Hier gilt: mehr → weniger.")], { dec: c.decY }), ` ${c.yUnit}`)],
            `Links steht „↓ : ${x1}“, rechts muss das Gegenteil stehen: „↓ · ${x1}“.`,
            `Links wird durch ${x1} geteilt, rechts mit ${x1} malgenommen: ${f(y1)} · ${x1} = ${f(K)}`,
            [
            W("Fehlerzeile", `In Zeile 2 steht rechts „↓ : ${x1}“ – dasselbe wie links. Antiproportional muss es das Gegenteil sein: „↓ · ${x1}“.`),
            { ...W("Wert berechnen", "Das Gegenteil von Teilen ist Malnehmen.", `${f(y1)} ${c.yUnit} · ${x1} = ${f(K)} ${c.yUnit}`), show: [antiShow(c, x1, x2, K)] },
            ])
          : step(
            "Zeile 3 ist die erste falsche Zeile. Welcher Wert gehört rechts in diese Zeile?",
            [text(`Zeile 3:  ↓ · ${x2}   rechts ↓ : `, g(y2, [m(r3y, "Das ist der Wert aus der falschen Zeile – rechts wird nicht malgenommen, sondern geteilt."), m(rnd((y1 * x2) / x1), "Das wäre proportional. Hier gilt: mehr → weniger.")], { dec: c.decY }), ` ${c.yUnit}`)],
            `Links steht „↓ · ${x2}“, rechts muss das Gegenteil stehen: „↓ : ${x2}“.`,
            `Links wird mit ${x2} malgenommen, rechts durch ${x2} geteilt: ${f(K)} : ${x2} = ${f(y2)}`,
            [
              W("Fehlerzeile", `In Zeile 3 steht rechts „↓ · ${x2}“ – dasselbe wie links. Antiproportional muss es das Gegenteil sein: „↓ : ${x2}“.`),
              { ...W("Wert berechnen", "Das Gegenteil von Malnehmen ist Teilen.", `${f(K)} ${c.yUnit} : ${x2} = ${f(y2)} ${c.yUnit}`), show: [antiShow(c, x1, x2, K)] },
            ]),
      ],
      context: "anti-fehler: " + c.id,
    };
  }
  if (level === 2) {
    const kind = pick(rng, [0, 0, 1, 2]); // 0 antiproportional statt proportional · 1 proportional statt antiproportional · 2 Rechenfehler
    if (kind === 0) {
      const c = pick(rng, [
        { id: "batterien", intro: (a: number, y: number, a2: number) => `Mit ${a} Akkus, die nacheinander benutzt werden, leuchtet eine Taschenlampe insgesamt ${y} Stunden. Wie lange leuchtet sie mit ${a2} Akkus?`, xHead: "Akkus", yHead: "Leuchtdauer (h)", rates: [4, 5, 6], unit: "h" },
        { id: "pumpen", intro: (a: number, y: number, a2: number) => `${a} Pumpen fördern in einer Stunde zusammen ${f(y)} Liter. Wie viel fördern ${a2} Pumpen in einer Stunde?`, xHead: "Pumpen", yHead: "Liter pro Stunde", rates: [200, 300, 400], unit: "ℓ" },
        { id: "müll", intro: (a: number, y: number, a2: number) => `${a} Kinder sammeln beim Schulhof-Putz in einer Stunde ${y} kg Müll. Wie viel sammeln ${a2} Kinder in einer Stunde?`, xHead: "Kinder", yHead: "Müll (kg)", rates: [2, 3, 4], unit: "kg" },
        { id: "brötchen", intro: (a: number, y: number, a2: number) => `${a} Bäcker backen in einer Stunde ${y} Brötchen. Wie viele backen ${a2} Bäcker in einer Stunde?`, xHead: "Bäcker", yHead: "Brötchen", rates: [60, 80, 100], unit: "Brötchen" },
        { id: "heu", intro: (a: number, y: number, a2: number) => `${a} Pferde fressen am Tag zusammen ${y} kg Heu. Wie viel fressen ${a2} Pferde am Tag?`, xHead: "Pferde", yHead: "Heu (kg)", rates: [8, 10, 12], unit: "kg" },
      ]);
      const a = pick(rng, [2, 3, 4]);
      const a2 = a * pick(rng, [2, 3]);
      const y1 = a * pick(rng, c.rates);
      const wrong = rnd((y1 * a) / a2);
      if (!decOk(wrong, 2)) return antiFehler(level, rng);
      const shown = shownSchema(c.xHead, c.yHead, [
        { l: "", x: a, y: f(y1), r: "" },
        { l: `↓ : ${a}`, x: 1, y: f(y1 * a), r: `↓ · ${a}` },
        { l: `↓ · ${a2}`, x: a2, y: f(wrong), r: `↓ : ${a2}` },
      ]);
      return {
        intro: [text(c.intro(a, y1, a2)), text(`${n} hat so gerechnet:`), shown],
        steps: [
          step("Was ist hier falsch?", [errChoice(rng, 0, "Doppelt so viele schaffen in derselben Zeit doppelt so viel – die Zuordnung ist proportional.")], `Mehr ${c.xHead}, nämlich ${a2} statt ${a}: mehr oder weniger?`, "Doppelt so viele schaffen in derselben Zeit doppelt so viel – die Zuordnung ist proportional.", [
            W("Zuordnung erkennen", "Doppelt so viele schaffen in derselben Zeit doppelt so viel. Die Zuordnung ist proportional."),
            W("Rechnung prüfen", `${n} hat rechts das Gegenteil von links gerechnet (wie bei antiproportional). Bei proportionalen Zuordnungen rechnet man rechts dasselbe wie links.`),
          ]),
          step("Zeile 2 ist die erste falsche Zeile. Welcher Wert gehört rechts in diese Zeile?", [text(`Zeile 2:  ↓ : ${a}   rechts ↓ : `, g(y1 / a, [m(y1 * a, "Das ist der Wert aus der falschen Zeile – rechts wird nicht malgenommen, sondern geteilt.")], { dec: !isInt(y1 / a) }), ` ${c.unit}`)], `Links steht „↓ : ${a}“; proportional wird rechts genauso gerechnet, also ebenfalls „↓ : ${a}“.`, `Proportional rechnet man rechts dasselbe wie links: ${f(y1)} : ${a} = ${f(y1 / a)}`, [
            W("Fehlerzeile", `In Zeile 2 steht rechts „↓ · ${a}“ – das Gegenteil von links. Proportional muss rechts dasselbe stehen: „↓ : ${a}“.`),
            { ...W("Wert berechnen", "Rechts wird genauso geteilt wie links.", `${f(y1)} ${c.unit} : ${a} = ${f(y1 / a)} ${c.unit}`), show: [schemaShow(c.xHead, c.yHead, [f(a), "1", f(a2)], [f(y1), f(rnd(y1 / a)), f(rnd((y1 / a) * a2))], [{ op: ":", n: a }, { op: "·", n: a2 }], [a, 1, a2])] },
          ]),
        ],
        context: "anti-fehler: " + c.id,
      };
    }
    const c = pick(rng, ANTI.filter((x) => !x.money));
    const p = pickAntiPair(rng, c, true);
    if (!p) return antiFehler(level, rng);
    const { K, x1, x2 } = p;
    const y1 = K / x1, y2 = K / x2;
    let rows: { l: string; x: number; y: string; r: string }[];
    let wrong: number, why: string;
    if (kind === 1) {
      const unit = y1 / x1;
      if (!decOk(unit, 2)) return antiFehler(level, rng);
      wrong = rnd(unit * x2);
      rows = [{ l: "", x: x1, y: f(y1), r: "" }, { l: `↓ : ${x1}`, x: 1, y: f(unit), r: `↓ : ${x1}` }, { l: `↓ · ${x2}`, x: x2, y: f(wrong), r: `↓ · ${x2}` }];
      why = `${c.rel} Die Zuordnung ist antiproportional, rechts hätte jeweils das Gegenteil stehen müssen.`;
    } else {
      wrong = rnd(y2 + pick(rng, [1, 2, -1].filter((d) => y2 + d > 0)) * (y2 >= 20 ? 10 : 1));
      rows = [{ l: "", x: x1, y: f(y1), r: "" }, { l: `↓ : ${x1}`, x: 1, y: f(K), r: `↓ · ${x1}` }, { l: `↓ · ${x2}`, x: x2, y: f(wrong), r: `↓ : ${x2}` }];
      why = `Die Rechenschritte stimmen, aber ${f(K)} : ${x2} ist ${f(y2)}, nicht ${f(wrong)}.`;
    }
    const fixWrong = kind === 1 ? rnd(y1 / x1) : wrong;
    return {
      intro: [text(`${c.sent(x1, aYT(c, y1))} ${c.ask(x2)}`), text(`${n} hat so gerechnet:`), shownSchema(c.xHead, c.yHead, rows)],
      steps: [
        step("Was ist hier falsch?", [errChoice(rng, kind, why)], `Passt die Rechenart rechts zu der Zuordnung? Prüfe die Werte mit ${x1} und ${x2} Zeile für Zeile.`, why, [
          W("Zuordnung erkennen", `${c.rel} Es ist eine antiproportionale Zuordnung: Rechts wird das Gegenteil von links gerechnet.`),
          W("Rechnung prüfen", why),
        ]),
        kind === 1
          ? step("Zeile 2 ist die erste falsche Zeile. Welcher Wert gehört rechts in diese Zeile?", [text(`Zeile 2:  ↓ : ${x1}   rechts ↓ · `, g(K, [m(fixWrong, "Das ist der Wert aus der falschen Zeile – rechts wird nicht geteilt, sondern malgenommen.")], { dec: c.money || c.decY }), ` ${c.yUnit}`)], `Links steht „↓ : ${x1}“, rechts muss das Gegenteil stehen: „↓ · ${x1}“.`, `Links wird durch ${x1} geteilt, rechts mit ${x1} malgenommen: ${aY(c, y1)} · ${x1} = ${aY(c, K)}`, [
            W("Fehlerzeile", `In Zeile 2 steht rechts „↓ : ${x1}“ – dasselbe wie links. Antiproportional muss es das Gegenteil sein: „↓ · ${x1}“.`),
            { ...W("Wert berechnen", "Das Gegenteil von Teilen ist Malnehmen.", `${aY(c, y1)} ${c.yUnit} · ${x1} = ${aY(c, K)} ${c.yUnit}`), show: [antiShow(c, x1, x2, K)] },
          ])
          : step("Zeile 3 ist die erste falsche Zeile. Welcher Wert gehört rechts in diese Zeile?", [text(`Zeile 3:  ↓ · ${x2}   rechts ↓ : `, g(y2, [m(fixWrong, "Das ist der Wert aus der falschen Zeile – hier steckt der Rechenfehler.")], { dec: c.money || c.decY }), ` ${c.yUnit}`)], `Links steht „↓ · ${x2}“, rechts muss das Gegenteil stehen: „↓ : ${x2}“.`, `Rechne die Zeile nach: ${aY(c, K)} : ${x2} = ${aY(c, y2)}`, [
            W("Fehlerzeile", `In Zeile 3 steht rechts ein falscher Wert. Die Rechenart „↓ : ${x2}“ ist richtig, nur das Ergebnis stimmt nicht.`),
            { ...W("Wert berechnen", "Teile das Zwischenergebnis durch den Faktor.", `${aY(c, K)} ${c.yUnit} : ${x2} = ${aY(c, y2)} ${c.yUnit}`), show: [antiShow(c, x1, x2, K)] },
          ]),
      ],
      context: "anti-fehler: " + c.id,
    };
  }
  const opts = ["Die Rechnung ist richtig und das Ergebnis sinnvoll.", "Die Rechnung ist richtig, aber das Ergebnis ist praktisch unsinnig.", "In der Rechnung steckt ein Fehler."];
  const cases = [
    { id: "bagger", t: (k: number) => `Ein Bagger braucht für die Grube eines kleinen Gartenteichs ${k} Stunden. ${n} rechnet: ${k * 4} Bagger schaffen es in 15 Minuten.`, ans: 1, hint: (k: number) => `Ein Bagger braucht ${k} Stunden. Prüfe ${k * 4} Bagger mit dem Dreisatz und überlege dann, ob so viele in eine kleine Grube passen.`, why: (_k: number) => "Rechnerisch stimmt es, aber so viele Bagger behindern sich in einer Grube." },
    { id: "maler", t: (k: number) => `Ein Maler streicht ein Zimmer in ${k} Stunden. ${n} rechnet: ${k * 6} Maler schaffen es in 10 Minuten.`, ans: 1, hint: (k: number) => `Ein Maler braucht ${k} Stunden. Prüfe ${k * 6} Maler mit dem Dreisatz und überlege dann, ob so viele in ein Zimmer passen.`, why: (_k: number) => "Rechnerisch stimmt es, aber so viele Maler passen nicht in ein Zimmer." },
    { id: "stühle", t: (k: number) => `Ein Kind trägt die Stühle der Aula in ${k * 10} Minuten weg. ${n} rechnet: ${k * 10} Kinder schaffen es in 1 Minute.`, ans: 1, hint: (k: number) => `Ein Kind braucht ${k * 10} Minuten. Prüfe ${k * 10} Kinder mit dem Dreisatz und überlege dann, ob so viele gleichzeitig an den Stühlen arbeiten können.`, why: (_k: number) => "Rechnerisch stimmt es, aber so viele Kinder stehen sich im Weg – und jeder Weg dauert schon länger als eine Minute." },
    { id: "pferde", t: (k: number) => `Ein Heuvorrat reicht für 4 Pferde ${k * 6} Tage. ${n} rechnet: Für 8 Pferde reicht er ${k * 3} Tage.`, ans: 0, hint: (k: number) => `Der Vorrat reicht für 4 Pferde ${k * 6} Tage. Rechne, wie lange er für 8 Pferde reicht, und prüfe, ob das Ergebnis sinnvoll ist.`, why: (k: number) => `4 · ${k * 6} = ${k * 24}; ${k * 24} : 8 = ${k * 3}. Das ist richtig und sinnvoll.` },
    { id: "geschenk", t: (k: number) => `${k + 2} Kinder zahlen für ein Geschenk je 6 €. ${n} rechnet: Bei ${2 * (k + 2)} Kindern zahlt jedes 12 €.`, ans: 2, hint: (k: number) => `${k + 2} Kinder zahlen je 6 €. Rechne, was ${2 * (k + 2)} Kinder je zahlen, wenn der Gesamtpreis gleich bleibt, und vergleiche.`, why: (_k: number) => "Doppelt so viele Kinder zahlen je die Hälfte, also 3 € – nicht das Doppelte." },
    { id: "pumpen", t: (k: number) => `3 Pumpen leeren ein Becken in ${k * 4} Stunden. ${n} rechnet: 6 Pumpen brauchen ${k * 8} Stunden.`, ans: 2, hint: (k: number) => `3 Pumpen brauchen ${k * 4} Stunden. Rechne, wie lange 6 Pumpen bei gleicher Leistung brauchen, und vergleiche.`, why: (k: number) => `Doppelt so viele Pumpen brauchen halb so lange: ${k * 2} Stunden.` },
    { id: "fahrt", t: (k: number) => `Mit 50 km/h dauert eine Fahrt ${k + 1} Stunden. ${n} rechnet: Mit 100 km/h dauert sie ${f((k + 1) / 2)} Stunden.`, ans: 0, hint: (k: number) => `Mit 50 km/h dauert die Fahrt ${k + 1} Stunden. Rechne, wie lange sie bei doppeltem Tempo dauert, und prüfe, ob das Ergebnis möglich ist.`, why: (_k: number) => "Doppeltes Tempo, halbe Zeit – richtig und (auf der Autobahn) sinnvoll." },
  ];
  const c = pick(rng, cases);
  const k = randInt(rng, 2, 8);
  return {
    intro: [text(c.t(k))],
    steps: [step("Wie bewertest du die Rechnung?", [fixedChoiceM(opts, c.ans, opts.flatMap((_, j) => j === c.ans ? [] : [om(
      j, "Prüfe zuerst die Rechnung: Doppelt – halb? Danach die Wirklichkeit: Kann das so klappen?",
      c.ans === 1 ? (j === 0 ? "Rechnerisch stimmt es, aber überlege, ob das Ergebnis in Wirklichkeit so klappen kann. Das Ergebnis ist praktisch nicht brauchbar." : "Die Rechnung selbst ist richtig ausgeführt. Das Problem liegt nicht im Rechnen, sondern in der Wirklichkeit.")
        : c.ans === 0 ? (j === 1 ? "Das Ergebnis ist auch in Wirklichkeit gut möglich, nichts daran ist unsinnig." : "Die Rechnung ist richtig, rechne sie noch einmal nach.")
          : (j === 0 ? "Rechne nach: Bei einer antiproportionalen Zuordnung gehört zum Doppelten die Hälfte. Prüfe, ob die Rechnung das so macht." : "Schon die Rechnung enthält einen Fehler. Deshalb muss man gar nicht mehr fragen, ob das Ergebnis sinnvoll wäre."),
      c.why(k), 1,
      { tag: "Bewertung verfehlt", rule: "Erst rechnen (doppelt – halb), dann fragen, ob das Ergebnis in Wirklichkeit möglich ist.", next: "Rechne die Aufgabe selbst nach und überlege dann, ob das Ergebnis im Alltag möglich wäre." },
    )]))], c.hint(k), c.why(k), [
      W("Rechnung prüfen", c.ans === 2 ? c.why(k) : "Die Rechnung stimmt: Doppelt so viele – halb so viel (bzw. umgekehrt)."),
      W("Wirklichkeit prüfen", c.ans === 1 ? c.why(k) : c.ans === 0 ? "Das Ergebnis ist in Wirklichkeit sinnvoll." : "Weil die Rechnung falsch ist, ist auch das Ergebnis nicht brauchbar."),
      W("Urteil", opts[c.ans]),
    ])],
    context: "anti-bewerten: " + c.id,
  };
}

// ===========================================================================
// Streifzug: Tabellenkalkulation
// ===========================================================================

const COLS = ["A", "B", "C", "D", "E", "F"];

/** Tabellenblatt: Kopfzeile A, B, C …, Zeilennummern links; cells[r][c] */
function sheet(cells: Inline[][][]): Content {
  const w = Math.max(...cells.map((r) => r.length));
  return { t: "table", head: [[""], ...COLS.slice(0, w).map((c): Inline[] => [c])], rows: cells.map((row, r) => [[String(r + 1)], ...row, ...Array.from({ length: w - row.length }, (): Inline[] => [""])]), rowHeads: true };
}

interface SheetData { id: string; rows: (string | number)[][]; money?: boolean }

function shopSheet(rng: Rng): SheetData {
  const items = shuffle(rng, ["Hefte", "Stifte", "Kleber", "Lineal", "Radierer", "Mappe", "Zirkel"]).slice(0, 4);
  return {
    id: "einkauf",
    rows: [["Artikel", "Anzahl", "Preis (€)", "Gesamt (€)"], ...items.map((it) => { const a = randInt(rng, 1, 6); const p = pick(rng, [0.5, 0.8, 1.2, 1.5, 2, 2.5, 3.5]); return [it, a, p, rnd(a * p)]; })],
    money: true,
  };
}
function sportSheet(rng: Rng): SheetData {
  const names = shuffle(rng, ["Ali", "Bea", "Carl", "Dana", "Emil", "Fiona"]).slice(0, 4);
  return { id: "sportfest", rows: [["Name", "Sprint (s)", "Weitsprung (m)", "Wurf (m)"], ...names.map((nm) => [nm, rnd(randInt(rng, 70, 110) / 10), rnd(randInt(rng, 250, 420) / 100), randInt(rng, 18, 45)])] };
}
function tempSheet(rng: Rng): SheetData {
  return { id: "wetter", rows: [["Tag", "Mo", "Di", "Mi", "Do", "Fr"], ["morgens (°C)", ...[1, 2, 3, 4, 5].map(() => randInt(rng, 4, 14))], ["mittags (°C)", ...[1, 2, 3, 4, 5].map(() => randInt(rng, 15, 26))]] };
}

const cellFmt = (v: string | number, isMoney?: boolean) => (typeof v === "string" ? v : isMoney ? money(v) : f(v));
/** Einkaufsliste: Preise (Spalten C, D) immer mit zwei Nachkommastellen */
const sheetCells = (d: SheetData): Inline[][][] => d.rows.map((r) => r.map((v, c): Inline[] => [cellFmt(v, d.money && c >= 2)]));

function tabkalkAdresse(level: Level, rng: Rng): Draft {
  const d = pick(rng, [shopSheet, sportSheet, tempSheet])(rng);
  const cells = sheetCells(d);
  const nums: { r: number; c: number; v: number }[] = [];
  d.rows.forEach((row, r) => row.forEach((v, c) => { if (typeof v === "number") nums.push({ r, c, v }); }));
  const unique = nums.filter((p) => nums.filter((q) => q.v === p.v).length === 1);
  if (unique.length < 2) return tabkalkAdresse(level, rng);
  const width = Math.max(...d.rows.map((r) => r.length));
  const letters = COLS.slice(0, width);
  /** Spaltenbuchstabe als Auswahl mit gezielter Fehlerkarte; row = Zeile im Lösungsweg */
  const colSel = (c: number, row: number) => sel(letters, c, letters.flatMap((L, k) => k === c ? [] : [om(
    k, "Der Buchstabe steht ganz oben über der Spalte. Schau von der Zelle senkrecht nach oben.",
    `Der Buchstabe ${L} gehört zu einer anderen Spalte. Die Spalte der gesuchten Zelle erkennt man am Buchstaben, der senkrecht darüber am oberen Rand steht.`,
    "Den Spaltenbuchstaben oben über der Zelle ablesen.", row,
    { tag: "Falsche Spalte", rule: "Die Adresse einer Zelle besteht aus dem Spaltenbuchstaben (oben) und der Zeilennummer (links).", next: "Gehe von der Zelle senkrecht nach oben zum Buchstaben und waagerecht nach links zur Zeilennummer." },
  )]));
  if (level === 1) {
    const p = pick(rng, unique);
    const val = cellFmt(p.v, d.money && p.c >= 2);
    return {
      intro: [sheet(cells)],
      steps: [step(`Welche Adresse hat die Zelle mit dem Wert ${val}?`, [text("Adresse: ", colSel(p.c, 0), g(p.r + 1, [mr(p.c + 1, "Erst der Buchstabe der Spalte, dann die Nummer der Zeile.", 2)], { width: 2 }))], `Suche die Zelle mit ${val}. Welcher Buchstabe steht senkrecht darüber, welche Zahl links daneben?`, `Spalte ${COLS[p.c]}, Zeile ${p.r + 1}: ${COLS[p.c]}${p.r + 1}`, [
        W("Spalte finden", `Der Wert ${val} steht in der Spalte, über der oben der Buchstabe ${COLS[p.c]} steht.`),
        W("Zeile finden", `Links neben dem Wert steht die Zeilennummer ${p.r + 1}.`),
        W("Adresse schreiben", "Zuerst kommt der Buchstabe der Spalte, dann die Nummer der Zeile.", `${COLS[p.c]}${p.r + 1}`),
      ])],
      context: "adresse: " + d.id,
    };
  }
  if (level === 2) {
    const p = pick(rng, unique);
    const swapped = nums.find((q) => q.r === p.c && q.c === p.r);
    return {
      intro: [sheet(cells)],
      steps: [step(`Welcher Wert steht in Zelle ${COLS[p.c]}${p.r + 1}?`, [text(`${COLS[p.c]}${p.r + 1}: `, g(p.v, swapped ? [mr(swapped.v, "Buchstabe = Spalte (senkrecht), Zahl = Zeile (waagerecht).", 2)] : [], { dec: true }))], `Suche die Spalte ${COLS[p.c]} oben und die Zeile ${p.r + 1} links. Welche Zahl steht im Kreuzungspunkt?`, `In ${COLS[p.c]}${p.r + 1} steht ${cellFmt(p.v, d.money && p.c >= 2)}.`, [
        W("Spalte suchen", `Der Buchstabe ${COLS[p.c]} nennt die Spalte: Man geht in die Spalte mit dem ${COLS[p.c]} am oberen Rand.`),
        W("Zeile suchen", `Die Zahl ${p.r + 1} nennt die Zeile: Man geht in die Zeile mit der ${p.r + 1} am linken Rand.`),
        W("Wert ablesen", `Im Feld, in dem sich Spalte und Zeile kreuzen, steht der gesuchte Wert.`, `${COLS[p.c]}${p.r + 1} = ${cellFmt(p.v, d.money && p.c >= 2)}`),
      ])],
      context: "zelle: " + d.id,
    };
  }
  // Stufe 3: Bereich angeben
  const horizontal = d.id === "wetter";
  let from: [number, number], to: [number, number], what: string;
  if (horizontal) {
    const r = pick(rng, [1, 2]);
    from = [1, r]; to = [width - 1, r];
    what = r === 1 ? "alle Morgentemperaturen" : "alle Mittagstemperaturen";
  } else {
    const c = randInt(rng, 1, width - 1);
    from = [c, 1]; to = [c, d.rows.length - 1];
    what = `alle Werte der Spalte „${d.rows[0][c]}“`;
  }
  return {
    intro: [sheet(cells)],
    steps: [step(`Gib den Bereich an, in dem ${what} stehen.`, [text("Bereich: ", colSel(from[0], 0), g(from[1] + 1, from[1] === to[1] ? [] : [m(to[1] + 1, "Das ist die Zeilennummer der letzten Zelle. Lies die Nummer der ersten Zelle am linken Rand ab.")], { width: 2 }), " : ", colSel(to[0], 1), g(to[1] + 1, from[1] === to[1] ? [] : [m(from[1] + 1, "Das ist die Zeilennummer der ersten Zelle. Lies die Nummer der letzten Zelle am linken Rand ab.")], { width: 2 }))], "Suche die erste und die letzte Zelle des Bereichs. Schreibe beide Adressen mit einem Doppelpunkt dazwischen.", `${COLS[from[0]]}${from[1] + 1}:${COLS[to[0]]}${to[1] + 1}`, [
      W("Erste Zelle", `Der Bereich beginnt bei der ersten Zelle: Spalte ${COLS[from[0]]}, Zeile ${from[1] + 1}.`, `${COLS[from[0]]}${from[1] + 1}`),
      W("Letzte Zelle", `Er endet bei der letzten Zelle: Spalte ${COLS[to[0]]}, Zeile ${to[1] + 1}.`, `${COLS[to[0]]}${to[1] + 1}`),
      W("Bereich schreiben", "Erste Zelle, Doppelpunkt, letzte Zelle.", `${COLS[from[0]]}${from[1] + 1}:${COLS[to[0]]}${to[1] + 1}`),
    ])],
    context: "bereich: " + d.id,
  };
}

function tabkalkAuswerten(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const prod = rng() < 0.5;
    let xs: number[], ys: number[], xHead: string, yHead: string, id: string, val: (i: number) => number;
    if (prod) {
      const c = pick(rng, ANTI.filter((a) => !a.money));
      const K = pick(rng, c.Ks);
      xs = sortedSample(rng, c.xs.filter((x) => isInt(K / x)), 5);
      if (xs.length < 5) return tabkalkAuswerten(level, rng);
      ys = xs.map((x) => K / x); xHead = c.xHead; yHead = c.yHead; id = c.id; val = () => K;
    } else {
      const c = pick(rng, PROP.filter((p) => p.ks.some(isInt)));
      const k = pick(rng, c.ks.filter(isInt));
      xs = sortedSample(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12], 5);
      ys = xs.map((x) => k * x); xHead = c.xHead; yHead = c.yHead; id = c.id; val = () => k;
    }
    const target = randInt(rng, 2, 4);
    const col = COLS[target + 1];
    const f0 = prod ? "=B1*B2" : "=B2/B1";
    const want = prod ? `=${col}1*${col}2` : `=${col}2/${col}1`;
    const wrong = prod ? ["=B1*B2", `=${col}1*B2`, `=B1*${col}2`] : ["=B2/B1", `=${col}2/B1`, `=B2/${col}1`];
    const row1: Inline[][] = [[xHead], ...xs.map((x): Inline[] => [f(x)])];
    const row2: Inline[][] = [[yHead], ...ys.map((y): Inline[] => [f(y)])];
    const row3: Inline[][] = [[prod ? "x · y" : "y : x"], [f0], [""], [""], [""], [""]];
    return {
      intro: [text(`In B3 steht die Formel ${f0}. Sie wird nach rechts bis F3 kopiert.`), sheet([row1, row2, row3])],
      steps: [
        step(`Welche Formel steht nach dem Kopieren in ${col}3?`, [(() => {
          const node = choice(rng, [want], wrong) as Extract<Content, { t: "choice" }>;
          node.mistakes = node.options.flatMap((o, k) => k === node.answer[0] ? [] : [om(
            k, "Beim Kopieren nach rechts wandert jeder Zellbezug in der Formel um eine Spalte je Schritt mit.",
            o === f0 ? `Das ist die Formel aus B3 – nach dem Kopieren nach ${col}3 hat sich nichts verschoben. Beide Bezüge müssen mitwandern.` : `Nur einer der beiden Zellbezüge wurde verschoben. Beim Kopieren wandern alle Bezüge der Formel gleich weit mit.`,
            o === f0 ? "Die Formel aus B3 bleibt nicht unverändert." : "Beide Bezüge wandern mit, nicht nur einer.", 1,
            { tag: o === f0 ? "Nicht verschoben" : "Nur ein Bezug verschoben", rule: "Beim Kopieren nach rechts verschiebt sich in jedem Zellbezug der Spaltenbuchstabe um dieselbe Anzahl Spalten.", next: `Zähle, um wie viele Spalten die Formel von B nach ${col} kopiert wurde, und verschiebe alle Buchstaben so weit.` },
          )]);
          return node;
        })()], "Beim Kopieren nach rechts wandern die Buchstaben in der Formel mit.", `Von B nach ${col}: aus ${f0} wird ${want}.`, [
          W("Regel", "Wird eine Formel nach rechts kopiert, verschiebt sich in jedem Zellbezug der Spaltenbuchstabe um genauso viele Spalten."),
          W("Verschieben", `Von B nach ${col} sind es ${target} Spalten. Alle Buchstaben in der Formel wandern ${target} Spalten weiter.`, `${f0} → ${want}`),
        ]),
        step(`Welchen Wert zeigt ${col}3 an?`, [text(`${col}3: `, g(val(target), [m(prod ? xs[target] * ys[0] : rnd((ys[0]) / xs[target]), "Die Formel rechnet jetzt mit den Werten der eigenen Spalte.")]))], prod ? `Rechne ${col}1 · ${col}2.` : `Rechne ${col}2 : ${col}1.`, prod ? `${f(xs[target])} · ${f(ys[target])} = ${f(val(target))}` : `${f(ys[target])} : ${f(xs[target])} = ${f(val(target))}`, [
          W("Werte ablesen", `In ${col}1 steht ${f(xs[target])} und in ${col}2 steht ${f(ys[target])}.`),
          W("Rechnen", prod ? `Die Formel ${want} multipliziert die beiden Werte.` : `Die Formel ${want} teilt den unteren durch den oberen Wert.`, prod ? `${f(xs[target])} · ${f(ys[target])} = ${f(val(target))}` : `${f(ys[target])} : ${f(xs[target])} = ${f(val(target))}`),
        ]),
      ],
      context: "kopieren: " + id,
    };
  }
  const d = level === 1 ? pick(rng, [tempSheet, shopSheet])(rng) : shopSheet(rng);
  const cells = sheetCells(d);
  if (d.id === "wetter") {
    const c = randInt(rng, 1, 5);
    const minus = true; // Temperaturen addieren ergibt keinen Sinn – nur die Erwärmung
    const a = d.rows[2][c] as number, b = d.rows[1][c] as number;
    const formula = minus ? `=${COLS[c]}3-${COLS[c]}2` : `=${COLS[c]}2+${COLS[c]}3`;
    return {
      intro: [sheet(cells)],
      steps: [{ ...step(`In Zelle ${COLS[c]}4 soll stehen, um wie viel Grad es bis mittags wärmer wird. Dort steht die Formel ${formula}. Welchen Wert zeigt die Zelle an?`, [text(`${COLS[c]}4: `, g(minus ? a - b : a + b, [mr(minus ? a + b : a - b, minus ? "Das Minuszeichen heißt: subtrahieren." : "Das Pluszeichen heißt: addieren.", 1)]))], `Lies ${COLS[c]}3 und ${COLS[c]}2 ab. Welche Zahl wird von welcher abgezogen?`, `${formula.slice(1)} = ${minus ? `${a} − ${b} = ${a - b}` : `${b} + ${a} = ${a + b}`}`, [
        W("Zellen suchen", `${COLS[c]}3 ist der Wert vom Mittag (${a} °C), ${COLS[c]}2 der vom Morgen (${b} °C).`),
        W("Formel ausführen", minus ? "Das Zeichen − heißt: Der zweite Wert wird vom ersten abgezogen." : "Das Zeichen + heißt: Beide Werte werden addiert.", minus ? `${a} − ${b} = ${a - b}` : `${b} + ${a} = ${a + b}`),
      ]), hintRetry: `Lies ${COLS[c]}2 = ${b} und ${COLS[c]}3 = ${a} ab. Rechne ${minus ? `${a} − ${b}` : `${b} + ${a}`}.` }],
      context: "formel +/−: wetter",
    };
  }
  const rowsOk = [2, 3, 4, 5].filter((i) => (d.rows[i - 1][1] as number) >= 2);
  if (!rowsOk.length) return tabkalkAuswerten(level, rng);
  const r = pick(rng, rowsOk);
  const a = d.rows[r - 1][1] as number, p = d.rows[r - 1][2] as number;
  if (level === 1) {
    const r2 = r === 2 ? 3 : r - 1;
    const a2 = d.rows[r2 - 1][1] as number;
    const minus = rng() < 0.4 && a !== a2;
    const [hi, lo] = a >= a2 ? [r, r2] : [r2, r];
    const formula = minus ? `=B${hi}-B${lo}` : `=B${r}+B${r2}`;
    const val = minus ? Math.abs(a - a2) : a + a2;
    return {
      intro: [sheet(cells)],
      steps: [{ ...step(`In Zelle B6 steht die Formel ${formula}. Welchen Wert zeigt die Zelle an?`, [text("B6: ", g(val, [mr(minus ? a + a2 : Math.abs(a - a2), "Achte auf das Rechenzeichen in der Formel.", 1)]))], `Lies B${r} und B${r2} ab. Welche Rechnung steht in der Formel ${formula}?`, `${formula.slice(1)} = ${val}`, [
        W("Zellen suchen", `Die Formel ${formula} nennt zwei Zellen aus Spalte B: ${minus ? `B${hi} (${Math.max(a, a2)}) und B${lo} (${Math.min(a, a2)})` : `B${r} (${a}) und B${r2} (${a2})`}.`),
        W("Formel ausführen", minus ? "Das Zeichen − heißt: Der zweite Wert wird vom ersten abgezogen." : "Das Zeichen + heißt: Beide Werte werden addiert.", minus ? `${Math.max(a, a2)} − ${Math.min(a, a2)} = ${val}` : `${a} + ${a2} = ${val}`),
      ]), hintRetry: `In B${r} steht ${a}, in B${r2} steht ${a2}. Rechne ${minus ? `${Math.max(a, a2)} − ${Math.min(a, a2)}` : `${a} + ${a2}`}.` }],
      context: "formel +/−: einkauf",
    };
  }
  const div = rng() < 0.4;
  const formula = div ? `=D${r}/B${r}` : `=B${r}*C${r}`;
  const val = div ? p : rnd(a * p);
  const shownCells = cells.map((row, i) => row.map((cell, j) => (j === 3 && i > 0 ? (div ? cell : i + 1 === r ? [""] : cell) : j === 2 && div && i + 1 === r ? [""] : cell)));
  return {
    intro: [sheet(shownCells)],
    steps: [{ ...step(`${div ? `In C${r}` : `In D${r}`} steht die Formel ${formula}. Welchen Wert zeigt die Zelle an?`, [text(`${div ? "C" : "D"}${r}: `, g(val, [mr(div ? rnd(a * (d.rows[r - 1][3] as number)) : rnd(a + p), div ? "Das Zeichen / bedeutet teilen." : "Das Zeichen * bedeutet malnehmen.", 1)], { dec: true }))], `Lies ${div ? `D${r} und B${r}` : `B${r} und C${r}`} ab. Was bedeutet das Zeichen ${div ? "/" : "*"} in der Formel?`, div ? `${cellFmt(d.rows[r - 1][3], true)} : ${a} = ${cellFmt(p, true)}` : `${a} · ${cellFmt(p, true)} = ${cellFmt(rnd(a * p), true)}`, [
      W("Zellen suchen", div ? `Die Formel ${formula} nennt D${r} (Gesamt: ${cellFmt(d.rows[r - 1][3], true)}) und B${r} (Anzahl: ${a}).` : `Die Formel ${formula} nennt B${r} (Anzahl: ${a}) und C${r} (Preis: ${cellFmt(p, true)}).`),
      W("Formel ausführen", div ? "Das Zeichen / heißt: geteilt durch." : "Das Zeichen * heißt: mal.", div ? `${cellFmt(d.rows[r - 1][3], true)} : ${a} = ${cellFmt(p, true)}` : `${a} · ${cellFmt(p, true)} = ${cellFmt(rnd(a * p), true)}`),
    ]), hintRetry: `In B${r} steht ${a}, in ${div ? `D${r}` : `C${r}`} steht ${div ? cellFmt(d.rows[r - 1][3], true) : cellFmt(p, true)}. Rechne ${div ? `${cellFmt(d.rows[r - 1][3], true)} : ${a}` : `${a} · ${cellFmt(p, true)}`}.` }],
    context: `formel ${div ? "/" : "*"}: einkauf`,
  };
}

function tabkalkAufstellen(level: Level, rng: Rng): Draft {
  // Art der Tabelle: 0 proportional · 1 antiproportional · 2 je mehr, desto mehr (Grundgebühr) · 3 je mehr, desto weniger (Tank)
  const kind = level === 3 ? pick(rng, [0, 1, 2, 3]) : pick(rng, [0, 1]);
  let xs: number[], ys: number[], xHead: string, yHead: string, id: string;
  if (kind === 1) {
    const ac = pick(rng, ANTI.filter((a) => !a.money));
    const K = pick(rng, ac.Ks);
    xs = sortedSample(rng, ac.xs.filter((x) => isInt(K / x)), 4);
    if (xs.length < 4) return tabkalkAufstellen(level, rng);
    ys = xs.map((x) => K / x); xHead = ac.xHead; yHead = ac.yHead; id = ac.id;
  } else if (kind === 0) {
    const pc = pick(rng, PROP.filter((p) => p.ks.some(isInt)));
    const k = pick(rng, pc.ks.filter(isInt));
    xs = sortedSample(rng, pc.xs, 4); ys = xs.map((x) => k * x); xHead = pc.xHead; yHead = pc.yHead; id = pc.id;
  } else if (kind === 2) {
    const a = pick(rng, [3, 4, 5]), b = pick(rng, [2, 3]);
    xs = sortedSample(rng, [1, 2, 4, 5, 10], 4); ys = xs.map((x) => a + b * x); xHead = "Taxi: Strecke (km)"; yHead = "Preis (€)"; id = "taxi";
  } else {
    const T = pick(rng, [40, 50, 60]);
    xs = sortedSample(rng, [1, 2, 3, 4, 5], 4); ys = xs.map((x) => T - 6 * x); xHead = "Fahrt (100 km)"; yHead = "Benzin im Tank (ℓ)"; id = "tank";
  }
  const usesProduct = kind === 1 || kind === 3;
  const want = usesProduct ? "=B1*B2" : "=B2/B1";
  const rowName = usesProduct ? "x · y" : "y : x";
  const rowsOf = (third: Inline[][] | null) => sheet([[[xHead], ...xs.map((x): Inline[] => [f(x)])], [[yHead], ...ys.map((y): Inline[] => [f(y)])], ...(third ? [third] : [])]);
  if (level === 1) {
    const task = usesProduct ? "das Produkt x · y" : "der Quotient y : x";
    const opts = usesProduct ? ["=B1*B2", "=B1+B2", "=B2/B1"] : ["=B2/B1", "=B1/B2", "=B2*B1"];
    return {
      intro: [rowsOf([[rowName], ["?"]])],
      steps: [step(`In B3 soll ${task} berechnet werden. Welche Formel ist richtig?`, [(() => {
        const node = choice(rng, [opts[0]], opts.slice(1)) as Extract<Content, { t: "choice" }>;
        const reasons: Record<string, string> = usesProduct
          ? { "=B1+B2": "Das Zeichen + addiert. Ein Produkt entsteht durch Malnehmen, in Tabellenkalkulationen mit *.", "=B2/B1": "Das Zeichen / teilt: Das wäre der Quotient y : x, nicht das Produkt x · y." }
          : { "=B1/B2": "Diese Formel teilt x durch y (x : y). Gefragt ist y : x: der untere Wert (B2) durch den oberen (B1).", "=B2*B1": "Das Zeichen * multipliziert. Ein Quotient entsteht durch Teilen, in Tabellenkalkulationen mit /." };
        node.mistakes = node.options.flatMap((o, k) => k === node.answer[0] ? [] : [om(
          k, "Prüfe das Rechenzeichen und die Reihenfolge der Zellen: * steht für mal, / für geteilt, in Zeile 1 steht x, in Zeile 2 steht y.",
          reasons[o] ?? "Diese Formel rechnet etwas anderes.", reasons[o] ?? "Diese Formel rechnet etwas anderes.", 1,
          { tag: "Formel passt nicht", rule: "In Tabellenkalkulationen steht * für mal und / für geteilt; x steht in Zeile 1, y in Zeile 2.", next: "Übersetze die gesuchte Rechnung Schritt für Schritt: Welche Zellen, welches Rechenzeichen?" },
        )]);
        return node;
      })()], `Oben steht ${f(xs[0])} (x), unten ${f(ys[0])} (y). Welche Zelle steht bei ${usesProduct ? "x · y" : "y : x"} zuerst?`, `${rowName} → ${opts[0]}`, [
        W("Zellen bestimmen", "In Zeile 1 stehen die x-Werte, in Zeile 2 die y-Werte. Der erste x-Wert steht in B1, der erste y-Wert in B2."),
        W("Rechenzeichen wählen", usesProduct ? "Ein Produkt heißt „mal“, in Tabellenkalkulationen *. Formeln beginnen mit =." : "Ein Quotient heißt „geteilt“, in Tabellenkalkulationen /. Bei y : x steht y (B2) vorn.", `${rowName} → ${opts[0]}`),
      ])],
      context: "formel wählen: " + id,
    };
  }
  const refs = ["A1", "A2", "B1", "B2", "C1"];
  const opsF = ["+", "-", "*", "/"];
  // Produkt: „erst x, dann y“ macht die Reihenfolge eindeutig
  const refWhy = (o: string) => o === "A1" ? "A1 enthält nur die Beschriftung der oberen Zeile, keinen Wert."
    : o === "A2" ? "A2 enthält nur die Beschriftung der unteren Zeile, keinen Wert."
      : o === "B1" ? "B1 enthält den ersten x-Wert (obere Zeile)."
        : o === "B2" ? "B2 enthält den ersten y-Wert (untere Zeile)."
          : "C1 enthält schon den zweiten x-Wert. Gebraucht wird der erste Wert.";
  const refSel = (expected: number): SelectGap => sel(refs, expected, refs.flatMap((o, k) => k === expected ? [] : [om(
    k, `Welche Zelle enthält an dieser Stelle den ersten ${refs[expected] === "B1" ? "x-Wert (obere Zeile)" : "y-Wert (untere Zeile)"}? Prüfe die Beschriftungen links.`,
    refWhy(o), refWhy(o), 0,
    { tag: "Falsche Zelle", rule: "Der erste x-Wert steht in B1, der erste y-Wert in B2. Spalte A enthält nur Beschriftungen.", next: "Suche den ersten Wert der gesuchten Zeile in Spalte B." },
  )]));
  const opWhy = (o: string) => (o === "+" ? "Das Zeichen + addiert." : o === "-" ? "Das Zeichen − subtrahiert." : o === "*" ? "Das Zeichen * multipliziert." : "Das Zeichen / teilt.") + (usesProduct ? " Hier soll multipliziert werden." : " Hier soll geteilt werden.");
  const opSel = (expected: number): SelectGap => sel(opsF, expected, opsF.flatMap((o, k) => k === expected ? [] : [om(
    k, "Welches Zeichen steht in Tabellenkalkulationen für „mal“ und welches für „geteilt“?",
    opWhy(o), opWhy(o), 1,
    { tag: "Falsches Rechenzeichen", rule: "In Tabellenkalkulationen steht * für mal und / für geteilt.", next: "Überlege, ob ein Produkt oder ein Quotient berechnet werden soll." },
  )]));
  const formulaGaps = (): Content => (usesProduct
    ? text("B3:  = ", refSel(2), " ", opSel(2), " ", refSel(3))
    : text("B3:  = ", refSel(3), " ", opSel(3), " ", refSel(2)));
  const formulaStep = step(
    usesProduct ? "Stelle in B3 die Formel für das Produkt x · y auf (erst x, dann y)." : "Stelle in B3 die Formel für den Quotienten y : x auf.",
    [rowsOf([[rowName], ["?"]]), formulaGaps()],
    `Der erste x-Wert ist ${f(xs[0])}, der erste y-Wert ${f(ys[0])}. In welchen Zellen stehen sie?`,
    `${rowName}: ${want}`,
    [
      W("Zellen bestimmen", "In Zeile 1 stehen die x-Werte, in Zeile 2 die y-Werte. Der erste x-Wert steht in B1, der erste y-Wert in B2."),
      W("Rechenzeichen wählen", usesProduct ? "Ein Produkt heißt „mal“, in Tabellenkalkulationen *." : "Ein Quotient heißt „geteilt“, in Tabellenkalkulationen /. Bei y : x steht y vorn."),
      W("Formel aufschreiben", "Nach dem Gleichheitszeichen kommen die Zellen und das Rechenzeichen.", `B3: ${want}`),
    ],
  );
  if (level === 2) return { steps: [formulaStep], context: "formel bauen: " + id };
  const more = kind === 0 || kind === 2;
  const guess = step("Was vermutest du?", [fixedChoiceM(["proportional", "antiproportional"], more ? 0 : 1, [om(
    more ? 1 : 0, "Schau, wie sich y verändert, wenn x größer wird: Wird y größer oder kleiner?",
    more ? "In der Tabelle wird y größer, wenn x größer wird: je mehr, desto mehr. Bei einer antiproportionalen Zuordnung würde y kleiner." : "In der Tabelle wird y kleiner, wenn x größer wird: je mehr, desto weniger. Bei einer proportionalen Zuordnung würde y größer.",
    more ? "x wird größer, y wird auch größer." : "x wird größer, y wird kleiner.", 0,
    { tag: "Richtung verwechselt", rule: "Proportional: mit x wächst auch y. Antiproportional: wenn x wächst, wird y kleiner.", next: "Vergleiche die erste und die letzte Spalte der Tabelle: Wird y größer oder kleiner?" },
  )])], `Vergleiche die erste und die letzte Spalte: ${f(xs[0])} → ${f(ys[0])} und ${f(xs[3])} → ${f(ys[3])}. Wird y größer oder kleiner?`, more ? "Je mehr, desto mehr – vermutlich proportional. Prüfen mit dem Quotienten." : "Je mehr, desto weniger – vermutlich antiproportional. Prüfen mit dem Produkt.", [
    W("Tendenz ablesen", `In der Tabelle wird x größer, und y wird ${more ? "größer" : "kleiner"}.`),
    W("Vermutung", more ? "Je mehr, desto mehr: Das passt zu proportional. Geprüft wird mit dem Quotienten y : x." : "Je mehr, desto weniger: Das passt zu antiproportional. Geprüft wird mit dem Produkt x · y."),
  ]);
  const check = usesProduct ? xs.map((x, i) => x * ys[i]) : xs.map((x, i) => rnd(ys[i] / x));
  if (check.some((v) => !decOk(v, 2))) return tabkalkAufstellen(level, rng);
  const same = check.every((v) => Math.abs(v - check[0]) < 1e-9);
  const res = same ? (usesProduct ? 1 : 0) : 2;
  const result = step(
    "Die Formel wurde nach rechts kopiert. Was zeigt die Tabelle?",
    [rowsOf([[rowName], ...check.map((v): Inline[] => [f(v)])]), (() => {
      const outs = ["proportional", "antiproportional", "keins von beiden"];
      const what = usesProduct ? "Produkte" : "Quotienten";
      return fixedChoiceM(outs, res, outs.flatMap((_, k) => k === res ? [] : [om(
        k, `Schau dir die dritte Zeile an: Sind alle ${what} gleich?`,
        same
          ? `Alle ${what} sind gleich (${f(check[0])}). ${usesProduct ? "Gleiche Produkte" : "Gleiche Quotienten"} bedeuten: ${usesProduct ? "antiproportional" : "proportional"}.`
          : `Die ${what} in der dritten Zeile sind verschieden (${check.map(f).join(", ")}). Dann ist die Zuordnung weder proportional noch antiproportional.`,
        same ? `Alle ${what} sind gleich (${f(check[0])}).` : `Die ${what} sind nicht alle gleich.`, 1,
        { tag: "Zeile 3 falsch gedeutet", rule: "Gleiche Quotienten: proportional. Gleiche Produkte: antiproportional. Sonst: keins von beiden.", next: `Vergleiche die Werte in der dritten Zeile: Sind alle ${what} gleich?` },
      )]));
    })()],
    `Vergleiche die ${check.length} Werte in der dritten Zeile: Sind alle ${usesProduct ? "Produkte" : "Quotienten"} gleich?`,
    same ? `Alle ${usesProduct ? "Produkte" : "Quotienten"} sind ${f(check[0])} – ${usesProduct ? "antiproportional" : "proportional"}.` : `Die ${usesProduct ? "Produkte" : "Quotienten"} sind verschieden – die Vermutung stimmt nicht: keins von beiden.`,
    [
      W("Dritte Zeile ansehen", `Die kopierte Formel hat in jeder Spalte ${usesProduct ? "das Produkt x · y" : "den Quotienten y : x"} berechnet.`, check.map(f).join(" | ")),
      W("Werte vergleichen", same ? `Alle Werte sind gleich (${f(check[0])}).` : "Die Werte sind nicht alle gleich."),
      W("Urteil", same ? (usesProduct ? "Gleiche Produkte: antiproportional." : "Gleiche Quotienten: proportional.") : "Weder gleiche Produkte noch gleiche Quotienten: keins von beiden."),
    ],
  );
  return {
    steps: [{ ...guess, content: [rowsOf(null), ...guess.content] }, { ...formulaStep, instruction: `Stelle in B3 die passende Formel zum Prüfen auf (${usesProduct ? "Produkt, erst x, dann y" : "Quotient"}).`, hint: `In B1 steht der erste x-Wert, in B2 der erste y-Wert. Welche Zellen gehören in die Formel für ${usesProduct ? "x · y" : "y : x"}?` }, result],
    context: "prüfen: " + id,
  };
}

// ===========================================================================
// Graphen im Koordinatensystem (1.2, 1.3, 1.5)
// ===========================================================================

type CoordNode = Extract<Content, { t: "coord" }>;
type Line = NonNullable<CoordNode["lines"]>[number];

interface Axes { xMin?: number; xMax: number; xStep?: number; yMin?: number; yMax: number; yStep?: number; xLabel: string; yLabel: string; xLabelEvery?: number; yLabelEvery?: number }

function coord(ax: Axes, extra: Partial<CoordNode> = {}): CoordNode {
  const node: CoordNode = { t: "coord", xMax: ax.xMax, yMax: ax.yMax, xLabel: ax.xLabel, yLabel: ax.yLabel, ...extra };
  if (ax.xMin) node.xMin = ax.xMin;
  if (ax.yMin) node.yMin = ax.yMin;
  if (ax.xStep && ax.xStep !== 1) node.xStep = ax.xStep;
  if (ax.yStep && ax.yStep !== 1) node.yStep = ax.yStep;
  if (ax.xLabelEvery) node.xLabelEvery = ax.xLabelEvery;
  if (ax.yLabelEvery) node.yLabelEvery = ax.yLabelEvery;
  return node;
}
const pts = (xs: number[], ys: number[]): Pt[] => xs.map((x, i) => [x, ys[i]]);
const lineOf = (xs: number[], ys: number[], extra: Partial<Line> = {}): Line => ({ points: pts(xs, ys), dots: true, ...extra });

function gpMistakes(x: number, y: number, ax: Pick<Axes, "xMax" | "yMax"> & { xMin?: number; yMin?: number; xStep?: number; yStep?: number }): { at: Pt; message: string }[] {
  const xMin = ax.xMin ?? 0, yMin = ax.yMin ?? 0, dx = ax.xStep ?? 1, dy = ax.yStep ?? 1;
  const ok = (p: Pt) => p[0] >= xMin && p[1] >= yMin && p[0] <= ax.xMax && p[1] <= ax.yMax
    && Math.abs((p[0] - xMin) / dx - Math.round((p[0] - xMin) / dx)) < 1e-9
    && Math.abs((p[1] - yMin) / dy - Math.round((p[1] - yMin) / dy)) < 1e-9;
  const out: { at: Pt; message: string }[] = [];
  if (x !== y && ok([y, x])) out.push({ at: [y, x] as Pt, message: "x- und y-Wert vertauscht: Der Rechtswert gehört auf die Rechtsachse, der Hochwert auf die Hochachse." });
  if (ok([x, y + dy])) out.push({ at: [x, y + dy] as Pt, message: "Eine Linie zu hoch: Lies den Hochwert noch einmal an der Hochachse ab." });
  if (ok([x, y - dy])) out.push({ at: [x, y - dy] as Pt, message: "Eine Linie zu tief: Lies den Hochwert noch einmal an der Hochachse ab." });
  if (ok([x + dx, y])) out.push({ at: [x + dx, y] as Pt, message: "Eine Linie zu weit rechts: Lies den Rechtswert noch einmal ab." });
  return out;
}

// Verlaufs-Kontexte: Messreihen, erst steigend, dann fallend -----------------

interface Series {
  id: string;
  ax: Axes;
  xs: number[];
  /** Grenzen und Raster der Werte */
  lo: number;
  hi: number;
  unitY: number;
  xWord: (x: number) => string;
  yWord: (y: number) => string;
  /** „die Temperatur“ */
  what: string;
  /** „steigt“ passt zu … */
  intro: string;
  /** Wert darf zwischen Messpunkten abgelesen werden (Zwischenwerte) */
  between: boolean;
  /** Messreihe beginnt beim kleinsten Wert (Ballon startet am Boden) */
  startLo?: boolean;
}

const hh = (x: number) => (isInt(x) ? `${x} Uhr` : `${Math.floor(x)}:${String(Math.round((x % 1) * 60)).padStart(2, "0")} Uhr`);

const SERIES: Series[] = [
  { id: "temperatur", ax: { xMin: 6, xMax: 20, yMax: 32, yStep: 2, xLabel: "Uhrzeit in h", yLabel: "Temperatur in °C" }, xs: [6, 8, 10, 12, 14, 16, 18, 20], lo: 10, hi: 32, unitY: 2, xWord: hh, yWord: (y) => `${f(y)} °C`, what: "die Temperatur", intro: "Temperaturverlauf an einem Sommertag:", between: true },
  { id: "schnee", ax: { xMax: 14, yMax: 30, yStep: 2, xLabel: "Tag", yLabel: "Schneehöhe in cm" }, xs: [0, 2, 4, 6, 8, 10, 12, 14], lo: 0, hi: 30, unitY: 2, xWord: (x) => `Tag ${x}`, yWord: (y) => `${f(y)} cm`, what: "die Schneehöhe", intro: "Schneehöhe auf dem Brocken im Februar:", between: true },
  { id: "ballon", ax: { xMax: 70, xStep: 5, yMax: 600, yStep: 50, xLabel: "Zeit in min", yLabel: "Höhe in m", xLabelEvery: 10, yLabelEvery: 100 }, xs: [0, 10, 20, 30, 40, 50, 60, 70], lo: 0, hi: 600, unitY: 50, xWord: (x) => `${x} Minuten`, yWord: (y) => `${f(y)} m`, what: "die Höhe des Ballons", intro: "Flughöhe eines Heißluftballons:", between: true, startLo: true },
  { id: "pegel", ax: { xMax: 14, yMax: 10, yStep: 0.5, xLabel: "Tag", yLabel: "Pegel in m", yLabelEvery: 1 }, xs: [0, 2, 4, 6, 8, 10, 12, 14], lo: 2, hi: 9.5, unitY: 0.5, xWord: (x) => `Tag ${x}`, yWord: (y) => `${f(y)} m`, what: "der Wasserstand", intro: "Wasserstand eines Flusses während eines Hochwassers:", between: true },
  { id: "besucher", ax: { xMin: 8, xMax: 20, yMax: 400, yStep: 20, xLabel: "Uhrzeit in h", yLabel: "Badegäste", yLabelEvery: 100 }, xs: [8, 10, 12, 14, 16, 18, 20], lo: 20, hi: 400, unitY: 20, xWord: hh, yWord: (y) => `${f(y)} Badegäste`, what: "die Zahl der Badegäste", intro: "Anzahl der Badegäste im Freibad (jeweils zur vollen Stunde gezählt):", between: false },
];

/** Werte: streng steigend bis zum Gipfel, dann streng fallend. Optional: Wert `level` kommt auf beiden Seiten vor. */
function humpValues(rng: Rng, s: Series, level?: number): { ys: number[]; peak: number } | null {
  const n = s.xs.length;
  const peak = randInt(rng, 2, n - 3);
  const steps = Math.round((s.hi - s.lo) / s.unitY);
  const top = s.lo + s.unitY * randInt(rng, Math.max(peak + 2, Math.floor(steps * 0.7)), steps);
  let up = sortedSample(rng, Array.from({ length: Math.round((top - s.lo) / s.unitY) }, (_, i) => rnd(s.lo + i * s.unitY)), peak);
  if (s.startLo && up[0] !== s.lo) up = [s.lo, ...up.slice(1)];
  const downCount = n - 1 - peak;
  const pool = Array.from({ length: Math.round((top - s.lo) / s.unitY) }, (_, i) => rnd(s.lo + i * s.unitY));
  let down = sortedSample(rng, pool, downCount).reverse();
  if (level !== undefined) {
    if (!up.includes(level)) return null;
    if (!down.includes(level)) {
      const rest = sortedSample(rng, pool.filter((v) => v !== level), downCount - 1);
      down = [...rest, level].sort((a, b) => b - a);
    }
  }
  if (up.length < peak || down.length < downCount) return null;
  return { ys: [...up, top, ...down], peak };
}

// graph-werte-ablesen --------------------------------------------------------

function werteAblesen(level: Level, rng: Rng): Draft {
  const s = pick(rng, SERIES.filter((x) => x.between));
  const hump = humpValues(rng, s);
  if (!hump) return werteAblesen(level, rng);
  const { ys } = hump;
  const graph = coord(s.ax, { lines: [lineOf(s.xs, ys)] });
  const tolY = s.unitY / 2;
  if (level === 1) {
    const [i, j] = sortedSample(rng, s.xs.map((_, k) => k).slice(1, -1), 2);
    return {
      intro: [text(s.intro), graph],
      steps: [step(
        "Lies die Werte am Graphen ab.",
        [text(`${s.xWord(s.xs[i])}: `, g(ys[i], [m(s.xs[i], "Das ist der Ausgangswert. Lies an der Hochachse ab, wie hoch der Punkt liegt.")]), ` ${s.yWord(0).replace(/^0 ?/, "")}`), text(`${s.xWord(s.xs[j])}: `, g(ys[j]), ` ${s.yWord(0).replace(/^0 ?/, "")}`)],
        `Gehe auf der Rechtsachse zu ${s.xWord(s.xs[i])} und dann senkrecht nach oben. Lies dort die Höhe an der Hochachse ab.`,
        `${s.xWord(s.xs[i])}: ${s.yWord(ys[i])}; ${s.xWord(s.xs[j])}: ${s.yWord(ys[j])}`,
        [i, j].map((k) => W(s.xWord(s.xs[k]), `Auf der Rechtsachse bei ${s.xWord(s.xs[k])} senkrecht hoch bis zum Graphen, von dort waagerecht zur Hochachse: ${s.yWord(ys[k])}.`, `(${f(s.xs[k])} | ${f(ys[k])})`)),
      )],
      context: "ablesen: " + s.id,
    };
  }
  const unit = s.yWord(0).replace(/^0 ?/, "");
  if (level === 2) {
    // Zwischenwert: genau in der Mitte zwischen zwei Messpunkten
    const cands = s.xs.slice(0, -1).map((_, k) => k).filter((k) => isInt(((ys[k] + ys[k + 1]) / 2) / (s.unitY / 2)));
    const [k1, k2] = shuffle(rng, cands).slice(0, 2).sort((a, b) => a - b);
    if (k2 === undefined) return werteAblesen(level, rng);
    const q = (k: number) => ({ x: (s.xs[k] + s.xs[k + 1]) / 2, y: rnd((ys[k] + ys[k + 1]) / 2) });
    const a = q(k1), b = q(k2);
    return {
      intro: [text(s.intro), graph],
      steps: [step(
        "Lies die Werte am Graphen ab – auch zwischen den Messpunkten.",
        [text(`${s.xWord(a.x)}: `, g(a.y, [], { tol: tolY / 2, dec: !isInt(tolY) || !isInt(a.y) }), ` ${unit}`), text(`${s.xWord(b.x)}: `, g(b.y, [], { tol: tolY / 2, dec: !isInt(tolY) || !isInt(b.y) }), ` ${unit}`)],
        `Suche ${s.xWord(a.x)} auf der Rechtsachse zwischen zwei Messpunkten. Wo trifft die senkrechte Linie den Graphen?`,
        `${s.xWord(a.x)}: etwa ${s.yWord(a.y)}; ${s.xWord(b.x)}: etwa ${s.yWord(b.y)}`,
        [[k1, a], [k2, b]].map(([k, pt]) => { const p = pt as { x: number; y: number }; const kk = k as number; return W(s.xWord(p.x), `${s.xWord(p.x)} liegt genau zwischen ${s.xWord(s.xs[kk])} (${s.yWord(ys[kk])}) und ${s.xWord(s.xs[kk + 1])} (${s.yWord(ys[kk + 1])}). Der Graph verläuft dort geradlinig, also liegt der Wert in der Mitte.`, `(${s.yWord(ys[kk])} + ${s.yWord(ys[kk + 1])}) : 2 = ${s.yWord(p.y)}`); }),
      )],
      context: "zwischenwert: " + s.id,
    };
  }
  // Stufe 3: zu einem y-Wert beide x-Werte
  const s3 = s;
  for (let t = 0; t < 30; t++) {
    const lvl = rnd(s3.lo + s3.unitY * randInt(rng, 2, Math.round((s3.hi - s3.lo) / s3.unitY) - 4));
    const h = humpValues(rng, s3, lvl);
    if (!h) continue;
    const i = h.ys.indexOf(lvl);
    const j = h.ys.lastIndexOf(lvl);
    if (i === j || i >= h.peak || j <= h.peak) continue;
    const tolX = (s3.ax.xStep ?? 1) / 2;
    return {
      intro: [text(s3.intro), coord(s3.ax, { lines: [lineOf(s3.xs, h.ys)] })],
      steps: [step(
        `Wann betrug ${s3.what} ${s3.yWord(lvl)}? Gib beide Zeitpunkte an.`,
        [text("früher: ", g(s3.xs[i], [m(lvl, "Das ist der zugeordnete Wert. Gesucht ist der Ausgangswert auf der Rechtsachse.")], { tol: tolX }), "   später: ", g(s3.xs[j], [], { tol: tolX }))],
        `Gehe an der Hochachse zu ${s3.yWord(lvl)} und dann waagerecht. An welchen zwei Stellen trifft die Linie den Graphen?`,
        `${s3.yWord(lvl)} bei ${s3.xWord(s3.xs[i])} und bei ${s3.xWord(s3.xs[j])}`,
        [
          W("Höhe markieren", `Auf der Hochachse geht man zu ${s3.yWord(lvl)} und dann waagerecht nach rechts.`),
          W("Schnittstellen suchen", `Die waagerechte Linie trifft den Graphen zweimal: erst beim Anstieg, dann beim Abstieg.`),
          W("Ausgangswerte ablesen", `Von den beiden Punkten geht man senkrecht nach unten zur Rechtsachse.`, `früher: ${s3.xWord(s3.xs[i])}`, `später: ${s3.xWord(s3.xs[j])}`),
        ],
      )],
      context: "rückwärts: " + s3.id,
    };
  }
  return werteAblesen(2, rng);
}

// graph-punkte-eintragen -----------------------------------------------------

interface PlotCtx { id: string; head: [string, string]; ax: Axes; xs: number[]; ys: (rng: Rng) => number[] }

function walkUp(rng: Rng, n: number, start: number, stepMin: number, stepMax: number, unit: number): number[] {
  let v = start;
  return Array.from({ length: n }, (_, i) => (i === 0 ? v : (v += unit * randInt(rng, stepMin, stepMax))));
}

const PLOT_L1: PlotCtx[] = [
  { id: "pflanze", head: ["Woche", "Höhe (cm)"], ax: { xMax: 6, yMax: 12, xLabel: "Woche", yLabel: "Höhe in cm" }, xs: [1, 2, 3, 4, 5], ys: (rng) => walkUp(rng, 5, randInt(rng, 1, 3), 1, 2, 1) },
  { id: "tore", head: ["Spieltag", "Tore"], ax: { xMax: 6, yMax: 8, xLabel: "Spieltag", yLabel: "Tore" }, xs: [1, 2, 3, 4, 5], ys: (rng) => Array.from({ length: 5 }, () => randInt(rng, 0, 7)) },
  { id: "hefte", head: ["Anzahl Hefte", "Preis (€)"], ax: { xMax: 7, yMax: 14, xLabel: "Anzahl", yLabel: "Preis in €" }, xs: [1, 2, 3, 4, 5], ys: () => [2, 4, 6, 8, 10] },
  { id: "geschwister", head: ["Geschwister", "Kinder"], ax: { xMax: 5, yMax: 12, xLabel: "Geschwister", yLabel: "Kinder" }, xs: [0, 1, 2, 3, 4], ys: (rng) => [randInt(rng, 3, 6), randInt(rng, 8, 12), randInt(rng, 4, 8), randInt(rng, 1, 3), randInt(rng, 0, 2)] },
  { id: "sparen", head: ["Woche", "Erspartes (€)"], ax: { xMax: 6, yMax: 15, xLabel: "Woche", yLabel: "Erspartes in €" }, xs: [1, 2, 3, 4, 5], ys: (rng) => walkUp(rng, 5, randInt(rng, 1, 4), 1, 3, 1) },
  { id: "ag", head: ["Woche", "Kinder in der AG"], ax: { xMax: 6, yMax: 12, xLabel: "Woche", yLabel: "Kinder in der AG" }, xs: [1, 2, 3, 4, 5], ys: (rng) => Array.from({ length: 5 }, () => randInt(rng, 4, 11)) },
  { id: "regen", head: ["Monat", "Regentage"], ax: { xMax: 6, yMax: 12, xLabel: "Monat", yLabel: "Regentage" }, xs: [1, 2, 3, 4, 5], ys: (rng) => Array.from({ length: 5 }, () => randInt(rng, 3, 11)) },
];

function punkteEintragen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, PLOT_L1);
    const n = randInt(rng, 4, 5);
    const xs = c.xs.slice(0, n);
    const ys = c.ys(rng).slice(0, n).map((y) => Math.min(y, c.ax.yMax));
    if (c.id === "hefte") { const p = pick(rng, [1, 2]); ys.splice(0, n, ...xs.map((x) => p * x)); }
    return {
      intro: [hTableRows(c.head[0], xs.map((x) => [f(x)]), [{ head: c.head[1], cells: ys.map((y) => [f(y)]) }, { head: "Punkt", cells: xs.map((_, i) => [LETTERS[i]]) }])],
      steps: [step(
        "Trage die Wertepaare als Punkte ein.",
        [coord(c.ax, { place: xs.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, ys[i]] as Pt, mistakes: gpMistakes(x, ys[i], c.ax) })) })],
        `Nimm das erste Paar: ${f(xs[0])} nach rechts, ${f(ys[0])} nach oben. Welcher Punkt ist das?`,
        xs.map((x, i) => `${LETTERS[i]}(${f(x)} | ${f(ys[i])})`).join(", "),
        [
          W("Wertepaare lesen", "Der Ausgangswert gehört auf die Rechtsachse, der zugeordnete Wert auf die Hochachse."),
          ...xs.map((x, i) => W(`Punkt ${LETTERS[i]}`, `Erst ${f(x)} auf der Rechtsachse, dann nach oben bis ${f(ys[i])}.`, `${LETTERS[i]}(${f(x)} | ${f(ys[i])})`)),
        ],
      )],
      context: "punkte: " + c.id,
    };
  }
  if (level === 2) {
    const c = pick(rng, [
      { id: "temperatur", head: ["Uhrzeit (h)", "Temperatur (°C)"], ax: { xMin: 6, xMax: 20, xStep: 2, yMax: 30, yStep: 2, xLabel: "Uhrzeit in h", yLabel: "Temperatur in °C" }, xs: [8, 10, 12, 14, 16, 18], ys: (r: Rng) => { const h = humpValues(r, { ...SERIES[0], xs: [8, 10, 12, 14, 16, 18], lo: 8, hi: 28 }); return h ? h.ys : [10, 14, 18, 22, 20, 16]; } },
      { id: "radtour", head: ["Uhrzeit (h)", "Strecke (km)"], ax: { xMin: 8, xMax: 16, yMax: 100, yStep: 5, xLabel: "Uhrzeit in h", yLabel: "Strecke in km", yLabelEvery: 10 }, xs: [9, 10, 11, 12, 13, 14], ys: (r: Rng) => walkUp(r, 6, 0, 2, 4, 5) },
      { id: "besucher", head: ["Uhrzeit (h)", "Besucher"], ax: { xMin: 8, xMax: 18, xStep: 2, yMax: 400, yStep: 20, xLabel: "Uhrzeit in h", yLabel: "Besucher", yLabelEvery: 100 }, xs: [10, 12, 14, 16, 18], ys: (r: Rng) => { const h = humpValues(r, { ...SERIES[4], xs: [10, 12, 14, 16, 18], lo: 40, hi: 380 }); return h ? h.ys : [80, 200, 320, 260, 120]; } },
      { id: "wasser", head: ["Zeit (min)", "Wasser (ℓ)"], ax: { xMax: 12, yMax: 100, yStep: 10, xLabel: "Zeit in min", yLabel: "Wasser in ℓ", yLabelEvery: 20 }, xs: [0, 2, 4, 6, 8, 10], ys: (r: Rng) => { const k = pick(r, [5, 10]); return [0, 2, 4, 6, 8, 10].map((x) => k * x); } },
      { id: "wasser-min", head: ["Zeit (min)", "Wasser (ℓ)"], ax: { xMax: 6, yMax: 100, yStep: 5, xLabel: "Zeit in min", yLabel: "Wasser in ℓ", yLabelEvery: 10 }, xs: [0, 1, 2, 3, 4, 5], ys: (r: Rng) => { const k = pick(r, [10, 15, 20]); return [0, 1, 2, 3, 4, 5].map((x) => k * x); } },
      { id: "sparbuch", head: ["Woche", "Erspartes (€)"], ax: { xMax: 8, yMax: 160, yStep: 10, xLabel: "Woche", yLabel: "Erspartes in €", yLabelEvery: 20 }, xs: [1, 2, 3, 4, 5, 6, 7], ys: (r: Rng) => walkUp(r, 7, 10 * randInt(r, 1, 3), 1, 2, 10) },
      { id: "wanderung", head: ["Uhrzeit (h)", "Strecke (km)"], ax: { xMin: 8, xMax: 14, yMax: 30, yStep: 2, xLabel: "Uhrzeit in h", yLabel: "Strecke in km", yLabelEvery: 4 }, xs: [9, 10, 11, 12, 13], ys: (r: Rng) => walkUp(r, 5, 2 * randInt(r, 0, 2), 1, 3, 2) },
    ]);
    const ys = c.ys(rng).slice(0, c.xs.length);
    return {
      intro: [hTableRows(c.head[0], c.xs.map((x) => [f(x)]), [{ head: c.head[1], cells: ys.map((y) => [f(y)]) }, { head: "Punkt", cells: c.xs.map((_, i) => [LETTERS[i]]) }])],
      steps: [{ ...step(
        "Trage die Wertepaare als Punkte ein. Achte auf die Einteilung der Achsen.",
        [coord(c.ax, { place: c.xs.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, ys[i]] as Pt, mistakes: gpMistakes(x, ys[i], c.ax) })) })],
        `Lies an beiden Achsen ab, wie viel ein Kästchen bedeutet und wo die Achse beginnt. Nimm dann die erste Zeile der Tabelle: Welcher Wert aus „${c.head[0]}“ gehört zur Rechtsachse, welcher aus „${c.head[1]}“ zur Hochachse?`,
        c.xs.map((x, i) => `${LETTERS[i]}(${f(x)} | ${f(ys[i])})`).join(", "),
        [
          W("Achsen lesen", `Auf der Hochachse ist ein Kästchen ${f(c.ax.yStep ?? 1)} groß${c.ax.xStep ? `, auf der Rechtsachse ${f(c.ax.xStep)}` : ""}. Die Rechtsachse beginnt bei ${f(c.ax.xMin ?? 0)}.`),
          ...c.xs.map((x, i) => W(`Punkt ${LETTERS[i]}`, `Rechtswert ${f(x)}, Hochwert ${f(ys[i])}.`, `${LETTERS[i]}(${f(x)} | ${f(ys[i])})`)),
        ],
      ), hintRetry: `Auf der Hochachse ist ein Kästchen ${f(c.ax.yStep ?? 1)} groß${c.ax.xStep ? `, auf der Rechtsachse ${f(c.ax.xStep)}` : ""}. Die Rechtsachse beginnt bei ${f(c.ax.xMin ?? 0)}.` }],
      context: "punkte: " + c.id,
    };
  }
  // Stufe 3: Höhenprofil – erst die Einteilung wählen, dann 7 Punkte
  const region = pick(rng, [
    { ort: "im Harz", lo: 300, hi: 950, u: 50 },
    { ort: "im Harz (zum Brocken)", lo: 400, hi: 1100, u: 100 },
    { ort: "im Weserbergland", lo: 100, hi: 475, u: 25 },
    { ort: "im Solling", lo: 150, hi: 475, u: 25 },
    { ort: "im Teutoburger Wald", lo: 100, hi: 380, u: 20 },
  ]);
  const u = region.u;
  const n = 7;
  const heights: number[] = [u * Math.ceil(region.lo / u) + u * randInt(rng, 0, 3)];
  for (let i = 1; i < n; i++) heights.push(Math.max(region.lo, Math.min(region.hi, heights[i - 1] + u * pick(rng, [-2, -1, 1, 2, 3]))));
  const yMax = Math.ceil((Math.max(...heights) + 1) / u) * u;
  const smaller = [10, 20, 25, 50].filter((v) => v < u && yMax / v > 20).pop();
  const larger = [50, 100, 200, 250].find((v) => v > u && heights.some((h) => h % v !== 0));
  if (smaller === undefined || larger === undefined) return punkteEintragen(level, rng);
  const odd = heights.find((h) => h % larger !== 0)!;
  const opts = [`1 Kästchen = ${u} m`, `1 Kästchen = ${smaller} m`, `1 Kästchen = ${larger} m`];
  const km = Array.from({ length: n }, (_, i) => i * 2);
  return {
    intro: [text(`Höhenprofil einer Wanderung ${region.ort}:`), hTableRows("Strecke (km)", km.map((x) => [f(x)]), [{ head: "Höhe (m)", cells: heights.map((y) => [f(y)]) }, { head: "Punkt", cells: km.map((_, i) => [LETTERS[i]]) }])],
    steps: [
      step(`Die Hochachse hat höchstens 20 Kästchen und soll bis ${f(yMax)} m reichen. Welche Einteilung passt?`, [(() => {
        const node = choice(rng, [opts[0]], opts.slice(1)) as Extract<Content, { t: "choice" }>;
        node.mistakes = node.options.flatMap((o, k) => k === node.answer[0] ? [] : [om(
          k, "Rechne nach: Wie viele Kästchen brauchst du? Und lassen sich alle Höhen genau auf einer Linie eintragen?",
          o === opts[1] ? `Mit 1 Kästchen = ${smaller} m bräuchte man ${f(yMax / smaller)} Kästchen. Das sind mehr als 20.` : `Mit 1 Kästchen = ${larger} m lässt sich zum Beispiel ${odd} m nicht genau auf einer Linie eintragen.`,
          o === opts[1] ? `${f(yMax)} m : ${smaller} m = ${f(yMax / smaller)} Kästchen – zu viele.` : `${odd} m liegt bei dieser Einteilung zwischen zwei Linien.`, 1,
          { tag: o === opts[1] ? "Zu fein" : "Zu grob", rule: "Die Einteilung muss höchstens 20 Kästchen ergeben und alle Werte genau auf Linien treffen lassen.", next: "Teile die größte Höhe durch die Kästchenbreite und prüfe, ob alle Höhen ein Vielfaches davon sind." },
        )]);
        return node;
      })()], "Rechne nach: Wie viele Kästchen brauchst du jeweils? Und kann man alle Werte genau auf einer Linie eintragen?", `Mit ${smaller} m pro Kästchen bräuchte man mehr als 20 Kästchen (${f(yMax / smaller)}), mit ${larger} m könnte man ${odd} m nicht genau eintragen. ${u} m passt: ${yMax / u} Kästchen.`, [
        W("Zu feine Einteilung", `Mit ${smaller} m pro Kästchen bräuchte man mehr als 20 Kästchen.`, `${f(yMax)} : ${smaller} = ${f(yMax / smaller)}`),
        W("Zu grobe Einteilung", `Mit ${larger} m pro Kästchen ließe sich ${odd} m nicht genau eintragen.`),
        W("Passende Einteilung", `Mit ${u} m pro Kästchen sind es höchstens 20 Kästchen, und alle Höhen treffen auf Linien.`, `${f(yMax)} : ${u} = ${yMax / u}`),
      ]),
      step(
        "Trage die Punkte ein.",
        [coord({ xMax: 12, yMax, yStep: u, xLabel: "Strecke in km", yLabel: "Höhe in m", yLabelEvery: u * 2 }, { place: km.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, heights[i]] as Pt, mistakes: gpMistakes(x, heights[i], { xMax: 12, yMax, yStep: u }) })), connect: "open" })],
        `Beginne bei ${f(km[0])} km und ${f(heights[0])} m. Wie viele Kästchen nach oben sind das?`,
        km.map((x, i) => `${LETTERS[i]}(${x} | ${heights[i]})`).join(", "),
        [
          W("Achse lesen", `Ein Kästchen nach oben bedeutet ${u} m, ein Kästchen nach rechts 1 km.`),
          ...km.map((x, i) => W(`Punkt ${LETTERS[i]}`, `Rechtswert ${x} km, Hochwert ${f(heights[i])} m.`, `${LETTERS[i]}(${x} | ${f(heights[i])})`)),
        ],
      ),
    ],
    context: "höhenprofil: " + region.ort,
  };
}

// graph-verlauf-beschreiben --------------------------------------------------

const TREND = ["steigt", "fällt", "bleibt gleich"];

function verlaufBeschreiben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const s = pick(rng, SERIES);
    const h = humpValues(rng, s);
    if (!h) return verlaufBeschreiben(level, rng);
    const ys = h.ys;
    const minV = Math.min(...ys);
    if (ys.filter((y) => y === minV).length > 1) return verlaufBeschreiben(level, rng);
    const iMin = ys.indexOf(minV);
    const unit = s.yWord(0).replace(/^0 ?/, "");
    const xUnit = s.ax.xLabel.replace(/ in .*/, "");
    return {
      intro: [text(s.intro), coord(s.ax, { lines: [lineOf(s.xs, ys)] })],
      steps: [step(
        "Gib den höchsten und den tiefsten Punkt des Graphen an.",
        [text("Höchster Wert: ", g(ys[h.peak], [m(s.xs[h.peak], "Das ist der Ausgangswert. Gefragt ist hier der Wert an der Hochachse.")]), ` ${unit} bei ${xUnit} `, g(s.xs[h.peak], [m(ys[h.peak], "Hier ist der Ausgangswert gefragt (Rechtsachse).")])), text("Tiefster Wert: ", g(minV), ` ${unit} bei ${xUnit} `, g(s.xs[iMin]))],
        "Der höchste Punkt liegt am weitesten oben, der tiefste am weitesten unten. Lies jeweils beide Koordinaten ab.",
        `Höchster Punkt (${f(s.xs[h.peak])} | ${f(ys[h.peak])}), tiefster Punkt (${f(s.xs[iMin])} | ${f(minV)})`,
        [
          W("Höchsten Punkt suchen", "Der höchste Punkt liegt am weitesten oben. Man liest seine beiden Koordinaten ab: erst den Ausgangswert auf der Rechtsachse, dann den Wert auf der Hochachse.", `(${s.xWord(s.xs[h.peak])} | ${s.yWord(ys[h.peak])})`),
          W("Tiefsten Punkt suchen", "Der tiefste Punkt liegt am weitesten unten. Auch hier liest man beide Koordinaten ab.", `(${s.xWord(s.xs[iMin])} | ${s.yWord(minV)})`),
        ],
      )],
      context: "extrem: " + s.id,
    };
  }
  if (level === 2) {
    // Ballonfahrt / Wanderung mit Steigen, Gleichbleiben und Fallen
    const c = pick(rng, [
      { id: "ballon", intro: "Flughöhe eines Heißluftballons:", ax: { xMax: 90, xStep: 10, yMax: 600, yStep: 50, xLabel: "Zeit in min", yLabel: "Höhe in m", yLabelEvery: 100 }, unit: 50, maxU: 11, xs: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90], word: "die Höhe", xw: (x: number) => `${x} min`, pre: "", post: " min" },
      { id: "wasser", intro: "Wasser in einem Regenfass:", ax: { xMax: 12, yMax: 200, yStep: 10, xLabel: "Tag", yLabel: "Wasser in ℓ", yLabelEvery: 20 }, unit: 10, maxU: 19, xs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], word: "die Wassermenge", xw: (x: number) => `Tag ${x}`, pre: "Tag ", post: "" },
      { id: "wandern", intro: "Entfernung einer Wandergruppe von der Jugendherberge:", ax: { xMax: 8, yMax: 16, yStep: 1, xLabel: "Zeit in h", yLabel: "Entfernung in km" }, unit: 1, maxU: 15, xs: [0, 1, 2, 3, 4, 5, 6, 7, 8], word: "die Entfernung", xw: (x: number) => `${x} h`, pre: "", post: " h" },
    ]);
    const n = c.xs.length;
    // Abschnitte: steigen bis a, gleich bis b, fallen bis Ende
    const a = randInt(rng, 2, Math.floor(n / 2) - 1);
    const b = a + randInt(rng, 1, 2);
    const topU = randInt(rng, Math.max(a + 2, Math.floor(c.maxU * 0.6)), c.maxU);
    const up = sortedSample(rng, Array.from({ length: topU - 1 }, (_, i) => i + 1), a - 1);
    const ysU = [0, ...up, topU];
    for (let i = a + 1; i <= b; i++) ysU.push(topU);
    const downLen = n - 1 - b;
    const endU = randInt(rng, 0, Math.max(0, topU - downLen - 1));
    const down = sortedSample(rng, Array.from({ length: topU - endU - 1 }, (_, i) => endU + i + 1), downLen - 1).reverse();
    ysU.push(...down, endU);
    if (ysU.length !== n) return verlaufBeschreiben(level, rng);
    const ys = ysU.map((u) => u * c.unit);
    const intervals: [number, number, number][] = [[0, a, 0], [a, b, 2], [b, n - 1, 1]];
    const ask = pick(rng, [1, 1, 2, 2, 0]);
    const probe = pick(rng, intervals.filter((_, k) => k !== ask));
    const [p, q] = intervals[ask];
    const g1 = (idx: number) => g(c.xs[idx], [m(ys[idx], "Gesucht sind Werte auf der Rechtsachse.")]);
    const first = ask === 0
      ? text(`Der Graph steigt vom Start bis ${c.pre}`, g1(q), `${c.post}.`)
      : ask === 1
        ? text(`Der Graph bleibt gleich von ${c.pre}`, g1(p), `${c.post} bis ${c.pre}`, g1(q), `${c.post}.`)
        : text(`Der Graph fällt von ${c.pre}`, g1(p), `${c.post} bis zum Ende der Messung.`);
    return {
      intro: [text(c.intro), coord(c.ax, { lines: [lineOf(c.xs, ys)] })],
      steps: [step(
        "Beschreibe den Verlauf.",
        [
          first,
          text(`Zwischen ${c.xw(c.xs[probe[0]])} und ${c.xw(c.xs[probe[1]])}: `, { bold: c.word.charAt(0).toUpperCase() + c.word.slice(1) }, " ", sel(TREND, probe[2], TREND.flatMap((tw, k) => k === probe[2] ? [] : [om(
            k, "Verfolge den Graphen zwischen diesen beiden Werten von links nach rechts: Geht es bergauf, bergab oder waagerecht?",
            `Zwischen ${c.xw(c.xs[probe[0]])} und ${c.xw(c.xs[probe[1]])} ${probe[2] === 0 ? "geht der Graph bergauf" : probe[2] === 1 ? "geht der Graph bergab" : "verläuft der Graph waagerecht"}. „${tw}“ beschreibt einen anderen Verlauf.`,
            `Zwischen den beiden Werten ${probe[2] === 0 ? "geht der Graph bergauf" : probe[2] === 1 ? "geht der Graph bergab" : "verläuft der Graph waagerecht"}.`, 1,
            { tag: "Verlauf verwechselt", rule: "Bergauf heißt steigt, bergab heißt fällt, waagerecht heißt bleibt gleich.", next: "Lies den Graphen immer von links nach rechts." },
          )])), "."),
        ],
        `Gehe zwischen ${c.xw(c.xs[probe[0]])} und ${c.xw(c.xs[probe[1]])} von links nach rechts. Geht es dort bergauf, bergab oder waagerecht?`,
        `Steigt von ${c.xw(c.xs[0])} bis ${c.xw(c.xs[a])}, bleibt gleich bis ${c.xw(c.xs[b])}, fällt bis ${c.xw(c.xs[n - 1])}.`,
        [
          W("Graph von links lesen", "Man geht den Graphen von links nach rechts entlang und achtet auf bergauf, waagerecht und bergab."),
          W("Abschnitte", `Der Graph steigt von ${c.xw(c.xs[0])} bis ${c.xw(c.xs[a])}, bleibt dann gleich bis ${c.xw(c.xs[b])} und fällt danach bis ${c.xw(c.xs[n - 1])}.`),
          W("Gesuchtes Stück", `Zwischen ${c.xw(c.xs[probe[0]])} und ${c.xw(c.xs[probe[1]])} ${TREND[probe[2]]} ${c.word}.`),
        ],
      )],
      context: "verlauf: " + c.id,
    };
  }
  // Stufe 3: steilstes Stück oder Schwelle
  if (rng() < 0.5) {
    const s = pick(rng, SERIES);
    const h = humpValues(rng, s);
    if (!h) return verlaufBeschreiben(level, rng);
    const ys = h.ys;
    const diffs = ys.slice(1).map((y, i) => Math.abs(y - ys[i]));
    const maxD = Math.max(...diffs);
    if (diffs.filter((d) => d === maxD).length > 1) return verlaufBeschreiben(level, rng);
    const iMax = diffs.indexOf(maxD);
    const label = (i: number) => `zwischen ${s.xWord(s.xs[i])} und ${s.xWord(s.xs[i + 1])}`.replace(/Tag (\d+) und Tag/, "Tag $1 und Tag");
    const options = diffs.map((_, i) => label(i));
    const picked = shuffle(rng, options.filter((_, i) => i !== iMax)).slice(0, 3);
    const opts = shuffle(rng, [label(iMax), ...picked]);
    return {
      intro: [text(s.intro), coord(s.ax, { lines: [lineOf(s.xs, ys)] })],
      steps: [step(`Wo ändert sich ${s.what} am stärksten?`, [{ t: "choice", options: opts, answer: [opts.indexOf(label(iMax))], mistakes: opts.flatMap((o, k) => {
        const ii = options.indexOf(o);
        if (ii === iMax) return [];
        return [om(
          k, "Vergleiche, um wie viel sich der Wert in jedem Abschnitt ändert – nicht, wie hoch der Graph dort liegt.",
          `${o}: Der Wert ändert sich nur um ${s.yWord(diffs[ii])}. Das ist weniger als beim steilsten Stück.`,
          `${o}: Änderung nur um ${s.yWord(diffs[ii])}.`, 1,
          { tag: "Weniger Änderung", rule: "Die stärkste Änderung hat der Abschnitt, in dem der Graph am steilsten ist (bergauf oder bergab).", next: "Bestimme für jeden Abschnitt den Unterschied der beiden Werte." },
        )];
      }) }], "Vergleiche in jedem Abschnitt, um wie viel sich der Wert ändert. Das größte Minus oder Plus zeigt die stärkste Änderung.", `${label(iMax)}: Änderung um ${s.yWord(maxD)}`, [
        W("Änderungen bestimmen", "In jedem Abschnitt zählt der Unterschied der beiden Werte – egal ob es bergauf oder bergab geht.", ...diffs.map((d, k) => `${label(k)}: ${s.yWord(d)}`)),
        W("Größte Änderung", `Am größten ist die Änderung ${label(iMax)}: ${s.yWord(maxD)}.`),
      ])],
      context: "steilstes: " + s.id,
    };
  }
  const s = SERIES[3];
  const thr = pick(rng, [6, 7, 8]);
  const hv = humpValues(rng, s, thr);
  if (!hv) return verlaufBeschreiben(level, rng);
  const i = hv.ys.indexOf(thr), j = hv.ys.lastIndexOf(thr);
  if (i === j) return verlaufBeschreiben(level, rng);
  return {
    intro: [text(`Wasserstand eines Flusses während eines Hochwassers. Ab ${thr} m gilt Hochwasser-Alarm (gestrichelte Linie).`), coord(s.ax, { lines: [lineOf(s.xs, hv.ys), { points: [[0, thr], [14, thr]], dashed: true, color: "coral" }] })],
    steps: [step(
      `In welchem Zeitraum lag der Pegel bei ${thr} m oder darüber?`,
      [text("Von Tag ", g(s.xs[i], [], { tol: 0.5 }), " bis Tag ", g(s.xs[j], [], { tol: 0.5 }))],
      `Wo liegt der Graph auf oder über der Linie bei ${thr} m? Lies den ersten und den letzten Tag ab.`,
      j === s.xs.length - 1 ? `Der Graph erreicht ${thr} m an Tag ${s.xs[i]} und liegt bis zum Ende der Messung (Tag ${s.xs[j]}) auf oder über der Linie.` : `Der Graph erreicht ${thr} m an Tag ${s.xs[i]}; an Tag ${s.xs[j]} ist er zum letzten Mal auf der Linie, danach liegt er darunter.`,
      [
        W("Linie ansehen", `Die gestrichelte Linie zeigt ${thr} m. Gesucht ist der Zeitraum, in dem der Graph auf ihr oder darüber liegt.`),
        W("Anfang", `An Tag ${s.xs[i]} erreicht der Graph die Linie.`, `Tag ${s.xs[i]}`),
        W("Ende", j === s.xs.length - 1 ? `Der Graph bleibt bis zum Ende der Messung (Tag ${s.xs[j]}) auf oder über der Linie.` : `An Tag ${s.xs[j]} ist der Graph zum letzten Mal auf der Linie, danach liegt er darunter.`, `Tag ${s.xs[j]}`),
      ],
    )],
    context: "schwelle: pegel",
  };
}

// graph-verbinden-entscheiden ------------------------------------------------

interface ConnCtx { id: string; desc: string | ((ys: number[]) => string); head: [string, string]; ax: Axes | ((ys: number[]) => Axes); xs: number[]; ys: (rng: Rng) => number[]; connect: boolean; why: string }

const CONN: ConnCtx[] = [
  { id: "temperatur", desc: "Die Temperatur wurde alle zwei Stunden gemessen.", head: ["Uhrzeit (h)", "Temperatur (°C)"], ax: { xMin: 6, xMax: 20, yMax: 32, yStep: 2, xLabel: "Uhrzeit in h", yLabel: "Temperatur in °C" }, xs: [8, 10, 12, 14, 16, 18], ys: (r) => humpValues(r, { ...SERIES[0], xs: [8, 10, 12, 14, 16, 18] })?.ys ?? [10, 14, 18, 22, 20, 16], connect: true, why: "Auch zwischen den Messzeiten hat es eine Temperatur – die Punkte dürfen verbunden werden." },
  { id: "pflanze", desc: "Die Höhe einer Sonnenblume wurde jede Woche gemessen.", head: ["Woche", "Höhe (cm)"], ax: { xMax: 7, yMax: 200, yStep: 10, xLabel: "Woche", yLabel: "Höhe in cm", yLabelEvery: 20 }, xs: [1, 2, 3, 4, 5, 6], ys: (r) => walkUp(r, 6, 10 * randInt(r, 1, 2), 1, 3, 10), connect: true, why: "Die Pflanze wächst auch zwischen den Messtagen – die Punkte dürfen verbunden werden." },
  { id: "tank", desc: "Der Wasserstand in einem Tank wurde jede Minute abgelesen.", head: ["Zeit (min)", "Wasser (ℓ)"], ax: { xMax: 7, yMax: 70, yStep: 5, xLabel: "Zeit in min", yLabel: "Wasser in ℓ", yLabelEvery: 10 }, xs: [0, 1, 2, 3, 4, 5], ys: (r) => { const k = pick(r, [5, 8, 10, 12]); return [0, 1, 2, 3, 4, 5].map((x) => k * x); }, connect: true, why: "Das Wasser fließt gleichmäßig – auch nach 2,5 Minuten gibt es einen Wasserstand. Verbinden ist sinnvoll." },
  { id: "stifte", desc: (ys) => `Ein Bleistift kostet ${ys[0]} €.`, head: ["Anzahl Stifte", "Preis (€)"], ax: (ys) => ({ xMax: 7, yMax: 6 * ys[0] + 1, xLabel: "Anzahl", yLabel: "Preis in €", ...(ys[0] > 1 ? { yLabelEvery: 2 } : {}) }), xs: [1, 2, 3, 4, 5, 6], ys: (r) => { const p = pick(r, [1, 1, 2, 3, 4]); return [1, 2, 3, 4, 5, 6].map((x) => p * x); }, connect: false, why: "Es gibt keine halben Stifte – zwischen den Punkten gibt es keine sinnvollen Werte. Nicht verbinden." },
  { id: "geburten", desc: "Anzahl der Geburten in einem kleinen Krankenhaus pro Jahr:", head: ["Jahr", "Geburten"], ax: { xMin: 2019, xMax: 2025, yMax: 400, yStep: 20, xLabel: "Jahr", yLabel: "Geburten", yLabelEvery: 100 }, xs: [2020, 2021, 2022, 2023, 2024], ys: (r) => Array.from({ length: 5 }, () => 20 * randInt(r, 12, 19)), connect: false, why: "Gezählt wurde für ein ganzes Jahr. Einen Wert „Mitte 2021“ gibt es nicht – nicht verbinden." },
  { id: "eintritt", desc: (ys) => `Ein Eintritt ins Hallenbad kostet ${ys[0]} €.`, head: ["Anzahl Kinder", "Eintritt (€)"], ax: (ys) => ({ xMax: 7, yMax: 6 * ys[0] + 2, xLabel: "Kinder", yLabel: "Eintritt in €", yLabelEvery: 2 }), xs: [1, 2, 3, 4, 5, 6], ys: (r) => { const p = pick(r, [2, 3, 3, 4, 5]); return [1, 2, 3, 4, 5, 6].map((x) => p * x); }, connect: false, why: "Es gibt keine halben Kinder – nicht verbinden." },
  { id: "lose", desc: (ys) => `Auf dem Schulfest kostet ein Los ${ys[0]} €.`, head: ["Anzahl Lose", "Preis (€)"], ax: (ys) => ({ xMax: 7, yMax: 6 * ys[0] + 2, xLabel: "Anzahl Lose", yLabel: "Preis in €", yLabelEvery: 2 }), xs: [1, 2, 3, 4, 5, 6], ys: (r) => { const p = pick(r, [2, 3, 4, 5, 6]); return [1, 2, 3, 4, 5, 6].map((x) => p * x); }, connect: false, why: "Man kann nur ganze Lose kaufen – zwischen den Punkten gibt es keine sinnvollen Werte. Nicht verbinden." },
  { id: "klassen", desc: "Anzahl der Kinder in den sechs Klassen eines Jahrgangs:", head: ["Klasse", "Kinder"], ax: { xMax: 7, yMax: 32, yStep: 2, xLabel: "Klasse (Nr.)", yLabel: "Kinder", yLabelEvery: 4 }, xs: [1, 2, 3, 4, 5, 6], ys: (r) => Array.from({ length: 6 }, () => randInt(r, 22, 30)), connect: false, why: "Zwischen zwei Klassen gibt es keine „halbe Klasse“ mit einem Wert – nicht verbinden." },
  { id: "hoechst", desc: "An jedem Tag einer Woche wurde die Höchsttemperatur notiert.", head: ["Tag", "Höchsttemperatur (°C)"], ax: { xMax: 8, yMax: 30, yStep: 2, xLabel: "Tag (Nr.)", yLabel: "Höchsttemperatur in °C", yLabelEvery: 4 }, xs: [1, 2, 3, 4, 5, 6, 7], ys: (r) => Array.from({ length: 7 }, () => randInt(r, 14, 26)), connect: false, why: "Jeder Wert gilt für einen ganzen Tag. Einen Wert „zwischen Montag und Dienstag“ gibt es nicht – nicht verbinden." },
  { id: "badewanne", desc: "In eine Badewanne läuft gleichmäßig Wasser. Der Wasserstand wurde jede Minute abgelesen.", head: ["Zeit (min)", "Wasser (ℓ)"], ax: (ys) => ({ xMax: 7, yMax: Math.ceil((ys[5] + 5) / 10) * 10, yStep: 5, xLabel: "Zeit in min", yLabel: "Wasser in ℓ", yLabelEvery: 10 }), xs: [0, 1, 2, 3, 4, 5], ys: (r) => { const k = pick(r, [10, 12, 15, 20]); return [0, 1, 2, 3, 4, 5].map((x) => k * x); }, connect: true, why: "Das Wasser läuft gleichmäßig – auch nach 2,5 Minuten gibt es einen Wasserstand. Verbinden ist sinnvoll." },
  { id: "auto", desc: "Ein Auto fährt gleichmäßig schnell. Die zurückgelegte Strecke wurde jede Stunde notiert.", head: ["Zeit (h)", "Strecke (km)"], ax: (ys) => ({ xMax: 7, yMax: Math.ceil((ys[5] + 10) / 50) * 50, yStep: 25, xLabel: "Zeit in h", yLabel: "Strecke in km", yLabelEvery: 50 }), xs: [0, 1, 2, 3, 4, 5], ys: (r) => { const v = pick(r, [50, 60, 70, 80, 90]); return [0, 1, 2, 3, 4, 5].map((x) => v * x); }, connect: true, why: "Das Auto fährt auch zwischen den vollen Stunden weiter – es gibt zu jedem Zeitpunkt eine Strecke. Verbinden ist sinnvoll." },
  { id: "kerze", desc: "Eine Kerze brennt gleichmäßig ab. Ihre Länge wurde jede Stunde gemessen.", head: ["Brenndauer (h)", "Länge (cm)"], ax: (ys) => ({ xMax: 7, yMax: Math.ceil((ys[0] + 2) / 2) * 2, yStep: 1, xLabel: "Brenndauer in h", yLabel: "Länge in cm", yLabelEvery: 2 }), xs: [0, 1, 2, 3, 4, 5], ys: (r) => { const l0 = pick(r, [20, 24, 25, 30]); const rate = pick(r, [2, 3]); return [0, 1, 2, 3, 4, 5].map((x) => l0 - rate * x); }, connect: true, why: "Die Kerze brennt auch zwischen den vollen Stunden ab – es gibt zu jedem Zeitpunkt eine Länge. Verbinden ist sinnvoll." },
  { id: "tore", desc: "Tore einer Mannschaft an den ersten Spieltagen:", head: ["Spieltag", "Tore"], ax: { xMax: 7, yMax: 7, xLabel: "Spieltag", yLabel: "Tore" }, xs: [1, 2, 3, 4, 5, 6], ys: (r) => Array.from({ length: 6 }, () => randInt(r, 0, 6)), connect: false, why: "Zwischen zwei Spieltagen gibt es keine Tore-Werte – nicht verbinden." },
];

const CONN_REASONS = {
  yes: "Verbinden: Auch zwischen den Messpunkten gibt es sinnvolle Werte.",
  no: "Nicht verbinden: Zwischenwerte ergeben hier keinen Sinn.",
  wrongYes: "Verbinden: Punkte werden immer verbunden, damit man den Verlauf sieht.",
  wrongNo: "Nicht verbinden: Die Punkte liegen nicht auf einer Geraden.",
};

/** Warum passt ein Diagramm der Form „gewählt“ nicht, wenn die Form „richtig“ gilt? (0 Linie, 1 Treppe, 2 Punkte) */
const diagramWhy: Record<number, Record<number, string>> = {
  0: { 1: "Eine durchgehende Linie würde bedeuten, dass der Wert zwischen den vollen Zahlen gleichmäßig wächst. Hier springt er aber an den vollen Zahlen.", 2: "Eine Linie würde Zwischenwerte zeigen, die es hier nicht gibt: Man kann nur ganze Stücke kaufen." },
  1: { 0: "Eine Treppe würde bedeuten, dass sich der Wert nur sprunghaft ändert. Hier ändert er sich gleichmäßig, auch zwischen den vollen Zahlen.", 2: "Stufen würden Werte zwischen den ganzen Zahlen zeigen. Hier gibt es dazwischen nichts, denn man kann nur ganze Stücke kaufen." },
  2: { 0: "Einzelne Punkte würden bedeuten, dass es nur ganze Werte gibt. Hier gibt es auch Zwischenwerte, und sie wachsen gleichmäßig.", 1: "Einzelne Punkte würden bedeuten, dass es nur ganze Werte gibt. Hier gibt es auch Zwischenwerte, sie bleiben aber jeweils bis zur nächsten vollen Zahl gleich." },
};

function verbindenEntscheiden(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const c = pick(rng, CONN);
    const ys = c.ys(rng);
    const graph = coord(typeof c.ax === "function" ? c.ax(ys) : c.ax, { points: c.xs.map((x, i) => ({ at: [x, ys[i]] as Pt, label: "" })) });
    const desc = typeof c.desc === "function" ? c.desc(ys) : c.desc;
    const worked = [
      W("Zwischenwerte prüfen", "Man stellt sich einen Wert genau zwischen zwei Punkten vor und fragt: Gibt es ihn in Wirklichkeit?"),
      W("Urteil", c.why),
    ];
    if (level === 1) {
      const yn = ["Ja, verbinden.", "Nein, nicht verbinden."];
      const right = c.connect ? 0 : 1;
      return {
        intro: [text(desc), graph],
        steps: [step("Dürfen die Punkte verbunden werden?", [fixedChoiceM(yn, right, [om(
          1 - right, "Stell dir einen Wert genau zwischen zwei Punkten vor: Gibt es ihn in Wirklichkeit?",
          c.why, c.why, 1,
          { tag: c.connect ? "Zwischenwerte übersehen" : "Zwischenwerte angenommen", rule: "Punkte darf man verbinden, wenn es dazwischen sinnvolle Werte gibt.", next: "Frage dich, was genau zwischen zwei Messpunkten in Wirklichkeit passiert." },
        )])], "Gibt es zwischen zwei Messpunkten sinnvolle Zwischenwerte?", c.why, worked)],
        context: "verbinden: " + c.id,
      };
    }
    const opts = shuffle(rng, Object.values(CONN_REASONS));
    const rightText = c.connect ? CONN_REASONS.yes : CONN_REASONS.no;
    const reasonWhy = (o: string) => o === CONN_REASONS.wrongYes ? `Punkte werden nicht immer verbunden, nur damit man den Verlauf sieht. Entscheidend ist, ob es Zwischenwerte gibt. ${c.why}`
      : o === CONN_REASONS.wrongNo ? `Ob die Punkte auf einer Geraden liegen, ist nicht entscheidend. Entscheidend ist, ob es Zwischenwerte gibt. ${c.why}`
        : c.why;
    return {
      intro: [text(desc), graph],
      steps: [step("Dürfen die Punkte verbunden werden? Wähle die passende Begründung.", [{ t: "choice", options: opts, answer: [opts.indexOf(rightText)], mistakes: opts.flatMap((o, k) => o === rightText ? [] : [om(
        k, "Stell dir einen Wert genau zwischen zwei Punkten vor. Gibt es ihn in Wirklichkeit? Danach richtet sich, ob man verbindet.",
        reasonWhy(o), c.why, 1,
        { tag: "Begründung passt nicht", rule: "Punkte darf man verbinden, wenn es dazwischen sinnvolle Werte gibt – sonst nicht.", next: "Prüfe an dieser Situation, ob ein Wert zwischen zwei Messpunkten sinnvoll wäre." },
      )]) }], "Stell dir einen Wert genau zwischen zwei Punkten vor. Gibt es ihn in Wirklichkeit?", c.why, worked)],
      context: "begründen: " + c.id,
    };
  }
  // Stufe 3: Treppe, Linie oder Punkte – welches Diagramm passt? (zwei Diagramme zur Auswahl)
  const c = pick(rng, [
    { id: "parkhaus", desc: (p: number) => `Parken kostet ${p} € für jede angefangene Stunde.`, kind: 1, p: [1, 2, 3], xLabel: "Parkdauer in h", yLabel: "Preis in €", hint: "Was kostet es nach eineinhalb Stunden? Und was nach genau 1 Stunde?", why: "Schon eine angefangene Stunde kostet voll. Der Preis springt jeweils nach einer vollen Stunde – ein Treppengraph. Der volle Punkt zeigt, welcher Wert an der Sprungstelle gilt." },
    { id: "tretboot", desc: (p: number) => `Ein Tretboot kostet ${p} € für jede angefangene Stunde.`, kind: 1, p: [2, 3, 4], xLabel: "Fahrzeit in h", yLabel: "Preis in €", hint: "Was kostet es nach eineinhalb Stunden? Und was nach genau 1 Stunde?", why: "Angefangene Stunden werden voll bezahlt – der Preis steigt in Stufen." },
    { id: "wasser", desc: (p: number) => `In einen Eimer ${p === 1 ? "fließt" : "fließen"} gleichmäßig ${p} ${p === 1 ? "Liter" : "Liter"} pro Minute.`, kind: 0, p: [1, 2, 3], xLabel: "Zeit in min", yLabel: "Wasser in ℓ", hint: "Wie viel Wasser ist nach eineinhalb Minuten im Eimer?", why: "Die Wassermenge wächst gleichmäßig, auch zwischen den vollen Minuten – eine durchgehende Linie." },
    { id: "kopien", desc: (p: number) => `Eine Farbkopie kostet ${p} €.`, kind: 2, p: [1, 2], xLabel: "Anzahl Kopien", yLabel: "Preis in €", hint: "Kann man eine halbe Kopie kaufen?", why: "Es gibt nur ganze Kopien – einzelne Punkte, keine Linie." },
    { id: "kerze", desc: (p: number) => `Eine Kerze brennt gleichmäßig ab: jede Stunde ${p} cm.`, kind: 0, p: [1, 2], xLabel: "Brenndauer in h", yLabel: "abgebrannt in cm", hint: "Wie viel ist nach eineinhalb Stunden abgebrannt? Vergleiche die Werte bei 1 und 2 Stunden.", why: "Die Kerze brennt gleichmäßig ab, auch zwischen den vollen Stunden – eine durchgehende Linie." },
    { id: "schwimmbad", desc: (p: number) => `Im Spaßbad kostet jede angefangene Stunde ${p} €.`, kind: 1, p: [2, 3], xLabel: "Badezeit in h", yLabel: "Preis in €", hint: "Was kostet es nach eineinhalb Stunden? Und was nach genau 1 Stunde?", why: "Angefangene Stunden werden voll bezahlt – der Preis steigt in Stufen." },
    { id: "hefte", desc: (p: number) => `Ein Heft kostet ${p} €.`, kind: 2, p: [1, 2, 3], xLabel: "Anzahl Hefte", yLabel: "Preis in €", hint: "Kann man eineinhalb Hefte kaufen?", why: "Man kann nur ganze Hefte kaufen – nur einzelne Punkte, keine Linie." },
    { id: "karten", desc: (p: number) => `Eine Kinokarte kostet ${p} €.`, kind: 2, p: [2, 3], xLabel: "Anzahl Karten", yLabel: "Preis in €", hint: "Kann man eineinhalb Kinokarten kaufen?", why: "Es gibt nur ganze Karten – einzelne Punkte." },
    { id: "lauf", desc: (p: number) => `Eine Läuferin läuft gleichmäßig ${p} m pro Sekunde.`, kind: 0, p: [2, 3, 4], xLabel: "Zeit in s", yLabel: "Strecke in m", hint: "Wo ist die Läuferin nach eineinhalb Sekunden?", why: "Die Läuferin läuft auch zwischen den vollen Sekunden – eine durchgehende Linie." },
    { id: "kanu", desc: (p: number) => `Ein Kanu kostet ${p} € für jede angefangene Stunde.`, kind: 1, p: [3, 4, 5], xLabel: "Mietdauer in h", yLabel: "Preis in €", hint: "Was kostet es nach eineinhalb Stunden? Und was nach genau 1 Stunde?", why: "Angefangene Stunden werden voll bezahlt – der Preis steigt in Stufen." },
    { id: "postkarten", desc: (p: number) => `Eine Postkarte kostet ${p} €.`, kind: 2, p: [1, 2, 3], xLabel: "Anzahl Postkarten", yLabel: "Preis in €", hint: "Kann man eineinhalb Postkarten kaufen?", why: "Es gibt nur ganze Postkarten – einzelne Punkte, keine Linie." },
    { id: "leihrad", desc: (p: number) => `Ein Leihfahrrad kostet ${p} € für jede angefangene Stunde.`, kind: 1, p: [2, 3, 4], xLabel: "Mietdauer in h", yLabel: "Preis in €", hint: "Was kostet es nach eineinhalb Stunden? Und was nach genau 1 Stunde?", why: "Angefangene Stunden werden voll bezahlt – der Preis steigt in Stufen." },
    { id: "tischtennis", desc: (p: number) => `Ein Tischtennisplatz kostet ${p} € für jede angefangene Stunde.`, kind: 1, p: [1, 2, 3], xLabel: "Spielzeit in h", yLabel: "Preis in €", hint: "Was kostet es nach eineinhalb Stunden? Und was nach genau 1 Stunde?", why: "Angefangene Stunden werden voll bezahlt – der Preis steigt in Stufen." },
    { id: "wanderer", desc: (p: number) => `Eine Wanderin geht gleichmäßig ${p} km pro Stunde.`, kind: 0, p: [3, 4, 5], xLabel: "Zeit in h", yLabel: "Strecke in km", hint: "Wie weit ist die Wanderin nach eineinhalb Stunden gekommen? Vergleiche die Werte bei 1 und 2 Stunden.", why: "Die Wanderin geht auch zwischen den vollen Stunden weiter – eine durchgehende Linie." },
    { id: "aquarium", desc: (p: number) => `Ein Aquarium wird gleichmäßig gefüllt: ${p} Liter pro Minute.`, kind: 0, p: [2, 3, 4, 5], xLabel: "Zeit in min", yLabel: "Wasser in ℓ", hint: "Wie viel Wasser ist nach eineinhalb Minuten im Aquarium?", why: "Das Wasser läuft auch zwischen den vollen Minuten – eine durchgehende Linie." },
    { id: "baelle", desc: (p: number) => `Ein Ball kostet ${p} €.`, kind: 2, p: [2, 3, 4, 5], xLabel: "Anzahl Bälle", yLabel: "Preis in €", hint: "Kann man eineinhalb Bälle kaufen?", why: "Es gibt nur ganze Bälle – einzelne Punkte, keine Linie." },
    { id: "museum", desc: (p: number) => `Eine Eintrittskarte fürs Museum kostet ${p} €.`, kind: 2, p: [2, 3, 4], xLabel: "Anzahl Karten", yLabel: "Preis in €", hint: "Kann man eineinhalb Eintrittskarten kaufen?", why: "Es gibt nur ganze Karten – einzelne Punkte, keine Linie." },
    { id: "stifte", desc: (p: number) => `Ein Kugelschreiber kostet ${p} €.`, kind: 2, p: [1, 2, 3], xLabel: "Anzahl Stifte", yLabel: "Preis in €", hint: "Kann man eineinhalb Kugelschreiber kaufen?", why: "Es gibt nur ganze Stifte – einzelne Punkte, keine Linie." },
    { id: "schlauch", desc: (p: number) => `Aus einem Gartenschlauch fließen gleichmäßig ${p} Liter pro Minute.`, kind: 0, p: [2, 3, 4], xLabel: "Zeit in min", yLabel: "Wasser in ℓ", hint: "Wie viel Wasser ist nach eineinhalb Minuten geflossen?", why: "Das Wasser fließt auch zwischen den vollen Minuten – eine durchgehende Linie." },
  ]);
  const p = pick(rng, c.p);
  const n = pick(rng, [4, 5, 5, 6]);
  const ax: Axes = { xMax: n, yMax: p * n + p, yStep: p, xLabel: c.xLabel, yLabel: c.yLabel };
  const xs = Array.from({ length: n + 1 }, (_, i) => i);
  const lineG = coord(ax, { lines: [{ points: xs.map((x) => [x, p * x] as Pt) }] });
  // Treppe: jede Stufe gilt bis einschließlich zur vollen Stunde (voller Punkt am rechten Ende)
  const stairs = coord(ax, { lines: xs.slice(0, n).flatMap((k) => [{ points: [[k, p * (k + 1)], [k + 1, p * (k + 1)]] as Pt[] }, { points: [[k + 1, p * (k + 1)]] as Pt[], dots: true }]) });
  const dots = coord(ax, { points: xs.slice(1).map((x) => ({ at: [x, p * x] as Pt, label: "" })) });
  const graphs = [lineG, stairs, dots];
  const other = pick(rng, [0, 1, 2].filter((k) => k !== c.kind));
  const order = shuffle(rng, [c.kind, other]);
  const content: Content[] = [];
  order.forEach((gi, i) => { content.push(text({ bold: `Diagramm ${LETTERS[i]}` })); content.push(graphs[gi]); });
  const ux = c.xLabel.split(" in ").pop() ?? "";
  const uy = c.yLabel.split(" in ").pop() ?? "";
  const check = c.kind === 0
    ? W("Zwischenwert prüfen", `Bei 1 ${ux} sind es ${f(p)} ${uy}, bei 2 ${ux} sind es ${f(2 * p)} ${uy}. Bei 1,5 ${ux} liegt der Wert genau dazwischen.`, `(${f(p)} ${uy} + ${f(2 * p)} ${uy}) : 2 = ${f(1.5 * p)} ${uy}`)
    : c.kind === 1
      ? W("Zwischenwert prüfen", `Nach genau 1 ${ux} zahlt man ${f(p)} ${uy}. Nach 1,5 ${ux} ist die zweite Stunde angefangen, man zahlt schon ${f(2 * p)} ${uy}.`, `1 ${ux}: ${f(p)} ${uy}; 1,5 ${ux}: ${f(2 * p)} ${uy}`)
      : W("Zwischenwert prüfen", `Es gibt nur ganze Anzahlen: für 1 zahlt man ${f(p)} ${uy}, für 2 zahlt man ${f(2 * p)} ${uy}. Eine Anzahl wie 1,5 gibt es nicht, also auch keinen Wert dazwischen.`, `1 → ${f(p)} ${uy}; 2 → ${f(2 * p)} ${uy}`);
  const shortMsg = other === 0
    ? (c.kind === 1 ? "Eine Linie wächst gleichmäßig. Zahlt man bei 1,5 wirklich nur das Anderthalbfache?" : "Eine Linie hat auch bei 1,5 einen Wert. Kann es hier einen solchen Wert geben?")
    : other === 1
      ? (c.kind === 0 ? "Eine Treppe bleibt zwischen zwei ganzen Zahlen gleich. Ist das hier so?" : "Eine Treppe hat auch bei 1,5 einen Wert. Gibt es den hier überhaupt?")
      : "Einzelne Punkte gibt es nur bei ganzen Zahlen. Hat die Zuordnung hier auch bei 1,5 einen Wert?";
  return {
    intro: [text(c.desc(p)), ...content],
    steps: [step("Welches Diagramm stellt die Zuordnung richtig dar?", [fixedChoiceM(["Diagramm A", "Diagramm B"], order.indexOf(c.kind), [om(
      order.indexOf(other), shortMsg,
      diagramWhy[other][c.kind], c.why, 1,
      { tag: ["Linie gewählt", "Treppe gewählt", "Punkte gewählt"][other], rule: "Linie: es gibt auch Zwischenwerte, die gleichmäßig wachsen. Treppe: Zwischenwerte gibt es, aber der Wert springt. Punkte: nur ganze Werte.", next: "Überlege an einem Zwischenwert wie 1,5, welche Form das Diagramm dort haben muss." },
    )])], c.hint, c.why, [
      check,
      W("Form des Diagramms", c.why),
    ])],
    context: "diagramm wählen: " + c.id,
  };
}

// graph-geschichte-zuordnen --------------------------------------------------

const LINE_STYLES_OLD: Partial<Line>[] = [{}, { color: "coral", dashed: true }, { color: "muted" }, { dashed: true }];
/** vier klar unterscheidbare Graphen (Farbkonzept B): blau durchgezogen, orange lang gestrichelt, violett Strich-Punkt, Tinte kurz gestrichelt */
const LINE_STYLES: Partial<Line>[] = [{ color: "g1" }, { color: "g2" }, { color: "g3" }, { color: "ink", dashed: true }];
/** Graphen mit den neuen Linienarten; zählt wie die frühere Fassung (Fingerabdruck) */
const styledCoord = (ax: Axes, lines: Line[]): Content =>
  keyLike(coord(ax, { lines: lines.map((l, i) => ({ ...l, ...LINE_STYLES[i] })) }), coord(ax, { lines: lines.map((l, i) => ({ ...l, ...LINE_STYLES_OLD[i] })) }));

function geschichteZuordnen(level: Level, rng: Rng): Draft {
  const ax: Axes = { xMax: 40, xStep: 5, yMax: 1200, yStep: 100, xLabel: "Zeit in min", yLabel: "Entfernung von zu Hause in m", xLabelEvery: 10, yLabelEvery: 200 };
  if (level < 3) {
    const n = name(rng);
    const ds = shuffle(rng, [600, 700, 800, 900, 1000, 1100]);
    const kinds = [
      (d: number, t1: number, pause: number) => ({ pts: [[0, 0], [t1, d], [t1 + pause, d], [t1 + pause + t1, 0]] as Pt[], story: `${n} geht zum Spielplatz, bleibt dort eine Weile und geht dann auf demselben Weg zurück.` }),
      (d: number, t1: number) => ({ pts: [[0, 0], [t1, d], [2 * t1, 0]] as Pt[], story: `${n} bringt einen Brief zum Briefkasten und kehrt sofort wieder um.` }),
      (d: number, t1: number) => ({ pts: [[0, 0], [t1, d], [40, d]] as Pt[], story: `${n} geht ohne Pause zum Sportplatz und bleibt dort beim Training.` }),
      (d: number, t1: number, pause: number) => ({ pts: [[0, 0], [5, Math.round(d / 200) * 100], [5 + pause, Math.round(d / 200) * 100], [5 + pause + t1, d]] as Pt[], story: `${n} geht mit dem Hund Gassi. Unterwegs bleibt ${n} stehen, weil der Hund schnüffelt, dann geht es weiter bis zum Wald.` }),
      (d: number, t1: number) => ({ pts: [[0, d], [t1, 0]] as Pt[], story: `${n} kommt vom Sportplatz ohne Pause nach Hause.` }),
    ];
    const pickK = level === 1 ? shuffle(rng, [3, 2, 1, 4]).slice(0, 2) : shuffle(rng, [0, 1, 2, 3]).slice(0, 3);
    const FEAT = [
      "steigt, bleibt dann waagerecht (Pause) und fällt danach wieder auf 0",
      "steigt und fällt sofort wieder auf 0, ohne waagerechtes Stück",
      "steigt und bleibt dann bis zum Ende waagerecht",
      "steigt, hat unterwegs ein waagerechtes Stück (Pause) und steigt danach weiter",
      "beginnt weit oben und fällt geradlinig auf 0",
    ];
    const SHORT_FEAT = [
      "steigt, pausiert und fällt wieder",
      "steigt und fällt sofort",
      "steigt und bleibt oben",
      "steigt, pausiert und steigt weiter",
      "startet oben und fällt",
    ];
    const chosen = pickK.map((k, i) => ({ k, ...kinds[k](ds[i], 5 * randInt(rng, 2, 3), 5 * randInt(rng, 1, 2)) }));
    if (chosen.some((c) => c.pts[c.pts.length - 1][0] > 40)) return geschichteZuordnen(level, rng);
    // Rückmeldung 26.10. („B und C liegen aufeinander“): zwei Wege dürfen nicht länger als 3 Minuten fast deckungsgleich
    // verlaufen (gleiche Steigung ab 0, gleiche Pausenhöhe) – sonst sind sie im Bild nicht zu unterscheiden
    const yAt = (pts: Pt[], x: number): number | null => {
      for (let k = 0; k + 1 < pts.length; k++) {
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
        if (x >= x0 && x <= x1) return x1 === x0 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
      return null;
    };
    const tooClose = (a: Pt[], b: Pt[]) => {
      let near = 0;
      for (let x = 0.5; x <= 40; x += 0.5) {
        const ya = yAt(a, x), yb = yAt(b, x);
        if (ya !== null && yb !== null && Math.abs(ya - yb) < 25) near += 0.5;
      }
      return near > 3;
    };
    if (chosen.some((a, i) => chosen.some((b, j) => j > i && tooClose(a.pts, b.pts)))) return geschichteZuordnen(level, rng);
    const labels = chosen.map((_, i) => `Graph ${LETTERS[i]}`);
    const right = shuffle(rng, chosen.map((c) => c.story));
    const pairMistakes = chosen.flatMap((ci, i) => chosen.flatMap((cj, j) => i === j ? [] : [{
      left: i, right: right.indexOf(cj.story),
      message: `Beschreibe den Verlauf von ${labels[i]} in eigenen Worten: Wo steigt er, wo bleibt er gleich, wo fällt er? Vergleiche dann mit der Geschichte.`,
      why: `${labels[i]} ${FEAT[ci.k]}. Diese Geschichte gehört aber zu einem Graphen, der ${FEAT[cj.k]}.`,
      tag: "Verlauf passt nicht", rule: "Waagerecht heißt: Die Entfernung ändert sich nicht (Pause). Steigt der Graph, entfernt man sich von zu Hause, fällt er, kommt man näher.",
      next: "Gehe den Graphen von links nach rechts durch und erzähle dazu die Geschichte.",
      short: `${labels[i]} ${FEAT[ci.k]} – das passt nicht zu dieser Geschichte.`, row: i + 1,
    }]));
    return {
      intro: [text(`Die Graphen zeigen ${chosen.length} verschiedene Wege von ${n}.`), styledCoord(ax, chosen.map((c, i) => ({ points: c.pts, label: LETTERS[i] })))],
      steps: [step(`Ordne jedem Graphen die passende Geschichte zu.`, [{ t: "match", left: labels, right, answer: chosen.map((c) => right.indexOf(c.story)), mistakes: pairMistakes }], `${labels[0]} ${SHORT_FEAT[chosen[0].k]}, ${labels[1]} ${SHORT_FEAT[chosen[1].k]}. ${level === 1 ? `Was macht ${n} bei diesen Verläufen?` : "Vergleiche die Verläufe mit den Geschichten."}`, chosen.map((c, i) => `${labels[i]}: ${c.story}`).join(" "), [
        W("Merkmale lesen", "Steigt der Graph, entfernt man sich von zu Hause. Waagerecht heißt: Pause. Fällt er, kommt man zurück."),
        ...chosen.map((c, i) => W(labels[i], `Der Graph ${FEAT[c.k]}.`, `→ ${c.story}`)),
      ])],
      context: `geschichte L${level}`,
    };
  }
  // Stufe 3: Füllgraphen zu Gefäßformen – alle in einem Koordinatensystem, verschieden lange Füllzeiten
  const H = 20;
  const curve12 = (T: number, fn: (t: number) => number): Pt[] => Array.from({ length: 13 }, (_, i) => [rnd((i * T) / 12), rnd(fn(i / 12) * H)] as Pt);
  // feiner abgetastet (24 Stücke, am Anfang noch dichter), damit der Trichter-Graph keinen Knick zeigt
  const US = [...[1, 2, 3, 4, 5].map((k) => (k / 6) ** 2 / 24), ...Array.from({ length: 25 }, (_, i) => i / 24)].sort((a, b) => a - b);
  const curve = (T: number, fn: (t: number) => number): Pt[] => US.map((u) => [rnd(u * T), rnd(fn(u) * H)] as Pt);
  const vessels = [
    { story: "Zylinder: überall gleich breit", shape: "cylinder", fn: (u: number) => u },
    { story: "Trichterförmiges Glas: unten schmal, oben breit", shape: "funnel", fn: (u: number) => Math.sqrt(u) },
    { story: "Kolben: unten breit, oben schmal", shape: "flask", fn: (u: number) => u * u },
    { story: "Zwei Zylinder übereinander: unten breit, oben schmal", shape: "stack-wide", fn: (u: number) => (u <= 0.75 ? (u / 0.75) * 0.5 : 0.5 + ((u - 0.75) / 0.25) * 0.5) },
    { story: "Zwei Zylinder übereinander: unten schmal, oben breit", shape: "stack-narrow", fn: (u: number) => (u <= 0.25 ? (u / 0.25) * 0.5 : 0.5 + ((u - 0.25) / 0.75) * 0.5) },
    { story: "Bauchige Vase: unten und oben schmal, in der Mitte breit", shape: "vase", fn: (u: number) => 0.5 + 0.5 * Math.sign(u - 0.5) * Math.abs(2 * u - 1) ** 3 },
  ] as const satisfies readonly { story: string; shape: VesselShape; fn: (u: number) => number }[];
  const order = shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, 4);
  const times = shuffle(rng, [25, 30, 35, 40]);
  const fax: Axes = { xMax: 40, xStep: 5, yMax: 20, yStep: 2, xLabel: "Zeit in s", yLabel: "Füllhöhe in cm", xLabelEvery: 10, yLabelEvery: 4 };
  const labels = order.map((_, i) => `Graph ${LETTERS[i]}`);
  const right = shuffle(rng, order.map((vi) => vessels[vi].story));
  const VFEAT = [
    "steigt gleichmäßig (gerade Linie)",
    "steigt erst schnell und wird dann immer flacher",
    "steigt erst langsam und wird dann immer steiler",
    "verläuft erst flach und knickt dann in einen steileren Verlauf ab",
    "verläuft erst steil und knickt dann in einen flacheren Verlauf ab",
    "ist zuerst steil, dann flach und am Ende wieder steil",
  ];
  const pairMistakes = order.flatMap((vi, i) => order.flatMap((vj, j) => i === j ? [] : [{
    left: i, right: right.indexOf(vessels[vj].story),
    message: `Wo ist das Gefäß schmal, wo breit? Schmal heißt: Das Wasser steigt schnell, der Graph wird steil. Vergleiche mit dem Verlauf von ${labels[i]}.`,
    why: `${labels[i]} ${VFEAT[vi]}. Das gehört zu einem anderen Gefäß als dieses; dieses Gefäß gehört zu einem Graphen, der ${VFEAT[vj]}.`,
    tag: "Form passt nicht", rule: "Breite Stellen: Das Wasser steigt langsam, der Graph ist flach. Schmale Stellen: Das Wasser steigt schnell, der Graph ist steil.",
    next: "Lies den Graphen von links nach rechts und stelle dir vor, wie das Gefäß an den steilen und flachen Stellen aussehen muss.",
    short: `${labels[i]} ${VFEAT[vi]} – das passt nicht zu diesem Gefäß.`, row: i + 1,
  }]));
  // Antwortkarten (F043): die Gefäße als Querschnitt ohne Beschreibung, nur „Gefäß 1“ … darunter; zählt wie die Textfassung
  const story = (vi: number) => vessels[vi].story;
  const cardName = (vi: number) => `Gefäß ${right.indexOf(story(vi)) + 1}`;
  const textMatch: Content = { t: "match", left: labels, right, answer: order.map((vi) => right.indexOf(story(vi))), mistakes: pairMistakes };
  const shapeOf = (s: string) => vessels.find((v) => v.story === s)!.shape;
  const cardMatch = keyLike({ ...textMatch, right: right.map((_, k) => `Gefäß ${k + 1}`), rightCards: vesselCards(right.map(shapeOf)) }, textMatch);
  return {
    // Rückmeldung 26.10. („Arbeitsauftrag nicht ganz klar“): was „gleichmäßig“ heißt, warum die Graphen verschieden lang sind,
    // worauf man achten soll – Schlüssel wie vorher (keyLike/keyInstruction)
    intro: [keyLike(text("Vier Gefäße werden gleichmäßig mit Wasser gefüllt: jede Sekunde gleich viel Wasser, bis es 20 cm hoch steht. Die Gefäße sind verschieden groß, deshalb sind sie verschieden schnell voll. Die Graphen zeigen, wie hoch das Wasser nach und nach steht."), text("Vier Gefäße werden gleichmäßig mit Wasser gefüllt, bis sie 20 cm hoch voll sind. Die Graphen zeigen die Füllhöhe.")), keyLike(styledCoord(fax, order.map((vi, i) => ({ points: curve(times[i], vessels[vi].fn), label: LETTERS[i] }))), coord(fax, { lines: order.map((vi, i) => ({ points: curve12(times[i], vessels[vi].fn), label: LETTERS[i], ...LINE_STYLES_OLD[i] })) }))],
    steps: [{ ...step("Welcher Graph gehört zu welchem Gefäß? Achte darauf, wo der Graph steil und wo er flach ist.", [cardMatch], "Wo das Gefäß schmal ist, steigt das Wasser schnell und der Graph wird steil. Wo es breit ist, steigt es langsam.", order.map((vi, i) => `${labels[i]}: ${cardName(vi)} (${story(vi)})`).join(" · "), [
      { ...W("Regel", "Wo das Gefäß schmal ist, steigt das Wasser schnell, und der Graph wird steil. Wo es breit ist, steigt das Wasser langsam, und der Graph wird flach."), show: [vesselRow(right.map(shapeOf), { fill: 0.5, names: right.map((_, k) => `Gefäß ${k + 1}`) })] },
      ...order.map((vi, i) => W(labels[i], `Der Graph ${VFEAT[vi]}.`, `→ ${cardName(vi)}: ${story(vi)}`)),
    ]), keyInstruction: "Ordne jedem Graphen das passende Gefäß zu." }],
    context: "füllgraph",
  };
}

// graph-darstellung-pruefen --------------------------------------------------

function darstellungPruefen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const c = pick(rng, PLOT_L1.filter((p) => p.id !== "geschwister"));
    const xs = c.xs;
    let ys = c.ys(rng).map((y) => Math.min(y, c.ax.yMax - 1));
    if (c.id === "hefte") { const pp = pick(rng, [1, 2, 2, 3]); ys = xs.map((x) => pp * x); }
    // Achsen auf die Daten zugeschnitten (Stufe 2: quadratisch, damit auch vertauschte Achsen passen)
    const top = Math.max(...ys) + 2;
    const side = Math.max(xs[xs.length - 1] + 2, top);
    const ax: Axes = level === 1 ? { ...c.ax, xMax: xs[xs.length - 1] + 1, yMax: Math.max(top, 4) } : { ...c.ax, xMax: side, yMax: side };
    const good = pts(xs, ys);
    const j1 = randInt(rng, 1, 3);
    const wrong1 = good.map((p, i) => (i === j1 ? [p[0], p[1] + (p[1] + 2 <= ax.yMax ? 2 : -2)] as Pt : p));
    const j2 = pick(rng, [0, 4].filter((i) => i !== j1));
    const wrong2 = level === 1
      ? good.map((p, i) => (i === j2 ? [p[0], p[1] + (p[1] + 1 <= ax.yMax ? 1 : -1)] as Pt : p))
      : good.map((p) => [p[1], p[0]] as Pt);
    const wrong3 = good.map((p) => [Math.min(p[0] + 1, ax.xMax), p[1]] as Pt);
    const sets = [good, wrong1, level === 1 ? wrong2 : wrong3];
    if (level === 2) sets[1] = wrong2;
    if (new Set(sets.map((s) => JSON.stringify(s))).size < 3) return darstellungPruefen(level, rng);
    const order = shuffle(rng, [0, 1, 2]);
    const content: Content[] = [hTable(c.head[0], c.head[1], xs.map((x) => [f(x)]), ys.map((y) => [f(y)]))];
    order.forEach((si, i) => { content.push(text({ bold: `Graph ${LETTERS[i]}` })); content.push(coord(ax, { points: sets[si].map((p) => ({ at: p, label: "" })) })); });
    /** Was ist an diesem Graphen falsch? */
    const flaw = (si: number): string => {
      if (level === 2) {
        return si === 1 ? `Die Achsen sind vertauscht: Es steht zum Beispiel (${f(ys[0])} | ${f(xs[0])}) statt (${f(xs[0])} | ${f(ys[0])}).`
          : `Alle Punkte sind um eins nach rechts verschoben: Es steht zum Beispiel (${f(xs[0] + 1)} | ${f(ys[0])}) statt (${f(xs[0])} | ${f(ys[0])}).`;
      }
      const t = sets[si].findIndex((pp, i) => pp[0] !== good[i][0] || pp[1] !== good[i][1]);
      return `Bei ${f(xs[t])} liegt der Punkt bei ${f(sets[si][t][1])}, in der Tabelle steht aber ${f(ys[t])}.`;
    };
    const letters = ["Graph A", "Graph B", "Graph C"];
    return {
      intro: content,
      steps: [step("Welcher Graph stellt die Tabelle richtig dar?", [fixedChoiceM(letters, order.indexOf(0), letters.flatMap((_, k) => order[k] === 0 ? [] : [om(
        k, level === 1 ? "Prüfe jeden Punkt dieses Graphen einzeln: Stimmen Rechtswert und Hochwert mit der Tabelle überein?" : "Prüfe bei diesem Graphen: Steht der Ausgangswert auf der Rechtsachse? Liegt jeder Punkt über dem richtigen Wert?",
        flaw(order[k]), flaw(order[k]), 1 + k,
        { tag: level === 2 ? (order[k] === 1 ? "Achsen vertauscht" : "Verschoben") : "Punkt falsch", rule: "Jeder Punkt gehört zu einem Wertepaar: Ausgangswert nach rechts, zugeordneter Wert nach oben.", next: "Lies bei jedem Punkt Rechtswert und Hochwert ab und vergleiche mit der Tabelle." },
      )]))], `Prüfe Punkt für Punkt an der Tabelle: Rechts ${f(xs[0])} gehört hoch ${f(ys[0])}. Stimmen auch die übrigen Punkte?`, level === 1 ? "In den anderen Graphen liegt je ein Punkt falsch." : "Ein Graph hat die Achsen vertauscht, einer ist um eine Einheit nach rechts verschoben.", [
        W("Punkte prüfen", "Jeder Punkt muss zu einem Wertepaar der Tabelle passen: Der Ausgangswert steht auf der Rechtsachse, der zugeordnete Wert auf der Hochachse."),
        ...order.map((si, k) => W(letters[k], si === 0 ? "Alle Punkte passen zur Tabelle." : flaw(si))),
      ])],
      context: `prüfen L${level}: ` + c.id,
    };
  }
  // Stufe 3: Darf man zwischen den Punkten ablesen? Zählwerte je Stunde (nein) oder Messwerte (ja)
  const c = pick(rng, [
    { id: "autos", ok: false, intro: (x0: number) => `An einer Straße wurde gezählt, wie viele Autos in jeder Stunde vorbeifuhren (der Wert bei ${hh(x0)} zählt die Stunde von ${hh(x0)} bis ${hh(x0 + 1)}).`, yLabel: "Autos pro Stunde", unit: 20, lo: 2, hi: 9, yMax: 200, claim: (t: string, v: string) => `„Um ${t} fuhren ${v} Autos vorbei.“` },
    { id: "besucher", ok: false, intro: (x0: number) => `Im Museum wurde gezählt, wie viele Besucher in jeder Stunde hereinkamen (der Wert bei ${hh(x0)} zählt die Stunde von ${hh(x0)} bis ${hh(x0 + 1)}).`, yLabel: "Besucher pro Stunde", unit: 10, lo: 2, hi: 9, yMax: 100, claim: (t: string, v: string) => `„Um ${t} kamen ${v} Besucher herein.“` },
    { id: "temperatur", ok: true, intro: () => "Die Temperatur wurde jede volle Stunde gemessen.", yLabel: "Temperatur in °C", unit: 2, lo: 5, hi: 13, yMax: 30, claim: (t: string, v: string) => `„Um ${t} waren es etwa ${v} °C.“` },
    { id: "pegel", ok: true, intro: () => "Der Wasserstand im Hafen wurde jede volle Stunde gemessen.", yLabel: "Wasserstand in dm", unit: 2, lo: 3, hi: 13, yMax: 30, claim: (t: string, v: string) => `„Um ${t} war der Wasserstand etwa ${v} dm.“` },
  ]);
  const start = pick(rng, [6, 7, 8]);
  const xs = [start, start + 1, start + 2, start + 3, start + 4];
  // Zählwerte springen, Messwerte (Temperatur, Wasserstand) ändern sich allmählich
  let u0 = randInt(rng, c.lo, c.hi);
  const ys = xs.map((_, k) => (c.ok ? c.unit * (k === 0 ? u0 : (u0 = Math.max(c.lo, Math.min(c.hi, u0 + pick(rng, [-2, -1, 1, 2]))))) : c.unit * randInt(rng, c.lo, c.hi)));
  const i = randInt(rng, 0, 3);
  if (ys[i] === ys[i + 1] || (ys[i] + ys[i + 1]) % 2 !== 0) return darstellungPruefen(level, rng);
  const mid = rnd((ys[i] + ys[i + 1]) / 2);
  const who = name(rng);
  const good = "Das kann man so ablesen – zwischen zwei Messungen ändert sich der Wert allmählich.";
  const bad = "Stimmt nicht: Die Werte gelten jeweils für eine ganze Stunde. Die Punkte hätten gar nicht verbunden werden dürfen.";
  const never = "Stimmt nicht: An einem Graphen darf man nur genau an den Messpunkten ablesen.";
  return {
    intro: [text(c.intro(xs[0])), coord({ xMin: start - 1, xMax: start + 5, yMax: c.yMax, yStep: c.unit, xLabel: "Uhrzeit in h", yLabel: c.yLabel, yLabelEvery: c.unit * 2 }, { lines: [lineOf(xs, ys)] })],
    steps: [step(
      `${who} liest am Graphen ab: ${c.claim(hh(xs[i] + 0.5), f(mid))} Was meinst du?`,
      [(() => {
        const rightText = c.ok ? good : bad;
        const node = choice(rng, [rightText], [c.ok ? bad : good, never]) as Extract<Content, { t: "choice" }>;
        const whyFor = (o: string) => c.ok
          ? (o === bad ? "Hier wird ein Wert zu einem Zeitpunkt gemessen, und die Größe ändert sich allmählich. Deshalb gibt es zwischen den Messungen Werte." : "An einem Graphen darf man auch zwischen den Messpunkten ablesen, wenn es dort sinnvolle Werte gibt. Das ist hier der Fall.")
          : (o === good ? "Hier wird pro Stunde gezählt: Der Wert gilt für die ganze Stunde. Er ändert sich nicht allmählich, sondern springt von Stunde zu Stunde." : "Das ist zu pauschal: Bei Messwerten darf man zwischen den Punkten ablesen. Hier stehen aber Zählwerte pro Stunde.");
        node.mistakes = node.options.flatMap((o, k) => o === rightText ? [] : [om(
          k, "Was zeigt ein Punkt: einen Messwert zu einem Zeitpunkt oder eine Anzahl für eine ganze Stunde?",
          whyFor(o), whyFor(o), 1,
          { tag: "Ablesen falsch beurteilt", rule: "Messwerte zu einem Zeitpunkt darf man dazwischen ablesen. Zählwerte für ganze Stunden nicht.", next: "Lies im Text nach, ob gemessen oder gezählt wurde, und was ein Punkt bedeutet." },
        )]);
        return node;
      })()],
      "Was zeigt ein Punkt: einen Messwert zu einem Zeitpunkt oder eine Anzahl für eine ganze Stunde?",
      c.ok ? "Die Größe ändert sich stetig – zwischen den Messpunkten kann man ungefähre Werte ablesen." : "Die Werte gelten jeweils für eine ganze Stunde. Zwischenwerte gibt es nicht – die Linie verleitet zu einem falschen Ablesen.",
      [
        W("Was zeigt ein Punkt?", c.ok ? "Ein Punkt ist ein Messwert zu einem bestimmten Zeitpunkt." : "Ein Punkt gibt die Anzahl für eine ganze Stunde an."),
        W("Zwischen den Punkten", c.ok ? "Die Größe ändert sich allmählich, deshalb kann man zwischen den Messpunkten ungefähre Werte ablesen." : "Zwischenwerte gibt es nicht. Die Linie zwischen den Punkten verleitet nur zu einem falschen Ablesen."),
      ],
    )],
    context: "prüfen: " + c.id,
  };
}

// graph-zwei-vergleichen -----------------------------------------------------

interface DuoCtx { id: string; pre: string; post: string; intro: string; ax: Axes; xs: number[]; unitY: number; base: number; names: [string, string]; what: string; xWord: (x: number) => string; yWord: (y: number) => string; lead: string }

const DUO: DuoCtx[] = [
  { id: "wettlauf", pre: "", post: " s", intro: "Zwei Kinder laufen um die Wette. Wer langsamer ist, bekommt einen Vorsprung.", ax: { xMax: 60, xStep: 5, yMax: 400, yStep: 20, xLabel: "Zeit in s", yLabel: "Strecke in m", xLabelEvery: 10, yLabelEvery: 100 }, xs: [0, 10, 20, 30, 40, 50, 60], unitY: 20, base: 0, names: ["Lena", "Tom"], what: "Strecke", xWord: (x) => `${x} Sekunden`, yWord: (y) => `${f(y)} m`, lead: "vorn" },
  { id: "temperatur", pre: "", post: " Uhr", intro: "Temperaturen in Cuxhaven und in Göttingen an einem Tag:", ax: { xMin: 6, xMax: 14, yMax: 30, yStep: 2, xLabel: "Uhrzeit in h", yLabel: "Temperatur in °C" }, xs: [6, 8, 10, 12, 14], unitY: 2, base: 4, names: ["Cuxhaven", "Göttingen"], what: "Temperatur", xWord: hh, yWord: (y) => `${f(y)} °C`, lead: "wärmer" },
  { id: "sparen", pre: "Woche ", post: "", intro: "Zwei Geschwister sparen für ein Fahrrad.", ax: { xMax: 12, yMax: 200, yStep: 10, xLabel: "Woche", yLabel: "Erspartes in €", yLabelEvery: 20 }, xs: [0, 2, 4, 6, 8, 10, 12], unitY: 10, base: 0, names: ["Mia", "Jonas"], what: "Erspartes", xWord: (x) => `Woche ${x}`, yWord: (y) => `${f(y)} €`, lead: "vorn" },
  { id: "pflanzen", pre: "Tag ", post: "", intro: "Zwei Bohnenpflanzen wachsen um die Wette.", ax: { xMax: 12, yMax: 100, yStep: 5, xLabel: "Tag", yLabel: "Höhe in cm", yLabelEvery: 10 }, xs: [0, 2, 4, 6, 8, 10, 12], unitY: 5, base: 0, names: ["Pflanze 1", "Pflanze 2"], what: "Höhe", xWord: (x) => `Tag ${x}`, yWord: (y) => `${f(y)} cm`, lead: "höher" },
];

/** Zwei steigende Reihen, die sich genau einmal an einem Messpunkt kreuzen */
function duoValues(rng: Rng, c: DuoCtx): { a: number[]; b: number[]; cross: number } | null {
  const n = c.xs.length;
  const cross = randInt(rng, 2, n - 3);
  const incA = Array.from({ length: n - 1 }, () => randInt(rng, 1, 2));
  const aU = [randInt(rng, 3, 5)];
  for (let i = 1; i < n; i++) aU.push(aU[i - 1] + incA[i - 1]);
  const bU: number[] = Array(n).fill(0);
  bU[cross] = aU[cross];
  for (let i = cross - 1; i >= 0; i--) bU[i] = bU[i + 1] - incA[i] - randInt(rng, 1, 2);
  for (let i = cross + 1; i < n; i++) bU[i] = bU[i - 1] + incA[i - 1] + randInt(rng, 1, 2);
  if (bU[0] < 0) return null;
  if (c.id === "wettlauf") { const b0 = bU[0]; for (let i = 0; i < n; i++) { aU[i] -= b0; bU[i] -= b0; } }
  if (Math.max(...aU, ...bU) * c.unitY + c.base > c.ax.yMax) return null;
  return { a: aU.map((v) => v * c.unitY + c.base), b: bU.map((v) => v * c.unitY + c.base), cross };
}

function zweiVergleichen(level: Level, rng: Rng): Draft {
  const c = pick(rng, DUO);
  const v = duoValues(rng, c);
  if (!v) return zweiVergleichen(level, rng);
  const [A, B] = rng() < 0.5 ? c.names : [c.names[1], c.names[0]];
  const graph = coord(c.ax, { lines: [lineOf(c.xs, v.a, { label: A }), lineOf(c.xs, v.b, { label: B, dashed: true, color: "coral" })] });
  const intro = [text(`${c.intro} (${A}: durchgezogene Linie, ${B}: gestrichelte Linie)`), graph];
  if (level === 1) {
    const wantA = rng() < 0.5;
    const idx = pick(rng, c.xs.map((_, i) => i).filter((i) => i > 0 && i !== v.cross && Math.abs(v.a[i] - v.b[i]) >= 2 * c.unitY && (v.a[i] > v.b[i]) === wantA));
    if (idx === undefined) return zweiVergleichen(level, rng);
    const ans = v.a[idx] > v.b[idx] ? 0 : 1;
    const q = c.lead === "vorn" ? `Wer liegt nach ${c.xWord(c.xs[idx])} vorn?` : c.lead === "wärmer" ? `Wo ist es um ${c.xWord(c.xs[idx])} wärmer?` : `Welche Pflanze ist an ${c.xWord(c.xs[idx])} höher?`;
    return {
      intro,
      steps: [step(q, [fixedChoiceM([A, B], ans, [om(
        1 - ans, "Gehe zum Ausgangswert und vergleiche: Welcher Graph liegt dort weiter oben?",
        `Bei ${c.xWord(c.xs[idx])} hat ${A} ${c.yWord(v.a[idx])} und ${B} ${c.yWord(v.b[idx])}. Der größere Wert liegt weiter oben.`,
        `Bei ${c.xWord(c.xs[idx])}: ${A} ${c.yWord(v.a[idx])}, ${B} ${c.yWord(v.b[idx])}.`, 0,
        { tag: "Graphen verwechselt", rule: "Der Graph, der bei einem Ausgangswert weiter oben liegt, hat dort den größeren Wert.", next: "Unterscheide die beiden Linien (durchgezogen und gestrichelt) und lies beide Werte bei diesem Ausgangswert ab." },
      )])], `Gehe bei ${c.xWord(c.xs[idx])} senkrecht nach oben. Welche Linie liegt dort höher?`, `Bei ${c.xWord(c.xs[idx])}: ${A} ${c.yWord(v.a[idx])}, ${B} ${c.yWord(v.b[idx])}.`, [
        W("Werte ablesen", `Bei ${c.xWord(c.xs[idx])} gehen wir senkrecht nach oben zu beiden Linien und lesen ab.`, `${A}: ${c.yWord(v.a[idx])}`, `${B}: ${c.yWord(v.b[idx])}`),
        W("Vergleichen", `Der Graph mit dem größeren Wert liegt weiter oben: ${ans === 0 ? A : B}.`),
      ])],
      context: "vergleich: " + c.id,
    };
  }
  if (level === 2) {
    const tolX = (c.ax.xStep ?? 1) / 2;
    return {
      intro,
      steps: [step(
        "Wann haben beide den gleichen Wert? Lies den Schnittpunkt ab.",
        [text(`Zeitpunkt: ${c.pre}`, g(c.xs[v.cross], [m(v.a[v.cross], "Das ist der Wert an der Hochachse. Gesucht ist zuerst der Ausgangswert.")], { tol: tolX }), c.post), text(`${c.what}: `, g(v.a[v.cross], [], { tol: c.unitY / 2 }), ` ${c.yWord(0).replace(/^0 ?/, "")}`)],
        `Suche zwischen ${c.xWord(c.xs[0])} und ${c.xWord(c.xs[c.xs.length - 1])} die Stelle, an der beide Linien gleich hoch liegen. Lies dort Rechts- und Hochwert ab.`,
        `Die Graphen schneiden sich bei (${f(c.xs[v.cross])} | ${f(v.a[v.cross])}).`,
        [
          W("Schnittpunkt suchen", "Dort, wo sich die beiden Graphen kreuzen, haben beide denselben Wert."),
          W("Koordinaten ablesen", `Senkrecht nach unten liest man den Zeitpunkt ab, waagerecht nach links den Wert.`, `(${f(c.xs[v.cross])} | ${f(v.a[v.cross])})`),
        ],
      )],
      context: "schnittpunkt: " + c.id,
    };
  }
  const idx = pick(rng, c.xs.map((_, i) => i).filter((i) => i > 0 && i !== v.cross && Math.abs(v.a[i] - v.b[i]) >= 2 * c.unitY));
  if (idx === undefined) return zweiVergleichen(level, rng);
  const diff = Math.abs(v.a[idx] - v.b[idx]);
  const firstLead = v.a[0] > v.b[0] ? 0 : 1;
  const who = [A, B];
  const leadWord = c.id === "temperatur" ? "ist es wärmer in" : c.lead === "höher" ? "ist höher:" : "liegt vorn:";
  /** Auswahl „wer liegt vorn“ mit gezielter Fehlerkarte: at = Messpunkt, der zum Vergleich dient */
  const leadSel = (correct: number, at: number, row: number): SelectGap => sel(who, correct, [om(
    1 - correct, "Lies den Graphen an dieser Stelle ab: Welche der beiden Linien liegt weiter oben?",
    `Bei ${c.xWord(c.xs[at])} hat ${A} ${c.yWord(v.a[at])} und ${B} ${c.yWord(v.b[at])}. Vorn liegt der Graph mit dem größeren Wert.`,
    `Bei ${c.xWord(c.xs[at])}: ${A} ${c.yWord(v.a[at])}, ${B} ${c.yWord(v.b[at])}.`, row,
    { tag: "Linie verwechselt", rule: "Vorn liegt der Graph, der weiter oben verläuft.", next: "Unterscheide durchgezogene und gestrichelte Linie und lies beide Werte ab." },
  )]);
  return {
    intro,
    steps: [
      { ...step(`Wie groß ist der Unterschied bei ${c.xWord(c.xs[idx])}?`, [text(g(diff, [m(Math.max(v.a[idx], v.b[idx]), "Das ist nur ein Wert. Bilde die Differenz beider Werte.")], { tol: c.unitY / 2 }), ` ${c.yWord(0).replace(/^0 ?/, "")}`)], `Lies bei ${c.xWord(c.xs[idx])} den oberen und den unteren Wert ab. Wie groß ist der Unterschied?`, `${c.yWord(Math.max(v.a[idx], v.b[idx]))} − ${c.yWord(Math.min(v.a[idx], v.b[idx]))} = ${c.yWord(diff)}`, [
        W("Beide Werte ablesen", `Bei ${c.xWord(c.xs[idx])} liest man beide Werte ab.`, `${A}: ${c.yWord(v.a[idx])}`, `${B}: ${c.yWord(v.b[idx])}`),
        W("Unterschied berechnen", "Der Unterschied ist die Differenz: größerer Wert minus kleinerer Wert.", `${c.yWord(Math.max(v.a[idx], v.b[idx]))} − ${c.yWord(Math.min(v.a[idx], v.b[idx]))} = ${c.yWord(diff)}`),
      ]), hintRetry: `Bei ${c.xWord(c.xs[idx])}: ${A} ${c.yWord(v.a[idx])}, ${B} ${c.yWord(v.b[idx])}. Zieh den kleineren Wert vom größeren ab.` },
      step(
        "Vervollständige den Bericht des Reporters.",
        [
          text(`Zu Beginn ${leadWord} `, leadSel(firstLead, 0, 0), "."),
          text(`Gleich ${c.id === "temperatur" ? "warm" : "auf"} sind beide bei ${c.pre}`, g(c.xs[v.cross], [], { tol: (c.ax.xStep ?? 1) / 2 }), `${c.post}.`),
          text(`Danach ${leadWord} `, leadSel(1 - firstLead, c.xs.length - 1, 2), "."),
        ],
        "Lies den Graphen von links nach rechts: Welche Linie liegt oben? Wo schneiden sie sich?",
        `Zu Beginn: ${who[firstLead]}; gleichauf bei ${c.xWord(c.xs[v.cross])}; danach: ${who[1 - firstLead]}.`,
        [
          W("Zu Beginn", `Ganz links hat ${A} ${c.yWord(v.a[0])} und ${B} ${c.yWord(v.b[0])}. Die obere Linie liegt vorn.`, `vorn: ${who[firstLead]}`),
          W("Schnittpunkt", `Dort, wo sich die Linien kreuzen, sind beide gleichauf: bei ${c.xWord(c.xs[v.cross])}.`),
          W("Danach", `Nach dem Schnittpunkt liegt die andere Linie oben: Am Ende hat ${A} ${c.yWord(v.a[c.xs.length - 1])} und ${B} ${c.yWord(v.b[c.xs.length - 1])}.`, `vorn: ${who[1 - firstLead]}`),
        ],
      ),
    ],
    context: "reporter: " + c.id,
  };
}

// prop-graph-erkennen --------------------------------------------------------

const polyline = (fn: (x: number) => number, x0: number, x1: number, n = 16): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [rnd(x), rnd(fn(x))] as Pt; });

function propGraphErkennen(level: Level, rng: Rng): Draft {
  const X = 10, Y = 10;
  if (level < 3) {
    const [k1, k2] = shuffle(rng, [0.5, 0.75, 1, 1.5, 2, 2.5, 3]).slice(0, 2);
    const line = (k: number, b = 0): Pt[] => polyline((x) => b + k * x, 0, Math.min(X, (Y - b) / k), 1);
    const q1 = pick(rng, [10, 12]), q2 = pick(rng, [3, 3.2]);
    const bent = shuffle(rng, [
      polyline((x) => (x * x) / q1, 0, 10, 20),
      polyline((x) => q2 * Math.sqrt(x), 0, 9, 40),
      polyline((x) => 10 - (10 - x) * (10 - x) / 10, 0, 10, 20),
    ]);
    const WHY_LINE = "Eine Gerade, die durch den Ursprung (0 | 0) geht: Das ist der Graph einer proportionalen Zuordnung.";
    const WHY_BENT = "Der Graph ist gekrümmt und keine Gerade. Bei einer proportionalen Zuordnung ist der Graph gerade.";
    const curves: { pts: Pt[]; ok: boolean; why: string }[] = [{ pts: line(k1), ok: true, why: WHY_LINE }, { pts: bent[0], ok: false, why: WHY_BENT }];
    if (level === 1) curves.push(rng() < 0.6 ? { pts: line(k2), ok: true, why: WHY_LINE } : { pts: bent[1], ok: false, why: WHY_BENT }, { pts: bent[rng() < 0.5 ? 1 : 2], ok: false, why: WHY_BENT });
    else {
      const b0 = pick(rng, [1, 2, 3]);
      curves.push({ pts: line(pick(rng, [0.5, 0.75, 1]), b0), ok: false, why: "Der Graph ist eine Gerade, beginnt aber nicht im Ursprung (0 | 0), sondern weiter oben auf der Hochachse. Bei proportionalen Zuordnungen gehört zu 0 der Wert 0." });
      curves.push(rng() < 0.4 ? { pts: line(k2), ok: true, why: WHY_LINE } : rng() < 0.5 ? { pts: polyline((x) => 8 - 0.7 * x, 0, X, 1), ok: false, why: "Der Graph fällt und geht nicht durch den Ursprung. Bei einer proportionalen Zuordnung steigt der Graph vom Ursprung aus." } : { pts: bent[1], ok: false, why: WHY_BENT });
    }
    if (new Set(curves.map((c) => JSON.stringify(c.pts))).size < 4) return propGraphErkennen(level, rng);
    const order = shuffle(rng, [0, 1, 2, 3]);
    const lines = order.map((ci, i) => ({ points: curves[ci].pts, label: LETTERS[i] }));
    const correct = order.map((ci, i) => (curves[ci].ok ? `Graph ${LETTERS[i]}` : "")).filter(Boolean);
    const wrong = order.map((ci, i) => (!curves[ci].ok ? `Graph ${LETTERS[i]}` : "")).filter(Boolean);
    const options = ["Graph A", "Graph B", "Graph C", "Graph D"];
    return {
      // vier Graphen in vier Linienarten (wie antiprop-graph, Rückmeldung 27.10.) – Schlüssel wie vorher
      intro: [keyLike(coord({ xMax: X, yMax: Y, xLabel: "x", yLabel: "y" }, { lines: lines.map((l, i) => ({ ...l, ...LINE_STYLES[i] })) }), coord({ xMax: X, yMax: Y, xLabel: "x", yLabel: "y" }, { lines }))],
      steps: [step("Welche Graphen gehören zu proportionalen Zuordnungen? Wähle alle aus.", [{ t: "choice", options, answer: correct.map((cc) => options.indexOf(cc)).sort(), multiple: true, mistakes: order.map((ci, i) => om(
        i,
        curves[ci].ok ? "Prüfe auch die Graphen, die du nicht angekreuzt hast: Ist der Graph eine Gerade, die durch den Ursprung geht?" : "Prüfe bei diesem Graphen: Ist er eine Gerade, und geht er durch den Ursprung (0 | 0)?",
        curves[ci].why, curves[ci].why, i + 1,
        { tag: curves[ci].ok ? "Ursprungsgerade übersehen" : "Keine Ursprungsgerade", rule: "Der Graph einer proportionalen Zuordnung ist eine Gerade durch den Ursprung (0 | 0).", next: "Prüfe bei jedem Graphen zwei Dinge: gerade? durch (0 | 0)?" },
      )) }], "Prüfe bei jedem Graphen zwei Dinge: Ist er gerade, und geht er durch (0 | 0)?", `Ursprungsgeraden: ${correct.join(", ")}. Nicht proportional: ${wrong.join(", ")}.`, [
        W("Merkmale", "Ein proportionaler Graph ist eine Gerade, die durch den Ursprung (0 | 0) geht. Jeder Graph wird darauf geprüft."),
        ...order.map((ci, i) => W(`Graph ${LETTERS[i]}`, curves[ci].why, curves[ci].ok ? "→ proportional" : "→ nicht proportional")),
      ])],
      context: `erkennen L${level}`,
    };
  }
  const c = pick(rng, PROP.filter((p) => p.ks.some((k) => isInt(k) && k <= 20)));
  const k = pick(rng, c.ks.filter((q) => isInt(q) && q <= 20));
  const xStep = 1;
  const xMax = 8;
  const yStep = [1, 2, 5, 10, 20].find((st) => (k * xMax) / st <= 20) ?? 20;
  const yMax = Math.ceil((k * xMax) / yStep) * yStep;
  const onGrid = [1, 2, 3, 4, 5, 6, 7, 8].filter((x) => isInt((k * x) / yStep));
  if (onGrid.length < 3) return propGraphErkennen(level, rng);
  const [x1, x2, x3] = shuffle(rng, onGrid).slice(0, 3);
  return {
    intro: [text("Der Graph gehört zu einer proportionalen Zuordnung."), coord({ xMax, yMax, yStep, xStep, xLabel: c.xHead, yLabel: c.yHead, yLabelEvery: yStep * 2 }, { lines: [{ points: [[0, 0], [xMax, k * xMax]] }] })],
    steps: [step(
      "Lies drei Wertepaare ab und bestimme den Proportionalitätsfaktor k.",
      [text("(", f(x1), " | ", g(k * x1), ")   (", f(x2), " | ", g(k * x2), ")   (", g(x3, [m(k * x3, "Hier ist der Ausgangswert gesucht.")]), " | ", f(k * x3), ")"), text("k = ", g(k, [m(rnd(1 / k), "Andersherum: k = y : x.")], { dec: true }), ` ${c.kUnit}`)],
      "Lies an Gitterpunkten ab, durch die der Graph genau geht. k ist der Quotient y : x.",
      `(${x1} | ${f(k * x1)}), (${x2} | ${f(k * x2)}), (${x3} | ${f(k * x3)}); k = ${f(k * x1)} : ${x1} = ${f(k)}`,
      [
        W("Gitterpunkte ablesen", "An Stellen, an denen der Graph genau auf einem Gitterpunkt liegt, kann man beide Koordinaten sicher ablesen.", `(${x1} | ${f(k * x1)})`, `(${x2} | ${f(k * x2)})`, `(${x3} | ${f(k * x3)})`),
        W("Faktor bestimmen", "Der Proportionalitätsfaktor k ist der Quotient y : x eines Wertepaars.", `k = ${f(k * x1)} : ${x1} = ${f(k)}`),
      ],
    )],
    context: "ablesen k: " + c.id,
  };
}

// prop-graph-zeichnen --------------------------------------------------------

function propGraphZeichnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const xs = sortedSample(rng, [2, 3, 4, 5, 6, 7, 8], 3);
    const k = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9].filter((kk) => kk * Math.max(...xs) <= (kk % 2 === 0 ? 36 : 20)));
    const yStep = k % 2 === 0 ? 2 : 1;
    const yMax = Math.ceil((Math.max(...xs) * k + 1) / (5 * yStep)) * 5 * yStep;
    // Hälfte der Aufgaben mit Alltagskontext (Achsenbeschriftung passend, Einheitspreis plausibel), Hälfte wie bisher mit x und y
    const ctx1 = [
      { s: `1 Heft kostet ${k} €.`, x: "Anzahl Hefte", y: "Preis in €", lo: 2, hi: 4 },
      { s: `1 Liter Saft kostet ${k} €.`, x: "Saft in ℓ", y: "Preis in €", lo: 2, hi: 3 },
      { s: `1 kg Äpfel kosten ${k} €.`, x: "Masse in kg", y: "Preis in €", lo: 2, hi: 5 },
      { s: `In 1 Minute fließen ${k} ℓ Wasser in einen Tank.`, x: "Zeit in min", y: "Wasser in ℓ", lo: 2, hi: 9 },
      { s: `1 Kugel Eis kostet ${k} €.`, x: "Anzahl Kugeln", y: "Preis in €", lo: 2, hi: 3 },
      { s: `1 Brezel kostet ${k} €.`, x: "Anzahl Brezeln", y: "Preis in €", lo: 2, hi: 3 },
      { s: `1 Kilogramm Trauben kostet ${k} €.`, x: "Masse in kg", y: "Preis in €", lo: 3, hi: 6 },
    ].filter((c) => k >= c.lo && k <= c.hi);
    const ctx = randInt(rng, 0, 1) && ctx1.length ? pick(rng, ctx1) : null;
    return {
      intro: [text(ctx ? `${ctx.s} Der Punkt P(1 | ${k}) liegt auf dem Graphen dieser proportionalen Zuordnung.` : `Der Punkt P(1 | ${k}) liegt auf dem Graphen einer proportionalen Zuordnung.`)],
      steps: [step(
        `Setze die Punkte der Ursprungsgeraden mit x = ${xs.join(", x = ")}.`,
        [coord({ xMax: 8, yMax, yStep, xLabel: ctx?.x ?? "x", yLabel: ctx?.y ?? "y", yLabelEvery: yStep === 2 ? 4 : 2 }, { points: [{ at: [1, k], label: "P" }], place: xs.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, k * x] as Pt, mistakes: gpMistakes(x, k * x, { xMax: 8, yMax, yStep }) })) })],
        `Zu 1 gehört ${k}. Was gehört zu ${xs[0]}?`,
        xs.map((x, i) => `${LETTERS[i]}(${x} | ${k * x})`).join(", "),
        [
          W("Faktor erkennen", `Der Punkt P(1 | ${k}) zeigt: Zu 1 gehört ${k}. Bei einer proportionalen Zuordnung ist das der Faktor.`),
          ...xs.map((x, i) => W(`Punkt ${LETTERS[i]}`, `Zu ${x} gehört das ${x}-Fache von ${k}.`, `${x} · ${k} = ${k * x} → ${LETTERS[i]}(${x} | ${k * x})`)),
        ],
      )],
      context: ctx ? "zeichnen L1 (Kontext)" : "zeichnen L1",
    };
  }
  if (level === 2) {
    const px = pick(rng, [2, 2, 3, 4, 4, 6, 8]);
    const py = pick(rng, [1, 2, 3, 4, 5, 6, 7, 9, 10, 12, 15].filter((v) => v !== px && gcd(v, px) < px));
    const k = py / px;
    const cands = [0.25, 0.5, 0.75, 1.5, 2, 2.5, 3, 4, 5].map((q) => q * px).filter((x) => isInt(x) && x >= 1 && isInt(k * x) && x <= 15 && x !== px && k * x <= 20);
    const xs = sortedSample(rng, cands, Math.min(randInt(rng, 2, 3), cands.length));
    if (cands.length < 4) return propGraphZeichnen(level, rng);
    const xMax = 15, yMax = Math.ceil((Math.max(...xs.map((x) => k * x), py) + 1) / 5) * 5;
    const ctx2 = [
      { s: `${cnt(px, "Heft kostet", "Hefte kosten")} ${py} €.`, x: "Anzahl Hefte", y: "Preis in €", lo: 0.5, hi: 3 },
      { s: `${cnt(px, "Liter Saft kostet", "Liter Saft kosten")} ${py} €.`, x: "Saft in ℓ", y: "Preis in €", lo: 1, hi: 3 },
      { s: `${px} kg Äpfel kosten ${py} €.`, x: "Masse in kg", y: "Preis in €", lo: 2, hi: 4 },
      { s: `In ${px} Minuten fließen ${py} ℓ Wasser in einen Tank.`, x: "Zeit in min", y: "Wasser in ℓ", lo: 0.5, hi: 9 },
      { s: `${px} Kugeln Eis kosten ${py} €.`, x: "Anzahl Kugeln", y: "Preis in €", lo: 1.5, hi: 2.5 },
      { s: `${px} Brezeln kosten ${py} €.`, x: "Anzahl Brezeln", y: "Preis in €", lo: 1, hi: 2.5 },
      { s: `${px} kg Kartoffeln kosten ${py} €.`, x: "Masse in kg", y: "Preis in €", lo: 1, hi: 2 },
      { s: `${px} Meter Band kosten ${py} €.`, x: "Länge in m", y: "Preis in €", lo: 0.5, hi: 2 },
    ].filter((c) => k >= c.lo && k <= c.hi);
    const ctx = randInt(rng, 0, 1) && ctx2.length ? pick(rng, ctx2) : null;
    return {
      intro: [text(ctx ? `${ctx.s} Der Punkt P(${px} | ${py}) liegt auf dem Graphen dieser proportionalen Zuordnung.` : `Der Punkt P(${px} | ${py}) liegt auf dem Graphen einer proportionalen Zuordnung.`)],
      steps: [step(
        `Setze die Punkte der Ursprungsgeraden mit x = ${xs.join(", x = ")}.`,
        [coord({ xMax, yMax, xLabel: ctx?.x ?? "x", yLabel: ctx?.y ?? "y", yLabelEvery: 2 }, { points: [{ at: [px, py], label: "P" }], place: xs.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, k * x] as Pt, mistakes: gpMistakes(x, k * x, { xMax, yMax }) })) })],
        `Der Punkt P(${px} | ${py}) zeigt den Faktor. Was gehört zu ${xs[0]}?`,
        xs.map((x, i) => `${LETTERS[i]}(${x} | ${f(k * x)})`).join(", "),
        [
          W("Faktor erkennen", `Der Punkt P(${px} | ${py}) zeigt: Zu ${px} gehört ${py}. Daraus folgt der Faktor: ${f(py)} : ${px}${isInt(k) ? ` = ${f(k)}` : decOk(k, 2) ? ` = ${f(k)}` : ` ≈ ${(Math.round(k * 100) / 100).toString().replace(".", ",")}`}.`),
          ...xs.map((x, i) => W(`Punkt ${LETTERS[i]}`, `${x} ist das ${f(x / px)}-Fache von ${px}, also ist auch der y-Wert das ${f(x / px)}-Fache von ${py}.`, `${f(x / px)} · ${py} = ${f(k * x)} → ${LETTERS[i]}(${x} | ${f(k * x)})`)),
        ],
      )],
      context: ctx ? "zeichnen L2 (Kontext)" : "zeichnen L2",
    };
  }
  const c = pick(rng, [
    { id: "papier", sent: "10 Blatt Papier wiegen 50 g.", k: 5, xStep: 50, yStep: 250, xMax: 500, xLabel: "Anzahl Blatt", yLabel: "Masse in g" },
    { id: "saft", sent: "2 Liter Saft kosten 3 €.", k: 1.5, xStep: 2, yStep: 3, xMax: 20, xLabel: "Saft in ℓ", yLabel: "Preis in €" },
    { id: "radtour", sent: "In 2 Stunden fährt ein Radfahrer gleichmäßig 30 km.", k: 15, xStep: 1, yStep: 15, xMax: 8, xLabel: "Zeit in h", yLabel: "Strecke in km" },
    { id: "wasser", sent: "In 5 Minuten fließen 60 Liter Wasser in ein Becken.", k: 12, xStep: 5, yStep: 60, xMax: 40, xLabel: "Zeit in min", yLabel: "Wasser in ℓ" },
    { id: "münzen", sent: "20 Ein-Euro-Münzen wiegen 150 g.", k: 7.5, xStep: 20, yStep: 150, xMax: 200, xLabel: "Anzahl Münzen", yLabel: "Masse in g" },
  ]);
  const nX = c.xMax / c.xStep;
  const yMax = c.k * c.xMax;
  const xs = sortedSample(rng, Array.from({ length: nX }, (_, i) => (i + 1) * c.xStep), 3);
  return {
    intro: [text(`${c.sent} Die Zuordnung ist proportional.`)],
    steps: [step(
      "Setze drei Punkte des Graphen. Achte auf die Einteilung der Achsen.",
      [text(`Punkte für ${c.xLabel.replace(/ in .*/, "")} = ${xs.map(f).join("; ")}:`), coord({ xMax: c.xMax, xStep: c.xStep, yMax, yStep: c.yStep, xLabel: c.xLabel, yLabel: c.yLabel }, { place: xs.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, rnd(c.k * x)] as Pt, mistakes: gpMistakes(x, rnd(c.k * x), { xMax: c.xMax, xStep: c.xStep, yMax, yStep: c.yStep }) })) })],
      `Ein Kästchen nach rechts bedeutet ${f(c.xStep)}, eins nach oben ${f(c.yStep)}. Wie viel gehört zu ${f(c.xStep)}?`,
      xs.map((x, i) => `${LETTERS[i]}(${f(x)} | ${f(c.k * x)})`).join(", "),
      [
        W("Faktor bestimmen", `${c.sent} Daraus folgt der Faktor k = ${f(c.k)}.`),
        W("Achsen lesen", `Ein Kästchen nach rechts bedeutet ${f(c.xStep)}, eines nach oben ${f(c.yStep)}.`),
        ...xs.map((x, i) => W(`Punkt ${LETTERS[i]}`, `Zu ${f(x)} gehört ${f(x)} mal ${f(c.k)}.`, `${f(x)} · ${f(c.k)} = ${f(rnd(c.k * x))} → ${LETTERS[i]}(${f(x)} | ${f(rnd(c.k * x))})`)),
      ],
    )],
    context: "zeichnen L3: " + c.id,
  };
}

// antiprop-graph -------------------------------------------------------------

function antiGraph(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const K = pick(rng, [8, 10, 12, 15, 16, 18, 20, 24, 30, 36]);
    const X = 12, Y = 12;
    const hyper = polyline((x) => K / x, K / Y, X, 24);
    const WHY_HYPER = `Die Kurve fällt und kommt der Achse immer näher, ohne sie zu erreichen: Das Produkt x · y ist überall ${K}.`;
    const others = level === 1
      ? ((kk: number, dd: number) => [
        { pts: polyline((x) => kk * x, 0, 6, 1), why: "Eine steigende Gerade durch den Ursprung: Zum Doppelten gehört das Doppelte. Das ist proportional, nicht antiproportional." },
        { pts: polyline((x) => (x * x) / dd, 0, 12), why: "Die Kurve steigt: Wenn x größer wird, wird y auch größer. Bei antiproportionalen Zuordnungen wird y kleiner." },
      ])(pick(rng, [0.5, 0.75, 1, 1.5, 2]), pick(rng, [12, 14, 16]))
      : ((h: number) => shuffle(rng, [
        { pts: polyline((x) => h - x, 0, h, 1), why: "Der Graph ist eine fallende Gerade, die die x-Achse erreicht: y wird 0. Bei antiproportionalen Zuordnungen wird y nie 0." },
        { pts: polyline((x) => h - (x * x) / h, 0, h, 20), why: "Der Graph fällt, erreicht aber die x-Achse: y wird 0. Bei antiproportionalen Zuordnungen wird y nie 0." },
        { pts: polyline((x) => 11 - 2 * Math.sqrt(x * 3), 0, 10, 30).filter((pt) => pt[1] >= 0), why: "Der Graph fällt und erreicht die x-Achse: y wird 0. Bei antiproportionalen Zuordnungen wird y nie 0." },
      ]).slice(0, 2))(pick(rng, [10, 10, 11, 12]));
    const curves = [{ pts: hyper, why: WHY_HYPER }, ...others];
    const order = shuffle(rng, [0, 1, 2]);
    const lines = order.map((ci, i) => ({ points: curves[ci].pts, label: LETTERS[i] }));
    const names = ["Graph A", "Graph B", "Graph C"];
    return {
      // drei Graphen in drei Linienarten (Rückmeldung 27.10.: „Man kann nicht erkennen, was welcher ist“) – Schlüssel wie vorher
      intro: [keyLike(coord({ xMax: X, yMax: Y, xLabel: "x", yLabel: "y", xLabelEvery: 2, yLabelEvery: 2 }, { lines: lines.map((l, i) => ({ ...l, ...LINE_STYLES[i] })) }), coord({ xMax: X, yMax: Y, xLabel: "x", yLabel: "y", xLabelEvery: 2, yLabelEvery: 2 }, { lines }))],
      steps: [step("Welcher Graph gehört zu einer antiproportionalen Zuordnung?", [fixedChoiceM(names, order.indexOf(0), names.flatMap((_, i) => order[i] === 0 ? [] : [om(
        i, level === 1 ? "Prüfe bei diesem Graphen: Wird y kleiner, wenn x größer wird – zum Doppelten die Hälfte?" : "Prüfe bei diesem Graphen: Fällt er, ohne die x-Achse je zu erreichen? Wäre x · y überall gleich?",
        curves[order[i]].why, curves[order[i]].why, i + 1,
        { tag: "Kein Hyperbel-Graph", rule: "Der Graph einer antiproportionalen Zuordnung fällt, wird immer flacher und erreicht die Achsen nie.", next: "Vergleiche zwei Gitterpunkte: Ist x · y bei beiden gleich?" },
      )]))], level === 1 ? "Nimm einen Punkt und verdopple seinen x-Wert. Halbiert sich dann der y-Wert?" : "Prüfe an zwei Gitterpunkten, ob x · y gleich ist. Trifft ein Graph die Achse, kann er nicht antiproportional sein.", `Graph ${LETTERS[order.indexOf(0)]} ist eine Hyperbel: x · y ist überall ${K}.` + (level === 2 ? " Die anderen fallenden Graphen treffen die x-Achse – dort wäre x · y = 0." : ""), [
        W("Merkmale", "Der Graph einer antiproportionalen Zuordnung fällt, wird immer flacher und erreicht die Achsen nie (Hyperbel)."),
        ...order.map((ci, i) => W(names[i], curves[ci].why, ci === 0 ? "→ antiproportional" : "→ nicht antiproportional")),
      ])],
      context: `hyperbel L${level}`,
    };
  }
  const KS = [12, 16, 18, 20, 24, 30, 36, 40, 48, 60];
  const c = pick(rng, [
    { id: "zuflüsse", intro: "Ein Becken wird über gleiche Zuflüsse gefüllt.", head: ["Zuflüsse", "Zeit (h)"] as [string, string], K: pick(rng, KS), xs: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12], xStep: 1, xMax: 13, connect: false, xLabel: "Zuflüsse", yLabel: "Zeit in h", why: "Es gibt nur ganze Zuflüsse – die Punkte dürfen nicht verbunden werden." },
    { id: "personen", intro: "Die Kosten für ein Geschenk werden gerecht geteilt.", head: ["Personen", "Betrag (€)"] as [string, string], K: pick(rng, KS), xs: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12], xStep: 1, xMax: 13, connect: false, xLabel: "Personen", yLabel: "Betrag in €", why: "Es gibt keine halben Personen – nicht verbinden." },
    { id: "fahrt", intro: "Für eine feste Strecke gilt: Je schneller, desto kürzer die Fahrzeit.", head: ["Tempo (km/h)", "Zeit (h)"] as [string, string], K: pick(rng, [60, 90, 120, 150, 180, 240, 360]), xs: [10, 15, 20, 30, 40, 45, 60, 90], xStep: 5, xMax: 95, xEvery: 10, connect: true, xLabel: "Tempo in km/h", yLabel: "Zeit in h", why: "Auch Zwischenwerte wie 50 km/h sind möglich – die Punkte dürfen verbunden werden, mit einer gekrümmten Linie." },
    { id: "radtour", intro: "Für eine Radtour gilt: Je höher das Durchschnittstempo, desto kürzer die Fahrzeit.", head: ["Tempo (km/h)", "Zeit (h)"] as [string, string], K: pick(rng, [60, 120, 180]), xs: [10, 12, 15, 18, 20, 24, 30], xStep: 1, xMax: 31, xEvery: 5, connect: true, xLabel: "Tempo in km/h", yLabel: "Zeit in h", why: "Auch Zwischenwerte wie 17 km/h sind möglich – die Punkte dürfen verbunden werden, mit einer gekrümmten Linie." },
    { id: "rechteck", intro: "Rechtecke mit gleichem Flächeninhalt:", head: ["Länge (cm)", "Breite (cm)"] as [string, string], K: pick(rng, KS), xs: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12], xStep: 1, xMax: 13, connect: true, xLabel: "Länge in cm", yLabel: "Breite in cm", why: "Die Länge kann jeden Wert annehmen, z. B. 2,5 cm – verbinden ist sinnvoll, und zwar mit einer gekrümmten Linie, nicht mit geraden Strecken." },
    { id: "kuchen", intro: "Ein Blech Kuchen wird gerecht in Stücke geteilt.", head: ["Personen", "Stücke pro Person"] as [string, string], K: pick(rng, [12, 16, 18, 20, 24, 30, 36]), xs: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12], xStep: 1, xMax: 13, connect: false, xLabel: "Personen", yLabel: "Stücke pro Person", why: "Es gibt keine halben Personen – nicht verbinden." },
    { id: "kraniche", intro: "Für eine Girlande falten Kinder gemeinsam Papierkraniche; alle falten gleich viele.", head: ["Kinder", "Kraniche pro Kind"] as [string, string], K: pick(rng, [12, 16, 18, 20, 24, 30, 36, 40]), xs: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12], xStep: 1, xMax: 13, connect: false, xLabel: "Kinder", yLabel: "Kraniche pro Kind", why: "Es gibt keine halben Kinder – nicht verbinden." },
  ]);
  const K = c.K;
  const all = c.xs.filter((x) => isInt(K / x) && K / x <= (c.id === "gläser" ? 8 : 18));
  const xs = sortedSample(rng, all, Math.min(all.length, randInt(rng, 3, 5)));
  if (xs.length < 3 || all.length < 5) return antiGraph(level, rng);
  const ys = xs.map((x) => K / x);
  const yStep = c.id === "fahrt" || c.id === "radtour" ? 1 : Math.max(...ys) > 12 && ys.every((y) => y % 2 === 0) ? 2 : 1;
  const yMax = Math.ceil((Math.max(...ys) + 1) / (5 * yStep)) * 5 * yStep;
  const intro = c.id === "personen" ? `${c.intro} Das Geschenk kostet ${K} €.` : c.id === "rechteck" ? `${c.intro} ${K} cm².` : c.id === "fahrt" || c.id === "radtour" ? `${c.intro} Die Strecke ist ${K} km lang.` : c.id === "kuchen" ? `${c.intro} Das Blech hat ${K} Stücke.` : c.id === "kraniche" ? `${c.intro} Es sollen ${K} Kraniche entstehen.` : c.intro;
  const axEff: Axes = { xMax: c.xMax, xStep: c.xStep, yMax: Math.ceil(yMax / yStep) * yStep, yStep, xLabel: c.xLabel, yLabel: c.yLabel, yLabelEvery: yStep * 2, ...("xEvery" in c ? { xLabelEvery: c.xEvery } : {}) };
  if (c.id === "fahrt" && xs.every((x) => x % 10 === 0)) { axEff.xStep = 10; axEff.xMax = 90; axEff.xLabelEvery = undefined; }
  return {
    intro: [text(intro), hTableRows(c.head[0], xs.map((x) => [f(x)]), [{ head: c.head[1], cells: ys.map((y) => [f(y)]) }, { head: "Punkt", cells: xs.map((_, i) => [LETTERS[i]]) }])],
    steps: [
      step("Trage die Punkte ein.", [coord(axEff, { place: xs.map((x, i) => ({ gap: "gridpoint" as const, label: LETTERS[i], answer: [x, K / x] as Pt, mistakes: gpMistakes(x, K / x, axEff) })) })], `Achte auf die Achsen: Ein Kästchen nach oben bedeutet ${yStep}${c.xStep > 1 ? `, eines nach rechts ${c.xStep}` : ""}.`, xs.map((x, i) => `${LETTERS[i]}(${f(x)} | ${f(K / x)})`).join(", "), [
        W("Achsen lesen", `Auf der Hochachse ist ein Kästchen ${yStep} groß${c.xStep > 1 ? `, auf der Rechtsachse ${c.xStep}` : ""}.`),
        ...xs.map((x, i) => W(`Punkt ${LETTERS[i]}`, `Rechtswert ${f(x)}, Hochwert ${f(K / x)} (aus der Tabelle).`, `${LETTERS[i]}(${f(x)} | ${f(K / x)})`)),
      ]),
      step("Dürfen die Punkte verbunden werden?", [fixedChoiceM(["Ja, verbinden.", "Nein, nicht verbinden."], c.connect ? 0 : 1, [om(
        c.connect ? 1 : 0, "Stell dir einen Wert genau zwischen zwei Punkten vor: Gibt es ihn in Wirklichkeit?",
        c.why, c.why, 1,
        { tag: c.connect ? "Zwischenwerte übersehen" : "Zwischenwerte angenommen", rule: "Punkte darf man verbinden, wenn es dazwischen sinnvolle Werte gibt.", next: "Frage dich, was genau zwischen zwei Punkten in Wirklichkeit gelten würde." },
      )])], "Gibt es sinnvolle Zwischenwerte auf der Rechtsachse?", c.why, [
        W("Zwischenwerte prüfen", "Man stellt sich einen Wert genau zwischen zwei Punkten vor und fragt, ob es ihn in Wirklichkeit gibt."),
        W("Urteil", c.why),
      ]),
    ],
    context: "hyperbel punkte: " + c.id,
  };
}

// ===========================================================================
// Export
// ===========================================================================

export const f7ZuordnungenBlocks: BlockDef[] = [
  block("zuord-groessen-benennen", groessenBenennen),
  block("zuord-wertepaare-ablesen", wertepaareAblesen),
  block("zuord-tabelle-vorschrift", tabelleVorschrift),
  block("zuord-darstellung-wechseln", darstellungWechseln),
  block("zuord-doppelskala", doppelskala),
  block("zuord-rueckwaerts", rueckwaerts),
  block("zuord-darstellung-fehler", darstellungFehler),
  block("prop-tabelle-vervielfachen", tabelleVervielfachen),
  block("prop-quotient-pruefen", quotientPruefen),
  block("prop-faktor-bestimmen", faktorBestimmen),
  block("prop-situation-beurteilen", situationBeurteilen),
  block("dreisatz-direkt-schema", direktSchema),
  block("dreisatz-direkt-berechnen", direktBerechnen),
  block("dreisatz-hilfswert", hilfswert),
  block("dreisatz-preisvergleich", preisvergleich),
  block("dreisatz-anwendbar-pruefen", anwendbarPruefen),
  block("dreisatz-doppelt", doppelt),
  block("dreisatz-punkt-gerade", punktGerade),
  block("antiprop-tabelle-ergaenzen", antiTabelle),
  block("antiprop-produkt-pruefen", produktPruefen),
  block("antiprop-vorschrift", antiVorschrift),
  block("antiprop-situation", antiSituation),
  block("antiprop-gesamtgroesse", gesamtgroesse),
  block("dreisatz-anti-schema", antiSchema),
  block("dreisatz-anti-berechnen", antiBerechnen),
  block("dreisatz-anti-zweischritt", antiZweischritt),
  block("dreisatz-art-waehlen", artWaehlen),
  block("dreisatz-anti-fehler", antiFehler),
  block("tabkalk-adresse", tabkalkAdresse),
  block("tabkalk-formel-auswerten", tabkalkAuswerten),
  block("tabkalk-formel-aufstellen", tabkalkAufstellen),
  block("graph-werte-ablesen", werteAblesen),
  block("graph-punkte-eintragen", punkteEintragen),
  block("graph-verlauf-beschreiben", verlaufBeschreiben),
  block("graph-verbinden-entscheiden", verbindenEntscheiden),
  block("graph-geschichte-zuordnen", geschichteZuordnen),
  block("graph-darstellung-pruefen", darstellungPruefen),
  block("graph-zwei-vergleichen", zweiVergleichen),
  block("prop-graph-erkennen", propGraphErkennen),
  block("prop-graph-zeichnen", propGraphZeichnen),
  block("antiprop-graph", antiGraph),
];
