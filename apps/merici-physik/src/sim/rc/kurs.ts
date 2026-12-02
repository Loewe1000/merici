// Level für den Kurs „Laden und Entladen“ (Plan, Abschnitt S5): Zustandslevel (Zeitkonstante einstellen), Messreihe und Ergebnislevel
// (τ aus ln(I) gegen t beim Entladen). Der Selbsttest prüft die Level gegen ihre Musterlösung.
// Messen heißt hier ablesen: In den Leveln mit Zustand `ablesen` (1 großzügig, 2 genau) liest das Kind I am Strommesser (Zeigerinstrument in µA mit selbstgewähltem
// Messbereich) ab und trägt es in µA ein; die Zahlen für I, U_C und τ stehen dort nirgends im Panel.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";

/** Zeitkonstante des Ergebnislevels: R = 22 kΩ, C = 100 µF */
export const RC_TAU_ENTLADEN = 22e3 * 1e-4;

export const RC_LEVEL: KursLevel[] = [
  {
    id: "rc-2-zeitkonstante",
    titel: "Die Zeitkonstante auf 2,0 s bringen",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator wird über den Widerstand geladen. Stelle den Aufbau so ein, dass die Zeitkonstante $\\tau = 2{,}0\\,\\mathsf{s}$ beträgt. Der Widerstand und der Kondensator sind frei, es gibt mehrere Wege. Prüfe es an der Kurve: Nach $\\tau$ ist der Strom auf etwa $37\\,\\%$ gesunken.",
    setup: { start: { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1 }, gesperrt: ["U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
    anzeigen: ["rc-schaltung", "rc-i"],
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
    anzeigen: ["rc-schaltung", "rc-messer"],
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
    anzeigen: ["rc-schaltung", "rc-u"],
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
    anzeigen: ["rc-schaltung", "rc-messer"],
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
    anzeigen: ["rc-schaltung", "rc-u"],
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
    anzeigen: ["rc-schaltung", "rc-messer"],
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

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: rc/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "rc-e-laden",
    titel: "Warum der Strom beim Laden kleiner wird",
    lernziel: "Du erklärst mit $U_{0} = U_{R} + U_{C}$, warum der Strom beim Laden immer kleiner wird.",
    bloecke: [
      { typ: "text", text: "Du hast gesehen, dass der Strom beim Laden immer kleiner wird und dass ein größerer Widerstand das Laden bremst. Dahinter stecken zwei Dinge: was der Kondensator speichert und wie sich die Spannung der Quelle verteilt.\nEin Kondensator speichert Ladung auf zwei Platten, die eine trägt $+Q$, die andere $-Q$. Je mehr Ladung auf den Platten sitzt, desto größer ist die Spannung $U_{C}$ zwischen ihnen. Das Verhältnis ist die Kapazität $C$, es gilt $Q = C \\cdot U_{C}$. Beim Laden liegen Quelle, Widerstand und Kondensator in einem Kreis. Die Spannung der Quelle verteilt sich auf den Widerstand und den Kondensator." },
      { typ: "formel", tex: "U_{0} = U_{R} + U_{C}", text: "$U_{0}$ ist die Spannung der Quelle, $U_{R}$ die Spannung am Widerstand und $U_{C}$ die Spannung am Kondensator. Der Kondensator wirkt der Quelle entgegen: Je mehr er geladen ist, desto weniger Spannung bleibt für den Widerstand." },
      { typ: "formel", tex: "I = \\frac{U_{R}}{R} = \\frac{U_{0} - U_{C}}{R}", text: "$I$ ist die Stromstärke, $R$ der Widerstand. Der Strom hängt nur von der Spannung ab, die am Widerstand übrig bleibt." },
      { typ: "bild", bild: "rc-laden", unterschrift: "Verstelle die Zeit und beobachte die Spannungen. Das Beispiel hat $U_{0} = 6\\,\\mathsf{V}$, $R = 10\\,\\mathsf{k\\Omega}$ und $C = 100\\,\\mathsf{\\mu F}$. Die Zeichen auf den Platten zeigen, wie viel Ladung schon da ist. Rechts siehst du $U_{C}$ und $I$ als Anteil ihres größten Werts, die Zeit in Sekunden." },
      { typ: "text", text: "Am Anfang ist der Kondensator leer, es gilt $U_{C} = 0$. Dann liegt die ganze Spannung der Quelle am Widerstand, und der Strom ist am größten, $I_{0} = \\frac{U_{0}}{R}$. Jede Ladung, die ankommt, erhöht $U_{C}$. Dadurch bleibt weniger Spannung am Widerstand, und der Strom wird kleiner. Am Ende ist $U_{C} = U_{0}$. Am Widerstand liegt dann keine Spannung mehr, und der Strom ist null." },
      { typ: "merke", text: "Beim Laden steigt $U_{C}$, und $U_{R}$ sinkt im gleichen Maß, denn $U_{R} + U_{C} = U_{0}$. Deshalb wird der Strom kleiner, bis er null ist. Am Ende trägt der Kondensator die Ladung $Q = C \\cdot U_{0}$. Der Widerstand legt nur fest, wie groß der Strom ist, nicht wie viel Ladung am Ende im Kondensator steckt.\nWie schnell der Strom dabei sinkt, zeigt das nächste Level „Wie schnell lädt der Kondensator?“." },
    ],
    fragen: [
      {
        frage: "Warum fließt beim Laden am Anfang der größte Strom?",
        optionen: [
          "Der leere Kondensator hat noch keine Spannung, also liegt die ganze Quellenspannung am Widerstand.",
          "Am Anfang ist der Widerstand am kleinsten, später wird er durch den Strom größer.",
          "Die Quelle liefert am Anfang eine höhere Spannung als später, weil sie sich nach und nach leert.",
        ],
        richtig: 0,
        erklaerung: "Am Anfang ist $U_{C} = 0$, also ist $U_{R} = U_{0}$ und $I_{0} = \\frac{U_{0}}{R}$. Der Widerstand hat einen festen Wert, er ändert sich beim Laden nicht. Auch die Quelle hält ihre Spannung $U_{0}$ konstant. Nur $U_{C}$ wächst, und deshalb sinkt der Strom.",
      },
      {
        frage: "Nach langer Zeit fließt kein Strom mehr. Was ist der Grund?",
        optionen: [
          "Der Kondensator hat die Spannung der Quelle erreicht, am Widerstand liegt keine Spannung mehr.",
          "Die Quelle ist leer und kann keine Ladung mehr nachliefern, deshalb hört der Strom auf.",
          "Der Widerstand sperrt den Strom, sobald der Kondensator voll ist und nichts mehr hineinpasst.",
        ],
        richtig: 0,
        erklaerung: "Die Spannung der Quelle bleibt bestehen. Wenn aber $U_{C} = U_{0}$ ist, bleibt wegen $U_{R} = U_{0} - U_{C}$ nichts für den Widerstand übrig, und mit $U_{R} = 0$ ist auch $I = 0$. Der Widerstand sperrt nicht, er hat am Ende denselben Wert wie am Anfang. Und die Quelle ist kein Vorrat, der sich leert: Sie hält ihre Spannung.",
      },
    ],
    kriterien: "Einstieg nach der Vorhersage zum Widerstand: Die Maschenregel $U_{0} = U_{R} + U_{C}$ erklärt, warum der Strom beim Laden sinkt, dazu $Q = C \\cdot U$. Das Widget zeigt bei $R = 10\\,\\mathsf{k\\Omega}$, $C = 100\\,\\mathsf{\\mu F}$ und $6\\,\\mathsf{V}$ (also $\\tau = 1\\,\\mathsf{s}$) die Spannungen, die Ladung auf den Platten und den Strom zu jeder Zeit. Die Fragen sind neu; die Verständnisfrage des Levels „Vorhersage: Doppelter Widerstand“ prüft weiter, dass die Ladung am Ende nicht vom Widerstand abhängt. Zeitkonstante und e-Funktion folgen im nächsten Erklär-Level.",
  },
  {
    art: "erklaeren",
    id: "rc-e-tau",
    titel: "Wie schnell lädt der Kondensator?",
    lernziel: "Du erklärst, warum der Strom exponentiell sinkt, und nutzt die Zeitkonstante $\\tau = R \\cdot C$ mit den Werten 63 % und 37 %.",
    bloecke: [
      { typ: "text", text: "Der Strom sinkt zuerst steil und später immer langsamer. Das folgt aus $I = \\frac{U_{0} - U_{C}}{R}$. Der Strom ist so groß wie die Spannung, die dem Kondensator noch fehlt, geteilt durch $R$. Fehlt wenig, fließt wenig Strom, und es geht nur langsam weiter. In jeder Zeitspanne bleibt derselbe Bruchteil von dem übrig, was noch fehlt. Solche Verläufe heißen exponentiell.\nWie lange das dauert, hängt von zwei Bauteilen ab. Ein großer Widerstand lässt wenig Strom fließen. Ein großer Kondensator braucht viel Ladung, bis er voll ist. Beides macht das Laden langsamer. Die Zeitkonstante $\\tau$ fasst das zusammen." },
      { typ: "formel", tex: "\\tau = R \\cdot C", text: "Zeitkonstante. $R$ ist der Widerstand in $\\mathsf{\\Omega}$, $C$ die Kapazität in $\\mathsf{F}$, dann ist $\\tau$ in $\\mathsf{s}$. Es gilt $1\\,\\mathsf{\\Omega} \\cdot 1\\,\\mathsf{F} = 1\\,\\mathsf{s}$." },
      { typ: "formel", tex: "I(t) = \\frac{U_{0}}{R} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}", text: "Strom beim Laden. $t$ ist die Zeit seit dem Einschalten, $\\mathrm{e} \\approx 2{,}718$ die eulersche Zahl. Für die Spannung am Kondensator gilt $U_{C}(t) = U_{0} \\cdot \\left(1 - \\mathrm{e}^{-\\frac{t}{\\tau}}\\right)$." },
      { typ: "bild", bild: "rc-tau", unterschrift: "Verstelle $R$ und $C$ und beobachte die Kurve. Die Quelle hat $6\\,\\mathsf{V}$. Der Strom beginnt bei $I_{0} = \\frac{U_{0}}{R}$ und sinkt wie $\\mathrm{e}^{-\\frac{t}{\\tau}}$. Die gestrichelte Tangente an die Kurve bei $t = 0$ trifft die Zeitachse genau bei $\\tau$. Dort ist der Strom auf 37 % von $I_{0}$ gesunken." },
      { typ: "text", text: "Nach der Zeit $\\tau$ hat der Strom nur noch $\\frac{1}{\\mathrm{e}} \\approx 0{,}37$ seines Anfangswerts, und der Kondensator ist zu etwa 63 % geladen. Nach $2\\tau$ sind es 14 % und 86 %, nach $3\\tau$ noch 5 % und 95 %. Nach $5\\tau$ ist der Kondensator zu 99,3 % geladen, praktisch voll. Deshalb zeigt die Simulation immer $6\\tau$ an.\nDie Zeit, in der der Strom auf die Hälfte sinkt, ist kürzer als $\\tau$. Es ist die Halbwertszeit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2) \\approx 0{,}69 \\cdot \\tau$." },
      { typ: "merke", text: "Die Zeitkonstante $\\tau = R \\cdot C$ legt fest, wie schnell der Kondensator lädt. Nach $\\tau$ ist der Strom auf 37 % gesunken, und der Kondensator ist zu 63 % geladen, noch nicht voll. Voll ist er erst nach etwa $5\\tau$. Die Spannung $U_{0}$ steht nicht in $\\tau$. Sie ändert, wie groß der Strom ist, nicht wie schnell der Verlauf abläuft." },
    ],
    fragen: [
      {
        frage: "Du verdoppelst die Kapazität $C$ und lässt $R$ und $U_{0}$ gleich. Was ändert sich?",
        optionen: [
          "$\\tau$ wird doppelt so groß, der Anfangsstrom $I_{0}$ bleibt gleich.",
          "$\\tau$ bleibt gleich, der Anfangsstrom $I_{0}$ wird doppelt so groß.",
          "$\\tau$ und der Anfangsstrom $I_{0}$ werden beide doppelt so groß.",
        ],
        richtig: 0,
        erklaerung: "Es ist $\\tau = R \\cdot C$, also verdoppelt sich $\\tau$. Der Anfangsstrom $I_{0} = \\frac{U_{0}}{R}$ enthält $C$ nicht. Zu Beginn ist der Kondensator leer, und dann bestimmt nur der Widerstand den Strom. Ein größeres $C$ macht das Laden nur länger, weil mehr Ladung nötig ist.",
      },
      {
        frage: "Wie weit ist der Kondensator nach der Zeit $\\tau$ geladen?",
        optionen: [
          "Zu etwa 63 %, denn der Strom ist dann auf 37 % gesunken.",
          "Ganz, denn $\\tau$ ist die Zeit, die das Laden insgesamt dauert.",
          "Zur Hälfte, denn $\\tau$ ist die Zeit bis zur Hälfte.",
        ],
        richtig: 0,
        erklaerung: "Nach $\\tau$ fehlen noch $\\frac{1}{\\mathrm{e}} \\approx 37\\,\\%$ der Spannung, geladen sind also 63 %. Voll ist der Kondensator erst nach etwa $5\\tau$. Die Hälfte ist schon früher erreicht, nach $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2) \\approx 0{,}69 \\cdot \\tau$.",
      },
    ],
    kriterien: "Zeitkonstante $\\tau = R \\cdot C$, Verlauf $\\mathrm{e}^{-\\frac{t}{\\tau}}$ und die Werte 63 % und 37 % als Grundlage für die Level zu $\\tau$ (Einstellen, Fehlersuche). Das Widget zeigt den Strom für $R = 10$ bis $40\\,\\mathsf{k\\Omega}$ und $C = 50$ bis $200\\,\\mathsf{\\mu F}$ bei $6\\,\\mathsf{V}$, die Tangente bei $t = 0$ schneidet die Zeitachse bei $\\tau$. Einige Einstellungen ergeben $\\tau = 2{,}0\\,\\mathsf{s}$, das verlangt das Level „Die Zeitkonstante auf 2,0 s bringen“. Das ist gewollt: Die Erklärung zeigt das Prinzip, das Level verlangt das eigene Einstellen an der Simulation.",
  },
  {
    art: "erklaeren",
    id: "rc-e-entladen",
    titel: "Entladen: Strom und Spannung",
    lernziel: "Du erklärst, warum beim Entladen der Strom wie die Spannung am Kondensator abnimmt, und vergleichst Laden und Entladen.",
    bloecke: [
      { typ: "text", text: "Jetzt entlädst du den Kondensator. Die Quelle ist abgetrennt, der geladene Kondensator treibt den Strom allein. Er schiebt Ladung von einer Platte durch den Widerstand zur anderen. Der Strom fließt dabei in die entgegengesetzte Richtung wie beim Laden. Die Simulation zeigt nur die Stärke des Stroms.\nDie ganze Spannung $U_{C}$ des Kondensators liegt jetzt am Widerstand, es gilt also $U_{R} = U_{C}$. Damit ergibt sich für den Strom:" },
      { typ: "formel", tex: "I = \\frac{U_{C}}{R}", text: "Strom beim Entladen. Je kleiner $U_{C}$ wird, desto kleiner ist der Strom, und desto langsamer sinkt $U_{C}$ weiter." },
      { typ: "text", text: "Wieder bleibt in jeder Zeitspanne derselbe Bruchteil übrig. Das ist derselbe exponentielle Verlauf mit derselben Zeitkonstante $\\tau = R \\cdot C$. Dabei ist $U_{0}$ hier die Spannung, mit der der Kondensator startet. Es gilt $U_{C}(t) = U_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$ und $I(t) = \\frac{U_{0}}{R} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$." },
      { typ: "bild", bild: "rc-kurven", unterschrift: "Laden und Entladen im Vergleich. Die Zeit steht in Vielfachen von $\\tau$, die Größen als Anteil von $U_{0}$ und $I_{0}$. Beim Laden steigt $U_{C}$, und der Strom sinkt. Beim Entladen liegen $U_{C}$ und $I$ auf derselben Kurve." },
      { typ: "text", text: "Beim Laden ist $\\frac{U_{C}}{U_{0}} = 1 - \\frac{I}{I_{0}}$, denn $U_{R} + U_{C} = U_{0}$. Beim Entladen ist $\\frac{U_{C}}{U_{0}} = \\frac{I}{I_{0}}$, denn $I = \\frac{U_{C}}{R}$. Die Fläche unter der Kurve $I(t)$ ist in beiden Fällen die Ladung $Q = C \\cdot U_{0}$, die zum Kondensator fließt oder von ihm abfließt." },
      { typ: "merke", text: "Beim Entladen sinken $U_{C}$ und $I$ beide wie $\\mathrm{e}^{-\\frac{t}{\\tau}}$. Nach der Zeit $\\tau$ ist $U_{C}$ auf 37 % von $U_{0}$ gesunken. Beim Laden war der Kondensator nach $\\tau$ erst zu 63 % geladen. Der Strom ist in beiden Fällen nach $\\tau$ auf 37 % von $I_{0}$ gesunken." },
    ],
    fragen: [
      {
        frage: "Ein Kondensator ist auf $6{,}0\\,\\mathsf{V}$ geladen und entlädt sich über einen Widerstand. Wie groß ist $U_{C}$ nach der Zeit $\\tau$?",
        optionen: [
          "Etwa $2{,}2\\,\\mathsf{V}$, denn $U_{C}$ ist auf 37 % gesunken.",
          "Etwa $3{,}8\\,\\mathsf{V}$, denn nach $\\tau$ sind noch 63 % der Spannung übrig.",
          "$0\\,\\mathsf{V}$, denn nach $\\tau$ ist die Entladung abgeschlossen.",
        ],
        richtig: 0,
        erklaerung: "Beim Entladen gilt $U_{C}(t) = U_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$, nach $\\tau$ also $6{,}0\\,\\mathsf{V} \\cdot 0{,}37 \\approx 2{,}2\\,\\mathsf{V}$. Die 63 % gehören zum Laden: So viel ist der Kondensator nach $\\tau$ geladen. Ganz entladen ist er erst nach etwa $5\\tau$.",
      },
      {
        frage: "Warum liegen beim Entladen die Kurven von $\\frac{U_{C}}{U_{0}}$ und $\\frac{I}{I_{0}}$ aufeinander?",
        optionen: [
          "Der Strom ist immer proportional zur Spannung am Kondensator, denn $I = \\frac{U_{C}}{R}$.",
          "Strom und Spannung sind am Kondensator immer gleich groß, weil sie in derselben Schaltung liegen.",
          "Beim Entladen ist keine Quelle mehr da, deshalb sinken alle Größen gleich schnell.",
        ],
        richtig: 0,
        erklaerung: "Wegen $I = \\frac{U_{C}}{R}$ sind $I$ und $U_{C}$ proportional, und als Anteil ihres Anfangswerts haben sie denselben Verlauf. Volt und Ampere lassen sich nicht gleichsetzen, es kommt der Faktor $R$ dazu. Und dass keine Quelle da ist, erklärt nur, warum $U_{C}$ sinkt, nicht warum $I$ und $U_{C}$ zusammenpassen.",
      },
    ],
    kriterien: "Entladen als Gegenstück zum Laden vor den Messleveln: $I = \\frac{U_{C}}{R}$, gleiches $\\tau$, gleiche e-Funktion. Die feste Abbildung stellt Laden und Entladen gegenüber (63 % und 37 % nach $\\tau$). Die Fläche unter $I(t)$ als Ladung $Q = C \\cdot U_{0}$ bereitet die Gerätedaten vor. Die Fragen sind neu und verlangen keine Rechnung außer $6{,}0\\,\\mathsf{V} \\cdot 0{,}37$.",
  },
  {
    art: "erklaeren",
    id: "rc-e-gerade",
    titel: "Von der Kurve zur Geraden",
    lernziel: "Du erklärst, warum $\\ln(I)$ gegen $t$ eine Gerade ergibt, und bestimmst daraus die Zeitkonstante $\\tau$.",
    bloecke: [
      { typ: "text", text: "In der Messreihe hast du den Strom zu verschiedenen Zeiten abgelesen. Auf einer Kurve ist $\\tau$ schwer zu erkennen. Ein Trick macht daraus eine Gerade.\nBeim Entladen sinkt der Strom nach $I(t) = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$. Der natürliche Logarithmus ist die Umkehrung der e-Funktion, es gilt $\\ln(\\mathrm{e}^{x}) = x$. Außerdem macht er aus einem Produkt eine Summe. Wendest du ihn auf beide Seiten an, bleibt vom Exponenten nur ein einfacher Term. Den Logarithmus kannst du nur von einer Zahl nehmen. Deshalb setzt du $I$ in $\\mathsf{\\mu A}$ ein und rechnest mit der Zahl $\\frac{I}{\\mathsf{\\mu A}}$." },
      { typ: "formel", tex: "\\ln(I) = \\ln(I_{0}) - \\frac{1}{\\tau} \\cdot t", text: "Das ist eine Geradengleichung $y = b + m \\cdot x$ mit $y = \\ln(I)$ und $x = t$. Der Achsenabschnitt ist $b = \\ln(I_{0})$, die Steigung ist $m = -\\frac{1}{\\tau}$." },
      { typ: "bild", bild: "rc-gerade", unterschrift: "Verstelle $R$. Der Kondensator hat $C = 100\\,\\mathsf{\\mu F}$ und ist auf $6\\,\\mathsf{V}$ geladen, gemessen wird alle $1\\,\\mathsf{s}$ von $0\\,\\mathsf{s}$ bis $6\\,\\mathsf{s}$. Links siehst du $I$ gegen $t$, rechts $\\ln(I)$ gegen $t$. Die Punkte liegen auf einer Geraden. Das Steigungsdreieck zeigt, wie du die Steigung bestimmst." },
      { typ: "text", text: "Die Steigung bestimmst du mit einem Steigungsdreieck. Suche zwei Punkte auf der Geraden, am besten weit auseinander. Die Steigung ist der Unterschied von $\\ln(I)$ geteilt durch den Unterschied von $t$, also $m = \\frac{\\Delta \\ln(I)}{\\Delta t}$. Weil der Strom sinkt, ist $m$ negativ. Aus $m = -\\frac{1}{\\tau}$ folgt:" },
      { typ: "formel", tex: "\\tau = -\\frac{1}{m}", text: "Zeitkonstante. $m$ hat die Einheit $\\frac{1}{\\mathsf{s}}$, also hat $\\tau$ die Einheit $\\mathsf{s}$." },
      { typ: "merke", text: "So bestimmst du $\\tau$ aus der Messreihe.\n1. Trage $\\ln(I)$ gegen $t$ auf, mit $I$ in $\\mathsf{\\mu A}$.\n2. Lege eine Gerade durch die Punkte.\n3. Bestimme die Steigung $m$ mit einem Steigungsdreieck.\n4. Rechne $\\tau = -\\frac{1}{m}$.\nSehr kleine Ströme lassen sich schlecht ablesen. Die Auswertung lässt Ströme unter $1\\,\\mathsf{\\mu A}$ deshalb weg." },
    ],
    fragen: [
      {
        frage: "Die Punkte von $\\ln(I)$ gegen $t$ liegen auf einer Geraden mit der Steigung $m = -0{,}50\\,\\frac{1}{\\mathsf{s}}$. Wie groß ist $\\tau$?",
        optionen: ["$\\tau = 2{,}0\\,\\mathsf{s}$", "$\\tau = 0{,}50\\,\\mathsf{s}$", "$\\tau = 1{,}4\\,\\mathsf{s}$"],
        richtig: 0,
        erklaerung: "Es gilt $\\tau = -\\frac{1}{m} = \\frac{1}{0{,}50\\,\\frac{1}{\\mathsf{s}}} = 2{,}0\\,\\mathsf{s}$. Die Steigung selbst ist nicht $\\tau$, sondern bis aufs Vorzeichen sein Kehrwert. Die $1{,}4\\,\\mathsf{s}$ wären die Halbwertszeit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$, nicht die Zeitkonstante.",
      },
      {
        frage: "Zwei Kinder messen beim Entladen. Die Gerade von Kind A fällt steiler als die von Kind B. Was folgt daraus?",
        optionen: [
          "Bei Kind A ist $\\tau$ kleiner, denn der Strom sinkt bei ihm schneller ab.",
          "Bei Kind A ist $\\tau$ größer, denn eine größere Steigung heißt eine größere Zeitkonstante.",
          "Bei beiden ist $\\tau$ gleich, nur der Anfangsstrom $I_{0}$ unterscheidet sich.",
        ],
        richtig: 0,
        erklaerung: "Die Steigung ist $m = -\\frac{1}{\\tau}$. Eine steilere Gerade hat den größeren Betrag von $m$, also ein kleineres $\\tau$, und der Strom sinkt schneller. Der Anfangsstrom bestimmt nur, wo die Gerade bei $t = 0$ beginnt, nicht wie steil sie fällt.",
      },
    ],
    kriterien: "Vorbereitung auf das Level „Die Zeitkonstante aus der Entladekurve bestimmen“: Warum $\\ln(I)$ gegen $t$ eine Gerade ist, Steigungsdreieck und $\\tau = -\\frac{1}{m}$. Das Widget zeigt Messpunkte alle $1\\,\\mathsf{s}$ bei $C = 100\\,\\mathsf{\\mu F}$ und $R = 10$ bis $40\\,\\mathsf{k\\Omega}$ (in Schritten von $5\\,\\mathsf{k\\Omega}$, der $22\\,\\mathsf{k\\Omega}$ des Messlevels kommt nicht vor). Die Fragen sind neu; die Verständnisfrage des Messlevels prüft weiter, warum der Logarithmus aus der Exponentialkurve eine Gerade macht.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;
export const KURS: KursDef = {
  beschreibung: "Wie schnell lädt sich ein Kondensator? Du sagst voraus, misst, suchst Fehler und bestimmst die Zeitkonstante.",
  kapitel: [
    {
      id: "rc-zeitkonstante",
      titel: "Die Zeitkonstante",
      lernziel: "Du weißt, dass $\\tau = R \\cdot C$ die Geschwindigkeit des Ladens bestimmt, und kannst sie einstellen und aufspüren.",
      level: [nach("rc-1-vorhersage"), erkl("rc-e-laden"), erkl("rc-e-tau"), nach("rc-2-zeitkonstante"), nach("rc-4-fehlersuche")],
    },
    {
      id: "rc-messen",
      titel: "Messen und auswerten",
      lernziel: "Du misst den Entladestrom und bestimmst $\\tau$ aus der Geraden $\\ln(I)$ gegen $t$.",
      level: [erkl("rc-e-entladen"), nach("rc-6-messgeraet-ablesen"), nach("rc-3-messreihe"), erkl("rc-e-gerade"), nach("rc-5-tau-aus-ln")],
    },
  ],
};
