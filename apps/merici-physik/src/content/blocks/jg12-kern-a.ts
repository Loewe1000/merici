// Jahrgang 12, Kapitel „Atomkern“, Abschnitte 9.1 bis 9.3: Nuklidkarte, Zerfallsreihen, Kernpotenzialtopf, Strahlungsarten,
// Nachweisgeräte, Gammaspektrum und Bragg-Kurve (Block-IDs kernp-*, Katalog catalog-physik12-k9.ts).
// Die Bilder entstehen aus vorhandenen Mitteln: Koordinatensysteme (Ausschnitt der Nuklidkarte aus Vielecken, Bahnen, Spektren,
// Dosiskurven) mit Punktsetzen, dazu Tabellen und Auswahllücken.
import type { BlockDef, Content, Inline, NumberGap, Pt, Rng } from "../types";
import { intro, ordnen, rund, selectGap, step, tabelle, wahl, zahlGap, zahlText, zuordnen, type Falsch, type ZahlFehler } from "../physik/formatkit";
import { between, block, mehrfach, pick, pickN, sg, shuffled, type Gen } from "./jg12-kit";

// ---------------------------------------------------------------------------
// Helfer

const de = (n: number, stellen = 4) => zahlText(n, stellen);
const tx = (n: number, stellen = 4) => de(n, stellen).replace(",", "{,}");

type Coord = Extract<Content, { t: "coord" }>;
const coord = (c: Omit<Coord, "t">): Coord => ({ t: "coord", ...c });
const punktGap = (label: string, answer: Pt, tolerance = 0.3, fehler: { at: Pt; message: string }[] = []) => {
  const frei = fehler.filter((f, i, alle) => Math.hypot(f.at[0] - answer[0], f.at[1] - answer[1]) > 2 * tolerance
    && alle.findIndex((g) => g.at[0] === f.at[0] && g.at[1] === f.at[1]) === i);
  return { gap: "gridpoint" as const, label, answer, tolerance, ...(frei.length ? { mistakes: frei } : {}) };
};

/** Fehlwerte ohne die, die mit der Lösung oder untereinander zusammenfallen */
const fehlwerte = (richtig: number, liste: ZahlFehler[], abstand = 0): ZahlFehler[] =>
  liste.filter((f, i, alle) => Number.isFinite(f.wert) && f.wert >= 0 && Math.abs(f.wert - richtig) > abstand && alle.findIndex((g) => g.wert === f.wert) === i);

const zahl = (wert: number, liste: ZahlFehler[] = [], extra: Parameters<typeof zahlGap>[1] = {}) =>
  zahlGap(wert, { ...extra, fehler: fehlwerte(wert, liste, extra?.tolerance ?? 0) });

interface GroesseOpt { rel?: number; abs?: number; fehler?: { value: number; message: string }[] }
function groesse(answer: number, unit: string, label: string, units: string[], o: GroesseOpt = {}): Content {
  const a = rund(answer, 4);
  const frei = (v: number) => Math.abs(v - a) > 1.5 * (o.abs ?? Math.abs(a) * (o.rel ?? 0.02));
  const fehler = (o.fehler ?? []).map((f) => ({ value: rund(f.value, 4), message: f.message }))
    .filter((f, i, alle) => Number.isFinite(f.value) && f.value > 0 && frei(f.value) && alle.findIndex((g) => Math.abs(g.value - f.value) <= f.value * 0.02) === i);
  return {
    t: "groesse",
    draw: { gap: "groesse", answer: a, unit, unitMode: "any", ...(o.abs !== undefined ? { absTolerance: o.abs } : { relTolerance: o.rel ?? 0.02 }), label, units, ...(fehler.length ? { fehler } : {}) },
  };
}

const textZeile = (...parts: Inline[]): Content => ({ t: "text", parts });

// ---------------------------------------------------------------------------
// Nuklide

const ELEMENT: Record<number, [string, string]> = {
  1: ["H", "Wasserstoff"], 2: ["He", "Helium"], 3: ["Li", "Lithium"], 4: ["Be", "Beryllium"], 5: ["B", "Bor"], 6: ["C", "Kohlenstoff"],
  7: ["N", "Stickstoff"], 8: ["O", "Sauerstoff"], 9: ["F", "Fluor"], 10: ["Ne", "Neon"], 11: ["Na", "Natrium"], 12: ["Mg", "Magnesium"],
  26: ["Fe", "Eisen"], 27: ["Co", "Cobalt"], 29: ["Cu", "Kupfer"], 38: ["Sr", "Strontium"], 53: ["I", "Iod"], 55: ["Cs", "Caesium"],
  81: ["Tl", "Thallium"], 82: ["Pb", "Blei"], 83: ["Bi", "Bismut"], 84: ["Po", "Polonium"], 85: ["At", "Astat"], 86: ["Rn", "Radon"],
  87: ["Fr", "Francium"], 88: ["Ra", "Radium"], 89: ["Ac", "Actinium"], 90: ["Th", "Thorium"], 91: ["Pa", "Protactinium"], 92: ["U", "Uran"],
  93: ["Np", "Neptunium"], 94: ["Pu", "Plutonium"], 95: ["Am", "Americium"],
};
const sym = (Z: number) => ELEMENT[Z]![0];
const elName = (Z: number) => ELEMENT[Z]![1];
interface Kern { Z: number; A: number }
const K = (Z: number, A: number): Kern => ({ Z, A });
/** $^{A}_{Z}X$ */
const nukTex = (k: Kern) => `{}^{${k.A}}_{${k.Z}}\\mathsf{${sym(k.Z)}}`;
const nuk = (k: Kern) => `$${nukTex(k)}$`;
const HOCHZ = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const hoch = (n: number) => [...String(n)].map((c) => HOCHZ[Number(c)]).join("");
const kurz = (k: Kern) => `${hoch(k.A)}${sym(k.Z)}`;

type Art = "a" | "bm" | "bp" | "s";
const ARTNAME: Record<Art, string> = { a: "α-Zerfall", bm: "β⁻-Zerfall", bp: "β⁺-Zerfall", s: "stabil, kein Zerfall" };
const nach = (k: Kern, art: Art): Kern => (art === "a" ? K(k.Z - 2, k.A - 4) : art === "bm" ? K(k.Z + 1, k.A) : art === "bp" ? K(k.Z - 1, k.A) : k);

/** Element-Auswahl mit den Nachbarn im Periodensystem */
function elementGap(rng: Rng, Z: number) {
  const nah = Object.keys(ELEMENT).map(Number).filter((z) => z !== Z).sort((a, b) => Math.abs(a - Z) - Math.abs(b - Z)).slice(0, 3);
  return selectGap(rng, elName(Z), nah.map((z) => ({ text: elName(z), grund: "Suche die Ordnungszahl im Ausschnitt des Periodensystems. Welches Element steht dort?" })));
}

/** Ausschnitt des Periodensystems als Textzeile: ein fester Bereich, damit die Lage der Lösung darin nichts verrät */
function periodensystem(Z: number): Content {
  const [von, bis] = Z <= 12 ? [1, 12] : Z <= 55 ? [26, 55] : [81, 95];
  const liste = Object.keys(ELEMENT).map(Number).filter((z) => z >= von && z <= bis).map((z) => `${z} ${elName(z)}`);
  return textZeile(`Aus dem Periodensystem (Ordnungszahl und Name): ${liste.join(", ")}.`);
}

// Ausschnitt der Nuklidkarte leichter Kerne: Zeile = Protonenzahl, Einträge "Massenzahl:Art"
const KARTE_ROH: Record<number, string> = {
  2: "3:s 4:s 6:bm 8:bm",
  3: "6:s 7:s 8:bm 9:bm",
  4: "9:s 10:bm 11:bm 12:bm",
  5: "8:bp 10:s 11:s 12:bm 13:bm",
  6: "10:bp 11:bp 12:s 13:s 14:bm 15:bm",
  7: "12:bp 13:bp 14:s 15:s 16:bm 17:bm",
  8: "14:bp 15:bp 16:s 17:s 18:s 19:bm 20:bm",
  9: "17:bp 18:bp 19:s 20:bm 21:bm",
  10: "19:bp 20:s 21:s 22:s 23:bm",
};
interface Zelle extends Kern { N: number; art: Art }
const KARTE: Zelle[] = Object.entries(KARTE_ROH).flatMap(([z, liste]) => liste.split(" ").map((e) => {
  const [a, art] = e.split(":");
  return { Z: Number(z), A: Number(a), N: Number(a) - Number(z), art: art as Art };
}));
const imBild = (c: { N: number; Z: number }, m: { N: number; Z: number }) => Math.abs(c.N - m.N) <= 2 && Math.abs(c.Z - m.Z) <= 2;
const FARBE = { s: "muted", bm: "accent", bp: "coral", a: "g3" } as const;
const LEGENDE = "Grau bedeutet stabil, Blau β⁻-Zerfall, Orange β⁺-Zerfall.";

// Die Beschriftungen in Zeichnungen setzen einzelne lateinische Buchstaben als Formelzeichen kursiv. Elementsymbole bleiben
// aufrecht: dafür stehen hier gleich aussehende griechische bzw. kyrillische Großbuchstaben (nur in der Zeichnung).
const AUFRECHT: Record<string, string> = { H: "\u0397", B: "\u0392", C: "\u0421", N: "\u039D", O: "\u039F", F: "\u03DC" };
const feldName = (k: Kern) => `${hoch(k.A)}${AUFRECHT[sym(k.Z)] ?? sym(k.Z)}`;

/** 5 × 5 Felder um den Mittelpunkt: x = Neutronenzahl, y = Protonenzahl */
function kartenBild(m: { N: number; Z: number }, extra: Partial<Coord> = {}): Coord {
  return coord({
    xMin: m.N - 3, xMax: m.N + 3, yMin: m.Z - 3, yMax: m.Z + 3, xStep: 1, yStep: 1, xLabelEvery: 1, yLabelEvery: 1, grid: true,
    xLabel: "Neutronenzahl N", yLabel: "Protonenzahl Z",
    polygons: KARTE.filter((c) => imBild(c, m)).map((c) => ({
      points: [[c.N - 0.46, c.Z - 0.46], [c.N + 0.46, c.Z - 0.46], [c.N + 0.46, c.Z + 0.46], [c.N - 0.46, c.Z + 0.46]] as Pt[],
      label: feldName(c), fill: FARBE[c.art], color: FARBE[c.art],
    })),
    ...extra,
  });
}

/** Zerfälle, deren Mutter- und Tochterkern beide in der Karte liegen (Mittelpunkt so, dass beide sichtbar sind) */
const BETA = KARTE.filter((c) => (c.art === "bm" || c.art === "bp") && c.Z >= 3 && c.N >= 3).flatMap((c) => {
  const t = nach(c, c.art);
  const tochter = KARTE.find((d) => d.Z === t.Z && d.A === t.A);
  return tochter && tochter.N >= 3 ? [{ mutter: c, tochter }] : [];
});

// ---- kernp-nuklid

const SYMBOLE: Kern[] = [
  K(6, 14), K(27, 60), K(55, 137), K(38, 90), K(53, 131), K(92, 235), K(92, 238), K(88, 226), K(86, 222), K(26, 56), K(82, 208),
  K(84, 210), K(94, 239), K(11, 24), K(29, 63),
];

const nuklidL1: Gen = (rng) => {
  const [a, b] = pickN(rng, SYMBOLE, 2) as [Kern, Kern];
  const N = a.A - a.Z;
  const nb = b.A - b.Z;
  return {
    context: kurz(a),
    intro: intro("Ein Atomkern wird in der Kurzschreibweise mit Massenzahl oben und Ordnungszahl unten angegeben."),
    steps: [
      step(`Gib für das neutrale Atom ${nuk(a)} die Teilchenzahlen an.`, [
        textZeile("Protonen: ", zahl(a.Z, [{ wert: a.A, frage: "Die obere Zahl zählt alle Nukleonen. Welche Zahl zählt nur die Protonen?" }])),
        textZeile("Neutronen: ", zahl(N, [{ wert: a.A, frage: "Die obere Zahl zählt Protonen und Neutronen zusammen. Was musst du abziehen?" }, { wert: a.Z, frage: "Das ist die Zahl der Protonen. Wie viele Nukleonen bleiben für die Neutronen?" }])),
        textZeile("Elektronen: ", zahl(a.Z, [{ wert: N, frage: "Das neutrale Atom hat gleich viele negative wie positive Ladungen. Welche Teilchen sind positiv geladen?" }])),
      ], "Welche der beiden Zahlen zählt alle Nukleonen, welche nur die Protonen?",
        `$Z = ${a.Z}$ Protonen und $N = A - Z = ${a.A} - ${a.Z} = ${N}$ Neutronen. Ein neutrales Atom hat $Z = ${a.Z}$ Elektronen.`),
      step(`Ein anderer Kern enthält $${b.Z}$ Protonen und $${nb}$ Neutronen. Vervollständige die Angaben.`, [
        periodensystem(b.Z),
        textZeile("Element: ", elementGap(rng, b.Z)),
        textZeile("Massenzahl: ", zahl(b.A, [{ wert: nb, frage: "Die Massenzahl zählt alle Nukleonen, nicht nur die Neutronen." }, { wert: b.Z, frage: "Das ist die Ordnungszahl. Welche Teilchen gehören noch zur Massenzahl?" }])),
      ], "Welche Zahl bestimmt das Element, und welche Teilchen zählt die Massenzahl?",
        `Es ist ${nuk(b)}: ${elName(b.Z)} mit der Massenzahl $${b.Z} + ${nb} = ${b.A}$.`),
    ],
  };
};

const ZENTREN_ISOTOP = BETA.filter((p) => p.mutter.Z >= 3 && p.mutter.Z <= 10).map((p) => p.mutter);

const nuklidL2: Gen = (rng) => {
  const c = pick(rng, ZENTREN_ISOTOP);
  const zeile = KARTE.filter((d) => imBild(d, c) && d.Z === c.Z);
  const stabil = zeile.filter((d) => d.art === "s").length;
  const imAusschnitt = KARTE.filter((d) => imBild(d, c)).length;
  const spalte = KARTE.filter((d) => imBild(d, c) && d.N === c.N).length;
  return {
    context: kurz(c),
    intro: [textZeile(`Du siehst einen Ausschnitt der Nuklidkarte. ${LEGENDE}`), kartenBild(c)],
    steps: [
      step(`Wie viele Isotope von ${elName(c.Z)} zeigt der Ausschnitt, und wie viele davon sind stabil?`, [
        textZeile("Isotope: ", zahl(zeile.length, [
          { wert: spalte, frage: "Du hast eine Spalte gezählt, dort ist die Neutronenzahl gleich. Isotope haben die gleiche Protonenzahl. Wie verläuft ihre Reihe?" },
          { wert: imAusschnitt, frage: "Du hast alle Felder gezählt. Nur eine Zeile gehört zu diesem Element." },
          { wert: zeile.length - 1, frage: "Zähle die ganze Zeile des Elements noch einmal, auch die Felder am Rand." },
          { wert: zeile.length + 1, frage: "Zähle nur die Felder in der Zeile mit der passenden Protonenzahl." },
        ])),
        textZeile("davon stabil: ", zahl(stabil, [
          { wert: zeile.length, frage: "Nicht jedes Isotop ist stabil. Welche Farbe haben die stabilen Felder?" },
          { wert: zeile.length - stabil, frage: "Du hast die farbigen Felder gezählt. Welche Farbe steht für stabil?" },
          { wert: stabil + 1, frage: "Zähle nur die grauen Felder in der Zeile dieses Elements." },
        ])),
      ], "Isotope haben gleich viele Protonen. Welche Richtung der Karte hat feste Protonenzahl?",
        `${zeile.map(kurz).join(", ")} liegen in der Zeile $Z = ${c.Z}$. Stabil: ${zeile.filter((d) => d.art === "s").map(kurz).join(", ") || "keines"}.`),
      step(`Wie zerfällt ${nuk(c)}?`, [wahl(rng, ARTNAME[c.art], (["a", "bm", "bp", "s"] as Art[]).filter((x) => x !== c.art).map((x) => ({
        text: ARTNAME[x], grund: x === "s" ? "Ist das Feld grau gefärbt?" : x === "a" ? "α-Strahler gibt es in diesem Ausschnitt nicht. Welche Farbe hat das Feld?" : "Vergleiche die Farbe des Feldes mit der Erklärung der Farben.",
      })))], "Suche das Feld mit dieser Protonenzahl und Massenzahl und lies seine Farbe.",
        `Das Feld ${kurz(c)} ist ${c.art === "bm" ? "blau: β⁻-Zerfall" : "orange: β⁺-Zerfall"}.`),
    ],
  };
};

const nuklidL3: Gen = (rng) => {
  const { mutter: m, tochter: t } = pick(rng, BETA);
  return {
    context: kurz(m),
    intro: [textZeile(`Der Kern ${nuk(m)} zerfällt. ${LEGENDE}`)],
    steps: [
      step("Welcher Zerfall findet statt?", [kartenBild(m), wahl(rng, ARTNAME[m.art], (["a", "bm", "bp", "s"] as Art[]).filter((x) => x !== m.art).map((x) => ({
        text: ARTNAME[x], grund: "Suche das Feld des Mutterkerns und vergleiche seine Farbe mit der Erklärung oben.",
      })))], "Welche Farbe hat das Feld des Mutterkerns?", `Das Feld ist ${m.art === "bm" ? "blau: β⁻-Zerfall" : "orange: β⁺-Zerfall"}.`),
      step("Setze den Punkt in das Feld des Tochterkerns.", [kartenBild(m, { place: [punktGap("T", [t.N, t.Z], 0.3, [
        { at: [m.N, m.Z], message: "Das ist das Feld des Mutterkerns. Was ändert sich beim Zerfall an $Z$ und $N$?" },
        { at: [2 * m.N - t.N, 2 * m.Z - t.Z], message: "Du bist in die Gegenrichtung gegangen. Welches Nukleon wird bei dieser Zerfallsart in welches umgewandelt?" },
        { at: [t.N, m.Z], message: "Du hast nur die Neutronenzahl geändert. Was passiert mit dem umgewandelten Nukleon: Ändert sich auch $Z$?" },
        { at: [m.N, t.Z], message: "Du hast nur die Protonenzahl geändert. Was passiert mit dem umgewandelten Nukleon: Ändert sich auch $N$?" },
      ])] })],
        "Welches Nukleon wird in welches umgewandelt? Überlege, wie sich $Z$ und $N$ ändern.",
        m.art === "bm"
          ? `Beim β⁻-Zerfall wird ein Neutron zum Proton: $N$ sinkt um 1, $Z$ steigt um 1. Du landest bei $N = ${t.N}$, $Z = ${t.Z}$.`
          : `Beim β⁺-Zerfall wird ein Proton zum Neutron: $Z$ sinkt um 1, $N$ steigt um 1. Du landest bei $N = ${t.N}$, $Z = ${t.Z}$.`),
      step("Nenne den Tochterkern.", [
        periodensystem(t.Z),
        textZeile("Element: ", elementGap(rng, t.Z)),
        textZeile("Massenzahl: ", zahl(t.A, [{ wert: t.A - 1, frage: "Beim β-Zerfall wird nur ein Nukleon umgewandelt. Ändert sich die Zahl aller Nukleonen?" }, { wert: t.A + 1, frage: "Beim β-Zerfall wird nur ein Nukleon umgewandelt. Ändert sich die Zahl aller Nukleonen?" }])),
      ], "Lies das Feld ab, in dem dein Punkt liegt.", `Der Tochterkern ist ${nuk(t)}.`),
    ],
  };
};

// ---- kernp-zerfallsreihen

interface Glied { k: Kern; art: "a" | "bm" }
function reihe(start: Kern, folge: string): Glied[] {
  let k = start;
  return folge.split(" ").map((a) => {
    const g: Glied = { k, art: a as "a" | "bm" };
    k = nach(k, g.art);
    return g;
  });
}
const REIHEN = [
  { name: "Uran-238", glieder: reihe(K(92, 238), "a bm bm a a a a a bm bm a bm bm a"), ende: K(82, 206) },
  { name: "Thorium-232", glieder: reihe(K(90, 232), "a bm bm a a a a bm bm a"), ende: K(82, 208) },
  { name: "Uran-235", glieder: reihe(K(92, 235), "a bm a bm a a a a bm a bm"), ende: K(82, 207) },
  { name: "Neptunium-237", glieder: reihe(K(93, 237), "a bm a a bm a a a bm a bm"), ende: null },
];
/** Zweierschritte aus den Reihen */
const PAARE = REIHEN.flatMap((r) => r.glieder.slice(0, -1).map((g, i) => [g, r.glieder[i + 1]!] as const));

const ARTWORT = { a: "α-Zerfall", bm: "β⁻-Zerfall" };

/** Ausschnitt im N-Z-Diagramm mit dem Startkern S: immer gleich um S gelegt, damit die Achsen die gesuchten Punkte nicht verraten */
function nzBild(start: Kern, extra: Partial<Coord> = {}): Coord {
  const N = start.A - start.Z;
  return coord({
    xMin: N - 6, xMax: N + 2, yMin: start.Z - 5, yMax: start.Z + 3, xStep: 1, yStep: 1, xLabelEvery: 1, yLabelEvery: 1, xLabel: "Neutronenzahl N", yLabel: "Protonenzahl Z",
    points: [{ at: [N, start.Z], label: "S" }],
    ...extra,
  });
}

const lage = (k: Kern): Pt => [k.A - k.Z, k.Z];
const VERSCHIEBUNG = "Wie viele Protonen und wie viele Neutronen verlassen den Kern bzw. werden umgewandelt?";
/** typische falsche Lagen eines Zerfallsprodukts: nicht bewegt, andere Zerfallsart, nur eine Zahl geändert */
function zerfallFehler(von: Kern, art: "a" | "bm"): { at: Pt; message: string }[] {
  const ziel = lage(nach(von, art));
  const [N, Z] = lage(von);
  return [
    { at: [N, Z], message: "Dort liegt der Kern vor diesem Zerfall. Was ändert sich beim Zerfall?" },
    { at: lage(nach(von, art === "a" ? "bm" : "a")), message: `Das passt zur anderen Zerfallsart. Gesucht ist der ${ARTWORT[art]}. ${VERSCHIEBUNG}` },
    { at: art === "a" ? [N + 2, Z + 2] : [N + 1, Z - 1], message: `Du bist in die Gegenrichtung gegangen. ${VERSCHIEBUNG}` },
    { at: [ziel[0], Z], message: "Du hast nur die Neutronenzahl geändert. Was passiert mit der Protonenzahl?" },
    { at: [N, ziel[1]], message: "Du hast nur die Protonenzahl geändert. Was passiert mit der Neutronenzahl?" },
  ];
}

function tabellenZeile(rng: Rng, i: number, art: "a" | "bm", vor: Kern): Inline[][] {
  const k = nach(vor, art);
  const a = art === "a"
    ? [{ wert: vor.A, frage: "Beim α-Zerfall verlässt ein Teilchen aus mehreren Nukleonen den Kern. Kann die Massenzahl gleich bleiben?" }, { wert: vor.A - 2, frage: "Ein α-Teilchen besteht aus Protonen und Neutronen. Wie viele Nukleonen sind das zusammen?" }]
    : [{ wert: vor.A - 4, frage: "Beim β⁻-Zerfall wird nur ein Nukleon umgewandelt. Verlässt ein Nukleon den Kern?" }, { wert: vor.A + 1, frage: "Aus einem Neutron wird ein Proton. Ändert sich dabei die Zahl aller Nukleonen?" }];
  const z = art === "a"
    ? [{ wert: vor.Z, frage: "Ein α-Teilchen nimmt Protonen mit. Wie viele sind es?" }, { wert: vor.Z - 4, frage: "Vier ist die Zahl aller Nukleonen im α-Teilchen. Wie viele davon sind Protonen?" }, { wert: vor.Z + 1, frage: "Beim α-Zerfall verlassen Protonen den Kern. Wird die Ordnungszahl größer oder kleiner?" }]
    : [{ wert: vor.Z - 1, frage: "Beim β⁻-Zerfall wird ein Neutron zum Proton. Wird die Ordnungszahl größer oder kleiner?" }, { wert: vor.Z, frage: "Beim β⁻-Zerfall entsteht ein neues Proton im Kern. Kann die Ordnungszahl gleich bleiben?" }, { wert: vor.Z - 2, frage: "Das wäre ein α-Zerfall. Was geschieht beim β⁻-Zerfall?" }];
  return [[String(i)], [ARTWORT[art]], [zahl(k.A, a)], [zahl(k.Z, z)], [elementGap(rng, k.Z)]];
}

const reihenL1: Gen = (rng) => {
  const paar = pick(rng, PAARE);
  const start = paar[0].k;
  const k1 = nach(start, paar[0].art);
  const k2 = nach(k1, paar[1].art);
  return {
    context: `${kurz(start)} ${paar[0].art} ${paar[1].art}`,
    intro: intro(`Der Kern ${nuk(start)} zerfällt zweimal nacheinander.`),
    steps: [
      step("Ergänze die Tabelle.", [periodensystem(start.Z), tabelle(["Schritt", "Zerfall", "Massenzahl", "Ordnungszahl", "Element"], [tabellenZeile(rng, 1, paar[0].art, start), tabellenZeile(rng, 2, paar[1].art, k1)])],
        "Wie ändern sich Massenzahl und Ordnungszahl bei jeder Zerfallsart?",
        `α: $A - 4$, $Z - 2$. β⁻: $A$ bleibt, $Z + 1$. Erst ${nuk(k1)}, dann ${nuk(k2)}.`),
      step("Zeichne den Weg in das N-Z-Diagramm: Setze die Punkte 1 und 2.", [nzBild(start, { place: [punktGap("1", lage(k1), 0.3, zerfallFehler(start, paar[0].art)), punktGap("2", lage(k2), 0.3, zerfallFehler(k1, paar[1].art))] })],
        "Wie verschieben sich Neutronenzahl und Protonenzahl beim α-Zerfall und beim β⁻-Zerfall?",
        `α: zwei nach links und zwei nach unten. β⁻: eins nach links und eins nach oben. Punkt 1: $N = ${k1.A - k1.Z}$, $Z = ${k1.Z}$. Punkt 2: $N = ${k2.A - k2.Z}$, $Z = ${k2.Z}$.`),
    ],
  };
};

/** Start und Ende für die Zählaufgabe: vom Glied einer Reihe bis zum stabilen Blei */
const BIS_STABIL = REIHEN.filter((r) => r.ende).flatMap((r) => r.glieder.map((g, i) => ({ start: g.k, ende: r.ende!, rest: r.glieder.slice(i) })))
  .filter((x) => x.rest.filter((g) => g.art === "a").length >= 2 && x.rest.some((g) => g.art === "bm"));

const reihenL2: Gen = (rng) => {
  const x = pick(rng, BIS_STABIL);
  const na = (x.start.A - x.ende.A) / 4;
  const nb = x.ende.Z - x.start.Z + 2 * na;
  return {
    context: kurz(x.start),
    intro: intro(`Der Kern ${nuk(x.start)} zerfällt in einer Reihe aus α- und β⁻-Zerfällen, bis das stabile ${nuk(x.ende)} entsteht.`),
    steps: [
      step("Wie viele α-Zerfälle gehören zu dieser Reihe?", [textZeile("Anzahl der α-Zerfälle: ", zahl(na, [
        { wert: x.start.A - x.ende.A, frage: "Das ist der Unterschied der Massenzahlen. Wie viele Nukleonen gibt ein α-Zerfall ab?" },
        { wert: (x.start.A - x.ende.A) / 2, frage: "Ein α-Teilchen hat vier Nukleonen, nicht zwei." },
        { wert: na - 1, frage: "Teile den ganzen Unterschied der Massenzahlen durch die Nukleonenzahl eines α-Teilchens." },
        { wert: na + 1, frage: "So viele α-Zerfälle nehmen mehr Nukleonen mit, als fehlen. Rechne nach." },
      ]))], "Welche Zerfallsart ändert die Massenzahl, und um wie viel?",
        `Nur α-Zerfälle ändern $A$: $(${x.start.A} - ${x.ende.A}) : 4 = ${na}$.`),
      step("Wie viele β⁻-Zerfälle gehören dazu?", [textZeile("Anzahl der β⁻-Zerfälle: ", zahl(nb, [
        { wert: 2 * na, frage: "So viele Protonen gehen durch die α-Zerfälle verloren. Vergleiche mit der Ordnungszahl am Ende." },
        { wert: x.start.Z - x.ende.Z, frage: "Das ist der Unterschied der Ordnungszahlen. Wie viele Protonen gehen allein durch die α-Zerfälle verloren?" },
        { wert: na, frage: "Das ist die Zahl der α-Zerfälle. Wie viele Protonen fehlen oder sind zu viel, wenn es nur diese gäbe?" },
      ]))], "Wie groß wäre die Ordnungszahl nach den α-Zerfällen allein? Wie viel fehlt bis zum Endkern?",
        `Die α-Zerfälle senken $Z$ auf $${x.start.Z} - 2 \\cdot ${na} = ${x.start.Z - 2 * na}$. Bis $${x.ende.Z}$ fehlen ${nb} β⁻-Zerfälle.`),
    ],
  };
};

/** Verzweigungen: der Kern kann als α- oder als β⁻-Strahler zerfallen, nach je einem weiteren Zerfall treffen sich die Wege */
const VERZWEIGT = [K(83, 210), K(83, 211), K(83, 212), K(83, 213), K(83, 214), K(84, 215), K(84, 218), K(85, 218), K(85, 219), K(87, 223), K(89, 227), K(94, 241)];

const reihenL3: Gen = (rng) => {
  const s = pick(rng, VERZWEIGT);
  const alphaIstP = rng() < 0.5;
  const artP: "a" | "bm" = alphaIstP ? "a" : "bm";
  const artQ: "a" | "bm" = alphaIstP ? "bm" : "a";
  const p = nach(s, artP);
  const q = nach(s, artQ);
  const ende = nach(p, artQ);
  const gegeben = [{ at: lage(s), label: "S" }, { at: lage(p), label: "P" }, { at: lage(q), label: "Q" }];
  return {
    context: `${kurz(s)} ${artP}`,
    intro: intro(`Der Kern ${nuk(s)} kann als α-Strahler oder als β⁻-Strahler zerfallen. Auf beiden Wegen folgt noch ein weiterer Zerfall, und beide Wege enden beim selben Kern E.`),
    steps: [
      step(`Setze die beiden Zwischenkerne: P entsteht durch den ${ARTWORT[artP]}, Q durch den ${ARTWORT[artQ]}.`, [nzBild(s, { place: [
        punktGap("P", lage(p), 0.3, zerfallFehler(s, artP)), punktGap("Q", lage(q), 0.3, zerfallFehler(s, artQ))] })],
        "Wie ändern sich $N$ und $Z$ bei jeder der beiden Zerfallsarten?",
        `α: zwei nach links, zwei nach unten. β⁻: eins nach links, eins nach oben. P ist ${nuk(p)}, Q ist ${nuk(q)}.`),
      step("Setze den Endkern E, den beide Wege mit je einem Zerfall erreichen.", [nzBild(s, { points: gegeben, place: [punktGap("E", lage(ende), 0.3, [
        { at: lage(nach(p, artP)), message: "Diesen Kern erreichst du nur über P. Kommst du auch von Q aus mit einem Zerfall dorthin?" },
        { at: lage(nach(q, artQ)), message: "Diesen Kern erreichst du nur über Q. Kommst du auch von P aus mit einem Zerfall dorthin?" },
        { at: lage(p), message: "Dort liegt P. Von beiden Zwischenkernen folgt noch ein Zerfall." },
        { at: lage(q), message: "Dort liegt Q. Von beiden Zwischenkernen folgt noch ein Zerfall." },
        { at: lage(s), message: "Dort liegt der Startkern. Zerfälle führen nicht zu ihm zurück." },
      ])] })],
        "Probiere von P aus beide Zerfallsarten und dann von Q aus. Welcher Ort kommt beide Male vor?",
        `Von P führt der ${ARTWORT[artQ]}, von Q der ${ARTWORT[artP]} zum selben Ort: $N = ${ende.A - ende.Z}$, $Z = ${ende.Z}$.`),
      step("Nenne den Endkern.", [
        periodensystem(ende.Z),
        textZeile("Element: ", elementGap(rng, ende.Z)),
        textZeile("Massenzahl: ", zahl(ende.A, [
          { wert: s.A, frage: "Auf jedem Weg liegt ein α-Zerfall. Kann die Massenzahl gleich bleiben?" },
          { wert: s.A - 8, frage: "Auf jedem Weg liegt nur ein α-Zerfall, nicht zwei." },
          { wert: s.A - 5, frage: "Der β⁻-Zerfall ändert die Zahl der Nukleonen nicht." },
        ])),
      ], "Jeder Weg besteht aus einem α-Zerfall und einem β⁻-Zerfall. Was ändert sich dadurch insgesamt?",
        `Ein α-Zerfall und ein β⁻-Zerfall: $A = ${s.A} - 4 = ${ende.A}$, $Z = ${s.Z} - 2 + 1 = ${ende.Z}$. Der Endkern ist ${nuk(ende)}.`),
    ],
  };
};

// ---- kernp-kernpotenzialtopf

const H = 6.626e-34, ME = 9.109e-31, MP = 1.673e-27, EV = 1.602e-19;
/** E₁ in eV für die Masse m und die Breite L in m */
const e1 = (m: number, L: number) => (H * H) / (8 * m * L * L) / EV;
const NUKLEON = [{ name: "Proton", m: MP, mTex: "1{,}67\\cdot 10^{-27}\\,\\mathsf{kg}" }, { name: "Neutron", m: 1.675e-27, mTex: "1{,}67\\cdot 10^{-27}\\,\\mathsf{kg}" }];
const PLANCK = "Rechne mit $h = 6{,}63\\cdot 10^{-34}\\,\\mathsf{J\\cdot s}$.";

function welle(n: number, L: number): Coord {
  return coord({
    xMin: 0, xMax: L + 3, yMin: -1.5, yMax: 1.5, xStep: 1, yStep: 0.5, xLabelEvery: 2, yLabelEvery: 1, yNumbers: false,
    xLabel: "x in fm", yLabel: "ψ", graphs: [{ fn: `sin(${n}*pi*x/${L})`, domain: [0, L] }], vlines: [{ x: L }],
  });
}

const WELLEN = [6, 8, 10, 12].flatMap((L) => [2, 3, 4].map((n) => ({ L, n })));

const topfL1: Gen = (rng) => {
  const { L, n } = pick(rng, WELLEN);
  const teil = pick(rng, NUKLEON).name;
  const lam = (2 * L) / n;
  return {
    context: `${L} ${n}`,
    intro: [textZeile(`Ein ${teil} sitzt im Kern wie in einem eindimensionalen Potenzialtopf. Das Bild zeigt seine Wellenfunktion.`), welle(n, L)],
    steps: [
      step("Lies die Quantenzahl $n$ und die Wellenlänge ab.", [
        textZeile("$n =$ ", zahl(n, [{ wert: n + 1, frage: "Zähle die Bäuche, nicht die Knoten." }, { wert: n - 1, frage: "Zähle die Bäuche, nicht die Knoten im Inneren." }])),
        groesse(lam, "fm", "$\\lambda =$", ["fm", "nm", "MeV"], { rel: 0.03, fehler: [
          { value: L / n, message: "Ein Bauch ist nur eine halbe Wellenlänge lang." },
          { value: L, message: "Das ist die Breite des Topfes. Wie viele halbe Wellenlängen passen hinein?" },
        ] }),
      ], "Ein Bauch ist eine halbe Wellenlänge. Wie viele Bäuche passen in den Topf?",
        `${n} Bäuche, also $n = ${n}$. $\\lambda = \\frac{2L}{n} = \\frac{2\\cdot ${L}\\,\\mathsf{fm}}{${n}}$ = ${sg(rund(lam, 4), "fm", undefined, 4)}.`),
      step("Wievielmal so groß wie die Grundzustandsenergie $E_1$ ist die Energie dieses Zustands?", [textZeile("$\\frac{E_n}{E_1} =$ ", zahl(n * n, [
        { wert: n, frage: "Die Wellenlänge wird mit $n$ kleiner, die Energie hängt quadratisch vom Impuls ab. Was folgt?" },
        { wert: 2 * n, frage: "Das Quadrat einer Zahl ist nicht ihr Doppeltes." },
      ]))], "Der Impuls ist $p = \\frac{h}{\\lambda}$ und die Energie wächst mit $p^2$. Wie hängt $\\lambda$ von $n$ ab?",
        `$p = \\frac{h}{\\lambda}$ wächst mit $n$, also ist $E_n = n^2 \\cdot E_1$. Hier: ${n * n}.`),
    ],
  };
};

const topfL2: Gen = (rng) => {
  const L = pick(rng, [4, 5, 6, 7, 8, 10, 12, 14]);
  const teil = pick(rng, NUKLEON);
  const n = pick(rng, [2, 3]);
  const E = e1(teil.m, L * 1e-15) / 1e6;
  const dE = (n * n - 1) * E;
  return {
    context: `${L} ${teil.name}`,
    intro: intro(`Ein ${teil.name} mit $m = ${teil.mTex}$ ist in einem eindimensionalen Potenzialtopf der Breite $L = ${tx(L / 10)}\\cdot 10^{-14}\\,\\mathsf{m}$ eingesperrt. ${PLANCK}`),
    steps: [
      step("Berechne die Grundzustandsenergie in MeV. Es gilt $E_n = \\frac{n^2 \\cdot h^2}{8 \\cdot m \\cdot L^2}$.", [groesse(E, "MeV", "$E_1 =$", ["MeV", "keV", "eV", "fm"], { rel: 0.03, fehler: [
        { value: E * 8, message: "Die 8 im Nenner fehlt." },
        { value: E * EV * 1e6, message: "Das ist der Wert in Joule. Wie rechnest du in Elektronvolt um?" },
        { value: (E * teil.m) / ME, message: "Du hast mit der Elektronenmasse gerechnet. Welches Teilchen sitzt hier im Topf?" },
      ] })], "Setze $n = 1$ ein. Das Ergebnis in Joule teilst du durch $1{,}60\\cdot 10^{-19}$ für Elektronvolt.",
        `$E_1 = \\frac{h^2}{8mL^2}$ = ${sg(rund(E * EV * 1e6, 3), "J")}, also ${sg(rund(E, 3), "MeV", undefined, 3)}.`),
      step(`Beim Übergang von $n = ${n}$ nach $n = 1$ entsteht ein γ-Quant. Welche Energie hat es?`, [groesse(dE, "MeV", "$E_{\\mathrm{Ph}} =$", ["MeV", "keV", "eV", "fm"], { rel: 0.03, fehler: [
        { value: n * n * E, message: "Das ist die Energie im höheren Zustand. Das Teilchen behält noch Energie." },
        { value: (n - 1) * E, message: "Die Energien wachsen mit dem Quadrat von $n$." },
        { value: E, message: "Das ist die Grundzustandsenergie. Wie groß ist der Abstand der beiden Niveaus?" },
      ] })], "Das Photon bekommt den Unterschied der beiden Niveaus.",
        `$E_{\\mathrm{Ph}} = (${n}^2 - 1)\\cdot E_1$ = ${sg(rund(dE, 3), "MeV", undefined, 3)}.`),
    ],
  };
};

const topfL3: Gen = (rng) => {
  const La = pick(rng, [0.2, 0.3, 0.4, 0.5]);
  const Lk = pick(rng, [5, 6, 7, 8, 10]);
  const Ea = e1(ME, La * 1e-9);
  const Ek = e1(MP, Lk * 1e-15) / 1e6;
  const q = (Ek * 1e6) / Ea;
  const hoch10 = Math.floor(Math.log10(q));
  const mantisse = rund(q / 10 ** hoch10, 3);
  const quadrat = (L: string) => `\\left(${L}\\,\\mathsf{m}\\right)^2`;
  const eJ = (masse: string, L: string) => `\\frac{\\left(6{,}63\\cdot 10^{-34}\\,\\mathsf{J\\cdot s}\\right)^2}{8\\cdot ${masse}\\,\\mathsf{kg}\\cdot ${quadrat(L)}}`;
  return {
    context: `${La} ${Lk}`,
    intro: intro(`Modell Atomhülle: ein Elektron mit $m = 9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}$ im Topf der Breite ${sg(La, "nm", "L")}. Modell Kern: ein Proton mit $m = 1{,}67\\cdot 10^{-27}\\,\\mathsf{kg}$ im Topf der Breite ${sg(Lk, "fm", "L")}. ${PLANCK}`),
    steps: [
      step("Berechne die Grundzustandsenergie des Elektrons in der Hülle. Es gilt $E_1 = \\frac{h^2}{8 \\cdot m \\cdot L^2}$.", [groesse(Ea, "eV", "$E_{\\text{Hülle}} =$", ["eV", "keV", "MeV", "nm"], { rel: 0.03, fehler: [
        { value: Ea * 8, message: "Die 8 im Nenner fehlt." },
        { value: (Ea * ME) / MP, message: "Du hast mit der Protonenmasse gerechnet. Welches Teilchen sitzt in der Hülle?" },
        { value: Ea * EV, message: "Das ist der Wert in Joule. Wie rechnest du in Elektronvolt um?" },
      ] })], "Rechne die Breite zuerst in Meter um und teile die Joule durch $1{,}60\\cdot 10^{-19}$.",
        `$E_1 = ${eJ("9{,}11\\cdot 10^{-31}", `${tx(La)}\\cdot 10^{-9}`)}$ = ${sg(rund(Ea * EV, 3), "J")}, also ${sg(rund(Ea, 3), "eV", undefined, 3)}.`),
      step("Berechne die Grundzustandsenergie des Protons im Kern.", [groesse(Ek, "MeV", "$E_{\\text{Kern}} =$", ["MeV", "keV", "eV", "fm"], { rel: 0.03, fehler: [
        { value: Ek * 8, message: "Die 8 im Nenner fehlt." },
        { value: (Ek * MP) / ME, message: "Du hast mit der Elektronenmasse gerechnet. Welches Teilchen sitzt im Kern?" },
        { value: Ek * EV * 1e6, message: "Das ist der Wert in Joule. Wie rechnest du in Elektronvolt um?" },
      ] })], "Nutze dieselbe Formel mit der Protonenmasse und $1\\,\\mathsf{fm} = 10^{-15}\\,\\mathsf{m}$.",
        `$E_1 = ${eJ("1{,}67\\cdot 10^{-27}", `${Lk}\\cdot 10^{-15}`)}$ = ${sg(rund(Ek * 1e6 * EV, 3), "J")}, also ${sg(rund(Ek, 3), "MeV", undefined, 3)}.`),
      step("Wievielmal so groß wie die Energie in der Hülle ist die Energie im Kern?", [textZeile("$\\frac{E_{\\text{Kern}}}{E_{\\text{Hülle}}} =$ ", zahlGap(mantisse, { decimal: true, relTolerance: 0.05 }), ` $\\cdot 10^{${hoch10}}$`)],
        "Wandle beide Energien in Elektronvolt um und teile.",
        `$\\frac{E_{\\text{Kern}}}{E_{\\text{Hülle}}} = \\frac{${tx(rund(Ek, 3))}\\cdot 10^{6}\\,\\mathsf{eV}}{${tx(rund(Ea, 3))}\\,\\mathsf{eV}} \\approx ${tx(mantisse, 3)}\\cdot 10^{${hoch10}}$. Der Kern ist viel kleiner als die Hülle, deshalb liegen seine Energien im MeV-Bereich.`),
    ],
  };
};

// ---- kernp-strahlungsarten

type S = "α" | "β⁻" | "γ";
const STRAHL: S[] = ["α", "β⁻", "γ"];
const EIGEN: { name: string; tipp: string; grund: Record<S, string>; texte: Record<S, string[]> }[] = [
  { name: "Teilchen", tipp: "Welche Teilchen oder welche Wellen verlassen den Kern bei den drei Zerfallsarten?", grund: {
    "α": "α-Strahlung besteht aus einem ganzen Paket von Nukleonen. Welche Karte beschreibt ein solches Paket?",
    "β⁻": "Beim β⁻-Zerfall wird im Kern ein Neutron umgewandelt. Welches leichte Teilchen fliegt dabei hinaus?",
    "γ": "γ-Strahlung trägt nur Energie fort, keine Masse. Welche Karte passt dazu?" }, texte: {
    "α": ["ein Heliumkern aus zwei Protonen und zwei Neutronen", "zwei Protonen und zwei Neutronen im Verbund"],
    "β⁻": ["ein schnelles Elektron aus dem Kern", "ein Elektron, das bei der Umwandlung eines Neutrons entsteht"],
    "γ": ["ein energiereiches Photon", "eine elektromagnetische Welle sehr kurzer Wellenlänge"] } },
  { name: "Ladung", tipp: "Zähle für jedes ausgesandte Teilchen die Elementarladungen.", grund: {
    "α": "Ein α-Teilchen enthält zwei Protonen. Welche Ladung haben sie zusammen?",
    "β⁻": "β⁻-Teilchen sind Elektronen. Welches Vorzeichen und welche Größe hat ihre Ladung?",
    "γ": "Photonen lassen sich in Feldern nicht ablenken. Was heißt das für ihre Ladung?" }, texte: {
    "α": ["zweifach positiv geladen", "Ladung plus zwei Elementarladungen"],
    "β⁻": ["einfach negativ geladen", "Ladung minus eine Elementarladung"],
    "γ": ["ungeladen", "trägt keine Ladung"] } },
  { name: "Reichweite", tipp: "Je stärker eine Strahlung ionisiert, desto schneller gibt sie ihre Energie ab.", grund: {
    "α": "α-Strahlung ionisiert am stärksten. Kommt sie dann weit oder nur kurz?",
    "β⁻": "β⁻-Strahlung liegt beim Ionisieren zwischen den beiden anderen. Welche Reichweite passt dazwischen?",
    "γ": "γ-Strahlung gibt beim Durchgang nur selten Energie ab. Was heißt das für die Abschirmung?" }, texte: {
    "α": ["in Luft nur wenige Zentimeter weit", "schon von einem Blatt Papier gestoppt"],
    "β⁻": ["in Luft einige Meter weit", "von wenigen Millimetern Aluminium gestoppt"],
    "γ": ["nur durch dicke Bleiplatten deutlich geschwächt", "durchdringt Papier und Aluminium fast ungehindert"] } },
  { name: "Ionisation", tipp: "Große, langsame und stark geladene Teilchen stoßen häufiger mit Atomen zusammen.", grund: {
    "α": "α-Teilchen sind schwer, langsam und zweifach geladen. Stoßen sie oft oder selten mit Atomen zusammen?",
    "β⁻": "Elektronen sind leicht, schnell und einfach geladen. Wo liegen sie im Vergleich zu den anderen beiden?",
    "γ": "Photonen tragen keine Ladung. Wie häufig wirken sie auf die Atome am Weg?" }, texte: {
    "α": ["ionisiert auf kurzer Strecke sehr stark", "erzeugt die meisten Ionenpaare je Zentimeter"],
    "β⁻": ["ionisiert mäßig stark", "erzeugt je Zentimeter mittelmäßig viele Ionenpaare"],
    "γ": ["ionisiert je Zentimeter nur sehr schwach", "erzeugt je Zentimeter die wenigsten Ionenpaare"] } },
];

const strahlenL1: Gen = (rng) => {
  const zwei = pickN(rng, EIGEN, 2);
  return {
    context: zwei.map((e) => e.name).join(" "),
    intro: intro("Radioaktive Präparate können α-, β⁻- oder γ-Strahlung aussenden."),
    steps: zwei.map((e) => {
      const texte = STRAHL.map((s) => pick(rng, e.texte[s]));
      return step(`Ordne die Aussagen zum Merkmal „${e.name}“ der passenden Strahlung zu.`,
        [zuordnen(rng, STRAHL.map((s, i) => ({ links: `${s}-Strahlung`, rechts: texte[i]!, grund: e.grund[s] })))],
        e.tipp, STRAHL.map((s, i) => `${s}: ${texte[i]}`).join("\n"));
    }),
  };
};

const PRAEPARAT: S[][] = [["α"], ["β⁻"], ["γ"], ["α", "β⁻"], ["α", "γ"], ["β⁻", "γ"], ["α", "β⁻", "γ"]];
const SCHIRM = { papier: "ein Blatt Papier", alu: "4 mm Aluminium", blei: "5 cm Blei" };

const strahlenL2: Gen = (rng) => {
  const q = pick(rng, PRAEPARAT);
  const runde = (v: number) => Math.round(v / 10) * 10;
  const a = q.includes("α") ? runde(between(rng, 400, 900)) : 0;
  const b = q.includes("β⁻") ? runde(between(rng, 500, 1100)) : 0;
  const g = q.includes("γ") ? runde(between(rng, 300, 800)) : 0;
  const zeilen: [string, number][] = [
    ["ohne Abschirmung", a + b + g], ["Blatt Papier", runde(b * 0.96 + g)], ["4 mm Aluminium", runde(g * 0.97)], ["5 cm Blei", runde(g * 0.05)],
  ];
  const nur = q.includes("γ") ? SCHIRM.blei : q.includes("β⁻") ? SCHIRM.alu : SCHIRM.papier;
  const andere = Object.values(SCHIRM).filter((x) => x !== nur);
  const falsch = (s: S): Falsch => ({ text: `${s}-Strahlung`, grund: s === "α" ? "Vergleiche die Zahl ohne Abschirmung mit der hinter dem Papier. Was bedeutet der Unterschied?" : s === "β⁻" ? "Vergleiche die Zahlen hinter Papier und hinter Aluminium. Was bedeutet der Unterschied?" : "Sieh dir die Zahl hinter dem Aluminium an. Was kommt dort noch an?" });
  return {
    context: q.join(""),
    intro: [textZeile("Ein Zählrohr misst vor einem Präparat die Impulse je Minute, ohne Nulleffekt. Die Werte schwanken um einige Prozent, nur ein deutlicher Rückgang zählt."),
      tabelle(["Abschirmung", "Impulse je Minute"], zeilen.map(([n, v]) => [[n], [de(v)]]), true)],
    steps: [
      step("Welche Strahlungsarten sendet das Präparat aus?", mehrfachInhalt(rng, q.map((s) => `${s}-Strahlung`), STRAHL.filter((s) => !q.includes(s)).map(falsch)),
        "Was passiert mit der Zählrate beim Papier, was erst beim Aluminium, was bleibt danach?",
        `Kleine Unterschiede sind Messschwankungen. Ein deutlicher Rückgang beim Papier stammt von α, einer beim Aluminium von β⁻, was dahinter noch deutlich ankommt, ist γ. Hier: ${q.join(", ")}.`),
      step("Welche der drei Schichten ist die dünnste, die fast die ganze Strahlung dieses Präparats zurückhält?", [wahl(rng, nur, andere.map((text) => ({
        text, grund: text === SCHIRM.blei ? "Blei hält viel zurück, aber geht es auch mit weniger? Schau in die Tabelle." : "Wie viele Impulse kommen hinter dieser Schicht noch an?",
      })))], "Suche in der Tabelle die erste Schicht, hinter der fast nichts mehr ankommt.", `${nur}.`),
    ],
  };
};

/** Auswahl mehrerer Aussagen als Inhalt eines Schritts */
function mehrfachInhalt(rng: Rng, richtig: string[], falsch: Falsch[]): Content[] {
  return mehrfach(rng, "", richtig, falsch, "", "").content;
}

type Richtung = { name: string; u: Pt };
const FLUG: Richtung[] = [{ name: "nach oben", u: [0, 1] }, { name: "nach rechts", u: [1, 0] }, { name: "nach unten", u: [0, -1] }, { name: "nach links", u: [-1, 0] }];
const ORT: { v: Pt; name: string }[] = [{ v: [-1, 0], name: "nach links" }, { v: [1, 0], name: "nach rechts" }, { v: [0, 1], name: "nach oben" }, { v: [0, -1], name: "nach unten" }];
const ortName = (v: Pt) => ORT.find((o) => o.v[0] === v[0] && o.v[1] === v[1])!.name;

/** Kraftrichtung q·v × B für B = (0, 0, bz) */
const ablenkung = (u: Pt, bz: number, q: number): Pt => [u[1] * bz * q || 0, -u[0] * bz * q || 0];

/** Kreisbogen vom Ursprung: Flugrichtung u, Krümmung zur Seite n, Radius R, Länge 4,8 */
function bahn(u: Pt, n: Pt | null, R: number): Pt[] {
  return Array.from({ length: 25 }, (_, i) => {
    const s = (4.8 * i) / 24;
    if (!n) return [rund(u[0] * s, 4) || 0, rund(u[1] * s, 4) || 0] as Pt;
    const t = s / R;
    const a = R * Math.sin(t), b = R * (1 - Math.cos(t));
    return [rund(u[0] * a + n[0] * b, 4) || 0, rund(u[1] * a + n[1] * b, 4) || 0] as Pt;
  });
}

const strahlenL3: Gen = (rng) => {
  const flug = pick(rng, FLUG);
  const bz = pick(rng, [-1, 1]);
  const betaPlus = rng() < 0.5;
  const beta = betaPlus ? "β⁺" : "β⁻";
  const andere = betaPlus ? "β⁻" : "β⁺";
  const qBeta = betaPlus ? 1 : -1;
  const teile = shuffled(rng, [
    { name: "α", pts: bahn(flug.u, ablenkung(flug.u, bz, 1), 16) },
    { name: beta, pts: bahn(flug.u, ablenkung(flug.u, bz, qBeta), 3) },
    { name: "γ", pts: bahn(flug.u, null, 0) },
  ]);
  // Quelle in der Mitte, Feldzeichen im Raster: ⊗ in die Ebene hinein, ⊙ aus der Ebene heraus
  const versetzt = (p: Pt): Pt => [rund(p[0] + 5.5, 5), rund(p[1] + 5.5, 5)];
  const zeichen = bz < 0 ? "⊗" : "⊙";
  const raster = [1.5, 3.5, 5.5, 7.5, 9.5];
  const bild: Content = {
    t: "sketch", width: 11, height: 11,
    alt: `Magnetfeld (${zeichen}) mit drei Bahnen von einer Quelle in der Mitte`,
    items: [
      { k: "rect", at: [0, 0], w: 11, h: 11, color: "muted" },
      ...raster.flatMap((x) => raster.filter((y) => x !== 5.5 || y !== 5.5).map((y) => ({ k: "text" as const, at: [x, y] as Pt, text: zeichen, color: "muted" as const }))),
      ...teile.map((t, i) => ({ k: "poly" as const, open: true, points: t.pts.map(versetzt), color: (["accent", "coral", "g3"] as const)[i] })),
      ...teile.map((t, i) => {
        const [a, b] = [t.pts[t.pts.length - 2]!, t.pts[t.pts.length - 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return { k: "text" as const, at: versetzt([b[0] + (0.55 * (b[0] - a[0])) / l, b[1] + (0.55 * (b[1] - a[1])) / l]), text: String(i + 1), color: (["accent", "coral", "g3"] as const)[i], bold: true };
      }),
      { k: "mark", at: [5.5, 5.5], label: "Quelle", place: "sw" },
    ],
  };
  const feld = bz < 0 ? "in die Zeichenebene hinein" : "aus der Zeichenebene heraus";
  // zweite Frage: die andere β-Sorte, Protonen (positiv) oder Neutronen (ungeladen)
  const frageNach = pick(rng, [{ name: `${andere}-Teilchen`, q: -qBeta }, { name: "Protonen", q: 1 }, { name: "Neutronen", q: 0 }]);
  const GERADE = "gar nicht, sie fliegen gerade weiter";
  const richtung = frageNach.q ? ortName(ablenkung(flug.u, bz, frageNach.q)) : GERADE;
  return {
    context: `${flug.name} ${bz} ${beta} ${frageNach.name}`,
    intro: [textZeile(`Eine Quelle schickt α-, ${beta}- und γ-Strahlung ${flug.name} in ein Magnetfeld. Das Feld zeigt ${feld}.`), bild],
    steps: [
      step("Welche Bahn gehört zu welcher Strahlung?", [tabelle(["Bahn", "Strahlung"], teile.map((t, i) => [[String(i + 1)], [selectGap(rng, t.name, ["α", beta, "γ"].filter((x) => x !== t.name).map((x) => ({
        text: x, grund: t.name === "γ" ? "Diese Bahn bleibt gerade. Welche Strahlung trägt keine Ladung?" : x === "γ" ? "Diese Bahn ist gekrümmt. Wirkt auf ungeladene Strahlung eine Lorentzkraft?" : "Prüfe mit der Dreifingerregel die Richtung, und vergleiche, welche Teilchen sich leichter ablenken lassen.",
      })))]]), true)],
        "Ungeladene Strahlung fliegt gerade. Zu welcher Seite wirkt die Kraft auf positive Ladung, und welches Teilchen ist viel leichter?",
        `γ fliegt gerade. Positive Teilchen werden ${ortName(ablenkung(flug.u, bz, 1))} abgelenkt, negative ${ortName(ablenkung(flug.u, bz, -1))}. Das leichte β-Teilchen krümmt sich stärker als das α-Teilchen.`),
      step(`Zu welcher Seite würden ${frageNach.name} abgelenkt, die ${flug.name} in das Feld fliegen?`, [wahl(rng, richtung, [...ORT.map((o) => o.name), GERADE].filter((n) => n !== richtung).map((n) => ({
        text: n, grund: n === GERADE ? "Haben diese Teilchen wirklich keine Ladung?" : !frageNach.q ? "Auf welche Teilchen wirkt die Lorentzkraft überhaupt?" : n === flug.name || n === ortName([-flug.u[0] || 0, -flug.u[1] || 0]) ? "Die Lorentzkraft steht senkrecht zur Flugrichtung." : "Welches Vorzeichen hat die Ladung dieser Teilchen? Vergleiche mit den gezeigten Bahnen.",
      })))], "Überlege zuerst, welches Vorzeichen die Ladung dieser Teilchen hat.",
        frageNach.q ? `${frageNach.name} sind ${frageNach.q > 0 ? "positiv" : "negativ"} geladen, also werden sie ${richtung} abgelenkt.` : "Neutronen sind ungeladen. Auf sie wirkt keine Lorentzkraft, sie fliegen gerade weiter."),
    ],
  };
};

// ---- kernp-gm-zaehlrohr

const ABLAUF = [
  "Die Strahlung dringt durch das dünne Fenster in das Rohr ein.",
  "Die Strahlung ionisiert Gasatome, es entstehen Elektronen und Ionen.",
  "Die Elektronen werden zum Draht in der Mitte hin beschleunigt.",
  "Durch Stöße entsteht eine Lawine aus immer mehr Elektronen.",
  "Kurz fließt ein Strom und am Widerstand entsteht ein Spannungsimpuls.",
  "Das Zählgerät registriert den Impuls.",
];
/** Rückmeldung zum ersten falschen Platz: die Frage zu dem Vorgang, der dort stehen müsste */
const PLATZ = [
  "Prüfe den Anfang: Was muss die Strahlung tun, bevor im Rohr etwas geschehen kann?",
  "Prüfe, was die Strahlung im Rohr bewirkt: Was geschieht mit dem Gas, damit es Ladungen gibt?",
  "Prüfe, was mit den frei gewordenen Elektronen als Nächstes passiert. Gibt es eine Kraft auf sie?",
  "Prüfe, wie aus wenigen Elektronen sehr viele werden. Was brauchen sie dafür vorher?",
  "Prüfe, wann der Strom fließt. Braucht er zuerst viele Ladungsträger?",
  "Prüfe das Ende: Was muss vorhanden sein, bevor gezählt werden kann?",
];
const TEILE: { teil: string; rolle: string; grund: string }[] = [
  { teil: "Draht in der Mitte", rolle: "Anode: Er ist positiv und zieht die Elektronen an.", grund: "Wohin laufen die negativen Elektronen? Welche Ladung muss dieses Teil haben?" },
  { teil: "Metallmantel des Rohres", rolle: "Kathode: Er ist negativ und sammelt die positiven Ionen.", grund: "Welches Teil liegt außen und ist gegen den Draht negativ?" },
  { teil: "Glimmerfenster", rolle: "Es lässt auch Strahlung mit geringer Reichweite hinein.", grund: "Durch welches Teil muss die Strahlung zuerst hindurch?" },
  { teil: "Gasfüllung", rolle: "In ihr entstehen durch die Strahlung Ionenpaare.", grund: "Wo gibt es Atome, die ionisiert werden können?" },
  { teil: "Widerstand im Stromkreis", rolle: "An ihm fällt kurz eine Spannung ab, das ist der Impuls.", grund: "Welches Bauteil macht aus dem kurzen Stromstoß ein Spannungssignal?" },
];

const zaehlrohrL1: Gen = (rng) => {
  const weg = Math.floor(rng() * ABLAUF.length);
  const folge = ABLAUF.filter((_, i) => i !== weg);
  const teile = pickN(rng, TEILE, 3);
  return {
    context: `${weg} ${teile.map((t) => t.teil).join(" ")}`,
    intro: intro("Ein Geiger-Müller-Zählrohr ist ein gasgefülltes Metallrohr mit einem Draht in der Mitte. Zwischen beiden liegt eine hohe Spannung."),
    steps: [
      step("Bringe die Vorgänge beim Nachweis eines Teilchens in die richtige Reihenfolge.", [{ ...ordnen(rng, folge, "vom ersten bis zum letzten Vorgang"), placeHints: folge.map((t) => PLATZ[ABLAUF.indexOf(t)]!) }],
        "Was muss im Gas passieren, bevor ein Strom fließen kann?", folge.join("\n")),
      step("Ordne jedem Bauteil seine Aufgabe zu.", [zuordnen(rng, teile.map((t) => ({ links: t.teil, rechts: t.rolle, grund: t.grund })))],
        "Überlege, wo die Strahlung hineinkommt und wohin die Ladungen wandern.", teile.map((t) => `${t.teil}: ${t.rolle}`).join("\n")),
    ],
  };
};

const WORT_DT = ["10 s", "20 s"];

const zaehlrohrL2: Gen = (rng) => {
  const dt = pick(rng, [10, 20]);
  const mitte = pick(rng, [14, 18, 22, 26]);
  const werte = Array.from({ length: 5 }, () => mitte + 2 * between(rng, -3, 3));
  const summe = werte.reduce((a, b) => a + b, 0);
  const rate = rund(summe / (5 * dt), 4);
  const bild = coord({
    xMin: 0, xMax: 6, yMin: 0, yMax: 36, xStep: 1, yStep: 2, xLabelEvery: 1, yLabelEvery: 10, xLabel: "Messung Nr.", yLabel: "Impulse",
    dots: werte.map((w, i) => [i + 1, w] as Pt),
  });
  return {
    context: werte.join(" "),
    intro: [textZeile(`Ein Zählrohr steht vor einem Präparat. Fünf Mal wird ${WORT_DT[dt === 10 ? 0 : 1]} lang gezählt.`), bild],
    steps: [
      step("Wie viele Impulse wurden insgesamt gezählt?", [textZeile("Summe: ", zahl(summe, [
        { wert: rund(summe / 5, 4), frage: "Das ist der Mittelwert einer Messung. Gesucht ist die Summe aller fünf." },
        { wert: summe / 2, frage: "Du hast die Kästchen gezählt. Wie viele Impulse ist ein Kästchen hoch?" },
        ...werte.map((w) => ({ wert: summe - w, frage: "Fehlt eine Messung? Zähle alle fünf Punkte mit." })),
        ...[-2, 2].map((d) => ({ wert: summe + d, frage: "Ein Wert ist um ein Kästchen verlesen. Lies jeden Punkt noch einmal genau an der Achse ab." })),
      ], { decimal: true }))],
        "Lies jeden Punkt an der senkrechten Achse ab. Ein Kästchen sind zwei Impulse.", `${werte.join(" + ")} = ${summe}`),
      step("Berechne die mittlere Zählrate in Impulsen je Sekunde.", [groesse(rate, "1/s", "Zählrate:", ["1/s", "s"], { rel: 0.01, fehler: [
        { value: summe / dt, message: "Die Summe stammt aus fünf Messungen. Wie lange wurde insgesamt gezählt?" },
        { value: summe / 5, message: "Das sind Impulse je Messung. Wie lange dauerte eine Messung?" },
      ] })], "Teile die Summe durch die gesamte Messzeit.", `$\\frac{${summe}}{5\\cdot ${dt}\\,\\mathsf{s}}$ = ${sg(rate, "1/s", undefined, 4)}`),
    ],
  };
};

const NULL_PAARE = [[10, 180], [10, 240], [5, 90], [5, 120], [20, 360], [10, 300]] as const;

const zaehlrohrL3: Gen = (rng) => {
  const [min, n0] = pick(rng, NULL_PAARE);
  const r0 = n0 / (min * 60);
  const tM = pick(rng, [100, 200, 120, 300]);
  const netto = pick(rng, [1.2, 2.5, 3, 4, 5, 6, 8]);
  const N = Math.round((netto + r0) * tM);
  const brutto = rund(N / tM, 4);
  const nettoR = rund(brutto - r0, 4);
  const aus = rund(nettoR * tM, 4);
  return {
    context: `${min} ${n0} ${N}`,
    intro: intro(`Ohne Präparat zählt ein Zählrohr in ${min} min $${n0}$ Impulse. Mit Präparat zählt es in ${tM} s $${N}$ Impulse.`),
    steps: [
      step("Wie groß ist die Zählrate des Nulleffekts?", [groesse(r0, "1/s", "Nullrate:", ["1/s", "s"], { rel: 0.02, fehler: [{ value: n0 / min, message: "Das sind Impulse je Minute. Wie viele Sekunden hat eine Minute?" }] })],
        "Rechne die Messzeit in Sekunden um.", `$\\frac{${n0}}{${min * 60}\\,\\mathsf{s}}$ = ${sg(rund(r0, 4), "1/s", undefined, 3)}`),
      step("Wie groß ist die Zählrate, die nur vom Präparat stammt?", [groesse(nettoR, "1/s", "Zählrate des Präparats:", ["1/s", "s"], { rel: 0.02, fehler: [
        { value: brutto, message: "Darin steckt noch der Nulleffekt. Was muss davon abgezogen werden?" },
        { value: brutto + r0, message: "Der Nulleffekt wird abgezogen, nicht dazugezählt." },
      ] })], "Berechne die Zählrate mit Präparat und ziehe den Nulleffekt ab.", `$\\frac{${N}}{${tM}\\,\\mathsf{s}} - ${tx(rund(r0, 3))}\\,\\mathsf{\\frac{1}{s}}$ = ${sg(nettoR, "1/s", undefined, 3)}`),
      step(`Wie viele der $${N}$ Impulse stammen etwa vom Präparat?`, [textZeile("Impulse vom Präparat: ", zahl(Math.round(aus), [{ wert: N, frage: "Ein Teil der Impulse stammt von der Umgebung. Wie viele sind das in der Messzeit?" }, { wert: N - n0, frage: "Der Nulleffekt wurde über eine andere Zeit gemessen. Rechne ihn auf die Messzeit um." }], { tolerance: 1 }))],
        "Wie viele Impulse liefert die Umgebung in dieser Zeit?", `$${N} - ${tx(rund(r0, 3))}\\cdot ${tM} \\approx ${Math.round(aus)}$`),
    ],
  };
};

// ---- kernp-halbleiterdetektor

const AUSSAGEN: { text: string; richtig: "Zählrohr" | "Halbleiterdetektor" | "beide"; grund: string }[] = [
  { text: "Im Inneren befindet sich ein Gas.", richtig: "Zählrohr", grund: "Woraus besteht der Bereich, in dem die Strahlung nachgewiesen wird?" },
  { text: "Die Strahlung erzeugt Ladungsträger in einem Kristall.", richtig: "Halbleiterdetektor", grund: "Welches Gerät arbeitet mit einem Festkörper?" },
  { text: "Jeder Impuls ist etwa gleich hoch.", richtig: "Zählrohr", grund: "Eine Lawine macht alle Impulse gleich groß. Wo entsteht eine Lawine?" },
  { text: "Die Impulshöhe verrät die Energie des Teilchens.", richtig: "Halbleiterdetektor", grund: "Bei welchem Gerät entstehen umso mehr Ladungen, je größer die Energie ist?" },
  { text: "Einzelne Teilchen werden gezählt.", richtig: "beide", grund: "Prüfe jedes Gerät einzeln: Gibt es je Teilchen ein Signal?" },
  { text: "Es wird eine Spannung angelegt, um die Ladungen zu trennen.", richtig: "beide", grund: "Braucht auch das andere Gerät eine Spannung?" },
  { text: "Man kann damit ein Energiespektrum aufnehmen.", richtig: "Halbleiterdetektor", grund: "Für ein Spektrum muss man die Energie jedes Teilchens kennen." },
  { text: "Am Draht in der Mitte entsteht eine Elektronenlawine.", richtig: "Zählrohr", grund: "Welches Gerät hat einen Draht in der Mitte?" },
  { text: "Die Strahlung ionisiert Materie und erzeugt dabei Ladungen.", richtig: "beide", grund: "Beide Geräte beruhen auf derselben Wirkung der Strahlung." },
];

const halbL1: Gen = (rng) => {
  const gewaehlt = [pick(rng, AUSSAGEN.filter((a) => a.richtig === "Zählrohr")), pick(rng, AUSSAGEN.filter((a) => a.richtig === "Halbleiterdetektor")), pick(rng, AUSSAGEN.filter((a) => a.richtig === "beide"))];
  const rest = pick(rng, AUSSAGEN.filter((a) => !gewaehlt.includes(a)));
  const zeilen = shuffled(rng, [...gewaehlt, rest]);
  return {
    context: zeilen.map((z) => z.text).join(" "),
    intro: intro("Zum Nachweis von Strahlung gibt es das Geiger-Müller-Zählrohr und den Halbleiterdetektor."),
    steps: [step("Zu welchem Gerät passt die Aussage?", [tabelle(["Aussage", "Gerät"], zeilen.map((z) => [[z.text], [selectGap(rng, z.richtig, (["Zählrohr", "Halbleiterdetektor", "beide"] as const).filter((x) => x !== z.richtig).map((x) => ({ text: x, grund: `Zeile „${z.text}“: ${z.grund}` })))]]), true)],
      "Woraus besteht bei jedem der beiden Geräte der Bereich, den die Strahlung trifft? Und wovon hängt dort die Größe eines Signals ab?", zeilen.map((z) => `${z.text} ${z.richtig}.`).join("\n"))],
  };
};

/** Impulsbild: Striche zu den Zeiten t mit Höhe h (mV), beschriftet A, B, … */
function impulse(liste: { t: number; h: number; name?: string }[], yMax: number): Coord {
  return coord({
    xMin: 0, xMax: 10, yMin: 0, yMax, xStep: 1, yStep: 10, xLabelEvery: 2, yLabelEvery: 50, xLabel: "Zeit in ms", yLabel: "U in mV",
    lines: liste.map((p) => ({ points: [[p.t, 0], [p.t, p.h]] as Pt[] })),
    points: liste.filter((p) => p.name).map((p) => ({ at: [p.t, p.h] as Pt, label: p.name!, place: "n" as const })),
  });
}

const EICH: { name: string; E: number }[] = [{ name: "Am-241", E: 5.5 }, { name: "Po-210", E: 5.3 }, { name: "Ra-226", E: 4.8 }, { name: "Rn-222", E: 5.5 }];

const halbL2: Gen = (rng) => {
  const eich = pick(rng, EICH);
  const k = pick(rng, [20, 40]);
  const UE = Math.round(k * eich.E / 10) * 10;
  const faktor = eich.E / UE;
  let UB = 0, UC = 0;
  while (UB === UC || Math.abs(UB - UE) < 20 || Math.abs(UC - UE) < 20) {
    UB = 10 * between(rng, Math.round(UE / 20), Math.round(UE / 7));
    UC = 10 * between(rng, Math.round(UE / 20), Math.round(UE / 7));
  }
  const yMax = Math.ceil((Math.max(UE, UB, UC) + 20) / 50) * 50;
  const bild = impulse([{ t: 2, h: UE, name: "K" }, { t: 5, h: UB, name: "B" }, { t: 8, h: UC, name: "C" }], yMax);
  const feld = (name: string, U: number): Content => groesse(U, "mV", `$U_{\\mathrm{${name}}} =$`, ["mV", "V", "MeV"], { abs: 4 });
  const energie = (U: number) => groesse(U * faktor, "MeV", "$E =$", ["MeV", "keV", "mV"], { rel: 0.05, fehler: [
    { value: (eich.E * UE) / U, message: "Je höher der Impuls, desto größer die Energie. Ist dein Verhältnis richtig herum?" },
  ] });
  return {
    context: `${eich.name} ${UB} ${UC}`,
    intro: [textZeile(`Ein Halbleiterdetektor liefert Impulse, deren Höhe proportional zur Energie ist. Impuls K stammt von ${eich.name} mit ${sg(eich.E, "MeV", "E")}.`), bild],
    steps: [
      step("Lies die Höhen der Impulse K und B ab.", [feld("K", UE), feld("B", UB)], "Ein Kästchen nach oben sind 10 mV.", `$U_{\\mathrm{K}} = ${UE}\\,\\mathsf{mV}$, $U_{\\mathrm{B}} = ${UB}\\,\\mathsf{mV}$.`),
      step("Welche Energie hatte das Teilchen, das Impuls B erzeugt hat?", [energie(UB)], "Wie viel Energie gehört zu einem Millivolt?", `$E_{\\mathrm{B}} = ${tx(eich.E)}\\,\\mathsf{MeV}\\cdot \\frac{${UB}}{${UE}}$ = ${sg(rund(UB * faktor, 3), "MeV", undefined, 3)}`),
      step("Bestimme nun die Energie zum Impuls C.", [energie(UC)], "Lies zuerst die Höhe von C ab und rechne wie bei B.", `$E_{\\mathrm{C}} = ${tx(eich.E)}\\,\\mathsf{MeV}\\cdot \\frac{${UC}}{${UE}}$ = ${sg(rund(UC * faktor, 3), "MeV", undefined, 3)}`),
    ],
  };
};

const halbL3: Gen = (rng) => {
  const arten = pick(rng, [2, 3]);
  const hoehen = pickN(rng, [60, 90, 120, 150, 180], arten);
  const n = pick(rng, [6, 7, 8]);
  const zeiten = pickN(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], n).sort((a, b) => a - b);
  const folge = shuffled(rng, [...hoehen, ...Array.from({ length: n - arten }, () => pick(rng, hoehen))]);
  const halb = zeiten.map((t, i) => ({ t, h: folge[i]! }));
  // zwei Messungen nacheinander: gleich viele Impulse, aber zu anderen Zeitpunkten
  let gmZeiten = zeiten;
  while (gmZeiten.join() === zeiten.join()) gmZeiten = pickN(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], n).sort((a, b) => a - b);
  const gm = gmZeiten.map((t) => ({ t, h: 150 }));
  const oben = rng() < 0.5;
  const bilder = oben ? [halb, gm] : [gm, halb];
  const namen = bilder.map((b) => (b === halb ? "Halbleiterdetektor" : "Zählrohr"));
  const zu = zuordnen(rng, namen.map((x, i) => ({ links: `Messung ${i + 1}`, rechts: x, grund: "Bei welchem Gerät hängt die Impulshöhe von der Energie ab?" })));
  zu.leftCards = bilder.map((b) => impulse(b, 200));
  const nr = namen.indexOf("Halbleiterdetektor") + 1;
  // Eichimpuls: E = k · U
  const k = pick(rng, [0.04, 0.05]);
  const UE = 100;
  const EE = rund(k * UE, 3);
  const rate = n * 100;
  const hi = Math.max(...hoehen), lo = Math.min(...hoehen);
  const energie = (U: number, label: string) => groesse(k * U, "MeV", label, ["MeV", "keV", "mV"], { rel: 0.03, fehler: [
    { value: (EE * UE) / U, message: "Je höher der Impuls, desto größer die Energie. Ist dein Verhältnis richtig herum?" },
    { value: k * (U === hi ? lo : hi), message: "Du hast einen anderen Impuls genommen. Gesucht ist einmal der höchste, einmal der niedrigste." },
    { value: k * (U - 10), message: "Lies die Höhe des Impulses noch einmal genau ab. Ein Kästchen sind 10 mV." },
    { value: k * (U + 10), message: "Lies die Höhe des Impulses noch einmal genau ab. Ein Kästchen sind 10 mV." },
  ] });
  return {
    context: `${folge.join(" ")} ${zeiten.join("")} ${gmZeiten.join("")} ${k}`,
    intro: intro("Dieselbe Probe wird nacheinander mit beiden Geräten je 10 ms lang gemessen. Jeder Strich ist ein Impuls, zufällig kamen beide Male gleich viele."),
    steps: [
      step("Ordne jeder Messung das Gerät zu.", [zu], "Sind alle Impulse gleich hoch oder verschieden hoch?", `Messung ${nr} zeigt verschieden hohe Impulse: das ist der Halbleiterdetektor. Im Zählrohr sind alle Impulse gleich hoch.`),
      step("Wie groß ist die Zählrate in jeder der beiden Messungen?", [groesse(rate, "1/s", "Zählrate:", ["1/s", "s"], { rel: 0.01, fehler: [
        { value: n, message: "Das ist die Zahl der Impulse. Welche Zeit gehört dazu?" },
        { value: n / 10, message: "Du hast durch 10 geteilt, die Zeit ist aber in Millisekunden angegeben." },
        { value: 2 * rate, message: "Zähle die Impulse nur einer Messung. Beide Geräte messen nacheinander." },
      ] })], "Zähle die Striche eines Geräts und teile durch die Messzeit in Sekunden.", `$\\frac{${n}}{0{,}010\\,\\mathsf{s}}$ = ${sg(rate, "1/s", undefined, 3)}`),
      step(`Ein Eichimpuls von ${UE} mV gehört zur Energie ${sg(EE, "MeV", undefined, 2)}. Welche Energien haben die Teilchen zum höchsten und zum niedrigsten Impuls in Messung ${nr}?`, [
        energie(hi, "$E_{\\text{max}} =$"), energie(lo, "$E_{\\text{min}} =$"),
      ], "Die Impulshöhe ist proportional zur Energie. Wie viel Energie gehört zu einem Millivolt?",
        `Höchster Impuls ${hi} mV, niedrigster ${lo} mV. $E_{\\text{max}} = ${tx(EE)}\\,\\mathsf{MeV}\\cdot \\frac{${hi}}{${UE}}$ = ${sg(rund(k * hi, 3), "MeV", undefined, 3)}, $E_{\\text{min}} = ${tx(EE)}\\,\\mathsf{MeV}\\cdot \\frac{${lo}}{${UE}}$ = ${sg(rund(k * lo, 3), "MeV", undefined, 3)}. Diese Auskunft gibt nur der Halbleiterdetektor.`),
    ],
  };
};

// ---- kernp-gamma-spektrum

interface Linie { E: number; h: number; name: string }
/** Spektrum: je Linie ein Strich mit Buchstaben oben */
function spektrumBild(linien: Linie[], xMax: number, xMin = 0, yStep = 10): Coord {
  return coord({
    xMin, xMax, yMin: 0, yMax: 110, xStep: 50, yStep, xLabelEvery: xMax > 1600 && !xMin ? 500 : 250, yLabelEvery: 50, xLabel: "Energie in keV", yLabel: "Häufigkeit",
    lines: linien.map((l) => ({ points: [[l.E, 0], [l.E, l.h]] as Pt[], color: "accent" as const })),
    points: linien.map((l) => ({ at: [l.E, l.h] as Pt, label: l.name, place: "n" as const })),
  });
}
/** Buchstaben von links nach rechts */
const benannt = (linien: { E: number; h: number }[]): Linie[] => [...linien].sort((a, b) => a.E - b.E).map((l, i) => ({ ...l, name: "ABCDEF"[i]! }));
/** Jede Quelle ist verschieden stark, die Linien einer Quelle stehen in ihrem festen Verhältnis (anteil) */
function linienVon(rng: Rng, quellen: typeof QUELLEN): Linie[] {
  const staerke = pickN(rng, [40, 50, 60, 70, 80, 90], quellen.length);
  return benannt(quellen.flatMap((q, i) => q.E.map((E, j) => ({ E, h: Math.round(staerke[i]! * q.anteil[j]!) }))));
}

/** anteil: Häufigkeit der Linien eines Nuklids im Verhältnis zu seiner stärksten */
const QUELLEN: { name: string; E: number[]; anteil: number[] }[] = [
  { name: "Americium-241", E: [60], anteil: [1] }, { name: "Cobalt-57", E: [122], anteil: [1] }, { name: "Barium-133", E: [356], anteil: [1] },
  { name: "Caesium-137", E: [662], anteil: [1] }, { name: "Mangan-54", E: [835], anteil: [1] }, { name: "Cobalt-60", E: [1173, 1332], anteil: [1, 1] },
  { name: "Natrium-22", E: [511, 1275], anteil: [1, 0.55] }, { name: "Kalium-40", E: [1461], anteil: [1] },
];
/** Proben, in denen alle Linien mindestens 90 keV auseinander liegen */
const PROBEN = QUELLEN.flatMap((a, i) => QUELLEN.slice(i + 1).map((b) => [a, b]))
  .filter(([a, b]) => [...a!.E, ...b!.E].sort((x, y) => x - y).every((x, i, s) => i === 0 || x - s[i - 1]! >= 90));

const gammaL1: Gen = (rng) => {
  const probe = pick(rng, PROBEN);
  // die höchste Linie muss sich klar abheben (die beiden Linien von Cobalt-60 sind gleich häufig)
  let linien: Linie[], oben: number[];
  do {
    linien = linienVon(rng, probe.map((q) => q!));
    oben = linien.map((l) => l.h).sort((a, b) => b - a);
  } while (oben[0]! - oben[1]! < 10);
  const haeufig = linien.reduce((a, b) => (b.h > a.h ? b : a));
  const andere = linien.filter((l) => l !== haeufig);
  const gefragt = pick(rng, andere.length ? andere : linien);
  const feld = (l: Linie) => groesse(l.E, "keV", "$E =$", ["keV", "MeV", "eV"], { abs: 30, fehler: [
    ...linien.filter((x) => x !== l).map((x) => ({ value: x.E, message: "Das ist die Energie einer anderen Linie. Achte auf den Buchstaben am Strich." })),
    { value: l.h, message: "Du hast die Häufigkeit abgelesen. Gesucht ist die Energie an der waagerechten Achse." },
    ...[-100, -50, 50, 100].map((d) => ({ value: l.E + d, message: "Du liegst knapp daneben. Gehe vom Strich senkrecht nach unten und zähle die Kästchen zu je 50 keV." })),
  ] });
  return {
    context: linien.map((l) => `${l.E}`).join(" "),
    intro: [textZeile("Ein Detektor hat das γ-Spektrum einer Probe aufgenommen."), spektrumBild(linien, 1600)],
    steps: [
      step(`Lies die Energie der Linie ${gefragt.name} ab.`, [feld(gefragt)], "Lies an der waagerechten Achse ab. Ein Kästchen sind 50 keV.", `Linie ${gefragt.name} liegt bei etwa ${sg(gefragt.E, "keV", undefined, 4)}.`),
      step("Lies die Energie der Linie ab, die am häufigsten vorkommt.", [feld(haeufig)], "Welcher Strich ist am höchsten?", `Die höchste Linie ist ${haeufig.name} bei etwa ${sg(haeufig.E, "keV", undefined, 4)}.`),
    ],
  };
};

const GRUPPE = QUELLEN.filter((q) => q.name !== "Americium-241");

const gammaL2: Gen = (rng) => {
  let probe: typeof GRUPPE = [], energien: number[] = [];
  do {
    probe = pickN(rng, GRUPPE, 2);
    energien = probe.flatMap((q) => q.E);
  } while (energien.length < 3 || ![...energien].sort((x, y) => x - y).every((x, i, s) => i === 0 || x - s[i - 1]! >= 90));
  const linien = linienVon(rng, probe);
  const tafel = shuffled(rng, [...probe, ...pickN(rng, QUELLEN.filter((q) => !probe.includes(q)), 3)]);
  const quelleVon = (E: number) => probe.find((q) => q.E.includes(E))!.name;
  return {
    context: probe.map((q) => q.name).join(" "),
    intro: [textZeile("Eine Probe enthält mehrere γ-Strahler. Die Tabelle nennt für einige Nuklide die Energien ihrer Linien."),
      tabelle(["Nuklid", "Energien in keV"], tafel.map((q) => [[q.name], [q.E.map((e) => String(e)).join(" und ")]]), true),
      spektrumBild(linien, 1600)],
    steps: [
      step("Ordne jeder Linie ihr Nuklid zu.", [tabelle(["Linie", "Nuklid"], linien.map((l) => [[l.name], [selectGap(rng, quelleVon(l.E), tafel.filter((q) => q.name !== quelleVon(l.E)).map((q) => ({ text: q.name, grund: "Lies die Energie dieser Linie genau ab. Steht sie bei diesem Nuklid in der Tabelle?" })))]]), true)],
        "Lies zuerst jede Energie an der Achse ab und suche sie dann in der Tabelle.", linien.map((l) => `${l.name}: ${l.E} keV, ${quelleVon(l.E)}`).join("\n")),
      step("Warum lassen sich Nuklide an ihren γ-Linien erkennen?", [wahl(rng, "Jeder Kern hat eigene Energieniveaus, die Quanten tragen deren Abstände.", [
        { text: "Jedes Element hat eigene Elektronenschalen, deren Übergänge diese Linien liefern.", grund: "Woher stammt die γ-Strahlung: aus der Hülle oder aus dem Kern?" },
        { text: "Die Linien sind die festen Bewegungsenergien der β-Teilchen jedes Nuklids.", grund: "γ-Strahlung besteht aus Photonen. Haben β-Teilchen eines Nuklids alle dieselbe Energie?" },
        { text: "Kurzlebige Kerne senden grundsätzlich die energiereicheren γ-Quanten aus.", grund: "Hängt die Linienlage davon ab, wie schnell ein Nuklid zerfällt?" },
      ])], "Woher stammt die Energie eines γ-Quants?", "Das γ-Quant trägt den Unterschied zweier Energieniveaus des Kerns, und diese sind für jeden Kern anders."),
    ],
  };
};

/** Zerfallsreihen mit γ-Linien: Mutternuklid (β⁻-Zerfall) und der Kern, der das Quant aussendet */
const SERIEN = [
  { name: "Thorium-232", linien: [
    { E: 239, I: 44, von: "Blei-212", Z: 82, A: 212 }, { E: 583, I: 30, von: "Thallium-208", Z: 81, A: 208 }, { E: 727, I: 7, von: "Bismut-212", Z: 83, A: 212 },
    { E: 911, I: 26, von: "Actinium-228", Z: 89, A: 228 }, { E: 969, I: 16, von: "Actinium-228", Z: 89, A: 228 },
  ] },
  { name: "Uran-238", linien: [
    { E: 295, I: 19, von: "Blei-214", Z: 82, A: 214 }, { E: 352, I: 36, von: "Blei-214", Z: 82, A: 214 }, { E: 768, I: 5, von: "Bismut-214", Z: 83, A: 214 },
    { E: 1120, I: 15, von: "Bismut-214", Z: 83, A: 214 }, { E: 1764, I: 15, von: "Bismut-214", Z: 83, A: 214 },
  ] },
];

/** Massenzahl geteilt durch 4: Rest je Zerfallsreihe (α-Zerfall ändert A um 4, β⁻ nicht) */
const MUTTER = [
  { name: "Thorium-232", rest: 0 }, { name: "Neptunium-237", rest: 1 }, { name: "Uran-238", rest: 2 }, { name: "Uran-235", rest: 3 },
];

const gammaL3: Gen = (rng) => {
  const serie = pick(rng, SERIEN);
  const gezeigt = pickN(rng, serie.linien, 4);
  const staerkste = Math.max(...gezeigt.map((l) => l.I));
  const linien = benannt(gezeigt.map((l) => ({ E: l.E, h: Math.round((90 * l.I) / staerkste) })));
  const info = (E: number) => gezeigt.find((l) => l.E === E)!;
  const tafel = shuffled(rng, SERIEN.flatMap((s) => [...new Set(s.linien.map((l) => l.von))].map((von) => ({ von, E: s.linien.filter((l) => l.von === von).map((l) => l.E) }))));
  const namen = tafel.map((t) => t.von);
  const ziel = pick(rng, linien);
  const m = info(ziel.E);
  const tochter = K(m.Z + 1, m.A);
  return {
    context: linien.map((l) => `${l.E}`).join(" "),
    intro: [textZeile("Eine Gesteinsprobe zeigt γ-Linien einer Zerfallsreihe. Die Tabelle nennt für einige β⁻-Zerfälle die Energien der Linien."),
      tabelle(["Zerfall von", "Linien in keV"], tafel.map((t) => [[t.von], [t.E.join(", ")]]), true),
      spektrumBild(linien, 1800, 200, 5)],
    steps: [
      step("Welches Nuklid zerfällt jeweils, wenn die Linie entsteht?", [tabelle(["Linie", "Zerfall von"], linien.map((l) => [[l.name], [selectGap(rng, info(l.E).von, namen.filter((n) => n !== info(l.E).von).map((n) => ({ text: n, grund: "Lies die Energie dieser Linie genau ab. Steht sie bei diesem Nuklid?" })))]]), true)],
        "Lies jede Energie ab und suche sie in der Tabelle.", linien.map((l) => `${l.name}: ${l.E} keV, ${info(l.E).von}`).join("\n")),
      step("Aus welcher Zerfallsreihe stammt die Probe?", [wahl(rng, serie.name, MUTTER.filter((x) => x.name !== serie.name).map((x) => ({
        text: x.name, grund: "Teile die Massenzahl eines gefundenen Nuklids durch 4 und auch die Massenzahl dieses Ausgangskerns. Ist der Rest gleich?",
      })))], "α-Zerfälle ändern die Massenzahl um 4, β⁻-Zerfälle gar nicht. Was bleibt in einer Reihe deshalb gleich?",
        `In einer Reihe bleibt der Rest der Massenzahl beim Teilen durch 4 gleich. ${m.von}: $${m.A} = 4\\cdot ${Math.floor(m.A / 4)} + ${m.A % 4}$, wie beim Ausgangskern ${serie.name}.`),
      step(`Die Linie ${ziel.name} folgt auf den β⁻-Zerfall von ${m.von}. Welcher Kern sendet dieses γ-Quant aus?`, [
        periodensystem(tochter.Z),
        textZeile("Element: ", elementGap(rng, tochter.Z)),
        textZeile("Massenzahl: ", zahl(tochter.A, [{ wert: tochter.A - 4, frage: "Vor dem γ-Quant steht ein β⁻-Zerfall, kein α-Zerfall." }, { wert: tochter.A + 1, frage: "Beim β⁻-Zerfall ändert sich die Zahl der Nukleonen nicht." }])),
      ], "Das γ-Quant kommt erst nach dem Zerfall. Welcher Kern ist dann da?",
        `Der β⁻-Zerfall macht aus ${m.von} den Kern ${nuk(tochter)}. Er ist angeregt und sendet das γ-Quant aus.`),
    ],
  };
};

// ---- kernp-bragg-kurve

/** Reichweite in cm in Wasser für Protonen der Energie E in MeV (Näherung) */
const reichweite = (E: number) => 0.0022 * E ** 1.77;
const energieFuer = (R: number) => (R / 0.0022) ** (1 / 1.77);
/** Dosis in Prozent in der Tiefe x, Maximum 100 bei der Tiefe xp */
function protonDosis(x: number, xp: number): number {
  const R = xp + 0.3, c = 0.3;
  if (x <= xp) return 100 * ((R - xp + c) / (R - x + c)) ** 0.435;
  return 100 * Math.exp(-(((x - xp) / (0.012 * R + 0.15)) ** 2));
}
/** γ-Strahlung: kurzer Aufbau, dann exponentielle Abnahme; 100 Prozent in der Tiefe xp (Tumor) */
const gammaDosis = (x: number, xp: number) => {
  const roh = (t: number) => (t < 1.5 ? 0.55 + 0.45 * (t / 1.5) : Math.exp(-0.05 * (t - 1.5)));
  return (100 * roh(x)) / roh(xp);
};
const kurve = (f: (x: number) => number, bis: number, extra: number[]): Pt[] =>
  [...new Set([...Array.from({ length: 101 }, (_, i) => rund((bis * i) / 100, 4)), ...extra])].sort((a, b) => a - b)
    .map((x) => [x, rund(f(x), 4)] as Pt);

const TIEFEN = [6, 7, 8, 9, 10, 12, 14, 16];
function dosisBild(xp: number, extra: Partial<Coord> = {}, mitGamma = false, xMax = xp + 6): Coord {
  const yMax = mitGamma ? Math.ceil((gammaDosis(1.5, xp) + 15) / 20) * 20 : 120;
  return coord({
    xMin: 0, xMax, yMin: 0, yMax, xStep: 1, yStep: mitGamma ? 20 : 10, xLabelEvery: 2, yLabelEvery: mitGamma ? 40 : 20,
    xLabel: "Tiefe in cm", yLabel: "Dosis in %",
    lines: [
      { points: kurve((x) => protonDosis(x, xp), xMax, [xp]), color: "accent" as const, ...(mitGamma ? { label: "Protonen" } : {}) },
      ...(mitGamma ? [{ points: kurve((x) => gammaDosis(x, xp), xMax, [1.5]), color: "coral" as const, label: "γ" }] : []),
    ],
    ...extra,
  });
}
const wasser = (E: number) => Math.round(E / 5) * 5;

const braggL1: Gen = (rng) => {
  const xp = pick(rng, TIEFEN);
  const E = wasser(energieFuer(xp + 0.3));
  const d = pick(rng, [0, 1, 2, 3]);
  const wert = rund(protonDosis(d, xp), 3);
  return {
    context: `${xp} ${d}`,
    intro: [textZeile(`Protonen mit etwa ${sg(E, "MeV", undefined, 3)} treffen auf Wasser, das Gewebe nachbildet. Die Kurve zeigt die Dosis in der Tiefe, das Maximum ist auf 100 % gesetzt.`), dosisBild(xp)],
    steps: [
      step("In welcher Tiefe liegt das Dosismaximum?", [groesse(xp, "cm", "Tiefe:", ["cm", "mm", "MeV"], { abs: 0.3, fehler: [
        { value: xp + 1, message: "Das ist schon hinter dem Gipfel. Beschriftet ist nur jede zweite Linie: Ein Kästchen ist 1 cm." },
        { value: xp - 1, message: "Das ist noch vor dem Gipfel. Beschriftet ist nur jede zweite Linie: Ein Kästchen ist 1 cm." },
        { value: xp + 6, message: "Das ist das Ende der Achse. Wo ist die Kurve am höchsten?" },
      ] })], "Suche den höchsten Punkt der Kurve und lies an der waagerechten Achse ab.", `Das Maximum liegt bei etwa ${sg(xp, "cm")}.`),
      step(d ? `Wie groß ist die Dosis in ${d} cm Tiefe?` : "Wie groß ist die Dosis am Eintritt in das Gewebe?", [textZeile("Dosis in %: ", zahl(wert, [
        { wert: 100, frage: "Das ist der Höchstwert. Gefragt ist der Wert weiter links." },
        { wert: Math.round(wert) + 10, frage: "Ein Kästchen nach oben sind 10 %, beschriftet ist nur jede zweite Linie." },
        { wert: Math.round(wert) - 10, frage: "Ein Kästchen nach oben sind 10 %, beschriftet ist nur jede zweite Linie." },
      ], { tolerance: 5 }))], d ? `Gehe bei ${d} cm senkrecht nach oben bis zur Kurve.` : "Lies den Wert bei der Tiefe null ab.", `Dort sind es etwa ${de(wert, 2)} %.`),
    ],
  };
};

const braggL2: Gen = (rng) => {
  const xp = pick(rng, TIEFEN);
  const hinter = xp + pick(rng, [2, 3, 4]);
  const gT = 100;
  const gH = rund(gammaDosis(hinter, xp), 3);
  const g0 = rund(gammaDosis(1.5, xp), 3);
  const p0 = rund(protonDosis(1.5, xp), 3);
  return {
    context: `${xp} ${hinter}`,
    intro: [textZeile(`Ein Tumor liegt in ${xp} cm Tiefe. Beide Strahlenarten sind so eingestellt, dass am Tumor 100 % ankommen.`), dosisBild(xp, {}, true)],
    steps: [
      step(`Lies die Dosis hinter dem Tumor, in ${hinter} cm Tiefe, ab.`, [
        textZeile("Protonen in %: ", zahl(0, [{ wert: rund(gH, 2), frage: "Du hast die γ-Kurve abgelesen. Folge der anderen Kurve." }, { wert: 100, frage: "Das ist der Wert am Tumor. Lies weiter rechts ab." }], { tolerance: 5 })),
        textZeile("γ-Strahlung in %: ", zahl(Math.round(gH), [{ wert: gT, frage: "Das ist der Wert am Tumor. Lies weiter rechts ab." }, { wert: 0, frage: "Du hast die Protonenkurve abgelesen. Folge der anderen Kurve." }], { tolerance: 8 })),
      ], "Gehe bei dieser Tiefe senkrecht nach oben zu jeder Kurve.", `Protonen: praktisch 0 %. γ-Strahlung: etwa ${de(gH, 2)} %.`),
      step("Lies die Dosis in gesundem Gewebe in 1,5 cm Tiefe ab.", [
        textZeile("γ-Strahlung in %: ", zahl(Math.round(g0), [{ wert: gT, frage: "Vergleiche die γ-Kurve ganz vorne mit dem Tumor. Liegt sie höher oder tiefer?" }, { wert: Math.round(p0), frage: "Du hast die Protonenkurve abgelesen. Folge der γ-Kurve." }], { tolerance: 10 })),
        textZeile("Protonen in %: ", zahl(Math.round(p0), [{ wert: 100, frage: "Die Protonenkurve erreicht 100 % erst am Tumor." }, { wert: Math.round(g0), frage: "Du hast die γ-Kurve abgelesen. Folge der Protonenkurve." }], { tolerance: 8 })),
      ], "Gehe bei 1,5 cm senkrecht nach oben.", `γ-Strahlung: etwa ${de(g0, 3)} %, Protonen: etwa ${de(p0, 2)} %.`),
      step("Welcher Vorteil der Protonen folgt daraus?", [wahl(rng, "Gesundes Gewebe vor und hinter dem Tumor bekommt weniger Dosis.", [
        { text: "Protonen geben am Eintritt die meiste Dosis ab und schonen so die Tiefe.", grund: "Sieh dir die Protonenkurve am Eintritt an: Ist sie dort am höchsten?" },
        { text: "Vor dem Tumor sparen Protonen Dosis, geben sie aber dahinter ab.", grund: "Sieh dir die Protonenkurve hinter dem Tumor an." },
        { text: "Am Tumor selbst liefern Protonen bei dieser Einstellung mehr Dosis.", grund: "Wie viel Prozent kommen bei beiden Kurven am Tumor an?" },
      ])], "Vergleiche die Kurven vor und hinter dem Tumor.", "Vor und hinter dem Tumor liegt bei Protonen weniger Dosis als bei γ-Strahlung."),
    ],
  };
};

const ENERGIEN = [90, 100, 120, 130, 140, 160, 170, 180];

const braggL3: Gen = (rng) => {
  const E1 = pick(rng, ENERGIEN);
  const E2 = pick(rng, ENERGIEN.filter((e) => Math.abs(reichweite(e) - reichweite(E1)) >= 3));
  const R1 = rund(reichweite(E1), 3);
  const R2 = rund(reichweite(E2), 3);
  // der Gipfel liegt im Modell kurz vor dem Ende der Reichweite (dosisBild: Reichweite = Gipfel + 0,3 cm)
  const ziel = Math.round(R2 - 0.3);
  const xp1 = Math.round(R1 - 0.3);
  const tabE = coord({
    xMin: 60, xMax: 200, yMin: 0, yMax: 28, xStep: 10, yStep: 1, xLabelEvery: 20, yLabelEvery: 4, xLabel: "Energie in MeV", yLabel: "Reichweite in cm",
    lines: [{ points: kurve((x) => reichweite(60 + x), 140, []).map(([x, y]) => [60 + x, y] as Pt), color: "accent" }],
  });
  // feste Achse, damit ihr Ende nichts über den gesuchten Gipfel verrät
  const xMax = 26;
  return {
    context: `${E1} ${E2}`,
    intro: [textZeile(`Protonen mit ${sg(E1, "MeV", undefined, 3)} haben ihr Dosismaximum in etwa ${xp1} cm Tiefe. Das Diagramm zeigt die Reichweite von Protonen in Wasser.`), tabE],
    steps: [
      step(`Wie weit reichen Protonen mit ${sg(E2, "MeV", undefined, 3)} etwa?`, [groesse(R2, "cm", "Reichweite:", ["cm", "mm", "MeV"], { abs: 0.6, fehler: [
        { value: R1, message: "Das ist die Reichweite zur ersten Energie. Gefragt ist die andere." },
        { value: R2 + 2, message: "Lies noch einmal genau: Ein Kästchen nach oben ist 1 cm." },
        { value: R2 - 2, message: "Lies noch einmal genau: Ein Kästchen nach oben ist 1 cm." },
      ] })], "Gehe bei dieser Energie nach oben zur Kurve und dann nach links.", `Die Reichweite ist etwa ${sg(rund(R2, 2), "cm", undefined, 2)}.`),
      step(`Die gezeichnete Kurve gehört zu ${E1} MeV. Setze den Gipfel der Kurve für ${E2} MeV. Ihr Maximum ist wieder auf 100 % gesetzt.`, [dosisBild(xp1, { points: [{ at: [xp1, 100], label: `${E1} MeV`, place: "n" }], place: [punktGap("P", [ziel, 100], 1.05, [
        { at: [xp1, 100], message: `Dort liegt der Gipfel für ${E1} MeV. Gesucht ist der Gipfel für ${E2} MeV.` },
        ...[0, 20, 40, 60, 80, 120].map((y) => ({ at: [ziel, y] as Pt, message: "Die Tiefe passt. Auf welche Höhe ist das Maximum gesetzt?" })),
      ])] }, false, xMax)],
        "Wo liegt das Maximum in der Tiefe, wenn die Reichweite wächst oder sinkt?", `Der neue Gipfel liegt kurz vor dem Ende der Reichweite, bei etwa ${ziel} cm, mit der Höhe 100 %.`),
    ],
  };
};

/** Fehlwerte, die der Lösung eines anderen Zahlenfelds im selben Schritt gleichen, fallen weg (sonst wäre die Rückmeldung mehrdeutig) */
const eindeutig = (gen: Gen): Gen => (rng) => {
  const roh = gen(rng);
  for (const s of roh.steps) {
    const felder = s.content.flatMap((c): Inline[] => (c.t === "text" ? c.parts : c.t === "table" ? c.rows.flat(2) : []))
      .filter((p): p is NumberGap => typeof p !== "string" && "gap" in p && p.gap === "number");
    for (const f of felder) {
      if (!f.mistakes) continue;
      f.mistakes = f.mistakes.filter((m) => !("value" in m) || felder.every((g) => g === f || Math.abs(g.answer - (m.value as number)) > (g.tolerance ?? 0)));
      if (!f.mistakes.length) delete f.mistakes;
    }
  }
  return roh;
};

// ---------------------------------------------------------------------------

export const kernABlocks: BlockDef[] = [
  block("kernp-nuklid", eindeutig(nuklidL1), eindeutig(nuklidL2), eindeutig(nuklidL3)),
  block("kernp-zerfallsreihen", eindeutig(reihenL1), eindeutig(reihenL2), eindeutig(reihenL3)),
  block("kernp-kernpotenzialtopf", eindeutig(topfL1), eindeutig(topfL2), eindeutig(topfL3), { 2: "wtr", 3: "wtr" }),
  block("kernp-strahlungsarten", eindeutig(strahlenL1), eindeutig(strahlenL2), eindeutig(strahlenL3)),
  block("kernp-gm-zaehlrohr", eindeutig(zaehlrohrL1), eindeutig(zaehlrohrL2), eindeutig(zaehlrohrL3), { 2: "wtr", 3: "wtr" }),
  block("kernp-halbleiterdetektor", eindeutig(halbL1), eindeutig(halbL2), eindeutig(halbL3), { 2: "wtr" }),
  block("kernp-gamma-spektrum", eindeutig(gammaL1), eindeutig(gammaL2), eindeutig(gammaL3)),
  // Stufe 2 ohne eindeutig(): Dort ist die Verwechslung mit dem Nachbarfeld genau der gemeinte Fehler
  block("kernp-bragg-kurve", eindeutig(braggL1), braggL2, eindeutig(braggL3)),
];
