// Ausgleichskurven für Messreihen (Formate „ausgleichsgerade“ und „regression“, Physik und Mathe): Modelle, Kleinste-Quadrate-Anpassung,
// Bestimmtheitsmaß, Linearisieren und die Prüfung einer von Hand gelegten Kurve gegen die beste Kurve.
//
//   fitModel("proportional", pts)  → { model, params: [m], f, r2, rmse }
//   handFitOk("linear", pts, [m, b]) → true, wenn die von Hand gelegte Gerade nicht wesentlich schlechter ist als die beste
//
// Modelle (Parameter in dieser Reihenfolge):
//   proportional  y = a·x          linear     y = a·x + b        quadratisch  y = a·x²   (Ursprungsparabel, Physik: s = ½·a·t²)
//   parabel       y = a·x² + b·x + c          potenz     y = a·x^b   (x, y > 0)        antiproportional  y = a / x
//   exponentiell  y = a·e^(b·x)  (y > 0)      wurzel     y = a·√x

export type FitModel = "proportional" | "linear" | "quadratisch" | "parabel" | "potenz" | "antiproportional" | "exponentiell" | "wurzel";
export type Pt2 = readonly [number, number];

export interface Fit {
  model: FitModel;
  params: number[];
  f: (x: number) => number;
  /** Bestimmtheitsmaß (1 = perfekt; bei Modellen ohne Achsenabschnitt gegen den Mittelwert gerechnet) */
  r2: number;
  /** mittlere quadratische Abweichung (Wurzel) in y-Einheiten */
  rmse: number;
}

export const MODEL_NAMES: Record<FitModel, string> = {
  proportional: "proportional (Ursprungsgerade)", linear: "linear (Gerade)", quadratisch: "quadratisch (Ursprungsparabel)", parabel: "quadratisch (Parabel)",
  potenz: "Potenzfunktion", antiproportional: "antiproportional", exponentiell: "exponentiell", wurzel: "Wurzelfunktion",
};

/** Funktion eines Modells mit Parametern */
export function modelFn(model: FitModel, p: readonly number[]): (x: number) => number {
  const [a = 0, b = 0, c = 0] = p;
  switch (model) {
    case "proportional": return (x) => a * x;
    case "linear": return (x) => a * x + b;
    case "quadratisch": return (x) => a * x * x;
    case "parabel": return (x) => a * x * x + b * x + c;
    case "potenz": return (x) => a * x ** b;
    case "antiproportional": return (x) => a / x;
    case "exponentiell": return (x) => a * Math.exp(b * x);
    case "wurzel": return (x) => a * Math.sqrt(x);
  }
}

const sum = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0);

/** Kleinste Quadrate für y = a·g(x) (eine Basisfunktion, durch den Ursprung des Modells) */
function oneParam(pts: readonly Pt2[], g: (x: number) => number): number {
  const num = sum(pts.map(([x, y]) => g(x) * y));
  const den = sum(pts.map(([x]) => g(x) ** 2));
  return den === 0 ? 0 : num / den;
}

/** Gerade y = a·x + b nach kleinsten Quadraten */
function line(pts: readonly Pt2[]): [number, number] {
  const n = pts.length;
  const mx = sum(pts.map((p) => p[0])) / n, my = sum(pts.map((p) => p[1])) / n;
  const sxx = sum(pts.map(([x]) => (x - mx) ** 2));
  const a = sxx === 0 ? 0 : sum(pts.map(([x, y]) => (x - mx) * (y - my))) / sxx;
  return [a, my - a * mx];
}

/** 3×3-Gleichungssystem (Normalengleichungen der Parabel) nach Cramer */
function solve3(m: number[][], v: number[]): number[] {
  const det = (q: number[][]) => q[0]![0]! * (q[1]![1]! * q[2]![2]! - q[1]![2]! * q[2]![1]!) - q[0]![1]! * (q[1]![0]! * q[2]![2]! - q[1]![2]! * q[2]![0]!) + q[0]![2]! * (q[1]![0]! * q[2]![1]! - q[1]![1]! * q[2]![0]!);
  const d = det(m);
  if (Math.abs(d) < 1e-300) return [0, 0, 0];
  return [0, 1, 2].map((k) => det(m.map((row, i) => row.map((val, j) => (j === k ? v[i]! : val)))) / d);
}

/** Güte einer Kurve auf den Punkten */
export function fitQuality(pts: readonly Pt2[], f: (x: number) => number): { r2: number; rmse: number; sse: number } {
  const my = sum(pts.map((p) => p[1])) / pts.length;
  const sse = sum(pts.map(([x, y]) => (y - f(x)) ** 2));
  const sst = sum(pts.map(([, y]) => (y - my) ** 2));
  return { r2: sst === 0 ? (sse === 0 ? 1 : 0) : 1 - sse / sst, rmse: Math.sqrt(sse / pts.length), sse };
}

/** Beste Kurve eines Modells. Potenz und exponentiell werden über Logarithmen linearisiert (wie im Unterricht); null = Modell passt nicht zu den Daten (z. B. y ≤ 0) */
export function fitModel(model: FitModel, pts: readonly Pt2[]): Fit | null {
  if (pts.length < 2) return null;
  let params: number[];
  switch (model) {
    case "proportional": params = [oneParam(pts, (x) => x)]; break;
    case "quadratisch": params = [oneParam(pts, (x) => x * x)]; break;
    case "antiproportional": if (pts.some(([x]) => x === 0)) return null; params = [oneParam(pts, (x) => 1 / x)]; break;
    case "wurzel": if (pts.some(([x]) => x < 0)) return null; params = [oneParam(pts, (x) => Math.sqrt(x))]; break;
    case "linear": params = line(pts); break;
    case "parabel": {
      if (pts.length < 3) return null;
      const s = (k: number) => sum(pts.map(([x]) => x ** k));
      const t = (k: number) => sum(pts.map(([x, y]) => x ** k * y));
      params = solve3([[s(4), s(3), s(2)], [s(3), s(2), s(1)], [s(2), s(1), pts.length]], [t(2), t(1), t(0)]);
      break;
    }
    case "potenz": {
      if (pts.some(([x, y]) => x <= 0 || y <= 0)) return null;
      const [b, lna] = line(pts.map(([x, y]) => [Math.log(x), Math.log(y)] as const));
      params = [Math.exp(lna), b];
      break;
    }
    case "exponentiell": {
      if (pts.some(([, y]) => y <= 0)) return null;
      const [b, lna] = line(pts.map(([x, y]) => [x, Math.log(y)] as const));
      params = [Math.exp(lna), b];
      break;
    }
  }
  const f = modelFn(model, params);
  const { r2, rmse } = fitQuality(pts, f);
  return { model, params, f, r2, rmse };
}

/** Modell mit dem besten Bestimmtheitsmaß (bei fast gleichem das einfachere: weniger Parameter zuerst in der Liste) */
export function bestModel(pts: readonly Pt2[], models: readonly FitModel[]): Fit | null {
  let best: Fit | null = null;
  for (const model of models) {
    const fit = fitModel(model, pts);
    if (fit && (!best || fit.r2 > best.r2 + 0.005)) best = fit;
  }
  return best;
}

/**
 * Von Hand gelegte Kurve prüfen: richtig, wenn ihre Fehlerquadratsumme höchstens `factor`-mal so groß ist wie die der besten
 * Kurve desselben Modells, mindestens aber um so viel, wie die Streuung erlaubt (slack in y-Einheiten, Standard 5 % der
 * y-Spannweite). So zählt bei sauberen Messwerten nur eine gute Gerade, bei stark streuenden Werten auch eine plausible.
 */
export function handFitOk(model: FitModel, pts: readonly Pt2[], params: readonly number[], opts: { factor?: number; slack?: number } = {}): boolean {
  const best = fitModel(model, pts);
  if (!best) return false;
  const ys = pts.map((p) => p[1]);
  const slack = opts.slack ?? 0.05 * (Math.max(...ys) - Math.min(...ys) || Math.abs(ys[0] ?? 1));
  const own = fitQuality(pts, modelFn(model, params)).sse;
  const bestSse = fitQuality(pts, best.f).sse;
  return own <= (opts.factor ?? 1.5) * bestSse + pts.length * slack * slack;
}

/** Linearisieren: neue x-Werte (x², 1/x, √x) bzw. neue y-Werte (ln y), damit eine Gerade entsteht */
export type Linearize = "x2" | "1/x" | "sqrtx" | "lny";
export function linearize(pts: readonly Pt2[], how: Linearize): Pt2[] {
  return pts.map(([x, y]) => (how === "x2" ? [x * x, y] : how === "1/x" ? [1 / x, y] : how === "sqrtx" ? [Math.sqrt(x), y] : [x, Math.log(y)]) as Pt2);
}

/**
 * Messreihe mit Streuung erzeugen (für Generatoren): Werte des Modells an xs, dazu relatives Rauschen `noise` (z. B. 0,03 = 3 %),
 * gerundet auf `digits` Nachkommastellen. rng liefert Zufallszahlen in [0, 1).
 */
export function noisySeries(model: FitModel, params: readonly number[], xs: readonly number[], rng: () => number, noise = 0.03, digits = 2): Pt2[] {
  const f = modelFn(model, params);
  // Box-Muller für normalverteilte Abweichungen
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  const k = 10 ** digits;
  return xs.map((x) => [x, Math.round(f(x) * (1 + noise * gauss()) * k) / k] as Pt2);
}
