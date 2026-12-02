// Zwei Beispiel-Level für den Kurs „Fotoeffekt“ (Plan, Abschnitt S6): ein Zustandslevel (Gegenspannung finden, bei der der Fotostrom null wird)
// und ein Ergebnislevel (h aus U_G gegen f). Der Selbsttest prüft die Level gegen ihre Musterlösung.
import type { KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
import { K, START, grenzspannung, normalisiere } from "./physik";

/** Gegenspannung, bei der der Strom auf der Anzeige null ist (auf 0,01 V aufgerundet) */
const tex = (x: number, n: number): string => x.toFixed(n).replace(".", "{,}");
const ucNull = (filter: number, kathode: number): number => Math.ceil(grenzspannung(normalisiere({ ...START, versuch: 1, filter, kathode })) * 100 - 1e-9) / 100;

export const FOTO_LEVEL: KursLevel[] = [
  {
    id: "foto-2-grenzspannung",
    titel: "Die Gegenspannung finden, bei der der Fotostrom null wird",
    sim: "fotoeffekt",
    aufgabe: "Die Fotozelle hat eine Cäsium-Kathode und wird mit der grünen Linie (546,1 nm) der Quecksilberlampe beleuchtet. Erhöhe die Gegenspannung langsam. Stelle sie so ein, dass der Fotostrom gerade null wird, aber nicht größer als nötig.",
    setup: { start: { versuch: 1, filter: 3, kathode: 0, I: 100, Uc: 0, ablesefehler: false }, gesperrt: ["versuch", "filter", "kathode", "I", "ablesefehler"], schema: false, werkzeuge: ["strommesser", "teilchen"] },
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "fotostromNull", ist: true, beschreibung: "Der Fotostrom ist null" },
        { groesse: "ucZuUg", wert: 1, tol: 0.06, beschreibung: "Die Gegenspannung ist nicht viel größer als nötig" },
      ],
    },
    tipps: [
      "Die Gegenspannung bremst die Elektronen auf dem Weg zur Anode. Je größer sie ist, desto weniger Elektronen kommen an.",
      "Schau auf den Fotostrom: Er wird kleiner und erreicht bei einer bestimmten Spannung null. Die Teilchen-Ansicht zeigt, wie die schnellsten Elektronen kurz vor der Anode umkehren.",
      "Probiere Spannungen zwischen $0{,}2\\,\\mathsf{V}$ und $0{,}5\\,\\mathsf{V}$ aus. Stelle mit den Tasten „+“ und „−“ in Schritten von $0{,}01\\,\\mathsf{V}$ nach.",
    ],
    fragen: { vorher: "Was passiert mit dieser Gegenspannung, wenn du die Lampe heller stellst?", nachher: "Warum bleibt die Gegenspannung bei hellerem Licht gleich?" },
    kriterien: `Gegenspannung als Maß für die größte Energie der Elektronen verstehen. Musterlösung $U_{\\mathrm{G}} \\approx ${tex(ucNull(3, 0), 2)}\\,\\mathsf{V}$ (die Grenzspannung ist $${tex(grenzspannung(normalisiere({ ...START, versuch: 1, filter: 3, kathode: 0 })), 3)}\\,\\mathsf{V}$, die Anzeige ist ab etwa $${tex(ucNull(3, 0) - 0.01, 2)}\\,\\mathsf{V}$ null).`,
    musterloesung: { zustand: { Uc: ucNull(3, 0) } },
  },
  {
    id: "foto-5-wirkungsquantum",
    titel: "h aus der Einstein-Geraden bestimmen",
    sim: "fotoeffekt",
    aufgabe: "Die Fotozelle hat eine Cäsium-Kathode. Bestimme die Grenzspannung für alle fünf Linien der Quecksilberlampe: Stelle jeweils die Gegenspannung so ein, dass der Fotostrom null wird, und übernimm den Messwert. Trage die Spannung gegen die Frequenz auf und bestimme aus der Steigung das plancksche Wirkungsquantum $h$.",
    setup: { start: { versuch: 1, filter: 0, kathode: 0, I: 100, Uc: 0, ablesefehler: false }, gesperrt: ["versuch", "kathode", "I", "ablesefehler"], schema: false, werkzeuge: ["strommesser", "tabelle", "auswertung", "geraetedaten"] },
    ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.06, einheit: "J·s", auswertung: "UG-f-h" },
    tipps: [
      "Du brauchst mindestens fünf Messwerte mit verschiedenen Filtern. Bei jedem Filter suchst du die Gegenspannung, bei der der Strom null wird.",
      "Aus $e \\cdot U = h \\cdot f - W_{\\mathrm{A}}$ folgt $U = \\frac{h}{e} \\cdot f - \\frac{W_{\\mathrm{A}}}{e}$. Die Steigung der Geraden ist $\\frac{h}{e}$.",
      "Die Auswertung rechnet die Steigung in $\\mathsf{\\frac{V}{PHz}}$. Rechne um: $1\\,\\mathsf{PHz} = 10^{15}\\,\\mathsf{Hz}$, also ist die Steigung in $\\mathsf{\\frac{V}{Hz}}$ die Steigung in $\\mathsf{\\frac{V}{PHz}}$ geteilt durch $10^{15}$. Dann ist $h = \\text{Steigung in } \\mathsf{\\frac{V}{Hz}} \\cdot e$ mit $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
    ],
    fragen: { vorher: "Du trägst die Grenzspannung gegen die Frequenz auf. Welche Form hat die Kurve?" },
    kriterien: "Ergebnis innerhalb von 6 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
    musterloesung: { messreihe: K.linien.map((_, i) => ({ versuch: 1, filter: i, kathode: 0, Uc: ucNull(i, 0) })) },
  },
];
