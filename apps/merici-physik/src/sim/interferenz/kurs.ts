// Kurs „Wellenlänge messen“ (Plan, Abschnitt S3): dreizehn Level in fünf Kapiteln. Muster erzeugen und vorhersagen (g, λ, N, a), Zeiger am Maximum und
// Minimum, λ eines unbekannten Lasers, Weißlicht am Gitter, Fehlersuche am Gitter und (eA) Einzelspalt mit Spaltbreite und λ.
// Die Level sind Daten; der Selbsttest prüft jedes gegen seine Musterlösung. Alle Zahlen der Musterlösungen kommen aus der Physik (physik.ts).
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { hauptmaximumLage, normalisiere, START } from "./physik";

/** Wellenlänge von Laser X im Level „Die Wellenlänge von Laser X bestimmen“ (m) */
export const LASER_X = 473e-9;
/** Wellenlänge von Laser X im Einzelspalt-Level (m): absichtlich ein anderer Laser, die Aufgabentexte sagen das */
export const LASER_X2 = 589e-9;

/** Lage des k-ten Maximums (beim Einzelspalt: Minimums) in m für einen Aufbau */
const lage = (setup: Record<string, number | boolean>, k: number) => hauptmaximumLage(normalisiere({ ...START, ...setup }), k)!;

/** Start von Laser X und Laser X2: Schirm bei 2 m (der Schirmabstand ist eine Messentscheidung des Kindes, siehe LEVEL-FREIHEIT.md 5.3).
 *  Das Kind zählt k und liest d_k an der Lupe ab (`ablesen: 2`, Toleranz 1 mm); der Ablesefehler entsteht dort wirklich, der Schalter bleibt aus. */
const SETUP_X = { licht: 4, lambdaX: LASER_X, blende: 0, N: 2, b: 100e-6, a: 2, s: 0, ablesefehler: false, ablesen: 2 };
/** Musterlösung: Schirm bei 5 m, damit der feste Ablesefehler von 1 mm klein gegen die Abstände bleibt */
const A_MUSTER = 5;
/** Messpunkte der Musterlösung: die Maxima 1. bis 4. Ordnung am Doppelspalt mit dem Schirm bei 5 m (die 5. Ordnung fehlt wegen der Spaltbreite) */
const messreiheX = [1, 2, 3, 4].map((k) => ({ a: A_MUSTER, s: lage({ ...SETUP_X, a: A_MUSTER }, k) }));

const SETUP_E = { licht: 4, lambdaX: LASER_X2, blende: 5, N: 2, b: 100e-6, a: 2, s: 0, kurve: false, ablesefehler: false, ablesen: 2 };
/** Messpunkte der Musterlösung: die Minima 1. bis 5. Ordnung am Einzelspalt mit dem Schirm bei 5 m */
const messreiheE = [1, 2, 3, 4, 5].map((k) => ({ a: A_MUSTER, s: lage({ ...SETUP_E, a: A_MUSTER }, k) }));

const GITTER_300 = 1e-3 / 300;

const ALLE_LEVEL: KursLevel[] = [
  {
    id: "interferenz-1-muster",
    titel: "Das Doppelspaltmuster erzeugen",
    sim: "interferenz",
    aufgabe: "Auf dem Blendenrad sitzt ein Gitter mit 600 Linien je Millimeter und alle 100 Spalte sind beleuchtet. Stelle stattdessen einen Doppelspalt mit dem Spaltabstand $g = 0{,}25\\,\\mathsf{mm}$ ein. Beleuchtet sollen genau zwei Spalte sein. Setze danach den Messpunkt $s$ auf das erste helle Maximum neben der Mitte.",
    setup: { start: { licht: 0, blende: 4, N: 100, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "einzel", ist: false, beschreibung: "Es ist ein Mehrfachspalt eingestellt, kein Einzelspalt" },
        { groesse: "g", wert: 250e-6, tol: 1e-7, beschreibung: "Der Spaltabstand ist $g = 0{,}25\\,\\mathsf{mm}$" },
        { groesse: "N", wert: 2, tol: 0, beschreibung: "Es sind genau zwei Spalte beleuchtet" },
        { groesse: "markeK", wert: 1, tol: 0, beschreibung: "Der Messpunkt steht auf dem Maximum 1. Ordnung" },
      ],
    },
    tipps: [
      "Im Blendenrad gibt es Mehrfachspalte mit zwei verschiedenen Abständen und mehrere Gitter. Dazu gehört die Einstellung „Zahl der Spalte“.",
      "Wähle den Mehrfachspalt mit dem kleineren Abstand und stelle die Zahl der Spalte auf 2. Dann siehst du viele ähnlich helle Maxima nebeneinander.",
      "Das erste Maximum liegt nur wenige Millimeter neben der Mitte. Bewege den Messpunkt in kleinen Schritten, bis die Anzeige das Maximum 1. Ordnung meldet.",
    ],
    lernziel: "Du stellst einen Doppelspalt ein und findest die Maxima auf dem Schirm.",
    fragen: { vorher: "Woran erkennst du auf dem Schirm, ob ein Doppelspalt oder ein Gitter eingestellt ist?" },
    verstaendnis: {
      frage: "Welche Zahl gehört zum Maximum in der Mitte des Schirms?",
      optionen: ["Die Ordnung $k = 0$, weil dort der Wegunterschied null ist", "Die Ordnung $k = 1$, weil es das erste Maximum ist", "Die Ordnung $k = 2$, weil zwei Spalte beleuchtet sind"],
      richtig: 0,
      erklaerung: "In der Mitte ist der Wegunterschied null, alle Wellen kommen in Phase an. Das ist das Maximum 0. Ordnung und es ist das hellste.",
    },
    kriterien: "Blende, Spaltzahl und Messpunkt einstellen. Musterlösung: Mehrfachspalt 0,25 mm, $N = 2$, Messpunkt auf dem 1. Maximum (rotes Licht, Schirm bei 2 m: etwa 5,2 mm).",
    musterloesung: { zustand: { blende: 0, N: 2, s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, 1) } },
  },
  {
    id: "interferenz-2-vorhersage-g",
    titel: "Vorhersage: Der Spaltabstand wird kleiner",
    sim: "interferenz",
    aufgabe: "Rotes Licht fällt auf einen Doppelspalt mit dem Spaltabstand $g = 0{,}50\\,\\mathsf{mm}$. Du wechselst zum Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$. Entscheide zuerst, was mit den Maxima passiert. Probiere es dann aus und begründe.",
    setup: { start: { licht: 0, blende: 1, N: 2, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "N", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert mit dem Abstand der Maxima, wenn $g$ halbiert wird?",
        optionen: ["Die Maxima rücken näher zusammen", "Die Maxima liegen an denselben Stellen", "Die Maxima rücken weiter auseinander"],
        richtig: 2,
      },
      versuch: [{ groesse: "g", wert: 250e-6, tol: 1e-7, beschreibung: "Du hast den Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$ eingestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Bei kleinerem $g$ ist der Wegunterschied $g \\cdot \\sin(\\alpha)$ kleiner und erreicht $\\lambda$ erst bei größerem Winkel.",
          "Bei kleinerem $g$ ist weniger Licht da, deshalb liegen die Maxima dichter an der Mitte und sind schwächer.",
          "Bei kleinerem $g$ wird die Wellenlänge des Lichts größer, deshalb liegen die Maxima weiter außen.",
        ],
        richtig: 0,
        erklaerung: "Für das Maximum 1. Ordnung gilt $g \\cdot \\sin(\\alpha_{1}) = \\lambda$. Wird $g$ halb so groß, muss $\\sin(\\alpha_{1})$ doppelt so groß werden. Die Wellenlänge bleibt dabei gleich.",
      },
    },
    tipps: [
      "Vergleiche den Schirm vor und nach dem Wechsel der Blende. Achte auf den Abstand zwischen der Mitte und dem ersten Maximum.",
      "Das Maximum 1. Ordnung liegt dort, wo der Wegunterschied zwischen benachbarten Spalten genau eine Wellenlänge beträgt.",
      "Der Wegunterschied ist $g \\cdot \\sin(\\alpha)$. Ist $g$ kleiner, braucht $\\sin(\\alpha)$ einen größeren Wert, damit der Wegunterschied $\\lambda$ erreicht.",
    ],
    lernziel: "Du sagst vorher, wie der Spaltabstand $g$ die Lage der Maxima verändert, und begründest es mit dem Wegunterschied.",
    fragen: { vorher: "Wovon hängt es ab, wo das erste helle Maximum liegt?" },
    verstaendnis: {
      frage: "Du ersetzt den Doppelspalt durch ein Gitter mit noch viel kleinerem Spaltabstand. Was erwartest du?",
      optionen: ["Die Maxima liegen noch dichter an der Mitte", "Die Maxima liegen noch weiter auseinander", "Die Maxima liegen an denselben Stellen"],
      richtig: 1,
      erklaerung: "Je kleiner $g$, desto größer ist der Winkel des ersten Maximums. Deshalb lenkt ein Gitter mit vielen Linien je Millimeter das Licht so stark ab.",
    },
    kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Zusammenhang: $d_{1} \\sim \\frac{1}{g}$.",
    musterloesung: { zustand: { blende: 0 }, vorhersage: { wahl: 2, begruendung: 0 } },
  },
  {
    id: "interferenz-3-vorhersage-lambda",
    titel: "Vorhersage: Blau statt Rot",
    sim: "interferenz",
    aufgabe: "Rotes Laserlicht fällt auf einen Doppelspalt. Du tauschst den Laser gegen einen blauen. Der Doppelspalt und der Schirmabstand bleiben gleich. Entscheide zuerst, was mit den Maxima passiert. Probiere es dann aus und begründe.",
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["blende", "N", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert mit dem Abstand der Maxima, wenn du von rotem zu blauem Licht wechselst?",
        optionen: ["Die Maxima rücken näher zusammen", "Die Maxima liegen an denselben Stellen", "Die Maxima rücken weiter auseinander"],
        richtig: 0,
      },
      versuch: [{ groesse: "lambda", wert: 445e-9, tol: 1e-9, beschreibung: "Du hast blaues Laserlicht eingestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Blaues Licht hat die kleinere Wellenlänge. Der Wegunterschied $\\lambda$ wird schon bei einem kleineren Winkel erreicht.",
          "Blaues Licht hat die größere Wellenlänge. Es wird deshalb weniger stark abgelenkt.",
          "Blaues Licht ist energiereicher und bringt deshalb mehr Maxima auf den Schirm, die Lage bleibt gleich.",
        ],
        richtig: 0,
        erklaerung: "Rot hat etwa $650\\,\\mathsf{nm}$, Blau etwa $445\\,\\mathsf{nm}$. Wegen $g \\cdot \\sin(\\alpha_{1}) = \\lambda$ gehört zur kleineren Wellenlänge der kleinere Winkel.",
      },
    },
    tipps: [
      "Schau auf die Lage des ersten Maximums, bevor und nachdem du die Lichtfarbe wechselst.",
      "Die Lichtfarbe bestimmt die Wellenlänge $\\lambda$. Rotes Licht hat eine andere Wellenlänge als blaues. Vergleiche, welche größer ist.",
      "Es gilt $g \\cdot \\sin(\\alpha_{1}) = \\lambda$. Bei gleichem $g$ gehört zu einem kleineren $\\lambda$ auch ein kleinerer $\\sin(\\alpha_{1})$.",
    ],
    lernziel: "Du sagst vorher, wie die Wellenlänge $\\lambda$ die Lage der Maxima verändert.",
    fragen: { vorher: "Hat rotes oder blaues Licht die größere Wellenlänge?" },
    verstaendnis: {
      frage: "Mit welchem Laser kannst du die Maxima bei gleichem Aufbau am genauesten ablesen?",
      optionen: ["Mit dem blauen, denn dort liegen die Maxima weit auseinander", "Mit dem roten, denn dort liegen die Maxima weiter auseinander", "Das ist bei allen Farben gleich"],
      richtig: 1,
      erklaerung: "Die größere Wellenlänge von Rot lenkt stärker ab. Die Maxima liegen weiter auseinander, und ein Ablesefehler von wenigen Millimetern fällt weniger ins Gewicht.",
    },
    kriterien: "Zusammenhang $d_{1} \\sim \\lambda$. Gewertet wird die Begründung.",
    musterloesung: { zustand: { licht: 2 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "interferenz-4-vorhersage-N",
    titel: "Vorhersage: Vom Doppelspalt zum Gitter",
    sim: "interferenz",
    aufgabe: "Rotes Licht fällt auf einen Mehrfachspalt mit dem Spaltabstand $g = 0{,}25\\,\\mathsf{mm}$. Bisher sind zwei Spalte beleuchtet. Du beleuchtest alle 100 Spalte. Entscheide zuerst, was mit den Maxima passiert. Probiere es dann aus und begründe.",
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "blende", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was ändert sich auf dem Schirm, wenn statt 2 nun 100 Spalte beleuchtet sind?",
        optionen: ["Die Maxima rücken näher zusammen, weil mehr Spalte da sind", "Die Maxima bleiben an ihrem Ort und werden viel schmaler", "Die Maxima rücken weiter auseinander und werden heller"],
        richtig: 1,
      },
      versuch: [{ groesse: "N", wert: 100, tol: 0, beschreibung: "Du hast 100 Spalte eingestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Mit mehr Spalten wird der Spaltabstand $g$ kleiner, weil sich die Spalte die Blende teilen. Deshalb werden die Maxima schmaler.",
          "Die Lage der Maxima hängt nur von $g$ und $\\lambda$ ab, bei vielen Spalten löschen sich die Wellen daneben fast aus.",
          "Mit mehr Spalten kommt mehr Licht auf den Schirm. Weil das Licht heller wird, wirken die Maxima schmaler.",
        ],
        richtig: 1,
        erklaerung: "Die Hauptmaxima bleiben bei $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$. Mit vielen Spalten stimmen die Phasen nur noch sehr genau im Maximum. Daneben löschen sich die Wellen fast aus, die Maxima werden scharf.",
      },
    },
    tipps: [
      "Vergleiche die Lage der hellen Stellen mit zwei Spalten und mit 100 Spalten. Vergleiche auch ihre Breite.",
      "Die Lage der Hauptmaxima kommt aus dem Wegunterschied zwischen benachbarten Spalten. Was davon ändert sich, wenn weitere Spalte dazukommen?",
      "Die Gleichung $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ enthält die Zahl der Spalte nicht. Mit mehr Spalten ändert sich nur, wie schnell die Helligkeit neben dem Maximum abfällt.",
    ],
    lernziel: "Du erkennst, dass viele Spalte die Maxima nicht verschieben, sondern schärfer machen. So wird aus dem Doppelspalt ein Gitter.",
    fragen: { vorher: "Was ändert sich beim Wechsel von zwei zu 100 Spalten am Ort der Maxima, was an ihrer Breite?" },
    verstaendnis: {
      frage: "Warum eignet sich ein Gitter besser zum genauen Messen als ein Doppelspalt?",
      optionen: ["Weil die Maxima mit einem Gitter immer viel weiter außen liegen", "Weil die Maxima schmal sind und sich ihr Ort genauer ablesen lässt", "Weil ein Gitter viel mehr Maxima auf dem Schirm zeigt als ein Doppelspalt"],
      richtig: 1,
      erklaerung: "Beim Doppelspalt sind die Maxima breit, der Ort ist schwer zu treffen. Beim Gitter sind sie schmale Linien, die du auf den Millimeter ablesen kannst.",
    },
    kriterien: "Übergang Doppelspalt zu Gitter. Gewertet wird die Begründung.",
    musterloesung: { zustand: { N: 100 }, vorhersage: { wahl: 1, begruendung: 1 } },
  },
  {
    id: "interferenz-5-gitter",
    titel: "Das erste Maximum auf 20 cm bringen",
    sim: "interferenz",
    aufgabe: "Gerade fällt rotes Licht auf ein Gitter mit 80 Linien je Millimeter, der Schirm steht $1{,}0\\,\\mathsf{m}$ entfernt. Das Maximum 1. Ordnung soll etwa 20 cm von der Mitte entfernt liegen. Erreiche das auf einem Weg deiner Wahl. Lichtquelle, Blendenrad und Schirmabstand darfst du ändern. Den Messpunkt $s$ kannst du auf das Maximum setzen und ablesen.",
    setup: { start: { licht: 0, blende: 2, N: 100, b: 100e-6, a: 1, s: 0 }, gesperrt: ["N", "b"], schema: false, werkzeuge: ["tabelle", "schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "einzel", ist: false, beschreibung: "Es ist ein Gitter oder Mehrfachspalt eingestellt" },
        { groesse: "d1", wert: 0.2, tol: 0.005, beschreibung: "Das Maximum 1. Ordnung liegt 20 cm von der Mitte entfernt (auf 5 mm genau)" },
      ],
    },
    tipps: [
      "Der Abstand des ersten Maximums von der Mitte hängt von der Wellenlänge, vom Gitter und vom Schirmabstand ab. Probiere nacheinander aus, was jede Einstellung auf dem Schirm bewirkt.",
      "Beim Schirmabstand $1\\,\\mathsf{m}$ liegt das erste Maximum bei Rot und diesem Gitter etwa $5\\,\\mathsf{cm}$ von der Mitte. Es wächst gleichmäßig mit dem Schirmabstand $a$. Ein Gitter mit mehr Linien je Millimeter lenkt stärker ab.",
      "Mit $5{,}2\\,\\mathsf{cm}$ bei $1\\,\\mathsf{m}$ brauchst du für $20\\,\\mathsf{cm}$ einen Schirmabstand von etwa $3{,}85\\,\\mathsf{m}$. Ein anderes Gitter bringt dich schon bei einem anderen Abstand ans Ziel.",
    ],
    lernziel: "Du erkennst, dass der Abstand der Maxima mit dem Schirmabstand $a$, dem Gitter und der Wellenlänge zusammenhängt, und erreichst ein Ziel auf mehr als einem Weg.",
    fragen: { vorher: "Was passiert mit dem Abstand der Maxima, wenn du den Schirm weiter von der Blende wegschiebst?", nachher: "Welchen anderen Weg gibt es noch, den Abstand von 20 cm zu erreichen? Was ändert sich dabei außer der Lage des ersten Maximums?" },
    verstaendnis: {
      frage: "Du verdoppelst den Schirmabstand $a$. Was passiert mit dem Winkel $\\alpha_{1}$ des ersten Maximums?",
      optionen: ["Der Winkel wird doppelt so groß, weil der Weg doppelt so lang ist", "Der Winkel bleibt gleich, nur $d_{1}$ wird doppelt so groß", "Der Winkel wird halb so groß, weil das Licht weiter laufen muss"],
      richtig: 1,
      erklaerung: "Der Winkel hängt nur von $g$ und $\\lambda$ ab. Bei kleinen Winkeln gilt $d_{1} \\approx a \\cdot \\tan(\\alpha_{1})$, also wächst $d_{1}$ mit dem Schirmabstand.",
    },
    kriterien: "Proportionalität $d_{1} \\approx \\frac{\\lambda \\cdot a}{g}$ erfahren, mehrere Wege erlaubt (Lichtquelle, Gitter, Schirmabstand). Musterlösung $a = 3{,}85\\,\\mathsf{m}$; anderer Weg zum Beispiel Gitter 300 Linien je Millimeter bei $a = 1{,}0\\,\\mathsf{m}$.",
    musterloesung: { zustand: { a: 3.85 } },
  },
  {
    id: "interferenz-6-zeiger-maximum",
    titel: "Zeiger am Maximum",
    sim: "interferenz",
    aufgabe: "Unter dem Schirm siehst du die Zeigerkette für den Messpunkt $s$. Jeder Spalt liefert einen Zeiger. Verschiebe den Messpunkt, bis beide Zeiger in dieselbe Richtung zeigen und der Summenzeiger am längsten ist, aber nicht in der Mitte. Es soll das Maximum 1. Ordnung sein.",
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "blende", "N", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm", "sp-zeiger"],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "markeK", wert: 1, tol: 0, beschreibung: "Der Messpunkt steht auf dem Maximum 1. Ordnung" }],
    },
    tipps: [
      "Beobachte die Zeigerkette, während du den Messpunkt langsam von der Mitte nach rechts schiebst.",
      "In der Mitte zeigen beide Zeiger in dieselbe Richtung. Weiter rechts dreht sich der zweite Zeiger gegen den ersten. Du suchst die Stelle, an der er sich genau einmal ganz herumgedreht hat.",
      "Ein ganzer Umlauf bedeutet einen Wegunterschied von einer Wellenlänge. Das passiert bei etwa $5\\,\\mathsf{mm}$ neben der Mitte. Die Anzeige meldet dir das Maximum 1. Ordnung.",
    ],
    lernziel: "Du erkennst, dass im Maximum die Zeiger aller Spalte in dieselbe Richtung zeigen, weil der Wegunterschied ein ganzes Vielfaches von $\\lambda$ ist.",
    fragen: { vorher: "Wie viele Zeiger siehst du bei einem Doppelspalt und wie liegen sie in der Mitte des Schirms?" },
    verstaendnis: {
      frage: "Wie groß ist der Wegunterschied zwischen den beiden Spalten im Maximum 1. Ordnung?",
      optionen: ["Null, wie in der Mitte des Schirms", "Genau eine Wellenlänge $\\lambda$", "Eine halbe Wellenlänge $\\frac{\\lambda}{2}$"],
      richtig: 1,
      erklaerung: "Im Maximum k. Ordnung beträgt der Wegunterschied $k \\cdot \\lambda$. Der zweite Zeiger hat sich genau $k$-mal herumgedreht und zeigt wieder wie der erste.",
    },
    kriterien: "Zeiger als Phasenbild. Maximum: Phasenunterschied $2\\pi \\cdot k$.",
    musterloesung: { zustand: { s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, 1) } },
  },
  {
    id: "interferenz-7-zeiger-minimum",
    titel: "Zeiger am Minimum",
    sim: "interferenz",
    aufgabe: "Beim Doppelspalt gibt es zwischen den hellen Maxima dunkle Stellen. Finde mit der Zeigerkette eine dunkle Stelle zwischen der Mitte und dem Maximum 1. Ordnung. Die Intensität soll dort fast null sein. Beschreibe, wie die beiden Zeiger dort stehen.",
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "blende", "N", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm", "sp-zeiger"],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "intensitaet", wert: 0, tol: 0.03, beschreibung: "Die Intensität $\\frac{I}{I_{0}}$ am Messpunkt ist fast null (unter 0,03)" }],
    },
    tipps: [
      "Schau auf die Länge des Summenzeigers. Das Quadrat seiner Länge ist die Helligkeit.",
      "Das Minimum liegt genau in der Mitte zwischen dem Maximum 0. und dem Maximum 1. Ordnung.",
      "Dort ist der zweite Zeiger um eine halbe Umdrehung gedreht. Beide Zeiger zeigen entgegengesetzt und heben sich auf. Das passiert bei etwa $2{,}6\\,\\mathsf{mm}$.",
    ],
    lernziel: "Du erkennst, dass im Minimum die Zeiger sich aufheben, weil der Wegunterschied eine halbe Wellenlänge beträgt.",
    fragen: { vorher: "Wie müssen zwei gleich lange Zeiger stehen, damit ihre Summe null ist?" },
    verstaendnis: {
      frage: "Wie groß ist der Wegunterschied im ersten Minimum neben der Mitte?",
      optionen: ["Eine halbe Wellenlänge", "Eine ganze Wellenlänge", "Null, weil sich die Wellen auslöschen"],
      richtig: 0,
      erklaerung: "Bei einer halben Wellenlänge Unterschied treffen Wellenberg und Wellental aufeinander. Die beiden Zeiger zeigen entgegengesetzt, die Summe ist null.",
    },
    kriterien: "Minimum: Phasenunterschied $\\pi$. Position $s \\approx \\frac{d_{1}}{2}$ bei zwei Spalten.",
    musterloesung: { zustand: { s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, 1) / 2 } },
  },
  {
    id: "interferenz-8-laser-x",
    titel: "Die Wellenlänge von Laser X bestimmen",
    sim: "interferenz",
    aufgabe: "Ein Laser X hat eine dir unbekannte Wellenlänge (jedes Level hat seinen eigenen Laser X). Er leuchtet auf den Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$. Den Schirmabstand wählst du selbst, er darf zwischen $0{,}5\\,\\mathsf{m}$ und $5{,}0\\,\\mathsf{m}$ liegen. Setze den Messpunkt nacheinander auf die Maxima und übernimm sie in die Tabelle. Zähle die Ordnung $k$ vom Maximum in der Mitte aus und lies den Abstand $d_{k}$ an der Lupe ab, das geht nur auf etwa $1\\,\\mathsf{mm}$ genau. Trag beides ein und bestimme $\\lambda$ aus der Steigung von $\\sin(\\alpha_{k})$ gegen $k$.",
    setup: { start: SETUP_X, gesperrt: ["licht", "blende", "N", "b", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild", "auswertung"] },
    anzeigen: ["sp-schirm"],
    ziel: { typ: "ergebnis", groesse: "\\lambda", wert: LASER_X, relTol: 0.05, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "sin-k" },
    tipps: [
      "Der Fehler beim Ablesen ist immer etwa gleich groß, egal wo das Maximum liegt. Wie groß ist er im Vergleich zum Abstand $d_{k}$, wenn der Schirm nah steht und wenn er weit weg steht? Nimm außerdem mehrere Maxima auf, nicht nur eines. Das Maximum in der Mitte zählt nicht, es hat die Ordnung 0. Manche Ordnungen fehlen, weil sie im Minimum der Spaltfunktion liegen.",
      "Aus dem Abstand $d_{k}$ und dem Schirmabstand $a$ berechnest du den Winkel mit $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$. Die Auswertung der Tabelle macht das für dich. Je weiter der Schirm steht, desto größer sind die Abstände $d_{k}$ und desto weniger fällt der Ablesefehler ins Gewicht.",
      "Aus $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ folgt $\\lambda = g \\cdot \\frac{\\sin(\\alpha_{k})}{k}$, also $\\lambda = g \\cdot$ Steigung.",
    ],
    lernziel: "Du bestimmst eine unbekannte Wellenlänge aus mehreren Maxima, indem du $\\sin(\\alpha_{k})$ gegen $k$ aufträgst, und planst den Schirmabstand so, dass der Ablesefehler wenig stört.",
    fragen: { vorher: "Wie hängt der Abstand der Maxima von der Wellenlänge ab?", nachher: "Warum misst du mehrere Maxima statt nur das erste?" },
    verstaendnis: {
      frage: "Der Ablesefehler am Messpunkt beträgt etwa $1\\,\\mathsf{mm}$. Was bewirkt ein größerer Schirmabstand $a$ für die Messung von $\\lambda$?",
      optionen: [
        "Die Abstände $d_{k}$ werden größer, der gleiche Ablesefehler macht relativ weniger aus.",
        "Der Ablesefehler wächst im gleichen Verhältnis mit, deshalb ändert sich die Genauigkeit nicht.",
        "Ein kleiner Schirmabstand ist besser, weil das Licht dort heller ist und die Maxima klarer sind.",
      ],
      richtig: 0,
      erklaerung: "Der Ablesefehler von etwa $1\\,\\mathsf{mm}$ hängt nicht vom Schirmabstand ab, die Abstände $d_{k} \\approx k \\cdot \\frac{\\lambda \\cdot a}{g}$ wachsen aber mit $a$. Der relative Fehler $\\frac{1\\,\\mathsf{mm}}{d_{k}}$ sinkt also. Aus demselben Grund helfen höhere Ordnungen: Sie liegen weiter außen. Die Helligkeit auf dem Schirm spielt in der Simulation keine Rolle.",
    },
    kriterien: "Ergebnis innerhalb von 5 % von 473 nm. Schirmabstand frei. Das Kind zählt $k$ selbst und liest $d_{k}$ an der Lupe ab (Toleranz $1\\,\\mathsf{mm}$, ohne Hilfslinie); der Schalter Ablesefehler ist aus, weil der Fehler beim Ablesen wirklich entsteht. Selbsttest: Auch im ungünstigsten Fall (alle Ablesungen $1\\,\\mathsf{mm}$ zu groß) bleibt das Ergebnis mit den Ordnungen 1 bis 4 bei $a \\geq 4\\,\\mathsf{m}$ unter 5 %; bei kleinem Schirmabstand ist der Fehler größer. Musterlösung $a = 5{,}0\\,\\mathsf{m}$.",
    musterloesung: { messreihe: messreiheX },
  },
  {
    id: "interferenz-9-fehlersuche-gitter",
    titel: "Fehlersuche: Das Gitter wirkt wie ein Doppelspalt",
    sim: "interferenz",
    aufgabe: "Du hast ein Gitter mit 300 Linien je Millimeter eingesetzt. Es soll scharfe Hauptmaxima liefern. Auf dem Schirm siehst du aber breite, verwaschene Maxima und keine scharfen Linien. Irgendwo im Aufbau steckt ein Fehler. Alle Einstellungen darfst du ändern. Finde den Fehler, behebe ihn und nenne die Ursache.",
    setup: { start: { licht: 0, blende: 3, N: 2, b: 50e-6, a: 1, s: 0, kurve: false }, gesperrt: [], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "fehlersuche",
      bedingungen: [{ groesse: "N", wert: 100, tol: 0, beschreibung: "Das ganze Gitter ist beleuchtet (100 Spalte)" }],
      ursache: {
        frage: "Was war falsch eingestellt?",
        optionen: [
          "Der Schirm stand zu weit von der Blende entfernt",
          "Das Laserlicht hatte die falsche Wellenlänge",
          "Es waren nur zwei Spalte des Gitters beleuchtet",
          "Das Gitter hatte zu wenige Linien je Millimeter",
        ],
        richtig: 2,
        erklaerung: "Mit zwei beleuchteten Spalten wirkt auch ein Gitter wie ein Doppelspalt. Erst wenn viele Spalte beleuchtet sind, werden die Hauptmaxima schmal und scharf.",
      },
    },
    tipps: [
      "Lies den Text unter dem Schirmbild. Was sagt er über die Breite der Maxima?",
      "Ändere die Einstellungen nacheinander und beobachte jedes Mal die Maxima: Werden sie schmaler, wenn du die Lichtfarbe, den Schirmabstand oder das Gitter wechselst? Welche Einstellung bestimmt, wie viele Wellen sich überlagern?",
      "Ein Gitter wirkt nur scharf, wenn viele Spalte mitwirken. Suche die Einstellung für die Zahl der beleuchteten Spalte und prüfe, ob die Maxima mit dem größten Wert schmal werden.",
    ],
    lernziel: "Du findest den Fehler, wenn ein Gitter breite statt scharfer Maxima zeigt: Zu wenige Spalte sind beleuchtet.",
    fragen: { vorher: "Woran erkennst du auf dem Schirm, dass ein Gitter richtig arbeitet?", nachher: "Welche Einstellungen hast du ausprobiert, bevor du die Ursache gefunden hast? Woran hast du gemerkt, dass sie nicht schuld waren?" },
    verstaendnis: {
      frage: "Du beleuchtest nur ein Stück des Gitters mit einem sehr schmalen Strahl. Was siehst du?",
      optionen: ["Breite, unscharfe Maxima, weil nur wenige Spalte mitwirken", "Noch schärfere Maxima, weil der Strahl schmaler und gebündelter ist", "Dieselben scharfen Maxima, nur dunkler, weil weniger Licht ankommt"],
      richtig: 0,
      erklaerung: "Die Schärfe der Maxima hängt von der Zahl der Spalte ab, die mitwirken. Beleuchtet ein dünner Laserstrahl nur wenige Spalte, sind die Maxima breit. Ein schmaler Strahl macht sie also nicht schärfer. Die Zahl der Spalte bestimmt nicht nur die Helligkeit, sondern vor allem die Breite.",
    },
    kriterien: "Fehler: Zahl der beleuchteten Spalte $N = 2$ statt 100 (typische Falle am Übergang Doppelspalt zu Gitter). Keine Regler gesperrt: Der Selbsttest prüft, dass kein anderer Regler allein das Ziel erreicht.",
    musterloesung: { zustand: { N: 100 }, ursache: 2 },
  },
  {
    id: "interferenz-10-weisslicht",
    titel: "Weißlicht am Gitter: Spektren und Überlappung",
    sim: "interferenz",
    aufgabe: "Auf ein Gitter mit 300 Linien je Millimeter fällt bisher rotes Laserlicht. Du tauschst es gegen Weißlicht. Entscheide zuerst, wie das Maximum 1. Ordnung neben der Mitte aussieht. Probiere es dann aus, schau dir auch die höheren Ordnungen an und begründe.",
    setup: { start: { licht: 0, blende: 3, N: 100, b: 50e-6, a: 1, s: 0, kurve: false }, gesperrt: ["blende", "N", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Wie sieht das Maximum 1. Ordnung bei Weißlicht aus?",
        optionen: ["Ein weißer Fleck, nur etwas breiter als bei Laserlicht", "Ein farbiges Band, außen rot und innen blau", "Ein farbiges Band, außen blau und innen rot"],
        richtig: 1,
      },
      versuch: [
        { groesse: "weiss", ist: true, beschreibung: "Du hast Weißlicht eingestellt" },
        { groesse: "g", wert: GITTER_300, tol: 1e-8, beschreibung: "Das Gitter hat 300 Linien je Millimeter" },
      ],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Blaues Licht hat die größte Wellenlänge und wird deshalb am stärksten abgelenkt, so wie im Prisma.",
          "Jede Farbe hat ihre eigene Wellenlänge. Rotes Licht wird am stärksten abgelenkt, blaues am schwächsten.",
          "Die Spalte färben das Licht, je nach Spaltbreite entsteht eine andere Farbe.",
        ],
        richtig: 1,
        erklaerung: "Aus $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ folgt: Je größer $\\lambda$, desto größer $\\alpha_{k}$. In der Mitte ($k = 0$) fallen alle Farben zusammen und ergeben Weiß.",
      },
    },
    tipps: [
      "Schau auf das Maximum 1. Ordnung und auf die Mitte. Ist die Mitte auch farbig?",
      "Jede Farbe hat ihre eigene Wellenlänge. Das Gitter trennt sie, weil das Maximum jeder Farbe an einem anderen Ort liegt.",
      "Vergleiche $\\sin(\\alpha_{1}) = \\frac{\\lambda}{g}$ für Rot und für Blau. Welche Wellenlänge ist größer? Wo liegt dann das Maximum?",
    ],
    lernziel: "Du erklärst das Farbspektrum am Gitter und siehst, dass sich höhere Ordnungen überlappen.",
    fragen: { vorher: "Weißes Licht besteht aus allen Farben. Was macht das Gitter mit ihnen?" },
    verstaendnis: {
      frage: "Das sichtbare Licht reicht von etwa $400\\,\\mathsf{nm}$ bis $700\\,\\mathsf{nm}$. Welche Spektren überlappen sich am Gitter?",
      optionen: ["Das 1. und das 2. Spektrum", "Das 2. und das 3. Spektrum", "Keine, sie liegen immer getrennt"],
      richtig: 1,
      erklaerung: "Das $k$-te Spektrum endet bei $k \\cdot 700\\,\\mathsf{nm}$, das nächste beginnt bei $(k+1) \\cdot 400\\,\\mathsf{nm}$. Für $k = 1$ ist $700 < 800$, die Spektren überlappen nicht. Für $k = 2$ ist $1400 > 1200$: Das Rot der 2. Ordnung liegt dort, wo das Blau der 3. Ordnung anfängt.",
    },
    kriterien: "Gewertet wird die Begründung. Überlappung ab der 2. Ordnung: $2 \\cdot 700\\,\\mathsf{nm} > 3 \\cdot 400\\,\\mathsf{nm}$.",
    musterloesung: { zustand: { licht: 3 }, vorhersage: { wahl: 1, begruendung: 1 } },
  },
  {
    id: "interferenz-11-einzelspalt-breite",
    titel: "eA: Die Spaltbreite am Einzelspalt wählen",
    sim: "interferenz",
    aufgabe: "Rotes Laserlicht ($\\lambda = 650\\,\\mathsf{nm}$) fällt auf einen Einzelspalt. Gerade ist der Spalt $50\\,\\mathsf{\\mu m}$ breit und der Schirm steht $2{,}0\\,\\mathsf{m}$ entfernt. Das helle Maximum in der Mitte soll bis zum ersten dunklen Minimum etwa $13\\,\\mathsf{mm}$ von der Mitte reichen. Rechne aus, wie du Spaltbreite $b$ und Schirmabstand $a$ dafür einstellen kannst, und stelle es ein. Beide darfst du ändern.",
    setup: { start: { licht: 0, blende: 5, N: 2, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "blende", "N"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "einzel", ist: true, beschreibung: "Es ist der Einzelspalt eingestellt" },
        { groesse: "d1", wert: 0.013, tol: 0.001, beschreibung: "Das erste Minimum liegt $13\\,\\mathsf{mm}$ von der Mitte entfernt (auf 1 mm genau)" },
      ],
    },
    tipps: [
      "Je schmaler der Spalt und je weiter der Schirm, desto weiter liegt das erste Minimum von der Mitte. Probiere aus, was jeder Regler allein bewirkt.",
      "Für das erste Minimum gilt $b \\cdot \\sin(\\alpha_{1}) = \\lambda$. Bei kleinen Winkeln ist $\\sin(\\alpha_{1}) \\approx \\frac{d_{1}}{a}$.",
      "Löse nach $b$ auf. Es gilt $b = \\frac{\\lambda \\cdot a}{d_{1}}$. Setze $\\lambda = 650\\,\\mathsf{nm}$, $d_{1} = 13\\,\\mathsf{mm}$ und einen Schirmabstand $a$ deiner Wahl ein. Zu jedem Abstand gehört eine Spaltbreite.",
    ],
    lernziel: "Du bestimmst am Einzelspalt die Spaltbreite $b$ aus dem ersten Minimum und findest mehrere passende Kombinationen aus $b$ und $a$ (eA).",
    fragen: { vorher: "Was passiert mit der Breite des hellen Streifens in der Mitte, wenn der Spalt schmaler wird?", nachher: "Du hast mehr als einen Weg zu 13 mm. Welche der beiden Größen würdest du ändern, wenn der Schirm nicht verstellbar wäre?" },
    verstaendnis: {
      frage: "Du halbierst die Spaltbreite $b$. Was passiert mit dem Abstand des ersten Minimums von der Mitte?",
      optionen: ["Er halbiert sich", "Er verdoppelt sich", "Er bleibt gleich"],
      richtig: 1,
      erklaerung: "Aus $b \\cdot \\sin(\\alpha_{1}) = \\lambda$ folgt: Halbes $b$ braucht doppelten $\\sin(\\alpha_{1})$. Ein schmalerer Spalt beugt das Licht stärker.",
    },
    kriterien: "Einzelspalt: $b = \\frac{\\lambda \\cdot a}{d_{1}}$. Der Regler bietet 50, 100 und 200 µm. Drei Wege: $b = 50\\,\\mathsf{\\mu m}$ mit $a = 1{,}0\\,\\mathsf{m}$, $b = 100\\,\\mathsf{\\mu m}$ mit $a = 2{,}0\\,\\mathsf{m}$ (Musterlösung), $b = 200\\,\\mathsf{\\mu m}$ mit $a = 4{,}0\\,\\mathsf{m}$.",
    musterloesung: { zustand: { b: 100e-6 } },
  },
  {
    id: "interferenz-12-einzelspalt-lambda",
    titel: "eA: Laser X am Einzelspalt",
    sim: "interferenz",
    aufgabe: "Hier steht ein anderer Laser X als im vorigen Level, seine Wellenlänge ist dir unbekannt. Er leuchtet auf einen Einzelspalt der Breite $b = 100\\,\\mathsf{\\mu m}$. Den Schirmabstand wählst du selbst. Setze den Messpunkt nacheinander auf mindestens drei passende Stellen des Musters und übernimm sie in die Tabelle. Zähle die dunklen Minima von der Mitte aus: Das erste dunkle Minimum neben dem breiten hellen Maximum hat die Ordnung $k = 1$. Lies den Abstand $d_{k}$ an der Lupe ab, das geht nur auf etwa $1\\,\\mathsf{mm}$ genau. Trag beides ein und bestimme $\\lambda$ aus der Steigung von $\\sin(\\alpha_{k})$ gegen $k$.",
    setup: { start: SETUP_E, gesperrt: ["licht", "blende", "N", "b", "kurve", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild", "auswertung"] },
    anzeigen: ["sp-schirm"],
    ziel: { typ: "ergebnis", groesse: "\\lambda", wert: LASER_X2, relTol: 0.05, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "sin-k" },
    tipps: [
      "Beim Einzelspalt gibt es dunkle Minima neben dem breiten hellen Maximum. Die Tabelle nimmt nur Stellen, die zu einem Minimum gehören. Setze den Messpunkt auf die dunklen Stellen. Je weiter der Schirm steht, desto weniger fällt der Ablesefehler ins Gewicht.",
      "Für die Minima gilt $b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$. In der Tabelle steht in der Spalte $g$ jetzt die Spaltbreite $b$.",
      "Die Steigung der Ursprungsgeraden ist $\\frac{\\lambda}{b}$. Also ist $\\lambda = b \\cdot$ Steigung.",
    ],
    lernziel: "Du bestimmst die Wellenlänge aus den Minima des Einzelspalts und siehst, dass dieselbe Auswertung wie beim Doppelspalt funktioniert (eA).",
    fragen: { vorher: "Woran erkennst du auf dem Schirm, ob du ein Minimum getroffen hast?", nachher: "Wie hast du den Schirmabstand gewählt und warum? Was misst du am Einzelspalt anders als am Doppelspalt?" },
    verstaendnis: {
      frage: "Was unterscheidet die Auswertung am Einzelspalt von der am Doppelspalt?",
      optionen: ["Du misst Minima statt Maxima und setzt $b$ statt $g$ ein.", "Du misst keinen Schirmabstand, denn er hebt sich heraus.", "Du misst die Maxima, weil sie beim Einzelspalt am hellsten sind."],
      richtig: 0,
      erklaerung: "Beim Einzelspalt gilt $b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ für die Minima. Das ist dieselbe Form wie beim Doppelspalt, nur mit $b$ statt $g$.",
    },
    kriterien: "Ergebnis innerhalb von 5 % von 589 nm. Einzelspalt-Minima mit $b = 100\\,\\mathsf{\\mu m}$, Schirmabstand frei. Das Kind zählt $k$ selbst und liest $d_{k}$ an der Lupe ab (Toleranz $1\\,\\mathsf{mm}$, ohne Hilfslinie); der Schalter Ablesefehler ist aus. Selbsttest: Auch im ungünstigsten Fall (alle Ablesungen $1\\,\\mathsf{mm}$ zu groß) bleibt das Ergebnis mit den Minima 1 bis 5 bei $a \\geq 4\\,\\mathsf{m}$ unter 5 % (die Minima liegen dreimal so weit außen wie beim Doppelspalt von Laser X). Musterlösung $a = 5{,}0\\,\\mathsf{m}$.",
    musterloesung: { messreihe: messreiheE },
  },
  {
    id: "interferenz-13-ablesen-ueben",
    titel: "Am Schirm ablesen",
    sim: "interferenz",
    aufgabe: "Rotes Laserlicht fällt auf einen Doppelspalt. Unter dem Schirmbild zeigt dir die Lupe einen kleinen Ausschnitt des Schirms mit einem Maßband in Millimetern. Setze den Messpunkt nacheinander auf drei verschiedene Maxima neben der Mitte und übernimm jede Einstellung in die Tabelle. Zähle die Ordnung $k$ vom Maximum in der Mitte aus ($k = 0$). Lies am Maßband ab, wie weit die Mitte des hellen Streifens von der Mitte des Schirms entfernt ist, das ist $d_{k}$. Trag $k$ und $d_{k}$ in der Tabelle ein.",
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, ablesefehler: false, ablesen: 1 }, gesperrt: ["licht", "blende", "N", "b", "a", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: { typ: "messreihe", spalte: "d", von: 0.002, bis: 0.5, n: 3, beschreibung: "Drei abgelesene Abstände verschiedener Maxima" },
    tipps: [
      "Das Maximum in der Mitte des Schirms hat die Ordnung $k = 0$. Zähle von dort die hellen Streifen nach außen. Der erste helle Streifen neben der Mitte hat die Ordnung $k = 1$.",
      "Auf dem Maßband liegt die Null in der Mitte des Schirms. Die Zahlen sind in Millimetern, ein kleiner Strich ist $1\\,\\mathsf{mm}$. Die gestrichelte Hilfslinie zeigt dir, wo die Mitte des Streifens auf dem Maßband liegt. Du darfst auch zwischen zwei Strichen schätzen.",
      "Links von der Mitte sind die Zahlen negativ. Trag den Abstand ohne Vorzeichen ein, zum Beispiel 10,4. Die Tabelle erwartet Millimeter.",
    ],
    lernziel: "Du zählst die Ordnung $k$ eines Maximums selbst und liest seinen Abstand $d_{k}$ von der Mitte an einem Maßband mit Millimeterteilung ab (gA).",
    fragen: { vorher: "Warum zählst du die Ordnung von der Mitte des Schirms aus und nicht vom Rand?" },
    verstaendnis: {
      frage: "Die Mitte des hellen Streifens liegt knapp links vom Strich bei $35\\,\\mathsf{mm}$, ungefähr $0{,}2\\,\\mathsf{mm}$ davor. Was trägst du für $d_{k}$ ein?",
      optionen: ["$34{,}8\\,\\mathsf{mm}$", "$35{,}2\\,\\mathsf{mm}$", "$3{,}48\\,\\mathsf{mm}$"],
      richtig: 0,
      erklaerung: "Ein Stück vor dem Strich bei $35\\,\\mathsf{mm}$ heißt: etwas weniger als 35, also $34{,}8\\,\\mathsf{mm}$. Mit $35{,}2\\,\\mathsf{mm}$ liest du auf die falsche Seite des Strichs. Die Skala ist in Millimetern, die Tabelle erwartet ebenfalls Millimeter.",
    },
    kriterien: "Einstieg in das Messen am Schirm: $k$ und $d_{k}$ kommen nicht mehr automatisch in die Tabelle, das Kind zählt und liest ab. Die Lupe zeigt eine Hilfslinie vom Streifen zum Maßband, die Toleranz für $d_{k}$ ist $1{,}5\\,\\mathsf{mm}$ (später ohne Hilfslinie $1{,}0\\,\\mathsf{mm}$), $k$ muss genau stimmen. Schirmabstand und Laser sind fest. Die Tabelle erkennt falsche Ordnung, falsche Einheit und die Richtung der Abweichung.",
    musterloesung: { messreihe: [1, 2, 3].map((k) => ({ s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, k) })) },
  },
];

/** Liste für das Register: die beiden Messlevel des Selbsttests (Gitter, Laser X) stehen vorn, die Reihenfolge im Kurs legt KURS fest */
const VORN = ["interferenz-5-gitter", "interferenz-8-laser-x"];
export const INTERFERENZ_LEVEL: KursLevel[] = [...VORN.map((id) => ALLE_LEVEL.find((l) => l.id === id)!), ...ALLE_LEVEL.filter((l) => !VORN.includes(l.id))];

const nach = (id: string) => INTERFERENZ_LEVEL.find((l) => l.id === id)!;

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: interferenz/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "interferenz-e-gangunterschied",
    titel: "Wie entstehen Maxima und Minima?",
    lernziel: "Du erklärst mit Elementarwellen und dem Gangunterschied $\\Delta s = g \\cdot \\sin(\\alpha)$, wo am Doppelspalt Maxima und Minima liegen.",
    bloecke: [
      { typ: "text", text: "Du hast gesehen, dass der Doppelspalt helle und dunkle Streifen erzeugt und dass ihre Lage von $g$ und $\\lambda$ abhängt. Jetzt geht es darum, warum das so ist.\nLicht ist eine Welle. Nach Huygens ist jeder Punkt, den eine Welle erreicht, Ausgangspunkt einer neuen Kreiswelle, einer Elementarwelle. Am Doppelspalt gehen von beiden Spalten Elementarwellen aus, und sie laufen ineinander. Wo Berg auf Berg trifft, verstärken sich die Wellen. Wo Berg auf Tal trifft, löschen sie sich aus. Das nennt man Interferenz." },
      { typ: "bild", bild: "interferenz-huygens", unterschrift: "Von jedem Spalt laufen Kreiswellen aus, blau von Spalt 1, grün von Spalt 2. Die Bögen sind Wellenberge im Abstand $\\lambda$. Die gestrichelten Linien zeigen die Richtungen der Maxima. Spaltabstand und Winkel sind stark vergrößert, in Wirklichkeit ist $g$ mehrere hundert Mal so groß wie $\\lambda$." },
      { typ: "text", text: "Entscheidend ist der Gangunterschied $\\Delta s$: Wie viel länger ist der Weg der Welle von einem Spalt als der Weg der Welle vom anderen? Der Schirm ist weit weg, deshalb laufen die Strahlen zu einem Schirmpunkt praktisch parallel unter dem Winkel $\\alpha$. Aus dem rechtwinkligen Dreieck mit dem Spaltabstand $g$ als Hypotenuse folgt der Umweg:" },
      { typ: "formel", tex: "\\Delta s = g \\cdot \\sin(\\alpha)", text: "$g$ ist der Abstand der beiden Spalte, $\\alpha$ der Winkel zwischen der Richtung zum Schirmpunkt und der Mittellinie. $\\Delta s$ ist das Stück, das die Welle von Spalt 2 zusätzlich läuft." },
      { typ: "bild", bild: "interferenz-gang", unterschrift: "Verstelle den Winkel $\\alpha$ und beobachte den Gangunterschied. Das braun markierte Stück ist $\\Delta s$. Rechts siehst du die beiden Wellen, die am Schirmpunkt ankommen, und ihre Summe. In der Zeichnung ist $g = 3\\,\\lambda$, stark vergrößert, damit schon bei kleinen Winkeln Maxima entstehen." },
      { typ: "formel", tex: "g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda \\quad (k = 0, 1, 2, \\dots)", text: "Bedingung für das Maximum $k$-ter Ordnung. Der Gangunterschied ist ein ganzes Vielfaches von $\\lambda$, die Wellen kommen im Gleichtakt an. In der Mitte ist $k = 0$." },
      { typ: "merke", text: "Maximum: $\\Delta s = k \\cdot \\lambda$, Berg trifft auf Berg. Minimum: $\\Delta s = (k + \\frac{1}{2}) \\cdot \\lambda$, Berg trifft auf Tal. Das erste Minimum neben der Mitte hat $k = 0$ und liegt bei $\\Delta s = \\frac{\\lambda}{2}$.\nIst $g$ kleiner, braucht $\\sin(\\alpha)$ einen größeren Wert, damit $\\Delta s$ die Länge $\\lambda$ erreicht. Deshalb rücken die Maxima weiter auseinander.\nIm Minimum geht kein Licht verloren. Die Energie kommt in den Maxima an: Dort ist es vierfach so hell wie bei einem einzelnen Spalt, im Mittel über den Schirm doppelt so hell." },
    ],
    fragen: [
      {
        frage: "Am Schirmpunkt kommen die Wellen beider Spalte mit dem Gangunterschied $\\Delta s = 1{,}5 \\cdot \\lambda$ an. Was siehst du dort?",
        optionen: [
          "Ein Maximum, denn der Gangunterschied ist größer als eine ganze Wellenlänge.",
          "Ein Minimum, denn Berg trifft auf Tal.",
          "Eine mittlere Helligkeit, denn $1{,}5$ liegt genau zwischen 1 und 2.",
        ],
        richtig: 1,
        erklaerung: "Es gilt $1{,}5 \\cdot \\lambda = (1 + \\frac{1}{2}) \\cdot \\lambda$. Zu den ganzen Wellenlängen kommt eine halbe dazu, also trifft Berg auf Tal und die Wellen löschen sich aus. Ein Maximum gibt es nur bei ganzen Vielfachen von $\\lambda$, hier bei $1 \\cdot \\lambda$ und $2 \\cdot \\lambda$.",
      },
      {
        frage: "Im Minimum des Doppelspalts kommt kein Licht an. Wohin ist die Lichtenergie dort gegangen?",
        optionen: [
          "Sie geht verloren, denn die Wellen vernichten sich gegenseitig.",
          "Sie wird von den Spalten aufgenommen, deshalb werden die Blenden warm.",
          "Sie ist auf dem Schirm anders verteilt: Insgesamt kommt genauso viel Licht an, es steckt in den Maxima.",
        ],
        richtig: 2,
        erklaerung: "Auslöschen heißt nicht, dass Energie verschwindet. Die Wellen verteilen ihre Energie nur anders auf dem Schirm. Was im Minimum fehlt, steckt in den Maxima: Dort ist es vierfach so hell wie bei einem einzelnen Spalt, im Mittel über den Schirm doppelt so hell, so wie bei zwei unabhängigen Spalten.",
      },
    ],
    kriterien: "Huygens, Gangunterschied $\\Delta s = g \\cdot \\sin(\\alpha)$ und die Bedingungen für Maxima und Minima als Erklärung für die Vorhersagen davor (Spaltabstand, Wellenlänge). Das Widget zeigt $\\Delta s$ und die Wellen mit Summe für $g = 3\\,\\lambda$ (stark vergrößert; echte Winkel am Doppelspalt liegen unter $1^{\\circ}$). Typische Fehlvorstellungen in den Fragen: größerer Gangunterschied heißt Maximum, Auslöschung vernichtet Energie.",
  },
  {
    art: "erklaeren",
    id: "interferenz-e-gitter",
    titel: "Warum werden die Maxima schärfer?",
    lernziel: "Du erklärst, warum viele Spalte die Hauptmaxima nicht verschieben, sondern schmaler und heller machen.",
    bloecke: [
      { typ: "text", text: "Du hast gesehen, dass die Maxima bei 100 statt 2 Spalten an ihrem Ort bleiben und viel schmaler werden. Warum?\nDie Maxima liegen bei $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$. Diese Bedingung vergleicht nur benachbarte Spalte. Sie enthält die Spaltzahl $N$ nicht. In einem Maximum kommen die Wellen aller Spalte im Gleichtakt an, ganz gleich, wie viele es sind. Deshalb bleibt der Ort gleich." },
      { typ: "text", text: "Neben dem Maximum ändert sich viel. Weicht $\\Delta s$ nur wenig von $k \\cdot \\lambda$ ab, sind die Wellen benachbarter Spalte fast in Phase. Der Gangunterschied vom ersten bis zum letzten Spalt ist aber $(N - 1)$ mal so groß. Bei vielen Spalten sind die Wellen schon bei einer kleinen Abweichung gleichmäßig über eine ganze Schwingung verteilt. Zu fast jeder Welle gibt es eine, die genau entgegengesetzt schwingt. Ihre Summe ist null." },
      { typ: "formel", tex: "\\Delta s = \\frac{\\lambda}{N}", text: "So weit neben dem Maximum liegt das erste Minimum, gemessen als Gangunterschied benachbarter Spalte. Beim Doppelspalt ($N = 2$) sind es $\\frac{\\lambda}{2}$, bei $N = 20$ nur $\\frac{\\lambda}{20}$. Das Maximum ist dann etwa $10$ mal so schmal." },
      { typ: "bild", bild: "interferenz-gitter", unterschrift: "Wähle die Spaltzahl $N$. Die Kurve zeigt die Helligkeit, bezogen auf die Höhe des Hauptmaximums. Die Maxima bleiben bei $k = -1$, $0$ und $1$ und werden schmaler, gestrichelt der Doppelspalt zum Vergleich. Der Balken zeigt die Helligkeit eines Hauptmaximums. $I_{1}$ ist die Helligkeit, die ein einzelner Spalt allein am selben Ort liefert. Die Spalte sind hier sehr schmal angenommen." },
      { typ: "text", text: "Zwischen zwei Hauptmaxima liegen bei $N$ Spalten $N - 1$ Minima und $N - 2$ schwache Nebenmaxima. Bei großem $N$ sind sie kaum zu sehen.\nAuch die Helligkeit ändert sich. Im Maximum addieren sich die Amplituden aller $N$ Wellen, das ergibt das $N$-fache einer Welle. Die Helligkeit wächst mit dem Quadrat, also auf $N^{2} \\cdot I_{1}$. Durch das Gitter kommt aber nur etwa $N$ mal so viel Licht wie durch einen Spalt. Das passt zusammen: Die Maxima sind $N^{2}$ mal so hoch, aber etwa $N$ mal so schmal." },
      { typ: "merke", text: "Mehr Spalte verschieben die Hauptmaxima nicht, denn $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ gilt für jede Spaltzahl. Sie machen die Maxima schmaler (Breite etwa $\\frac{1}{N}$) und heller (Höhe $N^{2} \\cdot I_{1}$).\nEin Gitter liefert deshalb scharfe Linien, an denen du den Ort genau ablesen kannst. Sind nur wenige Spalte beleuchtet, bleibt es unscharf, auch bei vielen Linien je Millimeter." },
    ],
    fragen: [
      {
        frage: "Ein Gitter mit 20 beleuchteten Spalten hat denselben Spaltabstand wie ein Doppelspalt. Wie sieht sein Maximum 1. Ordnung im Vergleich aus?",
        optionen: [
          "Etwa 400 mal so schmal, denn $N^{2} = 400$.",
          "Etwa 10 mal so schmal und etwa 100 mal so hell.",
          "Gleich breit, aber heller, denn nur die Zahl der Wellen wächst.",
        ],
        richtig: 1,
        erklaerung: "Die Breite wächst wie $\\frac{1}{N}$, also ist das Maximum bei $N = 20$ etwa $\\frac{20}{2} = 10$ mal so schmal wie bei $N = 2$. Die Höhe wächst mit $N^{2}$: $\\frac{400}{4} = 100$ mal so hell. Das Quadrat betrifft die Helligkeit, nicht die Breite.",
      },
      {
        frage: "Warum liegt das Maximum 1. Ordnung bei 20 Spalten am selben Ort wie bei 2 Spalten?",
        optionen: [
          "Weil benachbarte Spalte auch beim Gitter den Gangunterschied $\\lambda$ haben. Die Bedingung $g \\cdot \\sin(\\alpha_{1}) = \\lambda$ enthält $N$ nicht.",
          "Weil das Licht der zusätzlichen Spalte nicht bis zum Schirm kommt und nur die beiden äußeren wirken.",
          "Weil sich die Wirkung der zusätzlichen Spalte genau aufhebt und nur zwei Spalte übrig bleiben.",
        ],
        richtig: 0,
        erklaerung: "Im Maximum 1. Ordnung ist der Gangunterschied zwischen je zwei Nachbarspalten $\\lambda$. Dann sind auch alle anderen Wellen im Gleichtakt. Alle Spalte tragen bei, sie stören sich nicht und heben sich nicht auf. Nur neben dem Maximum löschen sie sich bei großem $N$ viel besser aus.",
      },
    ],
    kriterien: "Warum viele Spalte die Maxima schärfer und heller machen, ohne sie zu verschieben: Bedingung enthält $N$ nicht, erstes Minimum bei $\\Delta s = \\frac{\\lambda}{N}$, Höhe $N^{2}$, Breite etwa $\\frac{1}{N}$. Das Widget zeigt die Helligkeit für $N = 2, 3, 5, 10, 20$ bei sehr schmalen Spalten (ohne Spaltfunktion). Es stützt die Begründung im Level „Vorhersage: Vom Doppelspalt zum Gitter“ und die Fehlersuche am Gitter.",
  },
  {
    art: "erklaeren",
    id: "interferenz-e-schirm",
    titel: "Vom Winkel zum Abstand auf dem Schirm",
    lernziel: "Du rechnest vom Winkel $\\alpha_{k}$ auf den Abstand $d_{k}$ auf dem Schirm und weißt, warum bei kleinen Winkeln $d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}$ gilt.",
    bloecke: [
      { typ: "text", text: "Bisher hast du mit dem Winkel $\\alpha_{k}$ gerechnet. Auf dem Schirm kannst du aber nur Abstände messen: den Abstand $d_{k}$ des Maximums $k$-ter Ordnung von der Mitte und den Schirmabstand $a$ zwischen Blende und Schirm. Im rechtwinkligen Dreieck aus $a$, $d_{k}$ und dem Strahl zum Maximum gilt:" },
      { typ: "formel", tex: "\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}", text: "$d_{k}$ ist der Abstand des Maximums von der Mitte, $a$ der Abstand zwischen Blende und Schirm. Die Maximumbedingung $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ enthält aber den Sinus, nicht den Tangens." },
      { typ: "bild", bild: "interferenz-schirm", unterschrift: "Verstelle den Winkel. Im Dreieck gilt $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$ und $\\sin(\\alpha_{k}) = \\frac{d_{k}}{r}$, wenn $r$ die Länge des Strahls bis zum Maximum ist. Der Winkel ist stark vergrößert. Am echten Doppelspalt ist er viel kleiner, dann sind $a$ und $r$ kaum zu unterscheiden." },
      { typ: "text", text: "Bei kleinen Winkeln ist $r$ fast so lang wie $a$. Dann sind $\\sin(\\alpha_{k})$ und $\\tan(\\alpha_{k})$ fast gleich, und du darfst $\\sin(\\alpha_{k}) \\approx \\frac{d_{k}}{a}$ schreiben. Das ist die Kleinwinkelnäherung. Bis etwa $5^{\\circ}$ ist der Fehler kleiner als $0{,}4\\,\\%$. Setzt du das in die Maximumbedingung ein, erhältst du eine Formel für den Abstand." },
      { typ: "formel", tex: "d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}", text: "Abstand des Maximums $k$-ter Ordnung von der Mitte. Die Näherung gilt, wenn $d_{k}$ viel kleiner als $a$ ist. Doppelte Ordnung, doppelter Schirmabstand oder halber Spaltabstand verdoppeln $d_{k}$." },
      { typ: "bild", bild: "interferenz-zahlen", unterschrift: "Rotes Laserlicht ($\\lambda = 650\\,\\mathsf{nm}$) am Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$. Wähle Schirmabstand und Ordnung und vergleiche die genaue Rechnung mit der Näherung." },
      { typ: "merke", text: "Bei kleinen Winkeln gilt $\\sin(\\alpha) \\approx \\tan(\\alpha)$, und $d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}$. Der Abstand $d_{k}$ wächst mit der Ordnung $k$ und mit dem Schirmabstand $a$ im gleichen Verhältnis.\nDer Winkel $\\alpha_{k}$ selbst hängt nicht von $a$ ab, nur von $g$ und $\\lambda$. In den Messleveln rechnet die Tabelle den Winkel genau aus $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$, ohne Näherung." },
    ],
    fragen: [
      {
        frage: "Am Doppelspalt misst du $d_{1} = 5{,}2\\,\\mathsf{mm}$ bei $a = 2{,}0\\,\\mathsf{m}$. Wie groß ist $\\tan(\\alpha_{1})$?",
        optionen: [
          "$2{,}6$, denn $\\frac{5{,}2}{2{,}0} = 2{,}6$.",
          "$0{,}0026$, denn $\\frac{0{,}0052\\,\\mathsf{m}}{2{,}0\\,\\mathsf{m}} = 0{,}0026$.",
          "$385$, denn $\\frac{2000\\,\\mathsf{mm}}{5{,}2\\,\\mathsf{mm}} \\approx 385$.",
        ],
        richtig: 1,
        erklaerung: "Beide Längen müssen in derselben Einheit stehen: $5{,}2\\,\\mathsf{mm} = 0{,}0052\\,\\mathsf{m}$. Dann ist $\\frac{d_{1}}{a} = 0{,}0026$, der Winkel beträgt nur etwa $0{,}15^{\\circ}$. Mit $2{,}6$ hast du Millimeter durch Meter geteilt, mit $385$ den Bruch auf den Kopf gestellt.",
      },
      {
        frage: "Warum darfst du bei den Maxima des Doppelspalts $\\sin(\\alpha_{k}) \\approx \\tan(\\alpha_{k})$ setzen?",
        optionen: [
          "Weil $d_{k}$ viel kleiner als $a$ ist, der Winkel also nur Bruchteile eines Grades beträgt.",
          "Weil Sinus und Tangens für alle Winkel fast gleich sind.",
          "Weil das Licht nur geradeaus läuft und am Doppelspalt gar nicht abgelenkt wird.",
        ],
        richtig: 0,
        erklaerung: "Nur für kleine Winkel sind Sinus und Tangens fast gleich. Schon bei $20^{\\circ}$ unterscheiden sie sich um etwa 6 %. Am Doppelspalt sind die Winkel klein, weil $\\lambda$ viel kleiner als $g$ ist. Abgelenkt wird das Licht trotzdem, sonst gäbe es keine Maxima neben der Mitte.",
      },
    ],
    kriterien: "Geometrie am Schirm ($\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$), Kleinwinkelnäherung und $d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}$ als Vorbereitung auf das Level „Das erste Maximum auf 20 cm bringen“ und die Messlevel. Das erste Widget zeigt $\\sin(\\alpha)$, $\\tan(\\alpha)$ und den Winkel im Bogenmaß bis $30^{\\circ}$ (stark vergrößert), das zweite rechnet für rotes Licht am Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$ genau und genähert. Fehlvorstellungen in den Fragen: Einheiten vermischt, Bruch umgedreht, Näherung für alle Winkel.",
  },
  {
    art: "erklaeren",
    id: "interferenz-e-zeiger",
    titel: "Zeiger: Wellen addieren",
    lernziel: "Du addierst zwei Wellen mit Zeigern und liest daran ab, wann sie sich verstärken und wann sie sich auslöschen.",
    bloecke: [
      { typ: "text", text: "Im nächsten Level siehst du unter dem Schirm eine Kette aus Zeigern. Sie ist eine Kurzschrift für Wellen. Alle Wellen am Schirmpunkt schwingen mit derselben Frequenz und fast derselben Amplitude, nur die Phase ist verschieden. Ein Zeiger stellt eine solche Schwingung dar: Seine Länge ist die Amplitude, seine Richtung die Phase. Eine volle Umdrehung entspricht einer ganzen Schwingung.\nZwei Wellen addierst du, indem du ihre Zeiger aneinanderlegst. Der Pfeil vom Anfang der Kette bis zum Ende ist die Summe." },
      { typ: "formel", tex: "\\varphi = 360^{\\circ} \\cdot \\frac{\\Delta s}{\\lambda}", text: "Der zweite Zeiger ist gegen den ersten um den Phasenwinkel $\\varphi$ gedreht. Ein Gangunterschied von $\\lambda$ entspricht $360^{\\circ}$, ein Gangunterschied von $\\frac{\\lambda}{2}$ entspricht $180^{\\circ}$." },
      { typ: "bild", bild: "interferenz-zeiger", unterschrift: "Verstelle den Gangunterschied $\\Delta s$. Links siehst du die Zeiger der beiden Spalte und ihre Summe, rechts die Helligkeit auf dem Schirm. Der Punkt markiert die gewählte Stelle." },
      { typ: "text", text: "Die Helligkeit ist proportional zum Quadrat der Länge der Summe. Zeigen beide Zeiger in dieselbe Richtung, ist die Summe doppelt so lang wie ein einzelner Zeiger, und es ist viermal so hell wie bei einem einzelnen Spalt. Zeigen sie entgegengesetzt, ist die Summe null. Für zwei sehr schmale Spalte ergibt sich:" },
      { typ: "formel", tex: "I = I_{0} \\cdot \\cos^{2}(\\pi \\cdot \\frac{\\Delta s}{\\lambda})", text: "$I_{0}$ ist die Helligkeit im Maximum. Sind die Spalte nicht sehr schmal, kommt noch die Spaltfunktion dazu. Sie ändert die Höhe der Maxima, nicht ihre Lage." },
      { typ: "merke", text: "Gleiche Richtung der Zeiger: Die Summe ist am längsten, das ist ein Maximum bei $\\Delta s = k \\cdot \\lambda$. Der zweite Zeiger hat sich dann $k$ mal ganz gedreht. Entgegengesetzte Richtung: Die Summe ist null, das ist ein Minimum bei $\\Delta s = (k + \\frac{1}{2}) \\cdot \\lambda$.\nBei $N$ Spalten legst du $N$ Zeiger aneinander. Im Maximum zeigen alle in dieselbe Richtung. Direkt daneben bilden sie eine geschlossene Kette, dann ist die Summe null." },
    ],
    fragen: [
      {
        frage: "Zwei gleich lange Zeiger sind um $90^{\\circ}$ gegeneinander gedreht, das entspricht $\\Delta s = \\frac{\\lambda}{4}$. Wie hell ist es dort im Vergleich zum Maximum?",
        optionen: [
          "Ein Viertel so hell, denn der Gangunterschied ist ein Viertel von $\\lambda$.",
          "Halb so hell, denn die Summe ist $\\sqrt{2}$ Zeigerlängen lang statt 2.",
          "Gleich hell, denn beide Zeiger sind gleich lang.",
        ],
        richtig: 1,
        erklaerung: "Bei $90^{\\circ}$ ist die Summe die Diagonale eines Quadrats mit der Seite 1, also $\\sqrt{2}$ lang. Im Maximum ist sie 2 lang. Die Helligkeit ist proportional zum Quadrat der Länge: $\\frac{2}{4} = \\frac{1}{2}$. Das passt zur Kurve im Bild bei $\\Delta s = 0{,}25\\,\\lambda$.",
      },
      {
        frage: "Der Gangunterschied beträgt $\\Delta s = 3 \\cdot \\lambda$. Was heißt das für die beiden Zeiger?",
        optionen: [
          "Der zweite Zeiger hat sich genau dreimal ganz gedreht und zeigt wieder wie der erste: Maximum.",
          "Der zweite Zeiger ist um $3^{\\circ}$ gedreht, die Summe ist fast so lang wie im Maximum.",
          "Der zweite Zeiger zeigt entgegengesetzt, denn eine ungerade Zahl von Wellenlängen löscht aus.",
        ],
        richtig: 0,
        erklaerung: "Eine Wellenlänge entspricht einer ganzen Umdrehung, also $360^{\\circ}$. Bei $3 \\cdot \\lambda$ sind es drei ganze Umdrehungen und der Zeiger steht wieder wie der erste. Auslöschung gibt es erst bei einer halben Wellenlänge mehr, also bei $2{,}5 \\cdot \\lambda$ oder $3{,}5 \\cdot \\lambda$.",
      },
    ],
    kriterien: "Zeiger als Kurzschrift für Wellen: Länge Amplitude, Richtung Phase, Summe als Kette, $\\varphi = 360^{\\circ} \\cdot \\frac{\\Delta s}{\\lambda}$, Helligkeit proportional zum Quadrat der Summe. Bereitet die Level „Zeiger am Maximum“ und „Zeiger am Minimum“ vor. Das Widget zeigt zwei Zeiger für $\\Delta s = 0$ bis $2\\,\\lambda$ und die Helligkeit $(\\cos(\\pi \\cdot \\frac{\\Delta s}{\\lambda}))^{2}$ für sehr schmale Spalte. Fehlvorstellungen in den Fragen: Helligkeit proportional zur Länge statt zum Quadrat, Gangunterschied in Grad statt Wellenlängen, ungerades Vielfaches von $\\lambda$ löscht aus.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs „Wellenlänge messen“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Licht als Welle: Du erzeugst Muster am Doppelspalt und am Gitter, sagst Veränderungen voraus, deutest die Zeiger und misst die Wellenlänge eines unbekannten Lasers.",
  kapitel: [
    {
      id: "interferenz-muster",
      titel: "Muster erzeugen und vorhersagen",
      lernziel: "Du erzeugst das Muster am Doppelspalt und weißt, wie Spaltabstand, Wellenlänge, Spaltzahl und Schirmabstand es verändern.",
      level: [nach("interferenz-1-muster"), nach("interferenz-2-vorhersage-g"), nach("interferenz-3-vorhersage-lambda"), erkl("interferenz-e-gangunterschied"), nach("interferenz-4-vorhersage-N"), erkl("interferenz-e-gitter"), erkl("interferenz-e-schirm"), nach("interferenz-5-gitter")],
    },
    {
      id: "interferenz-zeiger",
      titel: "Zeiger deuten",
      lernziel: "Du erklärst Maximum und Minimum mit der Zeigerkette: gleiche Richtung verstärkt, entgegengesetzte Richtung löscht aus.",
      level: [erkl("interferenz-e-zeiger"), nach("interferenz-6-zeiger-maximum"), nach("interferenz-7-zeiger-minimum")],
    },
    {
      id: "interferenz-messen",
      titel: "Die Wellenlänge messen",
      lernziel: "Du zählst die Ordnung eines Maximums und liest seinen Abstand am Schirm ab. Aus mehreren Maxima bestimmst du die Wellenlänge eines unbekannten Lasers.",
      level: [nach("interferenz-13-ablesen-ueben"), nach("interferenz-8-laser-x")],
    },
    {
      id: "interferenz-gitter",
      titel: "Gitter und Weißlicht",
      lernziel: "Du findest typische Fehler am Gitter und erklärst das Spektrum von Weißlicht, auch die Überlappung der Ordnungen.",
      level: [nach("interferenz-9-fehlersuche-gitter"), nach("interferenz-10-weisslicht")],
    },
    {
      id: "interferenz-einzelspalt",
      titel: "Einzelspalt (erhöhtes Niveau)",
      lernziel: "Du bestimmst am Einzelspalt die Spaltbreite und die Wellenlänge aus den Minima (eA).",
      level: [nach("interferenz-11-einzelspalt-breite"), nach("interferenz-12-einzelspalt-lambda")],
    },
  ],
};
