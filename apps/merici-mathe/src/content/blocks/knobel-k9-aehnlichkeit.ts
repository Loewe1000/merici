// Klasse 9 · Kapitel 4 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Ähnlichkeit.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Muster: erst vermuten (ohne Wertung), dann prüfen; Bilder tragen das Aha
// (Schatten, Faltblatt, Würfelstapel, Stäbe). Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Level, Rng, SketchItem, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, rd, shuffle, stepW, text } from "./util-k9-k1";
import { choiceM, multiChoiceM, sample } from "./util-f7-k7";
import { table } from "./util-f7-k3a";
import { skizze, vermute, withRows } from "./knobel-k9-util";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
// erst cl: 6,749999999999999 soll wie in der Wertung als 6,75 gerundet werden
const r1 = (v: number) => fd(rd(cl(v), 1));
const r2 = (v: number) => fd(rd(cl(v), 2));

// ===========================================================================
// knobel-aehn-schatten: Schatten und Höhe

const STAB: { s: number; t: number }[] = [{ s: 1.2, t: 0.9 }, { s: 1.5, t: 1 }, { s: 2, t: 1.5 }, { s: 1, t: 0.8 }, { s: 1.6, t: 1.2 }, { s: 1.8, t: 1.2 }];

/** Stab und Baum mit ihren Schatten; die Sonnenstrahlen sind gestrichelt (nicht maßstäblich beschriftet ist nur, was gegeben ist) */
function schattenBild(s: number, t: number, H: number, T: number, baum: string, stabL: string, baumS: string, stabS: string): Content {
  const k = 12 / Math.max(T + t + 2, H * 1.2);
  const sx = 1, bx = sx + (t + 1.2) * k;
  const items: SketchItem[] = [
    { k: "ground", from: [0, 1], to: [bx + T * k + 1.5, 1] },
    { k: "line", from: [sx, 1], to: [sx, 1 + s * k], thick: true, label: stabL, side: "left" },
    { k: "line", from: [sx, 1 + s * k], to: [sx + t * k, 1], dashed: true },
    { k: "dim", from: [sx, 0.4], to: [sx + t * k, 0.4], label: stabS },
    { k: "line", from: [bx, 1], to: [bx, 1 + H * k], thick: true, label: baum, side: "left" },
    { k: "line", from: [bx, 1 + H * k], to: [bx + T * k, 1], dashed: true },
    { k: "dim", from: [bx, 0.4], to: [bx + T * k, 0.4], label: baumS },
    { k: "icon", name: "sun", at: [bx - 1.2, 1 + H * k], h: 1.2 },
  ];
  return skizze(bx + T * k + 2, 1 + H * k + 2, items, "Stab und Baum mit ihren Schatten, die Sonnenstrahlen sind parallel");
}

/** Baum neben einer Hauswand: ein Teil des Schattens steigt die Wand hoch */
function wandBild(H: number, g: number, w: number): Content {
  const k = 9 / Math.max(H, g + 2);
  const bx = 1.5, wx = bx + g * k;
  return skizze(wx + 4, 1 + H * k + 1.5, [
    { k: "ground", from: [0, 1], to: [wx, 1] },
    { k: "line", from: [bx, 1], to: [bx, 1 + H * k], thick: true, label: "h = ?", side: "left" },
    { k: "rect", at: [wx, 1], w: 1.6, h: Math.max(w * k + 1.5, 4), fill: "muted", color: "muted" },
    { k: "line", from: [bx, 1 + H * k], to: [wx, 1 + w * k], dashed: true },
    { k: "line", from: [wx, 1], to: [wx, 1 + w * k], thick: true, color: "coral" },
    { k: "dim", from: [bx, 0.4], to: [wx, 0.4], label: `${fd(g)} m` },
    { k: "text", at: [wx + 2.8, 1 + (w * k) / 2], text: `${fd(w)} m` },
  ], `Baum vor einer Wand: ${fd(g)} m Schatten am Boden, ${fd(w)} m Schatten an der Wand`);
}

/** Pyramide im Schnitt: halbe Seite unter der Spitze, Schatten hinter der Kante */
function pyramidenBild(a: number, l: number, h: number): Content {
  const k = 14 / (a + l);
  const x0 = 1, m = x0 + (a / 2) * k, edge = x0 + a * k, end = edge + l * k, top = 1 + h * k;
  return skizze(end + 1.5, top + 1.5, [
    { k: "ground", from: [0, 1], to: [end + 1, 1] },
    { k: "poly", points: [[x0, 1], [edge, 1], [m, top]], fill: true },
    { k: "line", from: [m, 1], to: [m, top], dashed: true, label: "h = ?", side: "left" },
    { k: "line", from: [m, top], to: [end, 1], dashed: true },
    { k: "dim", from: [x0, 0.3], to: [edge, 0.3], label: `${fd(a)} m` },
    { k: "dim", from: [edge, 0.3], to: [end, 0.3], label: `${fd(l)} m` },
  ], `Pyramide mit Seitenlänge ${fd(a)} m, Schatten reicht ${fd(l)} m hinter die Kante`);
}

function schatten(level: Level, rng: Rng) {
  const { s, t } = pick(rng, STAB);
  const r = s / t;
  const steps: Step[] = [];

  if (level === 1) {
    let T = 6;
    for (let i = 0; i < 60; i++) {
      T = pick(rng, [3.6, 4.5, 4.8, 5.4, 6, 7.2, 7.5, 8.4, 9, 10.5, 12, 13.5, 15]);
      if (Math.abs(r * T * 10 - Math.round(r * T * 10)) < 1e-6) break;
    }
    const H = cl(r * T, 6);
    steps.push(stepW(
      "Kein Baum zum Hochklettern, aber die Sonne scheint. Wie hoch ist der Baum?",
      [schattenBild(s, t, H, T, "h = ?", `${fd(s)} m`, `${fd(T)} m`, `${fd(t)} m`), text("Der Baum ist ", num(H, { width: 4, unit: "m", mistakes: [
        { value: cl(s + T - t), message: "Beide Dreiecke haben die gleiche Form. Vergleiche, wie oft der eine Schatten in den anderen passt." },
        { value: cl(T * t / s), message: "Du hast Höhe und Schatten vertauscht. Beim Stab ist die Höhe länger als der Schatten." },
      ] }), " hoch.")],
      "Die Sonnenstrahlen sind parallel. Was sagt das über die beiden Dreiecke?",
      `Höhe = ${fd(T)} m : ${fd(t)} m · ${fd(s)} m = ${fd(H)} m.`,
      [wl("Ähnliche Dreiecke", "Die Sonne trifft Stab und Baum im gleichen Winkel. Die Dreiecke sind ähnlich."), wl("Faktor", "Wie oft passt der Stabschatten in den Baumschatten?", `${fd(T)} : ${fd(t)} = ${fd(cl(T / t, 4))}`), wl("Höhe", "Mit demselben Faktor wächst die Höhe.", `${fd(cl(T / t, 4))} · ${fd(s)} m = ${fd(H)} m`)],
    ));
    const t2 = cl(t * pick(rng, [1.5, 2, 2.5]), 3);
    const T2 = cl(H * t2 / s, 4);
    steps.push(stepW(
      `Zwei Stunden später steht die Sonne tiefer. Der Stabschatten ist jetzt ${fd(t2)} m lang. Wie lang ist der Baumschatten? Runde auf Hundertstel.`,
      [text("Der Baumschatten ist ", num(T2, { round: 2, width: 5, unit: "m", mistakes: [{ value: cl(T + t2 - t), message: "Die Schatten wachsen nicht um die gleiche Länge, sondern um den gleichen Faktor." }] }), " lang.")],
      "Die Höhen bleiben gleich. Was passiert mit dem Verhältnis Schatten zu Höhe?",
      `Baumschatten = ${fd(H)} m : ${fd(s)} m · ${fd(t2)} m ≈ ${r2(T2)} m.`,
      [wl("Neues Verhältnis", "Auch jetzt sind die Dreiecke ähnlich.", `Schatten : Höhe = ${fd(t2)} : ${fd(s)}`), wl("Baumschatten", "Der Baum ist mehrere Stäbe hoch, sein Schatten ebenso viele Stabschatten lang.", `${fd(H)} : ${fd(s)} · ${fd(t2)} m ≈ ${r2(T2)} m`)],
    ));
    const right = "Dann ist der Schatten eines Baums genauso lang wie der Baum hoch ist.";
    const wr: [string, string][] = [
      ["Dann steht die Sonne senkrecht und alle Schatten sind besonders kurz.", "Bei senkrechter Sonne gäbe es fast gar keinen Schatten. Welcher Winkel passt zu Schatten gleich Höhe?"],
      ["Dann sind Stab und Baum gleich hoch, man muss nur noch messen.", "Stab und Baum sind verschieden hoch. Gleich ist nur das Verhältnis."],
      ["Dann sind die Dreiecke kongruent und haben dieselbe Fläche.", "Die Dreiecke sind nur ähnlich, das Baumdreieck ist viel größer."],
    ];
    steps.push(stepW(
      "Thales soll gewartet haben, bis sein Stabschatten genauso lang war wie der Stab. Warum war das so schlau?",
      [choiceM(rng, right, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Was gilt dann für das Verhältnis Höhe zu Schatten beim Stab, und was folgt für jeden anderen Gegenstand?",
      right,
      [wl("Verhältnis 1", "Ist der Stabschatten so lang wie der Stab, ist Höhe : Schatten = 1. Bei jedem ähnlichen Dreieck gilt das auch. Man misst also nur noch den Schatten.")],
    ));
  } else if (level === 2) {
    let H = 8, g = 5, w = 1.5;
    for (let i = 0; i < 200; i++) {
      H = pick(rng, [6, 7.5, 8, 9, 10, 12, 13.5, 15]);
      w = pick(rng, [0.8, 1.2, 1.5, 2, 2.4, 3]);
      g = cl((H - w) / r, 4);
      if (w < H / 2 && g >= 3 && Math.abs(g * 10 - Math.round(g * 10)) < 1e-6) break;
    }
    if (Math.abs(g * 10 - Math.round(g * 10)) > 1e-6) { g = cl(Math.round(((H - w) / r) * 10) / 10); H = cl(g * r + w, 2); }
    const full = cl(g + w / r, 4);
    steps.push(vermute(`Ein Baum steht vor einer Hauswand. Sein Schatten läuft ${fd(g)} m über den Boden und noch ${fd(w)} m die Wand hoch. Ein ${fd(s)} m langer Stab wirft zur gleichen Zeit ${fd(t)} m Schatten. Was vermutest du über den Schatten ohne Wand?`, ["Der Bodenschatten wäre länger als die beiden Stücke zusammen", `Der Schatten wäre genau ${fd(cl(g + w))} m lang`, "Der Schatten wäre kürzer als die beiden Stücke zusammen"], 2, [wandBild(H, g, w)]));
    steps.push(stepW(
      "Wie hoch ist der Baum? Runde auf Zehntel.",
      [wandBild(H, g, w), text("h ≈ ", num(H, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [
        { value: rd((g + w) * r, 1), message: "Das Wandstück ist kein Schatten am Boden. Rechne die beiden Teile getrennt." },
        { value: rd(g * r, 1), message: "Du hast nur den Schatten am Boden benutzt. Was fehlt noch bis zur Spitze?" },
      ] }))],
      "Stell dir in Höhe der Wandschatten-Spitze eine waagerechte Linie zum Baum vor. Welche Teile der Höhe ergibt das?",
      `h = ${fd(g)} m : ${fd(t)} m · ${fd(s)} m + ${fd(w)} m ≈ ${r1(H)} m.`,
      [wl("Teilen", "Zeichne von der Schattenspitze an der Wand eine Waagerechte zum Baum. Unten bleibt ein Stück so hoch wie der Wandschatten."), wl("Oberes Stück", "Darüber liegt ein Dreieck, das zum Stabdreieck ähnlich ist. Sein Schatten ist der ganze Bodenschatten.", `${fd(g)} : ${fd(t)} · ${fd(s)} m ≈ ${r2(g * r)} m`), wl("Zusammen", "Das Wandstück kommt oben drauf.", `${r2(g * r)} m + ${fd(w)} m ≈ ${r1(H)} m`)],
    ));
    steps[1].hintMore = ["Zeichne vom Ende des Wandschattens eine Waagerechte zum Baum. Sie teilt die Höhe in zwei Teile.", "Das untere Teil ist so lang wie der Wandschatten. Das obere Teil berechnest du mit dem Bodenschatten."];
    steps.push(stepW(
      "Und ohne Wand? Wie lang wäre der ganze Schatten am Boden? Runde auf Zehntel.",
      [text("Schatten ≈ ", num(full, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: rd(g + w, 1), message: "An der Wand zählt die Strecke anders als am Boden. Welcher Bodenschatten gehört zu diesem Höhenstück?" }] }))],
      "Die Höhe kennst du jetzt. Wie oft passt der Stab in den Baum?",
      `Ohne Wand ≈ ${r1(full)} m, also kürzer als ${fd(cl(g + w))} m.`,
      [wl("Schatten", "Schatten und Höhe wachsen mit demselben Faktor.", `${r2(H)} : ${fd(s)} · ${fd(t)} m ≈ ${r1(full)} m`)],
    ));
  } else {
    const [a, l] = pick(rng, [[230, 65], [230, 85], [215, 70], [105, 40], [190, 55], [146, 45], [220, 90], [96, 36]] as const);
    const st = pick(rng, [{ s: 2, t: 2.5 }, { s: 1.5, t: 2 }, { s: 2, t: 3 }, { s: 1, t: 1.5 }, { s: 1.6, t: 2 }]);
    const h = cl(((a / 2 + l) * st.s) / st.t, 4);
    const ohne = cl((l * st.s) / st.t, 4);
    steps.push(vermute(`Eine Pyramide hat eine ${fd(a)} m lange Seite. Ihr Schatten reicht ${fd(l)} m hinter die Kante. Ein ${fd(st.s)} m langer Stab wirft ${fd(st.t)} m Schatten. Mit den ${fd(l)} m allein käme man auf ${fd(Math.round(ohne))} m Höhe. Was vermutest du?`, ["Die Pyramide ist etwa so hoch", "Sie ist viel höher", "Sie ist niedriger"], 1, [pyramidenBild(a, l, h)]));
    steps.push(stepW(
      "Wie hoch ist die Pyramide? Runde auf Zehntel.",
      [pyramidenBild(a, l, h), text("h ≈ ", num(h, { round: 1, roundSlack: 1, width: 5, unit: "m", mistakes: [
        { value: rd(ohne, 1), message: "Die Höhe steht mitten in der Pyramide, nicht an der Kante. Wie weit reicht der Schatten von dort?" },
        { value: rd(((a + l) * st.s) / st.t, 1), message: "Du hast die ganze Seite dazugezählt. Die Spitze liegt über der Mitte." },
      ] }))],
      "Wo steht die Spitze senkrecht über dem Boden? Von dort aus zählt der Schatten.",
      `h = (${fd(a / 2)} m + ${fd(l)} m) · ${fd(st.s)} : ${fd(st.t)} ≈ ${r1(h)} m.`,
      [wl("Halbe Seite", "Die Spitze liegt über der Mitte der Grundfläche.", `${fd(a)} m : 2 + ${fd(l)} m = ${fd(a / 2 + l)} m`), wl("Ähnliche Dreiecke", "Dieser Schatten gehört zur ganzen Höhe.", `h = ${fd(a / 2 + l)} m : ${fd(st.t)} · ${fd(st.s)} ≈ ${r1(h)} m`)],
    ));
    steps[1].hintMore = ["Die Höhe geht von der Spitze senkrecht nach unten in die Mitte der Grundfläche.", "Der Schatten von der Höhe aus ist die halbe Seite plus das Stück hinter der Kante."];
    const dStab = (((a / 2 + l) * st.s) / (st.t - 0.05)) - h;
    const dPyr = (1 * st.s) / st.t;
    const schlimm = "Die 5 cm am Stab, denn sie sind ein großer Teil des kurzen Schattens.";
    const andere: [string, string][] = [
      ["Der 1 m an der Pyramide, denn 1 m ist 20-mal so lang wie 5 cm.", "Vergleiche deine beiden Fehler in der Höhe."],
      ["Beide sind gleich schlimm, denn beides sind nur kleine Messfehler.", "Deine beiden Fehler in der Höhe sind nicht gleich groß."],
      ["Der 1 m an der Pyramide, denn dort ist auch die Höhe viel größer.", "Vergleiche deine beiden Ergebnisse. Welche Höhe ändert sich stärker?"],
    ];
    steps.push(stepW(
      "Welcher Messfehler ist schlimmer? Berechne, um wie viel sich die Höhe ändert, wenn der Stabschatten 5 cm zu kurz gemessen wird, und wie viel, wenn der Pyramidenschatten 1 m zu lang gemessen wird. Runde auf Zehntel und entscheide.",
      [text("Fehler am Stabschatten ≈ ", num(dStab, { round: 1, roundSlack: 1, width: 5, unit: "m" })), text("Fehler am Pyramidenschatten ≈ ", num(dPyr, { round: 1, roundSlack: 1, width: 5, unit: "m" })), choiceM(rng, schlimm, andere.map(([o]) => o), (option) => andere.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Rechne die Höhe einmal mit dem falschen Wert neu und vergleiche.",
      `Stabschatten etwa ${r1(dStab)} m, Pyramidenschatten etwa ${r1(dPyr)} m. Der Fehler am Stab ist schlimmer.`,
      [wl("Stabschatten zu kurz", `Mit ${fd(cl(st.t - 0.05))} m statt ${fd(st.t)} m.`, `${fd(a / 2 + l)} : ${fd(cl(st.t - 0.05))} · ${fd(st.s)} m − ${r2(h)} m ≈ ${r2(dStab)} m`), wl("Pyramidenschatten zu lang", "Ein Meter mehr Schatten.", `1 m : ${fd(st.t)} · ${fd(st.s)} ≈ ${r2(dPyr)} m`), wl("Vergleich", "Der kleine Fehler am kurzen Stab wirkt viel stärker als ein ganzer Meter am langen Schatten.")],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-aehn-din: Das Geheimnis von DIN A4

const DIN: { name: string; l: number; b: number }[] = [
  { name: "A2", l: 59.4, b: 42 }, { name: "A3", l: 42, b: 29.7 }, { name: "A4", l: 29.7, b: 21 }, { name: "A5", l: 21, b: 14.85 }, { name: "A6", l: 14.85, b: 10.5 },
];

/** Blätter mit gemeinsamer Ecke unten links und der Diagonale des größten DIN-Blatts */
function eckeBild(sheets: { name: string; l: number; b: number; kurz?: string }[]): Content {
  const max = Math.max(...sheets.map((x) => x.l));
  const k = 11 / max;
  const items: SketchItem[] = sheets.map((x): SketchItem => ({ k: "rect", at: [1, 1], w: x.l * k, h: x.b * k }));
  // Namen nebeneinander versetzt, damit sie sich bei fast gleich großen Blättern nicht überdecken
  [...sheets].sort((x, y) => x.l - y.l).forEach((x, i) => items.push({ k: "text", at: [1.5 + i * 1.3, 1 + x.b * k + 0.35], text: x.kurz ?? x.name.replace("Blatt ", "") }));
  items.push({ k: "line", from: [1, 1], to: [1 + 11, 1 + 11 / Math.SQRT2], dashed: true, color: "coral" });
  return skizze(13.5, 11 / Math.SQRT2 + 2.5, items, "Blätter Ecke auf Ecke gelegt, dazu eine Diagonale");
}

/** Faltbild: ganzes Blatt mit Faltlinie, daneben das halbe Blatt (gedreht) */
function faltBild(l: number, b: number, lLabel: string, bLabel: string): Content {
  const k = 8 / l;
  return skizze(8 + l * k / 2 + 8, 8 * 0.75 + 3, [
    { k: "rect", at: [1, 1], w: l * k, h: b * k, fill: true, sideLabels: [lLabel, null, null, bLabel] },
    { k: "line", from: [1 + (l * k) / 2, 1], to: [1 + (l * k) / 2, 1 + b * k], dashed: true, color: "coral", label: "Falz" },
    { k: "rect", at: [l * k + 4, 1], w: b * k, h: (l * k) / 2, fill: "accent" },
    { k: "text", at: [l * k + 4 + (b * k) / 2, 0.4], text: "halbes Blatt" },
  ], "Ein Blatt, in der Mitte gefaltet, daneben das halbe Blatt");
}

function din(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const mm = rng() < 0.5;
  const sc = mm ? 10 : 1;
  const un = mm ? "mm" : "cm";
  const v = (x: number) => fd(cl(x * sc));
  if (level === 1) {
    // immer das ganze und das halbe A4-Blatt, dazu zwei fremde Blätter: ein knapp danebenliegendes und ein klar anderes
    const fremdPool = [{ l: 29.7, b: 21.3 }, { l: 30, b: 21 }, { l: 14, b: 10 }, { l: 23, b: 16 }, { l: 15, b: 10.5 }, { l: 15, b: 10 }, { l: 80, b: 60 }, { l: 20, b: 15 }, { l: 16, b: 9 }, { l: 24, b: 20 }];
    // knapp daneben: beim Falten muss sich das gerundete Verhältnis sichtbar ändern und darf nicht 1,41 werden
    const near = pick(rng, fremdPool.filter((f) => {
      const q = f.l / f.b;
      return Math.abs(q - Math.SQRT2) < 0.04 && rd(q, 2) !== 1.41 && rd(2 / q, 2) !== 1.41 && rd(2 / q, 2) !== rd(q, 2);
    }));
    const far = pick(rng, fremdPool.filter((f) => Math.abs(f.l / f.b - Math.SQRT2) > 0.07));
    const ganz = { name: "ganzes Blatt", kurz: "ganz", l: 29.7, b: 21 };
    const halb = { name: "halbes Blatt", kurz: "halb", l: 21, b: 14.85 };
    const [f1, f2] = shuffle(rng, [near, far]);
    const b1 = { ...f1, name: "Blatt 1", kurz: "1" };
    const b2 = { ...f2, name: "Blatt 2", kurz: "2" };
    const rows = [ganz, halb, b1, b2];
    const nearRow = f1 === near ? b1 : b2;
    const farRow = f1 === near ? b2 : b1;
    steps.push(vermute(`Ein A4-Blatt wird in der Mitte gefaltet. Hat das halbe Blatt die gleiche Form wie das ganze?`, ["Ja, genau die gleiche Form", "Nein, es ist etwas breiter", "Nein, es ist etwas länger"], 0, [faltBild(29.7, 21, "29,7 cm", "21 cm")]));
    steps.push(stepW(
      "Prüfe es: Berechne bei jedem Blatt Länge : Breite. Vorn stehen das ganze und das halbe A4-Blatt, dazu zwei andere Blätter. Runde auf Hundertstel.",
      [table(["Blatt", "Länge", "Breite", "Länge : Breite"], rows.map((f) => [f.name, `${v(f.l)} ${un}`, `${v(f.b)} ${un}`, num(f.l / f.b, { round: 2, width: 4, mistakes: [{ value: cl(f.b / f.l), message: "Du hast Breite durch Länge gerechnet. Gesucht ist Länge : Breite." }] })]))],
      "Die Länge ist die größere Zahl.",
      rows.map((f) => `${f.name} ergibt ${fd(rd(f.l / f.b, 2))}`).join("; "),
      rows.map((f) => wl(f.name, "Teile die Länge durch die Breite.", `${v(f.l)} : ${v(f.b)} ≈ ${fd(rd(f.l / f.b, 2))}`)),
    ));
    steps.push(stepW(
      "Zwei Blätter sind ähnlich, wenn ihre Verhältnisse gleich sind. Welche Blätter aus deiner Tabelle sind zueinander ähnlich? Wähle alle aus.",
      [eckeBild([ganz, halb, nearRow]), multiChoiceM(rng, [ganz.name, halb.name], [nearRow.name, farRow.name], (_option, isCorrect) => (isCorrect
        ? "Vergleiche das Verhältnis dieses Blatts mit den anderen. Welche Zahlen sind gleich?"
        : "Sind die Verhältnisse wirklich gleich oder nur ähnlich groß? Schau auf die Ecke an der Diagonale."))],
      "Liegen die Blätter Ecke auf Ecke, haben ähnliche Blätter ihre andere Ecke auf derselben Diagonale.",
      `Ähnlich sind ${ganz.name} und ${halb.name}. Beim Halbieren bleibt die Form von A4 erhalten.`,
      [wl("Verhältnisse vergleichen", "Zwei Blätter mit demselben Verhältnis sind ähnlich. Ihre Ecken liegen auf einer Diagonale.", ...rows.map((f) => `${f.name} hat ${fd(rd(f.l / f.b, 2))}`))],
    ));
    // Gegenprobe: bei einem fast gleichen Blatt ändert das Falten die Form
    const hl = nearRow.b;
    const hb = cl(nearRow.l / 2);
    steps.push(stepW(
      `Ist das bei jedem Blatt so? ${nearRow.name} sieht fast aus wie A4. Falte auch dieses Blatt in der Mitte. Wie lang und breit ist die Hälfte, und was ergibt Länge : Breite? Runde auf Hundertstel und vergleiche mit vorher.`,
      [
        text("Länge ", num(hl * sc, { width: 4, unit: un, decimal: true, mistakes: [{ value: cl(hb * sc), message: "Die Länge ist die längere Seite der Hälfte." }] })),
        text("Breite ", num(cl(hb * sc), { width: 4, unit: un, decimal: true })),
        text("Länge : Breite ≈ ", num(hl / hb, { round: 2, width: 4, mistakes: [{ value: cl(nearRow.l / nearRow.b), message: "Das ist das Verhältnis vor dem Falten. Rechne mit den Seiten der Hälfte." }] })),
      ],
      "Welche Seite wird beim Falten halbiert, und welche bleibt?",
      `Vorher ${fd(rd(nearRow.l / nearRow.b, 2))}, nachher ${fd(rd(hl / hb, 2))}. Die Form ändert sich.`,
      [wl("Hälfte", "Die lange Seite wird halbiert. Die kurze Seite ist jetzt die längere.", `${v(nearRow.l)} ${un} : 2 = ${fd(cl(hb * sc))} ${un}`), wl("Verhältnis", "Länge durch Breite.", `${v(hl)} : ${fd(cl(hb * sc))} ≈ ${fd(rd(hl / hb, 2))}`), wl("Aha", "Fast wie A4 reicht nicht. Nur wenn das Verhältnis genau passt, bleibt die Form beim Falten gleich.")],
    ));
  } else if (level === 2) {
    const B = pick(rng, [8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25, 26, 28, 30, 32, 35, 36, 40, 45, 50, 60]);
    const L = B * Math.SQRT2;
    steps.push(vermute(`Ein Blatt ist ${B} cm breit. Wie lang muss es sein, damit das halbe Blatt dieselbe Form hat wie das ganze?`, [`${fd(cl(1.5 * B))} cm, also 1,5-mal so lang`, `${fd(2 * B)} cm, also doppelt so lang`, `weniger als ${fd(cl(1.5 * B))} cm, also weniger als 1,5-mal so lang`], 2, [faltBild(cl(1.45 * B), B, "?", `${B} cm`)]));
    const tries = [cl(1.25 * B), cl(1.5 * B)];
    const lage = `zwischen ${fd(tries[0])} cm und ${fd(tries[1])} cm`;
    const daneben: [string, string][] = [
      [`kürzer als ${fd(tries[0])} cm`, "Schau, welches Blatt bei deinen Proben das größere Verhältnis hat. Was ändert sich von Probe zu Probe?"],
      [`länger als ${fd(tries[1])} cm`, "Bei noch längerem Blatt: Werden sich die Verhältnisse ähnlicher oder verschiedener?"],
    ];
    steps.push(stepW(
      "Probiere zwei Längen. Berechne Länge : Breite beim ganzen und beim halben Blatt. Die lange Seite steht immer vorn. Runde auf Hundertstel. Wo muss dann die passende Länge liegen?",
      [table(["Länge", "ganzes Blatt", "halbes Blatt"], tries.map((l) => {
        const h = l / 2;
        return [`${fd(l)} cm`, num(l / B, { round: 2, width: 4 }), num(Math.max(h, B) / Math.min(h, B), { round: 2, width: 4, mistakes: [{ value: h / B, message: "Die längere Seite steht vorn. Welche ist beim halben Blatt die längere?" }] })];
      })), choiceM(rng, lage, daneben.map(([o]) => o), (option) => daneben.find(([o]) => o === option)?.[1] ?? "", 3)],
      `Das halbe Blatt hat die Seiten ${B} cm und die halbe Länge.`,
      `Bei der kürzeren Länge hat das halbe Blatt das größere Verhältnis, bei der längeren das ganze. Die passende Länge liegt ${lage}.`,
      tries.map((l) => wl(`Länge ${fd(l)} cm`, "Ganzes und halbes Blatt vergleichen.", `${fd(l)} : ${B} ≈ ${fd(rd(l / B, 2))}`, `${fd(Math.max(l / 2, B))} : ${fd(Math.min(l / 2, B))} ≈ ${fd(rd(Math.max(l / 2, B) / Math.min(l / 2, B), 2))}`)),
    ));
    steps.push(stepW(
      "Jetzt finde die Länge, bei der beide Verhältnisse gleich sind. Runde auf Zehntel. Welche Wurzel steckt darin?",
      [text("Länge ≈ ", num(L, { round: 1, roundSlack: 1, width: 5, unit: "cm", mistakes: [{ value: cl(1.5 * B), message: "Die Verhältnisse deiner Probe waren verschieden. Die richtige Länge liegt etwas darunter." }] })), text("Also ist L : B die Wurzel aus ", num(2, { width: 2 }), ".")],
      "Die beiden Verhältnisse gehen auf einen Schlag ineinander über. Schreibe die Gleichung L : B = B : (L : 2) auf und löse nach L.",
      `L = ${B} cm · √2 ≈ ${r1(L)} cm.`,
      [wl("Gleichung", "Ganzes und halbes Blatt sollen dasselbe Verhältnis haben.", `L : ${B} = ${B} : (L : 2)`), wl("Umformen", "Über Kreuz malnehmen.", `L² = 2 · ${B}² = ${2 * B * B}`), wl("Wurzel", "Ziehe die Wurzel.", `L = √${2 * B * B} ≈ ${r1(L)} cm`, "L : B = √2 ≈ 1,41")],
    ));
    steps[2].hintMore = ["Teste Längen zwischen 1,4 mal und 1,5 mal der Breite.", "Beim ganzen Blatt ist es L : B, beim halben B : (L : 2). Setze beide gleich."];
  } else {
    const n = pick(rng, [2, 3, 4, 5, 6]);
    const gsm = pick(rng, [80, 90, 120, 160]);
    const mass = cl(gsm / 2 ** n, 4);
    // als Lösung gezeigt wird die Schätzung, die am nächsten liegt
    const abstand = [1, 5, 20, 100].map((o) => Math.abs(Math.log(mass / o)));
    const naechste = abstand.indexOf(Math.min(...abstand));
    steps.push(vermute(`Ein A0-Blatt hat genau 1 m² Fläche. Jedes nächste Format ist die Hälfte. 1 m² des Papiers wiegt ${gsm} g. Schätze, wie viel ein A${n}-Blatt wiegt.`, ["etwa 1 g", "etwa 5 g", "etwa 20 g", "etwa 100 g"], naechste, [eckeBild(DIN.slice(0, 4))]));
    steps.push(stepW(
      `Jetzt ohne Waage. Wie viel wiegt ein A${n}-Blatt? Runde auf Zehntel.`,
      [text("Masse ≈ ", num(mass, { round: 1, width: 5, unit: "g", mistakes: [{ value: rd(gsm / (2 * n), 1), message: "Jedes Format halbiert die Fläche. Du halbierst also mehrmals hintereinander, nicht durch 2 · n." }] }))],
      "Wie oft musst du A0 halbieren, bis du beim Format bist?",
      `A${n} ist 1/${2 ** n} m² groß, also ${r1(mass)} g.`,
      [wl("Fläche", `A${n} entsteht durch ${n}-mal Halbieren.`, `1 m² : ${2 ** n} = 1/${2 ** n} m²`), wl("Masse", "Masse je Quadratmeter teilen.", `${gsm} g : ${2 ** n} ≈ ${r1(mass)} g`)],
    ));
    const B0 = Math.sqrt(10000 / Math.SQRT2);
    steps.push(stepW(
      "Und die Seiten von A0? Die Länge ist √2 mal die Breite, die Fläche 10 000 cm². Runde auf Zehntel.",
      [text("Breite ≈ ", num(B0, { round: 1, width: 5, unit: "cm" })), text("Länge ≈ ", num(B0 * Math.SQRT2, { round: 1, roundSlack: 1, width: 5, unit: "cm" }))],
      "Länge mal Breite ist die Fläche. Setze Länge = √2 · B ein.",
      `B ≈ ${r1(B0)} cm, L ≈ ${r1(B0 * Math.SQRT2)} cm.`,
      [wl("Gleichung", "Länge mal Breite gleich Fläche.", "√2 · B · B = 10 000"), wl("Breite", "Nach B auflösen.", `B = √(10 000 : √2) ≈ ${r1(B0)} cm`), wl("Länge", "Mal √2.", `L = √2 · ${r1(B0)} cm ≈ ${r1(B0 * Math.SQRT2)} cm`)],
    ));
    const Lq = B0 * Math.SQRT2 / 4;
    steps.push(stepW(
      "Wie lang ist A4? Rechne, ohne jedes Format einzeln auszurechnen. Runde auf Zehntel.",
      [text("Länge von A4 ≈ ", num(Lq, { round: 1, roundSlack: 1, width: 5, unit: "cm", mistakes: [{ value: rd((B0 * Math.SQRT2) / 16, 1), message: "A4 ist 4-mal halbiert, die Längen schrumpfen aber nur auf ein Viertel." }] }))],
      "Von A0 bis A4 sind es vier Halbierungen. Was passiert bei zweien mit jeder Seite?",
      `A4 ist ≈ ${r1(Lq)} cm lang.`,
      [wl("Zweimal halbieren", "Bei zwei Halbierungen wird die Form gleich und jede Seite halb so lang."), wl("Vier Halbierungen", "Zweimal dieses Paar.", `${r1(B0 * Math.SQRT2)} cm : 4 ≈ ${r1(Lq)} cm`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-aehn-gulliver: Gulliver in Liliput

/** Würfel aus kleinen Würfeln */
function stapel(k: number): Content {
  const cells: [number, number, number][] = [];
  for (let x = 0; x < k; x++) for (let y = 0; y < k; y++) for (let z = 0; z < k; z++) cells.push([x, y, z]);
  return { t: "solid3d", parts: [{ shape: "cubes", cells }], rotatable: true, keyAs: [], alt: `Würfel aus ${k} mal ${k} mal ${k} kleinen Würfeln` };
}

function gulliver(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const mist2 = (kk: number) => [
    { value: 2 * kk, message: "Die Fläche wächst in zwei Richtungen mit dem Faktor k. Wie rechnest du dann?" },
    { value: kk ** 3, message: "Das ist der Faktor für das Volumen. Eine Fläche hat nur zwei Richtungen." },
  ];
  const mist3 = (kk: number) => [
    { value: 3 * kk, message: "Das Volumen wächst in drei Richtungen, alle mit dem Faktor k." },
    { value: kk * kk, message: "Das ist der Faktor für die Fläche. Ein Volumen hat drei Richtungen." },
  ];

  if (level === 1) {
    const k = pick(rng, [2, 3, 4]);
    const portions = pick(rng, [10, 12]);
    steps.push(vermute(`In Lilliput ist Gulliver ${portions}-mal so groß wie die Einwohner. Wie viele Portionen Essen braucht er wohl am Tag, wenn jeder Liliputaner eine braucht?`, [`${portions}`, `${portions * portions}`, `${fd(portions ** 3)}`], 2));
    steps.push(stepW(
      `Erforsche es mit Würfeln. Aus kleinen Würfeln entsteht ein ${k}-mal so großer. Wie viele kleine Würfel sind es, und wie viele Quadrate sieht man außen?`,
      [stapel(k), text("kleine Würfel ", num(k ** 3, { width: 4, mistakes: mist3(k) })), text("Quadrate außen ", num(6 * k * k, { width: 4, mistakes: [{ value: 6 * k, message: "Eine Fläche hat zwei Richtungen. Zähle die Quadrate auf einer Seitenfläche." }] }))],
      "Zähle die Schichten. Wie viele Würfel hat eine Schicht? Wie viele Quadrate eine Seite?",
      `Es sind ${k ** 3} Würfel und ${6 * k * k} Quadrate.`,
      [wl("Volumen", `Es sind ${k} Schichten mit je ${k * k} Würfeln.`, `${k} · ${k} · ${k} = ${k ** 3}`), wl("Oberfläche", `Sechs Seiten mit je ${k * k} Quadraten.`, `6 · ${k * k} = ${6 * k * k}`)],
    ));
    steps.push(stepW(
      `Jetzt zu Gulliver. Er ist ${portions}-mal so groß. Wie viele Portionen braucht er, und wie viel mal so viel Stoff für sein Hemd?`,
      [text("Portionen ", num(portions ** 3, { width: 5, mistakes: mist3(portions) })), text("Stoff ", num(portions * portions, { width: 4, mistakes: mist2(portions) }), "-mal so viel")],
      "Was entspricht den kleinen Würfeln, was den Quadraten?",
      `Portionen ${fd(portions ** 3)}, Stoff ${portions * portions}-mal so viel.`,
      [wl("Essen", "Essen füllt einen Körper. Das sind so viele Portionen wie kleine Würfel.", `${portions}³ = ${fd(portions ** 3)}`), wl("Stoff", "Stoff bedeckt eine Fläche.", `${portions}² = ${portions * portions}`), wl("Swift", "Der Erfinder der Geschichte, Jonathan Swift, rechnete genau so.")],
    ));
    const kInv = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    steps.push(stepW(
      `Rückwärts. Ein Riese braucht für seinen Mantel ${kInv * kInv}-mal so viel Stoff wie du. Wie viel mal so schwer ist er?`,
      [text("Er ist ", num(kInv ** 3, { width: 5, mistakes: [{ value: kInv * kInv, message: "Das ist der Faktor der Fläche. Das Gewicht hängt vom Volumen ab." }, { value: kInv, message: "Das ist der Faktor der Längen. Wie wächst das Volumen damit?" }] }), "-mal so schwer.")],
      "Finde zuerst, wie viel mal so groß er ist.",
      `Er ist ${kInv}-mal so groß, also ${kInv ** 3}-mal so schwer.`,
      [wl("Längenfaktor", "Die Fläche wächst mit k².", `${kInv}² = ${kInv * kInv}`), wl("Gewicht", "Das Gewicht wächst mit k³.", `${kInv}³ = ${kInv ** 3}`)],
    ));
  } else if (level === 2) {
    const k = pick(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 21, 22, 24, 25, 30]);
    steps.push(vermute(`Gulliver ist ${k}-mal so groß wie ein Liliputaner. Er steht barfuß auf dem Boden. Ist jedes Stück seiner Fußsohle stärker belastet als beim Liliputaner?`, ["Gleich stark, alles wächst mit", "Stärker belastet", "Schwächer belastet, er hat große Füße"], 1));
    steps.push(stepW(
      "Rechne zuerst. Wie viel mal so groß sind seine Fußsohle und sein Gewicht?",
      [text("Fußsohle ", num(k * k, { width: 4, mistakes: mist2(k) }), "-mal so groß"), text("Gewicht ", num(k ** 3, { width: 5, mistakes: mist3(k) }), "-mal so groß")],
      "Ist die Sohle eine Länge, eine Fläche oder ein Volumen? Und das Gewicht?",
      `Sohle ${k * k}-mal, Gewicht ${fd(k ** 3)}-mal so groß.`,
      [wl("Sohle", "Die Sohle ist eine Fläche.", `${k}² = ${k * k}`), wl("Gewicht", "Das Gewicht folgt dem Volumen.", `${k}³ = ${k ** 3}`)],
    ));
    steps.push(stepW(
      "Und nun der Druck auf jedes Stück der Sohle. Wie viel mal so groß ist er?",
      [text("Belastung ", num(k, { width: 3, mistakes: [{ value: 1, message: "Vergleiche, wie stark das Gewicht und die Sohle gewachsen sind." }, { value: k ** 3, message: "Das ist das Gewicht. Es verteilt sich auf eine größere Sohle." }] }), "-mal so groß")],
      "Verteile das Gewicht auf die Sohle. Teile den einen Faktor durch den anderen.",
      `${fd(k ** 3)} : ${k * k} = ${k}-mal so groß.`,
      [wl("Druck", "Gewicht geteilt durch Fläche.", `${fd(k ** 3)} : ${k * k} = ${k}`), wl("Aha", "Obwohl alles gleich geformt ist, drückt jedes Stück der Sohle viel stärker.")],
    ));
    const wr: [string, string][] = [
      ["Alle Längen sind gleich stark vergrößert, deshalb bleibt auch die Belastung gleich.", "Deine Rechnung zeigt, dass die Belastung gewachsen ist."],
      ["Die Sohle wächst schneller als das Gewicht, deshalb wird er immer leichter.", "Vergleiche die Faktoren: Wächst die Sohle wirklich schneller?"],
      ["Die Belastung hängt nur vom Material ab, die Größe spielt dabei keine Rolle.", "Du hast die Belastung gerade aus der Größe berechnet."],
    ];
    const better = `Die Sohle wächst nur mit k², das Gewicht aber viel schneller mit k³.`;
    steps.push(stepW(
      "Warum ist das so? Welche Begründung stimmt?",
      [choiceM(rng, better, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
      "Vergleiche k² mit k³.",
      better,
      [wl("Vergleich", "Fläche mit k², Gewicht mit k³. Bei großem k gewinnt k³.", `${k}² = ${k * k}`, `${k}³ = ${k ** 3}`)],
    ));
  } else {
    // nur Quadratzahlen: ohne Rechner lösbar
    const k = pick(rng, [4, 9, 16, 25, 36, 49, 64, 81, 100]);
    const root = Math.sqrt(k);
    const wer = pick(rng, ["Riesen", "Trolle", "Zyklopen"]);
    steps.push(vermute(`In Märchen gibt es ${wer}, die wie Menschen aussehen, nur ${k}-mal so groß. Kann so eine Gestalt stehen?`, ["Ja, er ist nur groß", "Ja, seine Knochen sind ja auch dicker", "Nein, seine Knochen würden brechen"], 2));
    steps.push(stepW(
      "Wie viel mal so groß sind sein Gewicht und die Querschnittsfläche seiner Beinknochen?",
      [text("Gewicht ", num(k ** 3, { width: 5, mistakes: mist3(k) }), "-mal so groß"), text("Knochenquerschnitt ", num(k * k, { width: 4, mistakes: mist2(k) }), "-mal so groß")],
      "Ein Querschnitt ist eine Fläche.",
      `Gewicht ${fd(k ** 3)}-mal, Querschnitt ${k * k}-mal so groß.`,
      [wl("Gewicht", "Volumen wächst mit k³.", `${k}³ = ${k ** 3}`), wl("Knochen", "Ein Querschnitt ist eine Fläche.", `${k}² = ${k * k}`)],
    ));
    steps.push(stepW(
      "Wie viel mal so stark wird dann jedes Stück Knochen belastet?",
      [text("Belastung ", num(k, { width: 3, mistakes: [{ value: 1, message: "Das Gewicht wächst stärker als der Querschnitt." }] }), "-mal so groß")],
      "Verteile das Gewicht auf den Querschnitt.",
      `${fd(k ** 3)} : ${k * k} = ${k}.`,
      [wl("Belastung", "Gewicht geteilt durch Querschnitt.", `${fd(k ** 3)} : ${k * k} = ${k}`)],
    ));
    steps.push(stepW(
      "Damit der Riese nicht zusammenbricht, sollen die Knochen nicht stärker belastet werden als beim Menschen. Wie viel mal so dick (Durchmesser) müssten sie dann sein?",
      [text("Durchmesser ", num(k * root, { width: 5, mistakes: [{ value: k, message: "Dann wäre die Figur maßstäblich, und die Belastung zu groß." }, { value: k ** 3, message: "Gesucht ist der Durchmesser. Die Querschnittsfläche wächst mit dem Quadrat davon." }] }), "-mal so dick")],
      "Die Querschnittsfläche muss so wachsen wie das Gewicht. Wie wächst die Fläche, wenn der Durchmesser mit einem Faktor wächst?",
      `Durchmesser ${fd(k * root)}-mal so dick.`,
      [wl("Fläche nötig", "Der Querschnitt muss so wachsen wie das Gewicht.", `${k}³ = ${k ** 3}`), wl("Durchmesser", "Die Fläche wächst mit dem Quadrat des Durchmessers.", `√${k ** 3} = ${fd(k * root)}`), wl("Aha", `Der Riese wäre ${k}-mal so hoch, aber seine Knochen ${fd(k * root)}-mal so dick. Er sähe nicht mehr wie ein Mensch aus.`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-aehn-staebe: Stäbe und Dreiecke

type Tri = [number, number, number];
const isTriangle = (t: Tri) => t[0] + t[1] > t[2];
const similarTo = (t: Tri, base: Tri) => t[0] * base[1] === t[1] * base[0] && t[0] * base[2] === t[2] * base[0];
const triText = (t: Tri) => `(${t.join(" | ")})`;

/** die Stäbe als Balken in ihrer Länge */
function stabBild(list: number[]): Content {
  const max = Math.max(...list);
  const items: SketchItem[] = list.flatMap((v, i): SketchItem[] => {
    const y = (list.length - 1 - i) * 1.1 + 0.6;
    return [
      { k: "rect", at: [1.6, y], w: (v / max) * 12, h: 0.6, fill: true },
      { k: "text", at: [0.8, y + 0.3], text: String(v) },
    ];
  });
  return skizze(15, list.length * 1.1 + 0.6, items, `Stäbe mit den Längen ${list.join(", ")}`);
}

function staebe(level: Level, rng: Rng) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const base: Tri = pick(rng, level === 1 ? [[2, 3, 4], [3, 4, 5], [4, 5, 6], [3, 5, 7], [2, 4, 5], [4, 5, 7]] : level === 2 ? [[3, 4, 6], [4, 6, 7], [5, 6, 8], [3, 5, 7], [4, 5, 7], [2, 3, 4], [3, 4, 5]] : [[6, 8, 10], [6, 9, 12], [8, 10, 12], [4, 6, 8], [6, 8, 12], [8, 12, 14], [6, 10, 14], [10, 12, 16], [8, 10, 14], [6, 10, 12]]) as Tri;
    const factors = level === 3 ? [0.5, 1.5, 2] : level === 2 ? [2, 3, 4] : [2, 3];
    const similar: Tri[] = factors.map((f) => base.map((v) => v * f) as Tri).filter((t) => t.every((v) => Number.isInteger(v)));
    if (level === 3 && !similar.some((t) => t[0] < base[0])) continue;
    const take = level === 1 ? similar.slice(0, 2) : similar.slice(0, 3);
    const sticks = new Set<number>();
    for (const t of take) t.forEach((v) => sticks.add(v));
    // zusätzliche Stäbe: kurze und ein langer Stab, damit auch kein Dreieck entsteht
    const extras = level === 1 ? [pick(rng, [2, 3]), 12] : [pick(rng, [2, 3, 4]), pick(rng, [11, 13, 14, 16])];
    for (const e of extras) sticks.add(e);
    const list = [...sticks].sort((a, b) => a - b);
    if (list.length < 6 || list.length > 9) continue;
    const triples: Tri[] = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) for (let k = j + 1; k < list.length; k++) triples.push([list[i], list[j], list[k]]);
    // das Vergleichsdreieck selbst steht nicht zur Wahl
    const sim = triples.filter((t) => isTriangle(t) && similarTo(t, base) && triText(t) !== triText(base));
    const near = triples.filter((t) => isTriangle(t) && !similarTo(t, base));
    const bad = triples.filter((t) => !isTriangle(t));
    if (sim.length < 2 || near.length < 3 || bad.length < 1) continue;
    const nCorrect = level === 1 ? 2 : Math.min(sim.length, 3);
    const rightTri = sim.slice(0, nCorrect);
    // Ablenker: gültige, nicht ähnliche Dreiecke, die mit einem richtigen möglichst viele Stäbe teilen
    const shared = (t: Tri) => Math.max(...sim.map((s) => t.filter((v) => s.includes(v)).length));
    const decoys = [...near].sort((a, b) => shared(b) - shared(a)).slice(0, 8);
    const wrongTri = sample(rng, decoys, 3);
    const baseText = triText(base);
    const factorText = (t: Tri) => t.map((v, i) => fd(rd(v / base[i], 2))).join("; ");
    const opts = (t: Tri) => triText(t);
    const msg = (option: string, isCorrect: boolean) => {
      const t = triples.find((x) => triText(x) === option)!;
      return isCorrect
        ? `Teile jede Seite von ${option} durch die passende Seite von ${baseText}. Kommt jedes Mal derselbe Faktor heraus?`
        : `Teile jede Seite von ${option} durch die passende Seite von ${baseText}: ${factorText(t)}. Die Faktoren sind nicht alle gleich.`;
    };
    const step1 = stepW(
      `Du hast Stäbe mit den Längen ${list.join(", ")} (jede Länge einmal). Aus je drei Stäben legst du ein Dreieck. Welche Dreiecke sind ähnlich zum Dreieck ${baseText}? Wähle alle aus.`,
      [stabBild(list), multiChoiceM(rng, rightTri.map(opts), wrongTri.map(opts), msg)],
      `Bei ähnlichen Dreiecken haben alle drei Seiten denselben Faktor zum Dreieck ${baseText}. Teile die Seiten der Reihe nach.`,
      `Ähnlich zu ${baseText} sind ${rightTri.map(triText).join(", ")}.`,
      [
        wl("Faktor prüfen", `Ähnliche Dreiecke gehen durch einen gemeinsamen Faktor auseinander hervor. Teile jede Seite durch die passende Seite von ${baseText}.`),
        ...rightTri.map((t) => wl(triText(t), "Alle drei Faktoren sind gleich.", `${t[0]} : ${base[0]} = ${t[1]} : ${base[1]} = ${t[2]} : ${base[2]} = ${fd(rd(t[0] / base[0], 2))}`)),
      ],
    );
    step1.hintRetry = `Sortiere die Stäbe jedes Dreiecks der Größe nach. Teile die kürzeste Seite durch ${base[0]}. Welche Faktoren ergeben sich für die anderen Seiten?`;
    const badPick = pick(rng, bad);
    const withExtra = near.filter((t) => t.some((v) => extras.includes(v)));
    const goodDistract = [...sample(rng, withExtra, Math.min(2, withExtra.length)), ...sample(rng, [...sim, ...near], 4)].filter((t, i, all) => all.findIndex((u) => triText(u) === triText(t)) === i).slice(0, 3);
    const right2 = triText(badPick);
    const step2 = stepW(
      "Mit einem dieser Stabtripel lässt sich gar kein Dreieck legen. Mit welchem?",
      [choiceM(rng, right2, goodDistract.map(triText), (option) => {
        const t = triples.find((x) => triText(x) === option)!;
        return `Die beiden kürzeren Stäbe von ${option} sind zusammen ${t[0] + t[1]} lang, der längste ${t[2]}. ${t[0] + t[1]} ist größer als ${t[2]}, also schließt sich das Dreieck.`;
      }, 4)],
      "In einem Dreieck müssen die zwei kürzeren Seiten zusammen länger sein als die längste Seite. Prüfe das bei jeder Möglichkeit.",
      `Bei ${right2} sind die zwei kürzeren Seiten zusammen nicht länger als die längste: ${badPick[0]} + ${badPick[1]} = ${badPick[0] + badPick[1]}, aber ${badPick[2]}.`,
      [wl("Dreiecksungleichung", "Zwei Seiten zusammen müssen länger sein als die dritte.", `${badPick[0]} + ${badPick[1]} = ${badPick[0] + badPick[1]}  ≤  ${badPick[2]}`)],
    );
    step2.hintRetry = "Addiere bei jedem Tripel die zwei kleineren Zahlen und vergleiche mit der größten.";
    // Einstieg gegen die Fehlvorstellung „überall gleich viel dazu vergrößert“
    const plus = pick(rng, [2, 3]);
    const longer = base.map((v) => v + plus) as Tri;
    const guess = vermute(`Ein Dreieck hat die Seiten ${triText(base)}. Du verlängerst jeden der drei Stäbe um ${plus}. Hat das neue Dreieck ${triText(longer)} dieselbe Form?`, ["Ja, alle wachsen gleich, also bleibt die Form", "Nein, die Form ändert sich"], 1, [stabBild([...base, ...longer])]);
    const check = stepW(
      `Prüfe es mit den Faktoren. Wie viel mal so lang wie vorher ist jede Seite von ${triText(longer)}? Runde auf Hundertstel.`,
      longer.map((v, i) => text(`${v} : ${base[i]} ≈ `, num(v / base[i], { round: 2, width: 4, ...(v / base[i] !== plus ? { mistakes: [{ value: plus, message: "Das ist der Unterschied. Gesucht ist der Faktor, also neue Länge durch alte Länge." }] } : {}) }))),
      "Ähnlich heißt: Alle drei Seiten haben denselben Faktor. Teile die neue Länge durch die alte.",
      `Die Faktoren sind ${longer.map((v, i) => fd(rd(v / base[i], 2))).join("; ")}. Sie sind verschieden, die Form ändert sich.`,
      [...longer.map((v, i) => wl(`Seite ${base[i]}`, "Neue Länge durch alte Länge.", `${v} : ${base[i]} ≈ ${fd(rd(v / base[i], 2))}`)), wl("Aha", "Überall gleich viel dazu vergrößert nicht ähnlich. Ähnlich wird es nur mit demselben Faktor für alle Seiten.")],
    );
    if (level < 3) return { steps: [guess, check, step1, step2] };
    // Umkehrung: derselbe Stab als kürzeste und als längste Seite eines ähnlichen Dreiecks
    const nice = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-6;
    const others = (u: number) => [(u * base[1]) / base[0], (u * base[2]) / base[0], (u * base[0]) / base[2], (u * base[1]) / base[2]];
    const fits = [...list, 20, 24, 28, 30, 40, 42, 60].filter((u) => others(u).every(nice));
    const inList = fits.filter((u) => list.includes(u));
    const u = inList.length ? pick(rng, inList) : fits[0];
    const [m1, l1, s2, m2] = others(u).map((x) => cl(x, 2));
    const vertauscht = "Hier ist der Stab die längste Seite. Die beiden anderen müssen kürzer sein.";
    const step3 = stepW(
      `Jetzt rückwärts. Du darfst neue Stäbe zusägen. Der Stab mit der Länge ${u} soll eine Seite eines Dreiecks sein, das zu ${baseText} ähnlich ist. Einmal ist er die kürzeste Seite, einmal die längste. Wie lang sind jeweils die beiden anderen Seiten?`,
      [
        text(`${u} ist die kürzeste Seite. Die mittlere Seite ist `, num(m1, { width: 4, decimal: true }), " und die längste ", num(l1, { width: 4, decimal: true }), "."),
        text(`${u} ist die längste Seite. Die kürzeste Seite ist `, num(s2, { width: 4, decimal: true, mistakes: [{ value: m1, message: vertauscht }] }), " und die mittlere ", num(m2, { width: 4, decimal: true, mistakes: [{ value: l1, message: vertauscht }] }), "."),
      ],
      `Welche Seite von ${baseText} gehört zum Stab ${u}? Daraus folgt der Faktor.`,
      `Als kürzeste Seite: ${fd(m1)} und ${fd(l1)}. Als längste Seite: ${fd(s2)} und ${fd(m2)}.`,
      [wl("Kürzeste Seite", `Der Stab entspricht der Seite ${base[0]}. Alle Seiten haben denselben Faktor.`, `Faktor ${u} : ${base[0]}`, `${base[1]} · ${u} : ${base[0]} = ${fd(m1)}`, `${base[2]} · ${u} : ${base[0]} = ${fd(l1)}`), wl("Längste Seite", `Der Stab entspricht der Seite ${base[2]}.`, `Faktor ${u} : ${base[2]}`, `${base[0]} · ${u} : ${base[2]} = ${fd(s2)}`, `${base[1]} · ${u} : ${base[2]} = ${fd(m2)}`)],
    );
    step3.hintRetry = `Ist ${u} die kürzeste Seite, gehört er zur Seite ${base[0]}. Zu welcher gehört er als längste Seite?`;
    return { steps: [guess, check, step1, step2, step3] };
  }
  throw new Error("staebe: keine passende Stabauswahl");
}
export const knobelK9AehnlichkeitBlocks: BlockDef[] = [
  blk("knobel-aehn-schatten", schatten),
  blk("knobel-aehn-din", din),
  blk("knobel-aehn-gulliver", gulliver),
  blk("knobel-aehn-staebe", staebe),
].map(withRows);
