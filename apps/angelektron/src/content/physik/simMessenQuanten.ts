// Beispiele „sim-messen“ für Quantenobjekte und Atomhülle (Jahrgang 13): Das Kind misst in der Simulation (t: "sim") und rechnet mit den Messwerten weiter.
//  - Fotoeffekt (S6): Grenzspannung der Fotozelle bei drei Linien ablesen, Photonenenergie und Austrittsarbeit berechnen.
//  - Franck-Hertz (S7): Spannungen der ersten drei Maxima bei Quecksilber ablesen, Anregungsenergie und Wellenlänge berechnen.
//  - Linienspektren (S17): Winkel der grünen Quecksilberlinie ablesen, Wellenlänge und Photonenenergie berechnen.
//  - Potenzialtopf (S19): Wellenlänge des Übergangs 2 → 1 bei zwei Breiten ablesen, Übergangsenergie und Grundzustandsenergie berechnen.
//  - Einzelobjekte (S15): Abstand der Maxima bei Elektronen ablesen, de-Broglie-Wellenlänge berechnen, Wirkung des Detektors deuten.
// Die Sollwerte kommen aus dem Physik-Kern der Simulationen (src/sim/<name>/physik.ts), nicht aus Handrechnung.
import type { Content, Rng, Step } from "../types";
import * as FO from "../../sim/fotoeffekt/physik";
import * as FH from "../../sim/franckhertz/physik";
import * as SP from "../../sim/spektrometer/physik";
import * as PT from "../../sim/potenzialtopf/physik";
import * as EO from "../../sim/einzelobjekte/physik";
import { C_LICHT, E_LADUNG, H_PLANCK } from "../../sim/kern/welle";
import { groesseMath } from "./formelLatex";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");
const zahl = (v: number, stellen: number) => Number(v.toFixed(stellen));

/** Fotoeffekt: Cäsium-Kathode, Linien bei 404,7 nm, 435,8 nm und 546,1 nm */
export function simMessenFotoeffekt(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { versuch: 1, filter: 3, kathode: 0, I: 100, Uc: 0 };
  const filter = [1, 2, 3];
  const ug = filter.map((i) => zahl(FO.grenzspannung(FO.normalisiere({ ...FO.START, ...start, filter: i })), 2));
  const nm = filter.map((i) => FO.K.linien[i]!.nm);
  const hfGruen = FO.photonEv(nm[2]!);
  const w = FO.K.kathoden[0]!.W;
  const intro: Content[] = [
    { t: "text", parts: ["Eine Fotozelle mit Cäsium-Kathode wird mit einzelnen Linien einer Quecksilberlampe beleuchtet. Mit einer Gegenspannung bremst du die ausgelösten Elektronen. Die Grenzspannung ist die Gegenspannung, bei der der Fotostrom null wird."] },
    {
      t: "sim", sim: "fotoeffekt", start, gesperrt: ["versuch", "kathode", "I", "ablesefehler"], ansicht: "aufbau", tabelle: true, auswertung: false,
      caption: "Wähle den Filter und erhöhe die Gegenspannung, bis der Strommesser 0 anzeigt. Die Grenzspannung ist dann der Wert am Spannungsmesser.",
    },
  ];
  const steps: Step[] = [
    {
      instruction: "Miss die Grenzspannung $U_{\\mathrm{G}}$ für drei Linien. Gib sie in Volt an.",
      content: filter.map((_, k): Content => ({ t: "text", parts: [`Bei $\\lambda = ${de(nm[k]!, 1)}\\,\\mathsf{nm}$ ist $U_{\\mathrm{G}} =$ `, { gap: "number", answer: ug[k]!, decimal: true, unit: "V", tolerance: 0.04 }] })),
      hint: "Stelle den Filter ein und erhöhe die Gegenspannung in kleinen Schritten, bis der Strommesser 0 zeigt. Je kleiner die Wellenlänge, desto größer ist die Grenzspannung.",
      explanation: nm.map((n, k) => `Bei ${de(n, 1)} nm ist $U_{\\mathrm{G}}$ etwa ${de(ug[k]!, 2)} V.`).join(" "),
    },
    {
      instruction: "Berechne die Energie eines Photons der grünen Linie ($546{,}1\\,\\mathsf{nm}$) in Elektronenvolt. Es gilt $f = \\frac{c}{\\lambda}$ und $E = h \\cdot f$.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(hfGruen, 2), unit: "eV", unitMode: "any", relTolerance: 0.03, label: "$E =$", units: ["eV", "J", "V", "Hz"] } }],
      hint: "Rechne zuerst die Frequenz aus. Mit $1\\,\\mathsf{eV} = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$ kommst du von Joule zu Elektronenvolt.",
      explanation: `$f = \\frac{c}{\\lambda} = ${de((C_LICHT / (nm[2]! * 1e-9)) / 1e12, 0)}\\,\\mathsf{THz}$ und $E = h \\cdot f$ ergibt ${groesseMath(de(hfGruen, 2), "eV", "E")}.`,
    },
    {
      instruction: "Berechne die Austrittsarbeit $W_{\\mathrm{A}}$ von Cäsium aus der grünen Linie. Es gilt $e \\cdot U_{\\mathrm{G}} = h \\cdot f - W_{\\mathrm{A}}$.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(w, 2), unit: "eV", unitMode: "any", relTolerance: 0.05, label: "$W_{\\mathrm{A}} =$", units: ["eV", "J", "V", "Hz"] } }],
      hint: "Die Energie $e \\cdot U_{\\mathrm{G}}$ ist in Elektronenvolt einfach der Zahlenwert der Grenzspannung in Volt. Ziehe sie von der Photonenenergie ab.",
      explanation: `$W_{\\mathrm{A}} = h \\cdot f - e \\cdot U_{\\mathrm{G}} = ${de(hfGruen, 2)}\\,\\mathsf{eV} - ${de(ug[2]!, 2)}\\,\\mathsf{eV}$ ergibt etwa ${groesseMath(de(w, 2), "eV")}.`,
    },
  ];
  return { intro, steps };
}

/** Franck-Hertz: Quecksilber bei 180 °C, die ersten drei Maxima */
export function simMessenFranckHertz(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { gas: 1, U1h: 0, U2h: 1.5, T: 180 };
  const z0 = FH.normalisiere({ ...FH.START, ...start });
  const m = FH.maxima(z0).slice(0, 3).map((v) => zahl(v, 1));
  const dU = (m[2]! - m[0]!) / 2;
  const lamNm = (H_PLANCK * C_LICHT) / (dU * E_LADUNG) * 1e9;
  const intro: Content[] = [
    { t: "text", parts: ["Im Franck-Hertz-Versuch beschleunigen Elektronen durch Quecksilberdampf. Der Strom am Auffänger hat Maxima, wenn die Elektronen ihre Energie in Portionen an die Atome abgeben. Der Ofen hat $180\\,°\\mathsf{C}$."] },
    {
      t: "sim", sim: "franck-hertz", start, gesperrt: ["gas", "U2h", "T", "ablesefehler"], ansicht: "aufbau", tabelle: true, auswertung: false,
      caption: "Erhöhe die Beschleunigungsspannung $U_{1}$ und beobachte die Kennlinie. Stelle $U_{1}$ auf die Spitzen der Kurve und lies die Spannung ab.",
    },
  ];
  const steps: Step[] = [
    {
      instruction: "Lies die Beschleunigungsspannung $U_{1}$ der ersten drei Maxima der Kennlinie ab. Gib sie in Volt an.",
      content: m.map((v, k): Content => ({ t: "text", parts: [`Maximum ${k + 1}: $U_{1} =$ `, { gap: "number", answer: v, decimal: true, unit: "V", tolerance: 0.4 }] })),
      hint: "Fahre die Spannung durch und achte auf die höchsten Stellen der Kurve. Stelle $U_{1}$ mit den Tasten „+“ und „−“ nach, bis der Strom am größten ist.",
      explanation: `Die Maxima liegen bei etwa ${m.map((v) => de(v, 1) + " V").join(", ")}.`,
    },
    {
      instruction: "Berechne aus dem Abstand der Maxima die Anregungsenergie $E_{\\mathrm{a}}$ der Quecksilberatome. Gib sie in Elektronenvolt an.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(dU, 1), unit: "eV", unitMode: "any", relTolerance: 0.06, label: "$E_{\\mathrm{a}} =$", units: ["eV", "J", "V", "nm"] } }],
      hint: "Der Abstand zweier benachbarter Maxima ist $\\Delta U$. Vom ersten zum dritten Maximum sind es zwei Abstände.",
      explanation: `$\\Delta U = \\frac{${de(m[2]!, 1)}\\,\\mathsf{V} - ${de(m[0]!, 1)}\\,\\mathsf{V}}{2} \\approx ${de(dU, 1)}\\,\\mathsf{V}$, also ist $E_{\\mathrm{a}} = e \\cdot \\Delta U \\approx ${de(dU, 1)}\\,\\mathsf{eV}$.`,
    },
    {
      instruction: "Die angeregten Atome fallen in den Grundzustand zurück und senden ein Photon mit der Energie $E_{\\mathrm{a}}$ aus. Berechne die Wellenlänge des Lichts.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(lamNm, 0), unit: "nm", unitMode: "any", relTolerance: 0.06, label: "$\\lambda =$", units: ["nm", "µm", "m", "eV"] } }],
      hint: "Es gilt $E_{\\mathrm{a}} = \\frac{h \\cdot c}{\\lambda}$. Rechne die Energie in Joule um: $1\\,\\mathsf{eV} = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$.",
      explanation: `$\\lambda = \\frac{h \\cdot c}{E_{\\mathrm{a}}}$ ergibt etwa ${groesseMath(de(lamNm, 0), "nm")}. Das ist ultraviolettes Licht, das man nicht sieht.`,
    },
  ];
  return { intro, steps };
}

/** Spektrometer: Quecksilberlampe, 600 Linien je mm, grüne Linie */
export function simMessenSpektrometer(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { lampe: 3, gitter: 600, winkel: 0, fein: 0, dampf: false };
  const z0 = SP.normalisiere({ ...SP.START, ...start });
  const gruen = SP.sichtLinien(z0, 1).find((l) => Math.abs(l.nm - 546.1) < 0.5)!;
  const alphaGrad = zahl(gruen.winkel, 1);
  const lamNm = SP.wellenlaengeAusWinkel(z0, gruen.winkel, 1);
  const ev = SP.energieEv(gruen.nm);
  const intro: Content[] = [
    { t: "text", parts: ["Mit einem Gitterspektrometer misst du die Wellenlänge der Linien einer Quecksilberlampe. Das Gitter hat 600 Linien je Millimeter, also eine Gitterkonstante von $g = 1{,}667\\,\\mathsf{\\mu m}$."] },
    {
      t: "sim", sim: "spektrometer", start, gesperrt: ["lampe", "gitter", "dampf", "ablesefehler"], ansicht: "aufbau", tabelle: true, auswertung: false,
      caption: "Drehe das Fernrohr mit der groben Einstellung in die Nähe der Linie und stelle sie mit dem Feintrieb auf das Fadenkreuz. Die grüne Linie ist die hellste Linie in der 1. Ordnung.",
    },
  ];
  const steps: Step[] = [
    {
      instruction: "Miss den Winkel $\\alpha$ der grünen Linie in der 1. Ordnung. Gib ihn in Grad an.",
      content: [{ t: "text", parts: ["$\\alpha =$ ", { gap: "number", answer: alphaGrad, decimal: true, unit: "°", tolerance: 0.2 }] }],
      hint: "Die grüne Linie liegt zwischen der blauen und der gelben. Stelle das Fadenkreuz genau auf die Mitte der Linie.",
      explanation: `Die grüne Linie steht bei etwa ${de(alphaGrad, 1)}°.`,
    },
    {
      instruction: "Berechne die Wellenlänge der grünen Linie mit $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(lamNm, 0), unit: "nm", unitMode: "any", relTolerance: 0.02, label: "$\\lambda =$", units: ["nm", "µm", "m", "eV"] } }],
      hint: "Für die 1. Ordnung ist $k = 1$. Rechne $\\sin(\\alpha)$ aus und multipliziere mit der Gitterkonstanten.",
      explanation: `$\\lambda = g \\cdot \\sin(${de(alphaGrad, 1)}^{\\circ}) \\approx ${groesseMath(de(lamNm, 0), "nm").slice(1, -1)}$.`,
    },
    {
      instruction: "Berechne die Energie eines Photons dieser Linie in Elektronenvolt.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(ev, 2), unit: "eV", unitMode: "any", relTolerance: 0.03, label: "$E =$", units: ["eV", "J", "nm", "Hz"] } }],
      hint: "Es gilt $E = \\frac{h \\cdot c}{\\lambda}$. Rechne in Elektronenvolt um mit $1\\,\\mathsf{eV} = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$.",
      explanation: `$E = \\frac{h \\cdot c}{\\lambda}$ ergibt ${groesseMath(de(ev, 2), "eV", "E")}.`,
    },
  ];
  return { intro, steps };
}

/** Potenzialtopf: Übergang 2 → 1 bei zwei Breiten */
export function simMessenPotenzialtopf(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { versuch: 0, L: 0.6e-9, n: 2, von: 2, nach: 1 };
  const breiten = [0.6e-9, 0.9e-9];
  const lam = breiten.map((L) => PT.lambdaAblesen(PT.normalisiere({ ...PT.START, ...start, L }))!);
  const dEeV = PT.photonEnergie(2, 1, breiten[1]!) / E_LADUNG;
  const e1 = PT.energieEv(1, breiten[1]!);
  const intro: Content[] = [
    { t: "text", parts: ["Ein Elektron ist in einem eindimensionalen Potenzialtopf eingesperrt. Springt es vom Niveau 2 auf das Niveau 1, sendet es ein Photon aus. Du untersuchst, wie die Wellenlänge des Photons von der Breite des Topfes abhängt."] },
    {
      t: "sim", sim: "potenzialtopf", start, gesperrt: ["versuch", "n", "von", "nach"], ansicht: "topf", tabelle: true, auswertung: false,
      caption: "Stelle die Breite $L$ des Topfes ein. Der Übergang von Niveau 2 nach Niveau 1 ist gewählt; die Wellenlänge des Photons steht unter dem Topf.",
    },
  ];
  const steps: Step[] = [
    {
      instruction: "Lies die Wellenlänge des Photons beim Übergang 2 nach 1 für zwei Breiten ab. Gib sie in Nanometern an.",
      content: breiten.map((L, k): Content => ({ t: "text", parts: [`Bei $L = ${de(L * 1e9, 1)}\\,\\mathsf{nm}$ ist $\\lambda =$ `, { gap: "number", answer: lam[k]!, decimal: true, unit: "nm", tolerance: Math.max(2, lam[k]! * 0.01) }] })),
      hint: "Stelle die Breite mit dem Regler oder durch Eintippen ein. Die Wellenlänge steht im Text unter dem Topf.",
      explanation: breiten.map((L, k) => `Bei ${de(L * 1e9, 1)} nm ist $\\lambda$ etwa ${de(lam[k]!, 1)} nm.`).join(" ") + " Der breitere Topf hat dichter liegende Niveaus, das Photon hat weniger Energie und eine größere Wellenlänge.",
    },
    {
      instruction: "Berechne die Energie des Photons bei $L = 0{,}9\\,\\mathsf{nm}$ in Elektronenvolt.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(dEeV, 2), unit: "eV", unitMode: "any", relTolerance: 0.03, label: "$\\Delta E =$", units: ["eV", "J", "nm", "Hz"] } }],
      hint: "Es gilt $\\Delta E = \\frac{h \\cdot c}{\\lambda}$. Rechne von Joule in Elektronenvolt um.",
      explanation: `$\\Delta E = \\frac{h \\cdot c}{\\lambda}$ ergibt ${groesseMath(de(dEeV, 2), "eV", "\\Delta E")}.`,
    },
    {
      instruction: "Für die Niveaus gilt $E_{n} = n^{2} \\cdot E_{1}$. Berechne aus $\\Delta E = E_{2} - E_{1}$ die Energie $E_{1}$ des Grundzustands.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(e1, 3), unit: "eV", unitMode: "any", relTolerance: 0.04, label: "$E_{1} =$", units: ["eV", "J", "nm", "Hz"] } }],
      hint: "Es ist $E_{2} = 4 \\cdot E_{1}$, also $\\Delta E = 3 \\cdot E_{1}$.",
      explanation: `$E_{1} = \\frac{\\Delta E}{3} \\approx ${groesseMath(de(e1, 3), "eV").slice(1, -1)}$. Die Formel $E_{1} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}}$ liefert denselben Wert.`,
    },
  ];
  return { intro, steps };
}

/** Einzelobjekte: Elektronen am Doppelspalt */
export function simMessenEinzelobjekte(_rng: Rng): { intro: Content[]; steps: Step[] } {
  const start = { quelle: 1, U: 50, rate: 100, detektor: false, guete: 1, s: 0.3, lauf: 1 };
  const spannungen = [25, 50, 100];
  const d = spannungen.map((U) => zahl(EO.abstandAblesen(EO.normalisiere({ ...EO.START, ...start, U })) * 1e6, 1));
  const lamPm = EO.aufbau(EO.normalisiere({ ...EO.START, ...start, U: 50 })).lam * 1e12;
  const intro: Content[] = [
    { t: "text", parts: ["Einzelne Elektronen fliegen auf einen Doppelspalt mit $g = 0{,}8\\,\\mathsf{\\mu m}$. Der Schirm ist $a = 40\\,\\mathsf{cm}$ entfernt. Jedes Elektron erzeugt genau einen Treffer. Erst viele Treffer ergeben ein Muster."] },
    {
      t: "sim", sim: "einzelobjekte", start, gesperrt: ["quelle", "guete", "lauf"], ansicht: "aufbau", tabelle: true, auswertung: false,
      caption: "Lass mit „+10 000“ viele Treffer entstehen. Lies am Histogramm ab, wie weit benachbarte Maxima auseinanderliegen.",
    },
  ];
  const steps: Step[] = [
    {
      instruction: "Miss den Abstand $d$ benachbarter Maxima bei drei Beschleunigungsspannungen. Gib ihn in Mikrometern an.",
      content: spannungen.map((U, k): Content => ({ t: "text", parts: [`Bei $U = ${U}\\,\\mathsf{V}$ ist $d =$ `, { gap: "number", answer: d[k]!, decimal: true, unit: "µm", tolerance: 4 }] })),
      hint: "Stelle die Spannung ein und lass das Muster entstehen. Lies am Histogramm ab, wo die Maxima liegen. Je größer die Spannung, desto schneller sind die Elektronen.",
      explanation: spannungen.map((U, k) => `Bei ${U} V ist $d$ etwa ${de(d[k]!, 1)} µm.`).join(" "),
    },
    {
      instruction: "Berechne die de-Broglie-Wellenlänge der Elektronen bei $U = 50\\,\\mathsf{V}$ aus $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$. Gib sie in Pikometern an.",
      content: [{ t: "groesse", draw: { gap: "groesse", answer: zahl(lamPm, 0), unit: "pm", unitMode: "any", relTolerance: 0.03, label: "$\\lambda =$", units: ["pm", "nm", "m", "µm"] } }],
      hint: "Die Elektronen haben die Energie $e \\cdot U$. Setze Elektronenmasse, Elementarladung und das plancksche Wirkungsquantum ein.",
      explanation: `$\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$ ergibt ${groesseMath(de(lamPm, 0), "pm", "\\lambda")}. Das passt zu $d = \\frac{\\lambda \\cdot a}{g}$.`,
    },
    {
      instruction: "Schalte den Welcher-Weg-Detektor ein und lass das Muster neu entstehen. Was beobachtest du?",
      content: [{ t: "choice", options: ["Die Streifen verschwinden, es entsteht ein breiter Fleck.", "Die Streifen werden schärfer.", "Die Streifen wandern zur Seite.", "Es kommen keine Elektronen mehr am Schirm an."], answer: [0] }],
      hint: "Der Detektor verrät, durch welchen Spalt das Elektron geflogen ist. Was bedeutet das für die Interferenz?",
      explanation: "Wenn der Weg bekannt ist, addieren sich die Wahrscheinlichkeiten der beiden Wege. Es gibt keine Interferenz, also auch keine Streifen. Das ist die Komplementarität von Weginformation und Interferenz.",
    },
  ];
  return { intro, steps };
}
