// Zwei Beispiel-Level für den Kurs „Linienspektren“ (Plan, Abschnitt S17): ein Zustandslevel (Fernrohr auf die rote Wasserstofflinie stellen) und ein
// Ergebnislevel (Rydberg-Konstante aus der Balmer-Serie). Der Selbsttest prüft die Level gegen ihre Musterlösung.
import type { KursLevel } from "../kern/kurs";
import { START, normalisiere, sichtLinien } from "./physik";

/** Rydberg-Konstante von Wasserstoff in 1/m */
export const SPEKTRO_R = 1.0967758e7;

/** Fernrohrstellung (grob, fein) auf 0,01° für den Winkel a */
const stellung = (a: number): { winkel: number; fein: number } => {
  const winkel = Math.round(a * 2) / 2;
  return { winkel, fein: Number((Math.round((a - winkel) * 100) / 100).toFixed(2)) };
};

const h = normalisiere({ ...START, lampe: 0, gitter: 600 });
const balmer = sichtLinien(h, 1).map((l) => l.winkel);
export const BALMER_WINKEL = balmer;

export const SPEKTRO_LEVEL: KursLevel[] = [
  {
    id: "spektro-3-rote-linie",
    titel: "Das Fernrohr auf die rote Wasserstofflinie stellen",
    sim: "spektrometer",
    aufgabe: "Die Wasserstofflampe leuchtet, das Gitter hat 600 Linien je mm. Stelle das Fernrohr in der 1. Ordnung so ein, dass das Fadenkreuz auf der roten Linie liegt. Nutze zuerst die grobe Einstellung und dann den Feintrieb.",
    setup: { start: { lampe: 0, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false }, gesperrt: ["lampe", "gitter", "dampf", "ablesefehler"], schema: false, werkzeuge: ["fernrohr", "termschema"] },
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "linieImFadenkreuz", ist: true, beschreibung: "Das Fadenkreuz liegt auf einer Linie" },
        { groesse: "lambdaImFadenkreuz", wert: 656.5, tol: 2, beschreibung: "Es ist die rote Linie" },
        { groesse: "ordnungImFadenkreuz", wert: 1, tol: 0, beschreibung: "Es ist die 1. Ordnung" },
      ],
    },
    tipps: [
      "Rotes Licht hat die größte Wellenlänge unter den sichtbaren Farben. Es wird am Gitter am stärksten abgelenkt, die rote Linie liegt also am weitesten außen.",
      "Die Linien der 1. Ordnung liegen bei Winkeln zwischen etwa 14° und 24°. Schau im Gesichtsfeld des Fernrohrs, wo die rote Linie liegt.",
      "Stelle die grobe Einstellung auf etwa 23° und verschiebe die Linie dann mit dem Feintrieb ans Fadenkreuz.",
    ],
    fragen: { vorher: "Welche Farbe liegt im Spektrum eines Gitters am nächsten zur Mitte: Rot oder Blau?" },
    kriterien: "Umgang mit grober Einstellung und Feintrieb. Musterlösung $\\alpha \\approx 23{,}2^{\\circ}$.",
    musterloesung: { zustand: stellung(balmer[balmer.length - 1]!) },
  },
  {
    id: "spektro-6-balmer",
    titel: "Die Rydberg-Konstante aus der Balmer-Serie bestimmen",
    sim: "spektrometer",
    aufgabe: "Die Wasserstofflampe zeigt die Balmer-Serie. Miss den Winkel der vier sichtbaren Linien in der 1. Ordnung (Gitter mit 600 Linien je mm) und übernimm die Werte in die Tabelle. Die Tabelle trägt bei jeder Linie die Nummer $n$ des oberen Niveaus selbst ein; im Termschema siehst du, welcher Übergang dazu gehört. Bestimme aus $\\frac{1}{\\lambda}$ gegen $\\frac{1}{n^{2}}$ die Rydberg-Konstante.",
    setup: { start: { lampe: 0, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false }, gesperrt: ["lampe", "gitter", "dampf", "ablesefehler"], schema: false, werkzeuge: ["fernrohr", "termschema", "tabelle", "auswertung", "geraetedaten"] },
    ziel: { typ: "ergebnis", groesse: "R", wert: SPEKTRO_R, relTol: 0.03, einheit: "1/m", auswertung: "balmer" },
    tipps: [
      "Die vier Linien sind rot, türkis, blau und violett. Sie gehören zu den Übergängen von $n = 3, 4, 5, 6$ nach $n = 2$. Tippe im Termschema einen Übergang an, dann siehst du seine Linie.",
      "Berechne zuerst aus jedem Winkel die Wellenlänge mit $\\lambda = \\frac{g \\cdot \\sin(\\alpha)}{k}$. Die Auswertung der Tabelle tut das für dich.",
      "Die Steigung der Geraden $\\frac{1}{\\lambda}$ gegen $\\frac{1}{n^{2}}$ ist $-R$.",
    ],
    fragen: { vorher: "Warum rückt die Spektrallinie näher an die Nachbarlinie, wenn $n$ größer wird?" },
    kriterien: "Ergebnis innerhalb von 3 % von $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$.",
    musterloesung: { messreihe: balmer.map((a) => ({ ...stellung(a), lampe: 0, gitter: 600 })) },
  },
];

