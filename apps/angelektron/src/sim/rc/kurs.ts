// Level für den Kurs „Laden und Entladen“ (Plan, Abschnitt S5): Zustandslevel (Zeitkonstante einstellen), Messreihe und Ergebnislevel
// (τ aus ln(I) gegen t beim Entladen). Der Selbsttest prüft die Level gegen ihre Musterlösung.
// Messen heißt hier ablesen: In den Leveln mit Zustand `ablesen` (1 großzügig, 2 genau) liest das Kind I am Strommesser (Zeigerinstrument in µA mit selbstgewähltem
// Messbereich) ab und trägt es in µA ein; die Zahlen für I, U_C und τ stehen dort nirgends im Panel.
import type { KursDef, KursLevel } from "../kern/kurs";

/** Zeitkonstante des Ergebnislevels: R = 22 kΩ, C = 100 µF */
export const RC_TAU_ENTLADEN = 22e3 * 1e-4;

export const RC_LEVEL: KursLevel[] = [
  {
    id: "rc-2-zeitkonstante",
    titel: "Die Zeitkonstante auf 2,0 s bringen",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator wird über den Widerstand geladen. Stelle den Aufbau so ein, dass die Zeitkonstante $\\tau = 2{,}0\\,\\mathsf{s}$ beträgt. Der Widerstand und der Kondensator sind frei, es gibt mehrere Wege. Prüfe es an der Kurve: Nach $\\tau$ ist der Strom auf etwa $37\\,\\%$ gesunken.",
    setup: { start: { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1 }, gesperrt: ["U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "tau", wert: 2, tol: 0.1, beschreibung: "Die Zeitkonstante ist 2,0 s (auf 0,1 s genau)" }],
    },
    tipps: [
      "Welche Regler ändern die Zeitkonstante im Text über den Reglern, welche nicht? Probiere es aus und achte auch auf die Zeitachse der Kurve.",
      "Die Zeitkonstante ist ein Produkt aus den beiden Größen, die du verstellen kannst. Am Start ist sie halb so groß wie das Ziel.",
      "Es gilt $\\tau = R \\cdot C$, umgestellt $R = \\frac{\\tau}{C}$ und $C = \\frac{\\tau}{R}$. Wähle einen Wert für eine Größe, setze $\\tau = 2{,}0\\,\\mathsf{s}$ ein und rechne die andere aus.",
    ],
    fragen: {
      vorher: "Was passiert mit der Ladezeit, wenn du den Widerstand verdoppelst? Was, wenn du die Kapazität verdoppelst?",
      nachher: "Du hast $\\tau = 2{,}0\\,\\mathsf{s}$ vielleicht über $R$ erreicht und ein anderes Kind über $C$. Was ist an den Kurven gleich, was verschieden? Achte auf den Strom am Anfang.",
    },
    kriterien: "$\\tau = R \\cdot C$ erfahren, mehrere Wege sind richtig. Musterlösung $R = 20\\,\\mathsf{k\\Omega}$ bei $C = 100\\,\\mathsf{\\mu F}$ oder $C = 200\\,\\mathsf{\\mu F}$ bei $R = 10\\,\\mathsf{k\\Omega}$. Das Ziel prüft nur $\\tau$.",
    lernziel: "Du erkennst, dass die Zeitkonstante $\\tau = R \\cdot C$ von beiden Größen abhängt, und stellst sie auf mehreren Wegen gezielt ein.",
    verstaendnis: {
      frage: "Du erreichst $\\tau = 2{,}0\\,\\mathsf{s}$ einmal mit größerem $R$ und einmal mit größerem $C$. Was unterscheidet die beiden Wege?",
      optionen: [
        "Mit größerem $R$ ist der Anfangsstrom kleiner, mit größerem $C$ bleibt er gleich.",
        "Mit größerem $C$ dauert das Laden länger als mit größerem $R$, obwohl $\\tau$ gleich ist.",
        "Mit größerem $R$ fasst der Kondensator am Ende mehr Ladung als mit größerem $C$.",
      ],
      richtig: 0,
      erklaerung: "Der Anfangsstrom ist $I_{0} = \\frac{U_{0}}{R}$ und hängt nur von $R$ ab. Die Ladung am Ende ist $Q = C \\cdot U_{0}$ und hängt nur von $C$ ab, mit größerem $C$ ist sie also größer, nicht mit größerem $R$. Gleiches $\\tau$ heißt gleiche Dauer, auch wenn die Kurven verschieden hoch beginnen.",
    },
    musterloesung: { zustand: { R: 2e4 } },
  },
  {
    id: "rc-5-tau-aus-ln",
    titel: "Die Zeitkonstante aus der Entladekurve bestimmen",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator entlädt sich über einen Widerstand. Der Ablauf steht am Anfang still. Starte ihn und halte ihn an, oder gehe mit „Einzelschritt“ zur gewünschten Zeit. Übernimm die Einstellung in die Tabelle, lies die Stromstärke $I$ am Strommesser ab und trage sie in µA ein. Mache das zu mindestens sechs Zeiten, zum Beispiel bei $0\\,\\mathsf{s}$ und dann alle $1\\,\\mathsf{s}$. Trage $\\ln(I)$ gegen $t$ auf und bestimme aus der Steigung die Zeitkonstante $\\tau$.",
    setup: { start: { R: 22e3, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 2 }, gesperrt: ["R", "C", "U0", "entladen", "ablesen"], schema: false, werkzeuge: ["kurven", "tabelle", "auswertung", "geraetedaten"], ergebnisVerbergen: true },
    ziel: { typ: "ergebnis", groesse: "τ", wert: RC_TAU_ENTLADEN, relTol: 0.05, einheit: "s", auswertung: "lnI-t" },
    tipps: [
      "Halte den Ablauf mit „Pause“ an, übernimm die Einstellung und lies $I$ am Strommesser ab, bevor der Ablauf weiterläuft. Nimm Werte vom Anfang bis etwa $6\\,\\mathsf{s}$, später ist der Strom zu klein zum genauen Ablesen. Der Strommesser zeigt µA.",
      "Der Strom sinkt wie $I = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$. Dann ist $\\ln(I) = \\ln(I_{0}) - \\frac{t}{\\tau}$, also eine Gerade.",
      "Die Steigung der Geraden ist $-\\frac{1}{\\tau}$. Löse nach $\\tau$ auf: $\\tau = -\\frac{1}{\\text{Steigung}}$.",
    ],
    fragen: { vorher: "Du trägst $\\ln(I)$ gegen $t$ auf. Welche Form hat die Kurve: Gerade oder Bogen?" },
    kriterien: "Ergebnis innerhalb von 5 % von $\\tau = R \\cdot C = 2{,}2\\,\\mathsf{s}$. $I$ wird am Strommesser abgelesen (Toleranz ein halber Teilstrich, der Messbereich passt sich an); im schlechtesten Fall bleibt $\\tau$ innerhalb der Toleranz. Zeitkonstante, Halbwertszeit und ihre Markierungen stehen im Panel nicht.",
    lernziel: "Du bestimmst die Zeitkonstante aus einer Messreihe, indem du $\\ln(I)$ gegen $t$ aufträgst.",
    verstaendnis: {
      frage: "Warum ist $\\ln(I)$ gegen $t$ eine Gerade?",
      optionen: [
        "Weil der Strom gleichmäßig abnimmt, in jeder Sekunde um gleich viel.",
        "Weil der Strom exponentiell abnimmt. Der Logarithmus macht daraus eine Gerade.",
        "Weil der Logarithmus jede Kurve zu einer Geraden macht, auch bei Messfehlern.",
      ],
      richtig: 1,
      erklaerung: "Aus $I = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$ wird $\\ln(I) = \\ln(I_{0}) - \\frac{t}{\\tau}$, eine Gerade mit der Steigung $-\\frac{1}{\\tau}$. Bei gleichmäßiger Abnahme wäre schon $I$ gegen $t$ eine Gerade. Und der Logarithmus macht nur Exponentialkurven gerade, nicht jede Kurve.",
    },
    musterloesung: { messreihe: [0, 1, 2, 3, 4, 5, 6].map((t) => ({ t })) },
  },
  {
    id: "rc-1-vorhersage",
    titel: "Vorhersage: Doppelter Widerstand",
    sim: "rc-kreis",
    aufgabe: "Ein Kondensator mit $100\\,\\mathsf{\\mu F}$ wird über einen Widerstand von $10\\,\\mathsf{k\\Omega}$ geladen. Du verdoppelst den Widerstand. Entscheide zuerst, was passiert. Probiere es dann in der Simulation aus und begründe.",
    setup: { start: { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1 }, gesperrt: ["C", "U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Wie verändert sich das Laden, wenn du den Widerstand verdoppelst?",
        optionen: ["Der Kondensator wird schneller voll", "Der Kondensator wird gleich schnell voll", "Der Kondensator wird langsamer voll"],
        richtig: 2,
      },
      versuch: [{ groesse: "R", wert: 2e4, tol: 500, beschreibung: "Du hast den Widerstand auf $20\\,\\mathsf{k\\Omega}$ gestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Ein größerer Widerstand lässt weniger Strom fließen. Die Ladung kommt langsamer beim Kondensator an.",
          "Ein größerer Widerstand speichert mehr Ladung. Deshalb dauert das Füllen länger.",
          "Die Spannung der Quelle wird kleiner. Deshalb fließt weniger Strom.",
        ],
        richtig: 0,
        erklaerung: "Die Zeitkonstante $\\tau = R \\cdot C$ verdoppelt sich mit dem Widerstand: Bei gleicher Spannung fließt nur der halbe Strom.",
      },
    },
    tipps: [
      "Stelle den Widerstand höher und vergleiche mit vorher. Die Zeitachse reicht immer bis $6\\tau$: Lies ab, bei welcher Zeit sie endet, und achte auf die Stromstärke am Anfang.",
      "Bei gleicher Spannung gilt $I = \\frac{U}{R}$. Ein größerer Widerstand ändert also die Stromstärke.",
      "Die Zeitkonstante $\\tau = R \\cdot C$ ist bei $20\\,\\mathsf{k\\Omega}$ doppelt so groß wie bei $10\\,\\mathsf{k\\Omega}$.",
    ],
    lernziel: "Du sagst vorher, wie der Widerstand das Laden verändert, und prüfst es am Versuch.",
    verstaendnis: {
      frage: "Was bleibt beim Laden unabhängig vom Widerstand gleich?",
      optionen: [
        "Die Zeit bis zum Aufladen, denn am Ende ist der Kondensator ja immer gleich voll.",
        "Die Ladung $Q = C \\cdot U_{0}$, die am Ende im Kondensator steckt.",
        "Der Anfangsstrom, denn er hängt nur von der Spannung der Quelle ab.",
      ],
      richtig: 1,
      erklaerung: "Am Ende ist der Kondensator auf $U_{0}$ geladen, die Ladung ist immer $Q = C \\cdot U_{0}$. Die Zeit bis dahin hängt vom Widerstand ab: Gleiche Ladung heißt nicht gleiche Zeit. Auch der Anfangsstrom $I_{0} = \\frac{U_{0}}{R}$ hängt vom Widerstand ab, nicht nur von der Spannung.",
    },
    kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung.",
    musterloesung: { zustand: { R: 2e4 }, vorhersage: { wahl: 2, begruendung: 0 } },
  },
  {
    id: "rc-3-messreihe",
    titel: "Eine Messreihe beim Entladen aufnehmen",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator entlädt sich über einen Widerstand. Der Ablauf steht am Anfang still. Starte ihn und halte ihn mit „Pause“ an, oder gehe mit „Einzelschritt“ zur gewünschten Zeit. Übernimm die Einstellung in die Tabelle, lies die Stromstärke $I$ am Strommesser ab und trage sie in µA ein. Mache das zu mindestens sechs verschiedenen Zeiten zwischen $0\\,\\mathsf{s}$ und $6\\,\\mathsf{s}$. Zwei Zeiten müssen mindestens $0{,}88\\,\\mathsf{s}$ auseinanderliegen, so deckt die Reihe die Kurve ab.",
    setup: { start: { R: 22e3, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 2 }, gesperrt: ["R", "C", "U0", "entladen", "ablesen"], schema: false, werkzeuge: ["kurven", "tabelle", "geraetedaten"] },
    ziel: { typ: "messreihe", spalte: "t", von: 0, bis: 6, n: 6, beschreibung: "Mindestens sechs verschiedene Zeiten zwischen 0 s und 6 s" },
    tipps: [
      "Pausiere den Ablauf (oder stelle die Zeit mit „Einzelschritt“ ein) und drücke „Messwert übernehmen“. Lass ihn angehalten, bis du $I$ am Strommesser abgelesen und eingetragen hast, sonst wandert der Zeiger weiter.",
      "Verteile die Zeiten über die ganze Kurve, nicht nur auf den Anfang.",
      "Zum Beispiel bei $0\\,\\mathsf{s}$, $1\\,\\mathsf{s}$, $2\\,\\mathsf{s}$, $3\\,\\mathsf{s}$, $4\\,\\mathsf{s}$ und $5\\,\\mathsf{s}$.",
    ],
    lernziel: "Du nimmst eine Messreihe auf, die die ganze Kurve abdeckt.",
    verstaendnis: {
      frage: "Du misst nur bei $0\\,\\mathsf{s}$, $0{,}1\\,\\mathsf{s}$ und $0{,}2\\,\\mathsf{s}$. Warum reicht das nicht, um $\\tau$ sicher zu bestimmen?",
      optionen: [
        "Dann ist die Kurve noch fast eine Gerade, und der exponentielle Abfall bleibt unsichtbar.",
        "Aus dem Anfangsstrom $I_{0}$ allein folgt schon $\\tau$, mehr Werte ändern nichts.",
        "Dann fließt in den ersten Zehntelsekunden noch gar kein Strom, die Werte sind deshalb nutzlos.",
      ],
      richtig: 0,
      erklaerung: "$\\tau$ steckt in der Krümmung der Kurve. Erst wenn der Strom deutlich abgenommen hat, siehst du, wie schnell er fällt. Der Anfangsstrom $I_{0} = \\frac{U_{0}}{R}$ sagt nichts über $\\tau$, denn dafür bräuchtest du auch $C$. Und der Strom fließt von Anfang an, die ersten Werte sind nicht nutzlos, sie decken nur zu wenig von der Kurve ab.",
    },
    kriterien: "Messreihe mit verschiedenen Zeiten; gezählt wird eine Zeile erst, wenn $I$ am Strommesser abgelesen und eingetragen ist (Toleranz ein halber Teilstrich). Die Auswertung folgt im nächsten Level.",
    musterloesung: { messreihe: [0, 1, 2, 3, 4, 5].map((t) => ({ t })) },
  },
  {
    id: "rc-4-fehlersuche",
    titel: "Fehlersuche: Das Laden dauert zu lange",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator soll in etwa einer Sekunde laden. Geplant ist ein Aufbau mit dem Widerstand $10\\,\\mathsf{k\\Omega}$ und der Zeitkonstante $\\tau = 1{,}0\\,\\mathsf{s}$. Im Aufbau lädt er aber viel zu langsam. Der Aufbau weicht irgendwo vom Plan ab. Alle Regler sind frei. Finde die Abweichung, stelle den Plan her und nenne den Fehler.",
    setup: { start: { R: 1e4, C: 4.7e-4, U0: 6, entladen: false, tempo: 1 }, gesperrt: [], schema: false, werkzeuge: ["kurven"] },
    ziel: {
      typ: "fehlersuche",
      bedingungen: [
        { groesse: "R", wert: 1e4, tol: 1, beschreibung: "Der Widerstand hat 10 kΩ" },
        { groesse: "C", wert: 1e-4, tol: 1e-7, beschreibung: "Der Kondensator passt zu R und τ" },
        { groesse: "entladen", ist: false, beschreibung: "Der Kondensator wird geladen" },
        { groesse: "tau", wert: 1, tol: 0.1, beschreibung: "Die Zeitkonstante ist 1,0 s (auf 0,1 s genau)" },
      ],
      ursache: {
        frage: "Was war falsch eingestellt?",
        optionen: [
          "Der Widerstand war zu groß eingestellt, deshalb floss zu wenig Strom.",
          "Die Kapazität war zu groß, deshalb musste zu viel Ladung fließen.",
          "Der Ablauf war zu langsam eingestellt, deshalb dauerte das Laden länger.",
          "Der Schalter stand auf Entladen, deshalb gab der Kondensator Ladung ab.",
        ],
        richtig: 1,
        erklaerung: "Der Kondensator hatte $470\\,\\mathsf{\\mu F}$ statt $100\\,\\mathsf{\\mu F}$. Wegen $\\tau = R \\cdot C$ war $\\tau$ fast fünfmal so groß. Der Widerstand stand schon auf $10\\,\\mathsf{k\\Omega}$, wie geplant. Der Ablauf ändert nur, wie schnell du zuschaust, nicht $\\tau$. Und beim Entladen sinkt die Spannung, statt zu steigen.",
      },
    },
    tipps: [
      "Was zeigt die Zeitachse der Kurve? Und welche Zeitkonstante steht im Text über den Reglern? Vergleiche beides mit dem Plan.",
      "Probiere die Regler einzeln aus: Welche ändern die Zeitkonstante, welche nur die Höhe der Kurve oder die Geschwindigkeit des Ablaufs?",
      "Es gilt $\\tau = R \\cdot C$, also $C = \\frac{\\tau}{R}$. Rechne aus, welche Kapazität zum Plan gehört, und vergleiche sie mit der Einstellung.",
    ],
    lernziel: "Du findest durch Vergleichen mit dem Plan und durch Überlegen mit $\\tau = R \\cdot C$, welches Bauteil falsch ist.",
    verstaendnis: {
      frage: "Dein Nachbar sagt: „Mit $12\\,\\mathsf{V}$ statt $6\\,\\mathsf{V}$ lädt der Kondensator doppelt so schnell.“ Was stimmt?",
      optionen: [
        "Falsch: Der Strom ist anfangs doppelt so groß, aber es muss auch doppelt so viel Ladung fließen. $\\tau$ bleibt gleich.",
        "Richtig: Die Quelle drückt die Ladung doppelt so stark durch den Kreis, also dauert es nur halb so lang.",
        "Falsch: Mit mehr Spannung lädt er sogar langsamer, weil mehr Ladung in den Kondensator passt.",
      ],
      richtig: 0,
      erklaerung: "$\\tau = R \\cdot C$ enthält die Spannung nicht. Die doppelte Spannung bringt den doppelten Strom, aber der Kondensator nimmt auch die doppelte Ladung auf: Beides hebt sich auf. Die Ladezeit ändert sich nur durch $R$ oder $C$. Mehr Spannung macht auch nicht langsamer, denn der Strom wächst im selben Maß wie die nötige Ladung.",
    },
    kriterien: "Fehler: Kondensator mit 470 µF statt 100 µF. Alle Regler sind frei. Eindeutig bleibt das Ziel, weil es den Plan (10 kΩ, 100 µF, Laden) und $\\tau$ verlangt: Nur die Kapazität führt allein dorthin. Die Spannung der Quelle und der Ablauf sind Scheinregler: $\\tau$ ändert sich nicht. Zeitkonstante überlegen, nicht raten.",
    musterloesung: { zustand: { C: 1e-4 }, ursache: 1 },
  },
  {
    id: "rc-6-messgeraet-ablesen",
    titel: "Am Messgerät ablesen: Strom zur Zeit t",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator entlädt sich über einen Widerstand. Der Ablauf steht am Anfang still: Starte ihn mit „Start“ und halte ihn mit „Pause“ an, oder gehe mit „Einzelschritt“ Schritt für Schritt zur gewünschten Zeit. Übernimm die Einstellung in die Tabelle und lies dann die Stromstärke $I$ am Strommesser ab: Der Zeiger zeigt den Wert, der Messbereich steht unter dem Gerät. Trage $I$ in µA ein. Mache das zu drei verschiedenen Zeiten zwischen $0\\,\\mathsf{s}$ und $6\\,\\mathsf{s}$, die mindestens $0{,}88\\,\\mathsf{s}$ auseinanderliegen.",
    setup: { start: { R: 22e3, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 1 }, gesperrt: ["R", "C", "U0", "entladen", "ablesen"], schema: false, werkzeuge: ["kurven", "tabelle"] },
    ziel: { typ: "messreihe", spalte: "t", von: 0, bis: 6, n: 3, beschreibung: "Drei abgelesene Stromstärken zu verschiedenen Zeiten zwischen 0 s und 6 s" },
    tipps: [
      "Mit „Einzelschritt“ stellst du die Zeit genau ein, der Zeiger steht danach still. Erst dann übernimmst du die Einstellung und liest ab.",
      "Der Messbereich steht unter dem Gerät, zum Beispiel „0 bis 500 µA“. Der Wert eines kleinen Strichs ist der Abstand zweier Zahlen geteilt durch die Zahl der kleinen Striche dazwischen.",
      "Lies den Wert an der Spitze des Zeigers ab, auch zwischen zwei Strichen. Trage ihn in µA ein, mit Komma als Dezimalzeichen. Das Gerät zeigt µA, die Eingabe erwartet µA.",
    ],
    lernziel: "Du liest die Stromstärke an einem Zeigerinstrument ab, bestimmst dazu den Wert eines Teilstrichs und trägst den Wert in µA ein (gA).",
    fragen: { vorher: "Der Strommesser wählt seinen Messbereich selbst. Warum hilft das beim genauen Ablesen?" },
    verstaendnis: {
      frage: "Der Strommesser hat den Messbereich bis $100\\,\\mathsf{\\mu A}$ mit 50 kleinen Strichen. Der Zeiger steht auf dem 15. Strich. Welche Stromstärke liest du ab?",
      optionen: ["$30\\,\\mathsf{\\mu A}$", "$15\\,\\mathsf{\\mu A}$", "$0{,}15\\,\\mathsf{\\mu A}$"],
      richtig: 0,
      erklaerung: "Ein kleiner Strich ist $\\frac{100\\,\\mathsf{\\mu A}}{50} = 2\\,\\mathsf{\\mu A}$ wert. Der 15. Strich liegt bei $15 \\cdot 2\\,\\mathsf{\\mu A} = 30\\,\\mathsf{\\mu A}$. Die Zahl der Striche allein ist noch keine Stromstärke, erst der Wert eines Striches macht daraus eine.",
    },
    kriterien: "Einstieg in das Messen am Zeigerinstrument: $I$ kommt nicht mehr automatisch in die Tabelle, das Kind liest am Strommesser ab (in µA, Messbereich 1, 2 oder 5 mal Zehnerpotenz, vom Gerät gewählt). Die Toleranz sind zwei Teilstriche. Gezählt werden drei abgelesene Messungen zu verschiedenen Zeiten zwischen $0\\,\\mathsf{s}$ und $6\\,\\mathsf{s}$. Widerstand und Kondensator sind fest.",
    musterloesung: { messreihe: [0, 1, 2].map((t) => ({ t })) },
  },
];

/** Der Kurs „Laden und Entladen“: Reihenfolge der Kapitel und Level (Beispiel für alle Zieltypen) */
const nach = (id: string) => RC_LEVEL.find((l) => l.id === id)!;
export const KURS: KursDef = {
  beschreibung: "Wie schnell lädt sich ein Kondensator? Du sagst voraus, misst, suchst Fehler und bestimmst die Zeitkonstante.",
  kapitel: [
    {
      id: "rc-zeitkonstante",
      titel: "Die Zeitkonstante",
      lernziel: "Du weißt, dass $\\tau = R \\cdot C$ die Geschwindigkeit des Ladens bestimmt, und kannst sie einstellen und aufspüren.",
      level: [nach("rc-1-vorhersage"), nach("rc-2-zeitkonstante"), nach("rc-4-fehlersuche")],
    },
    {
      id: "rc-messen",
      titel: "Messen und auswerten",
      lernziel: "Du misst den Entladestrom und bestimmst $\\tau$ aus der Geraden $\\ln(I)$ gegen $t$.",
      level: [nach("rc-6-messgeraet-ablesen"), nach("rc-3-messreihe"), nach("rc-5-tau-aus-ln")],
    },
  ],
};
