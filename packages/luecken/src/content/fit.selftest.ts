// Selbsttest der Ausgleichskurven (fit.ts), von selftest.ts aufgerufen: exakte Daten ergeben die Parameter, Handkurven werden
// fair bewertet, Linearisieren macht aus Kurven Geraden.
import { bestModel, fitModel, handFitOk, linearize, noisySeries, type FitModel, type Pt2 } from "./fit";

type Fail = (where: string, message: string) => void;

export function runFitSelftest(fail: Fail): void {
  const near = (a: number | undefined, b: number, tol = 1e-6) => a !== undefined && Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const xs = [1, 2, 3, 4, 5, 6];
  const exact: [FitModel, number[]][] = [
    ["proportional", [2.5]], ["linear", [1.5, -2]], ["quadratisch", [4.9]], ["parabel", [0.5, -1, 3]], ["potenz", [2, 1.5]],
    ["antiproportional", [12]], ["exponentiell", [3, -0.4]], ["wurzel", [7]],
  ];
  for (const [model, params] of exact) {
    const pts = noisySeries(model, params, xs, Math.random, 0, 12);
    const fit = fitModel(model, pts);
    if (!fit || !params.every((p, i) => near(fit.params[i], p, 1e-6)) || !near(fit.r2, 1, 1e-9)) fail("Fit: exakt", `${model}: ${JSON.stringify(fit?.params)} statt ${JSON.stringify(params)}`);
  }

  // feste Zufallsfolge, damit der Test immer gleich läuft
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const v = noisySeries("proportional", [2.4], [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], rng, 0.04);
  const best = fitModel("proportional", v)!;
  if (!near(best.params[0], 2.4, 0.05)) fail("Fit: Streuung", `Steigung ${best.params[0]} statt etwa 2,4`);
  if (!handFitOk("proportional", v, [best.params[0]!])) fail("Fit: Hand", "beste Gerade muss passen");
  if (!handFitOk("proportional", v, [best.params[0]! * 1.03])) fail("Fit: Hand", "3 % daneben ist noch eine gute Ausgleichsgerade");
  if (handFitOk("proportional", v, [best.params[0]! * 1.3])) fail("Fit: Hand", "30 % daneben darf nicht passen");
  if (handFitOk("linear", v, [0, 5])) fail("Fit: Hand", "waagerechte Gerade darf nicht passen");

  // bestes Modell: quadratische Daten werden nicht als linear erkannt
  const q = noisySeries("quadratisch", [4.9], [0.2, 0.4, 0.6, 0.8, 1, 1.2], rng, 0.02, 3);
  if (bestModel(q, ["proportional", "linear", "quadratisch"])?.model !== "quadratisch") fail("Fit: Modell", `quadratische Daten als ${bestModel(q, ["proportional", "linear", "quadratisch"])?.model}`);

  // Linearisieren: s gegen t² ist eine Ursprungsgerade mit Steigung a/2
  const lin = linearize(noisySeries("quadratisch", [4.905], xs, rng, 0, 9), "x2");
  if (!near(fitModel("proportional", lin)?.params[0], 4.905, 1e-6)) fail("Fit: Linearisieren", "s gegen t²");
  const decay: Pt2[] = noisySeries("exponentiell", [80, -0.3], xs, rng, 0, 9);
  const lnFit = fitModel("linear", linearize(decay, "lny"));
  if (!near(lnFit?.params[0], -0.3, 1e-6)) fail("Fit: Linearisieren", "ln(y) gegen t");

  // ungültige Daten
  if (fitModel("exponentiell", [[1, 2], [2, -1]])) fail("Fit: ungültig", "exponentiell mit negativem y");
  if (fitModel("linear", [[1, 2]])) fail("Fit: ungültig", "ein Punkt reicht nicht");
}
