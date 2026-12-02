// Klasse 10 · Kapitel 5 Körperberechnungen, 5.1–5.4 (Zylinder, Pyramide)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md.
// Taschenrechner-Aufgaben: Rundungsvorgabe am Feld (streng); bei Zwischenschritten werden nur Zahlen gewählt, bei denen
// das Weiterrechnen mit den gerundeten Zwischenergebnissen dasselbe gerundete Endergebnis gibt (sameRounded).
import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, Pt, Rng, SelectGap, SketchContent, SketchItem, Solid3Content, Solid3Part, TermGap, Vec3 } from "../types";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { vesselCard } from "@schule/luecken/src/content/sketchkit";
import { drawSolid } from "@schule/luecken/src/content/solids";
import { centroid, convexSolid, mapItem, prismSolid, rp, type V3 } from "./util-k8-k2";
import {
  block, card, chance, drawnVariant, figChecked, plainSolidOk, turnBase, choiceWith, clean, cylinderFig, cylinderItems, cylNetFig, cylNetItems, ellipsePts, figure, hatchItems, lyingCylinderItems, mis, multiWith, nf, ngap, pick, piRemark, rgapPi,
  polyline, pyramidFig, pyramidItems, randInt, rectBase, regularBase, retry, rf, rgap, roundTo, roundWord, sameRounded, scaleFor, shuffle, sideText, squareBase, st, text, triBaseEq,
  triOnEdge, triOnSide, un, W, type Draft,
} from "./util-k10-k5";

const PI = Math.PI;
/** Drehung der dreieckigen Grundfläche bei eingezeichnetem Stützdreieck (sonst fallen h, hₐ und hintere Kante zusammen) */
const TRI_TURN = 25;
const sq = (v: number) => v * v;
const sel = (options: string[], answer: number, mistakes?: SelectGap["mistakes"]): SelectGap => (mistakes?.length ? { gap: "select", options, answer, mistakes } : { gap: "select", options, answer });
const term = (answer: string, vars: string[], mistakes: { term: string; message: string }[] = []): TermGap => (mistakes.length ? { gap: "term", answer, vars, mistakes } : { gap: "term", answer, vars });
/** Tabelle: Kopf + Zeilen (Zellen als Inline-Listen) */
const table = (head: Inline[][] | null, rows: Inline[][][], rowHeads = true): Content => (head ? { t: "table", head, rows, rowHeads } : { t: "table", rows, rowHeads });
const UNITS = ["cm", "dm", "m"] as const;
type LU = (typeof UNITS)[number];
const q2 = (u: string) => `${u}²`;
const q3 = (u: string) => `${u}³`;
/** Zufallsmaß in halben Einheiten */
const half = (rng: Rng, lo: number, hi: number) => randInt(rng, lo * 2, hi * 2) / 2;
/** „Runde auf Zehntel.“ */
const R = (d: number) => `Runde ${roundWord(d)}.`; const sqn = (v: number, unit: string) => `(${un(v, unit)})²`; const ru = (v: number, d: number, unit: string) => `${rf(v, d)} ${unit}`;

// Grundformeln (TeX)
const TEX = {
  G: "$G = \\pi \\cdot r^2$",
  M: "$M = 2 \\cdot \\pi \\cdot r \\cdot h$",
  O: "$O = 2 \\cdot G + M$",
  V: "$V = \\pi \\cdot r^2 \\cdot h$",
  VP: "$V = \\frac{1}{3} \\cdot G \\cdot h$",
};

// =====================================================================================================================
// 5.1 Zylinder – Netz und Oberflächeninhalt
// =====================================================================================================================

// zylinder-begriffe ------------------------------------------------------------------------------------------------

const CYL_PART_NAMES: Record<"top" | "bottom" | "mantle", string> = { top: "Deckfläche", bottom: "Grundfläche", mantle: "Mantelfläche" };

function zylBegriffe(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const part = pick(rng, ["top", "bottom", "mantle"] as const);
    const r = randInt(rng, 2, 6), h = randInt(rng, 3, 10);
    const fig = cylinderFig(r, h, { highlight: part });
    const correct = CYL_PART_NAMES[part];
    const msg: Record<string, string> = {
      Grundfläche: "Die Grundfläche ist der Kreis unten, auf dem der Zylinder steht.",
      Deckfläche: "Die Deckfläche ist der Kreis oben.",
      Mantelfläche: "Die Mantelfläche ist die gebogene Fläche zwischen den beiden Kreisen.",
      Seitenfläche: "Seitenflächen hat ein Prisma. Beim Zylinder heißt die gebogene Fläche anders.",
    };
    const wrong = ["Grundfläche", "Deckfläche", "Mantelfläche", "Seitenfläche"].filter((n) => n !== correct).map((n) => ({ option: n, message: msg[n] }));
    return {
      steps: [st("Wie heißt die gefärbte Fläche des Zylinders?", [fig, choiceWith(rng, correct, wrong)],
        `Die Fläche liegt ${part === "top" ? "oben" : part === "bottom" ? "unten" : "rundherum am Zylinder"}. Welcher der vier Namen passt zu dieser Lage?`,
        `Gefärbt ist die ${correct}.`,
        [W("Flächen", "Grundfläche (Kreis unten), Deckfläche (Kreis oben), Mantelfläche (gebogen, rundherum)."), W("Hier", `Gefärbt ist die ${correct}.`)])],
    };
  }
  if (level === 2) {
    if (chance(rng, 0.45)) {
      const part = pick(rng, ["r", "d", "len"] as const);
      const r = randInt(rng, 2, 4), len = randInt(rng, 5, 11);
      const fig = figure(lyingCylinderItems(r, len, { highlight: part }));
      const correct = { r: "Radius", d: "Durchmesser", len: "Höhe" }[part];
      const msg: Record<string, string> = {
        Radius: "Der Radius reicht vom Mittelpunkt bis zum Rand des Kreises.",
        Durchmesser: "Der Durchmesser geht durch den Mittelpunkt von Rand zu Rand.",
        Höhe: "Die Höhe ist der Abstand der beiden Kreisflächen – auch wenn der Zylinder liegt.",
        Umfang: "Der Umfang ist die Randlinie des Kreises, keine gerade Strecke.",
      };
      const wrong = ["Radius", "Durchmesser", "Höhe", "Umfang"].filter((n) => n !== correct).map((n) => ({ option: n, message: msg[n] }));
      return {
        steps: [st("Der Zylinder liegt auf der Seite. Wie heißt die rote Strecke?", [fig, choiceWith(rng, correct, wrong)],
          part === "len" ? "Die rote Strecke verbindet die beiden Kreisflächen. Welcher Name beschreibt den Abstand zwischen Vorder- und Rückseite?" : "Die rote Strecke liegt in einer Kreisfläche. Schau, wo sie beginnt und endet: im Mittelpunkt, am Rand oder beides?",
          `Die rote Strecke ist der ${correct === "Höhe" ? "Abstand der Kreisflächen, also die Höhe" : correct}.`,
          [W("Kreisflächen", "Vorn und hinten liegen die beiden Kreisflächen."), W("Strecke", `Die rote Strecke ist ${correct === "Höhe" ? "der Abstand der beiden Kreisflächen: die Höhe" : `der ${correct}`}.`)])],
      };
    }
    const ctx = pick(rng, [
      { key: "baumstamm", what: "Ein Baumstamm", unit: "m", d: () => pick(rng, [0.4, 0.5, 0.6, 0.7, 0.8]), len: () => pick(rng, [3, 4, 5, 6, 2.5, 3.5]) },
      { key: "heuballen", what: "Ein Rundballen Heu", unit: "m", d: () => pick(rng, [1.2, 1.4, 1.5, 1.6, 1.8]), len: () => pick(rng, [1.2, 1.25]) },
      { key: "rohr", what: "Ein Stück Abflussrohr", unit: "cm", d: () => pick(rng, [10, 11, 12, 16, 20]), len: () => pick(rng, [50, 100, 150, 200]) },
      { key: "nudelholz", what: "Ein Nudelholz", unit: "cm", d: () => pick(rng, [5, 6, 7]), len: () => pick(rng, [25, 30, 35, 40]) },
      { key: "walze", what: "Eine Gartenwalze", unit: "cm", d: () => pick(rng, [30, 32, 36, 40]), len: () => pick(rng, [50, 57, 60, 70]) },
      { key: "rolle", what: "Eine Rolle Frischhaltefolie", unit: "cm", d: () => pick(rng, [4, 5, 6]), len: () => pick(rng, [29, 30, 33, 45]) },
      { key: "kerze", what: "Eine Stumpenkerze", unit: "cm", d: () => pick(rng, [6, 7, 8, 9]), len: () => pick(rng, [10, 12, 15, 20]) },
    ]);
    const d = ctx.d(), len = ctx.len();
    const fig = figure(lyingCylinderItems(d / 2, len, { labels: { d: `d = ${un(d, ctx.unit)}`, len: un(len, ctx.unit) } }));
    return {
      context: ctx.key,
      steps: [st(`${ctx.what} liegt auf der Seite. Gib den Radius r und die Höhe h des Zylinders an.`,
        [fig, text("r = ", ngap(d / 2, ctx.unit, [mis(d, "Das ist der Durchmesser. Der Radius ist halb so lang.", `d = ${un(d, ctx.unit)} geht einmal ganz durch den Kreis – der Radius nur bis zur Mitte.`)]), "      h = ", ngap(len, ctx.unit, [mis(d, "Die Höhe ist der Abstand der beiden Kreisflächen – beim liegenden Zylinder die Länge.", "Die Höhe eines Zylinders steht immer senkrecht auf den Kreisflächen, egal wie er liegt."), mis(d / 2, "Das ist der Radius. Die Höhe verbindet die beiden Kreisflächen.")]))],
        `Der Durchmesser ist ${un(d, ctx.unit)}. Welche Strecke ist halb so lang, und welche verbindet die beiden Kreise?`,
        `r = ${un(d, ctx.unit)} : 2 = ${un(d / 2, ctx.unit)}; h = ${un(len, ctx.unit)} (Abstand der Kreisflächen)`,
        [W("Radius", "Halber Durchmesser.", [`r = ${un(d, ctx.unit)} : 2 = ${un(d / 2, ctx.unit)}`]), W("Höhe", "Abstand der beiden Kreisflächen, hier die Länge.", [`h = ${un(len, ctx.unit)}`])])],
    };
  }
  // Stufe 3: Alltagsgegenstände oder schiefer Zylinder
  if (chance(rng, 0.55)) {
    const yes = [
      "Konservendose", "Teelicht", "Münze", "Litfaßsäule", "Rundballen Heu", "Stumpenkerze", "runder Bierdeckel", "halbierter Baumstamm als Bank",
      "Tortenstück aus einer runden Torte", "Käseecke aus einem runden Laib",
    ];
    const no: [string, string][] = [
      ["Eistüte", "Eine Eistüte läuft spitz zu – das ist ein Kegel."],
      ["Tennisball", "Ein Ball ist eine Kugel."],
      ["Schuhkarton", "Ein Schuhkarton ist ein Quader."],
      ["sechseckiger Bleistift", "Ein sechseckiger Bleistift ist ein Prisma: Seine Grundfläche ist ein Sechseck, kein Kreis."],
      ["Milchtüte", "Eine Milchtüte ist (ungefähr) ein Quader."],
      ["Trichter", "Ein Trichter läuft spitz zu – das ist ein Kegel."],
      ["dreieckige Schokoladenpackung", "Die Packung ist ein Prisma mit dreieckiger Grundfläche."],
      ["Zeltdach mit vier Ecken", "Das ist eine Pyramide."],
      ["Würfelzucker", "Das ist ein Würfel."],
    ];
    const ys = shuffle(rng, yes).slice(0, randInt(rng, 2, 3));
    const ns = shuffle(rng, no).slice(0, 6 - ys.length);
    const items = [
      ...ys.map((o) => ({ option: o, correct: true, message: "Es fehlt noch mindestens ein Gegenstand. Denk auch an Teile eines Zylinders." })),
      ...ns.map(([o, m]) => ({ option: o, correct: false, message: m })),
    ];
    return {
      steps: [st("Welche Gegenstände haben (ungefähr) die Form eines Zylinders oder eines Teils davon? Wähle alle passenden.", [multiWith(rng, items)],
        "Ein Zylinder hat zwei gleich große, parallele Kreisflächen. Ein Teil eines Zylinders entsteht, wenn man ihn senkrecht durchschneidet.",
        `Zylinder bzw. Teil eines Zylinders: ${ys.join(", ")}.`,
        [W("Merkmal", "Zwei gleiche, parallele Kreisflächen (bzw. Kreisteile) und ein gebogener Mantel."), W("Auswahl", `Passend: ${ys.join(", ")}.`)])],
    };
  }
  const trueS = [
    "Grund- und Deckfläche sind gleich große Kreise.",
    "Grund- und Deckfläche liegen parallel zueinander.",
    "Die Höhe ist kürzer als die schräge Seitenlinie des Mantels.",
    "Ein zur Seite verschobener Stapel gleicher Münzen hat die Form eines schiefen Zylinders.",
    "Die Höhe ist der senkrechte Abstand von Grund- und Deckfläche.",
  ];
  const falseS: [string, string][] = [
    ["Die Deckfläche ist kleiner als die Grundfläche.", "Beim schiefen Zylinder sind beide Kreise gleich groß – er ist nur verschoben."],
    ["Die Höhe ist die Länge der schrägen Seitenlinie.", "Die Höhe wird immer senkrecht gemessen. Die schräge Seitenlinie ist länger."],
    ["Der abgewickelte Mantel ist ein Rechteck.", "Das gilt nur beim geraden Zylinder. Beim schiefen Zylinder hat der abgewickelte Mantel gebogene Ränder."],
    ["Die Grund- und Deckfläche stehen senkrecht aufeinander.", "Grund- und Deckfläche liegen parallel übereinander, nicht senkrecht."],
    ["Die Seitenlinien des Mantels stehen senkrecht auf der Grundfläche.", "Das ist beim geraden Zylinder so. Beim schiefen stehen sie schräg."],
  ];
  const ts = shuffle(rng, trueS).slice(0, randInt(rng, 2, 3));
  const fs = shuffle(rng, falseS).slice(0, 5 - ts.length);
  const items = [...ts.map((o) => ({ option: o, correct: true, message: "Es fehlt noch mindestens eine passende Aussage." })), ...fs.map(([o, m]) => ({ option: o, correct: false, message: m }))];
  return {
    steps: [st("Welche Aussagen über einen schiefen Zylinder stimmen? Wähle alle passenden.", [schiefCylFig(2, 5, 2.5), multiWith(rng, items)],
      "Beim seitlichen Verschieben bleiben die beiden Kreise gleich groß und parallel. Welche Aussagen bleiben dann wahr?",
      `Richtig: ${ts.join(" ")}`,
      [W("Verschieben", "Beim Verschieben bleiben die Kreise gleich groß und parallel."), W("Höhe", "Die Höhe wird senkrecht gemessen, die Seitenlinie ist schräg und länger.")])],
  };
}

/** schiefer Zylinder (Kästchen): Grundkreis unten, Deckkreis um `off` nach rechts verschoben; Hilfslinie h senkrecht */
function schiefCylItems(R: number, H: number, off: number, labels: { r?: string; h?: string; k?: string } = {}): FigureItem[] {
  const ry = R * 0.35;
  const top: Pt = [off, -H];
  const items: FigureItem[] = [
    { k: "polygon", points: [...ellipsePts([0, 0], R, ry, 0, 180), ...ellipsePts(top, R, ry, 180, 0)], fill: true, color: "muted" },
    ...polyline(ellipsePts([0, 0], R, ry, 0, 180, 18)),
    ...polyline(ellipsePts([0, 0], R, ry, 180, 360, 10), { dashed: true }),
    { k: "polygon", points: ellipsePts(top, R, ry, 0, 360, 40) },
    { k: "segment", from: [-R, 0], to: [off - R, -H] },
    { k: "segment", from: [R, 0], to: [off + R, -H] },
    { k: "segment", from: [0, 0], to: [off, 0], dashed: true, color: "muted" },
    { k: "segment", from: top, to: [off, 0], dashed: true, color: "coral" },
    { k: "right-angle", at: [off, 0], a: top, b: [0, 0] },
    { k: "point", at: top },
  ];
  if (labels.h) items.push({ k: "text", at: rp([off + 0.6, -H / 2]), text: labels.h });
  if (labels.r) items.push({ k: "segment", from: [0, 0], to: [-R, 0], dashed: true }, { k: "point", at: [0, 0] }, { k: "text", at: rp([-R / 2, 0.6]), text: labels.r });
  if (labels.k) items.push(sideText([-R, 0], [off - R, -H], [off, -H / 2], labels.k, 0.7));
  return items;
}
const schiefCylFig = (R: number, H: number, off: number, labels: { r?: string; h?: string; k?: string } = {}) => figure(schiefCylItems(R, H, off, labels));

// zylinder-netz ------------------------------------------------------------------------------------------------------

/** Bildkarten in ein gemeinsames, gleich großes Feld setzen (Netz jeweils mittig): wirklich gleicher Maßstab, Namen auf einer Höhe */
function sameFrame(cards: Content[]): Content[] {
  const figs = cards.filter((c): c is Extract<Content, { t: "figure" }> => c.t === "figure");
  if (figs.length !== cards.length) return cards;
  const W = Math.max(...figs.map((f) => f.width)), H = Math.max(...figs.map((f) => f.height));
  return figs.map((f) => {
    const dx = (W - f.width) / 2, dy = (H - f.height) / 2;
    return { ...f, width: W, height: H, items: f.items.map((it) => mapItem(it, (q) => [q[0] + dx, q[1] + dy])) };
  });
}
/** Auswahl mit Bildkarten im gemeinsamen Feld; zählt wie die Auswahl mit den früheren Karten (Kärtchen kennen kein keyAs) */
function framedChoice<T extends Extract<Content, { t: "choice" }>>(node: T): T {
  return node.cards ? { ...node, cards: sameFrame(node.cards), keyAs: [node] } : node;
}

type NetFault = "ok" | "short" | "wide" | "big" | "small" | "same";
const NET_MSG: Record<Exclude<NetFault, "ok">, string> = {
  short: "Das Rechteck ist zu schmal: Es muss einmal ganz um den Kreis reichen – so lang wie der Kreisumfang.",
  wide: "Das Rechteck ist zu breit: Es wäre länger als der Kreisumfang.",
  big: "Die Kreise sind zu groß: Ihr Umfang passt nicht zur Rechteckbreite.",
  small: "Die Kreise sind zu klein: Ihr Umfang ist kürzer als das Rechteck.",
  same: "Beide Kreise liegen an derselben Seite des Rechtecks – beim Falten fehlt dann unten die Grundfläche.",
};

function zylNetz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const r = pick(rng, [1, 1.5, 2]), h = randInt(rng, 3, 7);
    const s = scaleFor(Math.max(2 * PI * r * 1.35, h + 4 * r), 10);
    const faults = shuffle(rng, ["short", "wide", "big", "small", "same"] as NetFault[]).slice(0, 2);
    const kinds: NetFault[] = shuffle(rng, ["ok", ...faults] as NetFault[]);
    let okOpts: Parameters<typeof cylNetItems>[2] = { s };
    const cards = kinds.map((k) => {
      const o = { s, topAt: 0.15 + rng() * 0.7, bottomAt: 0.15 + rng() * 0.7 } as Parameters<typeof cylNetItems>[2];
      if (k === "ok") okOpts = o;
      if (k === "short") o.width = PI * r * pick(rng, [1, 1.2]);
      if (k === "wide") o.width = 2 * PI * r * 1.35;
      if (k === "big") o.rc = r * 1.6;
      if (k === "small") o.rc = r * 0.55;
      if (k === "same") o.sameSide = true;
      return card(cylNetItems(r, h, o));
    });
    const names = ["A", "B", "C"];
    const unit = pick(rng, ["cm", "dm"]);
    return {
      intro: [text(`Ein Zylinder hat den Radius ${un(r, unit)} und die Höhe ${un(h, unit)}.`), keyless(text("Die Netze sind im gleichen Maßstab gezeichnet."))],
      steps: [st("Welches Netz gehört zu diesem Zylinder?", [framedChoice({
        t: "choice", options: names, answer: [kinds.indexOf("ok")], cards,
        mistakes: kinds.flatMap((k, i) => (k === "ok" ? [] : [{ option: i, message: NET_MSG[k] }])),
      })],
        `Der Kreis hat den Radius ${un(r, unit)}. Wie lang muss die Rechteckbreite sein, wenn sie einmal ganz herumreicht?`,
        `Passend ist Netz ${names[kinds.indexOf("ok")]}: zwei gleiche Kreise an gegenüberliegenden Seiten, Rechteckbreite = Kreisumfang.`,
        [W("Kreise", "Zwei gleich große Kreise, einer oben, einer unten am Rechteck."), { ...W("Rechteck", `Die Breite ist so lang wie der Kreisumfang: 2 · π · ${un(r, unit)} ≈ ${rf(2 * PI * r, 1)} ${unit}, gut dreimal der Durchmesser ${un(2 * r, unit)}.`), show: [keyless(figure(cylNetItems(r, h, { ...okOpts, labels: { r: `r = ${un(r, unit)}`, w: `≈ ${rf(2 * PI * r, 1)} ${unit}`, h: `h = ${un(h, unit)}` } }), 0.5))] }])],
    };
  }
  const ctx = pick(rng, [
    { key: "tomaten", what: "Eine Tomatendose", d: [7.3, 7.5, 8.4, 9.9, 10], h: [8, 10.5, 11, 11.8] },
    { key: "katzenfutter", what: "Eine Katzenfutterdose", d: [6.5, 7.3, 8.5], h: [3.5, 4, 4.5] },
    { key: "chips", what: "Eine Chipsdose", d: [7.5, 7.8, 8], h: [19, 21, 23.5] },
    { key: "kaffee", what: "Eine Kaffeedose", d: [10, 10.5, 11, 12], h: [13, 14, 15.5] },
    { key: "farbe", what: "Ein Farbeimer", d: [16.5, 18, 21, 23], h: [17, 19, 22, 24] },
    { key: "kerze", what: "Ein Kerzenglas", d: [7, 8, 9.5], h: [8, 10, 12] },
    { key: "papprolle", what: "Eine Versandrolle", d: [6, 7.5, 8, 10], h: [30, 45, 60] },
  ]);
  const d = pick(rng, ctx.d), h = pick(rng, ctx.h), r = d / 2;
  if (level === 2) {
    const giveR = chance(rng, 0.5);
    const b = 2 * PI * r;
    const s = scaleFor(Math.max(b, h + 2 * d), 11);
    const fig = cylNetFig(r, h, { s, labels: giveR ? { r: `r = ${un(r, "cm")}`, w: "b = ?", h: `h = ${un(h, "cm")}` } : { d: `d = ${un(d, "cm")}`, w: "b = ?", h: `h = ${un(h, "cm")}` } });
    const figL = cylNetFig(r, h, { s, labels: giveR ? { r: `r = ${un(r, "cm")}`, w: "b = u", h: `h = ${un(h, "cm")}` } : { d: `d = ${un(d, "cm")}`, w: "b = u", h: `h = ${un(h, "cm")}` } });
    return {
      context: ctx.key,
      intro: [text(`${ctx.what} hat ${giveR ? `den Radius ${un(r, "cm")}` : `den Durchmesser ${un(d, "cm")}`}. Das Etikett reicht genau einmal herum.`)],
      steps: [st(`Wie lang ist das Etikett (Rechteckbreite b)? ${R(1)}`, [fig, text("b = ", rgap(b, 1, "cm", [
        mis(PI * r, "Das ist nur der halbe Umfang. Der Umfang ist $2 \\cdot \\pi \\cdot r$.", `$\\pi \\cdot r = \\pi \\cdot ${nf(r)}$ reicht nur halb um die Dose.`),
        mis(d, "Das ist der Durchmesser. Das Etikett geht einmal ganz herum: Umfang = $\\pi \\cdot d$.", "Das Etikett ist so lang wie der Kreisumfang, nicht wie der Durchmesser."),
        mis(PI * r * r, "Das ist die Kreisfläche. Gesucht ist der Umfang.", "$\\pi \\cdot r^2$ ist eine Fläche. Das Etikett ist so lang wie der Rand des Kreises."),
        mis(2 * PI * d, "Setze den Radius ein, nicht den Durchmesser – oder rechne $\\pi \\cdot d$.", `Mit $2 \\cdot \\pi \\cdot ${nf(d)}$ hast du den Durchmesser als Radius genommen.`),
        piRemark(2 * 3.14 * r),
      ]))],
        `Das Etikett reicht einmal herum. Welche Länge des Kreises mit ${giveR ? `r = ${un(r, "cm")}` : `d = ${un(d, "cm")}`} ist genauso lang?`,
        `b = 2 · π · ${un(r, "cm")} = π · ${un(d, "cm")} ≈ ${rf(b, 1)} cm`,
        [W("Idee", "Die Rechteckbreite ist so lang wie der Kreisumfang."), { title: "Rechnen", text: "", calc: [`b = 2 · π · r = 2 · π · ${un(r, "cm")} ≈ ${rf(b, 1)} cm`], show: [figL] }])],
    };
  }
  // Stufe 3: Netz prüfen und korrigieren bzw. Radius aus der Rechteckbreite
  const unit = "cm";
  if (chance(rng, 0.6)) {
    const rr = pick(rng, [2, 2.5, 3, 3.5, 4, 4.5, 5]), hh = randInt(rng, 4, 12);
    const bOk = 2 * PI * rr;
    const kind = pick(rng, ["ok", "ok", "halb", "drei", "doppelt"] as const);
    const shown = kind === "ok" ? roundTo(bOk, 1) : kind === "halb" ? roundTo(PI * rr, 1) : kind === "drei" ? 6 * rr : roundTo(4 * PI * rr, 1);
    const verdict = Math.abs(shown - bOk) < 0.06 ? 0 : shown < bOk ? 1 : 2;
    const s = scaleFor(Math.max(bOk, shown, hh + 4 * rr), 11);
    const fig = cylNetFig(rr, hh, { s, width: shown, labels: { r: `r = ${un(rr, unit)}`, w: `${un(shown, unit)}`, h: `h = ${un(hh, unit)}` } });
    const opts = ["passt genau", "ist zu schmal", "ist zu breit"];
    const whyWrong = kind === "drei" ? "Mit π ≈ 3 wird das Rechteck ein Stück zu kurz." : kind === "halb" ? "Die Breite ist nur π · r – der halbe Umfang." : kind === "doppelt" ? "Die Breite ist 4 · π · r – doppelt so lang wie der Umfang." : "";
    return {
      intro: [text(`Ein Netz für einen Zylinder mit r = ${un(rr, unit)} und h = ${un(hh, unit)} ist gezeichnet. Das Rechteck ist ${un(shown, unit)} breit.`), fig],
      steps: [
        // Schritt 2 (Korrektur) nur, wenn das Netz nicht passt – sonst stünde die Lösung schon im Text
        { ...st("Passt die Rechteckbreite zum Kreisumfang?", [text("Das Rechteck ", sel(opts, verdict, opts.map((_, i) => i).filter((i) => i !== verdict).map((i) => ({ option: i, message: i === 0 ? "Vergleiche mit dem Kreisumfang $2 \\cdot \\pi \\cdot r$." : i === 1 ? "Rechne den Kreisumfang aus und vergleiche." : "Rechne den Kreisumfang aus und vergleiche." }))), ".")],
          `Der Radius ist ${un(rr, unit)}. Wie lang wäre der Kreisumfang, und wie viel davon zeigt das Rechteck mit ${un(shown, unit)}?`,
          `u = 2 · π · ${un(rr, unit)} ≈ ${rf(bOk, 1)} ${unit}; das Rechteck ist ${un(shown, unit)} breit: ${opts[verdict]}.${whyWrong ? " " + whyWrong : ""}`,
          [W("Umfang", "Die Breite muss dem Kreisumfang entsprechen.", [`u = 2 · π · ${un(rr, unit)} ≈ ${rf(bOk, 1)} ${unit}`]), W("Vergleich", `${un(shown, unit)} gegenüber ${rf(bOk, 1)} ${unit}: ${opts[verdict]}.`)]), hintRetry: `Rechne 2 · π · ${un(rr, unit)}. Ist das Ergebnis größer oder kleiner als die Breite ${un(shown, unit)}?` },
        ...(verdict === 0 ? [] : [st(`Wie breit muss das Rechteck sein? ${R(1)}`, [text("b = ", rgap(bOk, 1, unit, [mis(PI * rr, "Das ist nur der halbe Umfang. Der Umfang ist $2 \\cdot \\pi \\cdot r$."), mis(PI * rr * rr, "Das ist die Kreisfläche, gesucht ist der Umfang."), piRemark(2 * 3.14 * rr)]))],
          `Beim Umfang mit r = ${un(rr, unit)} kommt 2 · π · r ins Spiel. Wie breit muss das Rechteck dann sein?`,
          `b = 2 · π · ${un(rr, unit)} ≈ ${rf(bOk, 1)} ${unit}`,
          [W("Formel", "b = u = 2 · π · r"), W("Rechnen", "", [`2 · π · ${un(rr, unit)} ≈ ${rf(bOk, 1)} ${unit}`])])]),
      ],
    };
  }
  const bb = pick(rng, [15, 18, 20, 21, 24, 25, 28, 30, 31.4, 36, 40, 42]), hh = randInt(rng, 6, Math.min(15, Math.floor(bb) - 3));
  const rr = bb / (2 * PI);
  const s = scaleFor(Math.max(bb, hh + 4 * rr), 11);
  const fig = cylNetFig(rr, hh, { s, labels: { w: `${un(bb, unit)}`, h: `h = ${un(hh, unit)}`, r: "r = ?" } });
  return {
    intro: [text(`Aus einem Rechteck ${un(bb, unit)} × ${un(hh, unit)} soll der Mantel eines Zylinders werden. Die ${un(bb, unit)} lange Seite wird herumgebogen.`)],
    steps: [st(`Welchen Radius müssen Grund- und Deckfläche haben? ${R(2)}`, [fig, text("r = ", rgap(rr, 2, unit, [
      mis(bb / PI, "Das ist der Durchmesser. Teile noch durch 2.", `${un(bb, unit)} : π ist der Durchmesser, weil u = π · d.`),
      mis(bb / 2, "Die Breite ist der Umfang $2 \\cdot \\pi \\cdot r$ – teile durch $2 \\cdot \\pi$.", "Der Umfang ist nicht $2 \\cdot r$, sondern $2 \\cdot \\pi \\cdot r$."),
      mis(Math.sqrt(bb / PI), "Die Breite ist ein Umfang, keine Fläche: u = 2 · π · r nach r umstellen.", "Hier brauchst du keine Wurzel: Umfang und Radius hängen linear zusammen."),
    ]))],
      `Die ${un(bb, unit)} lange Seite wird herumgebogen. Welcher Kreis mit welchem Radius hat diesen Umfang?`,
      `r = ${un(bb, unit)} : (2 · π) ≈ ${rf(rr, 2)} ${unit}`,
      [W("Ansatz", "Breite = Umfang.", [`2 · π · r = ${un(bb, unit)}`]), W("Umstellen", "", [`r = ${un(bb, unit)} : (2 · π) ≈ ${rf(rr, 2)} ${unit}`])])],
  };
}

// zylinder-mantel ----------------------------------------------------------------------------------------------------

function zylMantel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { r, h, unit } = retry(
      () => ({ r: pick(rng, [2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9]), h: randInt(rng, 3, 20), unit: pick(rng, UNITS) as LU }),
      (v) => sameRounded(roundTo(2 * PI * v.r, 2) * v.h, 2 * PI * v.r * v.h, 1),
    );
    const u = 2 * PI * r, M = u * h;
    return {
      steps: [{ ...st(`Berechne zuerst den Umfang der Grundfläche, dann den Mantel. Runde den Umfang auf Hundertstel, den Mantel auf Zehntel.`,
        [cylinderFig(r, h, { labels: { r: `r = ${un(r, unit)}`, h: `h = ${un(h, unit)}` }, show: ["r"] }),
          text("u = 2 · π · r = ", rgap(u, 2, unit, [mis(PI * r, "Der Umfang ist $2 \\cdot \\pi \\cdot r$ – du hast nur $\\pi \\cdot r$ gerechnet.", "$\\pi \\cdot r$ ist der halbe Umfang."), mis(PI * r * r, "Das ist die Kreisfläche. Gesucht ist der Umfang.", "$\\pi \\cdot r^2$ ist eine Fläche, der Umfang eine Länge."), mis(2 * r, "Der Umfang ist $2 \\cdot \\pi \\cdot r$, das $\\pi$ fehlt.", "Ohne $\\pi$ rechnest du nur den doppelten Radius – der Umfang braucht den Kreis."), piRemark(2 * 3.14 * r)])),
          text("M = u · h = ", rgap(M, 1, q2(unit), [mis(PI * r * h, "Nimm den ganzen Umfang $2 \\cdot \\pi \\cdot r$ mal $h$.", "Abgewickelt ist der Mantel ein Rechteck: Umfang mal Höhe."), mis(u + h, "Der Mantel ist ein Rechteck: Umfang mal Höhe, nicht plus.", "Umfang und Höhe sind die Seiten des abgewickelten Rechtecks – Flächen entstehen durch Malnehmen."), mis(PI * r * r * h, "Das ist das Volumen. Der Mantel ist u · h.", "Das Volumen ist Grundfläche mal Höhe; der Mantel ist Umfang mal Höhe."), piRemark(2 * 3.14 * r * h)]))],
        `Abgewickelt ist der Mantel ein Rechteck. Welche Seite ist ${un(h, unit)} lang, welche kommt vom Kreis mit r = ${un(r, unit)}?`,
        `u = 2 · π · ${un(r, unit)} ≈ ${rf(u, 2)} ${unit}; M = ${rf(u, 2)} ${unit} · ${un(h, unit)} ≈ ${rf(M, 1)} ${q2(unit)}`,
        [W("Umfang", "", [`u = 2 · π · ${un(r, unit)} ≈ ${rf(u, 2)} ${unit}`]), W("Mantel", "Rechteck: Umfang mal Höhe.", [`M = ${rf(u, 2)} ${unit} · ${un(h, unit)} ≈ ${rf(M, 1)} ${q2(unit)}`])]), hintRetry: `Rechne zuerst den Umfang: 2 · π · ${un(r, unit)} ≈ ${rf(u, 2)} ${unit}.` }],
    };
  }
  if (level === 2) {
    // Durchmesser und Höhe in verschiedenen Einheiten
    const variant = pick(rng, [
      { dU: "cm", hU: "dm", f: 10, target: "cm" },
      { dU: "mm", hU: "cm", f: 1, target: "cm", dF: 0.1 },
      { dU: "cm", hU: "m", f: 100, target: "cm" },
      { dU: "dm", hU: "m", f: 10, target: "dm" },
    ]);
    const dVal = variant.dU === "mm" ? pick(rng, [30, 40, 50, 60, 64, 75, 80, 90]) : variant.dU === "dm" ? pick(rng, [3, 4, 5, 6, 8, 12]) : pick(rng, [6, 8, 10, 12, 14, 15, 20, 24, 30]);
    const hVal = variant.hU === "m" ? pick(rng, [0.8, 1.2, 1.5, 2, 2.5, 0.6]) : variant.hU === "dm" ? pick(rng, [1.2, 1.5, 2, 2.4, 3, 4.5]) : pick(rng, [8, 10, 12, 15, 18, 25]);
    const d = dVal * (variant.dF ?? 1), h = hVal * variant.f;
    const r = d / 2;
    const M = 2 * PI * r * h;
    const tU = q2(variant.target);
    return {
      steps: [{ ...st(`Ein Zylinder hat den Durchmesser ${un(dVal, variant.dU)} und die Höhe ${un(hVal, variant.hU)}. Berechne die Mantelfläche in ${tU}. ${R(1)}`,
        [cylinderFig(r, h, { labels: { d: `d = ${un(dVal, variant.dU)}`, h: `h = ${un(hVal, variant.hU)}` } }), text("M = ", rgap(M, 1, tU, [
          mis(2 * PI * d * h, "Du hast den Durchmesser als Radius eingesetzt. Halbiere zuerst.", `d = ${un(d, variant.target)} – der Radius ist die Hälfte.`),
          mis(PI * r * h, "Der Umfang ist $2 \\cdot \\pi \\cdot r = \\pi \\cdot d$, nicht $\\pi \\cdot r$."),
          mis(variant.dF ? PI * dVal * h : PI * d * hVal, "Rechne erst alle Längen in dieselbe Einheit um.", variant.dF ? `Der Durchmesser ${un(dVal, variant.dU)} ist in ${variant.target} umgerechnet ${un(d, variant.target)}.` : `Die Höhe ${un(hVal, variant.hU)} ist in ${variant.target} umgerechnet ${un(h, variant.target)}.`),
          piRemark(3.14 * d * h),
        ]))],
        `Durchmesser und Höhe stehen in verschiedenen Einheiten: ${un(dVal, variant.dU)} und ${un(hVal, variant.hU)}. Was rechnest du zuerst um?`,
        `h = ${un(hVal, variant.hU)} = ${un(h, variant.target)}${variant.dF ? `, d = ${un(dVal, variant.dU)} = ${un(d, variant.target)}` : ""}; M = π · ${un(d, variant.target)} · ${un(h, variant.target)} ≈ ${rf(M, 1)} ${tU}`,
        [W("Einheiten", "Beide Längen in derselben Einheit.", [`h = ${un(h, variant.target)}`, `d = ${un(d, variant.target)}, r = ${un(r, variant.target)}`]), W("Mantel", "", [`M = 2 · π · ${un(r, variant.target)} · ${un(h, variant.target)} ≈ ${rf(M, 1)} ${tU}`])]), hintRetry: `Bringe beide Längen auf ${variant.target}: d = ${un(d, variant.target)}, h = ${un(h, variant.target)}. Welche Formel setzt du dann ein?` }],
    };
  }
  // Stufe 3: Umfang und Höhe gegeben (Werbesäule), Anzahl der Plakate
  const ctx = pick(rng, [
    { key: "litfass", what: "Eine Litfaßsäule", u: [3.5, 3.8, 4, 4.2, 4.4], h: [2.5, 2.8, 3, 3.2], job: "Die Werbefläche soll ganz mit Plakaten beklebt werden (Überlappen erlaubt).", piece: "Ein Plakat bedeckt", plural: "Plakate", area: [1, 1.2, 1.5] },
    { key: "saeule", what: "Eine Säule im Schulfoyer", u: [1.6, 1.8, 2, 2.2, 2.5], h: [2.8, 3, 3.2, 3.5], job: "Sie soll ganz mit Folie beklebt werden.", piece: "Ein Folienbogen bedeckt", plural: "Folienbögen", area: [0.5, 0.6, 0.8] },
    { key: "baum", what: "Ein Baumstamm im Park", u: [1.2, 1.5, 1.8, 2.1], h: [1.5, 2, 2.2], job: "Der untere Teil wird zum Schutz ganz mit Jutematten umwickelt.", piece: "Eine Matte bedeckt", plural: "Matten", area: [0.4, 0.5, 0.75] },
    { key: "silo", what: "Ein Futtersilo", u: [9, 10.5, 12, 13.5], h: [6, 7.5, 8, 9], job: "Die Außenwand bekommt neue Blechplatten.", piece: "Eine Platte bedeckt", plural: "Platten", area: [2, 2.5, 3] },
    { key: "tonne", what: "Eine Regentonne", u: [2, 2.2, 2.4], h: [0.9, 1, 1.1], job: "Die Außenwand wird gestrichen.", piece: "Eine Dose Farbe reicht für", plural: "Dosen", area: [0.8, 1, 1.25] },
    { key: "wasserturm", what: "Ein kleiner Wasserturm", u: [12, 14, 15.5, 16], h: [10, 12, 14], job: "Der Turmschaft wird für Arbeiten ganz mit Netzen verhängt.", piece: "Ein Netz bedeckt", plural: "Netze", area: [8, 10, 12] },
  ]);
  const u0 = pick(rng, ctx.u), h = pick(rng, ctx.h), A = pick(rng, ctx.area);
  const M = u0 * h;
  const n = Math.ceil(clean(M / A));
  // Quotient exakt (1,8) mit „=“, sonst „≈“; ganzzahlig ohne Pfeil; Aufrunden in derselben Zeile
  const q = M / A, qr = roundTo(q, 2), rel = Math.abs(qr - q) < 1e-9 ? "=" : "≈";
  const div = `${un(M, "m²")} : ${un(A, "m²")} ${rel} ${nf(qr)}${Number.isInteger(clean(q)) ? "" : ` → ${n}`} ${ctx.plural}`;
  return {
    context: ctx.key,
    intro: [text(`${ctx.what} hat den Umfang ${un(u0, "m")} und ist ${un(h, "m")} hoch. ${ctx.job} ${ctx.piece} ${un(A, "m²")}.`), mantelPic(u0, h)],
    steps: [{ ...st(`Berechne die Mantelfläche und die Anzahl der ${ctx.plural}, die man mindestens braucht.`,
      [text("M = ", ngap(M, "m²", [mis(roundTo(2 * PI * u0 * h, 2), "Der Umfang ist schon gegeben – du brauchst kein 2 · π mehr.", "Die Formel $M = 2 \\cdot \\pi \\cdot r \\cdot h$ ist Umfang mal Höhe. Der Umfang steht schon da."), mis(u0 + h, "Mantel = Umfang mal Höhe.")])),
        text("Anzahl: ", ngap(n, undefined, [mis(Math.floor(clean(M / A)), "Dann bleibt noch ein Stück frei. Runde auf.", "Bei „mindestens so viele, dass es reicht“ wird immer aufgerundet.")]), ` ${ctx.plural}`)],
      `Der Mantel hat die Breite ${un(u0, "m")} und die Höhe ${un(h, "m")}. Wie groß ist diese Fläche, bevor du sie durch ${un(A, "m²")} teilst?`,
      `M = ${un(u0, "m")} · ${un(h, "m")} = ${un(M, "m²")}; ${div}`,
      [W("Mantel", "Umfang mal Höhe.", [`M = ${un(u0, "m")} · ${un(h, "m")} = ${un(M, "m²")}`]), W("Anzahl", "Teilen und aufrunden.", [div])]), hintRetry: `Rechne zuerst den Mantel: ${un(u0, "m")} · ${un(h, "m")}. Die Fläche in m² brauchst du dann für die Anzahl.` }],
  };
}

/** Zylinder und daneben der abgewickelte Mantel (Rechteck: Breite = Umfang), maßstäblich; nur Anzeige */
function mantelPic(u0: number, h: number): Content {
  // Höhe als Maßlinie links neben der Tonne (nicht auf der Umrisslinie): Lage aus der Anordnung nebeneinander
  // (Tonne links, Abstand gap, Reihe mittig um x = 0)
  const r = clean(u0 / (2 * PI)), gap = clean(u0 * 0.45), xL = -(2 * r + gap + u0) / 2 - Math.max(0.12, r * 0.35);
  return keyless<Solid3Content>({ t: "solid3d", spread: gap, dims: [{ from: [xL, 0, 0], to: [xL, 0, h], text: un(h, "m"), side: [-1, 0, 0] }], parts: [
    { shape: "cylinder", r, h, color: "accent" },
    { shape: "net", color: "accent", name: "Mantel abgewickelt", faces: [{ pts: [[0, 0], [u0, 0], [u0, h], [0, h]] }], upright: true,
      edgeLabels: [{ face: 0, edge: 0, text: `${un(u0, "m")} (Umfang)`, color: "coral" }, { face: 0, edge: 1, text: `${un(h, "m")} (Höhe)`, color: "gold" }] },
  ], view: { az: 0, el: 14 } });
}

// zylinder-oberflaeche -----------------------------------------------------------------------------------------------

function oMistakes(G: number, M: number, r: number, h: number): Mistake[] {
  return [
    mis(G + M, "Es gibt zwei Kreisflächen: Grund- und Deckfläche.", "Die Oberfläche besteht aus Grundfläche, Deckfläche und Mantel – du hast nur einen Kreis gezählt."),
    mis(2 * G, "Der Mantel gehört auch zur Oberfläche.", "Grund- und Deckfläche sind nur die beiden Kreise – dazu kommt der Mantel."),
    mis(2 * (G + M), "Der Mantel kommt nur einmal vor: O = 2 · G + M.", "Der Mantel umschließt den Zylinder einmal, die Kreise gibt es zweimal."),
    mis(2 * PI * r * r + PI * r * h, "Der Mantel ist $2 \\cdot \\pi \\cdot r \\cdot h$ – das 2 fehlt.", "Abgewickelt ist der Mantel ein Rechteck der Breite $2 \\cdot \\pi \\cdot r$ und der Höhe $h$."),
  ];
}

function zylOberflaeche(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS) as LU;
  if (level === 1) {
    const { r, h } = retry(
      () => ({ r: pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8]), h: randInt(rng, 2, 15) }),
      (v) => sameRounded(2 * roundTo(PI * v.r * v.r, 2) + roundTo(2 * PI * v.r * v.h, 2), 2 * PI * v.r * v.r + 2 * PI * v.r * v.h, 1),
    );
    const G = PI * r * r, M = 2 * PI * r * h, O = 2 * G + M;
    return {
      steps: [{ ...st(`Berechne Grundfläche, Mantel und Oberfläche. Runde G und M auf Hundertstel, O auf Zehntel.`,
        [cylinderFig(r, h, { labels: { r: `r = ${un(r, unit)}`, h: `h = ${un(h, unit)}` }, show: ["r"] }),
          text(`${TEX.G} = `, rgap(G, 2, q2(unit), [mis(2 * PI * r, "Das ist der Umfang. Die Kreisfläche ist $\\pi \\cdot r^2$.", "$2 \\cdot \\pi \\cdot r$ ist eine Länge (Umfang), keine Fläche."), mis(PI * 2 * r, "$r^2$ heißt $r \\cdot r$, nicht $r \\cdot 2$.", `$r^2 = ${nf(r)} \\cdot ${nf(r)}$, nicht $${nf(r)} \\cdot 2$.`), mis(PI * sq(2 * r), "Setze den Radius ein, nicht den Durchmesser.", "Im Quadrat steht der Radius: $r^2 = r \\cdot r$ – der Durchmesser ist doppelt so groß."), piRemark(3.14 * r * r)])),
          text(`${TEX.M} = `, rgapPi(M, 2, q2(unit), [mis(PI * r * h, "Der Umfang ist $2 \\cdot \\pi \\cdot r$ – das 2 fehlt.", "Abgewickelt ist der Mantel so breit wie der ganze Kreisumfang."), mis(PI * r * r * h, "Das ist das Volumen. Der Mantel ist u · h.", "Das Volumen ist Grundfläche mal Höhe; der Mantel ist Umfang mal Höhe.")])),
          text(`${TEX.O} = `, rgapPi(O, 1, q2(unit), oMistakes(G, M, r, h)))],
        `Was setzt du in G = π · r² für r ein, wenn der Radius ${un(r, unit)} beträgt?`,
        `G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}; M = 2 · π · ${un(r, unit)} · ${un(h, unit)} ≈ ${ru(M, 2, q2(unit))}; O ≈ 2 · ${ru(G, 2, q2(unit))} + ${ru(M, 2, q2(unit))} ≈ ${ru(O, 1, q2(unit))}`,
        [W("Grundfläche", "Kreisfläche.", [`G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}`]), W("Mantel", "Umfang mal Höhe.", [`M = 2 · π · ${un(r, unit)} · ${un(h, unit)} ≈ ${ru(M, 2, q2(unit))}`]), W("Oberfläche", "Zwei Kreise plus Mantel.", [`O = 2 · ${ru(G, 2, q2(unit))} + ${ru(M, 2, q2(unit))} ≈ ${ru(O, 1, q2(unit))}`])]), hintRetry: `Rechne zuerst r · r: ${un(r, unit)} · ${un(r, unit)} = ${un(r * r, q2(unit))}. Diese Zahl setzt du in G = π · r² ein.` }],
    };
  }
  if (level === 2) {
    const { r, h } = retry(() => ({ r: pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4, 5]), h: randInt(rng, 3, 12) }),
      (v) => sameRounded(2 * roundTo(PI * v.r * v.r, 2) + roundTo(2 * PI * v.r * v.h, 2), 2 * PI * v.r * v.r + 2 * PI * v.r * v.h, 1));
    const G = PI * r * r, M = 2 * PI * r * h, O = 2 * G + M;
    const giveD = chance(rng, 0.4);
    const s = scaleFor(Math.max(2 * PI * r, h + 4 * r), 11);
    const fig = cylNetFig(r, h, { s, topAt: pick(rng, [0.2, 0.8]), bottomAt: 0.2 + rng() * 0.6, labels: giveD ? { d: `d = ${un(2 * r, unit)}`, h: `${un(h, unit)}` } : { r: `r = ${un(r, unit)}`, h: `${un(h, unit)}` } });
    return {
      steps: [{ ...st(`Das Netz gehört zu einem Zylinder. Berechne seine Oberfläche. ${R(1)}`, [fig, text("O = ", rgapPi(O, 1, q2(unit), [
        ...oMistakes(G, M, r, h),
        ...(giveD ? [mis(2 * PI * sq(2 * r) + 2 * PI * 2 * r * h, "Du hast den Durchmesser als Radius genommen.", `Im Netz steht der Durchmesser ${un(2 * r, unit)}; der Radius ist halb so groß.`)] : []),
      ]))],
        `Im Netz stehen ${giveD ? `d = ${un(2 * r, unit)}` : `r = ${un(r, unit)}`} und h = ${un(h, unit)}. Welche Fläche hat jeder Kreis, welche das Rechteck?`,
        `G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}; M = 2 · π · ${un(r, unit)} · ${un(h, unit)} ≈ ${ru(M, 2, q2(unit))}; O = 2 · G + M ≈ ${ru(O, 1, q2(unit))}`,
        [W("Maße", giveD ? `Radius = halber Durchmesser: r = ${un(r, unit)}.` : `r = ${un(r, unit)}, Rechteckhöhe h = ${un(h, unit)}.`), W("Teile", "", [`G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}`, `M = 2 · π · ${un(r, unit)} · ${un(h, unit)} ≈ ${ru(M, 2, q2(unit))}`]), W("Oberfläche", "", [`O = 2 · G + M ≈ ${rf(O, 1)} ${q2(unit)}`])]), hintRetry: giveD ? `Der Radius ist ${un(2 * r, unit)} : 2 = ${un(r, unit)}. Rechne dann G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}.` : `Rechne zuerst G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}. Dann den Mantel 2 · π · ${un(r, unit)} · ${un(h, unit)}.` }],
    };
  }
  // Stufe 3: offener Zylinder oder Rohr
  if (chance(rng, 0.6)) {
    const ctx = pick(rng, [
      { key: "glas", what: "Ein Trinkglas (oben offen)", unit: "cm", d: [6, 7, 7.5, 8], h: [9, 10, 12, 14], ask: "Wie viel Glasfläche hat es (Boden und Wand, ohne Dicke)?" },
      { key: "topf", what: "Ein Kochtopf ohne Deckel", unit: "cm", d: [16, 18, 20, 24], h: [10, 12, 14, 16], ask: "Wie groß ist seine Innenfläche?" },
      { key: "blumentopf", what: "Ein zylindrischer Blumentopf", unit: "cm", d: [12, 14, 16, 20], h: [11, 13, 15, 18], ask: "Wie viel Fläche wird außen bemalt (Boden und Wand)?" },
      { key: "pool", what: "Ein rundes Aufstellbecken", unit: "m", d: [3, 3.6, 4.5, 5.5], h: [0.9, 1, 1.2, 1.3], ask: "Wie viel Folie braucht man für Boden und Wand?" },
      { key: "stiftebecher", what: "Ein Stiftebecher", unit: "cm", d: [7, 8, 9], h: [10, 11, 12], ask: "Wie viel Filz braucht man, um ihn innen auszukleiden (Boden und Wand)?" },
      { key: "muelleimer", what: "Ein Mülleimer ohne Deckel", unit: "cm", d: [25, 28, 30, 32], h: [35, 40, 45], ask: "Wie viel Blech steckt darin (Boden und Wand)?" },
    ]);
    const dd = ctx.unit === "m" ? 2 : 1;
    const { d, h } = retry(() => ({ d: pick(rng, ctx.d), h: pick(rng, ctx.h) }), (v) => sameRounded(roundTo(PI * sq(v.d / 2), 2) + roundTo(PI * v.d * v.h, 2), PI * sq(v.d / 2) + PI * v.d * v.h, dd));
    const r = d / 2;
    const G = PI * r * r, M = 2 * PI * r * h, O = G + M;
    return {
      context: ctx.key,
      intro: [text(`${ctx.what} hat innen den Durchmesser ${un(d, ctx.unit)} und die Höhe ${un(h, ctx.unit)}.`)],
      steps: [{ ...st(`${ctx.ask} ${R(dd)}`, [cylinderFig(r, h, { labels: { d: `d = ${un(d, ctx.unit)}`, h: `h = ${un(h, ctx.unit)}` } }), text("A = ", rgapPi(O, dd, q2(ctx.unit), [
        mis(2 * G + M, "Oben ist der Zylinder offen – es gibt nur einen Kreis.", "Ohne Deckel fehlt die Deckfläche: nur Boden plus Mantel."),
        mis(M, "Der Boden gehört auch dazu."),
        mis(PI * d * d + 2 * PI * d * h, "Setze den Radius ein, nicht den Durchmesser.", `Der Radius ist ${nf(d)} : 2.`),
        mis(G + PI * r * h, "Der Mantel ist $2 \\cdot \\pi \\cdot r \\cdot h$."),
      ]))],
        `Das Gefäß ist oben offen und hat den Durchmesser ${un(d, ctx.unit)}. Welche der beiden Kreisflächen zählt dann mit?`,
        `G = π · ${sqn(r, ctx.unit)} ≈ ${ru(G, 2, q2(ctx.unit))}; M = 2 · π · ${un(r, ctx.unit)} · ${un(h, ctx.unit)} ≈ ${ru(M, 2, q2(ctx.unit))}; A = G + M ≈ ${ru(O, dd, q2(ctx.unit))}`,
        [W("Flächen", "Nur ein Kreis (Boden) plus Mantel."), W("Rechnen", "", [`G = π · ${sqn(r, ctx.unit)} ≈ ${ru(G, 2, q2(ctx.unit))}`, `M = 2 · π · ${un(r, ctx.unit)} · ${un(h, ctx.unit)} ≈ ${ru(M, 2, q2(ctx.unit))}`, `A = G + M ≈ ${ru(O, dd, q2(ctx.unit))}`])]), hintRetry: `Rechne zuerst G = π · ${sqn(r, ctx.unit)} ≈ ${ru(G, 2, q2(ctx.unit))}. Dann den Mantel 2 · π · ${un(r, ctx.unit)} · ${un(h, ctx.unit)}.` }],
    };
  }
  const ctx = pick(rng, [
    { key: "rohr", what: "Ein Stück Stahlrohr", job: "Innen und außen wird Rostschutz gestrichen.", unit: "cm", D: [10, 12, 16, 20], wall: [0.5, 1, 1.5], L: [100, 120, 150, 200] },
    { key: "kabelrohr", what: "Ein Kunststoffrohr", job: "Innen und außen wird es beschichtet.", unit: "cm", D: [4, 5, 6, 8], wall: [0.5, 0.4], L: [50, 80, 100] },
    { key: "betonring", what: "Ein Betonring für einen Brunnen", job: "Innen und außen wird er abgedichtet.", unit: "m", D: [1, 1.2, 1.5], wall: [0.1, 0.12, 0.15], L: [0.5, 0.75, 1] },
    { key: "papprolle", what: "Eine dicke Papprolle", job: "Innen und außen wird sie mit Papier beklebt.", unit: "cm", D: [8, 10, 12], wall: [0.5, 1], L: [30, 40, 60] },
  ]);
  const dd = ctx.unit === "m" ? 2 : 0;
  const { D, wall, Lh } = retry(() => ({ D: pick(rng, ctx.D), wall: pick(rng, ctx.wall), Lh: pick(rng, ctx.L) }), (v) => {
    const ra = v.D / 2, ri = ra - v.wall;
    return sameRounded(roundTo(2 * PI * ra * v.Lh, 2) + roundTo(2 * PI * ri * v.Lh, 2), 2 * PI * (ra + ri) * v.Lh, dd);
  });
  const Ra = D / 2, Ri = clean(Ra - wall);
  const A = 2 * PI * Ra * Lh + 2 * PI * Ri * Lh;
  return {
    context: ctx.key,
    intro: [text(`${ctx.what} hat außen den Durchmesser ${un(D, ctx.unit)}, die Wand ist ${un(wall, ctx.unit)} dick, die Länge beträgt ${un(Lh, ctx.unit)}. ${ctx.job} Die Ringflächen an den Enden zählen nicht mit.`)],
    steps: [{ ...st(`Wie groß ist die Fläche, die bearbeitet wird? ${R(dd)}`, [text("A = ", rgapPi(A, dd, q2(ctx.unit), [
      mis(2 * 2 * PI * Ra * Lh, "Innen ist der Radius kleiner: Ziehe die Wanddicke ab.", `Der Innenradius ist ${nf(Ra)} − ${nf(wall)}.`),
      mis(2 * PI * Ra * Lh, "Das ist nur die Außenseite. Innen kommt noch dazu."),
      mis(2 * PI * Ra * Lh + 2 * PI * (Ra - 2 * wall) * Lh, "Die Wand ist nur einmal dick: Innenradius = Außenradius − Wanddicke."),
      mis(2 * PI * D * Lh + 2 * PI * (D - 2 * wall) * Lh, "Setze Radien ein, nicht Durchmesser."),
    ]))],
      `Außen ist der Durchmesser ${un(D, ctx.unit)}, die Wand ${un(wall, ctx.unit)} dick. Wie groß ist der Innenradius?`,
      `R = ${un(Ra, ctx.unit)}, r = ${un(Ra, ctx.unit)} − ${un(wall, ctx.unit)} = ${un(Ri, ctx.unit)}; A = 2 · π · ${un(Ra, ctx.unit)} · ${un(Lh, ctx.unit)} + 2 · π · ${un(Ri, ctx.unit)} · ${un(Lh, ctx.unit)} ≈ ${ru(A, dd, q2(ctx.unit))}`,
      [W("Radien", "Außen halber Durchmesser, innen die Wand abziehen.", [`R = ${nf(Ra)} ${ctx.unit}`, `r = ${un(Ra, ctx.unit)} − ${un(wall, ctx.unit)} = ${un(Ri, ctx.unit)}`]), W("Mäntel", "Beide Mäntel addieren.", [`2 · π · ${un(Ra, ctx.unit)} · ${un(Lh, ctx.unit)} + 2 · π · ${un(Ri, ctx.unit)} · ${un(Lh, ctx.unit)} ≈ ${ru(A, dd, q2(ctx.unit))}`])]), hintRetry: `Der Außenradius ist ${un(D, ctx.unit)} : 2 = ${un(Ra, ctx.unit)}. Ziehe die Wand ab: r = ${un(Ri, ctx.unit)}, dann beide Mäntel.` }],
  };
}

// zylinder-oberflaeche-rueckwaerts ---------------------------------------------------------------------------------

function zylORueck(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS) as LU;
  if (level === 1) {
    const r = pick(rng, [1.5, 2, 2.5, 3, 4, 5, 6, 7.5]), h = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12, 4.5, 6.5, 8.5]);
    const Mg = roundTo(2 * PI * r * h, 1);
    const hh = Mg / (2 * PI * r);
    const chain: Content = { t: "math", tex: `M = 2 \\pi r \\cdot h \\quad \\cmd{:}{\\slot{0}}`, slots: [sel(["(2πr)", "(πr²)", "(2πh)", "(2r)"], 0, [{ option: 1, message: "Im Mantel steckt $2 \\cdot \\pi \\cdot r$, nicht $\\pi \\cdot r^2$." }, { option: 2, message: "Gesucht ist h – durch h kann man hier nicht teilen." }, { option: 3, message: "Das π gehört mit in den Nenner." }])] };
    return {
      intro: [text(`Ein Zylinder hat den Radius ${un(r, unit)} und die Mantelfläche ${un(Mg, q2(unit))}.`)],
      steps: [{ ...st(`Wähle den Rechenbefehl, der h allein stellt, und berechne die Höhe. ${R(1)}`, [chain, text("h = ", rgap(hh, 1, unit, [
        mis(Mg / (PI * r), "Teile durch $2 \\cdot \\pi \\cdot r$ – das 2 fehlt.", "Im Mantel steht $2 \\cdot \\pi \\cdot r \\cdot h$, also musst du durch alle drei Faktoren teilen."),
        mis(Mg / (PI * r * r), "Im Mantel steckt $r$, nicht $r^2$.", "$M = 2 \\cdot \\pi \\cdot r \\cdot h$ enthält $r$ nur einmal."),
        mis(Mg / (2 * r), "Das π gehört mit zum Teiler."),
        mis(Mg / 2 / PI * r, "Klammer im Taschenrechner: $M : (2 \\cdot \\pi \\cdot r)$.", "Ohne Klammer rechnet der Taschenrechner erst : 2 : π und dann · r."),
        piRemark(Mg / (2 * 3.14 * r)),
      ]))],
        `Die Mantelfläche ist ${un(Mg, q2(unit))}, der Radius ${un(r, unit)}. Welche Faktoren stehen in der Formel neben h?`,
        `h = ${un(Mg, q2(unit))} : (2 · π · ${un(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`,
        [W("Umstellen", "Durch $2 \\cdot \\pi \\cdot r$ teilen.", ["h = M : (2 · π · r)"]), W("Rechnen", "", [`h = ${un(Mg, q2(unit))} : (2 · π · ${un(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`])]), hintRetry: `Rechne zuerst 2 · π · ${un(r, unit)} ≈ ${rf(2 * PI * r, 2)} ${unit}.` }],
    };
  }
  if (level === 2) {
    const { r, Og } = retry(() => {
      const r0 = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7]), h0 = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 4.5, 7.5, 8.5]);
      return { r: r0, h: h0, Og: roundTo(2 * PI * r0 * r0 + 2 * PI * r0 * h0, 1) };
    }, (v) => {
      const g2 = roundTo(2 * PI * v.r * v.r, 2);
      const m = roundTo(v.Og - g2, 2);
      const mG = v.Og - 2 * roundTo(PI * v.r * v.r, 2);
      return sameRounded(m / (2 * PI * v.r), (v.Og - 2 * PI * v.r * v.r) / (2 * PI * v.r), 1) && sameRounded(mG, v.Og - 2 * PI * v.r * v.r, 2) && sameRounded(roundTo(mG, 2) / (2 * PI * v.r), (v.Og - 2 * PI * v.r * v.r) / (2 * PI * v.r), 1);
    });
    const G2 = 2 * PI * r * r, M = Og - G2, hh = M / (2 * PI * r);
    return {
      intro: [text(`Ein Zylinder hat den Radius ${un(r, unit)} und die Oberfläche ${un(Og, q2(unit))}. Gesucht ist seine Höhe.`)],
      steps: [st("Berechne der Reihe nach. Runde G und M auf Hundertstel, h auf Zehntel.", [
        text("$G = \\pi \\cdot r^2$ = ", rgapPi(G2 / 2, 2, q2(unit), [mis(2 * PI * r, "Das ist der Umfang. $G = \\pi \\cdot r^2$.", "$2 \\cdot \\pi \\cdot r$ ist eine Länge."), mis(2 * PI * r, "$r^2$ heißt $r \\cdot r$.")])),
        text("$M = O - 2 \\cdot G$ = ", rgap(M, 2, q2(unit), [mis(Og - PI * r * r, "Es gibt zwei Kreise: Ziehe $2 \\cdot G$ ab.", "Grund- und Deckfläche sind beide Kreise mit dem Radius r."), { value: Og - 2 * 3.14 * r * r, message: "Fast – rechne mit dem genauen G (π-Taste).", remark: true }])),
        text("$h = M : (2 \\cdot \\pi \\cdot r)$ = ", rgap(hh, 1, unit, [mis(M / (PI * r), "Teile durch $2 \\cdot \\pi \\cdot r$."), mis(Og / (2 * PI * r), "Teile nur den Mantel durch $2 \\cdot \\pi \\cdot r$, nicht die ganze Oberfläche.", "In O stecken auch die beiden Kreise – die haben mit h nichts zu tun."), piRemark(M / (2 * 3.14 * r))])),
      ],
        `Die Oberfläche ist ${un(Og, q2(unit))}, der Radius ${un(r, unit)}. Wie viel bleibt für den Mantel, wenn du beide Kreise abziehst?`,
        `G ≈ ${ru(G2 / 2, 2, q2(unit))}; M ≈ ${un(Og, q2(unit))} − 2 · ${ru(G2 / 2, 2, q2(unit))} ≈ ${ru(M, 2, q2(unit))}; h ≈ ${ru(M, 2, q2(unit))} : (2 · π · ${un(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`,
        [W("Kreis", "", [`G = π · ${sqn(r, unit)} ≈ ${ru(G2 / 2, 2, q2(unit))}`]), W("Mantel", "Rest der Oberfläche: beide Kreise abziehen.", [`${un(Og, q2(unit))} − 2 · ${ru(G2 / 2, 2, q2(unit))} ≈ ${ru(M, 2, q2(unit))}`]), W("Höhe", "", [`${ru(M, 2, q2(unit))} : (2 · π · ${un(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`])])],
    };
  }
  // Stufe 3: r aus O und h (quadratische Gleichung)
  const { h, Og } = retry(() => {
    const r0 = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 5, 6]), h0 = pick(rng, [3, 4, 5, 6, 8, 10, 12]);
    return { r: r0, h: h0, Og: roundTo(2 * PI * r0 * r0 + 2 * PI * r0 * h0, 1) };
  }, (v) => {
    const qq = roundTo(v.Og / (2 * PI), 2);
    const rr = -v.h / 2 + Math.sqrt(sq(v.h / 2) + qq);
    return sameRounded(rr, v.r, 1) && sameRounded(-v.h / 2 + Math.sqrt(sq(v.h / 2) + v.Og / (2 * PI)), v.r, 1);
  });
  const qv = Og / (2 * PI);
  const rr = -h / 2 + Math.sqrt(sq(h / 2) + qv);
  return {
    intro: [text(`Ein Zylinder ist ${un(h, unit)} hoch und hat die Oberfläche ${un(Og, q2(unit))}. Gesucht ist der Radius.`)],
    steps: [{ ...st("Teile die Gleichung durch 2π und löse die quadratische Gleichung. Runde die Zahl rechts auf Hundertstel, r auf Zehntel.", [
      { t: "math", tex: `2\\pi r^2 + 2\\pi r \\cdot ${nf(h).replace(",", "{,}")} = ${nf(Og).replace(",", "{,}")} \\quad \\cmd{:}{2\\pi}` },
      text(`$r^2 + ${nf(h).replace(",", "{,}")} \\cdot r$ = `, rgap(qv, 2, undefined, [mis(Og / PI, "Teile durch $2 \\cdot \\pi$, nicht nur durch $\\pi$."), mis(Og / 2, "Teile auch durch π."), piRemark(Og / 6.28)])),
      text("r = ", rgap(rr, 1, unit, [
        mis(Math.sqrt(qv), "Der Summand h · r fehlt: Bringe alles auf eine Seite und nutze die p-q-Formel.", "$r^2 + h \\cdot r = \\dots$ ist eine quadratische Gleichung mit einem $r$-Glied – einfach die Wurzel ziehen reicht nicht."),
        mis(h / 2 + Math.sqrt(sq(h / 2) + qv), "Achte auf das Vorzeichen vor $\\frac{p}{2}$: $r = -\\frac{p}{2} + \\sqrt{\\dots}$.", "In der p-q-Formel steht $-\\frac{p}{2}$ vorn."),
      ])),
    ],
      `Auf der linken Seite stehen r² und ${nf(h)} · r. Welches Verfahren löst solche Gleichungen?`,
      `r² + ${nf(h)}r − ${rf(qv, 2)} = 0; r = −${nf(h / 2)} + √(${nf(h / 2)}² + ${rf(qv, 2)}) ≈ ${rf(rr, 1)} ${unit} (die negative Lösung fällt weg)`,
      [W("Teilen", "Durch 2π teilen.", [`r² + ${nf(h)}r ≈ ${rf(qv, 2)}`]), W("p-q-Formel", `p = ${nf(h)}, q = −${rf(qv, 2)}.`, [`r = −${nf(h / 2)} ± √(${nf(sq(h / 2))} + ${rf(qv, 2)})`]), W("Lösung", "Nur die positive Lösung ist ein Radius.", [`r ≈ ${rf(rr, 1)} ${unit}`])]), hintRetry: `Teile durch 2π: ${un(Og, q2(unit))} : (2 · π) ≈ ${rf(qv, 2)}. Bringe dann die ${rf(qv, 2)} nach links, sodass dort r² + ${nf(h)} · r − ${rf(qv, 2)} steht.` }],
  };
}

// zylinder-oberflaeche-veraenderung -----------------------------------------------------------------------------------

const factorWord = (k: number) => (k === 2 ? "verdoppelt" : k === 3 ? "verdreifacht" : k === 4 ? "vervierfacht" : k === 0.5 ? "halbiert" : k === 0.25 ? "geviertelt" : `mit ${nf(k)} multipliziert`);

function zylOVeraenderung(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const r = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6]), h = randInt(rng, 2, 14);
  const fig = cylinderFig(r, h, { labels: { r: `r = ${un(r, unit)}`, h: `h = ${un(h, unit)}` }, show: ["r"] });
  if (level === 1) {
    const k = pick(rng, [2, 3, 4, 0.5, 10]);
    return {
      steps: [st(`Die Höhe des Zylinders wird ${factorWord(k)}, der Radius bleibt gleich. Mit welcher Zahl wird der Mantel bzw. die Grundfläche multipliziert?`,
        [fig, text("$M_{neu}$ = ", ngap(k, undefined, [mis(k * k, "Im Mantel steht $h$ nur einmal (nicht $h^2$).", "$M = 2 \\cdot \\pi \\cdot r \\cdot h$: Wird $h$ mit einer Zahl multipliziert, wird M mit derselben Zahl multipliziert."), mis(k + 1, "Multipliziere, nicht addieren.")]), " · $M_{alt}$"),
          text("$G_{neu}$ = ", ngap(1, undefined, [mis(k, "In der Grundfläche $\\pi \\cdot r^2$ kommt $h$ gar nicht vor.", "Die Grundfläche hängt nur vom Radius ab.")]), " · $G_{alt}$")],
        `Die Höhe ${un(h, unit)} wird ${factorWord(k)}, der Radius bleibt ${un(r, unit)}. In welcher Formel steht h, und wie oft?`,
        `$M = 2 \\cdot \\pi \\cdot r \\cdot h$: h ${factorWord(k)} → M · ${nf(k)}. $G = \\pi \\cdot r^2$: ohne h → G · 1.`,
        [W("Mantel", "h steht einmal im Produkt.", [`M_neu = ${nf(k)} · M_alt`]), W("Grundfläche", "G hängt nicht von h ab.", ["G_neu = 1 · G_alt"])])],
    };
  }
  if (level === 2) {
    const which = pick(rng, ["h", "h", "r", "both"] as const);
    const k = pick(rng, [2, 3]);
    const f = which === "both" ? k * k : k;
    const Ofor = (rr: number, hh: number) => 2 * PI * rr * rr + 2 * PI * rr * hh;
    const Oround = (rr: number, hh: number) => 2 * roundTo(PI * rr * rr, 2) + roundTo(2 * PI * rr * hh, 2);
    const { r0, h0 } = retry(() => ({ r0: pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6]), h0: randInt(rng, 2, 14) }), (v) => {
      const r2 = which === "h" ? v.r0 : v.r0 * k, h2 = which === "r" ? v.h0 : v.h0 * k;
      return sameRounded(Oround(v.r0, v.h0), Ofor(v.r0, v.h0), 1) && sameRounded(Oround(r2, h2), Ofor(r2, h2), 1);
    });
    const r2 = which === "h" ? r0 : r0 * k, h2 = which === "r" ? h0 : h0 * k;
    const O1 = Ofor(r0, h0), O2 = Ofor(r2, h2);
    const cmpIdx = O2 > f * O1 + 1e-6 ? 2 : O2 < f * O1 - 1e-6 ? 1 : 0;
    const opts = [`genau ${f}-mal so groß`, `weniger als ${f}-mal so groß`, `mehr als ${f}-mal so groß`];
    const what = which === "h" ? "Die Höhe wird" : which === "r" ? "Der Radius wird" : "Radius und Höhe werden beide";
    const fig2 = cylinderFig(r0, h0, { labels: { r: `r = ${un(r0, unit)}`, h: `h = ${un(h0, unit)}` }, show: ["r"] });
    return {
      steps: [{ ...st(`${what} ${factorWord(k)}. Berechne die Oberfläche vorher und nachher. ${R(1)}`,
        [fig2, text("$O_{alt}$ = ", rgapPi(O1, 1, q2(unit), oMistakes(PI * r0 * r0, 2 * PI * r0 * h0, r0, h0))), text("$O_{neu}$ = ", rgapPi(O2, 1, q2(unit), [mis(f * O1, `Rechne O mit den neuen Maßen aus – nicht einfach mal ${f}.`, "Prüfe, ob wirklich alle Teile der Oberfläche mit demselben Faktor wachsen.")])),
          text(`Verglichen mit ${f} · O_alt wird die Oberfläche `, sel(opts, cmpIdx, opts.map((_, i) => i).filter((i) => i !== cmpIdx).map((i) => ({ option: i, message: i === 0 ? "Vergleiche deine beiden Ergebnisse genau." : `Vergleiche O_neu mit ${f} · O_alt.` }))), ".")],
        which === "h" ? `Die Höhe ${un(h0, unit)} wird ${factorWord(k)}. Welcher Teil der Oberfläche ändert sich dann, und mit welchem Faktor?` : which === "r" ? `Berechne O mit r = ${un(r0, unit)} und mit r = ${un(r2, unit)}. Vergleiche das Ergebnis mit ${nf(f)} · O_alt.` : `Radius ${un(r0, unit)} und Höhe ${un(h0, unit)} werden beide ${factorWord(k)}. Mit welchem Faktor wächst dann jede Fläche?`,
        `O_alt ≈ ${ru(O1, 1, q2(unit))}, O_neu ≈ ${ru(O2, 1, q2(unit))}; ${f} · O_alt ≈ ${ru(f * O1, 1, q2(unit))} → ${opts[cmpIdx]}`,
        [W("Vorher", "", [`O = 2 · π · ${sqn(r0, unit)} + 2 · π · ${un(r0, unit)} · ${un(h0, unit)} ≈ ${ru(O1, 1, q2(unit))}`]), W("Nachher", "", [`O = 2 · π · ${sqn(r2, unit)} + 2 · π · ${un(r2, unit)} · ${un(h2, unit)} ≈ ${ru(O2, 1, q2(unit))}`]), W("Vergleich", which === "h" ? "Die Kreise bleiben gleich, nur der Mantel wächst." : which === "r" ? "Die Kreise wachsen stärker als der Mantel." : "Kreise und Mantel wachsen beide mit k².", [`${f} · ${ru(O1, 1, q2(unit))} ≈ ${ru(f * O1, 1, q2(unit))}`])]), hintRetry: `O_alt: 2 · π · ${sqn(r0, unit)} + 2 · π · ${un(r0, unit)} · ${un(h0, unit)} ≈ ${rf(O1, 1)} ${q2(unit)}. Danach die neuen Maße.` }],
    };
  }
  const [k1, k2] = pick(rng, [[0.5, 2], [2, 0.5], [0.5, 4], [2, 2], [3, 0.5], [0.5, 3], [2, 3], [3, 2], [0.5, 0.5], [2, 0.25]] as [number, number][]);
  const mF = clean(k1 * k2), gF = clean(k1 * k1);
  const O1 = 2 * PI * r * r + 2 * PI * r * h, O2 = 2 * PI * sq(r * k1) + 2 * PI * r * k1 * h * k2;
  const dir = Math.abs(O2 - O1) < 1e-9 ? 2 : O2 > O1 ? 0 : 1;
  const opts = ["größer", "kleiner", "gleich groß"];
  return {
    steps: [st(`Der Radius wird ${factorWord(k1)} und die Höhe ${factorWord(k2)}. Gib die Faktoren an und entscheide, wie sich die Oberfläche dieses Zylinders ändert.`,
      [fig, text("$M_{neu}$ = ", ngap(mF, undefined, [mis(clean(k1 * k1 * k2), "Im Mantel steht $r$ nur einmal (nicht $r^2$).", "$M = 2 \\cdot \\pi \\cdot r \\cdot h$ enthält $r$ und $h$ je einmal."), mis(clean(k1 + k2), "Die Faktoren werden multipliziert, nicht addiert.")]), " · $M_{alt}$"),
        text("$G_{neu}$ = ", ngap(gF, undefined, [mis(k1, "In $G = \\pi \\cdot r^2$ steht $r$ zweimal.", "Wird $r$ mit $k$ multipliziert, wird $r^2$ mit $k \\cdot k$ multipliziert."), mis(mF, "In der Grundfläche kommt h nicht vor.")]), " · $G_{alt}$"),
        text("Die Oberfläche wird ", sel(opts, dir, opts.map((_, i) => i).filter((i) => i !== dir).map((i) => ({ option: i, message: "Rechne O für beide Zylinder mit den Maßen aus und vergleiche." }))), ".")],
      `Der Radius ${un(r, unit)} wird ${factorWord(k1)}, die Höhe ${un(h, unit)} ${factorWord(k2)}. Wie oft steckt jeder Faktor im Mantel, wie oft in der Grundfläche?`,
      `M: ${nf(k1)} · ${nf(k2)} = ${nf(mF)}; G: ${nf(k1)}² = ${nf(gF)}; O_alt ≈ ${ru(O1, 1, q2(unit))}, O_neu ≈ ${ru(O2, 1, q2(unit))} → ${opts[dir]}`,
      [W("Mantel", "r und h je einmal.", [`${nf(k1)} · ${nf(k2)} = ${nf(mF)}`]), W("Grundfläche", "r zweimal.", [`${nf(k1)} · ${nf(k1)} = ${nf(gF)}`]), W("Oberfläche", "Mit den Maßen nachrechnen.", [`vorher ≈ ${rf(O1, 1)} ${q2(unit)}, nachher ≈ ${rf(O2, 1)} ${q2(unit)}`])])],
  };
}

// zylinder-oberflaeche-sachaufgaben ------------------------------------------------------------------------------

const CANS = [
  { key: "konserve", what: "Konservendose", d: [7.3, 8.4, 9.9, 10], h: [8, 10.5, 11, 11.8] },
  { key: "farbdose", what: "Farbdose", d: [10.5, 12, 15.5, 16.5], h: [11, 13, 15, 17] },
  { key: "keksdose", what: "Keksdose", d: [18, 20, 22, 24], h: [7, 8, 9.5, 10] },
  { key: "teedose", what: "Teedose", d: [7, 7.5, 8, 9], h: [12, 13, 15, 16] },
  { key: "kaffeedose", what: "Kaffeedose", d: [10, 10.5, 11, 12], h: [13, 14, 15.5] },
  { key: "katzenfutter", what: "Katzenfutterdose", d: [6.5, 7.3, 8.5], h: [3.5, 4, 4.5] },
  { key: "fischdose", what: "Thunfischdose", d: [8.5, 9, 10], h: [3.5, 4, 4.5] },
];

function zylOSach(level: Level, rng: Rng): Draft {
  const c = pick(rng, CANS);
  if (level === 1) {
    const d = pick(rng, c.d), h = pick(rng, c.h), r = d / 2;
    const O = 2 * PI * r * r + 2 * PI * r * h;
    return {
      context: c.key,
      steps: [{ ...st(`Eine ${c.what} ist ${un(h, "cm")} hoch und hat den Durchmesser ${un(d, "cm")}. Wie groß ist die Blechfläche der Dose (ohne Falz)? ${R(0)}`,
        [cylinderFig(r, h, { labels: { d: `d = ${un(d, "cm")}`, h: `h = ${un(h, "cm")}` } }), text("Blech: ", rgapPi(O, 0, "cm²", [...oMistakes(PI * r * r, 2 * PI * r * h, r, h), mis(2 * PI * d * d + 2 * PI * d * h, "Setze den Radius ein, nicht den Durchmesser.", `Der Radius ist ${nf(d)} : 2.`), mis(PI * r * r * h, "Das ist das Volumen. Gesucht ist die Fläche des Blechs.")]))],
        `Die ${c.what} hat den Durchmesser ${un(d, "cm")} und die Höhe ${un(h, "cm")}. Welche Flächen aus Blech brauchst du für Boden, Deckel und Wand?`,
        `r = ${un(r, "cm")}; O = 2 · π · ${sqn(r, "cm")} + 2 · π · ${un(r, "cm")} · ${un(h, "cm")} ≈ ${rf(O, 0)} cm²`,
        [W("Radius", "", [`r = ${un(d, "cm")} : 2 = ${un(r, "cm")}`]), W("Oberfläche", "Boden + Deckel + Mantel.", [`2 · π · ${sqn(r, "cm")} + 2 · π · ${un(r, "cm")} · ${un(h, "cm")} ≈ ${rf(O, 0)} cm²`])]), hintRetry: `Der Radius ist ${un(d, "cm")} : 2 = ${un(r, "cm")}. Rechne G = π · ${sqn(r, "cm")} ≈ ${ru(PI * r * r, 2, q2("cm"))}, dann den Mantel.` }],
    };
  }
  if (level === 2) {
    const { d, h, p } = retry(() => ({ d: pick(rng, c.d), h: pick(rng, c.h), p: pick(rng, [5, 8, 10, 12, 15, 20]) }), (v) => {
      const O = 2 * PI * sq(v.d / 2) + PI * v.d * v.h;
      return sameRounded(roundTo(O, 0) * (1 + v.p / 100), O * (1 + v.p / 100), 0);
    });
    const r = d / 2, O = 2 * PI * r * r + 2 * PI * r * h, B = O * (1 + p / 100);
    return {
      context: c.key,
      intro: [text(`Für eine ${c.what} (d = ${un(d, "cm")}, h = ${un(h, "cm")}) wird Blech zugeschnitten. Beim Zuschneiden gehen ${p} % zusätzlich als Verschnitt verloren.`)],
      steps: [{ ...st("Berechne die Oberfläche und den Blechbedarf mit Verschnitt. Runde auf ganze cm².", [
        text("O = ", rgapPi(O, 0, "cm²", oMistakes(PI * r * r, 2 * PI * r * h, r, h))),
        text("Blech mit Verschnitt: ", rgapPi(B, 0, "cm²", [mis(O * p / 100, "Das ist nur der Verschnitt. Das Blech für die Dose kommt noch dazu.", `${p} % von O ist der Abfall – gebraucht wird O plus dieser Abfall.`), mis(O + p, `Du hast ${p} cm² addiert. Gemeint sind ${p} % von O.`), mis(O * (1 - p / 100), "Der Verschnitt kommt dazu, er wird nicht abgezogen.")])),
      ],
        `Die Dose hat d = ${un(d, "cm")} und h = ${un(h, "cm")}. Wie viel Blech brauchst du mit ${p} % Verschnitt?`,
        `O ≈ ${rf(O, 0)} cm²; ${rf(O, 0)} cm² · ${nf(1 + p / 100)} ≈ ${rf(B, 0)} cm²`,
        [W("Oberfläche", "", [`O = 2 · π · ${sqn(r, "cm")} + 2 · π · ${un(r, "cm")} · ${un(h, "cm")} ≈ ${rf(O, 0)} cm²`]), W("Verschnitt", `${p} % dazu = mal ${nf(1 + p / 100)}.`, [`${rf(O, 0)} cm² · ${nf(1 + p / 100)} ≈ ${rf(B, 0)} cm²`])]), hintRetry: `Oberfläche: 2 · π · ${sqn(r, "cm")} + 2 · π · ${un(r, "cm")} · ${un(h, "cm")} ≈ ${rf(O, 0)} cm².` }],
    };
  }
  // Stufe 3: zwei Dosen mit (etwa) gleichem Inhalt vergleichen
  const { r1, h1, r2, h2 } = retry(() => {
    const V = pick(rng, [400, 425, 500, 580, 720, 850, 1000]);
    const a = pick(rng, [3.5, 4, 4.2, 4.5, 5]), b = pick(rng, [5.5, 6, 6.5, 7, 7.5]);
    return { r1: a, h1: roundTo(V / (PI * a * a), 1), r2: b, h2: roundTo(V / (PI * b * b), 1) };
  }, (v) => {
    const oa = 2 * PI * v.r1 * v.r1 + 2 * PI * v.r1 * v.h1, ob = 2 * PI * v.r2 * v.r2 + 2 * PI * v.r2 * v.h2;
    return Math.abs(oa - ob) / Math.min(oa, ob) > 0.03 && v.h1 > 3 && v.h2 > 3;
  });
  const O1 = 2 * PI * r1 * r1 + 2 * PI * r1 * h1, O2 = 2 * PI * r2 * r2 + 2 * PI * r2 * h2;
  const [nA, nB] = pick(rng, [["A", "B"], ["B", "A"]]);
  const opts = ["Dose A", "Dose B"];
  const better = (O1 < O2 ? nA : nB) === "A" ? 0 : 1;
  const V1 = PI * r1 * r1 * h1;
  const dA = nA === "A" ? [r1, h1] : [r2, h2], dB = nA === "A" ? [r2, h2] : [r1, h1];
  const OA = nA === "A" ? O1 : O2, OB = nA === "A" ? O2 : O1;
  return {
    context: c.key,
    intro: [text(`Ein Hersteller vergleicht zwei Dosenformen mit fast gleichem Inhalt (etwa ${rf(V1, -1)} ml). Dose A: r = ${un(dA[0], "cm")}, h = ${un(dA[1], "cm")}. Dose B: r = ${un(dB[0], "cm")}, h = ${un(dB[1], "cm")}.`)],
    steps: [{ ...st("Berechne die Oberflächen (auf ganze cm² gerundet) und entscheide, welche Dose weniger Blech braucht.", [
      text("$O_A$ = ", rgapPi(OA, 0, "cm²", oMistakes(PI * dA[0] ** 2, 2 * PI * dA[0] * dA[1], dA[0], dA[1]))),
      text("$O_B$ = ", rgapPi(OB, 0, "cm²", oMistakes(PI * dB[0] ** 2, 2 * PI * dB[0] * dB[1], dB[0], dB[1]))),
      text("Weniger Blech braucht ", sel(opts, better, [{ option: 1 - better, message: "Vergleiche deine beiden Oberflächen: die kleinere braucht weniger Blech." }]), "."),
    ],
      `Für Dose A gilt r = ${un(dA[0], "cm")}, für Dose B r = ${un(dB[0], "cm")}. Setze beide in O = 2πr² + 2πrh ein.`,
      `O_A ≈ ${rf(OA, 0)} cm², O_B ≈ ${rf(OB, 0)} cm² → ${opts[better]}`,
      [W("Dose A", "", [`2 · π · ${sqn(dA[0], "cm")} + 2 · π · ${un(dA[0], "cm")} · ${un(dA[1], "cm")} ≈ ${rf(OA, 0)} cm²`]), W("Dose B", "", [`2 · π · ${sqn(dB[0], "cm")} + 2 · π · ${un(dB[0], "cm")} · ${un(dB[1], "cm")} ≈ ${rf(OB, 0)} cm²`]), W("Vergleich", `${opts[better]} braucht weniger Blech.`)]), hintRetry: `Rechne zuerst O_A: 2 · π · ${sqn(dA[0], "cm")} + 2 · π · ${un(dA[0], "cm")} · ${un(dA[1], "cm")} ≈ ${rf(OA, 0)} cm². O_B dann genauso.` }],
  };
}

// =====================================================================================================================
// 5.2 Volumen eines Zylinders
// =====================================================================================================================

function vMistakes(r: number, h: number, d?: number): Mistake[] {
  const list = [
    mis(PI * 2 * r * h, "$r^2$ heißt $r \\cdot r$, nicht $r \\cdot 2$.", `$r^2 = ${nf(r)} \\cdot ${nf(r)}$.`),
    mis(2 * PI * r * h, "Das ist der Mantel. Das Volumen ist Grundfläche mal Höhe: $\\pi \\cdot r^2 \\cdot h$.", "$2 \\cdot \\pi \\cdot r \\cdot h$ ist eine Fläche (der Mantel), kein Volumen."),
    mis(PI * r * h, "$r$ muss quadriert werden: $\\pi \\cdot r^2 \\cdot h$.", "In der Grundfläche $\\pi \\cdot r^2$ steht $r$ zweimal."),
    mis(PI * r * r, "Das ist nur die Grundfläche. Multipliziere noch mit der Höhe."),
    piRemark(3.14 * r * r * h),
  ];
  if (d !== undefined) list.unshift(mis(PI * d * d * h, "Du hast den Durchmesser eingesetzt. Der Radius ist halb so groß.", `Mit d = ${nf(d)} statt r = ${nf(d / 2)} wird das Volumen viermal so groß.`));
  return list;
}

// zylinder-volumen ----------------------------------------------------------------------------------------------------

function zylVolumen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS) as LU;
  if (level === 1) {
    const { r, h } = retry(() => ({ r: pick(rng, [1, 1.5, 2.5, 3, 3.5, 4, 5, 6, 7, 8]), h: randInt(rng, 2, 15) }), (v) => sameRounded(roundTo(PI * v.r * v.r, 2) * v.h, PI * v.r * v.r * v.h, 1));
    const G = PI * r * r, V = G * h;
    return {
      steps: [{ ...st(`Berechne die Grundfläche (auf Hundertstel) und das Volumen (auf Zehntel).`,
        [cylinderFig(r, h, { labels: { r: `r = ${un(r, unit)}`, h: `h = ${un(h, unit)}` }, show: ["r"] }),
          text(`${TEX.G} = `, rgap(G, 2, q2(unit), [mis(2 * PI * r, "Das ist der Umfang. Die Kreisfläche ist $\\pi \\cdot r^2$."), mis(2 * PI * r, "$r^2$ heißt $r \\cdot r$."), piRemark(3.14 * r * r)])),
          text("$V = G \\cdot h$ = ", rgap(V, 1, q3(unit), vMistakes(r, h)))],
        `Was ist ${nf(r)} · ${nf(r)}? Diese Zahl setzt du in G = π · r² ein.`,
        `G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}; V ≈ ${ru(G, 2, q2(unit))} · ${un(h, unit)} ≈ ${ru(V, 1, q3(unit))}`,
        [W("Grundfläche", "", [`G = π · ${sqn(r, unit)} ≈ ${ru(G, 2, q2(unit))}`]), W("Volumen", "Grundfläche mal Höhe.", [`V ≈ ${ru(G, 2, q2(unit))} · ${un(h, unit)} ≈ ${ru(V, 1, q3(unit))}`])]), hintRetry: `Rechne zuerst r · r: ${un(r, unit)} · ${un(r, unit)} = ${un(r * r, q2(unit))}. Damit rechnest du dann G = π · r² aus.` }],
    };
  }
  if (level === 2) {
    const d = pick(rng, [3, 5, 6, 7, 8, 9, 10, 12]), len = randInt(rng, 4, 20), r = d / 2;
    const V = PI * r * r * len;
    return {
      steps: [{ ...st(`Der Zylinder liegt auf der Seite. Berechne sein Volumen. ${R(1)}`,
        [figure(lyingCylinderItems(r, len, { labels: { d: `d = ${un(d, unit)}`, len: un(len, unit) } })), text("V = ", rgap(V, 1, q3(unit), vMistakes(r, len, d)))],
        `Der Durchmesser ist ${un(d, unit)}, die Länge ${un(len, unit)}. Welche Strecke ist der Radius, und welche die Höhe?`,
        `r = ${un(d, unit)} : 2 = ${un(r, unit)}; V = π · ${sqn(r, unit)} · ${un(len, unit)} ≈ ${ru(V, 1, q3(unit))}`,
        [W("Maße", "Radius aus dem Durchmesser, Höhe = Länge.", [`r = ${nf(r)} ${unit}, h = ${nf(len)} ${unit}`]), W("Volumen", "", [`V = π · ${sqn(r, unit)} · ${un(len, unit)} ≈ ${ru(V, 1, q3(unit))}`])]), hintRetry: `Der Radius ist der halbe Durchmesser: ${un(d, unit)} : 2 = ${un(r, unit)}. Die Höhe ist hier die Länge ${un(len, unit)}.` }],
    };
  }
  // Stufe 3: verschiedene Einheiten, Ergebnis in Litern
  const v = pick(rng, [
    { dU: "cm", d: [10, 12, 16, 20, 24, 30, 40], hU: "m", h: [0.5, 0.8, 1, 1.2, 1.5], toCm: [1, 100] },
    { dU: "mm", d: [60, 80, 100, 120, 150], hU: "cm", h: [20, 25, 30, 40, 50], toCm: [0.1, 1] },
    { dU: "dm", d: [2, 3, 4, 5, 6], hU: "cm", h: [30, 40, 45, 60, 80], toCm: [10, 1] },
    { dU: "m", d: [0.6, 0.8, 1, 1.2], hU: "cm", h: [50, 60, 80, 90], toCm: [100, 1] },
  ]);
  const { dRaw, hRaw } = retry(() => ({ dRaw: pick(rng, v.d), hRaw: pick(rng, v.h) }), (w) => {
    const rr = (w.dRaw * v.toCm[0]) / 2, hh = w.hRaw * v.toCm[1];
    return sameRounded(roundTo(PI * rr * rr * hh, 1) / 1000, (PI * rr * rr * hh) / 1000, 1);
  });
  const d = clean(dRaw * v.toCm[0]), h = clean(hRaw * v.toCm[1]), r = d / 2;
  const Vcm = PI * r * r * h, L = Vcm / 1000;
  return {
    steps: [st(`Ein Zylinder hat den Durchmesser ${un(dRaw, v.dU)} und die Höhe ${un(hRaw, v.hU)}. Wie viele Liter passen hinein? ${R(1)}`,
      [cylinderFig(r, h, { labels: { d: `d = ${un(dRaw, v.dU)}`, h: `h = ${un(hRaw, v.hU)}` } }), text("V = ", rgapPi(L, 1, "ℓ", [
        mis(PI * r * r * h / 100, "1 ℓ = 1 dm³ = 1000 cm³.", "Von cm³ in Liter teilt man durch 1000."),
        mis(PI * sq(dRaw / 2) * hRaw / 1000, "Rechne zuerst beide Längen in dieselbe Einheit um.", `${un(dRaw, v.dU)} und ${un(hRaw, v.hU)} haben verschiedene Einheiten.`),
        mis(PI * d * d * h / 1000, "Du hast den Durchmesser eingesetzt. Der Radius ist halb so groß."),
        mis(2 * PI * r * h / 1000, "Das ist der Mantel. Volumen = $\\pi \\cdot r^2 \\cdot h$."),
      ]))],
      `Der Durchmesser ist ${un(dRaw, v.dU)}, die Höhe ${un(hRaw, v.hU)}. In welcher Einheit rechnest du beide, bevor du in Liter umwandelst?`,
      `d = ${un(d, "cm")}, r = ${un(r, "cm")}, h = ${un(h, "cm")}; V = π · ${sqn(r, "cm")} · ${un(h, "cm")} ≈ ${rf(Vcm, 1)} cm³ ≈ ${rf(L, 1)} ℓ`,
      [W("Einheiten", "Alles in cm.", [`r = ${un(r, "cm")}`, `h = ${un(h, "cm")}`]), W("Volumen", "", [`V = π · ${sqn(r, "cm")} · ${un(h, "cm")} ≈ ${rf(Vcm, 1)} cm³`]), W("Liter", "1000 cm³ = 1 ℓ.", [`≈ ${rf(L, 1)} ℓ`])])],
  };
}

// zylinder-volumen-rueckwaerts -----------------------------------------------------------------------------------------

function zylVRueck(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS) as LU;
  if (level === 1) {
    const r = pick(rng, [1, 1.5, 2.5, 3, 4, 5, 6]), h = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 2.5, 3.5, 7.5]);
    const Vg = roundTo(PI * r * r * h, 1);
    const hh = Vg / (PI * r * r);
    const chain: Content = { t: "math", tex: `V = \\pi r^2 \\cdot h \\quad \\cmd{:}{\\slot{0}}`, slots: [sel(["(πr²)", "(2πr)", "(πr)", "(r²)"], 0, [{ option: 1, message: "Im Volumen steckt $\\pi \\cdot r^2$, nicht $2 \\cdot \\pi \\cdot r$." }, { option: 2, message: "r ist in der Grundfläche quadriert." }, { option: 3, message: "Das π gehört mit in den Nenner." }])] };
    return {
      intro: [text(`Ein Zylinder hat den Radius ${un(r, unit)} und das Volumen ${un(Vg, q3(unit))}.`)],
      steps: [{ ...st(`Wähle den Rechenbefehl, der h allein stellt, und berechne die Höhe. ${R(1)}`, [chain, text("h = ", rgap(hh, 1, unit, [
        mis(Vg / (PI * r), "r muss im Nenner quadriert werden.", "$V = \\pi \\cdot r^2 \\cdot h$: neben $h$ steht $\\pi \\cdot r \\cdot r$."),
        mis(Vg / (2 * PI * r), "Teile durch die Grundfläche $\\pi \\cdot r^2$, nicht durch den Umfang."),
        mis(Vg / PI * r * r, "Klammer im Taschenrechner: $V : (\\pi \\cdot r^2)$.", "Ohne Klammer rechnet der Taschenrechner V : π und dann mal $r^2$."),
        mis(Vg / (r * r), "Das π gehört mit zum Teiler."),
        piRemark(Vg / (3.14 * r * r)),
      ]))],
        `Das Volumen ist ${un(Vg, q3(unit))}, der Radius ${un(r, unit)}. Welche Faktoren stehen in der Formel neben h?`,
        `h = ${un(Vg, q3(unit))} : (π · ${sqn(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`,
        [W("Umstellen", "Durch die Grundfläche teilen.", ["h = V : (π · r²)"]), W("Rechnen", "", [`h = ${un(Vg, q3(unit))} : (π · ${sqn(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`])]), hintRetry: `Im Volumen steht π · r² · h. Rechne zuerst die Grundfläche π · ${sqn(r, unit)} ≈ ${rf(PI * r * r, 2)} ${q2(unit)}.` }],
    };
  }
  if (level === 2) {
    const { h, Vg } = retry(() => {
      const r0 = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7]), h0 = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
      return { r: r0, h: h0, Vg: roundTo(PI * r0 * r0 * h0, 1) };
    }, (v) => sameRounded(Math.sqrt(roundTo(v.Vg / (PI * v.h), 2)), Math.sqrt(v.Vg / (PI * v.h)), 1));
    const r2 = Vg / (PI * h), rr = Math.sqrt(r2);
    return {
      intro: [text(`Ein Zylinder ist ${un(h, unit)} hoch und hat das Volumen ${un(Vg, q3(unit))}.`)],
      steps: [{ ...st("Stelle nach r um: erst r², dann die Wurzel. Runde r² auf Hundertstel, r auf Zehntel.", [
        { t: "math", tex: `V = \\pi r^2 \\cdot h \\quad \\cmd{:}{(\\pi h)}` },
        text("$r^2 = V : (\\pi \\cdot h)$ = ", rgap(r2, 2, q2(unit), [mis(Vg / h, "Teile auch durch π.", "$V = \\pi \\cdot r^2 \\cdot h$ – neben $r^2$ stehen $\\pi$ und $h$."), mis(Vg / PI * h, "Klammer: $V : (\\pi \\cdot h)$."), piRemark(Vg / (3.14 * h))])),
        text("r = ", rgap(rr, 1, unit, [mis(r2 / 2, "Aus $r^2$ wird $r$ durch die Wurzel, nicht durch Halbieren.", "$r^2$ bedeutet $r \\cdot r$ – rückwärts hilft nur die Wurzel."), mis(r2, "Das ist noch $r^2$. Ziehe die Wurzel."), piRemark(Math.sqrt(Vg / (3.14 * h)))])),
      ],
        `Volumen ${un(Vg, q3(unit))} und Höhe ${un(h, unit)} sind gegeben. Was bleibt übrig, wenn du durch π und h teilst?`,
        `r² = ${un(Vg, q3(unit))} : (π · ${un(h, unit)}) ≈ ${ru(r2, 2, q2(unit))}; r = √(${ru(r2, 2, q2(unit))}) ≈ ${rf(rr, 1)} ${unit}`,
        [W("Teilen", "", [`r² = ${un(Vg, q3(unit))} : (π · ${un(h, unit)}) ≈ ${ru(r2, 2, q2(unit))}`]), W("Wurzel", "", [`r = √(${ru(r2, 2, q2(unit))}) ≈ ${rf(rr, 1)} ${unit}`])]), hintRetry: `Teile das Volumen durch π und durch h: ${un(Vg, q3(unit))} : (π · ${un(h, unit)}) ≈ ${rf(r2, 2)} ${q2(unit)}.` }],
    };
  }
  // Stufe 3: Füllhöhe einer Dose aus Inhalt (ml) und Durchmesser
  const ctx = pick(rng, [
    { key: "getraenk", what: "Eine Getränkedose", p: [[330, 6.6], [250, 5.3], [500, 6.6], [355, 6.6], [150, 5.3], [330, 5.8], [440, 6.6], [200, 5.3], [568, 6.6]] },
    { key: "konserve", what: "Eine Konservendose", p: [[425, 7.3], [400, 7.3], [850, 9.9], [580, 8.4], [212, 7.3], [720, 9.9], [314, 7.3], [370, 7.3], [1062, 9.9]] },
    { key: "joghurt", what: "Ein zylindrischer Joghurtbecher", p: [[150, 6], [200, 7], [250, 7], [500, 9.5], [180, 6.5], [125, 6], [400, 9], [1000, 11]] },
    { key: "glas", what: "Ein zylindrisches Trinkglas", p: [[200, 6], [250, 6.5], [300, 7], [400, 8], [330, 7.5], [150, 5.5], [350, 7], [500, 8]] },
    { key: "vase", what: "Eine zylindrische Vase", p: [[1000, 10], [1500, 12], [750, 9], [500, 8], [1200, 10], [2000, 12], [800, 8.5]] },
    { key: "thermos", what: "Eine Thermoskanne", p: [[500, 6.5], [750, 7], [1000, 8], [350, 6], [600, 7], [1500, 9]] },
  ]);
  const [V, d] = pick(rng, ctx.p), r = d / 2;
  const hh = V / (PI * r * r);
  const dd = pick(rng, [1, 1, 2]);
  return {
    context: ctx.key,
    steps: [st(`${ctx.what} fasst ${un(V, "ml")} und hat innen den Durchmesser ${un(d, "cm")}. Wie hoch steht die Flüssigkeit, wenn das Gefäß bis zum Rand gefüllt ist? ${R(dd)}`,
      // Querschnitt bis zum Rand gefüllt, ohne Füllmarke; Seitenverhältnis wie beim echten Gefäß (verrät die Höhe nur ungefähr)
      [keyless(vesselCard("cylinder", { fill: 1, ...(hh / d * 2.8 <= 5 ? { w: 2.8, h: clean((hh / d) * 2.8) } : { h: 5, w: clean((5 * d) / hh) }), labels: { d: un(d, "cm"), h: "h = ?" } })), text("h = ", rgap(hh, dd, "cm", [
        piRemark(V / (3.14 * r * r)),
        mis(V / (PI * d * d), "Du hast den Durchmesser eingesetzt. Der Radius ist halb so groß.", `Mit ${nf(d)} statt ${nf(r)} wird die Grundfläche viermal zu groß.`),
        mis(V / (2 * PI * r), "Teile durch die Grundfläche $\\pi \\cdot r^2$, nicht durch den Umfang."),
        mis(V / PI * r * r, "Klammer im Taschenrechner: $V : (\\pi \\cdot r^2)$."),
        mis(V / 1000 / (PI * r * r), "1 ml = 1 cm³ – hier musst du nichts umrechnen."),
      ]))],
      `Das Gefäß fasst ${un(V, "ml")} und hat den Durchmesser ${un(d, "cm")}. Welche Grundfläche gehört zu diesem Durchmesser?`,
      `r = ${un(r, "cm")}; h = ${un(V, "cm³")} : (π · ${sqn(r, "cm")}) ≈ ${rf(hh, dd)} cm`,
      [W("Einheiten", "1 ml = 1 cm³.", [`V = ${nf(V)} cm³`, `r = ${un(d, "cm")} : 2 = ${un(r, "cm")}`]), W("Höhe", "Volumen durch Grundfläche.", [`h = ${un(V, "cm³")} : (π · ${sqn(r, "cm")}) ≈ ${rf(hh, dd)} cm`])])],
  };
}

// zylinder-volumen-tabelle -----------------------------------------------------------------------------------------

function zylVTabelle(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const head: Inline[][] = [[""], ["Zylinder 1"], ["Zylinder 2"], ["Zylinder 3"]];
  if (level === 1) {
    const cols = Array.from({ length: 3 }, () => ({ r: pick(rng, [1, 1.5, 2.5, 3, 4, 5, 6, 7, 8, 10]), h: randInt(rng, 2, 20) }));
    const rows: Inline[][][] = [
      [[`r in ${unit}`], ...cols.map((c) => [nf(c.r)] as Inline[])],
      [[`d in ${unit}`], ...cols.map((c) => [ngap(2 * c.r, undefined, [mis(c.r / 2, "Der Durchmesser ist doppelt so lang wie der Radius.")])] as Inline[])],
      [[`h in ${unit}`], ...cols.map((c) => [nf(c.h)] as Inline[])],
      [[`V in ${q3(unit)}`], ...cols.map((c) => [rgap(PI * c.r * c.r * c.h, 1, undefined, vMistakes(c.r, c.h, 2 * c.r))] as Inline[])],
    ];
    return {
      steps: [st(`Ergänze die Tabelle. Runde die Volumen auf Zehntel.`, [table(head, rows)],
        `Zylinder 1 hat r = ${nf(cols[0].r)} ${unit}. Was ist das Doppelte davon?`,
        cols.map((c, i) => `Z${i + 1}: d = ${un(2 * c.r, unit)}, V ≈ ${ru(PI * c.r * c.r * c.h, 1, q3(unit))}`).join("; "),
        [W("Durchmesser", "Doppelter Radius."), W("Volumen", "$\\pi \\cdot r^2 \\cdot h$", cols.map((c, i) => `Z${i + 1}: π · ${sqn(c.r, unit)} · ${un(c.h, unit)} ≈ ${ru(PI * c.r * c.r * c.h, 1, q3(unit))}`))])],
    };
  }
  if (level === 2) {
    const mk = () => ({ r: pick(rng, [1.5, 2.5, 3, 4, 5, 6]), h: pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15]) });
    const c1 = mk();
    const c2 = retry(mk, (c) => { const Vg = roundTo(PI * c.r * c.r * c.h, 1); return sameRounded(Vg / (PI * c.r * c.r), c.h, 1); });
    const c3 = retry(mk, (c) => { const Vg = roundTo(PI * c.r * c.r * c.h, 1); return sameRounded(Math.sqrt(Vg / (PI * c.h)), c.r, 1); });
    const V2 = roundTo(PI * c2.r * c2.r * c2.h, 1), V3 = roundTo(PI * c3.r * c3.r * c3.h, 1);
    const rows: Inline[][][] = [
      [[`r in ${unit}`], [nf(c1.r)], [nf(c2.r)], [rgap(Math.sqrt(V3 / (PI * c3.h)), 1, undefined, [piRemark(Math.sqrt(V3 / (3.14 * c3.h))), mis(V3 / (PI * c3.h), "Das ist $r^2$. Ziehe noch die Wurzel.", "Aus $V : (\\pi \\cdot h)$ erhältst du $r^2$, nicht $r$."), mis(Math.sqrt(V3 / c3.h), "Teile auch durch π.")])]],
      [[`h in ${unit}`], [nf(c1.h)], [rgap(V2 / (PI * c2.r * c2.r), 1, undefined, [piRemark(V2 / (3.14 * c2.r * c2.r)), mis(V2 / (PI * c2.r), "$r$ muss quadriert werden: $h = V : (\\pi \\cdot r^2)$."), mis(V2 / (2 * PI * c2.r), "Teile durch die Grundfläche $\\pi \\cdot r^2$.")])], [nf(c3.h)]],
      [[`V in ${q3(unit)}`], [rgapPi(PI * c1.r * c1.r * c1.h, 1, undefined, vMistakes(c1.r, c1.h))], [nf(V2)], [nf(V3)]],
    ];
    return {
      steps: [{ ...st(`Ergänze die Tabelle. ${R(1)}`, [table(head, rows)],
        `Zylinder 2 hat r = ${nf(c2.r)} ${unit}, Zylinder 3 hat h = ${nf(c3.h)} ${unit}. Welche Größe fehlt jeweils, und wie stellst du die Formel um?`,
        `Z1: V ≈ ${ru(PI * c1.r * c1.r * c1.h, 1, q3(unit))}; Z2: h ≈ ${ru(V2 / (PI * c2.r * c2.r), 1, unit)}; Z3: r ≈ ${ru(Math.sqrt(V3 / (PI * c3.h)), 1, unit)}`,
        [W("Zylinder 1", "Volumen.", [`π · ${sqn(c1.r, unit)} · ${un(c1.h, unit)} ≈ ${ru(PI * c1.r * c1.r * c1.h, 1, q3(unit))}`]), W("Zylinder 2", "Höhe $h = V : (\\pi \\cdot r^2)$.", [`${un(V2, q3(unit))} : (π · ${sqn(c2.r, unit)}) ≈ ${ru(V2 / (PI * c2.r * c2.r), 1, unit)}`]), W("Zylinder 3", "$r = \\sqrt{V : (\\pi \\cdot h)}$.", [`√(${un(V3, q3(unit))} : (π · ${un(c3.h, unit)})) ≈ ${ru(Math.sqrt(V3 / (PI * c3.h)), 1, unit)}`])]), hintRetry: `Zylinder 2: π · r² ≈ ${rf(PI * c2.r * c2.r, 2)} ${q2(unit)}, teile V dadurch. Zylinder 3: teile V durch π · h, dann Wurzel.` }],
    };
  }
  // Stufe 3: gemischte Einheiten; Ergebnisse in cm bzw. cm³
  const A = { r: pick(rng, [15, 20, 25, 30, 35, 45]), h: pick(rng, [4, 6, 8, 10, 12]) }; // r in mm, h in cm → V in cm³
  const Bm = { d: pick(rng, [0.8, 1, 1.2, 1.5, 2]), V: pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]) }; // d in dm, V in ℓ → h in cm
  const Cm = { h: pick(rng, [0.1, 0.12, 0.15, 0.2, 0.25]), V: pick(rng, [150, 200, 250, 330, 400, 500]) }; // h in m, V in ml → r in cm
  const VA = PI * sq(A.r / 10) * A.h;
  const rB = (Bm.d * 10) / 2, hB = (Bm.V * 1000) / (PI * rB * rB);
  const rC = Math.sqrt(Cm.V / (PI * Cm.h * 100));
  const rows: Inline[][][] = [
    [["r bzw. d"], [`r = ${un(A.r, "mm")}`], [`d = ${un(Bm.d, "dm")}`], ["r = ", rgap(rC, 1, "cm", [piRemark(Math.sqrt(Cm.V / (3.14 * Cm.h * 100))), mis(Math.sqrt(Cm.V / (PI * Cm.h)), "Rechne die Höhe erst in cm um.", `${un(Cm.h, "m")} sind ${un(Cm.h * 100, "cm")}.`), mis(Cm.V / (PI * Cm.h * 100), "Ziehe noch die Wurzel: Du hast r² berechnet.")])]],
    [["h"], [`h = ${un(A.h, "cm")}`], ["h = ", rgap(hB, 1, "cm", [piRemark((Bm.V * 1000) / (3.14 * rB * rB)), mis(Bm.V / (PI * rB * rB), "1 ℓ = 1000 cm³ – rechne den Inhalt in cm³ um.", `${un(Bm.V, "ℓ")} sind ${un(Bm.V * 1000, "cm³")}.`), mis((Bm.V * 1000) / (PI * sq(Bm.d * 10)), "Nimm den Radius, nicht den Durchmesser.")])], [`h = ${un(Cm.h, "m")}`]],
    [["V"], ["V = ", rgapPi(VA, 1, "cm³", [mis(PI * A.r * A.r * A.h, "Rechne den Radius erst in cm um.", `${un(A.r, "mm")} sind ${un(A.r / 10, "cm")}.`), mis(2 * PI * (A.r / 10) * A.h, "Das ist der Mantel. $V = \\pi \\cdot r^2 \\cdot h$.")])], [`V = ${un(Bm.V, "ℓ")}`], [`V = ${un(Cm.V, "ml")}`]],
  ];
  return {
    steps: [{ ...st(`Ergänze die Tabelle. Gib Längen in cm und Volumen in cm³ an. ${R(1)}`, [table(head, rows)],
      `Bei Zylinder 1 steht r = ${un(A.r, "mm")}, bei Zylinder 2 V = ${un(Bm.V, "ℓ")}. In welcher Einheit rechnest du beide, bevor du die Formel einsetzt?`,
      `Z1: r = ${un(A.r / 10, "cm")}, V ≈ ${rf(VA, 1)} cm³; Z2: r = ${un(rB, "cm")}, V = ${un(Bm.V * 1000, "cm³")}, h ≈ ${rf(hB, 1)} cm; Z3: h = ${un(Cm.h * 100, "cm")}, r ≈ ${rf(rC, 1)} cm`,
      [W("Umrechnen", "Alles in cm und cm³.", [`Z1: r = ${nf(A.r / 10)} cm`, `Z2: r = ${nf(rB)} cm, V = ${nf(Bm.V * 1000)} cm³`, `Z3: h = ${nf(Cm.h * 100)} cm, V = ${nf(Cm.V)} cm³`]),
        W("Rechnen", "", [`Z1: V = π · ${sqn(A.r / 10, "cm")} · ${un(A.h, "cm")} ≈ ${rf(VA, 1)} cm³`, `Z2: h = ${un(Bm.V * 1000, "cm³")} : (π · ${sqn(rB, "cm")}) ≈ ${rf(hB, 1)} cm`, `Z3: r = √(${un(Cm.V, "cm³")} : (π · ${un(Cm.h * 100, "cm")})) ≈ ${rf(rC, 1)} cm`])]), hintRetry: `Rechne die Längen in cm um: ${un(A.r, "mm")} = ${un(A.r / 10, "cm")}, ${un(Bm.d, "dm")} = ${un(Bm.d * 10, "cm")} und ${un(Cm.h, "m")} = ${un(Cm.h * 100, "cm")}; setze sie ein.` }],
  };
}

// zylinder-volumen-veraenderung ------------------------------------------------------------------------------------

function zylVVeraenderung(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const r = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6]), h = randInt(rng, 2, 14);
  const fig = cylinderFig(r, h, { labels: { r: `r = ${un(r, unit)}`, h: `h = ${un(h, unit)}` }, show: ["r"] });
  const vf = (label: string, answer: number, ms: Mistake[]) => text(`$V_{neu}$ = `, ngap(answer, undefined, ms), ` · $V_{alt}$${label}`);
  if (level === 1) {
    const k = pick(rng, [2, 3, 4, 5, 10, 0.5]);
    return {
      steps: [st(`Die Höhe wird ${factorWord(k)}, der Radius bleibt. Wie ändert sich das Volumen?`, [fig, vf("", k, [mis(k * k, "In $V = \\pi \\cdot r^2 \\cdot h$ steht $h$ nur einmal.", "Nur r ist quadriert, h nicht."), mis(k + 1, "Multipliziere, nicht addieren.")])],
        `Der Radius bleibt ${un(r, unit)}, die Höhe wird ${factorWord(k)}. Wie oft steht die Höhe in der Volumenformel?`,
        `$V = \\pi \\cdot r^2 \\cdot h$: h · ${nf(k)} → V · ${nf(k)}`,
        [W("Formel", "h kommt einmal vor."), W("Faktor", "", [`V_neu = ${nf(k)} · V_alt`])])],
    };
  }
  if (level === 2) {
    const k = pick(rng, [2, 3, 4, 10, 0.5]);
    const useD = chance(rng, 0.3);
    return {
      steps: [st(`${useD ? "Der Durchmesser" : "Der Radius"} wird ${factorWord(k)}, die Höhe bleibt. Wie ändert sich das Volumen?`, [fig, vf("", clean(k * k), [mis(k, "$r$ steht in $V = \\pi \\cdot r^2 \\cdot h$ zweimal ($r \\cdot r$).", `Wird $r$ mit ${nf(k)} multipliziert, dann $r^2$ mit ${nf(k)} · ${nf(k)}.`), mis(2 * k, "Quadrieren heißt mal sich selbst, nicht mal 2.")])],
        `Der Radius ${un(r, unit)} wird ${factorWord(k)}, die Höhe bleibt ${un(h, unit)}. Was wird aus r · r, wenn r mit ${nf(k)} multipliziert wird?`,
        `r · ${nf(k)} → $r^2$ · ${nf(k * k)} → V · ${nf(k * k)}`,
        [W("Formel", `r kommt zweimal vor ($r^2$).${useD ? " Mit d ändert sich r genauso." : ""}`), W("Faktor", "", [`${nf(k)} · ${nf(k)} = ${nf(k * k)}`])])],
    };
  }
  if (chance(rng, 0.5)) {
    const [k1, k2] = pick(rng, [[0.5, 4], [2, 0.5], [0.5, 2], [2, 3], [3, 2], [2, 0.25], [3, 0.5], [0.5, 8], [2, 2], [10, 0.1]] as [number, number][]);
    const f = clean(k1 * k1 * k2);
    return {
      steps: [st(`Der Radius wird ${factorWord(k1)} und die Höhe ${factorWord(k2)}. Wie ändert sich das Volumen?`, [fig, vf("", f, [mis(clean(k1 * k2), "r steht quadriert in der Formel.", "Der Faktor für r zählt doppelt: r · r."), mis(clean(k1 + k2), "Die Faktoren werden multipliziert.")])],
        `Der Radius ${un(r, unit)} wird ${factorWord(k1)}, die Höhe ${un(h, unit)} ${factorWord(k2)}. Wie oft zählt jeder Faktor im Volumen?`,
        `${nf(k1)} · ${nf(k1)} · ${nf(k2)} = ${nf(f)}`,
        [W("Radius", "zählt doppelt", [`${nf(k1)}² = ${nf(k1 * k1)}`]), W("Höhe", "", [`${nf(k1 * k1)} · ${nf(k2)} = ${nf(f)}`])])],
    };
  }
  if (chance(rng, 0.35)) {
    // „drei verschiedene Zylinder mit 1 m³“: Radien vorgegeben, Höhen berechnen
    const Vm = pick(rng, [1, 1, 2, 0.5]);
    const radii = shuffle(rng, [0.4, 0.5, 0.6, 0.8, 1, 1.2]).slice(0, 3).sort((x, y) => x - y);
    const hs = radii.map((rr) => Vm / (PI * rr * rr));
    const rows: Inline[][][] = radii.map((rr, i) => [[`${un(rr, "m")}`], [rgap(hs[i], 2, "m", [mis(Vm / (PI * rr), "$r$ muss quadriert werden: $h = V : (\\pi \\cdot r^2)$.", "In der Grundfläche steht $r^2$."), mis(Vm / (rr * rr), "Teile auch durch π."), mis(Vm / (2 * PI * rr), "Teile durch die Grundfläche $\\pi \\cdot r^2$, nicht durch den Umfang."), piRemark(Vm / (3.14 * rr * rr))])]]);
    return {
      intro: [text(`Drei verschiedene Zylinder sollen jeweils genau ${un(Vm, "m³")} fassen.`)],
      steps: [st(`Berechne zu jedem Radius die passende Höhe. Runde auf Hundertstel.`, [table([["Radius r"], ["Höhe h"]], rows)],
        `Alle drei Zylinder fassen ${un(Vm, "m³")}. Wie hängt die Höhe vom Radius ${un(radii[0], "m")} ab?`,
        radii.map((rr, i) => `r = ${un(rr, "m")}: h ≈ ${rf(hs[i], 2)} m`).join("; "),
        [W("Umstellen", "", ["h = V : (π · r²)"]), W("Einsetzen", "", radii.map((rr, i) => `${un(Vm, "m³")} : (π · ${sqn(rr, "m")}) ≈ ${rf(hs[i], 2)} m`))])],
    };
  }
  const k = pick(rng, [2, 0.5, 10]);
  const f = clean(1 / (k * k));
  return {
    steps: [st(`Der Radius wird ${factorWord(k)}. Mit welcher Zahl muss man die Höhe multiplizieren, damit das Volumen gleich bleibt?`, [fig, text("$h_{neu}$ = ", ngap(f, undefined, [mis(clean(1 / k), "r ist quadriert: Die Grundfläche ändert sich mit dem Faktor zum Quadrat.", `r · ${nf(k)} macht die Grundfläche ${nf(k * k)}-mal so groß.`), mis(clean(k * k), "Wenn die Grundfläche wächst, muss die Höhe kleiner werden – und umgekehrt.")]), " · $h_{alt}$")],
      `Der Radius ${un(r, unit)} wird ${factorWord(k)}. Was muss die Höhe tun, damit das Volumen gleich bleibt?`,
      `G wird mit ${nf(k)}² = ${nf(k * k)} multipliziert, also h mit 1 : ${nf(k * k)} = ${nf(f)}`,
      [W("Grundfläche", "", [`${nf(k)}² = ${nf(k * k)}`]), W("Ausgleich", "Die Höhe mit dem Kehrwert.", [`1 : ${nf(k * k)} = ${nf(f)}`])])],
  };
}

// zylinder-volumen-sachaufgaben ------------------------------------------------------------------------------------

function zylVSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, [
      { key: "regentonne", what: "Eine Regentonne", u: "cm", d: [60, 70, 80], h: [90, 100, 110], dd: 0 },
      { key: "planschbecken", what: "Ein rundes Planschbecken", u: "cm", d: [150, 180, 200, 240], h: [30, 40, 50], dd: -1, note: " (bis zum Rand gefüllt)" },
      { key: "aquarium", what: "Ein Säulenaquarium", u: "cm", d: [40, 45, 50, 60], h: [60, 70, 80], dd: 0 },
      { key: "kochtopf", what: "Ein Kochtopf", u: "cm", d: [16, 20, 24, 28], h: [10, 12, 14, 16], dd: 1 },
      { key: "thermoskanne", what: "Eine Thermoskanne", u: "cm", d: [7, 8, 9], h: [20, 22, 25, 28], dd: 2 },
      { key: "farbeimer", what: "Ein Farbeimer", u: "cm", d: [26, 28, 30], h: [28, 30, 32, 35], dd: 1 },
      { key: "wassertank", what: "Ein Wassertank", u: "m", d: [1.2, 1.5, 1.8, 2], h: [1.5, 1.8, 2, 2.5], dd: -1 },
    ]);
    const d = pick(rng, ctx.d), h = pick(rng, ctx.h), r = d / 2;
    const Vl = ctx.u === "m" ? PI * r * r * h * 1000 : (PI * r * r * h) / 1000;
    return {
      context: ctx.key,
      steps: [st(`${ctx.what} ist innen ${un(h, ctx.u)} hoch und hat den Durchmesser ${un(d, ctx.u)}. Wie viele Liter passen hinein${(ctx as { note?: string }).note ?? ""}? ${R(ctx.dd)}`,
        [cylinderFig(r, h, { labels: { d: `d = ${un(d, ctx.u)}`, h: `h = ${un(h, ctx.u)}` } }), text("V = ", rgapPi(Vl, ctx.dd, "ℓ", [
          mis(ctx.u === "m" ? PI * d * d * h * 1000 : (PI * d * d * h) / 1000, "Du hast den Durchmesser eingesetzt. Der Radius ist halb so groß."),
          mis(ctx.u === "m" ? PI * r * r * h : PI * r * r * h, ctx.u === "m" ? "Das sind m³. 1 m³ = 1000 ℓ." : "Das sind cm³. 1000 cm³ = 1 ℓ.", ctx.u === "m" ? "Mit Maßen in m erhältst du m³ – rechne in Liter um." : "Mit Maßen in cm erhältst du cm³ – rechne in Liter um."),
          mis(ctx.u === "m" ? 2 * PI * r * h * 1000 : (2 * PI * r * h) / 1000, "Das ist der Mantel. $V = \\pi \\cdot r^2 \\cdot h$."),
        ]))],
        ctx.u === "m" ? `${ctx.what} hat den Durchmesser ${un(d, ctx.u)} und die Höhe ${un(h, ctx.u)}. Wie viele m³ passen hinein?` : `${ctx.what} hat den Durchmesser ${un(d, ctx.u)} und die Höhe ${un(h, ctx.u)}. Wie viele cm³ passen hinein?`,
        `V = π · ${sqn(r, ctx.u)} · ${un(h, ctx.u)} ≈ ${ctx.u === "m" ? rf(PI * r * r * h, 3) + " m³" : rf(PI * r * r * h, 0) + " cm³"} ≈ ${rf(Vl, ctx.dd)} ℓ`,
        [W("Volumen", "", [`V = π · ${sqn(r, ctx.u)} · ${un(h, ctx.u)} ≈ ${ctx.u === "m" ? rf(PI * r * r * h, 3) + " m³" : rf(PI * r * r * h, 0) + " cm³"}`]), W("Liter", ctx.u === "m" ? "1 m³ = 1000 ℓ" : "1000 cm³ = 1 ℓ", [`≈ ${rf(Vl, ctx.dd)} ℓ`])])],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { key: "regentonne", what: "Die Regentonne", d: [60, 70, 80], h: [90, 100, 110] },
      { key: "aquarium", what: "Das Säulenaquarium", d: [40, 45, 50, 60], h: [60, 70, 80] },
      { key: "pool", what: "Der Aufstellpool", d: [300, 360, 450], h: [80, 90, 100, 120] },
      { key: "kochtopf", what: "Der Kochtopf", d: [20, 24, 28], h: [12, 14, 16] },
      { key: "brunnen", what: "Der Brunnenschacht", d: [80, 100, 120], h: [200, 300, 400] },
      { key: "farbeimer", what: "Der Farbeimer", d: [26, 28, 30], h: [30, 32, 35] },
    ]);
    if (chance(rng, 0.5)) {
      const pr = retry(() => ({ d: pick(rng, ctx.d), h: pick(rng, ctx.h), p: pick(rng, [60, 70, 75, 80, 85, 90]) }), (v) => {
        const full = (PI * sq(v.d / 2) * v.h) / 1000, part = (full * v.p) / 100, dd0 = part > 100 ? 0 : 1;
        return sameRounded((roundTo(full, 1) * v.p) / 100, part, dd0) && sameRounded((roundTo(full, 2) * v.p) / 100, part, dd0);
      });
      const d = pr.d, h = pr.h, p = pr.p, r = d / 2;
      const Vl = (PI * r * r * h * p) / 100 / 1000;
      const dd = Vl > 100 ? 0 : 1;
      return {
        context: ctx.key,
        steps: [st(`${ctx.what} (d = ${un(d, "cm")}, h = ${un(h, "cm")}) ist zu ${p} % gefüllt. Wie viele Liter sind darin? ${R(dd)}`, [text("V = ", rgapPi(Vl, dd, "ℓ", [
          mis((PI * r * r * h) / 1000, `Das ist der ganze Inhalt. Nur ${p} % sind gefüllt.`),
          mis((PI * r * r * h * (100 - p)) / 100 / 1000, `Das ist der leere Teil. Gefüllt sind ${p} %.`),
          mis((PI * d * d * h * p) / 100 / 1000, "Nimm den Radius, nicht den Durchmesser."),
        ]))],
          `Das Gefäß hat d = ${un(d, "cm")} und h = ${un(h, "cm")}. Wie viele Liter wären es voll, und was sind ${p} % davon?`,
          `V = π · ${sqn(r, "cm")} · ${un(h, "cm")} ≈ ${rf(PI * r * r * h, 0)} cm³ ≈ ${rf(PI * r * r * h / 1000, 1)} ℓ; ${p} % davon ≈ ${rf(Vl, dd)} ℓ`,
          [W("Ganzes Volumen", "", [`π · ${sqn(r, "cm")} · ${un(h, "cm")} ≈ ${rf(PI * r * r * h, 0)} cm³ ≈ ${rf(PI * r * r * h / 1000, 1)} ℓ`]), W("Anteil", "", [`${nf(p / 100)} · ${rf(PI * r * r * h / 1000, 1)} ℓ ≈ ${rf(Vl, dd)} ℓ`])])],
      };
    }
    const d = pick(rng, ctx.d), h = pick(rng, ctx.h), r = d / 2;
    const fill = roundTo(PI * r * r * h * pick(rng, [0.4, 0.5, 0.6, 0.7]) / 1000, 0);
    const hw = (fill * 1000) / (PI * r * r);
    return {
      context: ctx.key,
      steps: [st(`In ${ctx.what.replace(/^Die /, "die ").replace(/^Der /, "den ").replace(/^Das /, "das ")} (d = ${un(d, "cm")}) werden ${un(fill, "ℓ")} Wasser gefüllt. Wie hoch steht das Wasser? ${R(1)}`, [text("Wasserhöhe: ", rgap(hw, 1, "cm", [
        piRemark((fill * 1000) / (3.14 * r * r)),
        mis(fill / (PI * r * r), "Rechne die Liter erst in cm³ um: 1 ℓ = 1000 cm³.", `${un(fill, "ℓ")} sind ${un(fill * 1000, "cm³")}.`),
        mis((fill * 1000) / (PI * d * d), "Nimm den Radius, nicht den Durchmesser."),
        mis((fill * 1000) / (2 * PI * r), "Teile durch die Grundfläche $\\pi \\cdot r^2$."),
      ]))],
        `Es sind ${un(fill, "ℓ")} Wasser im Gefäß mit d = ${un(d, "cm")}. Welche Höhe hat dieser Wasserszylinder?`,
        `V = ${un(fill * 1000, "cm³")}; h = ${un(fill * 1000, "cm³")} : (π · ${sqn(r, "cm")}) ≈ ${rf(hw, 1)} cm`,
        [W("Umrechnen", "", [`${un(fill, "ℓ")} = ${nf(fill * 1000)} cm³`]), W("Höhe", "", [`h = ${un(fill * 1000, "cm³")} : (π · ${sqn(r, "cm")}) ≈ ${rf(hw, 1)} cm`])])],
    };
  }
  // Stufe 3: Masse über die Dichte oder Luftanteil einer Verpackung
  if (chance(rng, 0.55)) {
    const mat = pick(rng, [{ n: "Stahl", rho: 7.85 }, { n: "Aluminium", rho: 2.7 }, { n: "Messing", rho: 8.5 }, { n: "Kupfer", rho: 8.9 }]);
    const ctx = pick(rng, [{ key: "welle", what: "Eine Welle" }, { key: "bolzen", what: "Ein Bolzen" }, { key: "stufenzapfen", what: "Ein Stufenzapfen" }, { key: "gewicht", what: "Ein Gewichtsstück" }]);
    const { d1, l1, d2, l2 } = retry(() => ({ d1: pick(rng, [3, 4, 5, 6]), l1: pick(rng, [4, 5, 6, 8, 10]), d2: pick(rng, [1.5, 2, 2.5]), l2: pick(rng, [3, 4, 5, 6]) }), (v) => {
      const V0 = PI * sq(v.d1 / 2) * v.l1 + PI * sq(v.d2 / 2) * v.l2;
      return sameRounded((roundTo(V0, 1) * mat.rho) / 1000, (V0 * mat.rho) / 1000, 2) && sameRounded(roundTo(PI * sq(v.d1 / 2) * v.l1, 1) + roundTo(PI * sq(v.d2 / 2) * v.l2, 1), V0, 1);
    });
    const V = PI * sq(d1 / 2) * l1 + PI * sq(d2 / 2) * l2;
    const m = (V * mat.rho) / 1000;
    const items = [...cylinderItems(d1 / 2, l1, { s: 0.6, labels: { d: `d = ${un(d1, "cm")}`, h: `h = ${un(l1, "cm")}` }, top: "hidden" }),
      ...cylinderItems(d2 / 2, l2, { s: 0.6 }).map((it) => (it.k === "solid" ? { ...it, at: [0, -l1 * 0.6] as Pt, labels: { h: `h = ${un(l2, "cm")}` } } : it))];
    return {
      context: ctx.key,
      intro: [text(`${ctx.what} aus ${mat.n} besteht aus zwei Zylindern: unten d = ${un(d1, "cm")}, h = ${un(l1, "cm")}, oben d = ${un(d2, "cm")}, h = ${un(l2, "cm")}. Die Dichte von ${mat.n} ist ${nf(mat.rho)} g/cm³, also wiegt 1 cm³ ${nf(mat.rho)} g.`)],
      steps: [{ ...st("Berechne das Volumen und die Masse in kg. Runde das Volumen auf Zehntel, die Masse auf Hundertstel.", [figure(items),
        text("V = ", rgapPi(V, 1, "cm³", [mis(PI * d1 * d1 * l1 + PI * d2 * d2 * l2, "Setze die Radien ein, nicht die Durchmesser."), mis(PI * sq(d1 / 2) * (l1 + l2), "Der obere Zylinder ist dünner – rechne beide Teile einzeln.")])),
        text("m = ", rgap(m, 2, "kg", [mis(V * mat.rho, "Das sind Gramm. 1000 g = 1 kg."), mis(V / mat.rho / 1000, "Masse = Volumen mal Dichte, nicht geteilt.")]))],
        `Unten d = ${un(d1, "cm")}, h = ${un(l1, "cm")}; oben d = ${un(d2, "cm")}, h = ${un(l2, "cm")}. Welche zwei Volumen addierst du?`,
        `V = π · ${sqn(d1 / 2, "cm")} · ${un(l1, "cm")} + π · ${sqn(d2 / 2, "cm")} · ${un(l2, "cm")} ≈ ${rf(V, 1)} cm³; m ≈ ${rf(V, 1)} cm³ · ${nf(mat.rho)} g/cm³ ≈ ${rf(m, 2)} kg`,
        [W("Teil 1", "", [`π · ${sqn(d1 / 2, "cm")} · ${un(l1, "cm")} ≈ ${rf(PI * sq(d1 / 2) * l1, 1)} cm³`]), W("Teil 2", "", [`π · ${sqn(d2 / 2, "cm")} · ${un(l2, "cm")} ≈ ${rf(PI * sq(d2 / 2) * l2, 1)} cm³`]), W("Masse", "Volumen mal Dichte.", [`≈ ${rf(V * mat.rho, 0)} g ≈ ${rf(m, 2)} kg`])]), hintRetry: `Rechne zuerst das Volumen von Teil 1: π · ${sqn(d1 / 2, "cm")} · ${un(l1, "cm")} ≈ ${rf(PI * sq(d1 / 2) * l1, 1)} cm³. Teil 2 kommt danach dazu.` }],
    };
  }
  const ctx = pick(rng, [
    { key: "kerze", what: "Eine Kerze", name: "Kerze", pack: "Geschenkdose", d: [6, 7, 8], h: [8, 10, 12], dD: [1, 1.5, 2], dH: [1, 1.5, 2] },
    { key: "tabletten", what: "Eine Rolle Brausetabletten", name: "Tabletten", pack: "Röhre", d: [2.5, 2.8, 3], h: [10, 11, 12], dD: [0.4, 0.5], dH: [0.5, 1] },
    { key: "garn", what: "Eine Garnrolle", name: "Garn", pack: "Dose", d: [3, 3.5, 4, 5], h: [4, 5, 6], dD: [1, 2], dH: [1, 1.5] },
    { key: "kaese", what: "Ein runder Käse", name: "Käse", pack: "Schachtel", d: [10, 11, 12, 14], h: [3, 4, 5], dD: [0.5, 1], dH: [0.5, 1] },
    { key: "torte", what: "Eine Torte", name: "Torte", pack: "Tortenbox", d: [24, 26, 28], h: [8, 10, 12], dD: [2, 3, 4], dH: [2, 3, 4] },
  ]);
  const { D, H, d, h } = retry(() => {
    const d0 = pick(rng, ctx.d), h0 = pick(rng, ctx.h);
    return { d: d0, h: h0, D: clean(d0 + pick(rng, ctx.dD)), H: clean(h0 + pick(rng, ctx.dH)) };
  }, (v) => {
    const vp = PI * sq(v.D / 2) * v.H, vi = PI * sq(v.d / 2) * v.h;
    return sameRounded(((roundTo(vp, 1) - roundTo(vi, 1)) / roundTo(vp, 1)) * 100, ((vp - vi) / vp) * 100, 1);
  });
  const Vp = PI * sq(D / 2) * H, Vi = PI * sq(d / 2) * h;
  const p = ((Vp - Vi) / Vp) * 100;
  return {
    context: ctx.key,
    intro: [text(`${ctx.what} (d = ${un(d, "cm")}, h = ${un(h, "cm")}) steckt in einer zylindrischen ${ctx.pack} (innen d = ${un(D, "cm")}, h = ${un(H, "cm")}).`), keyless(packSection(D, H, d, h, ctx.pack, ctx.name))],
    steps: [{ ...st(`Wie viel Prozent des Innenraums der ${ctx.pack} ist Luft? ${R(1)}`, [text("Luftanteil: ", rgap(p, 1, "%", [
      mis((Vi / Vp) * 100, "Das ist der Anteil des Inhalts. Gesucht ist der Rest (Luft).", "Inhalt und Luft ergeben zusammen 100 %."),
      mis(((Vp - Vi) / Vi) * 100, "Beziehe auf das Volumen der Verpackung, nicht des Inhalts.", "Grundwert ist der ganze Innenraum."),
    ]))],
      `Die Verpackung hat innen d = ${un(D, "cm")} und h = ${un(H, "cm")}. Wie viel Volumen bleibt übrig, wenn du den Inhalt abziehst?`,
      `V_Verpackung ≈ ${rf(Vp, 1)} cm³, V_Inhalt ≈ ${rf(Vi, 1)} cm³; Luft ≈ ${rf(Vp - Vi, 1)} cm³ ≈ ${rf(p, 1)} %`,
      [W("Verpackung", "", [`π · ${sqn(D / 2, "cm")} · ${un(H, "cm")} ≈ ${rf(Vp, 1)} cm³`]), W("Inhalt", "", [`π · ${sqn(d / 2, "cm")} · ${un(h, "cm")} ≈ ${rf(Vi, 1)} cm³`]), W("Anteil", "Luft durch Verpackung.", [`${rf(Vp - Vi, 1)} cm³ : ${rf(Vp, 1)} cm³ ≈ ${rf(p, 1)} %`])]), hintRetry: `Rechne zuerst das Volumen der Verpackung: π · ${sqn(D / 2, "cm")} · ${un(H, "cm")} ≈ ${rf(Vp, 1)} cm³. Danach ziehst du das Volumen des Inhalts ab.` }],
  };
}

/** Querschnitt: zylindrische Verpackung (innen D × H) mit dem Inhalt (d × h) auf dem Boden, maßstäblich; Luft bleibt weiß */
function packSection(D: number, H: number, d: number, h: number, packName?: string, name?: string): SketchContent {
  const s = Math.min(4.6 / H, 4.2 / D), W = D * s, Hh = H * s, w = d * s, hh = h * s, x = 2.2, y = 1.2, xi = x + (W - w) / 2;
  // Namen: Verpackung über dem Rand, Inhalt unten im Inhalt unter der Breitenmaßlinie; passt er dort nicht hin, steht er oben mit dabei
  const inside = !!name && w >= name.length * 0.22 + 0.3 && hh >= 1.3;
  const top = packName && name && !inside ? `${packName} mit ${name}` : packName;
  return { t: "sketch", width: x + W + 1.6, height: y + Hh + (top ? 0.9 : 0.5), items: [
    ...(top ? [{ k: "text", at: [x + W / 2, y + Hh + 0.15], text: top, place: "n" } as SketchItem] : []),
    ...(name && inside ? [{ k: "text", at: [xi + w / 2, y + hh * 0.28], text: name, place: "c", color: "accent", bold: true } as SketchItem] : []),
    { k: "rect", at: [x, y], w: W, h: Hh, color: "ink" },
    { k: "rect", at: [xi, y], w, h: hh, fill: "accent", color: "accent" },
    { k: "dim", from: [x, y], to: [x + W, y], offset: -0.7, label: `innen ${un(D, "cm")}` },
    { k: "dim", from: [x + W, y], to: [x + W, y + Hh], offset: -0.7, label: un(H, "cm") },
    // Inhalt: Breite innen quer, Höhe links außerhalb der Verpackung (Hilfslinien vom Inhalt aus)
    { k: "dim", from: [xi, y + hh * 0.6], to: [xi + w, y + hh * 0.6], offset: 0, label: un(d, "cm") },
    { k: "dim", from: [xi, y], to: [xi, y + hh], offset: xi - x + 0.7, label: un(h, "cm") },
  ] };
}

// zylinder-volumen-fehler -----------------------------------------------------------------------------------------

const PUPILS = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Karla", "Levi"];

/** showIf: nur, wenn in Schritt 1 nicht „right“ gewählt (bzw. als Lösung) ist */
const notRight = (choice: Content, right: string): { step: number; equals: number[] } => {
  const options = choice.t === "choice" ? choice.options : [];
  return { step: 0, equals: options.map((_, i) => i).filter((i) => options[i] !== right) };
};

function zylVFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, PUPILS);
  const unit = pick(rng, ["cm", "dm", "m"]);
  const opts = ["richtig gerechnet", "Durchmesser statt Radius eingesetzt", "r · 2 statt r² gerechnet", "Klammer im Taschenrechner vergessen"];
  if (level < 3) {
    const r = pick(rng, [1.5, 2.5, 3, 3.5, 4, 5, 6]), h = randInt(rng, 3, 15), d = 2 * r;
    // etwa 40 % richtig gerechnet; Fehlerart je Stufe überwiegend die aus dem Katalog, aber nicht immer
    const ok = chance(rng, 0.4);
    const kind = ok ? 0 : chance(rng, 0.7) ? level : 3 - level;
    const shownExpr = kind === 0 ? `V = π · ${nf(r)}² · ${nf(h)}` : kind === 1 ? `V = π · ${nf(d)}² · ${nf(h)}` : `V = π · ${nf(r)} · 2 · ${nf(h)}`;
    const shownVal = kind === 0 ? PI * r * r * h : kind === 1 ? PI * d * d * h : PI * r * 2 * h;
    const V = PI * r * r * h;
    const judge = choiceWith(rng, opts[kind], opts.filter((_, i) => i !== kind && i !== 3).map((o) => ({ option: o, message: o === opts[0] ? "Prüfe, welcher Wert für r eingesetzt wurde und ob richtig quadriert wurde." : o === opts[1] ? `Schau genau: Welche Zahl steht für r? Der Radius ist ${nf(r)}.` : "Schau, ob r mit sich selbst oder mit 2 multipliziert wurde." })));
    return {
      intro: [text(`Ein Zylinder hat den Durchmesser ${un(d, unit)} und die Höhe ${un(h, unit)}. Die Rechnung von ${name}:`), { t: "math", tex: `${shownExpr.replace(/·/g, "\\cdot").replace(/,/g, "{,}").replace(/²/g, "^2")} \\approx ${rf(shownVal, 1).replace(",", "{,}").replace(/\s/g, "\\,")}\\ \\text{${unit}}^3` }],
      steps: [
        st("Was ist hier passiert?", [judge],
          `Der Durchmesser ist ${un(d, unit)}. Vergleiche die Rechnung mit V = π · r² · h: Welche Zahl steht für r, und wird sie quadriert?`,
          kind === 0 ? "Die Rechnung stimmt." : kind === 1 ? `Eingesetzt wurde d = ${un(d, unit)} statt r = ${un(r, unit)}.` : `r² = ${un(r, unit)} · ${un(r, unit)}, nicht ${un(r, unit)} · 2.`,
          [W("Radius", `r = ${un(d, unit)} : 2 = ${un(r, unit)}.`), W("Quadrat", `r² = ${un(r, unit)} · ${un(r, unit)} = ${un(r * r, q2(unit))}.`)]),
        // Korrekturschritt immer mit, aber nur nach einer Fehler-Diagnose (showIf) – sonst verrät die Schrittzahl das Urteil
        { ...st(`Berechne das Volumen richtig. ${R(1)}`, [text("V = ", rgap(V, 1, q3(unit), vMistakes(r, h, d)))],
          `Ziehe vom Durchmesser ${un(d, unit)} die Hälfte ab. Was setzt du dann als r ein?`,
          `V = π · ${sqn(r, unit)} · ${un(h, unit)} ≈ ${ru(V, 1, q3(unit))}`,
          [W("Einsetzen", "", [`π · ${sqn(r, unit)} · ${un(h, unit)}`]), W("Ergebnis", "", [`≈ ${rf(V, 1)} ${q3(unit)}`])]), showIf: notRight(judge, opts[0]) },
      ],
    };
  }
  // Stufe 3: falsche Tastenfolge h = V : π · r²
  const r = pick(rng, [1.5, 2.5, 3, 4, 5, 6]), h = pick(rng, [4, 5, 6, 8, 10, 12, 15]);
  const Vg = roundTo(PI * r * r * h, 0);
  const ok = chance(rng, 0.4);
  const kind = ok ? 0 : chance(rng, 0.7) ? 3 : 1;
  const shown = kind === 0 ? Vg / (PI * r * r) : kind === 3 ? (Vg / PI) * r * r : Vg / (PI * 4 * r * r);
  const keys = kind === 0 ? `${nf(Vg)} : ( π · ${nf(r)} x² ) =` : kind === 3 ? `${nf(Vg)} : π · ${nf(r)} x² =` : `${nf(Vg)} : ( π · ${nf(2 * r)} x² ) =`;
  const hh = Vg / (PI * r * r);
  const judge = choiceWith(rng, opts[kind], opts.filter((_, i) => i !== kind && i !== 2).map((o) => ({ option: o, message: o === opts[0] ? `Schätze ab: Passt die Höhe zu r = ${nf(r)} und diesem Volumen? Prüfe Zahl und Klammern.` : o === opts[1] ? "Welche Zahl wurde für r eingesetzt? Schau auch auf die Klammern." : "Achte auf die Tastenfolge: Was rechnet der Taschenrechner zuerst?" })));
  return {
    intro: [text(`Ein Zylinder hat das Volumen ${un(Vg, q3(unit))} und den Durchmesser ${un(2 * r, unit)}. ${name} will die Höhe berechnen und tippt in den Taschenrechner: „${keys}“. Anzeige: ${rf(shown, 2)}.`)],
    steps: [
      st("Was ist hier passiert?", [judge],
        `Der Durchmesser ist ${un(2 * r, unit)}, das Volumen ${un(Vg, q3(unit))}. Was rechnet der Taschenrechner bei dieser Tastenfolge zuerst?`,
        kind === 0 ? "Mit Klammer rechnet der Taschenrechner $V : (\\pi \\cdot r^2)$ – richtig." : kind === 3 ? `Ohne Klammer rechnet der Taschenrechner (${un(Vg, q3(unit))} : π) · ${sqn(r, unit)} – $r^2$ landet im Zähler.` : `Eingetippt wurde der Durchmesser ${un(2 * r, unit)} statt des Radius ${un(r, unit)}.`,
        [W("Formel", `$h = V : (\\pi \\cdot r^2)$ mit r = ${un(2 * r, unit)} : 2 = ${un(r, unit)} – durch die ganze Grundfläche teilen.`), W("Tastenfolge", kind === 0 ? "Mit Klammer und Radius: richtig." : kind === 3 ? "Ohne Klammer wird mit $r^2$ multipliziert statt geteilt." : "Mit d statt r wird die Grundfläche viermal zu groß.")]),
      { ...st(`Berechne die Höhe richtig. ${R(1)}`, [text("h = ", rgap(hh, 1, unit, [mis((Vg / PI) * r * r, "Setze $\\pi \\cdot r^2$ in Klammern."), mis(Vg / (PI * r), "r muss quadriert werden."), mis(Vg / (2 * PI * r), "Teile durch die Grundfläche π · r²."), mis(Vg / (PI * 4 * r * r), "Nimm den Radius, nicht den Durchmesser.")]))],
        `Teile ${un(Vg, q3(unit))} durch die Grundfläche. Welche Höhe kommt heraus?`,
        `h = ${un(Vg, q3(unit))} : (π · ${sqn(r, unit)}) ≈ ${rf(hh, 1)} ${unit}`,
        [W("Grundfläche", "", [`π · ${sqn(r, unit)} ≈ ${ru(PI * r * r, 2, q2(unit))}`]), W("Höhe", "", [`${un(Vg, q3(unit))} : ${ru(PI * r * r, 2, q2(unit))} ≈ ${rf(hh, 1)} ${unit}`])]), showIf: notRight(judge, opts[0]) },
    ],
  };
}

// =====================================================================================================================
// 5.3 Pyramide – Netz und Oberflächeninhalt
// =====================================================================================================================

// pyramide-begriffe ----------------------------------------------------------------------------------------------------

const PYR_MSG: Record<string, string> = {
  Grundfläche: "Die Grundfläche ist das Vieleck unten, auf dem die Pyramide steht.",
  Seitenfläche: "Eine Seitenfläche ist eines der Dreiecke, die zur Spitze laufen.",
  Mantelfläche: "Die Mantelfläche besteht aus allen Seitenflächen zusammen – markiert ist nur ein Teil.",
  Deckfläche: "Eine Pyramide hat keine Deckfläche – oben ist die Spitze.",
  Spitze: "Die Spitze ist die Ecke oben, in der alle Seitenkanten zusammenlaufen.",
  "Fußpunkt der Höhe": "Der Fußpunkt der Höhe liegt in der Grundfläche.",
  Körperhöhe: "Die Körperhöhe geht von der Spitze senkrecht hinunter auf die Grundfläche – sie liegt im Inneren.",
  Seitenhöhe: "Die Seitenhöhe liegt in einer Seitenfläche und steht senkrecht auf einer Grundkante.",
  Seitenkante: "Eine Seitenkante verbindet eine Ecke der Grundfläche mit der Spitze.",
  Grundkante: "Grundkanten sind die Seiten der Grundfläche.",
};

function pyrBegriffe(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const part = pick(rng, ["base", "face", "apex", "h", "hs", "edge", "baseEdge"] as const);
    const names = { base: "Grundfläche", face: "Seitenfläche", apex: "Spitze", h: "Körperhöhe", hs: "Seitenhöhe", edge: "Seitenkante", baseEdge: "Grundkante" };
    const distract: Record<typeof part, string[]> = {
      base: ["Seitenfläche", "Mantelfläche", "Deckfläche"], face: ["Grundfläche", "Mantelfläche", "Deckfläche"], apex: ["Fußpunkt der Höhe", "Grundkante", "Seitenkante"],
      h: ["Seitenhöhe", "Seitenkante", "Grundkante"], hs: ["Körperhöhe", "Seitenkante", "Grundkante"], edge: ["Seitenhöhe", "Grundkante", "Körperhöhe"], baseEdge: ["Seitenkante", "Seitenhöhe", "Körperhöhe"],
    };
    const a = randInt(rng, 3, 6), b = chance(rng, 0.7) ? a : pick(rng, [a - 1, a + 1]), h = randInt(rng, 3, 7);
    const fig = pyramidFig(rectBase(a, b), h, { highlight: part });
    const correct = names[part];
    const isArea = part === "base" || part === "face";
    return {
      steps: [st(`Wie heißt ${isArea ? "die gefärbte Fläche" : part === "apex" ? "der markierte Punkt" : "die rote Strecke"}?`, [fig, choiceWith(rng, correct, distract[part].map((n) => ({ option: n, message: PYR_MSG[n] })))],
        `${part === "base" ? "Die gefärbte Fläche liegt unten und ist ein Vieleck." : part === "face" ? "Die gefärbte Fläche ist eines der Dreiecke, die zur oberen Ecke laufen." : part === "apex" ? "Der markierte Punkt liegt ganz oben, wo die Seitenkanten zusammenlaufen." : part === "edge" ? "Die rote Strecke verbindet eine Ecke unten mit der oberen Ecke." : part === "baseEdge" ? "Die rote Strecke ist eine Seite des Vielecks unten." : part === "h" ? "Die rote Strecke steht senkrecht auf dem Vieleck unten und endet oben." : "Die rote Strecke steht senkrecht auf einer Seite des Vielecks und liegt in einem Dreieck."} Welcher Name aus der Auswahl passt?`,
        `Markiert ist die ${correct}${correct === "Spitze" ? "" : ""}.`,
        [W("Teile", "Grundfläche (unten), Seitenflächen (Dreiecke), Grund- und Seitenkanten, Spitze, Körperhöhe, Seitenhöhe."), W("Hier", `Markiert: ${correct}.`)])],
    };
  }
  if (level === 2) {
    const n = pick(rng, [3, 4, 5, 6, 7, 8]);
    const E = n + 1, K = 2 * n, F = n + 1;
    const nm = `${n}-eckige`;
    const eGap = ngap(E, undefined, [mis(n, "Die Spitze ist auch eine Ecke.", `Die Grundfläche hat ${n} Ecken – dazu kommt die Spitze.`)]);
    const kGap = ngap(K, undefined, [mis(n, "Zähle auch die Seitenkanten, die zur Spitze laufen.", "Es gibt Grundkanten und Seitenkanten."), mis(n + 1, "Von jeder Ecke der Grundfläche läuft eine Seitenkante zur Spitze.")]);
    const fGap = ngap(F, undefined, [mis(n, "Die Grundfläche ist auch eine Fläche.", "Zu den Dreiecken kommt die Grundfläche."), mis(n + 2, "Eine Pyramide hat keine Deckfläche.")]);
    if (chance(rng, 0.6)) {
      const a = pick(rng, [3, 3.5, 4]);
      const fig = pyramidFig(regularBase(n, a), randInt(rng, 4, 7), { s: 1.1 });
      return {
        steps: [st(`Die Pyramide hat eine ${nm} Grundfläche. Zähle Ecken, Kanten und Flächen.`, [fig, text("Ecken: ", eGap, "    Kanten: ", kGap, "    Flächen: ", fGap)],
          `Zähle bei der ${n}-eckigen Grundfläche erst die ${n} Ecken, dann die ${n} Seitenkanten zur Spitze.`,
          `Ecken: ${n} + 1 = ${E}; Kanten: ${n} + ${n} = ${K}; Flächen: ${n} + 1 = ${F}`,
          [W("Ecken", `${n} Ecken unten plus Spitze.`, [`${n} + 1 = ${E}`]), W("Kanten", `${n} Grundkanten und ${n} Seitenkanten.`, [`${n} + ${n} = ${K}`]), W("Flächen", `${n} Seitenflächen und die Grundfläche.`, [`${n} + 1 = ${F}`])])],
      };
    }
    const given = pick(rng, ["E", "K", "F"] as const);
    const nn = randInt(rng, 3, 12);
    const E2 = nn + 1, K2 = 2 * nn, F2 = nn + 1;
    const val = given === "E" ? E2 : given === "K" ? K2 : F2;
    const word = { E: "Ecken", K: "Kanten", F: "Flächen" }[given];
    const nGap = ngap(nn, undefined, given === "K" ? [mis(K2, "Die Hälfte der Kanten liegt in der Grundfläche.", "Kanten = Grundkanten + Seitenkanten, beide gleich viele."), mis(K2 - 1, "Die Hälfte der Kanten liegt in der Grundfläche.")] : [mis(val, `Die Spitze (bzw. die Grundfläche) zählt bei den ${word} mit.`, "Ziehe eins ab.")]);
    const parts: Inline[] = ["Grundfläche: ", nGap, "-Eck    "];
    if (given !== "E") parts.push("Ecken: ", ngap(E2, undefined, [mis(nn, "Die Spitze ist auch eine Ecke.")]), "    ");
    if (given !== "K") parts.push("Kanten: ", ngap(K2, undefined, [mis(nn, "Zähle auch die Seitenkanten.")]), "    ");
    if (given !== "F") parts.push("Flächen: ", ngap(F2, undefined, [mis(nn, "Die Grundfläche zählt mit.")]));
    return {
      steps: [st(`Eine Pyramide hat ${val} ${word}. Welche Grundfläche hat sie, und wie viele ${given === "E" ? "Kanten und Flächen" : given === "K" ? "Ecken und Flächen" : "Ecken und Kanten"} hat sie?`, [text(...parts)],
        given === "F" ? `Eine Pyramide hat die Grundfläche und für jede Ecke der Grundfläche eine dreieckige Seitenfläche. Wie viele Ecken muss die Grundfläche haben, damit es ${val} Flächen sind?`
          : given === "E" ? `Eine Pyramide hat die Spitze und die Ecken der Grundfläche. Wie viele Ecken hat die Grundfläche, wenn es insgesamt ${val} Ecken sind?`
          : `Von jeder Ecke der Grundfläche läuft eine Seitenkante zur Spitze, dazu kommen die Kanten der Grundfläche. Wie viele Ecken hat die Grundfläche, wenn es ${val} Kanten sind?`,
        `Grundfläche: ${nn}-Eck; Ecken ${E2}, Kanten ${K2}, Flächen ${F2}`,
        [W("Zurückrechnen", given === "K" ? `${K2} Kanten = 2 · n, also n = ${nn}.` : `${val} ${word} = n + 1, also n = ${nn}.`), W("Rest", "", [`Ecken ${E2}, Kanten ${K2}, Flächen ${F2}`])])],
    };
  }
  const n = randInt(rng, 7, 60);
  const reverse = chance(rng, 0.5);
  const step2 = reverse
    ? st(`Eine Pyramide hat ${2 * n} Kanten. Welche Grundfläche hat sie, und wie viele Ecken und Flächen?`, [text("Grundfläche: ", ngap(n, undefined, [mis(2 * n, "Die Hälfte der Kanten sind Grundkanten.", "Kanten = 2n.")]), "-Eck    Ecken: ", ngap(n + 1, undefined, [mis(n, "Die Spitze fehlt.")]), "    Flächen: ", ngap(n + 1, undefined, [mis(n, "Die Grundfläche fehlt.")]))],
      `Teile die ${2 * n} Kanten durch 2. Wie viele Ecken hat die Grundfläche dann?`,
      `2n = ${2 * n} → n = ${n}; Ecken ${n + 1}, Flächen ${n + 1}`,
      [W("Rückwärts", "", [`2n = ${2 * n} → n = ${n}`]), W("Einsetzen", "", [`Ecken ${n + 1}, Flächen ${n + 1}`])])
    : null;
  return {
    steps: [
      st("Eine Pyramide hat eine n-eckige Grundfläche. Gib die Anzahl der Ecken, Kanten und Flächen als Term an.", [text("Ecken: ", term("n+1", ["n"], [{ term: "n", message: "Die Spitze ist auch eine Ecke." }]), "    Kanten: ", term("2n", ["n"], [{ term: "n", message: "Zu den n Grundkanten kommen die Seitenkanten." }, { term: "n+1", message: "Von jeder der n Ecken läuft eine Seitenkante zur Spitze." }]), "    Flächen: ", term("n+1", ["n"], [{ term: "n", message: "Die Grundfläche zählt auch als Fläche." }, { term: "n+2", message: "Eine Pyramide hat keine Deckfläche." }]))],
        "Setze für n eine kleine Zahl wie 3 oder 4 ein und zähle Ecken, Kanten und Flächen. Welche Terme passen dann zu jedem n?",
        "Ecken n + 1, Kanten 2n, Flächen n + 1",
        [W("Ecken", "n Ecken unten plus Spitze.", ["n + 1"]), W("Kanten", "n Grundkanten plus n Seitenkanten.", ["2n"]), W("Flächen", "n Dreiecke plus Grundfläche.", ["n + 1"])]),
      step2 ?? st(`Eine Pyramide hat eine ${n}-eckige Grundfläche. Setze ein.`, [text("Ecken: ", ngap(n + 1, undefined, [mis(n, "Die Spitze fehlt.")]), "    Kanten: ", ngap(2 * n, undefined, [mis(n, "Die Seitenkanten fehlen.")]), "    Flächen: ", ngap(n + 1, undefined, [mis(n, "Die Grundfläche fehlt.")]))],
        `Setze n = ${n} in deine Terme ein.`,
        `Ecken ${n + 1}, Kanten ${2 * n}, Flächen ${n + 1}`,
        [W("Einsetzen", `n = ${n}`), W("Ergebnis", "", [`Ecken ${n + 1}, Kanten ${2 * n}, Flächen ${n + 1}`])]),
    ],
  };
}

// pyramide-netz -----------------------------------------------------------------------------------------------------

/** Pyramidennetz als Elemente: Grundfläche (gefüllt) + Dreiecke; extra = weitere Dreiecke */
function pyrNetItems(base: Pt[], t: (number | null)[], extra: Pt[][] = []): FigureItem[] {
  const c = centroid(base);
  const items: FigureItem[] = [{ k: "polygon", points: base.map(rp), fill: true }];
  base.forEach((p, i) => { const ti = t[i]; if (ti !== null) items.push({ k: "polygon", points: triOnEdge(p, base[(i + 1) % base.length], c, ti) }); });
  for (const tri of extra) items.push({ k: "polygon", points: tri });
  return items;
}

/** Seitenhöhe (Kästchen) für regelmäßige Grundfläche: Inkreisradius ρ und Körperhöhe hK */
const apothem = (n: number, a: number) => a / (2 * Math.tan(Math.PI / n));

function pyrNetz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [3, 4, 4, 5, 6]);
    const a = 2.2, hK = pick(rng, [2.4, 2.8, 3.2]);
    const t = Math.sqrt(hK * hK + apothem(n, a) ** 2);
    const base = regularBase(n, a);
    const kinds = shuffle(rng, ["ok", ...shuffle(rng, ["wrongN", "missing", "extra"]).slice(0, 2)]);
    const cardOf = (k: string): Content => {
      if (k === "wrongN") { const m = n === 3 ? 4 : pick(rng, [n - 1, n + 1]); const b2 = regularBase(m, a); return card(pyrNetItems(b2, b2.map(() => Math.sqrt(hK * hK + apothem(m, a) ** 2)))); }
      if (k === "missing") { const miss = randInt(rng, 0, n - 1); return card(pyrNetItems(base, base.map((_, i) => (i === miss ? null : t)))); }
      if (k === "extra") {
        const tri = triOnEdge(base[0], base[1], centroid(base), t);
        const s = Math.hypot(t, a / 2);
        const more = triOnSide(tri[1], tri[2], a, s, tri[0]);
        return card(pyrNetItems(base, base.map(() => t), [more]));
      }
      return card(pyrNetItems(base, base.map(() => t)));
    };
    const cards = kinds.map(cardOf);
    const msg: Record<string, string> = {
      wrongN: "Zähle die Ecken der Grundfläche: Sie passt nicht zur Pyramide.",
      missing: "Hier fehlt eine Seitenfläche – an jeder Grundkante braucht es ein Dreieck.",
      extra: "Hier ist ein Dreieck zu viel: Die Pyramide hat nur so viele Seitenflächen, wie die Grundfläche Kanten hat.",
    };
    const names = ["A", "B", "C"];
    return {
      intro: [text(`Die Pyramide hat ${n === 3 ? "ein gleichseitiges Dreieck" : n === 4 ? "ein Quadrat" : `ein regelmäßiges ${n}-Eck`} als Grundfläche.`), keyLike(figure(pyramidItems(regularBase(n, 3), 4.5, { s: 0.55 }).items, 0.4), pyramidFig(regularBase(n, 3), 4.5, { s: 1 }))],
      steps: [st("Welches Netz gehört zu dieser Pyramide?", [framedChoice({ t: "choice", options: names, answer: [kinds.indexOf("ok")], cards, mistakes: kinds.flatMap((k, i) => (k === "ok" ? [] : [{ option: i, message: msg[k] }])) })],
        `Die Grundfläche hat ${n === 3 ? "drei" : n === 4 ? "vier" : n === 5 ? "fünf" : "sechs"} Ecken. Wie viele Dreiecke müssen an ihren Kanten hängen?`,
        `Passend ist Netz ${names[kinds.indexOf("ok")]}: ${n}-Eck mit ${n} Dreiecken.`,
        [W("Grundfläche", `${n}-Eck.`), W("Seitenflächen", `An jeder der ${n} Kanten ein Dreieck.`)])],
    };
  }
  if (level === 2) {
    // Netz-Baukasten als Auswahl: an welchen Stellen kann die fehlende Seitenfläche liegen?
    const a = pick(rng, [2.4, 2.8, 3]), bb = chance(rng, 0.5) ? a : pick(rng, [2, 3.4, 3.6]);
    const hK = pick(rng, [2.2, 2.6, 3]);
    const base: Pt[] = ([[0, 0], [a, 0], [a, bb], [0, bb]] as Pt[]).map(rp);
    const lens = [a, bb, a, bb];
    const tOf = (i: number) => Math.hypot(hK, (i % 2 === 0 ? bb : a) / 2);
    const s = Math.hypot(tOf(0), a / 2); // Seitenkante
    const m = randInt(rng, 0, 3);
    const c = centroid(base);
    const tris = base.map((p, i) => (i === m ? null : triOnEdge(p, base[(i + 1) % 4], c, tOf(i))));
    const cands: { pts: Pt[]; ok: boolean; msg: string }[] = [];
    cands.push({ pts: triOnEdge(base[m], base[(m + 1) % 4], c, tOf(m)), ok: true, msg: "" });
    // Nachbar hinter der Ecke base[m+1] (Dreieck an Kante m+1) bzw. vor base[m] (Dreieck an Kante m−1)
    const j = (m + 1) % 4, jm = (m + 3) % 4;
    const triJ = tris[j]!, triJm = tris[jm]!;
    const nearJ = triOnSide(base[j], triJ[2], lens[m], s, base[(j + 1) % 4]);
    const nearJm = triOnSide(base[m], triJm[2], lens[m], s, base[jm]);
    const useJ = chance(rng, 0.5);
    cands.push({ pts: useJ ? nearJ : nearJm, ok: true, msg: "" });
    // falsch: an der anderen Seitenkante des Nachbardreiecks – dort liegt beim Falten schon eine Seitenfläche
    const farJ = triOnSide(base[(j + 1) % 4], triJ[2], lens[m], s, base[j]);
    const farJm = triOnSide(base[jm], triJm[2], lens[m], s, base[m]);
    cands.push({ pts: useJ ? farJ : farJm, ok: false, msg: "Hier landet das Dreieck beim Falten auf einer Seitenfläche, die schon da ist." });
    if (chance(rng, 0.4)) cands.push({ pts: useJ ? nearJm : nearJ, ok: true, msg: "" });
    const labels = shuffle(rng, cands.map((_, i) => String(i + 1)));
    const items: FigureItem[] = [{ k: "polygon", points: base, fill: true }, ...tris.filter((x): x is Pt[] => !!x).map((p) => ({ k: "polygon", points: p }) as FigureItem)];
    cands.forEach((cd, i) => {
      items.push(...cd.pts.map((p, k) => ({ k: "segment", from: p, to: cd.pts[(k + 1) % 3], dashed: true, color: "coral" }) as FigureItem), { k: "text", at: rp(centroid(cd.pts)), text: labels[i] });
    });
    const order = cands.map((_, i) => i).sort((x, y) => Number(labels[x]) - Number(labels[y]));
    return {
      intro: [text(`Im Netz einer Pyramide mit ${a === bb ? "quadratischer" : "rechteckiger"} Grundfläche fehlt eine Seitenfläche. Gestrichelt sind mögliche Stellen eingezeichnet.`)],
      steps: [st("An welchen Stellen kann das fehlende Dreieck liegen, damit beim Falten eine Pyramide entsteht? Wähle alle passenden.",
        [figure(items, 1), multiWith(rng, order.map((ci) => ({ option: `Stelle ${labels[ci]}`, correct: cands[ci].ok, message: cands[ci].ok ? "Es gibt noch eine passende Stelle. Denk ans Falten: Auch an einer Seitenkante kann das Dreieck hängen." : cands[ci].msg })), true)],
        `Eine Grundkante hat noch kein Dreieck. Prüfe jede der ${cands.length} Stellen einzeln: Landet das Dreieck beim Falten an dieser Grundkante?`,
        `Passend: ${order.filter((ci) => cands[ci].ok).map((ci) => "Stelle " + labels[ci]).join(", ")}.`,
        [W("Freie Kante", "An der Grundkante ohne Dreieck fehlt die Seitenfläche."), W("Falten", "Das Dreieck kann direkt dort hängen oder an der Seitenkante des Nachbardreiecks, die beim Falten zu dieser Ecke kommt.")])],
    };
  }
  // Stufe 3: Netze nach ihrem Flächeninhalt ordnen
  const specs = retry(() => shuffle(rng, [
    { a: pick(rng, [2, 2.5, 3]), hs: pick(rng, [4, 4.5, 5]) },
    { a: pick(rng, [3.5, 4]), hs: pick(rng, [2.5, 3]) },
    { a: pick(rng, [3, 3.5]), hs: pick(rng, [3, 3.5, 4]) },
  ]), (sp) => {
    const O = sp.map((x) => x.a * x.a + 2 * x.a * x.hs);
    const sorted = [...O].sort((x, y) => x - y);
    const ord = [0, 1, 2].sort((x, y) => O[x] - O[y]).join();
    return ord !== "0,1,2" && sorted[1] - sorted[0] >= 1.5 && sorted[2] - sorted[1] >= 1.5 && sp.every((x) => x.hs > x.a / 2 + 0.4);
  });
  const names = ["A", "B", "C"];
  const O = specs.map((x) => x.a * x.a + 2 * x.a * x.hs);
  const answer = [0, 1, 2].sort((x, y) => O[x] - O[y]);
  const items: FigureItem[] = [];
  let x0 = 0;
  specs.forEach((sp, i) => {
    const w = sp.a + 2 * sp.hs;
    const base: Pt[] = ([[x0 + sp.hs, sp.hs], [x0 + sp.hs + sp.a, sp.hs], [x0 + sp.hs + sp.a, sp.hs + sp.a], [x0 + sp.hs, sp.hs + sp.a]] as Pt[]).map(rp);
    items.push(...pyrNetItems(base, [sp.hs, sp.hs, sp.hs, sp.hs]));
    items.push({ k: "text", at: rp(centroid(base)), text: names[i] });
    x0 += w + 0.8;
  });
  const byA = [0, 1, 2].sort((x, y) => specs[x].a - specs[y].a);
  const byH = [0, 1, 2].sort((x, y) => specs[x].hs - specs[y].hs);
  const mistakes = [
    ...(byA.join() !== answer.join() && new Set(specs.map((s2) => s2.a)).size === 3 ? [{ order: byA, message: "Du hast nur nach der Grundkante geordnet. Die Seitenflächen zählen auch." }] : []),
    ...(byH.join() !== answer.join() && byH.join() !== byA.join() && new Set(specs.map((s2) => s2.hs)).size === 3 ? [{ order: byH, message: "Du hast nur nach der Seitenhöhe geordnet. Rechne $O = a^2 + 2 \\cdot a \\cdot h_a$ aus." }] : []),
  ];
  const sortNode: Content = mistakes.length ? { t: "sort", items: names.map((n) => `Netz ${n}`), answer, direction: "vom kleinsten zum größten Flächeninhalt", mistakes } : { t: "sort", items: names.map((n) => `Netz ${n}`), answer, direction: "vom kleinsten zum größten Flächeninhalt" };
  return {
    intro: [text("Drei Netze quadratischer Pyramiden (Maße in cm). Schätze zuerst – dann rechne nach."), figure(items, 1),
      table([["Netz"], ["a"], ["$h_a$"]], specs.map((sp, i) => [[names[i]], [un(sp.a, "cm")], [un(sp.hs, "cm")]]))],
    steps: [st("Ordne die Netze nach ihrem Flächeninhalt.", [sortNode],
      `Rechne für Netz A: a = ${un(specs[0].a, "cm")} und hₐ = ${un(specs[0].hs, "cm")}. Wie groß wird a² + 2 · a · hₐ?`,
      specs.map((sp, i) => `${names[i]}: ${sqn(sp.a, "cm")} + 2 · ${un(sp.a, "cm")} · ${un(sp.hs, "cm")} = ${un(O[i], "cm²")}`).join("; "),
      [W("Formel", "$O = a^2 + 2 \\cdot a \\cdot h_a$"), W("Rechnen", "", specs.map((_, i) => `${names[i]}: ${nf(O[i])} cm²`))])],
  };
}

// pyramide-schraegbild -------------------------------------------------------------------------------------------------

/** Grundfläche ABCD (Rechteck a × b) im Karo-Schrägbild auf Gitterpunkten; A = at (vorn links) */
function schraegBase(at: Pt, a: number, b: number): { A: Pt; B: Pt; C: Pt; D: Pt; F: Pt } {
  const A = at, B: Pt = [at[0] + a, at[1]], D: Pt = [at[0] + b / 2, at[1] - b / 2], C: Pt = [B[0] + b / 2, B[1] - b / 2];
  return { A, B, C, D, F: [at[0] + a / 2 + b / 4, at[1] - b / 4] };
}

/** verdeckte Grundkanten der fertigen Pyramide (Spitze über apex) bestimmen */
function hiddenBaseEdges(a: number, b: number, h: number, apexXZ: Pt): boolean[] {
  const d = drawSolid({ k: "solid", shape: "pyramid", at: [0, 0], base: [[0, 0], [a, 0], [a, b], [0, b]], h, apex: apexXZ });
  const P = (x: number, z: number): Pt => [x + z / 2, -z / 2];
  const corners = [P(0, 0), P(a, 0), P(a, b), P(0, b)];
  const near = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
  return corners.map((p, i) => {
    const q = corners[(i + 1) % 4];
    const e = d.edges.find((ed) => (near(ed.points[0], p) && near(ed.points[1], q)) || (near(ed.points[0], q) && near(ed.points[1], p)));
    return e ? e.hidden : false;
  });
}

function pyrSchraeg(level: Level, rng: Rng): Draft {
  const note = (f: number, u: string) => `1 Kästchen ≙ ${nf(f)} ${u}. Nach hinten verlaufende Kanten zeichnet man schräg: ${nf(2 * f)} ${u} Tiefe ≙ 1 Kästchendiagonale (1 nach rechts, 1 nach oben).`;
  const unitNote = note(1, "cm");
  const baseItems = (A: Pt, B: Pt, C: Pt, D: Pt, hidden: boolean[], names = true): FigureItem[] => {
    const pts = [A, B, C, D];
    const out: FigureItem[] = pts.map((p, i) => ({ k: "segment", from: p, to: pts[(i + 1) % 4], ...(hidden[i] ? { dashed: true } : {}) }) as FigureItem);
    if (names) out.push({ k: "text", at: [A[0] - 0.6, A[1] + 0.5], text: "A" }, { k: "text", at: [B[0] + 0.6, B[1] + 0.5], text: "B" }, { k: "text", at: [C[0] + 0.6, C[1] - 0.4], text: "C" }, { k: "text", at: [D[0] - 0.6, D[1] - 0.4], text: "D" });
    return out;
  };
  const fig = (items: FigureItem[], W: number, H: number, place: Extract<Content, { t: "figure" }>["place"]): Content => ({ t: "figure", width: W, height: H, grid: true, items, place });
  if (level === 1 || (level === 2 && chance(rng, 0.5))) {
    const b = pick(rng, [4, 8]), a = level === 1 ? b : pick(rng, [4, 6, 8, 10].filter((x) => x !== b)), h = randInt(rng, 3, 9);
    const sc = pick(rng, [{ f: 1, u: "cm" }, { f: 1, u: "m" }, { f: 10, u: "cm" }, { f: 0.5, u: "m" }]);
    const H = h + b / 2 + 3, A: Pt = [randInt(rng, 1, 3), H - 1.5 < h + b / 4 + 2 ? h + b / 4 + 2 : H - 2];
    A[1] = Math.round(A[1]);
    const { B, C, D, F } = schraegBase(A, a, b);
    const S: Pt = [F[0], F[1] - h];
    const Wd = A[0] + a + b / 2 + 2, Hd = A[1] + 2;
    const hidden = hiddenBaseEdges(a, b, h, [a / 2, b / 2]);
    const items = baseItems(A, B, C, D, hidden);
    if (level === 1) items.push({ k: "segment", from: A, to: C, dashed: true, color: "muted" }, { k: "segment", from: B, to: D, dashed: true, color: "muted" });
    const ms = [
      { at: [A[0], A[1] - h] as Pt, message: "Die Spitze liegt über der Mitte der Grundfläche, nicht über der Ecke A.", why: "Bei einer geraden Pyramide steht die Höhe im Schnittpunkt der Diagonalen." },
      { at: [(A[0] + B[0]) / 2, A[1] - h] as Pt, message: "Die Mitte der Grundfläche liegt im Schrägbild weiter hinten: im Schnittpunkt der Diagonalen.", why: "Die Mitte der vorderen Kante ist nicht die Mitte der Grundfläche." },
      { at: F, message: "Von diesem Punkt aus geht es noch um die Höhe senkrecht nach oben." },
      { at: [F[0], F[1] - h / 2] as Pt, message: "Senkrechte Strecken werden in voller Länge gezeichnet – nur die Tiefe wird verkürzt." },
    ].filter((m) => Number.isInteger(m.at[0]) && Number.isInteger(m.at[1]) && m.at[1] >= 0 && !(m.at[0] === S[0] && m.at[1] === S[1]));
    const solItems: FigureItem[] = level === 1 ? [...items] : [...items,
      { k: "segment", from: A, to: C, dashed: true, color: "muted" }, { k: "segment", from: B, to: D, dashed: true, color: "muted" }];
    solItems.push({ k: "segment", from: F, to: S, color: "coral" }, { k: "point", at: S });
    const solFig = fig(solItems, Wd, Hd, []);
    return {
      intro: [text(`Die ${a === b ? "quadratische" : "rechteckige"} Grundfläche ABCD (a = ${un(a * sc.f, sc.u)}, b = ${un(b * sc.f, sc.u)}) einer geraden Pyramide ist im Schrägbild gezeichnet. Die Pyramide ist ${un(h * sc.f, sc.u)} hoch. ${note(sc.f, sc.u)}`)],
      steps: [st("Setze die Spitze S.", [fig(items, Wd, Hd, [{ gap: "gridpoint", label: "S", answer: S, mistakes: ms }])],
        level === 1 ? `Die Grundfläche ist ${a === b ? "quadratisch" : "rechteckig"} und die Pyramide ${un(h * sc.f, sc.u)} hoch. Wo treffen sich die Diagonalen, und wie viele Kästchen gehst du von dort nach oben?` : `Die Grundfläche hat a = ${un(a * sc.f, sc.u)} und b = ${un(b * sc.f, sc.u)}. Wo liegt ihr Mittelpunkt, und wie hoch liegt die obere Ecke darüber?`,
        `Mitte der Grundfläche (Diagonalenschnittpunkt), von dort ${h} Kästchen (${un(h * sc.f, sc.u)}) senkrecht nach oben.`,
        [W("Fußpunkt", "Schnittpunkt der Diagonalen AC und BD."), { title: "Höhe", text: `Senkrecht, in voller Länge: ${h} Kästchen nach oben.`, show: [solFig] }])],
    };
  }
  if (level === 2) {
    const a = pick(rng, [3, 4, 5, 6, 7, 8]), b = pick(rng, [2, 4, 6, 8]);
    const A: Pt = [2, b + 3];
    const { B, C, D } = schraegBase(A, a, b);
    const items: FigureItem[] = [{ k: "segment", from: A, to: B }, { k: "segment", from: B, to: C }, { k: "text", at: [A[0] - 0.6, A[1] + 0.5], text: "A" }, { k: "text", at: [B[0] + 0.6, B[1] + 0.5], text: "B" }, { k: "text", at: [C[0] + 0.6, C[1] - 0.4], text: "C" }];
    const Wd = A[0] + a + b / 2 + 2, Hd = A[1] + 2;
    const ms = [
      { at: [A[0] + b, A[1] - b] as Pt, message: "Nach hinten wird nur halb so lang gezeichnet.", why: `Die Kante AD ist ${un(b, "cm")} lang; im Schrägbild werden daraus nur ${nf(b / 2)} Kästchendiagonalen.` },
      { at: [A[0], A[1] - b / 2] as Pt, message: "Nach hinten verlaufende Kanten zeichnet man schräg (unter 45°), nicht senkrecht." },
      { at: [A[0], A[1] - b] as Pt, message: "Nach hinten verlaufende Kanten zeichnet man schräg und halb so lang." },
    ].filter((m) => m.at[1] >= 0);
    const solItems: FigureItem[] = [...items, { k: "segment", from: C, to: D }, { k: "segment", from: D, to: A }, { k: "point", at: D }, { k: "text", at: [D[0] - 0.6, D[1] - 0.4], text: "D" }];
    const solFig = fig(solItems, Wd, Hd, []);
    return {
      intro: [text(`Das Rechteck ABCD (a = ${un(a, "cm")}, b = ${un(b, "cm")}) ist die Grundfläche einer Pyramide. Im Schrägbild fehlt noch die Ecke D. ${unitNote}`)],
      steps: [st("Setze die Ecke D.", [fig(items, Wd, Hd, [{ gap: "gridpoint", label: "D", answer: D, mistakes: ms }])],
        `Die Kante AD ist ${un(b, "cm")} lang und parallel zu BC. Wie viele Kästchen nach rechts und nach oben brauchst du dafür?`,
        "D liegt so zu A wie C zu B: gleiche Richtung, gleiche Länge.",
        [W("Parallel", "Gegenüberliegende Seiten des Rechtecks bleiben im Schrägbild parallel und gleich lang."), { title: "Verschieben", text: `Von A aus ${b / 2} Kästchen nach rechts und ${b / 2} nach oben.`, show: [solFig] }])],
    };
  }
  // Stufe 3: schiefe Pyramide (Spitze über einem genannten Punkt) oder Pyramide im Würfel
  if (chance(rng, 0.65)) {
    const a = pick(rng, [4, 6, 8]), b = pick(rng, [4, 8]), h = randInt(rng, 3, 7);
    const A: Pt = [2, h + b / 2 + 2];
    const { B, C, D } = schraegBase(A, a, b);
    const spots: { name: string; p: Pt; xz: Pt }[] = ([
      { name: "der Ecke D", p: D, xz: [0, b] }, { name: "der Ecke C", p: C, xz: [a, b] }, { name: "der Ecke B", p: B, xz: [a, 0] },
      { name: "der Mitte der Kante CD", p: [(C[0] + D[0]) / 2, C[1]], xz: [a / 2, b] }, { name: "der Mitte der Kante BC", p: [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], xz: [a, b / 2] },
      { name: "der Mitte der Kante AD", p: [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2], xz: [0, b / 2] },
    ] as { name: string; p: Pt; xz: Pt }[]).filter((x) => Number.isInteger(x.p[0]) && Number.isInteger(x.p[1]));
    const sp = pick(rng, spots);
    const S: Pt = [sp.p[0], sp.p[1] - h];
    const hidden = hiddenBaseEdges(a, b, h, sp.xz);
    const items: FigureItem[] = [];
    const pts = [A, B, C, D];
    pts.forEach((p, i) => items.push({ k: "segment", from: p, to: pts[(i + 1) % 4], ...(hidden[i] ? { dashed: true } : {}) } as FigureItem));
    items.push({ k: "text", at: [A[0] - 0.6, A[1] + 0.5], text: "A" }, { k: "text", at: [B[0] + 0.6, B[1] + 0.5], text: "B" }, { k: "text", at: [C[0] + 0.6, C[1] - 0.4], text: "C" }, { k: "text", at: [D[0] - 0.6, D[1] - 0.4], text: "D" });
    const Wd = A[0] + a + b / 2 + 2, Hd = A[1] + 2;
    const F = schraegBase(A, a, b).F;
    const ms = [
      { at: sp.p, message: "Die Spitze liegt über diesem Punkt – noch die Höhe nach oben gehen." },
      { at: [F[0], F[1] - h] as Pt, message: "Diese Pyramide ist schief: Die Spitze liegt nicht über der Mitte." },
      { at: [A[0], A[1] - h] as Pt, message: "Lies noch einmal, über welchem Punkt die Spitze liegt." },
    ].filter((m) => Number.isInteger(m.at[0]) && Number.isInteger(m.at[1]) && !(m.at[0] === S[0] && m.at[1] === S[1]));
    const solItems: FigureItem[] = [...items, { k: "segment", from: sp.p, to: S, color: "coral" }, { k: "point", at: S }];
    const solFig = fig(solItems, Wd, Hd, []);
    return {
      intro: [text(`ABCD (a = ${un(a, "cm")}, b = ${un(b, "cm")}) ist die Grundfläche einer schiefen Pyramide. Ihre Spitze S liegt ${un(h, "cm")} senkrecht über ${sp.name}. ${unitNote}`)],
      steps: [st("Setze die Spitze S.", [fig(items, Wd, Hd, [{ gap: "gridpoint", label: "S", answer: S, mistakes: ms }])],
        `Die Spitze liegt ${un(h, "cm")} senkrecht über ${sp.name}. Wo liegt dieser Punkt im Schrägbild, und wie weit nach oben?`,
        `Über ${sp.name}, ${h} Kästchen senkrecht nach oben.`,
        [W("Fußpunkt", `Der Fußpunkt der Höhe ist ${sp.name.replace("der ", "die ").replace("die Mitte", "die Mitte")}.`), { title: "Höhe", text: `${h} Kästchen senkrecht nach oben.`, show: [solFig] }])],
    };
  }
  const a = pick(rng, [4, 8]);
  const A: Pt = [2, a + a / 2 + 2];
  const { B, C, D, F } = schraegBase(A, a, a);
  const up = (p: Pt): Pt => [p[0], p[1] - a];
  const [E, Fp, G, Hh] = [up(A), up(B), up(C), up(D)];
  const cubeEdges: [Pt, Pt, boolean][] = [[A, B, false], [B, C, false], [C, D, true], [D, A, true], [E, Fp, false], [Fp, G, false], [G, Hh, false], [Hh, E, false], [A, E, false], [B, Fp, false], [C, G, false], [D, Hh, true]];
  const items: FigureItem[] = cubeEdges.map(([p, q, hid]) => ({ k: "segment", from: p, to: q, ...(hid ? { dashed: true } : {}) }) as FigureItem);
  const lab = (p: Pt, t: string, dx: number, dy: number): FigureItem => ({ k: "text", at: [p[0] + dx, p[1] + dy], text: t });
  items.push(lab(A, "A", -0.6, 0.5), lab(B, "B", 0.6, 0.5), lab(C, "C", 0.6, -0.4), lab(D, "D", -0.6, -0.4), lab(E, "E", -0.6, 0), lab(Fp, "F", 0.6, 0.3), lab(G, "G", 0.6, -0.4), lab(Hh, "H", -0.6, -0.4));
  const target = pick(rng, [
    { name: "im Mittelpunkt der Deckfläche EFGH", p: [F[0], F[1] - a] as Pt },
    { name: "in der Ecke G der Deckfläche (genau über C)", p: G },
    { name: "in der Ecke H der Deckfläche (genau über D)", p: Hh },
    { name: "in der Mitte der Kante EF", p: [(E[0] + Fp[0]) / 2, E[1]] as Pt },
    { name: "in der Mitte der Kante GH", p: [(G[0] + Hh[0]) / 2, G[1]] as Pt },
    { name: "in der Mitte der Kante FG", p: [(Fp[0] + G[0]) / 2, (Fp[1] + G[1]) / 2] as Pt },
  ].filter((t) => Number.isInteger(t.p[0]) && Number.isInteger(t.p[1])));
  const Wd = A[0] + a + a / 2 + 2, Hd = A[1] + 2;
  const ms = [
    { at: F, message: "Die Spitze liegt oben in der Deckfläche des Würfels, nicht in der Grundfläche." },
    { at: [(A[0] + B[0]) / 2, A[1]] as Pt, message: "Die Spitze liegt oben am Würfel." },
  ].filter((m) => Number.isInteger(m.at[0]) && Number.isInteger(m.at[1]) && !(m.at[0] === target.p[0] && m.at[1] === target.p[1]));
  const solItems: FigureItem[] = [...items, { k: "point", at: target.p }];
  const solFig = fig(solItems, Wd, Hd, []);
  return {
    intro: [text(`In einem Würfel (Kantenlänge ${un(a, "cm")}) steht eine Pyramide mit der Grundfläche ABCD. Ihre Spitze S liegt ${target.name}. ${unitNote}`)],
    steps: [st("Setze die Spitze S.", [fig(items, Wd, Hd, [{ gap: "gridpoint", label: "S", answer: target.p, mistakes: ms }])],
      `Der Würfel ist ${un(a, "cm")} hoch, die Spitze liegt ${target.name}. Wo findest du diesen Punkt?`,
      `S liegt ${target.name}.`,
      [W("Höhe", `Die Pyramide ist so hoch wie der Würfel: ${un(a, "cm")}.`), { title: "Punkt", text: `S liegt ${target.name}.`, show: [solFig] }])],
  };
}

// pyramide-hoehen ------------------------------------------------------------------------------------------------------

function pyrHoehen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  if (level === 1) {
    const a = pick(rng, [4, 5, 6, 7, 8, 9, 10, 12, 14, 16]), h = randInt(rng, 3, 15);
    const hs = Math.sqrt(h * h + sq(a / 2));
    const fig = pyramidFig(squareBase(a), h, { show: ["triangle"], labels: { a: `a = ${un(a, unit)}`, h: `h = ${un(h, unit)}`, hs: "hₐ" } });
    return {
      steps: [st(`Berechne die Seitenhöhe hₐ der quadratischen Pyramide mit dem rot gestrichelten Stützdreieck. ${R(1)}`,
        [fig, text("$\\frac{a}{2}$ = ", ngap(a / 2, unit, [mis(a, "Im Stützdreieck liegt nur die halbe Grundkante.", "Der Fußpunkt der Höhe liegt in der Mitte – bis zur Kante ist es a : 2.")])),
          text("$h_a$ = ", rgap(hs, 1, unit, [
            mis(Math.sqrt(h * h + a * a), "Nimm die halbe Grundkante a : 2 als Kathete.", "Das Stützdreieck reicht von der Mitte der Grundfläche bis zur Kante: a : 2."),
            mis(h + a / 2, "Im rechtwinkligen Dreieck gilt der Satz des Pythagoras – nicht einfach addieren.", "$h_a^2 = h^2 + \\left(\\frac{a}{2}\\right)^2$."),
            mis(h * h + sq(a / 2), "Ziehe noch die Wurzel.", "Du hast $h_a^2$ ausgerechnet."),
            mis(Math.sqrt(Math.abs(h * h - sq(a / 2))), "hₐ ist die Hypotenuse: Die Quadrate werden addiert.", "Die längste Seite im Stützdreieck ist hₐ."),
          ]))],
        `Der Fußpunkt der Höhe liegt in der Mitte der Grundfläche. Wie weit ist es von dort bis zur Kantenmitte bei a = ${un(a, unit)}?`,
        `hₐ = √(${sqn(h, unit)} + ${sqn(a / 2, unit)}) = √(${un(h * h + sq(a / 2), q2(unit))}) ≈ ${ru(hs, 1, unit)}`,
        [{ title: "Stützdreieck", text: "Katheten: h und a/2, Hypotenuse hₐ.", calc: [`a/2 = ${nf(a / 2)} ${unit}`], show: [fig] }, W("Pythagoras", "", [`hₐ² = ${sqn(h, unit)} + ${sqn(a / 2, unit)} = ${un(h * h + sq(a / 2), q2(unit))}`, `hₐ = √(${un(h * h + sq(a / 2), q2(unit))}) ≈ ${ru(hs, 1, unit)}`])])],
    };
  }
  if (level === 2) {
    const { a, b } = retry(() => ({ a: pick(rng, [4, 5, 6, 8, 10, 12]), b: pick(rng, [4, 5, 6, 8, 10, 12]) }), (v) => v.a !== v.b);
    const h = randInt(rng, 4, 14);
    const h1 = Math.sqrt(h * h + sq(b / 2)), h2 = Math.sqrt(h * h + sq(a / 2));
    const fig = pyramidFig(rectBase(a, b), h, { show: ["triangle", "hf"], labels: { a: `a = ${un(a, unit)}`, b: `b = ${un(b, unit)}`, h: `h = ${un(h, unit)}`, hs: "h₂", hf: "h₁" } });
    return {
      intro: [text(`Die Pyramide hat eine rechteckige Grundfläche. h₁ ist die Seitenhöhe auf der Kante a, h₂ die Seitenhöhe auf der Kante b.`)],
      steps: [{ ...st(`Berechne beide Seitenhöhen. ${R(1)}`, [fig,
        text("$h_1$ = ", rgap(h1, 1, unit, [mis(h2, "Für die Seitenfläche an der Kante a brauchst du die halbe Kante b.", "Der Fußpunkt der Höhe ist von der Kante a genau b : 2 entfernt."), mis(Math.sqrt(h * h + a * a), "Nimm die Hälfte der anderen Kante.")])),
        text("$h_2$ = ", rgap(h2, 1, unit, [mis(h1, "Für die Seitenfläche an der Kante b brauchst du die halbe Kante a.", "Der Fußpunkt der Höhe ist von der Kante b genau a : 2 entfernt."), mis(Math.sqrt(h * h + b * b), "Nimm die Hälfte der anderen Kante.")]))],
        `Die Kante a ist ${un(a, unit)}, die Kante b ${un(b, unit)} lang. Welche halbe Kantenlänge gehört jeweils zum Stützdreieck von h₁ und h₂?`,
        `h₁ = √(${sqn(h, unit)} + ${sqn(b / 2, unit)}) ≈ ${ru(h1, 1, unit)}; h₂ = √(${sqn(h, unit)} + ${sqn(a / 2, unit)}) ≈ ${ru(h2, 1, unit)}`,
        [{ title: "Kante a", text: "Abstand der Mitte zur Kante a ist b/2.", calc: [`h₁ = √(${sqn(h, unit)} + ${sqn(b / 2, unit)}) ≈ ${ru(h1, 1, unit)}`], show: [fig] }, W("Kante b", "Abstand der Mitte zur Kante b ist a/2.", [`h₂ = √(${sqn(h, unit)} + ${sqn(a / 2, unit)}) ≈ ${ru(h2, 1, unit)}`])]), hintRetry: `Für h₁ brauchst du b : 2 = ${un(b / 2, unit)}, also h₁² = ${sqn(h, unit)} + ${sqn(b / 2, unit)}. Rechne daraus h₁ aus.` }],
    };
  }
  const a = pick(rng, [4, 5, 6, 8, 10, 12]);
  if (chance(rng, 0.3)) {
    // Seitenkante aus Seitenhöhe und Grundkante (halbes Seitendreieck)
    const hs = retry(() => randInt(rng, 3, 16), (v) => v > a / 2 + 1);
    const s = Math.sqrt(hs * hs + sq(a / 2));
    const fig = pyramidFig(squareBase(a), Math.sqrt(hs * hs - sq(a / 2)), { show: ["hs"], labels: { a: `a = ${un(a, unit)}`, hs: `hₐ = ${un(hs, unit)}`, s: "s" } });
    return {
      intro: [text(`Eine quadratische Pyramide hat die Grundkante a = ${un(a, unit)} und die Seitenhöhe hₐ = ${un(hs, unit)}.`)],
      steps: [st(`Berechne die Seitenkante s. ${R(1)}`, [fig, text("s = ", rgap(s, 1, unit, [
        mis(Math.sqrt(hs * hs + a * a), "Im halben Seitendreieck liegt nur die halbe Grundkante.", "Die Seitenhöhe trifft die Grundkante in der Mitte."),
        mis(Math.sqrt(Math.abs(hs * hs - sq(a / 2))), "s ist die längste Seite im halben Seitendreieck: Die Quadrate werden addiert.", "s liegt der rechten Ecke gegenüber."),
        mis(hs + a / 2, "Pythagoras: mit Quadraten rechnen."),
      ]))],
        `a = ${un(a, unit)} und hₐ = ${un(hs, unit)} sind gegeben. Welche Katheten hat das halbe Seitendreieck, und wo liegt die Hypotenuse s?`,
        `s = √(${sqn(hs, unit)} + ${sqn(a / 2, unit)}) ≈ ${ru(s, 1, unit)}`,
        [{ title: "Dreieck", text: "Halbes Seitendreieck: rechter Winkel an der Kantenmitte.", show: [fig] }, W("Pythagoras", "", [`s = √(${sqn(hs, unit)} + ${sqn(a / 2, unit)}) ≈ ${ru(s, 1, unit)}`])])],
    };
  }
  if (chance(rng, 0.5)) {
    const { s } = retry(() => ({ s: randInt(rng, Math.ceil(a * 0.75) + 1, a + 8) }), (v) => {
      const d2 = (a * Math.SQRT2) / 2;
      return v.s > d2 + 1.5 && v.s !== a && sameRounded(Math.sqrt(v.s * v.s - sq(roundTo(d2, 2))), Math.sqrt(v.s * v.s - d2 * d2), 1);
    });
    const d2 = (a * Math.SQRT2) / 2, h = Math.sqrt(s * s - d2 * d2);
    const fig = pyramidFig(squareBase(a), h, { show: ["h", "diag"], labels: { a: `a = ${un(a, unit)}`, s: `s = ${un(s, unit)}`, h: "h" } });
    return {
      intro: [text(`Eine quadratische Pyramide hat die Grundkante a = ${un(a, unit)} und die Seitenkante s = ${un(s, unit)}.`)],
      steps: [st("Berechne die halbe Diagonale (auf Hundertstel) und die Körperhöhe (auf Zehntel).", [fig,
        text("$\\frac{d}{2}$ = ", rgap(d2, 2, unit, [mis(a / 2, "Die Seitenkante endet in der Ecke – du brauchst die halbe Diagonale, nicht die halbe Kante.", "Vom Fußpunkt zur Ecke ist es weiter als zur Kantenmitte."), mis(a * Math.SQRT2, "Nur die halbe Diagonale.")])),
        text("h = ", rgap(h, 1, unit, [mis(Math.sqrt(s * s + d2 * d2), "s ist die Hypotenuse: $h^2 = s^2 - \\left(\\frac{d}{2}\\right)^2$.", "Die Seitenkante ist die längste Seite im Dreieck."), mis(Math.sqrt(s * s - sq(a / 2)), "Das ist die Seitenhöhe. Für h brauchst du die halbe Diagonale."), mis(s - d2, "Pythagoras: mit Quadraten rechnen.")]))],
        `a = ${un(a, unit)} und s = ${un(s, unit)}. Wie lang ist die halbe Diagonale des Quadrats, bevor du h ausrechnest?`,
        `d/2 = ${un(a, unit)} · √2 : 2 ≈ ${ru(d2, 2, unit)}; h = √(${sqn(s, unit)} − (${ru(d2, 2, unit)})²) ≈ ${ru(h, 1, unit)}`,
        [{ title: "Diagonale", text: "Im Quadrat $d = a \\cdot \\sqrt{2}$.", calc: [`d/2 = ${un(a, unit)} · √2 : 2 ≈ ${ru(d2, 2, unit)}`], show: [fig] }, W("Pythagoras", "s ist die Hypotenuse.", [`h = √(${sqn(s, unit)} − (${ru(d2, 2, unit)})²) ≈ ${ru(h, 1, unit)}`])])],
    };
  }
  const h = randInt(rng, 4, 14);
  const d2 = (a * Math.SQRT2) / 2, s = Math.sqrt(h * h + d2 * d2);
  if (!sameRounded(Math.sqrt(h * h + sq(roundTo(d2, 2))), s, 1)) return pyrHoehen(level, rng);
  const fig = pyramidFig(squareBase(a), h, { show: ["h", "diag"], labels: { a: `a = ${un(a, unit)}`, s: "s", h: `h = ${un(h, unit)}` } });
  return {
    intro: [text(`Eine quadratische Pyramide hat die Grundkante a = ${un(a, unit)} und die Körperhöhe h = ${un(h, unit)}.`)],
    steps: [st("Berechne die halbe Diagonale (auf Hundertstel) und die Seitenkante s (auf Zehntel).", [fig,
      text("$\\frac{d}{2}$ = ", rgap(d2, 2, unit, [mis(a / 2, "Die Seitenkante endet in der Ecke – du brauchst die halbe Diagonale.", "Vom Fußpunkt zur Ecke ist es weiter als zur Kantenmitte."), mis(a * Math.SQRT2, "Nur die halbe Diagonale.")])),
      text("s = ", rgap(s, 1, unit, [mis(Math.sqrt(h * h + sq(a / 2)), "Das ist die Seitenhöhe. Die Seitenkante führt zur Ecke.", "Mit a/2 landest du in der Kantenmitte, nicht in der Ecke."), mis(h + d2, "Pythagoras: mit Quadraten rechnen.")]))],
      `a = ${un(a, unit)} und h = ${un(h, unit)}. Wie lang ist die halbe Diagonale bis zur Ecke, und wo liegt s im rechtwinkligen Dreieck?`,
      `d/2 ≈ ${ru(d2, 2, unit)}; s = √(${sqn(h, unit)} + (${ru(d2, 2, unit)})²) ≈ ${ru(s, 1, unit)}`,
      [{ title: "Diagonale", text: "Die halbe Diagonale führt zur Ecke.", calc: [`d/2 = ${un(a, unit)} · √2 : 2 ≈ ${ru(d2, 2, unit)}`], show: [fig] }, W("Pythagoras", "", [`s = √(${sqn(h, unit)} + (${ru(d2, 2, unit)})²) ≈ ${ru(s, 1, unit)}`])])],
  };
}

// pyramide-oberflaeche ------------------------------------------------------------------------------------------------

function pyrOberflaeche(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = q2(unit);
  if (level === 1) {
    const a = randInt(rng, 2, 12), hs = retry(() => half(rng, 2, 15), (v) => v > a / 2 + 0.5);
    const G = a * a, M = 2 * a * hs, O = G + M;
    const fig = pyramidFig(squareBase(a), Math.sqrt(hs * hs - sq(a / 2)), { show: ["hs"], labels: { a: `a = ${un(a, unit)}`, hs: `hₐ = ${un(hs, unit)}` } });
    return {
      steps: [st("Berechne Grundfläche, Mantel und Oberfläche der quadratischen Pyramide.", [fig,
        text("G = ", ngap(G, U2, [mis(4 * a, "Das ist der Umfang. Die Grundfläche ist a · a.")])),
        text("M = ", ngap(M, U2, [mis(4 * a * hs, "Jede Seitenfläche ist ein Dreieck: $\\frac{1}{2} \\cdot a \\cdot h_a$.", "Ein Dreieck ist halb so groß wie das Rechteck $a \\cdot h_a$."), mis(a * hs / 2, "Es gibt vier Seitenflächen."), mis(a * hs, "Es gibt vier Dreiecke mit je $\\frac{1}{2} \\cdot a \\cdot h_a$.")])),
        text("O = ", ngap(O, U2, [mis(M, "Die Grundfläche gehört auch zur Oberfläche."), mis(2 * G + M, "Eine Pyramide hat nur eine Grundfläche."), mis(G + 4 * a * hs, "Prüfe den Mantel: vier Dreiecke mit je $\\frac{1}{2} \\cdot a \\cdot h_a$.")]))],
        `Was ergibt ${un(a, unit)} · ${un(a, unit)}? Das ist die Grundfläche unten.`,
        `G = ${sqn(a, unit)} = ${un(G, U2)}; M = 4 · ½ · ${un(a, unit)} · ${un(hs, unit)} = ${un(M, U2)}; O = ${un(G, U2)} + ${un(M, U2)} = ${un(O, U2)}`,
        [W("Grundfläche", "", [`G = ${un(a, unit)} · ${un(a, unit)} = ${un(G, U2)}`]), W("Mantel", "Vier Dreiecke.", [`M = 4 · ½ · ${un(a, unit)} · ${un(hs, unit)} = ${un(M, U2)}`]), W("Oberfläche", "", [`O = ${un(G, U2)} + ${un(M, U2)} = ${un(O, U2)}`])])],
    };
  }
  if (level === 2) {
    const { a, b } = retry(() => ({ a: randInt(rng, 3, 12), b: randInt(rng, 3, 12) }), (v) => v.a !== v.b);
    const h = randInt(rng, 3, 12);
    const h1 = roundTo(Math.sqrt(h * h + sq(b / 2)), 1), h2 = roundTo(Math.sqrt(h * h + sq(a / 2)), 1);
    const G = a * b, M = a * h1 + b * h2, O = G + M;
    const fig = pyramidFig(rectBase(a, b), h, { show: ["hs", "hf"], labels: { a: `a = ${un(a, unit)}`, b: `b = ${un(b, unit)}`, hs: `h₂ = ${un(h2, unit)}`, hf: `h₁ = ${un(h1, unit)}` } });
    return {
      intro: [text(`Die Grundfläche ist ein Rechteck. h₁ ist die Seitenhöhe auf der Kante a, h₂ die Seitenhöhe auf der Kante b.`)],
      steps: [st("Berechne Grundfläche, Mantel und Oberfläche.", [fig,
        text("G = ", ngap(G, U2, [mis(2 * (a + b), "Das ist der Umfang. G = a · b.")])),
        text("M = ", ngap(M, U2, [mis(a * h2 + b * h1, "Jede Seitenhöhe gehört zu ihrer Kante: a mit h₁, b mit h₂.", "Das Dreieck über a hat die Höhe h₁."), mis(2 * a * h1 + 2 * b * h2, "Ein Dreieck ist ½ · Grundseite · Höhe.", "Je zwei gleiche Dreiecke: 2 · ½ · a · h₁ = a · h₁."), mis(2 * a * h1, "Die Dreiecke über b sind anders als die über a.")])),
        text("O = ", ngap(O, U2, [mis(M, "Die Grundfläche gehört auch dazu."), mis(2 * G + M, "Eine Pyramide hat nur eine Grundfläche.")]))],
        `a = ${un(a, unit)}, b = ${un(b, unit)}, h₁ = ${un(h1, unit)}, h₂ = ${un(h2, unit)}. Welche zwei Dreiecksflächen wiederholen sich?`,
        `G = ${un(a, unit)} · ${un(b, unit)} = ${un(G, U2)}; M = 2 · ½ · ${un(a, unit)} · ${un(h1, unit)} + 2 · ½ · ${un(b, unit)} · ${un(h2, unit)} = ${un(M, U2)}; O = ${un(O, U2)}`,
        [W("Grundfläche", "", [`G = ${un(a, unit)} · ${un(b, unit)} = ${un(G, U2)}`]), W("Mantel", "Je zwei gleiche Dreiecke.", [`M = ${un(a, unit)} · ${un(h1, unit)} + ${un(b, unit)} · ${un(h2, unit)} = ${un(M, U2)}`]), W("Oberfläche", "", [`O = ${un(G, U2)} + ${un(M, U2)} = ${un(O, U2)}`])])],
    };
  }
  if (chance(rng, 0.5)) {
    const { a, h } = retry(() => ({ a: pick(rng, [4, 5, 6, 8, 10, 12]), h: randInt(rng, 3, 14) }), (v) => {
      const hs0 = Math.sqrt(v.h * v.h + sq(v.a / 2));
      return sameRounded(v.a * v.a + 2 * v.a * roundTo(hs0, 2), v.a * v.a + 2 * v.a * hs0, 1);
    });
    const hs = Math.sqrt(h * h + sq(a / 2)), O = a * a + 2 * a * hs;
    const fig = pyramidFig(squareBase(a), h, { show: ["triangle"], labels: { a: `a = ${un(a, unit)}`, h: `h = ${un(h, unit)}`, hs: "hₐ" } });
    return {
      steps: [st("Von der quadratischen Pyramide kennst du nur a und h. Berechne erst hₐ (auf Hundertstel), dann O (auf Zehntel).", [fig,
        text("$h_a$ = ", rgap(hs, 2, unit, [mis(h, "Die Körperhöhe ist nicht die Höhe der Dreiecke.", "hₐ liegt in der Seitenfläche und ist länger als h."), mis(Math.sqrt(h * h + a * a), "Im Stützdreieck liegt die halbe Grundkante.")])),
        text("O = ", rgap(O, 1, U2, [mis(a * a + 2 * a * h, "Für die Dreiecke brauchst du hₐ, nicht h.", "Die Körperhöhe steht innen senkrecht, die Dreieckshöhe liegt in der Seitenfläche."), mis(2 * a * hs, "Die Grundfläche fehlt."), mis(a * a + 4 * a * hs, "Jedes Dreieck ist $\\frac{1}{2} \\cdot a \\cdot h_a$.")]))],
        `a = ${un(a, unit)} und h = ${un(h, unit)}. Welche Strecke im Stützdreieck ist die Hypotenuse, bevor du die Dreiecksflächen zusammenzählst?`,
        `hₐ = √(${sqn(h, unit)} + ${sqn(a / 2, unit)}) ≈ ${ru(hs, 2, unit)}; O = ${sqn(a, unit)} + 2 · ${un(a, unit)} · ${ru(hs, 2, unit)} ≈ ${ru(O, 1, U2)}`,
        [W("Seitenhöhe", "Pythagoras im Stützdreieck.", [`hₐ = √(${sqn(h, unit)} + ${sqn(a / 2, unit)}) ≈ ${ru(hs, 2, unit)}`]), W("Oberfläche", "", [`O = ${un(a * a, U2)} + 2 · ${un(a, unit)} · ${ru(hs, 2, unit)} ≈ ${ru(O, 1, U2)}`])])],
    };
  }
  // gleichseitiges Dreieck als Grundfläche, nur Körperhöhe gegeben
  const { a, h } = retry(() => ({ a: pick(rng, [3, 4, 5, 6, 8, 9, 10, 12]), h: randInt(rng, 3, 12) }), (v) => {
    const G0 = (Math.sqrt(3) / 4) * v.a * v.a, rho = (v.a * Math.sqrt(3)) / 6, hs0 = Math.sqrt(v.h * v.h + sq(roundTo(rho, 2)));
    return v.h >= 0.7 * v.a && sameRounded(hs0, Math.sqrt(v.h * v.h + rho * rho), 2) && sameRounded(roundTo(G0, 2) + 1.5 * v.a * roundTo(hs0, 2), G0 + 1.5 * v.a * hs0, 1);
  });
  const G = (Math.sqrt(3) / 4) * a * a, rho = (a * Math.sqrt(3)) / 6, hs = Math.sqrt(h * h + sq(roundTo(rho, 2))), O = G + 1.5 * a * hs;
  const fig = pyramidFig(triBaseEq(a, TRI_TURN), h, { show: ["triangle"], labels: { a: `a = ${un(a, unit)}`, h: `h = ${un(h, unit)}`, hs: "hₐ" } });
  return {
    intro: [text(`Die Grundfläche ist ein gleichseitiges Dreieck mit a = ${un(a, unit)}, die Pyramide ist h = ${un(h, unit)} hoch. Der Fußpunkt der Höhe liegt im Mittelpunkt des Dreiecks, ${rf(rho, 2)} ${unit} von jeder Seite entfernt.`)],
    steps: [st("Berechne G und hₐ (auf Hundertstel) und die Oberfläche (auf Zehntel).", [fig,
      text("G = ", rgap(G, 2, U2, [mis(a * a / 2, "Die Höhe des gleichseitigen Dreiecks ist nicht a.", "Die Dreieckshöhe ist $a \\cdot \\sqrt{3} : 2$."), mis((Math.sqrt(3) / 2) * a * a, "Vergiss das ½ nicht: $G = \\frac{1}{2} \\cdot a \\cdot (a \\cdot \\sqrt{3} : 2)$."), { value: 0.5 * a * roundTo((a * Math.sqrt(3)) / 2, 2), message: "Fast – rechne die Dreieckshöhe nicht zwischendurch gerundet.", remark: true }])),
      text("$h_a$ = ", rgap(hs, 2, unit, [mis(Math.sqrt(h * h + sq(a / 2)), "Der Abstand der Mitte zur Seite ist hier nicht a : 2.", `Im gleichseitigen Dreieck ist der Abstand ${rf(rho, 2)} ${unit}.`), mis(h, "Die Körperhöhe ist nicht die Seitenhöhe.")])),
      text("O = ", rgap(O, 1, U2, [mis(G + 3 * a * hs, "Jede Seitenfläche ist $\\frac{1}{2} \\cdot a \\cdot h_a$."), mis(1.5 * a * hs, "Die Grundfläche fehlt."), mis(G + 2 * a * hs, "Die Pyramide hat drei Seitenflächen, nicht vier.")]))],
      `Der Abstand der Dreiecksmitte zur Seite ist ${rf(rho, 2)} ${unit}. Mit welcher Höhe bildet er das Stützdreieck, und welche Seite ist hₐ?`,
      `G ≈ ${ru(G, 2, U2)}; hₐ = √(${sqn(h, unit)} + (${ru(rho, 2, unit)})²) ≈ ${ru(hs, 2, unit)}; O ≈ ${ru(G, 2, U2)} + 3 · ½ · ${un(a, unit)} · ${ru(hs, 2, unit)} ≈ ${ru(O, 1, U2)}`,
      [W("Grundfläche", "Gleichseitiges Dreieck.", [`G = ½ · ${un(a, unit)} · ${un(a, unit)} · √3 : 2 ≈ ${ru(G, 2, U2)}`]), W("Seitenhöhe", "", [`hₐ = √(${sqn(h, unit)} + (${ru(rho, 2, unit)})²) ≈ ${ru(hs, 2, unit)}`]), W("Oberfläche", "Drei Seitenflächen.", [`O ≈ ${ru(G, 2, U2)} + 3 · ½ · ${un(a, unit)} · ${ru(hs, 2, unit)} ≈ ${ru(O, 1, U2)}`])])],
  };
}

// pyramide-oberflaeche-rueckwaerts ------------------------------------------------------------------------------------

function pyrORueck(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = q2(unit);
  if (level === 1) {
    const cols = Array.from({ length: 3 }, () => { const a = randInt(rng, 2, 12); return { a, hs: retry(() => half(rng, 2, 14), (v) => v > a / 2 + 0.5) }; });
    const head: Inline[][] = [[""], ["Pyramide 1"], ["Pyramide 2"], ["Pyramide 3"]];
    const rows: Inline[][][] = [
      [[`a in ${unit}`], ...cols.map((c) => [nf(c.a)] as Inline[])],
      [[`O in ${U2}`], ...cols.map((c) => [nf(c.a * c.a + 2 * c.a * c.hs)] as Inline[])],
      [[`$h_a$ in ${unit}`], ...cols.map((c) => { const O = c.a * c.a + 2 * c.a * c.hs; return [ngap(c.hs, undefined, [mis(O / (2 * c.a), "Ziehe zuerst die Grundfläche $a^2$ ab.", "In O steckt auch das Quadrat unten."), mis((O - c.a * c.a) / c.a, "Der Mantel ist $4 \\cdot \\frac{1}{2} \\cdot a \\cdot h_a = 2 \\cdot a \\cdot h_a$ – teile durch $2 \\cdot a$.", "Vier Dreiecke mit je $\\frac{1}{2} \\cdot a \\cdot h_a$ ergeben $2 \\cdot a \\cdot h_a$."), mis((O - c.a * c.a) / (4 * c.a), "Der Mantel ist $2 \\cdot a \\cdot h_a$, nicht $4 \\cdot a \\cdot h_a$.")])] as Inline[]; })],
    ];
    return {
      steps: [st("Die Pyramiden haben quadratische Grundflächen. Ergänze die Seitenhöhen.", [table(head, rows)],
        `Für Pyramide 1 gilt a = ${un(cols[0].a, unit)} und O = ${un(cols[0].a * cols[0].a + 2 * cols[0].a * cols[0].hs, U2)}. Wie viel bleibt für den Mantel, wenn du a² abziehst?`,
        cols.map((c, i) => `P${i + 1}: (${un(c.a * c.a + 2 * c.a * c.hs, U2)} − ${un(c.a * c.a, U2)}) : ${un(2 * c.a, unit)} = ${un(c.hs, unit)}`).join("; "),
        [W("Formel", "$O = a^2 + 2 \\cdot a \\cdot h_a$ → $h_a = (O - a^2) : (2a)$"), W("Rechnen", "", cols.map((c, i) => `P${i + 1}: (${un(c.a * c.a + 2 * c.a * c.hs, U2)} − ${un(c.a * c.a, U2)}) : ${un(2 * c.a, unit)} = ${un(c.hs, unit)}`))])],
    };
  }
  if (level === 2) {
    const cols = Array.from({ length: 2 }, () => retry(() => { const a = pick(rng, [4, 6, 8, 10, 12]); return { a, hs: half(rng, a / 2 + 1, a + 8) }; }, (c) => c.hs > c.a / 2 + 0.5));
    const head: Inline[][] = [[""], ["Pyramide 1"], ["Pyramide 2"]];
    const rows: Inline[][][] = [
      [[`a in ${unit}`], ...cols.map((c) => [nf(c.a)] as Inline[])],
      [[`O in ${U2}`], ...cols.map((c) => [nf(c.a * c.a + 2 * c.a * c.hs)] as Inline[])],
      [[`$h_a$ in ${unit}`], ...cols.map((c) => { const O = c.a * c.a + 2 * c.a * c.hs; return [ngap(c.hs, undefined, [mis(O / (2 * c.a), "Ziehe zuerst die Grundfläche ab."), mis((O - c.a * c.a) / c.a, "Teile durch $2 \\cdot a$.")])] as Inline[]; })],
      [[`h in ${unit}`], ...cols.map((c) => [rgap(Math.sqrt(c.hs * c.hs - sq(c.a / 2)), 1, undefined, [mis(Math.sqrt(c.hs * c.hs + sq(c.a / 2)), "hₐ ist die Hypotenuse: $h^2 = h_a^2 - \\left(\\frac{a}{2}\\right)^2$.", "Die Seitenhöhe ist länger als die Körperhöhe."), mis(Math.sqrt(c.hs * c.hs - c.a * c.a), "Im Stützdreieck liegt die halbe Grundkante."), mis(c.hs - c.a / 2, "Pythagoras: mit Quadraten rechnen.")])] as Inline[])],
    ];
    return {
      steps: [st(`Die Pyramiden haben quadratische Grundflächen. Ergänze die Tabelle. Runde h auf Zehntel.`, [table(head, rows)],
        `Bei Pyramide 1 ist a = ${un(cols[0].a, unit)}. Was bleibt nach dem Abziehen von a² von O, und wie kommst du von hₐ zu h?`,
        cols.map((c, i) => `P${i + 1}: hₐ = ${un(c.hs, unit)}, h = √(${sqn(c.hs, unit)} − ${sqn(c.a / 2, unit)}) ≈ ${ru(Math.sqrt(c.hs * c.hs - sq(c.a / 2)), 1, unit)}`).join("; "),
        [W("Seitenhöhe", "$h_a = (O - a^2) : (2a)$", cols.map((c, i) => `P${i + 1}: ${nf(c.hs)} ${unit}`)), W("Körperhöhe", "Stützdreieck, hₐ ist die Hypotenuse.", cols.map((c, i) => `P${i + 1}: √(${sqn(c.hs, unit)} − ${sqn(c.a / 2, unit)}) ≈ ${ru(Math.sqrt(c.hs * c.hs - sq(c.a / 2)), 1, unit)}`))])],
    };
  }
  const c0 = retry(() => { const a = randInt(rng, 2, 14); return { a, hs: randInt(rng, 3, 15) }; }, (c) => c.hs > c.a / 2 + 0.5);
  const cols = [c0, retry(() => { const a = randInt(rng, 2, 14); return { a, hs: randInt(rng, 3, 15) }; }, (c) => c.hs > c.a / 2 + 0.5 && c.a !== c0.a && c.hs !== c0.hs)];
  const head: Inline[][] = [[""], ["Pyramide 1"], ["Pyramide 2"]];
  const rows: Inline[][][] = [
    [[`$h_a$ in ${unit}`], ...cols.map((c) => [nf(c.hs)] as Inline[])],
    [[`O in ${U2}`], ...cols.map((c) => [nf(c.a * c.a + 2 * c.a * c.hs)] as Inline[])],
    [[`a in ${unit}`], ...cols.map((c) => { const O = c.a * c.a + 2 * c.a * c.hs; return [ngap(c.a, undefined, [
      ...[1, 0, 2].map((dg) => mis(roundTo(Math.sqrt(O), dg), "Der Summand $2 \\cdot h_a \\cdot a$ fehlt: $a^2 + 2 \\cdot h_a \\cdot a = O$ ist eine quadratische Gleichung.", "Nur die Wurzel aus O zu ziehen übersieht die Seitenflächen.")),
      mis(c.hs + Math.sqrt(c.hs * c.hs + O), "Vorzeichen: $a = -h_a + \\sqrt{h_a^2 + O}$."),
    ])] as Inline[]; })],
  ];
  return {
    steps: [{ ...st("Die Pyramiden haben quadratische Grundflächen. Bestimme die Grundkanten.", [{ t: "math", tex: "a^2 + 2 \\cdot h_a \\cdot a - O = 0" }, table(head, rows)],
      `Pyramide 1: hₐ = ${un(cols[0].hs, unit)} und O = ${un(cols[0].a * cols[0].a + 2 * cols[0].a * cols[0].hs, U2)}. Welche p und q stehen in a² + p·a + q = 0?`,
      cols.map((c, i) => `P${i + 1}: a² + ${nf(2 * c.hs)}a − ${nf(c.a * c.a + 2 * c.a * c.hs)} = 0 → a = ${un(c.a, unit)}`).join("; "),
      [W("Gleichung", "$O = a^2 + 2 \\cdot a \\cdot h_a$, alles auf eine Seite."), W("p-q-Formel", "$a = -h_a + \\sqrt{h_a^2 + O}$", cols.map((c, i) => `P${i + 1}: −${un(c.hs, unit)} + √((${un(c.hs, unit)})² + ${un(c.a * c.a + 2 * c.a * c.hs, U2)}) = ${un(c.a, unit)}`))]), hintRetry: `Pyramide 1: p = 2 · hₐ = ${nf(2 * cols[0].hs)} und q = −O = −${nf(cols[0].a * cols[0].a + 2 * cols[0].a * cols[0].hs)}. Setze beide in die p-q-Formel ein.` }],
  };
}

// pyramide-oberflaeche-fehler ----------------------------------------------------------------------------------------

/** Korrekturschritt immer mit, aber nur nach einer gewählten Zeile (nicht nach „Alles richtig“) – sonst verrät die Schrittzahl das Urteil */
const showWrong = <T extends object>(lines: string[], s: T) => ({ ...s, showIf: { step: 0, equals: lines.map((_, i) => i) } });

function pyrOFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, PUPILS);
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = q2(unit);
  const OK = "Alles richtig gerechnet";
  // etwa 40 % der Rechnungen sind richtig
  const ok = chance(rng, 0.4);
  /** Auswahl „fehlerhafte Zeile“: Zeilen + „Alles richtig“; bad = Index der ersten falschen Zeile (−1 = alles richtig) */
  const pickLine = (lines: string[], bad: number, lineMsg: string, okMsg: string): Content => {
    const options = [...lines, OK];
    const answer = bad < 0 ? lines.length : bad;
    return { t: "choice", options, answer: [answer], mistakes: options.map((_, i) => i).filter((i) => i !== answer).map((i) => ({ option: i, message: i === lines.length ? okMsg : lineMsg })) };
  };
  if (level === 1) {
    const a = randInt(rng, 3, 12), hs = retry(() => half(rng, 3, 15), (v) => v > a / 2 + 0.5);
    const G = a * a, M = 2 * a * hs, O = G + M;
    const bad = ok ? -1 : randInt(rng, 0, 2); // 0 = G, 1 = M, 2 = O
    const wrongU = pick(rng, [unit, q3(unit)]);
    const u = (i: number) => (i === bad ? wrongU : U2);
    const gLine = `G = ${nf(a)}² = ${nf(G)} ${u(0)}`, mLine = `M = 4 · ½ · ${nf(a)} · ${nf(hs)} = ${nf(M)} ${u(1)}`, oLine = `O = ${nf(G)} + ${nf(M)} = ${nf(O)} ${u(2)}`;
    const mFirst = chance(rng, 0.5);
    const lines = mFirst ? [mLine, gLine, oLine] : [gLine, mLine, oLine];
    const pos = (i: number) => (i < 0 ? -1 : lines.indexOf([gLine, mLine, oLine][i]));
    const qn = ["G", "M", "O"][Math.max(0, bad)], qv = [G, M, O][Math.max(0, bad)];
    const units = shuffle(rng, [unit, U2, q3(unit)]);
    const steps = [
      st("Tippe die Zeile an, in der ein Fehler steckt – oder „Alles richtig gerechnet“.", [pickLine(lines, pos(bad), "Diese Zeile stimmt. Achte auch auf die Einheiten.", "Prüfe auch die Einheiten: Flächen haben Quadrat-Einheiten.")],
        `Die Seiten sind ${un(a, unit)} und ${un(hs, unit)} lang. Vergleiche in jeder Zeile die Einheit der Zahl mit der Einheit der Fläche.`,
        bad < 0 ? "Alle Zahlen und Einheiten stimmen." : `In der Zeile für ${qn} steht ${wrongU} statt ${U2}.`,
        [W("Rechnung", "Alle Zahlen stimmen."), W("Einheit", bad < 0 ? `Alle Flächen in ${U2}.` : `${qn} ist eine Fläche: ${U2}.`)]),
    ];
    steps.push(showWrong(lines, st("Welche Einheit ist richtig?", [text(`${qn} = ${nf(qv)} `, sel(units, units.indexOf(U2), units.map((x, i) => ({ x, i })).filter((o) => o.x !== U2).map((o) => ({ option: o.i, message: o.x === unit ? "Das ist eine Längeneinheit. Flächen misst man in Quadrat-Einheiten." : "Das ist eine Volumeneinheit." }))))],
      `a = ${un(a, unit)} und hₐ = ${un(hs, unit)} sind Längen. Welche Einheit hat das Produkt der beiden?`,
      `${qn} = ${nf(qv)} ${U2}`,
      [W("Fläche", "Länge · Länge → Quadrat-Einheit."), W("Ergebnis", "", [`${qn} = ${nf(qv)} ${U2}`])])));
    return { intro: [text(`Eine quadratische Pyramide hat a = ${un(a, unit)} und hₐ = ${un(hs, unit)}. Die Rechnung von ${name}:`)], steps };
  }
  if (level === 2) {
    const a = pick(rng, [4, 6, 8, 10, 12]), hs = retry(() => randInt(rng, 4, 15), (v) => v > a / 2 + 1);
    const h = roundTo(Math.sqrt(hs * hs - sq(a / 2)), 1);
    const G = a * a, M = 2 * a * hs, O = G + M;
    const kind = ok ? "ok" : pick(rng, ["h", "h", "zwei", "gfehlt", "gdoppelt"] as const);
    const Mshown = kind === "h" ? 2 * a * h : kind === "zwei" ? a * hs : M;
    const mLine = kind === "h" ? `M = 4 · ½ · ${nf(a)} · ${nf(h)} = ${nf(Mshown)} ${U2}` : kind === "zwei" ? `M = 2 · ½ · ${nf(a)} · ${nf(hs)} = ${nf(Mshown)} ${U2}` : `M = 4 · ½ · ${nf(a)} · ${nf(hs)} = ${nf(M)} ${U2}`;
    const gLine = `G = ${nf(a)}² = ${nf(G)} ${U2}`;
    const oLine = kind === "gfehlt" ? `O = M = ${nf(Mshown)} ${U2}` : kind === "gdoppelt" ? `O = 2 · ${nf(G)} + ${nf(Mshown)} = ${nf(2 * G + Mshown)} ${U2}` : `O = ${nf(G)} + ${nf(Mshown)} = ${nf(G + Mshown)} ${U2}`;
    const mFirst = chance(rng, 0.5);
    const lines = mFirst ? [mLine, gLine, oLine] : [gLine, mLine, oLine];
    const bad = kind === "ok" ? -1 : kind === "h" || kind === "zwei" ? lines.indexOf(mLine) : lines.indexOf(oLine);
    const why = { ok: "Alles stimmt.", h: `Für die Seitenflächen braucht man hₐ = ${un(hs, unit)}, nicht die Körperhöhe ${un(h, unit)}.`, zwei: "Die Pyramide hat vier Seitenflächen, nicht zwei.", gfehlt: "Die Grundfläche gehört auch zur Oberfläche.", gdoppelt: "Eine Pyramide hat nur eine Grundfläche." }[kind];
    const fig = pyramidFig(squareBase(a), h, { show: ["triangle"], labels: { a: `a = ${un(a, unit)}`, h: `h ≈ ${un(h, unit)}`, hs: `hₐ = ${un(hs, unit)}` } });
    const steps = [
      st("Tippe die Zeile an, in der der Fehler passiert – oder „Alles richtig gerechnet“.", [pickLine(lines, bad, "Diese Zeile stimmt.", "Prüfe jede Zeile: richtige Höhe, alle Flächen, jede nur einmal?")],
        `Gegeben sind a = ${un(a, unit)}, h ≈ ${un(h, unit)} und hₐ = ${un(hs, unit)}. Prüfe jede Zeile: Passt die eingesetzte Höhe, die Zahl der Seitenflächen und kommt die Grundfläche genau einmal vor?`,
        why,
        [W("Seitenflächen", "Vier Dreiecke mit der Seitenhöhe hₐ."), W("Oberfläche", "Eine Grundfläche plus Mantel.")]),
    ];
    steps.push(showWrong(lines, st("Berechne Mantel und Oberfläche richtig.", [text("M = ", ngap(M, U2, [mis(2 * a * h, "Nimm die Seitenhöhe hₐ."), mis(a * hs, "Es sind vier Seitenflächen.")])), text("O = ", ngap(O, U2, [mis(G + 2 * a * h, "Nimm die Seitenhöhe hₐ."), mis(M, "Die Grundfläche fehlt."), mis(2 * G + M, "Nur eine Grundfläche.")]))],
      `a = ${un(a, unit)} und hₐ = ${un(hs, unit)}. Wie groß sind Mantel und Oberfläche, und was kommt zur Mantelfläche noch dazu?`,
      `M = 4 · ½ · ${un(a, unit)} · ${un(hs, unit)} = ${un(M, U2)}; O = ${un(G, U2)} + ${un(M, U2)} = ${un(O, U2)}`,
      [W("Mantel", "", [`M = 2 · ${un(a, unit)} · ${un(hs, unit)} = ${un(M, U2)}`]), W("Oberfläche", "", [`O = ${un(G, U2)} + ${un(M, U2)} = ${un(O, U2)}`])])));
    return { intro: [text(`Eine quadratische Pyramide hat a = ${un(a, unit)}, die Körperhöhe h ≈ ${un(h, unit)} und die Seitenhöhe hₐ = ${un(hs, unit)}. Die Rechnung von ${name}:`), fig], steps };
  }
  const { a, s } = retry(() => { const a0 = pick(rng, [4, 5, 6, 8, 10]); return { a: a0, s: randInt(rng, a0, a0 + 9) }; }, (v) => {
    const hs0 = Math.sqrt(v.s * v.s - sq(v.a / 2));
    return v.s > v.a / 2 + 1 && sameRounded(v.a * v.a + 2 * v.a * roundTo(hs0, 2), v.a * v.a + 2 * v.a * hs0, 1);
  });
  const hs = Math.sqrt(s * s - sq(a / 2));
  const G = a * a, O = G + 2 * a * hs;
  const kind = ok ? "ok" : pick(rng, ["s", "s", "plus", "gdoppelt", "vier", "umfang"] as const);
  const hShown = kind === "s" ? s : kind === "plus" ? roundTo(Math.sqrt(s * s + sq(a / 2)), 2) : roundTo(hs, 2);
  const hLine = kind === "s" ? `hₐ = s = ${nf(s)} ${unit}` : kind === "plus" ? `hₐ = √(${nf(s)}² + ${nf(a / 2)}²) ≈ ${rf(hShown, 2)} ${unit}` : `hₐ = √(${nf(s)}² − ${nf(a / 2)}²) ≈ ${rf(hShown, 2)} ${unit}`;
  const Mshown = roundTo((kind === "vier" ? 4 : 2) * a * hShown, 2);
  const Gshown = kind === "umfang" ? 4 * a : G;
  const lines = [hLine, kind === "umfang" ? `G = 4 · ${nf(a)} = ${nf(Gshown)} ${U2}` : `G = ${nf(a)}² = ${nf(G)} ${U2}`,
    kind === "vier" ? `M = 4 · ${nf(a)} · ${nf(hShown)} ≈ ${rf(Mshown, 2)} ${U2}` : `M = 4 · ½ · ${nf(a)} · ${nf(hShown)} ≈ ${rf(Mshown, 2)} ${U2}`,
    kind === "gdoppelt" ? `O = 2 · ${nf(G)} + ${rf(Mshown, 2)} ≈ ${rf(2 * G + Mshown, 1)} ${U2}` : `O = ${nf(Gshown)} + ${rf(Mshown, 2)} ≈ ${rf(Gshown + Mshown, 1)} ${U2}`];
  const bad = kind === "ok" ? -1 : kind === "gdoppelt" ? 3 : kind === "vier" ? 2 : kind === "umfang" ? 1 : 0;
  const fig = pyramidFig(squareBase(a), Math.sqrt(hs * hs - sq(a / 2)), { labels: { a: `a = ${un(a, unit)}`, s: `s = ${un(s, unit)}` } });
  const why = { ok: "Alles stimmt.", s: "s ist die Seitenkante, nicht die Seitenhöhe hₐ.", plus: "s ist die Hypotenuse im halben Seitendreieck: $h_a^2 = s^2 - \\left(\\frac{a}{2}\\right)^2$.", gdoppelt: "Eine Pyramide hat nur eine Grundfläche.", vier: "Jede Seitenfläche ist ein Dreieck: $\\frac{1}{2} \\cdot a \\cdot h_a$ – das ½ fehlt.", umfang: "$4 \\cdot a$ ist der Umfang, die Grundfläche ist $a^2$." }[kind];
  const steps = [
    st("Tippe die Zeile an, in der der Fehler passiert – oder „Alles richtig gerechnet“.", [pickLine(lines, bad, "Diese Zeile stimmt.", "Prüfe jede Zeile – auch die erste.")],
      `a = ${un(a, unit)} und s = ${un(s, unit)}. Welche Strecke im halben Seitendreieck ist die Hypotenuse, und welche Zeile passt dazu?`,
      why,
      [W("Seitenhöhe", "Halbes Seitendreieck: Katheten hₐ und a/2, Hypotenuse s."), W("Oberfläche", "Eine Grundfläche plus vier Dreiecke.")]),
  ];
  steps.push(showWrong(lines, st("Berechne hₐ (auf Hundertstel) und die Oberfläche (auf Zehntel) richtig.", [text("$h_a$ = ", rgap(hs, 2, unit, [mis(Math.sqrt(s * s + sq(a / 2)), "s ist die Hypotenuse: $h_a^2 = s^2 - \\left(\\frac{a}{2}\\right)^2$.", "Die Seitenkante ist die längste Seite im halben Seitendreieck."), mis(Math.sqrt(s * s - a * a), "Nimm die halbe Grundkante.")])), text("O = ", rgap(O, 1, U2, [mis(G + 2 * a * s, "Nimm hₐ statt s."), mis(2 * a * hs, "Die Grundfläche fehlt."), mis(2 * G + 2 * a * hs, "Nur eine Grundfläche."), mis(G + 4 * a * hs, "Jede Seitenfläche ist $\\frac{1}{2} \\cdot a \\cdot h_a$."), mis(4 * a + 2 * a * hs, "Die Grundfläche ist $a^2$, nicht $4 \\cdot a$.")]))],
    `a = ${un(a, unit)} und s = ${un(s, unit)}. Welche Katheten hat das halbe Seitendreieck, bevor du hₐ berechnest?`,
    `hₐ = √(${sqn(s, unit)} − ${sqn(a / 2, unit)}) ≈ ${ru(hs, 2, unit)}; O = ${un(G, U2)} + 2 · ${un(a, unit)} · ${ru(hs, 2, unit)} ≈ ${ru(O, 1, U2)}`,
    [W("Seitenhöhe", "", [`hₐ = √(${sqn(s, unit)} − ${sqn(a / 2, unit)}) ≈ ${ru(hs, 2, unit)}`]), W("Oberfläche", "", [`O = ${un(G, U2)} + 2 · ${un(a, unit)} · ${ru(hs, 2, unit)} ≈ ${ru(O, 1, U2)}`])])));
  return { intro: [text(`Eine quadratische Pyramide hat die Grundkante a = ${un(a, unit)} und die Seitenkante s = ${un(s, unit)}. Die Rechnung von ${name}:`), fig], steps };
}

// =====================================================================================================================
// 5.4 Volumen einer Pyramide
// =====================================================================================================================

// cavalieri-anwenden ----------------------------------------------------------------------------------------------------

// Körperpaare für die Bildspalte (cavalieri-anwenden, Stufe 3): gleiche Grundfläche 9 (Einheiten), Höhe 4 – nur Anzeige
/** schiefer Körper aus einer Grundfläche (Ecken in der xy-Ebene), Deckfläche um (ox | oy) verschoben, Höhe h */
function shearedPart(base: [number, number][], h: number, ox: number, oy = 0): Solid3Part {
  const n = base.length;
  const verts: Vec3[] = [...base.map(([x, y]): Vec3 => [x, y, 0]), ...base.map(([x, y]): Vec3 => [x + ox, y + oy, h])];
  const faces = [base.map((_, i) => i), base.map((_, i) => n + i), ...base.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])];
  return { shape: "polyhedron", verts, faces };
}
const sq3: [number, number][] = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]];
const circ = (r: number, n = 24): [number, number][] => Array.from({ length: n }, (_, i): [number, number] => [r * Math.cos((2 * PI * i) / n), r * Math.sin((2 * PI * i) / n)]);
/** Münzstapel aus 8 Scheiben: Versatz und Radius je Scheibe */
const stack = (x: number, shift: number[], radii: number[], color: "accent" | "coral"): Solid3Part[] =>
  radii.map((r, i): Solid3Part => ({ shape: "cylinder", r, h: 0.42, at: [x + shift[i], 0, i * 0.42], color, hiddenEdges: false }));
const R9 = Math.sqrt(9 / PI);
/** Körperpaar ohne 3D-Schaltfläche (zu klein in der Bildspalte); waagerechte Ebene in Höhe H zeigt die gemeinsame (bzw. ungleiche) Höhe */
const pairPic = (parts: Solid3Part[], spread = true, H = 4): Solid3Content => ({ t: "solid3d", parts, noLabels: true, rotatable: false, cuts: [{ p: [0, 0, H], n: [0, 0, 1], section: false, color: "muted" }], ...(spread ? {} : { spread: false }) });
const CAVA_PICS: (() => Solid3Content)[] = [
  () => pairPic([{ shape: "cuboid", a: 3, b: 3, c: 4 }, shearedPart(sq3, 4, 1.5)]),
  () => pairPic([{ shape: "cylinder", r: R9, h: 4 }, shearedPart(circ(R9), 4, 1.5)]),
  () => pairPic([{ shape: "cylinder", r: R9, h: 4 }, { shape: "cuboid", a: 3, b: 3, c: 4 }]),
  () => pairPic([{ shape: "pyramid", base: { n: 4, a: 3 }, h: 4 }, { shape: "pyramid", base: { n: 4, a: 3 }, h: 4, apex: [1.5, 1.2] }]),
  () => pairPic([...stack(-2, [0, 0, 0, 0, 0, 0, 0, 0], Array(8).fill(1), "accent"), ...stack(2, [0, 0.25, 0.45, 0.3, 0, -0.25, -0.1, 0.2], Array(8).fill(1), "coral")], false, 3.36),
  () => pairPic([{ shape: "prism", base: { n: 3, a: 4.56 }, h: 4 }, { shape: "pyramid", base: { n: 3, a: 4.56 }, h: 4 }]),
  () => pairPic([{ shape: "cuboid", a: 3, b: 3, c: 4 }, { shape: "pyramid", base: { n: 4, a: 3 }, h: 4 }]),
  () => pairPic([...stack(-2, Array(8).fill(0), Array(8).fill(1), "accent"), ...stack(2, Array(8).fill(0), [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44], "coral")], false, 3.36),
  () => pairPic([{ shape: "pyramid", base: { n: 4, a: 3 }, h: 4 }, { shape: "cone", r: R9, h: 4 }]),
  () => pairPic([{ shape: "prism", base: { n: 3, a: 4.56 }, h: 4 }, { shape: "prism", base: { n: 6, a: 1.86 }, h: 4 }]),
  () => pairPic([{ shape: "cylinder", r: R9, h: 4 }, { shape: "cylinder", r: R9, h: 2.5 }]),
  () => pairPic([{ shape: "cuboid", a: 3, b: 3, c: 5 }, shearedPart(sq3, 3.5, 1.5)], true, 5),
  () => pairPic([{ shape: "cylinder", r: R9, h: 4 }, { shape: "frustum", r1: R9, r2: 0.8, h: 4 }]),
];

function cavalieri(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  if (level === 1) {
    const a = randInt(rng, 3, 7), b = randInt(rng, 2, 5);
    const kind = pick(rng, ["gleich", "gleich", "kleiner", "groesser"] as const);
    // h = Höhe des Quaders, hv = senkrechte Höhe des Spats, o = Versatz, k = schräge Kante
    let h: number, hv: number, o: number;
    if (kind === "kleiner") { [o, hv, h] = pick(rng, [[3, 4, 5], [1.5, 2, 2.5], [2.4, 3.2, 4], [3.6, 4.8, 6]] as [number, number, number][]); }
    else { h = randInt(rng, 3, 6); o = randInt(rng, 1, 3); hv = kind === "gleich" ? h : h + 1; }
    const k = Math.hypot(o, hv), kR = roundTo(k, 1);
    const s = scaleFor(Math.max(a + o, h, hv), 6.5);
    const straight = prismSolid(([[0, 0], [a, 0], [a, h], [0, h]] as Pt[]).map(([x, y]) => [x * s, y * s] as Pt), b * s, true, { at: [0, 0] });
    const slanted = prismSolid(([[0, 0], [a, 0], [a + o, hv], [o, hv]] as Pt[]).map(([x, y]) => [x * s, y * s] as Pt), b * s, true, { at: [(a + b / 2) * s + 4, 0] }); // Abstand: Platz für „Kante …“ links am Spat
    const P1 = straight.P, P2 = slanted.P;
    const items: FigureItem[] = [
      ...straight.items, ...slanted.items,
      sideText(P1([0, 0, 0]), P1([a * s, 0, 0]), P1([0, h * s, 0]), un(a, unit), 0.6),
      sideText(P1([0, 0, 0]), P1([0, h * s, 0]), P1([a * s, 0, 0]), `h = ${un(h, unit)}`, 0.9),
      sideText(P1([a * s, 0, 0]), P1([a * s, 0, b * s]), P1([0, h * s, 0]), un(b, unit), 0.6),
      sideText(P2([0, 0, 0]), P2([a * s, 0, 0]), P2([o * s, hv * s, 0]), un(a, unit), 0.6),
      sideText(P2([a * s, 0, 0]), P2([a * s, 0, b * s]), P2([o * s, hv * s, 0]), un(b, unit), 0.6),
      sideText(P2([0, 0, 0]), P2([o * s, hv * s, 0]), P2([a * s, 0, 0]), `Kante ${nf(kR)} ${unit}`, 1.3),
      { k: "segment", from: P2([o * s, hv * s, 0]), to: P2([o * s, 0, 0]), dashed: true, color: "coral" },
      { k: "right-angle", at: P2([o * s, 0, 0]), a: P2([o * s, hv * s, 0]), b: P2([a * s, 0, 0]) },
      { k: "text", at: rp([P2([o * s, hv * s / 2, 0])[0] + 1.4, P2([o * s, hv * s / 2, 0])[1]]), text: `h = ${un(hv, unit)}` },
    ];
    const opts = shuffle(rng, ["gleich groß", "beim Spat größer", "beim Spat kleiner"]);
    const correct = opts.indexOf(kind === "gleich" ? "gleich groß" : kind === "groesser" ? "beim Spat größer" : "beim Spat kleiner");
    const msgFor = (o2: string) => o2 === "gleich groß" ? "Vergleiche die senkrechten Höhen, nicht die schrägen Kanten." : o2 === "beim Spat größer" ? "Die schräge Kante zählt nicht – nur die senkrechte Höhe." : "Verschieben allein macht nichts kleiner – vergleiche die senkrechten Höhen.";
    const V = a * b * hv;
    return {
      intro: [text("Ein Quader und ein schiefes Prisma (Spat) haben dieselbe Grundfläche."), figure(items, 1)],
      steps: [
        st("Wie verhalten sich die Volumen?", [text("Die Volumen sind ", sel(opts, correct, opts.map((o2, i2) => ({ o2, i2 })).filter((x) => x.i2 !== correct).map((x) => ({ option: x.i2, message: msgFor(x.o2) }))), ".")],
          `Beide Körper haben die Grundfläche ${un(a, unit)} · ${un(b, unit)}. Welche Höhe zählt für das Volumen: die schräge Kante oder der senkrechte Abstand?`,
          kind === "gleich" ? "Gleiche Grundfläche, gleiche senkrechte Höhe, gleich große Querschnitte: gleiches Volumen (Satz von Cavalieri)." : `Gleiche Grundfläche, aber die senkrechte Höhe des Spats ist ${un(hv, unit)} statt ${un(h, unit)}.`,
          [W("Querschnitte", "In jeder Höhe ist der Querschnitt ein gleich großes Rechteck."), W("Höhe", `Quader: ${un(h, unit)}, Spat senkrecht: ${un(hv, unit)} (die schräge Kante zählt nicht).`)]),
        st("Berechne das Volumen des Spats.", [text("V = ", ngap(V, q3(unit), [mis(roundTo(a * b * kR, 2), "Nimm die senkrechte Höhe, nicht die schräge Kante.", `Die schräge Kante ist ${nf(kR)} ${unit} lang, die senkrechte Höhe aber nur ${un(hv, unit)}.`), mis(a * b * (hv + o), "Die Höhe wird senkrecht gemessen."), mis(a * b * h, "Das ist das Volumen des Quaders. Der Spat hat seine eigene Höhe.")]))],
          `G = ${un(a, unit)} · ${un(b, unit)}, die senkrechte Höhe ist ${un(hv, unit)}. Welches Volumen ergibt das?`,
          `V = ${un(a, unit)} · ${un(b, unit)} · ${un(hv, unit)} = ${un(V, q3(unit))}`,
          [W("Grundfläche", "", [`G = ${un(a, unit)} · ${un(b, unit)} = ${un(a * b, q2(unit))}`]), W("Volumen", "Senkrechte Höhe.", [`V = ${un(a * b, q2(unit))} · ${un(hv, unit)} = ${un(V, q3(unit))}`])]),
      ],
    };
  }
  if (level === 2) {
    if (chance(rng, 0.5)) {
      const r = pick(rng, [1, 1.5, 2, 2.5, 3, 4]), h = randInt(rng, Math.max(3, Math.ceil(2 * r)), 10), o = pick(rng, [1, 1.5, 2, 3]);
      const k = Math.hypot(o, h);
      const s = scaleFor(Math.max(2 * r + o, h), 5.5);
      const V = PI * r * r * h;
      return {
        steps: [{ ...st(`Der Zylinder ist schief. Berechne sein Volumen. ${R(1)}`, [schiefCylFig(r * s, h * s, o * s, { r: `r = ${un(r, unit)}`, h: `h = ${un(h, unit)}`, k: `${rf(k, 1)} ${unit}` }),
          text("V = ", rgap(V, 1, q3(unit), [mis(PI * r * r * roundTo(k, 1), "Nimm die senkrechte Höhe, nicht die schräge Seitenlinie.", `Die Seitenlinie ist ${rf(k, 1)} ${unit} lang, die Höhe nur ${un(h, unit)}.`), mis(2 * PI * r * h, "Das ist der Mantel eines geraden Zylinders. $V = \\pi \\cdot r^2 \\cdot h$."), piRemark(3.14 * r * r * h)]))],
          `Der Zylinder hat r = ${un(r, unit)}, die senkrechte Höhe beträgt ${un(h, unit)}. Welche Grundfläche setzt du in V = G · h ein?`,
          `V = π · ${sqn(r, unit)} · ${un(h, unit)} ≈ ${ru(V, 1, q3(unit))}`,
          [W("Cavalieri", "Wie ein gerader Zylinder mit derselben Grundfläche und Höhe."), W("Volumen", "", [`V = π · ${sqn(r, unit)} · ${un(h, unit)} ≈ ${ru(V, 1, q3(unit))}`])]), hintRetry: `Rechne zuerst die Grundfläche: π · ${sqn(r, unit)} ≈ ${ru(PI * r * r, 2, q2(unit))}.` }],
      };
    }
    const ctx = pick(rng, [
      { key: "muenzen", what: "Münzen", d: [1.6, 2.1, 2.3, 2.6], t: [0.15, 0.17, 0.2, 0.22] },
      { key: "bierdeckel", what: "runden Untersetzern", d: [9, 10, 10.7], t: [0.2, 0.25, 0.3] },
      { key: "cds", what: "CDs (ohne Loch gerechnet)", d: [12], t: [0.12] },
      { key: "pfannkuchen", what: "Pfannkuchen", d: [18, 20, 22], t: [0.4, 0.5, 0.6] },
      { key: "holzscheiben", what: "Holzscheiben", d: [8, 10, 12], t: [1, 1.5, 2] },
    ]);
    const d = pick(rng, ctx.d), t = pick(rng, ctx.t), n = randInt(rng, 8, 40);
    const r = d / 2, h = n * t, V = PI * r * r * h;
    const dd = V < 100 ? 2 : 1;
    return {
      context: ctx.key,
      intro: [text(`Ein Stapel aus ${n} gleichen ${ctx.what} (Durchmesser ${un(d, "cm")}, Dicke je ${un(t, "cm")}) ist schief verrutscht.`)],
      steps: [{ ...st(`Welches Volumen hat der Stapel? ${R(dd)}`, [text("V = ", rgapPi(V, dd, "cm³", [mis(PI * d * d * h, "Nimm den Radius, nicht den Durchmesser."), mis(PI * r * r * t, "Das ist nur eine Scheibe. Der Stapel ist so hoch wie alle zusammen.")]))],
        `${n} Scheiben sind je ${un(t, "cm")} dick und haben den Durchmesser ${un(d, "cm")}. Wie hoch ist der ganze Stapel?`,
        `h = ${n} · ${un(t, "cm")} = ${un(h, "cm")}; V = π · ${sqn(r, "cm")} · ${un(h, "cm")} ≈ ${rf(V, dd)} cm³`,
        [W("Höhe", "", [`${n} · ${un(t, "cm")} = ${un(h, "cm")}`]), W("Volumen", "Cavalieri: wie ein gerader Zylinder.", [`π · ${sqn(r, "cm")} · ${un(h, "cm")} ≈ ${rf(V, dd)} cm³`])]), hintRetry: `Rechne zuerst die Höhe: ${n} · ${un(t, "cm")} = ${un(h, "cm")}. Welches Volumen ergibt sich dann mit r = ${un(r, "cm")}?` }],
    };
  }
  const pairs: [string, boolean, string, number][] = [
    ["Quader und schiefes Prisma mit gleich großer Grundfläche und gleicher Höhe", true, "Bei beiden ist jeder Querschnitt so groß wie die Grundfläche.", 0],
    ["gerader und schiefer Zylinder mit gleicher Grundfläche und gleicher Höhe", true, "Beim Verschieben bleibt jeder Querschnitt ein gleich großer Kreis.", 1],
    ["Zylinder und Quader mit gleich großer Grundfläche und gleicher Höhe", true, "Jeder Querschnitt ist so groß wie die Grundfläche – die Form ist egal.", 2],
    ["gerade und schiefe Pyramide mit gleicher Grundfläche und gleicher Höhe", true, "Beide Querschnitte werden nach oben im selben Verhältnis kleiner, sind also in jeder Höhe gleich groß.", 3],
    ["gerader Stapel und verrutschter Stapel aus je 20 gleichen Münzen", true, "Jede Münze ist ein gleich großer Querschnitt – Verrutschen ändert nichts.", 4],
    ["Prisma und Pyramide mit gleicher Grundfläche und gleicher Höhe", false, "Die Querschnitte der Pyramide werden nach oben kleiner.", 5],
    ["Quader und Pyramide mit gleicher Grundfläche und gleicher Höhe", false, "Die Querschnitte der Pyramide werden nach oben kleiner.", 6],
    ["Stapel aus 20 gleichen Münzen und Stapel aus 20 Münzen, die nach oben immer kleiner werden (gleiche unterste Münze)", false, "Die Querschnitte sind oben nicht mehr gleich groß.", 7],
    ["Pyramide und Kegel (kreisförmige Grundfläche, läuft spitz zu) mit gleich großer Grundfläche und gleicher Höhe", true, "Beide Querschnitte werden nach oben im selben Verhältnis kleiner, sind also in jeder Höhe gleich groß.", 8],
    ["Prisma mit dreieckiger und Prisma mit sechseckiger Grundfläche, beide Grundflächen gleich groß, gleiche Höhe", true, "Jeder Querschnitt ist so groß wie die Grundfläche – die Form ist egal.", 9],
    ["zwei Zylinder mit gleicher Grundfläche, aber verschiedener Höhe", false, "Cavalieri verlangt auch die gleiche Höhe.", 10],
    ["Quader und schiefes Prisma mit gleich großer Grundfläche, der Quader ist aber höher", false, "Cavalieri verlangt auch die gleiche Höhe.", 11],
    ["Zylinder und ein gleich hoher Körper mit gleicher Grundfläche, der sich nach oben verjüngt", false, "Nur die Grundfläche ist gleich, die Querschnitte darüber nicht.", 12],
  ];
  const chosen = retry(() => shuffle(rng, pairs).slice(0, 3), (c) => c.some((p) => p[1]) && c.some((p) => !p[1]) && c.filter((p) => / und Pyramide mit/.test(p[0])).length <= 1);
  const opts = ["ja", "nein"];
  const rows: Inline[][][] = chosen.map(([desc, same, why]) => [[desc], [sel(opts, same ? 0 : 1, [{ option: same ? 1 : 0, message: same ? "Vergleiche die Querschnitte in jeder Höhe: Sind sie gleich groß?" : why }])]]);
  const reasons = chosen.map(([desc, same, why]) => `${desc}: ${same ? "ja" : "nein"} – ${why}`);
  return {
    steps: [st("Haben die beiden Körper nach dem Satz von Cavalieri sicher dasselbe Volumen?", [{ ...(table([["Körperpaar"], ["gleiches Volumen?"]], rows) as Extract<Content, { t: "table" }>), figs: chosen.map((c) => CAVA_PICS[c[3]]()) }],
      "Vergleiche bei jedem Paar die Querschnitte in gleichen Höhen. Wo sind sie gleich groß, wo nicht?",
      reasons.join(" "),
      [W("Bedingung", "Gleiche Höhe und gleich große Querschnitte in jeder Höhe (die Form darf verschieden sein)."), W("Paare", "Je Paar die Querschnitte vergleichen.", reasons)])],
  };
}

// pyramide-prisma-drittel -------------------------------------------------------------------------------------------

function pyrPrismaDrittel(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  if (level === 3) {
    const a = chance(rng, 0.7) ? randInt(rng, 2, 25) : randInt(rng, 1, 12) + 0.5;
    const Vw = a ** 3, Vp = Vw / 3;
    // Explosionsbild: Würfel, daneben die drei Pyramiden einzeln (gemeinsame Spitze E = Würfelecke oben vorn links)
    const c = 3;
    const cube = prismSolid([[0, 0], [c, 0], [c, c], [0, c]], c, false);
    const E: V3 = [0, c, 0];
    const bases: V3[][] = [
      [[0, 0, 0], [c, 0, 0], [c, 0, c], [0, 0, c]],
      [[c, 0, 0], [c, 0, c], [c, c, c], [c, c, 0]],
      [[0, 0, c], [c, 0, c], [c, c, c], [0, c, c]],
    ];
    const colors = ["accent", "coral", "muted"] as const;
    const items: FigureItem[] = [
      // Grundflächen der drei Pyramiden im Würfel in denselben Farben getönt
      ...bases.flatMap((bs, i) => hatchItems(bs.map((v) => cube.P(v)), 0.3, colors[i])),
      ...cube.items, { k: "point", at: cube.P(E) }, { k: "text", at: rp([cube.P(E)[0] - 0.6, cube.P(E)[1]]), text: "E" },
    ];
    bases.forEach((bs, i) => {
      const pyr = convexSolid([...bs, E], [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], { at: [7 + i * 6.5, 0], fillFaces: true, color: colors[i] });
      const xs = pyr.items.flatMap((it) => (it.k === "segment" ? [it.from[0], it.to[0]] : []));
      items.push(...pyr.items, { k: "text", at: rp([(Math.min(...xs) + Math.max(...xs)) / 2, 1]), text: `${i + 1}` });
    });
    return {
      intro: [text(`Ein Würfel mit der Kantenlänge ${un(a, unit)} wird in drei gleiche Pyramiden zerlegt. Alle haben ihre Spitze in der Würfelecke E, ihre Grundflächen sind die drei Würfelflächen, die E nicht berühren (Boden, rechte und hintere Fläche; im Würfel farbig). Rechts sind die Pyramiden 1, 2, 3 einzeln gezeichnet.`), figure(items, 0.8)],
      steps: [{ ...st(`Berechne Grundfläche, Höhe und Volumen einer Pyramide. Runde V auf Zehntel.`, [
        text("G = ", ngap(a * a, q2(unit), [mis(4 * a, "Die Grundfläche ist eine Würfelfläche: a · a.")])),
        text("h = ", ngap(a, unit, [mis(a / 2, "Die Spitze liegt in einer Ecke – die Höhe ist die ganze Kantenlänge."), mis(roundTo(a * Math.SQRT2, 2), "Die Höhe steht senkrecht auf der Grundfläche: eine Würfelkante.")])),
        text("V = ", rgap(Vp, 1, q3(unit), [mis(Vw, "Das ist der ganze Würfel. Eine Pyramide ist ein Drittel davon."), mis(Vw / 2, "Es sind drei Pyramiden, nicht zwei."), mis(a * a * a / 6, "Drei gleiche Pyramiden: je ein Drittel des Würfels.")])),
      ],
        `Die Grundfläche ist eine Würfelfläche der Kante ${un(a, unit)}. Welche Würfelkante steht senkrecht darauf?`,
        `G = ${sqn(a, unit)} = ${un(a * a, q2(unit))}; h = ${un(a, unit)}; V = ⅓ · ${un(a * a, q2(unit))} · ${un(a, unit)} ≈ ${ru(Vp, 1, q3(unit))} (ein Drittel von ${un(Vw, q3(unit))})`,
        [W("Würfel", "", [`V = (${un(a, unit)})³ = ${un(Vw, q3(unit))}`]), W("Eine Pyramide", "Drei gleiche Teile.", [`V = ${un(Vw, q3(unit))} : 3 ≈ ${ru(Vp, 1, q3(unit))}`])]), hintRetry: `G = ${un(a, unit)} · ${un(a, unit)}. Die Höhe ist so lang wie eine Würfelkante; rechne damit das Pyramidenvolumen.` }],
    };
  }
  const shape = pick(rng, ["square", "rect", "tri"] as const);
  const a = randInt(rng, 2, 6), b = shape === "square" ? a : randInt(rng, 2, 6), h = randInt(rng, 3, 7);
  const base: Pt[] = shape === "tri" ? [[0, 0], [a, 0], [a / 2, b]] : [[0, 0], [a, 0], [a, b], [0, b]];
  const s = scaleFor(Math.max(a, h), 4);
  // Zeichnung ohne Maße: bei entartetem Schrägbild Höhe/Tiefe nur im Bild leicht verändern (drawnVariant)
  const items = drawnVariant((k, depth): FigureItem[] => {
    const B = base.map(([x, z]) => rp([x * s, z * s * depth]));
    return [
      { k: "solid", shape: "prism", at: [0, 0], base: B, h: rp([h * s * k, 0])[0] },
      { k: "solid", shape: "pyramid", at: [(a + b * depth / 2) * s + 2, 0], base: B, h: rp([h * s * k, 0])[0] },
    ];
  }, (out) => out);
  const figAlt = figure(items);
  // Drittel-Anschauung (K 5.4): Quader mit den drei Pyramiden (gemeinsame Spitze E), daneben die drei einzeln – wie Stufe 3, ohne Maße
  const drittelItems = (() => {
    const box = prismSolid([[0, 0], [4, 0], [4, 3], [0, 3]], 3, false);
    const E: V3 = [0, 3, 0];
    const bases: V3[][] = [
      [[0, 0, 0], [4, 0, 0], [4, 0, 3], [0, 0, 3]],
      [[4, 0, 0], [4, 0, 3], [4, 3, 3], [4, 3, 0]],
      [[0, 0, 3], [4, 0, 3], [4, 3, 3], [0, 3, 3]],
    ];
    const colors = ["accent", "coral", "muted"] as const;
    const its: FigureItem[] = [
      ...bases.flatMap((bs, i) => hatchItems(bs.map((v) => box.P(v)), 0.3, colors[i])),
      ...box.items, { k: "point", at: box.P(E) }, { k: "text", at: rp([box.P(E)[0] - 0.6, box.P(E)[1]]), text: "E" },
    ];
    bases.forEach((bs, i) => {
      const pyr = convexSolid([...bs, E], [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], { at: [7 + i * 6.5, 0], fillFaces: true, color: colors[i] });
      const xs = pyr.items.flatMap((it) => (it.k === "segment" ? [it.from[0], it.to[0]] : []));
      its.push(...pyr.items, { k: "text", at: rp([(Math.min(...xs) + Math.max(...xs)) / 2, 1]), text: `${i + 1}` });
    });
    return its;
  })();
  // sichtbar geändert (Drittel-Anschauung), Schlüssel bleibt: bisherige Zeichnung als keyAs
  const fig: Content = { ...figure(drittelItems, 0.8), keyAs: [figAlt] };
  if (level === 1) {
    const Vpr = 3 * randInt(rng, 4, 150);
    return {
      intro: [text("Prisma und Pyramide haben dieselbe Grundfläche und dieselbe Höhe."), fig],
      steps: [
        st("Welcher Bruchteil des Prismas ist die Pyramide?", [text("$V_{Pyramide}$ = ", { frac: { num: ngap(1), den: ngap(3), reduce: "remark" } }, " · $V_{Prisma}$")],
          "Wie oft muss man die Pyramide mit Wasser füllen, um das Prisma zu füllen?",
          "Dreimal – die Pyramide hat ein Drittel des Volumens.",
          [W("Umfüllen", "Die Pyramide passt dreimal ins Prisma."), W("Anteil", "V_Pyramide = ⅓ · V_Prisma")]),
        st(`Das Prisma hat das Volumen ${un(Vpr, q3(unit))}. Wie groß ist das Volumen der Pyramide?`, [text("$V_{Pyramide}$ = ", ngap(Vpr / 3, q3(unit), [mis(Vpr * 3, "Die Pyramide ist kleiner als das Prisma: teilen durch 3."), mis(Vpr / 2, "Ein Drittel, nicht die Hälfte.")]))],
          `Das Prisma fasst ${un(Vpr, q3(unit))}. Welchen Bruchteil davon nimmt die Pyramide ein?`,
          `${un(Vpr, q3(unit))} : 3 = ${un(Vpr / 3, q3(unit))}`,
          [W("Regel", "V_Pyramide = ⅓ · V_Prisma"), W("Rechnen", "", [`${un(Vpr, q3(unit))} : 3 = ${un(Vpr / 3, q3(unit))}`])]),
      ],
    };
  }
  if (chance(rng, 0.6)) {
    const Vpy = randInt(rng, 3, 400) + (chance(rng, 0.3) ? 0.5 : 0);
    return {
      intro: [text("Prisma und Pyramide haben dieselbe Grundfläche und dieselbe Höhe."), fig],
      steps: [st(`Die Pyramide hat das Volumen ${un(Vpy, q3(unit))}. Wie groß ist das Volumen des Prismas?`, [text("$V_{Prisma}$ = ", ngap(Vpy * 3, q3(unit), [mis(roundTo(Vpy / 3, 2), "Das Prisma ist größer: Es fasst dreimal so viel wie die Pyramide.", "Die Pyramide ist ein Drittel des Prismas – also ist das Prisma dreimal so groß."), mis(Vpy * 2, "Dreimal, nicht doppelt.")]))],
        `Die Pyramide fasst ${un(Vpy, q3(unit))}. Wie oft passt dieses Volumen ins Prisma?`,
        `${un(Vpy, q3(unit))} · 3 = ${un(Vpy * 3, q3(unit))}`,
        [W("Regel", "V_Prisma = 3 · V_Pyramide"), W("Rechnen", "", [`${un(Vpy, q3(unit))} · 3 = ${un(Vpy * 3, q3(unit))}`])])],
    };
  }
  const hp = randInt(rng, 2, 20);
  return {
    intro: [text(`Ein Prisma ist ${un(hp, unit)} hoch. Eine Pyramide hat dieselbe Grundfläche.`)],
    steps: [st("Wie hoch muss die Pyramide sein, damit beide dasselbe Volumen haben?", [text("$h_{Pyramide}$ = ", ngap(3 * hp, unit, [mis(hp, "Bei gleicher Höhe hat die Pyramide nur ein Drittel des Volumens."), mis(roundTo(hp / 3, 2), "Die Pyramide muss höher werden, nicht niedriger.")]))],
      `Das Prisma ist ${un(hp, unit)} hoch. Wie muss die Höhe der Pyramide dazu passen, damit ihr Volumen gleich groß wird?`,
      `⅓ · G · h = G · ${un(hp, unit)} → h = 3 · ${un(hp, unit)} = ${un(3 * hp, unit)}`,
      [W("Gleichsetzen", "", [`⅓ · G · h = G · ${un(hp, unit)}`]), W("Lösen", "Beide Seiten durch G teilen, mal 3.", [`h = ${nf(3 * hp)} ${unit}`])])],
  };
}

// pyramide-volumen ---------------------------------------------------------------------------------------------------

function vpMistakes(G: number, h: number): Mistake[] {
  return [
    mis(G * h, "Das ist das Volumen eines Prismas. Die Pyramide hat nur ein Drittel davon.", "V = ⅓ · G · h – das ⅓ fehlt."),
    mis((G * h) / 2, "Ein Drittel, nicht die Hälfte: V = ⅓ · G · h."),
    mis(G / 3, "Multipliziere noch mit der Höhe."),
  ];
}

function pyrVolumen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = q2(unit), U3 = q3(unit);
  if (level === 1) {
    const a = randInt(rng, 2, 15), h = retry(() => randInt(rng, 2, 20), (x) => x !== 3);
    const G = a * a, V = (G * h) / 3;
    const fig = pyramidFig(squareBase(a), h, { show: ["h"], labels: { a: `a = ${un(a, unit)}`, h: `h = ${un(h, unit)}` } });
    return {
      steps: [st(`Berechne Grundfläche und Volumen der quadratischen Pyramide. Runde V auf Zehntel.`, [fig,
        text("G = ", ngap(G, U2, [mis(4 * a, "Das ist der Umfang. G = a · a."), mis(2 * a, "$a^2$ heißt $a \\cdot a$.")])),
        text(`${TEX.VP} = `, rgap(V, 1, U3, vpMistakes(G, h)))],
        `Was ergibt ${un(a, unit)} · ${un(a, unit)} für die Grundfläche unten?`,
        `G = ${sqn(a, unit)} = ${un(G, U2)}; V = ⅓ · ${un(G, U2)} · ${un(h, unit)} ≈ ${ru(V, 1, U3)}`,
        [W("Grundfläche", "", [`G = ${un(a, unit)} · ${un(a, unit)} = ${un(G, U2)}`]), W("Volumen", "Ein Drittel von G · h.", [`V = ${un(G, U2)} · ${un(h, unit)} : 3 ≈ ${ru(V, 1, U3)}`])])],
    };
  }
  if (level === 2) {
    if (chance(rng, 0.5)) {
      const { a, b } = retry(() => ({ a: randInt(rng, 2, 15), b: randInt(rng, 2, 15) }), (v) => v.a !== v.b);
      const h = retry(() => randInt(rng, 2, 20), (x) => x !== 3), G = a * b, V = (G * h) / 3;
      const fig = pyramidFig(rectBase(a, b), h, { show: ["h"], labels: { a: `a = ${un(a, unit)}`, b: `b = ${un(b, unit)}`, h: `h = ${un(h, unit)}` } });
      return {
        steps: [st(`Berechne Grundfläche und Volumen. Runde V auf Zehntel.`, [fig, text("G = ", ngap(G, U2, [mis(2 * (a + b), "Das ist der Umfang. G = a · b.")])), text("V = ", rgap(V, 1, U3, vpMistakes(G, h)))],
          `a = ${un(a, unit)} und b = ${un(b, unit)}. Wie groß ist die rechteckige Grundfläche, bevor du mit ${un(h, unit)} und ⅓ weiterrechnest?`,
          `G = ${un(a, unit)} · ${un(b, unit)} = ${un(G, U2)}; V = ⅓ · ${un(G, U2)} · ${un(h, unit)} ≈ ${ru(V, 1, U3)}`,
          [W("Grundfläche", "Rechteck.", [`G = ${un(a, unit)} · ${un(b, unit)} = ${un(G, U2)}`]), W("Volumen", "", [`V = ${un(G, U2)} · ${un(h, unit)} : 3 ≈ ${ru(V, 1, U3)}`])])],
      };
    }
    const g = randInt(rng, 3, 14), hg = randInt(rng, 2, 12), h = randInt(rng, 4, 20);
    const G = (g * hg) / 2, V = (G * h) / 3;
    const fig = pyramidFig([[0, 0], [g, 0], [g * pick(rng, [0.3, 0.5, 0.6]), hg]], h, { show: ["h"], labels: { a: `g = ${un(g, unit)}`, h: `h = ${un(h, unit)}` } });
    return {
      intro: [text(`Die Grundfläche ist ein Dreieck mit der Grundseite g = ${un(g, unit)} und der Dreieckshöhe ${un(hg, unit)}. Die Pyramide ist h = ${un(h, unit)} hoch.`)],
      steps: [st(`Berechne Grundfläche und Volumen. Runde V auf Zehntel.`, [fig, text("G = ", ngap(G, U2, [mis(g * hg, "Ein Dreieck ist halb so groß wie das Rechteck $g \\cdot h_g$.", "$G = \\frac{1}{2} \\cdot g \\cdot h_g$.")])), text("V = ", rgap(V, 1, U3, [...vpMistakes(G, h), mis((g * hg * h) / 3, "Die Dreiecksfläche ist $\\frac{1}{2} \\cdot g \\cdot h_g$.")]))],
        `Die Grundseite ist ${un(g, unit)}, die Dreieckshöhe ${un(hg, unit)}, die Körperhöhe ${un(h, unit)}. Welche zwei Höhen brauchst du wofür?`,
        `G = ½ · ${un(g, unit)} · ${un(hg, unit)} = ${un(G, U2)}; V = ⅓ · ${un(G, U2)} · ${un(h, unit)} ≈ ${ru(V, 1, U3)}`,
        [W("Grundfläche", "Dreieck.", [`G = ${un(g, unit)} · ${un(hg, unit)} : 2 = ${un(G, U2)}`]), W("Volumen", "", [`V = ${un(G, U2)} · ${un(h, unit)} : 3 ≈ ${ru(V, 1, U3)}`])])],
    };
  }
  const { a, h } = retry(() => ({ a: randInt(rng, 2, 12), h: randInt(rng, 4, 20) }), (v) => {
    const t = (Math.sqrt(3) / 4) * v.a * v.a;
    return sameRounded(6 * roundTo(t, 2), 6 * t, 1) && sameRounded((roundTo(6 * t, 1) * v.h) / 3, (6 * t * v.h) / 3, 1);
  });
  const T = (Math.sqrt(3) / 4) * a * a, G = 6 * T, V = (G * h) / 3;
  // Sechseck im Schrägbild: gegenüberliegende Ecken liegen fast senkrecht übereinander (Seitenkanten fallen zusammen) –
  // dann die Grundfläche in der Zeichnung etwas drehen
  // (sehr spitze Pyramide: zusätzlich in der Zeichnung stauchen, das übernimmt pyramidFig)
  // sehr schlanke Pyramide (a klein, h groß): Höhe nur in der Zeichnung stauchen (Beschriftung nennt das echte h)
  const hexFit = Array.from({ length: 23 }, (_, n) => 1.1 ** -n).flatMap((k) => [0, 5, -5, 10, -10, 15, -15, 20, -20, 25, -25, 30].map((deg) => ({ k, bs: turnBase(regularBase(6, a), deg) })))
    .find(({ k, bs }) => plainSolidOk(bs, h * k)) ?? { k: 1, bs: regularBase(6, a) };
  const fig = pyramidFig(hexFit.bs, h * hexFit.k, { show: ["h"], labels: { a: `a = ${un(a, unit)}`, h: `h = ${un(h, unit)}` } });
  return {
    intro: [text(`Die Grundfläche ist ein regelmäßiges Sechseck mit der Seitenlänge a = ${un(a, unit)}. Es besteht aus sechs gleichseitigen Dreiecken.`)],
    steps: [st("Berechne ein Dreieck (auf Hundertstel), G und V (auf Zehntel).", [fig,
      text("Ein Dreieck: ", rgap(T, 2, U2, [mis(a * a / 2, "Die Höhe des gleichseitigen Dreiecks ist $a \\cdot \\sqrt{3} : 2$, nicht $a$."), mis((Math.sqrt(3) / 2) * a * a, "Vergiss das ½ der Dreiecksformel nicht.")])),
      text("G = ", rgap(G, 1, U2, [mis(T, "Das Sechseck besteht aus sechs Dreiecken."), mis(3 * T, "Es sind sechs Dreiecke.")])),
      text("V = ", rgap(V, 1, U3, vpMistakes(G, h)))],
      `Die Sechseckseite ist a = ${un(a, unit)}. Wie groß ist eines der sechs gleichseitigen Dreiecke, bevor du sie zusammenfasst?`,
      `Dreieck: ½ · ${un(a, unit)} · (${un(a, unit)} · √3 : 2) ≈ ${ru(T, 2, U2)}; G ≈ 6 · ${ru(T, 2, U2)} ≈ ${ru(G, 1, U2)}; V ≈ ⅓ · ${ru(G, 1, U2)} · ${un(h, unit)} ≈ ${ru(V, 1, U3)}`,
      [W("Dreieck", "Höhe $a \\cdot \\sqrt{3} : 2$.", [`½ · ${un(a, unit)} · (${un(a, unit)} · √3 : 2) ≈ ${ru(T, 2, U2)}`]), W("Sechseck", "", [`G ≈ 6 · ${ru(T, 2, U2)} ≈ ${ru(G, 1, U2)}`]), W("Volumen", "", [`V ≈ ${ru(G, 1, U2)} · ${un(h, unit)} : 3 ≈ ${ru(V, 1, U3)}`])])],
  };
}

// pyramide-volumen-hoehe -------------------------------------------------------------------------------------------

function pyrVHoehe(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U3 = q3(unit);
  if (level === 1) {
    const { a, hs } = retry(() => { const a0 = pick(rng, [4, 6, 8, 10, 12, 5, 7]); return { a: a0, hs: randInt(rng, Math.ceil(a0 / 2) + 1, a0 + 10) }; }, (v) => {
      const h0 = Math.sqrt(v.hs * v.hs - sq(v.a / 2));
      return sameRounded((v.a * v.a * roundTo(h0, 2)) / 3, (v.a * v.a * h0) / 3, 1);
    });
    const h = Math.sqrt(hs * hs - sq(a / 2)), V = (a * a * h) / 3;
    const fig = pyramidFig(squareBase(a), h, { show: ["triangle"], labels: { a: `a = ${un(a, unit)}`, hs: `hₐ = ${un(hs, unit)}`, h: "h" } });
    return {
      steps: [st("Berechne erst die Körperhöhe h (auf Hundertstel), dann das Volumen (auf Zehntel).", [fig,
        text("h = ", rgap(h, 2, unit, [mis(Math.sqrt(hs * hs + sq(a / 2)), "hₐ ist die Hypotenuse: $h^2 = h_a^2 - \\left(\\frac{a}{2}\\right)^2$.", "Die Körperhöhe ist kürzer als die Seitenhöhe."), mis(Math.sqrt(hs * hs - a * a), "Im Stützdreieck liegt die halbe Grundkante."), mis(hs - a / 2, "Pythagoras: mit Quadraten rechnen.")])),
        text("V = ", rgap(V, 1, U3, [...vpMistakes(a * a, h), mis((a * a * hs) / 3, "Für das Volumen brauchst du die Körperhöhe h, nicht hₐ.", "Die Seitenhöhe liegt schräg in der Seitenfläche.")]))],
        `a = ${un(a, unit)} und hₐ = ${un(hs, unit)}. Wie lang ist die halbe Grundkante a : 2 im Stützdreieck?`,
        `h = √(${sqn(hs, unit)} − ${sqn(a / 2, unit)}) ≈ ${ru(h, 2, unit)}; V = ⅓ · ${sqn(a, unit)} · ${ru(h, 2, unit)} ≈ ${ru(V, 1, U3)}`,
        [W("Körperhöhe", "Pythagoras im Stützdreieck.", [`h = √(${sqn(hs, unit)} − ${sqn(a / 2, unit)}) ≈ ${ru(h, 2, unit)}`]), W("Volumen", "", [`V = ⅓ · ${un(a * a, q2(unit))} · ${ru(h, 2, unit)} ≈ ${ru(V, 1, U3)}`])])],
    };
  }
  const rect = level === 3;
  const { a, b, s } = retry(() => {
    const a0 = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]), b0 = rect ? pick(rng, [3, 4, 6, 8, 9, 10]) : a0;
    return { a: a0, b: b0, s: randInt(rng, Math.ceil(Math.hypot(a0, b0) / 2) + 1, Math.ceil(Math.hypot(a0, b0) / 2) + 10) };
  }, (v) => {
    if (rect && v.a === v.b) return false;
    const d2 = Math.hypot(v.a, v.b) / 2, h0 = Math.sqrt(v.s * v.s - d2 * d2);
    const hr = Math.sqrt(v.s * v.s - sq(roundTo(d2, 2)));
    return sameRounded(hr, h0, 2) && sameRounded((v.a * v.b * roundTo(h0, 2)) / 3, (v.a * v.b * h0) / 3, 1);
  });
  const d = Math.hypot(a, b), d2 = d / 2, h = Math.sqrt(s * s - d2 * d2), G = a * b, V = (G * h) / 3;
  const fig = pyramidFig(rect ? rectBase(a, b) : squareBase(a), h, { show: ["h", "diag"], labels: { a: `a = ${un(a, unit)}`, ...(rect ? { b: `b = ${un(b, unit)}` } : {}), s: `s = ${un(s, unit)}`, h: "h" } });
  return {
    intro: [text(`Eine Pyramide mit ${rect ? "rechteckiger" : "quadratischer"} Grundfläche hat die Seitenkante s = ${un(s, unit)}.`)],
    steps: [st("Berechne die halbe Diagonale und die Körperhöhe (auf Hundertstel), dann das Volumen (auf Zehntel).", [fig,
      text("$\\frac{d}{2}$ = ", rgap(d2, 2, unit, [mis(a / 2, "Die Seitenkante endet in einer Ecke: Du brauchst die halbe Diagonale.", "Vom Fußpunkt zur Ecke ist es die halbe Diagonale."), mis(d, "Nur die halbe Diagonale.")])),
      text("h = ", rgap(h, 2, unit, [mis(Math.sqrt(s * s + d2 * d2), "s ist die Hypotenuse: $h^2 = s^2 - \\left(\\frac{d}{2}\\right)^2$.", "Die Seitenkante ist die längste Seite im Dreieck."), mis(Math.sqrt(s * s - sq(a / 2)), "Mit a/2 erhältst du die Seitenhöhe, nicht h.")])),
      text("V = ", rgap(V, 1, U3, vpMistakes(G, h)))],
      rect ? `a = ${un(a, unit)}, b = ${un(b, unit)}, s = ${un(s, unit)}. Wie lang ist die halbe Diagonale des Rechtecks?` : `a = ${un(a, unit)} und s = ${un(s, unit)}. Wie lang ist die halbe Diagonale, bevor du h bestimmst?`,
      `d/2 = ${rect ? `√(${sqn(a, unit)} + ${sqn(b, unit)}) : 2` : `${un(a, unit)} · √2 : 2`} ≈ ${ru(d2, 2, unit)}; h = √(${sqn(s, unit)} − (${ru(d2, 2, unit)})²) ≈ ${ru(h, 2, unit)}; V ≈ ⅓ · ${un(G, q2(unit))} · ${ru(h, 2, unit)} ≈ ${ru(V, 1, U3)}`,
      [W("Diagonale", "", [`d/2 ≈ ${rf(d2, 2)} ${unit}`]), W("Körperhöhe", "s ist die Hypotenuse.", [`h = √(${sqn(s, unit)} − (${ru(d2, 2, unit)})²) ≈ ${ru(h, 2, unit)}`]), W("Volumen", "", [`V = ⅓ · ${un(G, q2(unit))} · ${ru(h, 2, unit)} ≈ ${ru(V, 1, U3)}`])])],
  };
}

// pyramide-volumen-rueckwaerts -------------------------------------------------------------------------------------

function pyrVRueck(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = q2(unit), U3 = q3(unit);
  if (level === 1) {
    const G = randInt(rng, 4, 150), h = randInt(rng, 2, 20);
    const V = (G * h) / 3;
    const Vs = Number.isInteger(V) ? V : roundTo(V, 1);
    const hh = (3 * Vs) / G;
    const exact = Number.isInteger(V);
    return {
      intro: [text(`Eine Pyramide hat die Grundfläche G = ${un(G, U2)} und das Volumen V = ${un(Vs, U3)}.`)],
      steps: [st(`Stelle nach h um und berechne die Höhe.${exact ? "" : " " + R(1)}`, [
        { t: "math", tex: "\\begin{aligned} V &= \\tfrac{1}{3} \\cdot G \\cdot h && \\cmd{\\cdot}{3} \\\\ 3V &= G \\cdot h && \\cmd{:}{G} \\end{aligned}" },
        text("3 · V = ", exact ? ngap(3 * Vs, U3, [mis(Vs / 3, "Mal 3, nicht durch 3.")]) : rgap(3 * Vs, 1, U3, [mis(Vs / 3, "Mal 3, nicht durch 3.")])),
        text("h = ", exact ? ngap(hh, unit, [mis(Vs / G, "Das ⅓ fehlt: Multipliziere V erst mit 3.", "Aus $V = \\frac{1}{3} \\cdot G \\cdot h$ folgt $h = 3 \\cdot V : G$."), mis((Vs * G) / 3, "Teile durch G.")]) : rgap(hh, 1, unit, [mis(Vs / G, "Das ⅓ fehlt: Multipliziere V erst mit 3.", "Aus $V = \\frac{1}{3} \\cdot G \\cdot h$ folgt $h = 3 \\cdot V : G$.")])),
      ],
        `G = ${un(G, U2)} und V = ${un(Vs, U3)}. Was rechnest du zuerst, um h allein stehen zu lassen?`,
        `3 · ${un(Vs, U3)} = ${un(3 * Vs, U3)}; h = ${un(3 * Vs, U3)} : ${un(G, U2)} ${exact ? "=" : "≈"} ${exact ? nf(hh) : rf(hh, 1)} ${unit}`,
        [W("Mal 3", "", [`3V = 3 · ${un(Vs, U3)} = ${un(3 * Vs, U3)}`]), W("Durch G", "", [`h = ${un(3 * Vs, U3)} : ${un(G, U2)} ${exact ? "=" : "≈"} ${exact ? nf(hh) : rf(hh, 1)} ${unit}`])])],
    };
  }
  if (level === 2) {
    const { h, Vs } = retry(() => {
      const a0 = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 2.5, 4.5]), h0 = randInt(rng, 2, 20);
      return { a: a0, h: h0, Vs: roundTo((a0 * a0 * h0) / 3, 1) };
    }, (v) => sameRounded(Math.sqrt(roundTo((3 * v.Vs) / v.h, 2)), Math.sqrt((3 * v.Vs) / v.h), 1));
    const a2 = (3 * Vs) / h, aa = Math.sqrt(a2);
    return {
      intro: [text(`Eine quadratische Pyramide ist ${un(h, unit)} hoch und hat das Volumen ${un(Vs, U3)}.`)],
      steps: [st("Berechne a² (auf Hundertstel) und die Grundkante a (auf Zehntel).", [
        { t: "math", tex: "V = \\tfrac{1}{3} \\cdot a^2 \\cdot h \\quad \\Rightarrow \\quad a^2 = 3V : h" },
        text("$a^2$ = ", rgap(a2, 2, U2, [mis(Vs / h, "Das ⅓ fehlt: 3 · V : h.")])),
        text("a = ", rgap(aa, 1, unit, [mis(a2 / 2, "Aus $a^2$ wird $a$ mit der Wurzel, nicht durch Halbieren."), mis(a2, "Das ist noch $a^2$. Ziehe die Wurzel."), mis(Math.sqrt(Vs / h), "Das ⅓ fehlt: 3 · V : h.")])),
      ],
        `V = ${un(Vs, U3)} und h = ${un(h, unit)}. Wie groß wird a², bevor du die Wurzel ziehst?`,
        `a² = 3 · ${un(Vs, U3)} : ${un(h, unit)} ≈ ${ru(a2, 2, U2)}; a = √(${ru(a2, 2, U2)}) ≈ ${ru(aa, 1, unit)}`,
        [W("Umstellen", "", [`a² = 3 · ${un(Vs, U3)} : ${un(h, unit)} ≈ ${ru(a2, 2, U2)}`]), W("Wurzel", "", [`a ≈ ${rf(aa, 1)} ${unit}`])])],
    };
  }
  const a = randInt(rng, 3, 15), h = randInt(rng, 3, 20);
  const f = pick(rng, [2, 2, 3, 1.5, 4]);
  const fw = f === 2 ? "verdoppelt" : f === 3 ? "verdreifacht" : f === 4 ? "vervierfacht" : "um die Hälfte vergrößert (· 1,5)";
  const sf = Math.sqrt(f), aNew = a * sf, pct = (sf - 1) * 100;
  const pctRounded = (roundTo(aNew, 1) / a - 1) * 100;
  // Weiterrechnen mit gerundetem a_neu: je nach Rundung des Prozentwerts auf- oder abgerundet
  const alt = [pctRounded, Math.floor(pctRounded), Math.ceil(pctRounded)].filter((v) => roundTo(v, 0) !== roundTo(pct, 0)).map((v) => ({ value: v, message: "Fast – rechne mit dem ungerundeten a_neu (a · √" + nf(f) + ").", remark: true }) as Mistake);
  return {
    intro: [text(`Eine quadratische Pyramide hat a = ${un(a, unit)} und h = ${un(h, unit)}. Ihr Volumen soll ${fw} werden – einmal nur durch eine größere Höhe, einmal nur durch eine größere Grundkante.`)],
    steps: [st("Berechne die neue Höhe (bei gleichem a) und die neue Grundkante (bei gleichem h) und vergleiche. Runde a auf Zehntel, Prozent auf Einer; rechne für die Prozente mit dem ungerundeten a_neu.", [
      text("$h_{neu}$ = ", ngap(f * h, unit, [mis(roundTo(h * sf, 1), "h steht nur einmal in der Formel: Die Höhe ändert sich mit demselben Faktor wie das Volumen."), mis(roundTo(h * sf, 2), "h steht nur einmal in der Formel: Die Höhe ändert sich mit demselben Faktor wie das Volumen.")])),
      text("$a_{neu}$ = ", rgap(aNew, 1, unit, [mis(f * a, `Mit a · ${nf(f)} würde G ${nf(f * f)}-mal so groß – zu viel.`, "a steht quadriert in $V = \\frac{1}{3} \\cdot a^2 \\cdot h$."), mis(a * (1 + (f - 1) / 2), `$a^2$ muss ${nf(f)}-mal so groß werden: a mit √${nf(f)} multiplizieren.`)])),
      text(`Vergleich: h wächst um ${nf((f - 1) * 100)} %, a wächst nur um `, rgap(pct, 0, "%", [...alt, mis((f - 1) * 100, `a wird nicht mit ${nf(f)} multipliziert, sondern mit √${nf(f)}.`, `a · √${nf(f)} – nicht a · ${nf(f)}.`), mis(sf * 100, "Gefragt ist die Zunahme: Ziehe die ursprünglichen 100 % ab.")]), "."),
    ],
      `Bei a = ${un(a, unit)} und h = ${un(h, unit)}: Was ändert sich an h, wenn a bleibt, und was an a, wenn h bleibt?`,
      `h_neu = ${nf(f)} · ${un(h, unit)} = ${un(f * h, unit)}; a_neu = ${un(a, unit)} · √${nf(f)} ${f === 4 ? `= ${un(aNew, unit)}` : `≈ ${ru(aNew, 1, unit)}`}; √${nf(f)} ${f === 4 ? "= 2" : `≈ ${rf(sf, 3)}`} → +${rf(pct, 0)} %`,
      [W("Höhe", "h mit demselben Faktor wie V.", [`h_neu = ${nf(f * h)} ${unit}`]), W("Grundkante", `$a^2$ soll ${nf(f)}-mal so groß werden: a · √${nf(f)}.`, [`a_neu = ${un(a, unit)} · √${nf(f)} ${f === 4 ? `= ${un(aNew, unit)}` : `≈ ${ru(aNew, 1, unit)}`}`]), W("Vergleich", "Zunahme = (Faktor − 1) · 100 %.", [`√${nf(f)} ${f === 4 ? "= 2" : `≈ ${rf(sf, 3)}`} → +${rf(pct, 0)} %`])])],
  };
}

// pyramide-sachaufgaben -----------------------------------------------------------------------------------------------

/** große Pyramide mit Schnitt parallel zur Grundfläche (a und h beschriftet, die kleine Pyramide ohne Maße); Glas: auf der Spitze stehend */
function tipPic(a: number, h: number, k: number, u: string, upsideDown: boolean): Solid3Content {
  const m = a / 2;
  // h als Maßlinie neben dem Körper (nicht an der Schnittkante, die zur kleinen Pyramide gehört): in derselben Tiefe wie
  // Spitze und Grundflächenmitte, damit sie genau von der Grundflächenebene bis zur Spitze reicht; dünne Hilfslinie zur Spitze
  const x = m + a * 0.6;
  if (!upsideDown) return {
    t: "solid3d", parts: [{ shape: "pyramid", base: { n: 4, a }, h, labels: { a: un(a, u) } }], cuts: [{ p: [0, 0, clean(h * (1 - k))], n: [0, 0, 1] }],
    segments: [{ from: [0, 0, h], to: [x, 0, h], dashed: true, color: "muted" }, { from: [m, 0, 0], to: [x, 0, 0], dashed: true, color: "muted" }],
    dims: [{ from: [x, 0, 0], to: [x, 0, h], text: `h = ${un(h, u)}`, side: [1, 0, 0] }],
  };
  return {
    t: "solid3d",
    parts: [{ shape: "polyhedron", verts: [[-m, -m, h], [m, -m, h], [m, m, h], [-m, m, h], [0, 0, 0]], faces: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] }],
    cuts: [{ p: [0, 0, clean(h * k)], n: [0, 0, 1] }],
    dims: [{ from: [-m, -m, h], to: [m, -m, h], text: un(a, u) }, { from: [x, 0, 0], to: [x, 0, h], text: un(h, u), side: [1, 0, 0] }],
    segments: [{ from: [0, 0, 0], to: [x, 0, 0], dashed: true, color: "muted" }, { from: [m, 0, h], to: [x, 0, h], dashed: true, color: "muted" }],
  };
}

function pyrSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, [
      { key: "zelt", what: "Ein pyramidenförmiges Zelt", u: "m", a: [2, 2.2, 2.5, 3], h: [1.5, 1.8, 2, 2.2], dd: 2, unitV: "m³", ask: "Wie viel Luft ist im Zelt?" },
      { key: "glaspyramide", what: "Eine Glaspyramide über einem Museumseingang", u: "m", a: [8, 10, 12, 15], h: [5, 6, 7.5, 9], dd: 0, unitV: "m³", ask: "Wie groß ist der Luftraum, den die Lüftung versorgen muss?" },
      { key: "turmdach", what: "Ein Kirchturmdach (Pyramide)", u: "m", a: [4, 5, 6], h: [6, 8, 10, 12], dd: 1, unitV: "m³", ask: "Wie groß ist der Raum unter dem Dach?" },
      { key: "kerze", what: "Eine Pyramidenkerze", u: "cm", a: [5, 6, 7, 8], h: [8, 10, 12, 15], dd: 0, unitV: "cm³", ask: "Wie viel Wachs braucht man dafür?" },
      { key: "pralinen", what: "Eine pyramidenförmige Pralinenschachtel", u: "cm", a: [6, 8, 9, 10], h: [6, 8, 9, 10], dd: 0, unitV: "cm³", ask: "Wie viel passt hinein?" },
      { key: "dachboden", what: "Ein Zeltdach über einem Gartenhaus", u: "m", a: [3, 3.5, 4, 4.5], h: [1.5, 1.8, 2], dd: 2, unitV: "m³", ask: "Wie groß ist der Stauraum unter dem Dach?" },
      { key: "deko", what: "Eine Deko-Pyramide aus Holz", u: "cm", a: [10, 12, 15, 20], h: [12, 15, 20, 25], dd: 0, unitV: "cm³", ask: "Wie viel Holz steckt darin?" },
    ]);
    const a = pick(rng, ctx.a), h = pick(rng, ctx.h);
    const V = (a * a * h) / 3;
    return {
      context: ctx.key,
      steps: [st(`${ctx.what} hat eine quadratische Grundfläche mit a = ${un(a, ctx.u)} und ist ${un(h, ctx.u)} hoch. ${ctx.ask} ${R(ctx.dd)}`,
        [pyramidFig(squareBase(a), h, { show: ["h"], labels: { a: `a = ${un(a, ctx.u)}`, h: `h = ${un(h, ctx.u)}` } }), text("V = ", rgap(V, ctx.dd, ctx.unitV, vpMistakes(a * a, h)))],
        `Die Grundkante ist ${un(a, ctx.u)}, die Höhe ${un(h, ctx.u)}. Welche Grundfläche G setzt du in V = ⅓ · G · h ein?`,
        `V = ⅓ · ${sqn(a, ctx.u)} · ${un(h, ctx.u)} ≈ ${rf(V, ctx.dd)} ${ctx.unitV}`,
        [W("Grundfläche", "", [`G = ${sqn(a, ctx.u)} = ${un(a * a, q2(ctx.u))}`]), W("Volumen", "", [`V = ${un(a * a, q2(ctx.u))} · ${un(h, ctx.u)} : 3 ≈ ${rf(V, ctx.dd)} ${ctx.unitV}`])])],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { key: "turmdach", what: "Das Dach eines Turms", mat: "Kupferblech", a: [4, 4.5, 5, 6, 7, 8], h: [5, 6, 7, 8, 10] },
      { key: "pavillon", what: "Das Dach eines Pavillons", mat: "Dachpappe", a: [3, 3.5, 4, 4.5, 5, 6], h: [1.2, 1.5, 1.8, 2, 2.5] },
      { key: "gartenhaus", what: "Das Zeltdach eines Gartenhauses", mat: "Schindeln", a: [2.5, 3, 3.5, 4, 4.5], h: [1, 1.2, 1.5, 1.8, 2] },
      { key: "glaspyramide", what: "Eine Glaspyramide (ohne Boden)", mat: "Glas", a: [8, 10, 12], h: [5, 6, 8] },
      { key: "zelt", what: "Ein Pyramidenzelt (ohne Boden)", mat: "Zeltstoff", a: [2, 2.5, 3], h: [1.8, 2, 2.4] },
      { key: "kirchturm", what: "Die Spitze eines Kirchturms", mat: "Schieferplatten", a: [5, 6, 7], h: [12, 15, 18] },
    ]);
    const { a, h, p } = retry(() => ({ a: pick(rng, ctx.a), h: pick(rng, ctx.h), p: pick(rng, [5, 6, 8, 10, 12, 15]) }), (v) => {
      const hs0 = Math.sqrt(v.h * v.h + sq(v.a / 2)), M0 = 2 * v.a * hs0;
      const Mr = roundTo(2 * v.a * roundTo(hs0, 2), 2);
      return sameRounded(Mr, M0, 2) && sameRounded(roundTo(M0, 2) * (1 + v.p / 100), M0 * (1 + v.p / 100), 1);
    });
    const hs = Math.sqrt(h * h + sq(a / 2)), M = 2 * a * hs, B = M * (1 + p / 100);
    return {
      context: ctx.key,
      intro: [text(`${ctx.what} ist eine quadratische Pyramide mit a = ${un(a, "m")} und h = ${un(h, "m")}. Die Seitenflächen werden mit ${ctx.mat} bedeckt; ${p} % kommen für Verschnitt dazu.`)],
      steps: [{ ...st("Berechne hₐ, die Dachfläche (beide auf Hundertstel) und den Materialbedarf (auf Zehntel).", [pyramidFig(squareBase(a), h, { show: ["triangle"], labels: { a: `a = ${un(a, "m")}`, h: `h = ${un(h, "m")}`, hs: "hₐ" } }),
        text("$h_a$ = ", rgap(hs, 2, "m", [mis(h, "Die Dachflächen sind schräg: Ihre Höhe ist hₐ, nicht h."), mis(Math.sqrt(h * h + a * a), "Im Stützdreieck liegt die halbe Grundkante.")])),
        text("M = ", rgap(M, 2, "m²", [mis(a * a + M, "Den Boden bedeckt man nicht – nur die Seitenflächen.", "Gefragt ist nur der Mantel."), mis(4 * a * hs, "Jede Seitenfläche ist ein Dreieck: $\\frac{1}{2} \\cdot a \\cdot h_a$."), mis(2 * a * h, "Nimm hₐ, nicht h.")])),
        text("Material: ", rgap(B, 1, "m²", [mis((M * p) / 100, "Das ist nur der Verschnitt – die Dachfläche kommt dazu."), mis(M + p, `${p} % von M, nicht ${p} m².`)]))],
        `a = ${un(a, "m")} und h = ${un(h, "m")}. Wie lang ist hₐ im Stützdreieck, bevor du die vier Dreiecke und ${p} % Verschnitt dazurechnest?`,
        `hₐ ≈ ${ru(hs, 2, "m")}; M ≈ 2 · ${un(a, "m")} · ${ru(hs, 2, "m")} ≈ ${ru(M, 2, "m²")}; Material ≈ ${ru(M, 2, "m²")} · ${nf(1 + p / 100)} ≈ ${rf(B, 1)} m²`,
        [W("Seitenhöhe", "", [`hₐ = √(${sqn(h, "m")} + ${sqn(a / 2, "m")}) ≈ ${ru(hs, 2, "m")}`]), W("Mantel", "Vier Dreiecke.", [`M = 4 · ½ · ${un(a, "m")} · ${ru(hs, 2, "m")} ≈ ${ru(M, 2, "m²")}`]), W("Verschnitt", "", [`${ru(M, 2, "m²")} · ${nf(1 + p / 100)} ≈ ${rf(B, 1)} m²`])]), hintRetry: `hₐ² = h² + (a : 2)². Mit h = ${un(h, "m")} und a : 2 = ${un(a / 2, "m")} folgt hₐ ≈ ${ru(hs, 2, "m")}.` }],
    };
  }
  // Stufe 3: Spitze einer Pyramide (ähnliche kleine Pyramide) – Veränderung von Volumen und Fläche in Prozent
  const cut = pick(rng, [
    { k: 1 / 2, w: "halb so hoch", kf: "½" }, { k: 1 / 2, w: "halb so hoch", kf: "½" }, { k: 1 / 3, w: "ein Drittel so hoch", kf: "⅓" },
    { k: 2 / 3, w: "zwei Drittel so hoch", kf: "⅔" }, { k: 1 / 4, w: "ein Viertel so hoch", kf: "¼" }, { k: 3 / 4, w: "drei Viertel so hoch", kf: "¾" },
  ]);
  const CM = [12, 18, 24], M = [3.6, 4.8, 6, 7.2];
  const ctx = pick(rng, [
    { key: "glas", u: "cm", a: CM, h: [12, 18, 24], part: "Die Füllung", area: "benetzte Glasfläche (Mantel)", intro: (a: number, h: number) => `Ein Glas hat die Form einer auf der Spitze stehenden quadratischen Pyramide (oben a = ${un(a, "cm")}, h = ${un(h, "cm")}). Es wird so weit gefüllt, dass die Füllung ${cut.w} ist wie das Glas.` },
    { key: "dachspitze", u: "m", a: M, h: [4.8, 6, 7.2], part: "Die Spitze", area: "Dachfläche (Mantel)", intro: (a: number, h: number) => `Ein pyramidenförmiges Turmdach (a = ${un(a, "m")}, h = ${un(h, "m")}) wird in zwei Teilen gebaut. Die obere Spitze ist ${cut.w} wie das ganze Dach.` },
    { key: "kerze", u: "cm", a: [6, 9, 12], h: [12, 18, 24], part: "Das abgebrannte Stück", area: "Mantelfläche", intro: (a: number, h: number) => `Von einer Pyramidenkerze (a = ${un(a, "cm")}, h = ${un(h, "cm")}) ist oben ein Stück abgebrannt. Das abgebrannte Stück war ${cut.w} wie die ganze Kerze.` },
    { key: "holz", u: "cm", a: CM, h: [12, 18, 24], part: "Die Spitze", area: "Mantelfläche", intro: (a: number, h: number) => `Von einer Holzpyramide (a = ${un(a, "cm")}, h = ${un(h, "cm")}) wird parallel zur Grundfläche die Spitze abgesägt. Die Spitze ist ${cut.w} wie die ganze Pyramide.` },
    { key: "messe", u: "m", a: M, h: M, part: "Die getönte Spitze", area: "Glasfläche (Mantel)", intro: (a: number, h: number) => `Ein Messestand hat eine Glaspyramide als Dach (a = ${un(a, "m")}, h = ${un(h, "m")}). Die obere Spitze aus getöntem Glas ist ${cut.w} wie das ganze Dach.` },
    { key: "zelt", u: "m", a: [2.4, 3.6], h: [2.4, 3.6], part: "Das Netz-Stück", area: "Stofffläche (Mantel)", intro: (a: number, h: number) => `Ein Pyramidenzelt (a = ${un(a, "m")}, h = ${un(h, "m")}) hat oben ein eingenähtes Lüftungsnetz. Das Netz-Stück ist ${cut.w} wie das ganze Zelt.` },
  ]);
  const a = pick(rng, ctx.a), h = pick(rng, ctx.h);
  const ak = clean(a * cut.k), hk = clean(h * cut.k);
  const pV = cut.k ** 3 * 100, pO = cut.k ** 2 * 100;
  const restMis = () => [mis(pV, "Das ist die kleine Pyramide. Gefragt ist der Rest.", "Beide Teile zusammen sind 100 %."), mis(100 - cut.k * 100, "Rechne mit dem Volumen-Anteil k³, nicht mit k.")];
  const kc = ({ "½": ["\\frac{1}{8}", "\\frac{1}{4}"], "⅓": ["\\frac{1}{27}", "\\frac{1}{9}"], "⅔": ["\\frac{8}{27}", "\\frac{4}{9}"], "¼": ["\\frac{1}{64}", "\\frac{1}{16}"], "¾": ["\\frac{27}{64}", "\\frac{9}{16}"] } as Record<string, string[]>)[cut.kf];
  return {
    context: ctx.key,
    intro: [text(`${ctx.intro(a, h)} ${ctx.part} ist eine kleine Pyramide.`), keyless(tipPic(a, h, cut.k, ctx.u, ctx.key === "glas"))],
    steps: [{ ...st(`Gib die Maße der kleinen Pyramide an und wie viel Prozent ihr Volumen und ihre ${ctx.area.replace(/ \(Mantel\)/, "")} von der großen Pyramide ausmachen; dazu den Rest-Anteil des Volumens. Runde Prozente auf Zehntel.`, [
      text("kleine Pyramide: a = ", ngap(ak, ctx.u, [mis(a, "Die kleine Pyramide ist kleiner: Alle Längen schrumpfen im selben Verhältnis wie die Höhe.")]), "   h = ", ngap(hk, ctx.u)),
      text("Volumen: ", rgap(pV, 1, "%", [mis(cut.k * 100, "Das Volumen schrumpft mit dem Faktor hoch 3, nicht nur mit dem Faktor.", "Alle drei Richtungen werden kleiner: k · k · k."), mis(cut.k ** 2 * 100, "Beim Volumen zählt der Faktor dreimal (k³), bei Flächen zweimal (k²)."), mis(100 - pV, "Das ist der Rest. Gefragt ist die kleine Pyramide.")])),
      text(`${ctx.area}: `, rgap(pO, 1, "%", [mis(cut.k * 100, "Flächen schrumpfen mit dem Faktor zum Quadrat.", "Länge und Breite werden beide kleiner: k · k."), mis(cut.k ** 3 * 100, "Für Flächen zählt der Faktor nur zweimal (k²)."), mis(100 - pO, "Das ist der Rest. Gefragt ist die kleine Pyramide.")])),
      // kürzere Einheit, damit Feld und Einheit am Handy in einer Zeile bleiben; Schlüssel wie die frühere Fassung
      keyLike(text("Rest (Stumpf): ", rgap(100 - pV, 1, "%", restMis())), text("Rest (Pyramidenstumpf): ", rgap(100 - pV, 1, "% des Volumens", restMis()))),
    ],
      `Die Grundpyramide hat a = ${un(a, ctx.u)} und h = ${un(h, ctx.u)}. Mit welchem Faktor k werden die Längen der kleinen Pyramide kleiner?`,
      `k = ${cut.kf}; kleine Pyramide a = ${un(ak, ctx.u)}, h = ${un(hk, ctx.u)}; Volumen: $k^3 = ${kc[0]} \\approx ${rf(pV, 1)}\\,\\%$; Fläche: $k^2 = ${kc[1]} \\approx ${rf(pO, 1)}\\,\\%$; Rest ≈ ${rf(100 - pV, 1)} %`,
      [W("Faktor", "Alle Längen der kleinen Pyramide im selben Verhältnis.", [`k = ${un(hk, ctx.u)} : ${un(h, ctx.u)} = ${cut.kf}`]), W("Volumen", "k³", [`$k^3 = ${kc[0]} \\approx ${rf(pV, 1)}\\,\\%$`, `Rest: $100\\,\\% - ${rf(pV, 1)}\\,\\% = ${rf(100 - pV, 1)}\\,\\%$`]), W("Fläche", "k²", [`$k^2 = ${kc[1]} \\approx ${rf(pO, 1)}\\,\\%$`])]), hintRetry: `k = ${cut.kf}. Setze a = ${un(a, ctx.u)} · ${cut.kf} und h = ${un(h, ctx.u)} · ${cut.kf} in die Formeln ein.` }],
  };
}


export const k10ZylPyrBlocks: BlockDef[] = [
  block("zylinder-begriffe", zylBegriffe),
  block("zylinder-netz", zylNetz),
  block("zylinder-mantel", zylMantel),
  block("zylinder-oberflaeche", zylOberflaeche),
  block("zylinder-oberflaeche-rueckwaerts", zylORueck),
  block("zylinder-oberflaeche-veraenderung", zylOVeraenderung),
  block("zylinder-oberflaeche-sachaufgaben", zylOSach),
  block("zylinder-volumen", zylVolumen),
  block("zylinder-volumen-rueckwaerts", zylVRueck),
  block("zylinder-volumen-tabelle", zylVTabelle),
  block("zylinder-volumen-veraenderung", zylVVeraenderung),
  block("zylinder-volumen-sachaufgaben", zylVSach),
  block("zylinder-volumen-fehler", zylVFehler),
  block("pyramide-begriffe", pyrBegriffe),
  block("pyramide-netz", pyrNetz),
  block("pyramide-schraegbild", pyrSchraeg),
  block("pyramide-hoehen", pyrHoehen),
  block("pyramide-oberflaeche", pyrOberflaeche),
  block("pyramide-oberflaeche-rueckwaerts", pyrORueck),
  block("pyramide-oberflaeche-fehler", pyrOFehler),
  block("cavalieri-anwenden", cavalieri),
  block("pyramide-prisma-drittel", pyrPrismaDrittel),
  block("pyramide-volumen", pyrVolumen),
  block("pyramide-volumen-hoehe", pyrVHoehe),
  block("pyramide-volumen-rueckwaerts", pyrVRueck),
  block("pyramide-sachaufgaben", pyrSach),
  // Figuren-Prüfung wie im Selbsttest: selten verbleibende Hinweise (sehr spitze Sechseck-Pyramide, eng beschriftete
  // Seitenhöhen) → neu würfeln; Aufgaben ohne Hinweise bleiben unverändert
].map((d) => figChecked(d));
