// Level für den Kurs „Laden und Entladen“ (Plan, Abschnitt S5): Zustandslevel (Zeitkonstante einstellen), Messreihe und Ergebnislevel
// (τ aus ln(I) gegen t beim Entladen). Der Selbsttest prüft die Level gegen ihre Musterlösung.
// Messen heißt hier ablesen: In den Leveln mit Zustand `ablesen` (1 großzügig, 2 genau) liest das Kind I am Strommesser (Zeigerinstrument in µA mit selbstgewähltem
// Messbereich) ab und trägt es in µA ein; die Zahlen für I, U_C und τ stehen dort nirgends im Panel.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K } from "./physik";

/** Zeitkonstante des Ergebnislevels: R = 33 kΩ, C = 100 µF */
export const RC_TAU_ENTLADEN = 33e3 * 1e-4;
/** Zeitkonstante des Spannungs-Messauftrags: R = 27 kΩ, C = 100 µF */
export const RC_TAU_SPANNUNG = 27e3 * 1e-4;

export const RC_LEVEL: KursLevel[] = [
  {
    id: "rc-2-zeitkonstante",
    anknuepfung: "Die Zeitkonstante $\\tau = R \\cdot C$ bestimmt das Tempo. Jetzt stellst du sie selbst ein.",
    titel: "Die Zeitkonstante auf 2,0 s bringen",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator wird über den Widerstand geladen. Stelle den Aufbau so ein, dass die Zeitkonstante $\\tau = 2{,}0\\,\\mathsf{s}$ beträgt. Der Widerstand und der Kondensator sind frei, es gibt mehrere Wege. Prüfe es an der Kurve: Nach $\\tau$ ist der Strom auf etwa $37\\,\\%$ gesunken.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Stelle $R$ und $C$ so ein, dass $\\tau = 2{,}0\\,\\mathsf{s}$ ist. Rechne vorher, es gibt mehrere Wege.", regler: ["R", "C"], bild: "rc-schaltung" },
        { titel: "Prüfen", text: "Starte den Ablauf. Ist der Strom nach $2{,}0\\,\\mathsf{s}$ auf etwa $37\\,\\%$ gesunken?", regler: ["tempo"], bild: "rc-i" },
      ],
    },
    setup: { start: { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1, fenster: 10, neutral: 1 }, gesperrt: ["U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
    anzeigen: ["rc-schaltung", "rc-i"],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "tau", wert: 2, tol: 0.1, beschreibung: "Die Zeitkonstante ist 2,0 s (auf 0,1 s genau)" }],
    },
    tipps: [
      "Halte bei $t = 2{,}0\\,\\mathsf{s}$ an, zum Beispiel mit „Einzelschritt“. Ist der Strom dann noch mehr oder weniger als $37\\,\\%$ vom Anfangswert?",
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
    zusatz: true,
    anknuepfung: "Aus $\\ln(I)$ gegen $t$ wird eine Gerade mit der Steigung $-\\frac{1}{\\tau}$. Jetzt wertest du selbst so aus.",
    titel: "Die Zeitkonstante aus der Entladekurve bestimmen",
    sim: "rc-kreis",
    aufgabe: "Miss eine Entladung mit neuem Widerstand: mindestens sechs Zeiten, etwa alle $1{,}5\\,\\mathsf{s}$. Halte an, tippe auf „Messwert übernehmen“ und trage $I$ in µA ein. Bestimme aus der Geraden $\\ln(I)$ gegen $t$ die Zeitkonstante $\\tau$.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Miss mindestens sechs Zeiten, etwa alle $1{,}5\\,\\mathsf{s}$. Halte an, tippe auf „Messwert übernehmen“ und trag $I$ in µA ein.", regler: ["tempo"], bild: "rc-messer" }],
      auswerten: "Bestimme aus der Geraden $\\ln(I)$ gegen $t$ die Zeitkonstante $\\tau$ und gib sie in s an.",
    },
    setup: { start: { R: 33e3, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 2 }, gesperrt: ["R", "C", "U0", "entladen", "ablesen"], schema: false, werkzeuge: ["kurven", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["lnI-t"], ergebnisVerbergen: true },
    anzeigen: ["rc-schaltung", "rc-messer"],
    ziel: { typ: "ergebnis", groesse: "τ", wert: RC_TAU_ENTLADEN, relTol: 0.05, einheit: "s", auswertung: "lnI-t", mindest: 6 },
    tipps: [
      "Halte den Ablauf mit „Pause“ an, übernimm die Einstellung und lies $I$ am Strommesser ab, bevor der Ablauf weiterläuft. Nimm Werte vom Anfang bis etwa $8\\,\\mathsf{s}$, später ist der Strom zu klein zum genauen Ablesen. Der Strommesser zeigt µA.",
      "Der Strom sinkt wie $I = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$. Dann ist $\\ln(I) = \\ln(I_{0}) - \\frac{t}{\\tau}$, also eine Gerade.",
      "Die Steigung der Geraden ist $-\\frac{1}{\\tau}$. Löse nach $\\tau$ auf: $\\tau = -\\frac{1}{\\text{Steigung}}$.",
    ],
    fragen: { vorher: "Du trägst $\\ln(I)$ gegen $t$ auf. Welche Form hat die Kurve: Gerade oder Bogen?" },
    kriterien: "Ergebnis innerhalb von 5 % von $\\tau = R \\cdot C = 3{,}3\\,\\mathsf{s}$. $I$ wird am Strommesser abgelesen (Toleranz ein halber Teilstrich, der Messbereich passt sich an); im schlechtesten Fall bleibt $\\tau$ innerhalb der Toleranz. Zeitkonstante, Halbwertszeit und ihre Markierungen stehen im Panel nicht.",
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
    musterloesung: { messreihe: [0, 1.5, 3, 4.5, 6, 7.5].map((t) => ({ t })) },
  },
  {
    id: "rc-1-vorhersage",
    anknuepfung: "Du willst wissen, wie lange es dauert, bis ein Kondensator leer ist. Schau zuerst beim Füllen zu: Was bestimmt, wie schnell er voll ist?",
    titel: "Vorhersage: Doppelter Widerstand",
    sim: "rc-kreis",
    aufgabe: "Ein Kondensator mit $100\\,\\mathsf{\\mu F}$ wird über einen Widerstand von $10\\,\\mathsf{k\\Omega}$ geladen. Du verdoppelst den Widerstand. Entscheide zuerst, was passiert. Probiere es dann in der Simulation aus und begründe.",
    ablauf: {
      vermuten: "Ein Kondensator mit $100\\,\\mathsf{\\mu F}$ wird über $10\\,\\mathsf{k\\Omega}$ geladen. Du verdoppelst gleich den Widerstand.",
      tun: [{ titel: "Ausprobieren", text: "Stelle den Widerstand auf $20\\,\\mathsf{k\\Omega}$ und starte. Vergleiche die Kurve mit der gestrichelten vom Anfang.", regler: ["R", "tempo"], bild: "rc-u" }],
    },
    setup: { start: { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1, fenster: 10, neutral: 1 }, gesperrt: ["C", "U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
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
        rueckmeldungen: [
          null,
          "Der Widerstand speichert keine Ladung. Die Ladung sitzt auf den Platten des Kondensators. Überlege, was der Widerstand mit dem Strom macht.",
          "Die Quelle behält ihre Spannung, ihr Regler ist fest. Schau, ob $U_{C}$ am Ende in beiden Fällen denselben Wert erreicht.",
        ],
        erklaerung: "Bei gleicher Spannung fließt durch den doppelten Widerstand nur der halbe Strom. Am Ende muss dieselbe Ladung im Kondensator sein, also dauert es doppelt so lange.",
      },
    },
    tipps: [
      "Stelle den Widerstand höher und starte. Vergleiche die neue Kurve mit der gestrichelten vom Anfang.",
      "Bei gleicher Spannung gilt $I = \\frac{U}{R}$. Ein größerer Widerstand ändert also die Stromstärke.",
      "Vergleiche, wann $U_{C}$ bei $10\\,\\mathsf{k\\Omega}$ und bei $20\\,\\mathsf{k\\Omega}$ etwa $4\\,\\mathsf{V}$ erreicht.",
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
    anknuepfung: "Behauptet ist: In gleichen Zeiten sinkt der Strom um denselben Faktor. Prüfe das mit eigenen Messwerten über die ganze Entladung.",
    titel: "Eine Messreihe beim Entladen aufnehmen",
    sim: "rc-kreis",
    aufgabe: "Miss die Entladung möglichst bei $0$, $1$, $2$, $3$, $4$ und $5\\,\\mathsf{s}$: Die Uhr steht am Anfang, mit „Einzelschritt“ rückst du sie weiter. Tippe jeweils auf „Messwert übernehmen“, lies $I$ ab und trage den Wert in µA ein.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Miss bei $0$, $1$, $2$, $3$, $4$ und $5\\,\\mathsf{s}$. „Einzelschritt“ rückt die Uhr weiter. Tippe jeweils auf „Messwert übernehmen“ und trag $I$ in µA ein.", regler: ["tempo"], bild: "rc-messer" }],
    },
    setup: { start: { R: 22e3, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 1 }, gesperrt: ["R", "C", "U0", "entladen", "ablesen"], schema: false, werkzeuge: ["kurven", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["i-t", "I-t-exp"], ergebnisVerbergen: true },
    anzeigen: ["rc-schaltung", "rc-messer"],
    ziel: { typ: "messreihe", spalte: "t", von: 0, bis: 6, n: 6, beschreibung: "Mindestens sechs verschiedene Zeiten zwischen 0 s und 6 s" },
    tipps: [
      "Halte den Ablauf an, bevor du abliest. Sonst wandert der Zeiger weiter.",
      "Zwischen je zwei Messzeiten müssen mindestens $0{,}88\\,\\mathsf{s}$ liegen. So verteilst du die Werte über die ganze Kurve.",
      "Zum Beispiel bei $0\\,\\mathsf{s}$, $1\\,\\mathsf{s}$, $2\\,\\mathsf{s}$, $3\\,\\mathsf{s}$, $4\\,\\mathsf{s}$ und $5\\,\\mathsf{s}$.",
    ],
    lernziel: "Du nimmst eine Messreihe auf, die die ganze Kurve abdeckt.",
    fragen: { nachher: "Wähle im Reiter „Diagramm“ nacheinander beide Kurven: Welche passt besser zu deinen Punkten, und woran siehst du das? Teile dann den Wert bei $2\\,\\mathsf{s}$ durch den bei $0\\,\\mathsf{s}$ und den bei $4\\,\\mathsf{s}$ durch den bei $2\\,\\mathsf{s}$. Was fällt auf?" },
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
    kriterien: "Messreihe mit verschiedenen Zeiten; gezählt wird eine Zeile erst, wenn $I$ am Strommesser abgelesen und eingetragen ist (Toleranz zwei Teilstriche). Modellvergleich: Die Auswertung bietet eine Gerade und eine Exponentialkurve für $I$ gegen $t$ an. Die Gerade liegt sichtbar daneben, die Kurve geht durch die Punkte. Auch der gleiche Faktor in gleichen Zeiten spricht für die exponentielle Regression $I(t) = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$.",
    musterloesung: { messreihe: [0, 1, 2, 3, 4, 5].map((t) => ({ t })) },
  },
  {
    id: "rc-4-fehlersuche",
    anknuepfung: "Einstellen und Messen klappen. Findest du auch heraus, warum ein Aufbau nicht tut, was er soll?",
    zusatz: true,
    titel: "Fehlersuche: Das Laden dauert zu lange",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator soll in etwa einer Sekunde laden. Geplant ist ein Aufbau mit dem Widerstand $10\\,\\mathsf{k\\Omega}$ und der Zeitkonstante $\\tau = 1{,}0\\,\\mathsf{s}$. Im Aufbau lädt er aber viel zu langsam. Der Aufbau weicht irgendwo vom Plan ab. Alle Regler sind frei. Finde die Abweichung, stelle den Plan her und nenne den Fehler.",
    ablauf: {
      tun: [{ titel: "Fehler finden", text: "Geplant sind $R = 10\\,\\mathsf{k\\Omega}$ und $\\tau = 1{,}0\\,\\mathsf{s}$, doch das Laden dauert zu lange. Finde die Abweichung und stelle den Plan her.", bild: "rc-u" }],
    },
    setup: { start: { R: 1e4, C: 4.7e-4, U0: 6, entladen: false, tempo: 1, fenster: 6, neutral: 1 }, gesperrt: [], schema: false, werkzeuge: ["kurven"] },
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
      "Halte bei $t = 1{,}0\\,\\mathsf{s}$ an. Nach dem Plan wäre der Strom dann auf $37\\,\\%$ gesunken. Was siehst du?",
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
    anknuepfung: "Du kannst $\\tau$ einstellen. Im Labor siehst du aber keine fertige Kurve: Den Ladestrom liest du an einem Zeigerinstrument ab.",
    titel: "Am Messgerät: den Ladestrom ablesen",
    sim: "rc-kreis",
    aufgabe: "Der Kondensator wird geladen. Miss den Strom zu drei Zeiten zwischen $0\\,\\mathsf{s}$ und $6\\,\\mathsf{s}$: Halte an, tippe auf „Messwert übernehmen“, lies $I$ ab und trage ihn in µA ein, mit mindestens $1{,}9\\,\\mathsf{s}$ Abstand. Sieh dir danach die Kurve durch deine Punkte an: Nach welcher Zeit ist der Strom laut Auswertung auf $37\\,\\%$ gesunken?",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss $I$ zu drei Zeiten von $0$ bis $6\\,\\mathsf{s}$, mindestens $1{,}9\\,\\mathsf{s}$ auseinander. Halte an, tippe auf „Messwert übernehmen“ und trag $I$ in µA ein.", regler: ["tempo"], bild: "rc-messer", bis: [{ messung: { spalte: "t", n: 3, von: 0, bis: 6 }, beschreibung: "Drei abgelesene Stromstärken zu verschiedenen Zeiten", offen: "Miss den Strom zu drei verschiedenen Zeiten zwischen 0 s und 6 s" }] },
        { titel: "Kurve ansehen", text: "Sieh dir die Kurve durch deine Punkte an. Nach welcher Zeit ist der Strom auf $37\\,\\%$ gesunken?", regler: [], bild: "auswertung" },
      ],
    },
    setup: { start: { R: 47e3, C: 1e-4, U0: 6, entladen: false, tempo: 1, ablesen: 1 }, gesperrt: ["R", "C", "U0", "entladen", "ablesen"], schema: false, werkzeuge: ["kurven", "tabelle", "auswertung"], auswertungen: ["I-t-exp"] },
    anzeigen: ["rc-schaltung", "rc-messer"],
    ziel: { typ: "messreihe", spalte: "t", von: 0, bis: 6, n: 3, beschreibung: "Drei abgelesene Stromstärken zu verschiedenen Zeiten zwischen 0 s und 6 s" },
    tipps: [
      "Mit „Einzelschritt“ stellst du die Zeit genau ein, der Zeiger steht danach still. Erst dann übernimmst du die Einstellung und liest ab.",
      "Der Messbereich steht unter dem Gerät, zum Beispiel „0 bis 500 µA“. Der Wert eines kleinen Strichs ist der Abstand zweier Zahlen geteilt durch die Zahl der kleinen Striche dazwischen.",
      "Lies den Wert an der Spitze des Zeigers ab, auch zwischen zwei Strichen. Trage ihn in µA ein, mit Komma als Dezimalzeichen. Das Gerät zeigt µA, die Eingabe erwartet µA.",
    ],
    lernziel: "Du liest die Stromstärke beim Laden an einem Zeigerinstrument ab und ermittelst mit einer exponentiellen Regression den Zusammenhang zwischen Zeit und Strom.",
    fragen: { vorher: "Der Strommesser wählt seinen Messbereich selbst. Warum hilft das beim genauen Ablesen?", nachher: "Nach der Zeit $\\tau$ aus der Auswertung sollen noch $37\\,\\%$ vom Anfangsstrom fließen. Rechne diesen Wert aus und vergleiche mit deinen Messwerten: Passt er zu ihren Zeiten?" },
    verstaendnis: {
      frage: "Der Strommesser hat den Messbereich bis $100\\,\\mathsf{\\mu A}$ mit 50 kleinen Strichen. Der Zeiger steht auf dem 15. Strich. Welche Stromstärke liest du ab?",
      optionen: ["$30\\,\\mathsf{\\mu A}$", "$15\\,\\mathsf{\\mu A}$", "$0{,}15\\,\\mathsf{\\mu A}$"],
      richtig: 0,
      erklaerung: "Ein kleiner Strich ist $\\frac{100\\,\\mathsf{\\mu A}}{50} = 2\\,\\mathsf{\\mu A}$ wert. Der 15. Strich liegt bei $15 \\cdot 2\\,\\mathsf{\\mu A} = 30\\,\\mathsf{\\mu A}$. Die Zahl der Striche allein ist noch keine Stromstärke, erst der Wert eines Striches macht daraus eine.",
    },
    kriterien: "Angeleitetes Ladeexperiment und Einstieg in das Messen am Zeigerinstrument: $I$ kommt nicht mehr automatisch in die Tabelle, das Kind liest am Strommesser ab (in µA, Messbereich 1, 2 oder 5 mal Zehnerpotenz, vom Gerät gewählt). Die Toleranz sind zwei Teilstriche. Gezählt werden drei abgelesene Messungen zu verschiedenen Zeiten zwischen $0\\,\\mathsf{s}$ und $6\\,\\mathsf{s}$. Widerstand und Kondensator sind fest. Die Auswertung legt eine Exponentialkurve durch die Werte (t-I-Zusammenhang).",
    musterloesung: { messreihe: [0, 2, 4].map((t) => ({ t })) },
  },
  {
    id: "rc-7-halbieren",
    titel: "Vorhersage: Wann ist er leer?",
    sim: "rc-kreis",
    anknuepfung: "Beim Laden fehlte am Ende immer weniger. Nun läuft es rückwärts: Wird der Kondensator beim Entladen irgendwann ganz leer?",
    aufgabe: "Ein geladener Kondensator entlädt sich über einen Widerstand. Sage zuerst voraus. Starte dann den Ablauf oder gehe mit „Einzelschritt“ bis $1{,}4\\,\\mathsf{s}$ und $2{,}8\\,\\mathsf{s}$ und vergleiche jeweils die Stromstärke $I$.",
    ablauf: {
      vermuten: "Ein geladener Kondensator entlädt sich über einen Widerstand. Gleich vergleichst du die Stromstärke $I$ zu verschiedenen Zeiten.",
      tun: [{ titel: "Ausprobieren", text: "Starte den Ablauf oder gehe mit „Einzelschritt“ bis $1{,}4\\,\\mathsf{s}$ und $2{,}8\\,\\mathsf{s}$. Vergleiche jeweils die Stromstärke $I$.", regler: ["tempo"], bild: "rc-schaltung" }],
    },
    setup: { start: { R: 2e4, C: 1e-4, U0: 6, entladen: true, tempo: 1, neutral: 1 }, gesperrt: ["R", "C", "U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
    anzeigen: ["rc-schaltung", "rc-i"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Nach etwa $1{,}4\\,\\mathsf{s}$ ist der Strom auf die Hälfte gesunken. Wie groß ist er nach weiteren $1{,}4\\,\\mathsf{s}$?",
        optionen: ["Null, der Kondensator ist dann ganz leer", "Noch ein Viertel vom Anfangswert", "Noch ein Drittel vom Anfangswert"],
        richtig: 1,
      },
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Je weniger Ladung noch da ist, desto kleiner ist der Strom und desto langsamer geht es weiter.",
          "In jeder Sekunde fließt gleich viel Ladung ab, nur ein kleiner Rest wird zuletzt nicht mehr angezeigt.",
          "Der Widerstand wird mit der Zeit größer und lässt deshalb immer weniger Strom durch den Kreis.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Vergleiche, um wie viel der Strom in den ersten $1{,}4\\,\\mathsf{s}$ und in den nächsten $1{,}4\\,\\mathsf{s}$ sinkt. Flösse je Sekunde gleich viel ab, wäre der Strom konstant.",
          "Der Widerstand ist ein festes Bauteil. Sein Wert bleibt während der ganzen Entladung gleich.",
        ],
        erklaerung: "Der Kondensator treibt den Strom selbst. Sinkt seine Ladung, sinkt seine Spannung und damit der Strom. Flösse je Sekunde gleich viel ab, wäre der Strom konstant. Der Widerstand ändert seinen Wert nicht.",
      },
    },
    tipps: [
      "Lies den Strom am Anfang ab. Halte dann bei $1{,}4\\,\\mathsf{s}$ an und vergleiche.",
      "Vergleiche nicht, um wie viel der Strom gesunken ist, sondern welcher Anteil übrig ist.",
      "Teile den Wert bei $2{,}8\\,\\mathsf{s}$ durch den Wert bei $1{,}4\\,\\mathsf{s}$ und dann den Wert bei $1{,}4\\,\\mathsf{s}$ durch den Anfangswert. Vergleiche die beiden Zahlen.",
    ],
    lernziel: "Du erkennst am Versuch, dass in gleichen Zeiten derselbe Anteil der Stromstärke verschwindet.",
    verstaendnis: {
      frage: "Wie groß ist der Strom nach $4{,}2\\,\\mathsf{s}$, also nach drei solchen Zeitspannen?",
      optionen: ["Etwa ein Achtel vom Anfangswert", "Etwa ein Sechstel vom Anfangswert", "Null, drei Halbierungen genügen"],
      richtig: 0,
      erklaerung: "Halbieren heißt jedes Mal: die Hälfte vom Rest. Ein Sechstel entstünde, wenn man Nenner addiert. Und dreimal halbieren lässt immer noch etwas übrig.",
    },
    kriterien: "Kernphänomen zur Leitfrage. Aufgegriffene Fehlvorstellung: Der Strom sinke gleichmäßig auf null. Gewertet wird die Begründung.",
    musterloesung: { vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "rc-9-ladung",
    zusatz: true,
    titel: "Einen Ladungsspeicher planen",
    sim: "rc-kreis",
    anknuepfung: "Die Fläche unter $I(t)$ ist die Ladung, und es gilt $Q = C \\cdot U_{0}$. Jetzt planst du selbst einen Speicher.",
    aufgabe: "Ein Speicher für ein Blinklicht soll beim Entladen $2{,}4\\,\\mathsf{mC}$ durch den Widerstand schicken, anfangs mit $0{,}20\\,\\mathsf{mA}$. Rechne zuerst, welche Werte du brauchst, und stelle sie dann ein.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Beim Entladen sollen $2{,}4\\,\\mathsf{mC}$ fließen, anfangs mit $0{,}20\\,\\mathsf{mA}$. Rechne zuerst, dann stelle $R$, $C$ und die Spannung ein.", regler: ["R", "C", "U0"], bild: "rc-schaltung" },
        { titel: "Prüfen", text: "Starte die Entladung. Prüfe den Strom am Anfang und am Ende die geflossene Ladung $Q$.", regler: ["tempo"], bild: "rc-schaltung" },
      ],
    },
    setup: { start: { R: 1e4, C: 1e-4, U0: 6, entladen: true, tempo: 1, neutral: 1 }, gesperrt: ["entladen"], schema: false, werkzeuge: ["kurven"] },
    anzeigen: ["rc-schaltung", "rc-i"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "Q", wert: 2.4e-3, tol: 5e-5, beschreibung: "Die ganze Ladung Q = C · U₀ soll 2,4 mC sein" },
        { groesse: "I0", wert: 2e-4, tol: 5e-6, beschreibung: "Der Strom am Anfang soll 0,20 mA sein" },
      ],
    },
    tipps: [
      "Welche Größen bestimmen die gespeicherte Ladung, welche den Strom am Anfang?",
      "Es gilt $Q = C \\cdot U_{0}$ und $I_{0} = \\frac{U_{0}}{R}$. Wähle zuerst die Spannung, dann folgen $C$ und $R$.",
      "Zum Beispiel mit $U_{0} = 8\\,\\mathsf{V}$:\n$C = \\frac{2{,}4\\,\\mathsf{mC}}{8\\,\\mathsf{V}}$ und $R = \\frac{8\\,\\mathsf{V}}{0{,}20\\,\\mathsf{mA}}$\nRechne mit $1\\,\\mathsf{mC} = 0{,}001\\,\\mathsf{C}$ und $1\\,\\mathsf{mA} = 0{,}001\\,\\mathsf{A}$.\nZum Umrechnen: $0{,}0002\\,\\mathsf{F} = 200\\,\\mathsf{\\mu F}$ und $30000\\,\\mathsf{\\Omega} = 30\\,\\mathsf{k\\Omega}$.",
    ],
    lernziel: "Du legst Spannung, Kapazität und Widerstand so fest, dass Ladung und Anfangsstrom vorgegebene Werte haben.",
    verstaendnis: {
      frage: "Du verdoppelst nur den Widerstand. Was passiert mit der Fläche unter der Kurve $I(t)$?",
      optionen: [
        "Sie bleibt gleich: Der Strom ist kleiner, fließt aber entsprechend länger.",
        "Sie halbiert sich: Bei halbem Strom fließt insgesamt nur halb so viel Ladung.",
        "Sie verdoppelt sich: Die Entladung dauert länger, also fließt mehr Ladung.",
      ],
      richtig: 0,
      erklaerung: "Die Fläche ist die Ladung $Q = C \\cdot U_{0}$, darin steht $R$ nicht. Der Strom allein oder die Dauer allein sagt noch nichts, erst beides zusammen ergibt die Fläche.",
    },
    kriterien: "Mehrere Wege sind richtig. Aufgegriffene Fehlvorstellung: Ein größerer Widerstand ändere die gespeicherte Ladung.",
    musterloesung: { zustand: { U0: 8, C: 3e-4, R: 4e4 } },
  },
  {
    id: "rc-8-kapazitaet",
    titel: "Messauftrag: Kondensator ohne Aufdruck",
    sim: "rc-kreis",
    anknuepfung: "Bei bekannten Bauteilen kannst du alles vorhersagen. Nun ist der Aufdruck eines Kondensators nicht mehr lesbar. Seine Entladung verrät ihn.",
    aufgabe: "Wie groß ist die Kapazität $C$ dieses Kondensators? Du hast ein Netzgerät, Widerstände nach Wahl, einen Strommesser mit Zeiger und eine Stoppuhr. Miss eine eigene Entladung, werte sie aus und gib $C$ in µF an.",
    ablauf: {
      tun: [
        { titel: "Aufbauen", text: "Stelle Widerstand und Spannung nach deinem Messplan ein.", regler: ["R", "U0"], bild: "rc-schaltung" },
        { titel: "Messen", text: "Miss eine Entladung mit mindestens fünf Werten ab $1\\,\\mathsf{\\mu A}$. Halte an, tippe auf „Messwert übernehmen“ und trag $I$ in µA ein.", regler: ["entladen", "tempo"], bild: "rc-messer" },
      ],
      auswerten: "Bestimme aus deiner Messreihe die Kapazität $C$ und gib sie in µF an. Es gilt $\\tau = R \\cdot C$.",
    },
    messauftrag: true,
    messplan: [
      {
        frage: "Was musst du messen, um $C$ zu bestimmen?",
        optionen: ["die Stromstärke zu vielen Zeiten einer Entladung", "nur den Anfangsstrom bei vielen Spannungen", "die Zeit, bis gar kein Strom mehr fließt"],
        richtig: 0,
        erklaerung: "Der Anfangsstrom $I_{0} = \\frac{U_{0}}{R}$ enthält $C$ nicht. Und eine Zeit, nach der gar nichts mehr fließt, gibt es nicht: Du würdest nur messen, wann dein Gerät nichts mehr anzeigt.",
      },
      {
        frage: "Welchen Widerstand wählst du?",
        optionen: ["einen großen, damit das Ablesen Zeit hat", "einen kleinen, damit alles schnell vorbei ist", "egal, das Tempo legt nur der Kondensator fest"],
        richtig: 0,
        erklaerung: "Das Tempo legt $R \\cdot C$ fest, also auch der Widerstand. Ist er klein, ist die Entladung vorbei, bevor du abgelesen hast.",
      },
      {
        frage: "Was lässt du während einer Messreihe unverändert?",
        optionen: ["Widerstand und Startspannung", "Stromstärke und Ablesezeit", "Messzeit und Messbereich"],
        richtig: 0,
        erklaerung: "Strom und Zeit sind gerade die Größen, die du misst. Den Messbereich wählt das Gerät selbst. Ändern sich Widerstand oder Spannung, gehören die Werte zu verschiedenen Kurven.",
      },
    ],
    setup: { start: { R: 5e3, U0: 9, entladen: true, tempo: 1, ablesen: 2, unbekannt: 1 }, gesperrt: ["ablesen", "unbekannt"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["c-lnI"], ergebnisVerbergen: true },
    anzeigen: ["rc-schaltung", "rc-messer"],
    ziel: { typ: "ergebnis", groesse: "C", wert: K.cX, relTol: 0.08, einheit: "F", anzeige: { einheit: "µF", faktor: 1e6 }, auswertung: "c-lnI", mindest: 5 },
    tipps: [
      "Starte die Entladung und beobachte den Zeiger. Fällt er zu schnell zum Ablesen, wähle einen anderen Widerstand. Mit „Einzelschritt“ rückt die Stoppuhr um $1\\,\\mathsf{s}$ vor.",
      "Die Zeitkonstante $\\tau$ ist die Zeit, nach der noch 37 % des Anfangsstroms fließen. Genauer bekommst du sie aus der Auswertung mit $\\tau = -\\frac{1}{m}$, dabei ist $m$ die Steigung. Dann gilt $C = \\frac{\\tau}{R}$.",
      "Ein Beispiel mit anderen Werten: $m = -0{,}25\\,\\frac{1}{\\mathsf{s}}$ und $R = 20\\,\\mathsf{k\\Omega} = 20000\\,\\mathsf{\\Omega}$ ergeben\n$C = \\frac{4\\,\\mathsf{s}}{20000\\,\\mathsf{\\Omega}} = 0{,}0002\\,\\mathsf{F} = 200\\,\\mathsf{\\mu F}$",
    ],
    fragen: { nachher: "Wo steckt bei dir die größte Unsicherheit: beim Ablesen der Zeit, beim Ablesen kleiner Zeigerausschläge oder im Wert des Widerstands?" },
    lernziel: "Du bestimmst eine unbekannte Kapazität aus einer selbst geplanten und aufgenommenen Entladung.",
    verstaendnis: {
      frage: "Ein echter Widerstand darf um 5 % vom Aufdruck abweichen. Seiner ist in Wahrheit 5 % größer. Was passiert mit deinem berechneten $C$?",
      optionen: [
        "Es kommt etwa 5 % zu groß heraus, weil du durch ein zu kleines $R$ teilst.",
        "Es kommt etwa 5 % zu klein heraus, weil du durch ein zu großes $R$ teilst.",
        "Es bleibt richtig, weil du $\\tau$ gemessen hast und $R$ darin schon steckt.",
      ],
      richtig: 0,
      erklaerung: "Gemessen wird $\\tau$, gerechnet wird $C = \\frac{\\tau}{R}$ mit dem aufgedruckten Wert. Der ist hier kleiner als der wahre, nicht größer. Dass $R$ in $\\tau$ steckt, hilft nicht: Beim Teilen brauchst du seinen Wert.",
    },
    kriterien: "Messauftrag: nur Ablesen und Stoppuhr, die Kapazität (270 µF) steht nirgends. Widerstand und Spannung sind frei, ein zu kleiner Widerstand macht die Entladung zu schnell. Die Auswertung verlangt mindestens fünf Werte ab 1 µA und zeigt nur die Steigung. Auch die Ablesung der 37-%-Zeit führt zum Ziel, die Zahl muss zur eigenen Geraden passen.",
    musterloesung: { messreihe: [0, 4, 8, 12, 16, 20].map((t) => ({ R: 39e3, t })) },
  },
  {
    id: "rc-10-viertel",
    zusatz: true,
    titel: "Auf ein Viertel in 3,0 Sekunden",
    sim: "rc-kreis",
    anknuepfung: "Die Halbwertszeit ist $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$. Nun stellst du einen Aufbau nach einer Vorgabe ein.",
    aufgabe: "Beim Entladen soll die Spannung am Kondensator nach genau $3{,}0\\,\\mathsf{s}$ auf ein Viertel gefallen sein. Rechne zuerst, welche Zeitkonstante du brauchst, und stelle dann $R$ und $C$ ein. Prüfe mit der Kurve.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Beim Entladen soll $U_{C}$ nach $3{,}0\\,\\mathsf{s}$ auf ein Viertel gefallen sein. Rechne zuerst die Zeitkonstante, dann stelle $R$ und $C$ ein.", regler: ["R", "C"], bild: "rc-u" },
        { titel: "Prüfen", text: "Starte die Entladung. Ist $U_{C}$ nach $3{,}0\\,\\mathsf{s}$ auf ein Viertel gefallen?", regler: ["tempo"], bild: "rc-u" },
      ],
    },
    setup: { start: { R: 1e4, C: 1e-4, U0: 8, entladen: true, tempo: 1, fenster: 8, neutral: 1 }, gesperrt: ["U0", "entladen"], schema: false, werkzeuge: ["kurven"] },
    anzeigen: ["rc-schaltung", "rc-u"],
    ziel: { typ: "zustand", bedingungen: [{ groesse: "halbwert", wert: 1.5, tol: 0.03, beschreibung: "Die Spannung ist nach 3,0 s auf ein Viertel gefallen" }] },
    tipps: [
      "Ein Viertel ist zweimal nacheinander die Hälfte.",
      "Nach jeder Halbwertszeit halbiert sich $U_{C}$, und es gilt $T_{\\frac{1}{2}} = R \\cdot C \\cdot \\ln(2)$.",
      "Es ist $T_{\\frac{1}{2}} = 1{,}5\\,\\mathsf{s}$, also\n$\\tau = \\frac{1{,}5\\,\\mathsf{s}}{\\ln(2)}$\nRechne das aus, wähle $C$ und bestimme daraus $R = \\frac{\\tau}{C}$.",
    ],
    lernziel: "Du berechnest aus einer Vorgabe zur Halbwertszeit das passende Produkt $R \\cdot C$.",
    verstaendnis: {
      frage: "Du verdoppelst $R$ und halbierst $C$. Was passiert mit der Halbwertszeit?",
      optionen: ["Sie bleibt gleich, denn $R \\cdot C$ bleibt gleich.", "Sie verdoppelt sich, denn $R$ ist größer.", "Sie halbiert sich, denn $C$ ist kleiner."],
      richtig: 0,
      erklaerung: "Die Halbwertszeit hängt nur vom Produkt $R \\cdot C$ ab. Wer nur auf eines der beiden Bauteile schaut, übersieht, dass das andere die Änderung aufhebt.",
    },
    kriterien: "eA: Zusammenhang zwischen Halbwertszeit und $R \\cdot C$. Mehrere Wege sind richtig, zum Beispiel $R = 21{,}5\\,\\mathsf{k\\Omega}$ bei $C = 100\\,\\mathsf{\\mu F}$.",
    musterloesung: { zustand: { R: 21500 } },
  },
  {
    id: "rc-11-spannung",
    titel: "Messauftrag: Ist auch die Spannung exponentiell?",
    sim: "rc-kreis",
    anknuepfung: "Beim Entladestrom ergibt der Logarithmus eine Gerade. Gilt das auch für die Spannung am Kondensator, sogar beim Laden?",
    aufgabe: "Bestimme die Zeitkonstante $\\tau$ allein aus der Spannung $U_{C}$. Ob du beim Laden oder beim Entladen misst, entscheidest du. Lies zu mindestens vier Zeiten am Spannungsmesser ab, werte aus und gib $\\tau$ in s an.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Wähle Laden oder Entladen. Lies $U_{C}$ zu mindestens vier Zeiten ab: Halte an, tippe auf „Messwert übernehmen“ und trag den Wert ein.", regler: ["entladen", "tempo"], bild: "rc-messer" }],
      auswerten: "Bestimme allein aus deinen Spannungswerten die Zeitkonstante $\\tau$ und gib sie in s an.",
    },
    messauftrag: true,
    messplan: [
      {
        frage: "Was trägst du gegen $t$ auf, damit eine Gerade entstehen kann?",
        optionen: [
          "beim Entladen $\\ln(U_{C})$, beim Laden $\\ln(U_{0} - U_{C})$",
          "beim Entladen $U_{C}$, beim Laden $U_{0} - U_{C}$",
          "beim Entladen $\\ln(U_{C})$, beim Laden auch $\\ln(U_{C})$",
        ],
        richtig: 0,
        erklaerung: "Eine Gerade entsteht nur aus dem Logarithmus einer Größe, die exponentiell sinkt. Ohne Logarithmus bleibt die Kurve krumm, und beim Laden sinkt $U_{C}$ nicht, sondern steigt.",
      },
    ],
    setup: { start: { R: 27e3, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 2, volt: 1 }, gesperrt: ["R", "C", "U0", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["lnU-t"], ergebnisVerbergen: true },
    anzeigen: ["rc-schaltung", "rc-messer"],
    ziel: { typ: "ergebnis", groesse: "τ", wert: RC_TAU_SPANNUNG, relTol: 0.08, einheit: "s", auswertung: "lnU-t", mindest: 4 },
    tipps: [
      "Stelle den Schalter auf den Vorgang, den du messen willst. Halte an, tippe auf „Messwert übernehmen“ und lies $U_{C}$ ab. Miss zu mindestens vier Zeiten zwischen $0\\,\\mathsf{s}$ und $6\\,\\mathsf{s}$.",
      "Die Auswertung bildet den Logarithmus der Spannung, die exponentiell sinkt, und zeigt dir die Steigung $m$.",
      "Es gilt $\\tau = -\\frac{1}{m}$. Beispiel mit anderen Werten: $m = -0{,}20\\,\\frac{1}{\\mathsf{s}}$ ergibt\n$\\tau = 5{,}0\\,\\mathsf{s}$",
    ],
    fragen: { nachher: "Bei welchen Werten war das Ablesen am unsichersten, und warum wirkt sich das beim Logarithmus besonders aus?" },
    lernziel: "Du zeigst aus eigenen Spannungsmessungen, dass Laden und Entladen exponentiell verlaufen, und bestimmst $\\tau$.",
    verstaendnis: {
      frage: "Beim Laden steigt $U_{C}$. Warum trägst du trotzdem den Logarithmus einer sinkenden Größe auf?",
      optionen: [
        "Exponentiell sinkt die Spannung, die bis $U_{0}$ noch fehlt, nicht $U_{C}$ selbst.",
        "Der Logarithmus lässt sich nur von Größen bilden, die kleiner werden.",
        "Beim Laden fällt $U_{C}$ nach kurzer Zeit wieder, das nutzt man aus.",
      ],
      richtig: 0,
      erklaerung: "Es ist $U_{C} = U_{0} \\cdot \\left(1 - \\mathrm{e}^{-\\frac{t}{\\tau}}\\right)$, also $U_{0} - U_{C} = U_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$. Den Logarithmus kann man von jeder positiven Zahl bilden, und $U_{C}$ fällt beim Laden nie.",
    },
    kriterien: "eA: selbstständiges Messen der Spannung beim Laden oder Entladen, exponentieller Zusammenhang. Toleranz 8 % um $\\tau = 2{,}7\\,\\mathsf{s}$.",
    musterloesung: { messreihe: [0, 1.5, 3, 4.5, 6].map((t) => ({ t })) },
  },
  {
    id: "rc-12-halbwert",
    titel: "Messauftrag: Wovon hängt die Halbwertszeit ab?",
    sim: "rc-kreis",
    anknuepfung: "$\\tau$ kannst du jetzt messen. Anschaulicher ist die Zeit, in der sich die Spannung halbiert: Wie hängt sie mit $R$ und $C$ zusammen?",
    aufgabe: "Prüfe am Entladen, wie die Halbwertszeit von $R \\cdot C$ abhängt. Halte an, wenn der Spannungsmesser die halbe Startspannung zeigt, und übernimm den Wert. Miss vier verschiedene Aufbauten und gib die Steigung an.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Miss vier verschiedene Aufbauten: Halte beim Entladen an, wenn der Zeiger die Hälfte von $6\\,\\mathsf{V}$ zeigt, und tippe auf „Messwert übernehmen“.", regler: ["R", "C", "tempo"], bild: "rc-messer" }],
      auswerten: "Gib die Steigung der Geraden $T_{\\frac{1}{2}}$ gegen $R \\cdot C$ an. Sie hat keine Einheit.",
    },
    messauftrag: true,
    messplan: [
      {
        frage: "Wie prüfst du, ob $T_{\\frac{1}{2}}$ zu $R \\cdot C$ proportional ist?",
        optionen: [
          "Ich verändere $R$ und $C$ und trage $T_{\\frac{1}{2}}$ gegen $R \\cdot C$ auf.",
          "Ich messe viermal denselben Aufbau und bilde den Mittelwert von $T_{\\frac{1}{2}}$.",
          "Ich verändere nur $U_{0}$ und trage $T_{\\frac{1}{2}}$ gegen $U_{0}$ auf.",
        ],
        richtig: 0,
        erklaerung: "Für einen Zusammenhang mit $R \\cdot C$ muss sich $R \\cdot C$ ändern. Wiederholungen desselben Aufbaus oder eine andere Spannung lassen das Produkt gleich.",
      },
    ],
    setup: { start: { R: 2e4, C: 1e-4, U0: 6, entladen: true, tempo: 1, ablesen: 2, volt: 2 }, gesperrt: ["U0", "entladen", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["t-halb"], ergebnisVerbergen: true },
    anzeigen: ["rc-schaltung", "rc-messer"],
    ziel: { typ: "ergebnis", groesse: "Steigung", wert: Math.LN2, relTol: 0.06, einheit: "", auswertung: "t-halb", mindest: 4 },
    tipps: [
      "Starte die Entladung und halte an, wenn der Zeiger bei $3\\,\\mathsf{V}$ steht. Genauer geht es mit „Einzelschritt“. Ist alles zu schnell vorbei, wähle $R \\cdot C$ größer, mindestens $1\\,\\mathsf{s}$.",
      "Ändere zwischen den Messungen $R$ oder $C$, sodass $R \\cdot C$ vier verschiedene Werte hat.",
      "Die Steigung ist $T_{\\frac{1}{2}}$ geteilt durch $R \\cdot C$. Du liest sie unter dem Diagramm ab.",
    ],
    fragen: { nachher: "Deine Steigung hat keine Einheit. Warum nicht?" },
    lernziel: "Du überprüfst mit eigenen Messungen, dass die Halbwertszeit proportional zu $R \\cdot C$ ist.",
    verstaendnis: {
      frage: "Du misst bei gleichem $R$ und $C$ einmal mit $6\\,\\mathsf{V}$ und einmal mit $12\\,\\mathsf{V}$ Startspannung. Was erwartest du für $T_{\\frac{1}{2}}$?",
      optionen: [
        "Beide Male gleich lang, denn $T_{\\frac{1}{2}}$ hängt nur von $R \\cdot C$ ab.",
        "Mit $12\\,\\mathsf{V}$ doppelt so lang, denn es muss mehr Ladung abfließen.",
        "Mit $12\\,\\mathsf{V}$ halb so lang, denn der Strom ist dann größer.",
      ],
      richtig: 0,
      erklaerung: "Doppelte Spannung heißt doppelte Ladung, aber auch doppelter Strom. Beides hebt sich auf, die Halbierung dauert gleich lang.",
    },
    kriterien: "eA: Zusammenhang zwischen Halbwertszeit und $R \\cdot C$ experimentell überprüfen. Die Steigung ist etwa $\\ln(2) \\approx 0{,}69$, hergeleitet wird sie auf der nächsten Erklär-Seite.",
    musterloesung: { messreihe: [1e4, 2e4, 3e4, 4e4].map((R) => ({ R, t: 0.7 * R * 1e-4 })) },
  },
];

/** Der Kurs „Laden und Entladen“: Reihenfolge der Kapitel und Level (Beispiel für alle Zieltypen) */
const nach = (id: string) => RC_LEVEL.find((l) => l.id === id)!;

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: rc/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "rc-e-laden",
    anknuepfung: "Mit größerem Widerstand dauert das Laden länger, und der Strom wird dabei immer kleiner. Woher kommt das?",
    titel: "Warum der Strom beim Laden kleiner wird",
    lernziel: "Du erklärst mit $U_{0} = U_{R} + U_{C}$, warum der Strom beim Laden immer kleiner wird.",
    bloecke: [
      { typ: "text", text: "Ein Kondensator speichert Ladung auf zwei Platten: die eine trägt $+Q$, die andere $-Q$. Je mehr Ladung dort sitzt, desto größer ist die Spannung $U_{C}$ zwischen ihnen. Es gilt $Q = C \\cdot U_{C}$, und $C$ heißt Kapazität.\nBeim Laden liegen Quelle, Widerstand und Kondensator in einem Kreis. Die Spannung der Quelle verteilt sich auf Widerstand und Kondensator." },
      { typ: "formel", tex: "U_{0} = U_{R} + U_{C}", text: "$U_{0}$ ist die Spannung der Quelle, $U_{R}$ die Spannung am Widerstand und $U_{C}$ die Spannung am Kondensator. Der Kondensator wirkt der Quelle entgegen: Je mehr er geladen ist, desto weniger Spannung bleibt für den Widerstand." },
      { typ: "formel", tex: "I = \\frac{U_{R}}{R} = \\frac{U_{0} - U_{C}}{R}", text: "$I$ ist die Stromstärke, $R$ der Widerstand. Der Strom hängt nur von der Spannung ab, die am Widerstand übrig bleibt." },
      { typ: "bild", bild: "rc-laden", unterschrift: "Verstelle die Zeit und beobachte die Spannungen. Das Beispiel hat $U_{0} = 6\\,\\mathsf{V}$, $R = 10\\,\\mathsf{k\\Omega}$ und $C = 100\\,\\mathsf{\\mu F}$. Die Zeichen auf den Platten zeigen, wie viel Ladung schon da ist. Rechts siehst du $U_{C}$ und $I$ als Anteil ihres größten Werts, die Zeit in Sekunden." },
      { typ: "text", text: "Am Anfang ist der Kondensator leer, also liegt die ganze Spannung am Widerstand: $I_{0} = \\frac{U_{0}}{R}$. Jede ankommende Ladung erhöht $U_{C}$. Dann bleibt weniger für den Widerstand, und der Strom sinkt. Am Ende ist $U_{C} = U_{0}$ und der Strom null." },
      { typ: "text", text: "Zwischen den Platten fließt dabei nichts. Die Quelle verschiebt Elektronen durch die Leitungen von der einen Platte zur anderen. Der Kondensator als Ganzes bleibt neutral: Er speichert $+Q$ und $-Q$." },
      { typ: "merke", text: "Beim Laden steigt $U_{C}$, und $U_{R}$ sinkt im gleichen Maß, denn $U_{R} + U_{C} = U_{0}$. Deshalb wird der Strom immer kleiner. Am Ende trägt der Kondensator die Ladung $Q = C \\cdot U_{0}$. Der Widerstand legt fest, wie groß der Strom ist, nicht wie viel Ladung am Ende im Kondensator steckt." },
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
        erklaerung: "Der Widerstand hat einen festen Wert, er ändert sich beim Laden nicht. Auch die Quelle hält ihre Spannung $U_{0}$, sie leert sich nicht. Prüfe mit der Maschenregel $U_{0} = U_{R} + U_{C}$, welche Spannung sich beim Laden ändert.",
      },
      {
        frage: "Nach langer Zeit fließt kein Strom mehr. Was ist der Grund?",
        optionen: [
          "Der Kondensator hat die Spannung der Quelle erreicht, am Widerstand liegt keine Spannung mehr.",
          "Die Quelle ist leer und kann keine Ladung mehr nachliefern, deshalb hört der Strom auf.",
          "Der Widerstand sperrt den Strom, sobald der Kondensator voll ist und nichts mehr hineinpasst.",
        ],
        richtig: 0,
        erklaerung: "Der Widerstand sperrt nicht, er hat am Ende denselben Wert wie am Anfang. Die Quelle ist auch kein Vorrat, der sich leert: Sie hält ihre Spannung. Überlege, welche Spannung nach $U_{R} = U_{0} - U_{C}$ für den Widerstand übrig bleibt.",
      },
    ],
    kriterien: "Einstieg nach der Vorhersage zum Widerstand: Die Maschenregel $U_{0} = U_{R} + U_{C}$ erklärt, warum der Strom beim Laden sinkt, dazu $Q = C \\cdot U$. Das Widget zeigt bei $R = 10\\,\\mathsf{k\\Omega}$, $C = 100\\,\\mathsf{\\mu F}$ und $6\\,\\mathsf{V}$ (also $\\tau = 1\\,\\mathsf{s}$) die Spannungen, die Ladung auf den Platten und den Strom zu jeder Zeit. Die Fragen sind neu; die Verständnisfrage des Levels „Vorhersage: Doppelter Widerstand“ prüft weiter, dass die Ladung am Ende nicht vom Widerstand abhängt. Zeitkonstante und e-Funktion folgen im nächsten Erklär-Level. Aufgegriffene Fehlvorstellungen: Der Strom fließe zwischen den Platten hindurch, oder die Quelle fülle den Kondensator insgesamt mit Ladung.",
  },
  {
    art: "erklaeren",
    id: "rc-e-tau",
    anknuepfung: "Der Strom sinkt, weil der Kondensator der Quelle immer stärker entgegenwirkt. Jetzt geht es darum, wie schnell das geht.",
    titel: "Wie schnell lädt der Kondensator?",
    lernziel: "Du erklärst, warum der Strom exponentiell sinkt, und nutzt die Zeitkonstante $\\tau = R \\cdot C$ mit den Werten 63 % und 37 %.",
    bloecke: [
      { typ: "text", text: "Der Strom ist so groß wie die Spannung, die dem Kondensator noch fehlt, geteilt durch $R$. Fehlt wenig, fließt wenig, und es geht nur noch langsam weiter. Solche Verläufe beschreibt eine e-Funktion, man nennt sie exponentiell.\nWie lange das dauert, hängt von zwei Bauteilen ab. Ein großer Widerstand lässt wenig Strom durch. Ein großer Kondensator braucht viel Ladung." },
      { typ: "formel", tex: "\\tau = R \\cdot C", text: "Zeitkonstante. $R$ ist der Widerstand in $\\mathsf{\\Omega}$, $C$ die Kapazität in $\\mathsf{F}$, dann ist $\\tau$ in $\\mathsf{s}$. Es gilt $1\\,\\mathsf{\\Omega} \\cdot 1\\,\\mathsf{F} = 1\\,\\mathsf{s}$." },
      { typ: "formel", tex: "I(t) = \\frac{U_{0}}{R} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}", text: "Strom beim Laden. $t$ ist die Zeit seit dem Einschalten, $\\mathrm{e} \\approx 2{,}718$ die eulersche Zahl." },
      { typ: "formel", tex: "U_{C}(t) = U_{0} \\cdot \\left(1 - \\mathrm{e}^{-\\frac{t}{\\tau}}\\right)", text: "Für erhöhtes Niveau: Spannung am Kondensator beim Laden. $U_{0}$ ist die Spannung der Quelle, $\\tau$ die Zeitkonstante." },
      { typ: "bild", bild: "rc-tau", unterschrift: "Verstelle $R$ und $C$ und beobachte die Kurve. Die Quelle hat $6\\,\\mathsf{V}$. Der Strom beginnt bei $I_{0} = \\frac{U_{0}}{R}$ und sinkt wie $\\mathrm{e}^{-\\frac{t}{\\tau}}$. Die gestrichelte Tangente an die Kurve bei $t = 0$ trifft die Zeitachse genau bei $\\tau$. Dort ist der Strom auf 37 % von $I_{0}$ gesunken." },
      { typ: "text", text: "Nach der Zeit $\\tau$ hat der Strom noch $\\frac{1}{\\mathrm{e}} \\approx 0{,}37$ seines Anfangswerts, der Kondensator ist also zu 63 % geladen. Nach $3\\tau$ sind es 95 %. Nach $5\\tau$ fehlt weniger als 1 %: praktisch voll." },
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
        erklaerung: "Prüfe beide Größen einzeln an ihrer Formel: $\\tau = R \\cdot C$ und $I_{0} = \\frac{U_{0}}{R}$. Nur wo $C$ vorkommt, ändert sich etwas. Denke auch an den ersten Augenblick: Da ist der Kondensator noch leer.",
      },
      {
        frage: "Wie weit ist der Kondensator nach der Zeit $\\tau$ geladen?",
        optionen: [
          "Zu etwa 63 %, denn der Strom ist dann auf 37 % gesunken.",
          "Ganz, denn $\\tau$ ist die Zeit, die das Laden insgesamt dauert.",
          "Zur Hälfte, denn $\\tau$ ist die Zeit bis zur Hälfte.",
        ],
        richtig: 0,
        erklaerung: "Nach $\\tau$ ist der Strom auf 37 % gesunken. Überlege mit $U_{R} = U_{0} - U_{C}$, welcher Teil der Spannung dann am Kondensator liegt. $\\tau$ ist weder die Dauer des ganzen Ladens noch die Zeit bis zur Hälfte: Die Hälfte ist schon früher erreicht, voll ist der Kondensator erst nach etwa $5\\tau$.",
      },
    ],
    kriterien: "Zeitkonstante $\\tau = R \\cdot C$, Verlauf $\\mathrm{e}^{-\\frac{t}{\\tau}}$ und die Werte 63 % und 37 % als Grundlage für die Level zu $\\tau$ (Einstellen, Fehlersuche). Das Widget zeigt den Strom für $R = 10$ bis $40\\,\\mathsf{k\\Omega}$ und $C = 50$ bis $200\\,\\mathsf{\\mu F}$ bei $6\\,\\mathsf{V}$, die Tangente bei $t = 0$ schneidet die Zeitachse bei $\\tau$. Einige Einstellungen ergeben $\\tau = 2{,}0\\,\\mathsf{s}$, das verlangt das Level „Die Zeitkonstante auf 2,0 s bringen“. Das ist gewollt: Die Erklärung zeigt das Prinzip, das Level verlangt das eigene Einstellen an der Simulation.",
  },
  {
    art: "erklaeren",
    id: "rc-e-entladen",
    anknuepfung: "Nach gleichen Zeiten war der Strom erneut halbiert, nicht null. Warum verschwindet immer nur ein Teil?",
    titel: "Entladen: Strom und Spannung",
    lernziel: "Du erklärst, warum beim Entladen der Strom wie die Spannung am Kondensator abnimmt, und vergleichst Laden und Entladen.",
    bloecke: [
      { typ: "text", text: "Die Quelle ist abgetrennt, der geladene Kondensator treibt den Strom allein, und zwar in die Gegenrichtung. Seine ganze Spannung liegt am Widerstand: $U_{R} = U_{C}$. Damit ergibt sich:" },
      { typ: "formel", tex: "I = \\frac{U_{C}}{R}", text: "Strom beim Entladen. Je kleiner $U_{C}$ wird, desto kleiner ist der Strom, und desto langsamer sinkt $U_{C}$ weiter." },
      { typ: "text", text: "Wenig Restladung heißt kleine Spannung, kleiner Strom und langsames Abfließen. In gleichen Zeiten verschwindet deshalb derselbe Anteil. Die Fläche unter $I(t)$ ist wie beim Laden die geflossene Ladung." },
      { typ: "formel", tex: "I(t) = \\frac{U_{0}}{R} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}", text: "Betrag des Stroms beim Entladen. Er fließt in die Gegenrichtung wie beim Laden, deshalb schreibt man ihn auch mit Minuszeichen. In den Diagrammen steht der Betrag." },
      { typ: "formel", tex: "U_{C}(t) = U_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}", text: "Für erhöhtes Niveau: Spannung am Kondensator beim Entladen. $U_{0}$ ist die Startspannung, $\\tau = R \\cdot C$ die Zeitkonstante." },
      { typ: "bild", bild: "rc-kurven", unterschrift: "Laden und Entladen im Vergleich. Die Zeit steht in Vielfachen von $\\tau$, die Größen als Anteil von $U_{0}$ und $I_{0}$. Beim Laden steigt $U_{C}$, und der Strom sinkt. Beim Entladen liegen $U_{C}$ und $I$ auf derselben Kurve." },
      { typ: "merke", text: "Beim Entladen sinken $U_{C}$ und $I$ wie $\\mathrm{e}^{-\\frac{t}{\\tau}}$: in gleichen Zeiten um denselben Faktor. Rechnerisch wird der Kondensator deshalb nie ganz leer. Nach $\\tau$ sind noch 37 % da, nach $5\\tau$ weniger als 1 %. Dann ist er praktisch leer." },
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
        erklaerung: "Beim Entladen gilt $I = \\frac{U_{C}}{R}$, also sinkt $U_{C}$ wie der Strom. Welcher Anteil des Stroms ist nach $\\tau$ noch da? Gefragt ist das, was noch da ist, nicht das, was schon abgeflossen ist. Die 63 % gehören zum Laden. Ganz entladen ist der Kondensator erst nach etwa $5\\tau$.",
      },
      {
        frage: "Warum liegen beim Entladen die Kurven von $\\frac{U_{C}}{U_{0}}$ und $\\frac{I}{I_{0}}$ aufeinander?",
        optionen: [
          "Der Strom ist immer proportional zur Spannung am Kondensator, denn $I = \\frac{U_{C}}{R}$.",
          "Strom und Spannung sind am Kondensator immer gleich groß, weil sie in derselben Schaltung liegen.",
          "Beim Entladen ist keine Quelle mehr da, deshalb sinken alle Größen gleich schnell.",
        ],
        richtig: 0,
        erklaerung: "Volt und Ampere lassen sich nicht gleichsetzen. Dass keine Quelle da ist, erklärt nur, warum $U_{C}$ sinkt, nicht warum beide Anteile übereinstimmen. Überlege, wie in jedem Augenblick der Strom aus $U_{C}$ folgt.",
      },
    ],
    kriterien: "Entladen als Gegenstück zum Laden vor den Messleveln: $I = \\frac{U_{C}}{R}$, gleiches $\\tau$, gleiche e-Funktion. Die feste Abbildung stellt Laden und Entladen gegenüber (63 % und 37 % nach $\\tau$). Die Fläche unter $I(t)$ als Ladung $Q = C \\cdot U_{0}$ bereitet die Gerätedaten vor. Die Fragen sind neu und verlangen keine Rechnung außer $6{,}0\\,\\mathsf{V} \\cdot 0{,}37$.",
  },
  {
    art: "erklaeren",
    id: "rc-e-gerade",
    anknuepfung: "Ob eine Kurve wirklich exponentiell ist, sieht man ihr schwer an. Eine Gerade erkennt man leichter.",
    titel: "Von der Kurve zur Geraden",
    lernziel: "Du erklärst, warum $\\ln(I)$ gegen $t$ eine Gerade ergibt, und bestimmst daraus die Zeitkonstante $\\tau$.",
    bloecke: [
      { typ: "text", text: "Auf einer Kurve ist $\\tau$ schwer zu erkennen. Der natürliche Logarithmus macht daraus eine Gerade: Es gilt $\\ln(\\mathrm{e}^{x}) = x$, und aus einem Produkt wird eine Summe.\nDen Logarithmus kannst du nur von einer Zahl nehmen. Deshalb setzt du $I$ in $\\mathsf{\\mu A}$ ein. Aus $I(t) = I_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$ folgt:" },
      { typ: "formel", tex: "\\ln(I) = \\ln(I_{0}) - \\frac{1}{\\tau} \\cdot t", text: "Das ist eine Geradengleichung $y = b + m \\cdot x$ mit $y = \\ln(I)$ und $x = t$. Der Achsenabschnitt ist $b = \\ln(I_{0})$, die Steigung ist $m = -\\frac{1}{\\tau}$." },
      { typ: "bild", bild: "rc-gerade", unterschrift: "Verstelle $R$. Der Kondensator hat $C = 100\\,\\mathsf{\\mu F}$ und ist auf $6\\,\\mathsf{V}$ geladen, gemessen wird alle $1\\,\\mathsf{s}$ von $0\\,\\mathsf{s}$ bis $6\\,\\mathsf{s}$. Links siehst du $I$ gegen $t$, rechts $\\ln(I)$ gegen $t$. Die Punkte liegen auf einer Geraden. Das Steigungsdreieck zeigt, wie du die Steigung bestimmst." },
      { typ: "text", text: "Die Steigung bestimmst du mit einem Steigungsdreieck aus zwei weit entfernten Punkten der Geraden: $m = \\frac{\\Delta \\ln(I)}{\\Delta t}$. Weil der Strom sinkt, ist $m$ negativ. Aus $m = -\\frac{1}{\\tau}$ folgt:" },
      { typ: "formel", tex: "\\tau = -\\frac{1}{m}", text: "Zeitkonstante. $m$ hat die Einheit $\\frac{1}{\\mathsf{s}}$, also hat $\\tau$ die Einheit $\\mathsf{s}$." },
      { typ: "merke", text: "So bestimmst du $\\tau$ aus der Messreihe.\n1. Trage $\\ln(I)$ gegen $t$ auf, mit $I$ in $\\mathsf{\\mu A}$.\n2. Lege eine Gerade durch die Punkte.\n3. Bestimme die Steigung $m$ mit einem Steigungsdreieck.\n4. Rechne $\\tau = -\\frac{1}{m}$.\nSehr kleine Ströme lassen sich schlecht ablesen. Die Auswertung lässt Ströme unter $1\\,\\mathsf{\\mu A}$ deshalb weg." },
    ],
    fragen: [
      {
        frage: "Die Punkte von $\\ln(I)$ gegen $t$ liegen auf einer Geraden mit der Steigung $m = -0{,}50\\,\\frac{1}{\\mathsf{s}}$. Wie groß ist $\\tau$?",
        optionen: ["$\\tau = 2{,}0\\,\\mathsf{s}$", "$\\tau = 0{,}50\\,\\mathsf{s}$", "$\\tau = 1{,}4\\,\\mathsf{s}$"],
        richtig: 0,
        erklaerung: "Die Steigung selbst ist nicht $\\tau$: Schon ihre Einheit $\\frac{1}{\\mathsf{s}}$ passt nicht zu einer Zeit. Stelle $m = -\\frac{1}{\\tau}$ nach $\\tau$ um. Ein zusätzlicher Zahlenfaktor kommt in dieser Beziehung nicht vor.",
      },
      {
        frage: "Zwei Kinder messen beim Entladen. Die Gerade von Kind A fällt steiler als die von Kind B. Was folgt daraus?",
        optionen: [
          "Bei Kind A ist $\\tau$ kleiner, denn der Strom sinkt bei ihm schneller ab.",
          "Bei Kind A ist $\\tau$ größer, denn eine größere Steigung heißt eine größere Zeitkonstante.",
          "Bei beiden ist $\\tau$ gleich, nur der Anfangsstrom $I_{0}$ unterscheidet sich.",
        ],
        richtig: 0,
        erklaerung: "Der Anfangsstrom bestimmt nur, wo die Gerade bei $t = 0$ beginnt, nicht wie steil sie fällt. Setze in $m = -\\frac{1}{\\tau}$ zum Vergleich $\\tau = 1\\,\\mathsf{s}$ und $\\tau = 4\\,\\mathsf{s}$ ein. Welche Gerade fällt steiler?",
      },
    ],
    kriterien: "Vorbereitung auf das Level „Die Zeitkonstante aus der Entladekurve bestimmen“: Warum $\\ln(I)$ gegen $t$ eine Gerade ist, Steigungsdreieck und $\\tau = -\\frac{1}{m}$. Das Widget zeigt Messpunkte alle $1\\,\\mathsf{s}$ bei $C = 100\\,\\mathsf{\\mu F}$ und $R = 10$ bis $40\\,\\mathsf{k\\Omega}$ (in Schritten von $5\\,\\mathsf{k\\Omega}$, der $22\\,\\mathsf{k\\Omega}$ des Messlevels kommt nicht vor). Die Fragen sind neu; die Verständnisfrage des Messlevels prüft weiter, warum der Logarithmus aus der Exponentialkurve eine Gerade macht.",
  },
  {
    art: "erklaeren",
    id: "rc-e-ladung",
    titel: "Wie viel Ladung war drin?",
    anknuepfung: "Du weißt, wie der Strom beim Entladen abklingt. Wie viel Ladung ist dabei insgesamt geflossen?",
    lernziel: "Du bestimmst die geflossene Ladung als Fläche unter der Kurve $I(t)$ und daraus die Kapazität.",
    bloecke: [
      { typ: "text", text: "Strom ist Ladung, die je Sekunde fließt. Bleibt er gleich, ist $Q = I \\cdot t$: im $t$-$I$-Diagramm die Fläche eines Rechtecks.\nBeim Entladen ändert sich der Strom ständig. Dann zerlegst du die Zeit in kurze Stücke und addierst die Rechtecke." },
      { typ: "bild", bild: "rc-flaeche", unterschrift: "Mach die Rechtecke schmaler und vergleiche die Summe mit $Q = C \\cdot U_{0}$. Hier sind $U_{0} = 6\\,\\mathsf{V}$, $R = 20\\,\\mathsf{k\\Omega}$ und $C = 100\\,\\mathsf{\\mu F}$." },
      { typ: "bild", bild: "rc-kaestchen", unterschrift: "Kennst du die Startspannung, folgt $C = \\frac{Q}{U_{0}}$. Ein anderer Kondensator, geladen auf $6\\,\\mathsf{V}$. Ein Kästchen ist $1\\,\\mathsf{s}$ mal $100\\,\\mathsf{\\mu A}$, also $100\\,\\mathsf{\\mu C}$. Zähle die Kästchen unter der Kurve, angeschnittene schätzt du." },
      { typ: "text", text: "Es geht auch über das Tempo: Du bestimmst $\\tau$ und teilst durch $R$.\nGenauer als ein einzelner Ablesewert ist eine exponentielle Regression. Das Programm nimmt dafür von jedem Strom den natürlichen Logarithmus $\\ln(I)$. Aus der e-Funktion wird so eine Gerade.\nIhre Steigung $m$ ist negativ und liefert $\\tau$. Dann ist $C = \\frac{\\tau}{R}$." },
      { typ: "formel", tex: "\\tau = -\\frac{1}{m}", text: "Zeitkonstante aus der Steigung $m$ der Geraden $\\ln(I)$ gegen $t$." },
      { typ: "merke", text: "Die Fläche unter der Kurve $I(t)$ ist die geflossene Ladung $Q$, und beim Kondensator gilt $Q = C \\cdot U_{0}$. Aus dem Abklingen folgt $C = \\frac{\\tau}{R}$. Weil der Strom exponentiell sinkt, bestimmt man $\\tau$ mit einer exponentiellen Regression, nicht aus der Zeit bis null." },
    ],
    fragen: [
      {
        frage: "Wie groß ist die Kapazität des Kondensators im Kästchenbild, der auf $6\\,\\mathsf{V}$ geladen war?",
        optionen: ["$200\\,\\mathsf{\\mu F}$", "$7200\\,\\mathsf{\\mu F}$", "$5000\\,\\mathsf{\\mu F}$"],
        richtig: 0,
        erklaerung: "Zähle zuerst die Kästchen, das gibt die Ladung. Die Kapazität ist Ladung je Spannung. Malnehmen oder Spannung durch Ladung teilen passt nicht zur Einheit $\\mathsf{F} = \\frac{\\mathsf{C}}{\\mathsf{V}}$.",
      },
      {
        frage: "Warum wird die Summe mit schmaleren Rechtecken genauer?",
        optionen: [
          "In einem kurzen Stück ändert sich der Strom wenig, das Rechteck passt gut.",
          "Bei kurzen Stücken liest das Messgerät den Strom mit feineren Strichen ab.",
          "Bei schmalen Rechtecken fließt insgesamt weniger Ladung durch den Kreis.",
        ],
        richtig: 0,
        erklaerung: "Am Gerät und am Stromkreis ändert sich durch die Zerlegung nichts. Es geht nur darum, wie gut die Treppe aus Rechtecken die Kurve nachbildet.",
      },
    ],
    kriterien: "Ladung als Fläche (gA), Kapazität aus $Q$ oder $\\tau$, Begründung der exponentiellen Regression, eine Anwendung. Vorbereitung auf den Messauftrag.",
  },
  {
    art: "erklaeren",
    id: "rc-e-halb",
    titel: "Halbwertszeit und Restzeit",
    anknuepfung: "Deine Steigung war etwa $0{,}7$: So oft steckt $R \\cdot C$ in der Halbwertszeit. Woher kommt die Zahl, und wann ist fast alles weg?",
    lernziel: "Du leitest $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$ her und sagst voraus, wann nur noch ein bestimmter Rest da ist (eA).",
    bloecke: [
      { typ: "text", text: "Nach der Halbwertszeit $T_{\\frac{1}{2}}$ ist noch die Hälfte da. Setze das in $U_{C}(t) = U_{0} \\cdot \\mathrm{e}^{-\\frac{t}{\\tau}}$ ein, und du erhältst $\\frac{1}{2} = \\mathrm{e}^{-\\frac{T_{1/2}}{\\tau}}$. Auf beiden Seiten den Logarithmus genommen und umgestellt:" },
      { typ: "formel", tex: "T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2) = R \\cdot C \\cdot \\ln(2)", text: "Strom und Spannung haben dieselbe Halbwertszeit, denn $I = \\frac{U_{C}}{R}$." },
      { typ: "bild", bild: "rc-kurven", unterschrift: "Laden und Entladen mit der Zeit in Vielfachen von $\\tau$." },
      { typ: "text", text: "Nach $n$ Halbwertszeiten bleibt $\\left(\\frac{1}{2}\\right)^{n}$ des Anfangswerts.\nFür jeden anderen Rest löst du die e-Funktion nach $t$ auf. Für 1 % ergibt das etwa $4{,}6 \\cdot \\tau$. Die Faustregel $5\\tau$ ist also gut gerundet." },
      { typ: "formel", tex: "t = \\tau \\cdot \\ln(\\frac{U_{0}}{U})", text: "Zeit, bis die Spannung von $U_{0}$ auf $U$ gesunken ist." },
      { typ: "merke", text: "Die Halbwertszeit $T_{\\frac{1}{2}} = R \\cdot C \\cdot \\ln(2)$ ist proportional zu $R$ und zu $C$ und hängt nicht von der Startspannung ab. Bis zum Rest $U$ dauert es $t = \\tau \\cdot \\ln(\\frac{U_{0}}{U})$." },
    ],
    fragen: [
      {
        frage: "Ein Kondensator startet bei $8{,}0\\,\\mathsf{V}$ und hat die Halbwertszeit $2{,}0\\,\\mathsf{s}$. Wie groß ist $U_{C}$ nach $6{,}0\\,\\mathsf{s}$?",
        optionen: ["$1{,}0\\,\\mathsf{V}$", "$2{,}7\\,\\mathsf{V}$", "$0\\,\\mathsf{V}$"],
        richtig: 0,
        erklaerung: "$6{,}0\\,\\mathsf{s}$ sind drei Halbwertszeiten: dreimal die Hälfte, nicht durch drei teilen. Null wird die Spannung dabei nicht.",
      },
      {
        frage: "Du verdoppelst die Startspannung. Was passiert mit der Zeit, bis nur noch $1\\,\\mathsf{V}$ übrig ist?",
        optionen: [
          "Sie wächst um eine Halbwertszeit, weil einmal mehr halbiert werden muss.",
          "Sie verdoppelt sich, weil doppelt so viel Ladung abfließen muss.",
          "Sie bleibt gleich, weil die Halbwertszeit nicht von der Spannung abhängt.",
        ],
        richtig: 0,
        erklaerung: "Mehr Ladung fließt auch mit größerem Strom ab, die Zeit verdoppelt sich deshalb nicht. Gefragt ist aber die Zeit bis $1\\,\\mathsf{V}$, nicht eine einzelne Halbwertszeit. Vergleiche, bei welcher Spannung beide Vorgänge starten.",
      },
    ],
    kriterien: "eA: Halbwertszeit und $R \\cdot C$, t-U-Zusammenhang, Restzeit. Aufgegriffene Fehlvorstellung: Doppelte Spannung bedeute doppelte Entladezeit.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;
export const KURS: KursDef = {
  beschreibung: "Du untersuchst, wie ein Kondensator sich füllt und leert, und bestimmst eine unbekannte Kapazität.",
  leitfrage: "Wie lange dauert es, bis ein Kondensator leer ist, und wovon hängt das ab?",
  antwort: "Ganz leer wird er rechnerisch nie. Beim Entladen treibt der Kondensator den Strom selbst: Je weniger Ladung noch da ist, desto kleiner ist der Strom. Deshalb verschwindet in gleichen Zeiten immer derselbe Anteil, und rechnerisch bleibt stets ein Rest. Das Tempo legt $\\tau = R \\cdot C$ fest: Nach $\\tau$ sind noch 37 % da, nach $5\\tau$ weniger als 1 %, dann ist er praktisch leer.",
  kapitel: [
    {
      id: "rc-zeitkonstante",
      titel: "Laden: Wie schnell geht das?",
      lernziel: "Du weißt, dass $\\tau = R \\cdot C$ die Geschwindigkeit des Ladens bestimmt, und kannst sie einstellen.",
      frage: "Warum wird der Strom beim Laden immer kleiner, und was bestimmt das Tempo?",
      fazit: "Je voller der Kondensator ist, desto weniger Spannung treibt den Strom, und das Tempo legt $\\tau = R \\cdot C$ fest. Offen ist noch, ob er beim Entladen je ganz leer wird.",
      level: [nach("rc-1-vorhersage"), erkl("rc-e-laden"), erkl("rc-e-tau"), nach("rc-2-zeitkonstante"), nach("rc-6-messgeraet-ablesen"), nach("rc-4-fehlersuche")],
    },
    {
      id: "rc-messen",
      titel: "Entladen: Nie ganz leer?",
      lernziel: "Du erkennst, dass der Entladestrom in gleichen Zeiten um denselben Faktor sinkt, und misst das selbst.",
      frage: "Wird der Kondensator beim Entladen irgendwann ganz leer?",
      fazit: "Rechnerisch wird der Kondensator nie ganz leer, der Rest wird aber bald winzig. Offen ist, wie viel Ladung überhaupt darin war.",
      level: [nach("rc-7-halbieren"), erkl("rc-e-entladen"), nach("rc-3-messreihe")],
    },
    {
      id: "rc-ladung",
      titel: "Ladung und Kapazität",
      lernziel: "Du bestimmst Ladung und Kapazität aus dem Verlauf der Entladung.",
      frage: "Wie viel Ladung steckt im Kondensator, und wie groß ist seine Kapazität?",
      fazit: "Die Fläche unter $I(t)$ ist die Ladung, und aus dem Abklingen folgt bei bekanntem Widerstand die Kapazität. Damit kannst du vorhersagen, dass er nach etwa $5\\tau$ praktisch leer ist.",
      level: [erkl("rc-e-ladung"), nach("rc-9-ladung"), nach("rc-8-kapazitaet")],
    },
    {
      id: "rc-halbwert",
      titel: "Genauer vorhersagen",
      niveau: "eA",
      lernziel: "Du prüfst den exponentiellen Verlauf an eigenen Messungen und rechnest mit der Halbwertszeit.",
      frage: "Wie prüft man, ob der Verlauf wirklich exponentiell ist, und wovon hängt die Halbwertszeit ab?",
      fazit: "$\\ln(I)$ gegen $t$ ergibt eine Gerade, und die Halbwertszeit ist proportional zu $R \\cdot C$. Damit lässt sich die Zeit bis zu jedem Rest berechnen.",
      level: [erkl("rc-e-gerade"), nach("rc-5-tau-aus-ln"), nach("rc-11-spannung"), nach("rc-12-halbwert"), erkl("rc-e-halb"), nach("rc-10-viertel")],
    },
  ],
};
