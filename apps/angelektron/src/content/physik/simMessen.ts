// Beispiel „sim-messen“ (Oberstufe, Fadenstrahlrohr): Das Kind misst in der Simulation (t: "sim") den Radius der Elektronenbahn bei drei Spannungen,
// berechnet das Magnetfeld aus dem Strom und bestimmt e/m mit der Messreihen-Auswertung (messreihe.ts: U gegen r², Steigung).
// Die Sollwerte kommen aus dem Physik-Kern der Simulation (src/sim/fadenstrahl/physik.ts), nicht aus Handrechnung: Was das Kind in der Simulation abliest
// (Radius auf den Millimeter gerundet), stimmt mit der Musterlösung bis auf die Ablesetoleranz überein.
// Die Messreihe der Auswertung liegt auf den Leuchtmarken (r = 2 bis 5 cm), wie am echten Gerät, wo man den Strahl auf die Marken legt und U abliest.
import type { Content, Rng, Step } from "../types";
import { K, helmholtzB, normalisiere, radiusAblesen, START } from "../../sim/fadenstrahl/physik";
import { messreihe } from "./messreihe";
import { groesseMath } from "./formelLatex";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");

export interface SimMessenSpec {
  /** Spulenstrom in A (fest, in der Simulation gesperrt) */
  strom: number;
  /** die drei Spannungen, bei denen das Kind den Radius abliest (V) */
  spannungen: [number, number, number];
}

export const SIM_MESSEN_STANDARD: SimMessenSpec = { strom: 1.5, spannungen: [100, 200, 300] };

export function simMessen(spec: SimMessenSpec, rng: Rng): { intro: Content[]; steps: Step[] } {
  const I = spec.strom;
  const B = helmholtzB(I);
  const BmT = B * 1000;
  const start = { heizung: true, U: spec.spannungen[0], I, umgepolt: false, winkel: 90 };

  // Radius, den das Kind in der Simulation abliest (cm, auf 1 mm gerundet)
  const radien = spec.spannungen.map((U) => {
    const r = radiusAblesen(normalisiere({ ...START, ...start, U }));
    if (r === null) throw new Error(`simMessen: bei ${U} V und ${I} A ist kein Kreis abzulesen`);
    return Number((r * 100).toFixed(1));
  });

  const intro: Content[] = [
    { t: "text", parts: [`Im Fadenstrahlrohr laufen Elektronen auf einer Kreisbahn. Aus dem Radius der Bahn kannst du die spezifische Ladung $\\frac{e}{m}$ des Elektrons bestimmen. Der Spulenstrom ist auf ${groesseMath(de(I, 2), "A")} eingestellt und gesperrt.`] },
    {
      t: "sim", sim: "fadenstrahlrohr", start, gesperrt: ["I", "umgepolt", "winkel"], ansicht: "messblick", tabelle: true, auswertung: false,
      caption: "Stelle die Spannung ein. Der Durchmesser des Kreises ist an den Leuchtmarken (4, 6, 8, 10 cm) abzulesen, der Radius ist die Hälfte.",
    },
  ];

  const steps: Step[] = [];
  steps.push({
    instruction: "Miss in der Simulation den Radius $r$ der Bahn bei drei Spannungen. Gib ihn in Zentimetern an.",
    content: spec.spannungen.map((U, i): Content => ({
      t: "text",
      parts: [`Bei $U_{\\mathrm{B}} = ${U}\\,\\mathsf{V}$ ist $r =$ `, { gap: "number", answer: radien[i]!, decimal: true, unit: "cm", tolerance: 0.3 }],
    })),
    hint: "Stelle die Spannung ein und schau auf die Marken. Die Marken zeigen den Durchmesser des Kreises. Wie hängt der Durchmesser mit dem Radius zusammen?",
    explanation: spec.spannungen.map((U, i) => `Bei ${U} V ist $r$ etwa ${de(radien[i]!, 1)} cm.`).join(" "),
  });

  steps.push({
    instruction: "Berechne das Magnetfeld $B$ der Spulen aus dem Strom. Die Spulendaten stehen unter der Simulation.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: Number(BmT.toFixed(3)), unit: "mT", unitMode: "any", relTolerance: 0.03, label: "$B =$", units: ["mT", "T", "A", "V"] } }],
    hint: "Setze Windungszahl, Radius und Strom in die Formel für Helmholtzspulen ein.",
    explanation: `$B = \\left(\\frac{4}{5}\\right)^{\\frac{3}{2}} \\cdot \\frac{\\mu_{0} \\cdot n \\cdot I}{R}$ ergibt ${groesseMath(de(BmT, 3), "mT", "B")}.`,
  });

  // Auswertung: U gegen r² mit den Werten auf den Marken (U = (e/m)·B²·r²/2); Steigung in V/cm² (1 cm² = 10⁻⁴ m²)
  const a = (K.e / K.m) * B * B / 2 * 1e-4;
  const auswertung = messreihe({
    aufgabe: `Eine längere Messreihe vom selben Gerät (Spulenstrom ${groesseMath(de(I, 2), "A")}): Der Strahl liegt nacheinander auf Kreisen verschiedener Radien. Du hast jedes Mal die Spannung $U_{\\mathrm{B}}$ abgelesen. Bestimme daraus die spezifische Ladung $\\frac{e}{m}$. Das Magnetfeld $B$ kennst du aus der zweiten Aufgabe. Rechne die Steigung $a$ in $\\mathsf{\\frac{V}{m^{2}}}$ um: 1 $\\mathsf{cm^{2}}$ sind $10^{-4}\\,\\mathsf{m^{2}}$.`,
    stufe: 2,
    x: { symbol: "r", name: "Radius der Bahn", einheit: "cm" },
    y: { symbol: "U", name: "Anodenspannung", einheit: "V" },
    xs: [2, 2.5, 3, 3.5, 4, 4.5, 5],
    modell: "quadratisch",
    params: [Number(a.toPrecision(5))],
    rauschen: 0.02,
    steigung: { einheit: "V/cm²", units: ["V/cm²", "V/cm", "cm²/V", "V"], symbol: "a" },
    ergebnis: {
      symbol: "\\frac{e}{m}", name: "spezifische Ladung des Elektrons", einheit: "C/kg",
      aus: (steigung) => (2 * steigung * 1e4) / (B * B),
      formel: "$\\frac{e}{m} = \\frac{2 \\cdot a}{B^{2}}$",
    },
    deutung: {
      frage: "Was bedeutet die Steigung der Ausgleichsgeraden von $U_{\\mathrm{B}}$ gegen $r^{2}$?",
      richtig: "Die Steigung ist $\\frac{1}{2} \\cdot \\frac{e}{m} \\cdot B^{2}$: Sie hängt von der spezifischen Ladung und vom Magnetfeld ab.",
      falsch: ["Die Steigung ist die Geschwindigkeit der Elektronen.", "Die Steigung ist der Radius bei einer Spannung von 1 V.", "Die Steigung ist die Stromstärke in den Spulen."],
    },
  }, rng);

  return { intro: [...intro, ...auswertung.intro], steps: [...steps, ...auswertung.steps] };
}
