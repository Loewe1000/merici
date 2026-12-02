// Klasse 7 · Kapitel 3 (3.1–3.4) Rationale Zahlen, Koordinatensystem, Zustandsänderungen
// Siehe docs/AUFGABEN-LEITFADEN.md. Alle Zahlenlücken haben die Minus-Taste (sgap), auch bei positiver Antwort –
// sonst verriete die Taste das Vorzeichen. Brüche als FracInline, gerechnet mit ganzzahligen Paaren (util-f7-k3a).
// Hinweis: Die Zahlengerade gibt es nur waagerecht (kein senkrechtes Thermometer) – Thermometer-Kontexte stehen im Text.

import type { BlockDef, Content, Inline, Level, Mistake, NumberLineSpec, Pt, Rng, SketchItem, Step } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { relief } from "@schule/luecken/src/content/sketchkit";
import {
  cv, distinct, type Draft, euro, fmt, fmtS, fr, type Fr, frCmp, frGap, frMag, frInline, frText, frVal, intNot, join, mk,
  NAMES7, pick, r3, randInt, retry, sample, sel, sgap, shuffle, sortContent, step, table, text, coin,
} from "./util-f7-k3a";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];
const LETTERS = ["A", "B", "C", "D", "E", "F"];
const JN = ["ja", "nein"];
const SN = ["stimmt", "stimmt nicht"];
const RF = ["richtig", "falsch"];
const REL = ["<", ">", "="];
const relIdx = (c: number) => (c < 0 ? 0 : c > 0 ? 1 : 2);
const relOf = (c: number) => REL[relIdx(c)];

// ===========================================================================
// Zahlengerade

const ticksOf = (line: NumberLineSpec) => Math.round((line.end - line.start) / line.step);
const tickVal = (line: NumberLineSpec, k: number) => Number((line.start + k * line.step).toPrecision(12)) + 0;
const onLabel = (line: NumberLineSpec, v: number) => Math.abs(v / line.labelEvery - Math.round(v / line.labelEvery)) < 1e-9;

/** unbeschriftete Striche, paarweise mindestens `gap` Striche auseinander, aufsteigend */
function unlabeled(rng: Rng, line: NumberLineSpec, count: number, gap = 2, filter: (v: number) => boolean = () => true): number[] {
  const candidates = shuffle(rng, Array.from({ length: ticksOf(line) - 1 }, (_, i) => tickVal(line, i + 1)).filter((v) => !onLabel(line, v) && filter(v)));
  const chosen: number[] = [];
  for (const v of candidates) {
    if (chosen.every((c) => Math.abs(c - v) >= gap * line.step - 1e-9)) chosen.push(v);
    if (chosen.length === count) break;
  }
  if (chosen.length < count) throw new Error("zu wenige Striche");
  return chosen.sort((a, b) => a - b);
}

/** nächste beschriftete Zahl und Anzahl Schritte davon (Lösungsweg) */
function countFrom(line: NumberLineSpec, v: number, show: (x: number) => string = fmt): string {
  let near = Math.round(v / line.labelEvery) * line.labelEvery;
  near = Math.min(line.end, Math.max(line.start, near)) + 0;
  const k = Math.round(Math.abs(v - near) / line.step);
  if (k === 0) return `${show(v)} ist beschriftet`;
  return `von ${show(near)} aus ${k} ${k === 1 ? "Schritt" : "Schritte"} nach ${v > near ? "rechts" : "links"} → ${show(v)}`;
}

const stepText = (line: NumberLineSpec) => `Ein Schritt ist ${fmt(r3(line.step))}.`;

function readMistakes(line: NumberLineSpec, v: number) {
  let near = Math.round(v / line.labelEvery) * line.labelEvery;
  near = Math.min(line.end, Math.max(line.start, near)) + 0;
  const mirror = r3(2 * near - v);
  return [
    mk(r3(v + line.step), "Du bist einen Strich zu weit rechts. Zähle die Schritte noch einmal."),
    mk(r3(v - line.step), "Du bist einen Strich zu weit links. Zähle die Schritte noch einmal."),
    ...(v < 0 && mirror !== v ? [mk(mirror, `Links von der Null werden die Zahlen kleiner. Zähle von ${fmt(near)} aus in die richtige Richtung.`)] : []),
    mk(-v, v < 0 ? "Die Stelle liegt links von der Null – die Zahl ist negativ." : "Die Stelle liegt rechts von der Null – die Zahl ist positiv."),
  ];
}

// ===========================================================================
// 3.1 Ganze und rationale Zahlen

// rat-vorzeichen-kontext -----------------------------------------------------------

interface SignItem { say: string; v: number; unit: string }

/** Fehlermeldung zum Vorzeichen passend zum Kontext der Angabe */
function signMsg(it: SignItem): string {
  const neg = it.v < 0;
  const t = it.say;
  if (/Meeresspiegel/.test(t)) return neg ? "Unter dem Meeresspiegel bekommt ein Minus." : "Über dem Meeresspiegel ist positiv – ohne Minus.";
  if (/geschoss/.test(t)) return neg ? "Untergeschosse liegen unter dem Erdgeschoss – sie bekommen ein Minus." : "Obergeschosse sind positiv – ohne Minus.";
  if (/Start/.test(t)) return neg ? "Vor dem Start bekommt ein Minus." : "Nach dem Start ist positiv – ohne Minus.";
  if (/Wasseroberfläche|Schwimmbad/.test(t)) return neg ? "Unter der Wasseroberfläche bekommt ein Minus." : "Über der Wasseroberfläche ist positiv – ohne Minus.";
  if (/Spielfeld|Stadion/.test(t)) return neg ? "Unter dem Spielfeld bekommt ein Minus." : "Über dem Spielfeld ist positiv – ohne Minus.";
  if (/Schulden|Guthaben|Konto/.test(t)) return neg ? "Schulden bzw. ein Konto im Minus bekommen ein Minus." : "Guthaben ist positiv – ohne Minus.";
  return neg ? "Kälter als 0 °C bekommt ein Minus." : "Wärmer als 0 °C ist positiv – ohne Minus.";
}

function tempItem(rng: Rng, lo = 1, hi = 20): SignItem {
  const t = randInt(rng, lo, hi);
  return pick(rng, [
    { say: `${t} °C unter dem Gefrierpunkt`, v: -t, unit: "°C" },
    { say: `${t} °C über dem Gefrierpunkt`, v: t, unit: "°C" },
    { say: `${t} Grad Frost`, v: -t, unit: "°C" },
    { say: `${t} °C unter dem Nullpunkt`, v: -t, unit: "°C" },
    { say: `${t} °C über dem Nullpunkt`, v: t, unit: "°C" },
  ]);
}

function moneyItem(rng: Rng): SignItem {
  const m = pick(rng, [5, 8, 10, 12, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80, 100, 120, 150, 200]);
  return pick(rng, [
    { say: `${m} € Schulden`, v: -m, unit: "€" },
    { say: `${m} € Guthaben`, v: m, unit: "€" },
    { say: `Konto ${m} € im Minus`, v: -m, unit: "€" },
    { say: `Konto ${m} € im Plus`, v: m, unit: "€" },
  ]);
}

const SEA: [string, number, number, number, boolean][] = [
  ["Taucherin", 3, 30, 1, true], ["Schiffswrack", 12, 60, 1, true], ["U-Boot", 5, 25, 10, true], ["Möwe", 5, 40, 1, false],
  ["Leuchtturmspitze", 25, 60, 1, false], ["Hubschrauber", 8, 30, 10, false], ["Seehund auf Tauchgang", 10, 80, 1, true], ["Aussichtsplattform", 15, 90, 1, false],
];

function seaRow(rng: Rng, used: Set<string>): SignItem {
  const [name, lo, hi, mult, neg] = pick(rng, SEA.filter(([n]) => !used.has(n)));
  used.add(name);
  const n = randInt(rng, lo, hi) * mult;
  return { say: `${name}: ${n} m ${neg ? "unter" : "über"} dem Meeresspiegel`, v: neg ? -n : n, unit: "m" };
}

const SHOP = ["Spielwaren", "Sportabteilung", "Café", "Lebensmittel", "Bücher", "Elektronik", "Kundentoilette", "Tiefgarage"];

function floorRow(rng: Rng, used: Set<string>): SignItem {
  return retry(() => {
    const shop = pick(rng, SHOP.filter((s) => !used.has(s)));
    let v: number;
    let where: string;
    if (shop === "Tiefgarage") { v = -randInt(rng, 1, 3); where = `${-v}. Untergeschoss`; }
    else if (coin(rng, 0.15)) { v = 0; where = "Erdgeschoss"; }
    else if (shop === "Lebensmittel" && coin(rng)) { v = -1; where = "1. Untergeschoss"; }
    else { v = randInt(rng, 1, 5); where = `${v}. Obergeschoss`; }
    used.add(shop);
    return { say: `${shop}: ${where}`, v, unit: "" };
  });
}

function countdownRow(rng: Rng, used: Set<string>): SignItem {
  const events: [string, number, number][] = [
    ["Betankung ist beendet", -300, -120], ["Letzte Startfreigabe", -60, -20], ["Triebwerke zünden", -7, -3],
    ["Rakete verlässt den Startturm", 5, 12], ["Schallmauer wird durchbrochen", 50, 70], ["Seitenbooster fallen ab", 110, 130],
  ];
  const [name, lo, hi] = pick(rng, events.filter(([n]) => !used.has(n)));
  used.add(name);
  const v = randInt(rng, lo, hi);
  return { say: `${name}: ${Math.abs(v)} s ${v < 0 ? "vor" : "nach"} dem Start`, v, unit: "s" };
}

interface Place { name: string; h: number; about?: boolean }
const HIGH: Place[] = [
  { name: "Zugspitze", h: 2962 }, { name: "Brocken", h: 1141 }, { name: "Feldberg (Schwarzwald)", h: 1493 },
  { name: "Mount Everest", h: 8849 }, { name: "Mont Blanc", h: 4806, about: true }, { name: "Kilimandscharo", h: 5895 },
  { name: "Matterhorn", h: 4478 }, { name: "Großglockner", h: 3798 }, { name: "Aconcagua", h: 6961 }, { name: "Wurmberg (Harz)", h: 971 },
];
const LOW: Place[] = [
  { name: "Marianengraben", h: -10935, about: true }, { name: "Tongagraben", h: -10882, about: true }, { name: "Philippinengraben", h: -10540, about: true },
  { name: "Kermadecgraben", h: -10047, about: true }, { name: "Ufer des Toten Meeres", h: -430, about: true }, { name: "Death Valley (tiefster Punkt)", h: -86 },
  { name: "Kaspisches Meer (Wasserspiegel)", h: -28, about: true }, { name: "Baikalsee (tiefste Stelle)", h: -1187, about: true },
  { name: "Ostsee (tiefste Stelle)", h: -459, about: true },
];

const BUILD: Place[] = [
  { name: "Burj Khalifa (Turmspitze)", h: 828 }, { name: "Shanghai Tower (Turmspitze)", h: 632 }, { name: "Berliner Fernsehturm (Spitze)", h: 368 },
  { name: "Eiffelturm (Spitze)", h: 330 }, { name: "Kölner Dom (Türme)", h: 157 }, { name: "Donauturm (Spitze)", h: 252 },
];

const placeSay = (p: Place) => `${p.about ? "etwa " : ""}${fmt(Math.abs(p.h))} m ${p.h < 0 ? "unter" : "über"} dem Meeresspiegel`;
/** Ortsname ohne Zusatz in Klammern („Ostsee (tiefste Stelle)“ → „Ostsee“) */
const bareName = (p: Place) => p.name.replace(/\s*\(.*\)$/, "");

/**
 * Sachskizze zu „über und unter der Null“ (F055): senkrechte Skala ohne Zahlen, die Null-Linie beschriftet (0 °C,
 * Meeresspiegel, Erdgeschoss …), jede Angabe als Punkt mit ihrem Namen – darüber, was positiv ist, darunter, was negativ ist.
 * Nur die Reihenfolge stimmt (gleiche Abstände, nicht maßstäblich), die Zahlen fehlen – die schreibt das Kind.
 * Temperaturen als Thermometer, Wasser unter der Null-Linie beim Meer und im Schwimmbad. Zählt nicht zum Fingerabdruck.
 */
function signScale(zero: string, given: { name: string; v: number }[], look: "thermo" | "water" | "plain", unit?: string): Content {
  // Namen ohne Zusatz in Klammern („Kölner Dom (Türme)“ → „Kölner Dom“), damit die Skizze nicht zu breit (und klein) wird;
  // unit = Lösungsweg: jeder Name mit seiner Zahl samt Vorzeichen („Schiffswrack: −36 m“)
  const items = given.map((it) => {
    const name = it.name.replace(/\s*\(.*\)$/, "");
    return { ...it, name: unit === undefined ? name : `${name}: ${it.v > 0 ? "+" : ""}${fmt(it.v)}${unit ? " " + unit : ""}` };
  });
  const gap = 1.05, ups = items.filter((it) => it.v > 0).sort((a, b) => a.v - b.v), downs = items.filter((it) => it.v < 0).sort((a, b) => b.v - a.v);
  const nUp = Math.max(1, ups.length), nDown = Math.max(1, downs.length);
  // erster Punkt je Seite etwas weiter weg von der Null-Linie, damit ihr Name (Meeresspiegel …) frei steht
  const off = 0.45, zeroY = 1.5 + off + (nDown + 0.6) * gap, H = zeroY + off + (nUp + 0.6) * gap + 0.2, x = 2.2;
  const longest = Math.max(zero.length, ...items.map((it) => it.name.length));
  const W = Math.max(x + 0.9 + longest * 0.27 + 0.6, 7);
  const at = (it: { name: string; v: number }) => (it.v > 0 ? zeroY + off + (ups.indexOf(it) + 1) * gap : zeroY - off - (downs.indexOf(it) + 1) * gap);
  const out: SketchItem[] = [];
  out.push({ k: "level", y: zeroY, water: look === "water", label: zero });
  if (look === "thermo") out.push({ k: "rect", at: [x - 0.22, 1.05], w: 0.44, h: H - 1.35, fill: "ink" }, { k: "circle", center: [x, 0.85], r: 0.42, fill: "coral" });
  else out.push({ k: "line", from: [x, 0.8], to: [x, H - 0.3], arrow: "both" });
  // die Null an der Achse (links, die Linie selbst trägt ihren Namen am rechten Rand)
  out.push({ k: "line", from: [x - 0.3, zeroY], to: [x + 0.3, zeroY] }, { k: "text", at: [x - 0.45, zeroY], text: "0", place: "w", bold: true });
  for (const it of [...ups, ...downs]) {
    const y = at(it);
    out.push({ k: "line", from: [x - 0.3, y], to: [x + 0.3, y], color: "muted" }, { k: "mark", at: [x + 0.65, y], label: it.name, place: "e" });
  }
  out.push({ k: "text", at: [W - 0.2, 0.05], text: "nicht maßstäblich", place: "nw", color: "muted" });
  return keyless({ t: "sketch", width: W, height: H, items: out });
}
/** Name einer Angabe („Oslo: 5 °C …“ → „Oslo“) */
const sayName = (it: SignItem): string | undefined => (/^([^:]+): /.exec(it.say) ?? [])[1];
function signSketch(theme: string, items: SignItem[]): Content[] {
  const zero = ({ wetter: "0 °C", winter: "0 °C", kuehlung: "0 °C", urlaub: "0 °C", meer: "Meeresspiegel", kaufhaus: "Erdgeschoss", schwimmbad: "Wasseroberfläche", stadion: "Spielfeld" } as Record<string, string>)[theme];
  if (!zero || items.some((it) => !sayName(it))) return [];
  // Erdgeschoss selbst ist die Null – steht als Name an der Null-Linie, kein eigener Punkt
  const shown = items.filter((it) => it.v !== 0).map((it) => ({ name: sayName(it)!, v: it.v }));
  return [signScale(zero, shown, zero === "0 °C" ? "thermo" : theme === "meer" || theme === "schwimmbad" ? "water" : "plain")];
}
/** Lösungsweg zur Skizze: dieselbe Skala, jetzt mit den Zahlen samt Vorzeichen an den Punkten */
function signWorked(theme: string, items: SignItem[], explanation: string): Pick<Step, "worked"> {
  const sk = signSketch(theme, items);
  if (!sk.length) return {};
  const zero = ({ wetter: "0 °C", winter: "0 °C", kuehlung: "0 °C", urlaub: "0 °C", meer: "Meeresspiegel", kaufhaus: "Erdgeschoss", schwimmbad: "Wasseroberfläche", stadion: "Spielfeld" } as Record<string, string>)[theme];
  const shown = items.filter((it) => it.v !== 0).map((it) => ({ name: sayName(it)!, v: it.v }));
  const unit = items.find((it) => it.v !== 0)?.unit ?? "";
  return { worked: [{ title: "Über oder unter der Null?", text: "Was über der Null liegt, ist positiv, was darunter liegt, negativ.", calc: explanation.split(" | "), show: [signScale(zero, shown, zero === "0 °C" ? "thermo" : theme === "meer" || theme === "schwimmbad" ? "water" : "plain", unit)] }] };
}

function vorzeichenKontext(level: Level, rng: Rng): Draft {
  const rowGap = (it: SignItem) => sgap(it.v, {
    width: 5,
    unit: it.unit || undefined,
    mistakes: it.v !== 0 ? [mk(-it.v, signMsg(it))] : [],
  });
  if (level === 1) {
    const theme = pick(rng, ["wetter", "winter", "kuehlung", "konto", "gemischt", "urlaub"]);
    let items: SignItem[];
    let intro: string;
    if (theme === "wetter") {
      intro = "Der Wetterbericht meldet für heute früh:";
      const cities = sample(rng, ["Hannover", "Oslo", "Moskau", "Stockholm", "Wien", "Helsinki", "Berlin", "Warschau", "Oldenburg", "Goslar", "Prag", "Kopenhagen"], 4);
      items = distinct(4, () => tempItem(rng, 1, 12), (x) => x.v).map((it, i) => ({ ...it, say: `${cities[i]}: ${it.say}` }));
    } else if (theme === "winter") {
      intro = "So hat sich die Temperatur an einem Wintertag im Harz entwickelt:";
      const times = ["6 Uhr", "10 Uhr", "14 Uhr", "22 Uhr"];
      items = distinct(4, () => tempItem(rng, 1, 12), (x) => x.v).map((it, i) => ({ ...it, say: `${times[i]}: ${it.say}` }));
    } else if (theme === "kuehlung") {
      intro = "In der Küche einer Jugendherberge wird die Temperatur gemessen:";
      const f = randInt(rng, 16, 24);
      const k = randInt(rng, 2, 7);
      const g = randInt(rng, 3, 8);
      const e = randInt(rng, 10, 14);
      items = shuffle(rng, [
        { say: `Tiefkühltruhe: ${f} °C unter dem Nullpunkt`, v: -f, unit: "°C" },
        { say: `Kühlschrank: ${k} °C über dem Nullpunkt`, v: k, unit: "°C" },
        { say: `Eiswürfelfach: ${g + 6} Grad Frost`, v: -(g + 6), unit: "°C" },
        { say: `Vorratskeller: ${e} °C über dem Nullpunkt`, v: e, unit: "°C" },
      ]);
    } else if (theme === "konto") {
      intro = "Kontostände der Schülerkonten bei der Sparkasse:";
      const names = sample(rng, NAMES7, 4);
      items = distinct(4, () => moneyItem(rng), (x) => x.v).map((it, i) => ({ ...it, say: `${names[i]}: ${it.say}` }));
    } else if (theme === "urlaub") {
      intro = "Urlaubsgrüße aus dem Winter:";
      const spots = ["Skihütte", "Gipfelstation", "Hotel im Tal", "Eisbahn"];
      items = distinct(4, () => tempItem(rng, 1, 15), (x) => x.v).map((it, i) => ({ ...it, say: `${spots[i]}: ${it.say}` }));
    } else {
      intro = "Schreibe jede Angabe als Zahl mit Vorzeichen.";
      items = shuffle(rng, [...distinct(2, () => tempItem(rng), (x) => x.v), ...distinct(2, () => moneyItem(rng), (x) => x.v)]);
    }
    if (items.every((x) => x.v > 0) || items.every((x) => x.v < 0)) items[0] = { ...items[0], v: -items[0].v, say: flipSay(items[0].say) };
    return {
      context: "vorzeichen: " + theme,
      intro: [text(intro), ...signSketch(theme, items)],
      steps: [{ ...step(
        "Schreibe als Zahl mit Vorzeichen.",
        [table(["Angabe", "Zahl"], items.map((it) => [it.say, rowGap(it)]))],
        `Nimm „${items[0].say}“: Liegt der Wert über oder unter der Null?`,
        items.map((it) => `${it.say.replace(/^.*: /, "")} → ${fmt(it.v)}${it.unit ? " " + it.unit : ""}`).join(" | "),
      ), hintRetry: `„${sayName(items[0]) ?? items[0].say}“ liegt ${items[0].v < 0 ? "unter" : items[0].v > 0 ? "über" : "genau auf"} der Null. ${items[0].v === 0 ? "Sie bekommt kein Vorzeichen." : `Welches Vorzeichen schreibst du vor die ${fmt(Math.abs(items[0].v))}${items[0].unit ? " " + items[0].unit : ""}?`}`, ...signWorked(theme, items, items.map((it) => `${it.say.replace(/^.*: /, "")} → ${fmt(it.v)}${it.unit ? " " + it.unit : ""}`).join(" | ")) }],
    };
  }
  if (level === 2) {
    const theme = pick(rng, ["meer", "kaufhaus", "rakete", "schwimmbad", "stadion", "gemischt"]);
    let items: SignItem[];
    let intro: string;
    let head = "Zahl";
    if (theme === "meer") {
      intro = "Der Meeresspiegel ist die Null. Was darüber liegt, ist positiv, was darunter liegt, negativ.";
      const used = new Set<string>();
      items = Array.from({ length: 4 }, () => seaRow(rng, used));
      head = "Höhe";
    } else if (theme === "kaufhaus") {
      intro = "Im Aufzug eines Kaufhauses steht das Erdgeschoss für 0. Die Stockwerke darüber sind positiv, die darunter negativ.";
      const used = new Set<string>(["Tiefgarage"]);
      const tg = randInt(rng, 1, 3);
      items = shuffle(rng, [{ say: `Tiefgarage: ${tg}. Untergeschoss`, v: -tg, unit: "" }, ...Array.from({ length: 3 }, () => floorRow(rng, used))]);
      head = "Taste im Aufzug";
    } else if (theme === "rakete") {
      intro = "Beim Raketenstart ist der Start der Zeitpunkt 0. Was vorher passiert, bekommt ein Minus.";
      const used = new Set<string>();
      items = Array.from({ length: 4 }, () => countdownRow(rng, used)).sort((a, b) => a.v - b.v);
      head = "Zeitpunkt";
    } else if (theme === "schwimmbad") {
      intro = "Im Schwimmbad ist die Wasseroberfläche die Null. Was darüber liegt, ist positiv, was darunter liegt, negativ.";
      const high = sample(rng, [3, 5, 7, 10], 2);
      const deep = sample(rng, [1, 2, 3, 4], 2);
      items = shuffle(rng, [
        { say: `Sprungbrett: ${high[0]} m über der Wasseroberfläche`, v: high[0], unit: "m" },
        { say: `Sprungturm: ${high[1]} m über der Wasseroberfläche`, v: high[1], unit: "m" },
        { say: `Beckenboden: ${deep[0]} m unter der Wasseroberfläche`, v: -deep[0], unit: "m" },
        { say: `Unterwasserscheinwerfer: ${deep[1]} m unter der Wasseroberfläche`, v: -deep[1], unit: "m" },
      ]);
      head = "Höhe";
    } else if (theme === "stadion") {
      intro = "Rund um ein Stadion: Das Spielfeld ist die Null. Was darüber liegt, ist positiv, was darunter liegt, negativ.";
      const high = sample(rng, [35, 42, 48, 55], 2);
      const deep = sample(rng, [1, 2, 3, 4], 2);
      items = shuffle(rng, [
        { say: `Flutlichtmast: ${high[0]} m über dem Spielfeld`, v: high[0], unit: "m" },
        { say: `Arenadach: ${high[1]} m über dem Spielfeld`, v: high[1], unit: "m" },
        { say: `Rasenheizung: ${deep[0]} m unter dem Spielfeld`, v: -deep[0], unit: "m" },
        { say: `Kabine im Untergeschoss: ${deep[1]} m unter dem Spielfeld`, v: -deep[1], unit: "m" },
      ]);
      head = "Höhe";
    } else {
      intro = "Schreibe jede Angabe als Zahl mit Vorzeichen.";
      const used = new Set<string>();
      items = shuffle(rng, [seaRow(rng, used), floorRow(rng, used), countdownRow(rng, used), seaRow(rng, used)]);
    }
    if (items.every((x) => x.v >= 0)) {
      const i = items.findIndex((x) => x.v > 0);
      if (i >= 0) items[i] = { ...items[i], v: -items[i].v, say: flipSay(items[i].say) };
    }
    return {
      context: "vorzeichen: " + theme,
      intro: [text(intro), ...signSketch(theme, items)],
      steps: [{ ...step(
        "Schreibe als Zahl mit Vorzeichen.",
        [table(["Angabe", head], items.map((it) => [it.say, rowGap(it)]))],
        `Nimm „${items[0].say}“: Liegt der Wert über oder unter der Null?`,
        items.map((it) => `${it.say.replace(/^.*: /, "")} → ${fmt(it.v)}${it.unit ? " " + it.unit : ""}`).join(" | "),
      ), hintRetry: `„${sayName(items[0]) ?? items[0].say}“ liegt ${items[0].v < 0 ? "unter" : items[0].v > 0 ? "über" : "genau auf"} der Null. ${items[0].v === 0 ? "Sie bekommt kein Vorzeichen." : `Welches Vorzeichen schreibst du vor die ${fmt(Math.abs(items[0].v))}${items[0].unit ? " " + items[0].unit : ""}?`}`, ...signWorked(theme, items, items.map((it) => `${it.say.replace(/^.*: /, "")} → ${fmt(it.v)}${it.unit ? " " + it.unit : ""}`).join(" | ")) }],
    };
  }
  // Stufe 3: Berge und Tiefen, dann höchsten und tiefsten Ort
  const buildings = coin(rng);
  const places = shuffle(rng, [...sample(rng, buildings ? BUILD : HIGH, pick(rng, [2, 3])), ...sample(rng, LOW, 2)]).slice(0, 4);
  const names = places.map((p) => p.name);
  const sorted = [...places].sort((a, b) => a.h - b.h);
  const top = sorted[sorted.length - 1];
  const bottom = sorted[0];
  const lows = places.filter((p) => p.h < 0);
  const ups = places.filter((p) => p.h > 0);
  return {
    context: "vorzeichen: " + (buildings ? "bauwerke" : "berge"),
    intro: [text("Der Meeresspiegel ist die Null für alle Höhenangaben."), signScale("Meeresspiegel", places.map((p) => ({ name: p.name, v: p.h })), "plain")],
    steps: [
      {
        ...step(
          "Schreibe die Höhen mit Vorzeichen.",
          [table(["Ort", "Angabe", "Höhe"], places.map((p) => [p.name, placeSay(p), rowGap({ say: placeSay(p), v: p.h, unit: "m" })]))],
          `Der Meeresspiegel ist die Null. Zähle ${fmt(Math.abs(places[0].h))} m von dort nach oben oder unten.`,
          places.map((p) => `${p.name}: ${fmt(p.h)} m`).join(" | "),
        ),
        hintRetry: `„${places[0].name}“ liegt ${places[0].h < 0 ? "unter" : "über"} dem Meeresspiegel. Welches Vorzeichen schreibst du vor die ${fmt(Math.abs(places[0].h))} m?`,
        worked: [{ title: "Über oder unter dem Meeresspiegel?", text: "Über dem Meeresspiegel: positiv, darunter: negativ.", calc: places.map((p) => `${p.name}: ${fmt(p.h)} m`), show: [signScale("Meeresspiegel", places.map((p) => ({ name: p.name, v: p.h })), "plain", "m")] }],
      },
      { ...step(
        "Welcher Ort liegt am höchsten, welcher am tiefsten?",
        [
          text("Am höchsten: ", {
            ...sel(names, names.indexOf(top.name)),
            mistakes: places.filter((p) => p !== top).map((p) => ({
              option: names.indexOf(p.name),
              message: p.h < 0 ? "Negative Höhen liegen unter dem Meeresspiegel – dort ist es nicht am höchsten." : "Es gibt einen Ort mit größerer Höhe. Vergleiche die Zahlen.",
            })),
          }),
          text("Am tiefsten: ", {
            ...sel(names, names.indexOf(bottom.name)),
            mistakes: places.filter((p) => p !== bottom).map((p) => ({
              option: names.indexOf(p.name),
              message: p.h > 0 ? "Diese Höhe ist positiv – der Ort liegt über dem Meeresspiegel." : "Bei negativen Zahlen ist die mit dem größeren Betrag die kleinere.",
            })),
          }),
        ],
        `Vergleiche die Höhen von ${places[0].name} und den drei anderen Orten mit 0 am Meeresspiegel: Welche liegen darüber, welche darunter?`,
        `Am höchsten: ${top.name} (${fmt(top.h)} m) | am tiefsten: ${bottom.name} (${fmt(bottom.h)} m)`,
      ), hintRetry: lows.length >= 2
        ? `Vergleiche ${bareName(lows[0])} (${fmt(lows[0].h)} m) und ${bareName(lows[1])} (${fmt(lows[1].h)} m): Bei welchem liegen mehr Meter unter der Null?`
        : `Drei Orte liegen über dem Meeresspiegel, einer darunter: ${ups.map((p) => `${fmt(p.h)} m`).join(", ")}. Welche der drei positiven Höhen ist am größten?` },
    ],
  };
}

function flipSay(say: string): string {
  const swaps: [RegExp, string][] = [
    [/unter dem Gefrierpunkt/, "über dem Gefrierpunkt"], [/über dem Gefrierpunkt/, "unter dem Gefrierpunkt"],
    [/Grad Frost/, "°C über dem Nullpunkt"], [/unter dem Nullpunkt/, "über dem Nullpunkt"], [/über dem Nullpunkt/, "unter dem Nullpunkt"],
    [/Schulden/, "Guthaben"], [/Guthaben/, "Schulden"], [/im Minus/, "im Plus"], [/im Plus/, "im Minus"],
    [/unter dem Meeresspiegel/, "über dem Meeresspiegel"], [/über dem Meeresspiegel/, "unter dem Meeresspiegel"],
    [/(\d+)\. Obergeschoss/, "$1. Untergeschoss"],
  ];
  for (const [re, to] of swaps) if (re.test(say)) return say.replace(re, to);
  return say;
}

// rat-zahlengerade-ablesen ---------------------------------------------------------

const ABLESEN_L1: NumberLineSpec[] = [
  { start: -10, end: 10, step: 1, labelEvery: 5 }, { start: -8, end: 8, step: 1, labelEvery: 4 }, { start: -12, end: 8, step: 1, labelEvery: 4 },
  { start: -15, end: 5, step: 1, labelEvery: 5 }, { start: -10, end: 10, step: 1, labelEvery: 10 }, { start: -9, end: 6, step: 1, labelEvery: 3 },
];
const ABLESEN_L2: NumberLineSpec[] = [
  { start: -50, end: 50, step: 5, labelEvery: 25 }, { start: -100, end: 60, step: 10, labelEvery: 50 }, { start: -80, end: 40, step: 10, labelEvery: 40 },
  { start: -30, end: 30, step: 5, labelEvery: 15 }, { start: -1, end: 1, step: 0.1, labelEvery: 0.5 }, { start: -1.5, end: 0.5, step: 0.1, labelEvery: 0.5 },
  { start: -2, end: 1, step: 0.1, labelEvery: 1 }, { start: -60, end: 20, step: 5, labelEvery: 20 },
];
const ABLESEN_L3_INT: NumberLineSpec[] = [
  { start: -3000, end: 2000, step: 250, labelEvery: 1000 }, { start: -60, end: -20, step: 2, labelEvery: 10 },
  { start: -250, end: -50, step: 10, labelEvery: 50 }, { start: -4, end: -2, step: 0.1, labelEvery: 0.5 },
  { start: -1200, end: -200, step: 50, labelEvery: 200 }, { start: -500, end: 300, step: 50, labelEvery: 200 },
];

function zahlengeradeAblesen(level: Level, rng: Rng): Draft {
  if (level === 3 && coin(rng)) {
    // Brüche: Viertel oder Drittel
    const d = pick(rng, [3, 4]);
    const line: NumberLineSpec = { start: -2, end: 2, step: 1 / d, labelEvery: 1 };
    const [v1, v2] = retry(() => {
      const neg = -randInt(rng, 1, 2 * d - 1);
      const other = randInt(rng, -(2 * d - 1), 2 * d - 1);
      if (neg % d === 0 || other % d === 0 || Math.abs(neg - other) < 2) return null;
      if (Math.abs(neg) < d && Math.abs(other) < d) return null; // eine gemischte Zahl dabei
      return [neg, other].sort((a, b) => a - b) as [number, number];
    });
    const fs = [fr(v1, d), fr(v2, d)];
    return {
      steps: [{ ...step(
        "Welche Zahlen gehören zu den Buchstaben? Wähle das Vorzeichen und trage den Bruch ein, bei Bedarf mit Ganzen.",
        [
          { t: "numberline", line, marks: fs.map((f, i) => ({ value: frVal(f), label: LETTERS[i] })) },
          ...fs.map((f, i) => text(`${LETTERS[i]} = `, frGap(f))),
        ],
        `Zwischen 0 und 1 liegen gleich große Teile. Gehe von der Null nach links und zähle die Teile bis ${LETTERS[0]}.`,
        fs.map((f, i) => `${LETTERS[i]}: ${Math.abs([v1, v2][i])} ${d === 3 ? "Drittel" : "Viertel"} ${frVal(f) < 0 ? "links" : "rechts"} von 0 → ${frText(f)}`).join(" | "),
      ), hintRetry: `Zwischen der Null und der ersten beschrifteten Zahl links liegen ${d === 3 ? "drei" : "vier"} gleich große Schritte, jeder ist ${d === 3 ? "ein Drittel" : "ein Viertel"}. Welcher Strich gehört zu ${LETTERS[0]}?` }],
    };
  }
  const line = level === 1 ? pick(rng, ABLESEN_L1) : level === 2 ? pick(rng, ABLESEN_L2) : pick(rng, ABLESEN_L3_INT);
  const values = retry(() => {
    const vs = unlabeled(rng, line, 3);
    return vs.filter((v) => v < 0).length >= (line.end <= 0 ? 3 : 2) ? vs : null;
  });
  const lab1 = Math.ceil(line.start / line.labelEvery) * line.labelEvery;
  const lab2 = lab1 + line.labelEvery;
  const per = Math.round(line.labelEvery / line.step);
  const near = Math.min(line.end, Math.max(line.start, Math.round(values[0] / line.labelEvery) * line.labelEvery)) + 0;
  const stepsToA = Math.round(Math.abs(values[0] - near) / line.step);
  return {
    steps: [{ ...step(
      "Welche Zahlen gehören zu den Buchstaben? Trage sie unter der Zahlengeraden ein.",
      [{ t: "numberline", line, labelGaps: values.map((v, i) => ({ value: v, label: LETTERS[i], gap: sgap(v, { width: 5, mistakes: readMistakes(line, v) }) })) }],
      level === 1
        ? `Von ${fmt(line.start)} bis ${fmt(line.end)}: Wie groß ist ein Schritt? Gehe von einer beschrifteten Zahl aus.`
        : level === 2
          ? (() => {
              const label1 = Math.ceil(line.start / line.labelEvery) * line.labelEvery;
              const label2 = label1 + line.labelEvery;
              return `Von ${fmt(label1)} bis ${fmt(label2)}: Wie viele kleine Schritte liegen dazwischen, und wie groß ist ein Schritt?`;
            })()
          : `Von ${fmt(line.start)} bis ${fmt(line.end)}: Zwischen zwei beschrifteten Zahlen liegen mehrere Striche. Wie viele, und wie groß ist dann ein Schritt?`,
      `${stepText(line).replace(/\.$/, "")}; ` + values.map((v, i) => `${LETTERS[i]}: ${countFrom(line, v)}`).join("; "),
    ), hintRetry: `Zwischen ${fmt(lab1)} und ${fmt(lab2)} liegen ${per} kleine Schritte, also ist ein Schritt ${fmt(r3(line.step))}. Gehe von ${fmt(near)} aus ${stepsToA} ${stepsToA === 1 ? "Schritt" : "Schritte"} nach ${values[0] > near ? "rechts" : "links"}: Wo landest du?` }],
  };
}

// rat-zahlengerade-eintragen -------------------------------------------------------

const EINTRAGEN_L1: NumberLineSpec[] = [
  { start: -10, end: 10, step: 1, labelEvery: 5 }, { start: -10, end: 10, step: 1, labelEvery: 2 }, { start: -8, end: 8, step: 1, labelEvery: 4 },
  { start: -12, end: 8, step: 1, labelEvery: 4 }, { start: -15, end: 5, step: 1, labelEvery: 5 }, { start: -6, end: 10, step: 1, labelEvery: 2 },
];
const EINTRAGEN_L2: NumberLineSpec[] = [
  { start: -6, end: 6, step: 0.5, labelEvery: 2 }, { start: -8, end: 4, step: 0.5, labelEvery: 2 }, { start: -1, end: 1, step: 0.1, labelEvery: 0.5 },
  { start: -3, end: 1, step: 0.2, labelEvery: 1 }, { start: -2, end: 2, step: 0.2, labelEvery: 1 }, { start: -5, end: 5, step: 0.5, labelEvery: 1 },
];

function zahlengeradeEintragen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const d = pick(rng, [2, 3, 4, 4, 5, 6]);
    const lineD = d === 2 ? pick(rng, [2, 4]) : d;
    const span = lineD >= 5 ? 3 : 4;
    const start = pick(rng, span === 3 ? [-3, -2] : [-4, -3, -2]);
    const line: NumberLineSpec = { start, end: start + span, step: 1 / lineD, labelEvery: 1 };
    const f = retry(() => {
      const n = randInt(rng, (start + 0) * d + 1, (start + span) * d - 1);
      const g = fr(n, d);
      if (g.d !== d || n === 0) return null;
      return frVal(g) < 0 || coin(rng, 0.2) ? g : null;
    });
    const lo = Math.floor(frVal(f));
    const hi = lo + 1;
    const fi = frInline(f);
    return {
      steps: [
        { ...step(
          "Zwischen welchen ganzen Zahlen liegt die Zahl?",
          [text(sgap(lo, { width: 3, mistakes: lo < 0 ? [mk(hi, `${frText(f)} ist kleiner als ${fmt(hi)}: Es liegt links davon.`), mk(-lo, "Achte auf das Vorzeichen.")] : [] }), " < ", fi, " < ", sgap(hi, { width: 3, mistakes: hi <= 0 ? [mk(hi - 1, `${frText(f)} liegt rechts von ${fmt(hi - 1)}.`)] : [] }))],
          `Trage ${frText(f)} auf der Zahlengeraden ein und lies die beiden Nachbarzahlen ab.`,
          `${fmt(lo)} < ${frText(f)} < ${fmt(hi)}`,
        ), hintRetry: `Die Zahl als Dezimalzahl: ${fmt(r3(frVal(f)))}. Zwischen welchen zwei ganzen Zahlen liegt sie?` },
        step(
          "Markiere die Zahl auf der Zahlengeraden.",
          [text("Zahl: ", fi), { t: "numberline", line, point: { gap: "point", answer: frVal(f), tolerance: 0 } }],
          `Starte bei ${fmt(frVal(f) < 0 ? hi : lo)} und zähle die kleinen Schritte nach ${frVal(f) < 0 ? "links" : "rechts"} bis ${frText(f)}.`,
          `Eine Einheit hat ${lineD} Teile. ${frText(f)} liegt zwischen ${fmt(lo)} und ${fmt(hi)}.`,
        ),
      ],
    };
  }
  const line = level === 1 ? pick(rng, EINTRAGEN_L1) : pick(rng, EINTRAGEN_L2);
  const values = retry(() => {
    const ok = (v: number) => (level === 2 ? !Number.isInteger(v) : true) && Math.abs(v) > line.step * 1.5;
    const [a] = unlabeled(rng, line, 1, 1, (v) => v < 0 && ok(v));
    // zweite Zahl: Gegenzahl oder eine weitere Zahl (auch positiv)
    const b = coin(rng, 0.4) && -a <= line.end && !onLabel(line, -a) ? -a : unlabeled(rng, line, 1, 1, (v) => ok(v) && Math.abs(v - a) > 3 * line.step && (v > 0 || coin(rng, 0.4)))[0];
    return b === a ? null : [a, b];
  });
  const near0 = Math.min(line.end, Math.max(line.start, Math.round(values[0] / line.labelEvery) * line.labelEvery)) + 0;
  const k0 = Math.round(Math.abs(values[0] - near0) / line.step);
  return {
    steps: [{ ...step(
      "Markiere die Zahlen auf den Zahlengeraden.",
      values.flatMap((v): Content[] => [text(`Zahl ${fmt(v)}:`), { t: "numberline", line, point: { gap: "point", answer: v, tolerance: 0 } }]),
      `Für ${fmt(values[0])}: Suche die nächste beschriftete Zahl und zähle die Schritte bis ${fmt(values[0])}.`,
      `${stepText(line).replace(/\.$/, "")}; ` + values.map((v) => countFrom(line, v)).join("; "),
    ), hintRetry: `Ein Schritt ist ${fmt(r3(line.step))}. Für ${fmt(values[0])}: Gehe von ${fmt(near0)} aus ${k0} ${k0 === 1 ? "Schritt" : "Schritte"} nach ${values[0] > near0 ? "rechts" : "links"}.` }],
  };
}

// rat-gegenzahl --------------------------------------------------------------------

const GEGEN_M = "Die Gegenzahl liegt auf der anderen Seite der Null – sie hat das andere Vorzeichen.";

function gegenzahl(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const xs = retry(() => {
      const vs = distinct(4, () => intNot(rng, -30, 30), (v) => Math.abs(v));
      return vs.some((v) => v < 0) && vs.some((v) => v > 0) ? vs : null;
    });
    return {
      steps: [{ ...step(
        "Gib die Gegenzahl an.",
        [table(["Zahl", "Gegenzahl"], xs.map((x) => [fmt(x), sgap(-x, { mistakes: [mk(x, GEGEN_M)] })]))],
        `Nimm ${fmt(xs[0])}: Wie weit ist sie von der Null entfernt, und auf welcher Seite liegt sie?`,
        xs.map((x) => `${fmt(x)} → ${fmt(-x)}`).join(" | "),
      ), hintRetry: `${fmt(xs[0])} liegt ${fmt(Math.abs(xs[0]))} Schritte von der Null entfernt. Gehe dieselbe Strecke auf die andere Seite: Welche Zahl steht dort?` }],
    };
  }
  if (level === 2) {
    const decs = distinct(2, () => {
      const m = randInt(rng, 1, 99);
      return m % 10 === 0 ? null : r3((coin(rng) ? -1 : 1) * m / 10);
    }, (v) => Math.abs(v));
    const fracs = distinct(2, () => {
      const d = pick(rng, [2, 3, 4, 5, 6, 8]);
      const n = randInt(rng, 1, 3 * d - 1);
      const f = fr(coin(rng) ? -n : n, d);
      return f.d === 1 ? null : f;
    }, (f) => `${Math.abs(f.n)}/${f.d}`);
    if (decs.every((v) => v > 0)) decs[0] = -decs[0];
    if (fracs.every((f) => f.n < 0)) fracs[1] = fr(-fracs[1].n, fracs[1].d);
    const rows = shuffle(rng, [
      ...decs.map((x) => ({ cells: [fmt(x), sgap(-x, { width: 5, mistakes: [mk(x, GEGEN_M)] })] as (string | Inline | Inline[])[], why: `${fmt(x)} → ${fmt(-x)}` })),
      ...fracs.map((f) => {
        const signMistakes = f.n < 0
          ? [{ option: 1, message: "Die Gegenzahl einer negativen Zahl ist positiv." }]
          : [{ option: 0, message: "Die Gegenzahl einer positiven Zahl ist negativ." }];
        return { cells: [frInline(f), frGap(fr(-f.n, f.d), signMistakes)] as (string | Inline | Inline[])[], why: `${frText(f)} → ${frText(fr(-f.n, f.d))}` };
      }),
    ]);
    return {
      steps: [{ ...step(
        "Gib die Gegenzahl an. Bei Brüchen: Vorzeichen wählen, dann den Bruch eintragen.",
        [table(["Zahl", "Gegenzahl"], rows.map((r) => r.cells))],
        `Nimm ${fmt(decs[0])}: Wie weit ist sie von der Null entfernt, und auf welcher Seite liegt sie?`,
        rows.map((r) => r.why).join(" | "),
      ), hintRetry: `${fmt(decs[0])} liegt ${fmt(Math.abs(decs[0]))} Einheiten von der Null entfernt. Welche Zahl liegt gleich weit auf der anderen Seite?` }],
    };
  }
  // Stufe 3: x | −x | −(−x), teils rückwärts, mit der 0; dann Abstand zur Null
  const vals = distinct(3, () => (coin(rng, 0.7) ? intNot(rng, -40, 40) : r3((coin(rng) ? -1 : 1) * randInt(rng, 11, 99) / 10)), (v) => Math.abs(v));
  const kinds = shuffle(rng, ["x", "negx", "x"]);
  const shownIdx = kinds.indexOf("x");
  const W = { width: 5 };
  const rowFor = (x: number, kind: string): (string | Inline | Inline[])[] => {
    const back = mk(-x, "Zweimal die Gegenzahl bilden führt zurück zur Ausgangszahl.");
    if (kind === "x") return [fmt(x), sgap(-x, { ...W, mistakes: [mk(x, GEGEN_M)] }), sgap(x, { ...W, mistakes: [back] })];
    return [sgap(x, { ...W, mistakes: [mk(-x, "x ist die Gegenzahl von −x.")] }), fmt(-x), sgap(x, { ...W, mistakes: [back] })];
  };
  const rows = [...vals.map((x, i) => rowFor(x, kinds[i]))];
  rows.splice(randInt(rng, 0, 3), 0, ["0", sgap(0, W), sgap(0, W)]);
  const a = Math.abs(intNot(rng, 2, 25));
  return {
    steps: [
      { ...step(
        "Fülle die Tabelle aus.",
        [table(["x", "−x", "−(−x)"], rows)],
        `Nimm die Zeile mit x = ${fmt(vals[shownIdx])}. Auf welcher Seite der Null liegt die Zahl, und wie weit ist sie entfernt?`,
        vals.map((x) => `x = ${fmt(x)}: −x = ${fmt(-x)}, −(−x) = ${fmt(x)}`).join(" | ") + " | 0 ist ihre eigene Gegenzahl.",
      ), hintRetry: `${fmt(vals[shownIdx])} liegt ${fmt(Math.abs(vals[shownIdx]))} Schritte von der Null entfernt. Die Gegenzahl liegt dieselbe Strecke auf der anderen Seite.` },
      { ...step(
        `Wie weit sind ${a} und ${fmt(-a)} von der Null und voneinander entfernt?`,
        [
          text(`Abstand von ${a} zur Null: `, sgap(a, { width: 3 })),
          text(`Abstand von ${fmt(-a)} zur Null: `, sgap(a, { width: 3, mistakes: [mk(-a, "Ein Abstand ist nie negativ.")] })),
          text(`Abstand zwischen ${a} und ${fmt(-a)}: `, sgap(2 * a, { width: 3, mistakes: [mk(a, "Von der einen Zahl bis zur Null und dann noch bis zur anderen Zahl.")] })),
        ],
        `Zähle von ${a} bis zur Null und dann dieselbe Strecke weiter bis ${fmt(-a)}.`,
        `beide ${a} Einheiten von der Null entfernt | voneinander ${a} + ${a} = ${2 * a}`,
      ), hintRetry: `Von ${a} bis 0 sind es ${a} Schritte, von ${fmt(-a)} bis 0 genauso viele. Wie weit sind die beiden Zahlen dann voneinander entfernt?` },
    ],
  };
}

// rat-zahlbereiche -----------------------------------------------------------------

interface NumCard { show: Inline[]; v: number; int: boolean; key: string; txt: string; kind: NK }
type NK = "posInt" | "negInt" | "posDec" | "negDec" | "posFrac" | "negFrac" | "zero" | "intFrac";

function numCard(rng: Rng, kind: NK): NumCard {
  if (kind === "zero") return { show: ["0"], v: 0, int: true, key: "0", txt: "0", kind };
  if (kind === "posInt" || kind === "negInt") {
    const v = (kind === "negInt" ? -1 : 1) * randInt(rng, 1, 60);
    return { show: [fmt(v)], v, int: true, key: String(v), txt: fmt(v), kind };
  }
  if (kind === "posDec" || kind === "negDec") {
    const v = r3((kind === "negDec" ? -1 : 1) * pick(rng, [randInt(rng, 1, 9) / 10, randInt(rng, 11, 99) / 10, randInt(rng, 101, 999) / 100].filter((x) => !Number.isInteger(x))));
    return { show: [fmt(v)], v, int: false, key: String(v), txt: fmt(v), kind };
  }
  if (kind === "intFrac") {
    const d = pick(rng, [2, 3, 4, 5]);
    const w = randInt(rng, 1, 4) * (coin(rng) ? -1 : 1);
    return { show: [w < 0 ? "−" : "", { frac: { num: Math.abs(w) * d, den: d } }].filter((x) => x !== ""), v: w, int: true, key: `i${w}/${d}`, txt: `${w < 0 ? "−" : ""}${Math.abs(w) * d}/${d} (= ${fmt(w)})`, kind };
  }
  const f = retry(() => {
    const d = pick(rng, [2, 3, 4, 5, 7, 8]);
    const g = fr(randInt(rng, 1, 2 * d - 1), d);
    return g.d === 1 ? null : g;
  });
  const g = kind === "negFrac" ? fr(-f.n, f.d) : f;
  return { show: frInline(g), v: frVal(g), int: false, key: frText(g), txt: frText(g), kind };
}

const STATEMENTS: [string, boolean, string][] = [
  ["Jede ganze Zahl größer als 0 ist eine natürliche Zahl.", true, "die natürlichen Zahlen sind 0, 1, 2, 3, …; jede ganze Zahl größer als 0 gehört dazu"],
  ["Jede natürliche Zahl ist auch eine ganze Zahl.", true, "ℤ enthält alle natürlichen Zahlen"],
  ["Jede ganze Zahl ist auch eine rationale Zahl.", true, "z. B. −3 = −3/1"],
  ["Jede rationale Zahl ist eine ganze Zahl.", false, "z. B. 1/2 ist nicht ganz"],
  ["Jede negative Zahl ist eine ganze Zahl.", false, "z. B. −0,5 ist nicht ganz"],
  ["Es gibt eine kleinste ganze Zahl.", false, "zu jeder ganzen Zahl gibt es eine kleinere, z. B. −1000 und −1001"],
  ["Es gibt eine größte negative ganze Zahl.", true, "das ist −1"],
  ["Es gibt eine größte negative rationale Zahl.", false, "zwischen jeder negativen Zahl und 0 liegt noch eine, z. B. −0,1 < −0,01"],
  ["Zwischen zwei verschiedenen ganzen Zahlen liegt immer eine weitere ganze Zahl.", false, "zwischen 3 und 4 liegt keine"],
  ["Zwischen zwei verschiedenen rationalen Zahlen liegt immer eine weitere rationale Zahl.", true, "z. B. die Mitte der beiden"],
  ["Die Gegenzahl einer ganzen Zahl ist wieder eine ganze Zahl.", true, "z. B. 7 → −7, −2 → 2"],
  ["Die Gegenzahl einer positiven ganzen Zahl ist eine natürliche Zahl.", false, "z. B. die Gegenzahl von 5 ist −5"],
  ["Jeder Bruch ist eine rationale Zahl.", true, "ℚ sind genau die Zahlen, die man als Bruch schreiben kann"],
  ["Ein Bruch kann auch eine ganze Zahl sein.", true, "z. B. 6/3 = 2"],
  ["Jede Dezimalzahl mit endlich vielen Nachkommastellen ist eine rationale Zahl.", true, "z. B. 0,37 = 37/100"],
  ["Es gibt rationale Zahlen, die keine ganzen Zahlen sind.", true, "z. B. 1/2"],
];

type SelMistakes = { option: number; message: string }[];
/** „positiv“ / „negativ“: Meldung zur falschen Option (0 = ja, 1 = nein) */
function signSel(c: NumCard, which: "pos" | "neg"): SelMistakes {
  if (c.v === 0) return [{ option: 0, message: "Die 0 ist weder positiv noch negativ." }];
  const right = which === "pos" ? c.v > 0 : c.v < 0;
  if (right) return [{ option: 1, message: which === "pos" ? "Die Zahl hat kein Minus. Sie liegt rechts von der Null." : "Die Zahl hat ein Minus. Sie liegt links von der Null." }];
  return [{ option: 0, message: which === "pos" ? "Die Zahl hat ein Minus. Sie liegt links von der Null." : "Die Zahl hat kein Minus. Sie liegt rechts von der Null." }];
}
function wholeSel(c: NumCard): SelMistakes {
  if (c.int) return [{ option: 1, message: c.kind === "intFrac" ? "Kürze den Bruch: Kommt eine ganze Zahl heraus?" : "Die Zahl hat keine Nachkommastellen und keinen Bruchteil." }];
  return [{ option: 0, message: c.kind === "posDec" || c.kind === "negDec" ? "Die Zahl hat Nachkommastellen." : "Der Bruch lässt sich nicht zu einer ganzen Zahl kürzen: Es bleibt ein Rest." }];
}
/** kleinster Zahlbereich: Meldungen zu den falschen Optionen (0 = ℕ, 1 = ℤ, 2 = ℚ) */
function areaMistakes(c: NumCard, ans: number): SelMistakes {
  const out: SelMistakes = [];
  if (ans >= 1) out.push({ option: 0, message: c.v < 0 ? "ℕ enthält keine negativen Zahlen." : "ℕ enthält nur ganze Zahlen – die Zahl ist nicht ganz." });
  if (ans === 2) out.push({ option: 1, message: "Die Zahl ist nicht ganz." });
  if (ans < 2) out.push({ option: 2, message: c.kind === "intFrac" ? "Kürze zuerst – ist das eine ganze Zahl?" : "Gesucht ist der kleinste Zahlbereich – gehört die Zahl schon zu einem kleineren?" });
  if (ans === 0) out.push({ option: 1, message: "Gesucht ist der kleinste Zahlbereich – gehört die Zahl schon zu einem kleineren?" });
  return out;
}

function zahlbereiche(level: Level, rng: Rng): Draft {
  if (level === 3) {
    type Row = [Inline[], boolean, string];
    const own: Row[] = [];
    const n = randInt(rng, 2, 40);
    own.push(pick(rng, [
      [[`−${n} ist eine natürliche Zahl.`], false, "natürliche Zahlen sind nicht negativ"], [[`−${n} ist eine ganze Zahl.`], true, "keine Nachkommastellen"], [[`−${n} ist eine rationale Zahl.`], true, `−${n} = −${n}/1`],
    ] as Row[]));
    const d = pick(rng, [2, 3, 4, 5]);
    const k = randInt(rng, 2, 5);
    const dd = randInt(rng, 1, 9);
    own.push(pick(rng, [
      [["−", { frac: { num: d * k, den: d } }, " ist eine ganze Zahl."], true, `−${d * k}/${d} = −${k}`], [[`${n},5 ist eine ganze Zahl.`], false, "sie hat Nachkommastellen"], [[`−${n},${dd} ist eine rationale Zahl.`], true, `−${n},${dd} = −${n * 10 + dd}/10`],
    ] as Row[]));
    const rows: Row[] = shuffle(rng, [...sample(rng, STATEMENTS, 3).map(([a, b, c]): Row => [[a], b, c]), pick(rng, own)]);
    const plain = (x: Inline[]) => x.map((p) => (typeof p === "string" ? p : "frac" in p ? `${p.frac.num}/${p.frac.den}` : "")).join("");
    if (rows.every((r) => r[1]) || rows.every((r) => !r[1])) return zahlbereiche(3, rng);
    const feedback = (why: string) => (why.endsWith(".") ? why : why + ".");
    return {
      steps: [
        step(
          "Stimmt die Aussage?",
          [table(["Aussage", ""], rows.map(([s, t, why]) => [s, { ...sel(SN, t ? 0 : 1), mistakes: [{ option: t ? 1 : 0, message: (t ? "Doch: " : "Das stimmt nicht: ") + feedback(why) }] }]))],
          (() => {
            const s = plain(rows[0][0]);
            if (/^[−\d]/.test(s)) return `Prüfe „${s}“: Gehört die Zahl zu dem genannten Zahlbereich?`;
            if (/^(Es gibt|Ein |Eine )/.test(s) || /\bkann\b/.test(s)) return `Prüfe „${s}“: Finde ein Beispiel. Findest du keines, stimmt die Aussage nicht.`;
            return `Prüfe „${s}“: Suche ein Gegenbeispiel. Findest du keines, stimmt die Aussage.`;
          })(),
          rows.map(([s, t, why]) => `${plain(s)} → ${t ? "stimmt" : "stimmt nicht"} (${why})`).join(" | "),
        ),
        { ...step(
          "Gib eine Zahl an, die zwischen −0,6 und −0,59 liegt.",
          [text("Zahl: ", sgap(-0.595, { width: 6, decimal: true, accept: "-0.6 < x < -0.59", mistakes: [mk(-0.6, "Die Grenze gehört nicht dazu: „zwischen“ heißt ohne −0,6."), mk(-0.59, "Die Grenze gehört nicht dazu: „zwischen“ heißt ohne −0,59.")] }))],
          "Schreibe −0,6 und −0,59 mit drei Nachkommastellen: Wie groß ist der Abstand in Tausendsteln?",
          "z. B. −0,595, denn −0,6 < −0,595 < −0,59",
        ), hintRetry: `Zwischen −0,600 und −0,590 liegen zehn Tausendstel. Nenne eine Zahl genau in der Mitte der beiden.` },
      ],
    };
  }
  if (level === 1) {
    const kinds = shuffle<NK>(rng, ["zero", "negInt", pick<NK>(rng, ["posInt", "posDec"]), pick<NK>(rng, ["posFrac", "negFrac"])]);
    const cards = distinct(4, (() => { let i = 0; return () => numCard(rng, kinds[i++ % 4]); })(), (c) => c.key);
    const c0 = cards[0];
    const signPart = c0.v < 0 ? "Das Minus zeigt: negativ, nicht positiv." : c0.v > 0 ? "Ohne Minus ist die Zahl positiv." : "Weder Minus noch Plus: weder positiv noch negativ.";
    const wholeQ = c0.kind === "posFrac" || c0.kind === "negFrac"
      ? "Lässt sich der Bruch zu einer ganzen Zahl kürzen?"
      : c0.kind === "intFrac"
        ? "Teile oben durch unten: Bleibt ein Rest?"
        : "Hat sie Nachkommastellen?";
    return {
      steps: [{ ...step(
        "Kreuze an: Ist die Zahl positiv, negativ, ganz?",
        [table(["Zahl", "positiv", "negativ", "ganze Zahl"], cards.map((c) => [c.show, { ...sel(JN, c.v > 0 ? 0 : 1), mistakes: signSel(c, "pos") }, { ...sel(JN, c.v < 0 ? 0 : 1), mistakes: signSel(c, "neg") }, { ...sel(JN, c.int ? 0 : 1), mistakes: wholeSel(c) }]))],
        `Nimm ${cards[0].txt}: Hat die Zahl ein Minus? Hat sie Nachkommastellen?`,
        cards.map((c) => `${c.txt}: ${c.v > 0 ? "positiv" : c.v < 0 ? "negativ" : "weder positiv noch negativ"}, ${c.int ? "ganz" : "nicht ganz"}`).join(" | "),
      ), hintRetry: `Nimm ${c0.txt}: ${signPart} ${wholeQ}` }],
    };
  }
  // Stufe 2: kleinster Zahlbereich je Zahl (ℕ ⊂ ℤ ⊂ ℚ); die Zahlarten sind jedes Mal anders gemischt
  const POOL: NK[] = ["posInt", "negInt", "posDec", "negDec", "posFrac", "negFrac", "intFrac", "posInt", "negInt", "zero"];
  const inN = (c: NumCard) => c.int && c.v >= 0;
  const smallest = (c: NumCard) => (inN(c) ? 0 : c.int ? 1 : 2);
  const cards = retry(() => {
    const cs = distinct(5, () => numCard(rng, pick(rng, POOL)), (c) => c.key);
    return new Set(cs.map(smallest)).size >= 2 ? cs : null;
  });
  const AREAS = ["ℕ", "ℤ", "ℚ"];
  return {
    steps: [{ ...step(
      "Gib den kleinsten Zahlbereich an, zu dem die Zahl gehört.",
      [table(["Zahl", "kleinster Zahlbereich"], cards.map((c) => [c.show, { ...sel(AREAS, smallest(c)), mistakes: areaMistakes(c, smallest(c)) }]))],
      `Prüfe ${cards[0].txt}: Ist sie ganz, und ist sie negativ?`,
      cards.map((c) => `${c.txt}: ${AREAS[smallest(c)]}${smallest(c) === 0 ? " (also auch in ℤ und ℚ)" : smallest(c) === 1 ? " (also auch in ℚ)" : ""}`).join(" | "),
    ), hintRetry: `Prüfe ${cards[0].txt} zuerst: ${cards[0].int ? "Sie ist eine ganze Zahl." : "Sie ist keine ganze Zahl."} Welcher Bereich ist dann der kleinste?` }],
  };
}

// rat-abstand-null -----------------------------------------------------------------

function abstandNull(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ds = distinct(2, () => (coin(rng, 0.75) ? randInt(rng, 1, 40) : r3(randInt(rng, 11, 99) / 10)), (v) => v);
    return {
      steps: [{ ...step(
        "Welche zwei Zahlen haben von der Null den angegebenen Abstand? Schreibe die kleinere Zahl zuerst.",
        ds.map((d) => text(`Abstand ${fmt(d)}: `, sgap(-d, { width: 5, mistakes: [mk(d, "Die kleinere der beiden Zahlen liegt links von der Null – sie ist negativ.")] }), " und ", sgap(d, { width: 5 }))),
        `Trage vom Nullpunkt ${fmt(ds[0])} Schritte nach links und ${fmt(ds[0])} nach rechts ab: Welches Vorzeichen hat die linke Zahl, welches die rechte?`,
        ds.map((d) => `Abstand ${fmt(d)}: ${fmt(-d)} und ${fmt(d)}`).join(" | "),
      ), hintRetry: `Trage ${fmt(ds[0])} Schritte links und ${fmt(ds[0])} Schritte rechts von der Null ab. Links steht die Zahl mit Minus, rechts ohne.` }],
    };
  }
  if (level === 2) {
    const [a, b] = retry(() => {
      const a = randInt(rng, -25, -2);
      const b = a + randInt(rng, 3, 6);
      return b <= 4 ? [a, b] : null;
    });
    const inside = Array.from({ length: b - a - 1 }, (_, i) => a + 1 + i);
    const options = Array.from({ length: b - a + 5 }, (_, i) => fmt(a - 2 + i));
    const outer = options.flatMap((_, index) => {
      const v = a - 2 + index;
      if (v === a || v === b) return [{ option: index, message: `Du hast die Grenze mitgezählt: „zwischen“ heißt ohne ${fmt(a)} und ohne ${fmt(b)}.` }];
      if (v < a || v > b) return [{ option: index, message: `Diese Zahl liegt ${v < a ? "links vor" : "rechts hinter"} dem Bereich zwischen ${fmt(a)} und ${fmt(b)}.` }];
      return [];
    });
    return {
      steps: [{ ...step(
        `Wähle alle ganzen Zahlen, die zwischen ${fmt(a)} und ${fmt(b)} liegen. Die beiden Grenzen gehören nicht dazu.`,
        [{ t: "choice", options, answer: inside.map((v) => options.indexOf(fmt(v))), multiple: true, mistakes: outer }],
        `Zähle die ganzen Zahlen zwischen ${fmt(a)} und ${fmt(b)}: Beginne direkt rechts von ${fmt(a)}.`,
        `Zwischen ${fmt(a)} und ${fmt(b)} liegen ${inside.map(fmt).join(", ")}.`,
      ), hintRetry: `Direkt rechts von ${fmt(a)} liegt ${fmt(a + 1)}. Zähle dann bis kurz vor ${fmt(b)}.` }],
    };
  }
  const form = pick(rng, ["minmax", "minmax", "strict", "neg", "less"]);
  const q = randInt(rng, form === "strict" ? 4 : 3, 6);
  const p = randInt(rng, 1, q - (form === "strict" ? 3 : 1));
  let say: string;
  let ok: (v: number) => boolean;
  let lead = "Wähle alle ganzen Zahlen";
  if (form === "minmax") { say = `mindestens ${p} und höchstens ${q}`; ok = (v) => Math.abs(v) >= p && Math.abs(v) <= q; }
  else if (form === "strict") { say = `mehr als ${p} und weniger als ${q}`; ok = (v) => Math.abs(v) > p && Math.abs(v) < q; }
  else if (form === "neg") { say = `höchstens ${q}`; lead = "Wähle alle negativen ganzen Zahlen"; ok = (v) => v < 0 && Math.abs(v) <= q; }
  else { say = `weniger als ${q}`; ok = (v) => Math.abs(v) < q; }
  const lo = -(q + randInt(rng, 1, 2));
  const hi = q + randInt(rng, 1, 2);
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const options = all.map(fmt);
  const good = all.filter(ok);
  const distMsg = (v: number, index: number) => {
    const abs = Math.abs(v);
    if (form === "strict" && (abs === p || abs === q)) return [{ option: index, message: `Die Grenze gehört nicht dazu: „mehr als ${p} und weniger als ${q}“ heißt ohne die Grenzen.` }];
    if (form === "neg" && v >= 0) return [{ option: index, message: "Gesucht sind nur negative Zahlen – 0 und positive Zahlen gehören nicht dazu." }];
    if (form === "less" && abs === q) return [{ option: index, message: `Die Grenze gehört nicht dazu: „weniger als ${q}“ heißt ohne ${q}.` }];
    if (abs === 0) return [{ option: index, message: "0 hat Abstand 0 zur Null – gefragt sind Zahlen mit größerem Abstand." }];
    return [{ option: index, message: `Der Abstand von ${fmt(v)} zur Null ist ${abs} – das passt nicht zu „${say}“.` }];
  };
  const distMistakes = all.flatMap((v, index) => (ok(v) ? [] : distMsg(v, index)));
  const distRetry = form === "minmax"
    ? `Der Abstand liegt zwischen ${p} und ${q}, auf beiden Seiten der Null. Prüfe zuerst die Zahl mit Abstand ${p}.`
    : form === "strict"
      ? `Mehr als ${p} heißt: Der Abstand ${p} gehört nicht dazu. Prüfe zuerst den Abstand ${p + 1} auf beiden Seiten.`
      : form === "neg"
        ? `Der Abstand darf höchstens ${q} sein: Beginne bei −1 und prüfe nach links, solange der Abstand höchstens ${q} ist.`
        : `Der Abstand ${q} zählt nicht mit, der Abstand ${q - 1} schon. Prüfe dann den Abstand ${q - 1} auf beiden Seiten.`;
  return {
    steps: [{ ...step(
      `${lead}, deren Abstand zur Null ${say} beträgt.`,
      [{ t: "choice", options, answer: good.map((v) => options.indexOf(fmt(v))), multiple: true, mistakes: distMistakes }],
      `Prüfe ${fmt(form === "neg" ? -p : p)}: Sein Abstand zur Null ist ${fmt(p)}. Gehört es zu „${say}“?`,
      `Passend: ${good.map(fmt).join(", ")}. Auf der Zahlengeraden ist der Abstand die Anzahl der Schritte bis zur Null.`,
    ), hintRetry: distRetry }],
  };
}

// ===========================================================================
// 3.2 Koordinatensystem mit vier Quadranten

type Coord = Extract<Content, { t: "coord" }>;
const R = 6;
const baseCoord = (extra: Partial<Coord> = {}): Coord => ({ t: "coord", xMin: -R, xMax: R, yMin: -R, yMax: R, ...extra });
/** Punkt mit Koordinaten, geschützte Leerzeichen (kein Umbruch mitten in „A(−2 | 1)“) */
const ptS = (label: string, p: Pt) => `${label}(${fmt(p[0])}\u00A0|\u00A0${fmt(p[1])})`;
const eqPt = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
const quadOf = (p: Pt) => (p[0] === 0 || p[1] === 0 ? 0 : p[0] > 0 ? (p[1] > 0 ? 1 : 4) : p[1] > 0 ? 2 : 3);
const ROMAN = ["", "I", "II", "III", "IV"];

const SWAP_X = "Zuerst kommt die x-Koordinate: Wie weit nach rechts oder links?";
const SWAP_Y = "Die zweite Zahl ist die y-Koordinate: Wie weit nach oben oder unten?";

/** Koordinaten-Lücken „A( ☐ | ☐ )“ mit Vertauschungs- und Vorzeichenfehlern */
function coordGaps(label: string, p: Pt, extra: { decimal?: boolean; unitMistake?: number; xm?: Mistake[]; ym?: Mistake[] } = {}): Content {
  const [x, y] = p;
  const xm = [...(extra.xm ?? []), ...(y !== x && y !== -x ? [mk(y, SWAP_X)] : []), mk(-x, x < 0 ? "Links vom Ursprung ist x negativ." : "Rechts vom Ursprung ist x positiv.")];
  const ym = [...(extra.ym ?? []), ...(x !== y && x !== -y ? [mk(x, SWAP_Y)] : []), mk(-y, y < 0 ? "Unterhalb der x-Achse ist y negativ." : "Oberhalb der x-Achse ist y positiv.")];
  if (extra.unitMistake) {
    if (x !== 0) xm.push(mk(x / extra.unitMistake, `Ein Kästchen steht hier für ${extra.unitMistake} Einheiten. Lies an der Achse ab.`));
    if (y !== 0) ym.push(mk(y / extra.unitMistake, `Ein Kästchen steht hier für ${extra.unitMistake} Einheiten. Lies an der Achse ab.`));
  }
  const o = { width: 3, ...(extra.decimal ? { decimal: true } : {}) };
  return text(`${label}(`, sgap(x, { ...o, mistakes: xm }), " | ", sgap(y, { ...o, mistakes: ym }), ")");
}

function walk(p: Pt): string {
  const [x, y] = p;
  const h = x === 0 ? "" : `${fmt(Math.abs(x))} nach ${x > 0 ? "rechts" : "links"}`;
  const v = y === 0 ? "" : `${fmt(Math.abs(y))} nach ${y > 0 ? "oben" : "unten"}`;
  return [h, v].filter(Boolean).join(", ") || "im Ursprung";
}

function randPt(rng: Rng, r: number, ok: (p: Pt) => boolean = () => true, stepV = 1): Pt {
  return retry(() => {
    const k = Math.round(r / stepV);
    const p: Pt = [r3(randInt(rng, -k, k) * stepV), r3(randInt(rng, -k, k) * stepV)];
    return ok(p) ? p : null;
  });
}

/** n verschiedene Punkte (nicht zu nah beieinander) */
function ptsDistinct(n: number, make: () => Pt): Pt[] {
  return retry(() => {
    const out: Pt[] = [];
    for (let i = 0; i < 60 && out.length < n; i++) {
      const p = make();
      if (out.every((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) >= 2)) out.push(p);
    }
    return out.length === n ? out : null;
  });
}

// koord4-ablesen -----------------------------------------------------------------

function koordAblesen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Eckpunkte einer Figur, ein Kästchen = 2 Einheiten
    const n = pick(rng, [3, 4]);
    const P = retry(() => {
      const pts = ptsDistinct(n, () => randPt(rng, 8, (p) => p[0] !== 0 && p[1] !== 0, 2));
      const quads = new Set(pts.map(quadOf));
      if (quads.size < n - 1) return null;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
        const [a, b, c] = [pts[i], pts[j], pts[k]];
        if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) < 16) return null;
      }
      const c = [pts.reduce((a, p) => a + p[0], 0) / n, pts.reduce((a, p) => a + p[1], 0) / n];
      const sorted = [...pts].sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
      return pts.some((p) => Math.abs(p[0]) >= 6 || Math.abs(p[1]) >= 6) ? sorted : null;
    });
    const names = LETTERS.slice(0, n);
    return {
      steps: [step(
        "Lies die Koordinaten der Eckpunkte ab. Achtung: Ein Kästchen steht für 2 Einheiten.",
        [
          { t: "coord", xMin: -10, xMax: 10, yMin: -10, yMax: 10, xStep: 2, yStep: 2, xLabelEvery: 4, yLabelEvery: 4, polygons: [{ points: P }], points: P.map((p, i) => ({ at: p, label: names[i] })) },
          ...P.map((p, i) => coordGaps(names[i], p, { unitMistake: 2 })),
        ],
        `Nimm Punkt ${names[0]} im ${["ersten", "zweiten", "dritten", "vierten"][quadOf(P[0]) - 1]} Quadranten: Ein Kästchen steht für 2 Einheiten. Wie viele Kästchen bis zur y-Achse?`,
        P.map((p, i) => `${ptS(names[i], p)}: ${walk(p)}`).join(" | "),
      )],
    };
  }
  const n = level === 1 ? 3 : 4;
  const P = retry(() => {
    const pts = ptsDistinct(n, () => randPt(rng, 5, (p) => (level === 1 ? p[1] > 0 && p[0] !== 0 : p[0] !== 0 || p[1] !== 0)));
    if (level === 1) return pts.some((p) => p[0] < 0) && pts.some((p) => p[0] > 0) ? pts : null;
    const quads = pts.map(quadOf);
    return quads.filter((q) => q === 0).length === 1 && new Set(quads).size === 4 ? pts : null;
  });
  const names = LETTERS.slice(0, n);
  const axisI = Math.max(0, P.findIndex((p) => p[0] === 0 || p[1] === 0));
  return {
    steps: [step(
      "Lies die Koordinaten der Punkte ab.",
      [
        baseCoord({ points: P.map((p, i) => ({ at: p, label: names[i] })) }),
        ...P.map((p, i) => coordGaps(names[i], p)),
      ],
      level === 1 ? `Nimm Punkt ${names[0]} im ${["ersten", "zweiten", "dritten", "vierten"][quadOf(P[0]) - 1]} Quadranten: Ein Kästchen ist 1 Einheit. Zähle zuerst waagerecht, dann senkrecht.` : `${names[axisI]} liegt auf der ${P[axisI][0] === 0 ? "y" : "x"}-Achse. Welche Koordinate ist 0, welche liest du ab?`,
      P.map((p, i) => `${ptS(names[i], p)}: ${walk(p)}`).join(" | "),
    )],
  };
}

// koord4-eintragen ---------------------------------------------------------------

const SHAPES: { name: string; pts: Pt[] }[] = [
  { name: "ein Haus", pts: [[-3, -3], [3, -3], [3, 1], [0, 4], [-3, 1]] },
  { name: "ein Sechseck", pts: [[-2, -3], [2, -3], [4, 0], [2, 3], [-2, 3], [-4, 0]] },
  { name: "eine Rakete", pts: [[-1, -4], [1, -4], [1, 2], [0, 4], [-1, 2]] },
  { name: "ein Pfeil", pts: [[-4, -1], [1, -1], [1, -3], [4, 1], [1, 4], [1, 2], [-4, 2]] },
  { name: "ein Pfeil", pts: [[-1, -4], [1, -4], [1, 1], [3, 1], [0, 4], [-3, 1], [-1, 1]] },
  { name: "ein Wappenschild", pts: [[-3, 3], [3, 3], [3, -1], [0, -4], [-3, -1]] },
  { name: "eine Krone", pts: [[-4, -2], [4, -2], [4, 3], [2, 1], [0, 3], [-2, 1], [-4, 3]] },
  { name: "ein Fisch", pts: [[-4, 0], [-1, 3], [2, 1], [4, 3], [4, -3], [2, -1], [-1, -3]] },
];

function koordEintragen(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const shape = pick(rng, SHAPES);
    const P = retry(() => {
      const fx = coin(rng) ? -1 : 1;
      const fy = coin(rng) ? -1 : 1;
      const dx = randInt(rng, -1, 1);
      const dy = randInt(rng, -1, 1);
      const pts = shape.pts.map(([x, y]): Pt => [fx * x + dx + 0, fy * y + dy + 0]);
      if (pts.some(([x, y]) => Math.abs(x) > 5 || Math.abs(y) > 5)) return null;
      return new Set(pts.map(quadOf).filter((q) => q > 0)).size === 4 ? pts : null;
    });
    const names = LETTERS.concat(["G"]).slice(0, P.length);
    return {
      steps: [step(
        `Trage die Punkte ${P.map((p, i) => ptS(names[i], p)).join(", ")} ein.`,
        [baseCoord({ place: P.map((p, i) => ({ gap: "gridpoint", label: names[i], answer: p })), connect: "closed" })],
        `Nimm ${ptS(names[0], P[0])}: Welche Zahl zählt waagerecht, welche senkrecht?`,
        `${P.map((p, i) => `${names[i]}: ${walk(p)}`).join(" | ")} – es entsteht ${shape.name}.`,
      )],
    };
  }
  if (level === 1) {
    const P = retry(() => {
      const pts = ptsDistinct(3, () => randPt(rng, 4, (p) => p[0] !== 0 && p[1] !== 0 && (p[0] < 0 || p[1] < 0)));
      return new Set(pts.map(quadOf)).size === 3 ? pts : null;
    });
    const names = LETTERS.slice(0, 3);
    return {
      steps: [step(
        `Trage die Punkte ${P.map((p, i) => ptS(names[i], p)).join(", ")} ein.`,
        [{ t: "coord", xMin: -5, xMax: 5, yMin: -5, yMax: 5, place: P.map((p, i) => ({ gap: "gridpoint", label: names[i], answer: p })) }],
        `Nimm ${ptS(names[0], P[0])}: Welche Zahl zählt waagerecht, welche senkrecht?`,
        P.map((p, i) => `${names[i]}: ${walk(p)}`).join(" | "),
      )],
    };
  }
  // Stufe 3: Punktpaare mit vertauschten Koordinaten, auch halbe Einheiten; Abstand so, dass Labels nicht kollidieren
  const P = retry(() => {
    const a = intNot(rng, -4, 4);
    const b = intNot(rng, -4, 4);
    if (Math.abs(a) === Math.abs(b) || Math.sign(a) === Math.sign(b) || Math.abs(a - b) < 2) return null;
    const c = r3(intNot(rng, -7, 7, [0, -1, 1]) / 2);
    const d = intNot(rng, -3, 3);
    if (Number.isInteger(c) || Math.abs(c) === Math.abs(d) || Math.abs(c - d) < 1.5) return null;
    const pts: Pt[] = [[a, b], [b, a], [c, d], [d, c]];
    const near = (p: Pt, q: Pt) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) < 1.5;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (near(pts[i], pts[j])) return null;
    return pts;
  });
  const names = ["P", "Q", "R", "S"];
  return {
    steps: [step(
      `Trage die Punkte ${P.map((p, i) => ptS(names[i], p)).join(", ")} ein.`,
      [{ t: "coord", xMin: -4, xMax: 4, yMin: -4, yMax: 4, xStep: 0.5, yStep: 0.5, xLabelEvery: 1, yLabelEvery: 1, place: P.map((p, i) => ({ gap: "gridpoint", label: names[i], answer: p })) }],
      `Bei ${ptS("Q", P[1])}: Welche Zahl zählst du zuerst nach ${P[1][0] < 0 ? "links" : "rechts"}, welche danach nach ${P[1][1] < 0 ? "unten" : "oben"}?`,
      P.map((p, i) => `${names[i]}: ${walk(p)}`).join(" | "),
    )],
  };
}

// koord4-quadrant ----------------------------------------------------------------

const QUAD_OPTS = ["I", "II", "III", "IV", "auf einer Achse"];
/** Vorzeichen (x, y) der Quadranten I–IV */
const QSIGN: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
/**
 * Meldungen zur Lagewahl: Optionen 0–3 = Quadranten I–IV, 4 = Achse (bzw. 4/5 = x-/y-Achse, wenn `axes`).
 * ans = richtige Option.
 */
function quadSel(ans: number, axes = false): { option: number; message: string }[] {
  const out: { option: number; message: string }[] = [];
  const nOpt = axes ? 6 : 5;
  for (let o = 0; o < nOpt; o++) {
    if (o === ans) continue;
    if (o < 4 && ans < 4) {
      const [ax, ay] = QSIGN[ans];
      const [ox, oy] = QSIGN[o];
      out.push({ option: o, message: ax !== ox && ay !== oy ? "Prüfe beide Vorzeichen: Die Zahlen haben andere Vorzeichen als in diesem Quadranten." : ax !== ox ? "Prüfe das Vorzeichen von x: Rechts von der y-Achse ist x positiv, links negativ." : "Prüfe das Vorzeichen von y: Oberhalb der x-Achse ist y positiv, darunter negativ." });
    } else if (o < 4) {
      out.push({ option: o, message: "Ist eine Koordinate 0, liegt der Punkt auf einer Achse – nicht in einem Quadranten." });
    } else if (ans < 4) {
      out.push({ option: o, message: "Keine Koordinate ist 0 – der Punkt liegt nicht auf einer Achse." });
    } else {
      out.push({ option: o, message: o === 4 ? "Auf der x-Achse ist y gleich 0, nicht x." : "Auf der y-Achse ist x gleich 0, nicht y." });
    }
  }
  return out;
}
/** Mehrfachauswahl der Quadranten: Meldung zu jedem zu Unrecht gewählten Quadranten */
function quadExtra(good: number[], cond?: string): { option: number; message: string }[] {
  return [1, 2, 3, 4].filter((q) => !good.includes(q)).map((q) => ({
    option: q - 1,
    message: `Im ${ROMAN[q]}. Quadranten ist x ${QSIGN[q - 1][0] > 0 ? "positiv" : "negativ"} und y ${QSIGN[q - 1][1] > 0 ? "positiv" : "negativ"}. Probiere dort einen Punkt aus${cond ? `: ${cond}` : ""}.`,
  }));
}

function koordQuadrant(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const withAxis = coin(rng, 0.5);
    const P = retry(() => {
      const pts = distinct(4, () => randPt(rng, 5, (p) => p[0] !== 0 || p[1] !== 0), (p) => p.join(","));
      const q = pts.map(quadOf);
      if (q.filter((x) => x === 0).length !== (withAxis ? 1 : 0)) return null;
      return new Set(q).size >= 3 ? pts : null;
    });
    const qq = randInt(rng, 1, 4);
    const [sx, sy] = QSIGN[qq - 1];
    const inQuad: Pt[] = [];
    for (let x = 1; x <= 5; x++) for (let y = 1; y <= 5; y++) inQuad.push([sx * x, sy * y]);
    return {
      steps: [
        { ...step(
          "In welchem Quadranten liegt der Punkt?",
          [table(["Punkt", "Quadrant"], P.map((p, i) => [ptS(LETTERS[i], p), { ...sel(QUAD_OPTS, quadOf(p) === 0 ? 4 : quadOf(p) - 1), mistakes: quadSel(quadOf(p) === 0 ? 4 : quadOf(p) - 1) }]))],
          `Nimm ${ptS(LETTERS[0], P[0])}: Ist x positiv oder negativ? Ist y positiv oder negativ?`,
          P.map((p, i) => `${ptS(LETTERS[i], p)}: ${quadOf(p) === 0 ? "auf einer Achse" : ROMAN[quadOf(p)] + ". Quadrant"}`).join(" | "),
        ), hintRetry: `Bei ${ptS(LETTERS[0], P[0])}: x ist ${P[0][0] > 0 ? "positiv" : P[0][0] < 0 ? "negativ" : "0"}, y ist ${P[0][1] > 0 ? "positiv" : P[0][1] < 0 ? "negativ" : "0"}. Prüfe dann Punkt ${LETTERS[1]}.` },
        step(
          `Setze einen Punkt P in den ${ROMAN[qq]}. Quadranten.`,
          [baseCoord({ place: [{ gap: "gridpoint", label: "P", answer: inQuad[0], accept: inQuad.slice(1) }] })],
          `Im ${["ersten", "zweiten", "dritten", "vierten"][qq - 1]} Quadranten: Ist x größer oder kleiner als 0? Und y?`,
          `Zum Beispiel ${ptS("P", inQuad[0])}: ${walk(inQuad[0])}. Auch jeder andere Punkt mit den passenden Vorzeichen ist richtig.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const OPTS = ["I", "II", "III", "IV", "auf der x-Achse", "auf der y-Achse"];
    const pool: [string, number][] = [
      ["x > 0 und y > 0", 0], ["x < 0 und y > 0", 1], ["x < 0 und y < 0", 2], ["x > 0 und y < 0", 3],
      ["x ist positiv, y ist positiv", 0], ["x ist negativ, y ist positiv", 1], ["x ist negativ, y ist negativ", 2], ["x ist positiv, y ist negativ", 3],
      ["y > 0 und x < 0", 1], ["y < 0 und x > 0", 3], ["y < 0 und x < 0", 2],
      ["x = 0 und y < 0", 5], ["x = 0 und y > 0", 5], ["y = 0 und x < 0", 4], ["y = 0 und x > 0", 4],
    ];
    const rows = retry(() => {
      const r = sample(rng, pool, 4);
      return new Set(r.map((x) => x[1])).size === 4 ? r : null;
    });
    const reverse = coin(rng, 0.35);
    if (reverse) {
      const qs = sample(rng, [1, 2, 3, 4], 2);
      const xMistake = (q: number) => (q === 1 || q === 4
        ? { option: 0, message: `Rechts von der y-Achse ist x positiv – im ${ROMAN[q]}. Quadranten gilt x > 0.` }
        : { option: 1, message: `Links von der y-Achse ist x negativ – im ${ROMAN[q]}. Quadranten gilt x < 0.` });
      const yMistake = (q: number) => (q <= 2
        ? { option: 0, message: `Oberhalb der x-Achse ist y positiv – im ${ROMAN[q]}. Quadranten gilt y > 0.` }
        : { option: 1, message: `Unterhalb der x-Achse ist y negativ – im ${ROMAN[q]}. Quadranten gilt y < 0.` });
      return {
        steps: [step(
          "Setze < oder > ein.",
          qs.map((q) => text(`Im ${ROMAN[q]}. Quadranten gilt: x `, { ...sel(["<", ">"], q === 1 || q === 4 ? 1 : 0), mistakes: [xMistake(q)] }, " 0 und y ", { ...sel(["<", ">"], q <= 2 ? 1 : 0), mistakes: [yMistake(q)] }, " 0")),
          `Im ${["ersten", "zweiten", "dritten", "vierten"][qs[0] - 1]} Quadranten: Liegt x rechts oder links von 0? Und y über oder unter 0?`,
          qs.map((q) => `${ROMAN[q]}. Quadrant: x ${q === 1 || q === 4 ? ">" : "<"} 0, y ${q <= 2 ? ">" : "<"} 0`).join(" | "),
        )],
      };
    }
    return {
      steps: [step(
        "Wo liegt ein Punkt P(x | y) mit dieser Eigenschaft?",
        [table(["Eigenschaft", "Lage"], rows.map(([s, a]) => [s, { ...sel(OPTS, a), mistakes: quadSel(a, true) }]))],
        `Nimm „${rows[0][0]}“: Welche Vorzeichen haben x und y dann?`,
        rows.map(([s, a]) => `${s}: ${a < 4 ? OPTS[a] + ". Quadrant" : OPTS[a]}`).join(" | "),
      )],
    };
  }
  // Stufe 3: Punktmengen
  const c = randInt(rng, 1, 9);
  const neg = coin(rng);
  const kind = pick(rng, ["sum", "sum", "sameX", "sameY", "less", "plusY", "minusY", "halb", "vz", "gleich", "gegen", "betrag"]);
  let say: string;
  let quads: number[];
  let why: string;
  if (kind === "sum") {
    const s = neg ? -c : c;
    return {
      steps: [step(
        `Betrachte alle Punkte, bei denen die Summe der beiden Koordinaten ${fmt(s)} ist. In welchem Quadranten liegt keiner dieser Punkte?`,
        [{ t: "choice", options: ["I", "II", "III", "IV"], answer: [neg ? 0 : 2], mistakes: [1, 2, 3, 4].filter((q) => q !== (neg ? 1 : 3)).map((q) => ({ option: q - 1, message: `Im ${ROMAN[q]}. Quadranten ist x ${QSIGN[q - 1][0] > 0 ? "positiv" : "negativ"} und y ${QSIGN[q - 1][1] > 0 ? "positiv" : "negativ"}. Suche dort einen Punkt mit der Summe ${fmt(s)}.` })) }],
        `Probiere Beispiele aus: Welche Vorzeichen können x und y haben, wenn ihre Summe ${fmt(s)} ist?`,
        neg
          ? `Im I. Quadranten sind x und y positiv, ihre Summe ist positiv – nie ${fmt(s)}. Beispiele: (1 | ${fmt(s - 1)}) liegt im IV., (${fmt(s - 1)} | 1) im II. Quadranten.`
          : `Im III. Quadranten sind x und y negativ, ihre Summe ist negativ – nie ${s}. Beispiele: (${s + 1} | −1) liegt im IV., (−1 | ${s + 1}) im II. Quadranten.`,
      )],
    };
  }
  const c2 = randInt(rng, 2, 9);
  if (kind === "sameX") { const v = neg ? -c : c; say = `alle Punkte mit der x-Koordinate ${fmt(v)}`; quads = neg ? [2, 3] : [1, 4]; why = `Alle Punkte liegen auf einer senkrechten Linie ${c} ${c === 1 ? "Einheit" : "Einheiten"} ${neg ? "links" : "rechts"} von der y-Achse.`; }
  else if (kind === "sameY") { const v = neg ? -c : c; say = `alle Punkte mit der y-Koordinate ${fmt(v)}`; quads = neg ? [3, 4] : [1, 2]; why = `Alle Punkte liegen auf einer waagerechten Linie ${c} ${c === 1 ? "Einheit" : "Einheiten"} ${neg ? "unter" : "über"} der x-Achse.`; }
  else if (kind === "gleich") { say = "alle Punkte, bei denen beide Koordinaten gleich sind"; quads = [1, 3]; why = "Beispiele: (2 | 2) im I., (−3 | −3) im III. Quadranten – gleiche Zahlen haben dasselbe Vorzeichen."; }
  else if (kind === "gegen") { say = "alle Punkte, bei denen die y-Koordinate die Gegenzahl der x-Koordinate ist"; quads = [2, 4]; why = "Beispiele: (2 | −2) im IV., (−3 | 3) im II. Quadranten – die Vorzeichen sind immer verschieden."; }
  else if (kind === "less") { say = `alle Punkte, deren x-Koordinate kleiner als ${fmt(-c)} ist`; quads = [2, 3]; why = `Alle Punkte liegen links von der senkrechten Linie bei x = ${fmt(-c)}, also links der y-Achse; y kann positiv oder negativ sein.`; }
  else if (kind === "plusY") { say = `alle Punkte, bei denen die y-Koordinate um ${c2} größer ist als die x-Koordinate`; quads = [1, 2, 3]; why = `Beispiele: (1 | ${1 + c2}) im I., (−1 | ${fmt(c2 - 1)}) im II., (${fmt(-c2 - 1)} | −1) im III. Quadranten. Im IV. Quadranten wäre y negativ und x positiv – dann ist y kleiner als x.`; }
  else if (kind === "minusY") { say = `alle Punkte, bei denen die y-Koordinate um ${c2} kleiner ist als die x-Koordinate`; quads = [1, 3, 4]; why = `Beispiele: (${c2 + 1} | 1) im I., (−1 | ${fmt(-1 - c2)}) im III., (1 | ${fmt(1 - c2)}) im IV. Quadranten. Im II. Quadranten wäre y positiv und x negativ – dann ist y größer als x.`; }
  else if (kind === "halb") {
    if (neg) { say = "alle Punkte mit negativer y-Koordinate (die x-Koordinate ist beliebig, aber nicht 0)"; quads = [3, 4]; why = "Negative y-Werte liegen unterhalb der x-Achse, x kann links oder rechts liegen."; }
    else { say = "alle Punkte mit positiver x-Koordinate (die y-Koordinate ist beliebig, aber nicht 0)"; quads = [1, 4]; why = "Positive x-Werte liegen rechts der y-Achse, y kann oben oder unten liegen."; }
  }
  else if (kind === "vz") {
    if (neg) { say = "alle Punkte, deren Koordinaten verschiedene Vorzeichen haben"; quads = [2, 4]; why = "(− | +) ist der II., (+ | −) der IV. Quadrant."; }
    else { say = "alle Punkte, deren Koordinaten dasselbe Vorzeichen haben"; quads = [1, 3]; why = "(+ | +) ist der I., (− | −) der III. Quadrant."; }
  }
  else { say = "alle Punkte, bei denen beide Koordinaten denselben Betrag haben"; quads = [1, 2, 3, 4]; why = "Beispiele: (2 | 2), (−2 | 2), (−2 | −2), (2 | −2) – in jedem Quadranten gibt es solche Punkte."; }
  return {
    steps: [step(
      `Betrachte ${say}. In welchen Quadranten liegen solche Punkte?`,
      [{ t: "choice", options: ["I", "II", "III", "IV"], answer: quads.map((q) => q - 1), multiple: true, mistakes: quadExtra(quads) }],
      kind === "betrag"
        ? `Probiere (2 | 2), (2 | −2), (−2 | 2) und (−2 | −2): Welche Vorzeichen haben sie?`
        : `Nimm zwei Punkte, die zu „${say}“ passen. Welche Vorzeichen haben sie?`,
      `${why} Also: ${quads.map((q) => ROMAN[q]).join(", ")}.`,
    )],
  };
}

// koord4-spiegeln ----------------------------------------------------------------

const AXIS_X = { points: [[-R, 0], [R, 0]] as Pt[], color: "coral" as const };
const AXIS_Y = { points: [[0, -R], [0, R]] as Pt[], color: "coral" as const };
const mirrorPt = (p: Pt, axis: "x" | "y"): Pt => (axis === "x" ? [p[0], -p[1] + 0] : [-p[0] + 0, p[1]]);

function mirrorGaps(label: string, p: Pt, q: Pt, axis: "x" | "y"): Content {
  const keep = axis === "x" ? "Bei der Spiegelung an der x-Achse bleibt die x-Koordinate gleich." : "Bei der Spiegelung an der y-Achse bleibt die y-Koordinate gleich.";
  const change = axis === "x" ? "Die y-Koordinate wird zur Gegenzahl." : "Die x-Koordinate wird zur Gegenzahl.";
  const xm = axis === "y" ? [mk(p[0], change)] : [mk(-p[0], keep)];
  const ym = axis === "x" ? [mk(p[1], change)] : [mk(-p[1], keep)];
  return text(`${label}(`, sgap(q[0], { width: 3, mistakes: xm }), " | ", sgap(q[1], { width: 3, mistakes: ym }), ")");
}

function koordSpiegeln(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const P = randPt(rng, 5, (p) => p[0] !== 0 && p[1] !== 0);
    const Q = mirrorPt(P, "y");
    return {
      steps: [
        step(
          "Spiegle den Punkt P an der y-Achse (rot). Setze den Bildpunkt P′.",
          [baseCoord({ lines: [AXIS_Y], points: [{ at: P, label: "P" }], place: [{ gap: "gridpoint", label: "P′", answer: Q }] })],
          `Von ${ptS("P", P)} bis zur y-Achse: Wie viele Kästchen sind es? Trage dieselbe Zahl auf der anderen Seite ab.`,
          `P ist ${Math.abs(P[0])} ${Math.abs(P[0]) === 1 ? "Einheit" : "Einheiten"} ${P[0] < 0 ? "links" : "rechts"} von der y-Achse, also liegt P′ ${Math.abs(P[0])} ${P[0] < 0 ? "rechts" : "links"} davon: ${ptS("P′", Q)}`,
        ),
        step(
          "Gib die Koordinaten von P und P′ an.",
          [baseCoord({ lines: [AXIS_Y], points: [{ at: P, label: "P" }, { at: Q, label: "P′" }] }), coordGaps("P", P), mirrorGaps("P′", P, Q, "y")],
          `P liegt ${P[0] < 0 ? "links" : "rechts"} der y-Achse und ${P[1] < 0 ? "unter" : "über"} der x-Achse; ein Kästchen ist 1 Einheit. Welche Koordinate bekommt beim Spiegeln ein Minus, welche bleibt?`,
          `${ptS("P", P)} → ${ptS("P′", Q)}: Die x-Koordinate wird zur Gegenzahl, y bleibt gleich.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const T = retry(() => {
      const pts = ptsDistinct(3, () => randPt(rng, 5, (p) => p[1] !== 0));
      const [a, b, c] = pts;
      const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
      if (area < 6) return null;
      return pts.filter((p) => p[1] > 0).length >= 2 || pts.filter((p) => p[1] < 0).length >= 2 ? pts : null;
    });
    const names = ["A", "B", "C"];
    const img = T.map((p) => mirrorPt(p, "x"));
    return {
      steps: [step(
        "Spiegle das Dreieck ABC an der x-Achse (rot). Setze die Bildpunkte A′, B′ und C′.",
        [baseCoord({ lines: [AXIS_X], polygons: [{ points: T }], points: T.map((p, i) => ({ at: p, label: names[i] })), place: img.map((p, i) => ({ gap: "gridpoint", label: names[i] + "′", answer: p })), connect: "closed" })],
        `Nimm ${ptS("A", T[0])}: Welche Koordinate bleibt beim Spiegeln an der x-Achse gleich?`,
        T.map((p, i) => `${ptS(names[i], p)} → ${ptS(names[i] + "′", img[i])}`).join(" | "),
      )],
    };
  }
  if (coin(rng)) {
    // Regel wählen + anwenden
    const axis = pick(rng, ["x", "y"] as const);
      const rules = ["Q′(x | −y)", "Q′(−x | y)", "Q′(−x | −y)", "Q′(y | x)"];
      const P = randPt(rng, 6, (p) => p[0] !== 0 && p[1] !== 0 && Math.abs(p[0]) !== Math.abs(p[1]));
      const Q = mirrorPt(P, axis);
      const ruleMistakes = [
        ...(axis === "y" ? [{ option: 0, message: "Das ist die Regel für die x-Achse: Dort wird y zur Gegenzahl." }] : []),
        ...(axis === "x" ? [{ option: 1, message: "Das ist die Regel für die y-Achse: Dort wird x zur Gegenzahl." }] : []),
        { option: 2, message: "Hier werden beide Koordinaten zur Gegenzahl – beim Spiegeln an einer Achse ändert sich nur eine." },
        { option: 3, message: "Hier sind die Koordinaten vertauscht – beim Spiegeln bleiben sie an ihrem Platz." },
      ];
      return {
        steps: [
          step(
            `Welche Regel gilt bei der Spiegelung an der ${axis}-Achse? Aus Q(x | y) wird …`,
            [{ t: "choice", options: rules, answer: [axis === "x" ? 0 : 1], mistakes: ruleMistakes }],
          axis === "x" ? `Nimm einen Punkt P ${P[1] > 0 ? "über" : "unter"} der x-Achse: Ein Kästchen ist 1 Einheit. Welche Koordinate bleibt beim Spiegeln an der x-Achse auf ihrem Wert?` : `Nimm einen Punkt P ${P[0] > 0 ? "rechts" : "links"} der y-Achse: Ein Kästchen ist 1 Einheit. Welche Koordinate bleibt beim Spiegeln an der y-Achse auf ihrem Wert?`,
          axis === "x" ? "An der x-Achse: x bleibt, y wird zur Gegenzahl → Q′(x | −y)." : "An der y-Achse: y bleibt, x wird zur Gegenzahl → Q′(−x | y).",
        ),
        step(
          `Spiegle ${ptS("P", P)} an der ${axis}-Achse.`,
          [mirrorGaps("P′", P, Q, axis)],
          `P liegt ${P[0] > 0 ? "rechts" : "links"} der y-Achse und ${P[1] > 0 ? "über" : "unter"} der x-Achse: Ein Kästchen ist 1 Einheit; welche der beiden Koordinaten bleibt, welche bekommt ein Minus?`,
          `${ptS("P", P)} → ${ptS("P′", Q)}`,
        ),
      ],
    };
  }
  // Stolperstelle: Fehler eines Kindes finden und korrigieren
  const name = pick(rng, NAMES7);
  const axis = pick(rng, ["x", "y"] as const);
  const P = randPt(rng, 6, (p) => p[0] !== 0 && p[1] !== 0 && Math.abs(p[0]) !== Math.abs(p[1]));
  const Q = mirrorPt(P, axis);
  const errs: { wrong: Pt; why: string }[] = [
    { wrong: mirrorPt(P, axis === "x" ? "y" : "x"), why: `${name} hat an der ${axis === "x" ? "y" : "x"}-Achse gespiegelt statt an der ${axis}-Achse.` },
    { wrong: [P[1], P[0]], why: `${name} hat nur die Koordinaten vertauscht.` },
    { wrong: [-P[0] + 0, -P[1] + 0], why: `${name} hat bei beiden Koordinaten das Vorzeichen geändert.` },
  ];
  const err = pick(rng, errs);
  const options = [...errs.map((e) => e.why), `Nichts – ${name} hat richtig gespiegelt.`];
  const errMistakes = options.flatMap((_, j) => j === options.indexOf(err.why) ? [] : [{
    option: j,
    message: j < errs.length
      ? `Dann läge A′ bei ${ptS("A′", errs[j].wrong)}, dort steht aber ${ptS("A′", err.wrong)}. Prüfe, welche Koordinate sich geändert hat.`
      : `Vergleiche ${ptS("A", P)} und ${ptS("A′", err.wrong)}: Die Koordinaten unterscheiden sich, ${name} hat sich also vertan.`,
  }]);
  return {
    intro: [text(`${name} soll ${ptS("A", P)} an der ${axis}-Achse spiegeln und schreibt: ${ptS("A′", err.wrong)}.`)],
    steps: [
      step(
        `Was hat ${name} falsch gemacht?`,
        [{ t: "choice", options, answer: [options.indexOf(err.why)], mistakes: errMistakes }],
        `Skizziere ${ptS("A", P)} und die ${axis}-Achse. Wo müsste A′ dann liegen?`,
        err.why + (err.wrong[0] === P[1] && err.wrong[1] === P[0] ? " Beim Spiegeln an einer Achse wird nur eine Koordinate zur Gegenzahl." : ""),
      ),
      step(
        "Gib den richtigen Bildpunkt an.",
        [mirrorGaps("A′", P, Q, axis)],
        `Vergleiche A und das geschriebene A′ an der ${axis}-Achse: Ein Kästchen ist 1 Einheit; welche Koordinate muss ihr Vorzeichen ändern?`,
        `${ptS("A", P)} → ${ptS("A′", Q)}`,
      ),
    ],
  };
}

// koord4-figur-ergaenzen -----------------------------------------------------------

function koordFigur(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [x1, x2, y1, y2] = retry(() => {
      const x1 = randInt(rng, -5, -1);
      const x2 = randInt(rng, 1, 5);
      const y1 = randInt(rng, -5, -1);
      const y2 = randInt(rng, 1, 5);
      const square = coin(rng, 0.35);
      if (square && x2 - x1 !== y2 - y1) return null;
      if (!square && x2 - x1 === y2 - y1) return null;
      return [x1, x2, y1, y2];
    });
    const corners: Pt[] = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
    const rot = randInt(rng, 0, 3);
    const P = corners.map((_, i) => corners[(i + rot) % 4]);
    const kind = x2 - x1 === y2 - y1 ? "Quadrat" : "Rechteck";
    const names = ["A", "B", "C", "D"];
    const D = P[3];
    return {
      steps: [
        step(
          `A, B und C sind Eckpunkte eines ${kind}s ABCD. Setze den fehlenden Eckpunkt D.`,
          [baseCoord({ lines: [{ points: P.slice(0, 3) }], points: P.slice(0, 3).map((p, i) => ({ at: p, label: names[i] })), place: [{ gap: "gridpoint", label: "D", answer: D }], connect: "open" })],
          `B und C liegen ${P[1][0] === P[2][0] ? "senkrecht übereinander" : "nebeneinander"}; BC ist ${Math.abs(P[2][0] - P[1][0]) + Math.abs(P[2][1] - P[1][1])} Kästchen lang. Welche Strecke von A aus ist genauso lang und parallel?`,
          `D hat die x-Koordinate von ${D[0] === P[0][0] ? "A" : "C"} und die y-Koordinate von ${D[1] === P[0][1] ? "A" : "C"}: ${ptS("D", D)}`,
        ),
        step(
          "Gib die Koordinaten von D an.",
          [baseCoord({ polygons: [{ points: P }], points: P.map((p, i) => ({ at: p, label: names[i] })) }), coordGaps("D", D)],
          `D liegt im ${["ersten", "zweiten", "dritten", "vierten"][quadOf(D) - 1]} Quadranten, ein Kästchen ist 1 Einheit. Zähle vom Ursprung nach ${D[0] < 0 ? "links" : "rechts"} und ${D[1] < 0 ? "unten" : "oben"}.`,
          `${ptS("D", D)}: ${walk(D)}`,
        ),
      ],
    };
  }
  if (level === 2) {
    // Dreieck ABC; alle Ecken mit gleicher Parität je Koordinate → ganzzahlige Seitenmitten
    const T = retry(() => {
      const px = randInt(rng, 0, 1);
      const py = randInt(rng, 0, 1);
      const pt = (): Pt => [2 * randInt(rng, -3, 3) + px - (px && coin(rng) ? 2 : 0), 2 * randInt(rng, -3, 3) + py - (py && coin(rng) ? 2 : 0)];
      const pts = [pt(), pt(), pt()];
      if (pts.some(([x, y]) => Math.abs(x) > R || Math.abs(y) > R)) return null;
      const [A, B, C] = pts;
      const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]));
      if (area < 24) return null;
      if (new Set(pts.map(quadOf).filter((q) => q > 0)).size < 3) return null;
      const mids = [[A, B], [B, C]].map(([P, Q]): Pt => [(P[0] + Q[0]) / 2 + 0, (P[1] + Q[1]) / 2 + 0]);
      if (mids.some((m) => pts.some((q) => eqPt(q, m)))) return null;
      return pts;
    });
    const [A, B, C] = T;
    const sides: [Pt, Pt, string, string][] = [[A, B, "AB", "M"], [B, C, "BC", "N"]];
    const mid = (P: Pt, Q: Pt): Pt => [(P[0] + Q[0]) / 2 + 0, (P[1] + Q[1]) / 2 + 0];
    return {
      steps: [step(
        "Bestimme die Mittelpunkte M der Seite AB und N der Seite BC.",
        [
          baseCoord({ polygons: [{ points: T }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }] }),
          ...sides.map(([P, Q, sd, name]) => {
            const Mp = mid(P, Q);
            const startName = sd[0];
            const g = (v: number, half: number, axis: "x" | "y") => sgap(v, { width: 3, mistakes: [
              mk(half, `Das ist die halbe Länge in ${axis}-Richtung. Gesucht ist der Punkt in der Mitte.`),
              mk(axis === "x" ? P[0] : P[1], `Das ist noch die ${axis}-Koordinate von ${startName}.`),
              mk(axis === "x" ? Q[0] : Q[1], `Das ist die ${axis}-Koordinate der anderen Ecke ${sd[1]}.`),
            ] });
            return text(`${name}(`, g(Mp[0], Math.abs(Q[0] - P[0]) / 2, "x"), " | ", g(Mp[1], Math.abs(Q[1] - P[1]) / 2, "y"), ")");
          }),
        ],
        `Von A nach B: ${Math.abs(B[0] - A[0])} Kästchen waagerecht und ${Math.abs(B[1] - A[1])} senkrecht. Gehe jeweils die Hälfte.`,
        sides.map(([P, Q, sd, name]) => `${name} liegt in der Mitte von ${sd}: zwischen x = ${fmt(P[0])} und ${fmt(Q[0])} liegt ${fmt(mid(P, Q)[0])}, zwischen y = ${fmt(P[1])} und ${fmt(Q[1])} liegt ${fmt(mid(P, Q)[1])} → ${ptS(name, mid(P, Q))}`).join(" | "),
      )],
    };
  }
  if (coin(rng)) {
    // gedrehtes Quadrat mit Mittelpunkt M
    const { M, v } = retry(() => {
      const M: Pt = coin(rng, 0.4) ? [0, 0] : [randInt(rng, -2, 2), randInt(rng, -2, 2)];
      const v: Pt = [intNot(rng, -4, 4), intNot(rng, -4, 4)];
      const pts: Pt[] = [[M[0] + v[0], M[1] + v[1]], [M[0] - v[1], M[1] + v[0]], [M[0] - v[0], M[1] - v[1]], [M[0] + v[1], M[1] - v[0]]];
      return pts.every(([x, y]) => Math.abs(x) <= R && Math.abs(y) <= R) ? { M, v } : null;
    });
    const A: Pt = [M[0] + v[0], M[1] + v[1]];
    const B: Pt = [M[0] - v[1], M[1] + v[0]];
    const C: Pt = [M[0] - v[0] + 0, M[1] - v[1] + 0];
    const D: Pt = [M[0] + v[1] + 0, M[1] - v[0] + 0];
    return {
      steps: [step(
        `ABCD ist ein Quadrat mit dem Mittelpunkt ${ptS("M", M)}. Setze die Eckpunkte C und D.`,
        [baseCoord({ lines: [{ points: [A, B] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: M, label: "M" }], place: [{ gap: "gridpoint", label: "C", answer: C }, { gap: "gridpoint", label: "D", answer: D }] })],
        `M liegt ${M[0] === 0 ? "auf der y-Achse" : M[0] < 0 ? "links der y-Achse" : "rechts der y-Achse"}, ein Kästchen ist 1 Einheit. Von A über M nach C: Wie viele Kästchen sind es von A bis M?`,
        `Von A nach M: ${walk([M[0] - A[0], M[1] - A[1]])}, dasselbe noch einmal → ${ptS("C", C)}; Von B nach M: ${walk([M[0] - B[0], M[1] - B[1]])}, dasselbe noch einmal → ${ptS("D", D)}`,
      )],
    };
  }
  // Drachenviereck mit einer Koordinatenachse als Symmetrieachse
  const axis = pick(rng, ["x", "y"] as const);
  const { a, c, b, h } = retry(() => {
    const a = randInt(rng, 2, 6);
    const c = -randInt(rng, 2, 6);
    const b = randInt(rng, c + 1, a - 1);
    const h = randInt(rng, 1, 5) * (coin(rng) ? -1 : 1);
    return a - b !== b - c ? { a, c, b, h } : null;
  });
  const flipIf = (p: Pt): Pt => (axis === "y" ? p : [p[1], p[0]]);
  const A = flipIf([0, a]);
  const B = flipIf([h, b]);
  const C = flipIf([0, c]);
  const D = flipIf([-h, b]);
  return {
    steps: [step(
      `ABCD ist ein Drachenviereck mit der ${axis}-Achse als Symmetrieachse. Setze den Eckpunkt D.`,
      [baseCoord({ lines: [{ points: [A, B, C] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }], place: [{ gap: "gridpoint", label: "D", answer: D }] })],
      `Ein Drachenviereck ist achsensymmetrisch, ein Kästchen ist 1 Einheit. Welcher Eckpunkt ist das Spiegelbild von B an der ${axis}-Achse?`,
      `${ptS("B", B)} gespiegelt an der ${axis}-Achse ergibt ${ptS("D", D)}.`,
    )],
  };
}

// koord4-verschieben -------------------------------------------------------------

const MOVE_CTX: { ctx: string; intro: (n: string) => string }[] = [
  { ctx: "schatz", intro: (n) => `${n} sucht auf einer Schatzkarte den Schatz. Start ist der alte Baum S.` },
  { ctx: "roboter", intro: () => "Ein Mähroboter steht an seiner Ladestation S." },
  { ctx: "drohne", intro: () => "Eine Drohne schwebt über dem Punkt S (Blick von oben)." },
  { ctx: "spiel", intro: (n) => `${n} spielt ein Brettspiel. Die Spielfigur steht auf dem Feld S.` },
  { ctx: "geocaching", intro: (n) => `${n} ist beim Geocaching. Der Hinweis beginnt an der Parkbank S.` },
  { ctx: "boot", intro: () => "Ein Segelboot liegt auf der Seekarte beim Punkt S." },
  { ctx: "hund", intro: (n) => `${n} übt mit einem Suchhund. Der Hund startet bei S.` },
];

/** Startwert übernommen (Koordinate nicht verändert) */
function startMistakes(S: Pt, Z: Pt): { xm: Mistake[]; ym: Mistake[] } {
  return {
    xm: S[0] !== Z[0] ? [mk(S[0], "Das ist noch die x-Koordinate von S. Wo endet der Weg?")] : [],
    ym: S[1] !== Z[1] ? [mk(S[1], "Das ist noch die y-Koordinate von S. Wo endet der Weg?")] : [],
  };
}

/** typische Verschiebe-Fehler: Startwert übernommen, falsche Richtung */
function moveMistakes(S: Pt, Z: Pt): { xm: Mistake[]; ym: Mistake[] } {
  const one = (axis: 0 | 1): Mistake[] => {
    const d = Z[axis] - S[axis];
    if (d === 0) return [];
    const [pos, neg] = axis === 0 ? ["rechts", "links"] : ["oben", "unten"];
    const xy = axis === 0 ? "x" : "y";
    return [
      mk(S[axis], `Du musst noch ${Math.abs(d)} nach ${d > 0 ? pos : neg} gehen.`),
      mk(S[axis] - d, `Nach ${d > 0 ? pos : neg} wird ${xy} ${d > 0 ? "größer" : "kleiner"}.`),
    ];
  };
  return { xm: one(0), ym: one(1) };
}

const DIRS: Record<string, Pt> = { rechts: [1, 0], links: [-1, 0], oben: [0, 1], unten: [0, -1] };
const moveSay = (n: number, dir: string) => `${n} ${n === 1 ? "Einheit" : "Einheiten"} nach ${dir}`;

/** Drehfehler: der ganze Weg wurde in der Startrichtung weitergegangen */
function straightMistakes(S: Pt, h0: Pt, ns: number[], Z: Pt): { xm: Mistake[]; ym: Mistake[] } {
  let p: Pt = S;
  for (const n of ns) {
    p = [p[0] + n * h0[0], p[1] + n * h0[1]];
    if (Math.abs(p[0]) > R || Math.abs(p[1]) > R) return { xm: [], ym: [] };
  }
  if (eqPt(p, Z)) return { xm: [], ym: [] };
  const msg = "Nach einer Drehung zeigt „vorwärts“ in eine neue Richtung – hier wurde noch die alte Richtung weitergegangen.";
  return { xm: p[0] !== Z[0] ? [mk(p[0], msg)] : [], ym: p[1] !== Z[1] ? [mk(p[1], msg)] : [] };
}

function koordVerschieben(level: Level, rng: Rng): Draft {
  const c = pick(rng, MOVE_CTX);
  const name = pick(rng, NAMES7);
  if (level === 3) {
    const HEAD: [string, Pt][] = [["nach oben (in Richtung der positiven y-Achse)", [0, 1]], ["nach rechts (in Richtung der positiven x-Achse)", [1, 0]], ["nach unten", [0, -1]], ["nach links", [-1, 0]]];
    const plan = retry(() => {
      const S: Pt = [randInt(rng, -3, 3), randInt(rng, -3, 3)];
      const [hs, h0] = pick(rng, HEAD);
      let d: Pt = h0;
      let p: Pt = S;
      const path: Pt[] = [S];
      const cmds: string[] = [];
      const ns: number[] = [];
      const moves = randInt(rng, 3, 4);
      for (let i = 0; i < moves; i++) {
        if (i > 0) {
          const right = coin(rng);
          d = right ? [d[1], -d[0] + 0] : [-d[1] + 0, d[0]];
          cmds.push(`90° nach ${right ? "rechts" : "links"} drehen`);
        }
        const n = randInt(rng, 1, 5);
        ns.push(n);
        p = [p[0] + n * d[0] + 0, p[1] + n * d[1] + 0];
        path.push(p);
        cmds.push(`${n} ${n === 1 ? "Einheit" : "Einheiten"} vorwärts`);
        if (Math.abs(p[0]) > R || Math.abs(p[1]) > R) return null;
      }
      if (eqPt(p, S)) return null;
      return { S, hs, h0, ns, cmds, Z: p, path };
    });
    const asGaps = coin(rng);
    const plain = baseCoord({ points: [{ at: plan.S, label: "S" }], ...(asGaps ? {} : { place: [{ gap: "gridpoint" as const, label: "Z", answer: plan.Z }] }) });
    // Blickrichtung an S als kurzer Pfeil (F058) – nur die Startrichtung, nicht der Weg; zählt wie das Gitter ohne Pfeil
    // liegt der Pfeil in der Zahlenreihe einer Achse (S auf der y-Achse mit Blick nach links, S auf der x-Achse mit Blick nach
    // unten) oder auf einer Achse, rückt er ein Stück zur Seite, damit er keine Achsenzahl verdeckt
    const [hx, hy] = plan.h0, [sx, sy] = plan.S;
    const shift: Pt = (sx === 0 && hx === -1) || (sy === 0 && hy !== 0) ? [0.5 * Math.abs(hy), 0.5 * Math.abs(hx)] : (sx === 0 && hx === 0) || (sy === 0 && hy === 0) ? [0.3 * Math.abs(hy), 0.3 * Math.abs(hx)] : [0, 0];
    const from: Pt = [sx + shift[0], sy + shift[1]];
    const coord = keyLike({ ...plain, lines: [{ points: [from, [from[0] + 1.5 * hx, from[1] + 1.5 * hy]], arrow: true, color: "g2" }] }, plain);
    const sm = startMistakes(plan.S, plan.Z);
    const rm = asGaps ? straightMistakes(plan.S, plan.h0, plan.ns, plan.Z) : { xm: [], ym: [] };
    return {
      context: "verschieben: " + c.ctx,
      intro: [text(c.intro(name))],
      steps: [step(
        `Der Weg beginnt bei S mit Blick ${plan.hs}. Dann: ${plan.cmds.join(", ")}. ${asGaps ? "Gib den Zielpunkt Z an." : "Setze den Zielpunkt Z."}`,
        asGaps ? [coord, coordGaps("Z", plan.Z, { xm: [...sm.xm, ...rm.xm], ym: [...sm.ym, ...rm.ym] })] : [coord],
        `Starte bei ${ptS("S", plan.S)} und gehe ${plan.ns[0]} ${plan.ns[0] === 1 ? "Einheit" : "Einheiten"} ${plan.h0[1] > 0 ? "nach oben" : plan.h0[1] < 0 ? "nach unten" : plan.h0[0] > 0 ? "nach rechts" : "nach links"}: Zähle die Kästchen auf dem Gitter ab.`,
        plan.path.map((q, i) => (i === 0 ? ptS("S", q) : i === plan.path.length - 1 ? ptS("Z", q) : `(${fmt(q[0])} | ${fmt(q[1])})`)).join(" → "),
      )],
    };
  }
  const plan = retry(() => {
    const S: Pt = [randInt(rng, -5, 5), randInt(rng, -5, 5)];
    const dirs = level === 1 ? [pick(rng, Object.keys(DIRS))] : sample(rng, Object.keys(DIRS), 4).slice(0, 2);
    if (level === 2 && DIRS[dirs[0]][0] * DIRS[dirs[1]][0] + DIRS[dirs[0]][1] * DIRS[dirs[1]][1] !== 0) return null; // eine waagerecht, eine senkrecht
    const ns = dirs.map(() => randInt(rng, 2, 7));
    let p: Pt = S;
    dirs.forEach((d, i) => { p = [p[0] + ns[i] * DIRS[d][0], p[1] + ns[i] * DIRS[d][1]]; });
    if (Math.abs(p[0]) > R || Math.abs(p[1]) > R) return null;
    if (Math.sign(p[0]) === Math.sign(S[0]) && Math.sign(p[1]) === Math.sign(S[1])) return null; // über eine Achse hinweg
    return { S, dirs, ns, Z: p };
  });
  const moves = plan.dirs.map((d, i) => moveSay(plan.ns[i], d)).join(level === 1 ? "" : " und dann ");
  const asGaps = coin(rng, 0.4);
  const coord = baseCoord({ points: [{ at: plan.S, label: "S" }], ...(asGaps ? {} : { place: [{ gap: "gridpoint" as const, label: "Z", answer: plan.Z }] }) });
  return {
    context: "verschieben: " + c.ctx,
    intro: [text(c.intro(name))],
    steps: [step(
      `Von S aus geht es ${moves}. ${asGaps ? "Gib den Zielpunkt Z an." : "Setze den Zielpunkt Z."}`,
      asGaps ? [coord, coordGaps("Z", plan.Z, moveMistakes(plan.S, plan.Z))] : [coord],
      `Beim ersten Schritt ${moveSay(plan.ns[0], plan.dirs[0])}: Welche Koordinate bleibt gleich, welche ändert sich?`,
      (() => {
        let q: Pt = plan.S;
        const parts = plan.dirs.map((d, i) => {
          const axis = DIRS[d][0] ? 0 : 1;
          const next: Pt = [q[0] + plan.ns[i] * DIRS[d][0], q[1] + plan.ns[i] * DIRS[d][1]];
          const t = `${plan.ns[i]} nach ${d}: ${axis ? "y" : "x"} von ${fmt(q[axis])} zu ${fmt(next[axis])}`;
          q = next;
          return t;
        });
        return `${ptS("S", plan.S)}; ${parts.join("; ")} → ${ptS("Z", plan.Z)}`;
      })(),
    )],
  };
}

// ===========================================================================
// 3.3 Rationale Zahlen ordnen

/** Dezimalzahl m · 10^−k als Text mit genau k Nachkommastellen: decS(-350, 2) = „−3,50“ */
function decS(m: number, k: number): string {
  if (k === 0) return fmt(m);
  const a = Math.abs(m);
  const s = `${fmt(Math.floor(a / 10 ** k))},${String(a % 10 ** k).padStart(k, "0")}`;
  return m < 0 ? "−" + s : s;
}

interface Num { show: Inline[]; txt: string; v: Fr }
const nInt = (v: number): Num => ({ show: [fmt(v)], txt: fmt(v), v: fr(v) });
const nDec = (m: number, k: number): Num => ({ show: [decS(m, k)], txt: decS(m, k), v: fr(m, 10 ** k) });
const nFrac = (f: Fr): Num => ({ show: frInline(f), txt: frText(f), v: f });

function cmpExplain(a: Num, b: Num): string {
  const c = frCmp(a.v, b.v);
  if (c === 0) return `${a.txt} = ${b.txt}`;
  const lo = c < 0 ? a : b;
  const hi = c < 0 ? b : a;
  const why = lo.v.n < 0 && hi.v.n < 0 ? ` (${lo.txt} hat den größeren Betrag)` : lo.v.n < 0 ? ` (${lo.txt} ist negativ)` : "";
  return `${a.txt} ${relOf(c)} ${b.txt}${why}`;
}

/** Meldungen zu den falschen Zeichen (Optionen < > =) beim Vergleich zweier Zahlen */
function cmpMistakes(a: Num, b: Num): { option: number; message: string }[] {
  const c = frCmp(a.v, b.v);
  const truth = relIdx(c);
  const bothNeg = a.v.n < 0 && b.v.n < 0;
  const mixedForm = (a.show.some((x) => typeof x !== "string") ? 1 : 0) + (b.show.some((x) => typeof x !== "string") ? 1 : 0) === 1;
  const out: { option: number; message: string }[] = [];
  for (let o = 0; o < 3; o++) {
    if (o === truth) continue;
    let message: string;
    if (c === 0) message = mixedForm ? "Schreibe den Bruch als Dezimalzahl und vergleiche noch einmal genau." : "Bringe beide Zahlen in dieselbe Form und vergleiche noch einmal genau.";
    else if (o === 2) message = "Die Zahlen sind verschieden – vergleiche die Stellen.";
    else if (bothNeg) message = mixedForm ? "Schreibe den Bruch als Dezimalzahl. Von zwei negativen Zahlen ist die mit dem größeren Betrag die kleinere." : "Von zwei negativen Zahlen ist die mit dem größeren Betrag die kleinere.";
    else if (a.v.n === 0 || b.v.n === 0) message = "Negative Zahlen sind kleiner als 0, positive Zahlen sind größer als 0.";
    else message = "Jede negative Zahl ist kleiner als jede positive Zahl. Achte auf die Vorzeichen.";
    out.push({ option: o, message });
  }
  return out;
}

function vergleichen(level: Level, rng: Rng): Draft {
  let pairs: [Num, Num][];
  if (level === 1) {
    const kinds = shuffle(rng, ["negpos", "negpos", "zero", "bigneg"]);
    pairs = distinct(4, (() => {
      let i = 0;
      return (): [Num, Num] => {
        const k = kinds[i++ % 4];
        let a: number;
        let b: number;
        if (k === "negpos") { a = -randInt(rng, 1, 20); b = randInt(rng, 1, 20); }
        else if (k === "zero") { a = 0; b = intNot(rng, -15, 15); }
        else { b = randInt(rng, 1, 9); a = -randInt(rng, b + 1, 30); }
        return (coin(rng) ? [nInt(a), nInt(b)] : [nInt(b), nInt(a)]);
      };
    })(), (p) => p[0].txt + p[1].txt);
  } else if (level === 2) {
    const kinds = shuffle(rng, ["int", "dec1", "declen", pick(rng, ["eq", "int", "dec1"])]);
    pairs = distinct(4, (() => {
      let i = 0;
      return (): [Num, Num] | null => {
        const k = kinds[i++ % 4];
        let p: [Num, Num];
        if (k === "int") {
          const a = randInt(rng, 2, 60);
          const b = intNot(rng, 1, 60, [a]);
          p = [nInt(-a), nInt(-b)];
        } else if (k === "dec1") {
          const w = randInt(rng, 0, 9);
          const a = w * 10 + randInt(rng, 1, 9);
          const b = w * 10 + intNot(rng, 1, 9, [a % 10]);
          p = [nDec(-a, 1), nDec(-b, 1)];
        } else if (k === "declen") {
          // −0,5 und −0,45: mehr Ziffern heißt nicht kleiner
          const w = randInt(rng, 0, 5);
          const t = randInt(rng, 2, 9);
          const h = randInt(rng, 1, 9);
          p = [nDec(-(w * 10 + t), 1), nDec(-(w * 100 + (t - 1) * 10 + h), 2)];
        } else {
          const w = randInt(rng, 0, 9) * 10 + randInt(rng, 1, 9);
          p = [nDec(-w, 1), nDec(-w * 10, 2)];
        }
        return coin(rng) ? p : [p[1], p[0]];
      };
    })(), (p) => p[0].txt + p[1].txt);
  } else {
    pairs = distinct(3, () => {
      const d = pick(rng, [2, 4, 5, 8, 3, 20, 25]);
      const f = retry(() => { const g = fr(-randInt(rng, 1, 2 * d - 1), d); return g.d === d ? g : null; });
      const exact = Math.round(frVal(f) * 1000);
      let m: number;
      let k: number;
      const kind = pick(rng, ["near", "near", "eq"]);
      if (kind === "eq" && Number.isInteger(frVal(f) * 100)) { m = Math.round(frVal(f) * 100); k = 2; if (m % 10 === 0) { m /= 10; k = 1; } }
      else {
        k = pick(rng, [1, 2]);
        const base = Math.round(exact / 10 ** (3 - k));
        m = base + pick(rng, [-1, 1]);
        if (m >= 0 || m % 10 === 0) return null;
      }
      const dn = nDec(m, k);
      if (frCmp(dn.v, f) === 0 && kind !== "eq") return null;
      return (coin(rng) ? [nFrac(f), dn] : [dn, nFrac(f)]) as [Num, Num];
    }, (p) => p[0].txt + p[1].txt);
  }
  const hintPair: [Num, Num] = level === 3 && pairs[0][1].txt.includes("/") ? [pairs[0][1], pairs[0][0]] : pairs[0];
  const [va, vb] = hintPair;
  const fa = frVal(va.v);
  const fb = frVal(vb.v);
  const negA = va.v.n < 0;
  const negB = vb.v.n < 0;
  const zeroA = va.v.n === 0;
  const zeroB = vb.v.n === 0;
  const retryPair = level === 3 ? pairs.find(([a, b]) => frCmp(a.v, b.v) !== 0) : undefined;
  const retryFrac = retryPair && (retryPair[0].txt.includes("/") ? retryPair[0] : retryPair[1]);
  const retryDec = retryPair && (retryPair[0].txt.includes("/") ? retryPair[1] : retryPair[0]);
  const retryCmp = level === 3 && retryFrac && retryDec
    ? `${retryFrac.txt} = ${decTxt(retryFrac.v)}. Liegt ${decTxt(retryFrac.v)} links oder rechts von ${retryDec.txt}?`
    : zeroA || zeroB
      ? `0 liegt genau auf der Null. ${(zeroA ? vb : va).txt} liegt ${(zeroA ? fb : fa) < 0 ? "links" : "rechts"} davon.`
      : negA && negB
        ? frCmp(va.v, vb.v) === 0
          ? `${va.txt} und ${vb.txt} haben denselben Betrag ${fmt(Math.abs(fa))}. Prüfe, ob die beiden Zahlen gleich groß sind.`
          : `${va.txt} hat den Betrag ${fmt(Math.abs(fa))}, ${vb.txt} den Betrag ${fmt(Math.abs(fb))}. Die Zahl mit dem größeren Betrag ist die kleinere.`
        : `${(negA ? va : vb).txt} ist negativ und liegt links von der Null. ${(negA ? vb : va).txt} liegt rechts davon.`;
  return {
    steps: [{ ...step(
      "Setze <, > oder = ein.",
      pairs.map(([a, b]) => text(a.show, " ", { ...sel(REL, relIdx(frCmp(a.v, b.v))), mistakes: cmpMistakes(a, b) }, " ", b.show)),
      level === 3
        ? `Schreibe ${hintPair[0].txt} als Dezimalzahl und vergleiche mit ${hintPair[1].txt}.`
        : (() => {
            const [ha, hb] = hintPair;
            const negs = [ha, hb].filter((x) => x.v.n < 0).length;
            if (negs === 2) return `Nimm ${ha.txt} und ${hb.txt}: Welche hat den größeren Betrag? Was heißt das für das Zeichen?`;
            if (negs === 1) return `Nimm ${ha.txt} und ${hb.txt}: Welche Zahl ist negativ? Was heißt das für das Zeichen?`;
            return `Nimm ${ha.txt} und ${hb.txt}: Welche liegt weiter rechts auf der Zahlengeraden?`;
          })(),
      pairs.map(([a, b]) => cmpExplain(a, b)).join(" | "),
    ), hintRetry: retryCmp }],
  };
}

// rat-ordnen -----------------------------------------------------------------------

const CITIES = ["Hannover", "Braunschweig", "Oldenburg", "Göttingen", "Bremen", "Lüneburg", "Goslar", "Cuxhaven", "Wolfsburg", "Celle", "Emden", "Hildesheim"];

/** typische Fehlordnung: nach dem Betrag statt nach dem Wert sortiert */
function magSortMistake(gap: Content, valueByText: Map<string, number>, asc: boolean): Content {
  const sort = gap as Extract<Content, { t: "sort" }>;
  const order = sort.items
    .map((text, index) => ({ index, key: valueByText.get(text) ?? 0 }))
    .sort((x, y) => {
      const after = Math.abs(x.key) - Math.abs(y.key) || x.key - y.key;
      return asc ? after : -after;
    })
    .map((item) => item.index);
  if (order.every((value, index) => value === sort.answer[index])) return gap;
  return { ...sort, mistakes: [{ order, message: "Nach dem Betrag sortiert: Bei negativen Zahlen ist der größere Betrag die kleinere Zahl." }] };
}

function ordnen(level: Level, rng: Rng): Draft {
  const asc = coin(rng, 0.6);
  let items: Num[];
  if (level === 1) {
    items = retry(() => {
      const vs = distinct(5, () => randInt(rng, -25, 25), (v) => v);
      return vs.filter((v) => v < 0).length >= 2 && vs.filter((v) => v > 0).length >= 1 ? vs.map(nInt) : null;
    });
  } else if (level === 2) {
    items = retry(() => {
      const w = randInt(rng, 0, 4);
      const t = randInt(rng, 1, 9);
      const trap = [nDec(-(w * 10 + t), 1), nDec(-(w * 100 + randInt(rng, 0, t - 1) * 10 + randInt(rng, 1, 9)), 2)];
      const rest = distinct(3, () => {
        const k = pick(rng, [1, 2]);
        const m = randInt(rng, -60 * 10 ** (k - 1), 40 * 10 ** (k - 1));
        return m === 0 || (k === 2 && m % 10 === 0) ? null : nDec(m, k);
      }, (n) => n.txt);
      const all = [...trap, ...rest];
      if (new Set(all.map((n) => frVal(n.v))).size !== 5) return null;
      return all.filter((n) => n.v.n < 0).length >= 3 ? all : null;
    });
  } else if (coin(rng)) {
    // Temperaturen
    const cities = sample(rng, CITIES, 5);
    const temps = retry(() => {
      const ts = distinct(5, () => randInt(rng, -95, 60), (v) => v);
      return ts.filter((v) => v < 0).length >= 3 && ts.every((v) => v !== 0) ? ts : null;
    });
    const sorter = magSortMistake(sortContent(rng, cities.map((c, i) => ({ text: `${c}: ${decS(temps[i], 1)} °C`, key: temps[i] })), asc), new Map(cities.map((c, i) => [`${c}: ${decS(temps[i], 1)} °C`, temps[i]])), asc);
    const byTemp = cities.map((c, i) => ({ c, t: temps[i] })).sort((a, b) => (asc ? a.t - b.t : b.t - a.t));
    return {
      context: "ordnen: temperatur",
      intro: [text("Temperaturen an einem Januarmorgen in Niedersachsen:")],
      steps: [step(
        `Ordne die Städte nach der Temperatur, ${asc ? "die kälteste" : "die wärmste"} zuerst.`,
        [{ ...(sorter as Extract<Content, { t: "sort" }>), direction: asc ? "die kälteste zuerst" : "die wärmste zuerst" }],
        `Vergleiche ${byTemp[0].c} (${decS(byTemp[0].t, 1)} °C) und ${byTemp[1].c} (${decS(byTemp[1].t, 1)} °C): Welche Temperatur ist ${asc ? "kälter" : "wärmer"}?`,
        byTemp.map((x) => `${x.c} (${decS(x.t, 1)} °C)`).join(asc ? " < " : " > "),
      )],
    };
  } else {
    items = retry(() => {
      const a = randInt(rng, 2, 9);
      const f1 = retry(() => { const d = pick(rng, [2, 4, 8, 3]); const g = fr(-(randInt(rng, 1, 4) * d + randInt(rng, 1, d - 1)), d); return g.d === d ? g : null; });
      const w = Math.trunc(frVal(f1));
      const near = nDec(w * 10 - pick(rng, [1, 2, 3]) * (coin(rng) ? 1 : -1), 1);
      const absItem: Num = coin(rng) ? { show: [`|−${a}|`], txt: `|−${a}|`, v: fr(a) } : { show: [`−|−${a}|`], txt: `−|−${a}|`, v: fr(-a) };
      const f2 = retry(() => { const d = pick(rng, [2, 3, 4, 5]); const g = fr(randInt(rng, 1, d - 1) * (coin(rng) ? -1 : 1), d); return g.d === d ? g : null; });
      const dec = nDec(intNot(rng, -39, 39, [0, -30, -20, -10, 10, 20, 30]), 1);
      const all = [nFrac(f1), near, absItem, nFrac(f2), dec];
      if (new Set(all.map((n) => frVal(n.v))).size !== 5 || new Set(all.map((n) => n.txt)).size !== 5) return null;
      return all;
    });
  }
  const sorted = [...items].sort((a, b) => (asc ? 1 : -1) * frCmp(a.v, b.v));
  const sortHint = level === 3 ? (items.find((n) => n.txt.includes("/")) ?? items[0]) : items[0];
  const sortOther = items.find((n) => n !== sortHint) ?? items[1];
  const pairCmp = frCmp(items[0].v, items[1].v);
  const retrySort = level === 3
    ? `${sortHint.txt} = ${decTxt(sortHint.v)}. Liegt ${decTxt(sortHint.v)} links oder rechts von ${decTxt(sortOther.v)}?`
    : `${(pairCmp < 0 ? items[0] : items[1]).txt} ist kleiner als ${(pairCmp < 0 ? items[1] : items[0]).txt}. Vergleiche dann die nächste Zahl.`;
  return {
    steps: [{ ...step(
      `Ordne die Zahlen der Größe nach, ${asc ? "die kleinste" : "die größte"} zuerst.`,
      [magSortMistake(sortContent(rng, items.map((n) => ({ text: n.txt, key: frVal(n.v) })), asc), new Map(items.map((n) => [n.txt, frVal(n.v)])), asc)],
      level === 3 ? `Schreibe ${sortHint.txt} als Dezimalzahl. Vergleiche dann mit ${sortOther.txt}.` : `Beginne mit ${items[0].txt} und ${items[1].txt}: Welche ist kleiner?`,
      sorted.map((n) => n.txt).join(asc ? " < " : " > ") + (level === 3 ? " (" + items.filter((n) => n.txt.includes("|")).map((n) => `${n.txt} = ${fmt(frVal(n.v))}`).join(", ") + ")" : "") + " Bei negativen Zahlen gilt: größerer Betrag = kleinere Zahl.",
    ), hintRetry: retrySort }],
  };
}

// rat-betrag -----------------------------------------------------------------------

const BETRAG_M = "Der Betrag ist der Abstand zur Null – er ist nie negativ.";

function betrag(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const vs = retry(() => {
      const v = distinct(4, () => intNot(rng, -99, 60), (x) => Math.abs(x));
      return v.filter((x) => x < 0).length >= 2 && v.some((x) => x > 0) ? v : null;
    });
    return {
      steps: [{ ...step(
        "Gib den Betrag an.",
        vs.map((v) => text(`|${fmt(v)}| = `, sgap(Math.abs(v), { mistakes: v < 0 ? [mk(v, BETRAG_M)] : [mk(-v, BETRAG_M)] }))),
        `Nimm |${fmt(vs[0])}|: Zähle die Schritte von ${fmt(vs[0])} bis zur Null.`,
        vs.map((v) => `|${fmt(v)}| = ${fmt(Math.abs(v))}`).join(" | "),
      ), hintRetry: `Bei |${fmt(vs[0])}|: ${vs[0] < 0 ? "Das Minus vor der Zahl zählt nicht mit." : "Die Zahl ist positiv."} Der Betrag ist der Wert ohne Minus.` }],
    };
  }
  if (level === 2) {
    const posDec = coin(rng, 0.3);
    const decs = distinct(2, () => { const m = randInt(rng, 1, 200); return m % 10 === 0 ? null : -m; }, (m) => m);
    if (posDec) decs[0] = -decs[0];
    const fracs = distinct(2, () => { const d = pick(rng, [2, 3, 4, 5, 7, 8]); const g = fr(-randInt(rng, 1, 3 * d - 1), d); return g.d === 1 ? null : g; }, (g) => frText(g));
    const rows = shuffle(rng, [
      ...decs.map((m) => ({ row: text(`|${decS(m, 1)}| = `, sgap(Math.abs(m) / 10, { width: 5, mistakes: [mk(-Math.abs(m) / 10, BETRAG_M)] })), why: `|${decS(m, 1)}| = ${decS(Math.abs(m), 1)}` })),
      ...fracs.map((f) => ({ row: text("|", frInline(f), "| = ", frMag(fr(-f.n, f.d), BETRAG_M)), why: `|${frText(f)}| = ${frText(fr(-f.n, f.d))}` })),
    ]);
    return {
      steps: [{ ...step(
        "Gib den Betrag an.",
        rows.map((r) => r.row),
        `Nimm |${decS(decs[0], 1)}|: Zähle die Schritte von ${decS(decs[0], 1)} bis zur Null.`,
        rows.map((r) => r.why).join("; "),
      ), hintRetry: `Bei |${decS(decs[0], 1)}|: ${decs[0] < 0 ? "Das Minus vor der Zahl zählt nicht mit." : "Die Zahl ist positiv."} Der Betrag ist der Wert ohne Minus.` }],
    };
  }
  const kinds = sample(rng, ["minusBetragNeg", "minusBetragPos", "sum", "diff", "doppel"], 3);
  const rows = kinds.map((k) => {
    const a = randInt(rng, 2, 20);
    const b = intNot(rng, 1, 20, [a]);
    if (k === "minusBetragNeg") return { t: `−|−${a}|`, v: -a, m: [mk(a, "Das Minus vor den Betragsstrichen bleibt stehen: erst |−" + a + "| = " + a + ", dann die Gegenzahl.")] };
    if (k === "minusBetragPos") return { t: `−|${a}|`, v: -a, m: [mk(a, "Das Minus steht außerhalb der Betragsstriche – es bleibt stehen.")] };
    if (k === "sum") return { t: `|−${a}| + |−${b}|`, v: a + b, m: [mk(-(a + b), BETRAG_M + " Bestimme erst beide Beträge.")] };
    if (k === "diff") { const [x, y] = a > b ? [a, b] : [b, a]; return { t: `|−${x}| − |${y}|`, v: x - y, m: [mk(-(x + y), "Bestimme erst die Beträge: |−" + x + "| = " + x + ".")] }; }
    return { t: `−(−|−${a}|)`, v: a, m: [mk(-a, "Von innen nach außen: |−" + a + "| = " + a + ", dann zweimal die Gegenzahl.")] };
  });
  const firstBetrag = Number(rows[0].t.match(/\d+/)?.[0] ?? 0);
  return {
    steps: [{ ...step(
      "Berechne.",
      rows.map((r) => text(`${r.t} = `, sgap(r.v, { mistakes: r.m }))),
      `Beginne mit ${rows[0].t}: Wie groß ist der erste Betrag darin?`,
      rows.map((r) => `${r.t} = ${fmt(r.v)}`).join(" | "),
    ), hintRetry: `Bei ${rows[0].t}: Der erste Betrag ist ${firstBetrag}. Rechne dann weiter.` }],
  };
}

// rat-betrag-rueckwaerts -------------------------------------------------------------

function betragRueck(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ds = distinct(2, () => (coin(rng, 0.7) ? randInt(rng, 1, 60) : r3(randInt(rng, 11, 99) / 10)), (v) => v);
    return {
      steps: [step(
        "Welche Zahlen haben diesen Betrag? Schreibe die kleinere Zahl zuerst.",
        ds.map((d) => text(`|x| = ${fmt(d)}:  x = `, sgap(-d, { width: 5, mistakes: [mk(d, "Die kleinere Zahl ist die negative.")] }), " oder x = ", sgap(d, { width: 5 }))),
        `Für |x| = ${fmt(ds[0])}: Gehe ${fmt(ds[0])} Schritte von der Null nach links und nach rechts.`,
        ds.map((d) => `|x| = ${fmt(d)}: x = ${fmt(-d)} oder x = ${fmt(d)}`).join(" | "),
      )],
    };
  }
  if (level === 2) {
    const form = pick(rng, ["eq", "eq", "gt", "lt"]);
    if (form === "eq") {
      const m = retry(() => { const x = randInt(rng, 11, 99); return x % 10 && Math.floor(x / 10) !== x % 10 ? x : null; });
      const swap = (m % 10) * 10 + Math.floor(m / 10);
      const opts = shuffle(rng, [m, -m, swap, -swap, m, -(m + 1)].map((x, i) => (i === 4 ? decS(x, 2) : decS(x, 1))));
      const good = [decS(m, 1), decS(-m, 1)];
      const eqMistakes = opts.flatMap((o, index) => {
        if (good.includes(o)) return [];
        const v = Math.abs(Number(o.replace("−", "-").replace(",", ".")));
        if (Math.abs(v - m / 100) < 1e-9) return [{ option: index, message: `Achte auf die Nachkommastellen: Gefragt ist der Betrag ${decS(m, 1)}.` }];
        if (Math.abs(v - (m + 1) / 10) < 1e-9) return [{ option: index, message: `Der Betrag ist ${o} – gefragt ist ${decS(m, 1)}.` }];
        return [{ option: index, message: "Hier sind die Ziffern vertauscht – der Betrag stimmt nicht." }];
      });
      return {
        steps: [{ ...step(
          `Wähle alle Zahlen x mit |x| = ${decS(m, 1)}.`,
          [{ t: "choice", options: opts, answer: good.map((g) => opts.indexOf(g)), multiple: true, mistakes: eqMistakes }],
          `Gesucht sind Zahlen mit Abstand ${decS(m, 1)}. Auf welchen zwei Seiten der Null liegen sie?`,
          `|${good[0]}| = |${good[1]}| = ${good[0]}`,
        ), hintRetry: `Prüfe ${decS(m, 1)}: Welchen Abstand zur Null hat diese Zahl? Welche weitere Zahl hat denselben Abstand?` }],
      };
    }
    const d = randInt(rng, 3, 8);
    const vals = retry(() => {
      const vs = distinct(7, () => intNot(rng, -12, 12, []), (v) => v);
      const ok = vs.filter((v) => (form === "gt" ? Math.abs(v) > d : Math.abs(v) < d));
      return ok.length >= 2 && ok.length <= 5 && ok.some((v) => v < 0) && vs.some((v) => v < -d || (form === "lt" && v < 0 && Math.abs(v) >= d)) ? vs : null;
    }).sort((a, b) => a - b);
    const opts = vals.map(fmt);
    const good = vals.filter((v) => (form === "gt" ? Math.abs(v) > d : Math.abs(v) < d));
    const cmpMistakes = vals.flatMap((v, index) => good.includes(v) ? [] : [{
      option: index,
      message: Math.abs(v) === d
        ? `Die Grenze gehört nicht dazu: „${form === "gt" ? "größer" : "kleiner"} als ${d}“ heißt ohne Betrag ${d}.`
        : `Der Betrag von ${fmt(v)} ist ${Math.abs(v)} – ${form === "gt" ? `nicht größer als ${d}` : `nicht kleiner als ${d}`}.`,
    }]);
    return {
      steps: [{ ...step(
        `Wähle alle Zahlen, deren Betrag ${form === "gt" ? "größer" : "kleiner"} als ${d} ist.`,
        [{ t: "choice", options: opts, answer: good.map((g) => opts.indexOf(fmt(g))), multiple: true, mistakes: cmpMistakes }],
        `Prüfe ${fmt(vals[0])} und ${fmt(vals[1])}: Welchen Abstand haben sie zur Null?`,
        `Passend: ${good.map(fmt).join(", ")}`,
      ), hintRetry: `Prüfe zuerst ${fmt(vals[0])}: Sein Abstand ist ${Math.abs(vals[0])}. Ist er ${form === "gt" ? "größer" : "kleiner"} als ${d}?` }],
    };
  }
  // Stufe 3: Anzahl der Lösungen, dann eine Gleichung lösen
  const COUNT = ["keine", "genau eine", "zwei"];
  const kinds = sample(rng, ["negd", "plus0", "zero", "shift0", "minusAbs", "two", "twoShift", "minusNeg"], 4);
  const rows = kinds.map((k) => {
    const d = randInt(rng, 1, 15);
    const e = randInt(rng, 1, 9);
    if (k === "negd") return { eq: `|x| = −${d}`, n: 0, why: "Ein Betrag ist nie negativ." };
    if (k === "plus0") return { eq: `|x| + ${d} = 0`, n: 0, why: `Dann wäre |x| = −${d}.` };
    if (k === "zero") return { eq: "|x| = 0", n: 1, why: "Nur 0 hat den Abstand 0." };
    if (k === "shift0") return { eq: `|x| + ${d} = ${d}`, n: 1, why: "Dann ist |x| = 0, also x = 0." };
    if (k === "minusAbs") return { eq: `−|x| = ${d}`, n: 0, why: `Dann wäre |x| = −${d}.` };
    if (k === "two") return { eq: `|x| = ${d}`, n: 2, why: `x = ${d} oder x = −${d}.`, sol: d };
    if (k === "twoShift") return { eq: `|x| − ${e} = ${d}`, n: 2, why: `|x| = ${d + e}, also x = ${d + e} oder x = −${d + e}.`, sol: d + e };
    return { eq: `−|x| = −${d}`, n: 2, why: `|x| = ${d}, also x = ${d} oder x = −${d}.`, sol: d };
  });
  if (rows.every((r) => r.n !== 2)) rows[randInt(rng, 0, 3)] = (() => { const d = randInt(rng, 2, 15); return { eq: `|x| = ${d}`, n: 2, why: `x = ${d} oder x = −${d}.`, sol: d }; })();
  const two = pick(rng, rows.filter((r) => r.n === 2)) as { eq: string; sol: number };
  return {
    steps: [
      step(
        "Wie viele Zahlen x erfüllen die Gleichung?",
        [table(["Gleichung", "Anzahl der Lösungen"], rows.map((r) => [r.eq, { ...sel(COUNT, r.n), mistakes: COUNT.flatMap((_, o) => (o === r.n ? [] : [{ option: o, message: `${r.eq}: ${r.why}` }])) }]))],
        (() => {
          const eq0 = rows[0].eq;
          if (eq0 === "|x| = 0") return `Bei ${eq0}: Welchen Wert muss x haben?`;
          if (rows[0].n === 0) return eq0.startsWith("|x| = ")
            ? `Bei ${eq0}: Kann ein Betrag negativ sein?`
            : `Bringe in ${eq0} |x| allein. Kann ein Betrag negativ sein?`;
          return eq0.startsWith("|x| = ")
            ? `Bei ${eq0}: Ist der Betrag positiv, null oder negativ?`
            : `Bringe in ${eq0} |x| allein: Ist der Betrag positiv, null oder negativ?`;
        })(),
        "Jede Zeile einzeln: |x| muss allein stehen; ein Betrag ist nie negativ, und |x| = 0 hat nur die Lösung 0. " + rows.map((r) => `${r.eq}: ${COUNT[r.n]} (${r.why})`).join(" | "),
      ),
      step(
        `Löse ${two.eq}. Schreibe die kleinere Zahl zuerst.`,
        [text("x = ", sgap(-two.sol, { mistakes: [mk(two.sol, "Die kleinere Zahl ist die negative.")] }), " oder x = ", sgap(two.sol))],
        `In ${two.eq}: Bringe zuerst |x| allein. Welchen Abstand zur Null muss x dann haben?`,
        `|x| = ${two.sol}, also x = ${fmt(-two.sol)} oder x = ${two.sol}`,
      ),
    ],
  };
}

// rat-ziffer-einsetzen ---------------------------------------------------------------

interface Pattern { digits: string; comma: number; neg: boolean }
const patVal = (p: Pattern, d: number, miss: number) => {
  const s = miss < 0 ? p.digits : p.digits.slice(0, miss) + d + p.digits.slice(miss + 1);
  return (p.neg ? -1 : 1) * Number(p.comma < s.length ? s.slice(0, p.comma) + "." + s.slice(p.comma) : s);
};
const patShow = (p: Pattern, miss: number | null) => {
  const s = miss === null ? p.digits : p.digits.slice(0, miss) + "□" + p.digits.slice(miss + 1);
  return (p.neg ? "−" : "") + (p.comma < s.length ? s.slice(0, p.comma) + "," + s.slice(p.comma) : s);
};

function zifferEinsetzen(level: Level, rng: Rng): Draft {
  const task = retry(() => {
    const neg = level >= 2;
    const intLen = pick(rng, level === 1 ? [1, 2, 3] : [1, 1, 3]);
    const fracLen = intLen === 3 ? pick(rng, [0, 1]) : pick(rng, [1, 2]);
    const len = intLen + fracLen;
    if (len < 2) return null;
    let digits = String(randInt(rng, intLen === 1 ? 0 : 1, 9));
    for (let i = 1; i < len; i++) digits += String(randInt(rng, 0, 9));
    if (fracLen && digits.endsWith("0")) return null;
    const X: Pattern = { digits, comma: intLen, neg };
    const miss = randInt(rng, 1, len - 1);
    // Vergleichszahl: X mit einer Ziffer an der Lücke, ggf. gekürzt oder mit anderer Endziffer
    const m = randInt(rng, 1, 8);
    let yd = digits.slice(0, miss) + m + digits.slice(miss + 1);
    const cut = level === 3 && miss < len - 1 && coin(rng, 0.4);
    if (cut) yd = yd.slice(0, miss + 1);
    else if (miss < len - 1 && coin(rng)) yd = yd.slice(0, len - 1) + randInt(rng, 1, 9);
    if (yd.length > intLen && yd.endsWith("0")) return null;
    const Y: Pattern = { digits: yd, comma: intLen, neg };
    const op = pick(rng, ["<", ">"]);
    const good = Array.from({ length: 10 }, (_, d) => d).filter((d) => {
      const a = patVal(X, d, miss);
      const b = patVal(Y, 0, -1);
      return op === "<" ? a < b : a > b;
    });
    if (level < 3 && (good.length === 0 || good.length === 10 || good.length > 8)) return null;
    if (level === 3 && good.length === 10) return null;
    if (level === 3 && good.length > 0 && coin(rng, 0.3)) return null; // öfter auch „keine“
    const swap = coin(rng, 0.3);
    return { X, Y, miss, op, good, swap };
  });
  const xs = patShow(task.X, task.miss);
  const ys = patShow(task.Y, null);
  const shown = task.swap ? `${ys} ${task.op === "<" ? ">" : "<"} ${xs}` : `${xs} ${task.op} ${ys}`;
  const options = Array.from({ length: 10 }, (_, d) => String(d));
  if (level === 3) options.push("keine Ziffer");
  const answer = task.good.length ? task.good : [10];
  const yVal = patVal(task.Y, 0, -1);
  const chosen = new Set(task.good);
  const shownOp = task.swap ? (task.op === "<" ? ">" : "<") : task.op;
  const zifferMistakes = options.flatMap((_, index) => {
    if (index === 10) return chosen.size ? [{ option: index, message: "Es gibt mindestens eine passende Ziffer: Probiere 0 bis 9 der Reihe nach aus." }] : [];
    if (chosen.has(index)) return [];
    const xVal = patVal(task.X, index, task.miss);
    const left = task.swap ? yVal : xVal;
    const right = task.swap ? xVal : yVal;
    const c = Math.sign(left - right);
    return [{ option: index, message: c === 0
      ? `Mit ${index} sind beide Seiten gleich groß – gesucht ist „${shownOp}“.`
      : `Mit ${index} ist die linke Seite ${c < 0 ? "kleiner" : "größer"} als die rechte – gesucht ist „${shownOp}“.` }];
  });
  return {
    steps: [{ ...step(
      level === 3 ? "Welche Ziffern passen in das Kästchen? Wähle alle – oder „keine Ziffer“." : "Welche Ziffern passen in das Kästchen? Wähle alle.",
      [text(shown), { t: "choice", options, answer, multiple: true, mistakes: zifferMistakes }],
      `In ${shown}: Vergleiche die Ziffer an der Lücke mit der Ziffer an derselben Stelle${task.X.neg ? "; bei negativen Zahlen ist der kleinere Betrag größer" : ""}.`,
      task.good.length
        ? `${task.good.length === 1 ? `Es passt nur die Ziffer ${task.good[0]}` : `Es passen die Ziffern ${task.good.join(", ")}`}, z. B. ${shown.replace("□", String(task.good[task.good.length - 1]))}.${task.good.length < 10 ? ` Dagegen stimmt ${shown.replace("□", String(Array.from({ length: 10 }, (_, d) => d).find((d) => !task.good.includes(d))))} nicht.` : ""}`
        : `Keine Ziffer passt: Weder mit 0 noch mit 9 stimmt ${shown}.`,
    ), hintRetry: `Setze die 0 ein: ${shown.replace("□", "0")} ${chosen.has(0) ? "stimmt" : "stimmt nicht"}. Prüfe dann die 1.` }],
  };
}

// rat-vergleich-fehler ----------------------------------------------------------------

interface Ex { show: Inline[]; txt: string; v: Fr; naive: Fr }

/** Dezimalschreibweise ohne Rundung: Drittel als „−0,666…“, sonst der genaue Wert */
function decTxt(f: Fr): string {
  if (f.d !== 3) return fmt(r3(frVal(f)));
  const a = Math.abs(f.n);
  return `${f.n < 0 ? "−" : ""}${Math.floor(a / 3)},${a % 3 === 1 ? "333…" : "666…"}`;
}

function vergleichFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES7);
  const make = (): [Ex, Ex] | null => {
    if (level === 1) {
      const bothNeg = coin(rng, 0.6);
      const a = bothNeg ? -randInt(rng, 1, 40) : intNot(rng, -40, 30);
      const b = bothNeg ? -intNot(rng, 1, 40, [-a]) : intNot(rng, -40, 30, [0, a]);
      if (a > 0 && b > 0) return null;
      const e = (v: number): Ex => ({ show: [fmt(v)], txt: fmt(v), v: fr(v), naive: fr(Math.abs(v)) });
      return [e(a), e(b)];
    }
    if (level === 2 && coin(rng, 0.2)) {
      // gleich große Werte: die richtige Korrektur ist „=“
      const a = randInt(rng, 2, 15);
      return pick(rng, [
        [{ show: [`|−${a}|`], txt: `|−${a}|`, v: fr(a), naive: fr(-a) }, { show: [`|${a}|`], txt: `|${a}|`, v: fr(a), naive: fr(a) }],
        [{ show: [`−|−${a}|`], txt: `−|−${a}|`, v: fr(-a), naive: fr(a) }, { show: [fmt(-a)], txt: fmt(-a), v: fr(-a), naive: fr(-a) }],
        [{ show: [`|−${a}|`], txt: `|−${a}|`, v: fr(a), naive: fr(-a) }, { show: [fmt(a)], txt: fmt(a), v: fr(a), naive: fr(a) }],
      ] as [Ex, Ex][]);
    }
    if (level === 3 && coin(rng, 0.2)) {
      const f = pick(rng, [fr(-1, 2), fr(-3, 4), fr(-1, 4), fr(-2, 5), fr(-3, 5), fr(-1, 5), fr(-7, 4), fr(-3, 2)]);
      const m = Math.round(frVal(f) * 100);
      const dx = m % 10 === 0 ? nDec(m / 10, 1) : nDec(m, 2);
      const x: Ex = { show: frInline(f), txt: frText(f), v: f, naive: fr(-f.n, f.d) };
      const y: Ex = { show: dx.show, txt: dx.txt, v: dx.v, naive: fr(-dx.v.n, dx.v.d) };
      return coin(rng) ? [x, y] : [y, x];
    }
    if (level === 2) {
      const form = () => pick(rng, ["abs", "absneg", "minusabs", "plain"]);
      const e = (): Ex => {
        const a = randInt(rng, 1, 12);
        const f = form();
        if (f === "abs") return { show: [`|${a}|`], txt: `|${a}|`, v: fr(a), naive: fr(a) };
        if (f === "absneg") return { show: [`|−${a}|`], txt: `|−${a}|`, v: fr(a), naive: fr(-a) };
        if (f === "minusabs") return { show: [`−|−${a}|`], txt: `−|−${a}|`, v: fr(-a), naive: fr(a) };
        return { show: [fmt(-a)], txt: fmt(-a), v: fr(-a), naive: fr(-a) };
      };
      const x = e();
      const y = e();
      if (x.txt === y.txt || (!x.txt.includes("|") && !y.txt.includes("|"))) return null;
      return [x, y];
    }
    const d = pick(rng, [2, 4, 5, 8, 3]);
    const f = retry(() => { const g = fr(-randInt(rng, 1, 2 * d - 1), d); return g.d === d ? g : null; });
    const k = 1;
    const m = Math.round(frVal(f) * 10) + pick(rng, [-1, 1, -2, 2]);
    if (m >= 0) return null;
    const dx = nDec(m, k);
    if (frCmp(dx.v, f) === 0) return null;
    const x: Ex = { show: frInline(f), txt: frText(f), v: f, naive: fr(-f.n, f.d) };
    const y: Ex = { show: dx.show, txt: dx.txt, v: dx.v, naive: fr(-dx.v.n, dx.v.d) };
    return coin(rng) ? [x, y] : [y, x];
  };
  const rows = retry(() => {
    const pairs = distinct(4, make, (p) => p[0].txt + p[1].txt);
    const st = pairs.map(([a, b]) => {
      const truth = frCmp(a.v, b.v);
      const naive = frCmp(a.naive, b.naive);
      const wrongRel = naive !== truth && naive !== 0 ? naive : -truth || 1;
      return { a, b, truth, claim: coin(rng, 0.55) ? wrongRel : truth };
    });
    const wrong = st.filter((s) => s.claim !== s.truth).length;
    return wrong >= 1 && wrong <= 3 ? st : null;
  });
  const wrongRows = rows.filter((r) => r.claim !== r.truth);
  const reason = (r: { a: Ex; b: Ex }): string => {
    const c = frCmp(r.a.v, r.b.v);
    if (c === 0) return `${r.a.txt} und ${r.b.txt} haben denselben Wert`;
    const lo = c < 0 ? r.a : r.b;
    const hi = c < 0 ? r.b : r.a;
    if (lo.v.n < 0 && hi.v.n < 0) return `${lo.txt} hat den größeren Betrag und liegt weiter links als ${hi.txt}`;
    if (lo.v.n < 0) return `${lo.txt} ist negativ und deshalb kleiner als ${hi.txt}`;
    return `die größere Zahl liegt weiter rechts`;
  };
  const corr = wrongRows[0];
  const corrRetry = level === 1
    ? `Bei ${corr.a.txt} sind es ${fmt(Math.abs(frVal(corr.a.v)))} Schritte bis 0, bei ${corr.b.txt} ${fmt(Math.abs(frVal(corr.b.v)))}. Vergleiche dann die Lage der beiden Zahlen.`
    : level === 2
      ? `${corr.a.txt} hat den Wert ${fmt(frVal(corr.a.v))}, ${corr.b.txt} den Wert ${fmt(frVal(corr.b.v))}. Vergleiche die beiden Werte.`
      : `${corr.a.txt} als Dezimalzahl: ${decTxt(corr.a.v)}, ${corr.b.txt} als Dezimalzahl: ${decTxt(corr.b.v)}. Vergleiche die beiden Werte.`;
  return {
    intro: [text(`${name} hat Zahlen verglichen:`)],
    steps: [
      { ...step(
        "Ist der Vergleich richtig oder falsch?",
        [table(["Vergleich", ""], rows.map((r) => [join([r.a.show, ` ${relOf(r.claim)} `, r.b.show]), {
          ...sel(RF, r.claim === r.truth ? 0 : 1),
          mistakes: [{ option: r.claim === r.truth ? 1 : 0, message: `Der Vergleich ${r.claim === r.truth ? "stimmt" : "stimmt nicht"}: ${r.a.txt} ${relOf(r.truth)} ${r.b.txt}, weil ${reason(r)}.` }],
        }]))],
        level === 2 ? `Nimm ${rows[0].a.txt} und ${rows[0].b.txt}: Welchen Wert hat der Betrag jeweils?` : level === 3 ? `Vergleiche ${rows[0].a.txt} und ${rows[0].b.txt}: Welche liegt auf der Zahlengeraden weiter links?` : `Vergleiche ${rows[0].a.txt} und ${rows[0].b.txt} auf der Zahlengeraden: Welche liegt weiter links?`,
        rows.map((r) => `${r.a.txt} ${relOf(r.claim)} ${r.b.txt}: ${r.claim === r.truth ? "richtig" : "falsch"} – ${reason(r)}`).join(" | "),
      ), hintRetry: level === 1
        ? `Zähle bei ${rows[0].a.txt} und ${rows[0].b.txt} die Schritte bis 0 (${fmt(Math.abs(frVal(rows[0].a.v)))} und ${fmt(Math.abs(frVal(rows[0].b.v)))}): Welche Zahl liegt dann weiter links?`
        : `Vergleiche ${rows[0].a.txt} und ${rows[0].b.txt}: ${rows[0].a.txt} ${relOf(rows[0].truth)} ${rows[0].b.txt}. Prüfe damit den ersten Vergleich.` },
      { ...step(
        wrongRows.length === 1 ? "Verbessere den falschen Vergleich." : "Verbessere die falschen Vergleiche.",
        wrongRows.map((r) => text(r.a.show, " ", {
          ...sel(REL, relIdx(r.truth)),
          mistakes: [0, 1, 2].flatMap((o) => {
            if (o === relIdx(r.truth)) return [];
            if (o === relIdx(r.claim)) return [{ option: o, message: `Das war ${name}s Fehler: ${r.a.txt} ${relOf(r.claim)} ${r.b.txt} stimmt nicht, weil ${reason(r)}.` }];
            if (o === 2) return [{ option: o, message: `Die Werte sind verschieden – mit „=“ stimmt der Vergleich nicht, weil ${reason(r)}.` }];
            return [{ option: o, message: `Richtig ist ${r.a.txt} ${relOf(r.truth)} ${r.b.txt}, weil ${reason(r)}.` }];
          }),
        }, " ", r.b.show)),
        level === 2 ? `Prüfe ${wrongRows[0].a.txt} und ${wrongRows[0].b.txt}: erst den Betrag, dann das Minus davor.${wrongRows.some((r) => r.truth === 0) ? " Auch = ist möglich." : ""}` : level === 3 ? `Nimm ${wrongRows[0].a.txt} und ${wrongRows[0].b.txt}: Wandle den Bruch in eine Dezimalzahl um, dann vergleiche.${wrongRows.some((r) => r.truth === 0) ? " Auch = ist möglich." : ""}` : `Vergleiche ${wrongRows[0].a.txt} und ${wrongRows[0].b.txt} auf der Zahlengeraden: Welche Zahl liegt weiter links?${wrongRows.some((r) => r.truth === 0) ? " Auch = ist möglich." : ""}`,
        wrongRows.map((r) => `${r.a.txt} ${relOf(r.truth)} ${r.b.txt}` + (level === 2 ? ` (${fmt(frVal(r.a.v))} ${relOf(r.truth)} ${fmt(frVal(r.b.v))})` : level === 3 ? ` (${decTxt(r.a.v)} ${relOf(r.truth)} ${decTxt(r.b.v)})` : "") + ` – weil ${reason(r)}`).join(" | "),
      ), hintRetry: corrRetry },
    ],
  };
}

// ===========================================================================
// 3.4 Zustandsänderungen beschreiben

interface StateCtx {
  ctx: string;
  intro: string;
  unit: string;
  /** Kopf der Tabelle: vorher | Änderung | nachher */
  head: [string, string, string];
  show?: (v: number) => string;
  /** Bereich der Zustände auf Stufe 1 (positiv) und Stufe 2 (über die Null) */
  l1: [number, number];
  l2: [number, number];
  mult?: number;
  up: string;
  down: string;
}

const STATES: StateCtx[] = [
  { ctx: "temperatur", intro: "An mehreren Orten wurde an zwei Tagen hintereinander um 12 Uhr die Temperatur gemessen.", unit: "°C", head: ["gestern", "Änderung", "heute"], l1: [1, 25], l2: [-15, 15], up: "wärmer", down: "kälter" },
  { ctx: "fahrstuhl", intro: "Ein Aufzug fährt in einem Hochhaus mit Tiefgarage. Das Erdgeschoss ist Stockwerk 0.", unit: "Stockwerke", head: ["Start", "Änderung", "Ziel"], show: (v) => `Stockwerk ${fmt(v)}`, l1: [1, 20], l2: [-4, 12], up: "nach oben", down: "nach unten" },
  { ctx: "konto", intro: "Kontostände von Girokonten am Monatsanfang und am Monatsende:", unit: "€", head: ["Anfang", "Änderung", "Ende"], l1: [1, 60], l2: [-50, 50], mult: 5, up: "mehr Geld", down: "weniger Geld" },
  { ctx: "punkte", intro: "Bei einem Quiz kann man Punkte gewinnen und verlieren. So haben sich die Punktestände von der ersten zur zweiten Runde verändert:", unit: "Punkte", head: ["nach Runde 1", "Änderung", "nach Runde 2"], l1: [1, 30], l2: [-30, 30], mult: 10, up: "mehr Punkte", down: "weniger Punkte" },
  { ctx: "pegel", intro: "An einem Nordseehafen wird der Wasserstand in cm über oder unter dem mittleren Meeresspiegel angegeben.", unit: "cm", head: ["vorher", "Änderung", "nachher"], l1: [1, 30], l2: [-25, 25], mult: 10, up: "gestiegen", down: "gefallen" },
  { ctx: "wandern", intro: "Eine Wandergruppe im Harz notiert die Höhe über dem Meeresspiegel.", unit: "m", head: ["Start", "Änderung", "Ziel"], l1: [25, 110], l2: [25, 110], mult: 10, up: "bergauf", down: "bergab" },
];

const sv = (c: StateCtx, v: number) => (c.show ? c.show(v) : `${fmt(v)} ${c.unit}`);
/** Einheit der Änderung: bei Temperaturen „Grad“ (Zustand in °C, Änderung in Grad) */
const cu = (unit: string) => (unit === "°C" ? "Grad" : unit);
const cv2 = (c: StateCtx, v: number) => `${fmtS(v)} ${cu(c.unit)}`;
/** Pfeilschreibweise Zustand →(Änderung)→ Zustand */
const arrow = (from: string, change: string, to: string) => `${from} →(${change})→ ${to}`;

function changeMistakes(a: number, b: number) {
  const d = b - a;
  const out = [mk(-d, d > 0 ? "Der Wert ist gestiegen – die Änderung ist positiv." : "Der Wert ist gesunken – die Änderung ist negativ.")];
  if (Math.sign(a) * Math.sign(b) < 0) {
    const wrong = Math.abs(Math.abs(b) - Math.abs(a));
    const msg = `Über die Null hinweg: von ${fmt(a)} bis 0 sind es ${Math.abs(a)}, dann noch ${Math.abs(b)} weiter.`;
    out.push(mk(wrong, msg), mk(-wrong, msg));
  }
  return out;
}

function aenderungBestimmen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const tide = coin(rng);
    const times = tide ? ["4 Uhr", "6 Uhr", "8 Uhr", "10 Uhr", "12 Uhr"] : ["6 Uhr", "8 Uhr", "10 Uhr", "12 Uhr", "14 Uhr"];
    const vals = retry(() => {
      let v: number[];
      if (tide) {
        const amp = randInt(rng, 11, 16) * 10;
        const ph = rng() * 2 * Math.PI;
        v = times.map((_, i) => Math.round((amp * Math.sin(ph + (i * 2 * Math.PI) / 6.2)) / 10) * 10 + 0);
      } else {
        const start = randInt(rng, -9, -2);
        v = [start];
        for (let i = 1; i < 5; i++) v.push(v[i - 1] + (i < 4 ? randInt(rng, -2, 6) : randInt(rng, -3, 3)));
      }
      const ch = v.slice(1).map((x, i) => x - v[i]);
      const maxAbs = Math.max(...ch.map(Math.abs));
      if (ch.filter((x) => Math.abs(x) === maxAbs).length !== 1 || ch.some((x) => x === 0)) return null;
      if (!v.some((x) => x < 0) || !v.some((x) => x > 0)) return null;
      return v;
    });
    const unit = tide ? "cm" : "°C";
    const ch = vals.slice(1).map((x, i) => x - vals[i]);
    const iMax = ch.map(Math.abs).indexOf(Math.max(...ch.map(Math.abs)));
    const spans = ch.map((_, i) => `${times[i]} bis ${times[i + 1]}`);
    return {
      context: "aenderung: messreihe " + (tide ? "pegel" : "temperatur"),
      intro: [text(tide ? "Der Wasserstand an einem Nordseehafen wurde alle zwei Stunden gemessen (in cm über oder unter dem mittleren Meeresspiegel)." : "An einem Wintertag wurde alle zwei Stunden die Temperatur gemessen.")],
      steps: [
        { ...step(
          "Gib die Änderung von einer Messung zur nächsten an.",
          [table(["Uhrzeit", tide ? "Wasserstand" : "Temperatur", "Änderung"], times.map((t, i) => [t, `${fmt(vals[i])} ${unit}`, i === 0 ? "" : [sgap(ch[i - 1], { unit: cu(unit), mistakes: changeMistakes(vals[i - 1], vals[i]) })]]))],
          `Von ${times[0]} (${fmt(vals[0])} ${unit}) bis ${times[1]} (${fmt(vals[1])} ${unit}): Steigt oder sinkt der Wert? Wie viele ${cu(unit)} sind es?`,
          ch.map((d, i) => `${times[i]} bis ${times[i + 1]}: ${fmt(d)} ${cu(unit)}`).join(" | "),
        ), hintRetry: `Von ${times[0]} bis ${times[1]}: Der Wert ${vals[1] > vals[0] ? "steigt" : "sinkt"}. Zähle dann die ${cu(unit)} zwischen den beiden Messwerten.` },
        { ...step(
          `In welchem Zeitraum hat sich ${tide ? "der Wasserstand" : "die Temperatur"} am stärksten verändert?`,
          [{ t: "choice", options: spans, answer: [iMax], mistakes: spans.flatMap((span, i) => (i === iMax ? [] : [{ option: i, message: `Von ${span} ändert sich der Wert um ${fmt(ch[i])} ${cu(unit)} – der Betrag ist ${Math.abs(ch[i])}. Vergleiche ihn mit den anderen Beträgen.` }])) }],
          `Vergleiche die Änderungen in ${spans[0]} und ${spans[1]}: Welche ist größer, egal ob plus oder minus?`,
          `Die Änderung mit dem größten Betrag ist ${fmt(ch[iMax])} ${cu(unit)} (${spans[iMax]}).`,
        ), hintRetry: `${spans[0]}: ${Math.abs(ch[0])} ${cu(unit)}, ${spans[1]}: ${Math.abs(ch[1])} ${cu(unit)}. Vergleiche dann die weiteren Zeiträume.` },
      ],
    };
  }
  const c = pick(rng, level === 2 ? STATES.filter((s) => s.ctx !== "wandern") : STATES);
  const m = c.mult ?? 1;
  const rows = retry(() => {
    const r = distinct(3, () => {
      const [lo, hi] = level === 1 ? c.l1 : c.l2;
      const a = randInt(rng, lo, hi) * m;
      const b = randInt(rng, lo, hi) * m;
      if (a === b || (level === 2 && a * b === 0)) return null;
      return [a, b] as [number, number];
    }, (p) => p.join(","));
    const up = r.filter(([a, b]) => b > a).length;
    if (up === 0 || up === 3) return null;
    if (level === 2 && r.filter(([a, b]) => a * b < 0).length < 2) return null;
    return r;
  });
  const diffLine = (a: number, b: number) => `neu − alt: ${fmt(b)} − ${a < 0 ? `(${fmt(a)})` : fmt(a)} = ${fmt(b - a)} ${cu(c.unit)}`;
  if (level === 1) {
    return {
      context: "aenderung: " + c.ctx,
      intro: [text(c.intro)],
      steps: [{ ...step(
        "Gib die Änderung an: Wähle das Vorzeichen und trage den Betrag ein. Eine Zunahme ist positiv, eine Abnahme negativ.",
        rows.map(([a, b]) => {
          const d = b - a;
          const signGap = { ...sel(["+", "−"], d < 0 ? 1 : 0), mistakes: [{ option: d < 0 ? 0 : 1, message: d < 0 ? "Der Wert ist gesunken – die Änderung ist negativ." : "Der Wert ist gestiegen – die Änderung ist positiv." }] };
          const magMistakes: Mistake[] = [mk(a + b, "Eine Änderung ist neu minus alt, nicht die Summe der beiden Werte."), mk(a, "Das ist der alte Wert – gesucht ist die Änderung."), mk(b, "Das ist der neue Wert – gesucht ist die Änderung.")];
          return text(sv(c, a), " →(", signGap, " ", sgap(Math.abs(d), { width: 3, unit: cu(c.unit), mistakes: magMistakes }), ")→ ", sv(c, b));
        }),
        `Nimm ${sv(c, rows[0][0])} → ${sv(c, rows[0][1])}: Ist der Wert gestiegen oder gesunken?`,
        rows.map(([a, b]) => `${diffLine(a, b)}; ${arrow(sv(c, a), `${fmtS(b - a)} ${cu(c.unit)}`, sv(c, b))}`).join(" | "),
      ), hintRetry: `Von ${sv(c, rows[0][0])} zu ${sv(c, rows[0][1])}: Der Wert ${rows[0][1] > rows[0][0] ? "steigt" : "sinkt"}, also ist die Änderung ${rows[0][1] > rows[0][0] ? "positiv" : "negativ"}. Wie groß ist der Unterschied?` }],
    };
  }
  return {
    context: "aenderung: " + c.ctx,
    intro: [text(c.intro)],
    steps: [{ ...step(
      "Gib die Änderung an. Eine Zunahme ist positiv, eine Abnahme negativ.",
      rows.map(([a, b]) => text(sv(c, a), " →(", sgap(b - a, { width: 4, unit: cu(c.unit), mistakes: changeMistakes(a, b) }), ")→ ", sv(c, b))),
      rows[0][0] * rows[0][1] < 0 ? `Gehe von ${sv(c, rows[0][0])} bis ${sv(c, rows[0][1])} über die Null. Wie viele Schritte sind es?` : `Nimm ${sv(c, rows[0][0])} → ${sv(c, rows[0][1])}: Wird der Wert größer oder kleiner?`,
      rows.map(([a, b]) => `${diffLine(a, b)}; ${arrow(sv(c, a), `${fmtS(b - a)} ${cu(c.unit)}`, sv(c, b))}`).join(" | "),
    ), hintRetry: `${sv(c, rows[0][0])} → ${sv(c, rows[0][1])}: ${rows[0][1] > rows[0][0] ? "Der Wert steigt, also ist die Änderung positiv." : "Der Wert sinkt, also ist die Änderung negativ."} Rechne ${fmt(rows[0][1])} ${rows[0][0] < 0 ? `+ ${Math.abs(rows[0][0])}` : `− ${fmt(rows[0][0])}`}.` }],
  };
}

// zustand-neuer-wert -------------------------------------------------------------------

const CHAIN: { ctx: string; intro: string; unit: string; start: string; lab: (i: number) => string; range: [number, number]; mult: number; step: [number, number] }[] = [
  { ctx: "quiz", intro: "Beim Klassenquiz gibt es für jede richtige Antwort Punkte, für falsche Antworten Minuspunkte.", unit: "Punkte", start: "Start", lab: (i) => `Frage ${i}`, range: [-3, 5], mult: 10, step: [1, 9] },
  { ctx: "brettspiel", intro: "Bei einem Brettspiel kann der Punktestand auch unter 0 fallen.", unit: "Punkte", start: "Start", lab: (i) => `Runde ${i}`, range: [-5, 8], mult: 5, step: [1, 12] },
  { ctx: "fahrstuhl", intro: "Ein Aufzug fährt in einem Bürohaus mit drei Tiefgaragen-Ebenen. Das Erdgeschoss ist Stockwerk 0.", unit: "Stockwerke", start: "Start", lab: (i) => `${i}. Fahrt`, range: [-3, 9], mult: 1, step: [2, 8] },
  { ctx: "temperatur", intro: "So hat sich die Temperatur an einem Wintertag verändert.", unit: "°C", start: "6 Uhr", lab: (i) => `bis ${6 + 4 * i} Uhr`, range: [-8, 6], mult: 1, step: [2, 9] },
  { ctx: "konto", intro: "Das Girokonto von Jannik, der in Göttingen studiert, im März:", unit: "€", start: "1. März", lab: (i) => ["Buchung 1", "Buchung 2", "Buchung 3"][i - 1] ?? `Buchung ${i}`, range: [-6, 10], mult: 5, step: [2, 12] },
  { ctx: "tauchen", intro: "Ein Taucher ändert seine Tiefe mehrmals. Die Wasseroberfläche ist 0 m.", unit: "m", start: "Start", lab: (i) => `${i}. Änderung`, range: [-30, -2], mult: 1, step: [2, 9] },
];

function neuerWert(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, STATES.filter((s) => s.ctx !== "wandern"));
    const m = c.mult ?? 1;
    const rows = distinct(2, () => {
      const a = randInt(rng, c.l2[0], c.l2[1]) * m;
      const b = randInt(rng, c.l2[0], c.l2[1]) * m;
      return a === b || a === 0 ? null : [a, b - a] as [number, number];
    }, (p) => p.join(","));
    return {
      context: "neuer-wert: " + c.ctx,
      intro: [text(c.intro.replace(/ So haben sich.*$/, "").replace(/:$/, "."))],
      steps: [{ ...step(
        "Bestimme den neuen Wert.",
        rows.map(([a, d]) => text(sv(c, a), " →(", cv2(c, d), ")→ ", [...(c.show ? [c.show(0).replace(/0$/, "")] : []), sgap(a + d, { unit: c.show ? undefined : c.unit, mistakes: [mk(a - d, `Die Änderung ${fmtS(d)} bedeutet ${d > 0 ? "mehr, also nach rechts" : "weniger, also nach links"} auf der Zahlengeraden.`)] })])),
        `${sv(c, rows[0][0])} und Änderung ${cv2(c, rows[0][1])}: Gehst du auf der Zahlengeraden nach rechts oder links?`,
        rows.map(([a, d]) => `${fmt(a)} + ${d < 0 ? `(${fmt(d)})` : fmt(d)} = ${fmt(a + d)}${c.show ? "" : " " + c.unit}; ${arrow(sv(c, a), cv2(c, d), sv(c, a + d))}`).join(" | "),
      ), hintRetry: `${sv(c, rows[0][0])} und Änderung ${cv2(c, rows[0][1])}: Das ist ${rows[0][1] > 0 ? "nach rechts" : "nach links"}. Rechne ${fmt(rows[0][0])} ${rows[0][1] > 0 ? "+" : "−"} ${Math.abs(rows[0][1])}.` }],
    };
  }
  if (level === 2) {
    const c = pick(rng, CHAIN);
    const vals = retry(() => {
      const v = [randInt(rng, c.range[0], c.range[1]) * c.mult];
      for (let i = 1; i <= 3; i++) {
        const d = randInt(rng, c.step[0], c.step[1]) * c.mult * (coin(rng) ? -1 : 1);
        v.push(v[i - 1] + d);
      }
      if (v.some((x) => x < c.range[0] * c.mult * 1.6 || x > c.range[1] * c.mult * 1.6)) return null;
      if (c.ctx === "tauchen" && v.some((x) => x >= 0)) return null;
      if (c.ctx === "fahrstuhl" && v.some((x) => x < -3)) return null;
      if (c.ctx === "konto" && (v[2] - v[1] <= 0 || v[1] - v[0] >= 0)) return null;
      if (c.ctx !== "tauchen" && !(v.some((x) => x < 0) && v.some((x) => x > 0))) return null;
      if (new Set(v).size < 4) return null;
      return v;
    });
    const ds = vals.slice(1).map((x, i) => x - vals[i]);
    const show = (v: number) => (c.ctx === "fahrstuhl" ? `Stockwerk ${fmt(v)}` : `${fmt(v)} ${c.unit}`);
    return {
      context: "neuer-wert: " + c.ctx,
      intro: [text(c.intro)],
      steps: [{ ...step(
        "Führe die Tabelle fort.",
        [table(["", "Änderung", c.ctx === "fahrstuhl" ? "Stockwerk" : "Stand"], [
          [c.start, "", c.ctx === "fahrstuhl" ? fmt(vals[0]) : show(vals[0])],
          ...ds.map((d, i) => [c.lab(i + 1), `${fmtS(d)} ${cu(c.unit)}`, sgap(vals[i + 1], { unit: c.ctx === "fahrstuhl" ? undefined : c.unit, mistakes: [mk(vals[i] - d, `${fmtS(d)} heißt ${d > 0 ? "nach rechts" : "nach links"} auf der Zahlengeraden.`)] })]),
        ])],
        `Start bei ${show(vals[0])}. Änderung ${fmtS(ds[0])} ${cu(c.unit)}: Rechnest du plus oder minus?`,
        [`Startwert: ${show(vals[0])}`, ...ds.map((d, i) => `alt + Änderung = neu: ${show(vals[i])} + (${fmtS(d)} ${cu(c.unit)}) = ${show(vals[i + 1])}`), ...ds.map((d, i) => `→(${fmtS(d)} ${cu(c.unit)})→ ${show(vals[i + 1])}`)].join("; "),
      ), hintRetry: `Start bei ${c.ctx === "fahrstuhl" ? `Stockwerk ${fmt(vals[0])}` : `${fmt(vals[0])} ${c.unit === "Punkte" ? "Punkten" : c.unit}`}. Die Änderung ${fmtS(ds[0])} ${cu(c.unit)} heißt ${ds[0] > 0 ? "plus" : "minus"}: Rechne ${fmt(vals[0])} ${ds[0] > 0 ? "+" : "−"} ${Math.abs(ds[0])}.` }],
    };
  }
  if (coin(rng)) {
    // Pegel in m und cm
    const { start, upM, downCm } = retry(() => {
      const start = -randInt(rng, 10, 30) * 5;
      const upM = randInt(rng, 15, 28) * 10;
      const downCm = randInt(rng, 6, 24) * 5;
      const end = start + upM - downCm;
      return end !== 0 && Math.abs(end) <= 160 && start + upM <= 170 ? { start, upM, downCm } : null;
    });
    const upFirst = coin(rng);
    const end = start + upM - downCm;
    const m = (cm: number) => `${decS(cm, 2)} m`;
    const d1 = upFirst ? `Bis zum Mittag steigt das Wasser um ${decS(upM, 2)} m.` : `Bis zum Mittag fällt das Wasser um ${downCm} cm.`;
    const d2 = upFirst ? `Bis zum Abend fällt es wieder um ${downCm} cm.` : `Bis zum Abend steigt es um ${decS(upM, 2)} m.`;
    return {
      context: "neuer-wert: pegel",
      intro: [text(`Der Pegel an einem Hafen zeigt morgens ${m(start)} (bezogen auf den mittleren Meeresspiegel). ${d1} ${d2}`)],
      steps: [{ ...step(
        "Welchen Wert zeigt der Pegel am Abend?",
        [text("Pegel am Abend: ", sgap(cv(end), { width: 5, decimal: true, unit: "m", mistakes: [mk(cv(start + upM + downCm), "Das Wasser fällt um " + downCm + " cm – das ist eine Abnahme."), mk(cv(start - upM + downCm), "Das Wasser steigt um " + decS(upM, 2) + " m – das ist eine Zunahme."), mk(r3(cv(start + upM) - downCm), `Rechne ${downCm} cm zuerst in m um: ${downCm} cm = ${decS(downCm, 2)} m.`)] }))],
        `Wandle ${downCm} cm in Meter um. Wie viele Meter sind das?`,
        upFirst
          ? `${downCm} cm = ${decS(downCm, 2)} m | ${arrow(`${decS(start, 2)} m`, `+${decS(upM, 2)} m`, `${decS(start + upM, 2)} m`)} →(−${decS(downCm, 2)} m)→ ${decS(end, 2)} m`
          : `${downCm} cm = ${decS(downCm, 2)} m | ${arrow(`${decS(start, 2)} m`, `−${decS(downCm, 2)} m`, `${decS(start - downCm, 2)} m`)} →(+${decS(upM, 2)} m)→ ${decS(end, 2)} m`,
      ), hintRetry: `${decS(downCm, 2)} m ${upFirst ? "sind ein Abzug" : "sind eine Zunahme"}, ${decS(upM, 2)} m ${upFirst ? "eine Zunahme" : "ein Abzug"}. Beginne bei ${m(start)} und rechne beide Änderungen nacheinander.` }],
    };
  }
  // Anfangswert gesucht
  const c = pick(rng, [
    { ctx: "temperatur", unit: "°C", say: (d: number) => (d > 0 ? `stieg die Temperatur um ${d} Grad` : `fiel die Temperatur um ${-d} Grad`), end: (v: string) => `Jetzt zeigt das Thermometer ${v}.`, q: "Temperatur am Anfang", lo: -12, hi: 12 },
    { ctx: "konto", unit: "€", say: (d: number) => (d > 0 ? `wurden ${d} € eingezahlt` : `wurden ${-d} € abgebucht`), end: (v: string) => `Jetzt steht das Konto bei ${v}.`, q: "Kontostand am Anfang", lo: -60, hi: 60 },
    { ctx: "punkte", unit: "Punkte", say: (d: number) => (d > 0 ? `gab es ${d} Punkte dazu` : `gab es ${-d} Minuspunkte`), end: (v: string) => `Jetzt hat das Team ${v}.`, q: "Punktestand am Anfang", lo: -40, hi: 40 },
    { ctx: "tauchen", unit: "m", say: (d: number) => (d > 0 ? `stieg die Taucherin um ${d} m auf` : `tauchte sie ${-d} m tiefer`), end: (v: string) => `Jetzt ist sie bei ${v}.`, q: "Tiefe am Anfang", lo: -35, hi: -3 },
  ]);
  const { s, d1, d2 } = retry(() => {
    const s = randInt(rng, c.lo, c.hi);
    const d1 = intNot(rng, -15, 15, [0, -1, 1]);
    const d2 = intNot(rng, -15, 15, [0, -1, 1, d1, -d1]);
    const e = s + d1 + d2;
    if (s === 0 || e === 0 || Math.sign(d1) === Math.sign(d2)) return null;
    if (c.ctx === "tauchen" && (s + d1 >= 0 || e >= 0)) return null;
    if (e < c.lo - 10 || e > c.hi + 10) return null;
    return { s, d1, d2 };
  });
  const e = s + d1 + d2;
  const endS = `${fmt(e)} ${c.unit}`;
  return {
    context: "neuer-wert: rueckwaerts " + c.ctx,
    intro: [text(`Zuerst ${c.say(d1)}, dann ${c.say(d2)}. ${c.end(endS)}`)],
    steps: [{ ...step(
      `Wie war der Wert am Anfang?`,
      [text(`${c.q}: `, sgap(s, { width: 4, unit: c.unit, mistakes: [mk(e + d1 + d2, "Rechne rückwärts: Mache jede Änderung rückgängig – aus plus wird minus und umgekehrt."), mk(e, "Das ist der Wert am Ende.")] }))],
      `Der Endwert beträgt ${endS}, zuletzt ${c.say(d2)}. Was machst du rückwärts?`,
      `Rückwärts: ${fmt(e)} →(${fmtS(-d2)})→ ${fmt(e - d2)} →(${fmtS(-d1)})→ ${fmt(s)} | Probe: ${fmt(s)} →(${fmtS(d1)})→ ${fmt(s + d1)} →(${fmtS(d2)})→ ${fmt(e)}`,
    ), hintRetry: `Rückwärts: ${fmt(e)} ${-d2 >= 0 ? "+" : "−"} ${Math.abs(d2)} = ${fmt(e - d2)}. Mache dann noch die erste Änderung rückgängig.` }],
  };
}

// zustand-zahlengerade -------------------------------------------------------------------

function zahlengeradeVerschieben(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const line: NumberLineSpec = { start: -3, end: 3, step: 0.25, labelEvery: 1 };
    const { a, s1, s2 } = retry(() => {
      const a = randInt(rng, -10, 10);
      const s1 = intNot(rng, -11, 11, [0, 4, -4, 8, -8]);
      const s2 = intNot(rng, -11, 11, [0]);
      const r = a + s1 + s2;
      if (Math.sign(s1) === Math.sign(s2) || Math.abs(a + s1) > 12 || Math.abs(r) > 11 || r === a || r % 4 === 0 || a % 4 === 0) return null;
      return { a, s1, s2 };
    });
    const q = (k: number) => fr(k, 4);
    const r = a + s1 + s2;
    const shiftT = (k: number): Inline[] => join([frInline(q(Math.abs(k))), ` nach ${k > 0 ? "rechts" : "links"}`]);
    const asGap = coin(rng, 0.4);
    const dir1 = s1 > 0 ? "rechts" : "links";
    const dir2 = s2 > 0 ? "rechts" : "links";
    const base = step(
      asGap ? "Verschiebe A zweimal nacheinander. Welche Zahl gehört zum Bildpunkt A″?" : "Verschiebe A zweimal nacheinander. Setze den Bildpunkt A″.",
      [
        text("A = ", frInline(q(a))),
        text("1. Verschiebung: ", shiftT(s1)),
        text("2. Verschiebung: ", shiftT(s2)),
        { t: "numberline", line, marks: [{ value: a / 4, label: "A" }], ...(asGap ? {} : { point: { gap: "point" as const, answer: r / 4, tolerance: 0 } }) },
        ...(asGap ? [text("A″ = ", frGap(q(r)))] : []),
      ],
      `A liegt bei ${frText(q(a))}. Die erste Verschiebung ist ${frText(q(Math.abs(s1)))} nach ${dir1}: Wie viele Viertel sind das?`,
      `${frText(q(a))} → ${frText(q(a + s1))} → ${frText(q(r))}`,
    );
    return {
      steps: [{ ...base, hintRetry: `A liegt bei ${frText(q(a))}. ${frText(q(Math.abs(s1)))} nach ${dir1} ergibt ${frText(q(a + s1))}.`, worked: [
        { title: "Verschiebungen deuten", text: `A liegt bei ${frText(q(a))}. Die erste Verschiebung geht ${frText(q(Math.abs(s1)))} nach ${dir1}, die zweite ${frText(q(Math.abs(s2)))} nach ${dir2}.` },
        { title: "Zwischenschritt A′ ablesen", text: `Nach der ersten Verschiebung liegt A′ bei ${frText(q(a + s1))}.`, show: [{ t: "numberline", line, marks: [{ value: a / 4, label: "A" }, { value: (a + s1) / 4, label: "A′" }], arrows: [{ from: a / 4, to: (a + s1) / 4, label: `${frText(q(Math.abs(s1)))} nach ${dir1}` }] }] },
        { title: "Bildpunkt A″ ablesen", text: `Von A′ aus geht es ${frText(q(Math.abs(s2)))} nach ${dir2}; damit liegt A″ bei ${frText(q(r))}.`, show: [{ t: "numberline", line, marks: [{ value: (a + s1) / 4, label: "A′" }, { value: r / 4, label: "A″" }], arrows: [{ from: (a + s1) / 4, to: r / 4, label: `${frText(q(Math.abs(s2)))} nach ${dir2}` }] }] },
      ] }],
    };
  }
  const lines: NumberLineSpec[] = level === 1
    ? [{ start: -10, end: 10, step: 1, labelEvery: 5 }, { start: -12, end: 12, step: 1, labelEvery: 4 }, { start: -8, end: 8, step: 1, labelEvery: 2 }]
    : [{ start: -3, end: 3, step: 0.5, labelEvery: 1 }, { start: -2, end: 2, step: 0.2, labelEvery: 1 }, { start: -1, end: 1, step: 0.1, labelEvery: 0.5 }, { start: -5, end: 5, step: 0.5, labelEvery: 1 }];
  const line = pick(rng, lines);
  const n = ticksOf(line);
  const { ka, ks } = retry(() => {
    const ka = randInt(rng, 1, n - 1);
    const ks = intNot(rng, -n + 1, n - 1, [0, 1, -1]);
    const kr = ka + ks;
    if (kr < 0 || kr > n) return null;
    const a = tickVal(line, ka);
    const r = tickVal(line, kr);
    if (a === 0 || r === 0 || Math.sign(a) === Math.sign(r)) return null; // über die Null
    if (level === 2 && (Number.isInteger(a) && Number.isInteger(r))) return null;
    return { ka, ks };
  });
  const a = tickVal(line, ka);
  const r = tickVal(line, ka + ks);
  const shift = r3(Math.abs(ks) * line.step);
  const dir = ks > 0 ? "rechts" : "links";
  const asGap = coin(rng, 0.35);
  const base = step(
    `Verschiebe den Punkt A um ${fmt(shift)} nach ${dir}. ${asGap ? "Welche Zahl gehört zum Bildpunkt A′?" : "Setze den Bildpunkt A′."}`,
    asGap
      ? [{ t: "numberline", line, marks: [{ value: a, label: "A" }] }, text("A′ = ", sgap(r, { width: 5, mistakes: [mk(r3(a - (r - a)), `Nach ${dir} heißt: ${ks > 0 ? "größer" : "kleiner"} werden.`)] }))]
      : [{ t: "numberline", line, marks: [{ value: a, label: "A" }], point: { gap: "point", answer: r, tolerance: 0 } }],
    `A liegt bei ${fmt(a)}. Gehe ${fmt(shift)} ${shift === 1 ? "Einheit" : "Einheiten"} nach ${dir}: Zähle zuerst bis 0 und dann die restlichen Schritte.`,
    `A = ${fmt(a)}; ${fmt(shift)} nach ${dir} sind ${Math.abs(ks)} Schritte → A′ = ${fmt(r)}`,
  );
  return {
    steps: [{ ...base, worked: [
      { title: "Verschiebung deuten", text: `A liegt bei ${fmt(a)}. ${fmt(shift)} nach ${dir} sind ${Math.abs(ks)} Schritte.` },
      { title: "Bildpunkt ablesen", text: `Von A aus ${Math.abs(ks)} Schritte nach ${dir}: Der Bildpunkt A′ liegt bei ${fmt(r)}.`, show: [{ t: "numberline", line, marks: [{ value: a, label: "A" }, { value: r, label: "A′" }], arrows: [{ from: a, to: r, label: `${fmt(shift)} nach ${dir}` }] }] },
    ] }],
  };
}

// zustand-unterschied ----------------------------------------------------------------------

const TEMP_PAIRS: { ctx: string; say: (a: string, b: string) => string; a: [number, number]; b: [number, number]; na: string; nb: string }[] = [
  { ctx: "staedte", say: (a, b) => `Am Morgen: in Moskau ${a}, in Rom ${b}.`, a: [-20, -3], b: [2, 15], na: "M", nb: "R" },
  { ctx: "staedte2", say: (a, b) => `Am Morgen: in Oslo ${a}, in Madrid ${b}.`, a: [-15, -2], b: [3, 18], na: "O", nb: "M" },
  { ctx: "gipfel", say: (a, b) => `Auf der Zugspitze sind es ${a}, im Tal in Garmisch ${b}.`, a: [-15, -2], b: [1, 12], na: "Z", nb: "G" },
  { ctx: "kueche", say: (a, b) => `Im Gefrierschrank sind es ${a}, in der Küche ${b}.`, a: [-24, -16], b: [18, 24], na: "G", nb: "K" },
  { ctx: "iglu", say: (a, b) => `Draußen sind es ${a}, im Iglu ${b}.`, a: [-25, -8], b: [1, 5], na: "D", nb: "I" },
  { ctx: "tagnacht", say: (a, b) => `In einer Winternacht im Harz: nachts ${a}, mittags ${b}.`, a: [-12, -1], b: [1, 9], na: "N", nb: "M" },
];

const HEIGHT_PAIRS: { ctx: string; say: string; a: number; b: number; q: string }[] = [
  { ctx: "baikal", say: "Der Wasserspiegel des Baikalsees liegt etwa 455 m über dem Meeresspiegel. Der tiefste Punkt des Seebodens liegt etwa 1187 m unter dem Meeresspiegel.", a: 455, b: -1187, q: "Wie tief ist der Baikalsee an dieser Stelle?" },
  { ctx: "whitney", say: "In den USA liegt der Gipfel des Mount Whitney 4421 m über dem Meeresspiegel. Der tiefste Punkt im Death Valley liegt 86 m unter dem Meeresspiegel.", a: 4421, b: -86, q: "Wie groß ist der Höhenunterschied?" },
  { ctx: "totesmeer", say: "Der Wasserspiegel des Toten Meeres liegt etwa 430 m unter dem Meeresspiegel. Der tiefste Punkt des Seebodens liegt etwa 730 m unter dem Meeresspiegel.", a: -430, b: -730, q: "Wie tief ist das Tote Meer an dieser Stelle?" },
  { ctx: "ostsee", say: "Der Brocken ist 1141 m hoch. Die tiefste Stelle der Ostsee liegt etwa 459 m unter dem Meeresspiegel.", a: 1141, b: -459, q: "Wie groß ist der Höhenunterschied?" },
  { ctx: "marianen", say: "Der Mount Everest ist 8849 m hoch. Die tiefste Stelle des Marianengrabens liegt etwa 10 935 m unter dem Meeresspiegel.", a: 8849, b: -10935, q: "Wie groß ist der Höhenunterschied?" },
  { ctx: "nordsee", say: "Die Zugspitze ist 2962 m hoch. Die tiefste Stelle der Nordsee (Norwegische Rinne) liegt etwa 725 m unter dem Meeresspiegel.", a: 2962, b: -725, q: "Wie groß ist der Höhenunterschied?" },
  { ctx: "mittelmeer", say: "Der Mont Blanc ist etwa 4806 m hoch. Die tiefste Stelle des Mittelmeers liegt etwa 5267 m unter dem Meeresspiegel.", a: 4806, b: -5267, q: "Wie groß ist der Höhenunterschied?" },
  { ctx: "bodensee", say: "Der Wasserspiegel des Bodensees liegt etwa 395 m über dem Meeresspiegel. Der tiefste Punkt des Seebodens liegt etwa 144 m über dem Meeresspiegel.", a: 395, b: 144, q: "Wie tief ist der Bodensee an dieser Stelle?" },
  { ctx: "tiefpunkte", say: "Der tiefste Punkt im Death Valley liegt 86 m unter dem Meeresspiegel, das Ufer des Toten Meeres etwa 430 m unter dem Meeresspiegel.", a: -86, b: -430, q: "Wie groß ist der Höhenunterschied?" },
];

/** Jahreszahlen: negativ = v. Chr. (es gibt kein Jahr 0) */
const HISTORY: { say: string; from: number; to: number }[] = [
  { say: "Kleopatra wurde 69 v. Chr. geboren und starb 30 v. Chr.", from: -69, to: -30 },
  { say: "Cicero wurde 106 v. Chr. geboren und starb 43 v. Chr.", from: -106, to: -43 },
  { say: "Julius Caesar wurde 100 v. Chr. geboren und starb 44 v. Chr.", from: -100, to: -44 },
  { say: "Sokrates wurde 469 v. Chr. geboren und starb 399 v. Chr.", from: -469, to: -399 },
  { say: "Aristoteles wurde 384 v. Chr. geboren und starb 322 v. Chr.", from: -384, to: -322 },
  { say: "Archimedes wurde 287 v. Chr. geboren und starb 212 v. Chr.", from: -287, to: -212 },
  { say: "Hannibal wurde 247 v. Chr. geboren und starb 183 v. Chr.", from: -247, to: -183 },
  { say: "Kaiser Augustus wurde 63 v. Chr. geboren und starb 14 n. Chr.", from: -63, to: 14 },
  { say: "Julius Caesar starb 44 v. Chr. Die Varusschlacht fand 9 n. Chr. statt.", from: -44, to: 9 },
  { say: "Rom wurde der Sage nach 753 v. Chr. gegründet. Das Weströmische Reich endete 476 n. Chr.", from: -753, to: 476 },
  { say: "Die Stadt Athen wurde um 508 v. Chr. zur Demokratie. Die Römer eroberten Griechenland 146 v. Chr.", from: -508, to: -146 },
];

const RECORDS: { say: string; a: number; b: number; ctx: string }[] = [
  { ctx: "rekord-welt", say: "Die tiefste je gemessene Lufttemperatur: −89,2 °C (Station Wostok, Antarktis). Die höchste: 56,7 °C (Death Valley, USA).", a: -892, b: 567 },
  { ctx: "rekord-de", say: "Rekorde in Deutschland: −37,8 °C in Hüll (Bayern, 1929) und 41,2 °C in Duisburg und Tönisvorst (Nordrhein-Westfalen, 2019).", a: -378, b: 412 },
];

/**
 * Querschnitt Gipfel – Meeresspiegel – tiefste Meeresstelle (F056), Höhe und Tiefe maßstäblich zueinander; der gesuchte
 * Abstand nur als „?“. Nur für Berg und Meer (Death Valley und Seen haben kein Meerwasser darüber).
 */
const RELIEF_NAMES: Record<string, [string, string]> = {
  ostsee: ["Brocken", "Ostsee"], marianen: ["Mount Everest", "Marianengraben"], nordsee: ["Zugspitze", "Norwegische Rinne"], mittelmeer: ["Mont Blanc", "Mittelmeer"],
};
function reliefFor(ctx: string, a: number, b: number, solved = false): Content[] {
  const n = RELIEF_NAMES[ctx];
  if (!n || a <= 0 || b >= 0) return [];
  return [keyless(relief({ zero: "Meeresspiegel", peak: { name: n[0], value: a, label: `${fmt(a)} m` }, deep: { name: n[1], value: -b, label: `${fmt(-b)} m` }, gap: solved ? `${fmt(a - b)} m` : "?" }))];
}

function unterschied(level: Level, rng: Rng): Draft {
  const U = "Ein Unterschied ist ein Abstand – er ist immer positiv.";
  if (level === 1) {
    const c = pick(rng, TEMP_PAIRS);
    const a = randInt(rng, c.a[0], c.a[1]);
    const b = randInt(rng, c.b[0], c.b[1]);
    const d = b - a;
    const line: NumberLineSpec = Math.max(-a, b) <= 15 ? { start: -15, end: 15, step: 1, labelEvery: 5 } : { start: -25, end: 25, step: 1, labelEvery: 5 };
    return {
      context: "unterschied: " + c.ctx,
      intro: [text(c.say(`${fmt(a)} °C`, `${fmt(b)} °C`)), { t: "numberline", line, marks: [{ value: a, label: c.na }, { value: b, label: c.nb }] }],
      steps: [
        step(
          "Wie weit ist jede Temperatur von 0 °C entfernt?",
          [text(`von ${fmt(a)} °C bis 0 °C: `, sgap(-a, { unit: "Grad", mistakes: [mk(a, U)] })), text(`von 0 °C bis ${fmt(b)} °C: `, sgap(b, { unit: "Grad", mistakes: [mk(-b, U)] }))],
          `Suche ${fmt(a)} °C und ${fmt(b)} °C auf der Zahlengeraden und zähle jeweils die Schritte bis 0 °C.`,
          `${-a} Grad und ${b} Grad`,
        ),
        { ...step(
          "Wie groß ist der Temperaturunterschied?",
          [text("Unterschied: ", sgap(d, { unit: "Grad", mistakes: [mk(b + a, "Die Temperaturen liegen auf verschiedenen Seiten der Null – addiere die beiden Abstände."), mk(Math.abs(a + b), "Die Temperaturen liegen auf verschiedenen Seiten der Null – addiere die beiden Abstände."), mk(-d, U)] }))],
          `Zähle zuerst von ${fmt(a)} °C bis 0 °C und dann von 0 °C bis ${fmt(b)} °C. Addiere die beiden Anzahlen.`,
          `${-a} Grad + ${b} Grad = ${d} Grad`,
        ), hintRetry: `Die beiden Abstände stehen schon fest: ${-a} Grad bis 0 und ${b} Grad ab 0. Addiere sie.` },
      ],
    };
  }
  if (level === 2) {
    if (coin(rng, 0.35)) {
      const c = pick(rng, HEIGHT_PAIRS);
      const d = Math.abs(c.a - c.b);
      const cross = Math.sign(c.a) !== Math.sign(c.b);
      return {
        context: "unterschied: " + c.ctx,
        intro: [text(c.say), ...reliefFor(c.ctx, c.a, c.b)],
        steps: [((st: Step): Step => {
          const show = reliefFor(c.ctx, c.a, c.b, true);
          return show.length ? { ...st, worked: [{ title: "Abstände zur Null addieren", text: "Der Gipfel liegt über, die tiefste Stelle unter dem Meeresspiegel – der Weg geht über die Null.", calc: [st.explanation], show }] } : st;
        })({ ...step(
          c.q,
          [text("Unterschied: ", sgap(d, { width: 5, unit: "m", mistakes: [mk(Math.abs(Math.abs(c.a) - Math.abs(c.b)), "Die beiden Höhen liegen auf verschiedenen Seiten des Meeresspiegels – addiere die Abstände zur Null."), mk(Math.abs(c.a) + Math.abs(c.b), "Beide Werte liegen auf derselben Seite der Null – der Unterschied ist die Differenz der Abstände, nicht die Summe.")] }))],
          cross ? `Nimm ${fmt(c.a)} m und ${fmt(c.b)} m: Wie weit ist jeder Wert vom Meeresspiegel entfernt?` : `Vergleiche ${fmt(c.a)} m und ${fmt(c.b)} m: Welcher Wert liegt näher am Meeresspiegel?`,
          cross ? `${fmt(Math.abs(c.a))} m + ${fmt(Math.abs(c.b))} m = ${fmt(d)} m` : `${fmt(Math.max(Math.abs(c.a), Math.abs(c.b)))} m − ${fmt(Math.min(Math.abs(c.a), Math.abs(c.b)))} m = ${fmt(d)} m`,
        ), hintRetry: `Bei ${fmt(c.a)} m sind es ${fmt(Math.abs(c.a))} m bis zum Meeresspiegel, bei ${fmt(c.b)} m ${fmt(Math.abs(c.b))} m. ${cross ? "Addiere dann die beiden Abstände." : "Ziehe dann den kleineren Abstand vom größeren ab."}` })],
      };
    }
    const kind = pick(rng, ["taucher", "uboot", "hoehle"]);
    let a: number;
    let b: number;
    let say: string;
    if (kind === "taucher") {
      a = -randInt(rng, 3, 25);
      b = randInt(rng, 10, 45);
      say = `Eine Taucherin ist ${-a} m unter der Wasseroberfläche. Über ihr fliegt ein Seeadler in ${b} m Höhe.`;
    } else if (kind === "uboot") {
      a = -randInt(rng, 4, 30) * 10;
      b = -randInt(rng, 2, 25) * 10;
      if (a === b) b -= 10;
      say = `Ein Forschungs-U-Boot ist bei ${fmt(a)} m, ein zweites bei ${fmt(b)} m (bezogen auf den Meeresspiegel).`;
    } else {
      a = randInt(rng, 25, 60) * 10;
      b = -randInt(rng, 3, 25) * 10;
      say = `Der Eingang eines Bergwerks im Harz liegt ${a} m über dem Meeresspiegel. Die tiefste Sohle liegt ${-b} m unter dem Meeresspiegel.`;
    }
    const d = Math.abs(a - b);
    const cross = Math.sign(a) !== Math.sign(b);
    return {
      context: "unterschied: " + kind,
      intro: [text(say)],
      steps: [{ ...step(
        "Wie groß ist der Höhenunterschied?",
        [text("Unterschied: ", sgap(d, { width: 5, unit: "m", mistakes: [mk(Math.abs(Math.abs(a) - Math.abs(b)), cross ? "Die Höhen liegen auf verschiedenen Seiten der Null – addiere die Abstände zur Null." : "Richtig gedacht? Prüfe die Rechnung noch einmal."), mk(Math.abs(a) + Math.abs(b), "Beide Höhen liegen unter der Null – der Unterschied ist die Differenz der Abstände.")] }))],
        `Bei ${fmt(a)} m und ${fmt(b)} m: Wie weit ist jeder Wert von der Null entfernt?`,
        cross ? `${fmt(Math.abs(a))} m + ${fmt(Math.abs(b))} m = ${fmt(d)} m` : `${fmt(Math.max(-a, -b))} m − ${fmt(Math.min(-a, -b))} m = ${fmt(d)} m`,
      ), hintRetry: cross
        ? `Bei ${fmt(a)} m sind es ${fmt(Math.abs(a))} m bis zur Null, bei ${fmt(b)} m ${fmt(Math.abs(b))} m. Addiere dann die beiden Wege.`
        : `Beide Werte liegen unter der Null, ${fmt(Math.abs(a) < Math.abs(b) ? a : b)} m liegt näher an der Null als ${fmt(Math.abs(a) < Math.abs(b) ? b : a)} m. Rechne dann den größeren Abstand minus den kleineren.` }],
    };
  }
  const kind = pick(rng, ["history", "history", "history", "record", "random", "random", "random", "random"]);
  if (kind === "history") {
    const h = pick(rng, HISTORY);
    const cross = h.from < 0 && h.to > 0;
    const d = cross ? h.to - h.from - 1 : h.to - h.from;
    const yr = (y: number) => (y < 0 ? `${-y} v. Chr.` : `${y} n. Chr.`);
    return {
      context: "unterschied: geschichte",
      intro: [text(h.say)],
      steps: [{ ...step(
        `Wie viele Jahre liegen zwischen ${yr(h.from)} und ${yr(h.to)}?${cross ? " Achtung: Es gibt kein Jahr 0 – auf 1 v. Chr. folgt direkt 1 n. Chr." : ""}`,
        [text("Zeitspanne: ", sgap(d, { unit: "Jahre", mistakes: cross
          ? [mk(h.to - h.from, "Fast: Es gibt kein Jahr 0 – ziehe noch 1 ab."), mk(Math.abs(-h.from - h.to), "Die Jahre liegen auf verschiedenen Seiten von Christi Geburt – addiere die beiden Abstände.")]
          : [mk(-h.from - h.to, "Beide Jahre liegen vor Christi Geburt – auf der Zeitleiste also auf derselben Seite der Null.")] }))],
        cross ? `Zähle von ${-h.from} v. Chr. bis zur Zeitenwende und von dort bis ${h.to} n. Chr.` : `Vergleiche ${-h.from} v. Chr. und ${-h.to} v. Chr.: Welches Jahr liegt früher?`,
        cross ? `${-h.from} + ${h.to} = ${h.to - h.from}, ohne Jahr 0 also ${d} Jahre` : `Von ${fmt(h.from)} bis ${fmt(h.to)}: ${-h.from} − ${-h.to} = ${d} Jahre`,
      ), hintRetry: cross
        ? `Von ${-h.from} v. Chr. bis zur Zeitenwende sind es ${-h.from} Jahre, von dort bis ${h.to} n. Chr. ${h.to} Jahre. Addiere dann die beiden Zeitspannen.`
        : `Das frühere Jahr liegt ${-h.from} Jahre vor der Zeitenwende, das spätere ${-h.to} Jahre. Vergleiche dann die beiden Abstände.` }],
    };
  }
  let a: number;
  let b: number;
  let say: string;
  let ctx: string;
  if (kind === "record") {
    const r = pick(rng, RECORDS);
    a = r.a; b = r.b; say = r.say; ctx = r.ctx;
  } else {
    const pl = pick(rng, [
      { p: ["Jakutsk (Sibirien)", "Kairo"], a: [300, 450], b: [120, 220] }, { p: ["Anchorage (Alaska)", "Rio de Janeiro"], a: [20, 120], b: [230, 320] },
      { p: ["Oslo", "Kapstadt"], a: [11, 99], b: [180, 280] }, { p: ["Nuuk (Grönland)", "Sydney"], a: [40, 140], b: [190, 290] },
      { p: ["Murmansk", "Lissabon"], a: [50, 160], b: [80, 160] }, { p: ["Moskau", "Athen"], a: [30, 150], b: [60, 150] },
    ]);
    const places = pl.p;
    a = -randInt(rng, pl.a[0], pl.a[1]);
    b = randInt(rng, pl.b[0], pl.b[1]);
    if (a % 10 === 0) a -= 3;
    if (b % 10 === 0) b += 3;
    say = `Im Januar wurden gemessen: ${places[0]} ${decS(a, 1)} °C, ${places[1]} ${decS(b, 1)} °C.`;
    ctx = "temperatur-komma";
  }
  const d = b - a;
  return {
    context: "unterschied: " + ctx,
    intro: [text(say)],
    steps: [{ ...step(
      "Wie groß ist der Temperaturunterschied?",
      [text("Unterschied: ", (() => {
        // Dezimal-Fehlerwert (z. B. 3,4) direkt anhängen: sgap verwirft ihn bei ganzzahliger Lösung, ohne decimal-Flag (Key) zu ändern
        const gap = sgap(cv(d * 10), { width: 5, unit: "Grad", mistakes: [mk(-cv(d * 10), U)] });
        gap.mistakes = [mk(cv(Math.abs(b + a) * 10), "Die Temperaturen liegen auf verschiedenen Seiten der Null – addiere die beiden Abstände zur Null."), ...(gap.mistakes ?? [])].filter((m) => Math.abs(m.value - cv(d * 10)) > 1e-9);
        return gap;
      })())],
      `Nimm ${decS(a, 1)} °C und ${decS(b, 1)} °C: Welche liegt unter, welche über 0 °C?`,
      `${decS(-a, 1)} Grad + ${decS(b, 1)} Grad = ${decS(d, 1)} Grad`,
    ), hintRetry: `${decS(a, 1)} °C liegt ${decS(-a, 1)} Grad unter 0, ${decS(b, 1)} °C liegt ${decS(b, 1)} Grad über 0. Addiere dann beide Abstände.` }],
  };
}

// zustand-kontoauszug ---------------------------------------------------------------------

const KONTO: { ctx: string; intro: string; neg: boolean; plus: [string, number, number][]; minus: [string, number, number][] }[] = [
  { ctx: "taschengeld", neg: false, intro: "Emils Jugendkonto im Mai:", plus: [["Taschengeld", 20, 40], ["Geld von Oma", 10, 50], ["Rasenmähen beim Nachbarn", 10, 25]], minus: [["Kinokarte", 8, 12], ["Handyguthaben", 10, 20], ["Sportschuhe", 45, 80], ["Buch", 9, 16]] },
  { ctx: "klassenkasse", neg: false, intro: "Das Konto der Klassenkasse der 7b:", plus: [["Einzahlung Eltern", 60, 120], ["Kuchenverkauf", 30, 90]], minus: [["Busfahrt Museum", 60, 110], ["Eintritt Zoo", 40, 90], ["Bastelmaterial", 12, 30]] },
  { ctx: "schuelerfirma", neg: false, intro: "Das Konto der Schülerfirma „Pausensnack“:", plus: [["Verkauf Montag", 30, 70], ["Verkauf Dienstag", 25, 60]], minus: [["Einkauf Obst", 20, 45], ["Einkauf Brötchen", 30, 60], ["neue Kasse", 40, 70]] },
  { ctx: "verein", neg: true, intro: "Das Girokonto eines Fußballvereins:", plus: [["Spende Bäckerei", 50, 150], ["Mitgliedsbeiträge", 80, 160]], minus: [["neue Bälle", 60, 120], ["Trikots waschen", 20, 40], ["Fahrt zum Turnier", 70, 140]] },
  { ctx: "girokonto", neg: true, intro: "Auszug aus Lenas Girokonto:", plus: [["Gehalt Ferienjob", 150, 300], ["Rückzahlung von Tom", 10, 30]], minus: [["Fahrradreparatur", 40, 90], ["Konzertkarte", 35, 70], ["Monatskarte Bus", 30, 50]] },
  { ctx: "student", neg: true, intro: "Auszug aus Janniks Girokonto (Student in Göttingen):", plus: [["Nebenjob Café", 150, 320], ["Geld von den Eltern", 100, 250]], minus: [["Miete WG-Zimmer", 280, 390], ["Laptop-Reparatur", 90, 180], ["Semesterbeitrag", 150, 250]] },
  { ctx: "familie", neg: true, intro: "Auszug aus dem Girokonto von Familie Brandt:", plus: [["Gehalt", 900, 1800], ["Kindergeld", 255, 255]], minus: [["Miete", 700, 1100], ["Stromrechnung", 80, 160], ["Autoreparatur", 300, 700], ["Wocheneinkauf", 120, 220]] },
  { ctx: "eisdiele", neg: true, intro: "Das Geschäftskonto einer kleinen Eisdiele:", plus: [["Einnahmen Wochenende", 300, 700], ["Einnahmen Mittwoch", 80, 200]], minus: [["Lieferung Milch und Sahne", 150, 350], ["Miete Laden", 500, 900], ["Reparatur Kühltheke", 200, 450]] },
];

function kontoauszug(level: Level, rng: Rng): Draft {
  const k = pick(rng, level === 1 ? KONTO : KONTO.filter((x) => x.neg));
  const cents = level === 1 ? (lo: number, hi: number) => randInt(rng, lo, hi) * 100 : (lo: number, hi: number) => randInt(rng, lo * 20, hi * 20) * 5;
  const plan = retry(() => {
    const n = 3;
    const start = level === 1 ? randInt(rng, 3, 12) * 10 * 100 : cents(10, 60);
    const books: { what: string; c: number }[] = [];
    const usedNames = new Set<string>();
    for (let i = 0; i < n; i++) {
      const list = coin(rng, 0.4) ? k.plus : k.minus;
      const [what, lo, hi] = pick(rng, list);
      if (usedNames.has(what)) return null;
      usedNames.add(what);
      books.push({ what, c: (list === k.plus ? 1 : -1) * cents(lo, hi) });
    }
    const bal = [start];
    books.forEach((b, i) => bal.push(bal[i] + b.c));
    if (!books.some((b) => b.c > 0) || !books.some((b) => b.c < 0)) return null;
    if (level === 1 && bal.some((x) => x < 0)) return null;
    if (level >= 2 && !bal.some((x) => x < 0)) return null;
    if (bal.some((x) => x === 0)) return null;
    return { start, books, bal };
  });
  const { books, bal } = plan;
  const head = ["Buchung", "Betrag", "Kontostand"];
  const euroL1 = (c: number, sign = false) => {
    const s = `${fmt(Math.abs(c) / 100)} €`;
    return c < 0 ? "−" + s : sign && c > 0 ? "+" + s : s;
  };
  const showEuro = level === 1 ? euroL1 : euro;
  if (level < 3) {
    return {
      context: "konto: " + k.ctx,
      intro: [text(k.intro)],
      steps: [{ ...step(
        "Trage die Kontostände ein.",
        [table(head, [
          ["alter Kontostand", "", showEuro(bal[0])],
          ...books.map((b, i) => [b.what, showEuro(b.c, true), sgap(cv(bal[i + 1]), { width: 6, unit: "€", decimal: level > 1 ? true : undefined, mistakes: [mk(cv(bal[i] - b.c), b.c > 0 ? "Eine Gutschrift (+) erhöht den Kontostand." : "Eine Abbuchung (−) verringert den Kontostand."), ...(bal[i] > 0 && bal[i + 1] < 0 ? [mk(-cv(bal[i + 1]), "Das Konto rutscht ins Minus: Der neue Kontostand ist negativ.")] : [])] })]),
        ])],
        `Erste Buchung „${books[0].what}“: ${showEuro(books[0].c, true)}. Rechnest du plus oder minus?`,
        books.map((b, i) => `${showEuro(bal[i])} ${b.c > 0 ? "+" : "−"} ${showEuro(Math.abs(b.c))} = ${showEuro(bal[i + 1])}`).join(" | "),
      ), hintRetry: `Erste Buchung „${books[0].what}“: ${showEuro(bal[0])} ${books[0].c > 0 ? "+" : "−"} ${showEuro(Math.abs(books[0].c))}. Rechne dann den neuen Stand aus.` }],
    };
  }
  // Stufe 3: fehlerhafte Rechnung – der erste Fehler kann in jeder Zeile stecken
  const i0 = randInt(rng, 1, books.length);
  const errKind = bal[i0] < 0 && coin(rng) ? "abs" : "sign";
  const wrong = [...bal];
  wrong[i0] = errKind === "abs" ? -bal[i0] : bal[i0 - 1] - books[i0 - 1].c;
  for (let i = i0 + 1; i < wrong.length; i++) wrong[i] = wrong[i - 1] + books[i - 1].c;
  const name = pick(rng, NAMES7);
  const options = books.map((b) => b.what);
  const rowOp = (j: number) => `${euro(bal[j])} ${books[j].c > 0 ? "+" : "−"} ${euro(Math.abs(books[j].c))} = ${euro(bal[j + 1])}`;
  const rowMistakes = options.flatMap((_, j) => {
    if (j === i0 - 1) return [];
    return [{ option: j, message: j < i0 - 1
      ? `Bis hierhin stimmt die Rechnung: ${rowOp(j)}.`
      : `Ab hier wird nur der Fehler aus Zeile ${i0} weitergereicht – der erste Fehler steckt davor.` }];
  });
  const firstRow = `${euro(bal[0])} ${books[0].c > 0 ? "+" : "−"} ${euro(Math.abs(books[0].c))} = ${euro(bal[1])}`;
  return {
    context: "konto: fehler " + k.ctx,
    intro: [text(`${k.intro.replace(/:$/, "")}. ${name} hat die Kontostände ausgerechnet:`), table(head, [["alter Kontostand", "", euro(bal[0])], ...books.map((b, i) => [b.what, euro(b.c, true), euro(wrong[i + 1])])])],
    steps: [
      { ...step(
        "In welcher Zeile steckt der erste Fehler?",
        [{ t: "choice", options, answer: [i0 - 1], mistakes: rowMistakes }],
        `Prüfe „${books[0].what}“: ${euro(bal[0])} ${books[0].c > 0 ? "+" : "−"} ${euro(Math.abs(books[0].c))} ergibt das ${euro(wrong[1])}?`,
        `${euro(bal[i0 - 1])} ${books[i0 - 1].c > 0 ? "+" : "−"} ${euro(Math.abs(books[i0 - 1].c))} = ${euro(bal[i0])}, nicht ${euro(wrong[i0])}.`,
      ), hintRetry: i0 === 1
        ? `Rechne „${books[0].what}“ selbst nach: ${firstRow}. Vergleiche das Ergebnis mit der Tabelle.`
        : `Rechne „${books[0].what}“ selbst nach: ${firstRow}. Das stimmt mit der Tabelle überein, prüfe dann Zeile 2.` },
      { ...step(
        `Berichtige nur ${name}s Zeile ${i0 + 1}. Die anderen Zeilen bleiben stehen.`,
        [table(head, [["alter Kontostand", "", euro(bal[0])], ...books.map((b, i) => {
          const j = i + 1;
          return [b.what, euro(b.c, true), j < i0
            ? euro(wrong[j])
            : j === i0
              ? [sgap(cv(bal[j]), { width: 6, unit: "€", decimal: true, mistakes: [mk(cv(wrong[j]), errKind === "abs" ? `${name} hat das Minuszeichen vergessen: Das Konto ist hier im Minus.` : `${name} hat ${b.c < 0 ? "addiert statt abgezogen" : "abgezogen statt addiert"}.`)] })]
              : euro(wrong[j])];
        })])],
        books[i0 - 1].c < 0 ? `Zu ${euro(bal[i0 - 1])} kommt eine Abbuchung von ${euro(Math.abs(books[i0 - 1].c))}. Rechnest du plus oder minus?` : `Zu ${euro(bal[i0 - 1])} kommt ${euro(books[i0 - 1].c)} dazu. Wie hoch ist der neue Stand?`,
        `${rowOp(i0 - 1)}, nicht ${euro(wrong[i0])} (Zeile ${i0 + 1}: ${books[i0 - 1].what}).`,
      ), hintRetry: `Bei ${euro(bal[i0 - 1])} und ${books[i0 - 1].c < 0 ? "einer Abbuchung" : "einer Gutschrift"} von ${euro(Math.abs(books[i0 - 1].c))} rechnest du ${books[i0 - 1].c < 0 ? "minus" : "plus"}. Trage dann den neuen Stand ein.` },
    ],
  };
}

// ===========================================================================

export const f7RationaleZahlenBlocks: BlockDef[] = [
  block("rat-vorzeichen-kontext", ALL, vorzeichenKontext),
  block("rat-zahlengerade-ablesen", ALL, zahlengeradeAblesen),
  block("rat-zahlengerade-eintragen", ALL, zahlengeradeEintragen),
  block("rat-gegenzahl", ALL, gegenzahl),
  block("rat-zahlbereiche", ALL, zahlbereiche),
  block("rat-abstand-null", ALL, abstandNull),
  block("koord4-ablesen", ALL, koordAblesen),
  block("koord4-eintragen", ALL, koordEintragen),
  block("koord4-quadrant", ALL, koordQuadrant),
  block("koord4-spiegeln", ALL, koordSpiegeln),
  block("koord4-figur-ergaenzen", ALL, koordFigur),
  block("koord4-verschieben", ALL, koordVerschieben),
  block("rat-vergleichen", ALL, vergleichen),
  block("rat-ordnen", ALL, ordnen),
  block("rat-betrag", ALL, betrag),
  block("rat-betrag-rueckwaerts", ALL, betragRueck),
  block("rat-ziffer-einsetzen", ALL, zifferEinsetzen),
  block("rat-vergleich-fehler", ALL, vergleichFehler),
  block("zustand-aenderung-bestimmen", ALL, aenderungBestimmen),
  block("zustand-neuer-wert", ALL, neuerWert),
  block("zustand-zahlengerade", ALL, zahlengeradeVerschieben),
  block("zustand-unterschied", ALL, unterschied),
  block("zustand-kontoauszug", ALL, kontoauszug),
];
