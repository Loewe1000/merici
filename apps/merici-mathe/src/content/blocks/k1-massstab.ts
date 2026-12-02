// Kapitel 1.8 Maßstab – einfache Sachaufgaben mit kopfrechenfreundlichen Zahlen.
// Intern wird in mm gerechnet (Bildlänge in mm · Maßstabszahl = wirkliche Länge in mm).

import type { BlockDef, Content, Inline, MapScene, MapSpot, Mistake, Rng, SelectGap, WorkedLine } from "../types";
import { U, capitalize, fmt, pick, randInt, sample, shuffle, sortNode, text } from "./util-k1b";
import { W, WC, mk, numW, selW, showIf, tafelShow, withSortMistakes, type Detail } from "./erkl-k1b";
import { keyless } from "@schule/luecken/src/content/helpers";
import { route, scaleCompare } from "@schule/luecken/src/content/sketchkit";
import type { ScalePicName } from "@schule/luecken/src/content/scalePics";
import type { SketchContent } from "../types";

/** Vermerk in einem eigenen Streifen über der Skizze: die Skizze ist nicht in Kartengröße gezeichnet (Nachmessen ergibt nicht die angegebenen cm) */
/** Bild für Stufe 1 und 2: Plan/Modell/Bild und Wirklichkeit nebeneinander, Pfeil mit der Rechnung – zählt nicht zum Schlüssel */
// measure: "h" = Höhe gefragt (senkrechte Maßlinie), sonst Länge/Breite (waagerecht)
const toRealPic = (where: string, known: string, op: string, big: "left" | "right" = "right", pic?: ScalePicName, measure?: "w" | "h") =>
  keyless(scaleCompare({ left: { title: where, label: known }, right: { title: "in Wirklichkeit", label: "?" }, op, arrow: "right", big, pic, measure }));
const fromRealPic = (where: string, known: string, op: string, big: "left" | "right" = "right", pic?: ScalePicName, measure?: "w" | "h") =>
  keyless(scaleCompare({ left: { title: where, label: "?" }, right: { title: "in Wirklichkeit", label: known }, op, arrow: "left", big, pic, measure }));
/** „… ist 12 cm hoch.“ → Höhe */
const heightIn = (say: (len: string) => string): "w" | "h" => (/\bhoch\b/.test(say("x")) ? "h" : "w");

const skizzeHint = (sk: SketchContent): SketchContent => ({ ...sk, height: sk.height + 0.8, items: [...sk.items, { k: "text", at: [0.1, sk.height + 0.4], text: "Skizze, nicht maßstäblich", place: "e", color: "muted" }] });

// Regeln für die Fehlerkarten (allgemein – sie nennen keine Lösung; numW entfernt eine Regel, die zufällig die Lösung nennt)
const R_SAME = "Vor und hinter dem Doppelpunkt steht dieselbe Einheit.";
const R_SIDES = "Beim Maßstab steht vorne das Bild, hinten die Wirklichkeit.";
const R_TIMES = "Der Maßstab sagt, wie oft etwas größer oder kleiner ist – also mal oder geteilt, nie plus oder minus.";
const R_MUL = "Von Plan, Karte oder Modell in die Wirklichkeit: mal die Maßstabszahl.";
const R_DIV = "Aus der Wirklichkeit auf Plan, Karte oder Modell: in cm umrechnen, dann durch die Maßstabszahl teilen.";
const R_DIV1 = "Aus der Wirklichkeit auf den Plan: durch die Maßstabszahl teilen.";
const R_CM_M = "Von cm in m teilst du durch 100.";
const R_M_KM = "Von m in km teilst du durch 1000.";
const R_CM_KM = "Von cm in km streichst du fünf Nullen: zwei für cm → m und drei für m → km.";
const R_BIGGER = "In die größere Einheit wird die Zahl kleiner: teilen.";
const R_KIND = "Große Zahl hinten (1 : …): Verkleinerung. Große Zahl vorne (… : 1): Vergrößerung.";

/** Tafel von der ersten Ziffer bis zur cm-Spalte (zeigt, wo km und m stehen) */
const cmTafel = (mm: number) => showIf(tafelShow(mm, U.cm));

/** Lösungsweg „Maßstab lesen“: Zeile 0 = Seiten, 1 = gleiche Einheit (Ergebnis in cm), 2 = in Meter bzw. Beispiel */
function readLines(scale: number, where: string, short: string): WorkedLine[] {
  return [
    WC("Maßstab lesen", `Vor dem Doppelpunkt steht die Länge ${where}, dahinter die Länge in Wirklichkeit.`, [scaleText(scale), `${short} : Wirklichkeit`]),
    WC("Gleiche Einheit", "Vor dem Doppelpunkt steht 1 cm. Also sind auch dahinter cm gemeint.", [`1 cm → **${fmt(scale)} cm**`]),
    scale >= 100
      ? WC("In Meter", "100 cm = 1 m: zwei Nullen streichen.", [`${fmt(scale)} cm : 100 = **${fmt(scale / 100)} m**`])
      : WC("Vorstellen", `Alles ist in Wirklichkeit ${fmt(scale)}-mal so lang wie ${where}.`, [`2 cm → 2 · ${fmt(scale)} cm = ${fmt(2 * scale)} cm`]),
  ];
}

/** Lösungsweg „Maßstab lesen“ nur in cm (Stufe 1, keine Umrechnung): Zeile 0 = Seiten, 1 = gleiche Einheit, 2 = Beispiel */
function readLinesCm(scale: number, where: string, short: string): WorkedLine[] {
  return [
    WC("Maßstab lesen", `Vor dem Doppelpunkt steht die Länge ${where}, dahinter die Länge in Wirklichkeit.`, [scaleText(scale), `${short} : Wirklichkeit`]),
    WC("Gleiche Einheit", "Vor dem Doppelpunkt steht 1 cm. Also sind auch dahinter cm gemeint.", [`1 cm → **${fmt(scale)} cm**`]),
    WC("Vorstellen", `Alles ist in Wirklichkeit ${fmt(scale)}-mal so lang wie ${where}.`, [`2 cm → 2 · ${fmt(scale)} cm = ${fmt(2 * scale)} cm`]),
  ];
}

/** Lösungsweg „1 cm auf der Karte in km“: Zeile 0 = Maßstab lesen, 1 = in Meter, 2 = in Kilometer */
function atlasLines(atlasScale: number, k = 1): WorkedLine[] {
  const scale = atlasScale * k;
  return [
    WC("Maßstab lesen", "1 cm auf der Karte sind so viele cm in Wirklichkeit, wie hinter dem Doppelpunkt steht.", k === 1 ? [`1 cm → ${fmt(scale)} cm`] : [`1 cm → ${fmt(atlasScale)} cm`, `${k} cm → ${k} · ${fmt(atlasScale)} cm = ${fmt(scale)} cm`]),
    WC("In Meter", "100 cm = 1 m: zwei Nullen streichen.", [`${fmt(scale)} cm : 100 = ${fmt(scale / 100)} m`]),
    WC("In Kilometer", "1000 m = 1 km: noch drei Nullen streichen.", [`${fmt(scale / 100)} m : 1000 = **${fmt(scale / 100_000)} km**`], ...cmTafel(scale * CM)),
  ];
}

const CM = 10;
const M = 1000;
const KM = 1_000_000;

const scaleText = (n: number) => `1 : ${fmt(n)}`;

const cmText = (mm: number) => `${fmt(mm / CM)} cm`;

/** Orte mit Genus (f = „zur/von der“, sonst „zum/vom“) */
const PLACES: { name: string; f?: true }[] = [
  { name: "Bahnhof" }, { name: "Burg", f: true }, { name: "Hafen" }, { name: "Mühle", f: true }, { name: "Schule", f: true },
  { name: "Rathaus" }, { name: "Waldsee" }, { name: "Aussichtsturm" }, { name: "Freibad" }, { name: "Campingplatz" },
  { name: "Kirche", f: true }, { name: "Jugendherberge", f: true }, { name: "Leuchtturm" }, { name: "Schloss" }, { name: "Flughafen" },
  { name: "Marktplatz" }, { name: "Museum" }, { name: "Stadion" }, { name: "Theater" }, { name: "Berghütte", f: true },
  { name: "Wanderparkplatz" }, { name: "Festung", f: true }, { name: "Krankenhaus" }, { name: "Hallenbad" }, { name: "Zoo" }, { name: "Strand" },
];
type Place = (typeof PLACES)[number];
const von = (p: Place) => (p.f ? "von der " : "vom ") + p.name;
const zu = (p: Place) => (p.f ? "zur " : "zum ") + p.name;
const placesOf = (names: string[]): Place[] => names.map((name) => PLACES.find((place) => place.name === name)!);

const CITY = ["Bahnhof", "Rathaus", "Schule", "Kirche", "Freibad", "Marktplatz", "Museum", "Stadion", "Theater", "Krankenhaus", "Hallenbad", "Zoo"];
const HILLS = ["Burg", "Aussichtsturm", "Jugendherberge", "Campingplatz", "Waldsee", "Mühle", "Berghütte", "Wanderparkplatz", "Bahnhof", "Kirche"];
const COAST = ["Hafen", "Leuchtturm", "Bahnhof", "Campingplatz", "Kirche", "Jugendherberge", "Strand", "Mühle"];

/** Lage der Orte je Landschaft: Hafen und Strand am Ufer, Burg auf dem Hügel, Mühle am Bach, Bahnhof an der Bahn … */
const HILL_SPOTS: Record<string, MapSpot> = { Burg: "gipfel", Aussichtsturm: "gipfel", Berghütte: "gipfel", Waldsee: "see", Mühle: "fluss", Wanderparkplatz: "strasse", Bahnhof: "bahn" };
const COAST_SPOTS: Record<string, MapSpot> = { Hafen: "hafen", Leuchtturm: "ufer", Strand: "ufer", Bahnhof: "bahn" };

/** Karten aus Niedersachsen mit passenden Maßstäben, Landschaft (scene) und Orten, die dort vorkommen können */
const MAPS: { name: string; scales: number[]; places: Place[]; scene: MapScene; spots: Record<string, MapSpot> }[] = [
  { name: "Der Stadtplan von Hannover", scales: [10_000, 20_000, 25_000], places: placesOf(CITY), scene: "stadt", spots: { Bahnhof: "bahn" } },
  { name: "Der Stadtplan von Braunschweig", scales: [10_000, 20_000, 25_000], places: placesOf(CITY), scene: "stadt", spots: { Bahnhof: "bahn" } },
  { name: "Die Wanderkarte vom Harz", scales: [25_000, 50_000], places: placesOf(HILLS), scene: "berg", spots: HILL_SPOTS },
  { name: "Die Radkarte der Lüneburger Heide", scales: [50_000, 100_000], places: placesOf(["Mühle", "Campingplatz", "Bahnhof", "Aussichtsturm", "Kirche", "Jugendherberge", "Waldsee", "Freibad"]), scene: "land", spots: { Bahnhof: "bahn", Waldsee: "see", Aussichtsturm: "gipfel" } },
  { name: "Die Karte der Nordseeküste", scales: [50_000, 100_000, 200_000], places: placesOf(COAST), scene: "kueste", spots: COAST_SPOTS },
  { name: "Die Straßenkarte von Niedersachsen", scales: [200_000, 500_000], places: placesOf(["Bahnhof", "Flughafen", "Hafen", "Burg", "Schloss", "Stadion", "Zoo"]), scene: "land", spots: { Bahnhof: "bahn", Flughafen: "flughafen", Hafen: "fluss", Burg: "gipfel" } },
  { name: "Die Wanderkarte vom Deister", scales: [10_000, 20_000, 25_000, 50_000], places: placesOf(HILLS), scene: "berg", spots: HILL_SPOTS },
  { name: "Die Karte vom Steinhuder Meer", scales: [25_000, 50_000, 100_000], places: placesOf(["Hafen", "Campingplatz", "Strand", "Jugendherberge", "Aussichtsturm", "Festung", "Mühle"]), scene: "see", spots: { Hafen: "hafen", Strand: "ufer", Campingplatz: "ufer", Festung: "insel" } },
  { name: "Die Inselkarte von Norderney", scales: [10_000, 20_000, 25_000], places: placesOf(["Hafen", "Leuchtturm", "Strand", "Campingplatz", "Kirche", "Jugendherberge", "Flughafen", "Mühle"]), scene: "kueste", spots: { Hafen: "hafen", Strand: "ufer", Flughafen: "flughafen" } },
  { name: "Die Wanderkarte vom Solling", scales: [25_000, 50_000, 100_000], places: placesOf(["Aussichtsturm", "Berghütte", "Wanderparkplatz", "Jugendherberge", "Campingplatz", "Waldsee", "Mühle", "Kirche"]), scene: "berg", spots: HILL_SPOTS },
  { name: "Die Radkarte vom Emsland", scales: [50_000, 100_000, 200_000], places: placesOf(["Mühle", "Hafen", "Burg", "Kirche", "Campingplatz", "Bahnhof", "Aussichtsturm", "Schloss"]), scene: "land", spots: { Hafen: "fluss", Bahnhof: "bahn" } },
];
type MapInfo = (typeof MAPS)[number];

function mapFor(rng: Rng, scales: number[]): { scale: number; map: string; places: Place[]; info: MapInfo } {
  const usable = MAPS.filter((item) => item.scales.some((scale) => scales.includes(scale)));
  const map = pick(rng, usable);
  return { scale: pick(rng, map.scales.filter((scale) => scales.includes(scale))), map: map.name, places: map.places, info: map };
}

/** Karten-Darstellung mit passender Landschaft: die Orte liegen dort, wo sie hingehören (Ufer, Hügel, Bahn …) */
const mapNode = (info: MapInfo, scale: number, lengthCm: number, from: Place, to: Place): Content => ({
  t: "map", scaleLabel: scaleText(scale), lengthCm, from: from.name, to: to.name, scene: info.scene,
  ...(info.spots[from.name] ? { fromAt: info.spots[from.name] } : {}),
  ...(info.spots[to.name] ? { toAt: info.spots[to.name] } : {}),
});

const dative = (map: string) => map.replace(/^Der /, "dem ").replace(/^Die /, "der ");

// ---------------------------------------------------------------------------
// massstab-bedeutung

const PLANS: { id: string; name: string; scales: number[] }[] = [
  { id: "bauplan", name: "Der Bauplan eures Hauses", scales: [50, 100] },
  { id: "schule", name: "Der Grundriss der Schule", scales: [200, 500] },
  { id: "gelaende", name: "Der Plan des Schulgeländes", scales: [500, 1000] },
  { id: "sportplatz", name: "Der Lageplan des Sportplatzes", scales: [500, 1000] },
  { id: "schreibtisch", name: "Die Zeichnung des Schreibtischs", scales: [10, 20] },
  { id: "garten", name: "Der Plan des Gartens", scales: [100, 200] },
  { id: "zimmer", name: "Der Grundriss deines Zimmers", scales: [20, 50, 100] },
  { id: "zoo", name: "Der Plan des Zoos", scales: [1000, 2000] },
  { id: "spielplatz", name: "Der Plan des neuen Spielplatzes", scales: [100, 200, 500] },
  { id: "klassenraum", name: "Der Plan eures Klassenraums", scales: [20, 50, 100] },
  { id: "freibad", name: "Der Plan des Freibads", scales: [200, 500, 1000] },
  { id: "fahrrad", name: "Die Zeichnung des Fahrrads", scales: [10, 20] },
  { id: "turnhalle", name: "Der Plan der Turnhalle", scales: [100, 200] },
  { id: "wohnzimmer", name: "Die Zeichnung eures Wohnzimmers", scales: [20, 50, 100] },
  { id: "schulhof", name: "Der Plan des Schulhofs", scales: [200, 500, 1000] },
  { id: "camping", name: "Der Lageplan des Campingplatzes", scales: [500, 1000] },
  { id: "laube", name: "Die Zeichnung der Gartenlaube", scales: [10, 20, 50] },
  { id: "markt", name: "Der Plan des Marktplatzes", scales: [500, 1000] },
  { id: "buecherei", name: "Der Grundriss der Bücherei", scales: [100, 200] },
  { id: "boot", name: "Die Zeichnung des Segelboots", scales: [20, 50] },
  { id: "parkplatz", name: "Der Plan des Parkplatzes", scales: [200, 500] },
  { id: "kleiderschrank", name: "Die Zeichnung des Kleiderschranks", scales: [10, 20] },
  { id: "kita", name: "Der Grundriss der Kita", scales: [50, 100, 200] },
  { id: "aula", name: "Der Grundriss der Aula", scales: [100, 200, 500] },
];

const ATLAS: { id: string; name: string; scale: number }[] = [
  { id: "deutschland", name: "Die Deutschlandkarte im Atlas", scale: 4_000_000 },
  { id: "deutschland2", name: "Die kleine Deutschlandkarte im Atlas", scale: 6_000_000 },
  { id: "niedersachsen", name: "Die Niedersachsenkarte im Atlas", scale: 1_000_000 },
  { id: "niedersachsen2", name: "Die Karte von Niedersachsen an der Klassenwand", scale: 500_000 },
  { id: "norddeutschland", name: "Die Karte von Norddeutschland im Atlas", scale: 2_000_000 },
  { id: "nordsee", name: "Die Karte der Nordsee im Atlas", scale: 3_000_000 },
  { id: "europa", name: "Die Europakarte im Atlas", scale: 10_000_000 },
  { id: "harz", name: "Die Harzkarte im Atlas", scale: 200_000 },
  { id: "afrika", name: "Die Afrikakarte im Atlas", scale: 40_000_000 },
  { id: "welt", name: "Die Weltkarte im Atlas", scale: 50_000_000 },
  { id: "ostsee", name: "Die Karte der Ostsee im Atlas", scale: 5_000_000 },
  { id: "sh", name: "Die Karte von Schleswig-Holstein im Atlas", scale: 800_000 },
  { id: "ruhr", name: "Die Karte des Ruhrgebiets im Atlas", scale: 300_000 },
  { id: "bodensee", name: "Die Karte vom Bodensee im Atlas", scale: 200_000 },
  { id: "frankreich", name: "Die Frankreichkarte im Atlas", scale: 8_000_000 },
  { id: "welt2", name: "Die Weltkarte an der Klassenwand", scale: 30_000_000 },
  { id: "alpen", name: "Die Alpenkarte im Atlas", scale: 2_000_000 },
  { id: "bayern", name: "Die Bayernkarte im Atlas", scale: 1_000_000 },
];

const MAGNIFY: { id: string; what: string; scales: number[] }[] = [
  { id: "ameise", what: "eine Ameise im Biologiebuch", scales: [10, 5, 20] },
  { id: "floh", what: "ein Floh im Biologiebuch", scales: [20, 10, 50] },
  { id: "zelle", what: "eine Pflanzenzelle unter dem Mikroskop", scales: [500, 200, 100] },
  { id: "sandkorn", what: "ein Sandkorn auf einem Foto", scales: [50, 20, 100] },
  { id: "biene", what: "eine Biene auf einem Poster", scales: [5, 10] },
  { id: "schneeflocke", what: "eine Schneeflocke auf einem Foto", scales: [20, 10, 50] },
  { id: "blattlaus", what: "eine Blattlaus im Biologiebuch", scales: [20, 10] },
  { id: "pollen", what: "ein Pollenkorn unter dem Mikroskop", scales: [200, 100, 500] },
  { id: "kaefer", what: "ein Käfer auf einem Poster", scales: [5, 10] },
  { id: "salz", what: "ein Salzkorn auf einem Foto", scales: [50, 20] },
  { id: "haar", what: "ein Haar unter dem Mikroskop", scales: [100, 200, 500] },
  { id: "spinne", what: "eine Spinne im Sachbuch", scales: [5, 10] },
  { id: "bakterie", what: "ein Bakterium unter dem Mikroskop", scales: [1000, 500] },
  { id: "reiskorn", what: "ein Reiskorn auf einem Foto", scales: [5, 10, 20] },
  { id: "schuppe", what: "eine Schmetterlingsschuppe unter dem Mikroskop", scales: [200, 500] },
  { id: "zecke", what: "eine Zecke im Biologiebuch", scales: [10, 20] },
  { id: "muecke", what: "eine Mücke auf einem Poster", scales: [10, 20, 5] },
  { id: "fliege", what: "eine Fliege im Sachbuch", scales: [5, 10, 20] },
];

/** Zeichnungen im verkleinernden Maßstab 1 : n */
const SHRINK: { id: string; what: string; scales: number[] }[] = [
  { id: "zimmer", what: "ein Zimmer", scales: [20, 50, 100] }, { id: "schulhof", what: "der Schulhof", scales: [200, 500, 1000] },
  { id: "auto", what: "ein Auto", scales: [10, 20, 50] }, { id: "baum", what: "ein Baum", scales: [50, 100, 200] },
  { id: "bruecke", what: "eine Brücke", scales: [100, 200, 500] }, { id: "schiff", what: "ein Schiff", scales: [100, 200, 500] },
  { id: "hochhaus", what: "ein Hochhaus", scales: [200, 500, 1000] }, { id: "sportplatz", what: "ein Sportplatz", scales: [500, 1000] },
  { id: "haus", what: "ein Haus", scales: [50, 100, 200] }, { id: "flugzeug", what: "ein Flugzeug", scales: [50, 100, 200] },
  { id: "garten", what: "ein Garten", scales: [100, 200, 500] }, { id: "turm", what: "ein Turm", scales: [200, 500, 1000] },
  { id: "tasse", what: "eine Tasse", scales: [2, 5] }, { id: "buch", what: "ein Buch", scales: [2, 5] },
  { id: "fahrrad", what: "ein Fahrrad", scales: [5, 10, 20] },
];

// Auswahlaufgaben zur Bedeutung des Maßstabs: mehrere Frageformen, Optionen immer gemischt

type MixSpec = { text: string; ok?: boolean; m?: { message: string; why: string } & Detail };

/** Auswahllücke: Optionen zufällig gemischt, Fehlerhinweise wandern mit */
function mixSel(rng: Rng, specs: MixSpec[]): SelectGap {
  const order = shuffle(rng, specs);
  return selW(order.map((item) => item.text), order.findIndex((item) => item.ok), order.flatMap((item, option) => (item.m ? [{ option, ...item.m }] : [])));
}

interface Base { sym: string; f: number }
const BASE_MM: Base = { sym: "mm", f: 1 };
const BASE_CM: Base = { sym: "cm", f: 10 };
const BASE_DM: Base = { sym: "dm", f: 100 };
const LEN_UNITS: Base[] = [BASE_MM, BASE_CM, BASE_DM, { sym: "m", f: 1000 }, { sym: "km", f: 1_000_000 }];

/** wirkliche Länge in cm als Text: km, m oder cm – was ganzzahlig passt */
const realText = (cm: number) => (cm % 100_000 === 0 ? `${fmt(cm / 100_000)} km` : cm % 100 === 0 ? `${fmt(cm / 100)} m` : `${fmt(cm)} cm`);

/** Lösungsweg „Maßstab lesen“ für eine beliebige Bezugseinheit (mm, cm, dm) */
function readLinesBase(scale: number, where: string, short: string, base: Base): WorkedLine[] {
  if (base.f === BASE_CM.f) return readLines(scale, where, short);
  return [
    WC("Maßstab lesen", `Vor dem Doppelpunkt steht die Länge ${where}, dahinter die Länge in Wirklichkeit.`, [scaleText(scale), `${short} : Wirklichkeit`]),
    WC("Gleiche Einheit", `Vor dem Doppelpunkt steht 1 ${base.sym}. Also sind auch dahinter ${base.sym} gemeint.`, [`1 ${base.sym} → **${fmt(scale)} ${base.sym}**`]),
    WC("Vorstellen", `Alles ist in Wirklichkeit ${fmt(scale)}-mal so lang wie ${where}.`, [`2 ${base.sym} → 2 · ${fmt(scale)} ${base.sym} = ${fmt(2 * scale)} ${base.sym}`]),
  ];
}

type Form = "unit" | "meter" | "real" | "satz";

/** Auswahl zur Bedeutung: unit = „1 cm sind … [mm|cm|m|km]“, meter = Werte in m, real = umgekehrt (Länge auf dem Plan), satz = Aussagen */
function meaningChoice(rng: Rng, scale: number, where: string, form: Form, bases: Base[]): { content: Content; explanation: string; worked: WorkedLine[] } {
  const short = where === "auf dem Plan" ? "Plan" : "Karte";
  const intro = `${scaleText(scale)} heißt: `;
  if (form === "unit") {
    // Rang der richtigen Angabe (nach Größe der Einheit) zufällig ziehen: der Rang r braucht r kleinere und 3 − r größere Einheiten
    const feasible = bases.flatMap((candidate) => { const idx = LEN_UNITS.findIndex((unit) => unit.f === candidate.f); return [0, 1, 2, 3].filter((r) => idx >= r && idx <= r + 1).map((r) => ({ candidate, r })); });
    const { candidate: base, r } = pick(rng, feasible);
    const idx = LEN_UNITS.findIndex((unit) => unit.f === base.f);
    const others = [...sample(rng, LEN_UNITS.slice(0, idx), r), ...sample(rng, LEN_UNITS.slice(idx + 1), 3 - r)];
    const specs: MixSpec[] = [
      { text: `${fmt(scale)} ${base.sym}`, ok: true },
      ...others.map((unit) => ({
        text: `${fmt(scale)} ${unit.sym}`,
        m: {
          message: `Nicht ${fmt(scale)} ${unit.sym} – schau genau auf die Einheit.`,
          why: `${fmt(scale)} ${unit.sym} wäre viel zu ${unit.f > base.f ? "lang" : "kurz"}.`,
          tag: "falsche Einheit",
          next: `Stell dir ${fmt(scale)} ${unit.sym} in Wirklichkeit vor. Passt das zu 1 ${base.sym} ${where}?`,
          row: 1,
          short: `Vor dem Doppelpunkt steht ${base.sym} – also auch dahinter ${base.sym}, nicht ${unit.sym}.`,
        },
      })),
    ];
    return {
      content: text(`${intro}1 ${base.sym} ${where} sind in Wirklichkeit `, mixSel(rng, specs), "."),
      explanation: `${scaleText(scale)}: 1 ${base.sym} ${where} ≙ ${fmt(scale)} ${base.sym} in Wirklichkeit.`,
      worked: readLinesBase(scale, where, short, base),
    };
  }
  if (form === "meter") {
    const right = scale / 100;
    const wrongByK: Record<number, MixSpec["m"]> = {
      [-3]: { message: "Das sind schon Kilometer, gefragt sind Meter.", why: "Von cm in m streichst du zwei Nullen, nicht fünf.", tag: "fünf Nullen gestrichen", next: "Streiche bei der Maßstabszahl genau zwei Nullen.", row: 2, short: "Durch 100 teilen, nicht durch 100 000." },
      [-2]: { message: "Von cm in m streichst du zwei Nullen, nicht vier.", why: "Vier Nullen sind zu viele: 100 cm = 1 m heißt zwei Nullen.", tag: "vier Nullen gestrichen", next: "Streiche bei der Maßstabszahl genau zwei Nullen.", row: 2, short: "Durch 100 teilen, nicht durch 10 000." },
      [-1]: { message: "Von cm in m streichst du zwei Nullen, nicht drei.", why: "Drei Nullen streichst du erst von m in km. Von cm in m sind es zwei.", tag: "durch 1000", next: "Streiche bei der Maßstabszahl genau zwei Nullen.", row: 2, short: "Durch 100 teilen, nicht durch 1000." },
      [1]: { message: "Von cm in m streichst du zwei Nullen, nicht eine.", why: "Von cm in m teilst du durch 100, weil 100 cm = 1 m. Bei dieser Option wurde nur durch 10 geteilt.", tag: "nur durch 10", next: "Streiche bei der Maßstabszahl zwei Nullen.", row: 2, short: "Durch 100 teilen, nicht durch 10." },
      [2]: { message: "Das sind noch Zentimeter.", why: "Die Maßstabszahl gibt die Länge in Wirklichkeit in cm an. Hier stehen Meter zur Wahl.", tag: "noch cm", next: "Rechne die Zahl hinter dem Doppelpunkt von cm in m um: 100 cm = 1 m.", row: 2, short: `${fmt(scale)} cm sind noch in m umzurechnen.` },
      [3]: { message: "Falsche Richtung: In Metern wird die Zahl kleiner.", why: "Meter sind größer als Zentimeter – davon braucht man weniger Stück, nicht mehr.", tag: "falsche Richtung", next: "Teile die Maßstabszahl durch 100.", row: 2, short: "Von cm in m wird geteilt." },
    };
    const valid = (k: number) => Math.abs(Math.round(right * 10 ** k * 1000) - right * 10 ** k * 1000) < 1e-6 && right * 10 ** k >= 0.001;
    const lowK = [-3, -2, -1].filter(valid);
    const highK = [1, 2, 3].filter(valid);
    const ranks = [0, 1, 2, 3].filter((r) => r <= lowK.length && 3 - r <= highK.length);
    const r = pick(rng, ranks);
    const ks = [...sample(rng, lowK, r), ...sample(rng, highK, 3 - r)];
    return {
      content: text(`${intro}1 cm ${where} sind in Wirklichkeit `, mixSel(rng, [{ text: `${fmt(right)} m`, ok: true }, ...ks.map((k) => ({ text: `${fmt(right * 10 ** k)} m`, m: wrongByK[k] }))]), "."),
      explanation: `${scaleText(scale)}: 1 cm ${where} ≙ ${fmt(scale)} cm = ${fmt(scale / 100)} m in Wirklichkeit.`,
      worked: readLines(scale, where, short),
    };
  }
  if (form === "real") {
    const k = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 20]);
    const cm = k * scale;
    const mm = 10 * k;
    const units = LEN_UNITS.slice(0, 3).filter((unit) => mm % unit.f === 0);
    const u = pick(rng, units);
    const nn = mm / u.f;
    const pool: { unit: Base; n: number; value: number }[] = [];
    for (const w of LEN_UNITS.slice(0, 4).filter((unit) => unit.f !== u.f)) pool.push({ unit: w, n: nn, value: nn * w.f });
    for (const factorK of [-2, -1, 1, 2]) {
      const other = Math.round(nn * 10 ** factorK * 100) / 100;
      if (other >= 0.01) pool.push({ unit: u, n: other, value: other * u.f });
    }
    const lows = shuffle(rng, pool.filter((item) => item.value < mm));
    const highs = shuffle(rng, pool.filter((item) => item.value > mm));
    const ranks = [0, 1, 2, 3].filter((r) => r <= lows.length && 3 - r <= highs.length);
    const r = pick(rng, ranks);
    const wrongItems = [...lows.slice(0, r), ...highs.slice(0, 3 - r)];
    const right = `${fmt(nn)} ${u.sym}`;
    const specs: MixSpec[] = [
      { text: right, ok: true },
      ...wrongItems.map((item) => ({
        text: `${fmt(item.n)} ${item.unit.sym}`,
        m: {
          message: "Achte auf Zahl und Einheit: Rechne zuerst in cm um und teile dann durch die Maßstabszahl.",
          why: item.value > mm ? "Auf dem Plan ist alles viel kleiner als in Wirklichkeit – diese Länge ist zu groß." : "Diese Länge ist zu klein. Prüfe die Nullen beim Umrechnen und Teilen.",
          tag: item.unit.f === u.f ? "Nullen" : "falsche Einheit",
          next: "Rechne die wirkliche Länge in cm um, teile durch die Maßstabszahl und achte auf die Einheit.",
          row: 2,
          short: `Die Maßstabszahl gilt für cm: ${fmt(cm)} cm : ${fmt(scale)} = ${k} cm.`,
        },
      })),
    ];
    return {
      content: text(`${intro}${realText(cm)} in Wirklichkeit sind ${where} nur `, mixSel(rng, specs), " lang."),
      explanation: `${realText(cm)} = ${fmt(cm)} cm; ${fmt(cm)} cm : ${fmt(scale)} = ${k} cm = ${right} ${where}.`,
      worked: [
        WC("In cm umrechnen", "Der Maßstab rechnet mit cm.", [`${realText(cm)} = ${fmt(cm)} cm`]),
        WC("Maßstab lesen", `${where === "auf dem Plan" ? "Auf dem Plan" : "Auf der Karte"} ist alles ${fmt(scale)}-mal kleiner. Also teilst du.`, [`${fmt(scale)} cm → 1 cm`]),
        WC("Länge im Bild", `Teile durch ${fmt(scale)}.`, [`${fmt(cm)} cm : ${fmt(scale)} = **${k} cm**`, ...(u.sym === "cm" ? [] : [`${k} cm = **${right}**`])]),
      ],
    };
  }
  const base = pick(rng, bases);
  const b = base.sym;
  const specs: MixSpec[] = [
    { text: `1 ${b} ${where} ≙ ${fmt(scale)} ${b} in Wirklichkeit`, ok: true },
    { text: `${fmt(scale)} ${b} ${where} ≙ 1 ${b} in Wirklichkeit`, m: { message: "Vorne steht die Länge im Bild, hinten die Wirklichkeit.", why: "Bei dieser Aussage sind die Seiten des Maßstabs vertauscht.", tag: "Seiten vertauscht", rule: R_SIDES, next: "Was steht vor dem Doppelpunkt: Bild oder Wirklichkeit?", row: 0, short: `Vorne steht das Bild: 1 ${b} ${where}.` } },
    { text: `1 ${b} in Wirklichkeit ≙ ${fmt(scale)} ${b} ${where}`, m: { message: "Das Bild ist kleiner als die Wirklichkeit, nicht größer.", why: "Bei dieser Aussage sind Bild und Wirklichkeit vertauscht: Dann wäre das Bild größer als die Wirklichkeit.", tag: "Seiten vertauscht", rule: R_SIDES, next: "Ist ein Plan oder eine Karte größer oder kleiner als die Wirklichkeit?", row: 0, short: `Bei 1 : ${fmt(scale)} ist das Bild kleiner.` } },
    { text: `1 ${b} ${where} ≙ ${fmt(scale)} ${b === "mm" ? "cm" : "mm"} in Wirklichkeit`, m: { message: "Vor und hinter dem Doppelpunkt steht dieselbe Einheit.", why: "Bei dieser Aussage wechselt die Einheit zwischen Bild und Wirklichkeit.", tag: "falsche Einheit", rule: R_SAME, next: "Vergleiche die Einheiten vor und hinter dem Doppelpunkt.", row: 1, short: `Vor dem Doppelpunkt steht ${b} – also auch dahinter ${b}.` } },
  ];
  return {
    content: text(`Der Maßstab ${scaleText(scale)} bedeutet: `, mixSel(rng, specs), "."),
    explanation: `${scaleText(scale)}: 1 ${b} ${where} ≙ ${fmt(scale)} ${b} in Wirklichkeit.`,
    worked: readLinesBase(scale, where, short, base),
  };
}

const massstabBedeutung: BlockDef = {
  id: "massstab-bedeutung",
  levels: [1, 2, 3],
  generate(level, rng) {
    const hintFor = (scale: number) => `Beim Maßstab 1 : ${fmt(scale)}: Was steht vor dem Doppelpunkt, was dahinter?`;
    if (level === 1) {
      const plan = pick(rng, PLANS);
      const scale = pick(rng, plan.scales);
      const intro = [text(`${plan.name} hat den Maßstab ${scaleText(scale)}.`)];
      const context = "plan: " + plan.id;
      // Stufe 1: nur cm, keine Umrechnung – nur die Maßstabszahl lesen (1 m = 100 cm, „rückwärts“ und Meter-Antworten gibt es erst ab Stufe 2)
      const form = pick(rng, ["kette", "unit", "satz"]);
      if (form === "unit") {
        const wrong = sample(rng, [...(scale % 100 === 0 ? [scale / 100] : []), scale / 10, scale * 10, ...(scale <= 100 ? [scale * 100] : [])], 3);
        const specs: MixSpec[] = [
          { text: `${fmt(scale)} cm`, ok: true },
          ...wrong.map((value) => ({
            text: `${fmt(value)} cm`,
            m: {
              message: "Zähle die Nullen im Maßstab noch einmal genau nach.",
              why: `Hinter dem Doppelpunkt steht ${fmt(scale)}. Das ist schon die Länge in Wirklichkeit in cm – es wird nichts umgerechnet.`,
              tag: value > scale ? "Null zu viel" : "Null fehlt",
              rule: "Hier wird nichts umgerechnet – die Zahl im Maßstab gilt so, wie sie ist.",
              next: "Lies die Zahl hinter dem Doppelpunkt genau ab.",
              row: 1,
              short: `Hinter dem Doppelpunkt steht ${fmt(scale)} – also ${fmt(scale)} cm.`,
            },
          })),
        ];
        return {
          context,
          intro,
          steps: [{
            instruction: "Was bedeutet der Maßstab? Wähle aus.",
            content: [text("1 cm auf dem Plan sind in Wirklichkeit ", mixSel(rng, specs), ".")],
            hint: hintFor(scale),
            explanation: `${scaleText(scale)}: 1 cm auf dem Plan ≙ ${fmt(scale)} cm in Wirklichkeit.`,
            worked: readLinesCm(scale, "auf dem Plan", "Plan"),
          }],
        };
      }
      if (form === "satz") {
        const choice = meaningChoice(rng, scale, "auf dem Plan", "satz", [BASE_CM]);
        return { context, intro, steps: [{ instruction: "Was bedeutet der Maßstab? Wähle aus.", content: [choice.content], hint: hintFor(scale), explanation: choice.explanation, worked: readLinesCm(scale, "auf dem Plan", "Plan") }] };
      }
      const parts: Inline[] = ["1 cm auf dem Plan sind in Wirklichkeit ", numW(scale, { unit: "cm", fallback: [
        mk(scale + 1, "Nicht addieren.", "Der Maßstab sagt nicht, wie viel dazukommt, sondern wie oft alles in Wirklichkeit größer ist.",
          { tag: "addiert", rule: R_TIMES, next: "Überlege: Sagt die Zahl hinter dem Doppelpunkt, wie viel dazukommt – oder wie oft alles größer ist?", row: 1, short: "Nicht plus 1 – die Zahl hinter dem Doppelpunkt gilt so, wie sie ist." }),
        mk(scale - 1, "Nicht den Unterschied nehmen.", "Der Maßstab sagt nicht, wie viel mehr es ist, sondern wie oft alles in Wirklichkeit größer ist.",
          { tag: "Unterschied", rule: R_TIMES, next: "Überlege: Sagt die Zahl hinter dem Doppelpunkt, wie viel mehr es ist – oder wie oft alles größer ist?", row: 1, short: "Nicht minus 1 – die Zahl hinter dem Doppelpunkt gilt so, wie sie ist." }),
      ], mistakes: [
        mk(1, "Das ist die Länge auf dem Plan.", `1 cm ist die Länge auf dem Plan. Gefragt ist die Länge in Wirklichkeit.`,
          { tag: "Plan statt Wirklichkeit", rule: "Vor dem Doppelpunkt steht der Plan, dahinter die Wirklichkeit.", next: "Welche Seite des Maßstabs gehört zur Wirklichkeit?", row: 0, short: "1 cm ist die Länge auf dem Plan, nicht in Wirklichkeit." }),
        mk(scale / 10, "Da fehlt eine Null.", "Hinter dem Doppelpunkt steht, wie viele cm in Wirklichkeit zu 1 cm auf dem Plan gehören. Beim Abschreiben ist eine Null verloren gegangen.",
          { tag: "Null fehlt", rule: "Hier wird nichts umgerechnet – die Zahl im Maßstab gilt so, wie sie ist.", next: "Zähle die Nullen im Maßstab genau nach.", row: 1, short: "Eine Null zu wenig abgeschrieben." }),
        mk(scale * 10, "Da ist eine Null zu viel.", "Hinter dem Doppelpunkt steht, wie viele cm in Wirklichkeit zu 1 cm auf dem Plan gehören. Hier musst du nichts umrechnen.",
          { tag: "Null zu viel", rule: "Hier wird nichts umgerechnet – die Zahl im Maßstab gilt so, wie sie ist.", next: "Zähle die Nullen im Maßstab genau nach.", row: 1, short: "Eine Null zu viel – hier wird nichts umgerechnet." }),
        mk(scale / 100, "Das wären Meter – hier sind cm gefragt.", `Vor dem Doppelpunkt steht 1 cm, also ist auch dahinter cm gemeint. Hier ist die Länge in cm gefragt.`,
          { tag: "Meter statt cm", rule: R_SAME, next: "Schreib zuerst die Länge in cm – in m rechnest du erst danach um.", row: 1, short: "Das sind schon Meter – hier war cm gefragt." }),
      ] })];
      parts.push(".");
      return {
        context,
        intro,
        steps: [{
          instruction: "Was bedeutet der Maßstab? Ergänze.",
          content: [text(...parts)],
          hint: hintFor(scale),
          explanation: `${scaleText(scale)}: 1 cm auf dem Plan ≙ ${fmt(scale)} cm in Wirklichkeit.`,
          worked: readLinesCm(scale, "auf dem Plan", "Plan"),
        }],
      };
    }
    if (level === 2) {
      const { scale, map } = mapFor(rng, [10_000, 20_000, 25_000, 50_000, 100_000]);
      const intro = [text(`${map} hat den Maßstab ${scaleText(scale)}.`)];
      const context = "karte: " + map;
      const form = pick(rng, ["meter", "km", "unit", "meterwahl", "real", "satz"]);
      if (form === "unit" || form === "meterwahl" || form === "real" || form === "satz") {
        const choice = meaningChoice(rng, scale, "auf der Karte", form === "meterwahl" ? "meter" : form, [BASE_MM, BASE_CM, BASE_DM]);
        const retryMeaning = form === "real"
          ? `Rechne die wirkliche Länge zuerst in cm um. Wie viele Zentimeter sind das?`
          : null;
        return { context, intro, steps: [{ instruction: "Was bedeutet der Maßstab? Wähle aus.", content: [choice.content], hint: hintFor(scale), ...(retryMeaning ? { hintRetry: retryMeaning } : {}), explanation: choice.explanation, worked: choice.worked }] };
      }
      if (form === "km") {
        const cmPerKm = 100_000 / scale;
        return {
          context,
          intro,
          steps: [{
            instruction: "Wie lang ist 1 km aus der Wirklichkeit auf der Karte?",
            content: [text("1 km in Wirklichkeit ≙ ", numW(cmPerKm, { unit: "cm", mistakes: [
              mk(1000 / scale, "1 km sind 100 000 cm, nicht 1000 cm.", "Du hast 1 km wie 1000 cm gerechnet. 1 km = 1000 m, und jeder Meter hat 100 cm.",
                { tag: "1 km = 1000 cm?", rule: "1 km = 1000 m = 100 000 cm.", next: "Rechne 1 km zuerst richtig in cm um und teile dann durch die Maßstabszahl.", row: 0, short: "1 km = 100 000 cm, nicht 1000 cm." }),
              mk(cmPerKm * 100, "Da sind zwei Nullen zu viel.", "Bei dir sind am Ende zwei Nullen zu viel übrig. Das passiert beim Umrechnen in cm oder beim Teilen.",
                { tag: "zwei Nullen zu viel", rule: R_DIV, next: "Prüfe beide Schritte: 1 km in cm umrechnen (1 km = 1000 m, 1 m = 100 cm), dann durch die Maßstabszahl teilen.", row: 2, short: `100 000 : ${fmt(scale)} – zwei Nullen zu viel.` }),
              mk(cmPerKm * 10, "1 km sind 100 000 cm, nicht 1 000 000 cm.", "Beim Umrechnen von 1 km in cm ist eine Null zu viel dazugekommen. 1 km = 1000 m und 1 m = 100 cm.",
                { tag: "Null zu viel", rule: "1 km = 1000 m = 100 000 cm.", next: "Rechne die cm neu aus und teile dann durch die Maßstabszahl.", row: 0, short: "1 km = 100 000 cm – bei dir eine Null zu viel." }),
              mk(cmPerKm / 10, "1 km sind 100 000 cm, nicht 10 000 cm.", "Beim Umrechnen von 1 km in cm fehlt eine Null. 1 km = 1000 m und 1 m = 100 cm.",
                { tag: "Null fehlt", rule: "1 km = 1000 m = 100 000 cm.", next: "Rechne die cm neu aus und teile dann durch die Maßstabszahl.", row: 0, short: "1 km = 100 000 cm – bei dir fehlt eine Null." }),
              mk(scale / 100, "Das ist die Wirklichkeit zu 1 cm Karte – gefragt ist umgekehrt.", `Du hast ausgerechnet, wie viele Meter 1 cm auf der Karte in Wirklichkeit sind. Gefragt ist aber: Wie lang ist 1 km aus der Wirklichkeit auf der Karte?`,
                { tag: "umgekehrt gerechnet", rule: R_DIV, next: "Wie viele cm sind 1 km? Diese Länge wird auf der Karte kleiner.", row: 1, short: "Das ist 1 cm Karte in Wirklichkeit – gefragt war 1 km auf der Karte." }),
              mk(scale, "Das ist nur die Maßstabszahl.", "Die Maßstabszahl sagt, wie viele cm in Wirklichkeit zu 1 cm auf der Karte gehören. Gesucht ist, wie viele cm auf der Karte zu 1 km gehören.",
                { tag: "Maßstabszahl", rule: R_DIV, next: "Rechne 1 km in cm um und teile durch die Maßstabszahl.", row: 1, short: "Die Maßstabszahl gehört zu 1 cm Karte, nicht zu 1 km." }),
              mk(100_000, "Das ist 1 km in cm – teile noch durch die Maßstabszahl.", "1 km in cm umzurechnen ist richtig. Das ist aber die Länge in Wirklichkeit. Auf der Karte ist alles viel kleiner.",
                { tag: "nicht geteilt", rule: R_DIV, next: "Teile noch durch die Maßstabszahl.", row: 2, short: `Es fehlt noch : ${fmt(scale)}.` }),
            ] }), " auf der Karte")],
            hint: `Rechne 1 km in cm um. Wird die Zahl auf der Karte größer oder kleiner?`,
            hintRetry: `1 km = 100 000 cm. Wie oft passt ${fmt(scale)} in diese Zahl?`,
            explanation: `1 km = 100 000 cm; 100 000 cm : ${fmt(scale)} = ${fmt(cmPerKm)} cm`,
            worked: [
              WC("In cm umrechnen", "Der Maßstab rechnet mit cm. 1 km = 1000 m und 1 m = 100 cm.", ["1 km = 1000 m", "= 100 000 cm"], ...cmTafel(KM)),
              WC("Maßstab lesen", `${fmt(scale)} cm in Wirklichkeit sind 1 cm auf der Karte. Also teilst du.`, [`${fmt(scale)} cm → 1 cm auf der Karte`]),
              WC("Auf der Karte", `Wie oft passt ${fmt(scale)} in 100 000?`, [`100 000 cm : ${fmt(scale)} = **${fmt(cmPerKm)} cm**`]),
            ],
          }],
        };
      }
      return {
        context,
        intro,
        steps: [{
          instruction: "Wie viele Meter in Wirklichkeit sind 1 cm auf der Karte?",
          content: [text("1 cm auf der Karte ≙ ", numW(scale / 100, { unit: "m", mistakes: [
            mk(scale, "Das sind noch Zentimeter. Rechne in Meter um.", "Die Maßstabszahl gibt die Länge in Wirklichkeit in cm an. Gefragt sind aber Meter.",
              { tag: "noch cm", rule: R_CM_M, next: "Streiche bei der Maßstabszahl zwei Nullen.", row: 2, short: `${fmt(scale)} cm sind noch in m umzurechnen.` }),
            mk(scale / 1000, "Du hast drei Nullen gestrichen – von cm in m sind es nur zwei.", "Drei Nullen streichst du von m in km. Von cm in m streichst du nur zwei Nullen.",
              { tag: "drei Nullen gestrichen", rule: R_CM_M, next: "Streiche bei der Maßstabszahl genau zwei Nullen.", row: 2, short: "Zwei Nullen streichen, nicht drei." }),
            mk(scale / 10, "Du hast nur eine Null gestrichen – von cm in m sind es zwei.", "Eine Null streichst du von mm in cm. Von cm in m streichst du zwei Nullen.",
              { tag: "eine Null gestrichen", rule: R_CM_M, next: "Streiche bei der Maßstabszahl genau zwei Nullen.", row: 2, short: "Zwei Nullen streichen, nicht eine." }),
            mk(scale * 100, "Falsche Richtung: In Metern wird die Zahl kleiner.", "Du hast Nullen angehängt. Meter sind größer als Zentimeter – davon brauchst du weniger Stück.",
              { tag: "falsche Richtung", rule: R_BIGGER, next: "Streiche Nullen, statt welche anzuhängen.", row: 2, short: "Nullen streichen, nicht anhängen." }),
            mk(scale / 100_000, "Das wären Kilometer – gefragt sind Meter.", "Du hast bis in km umgerechnet. Gefragt sind aber Meter.",
              { tag: "km statt m", rule: R_CM_M, next: "Streiche bei der Maßstabszahl nur zwei Nullen.", row: 2, short: "Das sind schon km – gefragt war m." }),
          ] }), " in Wirklichkeit")],
          hint: `1 cm auf der Karte sind ${fmt(scale)} cm in Wirklichkeit. Wie viele Meter sind das?`,
          explanation: `1 cm ≙ ${fmt(scale)} cm = ${fmt(scale / 100)} m`,
          worked: readLines(scale, "auf der Karte", "Karte"),
        }],
      };
    }
    const roll = rng();
    if (roll < 0.35) {
      const atlas = pick(rng, ATLAS);
      const k = pick(rng, [1, 1, 2, 3, 5]);
      const sc = atlas.scale * k;
      const km = sc / 100_000;
      const kcm = `${k} cm auf der Karte`;
      const intro = [text(`${atlas.name} hat den Maßstab ${scaleText(atlas.scale)}.`)];
      const context = "atlas: " + atlas.id;
      const explanation = `${k} cm ≙ ${fmt(sc)} cm = ${fmt(sc / 100)} m = ${fmt(km)} km`;
      if (rng() < 0.4) {
        const values = [km / 10, km, km * 10, km * 100].filter((value) => Number.isInteger(value));
        const specs: MixSpec[] = values.map((value) => value === km ? { text: `${fmt(value)} km`, ok: true } : { text: `${fmt(value)} km`, m: {
          message: value > km ? `Das ist ${value / km}-mal zu viel – da sind zu wenige Nullen gestrichen.` : "Das ist 10-mal zu wenig – da ist eine Null zu viel gestrichen.",
          why: `Von cm in m streichst du zwei Nullen (100 cm = 1 m), von m in km noch einmal drei Nullen (1000 m = 1 km). ${value > km ? "Du hast zu wenige Nullen gestrichen." : "Du hast zu viele Nullen gestrichen."}`,
          tag: value > km ? "zu wenig gestrichen" : "zu viel gestrichen",
          rule: R_CM_KM,
          next: "Rechne in zwei Schritten um: erst cm → m, dann m → km.",
          row: 2,
          short: `Fünf Nullen weg: ${fmt(sc)} cm = ${fmt(km)} km.`,
        } });
        return { context, intro, steps: [{ instruction: "Was bedeutet der Maßstab? Wähle aus.", content: [text(`${kcm} sind in Wirklichkeit `, mixSel(rng, specs), ".")], hint: `Wie viele Kilometer sind ${kcm}? Rechne über Meter.`, hintRetry: `${kcm} · ${fmt(atlas.scale)} = ${fmt(sc)} cm. Wie viele Kilometer sind das?`, explanation,
          worked: atlasLines(atlas.scale, k) }] };
      }
      return {
        context,
        intro,
        steps: [{
          instruction: `Wie viele Kilometer in Wirklichkeit sind ${kcm}?`,
          content: [text(`${kcm} ≙ `, numW(km, { unit: "km", mistakes: [
            mk(sc / 100, "Das sind Meter. Rechne noch in Kilometer um: 1000 m = 1 km.", "Von cm in m hast du richtig umgerechnet. Gefragt sind aber Kilometer.",
              { tag: "noch Meter", rule: R_M_KM, next: "Streiche noch drei Nullen.", row: 2, short: `${fmt(sc / 100)} m = ${fmt(km)} km.` }),
            mk(sc, "Das sind Zentimeter. Rechne in Kilometer um.", "Die Maßstabszahl ist die Länge in Wirklichkeit in cm. Gefragt sind aber Kilometer.",
              { tag: "noch cm", rule: R_CM_KM, next: "Rechne erst in m um (100 cm = 1 m), dann in km (1000 m = 1 km).", row: 1, short: `${fmt(sc)} cm sind noch in km umzurechnen.` }),
            mk(sc / 1000, "Von cm in km reicht es nicht, nur durch 1000 zu teilen.", "Du hast nur drei Nullen gestrichen. Von cm in m sind es zwei Nullen, von m in km noch einmal drei.",
              { tag: "nur durch 1000", rule: R_CM_KM, next: "Streiche erst zwei Nullen (cm → m), dann noch drei (m → km).", row: 1, short: "Der Schritt cm → m fehlt: zwei Nullen mehr streichen." }),
            mk(km * 10, "Da ist eine Null zu viel.", "Von cm in km streichst du insgesamt fünf Nullen. Bei dir ist eine Null übrig geblieben.",
              { tag: "Null zu viel", rule: R_CM_KM, next: "Zähle die gestrichenen Nullen nach: zwei für cm → m, drei für m → km.", row: 2, short: "Eine Null zu wenig gestrichen." }),
            mk(km / 10, "Da fehlt eine Null.", "Von cm in km streichst du insgesamt fünf Nullen. Du hast eine Null zu viel gestrichen.",
              { tag: "Null fehlt", rule: R_CM_KM, next: "Zähle die gestrichenen Nullen nach: zwei für cm → m, drei für m → km.", row: 2, short: "Eine Null zu viel gestrichen." }),
          ] }), " in Wirklichkeit")],
          hint: `Wird ${kcm} in Wirklichkeit größer oder kleiner? Rechne zuerst die wirkliche Länge in Zentimetern aus.`,
          hintRetry: `${kcm} · ${fmt(atlas.scale)} = ${fmt(sc)} cm. Wie viele Kilometer sind das?`,
          explanation,
          worked: atlasLines(atlas.scale, k),
        }],
      };
    }
    if (roll >= 0.68) return shrinkTask(rng);
    const item = pick(rng, MAGNIFY);
    const scale = pick(rng, item.scales);
    const unit = pick(rng, ["mm", "cm"]);
    const k = pick(rng, [1, 1, 1, 2, 3, 4]);
    const answer = k * scale;
    const kText = k === 1 ? `1 ${unit} in Wirklichkeit ist auf dem Bild ` : `${k} ${unit} in Wirklichkeit sind auf dem Bild `;
    return {
      context: "vergroesserung: " + item.id,
      intro: [text(`Auf einem Bild ist ${item.what} im Maßstab ${fmt(scale)} : 1 dargestellt.`)],
      steps: [{
        instruction: "Was bedeutet dieser Maßstab? Ergänze.",
        content: [
          text("Das Bild ist ", mixSel(rng, [
            { text: "eine Vergrößerung", ok: true },
            { text: "eine Verkleinerung", m: { message: "Schau, wo die große Zahl steht.", why: `Beim Maßstab steht vorne das Bild, hinten die Wirklichkeit. Bei ${fmt(scale)} : 1 steht die große Zahl vorne.`,
              tag: "Verkleinerung", rule: R_SIDES, next: "Überlege: Ist das Bild dann größer oder kleiner als in Wirklichkeit?", row: 1, short: "Die große Zahl steht vorne beim Bild – das Bild ist größer." } },
          ]), "."),
          text(kText, numW(answer, { unit, fallback: [
            mk(k + scale, "Nicht addieren.", "Der Maßstab sagt nicht, wie viel dazukommt, sondern wie oft alles auf dem Bild größer ist.",
              { tag: "addiert", rule: R_TIMES, next: "Nimm die Zahl vor dem Doppelpunkt mal die Länge in Wirklichkeit.", row: 2, short: `Nicht plus, sondern mal ${fmt(scale)}.` }),
          ], mistakes: [
            mk(k, "Das ist die Länge in Wirklichkeit.", `${k} ${unit} ist die Länge in Wirklichkeit. Gefragt ist die Länge auf dem Bild.`,
              { tag: "Wirklichkeit statt Bild", rule: R_SIDES, next: "Nimm die Zahl, die beim Maßstab vorne steht.", row: 0, short: `${k} ${unit} ist die Wirklichkeit – das Bild steht vorne.` }),
            mk(answer * 10, "Da ist eine Null zu viel.", `Die Einheit bleibt ${unit} – du musst nichts umrechnen. So viele ${unit} auf dem Bild, wie vorne steht, gehören zu 1 ${unit} in Wirklichkeit.`,
              { tag: "Null zu viel", rule: R_SAME, next: "Schau auf die Zahl vor dem Doppelpunkt und zähle ihre Nullen.", row: 2, short: "Eine Null zu viel – hier wird nichts umgerechnet." }),
            mk(answer / 10, "Da fehlt eine Null.", `Die Einheit bleibt ${unit} – du musst nichts umrechnen.`,
              { tag: "Null fehlt", rule: R_SAME, next: "Schau auf die Zahl vor dem Doppelpunkt und schreibe sie vollständig ab.", row: 2, short: "Eine Null zu wenig abgeschrieben." }),
            ...(k > 1 ? [mk(scale, "Das gilt nur für 1 Einheit.", `Die Zahl vor dem Doppelpunkt gehört zu 1 ${unit} in Wirklichkeit. Hier sind es mehr.`,
              { tag: "nur 1 Einheit", rule: R_TIMES, next: "Nimm die Länge in Wirklichkeit mit der Zahl vor dem Doppelpunkt mal.", row: 2, short: `${k} ${unit} sind ${k}-mal so viel wie 1 ${unit}.` })] : []),
          ] }), " lang."),
        ],
        hint: `Bei ${fmt(scale)} : 1: Wo steht die große Zahl, vorne oder hinten? Was bedeutet das für das Bild?`,
        ...(k > 1 ? { hintRetry: `1 ${unit} in Wirklichkeit sind ${fmt(scale)} ${unit} auf dem Bild. Was folgt daraus für ${k} ${unit}?` } : {}),
        explanation: `${fmt(scale)} : 1 ist eine Vergrößerung: 1 ${unit} in Wirklichkeit ≙ ${fmt(scale)} ${unit} auf dem Bild${k > 1 ? `, also ${k} ${unit} ≙ ${fmt(answer)} ${unit}` : ""}.`,
        worked: [
          WC("Maßstab lesen", "Vorne steht die Länge auf dem Bild, hinten die Länge in Wirklichkeit.", [`${fmt(scale)} : 1`, "Bild : Wirklichkeit"]),
          W("Vergrößerung?", "Die große Zahl steht vorne beim Bild. Das Bild ist größer: **eine Vergrößerung**."),
          WC("Auf dem Bild", `Alles ist ${fmt(scale)}-mal so lang. Die Einheit bleibt ${unit}.`, [k === 1 ? `1 ${unit} → **${fmt(scale)} ${unit}**` : `${k} ${unit} → ${k} · ${fmt(scale)} ${unit} = **${fmt(answer)} ${unit}**`]),
        ],
      }],
    };
  },
};

/** Stufe 3: Verkleinerung 1 : n auf einer Zeichnung */
function shrinkTask(rng: Rng) {
  const item = pick(rng, SHRINK);
  const n = pick(rng, item.scales);
  const k = pick(rng, [2, 3, 4, 5, 6, 8]);
  const cm = k * n;
  return {
    context: "verkleinerung: " + item.id,
    intro: [text(`Auf einer Zeichnung ist ${item.what} im Maßstab 1 : ${fmt(n)} dargestellt.`)],
    steps: [{
      instruction: "Was bedeutet dieser Maßstab? Ergänze.",
      content: [
        text("Die Zeichnung ist ", mixSel(rng, [
          { text: "eine Verkleinerung", ok: true },
          { text: "eine Vergrößerung", m: { message: "Schau, wo die große Zahl steht.", why: `Beim Maßstab steht vorne die Länge auf der Zeichnung, hinten die Wirklichkeit. Bei 1 : ${fmt(n)} steht die große Zahl hinten.`,
            tag: "Vergrößerung", rule: R_KIND, next: "Überlege: Ist die Zeichnung dann größer oder kleiner als in Wirklichkeit?", row: 1, short: "Die große Zahl steht hinten bei der Wirklichkeit – die Zeichnung ist kleiner." } },
        ]), "."),
        text(`${realText(cm)} in Wirklichkeit sind auf der Zeichnung `, numW(k, { unit: "cm", mistakes: [
          mk(cm, "Das ist die Länge in Wirklichkeit.", "Das Umrechnen in cm stimmt. Das ist aber die Länge in Wirklichkeit. Auf der Zeichnung ist alles kleiner.",
            { tag: "nicht geteilt", rule: R_DIV, next: "Teile noch durch die Zahl hinter dem Doppelpunkt.", row: 2, short: `Es fehlt noch : ${fmt(n)}.` }),
          mk(cm * n, "Auf der Zeichnung wird alles kleiner, nicht größer.", "Du hast mit der Maßstabszahl malgenommen. Bei 1 : … ist die Zeichnung kleiner als die Wirklichkeit.",
            { tag: "malgenommen", rule: R_DIV, next: "Teile durch die Zahl hinter dem Doppelpunkt, statt malzunehmen.", row: 1, short: `Geteilt, nicht mal: durch ${fmt(n)}.` }),
          mk(n, "Das ist nur die Maßstabszahl.", "Die Zahl hinter dem Doppelpunkt sagt, wie oft alles kleiner ist. Sie ist keine Länge.",
            { tag: "Maßstabszahl", rule: R_DIV, next: "Rechne die wirkliche Länge in cm um und teile durch die Maßstabszahl.", row: 1, short: "Die Maßstabszahl ist keine Länge." }),
          mk(k * 10, "Da ist eine Null zu viel.", "Bei dir ist eine Null zu viel übrig – beim Umrechnen in cm oder beim Teilen.",
            { tag: "Null zu viel", rule: R_DIV, next: "Prüfe beide Schritte: die wirkliche Länge in cm umrechnen, dann durch die Maßstabszahl teilen.", row: 2, short: "Eine Null zu viel." }),
          mk(k / 10, "Da fehlt eine Null.", "Bei dir ist eine Null zu viel weggefallen – beim Umrechnen in cm oder beim Teilen.",
            { tag: "Null fehlt", rule: R_DIV, next: "Prüfe beide Schritte: die wirkliche Länge in cm umrechnen, dann durch die Maßstabszahl teilen.", row: 2, short: "Eine Null zu wenig." }),
        ] }), " lang."),
      ],
      hint: `Bei 1 : ${fmt(n)}: Wo steht die große Zahl, vorne oder hinten? Was bedeutet das für die Zeichnung?`,
      ...(cm % 100 === 0 ? { hintRetry: `${realText(cm)} sind ${fmt(cm)} cm. Wie oft passen ${fmt(n)} cm hinein?` } : {}),
      explanation: `1 : ${fmt(n)} ist eine Verkleinerung: ${realText(cm)} = ${fmt(cm)} cm; ${fmt(cm)} cm : ${fmt(n)} = ${k} cm.`,
      worked: [
        WC("Maßstab lesen", "Vorne steht die Länge auf der Zeichnung, hinten die Länge in Wirklichkeit.", [`1 : ${fmt(n)}`, "Zeichnung : Wirklichkeit"]),
        W("Verkleinerung?", "Die große Zahl steht hinten bei der Wirklichkeit. Die Zeichnung ist kleiner: **eine Verkleinerung**."),
        WC("In cm umrechnen", "Der Maßstab rechnet mit gleichen Einheiten.", [`${realText(cm)} = ${fmt(cm)} cm`]),
        WC("Auf der Zeichnung", `Alles ist ${fmt(n)}-mal so klein. Also teilst du.`, [`${fmt(cm)} cm : ${fmt(n)} = **${k} cm**`]),
      ],
    }],
  };
}

// ---------------------------------------------------------------------------
// massstab-karte-zu-wirklichkeit

/** Räume und Geländestücke: wirkliche Länge in m (Bereich) und mögliche Maßstäbe */
const ROOMS: { id: string; say: (len: string) => string; m: [number, number]; scales: number[] }[] = [
  { id: "klassenraum", say: (len) => `Auf dem Grundriss der Schule ist euer Klassenraum ${len} lang.`, m: [6, 12], scales: [100, 100, 50] },
  { id: "turnhalle", say: (len) => `Auf dem Grundriss der Schule ist die Turnhalle ${len} lang.`, m: [15, 30], scales: [100, 100, 200, 500] },
  { id: "flur", say: (len) => `Auf dem Grundriss der Schule ist der Flur ${len} lang.`, m: [20, 40], scales: [100, 100, 200, 500] },
  { id: "wohnzimmer", say: (len) => `Auf dem Bauplan ist das Wohnzimmer ${len} lang.`, m: [3, 9], scales: [100, 100, 50] },
  { id: "kinderzimmer", say: (len) => `Auf dem Bauplan ist dein Zimmer ${len} lang.`, m: [2, 6], scales: [100, 100, 50] },
  { id: "garten", say: (len) => `Auf dem Gartenplan ist der Garten ${len} lang.`, m: [10, 25], scales: [100, 100, 200, 500] },
  { id: "pausenhalle", say: (len) => `Auf dem Grundriss der Schule ist die Pausenhalle ${len} lang.`, m: [10, 24], scales: [100, 100, 200] },
  { id: "garage", say: (len) => `Auf dem Bauplan ist die Garage ${len} lang.`, m: [4, 9], scales: [100, 100, 50] },
  { id: "schulhof", say: (len) => `Auf dem Lageplan ist der Schulhof ${len} lang.`, m: [40, 80], scales: [500, 1000, 1000] },
  { id: "aula", say: (len) => `Auf dem Grundriss der Schule ist die Aula ${len} lang.`, m: [12, 25], scales: [100, 200, 500] },
  { id: "gruppenraum", say: (len) => `Auf dem Grundriss der Kita ist der Gruppenraum ${len} lang.`, m: [5, 11], scales: [50, 100, 100] },
  { id: "bibliothek", say: (len) => `Auf dem Grundriss der Stadtbücherei ist der Lesesaal ${len} lang.`, m: [10, 20], scales: [100, 200] },
  { id: "parkplatz", say: (len) => `Auf dem Lageplan ist der Parkplatz ${len} lang.`, m: [40, 80], scales: [500, 1000] },
  { id: "sportplatz", say: (len) => `Auf dem Lageplan ist der Sportplatz ${len} lang.`, m: [80, 120], scales: [1000, 1000, 2000] },
  { id: "schwimmbad", say: (len) => `Auf dem Lageplan des Freibads ist das Schwimmbecken ${len} lang.`, m: [25, 50], scales: [500, 1000] },
  { id: "keller", say: (len) => `Auf dem Bauplan ist der Keller ${len} lang.`, m: [6, 12], scales: [50, 100, 100] },
  { id: "flur2", say: (len) => `Auf dem Bauplan ist der Hausflur ${len} lang.`, m: [4, 10], scales: [50, 100] },
];

const massstabKarteZuWirklichkeit: BlockDef = {
  id: "massstab-karte-zu-wirklichkeit",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 1) {
      // Stufe 1: nur cm – Länge auf dem Plan mal Maßstabszahl, keine Umrechnung
      const rooms = ROOMS.filter((r) => r.scales.some((sc) => sc <= 100));
      const room = pick(rng, rooms);
      let scale = 100;
      let len = room.m[0];
      for (let attempt = 0; attempt < 200; attempt++) {
        const sc = pick(rng, [...new Set([...room.scales.filter((x) => x <= 100), ...(room.m[1] <= 10 ? [20] : [])])]);
        const m = Math.min(randInt(rng, room.m[0], room.m[1]), 30);
        const l = (m * 100) / sc;
        if (Number.isInteger(l) && l >= 3 && l <= 30) { scale = sc; len = l; break; }
      }
      const real = len * scale;
      const rule = `1 : ${fmt(scale)} heißt: In Wirklichkeit ist alles ${fmt(scale)}-mal so lang.`;
      const zeros = scale % 100 === 0 || scale === 10 || scale === 1000;
      return {
        context: "plan: " + room.id,
        intro: [text(`${room.say(`${len} cm`)} Der Maßstab ist 1 : ${fmt(scale)}.`), toRealPic("auf dem Plan", `${len} cm`, `· ${fmt(scale)}`)],
        steps: [{
          instruction: "Wie lang ist das in Wirklichkeit?",
          content: [text(`${len} cm · ${fmt(scale)} = `,
            numW(real, { unit: "cm", avoid: [len], mistakes: [
              mk(real / 10, zeros ? "Da fehlt eine Null." : "Rechne genau mal die ganze Maßstabszahl.", `Du hast zu wenig malgenommen. Beim Maßstab 1 : ${fmt(scale)} ist in Wirklichkeit alles ${fmt(scale)}-mal so lang.`,
                { tag: scale === 100 ? "nur mal 10" : "zu wenig", rule, next: zeros ? "Wie viele Nullen hat die Maßstabszahl? So viele hängst du an." : "Nimm die Länge auf dem Plan mit der ganzen Maßstabszahl mal.", row: 1, short: `${len} · ${fmt(scale)}${zeros ? " – alle Nullen anhängen" : ""}.` }),
              mk(real * 10, zeros ? "Da ist eine Null zu viel." : "Rechne genau mal die ganze Maßstabszahl.", `Du hast zu viel malgenommen. Beim Maßstab 1 : ${fmt(scale)} ist in Wirklichkeit alles ${fmt(scale)}-mal so lang.`,
                { tag: scale === 100 ? "mal 1000" : "zu viel", rule, next: zeros ? "Wie viele Nullen hat die Maßstabszahl? So viele hängst du an." : "Nimm die Länge auf dem Plan mit der ganzen Maßstabszahl mal.", row: 1, short: `${len} · ${fmt(scale)}${zeros ? " – nicht mehr Nullen anhängen" : ""}.` }),
              ...(scale !== 100 ? [mk(len + scale, "Nicht addieren – malnehmen.", "Der Maßstab sagt nicht, wie viel dazukommt, sondern wie oft alles in Wirklichkeit länger ist.",
                { tag: "addiert", rule: R_TIMES, next: "Nimm die Länge auf dem Plan mit der Maßstabszahl mal.", row: 1, short: `Nicht ${len} + ${fmt(scale)}, sondern ${len} · ${fmt(scale)}.` })] : []),
            ] }))],
          hint: `Auf dem Plan ist alles ${fmt(scale)}-mal kleiner als in Wirklichkeit. Was rechnest du mit ${len} cm?`,
          explanation: `${len} cm · ${fmt(scale)} = ${fmt(real)} cm`,
          worked: [
            WC("Maßstab lesen", `1 cm auf dem Plan sind ${fmt(scale)} cm in Wirklichkeit. Alles ist ${fmt(scale)}-mal so lang.`, [`1 cm → ${fmt(scale)} cm`]),
            WC("In Wirklichkeit", scale === 100 ? "Mal 100 heißt: zwei Nullen anhängen." : scale === 10 ? "Mal 10 heißt: eine Null anhängen." : `Rechne die Länge auf dem Plan mal ${fmt(scale)}.`, [`${len} cm · ${fmt(scale)} = **${fmt(real)} cm**`]),
          ],
        }],
      };
    }
    if (level === 2) {
      const { scale, map, places: mapPlaces, info } = mapFor(rng, [10_000, 20_000, 25_000, 50_000]);
      const [from, to] = sample(rng, mapPlaces, 2);
      const mapMm = CM * randInt(rng, 2, 12);
      const realMm = mapMm * scale;
      const inKm = realMm % KM === 0;
      const answer = inKm ? realMm / KM : realMm / M;
      const unit = inKm ? "km" : "m";
      return {
        context: "karte: " + map,
        intro: [text(`${map} hat den Maßstab ${scaleText(scale)}. Auf der Karte misst du ${von(from)} ${zu(to)} ${cmText(mapMm)}.`), mapNode(info, scale, mapMm / CM, from, to)],
        steps: [{
          instruction: `Wie weit ist es in Wirklichkeit? Antworte in ${unit}.`,
          content: [text(`${von(from).replace(/^v/, "V")} ${zu(to)}: `, numW(answer, { unit, fallback: [
            mk(mapMm / CM + scale, "Nicht addieren – malnehmen.", "Der Maßstab sagt: Jeder Zentimeter auf der Karte steht für so viele cm in Wirklichkeit, wie die Maßstabszahl angibt.",
              { tag: "addiert", rule: R_TIMES, next: "Nimm die Kartenlänge mal die Maßstabszahl, nicht plus.", row: 1, short: `Nicht ${fmt(mapMm / CM)} + ${fmt(scale)}, sondern ${fmt(mapMm / CM)} · ${fmt(scale)}.` }),
          ], mistakes: [
            mk(realMm / CM, "Das sind Zentimeter. Rechne noch um.", `Das Malnehmen mit ${fmt(scale)} stimmt – das Ergebnis ist aber noch in cm.`,
              { tag: "noch cm", rule: inKm ? R_CM_KM : R_CM_M, next: inKm ? "Teile erst durch 100 (cm → m), dann durch 1000 (m → km)." : "Teile durch 100 (100 cm = 1 m).", row: 2, short: `${fmt(realMm / CM)} cm sind noch in ${unit} umzurechnen.` }),
            mk(inKm ? realMm / M : realMm / KM, `Achte auf die Einheit: gefragt ist ${unit}.`, `Du hast in ${inKm ? "m" : "km"} umgerechnet. Gefragt ist aber ${unit}.`,
              { tag: inKm ? "noch Meter" : "km statt m", rule: inKm ? R_M_KM : R_CM_M, next: inKm ? "Teile die Länge in Metern noch durch 1000, um Kilometer zu erhalten." : "Rechne nur von cm in m um: 100 cm = 1 m.", row: inKm ? 3 : 2, short: `Gefragt war ${unit}, nicht ${inKm ? "m" : "km"}.` }),
            mk(inKm ? realMm / KM / 10 : realMm / M / 10, "Da ist eine Null zu viel gestrichen.", `Von cm in m streichst du zwei Nullen${inKm ? ", von m in km noch drei" : ""}. Bei dir fehlt am Ende eine Null.`,
              { tag: "zu viel gestrichen", rule: inKm ? R_CM_KM : R_CM_M, next: "Zähle die Nullen, die du streichst, noch einmal nach.", row: inKm ? 3 : 2, short: "Eine Null zu viel gestrichen." }),
            mk(inKm ? realMm / KM * 10 : realMm / M * 10, "Da ist eine Null zu wenig gestrichen.", `Von cm in m streichst du zwei Nullen${inKm ? ", von m in km noch drei" : ""}. Bei dir ist eine Null zu viel übrig.`,
              { tag: "zu wenig gestrichen", rule: inKm ? R_CM_KM : R_CM_M, next: "Zähle die Nullen, die du streichst, noch einmal nach.", row: inKm ? 3 : 2, short: "Eine Null zu wenig gestrichen." }),
            mk(inKm ? realMm / CM / 1000 : realMm / CM / 10, inKm ? "Von cm in km teilst du nicht nur durch 1000." : "Von cm in m teilst du durch 100, nicht durch 10.", inKm
              ? "Von cm in km sind es zwei Schritte: erst durch 100 (cm → m), dann durch 1000 (m → km). Du hast nur drei Nullen gestrichen."
              : "Von cm in m streichst du zwei Nullen, weil 100 cm = 1 m. Du hast nur eine Null gestrichen.",
              { tag: inKm ? "nur durch 1000" : "nur durch 10", rule: inKm ? R_CM_KM : R_CM_M, next: inKm ? "Streiche erst zwei Nullen (cm → m), dann noch drei (m → km)." : "Streiche zwei Nullen statt einer.", row: 2, short: inKm ? "Fünf Nullen streichen, nicht drei." : "Zwei Nullen streichen, nicht eine." }),
            ...(inKm ? [mk(scale / 100, "Das ist nur 1 cm auf der Karte – und in Metern.", `Du hast nur ausgerechnet, wie viele Meter 1 cm auf der Karte in Wirklichkeit ist. Die Strecke auf der Karte ist aber ${cmText(mapMm)} lang.`,
              { tag: "nur 1 cm", rule: R_MUL, next: "Nimm die Kartenlänge mit der Maßstabszahl mal und rechne dann in km um.", row: 1, short: `Das gilt für 1 cm – die Strecke ist ${cmText(mapMm)} lang.` })] : []),
            mk(inKm ? scale / 100_000 : scale / 100, "Das ist nur 1 cm auf der Karte.", `Du hast nur ausgerechnet, wie weit 1 cm auf der Karte in Wirklichkeit ist. Die Strecke auf der Karte ist aber ${cmText(mapMm)} lang.`,
              { tag: "nur 1 cm", rule: R_MUL, next: "Nimm die ganze Kartenlänge mal die Maßstabszahl.", row: 1, short: `Das gilt für 1 cm – die Strecke ist ${cmText(mapMm)} lang.` }),
          ] }))],
          hint: `Wird ${cmText(mapMm)} auf der Karte in Wirklichkeit größer oder kleiner? Rechne zuerst die wirkliche Länge in Zentimetern aus.`,
          hintRetry: `${cmText(mapMm)} · ${fmt(scale)} = ${fmt(realMm / CM)} cm. Wie viele ${unit} sind das?`,
          explanation: `${cmText(mapMm)} · ${fmt(scale)} = ${fmt(realMm / CM)} cm = ${fmt(realMm / M)} m${inKm ? ` = ${fmt(realMm / KM)} km` : ""}`,
          worked: [
            WC("Maßstab lesen", "1 cm auf der Karte sind so viele cm in Wirklichkeit, wie hinter dem Doppelpunkt steht.", [`1 cm → ${fmt(scale)} cm`]),
            WC("In Wirklichkeit", "Jeder cm auf der Karte zählt so viel. Also mal die Maßstabszahl.", [`${fmt(mapMm / CM)} · ${fmt(scale)} cm = ${fmt(realMm / CM)} cm`]),
            WC("In Meter", "100 cm = 1 m: zwei Nullen streichen.", [`${fmt(realMm / CM)} cm : 100 = ${inKm ? "" : "**"}${fmt(realMm / M)} m${inKm ? "" : "**"}`]),
            ...(inKm ? [WC("In Kilometer", "1000 m = 1 km: noch drei Nullen streichen.", [`${fmt(realMm / M)} m : 1000 = **${fmt(realMm / KM)} km**`], ...cmTafel(realMm))] : []),
          ],
        }],
      };
    }
    // Stufe 3: Weg aus Teilstrecken
    const { scale, map, places: mapPlaces } = mapFor(rng, [50_000, 100_000, 200_000, 500_000]);
    const legs = pick(rng, [2, 3]);
    const places = sample(rng, mapPlaces, legs + 1);
    const perKm = KM / scale; // mm Karte je km
    let lengths: number[] = [];
    for (let i = 0; i < 50; i++) {
      lengths = Array.from({ length: legs }, () => CM * randInt(rng, 1, 9) + (scale <= 100_000 && rng() < 0.4 ? 5 : 0));
      const sum = lengths.reduce((a, b) => a + b, 0);
      if (sum % perKm === 0) break;
    }
    const sum = lengths.reduce((a, b) => a + b, 0);
    if (sum % perKm !== 0) lengths[0] += perKm - (sum % perKm);
    const total = lengths.reduce((a, b) => a + b, 0);
    const realKm = (total * scale) / KM;
    const legText = lengths.map((len, i) => `${von(places[i])} ${zu(places[i + 1])} ${cmText(len)}`).join(", ");
    return {
      context: "karte: " + map,
      intro: [text(`${map} hat den Maßstab ${scaleText(scale)}. Du misst die Teilstrecken: ${legText}.`),
        // Wegskizze: Orte und Teilstrecken (Kartenlängen) maßstäblich zueinander – die wirkliche Länge steht nicht im Bild
        keyless(skizzeHint(route({ stops: places.map((p) => p.name), legs: lengths.map(cmText) })))],
      steps: [{
        instruction: "Wie lang ist der ganze Weg in Wirklichkeit?",
        content: [text("Der ganze Weg ist ", numW(realKm, { unit: "km", mistakes: [
          mk((lengths[0] * scale) / KM, "Das ist nur die erste Teilstrecke. Addiere zuerst alle Teilstrecken.", `Du hast nur die erste Teilstrecke umgerechnet. Gefragt ist der ganze Weg.`,
            { tag: "nur eine Strecke", rule: "Erst alle Teilstrecken addieren, dann mit dem Maßstab umrechnen.", next: "Addiere zuerst alle Teilstrecken auf der Karte und rechne dann mit dem Maßstab um.", row: 0, short: `Das ist nur die erste Teilstrecke – zusammen sind es ${cmText(total)}.` }),
          mk((lengths[legs - 1] * scale) / KM, "Das ist nur die letzte Teilstrecke.", `Du hast nur eine Teilstrecke umgerechnet. Gefragt ist der ganze Weg.`,
            { tag: "nur eine Strecke", rule: "Erst alle Teilstrecken addieren, dann mit dem Maßstab umrechnen.", next: "Addiere zuerst alle Teilstrecken auf der Karte und rechne dann mit dem Maßstab um.", row: 0, short: `Das ist nur die letzte Teilstrecke – zusammen sind es ${cmText(total)}.` }),
          mk((total * scale) / M, "Das sind Meter. Gefragt ist km.", "Das Ergebnis stimmt in Metern. Gefragt sind aber Kilometer.",
            { tag: "noch Meter", rule: R_M_KM, next: "Streiche noch drei Nullen.", row: 3, short: `${fmt((total * scale) / M)} m sind noch in km umzurechnen.` }),
          mk(realKm * 10, "Da ist eine Null zu viel.", "Von cm in km streichst du insgesamt fünf Nullen. Bei dir ist eine Null übrig geblieben.",
            { tag: "Null zu viel", rule: R_CM_KM, next: "Zähle die gestrichenen Nullen nach: zwei für cm → m, drei für m → km.", row: 3, short: "Eine Null zu wenig gestrichen." }),
          mk(realKm / 10, "Da fehlt eine Null.", "Von cm in km streichst du insgesamt fünf Nullen. Du hast eine Null zu viel gestrichen.",
            { tag: "Null fehlt", rule: R_CM_KM, next: "Zähle die gestrichenen Nullen nach: zwei für cm → m, drei für m → km.", row: 3, short: "Eine Null zu viel gestrichen." }),
          mk((total * scale) / CM / 1000, "Von cm in km teilst du nicht nur durch 1000.", "Von cm in km sind es zwei Schritte: erst durch 100 (cm → m), dann durch 1000 (m → km). Du hast nur drei Nullen gestrichen.",
            { tag: "nur durch 1000", rule: R_CM_KM, next: "Streiche erst zwei Nullen (cm → m), dann noch drei (m → km).", row: 2, short: "Fünf Nullen streichen, nicht drei." }),
          mk((total * scale) / CM, "Das sind Zentimeter. Gefragt ist km.", "Das Malnehmen stimmt, das Ergebnis ist aber noch in cm.",
            { tag: "noch cm", rule: R_CM_KM, next: "Streiche zwei Nullen (cm → m), dann noch drei (m → km).", row: 2, short: `${fmt((total * scale) / CM)} cm sind noch in km umzurechnen.` }),
          mk(total / CM, "Das ist die Länge auf der Karte.", `Das ist die Länge aller Teilstrecken auf der Karte in cm.`,
            { tag: "Kartenlänge", rule: R_MUL, next: `Rechne sie noch mit dem Maßstab ${scaleText(scale)} in die Wirklichkeit um.`, row: 1, short: `Das ist die Karte – noch mal ${fmt(scale)} rechnen.` }),
        ] }), " lang.")],
        hint: `Addiere ${lengths.map(cmText).join(" + ")}: Wie lang ist der Weg auf der Karte?`,
        hintRetry: scale === 100_000
          ? `Zusammen sind die Teilstrecken ${total} mm auf der Karte lang. Wie viele Kilometer sind das mit dem Maßstab ${scaleText(scale)}?`
          : `Zusammen sind die Teilstrecken ${cmText(total)} lang. Wie viele Kilometer sind das mit dem Maßstab ${scaleText(scale)}?`,
        explanation: `${lengths.map(cmText).join(" + ")} = ${cmText(total)}; ${cmText(total)} · ${fmt(scale)} = ${fmt((total * scale) / CM)} cm = ${fmt(realKm)} km`,
        worked: [
          WC("Strecken addieren", "Zuerst alle Teilstrecken auf der Karte zusammenzählen.", [`${lengths.map(cmText).join(" + ")} = ${cmText(total)}`]),
          WC("In Wirklichkeit", `1 cm auf der Karte sind ${fmt(scale)} cm. Also mal ${fmt(scale)}.`, [`${fmt(total / CM)} · ${fmt(scale)} cm = ${fmt((total * scale) / CM)} cm`]),
          WC("In Meter", "100 cm = 1 m: zwei Nullen streichen.", [`${fmt((total * scale) / CM)} cm : 100 = ${fmt((total * scale) / M)} m`]),
          WC("In Kilometer", "1000 m = 1 km: noch drei Nullen streichen.", [`${fmt((total * scale) / M)} m : 1000 = **${fmt(realKm)} km**`], ...cmTafel(total * scale)),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// massstab-wirklichkeit-zu-bild

const REAL_L1: { id: string; say: (len: string) => string; m: [number, number]; scales: number[] }[] = [
  { id: "klassenraum", say: (len) => `Euer Klassenraum ist ${len} lang.`, m: [7, 12], scales: [100, 100, 50] },
  { id: "turnhalle", say: (len) => `Die Turnhalle ist ${len} lang.`, m: [15, 27], scales: [100, 100, 200] },
  { id: "zimmer", say: (len) => `Dein Zimmer ist ${len} lang.`, m: [3, 6], scales: [100, 100, 50] },
  { id: "garten", say: (len) => `Der Garten ist ${len} lang.`, m: [8, 25], scales: [100, 100, 200] },
  { id: "bus", say: (len) => `Ein Schulbus ist ${len} lang.`, m: [10, 14], scales: [50, 100] },
  { id: "flur", say: (len) => `Der Flur der Schule ist ${len} lang.`, m: [15, 25], scales: [100, 200] },
  { id: "garage", say: (len) => `Die Garage ist ${len} lang.`, m: [4, 9], scales: [100, 50] },
  { id: "wohnzimmer", say: (len) => `Das Wohnzimmer ist ${len} lang.`, m: [4, 8], scales: [100, 100, 50] },
  { id: "spielplatz", say: (len) => `Der Spielplatz ist ${len} lang.`, m: [10, 25], scales: [100, 200] },
  { id: "pausenhalle", say: (len) => `Die Pausenhalle ist ${len} breit.`, m: [10, 20], scales: [100, 200] },
  { id: "aula", say: (len) => `Die Aula ist ${len} lang.`, m: [12, 24], scales: [100, 200] },
  { id: "lok", say: (len) => `Eine Lokomotive ist ${len} lang.`, m: [14, 20], scales: [50, 100, 200] },
  { id: "haus", say: (len) => `Das Haus deiner Familie ist ${len} breit.`, m: [8, 14], scales: [100, 50] },
  { id: "schulhof", say: (len) => `Der Schulhof ist ${len} lang.`, m: [40, 80], scales: [500, 1000] },
  { id: "sportplatz", say: (len) => `Der Sportplatz ist ${len} lang.`, m: [80, 120], scales: [1000] },
  { id: "parkplatz", say: (len) => `Der Parkplatz vor der Schule ist ${len} lang.`, m: [30, 60], scales: [500, 200] },
  { id: "kita", say: (len) => `Der Gruppenraum der Kita ist ${len} lang.`, m: [5, 10], scales: [50, 100] },
  { id: "keller", say: (len) => `Der Keller ist ${len} lang.`, m: [6, 12], scales: [50, 100] },
];

/** Sportfelder (Maße in m) mit Maßstäben – nur Kombinationen mit ganzen cm werden genutzt */
const FIELDS: { id: string; name: string; long: number; wide?: number; scales: number[]; about?: boolean; draw?: boolean }[] = [
  { id: "fussball", name: "Ein Fußballfeld", long: 100, wide: 70, scales: [500, 1000] },
  { id: "handball", name: "Ein Handballfeld", long: 40, wide: 20, scales: [200, 500] },
  { id: "volleyball", name: "Ein Volleyballfeld", long: 18, wide: 9, scales: [100, 200] },
  { id: "basketball", name: "Ein Basketballfeld", long: 28, wide: 15, scales: [100, 200] },
  { id: "tennis", name: "Ein Tennisplatz", long: 24, wide: 11, scales: [100, 200], about: true },
  { id: "schwimmbecken", name: "Das Schwimmbecken im Freibad", long: 50, wide: 25, scales: [200, 500] },
  { id: "lehrschwimmbecken", name: "Das Lehrschwimmbecken", long: 25, wide: 10, scales: [500] },
  { id: "beach", name: "Ein Beachvolleyballfeld", long: 16, wide: 8, scales: [100, 200] },
  { id: "schulhof", name: "Der Schulhof", long: 60, wide: 40, scales: [200, 500, 1000] },
  { id: "eishalle", name: "Die Eisfläche in der Eishalle", long: 60, wide: 30, scales: [200, 500, 1000] },
  { id: "reitplatz", name: "Der Reitplatz", long: 60, wide: 20, scales: [200, 500] },
  { id: "bolzplatz", name: "Der Bolzplatz", long: 40, wide: 20, scales: [200, 500] },
  { id: "klassenraum", name: "Euer Klassenraum", long: 9, wide: 7, scales: [50, 100], draw: true },
  { id: "zimmer", name: "Dein Zimmer", long: 5, wide: 4, scales: [50, 100], draw: true },
  { id: "wohnzimmer", name: "Das Wohnzimmer", long: 6, wide: 5, scales: [50, 100], draw: true },
  { id: "kueche", name: "Die Küche", long: 4, wide: 3, scales: [50, 100], draw: true },
  { id: "garage", name: "Die Doppelgarage", long: 6, wide: 6, scales: [50, 100], draw: true },
  { id: "keller", name: "Der Keller", long: 10, wide: 8, scales: [100, 200], draw: true },
  { id: "gruppenraum", name: "Der Gruppenraum der Kita", long: 8, wide: 6, scales: [50, 100], draw: true },
  { id: "aula", name: "Die Aula", long: 20, wide: 12, scales: [100, 200], draw: true },
  { id: "turnhalle", name: "Die Turnhalle", long: 30, wide: 20, scales: [200, 500], draw: true },
  { id: "parkplatz", name: "Der Parkplatz", long: 60, wide: 30, scales: [200, 500, 1000], draw: true },
  { id: "spielplatz", name: "Der Spielplatz", long: 30, wide: 20, scales: [200, 500], draw: true },
  { id: "garten", name: "Der Garten", long: 20, wide: 12, scales: [100, 200], draw: true },
  { id: "sportplatz", name: "Der Sportplatz der Schule", long: 100, wide: 60, scales: [500, 1000], draw: true },
  { id: "markt", name: "Der Marktplatz", long: 80, wide: 50, scales: [500, 1000], draw: true },
  { id: "camping", name: "Der Campingplatz", long: 100, wide: 60, scales: [500, 1000], draw: true },
  { id: "freibad", name: "Das Gelände des Freibads", long: 120, wide: 80, scales: [1000], draw: true },
  { id: "tiefgarage", name: "Die Tiefgarage", long: 40, wide: 20, scales: [200, 500], draw: true },
  { id: "schulgebaeude", name: "Das Schulgebäude", long: 60, wide: 15, scales: [500, 1000], draw: true },
  { id: "tennishalle", name: "Die Tennishalle", long: 36, wide: 18, scales: [200], draw: true },
  { id: "rugby", name: "Ein Rugbyfeld", long: 100, wide: 70, scales: [500, 1000], draw: true },
  { id: "reithalle", name: "Die Reithalle", long: 40, wide: 20, scales: [200, 500], draw: true },
  { id: "tanzsaal", name: "Der Tanzsaal", long: 20, wide: 10, scales: [100, 200], draw: true },
  { id: "supermarkt", name: "Der Supermarkt", long: 60, wide: 40, scales: [200, 500], draw: true },
  { id: "bauernhof", name: "Der Bauernhof", long: 50, wide: 30, scales: [200, 500], draw: true },
  { id: "weide", name: "Die Weide", long: 100, wide: 50, scales: [500, 1000], draw: true },
  { id: "acker", name: "Der Acker", long: 200, wide: 100, scales: [1000, 2000], draw: true },
  { id: "kirche", name: "Die Kirche", long: 40, wide: 20, scales: [200, 500], draw: true },
];

const STREETS: { id: string; say: (from: Place, to: Place, len: string) => string }[] = [
  { id: "stadtplan", say: (from, to, len) => `${von(from).replace(/^v/, "V")} ${zu(to)} sind es in Wirklichkeit ${len}.` },
  { id: "radweg", say: (from, to, len) => `Der Radweg ${von(from)} ${zu(to)} ist ${len} lang.` },
  { id: "fussweg", say: (from, to, len) => `Der Fußweg ${von(from)} ${zu(to)} ist ${len} lang.` },
];

const massstabWirklichkeitZuBild: BlockDef = {
  id: "massstab-wirklichkeit-zu-bild",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 1) {
      // Stufe 1: die wirkliche Länge steht schon in cm – nur durch die Maßstabszahl teilen, keine Umrechnung
      const item = pick(rng, REAL_L1.filter((entry) => entry.scales.some((sc) => sc <= 200) && entry.m[0] * 100 <= 3000));
      let scale = 100;
      let m = item.m[0];
      let len = m;
      for (let attempt = 0; attempt < 200; attempt++) {
        scale = pick(rng, item.scales.filter((sc) => sc <= 200));
        m = randInt(rng, item.m[0], Math.min(item.m[1], 30));
        len = (m * 100) / scale;
        if (Number.isInteger(len) && len >= 3 && len <= 30) break;
      }
      const cm = m * 100;
      return {
        context: "plan: " + item.id,
        intro: [text(`${item.say(`${fmt(cm)} cm`)} Zeichne einen Plan im Maßstab 1 : ${fmt(scale)}.`), fromRealPic("auf dem Plan", `${fmt(cm)} cm`, `: ${fmt(scale)}`)],
        steps: [{
          instruction: "Wie lang wird die Strecke auf dem Plan?",
          content: [
            text("Auf dem Plan: ", numW(len, { unit: "cm", avoid: [cm], mistakes: [
              mk(cm, `Auf dem Plan ist alles ${fmt(scale)}-mal kleiner. Teile durch die Maßstabszahl.`, `Das ist noch die Länge in Wirklichkeit. Beim Maßstab 1 : ${fmt(scale)} ist auf dem Plan alles ${fmt(scale)}-mal kleiner.`,
                { tag: "nicht geteilt", rule: R_DIV1, next: "Teile die Länge durch die Maßstabszahl.", row: 1, short: `Das ist noch die Wirklichkeit – es fehlt : ${fmt(scale)}.` }),
              mk(cm * scale, "Auf dem Plan wird alles kleiner, nicht größer. Teile durch die Maßstabszahl.", "Du hast mit der Maßstabszahl malgenommen. Ein Plan ist aber kleiner als die Wirklichkeit.",
                { tag: "malgenommen", rule: R_DIV1, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: 0, short: "Auf den Plan: teilen, nicht mal." }),
              mk(len * 10, "Da ist eine Null zu viel.", `1 : ${fmt(scale)} heißt: Auf dem Plan ist alles ${fmt(scale)}-mal kleiner. Bei dir ist am Ende eine Null zu viel übrig.`,
                { tag: "Null zu viel", rule: R_DIV1, next: "Prüfe beim Teilen die Nullen.", row: 1, short: `${fmt(cm)} cm : ${fmt(scale)} = ${fmt(len)} cm.` }),
              mk(len / 10, "Da fehlt eine Null.", `1 : ${fmt(scale)} heißt: Auf dem Plan ist alles ${fmt(scale)}-mal kleiner. Bei dir ist eine Null zu viel weggefallen.`,
                { tag: "Null fehlt", rule: R_DIV1, next: "Prüfe beim Teilen die Nullen.", row: 1, short: `${fmt(cm)} cm : ${fmt(scale)} = ${fmt(len)} cm.` }),
              ...(scale !== 100 ? [mk(m, "Das passt nur beim Maßstab 1 : 100.", `Du hast durch 100 geteilt. Das gilt nur bei 1 : 100. Hier ist die Maßstabszahl eine andere.`,
                { tag: "wie bei 1 : 100", rule: R_DIV1, next: "Teile durch die Maßstabszahl aus dem Maßstab.", row: 1, short: `Bei 1 : ${fmt(scale)}: ${fmt(cm)} cm : ${fmt(scale)}.` })] : []),
            ] })),
          ],
          hint: `Auf dem Plan ist alles ${fmt(scale)}-mal kleiner. Wird ${fmt(cm)} cm größer oder kleiner, und durch welche Zahl teilst du?`,
          explanation: `${fmt(cm)} cm : ${fmt(scale)} = ${fmt(len)} cm`,
          worked: [
            WC("Maßstab lesen", `1 : ${fmt(scale)} heißt: Auf dem Plan ist alles ${fmt(scale)}-mal kleiner als in Wirklichkeit. Also teilst du.`, [`${fmt(scale)} cm → 1 cm auf dem Plan`]),
            WC("Auf dem Plan", scale === 100 ? "Durch 100 heißt: zwei Nullen streichen." : scale === 10 ? "Durch 10 heißt: eine Null streichen." : `Teile durch ${fmt(scale)}.`, [`${fmt(cm)} cm : ${fmt(scale)} = **${fmt(len)} cm**`]),
          ],
        }],
      };
    }
    if (level === 2) {
      for (let attempt = 0; attempt < 50; attempt++) {
        const field = pick(rng, FIELDS);
        const scale = pick(rng, field.scales);
        const canWide = field.wide !== undefined && (field.wide * 100) % scale === 0;
        const mode = canWide ? pick(rng, ["lang", "breit", "both", "both"]) : "lang";
        if (mode !== "breit" && (field.long * 100) % scale !== 0) continue;
        const both = mode === "both";
        const dims = both ? [{ word: "lang", m: field.long }, { word: "breit", m: field.wide! }] : mode === "breit" ? [{ word: "breit", m: field.wide! }] : [{ word: "lang", m: field.long }];
        const phrase = dims.map((dim) => `${field.about ? "etwa " : ""}${dim.m} m ${dim.word}`).join(" und ");
        const retryCm = dims.map((dim) => `${dim.m} m sind ${fmt(dim.m * 100)} cm`).join(" und ");
        return {
          context: "sport: " + field.id,
          intro: [text(`${field.name} ist ${phrase}. Du zeichnest den Grundriss im Maßstab ${scaleText(scale)} ins Heft.`), fromRealPic("im Heft", `${dims[0].m} m`, `: ${fmt(scale)}`)],
          steps: [{
            instruction: both ? `Wie lang und wie breit wird ${field.draw ? "die Zeichnung" : "das Feld"} im Heft?` : mode === "breit" ? `Wie breit wird ${field.draw ? "die Zeichnung" : "das Feld"} im Heft?` : `Wie lang wird ${field.draw ? "die Zeichnung" : "das Feld"} im Heft?`,
            content: dims.map((dim, d) => {
              // Zeilen im Lösungsweg: 0 = Maßstab lesen, je Maß „in cm“ und „im Heft“
              const cmRow = 1 + 2 * d;
              const heftRow = 2 + 2 * d;
              const heft = (dim.m * 100) / scale;
              const right = `${fmt(dim.m * 100)} cm : ${fmt(scale)} = ${fmt(heft)} cm.`;
              return text(`${dim.word === "lang" ? "Länge" : "Breite"} im Heft: `, numW((dim.m * 100) / scale, { unit: "cm", avoid: dims.map((other) => (other.m * 100) / scale), fallback: [
                mk(dim.m * 100 - scale, "Nicht abziehen – teilen.", "Du hast die Maßstabszahl abgezogen. Der Maßstab sagt aber, wie oft die Zeichnung kleiner ist als das Feld – das ist Teilen, nicht Abziehen.",
                  { tag: "abgezogen", rule: R_TIMES, next: "Teile die Länge in cm durch die Maßstabszahl.", row: heftRow, short: `Geteilt, nicht minus: ${right}` }),
              ], mistakes: [
                mk(dim.m * 100, "Das ist die wirkliche Länge in cm. Teile noch durch die Maßstabszahl.", `Das Umrechnen in cm ist richtig. Das ist aber die Länge in Wirklichkeit. Im Heft ist alles ${fmt(scale)}-mal kleiner.`,
                  { tag: "nicht geteilt", rule: R_DIV, next: "Teile noch durch die Maßstabszahl.", row: heftRow, short: `Es fehlt noch : ${fmt(scale)}.` }),
                mk(dim.m / scale, "Rechne zuerst in cm um, dann teile.", "Du hast die Meter-Zahl geteilt. Das Ergebnis soll aber in cm sein.",
                  { tag: "nicht in cm", rule: R_DIV, next: "Rechne die Meter zuerst in cm um (1 m = 100 cm) und teile dann durch die Maßstabszahl.", row: cmRow, short: `Erst in cm: ${dim.m} m = ${fmt(dim.m * 100)} cm.` }),
                mk(dim.m * 100 * scale, "Im Heft wird alles kleiner, nicht größer.", "Du hast mit der Maßstabszahl malgenommen. Die Zeichnung im Heft ist aber viel kleiner als das echte Feld.",
                  { tag: "malgenommen", rule: R_DIV, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: heftRow, short: `Geteilt, nicht mal: ${right}` }),
                mk(dim.m * scale, "Im Heft wird alles kleiner – und rechne zuerst in cm um.", "Du hast die Meter-Zahl mit der Maßstabszahl malgenommen. Im Heft ist aber alles kleiner.",
                  { tag: "mal statt geteilt", rule: R_DIV, next: "Rechne die Meter in cm um und teile dann durch die Maßstabszahl.", row: cmRow, short: `Erst in cm, dann teilen: ${right}` }),
                ...(scale >= 200 && ((dim.m * 100) / Number(String(scale)[0])) % 1 === 0 ? [mk((dim.m * 100) / Number(String(scale)[0]), "Teile durch die ganze Maßstabszahl.", `Du hast nur durch ${String(scale)[0]} geteilt. Die Maßstabszahl ist aber ${fmt(scale)}.`,
                  { tag: "nicht ganz geteilt", rule: "Teile immer durch die ganze Maßstabszahl.", next: "Teile durch die ganze Zahl – zum Beispiel erst durch die erste Ziffer und dann noch Nullen streichen.", row: heftRow, short: `Durch ${fmt(scale)} teilen, nicht nur durch ${String(scale)[0]}.` })] : []),
                mk(dim.m, "Das ist die Zahl in Metern – rechne mit dem Maßstab.", `Du hast die Meter-Zahl einfach als cm abgeschrieben. Das passt nur beim Maßstab 1 : 100. Hier ist die Maßstabszahl eine andere.`,
                  { tag: "wie bei 1 : 100", rule: R_DIV, next: "Rechne in cm um und teile durch die Maßstabszahl.", row: heftRow, short: `Bei ${scaleText(scale)}: ${right}` }),
                mk(heft * 10, "Da ist eine Null zu viel.", "Bei dir ist am Ende eine Null zu viel übrig – beim Umrechnen in cm oder beim Teilen.",
                  { tag: "Null zu viel", rule: R_DIV, next: "Prüfe beide Schritte: die Meter in cm umrechnen (1 m = 100 cm), dann durch die Maßstabszahl teilen.", row: heftRow, short: `Eine Null zu viel: ${right}` }),
                mk(heft / 10, "Da fehlt eine Null.", "Bei dir ist eine Null zu viel weggefallen – beim Umrechnen in cm oder beim Teilen.",
                  { tag: "Null fehlt", rule: R_DIV, next: "Prüfe beide Schritte: die Meter in cm umrechnen (1 m = 100 cm), dann durch die Maßstabszahl teilen.", row: heftRow, short: `Eine Null zu wenig: ${right}` }),
              ] }));
            }),
            hint: `Rechne zuerst ${dims.map((dim) => `${dim.m} m`).join(" und ")} in cm um. Wie viele Zentimeter sind das?`,
            hintRetry: `${retryCm}. Wie oft passt ${fmt(scale)} in ${dims.length > 1 ? "jede dieser Zahlen" : "diese Zahl"}?`,
            explanation: dims.map((dim) => `${dim.m} m = ${fmt(dim.m * 100)} cm; ${fmt(dim.m * 100)} cm : ${fmt(scale)} = ${fmt((dim.m * 100) / scale)} cm`).join("; "),
            worked: [
              WC("Maßstab lesen", `Im Heft ist alles ${fmt(scale)}-mal kleiner als in Wirklichkeit. Also teilst du – vorher in cm umrechnen.`, [`${fmt(scale)} cm → 1 cm im Heft`]),
              ...dims.flatMap((dim) => {
                const name = dim.word === "lang" ? "Länge" : "Breite";
                return [
                  WC(`${name} in cm`, "1 m = 100 cm: zwei Nullen anhängen.", [`${dim.m} m = ${fmt(dim.m * 100)} cm`]),
                  WC(`${name} im Heft`, `Teile durch ${fmt(scale)}.`, [`${fmt(dim.m * 100)} cm : ${fmt(scale)} = **${fmt((dim.m * 100) / scale)} cm**`]),
                ];
              }),
            ],
          }],
        };
      }
      throw new Error("massstab-wirklichkeit-zu-bild: kein Feld gefunden");
    }
    const { scale, map, places: mapPlaces } = mapFor(rng, [10_000, 20_000, 25_000, 50_000, 100_000]);
    const [from, to] = sample(rng, mapPlaces, 2);
    const mapMm = pick(rng, [CM * randInt(rng, 1, 12), CM * randInt(rng, 1, 9) + 5]);
    const realMm = mapMm * scale;
    const realLabel = realMm % KM === 0 || (realMm >= KM && realMm % (KM / 10) === 0 && rng() < 0.5)
      ? `${fmt(realMm / KM)} km`
      : `${fmt(realMm / M)} m`;
    const street = pick(rng, STREETS);
    return {
      context: "karte: " + map,
      intro: [text(`${street.say(from, to, realLabel)} Wie lang ist die Strecke auf ${dative(map)} (Maßstab ${scaleText(scale)})?`)],
      steps: [{
        instruction: "Berechne die Länge auf der Karte.",
        content: [text("Auf der Karte: ", numW(mapMm / CM, { unit: "cm", fallback: [
          mk((mapMm / CM) * 100, "Da sind zwei Nullen zu viel.", "Bei dir sind am Ende zwei Nullen zu viel übrig – beim Umrechnen in cm oder beim Teilen.",
            { tag: "zwei Nullen zu viel", rule: R_DIV, next: `Prüfe die Umrechnung in cm (1 m = 100 cm${realLabel.endsWith("km") ? ", 1 km = 1000 m" : ""}) und teile dann durch die ganze Maßstabszahl.`, row: 2, short: `${fmt(realMm / CM)} cm : ${fmt(scale)} – zwei Nullen zu viel.` }),
        ], mistakes: [
          mk(realMm / CM, "Das ist die wirkliche Länge in cm. Teile noch durch die Maßstabszahl.", "Das Umrechnen in cm stimmt. Das ist aber die Länge in Wirklichkeit. Auf der Karte ist alles viel kleiner.",
            { tag: "nicht geteilt", rule: R_DIV, next: "Teile noch durch die Maßstabszahl.", row: 2, short: `Es fehlt noch : ${fmt(scale)}.` }),
          mk((realMm / CM) * scale, "Auf der Karte wird alles kleiner, nicht größer.", "Du hast mit der Maßstabszahl malgenommen. Die Karte ist aber viel kleiner als die Wirklichkeit.",
            { tag: "malgenommen", rule: R_DIV, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: 1, short: `Auf die Karte: durch ${fmt(scale)}, nicht mal.` }),
          mk((mapMm / CM) * 10, mapMm % CM ? "Das Komma steht an der falschen Stelle." : "Da ist eine Null zu viel.", mapMm % CM ? "Bei dir ist das Komma um eine Stelle nach rechts verrutscht." : "Bei dir ist am Ende eine Null zu viel übrig.",
            { tag: mapMm % CM ? "Komma verrutscht" : "Null zu viel", rule: R_DIV, next: `Prüfe beide Schritte: die wirkliche Länge in cm umrechnen (1 m = 100 cm${realLabel.endsWith("km") ? ", 1 km = 1000 m" : ""}), dann durch die Maßstabszahl teilen.`, row: 2, short: mapMm % CM ? "Das Komma ist eine Stelle zu weit rechts." : "Eine Null zu viel." }),
          mk((mapMm / CM) / 10, mapMm % CM ? "Das Komma steht an der falschen Stelle." : "Da fehlt eine Null.", mapMm % CM ? "Bei dir ist das Komma um eine Stelle nach links verrutscht." : "Bei dir ist eine Null zu viel weggefallen.",
            { tag: mapMm % CM ? "Komma verrutscht" : "Null fehlt", rule: R_DIV, next: `Prüfe beide Schritte: die wirkliche Länge in cm umrechnen (1 m = 100 cm${realLabel.endsWith("km") ? ", 1 km = 1000 m" : ""}), dann durch die Maßstabszahl teilen.`, row: 2, short: mapMm % CM ? "Das Komma ist eine Stelle zu weit links." : "Eine Null zu wenig." }),
          ...(realLabel.endsWith("km") ? [mk(realMm / M / scale, "Rechne zuerst in cm um.", "Du hast die Meter-Zahl durch die Maßstabszahl geteilt. Die Maßstabszahl gilt aber für cm.",
            { tag: "nicht in cm", rule: R_DIV, next: "Rechne die wirkliche Länge zuerst in cm um und teile dann.", row: 0, short: `Erst in cm: ${realLabel} = ${fmt(realMm / CM)} cm.` })] : []),
        ] }))],
        hint: `Wie viele Zentimeter sind ${realLabel}?`,
        hintRetry: `${realLabel} sind ${fmt(realMm / CM)} cm. Wie oft passt ${fmt(scale)} in diese Zahl?`,
        explanation: `${realLabel} = ${fmt(realMm / CM)} cm; ${fmt(realMm / CM)} cm : ${fmt(scale)} = ${cmText(mapMm)}`,
        worked: [
          WC("In cm umrechnen", realLabel.endsWith("km") ? "Der Maßstab rechnet mit cm. 1 km = 1000 m, 1 m = 100 cm." : "Der Maßstab rechnet mit cm. 1 m = 100 cm.",
            realLabel.endsWith("km") ? [`${realLabel} = ${fmt(realMm / M)} m`, `= ${fmt(realMm / CM)} cm`] : [`${realLabel} = ${fmt(realMm / CM)} cm`]),
          WC("Maßstab lesen", `Auf der Karte ist alles ${fmt(scale)}-mal kleiner. Also teilst du.`, [`${fmt(scale)} cm → 1 cm auf der Karte`]),
          WC("Auf der Karte", `Teile durch ${fmt(scale)}.`, [`${fmt(realMm / CM)} cm : ${fmt(scale)} = **${cmText(mapMm)}**`]),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// massstab-tabelle

interface Row { scale: number; mapMm: number; realMm: number; realUnit: "m" | "km" }

function tableRow(rng: Rng, scale: number): Row {
  for (let i = 0; i < 50; i++) {
    const mapMm = CM * randInt(rng, 1, 15);
    const realMm = mapMm * scale;
    if (realMm % M === 0) return { scale, mapMm, realMm, realUnit: realMm % KM === 0 ? "km" : "m" };
  }
  return { scale, mapMm: 20 * CM, realMm: 20 * CM * scale, realUnit: "m" };
}

const TABLE_SCALES = [100, 200, 500, 1000, 10_000, 25_000, 50_000, 100_000, 200_000];

const realValue = (row: Row) => (row.realUnit === "km" ? row.realMm / KM : row.realMm / M);

/** Lücke „in Wirklichkeit in cm“: Länge auf Karte/Plan mal Maßstabszahl (where: „auf der Karte“ bzw. „auf dem Plan“) */
function realCmGap(mapMm: number, scale: number, at: number, where: string): Inline {
  const cm = (mapMm * scale) / CM;
  const mapCm = mapMm / CM;
  return numW(cm, { unit: "cm", mistakes: [
    mk(cm * 10, "Da ist eine Null zu viel.", `Beim Malnehmen ${fmt(mapCm)} · ${fmt(scale)} ist eine Null zu viel dazugekommen.`,
      { tag: "Null zu viel", rule: "Erst ohne die Nullen rechnen, dann alle Nullen anhängen.", next: "Rechne zuerst ohne die Nullen und hänge sie am Ende alle wieder an.", row: at, short: "Eine Null zu viel angehängt." }),
    mk(cm / 10, "Da fehlt eine Null.", `Beim Malnehmen ${fmt(mapCm)} · ${fmt(scale)} ist eine Null verloren gegangen.`,
      { tag: "Null fehlt", rule: "Erst ohne die Nullen rechnen, dann alle Nullen anhängen.", next: "Rechne zuerst ohne die Nullen und hänge sie am Ende alle wieder an.", row: at, short: "Eine Null zu wenig angehängt." }),
    mk(scale, `Das ist nur 1 cm ${where}.`, `${fmt(scale)} cm gehören zu 1 cm ${where}. Die Strecke ${where} ist aber ${cmText(mapMm)} lang.`,
      { tag: "nur 1 cm", rule: R_MUL, next: `Nimm die ganze Länge ${where} mal die Maßstabszahl.`, row: at, short: `Das gilt für 1 cm – die Strecke ist ${cmText(mapMm)} lang.` }),
  ] });
}

/** Lücke „in m“: die cm-Zahl aus der Spalte davor durch 100 */
function realMGap(realMm: number, at: number): Inline {
  const cm = realMm / CM;
  return numW(realMm / M, { unit: "m", mistakes: [
    mk(cm, "Das sind noch Zentimeter. Wandle sie in Meter um.", "Du hast die Zahl aus der cm-Spalte übernommen. Für cm in m teilst du durch 100, dann wird die Zahl kleiner.",
      { tag: "noch cm", rule: R_CM_M, next: "Teile die Zahl aus der cm-Spalte durch 100.", row: at, short: "Die cm-Zahl ist noch durch 100 zu teilen." }),
    mk(cm / 10, "Von cm in m durch 100 teilen, nicht durch 10.", "Für cm in m teilst du durch 100. Du hast nur durch 10 geteilt.",
      { tag: "nur durch 10", rule: R_CM_M, next: "Streiche bei der cm-Zahl zwei Nullen.", row: at, short: "Zwei Nullen streichen, nicht eine." }),
    mk(cm / 1000, "Von cm in m durch 100 teilen, nicht durch 1000.", "Für cm in m teilst du durch 100. Du hast durch 1000 geteilt.",
      { tag: "durch 1000", rule: R_CM_M, next: "Streiche bei der cm-Zahl nur zwei Nullen.", row: at, short: "Zwei Nullen streichen, nicht drei." }),
  ] });
}

/** Stufe 1: nur Planmaßstäbe, ganze Meter; erste Zeile ist ein ausgefülltes Beispiel mit 1 : 100 */
const EASY_TABLE_SCALES = [200, 500, 1000];

const massstabTabelle: BlockDef = {
  id: "massstab-tabelle",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 3) {
      const scales = sample(rng, [10_000, 20_000, 25_000, 50_000, 100_000, 200_000], pick(rng, [2, 3]));
      const rows = scales.map((scale) => {
        const perKm = KM / scale;
        const mapMm = perKm * randInt(rng, 1, Math.max(1, Math.floor(150 / perKm)));
        return { scale, mapMm, realMm: mapMm * scale };
      });
      return {
        steps: [{
          instruction: "Ergänze die wirkliche Länge in cm, in m und in km.",
          content: [{
            t: "table",
            head: [["Maßstab"], ["auf der Karte"], ["in Wirklichkeit in cm"], ["in m"], ["in km"]],
            rows: rows.map((row, i) => {
              const m = row.realMm / M;
              const km = row.realMm / KM;
              // Zeile im Lösungsweg: 0 = So gehst du vor, danach eine Zeile je Tabellenzeile
              const at = 1 + i;
              return [
                [scaleText(row.scale)], [cmText(row.mapMm)],
                [realCmGap(row.mapMm, row.scale, at, "auf der Karte")],
                [realMGap(row.realMm, at)],
                [numW(km, { unit: "km", mistakes: [
                  mk(m, "Das sind noch Meter. Wandle diese Angabe in Kilometer um.", "Du hast die Zahl aus der m-Spalte übernommen. Von Metern zu Kilometern wird die Zahl kleiner.",
                    { tag: "noch Meter", rule: R_M_KM, next: "Teile die Zahl aus der m-Spalte durch 1000.", row: at, short: "Die m-Zahl ist noch durch 1000 zu teilen." }),
                  mk(m / 100, "Von m in km durch 1000 teilen, nicht durch 100.", "Für Meter zu Kilometer teilst du durch 1000. Du hast nur durch 100 geteilt.",
                    { tag: "nur durch 100", rule: R_M_KM, next: "Streiche bei der m-Zahl drei Nullen.", row: at, short: "Drei Nullen streichen, nicht zwei." }),
                  mk(m / 10, "Von m in km durch 1000 teilen, nicht durch 10.", "Für Meter zu Kilometer teilst du durch 1000. Du hast nur durch 10 geteilt.",
                    { tag: "nur durch 10", rule: R_M_KM, next: "Streiche bei der m-Zahl drei Nullen.", row: at, short: "Drei Nullen streichen, nicht eine." }),
                ] })],
              ];
            }),
          }],
          hint: `Beginne mit ${scaleText(rows[0].scale)}: ${cmText(rows[0].mapMm)} auf der Karte. Wie viele cm sind das in Wirklichkeit?`,
          explanation: rows.map((row) => `${cmText(row.mapMm)} · ${fmt(row.scale)} = ${fmt(row.realMm / CM)} cm = ${fmt(row.realMm / M)} m = ${fmt(row.realMm / KM)} km`).join("; "),
          worked: [
            WC("So gehst du vor", "Kartenlänge mal Maßstabszahl gibt cm. Dann zwei Nullen weg für m, noch drei für km.", ["cm : 100 = m", "m : 1000 = km"]),
            ...rows.map((row) => WC(scaleText(row.scale), `${cmText(row.mapMm)} auf der Karte, mal ${fmt(row.scale)}.`,
              [`${cmText(row.mapMm)} · ${fmt(row.scale)} = **${fmt(row.realMm / CM)} cm**`, `= **${fmt(row.realMm / M)} m**`, `= **${fmt(row.realMm / KM)} km**`])),
          ],
        }],
      };
    }
    if (level === 1) {
      // Einstieg: zwei kleine Schritte in eigenen Spalten (mal Maßstabszahl → cm, dann : 100 → m), Beispielzeile oben
      const example = { scale: 100, mapMm: CM * randInt(rng, 2, 9) };
      const rows = EASY_TABLE_SCALES.map((scale) => ({ scale, mapMm: CM * randInt(rng, 2, 9) }));
      const mapCm = (mm: number) => fmt(mm / CM);
      return {
        steps: [{
          instruction: "Ergänze die Tabelle. Die erste Zeile ist ein Beispiel.",
          content: [{
            t: "table",
            head: [["Maßstab"], ["auf dem Plan"], ["in Wirklichkeit in cm"], ["in m"]],
            rows: [
              [[`${scaleText(example.scale)} (Beispiel)`], [cmText(example.mapMm)], [`${fmt((example.mapMm * example.scale) / CM)} cm`], [`${fmt((example.mapMm * example.scale) / M)} m`]],
              ...rows.map((row, i) => [[scaleText(row.scale)], [cmText(row.mapMm)], [realCmGap(row.mapMm, row.scale, 2 + i, "auf dem Plan")], [realMGap(row.mapMm * row.scale, 2 + i)]]),
            ],
          }],
          hint: `Was ergibt ${cmText(rows[0].mapMm)} auf dem Plan mal ${fmt(rows[0].scale)}?`,
          explanation: rows.map((row) => `${cmText(row.mapMm)} · ${fmt(row.scale)} = ${fmt((row.mapMm * row.scale) / CM)} cm = ${fmt((row.mapMm * row.scale) / M)} m`).join("; "),
          worked: [
            WC("So gehst du vor", "Erst mal Maßstabszahl, dann in Meter.", ["Plan · Maßstabszahl = cm in Wirklichkeit", "cm : 100 = m"]),
            WC(`Beispiel ${scaleText(example.scale)}`, `${cmText(example.mapMm)} auf dem Plan, mal ${fmt(example.scale)}.`,
              [`${mapCm(example.mapMm)} cm · ${fmt(example.scale)} = ${fmt((example.mapMm * example.scale) / CM)} cm`, `= ${fmt((example.mapMm * example.scale) / M)} m`]),
            ...rows.map((row) => WC(scaleText(row.scale), `${cmText(row.mapMm)} auf dem Plan, mal ${fmt(row.scale)}. Dann zwei Nullen weg.`,
              [`${mapCm(row.mapMm)} cm · ${fmt(row.scale)} = **${fmt((row.mapMm * row.scale) / CM)} cm**`, `= **${fmt((row.mapMm * row.scale) / M)} m**`])),
          ],
        }],
      };
    }
    const scales = sample(rng, TABLE_SCALES, 3).sort((a, b) => a - b);
    const rows = scales.map((scale) => tableRow(rng, scale));
    const missingMap = rows.map((_, i) => level === 2 && (i === 0 ? rng() < 0.5 : rng() < 0.5));
    if (level === 2 && missingMap.every(Boolean)) missingMap[0] = false;
    if (level === 2 && !missingMap.some(Boolean)) missingMap[randInt(rng, 0, rows.length - 1)] = true;
    // at = Zeile im Lösungsweg (0 = So gehst du vor, danach eine Zeile je Tabellenzeile)
    const realMistake = (row: Row, at: number): Mistake[] => {
      const value = realValue(row);
      const other = row.realUnit === "km" ? row.realMm / M : row.realMm / KM;
      const km = row.realUnit === "km";
      return [
        mk(row.realMm / CM, "Das sind Zentimeter. Rechne noch in die Einheit der Tabelle um.", `Kartenlänge mal Maßstabszahl ist richtig – das Ergebnis ist aber noch in cm. Gefragt ist ${row.realUnit}.`,
          { tag: "noch cm", rule: km ? R_CM_KM : R_CM_M, next: km ? "Streiche zwei Nullen (cm → m) und noch drei (m → km)." : "Streiche zwei Nullen (cm → m).", row: at, short: `${fmt(row.realMm / CM)} cm sind noch in ${row.realUnit} umzurechnen.` }),
        mk(other, `Achte auf die Einheit: In der Tabelle steht ${row.realUnit}.`, `Du hast in ${km ? "m" : "km"} umgerechnet. In der Tabelle steht aber ${row.realUnit}.`,
          { tag: km ? "noch Meter" : "km statt m", rule: km ? R_M_KM : R_CM_M, next: km ? "Rechne noch von m in km um." : "Rechne nur von cm in m um.", row: at, short: `Gefragt war ${row.realUnit}, nicht ${km ? "m" : "km"}.` }),
        mk(value * 10, "Da ist eine Null zu viel.", "Bei dir ist eine Null zu viel übrig – beim Malnehmen oder beim Umrechnen.",
          { tag: "Null zu viel", rule: km ? R_CM_KM : R_CM_M, next: `Prüfe beide Schritte: Kartenlänge mal Maßstabszahl (in cm), dann in ${row.realUnit} umrechnen.`, row: at, short: "Eine Null zu viel." }),
        mk(value / 10, "Da fehlt eine Null.", "Bei dir ist eine Null zu viel weggefallen – beim Malnehmen oder beim Umrechnen.",
          { tag: "Null fehlt", rule: km ? R_CM_KM : R_CM_M, next: `Prüfe beide Schritte: Kartenlänge mal Maßstabszahl (in cm), dann in ${row.realUnit} umrechnen.`, row: at, short: "Eine Null zu wenig." }),
        mk(km ? row.scale / 100_000 : row.scale / 100, "Das ist nur 1 cm auf der Karte.", "Du hast nur ausgerechnet, wie lang 1 cm auf der Karte in Wirklichkeit ist. Die Strecke auf der Karte ist aber länger.",
          { tag: "nur 1 cm", rule: R_MUL, next: "Nimm die Kartenlänge mit der Maßstabszahl mal und rechne dann um.", row: at, short: `Das gilt für 1 cm – die Strecke ist ${cmText(row.mapMm)} lang.` }),
      ];
    };
    const mapMistake = (row: Row, at: number): Mistake[] => {
      const mapCm = row.mapMm / CM;
      const toCm = `die wirkliche Länge in cm umrechnen (1 m = 100 cm${row.realUnit === "km" ? ", 1 km = 1000 m" : ""})`;
      const right = `${fmt(row.realMm / CM)} cm : ${fmt(row.scale)} = ${cmText(row.mapMm)}.`;
      return [
        mk(row.realMm / CM, "Das ist die wirkliche Länge in cm. Teile noch durch die Maßstabszahl.", "Das Umrechnen in cm stimmt. Das ist aber die Länge in Wirklichkeit. Auf der Karte ist alles viel kleiner.",
          { tag: "nicht geteilt", rule: R_DIV, next: "Teile noch durch die Maßstabszahl.", row: at, short: `Es fehlt noch : ${fmt(row.scale)}.` }),
        mk(realValue(row), `Das ist die wirkliche Länge in ${row.realUnit}.`, "Du hast die wirkliche Länge abgeschrieben. Gesucht ist die Länge auf der Karte.",
          { tag: "abgeschrieben", rule: R_DIV, next: `${capitalize(toCm)} und durch die Maßstabszahl teilen.`, row: at, short: right }),
        mk((row.realMm / CM) * row.scale, "Auf der Karte wird alles kleiner, nicht größer.", "Du hast mit der Maßstabszahl malgenommen. Die Karte ist aber viel kleiner als die Wirklichkeit.",
          { tag: "malgenommen", rule: R_DIV, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: at, short: `Geteilt, nicht mal: ${right}` }),
        mk(mapCm * 10, "Da ist eine Null zu viel.", "Bei dir ist am Ende eine Null zu viel übrig – beim Umrechnen in cm oder beim Teilen.",
          { tag: "Null zu viel", rule: R_DIV, next: `Prüfe beide Schritte: ${toCm}, dann durch die Maßstabszahl teilen.`, row: at, short: `Eine Null zu viel: ${right}` }),
        mk(mapCm / 10, "Da fehlt eine Null.", "Bei dir ist eine Null zu viel weggefallen – beim Umrechnen in cm oder beim Teilen.",
          { tag: "Null fehlt", rule: R_DIV, next: `Prüfe beide Schritte: ${toCm}, dann durch die Maßstabszahl teilen.`, row: at, short: `Eine Null zu wenig: ${right}` }),
      ];
    };
    const cell = (row: Row, i: number): Inline[][] => missingMap[i]
      ? [[scaleText(row.scale)], [numW(row.mapMm / CM, { unit: "cm", mistakes: mapMistake(row, 1 + i) })], [`${fmt(realValue(row))} ${row.realUnit}`]]
      : [[scaleText(row.scale)], [cmText(row.mapMm)], [numW(realValue(row), { unit: row.realUnit, mistakes: realMistake(row, 1 + i) })]];
    const firstMissing = missingMap.indexOf(true);
    const firstRow = rows[firstMissing];
    const hint = missingMap[firstMissing]
      ? `${scaleText(firstRow.scale)}: In Zeile ${firstMissing + 1} fehlt die Kartenlänge, in Wirklichkeit sind es ${fmt(realValue(firstRow))} ${firstRow.realUnit}. Wie viele Zentimeter sind das?`
      : `${scaleText(firstRow.scale)}: In Zeile ${firstMissing + 1} fehlt die Wirklichkeit, auf der Karte sind es ${cmText(firstRow.mapMm)}. Was rechnest du mit ${fmt(firstRow.scale)}?`;
    const hintRetry = missingMap[firstMissing]
      ? `${fmt(realValue(firstRow))} ${firstRow.realUnit} sind ${fmt(firstRow.realMm / CM)} cm. Wie oft passt ${fmt(firstRow.scale)} in diese Länge?`
      : `${cmText(firstRow.mapMm)} · ${fmt(firstRow.scale)} = ${fmt(firstRow.realMm / CM)} cm. Wie viele ${firstRow.realUnit} sind das?`;
    return {
      steps: [{
        instruction: "Ergänze die fehlenden Längen.",
        content: [{ t: "table", head: [["Maßstab"], ["auf der Karte"], ["in Wirklichkeit"]], rows: rows.map(cell) }],
        hint,
        hintRetry,
        explanation: rows.map((row) => `${cmText(row.mapMm)} · ${fmt(row.scale)} = ${fmt(row.realMm / CM)} cm = ${fmt(realValue(row))} ${row.realUnit}`).join("; "),
        worked: [
          WC("So gehst du vor", "Fehlt die Wirklichkeit: mal Maßstabszahl, dann umrechnen. Fehlt die Kartenlänge: erst in cm, dann durch die Maßstabszahl.",
          ["100 cm = 1 m", "1000 m = 1 km"]),
          ...rows.map((row, i) => (missingMap[i]
            ? WC(scaleText(row.scale), "Wirkliche Länge in cm umrechnen, dann durch die Maßstabszahl teilen.",
              [`${fmt(realValue(row))} ${row.realUnit} = ${fmt(row.realMm / CM)} cm`, `${fmt(row.realMm / CM)} cm : ${fmt(row.scale)} = **${cmText(row.mapMm)}**`])
            : WC(scaleText(row.scale), `${cmText(row.mapMm)} auf der Karte, mal ${fmt(row.scale)}. Dann in ${row.realUnit} umrechnen.`,
              [`${cmText(row.mapMm)} · ${fmt(row.scale)} = ${fmt(row.realMm / CM)} cm`, `= **${fmt(realValue(row))} ${row.realUnit}**`]))),
        ],
      }],
    };
  },
};

// ---------------------------------------------------------------------------
// massstab-modelle

const DOLLHOUSE: { id: ScalePicName; name: string; word: string; realCm: number[] }[] = [
  { id: "tisch", name: "der Tisch", word: "hoch", realCm: [70, 80] },
  { id: "bett", name: "das Bett", word: "lang", realCm: [180, 190, 200] },
  { id: "tuer", name: "die Tür", word: "hoch", realCm: [200, 210] },
  { id: "schrank", name: "der Schrank", word: "hoch", realCm: [180, 200, 220] },
  { id: "sofa", name: "das Sofa", word: "lang", realCm: [180, 200, 220, 240] },
  { id: "fenster", name: "das Fenster", word: "hoch", realCm: [120, 130, 140, 150] },
  { id: "stuhl", name: "der Stuhl", word: "hoch", realCm: [80, 90, 100] },
  { id: "regal", name: "das Regal", word: "hoch", realCm: [150, 160, 180] },
  { id: "badewanne", name: "die Badewanne", word: "lang", realCm: [160, 170, 180] },
  { id: "kuehlschrank", name: "der Kühlschrank", word: "hoch", realCm: [140, 150, 180] },
  { id: "esstisch", name: "der Esstisch", word: "lang", realCm: [140, 160, 180, 200] },
  { id: "lampe", name: "die Stehlampe", word: "hoch", realCm: [150, 160, 170] },
  { id: "kommode", name: "die Kommode", word: "breit", realCm: [80, 100, 120] },
  { id: "spiegel", name: "der Spiegel", word: "hoch", realCm: [140, 160, 180] },
  { id: "herd", name: "der Herd", word: "breit", realCm: [50, 60] },
  { id: "waschbecken", name: "das Waschbecken", word: "breit", realCm: [50, 60, 70] },
  { id: "sessel", name: "der Sessel", word: "hoch", realCm: [90, 100] },
  { id: "schreibtisch", name: "der Schreibtisch", word: "breit", realCm: [120, 140, 160] },
  { id: "kleiderschrank", name: "der Kleiderschrank", word: "breit", realCm: [100, 150, 200] },
  { id: "treppe", name: "die Treppe", word: "hoch", realCm: [260, 280, 300] },
  { id: "tuerrahmen", name: "die Haustür", word: "breit", realCm: [100, 120] },
  { id: "kamin", name: "der Kamin", word: "hoch", realCm: [120, 140, 160] },
];

/** Modelle 1 : 20 bis 1 : 100; Werte so, dass im Kopf gerechnet werden kann */
const MODELS: { id: ScalePicName; say: (len: string) => string; ask: string; scale: number; modelCm: number[] }[] = [
  { id: "spielzeugauto", say: (len) => `Ein Spielzeugauto im Maßstab 1 : 20 ist ${len} lang.`, ask: "Wie lang ist das echte Auto?", scale: 20, modelCm: [20, 21, 22, 23, 24] },
  { id: "schiff", say: (len) => `Ein Schiffsmodell im Maßstab 1 : 100 ist ${len} lang.`, ask: "Wie lang ist das echte Schiff?", scale: 100, modelCm: [30, 40, 50, 60, 80] },
  { id: "haus", say: (len) => `Ein Hausmodell im Maßstab 1 : 100 ist ${len} hoch.`, ask: "Wie hoch ist das echte Haus?", scale: 100, modelCm: [8, 9, 10, 12, 15] },
  { id: "kirche", say: (len) => `Im Modell der Altstadt von Celle (Maßstab 1 : 100) ist der Kirchturm ${len} hoch.`, ask: "Wie hoch ist der echte Turm?", scale: 100, modelCm: [30, 40, 50, 70] },
  { id: "flugzeug", say: (len) => `Ein Flugzeugmodell im Maßstab 1 : 50 ist ${len} lang.`, ask: "Wie lang ist das echte Flugzeug?", scale: 50, modelCm: [40, 60, 70, 80] },
  { id: "dino", say: (len) => `Ein Dinosaurier-Modell im Museum (Maßstab 1 : 20) ist ${len} lang.`, ask: "Wie lang war der echte Dinosaurier?", scale: 20, modelCm: [40, 50, 60, 65] },
  { id: "bus", say: (len) => `Ein Modellbus im Maßstab 1 : 50 ist ${len} lang.`, ask: "Wie lang ist der echte Bus?", scale: 50, modelCm: [18, 20, 22, 24, 26] },
  { id: "windrad", say: (len) => `Ein Windrad-Modell im Maßstab 1 : 100 ist ${len} hoch.`, ask: "Wie hoch ist das echte Windrad?", scale: 100, modelCm: [80, 90, 100, 120] },
  { id: "traktor", say: (len) => `Ein Spielzeugtraktor im Maßstab 1 : 25 ist ${len} lang.`, ask: "Wie lang ist der echte Traktor?", scale: 25, modelCm: [16, 18, 20, 24] },
  { id: "lok", say: (len) => `Eine Modell-Lokomotive im Maßstab 1 : 50 ist ${len} lang.`, ask: "Wie lang ist die echte Lokomotive?", scale: 50, modelCm: [30, 34, 40] },
  { id: "segelboot", say: (len) => `Ein Segelboot-Modell im Maßstab 1 : 25 ist ${len} lang.`, ask: "Wie lang ist das echte Boot?", scale: 25, modelCm: [24, 32, 40, 48] },
  { id: "hochhaus", say: (len) => `Ein Hochhaus-Modell im Maßstab 1 : 200 ist ${len} hoch.`, ask: "Wie hoch ist das echte Hochhaus?", scale: 200, modelCm: [20, 30, 40, 50] },
  { id: "feuerwehr", say: (len) => `Ein Feuerwehrauto-Modell im Maßstab 1 : 50 ist ${len} lang.`, ask: "Wie lang ist das echte Feuerwehrauto?", scale: 50, modelCm: [12, 14, 16, 18] },
  { id: "bruecke", say: (len) => `Ein Brückenmodell im Maßstab 1 : 100 ist ${len} lang.`, ask: "Wie lang ist die echte Brücke?", scale: 100, modelCm: [40, 60, 80, 120] },
  { id: "stadion", say: (len) => `Ein Stadion-Modell im Maßstab 1 : 200 ist ${len} lang.`, ask: "Wie lang ist das echte Stadion?", scale: 200, modelCm: [30, 40, 50, 60] },
  { id: "wohnwagen", say: (len) => `Ein Wohnwagen-Modell im Maßstab 1 : 20 ist ${len} lang.`, ask: "Wie lang ist der echte Wohnwagen?", scale: 20, modelCm: [15, 20, 25, 30] },
  { id: "hubschrauber", say: (len) => `Ein Hubschrauber-Modell im Maßstab 1 : 25 ist ${len} lang.`, ask: "Wie lang ist der echte Hubschrauber?", scale: 25, modelCm: [36, 40, 44, 52] },
  { id: "fernsehturm", say: (len) => `Ein Modell des Fernsehturms im Maßstab 1 : 500 ist ${len} hoch.`, ask: "Wie hoch ist der echte Turm?", scale: 500, modelCm: [20, 30, 40] },
  { id: "baumhaus", say: (len) => `Ein Baumhaus-Modell im Maßstab 1 : 20 ist ${len} hoch.`, ask: "Wie hoch ist das echte Baumhaus?", scale: 20, modelCm: [15, 20, 25, 30] },
  { id: "wal", say: (len) => `Ein Blauwal-Modell im Museum (Maßstab 1 : 50) ist ${len} lang.`, ask: "Wie lang ist der echte Wal?", scale: 50, modelCm: [40, 50, 60] },
  { id: "riesenrad", say: (len) => `Ein Riesenrad-Modell im Maßstab 1 : 200 ist ${len} hoch.`, ask: "Wie hoch ist das echte Riesenrad?", scale: 200, modelCm: [20, 30, 40] },
  { id: "leuchtturm", say: (len) => `Ein Leuchtturm-Modell im Maßstab 1 : 100 ist ${len} hoch.`, ask: "Wie hoch ist der echte Leuchtturm?", scale: 100, modelCm: [20, 30, 40, 50] },
  { id: "burg", say: (len) => `Ein Burgmodell im Maßstab 1 : 200 ist ${len} hoch.`, ask: "Wie hoch ist die echte Burg?", scale: 200, modelCm: [10, 15, 20] },
  { id: "kran", say: (len) => `Ein Baukran-Modell im Maßstab 1 : 50 ist ${len} hoch.`, ask: "Wie hoch ist der echte Kran?", scale: 50, modelCm: [40, 60, 80] },
];

/** Wirklich → Modell (1 : 20 bis 1 : 100) */
const REAL_TO_MODEL: { id: ScalePicName; say: (len: string) => string; realM: number[]; scales: number[]; ask: string }[] = [
  { id: "bus", say: (len) => `Ein Linienbus ist ${len} lang.`, realM: [10, 12, 14, 15, 18], scales: [50, 100], ask: "Wie lang ist der Modellbus?" },
  { id: "haus", say: (len) => `Ein Haus ist ${len} hoch.`, realM: [8, 10, 12, 15], scales: [50, 100], ask: "Wie hoch ist das Modellhaus?" },
  { id: "lok", say: (len) => `Eine Lok ist ${len} lang.`, realM: [14, 16, 18, 20, 25], scales: [20, 50, 100], ask: "Wie lang ist die Modell-Lok?" },
  { id: "turm", say: (len) => `Der Aussichtsturm ist ${len} hoch.`, realM: [20, 30, 40, 50], scales: [50, 100], ask: "Wie hoch ist der Modellturm?" },
  { id: "segelschiff", say: (len) => `Ein Segelschiff ist ${len} lang.`, realM: [20, 30, 40], scales: [100, 200], ask: "Wie lang ist das Modellschiff?" },
  { id: "flugzeug", say: (len) => `Ein Flugzeug ist ${len} lang.`, realM: [30, 40, 60], scales: [100, 200, 500], ask: "Wie lang ist das Modellflugzeug?" },
  { id: "hochhaus", say: (len) => `Ein Hochhaus ist ${len} hoch.`, realM: [60, 80, 100, 120], scales: [200, 500], ask: "Wie hoch ist das Modellhochhaus?" },
  { id: "bruecke", say: (len) => `Eine Brücke ist ${len} lang.`, realM: [60, 100, 150, 200], scales: [500, 1000], ask: "Wie lang ist das Brückenmodell?" },
  { id: "feuerwehr", say: (len) => `Ein Feuerwehrauto ist ${len} lang.`, realM: [6, 8, 10], scales: [20, 50, 100], ask: "Wie lang ist das Modellauto?" },
  { id: "windrad", say: (len) => `Eine Windkraftanlage ist ${len} hoch.`, realM: [100, 120, 150], scales: [500, 1000], ask: "Wie hoch ist das Modell der Anlage?" },
  { id: "wohnwagen", say: (len) => `Ein Wohnwagen ist ${len} lang.`, realM: [4, 5, 6], scales: [20, 50], ask: "Wie lang ist der Modellwohnwagen?" },
  { id: "baum", say: (len) => `Ein Baum ist ${len} hoch.`, realM: [10, 15, 20, 25], scales: [50, 100], ask: "Wie hoch ist der Modellbaum?" },
  { id: "turnhalle", say: (len) => `Die Turnhalle ist ${len} lang.`, realM: [30, 40, 50, 60], scales: [200, 500], ask: "Wie lang ist das Modell der Halle?" },
  { id: "kirche", say: (len) => `Eine Kirche ist ${len} hoch.`, realM: [30, 40, 50], scales: [100, 200, 500], ask: "Wie hoch ist das Kirchenmodell?" },
  { id: "hubschrauber", say: (len) => `Ein Rettungshubschrauber ist ${len} lang.`, realM: [10, 12, 15, 16], scales: [20, 50, 100], ask: "Wie lang ist das Hubschraubermodell?" },
];

/** Gebäude mit realistischer Höhe (m) */
const TOWNS: { name: string; m: [number, number] }[] = [
  { name: "das Rathaus", m: [20, 60] }, { name: "die Kirche", m: [30, 80] }, { name: "den Leuchtturm", m: [20, 50] },
  { name: "das Schloss", m: [15, 40] }, { name: "die Windmühle", m: [15, 30] }, { name: "den Bahnhof", m: [12, 25] },
  { name: "das Theater", m: [15, 30] }, { name: "die Burg", m: [15, 40] }, { name: "den Fernsehturm", m: [100, 200] },
];

const massstabModelle: BlockDef = {
  id: "massstab-modelle",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 1) {
      const item = pick(rng, DOLLHOUSE);
      const f = pick(rng, [10, 10, 20]);
      const cands = item.realCm.filter((value) => value % f === 0);
      const realCm = pick(rng, cands.length ? cands : item.realCm.map((value) => value * 2));
      const modelCm = realCm / f;
      const toReal = rng() < 0.5;
      const cap = capitalize(item.name);
      const times = f === 10 ? "zehnmal" : "zwanzigmal";
      const nulls = f === 10;
      return {
        context: "puppenhaus: " + item.id,
        intro: [text(toReal
          ? `Ein Puppenhaus ist im Maßstab ${scaleText(f)} gebaut. Im Puppenhaus ist ${item.name} ${fmt(modelCm)} cm ${item.word}.`
          : `Ein Puppenhaus ist im Maßstab ${scaleText(f)} gebaut. In Wirklichkeit ist ${item.name} ${realCm} cm ${item.word}.`),
          toReal ? toRealPic("im Puppenhaus", `${fmt(modelCm)} cm`, `· ${f}`, "right", item.id, item.word === "hoch" ? "h" : "w") : fromRealPic("im Puppenhaus", `${realCm} cm`, `: ${f}`, "right", item.id, item.word === "hoch" ? "h" : "w")],
        steps: [{
          instruction: toReal ? `Wie ${item.word} ist ${item.name} in Wirklichkeit?` : `Wie ${item.word} ist ${item.name} im Puppenhaus?`,
          content: [text(`${cap} ${toReal ? "in Wirklichkeit" : "im Puppenhaus"}: `, numW(toReal ? realCm : modelCm, { unit: "cm", fallback: [toReal
            ? mk(modelCm + f, "Nicht addieren – malnehmen.", `Der Maßstab heißt nicht „${f} dazu“, sondern: In Wirklichkeit ist alles ${times} so groß.`,
              { tag: "addiert", rule: R_TIMES, next: "Nimm die Länge aus dem Puppenhaus mit der Maßstabszahl mal.", row: 1, short: `Nicht ${fmt(modelCm)} + ${f}, sondern ${fmt(modelCm)} · ${f}.` })
            : mk(realCm - f, "Nicht abziehen – teilen.", `Der Maßstab heißt nicht „${f} weniger“, sondern: Im Puppenhaus ist alles ${times} kleiner.`,
              { tag: "abgezogen", rule: R_TIMES, next: "Teile die wirkliche Länge durch die Maßstabszahl.", row: 1, short: `Nicht ${realCm} − ${f}, sondern ${realCm} : ${f}.` })], mistakes: toReal ? [
            mk(modelCm / f, `In Wirklichkeit ist alles ${times} so groß – nicht kleiner.`, `Du hast geteilt. Das Puppenhaus ist aber kleiner als die Wirklichkeit – ${item.name} ist in Wirklichkeit ${times} so groß wie im Puppenhaus.`,
              { tag: "geteilt", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm mit der Maßstabszahl mal.", row: 1, short: `Mal ${f}, nicht durch ${f}.` }),
            mk(modelCm, "Das ist die Länge im Puppenhaus.", `Du hast die Länge aus dem Puppenhaus abgeschrieben. In Wirklichkeit ist alles ${times} so groß.`,
              { tag: "abgeschrieben", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm mit der Maßstabszahl mal.", row: 2, short: `Das ist das Puppenhaus – es fehlt noch · ${f}.` }),
            mk(realCm * 10, "Da ist eine Null zu viel.", `Bei dir ist beim Malnehmen eine Null zu viel dazugekommen.`,
              { tag: "Null zu viel", rule: nulls ? "Mal 10 heißt: eine Null anhängen." : `Rechne genau mal ${f}.`, next: nulls ? "Hänge an die Länge aus dem Puppenhaus genau eine Null an." : `Nimm die Länge aus dem Puppenhaus genau mal ${f}.`, row: 2, short: nulls ? "Eine Null anhängen, nicht zwei." : `Nur mal ${f}, nicht mehr.` }),
            mk(f, "Das ist nur die Maßstabszahl.", "Die Zahl aus dem Maßstab ist keine Länge. Sie sagt, wie oft alles in Wirklichkeit größer ist.",
              { tag: "Maßstabszahl", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm die Länge aus dem Puppenhaus damit mal.", row: 0, short: `${f} ist keine Länge, sondern das „wie oft“.` }),
          ] : [
            mk(realCm * f, `Im Puppenhaus ist alles ${times} kleiner.`, "Du hast malgenommen. Das Puppenhaus ist aber kleiner als die Wirklichkeit.",
              { tag: "malgenommen", rule: "Von der Wirklichkeit ins Modell: durch die Maßstabszahl.", next: "Teile durch die Maßstabszahl.", row: 1, short: `Durch ${f}, nicht mal ${f}.` }),
            mk(realCm, "Das ist die Länge in Wirklichkeit.", `Du hast die wirkliche Länge abgeschrieben. Im Puppenhaus ist alles ${times} kleiner.`,
              { tag: "abgeschrieben", rule: "Von der Wirklichkeit ins Modell: durch die Maßstabszahl.", next: "Teile durch die Maßstabszahl.", row: 2, short: `Das ist die Wirklichkeit – es fehlt noch : ${f}.` }),
            mk(modelCm / 10, "Du hast zu viel geteilt.", `Bei dir ist beim Teilen eine Stelle zu viel weggefallen.`,
              { tag: "zu viel gestrichen", rule: nulls ? "Durch zehn heißt: eine Null streichen." : `Teile genau durch ${f}.`, next: nulls ? "Streiche bei der wirklichen Länge genau eine Null." : `Teile die wirkliche Länge genau durch ${f}.`, row: 2, short: nulls ? "Eine Null streichen, nicht zwei Stellen." : `Nur durch ${f}, nicht mehr.` }),
            mk(f, "Das ist nur die Maßstabszahl.", `Die Zahl aus dem Maßstab ist keine Länge. Sie sagt, wie oft alles im Puppenhaus kleiner ist.`,
              { tag: "Maßstabszahl", rule: "Von der Wirklichkeit ins Modell: durch die Maßstabszahl.", next: "Teile die wirkliche Länge durch die Maßstabszahl.", row: 0, short: "Die Maßstabszahl ist keine Länge, sondern das „wie oft“." }),
          ] }))],
          hint: toReal
            ? `Im Puppenhaus ist alles ${f}-mal kleiner. Wird es in Wirklichkeit größer, und was rechnest du mit ${fmt(modelCm)} cm?`
            : `Wie viele Zentimeter im Puppenhaus sind ${realCm} cm in Wirklichkeit?`,
          explanation: toReal ? `${fmt(modelCm)} cm · ${f} = ${realCm} cm` : `${realCm} cm : ${f} = ${fmt(modelCm)} cm`,
          worked: [
            WC("Maßstab lesen", `1 cm im Puppenhaus sind ${f} cm in Wirklichkeit.`, [`1 cm → ${f} cm`]),
            W("Richtung", toReal
              ? `Vom Puppenhaus in die Wirklichkeit wird alles größer: mal ${f}.`
              : `Von der Wirklichkeit ins Puppenhaus wird alles kleiner: durch ${f}.`),
            toReal
              ? WC("In Wirklichkeit", nulls ? "Mal 10 heißt: eine Null anhängen." : `Rechne die Länge im Puppenhaus mal ${f}.`, [`${fmt(modelCm)} cm · ${f} = **${realCm} cm**`])
              : WC("Im Puppenhaus", nulls ? "Durch 10 heißt: eine Null streichen." : `Teile die wirkliche Länge durch ${f}.`, [`${realCm} cm : ${f} = **${fmt(modelCm)} cm**`]),
          ],
        }],
      };
    }
    if (level === 2) {
      if (rng() < 0.65) {
        const model = pick(rng, MODELS);
        const len = randInt(rng, Math.min(...model.modelCm), Math.max(...model.modelCm));
        const realCm = len * model.scale;
        const inM = realCm % 100 === 0;
        return {
          context: "modell: " + model.id,
          intro: [text(model.say(`${len} cm`)), toRealPic("im Modell", `${len} cm`, `· ${fmt(model.scale)}`, "right", model.id, heightIn(model.say))],
          steps: [{
            instruction: model.ask,
            content: [text("In Wirklichkeit: ", numW(inM ? realCm / 100 : realCm, { unit: inM ? "m" : "cm", fallback: [
              mk(len + model.scale, "Nicht addieren – malnehmen.", "Der Maßstab sagt nicht, wie viel dazukommt, sondern wie oft das Original größer ist als das Modell.",
                { tag: "addiert", rule: R_TIMES, next: "Nimm mit der Maßstabszahl mal.", row: 1, short: `Nicht ${len} + ${model.scale}, sondern ${len} · ${model.scale}.` }),
            ], mistakes: [
              ...(inM ? [mk(realCm, "Das sind Zentimeter. Rechne in Meter um.", "Das Malnehmen stimmt, das Ergebnis ist aber noch in cm. Gefragt sind Meter.",
                { tag: "noch cm", rule: R_CM_M, next: "Streiche noch zwei Nullen.", row: 2, short: `${fmt(realCm)} cm sind noch in m umzurechnen.` }),
                mk(realCm * 100, "Falsche Richtung beim Umrechnen: In Metern wird die Zahl kleiner.", "Das Malnehmen mit dem Maßstab stimmt. Beim Umrechnen in Meter hast du aber Nullen angehängt. Meter sind größer als Zentimeter.",
                  { tag: "falsche Richtung", rule: R_BIGGER, next: "Streiche zwei Nullen, statt welche anzuhängen.", row: 2, short: "Nullen streichen, nicht anhängen." }),
                mk(realCm / 10, "Streiche zwei Nullen, nicht nur eine.", "Von cm in m streichst du zwei Nullen – du hast nur eine gestrichen.",
                  { tag: "eine Null gestrichen", rule: R_CM_M, next: "Streiche bei der cm-Zahl genau zwei Nullen.", row: 2, short: "Zwei Nullen streichen, nicht eine." })] : []),
              mk(len, "Das ist die Länge des Modells.", `Du hast die Modell-Länge abgeschrieben. Das Original ist ${model.scale}-mal so groß.`,
                { tag: "abgeschrieben", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm mit der Maßstabszahl mal.", row: 1, short: `Das ist das Modell – es fehlt noch · ${model.scale}.` }),
              mk(inM ? (len * model.scale) / 1000 : len * model.scale * 10, inM ? "Streiche zwei Nullen, nicht drei." : "Da ist eine Null zu viel.", inM ? "Von cm in m streichst du zwei Nullen – drei Nullen streichst du erst von m in km." : "Beim Malnehmen ist eine Null zu viel dazugekommen.",
                inM ? { tag: "drei Nullen gestrichen", rule: R_CM_M, next: "Streiche bei der cm-Zahl genau zwei Nullen.", row: 2, short: "Zwei Nullen streichen, nicht drei." }
                  : { tag: "Null zu viel", rule: "Erst ohne die Nullen rechnen, dann alle Nullen anhängen.", next: "Rechne noch einmal: zuerst ohne die Nullen, dann alle Nullen anhängen.", row: 1, short: "Eine Null zu viel angehängt." }),
              ...(inM ? [] : [mk((len * model.scale) / 10, "Da fehlt eine Null.", "Beim Malnehmen ist eine Null verloren gegangen.",
                { tag: "Null fehlt", rule: "Erst ohne die Nullen rechnen, dann alle Nullen anhängen.", next: "Rechne noch einmal: zuerst ohne die Nullen, dann alle Nullen anhängen.", row: 1, short: "Eine Null zu wenig angehängt." })]),
              mk(len / model.scale, "Falsche Richtung: Das Original ist größer als das Modell.", `Du hast geteilt. Das Modell ist aber kleiner als das Original – in Wirklichkeit ist alles ${model.scale}-mal so groß.`,
                { tag: "geteilt", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm mit der Maßstabszahl mal.", row: 1, short: `Mal ${model.scale}, nicht durch ${model.scale}.` }),
            ] }))],
            hint: `Wie viele Zentimeter in Wirklichkeit gehören zu ${len} cm am Modell?`,
            ...(inM ? { hintRetry: `${len} cm · ${fmt(model.scale)} = ${fmt(realCm)} cm. Wie viele Meter sind das?` } : {}),
            explanation: `${len} cm · ${model.scale} = ${fmt(realCm)} cm${inM ? ` = ${fmt(realCm / 100)} m` : ""}`,
            worked: [
              WC("Maßstab lesen", `1 cm am Modell sind ${model.scale} cm in Wirklichkeit. Das Original ist ${model.scale}-mal so groß.`, [`1 cm → ${model.scale} cm`]),
              WC("In Wirklichkeit", "Nimm die Länge des Modells mal die Maßstabszahl.", [`${len} cm · ${model.scale} = ${inM ? "" : "**"}${fmt(realCm)} cm${inM ? "" : "**"}`]),
              ...(inM ? [WC("In Meter", "100 cm = 1 m: zwei Nullen streichen.", [`${fmt(realCm)} cm : 100 = **${fmt(realCm / 100)} m**`])] : []),
            ],
          }],
        };
      }
      const item = pick(rng, REAL_TO_MODEL);
      let realM = pick(rng, item.realM);
      let scale = pick(rng, item.scales);
      for (let attempt = 0; attempt < 60 && (realM * 100) % scale !== 0; attempt++) {
        realM = randInt(rng, Math.min(...item.realM), Math.max(...item.realM));
        scale = pick(rng, item.scales);
      }
      if ((realM * 100) % scale !== 0) { realM = item.realM[0]; scale = item.scales[0]; }
      const modelCm = (realM * 100) / scale;
      return {
        context: "modell: " + item.id,
        intro: [text(`${item.say(`${realM} m`)} Davon wird ein Modell im Maßstab 1 : ${scale} gebaut.`), fromRealPic("im Modell", `${realM} m`, `: ${fmt(scale)}`, "right", item.id, heightIn(item.say))],
        steps: [{
          instruction: item.ask,
          content: [text("Im Modell: ", numW(modelCm, { unit: "cm", fallback: [
            mk(realM * 100 - scale, "Nicht abziehen – teilen.", "Du hast die Maßstabszahl abgezogen. Der Maßstab sagt aber, wie oft das Modell kleiner ist als das Original – das ist Teilen, nicht Abziehen.",
              { tag: "abgezogen", rule: R_TIMES, next: "Teile die Länge in cm durch die Maßstabszahl.", row: 2, short: `Nicht minus ${scale}, sondern : ${scale}.` }),
          ], mistakes: [
            mk(realM * 100, "Das ist die wirkliche Länge in cm. Teile noch durch die Maßstabszahl.", "Das Umrechnen in cm stimmt. Das Modell ist aber kleiner als das Original.",
              { tag: "nicht geteilt", rule: R_DIV, next: "Teile noch durch die Maßstabszahl.", row: 2, short: `Es fehlt noch : ${scale}.` }),
            mk(realM * 100 * scale, "Das Modell ist kleiner, nicht größer.", "Du hast mit der Maßstabszahl malgenommen. Ein Modell ist aber kleiner als das Original.",
              { tag: "malgenommen", rule: R_DIV, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: 1, short: `Durch ${scale}, nicht mal ${scale}.` }),
            mk(realM * scale, "Das Modell ist kleiner – und rechne zuerst in cm um.", "Du hast die Meter-Zahl mit der Maßstabszahl malgenommen. Das Modell ist aber kleiner.",
              { tag: "mal statt geteilt", rule: R_DIV, next: "Rechne die Meter in cm um und teile dann durch die Maßstabszahl.", row: 0, short: `Erst in cm umrechnen, dann durch ${scale} teilen.` }),
            mk(realM, "Das ist die Zahl in Metern.", "Du hast die Meter-Zahl abgeschrieben. Das passt nur beim Maßstab 1 : 100.",
              { tag: "wie bei 1 : 100", rule: R_DIV, next: "Rechne zuerst in cm um und teile dann durch die Maßstabszahl.", row: 2, short: `Bei 1 : ${scale} musst du durch ${scale} teilen.` }),
            mk(realM / scale, "Rechne zuerst in cm um, dann teile.", "Du hast die Meter-Zahl geteilt. Das Ergebnis soll aber in cm sein.",
              { tag: "nicht in cm", rule: R_DIV, next: "Rechne erst die Meter in cm um, dann teile durch die Maßstabszahl.", row: 0, short: `Erst in cm: ${realM} m = ${fmt(realM * 100)} cm.` }),
            mk(modelCm * 10, "Da ist eine Null zu viel.", "Bei dir ist am Ende eine Null zu viel übrig – beim Umrechnen in cm oder beim Teilen.",
              { tag: "Null zu viel", rule: R_DIV, next: "Prüfe beide Schritte: die Meter in cm umrechnen (1 m = 100 cm), dann durch die Maßstabszahl teilen.", row: 2, short: "Eine Null zu viel." }),
            mk(modelCm / 10, "Da fehlt eine Null.", "Bei dir ist eine Null zu viel weggefallen – beim Umrechnen in cm oder beim Teilen.",
              { tag: "Null fehlt", rule: R_DIV, next: "Prüfe beide Schritte: die Meter in cm umrechnen (1 m = 100 cm), dann durch die Maßstabszahl teilen.", row: 2, short: "Eine Null zu wenig." }),
          ] }))],
          hint: `Wie viele Zentimeter sind ${realM} m? Teile diese Zahl dann durch ${scale}.`,
          hintRetry: `${realM} m sind ${fmt(realM * 100)} cm. Wie oft passt ${scale} in diese Zahl?`,
          explanation: `${realM} m = ${fmt(realM * 100)} cm; ${fmt(realM * 100)} cm : ${scale} = ${fmt(modelCm)} cm`,
          worked: [
            WC("In cm umrechnen", "Der Maßstab rechnet mit cm. 1 m = 100 cm.", [`${realM} m = ${fmt(realM * 100)} cm`]),
            WC("Maßstab lesen", `Das Modell ist ${scale}-mal kleiner als das Original. Also teilst du.`, [`${scale} cm → 1 cm am Modell`]),
            WC("Im Modell", `Teile durch ${scale}.`, [`${fmt(realM * 100)} cm : ${scale} = **${fmt(modelCm)} cm**`]),
          ],
        }],
      };
    }
    // Stufe 3: anderer Maßstab → Wirkung auf die Modellhöhe
    return modelCompare(rng);
  },
};

/** Maßstabspaare (kleine Zahl = größeres Modell) mit Verhältnis */
const SCALE_PAIRS: { small: number; large: number; r: number }[] = [
  { small: 50, large: 100, r: 2 }, { small: 100, large: 200, r: 2 }, { small: 500, large: 1000, r: 2 }, { small: 25, large: 50, r: 2 },
  { small: 100, large: 300, r: 3 }, { small: 50, large: 150, r: 3 }, { small: 200, large: 600, r: 3 },
  { small: 50, large: 200, r: 4 }, { small: 100, large: 400, r: 4 }, { small: 250, large: 1000, r: 4 },
  { small: 100, large: 500, r: 5 }, { small: 200, large: 1000, r: 5 }, { small: 20, large: 100, r: 5 },
  { small: 50, large: 500, r: 10 }, { small: 100, large: 1000, r: 10 }, { small: 20, large: 200, r: 10 },
];
const MORE = ["", "", "doppelt", "dreimal", "viermal", "fünfmal", "", "", "", "", "zehnmal"];
const LESS: Record<number, string> = { 2: "halb", 3: "ein Drittel", 4: "ein Viertel", 5: "ein Fünftel", 10: "ein Zehntel" };
const moreText = (r: number) => `${MORE[r]} so hoch`;
const lessText = (r: number) => `${LESS[r]} so hoch`;
/** derselbe Maßstab mit Einheiten geschrieben */
const UNIT_TEXT: Record<number, string> = {
  20: "5 cm : 1 m", 25: "4 cm : 1 m", 50: "2 cm : 1 m", 100: "1 cm : 1 m", 150: "2 cm : 3 m", 200: "1 cm : 2 m", 250: "2 cm : 5 m",
  300: "1 cm : 3 m", 400: "1 cm : 4 m", 500: "1 cm : 5 m", 600: "1 cm : 6 m", 1000: "1 cm : 10 m",
};

function modelCompare(rng: Rng) {
  const same = rng() < 0.2;
  let town = pick(rng, TOWNS);
  let scaleA = 100;
  let scaleB = 200;
  let r = 2;
  let heightA = 20;
  let bigger = false;
  for (let attempt = 0; attempt < 300; attempt++) {
    town = pick(rng, TOWNS);
    if (same) {
      scaleA = pick(rng, [50, 100, 200, 500, 1000]);
      scaleB = scaleA;
      r = 1;
      bigger = false;
    } else {
      const pair = pick(rng, SCALE_PAIRS);
      r = pair.r;
      bigger = rng() < 0.5;
      scaleA = bigger ? pair.large : pair.small;
      scaleB = bigger ? pair.small : pair.large;
    }
    heightA = pick(rng, [10, 12, 15, 16, 20, 24, 30, 40, 60]);
    const realM = (heightA * scaleA) / 100;
    const heightB = (heightA * scaleA) / scaleB;
    if (realM >= town.m[0] && realM <= town.m[1] && Number.isInteger(heightB) && heightB >= 2 && heightB <= 120) break;
  }
  const what = town.name;
  const heightB = (heightA * scaleA) / scaleB;
  // Schreibweise unabhängig von der Antwort: jeder der beiden Maßstäbe steht zufällig als 1 : n oder mit Einheiten
  const unitA = rng() < 0.4;
  const unitB = rng() < 0.5;
  const textA = unitA ? UNIT_TEXT[scaleA] : `1 : ${fmt(scaleA)}`;
  const textB = unitB ? UNIT_TEXT[scaleB] : `1 : ${fmt(scaleB)}`;
  const converted = unitA || unitB;
  const correct = same ? "genauso hoch" : bigger ? moreText(r) : lessText(r);
  const reverse = same ? "" : bigger ? lessText(r) : moreText(r);
  const dir = "Je größer die Zahl hinter dem Doppelpunkt, desto kleiner das Modell.";
  const wrongSpecs: MixSpec[] = [];
  if (!same) {
    wrongSpecs.push({ text: reverse, m: { message: `Wird das Modell bei ${textB} größer oder kleiner als bei ${textA}? Überlege noch einmal.`, why: `Die Zahl hinter dem Doppelpunkt sagt, wie oft das Original größer ist als das Modell. Bei ${textB} ist das Original ${fmt(scaleB)}-mal so groß, bei 1 : ${fmt(scaleA)} ${fmt(scaleA)}-mal.`,
      tag: "Richtung vertauscht", rule: dir, next: `Vergleiche ${fmt(scaleA)} und ${fmt(scaleB)}: Welche Zahl ist größer?`, row: 2,
      short: `${fmt(scaleB)} ist ${bigger ? "kleiner" : "größer"} als ${fmt(scaleA)} – das Modell wird ${bigger ? "größer" : "kleiner"}.` } });
    wrongSpecs.push({ text: "genauso hoch", m: { message: "Der Maßstab ist ein anderer – dann ändert sich auch die Höhe.", why: `Das Gebäude ist gleich hoch, aber der Maßstab ist anders: ${textB} statt ${textA}.`,
      tag: "gleich hoch", rule: dir, next: "Vergleiche die Zahlen hinter dem Doppelpunkt.", row: 1, short: `Anderer Maßstab (${fmt(scaleB)} statt ${fmt(scaleA)}), also andere Höhe.` } });
    // weiterer Faktor in dieselbe Richtung, damit die Anzahl der Optionen nicht die Lösung verrät
    const other = pick(rng, [2, 3, 4, 5, 10].filter((value) => value !== r));
    wrongSpecs.push({ text: bigger ? moreText(other) : lessText(other), m: { message: `Wie oft passt ${bigger ? fmt(scaleB) : fmt(scaleA)} in ${bigger ? fmt(scaleA) : fmt(scaleB)}? Rechne noch einmal.`, why: `Die Richtung stimmt, aber der Faktor nicht: Vergleiche die beiden Zahlen hinter dem Doppelpunkt genau.`,
      tag: "falscher Faktor", rule: dir, next: `Teile die größere der beiden Maßstabszahlen (${fmt(scaleA)} und ${fmt(scaleB)}) durch die kleinere.`, row: 2, short: `${fmt(Math.max(scaleA, scaleB))} : ${fmt(Math.min(scaleA, scaleB))} = ${r}.` } });
  } else {
    const wrongTexts = ["halb so hoch", "doppelt so hoch", "dreimal so hoch", "ein Drittel so hoch", "zehnmal so hoch"];
    for (const label of sample(rng, wrongTexts, 3)) {
      wrongSpecs.push({ text: label, m: { message: converted ? "Beide Angaben bedeuten denselben Maßstab – rechne in dieselbe Einheit um." : "Der Maßstab ist derselbe, also ändert sich nichts.", why: converted ? `Vor und hinter dem Doppelpunkt muss dieselbe Einheit stehen. Rechne die Angaben in cm um: 1 m = 100 cm.` : "Beide Klassen bauen im selben Maßstab.",
        tag: "Einheiten verglichen", rule: R_SAME, next: "Schreibe den zweiten Maßstab in der Form 1 : … mit gleicher Einheit.", row: 1, short: `${textB} ist dasselbe wie 1 : ${fmt(scaleA)}.` } });
    }
  }
  const dirWrong = bigger ? heightA / r : heightA * r;
  const equal = `${textA} und ${textB}`;
  const convLines = [...(unitA ? [`${textA} = 1 : ${fmt(scaleA)}`] : []), ...(unitB ? [`${textB} = 1 : ${fmt(scaleB)}`] : [])];
  return {
    context: "modellvergleich: " + what,
    intro: [text(`Eine Klasse baut ${what} im Maßstab ${textA} nach. Das Modell ist ${heightA} cm hoch. Eine andere Klasse baut dasselbe Gebäude im Maßstab ${textB}.`)],
    steps: [
      {
        instruction: "Wie ändert sich die Höhe des Modells?",
        content: [text("Das zweite Modell ist ", mixSel(rng, [{ text: correct, ok: true }, ...wrongSpecs]), ".")],
        hint: same
          ? `Sind ${textA} und ${textB} derselbe Maßstab? Prüfe die Einheit.`
          : converted
            ? `Schreibe ${textA} und ${textB} mit derselben Einheit. Welcher Maßstab ist größer?`
            : `Vergleiche ${textA} und ${textB}: Bei welchem steht die größere Maßstabszahl?`,
        explanation: same ? `${equal} sind derselbe Maßstab – das Modell ist genauso hoch.` : `${textB} statt ${textA}: Die Maßstabszahl ist ${bigger ? `${r}-mal kleiner – das Modell wird ${moreText(r)}` : `${r}-mal größer – das Modell wird ${lessText(r)}`}.`,
        worked: same ? [
          W("Maßstab lesen", "Vor und hinter dem Doppelpunkt muss dieselbe Einheit stehen."),
          ...(converted ? [WC("Umrechnen", "Schreibe beide Angaben in der Form 1 : … (gleiche Einheit vor und hinter dem Doppelpunkt).", convLines)] : []),
          WC("Modellhöhe", "Beide Modelle haben denselben Maßstab.", [`→ **genauso hoch**`]),
        ] : [
          W("Maßstab lesen", "Die Zahl hinter dem Doppelpunkt sagt, wie oft das Original größer ist als das Modell."),
          ...(converted ? [WC("Umrechnen", "Schreibe beide Angaben in der Form 1 : … (gleiche Einheit vor und hinhinter dem Doppelpunkt).".replace("hinhinter", "hinter"), convLines)] : []),
          WC("Zahlen vergleichen", bigger ? `${fmt(scaleB)} ist ${r}-mal kleiner als ${fmt(scaleA)}.` : `${fmt(scaleB)} ist ${r}-mal so groß wie ${fmt(scaleA)}.`, [`${fmt(scaleA)} ${bigger ? ":" : "·"} ${r} = ${fmt(scaleB)}`]),
          WC("Modellhöhe", `Je größer die Zahl, desto kleiner das Modell. Hier ist die Zahl ${bigger ? "kleiner" : "größer"}.`, [`→ **${correct}**`]),
        ],
      },
      {
        instruction: "Wie hoch ist das zweite Modell?",
        content: [text("Das zweite Modell ist ", numW(heightB, { unit: "cm", mistakes: [
          ...(!same ? [mk(dirWrong, "Überlege noch einmal, ob das zweite Modell größer oder kleiner wird.", dir,
            { tag: "Richtung vertauscht", rule: dir, next: `Vergleiche ${fmt(scaleA)} und ${fmt(scaleB)}: Wird das zweite Modell größer oder kleiner als ${heightA} cm?`, row: 2, short: `Das zweite Modell wird ${bigger ? "höher" : "niedriger"} als ${heightA} cm.` })] : []),
          mk(heightA, "Das ist die Höhe des ersten Modells.", `Das erste Modell ist ${heightA} cm hoch. Das zweite hat einen anderen Maßstab, deshalb ist es anders hoch.`,
            { tag: "erstes Modell", rule: "Über die wirkliche Höhe rechnen: erst mal der alten, dann durch die neue Maßstabszahl.", next: "Rechne zuerst die wirkliche Höhe des Gebäudes aus.", row: 0, short: `Das ist das erste Modell – das zweite hat ${textB}.` }),
          mk(heightA * scaleA, "Das ist die wirkliche Höhe in cm.", "Die wirkliche Höhe hast du richtig ausgerechnet. Das ist aber noch nicht das zweite Modell.",
            { tag: "nicht geteilt", rule: "Über die wirkliche Höhe rechnen: erst mal der alten, dann durch die neue Maßstabszahl.", next: "Rechne von der wirklichen Höhe auf das zweite Modell um.", row: 1, short: `Es fehlt noch : ${fmt(scaleB)}.` }),
          mk(heightA * scaleB, "Mit dem neuen Maßstab malgenommen statt geteilt.", "Du hast die Höhe des ersten Modells mit der neuen Maßstabszahl malgenommen.",
            { tag: "falsch malgenommen", rule: "Über die wirkliche Höhe rechnen: erst mal der alten, dann durch die neue Maßstabszahl.", next: "Rechne über die wirkliche Höhe: erst mal der alten Maßstabszahl, dann durch die neue.", row: 0, short: `Erst mal ${fmt(scaleA)}, dann durch ${fmt(scaleB)}.` }),
          mk((heightA * scaleA) / 100, "Das ist die wirkliche Höhe in Metern.", "Das ist die Höhe des echten Gebäudes. Gefragt ist die Höhe des zweiten Modells in cm.",
            { tag: "echtes Gebäude", rule: "Über die wirkliche Höhe rechnen: erst mal der alten, dann durch die neue Maßstabszahl.", next: "Teile die wirkliche Höhe (in cm) durch die neue Maßstabszahl.", row: 1, short: "Das ist das echte Gebäude – in cm und durch die neue Maßstabszahl teilen." }),
        ] }), " hoch.")],
        hint: `Wie hoch ist das Gebäude in Wirklichkeit? Nimm ${heightA} cm mal ${fmt(scaleA)}.`,
        hintRetry: `${heightA} cm · ${fmt(scaleA)} = ${fmt(heightA * scaleA)} cm. Wie oft passt ${fmt(scaleB)} in diese Länge?`,
        explanation: `${heightA} cm · ${fmt(scaleA)} = ${fmt(heightA * scaleA)} cm; ${fmt(heightA * scaleA)} cm : ${fmt(scaleB)} = ${fmt(heightB)} cm`,
        worked: [
          WC("Wirkliche Höhe", "Erst die Höhe des echten Gebäudes: mal der alten Maßstabszahl.", [`${heightA} cm · ${fmt(scaleA)} = ${fmt(heightA * scaleA)} cm`, `= ${fmt((heightA * scaleA) / 100)} m`]),
          WC("Zweites Modell", "Dann durch die neue Maßstabszahl teilen.", [`${fmt(heightA * scaleA)} cm : ${fmt(scaleB)} = **${fmt(heightB)} cm**`]),
          WC("Probe", same ? "Gleicher Maßstab – gleiche Höhe wie das erste Modell." : `${bigger ? moreText(r).replace(" so hoch", "") : lessText(r).replace(" so hoch", "")} so hoch wie das erste Modell – das passt.`, [same ? `${heightA} cm = ${fmt(heightB)} cm` : `${heightA} cm ${bigger ? "·" : ":"} ${r} = ${fmt(heightB)} cm`]),
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// massstab-vergroesserung

/** Tiere/Dinge mit echter Länge (mm) und passenden Vergrößerungen */
const TINY: { id: ScalePicName; name: string; realMm: number[]; scales: number[] }[] = [
  { id: "ameise", name: "eine Ameise", realMm: [4, 5, 6, 7, 8, 9], scales: [10, 5, 20] },
  { id: "fliege", name: "eine Stubenfliege", realMm: [5, 6, 7, 8, 9], scales: [10, 5] },
  { id: "marienkaefer", name: "ein Marienkäfer", realMm: [5, 6, 7, 8], scales: [10, 5] },
  { id: "floh", name: "ein Floh", realMm: [1, 2, 3], scales: [10, 20] },
  { id: "zecke", name: "eine Zecke", realMm: [2, 3, 4, 5], scales: [10, 20] },
  { id: "biene", name: "eine Biene", realMm: [11, 12, 13, 14, 15, 16], scales: [5, 10] },
  { id: "muecke", name: "eine Mücke", realMm: [3, 4, 5, 6, 7], scales: [10, 20] },
  { id: "wespe", name: "eine Wespe", realMm: [12, 14, 15, 16, 18], scales: [5, 10] },
  { id: "ohrwurm", name: "ein Ohrwurm", realMm: [10, 12, 14], scales: [10, 5] },
  { id: "silberfisch", name: "ein Silberfischchen", realMm: [8, 10, 12], scales: [10, 5] },
  { id: "motte", name: "eine Kleidermotte", realMm: [6, 8, 10], scales: [10, 5] },
  { id: "assel", name: "eine Kellerassel", realMm: [9, 10, 12, 14], scales: [10, 5] },
  { id: "kartoffelkaefer", name: "ein Kartoffelkäfer", realMm: [9, 10, 11, 12], scales: [10, 5] },
  { id: "bettwanze", name: "eine Bettwanze", realMm: [4, 5, 6], scales: [10, 20] },
  { id: "blattlaus", name: "eine Blattlaus", realMm: [2, 3, 4], scales: [10, 20] },
  { id: "grashuepfer", name: "ein Grashüpfer", realMm: [15, 20, 25], scales: [10, 5] },
  { id: "spinne", name: "eine Kreuzspinne", realMm: [10, 12, 15], scales: [10, 5] },
  { id: "hummel", name: "eine Hummel", realMm: [14, 16, 18, 20], scales: [10, 5] },
];

const SCALES_TO_SORT: { label: string; ratio: number }[] = [
  { label: "1 : 100 000", ratio: 1 / 100_000 }, { label: "1 : 25 000", ratio: 1 / 25_000 }, { label: "1 : 1000", ratio: 1 / 1000 },
  { label: "1 : 100", ratio: 1 / 100 }, { label: "1 : 10", ratio: 1 / 10 }, { label: "1 : 2", ratio: 1 / 2 },
  { label: "1 : 1", ratio: 1 }, { label: "2 : 1", ratio: 2 }, { label: "5 : 1", ratio: 5 }, { label: "10 : 1", ratio: 10 },
  { label: "50 : 1", ratio: 50 }, { label: "100 : 1", ratio: 100 },
];

function magnifyTask(rng: Rng, scales: number[], bothWays: boolean) {
  const item = pick(rng, TINY.filter((entry) => entry.scales.some((scale) => scales.includes(scale))));
  const scale = pick(rng, item.scales.filter((entry) => scales.includes(entry)));
  const realMm = pick(rng, item.realMm);
  const picMm = realMm * scale;
  const toReal = !bothWays || rng() < 0.6;
  return { item, scale, realMm, picMm, toReal };
}

const massstabVergroesserung: BlockDef = {
  id: "massstab-vergroesserung",
  levels: [1, 2, 3],
  generate(level, rng) {
    if (level === 3 && rng() < 0.45) {
      const items = sample(rng, SCALES_TO_SORT, pick(rng, [4, 5]));
      return {
        steps: [{
          instruction: "Ordne die Maßstäbe: zuerst der, bei dem das Bild im Vergleich zur Wirklichkeit am kleinsten ist.",
          content: [withSortMistakes(sortNode(rng, items.map((entry) => ({ text: entry.label, key: entry.ratio })), true, "kleinstes Bild zuerst"),
            (label) => SCALES_TO_SORT.find((entry) => entry.label === label)!.ratio, true, [
              { key: (label) => Math.max(...label.split(":").map((part) => Number(part.replace(/\s/g, "")))),
                message: "Es kommt darauf an, auf welcher Seite die große Zahl steht.",
                why: "Du hast nur nach der großen Zahl sortiert. Steht sie hinten (1 : …), ist das Bild eine Verkleinerung – je größer die Zahl, desto kleiner das Bild. Steht sie vorne (… : 1), ist es eine Vergrößerung.",
                tag: "nur große Zahl", rule: R_KIND, next: "Sortiere zuerst in Verkleinerungen und Vergrößerungen.", row: 0, short: "Es zählt auch, auf welcher Seite die große Zahl steht." },
              { key: (label) => { const r = SCALES_TO_SORT.find((entry) => entry.label === label)!.ratio; return r < 1 ? 1 - r : r; },
                message: "Bei den Verkleinerungen stimmt die Reihenfolge nicht.",
                why: "Bei 1 : … ist die Zahl hinter dem Doppelpunkt die Maßstabszahl. Sie gibt an, durch wie viel die Wirklichkeitslänge geteilt wird, um die Bildlänge zu erhalten. Je größer diese Zahl, desto kleiner wird das Bild im Vergleich zur Wirklichkeit.",
                tag: "Verkleinerungen", rule: "Bei 1 : … gilt: Je größer die Zahl hinten, desto kleiner das Bild.", next: "Ordne die Verkleinerungen noch einmal nach der Zahl hinter dem Doppelpunkt.", row: 1, short: "Bei 1 : … kommt die größte Zahl hinten zuerst." },
              { key: (label) => { const r = SCALES_TO_SORT.find((entry) => entry.label === label)!.ratio; return r > 1 ? 1000 - r : r; },
                message: "Bei den Vergrößerungen stimmt die Reihenfolge nicht.",
                why: "Bei … : 1 gilt: Je größer die Zahl vor dem Doppelpunkt, desto größer das Bild.",
                tag: "Vergrößerungen", rule: "Bei … : 1 gilt: Je größer die Zahl vorne, desto größer das Bild.", next: "Ordne die Vergrößerungen noch einmal nach der Zahl vor dem Doppelpunkt.", row: 2, short: "Die größte Zahl vorne gehört ganz ans Ende." },
            ], (first, second) => `Vergleiche ${first} und ${second}: Ist es eine Verkleinerung (große Zahl hinten) oder eine Vergrößerung (große Zahl vorne)?`,
            { compare: 3, order: 3, swapNext: "Überlege bei beiden Maßstäben, bei welchem das Bild kleiner ist.", swapRule: R_KIND })],
          hint: `Bei ${items[0].label}: Steht die große Zahl vorne oder hinten? Das entscheidet Verkleinerung oder Vergrößerung.`,
          explanation: [...items].sort((a, b) => a.ratio - b.ratio).map((entry) => entry.label).join(" < "),
          worked: [
            W("Nach Art sortieren", "1 : … sind Verkleinerungen, … : 1 sind Vergrößerungen. Alle Verkleinerungen kommen zuerst."),
            WC("Verkleinerungen", "Je größer die Zahl hinter dem Doppelpunkt, desto kleiner das Bild.", [items.filter((entry) => entry.ratio < 1).sort((a, b) => a.ratio - b.ratio).map((entry) => entry.label).join(", ") || "keine"]),
            WC("Vergrößerungen", "Je größer die Zahl vor dem Doppelpunkt, desto größer das Bild.", [items.filter((entry) => entry.ratio > 1).sort((a, b) => a.ratio - b.ratio).map((entry) => entry.label).join(", ") || "keine"]),
            WC("Reihenfolge", "Erst die Verkleinerungen, dann 1 : 1, dann die Vergrößerungen.", [`**${[...items].sort((a, b) => a.ratio - b.ratio).map((entry) => entry.label).join(" < ")}**`]),
          ],
        }],
      };
    }
    if (level === 3) {
      // Vergrößerung oder Verkleinerung selbst erkennen
      const magnify = rng() < 0.5;
      if (magnify) {
        const { item, scale, realMm, picMm } = magnifyTask(rng, [5, 10, 20], false);
        return {
          context: "tier: " + item.id,
          intro: [text(`Auf einem Poster ist ${item.name} im Maßstab ${scale} : 1 abgebildet. Auf dem Poster ist das Tier ${cmText(picMm)} lang.`)],
          steps: [{
            instruction: "Vergrößerung oder Verkleinerung? Wie lang ist das Tier in Wirklichkeit?",
            content: [
              text("Das Poster zeigt ", selW(["eine Vergrößerung", "eine Verkleinerung"], 0, [{ option: 1, message: "Schau, wo die große Zahl steht.", why: `Beim Maßstab steht vorne das Bild, hinten die Wirklichkeit. Bei ${scale} : 1 steht die große Zahl vorne.`,
                tag: "Verkleinerung", rule: R_SIDES, next: "Überlege: Ist das Bild dann größer oder kleiner als in Wirklichkeit?", row: 1, short: "Die große Zahl steht vorne beim Bild – das Poster ist größer." }]), "."),
              text("In Wirklichkeit ist das Tier ", numW(realMm, { unit: "mm", fallback: [
                mk(picMm - scale, "Nicht abziehen – teilen.", "Der Maßstab sagt nicht, wie viel dazugekommen ist, sondern wie oft das Poster größer ist.",
                  { tag: "abgezogen", rule: R_TIMES, next: "Rechne die Poster-Länge in mm um und teile durch die Maßstabszahl.", row: 3, short: `Nicht minus ${scale}, sondern : ${scale}.` }),
              ], mistakes: [
                mk(picMm * scale, "In Wirklichkeit ist das Tier kleiner als auf dem Poster. Teile durch die Maßstabszahl.", `Du hast mit ${scale} malgenommen. Das Poster zeigt das Tier aber ${scale}-mal so groß wie in Wirklichkeit – in Wirklichkeit ist es also kleiner.`,
                  { tag: "malgenommen", rule: "Vom Bild in die Wirklichkeit: Bei einer Vergrößerung teilst du.", next: "Bei einer Vergrößerung ist das Bild größer als die Wirklichkeit – teile durch die Maßstabszahl.", row: 3, short: `Durch ${scale}, nicht mal ${scale}.` }),
                mk(picMm, "Das ist die Länge auf dem Poster.", `Du hast die Länge auf dem Poster (in mm) abgeschrieben. In Wirklichkeit ist das Tier ${scale}-mal kleiner.`,
                  { tag: "nicht geteilt", rule: "Vom Bild in die Wirklichkeit: Bei einer Vergrößerung teilst du.", next: "Es fehlt noch ein Schritt: durch die Maßstabszahl teilen.", row: 3, short: `Das ist das Poster – es fehlt noch : ${scale}.` }),
                mk(picMm / 10, "Das ist die Poster-Länge in cm.", "Das ist die Länge auf dem Poster in Zentimetern.",
                  { tag: "Poster in cm", rule: "Von cm in mm multiplizierst du mit 10; das Komma rückt eine Stelle nach rechts.", next: "Rechne die Poster-Länge mit 10 in Millimeter um.", row: 2, short: "Erst cm in mm umrechnen." }),
                mk(realMm * 10, "Das Ergebnis ist zehnmal zu groß.", "Prüfe die Umrechnung von cm in mm und das anschließende Teilen durch die Maßstabszahl.",
                  { tag: "zehnmal zu groß", rule: "Von cm in mm multiplizierst du mit 10; das Komma rückt eine Stelle nach rechts.", next: "Prüfe beide Schritte: erst in mm umrechnen, dann durch die Maßstabszahl teilen.", row: 3, short: "Prüfe die Umrechnung und die Division." }),
              ] }), " lang."),
            ],
            hint: `Bei ${scale} : 1: Wo steht die große Zahl, vorne oder hinten? Was folgt daraus für das Bild?`,
            hintRetry: `${cmText(picMm)} sind ${picMm} mm. Wie oft passt ${scale} in diese Länge?`,
            explanation: `Vergrößerung. ${cmText(picMm)} = ${picMm} mm; ${picMm} mm : ${scale} = ${realMm} mm`,
            worked: [
              WC("Maßstab lesen", "Vorne steht die Länge auf dem Bild, hinten die Länge in Wirklichkeit.", [`${scale} : 1`, "Bild : Wirklichkeit"]),
              W("Vergrößerung?", `Die große Zahl steht vorne beim Bild: Das Poster zeigt **eine Vergrößerung**. Alles ist ${scale}-mal so groß.`),
              WC("In mm umrechnen", "Von cm in mm mit 10 multiplizieren; das Komma rückt eine Stelle nach rechts.", [`${cmText(picMm)} = ${picMm} mm`]),
              WC("In Wirklichkeit", `Das echte Tier ist ${scale}-mal kleiner. Also teilst du.`, [`${picMm} mm : ${scale} = **${realMm} mm**`]),
            ],
          }],
        };
      }
      const model = pick(rng, MODELS);
      const len = pick(rng, model.modelCm);
      const realCm = len * model.scale;
      return {
        context: "modell: " + model.id,
        intro: [text(model.say(`${len} cm`))],
        steps: [{
          instruction: `Vergrößerung oder Verkleinerung? ${model.ask}`,
          content: [
            text("Das Modell ist ", selW(["eine Vergrößerung", "eine Verkleinerung"], 1, [{ option: 0, message: "Schau, wo die große Zahl steht.", why: `Beim Maßstab steht vorne das Modell, hinten die Wirklichkeit. Bei 1 : ${model.scale} steht die große Zahl hinten.`,
              tag: "Vergrößerung", rule: "Beim Maßstab steht vorne das Modell, hinten die Wirklichkeit.", next: "Überlege: Ist das Modell dann größer oder kleiner als das Original?", row: 1, short: "Die große Zahl steht hinten bei der Wirklichkeit – das Modell ist kleiner." }]), "."),
            text("In Wirklichkeit: ", numW(realCm, { unit: "cm", fallback: [
              mk(len + model.scale, "Nicht addieren – malnehmen.", "Der Maßstab sagt nicht, wie viel dazukommt, sondern wie oft das Original größer ist als das Modell.",
                { tag: "addiert", rule: R_TIMES, next: "Nimm mit der Maßstabszahl mal.", row: 2, short: `Nicht ${len} + ${model.scale}, sondern ${len} · ${model.scale}.` }),
            ], mistakes: [
              mk(len / model.scale, "Das Modell ist kleiner als das Original. In Wirklichkeit ist es größer – nimm mal.", `Du hast geteilt. Das Original ist aber ${model.scale}-mal so groß wie das Modell.`,
                { tag: "geteilt", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm mit der Maßstabszahl mal.", row: 2, short: `Mal ${model.scale}, nicht durch ${model.scale}.` }),
              mk(len, "Das ist die Länge des Modells.", `Du hast die Modell-Länge abgeschrieben. Das Original ist ${model.scale}-mal so groß.`,
                { tag: "abgeschrieben", rule: "Vom Modell in die Wirklichkeit: mal die Maßstabszahl.", next: "Nimm mit der Maßstabszahl mal.", row: 2, short: `Das ist das Modell – es fehlt noch · ${model.scale}.` }),
              mk(realCm / 100, "Das wären Meter – gefragt ist cm.", "Du hast schon in Meter umgerechnet. Gefragt ist die Länge in cm.",
                { tag: "Meter statt cm", next: "Lass das Ergebnis in cm stehen.", row: 2, short: "Das sind Meter – gefragt war cm." }),
              mk(realCm * 10, "Da ist eine Null zu viel.", "Beim Malnehmen ist eine Null zu viel dazugekommen.",
                { tag: "Null zu viel", rule: "Erst ohne die Nullen rechnen, dann alle Nullen anhängen.", next: "Rechne noch einmal: zuerst ohne die Nullen, dann alle Nullen anhängen.", row: 2, short: "Eine Null zu viel angehängt." }),
            ] })),
          ],
          hint: `Der Maßstab 1 : ${model.scale} entscheidet die Richtung. Wird es größer oder kleiner, und was rechnest du mit ${len} cm?`,
          explanation: `Verkleinerung. ${len} cm · ${model.scale} = ${fmt(realCm)} cm`,
          worked: [
            WC("Maßstab lesen", "Vorne steht das Modell, hinten die Wirklichkeit.", [`1 : ${model.scale}`, "Modell : Wirklichkeit"]),
            W("Verkleinerung?", "Die große Zahl steht hinten bei der Wirklichkeit: Das Modell ist **eine Verkleinerung**."),
            WC("In Wirklichkeit", `Das Original ist ${model.scale}-mal so groß. Also mal ${model.scale}.`, [`${len} cm · ${model.scale} = **${fmt(realCm)} cm**`]),
          ],
        }],
      };
    }
    if (level === 1) {
      // Stufe 1: alles in mm – nur durch die Maßstabszahl teilen, keine Umrechnung
      const { item, scale, realMm, picMm } = magnifyTask(rng, [10], false);
      const book = pick(rng, ["Im Biologiebuch", "Auf einem Poster", "In einem Tierlexikon"]);
      const divRule = "Vom Bild in die Wirklichkeit: Bei einer Vergrößerung teilst du.";
      return {
        context: "tier: " + item.id,
        intro: [text(`${book} ist ${item.name} im Maßstab ${scale} : 1 abgebildet. Auf dem Bild ist das Tier ${picMm} mm lang.`), toRealPic("auf dem Bild", `${picMm} mm`, `: ${scale}`, "left", item.id)],
        steps: [{
          instruction: "Wie lang ist das Tier in Wirklichkeit?",
          content: [text("In Wirklichkeit: ", numW(realMm, { unit: "mm", fallback: [
            mk(picMm - scale, "Nicht abziehen – teilen.", "Der Maßstab sagt nicht, wie viel dazugekommen ist, sondern wie oft das Bild größer ist.",
              { tag: "abgezogen", rule: R_TIMES, next: `Teile die Länge auf dem Bild durch ${scale}.`, row: 2, short: `Nicht minus ${scale}, sondern : ${scale}.` }),
          ], mistakes: [
            mk(picMm * scale, `Das Tier ist in Wirklichkeit kleiner als auf dem Bild. Teile durch ${scale}.`, `Du hast mit ${scale} malgenommen. Das Bild ist aber ${scale}-mal so groß wie das echte Tier – in Wirklichkeit ist es kleiner.`,
              { tag: "malgenommen", rule: divRule, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: 1, short: `Durch ${scale}, nicht mal ${scale}.` }),
            mk(picMm, "Das ist die Länge auf dem Bild.", `Das ist die Länge auf dem Bild. In Wirklichkeit ist das Tier ${scale}-mal kleiner.`,
              { tag: "nicht geteilt", rule: divRule, next: "Es fehlt noch ein Schritt: durch die Maßstabszahl teilen.", row: 2, short: `Das ist das Bild – es fehlt noch : ${scale}.` }),
            mk(realMm * 10, "Da ist eine Null zu viel.", "Bei dir ist beim Teilen eine Null zu viel übrig geblieben.",
              { tag: "zehnmal zu groß", rule: divRule, next: `Teile genau durch ${scale}: eine Null streichen.`, row: 2, short: `${picMm} mm : ${scale} = ${realMm} mm.` }),
            mk(realMm / 10, "Da fehlt eine Null.", "Bei dir ist beim Teilen eine Null zu viel weggefallen.",
              { tag: "Null fehlt", rule: divRule, next: `Teile genau durch ${scale}: nur eine Null streichen.`, row: 2, short: `${picMm} mm : ${scale} = ${realMm} mm.` }),
          ] })), ],
          hint: `Auf dem Bild ist das Tier ${picMm} mm lang. Wie oft passt ${scale} hinein?`,
          explanation: `${picMm} mm : ${scale} = ${realMm} mm`,
          worked: [
            WC("Maßstab lesen", `1 mm in Wirklichkeit sind ${scale} mm auf dem Bild.`, [`${scale} : 1`, "Bild : Wirklichkeit"]),
            W("Richtung", `Das Bild ist ${scale}-mal so groß. Das echte Tier ist also ${scale}-mal kleiner: Du teilst.`),
            WC("In Wirklichkeit", "Durch 10 heißt: eine Null streichen.", [`${picMm} mm : ${scale} = **${realMm} mm**`]),
          ],
        }],
      };
    }
    const { item, scale, realMm, picMm, toReal } = magnifyTask(rng, [5, 20], level === 2);
    const book = pick(rng, ["Im Biologiebuch", "Auf einem Poster", "In einem Tierlexikon"]);
    if (toReal) {
      // Zeilen im Lösungsweg: 0 = Maßstab lesen, 1 = Richtung, 2 = in mm, 3 = in Wirklichkeit
      const divRule = "Vom Bild in die Wirklichkeit: Bei einer Vergrößerung teilst du.";
      const toRealMistakes = [
        mk(picMm * scale, "Das Tier ist in Wirklichkeit kleiner als auf dem Bild. Teile durch die Maßstabszahl.",
          `Du hast mit ${scale} malgenommen. Das Bild ist aber ${scale}-mal so groß wie das echte Tier – in Wirklichkeit ist es kleiner.`,
          { tag: "malgenommen", rule: divRule, next: "Teile durch die Maßstabszahl, statt malzunehmen.", row: 1, short: `Durch ${scale}, nicht mal ${scale}.` }),
        mk(picMm / 10 / scale, "Rechne zuerst die Bildlänge in mm um.", "Du hast die cm-Zahl geteilt. Das Ergebnis soll aber in mm sein.",
          { tag: "nicht in mm", rule: "1 cm = 10 mm.", next: "Rechne die Länge zuerst in mm um (1 cm = 10 mm).", row: 2, short: `Erst in mm: ${cmText(picMm)} = ${picMm} mm.` }),
        mk(picMm, "Das ist die Länge auf dem Bild.", `Das ist die Bildlänge in mm. In Wirklichkeit ist das Tier ${scale}-mal kleiner.`,
          { tag: "nicht geteilt", rule: divRule, next: "Es fehlt noch ein Schritt: durch die Maßstabszahl teilen.", row: 3, short: `Das ist das Bild – es fehlt noch : ${scale}.` }),
        mk(picMm / 10, "Das ist die Bildlänge in cm.", "Das ist die Länge auf dem Bild – und dazu noch in cm.",
          { tag: "Bild in cm", rule: divRule, next: "Rechne die Länge zuerst in mm um (1 cm = 10 mm).", row: 2, short: `Das ist das Bild in cm – erst in mm, dann : ${scale}.` }),
        mk(realMm * 10, "Das Ergebnis ist zehnmal zu groß.", "Prüfe die Umrechnung von cm in mm und das anschließende Teilen durch die Maßstabszahl.",
          { tag: "zehnmal zu groß", rule: "Von cm in mm multiplizierst du mit 10; das Komma rückt eine Stelle nach rechts.", next: "Prüfe die Umrechnung und die anschließende Division.", row: 3, short: "Prüfe beide Rechenschritte." }),
        mk((picMm / 10) * scale, "Das Tier ist in Wirklichkeit kleiner – und rechne zuerst in mm um.", "Du hast die cm-Zahl vom Bild mit der Maßstabszahl malgenommen. Das echte Tier ist aber kleiner als auf dem Bild.",
          { tag: "mal statt geteilt", rule: divRule, next: "Rechne die Bildlänge in mm um und teile dann durch die Maßstabszahl.", row: 1, short: `Erst in mm, dann durch ${scale} teilen.` }),
      ];
      const minusMistake = mk(picMm - scale, "Nicht abziehen – teilen.", "Der Maßstab sagt nicht, wie viel dazugekommen ist, sondern wie oft das Bild größer ist.",
        { tag: "abgezogen", rule: R_TIMES, next: "Rechne die Bildlänge in mm um und teile durch die Maßstabszahl.", row: 3, short: `Nicht minus ${scale}, sondern : ${scale}.` });
      const content: Content[] =
        [text("In Wirklichkeit: ", numW(realMm, { unit: "mm", mistakes: toRealMistakes, fallback: [minusMistake] }))];
      return {
        context: "tier: " + item.id,
        intro: [text(`${book} ist ${item.name} im Maßstab ${scale} : 1 abgebildet. Auf dem Bild ist das Tier ${cmText(picMm)} lang.`), toRealPic("auf dem Bild", cmText(picMm), `: ${scale}`, "left", item.id)],
        steps: [{
          instruction: "Wie lang ist das Tier in Wirklichkeit?",
          content,
          hint: `Wie viele Millimeter sind ${cmText(picMm)}?`,
          hintRetry: `${cmText(picMm)} sind ${picMm} mm. Wie oft passt ${scale} in diese Länge?`,
          explanation: `${cmText(picMm)} = ${picMm} mm; ${picMm} mm : ${scale} = ${realMm} mm`,
          worked: [
            WC("Maßstab lesen", `1 mm in Wirklichkeit sind ${scale} mm auf dem Bild.`, [`${scale} : 1`, "Bild : Wirklichkeit"]),
            W("Richtung", `Das Bild ist ${scale}-mal so groß. Das echte Tier ist also ${scale}-mal kleiner: Du teilst.`),
            WC("In mm umrechnen", "Von cm in mm mit 10 multiplizieren; das Komma rückt eine Stelle nach rechts.", [`${cmText(picMm)} = ${picMm} mm`]),
            WC("In Wirklichkeit", `Teile durch ${scale}.`, [`${picMm} mm : ${scale} = **${realMm} mm**`]),
            ...(scale === 10 ? [W("Abkürzung", "Bei 10 : 1 werden aus cm auf dem Bild genauso viele mm in Wirklichkeit.")] : []),
          ],
        }],
      };
    }
    return {
      context: "tier: " + item.id,
      intro: [text(`${capitalize(item.name)} ist in Wirklichkeit ${realMm} mm lang. ${book} soll das Tier im Maßstab ${scale} : 1 abgebildet werden.`), fromRealPic("auf dem Bild", `${realMm} mm`, `· ${scale}`, "left", item.id)],
      steps: [{
        instruction: "Wie lang wird das Tier auf dem Bild?",
        content: [text("Auf dem Bild: ", numW(picMm / CM, { unit: "cm", fallback: [
          mk(realMm + scale, "Nicht addieren – malnehmen.", "Der Maßstab sagt nicht, wie viel dazukommt, sondern wie oft alles auf dem Bild größer ist.",
            { tag: "addiert", rule: R_TIMES, next: "Nimm mit der Maßstabszahl mal und rechne dann in cm um.", row: 1, short: `Nicht ${realMm} + ${scale}, sondern ${realMm} · ${scale}.` }),
        ], mistakes: [
          mk(picMm, "Das sind Millimeter. Rechne in cm um.", "Das Malnehmen stimmt – die Länge steht aber noch in Millimetern. Gefragt sind Zentimeter.",
            { tag: "noch mm", rule: "Von mm in cm teilst du durch 10; das Komma rückt eine Stelle nach links.", next: "Teile die Millimeterangabe durch 10.", row: 2, short: "Von mm in cm: durch 10, Komma eine Stelle nach links." }),
          mk(realMm, "Das ist die Länge in Wirklichkeit.", `Du hast die wirkliche Länge abgeschrieben. Auf dem Bild ist alles ${scale}-mal so groß.`,
            { tag: "abgeschrieben", rule: "Von der Wirklichkeit ins Bild: Bei einer Vergrößerung nimmst du mal.", next: "Nimm mit der Maßstabszahl mal und rechne dann in cm um.", row: 1, short: `Das ist die Wirklichkeit – es fehlt noch · ${scale}.` }),
          mk(realMm / 10, "Das ist die wirkliche Länge in cm.", `Du hast nur in cm umgerechnet. Auf dem Bild ist das Tier aber ${scale}-mal so groß.`,
            { tag: "nicht malgenommen", rule: "Von der Wirklichkeit ins Bild: Bei einer Vergrößerung nimmst du mal.", next: "Nimm noch mit der Maßstabszahl mal.", row: 1, short: `Es fehlt noch · ${scale}.` }),
          mk(picMm / 100, "Du hast durch 100 statt durch 10 geteilt.", "Von Millimetern zu Zentimetern ist der Umrechnungsfaktor 10.",
            { tag: "Faktor 100 statt 10", rule: "Von mm in cm teilst du durch 10; das Komma rückt eine Stelle nach links.", next: "Teile die Millimeterangabe durch 10.", row: 2, short: "Durch 10 statt durch 100 teilen." }),
          mk(picMm * 10, "Falsche Richtung beim Umrechnen: In cm wird die Zahl kleiner.", "Das Malnehmen mit dem Maßstab stimmt. Beim Umrechnen von mm in cm muss die Zahl kleiner werden.",
            { tag: "falsche Richtung", rule: "Von mm in cm teilst du durch 10; das Komma rückt eine Stelle nach links.", next: "Teile die Millimeterangabe durch 10 statt mit 10 zu multiplizieren.", row: 2, short: "Durch 10 teilen, nicht mit 10 multiplizieren." }),
          mk(realMm / scale, "Falsche Richtung: Auf dem Bild ist das Tier größer.", `Du hast geteilt. ${scale} : 1 ist eine Vergrößerung – auf dem Bild ist alles ${scale}-mal so groß.`,
            { tag: "geteilt", rule: "Von der Wirklichkeit ins Bild: Bei einer Vergrößerung nimmst du mal.", next: "Nimm mit der Maßstabszahl mal, statt zu teilen.", row: 1, short: `Mal ${scale}, nicht durch ${scale}.` }),
        ] }))],
        hint: `Das Bild ist ${scale}-mal so groß. Wird ${fmt(realMm)} mm größer oder kleiner, und was rechnest du?`,
        hintRetry: `${realMm} mm · ${scale} = ${picMm} mm. Wie viele Zentimeter sind das?`,
        explanation: `${realMm} mm · ${scale} = ${picMm} mm = ${cmText(picMm)}`,
        worked: [
          WC("Maßstab lesen", `Auf dem Bild ist alles ${scale}-mal so groß wie in Wirklichkeit.`, [`1 mm → ${scale} mm auf dem Bild`]),
          WC("Auf dem Bild", `Nimm die wirkliche Länge mal ${scale}.`, [`${realMm} mm · ${scale} = ${picMm} mm`]),
          WC("In cm umrechnen", "Von mm in cm durch 10 teilen; das Komma rückt eine Stelle nach links.", [`${picMm} mm = **${cmText(picMm)}**`]),
        ],
      }],
    };
  },
};

export const massstabBlocks: BlockDef[] = [
  massstabBedeutung,
  massstabKarteZuWirklichkeit,
  massstabWirklichkeitZuBild,
  massstabTabelle,
  massstabModelle,
  massstabVergroesserung,
];
