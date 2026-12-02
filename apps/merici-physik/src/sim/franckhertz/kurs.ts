// Zwei Beispiel-Level für den Kurs „Franck-Hertz-Versuch“ (Plan, Abschnitt S7): ein Zustandslevel (auf das zweite Maximum stellen) und ein
// Ergebnislevel (Wellenlänge des Quecksilberlichts aus dem Abstand der Maxima). Der Selbsttest prüft die Level gegen ihre Musterlösung.
import type { KursLevel } from "../kern/kurs";
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";
import { GASE, START, maxima, normalisiere } from "./physik";

const hg = (extra: Record<string, number | boolean> = {}) => normalisiere({ ...START, gas: 1, T: 180, U2h: 1.5, ...extra });
const gerundet = (v: number) => Number(v.toFixed(1));

/** Spannungen der ersten fünf Maxima bei Quecksilber (180 °C, U₂ = 1,5 V), auf 0,1 V gerundet */
export const FH_MAXIMA_HG = maxima(hg()).slice(0, 5).map(gerundet);
/** Wellenlänge des Lichts beim Rückfall in den Grundzustand von Quecksilber: λ = h·c / E_a */
export const FH_LAMBDA_HG = (H_PLANCK * C_LICHT) / (GASE[1]!.Ea * E_LADUNG);

export const FH_LEVEL: KursLevel[] = [
  {
    id: "fh-2-maximum",
    titel: "Auf das zweite Maximum stellen",
    sim: "franck-hertz",
    aufgabe: "Die Röhre ist mit Quecksilber gefüllt, der Ofen hat $180\\,°\\mathsf{C}$. Erhöhe die Beschleunigungsspannung $U_{1}$ langsam und beobachte die Kennlinie. Stelle $U_{1}$ so ein, dass der Auffängerstrom im zweiten Maximum der Kennlinie liegt.",
    setup: { start: { gas: 1, U1h: 0, U2h: 1.5, T: 180, ablesefehler: false }, gesperrt: ["gas", "U2h", "T", "ablesefehler"], schema: false, werkzeuge: ["kennlinie"] },
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "maximumNr", wert: 2, tol: 0, beschreibung: "Der Auffängerstrom liegt im zweiten Maximum der Kennlinie" }],
    },
    tipps: [
      "Der Strom steigt, fällt wieder und steigt dann erneut. Jede Spitze der Kurve ist ein Maximum. Zähle sie von links.",
      "Das erste Maximum liegt bei etwa $5\\,\\mathsf{V}$. Das zweite kommt nach einem Tal.",
      "Das zweite Maximum liegt bei etwa $10\\,\\mathsf{V}$. Stelle $U_{1}$ in kleinen Schritten ein, bis der Strom am größten ist.",
    ],
    fragen: { vorher: "Was passiert mit dem Auffängerstrom, wenn die Elektronen genug Energie für den ersten Stoß mit einem Atom haben?", nachher: "Warum fällt der Strom nach einem Maximum wieder ab?" },
    kriterien: "Zusammenhang zwischen Maxima und Energieabgabe in Portionen. Musterlösung $U_{1} \\approx 9{,}8\\,\\mathsf{V}$.",
    musterloesung: { zustand: { U1h: FH_MAXIMA_HG[1]! } },
  },
  {
    id: "fh-6-wellenlaenge",
    titel: "Die Wellenlänge des Quecksilberlichts bestimmen",
    sim: "franck-hertz",
    aufgabe: "Die Röhre ist mit Quecksilber gefüllt, der Ofen hat $180\\,°\\mathsf{C}$. Nimm die Spannung $U_{1}$ von mindestens vier Maxima der Kennlinie in die Tabelle auf. Bestimme aus dem Abstand der Maxima die Anregungsenergie $E_{\\mathrm{a}}$ und daraus die Wellenlänge $\\lambda$ des Lichts, das die Atome beim Rückfall in den Grundzustand aussenden.",
    setup: { start: { gas: 1, U1h: 0, U2h: 1.5, T: 180, ablesefehler: false }, gesperrt: ["gas", "U2h", "T", "ablesefehler"], schema: false, werkzeuge: ["kennlinie", "tabelle", "auswertung", "geraetedaten"] },
    ziel: { typ: "ergebnis", groesse: "λ", wert: FH_LAMBDA_HG, relTol: 0.05, einheit: "m", auswertung: "lambda" },
    tipps: [
      "Lass die Kennlinie aufnehmen oder fahre $U_{1}$ selbst durch. Stelle $U_{1}$ auf die Spitzen und übernimm jedes Mal den Messwert.",
      "Trägst du $U_{1}$ gegen die Nummer $n$ des Maximums auf, liegen die Punkte auf einer Geraden. Die Steigung ist der Abstand $\\Delta U$ der Maxima.",
      "Die Anregungsenergie ist $E_{\\mathrm{a}} = e \\cdot \\Delta U$. Das Photon hat die Wellenlänge $\\lambda = \\frac{h \\cdot c}{E_{\\mathrm{a}}}$.",
    ],
    fragen: { vorher: "Du erwartest, dass die Maxima gleich weit auseinander liegen. Warum?" },
    kriterien: "Ergebnis innerhalb von 5 % von $\\lambda = 253\\,\\mathsf{nm}$ (Ultraviolett). Anregungsenergie $E_{\\mathrm{a}} = 4{,}9\\,\\mathsf{eV}$.",
    musterloesung: { messreihe: FH_MAXIMA_HG.map((u) => ({ U1h: u })) },
  },
];
