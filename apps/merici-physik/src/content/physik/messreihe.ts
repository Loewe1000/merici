// Auswerteschema für Messreihen (Formate „messwerte-auswerten“, „diagramm-zeichnen“, „ausgleichsgerade“, „regression“, „steigung-flaeche“)
// für Generatoren der Physik. Aus einer Beschreibung (Größen, Zusammenhang mit wahren Parametern, Messstellen, Stufe) entstehen die Schritte:
//   Punkte eintragen  coord + place       Zusammenhang wählen  choice       Spalte wählen (Stufe 3)  choice
//   Spalte rechnen    Zahlfelder in der Tabelle (x², 1/x oder ln(y))         Ausgleichsgerade  coord + draw (fitTo)
//   Dreieck ablesen   coord + slopes      Steigung  groesse                  Deutung  choice     Ergebnisgröße (optional)  groesse
// Die Messreihe selbst rechnet die Funktion (noisySeries aus fit.ts, Streuung als Anteil des Wertes), nicht der Generator. Gerundet wird auf das
// Achsenraster, damit das Kind jeden Punkt genau setzen kann; die Musterlösung ist die Ausgleichsgerade nach kleinsten Quadraten, die Toleranz der
// Steigung folgt aus der Ablesegenauigkeit am Dreieck. Es wird neu gewürfelt, bis die Reihe sauber auswertbar ist (Gerade nahe am wahren Wert).
//
// Stufen:  1 Punkte, Dreieck (beide Unterschiede) und Spalte x², 1/x, ln(y) sind vorgegeben, Zusammenhang aus drei Möglichkeiten.
//          2 Punkte sind vorgegeben, das Kind wählt aus fünf Zusammenhängen, rechnet höchstens drei Zellen der Spalte und liest
//            am Dreieck den Unterschied von y ab.
//          3 wie 2, dazu setzt es höchstens vier Punkte selbst und wählt die Spalte.
// Exponentielle Reihen (ln) haben keine Rasterwerte (der Wert fällt über mehrere Zehnerpotenzen): Dort sind die Punkte immer vorgegeben.
// Bei Zusammenhängen durch den Ursprung (proportional, x², 1/x) zeichnet das Kind eine Ursprungsgerade: CurveGap.throughOrigin, nur ein Anfasser P.
import { fitModel, linearize, noisySeries, type FitModel, type Linearize } from "@schule/luecken/src/content/fit";
import { parseUnit } from "@schule/luecken/src/content/si";
import type { Content, CurveGap, GridPointGap, Inline, Level, NumberGap, Pt, Rng, Step } from "../types";
import { shuffled } from "../blocks/util-common";
import { einheitTex, groesseMath, symbolLatex, symbolMath } from "./formelLatex";
import { zahlText } from "./ggfra";

export type MessModell = Extract<FitModel, "proportional" | "linear" | "quadratisch" | "antiproportional" | "exponentiell">;

/** Größe der Reihe: symbol "t", name "Zeit", einheit "s" (einfache Einheit, kein Bruch: die Spalten x² und 1/x bilden daraus "s²" und "1/s") */
export interface MessGroesse { symbol: string; name: string; einheit: string }

export interface MessreiheSpec {
  /** Aufgabentext (Versuch und Frage), steht über allen Schritten */
  aufgabe: string;
  stufe: Level;
  x: MessGroesse;
  y: MessGroesse;
  /** Messstellen (Werte der x-Größe, 5 bis 10 Stück, aufsteigend) */
  xs: number[];
  /** Zusammenhang und seine wahren Parameter (Reihenfolge wie fit.ts): proportional [a], linear [a, b], quadratisch [a], antiproportional [a], exponentiell [a, b] */
  modell: MessModell;
  params: number[];
  /** Streuung als Anteil des Wertes (Standard 0,03) */
  rauschen?: number;
  /** Nachkommastellen der Werte bei exponentiellen Reihen (Standard 2); sonst rundet das Achsenraster */
  stellen?: number;
  /** Zahl der selbst zu setzenden Messpunkte (höchstens 4; Standard 0 in Stufe 2, 4 in Stufe 3; 0 = alle vorgegeben) */
  punkteSelbst?: number;
  steigung: {
    /** Einheit der Steigung der Ausgleichsgeraden im Diagramm der Auswertung: y/x, y/x², y·x, 1/x … ("m/s", "m/s²", "N/cm", "1/s") */
    einheit: string;
    /** Einheitenleiste im Feld; ohne: Steigungseinheit sowie Einheiten von x und y */
    units?: string[];
    /** Zeichen der Steigung (Standard "m") */
    symbol?: string;
  };
  /** gesuchte Größe, die aus der Steigung folgt (g = 2 · m, τ = −1 : m): aus rechnet die Steigung (in der Steigungseinheit) in die Einheit des Ergebnisses um, formel steht gesetzt in der Aufgabe */
  ergebnis?: { symbol: string; name: string; einheit: string; aus: (steigung: number) => number; formel: string; /** erlaubte relative Abweichung (Standard: dieselbe wie bei der Steigung) */ relTolerance?: number };
  /** Deutung der Steigung: eine richtige und falsche Aussagen (mit $…$ für Formelzeichen); falsche Aussagen als Text oder mit Grund */
  deutung: { frage?: string; richtig: string; falsch: (string | { text: string; grund: string })[] };
}

export interface MessreiheAufgabe {
  intro: Content[];
  steps: Step[];
  /** Messpunkte (x | y) wie in der Tabelle */
  punkte: Pt[];
  /** Ausgleichsgerade im Diagramm der Auswertung (nach dem Linearisieren) */
  gerade: { m: number; b: number };
  /** erlaubte relative Abweichung der Steigung */
  relTol: number;
  /** Steigung in der Steigungseinheit (auf 4 gültige Ziffern) */
  steigung: number;
  ergebnis?: number;
}

// ---------------------------------------------------------------------------
// Zahlen und Achsen

const clean = (v: number) => Number(v.toPrecision(12));
/** deutsche Schreibweise mit fester Stellenzahl */
const fmt = (v: number, dec: number) => v.toFixed(Math.max(0, dec)).replace(".", ",").replace("-", "−");
const minus = (t: string) => t.replace("-", "−");
const decimalsOf = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
/** Zahl im LaTeX-Text: Dezimalkomma ohne Lücke */
const texZahl = (t: string) => t.replace(",", "{,}");

const HOCH = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** einen Faktor hoch zwei: „m“ → „m²“, „s⁻¹“ → „s⁻²“ (Hochzahl verdoppeln) */
function faktor2(f: string): string {
  if (f === "1") return "1";
  const m = /^([^⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?$/u.exec(f);
  if (!m) return `${f}²`;
  const [, base, hoch] = m;
  if (!hoch) return `${base}²`;
  const ziffern = [...hoch].filter((c) => c !== "⁻");
  if (ziffern.some((c) => !HOCH.includes(c))) return `${f}²`;
  const wert = Number(ziffern.map((c) => HOCH.indexOf(c)).join("")) * 2;
  return `${base}${hoch.startsWith("⁻") ? "⁻" : ""}${[...String(wert)].map((c) => HOCH[Number(c)]).join("")}`;
}
/** Einheit hoch zwei: Zähler und Nenner getrennt quadrieren („m/s“ → „m²/s²“, „m·s⁻¹“ → „m²·s⁻²“) */
export function quadratEinheit(u: string): string {
  const seite = (s: string) => {
    const t = s.trim();
    return t.startsWith("(") && t.endsWith(")") ? `(${quadratEinheit(t.slice(1, -1))})` : t.split("·").map(faktor2).join("·");
  };
  return u.split("/").map(seite).join("/");
}

/** k Indizes gleichmäßig über n Zeilen verteilt (erster und letzter dabei) */
function verteilt(n: number, k: number): number[] {
  if (k <= 0) return [];
  if (k >= n) return Array.from({ length: n }, (_, i) => i);
  if (k === 1) return [Math.floor((n - 1) / 2)];
  return [...new Set(Array.from({ length: k }, (_, j) => Math.round((j * (n - 1)) / (k - 1))))];
}

/** nächster „schöner“ Schritt (1, 2, 5 mal Zehnerpotenz) im logarithmischen Abstand */
function niceStep(raw: number): number {
  const e = Math.floor(Math.log10(raw));
  const f = raw / 10 ** e;
  let best = 1;
  for (const c of [1, 2, 5, 10]) if (Math.abs(Math.log(c / f)) < Math.abs(Math.log(best / f))) best = c;
  return clean(best * 10 ** e);
}
/** schöne Zahlen (1, 2, 5 mal Zehnerpotenz) aufsteigend ab `from` */
const niceSeq = (from: number, count = 12): number[] => {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(from)) - 1; out.length < count; e++) for (const c of [1, 2, 5]) { const v = clean(c * 10 ** e); if (v >= from - 1e-12) out.push(v); }
  return out.slice(0, count);
};

interface Achse { min: number; max: number; step: number; every: number }

/** Fenster einer Achse: enthält 0 und alle Werte, step schön (mit `ganz`: jeder Wert liegt auf dem Raster), Beschriftung alle `every` (höchstens 10 Zahlen) */
function achse(werte: readonly number[], zellen: number, ganz = false, fest?: number, zahlen = 10): Achse {
  const lo = Math.min(0, ...werte), hi = Math.max(0, ...werte), span = hi - lo || 1;
  let step = fest ?? niceStep(span / zellen);
  if (ganz && !fest) {
    const ok = (s: number) => werte.every((v) => Math.abs(v / s - Math.round(v / s)) < 1e-9);
    const kleiner = niceSeq(step / 1000, 40).filter((s) => s <= step).reverse();
    step = kleiner.find(ok) ?? step;
  }
  const min = lo < 0 ? clean(Math.floor(lo / step - 0.2) * step) : 0;
  let max = clean(Math.ceil((hi + 0.06 * span) / step - 1e-9) * step);
  if (max < hi + 0.02 * span) max = clean(max + step);
  // höchstens 40 Kästchen je Achse (Lesbarkeit auf dem iPad); nur ohne festen Schritt, sonst zählt der Aufrufer
  if (!fest) while ((max - min) / step > 40) { step = clean(step * 2); max = clean(Math.ceil((hi + 0.06 * span) / step - 1e-9) * step); if (max < hi + 0.02 * span) max = clean(max + step); }
  const every = niceSeq(step).find((l) => Math.abs(l / step - Math.round(l / step)) < 1e-9 && (max - min) / l <= zahlen) ?? step;
  return { min, max, step, every };
}

// ---------------------------------------------------------------------------
// Zusammenhänge

type Lin = Linearize | null;
const LIN: Record<MessModell, Lin> = { proportional: null, linear: null, quadratisch: "x2", antiproportional: "1/x", exponentiell: "lny" };
const MODELLE: MessModell[] = ["proportional", "linear", "quadratisch", "antiproportional", "exponentiell"];
/** durch den Ursprung (nach dem Linearisieren) */
const URSPRUNG: Record<MessModell, boolean> = { proportional: true, linear: false, quadratisch: true, antiproportional: true, exponentiell: false };
/** wahre Steigung im Diagramm der Auswertung */
const wahreSteigung = (modell: MessModell, p: readonly number[]) => (modell === "exponentiell" ? p[1]! : p[0]!);
/** am leichtesten verwechselt (für Stufe 1 mit drei Möglichkeiten) */
const VERWECHSLUNG: Record<MessModell, [MessModell, MessModell]> = {
  proportional: ["linear", "quadratisch"], linear: ["proportional", "quadratisch"], quadratisch: ["exponentiell", "proportional"],
  antiproportional: ["exponentiell", "proportional"], exponentiell: ["quadratisch", "antiproportional"],
};

const pruefeEinheit = (u: string) => { if (u.includes("/") || !parseUnit(u)) throw new Error(`messreihe: Einheit „${u}“ muss einfach und bekannt sein`); };

/** Zeichen im Diagramm: „$t$“, mit Δ davor: „Δ$l$“ (die Beschriftung setzt nur, was zwischen den Dollarzeichen steht, kursiv) */
export function achsenZeichen(symbol: string): string {
  const m = /^(Δ?)([A-Za-zα-ωΑ-Ω]+)$/u.exec(symbol);
  if (!m) throw new Error(`messreihe: Zeichen „${symbol}“ nicht als Achsenbeschriftung darstellbar`);
  return `${m[1]}$${m[2]}$`;
}

/** Größe, wie sie in Tabelle und Diagramm der Auswertung steht (nach dem Linearisieren x², 1/x oder ln(y)) */
interface Spalte {
  /** Beschriftung der Achse mit Einheit („$t$² in s²“) */
  achsenName: string;
  /** Kopf in der Tabelle, gesetzt */
  kopf: string;
  /** LaTeX des Zeichens („t^{2}“) */
  tex: string;
  /** Einheit; leer bei ln */
  einheit: string;
  /** Unterschied am Dreieck im Diagramm („Δ$t$²“) und gesetzt („\Delta t“) */
  delta: string;
  deltaTex: string;
}

function spalteVon(lin: Lin, x: MessGroesse, y: MessGroesse): { x: Spalte; y: Spalte } {
  const nameX = achsenZeichen(x.symbol), nameY = achsenZeichen(y.symbol);
  const texX = symbolLatex(x.symbol), texY = symbolLatex(y.symbol);
  const kopf = (tex: string, u: string) => (u ? `$${tex}$ in $${einheitTex(u)}$` : `$${tex}$`);
  const sx: Spalte = { achsenName: `${nameX} in ${x.einheit}`, kopf: kopf(texX, x.einheit), tex: texX, einheit: x.einheit, delta: `Δ${nameX}`, deltaTex: `\\Delta ${texX}` };
  const sy: Spalte = { achsenName: `${nameY} in ${y.einheit}`, kopf: kopf(texY, y.einheit), tex: texY, einheit: y.einheit, delta: `Δ${nameY}`, deltaTex: `\\Delta ${texY}` };
  if (lin === "x2") {
    const u = quadratEinheit(x.einheit);
    return { x: { achsenName: `${nameX}² in ${u}`, kopf: kopf(`${texX}^{2}`, u), tex: `${texX}^{2}`, einheit: u, delta: `Δ(${nameX}²)`, deltaTex: `\\Delta (${texX}^{2})` }, y: sy };
  }
  if (lin === "1/x") {
    const u = `1/${x.einheit}`;
    return { x: { achsenName: `${nameX}⁻¹ in ${x.einheit}⁻¹`, kopf: kopf(`\\frac{1}{${texX}}`, u), tex: `\\frac{1}{${texX}}`, einheit: u, delta: `Δ(${nameX}⁻¹)`, deltaTex: `\\Delta \\left(\\frac{1}{${texX}}\\right)` }, y: sy };
  }
  if (lin === "lny") {
    return { x: sx, y: { achsenName: `ln(${nameY} in ${y.einheit})`, kopf: `ln($${texY}$ in $${einheitTex(y.einheit)}$)`, tex: `\\ln(${texY})`, einheit: "", delta: `Δln(${nameY})`, deltaTex: `\\Delta \\ln(${texY})` } };
  }
  return { x: sx, y: sy };
}

// ---------------------------------------------------------------------------
// Messreihe würfeln

interface Daten {
  pts: Pt[];
  tpts: Pt[];
  m: number; b: number;
  wx: Achse; wy: Achse; wtx: Achse; wty: Achse;
  /** Nachkommastellen der y-Werte in der Tabelle */
  dec: number;
}

function wuerfeln(spec: MessreiheSpec, rng: Rng): Daten {
  const { modell, xs } = spec;
  const lin = LIN[modell];
  const exp = modell === "exponentiell";
  const noise = spec.rauschen ?? 0.03;
  const wx = achse(xs, 9, true, undefined, 8);
  for (let versuch = 0; versuch < 80; versuch++) {
    const roh = noisySeries(modell, spec.params, xs, rng, noise, 6);
    const ymax = Math.max(...roh.map((p) => p[1]));
    // y auf das Achsenraster; bei exponentiell auf feste Stellen (die Punkte sind dort vorgegeben)
    const stellen = spec.stellen ?? 2;
    let yStep = exp ? clean(10 ** -stellen) : niceStep(ymax / 20);
    if (!exp) while ((ymax * 1.08) / yStep > 38) yStep = niceSeq(yStep, 2)[1] ?? clean(yStep * 2);
    const dec = exp ? stellen : decimalsOf(yStep);
    // kein Messwert auf der Achse: ein Wert, der auf 0 runden würde, rückt auf den ersten Rasterschritt
    const runden = (v: number) => {
      const r = clean(Math.round(v / yStep) * yStep);
      return r === 0 && v !== 0 ? clean(v < 0 ? -yStep : yStep) : r;
    };
    const pts: Pt[] = roh.map(([x, y]) => [x, runden(y)] as Pt);
    if (pts.some((p) => p[0] === 0 || p[1] === 0)) continue;
    if ((exp || modell === "antiproportional") && pts.some((p) => p[1] <= 0)) continue;
    const tpts: Pt[] = (lin ? linearize(pts, lin) : pts).map(([x, y]) => [x, y] as Pt);
    // auch im Diagramm der Auswertung liegt kein Punkt auf einer Achse (bei ln kann ln(1) = 0 werden)
    if (tpts.some((p) => p[0] === 0 || p[1] === 0)) continue;
    const fit = fitModel("linear", tpts);
    if (!fit || fit.r2 < 0.97) continue;
    // Ursprungsgerade (proportional, nach dem Linearisieren): Ausgleichsgerade durch den Ursprung; die freie Gerade darf nicht weit davon abweichen
    const frei = fit.params as [number, number];
    const ursprung = URSPRUNG[modell] ? fitModel("proportional", tpts) : null;
    const [m, b] = ursprung ? [ursprung.params[0]!, 0] : frei;
    const wahr = wahreSteigung(modell, spec.params);
    if (Math.abs(m - wahr) > 0.07 * Math.abs(wahr)) continue;
    const spanT = Math.max(...tpts.map((p) => p[1])) - Math.min(...tpts.map((p) => p[1]));
    if (ursprung && Math.abs(frei[1]) > 0.08 * spanT) continue;
    const wy = achse(pts.map((p) => p[1]), 25, false, exp ? undefined : yStep);
    return {
      pts, tpts, m, b, wx, wy,
      wtx: lin === "x2" || lin === "1/x" ? achse(tpts.map((p) => p[0]), 9, false, undefined, 8) : wx,
      // Ausgleichsgerade aufnehmen: die Musterlösung setzt ihre Anfasser bei x = 0 und x = 1 (curveSolution),
      // dort muss der Geradenwert im y-Fenster liegen, sonst ragt die Lösung heraus (besonders bei ln)
      wty: lin === "lny" ? achse([...tpts.map((p) => p[1]), m * Math.min(1, wx.max) + b, m * Math.max(0, wx.min) + b], 25) : wy,
      dec,
    };
  }
  throw new Error("messreihe: keine auswertbare Messreihe gefunden (Parameter, Messstellen oder Streuung prüfen)");
}

// ---------------------------------------------------------------------------
// Texte

/** Namen der Messpunkte: P₁ bis P₁₀ (Buchstaben allein würden mit Formelzeichen wie F oder I verwechselt) */
const punktName = (i: number) => `P${[...String(i + 1)].map((c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)]).join("")}`;

/** Gerade als Vorschrift für coord.graphs */
const geradeFn = (m: number, b: number) => `${m.toFixed(8)}*x${b < 0 ? "-" : "+"}${Math.abs(b).toFixed(8)}`;
const einheitMath = (u: string) => `$${einheitTex(u)}$`;

/** Beschreibung der Möglichkeiten; x und y sind bereits gesetzte Zeichen ($…$), xq das Zeichen im Quadrat */
const KENNZEICHEN: Record<MessModell, (x: string, y: string, xq: string) => string> = {
  proportional: (x, y) => `${y} ist proportional zu ${x}: Verdoppelt sich ${x}, verdoppelt sich ${y}, die Punkte liegen auf einer Ursprungsgeraden.`,
  linear: () => "Die Punkte liegen auf einer Geraden, die die senkrechte Achse nicht im Ursprung schneidet.",
  quadratisch: (x, y, xq) => `${y} ist proportional zu ${xq}: Verdoppelt sich ${x}, vervierfacht sich ${y}, die Punkte steigen immer steiler.`,
  antiproportional: (x, y) => `${y} ist antiproportional zu ${x}: Verdoppelt sich ${x}, halbiert sich ${y}, die Punkte nähern sich der waagerechten Achse.`,
  exponentiell: (x, y) => `${y} wird in gleichen Schritten von ${x} mit demselben Faktor malgenommen, die Punkte werden immer steiler oder flacher.`,
};
const PRUEFUNG: Record<MessModell, (x: string, y: string) => string> = {
  proportional: (x, y) => `Verdopple einen Wert von ${x} in der Tabelle: Wird ${y} dann auch doppelt so groß?`,
  linear: () => "Liegen die Punkte auf einer Geraden, die die senkrechte Achse nicht im Ursprung schneidet?",
  quadratisch: (x, y) => `Verdopple einen Wert von ${x} in der Tabelle: Wird ${y} dann viermal so groß?`,
  antiproportional: (x, y) => `Verdopple einen Wert von ${x} in der Tabelle: Wird ${y} dann halb so groß?`,
  exponentiell: (x, y) => `Gehe in gleichen Schritten von ${x} weiter: Wird ${y} jedes Mal mit demselben Faktor malgenommen?`,
};

const LIN_OPTIONEN: Record<Exclude<Lin, null>, (x: string, y: string) => string> = {
  "x2": (x, y) => `Trage $${y}$ gegen $${x}^{2}$ auf.`,
  "1/x": (x, y) => `Trage $${y}$ gegen $\\frac{1}{${x}}$ auf.`,
  "lny": (x, y) => `Trage $\\ln(${y})$ gegen $${x}$ auf.`,
  "sqrtx": (x, y) => `Trage $${y}$ gegen $\\sqrt{${x}}$ auf.`,
};

// ---------------------------------------------------------------------------
// Aufgabe

export function messreihe(spec: MessreiheSpec, rng: Rng): MessreiheAufgabe {
  const { x, y, stufe, modell } = spec;
  pruefeEinheit(x.einheit); pruefeEinheit(y.einheit);
  // kein Messwert auf der Achse: eine Messstelle bei 0 fällt weg
  const xs = spec.xs.filter((v) => v !== 0);
  if (xs.length < 5 || xs.length > 10) throw new Error("messreihe: 5 bis 10 Messstellen");
  const lin = LIN[modell];
  const exp = modell === "exponentiell";
  const d = wuerfeln({ ...spec, xs }, rng);
  const sp = spalteVon(lin, x, y);
  const mSym = spec.steigung.symbol ?? "m";
  const texX = symbolLatex(x.symbol), texY = symbolLatex(y.symbol);
  const symX = symbolMath(x.symbol), symY = symbolMath(y.symbol);
  const { m, b } = d;
  const mWert = Number(m.toPrecision(4));
  const spanT = Math.max(...d.tpts.map((p) => p[1])) - Math.min(...d.tpts.map((p) => p[1]));
  /** Zahl der selbst zu setzenden Punkte: Stufe 2 keine, Stufe 3 höchstens vier, exponentielle Reihen immer vorgegeben */
  const punkteVorgabe = stufe === 2 ? 0 : stufe === 3 ? 4 : 0;
  const punkteAnzahl = stufe >= 2 && !exp ? Math.max(0, Math.min(4, spec.punkteSelbst ?? punkteVorgabe)) : 0;
  const punkteSetzen = punkteAnzahl > 0;
  const setzIndizes = punkteSetzen ? verteilt(d.pts.length, punkteAnzahl) : [];
  const setzMenge = new Set(setzIndizes);
  /** Nachkommastellen der x-Werte in der Tabelle */
  const decX = Math.max(...xs.map((v) => (String(v).split(".")[1] ?? "").length));

  // Steigungsdreieck: Ecken auf dem Raster der x-Achse, also glatter Unterschied nach rechts
  const xLo = d.wtx.min, xHi = d.wtx.max;
  const x1 = clean(Math.ceil((xLo + 0.1 * (xHi - xLo)) / d.wtx.step - 1e-9) * d.wtx.step);
  let x2 = clean(Math.floor((xLo + 0.9 * (xHi - xLo)) / d.wtx.step + 1e-9) * d.wtx.step);
  if (x2 <= x1) x2 = clean(x1 + d.wtx.step);
  const dx = clean(x2 - x1);
  const y1 = m * x1 + b;
  const dy = m * dx;
  /** Ablesegenauigkeit senkrecht: ein Rasterschritt */
  const lesen = d.wty.step;
  const relTol = Math.min(0.2, Math.max(0.05, lesen / Math.abs(dy) + 0.02));
  const dxText = minus(zahlText(dx, 4)), dyText = minus(zahlText(Number(dy.toPrecision(3)), 3));
  const mitEinheit = (zahl: string, u: string) => (u ? `${zahl} ${u}` : zahl);
  const dxLabel = `${sp.x.delta} = ${mitEinheit(dxText, sp.x.einheit)}`;
  const dyLabel = `${sp.y.delta} = ${mitEinheit(dyText, sp.y.einheit)}`;
  /** Unterschied gesetzt: $\Delta t = 6\,\mathsf{s}$ */
  const deltaMath = (delta: string, zahl: string, u: string) => `$${delta} = ${texZahl(zahl)}${u ? `\\,${einheitTex(u)}` : ""}$`;

  const ergebnisWert = spec.ergebnis ? Number(spec.ergebnis.aus(mWert).toPrecision(3)) : undefined;

  // ---- Diagramme
  const koord = (wx: Achse, wy: Achse, nameX: string, nameY: string, extra: Record<string, unknown>): Content =>
    ({ t: "coord", xMin: wx.min, xMax: wx.max, xStep: wx.step, xLabelEvery: wx.every, yMin: wy.min, yMax: wy.max, yStep: wy.step, yLabelEvery: wy.every, xLabel: nameX, yLabel: nameY, ...extra }) as Content;
  /** Diagramm der Messwerte */
  const urDiagramm = (extra: Record<string, unknown>): Content => koord(d.wx, d.wy, `${achsenZeichen(x.symbol)} in ${x.einheit}`, `${achsenZeichen(y.symbol)} in ${y.einheit}`, extra);
  /** Diagramm der Auswertung (nach dem Linearisieren) */
  const diagramm = (extra: Record<string, unknown>): Content => koord(d.wtx, d.wty, sp.x.achsenName, sp.y.achsenName, extra);

  // ---- Tabelle
  const kopfX = `$${texX}$ in $${einheitTex(x.einheit)}$`, kopfY = `$${texY}$ in $${einheitTex(y.einheit)}$`;
  const tabelle = (opt: { punkte?: boolean; spalte?: "zeigen" | "rechnen"; zellen?: number }): Content => {
    const kopf: Inline[][] = [...(opt.punkte ? [["Punkt"]] : []), [kopfX], [kopfY], ...(opt.spalte ? [[lin === "lny" ? sp.y.kopf : sp.x.kopf]] : [])];
    /** höchstens drei Zellen selbst rechnen, der Rest der Spalte ist vorgegeben */
    const rechen = opt.spalte === "rechnen" ? new Set(verteilt(d.pts.length, Math.min(3, opt.zellen ?? 3))) : null;
    const rows: Inline[][][] = d.pts.map(([px, py], i) => {
      const [tx, ty] = d.tpts[i]!;
      const wert = lin === "lny" ? ty : tx;
      const zelle = (): Inline => {
        if (!rechen || !rechen.has(i)) return lin === "lny" ? fmt(wert, 2) : zahlText(wert, 3);
        return lin === "lny"
          ? { gap: "number", answer: Number(wert.toFixed(2)), decimal: true, signed: true, tolerance: 0.01 }
          : { gap: "number", answer: Number(wert.toPrecision(4)), decimal: true, relTolerance: 0.02 };
      };
      return [...(opt.punkte ? [[punktName(i)] as Inline[]] : []), [fmt(px, decX)], [fmt(py, d.dec)], ...(opt.spalte ? [[zelle()]] : [])];
    });
    return { t: "table", head: kopf, rows, ...(opt.punkte ? { rowHeads: true } : {}) } as Content;
  };

  const intro: Content[] = [{ t: "text", parts: [spec.aufgabe] }];
  const steps: Step[] = [];

  // ---- Punkte eintragen und Zusammenhang wählen (Stufe 3 in einem Schritt)
  {
    const kenn = (mm: MessModell) => KENNZEICHEN[mm](symX, symY, `$${texX}^{2}$`);
    const options = shuffled(rng, stufe === 1 ? [modell, ...VERWECHSLUNG[modell]] : MODELLE);
    const choice: Content = {
      t: "choice", options: options.map(kenn), answer: [options.indexOf(modell)],
      mistakes: options.flatMap((mm, option) => (mm === modell ? [] : [{ option, message: `Prüfe es nach: ${PRUEFUNG[mm](symX, symY)} Das trifft bei deinen Messwerten nicht zu.` }])),
    };
    const punkteText = d.pts.map(([px, py], i) => `${punktName(i)} (${fmt(px, decX)} | ${fmt(py, d.dec)})`).join(", ");
    if (punkteSetzen) {
      const place: GridPointGap[] = setzIndizes.map((i) => ({ gap: "gridpoint", label: punktName(i), answer: d.pts[i]! }));
      const gegeben = d.pts.filter((_, i) => !setzMenge.has(i));
      const namen = setzIndizes.map(punktName);
      const liste = namen.length > 1 ? `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}` : namen[0]!;
      steps.push({
        instruction: `Trage die Messpunkte ${liste} ins Diagramm ein. Lies ${symX} und ${symY} in der Tabelle ab. Welcher Zusammenhang passt zu den Messpunkten?`,
        content: [tabelle({ punkte: true }), urDiagramm({ place, ...(gegeben.length ? { dots: gegeben } : {}) }), choice],
        hint: `Gehe in der Tabelle Zeile für Zeile vor: Suche ${symX} auf der waagerechten Achse und ${symY} auf der senkrechten Achse. Dort liegt der Punkt.`,
        explanation: `Die Punkte liegen bei ${punkteText}. ${kenn(modell)}`,
      });
    } else {
      steps.push({
        instruction: "Welcher Zusammenhang passt zu den Messpunkten?",
        content: [tabelle({}), urDiagramm({ dots: d.pts }), choice],
        hint: `Schau, wie sich ${symY} ändert, wenn ${symX} größer wird. Verdopple einen Wert von ${symX} in der Tabelle und vergleiche.`,
        explanation: kenn(modell),
      });
    }
  }

  // ---- Linearisieren
  if (lin) {
    if (stufe === 3) {
      const opts = shuffled(rng, ["x2", "1/x", "lny", "sqrtx"] as const);
      steps.push({
        instruction: "Die Punkte liegen nicht auf einer Geraden. Welche Größe trägst du auf, damit eine Gerade entsteht?",
        content: [{
          t: "choice", options: opts.map((a) => LIN_OPTIONEN[a](texX, texY)), answer: [opts.indexOf(lin)],
          mistakes: opts.flatMap((a, option) => (a === lin ? [] : [{ option, message: `Das gibt keine Gerade. ${PRUEFUNG[modell](symX, symY)} Überlege, welche Rechnung den Zusammenhang zu einer Geraden macht.` }])),
        }],
        hint: lin === "x2" ? `Wird ${symX} doppelt so groß, wird ${symY} viermal so groß. Dann hilft das Quadrat von ${symX}.`
          : lin === "1/x" ? `Wird ${symX} doppelt so groß, wird ${symY} halb so groß. Dann hilft der Kehrwert von ${symX}.`
          : `${symY} wird immer mit demselben Faktor malgenommen. Dann hilft der Logarithmus von ${symY}.`,
        explanation: LIN_OPTIONEN[lin](texX, texY),
      });
    }
  }

  // ---- Ausgleichsgerade; in Stufe 2 und 3 zusammen mit der Spalte in einem Schritt
  const geradeGap: CurveGap = {
    gap: "curve", kind: "line", answer: { m: Number(m.toPrecision(8)), b: Number(b.toPrecision(8)) },
    snap: 1, snapY: d.wty.step / 2,
    ...(URSPRUNG[modell] ? { throughOrigin: true } : {}),
    band: { at: [d.tpts[0]![0], d.tpts[d.tpts.length - 1]![0]], tol: 1e-6 },
    fitTo: { points: d.tpts, maxWorse: Number((0.04 * spanT).toPrecision(4)) },
  };
  const wo = lin ? `im neuen Diagramm ($${lin === "lny" ? sp.y.tex : texY}$ gegen $${lin === "lny" ? texX : sp.x.tex}$)` : "im Diagramm";
  const p1 = d.tpts[0]!, pn = d.tpts[d.tpts.length - 1]!;
  const geradeSatz = `Eine gute Gerade geht etwa durch (${fmt(p1[0], 2)} | ${fmt(m * p1[0] + b, 2)}) und (${fmt(pn[0], 2)} | ${fmt(m * pn[0] + b, 2)}).`;
  if (lin && stufe >= 2) {
    const linAuftrag = lin === "lny"
      ? `Ergänze in der Tabelle drei Werte der neuen Spalte. Rechne mit ${symY} in ${einheitMath(y.einheit)} und runde auf Hundertstel.`
      : "Ergänze in der Tabelle drei Werte der neuen Spalte. Runde auf drei gültige Ziffern.";
    const spaltenTipp = lin === "x2" ? `Rechne ${symX} mal ${symX} mit dem Taschenrechner.`
      : lin === "1/x" ? `Teile 1 durch ${symX}. Die Einheit wird zu ${einheitMath(`1/${x.einheit}`)}.`
      : `Tippe ln und dann den Zahlenwert von ${symY} in den Taschenrechner.`;
    const neueWerte = `Neue Werte: ${d.tpts.map((p) => (lin === "lny" ? fmt(p[1], 2) : zahlText(p[0], 3))).join("; ")}.`;
    steps.push({
      instruction: `${linAuftrag} ${URSPRUNG[modell] ? "Zeichne im neuen Diagramm die Ausgleichsgerade durch den Ursprung." : "Zeichne im neuen Diagramm die Ausgleichsgerade."}`,
      content: [tabelle({ spalte: "rechnen", zellen: 3 }), diagramm({ dots: d.tpts, draw: [geradeGap] })],
      hint: `${spaltenTipp} Eine gute Gerade hat etwa gleich viele Punkte über und unter sich.`,
      explanation: `${neueWerte} ${geradeSatz}`,
    });
  } else {
    steps.push({
      instruction: URSPRUNG[modell]
        ? `Zeichne ${wo} die Ausgleichsgerade. Sie geht durch den Ursprung. Setze dazu den Punkt P so, dass die Gerade möglichst gut zu allen Messpunkten passt.`
        : `Zeichne ${wo} die Ausgleichsgerade. Setze dazu die Punkte P und Q so, dass die Gerade möglichst gut zu allen Messpunkten passt.`,
      content: [...(stufe === 1 && lin ? [tabelle({ spalte: "zeigen" })] : []), diagramm({ dots: d.tpts, draw: [geradeGap] })],
      hint: "Etwa gleich viele Punkte sollen über und unter der Geraden liegen. Eine Ausgleichsgerade muss nicht durch jeden Punkt gehen. Sie zeigt den Verlauf aller Punkte.",
      explanation: geradeSatz,
    });
  }

  // ---- Steigungsdreieck ablesen, Steigung berechnen
  const gapDy: NumberGap = { gap: "number", answer: Number(dy.toPrecision(4)), decimal: true, signed: true, tolerance: Number((lesen * 1.01).toPrecision(3)), ...(sp.y.einheit ? { unit: sp.y.einheit } : {}) };
  const gapDx: NumberGap = { gap: "number", answer: dx, decimal: true, tolerance: Number((d.wtx.step * 0.51).toPrecision(3)), ...(sp.x.einheit ? { unit: sp.x.einheit } : {}) };
  const dreieck = (dxL: string | NumberGap, dyL: string | NumberGap): Content =>
    diagramm({ dots: d.tpts, graphs: [{ fn: geradeFn(m, b) }], slopes: [{ at: [x1, y1], dx, dy, dxLabel: dxL, dyLabel: dyL }] });
  const bruch = `$${mSym} = \\frac{${sp.y.deltaTex}}{${sp.x.deltaTex}}$`;
  const richtung = dy >= 0 ? "oben" : "unten";
  const mGap = {
    gap: "groesse" as const, answer: mWert, unit: spec.steigung.einheit, unitMode: "any" as const, relTolerance: Number(relTol.toPrecision(2)),
    label: `${symbolMath(mSym).slice(0, -1)} =$`,
    units: spec.steigung.units ?? [...new Set([spec.steigung.einheit, y.einheit, x.einheit])],
  };
  const steigungsWeg = `${bruch.slice(0, -1)} = \\frac{${texZahl(dyText)}${sp.y.einheit ? `\\,${einheitTex(sp.y.einheit)}` : ""}}{${texZahl(dxText)}\\,${einheitTex(sp.x.einheit)}}$, also ${groesseMath(zahlText(mWert, 3), spec.steigung.einheit, mSym)}.`;
  if (stufe >= 2) {
    steps.push({
      instruction: stufe === 2
        ? `Die Gerade ist gezeichnet. Lies am Steigungsdreieck ab, wie weit sie nach ${richtung} geht${dy >= 0 ? "" : " (mit Vorzeichen)"}, und berechne die Steigung ${bruch} mit Einheit.`
        : `Die Gerade ist gezeichnet. Lies am Steigungsdreieck beide Unterschiede ab und berechne die Steigung ${bruch} mit Einheit.`,
      content: [dreieck(stufe === 2 ? dxLabel : gapDx, gapDy), { t: "groesse", draw: mGap }],
      hint: `Lies die Werte an den Ecken des Dreiecks auf den Achsen ab. Teile den Unterschied nach ${richtung} durch den Unterschied nach rechts; die Einheit entsteht aus beiden Einheiten.`,
      explanation: `${deltaMath(sp.x.deltaTex, dxText, sp.x.einheit)} und ${deltaMath(sp.y.deltaTex, dyText, sp.y.einheit)}. ${steigungsWeg}`,
    });
  } else {
    steps.push({
      instruction: `Am Steigungsdreieck stehen die Unterschiede $${sp.y.deltaTex}$ und $${sp.x.deltaTex}$. Berechne die Steigung ${bruch} mit Einheit.`,
      content: [dreieck(dxLabel, dyLabel), { t: "groesse", draw: mGap }],
      hint: `Teile den Unterschied nach ${richtung} durch den Unterschied nach rechts. Die Einheit entsteht aus beiden Einheiten.`,
      explanation: steigungsWeg,
    });
  }

  // ---- Deutung (genau einmal je Aufgabe, vor der Ergebnisgröße)
  {
    const falsch = spec.deutung.falsch.map((f) => (typeof f === "string" ? { text: f, grund: "" } : f));
    const alle = shuffled(rng, [
      { text: spec.deutung.richtig, richtig: true, grund: "" },
      ...falsch.map((f) => ({ text: f.text, richtig: false, grund: f.grund })),
    ]);
    /** Grund, wenn der Block keinen eigenen mitgibt: nennt die gewählte Option und die Einheit der Steigung */
    const standard = (text: string) => `Die Steigung hat die Einheit ${einheitMath(spec.steigung.einheit)}. „${text}“ passt nicht zu dieser Einheit.`;
    steps.push({
      instruction: spec.deutung.frage ?? "Was bedeutet die Steigung der Ausgleichsgeraden?",
      content: [{
        t: "choice", options: alle.map((o) => o.text), answer: [alle.findIndex((o) => o.richtig)],
        mistakes: alle.flatMap((o, option) => (o.richtig ? [] : [{ option, message: o.grund || standard(o.text) }])),
      }],
      hint: "Die Steigung sagt, um wie viel die Größe auf der senkrechten Achse größer wird, wenn die Größe auf der waagerechten Achse um 1 größer wird. Die Einheit der Steigung verrät, welche Größe es ist.",
      explanation: spec.deutung.richtig,
    });
  }

  // ---- Ergebnisgröße aus der Steigung
  if (spec.ergebnis && ergebnisWert !== undefined) {
    const e = spec.ergebnis;
    const rel = Number((e.relTolerance ?? relTol).toPrecision(2));
    steps.push({
      instruction: `Berechne ${symbolMath(e.symbol)} (${e.name}) aus der Steigung. Es gilt ${e.formel}.`,
      content: [{ t: "groesse", draw: { gap: "groesse", answer: ergebnisWert, unit: e.einheit, unitMode: "any", relTolerance: rel, label: `${symbolMath(e.symbol).slice(0, -1)} =$`, units: [...new Set([e.einheit, spec.steigung.einheit, x.einheit])] } }],
      hint: `Setze die Steigung ${symbolMath(mSym)} in die Formel ein. Achte auf die Einheit.`,
      explanation: `${e.formel}, also ${groesseMath(zahlText(ergebnisWert, 3), e.einheit, e.symbol)}.`,
    });
  }

  return { intro, steps, punkte: d.pts, gerade: { m, b }, relTol, steigung: mWert, ...(ergebnisWert !== undefined ? { ergebnis: ergebnisWert } : {}) };
}
