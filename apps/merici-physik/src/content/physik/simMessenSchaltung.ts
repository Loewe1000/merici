// Beispiele „sim-messen“ für die Schaltungs-Simulationen der Oberstufe: Das Kind misst in der Simulation (t: "sim") und rechnet mit den Messwerten weiter.
//  - Schwingkreis (S4): Periodendauer bei drei Kapazitäten ablesen, daraus die Induktivität der Spule bestimmen (Thomson).
//  - Kondensator (S5): Ladung auf den Platten bei drei Plattenabständen ablesen, daraus die Kapazität berechnen.
//  - RC-Kreis (S5): Anfangsstrom, Zeitkonstante, Halbwertszeit und Ladung beim Entladen.
//  - Induktion (S10): Induktionsspannung der Leiterschleife bei zwei Geschwindigkeiten ablesen, danach vorhersagen.
// Die Sollwerte kommen aus dem Physik-Kern der Simulationen (src/sim/<name>/physik.ts), nicht aus Handrechnung.
import type { Content, Rng, Step } from "../types";
import * as SW from "../../sim/schwingkreis/physik";
import * as KO from "../../sim/kondensator/physik";
import * as RC from "../../sim/rc/physik";
import * as IN from "../../sim/induktion/physik";
import { groesseMath } from "./formelLatex";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");
const zahl = (v: number, stellen: number) => Number(v.toFixed(stellen));

/** Schwingkreis: Periodendauer bei drei Kapazitäten (Spule mit 1000 Windungen ohne Kern), daraus L */
export function simMessenSchwingkreis(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { n: 1000, kern: false, R: 0, U0: 6, schwingen: true, betrieb: 0, C: 1e-6, zeitbasis: 2e-4, dehnung: 1000, einzel: false };
  const kapazitaeten = [1e-6, 2e-6, 4e-6];
  const T = kapazitaeten.map((C) => SW.ablesen(SW.periode(SW.normalisiere({ ...start, C }))) * 1000);
  const L = SW.induktivitaet(1000, false);
  const Lmh = L * 1000;
  const intro: Content[] = [
    { t: "text", parts: ["Ein Kondensator und eine Spule bilden einen Schwingkreis. Auf dem Oszilloskop siehst du die Spannung am Kondensator und den Strom. Du bestimmst die Induktivität der Spule aus der Periodendauer. Die Spule hat 1000 Windungen und keinen Eisenkern."] },
    {
      t: "sim", sim: "schwingkreis", start, gesperrt: ["n", "kern", "R", "U0", "betrieb", "schwingen"], ansicht: "schaltung", tabelle: true, auswertung: false,
      caption: "Stelle die Kapazität ein. Eine Periode ist die Zeit, bis die Kurve wieder am gleichen Punkt ankommt. Zähle die Kästchen und rechne mit der Zeitbasis.",
    },
  ];
  const steps: Step[] = [];
  steps.push({
    instruction: "Miss die Periodendauer $T$ des Schwingkreises bei drei Kapazitäten. Gib sie in Millisekunden an.",
    content: kapazitaeten.map((C, i): Content => ({ t: "text", parts: [`Bei $C = ${de(C * 1e6, 0)}\\,\\mathsf{\\mu F}$ ist $T =$ `, { gap: "number", answer: zahl(T[i]!, 3), decimal: true, unit: "ms", tolerance: 0.06 }] })),
    hint: "Stelle die Kapazität ein und suche zwei gleiche Punkte der blauen Kurve, zum Beispiel zwei Höchstwerte. Die Zeit dazwischen ist eine Periode. Mit „Pause“ hältst du die Kurve an.",
    explanation: kapazitaeten.map((C, i) => `Bei ${de(C * 1e6, 0)} µF ist $T$ etwa ${de(T[i]!, 2)} ms.`).join(" "),
  });
  steps.push({
    instruction: "Berechne aus $T$ bei $C = 4\\,\\mathsf{\\mu F}$ die Induktivität $L$ der Spule. Löse die Thomsonsche Gleichung $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ nach $L$ auf.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(Lmh, 2), unit: "mH", unitMode: "any", relTolerance: 0.05, label: "$L =$", units: ["mH", "H", "µH", "µF"] } }],
    hint: "Quadriere die Gleichung: $T^{2} = 4\\pi^{2} \\cdot L \\cdot C$. Dann kannst du nach $L$ umstellen. Rechne $T$ und $C$ vorher in Sekunden und Farad um.",
    explanation: `$L = \\frac{T^{2}}{4\\pi^{2} \\cdot C}$ ergibt ${groesseMath(de(Lmh, 1), "mH", "L")}.`,
  });
  return { intro, steps };
}

/** Plattenkondensator: Ladung bei drei Plattenabständen (U = 200 V), daraus C */
export function simMessenKondensator(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { d: 2e-3, A: 2.5e-2, eps: 1, einschub: 1, Uq: 200, getrennt: false, probe: false };
  const abstaende = [2e-3, 4e-3, 8e-3];
  const Q = abstaende.map((d) => KO.ablesenQ(KO.normalisiere({ ...start, d }).Q) * 1e9);
  const C4 = KO.kapazitaet(4e-3, 2.5e-2, 1) * 1e12;
  const intro: Content[] = [
    { t: "text", parts: [`Ein Plattenkondensator ist an eine Quelle mit ${groesseMath("200", "V", "U")} angeschlossen. Die Platten haben die Fläche ${groesseMath("250", "cm²", "A")}. Du misst die Ladung auf den Platten, wenn du den Plattenabstand änderst.`] },
    {
      t: "sim", sim: "kondensator", start, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt", "probe"], ansicht: "aufbau", tabelle: true, auswertung: false,
      caption: "Stelle den Plattenabstand ein. Die Ladung steht in der Tabelle, wenn du „Messwert übernehmen“ antippst.",
    },
  ];
  const steps: Step[] = [];
  steps.push({
    instruction: "Miss die Ladung $Q$ auf den Platten bei drei Plattenabständen. Gib sie in Nanocoulomb an.",
    content: abstaende.map((d, i): Content => ({ t: "text", parts: [`Bei $d = ${de(d * 1000, 0)}\\,\\mathsf{mm}$ ist $Q =$ `, { gap: "number", answer: zahl(Q[i]!, 2), decimal: true, unit: "nC", tolerance: 0.3 }] })),
    hint: "Die Quelle ist angeschlossen und hält die Spannung fest. Ändere den Abstand und übernimm den Messwert. Was fällt dir an der Ladung auf, wenn der Abstand doppelt so groß wird?",
    explanation: abstaende.map((d, i) => `Bei ${de(d * 1000, 0)} mm ist $Q$ etwa ${de(Q[i]!, 1)} nC.`).join(" ") + " Der doppelte Abstand halbiert die Ladung.",
  });
  steps.push({
    instruction: "Berechne die Kapazität $C$ des Kondensators bei $d = 4\\,\\mathsf{mm}$ aus der Ladung und der Spannung.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(C4, 1), unit: "pF", unitMode: "any", relTolerance: 0.04, label: "$C =$", units: ["pF", "nF", "µF", "nC"] } }],
    hint: "Die Kapazität ist die Ladung je Spannung: $C = \\frac{Q}{U}$. Nimm $Q$ aus deiner Messung bei $4\\,\\mathsf{mm}$ und rechne in Coulomb um.",
    explanation: `$C = \\frac{Q}{U} = \\frac{${de(Q[1]!, 1)}\\,\\mathsf{nC}}{200\\,\\mathsf{V}}$ ergibt ${groesseMath(de(C4, 1), "pF", "C")}. Probe mit der Formel: $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$.`,
  });
  return { intro, steps };
}

/** RC-Kreis: Entladen eines Kondensators mit 100 µF über 10 kΩ */
export function simMessenRc(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { R: 1e4, C: 1e-4, U0: 6, entladen: true, tempo: 1 };
  const z = RC.normalisiere(start);
  const I0 = RC.strom0(z) * 1000;
  const tau = RC.tau(z);
  const th = RC.halbwert(z);
  const Q = RC.ladung(z) * 1000;
  const intro: Content[] = [
    { t: "text", parts: [`Ein Kondensator mit ${groesseMath("100", "µF", "C")} ist auf ${groesseMath("6", "V", "U")} geladen und entlädt sich über einen Widerstand von ${groesseMath("10", "kΩ", "R")}. Starte den Ablauf und schau dir die Kurven an.`] },
    {
      t: "sim", sim: "rc-kreis", start, gesperrt: ["R", "C", "U0", "entladen"], ansicht: "schaltung", tabelle: false, auswertung: false,
      caption: "Mit „Halbwertszeit markieren“ siehst du, wann der Strom auf die Hälfte gesunken ist.",
    },
  ];
  const steps: Step[] = [];
  steps.push({
    instruction: "Wie groß ist der Strom ganz am Anfang des Entladens? Lies ihn in der Simulation ab.",
    content: [{ t: "text", parts: ["$I_{0} =$ ", { gap: "number", answer: zahl(I0, 2), decimal: true, unit: "mA", tolerance: 0.02 }] }],
    hint: "Am Anfang ist die Spannung am Kondensator $6\\,\\mathsf{V}$ und liegt ganz am Widerstand.",
    explanation: `$I_{0} = \\frac{U}{R} = \\frac{6\\,\\mathsf{V}}{10\\,\\mathsf{k\\Omega}}$ ergibt ${groesseMath(de(I0, 1), "mA", "I_0")}.`,
  });
  steps.push({
    instruction: "Berechne die Zeitkonstante $\\tau$ des Kreises.",
    content: [{ t: "text", parts: ["$\\tau =$ ", { gap: "number", answer: zahl(tau, 2), decimal: true, unit: "s", tolerance: 0.05 }] }],
    hint: "Die Zeitkonstante ist das Produkt aus Widerstand und Kapazität. Rechne in Ohm und Farad.",
    explanation: `$\\tau = R \\cdot C = 10\\,\\mathsf{k\\Omega} \\cdot 100\\,\\mathsf{\\mu F}$ ergibt ${groesseMath(de(tau, 1), "s", "\\tau")}.`,
  });
  steps.push({
    instruction: "Nach welcher Zeit ist der Strom auf die Hälfte gesunken? Lies es am Diagramm ab und prüfe es mit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$.",
    content: [{ t: "text", parts: ["$T_{\\frac{1}{2}} =$ ", { gap: "number", answer: zahl(th, 2), decimal: true, unit: "s", tolerance: 0.08 }] }],
    hint: "Suche auf der Kurve $I(t)$ die Höhe der Hälfte von $I_{0}$ und lies darunter die Zeit ab.",
    explanation: `$T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$ ergibt ${groesseMath(de(th, 2), "s")}.`,
  });
  steps.push({
    instruction: "Wie viel Ladung ist insgesamt vom Kondensator abgeflossen? Die Fläche unter der Kurve $I(t)$ ist diese Ladung. Berechne sie.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(Q, 2), unit: "mC", unitMode: "any", relTolerance: 0.03, label: "$Q =$", units: ["mC", "C", "µC", "mA"] } }],
    hint: "Die Ladung, die ein Kondensator speichert, ist $Q = C \\cdot U$.",
    explanation: `$Q = C \\cdot U = 100\\,\\mathsf{\\mu F} \\cdot 6\\,\\mathsf{V}$ ergibt ${groesseMath(de(Q, 1), "mC", "Q")}. Die Simulation zeigt dieselbe Zahl als Fläche unter der Kurve.`,
  });
  return { intro, steps };
}

/** Induktion: Leiterschleife mit 4 Windungen im Feld von 0,4 T */
export function simMessenInduktion(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { versuch: 0, magnet: 0, B: 0.4, N: 4, v: 0.05 };
  const geschw = [0.05, 0.1];
  const U = geschw.map((v) => IN.ablesen(IN.plateauSpannung(IN.normalisiere({ ...start, v }))) * 1000);
  const U8 = IN.plateauSpannung(IN.normalisiere({ ...start, v: 0.08 })) * 1000;
  const intro: Content[] = [
    { t: "text", parts: [`Eine Leiterschleife mit 4 Windungen und der Breite ${groesseMath("4,0", "cm", "b")} wird mit gleichbleibender Geschwindigkeit in ein Magnetfeld mit ${groesseMath("0,40", "T", "B")} gezogen. Beobachte, wann eine Spannung entsteht.`] },
    {
      t: "sim", sim: "induktion", start, gesperrt: ["versuch", "magnet", "B", "N"], ansicht: "aufbau", tabelle: false, auswertung: false,
      caption: "Mit „Steigung als Tangente zeigen“ siehst du, wie die Steigung von $\\Phi(t)$ mit der Spannung zusammenhängt.",
    },
  ];
  const steps: Step[] = [];
  steps.push({
    instruction: "Lies im Diagramm den Betrag der Induktionsspannung beim Eintauchen der Schleife ab, bei zwei Geschwindigkeiten. Gib ihn in Millivolt an.",
    content: geschw.map((v, i): Content => ({ t: "text", parts: [`Bei $v = ${de(v * 100, 0)}\\,\\mathsf{\\frac{cm}{s}}$ ist $\\left|U_{\\mathrm{ind}}\\right| =$ `, { gap: "number", answer: zahl(U[i]!, 2), decimal: true, unit: "mV", tolerance: 0.15 }] })),
    hint: "Stelle die Geschwindigkeit ein und lies die Spannung im unteren Diagramm ab, während die Schleife ins Feld fährt. Dann ist die Kurve waagerecht.",
    explanation: geschw.map((v, i) => `Bei ${de(v * 100, 0)} cm/s ist $\\left|U_{\\mathrm{ind}}\\right|$ etwa ${de(U[i]!, 1)} mV.`).join(" ") + " Doppelte Geschwindigkeit gibt doppelte Spannung.",
  });
  steps.push({
    instruction: "Sage die Spannung bei $v = 8{,}0\\,\\mathsf{\\frac{cm}{s}}$ voraus. Beim Eintauchen gilt $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$.",
    content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(U8, 2), unit: "mV", unitMode: "any", relTolerance: 0.03, label: "$\\left|U_{\\mathrm{ind}}\\right| =$", units: ["mV", "V", "µV", "T"] } }],
    hint: "Rechne alle Größen in Grundeinheiten: $b = 0{,}040\\,\\mathsf{m}$ und $v = 0{,}080\\,\\mathsf{\\frac{m}{s}}$. Das Ergebnis kommt in Volt heraus.",
    explanation: `$\\left|U_{\\mathrm{ind}}\\right| = 4 \\cdot 0{,}40\\,\\mathsf{T} \\cdot 0{,}040\\,\\mathsf{m} \\cdot 0{,}080\\,\\mathsf{\\frac{m}{s}}$ ergibt ${groesseMath(de(U8, 2), "mV")}. Stelle $v = 8\\,\\mathsf{\\frac{cm}{s}}$ ein und prüfe es.`,
  });
  return { intro, steps };
}
