// Zwei Beispiel-Level für den Kurs „Potenzialtopf“ (Plan, Abschnitt S19): ein Zustandslevel (Topfbreite so wählen, dass der Übergang 2 → 1 orangefarbenes Licht
// aussendet) und ein Ergebnislevel (h aus der Messreihe λ gegen L²). Der Selbsttest prüft die Level gegen ihre Musterlösung.
import type { KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
import { photonLambda } from "./physik";

/** Breite des Topfes (m), bei der der Übergang 2 → 1 die Wellenlänge lam (m) hat, auf 0,01 nm gerundet */
const breiteFuer = (lam: number): number => {
  let lo = 0.2e-9, hi = 2e-9;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (photonLambda(2, 1, mid)! < lam) lo = mid; else hi = mid; }
  return Number((Math.round(lo / 1e-11) * 1e-11).toPrecision(8));
};

export const TOPF_LEVEL: KursLevel[] = [
  {
    id: "topf-2-orange",
    titel: "Orangefarbenes Licht aus dem Topf",
    sim: "potenzialtopf",
    aufgabe: "Ein Elektron im Potenzialtopf springt vom Niveau 2 auf das Niveau 1 und sendet dabei ein Photon aus. Stelle die Breite des Topfes so ein, dass das Licht orange ist, also eine Wellenlänge von etwa $600\\,\\mathsf{nm}$ hat.",
    setup: { start: { versuch: 0, L: 0.8e-9, n: 2, von: 2, nach: 1 }, gesperrt: ["versuch", "von", "nach"], schema: false, werkzeuge: ["niveaus", "uebergang"] },
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "lambdaNm", wert: 600, tol: 15, beschreibung: "Die Wellenlänge des Photons ist 600 nm (auf 15 nm genau)" },
        { groesse: "emission", ist: true, beschreibung: "Das Elektron sendet ein Photon aus" },
      ],
    },
    tipps: [
      "Ein schmalerer Topf hat weiter auseinanderliegende Niveaus. Dann ist der Abstand zwischen Niveau 2 und 1 größer und das Photon hat mehr Energie.",
      "Mehr Energie bedeutet eine kleinere Wellenlänge. Bei $L = 1{,}0\\,\\mathsf{nm}$ liegt das Licht im Infrarot (etwa $1100\\,\\mathsf{nm}$), bei $L = 0{,}80\\,\\mathsf{nm}$ ist es rot (etwa $700\\,\\mathsf{nm}$): Du musst den Topf schmaler machen.",
      "Die Energie des Photons ist $E_{2} - E_{1} = \\frac{3 \\cdot h^{2}}{8 \\cdot m \\cdot L^{2}}$. Suche zwischen $0{,}6\\,\\mathsf{nm}$ und $0{,}9\\,\\mathsf{nm}$. Die Breite lässt sich zwischen $0{,}2\\,\\mathsf{nm}$ und $2{,}0\\,\\mathsf{nm}$ einstellen.",
    ],
    fragen: { vorher: "Was passiert mit dem Abstand der Niveaus, wenn du den Topf schmaler machst?" },
    kriterien: "$E \\sim \\frac{1}{L^{2}}$ erfahren. Musterlösung $L \\approx 0{,}74\\,\\mathsf{nm}$.",
    musterloesung: { zustand: { L: breiteFuer(600e-9) } },
  },
  {
    id: "topf-6-h",
    titel: "h aus den Übergängen im Topf bestimmen",
    sim: "potenzialtopf",
    aufgabe: "Miss die Wellenlänge des Photons beim Übergang von Niveau 2 nach Niveau 1 bei mindestens fünf verschiedenen Breiten des Topfes und übernimm die Werte in die Tabelle. Die Auswertung trägt $\\lambda$ gegen $\\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}$ auf. Bestimme daraus das plancksche Wirkungsquantum $h$ mit der Elektronenmasse $m = 9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$.",
    setup: { start: { versuch: 0, L: 0.5e-9, n: 2, von: 2, nach: 1 }, gesperrt: ["versuch", "von", "nach"], schema: false, werkzeuge: ["niveaus", "uebergang", "tabelle", "auswertung", "geraetedaten"] },
    ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.03, einheit: "J·s", auswertung: "lam-L2", mindest: 5 },
    tipps: [
      "Stelle die Breite $L$ jedes Mal anders ein, zum Beispiel $0{,}4$, $0{,}6$, $0{,}8$, $1{,}0$ und $1{,}2\\,\\mathsf{nm}$, und übernimm den Messwert.",
      "Aus $\\lambda = \\frac{8 \\cdot m \\cdot c}{h} \\cdot \\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}$ folgt: Die Steigung der Ursprungsgeraden ist $\\frac{8 \\cdot m \\cdot c}{h}$.",
      "Die Auswertung gibt die Steigung in $\\mathsf{\\frac{1}{nm}}$ an. Rechne in $\\mathsf{\\frac{1}{m}}$ um und löse nach $h$ auf: $h = \\frac{8 \\cdot m \\cdot c}{\\text{Steigung}}$.",
    ],
    fragen: { vorher: "Wie hängt die Wellenlänge des Photons von der Breite des Topfes ab: linear, quadratisch oder umgekehrt?" },
    kriterien: "Ergebnis innerhalb von 3 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
    musterloesung: { messreihe: [0.4, 0.6, 0.8, 1.0, 1.2].map((l) => ({ versuch: 0, L: l * 1e-9, von: 2, nach: 1 })) },
  },
];
