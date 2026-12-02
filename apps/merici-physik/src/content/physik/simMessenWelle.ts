// Beispiele „sim-messen“ für die Wellenoptik der Oberstufe: Das Kind misst in der Simulation (t: "sim") und rechnet mit den Messwerten weiter.
//  - Interferenz (S3): Abstände der Maxima am Doppelspalt ablesen, daraus die Wellenlänge von Laser X bestimmen.
//  - Elektronenbeugung (S2): Durchmesser des inneren Rings bei drei Spannungen messen, λ nach de Broglie berechnen, daraus den Netzebenenabstand.
// Die Sollwerte kommen aus dem Physik-Kern der Simulationen (src/sim/interferenz/physik.ts, src/sim/beugung/physik.ts), nicht aus Handrechnung:
// Was das Kind in der Simulation abliest (auf 0,5 mm bzw. 0,1 mm gerundet), stimmt mit der Musterlösung bis auf die Ablesetoleranz überein.
import type { Content, Rng, Step } from "../types";
import { abstandAblesen, hauptmaximumLage, normalisiere as interferenzNorm, START as INTERFERENZ_START } from "../../sim/interferenz/physik";
import { LASER_X } from "../../sim/interferenz/kurs";
import { K as BK, normalisiere as beugungNorm, ringDurchmesser, START as BEUGUNG_START, wellenlaenge } from "../../sim/beugung/physik";
import { groesseMath } from "./formelLatex";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

/** Interferenz: Laser X am Doppelspalt (g = 0,25 mm, b = 0,10 mm), Schirm 5,0 m entfernt */
export function simMessenInterferenz(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { licht: 4, lambdaX: LASER_X, blende: 0, N: 2, b: 100e-6, a: 5, s: 0 };
  const z0 = interferenzNorm({ ...INTERFERENZ_START, ...start });
  const ordnungen = [1, 2, 3];
  // abgelesener Abstand d_k in mm (auf 0,5 mm gerundet, wie das Messwerkzeug)
  const d = ordnungen.map((k) => Number((abstandAblesen(z0, hauptmaximumLage(z0, k)!) * 1000).toFixed(1)));
  const lamNm = LASER_X * 1e9;
  const intro: Content[] = [
    { t: "text", parts: [`Ein Laser X mit unbekannter Wellenlänge leuchtet auf einen Doppelspalt mit dem Spaltabstand ${groesseMath("0,25", "mm", "g")}. Der Schirm ist ${groesseMath("5,0", "m", "a")} von der Blende entfernt. Aus den Abständen der hellen Streifen kannst du die Wellenlänge bestimmen.`] },
    {
      t: "sim", sim: "interferenz", start, gesperrt: ["licht", "blende", "N", "b", "a"], ansicht: "messblick", tabelle: true, auswertung: false,
      caption: "Setze den Messpunkt auf ein Maximum (antippen oder die Tasten „Maximum“ nutzen) und lies den Abstand $s$ von der Mitte ab.",
    },
  ];
  const steps: Step[] = [];
  steps.push({
    instruction: "Miss in der Simulation den Abstand $d_{k}$ des Maximums der Ordnung $k$ von der Mitte. Gib ihn in Millimetern an.",
    content: ordnungen.map((k, i): Content => ({ t: "text", parts: [`Für $k = ${k}$ ist $d_{${k}} =$ `, { gap: "number", answer: d[i]!, decimal: true, unit: "mm", tolerance: 0.6 }] })),
    hint: "Das Maximum in der Mitte hat die Ordnung 0. Zähle die hellen Streifen von der Mitte aus nach rechts: Der erste Streifen neben der Mitte hat $k = 1$.",
    explanation: ordnungen.map((k, i) => `Das Maximum der Ordnung ${k} liegt etwa ${de(d[i]!, 1)} mm von der Mitte entfernt.`).join(" "),
  });
  steps.push({
    instruction: "Berechne aus dem Maximum $k = 3$ die Wellenlänge von Laser X. Der Winkel folgt aus $\\tan(\\alpha_{3}) = \\frac{d_{3}}{a}$, für die Maxima gilt $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: Number(lamNm.toFixed(0)), unit: "nm", unitMode: "any", relTolerance: 0.05, label: "$\\lambda =$", units: ["nm", "µm", "m", "mm"] } }],
    hint: "Rechne zuerst $\\tan(\\alpha_{3})$ aus, dann $\\alpha_{3}$ und $\\sin(\\alpha_{3})$. Löse die Gittergleichung nach $\\lambda$ auf.",
    explanation: `$\\tan(\\alpha_{3}) = \\frac{${de(d[2]!, 1)}\\,\\mathsf{mm}}{5000\\,\\mathsf{mm}}$ ergibt $\\sin(\\alpha_{3}) \\approx ${de(d[2]! / 5000, 5).replace(",", "{,}")}$. Damit ist $\\lambda = \\frac{g \\cdot \\sin(\\alpha_{3})}{3} \\approx ${groesseMath(de(lamNm, 0), "nm").slice(1, -1)}$.`,
  });
  return { intro, steps };
}

/** Elektronenbeugung: innerer Ring bei drei Spannungen, λ aus U_A, Netzebenenabstand */
export function simMessenBeugung(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { U: 3000, Bm: 0, D1: 0.03, D2: 0.05, rel: false };
  const spannungen = [3000, 5000, 8000];
  const D = spannungen.map((U) => Number((ringDurchmesser(beugungNorm({ ...BEUGUNG_START, U }), BK.d1) * 1000).toFixed(1)));
  const z5 = beugungNorm({ ...BEUGUNG_START, U: 5000 });
  const lamPm = wellenlaenge(z5) * 1e12;
  // d₁ = 2·L·λ/D mit dem abgelesenen D bei 5 kV (Kleinwinkelnäherung)
  const dPm = (2 * (BK.L * 1000) * lamPm) / D[1]!;
  const intro: Content[] = [
    { t: "text", parts: [`In der Elektronenbeugungsröhre treffen Elektronen auf eine Graphitfolie und erzeugen auf dem Schirm Ringe. Der Abstand zwischen Folie und Schirm ist ${groesseMath("13,5", "cm", "L")}. Der innere Ring gehört zu einem bestimmten Netzebenenabstand $d_{1}$ der Graphitkristalle.`] },
    {
      t: "sim", sim: "elektronenbeugung", start, gesperrt: ["Bm", "rel"], ansicht: "messblick", tabelle: true, auswertung: false,
      caption: "Stelle die Spannung ein und schiebe die Backen des Messschiebers an den inneren Ring. Die Ringe sind unscharf: Miss bis zur Mitte des hellen Rings.",
    },
  ];
  const steps: Step[] = [];
  steps.push({
    instruction: "Miss den Durchmesser $D_{1}$ des inneren Rings bei den drei Spannungen. Gib ihn in Millimetern an.",
    content: spannungen.map((U, i): Content => ({ t: "text", parts: [`Bei $U_{\\mathrm{A}} = ${U / 1000}\\,\\mathsf{kV}$ ist $D_{1} =$ `, { gap: "number", answer: D[i]!, decimal: true, unit: "mm", tolerance: 1.2 }] })),
    hint: "Stelle zuerst die Spannung ein. Dann schiebst du die Backen des Messschiebers für den inneren Ring so, dass sie die Mitte des hellen Rings berühren.",
    explanation: spannungen.map((U, i) => `Bei ${U / 1000} kV ist $D_{1}$ etwa ${de(D[i]!, 1)} mm.`).join(" "),
  });
  steps.push({
    instruction: "Berechne die de-Broglie-Wellenlänge der Elektronen bei $U_{\\mathrm{A}} = 5\\,\\mathsf{kV}$ aus $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{\\mathrm{A}}}}$.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: Number(lamPm.toFixed(1)), unit: "pm", unitMode: "any", relTolerance: 0.03, label: "$\\lambda =$", units: ["pm", "nm", "m"] } }],
    hint: "Die Elektronen haben die Energie $e \\cdot U_{\\mathrm{A}}$. Setze Elektronenmasse, Elementarladung und das plancksche Wirkungsquantum in die Formel ein.",
    explanation: `$\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{\\mathrm{A}}}}$ ergibt ${groesseMath(de(lamPm, 1), "pm", "\\lambda")}.`,
  });
  steps.push({
    instruction: "Berechne aus $D_{1}$ bei $5\\,\\mathsf{kV}$ den Netzebenenabstand $d_{1}$. Für kleine Winkel gilt $D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}$.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: Number(dPm.toFixed(0)), unit: "pm", unitMode: "any", relTolerance: 0.06, label: "$d_{1} =$", units: ["pm", "nm", "m"] } }],
    hint: "Löse die Formel nach $d$ auf. Rechne alle Längen in dieselbe Einheit um.",
    explanation: `$d_{1} = \\frac{2 \\cdot L \\cdot \\lambda}{D_{1}}$ ergibt etwa ${groesseMath(de(dPm, 0), "pm")}. Der Literaturwert für Graphit ist $213\\,\\mathsf{pm}$.`,
  });
  return { intro, steps };
}
