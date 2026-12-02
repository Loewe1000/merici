// Format „wurf-bahn“ (Block kin-wurf-bahn): Bahnkurve eines waagerechten oder schrägen Wurfs.
// Aus einer Beschreibung (Stufe, v0, h0, dt, g, Winkel, Szene) rechnet das Format alle Werte selbst:
//   Stufe 1  Tabelle der ersten drei Zeitschritte (x = v0·t, y = h0 − ½·g·t²) und Punkte eintragen   coord + place
//   Stufe 2  Bahn aus einer vorgegebenen Tabelle zeichnen und verbinden, Wurfweite (y = 0) und Scheitelhöhe   coord + place/connect, groesse
//   Stufe 3  Geschwindigkeitsvektoren an drei Punkten: vx = v0, vy = −g·t, Betrag und Richtung   table, groesse, choice
// Die Punkte liegen auf dem Achsenraster; das Fenster zeigt die ganze gezeichnete Bahn. Es entstehen nur vorhandene
// Lückenarten (gridpoint in coord, number in table, groesse, choice). Gerundet wird nicht: Die Zahlen sind aus den
// glatten Eingaben (g = 10, ganzzahlige Zeiten) exakt und stehen so auch in der Tabelle.
import type { Content, GridPointGap, GroesseGap, Level, Pt, Rng, Step } from "../types";
import { achsenName } from "./diagramm";
import { einheitTex, groesseMath } from "./formelLatex";
import { step, tabelle, wahl, zahlGap, zahlText, zg, type Aufgabe, type Falsch } from "./formatkit";

/** Szene: Einleitung für den waagerechten und den schrägen Wurf; v0, h0 und winkel sind bereits gesetzt ($…$) */
export interface WurfSzene {
  /** kurzer Name für den Kontext (z. B. „Ball vom Tisch“) */
  kontext: string;
  waagerecht: (v0: string, h0: string) => string;
  schraeg: (v0: string, h0: string, winkel: string) => string;
}

export interface WurfBahnSpec {
  stufe: Level;
  /** Anfangsgeschwindigkeit in m/s */
  v0: number;
  /** Abwurfhöhe in m */
  h0: number;
  /** Zeitschritt in s (Stufe 1 und 3) */
  dt?: number;
  /** Erdbeschleunigung in m/s² (10 für glatte Zahlen) */
  g: number;
  /** Winkel über der Waagerechten in Grad (Stufe 2); fehlt beim waagerechten Wurf */
  winkel?: number;
  szene: WurfSzene;
}

// ---------------------------------------------------------------------------
// Zahlen und Raster

const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : Number(v.toPrecision(12)));

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
/** feinster gemeinsamer Rasterschritt der Werte (auf Hundertstel genau); alle Werte müssen auf ihm liegen */
function gitterStep(werte: readonly number[]): number | undefined {
  const vals = werte.filter((v) => Math.abs(v) > 1e-12);
  const ints = vals.map((v) => Math.round(v * 100));
  if (!ints.length) return 1;
  if (ints.some((v, i) => Math.abs(v / 100 - vals[i]!) > 1e-9)) return undefined;
  return ints.reduce(gcd) / 100;
}

/** Rasterschritt, der alle Werte teilt; undefined, wenn das Fenster zu viele Kästchen hätte */
function chooseStep(werte: readonly number[], maxZellen: number): number | undefined {
  const s = gitterStep(werte);
  if (!s || !(s > 0)) return undefined;
  const max = Math.max(...werte.filter((v) => Math.abs(v) > 1e-12).map(Math.abs));
  return max / s <= maxZellen + 1e-9 ? s : undefined;
}

/** Beschriftung höchstens etwa zehn Zahlen */
const every = (step: number, zellen: number) => clean(step * Math.max(1, Math.ceil(zellen / 10)));

interface Fenster {
  xMin: number; xMax: number; xStep: number; xLabelEvery: number;
  yMin: number; yMax: number; yStep: number; yLabelEvery: number;
}

/** Fenster für die Punkte einer Wurfbahn; bei großer Abwurfhöhe zeigt es den oberen Abschnitt (ganze gezeichnete Bahn) */
function fenster(xs: readonly number[], ys: readonly number[], h0: number): Fenster {
  const xStep = chooseStep(xs, 13);
  if (!xStep) throw new Error("wurfBahn: kein Raster für die x-Achse");
  const xMax = clean(Math.max(...xs) + xStep);
  let yStep: number | undefined, yMin: number, yMax: number;
  if (h0 <= 2) {
    yStep = chooseStep([...ys, h0], 24);
    if (!yStep) throw new Error("wurfBahn: kein Raster für die y-Achse");
    yMin = 0;
    yMax = clean(Math.ceil(h0 / yStep - 1e-9) * yStep);
  } else {
    const faelle = ys.map((y) => clean(h0 - y));
    const maxFall = Math.max(...faelle);
    yStep = chooseStep(faelle, 22);
    if (!yStep) throw new Error("wurfBahn: kein Raster für die y-Achse");
    const rand = Math.max(2, Math.ceil(2 / yStep));
    yMin = clean(h0 - (Math.round(maxFall / yStep) + rand) * yStep);
    yMax = h0;
  }
  const xZellen = (xMax - 0) / xStep;
  const yZellen = (yMax - yMin) / yStep;
  if (xZellen > 14 || yZellen > 40) throw new Error("wurfBahn: Fenster zu groß");
  return {
    xMin: 0, xMax, xStep, xLabelEvery: every(xStep, xZellen),
    yMin, yMax, yStep, yLabelEvery: every(yStep, yZellen),
  };
}

const koord = (f: Fenster, extra: Record<string, unknown>): Content => ({
  t: "coord",
  xMin: f.xMin, xMax: f.xMax, xStep: f.xStep, xLabelEvery: f.xLabelEvery,
  yMin: f.yMin, yMax: f.yMax, yStep: f.yStep, yLabelEvery: f.yLabelEvery,
  xLabel: achsenName("x", "m"), yLabel: achsenName("y", "m"),
  ...extra,
}) as Content;

const PUNKTE = ["A", "B", "C", "D", "E", "F", "G"];

/** „A“, „A und B“, „A, B und C“ */
function liste(namen: readonly string[]): string {
  if (namen.length <= 1) return namen[0] ?? "";
  return `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`;
}

/** Punkt als Text: A(0,2 | 1,15) */
const punktText = (name: string, p: Pt) => `$${name}(${zahlText(p[0])} \\mid ${zahlText(p[1])})$`;

const winkelText = (w: number) => `$${zahlText(w).replace(",", "{,}")}^{\\circ}$`;
const kopf = (zeichen: string, u: string) => `$${zeichen}$ in $${einheitTex(u)}$`;

/** typische falsche Lagen eines Bahnpunkts: x und y vertauscht oder Fallstrecke statt Höhe */
function punktFehler(x: number, y: number, t: number, g: number, f: Fenster): GridPointGap["mistakes"] {
  const out: NonNullable<GridPointGap["mistakes"]> = [];
  const imFenster = (p: Pt) => p[0] >= f.xMin - 1e-9 && p[0] <= f.xMax + 1e-9 && p[1] >= f.yMin - 1e-9 && p[1] <= f.yMax + 1e-9;
  const vertauscht: Pt = [y, x];
  if (imFenster(vertauscht) && Math.abs(x - y) > 1e-9) out.push({ at: vertauscht, message: "Hier hast du $x$ und $y$ vertauscht." });
  const fall: Pt = [x, clean(0.5 * g * t * t)];
  if (imFenster(fall) && Math.abs(fall[1] - y) > 1e-9) out.push({ at: fall, message: "Du hast die Fallstrecke statt der Höhe eingetragen. Die Höhe ist $h_0$ minus Fallstrecke." });
  return out.length ? out : undefined;
}

// ---------------------------------------------------------------------------
// Stufe 1: waagerechter Wurf, Tabelle der ersten drei Zeitschritte und Punkte

function stufe1(spec: WurfBahnSpec): Aufgabe {
  const { v0, h0, g, szene } = spec;
  if (spec.winkel !== undefined) throw new Error("wurfBahn: Stufe 1 ist der waagerechte Wurf");
  if (spec.dt === undefined || !(spec.dt > 0)) throw new Error("wurfBahn: Stufe 1 braucht einen Zeitschritt");
  const ts = [spec.dt, 2 * spec.dt, 3 * spec.dt].map(clean);
  const xs = ts.map((t) => clean(v0 * t));
  const ys = ts.map((t) => clean(h0 - 0.5 * g * t * t));
  if (ys.some((y) => y < -1e-9)) throw new Error("wurfBahn: ein Punkt der ersten drei Zeitschritte liegt unter dem Boden");
  const f = fenster(xs, ys, h0);

  const kopfT = kopf("t", "s"), kopfX = kopf("x", "m"), kopfY = kopf("y", "m");
  const zeilen = ts.map((t, i) => [
    [PUNKTE[i]!],
    [zahlText(t)],
    [zahlGap(xs[i]!, { tolerance: 0.001 })],
    [zahlGap(ys[i]!, { tolerance: 0.001 })],
  ]);
  const tafel = tabelle(["Punkt", kopfT, kopfX, kopfY], zeilen, true);

  const place: GridPointGap[] = ts.map((t, i) => ({
    gap: "gridpoint", label: PUNKTE[i]!, answer: [xs[i]!, ys[i]!],
    mistakes: punktFehler(xs[i]!, ys[i]!, t, g, f),
  }));

  const schritte: Step[] = [
    step(
      `Berechne $x$ und $y$ für die ersten drei Zeitschritte ($\\Delta t = ${zahlText(spec.dt)}\\,\\mathsf{s}$) und trage die Werte in die Tabelle ein.`,
      [tafel],
      "Setze die Zeit in beide Formeln ein. $x$ wächst gleichmäßig, $y$ fällt mit dem Quadrat der Zeit.",
      `Mit ${groesseMath(zahlText(g), "m/s²", "g")} gilt:\n$x = v_0 \\cdot t$, $y = h_0 - \\frac{1}{2} g t^2$.\n${ts.map((t, i) => `${PUNKTE[i]}: $t = ${zahlText(t)}\\,\\mathsf{s}$:\n$x = ${zahlText(xs[i]!)}\\,\\mathsf{m}$, $y = ${zahlText(ys[i]!)}\\,\\mathsf{m}$`).join(";\n")}.`,
    ),
    step(
      `Trage die Punkte ${liste(PUNKTE.slice(0, 3))} aus der Tabelle ins Diagramm ein.`,
      [koord(f, {
        dots: [[0, h0]] as Pt[],
        points: [{ at: [0, h0] as Pt, label: "Start", place: "e" }],
        place,
      })],
      "Lies in jeder Zeile $x$ und $y$ ab. $x$ gehört an die waagerechte Achse, $y$ an die senkrechte.",
      `Die Punkte liegen bei ${ts.map((_, i) => punktText(PUNKTE[i]!, [xs[i]!, ys[i]!])).join(", ")}.`,
    ),
  ];

  return {
    intro: [{ t: "text", parts: [szene.waagerecht(zg(v0, "m/s"), zg(h0, "m"))] }],
    steps: schritte,
  };
}

// ---------------------------------------------------------------------------
// Stufe 2: schräger Wurf, Bahn aus der Tabelle, Wurfweite und Scheitel

interface Plan2 {
  n: number; dt: number;
  ts: number[]; xs: number[]; ys: number[];
  f: Fenster;
  tS: number; tW: number; xW: number; yS: number;
}

function plan2(vx: number, vy: number, h0: number, g: number): Plan2 {
  const tS = vy / g;
  const tW = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  const yS = clean(h0 + (vy * vy) / (2 * g));
  const xW = clean(vx * tW);
  const schritte = [0.2, 0.4, 0.5, 0.6, 0.8, 1.0, 1.5, 2.0];
  for (const n of [4, 5, 3]) {
    for (const dt of schritte) {
      const tn = n * dt;
      if (tn > tW + 1e-9) continue;
      if (tn < tS - 1e-9) continue;
      const ts = Array.from({ length: n + 1 }, (_, i) => clean(i * dt));
      const xs = ts.map((t) => clean(vx * t));
      const ys = ts.map((t) => clean(h0 + vy * t - 0.5 * g * t * t));
      if (ys.some((y) => y < -1e-9)) continue;
      const werte = [...xs, ...ys];
      if (!werte.every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9)) continue;
      const xStep = chooseStep(xs, 13);
      const yStep = chooseStep(ys, 36);
      if (!xStep || !yStep) continue;
      const xMax = clean(Math.max(Math.ceil(xW / xStep - 1e-9) * xStep, Math.max(...xs) + xStep));
      const yMax = clean(Math.ceil(yS / yStep - 1e-9) * yStep);
      if (xMax / xStep > 14 || yMax / yStep > 40) continue;
      const f: Fenster = {
        xMin: 0, xMax, xStep, xLabelEvery: every(xStep, xMax / xStep),
        yMin: 0, yMax, yStep, yLabelEvery: every(yStep, yMax / yStep),
      };
      return { n, dt, ts, xs, ys, f, tS, tW, xW, yS };
    }
  }
  throw new Error("wurfBahn: keine Tabelle für den schrägen Wurf gefunden");
}

function stufe2(spec: WurfBahnSpec): Aufgabe {
  const { v0, h0, g, szene } = spec;
  if (spec.winkel === undefined) throw new Error("wurfBahn: Stufe 2 ist der schräge Wurf");
  const rad = (spec.winkel * Math.PI) / 180;
  const vx = clean(v0 * Math.cos(rad));
  const vy = clean(v0 * Math.sin(rad));
  if (!(vx > 0) || !(vy > 0)) throw new Error("wurfBahn: Winkel muss zwischen 0° und 90° liegen");
  const p = plan2(vx, vy, h0, g);
  const namen = PUNKTE.slice(0, p.n + 1);

  const kopfT = kopf("t", "s"), kopfX = kopf("x", "m"), kopfY = kopf("y", "m");
  const zeilen = p.ts.map((t, i) => [
    [namen[i]!],
    [zahlText(t)],
    [zahlText(p.xs[i]!)],
    [zahlText(p.ys[i]!)],
  ]);
  const tafel = tabelle(["Punkt", kopfT, kopfX, kopfY], zeilen, true);

  const place: GridPointGap[] = p.ts.map((t, i) => ({
    gap: "gridpoint", label: namen[i]!, answer: [p.xs[i]!, p.ys[i]!],
    mistakes: punktFehler(p.xs[i]!, p.ys[i]!, t, g, p.f),
  }));

  const rangeGap: GroesseGap = {
    gap: "groesse", answer: clean(Number(p.xW.toPrecision(4))), unit: "m", unitMode: "any", relTolerance: 0.01,
    label: "$x_W =$", units: ["m", "s", "m/s"],
  };
  const apexGap: GroesseGap = {
    gap: "groesse", answer: clean(Number(p.yS.toPrecision(4))), unit: "m", unitMode: "any", relTolerance: 0.01,
    label: "$y_S =$", units: ["m", "s", "m/s"],
  };

  const schritte: Step[] = [
    step(
      `Trage die Punkte ${liste(namen)} aus der Tabelle ins Diagramm ein und verbinde sie in der Reihenfolge.`,
      [tafel, koord(p.f, { place, connect: "open" })],
      "Lies in jeder Zeile zuerst $t$, dann $x$ und $y$ ab. $x$ gehört an die waagerechte Achse, $y$ an die senkrechte.",
      `Die Punkte liegen bei ${p.ts.map((_, i) => punktText(namen[i]!, [p.xs[i]!, p.ys[i]!])).join(", ")}. Verbunden ergeben sie die Wurfbahn.`,
    ),
    step(
      "Wo trifft die Bahn auf den Boden ($y = 0$)? Berechne die Wurfweite $x_W$.",
      [{ t: "groesse", draw: rangeGap }],
      `Setze $y = 0$ in $y = h_0 + v_{y0} \\cdot t - \\frac{1}{2} g t^2$ und löse nach $t$. Die Wurfweite ist $x_W = v_x \\cdot t$.`,
      `Mit $v_x = ${zahlText(vx)}\\,\\mathsf{m/s}$ und $v_{y0} = ${zahlText(vy)}\\,\\mathsf{m/s}$ folgt aus $y = 0$:\n$t_W = ${zahlText(Number(p.tW.toPrecision(4)))}\\,\\mathsf{s}$.\nDamit ist $x_W = v_x \\cdot t_W = ${zahlText(Number(p.xW.toPrecision(4)))}\\,\\mathsf{m}$.`,
    ),
    step(
      "Berechne die Höhe $y_S$ des Scheitels.",
      [{ t: "groesse", draw: apexGap }],
      `Am Scheitel ist $v_y = 0$, also $t_S = \\frac{v_{y0}}{g}$. Setze $t_S$ in die Höhenformel ein.`,
      `Am Scheitel ist $t_S = \\frac{v_{y0}}{g} = ${zahlText(Number(p.tS.toPrecision(4)))}\\,\\mathsf{s}$.\nDamit ist $y_S = h_0 + \\frac{v_{y0}^2}{2g} = ${zahlText(Number(p.yS.toPrecision(4)))}\\,\\mathsf{m}$.`,
    ),
  ];

  return {
    intro: [{ t: "text", parts: [szene.schraeg(zg(v0, "m/s"), zg(h0, "m"), winkelText(spec.winkel))] }],
    steps: schritte,
  };
}

// ---------------------------------------------------------------------------
// Stufe 3: waagerechter Wurf, Geschwindigkeitsvektoren an drei Punkten

function stufe3(spec: WurfBahnSpec, rng: Rng): Aufgabe {
  const { v0, h0, g, szene } = spec;
  if (spec.winkel !== undefined) throw new Error("wurfBahn: Stufe 3 ist der waagerechte Wurf");
  if (spec.dt === undefined || !(spec.dt > 0)) throw new Error("wurfBahn: Stufe 3 braucht einen Zeitschritt");
  const ts = [spec.dt, 2 * spec.dt, 3 * spec.dt].map(clean);
  const xs = ts.map((t) => clean(v0 * t));
  const ys = ts.map((t) => clean(h0 - 0.5 * g * t * t));
  if (ys.some((y) => y < -1e-9)) throw new Error("wurfBahn: ein Punkt der ersten drei Zeitschritte liegt unter dem Boden");
  const vys = ts.map((t) => clean(-g * t));
  const f = fenster(xs, ys, h0);

  const kopfT = kopf("t", "s"), kopfVx = kopf("v_x", "m/s"), kopfVy = kopf("v_y", "m/s");
  const zeilen = ts.map((t, i) => [
    [PUNKTE[i]!],
    [zahlText(t)],
    [zahlText(v0)],
    [zahlGap(vys[i]!, { tolerance: 0.001 })],
  ]);
  const tafel = tabelle(["Punkt", kopfT, kopfVx, kopfVy], zeilen, true);

  const bahn: Pt[] = [[0, h0], ...xs.map((x, i) => [x, ys[i]!] as Pt)];
  const schritte: Step[] = [
    step(
      `Berechne die senkrechte Geschwindigkeit $v_y$ an den drei Punkten ${liste(PUNKTE.slice(0, 3))} und trage sie in die Tabelle ein. Die waagerechte Geschwindigkeit $v_x$ bleibt gleich.`,
      [tafel, koord(f, {
        lines: [{ points: bahn, dots: true, label: "Bahn" }],
        points: [
          { at: [0, h0] as Pt, label: "Start", place: "e" },
          ...xs.map((x, i) => ({ at: [x, ys[i]!] as Pt, label: PUNKTE[i]!, place: "ne" as const })),
        ],
      })],
      "Waagerecht wirkt keine Kraft, deshalb bleibt $v_x$ gleich. Senkrecht wirkt die Erdbeschleunigung:\n$v_y = -g \\cdot t$.",
      `Mit ${groesseMath(zahlText(g), "m/s²", "g")} gilt:\n$v_y = -${zahlText(g)}\\,\\mathsf{\\frac{m}{s^2}} \\cdot t$.\n${ts.map((t, i) => `${PUNKTE[i]}: $t = ${zahlText(t)}\\,\\mathsf{s}$:\n$v_y = ${zahlText(vys[i]!)}\\,\\mathsf{\\frac{m}{s}}$`).join(";\n")}.`,
    ),
  ];

  const betraege = ts.map((_, i) => clean(Math.hypot(v0, vys[i]!)));
  const betragGaps: GroesseGap[] = ts.map((_, i) => ({
    gap: "groesse", answer: clean(Number(betraege[i]!.toPrecision(4))), unit: "m/s", unitMode: "any", relTolerance: 0.01,
    label: `$v_{${PUNKTE[i]}} =$`, units: ["m/s", "m", "s"],
  }));
  schritte.push(step(
    "Berechne den Betrag der Geschwindigkeit an den drei Punkten.",
    betragGaps.map((draw) => ({ t: "groesse", draw }) as Content),
    "Der Betrag ist die Länge des Geschwindigkeitsvektors:\n$v = \\sqrt{v_x^2 + v_y^2}$.",
    `${ts.map((_, i) => `$v_{${PUNKTE[i]}} = \\sqrt{${zahlText(v0)}^2 + ${zahlText(Math.abs(vys[i]!))}^2} = ${zahlText(Number(betraege[i]!.toPrecision(4)))}\\,\\mathsf{\\frac{m}{s}}$`).join(";\n")}.`,
  ));

  const letzter = vys[vys.length - 1]!;
  const winkel = clean(Number(((Math.atan2(Math.abs(letzter), v0) * 180) / Math.PI).toPrecision(4)));
  const winkelGap: GroesseGap = {
    gap: "groesse", answer: winkel, unit: "°", unitMode: "exact", relTolerance: 0.012,
    label: "$\\alpha =$", units: ["°", "rad", "m/s", "s"],
  };
  schritte.push(step(
    `Berechne den Winkel $\\alpha$, um den die Geschwindigkeit an Punkt ${PUNKTE[2]} nach unten von der Waagerechten abweicht.`,
    [{ t: "groesse", draw: winkelGap }],
    `$\\tan(\\alpha) = \\frac{|v_y|}{v_x}$.`,
    `$\\tan(\\alpha) = \\frac{${zahlText(Math.abs(letzter))}}{${zahlText(v0)}}$, also $\\alpha = ${zahlText(winkel).replace(",", "{,}")}^{\\circ}$.`,
  ));

  const richtig = `$v_x$ bleibt gleich, $v_y$ wächst nach unten.`;
  const falsche: Falsch[] = [
    { text: `$v_x$ wird größer, weil der Ball schneller wird.`, grund: `Waagerecht wirkt keine Kraft. $v_x$ bleibt deshalb gleich; nur $v_y$ wächst.` },
    { text: `$v_y$ bleibt gleich, weil $g$ konstant ist.`, grund: `$g$ ist die Änderung von $v_y$ pro Sekunde. $v_y$ wird also jede Sekunde um ${groesseMath(zahlText(g), "m/s")} größer.` },
    { text: `Der Betrag $v$ bleibt gleich, weil sich nur die Richtung ändert.`, grund: `$v_y$ wächst, deshalb wächst auch der Betrag $v = \\sqrt{v_x^2 + v_y^2}$.` },
  ];
  schritte.push(step(
    "Was gilt für die Geschwindigkeit während des Falls?",
    [wahl(rng, richtig, falsche)],
    "Waagerecht wirkt keine Kraft, senkrecht die Erdbeschleunigung.",
    "Die waagerechte Komponente $v_x$ bleibt gleich. Die senkrechte Komponente $v_y$ wächst nach unten, deshalb wächst der Betrag $v$.",
  ));

  return {
    intro: [{ t: "text", parts: [szene.waagerecht(zg(v0, "m/s"), zg(h0, "m"))] }],
    steps: schritte,
  };
}

// ---------------------------------------------------------------------------

/** Wurfbahn-Aufgabe aus der Beschreibung; alle Zahlen rechnet diese Funktion. */
export function wurfBahn(spec: WurfBahnSpec, rng: Rng): Aufgabe {
  if (!(spec.v0 > 0) || !(spec.h0 > 0) || !(spec.g > 0)) throw new Error("wurfBahn: v0, h0 und g müssen positiv sein");
  if (spec.stufe === 1) return stufe1(spec);
  if (spec.stufe === 2) return stufe2(spec);
  return stufe3(spec, rng);
}

