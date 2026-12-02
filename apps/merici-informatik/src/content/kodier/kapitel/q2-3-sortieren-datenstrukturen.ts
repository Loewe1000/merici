/**
 * Q2, Kapitel 3 Sortieren und Datenstrukturen (Unterkapitel q2-3-1 Reihungen, q2-3-2 Suchen, q2-3-3 Sortierverfahren,
 * q2-3-4 Stapel und Schlange, q2-3-5 Zeichenketten, q2-3-6 Effizienz). Sprache: Python, Listen als Reihungen.
 *
 * Je Unterkapitel 6 bis 7 Übungen: zuerst Erarbeitung (Info-Kasten, leichte Frage), dann geführt vor frei. Listen und
 * Folgen sind zufällig, jede Lösung kommt aus einer Simulation im Generator (der Test rechnet sie mit python3 nach).
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, Info, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_REIHUNG = "q2-3-1";
const ORT_SUCHE = "q2-3-2";
const ORT_SORT = "q2-3-3";
const ORT_STAPEL = "q2-3-4";
const ORT_ZEICHEN = "q2-3-5";
const ORT_AUFWAND = "q2-3-6";

// ---------------------------------------------------------------------------
// Hilfen

const bereich = (von: number, bis: number): number[] => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
/** `n` verschiedene Zahlen von `von` bis `bis` in zufälliger Reihenfolge */
const eindeutig = (z: Zufall, n: number, von = 1, bis = 40): number[] => z.auswahl(bereich(von, bis), n);
const aufsteigend = (l: readonly number[]): number[] => [...l].sort((a, b) => a - b);
const gleich = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);
const listeText = (l: readonly (string | number)[]): string => `[${l.join(", ")}]`;
const code = (text: string): Anzeige => ({ art: "code", sprache: "python", text });
const einzeiler = (text: string): Anzeige => ({ art: "code", sprache: "python", text, zeilennummern: false });
const wort = (text: string): Anzeige => ({ art: "text", text });

/** Liste als Tabelle: obere Zeile Index, untere Zeile Wert. `hervor`: Indizes, die hervorgehoben werden */
function listeTabelle(l: readonly (string | number)[], hervor?: readonly number[], name = "Wert"): Anzeige {
  return {
    art: "tabelle",
    kopf: ["Index", ...l.map((_, i) => String(i))],
    zeilen: [[name, ...l.map(String)]],
    ...(hervor ? { hervor: hervor.map((i) => [0, i + 1] as [number, number]) } : {}),
  };
}

const zelle = (wert: string | number, weitere: readonly string[] = []): KZelle => ({ erwartet: [String(wert), ...weitere] });
const jaNein = (ja: boolean): KZelle => (ja ? zelle("ja", ["j"]) : zelle("nein", ["n"]));

interface Falsch {
  text: string;
  hinweis: string;
  fehlercode: string;
}
type Optionen = Pick<AufgabeS, "optionen" | "richtig">;

/** Optionen aus richtigen Texten und falschen Kandidaten (verschiedene Texte); null, wenn es zu wenige falsche gibt */
function baueOptionen(z: Zufall, richtige: readonly string[], falsche: readonly Falsch[], anzahlFalsch: number, alsCode: boolean): { optionen: AufgabeS["optionen"]; richtige: string[] } | null {
  const gesehen = new Set(richtige);
  const frei: Falsch[] = [];
  for (const f of falsche) {
    if (gesehen.has(f.text)) continue;
    gesehen.add(f.text);
    frei.push(f);
  }
  if (frei.length < anzahlFalsch) return null;
  const alle = z.mischen<{ text: string; f?: Falsch }>([...richtige.map((text) => ({ text })), ...z.auswahl(frei, anzahlFalsch).map((f) => ({ text: f.text, f }))]);
  const optionen = alle.map((o, i) => ({
    id: `o${i}`,
    anzeige: alsCode ? einzeiler(o.text) : wort(o.text),
    text: o.text,
    ...(o.f ? { hinweis: o.f.hinweis, fehlercode: o.f.fehlercode } : {}),
  }));
  return { optionen, richtige: richtige.map((t) => optionen.find((o) => o.text === t)!.id) };
}

/** Auswahl mit einer richtigen Antwort und (anzahl - 1) falschen */
function waehle(z: Zufall, richtig: string, falsche: readonly Falsch[], anzahl = 4, alsCode = false): Optionen | null {
  const r = baueOptionen(z, [richtig], falsche, anzahl - 1, alsCode);
  return r ? { optionen: r.optionen, richtig: r.richtige[0] } : null;
}

// ---------------------------------------------------------------------------
// Simulationen

function tausche<T>(l: readonly T[], i: number, j: number): T[] {
  const k = [...l];
  [k[i], k[j]] = [k[j], k[i]];
  return k;
}

/** Ein Durchlauf von Bubblesort über die Plätze 0 bis `bis` */
function bubbleDurchlauf(a: readonly number[], bis = a.length - 1): { liste: number[]; tausche: number } {
  let l = [...a];
  let t = 0;
  for (let j = 0; j < bis; j++)
    if (l[j] > l[j + 1]) {
      l = tausche(l, j, j + 1);
      t++;
    }
  return { liste: l, tausche: t };
}
/** Liste nach `k` Durchläufen von Bubblesort (der Durchlauf p geht bis n - 1 - p) */
const bubbleNach = (a: readonly number[], k: number): number[] => {
  let l = [...a];
  for (let p = 0; p < k; p++) l = bubbleDurchlauf(l, a.length - 1 - p).liste;
  return l;
};
function selectionSchritt(a: readonly number[], i: number): number[] {
  let m = i;
  for (let j = i + 1; j < a.length; j++) if (a[j] < a[m]) m = j;
  return tausche(a, i, m);
}
const selectionNach = (a: readonly number[], k: number): number[] => {
  let l = [...a];
  for (let i = 0; i < k; i++) l = selectionSchritt(l, i);
  return l;
};
/** Der Wert an Index i wird in die sortierten Plätze 0 bis i - 1 eingefügt */
function insertionSchritt(a: readonly number[], i: number): number[] {
  const l = [...a];
  const x = l[i];
  let j = i - 1;
  while (j >= 0 && l[j] > x) {
    l[j + 1] = l[j];
    j--;
  }
  l[j + 1] = x;
  return l;
}

// ===========================================================================
// q2-3-1 Reihungen

const LISTENNAMEN = ["zahlen", "werte", "punkte", "noten", "preise", "alter"] as const;

// ---------------------------------------------------------------------------
// S: Welcher Wert steht an Index k? (Erarbeitung)

export const Q2_REIHUNG_INDEX_ID = "q2-reihung-index";

export function q2ReihungIndex(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 7);
    const l = eindeutig(z, n, 1, 40);
    const name = z.pick(LISTENNAMEN);
    const k = z.int(1, n - 2);
    const o = waehle(z, String(l[k]), [
      { text: String(l[k - 1]), hinweis: `Der erste Platz hat den Index 0, nicht 1. Zähle noch einmal ab 0, bis du beim Index ${k} bist.`, fehlercode: "reihung-ab-eins" },
      { text: String(l[k + 1]), hinweis: `Du bist einen Platz zu weit gegangen. Zähle ab 0 und höre beim Index ${k} auf.`, fehlercode: "reihung-daneben" },
      { text: String(k), hinweis: "Der Index ist die Nummer des Platzes, nicht der Wert. Lies den Wert ab, der unter dem Index steht.", fehlercode: "reihung-index-als-wert" },
      { text: String(l[n - 1]), hinweis: `Das ist der Wert ganz rechts. Gefragt ist der Wert am Index ${k}.`, fehlercode: "reihung-daneben" },
    ]);
    if (!o) continue;
    const info: Info = {
      titel: "Index und Wert",
      absaetze: [
        "Eine Liste speichert viele Werte unter einem Namen. Jeder Platz der Liste hat einen Index, das ist seine Nummer. Der erste Platz hat den Index 0, nicht 1.",
        "Mit zahlen[2] liest du den Wert am Index 2. Das ist der dritte Wert der Liste. Die Länge der Liste gibt len(zahlen) an. Der letzte Index ist immer um eins kleiner als die Länge.",
      ],
      anzeige: listeTabelle([7, 3, 9, 4], undefined, "zahlen"),
    };
    return {
      id: Q2_REIHUNG_INDEX_ID,
      seed,
      format: "S",
      ...kopf(ORT_REIHUNG),
      titel: "Welcher Wert steht am Index?",
      auftrag: `Die Liste heißt ${name}. Welchen Wert liefert ${name}[${k}]?`,
      info,
      tipps: [
        "Jeder Platz der Liste hat einen Index. Der Index steht in der oberen Zeile der Tabelle.",
        "Der erste Platz hat den Index 0, nicht 1. Zähle ab 0.",
        `Suche in der oberen Zeile die Zahl ${k} und lies darunter den Wert ab.`,
      ],
      erklaerung: `Die Zählung beginnt bei 0. Deshalb ist der Index ${k} der ${k + 1}. Platz der Liste. Dort steht ${l[k]}.`,
      reiz: listeTabelle(l, undefined, name),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// T: negativer Index

export const Q2_REIHUNG_NEGATIV_ID = "q2-reihung-negativ";

export function q2ReihungNegativ(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(5, 8);
  const l = eindeutig(z, n, 1, 60);
  const name = z.pick(LISTENNAMEN);
  const j = z.int(1, 4);
  const mitLen = z.next() < 0.4;
  const ausdruck = mitLen ? `${name}[len(${name}) - ${j}]` : `${name}[-${j}]`;
  const erg = l[n - j];
  return {
    id: Q2_REIHUNG_NEGATIV_ID,
    seed,
    format: "T",
    ...kopf(ORT_REIHUNG),
    titel: "Von hinten zählen",
    auftrag: "Was gibt das Programm aus?",
    info: {
      titel: "Negative Indizes",
      absaetze: [
        "Ein negativer Index zählt von hinten. Der Index -1 ist der letzte Platz der Liste, -2 der vorletzte, und so weiter.",
        "Dasselbe erreichst du mit len: len(zahlen) - 1 ist der Index des letzten Platzes.",
      ],
      anzeige: code("zahlen = [7, 3, 9, 4]\nprint(zahlen[-1])\nprint(zahlen[-2])"),
    },
    tipps: [
      "Lies den Index in den eckigen Klammern. Ist er negativ, zählst du von hinten.",
      "Der Index -1 gehört zum letzten Platz, der Index -2 zum vorletzten. Bei len(liste) - 2 kommt dasselbe heraus.",
      mitLen ? `Der Index von hinten ergibt sich aus der Länge minus ${j}. Rechne ihn aus, bevor du in der Tabelle liest.` : `Zähle in der Tabelle von rechts: Der letzte Wert ist -1. Gehe bis zum Index -${j}.`,
    ],
    erklaerung: mitLen ? `Die Liste hat ${n} Werte, also ist len(${name}) gleich ${n}. Der Index ${n - j} gehört zum Wert ${erg}.` : `Von hinten gezählt ist -${j} der ${j}. Platz von rechts. Dort steht ${erg}.`,
    reiz: [code(`${name} = ${listeText(l)}\nprint(${ausdruck})`), listeTabelle(l, undefined, name)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(erg)],
    hinweis: "Der Index -1 ist der letzte Platz. Zähle von hinten und beginne bei -1.",
  };
}

// ---------------------------------------------------------------------------
// S: Welchen Index hat der Wert?

export const Q2_REIHUNG_INDEX_VON_ID = "q2-reihung-index-von";

export function q2ReihungIndexVon(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 8);
    const l = eindeutig(z, n, 1, 50);
    const name = z.pick(LISTENNAMEN);
    const i = z.int(1, n - 2);
    const w = l[i];
    const o = waehle(z, String(i), [
      { text: String(i + 1), hinweis: "Das ist die Platznummer ab 1. Der Index fängt bei 0 an, der erste Platz hat den Index 0.", fehlercode: "reihung-position-statt-index" },
      { text: String(i - 1), hinweis: "Du bist einen Platz zu früh. Lies den Index über dem Wert in der oberen Zeile ab.", fehlercode: "reihung-daneben" },
      { text: String(n - 1 - i), hinweis: "Du hast von rechts gezählt. Der Index zählt von links, mit 0 beim ersten Wert.", fehlercode: "reihung-von-hinten" },
      { text: String(w), hinweis: "Das ist der Wert selbst. Gefragt ist die Nummer seines Platzes, also der Index.", fehlercode: "reihung-index-als-wert" },
    ]);
    if (!o) continue;
    return {
      id: Q2_REIHUNG_INDEX_VON_ID,
      seed,
      format: "S",
      ...kopf(ORT_REIHUNG),
      titel: "Welchen Index hat der Wert?",
      auftrag: `Welchen Index hat der Wert ${w} in der Liste ${name}?`,
      tipps: [
        "Suche den Wert in der unteren Zeile der Tabelle.",
        "Der Index steht direkt über dem Wert in der oberen Zeile.",
        "Die Zählung beginnt bei 0: Der erste Wert hat den Index 0, nicht 1.",
      ],
      erklaerung: `Der Wert ${w} steht an Index ${i}. Mit ${name}.index(${w}) liefert Python dieselbe Zahl.`,
      reiz: listeTabelle(l, undefined, name),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// S: Liste nach Listenoperationen

export const Q2_REIHUNG_OPERATIONEN_ID = "q2-reihung-operationen";

type Op = { art: "append"; x: number } | { art: "insert"; i: number; x: number } | { art: "pop" } | { art: "pop0" };
interface Abweichung {
  insertErsetzt?: boolean;
  popVorn?: boolean;
  appendVorn?: boolean;
  pop0Hinten?: boolean;
}
const opCode = (name: string, o: Op): string =>
  o.art === "append" ? `${name}.append(${o.x})` : o.art === "insert" ? `${name}.insert(${o.i}, ${o.x})` : o.art === "pop" ? `${name}.pop()` : `${name}.pop(0)`;

function wendeAn(start: readonly number[], ops: readonly Op[], r: Abweichung = {}): number[] | null {
  const l = [...start];
  for (const o of ops) {
    if (o.art === "append") {
      if (r.appendVorn) l.unshift(o.x);
      else l.push(o.x);
    } else if (o.art === "insert") {
      if (r.insertErsetzt) {
        if (o.i >= l.length) return null;
        l[o.i] = o.x;
      } else l.splice(o.i, 0, o.x);
    } else {
      if (l.length === 0) return null;
      if (o.art === "pop") {
        if (r.popVorn) l.shift();
        else l.pop();
      } else if (r.pop0Hinten) l.pop();
      else l.shift();
    }
  }
  return l;
}

export function q2ReihungOperationen(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const name = z.pick(LISTENNAMEN);
    const start = eindeutig(z, z.int(3, 4), 1, 30);
    const neu = eindeutig(z, 3, 31, 60);
    const ops: Op[] = neu.map((x): Op => {
      const art = z.pick(["append", "insert", "pop", "pop0"] as const);
      return art === "append" ? { art, x } : art === "insert" ? { art, i: z.int(0, 2), x } : { art };
    });
    if (!ops.some((o) => o.art === "pop" || o.art === "pop0") || !ops.some((o) => o.art === "append" || o.art === "insert")) continue;
    const soll = wendeAn(start, ops);
    if (!soll || soll.length < 2) continue;
    const alsText = (r: Abweichung, anzahl = ops.length) => {
      const l = wendeAn(start, ops.slice(0, anzahl), r);
      return l ? listeText(l) : "";
    };
    const kandidaten: Falsch[] = [
      { text: alsText({ insertErsetzt: true }), hinweis: "insert ersetzt keinen Wert. Es fügt den neuen Wert an dem Index ein und schiebt die Werte dahinter nach rechts.", fehlercode: "reihung-insert-ersetzt" },
      { text: alsText({ popVorn: true }), hinweis: "pop() ohne Zahl nimmt den letzten Wert der Liste weg, nicht den ersten.", fehlercode: "reihung-pop-vorn" },
      { text: alsText({ appendVorn: true }), hinweis: "append hängt den Wert hinten an die Liste an, nicht vorn.", fehlercode: "reihung-append-vorn" },
      { text: alsText({ pop0Hinten: true }), hinweis: "Bei pop(0) hast du den letzten Wert entfernt. pop(0) nimmt den Wert am Index 0 weg, also den ersten Wert der Liste.", fehlercode: "reihung-pop-null-hinten" },
      { text: alsText({}, ops.length - 1), hinweis: "Es fehlt noch die letzte Operation. Führe alle drei Zeilen nacheinander aus.", fehlercode: "reihung-operation-vergessen" },
    ].filter((f) => f.text !== "");
    const o = waehle(z, listeText(soll), kandidaten, 4, true);
    if (!o) continue;
    return {
      id: Q2_REIHUNG_OPERATIONEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_REIHUNG),
      titel: "Was gibt print aus?",
      auftrag: "Was gibt das Programm am Ende aus?",
      tipps: [
        "Führe die Operationen der Reihe nach aus. Schreibe dir die Liste nach jeder Operation auf.",
        "append hängt hinten an. insert(i, x) fügt x am Index i ein und schiebt den Rest nach rechts. pop() entfernt den letzten Wert, pop(0) den ersten.",
        "Arbeite immer mit der Liste, die nach der vorigen Operation entstanden ist, nicht mit der Startliste.",
      ],
      erklaerung: `Schritt für Schritt entsteht:\n${[start, ...ops.map((_, k) => wendeAn(start, ops.slice(0, k + 1))!)].map(listeText).join("\n")}`,
      reiz: code([`${name} = ${listeText(start)}`, ...ops.map((o2) => opCode(name, o2)), `print(${name})`].join("\n")),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// T: zweidimensionale Liste (Zeile, Spalte)

export const Q2_REIHUNG_ZWEID_ID = "q2-reihung-zweid";

function matrixCode(m: readonly (readonly number[])[]): string {
  return `m = [\n${m.map((r) => `    ${listeText(r)},`).join("\n")}\n]`;
}
function matrixTabelle(m: readonly (readonly number[])[]): Anzeige {
  return { art: "tabelle", kopf: ["", ...m[0].map((_, s) => `Spalte ${s}`)], zeilen: m.map((r, i) => [`Zeile ${i}`, ...r.map(String)]) };
}

export function q2ReihungZweid(seed: number): AufgabeT {
  const z = zufall(seed);
  const zeilen = z.int(3, 4);
  const spalten = z.int(3, 4);
  const m = Array.from({ length: zeilen }, () => Array.from({ length: spalten }, () => z.int(1, 9)));
  const r = z.int(0, zeilen - 1);
  const s = z.int(0, spalten - 1);
  return {
    id: Q2_REIHUNG_ZWEID_ID,
    seed,
    format: "T",
    ...kopf(ORT_REIHUNG),
    titel: "Zeile und Spalte",
    auftrag: "Was gibt das Programm aus?",
    info: {
      titel: "Listen in Listen",
      absaetze: [
        "Eine Liste kann selbst Listen enthalten. So entsteht eine Tabelle mit Zeilen und Spalten, eine zweidimensionale Reihung.",
        "Mit m[1][2] wählst du zuerst die Zeile 1 und dann darin die Spalte 2. Der erste Index ist die Zeile, der zweite die Spalte. Beide fangen bei 0 an.",
      ],
      anzeige: matrixTabelle([
        [5, 8, 2],
        [4, 1, 6],
      ]),
    },
    tipps: [
      "Die Liste m enthält Listen. Jede Liste in m ist eine Zeile der Tabelle.",
      "Der erste Index in den Klammern wählt die Zeile, der zweite die Spalte. Beide beginnen bei 0.",
      "Gehe in der Tabelle zur Zeile des ersten Index und dann nach rechts zur Spalte des zweiten Index.",
    ],
    erklaerung: `m[${r}] ist die Zeile ${r} der Tabelle. Darin ist [${s}] der Wert in der Spalte ${s}. Das ist ${m[r][s]}.`,
    reiz: [code(`${matrixCode(m)}\nprint(m[${r}][${s}])`), matrixTabelle(m)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(m[r][s])],
    hinweis: "Der erste Index ist die Zeile, der zweite die Spalte. Beide zählen ab 0.",
  };
}

// ---------------------------------------------------------------------------
// K: Schleife über eine Liste verfolgen

export const Q2_REIHUNG_SCHLEIFE_ID = "q2-reihung-schleife";

const BEDINGUNGEN: readonly { text: (g: number) => string; gilt: (x: number, g: number) => boolean }[] = [
  { text: (g) => `zahlen[i] > ${g}`, gilt: (x, g) => x > g },
  { text: (g) => `zahlen[i] < ${g}`, gilt: (x, g) => x < g },
  { text: () => "zahlen[i] % 2 == 0", gilt: (x) => x % 2 === 0 },
];

export function q2ReihungSchleife(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 6);
    const l = eindeutig(z, n, 1, 20);
    const g = z.int(6, 14);
    const b = z.pick(BEDINGUNGEN);
    const treffer = l.map((x) => b.gilt(x, g));
    const anzahl = treffer.filter(Boolean).length;
    if (anzahl < 2 || anzahl > n - 1) continue;
    let summe = 0;
    const zeilen: (readonly KZelle[])[] = [["Start", "-", "-", "0"]];
    l.forEach((x, i) => {
      if (treffer[i]) summe += x;
      zeilen.push([String(i), zelle(x), jaNein(treffer[i]), zelle(summe)]);
    });
    return {
      id: Q2_REIHUNG_SCHLEIFE_ID,
      seed,
      format: "K",
      ...kopf(ORT_REIHUNG),
      titel: "Eine Liste durchlaufen",
      auftrag: "Verfolge die Schleife. Trage für jeden Wert von i ein, was geschieht.",
      tipps: [
        "Die Zeile „Start“ zeigt die Werte vor der Schleife. Danach kommt für jeden Index eine Zeile.",
        "Lies zuerst zahlen[i] in der Liste ab. Prüfe dann die Bedingung hinter if mit diesem Wert.",
        "Nur wenn die Bedingung stimmt, kommt der Wert zu summe dazu. Rechne mit dem summe aus der Zeile darüber weiter.",
      ],
      erklaerung: `Am Ende gilt:\nsumme = ${summe}`,
      reiz: code(`zahlen = ${listeText(l)}\nsumme = 0\nfor i in range(len(zahlen)):\n    if ${b.text(g)}:\n        summe = summe + zahlen[i]\nprint(summe)`),
      kopf: ["i", "zahlen[i]", "Bedingung stimmt?", "summe"],
      zeilen,
      hinweis: "Rechne mit dem summe aus der Zeile darüber weiter. Bei „nein“ bleibt summe, wie es war.",
    };
  }
}

// ---------------------------------------------------------------------------
// T: Diagonale, Zeile oder Spalte einer Tabelle addieren

export const Q2_REIHUNG_SUMME_ID = "q2-reihung-summe";

const SUMMEN: readonly { ausdruck: string; wert: (m: number[][], i: number) => number }[] = [
  { ausdruck: "m[i][i]", wert: (m, i) => m[i][i] },
  { ausdruck: "m[i][2 - i]", wert: (m, i) => m[i][2 - i] },
  { ausdruck: "m[1][i]", wert: (m, i) => m[1][i] },
  { ausdruck: "m[i][0]", wert: (m, i) => m[i][0] },
  { ausdruck: "m[2][i]", wert: (m, i) => m[2][i] },
];

export function q2ReihungSumme(seed: number): AufgabeT {
  const z = zufall(seed);
  const m = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => z.int(1, 9)));
  const f = z.pick(SUMMEN);
  const werte = [0, 1, 2].map((i) => f.wert(m, i));
  const summe = werte.reduce((a, b) => a + b, 0);
  return {
    id: Q2_REIHUNG_SUMME_ID,
    seed,
    format: "T",
    ...kopf(ORT_REIHUNG),
    titel: "Schleife über eine Tabelle",
    auftrag: "Was gibt das Programm aus?",
    tipps: [
      "Schreibe für jeden Wert von i auf, welcher Platz von m gelesen wird: m[Zeile][Spalte].",
      "Setze für i nacheinander 0, 1 und 2 in den Ausdruck hinter s + ein. Der erste Index ist die Zeile, der zweite die Spalte.",
      "Lies die drei Werte in der Tabelle ab und addiere sie.",
    ],
    erklaerung: `Die Schleife liest nacheinander drei Werte von m und addiert sie:\n${werte.join(" + ")} = ${summe}`,
    reiz: [code(`${matrixCode(m)}\ns = 0\nfor i in range(3):\n    s = s + ${f.ausdruck}\nprint(s)`), matrixTabelle(m)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(summe)],
    hinweis: "Gehe die Schleife mit i = 0, 1, 2 durch und notiere jeden gelesenen Wert. Der erste Index ist die Zeile.",
  };
}

// ===========================================================================
// q2-3-2 Suchen

// ---------------------------------------------------------------------------
// T: Vergleiche der linearen Suche zählen (Erarbeitung)

export const Q2_SUCHE_LINEAR_SCHRITTE_ID = "q2-suche-linear-schritte";

export function q2SucheLinearSchritte(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(6, 9);
  const l = eindeutig(z, n, 1, 50);
  const j = z.int(1, n - 1);
  const x = l[j];
  return {
    id: Q2_SUCHE_LINEAR_SCHRITTE_ID,
    seed,
    format: "T",
    ...kopf(ORT_SUCHE),
    titel: "Vergleiche bei der linearen Suche",
    auftrag: `Du suchst ${x} mit der linearen Suche, von links nach rechts. Wie viele Werte vergleichst du, bis du ${x} gefunden hast?`,
    info: {
      titel: "Lineare Suche",
      absaetze: [
        "Bei der linearen Suche beginnst du ganz links und prüfst Platz für Platz, ob dort der gesuchte Wert steht. Jede Prüfung ist ein Vergleich.",
        "Du hörst auf, sobald du den Wert gefunden hast. Kommt er nicht vor, musst du alle Plätze prüfen. Die Liste muss dafür nicht sortiert sein.",
      ],
      anzeige: code("def suche(liste, x):\n    for i in range(len(liste)):\n        if liste[i] == x:\n            return i\n    return -1"),
    },
    tipps: [
      "Die lineare Suche beginnt links und prüft Platz für Platz.",
      "Jeder geprüfte Platz ist ein Vergleich. Der letzte Vergleich ist der Treffer.",
      "Zähle die Plätze von links bis zum gesuchten Wert, den Treffer mitgezählt. Der Index beginnt bei 0, die Zahl der Vergleiche beginnt bei 1.",
    ],
    erklaerung: `${x} steht an Index ${j}. Davor liegen ${j} andere Werte, dann kommt der Treffer. Das sind ${j + 1} Vergleiche.`,
    reiz: [listeTabelle(l)],
    eingabe: { label: "Vergleiche", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(j + 1)],
    hinweis: "Zähle auch den Vergleich mit, bei dem du den Wert findest. Der Index 0 ist der erste Vergleich.",
  };
}

// ---------------------------------------------------------------------------
// T: Was liefert die Suchfunktion?

export const Q2_SUCHE_LINEAR_CODE_ID = "q2-suche-linear-code";

export function q2SucheLinearCode(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(6, 8);
  const art = z.pick(["einmal", "doppelt", "doppelt", "fehlt"] as const);
  let l: number[];
  let x: number;
  let erg: number;
  if (art === "fehlt") {
    const alle = eindeutig(z, n + 1, 1, 30);
    l = alle.slice(0, n);
    x = alle[n];
    erg = -1;
  } else {
    const alle = eindeutig(z, n, 1, 30);
    x = alle[0];
    if (art === "einmal") l = z.mischen(alle);
    else {
      l = z.mischen(alle.slice(1, n));
      const i = z.int(0, n - 3);
      const j = z.int(i + 1, n - 1);
      l.splice(i, 0, x);
      l.splice(j, 0, x);
      l = l.slice(0, n);
    }
    erg = l.indexOf(x);
  }
  return {
    id: Q2_SUCHE_LINEAR_CODE_ID,
    seed,
    format: "T",
    ...kopf(ORT_SUCHE),
    titel: "Was liefert die Suche?",
    auftrag: "Was gibt das Programm aus?",
    tipps: [
      "Lies zuerst, was suche(liste, x) tut: Die Funktion geht die Liste durch und prüft jeden Eintrag.",
      "Bei einem Treffer beendet return die Funktion sofort und gibt den Index zurück. Es zählt der erste Treffer.",
      "Gehe die Liste von links durch und halte an dem ersten Wert, der gleich x ist. Gibt es keinen, kommt der letzte return nach der Schleife.",
    ],
    erklaerung:
      erg === -1
        ? `${x} kommt in der Liste nicht vor. Die Schleife geht alle Plätze durch, ohne return. Danach gibt die Funktion -1 zurück.`
        : `Der erste Wert, der gleich ${x} ist, steht an Index ${erg}. Dort endet die Funktion mit return${art === "doppelt" ? ", der spätere zweite Treffer wird nicht mehr erreicht" : ""}.`,
    reiz: [code(`def suche(liste, x):\n    for i in range(len(liste)):\n        if liste[i] == x:\n            return i\n    return -1\n\nzahlen = ${listeText(l)}\nprint(suche(zahlen, ${x}))`), listeTabelle(l, undefined, "zahlen")],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(erg)],
    hinweis: "Der erste Treffer zählt, danach endet die Funktion. Ohne Treffer gibt sie -1 zurück.",
  };
}

// ---------------------------------------------------------------------------
// S: Welcher Wert wird bei der binären Suche zuerst geprüft? (Erarbeitung)

export const Q2_SUCHE_BINAER_ERSTE_ID = "q2-suche-binaer-erste";

export function q2SucheBinaerErste(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(7, 12);
    const l = aufsteigend(eindeutig(z, n, 1, 80));
    const x = z.pick(l);
    const mitte = Math.floor((n - 1) / 2);
    const o = waehle(z, String(l[mitte]), [
      { text: String(l[0]), hinweis: "Das ist der Anfang der Liste. Die lineare Suche beginnt dort, die binäre Suche beginnt in der Mitte.", fehlercode: "suche-linear-statt-binaer" },
      { text: String(l[n - 1]), hinweis: "Das ist das Ende der Liste, nicht die Mitte. Die binäre Suche beginnt in der Mitte.", fehlercode: "suche-ende-statt-mitte" },
      { text: String(l[mitte + 1]), hinweis: "Die Mitte liegt einen Platz daneben. Der Index der Mitte ist (links + rechts) // 2, also abgerundet.", fehlercode: "suche-mitte-daneben" },
      { text: String(l[mitte - 1]), hinweis: "Die Mitte liegt einen Platz daneben. Der Index der Mitte ist (links + rechts) // 2.", fehlercode: "suche-mitte-daneben" },
    ]);
    if (!o) continue;
    return {
      id: Q2_SUCHE_BINAER_ERSTE_ID,
      seed,
      format: "S",
      ...kopf(ORT_SUCHE),
      titel: "Die Mitte prüfen",
      auftrag: `Die Liste ist sortiert. Du suchst ${x} mit der binären Suche. Welchen Wert prüfst du als Erstes?`,
      info: {
        titel: "Binäre Suche",
        absaetze: [
          "Die binäre Suche funktioniert nur in einer sortierten Liste. Du prüfst immer den Wert in der Mitte. Ist er der gesuchte, bist du fertig. Ist er zu klein, suchst du rechts davon weiter, ist er zu groß, links davon.",
          "So fällt in jedem Schritt die Hälfte der übrigen Werte weg. Die Mitte berechnest du mit mitte = (links + rechts) // 2. Das // rundet ab.",
        ],
        anzeige: listeTabelle([2, 5, 8, 11, 14, 17, 20], undefined, "liste"),
      },
      tipps: [
        "Die binäre Suche beginnt nicht am Rand, sondern in der Mitte der ganzen Liste.",
        "Am Anfang ist links gleich 0 und rechts gleich der letzte Index. Setze beide in (links + rechts) // 2 ein.",
        `Der letzte Index der Liste ist ${n - 1}. Lies in der Tabelle den Wert an dem berechneten Index ab.`,
      ],
      erklaerung: `Am Anfang ist links = 0 und rechts = ${n - 1}. Die Mitte ist:\n(0 + ${n - 1}) // 2 = ${mitte}\nAn Index ${mitte} steht ${l[mitte]}. Dieser erste Schritt hängt nicht davon ab, welchen Wert du suchst.`,
      reiz: listeTabelle(l, undefined, "liste"),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// S (mehrere): Bei welchen Listen geht die binäre Suche?

export const Q2_SUCHE_BINAER_GEORDNET_ID = "q2-suche-binaer-geordnet";

export function q2SucheBinaerGeordnet(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const richtigAnzahl = z.int(2, 3);
    const alle: { werte: number[]; sortiert: boolean }[] = [];
    for (let k = 0; k < 5; k++) {
      const sortiert = aufsteigend(eindeutig(z, 6, 1, 60));
      if (k < richtigAnzahl) alle.push({ werte: sortiert, sortiert: true });
      else {
        let i = z.int(0, 4);
        let j = z.int(0, 5);
        if (i === j) j = (i + 1) % 6;
        if (z.next() < 0.5) {
          // zwei Nachbarn vertauscht: sieht fast sortiert aus
          i = z.int(0, 4);
          j = i + 1;
        }
        alle.push({ werte: tausche(sortiert, i, j), sortiert: false });
      }
    }
    const texte = alle.map((a) => listeText(a.werte));
    if (new Set(texte).size < 5) continue;
    const hinweisFuer = (w: readonly number[]): string => {
      const p = w.findIndex((x, i) => i > 0 && w[i - 1] > x);
      return `Die Liste ist nicht aufsteigend sortiert: Auf ${w[p - 1]} folgt ${w[p]}. Die binäre Suche darf hier keine Hälfte verwerfen.`;
    };
    const o = baueOptionen(
      z,
      alle.filter((a) => a.sortiert).map((a) => listeText(a.werte)),
      alle.filter((a) => !a.sortiert).map((a) => ({ text: listeText(a.werte), hinweis: hinweisFuer(a.werte), fehlercode: "suche-unsortiert" })),
      5 - richtigAnzahl,
      true,
    );
    if (!o) continue;
    return {
      id: Q2_SUCHE_BINAER_GEORDNET_ID,
      seed,
      format: "S",
      ...kopf(ORT_SUCHE),
      titel: "Wann geht die binäre Suche?",
      auftrag: "Bei welchen Listen kannst du die binäre Suche anwenden, ohne die Liste vorher zu verändern? Wähle alle.",
      tipps: [
        "Die binäre Suche halbiert die Liste. Sie darf eine Hälfte nur verwerfen, wenn die Werte geordnet sind.",
        "Prüfe jede Liste von links nach rechts: Wird jeder Wert größer als der Wert davor?",
        "Ein einziges Paar, bei dem ein größerer Wert vor einem kleineren steht, genügt. Dann ist die Liste nicht sortiert.",
      ],
      erklaerung: "Die binäre Suche braucht eine aufsteigend sortierte Liste. Nur dann sagt der Vergleich mit der Mitte, in welcher Hälfte der gesuchte Wert liegen muss. Bei den anderen Listen steht irgendwo ein größerer Wert vor einem kleineren.",
      reiz: wort("Sortiert und aufsteigend?"),
      ohneBuehne: true,
      optionen: o.optionen,
      richtig: o.richtige[0],
      richtigMehrere: o.richtige,
      hinweis: "Wähle nur Listen, in denen jeder Wert größer ist als der Wert davor.",
    };
  }
}

// ---------------------------------------------------------------------------
// T: Wie viele Werte prüft die binäre Suche?

export const Q2_SUCHE_BINAER_SCHRITTE_ID = "q2-suche-binaer-schritte";

const BINAER_CODE = "def binaer(liste, x):\n    links = 0\n    rechts = len(liste) - 1\n    while links <= rechts:\n        mitte = (links + rechts) // 2\n        if liste[mitte] == x:\n            return mitte\n        elif liste[mitte] < x:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\n    return -1";

/** Geprüfte Mitten der binären Suche (letzte Mitte = Treffer) mit links und rechts vor jedem Schritt */
function binaerLauf(l: readonly number[], x: number): { links: number; rechts: number; mitte: number }[] {
  let links = 0;
  let rechts = l.length - 1;
  const lauf: { links: number; rechts: number; mitte: number }[] = [];
  while (links <= rechts) {
    const mitte = Math.floor((links + rechts) / 2);
    lauf.push({ links, rechts, mitte });
    if (l[mitte] === x) break;
    if (l[mitte] < x) links = mitte + 1;
    else rechts = mitte - 1;
  }
  return lauf;
}

export function q2SucheBinaerSchritte(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(8, 14);
    const l = aufsteigend(eindeutig(z, n, 1, 90));
    const x = z.pick(l);
    const lauf = binaerLauf(l, x);
    if (lauf.length < 2) continue;
    return {
      id: Q2_SUCHE_BINAER_SCHRITTE_ID,
      seed,
      format: "T",
      ...kopf(ORT_SUCHE),
      titel: "Schritte der binären Suche",
      auftrag: `Wie oft wird liste[mitte] geprüft, bis binaer(zahlen, ${x}) den Wert ${x} findet?`,
      tipps: [
        "Verfolge links, rechts und mitte Schritt für Schritt. In jedem Schleifendurchlauf wird genau ein Wert geprüft.",
        "Ist liste[mitte] zu klein, rückt links hinter die Mitte. Ist er zu groß, rückt rechts vor die Mitte.",
        "Der letzte Schleifendurchlauf ist der, in dem liste[mitte] gleich x ist. Zähle alle Durchläufe einschließlich dieses.",
      ],
      erklaerung: `Geprüft werden nacheinander die Mitten an den Indizes ${lauf.map((s) => s.mitte).join(", ")}. Beim Index ${lauf[lauf.length - 1].mitte} steht ${x}. Das sind ${lauf.length} Prüfungen.`,
      reiz: [code(`${BINAER_CODE}\n\nzahlen = ${listeText(l)}`), listeTabelle(l, undefined, "zahlen")],
      eingabe: { label: "Prüfungen", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(lauf.length)],
      hinweis: "Zähle auch die Prüfung, bei der du den Wert findest. Rechne links, rechts und mitte in jedem Durchlauf neu aus.",
    };
  }
}

// ---------------------------------------------------------------------------
// K: Folge der geprüften Mitten

export const Q2_SUCHE_BINAER_FOLGE_ID = "q2-suche-binaer-folge";

export function q2SucheBinaerFolge(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(9, 14);
    const l = aufsteigend(eindeutig(z, n, 1, 90));
    const x = z.pick(l);
    const lauf = binaerLauf(l, x);
    if (lauf.length < 3) continue;
    const zeilen: (readonly KZelle[])[] = lauf.map((s, k) => [String(k + 1), k === 0 ? String(s.links) : zelle(s.links), k === 0 ? String(s.rechts) : zelle(s.rechts), zelle(s.mitte), zelle(l[s.mitte])]);
    return {
      id: Q2_SUCHE_BINAER_FOLGE_ID,
      seed,
      format: "K",
      ...kopf(ORT_SUCHE),
      titel: "Die geprüften Mitten",
      auftrag: `Verfolge die binäre Suche nach ${x}. Trage links, rechts, mitte und den geprüften Wert ein.`,
      regel: {
        titel: "So läuft die binäre Suche",
        schritte: [
          "Am Anfang ist links = 0 und rechts = letzter Index.",
          "Berechne mitte = (links + rechts) // 2 und lies liste[mitte] ab.",
          "Ist der Wert gleich dem gesuchten, bist du fertig. Ist er kleiner, setze links = mitte + 1. Ist er größer, setze rechts = mitte - 1.",
        ],
      },
      tipps: [
        "Die erste Zeile ist vorgegeben: links ist 0 und rechts ist der letzte Index. Berechne daraus die Mitte.",
        "Vergleiche den Wert an der Mitte mit dem gesuchten Wert. Davon hängt ab, ob links oder rechts für die nächste Zeile neu gesetzt wird.",
        "In der nächsten Zeile bleibt eine Grenze wie in der Zeile darüber. Die andere wird mit der alten Mitte neu berechnet.",
      ],
      erklaerung: `Die Suche endet, wenn liste[mitte] gleich ${x} ist. Dort steht der Treffer: Index ${lauf[lauf.length - 1].mitte}. Es waren ${lauf.length} Schritte.`,
      reiz: listeTabelle(l, undefined, "liste"),
      kopf: ["Schritt", "links", "rechts", "mitte", "liste[mitte]"],
      zeilen,
      hinweis: "Hast du den Wert an der Mitte richtig gelesen? Danach entscheidet er, welche Grenze sich in der nächsten Zeile ändert: bei „zu klein“ links, bei „zu groß“ rechts.",
    };
  }
}

// ===========================================================================
// q2-3-3 Sortierverfahren

// ---------------------------------------------------------------------------
// S: Bubblesort, Liste nach dem ersten Durchlauf (Erarbeitung)

export const Q2_SORT_BUBBLE_DURCHLAUF_ID = "q2-sort-bubble-durchlauf";

export function q2SortBubbleDurchlauf(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 6);
    const start = eindeutig(z, n, 1, 9);
    const nach = bubbleDurchlauf(start);
    if (nach.tausche < 2 || gleich(nach.liste, aufsteigend(start))) continue;
    const ersteStelle = start.findIndex((x, j) => j + 1 < n && x > start[j + 1]);
    const ersterTausch = tausche(start, ersteStelle, ersteStelle + 1);
    let nurPaare = [...start];
    for (let j = 0; j + 1 < n; j += 2) if (nurPaare[j] > nurPaare[j + 1]) nurPaare = tausche(nurPaare, j, j + 1);
    const o = waehle(
      z,
      listeText(nach.liste),
      [
        { text: listeText(aufsteigend(start)), hinweis: "Nach einem einzigen Durchlauf ist die Liste meist noch nicht sortiert. Es steht nur der größte Wert an seinem Platz.", fehlercode: "sort-schon-fertig" },
        { text: listeText(ersterTausch), hinweis: "Du hast nur den ersten Tausch ausgeführt. Ein Durchlauf prüft alle Nachbarpaare von links bis zum Ende.", fehlercode: "sort-nur-ein-tausch" },
        { text: listeText(selectionSchritt(start, 0)), hinweis: "Den kleinsten Wert nach vorn zu tauschen ist Selectionsort. Bubblesort vergleicht Nachbarn und tauscht, wenn der linke größer ist.", fehlercode: "sort-selection-statt-bubble" },
        { text: listeText(nurPaare), hinweis: "Du hast nur jedes zweite Paar geprüft. Bubblesort vergleicht jedes Paar von Nachbarn, auch das Paar, das durch einen Tausch neu entsteht.", fehlercode: "sort-paare-ausgelassen" },
      ],
      4,
      true,
    );
    if (!o) continue;
    return {
      id: Q2_SORT_BUBBLE_DURCHLAUF_ID,
      seed,
      format: "S",
      ...kopf(ORT_SORT),
      titel: "Ein Durchlauf Bubblesort",
      auftrag: "Bubblesort startet mit dieser Liste. Wie sieht sie nach dem ersten Durchlauf aus?",
      info: {
        titel: "Bubblesort",
        absaetze: [
          "Bubblesort vergleicht immer zwei Nachbarn. Steht der linke Wert über dem rechten, tauschst du die beiden. Dann rückst du ein Paar nach rechts.",
          "Ein Durchlauf geht so einmal durch die ganze Liste. Dabei wandert der größte Wert ans rechte Ende, wie eine Blase nach oben.",
        ],
        anzeige: { art: "tabelle", kopf: ["", "0", "1", "2", "3"], zeilen: [["Start", "4", "2", "5", "1"], ["nach Durchlauf 1", "2", "4", "1", "5"]] },
      },
      tipps: [
        "Ein Durchlauf von Bubblesort beginnt ganz links und geht bis ans Ende der Liste.",
        "Vergleiche zwei Nachbarn. Steht links der größere Wert, tauschst du sie. Dann geht es ein Paar weiter nach rechts.",
        "Der Wert, der gerade getauscht wurde, wird gleich mit seinem nächsten Nachbarn verglichen. So kann ein großer Wert mehrere Plätze nach rechts wandern.",
      ],
      erklaerung: `Du vergleichst jedes Paar von Nachbarn von links nach rechts und tauschst, wenn der linke Wert größer ist. Nach dem Durchlauf sieht die Liste so aus:\n${listeText(nach.liste)}\nDer größte Wert, ${Math.max(...start)}, steht jetzt ganz rechts.`,
      reiz: listeTabelle(start, undefined, "Start"),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// S: Selectionsort, Liste nach Schritt k (Erarbeitung)

export const Q2_SORT_SELECTION_SCHRITT_ID = "q2-sort-selection-schritt";

export function q2SortSelectionSchritt(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 6);
    const k = z.int(1, 2);
    const start = eindeutig(z, n, 1, 9);
    const soll = selectionNach(start, k);
    if (gleich(soll, selectionNach(start, k - 1)) || gleich(soll, aufsteigend(start))) continue;
    // Kleinsten Wert herausnehmen und vorn einfügen (alle anderen rücken nach)
    let nachgerueckt = [...start];
    for (let i = 0; i < k; i++) {
      const rest = nachgerueckt.slice(i);
      const kleinster = Math.min(...rest);
      nachgerueckt = [...nachgerueckt.slice(0, i), kleinster, ...rest.filter((x) => x !== kleinster)];
    }
    const schrittWort = (m: number) => (m === 1 ? "1 Schritt" : `${m} Schritte`);
    const schrittDativ = (m: number) => (m === 1 ? "1 Schritt" : `${m} Schritten`);
    const o = waehle(
      z,
      listeText(soll),
      [
        { text: listeText(bubbleDurchlauf(start).liste), hinweis: "Das ist das Ergebnis eines Durchlaufs von Bubblesort. Selectionsort sucht den kleinsten Wert der Restliste und tauscht ihn nach vorn.", fehlercode: "sort-bubble-statt-selection" },
        { text: listeText(nachgerueckt), hinweis: "Selectionsort tauscht den kleinsten Wert mit dem Wert an seinem Zielplatz. Die anderen Werte rücken dabei nicht nach.", fehlercode: "sort-nachruecken" },
        { text: listeText(selectionNach(start, k - 1)), hinweis: `Das ist der Stand nach ${schrittDativ(k - 1)}. Verlangt ist der Stand nach ${schrittDativ(k)}.`, fehlercode: "sort-schritte-falsch" },
        { text: listeText(selectionNach(start, k + 1)), hinweis: `Das ist schon der Stand nach ${schrittDativ(k + 1)}. Verlangt ist der Stand nach ${schrittDativ(k)}.`, fehlercode: "sort-schritte-falsch" },
        { text: listeText(aufsteigend(start)), hinweis: `Nach ${schrittDativ(k)} ist die Liste noch nicht ganz sortiert. ${k === 1 ? "Es steht erst der erste Platz fest." : `Es stehen erst die ersten ${k} Plätze fest.`}`, fehlercode: "sort-schon-fertig" },
      ],
      4,
      true,
    );
    if (!o) continue;
    return {
      id: Q2_SORT_SELECTION_SCHRITT_ID,
      seed,
      format: "S",
      ...kopf(ORT_SORT),
      titel: "Selectionsort Schritt für Schritt",
      auftrag: `Selectionsort startet mit dieser Liste. Wie sieht sie nach ${schrittWort(k)} aus?`,
      info: {
        titel: "Selectionsort",
        absaetze: [
          "Selectionsort sucht in der Liste den kleinsten Wert und tauscht ihn mit dem Wert auf dem ersten Platz. Danach sucht er in der Restliste ab Platz 1 den kleinsten Wert und tauscht ihn auf Platz 1.",
          "Jeder Schritt macht einen weiteren Platz am linken Rand endgültig. Die übrigen Werte bleiben, wo sie sind, außer den zwei getauschten.",
        ],
        anzeige: { art: "tabelle", kopf: ["", "0", "1", "2", "3"], zeilen: [["Start", "4", "2", "5", "1"], ["nach Schritt 1", "1", "2", "5", "4"]] },
      },
      tipps: [
        "Selectionsort sucht in der noch unsortierten Restliste den kleinsten Wert.",
        "Der kleinste Wert wird mit dem Wert auf dem ersten freien Platz getauscht. Alle anderen Werte bleiben stehen.",
        k === 1 ? "Schritt 1 sucht in der ganzen Liste. Tausche den kleinsten Wert mit dem Wert auf Platz 0." : "Schritt 2 beginnt erst bei Platz 1, denn Platz 0 ist nach Schritt 1 fertig. Suche dort den kleinsten Wert der Restliste.",
      ],
      erklaerung: `Nach ${schrittDativ(k)} ${k === 1 ? "steht die kleinste Zahl" : "stehen die zwei kleinsten Zahlen"} am Anfang der Liste:\n${listeText(soll)}`,
      reiz: listeTabelle(start, undefined, "Start"),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// S: Insertionsort, einen Wert einfügen (Erarbeitung)

export const Q2_SORT_INSERTION_SCHRITT_ID = "q2-sort-insertion-schritt";

export function q2SortInsertionSchritt(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const j = z.int(2, 3);
    const n = z.int(5, 6);
    const werte = eindeutig(z, n, 1, 9);
    const start = [...aufsteigend(werte.slice(0, j)), ...werte.slice(j)];
    const x = start[j];
    const pos = start.slice(0, j).filter((y) => y < x).length;
    if (pos >= j) continue;
    const soll = insertionSchritt(start, j);
    const vorn = [x, ...start.slice(0, j), ...start.slice(j + 1)];
    const o = waehle(
      z,
      listeText(soll),
      [
        { text: listeText(tausche(start, j, pos)), hinweis: "Beim Einfügen wird nicht getauscht. Die größeren Werte der sortierten Teilliste rücken alle einen Platz nach rechts, dann kommt der Wert in die Lücke.", fehlercode: "sort-tausch-statt-einfuegen" },
        { text: listeText(start), hinweis: `Der Wert an Index ${j} wurde noch nicht eingefügt. Die Liste muss sich ändern, wenn er nicht schon an der richtigen Stelle steht.`, fehlercode: "sort-nicht-eingefuegt" },
        { text: listeText(vorn), hinweis: "Der Wert gehört nicht immer ganz nach vorn. Er kommt hinter alle kleineren Werte der sortierten Teilliste.", fehlercode: "sort-vorn-eingefuegt" },
        { text: listeText([...start.slice(0, pos + 1), x, ...start.slice(pos + 1, j), ...start.slice(j + 1)]), hinweis: pos === 0 ? `Die Einfügestelle liegt einen Platz zu weit rechts. Der Wert ${x} ist kleiner als alle Werte der Teilliste und kommt ganz nach vorn.` : "Die Einfügestelle liegt einen Platz zu weit rechts. Der Wert kommt direkt hinter den größten Wert, der kleiner ist.", fehlercode: "sort-einfuegen-daneben" },
        ...(pos >= 1 ? [{ text: listeText([...start.slice(0, pos - 1), x, ...start.slice(pos - 1, j), ...start.slice(j + 1)]), hinweis: "Die Einfügestelle liegt einen Platz zu weit links. Der Wert kommt direkt hinter den größten Wert, der kleiner ist.", fehlercode: "sort-einfuegen-daneben" }] : []),
      ],
      4,
      true,
    );
    if (!o) continue;
    return {
      id: Q2_SORT_INSERTION_SCHRITT_ID,
      seed,
      format: "S",
      ...kopf(ORT_SORT),
      titel: "Insertionsort: Wert einfügen",
      auftrag: `Die ersten ${j} Werte sind schon sortiert (hervorgehoben). Insertionsort fügt jetzt den Wert an Index ${j} ein. Wie sieht die Liste danach aus?`,
      info: {
        titel: "Insertionsort",
        absaetze: [
          "Insertionsort baut links eine sortierte Teilliste auf, wie beim Sortieren von Spielkarten auf der Hand. Er nimmt den nächsten Wert und fügt ihn an der richtigen Stelle der sortierten Teilliste ein.",
          "Dazu rücken alle größeren Werte der Teilliste einen Platz nach rechts. In die entstandene Lücke kommt der neue Wert. Die Werte rechts davon bleiben unverändert.",
        ],
        anzeige: { art: "tabelle", kopf: ["", "0", "1", "2", "3"], zeilen: [["Start", "2", "6", "4", "1"], ["nach dem Einfügen von 4", "2", "4", "6", "1"]] },
      },
      tipps: [
        `Der Wert an Index ${j} wird in die sortierte Teilliste links davon eingefügt.`,
        "Suche die Stelle, an der der Wert hinter alle kleineren und vor alle größeren Werte der Teilliste passt.",
        "Die größeren Werte rücken einen Platz nach rechts. Die Werte hinter dem eingefügten Wert bleiben unverändert.",
      ],
      erklaerung: `${pos === 0 ? `Der Wert ${x} ist kleiner als alle Werte der Teilliste und kommt an den Anfang.` : pos === 1 ? `Der Wert ${x} gehört hinter den kleineren Wert ${start[0]} der Teilliste.` : `Der Wert ${x} gehört hinter die ${pos} kleineren Werte der Teilliste.`} Die größeren Werte rücken nach rechts:\n${listeText(soll)}`,
      reiz: listeTabelle(start, bereich(0, j - 1), "Start"),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// K: Bubblesort, Liste nach jedem Durchlauf

export const Q2_SORT_BUBBLE_TRACE_ID = "q2-sort-bubble-trace";

export function q2SortBubbleTrace(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const start = eindeutig(z, 5, 1, 9);
    const staende = [1, 2, 3].map((k) => bubbleNach(start, k));
    if (gleich(staende[0], start) || gleich(staende[1], staende[0])) continue;
    return {
      id: Q2_SORT_BUBBLE_TRACE_ID,
      seed,
      format: "K",
      ...kopf(ORT_SORT),
      titel: "Bubblesort Durchlauf für Durchlauf",
      auftrag: "Trage die Liste nach jedem der drei ersten Durchläufe von Bubblesort ein.",
      regel: {
        titel: "So läuft ein Durchlauf",
        schritte: [
          "Vergleiche von links nach rechts jeweils zwei Nachbarn.",
          "Steht der linke Wert über dem rechten, tauschst du die beiden.",
          "Der größte Wert wandert dabei ans Ende. Dieser Platz ist danach fertig und wird im nächsten Durchlauf nicht mehr verglichen.",
        ],
      },
      tipps: [
        "Die Zeile „Start“ ist die Liste vor dem ersten Durchlauf. Jeder Durchlauf beginnt mit der Liste aus der Zeile darüber.",
        "Gehe in einem Durchlauf alle Nachbarpaare von links durch. Nach einem Tausch vergleichst du den getauschten Wert gleich mit seinem rechten Nachbarn.",
        "Nach dem ersten Durchlauf steht der größte Wert ganz rechts, nach dem zweiten steht der zweitgrößte an seinem Platz. Diese Plätze musst du nicht mehr vergleichen.",
      ],
      erklaerung: `Jeder Durchlauf bringt einen weiteren großen Wert an seinen Platz am rechten Ende. Nach drei Durchläufen:\n${listeText(staende[2])}`,
      kopf: ["Stand", ...start.map((_, i) => `Index ${i}`)],
      zeilen: [["Start", ...start.map(String)], ...staende.map((s, k): readonly KZelle[] => [`nach Durchlauf ${k + 1}`, ...s.map((x) => zelle(x))])],
      hinweis: "Beginne jeden Durchlauf mit der Liste aus der Zeile darüber und vergleiche wieder von ganz links.",
    };
  }
}

// ---------------------------------------------------------------------------
// S: Welches Verfahren wurde angewendet?

export const Q2_SORT_VERFAHREN_ERKENNEN_ID = "q2-sort-verfahren-erkennen";

type Verfahren = "Bubblesort" | "Selectionsort" | "Insertionsort";
const VERFAHREN: readonly Verfahren[] = ["Bubblesort", "Selectionsort", "Insertionsort"];
/** Stand nach k Schritten (k = 1 oder 2): ein Durchlauf, ein Tausch oder ein eingefügter Wert je Schritt */
const nachSchritten = (v: Verfahren, a: readonly number[], k: number): number[] => (v === "Bubblesort" ? bubbleNach(a, k) : v === "Selectionsort" ? selectionNach(a, k) : insertionSchritt(k === 1 ? a : insertionSchritt(a, 1), k));

export function q2SortVerfahrenErkennen(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const n = 6;
    const start = eindeutig(z, n, 1, 9);
    const v = z.pick(VERFAHREN);
    const s1 = nachSchritten(v, start, 1);
    const s2 = nachSchritten(v, start, 2);
    if (gleich(s1, start)) continue;
    // Das Merkmal von Schritt 1 darf nur zum richtigen Verfahren passen
    const bubble = s1[n - 1] === Math.max(...start);
    const selection = s1[0] === Math.min(...start);
    const insertion = s1[0] <= s1[1] && gleich(s1.slice(2), start.slice(2));
    const erwartet = { Bubblesort: [true, false, false], Selectionsort: [false, true, false], Insertionsort: [false, false, true] }[v];
    if (!gleich([bubble, selection, insertion], erwartet)) continue;
    const hinweise: Record<Verfahren, Falsch> = {
      Bubblesort: { text: "Bubblesort", hinweis: "Nach einem Durchlauf von Bubblesort stünde der größte Wert ganz hinten. Das ist hier nicht so.", fehlercode: "sort-bubble-gewaehlt" },
      Selectionsort: { text: "Selectionsort", hinweis: "Selectionsort bringt im ersten Schritt den kleinsten Wert ganz nach vorn. Das ist hier nicht so.", fehlercode: "sort-selection-gewaehlt" },
      Insertionsort: { text: "Insertionsort", hinweis: "Bei Insertionsort wären nach Schritt 1 nur die ersten beiden Werte sortiert und alle anderen unverändert. Das ist hier nicht so.", fehlercode: "sort-insertion-gewaehlt" },
    };
    const o = waehle(z, v, VERFAHREN.filter((x) => x !== v).map((x) => hinweise[x]), 3, false);
    if (!o) continue;
    return {
      id: Q2_SORT_VERFAHREN_ERKENNEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_SORT),
      titel: "Welches Verfahren ist das?",
      auftrag: "Die Tabelle zeigt die Liste nach den ersten Schritten eines Sortierverfahrens. Welches Verfahren war es?",
      regel: {
        titel: "Was zählt als Schritt?",
        schritte: ["Bubblesort: ein Schritt ist ein ganzer Durchlauf über die Liste.", "Selectionsort: ein Schritt sucht den kleinsten Wert der Restliste und tauscht ihn nach vorn.", "Insertionsort: ein Schritt fügt den nächsten Wert in die sortierte Teilliste links ein."],
      },
      tipps: [
        "Schau dir an, was sich nach dem ersten Schritt verändert hat und was gleich geblieben ist.",
        "Bubblesort bringt den größten Wert nach hinten, Selectionsort den kleinsten nach vorn, Insertionsort sortiert die ersten Plätze.",
        "Prüfe die Zeile nach Schritt 1: Steht ganz hinten der größte Wert? Steht ganz vorn der kleinste? Oder sind nur die ersten beiden Plätze sortiert und der Rest ist unverändert?",
      ],
      erklaerung: {
        Bubblesort: "Nach Schritt 1 steht der größte Wert ganz hinten, und die anderen Werte sind durch Nachbartausche verändert. Das ist Bubblesort.",
        Selectionsort: "Nach Schritt 1 steht der kleinste Wert ganz vorn. Nur zwei Werte haben ihren Platz getauscht. Das ist Selectionsort.",
        Insertionsort: "Nach Schritt 1 sind nur die ersten beiden Werte sortiert, alle anderen stehen wie am Anfang. Das ist Insertionsort.",
      }[v],
      reiz: { art: "tabelle", kopf: ["", ...start.map((_, i) => String(i))], zeilen: [["Start", ...start.map(String)], ["nach Schritt 1", ...s1.map(String)], ["nach Schritt 2", ...s2.map(String)]] },
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// T: Vertauschungen bei Bubblesort zählen

export const Q2_SORT_VERTAUSCHUNGEN_ID = "q2-sort-vertauschungen";

export function q2SortVertauschungen(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const n = z.int(5, 6);
    const l = eindeutig(z, n, 1, 20);
    let t = 0;
    let k = [...l];
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < n - 1 - i; j++)
        if (k[j] > k[j + 1]) {
          k = tausche(k, j, j + 1);
          t++;
        }
    if (t < 3) continue;
    return {
      id: Q2_SORT_VERTAUSCHUNGEN_ID,
      seed,
      format: "T",
      ...kopf(ORT_SORT),
      titel: "Vertauschungen zählen",
      auftrag: "Das Programm sortiert mit Bubblesort. Welche Zahl gibt es aus?",
      tipps: [
        "Zähle nur die Fälle, in denen die Bedingung in der if-Zeile stimmt und getauscht wird.",
        "Gehe jeden Durchlauf der äußeren Schleife durch und notiere, welche Paare getauscht werden. Die Liste ändert sich dabei.",
        "Jeder Tausch beseitigt genau ein Paar, bei dem ein größerer Wert vor einem kleineren steht. Du kannst solche Paare auch in der Ausgangsliste zählen.",
      ],
      erklaerung: `Am Ende ist die Liste sortiert:\n${listeText(k)}\nDazu waren ${t} Vertauschungen nötig. Jede Vertauschung bringt genau ein falsch stehendes Paar in Ordnung.`,
      reiz: [code(`zahlen = ${listeText(l)}\ntausche = 0\nfor i in range(len(zahlen) - 1):\n    for j in range(len(zahlen) - 1 - i):\n        if zahlen[j] > zahlen[j + 1]:\n            zahlen[j], zahlen[j + 1] = zahlen[j + 1], zahlen[j]\n            tausche = tausche + 1\nprint(tausche)`)],
      eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(t)],
      hinweis: "Zähle jeden Tausch, auch wenn derselbe Wert in einem späteren Durchlauf noch einmal getauscht wird.",
    };
  }
}

// ---------------------------------------------------------------------------
// T: Vergleiche bei Selectionsort zählen

export const Q2_SORT_VERGLEICHE_ID = "q2-sort-vergleiche";

export function q2SortVergleiche(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(5, 8);
  const l = eindeutig(z, n, 1, 50);
  const v = (n * (n - 1)) / 2;
  const summanden = bereich(1, n - 1).reverse();
  return {
    id: Q2_SORT_VERGLEICHE_ID,
    seed,
    format: "T",
    ...kopf(ORT_SORT),
    titel: "Vergleiche bei Selectionsort",
    auftrag: "Das Programm sortiert mit Selectionsort und zählt die Vergleiche. Welche Zahl gibt es aus?",
    tipps: [
      "Gezählt wird in der inneren Schleife, bei jedem Durchlauf genau einmal.",
      "Die äußere Schleife läuft mit i. Die innere prüft alle Plätze nach i: Ihre Zahl wird mit jedem i kleiner.",
      "Zähle für jedes i, wie viele Plätze j hinter i liegen, und addiere über alle i. Die Werte der Liste spielen dabei keine Rolle.",
    ],
    erklaerung: `Bei ${n} Werten laufen die inneren Schleifen nacheinander ${summanden.join(", ")} Mal. Die Summe ist die Zahl der Vergleiche:\n${summanden.join(" + ")} = ${v}\nSie hängt nur von der Länge der Liste ab, nicht von den Werten.`,
    reiz: [code(`zahlen = ${listeText(l)}\nvergleiche = 0\nfor i in range(len(zahlen) - 1):\n    kleinster = i\n    for j in range(i + 1, len(zahlen)):\n        vergleiche = vergleiche + 1\n        if zahlen[j] < zahlen[kleinster]:\n            kleinster = j\n    zahlen[i], zahlen[kleinster] = zahlen[kleinster], zahlen[i]\nprint(vergleiche)`)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(v)],
    hinweis: "Zähle, wie oft die Zeile vergleiche = vergleiche + 1 insgesamt ausgeführt wird, nicht nur in einem Durchlauf.",
  };
}

// ===========================================================================
// q2-3-4 Stapel und Schlange

const BUCHSTABEN = "ABCDEFGH".split("");

// ---------------------------------------------------------------------------
// S: Stapel, was kommt zuerst heraus? (Erarbeitung)

export const Q2_STAPEL_ERARBEITUNG_ID = "q2-stapel-erarbeitung";

export function q2StapelErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const folge = z.auswahl(BUCHSTABEN, 4);
    const o = waehle(
      z,
      folge[3],
      [
        { text: folge[0], hinweis: "Das ist der Wert, der zuerst auf den Stapel kam. Er liegt ganz unten. pop() nimmt den obersten Wert herunter.", fehlercode: "stapel-wie-schlange" },
        { text: folge[1], hinweis: "Dieser Wert liegt tief im Stapel. pop() nimmt nur den obersten Wert herunter.", fehlercode: "stapel-mitte-gewaehlt" },
        { text: folge[2], hinweis: "Dieser Wert liegt unter dem obersten. pop() nimmt den Wert herunter, der zuletzt auf den Stapel kam.", fehlercode: "stapel-mitte-gewaehlt" },
      ],
      4,
      false,
    );
    if (!o) continue;
    return {
      id: Q2_STAPEL_ERARBEITUNG_ID,
      seed,
      format: "S",
      ...kopf(ORT_STAPEL),
      titel: "Was kommt vom Stapel?",
      auftrag: "Welchen Wert hat x, nachdem das Programm gelaufen ist?",
      info: {
        titel: "Der Stapel",
        absaetze: [
          "Ein Stapel arbeitet nach dem Prinzip „Last in, first out“, kurz LIFO: Was zuletzt hineinkam, kommt als Erstes wieder heraus. Das ist wie ein Stapel Teller.",
          "In Python nimmst du dafür eine Liste. append legt einen Wert oben auf den Stapel, pop() nimmt den obersten Wert herunter und gibt ihn zurück.",
        ],
        anzeige: code('stapel = []\nstapel.append("X")\nstapel.append("Y")\nx = stapel.pop()   # x ist "Y"'),
      },
      tipps: [
        "append legt den Wert oben auf den Stapel. Jeder neue Wert liegt über allen alten.",
        "pop() nimmt den obersten Wert vom Stapel herunter. Das ist der Wert, der zuletzt aufgelegt wurde.",
        "Schreibe nach jeder append-Zeile den Stapel auf. Welcher Wert liegt dann oben?",
      ],
      erklaerung: `Auf den Stapel kommen nacheinander ${folge.join(", ")}. Der oberste Wert ist ${folge[3]}. pop() nimmt ihn herunter, also ist x gleich ${folge[3]}.`,
      reiz: code(`stapel = []\n${folge.map((b) => `stapel.append("${b}")`).join("\n")}\nx = stapel.pop()`),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// S: Schlange, was kommt zuerst heraus? (Erarbeitung)

export const Q2_SCHLANGE_ERARBEITUNG_ID = "q2-schlange-erarbeitung";

export function q2SchlangeErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const folge = z.auswahl(BUCHSTABEN, 4);
    const o = waehle(
      z,
      folge[0],
      [
        { text: folge[3], hinweis: "Das ist der Wert, der zuletzt in die Schlange kam. Er steht hinten. popleft() nimmt den vordersten Wert heraus.", fehlercode: "schlange-wie-stapel" },
        { text: folge[1], hinweis: "Dieser Wert steht hinter dem ersten. popleft() nimmt den Wert heraus, der zuerst in die Schlange kam.", fehlercode: "stapel-mitte-gewaehlt" },
        { text: folge[2], hinweis: "Dieser Wert steht weiter hinten. popleft() nimmt den Wert heraus, der ganz vorn steht.", fehlercode: "stapel-mitte-gewaehlt" },
      ],
      4,
      false,
    );
    if (!o) continue;
    return {
      id: Q2_SCHLANGE_ERARBEITUNG_ID,
      seed,
      format: "S",
      ...kopf(ORT_STAPEL),
      titel: "Wer ist in der Schlange dran?",
      auftrag: "Welchen Wert hat x, nachdem das Programm gelaufen ist?",
      info: {
        titel: "Die Schlange",
        absaetze: [
          "Eine Schlange arbeitet nach dem Prinzip „First in, first out“, kurz FIFO: Wer zuerst kommt, ist zuerst dran. Das ist wie an der Kasse.",
          "In Python nimmst du dafür eine deque aus dem Modul collections. append stellt einen Wert hinten an, popleft() nimmt den vordersten Wert heraus und gibt ihn zurück.",
        ],
        anzeige: code('from collections import deque\nschlange = deque()\nschlange.append("X")\nschlange.append("Y")\nx = schlange.popleft()   # x ist "X"'),
      },
      tipps: [
        "append stellt den Wert hinten an die Schlange an. Der erste Wert steht ganz vorn.",
        "popleft() nimmt den vordersten Wert heraus. Das ist der Wert, der am längsten wartet.",
        "Schreibe nach jeder append-Zeile die Schlange auf. Welcher Wert steht dann ganz vorn?",
      ],
      erklaerung: `In die Schlange kommen nacheinander ${folge.join(", ")}. Vorn steht ${folge[0]}, denn dieser Wert kam zuerst. popleft() nimmt ihn heraus, also ist x gleich ${folge[0]}.`,
      reiz: code(`from collections import deque\nschlange = deque()\n${folge.map((b) => `schlange.append("${b}")`).join("\n")}\nx = schlange.popleft()`),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// K: Inhalt von Stapel oder Schlange nach jeder Operation

export const Q2_STAPEL_INHALT_ID = "q2-stapel-inhalt";
export const Q2_SCHLANGE_INHALT_ID = "q2-schlange-inhalt";

type Behaelter = "stapel" | "schlange";
const inhaltZelle = (inhalt: readonly string[]): KZelle =>
  inhalt.length === 0 ? zelle("leer", ["[]", "-"]) : zelle(inhalt.join(""), [inhalt.join(","), `[${inhalt.join(",")}]`, `[${inhalt.map((b) => `'${b}'`).join(",")}]`]);
const rueckgabeZelle = (b: string): KZelle => zelle(b, [`'${b}'`]);

function behaelterInhalt(seed: number, art: Behaelter): AufgabeK {
  const z = zufall(seed);
  const stapel = art === "stapel";
  for (;;) {
    const pool = z.mischen(BUCHSTABEN);
    let naechster = 0;
    const inhalt: string[] = [];
    const zeilen: (readonly KZelle[])[] = [[stapel ? "stapel = []" : "schlange = deque()", "-", "leer"]];
    let aus = 0;
    for (let k = 0; k < 6; k++) {
      const raus = k >= 2 && inhalt.length >= 1 && z.next() < 0.45;
      if (raus) {
        const b = stapel ? inhalt.pop()! : inhalt.shift()!;
        aus++;
        zeilen.push([stapel ? "stapel.pop()" : "schlange.popleft()", rueckgabeZelle(b), inhaltZelle(inhalt)]);
      } else {
        if (naechster >= pool.length) break;
        const b = pool[naechster++];
        inhalt.push(b);
        zeilen.push([`${art}.append("${b}")`, "-", inhaltZelle(inhalt)]);
      }
    }
    if (zeilen.length !== 7 || aus < 2 || inhalt.length < 1) continue;
    return {
      id: stapel ? Q2_STAPEL_INHALT_ID : Q2_SCHLANGE_INHALT_ID,
      seed,
      format: "K",
      ...kopf(ORT_STAPEL),
      titel: stapel ? "Der Stapel nach jeder Operation" : "Die Schlange nach jeder Operation",
      auftrag: `${stapel ? "Der Stapel" : "Die Schlange"} ist am Anfang leer. Trage ein, was zurückkommt und was danach ${stapel ? "im Stapel" : "in der Schlange"} liegt.`,
      regel: {
        titel: "So trägst du ein",
        schritte: stapel
          ? ["Schreibe den Inhalt von unten nach oben, zum Beispiel AB, wenn A unten und B oben liegt.", "Bei append bleibt die Rückgabe leer, dort steht schon ein Strich.", "Ist der Stapel leer, schreibe leer."]
          : ["Schreibe den Inhalt von vorn nach hinten, zum Beispiel AB, wenn A vorn steht und B hinten.", "Bei append bleibt die Rückgabe leer, dort steht schon ein Strich.", "Ist die Schlange leer, schreibe leer."],
      },
      tipps: stapel
        ? [
            "Rechne Zeile für Zeile. Starte jede Zeile mit dem Inhalt aus der Zeile darüber.",
            "append legt den Wert oben auf den Stapel, also ans Ende der Schreibweise. pop() gibt den obersten Wert zurück und entfernt ihn.",
            "Der oberste Wert ist der zuletzt aufgelegte, der noch auf dem Stapel liegt. Er steht ganz rechts in der Schreibweise.",
          ]
        : [
            "Rechne Zeile für Zeile. Starte jede Zeile mit dem Inhalt aus der Zeile darüber.",
            "append stellt den Wert hinten an, also ans Ende der Schreibweise. popleft() gibt den vordersten Wert zurück und entfernt ihn.",
            "Der vorderste Wert ist der, der am längsten wartet. Er steht ganz links in der Schreibweise.",
          ],
      erklaerung: stapel
        ? `Beim Stapel kommt immer der oberste Wert zurück, also der zuletzt aufgelegte. Am Ende liegt:\n${inhalt.join("")}`
        : `In der Schlange kommt immer der vorderste Wert zurück, also der am längsten wartende. Am Ende steht:\n${inhalt.join("")}`,
      reiz: code(stapel ? "stapel = []" : "from collections import deque\nschlange = deque()"),
      kopf: ["Operation", "Rückgabe", stapel ? "Stapel (unten bis oben)" : "Schlange (vorn bis hinten)"],
      zeilen,
      hinweis: stapel ? "Bei pop() verschwindet der oberste Wert, der zuletzt aufgelegt wurde. Rechne mit dem Stand aus der Zeile darüber." : "Bei popleft() verschwindet der vorderste Wert, der am längsten wartet. Rechne mit dem Stand aus der Zeile darüber.",
    };
  }
}

export const q2StapelInhalt = (seed: number): AufgabeK => behaelterInhalt(seed, "stapel");
export const q2SchlangeInhalt = (seed: number): AufgabeK => behaelterInhalt(seed, "schlange");

// ---------------------------------------------------------------------------
// S (mehrere): LIFO oder FIFO in Anwendungen

export const Q2_STAPEL_ANWENDUNG_ID = "q2-stapel-schlange-anwendung";

const STAPEL_BEISPIELE = [
  "Der Rückgängig-Knopf im Textprogramm: Die letzte Änderung wird zuerst zurückgenommen",
  "Die Zurück-Taste im Browser: Die zuletzt besuchte Seite kommt zuerst",
  "Ein Stapel Teller: Der oberste wird zuerst abgewaschen",
  "Funktionsaufrufe im Programm: Die zuletzt aufgerufene Funktion endet zuerst",
  "Die Klammerprüfung: Die zuletzt geöffnete Klammer wird zuerst geschlossen",
  "Ein Stapel Bücher auf dem Tisch: Das oberste Buch wird zuerst genommen",
];
const SCHLANGE_BEISPIELE = [
  "Druckaufträge am Drucker: Der älteste Auftrag wird zuerst gedruckt",
  "Menschen an der Supermarktkasse: Wer zuerst da war, wird zuerst bedient",
  "Anrufe in der Hotline: Der Anruf, der am längsten wartet, kommt zuerst dran",
  "Spieler in der Warteliste eines Online-Spiels: Der erste in der Liste darf zuerst mitspielen",
  "Aufgaben im Ticketsystem: Das älteste Ticket wird zuerst bearbeitet",
  "Autos vor der Waschanlage: Das erste Auto fährt zuerst hinein",
];

export function q2StapelSchlangeAnwendung(seed: number): AufgabeS {
  const z = zufall(seed);
  const gesucht: Behaelter = z.pick(["stapel", "schlange"] as const);
  const richtigAnzahl = z.int(2, 3);
  const richtig = z.auswahl(gesucht === "stapel" ? STAPEL_BEISPIELE : SCHLANGE_BEISPIELE, richtigAnzahl);
  const falsch = z.auswahl(gesucht === "stapel" ? SCHLANGE_BEISPIELE : STAPEL_BEISPIELE, 5 - richtigAnzahl);
  const hinweis = gesucht === "stapel" ? "Hier kommt zuerst dran, wer zuerst da war. Das ist eine Schlange (FIFO), kein Stapel." : "Hier kommt zuerst dran, was zuletzt dazukam. Das ist ein Stapel (LIFO), keine Schlange.";
  const o = baueOptionen(z, richtig, falsch.map((text) => ({ text, hinweis, fehlercode: "stapel-schlange-verwechselt" })), falsch.length, false)!;
  return {
    id: Q2_STAPEL_ANWENDUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_STAPEL),
    titel: gesucht === "stapel" ? "Wo steckt ein Stapel?" : "Wo steckt eine Schlange?",
    auftrag: gesucht === "stapel" ? "Welche Beispiele folgen dem Stapel-Prinzip (LIFO)? Wähle alle." : "Welche Beispiele folgen dem Schlangen-Prinzip (FIFO)? Wähle alle.",
    tipps: [
      "Frage bei jedem Beispiel: Welcher Eintrag kommt als Nächster dran?",
      "Beim Stapel (LIFO) ist es der zuletzt hinzugekommene, bei der Schlange (FIFO) der am längsten wartende.",
      "Ordne jedem Beispiel zu, ob der neueste oder der älteste Eintrag zuerst bearbeitet wird.",
    ],
    erklaerung:
      gesucht === "stapel"
        ? "Beim Stapel kommt der zuletzt hinzugekommene Eintrag als Erstes dran (LIFO). Bei den anderen Beispielen wird der älteste Eintrag zuerst bearbeitet. Das ist eine Schlange (FIFO)."
        : "Bei der Schlange wird der älteste Eintrag als Erstes bearbeitet (FIFO). Bei den anderen Beispielen kommt der neueste Eintrag zuerst dran. Das ist ein Stapel (LIFO).",
    reiz: wort(gesucht === "stapel" ? "LIFO: zuletzt hinein, zuerst heraus" : "FIFO: zuerst hinein, zuerst heraus"),
    ohneBuehne: true,
    optionen: o.optionen,
    richtig: o.richtige[0],
    richtigMehrere: o.richtige,
    hinweis: "Prüfe bei jedem Beispiel, ob der neueste oder der älteste Eintrag zuerst dran ist.",
  };
}

// ---------------------------------------------------------------------------
// S: Klammern richtig gesetzt? (Stapel)

export const Q2_KLAMMERN_PRUEFEN_ID = "q2-klammern-pruefen";

const OEFFNEND = "([{";
const SCHLIESSEND: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const ZUGEHOERIG: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

type Klammerpruefung = { grund: "ok" } | { grund: "art"; stelle: number; zeichen: string; oben: string } | { grund: "zu-viel"; stelle: number; zeichen: string } | { grund: "offen"; oben: string };
function pruefeKlammern(s: string): Klammerpruefung {
  const stapel: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (OEFFNEND.includes(c)) stapel.push(c);
    else {
      if (stapel.length === 0) return { grund: "zu-viel", stelle: i + 1, zeichen: c };
      const oben = stapel.pop()!;
      if (oben !== ZUGEHOERIG[c]) return { grund: "art", stelle: i + 1, zeichen: c, oben };
    }
  }
  return stapel.length > 0 ? { grund: "offen", oben: stapel[stapel.length - 1] } : { grund: "ok" };
}

function richtigeKlammern(z: Zufall, paare: number): string {
  let s = "";
  const stapel: string[] = [];
  let geoeffnet = 0;
  while (geoeffnet < paare || stapel.length > 0) {
    if (geoeffnet < paare && (stapel.length === 0 || z.next() < 0.55)) {
      const k = z.pick(OEFFNEND.split(""));
      stapel.push(k);
      geoeffnet++;
      s += k;
    } else s += SCHLIESSEND[stapel.pop()!];
  }
  return s;
}

export function q2KlammernPruefen(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const s = richtigeKlammern(z, z.int(3, 4));
    if (new Set(s.split("")).size < 4) continue;
    const alle = "()[]{}".split("");
    const mutationen: string[] = [];
    for (let k = 0; k < 40; k++) {
      const i = z.int(0, s.length - 1);
      const art = z.int(0, 3);
      const zeichen = [...s];
      if (art === 0) zeichen.splice(i, 1);
      else if (art === 1) zeichen[i] = z.pick(alle.filter((c) => c !== s[i]));
      else if (art === 2) zeichen.splice(i, 0, z.pick(alle));
      else if (i + 1 < s.length && s[i] !== s[i + 1]) [zeichen[i], zeichen[i + 1]] = [zeichen[i + 1], zeichen[i]];
      mutationen.push(zeichen.join(""));
    }
    const falsch = [...new Set(mutationen)].filter((m) => m !== s && pruefeKlammern(m).grund !== "ok");
    const nachGrund = new Map<string, string[]>();
    for (const m of z.mischen(falsch)) {
      const g = pruefeKlammern(m).grund;
      nachGrund.set(g, [...(nachGrund.get(g) ?? []), m]);
    }
    // je Grund zuerst einen, dann auffüllen
    const auswahl: string[] = [];
    for (const liste of z.mischen([...nachGrund.values()])) auswahl.push(liste[0]);
    for (const liste of nachGrund.values()) for (const m of liste.slice(1)) auswahl.push(m);
    if (auswahl.length < 3) continue;
    const hinweisFuer = (m: string): Falsch => {
      const p = pruefeKlammern(m);
      if (p.grund === "art") return { text: m, hinweis: `Das Zeichen ${p.stelle} („${p.zeichen}“) passt nicht zur obersten Klammer „${p.oben}“ auf dem Stapel. Die Klammerarten müssen zusammenpassen.`, fehlercode: "klammer-art-falsch" };
      if (p.grund === "zu-viel") return { text: m, hinweis: `Das Zeichen ${p.stelle} („${p.zeichen}“) schließt etwas, das nie geöffnet wurde. Der Stapel ist an dieser Stelle leer.`, fehlercode: "klammer-zu-viel" };
      return { text: m, hinweis: `Am Ende liegt „${p.grund === "offen" ? p.oben : ""}“ noch auf dem Stapel. Diese Klammer wird nie geschlossen.`, fehlercode: "klammer-offen" };
    };
    const o = waehle(z, s, auswahl.map(hinweisFuer), 4, true);
    if (!o) continue;
    return {
      id: Q2_KLAMMERN_PRUEFEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_STAPEL),
      titel: "Richtig geklammert?",
      auftrag: "Welcher Text ist richtig geklammert?",
      regel: {
        titel: "Klammerprüfung mit dem Stapel",
        schritte: [
          "Lies den Text von links nach rechts.",
          "Eine öffnende Klammer legst du oben auf den Stapel.",
          "Bei einer schließenden Klammer muss oben die passende öffnende liegen. Dann nimmst du sie vom Stapel.",
          "Am Ende muss der Stapel leer sein.",
        ],
      },
      tipps: [
        "Gehe jeden Text von links nach rechts durch und führe in Gedanken einen Stapel.",
        "Bei einer schließenden Klammer schaust du auf die oberste Klammer des Stapels. Passt sie nicht, oder ist der Stapel leer, ist der Text falsch.",
        "Auch wenn unterwegs alles passt: Bleibt am Ende eine öffnende Klammer auf dem Stapel, fehlt irgendwo eine schließende.",
      ],
      erklaerung: "Bei dem richtigen Text passt jede schließende Klammer zur obersten öffnenden auf dem Stapel, und am Ende ist der Stapel leer. Bei den anderen Texten passt eine Klammer nicht, ist übrig oder fehlt.",
      reiz: wort("Klammern prüfen"),
      ohneBuehne: true,
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// T: Klammerstapel: Höhe am Ende oder größte Höhe

export const Q2_KLAMMERN_HOEHE_ID = "q2-klammern-hoehe";

export function q2KlammernHoehe(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const laenge = z.int(8, 10);
    const stapel: string[] = [];
    let s = "";
    let hoechstens = 0;
    for (let i = 0; i < laenge; i++) {
      if (stapel.length === 0 || z.next() < 0.55) {
        const k = z.pick(OEFFNEND.split(""));
        stapel.push(k);
        s += k;
      } else s += SCHLIESSEND[stapel.pop()!];
      hoechstens = Math.max(hoechstens, stapel.length);
    }
    const frage = z.pick(["ende", "hoechstens"] as const);
    const erg = frage === "ende" ? stapel.length : hoechstens;
    if (erg < 2) continue;
    return {
      id: Q2_KLAMMERN_HOEHE_ID,
      seed,
      format: "T",
      ...kopf(ORT_STAPEL),
      titel: "Die Höhe des Klammerstapels",
      auftrag: frage === "ende" ? "Wie viele Klammern liegen nach dem letzten Zeichen auf dem Stapel?" : "Wie viele Klammern liegen höchstens gleichzeitig auf dem Stapel?",
      regel: { titel: "Klammerprüfung mit dem Stapel", schritte: ["Lies den Text von links nach rechts.", "Eine öffnende Klammer legst du oben auf den Stapel.", "Eine schließende Klammer nimmt die oberste Klammer vom Stapel."] },
      tipps: [
        "Jede öffnende Klammer legst du auf den Stapel, jede schließende nimmt die oberste wieder herunter.",
        "Führe die Höhe des Stapels mit: Bei ( [ { zählst du eins hoch, bei ) ] } eins herunter.",
        frage === "ende" ? "Schreibe unter jedes Zeichen die aktuelle Höhe. Am Ende liest du die Höhe nach dem letzten Zeichen ab." : "Schreibe unter jedes Zeichen die aktuelle Höhe. Die größte Zahl, die du dabei aufschreibst, ist die gesuchte.",
      ],
      erklaerung: `Der Text ist richtig geklammert, soweit er gelesen wird. ${frage === "ende" ? `Nach dem letzten Zeichen liegen noch ${erg} Klammern auf dem Stapel.` : `Die größte Höhe des Stapels ist ${erg}.`}`,
      reiz: [einzeiler(`text = "${s}"`)],
      eingabe: { label: "Klammern", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(erg)],
      hinweis: frage === "ende" ? "Zähle bei öffnenden Klammern eins hoch und bei schließenden eins herunter. Die Höhe nach dem Zeichen zählt." : "Zähle bei öffnenden Klammern eins hoch und bei schließenden eins herunter. Merke dir bei jedem Zeichen die Höhe. Gefragt ist die größte.",
    };
  }
}

// ===========================================================================
// q2-3-5 Zeichenketten

const WOERTER = ["Informatik", "Python", "Schleife", "Variable", "Bildschirm", "Tastatur", "Algorithmus", "Programm", "Computer", "Speicher", "Netzwerk", "Funktion", "Datenbank", "Reihung", "Schlange", "Stapel", "Zeichen", "Bedingung", "Prozessor", "Tabelle"];

function zeichenTabelle(w: string): Anzeige {
  return { art: "tabelle", kopf: ["Index", ...[...w].map((_, i) => String(i))], zeilen: [["Zeichen", ...w]] };
}

// ---------------------------------------------------------------------------
// T: len und Index (Erarbeitung)

export const Q2_ZK_LAENGE_INDEX_ID = "q2-zk-laenge-index";

export function q2ZkLaengeIndex(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = z.pick(WOERTER);
  const art = z.pick(["laenge", "index", "letztes", "negativ"] as const);
  const i = z.int(1, w.length - 2);
  const j = z.int(2, 4);
  const ausdruck = { laenge: "len(wort)", index: `wort[${i}]`, letztes: "wort[-1]", negativ: `wort[-${j}]` }[art];
  const erg = { laenge: String(w.length), index: w[i], letztes: w[w.length - 1], negativ: w[w.length - j] }[art];
  const tipps: Record<typeof art, [string, string, string]> = {
    laenge: ["len(wort) zählt alle Zeichen der Zeichenkette.", "Zähle die Zeichen in der Tabelle. Jede Spalte ist ein Zeichen.", "Die Zahl der Zeichen ist um eins größer als der letzte Index in der oberen Zeile."],
    index: ["Der Index in den eckigen Klammern sagt, welches Zeichen gemeint ist.", "Die Zählung beginnt bei 0: Das erste Zeichen hat den Index 0.", "Suche in der oberen Zeile der Tabelle den Index und lies darunter das Zeichen ab."],
    letztes: ["Ein negativer Index zählt von hinten.", "Der Index -1 gehört zum letzten Zeichen der Zeichenkette.", "Lies das Zeichen ganz rechts in der Tabelle ab."],
    negativ: ["Ein negativer Index zählt von hinten.", "Der Index -1 ist das letzte Zeichen, -2 das vorletzte, und so weiter.", "Zähle in der Tabelle von rechts, bis du beim Index in den Klammern bist."],
  };
  return {
    id: Q2_ZK_LAENGE_INDEX_ID,
    seed,
    format: "T",
    ...kopf(ORT_ZEICHEN),
    titel: "Länge und Zeichen",
    auftrag: "Was gibt das Programm aus?",
    info: {
      titel: "Zeichenketten sind Reihungen",
      absaetze: [
        "Eine Zeichenkette ist eine Reihe von Zeichen, ähnlich wie eine Liste. Jedes Zeichen hat einen Index, der erste ist 0.",
        "len(wort) gibt die Zahl der Zeichen zurück. wort[0] ist das erste Zeichen und wort[-1] das letzte. Eine Zeichenkette kannst du lesen, aber nicht Zeichen für Zeichen ändern.",
      ],
      anzeige: { art: "tabelle", kopf: ["Index", "0", "1", "2", "3"], zeilen: [["Zeichen", "H", "a", "u", "s"]], unterschrift: 'wort = "Haus"' },
    },
    tipps: tipps[art],
    erklaerung: {
      laenge: `Die Zeichenkette hat ${w.length} Zeichen, also gibt len(wort) die Zahl ${w.length} aus.`,
      index: `Am Index ${i} steht das Zeichen ${w[i]}. Die Zählung beginnt bei 0.`,
      letztes: `Der Index -1 ist das letzte Zeichen. Das ist ${w[w.length - 1]}.`,
      negativ: `Von hinten gezählt ist -${j} das ${j}. Zeichen von rechts. Das ist ${w[w.length - j]}.`,
    }[art],
    reiz: [code(`wort = "${w}"\nprint(${ausdruck})`), zeichenTabelle(w)],
    eingabe: art === "laenge" ? { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" } : { label: "Ausgabe", platzhalter: "Zeichen", art: "text" },
    erwartet: [erg.toUpperCase()],
    hinweis: art === "laenge" ? "Zähle jedes Zeichen einmal. Der Index beginnt bei 0, die Länge zählt ab 1." : "Der Index beginnt bei 0, ein negativer Index zählt von hinten.",
  };
}

// ---------------------------------------------------------------------------
// S: Ausschnitt (Slicing)

export const Q2_ZK_SLICING_ID = "q2-zk-slicing";

export function q2ZkSlicing(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const w = z.pick(WOERTER);
    const n = w.length;
    const form = z.pick(["ab", "bis", "ab-ende", "hinten"] as const);
    const a = z.int(1, n - 4);
    const b = z.int(a + 2, n - 1);
    const k = z.int(2, 4);
    // Ausdruck, richtiger Ausschnitt, Endindex mitgezählt, Startindex verschoben, ab 1 gezählt (bei hinten: vom Anfang)
    const [ausdruck, soll, ende, start, ab1] = {
      ab: [`wort[${a}:${b}]`, w.slice(a, b), w.slice(a, b + 1), w.slice(a + 1, b), w.slice(a - 1, b - 1)],
      bis: [`wort[:${b}]`, w.slice(0, b), w.slice(0, b + 1), "", w.slice(0, b - 1)],
      "ab-ende": [`wort[${a}:]`, w.slice(a), "", w.slice(a + 1), w.slice(a - 1)],
      hinten: [`wort[-${k}:]`, w.slice(-k), w.slice(-(k + 1)), w.slice(-(k - 1)), w.slice(0, k)],
    }[form];
    const hinten = form === "hinten";
    const grenze = hinten ? `Der Ausschnitt mit -${k} enthält genau die letzten ${k} Zeichen, nicht mehr und nicht weniger.` : "";
    const falsche: Falsch[] = [
      ...(ende
        ? [{ text: ende, hinweis: hinten ? grenze : "Beim Ausschnitt gehört das Zeichen am Endindex nicht mehr dazu. Der Ausschnitt endet direkt davor.", fehlercode: hinten ? "zk-grenze-daneben" : "zk-ende-dabei" }]
        : []),
      ...(start ? [{ text: start, hinweis: hinten ? grenze : `Dir fehlt das Zeichen am Index ${a} (${w[a]}). Der Ausschnitt beginnt bei ${a} und nimmt es mit.`, fehlercode: "zk-grenze-daneben" }] : []),
      { text: ab1, hinweis: hinten ? "Das sind die ersten Zeichen. Ein negativer Index zählt von hinten." : "Du hast ab 1 gezählt. Der erste Platz hat den Index 0.", fehlercode: hinten ? "zk-vorn-statt-hinten" : "zk-ab-eins" },
    ].filter((f) => f.text !== "" && f.text !== soll);
    if (soll === "") continue;
    const o = waehle(z, soll, falsche, 4, true);
    if (!o) continue;
    return {
      id: Q2_ZK_SLICING_ID,
      seed,
      format: "S",
      ...kopf(ORT_ZEICHEN),
      titel: "Ausschnitte aus Zeichenketten",
      auftrag: "Was gibt das Programm aus?",
      info: {
        titel: "Ausschnitte (Slicing)",
        absaetze: [
          "Mit wort[von:bis] schneidest du einen Ausschnitt aus. Das Zeichen am Index von gehört dazu, das Zeichen am Index bis nicht mehr.",
          "Lässt du von weg, beginnt der Ausschnitt am Anfang, lässt du bis weg, geht er bis zum Ende. Ein negativer Wert zählt von hinten.",
        ],
        anzeige: code('wort = "Haustür"\nprint(wort[1:4])   # aus\nprint(wort[:3])    # Hau\nprint(wort[4:])    # tür'),
      },
      tipps: hinten
        ? [
            "Ein negativer Index zählt von hinten. Der Doppelpunkt dahinter heißt: bis zum Ende.",
            "Der Index -1 gehört zum letzten Zeichen. Der Ausschnitt beginnt bei dem Zeichen mit dem angegebenen negativen Index.",
            "Zähle in der Zeichenkette von rechts, bis du beim angegebenen Index bist. Von dort bis zum Ende gehören alle Zeichen dazu.",
          ]
        : [
            "Der Ausschnitt beginnt beim ersten Index. Die Zählung startet bei 0.",
            "Das Zeichen am zweiten Index gehört nicht mehr zum Ausschnitt. Er endet direkt davor.",
            "Zähle die Zeichen ab: Beginne beim ersten Index und höre vor dem zweiten auf. Fehlt eine Angabe, geht es bis zum Rand.",
          ],
      erklaerung: `Der Ausschnitt ${ausdruck} ist ${soll}. ${hinten ? `Ein negativer Index zählt von hinten, also sind das die letzten ${k} Zeichen.` : "Das Zeichen am Endindex gehört nicht dazu, und die Zählung beginnt bei 0."}`,
      reiz: code(`wort = "${w}"\nprint(${ausdruck})`),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// T: Zeichenkettenmethoden

export const Q2_ZK_METHODEN_ID = "q2-zk-methoden";

const SAETZE = ["Informatik macht Spaß", "Der Computer rechnet schnell", "Python ist eine Sprache", "Listen speichern viele Werte", "Die Schleife wiederholt alles", "Ein Stapel hat ein oberes Ende"];

function methoden(seed: number, programm: string, erg: string, art: "zahl" | "text", unterthema: string, tipps: [string, string, string], erklaerung: string): AufgabeT {
  return {
    id: Q2_ZK_METHODEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_ZEICHEN),
    titel: `Zeichenkettenmethoden: ${unterthema}`,
    auftrag: "Was gibt das Programm aus?",
    tipps,
    erklaerung,
    reiz: [code(programm)],
    eingabe: art === "zahl" ? { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" } : { label: "Ausgabe", platzhalter: "Wort", art: "text" },
    erwartet: [erg],
    hinweis: "Lies genau, was die Methode mit dem Text macht und was sie zurückgibt.",
  };
}

export function q2ZkMethoden(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const art = z.pick(["find", "count", "replace", "woerter", "find-fehlt"] as const);
    if (art === "replace") {
      const w = z.pick(WOERTER).toLowerCase();
      const vokale = [...new Set(w)].filter((c) => "aeiou".includes(c));
      if (vokale.length === 0) continue;
      const alt = z.pick(vokale);
      const neu = z.pick("xyzo".split("").filter((c) => c !== alt));
      const erg = w.split(alt).join(neu);
      return methoden(seed, `text = "${w}"\nprint(text.replace("${alt}", "${neu}"))`, erg.toUpperCase(), "text", "Ersetzen", [
        "replace(alt, neu) ersetzt jedes Vorkommen von alt durch neu.",
        "Ersetzt wird jedes Vorkommen im ganzen Text, nicht nur das erste.",
        "Gehe das Wort Zeichen für Zeichen durch und tausche jedes Zeichen, das gleich alt ist, gegen neu.",
      ], `Jedes ${alt} im Wort wird durch ${neu} ersetzt. Alle anderen Zeichen bleiben. Heraus kommt ${erg}.`);
    }
    const satz = z.pick(SAETZE);
    const buchstabe = z.pick([...new Set(satz.replace(/ /g, ""))]);
    if (art === "find") {
      const i = satz.indexOf(buchstabe);
      return methoden(seed, `text = "${satz}"\nprint(text.find("${buchstabe}"))`, String(i), "zahl", "Suchen", [
        "find(x) gibt den Index des ersten Zeichens zurück, an dem x beginnt. find unterscheidet Groß- und Kleinschreibung.",
        "Auch das Leerzeichen zählt als Zeichen mit einem Index. Beginne bei 0 zu zählen.",
        "Gehe von links durch die Zeichenkette und halte beim ersten Vorkommen an. Der Index dort ist die Antwort.",
      ], `Das erste „${buchstabe}“ steht an Index ${i}. find gibt den Index des ersten Treffers zurück.`);
    }
    if (art === "find-fehlt") {
      const fehlt = z.pick("qxyjv".split("").filter((c) => !satz.toLowerCase().includes(c)));
      return methoden(seed, `text = "${satz}"\nprint(text.find("${fehlt}"))`, "-1", "zahl", "Suchen", [
        "find(x) gibt den Index des ersten Treffers zurück.",
        "Kommt x nicht vor, gibt find einen besonderen Wert zurück, der kein gültiger Index ist.",
        "Suche das Zeichen in der Zeichenkette. Findest du es nicht, ist das Ergebnis eine negative Zahl.",
      ], `Das Zeichen „${fehlt}“ kommt im Text nicht vor. Dann gibt find -1 zurück.`);
    }
    if (art === "count") {
      const anzahl = [...satz].filter((c) => c === buchstabe).length;
      return methoden(seed, `text = "${satz}"\nprint(text.count("${buchstabe}"))`, String(anzahl), "zahl", "Zählen", [
        "count(x) zählt, wie oft x in der Zeichenkette vorkommt.",
        "Gezählt wird im ganzen Text, nicht nur das erste Vorkommen. Groß- und Kleinbuchstaben sind verschiedene Zeichen.",
        "Gehe den Text Zeichen für Zeichen durch und mache bei jedem Treffer einen Strich.",
      ], `Das Zeichen „${buchstabe}“ kommt ${anzahl}-mal vor.`);
    }
    const anzahl = satz.split(" ").length;
    return methoden(seed, `text = "${satz}"\nprint(len(text.split()))`, String(anzahl), "zahl", "Wörter zählen", [
      "split() zerlegt den Text an den Leerzeichen in eine Liste von Wörtern.",
      "len gibt die Länge dieser Liste zurück, also die Zahl der Wörter.",
      "Zähle die Wörter des Satzes. Jedes Wort steht zwischen zwei Leerzeichen oder am Rand.",
    ], `split() macht aus dem Satz eine Liste mit ${anzahl} Wörtern. len gibt ${anzahl} zurück.`);
  }
}

// ---------------------------------------------------------------------------
// S (mehrere): Palindrome (Erarbeitung)

export const Q2_ZK_PALINDROM_ID = "q2-zk-palindrom";

const PALINDROME = ["anna", "otto", "radar", "level", "rentner", "reittier", "lagerregal", "regallager", "kajak", "stets", "ehe", "reger", "ebbe", "nun"];
const KEINE_PALINDROME = ["hallo", "nase", "banane", "otter", "tisch", "computer", "python", "liste", "reihe", "stapel", "ebene", "anne", "ottos", "regal", "lager", "kanne"];

export function q2ZkPalindrom(seed: number): AufgabeS {
  const z = zufall(seed);
  const richtigAnzahl = z.int(2, 3);
  const richtig = z.auswahl(PALINDROME, richtigAnzahl);
  const falsch = z.auswahl(KEINE_PALINDROME, 5 - richtigAnzahl);
  const o = baueOptionen(
    z,
    richtig,
    falsch.map((w) => ({ text: w, hinweis: `Rückwärts gelesen ergibt „${[...w].reverse().join("")}“. Das ist nicht dasselbe Wort, also ist ${w} kein Palindrom.`, fehlercode: "zk-kein-palindrom" })),
    falsch.length,
    false,
  )!;
  return {
    id: Q2_ZK_PALINDROM_ID,
    seed,
    format: "S",
    ...kopf(ORT_ZEICHEN),
    titel: "Welche Wörter sind Palindrome?",
    auftrag: "Welche dieser Wörter sind Palindrome? Wähle alle.",
    info: {
      titel: "Palindrome",
      absaetze: ["Ein Palindrom ist ein Wort, das von hinten gelesen genauso lautet wie von vorn. Das erste Zeichen ist dann gleich dem letzten, das zweite gleich dem vorletzten, und so weiter."],
      anzeige: { art: "tabelle", kopf: ["", "0", "1", "2", "3"], zeilen: [["vorwärts", "a", "n", "n", "a"], ["rückwärts", "a", "n", "n", "a"]], unterschrift: "anna ist ein Palindrom" },
    },
    tipps: [
      "Lies jedes Wort einmal von vorn und einmal von hinten.",
      "Vergleiche das erste Zeichen mit dem letzten, dann das zweite mit dem vorletzten, und so weiter bis zur Mitte.",
      "Schon ein einziges Paar, das nicht gleich ist, genügt. Dann ist das Wort kein Palindrom.",
    ],
    erklaerung: `Palindrome sind ${richtig.join(", ")}: Sie lesen sich rückwärts genauso. Bei den anderen Wörtern unterscheidet sich mindestens ein Zeichenpaar.`,
    reiz: wort("Palindrome erkennen"),
    ohneBuehne: true,
    optionen: o.optionen,
    richtig: o.richtige[0],
    richtigMehrere: o.richtige,
    hinweis: "Prüfe jedes Wort von außen nach innen: erstes mit letztem Zeichen, zweites mit vorletztem.",
  };
}

// ---------------------------------------------------------------------------
// S: Welche Bedingung prüft ein Palindrom?

export const Q2_ZK_PALINDROM_BEDINGUNG_ID = "q2-zk-palindrom-bedingung";

const NAMEN_ZK = ["wort", "text", "s", "name"] as const;

export function q2ZkPalindromBedingung(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const v = z.pick(NAMEN_ZK);
    const beispiel = z.pick([...PALINDROME, ...KEINE_PALINDROME]);
    const o = waehle(
      z,
      `${v} == ${v}[::-1]`,
      [
        { text: `${v}[0] == ${v}[-1]`, hinweis: "Das vergleicht nur das erste und das letzte Zeichen. Bei „ebene“ passt das, aber es ist kein Palindrom. Alle Paare müssen passen.", fehlercode: "zk-nur-enden" },
        { text: `len(${v}) % 2 == 1`, hinweis: "Das prüft nur, ob die Länge ungerade ist. Über die Zeichen sagt es nichts, und „otto“ ist ein Palindrom mit gerader Länge.", fehlercode: "zk-laenge-statt-inhalt" },
        { text: `${v} == reversed(${v})`, hinweis: "reversed liefert keine Zeichenkette, sondern ein anderes Objekt. Der Vergleich ist nie wahr, auch nicht bei „anna“.", fehlercode: "zk-reversed-objekt" },
        { text: `${v}[:2] == ${v}[-2:]`, hinweis: "Das vergleicht den Anfang mit dem Ende, aber nicht rückwärts. Bei „anna“ ist „an“ nicht gleich „na“.", fehlercode: "zk-andere-bedingung" },
        { text: `${v}.count(${v}[0]) > 1`, hinweis: "Das prüft nur, ob das erste Zeichen mehrmals vorkommt. Das sagt nichts über die Reihenfolge der Zeichen.", fehlercode: "zk-andere-bedingung" },
      ],
      4,
      true,
    );
    if (!o) continue;
    return {
      id: Q2_ZK_PALINDROM_BEDINGUNG_ID,
      seed,
      format: "S",
      ...kopf(ORT_ZEICHEN),
      titel: "Palindrom prüfen",
      auftrag: `Welche Bedingung ist genau dann wahr, wenn ${v} ein Palindrom ist?`,
      info: {
        titel: "Rückwärts lesen",
        absaetze: ["Mit [::-1] kehrst du eine Zeichenkette um: Der Schritt -1 geht von hinten nach vorn durch alle Zeichen. Aus „Haus“ wird so „suaH“."],
        anzeige: einzeiler('print("Haus"[::-1])   # suaH'),
      },
      tipps: [
        "Ein Palindrom ist gleich seinem Rückwärts-Wort.",
        "Mit [::-1] bekommst du die umgekehrte Zeichenkette. Überlege, wie du die Zeichenkette mit ihrer umgekehrten Form vergleichen kannst.",
        "Prüfe jede Bedingung mit einem Palindrom und mit einem Wort, das keines ist. Sie muss bei beiden das richtige Ergebnis liefern.",
      ],
      erklaerung: `${v}[::-1] ist ${v} rückwärts. Nur bei einem Palindrom ist beides gleich. Die anderen Bedingungen prüfen etwas anderes oder sind bei manchen Wörtern falsch.`,
      reiz: einzeiler(`${v} = "${beispiel}"`),
      ...o,
    };
  }
}

// ---------------------------------------------------------------------------
// K: Zeichen zählen mit einer Schleife

export const Q2_ZK_ZAEHLEN_ID = "q2-zk-zaehlen";

const ZAEHL_WOERTER = [...new Set([...WOERTER.map((w) => w.toLowerCase()), "kurve", "bildpunkt", "zaehler", "wiederholung", "ausgabe", "eingabe", "ablauf", "tastenfeld", "monitor", "maus"])];

export function q2ZkZaehlen(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const w = z.pick(ZAEHL_WOERTER);
    const art = z.pick(["vokal", "buchstabe"] as const);
    const buchstabe = z.pick([...new Set(w)].filter((c) => !"aeiou".includes(c)));
    const bedingung = art === "vokal" ? 'zeichen in "aeiou"' : `zeichen == "${buchstabe}"`;
    const gilt = (c: string) => (art === "vokal" ? "aeiou".includes(c) : c === buchstabe);
    const treffer = [...w].filter(gilt).length;
    if (treffer < 1 || treffer > w.length - 2) continue;
    let anzahl = 0;
    const zeilen: (readonly KZelle[])[] = [["Start", "-", "0"]];
    for (const c of w) {
      if (gilt(c)) anzahl++;
      zeilen.push([`"${c}"`, jaNein(gilt(c)), zelle(anzahl)]);
    }
    return {
      id: Q2_ZK_ZAEHLEN_ID,
      seed,
      format: "K",
      ...kopf(ORT_ZEICHEN),
      titel: "Zeichen zählen",
      auftrag: "Verfolge die Schleife Zeichen für Zeichen. Trage ein, ob die Bedingung stimmt und wie groß anzahl danach ist.",
      tipps: [
        "Die Schleife nimmt nacheinander jedes Zeichen des Wortes. Das steht in der ersten Spalte.",
        art === "vokal" ? 'Prüfe bei jedem Zeichen, ob es in "aeiou" vorkommt. Das sind die Vokale.' : `Prüfe bei jedem Zeichen, ob es gleich „${buchstabe}“ ist.`,
        "Nur wenn die Bedingung stimmt, wird anzahl um eins größer. Rechne mit dem anzahl aus der Zeile darüber weiter.",
      ],
      erklaerung: `Am Ende hat die Schleife alle Treffer gezählt:\nanzahl = ${treffer}`,
      reiz: code(`wort = "${w}"\nanzahl = 0\nfor zeichen in wort:\n    if ${bedingung}:\n        anzahl = anzahl + 1\nprint(anzahl)`),
      kopf: ["zeichen", "Bedingung stimmt?", "anzahl"],
      zeilen,
      hinweis: "Bei „nein“ bleibt anzahl, wie es in der Zeile darüber war. Bei „ja“ kommt eins dazu.",
    };
  }
}

// ---------------------------------------------------------------------------
// T: Schleife über eine Zeichenkette

export const Q2_ZK_SCHLEIFE_ID = "q2-zk-schleife";

function schleifeZk(seed: number, programm: string, erg: string, tipps: [string, string, string], erklaerung: string): AufgabeT {
  return {
    id: Q2_ZK_SCHLEIFE_ID,
    seed,
    format: "T",
    ...kopf(ORT_ZEICHEN),
    titel: "Eine neue Zeichenkette bauen",
    auftrag: "Was gibt das Programm aus?",
    tipps,
    erklaerung,
    reiz: [code(programm)],
    eingabe: { label: "Ausgabe", platzhalter: "Wort", art: "text" },
    erwartet: [erg],
    hinweis: "Verfolge neu Zeichen für Zeichen. Achte darauf, ob hinten oder vorn angehängt wird.",
  };
}

export function q2ZkSchleife(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const w = z.pick(ZAEHL_WOERTER);
    const art = z.pick(["ohne", "umkehren", "jedes-zweite"] as const);
    if (art === "ohne") {
      const mehrfach = [...new Set(w)].filter((x) => w.split(x).length > 2);
      if (mehrfach.length === 0) continue;
      const c = z.pick(mehrfach);
      const erg = w.split(c).join("");
      return schleifeZk(seed, `wort = "${w}"\nneu = ""\nfor zeichen in wort:\n    if zeichen != "${c}":\n        neu = neu + zeichen\nprint(neu)`, erg, [
        "neu beginnt leer. Die Schleife hängt Zeichen hinten an neu an.",
        `Angehängt wird ein Zeichen nur, wenn es ungleich „${c}“ ist.`,
        "Gehe das Wort von links durch. Schreibe jedes Zeichen auf, das die Bedingung erfüllt, und lass die anderen weg.",
      ], `Alle Zeichen außer „${c}“ werden nacheinander an neu angehängt. Ausgegeben wird ${erg}.`);
    }
    if (art === "umkehren") {
      const erg = [...w].reverse().join("");
      return schleifeZk(seed, `wort = "${w}"\nneu = ""\nfor zeichen in wort:\n    neu = zeichen + neu\nprint(neu)`, erg, [
        "Die Schleife nimmt jedes Zeichen des Wortes von links nach rechts.",
        "Das neue Zeichen wird vorn an neu gesetzt, nicht hinten.",
        "Schreibe nach jedem Zeichen auf, wie neu aussieht. Das neueste Zeichen steht immer ganz links.",
      ], `Jedes Zeichen kommt vorn an neu. Das erste Zeichen wandert dadurch ans Ende, das letzte nach vorn. Heraus kommt das Wort rückwärts: ${erg}.`);
    }
    const erg = [...w].filter((_, i) => i % 2 === 0).join("");
    return schleifeZk(seed, `wort = "${w}"\nneu = ""\nfor i in range(0, len(wort), 2):\n    neu = neu + wort[i]\nprint(neu)`, erg, [
      "range(0, len(wort), 2) zählt in Zweierschritten, beginnend bei 0.",
      "Der Index i nimmt die Werte 0, 2, 4 und so weiter an, solange er kleiner als die Länge ist.",
      "Schreibe die Zeichen an den Indizes 0, 2, 4 und so weiter nacheinander auf.",
    ], `Die Schleife liest die Zeichen an den Indizes 0, 2, 4 und so weiter. Das ergibt ${erg}.`);
  }
}

// ===========================================================================
// q2-3-6 Effizienz

// ---------------------------------------------------------------------------
// T: Operationen in einer einfachen Schleife zählen (Erarbeitung)

export const Q2_AUFWAND_EINFACH_ID = "q2-aufwand-einfach";

export function q2AufwandEinfach(seed: number): AufgabeT {
  const z = zufall(seed);
  const art = z.pick(["mal", "nacheinander", "zweier"] as const);
  const n = z.int(6, 40);
  let programm: string;
  let erg: number;
  let tipp3: string;
  let erklaerung: string;
  if (art === "mal") {
    const k = z.int(1, 4);
    programm = `n = ${n}\nzaehler = 0\nfor i in range(n):\n    zaehler = zaehler + ${k}\nprint(zaehler)`;
    erg = n * k;
    tipp3 = "Die Schleife läuft n-mal und bei jedem Durchlauf kommt eine feste Zahl zu zaehler dazu. Multipliziere beides.";
    erklaerung = `Die Schleife läuft ${n}-mal, und jedes Mal kommt ${k} dazu. Das gibt:\n${n} * ${k} = ${erg}\nDie Zahl der Schritte wächst gleichmäßig mit n. Man sagt: linear, O(n).`;
  } else if (art === "nacheinander") {
    const m = z.int(4, 25);
    programm = `n = ${n}\nm = ${m}\nzaehler = 0\nfor i in range(n):\n    zaehler = zaehler + 1\nfor j in range(m):\n    zaehler = zaehler + 1\nprint(zaehler)`;
    erg = n + m;
    tipp3 = "Die beiden Schleifen laufen nacheinander, nicht ineinander. Jede für sich zählt ihre Durchläufe, am Ende addierst du.";
    erklaerung = `Die erste Schleife läuft ${n}-mal, die zweite ${m}-mal. Nacheinander ausgeführt addieren sich die Schritte:\n${n} + ${m} = ${erg}`;
  } else {
    programm = `n = ${n}\nzaehler = 0\nfor i in range(0, n, 2):\n    zaehler = zaehler + 1\nprint(zaehler)`;
    erg = Math.ceil(n / 2);
    tipp3 = "i nimmt die Werte 0, 2, 4 und so weiter an, solange i kleiner als n ist. Zähle diese Werte.";
    erklaerung = `i läuft in Zweierschritten von 0 an, solange i kleiner als ${n} ist. Das sind ${erg} Durchläufe, also ist zaehler am Ende ${erg}.`;
  }
  return {
    id: Q2_AUFWAND_EINFACH_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUFWAND),
    titel: "Operationen zählen",
    auftrag: "Welche Zahl gibt das Programm aus? Sie zeigt, wie viele Schritte es macht.",
    info: {
      titel: "Aufwand: Operationen zählen",
      absaetze: [
        "Um ein Verfahren zu beurteilen, zählst du seine Operationen, zum Beispiel Vergleiche oder Rechenschritte. Dabei kommt es darauf an, wie die Zahl von der Größe n der Eingabe abhängt.",
        "Eine Schleife, die n-mal läuft, führt ihren Rumpf n-mal aus. Läuft jede Runde gleich viele Schritte, wächst der Aufwand gleichmäßig mit n. Das nennt man linear, kurz O(n).",
      ],
      anzeige: code("n = 5\nzaehler = 0\nfor i in range(n):\n    zaehler = zaehler + 1\nprint(zaehler)   # 5"),
    },
    tipps: [
      "Zähle, wie oft der Schleifenrumpf ausgeführt wird. Dort ändert sich zaehler.",
      "Eine Schleife mit range(n) läuft n-mal. Achte darauf, wie viel bei jedem Durchlauf zu zaehler dazukommt.",
      tipp3,
    ],
    erklaerung,
    reiz: [code(programm)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(erg)],
    hinweis: "Zähle die Durchläufe jeder Schleife und achte darauf, was bei jedem Durchlauf zu zaehler dazukommt.",
  };
}

// ---------------------------------------------------------------------------
// T: geschachtelte Schleifen

export const Q2_AUFWAND_GESCHACHTELT_ID = "q2-aufwand-geschachtelt";

export function q2AufwandGeschachtelt(seed: number): AufgabeT {
  const z = zufall(seed);
  const dreieck = z.next() < 0.35;
  if (!dreieck) {
    const n = z.int(3, 20);
    const m = z.int(3, 20);
    return {
      id: Q2_AUFWAND_GESCHACHTELT_ID,
      seed,
      format: "T",
      ...kopf(ORT_AUFWAND),
      titel: "Schleife in der Schleife",
      auftrag: "Welche Zahl gibt das Programm aus?",
      tipps: [
        "Die innere Schleife läuft bei jedem Durchlauf der äußeren komplett neu ab.",
        "Zähle, wie oft die äußere Schleife läuft und wie oft die innere bei jedem dieser Durchläufe.",
        "Multipliziere die beiden Zahlen. Das ist die Zahl, wie oft die Zeile in der Mitte ausgeführt wird.",
      ],
      erklaerung: `Die äußere Schleife läuft ${n}-mal. Bei jedem Durchlauf läuft die innere ${m}-mal. Zusammen sind das:\n${n} * ${m} = ${n * m}\nBei n = m wächst der Aufwand mit n * n. Das nennt man quadratisch, O(n²).`,
      reiz: [code(`n = ${n}\nm = ${m}\nzaehler = 0\nfor i in range(n):\n    for j in range(m):\n        zaehler = zaehler + 1\nprint(zaehler)`)],
      eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(n * m)],
      hinweis: "Die innere Schleife läuft bei jedem Durchlauf der äußeren von vorn. Multipliziere die Zahlen der Durchläufe.",
    };
  }
  const n = z.int(4, 25);
  const summe = (n * (n - 1)) / 2;
  return {
    id: Q2_AUFWAND_GESCHACHTELT_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUFWAND),
    titel: "Schleife in der Schleife",
    auftrag: "Welche Zahl gibt das Programm aus?",
    tipps: [
      "Die Zahl der Durchläufe der inneren Schleife hängt hier von i ab.",
      "Für i = 0 läuft range(i) null-mal, für i = 1 einmal, und so weiter bis zum letzten i.",
      "Schreibe für jedes i auf, wie oft die innere Schleife läuft, und addiere die Zahlen.",
    ],
    erklaerung: `Die innere Schleife läuft bei i = 0, 1, 2 und so weiter bis ${n - 1} genau i-mal. Zusammen sind das:\n${bereich(0, n - 1).join(" + ")} = ${summe}\nAuch hier wächst der Aufwand quadratisch mit n, denn die Summe ist ungefähr n * n / 2.`,
    reiz: [code(`n = ${n}\nzaehler = 0\nfor i in range(n):\n    for j in range(i):\n        zaehler = zaehler + 1\nprint(zaehler)`)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(summe)],
    hinweis: "Die innere Schleife läuft bei jedem i anders oft. Addiere die Durchläufe aller i.",
  };
}

// ---------------------------------------------------------------------------
// T: Was passiert, wenn n sich verdoppelt?

export const Q2_AUFWAND_VERDOPPELN_ID = "q2-aufwand-verdoppeln";

export function q2AufwandVerdoppeln(seed: number): AufgabeT {
  const z = zufall(seed);
  const art = z.pick(["linear", "linear", "quadratisch", "quadratisch", "konstant", "logarithmisch"] as const);
  let auftrag: string;
  let erg: number;
  let erklaerung: string;
  if (art === "linear") {
    const a = 5 * z.int(2, 40);
    const c = z.pick([1, 2, 3, 4, 5, 10]);
    erg = c * 2 * a;
    auftrag = `Ein Verfahren mit Aufwand O(n) braucht bei n = ${a} genau ${c * a} Schritte. Die Schritte wachsen genau wie n. Wie viele Schritte sind es bei n = ${2 * a}?`;
    erklaerung = `Bei O(n) verdoppelt sich die Zahl der Schritte, wenn n sich verdoppelt:\n${c * a} * 2 = ${erg}`;
  } else if (art === "quadratisch") {
    const a = 5 * z.int(2, 20);
    const c = z.pick([1, 2, 3, 4, 5]);
    erg = c * 4 * a * a;
    auftrag = `Ein Verfahren mit Aufwand O(n²) braucht bei n = ${a} genau ${c * a * a} Schritte. Die Schritte wachsen genau wie n². Wie viele Schritte sind es bei n = ${2 * a}?`;
    erklaerung = `Bei O(n²) wird die Zahl der Schritte viermal so groß, wenn n sich verdoppelt, denn (2n)² ist 4 * n²:\n${c * a * a} * 4 = ${erg}`;
  } else if (art === "logarithmisch") {
    const k = z.int(3, 12);
    erg = k + 1;
    auftrag = `Ein Verfahren mit Aufwand O(log n) braucht bei n = ${2 ** k} genau ${k} Schritte. Die Schritte wachsen genau wie log n. Wie viele Schritte sind es bei n = ${2 ** (k + 1)}?`;
    erklaerung = `Bei O(log n) kostet jede Verdopplung von n nur einen Schritt mehr:\n${k} + 1 = ${erg}`;
  } else {
    const a = 10 * z.int(1, 100);
    const c = z.int(3, 9);
    erg = c;
    auftrag = `Ein Verfahren mit Aufwand O(1) braucht bei n = ${a} genau ${c} Schritte. Wie viele Schritte sind es bei n = ${2 * a}?`;
    erklaerung = `Bei O(1) hängt die Zahl der Schritte gar nicht von n ab. Es bleiben ${c} Schritte.`;
  }
  const tipps: Record<typeof art, [string, string, string]> = {
    linear: ["Die Aufwandsklasse sagt dir, wie die Schritte mit n wachsen.", "Bei O(n) wächst die Zahl der Schritte im gleichen Verhältnis wie n.", "n wird doppelt so groß, also wird auch die Zahl der Schritte doppelt so groß."],
    quadratisch: ["Die Aufwandsklasse sagt dir, wie die Schritte mit n wachsen.", "Bei O(n²) steht n zum Quadrat in der Formel. Aus n wird 2n, aus n² wird (2n)².", "Das Quadrat von 2n ist 4 mal das Quadrat von n. Die Zahl der Schritte wird entsprechend größer."],
    logarithmisch: ["Die Aufwandsklasse sagt dir, wie die Schritte mit n wachsen.", "O(log n) bedeutet: Jede Verdopplung von n kostet nur wenige Schritte mehr.", "Genau eine Verdopplung von n kostet bei O(log n) einen weiteren Schritt."],
    konstant: ["Die Aufwandsklasse sagt dir, wie die Schritte mit n wachsen.", "O(1) heißt: Die Zahl der Schritte hängt nicht von n ab.", "Egal, wie groß n wird, die Zahl der Schritte bleibt gleich."],
  };
  return {
    id: Q2_AUFWAND_VERDOPPELN_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUFWAND),
    titel: "n wird doppelt so groß",
    auftrag,
    info: {
      titel: "Wie wächst der Aufwand?",
      absaetze: ["Der Aufwand eines Verfahrens zeigt, wie die Zahl der Schritte mit n wächst. Ob n zehn oder tausend ist, bestimmt, welches Verfahren sich lohnt. Besonders gut siehst du den Unterschied, wenn n doppelt so groß wird."],
      anzeige: {
        art: "tabelle",
        kopf: ["Aufwand", "Wenn n doppelt so groß wird"],
        zeilen: [
          ["O(1)", "gleich viele Schritte"],
          ["O(log n)", "ein Schritt mehr"],
          ["O(n)", "doppelt so viele Schritte"],
          ["O(n²)", "viermal so viele Schritte"],
        ],
      },
    },
    tipps: tipps[art],
    erklaerung,
    reiz: [wort(`Aufwand ${{ linear: "O(n)", quadratisch: "O(n²)", logarithmisch: "O(log n)", konstant: "O(1)" }[art]}`)],
    eingabe: { label: "Schritte", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(erg)],
    hinweis: "Überlege, wie sich die Zahl der Schritte ändert, wenn n genau doppelt so groß wird, und rechne mit der gegebenen Zahl weiter.",
  };
}

// ---------------------------------------------------------------------------
// S: Welches Verfahren wächst wie?

export const Q2_AUFWAND_WACHSTUM_ID = "q2-aufwand-wachstum";

type Klasse = "linear" | "quadratisch" | "logarithmisch";
const KLASSEN_NAME: Record<Klasse, string> = { linear: "O(n)", quadratisch: "O(n²)", logarithmisch: "O(log n)" };

export function q2AufwandWachstum(seed: number): AufgabeS {
  const z = zufall(seed);
  const k0 = z.int(3, 5);
  const ns = [2 ** k0, 2 ** (k0 + 1), 2 ** (k0 + 2)];
  const klassen = z.mischen<Klasse>(["linear", "quadratisch", "logarithmisch"]);
  const koeff: Record<Klasse, number> = { linear: z.pick([1, 2, 5, 10]), quadratisch: z.pick([1, 2, 3]), logarithmisch: z.pick([1, 2, 3]) };
  const wert = (k: Klasse, n: number): number => (k === "linear" ? koeff[k] * n : k === "quadratisch" ? koeff[k] * n * n : koeff[k] * Math.log2(n));
  const namen = ["A", "B", "C"];
  const gesucht = z.pick(klassen);
  const richtigIndex = klassen.indexOf(gesucht);
  const beschreibung: Record<Klasse, string> = {
    linear: "wächst linear: Wird n doppelt so groß, werden auch die Schritte doppelt so viele.",
    quadratisch: "wächst quadratisch: Wird n doppelt so groß, werden die Schritte viermal so viele.",
    logarithmisch: "wächst logarithmisch: Wird n doppelt so groß, kommt nur eine kleine gleichbleibende Zahl von Schritten dazu.",
  };
  const falsche: Falsch[] = klassen
    .map((k, i) => ({ k, i }))
    .filter(({ i }) => i !== richtigIndex)
    .map(({ k, i }) => ({
      text: `Verfahren ${namen[i]}`,
      hinweis: `Verfahren ${namen[i]} ${beschreibung[k]} Das passt nicht zu ${KLASSEN_NAME[gesucht]}.`,
      fehlercode: { linear: "aufwand-linear-gewaehlt", quadratisch: "aufwand-quadratisch-gewaehlt", logarithmisch: "aufwand-log-gewaehlt" }[k],
    }));
  const o = waehle(z, `Verfahren ${namen[richtigIndex]}`, falsche, 3, false)!;
  return {
    id: Q2_AUFWAND_WACHSTUM_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFWAND),
    titel: "Welches Verfahren wächst wie?",
    auftrag: `Die Tabelle zeigt, wie viele Schritte drei Verfahren für n brauchen. Welches hat den Aufwand ${KLASSEN_NAME[gesucht]}?`,
    tipps: [
      "Schau dir an, was in jeder Spalte passiert, wenn n von einer Zeile zur nächsten doppelt so groß wird.",
      "Bei O(n) werden die Schritte doppelt so viele, bei O(n²) viermal so viele. Bei O(log n) kommt bei jeder Verdopplung dieselbe kleine Zahl dazu.",
      "Teile für jede Spalte den Wert einer Zeile durch den Wert der Zeile darüber. Das Verhältnis verrät die Klasse.",
    ],
    erklaerung: `${klassen.map((k, i) => `Verfahren ${namen[i]} ${beschreibung[k]}`).join(" ")} Gesucht war ${KLASSEN_NAME[gesucht]}: Das ist Verfahren ${namen[richtigIndex]}.`,
    reiz: { art: "tabelle", kopf: ["n", ...namen.map((x) => `Verfahren ${x}`)], zeilen: ns.map((n) => [String(n), ...klassen.map((k) => String(wert(k, n)))]) },
    ...o,
  };
}

// ---------------------------------------------------------------------------
// T: Wie oft lässt sich halbieren?

export const Q2_AUFWAND_HALBIEREN_ID = "q2-aufwand-halbieren";

export function q2AufwandHalbieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(20, 3000);
  const schritte = Math.floor(Math.log2(n));
  return {
    id: Q2_AUFWAND_HALBIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUFWAND),
    titel: "Wie oft halbieren?",
    auftrag: "Welche Zahl gibt das Programm aus? So viele Halbierungen braucht eine binäre Suche höchstens, bis ein Eintrag bleibt.",
    tipps: [
      "Die Schleife halbiert n und zählt jede Halbierung. // rundet ab.",
      "Mache die Rechnung Schritt für Schritt: n durch 2 teilen, abrunden, mitzählen, bis n nur noch 1 ist.",
      "Du musst nicht alles ausrechnen. Welche größte Zweierpotenz (2, 4, 8, 16, 32 und so weiter) ist nicht größer als n? Zähle die Halbierungen, bis du bei 1 bist, und vergleiche.",
    ],
    erklaerung: `Mit jeder Halbierung wird n etwa halb so groß. Bis 1 erreicht ist, braucht das ${schritte} Schritte. Das ist die größte Zahl k, für die 2^k nicht größer als ${n} ist. Eine Liste mit ${n} Einträgen braucht für die binäre Suche also nur ungefähr ${schritte} Schritte, eine lineare Suche würde bis zu ${n} brauchen.`,
    reiz: [code(`n = ${n}\nschritte = 0\nwhile n > 1:\n    n = n // 2\n    schritte = schritte + 1\nprint(schritte)`)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(schritte)],
    hinweis: "Halbiere n immer wieder und runde ab. Zähle jede Halbierung, bis n gleich 1 ist.",
  };
}

// ---------------------------------------------------------------------------
// O: Verfahren nach Effizienz ordnen

export const Q2_AUFWAND_ORDNEN_ID = "q2-aufwand-ordnen";

/** Je Aufwandsklasse (O(1), O(log n), O(n), O(n²)) mögliche Verfahren */
const VERFAHREN_KLASSEN: readonly (readonly string[])[] = [
  ["Wert an einem Index lesen: liste[i]", "Länge der Liste abfragen: len(liste)", "Oberstes Element des Stapels ansehen: stapel[-1]", "Einen Wert hinten anhängen: liste.append(x)", "Letzten Wert lesen: liste[-1]"],
  ["Binäre Suche in einer sortierten Liste", "Eine Zahl so lange halbieren, bis 1 erreicht ist", "Eine Zahl in Binärziffern zerlegen (wiederholt durch 2 teilen)"],
  ["Lineare Suche in einer Liste", "Den größten Wert einer Liste suchen", "Alle Werte einer Liste addieren", "Alle Werte einer Liste einmal ausgeben", "Alle Werte einer Liste kopieren"],
  ["Bubblesort", "Selectionsort", "Insertionsort im ungünstigen Fall", "Alle Paare einer Liste miteinander vergleichen", "Eine Tabelle mit n Zeilen und n Spalten ausgeben"],
];

export function q2AufwandOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const richtig = VERFAHREN_KLASSEN.map((klasse) => z.pick(klasse));
  let gemischt = z.mischen(richtig);
  while (gemischt.every((t, i) => t === richtig[i])) gemischt = z.mischen(richtig);
  const karten = gemischt.map((text, i) => ({ id: `k${i}`, anzeige: wort(text) }));
  const idVon = (text: string) => karten.find((k) => k.anzeige.art === "text" && k.anzeige.text === text)!.id;
  return {
    id: Q2_AUFWAND_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_AUFWAND),
    titel: "Verfahren nach Aufwand ordnen",
    auftrag: "Ordne die Verfahren für eine große Liste: das mit dem geringsten Aufwand zuerst.",
    tipps: [
      "Frage bei jedem Verfahren: Wie viele Schritte braucht es, wenn die Liste sehr lang wird?",
      "Die Reihenfolge von klein nach groß ist O(1), O(log n), O(n), O(n²).",
      "Ein einzelner Zugriff braucht immer gleich viele Schritte. Nach dem Zugriff wächst das Halbieren am langsamsten. Ein Verfahren, das alle Werte genau einmal ansieht, ist linear. Eine Schleife in der Schleife über alle Werte ist quadratisch.",
    ],
    erklaerung: `${richtig[0]} braucht O(1), ${richtig[1].replace(/^./, (c) => c.toLowerCase())} braucht O(log n), ${richtig[2].replace(/^./, (c) => c.toLowerCase())} braucht O(n) und ${richtig[3].replace(/^./, (c) => c.toLowerCase())} braucht O(n²).`,
    karten,
    loesung: richtig.map(idVon),
    markeAnfang: "geringster Aufwand",
    markeEnde: "größter Aufwand",
    hinweis: "Frage bei jedem Verfahren: Wie viele Schritte kommen dazu, wenn die Liste doppelt so lang ist?",
  };
}

// ---------------------------------------------------------------------------
// T: Speicherbedarf

export const Q2_AUFWAND_SPEICHER_ID = "q2-aufwand-speicher";

export function q2AufwandSpeicher(seed: number): AufgabeT {
  const z = zufall(seed);
  const zeilen = z.int(3, 12);
  const spalten = z.int(4, 16);
  const b = z.pick([1, 2, 4, 8]);
  return {
    id: Q2_AUFWAND_SPEICHER_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUFWAND),
    titel: "Speicherbedarf einer Tabelle",
    auftrag: `Eine Zahl in m braucht ${b} Byte Speicher. Wie viele Byte belegen alle Zahlen von m zusammen?`,
    tipps: [
      "Der Speicherbedarf hängt davon ab, wie viele Zahlen in m stehen.",
      "m ist eine Liste von Zeilen. Jede Zeile ist eine Liste mit mehreren Zahlen. Bestimme zuerst die Zahl der Zeilen und die Zahl der Zahlen in einer Zeile.",
      "Die Zahl der Zahlen ist die Zahl der Zeilen mal die Zahl der Spalten. Multipliziere sie dann mit dem Speicher je Zahl.",
    ],
    erklaerung: `m hat ${zeilen} Zeilen mit je ${spalten} Zahlen. Das sind ${zeilen * spalten} Zahlen mit je ${b} Byte:\n${zeilen} * ${spalten} * ${b} = ${zeilen * spalten * b}\nDer Speicher wächst mit der Zahl der Einträge, bei Tabellen also mit Zeilen mal Spalten.`,
    reiz: [code(`zeilen = ${zeilen}\nspalten = ${spalten}\nm = [[0] * spalten for _ in range(zeilen)]`)],
    eingabe: { label: "Byte", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(zeilen * spalten * b)],
    hinweis: "Zähle zuerst alle Zahlen der Tabelle (Zeilen mal Spalten) und multipliziere dann mit den Byte je Zahl.",
  };
}

// ---------------------------------------------------------------------------
// Katalog

export const Q2_3_EINTRAEGE: readonly Katalogeintrag[] = [
  // q2-3-1 Reihungen
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_INDEX_ID, format: "S", titel: "Welcher Wert steht am Index?", generator: q2ReihungIndex }),
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_NEGATIV_ID, format: "T", titel: "Von hinten zählen", generator: q2ReihungNegativ }),
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_INDEX_VON_ID, format: "S", titel: "Welchen Index hat der Wert?", generator: q2ReihungIndexVon }),
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_OPERATIONEN_ID, format: "S", titel: "Was gibt print aus?", generator: q2ReihungOperationen }),
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_ZWEID_ID, format: "T", titel: "Zeile und Spalte", generator: q2ReihungZweid }),
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_SCHLEIFE_ID, format: "K", titel: "Eine Liste durchlaufen", generator: q2ReihungSchleife }),
  eintrag(ORT_REIHUNG, { id: Q2_REIHUNG_SUMME_ID, format: "T", titel: "Schleife über eine Tabelle", generator: q2ReihungSumme }),
  // q2-3-2 Suchen
  eintrag(ORT_SUCHE, { id: Q2_SUCHE_LINEAR_SCHRITTE_ID, format: "T", titel: "Vergleiche bei der linearen Suche", generator: q2SucheLinearSchritte }),
  eintrag(ORT_SUCHE, { id: Q2_SUCHE_LINEAR_CODE_ID, format: "T", titel: "Was liefert die Suche?", generator: q2SucheLinearCode }),
  eintrag(ORT_SUCHE, { id: Q2_SUCHE_BINAER_ERSTE_ID, format: "S", titel: "Die Mitte prüfen", generator: q2SucheBinaerErste }),
  eintrag(ORT_SUCHE, { id: Q2_SUCHE_BINAER_GEORDNET_ID, format: "S", titel: "Wann geht die binäre Suche?", generator: q2SucheBinaerGeordnet }),
  eintrag(ORT_SUCHE, { id: Q2_SUCHE_BINAER_SCHRITTE_ID, format: "T", titel: "Schritte der binären Suche", generator: q2SucheBinaerSchritte }),
  eintrag(ORT_SUCHE, { id: Q2_SUCHE_BINAER_FOLGE_ID, format: "K", titel: "Die geprüften Mitten", generator: q2SucheBinaerFolge }),
  // q2-3-3 Sortierverfahren
  eintrag(ORT_SORT, { id: Q2_SORT_BUBBLE_DURCHLAUF_ID, format: "S", titel: "Ein Durchlauf Bubblesort", generator: q2SortBubbleDurchlauf }),
  eintrag(ORT_SORT, { id: Q2_SORT_SELECTION_SCHRITT_ID, format: "S", titel: "Selectionsort Schritt für Schritt", generator: q2SortSelectionSchritt }),
  eintrag(ORT_SORT, { id: Q2_SORT_INSERTION_SCHRITT_ID, format: "S", titel: "Insertionsort: Wert einfügen", generator: q2SortInsertionSchritt }),
  eintrag(ORT_SORT, { id: Q2_SORT_BUBBLE_TRACE_ID, format: "K", titel: "Bubblesort Durchlauf für Durchlauf", generator: q2SortBubbleTrace }),
  eintrag(ORT_SORT, { id: Q2_SORT_VERFAHREN_ERKENNEN_ID, format: "S", titel: "Welches Verfahren ist das?", generator: q2SortVerfahrenErkennen }),
  eintrag(ORT_SORT, { id: Q2_SORT_VERTAUSCHUNGEN_ID, format: "T", titel: "Vertauschungen zählen", generator: q2SortVertauschungen }),
  eintrag(ORT_SORT, { id: Q2_SORT_VERGLEICHE_ID, format: "T", titel: "Vergleiche bei Selectionsort", generator: q2SortVergleiche }),
  // q2-3-4 Stapel und Schlange
  eintrag(ORT_STAPEL, { id: Q2_STAPEL_ERARBEITUNG_ID, format: "S", titel: "Was kommt vom Stapel?", generator: q2StapelErarbeitung }),
  eintrag(ORT_STAPEL, { id: Q2_SCHLANGE_ERARBEITUNG_ID, format: "S", titel: "Wer ist in der Schlange dran?", generator: q2SchlangeErarbeitung }),
  eintrag(ORT_STAPEL, { id: Q2_STAPEL_INHALT_ID, format: "K", titel: "Der Stapel nach jeder Operation", generator: q2StapelInhalt }),
  eintrag(ORT_STAPEL, { id: Q2_SCHLANGE_INHALT_ID, format: "K", titel: "Die Schlange nach jeder Operation", generator: q2SchlangeInhalt }),
  eintrag(ORT_STAPEL, { id: Q2_STAPEL_ANWENDUNG_ID, format: "S", titel: "Stapel oder Schlange?", generator: q2StapelSchlangeAnwendung }),
  eintrag(ORT_STAPEL, { id: Q2_KLAMMERN_PRUEFEN_ID, format: "S", titel: "Richtig geklammert?", generator: q2KlammernPruefen }),
  eintrag(ORT_STAPEL, { id: Q2_KLAMMERN_HOEHE_ID, format: "T", titel: "Die Höhe des Klammerstapels", generator: q2KlammernHoehe }),
  // q2-3-5 Zeichenketten
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_LAENGE_INDEX_ID, format: "T", titel: "Länge und Zeichen", generator: q2ZkLaengeIndex }),
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_SLICING_ID, format: "S", titel: "Ausschnitte aus Zeichenketten", generator: q2ZkSlicing }),
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_METHODEN_ID, format: "T", titel: "Zeichenkettenmethoden", generator: q2ZkMethoden }),
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_PALINDROM_ID, format: "S", titel: "Welche Wörter sind Palindrome?", generator: q2ZkPalindrom }),
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_PALINDROM_BEDINGUNG_ID, format: "S", titel: "Palindrom prüfen", generator: q2ZkPalindromBedingung }),
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_ZAEHLEN_ID, format: "K", titel: "Zeichen zählen", generator: q2ZkZaehlen }),
  eintrag(ORT_ZEICHEN, { id: Q2_ZK_SCHLEIFE_ID, format: "T", titel: "Eine neue Zeichenkette bauen", generator: q2ZkSchleife }),
  // q2-3-6 Effizienz
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_EINFACH_ID, format: "T", titel: "Operationen zählen", generator: q2AufwandEinfach }),
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_GESCHACHTELT_ID, format: "T", titel: "Schleife in der Schleife", generator: q2AufwandGeschachtelt }),
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_VERDOPPELN_ID, format: "T", titel: "n wird doppelt so groß", generator: q2AufwandVerdoppeln }),
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_WACHSTUM_ID, format: "S", titel: "Welches Verfahren wächst wie?", generator: q2AufwandWachstum }),
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_HALBIEREN_ID, format: "T", titel: "Wie oft halbieren?", generator: q2AufwandHalbieren }),
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_ORDNEN_ID, format: "O", titel: "Verfahren nach Aufwand ordnen", generator: q2AufwandOrdnen }),
  eintrag(ORT_AUFWAND, { id: Q2_AUFWAND_SPEICHER_ID, format: "T", titel: "Speicherbedarf einer Tabelle", generator: q2AufwandSpeicher }),
];
