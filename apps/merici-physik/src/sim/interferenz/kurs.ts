// Kurs „Wie misst man die Wellenlänge von Licht mit einem Lineal?“ (Plan, Abschnitt S3). gA: Muster vorhersagen und erklären, Zeiger, vom Doppelspalt
// zum Gitter, λ eines unbekannten Lasers messen, Weißlicht. eA: Einzelspalt, Silberscheibe als Reflexionsgitter, subjektive Methode.
// Die Level sind Daten; der Selbsttest prüft jedes gegen seine Musterlösung. Alle Zahlen der Musterlösungen kommen aus der Physik (physik.ts).
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { hauptmaximumLage, normalisiere, SCHEIBE, START } from "./physik";

/** Wellenlänge von Laser X im Level „Die Wellenlänge von Laser X bestimmen“ (m) */
export const LASER_X = 473e-9;
/** Wellenlänge von Laser X im Einzelspalt-Level (m): absichtlich ein anderer Laser, die Aufgabentexte sagen das */
export const LASER_X2 = 589e-9;

/** Lage des k-ten Maximums (beim Einzelspalt: Minimums) in m für einen Aufbau */
const lage = (setup: Record<string, number | boolean>, k: number) => hauptmaximumLage(normalisiere({ ...START, ...setup }), k)!;

/** Start von Laser X und Laser X2: Schirm bei 2 m (der Schirmabstand ist eine Messentscheidung des Kindes, siehe LEVEL-FREIHEIT.md 5.3).
 *  Das Kind zählt k und liest d_k an der Lupe ab (`ablesen: 2`, Toleranz 1 mm); der Ablesefehler entsteht dort wirklich, der Schalter bleibt aus. */
const SETUP_X = { licht: 4, lambdaX: LASER_X, blende: 0, N: 2, b: 100e-6, a: 2, s: 0, kurve: false, ablesefehler: false, ablesen: 2, halb: 0.04 };
/** Musterlösung: Schirm bei 5 m, damit der feste Ablesefehler von 1 mm klein gegen die Abstände bleibt */
const A_MUSTER = 5;
/** Messpunkte der Musterlösung: die Maxima 1. bis 4. Ordnung am Doppelspalt mit dem Schirm bei 5 m (die 5. Ordnung fehlt wegen der Spaltbreite) */
const messreiheX = [1, 2, 3, 4].map((k) => ({ a: A_MUSTER, s: lage({ ...SETUP_X, a: A_MUSTER }, k) }));

const SETUP_E = { licht: 4, lambdaX: LASER_X2, blende: 5, N: 2, b: 100e-6, a: 2, s: 0, kurve: false, ablesefehler: false, ablesen: 2, halb: 0.16 };
/** Messpunkte der Musterlösung: die Minima 1. bis 5. Ordnung am Einzelspalt mit dem Schirm bei 5 m */
const messreiheE = [1, 2, 3, 4, 5].map((k) => ({ a: A_MUSTER, s: lage({ ...SETUP_E, a: A_MUSTER }, k) }));

const GITTER_300 = 1e-3 / 300;

/** Silberscheibe: grüner Laser; am Start steht die Scheibe so weit weg, dass kein Maximum den Schirm trifft */
const SETUP_S = { licht: 1, scheibe: 1, a: 2, s: 0, kurve: false, ablesefehler: false, ablesen: 2 };
const messreiheS = [[0.5, 1], [0.5, 2], [0.8, 1]].map(([a, k]) => ({ a: a!, s: lage({ ...SETUP_S, a: a! }, k!) }));

const ALLE_LEVEL: KursLevel[] = [
  {
    id: "interferenz-1-muster",
    titel: "Das Doppelspaltmuster erzeugen",
    sim: "interferenz",
    aufgabe: "Auf dem Blendenrad sitzt ein Gitter mit 600 Linien je Millimeter und alle 100 Spalte sind beleuchtet. Stelle stattdessen einen Doppelspalt mit dem Spaltabstand $g = 0{,}25\\,\\mathsf{mm}$ ein. Setze dann den Messpunkt $s$ auf den ersten hellen Streifen neben der Mitte. Die hellen Streifen zählt man von der Mitte aus: 0, 1, 2. Diese Zahl heißt Ordnung.",
    ablauf: {
      tun: [
        { titel: "Blende", text: "Stelle mit „Blendenrad“ und „Zahl der Spalte“ einen Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$ ein.", regler: ["blende", "N"] },
        { titel: "Messpunkt", text: "Setze im Schirmbild den Messpunkt $s$ auf den ersten hellen Streifen neben der Mitte. Die Mitte ist Ordnung 0, dieser Streifen Ordnung 1.", regler: [], bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 4, N: 100, b: 50e-6, a: 2, s: 0, kurve: false }, gesperrt: ["licht", "b", "a"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "einzel", ist: false, beschreibung: "Es ist ein Mehrfachspalt eingestellt, kein Einzelspalt" },
        { groesse: "g", wert: 250e-6, tol: 1e-7, beschreibung: "Der Spaltabstand ist g = 0,25 mm" },
        { groesse: "N", wert: 2, tol: 0, beschreibung: "Es sind genau zwei Spalte beleuchtet" },
        { groesse: "markeK", wert: 1, tol: 0, beschreibung: "Der Messpunkt steht auf dem Maximum 1. Ordnung" },
      ],
    },
    tipps: [
      "Im Blendenrad gibt es Mehrfachspalte mit zwei verschiedenen Abständen und mehrere Gitter. Dazu gehört die Einstellung „Zahl der Spalte“.",
      "Wähle den Mehrfachspalt mit dem kleineren Abstand und stelle die Zahl der Spalte auf 2. Dann siehst du viele ähnlich helle Maxima nebeneinander.",
      "Das erste Maximum liegt nur wenige Millimeter neben der Mitte. Tippe im Schirmbild auf den Streifen oder nutze den Knopf „Maximum“, bis die Anzeige das Maximum 1. Ordnung meldet.",
    ],
    lernziel: "Du stellst einen Doppelspalt ein und findest die Maxima auf dem Schirm.",
    fragen: { vorher: "Woran erkennst du auf dem Schirm, ob ein Doppelspalt oder ein Gitter eingestellt ist?" },
    verstaendnis: {
      frage: "Welche Zahl gehört zum Maximum in der Mitte des Schirms?",
      optionen: ["Die Ordnung $k = 0$, weil dort beide Wege gleich lang sind", "Die Ordnung $k = 1$, weil es das erste Maximum ist", "Die Ordnung $k = 2$, weil zwei Spalte beleuchtet sind"],
      richtig: 0,
      erklaerung: "In der Mitte sind die Wege von beiden Spalten gleich lang. Ihr Unterschied, der Gangunterschied (auch Wegunterschied), ist null: Die Wellen kommen im Gleichtakt an. Das ist das Maximum 0. Ordnung, das hellste.",
    },
    kriterien: "Blende, Spaltzahl und Messpunkt einstellen. Musterlösung: Mehrfachspalt 0,25 mm, $N = 2$, Messpunkt auf dem 1. Maximum (rotes Licht, Schirm bei 2 m: etwa 5,2 mm).",
    musterloesung: { zustand: { blende: 0, N: 2, s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, 1) } },
  },
  {
    id: "interferenz-2-vorhersage-g",
    titel: "Vorhersage: Der Spaltabstand wird kleiner",
    sim: "interferenz",
    aufgabe: "Rotes Licht fällt auf einen Doppelspalt mit dem Spaltabstand $g = 0{,}50\\,\\mathsf{mm}$. Du wechselst zum Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$. Entscheide zuerst, was mit den Maxima passiert. Probiere es dann aus und begründe.",
    ablauf: {
      vermuten: "Rotes Licht fällt auf einen Doppelspalt mit dem Spaltabstand $g = 0{,}50\\,\\mathsf{mm}$. Du wechselst zum Doppelspalt mit $g = 0{,}25\\,\\mathsf{mm}$.",
      tun: [
        { titel: "Blende", text: "Wechsle am Blendenrad zum Spalt mit $0{,}25\\,\\mathsf{mm}$. Vergleiche die hellen Stellen im Schirmbild mit vorher.", regler: ["blende"], bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 1, N: 2, b: 50e-6, a: 2, s: 0, kurve: false, halb: 0.035 }, gesperrt: ["licht", "N", "b", "a", "halb"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert mit dem Abstand der Maxima, wenn $g$ halbiert wird?",
        optionen: ["Die Maxima rücken näher zusammen", "Die Maxima liegen an denselben Stellen", "Die Maxima rücken weiter auseinander"],
        richtig: 2,
      },
      versuch: [{ groesse: "g", wert: 250e-6, tol: 1e-7, beschreibung: "Du hast den Doppelspalt mit g = 0,25 mm eingestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Bei engeren Spalten muss man weiter zur Seite, bis die beiden Wege sich um ein ganzes Wellenstück unterscheiden.",
          "Bei kleinerem $g$ ist weniger Licht da, deshalb liegen die Maxima dichter an der Mitte und sind schwächer.",
          "Bei kleinerem $g$ wird die Wellenlänge des Lichts größer, deshalb liegen die Maxima weiter außen.",
        ],
        richtig: 0,
        erklaerung: "Neben der Mitte sind die Wege von den zwei Spalten verschieden lang. Hell ist es, wo der Unterschied eine ganze Wellenlänge ausmacht. Liegen die Spalte enger, entsteht dieser Unterschied erst bei größerem Winkel. Die Wellenlänge selbst bleibt gleich.",
      },
    },
    tipps: [
      "Vergleiche den Schirm vor und nach dem Wechsel der Blende. Achte auf den Abstand zwischen der Mitte und dem ersten Maximum.",
      "Der erste helle Streifen liegt dort, wo die Welle von einem Spalt genau eine Wellenlänge weiter läuft als die vom anderen.",
      "Stell dir die zwei Wege zu einem Punkt auf dem Schirm vor. Rücken die Spalte zusammen, werden die Wege ähnlicher. Wie weit musst du dann zur Seite, bis wieder eine ganze Welle Unterschied da ist?",
    ],
    lernziel: "Du sagst vorher, wie der Spaltabstand $g$ die Lage der Maxima verändert, und begründest es mit den beiden Wegen des Lichts.",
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
    ablauf: {
      vermuten: "Rotes Laserlicht fällt auf einen Doppelspalt. Du tauschst den Laser gegen einen blauen. Doppelspalt und Schirmabstand bleiben gleich.",
      tun: [
        { titel: "Farbe", text: "Stelle die Lichtquelle auf „Blau“. Vergleiche die hellen Stellen im Schirmbild mit vorher.", regler: ["licht"], bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false, halb: 0.035 }, gesperrt: ["blende", "N", "b", "a", "halb"], schema: false, werkzeuge: ["schirmbild"] },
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
          "Blaues Licht hat die kleinere Wellenlänge. Ein ganzes Wellenstück Unterschied der Wege entsteht schon bei kleinerem Winkel.",
          "Blaues Licht hat die größere Wellenlänge. Es wird deshalb weniger stark abgelenkt.",
          "Blaues Licht ist energiereicher und bringt deshalb mehr Maxima auf den Schirm, die Lage bleibt gleich.",
        ],
        richtig: 0,
        erklaerung: "Rot hat etwa $650\\,\\mathsf{nm}$, Blau etwa $445\\,\\mathsf{nm}$. Hell ist es, wo sich die Wege um eine Wellenlänge unterscheiden. Für die kürzere blaue Welle reicht dazu ein kleinerer Winkel.",
      },
    },
    tipps: [
      "Schau auf die Lage des ersten Maximums, bevor und nachdem du die Lichtfarbe wechselst.",
      "Die Lichtfarbe bestimmt die Wellenlänge $\\lambda$. Rotes Licht hat eine andere Wellenlänge als blaues. Vergleiche, welche größer ist.",
      "Der erste helle Streifen liegt dort, wo die beiden Wege sich um eine Wellenlänge unterscheiden. Welche Farbe braucht dafür weniger Abstand von der Mitte?",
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
    ablauf: {
      vermuten: "Rotes Licht fällt auf einen Mehrfachspalt mit $g = 0{,}25\\,\\mathsf{mm}$. Bisher sind 2 Spalte beleuchtet, gleich alle 100.",
      tun: [
        { titel: "Spalte", text: "Stelle die „Zahl der Spalte“ auf 100. Vergleiche die hellen Stellen im Schirmbild mit vorher.", regler: ["N"], bild: "sp-schirm" },
      ],
    },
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
      "Die Lage der Hauptmaxima kommt aus dem Gangunterschied zwischen benachbarten Spalten. Was davon ändert sich, wenn weitere Spalte dazukommen?",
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
    zusatz: true,
    aufgabe: "Rotes Licht fällt auf ein Gitter mit 80 Linien je Millimeter, der Schirm steht $1{,}0\\,\\mathsf{m}$ entfernt. Das Maximum 1. Ordnung soll 20 cm neben der Mitte liegen. Überlege zuerst, was du dafür ändern kannst, und stelle es dann ein: Lichtquelle, Blendenrad oder Schirmabstand.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Bringe das Maximum 1. Ordnung auf $20\\,\\mathsf{cm}$ neben die Mitte. Überlege zuerst, was du änderst: Lichtquelle, Blendenrad oder Schirmabstand.", bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 2, N: 100, b: 100e-6, a: 1, s: 0, halb: 0.4 }, gesperrt: ["N", "b"], schema: false, werkzeuge: ["tabelle", "schirmbild"] },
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
      "Rechne mit dem Dreisatz: Liegt das Maximum bei $1\\,\\mathsf{m}$ Abstand $5{,}2\\,\\mathsf{cm}$ weit außen, dann gehören zu $10\\,\\mathsf{cm}$ fast $2\\,\\mathsf{m}$. Rechne genauso für dein Ziel.",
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
    aufgabe: "Die Zeigerkette zeigt für den Messpunkt, wie die Wellen beider Spalte stehen. Ziehe den Messpunkt im Schirmbild von der Mitte nach rechts, bis beide Zeiger zum ersten Mal wieder in dieselbe Richtung zeigen: Das ist das Maximum 1. Ordnung.",
    ablauf: {
      tun: [
        { titel: "Messpunkt", text: "Ziehe den Messpunkt im Schirmbild von der Mitte nach rechts, bis beide Zeiger zum ersten Mal wieder in dieselbe Richtung zeigen.", regler: [], bild: "sp-schirm", dazu: "sp-zeiger" },
      ],
    },
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false, freihand: 1 }, gesperrt: ["licht", "blende", "N", "b", "a", "kurve", "freihand"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm", "sp-zeiger"],
    ziel: {
      typ: "zustand",
      // ein Umlauf auf 20° genau; markeK wäre zu grob (dort stehen die Zeiger noch rund 55° auseinander)
      bedingungen: [
        { groesse: "zeigerDrehung", mindest: 340, beschreibung: "Zeiger 2 hat sich weit genug gedreht (sonst: weiter von der Mitte weg)" },
        { groesse: "zeigerDrehungNeg", mindest: -380, beschreibung: "Zeiger 2 hat sich nicht zu weit gedreht (sonst: zurück zur Mitte)" },
      ],
    },
    tipps: [
      "Schau auf den grünen Zeiger, während du den Messpunkt langsam von der Mitte nach rechts ziehst. Mit den Knöpfen „fein“ rückst du in kleinen Schritten.",
      "In der Mitte zeigen beide Zeiger in dieselbe Richtung. Weiter rechts dreht sich der zweite Zeiger gegen den ersten. Du suchst die Stelle, an der er sich genau einmal ganz herumgedreht hat.",
      "Ein ganzer Umlauf bedeutet $\\Delta s = \\lambda$, also $\\sin(\\alpha) = \\frac{\\lambda}{g}$. Berechne das für $\\lambda = 650\\,\\mathsf{nm}$ und $g = 0{,}25\\,\\mathsf{mm}$ und daraus mit $a = 2\\,\\mathsf{m}$ die Stelle auf dem Schirm.",
    ],
    lernziel: "Du erkennst, dass im Maximum die Zeiger aller Spalte in dieselbe Richtung zeigen, weil der Gangunterschied ein ganzes Vielfaches von $\\lambda$ ist.",
    fragen: { vorher: "Um welchen Winkel muss sich Zeiger 2 gegen Zeiger 1 drehen, bis beide wieder gleich zeigen?" },
    verstaendnis: {
      frage: "Wie groß ist der Gangunterschied zwischen den beiden Spalten im Maximum 1. Ordnung?",
      optionen: ["Null, wie in der Mitte des Schirms", "Genau eine Wellenlänge $\\lambda$", "Eine halbe Wellenlänge $\\frac{\\lambda}{2}$"],
      richtig: 1,
      erklaerung: "Im Maximum k. Ordnung beträgt der Gangunterschied $k \\cdot \\lambda$. Der zweite Zeiger hat sich genau $k$-mal herumgedreht und zeigt wieder wie der erste.",
    },
    kriterien: "Zeiger als Phasenbild. Maximum: Phasenunterschied $2\\pi \\cdot k$. Gewertet wird die Stellung der Zeiger auf 20° genau.",
    musterloesung: { zustand: { s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, 1) } },
  },
  {
    id: "interferenz-7-zeiger-minimum",
    titel: "Zeiger am Minimum",
    sim: "interferenz",
    zusatz: true,
    aufgabe: "Beim Doppelspalt gibt es zwischen den hellen Maxima dunkle Stellen. Finde mit der Zeigerkette eine dunkle Stelle zwischen der Mitte und dem Maximum 1. Ordnung. Die Intensität soll dort fast null sein. Sieh dir an, wie die beiden Zeiger dort stehen: Danach kommt eine Frage zum Gangunterschied.",
    ablauf: {
      tun: [
        { titel: "Dunkle Stelle", text: "Setze den Messpunkt auf eine dunkle Stelle zwischen Mitte und Maximum 1. Ordnung, die Intensität fast null. Sieh dir die beiden Zeiger an.", regler: [], bild: "sp-schirm", dazu: "sp-zeiger" },
      ],
    },
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false, freihand: 1 }, gesperrt: ["licht", "blende", "N", "b", "a", "kurve", "freihand"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm", "sp-zeiger"],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "intensitaet", wert: 0, tol: 0.03, beschreibung: "Die Intensität I/I₀ am Messpunkt ist fast null (unter 0,03)" }],
    },
    tipps: [
      "Schau auf die Länge des Summenzeigers. Das Quadrat seiner Länge ist die Helligkeit.",
      "Das Minimum liegt genau in der Mitte zwischen dem Maximum 0. und dem Maximum 1. Ordnung.",
      "Dort ist Zeiger 2 um eine halbe Umdrehung gedreht. Rechne die Lage des Maximums 1. Ordnung mit $s_{1} \\approx \\frac{\\lambda \\cdot a}{g}$ aus ($\\lambda = 650\\,\\mathsf{nm}$, $a = 2\\,\\mathsf{m}$, $g = 0{,}25\\,\\mathsf{mm}$) und nimm die Hälfte.",
    ],
    lernziel: "Du erkennst, dass im Minimum die Zeiger sich aufheben, weil der Gangunterschied eine halbe Wellenlänge beträgt.",
    fragen: { vorher: "Wie müssen zwei gleich lange Zeiger stehen, damit ihre Summe null ist?" },
    verstaendnis: {
      frage: "Wie groß ist der Gangunterschied im ersten Minimum neben der Mitte?",
      optionen: ["Eine halbe Wellenlänge", "Eine ganze Wellenlänge", "Null, weil sich die Wellen auslöschen"],
      richtig: 0,
      erklaerung: "Bei einer halben Wellenlänge Unterschied treffen Wellenberg und Wellental aufeinander. Die beiden Zeiger zeigen entgegengesetzt, die Summe ist null.",
    },
    kriterien: "Minimum: Phasenunterschied $\\pi$. Position $s \\approx \\frac{d_{1}}{2}$ bei zwei Spalten.",
    musterloesung: { zustand: { s: lage({ licht: 0, blende: 0, N: 2, a: 2 }, 1) / 2 } },
  },
  {
    id: "interferenz-8-laser-x",
    titel: "Selbst messen: Die Wellenlänge von Laser X",
    sim: "interferenz",
    messauftrag: true,
    messplan: [
      {
        frage: "Was veränderst du von Messwert zu Messwert?",
        optionen: ["Die Ordnung $k$ des Maximums, das du abliest", "Die Wellenlänge des Lasers, der die Blende beleuchtet", "Den Spaltabstand $g$ nach jedem einzelnen Messwert"],
        richtig: 0,
        erklaerung: "Der Laser ist das, was du untersuchst, er bleibt. Wechselst du nach jedem Wert die Blende, passen die Werte nicht auf eine gemeinsame Gerade.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
        optionen: ["$d_{k}$ über dem Spaltabstand $g$", "$\\sin(\\alpha_{k})$ über der Ordnung $k$", "Die Ordnung $k$ über dem Schirmabstand $a$"],
        richtig: 1,
        erklaerung: "In der Gleichung $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ sind $g$ und $\\lambda$ fest. Proportional zueinander sind die beiden Größen, die sich von Maximum zu Maximum ändern.",
      },
    ],
    aufgabe: "Bestimme die Wellenlänge von Laser X so genau wie möglich. Blende und Schirmabstand wählst du. Setze den Messpunkt auf ein Maximum, tippe „Messwert übernehmen“ und lies Ordnung $k$ und Abstand $d_{k}$ an der Lupe ab. Nimm mindestens drei Maxima und rechne aus der Steigung.",
    ablauf: {
      tun: [
        { titel: "Aufbau", text: "Wähle selbst Blende, Spaltzahl und Spaltbreite für deine Messung.", regler: ["blende", "N", "b"], bild: "sp-schirm" },
        { titel: "Messen", text: "Wähle den Schirmabstand. Je Maximum Messpunkt setzen, „Messwert übernehmen“, $k$ und $d_{k}$ an der Lupe ablesen. Mindestens drei Maxima.", regler: ["a"], bild: "sp-schirm" },
      ],
      auswerten: "Bestimme die Wellenlänge von Laser X aus der Steigung im Diagramm und dem Spaltabstand $g$. Gib sie in $\\mathsf{nm}$ ein.",
    },
    setup: { start: SETUP_X, gesperrt: ["licht", "kurve", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild", "auswertung"], ergebnisVerbergen: true },
    anzeigen: ["sp-schirm"],
    ziel: { typ: "ergebnis", groesse: "\\lambda", wert: LASER_X, relTol: 0.05, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "sin-k", mindest: 3 },
    tipps: [
      "Der Ablesefehler ist überall etwa gleich groß. Wo fällt er weniger ins Gewicht: bei nahem oder fernem Schirm? Achtung: Ist eine Lücke zwischen zwei hellen Streifen doppelt so groß, fehlt dort eine Ordnung, sie zählt trotzdem mit.",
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
    kriterien: "Ergebnis innerhalb von 5 % von 473 nm. Blende, Spaltzahl und Schirmabstand frei. Das Kind zählt $k$ selbst und liest $d_{k}$ an der Lupe ab (Toleranz $1\\,\\mathsf{mm}$, ohne Hilfslinie); der Schalter Ablesefehler ist aus, weil der Fehler beim Ablesen wirklich entsteht. Selbsttest: Auch im ungünstigsten Fall (alle Ablesungen $1\\,\\mathsf{mm}$ zu groß) bleibt das Ergebnis mit den Ordnungen 1 bis 4 bei $a \\geq 4\\,\\mathsf{m}$ unter 5 %; bei kleinem Schirmabstand ist der Fehler größer. Musterlösung $a = 5{,}0\\,\\mathsf{m}$.",
    musterloesung: { messreihe: messreiheX },
  },
  {
    id: "interferenz-9-fehlersuche-gitter",
    titel: "Fehlersuche: Das Gitter liefert keine Linien",
    zusatz: true,
    sim: "interferenz",
    aufgabe: "Du hast ein Gitter mit 300 Linien je Millimeter eingesetzt. Es soll scharfe Hauptmaxima liefern. Auf dem Schirm siehst du aber breite, verwaschene Maxima und keine scharfen Linien. Irgendwo im Aufbau steckt ein Fehler. Alle Einstellungen darfst du ändern. Finde den Fehler, behebe ihn und nenne die Ursache.",
    ablauf: {
      tun: [
        { titel: "Fehler suchen", text: "Das Gitter mit 300 Linien je Millimeter liefert breite statt scharfer Maxima. Finde den Fehler und behebe ihn. Du darfst alles ändern.", bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 3, N: 2, b: 50e-6, a: 1, s: 0, kurve: false, halb: 0.5 }, gesperrt: ["scheibe"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "fehlersuche",
      bedingungen: [{ groesse: "N", wert: 100, tol: 0, beschreibung: "Auf dem Schirm stehen scharfe, sehr schmale Linien" }],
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
      "Sieh dir im Schirmbild die hellen Streifen an: Wie breit ist ein Streifen im Vergleich zum Abstand bis zum nächsten?",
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
    kriterien: "Fehler: Zahl der beleuchteten Spalte $N = 2$ statt 100 (typische Falle am Übergang Doppelspalt zu Gitter). Alle Regler des Aufbaus sind frei: Der Selbsttest prüft, dass kein anderer Regler allein das Ziel erreicht.",
    musterloesung: { zustand: { N: 100 }, ursache: 2 },
  },
  {
    id: "interferenz-10-weisslicht",
    titel: "Weißlicht am Gitter: Spektren und Überlappung",
    sim: "interferenz",
    aufgabe: "Auf ein Gitter mit 300 Linien je Millimeter fällt bisher rotes Laserlicht. Du tauschst es gegen Weißlicht. Entscheide zuerst, wie das Maximum 1. Ordnung neben der Mitte aussieht. Probiere es dann aus, schau dir auch die höheren Ordnungen an und begründe.",
    ablauf: {
      vermuten: "Auf ein Gitter mit 300 Linien je Millimeter fällt rotes Laserlicht. Du tauschst es gegen Weißlicht.",
      tun: [
        { titel: "Weißlicht", text: "Stelle die Lichtquelle auf „Weißlicht“. Sieh dir im Schirmbild die 1. Ordnung und auch die höheren Ordnungen an.", regler: ["licht"], bild: "sp-schirm" },
      ],
    },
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
    fragen: { vorher: "Weißes Licht besteht aus allen Farben. Was macht das Gitter mit ihnen?", nachher: "Schiebe den Messpunkt im Schirmbild an das blaue und an das rote Ende des Spektrums 1. Ordnung und lies beide Abstände ab. Berechne daraus die beiden Wellenlängen. Der Schirm steht $1{,}0\\,\\mathsf{m}$ entfernt." },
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
    aufgabe: "Rotes Laserlicht fällt auf einen $50\\,\\mathsf{\\mu m}$ breiten Einzelspalt, der Schirm steht $2{,}0\\,\\mathsf{m}$ entfernt. Ändere Spaltbreite $b$ und Schirmabstand $a$ und beobachte das helle Band in der Mitte. Bringe das erste dunkle Minimum auf etwa $13\\,\\mathsf{mm}$ von der Mitte.",
    ablauf: {
      tun: [
        { titel: "Spaltbreite", text: "Der Schirm steht $2{,}0\\,\\mathsf{m}$ entfernt. Ändere die Spaltbreite $b$ und beobachte das helle Band in der Mitte.", regler: ["b"], bild: "sp-schirm" },
        { titel: "Einstellen", text: "Bringe das erste dunkle Minimum auf etwa $13\\,\\mathsf{mm}$ von der Mitte. Du darfst $b$ und den Schirmabstand $a$ ändern.", regler: ["b", "a"], bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 5, N: 2, b: 50e-6, a: 2, s: 0, kurve: false, halb: 0.08 }, gesperrt: ["licht", "blende", "N", "halb"], schema: false, werkzeuge: ["schirmbild"] },
    anzeigen: ["sp-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "einzel", ist: true, beschreibung: "Es ist der Einzelspalt eingestellt" },
        { groesse: "d1", wert: 0.013, tol: 0.001, beschreibung: "Das erste Minimum liegt 13 mm von der Mitte entfernt (auf 1 mm genau)" },
      ],
    },
    tipps: [
      "Je schmaler der Spalt und je weiter der Schirm, desto weiter liegt das erste Minimum von der Mitte. Probiere aus, was jeder Regler allein bewirkt.",
      "Ändere erst nur $b$ und merke dir, wo die erste dunkle Stelle liegt. Ändere dann nur $a$.",
      "Am Start liegt die erste dunkle Stelle etwa $26\\,\\mathsf{mm}$ neben der Mitte. Du brauchst die Hälfte. Welchen Regler musst du dafür verdoppeln oder halbieren?",
    ],
    lernziel: "Du beobachtest, wie Spaltbreite $b$ und Schirmabstand $a$ die Lage des ersten Minimums verändern (eA).",
    fragen: { vorher: "Was passiert mit der Breite des hellen Streifens in der Mitte, wenn der Spalt schmaler wird?", nachher: "Du hast mehr als einen Weg zu 13 mm. Welche der beiden Größen würdest du ändern, wenn der Schirm nicht verstellbar wäre?" },
    verstaendnis: {
      frage: "Du halbierst die Spaltbreite $b$. Was passiert mit dem Abstand des ersten Minimums von der Mitte?",
      optionen: ["Er halbiert sich", "Er verdoppelt sich", "Er bleibt gleich"],
      richtig: 1,
      erklaerung: "Du hast es am Versuch gesehen: Je schmaler der Spalt, desto breiter das Muster. Halbes $b$ rückt das Minimum etwa doppelt so weit hinaus. Ein schmalerer Spalt beugt das Licht stärker.",
    },
    kriterien: "Einzelspalt: $b = \\frac{\\lambda \\cdot a}{d_{1}}$. Der Regler bietet 50, 100 und 200 µm. Drei Wege: $b = 50\\,\\mathsf{\\mu m}$ mit $a = 1{,}0\\,\\mathsf{m}$, $b = 100\\,\\mathsf{\\mu m}$ mit $a = 2{,}0\\,\\mathsf{m}$ (Musterlösung), $b = 200\\,\\mathsf{\\mu m}$ mit $a = 4{,}0\\,\\mathsf{m}$.",
    musterloesung: { zustand: { b: 100e-6 } },
  },
  {
    id: "interferenz-12-einzelspalt-lambda",
    titel: "eA: Laser X am Einzelspalt",
    sim: "interferenz",
    aufgabe: "Ein anderer Laser X beleuchtet einen Einzelspalt der Breite $b = 100\\,\\mathsf{\\mu m}$. Bestimme seine Wellenlänge aus mindestens drei dunklen Minima. Das erste Minimum neben dem breiten hellen Streifen hat $k = 1$. Den Schirmabstand wählst du.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Wähle $a$. Miss drei oder mehr dunkle Minima: Messpunkt setzen, „Messwert übernehmen“, $k$ und $d_{k}$ ablesen. Das erste Minimum hat $k = 1$.", regler: ["a"], bild: "sp-schirm" },
      ],
      auswerten: "Bestimme aus der Steigung und der Spaltbreite $b = 100\\,\\mathsf{\\mu m}$ die Wellenlänge von Laser X in $\\mathsf{nm}$.",
    },
    setup: { start: SETUP_E, gesperrt: ["licht", "blende", "N", "b", "kurve", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild", "auswertung"], ergebnisVerbergen: true },
    anzeigen: ["sp-schirm"],
    ziel: { typ: "ergebnis", groesse: "\\lambda", wert: LASER_X2, relTol: 0.05, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "sin-k", mindest: 3 },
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
    aufgabe: "Am Schirmbild zeigt eine Lupe den Schirm mit Maßband in Millimetern. Miss an drei Maxima neben der Mitte: Setze den Messpunkt darauf, übernimm ihn, zähle die Ordnung $k$ von der Mitte ($k = 0$) aus und trag den Abstand $d_{k}$ ein.",
    ablauf: {
      tun: [
        { titel: "Ablesen", text: "Setze den Messpunkt auf drei Maxima neben der Mitte, je „Messwert übernehmen“. Zähle $k$ ab der Mitte ($k = 0$) und trag $d_{k}$ in $\\mathsf{mm}$ ein.", regler: [], bild: "sp-schirm" },
      ],
    },
    setup: { start: { licht: 0, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: false, ablesefehler: false, ablesen: 1 }, gesperrt: ["licht", "blende", "N", "b", "a", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild"] },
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
  {
    id: "interferenz-14-scheibe",
    titel: "Selbst messen: Die Rillen der Silberscheibe",
    sim: "interferenz",
    messauftrag: true,
    messplan: [
      {
        frage: "Welche Größe ist diesmal bekannt, welche suchst du?",
        optionen: ["Bekannt ist der Rillenabstand, gesucht die Wellenlänge", "Bekannt ist die Wellenlänge, gesucht der Rillenabstand", "Bekannt sind beide, gesucht ist nur der Schirmabstand"],
        richtig: 1,
        erklaerung: "Die Farbe des Lasers und seine Wellenlänge kennst du. Von der Scheibe weißt du nur, dass sie feine Rillen hat. Den Schirmabstand stellst du selbst ein.",
      },
      {
        frage: "Wie misst du den Winkel eines Maximums?",
        optionen: ["Aus dem Abstand vom Loch und der Breite des Schirms", "Aus der Ordnung und dem Durchmesser der Scheibe", "Aus dem Abstand vom Loch und dem Abstand zur Scheibe"],
        richtig: 2,
        erklaerung: "Der Winkel liegt an der Scheibe zwischen dem Strahl zum Loch und dem Strahl zum hellen Punkt. Breite des Schirms und Durchmesser der Scheibe gehören nicht zu diesem Dreieck.",
      },
    ],
    aufgabe: "Grünes Laserlicht ($\\lambda = 532\\,\\mathsf{nm}$) trifft durch ein Loch im Schirm auf eine silberne Scheibe mit feinen Rillen. Bestimme den Rillenabstand $g$: Miss dreimal oder öfter: die beiden Ordnungen, die auf den Schirm passen, und eine davon noch bei einem anderen Abstand. Eine CD hat etwa $1{,}6\\,\\mathsf{\\mu m}$, eine DVD etwa $0{,}74\\,\\mathsf{\\mu m}$: Was liegt hier?",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss dreimal oder öfter (Messpunkt, „Messwert übernehmen“, $k$ und $d_{k}$): beide Ordnungen auf dem Schirm, eine davon auch bei anderem Abstand $a$.", regler: ["a"], bild: "sp-schirm" },
      ],
      auswerten: "Bestimme den Rillenabstand $g$ der Scheibe in $\\mathsf{\\mu m}$. Das grüne Licht hat $\\lambda = 532\\,\\mathsf{nm}$.",
    },
    setup: { start: SETUP_S, gesperrt: ["licht", "scheibe", "kurve", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "schirmbild", "auswertung"], auswertungen: ["scheibe-g"], ergebnisVerbergen: true },
    anzeigen: ["sp-schirm"],
    ziel: { typ: "ergebnis", groesse: "g", wert: SCHEIBE.g, relTol: 0.05, einheit: "m", anzeige: { einheit: "µm", faktor: 1e6 }, auswertung: "scheibe-g", mindest: 2 },
    tipps: [
      "Die hellen Punkte liegen weit außen. Schau, ab welchem Abstand zur Scheibe sie auf den Schirm passen. $a$ ist der Abstand zwischen Schirm und Scheibe.",
      "Die Rillen wirken wie ein Gitter. Es gilt $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ mit $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$. Die Winkel sind groß, nähere also nicht.",
      "Die Steigung von $\\sin(\\alpha_{k})$ gegen $k$ ist $\\frac{\\lambda}{g}$, also $g = \\lambda : $ Steigung. Bei der Steigung $0{,}5$ und $\\lambda = 600\\,\\mathsf{nm}$ wären das $1{,}2\\,\\mathsf{\\mu m}$.",
    ],
    lernziel: "Du bestimmst den Rillenabstand einer spiegelnden Scheibe wie bei einem Gitter, nur in Reflexion (eA).",
    fragen: { vorher: "Wo landet das Licht, das an fein gerillten Flächen zurückgeworfen wird?", nachher: "Warum durftest du hier nicht mit der Kleinwinkelnäherung rechnen? Du liest $d_{k}$ auf $1\\,\\mathsf{mm}$ und $a$ auf $1\\,\\mathsf{cm}$ genau ab: Was begrenzt die Genauigkeit von $g$ stärker?" },
    verstaendnis: {
      frage: "Du legst eine Scheibe mit halb so großem Rillenabstand ein. Was ändert sich auf dem Schirm?",
      optionen: ["Die hellen Punkte liegen näher am Loch als vorher", "Die hellen Punkte liegen weiter vom Loch entfernt", "Die hellen Punkte bleiben an denselben Stellen"],
      richtig: 1,
      erklaerung: "Aus $\\sin(\\alpha_{k}) = \\frac{k \\cdot \\lambda}{g}$ folgt: Halbes $g$ verlangt den doppelten Sinus, also einen größeren Winkel. Manche Ordnungen gibt es dann gar nicht mehr, weil der Sinus nicht größer als 1 wird.",
    },
    kriterien: "Reflexionsgitter: $g = 1{,}6\\,\\mathsf{\\mu m}$ (CD) auf 5 %. Am Start steht die Scheibe zu weit weg, kein Maximum ist auf dem Schirm; der Abstand ist eine Messentscheidung. Fehlvorstellung: Kleinwinkelnäherung bei großen Winkeln.",
    musterloesung: { messreihe: messreiheS },
  },
];

/** Der Faden: Jeder Schritt knüpft an den vorigen an */
const ANKNUEPFUNG: Record<string, string> = {
  "interferenz-1-muster": "Du willst die Wellenlänge von Licht mit einem Lineal messen. Dafür brauchst du zuerst etwas Sichtbares, das mit der Wellenlänge zusammenhängt.",
  "interferenz-2-vorhersage-g": "Hinter zwei Spalten liegen viele helle Stellen nebeneinander. Wovon hängt ihr Abstand ab?",
  "interferenz-3-vorhersage-lambda": "Der Spaltabstand verschiebt die hellen Stellen. Spielt auch das Licht selbst eine Rolle?",
  "interferenz-6-zeiger-maximum": "Jede Welle lässt sich durch einen Zeiger darstellen. Wie stehen die Zeiger dort, wo es hell ist?",
  "interferenz-7-zeiger-minimum": "Im Maximum zeigen beide Zeiger in dieselbe Richtung. Und an den dunklen Stellen?",
  "interferenz-4-vorhersage-N": "Am Doppelspalt sind die hellen Streifen breit, ihre Mitte ist schwer zu treffen. Hilft es, mehr Spalte zu beleuchten?",
  "interferenz-9-fehlersuche-gitter": "Viele Spalte sollen scharfe Linien liefern. Prüfe das an einem Aufbau, bei dem es nicht klappt.",
  "interferenz-5-gitter": "Du kennst jetzt den Zusammenhang zwischen Abstand, Schirm, Gitter und Wellenlänge. Nutze ihn gezielt.",
  "interferenz-13-ablesen-ueben": "Für eine Messung musst du Ordnung und Abstand selbst ablesen. Übe das zuerst mit bekanntem Licht.",
  "interferenz-8-laser-x": "Du kannst Ordnung und Abstand ablesen. Jetzt kommt ein Laser, dessen Wellenlänge dir niemand verrät.",
  "interferenz-10-weisslicht": "Bisher hatte dein Licht immer nur eine Farbe. Was macht das Gitter mit weißem Licht?",
  "interferenz-11-einzelspalt-breite": "Bisher war jeder Spalt nur eine Quelle von vielen. Was macht ein einzelner Spalt allein mit dem Licht?",
  "interferenz-12-einzelspalt-lambda": "Die dunklen Stellen des Einzelspalts liegen nach einer festen Regel. Damit kannst du wieder messen.",
  "interferenz-14-scheibe": "Ein Gitter muss das Licht nicht durchlassen: Auch feine Rillen auf einer spiegelnden Fläche wirken so. Kannst du sie vermessen?",
};

/** Liste für das Register: die beiden Messlevel des Selbsttests (Gitter, Laser X) stehen vorn, die Reihenfolge im Kurs legt KURS fest */
const VORN = ["interferenz-5-gitter", "interferenz-8-laser-x"];
export const INTERFERENZ_LEVEL: KursLevel[] = [...VORN.map((id) => ALLE_LEVEL.find((l) => l.id === id)!), ...ALLE_LEVEL.filter((l) => !VORN.includes(l.id))]
  .map((l) => ({ ...l, anknuepfung: ANKNUEPFUNG[l.id]! }));

const nach = (id: string) => INTERFERENZ_LEVEL.find((l) => l.id === id)!;

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: interferenz/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "interferenz-e-gangunterschied",
    anknuepfung: "Die Lage der hellen Stellen hängt vom Spaltabstand und von der Farbe des Lichts ab. Warum?",
    titel: "Wie entstehen Maxima und Minima?",
    lernziel: "Du erklärst mit Elementarwellen und dem Gangunterschied $\\Delta s = g \\cdot \\sin(\\alpha)$, wo am Doppelspalt Maxima und Minima liegen.",
    bloecke: [
      { typ: "text", text: "Licht ist eine Welle. Jeder Spalt sendet eine neue Kreiswelle aus, eine Elementarwelle. So läuft Licht hinter dem Spalt auch zur Seite, das heißt Beugung.\nVon den stehenden Wellen kennst du schon: Wellen überlagern sich, ihre Zeiger werden addiert.\nWo Berg auf Berg trifft, verstärken sie sich. Wo Berg auf Tal trifft, löschen sie sich aus: Das heißt Interferenz." },
      { typ: "bild", bild: "interferenz-huygens", unterschrift: "Kreiswellen von Spalt 1 (blau) und Spalt 2 (grün). Gestrichelt sind die Richtungen der Maxima. Alles ist stark vergrößert." },
      { typ: "text", text: "Über hell und dunkel entscheidet der Gangunterschied $\\Delta s$: das Stück, das eine Welle weiter läuft als die andere (auch Wegunterschied genannt). Du erhältst ihn in drei Schritten.\n1. Der Schirm ist weit weg. Deshalb sind beide Strahlen zum selben Punkt fast parallel, unter dem Winkel $\\alpha$.\n2. Ein Lot von einem Spalt auf den anderen Strahl ergibt ein rechtwinkliges Dreieck mit der langen Seite $g$.\n3. Das Lot steht senkrecht auf dem Strahl und $g$ senkrecht auf der Mittellinie. Deshalb liegt zwischen $g$ und Lot wieder der Winkel $\\alpha$, und $\\Delta s$ liegt ihm gegenüber: Es gilt der Sinus." },
      { typ: "formel", tex: "\\Delta s = g \\cdot \\sin(\\alpha)", text: "$g$ ist der Abstand der beiden Spalte, $\\alpha$ der Winkel zwischen Mittellinie und Richtung zum Schirmpunkt." },
      { typ: "bild", bild: "interferenz-gang", unterschrift: "Verstelle den Winkel $\\alpha$. Braun markiert ist $\\Delta s$, rechts stehen beide Wellen und ihre Summe." },
      { typ: "formel", tex: "g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda \\quad (k = 0, 1, 2, \\dots)", text: "Maximum $k$-ter Ordnung: Der Gangunterschied $g \\cdot \\sin(\\alpha_{k})$ ist ein ganzes Vielfaches der Wellenlänge $\\lambda$." },
      { typ: "merke", text: "Am Doppelspalt mit Spaltabstand $g$ gilt für die Wellenlänge $\\lambda$: Maximum bei $\\Delta s = k \\cdot \\lambda$, Minimum bei $\\Delta s = (k + \\frac{1}{2}) \\cdot \\lambda$, mit $\\Delta s = g \\cdot \\sin(\\alpha)$.\nKleineres $g$ oder größeres $\\lambda$ rückt die Maxima weiter auseinander. Im Minimum geht keine Energie verloren, sie kommt in den Maxima an." },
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
    anknuepfung: "Mit 100 Spalten bleiben die Maxima an ihrem Ort und werden schmal. Warum?",
    titel: "Warum werden die Maxima schärfer?",
    lernziel: "Du erklärst, warum viele Spalte die Hauptmaxima nicht verschieben, sondern schmaler und heller machen.",
    bloecke: [
      { typ: "text", text: "Die Bedingung $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ vergleicht nur benachbarte Spalte. Die Spaltzahl $N$ kommt darin nicht vor, deshalb bleiben die Maxima an ihrem Ort.\nKnapp daneben sieht es anders aus. Bei vielen Spalten sammelt sich die kleine Abweichung, und zu fast jeder Welle gibt es eine entgegengesetzte." },
      { typ: "formel", tex: "\\Delta s = \\frac{\\lambda}{N}", text: "So weit neben dem Maximum liegt schon das erste Minimum (Gangunterschied benachbarter Spalte)." },
      { typ: "bild", bild: "interferenz-gitter", unterschrift: "Wähle die Spaltzahl $N$. Gestrichelt: der Doppelspalt zum Vergleich. $I_{1}$ ist die Helligkeit eines einzelnen Spalts." },
      { typ: "text", text: "Im Maximum addieren sich alle $N$ Wellen. Die Helligkeit wächst mit dem Quadrat der Amplitude, also auf das $N^{2}$-fache eines Spalts." },
      { typ: "merke", text: "Mehr Spalte verschieben die Hauptmaxima nicht. Sie machen sie schmaler (Breite etwa $\\frac{1}{N}$) und heller (Höhe $N^{2} \\cdot I_{1}$, mit der Spaltzahl $N$).\nDeshalb misst man mit einem Gitter: Seine scharfen Linien lassen sich genau ablesen." },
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
    anknuepfung: "Du hast jetzt scharfe Marken auf dem Schirm. Wie kommst du von ihrer Lage zur Wellenlänge?",
    titel: "Vom Winkel zum Abstand auf dem Schirm",
    lernziel: "Du rechnest vom Winkel $\\alpha_{k}$ auf den Abstand $d_{k}$ auf dem Schirm und weißt, warum bei kleinen Winkeln $d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}$ gilt.",
    bloecke: [
      { typ: "text", text: "Einen Winkel kannst du am Schirm nicht direkt messen. Mit dem Lineal misst du zwei Längen: den Abstand $d_{k}$ des Maximums von der Mitte und den Schirmabstand $a$." },
      { typ: "formel", tex: "\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}", text: "$d_{k}$: Abstand des Maximums von der Mitte, $a$: Abstand zwischen Blende und Schirm." },
      { typ: "bild", bild: "interferenz-schirm", unterschrift: "Verstelle den Winkel und vergleiche Sinus und Tangens. Am echten Doppelspalt ist der Winkel viel kleiner." },
      { typ: "text", text: "Bei kleinen Winkeln sind $\\sin(\\alpha_{k})$ und $\\tan(\\alpha_{k})$ fast gleich. Das heißt Kleinwinkelnäherung. Damit folgt aus der Maximumbedingung eine Formel für den Abstand." },
      { typ: "formel", tex: "d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}", text: "Gilt, wenn $d_{k}$ viel kleiner als $a$ ist." },
      { typ: "bild", bild: "interferenz-zahlen", unterschrift: "Rotes Licht am Doppelspalt: genaue Rechnung und Näherung im Vergleich." },
      { typ: "merke", text: "So wird aus zwei Längen die Wellenlänge: Winkel aus $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$, dann $\\lambda = \\frac{g \\cdot \\sin(\\alpha_{k})}{k}$ mit Spaltabstand $g$ und Ordnung $k$.\nBei kleinen Winkeln gilt genähert $d_{k} \\approx \\frac{k \\cdot \\lambda \\cdot a}{g}$. Der Winkel selbst hängt nicht vom Schirmabstand $a$ ab." },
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
    anknuepfung: "Ganze Wellenlängen Gangunterschied bedeuten hell, halbe dazu dunkel. Aber wie hell ist es dazwischen?",
    titel: "Zeiger: Wellen addieren",
    lernziel: "Du addierst zwei Wellen mit Zeigern und liest daran ab, wann sie sich verstärken und wann sie sich auslöschen.",
    bloecke: [
      { typ: "text", text: "Am Schirmpunkt schwingen alle Wellen gleich schnell, nur versetzt: Sie haben verschiedene Phasen. Ein Zeiger ist eine Kurzschrift dafür. Seine Länge ist die Amplitude, seine Richtung die Phase.\nWellen addierst du, indem du ihre Zeiger aneinanderlegst. Der Pfeil vom Anfang zum Ende ist die Summe." },
      { typ: "formel", tex: "\\varphi = 360^{\\circ} \\cdot \\frac{\\Delta s}{\\lambda}", text: "Um den Winkel $\\varphi$ ist der zweite Zeiger gegen den ersten gedreht. Eine Wellenlänge Gangunterschied ist eine volle Umdrehung." },
      { typ: "bild", bild: "interferenz-zeiger", unterschrift: "Verstelle den Gangunterschied $\\Delta s$: links die Zeiger und ihre Summe, rechts die Helligkeit." },
      { typ: "text", text: "Die Helligkeit ist proportional zum Quadrat der Länge der Summe. Doppelt so langer Summenzeiger heißt also viermal so hell." },
      { typ: "merke", text: "Ein Zeiger steht für eine Welle: Länge Amplitude, Richtung Phase. Helligkeit: Quadrat der Länge der Zeigersumme.\nZeigen alle Zeiger gleich, ist ein Maximum ($\\Delta s = k \\cdot \\lambda$). Schließt sich die Zeigerkette, ist es dunkel (beim Doppelspalt $\\Delta s = (k + \\frac{1}{2}) \\cdot \\lambda$)." },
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
  {
    art: "erklaeren",
    id: "interferenz-e-spektrum",
    titel: "Licht im elektromagnetischen Spektrum",
    anknuepfung: "Das Gitter zerlegt weißes Licht in Farben, jede an ihrem Ort. Welche Wellenlängen stecken darin?",
    lernziel: "Du ordnest sichtbares Licht nach Wellenlänge und Frequenz in das elektromagnetische Spektrum ein.",
    bloecke: [
      { typ: "text", text: "Weißes Licht ist eine Mischung. Jede Farbe darin hat ihre eigene Wellenlänge, und deshalb schickt das Gitter jede Farbe in eine eigene Richtung.\nLicht ist eine elektromagnetische Welle. Funk, Wärmestrahlung und Röntgenstrahlung sind Wellen derselben Art, nur mit anderen Wellenlängen." },
      { typ: "bild", bild: "interferenz-spektrum", unterschrift: "Oben das ganze Spektrum, unten der sichtbare Ausschnitt. Wähle eine Wellenlänge." },
      { typ: "text", text: "Scharfe Farbbänder bekommst du nur mit zwei weiteren Teilen. Die Lampe beleuchtet einen schmalen Spalt, und eine Linse bildet diesen Spalt auf den Schirm ab. Das Gitter steht dicht hinter der Linse." },
      { typ: "bild", bild: "interferenz-weisslicht-aufbau", unterschrift: "Ohne Spalt überlappen sich die Farben, ohne Linse wird das Bild des Spalts unscharf." },
      { typ: "formel", tex: "c = \\lambda \\cdot f", text: "Lichtgeschwindigkeit $c \\approx 3 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$, Wellenlänge $\\lambda$, Frequenz $f$." },
      { typ: "merke", text: "Sichtbares Licht hat Wellenlängen $\\lambda$ von etwa $400\\,\\mathsf{nm}$ (violett) bis $700\\,\\mathsf{nm}$ (rot), das sind Frequenzen $f$ von etwa $750\\,\\mathsf{THz}$ bis $430\\,\\mathsf{THz}$. Es gilt $c = \\lambda \\cdot f$.\nLängere Wellen: Infrarot, Mikrowellen, Funk. Kürzere Wellen: Ultraviolett, Röntgen- und Gammastrahlung." },
    ],
    fragen: [
      {
        frage: "Eine Welle hat die Frequenz $f = 6 \\cdot 10^{14}\\,\\mathsf{Hz}$. Was ist das?",
        optionen: ["Sichtbares Licht mit der Wellenlänge $500\\,\\mathsf{nm}$", "Eine Funkwelle mit der Wellenlänge $500\\,\\mathsf{m}$", "Röntgenstrahlung mit der Wellenlänge $0{,}5\\,\\mathsf{nm}$"],
        richtig: 0,
        erklaerung: "Teile die Lichtgeschwindigkeit durch die Frequenz und achte auf die Zehnerpotenzen. $10^{8}$ geteilt durch $10^{14}$ ergibt eine Länge von millionstel Metern, keine Meter und kein Milliardstel.",
      },
      {
        frage: "Welche Reihe ist nach wachsender Wellenlänge geordnet?",
        optionen: ["Infrarot, sichtbares Licht, Ultraviolett", "Ultraviolett, sichtbares Licht, Infrarot", "Sichtbares Licht, Ultraviolett, Infrarot"],
        richtig: 1,
        erklaerung: "Ultraviolett schließt an das violette Ende an, Infrarot an das rote. Rot hat eine größere Wellenlänge als Violett.",
      },
    ],
    kriterien: "Einordnung des sichtbaren Lichts in das elektromagnetische Spektrum, $c = \\lambda \\cdot f$.",
  },
  {
    art: "erklaeren",
    id: "interferenz-e-einzelspalt",
    titel: "Warum macht ein einzelner Spalt dunkle Stellen?",
    anknuepfung: "Auch ein einzelner Spalt erzeugt dunkle Stellen. Woher kommen dort die Wellen, die sich auslöschen?",
    lernziel: "Du erklärst die Minima des Einzelspalts, indem du den Spalt in zwei Hälften teilst (eA).",
    bloecke: [
      { typ: "text", text: "Denke dir viele Elementarwellen nebeneinander, die alle im selben Spalt der Breite $b$ starten. Zwischen den Wellen vom oberen und vom unteren Rand liegt der Gangunterschied $b \\cdot \\sin(\\alpha)$.\nBeträgt er genau $\\lambda$, teilst du den Spalt in zwei Hälften. Zu jeder Welle der oberen Hälfte gibt es eine in der unteren, die um $\\frac{\\lambda}{2}$ versetzt ist." },
      { typ: "bild", bild: "interferenz-einzelspalt", unterschrift: "Verstelle den Winkel. Gleich gefärbte Strahlen bilden je ein Paar aus oberer und unterer Hälfte." },
      { typ: "formel", tex: "b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda \\quad (k = 1, 2, \\dots)", text: "Minima des Einzelspalts mit der Breite $b$. In der Mitte ($k = 0$) liegt das helle Hauptmaximum." },
      { typ: "text", text: "Prüfe es an deinem Versuch: Mit $\\lambda = 650\\,\\mathsf{nm}$, $b = 100\\,\\mathsf{\\mu m}$ und $a = 2\\,\\mathsf{m}$ liegt das erste Minimum bei $d_{1} \\approx \\frac{\\lambda \\cdot a}{b} = 13\\,\\mathsf{mm}$." },
      { typ: "merke", text: "Einzelspalt der Breite $b$: dunkel bei $b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ für $k \\geq 1$. Achtung: Beim Doppelspalt gehört diese Form zu den Maxima, beim Einzelspalt zu den Minima.\nJe schmaler der Spalt, desto breiter das helle Band in der Mitte." },
    ],
    fragen: [
      {
        frage: "Der Gangunterschied zwischen den Randstrahlen ist genau $\\lambda$. Warum ist es dort dunkel?",
        optionen: ["Die beiden Randstrahlen sind gegenphasig und löschen sich aus, der Rest trägt nichts bei.", "Zu jeder Welle der oberen Hälfte gibt es in der unteren eine um $\\frac{\\lambda}{2}$ versetzte.", "Eine ganze Wellenlänge heißt Maximum, deshalb wird es dort in Wahrheit hell."],
        richtig: 1,
        erklaerung: "Die Randstrahlen allein haben den Gangunterschied $\\lambda$ und sind sogar in Phase. Erst wenn du alle Wellen paarweise ansiehst, erkennst du die Auslöschung.",
      },
      {
        frage: "Du machst den Spalt breiter. Was passiert mit dem hellen Band in der Mitte?",
        optionen: ["Es wird breiter, weil mehr Licht durch den Spalt kommt.", "Es bleibt gleich breit, nur seine Helligkeit nimmt zu.", "Es wird schmaler, weil die Minima näher an die Mitte rücken."],
        richtig: 2,
        erklaerung: "Die Breite hängt am Winkel des ersten Minimums: $\\sin(\\alpha_{1}) = \\frac{\\lambda}{b}$. Mehr Licht ändert daran nichts, ein größeres $b$ verkleinert den Winkel.",
      },
    ],
    kriterien: "Minima am Einzelspalt durch Halbierung. Verwechslung mit der Maximumbedingung des Doppelspalts ausdrücklich angesprochen (eA).",
  },
  {
    art: "erklaeren",
    id: "interferenz-e-scheibe",
    titel: "Gitter in Reflexion: CD und DVD",
    anknuepfung: "Du hast den Rillenabstand bestimmt, ohne eine einzige Rille zu sehen. Warum gilt dieselbe Gleichung wie beim Gitter?",
    lernziel: "Du erklärst, warum eine CD oder DVD als Reflexionsgitter wirkt (eA).",
    bloecke: [
      { typ: "text", text: "Auf einer CD oder DVD liegen die Datenspuren wie feine Rillen nebeneinander. Von jedem spiegelnden Streifen dazwischen geht beim Auftreffen des Lichts eine Elementarwelle zurück.\nTrifft der Laser senkrecht auf, starten alle Wellen im Gleichtakt. Der Gangunterschied benachbarter Streifen ist wieder $g \\cdot \\sin(\\alpha)$.\nBei der CD und grünem Licht läuft die 3. Ordnung fast flach an der Scheibe entlang, unter $86^{\\circ}$. Sie trifft deshalb den Schirm nicht." },
      { typ: "bild", bild: "interferenz-scheibe", unterschrift: "Wähle Scheibe und Farbe. Gezeichnet sind alle Richtungen, in die ein Maximum zurückläuft." },
      { typ: "formel", tex: "g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda", text: "$g$ ist hier der Spurabstand der Scheibe." },
      { typ: "merke", text: "CD und DVD wirken als Reflexionsgitter: Bei senkrechtem Einfall gilt $g \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$ mit dem Spurabstand $g$ (CD etwa $1{,}6\\,\\mathsf{\\mu m}$, DVD etwa $0{,}74\\,\\mathsf{\\mu m}$).\nEngere Spuren lenken stärker ab. Die bunten Farben einer Scheibe im weißen Licht entstehen genau so." },
    ],
    fragen: [
      {
        frage: "Grünes Licht ($532\\,\\mathsf{nm}$) trifft senkrecht auf eine DVD ($g = 0{,}74\\,\\mathsf{\\mu m}$). Wie viele Maxima gibt es je Seite?",
        optionen: ["Eines, denn für $k = 2$ müsste der Sinus größer als 1 sein.", "Zwei, denn auch auf dem Schirm der CD-Messung waren zwei Ordnungen zu sehen.", "Beliebig viele, denn jede Ordnung hat ihren Winkel."],
        richtig: 0,
        erklaerung: "Rechne $\\frac{k \\cdot \\lambda}{g}$ aus. Schon bei $k = 2$ ist der Wert größer als 1, und so einen Sinus gibt es nicht. Die CD hat einen anderen Spurabstand und damit andere Ordnungen.",
      },
      {
        frage: "An einer Scheibe hast du $g \\approx 1{,}6\\,\\mathsf{\\mu m}$ gemessen. Was für eine Scheibe war das?",
        optionen: ["Eine CD, denn ihre Spuren liegen etwa $1{,}6\\,\\mathsf{\\mu m}$ auseinander.", "Eine DVD, denn sie speichert mehr und hat deshalb das größere $g$.", "Das zeigt nur die Farbe der Scheibe, nicht der Spurabstand."],
        richtig: 0,
        erklaerung: "Eine DVD speichert mehr, weil ihre Spuren enger liegen, also ist ihr $g$ kleiner (etwa $0{,}74\\,\\mathsf{\\mu m}$). Die schillernden Farben entstehen erst durch die Beugung und sagen allein nichts aus.",
      },
    ],
    kriterien: "Spurabstand CD und DVD als Anwendung des Gitters in Reflexion (eA).",
  },
  {
    art: "erklaeren",
    id: "interferenz-e-subjektiv",
    titel: "Ohne Schirm: Der Blick durch das Gitter",
    anknuepfung: "Bisher fiel das Muster auf einen Schirm. Es geht auch ohne: Dein Auge übernimmt seine Rolle.",
    lernziel: "Du beschreibst die subjektive Methode und wertest sie aus (eA).",
    bloecke: [
      { typ: "text", text: "Du hältst ein Gitter vor das Auge und schaust auf eine schmale Lampe, neben der ein Maßstab liegt. Links und rechts der Lampe siehst du farbige Bilder von ihr.\nDie Bilder stehen nicht wirklich dort. Dein Auge verlängert das abgelenkte Licht geradlinig nach hinten bis zum Maßstab." },
      { typ: "bild", bild: "interferenz-subjektiv", unterschrift: "Stelle den Abstand zwischen Gitter und Lampe ein und lies die Lage der farbigen Bilder am Maßstab ab." },
      { typ: "formel", tex: "\\tan(\\alpha_{1}) = \\frac{x}{a}, \\quad \\lambda = g \\cdot \\sin(\\alpha_{1})", text: "$x$: Abstand des Bildes von der Lampe am Maßstab, $a$: Abstand zwischen Gitter und Maßstab, $g$: Gitterkonstante." },
      { typ: "merke", text: "Subjektive Methode: Man schaut durch das Gitter auf die Lichtquelle und liest am Maßstab den Abstand $x$ des farbigen Bildes ab. Mit dem Abstand $a$ folgt $\\tan(\\alpha_{1}) = \\frac{x}{a}$ und daraus $\\lambda = g \\cdot \\sin(\\alpha_{1})$.\nObjektiv heißt: Das Muster fällt auf einen Schirm." },
    ],
    fragen: [
      {
        frage: "Du siehst das grüne Bild $x = 33\\,\\mathsf{cm}$ neben der Lampe, $a = 2{,}0\\,\\mathsf{m}$, das Gitter hat 300 Linien je Millimeter. Wie groß ist $\\lambda$?",
        optionen: ["Etwa $990\\,\\mathsf{nm}$", "Etwa $543\\,\\mathsf{nm}$", "Etwa $49\\,\\mathsf{nm}$"],
        richtig: 1,
        erklaerung: "Zuerst $\\tan(\\alpha_{1}) = \\frac{0{,}33}{2{,}0}$, dann den Winkel und seinen Sinus, zuletzt mal $g = \\frac{1\\,\\mathsf{mm}}{300}$. Prüfe die Einheit von $g$ und ob das Ergebnis zu grünem Licht passt.",
      },
    ],
    kriterien: "Subjektive Methode (eA). Typischer Fehler: $a$ als Abstand Auge bis Gitter gedeutet.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Licht als Welle: Muster am Doppelspalt und am Gitter erklären und damit die Wellenlänge eines unbekannten Lasers messen.",
  leitfrage: "Wie misst man die Wellenlänge von Licht mit einem Lineal?",
  antwort: "Licht ist eine Welle: Hinter einem Doppelspalt oder Gitter ist es dort hell, wo der Gangunterschied $g \\cdot \\sin(\\alpha_{k})$ genau $k$ Wellenlängen beträgt. Den Winkel bekommst du aus zwei Längen, die du mit dem Lineal misst: $\\tan(\\alpha_{k}) = \\frac{d_{k}}{a}$. Daraus folgt $\\lambda = \\frac{g \\cdot \\sin(\\alpha_{k})}{k}$, und ein Gitter macht die hellen Stellen scharf. Stehende Wellen und Michelson haben eigene Kurse.",
  kapitel: [
    {
      id: "interferenz-muster",
      titel: "Streifen hinter zwei Spalten",
      lernziel: "Du erzeugst das Muster am Doppelspalt, sagst Veränderungen voraus und erklärst sie mit dem Gangunterschied.",
      frage: "Was macht Licht hinter zwei Spalten?",
      fazit: "Die Wellen beider Spalte überlagern sich: Ganze Wellenlängen Gangunterschied geben helle, halbe dazu dunkle Stellen. Offen ist, wie hell es dazwischen ist.",
      level: [nach("interferenz-1-muster"), nach("interferenz-2-vorhersage-g"), nach("interferenz-3-vorhersage-lambda"), erkl("interferenz-e-gangunterschied")],
    },
    {
      id: "interferenz-zeiger",
      titel: "Zeiger deuten",
      lernziel: "Du erklärst Maximum und Minimum mit der Zeigerkette: gleiche Richtung verstärkt, entgegengesetzte Richtung löscht aus.",
      frage: "Wie bestimmt man die Helligkeit an jeder Stelle?",
      fazit: "Jeder Spalt liefert einen Zeiger, das Quadrat der Zeigersumme ist die Helligkeit. Zum genauen Messen sind die hellen Streifen aber noch zu breit.",
      level: [erkl("interferenz-e-zeiger"), nach("interferenz-6-zeiger-maximum"), nach("interferenz-7-zeiger-minimum")],
    },
    {
      id: "interferenz-gitter",
      titel: "Vom Doppelspalt zum Gitter",
      lernziel: "Du erklärst, warum viele Spalte die Maxima schärfer machen, ohne sie zu verschieben.",
      frage: "Wie werden aus breiten Streifen scharfe Marken?",
      fazit: "Viele Spalte machen die Maxima schmal und hell, ihre Lage bleibt. Jetzt fehlt der Weg von der Lage auf dem Schirm zur Wellenlänge.",
      level: [nach("interferenz-4-vorhersage-N"), erkl("interferenz-e-gitter"), nach("interferenz-9-fehlersuche-gitter")],
    },
    {
      id: "interferenz-messen",
      titel: "Die Wellenlänge messen",
      lernziel: "Du rechnest von zwei Längen zum Winkel, liest Ordnung und Abstand ab und bestimmst die Wellenlänge eines unbekannten Lasers.",
      frage: "Wie kommst du mit dem Lineal zur Wellenlänge?",
      fazit: "Aus $d_{k}$, $a$ und $g$ (ein Millimeter durch die Zahl der Linien je Millimeter) folgt $\\lambda$. Genau misst du mit großem $a$ und mehreren Ordnungen: $\\sin(\\alpha_{k})$ über $k$ aufgetragen hat die Steigung $\\frac{\\lambda}{g}$.",
      level: [erkl("interferenz-e-schirm"), nach("interferenz-5-gitter"), nach("interferenz-13-ablesen-ueben"), nach("interferenz-8-laser-x")],
    },
    {
      id: "interferenz-farben",
      titel: "Weißes Licht",
      lernziel: "Du erklärst das Spektrum am Gitter und ordnest sichtbares Licht in das elektromagnetische Spektrum ein.",
      frage: "Was macht das Gitter mit weißem Licht?",
      fazit: "Jede Wellenlänge bekommt ihr Maximum an einem eigenen Ort, so wird weißes Licht in Farben zerlegt. Sichtbar sind etwa $400\\,\\mathsf{nm}$ bis $700\\,\\mathsf{nm}$.",
      level: [nach("interferenz-10-weisslicht"), erkl("interferenz-e-spektrum")],
    },
    {
      id: "interferenz-einzelspalt",
      titel: "Einzelspalt",
      niveau: "eA",
      lernziel: "Du bestimmst am Einzelspalt die Spaltbreite und die Wellenlänge aus den Minima (eA).",
      frage: "Was passiert an einem einzigen Spalt?",
      fazit: "Auch ein einzelner Spalt erzeugt Minima, bei $b \\cdot \\sin(\\alpha_{k}) = k \\cdot \\lambda$. Damit lässt sich ebenfalls messen.",
      level: [nach("interferenz-11-einzelspalt-breite"), erkl("interferenz-e-einzelspalt"), nach("interferenz-12-einzelspalt-lambda")],
    },
    {
      id: "interferenz-anwenden",
      titel: "Scheibe und Blick durch das Gitter",
      niveau: "eA",
      lernziel: "Du bestimmst den Spurabstand einer spiegelnden Scheibe und kennst die subjektive Methode (eA).",
      frage: "Wo steckt noch ein Gitter, und geht es auch ohne Schirm?",
      fazit: "Die Gittergleichung gilt auch in Reflexion und beim Blick durch das Gitter. Wie Röntgenstrahlen an den Ebenen eines Kristalls interferieren, zeigt der Kurs zur Röntgenstrahlung.",
      level: [nach("interferenz-14-scheibe"), erkl("interferenz-e-scheibe"), erkl("interferenz-e-subjektiv")],
    },
  ],
};
