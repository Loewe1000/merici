// Kapitel 1.5 Größen schätzen und 1.6 Größen umrechnen (App-Teil A: Umrechnen).
// Rechnen mit Größen und Zeitspannen (1.6 Teil B) gehören ausdrücklich NICHT dazu.
// Intern immer ganze Zahlen in der kleinsten Einheit (mm, mg, ct, s).

import type { BlockDef, Content, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import { gableRoof } from "@schule/luecken/src/content/sketchkit";
import {
  CMP, QTY_NAME, canWrite, QTY_ORDER, U, UNITS_OF, capitalize, choice, cmpIndex, convertLine, factor, fmt, matchNode,
  mixed, niceText, niceUnit, pick, q, randInt, sample, shuffle, sortNode, text, whole, NAMES, type Qty, type Unit,
} from "./util-k1b";
import {
  W, WC, atRow, type Detail, askShow, addMistakes, firstNumber, tafelPath, withSortMistakes, columnAdd, columnSub, convMistakesW, digitAbsDiff, factorReason, mk, numW, selW, showIf, subMistakes, tafelShow,
  umrechnungszahlMistakesW, withChoiceMistakes, withMatchMistakes,
} from "./erkl-k1b";

const G = 1000;
const KG = 1_000_000;
const T = 1_000_000_000;
const CM = 10;
const M = 1000;
const KM = 1_000_000;
const MIN = 60;
const H = 3600;
const D = 86_400;

/** Einheiten einer Größenart klein → groß, ohne dm (im Alltag kaum gebraucht) */
const everydayUnits = (qty: Qty): Unit[] => [...UNITS_OF[qty]].reverse().filter((unit) => unit !== U.dm);

// ===========================================================================
// 1.5 Größen schätzen – Pool realistischer Alltagsgrößen

interface Est {
  id: string;
  qty: Qty;
  /** kurzer Name für Zuordnungen */
  label: string;
  /** Satz vor und nach der Größenangabe */
  say: [string, string];
  /** Wert in der kleinsten Einheit */
  v: number;
  /** so sagt man es im Alltag */
  unit: Unit;
  /** Vergleichsgröße (Stützpunkt) */
  ref: string;
  /** klarer Fall für Stufe 1 */
  easy?: boolean;
}

const REF_MEHL = "Eine Packung Mehl wiegt 1 kg.";
const REF_SCHOKO = "Eine Tafel Schokolade wiegt 100 g.";
const REF_ERWACHSEN = "Ein Erwachsener wiegt etwa 70 kg.";
const REF_KLAMMER = "Eine Büroklammer wiegt etwa 1 g.";
const REF_SEKUNDE = "Einmal „einundzwanzig“ sagen dauert etwa 1 Sekunde.";
const REF_MINUTE = "Eine Minute ist so lang wie 60-mal „einundzwanzig“ sagen.";
const REF_STUNDE = "Eine Schulstunde dauert 45 Minuten.";

const EST: Est[] = [
  // Gewicht
  { id: "schulranzen", qty: "masse", label: "voller Schulranzen", say: ["Ein voller Schulranzen wiegt etwa ", "."], v: 5 * KG, unit: U.kg, ref: REF_MEHL, easy: true },
  { id: "apfel", qty: "masse", label: "Apfel", say: ["Ein Apfel wiegt etwa ", "."], v: 200 * G, unit: U.g, ref: REF_SCHOKO, easy: true },
  { id: "katze", qty: "masse", label: "Katze", say: ["Eine Katze wiegt etwa ", "."], v: 4 * KG, unit: U.kg, ref: REF_MEHL, easy: true },
  { id: "auto", qty: "masse", label: "Auto", say: ["Ein Auto wiegt etwa ", "."], v: 1 * T, unit: U.t, ref: REF_ERWACHSEN },
  { id: "elefant", qty: "masse", label: "Elefant", say: ["Ein Elefant wiegt etwa ", "."], v: 5 * T, unit: U.t, ref: "Ein Auto wiegt etwa 1 t.", easy: true },
  { id: "handy", qty: "masse", label: "Handy", say: ["Ein Handy wiegt etwa ", "."], v: 200 * G, unit: U.g, ref: REF_SCHOKO },
  { id: "ei", qty: "masse", label: "Hühnerei", say: ["Ein Hühnerei wiegt etwa ", "."], v: 60 * G, unit: U.g, ref: REF_SCHOKO },
  { id: "butter", qty: "masse", label: "Päckchen Butter", say: ["Ein Päckchen Butter wiegt ", "."], v: 250 * G, unit: U.g, ref: REF_SCHOKO, easy: true },
  { id: "kind", qty: "masse", label: "Kind (10 Jahre)", say: ["Ein zehnjähriges Kind wiegt etwa ", "."], v: 35 * KG, unit: U.kg, ref: REF_ERWACHSEN },
  { id: "hund", qty: "masse", label: "Schäferhund", say: ["Ein Schäferhund wiegt etwa ", "."], v: 30 * KG, unit: U.kg, ref: REF_ERWACHSEN },
  { id: "blatt", qty: "masse", label: "Blatt Papier", say: ["Ein Blatt Papier wiegt etwa ", "."], v: 5 * G, unit: U.g, ref: REF_KLAMMER },
  { id: "pferd", qty: "masse", label: "Pferd", say: ["Ein Pferd wiegt etwa ", "."], v: 500 * KG, unit: U.kg, ref: REF_ERWACHSEN },
  { id: "fahrrad", qty: "masse", label: "Kinderfahrrad", say: ["Ein Kinderfahrrad wiegt etwa ", "."], v: 10 * KG, unit: U.kg, ref: REF_MEHL },
  { id: "lkw", qty: "masse", label: "beladener Lastwagen", say: ["Ein beladener Lastwagen wiegt etwa ", "."], v: 40 * T, unit: U.t, ref: "Ein Auto wiegt etwa 1 t." },
  { id: "muecke", qty: "masse", label: "Mücke", say: ["Eine Mücke wiegt etwa ", "."], v: 2, unit: U.mg, ref: "Ein Reiskorn wiegt etwa 20 mg." },
  { id: "banane", qty: "masse", label: "Banane", say: ["Eine Banane wiegt etwa ", "."], v: 150 * G, unit: U.g, ref: REF_SCHOKO },
  { id: "laptop", qty: "masse", label: "Laptop", say: ["Ein Laptop wiegt etwa ", "."], v: 2 * KG, unit: U.kg, ref: REF_MEHL },
  { id: "brot", qty: "masse", label: "Laib Brot", say: ["Ein Laib Brot wiegt etwa ", "."], v: 500 * G, unit: U.g, ref: REF_SCHOKO },
  { id: "nilpferd", qty: "masse", label: "Nilpferd", say: ["Ein Nilpferd wiegt etwa ", "."], v: 2 * T, unit: U.t, ref: "Ein Auto wiegt etwa 1 t." },
  { id: "meise", qty: "masse", label: "Kohlmeise", say: ["Eine Kohlmeise wiegt etwa ", "."], v: 20 * G, unit: U.g, ref: REF_KLAMMER },
  { id: "tennisball", qty: "masse", label: "Tennisball", say: ["Ein Tennisball wiegt etwa ", "."], v: 60 * G, unit: U.g, ref: REF_SCHOKO },
  { id: "linienbus", qty: "masse", label: "Linienbus", say: ["Ein Linienbus wiegt etwa ", "."], v: 12 * T, unit: U.t, ref: "Ein Auto wiegt etwa 1 t." },
  { id: "kartoffelsack", qty: "masse", label: "Sack Kartoffeln", say: ["Ein Sack Kartoffeln wiegt etwa ", "."], v: 25 * KG, unit: U.kg, ref: REF_MEHL },
  // Länge
  { id: "tuer", qty: "laenge", label: "Tür (Höhe)", say: ["Die Tür des Klassenraums ist etwa ", " hoch."], v: 2 * M, unit: U.m, ref: "Ein Erwachsener ist etwa 180 cm groß.", easy: true },
  { id: "bleistift", qty: "laenge", label: "neuer Bleistift", say: ["Ein neuer Bleistift ist etwa ", " lang."], v: 18 * CM, unit: U.cm, ref: "Deine Handspanne ist etwa 15 cm lang.", easy: true },
  { id: "klassenraum", qty: "laenge", label: "Klassenraum (Länge)", say: ["Ein Klassenraum ist etwa ", " lang."], v: 9 * M, unit: U.m, ref: "Ein großer Schritt ist etwa 1 m lang." },
  { id: "schulbus", qty: "laenge", label: "Schulbus", say: ["Ein Schulbus ist etwa ", " lang."], v: 12 * M, unit: U.m, ref: "Ein Auto ist etwa 4 m lang." },
  { id: "fussballfeld", qty: "laenge", label: "Fußballfeld", say: ["Ein Fußballfeld ist etwa ", " lang."], v: 100 * M, unit: U.m, ref: "Ein Schulbus ist etwa 12 m lang.", easy: true },
  { id: "marienkaefer", qty: "laenge", label: "Marienkäfer", say: ["Ein Marienkäfer ist etwa ", " lang."], v: 7, unit: U.mm, ref: "Dein Fingernagel ist etwa 1 cm breit." },
  { id: "heft", qty: "laenge", label: "Schulheft (DIN A4)", say: ["Ein Schulheft (DIN A4) ist etwa ", " lang."], v: 30 * CM, unit: U.cm, ref: "Deine Handspanne ist etwa 15 cm lang." },
  { id: "giraffe", qty: "laenge", label: "Giraffe", say: ["Eine Giraffe ist etwa ", " groß."], v: 5 * M, unit: U.m, ref: "Die Tür des Klassenraums ist etwa 2 m hoch." },
  { id: "kirchturm", qty: "laenge", label: "Kirchturm", say: ["Ein Kirchturm ist etwa ", " hoch."], v: 50 * M, unit: U.m, ref: "Ein Stockwerk ist etwa 3 m hoch." },
  { id: "schulweg", qty: "laenge", label: "Schulweg (30 Minuten zu Fuß)", say: ["Ein Schulweg, für den du zu Fuß 30 Minuten brauchst, ist etwa ", " lang."], v: 2 * KM, unit: U.km, ref: "Für 1 km brauchst du zu Fuß etwa 15 Minuten." },
  { id: "tisch", qty: "laenge", label: "Tisch (Höhe)", say: ["Ein Tisch ist etwa ", " hoch."], v: 80 * CM, unit: U.cm, ref: "Ein Lineal ist 30 cm lang.", easy: true },
  { id: "radiergummi", qty: "laenge", label: "Radiergummi", say: ["Ein Radiergummi ist etwa ", " lang."], v: 5 * CM, unit: U.cm, ref: "Dein Daumen ist etwa 2 cm breit." },
  { id: "strecke", qty: "laenge", label: "Strecke Hannover – Hamburg", say: ["Die Strecke von Hannover nach Hamburg ist etwa ", " lang."], v: 150 * KM, unit: U.km, ref: "Ein Auto fährt auf der Autobahn in einer Stunde etwa 100 km.", easy: true },
  { id: "fahrrad-laenge", qty: "laenge", label: "Fahrrad (Länge)", say: ["Ein Fahrrad ist etwa ", " lang."], v: 2 * M, unit: U.m, ref: "Ein großer Schritt ist etwa 1 m lang." },
  { id: "kuli", qty: "laenge", label: "Kugelschreiber", say: ["Ein Kugelschreiber ist etwa ", " lang."], v: 15 * CM, unit: U.cm, ref: "Ein Lineal ist 30 cm lang." },
  { id: "turnhalle", qty: "laenge", label: "Turnhalle (Länge)", say: ["Eine Turnhalle ist etwa ", " lang."], v: 30 * M, unit: U.m, ref: "Ein Schulbus ist etwa 12 m lang." },
  { id: "hochhaus", qty: "laenge", label: "Hochhaus", say: ["Ein Hochhaus ist etwa ", " hoch."], v: 100 * M, unit: U.m, ref: "Ein Kirchturm ist etwa 50 m hoch." },
  { id: "zimmerhoehe", qty: "laenge", label: "Zimmer (Höhe)", say: ["Ein Zimmer ist etwa ", " hoch."], v: 250 * CM, unit: U.cm, ref: "Die Tür des Klassenraums ist etwa 2 m hoch." },
  { id: "spaziergang", qty: "laenge", label: "Spaziergang (eine Stunde)", say: ["Bei einem Spaziergang von einer Stunde legst du etwa ", " zurück."], v: 4 * KM, unit: U.km, ref: "Für 1 km brauchst du zu Fuß etwa 15 Minuten." },
  { id: "marathon", qty: "laenge", label: "Marathonstrecke", say: ["Ein Marathonlauf ist etwa ", " lang."], v: 42 * KM, unit: U.km, ref: "Für 1 km brauchst du zu Fuß etwa 15 Minuten." },
  { id: "ice", qty: "laenge", label: "ICE-Zug", say: ["Ein ICE-Zug ist etwa ", " lang."], v: 200 * M, unit: U.m, ref: "Ein Fußballfeld ist etwa 100 m lang." },
  // Zeit
  { id: "zaehneputzen", qty: "zeit", label: "Zähneputzen", say: ["Zähneputzen dauert etwa ", "."], v: 3 * MIN, unit: U.min, ref: REF_MINUTE, easy: true },
  { id: "pause", qty: "zeit", label: "große Pause", say: ["Die große Pause dauert etwa ", "."], v: 20 * MIN, unit: U.min, ref: REF_STUNDE, easy: true },
  { id: "kinofilm", qty: "zeit", label: "Kinofilm", say: ["Ein Kinofilm dauert etwa ", "."], v: 2 * H, unit: U.h, ref: "Ein Fußballspiel dauert 90 Minuten.", easy: true },
  { id: "schlaf", qty: "zeit", label: "Schlaf in einer Nacht", say: ["Ein Kind in deinem Alter schläft pro Nacht etwa ", "."], v: 10 * H, unit: U.h, ref: "Ein Tag hat 24 Stunden." },
  { id: "lauf", qty: "zeit", label: "50-m-Lauf", say: ["Ein 50-m-Lauf dauert bei Kindern etwa ", "."], v: 9, unit: U.s, ref: REF_SEKUNDE },
  { id: "schuhe", qty: "zeit", label: "Schuhe zubinden", say: ["Schuhe zubinden dauert etwa ", "."], v: 20, unit: U.s, ref: REF_SEKUNDE },
  { id: "ferien", qty: "zeit", label: "Sommerferien", say: ["Die Sommerferien dauern etwa ", "."], v: 42 * D, unit: U.d, ref: "Eine Woche hat 7 Tage.", easy: true },
  { id: "hausaufgaben", qty: "zeit", label: "Hausaufgaben", say: ["Die Hausaufgaben dauern etwa ", "."], v: 30 * MIN, unit: U.min, ref: REF_STUNDE },
  { id: "busfahrt", qty: "zeit", label: "Busfahrt zur Schule", say: ["Die Busfahrt zur Schule dauert etwa ", "."], v: 20 * MIN, unit: U.min, ref: REF_STUNDE },
  { id: "sprint", qty: "zeit", label: "100-m-Lauf", say: ["Ein 100-m-Lauf dauert bei Kindern etwa ", "."], v: 18, unit: U.s, ref: REF_SEKUNDE },
  { id: "flug", qty: "zeit", label: "Flug nach Mallorca", say: ["Ein Flug nach Mallorca dauert etwa ", "."], v: 3 * H, unit: U.h, ref: "Ein Fußballspiel dauert 90 Minuten." },
  { id: "fussballspiel", qty: "zeit", label: "Fußballspiel", say: ["Ein Fußballspiel dauert ", "."], v: 90 * MIN, unit: U.min, ref: REF_STUNDE },
  { id: "duschen", qty: "zeit", label: "Duschen", say: ["Duschen dauert etwa ", "."], v: 5 * MIN, unit: U.min, ref: REF_MINUTE },
  { id: "nudeln", qty: "zeit", label: "Nudeln kochen", say: ["Nudeln kochen dauert etwa ", "."], v: 10 * MIN, unit: U.min, ref: REF_STUNDE },
  { id: "atmen", qty: "zeit", label: "einmal tief atmen", say: ["Einmal tief ein- und ausatmen dauert etwa ", "."], v: 5, unit: U.s, ref: REF_SEKUNDE },
  { id: "klassenfahrt", qty: "zeit", label: "Klassenfahrt", say: ["Eine Klassenfahrt dauert etwa ", "."], v: 5 * D, unit: U.d, ref: "Eine Woche hat 7 Tage." },
  { id: "schultag", qty: "zeit", label: "Schultag", say: ["Ein Schultag dauert etwa ", "."], v: 6 * H, unit: U.h, ref: REF_STUNDE },
  // Geld (nur für Einheiten wählen und Zuordnen)
  { id: "broetchen", qty: "geld", label: "Brötchen", say: ["Ein Brötchen kostet etwa ", "."], v: 50, unit: U.ct, ref: "", easy: true },
  { id: "briefmarke", qty: "geld", label: "Briefmarke für einen Brief", say: ["Eine Briefmarke für einen Brief kostet ", "."], v: 95, unit: U.ct, ref: "" },
  { id: "pfand", qty: "geld", label: "Pfand für eine Plastikflasche", say: ["Das Pfand für eine Plastikflasche beträgt ", "."], v: 25, unit: U.ct, ref: "" },
  { id: "rad-preis", qty: "geld", label: "neues Fahrrad", say: ["Ein neues Fahrrad kostet etwa ", "."], v: 40_000, unit: U.eur, ref: "", easy: true },
  { id: "kino", qty: "geld", label: "Kinokarte", say: ["Eine Kinokarte kostet etwa ", "."], v: 800, unit: U.eur, ref: "", easy: true },
  { id: "fussball", qty: "geld", label: "Fußball", say: ["Ein Fußball kostet etwa ", "."], v: 2000, unit: U.eur, ref: "" },
];

const sayWith = (e: Est, x: string) => e.say[0] + x + e.say[1];
const estText = (e: Est) => sayWith(e, q(e.v, e.unit));

/** v mal base^k (k negativ = teilen); NaN, wenn nicht ganzzahlig */
function scaled(v: number, base: number, k: number): number {
  if (k >= 0) return v * base ** k;
  const d = base ** -k;
  return v % d === 0 ? v / d : NaN;
}

/** Wählt Gegenstände, deren Werte je Größenart mindestens um minRatio auseinanderliegen. */
function pickDistinct(rng: Rng, pool: Est[], count: number, minRatio: number): Est[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const chosen: Est[] = [];
    for (const e of shuffle(rng, pool)) {
      const clash = chosen.some((c) => c.qty === e.qty && Math.max(c.v, e.v) / Math.min(c.v, e.v) < minRatio);
      const sameLabel = chosen.some((c) => c.label === e.label);
      if (!clash && !sameLabel) chosen.push(e);
      if (chosen.length === count) return chosen;
    }
  }
  throw new Error("pickDistinct: zu wenige passende Gegenstände");
}

// ---------------------------------------------------------------------------
// groesse-einheit-zuordnen

const L1_UNITS: Record<Qty, Unit[]> = {
  laenge: [U.km, U.m, U.cm, U.mm],
  masse: [U.t, U.kg, U.g],
  zeit: [U.d, U.h, U.min, U.s],
  geld: [U.eur, U.ct],
};
const ALL_UNITS = QTY_ORDER.flatMap((qty) => UNITS_OF[qty]);
const QTY_LABELS = QTY_ORDER.map((qty) => QTY_NAME[qty]);
const QTY_ARTICLE: Record<Qty, string> = { laenge: "die Länge", masse: "das Gewicht", zeit: "die Zeit", geld: "Geld" };
const QTY_ONE: Record<Qty, string> = { laenge: "eine Länge", masse: "ein Gewicht", zeit: "eine Zeitdauer", geld: "ein Preis" };
/** leicht verwechselbare Fremdlinge: min ↔ m, mg ↔ mm … */
const TRICKY_ODD: Partial<Record<Qty, Unit[]>> = { zeit: [U.m, U.mm], laenge: [U.mg, U.min], masse: [U.mm, U.m] };

/** Name einer Einheit (Einzahl) */
const UNIT_WORD: Record<string, string> = {
  km: "Kilometer", m: "Meter", dm: "Dezimeter", cm: "Zentimeter", mm: "Millimeter",
  t: "Tonne", kg: "Kilogramm", g: "Gramm", mg: "Milligramm", "€": "Euro", ct: "Cent",
  d: "Tag", h: "Stunde", min: "Minute", s: "Sekunde",
};
/** womit man die Größe bestimmt */
const QTY_TOOL: Record<Qty, string> = { laenge: "mit dem Lineal oder Maßband misst", masse: "mit der Waage wiegt", zeit: "mit der Uhr misst", geld: "als Preis bezahlt" };

/** typische Verwechslung je Einheit: falsche Größe + Grund */
const UNIT_CONFUSION: Record<string, { to: Qty; why: string }> = {
  km: { to: "masse", why: "km und kg fangen beide mit „k“ an. Das „k“ (Kilo) sagt nur „tausend“. Entscheidend ist der Buchstabe dahinter: „m“ steht für Meter, „g“ für Gramm." },
  m: { to: "zeit", why: "„m“ ist nicht die Abkürzung für Minute – die Minute heißt „min“. Ein einzelnes „m“ steht für Meter." },
  dm: { to: "zeit", why: "„d“ allein ist der Tag, aber „dm“ ist etwas anderes: Das „m“ am Ende zeigt, dass es um Meter geht (Dezimeter = ein Zehntel Meter)." },
  cm: { to: "geld", why: "cm und ct fangen beide mit „c“ an (Zenti). Entscheidend ist der zweite Buchstabe: „m“ steht für Meter, „t“ für Cent." },
  mm: { to: "masse", why: "mm und mg fangen beide mit „m“ an (Milli). Entscheidend ist der letzte Buchstabe: „m“ steht für Meter, „g“ für Gramm." },
  t: { to: "zeit", why: "„t“ ist nicht die Abkürzung für Tag – der Tag hat das Zeichen „d“. „t“ steht für Tonne: So schwer ist etwa ein Auto." },
  kg: { to: "laenge", why: "kg und km fangen beide mit „k“ an. Entscheidend ist der Buchstabe dahinter: „g“ steht für Gramm, „m“ für Meter." },
  g: { to: "geld", why: "Das „g“ steht nicht für Geld, sondern für Gramm. Ein Gramm wiegt etwa so viel wie eine Büroklammer." },
  mg: { to: "laenge", why: "mg und mm fangen beide mit „m“ an (Milli). Entscheidend ist der letzte Buchstabe: „g“ steht für Gramm, „m“ für Meter." },
  d: { to: "laenge", why: "„d“ steht allein für den Tag (lateinisch „dies“). Nur zusammen mit „m“ wird daraus eine Länge: dm." },
  h: { to: "laenge", why: "„h“ steht nicht für Höhe, sondern für die Stunde (lateinisch „hora“)." },
  min: { to: "laenge", why: "„min“ fängt zwar mit „m“ an wie Meter, ist aber die Abkürzung für Minute." },
  s: { to: "laenge", why: "„s“ steht nicht für Strecke, sondern für die Sekunde." },
  ct: { to: "laenge", why: "ct und cm fangen beide mit „c“ an. Entscheidend ist der zweite Buchstabe: „t“ steht für Cent, „m“ für Meter." },
};

/** Lösungsweg: Einheiten nach Größen gruppiert */
function unitGroupLines(units: Unit[]): ReturnType<typeof W>[] {
  return unitQtys(units).map((qty) => {
    const list = units.filter((unit) => unit.qty === qty);
    return WC(QTY_NAME[qty], `Damit misst man etwas, das man ${QTY_TOOL[qty]}.`,
      list.map((unit) => `**${unit.sym}** = ${UNIT_WORD[unit.sym]}`));
  });
}

/** Größenarten, die unter den Einheiten vorkommen (Reihenfolge wie im Lösungsweg) */
const unitQtys = (units: Unit[]) => QTY_ORDER.filter((qty) => units.some((unit) => unit.qty === qty));

/** Einheiten mit Vorsilbe (Kilo, Zenti, Milli, Dezi): Der Buchstabe dahinter sagt, was gemessen wird */
const PREFIXED = new Set(["km", "kg", "cm", "mm", "mg", "dm"]);

/** Zusatzangaben für „Einheit der falschen Größe zugeordnet“ */
function unitConfusionDetail(unit: Unit, row: number) {
  return {
    tag: "Zeichen verwechselt",
    rule: PREFIXED.has(unit.sym) ? "Die Vorsilbe (k, c, m, d) sagt nur, wie groß – der letzte Buchstabe sagt, was gemessen wird." : undefined,
    next: `Lies ${unit.sym} Buchstabe für Buchstabe: Wofür steht das Zeichen?`,
    row,
    short: `${unit.sym} steht für ${UNIT_WORD[unit.sym]} – ${QTY_NAME[unit.qty]}.`,
  };
}

const groesseEinheitZuordnen: BlockDef = {
  id: "groesse-einheit-zuordnen",
  levels: [1, 2, 3],
  generate(level, rng) {
    /** Tipp: zwei Einheiten der Aufgabe nennen und nach dem Messgerät fragen */
    const zuordnenHint = (units: Unit[]) => `Nimm 1 ${units[0].sym} und 1 ${units[1].sym}: Lineal, Waage, Uhr oder Geld, was passt?`;
    const first = W("Womit misst man?", "Lineal → Länge, Waage → Gewicht, Uhr → Zeit, bezahlen → Geld. Schau genau auf jeden Buchstaben.");
    /** Zeile im Lösungsweg zur Größenart der Einheit */
    const rowOf = (units: Unit[], unit: Unit) => 1 + unitQtys(units).indexOf(unit.qty);
    const confusion = (unit: Unit) => UNIT_CONFUSION[unit.sym];
    if (level === 1) {
      const units = QTY_ORDER.map((qty) => pick(rng, L1_UNITS[qty]));
      const node = matchNode(rng, units.map((unit) => ({ left: unit.sym, right: QTY_NAME[unit.qty] })));
      return {
        steps: [{
          instruction: "Ordne jeder Einheit die passende Größe zu.",
          content: [withMatchMistakes(node, units.map((unit) => (confusion(unit) ? {
            left: unit.sym, right: QTY_NAME[confusion(unit).to],
            message: `${unit.sym} ist keine Einheit für ${QTY_ARTICLE[confusion(unit).to]}. Schau genau auf die Buchstaben.`,
            why: confusion(unit).why,
            ...unitConfusionDetail(unit, rowOf(units, unit)),
            next: "Überlege dann: Misst man so etwas, wiegt man es, stoppt man es mit der Uhr – oder bezahlt man damit?",
          } : {
            left: unit.sym, right: QTY_NAME.masse,
            message: `${unit.sym} ist kein Gewicht. Wofür steht das Zeichen?`,
            why: `Das Zeichen ${unit.sym} steht für ${UNIT_WORD[unit.sym]}.`,
            ...unitConfusionDetail(unit, rowOf(units, unit)),
            next: "Überlege: Misst man das mit dem Lineal, wiegt man es mit der Waage, stoppt man es mit der Uhr – oder bezahlt man damit?",
          })))],
          hint: zuordnenHint(units),
          explanation: units.map((unit) => `${unit.sym} → ${QTY_NAME[unit.qty]}`).join(", "),
          worked: [first, ...unitGroupLines(units)],
        }],
      };
    }
    if (level === 2) {
      let units: Unit[] = [];
      for (let i = 0; i < 20; i++) {
        units = sample(rng, ALL_UNITS, 6);
        if (new Set(units.map((unit) => unit.qty)).size >= 3) break;
      }
      return {
        steps: [{
          instruction: "Zu welcher Größe gehört die Einheit? Wähle aus.",
          content: [{
            t: "table",
            head: [["Einheit"], ["Größe"]],
            rows: units.map((unit) => [[{ bold: unit.sym }], [selW(QTY_LABELS, QTY_ORDER.indexOf(unit.qty), confusion(unit) ? [{
              option: QTY_ORDER.indexOf(confusion(unit).to),
              message: `${unit.sym} ist keine Einheit für ${QTY_ARTICLE[confusion(unit).to]}. Schau genau auf die Buchstaben.`,
              why: confusion(unit).why,
              ...unitConfusionDetail(unit, rowOf(units, unit)),
              next: "Überlege dann: Misst man so etwas, wiegt man es, stoppt man es mit der Uhr – oder bezahlt man damit?",
            }] : [{
              option: QTY_ORDER.indexOf("masse"),
              message: "€ ist kein Gewicht. Wofür steht das Zeichen €?",
              why: "Das Zeichen € steht für Euro.",
              ...unitConfusionDetail(unit, rowOf(units, unit)),
              next: "Überlege: Misst man Euro mit dem Lineal, wiegt man sie mit der Waage, stoppt man sie mit der Uhr – oder bezahlt man damit?",
            }])]]),
          }],
          hint: zuordnenHint(units),
          explanation: units.map((unit) => `${unit.sym}: ${QTY_NAME[unit.qty]}`).join("; "),
          worked: [first, ...unitGroupLines(units)],
        }],
      };
    }
    const qty = pick(rng, ["laenge", "masse", "zeit"] as Qty[]);
    const three = sample(rng, UNITS_OF[qty], 3);
    const others = QTY_ORDER.filter((item) => item !== qty).flatMap((item) => UNITS_OF[item]);
    const odd = rng() < 0.5 && TRICKY_ODD[qty] ? pick(rng, TRICKY_ODD[qty]!) : pick(rng, others);
    const node = choice(rng, [odd.sym], three.map((unit) => unit.sym));
    const byText = new Map(three.map((unit) => [unit.sym, {
      message: `${unit.sym} gehört dazu – es passt zu zwei anderen Einheiten.`,
      why: `**${unit.sym}** heißt ${UNIT_WORD[unit.sym]}. Damit misst man ${QTY_ARTICLE[unit.qty]}, genau wie mit zwei weiteren Einheiten in der Liste.`,
      tag: "gehört dazu",
      rule: "Gesucht ist die eine Einheit, die etwas ganz anderes misst.",
      next: "Lies jede Einheit Buchstabe für Buchstabe und schreib dazu, was man damit misst.",
      row: 1,
      short: `${unit.sym} misst ${QTY_ARTICLE[unit.qty]} – wie zwei andere.`,
    }]));
    const tricky = (odd.sym === "m" || odd.sym === "mm") && qty === "zeit"
      ? ` Vorsicht: „${odd.sym}“ sieht aus wie ein Stück von „min“, ist aber eine Länge.`
      : odd.sym === "min" ? " Vorsicht: „min“ fängt mit „m“ an, ist aber die Minute."
        : odd.sym === "mg" ? " Vorsicht: „mg“ sieht aus wie „mm“, ist aber ein Gewicht."
          : (odd.sym === "m" || odd.sym === "mm") && qty === "masse" ? ` Vorsicht: „${odd.sym}“ sieht aus wie „mg“, ist aber eine Länge.` : "";
    return {
      steps: [{
        instruction: "Welche Einheit gehört nicht dazu?",
        content: [withChoiceMistakes(node, byText)],
        hint: `Was misst man mit 1 ${three[0].sym}? Prüfe, ob die anderen Einheiten dasselbe messen.`,
        explanation: `${three.map((unit) => unit.sym).join(", ")} sind Einheiten für ${QTY_ARTICLE[qty]}. ${odd.sym} ist eine Einheit für ${QTY_ARTICLE[odd.qty]}.`,
        worked: [
          first,
          WC("Drei passen zusammen", `Damit misst man ${QTY_ARTICLE[qty]}.`, three.map((unit) => `${unit.sym} = ${UNIT_WORD[unit.sym]}`)),
          WC("Der Ausreißer", `Damit misst man ${QTY_ARTICLE[odd.qty]}.${tricky}`, [`${odd.sym} = ${UNIT_WORD[odd.sym]}`]),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// groesse-einheit-passend

/** Stützpunkt: so viel ist eine Einheit */
const ONE: Record<string, string> = {
  km: "1 km gehst du zu Fuß in etwa einer Viertelstunde",
  m: "1 m ist etwa ein großer Schritt",
  dm: "1 dm ist etwa so breit wie deine Hand",
  cm: "1 cm ist etwa so breit wie dein Fingernagel",
  mm: "1 mm ist etwa so dick wie eine Bankkarte",
  t: "1 t wiegt so viel wie etwa 14 Erwachsene",
  kg: "1 kg wiegt eine Packung Mehl",
  g: "1 g wiegt etwa eine Büroklammer",
  mg: "1 mg wiegt etwa ein Sandkorn",
  d: "1 d ist ein ganzer Tag mit Nacht",
  h: "1 h ist etwas länger als eine Schulstunde",
  min: "1 min dauert so lange wie 60-mal „einundzwanzig“ sagen",
  s: "1 s dauert so lange wie einmal „einundzwanzig“ sagen",
  "€": "1 € ist eine Euro-Münze",
  ct: "1 ct ist die kleinste Münze",
};
const ADJ: Record<Qty, [string, string]> = { laenge: ["lang", "kurz"], masse: ["schwer", "leicht"], zeit: ["lang", "kurz"], geld: ["teuer", "billig"] };
const sizeAdjectives = (e: Est): [string, string] => e.qty === "laenge" && e.say[1].includes("hoch.") ? ["hoch", "niedrig"] : ADJ[e.qty];

/** Sagt die Vergleichsgröße dasselbe wie der Stützpunkt der Einheit? (dann nicht doppelt nennen) */
const sameAsOne = (ref: string, sym: string) => ref.includes(`1 ${sym} `) || ref.includes(`1 ${sym}.`);

/** Bezeichnung ohne Klammerzusatz: „Klassenraum (Länge)“ → „Klassenraum“ */
const plainLabel = (e: Est) => e.label.replace(/ \(.*\)$/, "");

/** Warum passt „n unit“ nicht zu e? (ohne die richtige Angabe zu nennen; short nennt sie) */
function wrongSizeWhy(e: Est, n: number, unit: Unit, value: number, row?: number) {
  const adj = sizeAdjectives(e)[value > e.v ? 0 : 1];
  const label = `${fmt(n)} ${unit.sym}`;
  const said = sayWith(e, label);
  const nice = niceText(value, e.qty);
  const same = nice === label ? "" : ` ${label} ${n === 1 ? "entspricht" : "entsprechen"} ${nice}.`;
  // keine Vergleichsgröße, die genau die falsche Einheit enthält (sonst lockt sie zur falschen Wahl)
  const ref = e.ref && !sameAsOne(e.ref, unit.sym) && !new RegExp(`\\d ${unit.sym.replace("€", "\\€")}(?![a-z])`).test(e.ref) ? e.ref : "";
  return {
    message: `${label} wäre viel zu ${adj}.`,
    why: `„${said}“ – das kann nicht stimmen.${same} ${ONE[unit.sym]} – ${fmt(n)} davon ${n === 1 ? "wäre" : "wären"} viel zu ${adj}.`,
    tag: `viel zu ${adj}`,
    rule: "Zahl und Einheit zusammen müssen zu deiner Vorstellung passen.",
    next: ref ? `Zum Vergleich: ${ref}` : `Stell es dir genau vor: ${plainLabel(e)}. Probiere dann die anderen Angaben.`,
    row,
    short: `Passend ist ${q(e.v, e.unit)} – ${ONE[e.unit.sym]}.`,
  };
}

/** Lösungsweg-Zeile: Stützpunkt der Einheit, rechts die passende Angabe */
function fitW(e: Est): WorkedLine {
  const n = e.v / e.unit.f;
  const refPart = e.ref && !sameAsOne(e.ref, e.unit.sym) ? ` Zum Vergleich: ${e.ref}` : "";
  return WC(capitalize(plainLabel(e)), `${capitalize(ONE[e.unit.sym])}${n > 1 ? ` – ${fmt(n)} davon passen gut` : ""}.${refPart}`, [`${q(e.v, e.unit)} – passt`]);
}

/** Bezeichnung für Tipps: ohne Klammerzusatz und ohne Gedankenstrich */
const tipLabel = (e: Est) => plainLabel(e).replace(/\s+[–—]\s+/g, " bis ");

/** Tipp: eine Angabe der Aufgabe mit dem Stützpunkt einer Einheit vergleichen */
const sizeHint = (e: Est, option: string, unit: Unit) =>
  `${capitalize(ONE[unit.sym])}. Wären ${option} für „${tipLabel(e)}“ sinnvoll?`;

/** Tipp zur Einheit einer Aufgabe: Ablenker-Einheit statt der richtigen nennen */
const fitHint = (e: Est, units: Unit[]) => {
  const other = units.find((unit) => unit !== e.unit) ?? units[0];
  return sizeHint(e, `${fmt(e.v / e.unit.f)} ${other.sym}`, other);
};

function referenceAmount(e: Est): number | null {
  // The one-minute reference is phrased as 60 spoken seconds rather than naming seconds.
  if (e.ref.includes("60-mal")) return 60;
  const match = e.ref.match(/(\d[\d.,]*)\s*(km|dm|cm|mm|kg|mg|min|m|t|g|h|s|d|Minuten?|Stunden?|Sekunden?|Tage?)(?![a-z])/i);
  if (!match) return null;
  const amount = Number(match[1].replace(/\./g, "").replace(",", "."));
  const token = match[2].toLowerCase();
  const alias: Record<string, string> = { minute: "min", minuten: "min", stunde: "h", stunden: "h", sekunde: "s", sekunden: "s", tag: "d", tage: "d" };
  const sym = alias[token] ?? token;
  const unit = UNITS_OF[e.qty].find((candidate) => candidate.sym === sym);
  return unit && Number.isFinite(amount) ? amount * unit.f : null;
}

function anchorComparisonLine(e: Est, answer: string): WorkedLine {
  const valueText = niceText(e.v, e.qty);
  const reference = referenceAmount(e);
  if (reference === null) return WC("Mit dem Anker vergleichen", `${answer} passt zur Vergleichsgröße ${e.ref}.`, [`**${answer}**`]);
  const referenceText = niceText(reference, e.qty);
  const ratio = Math.round((e.v / reference) * 100) / 100;
  const factorText = fmt(ratio);
  const compareUnit = niceUnit(Math.min(e.v, reference), e.qty);
  const valueCompared = q(e.v, compareUnit);
  const referenceCompared = q(reference, compareUnit);
  const calculation = [
    ...(valueText === valueCompared ? [] : [`${valueText} = ${valueCompared}`]),
    ...(referenceText === referenceCompared ? [] : [`${referenceText} = ${referenceCompared}`]),
    `${valueCompared} : ${referenceCompared} ≈ ${factorText}`,
  ];
  const relation = Math.abs(ratio - 1) < 1e-9
    ? `Der gesuchte Wert ${valueText} ist ungefähr so groß wie ${referenceText}.`
    : `Der gesuchte Wert ${valueText} ist ungefähr ${factorText}-mal so groß wie ${referenceText}.`;
  return WC("Mit dem Anker vergleichen", `${answer}${answer === valueText ? "" : ` entsprechen ${valueText}`}. ${relation}`, calculation);
}

/** „Ein Apfel wiegt etwa 200 [g]“ – Satz mit Einheiten-Lücke */
function unitSentence(e: Est, options: Unit[], row?: number): Content {
  const n = e.v / e.unit.f;
  const mistakes = options.map((unit, option) => ({ option, ...wrongSizeWhy(e, n, unit, n * unit.f, row) }));
  return text(e.say[0] + fmt(n) + " ", selW(options.map((unit) => unit.sym), options.indexOf(e.unit), mistakes), e.say[1]);
}

/** benachbarte Einheit (ohne dm), die man leicht verwechselt */
function neighbourUnit(rng: Rng, e: Est): Unit {
  // Stufe 2 übt benachbarte Einheiten; bei Längen gehört der Dezimeter dazu.
  const units = [...UNITS_OF[e.qty]].reverse();
  const index = units.indexOf(e.unit);
  const candidates = [units[index - 1], units[index + 1]].filter((unit): unit is Unit => Boolean(unit));
  return pick(rng, candidates);
}

/** Zahl und Einheit zusammen: richtige Angabe + Ablenker, die mindestens Faktor 10 danebenliegen */
function valueOptions(rng: Rng, e: Est, wanted?: number): { options: string[]; answer: number; parts: { n: number; unit: Unit; value: number }[] } | null {
  const n = e.v / e.unit.f;
  const units = everydayUnits(e.qty);
  // Kandidaten: gleiche Zahl mit anderer Einheit, dieselbe Einheit mit Zahl mal/durch 10 oder 100
  const pool = new Map<string, { n: number; unit: Unit; value: number }>();
  for (const unit of units.filter((unit) => unit !== e.unit)) pool.set(`${fmt(n)} ${unit.sym}`, { n, unit, value: n * unit.f });
  for (const k of [-3, -2, -1, 1, 2, 3]) {
    const other = scaled(n, 10, k);
    if (Number.isInteger(other) && other > 0 && other * e.unit.f <= 1e12) pool.set(q(other * e.unit.f, e.unit), { n: other, unit: e.unit, value: other * e.unit.f });
  }
  const correct = { label: q(e.v, e.unit), part: { n, unit: e.unit, value: e.v } };
  const lows = shuffle(rng, [...pool.entries()].filter(([, part]) => part.value < e.v));
  const highs = shuffle(rng, [...pool.entries()].filter(([, part]) => part.value > e.v));
  // Wert-Rang der richtigen Angabe gleichverteilt: erst den Rang ziehen, dann Ablenker darunter/darüber
  const ranks = shuffle(rng, [0, 1, 2, 3]).filter((rank) => rank <= lows.length && 3 - rank <= highs.length);
  if (wanted !== undefined && !ranks.includes(wanted)) return null;
  const rank = wanted ?? (ranks.length ? ranks[0] : Math.min(lows.length, 3));
  const chosen = [...lows.slice(0, rank), ...highs.slice(0, 3 - rank)];
  if (chosen.length < 3) chosen.push(...[...lows.slice(rank), ...highs.slice(3 - rank)].slice(0, 3 - chosen.length));
  const entries = shuffle(rng, [[correct.label, correct.part] as const, ...chosen] as (readonly [string, { n: number; unit: Unit; value: number }])[]);
  return {
    options: entries.map(([label]) => label),
    answer: entries.findIndex(([, part]) => part.value === e.v),
    parts: entries.map(([, part]) => part),
  };
}

const groesseEinheitPassend: BlockDef = {
  id: "groesse-einheit-passend",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 3) {
      const wanted = randInt(rng, 0, 3);
      let e = pick(rng, EST.filter((item) => item.qty !== "geld"));
      let built = valueOptions(rng, e, wanted);
      for (let i = 0; i < 60 && !built; i++) {
        e = pick(rng, EST.filter((item) => item.qty !== "geld"));
        built = valueOptions(rng, e, wanted);
      }
      built = built ?? valueOptions(rng, e)!;
      const { options, answer, parts } = built;
      const wrong = parts.map((part, option) => ({ option, ...wrongSizeWhy(e, part.n, part.unit, part.value, 1) }));
      const other = parts.findIndex((part) => part.value !== e.v);
      return {
        context: "alltag: " + e.id,
        steps: [{
          instruction: "Welche Angabe passt? Zahl und Einheit müssen zusammen stimmen.",
          content: [text(e.say[0], selW(options, answer, wrong), e.say[1])],
          hint: sizeHint(e, options[other], parts[other].unit),
          explanation: estText(e) + (e.ref ? ` Zum Vergleich: ${e.ref}` : ""),
          worked: [
            W("Vorstellen", `Zahl **und** Einheit zählen. Stell es dir genau vor: ${plainLabel(e)}.${e.ref ? ` Zum Vergleich: ${e.ref}` : ""}`),
            WC("Angaben prüfen", "Diese Angaben passen nicht:", parts.map((part, i) => ({ part, i })).filter(({ i }) => i !== answer).map(({ part, i }) => `${options[i]} → viel zu ${sizeAdjectives(e)[part.value > e.v ? 0 : 1]}`)),
            WC("Passende Angabe", `${capitalize(ONE[e.unit.sym])}.`, [`**${q(e.v, e.unit)}**`]),
          ],
        }],
      };
    }
    const pool = level === 1 ? EST.filter((item) => item.easy) : EST;
    const [a, b] = pickDistinct(rng, pool.filter((item) => item.v / item.unit.f >= 1), 2, 1);
    const shown = [a, b].map((e) => (level === 1 ? shuffle(rng, everydayUnits(e.qty)) : [e.unit, neighbourUnit(rng, e)].sort((x, y) => x.f - y.f)));
    const content = [a, b].map((e, i) => unitSentence(e, shown[i], level === 1 ? i : 2 * i + 2));
    const neighbourLine = (e: Est, units: Unit[]) => {
      const other = units.find((unit) => unit !== e.unit)!;
      const n = e.v / e.unit.f;
      const adj = sizeAdjectives(e)[other.f > e.unit.f ? 0 : 1];
      return WC("Gegenprobe", `Mit ${other.sym} wäre es viel zu ${adj}: ${ONE[other.sym]} – ${fmt(n)} davon passen nicht.`, [`${fmt(n)} ${other.sym} – viel zu ${adj}`]);
    };
    return {
      context: "alltag: " + a.id,
      steps: [{
        instruction: level === 1 ? "Wähle die passende Einheit." : "Welche Einheit passt? Überlege genau.",
        content,
        hint: fitHint(a, shown[0]),
        explanation: `${estText(a)} ${estText(b)}`,
        worked: level === 1
          ? [fitW(a), fitW(b)]
          : [
            W("Vergleichen", "Die Einheiten zur Auswahl liegen nah beieinander. Vergleiche genau mit etwas, das du kennst."),
            fitW(a),
            neighbourLine(a, shown[0]),
            fitW(b),
            neighbourLine(b, shown[1]),
          ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// groesse-schaetzen-anker

function anchorOptions(rng: Rng, e: Est, level: Level, rank?: number): { options: string[]; answer: number; values: number[] } {
  const valid = (values: number[]) => values.every((value) => Number.isInteger(value) && value > 0);
  if (level === 1) {
    // weit auseinander: Faktor 100 (Zeit: 60), in der jeweils passenden Einheit
    const base = e.qty === "zeit" ? 60 : 100;
    const sets = [[0, 1, 2], [-1, 0, 1], [-2, -1, 0]].map((ks) => ks.map((k) => scaled(e.v, base, k)))
      .filter((values) => valid(values) && values.every((value) => value / niceUnit(value, e.qty).f <= 100_000));
    const values = pick(rng, sets);
    return { options: values.map((value) => niceText(value, e.qty)), answer: values.indexOf(e.v), values };
  }
  if (level === 2) {
    // Faktor 10; kleinere Werte, die in dieser Einheit keine ganze Zahl sind, stehen in der passenden kleineren Einheit (20 cm statt 0,2 m)
    const sets = [[0, 1, 2], [-1, 0, 1], [-2, -1, 0]].map((ks) => ks.map((k) => scaled(e.v, 10, k)))
      .filter((values) => valid(values) && values.every((value) => value / niceUnit(value, e.qty).f <= 100_000));
    const values = pick(rng, sets);
    return { options: values.map((value) => (canWrite(value, e.unit, 2) ? q(value, e.unit) : niceText(value, e.qty))), answer: values.indexOf(e.v), values };
  }
  // verschiedene Einheiten gemischt: erst umrechnen, dann vergleichen
  const okValue = (value: number) => Number.isInteger(value) && value > 0 && everydayUnits(e.qty).some((unit) => whole(value, unit) && value / unit.f >= 1 && value / unit.f <= 100_000);
  const lower = shuffle(rng, [-3, -2, -1].map((k) => scaled(e.v, 10, k)).filter(okValue));
  const upper = shuffle(rng, [1, 2, 3].map((k) => scaled(e.v, 10, k)).filter(okValue));
  const below = rank === undefined ? undefined : Math.min(rank, lower.length);
  const others = below === undefined
    ? shuffle(rng, [...lower, ...upper]).slice(0, 3)
    : [...lower.slice(0, below), ...upper.slice(0, 3 - below)];
  const units = everydayUnits(e.qty);
  const show = (value: number, avoid?: Unit) => {
    const fitting = units.filter((unit) => whole(value, unit) && value / unit.f >= 1 && value / unit.f <= 100_000);
    const preferred = fitting.filter((unit) => unit !== avoid);
    return q(value, pick(rng, preferred.length ? preferred : fitting));
  };
  const entries = [{ label: show(e.v, e.unit), value: e.v }, ...others.map((value) => ({ label: show(value), value }))];
  entries.sort((a, b) => a.label.localeCompare(b.label, "de", { numeric: true }));
  return { options: entries.map((entry) => entry.label), answer: entries.findIndex((entry) => entry.value === e.v), values: entries.map((entry) => entry.value) };
}

const groesseSchaetzenAnker: BlockDef = {
  id: "groesse-schaetzen-anker",
  levels: [1, 2, 3],
  generate(level, rng) {
    let e = pick(rng, EST.filter((item) => item.qty !== "geld"));
    let { options, answer, values } = anchorOptions(rng, e, level);
    // Wert-Rang der richtigen Angabe gleichverteilt (nicht immer „mittlerer Wert“), Länge der Schreibweise verrät nichts:
    // neu ziehen, bis der zufällig gewünschte Rang erreicht ist; die eindeutig kürzeste Lösung nur mit p = 0,08 annehmen
    const targetOf = () => randInt(rng, 0, level === 3 ? 3 : 2);
    let target = targetOf();
    for (let i = 0; i < 400; i++) {
      const rank = values.filter((value) => value < e.v).length;
      const lengths = options.map((label) => label.length);
      const uniqueShortest = lengths[answer] < Math.min(...lengths.filter((_, j) => j !== answer));
      const mixedOk = level !== 3 || new Set(options.map((label) => label.split(" ").pop())).size >= 2;
      if (rank === target && mixedOk && (!uniqueShortest || rng() < 0.08)) break;
      if (i % 8 === 7) { e = pick(rng, EST.filter((item) => item.qty !== "geld")); target = targetOf(); }
      ({ options, answer, values } = anchorOptions(rng, e, level, level === 3 ? target : undefined));
    }
    // Reihenfolge mischen: die richtige Angabe ist weder immer die kleinste noch immer an derselben Stelle
    const order = shuffle(rng, options.map((_, i) => i));
    const answerLabel = options[answer];
    options = order.map((i) => options[i]);
    values = order.map((i) => values[i]);
    answer = options.indexOf(answerLabel);
    const nice = (value: number) => niceText(value, e.qty);
    const mixedUnits = options.some((label, i) => nice(values[i]) !== label);
    const compareRow = level === 3 && mixedUnits ? 2 : 1;
    const mistakes = options.map((label, option) => {
      const value = values[option];
      const unit = UNITS_OF[e.qty].find((item) => item.sym === label.split(" ").pop()) ?? e.unit;
      return {
        option,
        ...wrongSizeWhy(e, value / unit.f, unit, value, compareRow),
        short: `Die passende Angabe ist ${options[answer]}.`,
      };
    });
    // für den Tipp: eine Angabe, die nicht die Lösung ist
    const other = options.findIndex((label, i) => i !== answer && label.split(" ").pop() !== e.unit.sym);
    const otherIndex = other >= 0 ? other : (answer + 1) % options.length;
    return {
      context: "schaetzen: " + e.id,
      intro: [text({ bold: "Zum Vergleich: " }, e.ref)],
      steps: [{
        instruction: level === 3 ? "Welcher Wert passt? Achte auf die Einheiten." : "Welcher Wert passt? Schätze mit der Vergleichsgröße.",
        content: [text(e.say[0], selW(options, answer, mistakes), e.say[1])],
        hint: level === 3
          ? `Für ${options[otherIndex]}: Wie viel sind das in ${e.unit.sym}? Vergleiche dann mit der Vergleichsgröße.`
          : `Zu ${options[otherIndex]}: ${capitalize(e.ref)} Passt das zusammen?`,
        explanation: `${estText(e)} Vergleich: ${e.ref}`,
        worked: [
          W("Vergleichsgröße", e.ref),
          ...(level === 3 && mixedUnits
            ? [WC("Umrechnen", "Die Angaben haben verschiedene Einheiten. Rechne sie in eine Einheit um, die du dir gut vorstellen kannst.", options.flatMap((label, i) => {
              const source = UNITS_OF[e.qty].find((unit) => unit.sym === label.split(" ").pop()) ?? e.unit;
              const target = niceUnit(values[i], e.qty);
              if (source.sym === target.sym) return [];
              const amount = values[i] / source.f;
              const factorValue = Math.max(source.f, target.f) / Math.min(source.f, target.f);
              const operation = target.f > source.f ? ":" : "·";
              return [`${fmt(amount)} ${source.sym} ${operation} ${fmt(factorValue)} = ${nice(values[i])}`];
            }), {
              t: "table", head: [["Angabe"], ["umgerechnet"]], rows: options.map((label, i) => [[label], [nice(values[i]) === label ? "–" : nice(values[i])]]),
            })]
            : []),
          WC("Vergleichen", `Vergleiche die Situation „${plainLabel(e)}“ mit der Vergleichsgröße.`, options.map((label, i) => ({ label, i })).filter(({ i }) => i !== answer).map(({ label, i }) => `${label} → viel zu ${sizeAdjectives(e)[values[i] > e.v ? 0 : 1]}`)),
          anchorComparisonLine(e, options[answer]),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// groesse-gegenstand-zuordnen

const groesseGegenstandZuordnen: BlockDef = {
  id: "groesse-gegenstand-zuordnen",
  levels: [1, 2, 3],
  generate(level, rng) {
    const uniqueValues = (pool: Est[]) => {
      const seen = new Set<string>();
      return shuffle(rng, pool).filter((item) => {
        const key = `${item.qty}:${item.v}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    };
    const makeItems = () => {
      if (level === 3) {
        const chosen = pickDistinct(rng, uniqueValues(EST), 5, 3);
        return new Set(chosen.map((item) => item.qty)).size < 2 ? pickDistinct(rng, uniqueValues(EST), 5, 3) : chosen;
      }
      const qty = pick(rng, ["laenge", "masse", "zeit"] as Qty[]);
      return pickDistinct(rng, uniqueValues(EST.filter((item) => item.qty === qty)), level === 1 ? 3 : pick(rng, [4, 5]), level === 1 ? 4 : 3);
    };
    let items = makeItems();
    for (let attempt = 0; attempt < 50 && level === 3 && new Set(items.map((item) => item.qty)).size < 2; attempt++) items = makeItems();
    const node = matchNode(rng, items.map((item) => ({ left: item.label, right: q(item.v, item.unit) })));
    const qtys = QTY_ORDER.filter((qty) => items.some((item) => item.qty === qty));
    const rowOfQty = (qty: Qty) => 1 + qtys.indexOf(qty);
    const pairs = items.flatMap((item) => {
      const same = items.filter((other) => other !== item && other.qty === item.qty);
      const cross = items.filter((other) => other.qty !== item.qty).map((foreign) => ({
        left: item.label, right: q(foreign.v, foreign.unit),
        message: `${q(foreign.v, foreign.unit)} ist keine Angabe für ${QTY_ARTICLE[item.qty]}.`,
        why: `${foreign.unit.sym} ist eine Einheit für ${QTY_ARTICLE[foreign.qty]}. Bei „${plainLabel(item)}“ geht es aber um ${QTY_ARTICLE[item.qty]}.`,
        tag: "andere Größe", rule: "Zuerst nach der Größenart sortieren: Länge, Gewicht, Zeit, Geld.",
        next: "Sortiere zuerst: Welche Angaben sind Längen, Gewichte, Zeiten oder Preise?", row: 0,
        short: `${q(foreign.v, foreign.unit)} ist ${QTY_ONE[foreign.qty]} – gesucht ist ${QTY_ONE[item.qty]}.`,
      }));
      return [...cross, ...same.map((other) => {
      const smaller = item.v < other.v;
      const [a, b] = [plainLabel(item), plainLabel(other)];
      const numbersOnly = item.unit !== other.unit && (item.v / item.unit.f < other.v / other.unit.f) !== smaller;
      const compareUnit = niceUnit(Math.min(item.v, other.v), item.qty);
      const itemAmount = q(item.v, compareUnit);
      const otherAmount = q(other.v, compareUnit);
      const statement = (entry: Est) => `${entry.say[0]}${q(entry.v, entry.unit)}${entry.say[1]}`;
      return {
        left: item.label, right: q(other.v, other.unit),
        message: numbersOnly ? "Achte auf die Einheiten, nicht nur auf die Zahlen." : `${q(other.v, other.unit)} passt besser zu einem anderen Gegenstand.`,
        why: numbersOnly
          ? `Du hast wohl nur die Zahlen verglichen. ${statement(item)} ${statement(other)} In derselben Einheit sind das ${itemAmount} und ${otherAmount}; deshalb gehört die kleinere Angabe zu „${smaller ? a : b}“.`
          : `Vergleiche die vollständigen Angaben: ${statement(item)} ${statement(other)} In derselben Einheit sind das ${itemAmount} und ${otherAmount}. Die ${smaller ? "kleinere" : "größere"} Angabe gehört zu „${a}“; ${q(other.v, other.unit)} passt deshalb nicht dazu.`,
        tag: numbersOnly ? "nur Zahlen verglichen" : `zu ${smaller ? "groß" : "klein"}`,
        rule: numbersOnly ? "Erst in dieselbe Einheit umrechnen, dann vergleichen." : "Das Kleinste gehört zum Kleinsten, das Größte zum Größten.",
        next: numbersOnly ? "Rechne die Angaben in dieselbe Einheit um, bevor du sie der Größe nach ordnest." : "Ordne die Gegenstände der Größe nach – und die Angaben auch.",
        row: rowOfQty(item.qty),
        short: `${q(other.v, other.unit)} gehört zu „${b}“.`,
      };
      })];
    });
    const orderLines = qtys.map((qty) => {
      const list = items.filter((item) => item.qty === qty).sort((x, y) => x.v - y.v);
      if (list.length === 1) return WC(QTY_NAME[qty], `Nur „${list[0].label}“ – dazu passt nur eine Angabe.`, [`${plainLabel(list[0])} → ${q(list[0].v, list[0].unit)}`]);
      return WC(`${QTY_NAME[qty]} ordnen`, "Gegenstände und Angaben der Größe nach. Das Kleinste gehört zum Kleinsten.",
        [list.map((item) => plainLabel(item)).join(" < "), list.map((item) => q(item.v, item.unit)).join(" < ")]);
    });
    const [firstItem, secondItem] = items;
    const [bigItem, smallItem] = firstItem.unit.f >= secondItem.unit.f ? [firstItem, secondItem] : [secondItem, firstItem];
    const compareHint = bigItem.unit === smallItem.unit
      ? `Vergleiche ${q(firstItem.v, firstItem.unit)} und ${q(secondItem.v, secondItem.unit)}: Welche Zahl ist kleiner?`
      : `Vergleiche ${q(firstItem.v, firstItem.unit)} und ${q(secondItem.v, secondItem.unit)}: Wie viele ${smallItem.unit.sym} sind ${q(bigItem.v, bigItem.unit)}?`;
    return {
      steps: [{
        instruction: "Welche Angabe passt zu welchem Gegenstand? Ordne zu.",
        content: [withMatchMistakes(node, pairs)],
        worked: [
          level === 3
            ? W("Nach Größenart sortieren", "Welche Angaben sind Längen, Gewichte, Zeiten oder Preise? Nur innerhalb einer Größenart musst du genauer überlegen.")
            : W("Vorgehen", "Ordne die Gegenstände der Größe nach und die Angaben auch. Achte bei den Angaben auf die Einheiten."),
          ...orderLines,
        ],
        hint: level === 3
          ? `${tipLabel(items[0])}: Welche der ${items.length} Angaben hat die richtige Größenart und einen passenden Wert?`
          : compareHint,
        explanation: items.map((item) => `${item.label}: ${q(item.v, item.unit)}`).join("; "),
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// groesse-schaetzen-hochrechnen

type ScaleTask = { intro: string; question: string; answer: number; unit: string; /** S1-Tipp mit den Zahlen dieser Aufgabe */ hint: string; /** Tipp nach dem ersten Fehler: erster Rechenschritt mit Ergebnis */ retry?: string; explanation: string; mistakes: Mistake[]; worked: WorkedLine[];
  /** Sachskizze zur Aufgabe (zählt nicht zum Fingerabdruck) und dieselbe Skizze mit Ergebnis für die letzte Lösungswegzeile */
  sketch?: { task: Content; solved: Content } };

/**
 * Haus mit n Stockwerken (je 3 m) und Dach in der Seitenansicht, maßstäblich: unterstes Stockwerk „3 m“, Dach mit seiner Höhe,
 * Gesamthöhe „?“ (im Lösungsweg mit Ergebnis). Breite wächst mit der Höhe, damit hohe Häuser nicht zum Strich werden.
 */
function houseSketch(n: number, roof: number, total: string): Content {
  const width = Math.max(10, 2 * n), wall = 3 * n;
  const node = gableRoof({ size: { width, wall, roof }, floors: n, windows: true, roofHeight: `${roof} m`, total });
  const k = Math.min(6 / width, 4.8 / (wall + roof));
  // Höhe eines Stockwerks links am untersten Stockwerk (wie wallHeight in gableRoof: x0 = 1,4, Boden 0,6)
  return { ...node, items: [...node.items, { k: "dim", from: [1.4, 0.6], to: [1.4, 0.6 + 3 * k], offset: 0.85, label: "3 m" }] };
}

interface Scale {
  id: string;
  /** Aufgabe für n; liefert Satz, Ergebnis (in Zieleinheit), Zieleinheit, Lösungsweg und typische Fehler */
  make: (rng: Rng) => ScaleTask;
}

/** Stufe 1: n gleiche Teile zu je per */
function l1Scale(n: number, per: number, unit: string, intro: string, question: string, one: string, many: string): ScaleTask {
  const answer = n * per;
  return {
    intro, question, answer, unit,
    hint: `${n} ${many} zu je ${per} ${unit}: Wie oft kommt ${per} ${unit} vor?`,
    explanation: `${n} · ${per} ${unit} = ${fmt(answer)} ${unit}`,
    worked: [
      WC("Ein Teil", "Das weißt du schon.", [`${capitalize(one)}: etwa ${per} ${unit}`]),
      WC("Wie oft?", `Es gibt ${n} Teile; für jedes Teil rechnest du mit etwa ${per} ${unit}.`, [`${n}-mal ${per} ${unit}`]),
      WC("Malnehmen", "Viele gleiche Teile rechnest du mit Malnehmen zusammen.", [`${n} · ${per} ${unit} = **${fmt(answer)} ${unit}**`]),
    ],
    mistakes: [
      mk(n + per, "Du hast addiert. Du musst vervielfachen – also malnehmen.",
        `Die Anzahl ${n} und die Größe eines Teils (${per} ${unit}) darfst du nicht addieren. Gesucht sind ${n} gleiche Teile zu je ${per} ${unit}.`,
        { tag: "addiert", rule: "Viele gleiche Teile zusammen: malnehmen.", next: `${per} ${unit} + ${per} ${unit} + … (${n}-mal) rechnest du schneller mit Malnehmen.`, row: 1, short: `${n} · ${per}, nicht ${n} + ${per}.` }),
      mk(per, `Das ist nur ${one}.`,
        `${per} ${unit} sind nur ${one}. Gefragt ist die Größe von allen ${n} ${many} zusammen.`,
        { tag: "nur ein Teil", next: "Es sind mehrere gleiche Teile – wie oft kommt eines vor?", row: 1, short: `Das ist nur ${one} – es sind ${n} ${many}.` }),
      mk((n - 1) * per, `Fast – du hast ${per} ${unit} einmal zu wenig genommen.`,
        `${fmt((n - 1) * per)} ${unit} sind ${n - 1}-mal ${per} ${unit}. Du brauchst aber ${n}-mal ${per} ${unit}.`,
        { tag: "einmal zu wenig", next: `Zähle in ${per}er-Schritten und zähle dabei die Schritte mit.`, row: 2, short: `Das sind nur ${n - 1}-mal ${per} ${unit}.` }),
      mk((n + 1) * per, `Fast – du hast ${per} ${unit} einmal zu oft genommen.`,
        `${fmt((n + 1) * per)} ${unit} sind ${n + 1}-mal ${per} ${unit}. Du brauchst aber nur ${n}-mal ${per} ${unit}.`,
        { tag: "einmal zu viel", next: `Zähle in ${per}er-Schritten und zähle dabei die Schritte mit.`, row: 2, short: `Das sind ${n + 1}-mal ${per} ${unit}.` }),
      mk(n * per * 10, "Da ist eine Null zu viel.",
        `${fmt(n * per * 10)} wäre ${n * 10}-mal ${per}.`,
        { tag: "Null zu viel", rule: "Mit Nullen: erst ohne die Nullen rechnen, dann alle Nullen wieder anhängen.", next: "Rechne noch einmal: zuerst ohne die Nullen, dann alle Nullen anhängen.", row: 2, short: "Da ist eine Null zu viel angehängt." }),
    ],
  };
}

/** Stufe 2: n gleiche Teile zu je per + ein Teil extra, das nur einmal vorkommt */
function l2Scale(n: number, per: number, extra: number, unit: string, intro: string, question: string,
  names: { part: string; parts: string; extra: string; extraAcc: string; forgot: string }, explanation: string): ScaleTask {
  const answer = n * per + extra;
  const ein = ["Flasche", "Runde", "Woche", "Stufe"].includes(names.part) ? "eine" : "ein";
  const Extra = names.extra[0].toUpperCase() + names.extra.slice(1);
  const ExtraAcc = names.extraAcc[0].toUpperCase() + names.extraAcc.slice(1);
  const sameAs = unit === "g" || unit === "kg"
    ? "wiegt nicht genauso viel wie"
    : unit === "min"
      ? "dauert nicht genauso lange wie"
      : /\bhoch\b/i.test(question) || /\bHöhe\b/i.test(question)
        ? "ist nicht genauso hoch wie"
        : "ist nicht genauso lang wie";
  const order = "Erst die gleichen Teile malnehmen, dann das Extra-Teil einmal addieren.";
  const unitInText = unit === "Tage" ? "Tagen" : unit;
  return {
    intro, question, answer, unit,
    hint: `${n} ${names.parts} zu je ${per} ${unitInText}, dazu ${names.extra} mit ${extra} ${unitInText}: Was rechnest du zuerst?`,
    retry: `${n} · ${per} ${unit} = ${fmt(n * per)} ${unit}. Was kommt für ${names.extraAcc} noch dazu?`,
    explanation,
    worked: [
      WC("Gleiche Teile", `${n} ${names.parts} mit je ${per} ${unit}: Das rechnest du mit Malnehmen.`, [`${n} · ${per} ${unit} = ${fmt(n * per)} ${unit}`]),
      WC("Einmal dazu", `${Extra} gibt es nur einmal.`, [`+ ${extra} ${unit}`]),
      WC("Addieren", "Beides zusammen ergibt die ganze Größe.", [`${fmt(n * per)} ${unit} + ${extra} ${unit} = **${fmt(answer)} ${unit}**`]),
    ],
    mistakes: [
      mk(n * per, names.forgot,
        `Die ${n} ${names.parts} hast du richtig ausgerechnet. ${Extra} gehört auch dazu und kommt noch einmal dazu.`,
        { tag: "Extra-Teil vergessen", rule: order, next: "Überlege, was außer den gleichen Teilen noch dazugehört.", row: 2, short: `Hier fehlt noch ${names.extra} mit ${extra} ${unit}.` }),
      mk(n * (per + extra), `${ExtraAcc} gibt es nur einmal.`,
        `Du hast ${names.extraAcc} bei ${ein === "eine" ? "jeder" : "jedem"} ${names.part} mitgezählt, also ${n}-mal. Es gibt ${names.extraAcc} aber nur einmal.`,
        { tag: `${n}-mal gezählt`, rule: order, next: `Rechne erst die ${n} ${names.parts} aus und addiere dann einmal ${extra} ${unit}.`, row: 1, short: `${Extra} zählt nur einmal, nicht ${n}-mal.` }),
      mk((n + 1) * per, `${Extra} ${sameAs} ${ein} ${names.part}.`,
        `Du hast ${names.extraAcc} so gezählt, als wäre es noch ${ein} ${names.part} mit ${per} ${unit}. ${Extra} hat aber ${extra} ${unit}.`,
        { tag: "wie ein Teil gezählt", next: `Nimm für ${names.extraAcc} die ${extra} ${unit} aus der Aufgabe.`, row: 1, short: `${Extra} hat ${extra} ${unit}, nicht ${per} ${unit}.` }),
      mk(n + per + extra, "Du hast nur addiert. Die gleichen Teile musst du malnehmen.",
        `${n} ist keine Größe, sondern die Anzahl der ${names.parts}. ${n} ${names.parts} mit je ${per} ${unit} sind ${n}-mal ${per} ${unit}.`,
        { tag: "nur addiert", rule: order, next: "Rechne zuerst mal, dann plus.", row: 0, short: `${n} ist die Anzahl: ${n} · ${per}, nicht ${n} + ${per}.` }),
      mk((n - 1) * per + extra, `Fast – ${ein} ${names.part} fehlt.`,
        `Du hast nur ${n - 1}-mal ${per} ${unit} gerechnet. Es sind aber ${n} ${names.parts}.`,
        { tag: "ein Teil zu wenig", next: `Rechne die ${names.parts} noch einmal und addiere dann ${extra} ${unit}.`, row: 0, short: `Das sind nur ${n - 1} ${names.parts}.` }),
      mk((n + 1) * per + extra, `Fast – ${ein} ${names.part} zu viel.`,
        `Du hast ${n + 1}-mal ${per} ${unit} gerechnet. Es sind aber nur ${n} ${names.parts}.`,
        { tag: "ein Teil zu viel", next: `Rechne die ${names.parts} noch einmal und addiere dann ${extra} ${unit}.`, row: 0, short: `Das sind ${n + 1} ${names.parts}.` }),
      mk(extra, `Das ist nur ${names.extra}.`, `Du hast nur ${names.extraAcc} hingeschrieben. Die ${n} ${names.parts} gehören auch dazu.`,
        { tag: "nur das Extra-Teil", rule: order, next: `Rechne die ${n} ${names.parts} aus und addiere.`, row: 2, short: `Das ist nur ${names.extra}.` }),
      mk(n * extra + per, `Vertauscht: Nicht ${names.extra}, sondern ${ein === "eine" ? "die" : ["Stockwerk", "Buch", "Fahrrad"].includes(names.part) ? "das" : "der"} ${names.part} kommt ${n}-mal vor.`,
        `Du hast ${extra} ${unit} ${n}-mal genommen. Es gibt aber ${n} ${names.parts} mit je ${per} ${unit} und nur einmal ${names.extraAcc} mit ${extra} ${unit}.`,
        { tag: "vertauscht", rule: order, next: "Überlege: Welches Teil gibt es mehrmals, welches nur einmal?", row: 0, short: `${per} ${unit} kommt ${n}-mal vor, nicht ${extra} ${unit}.` }),
    ],
  };
}

/** Stufe 3: n · per in der kleinen Einheit, dann durch f in die gefragte Einheit */
function l3Scale(n: number, per: number, small: Unit, big: Unit, intro: string, question: string, explanation: string, extra: Mistake[] = [], hint?: string, retry?: string): ScaleTask {
  const f = factor(big, small);
  const prod = n * per;
  const answer = prod / f;
  // ist die Lösung zufällig die Umrechnungszahl, nennt die Erklärung sie nicht
  const line = answer === f ? `schau in der Einheitentafel nach, wie viele ${small.name} ein ${UNIT_WORD[big.sym]} hat` : convertLine(big, small);
  const fText = answer === f ? "die Umrechnungszahl" : fmt(f);
  const rule = answer === f ? "In die größere Einheit: durch die Umrechnungszahl teilen." : `Von ${small.sym} in ${big.sym}: durch ${fmt(f)}.`;
  const wrongFactors = (big.qty === "zeit" ? [10, 100] : [10, 100, 1000]).filter((x) => x !== f && x !== answer).map((x) => mk(prod / x, `Du hast durch ${fmt(x)} geteilt – die Umrechnungszahl stimmt nicht.`,
    `Das Malnehmen stimmt. Beim Umrechnen in ${big.sym} teilst du aber nicht durch ${fmt(x)}, denn ${line}.`,
    { tag: "falsche Umrechnungszahl", rule, next: "Teile durch die richtige Umrechnungszahl.", row: 1, short: `Durch ${fmt(f)} teilen, nicht durch ${fmt(x)}.` }));
  // Bei f = 1000 beginnt die formatierte Zwischenzahl mit der gesuchten Zahl (12 000 g bei 12 kg).
  // Dann bleibt der erste Schritt ohne Ergebnis, damit die gesuchte Zahl nicht sichtbar wird.
  const defaultRetry = f === 1000
    ? `${fmt(n)} · ${per} ${small.sym}. Teile das Ergebnis dann durch die Umrechnungszahl.`
    : `${fmt(n)} · ${per} ${small.sym} = ${fmt(prod)} ${small.sym}. Teile das dann durch die Umrechnungszahl in ${big.sym}.`;
  return {
    intro, question, answer, unit: big.sym,
    hint: hint ?? `In ${big.sym} gefragt: Was ergeben ${fmt(n)} mal ${per} ${small.sym}?`,
    retry: retry ?? defaultRetry,
    explanation,
    worked: [
      WC("Kleine Einheit", "Rechne zuerst in der Einheit aus der Aufgabe: viele gleiche Teile, also mal.", [`${fmt(n)} · ${per} ${small.sym} = ${fmt(prod)} ${small.sym}`]),
      WC("Umrechnungszahl", `Gefragt sind ${big.name}. In die größere Einheit teilst du.`, [convertLine(big, small)]),
      WC("Umrechnen", "Teile durch die Umrechnungszahl.", [`${fmt(prod)} ${small.sym} : ${fmt(f)} = **${fmt(answer)} ${big.sym}**`]),
    ],
    mistakes: atRow(0, [
      mk(prod, `Das ist das Ergebnis in ${small.sym}. Rechne noch in ${big.sym} um.`,
        `Das Malnehmen stimmt, aber dein Ergebnis ist noch in ${small.name}. Gefragt sind ${big.name}.`,
        { tag: "nicht umgerechnet", rule, next: `${capitalize(line)} – teile deshalb noch durch ${fText}.`, row: 2, short: `Das sind ${small.name}; noch durch ${fmt(f)} teilen.` }),
      ...(f <= 100 ? [mk(prod * f, "Falsche Richtung: In die größere Einheit wird die Zahl kleiner.",
        `Du hast malgenommen. ${big.name} sind größer als ${small.name} – davon brauchst du weniger Stück.`,
        { tag: "falsche Richtung", rule: "In die größere Einheit wird die Zahl kleiner: teilen.", next: "Teile durch die Umrechnungszahl, statt malzunehmen.", row: 1, short: `Geteilt durch ${fmt(f)}, nicht mal ${fmt(f)}.` })] : []),
      ...(n % 10 === 0 || per % 10 === 0 ? [mk(answer / 10, "Beim Malnehmen ist eine Null verloren gegangen.",
        `Beim Malnehmen von ${fmt(n)} · ${per} fehlt am Ende eine Null.`,
        { tag: "Null verloren", rule: "Mit Nullen: erst ohne die Nullen rechnen, dann alle Nullen wieder anhängen.", next: "Rechne das Malnehmen noch einmal: erst ohne die Nullen, dann alle Nullen anhängen.", row: 0, short: "Beim Malnehmen fehlt eine Null." })] : []),
      ...(Number.isInteger(n / per) && n !== per * f ? [mk(n / per, "Du hast geteilt. Es sind viele gleiche Teile – nimm mal.",
        `Es sind ${fmt(n)} gleiche Teile, und jedes hat ${per} ${small.sym}. Zusammen sind das ${fmt(n)}-mal ${per} ${small.sym} – also malnehmen, nicht teilen.`,
        { tag: "geteilt", rule: "Viele gleiche Teile zusammen: malnehmen.", next: "Nimm mal statt zu teilen – danach rechnest du um.", row: 0, short: `${fmt(n)} · ${per}, nicht ${fmt(n)} : ${per}.` })] : []),
      ...wrongFactors,
      ...(n >= 10 && n % 10 !== 0 ? [mk(((n - (n % 10)) * per) / f, "Beim Malnehmen fehlt ein Teil.",
        `Du hast nur ${n - (n % 10)} · ${per} gerechnet. Es sind aber ${fmt(n)} Teile – die ${n % 10} Einer gehören auch dazu.`,
        { tag: "Teil vergessen", next: "Rechne das Malnehmen mit allen Stellen noch einmal.", row: 0, short: `Die ${n % 10} Einer von ${fmt(n)} fehlen.` })] : []),
      mk(n + per, "Du hast addiert. Es sind viele gleiche Teile – nimm mal.",
        `Es sind ${fmt(n)} gleiche Teile, und jedes hat ${per} ${small.sym}. Zusammen sind das ${fmt(n)}-mal ${per} ${small.sym}.`,
        { tag: "addiert", rule: "Viele gleiche Teile zusammen: malnehmen.", next: `Rechne erst mal, dann in ${big.sym} um.`, row: 0, short: `${fmt(n)} · ${per}, nicht ${fmt(n)} + ${per}.` }),
      ...extra,
    ]),
  };
}

const SCALE_L1: Scale[] = [
  { id: "stockwerk", make: (rng) => { const n = randInt(rng, 2, 12); return l1Scale(n, 3, "m", "Ein Stockwerk ist etwa 3 m hoch.", `Wie hoch ist ein Haus mit ${n} Stockwerken etwa?`, "ein Stockwerk", "Stockwerke"); } },
  { id: "treppe", make: (rng) => { const n = randInt(rng, 5, 16); return l1Scale(n, 20, "cm", "Eine Treppenstufe ist etwa 20 cm hoch.", `Wie hoch ist eine Treppe mit ${n} Stufen etwa?`, "eine Stufe", "Stufen"); } },
  { id: "schritte", make: (rng) => { const n = randInt(rng, 4, 20); return l1Scale(n, 50, "cm", "Ein Schritt von dir ist etwa 50 cm lang.", `Wie lang sind ${n} Schritte etwa?`, "ein Schritt", "Schritte"); } },
  { id: "schokolade", make: (rng) => { const n = randInt(rng, 2, 14); return l1Scale(n, 100, "g", "Eine Tafel Schokolade wiegt 100 g.", `Wie schwer sind ${n} Tafeln?`, "eine Tafel", "Tafeln"); } },
  { id: "aepfel", make: (rng) => { const n = randInt(rng, 2, 14); return l1Scale(n, 200, "g", "Ein Apfel wiegt etwa 200 g.", `Wie schwer sind ${n} Äpfel etwa?`, "ein Apfel", "Äpfel"); } },
  { id: "stau", make: (rng) => { const n = randInt(rng, 5, 25); return l1Scale(n, 4, "m", "Ein Auto ist etwa 4 m lang.", `Im Stau stehen ${n} Autos dicht hintereinander. Wie lang ist die Schlange etwa?`, "ein Auto", "Autos"); } },
  { id: "serie", make: (rng) => { const n = randInt(rng, 2, 9); return l1Scale(n, 25, "min", "Eine Folge deiner Lieblingsserie dauert etwa 25 min.", `Wie lange dauern ${n} Folgen?`, "eine Folge", "Folgen"); } },
  { id: "buecherstapel", make: (rng) => { const n = randInt(rng, 3, 15); return l1Scale(n, 2, "cm", "Ein Schulbuch ist etwa 2 cm dick.", `Wie hoch ist ein Stapel mit ${n} Büchern etwa?`, "ein Buch", "Bücher"); } },
  { id: "eier", make: (rng) => { const n = randInt(rng, 2, 10); return l1Scale(n, 60, "g", "Ein Hühnerei wiegt etwa 60 g.", `Wie schwer sind ${n} Eier etwa?`, "ein Ei", "Eier"); } },
  { id: "fahrraeder", make: (rng) => { const n = randInt(rng, 3, 18); return l1Scale(n, 2, "m", "Ein Fahrrad ist etwa 2 m lang.", `Vor der Ampel stehen ${n} Fahrräder hintereinander. Wie lang ist die Reihe etwa?`, "ein Fahrrad", "Fahrräder"); } },
  { id: "bleistifte", make: (rng) => { const n = randInt(rng, 3, 14); return l1Scale(n, 20, "cm", "Ein neuer Bleistift ist etwa 20 cm lang.", `Du legst ${n} neue Bleistifte der Länge nach hintereinander. Wie lang ist die Reihe etwa?`, "ein Bleistift", "Bleistifte"); } },
  { id: "wasserflaschen", make: (rng) => { const n = randInt(rng, 4, 14); return l1Scale(n, 1, "kg", "Eine volle Wasserflasche wiegt etwa 1 kg.", `Wie schwer sind ${n} volle Wasserflaschen etwa?`, "eine Flasche", "Flaschen"); } },
  { id: "zucker", make: (rng) => { const n = randInt(rng, 2, 12); return l1Scale(n, 500, "g", "Eine Packung Zucker wiegt 500 g.", `Wie schwer sind ${n} Packungen Zucker?`, "eine Packung", "Packungen"); } },
  { id: "kinder", make: (rng) => { const n = randInt(rng, 3, 12); return l1Scale(n, 40, "kg", "Ein Kind in deiner Klasse wiegt etwa 40 kg.", `Wie schwer sind ${n} Kinder zusammen etwa?`, "ein Kind", "Kinder"); } },
  { id: "schulstunden", make: (rng) => { const n = randInt(rng, 2, 8); return l1Scale(n, 45, "min", "Eine Schulstunde dauert 45 min.", `Wie lange dauern ${n} Schulstunden?`, "eine Schulstunde", "Schulstunden"); } },
  { id: "lieder", make: (rng) => { const n = randInt(rng, 4, 20); return l1Scale(n, 3, "min", "Ein Lied dauert etwa 3 min.", `Wie lange dauern ${n} Lieder hintereinander etwa?`, "ein Lied", "Lieder"); } },
  { id: "tische", make: (rng) => { const n = randInt(rng, 3, 12); return l1Scale(n, 60, "cm", "Ein Schultisch ist etwa 60 cm breit.", `Wie lang ist eine Reihe aus ${n} Schultischen etwa?`, "ein Tisch", "Tische"); } },
  { id: "ordner", make: (rng) => { const n = randInt(rng, 3, 12); return l1Scale(n, 8, "cm", "Ein Ordner ist etwa 8 cm breit.", `Wie breit sind ${n} Ordner nebeneinander im Regal etwa?`, "ein Ordner", "Ordner"); } },
  { id: "fliesen", make: (rng) => { const n = randInt(rng, 4, 20); return l1Scale(n, 30, "cm", "Eine Bodenfliese ist etwa 30 cm lang.", `Wie lang ist eine Reihe aus ${n} Fliesen etwa?`, "eine Fliese", "Fliesen"); } },
  { id: "zaun", make: (rng) => { const n = randInt(rng, 5, 24); return l1Scale(n, 2, "m", "Ein Zaunfeld ist etwa 2 m breit.", `Wie lang ist ein Zaun aus ${n} Zaunfeldern etwa?`, "ein Zaunfeld", "Zaunfelder"); } },
  { id: "sandeimer", make: (rng) => { const n = randInt(rng, 3, 15); return l1Scale(n, 10, "kg", "Ein Eimer voll Sand wiegt etwa 10 kg.", `Wie schwer sind ${n} Eimer Sand etwa?`, "ein Eimer", "Eimer"); } },
  { id: "palette", make: (rng) => { const n = randInt(rng, 2, 9); return l1Scale(n, 500, "kg", "Eine beladene Palette wiegt etwa 500 kg.", `Wie schwer sind ${n} beladene Paletten etwa?`, "eine Palette", "Paletten"); } },
  { id: "muenzstapel", make: (rng) => { const n = randInt(rng, 5, 24); return l1Scale(n, 2, "mm", "Eine Münze ist etwa 2 mm dick.", `Wie hoch ist ein Stapel aus ${n} Münzen etwa?`, "eine Münze", "Münzen"); } },
];

const SCALE_L2: Scale[] = [
  { id: "getraenkekiste", make: (rng) => { const n = pick(rng, [6, 8, 10, 12, 16, 20, 24]); const box = randInt(rng, 1, 4); return l2Scale(n, 1, box, "kg", `Ein leerer Getränkekasten wiegt etwa ${box} kg. Eine volle Flasche wiegt etwa 1 kg.`, `Wie schwer ist ein Kasten mit ${n} vollen Flaschen etwa?`, { part: "Flasche", parts: "Flaschen", extra: "der leere Kasten", extraAcc: "den leeren Kasten", forgot: "Der Kasten selbst wiegt auch etwas. Rechne ihn dazu." }, `${n} · 1 kg + ${box} kg = ${n + box} kg`); } },
  { id: "haus-dach", make: (rng) => { const n = randInt(rng, 2, 9); const roof = randInt(rng, 3, 7); return { sketch: { task: houseSketch(n, roof, "?"), solved: houseSketch(n, roof, `${3 * n + roof} m`) }, ...l2Scale(n, 3, roof, "m", `Ein Stockwerk ist etwa 3 m hoch. Das Dach ist noch einmal etwa ${roof} m hoch.`, `Wie hoch ist ein Haus mit ${n} Stockwerken und Dach etwa?`, { part: "Stockwerk", parts: "Stockwerke", extra: "das Dach", extraAcc: "das Dach", forgot: "Denk auch an das Dach." }, `${n} · 3 m + ${roof} m = ${3 * n + roof} m`) }; } },
  { id: "zug", make: (rng) => { const n = randInt(rng, 3, 14); return l2Scale(n, 25, 20, "m", "Eine Lok ist etwa 20 m lang, ein Wagen etwa 25 m.", `Wie lang ist ein Zug mit einer Lok und ${n} Wagen etwa?`, { part: "Wagen", parts: "Wagen", extra: "die Lok", extraAcc: "die Lok", forgot: "Die Lok gehört auch zum Zug." }, `${n} · 25 m + 20 m = ${25 * n + 20} m`); } },
  { id: "rucksack", make: (rng) => { const n = randInt(rng, 2, 8); const bag = pick(rng, [500, 600, 700, 800, 900]); return l2Scale(n, 400, bag, "g", `Dein leerer Rucksack wiegt ${bag} g. Ein Buch wiegt etwa 400 g.`, `Wie schwer ist der Rucksack mit ${n} Büchern etwa?`, { part: "Buch", parts: "Bücher", extra: "der leere Rucksack", extraAcc: "den leeren Rucksack", forgot: "Der leere Rucksack wiegt auch etwas." }, `${n} · 400 g + ${bag} g = ${fmt(400 * n + bag)} g`); } },
  { id: "spieleabend", make: (rng) => { const n = randInt(rng, 2, 8); const setup = pick(rng, [5, 10, 15, 20]); return l2Scale(n, 20, setup, "min", `Beim Spieleabend dauert der Aufbau ${setup} min. Eine Runde dauert etwa 20 min.`, `Wie lange dauert der Spieleabend mit ${n} Runden etwa?`, { part: "Runde", parts: "Runden", extra: "der Aufbau", extraAcc: "den Aufbau", forgot: "Denk auch an den Aufbau." }, `${setup} min + ${n} · 20 min = ${20 * n + setup} min`); } },
  { id: "bauklotz", make: (rng) => { const n = randInt(rng, 3, 16); const plate = randInt(rng, 1, 4); return l2Scale(n, 5, plate, "cm", `Eine Grundplatte ist ${plate} cm hoch. Jeder Bauklotz darauf ist 5 cm hoch.`, `Wie hoch ist ein Turm aus der Grundplatte und ${n} Klötzen?`, { part: "Klotz", parts: "Klötze", extra: "die Grundplatte", extraAcc: "die Grundplatte", forgot: "Die Grundplatte gehört auch zum Turm." }, `${plate} cm + ${n} · 5 cm = ${5 * n + plate} cm`); } },
  { id: "obstkorb", make: (rng) => { const n = randInt(rng, 3, 12); const basket = pick(rng, [300, 400, 500, 600]); return l2Scale(n, 200, basket, "g", `Ein leerer Obstkorb wiegt ${basket} g. Ein Apfel wiegt etwa 200 g.`, `Wie schwer ist der Korb mit ${n} Äpfeln etwa?`, { part: "Apfel", parts: "Äpfel", extra: "der leere Korb", extraAcc: "den leeren Korb", forgot: "Der leere Korb wiegt auch etwas." }, `${n} · 200 g + ${basket} g = ${fmt(200 * n + basket)} g`); } },
  { id: "fahrrad-anhaenger", make: (rng) => { const n = randInt(rng, 2, 9); const car = pick(rng, [4, 5]); return l2Scale(n, 2, car, "m", `Ein Auto ist etwa ${car} m lang, ein Fahrrad etwa 2 m.`, `Wie lang ist eine Schlange aus einem Auto und ${n} Fahrrädern etwa?`, { part: "Fahrrad", parts: "Fahrräder", extra: "das Auto", extraAcc: "das Auto", forgot: "Das Auto gehört auch zur Schlange." }, `${n} · 2 m + ${car} m = ${2 * n + car} m`); } },
  { id: "kino", make: (rng) => { const n = randInt(rng, 2, 5); const ads = pick(rng, [10, 15, 20]); return l2Scale(n, 25, ads, "min", `Im Kino läuft zuerst ${ads} min lang Werbung. Ein Kurzfilm dauert etwa 25 min.`, `Wie lange dauert ein Kinoabend mit Werbung und ${n} Kurzfilmen etwa?`, { part: "Kurzfilm", parts: "Kurzfilme", extra: "die Werbung", extraAcc: "die Werbung", forgot: "Vor den Filmen läuft noch die Werbung." }, `${ads} min + ${n} · 25 min = ${25 * n + ads} min`); } },
  { id: "bauklotz-dach", make: (rng) => { const n = randInt(rng, 3, 10); const roof = pick(rng, [4, 6, 8]); return l2Scale(n, 10, roof, "cm", `Ein Holzklotz ist 10 cm hoch. Das Dach obendrauf ist ${roof} cm hoch.`, `Wie hoch ist ein Turm aus ${n} Klötzen mit Dach?`, { part: "Klotz", parts: "Klötze", extra: "das Dach", extraAcc: "das Dach", forgot: "Das Dach gehört auch zum Turm." }, `${n} · 10 cm + ${roof} cm = ${10 * n + roof} cm`); } },
  { id: "fussball-tor", make: (rng) => { const n = randInt(rng, 3, 9); const goalie = pick(rng, [60, 70, 80]); return l2Scale(n, 65, goalie, "kg", `Ein Torwart wiegt etwa ${goalie} kg, ein Feldspieler etwa 65 kg.`, `Wie schwer ist eine Mannschaft aus dem Torwart und ${n} Feldspielern zusammen etwa?`, { part: "Feldspieler", parts: "Feldspieler", extra: "der Torwart", extraAcc: "den Torwart", forgot: "Der Torwart gehört auch zur Mannschaft." }, `${n} · 65 kg + ${goalie} kg = ${65 * n + goalie} kg`); } },
  { id: "ferienwoche", make: (rng) => { const n = randInt(rng, 2, 7); const trip = pick(rng, [1, 2]); return l2Scale(n, 7, trip, "Tage", `Eine Woche hat 7 Tage. Die Anreise dauert ${trip} ${trip === 1 ? "Tag" : "Tage"}.`, `Wie viele Tage dauert ein Urlaub mit Anreise und ${n} Wochen vor Ort?`, { part: "Woche", parts: "Wochen", extra: "die Anreise", extraAcc: "die Anreise", forgot: "Denk auch an die Anreise." }, `${n} · 7 Tage + ${trip} = ${7 * n + trip} Tage`); } },
  { id: "treppenhaus", make: (rng) => { const n = randInt(rng, 6, 20); const landing = pick(rng, [30, 40, 50]); return l2Scale(n, 20, landing, "cm", `Eine Stufe ist etwa 20 cm hoch. Zusätzlich musst du ein Podest von ${landing} cm überwinden.`, `Wie hoch steigst du bei ${n} Stufen und dem Podest insgesamt?`, { part: "Stufe", parts: "Stufen", extra: "das Podest", extraAcc: "das Podest", forgot: "Das Podest gehört auch dazu." }, `${n} · 20 cm + ${landing} cm = ${20 * n + landing} cm`); } },
  { id: "buecher-tisch", make: (rng) => { const n = randInt(rng, 3, 16); return l2Scale(n, 3, 75, "cm", "Ein Tisch ist 75 cm hoch. Ein Buch ist etwa 3 cm dick.", `Wie hoch über dem Boden ist die Oberseite eines Stapels aus ${n} Büchern auf dem Tisch?`, { part: "Buch", parts: "Bücher", extra: "der Tisch", extraAcc: "den Tisch", forgot: "Der Stapel liegt auf dem Tisch – der Tisch ist auch noch hoch." }, `75 cm + ${n} · 3 cm = ${3 * n + 75} cm`); } },
];

const SCALE_L3: Scale[] = [
  { id: "buecher-kg", make: (rng) => { const n = 2 * randInt(rng, 2, 20); return l3Scale(n, 500, U.g, U.kg, "Ein Schulbuch wiegt etwa 500 g.", `Wie viele Kilogramm wiegen ${n} Bücher etwa?`, `${n} · 500 g = ${fmt(500 * n)} g = ${n / 2} kg`); } },
  { id: "schritte-m", make: (rng) => { const n = 20 * randInt(rng, 1, 25); return l3Scale(n, 50, U.cm, U.m, "Ein Schritt von dir ist etwa 50 cm lang.", `Wie viele Meter sind ${n} Schritte etwa?`, `${n} · 50 cm = ${fmt(50 * n)} cm = ${n / 2} m`); } },
  { id: "stufen-m", make: (rng) => { const n = 5 * randInt(rng, 2, 30); return l3Scale(n, 20, U.cm, U.m, "Eine Treppenstufe ist etwa 20 cm hoch.", `Ein Turm hat eine Treppe mit ${n} Stufen. Wie viele Meter steigst du hinauf?`, `${n} · 20 cm = ${fmt(20 * n)} cm = ${n / 5} m`); } },
  { id: "papier-kg", make: (rng) => { const n = 200 * randInt(rng, 1, 10); return l3Scale(n, 5, U.g, U.kg, "Ein Blatt Papier wiegt etwa 5 g.", `Wie viele Kilogramm wiegt ein Stapel mit ${fmt(n)} Blatt etwa?`, `${fmt(n)} · 5 g = ${fmt(5 * n)} g = ${n / 200} kg`); } },
  { id: "muenzen-cm", make: (rng) => { const n = 5 * randInt(rng, 2, 20); return l3Scale(n, 2, U.mm, U.cm, "Eine 2-Euro-Münze ist etwa 2 mm dick.", `Wie viele Zentimeter hoch ist ein Stapel aus ${n} Münzen?`, `${n} · 2 mm = ${2 * n} mm = ${n / 5} cm`,
    [mk(n / 10, "Du hast vergessen, mit der Dicke einer Münze malzunehmen.", `Du hast nur die Anzahl ${n} umgerechnet. Jede Münze ist aber 2 mm dick.`,
      { tag: "Dicke vergessen", next: "Nimm zuerst mit der Dicke einer Münze mal, dann rechne um.", row: 0, short: `Erst ${n} · 2 mm, dann umrechnen.` })]); } },
  { id: "rad-km", make: (rng) => { const n = 4 * randInt(rng, 2, 25); return l3Scale(n, 250, U.m, U.km, "Mit dem Fahrrad schaffst du in 1 min etwa 250 m.", `Wie viele Kilometer schaffst du in ${n} min etwa?`, `${n} · 250 m = ${fmt(250 * n)} m = ${n / 4} km`); } },
  { id: "eier-kg", make: (rng) => { const n = 50 * randInt(rng, 1, 10); return l3Scale(n, 60, U.g, U.kg, "Ein Hühnerei wiegt etwa 60 g.", `Wie viele Kilogramm wiegen ${n} Eier etwa?`, `${n} · 60 g = ${fmt(60 * n)} g = ${(60 * n) / 1000} kg`); } },
  { id: "zaehne-h", make: (rng) => { const days = pick(rng, [10, 20, 30]); const task = l3Scale(days, 6, U.min, U.h, "Du putzt jeden Tag zweimal Zähne, jedes Mal 3 min.", `Wie viele Stunden putzt du in ${days} Tagen Zähne?`, `${days} · 2 · 3 min = ${6 * days} min = ${days / 10} h`,
    [mk(6, "Das ist nur ein Tag.", `6 min sind nur die Putzzeit an einem einzigen Tag. Du putzt aber an jedem der ${days} Tage.`,
      { tag: "nur ein Tag", next: "Nimm noch mit der Anzahl der Tage mal und rechne dann in Stunden um.", row: 0, short: `Das ist nur ein Tag – es sind ${days} Tage.` }),
      mk((3 * days) / 60, "Du putzt zweimal am Tag.", "Du hast nur einmal Zähneputzen pro Tag gerechnet. Du putzt aber morgens und abends.",
        { tag: "nur einmal am Tag", next: "Rechne die Minuten für alle Tage aus und dann in Stunden um.", row: 0, short: "Pro Tag sind es 2 · 3 min." })],
      `In ${days} Tagen: Wie viele Minuten putzt du an einem Tag? Rechne zuerst 2 · 3 min.`);
    // zwei Zeilen statt einer vorn: Die Zeilen der übrigen Fehler rücken eins weiter (die zwei eigenen Fehler gehören zu Zeile 0)
    return { ...task,
      mistakes: task.mistakes.map((item) => (["Das ist nur ein Tag.", "Du putzt zweimal am Tag."].includes(item.message) ? item : { ...item, row: (item.row ?? 0) + 1 })),
      worked: [WC("Ein Tag", "Morgens und abends je 3 min.", ["2 · 3 min = 6 min"]), WC("Alle Tage", "An jedem Tag gleich viel: malnehmen.", [`${days} · 6 min = ${6 * days} min`]), ...task.worked.slice(1)] }; } },
];

SCALE_L3.push(
  { id: "hefte-kg", make: (rng) => { const n = 20 * randInt(rng, 1, 12); return l3Scale(n, 50, U.g, U.kg, "Ein Schulheft wiegt etwa 50 g.", `Wie viele Kilogramm wiegen ${n} Hefte etwa?`, `${n} · 50 g = ${fmt(50 * n)} g = ${n / 20} kg`); } },
  { id: "tafeln-kg", make: (rng) => { const n = 10 * randInt(rng, 2, 15); return l3Scale(n, 100, U.g, U.kg, "Eine Tafel Schokolade wiegt 100 g.", `Wie viele Kilogramm wiegen ${n} Tafeln?`, `${n} · 100 g = ${fmt(100 * n)} g = ${n / 10} kg`); } },
  { id: "aepfel-kg", make: (rng) => { const n = 5 * randInt(rng, 2, 16); return l3Scale(n, 200, U.g, U.kg, "Ein Apfel wiegt etwa 200 g.", `Wie viele Kilogramm wiegen ${n} Äpfel etwa?`, `${n} · 200 g = ${fmt(200 * n)} g = ${n / 5} kg`); } },
  { id: "fliesen-m", make: (rng) => { const n = 10 * randInt(rng, 2, 15); return l3Scale(n, 30, U.cm, U.m, "Eine Bodenfliese ist etwa 30 cm lang.", `Wie viele Meter lang ist eine Reihe aus ${n} Fliesen etwa?`, `${n} · 30 cm = ${fmt(30 * n)} cm = ${(30 * n) / 100} m`); } },
  { id: "zaun-km", make: (rng) => { const n = 500 * randInt(rng, 1, 12); return l3Scale(n, 2, U.m, U.km, "Ein Zaunfeld ist etwa 2 m breit.", `Wie viele Kilometer lang ist ein Zaun aus ${fmt(n)} Zaunfeldern etwa?`, `${fmt(n)} · 2 m = ${fmt(2 * n)} m = ${(2 * n) / 1000} km`); } },
  { id: "lieder-h", make: (rng) => { const n = 20 * randInt(rng, 1, 12); return l3Scale(n, 3, U.min, U.h, "Ein Lied dauert etwa 3 min.", `Wie viele Stunden dauern ${n} Lieder hintereinander etwa?`, `${n} · 3 min = ${3 * n} min = ${(3 * n) / 60} h`); } },
  { id: "sandsack-t", make: (rng) => { const n = 40 * randInt(rng, 1, 12); return l3Scale(n, 25, U.kg, U.t, "Ein Sandsack wiegt etwa 25 kg.", `Wie viele Tonnen wiegen ${n} Sandsäcke etwa?`, `${n} · 25 kg = ${fmt(25 * n)} kg = ${(25 * n) / 1000} t`); } },
  { id: "ziegel-t", make: (rng) => { const n = 500 * randInt(rng, 1, 10); return l3Scale(n, 2, U.kg, U.t, "Ein Ziegelstein wiegt etwa 2 kg.", `Wie viele Tonnen wiegen ${fmt(n)} Ziegelsteine etwa?`, `${fmt(n)} · 2 kg = ${fmt(2 * n)} kg = ${(2 * n) / 1000} t`); } },
  { id: "atemzuege-min", make: (rng) => { const n = 12 * randInt(rng, 2, 14); return l3Scale(n, 5, U.s, U.min, "Ein Atemzug dauert etwa 5 s.", `Wie viele Minuten dauern ${n} Atemzüge etwa?`, `${n} · 5 s = ${5 * n} s = ${(5 * n) / 60} min`); } },
  { id: "seiten-mm", make: (rng) => { const n = 5 * randInt(rng, 4, 30); return l3Scale(n, 2, U.mm, U.cm, "Eine Münze ist etwa 2 mm dick.", `Wie viele Zentimeter hoch ist ein Stapel aus ${n} Münzen?`, `${n} · 2 mm = ${2 * n} mm = ${(2 * n) / 10} cm`); } },
);

const groesseSchaetzenHochrechnen: BlockDef = {
  id: "groesse-schaetzen-hochrechnen",
  levels: [1, 2, 3],
  generate(level, rng) {
    const scale = pick(rng, level === 1 ? SCALE_L1 : level === 2 ? SCALE_L2 : SCALE_L3);
    const task = scale.make(rng);
    return {
      context: "hochrechnen: " + scale.id,
      intro: [text(task.intro)],
      steps: [{
        instruction: task.question,
        content: [...(task.sketch ? [keyless(task.sketch.task)] : []), text("etwa ", numW(task.answer, { unit: task.unit, mistakes: task.mistakes }))],
        hint: task.hint,
        hintRetry: task.retry,
        explanation: task.explanation,
        worked: task.sketch ? task.worked.map((line, i, all) => (i === all.length - 1 ? { ...line, show: [...(line.show ?? []), task.sketch!.solved] } : line)) : task.worked,
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// groesse-schaetzfehler

/** Fehlerhafte Schlussfolgerungen (Stufe 3): Vervielfachen passt hier nicht. whyWrong: Erklärung je falscher Option */
const MULT = "Du hast wieder einfach malgenommen – genau das ist der Denkfehler.";
const WRONG_PROPORTION: { id: string; wrong: string; fix: [string, string]; options: string[]; answer: number; why: string; whyWrong: Record<string, string> }[] = [
  { id: "eier", wrong: "Ein Ei ist in 10 min hart gekocht. Also sind 4 Eier im selben Topf nach 40 min hart gekocht.", fix: ["4 Eier im selben Topf sind nach etwa ", " hart gekocht."], options: ["10 min", "40 min", "4 h"], answer: 0, why: "Die Eier kochen gleichzeitig im selben Topf.",
    whyWrong: { "40 min": `${MULT} Überlege: Kochen die Eier im Topf nacheinander oder alle zur selben Zeit? Was bedeutet das für die Kochzeit?`, "4 h": "4 Stunden sind viel zu lang – so lange kocht niemand Eier. Überlege, ob die Eier nacheinander oder gleichzeitig im Topf kochen." } },
  { id: "handtuch", wrong: "Ein Handtuch trocknet auf der Leine in 3 h. Also brauchen 6 Handtücher auf der Leine 18 h.", fix: ["6 Handtücher auf der Leine sind nach etwa ", " trocken."], options: ["3 h", "18 h", "6 d"], answer: 0, why: "Die Handtücher trocknen gleichzeitig nebeneinander.",
    whyWrong: { "18 h": `${MULT} Hängen die Handtücher nacheinander auf der Leine oder alle zur selben Zeit nebeneinander?`, "6 d": "6 Tage sind viel zu lang – so lange braucht kein Handtuch zum Trocknen. Überlege, ob die Handtücher nacheinander oder gleichzeitig trocknen." } },
  { id: "kuchen", wrong: "Ein Kuchen backt im Ofen 1 h. Also backen 2 Kuchen nebeneinander im selben Ofen 2 h.", fix: ["2 Kuchen nebeneinander im Ofen brauchen etwa ", "."], options: ["1 h", "2 h", "20 min"], answer: 0, why: "Beide Kuchen backen gleichzeitig.",
    whyWrong: { "2 h": `${MULT} Stehen die Kuchen nacheinander oder gleichzeitig im Ofen?`, "20 min": "Zwei Kuchen backen nicht schneller als einer. Überlege, ob die Kuchen nacheinander oder gleichzeitig im Ofen stehen." } },
  { id: "pizza", wrong: "Eine Pizza ist nach 12 min im Ofen fertig. Also sind 2 Pizzen nebeneinander im Ofen nach 24 min fertig.", fix: ["2 Pizzen nebeneinander sind nach etwa ", " fertig."], options: ["12 min", "24 min", "2 h"], answer: 0, why: "Beide Pizzen backen gleichzeitig.",
    whyWrong: { "24 min": `${MULT} Backen die Pizzen nacheinander oder gleichzeitig nebeneinander?`, "2 h": "Nach 2 Stunden wären die Pizzen längst verbrannt. Überlege, ob die Pizzen nacheinander oder gleichzeitig backen." } },
  { id: "schulweg", wrong: "Ein Kind braucht zu Fuß 15 min zur Schule. Also brauchen 3 Kinder, die zusammen gehen, 45 min.", fix: ["3 Kinder, die zusammen gehen, brauchen etwa ", "."], options: ["5 min", "15 min", "45 min"], answer: 1, why: "Die Kinder gehen zusammen – der Weg bleibt gleich lang.",
    whyWrong: { "45 min": `${MULT} Die Kinder gehen nebeneinander. Wird der Weg länger, wenn mehr Kinder mitgehen?`, "5 min": "Du hast geteilt – als ob sich die Kinder den Weg aufteilen. Aber jedes Kind geht den ganzen Weg, und alle gehen im selben Tempo." } },
  { id: "groesse", wrong: "Mit 10 Jahren ist Tim 140 cm groß. Also ist er mit 20 Jahren 280 cm groß.", fix: ["Mit 20 Jahren ist Tim wahrscheinlich etwa ", " groß."], options: ["180 cm", "280 cm", "14 m"], answer: 0, why: "Menschen wachsen nicht immer gleich schnell weiter. Kaum ein Mensch ist 280 cm groß.",
    whyWrong: { "280 cm": `${MULT} Die Tür eures Klassenraums ist etwa 2 m hoch – ein Mensch mit 280 cm würde nicht hindurchpassen. Menschen wachsen nicht ewig gleich schnell weiter.`, "14 m": "14 m ist so hoch wie ein Haus mit vier Stockwerken. Überlege, wie groß Erwachsene in deiner Familie ungefähr sind." } },
  { id: "gewicht", wrong: "Ein Baby wiegt mit 1 Jahr etwa 10 kg. Also wiegt es mit 10 Jahren 100 kg.", fix: ["Mit 10 Jahren wiegt ein Kind etwa ", "."], options: ["35 kg", "100 kg", "10 kg"], answer: 0, why: "Kinder nehmen nicht jedes Jahr gleich viel zu.",
    whyWrong: { "100 kg": `${MULT} 100 kg wiegen nicht einmal die meisten Erwachsenen. Überlege, wie viel Kinder in deinem Alter ungefähr wiegen.`, "10 kg": "Dann hätte das Kind seit seinem ersten Geburtstag gar nicht zugenommen. Überlege, wie viel Kinder in deinem Alter ungefähr wiegen." } },
  { id: "band", wrong: "Eine Band mit 4 Musikern spielt ein Lied in 3 min. Also braucht eine Band mit 8 Musikern für das Lied 6 min.", fix: ["Eine Band mit 8 Musikern braucht für das Lied etwa ", "."], options: ["90 s", "3 min", "6 min"], answer: 1, why: "Das Lied dauert gleich lang, egal wie viele Musiker mitspielen.",
    whyWrong: { "6 min": `${MULT} Spielen die Musiker nacheinander oder alle gleichzeitig? Wird das Lied länger, wenn mehr Leute mitspielen?`, "90 s": "Du hast geteilt – als ob sich die Musiker das Lied aufteilen. Aber alle spielen gleichzeitig dasselbe Lied." } },
  { id: "sprinter", wrong: "Ein Sprinter läuft 100 m in 10 s. Also läuft er 10 km in 1000 s, also in knapp 17 min.", fix: ["Für 10 km braucht ein sehr guter Läufer etwa ", "."], options: ["17 min", "30 min", "5 h"], answer: 1, why: "So schnell wie beim Sprint kann niemand 10 km weit laufen.",
    whyWrong: { "17 min": `${MULT} So schnell wie beim kurzen Sprint kann niemand lange laufen – auf einer langen Strecke wird jeder Läufer langsamer.`, "5 h": "In 5 Stunden kann man 10 km sogar gemütlich spazieren gehen. Ein sehr guter Läufer ist viel schneller." } },
  { id: "kerzen", wrong: "Eine Kerze brennt 4 h. Also brennen 3 Kerzen zusammen 12 h.", fix: ["3 Kerzen, die gleichzeitig brennen, sind nach etwa ", " heruntergebrannt."], options: ["4 h", "12 h", "1 h"], answer: 0, why: "Die Kerzen brennen gleichzeitig.",
    whyWrong: { "12 h": `${MULT} Brennen die Kerzen nacheinander oder gleichzeitig?`, "1 h": "Du hast geteilt – als ob sich die Kerzen das Brennen aufteilen. Aber jede Kerze brennt für sich ganz herunter." } },
  { id: "chor", wrong: "Ein Kind singt ein Lied in 3 min. Also singen 20 Kinder im Chor es in 60 min.", fix: ["20 Kinder singen das Lied im Chor in etwa ", "."], options: ["3 min", "60 min", "10 s"], answer: 0, why: "Im Chor singen alle gleichzeitig.",
    whyWrong: { "60 min": `${MULT} Singen die Kinder nacheinander oder alle gleichzeitig?`, "10 s": "Du hast geteilt – als ob sich die Kinder das Lied aufteilen. Alle singen aber das ganze Lied." } },
  { id: "alter", wrong: "Mit 10 Jahren wiegt Emma 35 kg. Also wiegt sie mit 40 Jahren 140 kg.", fix: ["Mit 40 Jahren wiegt Emma wahrscheinlich etwa ", "."], options: ["65 kg", "140 kg", "35 kg"], answer: 0, why: "Menschen nehmen nicht ihr Leben lang gleich schnell zu.",
    whyWrong: { "140 kg": `${MULT} 140 kg sind für Erwachsene sehr viel. Menschen nehmen nicht ihr Leben lang gleich schnell zu.`, "35 kg": "Dann hätte Emma in 30 Jahren gar nicht zugenommen. Überlege, wie viel Erwachsene ungefähr wiegen." } },
  { id: "bus", wrong: "Ein Bus fährt in 20 min zur Stadt. Also braucht er mit 40 Fahrgästen 800 min.", fix: ["Ein Bus mit 40 Fahrgästen braucht etwa ", " zur Stadt."], options: ["20 min", "800 min", "5 min"], answer: 0, why: "Alle Fahrgäste fahren gleichzeitig mit.",
    whyWrong: { "800 min": `${MULT} Fahren die Fahrgäste nacheinander oder alle zusammen im Bus?`, "5 min": "Du hast geteilt – als ob sich die Fahrgäste die Fahrt aufteilen. Der Bus fährt aber die ganze Strecke." } },
  { id: "kessel", wrong: "Ein Kessel Wasser kocht in 5 min. Also kochen 2 Kessel auf zwei Herdplatten in 10 min.", fix: ["2 Kessel auf zwei Herdplatten kochen nach etwa ", "."], options: ["5 min", "10 min", "1 min"], answer: 0, why: "Beide Kessel stehen auf eigenen Herdplatten und kochen gleichzeitig.",
    whyWrong: { "10 min": `${MULT} Kochen die Kessel nacheinander oder gleichzeitig?`, "1 min": "Zwei Kessel kochen nicht schneller als einer. Überlege, ob die Kessel nacheinander oder gleichzeitig kochen." } },
  { id: "maler", wrong: "Ein Maler streicht eine Wand in 2 h. Also streichen 4 Maler dieselbe Wand in 8 h.", fix: ["4 Maler, die gemeinsam eine Wand streichen, brauchen etwa ", "."], options: ["30 min", "2 h", "8 h"], answer: 0, why: "Mehrere Maler arbeiten gleichzeitig – es geht schneller, nicht langsamer.",
    whyWrong: { "8 h": `${MULT} Wird die Arbeit länger, wenn mehr Maler mithelfen?`, "2 h": "Dann würde die Hilfe der anderen Maler nichts bringen. Überlege, wie sich die Arbeit auf 4 Maler verteilt." } },
];

/** S2-Tipps zu Stufe 3: je Aufgabe eine Frage mit den Zahlen aus dem Fall (S1-Tipp ist für alle Fälle gleich und nennt die falsche Aussage nicht) */
const SCHAETZ_HINTS: Record<string, { fix: string }> = {
  eier: { fix: "Bleibt die Kochzeit bei 4 Eiern im Topf gleich?" },
  handtuch: { fix: "Wird ein Handtuch bei 6 Handtüchern schneller trocken?" },
  kuchen: { fix: "Bleibt die Backzeit bei 2 Kuchen im Ofen gleich?" },
  pizza: { fix: "Bleibt die Backzeit bei 2 Pizzen nebeneinander gleich?" },
  schulweg: { fix: "Gehen die 3 Kinder den ganzen Weg gemeinsam?" },
  groesse: { fix: "Wächst Tim mit 20 noch so schnell wie mit 10?" },
  gewicht: { fix: "Wie viel wiegen Kinder mit 10 Jahren ungefähr?" },
  band: { fix: "Spielen die 8 Musiker gleichzeitig oder nacheinander?" },
  sprinter: { fix: "Wird ein Läufer auf 10 km langsamer als auf 100 m?" },
  kerzen: { fix: "Brennt jede der 3 Kerzen für sich herunter?" },
  chor: { fix: "Singen die 20 Kinder alle gleichzeitig?" },
  alter: { fix: "Wie viel wiegen Erwachsene mit 40 Jahren ungefähr?" },
  bus: { fix: "Fahren die 40 Fahrgäste zusammen im Bus?" },
  kessel: { fix: "Bleibt die Kochzeit bei 2 Kesseln gleich?" },
  maler: { fix: "Arbeiten die 4 Maler gleichzeitig an der Wand?" },
};

const RIGHT_PROPORTION = [
  "Ein Brötchen kostet 50 ct. Also kosten 4 Brötchen 2 €.",
  "Eine Packung Mehl wiegt 1 kg. Also wiegen 5 Packungen 5 kg.",
  "Ein Stockwerk ist etwa 3 m hoch. Also ist ein Haus mit 4 Stockwerken etwa 12 m hoch.",
  "Für 1 km brauchst du zu Fuß etwa 15 min. Also brauchst du für 2 km etwa 30 min.",
  "Eine Schulstunde dauert 45 min. Also dauern 2 Schulstunden 90 min.",
  "Ein Heft kostet 1 €. Also kosten 6 Hefte 6 €.",
  "Ein Schritt ist etwa 50 cm lang. Also sind 10 Schritte etwa 5 m lang.",
  "Eine Tafel Schokolade wiegt 100 g. Also wiegen 3 Tafeln 300 g.",
  "Ein Fahrrad ist etwa 2 m lang. Also sind 10 Fahrräder, die dicht hintereinander an der Ampel stehen, etwa 20 m lang.",
  "Ein Apfel wiegt etwa 200 g. Also wiegen 5 Äpfel, die zusammen in einer Tüte liegen, etwa 1 kg.",
  "Ein Lied dauert etwa 3 min. Also dauern 10 Lieder, die nacheinander im Radio laufen, etwa 30 min.",
  "Ein Eimer Sand wiegt etwa 10 kg. Also wiegen 6 Eimer, die alle auf einen Anhänger geladen werden, etwa 60 kg.",
  "Eine Treppenstufe ist etwa 20 cm hoch. Also ist eine Treppe, die aus 15 solchen Stufen besteht, etwa 3 m hoch.",
  "Eine Fliese ist 30 cm lang. Also ist eine Reihe aus 10 Fliesen, die lückenlos nebeneinander liegen, 3 m lang.",
];

/** Einheit einer anderen Größenart (Stufe 1) bzw. derselben Art, aber weit daneben (Stufe 2) */
function wrongUnit(rng: Rng, e: Est, level: Level): Unit {
  if (level === 1) {
    const others = QTY_ORDER.filter((qty) => qty !== e.qty && qty !== "geld").flatMap((qty) => everydayUnits(qty));
    return pick(rng, others);
  }
  const units = everydayUnits(e.qty).filter((unit) => unit !== e.unit);
  const far = units.filter((unit) => Math.max(unit.f, e.unit.f) / Math.min(unit.f, e.unit.f) >= 24);
  return pick(rng, far.length ? far : units);
}

const groesseSchaetzfehler: BlockDef = {
  id: "groesse-schaetzfehler",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 3) {
      const item = pick(rng, WRONG_PROPORTION);
      // Länge der Sätze verrät nichts: die unsinnige Überlegung ist nur in etwa einem Drittel der Fälle die längste
      const wantLongest = rng() < 1 / 3;
      let right = sample(rng, RIGHT_PROPORTION, 2);
      for (let i = 0; i < 80 && right.some((sentence) => sentence.length >= item.wrong.length) === wantLongest; i++) right = sample(rng, RIGHT_PROPORTION, 2);
      const node = choice(rng, [item.wrong], right);
      const rightWhy = new Map(right.map((sentence) => [sentence, {
        message: "Diese Überlegung stimmt.",
        why: "Hier ist Malnehmen richtig: Doppelt so viele gleiche Dinge kosten, wiegen oder dauern zusammen doppelt so viel.",
        tag: "stimmt doch",
        rule: "Malnehmen passt nur, wenn jedes Ding einzeln dazukommt.",
        next: "Such die Aussage, bei der etwas gleichzeitig passiert oder nicht einfach immer weiter wächst.",
        row: 1,
        short: "Diese Überlegung ist richtig.",
      }]));
      /** Erklärung zur falschen Option aufteilen: was passiert ist (why) und die Frage zum Weiterdenken (next) */
      const split = (text: string) => {
        if (text.startsWith(MULT)) return { why: MULT, next: text.slice(MULT.length).trim() };
        const cut = text.indexOf(". ");
        return cut > 0 ? { why: text.slice(0, cut + 1), next: text.slice(cut + 2) } : { why: text, next: "Überlege, was in Wirklichkeit passiert." };
      };
      const optionMistakes = item.options.map((option, index) => ({ option, index, text: item.whyWrong[option] ?? "" })).filter((entry) => entry.text)
        .map(({ index, text: whyText }) => ({
          option: index,
          message: whyText.startsWith(MULT) ? "Das ist wieder die unsinnige Rechnung." : "Das ist nicht realistisch.",
          ...split(whyText),
          tag: whyText.startsWith(MULT) ? "wieder malgenommen" : "nicht realistisch",
          row: 0,
          short: item.why,
        }));
      // Reihenfolge der Auswahl mischen: die richtige Verbesserung steht nicht immer vorn
      const fixOrder = shuffle(rng, item.options.map((_, i) => i));
      return {
        context: "schluss: " + item.id,
        steps: [
          {
            instruction: "Zwei Überlegungen stimmen, eine ist unsinnig. Welche?",
            content: [withChoiceMistakes(node, rightWhy)],
            hint: "Lies jede Überlegung einzeln. Wird irgendwo mit einer Zahl malgenommen, obwohl der Zuwachs nicht bei jedem Schritt gleich groß bleibt?",
            hintRetry: "Frage dich bei jeder Überlegung: Kommt bei jedem Schritt immer dasselbe Stück dazu, oder passiert etwas gleichzeitig oder ungleichmäßig? Nur bei gleichem Zuwachs darf man malnehmen.",
            explanation: `Unsinnig: ${item.wrong} ${item.why}`,
            worked: [
              W("Prüffrage", "Wird es wirklich doppelt so viel, wenn es doppelt so viele Dinge oder Menschen sind?"),
              W("Malnehmen passt", `„${right[0]}“ und „${right[1]}“: Jedes Ding kostet, wiegt oder dauert gleich viel, und alles kommt zusammen.`),
              W("Unsinnig", `„${item.wrong}“ – ${item.why}`),
            ],
          },
          {
            instruction: "Verbessere die unsinnige Aussage.",
            content: [text(item.fix[0], selW(fixOrder.map((i) => item.options[i]), fixOrder.indexOf(item.answer), optionMistakes.map((entry) => ({ ...entry, option: fixOrder.indexOf(entry.option) }))), item.fix[1])],
            hint: SCHAETZ_HINTS[item.id].fix,
            explanation: item.fix[0] + item.options[item.answer] + item.fix[1],
            worked: [
              W("Was passiert wirklich?", `Nicht einfach malnehmen. ${item.why}`),
              WC("Verbessern", "So stimmt die Aussage:", [`**${item.options[item.answer]}**`]),
            ],
          },
        ],
      };
    }
    const pool = EST.filter((item) => item.qty !== "geld" && item.v / item.unit.f >= 1);
    const [bad, ...good] = pickDistinct(rng, pool, 3, 1);
    const wrong = wrongUnit(rng, bad, level);
    const n = bad.v / bad.unit.f;
    const badText = sayWith(bad, `${fmt(n)} ${wrong.sym}`);
    const options = shuffle(rng, everydayUnits(bad.qty));
    const node = choice(rng, [badText], good.map(estText));
    const goodWhy = new Map(good.map((g, i) => [estText(g), {
      message: "Diese Angabe stimmt.",
      why: `„${estText(g)}“ ist realistisch: ${ONE[g.unit.sym]}.`,
      tag: "ist realistisch",
      rule: level === 1 ? "Die Einheit muss zur Größe passen: Längen in m, Gewichte in g, Zeiten in s …" : "Zahl und Einheit zusammen müssen zur Vorstellung passen.",
      next: level === 1 ? "Such die Angabe, bei der Einheit und Größenart nicht zusammenpassen." : "Such die Angabe, bei der die Zahl mit dieser Einheit viel zu groß oder viel zu klein ist.",
      row: i + 1,
      short: "Diese Angabe ist realistisch.",
    }]));
    const badLine = level === 1
      ? `„${badText}“ – ${wrong.sym} ist eine Einheit für ${QTY_ARTICLE[wrong.qty]}. Bei „${plainLabel(bad)}“ geht es aber um ${QTY_ARTICLE[bad.qty]}. Das ist unsinnig.`
      : `„${badText}“ – ${ONE[wrong.sym]}. ${fmt(n)} davon ${n === 1 ? "wäre" : "wären"} viel zu ${sizeAdjectives(bad)[wrong.f > bad.unit.f ? 0 : 1]}. Das ist unsinnig.`;
    return {
      context: "unsinn: " + bad.id,
      steps: [
        {
          instruction: "Eine Angabe ist unsinnig. Welche?",
          content: [withChoiceMistakes(node, goodWhy)],
          hint: level === 1
            ? `Eine der 3 Angaben passt nicht zu ihrer Einheit. Prüfe mit deiner Vorstellung von ${QTY_NAME[bad.qty]}, welche das ist.`
            : `Stell dir jede der Angaben in Wirklichkeit vor: Passt die Zahl zu ihrer Einheit? Beginne mit der Angabe, die du dir am besten vorstellen kannst.`,
          ...(level === 1 ? {} : { hintRetry: `Zum Vergleich: ${estText(good[0])} Prüfe die anderen beiden Angaben genauso.` }),
          explanation: `Unsinnig: ${badText}`,
          worked: [
            W("Prüffrage", level === 1 ? "Passt die Einheit überhaupt zur Größe (Länge, Gewicht, Zeit)?" : "Vergleiche mit etwas, das du kennst: Ist die Zahl mit dieser Einheit realistisch?"),
            fitW(good[0]),
            fitW(good[1]),
            WC("Unsinnig", badLine, [`${fmt(n)} ${wrong.sym} – unsinnig`]),
          ],
        },
        {
          instruction: "Verbessere die Angabe. Wähle die passende Einheit.",
          content: [text(bad.say[0] + fmt(n) + " ", selW(options.map((unit) => unit.sym), options.indexOf(bad.unit), options.map((unit, option) => ({ option, ...wrongSizeWhy(bad, n, unit, n * unit.f, 1) }))), bad.say[1])],
          hint: `Die Zahl ${fmt(n)} bleibt stehen. Prüfe, bei welcher Einheit ${fmt(n)} davon eine sinnvolle Größe ergibt.`,
          explanation: estText(bad),
          worked: [
            WC("Einheiten zur Wahl", `Die Zahl ${fmt(n)} bleibt. Gesucht ist eine Einheit für ${QTY_ARTICLE[bad.qty]}.`, [options.map((unit) => unit.sym).join(", ")]),
            W("Vergleichen", bad.ref ? bad.ref : `${capitalize(ONE[bad.unit.sym])}.`),
            WC("Passende Einheit", `${capitalize(ONE[bad.unit.sym])} – ${fmt(n)} davon passen.`, [`**${q(bad.v, bad.unit)}**`]),
          ],
        },
      ],
    };
  },
};

// ===========================================================================
// 1.6 Größen umrechnen (Teil A)

const NEIGHBORS: [Unit, Unit][] = [
  [U.km, U.m], [U.m, U.dm], [U.dm, U.cm], [U.cm, U.mm],
  [U.t, U.kg], [U.kg, U.g], [U.g, U.mg],
  [U.eur, U.ct],
  [U.d, U.h], [U.h, U.min], [U.min, U.s],
];

/** Lösungsweg-Zeile: warum gilt 1 big = f small? (mit Ergebnis) */
function factorW(big: Unit, small: Unit, title = "Umrechnungszahl", ...show: Content[]): WorkedLine {
  const f = factor(big, small);
  const eq = `**${convertLine(big, small)}**`;
  if (big.qty === "zeit") {
    if (big === U.d) return WC(title, "Ein Tag hat 24 Stunden – der Stundenzeiger läuft zweimal herum.", ["2 · 12 h = 24 h", eq], ...show);
    if (big === U.h) return WC(title, "Der Minutenzeiger braucht für eine Runde 60 Minuten.", [eq], ...show);
    return WC(title, "Der Sekundenzeiger braucht für eine Runde 60 Sekunden.", [eq], ...show);
  }
  if (big.qty === "geld") return WC(title, "100 Cent-Münzen sind so viel wert wie eine Euro-Münze.", [eq], ...show);
  // Spalten der Einheitentafel zählen: jede Spalte nach rechts ist mal 10
  const steps = String(f).length - 1;
  return steps === 1
    ? WC(title, `${big.sym} und ${small.sym} stehen in der Einheitentafel direkt nebeneinander.`, [eq], ...show)
    : WC(title, `In der Einheitentafel ${steps} Schritte nach rechts (${tafelPath(big, small)}), bei jedem mal 10.`, [`${Array(steps).fill("10").join(" · ")} = ${fmt(f)}`, eq], ...show);
}

/** Fehler bei der Auswahl der Einheit in „1 big = f [?]“ bzw. „1 [?] = f small“ */
function unitSelectMistakes(options: Unit[], big: Unit, small: Unit, missing: "small" | "big", row: number) {
  const f = factor(big, small);
  return options.map((unit, option) => {
    let why: string;
    let tag: string;
    if (missing === "small") {
      if (unit.f >= big.f) { why = `${unit.sym} ist nicht kleiner als ${big.sym}. In 1 ${big.sym} können nicht ${fmt(f)} ${unit.sym} stecken.`; tag = "nicht kleiner"; }
      else { why = `Von ${big.sym} nach ${unit.sym} ist die Umrechnungszahl ${fmt(factor(big, unit))}, nicht ${fmt(f)}.`; tag = "falscher Abstand"; }
    } else if (unit.f <= small.f) { why = `${unit.sym} ist nicht größer als ${small.sym}. 1 ${unit.sym} kann nicht ${fmt(f)} ${small.sym} sein.`; tag = "nicht größer"; }
    else { why = `1 ${unit.sym} sind ${fmt(factor(unit, small))} ${small.sym}, nicht ${fmt(f)} ${small.sym}.`; tag = "falscher Abstand"; }
    return {
      option, message: `${unit.sym} passt nicht zur Umrechnungszahl ${fmt(f)}.`, why, tag,
      rule: big.qty === "laenge" ? "Ein Schritt nach rechts in der Einheitentafel: Die Einheit wird zehnmal kleiner." : undefined,
      next: missing === "small" ? `Suche die Einheit, von der genau ${fmt(f)} Stück in 1 ${big.sym} passen.` : `Suche die Einheit, in die genau ${fmt(f)} ${small.sym} passen.`,
      row,
      short: `${fmt(f)} passt zu ${convertLine(big, small)}.`,
    };
  });
}

// ---------------------------------------------------------------------------
// einheit-umrechnungszahl

const PAIRS_LENGTH_MONEY: [Unit, Unit][] = [[U.km, U.m], [U.m, U.dm], [U.dm, U.cm], [U.cm, U.mm], [U.m, U.cm], [U.m, U.mm], [U.eur, U.ct], [U.dm, U.mm]];
const PAIRS_WEIGHT_TIME: [Unit, Unit][] = [[U.t, U.kg], [U.kg, U.g], [U.g, U.mg], [U.d, U.h], [U.h, U.min], [U.min, U.s]];

/** Tipp zu einem Einheitenpaar: der nächste Handgriff zur Umrechnungszahl */
const umrechnungsHint = ([big, small]: [Unit, Unit]) =>
  big.qty === "zeit"
    ? `Wie viele ${small.name} hat 1 ${UNIT_WORD[big.sym]}? Überlege an der Uhr.`
    : big.qty === "geld"
      ? `Wie viele Cent sind 1 Euro?`
      : `Wie viele ${small.sym} sind 1 ${big.sym}? Zähle die Spalten in der Einheitentafel.`;

/** Stufe 3: Eine Einheit fehlt. Der Tipp nennt keine der beiden Einheiten, nur die Umrechnungszahl. */
const umrechnungsHintStufe3 = ([big, small]: [Unit, Unit], missing: "small" | "big") => {
  const f = factor(big, small);
  if (big.qty === "geld") return `Denk an die Münzen: Welche Einheit passt zu ${fmt(f)}?`;
  if (big.qty === "zeit") return missing === "small"
    ? `Denk an die Uhr: Welche kleinere Zeiteinheit passt zu ${fmt(f)}?`
    : `Denk an die Uhr: Welche größere Zeiteinheit passt zu ${fmt(f)} ${small.sym}?`;
  return missing === "small"
    ? `Zähle in der Einheitentafel von ${big.sym} nach rechts: Welche Einheit passt zu ${fmt(f)}?`
    : `Zähle in der Einheitentafel von ${small.sym} nach links: Welche Einheit passt zu ${fmt(f)} ${small.sym}?`;
};

const einheitUmrechnungszahl: BlockDef = {
  id: "einheit-umrechnungszahl",
  levels: [1, 2, 3],
  generate(level, rng) {
    const pairs = level === 1 ? PAIRS_LENGTH_MONEY : level === 2 ? PAIRS_WEIGHT_TIME : [...PAIRS_LENGTH_MONEY, ...PAIRS_WEIGHT_TIME];
    const chosen = sample(rng, pairs, level === 2 ? pick(rng, [3, 3, 4]) : 3);
    const unitGaps = level === 3 ? randInt(rng, 1, 2) : 0;
    // Reihenfolge der rng-Aufrufe bleibt wie bisher: erst die fehlende Seite je Einheiten-Lücke
    const unitGapMissing = Array.from({ length: unitGaps }, () => (rng() < 0.5 ? "small" : "big") as "small" | "big");
    const firstUnitGap = unitGaps > 0 ? { pair: chosen[0], missing: unitGapMissing[0] } : null;
    const content: Content[] = chosen.map(([big, small], index) => {
      const f = factor(big, small);
      if (index < unitGaps) {
        const options = [...UNITS_OF[big.qty]].reverse();
        return unitGapMissing[index] === "small"
          ? text(`1 ${big.sym} = ${fmt(f)} `, selW(options.map((unit) => unit.sym), options.indexOf(small), unitSelectMistakes(options, big, small, "small", index + 1)))
          : text("1 ", selW(options.map((unit) => unit.sym), options.indexOf(big), unitSelectMistakes(options, big, small, "big", index + 1)), ` = ${fmt(f)} ${small.sym}`);
      }
      return text(`1 ${big.sym} = `, numW(f, { unit: small.sym, mistakes: umrechnungszahlMistakesW(big, small, index + 1) }));
    });
    const lengthPair = chosen.find(([big, small]) => big.qty === "laenge" && factor(big, small) > 10);
    return {
      steps: [{
        instruction: level === 3 ? "Ergänze die Umrechnungszahl oder die fehlende Einheit." : "Ergänze die Umrechnungszahlen.",
        content: shuffle(rng, content),
        hint: firstUnitGap ? umrechnungsHintStufe3(firstUnitGap.pair, firstUnitGap.missing) : umrechnungsHint(chosen[0]),
        explanation: chosen.map(([big, small]) => convertLine(big, small)).join("; "),
        worked: [
          W("Umrechnungszahl", "Sie sagt, wie viele Stück der kleineren Einheit in 1 Stück der größeren Einheit passen."),
          ...chosen.map(([big, small]) => factorW(big, small, `${big.sym} → ${small.sym}`, ...(lengthPair && lengthPair[0] === big && lengthPair[1] === small ? showIf(tafelShow(big.f, small)) : []))),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// einheit-in-kleinere / einheit-in-groessere

function factorStep(big: Unit, small: Unit): Step {
  return {
    instruction: `Wie heißt die Umrechnungszahl von ${big.sym} in ${small.sym}?`,
    content: [text(`1 ${big.sym} = `, numW(factor(big, small), { unit: small.sym, mistakes: umrechnungszahlMistakesW(big, small, 1) }))],
    hint: umrechnungsHint([big, small]),
    explanation: convertLine(big, small),
    worked: [
      W("Was ist gefragt?", `Die Umrechnungszahl sagt, wie viele ${small.name} in 1 ${UNIT_WORD[big.sym]} passen.`),
      factorW(big, small, "Umrechnungszahl", ...showIf(big.qty === "laenge" ? tafelShow(big.f, small) : null)),
    ],
  };
}

/** Zeit: Weiterzählen in f-Schritten (Tabelle), nur für kleine Anzahlen */
function countTable(a: number, big: Unit, small: Unit): Content[] {
  const f = factor(big, small);
  if (big.qty !== "zeit" || a > 6) return [];
  return [{ t: "table", head: [[big.sym], ...Array.from({ length: a }, (_, i) => [String(i + 1)])], rows: [[[small.sym], ...Array.from({ length: a }, (_, i) => [fmt((i + 1) * f)])]], rowHeads: true }];
}

function convertAmount(rng: Rng, level: Level, big: Unit, small: Unit, dir: "down" | "up"): number {
  const f = factor(big, small);
  if (level === 1) return randInt(rng, 2, 99);
  if (level === 2) return big.qty === "zeit" ? randInt(rng, 2, big === U.d ? 60 : 99) : randInt(rng, 2, 99);
  if (big.qty === "zeit") return big === U.d ? randInt(rng, 2, 31) : randInt(rng, 13, 99);
  if (f === 10) return randInt(rng, 101, 9999);
  if (big === U.km) return randInt(rng, 101, 999);
  return dir === "up" && f === 1000 ? randInt(rng, 101, 9999) : randInt(rng, 12, 999);
}

/** S1-Hinweis: nächster Handgriff mit den Zahlen und Einheiten dieser Aufgabe */
function kleinereHint(a: number, big: Unit, small: Unit): string {
  if (big === U.m && small === U.cm) {
    return `Gehe über dm: Wie viele dm sind ${fmt(a)} m? Rechne dann die dm in cm um.`;
  }
  if (big.qty === "zeit" || big.qty === "geld") {
    return `Bei ${fmt(a)} ${big.sym}: Wie viele ${small.name} hat 1 ${UNIT_WORD[big.sym]}?`;
  }
  return `${fmt(a)} ${big.sym} in ${small.sym}: Wie viele Spalten liegt ${small.sym} rechts von ${big.sym}?`;
}

/** S2 nach Fehler: erster Rechenschritt mit den Zahlen dieser Aufgabe, ohne Ergebnis */
function kleinereRetry(a: number, big: Unit, small: Unit): string {
  const f = factor(big, small);
  if (big === U.m && small === U.cm) {
    return `Gehe zuerst von m zu dm. 1 m sind 10 dm, also rechnest du ${fmt(a)} · 10.`;
  }
  return `1 ${UNIT_WORD[big.sym]} hat ${fmt(f)} ${small.name}. Rechne ${fmt(a)} · ${fmt(f)}.`;
}

const einheitInKleinere: BlockDef = {
  id: "einheit-in-kleinere",
  levels: [1, 2, 3],
  generate(level, rng) {
    const pairs: [Unit, Unit][] = level === 1
      ? [[U.m, U.dm], [U.dm, U.cm], [U.cm, U.mm]]
      : level === 2
        ? [[U.t, U.kg], [U.kg, U.g], [U.g, U.mg], [U.h, U.min], [U.min, U.s]]
        : [...NEIGHBORS, [U.m, U.cm]];
    const [big, small] = pick(rng, pairs);
    const f = factor(big, small);
    const a = convertAmount(rng, level, big, small, "down");
    const main: Step = {
      // m → cm ist nicht die nächstkleinere Einheit (das wäre dm) – dann die Zieleinheit nennen
      instruction: big === U.m && small === U.cm ? "Rechne in cm um." : "Rechne in die nächstkleinere Einheit um.",
      content: [text(`${fmt(a)} ${big.sym} = `, numW(a * f, { unit: small.sym, mistakes: convMistakesW(a, big, small, "down", { dir: 0, factor: 1, calc: 2 }) }))],
      hint: kleinereHint(a, big, small),
      hintRetry: kleinereRetry(a, big, small),
      explanation: `${convertLine(big, small)}, also ${fmt(a)} ${big.sym} = ${fmt(a)} · ${fmt(f)} ${small.sym} = ${fmt(a * f)} ${small.sym}`,
      worked: [
        WC("Richtung", `${small.sym} ist die kleinere Einheit – du brauchst mehr Stück davon. Die Maßzahl wird größer.`, [`${big.sym} → ${small.sym}: malnehmen`]),
        factorW(big, small),
        WC("Rechnen", "Nimm die Maßzahl mit der Umrechnungszahl mal.", [`${fmt(a)} ${big.sym} · ${fmt(f)} = ${fmt(a * f)} ${small.sym}`, `${fmt(a)} ${big.sym} = **${fmt(a * f)} ${small.sym}**`], ...showIf(tafelShow(a * big.f, small)), ...countTable(a, big, small)),
      ],
    };
    if (level > 1) return { steps: [main] };
    return { steps: [factorStep(big, small), { ...main, instruction: `Rechne jetzt ${fmt(a)} ${big.sym} in ${small.sym} um.` }] };
  },
};

const einheitInGroessere: BlockDef = {
  id: "einheit-in-groessere",
  levels: [1, 2, 3],
  generate(level, rng) {
    const pairs: [Unit, Unit][] = level === 1
      ? [[U.km, U.m], [U.kg, U.g], [U.t, U.kg], [U.cm, U.mm], [U.dm, U.cm]]
      : level === 2
        ? [[U.min, U.s], [U.h, U.min], [U.d, U.h]]
        : [[U.km, U.m], [U.kg, U.g], [U.t, U.kg], [U.g, U.mg], [U.m, U.cm], [U.eur, U.ct]];
    const [big, small] = pick(rng, pairs);
    const f = factor(big, small);
    const a = level === 3 && big === U.eur ? randInt(rng, 11, 999) : convertAmount(rng, level, big, small, "up");
    const total = a * f;
    const mistakes = convMistakesW(total, big, small, "up", { dir: 0, factor: 1, calc: 2 });
    if (big.qty === "zeit") {
      for (const d of [-1, 1]) if (a + d > 0) mistakes.push(mk(a + d, `Knapp daneben: ${fmt((a + d) * f)} ${small.sym} wären ${a + d} ${big.sym}.`,
        `${fmt(a + d)} ${big.sym} sind ${fmt(a + d)} · ${f} ${small.sym} = ${fmt((a + d) * f)} ${small.sym} – das ist ${d < 0 ? "zu wenig" : "zu viel"}.`,
        { tag: "knapp daneben", rule: "Probe: Ergebnis mal Umrechnungszahl muss die Angabe ergeben.", next: `Zähle in ${f}er-Schritten genau bis ${fmt(total)} und zähle dabei die Schritte mit.`, row: 2,
          short: `${fmt(a + d)} ${big.sym} wären ${fmt((a + d) * f)} ${small.sym}.` }));
    }
    const main: Step = {
      instruction: "Rechne in die angegebene größere Einheit um.",
      content: [text(`${fmt(total)} ${small.sym} = `, numW(a, { unit: big.sym, mistakes }))],
      hint: level === 3
        ? `Rechne ${fmt(total)} ${small.sym} Schritt für Schritt in größere Einheiten. Bei jedem Schritt wird die Maßzahl kleiner.`
        : `Teile ${fmt(total)} ${small.sym} durch die Umrechnungszahl. Wie viele ganze ${big.sym} ergeben das?`,
      explanation: `${convertLine(big, small)}, also ${fmt(total)} ${small.sym} = ${fmt(total)} : ${fmt(f)} = ${fmt(a)} ${big.sym}`,
      worked: [
        WC("Richtung", `${big.sym} ist die größere Einheit – du brauchst weniger Stück davon. Die Maßzahl wird kleiner.`, [`${small.sym} → ${big.sym}: teilen`]),
        factorW(big, small),
        big.qty === "zeit"
          ? WC("Rechnen", `Wie oft passen ${f} ${small.sym} in ${fmt(total)} ${small.sym}?${f === 60 && total % 10 === 0 ? " Streiche bei beiden Zahlen eine Null." : ""}`,
            [f === 60 && total % 10 === 0 ? `${fmt(total)} : 60 = ${fmt(total / 10)} : 6 = ${fmt(a)}` : `${fmt(total)} ${small.sym} : ${f} ${small.sym} = ${fmt(a)}`, `${fmt(total)} ${small.sym} = **${fmt(a)} ${big.sym}**`], ...countTable(a, big, small))
          : WC("Rechnen", `Teile durch ${fmt(f)}: Am Ende ${String(f).length - 1 === 1 ? "fällt eine Null" : `fallen ${String(f).length - 1} Nullen`} weg.`, [`${fmt(total)} ${small.sym} : ${fmt(f)} = ${fmt(a)} ${big.sym}`, `${fmt(total)} ${small.sym} = **${fmt(a)} ${big.sym}**`], ...showIf(tafelShow(total * small.f, small))),
      ],
    };
    if (level > 1) return { steps: [main] };
    return { steps: [factorStep(big, small), { ...main, instruction: `Rechne jetzt ${fmt(total)} ${small.sym} in ${big.sym} um.` }] };
  },
};

// ---------------------------------------------------------------------------
// einheit-mehrschritt

const unitChain = (big: Unit, small: Unit) => {
  const units = UNITS_OF[big.qty];
  return units.slice(units.indexOf(big), units.indexOf(small) + 1);
};

/** Kette ohne dm (außer als Endpunkt) – so rechnet man im Kopf */
const everydayChain = (big: Unit, small: Unit) => unitChain(big, small).filter((unit) => unit !== U.dm || unit === big || unit === small);

const einheitMehrschritt: BlockDef = {
  id: "einheit-mehrschritt",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level < 3) {
      const chains: Unit[][] = level === 1
        ? [[U.km, U.m, U.dm], [U.m, U.dm, U.cm], [U.dm, U.cm, U.mm]]
        : [[U.km, U.m, U.dm, U.cm], [U.m, U.dm, U.cm, U.mm], [U.t, U.kg, U.g], [U.kg, U.g, U.mg], [U.t, U.kg, U.g, U.mg], [U.dm, U.cm, U.mm]];
      const chain = pick(rng, chains);
      const a = chain[0] === U.km || chain[0] === U.t ? randInt(rng, 2, 49) : randInt(rng, 2, level === 1 ? 199 : 89);
      const value = (unit: Unit) => (a * chain[0].f) / unit.f;
      const answers = chain.slice(1).map(value);
      const parts: Inline[] = [`${fmt(a)} ${chain[0].sym}`];
      chain.slice(1).forEach((unit, i) => {
        const prevUnit = chain[i];
        const prev = value(prevUnit);
        const step = factor(prevUnit, unit);
        const oneStep = `Geh nur einen Schritt weiter: ${prevUnit.sym} → ${unit.sym}.`;
        const mistakes = [10, 100, 1000].filter((x) => x !== step).map((x) => mk(prev * x, `Von ${prevUnit.sym} nach ${unit.sym} ist die Umrechnungszahl nicht ${fmt(x)}.`,
          `Von ${prevUnit.sym} nach ${unit.sym} gilt ${convertLine(prevUnit, unit)}. Du hast aber mit ${fmt(x)} malgenommen.`,
          { tag: "falsche Umrechnungszahl", rule: "Zähle die Stellen in der Einheitentafel zwischen den beiden Einheiten. Pro Stelle nach rechts wird mit 10 multipliziert.", next: oneStep, ...askShow(prevUnit, unit), row: i + 1,
            short: `${fmt(prev)} · ${fmt(step)}, nicht · ${fmt(x)}.` }));
        if (i > 0) mistakes.push(mk(prev, "Du hast die Zahl davor nur abgeschrieben.", `${fmt(prev)} ${prevUnit.sym} und ${fmt(prev)} ${unit.sym} sind nicht gleich viel.`,
          { tag: "nicht umgerechnet", rule: "In die kleinere Einheit wird die Zahl größer.", next: `Rechne noch einen Schritt weiter: ${convertLine(prevUnit, unit)}.`, row: i + 1,
            short: `Noch mal ${fmt(step)}: ${prevUnit.sym} → ${unit.sym}.` }));
        else mistakes.push(mk(a, "Du hast die Zahl nur abgeschrieben.", `${fmt(a)} ${prevUnit.sym} und ${fmt(a)} ${unit.sym} sind nicht gleich viel. In die kleinere Einheit wird die Zahl größer.`,
          { tag: "nicht umgerechnet", rule: "In die kleinere Einheit wird die Zahl größer.", next: `Rechne um: ${convertLine(prevUnit, unit)}.`, row: i + 1,
            short: `Noch mal ${fmt(step)}: ${prevUnit.sym} → ${unit.sym}.` }));
        parts.push(" = ", numW(value(unit), { unit: unit.sym, mistakes, avoid: answers.filter((_, j) => j > i) }));
      });
      return {
        steps: [{
          instruction: `Rechne Schritt für Schritt in ${chain[chain.length - 1].sym} um.`,
          content: [text(...parts)],
          hint: `${fmt(a)} ${chain[0].sym} in ${chain[chain.length - 1].sym}: Geh über alle Einheiten dazwischen. Nimm bei jedem Schritt mal.`,
          hintRetry: `1 ${chain[0].sym} = ${fmt(factor(chain[0], chain[1]))} ${chain[1].sym}. Rechne ${fmt(a)} ${chain[0].sym} zuerst in ${chain[1].sym} um.`,
          explanation: chain.map((unit) => `${fmt((a * chain[0].f) / unit.f)} ${unit.sym}`).join(" = "),
          worked: [
            WC("Weg", "Bei jedem Schritt wird die Einheit kleiner und die Maßzahl größer: mal die Umrechnungszahl.", [chain.map((unit) => unit.sym).join(" → ")]),
            ...chain.slice(1).map((unit, i) => WC(`${chain[i].sym} → ${unit.sym}`, `${convertLine(chain[i], unit)}.`,
              [`${fmt(value(chain[i]))} ${chain[i].sym} · ${fmt(factor(chain[i], unit))} = ${fmt(value(unit))} ${unit.sym}`, `**${fmt(value(unit))} ${unit.sym}**`],
              ...(i === chain.length - 2 ? showIf(tafelShow(a * chain[0].f, unit)) : []))),
          ],
        }],
      };
    }
    const cases: [Unit, Unit, number][] = [
      [U.t, U.mg, randInt(rng, 1, 19)], [U.h, U.s, randInt(rng, 2, 59)], [U.d, U.min, randInt(rng, 2, 30)], [U.km, U.mm, randInt(rng, 2, 49)],
      [U.kg, U.mg, randInt(rng, 2, 99)], [U.km, U.cm, randInt(rng, 2, 99)],
    ];
    const [big, small, a] = pick(rng, cases);
    const total = a * factor(big, small);
    const chain = unitChain(big, small);
    const down = rng() < 0.5;
    const steps = chain;
    const fs = steps.slice(1).map((unit, i) => factor(steps[i], unit));
    const F = factor(big, small);
    const mistakes: Mistake[] = [];
    const arrow = (list: Unit[]) => list.map((unit) => unit.sym).join(" → ");
    const way = arrow(down ? steps : [...steps].reverse());
    const allRule = `Bei der Zeit: ${steps.slice(1).map((unit, j) => convertLine(steps[j], unit)).join(", ")}.`;
    // Zeile im Lösungsweg zum Schritt steps[i] ↔ steps[i + 1] (Zeile 0 = Weg)
    const stepRow = (i: number) => (down ? i + 1 : fs.length - i);
    const lastRow = fs.length;
    // zu früh aufgehört
    for (let k = 1; k < fs.length; k++) {
      if (down) {
        const stop = steps[k];
        const intermediate = a * factor(big, stop);
        mistakes.push(mk(intermediate, `Die Zahl ${fmt(intermediate)} ${stop.sym} entsteht, wenn du nur bis ${stop.sym} umrechnest. Gesucht sind ${small.sym}.`,
          `Das ist ein Zwischenstand in ${stop.sym}. Im Antwortfeld wird ${small.sym} gefragt.`,
          { tag: "zu früh aufgehört", next: `Rechne noch weiter: ${arrow(steps.slice(k))}.`, row: k, short: `${fmt(intermediate)} ${stop.sym} sind noch ein Zwischenschritt.` }));
      } else {
        const stop = steps[steps.length - 1 - k];
        const intermediate = total / factor(stop, small);
        mistakes.push(mk(intermediate, `Die Zahl ${fmt(intermediate)} ${stop.sym} entsteht, wenn du nur bis ${stop.sym} umrechnest. Gesucht sind ${big.sym}.`,
          `Das ist ein Zwischenstand in ${stop.sym}. Im Antwortfeld wird ${big.sym} gefragt.`,
          { tag: "zu früh aufgehört", next: `Teile noch weiter: ${arrow(steps.slice(0, steps.length - k).reverse())}.`, row: k, short: `${fmt(intermediate)} ${stop.sym} sind noch ein Zwischenschritt.` }));
      }
    }
    const withFactors = (list: number[]) => { const p = list.reduce((x, y) => x * y, 1); return down ? a * p : total / p; };
    if (big.qty === "zeit") {
      // einzelne 60 durch 100 ersetzt, 24 durch 60 ersetzt, einen Schritt ausgelassen
      fs.forEach((x, i) => {
        if (x === 60) mistakes.push(mk(withFactors(fs.map((y, j) => (j === i ? 100 : y))), "Bei der Zeit ist die Umrechnungszahl nicht 100.",
          "Bei einem Schritt hast du mit 100 statt mit 60 gerechnet.",
          { tag: "mit 100 gerechnet", rule: allRule, next: "Rechne Schritt für Schritt neu.", row: stepRow(i), short: `Bei ${convertLine(steps[i], steps[i + 1])} mit 100 statt 60 gerechnet.` }));
        if (x === 24) mistakes.push(mk(withFactors(fs.map((y, j) => (j === i ? 60 : y))), "Ein Tag hat 24 h, nicht 60 h.",
          "Beim Schritt zwischen Tagen und Stunden hast du mit 60 gerechnet. 60 gehört zu Stunde und Minute – ein Tag hat aber 24 Stunden.",
          { tag: "Tag mit 60", rule: allRule, next: "Rechne den Schritt zwischen Tagen und Stunden neu.", row: stepRow(i), short: "Ein Tag hat 24 h, nicht 60 h." }));
        if (fs.length > 1) mistakes.push(mk(withFactors(fs.filter((_, j) => j !== i)), "Da fehlt ein Schritt.",
          "Du hast einen Schritt ausgelassen.",
          { tag: "Schritt ausgelassen", rule: `Über alle Einheiten dazwischen gehen – bei jedem Schritt ${down ? "malnehmen" : "teilen"}.`, next: `Geh über alle Einheiten dazwischen: ${way}.`, row: stepRow(i),
            short: `Der Schritt ${arrow(down ? [steps[i], steps[i + 1]] : [steps[i + 1], steps[i]])} fehlt.` }));
      });
      if (!down) for (const d of [-1, 1]) if (a + d > 0) mistakes.push(mk(a + d, "Knapp daneben – rechne noch einmal nach.",
        `Dein Ergebnis mal ${fs.join(" mal ")} ergibt nicht die Angabe.`,
        { tag: "knapp daneben", rule: "Probe: Ergebnis mal alle Umrechnungszahlen muss die Angabe ergeben.", next: `Teile Schritt für Schritt: ${arrow([...steps].reverse())}.`, row: lastRow,
          short: `${fmt(a + d)} ${big.sym} wären ${fmt((a + d) * F)} ${small.sym}.` }));
      const hundredAll = fs.map(() => 100);
      mistakes.push(mk(withFactors(hundredAll), "Bei der Zeit ist die Umrechnungszahl nie 100.",
        "Du hast bei jedem Schritt mit 100 gerechnet – wie bei Euro und Cent.",
        { tag: "mit 100 gerechnet", rule: allRule, next: "Rechne jeden Schritt mit der Zahl von der Uhr neu.", row: 0, short: "Bei der Zeit ist kein Schritt mal 100." }));
    } else {
      for (const [x, word] of [[10, "zu viel"], [0.1, "zu wenig"]] as [number, string][]) {
        mistakes.push(mk(down ? a * F * x : total / (F * x), `Da ist eine Null ${word}.`,
          `${down ? `Beim Malnehmen hast du eine Null ${word} angehängt.` : `Beim Teilen hast du eine Null ${word} weggestrichen.`}`,
          { tag: `Null ${word}`, rule: down ? "Bei jedem Schritt in die kleinere Einheit wird multipliziert." : "Bei jedem Schritt in die größere Einheit wird geteilt.", next: down
            ? `Zähle die Schritte ${arrow(chain)} noch einmal und multipliziere bei jedem Schritt.`
            : `Zähle die Schritte ${arrow([...chain].reverse())} noch einmal und teile bei jedem Schritt.`, row: 0,
            short: `Insgesamt ist es ${down ? "mal" : "durch"} ${fmt(F)}.` }));
      }
    }
    mistakes.push(down
      ? mk(a / F, "Falsche Richtung: In die kleinere Einheit wird die Zahl größer.", `Du hast geteilt. ${small.name} sind kleiner als ${big.name} – davon brauchst du mehr Stück.`,
        { tag: "falsche Richtung", rule: "In die kleinere Einheit: bei jedem Schritt malnehmen.", next: "Nimm bei jedem Schritt mal.", row: 0, short: "Mal statt geteilt." })
      : mk(total * F, "Falsche Richtung: In die größere Einheit wird die Zahl kleiner.", `Du hast malgenommen. ${big.name} sind größer als ${small.name} – davon brauchst du weniger Stück.`,
        { tag: "falsche Richtung", rule: "In die größere Einheit: bei jedem Schritt teilen.", next: "Teile bei jedem Schritt.", row: 0, short: "Geteilt statt mal." }));
    mistakes.push(down
      ? mk(a, "Du hast die Zahl nur abgeschrieben. Rechne noch um.", `Dieselbe Zahl in ${big.sym} und in ${small.sym} ist nicht gleich viel. In die kleinere Einheit wird die Maßzahl größer.`,
        { tag: "nicht umgerechnet", next: `Geh Schritt für Schritt ${arrow(steps)} und nimm jedes Mal mal.`, row: 0, short: "Die Zahl muss noch umgerechnet werden." })
      : mk(total, "Du hast die Zahl nur abgeschrieben. Rechne noch um.", `Dieselbe Zahl in ${small.sym} und in ${big.sym} ist nicht gleich viel. In die größere Einheit wird die Maßzahl kleiner.`,
        { tag: "nicht umgerechnet", next: `Geh Schritt für Schritt ${arrow([...steps].reverse())} und teile jedes Mal.`, row: 0, short: "Die Zahl muss noch umgerechnet werden." }));
    const val = (unit: Unit) => (a * big.f) / unit.f;
    const stepLines = down
      ? steps.slice(1).map((unit, i) => WC(`${steps[i].sym} → ${unit.sym}`, `${convertLine(steps[i], unit)}: mal ${fmt(fs[i])}.`,
        [`${fmt(val(steps[i]))} ${steps[i].sym} = ${i === fs.length - 1 ? "**" : ""}${fmt(val(unit))} ${unit.sym}${i === fs.length - 1 ? "**" : ""}`]))
      : [...steps].reverse().slice(1).map((unit, i) => {
        const from = [...steps].reverse()[i];
        const last = i === fs.length - 1;
        return WC(`${from.sym} → ${unit.sym}`, `${convertLine(unit, from)}: durch ${fmt(factor(unit, from))}.`,
          [`${fmt(val(from))} ${from.sym} = ${last ? "**" : ""}${fmt(val(unit))} ${unit.sym}${last ? "**" : ""}`]);
      });
    const firstRetry = down
      ? `${fmt(a)} ${big.sym} · ${fmt(factor(big, chain[1]))} = ${fmt(a * factor(big, chain[1]))} ${chain[1].sym}. Rechne dann weiter bis ${small.sym}.`
      : `${fmt(total)} ${small.sym} : ${fmt(factor(chain[chain.length - 2], small))} = ${fmt(total / factor(chain[chain.length - 2], small))} ${chain[chain.length - 2].sym}. Rechne dann weiter bis ${big.sym}.`;
    return {
      steps: [{
        instruction: down ? "Rechne in die kleine Einheit um." : "Rechne in die große Einheit um.",
        content: [down
          ? text(`${fmt(a)} ${big.sym} = `, numW(total, { unit: small.sym, mistakes }))
          : text(`${fmt(total)} ${small.sym} = `, numW(a, { unit: big.sym, mistakes }))],
        hint: down
          ? `${fmt(a)} ${big.sym} in ${small.sym}: Nimm bei jedem Schritt mal. Weg: ${chain.map((unit) => unit.sym).join(" → ")}.`
          : `${fmt(total)} ${small.sym} in ${big.sym}: Teile bei jedem Schritt. Weg: ${[...chain].reverse().map((unit) => unit.sym).join(" → ")}.`,
        hintRetry: firstRetry,
        explanation: (down ? chain : [...chain].reverse()).map((unit) => `${fmt((a * big.f) / unit.f)} ${unit.sym}`).join(" = "),
        worked: [
          WC("Weg", down
            ? "Geh über die Einheiten dazwischen. In die kleinere Einheit nimmst du jedes Mal mit der Umrechnungszahl mal."
            : "Geh über die Einheiten dazwischen. In die größere Einheit teilst du jedes Mal durch die Umrechnungszahl.", [way]),
          ...stepLines,
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// einheit-geld

const PRICES: { id: string; say: string; range: [number, number, number]; wholeOnly?: boolean }[] = [
  { id: "eis", say: "Eine Kugel Eis kostet", range: [120, 200, 10] },
  { id: "heft", say: "Ein Heft kostet", range: [60, 150, 5] },
  { id: "brezel", say: "Eine Brezel kostet", range: [80, 150, 10] },
  { id: "kino", say: "Eine Kinokarte kostet", range: [600, 1000, 50] },
  { id: "buch", say: "Ein Buch kostet", range: [799, 1599, 100] },
  { id: "fussball", say: "Ein Fußball kostet", range: [1500, 3000, 100] },
  { id: "fahrrad", say: "Ein Fahrrad kostet", range: [24_900, 49_900, 1000] },
  { id: "bus", say: "Eine Busfahrkarte kostet", range: [180, 300, 10] },
  { id: "freibad", say: "Der Eintritt ins Freibad kostet", range: [250, 450, 50] },
  { id: "taschengeld", say: "Das Taschengeld für einen Monat beträgt", range: [1500, 3000, 500], wholeOnly: true },
  { id: "tshirt", say: "Ein T-Shirt kostet", range: [999, 1999, 250] },
];

/** Stufe 3: Beträge mit Null nach dem Komma (30,05 €) oder unter 1 € (0,45 €) */
const PRICES_L3: { id: string; say: string; value: (rng: Rng) => number }[] = [
  { id: "einkauf", say: "Der Einkauf im Supermarkt kostet", value: (rng) => 100 * randInt(rng, 12, 60) + randInt(rng, 1, 9) },
  { id: "kassenbon", say: "Auf dem Kassenbon steht", value: (rng) => 100 * randInt(rng, 3, 40) + randInt(rng, 1, 9) },
  { id: "eiscafe", say: "Die Rechnung im Eiscafé beträgt", value: (rng) => 100 * randInt(rng, 8, 30) + randInt(rng, 1, 9) },
  { id: "broetchen", say: "Ein Brötchen kostet", value: (rng) => 5 * randInt(rng, 7, 13) },
  { id: "kaugummi", say: "Ein Kaugummi am Kiosk kostet", value: (rng) => pick(rng, [5, 10, 15, 20]) },
];

const COINS: { id: string; say: (name: string, x: string) => string }[] = [
  { id: "sparschwein", say: (name, x) => `${name} zählt die Münzen im Sparschwein: ${x}.` },
  { id: "klassenkasse", say: (_, x) => `In der Klassenkasse sind ${x} in Münzen.` },
  { id: "kuchenverkauf", say: (_, x) => `Beim Kuchenverkauf wurden ${x} eingenommen – alles in Münzen.` },
  { id: "spardose", say: (name, x) => `${name} leert die Spardose und zählt ${x}.` },
  { id: "flohmarkt", say: (name, x) => `${name} hat auf dem Flohmarkt ${x} eingenommen – nur Münzen.` },
];

/** Fehler bei Euro (Kommazahl) → Cent. Zeilen im Lösungsweg: 1 = Stellen lesen/umrechnen, 2 = zusammenzählen (bei Cent-Rest) */
function euroToCentMistakes(v: number): Mistake[] {
  const e = Math.floor(v / 100);
  const c = v % 100;
  const eur = q(v, U.eur);
  const cc = c < 10 ? `0${c}` : String(c);
  const read = 1;
  const sum = c === 0 ? 1 : 2;
  const twoPlaces = "Hinter dem Komma stehen bei Euro genau zwei Stellen: die Cent.";
  const out: Mistake[] = [];
  if (c > 0 && c < 10) {
    out.push(mk(e * 10 + c, "Achtung, Null nach dem Komma!",
      `Bei ${eur} steht direkt hinter dem Komma eine 0. Die zwei Stellen hinter dem Komma sind die Cent – die 0 zeigt, dass es weniger als 10 ct sind.${e > 0 ? " Beim Umrechnen der Euro ist eine Null verloren gegangen." : ""}`,
      { tag: "Null übersehen", rule: twoPlaces, next: e > 0 ? `Rechne die ${e} € ganz in Cent um (1 € = 100 ct) – dabei darf keine Null verloren gehen.` : "Vor dem Komma steht 0 €, da kommt nichts dazu.",
        row: read, short: `${cc} hinter dem Komma sind ${c} ct; ${e} € sind ${e * 100} ct.` }));
    out.push(mk(e * 100 + c * 10, `Hinter dem Komma steht 0${c}, nicht ${c}0.`,
      `Die erste Stelle hinter dem Komma zählt die Zehner-Cent, die zweite die einzelnen Cent. Bei ${eur} steht an der ersten Stelle eine 0 – es sind also keine Zehner-Cent dabei.`,
      { tag: "Zehner-Cent", rule: twoPlaces, next: e > 0 ? "Rechne die Euro in ct um und addiere die Cent." : "Lies die zwei Stellen hinter dem Komma als Cent.", row: read, short: `0${c} sind ${c} ct, nicht ${c * 10} ct.` }));
  }
  if (c > 0 && c % 10 === 0) out.push(mk(e * 10 + c / 10, "Die Null am Ende gehört zu den Cent.",
    `Bei ${eur} stehen hinter dem Komma zwei Stellen, und beide gehören zu den Cent – auch die Null am Ende. Du hast diese Null weggelassen.`,
    { tag: "Endnull weggelassen", rule: twoPlaces, next: e > 0 ? "Rechne die Euro vor dem Komma in ct um (1 € = 100 ct) und addiere die Cent." : "Schreibe beide Ziffern hinter dem Komma als Cent.",
      row: read, short: `Hinter dem Komma stehen ${c} ct, nicht ${c / 10} ct.` }));
  if (c > 0 && e > 0) {
    out.push(mk(e, "Vergiss die Cent hinter dem Komma nicht.",
      "Du hast nur die Zahl vor dem Komma abgeschrieben. Vor dem Komma stehen die Euro, hinter dem Komma die Cent.",
      { tag: "nur die Euro", rule: "Vor dem Komma Euro, hinter dem Komma Cent.", next: "Rechne die Euro in Cent um und zähle die Cent hinter dem Komma dazu.", row: sum, short: `Das sind nur die Euro – und noch nicht in Cent.` }));
    out.push(mk(e * 100, "Die Cent hinter dem Komma fehlen noch.",
      `Die ${e} € hast du richtig in Cent umgerechnet. Hinter dem Komma stehen aber noch ${c} ct – die gehören auch dazu.`,
      { tag: "Cent vergessen", next: "Zähle die Cent hinter dem Komma noch dazu.", row: sum, short: `Hier fehlen noch ${c} ct.` }));
  }
  if (c > 0 && e === 0) out.push(mk(0, "Vor dem Komma steht 0 € – aber hinter dem Komma stehen noch Cent.",
    "Du hast nur die Euro vor dem Komma umgerechnet. Die zwei Stellen hinter dem Komma sind die Cent – die gehören auch dazu.",
    { tag: "Cent vergessen", rule: twoPlaces, next: "Schreibe die zwei Stellen hinter dem Komma als Cent.", row: sum, short: "Die Cent hinter dem Komma fehlen." }));
  if (c > 0) out.push(mk(c, "Das sind nur die Cent hinter dem Komma.",
    `${c} ct sind nur der Teil hinter dem Komma.${e > 0 ? ` Vor dem Komma stehen noch ${e} €.` : ""}`,
    { tag: e > 0 ? "Euro vergessen" : "Null davor", next: e > 0 ? `Rechne die ${e} € in Cent um und addiere.` : "Vor dem Komma steht 0 €. Schreibe die Cent ohne Null davor.",
      row: sum, short: e > 0 ? `Die ${e} € (${e * 100} ct) fehlen.` : "Das sind nur die Cent." }));
  if (c > 0) out.push(mk(v * 10, "Da ist eine Null zu viel.",
    "Du hast noch eine Null angehängt, obwohl die Cent schon hinter dem Komma stehen.",
    { tag: "Null zu viel", rule: twoPlaces, next: "Hänge keine Null mehr an.", row: read, short: "Da ist eine Null zu viel angehängt." }));
  if (c > 0) out.push(mk(v * 100, "Die Cent stehen schon hinter dem Komma – nicht noch einmal mal 100.",
    "Du hast das Komma weggelassen und dann noch mit 100 malgenommen. Die zwei Ziffern hinter dem Komma sind aber schon die Cent.",
    { tag: "doppelt umgerechnet", rule: twoPlaces, next: "Rechne nur die Euro vor dem Komma in Cent um und zähle die Cent dazu.", row: sum, short: `Die ${cc} hinter dem Komma sind schon Cent.` }));
  if (c > 0 && e === 0) out.push(mk(v * 1000, "Da sind zu viele Nullen.",
    `${eur} ist weniger als 1 €, also weniger als 100 ct. Die zwei Ziffern hinter dem Komma sind schon die Cent.`,
    { tag: "zu viele Nullen", rule: twoPlaces, next: "Hänge keine Nullen an.", row: read, short: "Weniger als 1 € sind weniger als 100 ct." }));
  if (c === 0) {
    const zeros = "1 € = 100 ct: In Cent hängst du an die Euro-Zahl zwei Nullen an.";
    out.push(mk(e * 10, "Da fehlt eine Null.",
      "Du hast nur eine Null angehängt.",
      { tag: "Null fehlt", rule: zeros, next: "Zähle, wie viele Cent ein Euro hat – so viele Nullen hängst du an.", row: sum, short: `An ${e} gehören zwei Nullen.` }));
    out.push(mk(e * 1000, "Da ist eine Null zu viel.",
      "Du hast drei Nullen angehängt.",
      { tag: "Null zu viel", rule: zeros, next: "Zähle, wie viele Cent ein Euro hat – so viele Nullen hängst du an.", row: sum, short: `An ${e} gehören nur zwei Nullen.` }));
    out.push(mk(e, "Du hast die Zahl nur abgeschrieben.",
      "Euro und Cent sind nicht gleich viel wert – 1 ct ist viel weniger als 1 €.",
      { tag: "nicht umgerechnet", rule: "In die kleinere Einheit wird die Zahl größer.", next: "In Cent wird die Zahl größer: Nimm mit der Umrechnungszahl mal.", row: sum, short: "Die Zahl muss noch mal 100 genommen werden." }));
    out.push(mk(e + 100, "Nicht addieren – malnehmen.",
      "Jeder einzelne Euro ist 100 ct. Du darfst die 100 also nicht nur einmal dazuzählen.",
      { tag: "addiert", rule: "Umrechnen heißt malnehmen, nicht dazuzählen.", next: "Nimm mit der Umrechnungszahl mal, statt sie zu addieren.", row: sum, short: `${e} · 100, nicht ${e} + 100.` }));
  }
  return out;
}

/** Fehler bei Cent → Euro. Zeilen: 0 = Richtung, 1 = umrechnen bzw. ganze Euro, 2 = Komma setzen (bei Cent-Rest) */
function centToEuroMistakes(v: number): Mistake[] {
  const e = Math.floor(v / 100);
  const c = v % 100;
  const ct = q(v, U.ct);
  const commaRow = c === 0 ? 1 : 2;
  const two = "In Euro stehen hinter dem Komma genau zwei Stellen: die Cent.";
  const out: Mistake[] = [mk(v, "Du hast noch nicht umgerechnet. 100 ct sind 1 €.",
    `${ct} ist die Zahl in Cent. In Euro wird die Zahl kleiner, weil 1 € = 100 ct.`,
    { tag: "nicht umgerechnet", rule: "In die größere Einheit wird die Zahl kleiner: durch 100.", next: "Die letzten beiden Ziffern sind die Cent und kommen hinter das Komma.", row: 0, short: "Die Zahl ist noch in Cent." })];
  if (c > 0 && c < 10) out.push(mk((10 * e + c) / 10, "Hinter dem Komma brauchst du zwei Stellen für die Cent.",
    `${fmt((10 * e + c) / 10)} € wären ${e} € und ${c * 10} ct. Bei ${ct} sind es aber nur ${c} ct.`,
    { tag: "Null fehlt", rule: two, next: `Schreibe hinter das Komma eine 0 und dann die ${c}.`, row: commaRow, short: `${c} ct schreibt man als 0${c} hinter dem Komma.` }));
  if (c > 0 && e > 0) out.push(mk(e, "Vergiss die Cent nicht – sie kommen hinter das Komma.",
    `Du hast nur die ganzen Euro aufgeschrieben. Von ${ct} bleiben ${c} ct übrig.`,
    { tag: "Cent vergessen", rule: two, next: "Schreibe die übrigen Cent mit zwei Stellen hinter das Komma.", row: commaRow, short: `Die ${c} ct fehlen hinter dem Komma.` }));
  out.push(mk(v / 10, "Das Komma steht an der falschen Stelle.",
    "Du hast nur durch 10 geteilt. 1 € = 100 ct – also teilst du durch 100.",
    { tag: "Komma verrutscht", rule: two, next: "Rücke das Komma zwei Stellen nach links.", row: commaRow, short: "Durch 100 teilen, nicht durch 10." }));
  out.push(mk(v / 1000, "Das Komma steht zu weit links.",
    "Du hast durch 1000 geteilt. 1 € = 100 ct – also teilst du durch 100.",
    { tag: "Komma verrutscht", rule: two, next: "Setze das Komma so, dass dahinter genau zwei Ziffern stehen.", row: commaRow, short: "Durch 100 teilen, nicht durch 1000." }));
  out.push(mk(v * 100, "Falsche Richtung: In Euro wird die Zahl kleiner.",
    "Du hast mit 100 malgenommen. Euro ist die größere Einheit – davon brauchst du weniger Stück.",
    { tag: "falsche Richtung", rule: "In die größere Einheit wird die Zahl kleiner: teilen.", next: "Teile durch die Umrechnungszahl, statt malzunehmen.", row: 0, short: "Geteilt statt mal." }));
  if (c === 0) out.push(mk(v * 10, "Du hast eine Null angehängt statt Nullen gestrichen.",
    "In Euro wird die Zahl kleiner, weil 1 € viel mehr wert ist als 1 ct.",
    { tag: "falsche Richtung", rule: "In die größere Einheit wird die Zahl kleiner: Nullen streichen.", next: "Streiche Nullen, statt sie anzuhängen.", row: 0, short: "Nullen streichen, nicht anhängen." }));
  if (c === 0 && !Number.isInteger(v / 1000)) out.push(mk(Math.floor(v / 1000), "Du hast zu viele Stellen weggestrichen.",
    "Du hast drei Stellen weggestrichen – dabei ist eine Ziffer verloren gegangen.",
    { tag: "zu viel gestrichen", rule: "1 € = 100 ct: Du darfst nur die zwei Nullen am Ende streichen.", next: "Streiche nur die zwei Nullen am Ende.", row: 1, short: "Bei 100 fallen nur zwei Nullen weg." }));
  return out;
}

const einheitGeld: BlockDef = {
  id: "einheit-geld",
  levels: [1, 2, 3],
  generate(level, rng) {
    const toCent = rng() < 0.5;
    let v: number;
    let intro: string;
    let context: string;
    if (toCent && level === 3) {
      const item = pick(rng, PRICES_L3);
      v = item.value(rng);
      intro = `${item.say} ${q(v, U.eur)}.`;
      context = "preis: " + item.id;
    } else if (toCent) {
      const item = pick(rng, PRICES.filter((entry) => (level === 1 ? entry.range[1] >= 500 : !entry.wholeOnly)));
      const [min, max, step] = item.range;
      v = min + step * randInt(rng, 0, Math.floor((max - min) / step));
      if (level === 1) v = Math.max(100, Math.round(v / 100) * 100);
      else if (v % 100 === 0) v = v >= 5000 ? v - 1 : v + 50;
      intro = `${item.say} ${q(v, U.eur)}.`;
      context = "preis: " + item.id;
    } else {
      if (level === 1) v = 100 * randInt(rng, 2, 60);
      else if (level === 2) v = pick(rng, [randInt(rng, 101, 999), 10 * randInt(rng, 11, 99), randInt(rng, 1001, 4999)]);
      else v = pick(rng, [100 * randInt(rng, 1, 60) + randInt(rng, 1, 9), randInt(rng, 1001, 9999), randInt(rng, 11, 99)]);
      if (level > 1 && v % 100 === 0) v += level === 2 ? 50 : 5;
      const item = pick(rng, COINS);
      intro = item.say(pick(rng, NAMES), q(v, U.ct));
      context = "muenzen: " + item.id;
    }
    const e = Math.floor(v / 100);
    const c = v % 100;
    return {
      context,
      intro: [text(intro)],
      steps: [{
        instruction: toCent ? "Wie viele Cent sind das?" : "Wie viel Euro sind das?",
        content: [toCent
          ? text(`${q(v, U.eur)} = `, numW(v, { unit: "ct", mistakes: euroToCentMistakes(v) }))
          : text(`${q(v, U.ct)} = `, numW(v / 100, { unit: "€", mistakes: centToEuroMistakes(v) }))],
        hint: toCent
          ? c === 0
            ? `1 € = 100 ct. Bei ${e} € hängst du zwei Nullen an.`
            : `1 € = 100 ct. Bei ${q(v, U.eur)} stehen die Cent hinter dem Komma.`
          : `1 € = 100 ct. Die letzten beiden Ziffern von ${fmt(v)} ct kommen hinter das Komma.`,
        explanation: c === 0
          ? toCent ? `${e} € = ${e} · 100 ct = ${fmt(v)} ct` : `${fmt(v)} ct = ${fmt(v)} : 100 € = ${e} €`
          : toCent
            ? `${q(v, U.eur)} = ${e} € ${c} ct = ${e > 0 ? `${fmt(e * 100)} ct + ${c} ct = ` : ""}${fmt(v)} ct`
            : `${fmt(v)} ct = ${e} € ${c} ct = ${q(v, U.eur)}`,
        worked: toCent
          ? [
            WC("Euro und Cent", c === 0 ? "Ein Euro hat 100 Cent." : "Vor dem Komma stehen die Euro, die zwei Stellen dahinter die Cent.", ["1 € = 100 ct"]),
            ...(c === 0
              ? [WC("Umrechnen", "In Cent wird die Zahl größer: mal 100, also zwei Nullen anhängen.", [`${e} € · 100 = ${fmt(v)} ct`, `${e} € = **${fmt(v)} ct**`], ...showIf(tafelShow(v, U.ct)))]
              : [
                WC("Stellen lesen", c < 10 ? `Hinter dem Komma steht 0${c}, also ${c} ct.` : `Hinter dem Komma stehen ${c} ct.`, [`${q(v, U.eur)} = ${e} € ${c} ct`]),
                e > 0
                  ? WC("Zusammen", "Die Euro in Cent umrechnen, dann die Cent dazuzählen.", [`${e} € = ${fmt(e * 100)} ct`, `${fmt(e * 100)} ct + ${c} ct = **${fmt(v)} ct**`], ...showIf(tafelShow(v, U.ct, U.eur)))
                  : WC("Zusammen", "Vor dem Komma stehen 0 € – es bleiben nur die Cent.", [`**${fmt(v)} ct**`], ...showIf(tafelShow(v, U.ct, U.eur))),
              ]),
          ]
          : [
            WC("Richtung", "In Euro wird die Zahl kleiner: Du teilst durch 100.", ["100 ct = 1 €"]),
            ...(c === 0
              ? [WC("Umrechnen", "Beim Teilen durch 100 fallen zwei Nullen weg.", [`${fmt(v)} ct : 100 = ${e} €`, `${fmt(v)} ct = **${e} €**`], ...showIf(tafelShow(v, U.ct)))]
              : [
                e > 0
                  ? WC("Ganze Euro", `In ${fmt(v)} ct stecken ${e} ganze Euro. Übrig ${c === 1 ? "bleibt" : "bleiben"} ${c} ct.`, [`${fmt(e * 100)} ct = ${e} €`, `${fmt(v)} ct − ${fmt(e * 100)} ct = ${c} ct`])
                  : W("Weniger als 1 €", `${fmt(v)} ct sind weniger als 100 ct: Vor das Komma kommt eine 0.`),
                WC("Komma setzen", `Die Cent kommen mit zwei Stellen hinter das Komma${c < 10 ? ` – also 0${c}` : ""}.`, [`**${q(v, U.eur)}**`], ...showIf(tafelShow(v, U.ct, U.eur))),
              ]),
          ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// einheit-zeit-bruchteile

interface Fraction { id: string; phrase: string; value: number; unit: Unit; kind: "h" | "min" | "d"; level: Level; wrong?: number; }

/** Rechenweg je Bruchteil (mit Ergebnis) */
const FRACTION_WAY: Record<string, { text: string; calc: string[] }> = {
  "halbe-h": { text: "Die Hälfte einer Stunde.", calc: ["1 h = 60 min", "60 min : 2 = **30 min**"] },
  "viertel-h": { text: "Ein Viertel einer Stunde.", calc: ["1 h = 60 min", "60 min : 4 = **15 min**"] },
  "halbe-min": { text: "Die Hälfte einer Minute.", calc: ["1 min = 60 s", "60 s : 2 = **30 s**"] },
  "halber-tag": { text: "Die Hälfte eines Tages.", calc: ["1 d = 24 h", "24 h : 2 = **12 h**"] },
  "dreiviertel-h": { text: "Ein Viertel sind 15 min, drei Viertel dreimal so viel.", calc: ["60 min : 4 = 15 min", "3 · 15 min = **45 min**"] },
  "eineinhalb-h": { text: "Eine ganze Stunde und eine halbe Stunde.", calc: ["60 min + 30 min = **90 min**"] },
  "zweieinhalb-h": { text: "Zwei ganze Stunden und eine halbe Stunde.", calc: ["2 · 60 min = 120 min", "120 min + 30 min = **150 min**"] },
  "eineinhalb-min": { text: "Eine ganze Minute und eine halbe Minute.", calc: ["60 s + 30 s = **90 s**"] },
  "eineinhalb-d": { text: "Ein ganzer Tag und ein halber Tag.", calc: ["24 h + 12 h = **36 h**"] },
  "zweieinhalb-d": { text: "Zwei ganze Tage und ein halber Tag.", calc: ["2 · 24 h = 48 h", "48 h + 12 h = **60 h**"] },
};

/** nächster Handgriff je Bruchteil (ohne Ergebnis) */
const FRACTION_NEXT: Record<string, string> = {
  "halbe-h": "Teile die Minuten einer ganzen Stunde durch 2.",
  "viertel-h": "Teile die Minuten einer ganzen Stunde durch 4.",
  "halbe-min": "Teile die Sekunden einer ganzen Minute durch 2.",
  "halber-tag": "Teile die Stunden eines ganzen Tages durch 2.",
  "dreiviertel-h": "Teile die Stunde in 4 gleiche Teile und nimm 3 davon.",
  "eineinhalb-h": "Rechne eine ganze Stunde in Minuten um und zähle eine halbe Stunde dazu.",
  "zweieinhalb-h": "Rechne zwei ganze Stunden in Minuten um und zähle eine halbe Stunde dazu.",
  "eineinhalb-min": "Rechne eine ganze Minute in Sekunden um und zähle eine halbe Minute dazu.",
  "eineinhalb-d": "Rechne einen ganzen Tag in Stunden um und zähle einen halben Tag dazu.",
  "zweieinhalb-d": "Rechne zwei ganze Tage in Stunden um und zähle einen halben Tag dazu.",
};

/** typische Fehler je Bruchteil; row = Zeile dieses Bruchteils im Lösungsweg */
function fractionMistakes(fr: Fraction, row: number, peers: Fraction[]): Mistake[] {
  const phrase = capitalize(fr.phrase.replace("einen halben", "ein halber"));
  const D = (tag: string): Detail => ({
    tag,
    rule: /mit (100|60) gerechnet/.test(tag) ? "Bei Zeitspannen zählt die Grundzeit der genannten Einheit. Verwende nicht automatisch einen Faktor aus einer anderen Größe." : "Halb heißt durch 2, ein Viertel durch 4, eineinhalb heißt ein Ganzes plus die Hälfte.",
    next: FRACTION_NEXT[fr.id], row,
    short: `${phrase} ${/^(Ein|Eine) /.test(phrase) ? "ist" : "sind"} ${fr.value} ${fr.unit.sym}.`,
  });
  const whole = fr.kind === "d" ? 24 : 60;
  const bigWord = fr.kind === "d" ? "Tag" : fr.kind === "h" ? "Stunde" : "Minute";
  const small = fr.unit.sym;
  const hundred = mk(fr.wrong ?? 0, `Ein${fr.kind === "h" ? "e" : fr.kind === "min" ? "e" : ""} ${bigWord} hat ${whole} ${small}, nicht 100.`,
    `Du hast so gerechnet, als hätte ein${fr.kind === "d" ? "" : "e"} ${bigWord} 100 ${small} – wie 1 m = 100 cm. Bei der Zeit ist das anders: 1 ${fr.kind} = ${whole} ${small}. Rechne mit ${whole} neu.`, D("mit 100 gerechnet"));
  const list: Record<string, Mistake[]> = {
    "halbe-h": [
      mk(60, "Das ist eine ganze Stunde.", "60 min sind eine ganze Stunde. Gefragt ist nur die Hälfte davon – teile 60 min durch 2.", D("ganze Stunde")),
      mk(15, "Das ist eine Viertelstunde.", "15 min sind ein Viertel einer Stunde. Eine halbe Stunde ist doppelt so lang – teile 60 min durch 2.", D("Viertel statt Hälfte")),
      mk(120, "Du hast verdoppelt statt halbiert.", "120 min sind zwei ganze Stunden. „Halbe“ heißt: durch 2 teilen, nicht mal 2 nehmen.", D("verdoppelt")),
    ],
    "viertel-h": [
      mk(30, "Das ist eine halbe Stunde.", "30 min sind die Hälfte einer Stunde. Ein Viertel ist nur halb so lang – teile 60 min durch 4.", D("halbe Stunde")),
      mk(45, "Das ist eine Dreiviertelstunde.", "45 min sind drei Viertel einer Stunde. Gefragt ist nur ein Viertel – teile 60 min durch 4.", D("drei Viertel")),
      mk(4, "Die 4 steckt im Wort „Viertel“ – rechne noch.", "„Viertel“ heißt: Die Stunde wird in 4 gleiche Teile geteilt. Rechne 60 min : 4.", D("Zahl aus dem Wort")),
    ],
    "halbe-min": [
      mk(60, "Das ist eine ganze Minute.", "60 s sind eine ganze Minute. Gefragt ist nur die Hälfte davon – teile 60 s durch 2.", D("ganze Minute")),
      mk(15, "Das ist nur eine Viertelminute.", "15 s sind ein Viertel einer Minute. Eine halbe Minute ist doppelt so lang – teile 60 s durch 2.", D("Viertel statt Hälfte")),
      mk(120, "Du hast verdoppelt statt halbiert.", "120 s sind zwei ganze Minuten. „Halbe“ heißt: durch 2 teilen, nicht mal 2 nehmen.", D("verdoppelt")),
    ],
    "halber-tag": [
      mk(24, "Das ist ein ganzer Tag.", "24 h sind ein ganzer Tag mit Nacht. Gefragt ist nur die Hälfte davon – teile 24 h durch 2.", D("ganzer Tag")),
      mk(30, "Mit 60 gerechnet – ein Tag hat aber 24 h.", "30 ist die Hälfte von 60. Die 60 gehört aber zu Stunde und Minute. Ein Tag hat 24 Stunden – nimm davon die Hälfte.", D("mit 60 gerechnet")),
      mk(6, "Das ist nur ein Viertel eines Tages.", "6 h sind ein Viertel von 24 h. Eine Hälfte ist doppelt so viel – teile 24 h durch 2.", D("Viertel statt Hälfte")),
      mk(48, "Du hast verdoppelt statt halbiert.", "48 h sind zwei ganze Tage. „Halber Tag“ heißt: 24 h durch 2 teilen.", D("verdoppelt")),
    ],
    "dreiviertel-h": [
      mk(15, "Das ist nur ein Viertel.", "15 min sind ein Viertel einer Stunde. Drei Viertel sind dreimal so viel.", D("nur ein Viertel")),
      mk(30, "Das ist eine halbe Stunde.", "30 min sind zwei Viertel, also eine halbe Stunde. Gefragt sind drei Viertel – ein Viertel mehr.", D("halbe Stunde")),
      mk(34, "Drei Viertel heißt nicht „3 und 4“.", "Du hast die Ziffern 3 und 4 hintereinander geschrieben. Drei Viertel heißt: Teile die Stunde in 4 gleiche Teile (je 15 min) und nimm 3 davon.", D("Ziffern aneinander")),
    ],
    "eineinhalb-h": [
      mk(60, "Das ist nur eine Stunde.", "60 min sind eine ganze Stunde. „Eineinhalb“ heißt: eine ganze Stunde und noch eine halbe dazu.", D("Hälfte vergessen")),
      mk(30, "Das ist nur die halbe Stunde.", "30 min sind eine halbe Stunde. Bei „eineinhalb“ kommt noch eine ganze Stunde dazu.", D("Ganzes vergessen")),
      mk(130, "1 h 30 min sind nicht 130 min.", "Du hast 1 h und 30 min einfach hintereinander geschrieben. 1 h sind aber 60 min – rechne 60 min + 30 min.", D("Zahlen aneinander")),
      mk(120, "Das sind zwei ganze Stunden.", "120 min sind zwei Stunden. „Eineinhalb“ ist eine halbe Stunde weniger: eine ganze Stunde und eine halbe.", D("zu viel")),
    ],
    "zweieinhalb-h": [
      mk(120, "Die halbe Stunde fehlt noch.", "120 min sind zwei ganze Stunden. „Zweieinhalb“ heißt: zwei Stunden und noch eine halbe dazu.", D("Hälfte vergessen")),
      mk(230, "2 h 30 min sind nicht 230 min.", "Du hast 2 h und 30 min einfach hintereinander geschrieben. 2 h sind aber 2 · 60 min – rechne dann noch 30 min dazu.", D("Zahlen aneinander")),
      mk(180, "Das sind drei ganze Stunden.", "180 min sind drei Stunden. „Zweieinhalb“ ist eine halbe Stunde weniger.", D("zu viel")),
      mk(90, "Das sind eineinhalb Stunden.", "90 min sind eine Stunde und eine halbe. „Zweieinhalb“ heißt: zwei ganze Stunden und eine halbe.", D("zu wenig")),
    ],
    "eineinhalb-min": [
      mk(60, "Das ist nur eine Minute.", "60 s sind eine ganze Minute. „Eineinhalb“ heißt: eine ganze Minute und noch eine halbe dazu.", D("Hälfte vergessen")),
      mk(30, "Das ist nur die halbe Minute.", "30 s sind eine halbe Minute. Bei „eineinhalb“ kommt noch eine ganze Minute dazu.", D("Ganzes vergessen")),
      mk(130, "1 min 30 s sind nicht 130 s.", "Du hast 1 min und 30 s einfach hintereinander geschrieben. 1 min sind aber 60 s – rechne 60 s + 30 s.", D("Zahlen aneinander")),
      mk(120, "Das sind zwei ganze Minuten.", "120 s sind zwei Minuten. „Eineinhalb“ ist eine halbe Minute weniger.", D("zu viel")),
    ],
    "eineinhalb-d": [
      mk(24, "Das ist nur ein Tag.", "24 h sind ein ganzer Tag. „Eineinhalb“ heißt: ein ganzer Tag und noch ein halber dazu.", D("Hälfte vergessen")),
      mk(12, "Das ist nur der halbe Tag.", "12 h sind ein halber Tag. Bei „eineinhalb“ kommt noch ein ganzer Tag dazu.", D("Ganzes vergessen")),
      mk(90, "Mit 60 gerechnet – ein Tag hat aber 24 h.", "90 wäre eineinhalbmal 60. Ein Tag hat aber 24 Stunden, nicht 60. Rechne mit 24 h.", D("mit 60 gerechnet")),
      mk(48, "Das sind zwei ganze Tage.", "48 h sind zwei Tage. „Eineinhalb“ ist ein halber Tag weniger.", D("zu viel")),
    ],
    "zweieinhalb-d": [
      mk(48, "Der halbe Tag fehlt noch.", "48 h sind zwei ganze Tage. „Zweieinhalb“ heißt: zwei Tage und noch ein halber dazu.", D("Hälfte vergessen")),
      mk(150, "Mit 60 gerechnet – ein Tag hat aber 24 h.", "Du hast so gerechnet, als hätte ein Tag so viele Stunden wie eine Stunde Minuten hat. Ein Tag hat aber 24 Stunden. Rechne zwei ganze Tage und einen halben Tag mit 24 h.", D("mit 60 gerechnet")),
      mk(72, "Das sind drei ganze Tage.", "72 h sind drei Tage. „Zweieinhalb“ ist ein halber Tag weniger.", D("zu viel")),
      mk(12, "Das ist nur der halbe Tag.", "12 h sind ein halber Tag. Bei „zweieinhalb“ kommen noch zwei ganze Tage dazu.", D("Ganzes vergessen")),
    ],
  };
  // why sagt nur, was passiert ist – die Rechnung („teile 60 min durch 2“) gehört nicht hinein, der nächste Schritt steht in next
  const trim = (why: string) => why
    .replace(/ – (teile|nimm|rechne)[^.]*\./gi, ".")
    .replace(/(^|\. )(Rechne|Teile) [^.]*\./g, "$1")
    .replace(/„[^“]*“ heißt: [^.]*(teilen|nehmen)[^.]*\./g, "")
    .replace(/\s+/g, " ").trim();
  return [...(fr.wrong ? [hundred] : []), ...(list[fr.id] ?? [])].map((item) => {
    const detailed = { ...item, why: trim(item.why ?? "") };
    const fields = [detailed.message, detailed.why, detailed.rule, detailed.next, detailed.short]
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.toLocaleLowerCase("de-DE").replace(/\s+/g, " "));
    const leaksPeer = peers.some((peer) => {
      const answer = `${fmt(peer.value)} ${peer.unit.sym}`.toLocaleLowerCase("de-DE");
      const peerPhrase = peer.phrase.toLocaleLowerCase("de-DE");
      const peerWay = FRACTION_WAY[peer.id].text.toLocaleLowerCase("de-DE");
      return fields.some((value) => value.includes(answer) || value.includes(peerPhrase) || value.includes(peerWay));
    });
    if (!leaksPeer) return detailed;

    const safeWhy = detailed.tag === "Viertel statt Hälfte"
      ? `Du hast einen kleineren Bruchteil als die Hälfte angesetzt. Bei „${fr.phrase}“ ist die Hälfte gefragt.`
      : detailed.tag === "halbe Stunde" || detailed.tag === "halbe Minute"
        ? `Du hast die Hälfte angesetzt. Prüfe, welcher Bruchteil in „${fr.phrase}“ gefragt ist.`
        : detailed.tag === "ganzer Tag" || detailed.tag === "ganze Stunde" || detailed.tag === "ganze Minute"
          ? `Du hast die ganze Zeitspanne genommen; in „${fr.phrase}“ ist nur ein Anteil gefragt.`
          : detailed.tag === "Hälfte vergessen"
            ? `Du hast die ganzen Einheiten berücksichtigt, aber den zusätzlichen halben Anteil ausgelassen.`
            : detailed.tag === "Ganzes vergessen"
              ? `Du hast nur den Bruchteil berücksichtigt; die ganze Einheit fehlt.`
              : detailed.tag === "Zahlen aneinander"
                ? "Du hast Zeitangaben hintereinander geschrieben, statt sie in dieselbe Einheit umzuwandeln und zu addieren."
                : detailed.tag === "nur ein Viertel" || detailed.tag === "drei Viertel"
                  ? `Prüfe, wie viele von vier gleich großen Teilen in „${fr.phrase}“ gemeint sind.`
                  : detailed.tag === "zu viel" || detailed.tag === "zu wenig"
                    ? `Deine Zeitspanne ist ${detailed.tag === "zu viel" ? "größer" : "kleiner"} als die Angabe „${fr.phrase}“.`
                    : detailed.tag === "verdoppelt"
                      ? `Du hast den Anteil vergrößert statt die Grundzeit in gleiche Teile zu teilen.`
                      : `Deine Eingabe passt nicht zur Zeitangabe „${fr.phrase}“. Prüfe den Bruchteil und die passende Grundzeit.`;
    return {
      ...detailed,
      message: `Prüfe den Bruchteil in „${fr.phrase}“ noch einmal.`,
      why: safeWhy,
      rule: "Nimm die Grundzeit der genannten Einheit und berechne den gefragten Bruchteil.",
      next: fractionNextWithoutPeer(fr),
      short: `Prüfe „${fr.phrase}“ noch einmal.`,
    };
  });
}

const FRACTIONS: Fraction[] = [
  { id: "halbe-h", phrase: "eine halbe Stunde", value: 30, unit: U.min, kind: "h", level: 1, wrong: 50 },
  { id: "viertel-h", phrase: "eine Viertelstunde", value: 15, unit: U.min, kind: "h", level: 1, wrong: 25 },
  { id: "halbe-min", phrase: "eine halbe Minute", value: 30, unit: U.s, kind: "min", level: 2, wrong: 50 },
  { id: "halber-tag", phrase: "einen halben Tag", value: 12, unit: U.h, kind: "d", level: 2, wrong: 50 },
  { id: "dreiviertel-h", phrase: "eine Dreiviertelstunde", value: 45, unit: U.min, kind: "h", level: 3, wrong: 75 },
  { id: "eineinhalb-h", phrase: "eineinhalb Stunden", value: 90, unit: U.min, kind: "h", level: 3, wrong: 150 },
  { id: "zweieinhalb-h", phrase: "zweieinhalb Stunden", value: 150, unit: U.min, kind: "h", level: 3, wrong: 250 },
  { id: "eineinhalb-min", phrase: "eineinhalb Minuten", value: 90, unit: U.s, kind: "min", level: 3, wrong: 150 },
  { id: "eineinhalb-d", phrase: "eineinhalb Tage", value: 36, unit: U.h, kind: "d", level: 3, wrong: 150 },
  { id: "zweieinhalb-d", phrase: "zweieinhalb Tage", value: 60, unit: U.h, kind: "d", level: 3, wrong: 250 },
];

/** Sätze mit Platz für die Zeitangabe; allowed = passende Bruchteile (realistisch) */
const TIME_SITUATIONS: { id: string; say: (x: string, name: string) => string; allowed: string[] }[] = [
  { id: "training", say: (x) => `Das Fußballtraining dauert ${x}.`, allowed: ["halbe-h", "dreiviertel-h", "eineinhalb-h"] },
  { id: "busfahrt", say: (x) => `Die Busfahrt zur Oma dauert ${x}.`, allowed: ["halbe-h", "viertel-h", "dreiviertel-h", "eineinhalb-h"] },
  { id: "film", say: (x) => `Der Kinofilm dauert ${x}.`, allowed: ["eineinhalb-h", "zweieinhalb-h"] },
  { id: "arbeit", say: (x) => `Die Mathearbeit dauert ${x}.`, allowed: ["halbe-h", "dreiviertel-h", "eineinhalb-h"] },
  { id: "schulweg", say: (x) => `Der Weg zur Schule dauert ${x}.`, allowed: ["viertel-h", "halbe-h"] },
  { id: "hausaufgaben", say: (x, name) => `${name} braucht für die Hausaufgaben ${x}.`, allowed: ["viertel-h", "halbe-h", "dreiviertel-h"] },
  { id: "schwimmen", say: (x) => `Das Schwimmtraining dauert ${x}.`, allowed: ["halbe-h", "dreiviertel-h", "eineinhalb-h"] },
  { id: "zug", say: (x) => `Die Zugfahrt von Hannover nach Bremen dauert ${x}.`, allowed: ["eineinhalb-h"] },
  { id: "kuchen", say: (x) => `Der Kuchen muss ${x} im Ofen backen.`, allowed: ["halbe-h", "dreiviertel-h"] },
  { id: "pause", say: (x) => `Die Mittagspause dauert ${x}.`, allowed: ["halbe-h", "dreiviertel-h", "viertel-h"] },
  { id: "ampel", say: (x) => `Die Fußgängerampel bleibt ${x} lang rot.`, allowed: ["halbe-min"] },
  { id: "bein", say: (x, name) => `${name} kann ${x} lang auf einem Bein stehen.`, allowed: ["halbe-min", "eineinhalb-min"] },
  { id: "mikrowelle", say: (x) => `Die Milch muss ${x} in die Mikrowelle.`, allowed: ["halbe-min", "eineinhalb-min"] },
  { id: "seilspringen", say: (x) => `Beim Seilspring-Wettbewerb springt jedes Kind ${x} lang.`, allowed: ["halbe-min", "eineinhalb-min"] },
  { id: "werbung", say: (x) => `Die Werbung vor dem Video dauert ${x}.`, allowed: ["halbe-min"] },
  { id: "klassenfahrt", say: (x) => `Die Klassenfahrt nach Cuxhaven dauert ${x}.`, allowed: ["eineinhalb-d", "zweieinhalb-d"] },
  { id: "ausflug", say: (x) => `Der Ausflug in den Heide-Park dauert ${x}.`, allowed: ["halber-tag"] },
  { id: "wandertag", say: (x) => `Der Wandertag im Deister dauert ${x}.`, allowed: ["halber-tag"] },
  { id: "zelten", say: (x) => `Das Zeltlager am Steinhuder Meer dauert ${x}.`, allowed: ["eineinhalb-d", "zweieinhalb-d"] },
  { id: "flohmarkt", say: (x) => `Der Flohmarkt auf dem Schulhof dauert ${x}.`, allowed: ["halber-tag"] },
];

const FRACTION_BY_ID = new Map(FRACTIONS.map((item) => [item.id, item]));

function fractionNextWithoutPeer(fr: Fraction): string {
  const base = fr.kind === "d" ? "eines Tages" : fr.kind === "h" ? "einer Stunde" : "einer Minute";
  if (fr.id === "viertel-h") return "Teile die Grundzeit einer Stunde in vier gleiche Teile und nimm einen Teil davon.";
  if (fr.id === "dreiviertel-h") return "Teile die Grundzeit einer Stunde in vier gleiche Teile und nimm drei Teile davon.";
  if (fr.id === "halbe-h" || fr.id === "halbe-min" || fr.id === "halber-tag") return `Teile die Grundzeit ${base} in zwei gleiche Teile.`;
  const whole = fr.id.startsWith("zweieinhalb") ? 2 : 1;
  const wholeText = fr.kind === "d"
    ? whole === 2 ? "zwei ganze Tage" : "ein ganzer Tag"
    : whole === 2 ? `zwei ganze ${fr.kind === "h" ? "Stunden" : "Minuten"}` : `eine ganze ${fr.kind === "h" ? "Stunde" : "Minute"}`;
  return `Rechne ${wholeText} in ${fr.unit.sym} um. Bestimme zusätzlich die Hälfte der Grundzeit und addiere beide Teile.`;
}

const einheitZeitBruchteile: BlockDef = {
  id: "einheit-zeit-bruchteile",
  levels: [1, 2, 3],
  generate(level, rng) {
    const usable = (fr: Fraction) => (level === 3 ? true : level === 2 ? fr.level === 2 || fr.level === 1 : fr.level === 1);
    const options = TIME_SITUATIONS.flatMap((sit) => sit.allowed.map((id) => ({ sit, fr: FRACTION_BY_ID.get(id)! }))).filter((pair) => usable(pair.fr));
    let pairs = sample(rng, options, 2);
    for (let i = 0; i < 30; i++) {
      const [a, b] = pairs;
      const needsLevel = level === 1 || [a, b].some((pair) => pair.fr.level === level);
      if (a.sit.id !== b.sit.id && a.fr.id !== b.fr.id && needsLevel) break;
      pairs = sample(rng, options, 2);
    }
    const content = pairs.map(({ sit, fr }, i) => text(sit.say(fr.phrase, pick(rng, NAMES)) + " Das sind ", numW(fr.value, { unit: fr.unit.sym, mistakes: fractionMistakes(fr, i + 1, pairs.map((pair) => pair.fr).filter((peer) => peer.id !== fr.id)) }), "."));
    const firstFr = pairs[0].fr;
    const base = firstFr.kind === "d" ? "1 d = 24 h" : firstFr.kind === "h" ? "1 h = 60 min" : "1 min = 60 s";
    return {
      context: "zeit: " + pairs[0].sit.id,
      steps: [{
        instruction: "Wie lange ist das? Schreibe ohne Bruchteile.",
        content,
        hint: `${base}. Was heißt „${firstFr.phrase}“ für die ${firstFr.unit.name}?`,
        explanation: pairs.map(({ fr }) => `${capitalize(fr.phrase.replace("einen halben", "ein halber"))} = ${fr.value} ${fr.unit.sym}`).join("; "),
        worked: [
          WC("Umrechnungszahlen", "Bei der Zeit ist es 60 oder 24, nicht 100. Davon nimmst du die Hälfte, ein Viertel oder drei Viertel.", ["1 d = 24 h", "1 h = 60 min", "1 min = 60 s"]),
          ...pairs.map(({ fr }) => WC(capitalize(fr.phrase.replace("einen halben", "ein halber")), FRACTION_WAY[fr.id].text, FRACTION_WAY[fr.id].calc)),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// einheit-gemischt

const MIX_PAIRS: [Unit, Unit][] = [[U.m, U.cm], [U.kg, U.g], [U.eur, U.ct], [U.km, U.m], [U.cm, U.mm], [U.t, U.kg]];
const TIME_MIX: [Unit, Unit][] = [[U.h, U.min], [U.min, U.s], [U.d, U.h]];

/** Rest in der kleinen Einheit: ohne Nullen vorn (Stufe 1/2) oder mit Nullen (Stufe 3) */
function remainder(rng: Rng, f: number, zeros: boolean): number {
  if (f === 10) return randInt(rng, 1, 9);
  if (f === 100) return zeros ? randInt(rng, 1, 9) : randInt(rng, 11, 99);
  if (f === 1000) return zeros ? pick(rng, [randInt(rng, 1, 9) * 10, randInt(rng, 1, 9), randInt(rng, 11, 99)]) : pick(rng, [100 * randInt(rng, 1, 9), 50 * randInt(rng, 3, 19), randInt(rng, 101, 999)]);
  return randInt(rng, 1, f - 1);
}

function glued(a: number, b: number): number {
  return Number(`${a}${b}`);
}

function protectMistakesFromPeer(
  mistakes: Mistake[],
  peers: Array<[number, Unit]>,
  fallback: Pick<Mistake, "message" | "rule" | "next" | "short"> & Partial<Pick<Mistake, "why">>,
  safeRow?: number | null,
): Mistake[] {
  const mentionsPeer = (value: string) => peers.some(([amount, unit]) => {
    const escape = (part: string) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const number = fmt(amount).split(" ").map(escape).join("\\s+");
    const symbol = escape(unit.sym);
    return new RegExp(`(?:^|[^\\d,])${number}\\s*${symbol}(?![\\p{L}])`, "iu").test(value);
  });
  return mistakes.map((mistake) => {
    const leaksPeer = [mistake.message, mistake.why, mistake.rule, mistake.next, mistake.short]
      .some((value) => typeof value === "string" && mentionsPeer(value));
    if (!leaksPeer && safeRow === undefined) return mistake;
    const protectedMistake = {
      ...mistake,
      ...(leaksPeer ? fallback : {}),
      ...(safeRow !== undefined ? { row: safeRow ?? undefined } : {}),
    };
    if (safeRow === null) protectedMistake.why = undefined;
    return protectedMistake;
  });
}

const einheitGemischt: BlockDef = {
  id: "einheit-gemischt",
  levels: [1, 2, 3],
  generate(level, rng) {
    const time = level === 3 && rng() < 0.5;
    const [big, small] = pick(rng, time ? TIME_MIX : MIX_PAIRS);
    const f = factor(big, small);
    const a = time ? randInt(rng, 1, big === U.d ? 3 : 4) : randInt(rng, 1, f === 10 ? 30 : 12);
    const b = remainder(rng, f, level === 3 && !time);
    const total = a * f + b;
    const compose = level === 1 || (level === 3 && rng() < 0.5);
    const mixedText = `${fmt(a)} ${big.sym} ${fmt(b)} ${small.sym}`;
    const line = convertLine(big, small);
    const wrongX = (big.qty === "zeit" ? [100] : [10, 100, 1000]).filter((x) => x !== f);
    const tafel = showIf(tafelShow(total * small.f, small));
    const oneBig = big === U.d ? "ein Tag" : big === U.h ? "eine Stunde" : "eine Minute";
    if (compose) {
      const gl = glued(a, b);
      const warnRow = gl !== total ? 3 : 1;
      const mistakes: Mistake[] = [
        mk(gl, `Du hast die Zahlen nur aneinandergehängt. Rechne zuerst ${fmt(a)} ${big.sym} in ${small.sym} um.`,
          big.qty === "zeit"
            ? `Bei der Zeit kannst du die Zahlen nicht einfach hintereinanderschreiben, weil ${line}.`
            : `Bei ${line} hat der ${small.sym}-Teil ${String(f).length - 1} Stellen – ${fmt(b)} hat weniger, also fehlen Nullen.`,
          { tag: "aneinandergehängt", rule: "Erst die große Einheit umrechnen, dann den Rest addieren.",
            next: big.qty === "zeit" ? `Rechne erst ${fmt(a)} ${big.sym} in ${small.sym} um und addiere dann ${fmt(b)} ${small.sym}.` : `Trage die Angabe in die Einheitentafel ein (${tafelPath(big, small)}) oder rechne erst ${fmt(a)} ${big.sym} in ${small.sym} um.`,
            ...(big.qty === "zeit" ? {} : askShow(big, small, String(a))), row: warnRow,
            short: `${fmt(a)} ${big.sym} sind ${fmt(a * f)} ${small.sym} – dazu kommen ${fmt(b)} ${small.sym}.` }),
        ...wrongX.map((x) => mk(a * x + b, big.qty === "zeit" ? `${line}, nicht 100.` : `Mit ${fmt(x)} umgerechnet – die Umrechnungszahl stimmt nicht.`,
          big.qty === "zeit"
            ? `Du hast ${fmt(a)} ${big.sym} wie ${fmt(a * 100)} ${small.sym} gerechnet – als hätte ${oneBig} 100 ${small.sym}. Bei der Zeit gilt aber ${line}.`
            : `${fmt(a)} ${big.sym} sind nicht ${fmt(a * x)} ${small.sym}, denn ${line}.`,
          { tag: big.qty === "zeit" ? "mit 100 gerechnet" : "falsche Umrechnungszahl", rule: `${line}.`, next: `Rechne ${fmt(a)} ${big.sym} mit der richtigen Umrechnungszahl um und addiere dann ${fmt(b)} ${small.sym}.`, row: 1,
            short: `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}, nicht ${fmt(a * x)} ${small.sym}.` })),
        mk(a + b, "Du hast addiert, ohne umzurechnen.",
          `${fmt(a)} ${big.sym} und ${fmt(b)} ${small.sym} haben verschiedene Einheiten – die Zahlen darfst du so nicht addieren.`,
            { tag: "nicht umgerechnet", rule: "Addieren nur bei derselben Einheit.", next: `Rechne zuerst ${fmt(a)} ${big.sym} in ${small.sym} um (${line}).`, row: 2, short: `Erst ${fmt(a)} ${big.sym} in ${small.sym} umrechnen.` }),
        mk(a * f, `Die ${fmt(b)} ${small.sym} fehlen noch.`,
          `${fmt(a)} ${big.sym} hast du richtig in ${small.sym} umgerechnet. Die ${fmt(b)} ${small.sym} gehören aber auch dazu.`,
          { tag: "Rest vergessen", next: "Schau, welcher Teil der Angabe noch fehlt.", row: 2, short: `Hier fehlen noch ${fmt(b)} ${small.sym}.` }),
        mk(b, `Die ganzen ${big.sym} fehlen noch.`,
          `Du hast nur die ${fmt(b)} ${small.sym} hingeschrieben. Die ${fmt(a)} ${big.sym} gehören auch dazu.`,
          { tag: `${big.sym} vergessen`, next: `Rechne die ${fmt(a)} ${big.sym} in ${small.sym} um und addiere.`, row: 2, short: `Die ${fmt(a)} ${big.sym} (${fmt(a * f)} ${small.sym}) fehlen.` }),
        ...(big === U.d ? [mk(a * 60 + b, "Ein Tag hat 24 h, nicht 60 h.", "60 gehört zu Stunde und Minute. Ein Tag hat aber 24 Stunden.",
          { tag: "Tag mit 60", rule: "1 d = 24 h.", next: "Rechne die Tage mit der richtigen Zahl in Stunden um.", row: 1, short: `${fmt(a)} d = ${fmt(a * 24)} h, nicht ${fmt(a * 60)} h.` })] : []),
      ];
      const totalMistakes = level === 1
        ? protectMistakesFromPeer(mistakes, [[a * f, small]], {
          message: "Prüfe die Umrechnung und addiere anschließend den Rest.",
          why: "Die gesamte Angabe entsteht aus den größeren Einheiten und dem Rest in derselben kleineren Einheit.",
          rule: "Gesamt = umgerechnete größere Einheiten + Rest.",
          next: `Wandle die größeren Einheiten mit der Umrechnungszahl ${fmt(f)} um und addiere den Rest.`,
          short: "Erst umrechnen, dann den Rest addieren.",
        }, 0)
        : mistakes;
      const content: Content = level === 1
        ? text(`${mixedText} = `, numW(a * f, { unit: small.sym, mistakes: convMistakesW(a, big, small, "down", { dir: 0, factor: 0, calc: 0 }), avoid: [total] }), ` + ${fmt(b)} ${small.sym} = `, numW(total, { unit: small.sym, mistakes: totalMistakes, avoid: [a * f] }))
        : text(`${mixedText} = `, numW(total, { unit: small.sym, mistakes }));
      const composeRetry = level === 1 || a === 1
        ? undefined
        : `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}. Zähle dann ${fmt(b)} ${small.sym} dazu.`;
      return {
        steps: [{
          instruction: `Schreibe in der kleineren Einheit ${small.sym}.`,
          content: [content],
          hint: `Rechne zuerst ${fmt(a)} ${big.sym} in ${small.sym} um (${line}). Dann zähle den Rest dazu.`,
          hintRetry: composeRetry,
          explanation: `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}, dazu ${fmt(b)} ${small.sym}: ${fmt(total)} ${small.sym}`,
          worked: [
          WC("Umrechnungszahl", `Zuerst wandle ich die größere Einheit in die kleinere um.`, [`${big.sym} → ${small.sym}`]),
          WC(`${big.sym} umrechnen`, `Zuerst die ${big.sym} in ${small.sym}: ${line}.`, [`${fmt(a)} ${big.sym} · ${fmt(f)} = ${fmt(a * f)} ${small.sym}`, `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}`]),
          WC("Rest dazu", `Dann die ${fmt(b)} ${small.sym} dazuzählen.`, [`${fmt(a * f)} ${small.sym} + ${fmt(b)} ${small.sym} = **${fmt(total)} ${small.sym}**`], ...tafel),
            ...(gl !== total ? [WC("Vorsicht", `Die Zahlen einfach aneinanderhängen wäre falsch – ${big.qty === "zeit" ? `bei der Zeit rechnest du mit ${f}` : "die Stellen passen nicht"}.`, [`nicht ${fmt(gl)} ${small.sym}`])] : []),
          ],
        }],
      };
    }
    const hinein = `Nur so viele ganze ${big.sym}, wie vollständig hineinpassen – der Rest bleibt in ${small.sym}.`;
    const aMistakes: Mistake[] = wrongX.map((x) => mk(Math.floor(total / x), big.qty === "zeit" ? `${line}, nicht 100.` : "Du hast mit der falschen Umrechnungszahl gerechnet.",
      big.qty === "zeit"
        ? `Du hast so aufgeteilt, als hätte ${oneBig} 100 ${small.sym}. Es gilt aber ${line}.`
        : `Es gilt ${line}.`,
      { tag: big.qty === "zeit" ? "mit 100 gerechnet" : "falsche Umrechnungszahl", rule: hinein, next: `Überlege, wie oft ${fmt(f)} ${small.sym} ganz in die Angabe hineinpassen.`, row: 1,
        short: `Mit ${line} passen ${fmt(a)} ganze ${big.sym} hinein.` }));
    aMistakes.push(mk(total, `Du hast die Zahl nur abgeschrieben. Sie steht in ${small.sym}.`, `Das ist die ganze Angabe in ${small.name}. Vor die ${big.sym} gehört nur die Anzahl der ganzen ${big.sym}, die hineinpassen.`,
      { tag: "nicht umgerechnet", rule: hinein, next: `Zähle, wie oft ${fmt(f)} ${small.sym} ganz hineinpassen (${line}).`, row: 1, short: `Vor ${big.sym} gehört nur die Anzahl ganzer ${big.sym}.` }));
    if (b * 2 >= f) aMistakes.push(mk(a + 1, "Du hast aufgerundet.", `So viele ganze ${big.sym} passen nicht ganz hinein – dafür fehlt noch ein Stück.`,
      { tag: "aufgerundet", rule: hinein, next: `Prüfe: Wie viele ${small.sym} wären das? Passt das noch in ${fmt(total)} ${small.sym}?`, row: 1, short: `${fmt(a + 1)} ${big.sym} wären ${fmt((a + 1) * f)} ${small.sym} – zu viel.` }));
    // die inhaltlichen Fehler zuerst (bei gleichem Wert gewinnt die erste Meldung)
    const restRule = "Rest = Angabe minus die ganzen (in der kleinen Einheit).";
    const bMistakes: Mistake[] = [
      mk(total, "Das ist die ganze Größe, nicht nur der Rest.",
        `Das ist alles zusammen. Hinter die ${big.sym} kommt nur der Rest, der nach den ganzen ${big.sym} übrig bleibt.`,
        { tag: "alles statt Rest", rule: restRule, next: `Ziehe die ganzen ${big.sym} (in ${small.sym}) von der Angabe ab.`, row: 2, short: "Das ist die ganze Angabe, nicht der Rest." }),
      mk(total - a, `Ziehe die ganzen ${big.sym} in ${small.sym} ab, nicht nur die Anzahl.`,
        `Du hast nur die Zahl der ganzen ${big.sym} abgezogen. Die ganzen ${big.sym} sind aber viel mehr ${small.sym} (${line}).`,
        { tag: "Anzahl abgezogen", rule: restRule, next: "Rechne die ganzen zuerst in die kleine Einheit um und ziehe das von der Angabe ab.", row: 2, short: `Abziehen: ${fmt(a * f)} ${small.sym}, nicht ${fmt(a)}.` }),
      ...wrongX.map((x) => mk(total % x, big.qty === "zeit" ? `${line}, nicht 100.` : "Der Rest stimmt nicht – die Umrechnungszahl ist eine andere.",
        big.qty === "zeit"
          ? `Du hast einfach die letzten beiden Ziffern genommen – das geht nur, wenn ${oneBig} 100 ${small.sym} hätte.`
          : `Der Rest ist das, was nach den ganzen ${big.sym} übrig bleibt – mit ${line}, nicht mit ${fmt(x)}.`,
        { tag: big.qty === "zeit" ? "mit 100 gerechnet" : "falsche Umrechnungszahl", rule: restRule,
          next: big.qty === "zeit" ? `Nimm so viele ganze ${big.sym} weg, wie hineinpassen (${line}). Was übrig bleibt, ist der Rest.` : `Ziehe die ganzen ${big.sym} (in ${small.sym} umgerechnet, ${line}) von der Angabe ab.`,
          row: 2, short: `Mit ${line} bleiben ${fmt(b)} ${small.sym} übrig.` })),
      mk(f - b, "Das ist, was bis zum nächsten Ganzen fehlt.", `Du hast ausgerechnet, wie viel bis zu einer weiteren ganzen ${big.sym}-Einheit fehlt.`,
        { tag: "Ergänzung statt Rest", rule: restRule, next: `Gesucht ist, was nach den ganzen ${big.sym} übrig bleibt.`, row: 2, short: `Das ist die Ergänzung bis zur nächsten ganzen Einheit, nicht der übrig bleibende Rest.` }),
    ];
    const safeAMistakes = protectMistakesFromPeer(aMistakes, [[b, small]], {
      message: `Prüfe, wie viele vollständige ${big.sym} in der Angabe stecken.`,
      why: `Nur vollständige ${big.sym} zählen; der übrige Teil bleibt als Rest.`,
      rule: `Ganze ${big.sym} = Angabe geteilt durch die Umrechnungszahl, abgerundet.`,
      next: `Nutze ${line} und prüfe, ob noch eine weitere ganze ${big.sym} hineinpasst.`,
      short: `Zähle vollständige ${big.sym}, ohne aufzurunden.`,
    }, 0);
    const safeBMistakes = protectMistakesFromPeer(bMistakes, [[a, big], [a * f, small]], {
      message: `Prüfe nur den Rest in ${small.sym}.`,
      why: `Ziehe den Wert der vollständigen ${big.sym} in ${small.sym} von der Gesamtangabe ab.`,
      rule: `Rest = Gesamtangabe − vollständige ${big.sym} in ${small.sym}.`,
      next: `Rechne die vollständigen ${big.sym} mit der Umrechnungszahl ${fmt(f)} in ${small.sym} um und ziehe sie ab.`,
      short: `Berechne, was nach den ganzen ${big.sym} übrig bleibt.`,
    }, 0);
    return {
      steps: [{
        instruction: `Schreibe mit zwei Einheiten: ${big.sym} und ${small.sym}.`,
        content: [text(`${fmt(total)} ${small.sym} = `, numW(a, { unit: big.sym, mistakes: safeAMistakes, avoid: [b] }), " ", numW(b, { unit: small.sym, mistakes: safeBMistakes, avoid: [a] }))],
        hint: `Teile ${fmt(total)} durch ${fmt(f)}. Was bleibt als Rest in ${small.sym}?`,
        explanation: `${fmt(total)} ${small.sym} = ${fmt(a * f)} ${small.sym} + ${fmt(b)} ${small.sym} = ${mixed(total * small.f, big, small)}`,
        worked: [
          WC("Umrechnungszahl", `Zähle vollständige ${big.sym} und behalte den übrigen Teil als Rest.`, [`${big.sym} → ${small.sym}`]),
          WC(`Ganze ${big.sym}`, `${fmt(a + 1)} ${big.sym} wären schon zu viel.`, [`${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym} – passt`, `${fmt(a + 1)} ${big.sym} = ${fmt((a + 1) * f)} ${small.sym} – zu viel`]),
          WC("Rest", `Was übrig bleibt, steht in ${small.sym}.`, [`${fmt(total)} ${small.sym} − ${fmt(a * f)} ${small.sym} = ${fmt(b)} ${small.sym}`, `**${mixed(total * small.f, big, small)}**`], ...tafel),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// einheit-vergleichen-ordnen

function compareLine(rng: Rng, big: Unit, small: Unit, a: number, row: number): { node: Content; answer: number; explanation: string; worked: WorkedLine; retry?: string } {
  const f = factor(big, small);
  const exact = a * f;
  const delta = big.qty === "zeit"
    ? f === 24 ? pick(rng, [1, 2, 4]) : f === 60 ? pick(rng, [5, 10, 15]) : pick(rng, [60, 120, f / 2])
    : f === 10 ? pick(rng, [1, 2, 5]) : pick(rng, [f / 10, f / 5, f / 2, f / 100]);
  const confusions = [a * 10, a * 100, a * 1000].filter((value) => value !== exact);
  const b = pick(rng, [exact, exact, exact + delta, exact - delta, pick(rng, confusions)]);
  const left = `${fmt(a)} ${big.sym}`;
  const right = `${fmt(b)} ${small.sym}`;
  const swap = rng() < 0.4;
  const [lv, rv] = swap ? [b, exact] : [exact, b];
  const answer = cmpIndex(lv, rv);
  // Schritt für Schritt: 1 t = 1000 kg = 1 000 000 g
  const chainSteps = everydayChain(big, small);
  const line = `1 ${big.sym} = ${chainSteps.slice(1).map((unit) => `${fmt(big.f / unit.f)} ${unit.sym}`).join(" = ")}`;
  const naive = swap ? cmpIndex(b, a) : cmpIndex(a, b);
  // bei der Zeit: mit 100 statt 60 gerechnet
  const hundred = f === 60 ? (swap ? cmpIndex(b, a * 100) : cmpIndex(a * 100, b)) : -1;
  const typical = [10, 100, 1000, 60, 24];
  const shownLeft = swap ? right : left;
  const shownRight = swap ? left : right;
  const same = "Erst in dieselbe Einheit umrechnen, dann die Zahlen vergleichen.";
  // short: nur die Diagnose – die Rechnung steht schon in der Zeile daneben
  const short = answer === 1 ? "Beide sind gleich groß." : `${fmt(exact)} ${small.sym} ist ${exact < b ? "weniger" : "mehr"} als ${right}.`;
  const mistakes = [0, 1, 2].map((option) => {
    if (option === hundred && hundred !== answer) return { option, message: `Hast du mit 100 gerechnet? ${convertLine(big, small)}.`,
      why: `Bei der Zeit ist die Umrechnungszahl nicht 100 wie bei Metern und Zentimetern. ${factorReason(big, small)}`,
      tag: "mit 100 gerechnet", rule: same, next: `Rechne ${left} damit in ${small.sym} um und vergleiche dann.`, row, short: `Mit 100 statt mit ${fmt(f)} umgerechnet.` };
    if (option === naive) return { option, message: "Du hast nur die Zahlen verglichen.",
      why: `${left} und ${right} haben verschiedene Einheiten. Deshalb darfst du nicht einfach ${fmt(a)} und ${fmt(b)} vergleichen.`,
      tag: "nur Zahlen verglichen", rule: same, next: `Rechne ${left} zuerst in ${small.sym} um (${line}), dann vergleiche die Zahlen.`, row, short: `Nur ${fmt(a)} und ${fmt(b)} verglichen – ohne Umrechnen.` };
    if (option === 1 && b !== exact && typical.includes(b / a)) return { option, message: "Achte auf die Umrechnungszahl.",
      why: `${right} wären genau ${left}, wenn 1 ${big.sym} = ${fmt(b / a)} ${small.sym} wäre. Es gilt aber ${line}.`,
      tag: "falsche Umrechnungszahl", rule: same, next: `Rechne ${left} damit in ${small.sym} um und vergleiche dann.`, row, short: `Mit ${fmt(b / a)} statt mit ${fmt(f)} umgerechnet.` };
    // ist „=“ richtig, zeigt ein falsches < oder > nicht „in die falsche Richtung“ – es wurde ungenau umgerechnet oder verglichen
    return { option, message: option === 1 ? "Rechne genau um: Sind beide wirklich gleich groß?" : "Rechne beide Angaben in dieselbe Einheit um.",
      why: option === 1 ? "Die beiden Angaben sind nicht genau gleich groß." : answer === 1 ? "Beim Umrechnen oder Vergleichen ist etwas schiefgegangen." : "Das Zeichen zeigt in die falsche Richtung.",
      tag: option === 1 ? "nicht gleich" : answer === 1 ? "ungenau verglichen" : "Zeichen falsch", rule: option === 1 || answer === 1 ? same : "Die Spitze des Zeichens zeigt zur kleineren Angabe.",
      next: `Rechne ${left} in ${small.sym} um (${line}) und vergleiche dann mit ${right}.`, row, short };
  });
  // Bei a = 1 und Gleichheit ist die Umrechnung selbst schon die Lösung (1 g = 1000 mg); dann kein zweiter Tipp.
  const retry = exact !== b
    ? `${left} = ${fmt(exact)} ${small.sym}. Vergleiche ${fmt(exact)} ${small.sym} mit ${right}.`
    : a > 1
      ? `1 ${big.sym} = ${fmt(f)} ${small.sym}. Rechne ${left} in ${small.sym} um und vergleiche dann.`
      : undefined;
  return {
    node: swap ? text(right + " ", selW(CMP, answer, mistakes), " " + left) : text(left + " ", selW(CMP, answer, mistakes), " " + right),
    answer,
    retry,
    explanation: exact === b ? `${left} = ${right}` : `${left} = ${fmt(exact)} ${small.sym} ${CMP[cmpIndex(exact, b)]} ${right}`,
    worked: WC(`${big.sym} und ${small.sym}`, a === 1 ? `${line}. Dann vergleichen.` : `Rechne ${left} in ${small.sym} um, dann vergleichen.`,
      [...(a === 1 ? [] : [`${line}`, `${left} = ${fmt(exact)} ${small.sym}`]), `${fmt(exact)} ${small.sym} ${CMP[cmpIndex(exact, b)]} ${right}`, `**${shownLeft} ${CMP[answer]} ${shownRight}**`]),
  };
}

const JUMPS: [Unit, Unit][] = [[U.km, U.cm], [U.m, U.mm], [U.km, U.dm], [U.t, U.g], [U.kg, U.mg], [U.d, U.min], [U.h, U.s]];

/** Werte in kleinster Einheit nahe beieinander, mit typischen Verwechslungen */
function nearValues(rng: Rng, big: Unit, small: Unit, count: number): number[] {
  const f = factor(big, small);
  for (let attempt = 0; attempt < 50; attempt++) {
    const a = randInt(rng, 1, 8);
    const d1 = randInt(rng, 1, 9);
    const d2 = (d1 + randInt(rng, 1, 8)) % 10 || 1;
    const rests = f === 60 || f === 24
      ? shuffle(rng, Array.from({ length: f - 1 }, (_, i) => i + 1)).slice(0, 6)
      : f === 100
        ? [d1 * 10 + d2, d2 * 10 + d1, d1 * 10, d1, d2 * 10, d2]
        : [d1 * 100 + d2 * 10, d2 * 100 + d1 * 10, d1 * 100, d1 * 10, d1, d2 * 100];
    const values = [...new Set([...rests.map((r) => a * f + r), (a + 1) * f, a * f])].map((value) => value * small.f);
    if (values.length >= count) return shuffle(rng, values).slice(0, count);
  }
  throw new Error("nearValues");
}

/** Eine Schreibweise ohne Komma: kleine Einheit, gemischt, große Einheit (wenn ganz) oder noch kleinere Einheit */
function formsWithoutComma(v: number, big: Unit, small: Unit): string[] {
  const forms: string[] = [];
  if (whole(v, big)) forms.push(q(v, big));
  if (whole(v, small)) forms.push(q(v, small));
  if (v > big.f && !whole(v, big) && whole(v % big.f, small)) forms.push(mixed(v, big, small));
  const units = UNITS_OF[big.qty];
  const smaller = units.slice(units.indexOf(small) + 1).find((unit) => unit !== U.dm);
  if (smaller && v / smaller.f <= 1_000_000) forms.push(q(v, smaller));
  return forms;
}

const ORDER_FAMILIES: [Unit, Unit][] = [[U.km, U.m], [U.kg, U.g], [U.t, U.kg], [U.m, U.cm], [U.eur, U.ct], [U.h, U.min]];

const einheitVergleichenOrdnen: BlockDef = {
  id: "einheit-vergleichen-ordnen",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level < 3) {
      const pairs = level === 1 ? NEIGHBORS.filter(([big]) => big !== U.dm) : JUMPS;
      let lines: ReturnType<typeof compareLine>[] = [];
      let shownPairs: [Unit, Unit][] = pairs.slice(0, 3);
      for (let attempt = 0; attempt < 20; attempt++) {
        shownPairs = sample(rng, pairs, 3);
        lines = shownPairs.map(([big, small], i) => compareLine(rng, big, small, randInt(rng, 1, level === 1 ? 9 : 5), i + 1));
        if (new Set(lines.map((line) => line.answer)).size > 1) break;
      }
      const firstPair = shownPairs[0];
      return {
        steps: [{
          instruction: "Setze <, = oder > ein.",
          content: lines.map((line) => line.node),
          hint: `Nimm ${firstPair[0].sym} und ${firstPair[1].sym}: Wie viele ${firstPair[1].sym} sind 1 ${firstPair[0].sym}? Rechne das zuerst um.`,
          hintRetry: lines[0].retry,
          explanation: lines.map((line) => line.explanation).join("; "),
          worked: [
            W("Gleiche Einheit", "Zahlen kannst du nur bei derselben Einheit vergleichen. Rechne die größere Einheit in die kleinere um."),
            ...lines.map((line) => line.worked),
          ],
        }],
      };
    }
    const [big, small] = pick(rng, ORDER_FAMILIES);
    const count = pick(rng, [4, 5]);
    const values = nearValues(rng, big, small, count);
    const ascending = rng() < 0.5;
    const usedForms = new Set<string>();
    const items = values.map((v) => {
      const forms = formsWithoutComma(v, big, small).filter((form) => !usedForms.has(form));
      const label = pick(rng, forms);
      usedForms.add(label);
      return { text: label, key: v };
    });
    const sorted = [...values].sort((x, y) => (ascending ? x - y : y - x));
    const valueOf = (label: string) => items.find((item) => item.text === label)!.key;
    // Nur Angaben, die die große Einheit als eigenes Wort enthalten: „8 m 9 cm“ ja, „9000 mm“ nein.
    const bigItem = items.find((item) => item.text.split(/\s+/).includes(big.sym));
    const orderRetry = bigItem
      ? `1 ${big.sym} = ${fmt(factor(big, small))} ${small.sym}. Rechne „${bigItem.text}“ zuerst in ${small.sym} um.`
      : undefined;
    return {
      steps: [{
        instruction: `Ordne der Größe nach – ${ascending ? "die kleinste" : "die größte"} Angabe zuerst.`,
        content: [withSortMistakes(sortNode(rng, items, ascending, ascending ? "kleinste zuerst" : "größte zuerst"), valueOf, ascending, [
          { key: firstNumber, message: "Du hast nur die Zahlen verglichen – achte auf die Einheiten.",
            why: `Du hast nach den Zahlen sortiert und die Einheiten übersehen. Dieselbe Zahl in ${big.sym} ist aber viel mehr als in ${small.sym}.`,
            tag: "nur Zahlen verglichen", rule: "Erst alles in dieselbe Einheit, dann vergleichen.",
            next: `Schreibe zuerst alle Angaben in ${small.sym} (${convertLine(big, small)}) und vergleiche dann.`, short: "Die Einheiten wurden übersehen." },
          { key: (label) => { const n = label.match(/\d[\d ]*/g)!; return n.length > 1 ? Number(n.join("").replace(/ /g, "")) * small.f : valueOf(label); },
            message: "Bei den Angaben mit zwei Einheiten stimmt etwas nicht.",
            why: `Bei einer Angabe wie „… ${big.sym} … ${small.sym}“ hast du die beiden Zahlen einfach aneinandergehängt.`,
            tag: "aneinandergehängt", rule: "Bei zwei Einheiten: erst die große umrechnen, dann den Rest dazu.",
            next: `Rechne die ${big.sym} zuerst in ${small.sym} um (${convertLine(big, small)}) und zähle den Rest dazu – dann erst vergleichen.`, short: "Die Angabe mit zwei Einheiten ist falsch umgerechnet." },
        ], (first, second) => `Du hast ${first} und ${second} nicht genau genug verglichen.`,
        { compare: 0, order: 2, swapNext: `Rechne beide in ${small.sym} um (${convertLine(big, small)}) und vergleiche dann die Zahlen.` })],
        hint: `Schreibe alle Angaben in ${small.sym}. Wie viele ${small.sym} sind 1 ${big.sym}?`,
        hintRetry: orderRetry,
        explanation: sorted.map((v) => q(v, small)).join(ascending ? " < " : " > "),
        worked: [
          W("Gleiche Einheit", `Schreibe alle Angaben in ${small.sym} (${convertLine(big, small)}).`, {
            t: "table", head: [["Angabe"], [`in ${small.sym}`]],
            rows: items.map((item) => [[item.text], [q(item.key, small)]]),
          }),
          WC("Zahlen vergleichen", "Jetzt vergleichst du nur noch Zahlen.", [sorted.map((v) => fmt(v / small.f)).join(ascending ? " < " : " > ")]),
          WC("Reihenfolge", ascending ? "Die kleinste Angabe zuerst." : "Die größte Angabe zuerst.", [`**${sorted.map((v) => items.find((item) => item.key === v)!.text).join(ascending ? " < " : " > ")}**`]),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// einheit-sachkontext

interface Sach {
  id: string;
  qty: Qty;
  say: (x: string) => string;
  /** sinnvolle Einheit und kleinere Einheit für gemischte Angabe */
  big: Unit;
  small: Unit;
  /** ungewöhnliche Einheiten, in denen die Angabe gemacht wird */
  given: Unit[];
  /** ganze Werte in big (Stufe 1/2) */
  whole: (rng: Rng) => number;
  /** Rest in small für Stufe 3 (fehlt → keine Stufe 3) */
  rest?: (rng: Rng) => number;
}

const SACH: Sach[] = [
  { id: "schulweg", qty: "laenge", say: (x) => `Mein Schulweg ist ${x} lang.`, big: U.km, small: U.m, given: [U.cm, U.mm], whole: (rng) => randInt(rng, 1, 4), rest: (rng) => 50 * randInt(rng, 1, 19) },
  { id: "radtour", qty: "laenge", say: (x) => `Unsere Radtour an der Weser war ${x} lang.`, big: U.km, small: U.m, given: [U.m, U.cm], whole: (rng) => randInt(rng, 12, 45), rest: (rng) => 50 * randInt(rng, 1, 19) },
  { id: "klassenraum", qty: "laenge", say: (x) => `Unser Klassenraum ist ${x} lang.`, big: U.m, small: U.cm, given: [U.mm, U.cm], whole: (rng) => randInt(rng, 7, 12), rest: (rng) => 5 * randInt(rng, 1, 19) },
  { id: "berg", qty: "laenge", say: (x) => `Der Wurmberg im Harz ist ${x} hoch.`, big: U.m, small: U.cm, given: [U.cm, U.mm], whole: () => 971 },
  { id: "klassenfahrt", qty: "zeit", say: (x) => `Unsere Klassenfahrt dauert ${x}.`, big: U.d, small: U.h, given: [U.h, U.min], whole: (rng) => randInt(rng, 2, 5), rest: (rng) => randInt(rng, 2, 22) },
  { id: "film", qty: "zeit", say: (x) => `Der Film dauert ${x}.`, big: U.h, small: U.min, given: [U.min, U.s], whole: (rng) => randInt(rng, 2, 3), rest: (rng) => 5 * randInt(rng, 1, 11) },
  { id: "schultag", qty: "zeit", say: (x) => `Mein Schultag dauert heute ${x}.`, big: U.h, small: U.min, given: [U.min, U.s], whole: (rng) => randInt(rng, 4, 8), rest: (rng) => pick(rng, [15, 30, 45, 50, 35]) },
  { id: "fussballspiel", qty: "zeit", say: (x) => `Ein Fußballspiel dauert ${x}.`, big: U.min, small: U.s, given: [U.s], whole: () => 90 },
  { id: "hund", qty: "masse", say: (x) => `Mein Hund wiegt ${x}.`, big: U.kg, small: U.g, given: [U.g], whole: (rng) => randInt(rng, 8, 40), rest: (rng) => 100 * randInt(rng, 1, 9) },
  { id: "elefant", qty: "masse", say: (x) => `Der Elefant im Zoo wiegt ${x}.`, big: U.t, small: U.kg, given: [U.kg, U.g], whole: (rng) => randInt(rng, 3, 6), rest: (rng) => 50 * randInt(rng, 1, 19) },
  { id: "lkw", qty: "masse", say: (x) => `Der beladene Lastwagen wiegt ${x}.`, big: U.t, small: U.kg, given: [U.kg], whole: (rng) => randInt(rng, 8, 40), rest: (rng) => 100 * randInt(rng, 1, 9) },
  { id: "mehl", qty: "masse", say: (x) => `Für den Kuchen brauchen wir ${x} Mehl.`, big: U.g, small: U.mg, given: [U.mg], whole: (rng) => 50 * randInt(rng, 4, 10) },
  { id: "sparschwein", qty: "geld", say: (x) => `In meinem Sparschwein sind ${x}.`, big: U.eur, small: U.ct, given: [U.ct], whole: (rng) => randInt(rng, 12, 95), rest: (rng) => randInt(rng, 11, 99) },
  { id: "pause", qty: "zeit", say: (x) => `Die große Pause dauert ${x}.`, big: U.min, small: U.s, given: [U.s], whole: (rng) => pick(rng, [15, 20, 25]) },
];

const FRAMES: { id: string; frame: (name: string, sentence: string) => string }[] = [
  { id: "angeber", frame: (name, sentence) => `${name} gibt gern mit großen Zahlen an: „${sentence}“` },
  { id: "roboter", frame: (_, sentence) => `Der Roboter Robbi gibt alles in kleinen Einheiten an: „${sentence}“` },
];

/** Schritte beim Umrechnen von `from` in die größere Einheit `to` (ohne dm) als Lösungsweg-Zeilen */
function upLines(v: number, from: Unit, to: Unit): WorkedLine[] {
  const steps = everydayChain(to, from).reverse(); // from … to
  return steps.slice(1).map((unit, i) => {
    const cur = steps[i];
    const last = i === steps.length - 2;
    return WC(`${cur.sym} → ${unit.sym}`, `${convertLine(unit, cur)}: durch ${fmt(factor(unit, cur))} teilen.`,
      [`${fmt(v / cur.f)} ${cur.sym} : ${fmt(factor(unit, cur))} = ${fmt(v / unit.f)} ${unit.sym}`, `${last ? "**" : ""}${fmt(v / unit.f)} ${unit.sym}${last ? "**" : ""}`]);
  });
}

/**
 * typische Fehler beim Umrechnen von v (in `from`) in die größere Einheit `to` (Erklärungen ohne die Zahlen der Aufgabe).
 * Zeilen im Lösungsweg: 0 = Weg, 1 … = je ein Umrechnungsschritt (wie upLines).
 */
function upMistakes(v: number, from: Unit, to: Unit, hide = false): Mistake[] {
  const steps = everydayChain(to, from).reverse();
  // hide: Die Zieleinheit ist selbst gesucht (Stufe 2) – dann nennen why/next sie nicht
  const goal = hide ? "eine größere Einheit" : to.name;
  const onward = (from2: number) => (hide ? "Rechne in immer größere Einheiten um, solange eine ganze Zahl herauskommt." : `Rechne noch weiter: ${steps.slice(from2).map((item) => item.sym).join(" → ")}.`);
  const n = v / from.f;
  const F = factor(to, from);
  const answer = v / to.f;
  const chainSyms = steps.map((unit) => unit.sym).join(" → ");
  const dirRule = "In die größere Einheit wird die Zahl kleiner: bei jedem Schritt teilen.";
  const out: Mistake[] = [mk(n, "Du hast die Zahl nur abgeschrieben. Rechne noch um.",
    hide ? `Das ist noch die Zahl in ${from.sym}. In ${goal} wird die Zahl kleiner.` : `Das ist noch die Zahl in ${from.sym}. Gefragt sind ${to.name} – das ist eine größere Einheit, also wird die Zahl kleiner.`,
    { tag: "nicht umgerechnet", rule: dirRule, next: hide ? onward(0) : `Geh Schritt für Schritt: ${chainSyms}.`, row: 0, short: `Die Zahl ist noch in ${from.sym}.` })];
  steps.slice(1, -1).forEach((unit, i) => out.push(mk(v / unit.f, hide ? `Das sind erst ${unit.name}. Prüfe, ob noch eine größere Einheit eine ganze Zahl ergibt.` : `Das sind erst ${unit.name}. Rechne weiter bis ${to.sym}.`,
    `Bis ${unit.sym} hast du richtig umgerechnet. Gefragt sind aber ${goal}.`,
    { tag: "zu früh aufgehört", next: onward(i + 1), row: i + 2, short: `Das sind erst ${unit.name}.` })));
  out.push(mk(n * F, "Falsche Richtung: In die größere Einheit wird die Zahl kleiner.",
    hide ? `Du hast malgenommen. In eine größere Einheit brauchst du aber weniger Stück.` : `Du hast malgenommen. ${to.name} sind aber größer als ${from.name} – davon brauchst du weniger Stück.`,
    { tag: "falsche Richtung", rule: dirRule, next: hide ? "Teile bei jedem Schritt durch die Umrechnungszahl." : `Teile bei jedem Schritt ${chainSyms} durch die Umrechnungszahl.`, row: 0, short: "Malgenommen statt geteilt." }));
  if (to.qty === "zeit") {
    const fs = steps.slice(1).map((unit, i) => factor(unit, steps[i]));
    const divide = (list: number[]) => n / list.reduce((x, y) => x * y, 1);
    const timeRule = hide ? "Bei Zeitspannen gelten je nach Schritt unterschiedliche Umrechnungszahlen." : "Bei der Zeit: 1 min = 60 s, 1 h = 60 min und 1 d = 24 h.";
    out.push(mk(n / 10, "Einfach eine Null streichen geht bei der Zeit nicht.",
      "Bei der Zeit teilst du nicht durch 10 wie in der Einheitentafel.",
      { tag: "Null gestrichen", rule: timeRule, next: "Teile durch die Zahl von der Uhr, nicht durch 10.", row: 1, short: `Bei der Zeit teilt man nicht durch 10.` }));
    fs.forEach((x, i) => {
      if (x === 60) out.push(mk(Math.floor(divide(fs.map((y, j) => (j === i ? 100 : y)))), "Bei der Zeit ist die Umrechnungszahl nicht 100.",
        hide ? "Du hast bei einer Zeitumrechnung mit der falschen Umrechnungszahl gerechnet." : "Du hast so gerechnet, als hätte eine Stunde 100 Minuten (oder eine Minute 100 Sekunden).",
        { tag: "mit 100 gerechnet", rule: timeRule, next: "Rechne Schritt für Schritt neu.", row: i + 1, short: hide ? "Prüfe die Zeit-Umrechnungszahl für jeden Schritt." : `Bei ${steps[i].sym} → ${steps[i + 1].sym} durch 60, nicht durch 100.` }));
      if (x === 24) out.push(mk(divide(fs.map((y, j) => (j === i ? 60 : y))), hide ? "Prüfe die Umrechnungszahl für diesen Zeitschritt." : "Ein Tag hat 24 h, nicht 60 h.",
        hide ? "Du hast beim Umrechnen von Zeit die falsche Umrechnungszahl verwendet." : "Beim Schritt von Stunden in Tage hast du durch 60 geteilt. 60 gehört zu Stunde und Minute – ein Tag hat aber 24 Stunden.",
        { tag: "Tag mit 60", rule: timeRule, next: hide ? "Prüfe den Zeitschritt noch einmal." : "Rechne den Schritt von Stunden in Tage neu.", row: i + 1, short: hide ? "Prüfe die Zeit-Umrechnungszahl für jeden Schritt." : "Durch 24 teilen, nicht durch 60." }));
      if (fs.length > 1) out.push(mk(divide(fs.filter((_, j) => j !== i)), "Da fehlt ein Schritt.",
        "Du hast einen Schritt ausgelassen.",
        { tag: "Schritt ausgelassen", rule: dirRule, next: hide ? "Geh über alle Einheiten dazwischen – immer nur einen Schritt." : `Geh über alle Einheiten dazwischen: ${chainSyms}.`, row: i + 1, short: hide ? "Prüfe die Zeitschritte einzeln." : `Der Schritt ${steps[i].sym} → ${steps[i + 1].sym} fehlt.` }));
    });
    if (fs.length === 1) for (const d of [-1, 1]) out.push(mk(answer + d, "Knapp daneben – zähle noch einmal nach.",
      hide ? "Prüfe, ob das Ergebnis zur Umrechnungszahl passt." : `Jeder ${fs[0]}er-Schritt ist 1 ${to.sym}. Dein Ergebnis passt nicht genau.`,
      { tag: "knapp daneben", rule: "Probe: Ergebnis mal Umrechnungszahl muss die Angabe ergeben.", next: `Zähle in ${fs[0]}er-Schritten, bis du bei der Angabe bist, und zähle die Schritte dabei mit.`, row: 1,
        short: hide ? "Prüfe den nächsten Umrechnungsschritt." : `${fmt(answer + d)} ${to.sym} wären ${fmt((answer + d) * fs[0])} ${from.sym}.` }));
  } else {
    out.push(mk(n * 10, "Du hast eine Null angehängt statt weggestrichen.",
      "In die größere Einheit wird die Zahl kleiner. Du hast aber eine Null angehängt.",
      { tag: "Null angehängt", rule: dirRule, next: hide ? "Streiche bei jedem Schritt so viele Nullen weg, wie die Umrechnungszahl hat." : `Streiche bei jedem Schritt ${chainSyms} so viele Nullen weg, wie die Umrechnungszahl hat.`, row: 0, short: "Nullen streichen, nicht anhängen." }));
    const stepRules = steps.slice(1).map((unit, i) => convertLine(unit, steps[i])).join(", ");
    for (const [x, word, done] of [[10, "eine Null zu wenig", "eine Null zu viel"], [0.1, "eine Null zu viel", "eine Null zu wenig"], [100, "zwei Nullen zu wenig", "zwei Nullen zu viel"], [0.01, "zwei Nullen zu viel", "zwei Nullen zu wenig"]] as [number, string, string][]) {
      out.push(mk(n / (F * x), `${word.startsWith("zwei") ? "Da sind" : "Da ist"} ${word}.`,
        `Du hast ${done} weggestrichen.`,
        { tag: x > 1 ? "zu viel gestrichen" : "zu wenig gestrichen", rule: hide ? "Streiche nur so viele Nullen, wie die Umrechnungszahlen zusammen haben." : `Bei jedem Schritt die Umrechnungszahl prüfen: ${stepRules}.`,
          next: hide ? "Zähle die Schritte noch einmal und prüfe jede Umrechnungszahl." : `Zähle die Schritte ${chainSyms} noch einmal.`, row: 1, short: `Insgesamt ist es durch ${fmt(F)}.` }));
    }
  }
  if (!hide) return out;
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const forms = [to.sym, to.name, `${to.name}n`, `${to.name}en`, `${to.name}e`].filter(Boolean);
  const mentionsGoal = (value: string) => forms.some((form) =>
    new RegExp(`(?:^|[^\\p{L}])${escape(form)}(?=$|[^\\p{L}])`, "iu").test(value));
  return out.map((mistake) => {
    const leaksGoal = [mistake.message, mistake.why, mistake.rule, mistake.next, mistake.short]
      .some((value) => typeof value === "string" && mentionsGoal(value));
    if (!leaksGoal) return { ...mistake, row: 0 };
    return mk(mistake.value, "Prüfe den Umrechnungsschritt noch einmal.",
      "Kontrolliere bei jedem Schritt, ob die Zahl zur Umrechnungszahl passt und noch ganz bleibt.",
      { tag: mistake.tag ?? "Umrechnung prüfen", rule: dirRule,
        next: "Teile bei jedem Schritt durch die passende Umrechnungszahl und prüfe das Ergebnis.",
        row: 0, short: "Prüfe den nächsten Umrechnungsschritt." });
  });
}

const einheitSachkontext: BlockDef = {
  id: "einheit-sachkontext",
  levels: [1, 2, 3],
  generate(level, rng) {
    const item = pick(rng, SACH.filter((entry) => level < 3 || entry.rest));
    const a = item.whole(rng);
    const v = level === 3 ? a * item.big.f + item.rest!(rng) * item.small.f : a * item.big.f;
    const given = pick(rng, item.given.filter((unit) => whole(v, unit)));
    const frame = pick(rng, FRAMES);
    const intro = [text(frame.frame(pick(rng, NAMES), item.say(q(v, given))))];
    const context = "sachtext: " + item.id;
    if (level === 3) {
      const b = (v - a * item.big.f) / item.small.f;
      const { big, small } = item;
      const f = factor(big, small);
      const totalSmall = v / small.f;
      const line = convertLine(big, small);
      const wrongX = (big.qty === "zeit" ? [100] : [10, 100, 1000]).filter((x) => x !== f);
      const hinein = `Nur so viele ganze ${big.sym}, wie vollständig hineinpassen – der Rest bleibt in ${small.sym}.`;
      const restRule = "Rest = Angabe minus die ganzen (in der kleinen Einheit).";
      const aMistakes: Mistake[] = [
        ...wrongX.map((x) => mk(Math.floor(totalSmall / x), big.qty === "zeit" ? `${line}, nicht 100.` : "Die Umrechnungszahl stimmt nicht.",
          `Es gilt ${line}, nicht 1 ${big.sym} = ${fmt(x)} ${small.sym}.`,
          { tag: big.qty === "zeit" ? "mit 100 gerechnet" : "falsche Umrechnungszahl", rule: hinein,
            next: `Rechne die Angabe zuerst in ${small.sym} um und überlege dann, wie oft ${fmt(f)} ${small.sym} hineinpassen.`, row: 1, short: `Mit ${line} passen ${fmt(a)} ganze ${big.sym} hinein.` })),
        ...(given !== small ? [mk(v / given.f, "Du hast die Zahl nur abgeschrieben.", `Das ist noch die Angabe in ${given.name}.`,
          { tag: "nicht umgerechnet", next: `Rechne zuerst in ${small.sym} um und bündle dann ganze ${big.sym}.`, row: 0, short: `Die Zahl ist noch in ${given.sym}.` })] : []),
      ];
      aMistakes.push(mk(totalSmall, `Das ist die ganze Angabe in ${small.sym}.`, `Vor die ${big.sym} gehört nur die Anzahl der ganzen ${big.sym}, die hineinpassen (${line}).`,
        { tag: "nicht gebündelt", rule: hinein, next: `Zähle, wie oft ${fmt(f)} ${small.sym} ganz hineinpassen.`, row: 1, short: `Vor ${big.sym} gehört nur die Anzahl ganzer ${big.sym}.` }));
      if (b * 2 >= f) aMistakes.push(mk(a + 1, "Du hast aufgerundet.", `So viele ganze ${big.sym} passen nicht ganz hinein – dafür fehlt noch ein Stück.`,
        { tag: "aufgerundet", rule: hinein, next: `Prüfe: Wie viele ${small.sym} wären das? Passt das noch in die Angabe?`, row: 1, short: `${fmt(a + 1)} ${big.sym} wären ${fmt((a + 1) * f)} ${small.sym} – zu viel.` }));
      const safeAMistakes = protectMistakesFromPeer(aMistakes, [[b, small]], {
        message: `Prüfe, wie viele ganze ${big.sym} in der Angabe stecken.`,
        why: `Nur vollständige ${big.sym} zählen; der übrige Teil bleibt als Rest.`,
        rule: `Ganze ${big.sym} = Angabe geteilt durch die Umrechnungszahl, abgerundet.`,
        next: `Nutze ${line} und prüfe, ob noch eine weitere ganze ${big.sym} hineinpasst.`,
        short: `Zähle vollständige ${big.sym}, ohne aufzurunden.`,
      }, 1);
      const bMistakes: Mistake[] = [
        ...wrongX.map((x) => mk(totalSmall % x, big.qty === "zeit" ? `${line}, nicht 100.` : "Der Rest stimmt nicht.",
          `Der Rest ist das, was nach den ganzen ${big.sym} übrig bleibt. Mit ${line} bleibt ein anderer Rest als bei ${fmt(x)}.`,
          { tag: big.qty === "zeit" ? "mit 100 gerechnet" : "falsche Umrechnungszahl", rule: restRule,
            next: `Ziehe die ganzen ${big.sym} (in ${small.sym} umgerechnet) von der ganzen Angabe in ${small.sym} ab.`, row: 2, short: `Mit ${line} bleiben ${fmt(b)} ${small.sym} übrig.` })),
        ...(given !== small ? [mk((v % big.f) / given.f, `Der Rest ist noch in ${given.sym}. Gefragt ist ${small.sym}.`,
          `Der Rest stimmt, aber er steht noch in ${given.name}. Hinter die ${big.sym} gehören ${small.name}.`,
          { tag: `Rest in ${given.sym}`, next: `Rechne den Rest noch in ${small.sym} um.`, row: 2, short: `Der Rest muss in ${small.sym} stehen.` })] : []),
        mk(f - b, "Das ist, was bis zum nächsten Ganzen fehlt.", `Du hast ausgerechnet, wie viel bis zu einer weiteren ganzen ${big.sym}-Einheit fehlt.`,
          { tag: "Ergänzung statt Rest", rule: restRule, next: `Gesucht ist, was nach den ganzen ${big.sym} übrig bleibt.`, row: 2, short: `Das ist die Ergänzung bis zur nächsten ganzen Einheit, nicht der übrig bleibende Rest.` }),
        mk(totalSmall - a, `Ziehe die ganzen ${big.sym} in ${small.sym} ab.`,
          `Du hast nur die Anzahl der ganzen ${big.sym} abgezogen. Die ganzen ${big.sym} sind aber viel mehr ${small.sym} (${line}).`,
          { tag: "Anzahl abgezogen", rule: restRule, next: "Rechne die ganzen zuerst in die kleine Einheit um und ziehe das ab.", row: 2, short: `Abziehen: ${fmt(a * f)} ${small.sym}, nicht ${fmt(a)}.` }),
      ];
      const safeBMistakes = protectMistakesFromPeer(bMistakes, [[a, big], [a * f, small]], {
        message: `Prüfe den Rest in ${small.sym}.`,
        why: `Ziehe den Wert der vollständigen ${big.sym} in ${small.sym} von der Gesamtangabe in ${small.sym} ab.`,
        rule: `Rest = Gesamtangabe − vollständige ${big.sym} in ${small.sym}.`,
        next: `Rechne die vollständigen ${big.sym} in ${small.sym} um und ziehe diesen Wert von der Gesamtangabe ab.`,
        short: `Berechne, was nach den vollständigen ${big.sym} übrig bleibt.`,
      }, 0);
      const stepRetry = given !== small
        ? `${q(v, given)} = ${q(v, small)}. Wie viele ganze ${big.sym} stecken darin?`
        : `1 ${big.sym} = ${fmt(f)} ${small.sym}. Rechne ${q(v, small)} : ${fmt(f)}.`;
      return {
        context,
        intro,
        steps: [{
          instruction: `Schreibe die Angabe sinnvoll mit zwei Einheiten: ${item.big.sym} und ${item.small.sym}.`,
          content: [text(`${q(v, given)} = `, numW(a, { unit: item.big.sym, mistakes: safeAMistakes, avoid: [b] }), " ", numW(b, { unit: item.small.sym, mistakes: safeBMistakes, avoid: [a] }))],
          hint: given === item.small ? `Schau, wie viele ganze ${item.big.sym} in ${q(v, given)} stecken. Der Rest bleibt in ${item.small.sym}.` : `Rechne ${q(v, given)} zuerst in ${item.small.sym} um. Dann schau, wie viele ganze ${item.big.sym} darin stecken.`,
          hintRetry: stepRetry,
          explanation: given === item.small ? `${q(v, given)} = ${mixed(v, item.big, item.small)}` : `${q(v, given)} = ${q(v, item.small)} = ${mixed(v, item.big, item.small)}`,
          worked: [
            given !== small
              ? WC(`In ${small.sym}`, `Rechne zuerst in ${small.sym} um: ${convertLine(small, given)}.`, [`${fmt(v / given.f)} ${given.sym} : ${fmt(factor(small, given))} = ${fmt(totalSmall)} ${small.sym}`, `${q(v, given)} = ${q(v, small)}`])
              : WC(`In ${small.sym}`, `Die Angabe ist schon in ${small.sym}.`, [q(v, small)]),
            WC(`Ganze ${big.sym}`, `${line}. ${fmt(a + 1)} ${big.sym} wären schon zu viel.`, [`${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym} – passt`, `${fmt(a + 1)} ${big.sym} = ${fmt((a + 1) * f)} ${small.sym} – zu viel`]),
            WC("Rest", `Was übrig bleibt, steht in ${small.sym}.`, [`${fmt(totalSmall)} ${small.sym} − ${fmt(a * f)} ${small.sym} = ${fmt(b)} ${small.sym}`, `**${mixed(v, big, small)}**`]),
          ],
        }],
      };
    }
    const answerUnit = niceUnit(v, item.qty);
    const up = upLines(v, given, answerUnit);
    const upChain = everydayChain(answerUnit, given).reverse();
    const conversionFacts = upChain.slice(1).map((unit, index) => convertLine(unit, upChain[index]));
    const firstLine = level === 1
      ? WC("Umrechnungsweg",
        `Gegeben sind ${q(v, given)}. Gesucht ist der Wert in der Einheit ${answerUnit.sym}. ${conversionFacts.map((fact) => `${fact}.`).join(" ")} Bei jedem Schritt teile ich durch die angegebene Umrechnungszahl, denn eine größere Einheit bündelt die kleinere.`,
        [upChain.map((unit) => unit.sym).join(" → ")])
      : WC("Umrechnungsweg",
        `Gegeben sind ${q(v, given)}. Prüfe Schritt für Schritt, ob das Ergebnis in einer größeren Einheit noch ganz bleibt. Teile bei jedem Schritt durch die passende Umrechnungszahl.`,
        ["Bei jedem Schritt prüfen, ob das Ergebnis ganz bleibt."]);
    if (level === 1) {
      const stepRetry = up.length > 1
        ? `${q(v, given)} : ${fmt(factor(upChain[1], given))}. Rechne dann in ${answerUnit.sym} um.`
        : undefined;
      return {
        context,
        intro,
        steps: [{
          instruction: `Schreibe die Angabe in ${answerUnit.sym}.`,
          content: [text(`${q(v, given)} = `, numW(v / answerUnit.f, { unit: answerUnit.sym, mistakes: upMistakes(v, given, answerUnit) }))],
          hint: upChain.length > 2
            ? `Geh von ${given.sym} über ${upChain.slice(1, -1).map((unit) => unit.sym).join(" und ")} nach ${answerUnit.sym}. Teile zuerst durch ${fmt(factor(upChain[1], given))}.`
            : `Teile ${q(v, given)} durch ${fmt(factor(answerUnit, given))}. Wie viele ganze ${answerUnit.sym} ergeben das?`,
          hintRetry: stepRetry,
          explanation: `${q(v, given)} = ${q(v, answerUnit)}`,
          worked: [firstLine, ...up],
        }],
      };
    }
    const options = everydayUnits(item.qty);
    const answerIndex = options.indexOf(answerUnit);
    const lastRow = 1 + up.length;
    const unitMistakes = options.map((unit, option) => {
      const fits = whole(v, unit) && v >= unit.f;
      return {
        option,
        message: fits ? `In ${unit.sym} geht es, aber es gibt eine größere Einheit mit ganzer Zahl.` : `In ${unit.sym} kommt keine ganze Zahl heraus.`,
        why: fits
          ? `In ${unit.sym} kommt zwar eine ganze Zahl heraus, aber gesucht ist die größte Einheit, in der eine ganze Zahl herauskommt.`
          : `${unit.sym} ist zu groß: In ${unit.name} kommt keine ganze Zahl heraus${v < unit.f ? " – es ist sogar weniger als 1 " + unit.sym : ""}.`,
        tag: fits ? "geht größer" : "keine ganze Zahl",
        rule: "Gesucht ist die größte Einheit, in der eine ganze Zahl herauskommt.",
        next: fits ? "Probiere die nächstgrößere Einheit." : "Geh eine Einheit zurück.",
        row: lastRow,
        short: `Die größte Einheit mit ganzer Zahl ist ${answerUnit.sym}.`,
      };
    });
    const numberMistakes = upMistakes(v, given, answerUnit, true).map((item2) => {
      const unit = options.find((u) => Math.abs(v / u.f - item2.value) < 1e-9 && u !== answerUnit);
      return unit && item2.message.startsWith("Das sind erst")
        ? mk(item2.value, `In ${unit.sym} stimmt das, aber es geht eine größere Einheit.`, `Bis ${unit.sym} hast du richtig umgerechnet. Gesucht ist aber die größte Einheit, in der eine ganze Zahl herauskommt.`,
          { tag: "geht größer", rule: "Gesucht ist die größte Einheit, in der eine ganze Zahl herauskommt.", next: "Rechne noch eine Einheit weiter.", row: item2.row, short: `Die Zahl ist noch in ${unit.sym}; prüfe den nächsten größeren Einheitenschritt.` })
        : item2;
    });
    const bigger = options.find((unit) => unit.f > answerUnit.f && unit !== U.dm && options.indexOf(unit) === answerIndex + 1);
    const stepRetry = up.length > 1
      ? `${q(v, given)} : ${fmt(factor(upChain[1], given))}. Prüfe dann, ob es noch größer geht.`
      : undefined;
    return {
      context,
      intro,
      steps: [{
        instruction: "Schreibe die Angabe in einer sinnvollen Einheit. Wähle die größte Einheit, bei der eine ganze Zahl herauskommt.",
        content: [text(`${q(v, given)} = `, numW(v / answerUnit.f, { mistakes: numberMistakes }), " ", selW(options.map((unit) => unit.sym), answerIndex, unitMistakes))],
        hint: `Probiere die nächstgrößere Einheit. Bleibt bei ${q(v, given)} eine ganze Zahl übrig?`,
        hintRetry: stepRetry,
        explanation: `${q(v, given)} = ${q(v, answerUnit)}`,
        worked: [
          firstLine,
          ...up,
          bigger
            ? W("Größer geht nicht", `In ${bigger.sym} käme keine ganze Zahl heraus${v < bigger.f ? ` (es ist weniger als 1 ${bigger.sym})` : ""}. Also bleibt es bei ${answerUnit.sym}.`)
            : W("Größer geht nicht", `${answerUnit.sym} ist schon die größte Einheit.`),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// groesse-rechnen (1.6 Teil B) – nach Vorgabe der Lehrkraft ohne Uhrzeiten und Zeitspannen zwischen Uhrzeiten:
// erst in dieselbe Einheit umrechnen, dann genau EIN Rechenschritt (+, −; auf Stufe 3 auch einfaches Vervielfachen).

const FORGOT = "Du hast die Zahlen einfach verrechnet. Rechne zuerst beide Größen in dieselbe Einheit um.";
const forgotWhy = (x: string, y: string) => `${x} und ${y} haben verschiedene Einheiten. Die Zahlen darfst du erst verrechnen, wenn beide Größen in derselben Einheit stehen.`;
const SAME_UNIT = "Rechnen darfst du nur mit Größen in derselben Einheit.";
/** Fehler „Zahlen ohne Umrechnen verrechnet“ */
const forgotMistake = (value: number, x: string, y: string, row = 0): Mistake => mk(value, FORGOT, forgotWhy(x, y),
  { tag: "nicht umgerechnet", rule: SAME_UNIT, next: "Rechne zuerst beide Größen in dieselbe Einheit um.", row, short: `Erst umrechnen: ${x} und ${y} haben verschiedene Einheiten.` });

/** Zeitfehler: mit 100 statt 60 (bzw. 24) gerechnet */
const hundredMistake = (value: number, big: Unit, small: Unit, row = 0): Mistake => mk(value, `Bei der Zeit gilt ${convertLine(big, small)}.`,
  `Du hast so gerechnet, als hätte ${big === U.d ? "ein Tag" : big === U.h ? "eine Stunde" : "eine Minute"} so viele ${small.name} wie ein Meter Zentimeter.`,
  { tag: "mit 100 gerechnet", rule: "Bei der Zeit gibt es keine Zehnerschritte: 1 d = 24 h, 1 h = 60 min, 1 min = 60 s.", next: `${factorReason(big, small)} Rechne die Umrechnung neu.`, row,
    short: `${convertLine(big, small)}, nicht 100.` });

/** 4,2 m als 4 m 2 cm gelesen (Nachkommaziffern ohne Stellenwert) */
function misreadComma(v: number, big: Unit, small: Unit): number {
  const label = q(v, big).split(" ")[0];
  const frac = label.includes(",") ? Number(label.split(",")[1]) : 0;
  return Math.floor(v / big.f) * factor(big, small) + frac;
}

/** Warum ist „4,2 m = 402 cm“ falsch? (ohne Ergebnis) */
const misreadWhy = (_v: number, big: Unit, small: Unit) =>
  `Die erste Ziffer hinter dem Komma steht nicht für einzelne ${small.name}, sondern jeweils für ${q(big.f / 10, small)} – in der Einheitentafel steht sie direkt rechts neben ${big.sym}.`;

/** Zusatzangaben zu „Kommazahl falsch umgerechnet“ */
const misreadDetail = (v: number, big: Unit, small: Unit, row = 0): Detail => ({
  tag: "Komma falsch gelesen", rule: "Jede Ziffer hinter dem Komma hat ihre eigene Spalte in der Einheitentafel.",
  next: `Trage ${q(v, big)} in die Einheitentafel ein und fülle bis zur Spalte ${small.sym} mit Nullen auf.`, row, short: `${q(v, big)} = ${q(v, small)}.`,
});

/** Rechnung für das Umrechnen einer Kommazahl in die kleine Einheit */
const commaCalc = (v: number, big: Unit, small: Unit) => [convertLine(big, small), `${q(v, big)} = ${mixed(v, big, small)}`, `= ${q(v, small)}`];

/** Rest in der kleinen Einheit (nicht glatt) */
function addPart(rng: Rng, f: number): number {
  if (f === 10) return randInt(rng, 1, 19);
  if (f === 60) return 5 * randInt(rng, 1, 20);
  if (f === 24) return randInt(rng, 1, 30);
  if (f === 100) return pick(rng, [randInt(rng, 5, 99), randInt(rng, 101, 180)]);
  return pick(rng, [50 * randInt(rng, 1, 30), 10 * randInt(rng, 1, 99), randInt(rng, 101, 999)]);
}

const RECHNEN_ADD: [Unit, Unit][] = [[U.m, U.cm], [U.kg, U.g], [U.eur, U.ct], [U.km, U.m], [U.cm, U.mm], [U.h, U.min], [U.t, U.kg]];
const RECHNEN_SUB_TIME: [Unit, Unit][] = [[U.min, U.s], [U.h, U.min], [U.d, U.h]];
const RECHNEN_SUB: [Unit, Unit][] = [[U.kg, U.g], [U.m, U.cm], [U.km, U.m], [U.t, U.kg], [U.eur, U.ct], [U.cm, U.mm]];
const RECHNEN_COMMA: [Unit, Unit][] = [[U.m, U.cm], [U.kg, U.g], [U.km, U.m], [U.eur, U.ct], [U.t, U.kg]];

interface SachRechnen { id: string; make: (rng: Rng) => { intro: string; instruction: string; parts: Inline[]; hint: string; retry?: string; explanation: string; worked: WorkedLine[] } }

/** Fehler „mit 10/100 statt 1000 umgerechnet“ in einer Sachaufgabe */
const wrongFactorMistake = (value: number, message: string, why: string, next: string, short: string, row = 0): Mistake =>
  mk(value, message, why, { tag: "falsche Umrechnungszahl", rule: "Merke: 1 km = 1000 m, 1 kg = 1000 g, 1 m = 100 cm.", next, row, short });

/** kurze Sachaufgaben: umrechnen, dann genau ein Rechenschritt */
const SACH_RECHNEN: SachRechnen[] = [
  {
    id: "rucksack",
    make: (rng) => {
      const bag = 100 * randInt(rng, 20, 45) * G; // 2,0 … 4,5 kg
      const bottle = 50 * randInt(rng, 10, 18) * G; // 500 … 900 g
      const total = (bag + bottle) / G;
      const bagG = bag / G;
      const bottleG = bottle / G;
      const kgNum = bag / KG;
      return {
        intro: `Dein gepackter Rucksack wiegt ${q(bag, U.kg)}. Du steckst noch eine volle Trinkflasche mit ${q(bottle, U.g)} hinein.`,
        instruction: "Wie schwer ist der Rucksack jetzt?",
        parts: ["Der Rucksack wiegt ", numW(total, { unit: "g", mistakes: [
          mk(misreadComma(bag, U.kg, U.g) + bottleG, `${q(bag, U.kg)} sind nicht ${mixed(misreadComma(bag, U.kg, U.g) * G, U.kg, U.g)}. Rechne die Kommazahl richtig um.`, misreadWhy(bag, U.kg, U.g), misreadDetail(bag, U.kg, U.g)),
          wrongFactorMistake(kgNum * 100 + bottleG, "1 kg = 1000 g, nicht 100 g.", `Du hast ${q(bag, U.kg)} mit 100 malgenommen. Es gilt aber 1 kg = 1000 g.`,
            `Rechne den Rucksack neu in g um und addiere dann ${bottleG} g.`, `${q(bag, U.kg)} = ${fmt(bagG)} g.`),
          wrongFactorMistake(kgNum * 10 + bottleG, "1 kg = 1000 g, nicht 10 g.", `Du hast ${q(bag, U.kg)} mit 10 malgenommen. Es gilt aber 1 kg = 1000 g.`,
            `Rechne den Rucksack neu in g um und addiere dann ${bottleG} g.`, `${q(bag, U.kg)} = ${fmt(bagG)} g.`),
          forgotMistake(kgNum + bottleG, q(bag, U.kg), `${bottleG} g`),
          ...atRow(1, addMistakes(bagG, bottleG, "g")),
          mk(bagG, "Du hast nur umgerechnet. Addiere noch die Flasche.", "Das Umrechnen des Rucksacks in g stimmt.",
            { tag: "Flasche vergessen", next: "Denk auch an die Flasche.", row: 1, short: `Hier fehlen noch ${bottleG} g.` }),
        ] }), "."],
        hint: `Rechne ${q(bag, U.kg)} in g um. Dann kommt die Flasche mit ${q(bottle, U.g)} dazu.`,
        retry: `${q(bag, U.kg)} = ${fmt(bagG)} g. Zähle dann ${fmt(bottleG)} g für die Flasche dazu.`,
        explanation: `${q(bag, U.kg)} = ${fmt(bagG)} g; ${fmt(bagG)} g + ${fmt(bottleG)} g = ${fmt(total)} g`,
        worked: [
          WC("In g umrechnen", "Beide Gewichte müssen in g stehen.", commaCalc(bag, U.kg, U.g)),
          WC("Addieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(bagG)} g + ${fmt(bottleG)} g = **${fmt(total)} g**`], columnAdd(bagG, bottleG)),
        ],
      };
    },
  },
  {
    id: "staffel",
    make: (rng) => {
      const [a, b] = sample(rng, NAMES, 2);
      const t1 = randInt(rng, 45, 59);
      const t2 = randInt(rng, 1, 25);
      const total = t1 + 60 + t2;
      return {
        intro: `Bei der Staffel läuft ${a} die erste Runde in ${t1} s. ${b} braucht für die zweite Runde 1 min ${t2} s.`,
        instruction: "Wie viele Sekunden brauchen beide zusammen?",
        parts: ["Zusammen: ", numW(total, { unit: "s", mistakes: [
          hundredMistake(t1 + 100 + t2, U.min, U.s),
          forgotMistake(t1 + 1 + t2, `${t1} s`, `1 min ${t2} s`),
          mk(t1 + t2, "Die 1 min fehlt noch.", `Du hast nur die Sekunden addiert. ${b} braucht aber 1 min und ${t2} s – die ganze Minute gehört auch dazu.`,
            { tag: "Minute vergessen", rule: SAME_UNIT, next: "Rechne die Minute in Sekunden um und zähle sie dazu.", row: 0, short: "Die 1 min (60 s) fehlt." }),
          ...atRow(1, addMistakes(t1, 60 + t2, "s")),
          mk(60 + t2, `Das ist nur die Zeit von ${b}.`, "Das Umrechnen der zweiten Runde in Sekunden stimmt. Gefragt ist aber die Zeit von beiden zusammen.",
            { tag: "eine Runde vergessen", next: `Denk auch an die Runde von ${a}.`, row: 1, short: `Die ${t1} s von ${a} fehlen.` }),
        ] })],
        hint: `Wie viele Sekunden sind 1 min ${t2} s?`,
        retry: `1 min ${t2} s = ${60 + t2} s. Zähle dann ${t1} s von ${a} dazu.`,
        explanation: `1 min ${t2} s = ${60 + t2} s; ${t1} s + ${60 + t2} s = ${total} s`,
        worked: [
          WC("In s umrechnen", "Die zweite Zeit ganz in Sekunden: 1 min = 60 s.", [`1 min ${t2} s = 60 s + ${t2} s = ${60 + t2} s`]),
          WC("Addieren", "Jetzt haben beide Zeiten dieselbe Einheit.", [`${t1} s + ${60 + t2} s = **${total} s**`]),
        ],
      };
    },
  },
  {
    id: "einkauf",
    make: (rng) => {
      const small = pick(rng, [{ n: "ein Radiergummi", p: [50, 95] }, { n: "ein Heft", p: [65, 95] }, { n: "ein Bleistift", p: [40, 90] }, { n: "ein Lineal", p: [60, 99] }]);
      const big = pick(rng, [{ n: "einen Füller", p: [5, 9] }, { n: "einen Collegeblock", p: [2, 4] }, { n: "einen Zirkel", p: [4, 8] }, { n: "einen Farbkasten", p: [6, 12] }]);
      const ct = randInt(rng, small.p[0], small.p[1]);
      const eur = 100 * randInt(rng, big.p[0], big.p[1]) + pick(rng, [0, 50, 90, 49, 95]);
      const total = eur + ct;
      const two = "In Euro stehen hinter dem Komma genau zwei Stellen: die Cent.";
      return {
        intro: `Im Schreibwarenladen kaufst du ${big.n} für ${q(eur, U.eur)} und ${small.n} für ${ct} ct.`,
        instruction: "Wie viel kostet beides zusammen?",
        parts: ["Zusammen: ", numW(total / 100, { unit: "€", decimal: true, mistakes: [
          forgotMistake(eur / 100 + ct, q(eur, U.eur), `${ct} ct`),
          mk((eur + ct * 10) / 100, `${ct} ct sind ${q(ct, U.eur)}, nicht ${q(ct * 10, U.eur)}.`, `${ct} ct sind weniger als 1 €. In Euro geschrieben steht vor dem Komma eine 0, und die ${ct} kommt direkt hinter das Komma.`,
            { tag: "Cent falsch umgerechnet", rule: two, next: `Rechne beide Preise in Cent um und addiere.`, row: 0, short: `${ct} ct = ${q(ct, U.eur)}.` }),
          mk(total, "Das ist der Preis in Cent. Gefragt ist Euro.", "Das Ergebnis stimmt in Cent. Gefragt ist aber Euro: 100 ct = 1 €.",
            { tag: "noch in Cent", rule: two, next: "Die letzten beiden Ziffern sind die Cent und kommen hinter das Komma.", row: 2, short: "Das sind Cent – noch in Euro umrechnen." }),
          mk(eur / 100, `Die ${ct} ct fehlen noch.`, `Das ist nur der Preis für ${big.n.replace(/^einen /, "den ")}.`,
            { tag: "Preis vergessen", next: "Zähle auch den zweiten Preis dazu.", row: 1, short: `Hier fehlen noch ${ct} ct.` }),
          ...((eur % 100) + ct >= 100 ? [mk(Number(`${Math.floor(eur / 100)}.${(eur % 100) + ct}`), "Mehr als 99 Cent sind schon ein Euro.",
            "Du hast die Euro und die Cent getrennt addiert – das ist gut. Aber bei den Cent kommt mehr als 99 heraus.",
            { tag: "Cent über 99", rule: "100 ct sind 1 € – der gehört zu den Euro.", next: "Zähle diesen Euro zu den Euro dazu.", row: 1, short: "Aus 100 ct wird 1 €." })] : []),
          mk(total / 1000, "Das Komma steht an der falschen Stelle.", "In Euro stehen hinter dem Komma genau zwei Stellen für die Cent.",
            { tag: "Komma verrutscht", rule: two, next: "Rechne beide Preise in Cent, addiere und setze das Komma dann zwei Stellen von rechts.", row: 2, short: "Hinter dem Komma genau zwei Stellen." }),
        ] })],
        hint: `Rechne ${q(eur, U.eur)} in ct um. Dann zähle ${ct} ct dazu.`,
        retry: `${q(eur, U.eur)} = ${fmt(eur)} ct. Zähle dann ${ct} ct dazu.`,
        explanation: `${q(eur, U.eur)} = ${fmt(eur)} ct; ${fmt(eur)} ct + ${ct} ct = ${fmt(total)} ct = ${q(total, U.eur)}`,
        worked: [
          WC("In Cent umrechnen", "Beide Preise in Cent. Der zweite ist schon in Cent.", [`${q(eur, U.eur)} = ${fmt(eur)} ct`]),
          WC("Addieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(eur)} ct + ${ct} ct = ${fmt(total)} ct`], columnAdd(eur, ct)),
          WC("Zurück in Euro", "Die letzten zwei Ziffern sind die Cent.", [`${fmt(total)} ct = **${q(total, U.eur)}**`]),
        ],
      };
    },
  },
  {
    id: "regalbrett",
    make: (rng) => {
      const board = 10 * randInt(rng, 8, 20) * CM; // 0,8 … 2,0 m (früher versehentlich 8 … 20 m)
      const cut = randInt(rng, 15, 70) * CM;
      const rest = (board - cut) / CM;
      const boardCm = board / CM;
      const cutCm = cut / CM;
      return {
        intro: `Ein Regalbrett ist ${q(board, U.m)} lang. Du sägst ein Stück von ${cutCm} cm ab.`,
        instruction: "Wie lang ist das Brett jetzt noch?",
        parts: ["Das Brett ist noch ", numW(rest, { unit: "cm", mistakes: [
          mk(misreadComma(board, U.m, U.cm) - cutCm, `${q(board, U.m)} sind nicht ${misreadComma(board, U.m, U.cm)} cm. Rechne die Kommazahl richtig um.`, misreadWhy(board, U.m, U.cm), misreadDetail(board, U.m, U.cm)),
          wrongFactorMistake((board / M) * 10 - cutCm, "1 m = 100 cm, nicht 10 cm.", `Du hast ${q(board, U.m)} mit 10 malgenommen. Es gilt aber 1 m = 100 cm.`,
            `Rechne die Brettlänge neu in cm um und ziehe dann ${cutCm} cm ab.`, `${q(board, U.m)} = ${boardCm} cm.`),
          ...atRow(1, subMistakes(boardCm, cutCm, "cm", { big: "m", f: 100 })),
        ] }), " lang."],
        hint: `Rechne ${q(board, U.m)} in cm um. Dann ziehe ${cutCm} cm ab.`,
        retry: `${q(board, U.m)} = ${boardCm} cm. Ziehe dann ${cutCm} cm ab.`,
        explanation: `${q(board, U.m)} = ${boardCm} cm; ${boardCm} cm − ${cutCm} cm = ${rest} cm`,
        worked: [
          WC("In cm umrechnen", "Beide Längen müssen in cm stehen.", commaCalc(board, U.m, U.cm)),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${boardCm} cm − ${cutCm} cm = **${rest} cm**`], columnSub(boardCm, cutCm)),
        ],
      };
    },
  },
  {
    id: "nudeln",
    make: (rng) => {
      const food = pick(rng, ["Nudeln", "Reis", "Haferflocken"]);
      const cooked = 50 * randInt(rng, 4, 12);
      return {
        intro: `Eine Packung ${food} wiegt 1 kg. Für das Mittagessen nimmst du ${cooked} g heraus.`,
        instruction: "Wie viel ist noch in der Packung?",
        parts: ["In der Packung sind noch ", numW(1000 - cooked, { unit: "g", mistakes: [
          mk(cooked, "Das ist die Menge, die du herausnimmst.", `${cooked} g nimmst du heraus. Gefragt ist, wie viel noch in der Packung bleibt.`,
            { tag: "Teil statt Rest", rule: "Rest = Ganzes minus weggenommener Teil.", next: "Gefragt ist, was in der Packung bleibt.", row: 1, short: "Das ist die Menge, die herauskommt." }),
          ...atRow(1, subMistakes(1000, cooked, "g", { big: "kg", f: 1000 })),
        ] }), "."],
        hint: `1 kg sind wie viele Gramm? Ziehe dann ${cooked} g ab.`,
        retry: `1 kg = 1000 g. Ziehe dann ${cooked} g ab.`,
        explanation: `1 kg = 1000 g; 1000 g − ${cooked} g = ${1000 - cooked} g`,
        worked: [
          WC("In g umrechnen", "Die volle Packung in Gramm.", ["1 kg = 1000 g"]),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`1000 g − ${cooked} g = **${1000 - cooked} g**`], columnSub(1000, cooked)),
        ],
      };
    },
  },
  {
    id: "pakete",
    make: (rng) => {
      const n = randInt(rng, 2, 4);
      const each = pick(rng, [1500, 2500, 1200, 3500, 2200]) * G;
      const total = n * each;
      const eachKg = each / KG;
      return {
        intro: `Die Post bringt ${n} Pakete. Jedes Paket wiegt ${q(each, U.kg)}.`,
        instruction: "Wie schwer sind alle Pakete zusammen?",
        parts: ["Zusammen: ", numW(total / KG, { unit: "kg", decimal: true, mistakes: [
          mk(total / G, "Das ist das Gewicht in g. Gefragt ist kg.", "Das Ergebnis stimmt in Gramm. Gefragt ist aber Kilogramm: 1 kg = 1000 g.",
            { tag: "noch in g", rule: "In die größere Einheit wird die Zahl kleiner: teilen.", next: "Teile noch durch 1000.", row: 2, short: "Das sind Gramm – noch durch 1000 teilen." }),
          mk(n + eachKg, "Du hast addiert. Es sind mehrere gleich schwere Pakete.", `${n} ist die Anzahl der Pakete. Jedes wiegt ${q(each, U.kg)}.`,
            { tag: "addiert", rule: "Viele gleiche Teile zusammen: malnehmen.", next: `${n} gleich schwere Pakete wiegen zusammen ${n}-mal so viel – nimm mal.`, row: 1, short: `${n} · ${q(each, U.kg)}, nicht ${n} + ${q(each, U.kg)}.` }),
          mk(n * Math.floor(eachKg), "Die Stellen hinter dem Komma fehlen.", `Du hast nur mit den ganzen Kilogramm gerechnet. ${q(each, U.kg)} sind ${mixed(each, U.kg, U.g)} – die Gramm gehören dazu.`,
            { tag: "Komma weggelassen", next: `Rechne in g um, nimm mal ${n} und rechne zurück in kg.`, row: 0, short: `${q(each, U.kg)} = ${fmt(each / G)} g.` }),
          ...(Math.round(eachKg * 10) % 10 !== 0 && n * (Math.round(eachKg * 10) % 10) >= 10 ? [mk(Number(`${n * Math.floor(eachKg)}.${n * (Math.round(eachKg * 10) % 10)}`), "Hinter dem Komma kommt 10 oder mehr heraus – das gibt ein ganzes kg dazu.",
            "Du hast die Zahl vor dem Komma und die Ziffer hinter dem Komma getrennt malgenommen. Hinter dem Komma kommt dabei 10 oder mehr heraus – das ist schon ein ganzes Kilogramm mehr.",
            { tag: "Übertrag vergessen", next: `Rechne lieber in g: ${q(each, U.kg)} = ${fmt(each / G)} g.`, row: 1, short: "10 Zehntel kg sind 1 ganzes kg." })] : []),
          mk((total / KG) * 10, "Das Komma ist verrutscht.", "Dein Ergebnis ist zehnmal zu groß.",
            { tag: "Komma verrutscht", rule: "Mit einem Überschlag prüfen, ob das Ergebnis passt.", next: `Überschlage: Jedes Paket wiegt etwas über ${Math.floor(eachKg)} kg, ${n} Pakete also etwas über ${n * Math.floor(eachKg)} kg.`, row: 2, short: "Das Komma steht eine Stelle zu weit rechts." }),
        ] })],
        hint: `Rechne ${q(each, U.kg)} in g um. Nimm dann mal ${n}.`,
        retry: `${q(each, U.kg)} = ${fmt(each / G)} g. Nimm dann mal ${n}.`,
        explanation: `${q(each, U.kg)} = ${fmt(each / G)} g; ${n} · ${fmt(each / G)} g = ${fmt(total / G)} g = ${q(total, U.kg)}`,
        worked: [
          WC("In g umrechnen", "Ein Paket in Gramm – dann rechnest du ohne Komma.", commaCalc(each, U.kg, U.g)),
          WC("Malnehmen", `${n} gleich schwere Pakete.`, [`${n} · ${fmt(each / G)} g = ${fmt(total / G)} g`]),
          WC("Zurück in kg", "1000 g = 1 kg.", [`${fmt(total / G)} g = **${q(total, U.kg)}**`]),
        ],
      };
    },
  },
  {
    id: "geschenkband",
    make: (rng) => {
      const roll = randInt(rng, 2, 5);
      const cutM = randInt(rng, 1, roll - 1);
      const cutCm = 5 * randInt(rng, 1, 19);
      const cutAll = cutM * 100 + cutCm;
      const rest = roll * 100 - cutAll;
      return {
        intro: `Auf einer Rolle sind ${roll} m Geschenkband. Du schneidest ${cutM} m ${cutCm} cm ab.`,
        instruction: "Wie viel Band ist noch auf der Rolle?",
        parts: ["Auf der Rolle sind noch ", numW(rest, { unit: "cm", mistakes: [
          mk(roll * 100 - cutCm, `Du musst auch die ${cutM} m abziehen.`, `Du hast nur die ${cutCm} cm abgezogen. Abgeschnitten werden aber ${cutM} m und ${cutCm} cm.`,
            { tag: "Meter vergessen", rule: SAME_UNIT, next: "Rechne beides zusammen in cm um und ziehe es dann ab.", row: 0, short: `Abziehen: ${cutAll} cm, nicht nur ${cutCm} cm.` }),
          mk((roll - cutM) * 100 + cutCm, `Die ${cutCm} cm werden abgezogen, nicht dazugezählt.`, `Du hast die Meter richtig abgezogen, die ${cutCm} cm aber dazugezählt. Abgeschnitten wird ${cutM} m ${cutCm} cm – also kommt beides weg.`,
            { tag: "cm dazugezählt", rule: SAME_UNIT, next: "Rechne alles in cm um und subtrahiere.", row: 1, short: `Die ${cutCm} cm müssen auch weg.` }),
          ...atRow(1, subMistakes(roll * 100, cutAll, "cm", { big: "m", f: 100 })),
        ] }), "."],
        hint: `Rechne ${roll} m und ${cutM} m ${cutCm} cm in cm um. Dann subtrahiere.`,
        retry: `${roll} m = ${roll * 100} cm. Ziehe dann die abgeschnittene Länge ab.`,
        explanation: `${roll} m = ${roll * 100} cm; ${cutM} m ${cutCm} cm = ${cutAll} cm; ${roll * 100} cm − ${cutAll} cm = ${rest} cm`,
        worked: [
          WC("In cm umrechnen", "Beide Längen in cm (1 m = 100 cm).", [`${roll} m = ${roll * 100} cm`, `${cutM} m ${cutCm} cm = ${cutM * 100} cm + ${cutCm} cm = ${cutAll} cm`]),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${roll * 100} cm − ${cutAll} cm = **${rest} cm**`], columnSub(roll * 100, cutAll)),
        ],
      };
    },
  },
  {
    id: "radtour",
    make: (rng) => {
      const tour = randInt(rng, 8, 25);
      const doneKm = randInt(rng, 2, tour - 2);
      const doneM = 50 * randInt(rng, 1, 19);
      const done = doneKm * 1000 + doneM;
      const rest = tour * 1000 - done;
      return {
        intro: `Eure Radtour durch die Lüneburger Heide ist ${tour} km lang. Bis zur Pause seid ihr ${doneKm} km ${doneM} m gefahren.`,
        instruction: "Wie weit müsst ihr noch fahren?",
        parts: ["Es sind noch ", numW(rest, { unit: "m", mistakes: [
          mk((tour - doneKm) * 1000 + doneM, `Die ${doneM} m musst du auch abziehen.`, `Du hast die Kilometer richtig abgezogen, die ${doneM} m aber dazugezählt. Gefahren seid ihr ${doneKm} km und ${doneM} m – beides muss weg.`,
            { tag: "m dazugezählt", rule: SAME_UNIT, next: "Rechne alles in m um und subtrahiere.", row: 1, short: `Die ${doneM} m müssen auch weg.` }),
          mk(tour * 1000 - doneM, `Du musst auch die ${doneKm} km abziehen.`, `Du hast nur die ${doneM} m abgezogen. Gefahren seid ihr aber ${doneKm} km und ${doneM} m.`,
            { tag: "km vergessen", rule: SAME_UNIT, next: "Rechne beides zusammen in m um.", row: 0, short: `Abziehen: ${fmt(done)} m, nicht nur ${doneM} m.` }),
          ...atRow(1, subMistakes(tour * 1000, done, "m", { big: "km", f: 1000 })),
        ] }), "."],
        hint: `Rechne ${tour} km und ${doneKm} km ${doneM} m in m um. Dann subtrahiere.`,
        retry: `${tour} km = ${fmt(tour * 1000)} m. Ziehe dann ${doneKm} km ${doneM} m in m ab.`,
        explanation: `${tour} km = ${fmt(tour * 1000)} m; ${doneKm} km ${doneM} m = ${fmt(done)} m; ${fmt(tour * 1000)} m − ${fmt(done)} m = ${fmt(rest)} m`,
        worked: [
          WC("In m umrechnen", "Beide Strecken in m (1 km = 1000 m).", [`${tour} km = ${fmt(tour * 1000)} m`, `${doneKm} km ${doneM} m = ${fmt(doneKm * 1000)} m + ${doneM} m = ${fmt(done)} m`]),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(tour * 1000)} m − ${fmt(done)} m = **${fmt(rest)} m**`], columnSub(tour * 1000, done)),
        ],
      };
    },
  },
  {
    id: "filmabend",
    make: (rng) => {
      const filmMin = 5 * randInt(rng, 3, 11); // 1 h 15 min … 1 h 55 min
      const extra = 5 * randInt(rng, 2, 8);
      const total = 60 + filmMin + extra;
      return {
        intro: `Beim Filmabend dauert der Film 1 h ${filmMin} min. Danach schaut ihr noch ${extra} min lang, wie der Film gedreht wurde.`,
        instruction: "Wie viele Minuten schaut ihr insgesamt?",
        parts: ["Insgesamt: ", numW(total, { unit: "min", mistakes: [
          hundredMistake(100 + filmMin + extra, U.h, U.min),
          mk(filmMin + extra, "Die 1 h fehlt noch.", `Du hast nur die Minuten addiert. Der Film dauert aber 1 h und ${filmMin} min – die ganze Stunde gehört auch dazu.`,
            { tag: "Stunde vergessen", rule: SAME_UNIT, next: "Rechne die Stunde in Minuten um und zähle sie dazu.", row: 0, short: "Die 1 h (60 min) fehlt." }),
          forgotMistake(1 + filmMin + extra, `1 h ${filmMin} min`, `${extra} min`),
          ...atRow(1, addMistakes(60 + filmMin, extra, "min")),
          mk(60 + filmMin, "Du hast nur den Film umgerechnet.", "Das Umrechnen der Filmlänge in Minuten stimmt.",
            { tag: "Rest vergessen", next: `Danach schaut ihr noch ${extra} min weiter – zähle sie dazu.`, row: 1, short: `Hier fehlen noch ${extra} min.` }),
        ] })],
        hint: `Wie viele Minuten sind 1 h ${filmMin} min?`,
        retry: `1 h ${filmMin} min = ${60 + filmMin} min. Zähle dann ${extra} min dazu.`,
        explanation: `1 h ${filmMin} min = ${60 + filmMin} min; ${60 + filmMin} min + ${extra} min = ${total} min`,
        worked: [
          WC("In min umrechnen", "Die Filmlänge ganz in Minuten: 1 h = 60 min.", [`1 h ${filmMin} min = 60 min + ${filmMin} min = ${60 + filmMin} min`]),
          WC("Addieren", "Jetzt haben beide Zeiten dieselbe Einheit.", [`${60 + filmMin} min + ${extra} min = **${total} min**`]),
        ],
      };
    },
  },
  {
    id: "hundefutter",
    make: (rng) => {
      const sack = randInt(rng, 2, 5);
      const usedKg = randInt(rng, 1, sack - 1);
      const usedG = 50 * randInt(rng, 1, 19);
      const used = usedKg * 1000 + usedG;
      const rest = sack * 1000 - used;
      return {
        intro: `Ein Sack Hundefutter wiegt ${sack} kg. In einer Woche frisst euer Hund ${usedKg} kg ${usedG} g davon.`,
        instruction: "Wie viel Futter ist noch im Sack?",
        parts: ["Im Sack sind noch ", numW(rest, { unit: "g", mistakes: [
          mk(sack * 1000 - usedG, `Du musst auch die ${usedKg} kg abziehen.`, `Du hast nur die ${usedG} g abgezogen. Der Hund frisst aber ${usedKg} kg und ${usedG} g.`,
            { tag: "kg vergessen", rule: SAME_UNIT, next: "Rechne beides zusammen in g um und ziehe es ab.", row: 0, short: `Abziehen: ${fmt(used)} g, nicht nur ${usedG} g.` }),
          mk((sack - usedKg) * 1000 + usedG, `Die ${usedG} g werden abgezogen, nicht dazugezählt.`, `Du hast die Kilogramm richtig abgezogen, die ${usedG} g aber dazugezählt. Der Hund frisst ${usedKg} kg ${usedG} g – beides kommt weg.`,
            { tag: "g dazugezählt", rule: SAME_UNIT, next: "Rechne alles in g um und subtrahiere.", row: 1, short: `Die ${usedG} g müssen auch weg.` }),
          ...atRow(1, subMistakes(sack * 1000, used, "g", { big: "kg", f: 1000 })),
        ] }), "."],
        hint: `Rechne ${sack} kg und ${usedKg} kg ${usedG} g in g um. Dann subtrahiere.`,
        retry: `${sack} kg = ${fmt(sack * 1000)} g. Ziehe dann das Futter ab, das der Hund gefressen hat.`,
        explanation: `${sack} kg = ${fmt(sack * 1000)} g; ${usedKg} kg ${usedG} g = ${fmt(used)} g; ${fmt(sack * 1000)} g − ${fmt(used)} g = ${fmt(rest)} g`,
        worked: [
          WC("In g umrechnen", "Beide Gewichte in g (1 kg = 1000 g).", [`${sack} kg = ${fmt(sack * 1000)} g`, `${usedKg} kg ${usedG} g = ${fmt(usedKg * 1000)} g + ${usedG} g = ${fmt(used)} g`]),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(sack * 1000)} g − ${fmt(used)} g = **${fmt(rest)} g**`], columnSub(sack * 1000, used)),
        ],
      };
    },
  },
  {
    id: "kuchen",
    make: (rng) => {
      const flour = 50 * randInt(rng, 4, 10);
      const sugar = 100 * randInt(rng, 1, 3);
      const sugarText = q(sugar * G, U.kg);
      return {
        intro: `Für einen Kuchen wiegst du ${flour} g Mehl und ${sugarText} Zucker ab.`,
        instruction: "Wie viel wiegen Mehl und Zucker zusammen?",
        parts: ["Zusammen: ", numW(flour + sugar, { unit: "g", mistakes: [
          mk(flour + sugar / 100, `${sugarText} sind nicht ${sugar / 100} g. Rechne die Kommazahl richtig um.`, misreadWhy(sugar * G, U.kg, U.g), misreadDetail(sugar * G, U.kg, U.g)),
          wrongFactorMistake(flour + sugar / 10, `${sugarText} sind nicht ${sugar / 10} g.`, "Du hast nur mit 100 statt mit 1000 gerechnet. Es gilt 1 kg = 1000 g.",
            `Trage ${sugarText} in die Einheitentafel ein und fülle bis zur Spalte g mit Nullen auf.`, `${sugarText} = ${sugar} g.`),
          mk(flour + sugar * 10, `${sugarText} sind weniger als 1 kg.`, `${sugarText} ist weniger als 1 kg, also weniger als 1000 g. Du hast eine Null zu viel angehängt.`,
            { tag: "Null zu viel", rule: "Jede Ziffer hinter dem Komma hat ihre eigene Spalte in der Einheitentafel.", next: `Trage ${sugarText} in die Einheitentafel ein.`, row: 0, short: `${sugarText} = ${sugar} g.` }),
          ...atRow(1, addMistakes(flour, sugar, "g")),
          mk(sugar, "Du hast nur umgerechnet. Addiere noch das Mehl.", "Das Umrechnen des Zuckers in g stimmt.",
            { tag: "Mehl vergessen", next: "Denk auch an das Mehl.", row: 1, short: `Hier fehlen noch ${flour} g Mehl.` }),
        ] })],
        hint: `Rechne ${sugarText} in g um. Dann addiere ${flour} g.`,
        retry: `${sugarText} = ${sugar} g. Zähle dann ${flour} g Mehl dazu.`,
        explanation: `${sugarText} = ${sugar} g; ${flour} g + ${sugar} g = ${flour + sugar} g`,
        worked: [
          WC("In g umrechnen", "Die Ziffern hinter dem Komma sind Zehntel und Hundertstel kg.", ["1 kg = 1000 g", `${sugarText} = ${sugar} g`], ...showIf(tafelShow(sugar * G, U.g, U.kg))),
          WC("Addieren", "Jetzt haben beide dieselbe Einheit.", [`${flour} g + ${sugar} g = **${flour + sugar} g**`]),
        ],
      };
    },
  },
  {
    id: "schwimmen",
    make: (rng) => {
      const goal = pick(rng, [1, 1, 2]);
      const done = 50 * randInt(rng, 3, goal * 20 - 3);
      return {
        intro: `Beim Schwimmtraining sollst du heute ${goal} km schwimmen. ${fmt(done)} m hast du schon geschafft.`,
        instruction: "Wie viele Meter musst du noch schwimmen?",
        parts: ["Noch ", numW(goal * 1000 - done, { unit: "m", mistakes: [
          wrongFactorMistake(goal * 100 - done, "1 km sind 1000 m, nicht 100 m.", `Du hast ${goal} km wie ${goal * 100} m gerechnet. Es gilt aber 1 km = 1000 m.`,
            "Rechne das Ziel neu in m um und ziehe dann ab.", `${goal} km = ${fmt(goal * 1000)} m.`),
          mk(done, "Das hast du schon geschafft.", `${fmt(done)} m hast du schon geschwommen. Gefragt ist, wie viel noch fehlt.`,
            { tag: "Teil statt Rest", rule: "Rest = Ziel minus Geschafftes.", next: "Gefragt ist, was bis zum Ziel noch fehlt.", row: 1, short: "Das ist die Strecke, die schon geschafft ist." }),
          ...(done % 100 !== 0 ? [
            mk(Math.ceil(done / 100) * 100 - done, "Du hast nur bis zum nächsten Hunderter ergänzt.", `Beim Ergänzen kommst du von ${fmt(done)} m erst zum nächsten Hunderter.`,
              { tag: "halb ergänzt", next: "Zähle von dort bis zum Ziel weiter und addiere beide Stücke.", row: 1, short: "Das ist nur das Stück bis zum nächsten Hunderter." }),
            mk(goal * 1000 - Math.ceil(done / 100) * 100, "Beim Ergänzen fehlt ein Stück.", "Du hast vom nächsten Hunderter bis zum Ziel gezählt.",
              { tag: "halb ergänzt", next: `Das Stück von ${fmt(done)} m bis zu diesem Hunderter fehlt noch – addiere es.`, row: 1, short: "Das Stück bis zum nächsten Hunderter fehlt." }),
          ] : []),
          ...atRow(1, subMistakes(goal * 1000, done, "m", { big: "km", f: 1000 })),
        ] })],
        hint: `Wie viele Meter sind ${goal} km?`,
        retry: `${goal} km = ${fmt(goal * 1000)} m. Ziehe dann ${fmt(done)} m ab.`,
        explanation: `${goal} km = ${fmt(goal * 1000)} m; ${fmt(goal * 1000)} m − ${fmt(done)} m = ${fmt(goal * 1000 - done)} m`,
        worked: [
          WC("In m umrechnen", "Das Ziel in Metern: 1 km = 1000 m.", [`${goal} km = ${fmt(goal * 1000)} m`]),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(goal * 1000)} m − ${fmt(done)} m = **${fmt(goal * 1000 - done)} m**`], columnSub(goal * 1000, done)),
        ],
      };
    },
  },
];

const groesseRechnen: BlockDef = {
  id: "groesse-rechnen",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 1) {
      // Nachbareinheiten, Addition, Ergebnis in der kleineren Einheit – erst umrechnen, dann rechnen
      const [big, small] = pick(rng, RECHNEN_ADD);
      const f = factor(big, small);
      const a = randInt(rng, 1, big === U.km || big === U.t || big === U.h ? 4 : 9);
      const b = addPart(rng, f);
      const total = a * f + b;
      const bigFirst = rng() < 0.6;
      const line = convertLine(big, small);
      const mistakes: Mistake[] = [forgotMistake(a + b, `${fmt(a)} ${big.sym}`, `${fmt(b)} ${small.sym}`)];
      if (big.qty === "zeit") mistakes.push(hundredMistake(a * 100 + b, big, small, 1));
      else for (const x of [10, 100, 1000].filter((item) => item !== f)) mistakes.push(wrongFactorMistake(a * x + b, `${fmt(a)} ${big.sym} sind nicht ${fmt(a * x)} ${small.sym}.`,
        `Beim Umrechnen hast du mit ${fmt(x)} malgenommen. Es gilt aber ${line}.`,
        `Rechne ${fmt(a)} ${big.sym} neu in ${small.sym} um und addiere dann ${fmt(b)} ${small.sym}.`, `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}.`, 1));
      mistakes.push(mk(a * f, `Die größere Größe ist schon in ${small.sym} umgerechnet.`, `Die kleinere Größe ${fmt(b)} ${small.sym} fehlt noch in der Summe.`,
        { tag: "kleinere Größe nicht addiert", rule: "Summe = umgerechnete größere Größe + kleinere Größe.", next: `Addiere ${fmt(b)} ${small.sym} zur umgerechneten größeren Größe.`, row: 0, short: "Die kleinere Größe fehlt noch." }));
      mistakes.push(...atRow(2, addMistakes(a * f, b, small.sym)));
      mistakes.push(mk(b, `Die ganzen ${big.sym} fehlen noch.`, `Du hast nur die ${fmt(b)} ${small.sym} hingeschrieben. Die ${fmt(a)} ${big.sym} gehören auch dazu.`,
        { tag: `${big.sym} vergessen`, next: `Rechne die ${fmt(a)} ${big.sym} in ${small.sym} um und addiere.`, row: 2, short: `Die ${fmt(a)} ${big.sym} (${fmt(a * f)} ${small.sym}) fehlen.` }));
      const totalMistakes = protectMistakesFromPeer(mistakes, [[a * f, small]], {
        message: "Prüfe die Summe in der gemeinsamen Einheit.",
        why: "Beide Größen müssen in derselben Einheit stehen, bevor du sie addierst.",
        rule: "Summe = umgerechnete größere Größe + kleinere Größe.",
        next: `Wandle beide Größen in ${small.sym} um und bilde dann die Summe.`,
        short: "Erst umrechnen, dann addieren.",
      }, 0);
      const conv = numW(a * f, { unit: small.sym, mistakes: convMistakesW(a, big, small, "down", { dir: 1, factor: 1, calc: 1 }) });
      const content = bigFirst
        ? text(`${fmt(a)} ${big.sym} + ${fmt(b)} ${small.sym} = `, conv, ` + ${fmt(b)} ${small.sym} = `, numW(total, { unit: small.sym, mistakes: totalMistakes }))
        : text(`${fmt(b)} ${small.sym} + ${fmt(a)} ${big.sym} = ${fmt(b)} ${small.sym} + `, conv, " = ", numW(total, { unit: small.sym, mistakes: totalMistakes }));
      return {
        steps: [{
          instruction: `Rechne in ${small.sym}. Rechne zuerst um, dann addiere.`,
          content: [content],
          hint: `Wie viele ${small.sym} sind ${fmt(a)} ${big.sym}? Erst wenn beide Größen in ${small.sym} sind, darfst du addieren.`,
          hintRetry: a === 1 ? undefined : `1 ${big.sym} = ${fmt(f)} ${small.sym}. Rechne ${fmt(a)} ${big.sym} mit ${fmt(f)} mal.`,
          explanation: `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}; ${fmt(a * f)} ${small.sym} + ${fmt(b)} ${small.sym} = ${fmt(total)} ${small.sym}`,
          worked: [
            WC("Gleiche Einheit", "Addieren geht nur mit derselben Einheit. Wandle beide Größen zuerst in dieselbe Einheit um.", ["Erst umrechnen, dann addieren."]),
            WC("Umrechnen", "In die kleinere Einheit: mal die Umrechnungszahl.", [`${fmt(a)} ${big.sym} · ${fmt(f)} = ${fmt(a * f)} ${small.sym}`, `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}`]),
            WC("Addieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(a * f)} ${small.sym} + ${fmt(b)} ${small.sym} = **${fmt(total)} ${small.sym}**`]),
          ],
        }],
      };
    }
    if (level === 2) {
      const kind = pick(rng, ["zeit", "zeit", "plain", "komma", "komma"]);
      let big: Unit;
      let small: Unit;
      let v1: number; // Minuend in kleinster Einheit
      let b: number; // Subtrahend in small
      const mistakes: Mistake[] = [];
      if (kind === "zeit") {
        [big, small] = pick(rng, RECHNEN_SUB_TIME);
        const f = factor(big, small);
        const a = randInt(rng, 1, big === U.d ? 2 : 3);
        b = f === 24 ? randInt(rng, 1, a * 24 - 1) : big === U.h ? 5 * randInt(rng, 1, a * 12 - 1) : randInt(rng, 5, a * 60 - 3);
        if (b % f === 0) b += big === U.h ? 5 : 1;
        v1 = a * big.f;
        if (a * 100 - b > 0) mistakes.push(hundredMistake(a * 100 - b, big, small, 1));
        if (big === U.d && a * 60 - b > 0) mistakes.push(mk(a * 60 - b, "Ein Tag hat 24 h, nicht 60 h.", "60 gehört zu Stunde und Minute. Ein Tag hat aber 24 Stunden.",
          { tag: "Tag mit 60", rule: "1 d = 24 h.", next: `Rechne ${a} d neu in h um und ziehe dann ${b} h ab.`, row: 1, short: `${a} d = ${a * 24} h, nicht ${a * 60} h.` }));
      } else if (kind === "plain") {
        [big, small] = pick(rng, RECHNEN_SUB);
        const f = factor(big, small);
        const a = randInt(rng, 2, 9);
        b = f === 10 ? randInt(rng, 3, a * 10 - 1) : f === 100 ? randInt(rng, 5, a * 100 - 1) : pick(rng, [50 * randInt(rng, 1, a * 20 - 1), randInt(rng, 101, 999)]);
        v1 = a * big.f;
        for (const x of [10, 100, 1000].filter((x) => x !== f)) if (a * x - b > 0) mistakes.push(wrongFactorMistake(a * x - b, `${convertLine(big, small)} – nicht ${fmt(x)}.`,
          `Du hast ${fmt(a)} ${big.sym} wie ${fmt(a * x)} ${small.sym} gerechnet. Es gilt aber ${convertLine(big, small)}.`,
          `Rechne ${fmt(a)} ${big.sym} neu in ${small.sym} um und ziehe dann ${fmt(b)} ${small.sym} ab.`, `${fmt(a)} ${big.sym} = ${fmt(a * f)} ${small.sym}.`, 1));
      } else {
        [big, small] = pick(rng, RECHNEN_COMMA);
        const f = factor(big, small);
        const a = randInt(rng, 1, 9);
        const frac = f === 100 ? pick(rng, [10 * randInt(rng, 1, 9), randInt(rng, 11, 99)]) : pick(rng, [100 * randInt(rng, 1, 9), 10 * randInt(rng, 11, 99)]);
        v1 = a * big.f + frac * small.f;
        const total1 = v1 / small.f;
        b = f === 100 ? randInt(rng, 5, Math.min(total1 - 1, 180)) : pick(rng, [50 * randInt(rng, 1, Math.floor((total1 - 1) / 50)), randInt(rng, 101, Math.min(total1 - 1, 999))]);
        const misread = misreadComma(v1, big, small);
        if (misread !== total1 && misread - b > 0) mistakes.push(mk(misread - b, `${q(v1, big)} sind ${mixed(v1, big, small)}. Rechne die Kommazahl richtig um.`, misreadWhy(v1, big, small), misreadDetail(v1, big, small, 1)));
        if (a * f - b > 0) mistakes.push(mk(a * f - b, "Die Stellen hinter dem Komma fehlen.", `Du hast nur die Zahl vor dem Komma umgerechnet. Die Ziffern hinter dem Komma gehören auch dazu: ${q(v1, big)} ist mehr als ${fmt(a)} ${big.sym}.`,
          { tag: "Komma weggelassen", rule: "Jede Ziffer hinter dem Komma hat ihre eigene Spalte in der Einheitentafel.", next: `Rechne die ganze Kommazahl in ${small.sym} um.`, row: 1, short: `${q(v1, big)} = ${q(v1, small)}.` }));
        mistakes.push(mk(total1 / 10 - b, "Beim Umrechnen ist eine Null verloren gegangen.", `Beim Umrechnen von ${q(v1, big)} fehlt eine Null.`,
          { tag: "Null verloren", rule: "Jede Ziffer hinter dem Komma hat ihre eigene Spalte in der Einheitentafel.",
            next: `Trage ${q(v1, big)} in die Einheitentafel ein und fülle bis zur Spalte ${small.sym} mit Nullen auf. Ziehe erst dann ${fmt(b)} ${small.sym} ab.`, row: 1, short: `${q(v1, big)} = ${q(v1, small)}.` }));
      }
      const minuend = v1 / small.f;
      const result = minuend - b;
      const aNum = v1 / big.f;
      if (kind !== "zeit") mistakes.push(mk(minuend * 10 - b, "Beim Umrechnen ist eine Null zu viel dazugekommen.",
        `Du hast ${q(v1, big)} mit einer Null zu viel in ${small.sym} umgerechnet.`,
        { tag: "Null zu viel", rule: `${convertLine(big, small)}.`, next: "Rechne neu um und ziehe dann ab.", row: 1, short: `${q(v1, big)} = ${q(v1, small)}.` }));
      if (Math.abs(aNum - b) > 0) mistakes.push(forgotMistake(Math.abs(aNum - b), q(v1, big), `${fmt(b)} ${small.sym}`));
      mistakes.push(mk(minuend, "Du hast nur umgerechnet. Ziehe noch ab.", "Das Umrechnen stimmt.",
        { tag: "nicht abgezogen", next: "Ziehe jetzt noch den zweiten Wert ab.", row: 2, short: `Hier fehlt noch − ${fmt(b)} ${small.sym}.` }));
      mistakes.push(...atRow(2, subMistakes(minuend, b, small.sym, kind === "plain" ? { big: big.sym, f: factor(big, small) } : undefined)));
      const line = convertLine(big, small);
      return {
        steps: [{
          instruction: `Rechne in ${small.sym}.`,
          content: [text(`${q(v1, big)} − ${fmt(b)} ${small.sym} = `, numW(result, { unit: small.sym, mistakes }))],
          hint: kind === "zeit"
            ? `Rechne zuerst in ${small.sym} um. Achtung: ${big === U.d ? "Ein Tag hat 24 Stunden" : big === U.h ? "Eine Stunde hat 60 Minuten" : "Eine Minute hat 60 Sekunden"}.`
            : `Rechne ${q(v1, big)} zuerst in ${small.sym} um. Dann subtrahiere.`,
          hintRetry: `${q(v1, big)} = ${fmt(minuend)} ${small.sym}. Ziehe dann ${fmt(b)} ${small.sym} ab.`,
          explanation: `${q(v1, big)} = ${fmt(minuend)} ${small.sym}; ${fmt(minuend)} ${small.sym} − ${fmt(b)} ${small.sym} = ${fmt(result)} ${small.sym}`,
          worked: [
            W("Gleiche Einheit", `Subtrahieren geht nur mit derselben Einheit. Rechne ${q(v1, big)} in ${small.sym} um.`),
            kind === "komma"
              ? WC("Umrechnen", "Trage die Kommazahl in die Einheitentafel ein.", commaCalc(v1, big, small), ...showIf(tafelShow(v1, small, big)))
              : WC("Umrechnen", `${line}: mal ${fmt(factor(big, small))}.`, [`${fmt(v1 / big.f)} ${big.sym} · ${fmt(factor(big, small))} = ${fmt(minuend)} ${small.sym}`, `${q(v1, big)} = ${fmt(minuend)} ${small.sym}`]),
            WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(minuend)} ${small.sym} − ${fmt(b)} ${small.sym} = **${fmt(result)} ${small.sym}**`], ...(minuend >= 100 && kind !== "komma" ? [columnSub(minuend, b)] : [])),
          ],
        }],
      };
    }
    // Stufe 3: über mehrere Einheiten oder kurze Sachaufgabe
    if (rng() < 0.6) {
      const task = pick(rng, SACH_RECHNEN);
      const made = task.make(rng);
      return {
        context: "sachaufgabe: " + task.id,
        intro: [text(made.intro)],
        steps: [{ instruction: made.instruction, content: [text(...made.parts)], hint: made.hint, hintRetry: made.retry, explanation: made.explanation, worked: made.worked }],
      };
    }
    const kind = pick(rng, ["t-g", "km-m-cm", "h-min-s", "m-mm"]);
    if (kind === "t-g") {
      const a = randInt(rng, 2, 40);
      const bKg = randInt(rng, 101, 999);
      const result = a * 1000 - bKg;
      return {
        steps: [{
          instruction: "Rechne in kg.",
          content: [text(`${fmt(a)} t − ${fmt(bKg * 1000)} g = `, numW(result, { unit: "kg", mistakes: [
            mk(result * 1000, "Das ist das Ergebnis in g. Gefragt ist kg.", "Deine Rechnung stimmt, aber in Gramm. Gefragt ist Kilogramm: 1 kg = 1000 g.",
              { tag: "noch in g", rule: "In die größere Einheit wird die Zahl kleiner: teilen.", next: "Teile noch durch 1000.", row: 2, short: "Das sind Gramm – noch durch 1000 teilen." }),
            mk(a * 1000 - bKg * 1000, "Die Gramm müssen auch in kg umgerechnet werden.", `${fmt(bKg * 1000)} g sind viel weniger als ${fmt(bKg * 1000)} kg.`,
              { tag: "g nicht umgerechnet", rule: SAME_UNIT, next: "Rechne die Gramm in kg um (1000 g = 1 kg), bevor du subtrahierst.", row: 1, short: `${fmt(bKg * 1000)} g = ${fmt(bKg)} kg.` }),
            ...atRow(2, subMistakes(a * 1000, bKg, "kg", { big: "t", f: 1000 })),
          ] }))],
          hint: `Rechne ${a} t in kg um. Und ${fmt(bKg * 1000)} g in kg.`,
          hintRetry: `${fmt(a)} t = ${fmt(a * 1000)} kg. Rechne dann ${fmt(bKg * 1000)} g in kg um.`,
          explanation: `${fmt(a)} t = ${fmt(a * 1000)} kg; ${fmt(bKg * 1000)} g = ${fmt(bKg)} kg; ${fmt(a * 1000)} kg − ${fmt(bKg)} kg = ${fmt(result)} kg`,
          worked: [
            WC("t in kg", "In die kleinere Einheit: mal 1000.", ["1 t = 1000 kg", `${fmt(a)} t = ${fmt(a * 1000)} kg`]),
            WC("g in kg", "In die größere Einheit: durch 1000.", ["1000 g = 1 kg", `${fmt(bKg * 1000)} g = ${fmt(bKg)} kg`]),
            WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(a * 1000)} kg − ${fmt(bKg)} kg = **${fmt(result)} kg**`], columnSub(a * 1000, bKg)),
          ],
        }],
      };
    }
    if (kind === "km-m-cm") {
      const a = randInt(rng, 1, 5);
      const bM = randInt(rng, 101, a * 1000 - 101);
      const bCm = randInt(rng, 5, 95);
      const restCm = a * 100_000 - (bM * 100 + bCm);
      const m = Math.floor(restCm / 100);
      const cm = restCm % 100;
      return {
        steps: [{
          instruction: "Rechne und schreibe das Ergebnis in m und cm.",
          content: [text(`${a} km − ${fmt(bM)} m ${bCm} cm = `,
            numW(m, { unit: "m", avoid: [cm], mistakes: [
              mk(a * 1000 - bM, "Für die cm brauchst du noch 1 m von den Metern.", `${a} km sind glatte Meter ohne Zentimeter. Um die ${bCm} cm abziehen zu können, musst du einen Meter in 100 cm umwandeln.`,
                { tag: "Meter nicht abgegeben", rule: "Wer 1 m in 100 cm umwandelt, hat danach 1 m weniger.", next: "Denk daran: Dann bleibt ein Meter weniger übrig.", row: 0, short: `Ein Meter ging an die cm: ${fmt(a * 1000 - 1)} m − ${fmt(bM)} m.` }),
              mk(digitAbsDiff(a * 1000, bM), "Du hast die kleinere Ziffer von der größeren abgezogen.", `Bei ${fmt(a * 1000)} − ${fmt(bM)} steht oben in manchen Spalten die kleinere Ziffer.`,
                { tag: "umgedreht gerechnet", rule: "Immer von unten nach oben ergänzen – reicht es nicht, gibt es einen Übertrag.", next: "Dort musst du ergänzen und einen Übertrag weitergeben.", row: 1, short: "Oben minus unten, nicht die kleinere von der größeren Ziffer." }),
            ] }), " ",
            numW(cm, { unit: "cm", avoid: [m], mistakes: [
              mk(bCm, "Die Zentimeter werden abgezogen, nicht übernommen.", "Von einem ganzen Meter (1 m = 100 cm) werden die Zentimeter weggenommen.",
                { tag: "übernommen", next: "Rechne 100 cm minus die Zentimeter aus der Aufgabe.", row: 2, short: `100 cm − ${bCm} cm.` }),
              mk(1000 - bCm, "1 m = 100 cm, nicht 1000 cm.", "Du hast den umgewandelten Meter als 1000 cm gerechnet.",
                { tag: "falsche Umrechnungszahl", rule: "1 m = 100 cm.", next: "Ziehe die Zentimeter von 100 cm ab.", row: 2, short: `100 cm − ${bCm} cm, nicht 1000 cm − ${bCm} cm.` }),
            ] }))],
          hint: `Damit du ${bCm} cm abziehen kannst, wird 1 m in 100 cm umgewandelt. Wie viele Meter bleiben dann?`,
          hintRetry: `${a} km = ${fmt(a * 1000)} m. Wandle dann einen Meter in Zentimeter um.`,
          explanation: `${a} km = ${fmt(a * 100_000)} cm; ${fmt(bM)} m ${bCm} cm = ${fmt(bM * 100 + bCm)} cm; ${fmt(a * 100_000)} cm − ${fmt(bM * 100 + bCm)} cm = ${fmt(restCm)} cm = ${fmt(m)} m ${cm} cm`,
          worked: [
            WC("Einen Meter umwandeln", `Damit du ${bCm} cm abziehen kannst, wird ein Meter zu 100 cm.`, [`${a} km = ${fmt(a * 1000)} m`, `= ${fmt(a * 1000 - 1)} m 100 cm`]),
            WC("Meter", "Meter minus Meter.", [`${fmt(a * 1000 - 1)} m − ${fmt(bM)} m = **${fmt(m)} m**`]),
            WC("Zentimeter", "Zentimeter minus Zentimeter.", [`100 cm − ${bCm} cm = **${cm} cm**`]),
          ],
        }],
      };
    }
    if (kind === "h-min-s") {
      const a = randInt(rng, 1, 2);
      const bMin = randInt(rng, 5, a * 60 - 5);
      const bS = 5 * randInt(rng, 1, 11);
      const restS = a * 3600 - (bMin * 60 + bS);
      const min = Math.floor(restS / 60);
      const s = restS % 60;
      return {
        steps: [{
          instruction: "Rechne und schreibe das Ergebnis in min und s.",
          content: [text(`${a} h − ${bMin} min ${bS} s = `,
            numW(min, { unit: "min", avoid: [s], mistakes: [
              mk(a * 60 - bMin, "Für die Sekunden brauchst du noch eine volle Minute.", `Du hast die Minuten stehen lassen. Um Sekunden abzuziehen, musst du eine Minute in Sekunden umwandeln.`,
                { tag: "Minute nicht abgegeben", rule: "Wandle eine Minute in Sekunden um, bevor du die Sekunden abziehst.", next: "Nimm eine Minute als Sekunden und ziehe dann die Sekunden aus der Aufgabe ab.", row: 0, short: "Eine Minute wurde für die Sekunden abgegeben." }),
              mk(a * 100 - bMin, "Bei der Zeit ist der Umrechnungsfaktor nicht 100.", `Du hast die Stunden mit 100 in Minuten umgerechnet. Verwende den passenden Zeitfaktor.`,
                { tag: "mit 100 gerechnet", rule: "Bei Stunden und Minuten gilt ein Zeitfaktor, kein Längenfaktor.", next: "Rechne die Stunden mit der passenden Zeit-Umrechnungszahl neu in Minuten um. Denk daran: Eine Minute wird für die Sekunden gebraucht.", row: 0, short: `${a} h = ${a * 60} min, nicht ${a * 100} min.` }),
              mk(a * 100 - bMin - 1, "Bei der Zeit ist der Umrechnungsfaktor nicht 100.", `Du hast die Stunden mit 100 in Minuten umgerechnet. Verwende den passenden Zeitfaktor.`,
                { tag: "mit 100 gerechnet", rule: "Bei Stunden und Minuten gilt ein Zeitfaktor, kein Längenfaktor.", next: `Rechne ${a} h mit der passenden Zeit-Umrechnungszahl neu in Minuten um.`, row: 0, short: `${a} h = ${a * 60} min, nicht ${a * 100} min.` }),
            ] }), " ",
            numW(s, { unit: "s", mistakes: [
              mk(100 - bS, "Eine Minute hat 60 s, nicht 100 s.", "Du hast die umgewandelte Minute wie 100 s gerechnet. Es gilt aber 1 min = 60 s.",
                { tag: "mit 100 gerechnet", rule: "1 min = 60 s.", next: "Ziehe die Sekunden von 60 s ab.", row: 2, short: `60 s − ${bS} s, nicht 100 s − ${bS} s.` }),
              mk(bS, "Die Sekunden werden abgezogen, nicht übernommen.", "Von einer ganzen Minute (1 min = 60 s) werden die Sekunden weggenommen.",
                { tag: "übernommen", next: "Rechne 60 s minus die Sekunden aus der Aufgabe.", row: 2, short: `60 s − ${bS} s.` }),
            ] }))],
          hint: `Damit du ${bS} s abziehen kannst, wird 1 min zu 60 s. Wie viele Minuten hat ${a} h?`,
          hintRetry: `${a} h = ${a * 60} min = ${a * 60 - 1} min 60 s. Ziehe dann ${bMin} min ${bS} s ab.`,
          explanation: `${a} h = ${a * 60} min = ${a * 60 - 1} min 60 s; ${a * 60 - 1} min 60 s − ${bMin} min ${bS} s = ${min} min ${s} s`,
          worked: [
            WC("Eine Minute umwandeln", `Damit du ${bS} s abziehen kannst, wird eine Minute zu 60 s.`, [`${a} h = ${a * 60} min`, `= ${a * 60 - 1} min 60 s`]),
            WC("Minuten", "Minuten minus Minuten.", [`${a * 60 - 1} min − ${bMin} min = **${min} min**`]),
            WC("Sekunden", "Sekunden minus Sekunden.", [`60 s − ${bS} s = **${s} s**`]),
          ],
        }],
      };
    }
    const a = randInt(rng, 1, 5);
    const b = randInt(rng, 12, 999);
    const mmWhy = "Von m nach mm sind es drei Schritte in der Einheitentafel (m → dm → cm → mm), also dreimal mal 10.";
    return {
      steps: [{
        instruction: "Rechne in mm.",
        content: [text(`${a} m − ${b} mm = `, numW(a * 1000 - b, { unit: "mm", mistakes: [
          wrongFactorMistake(a * 100 - b, "1 m = 1000 mm, nicht 100 mm.", mmWhy, `Rechne ${a} m neu in mm um und ziehe dann ${b} mm ab.`, `${a} m = ${fmt(a * 1000)} mm.`),
          wrongFactorMistake(a * 10 - b, "1 m = 1000 mm, nicht 10 mm.", mmWhy, `Rechne ${a} m neu in mm um und ziehe dann ${b} mm ab.`, `${a} m = ${fmt(a * 1000)} mm.`),
          ...atRow(1, subMistakes(a * 1000, b, "mm", { big: "m", f: 1000 })),
        ] }))],
        hint: `${a} m bis mm: Geh über dm und cm. Bei jedem Schritt nimmst du mal 10.`,
        hintRetry: `${a} m = ${fmt(a * 1000)} mm. Ziehe dann ${b} mm ab.`,
        explanation: `${a} m = ${fmt(a * 1000)} mm; ${fmt(a * 1000)} mm − ${b} mm = ${fmt(a * 1000 - b)} mm`,
        worked: [
          WC("In mm umrechnen", "m → dm → cm → mm: drei Schritte, jeweils mal 10.", ["1 m = 1000 mm", `${a} m = ${fmt(a * 1000)} mm`], ...showIf(tafelShow(a * 1000, U.mm))),
          WC("Subtrahieren", "Jetzt haben beide dieselbe Einheit.", [`${fmt(a * 1000)} mm − ${b} mm = **${fmt(a * 1000 - b)} mm**`], columnSub(a * 1000, b)),
        ],
      }],
    };
  },
};

export const groessenBlocks: BlockDef[] = [
  groesseEinheitZuordnen,
  groesseEinheitPassend,
  groesseSchaetzenAnker,
  groesseGegenstandZuordnen,
  groesseSchaetzenHochrechnen,
  groesseSchaetzfehler,
  einheitUmrechnungszahl,
  einheitInKleinere,
  einheitInGroessere,
  einheitMehrschritt,
  einheitGeld,
  einheitZeitBruchteile,
  einheitGemischt,
  einheitVergleichenOrdnen,
  einheitSachkontext,
  groesseRechnen,
];
