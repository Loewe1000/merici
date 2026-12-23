// Modellkurven für Auswertungen mit `modell: "kurve"` (AuswertungDef.kurve): exponentiell, cos² und Resonanz. Reine Rechnung; Punkte in SI.
import { fitModel, fitQuality, type Fit, type FitModel } from "@schule/luecken/src/content/fit";

type Punkte = readonly (readonly [number, number])[];
const fit = (model: FitModel, punkte: Punkte, params: number[], f: (x: number) => number): Fit => {
  const g = fitQuality(punkte, f);
  return { model, params, f, r2: g.r2, rmse: g.rmse };
};

/** y = a · e^(b·x), params [a, b]; null, wenn ein y nicht positiv ist oder alle x gleich sind */
export function exponentialKurve(punkte: Punkte): Fit | null {
  if (new Set(punkte.map((p) => p[0])).size < 2) return null;
  return fitModel("exponentiell", punkte);
}

/** y = A · cos²(x − x0) + B mit x in Grad, params [A, x0 in Grad, B]; A ≥ 0. null, wenn die Winkel dafür nicht reichen */
export function cosQuadratKurve(punkte: Punkte): Fit | null {
  if (punkte.length < 3) return null;
  // cos²(t) = (1 + cos(2t)) / 2: linear in c0 + c1 · cos(2x) + c2 · sin(2x)
  const zeilen = punkte.map(([x, y]) => [[1, Math.cos((2 * x * Math.PI) / 180), Math.sin((2 * x * Math.PI) / 180)], y] as const);
  const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => zeilen.reduce((s, [b]) => s + b[i]! * b[j]!, 0)));
  const v = [0, 1, 2].map((i) => zeilen.reduce((s, [b, y]) => s + b[i]! * y, 0));
  const det = (q: number[][]) => q[0]![0]! * (q[1]![1]! * q[2]![2]! - q[1]![2]! * q[2]![1]!) - q[0]![1]! * (q[1]![0]! * q[2]![2]! - q[1]![2]! * q[2]![0]!) + q[0]![2]! * (q[1]![0]! * q[2]![1]! - q[1]![1]! * q[2]![0]!);
  const d = det(m);
  if (Math.abs(d) < 1e-6) return null;
  const [c0, c1, c2] = [0, 1, 2].map((k) => det(m.map((z, i) => z.map((w, j) => (j === k ? v[i]! : w)))) / d) as [number, number, number];
  const A = 2 * Math.hypot(c1, c2), x0 = (((Math.atan2(c2, c1) * 90) / Math.PI) + 180) % 180, B = c0 - A / 2;
  return fit("parabel", punkte, [A, x0, B], (x) => A * Math.cos(((x - x0) * Math.PI) / 180) ** 2 + B);
}

/** Resonanzkurve y = a / √((f0² − f²)² + (g·f)²), params [a, f0, g] (g = δ/π mit der Abklingkonstante δ). Mindestens vier Frequenzen */
export function resonanzKurve(punkte: Punkte): Fit | null {
  const fs = [...new Set(punkte.map((p) => p[0]))].sort((a, b) => a - b);
  if (fs.length < 4 || fs[0]! < 0) return null;
  const form = (f0: number, g: number) => (f: number) => 1 / Math.sqrt((f0 * f0 - f * f) ** 2 + (g * f) ** 2);
  const guete = (f0: number, g: number) => {
    const h = form(f0, g);
    const a = punkte.reduce((s, [x, y]) => s + h(x) * y, 0) / punkte.reduce((s, [x]) => s + h(x) ** 2, 0);
    return { a, sse: punkte.reduce((s, [x, y]) => s + (y - a * h(x)) ** 2, 0) };
  };
  // grobes Raster, dann die Schrittweiten um den besten Punkt halbieren
  const breite = fs[fs.length - 1]! - fs[0]!;
  let best = { f0: fs[0]!, g: breite / 10, a: 0, sse: Infinity };
  const probiere = (f0: number, g: number) => { if (f0 > 0 && g > 0) { const q = guete(f0, g); if (q.sse < best.sse) best = { f0, g, ...q }; } };
  for (let i = 0; i <= 80; i++) for (let j = 1; j <= 40; j++) probiere(fs[0]! - breite * 0.2 + (breite * 1.4 * i) / 80, (breite * j) / 40);
  let df = breite / 80, dg = breite / 40;
  for (let n = 0; n < 24; n++) {
    const mitte = { ...best };
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) probiere(mitte.f0 + i * df, mitte.g + j * dg);
    df /= 1.6; dg /= 1.6;
  }
  const h = form(best.f0, best.g), a = best.a;
  return fit("parabel", punkte, [a, best.f0, best.g], (x) => a * h(x));
}
