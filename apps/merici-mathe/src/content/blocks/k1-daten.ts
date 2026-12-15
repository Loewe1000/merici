// Kapitel 1.1 Daten erheben und auswerten + Streifzug Befragungen (Format v2, eingebettete Lücken).
import type { BlockDef, Content, Inline, Level, Mistake, Rng, Task } from "../types";
import {
  capitalize, choice, composition, fmt, multiChoice, NAMES, pick, randInt, sample, shuffle, sum, text,
} from "./util-k1a";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { barW, dflt, fill, L, mk, numW, safe, selW, stepW, withChoice, type Detail, type Hint } from "./erkl-k1a";
import type { WorkedLine } from "../types";

type Draft = Omit<Task, "blockId" | "level" | "key">;
const CLASS_SIZE = 31;

// ---------------------------------------------------------------------------
// Kontexte

interface Survey {
  title: string;
  /** Beschriftung (Tabelle, Säule, Strichliste) */
  labels: string[];
  /** alle Beschriftungen immer zeigen (z. B. alle vier Jahreszeiten, wenn alle Kinder befragt sind) */
  complete?: boolean;
  /** wie die Anzahl heißt, z. B. „Kinder“ */
  unit: string;
  /** Spaltenkopf der Merkmale */
  head: string;
  most: string;
  least: string;
}

const kinder = { unit: "Kinder" };

// 5a (31 Kinder) – mindestens 4 Merkmale, viele mit 6
const CLASS: Survey[] = [
  { ...kinder, title: "Lieblingstiere der 5a", labels: ["Hund", "Katze", "Pferd", "Hase", "Vogel", "Fisch"], head: "Tier", most: "Welches Tier wurde am häufigsten gewählt?", least: "Welches Tier wurde am seltensten gewählt?" },
  { ...kinder, title: "Geburtstage der 5a nach Jahreszeiten", complete: true, labels: ["Frühling", "Sommer", "Herbst", "Winter"], head: "Jahreszeit", most: "In welcher Jahreszeit haben die meisten Kinder Geburtstag?", least: "In welcher Jahreszeit haben die wenigsten Kinder Geburtstag?" },
  { ...kinder, title: "Schulweg der 5a", labels: ["zu Fuß", "Fahrrad", "Bus", "Auto", "Roller"], head: "Schulweg", most: "Wie kommen die meisten Kinder zur Schule?", least: "Wie kommen die wenigsten Kinder zur Schule?" },
  { ...kinder, title: "Lieblingssport der 5a", labels: ["Fußball", "Schwimmen", "Turnen", "Reiten", "Tanzen", "Handball"], head: "Sport", most: "Welcher Sport wurde am häufigsten gewählt?", least: "Welcher Sport wurde am seltensten gewählt?" },
  { ...kinder, title: "Lieblingsfach der 5a", labels: ["Mathe", "Deutsch", "Sport", "Kunst", "Musik", "Englisch"], head: "Fach", most: "Welches Fach wurde am häufigsten gewählt?", least: "Welches Fach wurde am seltensten gewählt?" },
  { ...kinder, title: "Haustiere der 5a", labels: ["Hund", "Katze", "Kaninchen", "Fische", "keins"], head: "Haustier", most: "Welche Antwort wurde am häufigsten gegeben?", least: "Welche Antwort wurde am seltensten gegeben?" },
  { ...kinder, title: "Lieblingseis der 5a", labels: ["Schoko", "Vanille", "Erdbeere", "Zitrone", "Nuss", "Mango"], head: "Eissorte", most: "Welche Eissorte wurde am häufigsten gewählt?", least: "Welche Eissorte wurde am seltensten gewählt?" },
  { ...kinder, title: "Pausenspiele der 5a", labels: ["Fangen", "Fußball", "Tischtennis", "Seilspringen", "Basketball", "Verstecken"], head: "Spiel", most: "Welches Pausenspiel ist am beliebtesten?", least: "Welches Pausenspiel wurde am seltensten gewählt?" },
  { ...kinder, title: "Lieblingsfarben der 5a", labels: ["rot", "blau", "grün", "gelb", "lila", "orange"], head: "Farbe", most: "Welche Farbe wurde am häufigsten gewählt?", least: "Welche Farbe wurde am seltensten gewählt?" },
  { ...kinder, title: "Lieblingsobst der 5a", labels: ["Apfel", "Banane", "Erdbeere", "Kiwi", "Traube", "Birne"], head: "Obst", most: "Welches Obst wurde am häufigsten gewählt?", least: "Welches Obst wurde am seltensten gewählt?" },
];

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

// Jahrgang/Schule (Anzahlen bis etwa 70)
const SCHOOL: Survey[] = [
  { ...kinder, title: "Schulweg im 5. Jahrgang", labels: ["zu Fuß", "Fahrrad", "Bus", "Auto", "Roller"], head: "Schulweg", most: "Wie kommen die meisten Kinder zur Schule?", least: "Wie kommen die wenigsten Kinder zur Schule?" },
  { title: "Ausgeliehene Bücher in der Schulbücherei", labels: WEEKDAYS.slice(0, 5), unit: "Bücher", head: "Tag", most: "An welchem Tag wurden die meisten Bücher ausgeliehen?", least: "An welchem Tag wurden die wenigsten Bücher ausgeliehen?" },
  { ...kinder, title: "Anmeldungen für die AGs", labels: ["Chor", "Theater", "Robotik", "Fußball", "Kunst", "Schach"], head: "AG", most: "Welche AG hat die meisten Anmeldungen?", least: "Welche AG hat die wenigsten Anmeldungen?" },
  { ...kinder, title: "Wunschziele für die Klassenfahrt", labels: ["Harz", "Nordsee", "Heide", "Hamburg", "Bremen"], head: "Ziel", most: "Welches Ziel wünschen sich die meisten?", least: "Welches Ziel wünschen sich die wenigsten?" },
  { title: "Verkaufte Essen in der Mensa", labels: WEEKDAYS.slice(0, 5), unit: "Essen", head: "Tag", most: "An welchem Tag wurden die meisten Essen verkauft?", least: "An welchem Tag wurden die wenigsten Essen verkauft?" },
  { title: "Verkauf am Pausenkiosk", labels: ["Brezel", "Apfel", "Riegel", "Kakao", "Wasser", "Brötchen"], unit: "Stück", head: "Ware", most: "Was wurde am häufigsten verkauft?", least: "Was wurde am seltensten verkauft?" },
  { title: "Gelesene Bücher im Lesewettbewerb", labels: ["5a", "5b", "5c", "5d", "5e", "5f"], unit: "Bücher", head: "Klasse", most: "Welche Klasse hat die meisten Bücher gelesen?", least: "Welche Klasse hat die wenigsten Bücher gelesen?" },
  { unit: "Anmeldungen", title: "Anmeldungen beim Sportfest", labels: ["Sprint", "Weitsprung", "Wurf", "Staffel", "Ausdauer", "Hochsprung"], head: "Disziplin", most: "Welche Disziplin hat die meisten Anmeldungen?", least: "Welche Disziplin hat die wenigsten Anmeldungen?" },
];

// große Anzahlen (Hunderte)
const BIG: Survey[] = [
  { title: "Besucher im Freibad", labels: WEEKDAYS, unit: "Besucher", head: "Tag", most: "An welchem Tag kamen die meisten Besucher?", least: "An welchem Tag kamen die wenigsten Besucher?" },
  { title: "Verkaufte Brötchen in der Bäckerei", labels: WEEKDAYS.slice(0, 6), unit: "Brötchen", head: "Tag", most: "An welchem Tag wurden die meisten Brötchen verkauft?", least: "An welchem Tag wurden die wenigsten Brötchen verkauft?" },
  { title: "Besucher im Tierpark", labels: ["Jan", "Feb", "Mär", "Apr", "Mai"], unit: "Besucher", head: "Monat", most: "In welchem Monat kamen die meisten Besucher?", least: "In welchem Monat kamen die wenigsten Besucher?" },
  { title: "Besucher der Stadtbücherei", labels: ["Jun", "Jul", "Aug", "Sep", "Okt"], unit: "Besucher", head: "Monat", most: "In welchem Monat kamen die meisten Besucher?", least: "In welchem Monat kamen die wenigsten Besucher?" },
  { title: "Radfahrer an der Zählstelle", labels: WEEKDAYS, unit: "Radfahrer", head: "Tag", most: "An welchem Tag wurden die meisten Radfahrer gezählt?", least: "An welchem Tag wurden die wenigsten Radfahrer gezählt?" },
  { title: "Fahrgäste im Bus der Linie 7", labels: WEEKDAYS.slice(0, 5), unit: "Fahrgäste", head: "Tag", most: "An welchem Tag fuhren die meisten Fahrgäste mit?", least: "An welchem Tag fuhren die wenigsten Fahrgäste mit?" },
  { title: "Verkaufte Kinokarten", labels: ["Woche 1", "Woche 2", "Woche 3", "Woche 4"], unit: "Karten", head: "Woche", most: "In welcher Woche wurden die meisten Karten verkauft?", least: "In welcher Woche wurden die wenigsten Karten verkauft?" },
  { title: "Zuschauer bei den Handballspielen", labels: ["Spiel 1", "Spiel 2", "Spiel 3", "Spiel 4", "Spiel 5"], unit: "Zuschauer", head: "Spiel", most: "Zu welchem Spiel kamen die meisten Zuschauer?", least: "Zu welchem Spiel kamen die wenigsten Zuschauer?" },
];

/** Urlisten mit Zahlenwerten (Stufe 3) und Fragen „weniger als …“ */
interface NumericSurvey {
  title: string;
  values: number[];
  unit: string;
  head: string;
  label: (v: number) => string;
  describe: (kind: "lt" | "gt" | "range", a: number, b?: number) => string;
}

const NUMERIC: NumericSurvey[] = [
  {
    title: "Geschwister der Kinder in der 5a", values: [0, 1, 2, 3, 4], unit: "Kinder", head: "Geschwister", label: (v) => String(v),
    describe: (k, a, b) => (k === "range" ? `Kinder mit ${a} bis ${b} Geschwistern` : `Kinder mit ${k === "lt" ? "weniger" : "mehr"} als ${a} Geschwister${a === 1 ? "kind" : "n"}`),
  },
  {
    title: "Haustiere der Kinder in der 5a", values: [0, 1, 2, 3], unit: "Kinder", head: "Haustiere", label: (v) => String(v),
    describe: (k, a, b) => (k === "range" ? `Kinder mit ${a} bis ${b} Haustieren` : `Kinder mit ${k === "lt" ? "weniger" : "mehr"} als ${a} Haustier${a === 1 ? "" : "en"}`),
  },
  {
    title: "Gelesene Bücher in den Ferien", values: [0, 1, 2, 3, 4, 5], unit: "Kinder", head: "Bücher", label: (v) => String(v),
    describe: (k, a, b) => (k === "range" ? `Kinder, die ${a} bis ${b} Bücher gelesen haben` : `Kinder, die ${k === "lt" ? "weniger" : "mehr"} als ${a} ${a === 1 ? "Buch" : "Bücher"} gelesen haben`),
  },
  {
    title: "Tore der Fußball-AG pro Spiel", values: [0, 1, 2, 3, 4], unit: "Spiele", head: "Tore", label: (v) => String(v),
    describe: (k, a, b) => (k === "range" ? `Spiele mit ${a} bis ${b} Toren` : `Spiele mit ${k === "lt" ? "weniger" : "mehr"} als ${a} Tor${a === 1 ? "" : "en"}`),
  },
  {
    title: "Schuhgrößen in der 5a", values: [34, 35, 36, 37, 38], unit: "Kinder", head: "Größe", label: (v) => String(v),
    describe: (k, a, b) => (k === "range" ? `Kinder mit Schuhgröße ${a} bis ${b}` : `Kinder mit einer Schuhgröße ${k === "lt" ? "kleiner" : "größer"} als ${a}`),
  },
  {
    title: "Alter der Kinder im Schwimmkurs", values: [8, 9, 10, 11, 12], unit: "Kinder", head: "Alter", label: (v) => `${v} Jahre`,
    describe: (k, a, b) => (k === "range" ? `Kinder, die ${a} bis ${b} Jahre alt sind` : `Kinder, die ${k === "lt" ? "jünger" : "älter"} als ${a} Jahre sind`),
  },
  {
    title: "Schlaf in der Nacht (Stunden)", values: [8, 9, 10, 11], unit: "Kinder", head: "Stunden", label: (v) => `${v} h`,
    describe: (k, a, b) => (k === "range" ? `Kinder, die ${a} bis ${b} Stunden schlafen` : `Kinder, die ${k === "lt" ? "weniger" : "mehr"} als ${a} Stunden schlafen`),
  },
  {
    title: "Augenzahlen beim Würfeln", values: [1, 2, 3, 4, 5, 6], unit: "Würfe", head: "Augenzahl", label: (v) => String(v),
    describe: (k, a, b) => (k === "range" ? `Würfe mit ${a} bis ${b} Augen` : `Würfe mit ${k === "lt" ? "weniger" : "mehr"} als ${a} Augen`),
  },
];

// ---------------------------------------------------------------------------
// Daten erzeugen

interface Data {
  survey: Survey;
  labels: string[];
  values: number[];
}

/** Passt der Zusammenhang zu k Merkmalen? (Vollständige Beschriftungen wie alle vier Jahreszeiten nur mit genau k.) */
const fits = (item: Survey, k: number) => (item.complete ? item.labels.length === k : item.labels.length >= k);

function chooseLabels(rng: Rng, survey: Survey, count: number): string[] {
  if (survey.complete) return survey.labels;
  const indices = sample(rng, survey.labels.map((_, i) => i), Math.min(count, survey.labels.length)).sort((a, b) => a - b);
  return indices.map((i) => survey.labels[i]);
}

/** Klasse 5a: 31 Kinder auf k Merkmale verteilt */
function classData(rng: Rng, k: number, distinct = false): Data {
  const survey = pick(rng, CLASS.filter((item) => fits(item, k)));
  const labels = chooseLabels(rng, survey, k);
  const min = k <= 4 ? 3 : 2;
  const max = k <= 3 ? 15 : 12;
  return { survey, labels, values: composition(rng, CLASS_SIZE, labels.length, min, max, distinct) };
}

/** Jahrgang/Schule: Werte im Raster `unit` zwischen lo und hi */
function schoolData(rng: Rng, k: number, lo: number, hi: number, unit = 1): Data {
  const survey = pick(rng, SCHOOL.filter((item) => fits(item, k)));
  const labels = chooseLabels(rng, survey, k);
  let values: number[] = [];
  for (let i = 0; i < 50; i++) {
    values = labels.map(() => unit * randInt(rng, Math.ceil(lo / unit), Math.floor(hi / unit)));
    if (new Set(values).size === values.length) break;
  }
  return { survey, labels, values };
}

function bigData(rng: Rng, unit: number, lo: number, hi: number): Data {
  const survey = pick(rng, BIG);
  let values: number[] = [];
  for (let i = 0; i < 50; i++) {
    values = survey.labels.map(() => unit * randInt(rng, Math.ceil(lo / unit), Math.floor(hi / unit)));
    if (new Set(values).size === values.length) break;
  }
  return { survey, labels: survey.labels, values };
}

const tallyText = (n: number) => {
  const b = Math.floor(n / 5);
  const r = n % 5;
  return b ? `${b} · 5${r ? " + " + r : ""} = ${n}` : `${n}`;
};

// ---------------------------------------------------------------------------
// Erklär-Bausteine (ohne Zufall)

const BUNDLE_RULE = "Ein Bündel aus vier Strichen und einem Querstrich steht für 5. Zähle zuerst die Bündel in Fünferschritten (5, 10, 15, …), dann die einzelnen Striche dazu.";
const BUNDLE_SHORT = "Ein Bündel aus vier Strichen und einem Querstrich steht für 5. Zähle zuerst die Bündel, dann die einzelnen Striche dazu.";

/** wie mk, mit Ersatz-Erklärung ohne die Zahlenreihe 5, 10, 15 (falls die Lösung darin vorkommt) */
const mkB = (value: number, message: string, why: string, detail?: Detail): Mistake => mk(value, message, why, why.replace(BUNDLE_RULE, BUNDLE_SHORT), detail);

/** typische Fehler beim Ablesen einer Strichliste; rows: Zeilen „Bündel“ und „Einzelne“ im Lösungsweg */
function tallyMistakes(n: number, rows: { bundle: number; single: number }): Mistake[] {
  const b = Math.floor(n / 5);
  const r = n % 5;
  const recount = "Zähle zuerst die Bündel in Fünferschritten, dann die einzelnen Striche dazu – zeige dabei auf jeden Strich.";
  const miss = (off: number) => ({ tag: "verzählt", rule: BUNDLE_SHORT, next: recount, row: rows.single,
    short: `${Math.abs(off) === 1 ? "Ein Strich" : `${Math.abs(off)} Striche`} zu ${off > 0 ? "viel" : "wenig"}.` });
  const list = [
    // b·4+r = b·5, wenn gleich viele Bündel wie einzelne Striche: dann eine neutrale Meldung
    b > 0 && r > 0 && b === r && mk(b * 5, "Zähle Bündel und einzelne Striche getrennt.",
      "Hinter den Bündeln stehen noch einzelne Striche – oder beim Bündel fehlt der Querstrich.",
      { tag: "Bündel verzählt", rule: BUNDLE_SHORT, next: recount, row: rows.single, short: `${b} Bündel zählen ${b * 5}; dazu ${r === 1 ? "kommt ein einzelner Strich" : `kommen ${r} einzelne Striche`}.` }),
    b > 0 && mkB(b * 4 + r, "Ein Fünferbündel hat 5 Striche – der Querstrich zählt mit.",
      "Du hast den Querstrich nicht mitgezählt – so ist bei dir jedes Bündel nur 4 wert.",
      { tag: "Querstrich vergessen", rule: BUNDLE_SHORT, next: "Zähle bei jedem Bündel den Querstrich mit.", row: rows.bundle, short: "Jedes Bündel ist 5 wert – der Querstrich zählt mit." }),
    b > 0 && r > 0 && mkB(b * 5, "Vergiss die einzelnen Striche hinter den Bündeln nicht.",
      "Du hast nur die Bündel gezählt. Hinter dem letzten Bündel stehen noch einzelne Striche.",
      { tag: "Einzelne vergessen", rule: BUNDLE_SHORT, next: "Zähle die einzelnen Striche zu den Fünfern dazu.", row: rows.single, short: r === 1 ? "Dazu kommt noch ein einzelner Strich." : `Dazu kommen noch ${r} einzelne Striche.` }),
    b > 0 && mkB(b + r, "Jedes Bündel steht für 5, nicht für 1.",
      "Du hast jedes Bündel wie einen einzelnen Strich gezählt. Ein Bündel aus vier Strichen und einem Querstrich steht aber für 5.",
      { tag: "Bündel als 1", rule: BUNDLE_SHORT, next: "Zähle die Bündel in Fünferschritten.", row: rows.bundle, short: "Jedes Bündel steht für 5." }),
    mkB(n + 1, "Knapp daneben – zähle noch einmal.", "Beim Zählen ist ein Strich dazugekommen oder verloren gegangen.", miss(1)),
    mkB(n - 1, "Knapp daneben – zähle noch einmal.", "Beim Zählen ist ein Strich dazugekommen oder verloren gegangen.", miss(-1)),
  ].filter((item): item is Mistake => !!item);
  return fill(n, list, [mkB(n + 2, "Daneben – zähle noch einmal.", "Beim Zählen ist ein Strich dazugekommen oder verloren gegangen.", miss(2)), mkB(n - 2, "Daneben – zähle noch einmal.", "Beim Zählen ist ein Strich dazugekommen oder verloren gegangen.", miss(-2))]);
}

/** Lösungsweg-Zeilen zum Ablesen einer Strichlisten-Zeile: Bündel, dann einzelne Striche (bzw. eine Zeile) */
function tallyLines(label: string, c: number): WorkedLine[] {
  const b = Math.floor(c / 5);
  const r = c % 5;
  if (b === 0) return [L(`„${label}“`, `Kein Bündel, nur einzelne Striche.`, `${r} Striche`)];
  return [
    L(`„${label}“: Bündel`, `${b} Bündel, jedes steht für 5.`, `${b} · 5 = ${b * 5}`),
    L(`„${label}“: Einzelne`, r ? `Dazu ${r === 1 ? "1 einzelner Strich" : `${r} einzelne Striche`}.` : "Keine einzelnen Striche mehr.", `${b * 5} + ${r} = ${c}`),
  ];
}

/** „2 Bündel und 3 einzelne Striche“ */
function bundleWords(c: number): string {
  const b = Math.floor(c / 5);
  const r = c % 5;
  const bundles = b === 0 ? "kein Bündel" : `${b} Bündel`;
  const singles = r === 0 ? "keine einzelnen Striche" : r === 1 ? "1 einzelner Strich" : `${r} einzelne Striche`;
  return `${bundles} und ${singles}`;
}

/** Zahl als Wort für Tipp-Texte (eine Ziffer könnte zufällig eine Lösung sein) */
const zahlWort = (n: number) => ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"][n] ?? String(n);

/** „steht ein volles Fünferbündel“ / „stehen drei volle Fünferbündel“ */
const bundleSatz = (b: number) => b === 1 ? "steht ein volles Fünferbündel" : `stehen ${zahlWort(b)} volle Fünferbündel`;

/** typische Fehler beim Auszählen einer Urliste: verzählt, Zeile vertauscht */
function countMistakes(n: number, total: number, counts: number[], i: number, row: number): Mistake[] {
  const howAlt = "Kontrolle: Alle Anzahlen zusammen müssen so viele ergeben, wie Antworten in der Urliste stehen.";
  const how = `Kontrolle: Alle Anzahlen zusammen müssen ${total} ergeben – so viele Antworten stehen in der Urliste.`;
  const d: Detail = { rule: "Jede Antwort wird genau einmal gezählt und dann in der Urliste abgestrichen.",
    next: "Zähle diese Zeile noch einmal und streiche dabei jede gezählte Antwort ab.", row };
  return [
    ...[i - 1, i + 1].filter((j) => j >= 0 && j < counts.length).map((j) =>
      mk(counts[j], "Das ist die Anzahl einer anderen Zeile.", "Dieser Wert gehört zu einer anderen Zeile – prüfe, in welcher Zeile du gerade zählst.", "Das ist die Anzahl einer anderen Zeile – prüfe, in welcher Zeile du gerade zählst.",
        { ...d, tag: "Zeile verrutscht?", rule: "Jede Antwort bekommt ihre Striche in ihrer eigenen Zeile.", next: "Prüfe, in welcher Zeile du gerade zählst.", short: "Dieser Wert steht in einer anderen Zeile." })),
    mk(n + 1, "Verzählt – zähle diese Antwort noch einmal.", `Du hast dich verzählt. ${how}`, `Du hast dich verzählt. ${howAlt}`, { ...d, tag: "verzählt", short: "Ein Strich zu viel." }),
    mk(n - 1, "Verzählt – zähle diese Antwort noch einmal.", `Du hast dich verzählt. ${how}`, `Du hast dich verzählt. ${howAlt}`, { ...d, tag: "verzählt", short: "Ein Strich zu wenig." }),
  ];
}

/** Zeile verwechselt: Werte der Nachbarzeilen */
function rowMistakes(labels: string[], values: number[], i: number, row: number, what = "Zeile"): Mistake[] {
  return [i - 1, i + 1].filter((j) => j >= 0 && j < values.length).map((j) =>
    mk(values[j], `Das ist die Anzahl bei „${labels[j]}“.`, `Das ist genau die Anzahl bei „${labels[j]}“ – bist du in der ${what} verrutscht?`, `Das ist genau die Anzahl der Nachbar${what.toLowerCase()} – bist du verrutscht?`,
      { tag: "Zeile verrutscht?", rule: "Lies nur in der Zeile der gesuchten Antwort ab.", next: safe(values[i], `Fahre mit dem Finger die ${what} „${labels[i]}“ entlang und lies nur dort ab.`, `Fahre mit dem Finger die richtige ${what} entlang und lies nur dort ab.`),
        row, short: `Das ist die ${what} „${labels[j]}“.` }));
}

/** Urliste als Tabelle (ohne Kopf) mit `perRow` Einträgen pro Zeile */
function urlistTable(list: string[], maxPerRow: number): Content {
  // höchstens so viele Spalten, wie auf ein Handy (≈ 320 px Tabellenbreite) passen: lange Antworten → weniger Spalten
  const longest = Math.max(...list.map((item) => item.length));
  const perRow = Math.max(3, Math.min(maxPerRow, Math.floor(320 / (6.5 * longest + 10))));
  const rows: Inline[][][] = [];
  for (let i = 0; i < list.length; i += perRow) {
    const row: Inline[][] = list.slice(i, i + perRow).map((item) => [item]);
    while (row.length < perRow) row.push([""]);
    rows.push(row);
  }
  return { t: "table", rows };
}

/** Lösungsweg-Zeile: eine Antwort wirklich auszählen – an welchen Stellen der Urliste sie steht (von links nach rechts, Zeile für Zeile) */
function countWalk(list: string[], label: string): WorkedLine {
  const at = list.flatMap((entry, i) => (entry === label ? [i + 1] : []));
  const bundles = Math.floor(at.length / 5);
  const rest = at.length % 5;
  const places = at.length === 0 ? "an keiner Stelle" : at.length === 1 ? `an der ${at[0]}. Stelle` : `an den Stellen ${at.slice(0, -1).join(", ")} und ${at[at.length - 1]}`;
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const split = bundles ? (rest ? `${n(bundles, "Bündel", "Bündel")} und ${n(rest, "einzelner Strich", "einzelne Striche")}` : n(bundles, "Bündel", "Bündel")) : "";
  return L(`Beispiel „${label}“`, `Von links nach rechts durch die Urliste: „${label}“ steht ${places}. Bei jedem Treffer ein Strich – nach dem fünften Strich ein Bündel.`,
    [`${n(at.length, "Treffer", "Treffer")}, also ${n(at.length, "Strich", "Striche")}`, split].filter(Boolean));
}

function makeList(rng: Rng, labels: string[], counts: number[]): string[] {
  return shuffle(rng, counts.flatMap((count, k) => Array.from({ length: count }, () => labels[k])));
}

function axisMax(values: number[], step: number): number {
  return Math.max(step, Math.ceil(Math.max(...values) / step) * step);
}

function bars(data: Data, axisStep: number, orientation: "vertical" | "horizontal" = "vertical"): Content {
  return { t: "bars", orientation, title: data.survey.title, labels: data.labels, values: data.values, axisStep, max: axisMax(data.values, axisStep), unit: data.survey.unit };
}

/** „Die Säule endet bei der Linie 30“ bzw. „genau zwischen 20 und 30“ */
function barRead(v: number, axisStep: number): string {
  if (v % axisStep === 0) return `endet genau auf der Linie ${fmt(v)}`;
  const lo = Math.floor(v / axisStep) * axisStep;
  return `endet genau in der Mitte zwischen ${fmt(lo)} und ${fmt(lo + axisStep)}`;
}

// ---------------------------------------------------------------------------
// daten-urliste-strichliste

function urlisteStrichliste(level: Level, rng: Rng): Draft {
  let title: string;
  let labels: string[];
  let counts: number[];
  let perRow = 6;
  if (level === 3) {
    const survey = pick(rng, NUMERIC);
    title = survey.title;
    labels = survey.values.map(survey.label);
    counts = composition(rng, randInt(rng, 25, 31), labels.length, 1, 11);
    perRow = 8;
  } else {
    const k = level === 1 ? randInt(rng, 3, 4) : randInt(rng, 5, 6);
    const survey = pick(rng, CLASS.filter((item) => fits(item, k)));
    title = survey.title;
    labels = chooseLabels(rng, survey, k);
    const total = level === 1 ? randInt(rng, 12, 20) : randInt(rng, 25, 30);
    counts = composition(rng, total, k, 2, level === 1 ? 8 : 9);
  }
  const list = makeList(rng, labels, counts);
  return {
    context: title,
    // Stufe 3: höchstens 6 Spalten. Mit 8 war die Tabelle auf dem iPad breiter als die Ansicht, die letzten zwei Spalten lagen unsichtbar
    // rechts (Rückmeldung Kind 11.12.2026). Fingerabdruck wie mit der früheren Aufteilung (nur Darstellung)
    intro: [text(`Umfrage „${title}“ – so wurde geantwortet (Urliste):`), perRow > 6 ? keyLike(urlistTable(list, 6), urlistTable(list, perRow)) : urlistTable(list, perRow)],
    steps: [{ ...stepW(
      "Zähle die Urliste aus und lege für jede Antwort eine Strichliste an.",
      [{ t: "tally", title, rows: labels.map((label, i) => ({ label, count: numW(counts[i], countMistakes(counts[i], list.length, counts, i, 0)) })) }],
      `Geh die Urliste von links nach rechts durch. Beginne mit der Zeile „${labels[0]}“ und hake jeden passenden Eintrag ab.`,
      labels.map((label, i) => `${label}: ${counts[i]}`).join(", ") + ` – zusammen ${list.length} Antworten.`,
      [
        L("Urliste durchgehen", "Mach für jede Antwort einen Strich in die passende Zeile und streiche das Wort in der Urliste ab."),
        countWalk(list, labels[0]),
        L("Fünferbündel", "Jeder fünfte Strich geht quer über die vier davor – so kann man schnell zählen."),
        L("Strichliste", "Ausgezählt sieht die Strichliste so aus.", null, { t: "tally", title, rows: labels.map((label, i) => ({ label, count: counts[i] })) }),
        L("Kontrolle", "Zusammen so viele wie Antworten in der Urliste.", `${counts.join(" + ")} = ${list.length}`),
      ],
    ), hintRetry: `Der erste Eintrag der Urliste ist „${list[0]}“. Mach dafür einen Strich in die Zeile „${list[0]}“, dann gehst du zum nächsten.` }],
  };
}

// ---------------------------------------------------------------------------
// daten-strichliste-ablesen

function strichlisteAblesen(level: Level, rng: Rng): Draft {
  // Umkehrung: passende Strichliste zu einer Anzahl erkennen (Stufe 1 und 2)
  if (level < 3 && rng() < 0.4) {
    const n = level === 1 ? randInt(rng, 6, 12) : randInt(rng, 16, 30);
    const data = level === 1 ? classData(rng, 4) : schoolData(rng, 4, 10, 30);
    const label = pick(rng, data.labels);
    const others = shuffle(rng, [n - 1, n + 1, n + 5, n - 5, n + 4, n - 4]).filter((m) => m >= 2 && m !== n).slice(0, 3);
    const counts = shuffle(rng, [n, ...others]);
    const letters = ["A", "B", "C", "D"];
    const parts = bundleWords;
    const node = withChoice({ t: "choice", options: letters, answer: [counts.indexOf(n)] }, (option, index): Hint => {
      const c = counts[index];
      const diff = c - n;
      const kind = Math.abs(diff) === 1 ? "das ist ein Strich" : Math.abs(diff) === 5 ? "das ist ein ganzes Bündel" : `das sind ${Math.abs(diff)} Striche`;
      return {
        message: `${option} zeigt ${parts(c)} – ${kind} ${diff > 0 ? "zu viel" : "zu wenig"}.`,
        why: `${option} zeigt ${tallyText(c)} – das ist nicht ${n}.`,
        tag: diff > 0 ? "zu viele Striche" : "zu wenige Striche", rule: BUNDLE_SHORT,
        next: `Überlege, wie viele volle Fünferbündel in ${n} stecken und wie viele einzelne Striche übrig bleiben.`, row: 2,
        short: `${option} zeigt ${c}, nicht ${n}.`,
      };
    });
    return {
      context: data.survey.title,
      steps: [{ ...stepW(
        `${data.survey.title}: Bei „${label}“ wurden ${n} gezählt. Welche Strichliste zeigt ${n}?`,
        [{ t: "tally", rows: counts.map((count, i) => ({ label: letters[i], count })) }, node],
        `Wie viele volle Fünferbündel brauchst du für ${n}? Wie viele einzelne Striche bleiben übrig?`,
        `${n} = ${Math.floor(n / 5)} · 5 + ${n % 5}: ${Math.floor(n / 5)} Bündel und ${n % 5 === 1 ? "1 einzelner Strich" : `${n % 5} einzelne Striche`} → ${letters[counts.indexOf(n)]}`,
        [
          L("Bündel", BUNDLE_SHORT),
          L("Zerlegen", `Du brauchst ${parts(n)}.`, `${n} = ${Math.floor(n / 5)} · 5 + ${n % 5}`),
          L("Prüfen", "Zähle bei jeder Strichliste Bündel und einzelne Striche.", counts.map((c, i) => `${letters[i]}: ${tallyText(c)}`)),
        ],
      ), hintRetry: `${Math.floor(n / 5) === 1 ? `In ${n} steckt ein volles Fünferbündel.` : `In ${n} stecken ${zahlWort(Math.floor(n / 5))} volle Fünferbündel.`} Wie viele einzelne Striche bleiben übrig?` }],
    };
  }
  const data = level === 1 ? classData(rng, 4) : schoolData(rng, randInt(rng, 4, 5), 8, 30);
  const unit = data.survey.unit;
  const tally: Content = { t: "tally", title: data.survey.title, rows: data.labels.map((label, i) => ({ label, count: data.values[i] })) };
  /** Zeilen im Lösungsweg: Regel, dann je Zeile Bündel + Einzelne; rows je abgefragter Zeile */
  const readRows = (order: number[]) => {
    const lines: WorkedLine[] = [L("Bündel", BUNDLE_SHORT)];
    const rows = new Map<number, { bundle: number; single: number }>();
    for (const i of order) {
      const start = lines.length;
      lines.push(...tallyLines(data.labels[i], data.values[i]));
      rows.set(i, { bundle: start, single: lines.length - 1 });
    }
    return { lines, rows };
  };
  const readGap = (i: number, rows: { bundle: number; single: number }, avoid: number[] = []) =>
    numW(data.values[i], [...tallyMistakes(data.values[i], rows), ...rowMistakes(data.labels, data.values, i, rows.bundle)], {}, avoid);
  if (level === 1) {
    const i = randInt(rng, 0, data.labels.length - 1);
    const v = data.values[i];
    const rr = readRows([i]);
    return {
      context: data.survey.title,
      steps: [{ ...stepW(
        "Lies die Anzahl aus der Strichliste ab.",
        [tally, text(`Bei „${data.labels[i]}“ sind es `, readGap(i, rr.rows.get(i)!), ` ${unit}.`)],
        `Bei „${data.labels[i]}“: Aus wie vielen Bündeln und wie vielen einzelnen Strichen besteht die Zeile?`,
        `„${data.labels[i]}“: ${tallyText(v)}`,
        rr.lines,
      ), hintRetry: Math.floor(v / 5) === 0
        ? `Bei „${data.labels[i]}“ steht kein volles Fünferbündel, nur einzelne Striche. Zähle sie einzeln.`
        : `Bei „${data.labels[i]}“ ${bundleSatz(Math.floor(v / 5))}. Zähle dann die einzelnen Striche dazu.` }],
    };
  }
  if (level === 2) {
    const [i, j] = sample(rng, data.labels.map((_, k) => k), 2).sort((a, b) => a - b);
    const rr = readRows([i, j]);
    return {
      context: data.survey.title,
      steps: [{ ...stepW(
        "Lies die Anzahlen aus der Strichliste ab.",
        [tally, text(`„${data.labels[i]}“: `, readGap(i, rr.rows.get(i)!, [data.values[j]]), ` ${unit}   ·   „${data.labels[j]}“: `, readGap(j, rr.rows.get(j)!, [data.values[i]]), ` ${unit}`)],
        `Bei „${data.labels[i]}“ und „${data.labels[j]}“: Wie viele Bündel und einzelne Striche stehen jeweils da?`,
        `„${data.labels[i]}“: ${tallyText(data.values[i])} · „${data.labels[j]}“: ${tallyText(data.values[j])}`,
        rr.lines,
      ), hintRetry: `Bei „${data.labels[i]}“ ${bundleSatz(Math.floor(data.values[i] / 5))}. Zähle dort die einzelnen Striche, dann bei „${data.labels[j]}“.` }],
    };
  }
  // Stufe 3: Gesamtzahl oder Unterschied
  const asFour = (c: number) => Math.floor(c / 5) * 4 + (c % 5);
  if (rng() < 0.5) {
    const total = sum(data.values);
    const smallest = Math.min(...data.values);
    const addD: Detail = { rule: "Erst jede Zeile einzeln bestimmen, dann alle Anzahlen addieren.",
      next: "Bestimme jede Zeile einzeln (Bündel in Fünferschritten, dann die einzelnen Striche), schreib die Anzahl daneben und addiere dann.", row: 2 };
    return {
      context: data.survey.title,
      steps: [{ ...stepW(
        "Wie viele sind es insgesamt?",
        [tally, text("Insgesamt: ", numW(total, [
          mk(total - 1, "Knapp daneben – rechne die Zeilen noch einmal zusammen.", "Du bist um 1 daneben – irgendwo ist ein Strich verloren gegangen oder beim Addieren etwas verrutscht.",
            { ...addD, tag: "verzählt", short: "Ein Strich fehlt." }),
          mk(total + 1, "Knapp daneben – rechne die Zeilen noch einmal zusammen.", "Du bist um 1 daneben – irgendwo ist ein Strich zu viel gezählt oder beim Addieren etwas verrutscht.",
            { ...addD, tag: "verzählt", short: "Ein Strich zu viel." }),
          mkB(sum(data.values.map(asFour)), "Ein Fünferbündel hat 5 Striche – der Querstrich zählt mit.", "Du hast bei den Bündeln die Querstriche nicht mitgezählt.",
            { ...addD, tag: "Querstrich vergessen", rule: BUNDLE_SHORT, row: 1, short: "Jedes Bündel ist 5 wert – mit Querstrich." }),
          mk(total - smallest, "Hast du eine Zeile vergessen?", "Deine Summe ist genau um eine Zeile zu klein.",
            { ...addD, tag: "Zeile vergessen", next: "Schreib zu jeder Zeile die Anzahl und hake sie beim Addieren ab.", short: "Eine Zeile fehlt in der Summe." }),
          mk(total - 5, "Ein Bündel fehlt – rechne noch einmal.", "Dir fehlen genau 5 – wahrscheinlich hast du ein Bündel übersehen.", { ...addD, row: 1, tag: "Bündel übersehen", short: "Ein Bündel fehlt." }),
          mk(total + 5, "Ein Bündel zu viel – rechne noch einmal.", "Du hast genau 5 zu viel – wahrscheinlich hast du ein Bündel doppelt gezählt.", { ...addD, row: 1, tag: "Bündel doppelt", short: "Ein Bündel ist doppelt gezählt." }),
        ]), ` ${unit}`)],
        `Schreib zu jeder Zeile der Strichliste die Anzahl daneben. Beginne bei „${data.labels[0]}“.`,
        data.values.join(" + ") + ` = ${total}`,
        [
          L("Bündel", BUNDLE_SHORT),
          L("Zeilen einzeln", "Bestimme zuerst jede Zeile.", data.labels.map((label, i) => `${label}: ${tallyText(data.values[i])}`)),
          L("Addieren", "Zähle alle Zeilen zusammen.", `${data.values.join(" + ")} = ${total}`),
        ],
      ), hintRetry: `Die ersten beiden Zeilen ergeben ${data.values[0]} + ${data.values[1]} = ${data.values[0] + data.values[1]}. Addiere so weiter bis zur letzten Zeile.` }],
    };
  }
  const [a, b] = sample(rng, data.labels.map((_, k) => k), 2).sort((x, y) => data.values[y] - data.values[x]);
  const diff = data.values[a] - data.values[b];
  const diffD: Detail = { rule: "„Wie viele mehr“: größere Anzahl − kleinere Anzahl.", next: "Lies beide Zeilen ab und rechne: größere Anzahl minus kleinere Anzahl.", row: 2 };
  return {
    context: data.survey.title,
    steps: [{ ...stepW(
      "Vergleiche zwei Zeilen der Strichliste.",
      [tally, text(`Bei „${data.labels[a]}“ sind es `, numW(diff, [
        mk(data.values[a] + data.values[b], "Das ist die Summe. Gesucht ist, wie viele es mehr sind – also der Unterschied.", "„Wie viele mehr“ fragt nach dem Unterschied, nicht nach „zusammen“.",
          { ...diffD, tag: "addiert", short: "Abziehen, nicht addieren." }),
        mk(data.values[a], `Das ist nur die Anzahl bei „${data.labels[a]}“.`, `Du hast nur eine Zeile abgelesen. Gefragt ist, wie viele es bei „${data.labels[a]}“ mehr sind als bei „${data.labels[b]}“.`,
          { ...diffD, tag: "nur eine Zeile", short: `Davon noch die ${data.values[b]} abziehen.` }),
        mk(data.values[b], `Das ist nur die Anzahl bei „${data.labels[b]}“.`, `Du hast nur eine Zeile abgelesen. Gefragt ist, wie viele es bei „${data.labels[a]}“ mehr sind als bei „${data.labels[b]}“.`,
          { ...diffD, tag: "nur eine Zeile", short: `Das ist nur „${data.labels[b]}“.` }),
        mkB(diff + 1, "Knapp daneben – lies beide Zeilen noch einmal genau ab.", "Wahrscheinlich hast du eine Zeile um einen Strich falsch abgelesen.",
          { ...diffD, rule: BUNDLE_SHORT, next: "Lies beide Zeilen noch einmal ab – zeige dabei auf jeden Strich.", row: 1, tag: "verlesen", short: "Eine Zeile ist um einen Strich verlesen." }),
        mkB(diff - 1, "Knapp daneben – lies beide Zeilen noch einmal genau ab.", "Wahrscheinlich hast du eine Zeile um einen Strich falsch abgelesen.",
          { ...diffD, rule: BUNDLE_SHORT, next: "Lies beide Zeilen noch einmal ab – zeige dabei auf jeden Strich.", row: 1, tag: "verlesen", short: "Eine Zeile ist um einen Strich verlesen." }),
        mkB(asFour(data.values[a]) - asFour(data.values[b]), "Ein Fünferbündel hat 5 Striche – der Querstrich zählt mit.", "Du hast bei den Bündeln die Querstriche nicht mitgezählt.",
          { ...diffD, rule: BUNDLE_SHORT, next: "Zähle bei jedem Bündel den Querstrich mit.", row: 1, tag: "Querstrich vergessen", short: "Jedes Bündel ist 5 wert – mit Querstrich." }),
      ]), ` ${unit} mehr als bei „${data.labels[b]}“.`)],
      `Bei „${data.labels[a]}“ und „${data.labels[b]}“: Zähle jeweils die Bündel und die einzelnen Striche.`,
      `${data.values[a]} − ${data.values[b]} = ${diff}`,
      [
        L("Bündel", BUNDLE_SHORT),
        L("Beide ablesen", "Lies beide Zeilen einzeln ab.", [`${data.labels[a]}: ${tallyText(data.values[a])}`, `${data.labels[b]}: ${tallyText(data.values[b])}`]),
        L("Unterschied", "Größere Anzahl minus kleinere Anzahl.", `${data.values[a]} − ${data.values[b]} = ${diff}`),
      ],
    ), hintRetry: `Bei „${data.labels[a]}“ sind es ${data.values[a]}, bei „${data.labels[b]}“ sind es ${data.values[b]}. Wie viele mehr sind es bei „${data.labels[a]}“?` }],
  };
}

// ---------------------------------------------------------------------------
// daten-haeufigkeitstabelle

function haeufigkeitstabelle(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const k = randInt(rng, 4, 5);
    const survey = pick(rng, CLASS.filter((item) => fits(item, k)));
    const labels = chooseLabels(rng, survey, k);
    // nicht immer alle 31 Kinder: manche fehlten bei der Umfrage – so lässt sich die Summe nicht auswendig einsetzen
    const total = randInt(rng, 24, CLASS_SIZE);
    const counts = composition(rng, total, labels.length, 2, 12);
    const list = makeList(rng, labels, counts);
    const sumD: Detail = { rule: "Die Summe ist genau die Anzahl aller Antworten in der Urliste.", next: "Addiere die Zeilen noch einmal – oder zähle die Wörter in der Urliste zur Kontrolle.", row: 2 };
    const tallyRows = labels.map((label, i) => ({ label, count: counts[i] }));
    return {
      context: survey.title,
      intro: [text(`Urliste zur Umfrage „${survey.title}“:`), urlistTable(list, 6)],
      steps: [
        { ...stepW(
          "Zähle die Urliste aus und lege für jede Antwort eine Strichliste an.",
          [{ t: "tally", title: survey.title, rows: labels.map((label, i) => ({ label, count: numW(counts[i], countMistakes(counts[i], list.length, counts, i, 0)) })) }],
          `Geh die Urliste von links nach rechts durch. Beginne mit der Zeile „${labels[0]}“ und hake jeden passenden Eintrag ab.`,
          labels.map((label, i) => `${label}: ${counts[i]}`).join(", ") + ` – zusammen ${list.length} Antworten.`,
          [
            L("Urliste durchgehen", "Mach für jede Antwort einen Strich in die passende Zeile und streiche das Wort in der Urliste ab."),
            countWalk(list, labels[0]),
            L("Strichliste", "Ausgezählt sieht die Strichliste so aus.", null, { t: "tally", title: survey.title, rows: tallyRows }),
          ],
        ), hintRetry: `Der erste Eintrag der Urliste ist „${list[0]}“. Mach dafür einen Strich in die Zeile „${list[0]}“, dann gehst du zum nächsten.` },
        { ...stepW(
          "Übertrage die Strichliste in eine Häufigkeitstabelle und ergänze die Summenzeile.",
          [{
            t: "table",
            head: [[survey.head], ["Anzahl"]],
            rows: [
              ...labels.map((label, i): Inline[][] => [[label], [numW(counts[i], [...tallyMistakes(counts[i], { bundle: 1, single: 1 }), ...rowMistakes(labels, counts, i, 1)])]]),
              [[{ bold: "Summe" }], [numW(total, [
                mk(total - 1, "Die Summe muss so groß sein wie die Anzahl der Antworten.", "Beim Addieren ist etwas verrutscht.", { ...sumD, tag: "verrechnet", short: "Eins zu wenig." }),
                mk(total + 1, "Die Summe muss so groß sein wie die Anzahl der Antworten.", "Beim Addieren ist etwas verrutscht.", { ...sumD, tag: "verrechnet", short: "Eins zu viel." }),
                mk(total - 10, "Prüfe beim Addieren die Zehnerübergänge.", "Beim Zusammenzählen ist wohl ein Zehnerübergang verloren gegangen.", { ...sumD, tag: "Zehnerübergang", short: "Ein Zehner ist verloren gegangen." }),
                mk(total + 10, "Prüfe beim Addieren die Zehnerübergänge.", "Beim Zusammenzählen ist wohl ein Zehnerübergang doppelt gezählt worden.", { ...sumD, tag: "Zehnerübergang", short: "Ein Zehner ist doppelt gezählt." }),
                mk(total - counts[counts.length - 1], "Hast du eine Zeile vergessen?", "Deine Summe ist genau um die letzte Zeile zu klein.",
                  { ...sumD, tag: "Zeile vergessen", next: "Addiere alle Zeilen der Tabelle – auch die letzte über der Summenzeile.", short: "Die letzte Zeile fehlt in der Summe." }),
              ])]],
            ],
          }],
          `Beginne bei „${labels[0]}“: Lies die Zeile ab und trage die Anzahl ein. Was gehört in die Summenzeile?`,
          labels.map((label, i) => `${label}: ${counts[i]}`).join(", ") + ` – Summe ${total}.`,
          [
            L("Bündel", BUNDLE_SHORT),
            L("Eintragen", "Lies jede Zeile der Strichliste ab und trage die Anzahl in die Tabelle ein.", labels.map((label, i) => `${label}: ${tallyText(counts[i])}`)),
            L("Summe", "Die Summe ist die Anzahl aller Antworten in der Urliste.", `${counts.join(" + ")} = ${total}`),
          ],
        ), hintRetry: Math.floor(counts[0] / 5) === 0
          ? `Bei „${labels[0]}“ steht kein volles Fünferbündel, nur einzelne Striche. Zähle sie einzeln.`
          : `Bei „${labels[0]}“ ${bundleSatz(Math.floor(counts[0] / 5))}. Zähle dann die einzelnen Striche dazu.` },
      ],
    };
  }
  const data = level === 1
    ? { ...classData(rng, 3), values: [] as number[] }
    : classData(rng, randInt(rng, 5, 6));
  if (level === 1) data.values = data.labels.map(() => randInt(rng, 3, 12));
  return {
    context: data.survey.title,
    steps: [{ ...stepW(
      "Übertrage die Strichliste in eine Häufigkeitstabelle.",
      [
        { t: "tally", title: data.survey.title, rows: data.labels.map((label, i) => ({ label, count: data.values[i] })) },
        { t: "table", head: [[data.survey.head], ["Anzahl"]], rows: data.labels.map((label, i) => [[label], [numW(data.values[i], [...tallyMistakes(data.values[i], { bundle: 1, single: 1 }), ...rowMistakes(data.labels, data.values, i, 1)])]]) },
      ],
      `Beginne bei „${data.labels[0]}“: Lies die Zeile ab und trage die Anzahl ein.`,
      data.labels.map((label, i) => `${label}: ${data.values[i]}`).join(", "),
      [
        L("Bündel", BUNDLE_SHORT),
        L("Zeile für Zeile", "Erst die Bündel in Fünferschritten, dann die einzelnen Striche.", data.labels.map((label, i) => `${label}: ${tallyText(data.values[i])}`)),
        L("Als Zahl eintragen", "In der Häufigkeitstabelle steht zu jeder Antwort nur die Anzahl als Zahl."),
      ],
    ), hintRetry: Math.floor(data.values[0] / 5) === 0
      ? `Bei „${data.labels[0]}“ steht kein volles Fünferbündel, nur einzelne Striche. Zähle sie einzeln.`
      : `Bei „${data.labels[0]}“ ${bundleSatz(Math.floor(data.values[0] / 5))}. Zähle dann die einzelnen Striche dazu.` }],
  };
}

// ---------------------------------------------------------------------------
// daten-tabelle-ergaenzen

function tabelleErgaenzen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const survey = pick(rng, NUMERIC);
    const counts = composition(rng, randInt(rng, 24, 31), survey.values.length, 1, 11);
    const vals = survey.values;
    const kind = pick(rng, ["lt", "gt"] as const);
    const cut = kind === "lt" ? vals[randInt(rng, 2, vals.length - 1)] : vals[randInt(rng, 0, vals.length - 3)];
    const first = vals.filter((v) => (kind === "lt" ? v < cut : v > cut));
    const firstSum = sum(first.map((v) => counts[vals.indexOf(v)]));
    const boundarySum = firstSum + counts[vals.indexOf(cut)];
    const a = randInt(rng, 0, vals.length - 2);
    const b = randInt(rng, a + 1, Math.min(vals.length - 1, a + 2));
    const ranged = vals.slice(a, b + 1);
    const rangeSum = sum(ranged.map((v) => counts[vals.indexOf(v)]));
    const outer = sum(vals.slice(a + 1, b).map((v) => counts[vals.indexOf(v)]));
    const total = sum(counts);
    const cnt = (v: number) => counts[vals.indexOf(v)];
    const word = (survey.describe(kind, cut).match(/(weniger|mehr|jünger|älter|kleiner|größer) als/) ?? ["", kind === "lt" ? "weniger" : "mehr"])[1];
    const nearest = kind === "lt" ? first[first.length - 1] : first[0];
    const pickRows = "Suche zuerst alle Zeilen, die zur Bedingung passen, und addiere dann nur deren Anzahlen.";
    const ltD: Detail = { rule: `„${word} als …“: Die Grenze selbst zählt nicht mit.`, next: pickRows, row: 0 };
    const rgD: Detail = { rule: "„von … bis“: Beide Grenzen zählen mit.", next: pickRows, row: 2 };
    return {
      context: survey.title,
      intro: [{ t: "table", head: [[survey.head], ["Anzahl"]], rows: vals.map((v, i) => [[survey.label(v)], [String(counts[i])]]) }],
      steps: [{ ...stepW(
        "Beantworte die Fragen mit der Tabelle.",
        [
          text(capitalize(survey.describe(kind, cut)) + ": ", numW(firstSum, [
            mk(boundarySum, `„${word} als ${cut}“ heißt: ${cut} selbst zählt nicht mit.`, `Du hast die Zeile ${survey.label(cut)} mitgezählt. „${capitalize(word)} als ${cut}“ bedeutet aber: ${cut} selbst gehört nicht dazu, nur die Zeilen ${kind === "lt" ? "davor" : "danach"}.`,
              `Du hast die Zeile der Grenze mitgezählt. Bei „${word} als …“ gehört die Grenze selbst nicht dazu, nur die Zeilen ${kind === "lt" ? "davor" : "danach"}.`,
              { ...ltD, tag: "Grenze mitgezählt", next: "Lass die Zeile der Grenze weg.", short: `Die Zeile ${survey.label(cut)} zählt nicht mit.` }),
            mk(total - boundarySum, `Andere Seite: Gesucht ist „${word} als ${cut}“.`, `Du hast die Zeilen auf der falschen Seite von ${cut} addiert. „${capitalize(word)} als ${cut}“ heißt: nur die Zeilen mit ${kind === "lt" ? "kleineren" : "größeren"} Werten.`,
              `Du hast die Zeilen auf der falschen Seite der Grenze addiert. „${capitalize(word)} als …“ heißt: nur die Zeilen mit ${kind === "lt" ? "kleineren" : "größeren"} Werten.`,
              { ...ltD, tag: "falsche Seite", short: `Gesucht sind die Zeilen ${kind === "lt" ? "vor" : "nach"} ${cut}.` }),
            mk(total, "Das sind alle Zeilen zusammen.", `Du hast alle Anzahlen addiert. Gefragt sind aber nur die Zeilen „${word} als ${cut}“.`, "Du hast alle Anzahlen addiert. Gefragt sind aber nur die Zeilen, die zur Bedingung passen.",
              { ...ltD, tag: "alles addiert", short: "Nur die passenden Zeilen addieren." }),
            kind === "lt" && vals[0] === 0 && cnt(0) > 0 && mk(firstSum - cnt(0), `Auch 0 ist weniger als ${cut} – die Zeile 0 gehört dazu.`,
              `Die Zeile 0 zählt auch: 0 ist weniger als ${cut}.`, "Die Zeile 0 zählt auch: 0 ist weniger als die Grenze.",
              { ...ltD, row: 1, tag: "Zeile 0 vergessen", next: "Addiere alle Zeilen unterhalb der Grenze – auch die erste.", short: "Die Zeile 0 gehört dazu." }),
            first.length > 1 && mk(cnt(nearest), "Das ist nur eine Zeile – es passen mehrere.", `Du hast nur die Zeile direkt neben ${cut} genommen. Zu „${word} als ${cut}“ gehören aber alle Zeilen ${kind === "lt" ? "unterhalb" : "oberhalb"} von ${cut}.`,
              `Du hast nur die Zeile direkt neben der Grenze genommen. Es gehören aber alle Zeilen ${kind === "lt" ? "unterhalb" : "oberhalb"} der Grenze dazu.`,
              { ...ltD, tag: "nur eine Zeile", short: `Es passen ${first.length} Zeilen.` }),
          ])),
          text(capitalize(survey.describe("range", vals[a], vals[b])) + ": ", numW(rangeSum, [
            mk(outer, `„${vals[a]} bis ${vals[b]}“ heißt: ${vals[a]} und ${vals[b]} zählen mit.`, `Du hast nur die Zeilen zwischen ${vals[a]} und ${vals[b]} genommen.`,
              "Du hast nur die Zeilen zwischen den beiden Grenzen genommen.", { ...rgD, tag: "Grenzen vergessen", next: "Nimm die beiden Grenzzeilen dazu.", short: "Beide Grenzen zählen mit." }),
            mk(rangeSum - cnt(vals[a]), `${vals[a]} gehört auch dazu.`, `Du hast die Zeile ${survey.label(vals[a])} vergessen.`,
              "Du hast die Zeile an der unteren Grenze vergessen.", { ...rgD, tag: "Grenze vergessen", next: "Nimm die Zeile der unteren Grenze dazu.", short: `Die Zeile ${survey.label(vals[a])} zählt mit.` }),
            mk(rangeSum - cnt(vals[b]), `${vals[b]} gehört auch dazu.`, `Du hast die Zeile ${survey.label(vals[b])} vergessen.`,
              "Du hast die Zeile an der oberen Grenze vergessen.", { ...rgD, tag: "Grenze vergessen", next: "Nimm die Zeile der oberen Grenze dazu.", short: `Die Zeile ${survey.label(vals[b])} zählt mit.` }),
            mk(total, "Das sind alle Zeilen zusammen.", `Du hast alle Anzahlen addiert. Gefragt sind nur die Zeilen von ${vals[a]} bis ${vals[b]}.`, "Du hast alle Anzahlen addiert. Gefragt sind nur die Zeilen von der unteren bis zur oberen Grenze.",
              { ...rgD, tag: "alles addiert", short: "Nur die passenden Zeilen addieren." }),
          ])),
        ],
        `Welche Zeilen gehören zu „${word} als ${cut}“? Zählt die Zeile ${cut} selbst dazu?`,
        `${first.map((v) => counts[vals.indexOf(v)]).join(" + ")} = ${firstSum} · ${ranged.map((v) => counts[vals.indexOf(v)]).join(" + ")} = ${rangeSum}`,
        [
          L(`${capitalize(word)} als ${cut}`, `Die Grenze ${cut} selbst zählt nicht mit. Passend sind die Zeilen ${first.map(survey.label).join(", ")}.`),
          L("Addieren", "Addiere ihre Anzahlen.", `${first.map(cnt).join(" + ")} = ${firstSum}`),
          L(`${vals[a]} bis ${vals[b]}`, `Beide Grenzen zählen mit. Passend sind die Zeilen ${ranged.map(survey.label).join(", ")}.`),
          L("Addieren", "Addiere ihre Anzahlen.", `${ranged.map(cnt).join(" + ")} = ${rangeSum}`),
        ],
      ), hintRetry: `Die Zeile ${survey.label(first[0])} gehört zu „${word} als ${cut}“ und ${cnt(first[0]) === 1 ? "dort steht 1" : `hat ${cnt(first[0])} ${survey.unit}`}. Nimm dann die nächste passende Zeile dazu.` }],
    };
  }
  const useClass = rng() < 0.6;
  const data = useClass ? classData(rng, randInt(rng, 4, 5)) : schoolData(rng, randInt(rng, 4, 5), 10, 70, 5);
  const total = sum(data.values);
  const who = useClass ? `Alle ${CLASS_SIZE} Kinder der 5a haben mitgemacht.` : `Insgesamt sind es ${total} ${data.survey.unit}.`;
  if (level === 1) {
    const i = randInt(rng, 0, data.labels.length - 1);
    const known = data.values.filter((_, k) => k !== i);
    const v = data.values[i];
    const restD: Detail = { rule: "Fehlende Anzahl = Gesamtzahl − Summe der bekannten Zeilen.", next: `Addiere die bekannten Zeilen und überlege, wie viel dann noch bis ${total} fehlt.`, row: 2 };
    return {
      context: data.survey.title,
      intro: [text(`${data.survey.title}: ${who}`)],
      steps: [{ ...stepW(
        "Ergänze die fehlende Anzahl in der Tabelle.",
        [{
          t: "table",
          head: [[data.survey.head], ["Anzahl"]],
          rows: [
            ...data.labels.map((label, k): Inline[][] => [[label], k === i ? [numW(v, fill(v, [
              mk(sum(known), "Das ist die Summe der anderen Zeilen. Wie viele fehlen noch bis zur Gesamtzahl?", "Du hast die bekannten Zeilen richtig addiert – das ist ein guter Zwischenschritt. Gesucht ist aber, was noch bis zur Gesamtzahl fehlt.",
                { ...restD, tag: "nicht abgezogen", next: `Rechne: ${total} minus deine Summe.`, short: `Noch von ${total} abziehen.` }),
              mk(total, "Das ist die Gesamtzahl aller Zeilen.", `In das leere Feld gehört nur die Anzahl für „${label}“, nicht die Gesamtzahl.`,
                { ...restD, tag: "Gesamtzahl eingetragen", short: "Das ist die Gesamtzahl, nicht eine Zeile." }),
              mk(total + sum(known), "Du hast addiert – gesucht ist, was bis zur Gesamtzahl fehlt.", "Die fehlende Zahl ist ein Teil der Gesamtzahl, sie muss also kleiner sein.",
                { ...restD, tag: "addiert", short: "Abziehen, nicht addieren." }),
              total % 10 < sum(known) % 10 && mk(v + 10, "Beim Abziehen ist der Zehnerübergang schiefgegangen.", `Rechne ${total} − ${sum(known)} noch einmal: Hier musst du über einen Zehner hinweg rechnen.`,
                { ...restD, tag: "Zehnerübergang", next: `Rechne ${total} − ${sum(known)} in Schritten: erst bis zum Zehner, dann weiter.`, short: "Beim Zehnerübergang verrechnet." }),
              total % 10 < sum(known) % 10 && mk(v - 10, "Beim Abziehen ist der Zehnerübergang schiefgegangen.", `Rechne ${total} − ${sum(known)} noch einmal: Hier musst du über einen Zehner hinweg rechnen.`,
                { ...restD, tag: "Zehnerübergang", next: `Rechne ${total} − ${sum(known)} in Schritten: erst bis zum Zehner, dann weiter.`, short: "Beim Zehnerübergang verrechnet." }),
            ], [
              mk(v + 1, "Rechne noch einmal nach.", "Irgendwo beim Addieren oder Abziehen ist etwas verrutscht.",
                { ...restD, row: 1, tag: "verrechnet", next: `Addiere die bekannten Zeilen noch einmal und ziehe die Summe von ${total} ab.`, short: "Um 1 verrechnet." }),
              mk(v - 1, "Rechne noch einmal nach.", "Irgendwo beim Addieren oder Abziehen ist etwas verrutscht.",
                { ...restD, row: 1, tag: "verrechnet", next: `Addiere die bekannten Zeilen noch einmal und ziehe die Summe von ${total} ab.`, short: "Um 1 verrechnet." }),
            ]))] : [String(data.values[k])]]),
            [[{ bold: "Gesamt" }], [{ bold: String(total) }]],
          ],
        }],
        `Bei „${data.labels[i]}“ fehlt die Anzahl. Welche Zeilen haben schon eine Anzahl?`,
        `${known.join(" + ")} = ${sum(known)}; ${total} − ${sum(known)} = ${data.values[i]}`,
        [
          L("Gesamtzahl", `Alle Anzahlen zusammen ergeben ${total}.`),
          L("Bekannte Zeilen", "Addiere die Zeilen, die schon dastehen.", `${known.join(" + ")} = ${sum(known)}`),
          L("Rest", "Was bis zur Gesamtzahl fehlt, gehört ins leere Feld.", `${total} − ${sum(known)} = ${v}`),
          L("Probe", "Zusammen muss wieder die Gesamtzahl herauskommen.", `${sum(known)} + ${v} = ${total}`),
        ],
      ), hintRetry: `Rechne zuerst ${known.join(" + ")}. Wie viel fehlt dann noch bis ${total}?` }],
    };
  }
  // Stufe 2: zwei fehlende Werte mit einer Zusatzangabe
  const [i, j] = sample(rng, data.labels.map((_, k) => k), 2).sort((x, y) => x - y);
  const d = data.values[i] - data.values[j];
  const hint2 = d === 0 ? `Bei „${data.labels[i]}“ und „${data.labels[j]}“ sind es gleich viele.`
    : d > 0 ? `Bei „${data.labels[i]}“ sind es ${d} mehr als bei „${data.labels[j]}“.`
      : `Bei „${data.labels[i]}“ sind es ${-d} weniger als bei „${data.labels[j]}“.`;
  const known = data.values.filter((_, k) => k !== i && k !== j);
  const both = total - sum(known);
  const small = Math.min(data.values[i], data.values[j]);
  const big = Math.max(data.values[i], data.values[j]);
  const splitHow = d === 0
    ? "Beide fehlenden Werte sind gleich. Teile deshalb den Rest für beide Felder durch 2."
    : "Nimm zuerst den Unterschied weg, dann ist der Rest für beide gleich groß – halbiere ihn.";
  const sd: Detail = { rule: d === 0
    ? "Wenn die beiden fehlenden Anzahlen gleich groß sind, bekommt jedes Feld die Hälfte des Rests."
    : "Erst den Rest für beide Felder berechnen, dann den Unterschied wegnehmen und halbieren.", next: splitHow, row: 2 };
  const gapMistakes = (other: number): Mistake[] => [
    mk(both, "Das sind beide fehlenden Werte zusammen. Teile sie so auf, dass die Zusatzangabe stimmt.", `Die ${both} bleiben für beide leeren Felder zusammen übrig – in ein Feld gehört nur ein Teil davon.`,
      { ...sd, tag: "nicht aufgeteilt", short: `Die ${both} gehören zu beiden Feldern zusammen.` }),
    mk(data.values[other], "Welches der beiden Felder bekommt die größere Anzahl?", "Du hast die beiden fehlenden Anzahlen wohl vertauscht.",
      { ...sd, row: 1, tag: "vertauscht", rule: d > 0 ? "Bei „… mehr als …“ bekommt die zuerst genannte Zeile die größere Anzahl." : "Bei „… weniger als …“ bekommt die zuerst genannte Zeile die kleinere Anzahl.",
        next: "Lies die Zusatzangabe noch einmal und prüfe, welche Zeile mehr bekommt.", short: `Das gehört zu „${data.labels[other]}“.` }),
    d !== 0 && mk(both / 2, "Die beiden Werte sind nicht gleich groß – beachte die Zusatzangabe.", "Du hast den Rest einfach halbiert. Laut Zusatzangabe sind die beiden Anzahlen aber verschieden.",
      { ...sd, tag: "einfach halbiert", short: "Erst den Unterschied wegnehmen, dann halbieren." }),
    d !== 0 && mk(both - Math.abs(d), "Den Unterschied abgezogen – jetzt noch halbieren.", "Du hast den Unterschied richtig abgezogen. Was übrig bleibt, gehört aber zu beiden Feldern.",
      { ...sd, tag: "nicht halbiert", next: "Teile das Ergebnis noch durch 2.", short: "Jetzt noch durch 2 teilen." }),
    d !== 0 && mk(Math.abs(d), "Das ist der Unterschied, nicht die Anzahl.", "Der Unterschied sagt, wie viele es bei einer Zeile mehr sind. Gesucht ist die Anzahl selbst.",
      { ...sd, row: 1, tag: "Unterschied eingetragen", short: "Das ist nur der Unterschied." }),
    mk(total, "Das ist die Gesamtzahl aller Zeilen.", "In das leere Feld gehört nur die Anzahl dieser einen Zeile.",
      { ...sd, row: 0, tag: "Gesamtzahl eingetragen", short: "Das ist die Gesamtzahl." }),
    mk(sum(known), "Das ist die Summe der bekannten Zeilen.", "Du hast die bekannten Zeilen addiert – das ist ein guter Zwischenschritt.",
      { ...sd, row: 0, tag: "nicht abgezogen", next: "Ziehe das noch von der Gesamtzahl ab.", short: "Noch von der Gesamtzahl abziehen." }),
  ].filter((item): item is Mistake => !!item);
  return {
    context: data.survey.title,
    intro: [text(`${data.survey.title}: ${who} ${hint2}`)],
    steps: [{ ...stepW(
      "Ergänze die beiden fehlenden Anzahlen.",
      [{
        t: "table",
        head: [[data.survey.head], ["Anzahl"]],
        rows: [
          ...data.labels.map((label, k): Inline[][] => [[label], k === i || k === j ? [numW(data.values[k], gapMistakes(k === i ? j : i))] : [String(data.values[k])]]),
          [[{ bold: "Gesamt" }], [{ bold: String(total) }]],
        ],
      }],
      `Bei „${data.labels[i]}“ und „${data.labels[j]}“ fehlt die Anzahl. Welche Zeilen haben schon eine Anzahl?`,
      `Übrig: ${total} − ${sum(known)} = ${both}. ${hint2} → ${data.values[i]} und ${data.values[j]}`,
      [
        L("Rest für beide", "Was nach den bekannten Zeilen übrig bleibt, gehört zu den beiden leeren Feldern.", [`${known.join(" + ")} = ${sum(known)}`, `${total} − ${sum(known)} = ${both}`]),
        L("Zusatzangabe", hint2),
        d === 0
          ? L("Aufteilen", "Beide sind gleich groß – halbieren.", `${both} : 2 = ${small}`)
          : L("Aufteilen", "Nimm den Unterschied weg und halbiere. Die größere Anzahl bekommt den Unterschied dazu.", [`(${both} − ${Math.abs(d)}) : 2 = ${small}`, `${small} + ${Math.abs(d)} = ${big}`]),
        L("Probe", `„${data.labels[i]}“: ${data.values[i]}, „${data.labels[j]}“: ${data.values[j]}.`, `${data.values[i]} + ${data.values[j]} = ${both}`),
      ],
    ), hintRetry: data.values.includes(sum(known))
      ? `Für die beiden leeren Felder bleiben zusammen ${both} übrig. Verteile diese ${both} passend zur Zusatzangabe.`
      : `Die bekannten Zeilen ergeben ${sum(known)}. Für die beiden leeren Felder bleiben zusammen ${both} übrig.` }],
  };
}

// ---------------------------------------------------------------------------
// daten-saeulendiagramm-zeichnen

/** typische falsche Säulenhöhen beim Zeichnen */
function drawMistakes(labels: string[], values: number[], i: number, axisStep: number, snap: number, horizontal = false, row = 1): Mistake[] {
  const v = values[i];
  const lineWhy = `Jede Linie der Achse steht für ${fmt(axisStep)}. Gehe von 0 aus in ${fmt(axisStep)}er-Schritten ${horizontal ? "nach rechts" : "nach oben"}, bis du beim Wert aus der Tabelle bist${axisStep > snap ? " – Werte dazwischen liegen genau zwischen zwei Linien" : ""}.`;
  const readNext = axisStep > snap
    ? `Gehe von 0 aus in ${fmt(axisStep)}er-Schritten ${horizontal ? "nach rechts" : "nach oben"} bis zur Linie unter dem Tabellenwert. Liegt der Wert dazwischen, setze die Säulenspitze genau in die Mitte zwischen dieser und der nächsten Linie.`
    : `Gehe von 0 aus Linie für Linie ${horizontal ? "nach rechts" : "nach oben"}, bis du beim Wert aus der Tabelle bist.`;
  const d: Detail = { rule: safe(v, `Jede Linie der Achse steht für ${fmt(axisStep)}.`, "Schau auf die Zahlen an der Achse: So viel ist eine Linie wert."),
    next: readNext, row };
  return [
    axisStep > 1 && mk(v * axisStep, `Jede Linie steht für ${fmt(axisStep)}, nicht für 1.`, "Du hast so viele Linien gezählt, wie der Wert groß ist.",
      { ...d, row: 0, tag: "Linie als 1", short: `Eine Linie ist ${fmt(axisStep)} wert.` }),
    ...[i - 1, i + 1].filter((j) => j >= 0 && j < values.length).map((j) =>
      mk(values[j], `Dieser Tabellenwert steht bei „${labels[j]}“. Prüfe noch einmal die Zeile „${labels[i]}“ und vergleiche sie mit deiner Säule.`, `Die Höhe ${values[j]} steht in der Nachbarzeile „${labels[j]}“. Prüfe, ob du für „${labels[i]}“ den richtigen Tabellenwert übernommen hast.`,
        { ...d, tag: "Zeile verrutscht?", rule: "Jede Säule bekommt den Wert aus ihrer eigenen Zeile.",
          next: `Lies den Wert in der Zeile „${labels[i]}“ ab und vergleiche ihn mit deiner Säule.`, short: `Dieser Wert steht in der Zeile „${labels[j]}“; prüfe die Zeile „${labels[i]}“.` })),
    mk(v + snap, "Knapp daneben – zähle die Linien noch einmal.", lineWhy, `Zähle die Linien noch einmal von 0 aus${axisStep > snap ? " – Werte dazwischen liegen genau zwischen zwei Linien" : ""}.`,
      { ...d, tag: "verzählt", short: `${fmt(snap)} zu ${horizontal ? "lang" : "hoch"}.` }),
    mk(v - snap, "Knapp daneben – zähle die Linien noch einmal.", lineWhy, `Zähle die Linien noch einmal von 0 aus${axisStep > snap ? " – Werte dazwischen liegen genau zwischen zwei Linien" : ""}.`,
      { ...d, tag: "verzählt", short: `${fmt(snap)} zu ${horizontal ? "kurz" : "niedrig"}.` }),
  ].filter((item): item is Mistake => !!item);
}

/** „„Hund““ bzw. „„Hund“ und „Katze““ – alle Beschriftungen mit dem Wert v */
const whichOf = (labels: string[], values: number[], v: number) => labels.filter((_, i) => values[i] === v).map((l) => `„${l}“`).join(" und ");

function saeulenZeichnen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const data = bigData(rng, 1, 130, 1440);
    const rounded = data.values.map((v) => Math.round(v / 100) * 100);
    const max = axisMax(rounded, 100);
    const roundD = (v: number): Detail => ({ rule: "Auf Hunderter: Zehnerziffer 0 bis 4 → abrunden, 5 bis 9 → aufrunden.", next: safe(Math.round(v / 100) * 100, `Schau in ${fmt(v)} auf die Zehnerziffer.`, "Schau auf die Zehnerziffer."), row: 1 });
    const bigValues = rounded.map((v, i) => barW(v, max, 100, drawMistakes(data.labels, rounded, i, 100, 100)));
    return {
      context: data.survey.title,
      intro: [{ t: "table", head: [[data.survey.head], [data.survey.unit]], rows: data.labels.map((label, i) => [[label], [fmt(data.values[i])]]) }],
      steps: [
        stepW(
          "Runde die Werte auf Hunderter.",
          [{ t: "table", head: [[data.survey.head], ["gerundet"]], rows: data.labels.map((label, i) => {
            const v = data.values[i];
            return [[label], [numW(rounded[i], [
              mk(Math.round(Math.round(v / 10) * 10 / 100) * 100, "Runde direkt – nicht erst auf Zehner.", "Du hast erst auf Zehner gerundet und dann weiter. Dabei kann die Zehnerziffer größer werden und falsch entscheiden.",
                { ...roundD(v), tag: "schrittweise gerundet", short: `Es zählt die Zehnerziffer ${Math.floor(v / 10) % 10} aus ${fmt(v)}.` }),
              mk(Math.floor(v / 100) * 100, "Schau auf die Zehnerziffer.", "Einfach abschneiden ist nicht runden.", { ...roundD(v), tag: "abgeschnitten", short: `Zehnerziffer ${Math.floor(v / 10) % 10} → aufrunden.` }),
              mk(Math.ceil(v / 100) * 100, "Schau auf die Zehnerziffer.", "Runden heißt nicht immer aufrunden.", { ...roundD(v), tag: "aufgerundet", short: `Zehnerziffer ${Math.floor(v / 10) % 10} → abrunden.` }),
              mk(Math.round(v / 10) * 10, "Das ist auf Zehner gerundet. Gesucht: Hunderter.", "Deine Zahl endet nur auf eine Null. Auf Hunderter gerundete Zahlen enden auf zwei Nullen.",
                { ...roundD(v), tag: "auf Zehner gerundet", short: "Das ist auf Zehner gerundet." }),
              mk(v, "Das ist noch der genaue Wert.", "Der Wert soll gerundet werden: Die Zehner und Einer werden zu 0.", { ...roundD(v), tag: "nicht gerundet", short: "Das ist noch nicht gerundet." }),
              mk(Math.round(v / 100), "Die Nullen am Ende gehören dazu.", "Gerundet bleibt die Zahl ungefähr gleich groß – die Stellen hinter den Hundertern werden zu Nullen, sie fallen nicht weg.",
                { ...roundD(v), tag: "Nullen fehlen", short: "Die Nullen am Ende fehlen." }),
            ])]];
          }) }],
          `Bei „${data.labels[0]}“ steht ${fmt(data.values[0])}. Wie lautet die Zehnerziffer dieser Zahl?`,
          data.labels.map((label, i) => `${label}: ${fmt(data.values[i])} ≈ ${fmt(rounded[i])}`).join(" · "),
          [
            L("Regel", "Beim Runden auf Hunderter entscheidet die Zehnerziffer. Zehner und Einer werden dann 0.", "0 bis 4 → ab, 5 bis 9 → auf"),
            L("Für jeden Wert", "Zehnerziffer ansehen, dann runden.", null, { t: "table", head: [[data.survey.head], ["Wert"], ["Zehnerziffer"], ["gerundet"]], rows: data.labels.map((label, i) => [[label], [fmt(data.values[i])], [`${Math.floor(data.values[i] / 10) % 10} → ${Math.floor(data.values[i] / 10) % 10 >= 5 ? "auf" : "ab"}`], [fmt(rounded[i])]]) }),
            L("Weiter", "Diese gerundeten Werte brauchst du gleich für das Säulendiagramm."),
          ],
        ),
        {
          ...stepW(
          "Zeichne das Säulendiagramm mit den gerundeten Werten: Ziehe jede Säule auf die richtige Höhe.",
          [keyLike({ t: "bars", orientation: "vertical", title: data.survey.title, labels: data.labels, values: bigValues, axisStep: 100, max, unit: data.survey.unit },
            { t: "bars", orientation: "horizontal", title: data.survey.title, labels: data.labels, values: bigValues, axisStep: 100, max, unit: data.survey.unit })],
          `Bei „${data.labels[0]}“: Zähle die Linien von 0 nach oben.`,
          data.labels.map((label, i) => `${label}: ${fmt(rounded[i])}`).join(" · "),
          [
            L("Achse", "Jede Linie der Achse steht für 100. Eine Säule für 700 reicht also bis zur 7. Linie."),
            L("Höhen", "Wert : 100 = Anzahl der Linien.", data.labels.map((label, i) => `${label}: ${fmt(rounded[i])} → ${rounded[i] / 100} ${rounded[i] === 100 ? "Linie" : "Linien"}`)),
            L("Kontrolle", `Die längste Säule: ${whichOf(data.labels, rounded, Math.max(...rounded))}. Die kürzeste: ${whichOf(data.labels, rounded, Math.min(...rounded))}.`),
          ],
          ),
          hintRetry: `Bei „${data.labels[0]}“ steht gerundet ${fmt(rounded[0])}. Das sind ${rounded[0] / 100} ${rounded[0] === 100 ? "Linie" : "Linien"} von 0 nach oben.`,
          keyInstruction: "Zeichne das Balkendiagramm mit den gerundeten Werten: Ziehe jeden Balken auf die richtige Länge.",
        },
      ],
    };
  }
  let data: Data;
  let axisStep: number;
  let snap = 1;
  if (level === 1) {
    data = { ...classData(rng, randInt(rng, 3, 4)), values: [] };
    data.values = data.labels.map(() => randInt(rng, 1, 10));
    axisStep = 1;
  } else if (rng() < 0.5) {
    data = schoolData(rng, randInt(rng, 4, 5), 3, 20);
    axisStep = 2;
  } else {
    data = schoolData(rng, randInt(rng, 4, 5), 5, 50, 5);
    axisStep = 5;
    snap = 5;
  }
  const max = Math.max(axisMax(data.values, axisStep), level === 1 ? 10 : 0);
  return {
    context: data.survey.title,
    intro: [{ t: "table", head: [[data.survey.head], ["Anzahl"]], rows: data.labels.map((label, i) => [[label], [String(data.values[i])]]) }],
    steps: [{ ...stepW(
      "Zeichne das Säulendiagramm: Ziehe jede Säule auf die richtige Höhe.",
      [{ t: "bars", orientation: "vertical", title: data.survey.title, labels: data.labels, values: data.values.map((v, i) => barW(v, max, snap, drawMistakes(data.labels, data.values, i, axisStep, snap), { snap })), axisStep, max, unit: data.survey.unit }],
      axisStep === 1
        ? `Zähle bei jeder Säule die Linien von 0 nach oben, zum Beispiel bei „${data.labels[0]}“.`
        : `Zähle bei jeder Säule die Linien von 0 nach oben, zum Beispiel bei „${data.labels[0]}“.${data.values.some((v) => v % axisStep) ? " Liegt der Wert zwischen zwei Linien, nimm die Mitte." : ""}`,
      data.labels.map((label, i) => `${label}: ${data.values[i]}`).join(" · "),
      [
        L("Achse", axisStep === 1 ? "Jede Linie der Achse steht für 1." : `Jede Linie der Achse steht für ${axisStep}.${data.values.some((v) => v % axisStep) ? " Ein Wert, der nicht auf einer Linie liegt, kommt genau in die Mitte zwischen zwei Linien." : ""}`),
        L("Fertiges Diagramm", "Jede Säule endet beim Wert aus der Tabelle.", null, keyless({ t: "bars", orientation: "vertical", title: data.survey.title, labels: data.labels, values: data.values, axisStep, max, unit: data.survey.unit })),
        L("Kontrolle", `Die höchste Säule: ${whichOf(data.labels, data.values, Math.max(...data.values))}. Die niedrigste: ${whichOf(data.labels, data.values, Math.min(...data.values))}.`),
      ],
    ), hintRetry: data.values[0] % axisStep === 0
      ? `So geht es bei jeder Säule, zum Beispiel bei „${data.labels[0]}“: Dort steht ${data.values[0]} in der Tabelle. Bei ${axisStep} pro Linie sind das ${data.values[0] / axisStep} ${data.values[0] === axisStep ? "Linie" : "Linien"} nach oben.`
      : `So geht es bei jeder Säule, zum Beispiel bei „${data.labels[0]}“: Dort steht ${data.values[0]} in der Tabelle, das liegt zwischen ${data.values[0] - axisStep / 2} und ${data.values[0] + axisStep / 2}. Setze die Säule genau in die Mitte zwischen diesen beiden Linien.` }],
  };
}

// ---------------------------------------------------------------------------
// daten-achse-einteilen

function achseEinteilen(level: Level, rng: Rng): Draft {
  const survey = pick(rng, level === 1 ? CLASS : level === 2 ? SCHOOL : BIG);
  const unit = survey.unit;
  // Variante A: Säule soll genau k Kästchen hoch werden
  if (rng() < 0.45) {
    const per = level === 1 ? pick(rng, [1, 2, 2, 3, 4, 5]) : level === 2 ? pick(rng, [2, 4, 5, 10, 20, 25]) : pick(rng, [25, 50, 100, 200, 250, 500]);
    const boxes = level === 1 ? randInt(rng, 3, Math.floor(20 / per)) : randInt(rng, 5, 12);
    const top = per * boxes;
    const dd: Detail = { rule: "Verteilen heißt teilen: Wert der höchsten Säule geteilt durch die Anzahl der Kästchen.", next: "Verteile den Wert der höchsten Säule gleichmäßig auf die Kästchen.", row: 1 };
    const probe: Detail = { ...dd, row: 2, next: "Mach die Probe: Anzahl der Kästchen mal dein Wert." };
    return {
      context: survey.title,
      steps: [stepW(
        `Diagramm „${survey.title}“: Die höchste Säule zeigt ${fmt(top)} ${unit} und soll genau ${boxes} Kästchen hoch werden.`,
        [text("1 Kästchen = ", numW(per, fill(per, [
          mk(top * boxes, "Nicht malnehmen – verteilen heißt teilen.", `Du hast ${fmt(top)} mit der Anzahl der Kästchen malgenommen. Dann wäre ein einziges Kästchen mehr wert als die ganze Säule.`, "Du hast malgenommen – dann wäre ein Kästchen mehr wert als die ganze Säule.",
            { ...dd, tag: "malgenommen", short: `Teilen: ${fmt(top)} : ${boxes}.` }),
          mk(top, `Das ist der ganze Wert. Verteile ihn auf ${boxes} Kästchen.`, `${fmt(top)} ist die Höhe der ganzen Säule, nicht eines Kästchens.`, "Das ist die Höhe der ganzen Säule, nicht eines Kästchens.",
            { ...dd, tag: "ganzer Wert", short: "Das ist die ganze Säule, nicht ein Kästchen." }),
          mk(boxes, "Das ist die Anzahl der Kästchen, nicht ihr Wert.", `Gesucht ist, wie viele ${unit} ein einzelnes Kästchen bedeutet.`,
            { ...dd, tag: "Anzahl der Kästchen", short: "Das ist die Anzahl, nicht der Wert." }),
          mk(per * 10, "Zu viele Nullen – mach die Probe.", `Prüfe: Anzahl der Kästchen mal dein Wert muss ${fmt(top)} ergeben. Bei dir kommt zehnmal so viel heraus.`, "Bei der Probe kommt zehnmal so viel heraus, wie die höchste Säule zeigt.",
            { ...probe, tag: "Null zu viel", short: "Eine Null zu viel." }),
          per % 10 === 0 && mk(per / 10, "Zu wenige Nullen – mach die Probe.", `Prüfe: Anzahl der Kästchen mal dein Wert muss ${fmt(top)} ergeben. Bei dir kommt nur ein Zehntel davon heraus.`, "Bei der Probe kommt nur ein Zehntel von dem heraus, was die höchste Säule zeigt.",
            { ...probe, tag: "Null fehlt", short: "Eine Null fehlt." }),
        ], [
          mk(top - boxes, "Nicht abziehen – verteilen heißt teilen.", "Du hast die Anzahl der Kästchen abgezogen.", { ...dd, tag: "abgezogen", short: `Teilen: ${fmt(top)} : ${boxes}.` }),
          mk(per + 1, "Mach die Probe: Kästchen mal dein Wert.", `Prüfe: Anzahl der Kästchen mal dein Wert muss ${fmt(top)} ergeben – bei dir kommt mehr heraus.`, "Bei der Probe kommt mehr heraus, als die höchste Säule zeigt.",
            { ...probe, tag: "verrechnet", short: "Um 1 zu groß." }),
          mk(per - 1, "Mach die Probe: Kästchen mal dein Wert.", `Prüfe: Anzahl der Kästchen mal dein Wert muss ${fmt(top)} ergeben – bei dir kommt weniger heraus.`, "Bei der Probe kommt weniger heraus, als die höchste Säule zeigt.",
            { ...probe, tag: "verrechnet", short: "Um 1 zu klein." }),
        ])), ` ${unit}`)],
        `Die Achse hat ${boxes} Kästchen. Wie viele ${unit} zeigt die höchste Säule?`,
        `${fmt(top)} : ${boxes} = ${fmt(per)}`,
        [
          L("Ausgangslage", `Die höchste Säule (${fmt(top)} ${unit}) soll genau ${boxes} Kästchen hoch werden.`),
          L("Verteilen", "Verteile den Wert gleichmäßig auf die Kästchen – also teilen.", `${fmt(top)} : ${boxes} = ${fmt(per)}`),
          L("Probe", "Kästchen mal Wert pro Kästchen ergibt wieder die höchste Säule.", `${boxes} · ${fmt(per)} = ${fmt(top)}`),
        ],
      )],
    };
  }
  // Variante B: beste Einteilung auswählen (größter Wert passt gerade noch)
  // Einteilungen je Aufgabe aus einer Leiter wählen: die richtige liegt mal vorn, mal in der Mitte, mal hinten
  const LADDER: number[][] = level === 1 ? [[1, 2, 5, 10], [1, 2, 5, 10], [2, 5, 10, 20]]
    : level === 2 ? [[2, 5, 10, 20], [2, 5, 10, 20], [5, 10, 20, 50]]
      : [[50, 100, 200, 500], [100, 200, 500, 1000], [20, 50, 100, 200]];
  const options = pick(rng, LADDER);
  for (let attempt = 0; attempt < 100; attempt++) {
    const boxes = pick(rng, level === 1 ? [6, 8, 10, 12] : [8, 10, 12, 15, 20]);
    // gewünschter Rang der richtigen Einteilung (gleichmäßig), dazu ein passender größter Wert
    const rank = randInt(rng, 0, 3);
    const floorValue = level === 1 ? 11 : level === 2 ? 25 : options[0] * 5;
    const ceilValue = level === 1 ? 20 : level === 2 ? 100 : options[3] * boxes;
    const low = Math.max(floorValue, rank === 0 ? 0 : options[rank - 1] * boxes + 1);
    const high = Math.min(ceilValue, options[rank] * boxes);
    if (low > high) continue;
    const exact = randInt(rng, low, high);
    const top = level === 3 ? Math.round(exact / 100) * 100 : exact;
    const fits = options.filter((s) => top <= s * boxes);
    if (!fits.length || top <= 0) continue;
    const best = fits[0];
    const hints = options.map((s, o) => {
      if (s === best) return null;
      const need = Math.ceil(top / s);
      const d = { rule: "Die höchste Säule muss auf die Achse passen – und soll dabei möglichst groß werden.", row: 1 };
      return s < best
        ? { option: o, message: `Mit ${fmt(s)} pro Kästchen bräuchte die höchste Säule ${need} Kästchen – es passen nur ${boxes}.`, why: top % s === 0
          ? `Mit ${fmt(s)} pro Kästchen braucht die höchste Säule ${need} Kästchen. Die Achse hat aber nur ${boxes} Kästchen, die Säule würde oben herausragen.`
          : `Mit ${fmt(s)} pro Kästchen reichen ${need - 1} Kästchen noch nicht für ${fmt(top)} – du brauchst ${need}. Die Achse hat aber nur ${boxes} Kästchen, die Säule würde oben herausragen.`,
          ...d, tag: "passt nicht", next: "Probiere eine größere Einteilung.", short: `Mit ${fmt(s)} bräuchte die Säule ${need} Kästchen.` }
        : { option: o, message: "Das passt, aber die Säulen werden unnötig klein.", why: `Mit ${fmt(s)} pro Kästchen braucht die höchste Säule nur ${need} von ${boxes} Kästchen. Das Diagramm wird klein und schlecht lesbar.`,
          ...d, tag: "zu klein gezeichnet", next: "Gibt es eine kleinere Einteilung, die auch noch passt?", short: `Mit ${fmt(s)} nur ${need} von ${boxes} Kästchen.` };
    });
    const selectLine = text("1 Kästchen = ", selW(options.map((o) => fmt(o)), options.indexOf(best), hints), ` ${unit}`);
    const smaller = options[options.indexOf(best) - 1];
    const why = `Mit ${fmt(best)} pro Kästchen braucht die höchste Säule ${Math.ceil(top / best)} Kästchen – das passt auf ${boxes}.${smaller === undefined ? " Eine kleinere Einteilung gibt es hier nicht." : ` Mit ${fmt(smaller)} pro Kästchen wären es ${Math.ceil(top / smaller)} Kästchen, also zu viele.`}`;
    const lead = `Diagramm „${survey.title}“: Der größte Wert ist ${fmt(exact)} ${unit}. Die Achse darf ${boxes} Kästchen hoch sein.`;
    const chooseWorked = [
      L("Höchste Säule", `Der größte Wert${level === 3 ? " (gerundet)" : ""} ist ${fmt(top)}. Die höchste Säule muss auf ${boxes} Kästchen passen.`),
      L("Probe", smaller === undefined ? "Angefangene Kästchen zählen mit. Die gewählte Einteilung passt, eine kleinere gibt es hier nicht." : "Angefangene Kästchen zählen mit. Die gewählte Einteilung passt, die nächstkleinere nicht mehr.", null, {
        t: "table", head: [["1 Kästchen ="], ["Kästchen für die höchste Säule"], ["passt?"]],
        rows: options.filter((s) => s === best || s === smaller).map((s) => [[fmt(s)], [top % s === 0 ? `${fmt(top)} : ${fmt(s)} = ${top / s}` : `${Math.floor(top / s)} volle + 1 angefangenes = ${Math.ceil(top / s)}`], [Math.ceil(top / s) <= boxes ? "ja" : "nein"]]),
      }),
      L("Auswählen", `Die kleinste Einteilung, die passt, ist **${fmt(best)}** – dann wird die höchste Säule möglichst groß.`),
    ];
    if (level === 3) {
      const zd = Math.floor(exact / 10) % 10;
      const rd: Detail = { rule: "Auf Hunderter: Zehnerziffer 0 bis 4 → abrunden, 5 bis 9 → aufrunden.", next: safe(top, `Schau in ${fmt(exact)} auf die Zehnerziffer.`, "Schau auf die Zehnerziffer."), row: 1 };
      return {
        context: survey.title,
        intro: [text(lead)],
        steps: [
          stepW("Runde den größten Wert zuerst auf Hunderter.", [text(`${fmt(exact)} ≈ `, numW(top, [
            mk(Math.floor(exact / 100) * 100, "Nicht abschneiden – schau auf die Zehnerziffer.", "Du hast die Zehner und Einer einfach weggelassen.", { ...rd, tag: "abgeschnitten", short: `Zehnerziffer ${zd} → aufrunden.` }),
            mk(Math.ceil(exact / 100) * 100, "Nicht immer aufrunden – schau auf die Zehnerziffer.", "Du hast aufgerundet.", { ...rd, tag: "aufgerundet", short: `Zehnerziffer ${zd} → abrunden.` }),
            mk(Math.round(exact / 10) * 10, "Das ist auf Zehner gerundet. Gesucht: Hunderter.", "Auf Hunderter gerundete Zahlen enden auf zwei Nullen.", { ...rd, tag: "auf Zehner gerundet", short: "Das ist auf Zehner gerundet." }),
            mk(exact, "Das ist noch der genaue Wert.", "Beim Runden werden Zehner und Einer zu 0.", { ...rd, tag: "nicht gerundet", short: "Das ist noch nicht gerundet." }),
            mk(Math.round(exact / 100), "Die Nullen am Ende gehören dazu.", "Gerundet bleibt die Zahl ungefähr gleich groß – die Stellen hinter den Hundertern werden zu Nullen, sie fallen nicht weg.",
              { ...rd, tag: "Nullen fehlen", short: "Die Nullen am Ende fehlen." }),
          ]))], `Schau in ${fmt(exact)} auf die Zehnerziffer. Welche Ziffer ist das?`, `${fmt(exact)} ≈ ${fmt(top)}`, [
            L("Regel", "Beim Runden auf Hunderter entscheidet die Zehnerziffer.", "0 bis 4 → ab, 5 bis 9 → auf"),
            L("Zehnerziffer", `In ${fmt(exact)} ist die Zehnerziffer ${zd}.`, [`${zd} ${zd >= 5 ? "≥" : "<"} 5 → ${zd >= 5 ? "aufrunden" : "abrunden"}`, `${fmt(exact)} ≈ ${fmt(top)}`]),
          ]),
          stepW("Wähle die Einteilung, bei der die höchste Säule möglichst groß wird, aber noch auf die Achse passt.", [selectLine], `Die Achse hat ${boxes} Kästchen. Zu welcher Einteilung passt die höchste Säule?`, why, chooseWorked),
        ],
      };
    }
    return {
      context: survey.title,
      intro: [text(lead)],
      steps: [stepW("Wähle die Einteilung, bei der die höchste Säule möglichst groß wird, aber noch auf die Achse passt.", [selectLine], `Die Achse hat ${boxes} Kästchen. Zu welcher Einteilung passt die höchste Säule?`, why, chooseWorked)],
    };
  }
  return achseEinteilen(level, rng);
}

// ---------------------------------------------------------------------------
// daten-diagramm-ablesen


function readMistakes(labels: string[], values: number[], i: number, axisStep: number, horizontal = false, max = Infinity, row = 1): Mistake[] {
  const v = values[i];
  const onLine = v % axisStep === 0;
  const d = onLine ? axisStep : axisStep / 2;
  const lo = Math.floor(v / axisStep) * axisStep;
  const go = horizontal ? "Geh genau vom Ende des Balkens senkrecht zur Achse" : "Geh genau vom Ende der Säule waagerecht zur Achse";
  const scaleWhy = (sx: number) => `Du hast so gelesen, als wäre jede Linie ${fmt(sx)} wert.`;
  const scale: Detail = { rule: safe(v, `Jede Linie steht hier für ${fmt(axisStep)}.`, "Schau auf die Zahlen an der Achse: So viel ist eine Linie wert."),
    next: "Schau auf die Zahlen an der Achse: Um wie viel wächst der Wert von Linie zu Linie?", row: 0 };
  const exact: Detail = { rule: values.some((x) => x % axisStep !== 0)
    ? `Vom Ende ${horizontal ? "des Balkens" : "der Säule"} genau zur Achse – liegt es zwischen zwei Linien, ist es genau die Mitte.`
    : `Vom Ende ${horizontal ? "des Balkens" : "der Säule"} genau ${horizontal ? "senkrecht" : "waagerecht"} zur Achse lesen.`,
    next: `${go} – ein Lineal hilft dabei.`, row };
  return [
    Number.isInteger(v / axisStep) && axisStep > 1 && mk(v / axisStep, `Jede Linie steht für ${fmt(axisStep)}, nicht für 1.`, `Du hast die Linien gezählt. Eine Linie ist aber ${fmt(axisStep)} wert.`,
      "Du hast die Linien gezählt. Eine Linie ist aber mehr als 1 wert.",
      { ...scale, tag: "Linien gezählt", next: "Rechne die Anzahl der Linien in Werte um – schau auf die Beschriftung der Achse.", short: `Eine Linie ist ${fmt(axisStep)} wert.` }),
    axisStep !== 10 && axisStep > 2 && mk(v / axisStep * 10, `Schau an die Achse: Eine Linie ist hier ${fmt(axisStep)} wert.`, scaleWhy(10), "Du hast mit einem falschen Wert pro Linie gelesen.",
      { ...scale, tag: "falsche Skala", short: `Eine Linie ist ${fmt(axisStep)} wert, nicht 10.` }),
    axisStep >= 50 && axisStep !== 100 && mk(v / axisStep * 100, `Schau an die Achse: Eine Linie ist hier ${fmt(axisStep)} wert.`, scaleWhy(100), "Du hast mit einem falschen Wert pro Linie gelesen.",
      { ...scale, tag: "falsche Skala", short: `Eine Linie ist ${fmt(axisStep)} wert, nicht 100.` }),
    !onLine && axisStep === 100 && mk(lo + 5, `Die Mitte zwischen ${fmt(lo)} und ${fmt(lo + 100)} ist nicht ${fmt(lo + 5)}.`,
      "„Genau in der Mitte“ heißt: die Hälfte des Abstands von einer Linie zur nächsten.",
      { ...exact, tag: "Mitte falsch", next: `Von ${fmt(lo)} bis ${fmt(lo + 100)} sind es 100 – wie viel ist die Hälfte davon?`, short: "Die Hälfte von 100 ist 50." }),
    ...[i - 1, i + 1].filter((j) => j >= 0 && j < values.length && values[j] !== v).map((j) =>
      mk(values[j], `Das ist der Wert von „${labels[j]}“.`, `Du hast ${horizontal ? "den Nachbarbalken" : "die Nachbarsäule"} abgelesen.`,
        { ...exact, tag: horizontal ? "Nachbarbalken" : "Nachbarsäule", next: `Such zuerst die Beschriftung „${labels[i]}“ und geh dann genau vom Ende ${horizontal ? "dieses Balkens" : "dieser Säule"} zur Achse.`,
          short: `Das ist ${horizontal ? "der Balken" : "die Säule"} „${labels[j]}“.` })),
    v + d <= max && mk(v + d, "Du hast an einer Nachbarlinie abgelesen.", `Du bist eine ${onLine ? "Linie" : "halbe Linie"} zu weit ${horizontal ? "nach rechts" : "nach oben"} gerutscht.`,
      { ...exact, tag: "Nachbarlinie", short: `${onLine ? "Eine Linie" : "Eine halbe Linie"} zu ${horizontal ? "weit" : "hoch"}.` }),
    mk(v - d, "Du hast an einer Nachbarlinie abgelesen.", `Du bist eine ${onLine ? "Linie" : "halbe Linie"} zu ${horizontal ? "weit links" : "tief"} gelandet.`,
      { ...exact, tag: "Nachbarlinie", short: `${onLine ? "Eine Linie" : "Eine halbe Linie"} zu ${horizontal ? "kurz" : "tief"}.` }),
  ].filter((item): item is Mistake => !!item);
}

/** wie readMistakes, bei sehr wenigen Fehlerwerten mit „zwei Linien daneben“ aufgefüllt */
function readMistakesFilled(labels: string[], values: number[], i: number, axisStep: number, horizontal: boolean, max: number, row: number): Mistake[] {
  const v = values[i];
  const why = "Du hast an einer anderen Linie abgelesen.";
  const next = `${horizontal ? "Geh genau vom Ende des Balkens senkrecht zur Achse" : "Geh genau vom Ende der Säule waagerecht zur Achse"} – ein Lineal hilft dabei.`;
  return fill(v, readMistakes(labels, values, i, axisStep, horizontal, max, row), [2, -2].map((k) => v + k * axisStep).filter((x) => x > 0 && x <= max)
    .map((x) => mk(x, "Lies noch einmal genau ab.", why, { tag: "verlesen", rule: "Vom Ende genau waagerecht bzw. senkrecht zur Achse lesen.", next, row, short: `Zwei Linien zu ${x > v ? "viel" : "wenig"}.` })), 3);
}

function diagrammAblesen(level: Level, rng: Rng): Draft {
  let data: Data;
  let axisStep: number;
  let orientation: "vertical" | "horizontal" = "vertical";
  if (level === 1) {
    axisStep = pick(rng, [1, 2]);
    data = axisStep === 1 ? classData(rng, 4) : { ...schoolData(rng, 4, 2, 20, 2) };
  } else if (level === 2) {
    const variant = pick(rng, [5, 10, 100]);
    axisStep = variant;
    // 5er-Skala: Werte auf den Linien; 10er/100er-Skala: auch genau zwischen zwei Linien
    data = variant === 5 ? schoolData(rng, 5, 5, 50, 5) : variant === 10 ? schoolData(rng, 5, 10, 70, 5) : bigData(rng, 50, 100, 900);
  } else {
    axisStep = pick(rng, [50, 100]);
    data = bigData(rng, axisStep / 2, 100, axisStep * 12);
    orientation = "horizontal";
  }
  // nur Werte, die auf einer Linie oder genau dazwischen liegen
  const readable = data.values.map((v) => v % axisStep === 0 || (v * 2) % axisStep === 0);
  const idx = data.labels.map((_, i) => i).filter((i) => readable[i]);
  const gapCount = level === 1 ? 2 : level === 2 ? 3 : data.labels.length;
  const asked = new Set(sample(rng, idx, Math.min(gapCount, idx.length)));
  const thing = orientation === "vertical" ? "Die Säule" : "Der Balken";
  const endsWord = orientation === "vertical" ? "die Säule" : "der Balken";
  const half = data.values.some((v) => v % axisStep !== 0);
  const askedSorted = [...asked].sort((a, b) => a - b);
  const readCalc = (v: number) => (v % axisStep === 0 ? fmt(v) : `${fmt(v - axisStep / 2)} + ${fmt(axisStep / 2)} = ${fmt(v)}`);
  const rowOf = (i: number) => (asked.size <= 3 ? 1 + askedSorted.indexOf(i) : 1);
  return {
    context: data.survey.title,
    steps: [{ ...stepW(
      "Lies die fehlenden Werte aus dem Diagramm ab und trage sie in die Tabelle ein.",
      [
        bars(data, axisStep, orientation),
        {
          t: "table",
          head: [[data.survey.head], [data.survey.unit]],
          rows: data.labels.map((label, i) => [[label], asked.has(i) ? [numW(data.values[i], readMistakesFilled(data.labels, data.values, i, axisStep, orientation === "horizontal", axisMax(data.values, axisStep), rowOf(i)))] : [fmt(data.values[i])]]),
        },
      ],
      `Bei „${data.labels[askedSorted[0]]}“: Geh vom Ende ${orientation === "vertical" ? "der Säule" : "des Balkens"} zur Achse.${half ? " Liegt das Ende zwischen zwei Linien, nimm die Mitte." : ""}`,
      [...asked].sort((a, b) => a - b).map((i) => `${data.labels[i]}: ${fmt(data.values[i])}`).join(" · "),
      [
        L("Achse", `Jede Linie steht für ${fmt(axisStep)}.${half ? ` Die Mitte zwischen zwei Linien ist ${fmt(axisStep / 2)} mehr als die Linie darunter.` : ""}`),
        ...(asked.size <= 3
          ? askedSorted.map((i) => L(data.labels[i], `${thing} ${barRead(data.values[i], axisStep)}.`, readCalc(data.values[i])))
          : [
            L("Ablesen", `Geh bei jedem ${orientation === "vertical" ? "Säulenende" : "Balkenende"} genau zur Achse: auf einer Linie direkt ablesen, in der Mitte die Linie darunter plus ${fmt(axisStep / 2)}.`,
              askedSorted.map((i) => `${data.labels[i]}: ${readCalc(data.values[i])}`)),
          ]),
      ],
    ), hintRetry: data.values[askedSorted[0]] % axisStep === 0
      ? `Bei „${data.labels[askedSorted[0]]}“ endet ${endsWord} genau auf einer Linie. Zähle vom Nullpunkt bis dorthin und rechne jede Linie als ${fmt(axisStep)}.`
      : `Bei „${data.labels[askedSorted[0]]}“ endet ${endsWord} zwischen ${fmt(data.values[askedSorted[0]] - axisStep / 2)} und ${fmt(data.values[askedSorted[0]] + axisStep / 2)}. Welche Zahl liegt genau in der Mitte?` }],
  };
}

// ---------------------------------------------------------------------------
// daten-diagramm-auswerten

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTH_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const SEASONS: { name: string; months: number[] }[] = [
  { name: "Frühling", months: [2, 3, 4] },
  { name: "Sommer", months: [5, 6, 7] },
  { name: "Herbst", months: [8, 9, 10] },
  { name: "Winter", months: [11, 0, 1] },
];

function diagrammAuswerten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const data = classData(rng, randInt(rng, 4, 5), true);
    const most = rng() < 0.6;
    const target = most ? Math.max(...data.values) : Math.min(...data.values);
    const i = data.values.indexOf(target);
    const opposite = data.values.indexOf(most ? Math.min(...data.values) : Math.max(...data.values));
    const hints = data.labels.map((label, o) => {
      if (o === i) return null;
      const d = { rule: most ? "Am häufigsten = höchste Säule bzw. längster Balken." : "Am seltensten = niedrigste Säule bzw. kürzester Balken." };
      if (o === opposite) {
        return { option: o, message: most ? "Das ist die niedrigste Säule – gefragt ist die höchste." : "Das ist die höchste Säule – gefragt ist die niedrigste.", why: `Du hast das Gegenteil gewählt: Gesucht ist, was am ${most ? "häufigsten" : "seltensten"} gewählt wurde.`,
          ...d, tag: "Gegenteil gewählt", next: "Lies die Frage noch einmal.", row: 0, short: `Gesucht ist die ${most ? "höchste" : "niedrigste"} Säule.` };
      }
      return { option: o, message: `„${label}“ ist nicht die ${most ? "höchste" : "niedrigste"} Säule.`, why: `„${label}“ hat ${data.values[o]} ${data.survey.unit}. Es gibt noch eine Säule, die ${most ? "höher" : "niedriger"} ist.`,
        ...d, tag: most ? "nicht die höchste" : "nicht die niedrigste", next: "Vergleiche die Enden aller Säulen – ein Lineal quer über das Diagramm hilft.", row: 1,
        short: `„${label}“ hat ${data.values[o]} – es gibt ${most ? "mehr" : "weniger"}.` };
    });
    const orientation: "vertical" | "horizontal" = pick(rng, ["vertical", "horizontal"]);
    const chart = bars(data, 1, orientation);
    return {
      context: data.survey.title,
      steps: [{ ...stepW(
        most ? data.survey.most : data.survey.least,
        [chart, text(`${most ? "Am häufigsten" : "Am seltensten"}: `, selW(data.labels, i, hints))],
        `Vergleiche zuerst „${data.labels[0]}“ und „${data.labels[1]}“. ${orientation === "vertical" ? `Welche der ${data.labels.length} Säulen ist ${most ? "höher" : "niedriger"}?` : `Welcher der ${data.labels.length} Balken ist ${most ? "länger" : "kürzer"}?`}`,
        `„${data.labels[i]}“ hat mit ${target} den ${most ? "größten" : "kleinsten"} Wert.`,
        [
          L("Was ist gesucht?", most ? "Am häufigsten gewählt heißt: die höchste Säule bzw. der längste Balken." : "Am seltensten gewählt heißt: die niedrigste Säule bzw. der kürzeste Balken."),
          L("Werte ablesen", "Lies alle Werte ab.", data.labels.map((label, k) => `${label}: ${data.values[k]}`)),
          L("Vergleichen", `Der ${most ? "größte" : "kleinste"} Wert ist ${target}.`),
        ],
      ), hintRetry: `Lies zuerst „${data.labels[0]}“ und „${data.labels[1]}“ ab: ${data.values[0]} und ${data.values[1]}. Vergleiche dann mit den übrigen ${orientation === "horizontal" ? "Balken" : "Säulen"}.` }],
    };
  }
  if (level === 2) {
    const data = schoolData(rng, randInt(rng, 4, 5), 10, 70, 5);
    const [a, b] = sample(rng, data.labels.map((_, k) => k), 2).sort((x, y) => data.values[y] - data.values[x]);
    const va = data.values[a];
    const vb = data.values[b];
    const unit = data.survey.unit;
    const readWhy = "Eine der beiden Säulen hast du falsch abgelesen.";
    const readAlt = readWhy;
    const rdD = (value: number): Detail => ({ rule: safe(value, "Jede Linie steht für 10, die Mitte zwischen zwei Linien liegt genau dazwischen.", "Schau auf die Zahlen an der Achse: So viel ist eine Linie wert."),
      next: "Geh genau vom Ende jeder Säule waagerecht zur Achse und lies beide Werte noch einmal ab.", row: 1 });
    const readErrors = (value: number): Mistake[] => [
      mk(value / 10, "Jede Linie steht für 10, nicht für 1.", "Du hast mit der Anzahl der Linien gerechnet. Eine Linie ist aber 10 wert.", "Du hast mit der Anzahl der Linien gerechnet. Eine Linie ist aber mehr als 1 wert.",
        { ...rdD(value), row: 0, tag: "Linien gezählt", next: "Lies die Werte an der Achse ab.", short: "Eine Linie ist 10 wert." }),
      mk(value + 10, "Lies beide Säulen noch einmal genau ab.", readWhy, readAlt, { ...rdD(value), tag: "verlesen", short: "Eine Säule ist um eine Linie verlesen." }),
      mk(value - 10, "Lies beide Säulen noch einmal genau ab.", readWhy, readAlt, { ...rdD(value), tag: "verlesen", short: "Eine Säule ist um eine Linie verlesen." }),
    ];
    const lines = [
      L("Ablesen", `„${data.labels[a]}“ ${barRead(va, 10)}, „${data.labels[b]}“ ${barRead(vb, 10)}.`, [`${data.labels[a]}: ${va}`, `${data.labels[b]}: ${vb}`]),
    ];
    const opD: Detail = { rule: "", next: "", row: 2 };
    if (rng() < 0.5) {
      return {
        context: data.survey.title,
        steps: [{ ...stepW(
          "Lies zwei Werte ab und bestimme den Unterschied.",
          [bars(data, 10), text(`Bei „${data.labels[a]}“ sind es `, numW(va - vb, fill(va - vb, [
            ...dflt<Mistake>({ ...opD, rule: "„Wie viele mehr“: größerer Wert − kleinerer Wert.", next: `Rechne: Wert von „${data.labels[a]}“ minus Wert von „${data.labels[b]}“.` }, [
              mk(va + vb, "Das ist die Summe. Gesucht ist der Unterschied.", "„Wie viele mehr“ fragt nach dem Unterschied – nicht nach „zusammen“.", { tag: "addiert", short: "Abziehen, nicht addieren." }),
              mk(va, `Das ist nur der Wert von „${data.labels[a]}“.`, "Du hast nur eine Säule abgelesen. Gesucht ist, wie viele es mehr sind.", { tag: "nur eine Säule", short: `Davon noch ${vb} abziehen.` }),
              mk(vb, `Das ist nur der Wert von „${data.labels[b]}“.`, "Du hast nur eine Säule abgelesen. Gesucht ist, wie viele es mehr sind.", { tag: "nur eine Säule", short: `Das ist nur „${data.labels[b]}“.` }),
            ]) as Mistake[],
            ...readErrors(va - vb),
          ], [
            mk(va - vb + 5, "Lies beide Säulen noch einmal genau ab.", readWhy, readAlt, { ...rdD(va - vb), tag: "verlesen", short: "Eine Säule ist verlesen." }),
            mk(va - vb + 20, "Lies beide Säulen noch einmal genau ab.", readWhy, readAlt, { ...rdD(va - vb), tag: "verlesen", short: "Eine Säule ist verlesen." }),
            mk((va - vb) * 10, "Rechne noch einmal nach: größerer minus kleinerer Wert.", readWhy, readAlt, { ...rdD(va - vb), row: 0, tag: "Null zu viel", short: "Eine Null zu viel." }),
          ])), ` ${unit} mehr als bei „${data.labels[b]}“.`)],
          `Lies zuerst „${data.labels[a]}“ an der Achse ab. Wo endet die Säule von „${data.labels[b]}“?`,
          `${va} − ${vb} = ${va - vb}`,
          [L("Achse", "Jede Linie steht für 10."), ...lines, L("Unterschied", "Größerer Wert minus kleinerer Wert.", `${va} − ${vb} = ${va - vb}`)],
        ), hintRetry: `Bei „${data.labels[a]}“ sind es ${va}, bei „${data.labels[b]}“ sind es ${vb}. Wie viele mehr sind es bei „${data.labels[a]}“?` }],
      };
    }
    return {
      context: data.survey.title,
      steps: [{ ...stepW(
        "Lies zwei Werte ab und addiere sie.",
        [bars(data, 10), text(`„${data.labels[a]}“ und „${data.labels[b]}“ zusammen: `, numW(va + vb, [
          ...dflt<Mistake>({ ...opD, rule: "„Zusammen“ heißt: addieren.", next: "Lies beide Werte ab und addiere sie." }, [
            mk(va - vb, "Das ist der Unterschied. Gesucht ist die Summe.", "Du hast abgezogen statt addiert.", { tag: "abgezogen", short: "Addieren, nicht abziehen." }),
            mk(va, `Das ist nur der Wert von „${data.labels[a]}“.`, "Du hast nur eine Säule abgelesen. Gesucht sind beide zusammen.", { tag: "nur eine Säule", short: `Dazu kommen noch ${vb}.` }),
            mk(vb, `Das ist nur der Wert von „${data.labels[b]}“.`, "Du hast nur eine Säule abgelesen. Gesucht sind beide zusammen.", { tag: "nur eine Säule", short: `Dazu kommen noch ${va}.` }),
          ]) as Mistake[],
          ...readErrors(va + vb),
        ]), ` ${unit}`)],
        `Lies zuerst „${data.labels[a]}“ an der Achse ab. Welche Zahl steht bei „${data.labels[b]}“?`,
        `${va} + ${vb} = ${va + vb}`,
        [L("Achse", "Jede Linie steht für 10."), ...lines, L("Zusammen", "Addiere die beiden Werte.", `${va} + ${vb} = ${va + vb}`)],
      ), hintRetry: `Bei „${data.labels[a]}“ sind es ${va}, bei „${data.labels[b]}“ sind es ${vb}. Wie viel ist das zusammen?` }],
    };
  }
  const kind = pick(rng, ["wahl", "monate", "schwelle"]);
  if (kind === "wahl") {
    const cls = pick(rng, [["5a", 31], ["5b", 30], ["5c", 28], ["5d", 29], ["5e", 27]] as const);
    const k = randInt(rng, 3, 4);
    const names = sample(rng, NAMES, k);
    const votes = composition(rng, cls[1], k, 2, cls[1] - 5, true);
    const total = cls[1];
    const need = Math.floor(total / 2) + 1;
    const top = votes.indexOf(Math.max(...votes));
    const hasMajority = votes[top] >= need;
    const midpointRule = "Endet eine Säule genau zwischen zwei Linien, liegt ihr Wert 1 Stimme über der unteren Linie.";
    const addWhy = `Lies jede Säule einzeln ab: Jede Linie steht für 2 Stimmen; ${midpointRule.toLocaleLowerCase("de")} Addiere dann alle Stimmen.`;
    const halfWhy = `„Mehr als die Hälfte“: Rechne zuerst die Hälfte aus – ${total} : 2${total % 2 ? " ergibt eine Zahl mit einer halben Stimme" : ""}. Die Mehrheit ist die kleinste ganze Zahl, die noch darüber liegt.`;
    const tD: Detail = { rule: "Insgesamt = alle Säulen zusammen.", next: addWhy, row: 1 };
    const hD: Detail = { rule: "Mehrheit: mehr als die Hälfte – die kleinste ganze Zahl über der Hälfte.", next: `Rechne zuerst die Hälfte von ${total} aus.`, row: 2 };
    return {
      context: "wahl: " + cls[0],
      steps: [{ ...stepW(
        `Klassensprecherwahl in der ${cls[0]}: Jedes Kind hat eine Stimme. Wer mehr als die Hälfte der Stimmen hat, hat die Mehrheit.`,
        [
          { t: "bars", orientation: "vertical", title: `Klassensprecherwahl ${cls[0]}`, labels: names, values: votes, axisStep: 2, max: axisMax(votes, 2), unit: "Stimmen" },
          text("Stimmen insgesamt: ", numW(total, [
            mk(total + 2, "Lies die Säulen noch einmal genau ab.", "Eine Säule hast du falsch abgelesen.", { ...tD, row: 0, tag: "verlesen", short: "Eine Säule ist um eine Linie verlesen." }),
            mk(total - 2, "Lies die Säulen noch einmal genau ab.", "Eine Säule hast du falsch abgelesen.", { ...tD, row: 0, tag: "verlesen", short: "Eine Säule ist um eine Linie verlesen." }),
            mk(votes[top], "Das sind nur die Stimmen der höchsten Säule.", "Gefragt sind alle Stimmen zusammen.", { ...tD, tag: "nur eine Säule", short: "Alle Säulen addieren." }),
            mk(total - Math.min(...votes), "Hast du eine Säule vergessen?", "Deine Summe ist genau um eine Säule zu klein.", { ...tD, tag: "Säule vergessen", short: "Eine Säule fehlt in der Summe." }),
            mk(k, "Das ist die Anzahl der Kinder, die gewählt werden konnten.", "Gefragt sind die Stimmen, nicht die Anzahl der Säulen.", { ...tD, tag: "Säulen gezählt", short: "Gezählt werden Stimmen, nicht Säulen." }),
          ])),
          text("Mehrheit heißt: mindestens ", numW(need, [
            mk(total / 2, "Genau die Hälfte reicht nicht – es müssen mehr als die Hälfte sein.", halfWhy, { ...hD, tag: "genau die Hälfte", short: "Genau die Hälfte reicht nicht." }),
            mk(Math.floor(total / 2), "Das ist höchstens die Hälfte. Es müssen mehr als die Hälfte sein.", halfWhy, { ...hD, tag: "höchstens die Hälfte", short: "Das ist noch nicht mehr als die Hälfte." }),
            mk(need + 1, "Prüfe, ob auch eine kleinere Zahl schon mehr als die Hälfte ist.", halfWhy, { ...hD, tag: "zu groß", short: `Schon ${need} ist mehr als die Hälfte.` }),
            mk(total, "Dafür bräuchte man alle Stimmen.", `Für die Mehrheit braucht man nicht alle Stimmen, sondern nur mehr als die Hälfte. ${halfWhy}`, { ...hD, tag: "alle Stimmen", short: "Mehr als die Hälfte reicht." }),
          ]), " Stimmen"),
          text(`Hat ${names[top]} die Mehrheit? `, selW(["ja", "nein"], hasMajority ? 0 : 1, [{
            option: hasMajority ? 1 : 0,
            message: `Vergleiche die Stimmen von ${names[top]} mit der Zahl für die Mehrheit.`,
            why: `${names[top]} hat ${votes[top]} Stimmen. Die Mehrheit hat, wer mindestens so viele Stimmen hat, wie du darüber ausgerechnet hast.`,
            tag: "falsch verglichen", rule: "Mehrheit: mindestens so viele Stimmen wie die Zahl für die Mehrheit.", next: "Vergleiche die beiden Zahlen.", row: 3,
            short: `${votes[top]} ist ${hasMajority ? "mindestens" : "weniger als"} ${need}.`,
          }])),
        ],
        `Zähle zuerst alle Stimmen zusammen. Wie viele braucht eine Person für die Mehrheit?`,
        `${votes.join(" + ")} = ${total}; mehr als die Hälfte (${total % 2 ? `${Math.floor(total / 2)} und eine halbe` : fmt(total / 2)}) heißt mindestens ${need}. ${names[top]} hat ${votes[top]} → ${hasMajority ? "ja" : "nein"}.`,
        [
          L("Ablesen", `Jede Linie steht für 2 Stimmen. ${midpointRule}`, names.map((name, i) => `${name}: ${votes[i]}`)),
          L("Insgesamt", "Addiere alle Stimmen.", `${votes.join(" + ")} = ${total}`),
          L("Hälfte", `Die Hälfte von ${total} ist ${total % 2 ? `${Math.floor(total / 2)} und eine halbe Stimme` : fmt(total / 2)}. Mehr als die Hälfte heißt: die nächste ganze Zahl darüber.`, `mindestens ${need}`),
          L("Vergleichen", `${names[top]} hat ${votes[top]} Stimmen.`, `${votes[top]} ${hasMajority ? "≥" : "<"} ${need} → ${hasMajority ? "ja" : "nein"}`),
        ],
      ), hintRetry: `Die ersten beiden Säulen zeigen ${votes[0]} und ${votes[1]} Stimmen. Addiere so alle Säulen zur Gesamtzahl.` }],
    };
  }
  if (kind === "monate") {
    const values = composition(rng, CLASS_SIZE, 12, 0, 6);
    const season = pick(rng, SEASONS);
    const parts = season.months.map((m) => values[m]);
    const shifted = season.months.map((m) => values[(m + 1) % 12]);
    const monthsText = season.months.map((m) => MONTHS[m]).join(", ");
    const addWhy = `Lies die drei Monate ${monthsText} einzeln ab (jede Linie steht für 1 Kind) und addiere sie.`;
    const mD: Detail = { rule: `Zum ${season.name} gehören genau drei Monate – jeden einzeln ablesen, dann addieren.`, next: addWhy, row: 2 };
    return {
      context: "Geburtsmonate der 5a",
      steps: [{ ...stepW(
        `Wie viele Kinder der 5a haben im ${season.name} (${monthsText}) Geburtstag?`,
        [{ t: "bars", orientation: "vertical", title: "Geburtsmonate der 5a", labels: MONTH_SHORT, values, axisStep: 1, max: axisMax(values, 1), unit: "Kinder" }, text(`Im ${season.name}: `, numW(sum(parts), fill(sum(parts), [
          ...parts.map((p) => mk(sum(parts) - p, "Hast du einen Monat vergessen?", `Zum ${season.name} gehören drei Monate – einer fehlt in deiner Summe.`, { ...mD, tag: "Monat vergessen", short: "Ein Monat fehlt in der Summe." })),
          mk(sum(shifted), "Die Monate sind um einen verrutscht.", "Du hast die Säulen neben den gesuchten Monaten abgelesen.",
            { ...mD, row: 1, tag: "Monate verrutscht", next: `Achte auf die Beschriftung unter den Säulen: ${season.months.map((m) => MONTH_SHORT[m]).join(", ")}.`, short: "Die Monate sind um einen verrutscht." }),
          mk(CLASS_SIZE, "Das sind alle Kinder der Klasse.", `Gefragt sind nur die Kinder, die im ${season.name} Geburtstag haben.`, { ...mD, row: 0, tag: "alle Kinder", short: "Nur die drei Monate zählen." }),
          mk(season.months.length, "Das ist die Anzahl der Monate, nicht der Kinder.", "Gefragt ist, wie viele Kinder in diesen Monaten Geburtstag haben.", { ...mD, row: 0, tag: "Monate gezählt", short: "Gezählt werden Kinder, nicht Monate." }),
          mk(sum(parts) + 1, "Lies die drei Säulen noch einmal genau ab.", "Eine Säule hast du falsch abgelesen, oder beim Addieren ist etwas verrutscht.", { ...mD, row: 1, tag: "verlesen", short: "Um 1 daneben." }),
          mk(sum(parts) - 1, "Lies die drei Säulen noch einmal genau ab.", "Eine Säule hast du falsch abgelesen, oder beim Addieren ist etwas verrutscht.", { ...mD, row: 1, tag: "verlesen", short: "Um 1 daneben." }),
        ], [
          mk(sum(parts) + 2, "Lies die drei Säulen noch einmal genau ab.", "Eine Säule hast du falsch abgelesen, oder beim Addieren ist etwas verrutscht.", { ...mD, row: 1, tag: "verlesen", short: "Um 2 daneben." }),
          mk(sum(parts) - 2, "Lies die drei Säulen noch einmal genau ab.", "Eine Säule hast du falsch abgelesen, oder beim Addieren ist etwas verrutscht.", { ...mD, row: 1, tag: "verlesen", short: "Um 2 daneben." }),
        ])), " Kinder")],
        `Beginne bei „${MONTH_SHORT[season.months[0]]}“: Wo endet die Säule an der Achse?`,
        season.months.map((m) => `${MONTH_SHORT[m]} ${values[m]}`).join(" + ") + ` = ${sum(parts)}`,
        [
          L("Monate", `Zum ${season.name} gehören ${monthsText}.`),
          L("Ablesen", "Jede Linie steht für 1 Kind.", season.months.map((m) => `${MONTH_SHORT[m]}: ${values[m]}`)),
          L("Addieren", "Zähle die drei Monate zusammen.", `${parts.join(" + ")} = ${sum(parts)}`),
        ],
      ), hintRetry: `Bei „${MONTH_SHORT[season.months[0]]}“ endet die Säule bei ${values[season.months[0]]}. Addiere dann die beiden anderen Monate dazu.` }],
    };
  }
  const data = bigData(rng, 50, 100, 1100);
  const threshold = 100 * randInt(rng, 3, 9);
  const values = data.values.map((v) => (v === threshold ? v + 50 : v));
  const count = values.filter((v) => v > threshold).length;
  const shown: Data = { ...data, values };
  const over = shown.labels.filter((_, i) => values[i] > threshold);
  const countWhy = `Leg ein Lineal waagerecht an die Linie ${fmt(threshold)} und zähle nur die Säulen, die darüber hinausragen.`;
  const cD: Detail = { rule: "„Mehr als …“: Nur Säulen, die über die Linie hinausragen, zählen.", next: countWhy, row: 1 };
  return {
    context: data.survey.title,
    steps: [{ ...stepW(
      `${data.survey.title}: Bei wie vielen Säulen sind es mehr als ${fmt(threshold)} ${data.survey.unit}?`,
      [bars(shown, 100), text("Anzahl: ", numW(count, [
        mk(values.length - count, "Das sind die Säulen unterhalb. Gesucht: mehr als …", "Du hast die Säulen gezählt, die unter der Linie bleiben.", { ...cD, tag: "unterhalb gezählt", short: "Gezählt werden die Säulen darüber." }),
        mk(values.length, "Das sind alle Säulen.", `Nicht jede Säule ist höher als ${fmt(threshold)}.`, { ...cD, tag: "alle gezählt", short: "Nur die Säulen über der Linie zählen." }),
        mk(count + 1, "Eine Säule zu viel – prüfe die Säulen nah an der Linie.", "Eine Säule, die knapp unter der Linie endet, zählt nicht mit.", { ...cD, tag: "eine zu viel", short: "Eine Säule bleibt knapp darunter." }),
        mk(count - 1, "Eine Säule fehlt – prüfe die Säulen nah an der Linie.", "Auch eine Säule, die nur knapp über die Linie ragt, zählt mit.", { ...cD, tag: "eine vergessen", short: "Eine Säule ragt knapp darüber." }),
        mk(values.filter((v) => v > threshold - 100).length, "Falsche Linie – das ist die Linie darunter.", `Du hast an der Linie ${fmt(threshold - 100)} gezählt.`,
          { ...cD, row: 0, tag: "falsche Linie", next: `Suche an der Achse genau die Linie ${fmt(threshold)}.`, short: `Die Linie ist ${fmt(threshold)}, nicht ${fmt(threshold - 100)}.` }),
        mk(values.filter((v) => v > threshold + 100).length, "Falsche Linie – das ist die Linie darüber.", `Du hast an der Linie ${fmt(threshold + 100)} gezählt.`,
          { ...cD, row: 0, tag: "falsche Linie", next: `Suche an der Achse genau die Linie ${fmt(threshold)}.`, short: `Die Linie ist ${fmt(threshold)}, nicht ${fmt(threshold + 100)}.` }),
        mk(Math.max(...values), "Gefragt ist die Anzahl der Säulen, nicht ein Wert.", "Du hast einen Wert aus dem Diagramm abgelesen. Gefragt ist aber, wie viele Säulen es sind.",
          { ...cD, row: 2, tag: "Wert statt Anzahl", short: "Gezählt werden Säulen." }),
        mk(threshold, "Das ist die Grenze aus der Frage.", `${fmt(threshold)} ist die Linie, an der du vergleichst. Gefragt ist, wie viele Säulen darüber hinausragen.`,
          { ...cD, row: 2, tag: "Grenze eingetragen", short: "Gezählt werden Säulen." }),
      ], {}, []))],
      `Suche die Linie ${fmt(threshold)} und zähle die Säulen, die darüber hinausragen.`,
      `Über ${fmt(threshold)}: ${shown.labels.filter((_, i) => values[i] > threshold).join(", ") || "keine"} → ${count}`,
      [
        L("Linie suchen", `Suche an der Achse die Linie ${fmt(threshold)} und denk sie dir quer durch das Diagramm.`),
        L("Darüber", over.length ? "Diese Säulen ragen über die Linie:" : "Keine Säule ragt über diese Linie.", over.length ? over.join(", ") : null),
        L("Zählen", "Zähle diese Säulen.", `${count} ${count === 1 ? "Säule" : "Säulen"}`),
      ],
    ), hintRetry: over.length
      ? `Die Säule „${over[0]}“ ragt über die Linie ${fmt(threshold)} hinaus. Vergleiche so jede weitere Säule mit dieser Linie.`
      : `Prüfe die Säule, die der Linie ${fmt(threshold)} am nächsten kommt. Liegt ihr Ende darüber oder darunter?` }],
  };
}

// ---------------------------------------------------------------------------
// daten-kreisdiagramm-schablone (Zusatz)

/** Zusammenhang, in dem genau `total` Personen befragt werden können: bis 31 eine Gruppe aus der 5a, darüber der Jahrgang */
function surveyForTotal(rng: Rng, total: number, k: number): Survey {
  if (total <= CLASS_SIZE) {
    const item = pick(rng, CLASS.filter((entry) => fits(entry, k)));
    return { ...item, title: item.title.replace(" der 5a", " einer Gruppe der 5a") };
  }
  return pick(rng, SCHOOL.filter((entry) => entry.unit === "Kinder" && fits(entry, k)));
}

function kreisdiagramm(level: Level, rng: Rng): Draft {
  const parts = pick(rng, [20, 24]);
  const k = randInt(rng, 3, 4);
  // Gesamtzahl der Befragten zuerst festlegen (Stufe 2/3: Teiler bzw. Vielfaches der Teile), dann einen dazu passenden Zusammenhang wählen
  const factorOptions: [string, number][] = parts === 20 ? [["mal", 2], ["mal", 4], ["durch", 2], ["durch", 3]] : [["mal", 2], ["mal", 3], ["durch", 2], ["durch", 3]];
  const [op, f] = level === 1 ? ["", 1] : pick(rng, factorOptions);
  const total = level === 1 ? parts : op === "mal" ? parts / f : parts * f;
  const survey = surveyForTotal(rng, total, k);
  const labels = chooseLabels(rng, survey, k);
  if (level === 1) {
    const counts = composition(rng, parts, k, 2, parts - 2 * (k - 1));
    const oneWhy = `Es gibt genauso viele Befragte wie Teile (${parts}). Jede befragte Person bekommt also genau einen Teil der Schablone.`;
    const oD: Detail = { rule: "Gleich viele Befragte wie Teile: 1 Person = 1 Teil.", next: "Übernimm für jedes Merkmal genau seine Anzahl.", row: 1 };
    return {
      context: survey.title,
      intro: [text(`Umfrage „${survey.title}“ mit ${parts} Befragten. Die Kreisschablone hat ${parts} gleich große Teile.`)],
      steps: [stepW(
        "Wie viele Teile der Schablone bekommt jedes Merkmal?",
        [{ t: "pie", title: survey.title, labels, values: counts }, { t: "table", head: [[survey.head], ["Anzahl"], ["Teile"]], rows: labels.map((label, i) => [[label], [String(counts[i])], [numW(counts[i], [
          ...[...new Set([i - 1, i + 1].filter((j) => j >= 0 && j < counts.length).map((j) => counts[j]))]
            .filter((value) => value !== counts[i])
            .map((value) => {
              const matchingRows = labels.flatMap((otherLabel, j) => counts[j] === value ? [otherLabel] : []);
              const ambiguous = matchingRows.length > 1;
              const sourceRow = labels.findIndex((_, j) => j !== i && counts[j] === value);
              const diagnosis = ambiguous
                ? `Der Wert ${value} kommt bei mehreren Merkmalen vor. Prüfe die erste Spalte: Gesucht sind die Teile für „${label}“.`
                : `Das ist die Anzahl bei „${matchingRows[0]}“. Prüfe, ob du die Zeile für „${label}“ abgelesen hast.`;
              const short = ambiguous ? `Prüfe die Zeile „${label}“ in der ersten Spalte.` : `Prüfe die Zeile „${labels[sourceRow]}“.`;
              return mk(value, ambiguous ? `Prüfe, zu welcher Zeile dieser Wert gehört.` : `Das ist die Anzahl bei „${matchingRows[0]}“.`, diagnosis,
                { ...oD, tag: ambiguous ? "mehrdeutiger Zeilenwert" : "Zeile verrutscht", next: `Lies den Wert in der Zeile „${label}“ ab.`, short });
            }),
          mk(parts - counts[i], "Das sind die übrigen Teile.", "Du hast ausgerechnet, wie viele Teile für die anderen übrig bleiben.", { ...oD, row: 0, tag: "Rest gerechnet", short: "Das sind die Teile der anderen." }),
          Number.isInteger(parts / k) && mk(parts / k, "Nicht jedes Merkmal bekommt gleich viele Teile.", "Du hast die Teile gleichmäßig verteilt. Es haben aber nicht gleich viele Personen jede Antwort gegeben.",
            { ...oD, row: 0, tag: "gleich verteilt", short: "Jedes Merkmal bekommt so viele Teile wie Personen." }),
          mk(counts[i] + 1, "Schreibe die Anzahl genau ab.", oneWhy, { ...oD, tag: "verschrieben", short: "Um 1 daneben." }),
          mk(counts[i] - 1, "Schreibe die Anzahl genau ab.", oneWhy, { ...oD, tag: "verschrieben", short: "Um 1 daneben." }),
        ])]]) }],
        `Bei „${labels[0]}“: Lies zuerst die Anzahl der Personen ab. Vergleiche sie mit der Zahl der Teile.`,
        labels.map((label, i) => `${label}: ${counts[i]} Teile`).join(" · "),
        [
          L("1 Person = 1 Teil", `${parts} Befragte und ${parts} Teile: Jede Person bekommt genau einen Teil.`),
          L("Übertragen", "So viele Teile wie Personen.", labels.map((label, i) => `${label}: ${counts[i]}`)),
          L("Kontrolle", "Alle Teile zusammen ergeben die ganze Schablone.", `${counts.join(" + ")} = ${parts}`),
          L("Kreisbild", "So ist die Schablone eingeteilt.", null, { t: "pie", title: survey.title, labels, values: counts, showValues: true }),
        ],
      )],
    };
  }
  // Stufe 2/3: Gesamtzahl ist Teiler („mal“: 1 Person = f Teile) oder Vielfaches („durch“: f Personen = 1 Teil)
  let counts: number[];
  let partsPer: number[];
  if (op === "mal") {
    counts = composition(rng, total, k, 1, total);
    partsPer = counts.map((c) => c * f);
  } else {
    partsPer = composition(rng, parts, k, 1, parts);
    counts = partsPer.map((p) => p * f);
  }
  const relation = op === "mal" ? `1 Person entspricht ${f} Teilen.` : `${f} Personen entsprechen 1 Teil.`;
  /** Umrechnungszahl für den zweiten Tipp: als Wort, wenn die Ziffer sonst zufällig eine Lösung wäre */
  const fDigits = level === 2 ? !partsPer.includes(f) : !counts.includes(f);
  const fWord = fDigits ? String(f) : zahlWort(f);
  /** Zeile für den zweiten Tipp so wählen, dass die Umrechnungszahl nicht schon ihre Lösung ist */
  const retryIndex = Math.max(0, level === 2
    ? counts.findIndex((c) => c > 1)
    : counts.findIndex((c) => c !== f));
  const relationLine = op === "mal"
    ? L("Umrechnung finden", `${parts} Teile für ${total} Personen: Jede Person bekommt ${f} Teile.`, `${parts} : ${total} = ${f}`)
    : L("Umrechnung finden", `${total} Personen auf ${parts} Teile: Je ${f} Personen teilen sich einen Teil.`, `${total} : ${parts} = ${f}`);
  const kD: Detail = { rule: op === "mal" ? "Teile pro Person = Teile : Personen." : "Personen pro Teil = Personen : Teile.",
    next: "Rechne zuerst aus, wie viele Teile zu einer Person gehören (oder wie viele Personen zu einem Teil).", row: 1 };
  const ratioWhy = `Vergleiche ${total} Befragte mit ${parts} Teilen: ${op === "mal" ? "Es gibt mehr Teile als Personen – jede Person bekommt mehrere Teile." : "Es gibt mehr Personen als Teile – mehrere Personen teilen sich einen Teil."}`;
  const ratioAlt = op === "mal" ? "Es gibt mehr Teile als Befragte – jede Person bekommt mehrere Teile." : "Es gibt mehr Befragte als Teile – mehrere Personen teilen sich einen Teil.";
  /** mk mit Ersatz-Erklärung ohne die Gesamtzahlen (falls eine davon zufällig die Lösung ist) */
  const mkR = (value: number, message: string, why: string, detail: Detail) => mk(value, message, why, why.replace(ratioWhy, ratioAlt).replace(`zwischen ${parts} Teilen und ${total} Personen`, "zwischen Teilen und Personen").replace(`zwischen ${total} Personen und ${parts} Teilen`, "zwischen Personen und Teilen"), { ...kD, short: relation, ...detail });
  if (level === 2) {
    return {
      context: survey.title,
      intro: [text(`Umfrage „${survey.title}“ mit ${total} Befragten. Die Kreisschablone hat ${parts} gleich große Teile.`)],
      steps: [{ ...stepW(
        "Wie viele Teile der Schablone bekommt jedes Merkmal?",
        [{ t: "pie", title: survey.title, labels, values: counts }, { t: "table", head: [[survey.head], ["Anzahl"], ["Teile"]], rows: labels.map((label, i) => [[label], [String(counts[i])], [numW(partsPer[i], [
          mkR(counts[i], "Die Anzahl ist noch nicht umgerechnet: Befragte und Teile sind hier nicht gleich viele.", `Du hast die Anzahl der Personen übernommen. ${ratioWhy}`,
            { row: 0, tag: "nicht umgerechnet" }),
          op === "mal" ? mkR(counts[i] / f, "Umgekehrt: Hier bekommt jede Person mehrere Teile – also mal.", `Du hast geteilt. ${ratioWhy}`, { tag: "umgekehrt gerechnet", next: "Überlege: Werden es mehr oder weniger Teile als Personen?" })
            : mkR(counts[i] * f, "Umgekehrt: Hier teilen sich mehrere Personen einen Teil – also geteilt.", `Du hast malgenommen. ${ratioWhy}`, { tag: "umgekehrt gerechnet", next: "Überlege: Werden es mehr oder weniger Teile als Personen?" }),
          op === "mal"
            ? mkR(counts[i] + (parts - total), "Nicht den Unterschied addieren – malnehmen.", `Du hast den Unterschied zwischen ${parts} Teilen und ${total} Personen dazugezählt. Die Teile wachsen aber nicht um gleich viel. ${ratioWhy}`, { tag: "Unterschied addiert" })
            : mkR(counts[i] - (total - parts), "Nicht den Unterschied abziehen – teilen.", `Du hast den Unterschied zwischen ${total} Personen und ${parts} Teilen abgezogen. ${ratioWhy}`, { tag: "Unterschied abgezogen" }),
        ], {}, partsPer.filter((_, j) => j !== i))]]) }],
        `Vergleiche ${total} Befragte mit ${parts} Teilen: Wie oft passt ${fmt(Math.min(total, parts))} in ${fmt(Math.max(total, parts))}?`,
        `${relation} ` + labels.map((label, i) => `${label}: ${partsPer[i]}`).join(" · "),
        [
          relationLine,
          L("Umrechnen", op === "mal" ? "Jede Anzahl mal die Teile pro Person." : "Jede Anzahl geteilt durch die Personen pro Teil.", labels.map((label, i) => `${label}: ${counts[i]} ${op === "mal" ? "·" : ":"} ${f} = ${partsPer[i]}`)),
          L("Kontrolle", "Alle Teile zusammen ergeben die ganze Schablone.", `${partsPer.join(" + ")} = ${parts}`),
          L("Kreisbild", "So ist die Schablone eingeteilt.", null, { t: "pie", title: survey.title, labels, values: partsPer, showValues: true }),
        ],
      ), hintRetry: op === "mal"
        ? fDigits
          ? `${parts} : ${total} = ${f}, also bekommt jede Person ${f} Teile. Wie viele Teile gehören dann zu „${labels[retryIndex]}“?`
          : `${parts} Teile auf ${total} Personen verteilt: jede Person bekommt ${fWord} Teile. Wie viele Teile gehören dann zu „${labels[retryIndex]}“?`
        : fDigits
          ? `${total} : ${parts} = ${f}, also teilen sich ${f} Personen einen Teil. Wie viele Teile gehören dann zu „${labels[retryIndex]}“?`
          : `${total} Personen teilen sich ${parts} Teile: zu einem Teil gehören ${fWord} Personen. Wie viele Teile gehören dann zu „${labels[retryIndex]}“?` }],
    };
  }
  // Stufe 3: Kreisdiagramm ablesen (Teile gegeben) und in Anzahlen umrechnen
  return {
    context: survey.title,
    intro: [text(`Ein Kreisdiagramm zur Umfrage „${survey.title}“ ist mit einer ${parts}-Teile-Schablone gezeichnet. Befragt wurden ${total} Personen.`)],
    steps: [{ ...stepW(
      "Rechne die Teile in Anzahlen um.",
      [{ t: "pie", title: survey.title, labels, values: partsPer }, { t: "table", head: [[survey.head], ["Teile"], ["Anzahl"]], rows: labels.map((label, i) => [[label], [String(partsPer[i])], [numW(counts[i], [
        mkR(partsPer[i], "Das ist die Anzahl der Teile. Rechne sie in Personen um.", `Teile und Personen sind hier nicht gleich viele. ${ratioWhy}`, { row: 0, tag: "nicht umgerechnet" }),
        op === "mal" ? mkR(partsPer[i] * f, "Umgekehrt: Hier gehören zu einer Person mehrere Teile – also geteilt.", `Du hast malgenommen. ${ratioWhy}`, { tag: "umgekehrt gerechnet", next: "Überlege: Sind es mehr oder weniger Personen als Teile?" })
          : mkR(partsPer[i] / f, "Umgekehrt: Zu einem Teil gehören mehrere Personen – also mal.", `Du hast geteilt. ${ratioWhy}`, { tag: "umgekehrt gerechnet", next: "Überlege: Sind es mehr oder weniger Personen als Teile?" }),
        op === "mal"
          ? mkR(partsPer[i] - (parts - total), "Nicht den Unterschied abziehen – teilen.", `Du hast den Unterschied zwischen ${parts} Teilen und ${total} Personen abgezogen. ${ratioWhy}`, { tag: "Unterschied abgezogen" })
          : mkR(partsPer[i] + (total - parts), "Nicht den Unterschied addieren – malnehmen.", `Du hast den Unterschied zwischen ${total} Personen und ${parts} Teilen dazugezählt. ${ratioWhy}`, { tag: "Unterschied addiert" }),
      ], {}, counts.filter((_, j) => j !== i))]]) }],
      op === "mal" ? `${parts} Teile stehen für ${total} Personen. Wie viele Teile gehören zu einer Person?` : `${parts} Teile stehen für ${total} Personen. Wie viele Personen gehören zu einem Teil?`,
      `${relation} ` + labels.map((label, i) => `${label}: ${counts[i]}`).join(" · "),
      [
        relationLine,
        L("Umrechnen", op === "mal" ? "Jede Teilezahl geteilt durch die Teile pro Person." : "Jede Teilezahl mal die Personen pro Teil.", labels.map((label, i) => `${label}: ${partsPer[i]} ${op === "mal" ? ":" : "·"} ${f} = ${counts[i]}`)),
        L("Kontrolle", "Alle Anzahlen zusammen ergeben alle Befragten.", `${counts.join(" + ")} = ${total}`),
        L("Kreisbild", "So ist die Schablone eingeteilt.", null, { t: "pie", title: survey.title, labels, values: counts, showValues: true }),
      ],
    ), hintRetry: op === "mal"
      ? fDigits
        ? `${parts} : ${total} = ${f}, also bekommt jede Person ${f} Teile. Wie viele Personen sind es dann bei „${labels[retryIndex]}“?`
        : `${parts} Teile auf ${total} Personen verteilt: jede Person bekommt ${fWord} Teile. Wie viele Personen sind es dann bei „${labels[retryIndex]}“?`
      : fDigits
        ? `${total} : ${parts} = ${f}, also teilen sich ${f} Personen einen Teil. Wie viele Personen sind es dann bei „${labels[retryIndex]}“?`
        : `${total} Personen teilen sich ${parts} Teile: zu einem Teil gehören ${fWord} Personen. Wie viele Personen sind es dann bei „${labels[retryIndex]}“?` }],
  };
}

// ---------------------------------------------------------------------------
// befragung-fragen-beurteilen (Streifzug)

const OPEN_QUESTIONS = [
  "Was machst du am liebsten in deiner Freizeit?", "Warum magst du dein Lieblingsfach?", "Welches Buch hast du zuletzt gelesen?",
  "Was wünschst du dir für den Schulhof?", "Wie heißt dein Lieblingslied?", "Was sollte es in der Mensa öfter geben?",
  "Wohin möchtest du einmal reisen?", "Was gefällt dir an unserer Schule?", "Welchen Film hast du zuletzt gesehen?",
  "Was isst du am liebsten zum Frühstück?", "Wie könnte man den Klassenraum schöner machen?", "Welche AG würdest du gern gründen?",
  "Was würdest du an unserer Pausenordnung ändern?", "Welches Spiel spielst du am liebsten?", "Was war dein schönstes Erlebnis in den Ferien?",
  "Welches Tier findest du am spannendsten und warum?", "Was möchtest du im Sportunterricht einmal ausprobieren?", "Was gefällt dir an deinem Schulweg nicht?",
  "Welchen Beruf möchtest du später ergreifen?", "Was wünschst du dir für die nächste Klassenfahrt?",
];
const CLOSED_QUESTIONS = [
  "Hast du ein Haustier? (ja / nein)", "Wie kommst du zur Schule? (zu Fuß / Rad / Bus / Auto)", "Wie viele Geschwister hast du? (0 / 1 / 2 / 3 oder mehr)",
  "Magst du Mathe? (ja / nein / manchmal)", "Welche Jahreszeit magst du am liebsten? (Frühling / Sommer / Herbst / Winter)",
  "Spielst du ein Instrument? (ja / nein)", "Wie oft liest du? (täglich / wöchentlich / selten / nie)",
  "Welches Eis magst du? (Schoko / Vanille / Erdbeere / anderes)", "Bist du im Sportverein? (ja / nein)",
  "Wie lange brauchst du zur Schule? (unter 10 min / 10 bis 20 min / über 20 min)", "Isst du in der Mensa? (immer / manchmal / nie)",
  "Welche Farbe hat dein Fahrrad? (rot / blau / schwarz / andere / kein Fahrrad)",
  "Hast du ein eigenes Zimmer? (ja / nein)", "Wie viele Stunden schläfst du? (unter 8 / 8 bis 9 / über 9)", "Welches Fach magst du am liebsten? (Mathe / Deutsch / Sport / anderes)",
  "Fährst du im Sommer in den Urlaub? (ja / nein / weiß nicht)", "Wie oft benutzt du das Fahrrad? (täglich / manchmal / nie)", "Hast du ein eigenes Handy? (ja / nein)",
  "Welches Getränk trinkst du am liebsten? (Wasser / Saft / Tee / Limonade)", "Gehst du gern zur Schule? (ja / nein / manchmal)",
];

interface ClassTheme { question: string; unit: string; starts: number[]; widths: number[] }
const CLASS_THEMES: ClassTheme[] = [
  { question: "Wie lange brauchst du für deinen Schulweg (in ganzen Minuten)?", unit: "min", starts: [0], widths: [5, 10, 15] },
  { question: "Wie lange nutzt du am Tag ein Handy oder Tablet (in ganzen Minuten)?", unit: "min", starts: [0], widths: [20, 30, 60] },
  { question: "Wie viel Taschengeld bekommst du im Monat (in ganzen Euro)?", unit: "€", starts: [0], widths: [5, 10, 20] },
  { question: "Wie groß bist du (in ganzen Zentimetern)?", unit: "cm", starts: [120, 125, 130, 135], widths: [5, 10] },
  { question: "Wie viele Bücher hast du im letzten Jahr gelesen?", unit: "Bücher", starts: [0], widths: [3, 5, 10] },
  { question: "An wie vielen Tagen im Monat machst du Sport?", unit: "Tage", starts: [0], widths: [2, 3, 4] },
  { question: "Wie viele ganze Minuten schaust du am Tag fern?", unit: "min", starts: [0], widths: [15, 20, 30] },
  { question: "Wie viele Haltestellen fährst du mit dem Bus zur Schule?", unit: "Haltestellen", starts: [0], widths: [2, 3, 5] },
  { question: "Wie viele Hefte hast du heute in der Schultasche?", unit: "Hefte", starts: [0, 2], widths: [2, 3] },
  { question: "Wie schwer ist deine Schultasche (in ganzen Kilogramm)?", unit: "kg", starts: [0, 2], widths: [2, 3, 4] },
  { question: "Wie viele Kilometer fährst du am Wochenende mit dem Rad?", unit: "km", starts: [0], widths: [5, 10, 20] },
  { question: "Wie lange machst du am Tag Hausaufgaben (in ganzen Minuten)?", unit: "min", starts: [0, 10], widths: [10, 15, 20] },
  { question: "Wie viel Geld gibst du im Monat für Süßigkeiten aus (in ganzen Euro)?", unit: "€", starts: [0], widths: [2, 5, 10] },
  { question: "Wie viele Apps sind auf deinem Handy installiert?", unit: "Apps", starts: [0, 5], widths: [5, 10, 20] },
];

const FRAGE_RULE = "Geschlossen: Die Antworten stehen zum Ankreuzen dabei. Offen: Jeder antwortet frei.";
const KLASSEN_RULE = "Jede mögliche Antwort muss in genau eine Klasse fallen: keine Überschneidung, keine Lücke.";

const range = (a: number, b: number, unit: string) => (a === b ? `${a} ${unit}` : `${a}–${b} ${unit}`);

function fragenBeurteilen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const qs = shuffle(rng, [
      ...sample(rng, OPEN_QUESTIONS, 1).map((q) => ({ q, open: true })),
      ...sample(rng, CLOSED_QUESTIONS, 1).map((q) => ({ q, open: false })),
      ...(rng() < 0.5 ? sample(rng, OPEN_QUESTIONS, 1).map((q) => ({ q, open: true })) : sample(rng, CLOSED_QUESTIONS, 1).map((q) => ({ q, open: false }))),
    ]).filter((item, i, all) => all.findIndex((other) => other.q === item.q) === i);
    const options = ["offene Frage", "geschlossene Frage"];
    return {
      steps: [stepW(
        "Ist die Frage offen (jeder antwortet frei) oder geschlossen (Antworten zum Ankreuzen)?",
        qs.map((item, qi) => text(`„${item.q}“ – `, selW(options, item.open ? 0 : 1, [item.open
          ? { option: 1, message: "Hier stehen keine Antworten zum Ankreuzen dabei.", why: "Bei dieser Frage fehlen die Antwortmöglichkeiten: Jeder antwortet mit eigenen Worten.",
            tag: "keine Vorgaben", rule: FRAGE_RULE, next: "Schau, ob hinter der Frage Antworten in Klammern stehen.", row: 1 + qi, short: "Keine Antworten vorgegeben – offen." }
          : { option: 0, message: "Die Antworten zum Ankreuzen stehen schon dabei.", why: "In der Klammer hinter der Frage stehen die Antwortmöglichkeiten. Man kann nur eine davon ankreuzen und nicht frei antworten.",
            tag: "Vorgaben übersehen", rule: FRAGE_RULE, next: "Schau in die Klammer hinter der Frage.", row: 1 + qi, short: "Antworten stehen in Klammern – geschlossen." }]))),
        `Stehen hinter „${qs[0].q.split(" (")[0]}“ Antworten zum Ankreuzen? Prüfe jede Frage so.`,
        qs.map((item) => `${item.open ? "offen" : "geschlossen"}`).join(", ") + ". Geschlossene Fragen lassen sich leichter auszählen.",
        [
          L("Offen oder geschlossen", "Offen: Jeder antwortet mit eigenen Worten. Geschlossen: Die Antworten stehen zum Ankreuzen dabei (hier in Klammern)."),
          ...qs.map((item, qi) => L(`${qi + 1}. Frage`, `„${item.q}“`, item.open ? "keine Antworten vorgegeben → offen" : "Antworten in Klammern → geschlossen")),
        ],
      )],
    };
  }
  const theme = pick(rng, CLASS_THEMES);
  const w = pick(rng, theme.widths);
  const k = randInt(rng, 3, level === 3 ? 5 : 4);
  const start = pick(rng, theme.starts);
  const bounds = Array.from({ length: k }, (_, i) => start + i * w);
  const lowerClass = start > 0 ? [`unter ${start} ${theme.unit}`] : [];
  const good = [...lowerClass, ...bounds.map((a) => range(a, a + w - 1, theme.unit))];
  const top = `${start + k * w} ${theme.unit} und mehr`;
  if (level === 2) {
    const i = randInt(rng, 0, k - 2);
    const classes = bounds.map((a, j) => range(a, j === i ? a + w : a + w - 1, theme.unit));
    const all = [...lowerClass, ...classes, top];
    const overlapIndex = i + lowerClass.length;
    const boundary = bounds[i] + w;
    const node = withChoice(multiChoice(rng, [all[overlapIndex], all[overlapIndex + 1]], all), (option): Hint => {
      return {
        message: "Diese Antwort überschneidet sich mit keiner anderen.",
        why: `Für diese Auswahl findet sich keine Zahl, die zugleich in dieser und einer Nachbarklasse liegt. Die Überschneidung entsteht bei ${boundary} ${theme.unit}.`,
        tag: "keine Überschneidung", rule: KLASSEN_RULE, next: `Vergleiche die Grenzen der Klassen. ${boundary} ${theme.unit} muss in beiden ausgewählten Klassen vorkommen.`, row: 1,
        short: `„${option}“ überschneidet sich nicht.`,
      };
    }, () => ({
      message: "Eine passende Klasse fehlt noch.",
      why: `Die Grenzzahl ${boundary} ${theme.unit} kommt in dieser Klasse und in ihrer Nachbarklasse vor. Beide Klassen müssen ausgewählt werden.`,
      tag: "Partner vergessen", rule: KLASSEN_RULE, next: `Vergleiche das Ende der einen Klasse mit dem Anfang der Nachbarklasse: ${boundary} ${theme.unit} steht in beiden.`, row: 1,
      short: "Eine Klasse mit der Grenzzahl fehlt noch.",
    }));
    return {
      context: theme.question,
      intro: [text(`Frage: „${theme.question}“ – Antworten zum Ankreuzen: ${all.join(" · ")}`)],
      steps: [stepW(
        "Bei zwei Antwortmöglichkeiten überschneiden sich die Klassen. Wähle beide aus.",
        [node],
        `Schreib die Grenzen aller Antwortmöglichkeiten untereinander auf. Welche Zahl kommt in zwei Klassen vor?`,
        `${boundary} ${theme.unit} gehört zu „${all[overlapIndex]}“ und zu „${all[overlapIndex + 1]}“ – man wüsste nicht, wo man ankreuzen soll.`,
        [
          L("Grenzen prüfen", "Wo eine Klasse aufhört, darf die nächste erst mit der Zahl danach anfangen."),
          L("Überschneidung", `${boundary} ${theme.unit} kommt in zwei Klassen vor.`, [`${all[overlapIndex]}`, `${all[overlapIndex + 1]}`]),
          L("Warum das stört", `Wer genau ${boundary} ${theme.unit} hat, wüsste nicht, wo er ankreuzen soll.`),
        ],
      )],
    };
  }
  const correct = [...good, top].join(" · ");
  const o = randInt(rng, 0, k - 2);
  const overlap = [...lowerClass, ...bounds.map((a, j) => range(a, j === o ? a + w : a + w - 1, theme.unit)), top].join(" · ");
  const g = randInt(rng, 1, k - 1);
  const gapped = [...lowerClass, ...bounds.map((a, j) => range(j === g ? a + 1 : a, a + w - 1, theme.unit)), top].join(" · ");
  const noTop = good.join(" · ");
  const next3 = "Prüfe drei Dinge: Überschneiden sich Klassen? Fehlen Zahlen dazwischen? Gibt es eine Klasse für sehr große Werte?";
  const hints = new Map<string, Hint>([
    [overlap, { message: "Hier überschneiden sich zwei Klassen.", why: `Die Zahl ${bounds[o] + w} ${theme.unit} steht in zwei Klassen – wer genau so viel hat, wüsste nicht, wo er ankreuzen soll.`,
      tag: "Überschneidung übersehen", rule: KLASSEN_RULE, next: next3, row: 1, short: `${bounds[o] + w} ${theme.unit} steht in zwei Klassen.` }],
    [gapped, { message: "Hier fehlt eine Zahl zwischen zwei Klassen.", why: `Die Zahl ${bounds[g]} ${theme.unit} kommt in keiner Klasse vor – wer genau so viel hat, findet keine passende Antwort.`,
      tag: "Lücke übersehen", rule: KLASSEN_RULE, next: next3, row: 1, short: `${bounds[g]} ${theme.unit} fehlt.` }],
    [noTop, { message: "Hier fehlt eine Klasse für große Werte.", why: `Die letzte Klasse endet bei einem Wert von ${start + k * w - 1} ${theme.unit}. Wer mehr hat, kann nichts ankreuzen.`,
      tag: "Klasse fehlt", rule: "Zum Schluss braucht es eine Klasse „… und mehr“.", next: next3, row: 1, short: "Für große Werte gibt es keine Klasse." }],
  ]);
  return {
    context: theme.question,
    intro: [text(`Frage: „${theme.question}“`)],
    steps: [stepW(
      "Welche Antwortmöglichkeiten passen? Jede Antwort soll in genau eine Klasse fallen.",
      [withChoice(choice(rng, correct, [overlap, gapped, noTop]), (option) => hints.get(option))],
      "Prüfe bei jeder Auswahl, ob die Klassen lückenlos und ohne Überschneidung aneinander anschließen und ob es eine Klasse für sehr große Werte gibt.",
      `Richtig: ${correct}. Die anderen überschneiden sich, lassen Zahlen aus oder haben keine Klasse für große Werte.`,
      [
        L("Drei Prüfungen", "Überschneiden sich Klassen? Fehlen Zahlen dazwischen? Gibt es eine Klasse für sehr große Werte?"),
        L("Fehler finden", "Bei den anderen Auswahlen klappt eine Prüfung nicht.",
          [`Überschneidung: ${bounds[o] + w} ${theme.unit} doppelt`, `Lücke: ${bounds[g]} ${theme.unit} fehlt`, "ohne „… und mehr“: große Werte fehlen"]),
        L("Passt", "Lückenlos, ohne Überschneidung, mit einer Klasse für große Werte."),
      ],
    )],
  };
}

// ---------------------------------------------------------------------------

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

export const datenBlocks: BlockDef[] = [
  block("daten-urliste-strichliste", [1, 2, 3], urlisteStrichliste),
  block("daten-strichliste-ablesen", [1, 2, 3], strichlisteAblesen),
  block("daten-haeufigkeitstabelle", [1, 2, 3], haeufigkeitstabelle),
  block("daten-tabelle-ergaenzen", [1, 2, 3], tabelleErgaenzen),
  block("daten-saeulendiagramm-zeichnen", [1, 2, 3], saeulenZeichnen),
  block("daten-achse-einteilen", [1, 2, 3], achseEinteilen),
  block("daten-diagramm-ablesen", [1, 2, 3], diagrammAblesen),
  block("daten-diagramm-auswerten", [1, 2, 3], diagrammAuswerten),
  block("daten-kreisdiagramm-schablone", [1, 2, 3], kreisdiagramm),
  block("befragung-fragen-beurteilen", [1, 2, 3], fragenBeurteilen),
];
