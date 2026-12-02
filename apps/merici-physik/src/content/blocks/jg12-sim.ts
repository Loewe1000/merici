// „sim-messen“ für Jahrgang 12 mit zufälligen Geräteparametern (Muster: physik/simMessenSchaltung.ts): Das Kind misst in der Simulation (t: "sim") und rechnet
// mit den Messwerten weiter. Die Sollwerte kommen aus dem Physik-Kern der Simulationen (src/sim/<name>/physik.ts); alle Zahlen im Text stammen aus dem
// bereinigten Startzustand (normalisiere), damit Anzeige und Musterlösung übereinstimmen.
import type { Content, Rng, Step } from "../types";
import * as RC from "../../sim/rc/physik";
import * as KO from "../../sim/kondensator/physik";
import * as IN from "../../sim/induktion/physik";
import { groesseMath } from "../physik/formelLatex";
import { pick, type Gen } from "./jg12-kit";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");
const zahl = (v: number, stellen: number) => Number(v.toFixed(stellen));

/** RC-Kreis: Entladen eines Kondensators, Anfangsstrom, Zeitkonstante, Halbwertszeit und Ladung */
export const simRc: Gen = (rng: Rng) => {
  const z = RC.normalisiere({ R: pick(rng, [5e3, 1e4, 2e4, 3e4]), C: pick(rng, [5e-5, 1e-4, 2e-4, 3e-4]), U0: pick(rng, [3, 6, 9, 12]), entladen: true, tempo: 1 });
  const I0 = RC.strom0(z) * 1000;
  const tau = RC.tau(z);
  const th = RC.halbwert(z);
  const Q = RC.ladung(z) * 1000;
  const Rk = z.R / 1000, Cu = z.C * 1e6;
  const start = { R: z.R, C: z.C, U0: z.U0, entladen: true, tempo: 1 };
  const intro: Content[] = [
    { t: "text", parts: [`Ein Kondensator mit ${groesseMath(de(Cu, 0), "µF", "C")} ist auf ${groesseMath(de(z.U0, 0), "V", "U")} geladen und entlädt sich über einen Widerstand von ${groesseMath(de(Rk, 0), "kΩ", "R")}. Starte den Ablauf und schau dir die Kurven an.`] },
    { t: "sim", sim: "rc-kreis", start, gesperrt: ["U0", "entladen"], ansicht: "schaltung", tabelle: false, auswertung: false, caption: "Mit „Halbwertszeit markieren“ siehst du, wann der Strom auf die Hälfte gesunken ist." },
  ];
  const steps: Step[] = [
    {
      instruction: "Lies den Strom ganz am Anfang des Entladens in der Simulation ab. Wie groß ist er?",
      keyInstruction: "Wie groß ist der Strom ganz am Anfang des Entladens? Lies ihn in der Simulation ab.",
      content: [{ t: "text", parts: ["$I_{0} =$ ", { gap: "number", answer: zahl(I0, 2), decimal: true, unit: "mA", relTolerance: 0.03 }] }],
      hint: `Am Anfang liegt die Spannung des Kondensators ${de(z.U0, 0)} V ganz am Widerstand.`,
      explanation: `$I_{0} = \\frac{U}{R} = \\frac{${de(z.U0, 0)}\\,\\mathsf{V}}{${de(Rk, 0)}\\,\\mathsf{k\\Omega}}$ ergibt ${groesseMath(de(I0, 2), "mA", "I_0")}.`,
    },
    {
      instruction: "Berechne die Zeitkonstante $\\tau$ des Kreises.",
      content: [{ t: "text", parts: ["$\\tau =$ ", { gap: "number", answer: zahl(tau, 2), decimal: true, unit: "s", relTolerance: 0.03 }] }],
      hint: "Welche beiden Bauteile bestimmen, wie lange das Entladen dauert? Rechne in Ohm und Farad.",
      explanation: `$\\tau = R \\cdot C = ${de(Rk, 0)}\\,\\mathsf{k\\Omega} \\cdot ${de(Cu, 0)}\\,\\mathsf{\\mu F}$ ergibt ${groesseMath(de(tau, 2), "s", "\\tau")}.`,
    },
    {
      instruction: "Prüfe die Halbwertszeit mit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$. Nach welcher Zeit ist der Strom auf die Hälfte gesunken?",
      keyInstruction: "Nach welcher Zeit ist der Strom auf die Hälfte gesunken? Lies es am Diagramm ab und prüfe es mit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$.",
      content: [{ t: "text", parts: ["$T_{\\frac{1}{2}} =$ ", { gap: "number", answer: zahl(th, 2), decimal: true, unit: "s", relTolerance: 0.06 }] }],
      hint: "Suche auf der Kurve $I(t)$ die Höhe der Hälfte von $I_{0}$ und lies darunter die Zeit ab.",
      explanation: `$T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$ ergibt ${groesseMath(de(th, 2), "s")}.`,
    },
    {
      instruction: "Die Fläche unter der Kurve $I(t)$ ist die abgeflossene Ladung. Berechne sie: Wie viel Ladung ist insgesamt abgeflossen?",
      keyInstruction: "Wie viel Ladung ist insgesamt vom Kondensator abgeflossen? Die Fläche unter der Kurve $I(t)$ ist diese Ladung. Berechne sie.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(Q, 2), unit: "mC", unitMode: "any", relTolerance: 0.03, label: "$Q =$", units: ["mC", "C", "µC", "mA"] } }],
      hint: "Wie viel Ladung gehört zu dieser Spannung bei dieser Kapazität? Rechne in Coulomb.",
      explanation: `$Q = C \\cdot U = ${de(Cu, 0)}\\,\\mathsf{\\mu F} \\cdot ${de(z.U0, 0)}\\,\\mathsf{V}$ ergibt ${groesseMath(de(Q, 2), "mC", "Q")}. Die Simulation zeigt dieselbe Zahl als Fläche unter der Kurve.`,
    },
  ];
  return { intro, steps, context: "sim: RC-Kreis" };
};

/** Plattenkondensator an der Quelle: Ladung bei drei Plattenabständen, daraus C */
export const simKondensator: Gen = (rng: Rng) => {
  const Uq = pick(rng, [100, 150, 200, 300]);
  const A = pick(rng, [0.015, 0.025, 0.04]);
  const abstaende = pick(rng, [[2e-3, 4e-3, 8e-3], [3e-3, 6e-3, 9e-3], [2e-3, 5e-3, 10e-3]]);
  const start = { d: abstaende[0]!, A, eps: 1, einschub: 1, Uq, getrennt: false, probe: false };
  const z0 = KO.normalisiere(start);
  const Q = abstaende.map((d) => KO.ablesenQ(KO.normalisiere({ ...start, d }).Q) * 1e9);
  const dMitte = KO.normalisiere({ ...start, d: abstaende[1]! }).d;
  const C = KO.kapazitaet(dMitte, z0.A, 1) * 1e12;
  const intro: Content[] = [
    { t: "text", parts: [`Ein Plattenkondensator ist an eine Quelle mit ${groesseMath(de(z0.Uq, 0), "V", "U")} angeschlossen. Die Platten haben die Fläche ${groesseMath(de(z0.A * 1e4, 0), "cm²", "A")}. Du misst die Ladung auf den Platten, wenn du den Plattenabstand änderst.`] },
    { t: "sim", sim: "kondensator", start, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt", "probe"], ansicht: "aufbau", tabelle: true, auswertung: false, caption: "Stelle den Plattenabstand ein. Die Ladung steht in der Tabelle, wenn du „Messwert übernehmen“ antippst." },
  ];
  const steps: Step[] = [
    {
      instruction: "Miss die Ladung $Q$ auf den Platten bei drei Plattenabständen. Gib sie in Nanocoulomb an.",
      content: abstaende.map((d, i): Content => ({ t: "text", parts: [`Bei $d = ${de(KO.normalisiere({ ...start, d }).d * 1000, 1).replace(",0", "")}\\,\\mathsf{mm}$ ist $Q =$ `, { gap: "number", answer: zahl(Q[i]!, 2), decimal: true, unit: "nC", tolerance: Math.max(0.3, Q[i]! * 0.03) }] })),
      hint: "Die Quelle ist angeschlossen und hält die Spannung fest. Ändere den Abstand und übernimm den Messwert. Was fällt dir an der Ladung auf, wenn der Abstand größer wird?",
      explanation: abstaende.map((d, i) => `Bei ${de(d * 1000, 0)} mm ist $Q$ etwa ${de(Q[i]!, 1)} nC.`).join(" ") + " Ein größerer Abstand verkleinert die Ladung im gleichen Verhältnis.",
    },
    {
      instruction: `Berechne die Kapazität $C$ des Kondensators bei $d = ${de(dMitte * 1000, 1).replace(",0", "")}\\,\\mathsf{mm}$ aus der Ladung und der Spannung.`,
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(C, 1), unit: "pF", unitMode: "any", relTolerance: 0.05, label: "$C =$", units: ["pF", "nF", "µF", "nC"] } }],
      hint: "Wie viel Ladung kommt auf jedes Volt? Nimm $Q$ aus deiner Messung bei diesem Abstand und rechne in Coulomb um.",
      explanation: `$C = \\frac{Q}{U} = \\frac{${de(Q[1]!, 1)}\\,\\mathsf{nC}}{${de(z0.Uq, 0)}\\,\\mathsf{V}}$ ergibt ${groesseMath(de(C, 1), "pF", "C")}. Probe mit der Formel: $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$.`,
    },
  ];
  return { intro, steps, context: "sim: Plattenkondensator" };
};

/** Induktion: Leiterschleife wird in ein Magnetfeld gezogen, zwei Messungen, dann Vorhersage */
export const simInduktion: Gen = (rng: Rng) => {
  const B = pick(rng, [0.2, 0.3, 0.4, 0.5]), N = pick(rng, [2, 4, 8]);
  const [v1, v2, v3] = pick(rng, [[0.03, 0.06, 0.08], [0.05, 0.1, 0.07], [0.02, 0.04, 0.09], [0.04, 0.08, 0.06]]) as [number, number, number];
  const start = { versuch: 0, magnet: 0, B, N, v: v1 };
  const z0 = IN.normalisiere(start);
  const U = [v1, v2].map((v) => IN.ablesen(IN.plateauSpannung(IN.normalisiere({ ...start, v }))) * 1000);
  const U3 = IN.plateauSpannung(IN.normalisiere({ ...start, v: v3 })) * 1000;
  const intro: Content[] = [
    { t: "text", parts: [`Eine Leiterschleife mit ${z0.N} Windungen und der Breite ${groesseMath("4,0", "cm", "b")} wird mit gleichbleibender Geschwindigkeit in ein Magnetfeld mit ${groesseMath(de(z0.B, 2), "T", "B")} gezogen. Beobachte, wann eine Spannung entsteht.`] },
    { t: "sim", sim: "induktion", start, gesperrt: ["versuch", "magnet", "B", "N"], ansicht: "aufbau", tabelle: false, auswertung: false, caption: "Mit „Steigung als Tangente zeigen“ siehst du, wie die Steigung von $\\Phi(t)$ mit der Spannung zusammenhängt." },
  ];
  const steps: Step[] = [
    {
      instruction: "Lies im Diagramm den Betrag der Induktionsspannung beim Eintauchen der Schleife ab, bei zwei Geschwindigkeiten. Gib ihn in Millivolt an.",
      content: [v1, v2].map((v, i): Content => ({ t: "text", parts: [`Bei $v = ${de(v * 100, 0)}\\,\\mathsf{\\frac{cm}{s}}$ ist $\\left|U_{\\mathrm{ind}}\\right| =$ `, { gap: "number", answer: zahl(U[i]!, 2), decimal: true, unit: "mV", relTolerance: 0.04 }] })),
      hint: "Stelle die Geschwindigkeit ein und lies die Spannung im unteren Diagramm ab, während die Schleife ins Feld fährt. Dann ist die Kurve waagerecht.",
      explanation: [v1, v2].map((v, i) => `Bei ${de(v * 100, 0)} cm/s ist $\\left|U_{\\mathrm{ind}}\\right|$ etwa ${de(U[i]!, 1)} mV.`).join(" ") + " Die Spannung ist proportional zur Geschwindigkeit.",
    },
    {
      instruction: `Sage die Spannung bei $v = ${de(v3 * 100, 0)}\\,\\mathsf{\\frac{cm}{s}}$ voraus. Beim Eintauchen gilt $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$.`,
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(U3, 2), unit: "mV", unitMode: "any", relTolerance: 0.03, label: "$\\left|U_{\\mathrm{ind}}\\right| =$", units: ["mV", "V", "µV", "T"] } }],
      hint: `Rechne alle Größen in Grundeinheiten: $b = 0{,}040\\,\\mathsf{m}$ und $v = ${de(v3, 2)}\\,\\mathsf{\\frac{m}{s}}$. Das Ergebnis kommt in Volt heraus.`,
      explanation: `$\\left|U_{\\mathrm{ind}}\\right| = ${z0.N} \\cdot ${de(z0.B, 2)}\\,\\mathsf{T} \\cdot 0{,}040\\,\\mathsf{m} \\cdot ${de(v3, 2)}\\,\\mathsf{\\frac{m}{s}}$ ergibt ${groesseMath(de(U3, 2), "mV")}. Stelle die Geschwindigkeit ein und prüfe es.`,
    },
  ];
  return { intro, steps, context: "sim: Induktion" };
};
