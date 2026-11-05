// Mustervorlagen für die „weiteren Darstellungen“ des visuellen Editors: sinnvolle, gültige Startwerte je Knotenart.
// Reine Daten (kein React), damit ein Skript sie gegen testTemplate prüfen kann.
import { profil } from "@schule/kern/src/shared/profil";
export type Obj = Record<string, unknown>;

export interface NodeSample {
  key: string;
  label: string;
  hint: string;
  /** Steht im Hauptmenü „Darstellung hinzufügen“ statt unter „Weitere Darstellungen“ */
  main?: boolean;
  /** Gibt es eine Fassung ohne Antwortfelder (für Situation und Bild zum Tipp)? */
  gapless: boolean;
  make: (noGaps: boolean, notation?: "tex" | "typst") => Obj;
}

const num = (answer: number | string, extra: Obj = {}): Obj => ({ gap: "number", answer, ...extra });

/** Anzeigenamen aller Darstellungsarten */
export const NODE_NAMES: Record<string, string> = {
  text: "Text mit Feldern", math: "Formel", table: "Tabelle", choice: "Ankreuzen", sort: "Sortieren", match: "Zuordnen", image: "Bild",
  numberline: "Zahlenstrahl", bars: "Säulendiagramm", coord: "Koordinatensystem", figure: "Zeichnung", grid: "Kästchenpapier", tally: "Strichliste",
  placevalue: "Stellenwerttafel", map: "Karte", coord3: "Raumkoordinaten", solid3d: "Körper (3D)", balance: "Waage", wheel: "Glücksrad", tree: "Baumdiagramm",
  eqchain: "Umformungskette", opchain: "Rechenkette", solset: "Lösungsmenge", fourfold: "Vierfeldertafel", column: "Schriftliches Rechnen",
  pie: "Kreisdiagramm", strip: "Streifendiagramm", clock: "Uhr", hist: "Histogramm", boxplot: "Boxplot", unitcircle: "Einheitskreis", crossnumber: "Kreuzzahlrätsel", sketch: "Sachskizze",
  chance: "Zufallsgeräte", dist: "Verteilung (Säulen)", arrowdiag: "Pfeildiagramm",
};

export const MORE_SAMPLES: NodeSample[] = [
  { key: "eqchain-choose", label: "Umformungskette: Knöpfe", hint: "Rechenzeichen und Zahl wählen", gapless: false, make: () => ({ t: "eqchain", start: "3x + 4 = 19", input: "choose" }) },
  { key: "eqchain-op", label: "Umformungskette: Befehl tippen", hint: "z. B. | − 4", gapless: false, make: () => ({ t: "eqchain", start: "3x + 4 = 19", input: "op" }) },
  { key: "eqchain-line", label: "Umformungskette: Befehl und Zeile", hint: "Befehl und neue Gleichung tippen", gapless: false, make: () => ({ t: "eqchain", start: "3x + 4 = 19", input: "line" }) },
  {
    key: "opchain", label: "Rechenkette", hint: "Gleichung rückwärts lösen", gapless: false,
    make: () => ({
      t: "opchain", v: "x", ops: [{ op: "·", n: 7 }, { op: "+", n: 16 }], values: [8, 56, 72], back: [null, null],
      fields: [num(8, { signed: true }), num(56, { signed: true })],
    }),
  },
  { key: "solset", label: "Lösungsmenge", hint: "L = { ☐ ; ☐ }", gapless: false, make: () => ({ t: "solset", answer: [2, 5] }) },
  {
    key: "numberline", label: "Zahlenstrahl", hint: "Punkt setzen oder Zahlen ablesen", main: true, gapless: true,
    make: (noGaps) => ({ t: "numberline", line: { start: 0, end: 10, step: 1, labelEvery: 5 }, ...(noGaps ? { marks: [{ value: 3, label: "A" }] } : { point: { gap: "point", answer: 5, tolerance: 0 } }) }),
  },
  {
    key: "bars", label: "Säulendiagramm", hint: "Säulen ziehen", main: true, gapless: true,
    make: (noGaps) => ({ t: "bars", orientation: "vertical", labels: ["A", "B"], values: [3, noGaps ? 5 : { gap: "bar", answer: 5 }], axisStep: 1, max: 10 }),
  },
  {
    key: "coord", label: "Koordinatensystem", hint: "Punkte, Linien, Graphen; Punkt setzen", gapless: true,
    make: (noGaps) => ({
      t: "coord", xMax: 6, yMax: 6, points: [{ at: [2, 3], label: "A" }],
      ...(noGaps ? {} : { place: [{ gap: "gridpoint", label: "B", answer: [4, 2] }] }),
    }),
  },
  {
    key: "figure", label: "Zeichnung", hint: "Vielecke, Strecken, Winkel auf Kästchen", gapless: true,
    make: () => ({ t: "figure", width: 8, height: 6, grid: true, items: [{ k: "polygon", points: [[1, 1], [5, 1], [5, 4], [1, 4]], label: "R" }] }),
  },
  {
    key: "tree", label: "Baumdiagramm", hint: "Wahrscheinlichkeiten an den Ästen", gapless: true,
    make: (noGaps) => ({
      t: "tree", root: "Start",
      children: [{ label: ["rot"], p: [noGaps ? "0,4" : num(0.4, { decimal: true })] }, { label: ["blau"], p: ["0,6"] }],
    }),
  },
  {
    key: "fourfold", label: "Vierfeldertafel", hint: "zwei Merkmale, Summen", gapless: true,
    make: (noGaps) => ({
      t: "fourfold", colHeads: ["A", "nicht A"], rowHeads: ["B", "nicht B"],
      cells: [[["10"], ["20"], ["30"]], [["15"], ["5"], ["20"]], [["25"], [noGaps ? "25" : num(25)], ["50"]]],
    }),
  },
  {
    key: "placevalue", label: "Stellenwerttafel", hint: "Ziffern in Spalten", gapless: true,
    make: (noGaps) => ({ t: "placevalue", columns: ["T", "H", "Z", "E"], rows: [["3", "4", "5", noGaps ? "6" : num("")]] }),
  },
  {
    key: "column", label: "Schriftliches Rechnen", hint: "Ziffern untereinander", gapless: true,
    make: (noGaps) => ({
      t: "column", rows: [{ cells: ["4", "7"] }, { op: "+", cells: ["2", "5"] }, { cells: noGaps ? ["7", "2"] : [num(7), num(2)] }], rules: [1],
    }),
  },
  {
    key: "pie", label: "Kreisdiagramm", hint: "Teile eines Ganzen", gapless: true,
    make: () => ({ t: "pie", title: "Lieblingsfach", labels: [profil.fach, "Sport", "Kunst"], values: [2, 1, 1], showValues: true }),
  },
  {
    key: "strip", label: "Streifendiagramm", hint: "Prozentstreifen", gapless: true,
    make: () => ({ t: "strip", title: "Anteile", labels: ["ja", "nein"], values: [3, 1], showValues: true, scale: true }),
  },
  { key: "clock", label: "Uhr", hint: "Uhrzeit anzeigen", gapless: true, make: () => ({ t: "clock", h: 3, m: 30 }) },
  {
    key: "wheel", label: "Glücksrad", hint: "Felder in Farben", gapless: true,
    make: () => ({ t: "wheel", sectors: [{ color: "green", label: "1" }, { color: "coral", label: "2" }, { color: "blue", label: "3" }], pointer: true }),
  },
  {
    key: "tally", label: "Strichliste", hint: "Striche zählen", gapless: true,
    make: (noGaps) => ({ t: "tally", title: "Lieblingsfarben", rows: [{ label: "Rot", count: 5 }, { label: "Blau", count: noGaps ? 3 : num("") }] }),
  },
  {
    key: "grid", label: "Kästchenpapier", hint: "gefärbte Kästchen, Figuren, Punkte setzen", gapless: true,
    make: (noGaps) => ({
      t: "grid", cols: 8, rows: 6, filled: [[1, 1], [2, 1], [1, 2]], caption: "1 Kästchen = 1 cm²",
      ...(noGaps ? {} : { place: [{ gap: "gridpoint", label: "P", answer: [5, 3] }] }),
    }),
  },
  { key: "map", label: "Karte", hint: "Maßstab und Strecke", gapless: true, make: () => ({ t: "map", scaleLabel: "1 : 50 000", lengthCm: 4, from: "A", to: "B" }) },
  {
    key: "coord3", label: "Raumkoordinaten", hint: "Punkte im Schrägbild", gapless: true,
    make: () => ({ t: "coord3", points: [{ at: [2, 3, 1], label: "A", guides: "box" }], numbers: true }),
  },
  {
    key: "sketch", label: "Sachskizze", hint: "Leiter, Rampe, Bogen, Gefäß …", gapless: true,
    make: () => ({ t: "sketch", width: 8, height: 5, items: [{ k: "ground", from: [0, 0], to: [8, 0] }, { k: "ladder", foot: [3, 0], top: [6, 4] }, { k: "dim", from: [3, 0], to: [6, 4], offset: 0.5, label: "?" }] }),
  },
  {
    key: "solid3d", label: "Körper (3D)", hint: "Quader, Pyramide, Kugel … drehbar, mit Maßen", gapless: true,
    make: () => ({ t: "solid3d", parts: [{ shape: "cuboid", a: 4, b: 3, c: 2, labels: { a: "4 cm", b: "3 cm", c: "2 cm" } }] }),
  },
  {
    key: "balance", label: "Waage", hint: "Gleichung als Waage", gapless: true,
    make: () => ({ t: "balance", left: { boxes: 1, weights: [3] }, right: { weights: [12] }, boxLabel: "x", tilt: "level" }),
  },
  {
    key: "unitcircle", label: "Einheitskreis", hint: "Winkel zeigen oder Punkt ziehen", gapless: true,
    make: (noGaps) => ({ t: "unitcircle", ...(noGaps ? { angle: 30 } : { point: { gap: "unitpoint", answer: 30 } }), show: ["sin", "cos"] }),
  },
  {
    key: "hist", label: "Histogramm", hint: "Klassen mit Häufigkeitsdichte", gapless: true,
    make: (noGaps) => ({
      t: "hist", edges: [0, 10, 20, 40], heights: noGaps ? [0.5, 1, 0.25] : [0.5, null, 0.25], yMax: 1.5, yStep: 0.5,
      ...(noGaps ? {} : { gaps: [{ cls: 1, gap: num("", { decimal: true }) }] }),
    }),
  },
  {
    key: "boxplot", label: "Boxplot", hint: "fünf Werte auf der Zahlengerade", gapless: true,
    make: (noGaps) => ({
      t: "boxplot", axis: { min: 0, max: 20, step: 2 },
      ...(noGaps ? { plots: [{ label: "Klasse", min: 2, q1: 5, median: 8, q3: 12, max: 18 }] } : { draw: { gap: "boxplot", label: "Klasse", snap: 1, answer: { min: 2, q1: 5, median: 8, q3: 12, max: 18 } } }),
    }),
  },
  {
    key: "chance", label: "Zufallsgeräte", hint: "Urne, Würfel, Münze, Karten, Ergebnisraster", gapless: true,
    make: () => ({ t: "chance", devices: [{ k: "urn", name: "Urne", balls: [{ color: "coral", n: 5 }, { color: "blue", n: 3 }], counts: true }, { k: "die", value: 4 }] }),
  },
  {
    key: "dist", label: "Verteilung (Säulen)", hint: "Binomialverteilung oder Tabelle von P(X = k)", gapless: true,
    make: () => ({ t: "dist", series: [{ binom: { n: 20, p: 0.3 } }], highlight: [[0, 4]] }),
  },
  {
    key: "arrowdiag", label: "Pfeildiagramm", hint: "zwei Mengen, Pfeile von links nach rechts", gapless: true,
    make: () => ({ t: "arrowdiag", left: ["1", "2", "3"], right: ["a", "b"], arrows: [[0, 0], [1, 0], [2, 1]], leftName: "A", rightName: "B" }),
  },
  {
    key: "crossnumber", label: "Kreuzzahlrätsel", hint: "Ziffern in einem Gitter", gapless: true,
    make: (noGaps) => ({
      t: "crossnumber", cells: [["4", noGaps ? "2" : num("")], [noGaps ? "3" : num(""), null]],
      numbers: [{ at: [0, 0], n: 1 }], across: ["1: 6 · 7"], down: ["1: 40 + 3"],
    }),
  },
];
