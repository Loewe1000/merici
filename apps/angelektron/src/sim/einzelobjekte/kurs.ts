// Zwei Beispiel-Level für den Kurs „Einzelne Quantenobjekte am Doppelspalt“ (Plan, Abschnitt S15): ein Zustandslevel (Interferenz durch den Detektor zerstören)
// und ein Ergebnislevel (h aus dem Streifenabstand bei Elektronen). Der Selbsttest prüft die Level gegen ihre Musterlösung.
import type { KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";

export const EINZEL_LEVEL: KursLevel[] = [
  {
    id: "einzel-3-detektor",
    titel: "Das Interferenzmuster mit dem Detektor zerstören",
    sim: "einzelobjekte",
    aufgabe: "Einzelne Photonen laufen auf den Doppelspalt. Lass zuerst viele Treffer entstehen und beobachte das Muster. Schalte dann den Welcher-Weg-Detektor ein. Stelle ihn so ein, dass der Kontrast der Streifen null ist, und lass mit dem Detektor mindestens 1000 Treffer entstehen.",
    setup: { start: { quelle: 0, farbe: 1, rate: 100, detektor: false, guete: 1, s: 0.3, lauf: 1 }, gesperrt: ["quelle", "farbe", "guete"], schema: false, werkzeuge: ["schirm", "histogramm"] },
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "detektor", ist: true, beschreibung: "Der Welcher-Weg-Detektor ist an" },
        { groesse: "kontrast", wert: 0, tol: 0.05, beschreibung: "Die Streifen sind verschwunden (Kontrast null)" },
        { groesse: "treffer", mindest: 1000, beschreibung: "Mit dem Detektor sind mindestens 1000 Treffer auf dem Schirm" },
      ],
    },
    tipps: [
      "Starte mit 100 Treffern je Sekunde und warte, bis sich das Muster aufgebaut hat.",
      "Der Welcher-Weg-Detektor verrät, durch welchen Spalt ein Photon geflogen ist. Schalte ihn ein und lass das Muster neu entstehen, bis mindestens 1000 Treffer da sind.",
      "Die Güte des Detektors muss 100 Prozent sein, sonst bleiben noch schwache Streifen.",
    ],
    fragen: { vorher: "Verändert der Detektor die Photonen, oder reicht schon die Möglichkeit, den Weg zu erfahren?", nachher: "Warum addieren sich mit Detektor die Wahrscheinlichkeiten und nicht die Zeiger?" },
    kriterien: "Komplementarität: Weginformation zerstört die Interferenz. Musterlösung: Detektor an, Güte 100 %.",
    musterloesung: { zustand: { detektor: true, guete: 1 } },
  },
  {
    id: "einzel-6-h",
    titel: "h aus dem Streifenabstand bei Elektronen bestimmen",
    sim: "einzelobjekte",
    aufgabe: "Einzelne Elektronen laufen auf einen Doppelspalt mit $g = 0{,}8\\,\\mathsf{\\mu m}$. Der Schirm ist bei den Elektronen $a = 40\\,\\mathsf{cm}$ entfernt (der Aufbau zeigt diesen Wert). Lass das Muster entstehen und miss den Abstand benachbarter Maxima bei mindestens fünf Beschleunigungsspannungen. Bestimme aus der Auswertung das plancksche Wirkungsquantum.",
    setup: { start: { quelle: 1, U: 50, rate: 100, detektor: false, guete: 1, s: 0.3, lauf: 1 }, gesperrt: ["quelle", "detektor", "guete"], schema: false, werkzeuge: ["schirm", "histogramm", "tabelle", "auswertung", "geraetedaten"] },
    ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.03, einheit: "J·s", auswertung: "d-U", mindest: 5 },
    tipps: [
      "Lass bei jeder Spannung mehrere Tausend Treffer entstehen, dann sind die Maxima gut zu sehen. Die Tasten „+1000“ und „+10 000“ gehen schneller.",
      "Der Abstand benachbarter Maxima ist $d = \\frac{\\lambda \\cdot a}{g}$. Mit $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$ ist $d$ proportional zu $\\frac{1}{\\sqrt{U}}$.",
      "Die Steigung der Ursprungsgeraden ist $\\frac{h \\cdot a}{g \\cdot \\sqrt{2 \\cdot m \\cdot e}}$. Löse nach $h$ auf.",
    ],
    fragen: { vorher: "Was passiert mit dem Abstand der Maxima, wenn du die Beschleunigungsspannung vervierfachst?" },
    kriterien: "Ergebnis innerhalb von 3 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
    musterloesung: { messreihe: [25, 40, 55, 75, 100].map((U) => ({ quelle: 1, U })) },
  },
];
