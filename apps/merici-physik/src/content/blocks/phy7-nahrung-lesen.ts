// Physik 7, Abschnitt 1.7: nahrung-wert-lesen (Energiegehalt aus der Nährwerttabelle lesen) und nahrung-vergleichen (Lebensmittel nach Energiegehalt ordnen).
// Tabellen wie auf Verpackungen (phy7-nahrung-kit.ts), Werte je 100 g in kJ. Rein lesend und vergleichend, gerechnet wird in phy7-nahrung-rechnen.ts.
import type { BlockDef, Content, Rng } from "../types";
import { step, zahlGap } from "../physik/formatkit";
import { choiceOf, type Opt } from "./util-energie";
import { aufgabe, block, pick, sample, shuffled, type Gen } from "./phy5-kit";
import { zahlText } from "./phy7-joule-kit";
import { lebensmittelBild, verpackung } from "./phy7-nahrung-bild";
import { mitKarten } from "./phy7-joule-bild";
import { issTrinkt, kcalVon, kjText, LEBENSMITTEL, nwTabelle, portionAkk, portionKj, portionRechnung, type Lebensmittel } from "./phy7-nahrung-kit";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Name ohne Klammerzusatz („Reis (gekocht)“ → „Reis“) für Packungen */
const kurzName = (l: Lebensmittel): string => l.name.replace(/\s*\(.*?\)/g, "");
/** Bild des Lebensmittels statt der leeren Packung; der Fingerabdruck bleibt der der früheren Packungsskizze */
const bildVon = (l: Lebensmittel): Content => ({ ...lebensmittelBild(l.id, l.name), keyAs: [verpackung(l.name, undefined, tonFuer(l))] });
const tonFuer = (l: Lebensmittel): "g1" | "g2" | "g3" => (["g1", "g2", "g3"] as const)[l.id.length % 3]!;

// ---------------------------------------------------------------------------
// nahrung-wert-lesen

interface KjFehler { value: number; message: string; tag: string; code: string }

/** Zahlenlücke für den Energiegehalt in kJ mit Hinweisen auf typische Verwechslungen */
function kjGap(antwort: number, fehler: KjFehler[]) {
  const mistakes = fehler.filter((f) => f.value !== antwort && f.value > 0).filter((f, i, all) => all.findIndex((g) => g.value === f.value) === i);
  return zahlGap(antwort, { unit: "kJ", ...(mistakes.length ? { mistakes } : {}) });
}

const naehrstoffFehler = (l: Lebensmittel): KjFehler[] => [
  { value: l.fett, message: "Das sind Gramm Fett. Gesucht ist die Energie, die in kJ angegeben ist.", tag: "Fett statt Energie", code: "nahrung.fett-statt-energie" },
  { value: l.kh, message: "Das sind Gramm Kohlenhydrate. Gesucht ist die Energie, die in kJ angegeben ist.", tag: "Kohlenhydrate statt Energie", code: "nahrung.kh-statt-energie" },
  { value: l.ei, message: "Das sind Gramm Eiweiß. Gesucht ist die Energie, die in kJ angegeben ist.", tag: "Eiweiß statt Energie", code: "nahrung.eiweiss-statt-energie" },
];

function lesenEins(rng: Rng): Gen {
  const l = pick(rng, LEBENSMITTEL);
  const gap = kjGap(l.kj, naehrstoffFehler(l));
  const s = step(`Wie viel Energie steckt in 100 g ${l.name}? Lies den Wert in der Tabelle ab.`, [bildVon(l), nwTabelle(l, { mischen: rng }), { t: "text", parts: ["Energie in 100 g: ", gap] }],
    "In der Tabelle steht jede Menge in einer eigenen Zeile. Suche die Zeile, in der die Energie steht. Sie hat die Einheit kJ.",
    `Die Zeile „Energie (Brennwert)“ nennt ${kjText(l.kj)} je 100 g. Fett, Kohlenhydrate und Eiweiß sind Massen in g, keine Energie.`);
  return aufgabe(`Auf einer Verpackung steht diese Nährwerttabelle für ${l.name}.`, [s], `lesen 1 ${l.id}`);
}

function lesenZwei(rng: Rng): Gen {
  // Portion mit 100 g fällt weg: Dann stünde in beiden Spalten dieselbe Zahl, und die Spalten ließen sich nicht unterscheiden
  const l = pick(rng, LEBENSMITTEL.filter((x) => x.portion && x.portion.g !== 100));
  const g = l.portion!.g;
  const kjP = portionKj(l, g);
  const frageP = rng() < 0.6;
  const tab = nwTabelle(l, { portion: g, kcal: true, produkt: kurzName(l) });
  const antwort = frageP ? kjP : l.kj;
  const fehler: KjFehler[] = [
    { value: frageP ? l.kj : kjP, message: frageP ? "Das ist der Wert für 100 g. Gesucht ist die Spalte „je Portion“." : "Das ist der Wert für die ganze Portion. Gesucht ist die Spalte „je 100 g“.", tag: frageP ? "100 g statt Portion" : "Portion statt 100 g", code: frageP ? "nahrung.hundert-statt-portion" : "nahrung.portion-statt-hundert" },
    { value: frageP ? kcalVon(kjP) : kcalVon(l.kj), message: "Das ist die Angabe in kcal. Gesucht ist die Angabe in kJ. kcal ist eine andere, ältere Einheit, wir rechnen mit kJ.", tag: "kcal statt kJ", code: "nahrung.kcal-statt-kj" },
    { value: frageP ? kcalVon(l.kj) : kcalVon(kjP), message: "Das ist ein Wert in kcal und aus der falschen Spalte. Gesucht ist die Angabe in kJ.", tag: "kcal und falsche Spalte", code: "nahrung.kcal-falsche-spalte" },
  ];
  const gap = kjGap(antwort, fehler);
  const frage = frageP ? `Du ${issTrinkt(l)} ${portionAkk(l)} (${zahlText(g)} g). Wie viel Energie in kJ nimmst du auf?` : `Wie viel Energie in kJ steckt in 100 g ${l.name}?`;
  const s = step(frage, [bildVon(l), tab, { t: "text", parts: [frageP ? "Energie der Portion: " : "Energie in 100 g: ", gap] }],
    frageP ? "Lies in der Spalte „je Portion“ ab. In welcher Zeile steht die Angabe in kJ?" : "Lies in der Spalte „je 100 g“ ab. In welcher Zeile steht die Angabe in kJ, nicht in kcal?",
    frageP ? `Spalte „je Portion“, Zeile „Energie (Brennwert)“: ${kjText(kjP)}. Die Zeile in kcal ist eine andere Einheit.` : `Spalte „je 100 g“, Zeile „Energie (Brennwert)“: ${kjText(l.kj)}.`);
  return aufgabe(`Auf der Verpackung von ${l.name} stehen zwei Spalten und zwei Energiezeilen.`, [s], `lesen 2 ${l.id} ${frageP ? "p" : "h"}`);
}

function lesenDrei(rng: Rng): Gen {
  // Verschiedene Energiegehalte je 100 g (Orangensaft und Cola sind gleich) und Portionen ungleich 100 g, sonst fallen die Spalten zusammen
  let a: Lebensmittel, b: Lebensmittel;
  do { [a, b] = sample(rng, LEBENSMITTEL.filter((x) => x.portion && x.portion.g !== 100), 2) as [Lebensmittel, Lebensmittel]; } while (Math.max(a.kj, b.kj) / Math.min(a.kj, b.kj) < 1.3);
  const ziel = rng() < 0.5 ? a : b, anderes = ziel === a ? b : a;
  const g = ziel.portion!.g;
  const kjP = portionKj(ziel, g);
  const tabA = nwTabelle(a, { portion: a.portion!.g, kcal: true, produkt: kurzName(a) }), tabB = nwTabelle(b, { portion: b.portion!.g, kcal: true, produkt: kurzName(b) });
  const gap = kjGap(kjP, [
    { value: portionKj(anderes, anderes.portion!.g), message: "Das ist ein Wert von der anderen Packung. Prüfe die Überschrift der Tabelle.", tag: "falsche Packung", code: "nahrung.falsche-packung" },
    { value: ziel.kj, message: "Das ist der Wert für 100 g. Gesucht ist die Spalte „je Portion“.", tag: "100 g statt Portion", code: "nahrung.hundert-statt-portion" },
    { value: kcalVon(kjP), message: "Das ist die Angabe in kcal. Gesucht ist die Angabe in kJ.", tag: "kcal statt kJ", code: "nahrung.kcal-statt-kj" },
  ]);
  const s1 = step(`Du ${issTrinkt(ziel)} ${portionAkk(ziel)} (${zahlText(g)} g) von der Packung „${kurzName(ziel)}“. Wie viel Energie in kJ nimmst du auf?`, [tabA, tabB, { t: "text", parts: ["Energie der Portion: ", gap] }],
    "Suche zuerst die Tabelle mit dem richtigen Namen. Lies dort die Spalte „je Portion“ und die Zeile mit kJ ab.",
    `Packung „${kurzName(ziel)}“, Spalte „je Portion“, Zeile „Energie (Brennwert)“: ${kjText(kjP)}.`);
  const mehr = rng() < 0.5;
  const gross = a.kj > b.kj ? a : b, klein = a.kj > b.kj ? b : a;
  const opts: Opt[] = [
    { label: cap(kurzName(mehr ? gross : klein)), ok: true },
    { label: cap(kurzName(mehr ? klein : gross)), ok: false, wrong: { tag: "Spalte verwechselt", code: "nahrung.vergleich-spalte", message: "Vergleiche immer dieselbe Spalte: Hier zählt die Spalte „je 100 g“. Die Portionen sind verschieden groß." } },
  ];
  const s2 = step(mehr ? "Welches Produkt hat je 100 g mehr Energie?" : "Welches Produkt hat je 100 g weniger Energie?", [choiceOf(rng, opts)],
    "Vergleiche die kJ-Zahlen in der Spalte „je 100 g“. Die Portionen sind verschieden groß und darum kein fairer Vergleich.",
    `${cap(kurzName(gross))}: ${kjText(gross.kj)} je 100 g. ${cap(kurzName(klein))}: ${kjText(klein.kj)} je 100 g.`);
  return aufgabe("Du siehst die Nährwerttabellen von zwei Packungen.", [s1, s2], `lesen 3 ${a.id} ${b.id}`);
}

export const nahrungWertLesen: BlockDef = block("nahrung-wert-lesen", (level, rng) => (level === 1 ? lesenEins(rng) : level === 2 ? lesenZwei(rng) : lesenDrei(rng)));

// ---------------------------------------------------------------------------
// nahrung-vergleichen

/** Stufe 1: zwei Lebensmittel, je 100 g mehr oder weniger Energie */
function vergleichenEins(rng: Rng): Gen {
  for (let i = 0; i < 50; i++) {
    const [a, b] = sample(rng, LEBENSMITTEL, 2) as [Lebensmittel, Lebensmittel];
    if (Math.max(a.kj, b.kj) / Math.min(a.kj, b.kj) < 1.4) continue;
    const gross = a.kj > b.kj ? a : b, klein = a.kj > b.kj ? b : a;
    const mehr = rng() < 0.6;
    const opts: Opt[] = [
      { label: cap(mehr ? gross.name : klein.name), ok: true },
      { label: cap(mehr ? klein.name : gross.name), ok: false, wrong: { tag: mehr ? "weniger statt mehr" : "mehr statt weniger", code: "nahrung.mehr-weniger", message: `${cap(mehr ? klein.name : gross.name)} hat ${kjText(mehr ? klein.kj : gross.kj)} je 100 g. Ist das die ${mehr ? "größere" : "kleinere"} der beiden Zahlen?` } },
    ];
    const tab: Content = { t: "table", head: [["Lebensmittel"], ["Energie je 100 g"]], rows: shuffled(rng, [a, b]).map((x) => [[cap(x.name)], [kjText(x.kj)]]), rowHeads: true };
    tab.figs = (tab.rows as unknown as string[][][]).map((r) => { const x = [a, b].find((y) => cap(y.name) === r[0]![0])!; return lebensmittelBild(x.id, x.name); });
    const s = step(mehr ? "Welches Lebensmittel hat je 100 g mehr Energie?" : "Welches Lebensmittel hat je 100 g weniger Energie?", [tab, choiceOf(rng, opts)],
      "Vergleiche die Zahlen in der Tabelle. Eine größere Zahl bedeutet mehr Energie in 100 g.",
      `${cap(gross.name)}: ${kjText(gross.kj)} je 100 g, ${cap(klein.name)}: ${kjText(klein.kj)} je 100 g.\n${mehr ? "Mehr" : "Weniger"} Energie je 100 g: ${mehr ? cap(gross.name) : cap(klein.name)}.`);
    return aufgabe(null, [s], `vergleichen 1 ${a.id}-${b.id}`);
  }
  throw new Error("nahrung-vergleichen: kein Paar gefunden");
}

/** Stufe 2: fünf Lebensmittel nach dem Energiegehalt je 100 g sortieren (Karten nennen die Zahl) */
function vergleichenFuenf(rng: Rng): Gen {
  for (let i = 0; i < 100; i++) {
    const auswahl = sample(rng, LEBENSMITTEL, 5).sort((x, y) => x.kj - y.kj);
    if (auswahl.some((x, k) => k > 0 && x.kj === auswahl[k - 1]!.kj)) continue;
    const aufsteigend = rng() < 0.5;
    const reihe = aufsteigend ? auswahl : [...auswahl].reverse();
    const karte = (x: Lebensmittel) => `${cap(x.name)}: ${kjText(x.kj)} je 100 g`;
    let items = shuffled(rng, reihe.map(karte));
    for (let t = 0; t < 20 && reihe.every((x, k) => items[k] === karte(x)); t++) items = shuffled(rng, reihe.map(karte));
    if (reihe.every((x, k) => items[k] === karte(x))) items = [...items].reverse();
    const answer = reihe.map((x) => items.indexOf(karte(x)));
    const node: Content = {
      t: "sort", items, answer, direction: aufsteigend ? "von wenig zu viel Energie" : "von viel zu wenig Energie",
      mistakes: [{ order: [...answer].reverse(), message: aufsteigend ? "Das ist die umgekehrte Reihenfolge: So steht das Lebensmittel mit der meisten Energie vorn." : "Das ist die umgekehrte Reihenfolge: So steht das Lebensmittel mit der wenigsten Energie vorn.", tag: "Reihenfolge umgekehrt", code: "nahrung.sortieren-umgekehrt" }],
    };
    const bilder = Object.fromEntries(reihe.map((x) => [karte(x), lebensmittelBild(x.id, x.name)]));
    const s = step(aufsteigend ? "Ordne nach dem Energiegehalt je 100 g: vorn das mit der wenigsten Energie." : "Ordne nach dem Energiegehalt je 100 g: vorn das mit der meisten Energie.", [mitKarten(node as Extract<Content, { t: "sort" }>, bilder)],
      "Vergleiche nur die kJ-Zahlen. Vierstellige Zahlen sind größer als dreistellige. Beginne mit der kleinsten oder größten Zahl.",
      reihe.map((x) => `${cap(x.name)} ${kjText(x.kj)}`).join(aufsteigend ? " < " : " > ") + ".");
    return aufgabe(null, [s], `vergleichen 2`);
  }
  throw new Error("nahrung-vergleichen: keine Auswahl gefunden");
}

/** Stufe 3: Portion statt 100 g, begründen. Die Hälfte der Aufgaben hat die Falle: mehr je 100 g, aber weniger je Portion */
function vergleichenPortion(rng: Rng): Gen {
  const mitPortion = LEBENSMITTEL.filter((x) => x.portion);
  for (let i = 0; i < 200; i++) {
    const [a, b] = sample(rng, mitPortion, 2) as [Lebensmittel, Lebensmittel];
    const pa = portionKj(a, a.portion!.g), pb = portionKj(b, b.portion!.g);
    if (Math.max(pa, pb) / Math.min(pa, pb) < 1.3) continue;
    const falle = (a.kj > b.kj) !== (pa > pb);
    if (falle !== (rng() < 0.5)) continue;
    const mehrP = pa > pb ? a : b, wenigerP = pa > pb ? b : a;
    const tab: Content = { t: "table", head: [["Lebensmittel"], ["Energie je 100 g"], ["Portion"]], rows: shuffled(rng, [a, b]).map((x) => [[cap(x.name)], [kjText(x.kj)], [`${x.portion!.text} (${zahlText(x.portion!.g)} g)`]]), rowHeads: true };
    const opts: Opt[] = [
      { label: cap(mehrP.portion!.text), ok: true },
      { label: cap(wenigerP.portion!.text), ok: false, wrong: { tag: "nur je 100 g verglichen", code: "nahrung.nur-hundert-verglichen", message: falle ? "Du hast nur auf die Zahl je 100 g geschaut. Eine Portion wiegt nicht 100 g. Rechne aus, wie viel Energie die ganze Portion hat." : "Du hast die Portion verwechselt: Rechne aus, wie viel Energie in jeder Portion steckt, und vergleiche sie." } },
    ];
    const s1 = step("Welche Portion enthält mehr Energie?", [tab, choiceOf(rng, opts)],
      "Die Zahl je 100 g gilt für 100 g. Eine Portion kann leichter oder schwerer sein. Rechne die Energie der ganzen Portion aus.",
      `${cap(a.name)}:\n${portionRechnung(a, a.portion!.g)}\n${cap(b.name)}:\n${portionRechnung(b, b.portion!.g)}`);
    const grund = "Man rechnet die Energie jeder ganzen Portion aus und vergleicht diese Zahlen.";
    const opts2: Opt[] = [
      { label: grund, ok: true },
      { label: "Man vergleicht nur die kJ-Zahlen je 100 g, denn mehr kJ je 100 g heißt mehr Energie in jeder Portion.", ok: false, wrong: { tag: "Portion ignoriert", code: "nahrung.portion-ignoriert", message: "Das stimmt nur, wenn beide Portionen gleich schwer sind. Meistens sind sie es nicht." } },
      { label: "Man nimmt die schwerere Portion, denn schwerer heißt immer mehr Energie.", ok: false, wrong: { tag: "Masse allein", code: "nahrung.masse-allein", message: "Auch das stimmt nicht immer: Es kommt auf die Energie je 100 g und auf die Masse an. Ein leichter, energiereicher Bissen kann mehr haben als ein schwerer, wasserreicher." } },
      { label: "Man kann die Portionen nicht vergleichen, weil sie verschieden schwer sind.", ok: false, wrong: { tag: "Vergleich unmöglich", code: "nahrung.nicht-vergleichbar", message: "Man kann sie vergleichen, wenn man die Energie jeder Portion ausrechnet." } },
    ];
    const s2 = step("Was entscheidet, welche Portion mehr Energie hat?", [choiceOf(rng, opts2)],
      "Denke an das Beispiel: Wie kommst du von der Zahl je 100 g zur Energie der Portion?",
      `${grund} Die Energie einer Portion ist die Energie je 100 g, mal die Masse der Portion in g, geteilt durch 100.`);
    return aufgabe(null, [s1, s2], `vergleichen 3 ${a.id}-${b.id} ${falle ? "falle" : "gleich"}`);
  }
  throw new Error("nahrung-vergleichen: kein Paar gefunden");
}

export const nahrungVergleichen: BlockDef = block("nahrung-vergleichen", (level, rng) => (level === 1 ? vergleichenEins(rng) : level === 2 ? vergleichenFuenf(rng) : vergleichenPortion(rng)));
