// Kurs „Mach-Zehnder-Interferometer mit einzelnen Photonen“ (Jahrgang 13). Leitfrage: Welchen Weg nimmt ein Photon?
// Reine Daten, ohne Grafik. Der ganze Kurs ist für erhöhtes Niveau.
import type { KursDef, KursLevel, ErklaerLevel } from "../kern/kurs";

const FEST = ["q", "modus", "geraet", "zg", "just"];
const DREI_TIPPS = (a: string, b: string, c: string): [string, string, string] => [a, b, c];

const L_ZWEI: KursLevel = {
  id: "mz-1-zwei",
  titel: "Vorhersage: zwei Ausgänge",
  sim: "machzehnder",
  lernziel: "Du beobachtest, dass sich das Licht je nach Länge eines Wegs zwischen zwei Ausgängen verschiebt (eA).",
  anknuepfung: "Um nach dem Weg eines Photons zu fragen, brauchst du einen Aufbau mit zwei Wegen. Teste ihn zuerst mit hellem Laserlicht.",
  aufgabe: "Ein Strahlteiler schickt den Laserstrahl auf zwei Arme, ein zweiter führt sie zusammen. Dahinter stehen zwei Detektoren. Sag voraus, was sie anzeigen, wenn Arm 1 langsam länger wird. Verlängere ihn dann um mindestens 600 nm und begründe.",
  ablauf: {
    vermuten: "Ein Strahlteiler schickt den Laserstrahl auf zwei Arme, ein zweiter führt sie zusammen. Dahinter stehen die Detektoren D1 und D2.",
    tun: [
      { titel: "Verlängern", text: "Verlängere Arm 1 langsam um mindestens $600\\,\\mathsf{nm}$ und beobachte D1 und D2.", regler: ["d"], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 0, modus: 1, geraet: 0, zg: 0, bs2: 1, d: 0 }, gesperrt: [...FEST, "bs2"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert an D1 und D2, während Arm 1 länger wird?",
      optionen: [
        "D1 und D2 wechseln gegenläufig: Was der eine verliert, bekommt der andere.",
        "D1 und D2 werden gemeinsam heller und dann gemeinsam wieder dunkler.",
        "D1 und D2 zeigen beide ständig die Hälfte, egal wie lang Arm 1 ist.",
      ],
      richtig: 0,
    },
    versuch: [{ groesse: "d", mindest: 600, beschreibung: "Verlängere Arm 1 um mindestens 600 nm", zuWenig: "Verlängere Arm 1 weiter, mindestens um 600 nm." }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Am längeren Arm wird mehr Licht geschluckt, darum wandert die Leistung zum anderen Ausgang.",
        "An einem Ausgang schwingen die Wellen aus beiden Armen im Gleichtakt, am anderen gegeneinander.",
        "Der längere Arm lenkt den Strahl schräg, sodass er einen Detektor nur noch streift.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Die Summe beider Anzeigen bleibt 100 %. Es geht also nichts verloren.",
        null,
        "Die Strahlen verlaufen in jeder Stellung gleich, nur die Länge eines Wegs ändert sich.",
      ],
      erklaerung: "Die Summe bleibt 100 %, es geht kein Licht verloren. Die Weglänge bestimmt, an welchem Ausgang sich die Wellen aus beiden Armen verstärken und an welchem sie sich auslöschen.",
    },
  },
  tipps: DREI_TIPPS(
    "Vergleiche D1 und D2 bei mehreren Stellungen.",
    "An jedem Ausgang kommt Licht aus beiden Armen an. Der längere Arm verschiebt eine der beiden Wellen.",
    "Notiere dir die Anzeigen bei 0 nm, 310 nm und 630 nm. Was ist die Summe jedes Mal?",
  ),
  verstaendnis: {
    frage: "Du nimmst den zweiten Strahlteiler heraus. Was zeigen die Detektoren, wenn du Arm 1 verlängerst?",
    optionen: ["Beide zeigen fest die Hälfte.", "Sie wechseln weiter gegenläufig.", "D1 zeigt alles, D2 nichts."],
    richtig: 0,
    erklaerung: "Ohne den zweiten Strahlteiler trifft an jedem Detektor nur ein Arm ein. Dort kann nichts überlagert werden.",
  },
  kriterien: "Gegenläufiges Muster: Die Summe bleibt 100 %. Greift die Fehlvorstellung auf, Interferenz vernichte Licht.",
  musterloesung: { zustand: { d: 630 }, vorhersage: { wahl: 0, begruendung: 1 } },
};

const E_ZEIGER: ErklaerLevel = {
  art: "erklaeren",
  id: "mz-e1-zeiger",
  titel: "Zwei Wege, zwei Zeiger",
  lernziel: "Du erklärst mit Zeigern, wie sich die Leistung auf D1 und D2 verteilt (eA).",
  anknuepfung: "Die Anzeigen wandern gegenläufig. Zeiger sagen dir, wie viel wo ankommt.",
  bloecke: [
    { typ: "text", text: "Dein Aufbau heißt **Mach-Zehnder-Interferometer**, seine Wege heißen Arme. Jeden Weg beschreibst du durch einen **Zeiger**: einen Pfeil, dessen Richtung zeigt, wo die Welle in ihrer Schwingung gerade ist. Jeder Strahlteiler verkürzt ihn mit dem Faktor $\\frac{1}{\\sqrt{2}}$. Nach zwei Teilern hat jeder Zeiger an jedem Ausgang die Länge $\\frac{1}{2}$." },
    { typ: "text", text: "Ist Arm 1 um $\\Delta$ länger, dreht sich sein Zeiger um $\\varphi = 2\\pi \\cdot \\frac{\\Delta}{\\lambda}$. An D1 addierst du beide Zeiger. An D2 kommt der Zeiger von Arm 2 durch die Spiegelungen **umgedreht** an. Anders ginge es nicht auf: Was D1 nicht bekommt, muss bei D2 ankommen." },
    { typ: "bild", bild: "mz-zeiger", unterschrift: "Rotes Licht mit $\\lambda = 633\\,\\mathsf{nm}$. Das Quadrat der Länge des roten Zeigers gibt den Anteil an der Leistung." },
    { typ: "formel", tex: "\\left(\\tfrac{1}{2} + \\tfrac{1}{2}\\right)^{2} = 1 \\qquad \\left(\\tfrac{1}{2} - \\tfrac{1}{2}\\right)^{2} = 0", text: "Beispiel $\\Delta = 0$: Links D1, dort liegen die Zeiger hintereinander. Rechts D2, dort heben sie sich auf." },
    { typ: "formel", tex: "I_{1} = I_{0} \\cdot \\left(\\cos(\\pi \\cdot \\tfrac{\\Delta}{\\lambda})\\right)^{2} \\qquad I_{2} = I_{0} \\cdot \\left(\\sin(\\pi \\cdot \\tfrac{\\Delta}{\\lambda})\\right)^{2}", text: "$I_{0}$ ist die Leistung vor dem ersten Strahlteiler, $\\Delta$ die Verlängerung von Arm 1, $\\lambda$ die Wellenlänge. Zusammen ergibt das immer $I_{0}$." },
    { typ: "merke", text: "Im Mach-Zehnder-Interferometer hat jeder Zeiger an jedem Ausgang die Länge $\\frac{1}{2}$. Man addiert die Zeiger beider Arme und quadriert die Länge. Wird Arm 1 um $\\Delta$ länger, gilt $I_{1} = I_{0} \\cdot \\left(\\cos(\\pi \\cdot \\tfrac{\\Delta}{\\lambda})\\right)^{2}$ und $I_{2} = I_{0} - I_{1}$. Die Leistung wird nur umverteilt." },
  ],
  fragen: [{
    frage: "Arm 1 ist um $\\frac{\\lambda}{2}$ länger. Wo kommt das Licht an?",
    optionen: ["ganz an D2", "ganz an D1", "je zur Hälfte an beiden"],
    richtig: 0,
    erklaerung: "Drehe den Zeiger von Arm 1 um eine halbe Umdrehung und addiere an jedem Ausgang neu.",
  }, {
    frage: "Arm 1 ist um $\\frac{\\lambda}{4}$ länger. Welcher Anteil kommt an D1 an?",
    optionen: ["die Hälfte", "ein Viertel", "drei Viertel"],
    richtig: 0,
    erklaerung: "Jeder Zeiger ist $\\frac{1}{2}$ lang, und beide stehen jetzt senkrecht zueinander. Rechne die Länge des Summenzeigers mit dem Satz des Pythagoras und quadriere sie.",
  }],
};

const L_EINZELN: KursLevel = {
  id: "mz-3-einzeln",
  titel: "Vorhersage: nur ein Photon",
  sim: "machzehnder",
  lernziel: "Du beobachtest, dass auch einzelne Photonen nur an einem Ausgang ankommen können (eA).",
  anknuepfung: "Mit dem Laser ging bei $\\Delta = 0$ alles zu D1. Was passiert, wenn das Licht so schwach ist, dass immer nur ein Photon unterwegs ist?",
  aufgabe: "Die Quelle sendet jetzt einzelne Photonen. Beide Arme sind gleich lang. Sag voraus, wo sie klicken. Schicke dann mindestens 100 Photonen und begründe.",
  ablauf: {
    vermuten: "Die Quelle sendet jetzt einzelne Photonen. Beide Arme sind gleich lang.",
    tun: [
      { titel: "Senden", text: "Sende mit „+1“, „+10“ oder „+100“ Photonen, bis mindestens 100 Klicks gezählt sind. Beobachte D1 und D2.", regler: [], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 1, geraet: 0, zg: 1, bs2: 1, d: 0, n: 0 }, gesperrt: [...FEST, "bs2", "d"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det", "mz-zeiger"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wo klicken die Photonen?",
      optionen: [
        "Alle an D1, so wie beim Laser.",
        "Zur Hälfte an D1 und zur Hälfte an D2.",
        "An beiden zugleich, jeweils mit halber Stärke.",
      ],
      richtig: 0,
    },
    versuch: [{ groesse: "klicks", mindest: 100, beschreibung: "Schicke mindestens 100 Photonen", zuWenig: "Schicke noch mehr Photonen, mindestens 100 Klicks." }],
    begruendung: {
      frage: "Wie passt das zum Zeigerbild?",
      optionen: [
        "Jedes Photon nimmt Arm 1, denn der erste Strahlteiler lässt es dort durch.",
        "Die Zeiger beider Wege gehören zu jedem einzelnen Photon und löschen sich an D2 aus.",
        "Die Photonen merken sich die früheren Klicks und wählen deshalb alle denselben Ausgang.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Ginge jedes Photon nur durch Arm 1, käme am zweiten Strahlteiler nichts zum Überlagern an: Dann müsste es halb und halb sein.",
        null,
        "Die Photonen kommen mit riesigem Abstand nacheinander, und das Ergebnis ist auch beim allerersten Klick dasselbe.",
      ],
      erklaerung: "Zu jedem Photon gehören beide Zeiger. Bei gleich langen Armen heben sie sich an D2 auf, darum klickt es nur an D1.",
    },
  },
  tipps: DREI_TIPPS(
    "Überlege, was der zweite Strahlteiler mit einem Photon macht, das nur von einer Seite kommt.",
    "Die Überlagerung braucht beide Wege. Jedes Photon ist allein unterwegs.",
    "Schicke 100 Photonen, setze auf 0 und schicke noch einmal 1000. Ändert sich das Bild?",
  ),
  verstaendnis: {
    frage: "Ein einzelnes Photon wird ausgesendet. Wie viele Detektoren klicken?",
    optionen: ["Genau einer.", "Beide, je halb.", "Keiner, es wird zerteilt."],
    richtig: 0,
    erklaerung: "Licht kommt in ganzen Portionen an. Ein Photon löst höchstens einen Klick aus.",
  },
  kriterien: "Fehlvorstellung „Interferenz entsteht durch Wechselwirkung vieler Photonen“ und „ein Photon teilt sich in zwei halbe“.",
  musterloesung: { zustand: { n: 200 }, vorhersage: { wahl: 0, begruendung: 1 } },
};

const L_ZUFALL: KursLevel = {
  id: "mz-4-zufall",
  titel: "Vorhersage: Klick für Klick",
  sim: "machzehnder",
  lernziel: "Du unterscheidest die Wahrscheinlichkeit eines Klicks von dem, was beim einzelnen Photon passiert (eA).",
  anknuepfung: "Bei $\\Delta = 0$ war jeder Klick sicher. Was tun einzelne Photonen bei einer Armlänge, bei der der Laser nur ein Viertel an D1 schickt?",
  aufgabe: "Arm 1 ist um $210\\,\\mathsf{nm}$ länger. Beim Laser käme ein Viertel an D1 an. Sag voraus, wie die einzelnen Klicks aussehen. Schicke dann erst einzeln, später viele Photonen.",
  ablauf: {
    vermuten: "Arm 1 ist um $210\\,\\mathsf{nm}$ länger. Beim Laser käme ein Viertel an D1 an. Jetzt kommen die Photonen einzeln.",
    tun: [
      { titel: "Senden", text: "Sende erst einzelne Photonen, dann viele, bis mindestens 100 Klicks gezählt sind. Beobachte, wo sie klicken.", regler: [], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 1, geraet: 0, zg: 1, bs2: 1, d: 210, n: 0 }, gesperrt: [...FEST, "bs2", "d"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det", "mz-zeiger"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie verteilen sich die Klicks?",
      optionen: [
        "Ohne Muster von Photon zu Photon, auf lange Sicht etwa ein Viertel an D1.",
        "Immer drei Photonen an D2, dann eines an D1, und so weiter der Reihe nach.",
        "Jedes Photon gibt ein Viertel seiner Energie an D1 und den Rest an D2.",
      ],
      richtig: 0,
    },
    versuch: [{ groesse: "klicks", mindest: 100, beschreibung: "Schicke mindestens 100 Photonen", zuWenig: "Schicke noch mehr Photonen, mindestens 100 Klicks." }],
    begruendung: {
      frage: "Was sagt der Versuch über das einzelne Photon?",
      optionen: [
        "Wo es klickt, ist nicht vorherzusagen. Vorhersagen lässt sich nur die Wahrscheinlichkeit.",
        "Das Photon hat den Ausgang schon bei der Quelle festgelegt, wir kennen nur die Regel noch nicht.",
        "Der Zähler verteilt die Klicks, damit am Ende genau das Muster des Lasers herauskommt.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Der Versuch zeigt keine Regel und auch nichts, was den Ausgang vorher verraten würde. Die Reihenfolge ist nach „Auf 0“ jedes Mal anders.",
        "Der Zähler zählt nur, was ankommt. Er entscheidet nichts.",
      ],
      erklaerung: "Jede Reihe von Klicks sieht anders aus. Die Zeiger legen nur fest, dass auf lange Sicht etwa ein Viertel der Photonen an D1 klickt.",
    },
  },
  tipps: DREI_TIPPS(
    "Schicke erst einzelne Photonen und beobachte die Reihe der letzten Klicks.",
    "Vergleiche zehn Photonen mit tausend: Wie nahe kommt der Anteil an ein Viertel?",
    "Setze auf 0 und wiederhole den Versuch. Ist die Reihenfolge dieselbe wie vorher?",
  ),
  verstaendnis: {
    frage: "Die ersten vier Klicks waren alle an D2. Wie groß ist die Wahrscheinlichkeit für D1 beim fünften Photon?",
    optionen: ["Weiterhin ein Viertel.", "Jetzt größer als ein Viertel.", "Jetzt kleiner als ein Viertel."],
    richtig: 0,
    erklaerung: "Jedes Photon ist ein neuer Versuch. Es gleicht die früheren nicht aus.",
  },
  kriterien: "Stochastische Deutung. Fehlvorstellung „die Quote muss sich gleich ausgleichen“ (Spielerfehlschluss).",
  musterloesung: { zustand: { n: 200 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_WAHRSCHEINLICH: ErklaerLevel = {
  art: "erklaeren",
  id: "mz-e2-wahrscheinlich",
  titel: "Zeiger sagen die Wahrscheinlichkeit",
  lernziel: "Du deutest die Zeigerlänge als Nachweiswahrscheinlichkeit (eA).",
  anknuepfung: "Jeder Klick ist zufällig, viele Klicks sind berechenbar. Wie passt das zum Zeigerbild?",
  bloecke: [
    { typ: "text", text: "Ein **Detektor** meldet ein Photon als Ganzes. Die Zeiger beschreiben deshalb nicht, wohin ein Teil der Energie geht, sondern wie wahrscheinlich ein Klick dort ist." },
    { typ: "bild", bild: "mz-klicks", unterschrift: "Arm 1 ist so verlängert, dass $P_{1} = \\frac{1}{4}$ ist, das sind $\\Delta \\approx 210\\,\\mathsf{nm}$. Bei wenigen Photonen schwankt der Anteil an D1 stark, bei vielen liegt er nahe an 25 %." },
    { typ: "formel", tex: "P_{1} = \\left(\\cos(\\pi \\cdot \\tfrac{\\Delta}{\\lambda})\\right)^{2} \\qquad P_{2} = 1 - P_{1}", text: "$P_{1}$ ist die Wahrscheinlichkeit für einen Klick an D1, $P_{2}$ die an D2. $\\Delta$ ist die Verlängerung von Arm 1, $\\lambda$ die Wellenlänge." },
    { typ: "text", text: "Bei $1000$ Photonen je Sekunde liegen im Mittel rund $300\\,\\mathsf{km}$ zwischen zwei Photonen. Das ist aber nur ein Durchschnitt: Er gilt auch für sehr schwaches Laserlicht." },
    { typ: "text", text: "Echte einzelne Photonen prüft man mit der **Koinzidenzmethode**: ein Strahlteiler, zwei Detektoren und ein Zähler für gleichzeitige Klicks. Eine Einzelphotonenquelle löst nie beide zugleich aus, schwaches Laserlicht gelegentlich doch." },
    { typ: "merke", text: "Die Zeiger beider Wege gehören zu jedem einzelnen Photon, an jedem Ausgang jeder mit der Länge $\\frac{1}{2}$. Man addiert sie und quadriert die Länge: Das ist die Wahrscheinlichkeit $P$ für einen Klick. Bei $N$ Photonen erwartet man rund $N \\cdot P$ Klicks. Der einzelne Klick bleibt zufällig." },
  ],
  fragen: [{
    frage: "Arm 1 ist um $\\frac{\\lambda}{4}$ länger. Wie viele von $6000$ Photonen erwartest du ungefähr an D1?",
    optionen: ["etwa $3000$", "etwa $1500$", "etwa $6000$"],
    richtig: 0,
    erklaerung: "Berechne erst die Wahrscheinlichkeit $P_{1}$ aus der Formel und multipliziere mit der Zahl der Photonen.",
  }, {
    frage: "Licht trifft auf einen Strahlteiler mit je einem Detektor an beiden Ausgängen. Woran erkennst du echte einzelne Photonen?",
    optionen: ["Die beiden Detektoren klicken nie gleichzeitig.", "Die beiden Detektoren klicken stets gleichzeitig.", "Die beiden Detektoren zählen genau gleich oft."],
    richtig: 0,
    erklaerung: "Überlege, was ein einzelnes Photon, das nur als Ganzes nachgewiesen wird, an den beiden Detektoren auslösen kann.",
  }],
};

const L_MESSEN: KursLevel = {
  id: "mz-6-messen",
  titel: "Messauftrag: die Wellenlänge von Quelle B",
  sim: "machzehnder",
  messauftrag: true,
  lernziel: "Du bestimmst aus Zählraten bei verschiedenen Weglängen die Wellenlänge einzelner Photonen (eA).",
  anknuepfung: "Wenn die Wahrscheinlichkeit von $\\frac{\\Delta}{\\lambda}$ abhängt, verrät die Zählrate die Wellenlänge.",
  aufgabe: "Quelle B sendet Photonen mit unbekannter Wellenlänge, die du nicht sehen kannst. Bestimme sie: Miss die Klicks an D1 bei mindestens acht Verlängerungen über den ganzen Regler und werte das Diagramm aus. „Neu zählen“ wiederholt eine Messung, „Quelle zu“ zeigt den Untergrund.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss die Klicks an D1 bei mindestens acht Verlängerungen über den ganzen Regler, je „Messwert übernehmen“. „Quelle zu“ zeigt den Untergrund.", regler: ["d", "tor"], bild: "mz-det" },
    ],
    auswerten: "Bestimme aus dem Diagramm die Wellenlänge von Quelle B. Gib sie in $\\mathsf{nm}$ ein.",
  },
  messplan: [
    { frage: "Was veränderst du von Messung zu Messung?", optionen: ["die Verlängerung von Arm 1", "die Messzeit der Zähler", "die Stellung des Strahlteilers"], richtig: 0, erklaerung: "Die Wellenlänge steckt darin, wie sich die Zählrate mit dem Weg ändert." },
    { frage: "Was hältst du dabei fest?", optionen: ["die Messzeit und den Aufbau", "die Zahl der Klicks an D1", "die Verlängerung von Arm 1"], richtig: 0, erklaerung: "Nur bei gleicher Messzeit lassen sich die Zählerstände vergleichen." },
    { frage: "Was trägst du gegeneinander auf?", optionen: ["Klicks an D1 über der Verlängerung", "Klicks an D1 über der Messzeit", "Klicks an D1 über den Klicks an D2"], richtig: 0, erklaerung: "Du suchst die Periode, mit der sich die Zählrate bei wachsendem Weg wiederholt." },
  ],
  setup: { start: { q: 2, modus: 0, geraet: 0, zg: 0, bs2: 1, d: 0, tor: 1 }, gesperrt: [...FEST, "bs2"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["lambda"], ergebnisVerbergen: true },
  anzeigen: ["mz-det"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: 810e-9, relTol: 0.06, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "lambda", mindest: 8, fehlwerte: [
    { faktor: 0.5, meldung: "Das ist der Abstand von einem Hochpunkt zum nächsten Tiefpunkt. Eine ganze Periode reicht von Hochpunkt zu Hochpunkt." },
    { faktor: 2, meldung: "Du hast zwei Perioden zusammen abgelesen. Nimm zwei benachbarte Hochpunkte." },
  ] },
  tipps: DREI_TIPPS(
    "Verteile deine Messungen von 0 nm bis zum Ende des Reglers, nicht nur am Anfang.",
    "Von Hochpunkt zu Hochpunkt ändert sich $\\Delta$ um $\\lambda$. Ist dir die Achse zu grob, miss rund um die Hochpunkte enger und suche in der Tabelle die meisten Klicks.",
    "Beispiel: Hochpunkte bei $40\\,\\mathsf{nm}$ und $660\\,\\mathsf{nm}$ ergäben $\\lambda = 620\\,\\mathsf{nm}$. Lies an deiner Kurve ebenso ab.",
  ),
  fragen: { vorher: "In welchen Abständen solltest du messen, damit du die Schwingung nicht verpasst?", nachher: "Zähle eine Stellung dreimal neu. Warum schwanken die Zählerstände? Und wie groß ist der Untergrund bei geschlossener Quelle?" },
  verstaendnis: {
    frage: "Wie verringerst du die Schwankung der Zählergebnisse am wirksamsten?",
    optionen: ["Länger messen, also mehr Klicks sammeln.", "Die Verlängerung in größeren Schritten ändern.", "Die Quelle zwischen den Messungen ausschalten."],
    richtig: 0,
    erklaerung: "Die Zählwerte streuen etwa um die Wurzel aus der Klickzahl. Relativ wird das bei mehr Klicks kleiner.",
  },
  kriterien: "Quelle B: $\\lambda = 810\\,\\mathsf{nm}$. Unsicherheit durch Zählstatistik und Ablesen der Periode. Infrarot: unsichtbar, die Detektoren zählen es.",
  musterloesung: { messreihe: [0, 150, 300, 450, 600, 750, 900, 1050, 1200, 1350, 1500].map((d) => ({ d })) },
};

const L_SPERRE: KursLevel = {
  id: "mz-7-sperre",
  titel: "Vorhersage: ein Hindernis im Weg",
  sim: "machzehnder",
  lernziel: "Du erklärst, warum ein versperrter Arm Klicks an einem Ausgang ermöglicht, an dem vorher fast keine waren (eA).",
  anknuepfung: "Offenbar gehören zu jedem Photon beide Wege. Was passiert, wenn du einen davon sperrst?",
  aufgabe: "Beide Arme sind gleich lang: Alle Photonen klicken an D1, D2 bleibt still. Du stellst ein Sperrblech in einen Arm. Sag voraus, was die Zähler zeigen. Probiere es mit mindestens 100 Klicks und begründe.",
  ablauf: {
    vermuten: "Beide Arme sind gleich lang. Alle Photonen klicken an D1, D2 bleibt still. Du stellst ein Sperrblech in einen Arm.",
    tun: [
      { titel: "Sperren", text: "Stelle das Sperrblech in einen Arm. Sende dann Photonen, bis mindestens 100 Klicks gezählt sind, und beobachte D1 und D2.", regler: ["sperre"], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 1, geraet: 1, zg: 1, bs2: 1, d: 0, n: 0, sperre: 0 }, gesperrt: [...FEST, "bs2", "d"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det", "mz-zeiger"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit dem Sperrblech in einem Arm?",
      optionen: [
        "D2 klickt jetzt auch: etwa jedes vierte Photon dort und jedes vierte an D1.",
        "D1 klickt nur halb so oft, D2 bleibt weiterhin still wie zuvor.",
        "Es ändert sich nichts, denn die Photonen gehen dann alle durch den freien Arm.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "zu", ist: true, beschreibung: "Stelle das Sperrblech in einen Arm" },
      { groesse: "klicks", mindest: 100, beschreibung: "Sammle mindestens 100 Klicks", zuWenig: "Schicke noch mehr Photonen, bis mindestens 100 Klicks gezählt sind." },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du siehst?",
      optionen: [
        "Ohne den zweiten Zeiger kann sich an D2 nichts mehr auslöschen.",
        "Das Blech lenkt einen Teil der Photonen zum Ausgang D2 um.",
        "Das Blech gibt den Photonen im freien Arm mehr Energie.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Geschluckte Photonen sind weg. Sie tauchen in keinem Zähler auf.",
        "Die Photonen im freien Arm ändern sich nicht. Sie durchlaufen denselben Weg wie vorher.",
      ],
      erklaerung: "Die Hälfte der Photonen trifft das Blech. Für die übrigen gibt es nur noch einen Zeiger der Länge $\\frac{1}{2}$, darum klickt jedes vierte an D1 und jedes vierte an D2.",
    },
  },
  tipps: DREI_TIPPS(
    "Achte auf die Zahl der Photonen ohne Klick.",
    "Mit Sperre ist nur noch ein Zeiger da. Er wird am zweiten Strahlteiler geteilt.",
    "Die Hälfte trifft das Blech. Vom Rest geht am zweiten Strahlteiler wieder die Hälfte zu D1 und D2.",
  ),
  verstaendnis: {
    frage: "An D2 klickt es. Was weißt du dann?",
    optionen: ["Ein Arm ist versperrt oder die Wege sind verschieden.", "Das Photon ist sicher durch Arm 2 gegangen.", "Das Photon ist am Blech reflektiert worden."],
    richtig: 0,
    erklaerung: "Ein Klick an D2 ist bei offenen, gleich langen Armen ausgeschlossen. Er verrät eine Störung, aber nicht den Weg.",
  },
  fragen: { nachher: "Du weißt nicht, ob in einem Arm ein Gegenstand steht. Kannst du es nachweisen, ohne dass ihn ein Photon trifft? Bei welchem Anteil der Photonen gelingt das?" },
  kriterien: "Anwendung: wechselwirkungsfreie Messung, ein Viertel der Photonen klickt an D2. Kernphänomen: mehr Hindernis, mehr Klicks an D2.",
  musterloesung: { zustand: { sperre: 2, n: 400 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const L_MARKEN: KursLevel = {
  id: "mz-8-marken",
  titel: "Vorhersage: die Wege markieren",
  sim: "machzehnder",
  lernziel: "Du beobachtest, dass Weginformation die Interferenz aufhebt (eA).",
  anknuepfung: "Jetzt markierst du die Wege. Licht schwingt quer zu seiner Richtung, und ein Polarisationsfilter lässt nur eine Schwingungsrichtung durch.",
  aufgabe: "Die Quelle schwingt schräg unter $45^{\\circ}$. Das Filter in Arm 1 lässt nur waagerechtes Licht durch, das in Arm 2 nur senkrechtes. Sag voraus, was die Zähler beim Verlängern von Arm 1 zeigen. Schalte die Filter ein, prüfe bis mindestens 600 nm und begründe.",
  ablauf: {
    vermuten: "Die Quelle schwingt unter $45^{\\circ}$. Das Filter in Arm 1 lässt nur waagerechtes Licht durch, das in Arm 2 nur senkrechtes. Dann wird Arm 1 länger.",
    tun: [
      { titel: "Filter an", text: "Schalte die Polarisationsfilter in den Armen ein.", regler: ["pf"], bild: "mz-det", bis: [{ groesse: "pf", ist: true, beschreibung: "Schalte die Filter in den Armen ein" }] },
      { titel: "Verlängern", text: "Verlängere Arm 1 um mindestens $600\\,\\mathsf{nm}$ und vergleiche die Klicks an D1 und D2.", regler: ["d", "tor"], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 0, geraet: 2, zg: 0, bs2: 1, d: 0, pf: false, theta: 90, tor: 1 }, gesperrt: [...FEST, "bs2", "theta"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was zeigen die Zähler mit den Filtern, wenn Arm 1 länger wird?",
      optionen: [
        "D1 und D2 zählen etwa gleich viel, egal wie lang Arm 1 ist.",
        "D1 und D2 wechseln weiter gegenläufig, nur mit halb so vielen Klicks.",
        "Nur D1 zählt noch, denn jedes Photon hat jetzt einen festen Weg.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "pf", ist: true, beschreibung: "Schalte die Filter in den Armen ein" },
      { groesse: "d", mindest: 600, beschreibung: "Verlängere Arm 1 um mindestens 600 nm", zuWenig: "Verlängere Arm 1 weiter, mindestens um 600 nm." },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du siehst?",
      optionen: [
        "An der Polarisation ließe sich der Weg erkennen. Dann addieren sich die Zeiger nicht mehr.",
        "Die Filter schlucken so viele Photonen, dass für ein Muster zu wenige übrig sind.",
        "Die Filter ändern die Wellenlänge in einem Arm, und darum passen die Wellen nicht.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Zähle länger: Auch mit sehr vielen Klicks bleibt der Unterschied aus.",
        "Ein Filter ändert die Farbe des Lichts nicht.",
      ],
      erklaerung: "Waagerecht und senkrecht lassen sich unterscheiden. Dann zählt jeder Weg für sich, und seine Wahrscheinlichkeit hängt nicht von $\\Delta$ ab.",
    },
  },
  tipps: DREI_TIPPS(
    "Vergleiche D1 und D2 bei mehreren Verlängerungen.",
    "Die beiden Wege tragen jetzt verschiedene Marken. Niemand muss sie ablesen.",
    "Stelle 0 nm, 310 nm und 630 nm ein und vergleiche die Zählerstände. Schalte dann die Filter zum Vergleich aus.",
  ),
  verstaendnis: {
    frage: "Die Markierung wird nie abgelesen. Ändert sich das Ergebnis, wenn du beim Versuch wegschaust?",
    optionen: ["Nein, die Möglichkeit der Unterscheidung genügt.", "Ja, ohne Beobachter erscheint das Muster wieder.", "Ja, ohne Blick auf D1 fällt die Messung aus."],
    richtig: 0,
    erklaerung: "Es kommt auf den Aufbau an: Die Wege sind unterscheidbar. Ob jemand hinsieht, spielt keine Rolle.",
  },
  kriterien: "Fehlvorstellung „erst der Beobachter zerstört die Interferenz“.",
  musterloesung: { zustand: { pf: true, d: 630 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_WEG: ErklaerLevel = {
  art: "erklaeren",
  id: "mz-e3-weg",
  titel: "Weg oder Muster",
  lernziel: "Du erklärst den Zusammenhang von Weginformation und Interferenz (eA).",
  anknuepfung: "Die Filter haben das Muster aufgehoben, ohne die Weglänge zu verändern. Warum?",
  bloecke: [
    { typ: "text", text: "Vom polarisierten Licht helfen drei Begriffe: Ein Filter **präpariert** ein Photon, es hat danach einen festen **Zustand**. Ohne Armfilter ist das Photon in einer **Superposition** der beiden Wege.\nHinter den Filtern schwingt das Licht in Arm 1 waagerecht, in Arm 2 senkrecht. Am Detektor könnte man damit den Weg feststellen: Es gibt **Weginformation**." },
    { typ: "text", text: "Die Quelle schwingt unter $45^{\\circ}$, deshalb schluckt jedes Armfilter die Hälfte der Photonen. Jeder Zeiger wird kürzer: Am Ausgang ist er nur noch $\\frac{1}{2 \\cdot \\sqrt{2}}$ lang. Sein Quadrat ist $\\frac{1}{8}$, beide Wege zusammen geben $\\frac{1}{4}$ je Detektor." },
    { typ: "bild", bild: "mz-weg", unterschrift: "Zeiger lassen sich nur addieren, wenn sich die beiden Wege nicht unterscheiden lassen." },
    { typ: "formel", tex: "P_{\\mathsf{ohne}} = \\left|z_{1} + z_{2}\\right|^{2} \\qquad P_{\\mathsf{mit}} = \\left|z_{1}\\right|^{2} + \\left|z_{2}\\right|^{2}", text: "$z_{1}$ und $z_{2}$ sind die Zeiger der beiden Wege an einem Ausgang. Ohne Weginformation: Zeiger aneinanderhängen, dann die Länge quadrieren. Mit Weginformation addiert man die **Wahrscheinlichkeiten** beider Wege. Sie hängen nicht von $\\Delta$ ab, also gibt es kein Muster." },
    { typ: "merke", text: "Ist der Weg eines Photons im Aufbau unterscheidbar, addiert man die Wahrscheinlichkeiten beider Wege und es gibt keine Interferenz. Ist er nicht unterscheidbar, addiert man die Zeiger. Weginformation und Interferenzmuster schließen sich aus: Das nennt man **Komplementarität**. Ohne Weginformation lässt sich das Photon auch nicht an einem Ort in einem Arm denken: Beide getrennten Arme bestimmen gemeinsam, wo es klickt (**Nichtlokalität**)." },
    { typ: "merke", text: "Sind beide Arme gleich lang und steht in einem ein Hindernis, klickt jedes vierte Photon an D2. Ein solcher Klick verrät das Hindernis, obwohl dieses Photon nicht geschluckt wurde. Das heißt **wechselwirkungsfreie Messung**." },
  ],
  fragen: [{
    frage: "Beide Filter stehen in derselben Richtung. Was erwartest du?",
    optionen: ["Ein volles Muster, weil sich die Wege nicht unterscheiden.", "Kein Muster, weil jeder Arm ein Filter enthält.", "Ein halbes Muster, weil die Filter Licht schlucken."],
    richtig: 0,
    erklaerung: "Entscheidend ist nicht, ob Filter da sind, sondern ob man an ihnen die Wege unterscheiden kann.",
  }, {
    frage: "Welchen Weg hat ein Photon genommen, das in einem Aufbau mit vollem Muster an D1 klickt?",
    optionen: ["Man kann ihm keinen Weg zuschreiben.", "Arm 1, weil es an D1 klickt.", "Beide je zur Hälfte, als zwei Teile."],
    richtig: 0,
    erklaerung: "Das Photon kommt nur als Ganzes an, und ein Muster entsteht nur, wenn kein Weg ausgezeichnet ist.",
  }],
};

const L_RADIERER: KursLevel = {
  id: "mz-9-radierer",
  titel: "Vorhersage: die Marke auslöschen",
  sim: "machzehnder",
  lernziel: "Du beobachtest, dass ein weiteres Filter die Weginformation aufheben kann (eA).",
  anknuepfung: "Die Marke steckt in der Polarisation. Vielleicht kann man sie vor dem Detektor wieder unkenntlich machen.",
  aufgabe: "Die Armfilter stehen senkrecht zueinander: kein Muster. Du stellst vor beide Detektoren ein Filter bei $45^{\\circ}$. Sag voraus, was passiert. Prüfe es bis mindestens 600 nm und begründe.",
  ablauf: {
    vermuten: "Die Armfilter stehen senkrecht zueinander, es gibt kein Muster. Du stellst vor beide Detektoren ein Filter bei $45^{\\circ}$.",
    tun: [
      { titel: "Filter wählen", text: "Stelle die Filter vor den Detektoren auf $45^{\\circ}$.", regler: ["rad"], bild: "mz-det" },
      { titel: "Verlängern", text: "Verlängere Arm 1 um mindestens $600\\,\\mathsf{nm}$ und beobachte die Klicks an D1 und D2.", regler: ["d", "tor"], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 0, geraet: 3, zg: 0, bs2: 1, d: 0, pf: true, theta: 90, rad: 0, tor: 10 }, gesperrt: [...FEST, "bs2", "theta", "pf"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit den Filtern bei 45° vor D1 und D2?",
      optionen: [
        "D1 und D2 wechseln wieder gegenläufig, mit weniger Klicks als ohne Filter.",
        "D1 und D2 zählen weiter gleich viel, denn die Marke wurde im Arm gesetzt.",
        "D1 und D2 zählen wieder alle Photonen, wie im Aufbau ohne jedes Filter.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "rad", wert: 2, tol: 0, beschreibung: "Stelle die Filter vor den Detektoren auf 45°", offen: "Wähle vor den Detektoren die Filter bei 45°." },
      { groesse: "d", mindest: 600, beschreibung: "Verlängere Arm 1 um mindestens 600 nm", zuWenig: "Verlängere Arm 1 weiter, mindestens um 600 nm." },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du siehst?",
      optionen: [
        "Hinter dem 45°-Filter schwingen beide Anteile gleich. Der Weg ist nicht mehr zu erkennen.",
        "Das 45°-Filter schickt die Photonen nachträglich zurück in den anderen Arm.",
        "Das 45°-Filter stellt die geschluckten Photonen wieder her und gleicht sie aus.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Ein Filter vor dem Detektor kann nichts mehr durch den Aufbau zurückschicken.",
        "Ein Filter kann nur schlucken, nie erzeugen. Vergleiche die Zahl der Klicks mit und ohne das Filter.",
      ],
      erklaerung: "Nach dem $45^{\\circ}$-Filter schwingen die Anteile beider Arme gleich. Sie lassen sich wieder addieren, aber nur bei den Photonen, die durchkommen.",
    },
  },
  tipps: DREI_TIPPS(
    "Vergleiche die Zählerstände mit und ohne die neuen Filter.",
    "Ein Filter lässt von jeder Schwingung nur den Anteil in seiner Richtung durch.",
    "Waagerecht und senkrecht haben beide einen Anteil bei $45^{\\circ}$. Danach sehen beide Anteile gleich aus.",
  ),
  verstaendnis: {
    frage: "Du stellst die Filter vor D1 und D2 auf 0° statt auf 45°. Was siehst du?",
    optionen: ["Kein Muster: Nur Arm 1 kommt durch.", "Das volle Muster wie ohne Filter.", "Gar keine Klicks an beiden Detektoren."],
    richtig: 0,
    erklaerung: "Ein Filter bei 0° lässt nur die Marke von Arm 1 durch. Damit ist der Weg bekannt.",
  },
  kriterien: "Radierer: Sortieren statt Rückwirkung. Klickzahl sinkt auf ein Viertel der ausgesendeten Photonen.",
  musterloesung: { zustand: { rad: 2, d: 630 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_RADIERER: ErklaerLevel = {
  art: "erklaeren",
  id: "mz-e4-radierer",
  titel: "Was der Radierer wirklich tut",
  lernziel: "Du erklärst den Quantenradierer als Auswahl von Klicks, ohne Wirkung in die Vergangenheit (eA).",
  anknuepfung: "Das Muster ist zurück. Haben die Filter rückgängig gemacht, was im Arm geschah?",
  bloecke: [
    { typ: "text", text: "Hinter einem Filter bei $45^{\\circ}$ schwingen die Anteile beider Arme gleich. Der Weg ist nicht mehr unterscheidbar, die Zeiger lassen sich wieder addieren." },
    { typ: "text", text: "Aber das Filter schluckt: Nur ein Teil der Photonen kommt an. Mit einem Filter bei $-45^{\\circ}$ kommen die anderen an, und ihr Muster ist genau verschoben." },
    { typ: "bild", bild: "mz-radierer", unterschrift: "Zusammen ergeben beide Muster wieder eine gerade Linie, so wie ohne Radierer." },
    { typ: "text", text: "Nichts wird nachträglich verändert. Das Filter wählt aus den Klicks eine Teilmenge aus, in der sich ein Muster zeigt." },
    { typ: "merke", text: "Ein **Quantenradierer** macht Weginformation vor dem Nachweis unbrauchbar, zum Beispiel mit einem Filter bei $45^{\\circ}$. Dann zeigt sich in den durchgelassenen Photonen wieder Interferenz. Die Muster bei $45^{\\circ}$ und $-45^{\\circ}$ ergänzen sich zu einer geraden Linie. Nichts wirkt in die Vergangenheit." },
  ],
  fragen: [{
    frage: "Warum zeigt sich das Muster nicht in allen Klicks zusammen?",
    optionen: ["Die beiden Teilmuster heben sich beim Zusammenzählen auf.", "Die Filter arbeiten nur bei einem Teil der Zeit richtig.", "Die Detektoren sind für das Zusammenzählen zu langsam."],
    richtig: 0,
    erklaerung: "Schiebe im Bild die Summe dazu: Wo das eine Muster hoch ist, ist das andere tief.",
  }],
};

const L_SPAET: KursLevel = {
  id: "mz-11-spaet",
  titel: "Vorhersage: spät entscheiden",
  sim: "machzehnder",
  lernziel: "Du beobachtest das Ergebnis, wenn erst nach dem ersten Strahlteiler über den zweiten entschieden wird (eA).",
  anknuepfung: "Muss sich ein Photon am ersten Strahlteiler festlegen, ob es „beide Wege“ oder „einen Weg“ nimmt?",
  aufgabe: "Stelle den zweiten Strahlteiler auf „Zufall, spät“: Ein Generator entscheidet, wenn das Photon schon hinter dem ersten ist. Sag voraus, wie die Klicks in beiden Gruppen aussehen. Sammle mindestens 200 Klicks. Verlängere danach auch Arm 1.",
  ablauf: {
    vermuten: "Ein Generator entscheidet über den zweiten Strahlteiler erst, wenn das Photon schon hinter dem ersten ist. Beide Arme sind gleich lang.",
    tun: [
      { titel: "Zufall", text: "Stelle den zweiten Strahlteiler auf „Zufall, spät“. Sende Photonen, bis mindestens 200 Klicks gezählt sind, und lies beide Tafeln.", regler: ["bs2"], bild: "mz-det" },
      { titel: "Arm 1", text: "Verlängere jetzt auch Arm 1 und beobachte beide Tafeln.", regler: ["d"], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 1, geraet: 4, zg: 0, bs2: 1, d: 0, n: 0 }, gesperrt: [...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was zeigen die beiden Gruppen bei gleich langen Armen?",
      optionen: [
        "Mit Teiler 2 alles an D1, ohne ihn etwa halb und halb.",
        "Mit Teiler 2 etwa halb und halb, ohne ihn alles an D1.",
        "In beiden Gruppen etwa halb und halb, weil es zu spät ist.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "bs2", wert: 2, tol: 0, beschreibung: "Stelle den zweiten Strahlteiler auf Zufall", offen: "Wähle beim zweiten Strahlteiler „Zufall, spät“." },
      { groesse: "klicks", mindest: 200, beschreibung: "Sammle mindestens 200 Klicks", zuWenig: "Schicke noch mehr Photonen, mindestens 200 Klicks." },
    ],
    begruendung: {
      frage: "Was folgt daraus?",
      optionen: [
        "Es zählt der Aufbau, den das Photon am Ende antrifft, nicht der beim Start.",
        "Das Photon erfährt die Entscheidung vorher und stellt sich darauf ein.",
        "Die spätere Entscheidung ändert, was am ersten Strahlteiler geschah.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Beim Start stand die Entscheidung noch nicht fest. Ein Zufallsgenerator trifft sie erst später.",
        "Am ersten Strahlteiler wird nichts gemessen, was sich nachträglich ändern könnte.",
      ],
      erklaerung: "Mit Teiler 2 am Ende treffen an jedem Ausgang beide Zeiger ein, ohne ihn nur einer. Wann darüber entschieden wurde, spielt keine Rolle.",
    },
  },
  tipps: DREI_TIPPS(
    "Lies die beiden Tafeln getrennt.",
    "Vergleiche jede Gruppe mit dem Versuch, bei dem der Teiler die ganze Zeit drin oder draußen ist.",
    "Mit Teiler 2: zwei Zeiger an jedem Ausgang. Ohne ihn: nur ein Arm je Detektor.",
  ),
  verstaendnis: {
    frage: "Kannst du aus dem Versuch ablesen, welchen Weg ein Photon mit Teiler 2 genommen hat?",
    optionen: ["Nein, dort gibt es keine Aussage über einen Weg.", "Ja, am Detektor, der geklickt hat.", "Ja, aus dem Zeitpunkt des Klicks."],
    richtig: 0,
    erklaerung: "Mit Teiler 2 gehören an jeden Ausgang beide Wege. Ein Klick nennt keinen davon.",
  },
  kriterien: "Delayed choice. Sprachlich keine Rückwirkung in die Vergangenheit behaupten.",
  musterloesung: { zustand: { bs2: 2, n: 600 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_SPAET: ErklaerLevel = {
  art: "erklaeren",
  id: "mz-e5-spaet",
  titel: "Vorherbestimmt oder zufällig?",
  lernziel: "Du unterscheidest Kausalität und Determinismus am Versuch mit später Entscheidung (eA).",
  anknuepfung: "Die späte Entscheidung ändert nichts an den Zählern. Was heißt das für Ursache und Vorhersagbarkeit?",
  bloecke: [
    { typ: "bild", bild: "mz-spaet", unterschrift: "Die Entscheidung fällt, wenn das Photon schon hinter dem ersten Strahlteiler ist." },
    { typ: "text", text: "Verlockend ist: „Die Entscheidung verändert, was das Photon früher tat.“ Das braucht man nicht und kann man auch nicht belegen. Vorher gab es keine Messung des Wegs." },
    { typ: "text", text: "**Kausalität** heißt: Ursachen wirken nur nach vorn. Sie wird hier nicht verletzt. **Determinismus** heißt: Aus dem Zustand folgt das Ergebnis eindeutig. Für den einzelnen Klick gilt das nach der Quantenphysik nicht." },
    { typ: "text", text: "**Nichtlokalität** zeigt sich auch hier: Was in beiden getrennten Armen und am Ausgang steht, bestimmt gemeinsam die Wahrscheinlichkeit. Eine Nachricht mit Überlichtgeschwindigkeit lässt sich so nicht senden, denn jeder einzelne Klick ist zufällig." },
    { typ: "merke", text: "Die Quantenphysik ist nicht deterministisch: Nur Wahrscheinlichkeiten sind festgelegt. Kausalität bleibt erfüllt, nichts wirkt zurück. Sie ist nichtlokal: Ohne Weginformation hat ein Photon keinen Ort in einem Arm, es zählt der ganze Aufbau, auch wenn seine Teile getrennt sind." },
  ],
  fragen: [{
    frage: "Welcher Satz beschreibt die späte Entscheidung richtig?",
    optionen: ["Ohne Weginformation gibt es keinen Weg, der sich ändern müsste.", "Die spätere Messung ändert rückwirkend den Weg.", "Das Photon kennt die Entscheidung schon beim Start."],
    richtig: 0,
    erklaerung: "Frage dich, welche der Aussagen etwas behauptet, das du nirgends messen könntest.",
  }, {
    frage: "Wie passen Nichtlokalität und Kausalität hier zusammen?",
    optionen: ["Beide Arme wirken gemeinsam, eine Nachricht sendet man so nicht.", "Ein Arm meldet dem anderen überlichtschnell, was in ihm steht.", "Das Photon sitzt in einem Arm, der andere spielt keine Rolle."],
    richtig: 0,
    erklaerung: "Prüfe, was der Versuch zeigt: Hängt das Ergebnis von beiden Armen ab, und könntest du den einzelnen Klick selbst bestimmen?",
  }],
};

const L_HALB: KursLevel = {
  id: "mz-12-halb",
  titel: "Messauftrag: halb markiert",
  sim: "machzehnder",
  messauftrag: true,
  lernziel: "Du bestimmst die Sichtbarkeit eines Musters aus Zählraten (eA).",
  anknuepfung: "Bisher waren die Filter parallel oder senkrecht. Was macht ein Winkel dazwischen?",
  aufgabe: "Die Armfilter stehen unter $60^{\\circ}$. Wie jeder echte Aufbau ist dieser nicht ganz genau justiert. Bestimme die Sichtbarkeit $V = \\frac{N_{max} - N_{min}}{N_{max} + N_{min}}$ an D1: Miss mindestens acht Stellungen über den ganzen Regler und lies Hoch- und Tiefpunkt an der Kurve ab.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Die Armfilter stehen unter $60^{\\circ}$. Miss an D1 mindestens acht Stellungen über den ganzen Regler, je „Messwert übernehmen“.", regler: ["d", "tor"], bild: "mz-det" },
    ],
    auswerten: "Lies an der Kurve Hochpunkt und Tiefpunkt ab. Gib $V = \\frac{N_{max} - N_{min}}{N_{max} + N_{min}}$ ein, eine Zahl ohne Einheit.",
  },
  messplan: [
    { frage: "Was veränderst du?", optionen: ["die Verlängerung von Arm 1", "den Winkel der Armfilter", "die Messzeit der Zähler"], richtig: 0, erklaerung: "Die Sichtbarkeit beschreibt, wie stark die Zählrate mit dem Weg schwankt." },
    { frage: "Welche Zählerstände brauchst du für V?", optionen: ["den größten und den kleinsten von D1", "die beiden von D1 und D2 bei $\\Delta = 0$", "den Mittelwert über alle Stellungen"], richtig: 0, erklaerung: "V vergleicht Hochpunkt und Tiefpunkt desselben Detektors." },
  ],
  setup: { start: { q: 1, modus: 0, geraet: 2, zg: 0, bs2: 1, d: 0, pf: true, theta: 60, tor: 10, just: 1 }, gesperrt: [...FEST, "bs2", "theta", "pf"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["sicht"], ergebnisVerbergen: true },
  anzeigen: ["mz-det"],
  ziel: { typ: "ergebnis", groesse: "V", wert: 0.45, relTol: 0.07, einheit: "", auswertung: "sicht", mindest: 8, fehlwerte: [
    { wert: 0.5, meldung: "Das ist der Wert für einen ideal justierten Aufbau. Lies Hoch- und Tiefpunkt an deiner Kurve ab.", relTol: 0.04 },
    { wert: 0.62, meldung: "Du hast durch $N_{max}$ geteilt. Im Nenner steht die Summe aus beiden.", relTol: 0.05 },
    { wert: 0.38, meldung: "Das ist das Verhältnis $\\frac{N_{min}}{N_{max}}$. Die Sichtbarkeit nutzt Differenz und Summe.", relTol: 0.05 },
  ] },
  tipps: DREI_TIPPS(
    "Miss in Schritten von etwa 100 nm bis 200 nm bis zum Ende des Reglers.",
    "Lies den höchsten und den tiefsten Wert der Kurve an der Achse ab, nicht an einzelnen Punkten.",
    "Beispiel: $N_{max} = 900$ und $N_{min} = 300$ ergeben $V = \\frac{600}{1200} = 0{,}50$.",
  ),
  fragen: { vorher: "Welche Zahl zwischen 0 und 1 erwartest du für $V$ bei $60^{\\circ}$? Schätze und begründe mit den Fällen $0^{\\circ}$ und $90^{\\circ}$.", nachher: "Schließe die Quelle und lies den Untergrund ab. Ziehe ihn von $N_{max}$ und $N_{min}$ ab: Wie ändert sich $V$?" },
  verstaendnis: {
    frage: "Die Detektoren zählen auch ohne Licht einige Klicks. Wie wirkt sich das auf V aus?",
    optionen: ["V wird etwas zu klein.", "V wird etwas zu groß.", "V ändert sich nicht."],
    richtig: 0,
    erklaerung: "Der Untergrund hebt Hochpunkt und Tiefpunkt gleich an: Die Differenz bleibt, die Summe wächst.",
  },
  kriterien: "$V \\approx 0{,}45$ (ideal $\\cos(60^{\\circ}) = 0{,}5$, Justierung 90 %). Wer 0,5 einträgt, hat nicht gemessen.",
  musterloesung: { messreihe: [0, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440].map((d) => ({ d })) },
};

const L_WINKEL: KursLevel = {
  id: "mz-13-winkel",
  zusatz: true,
  titel: "Vorhersage: anderer Winkel",
  sim: "machzehnder",
  lernziel: "Du beobachtest, wie die Sichtbarkeit vom Winkel der Markierung abhängt (eA).",
  anknuepfung: "Ein Winkel gibt nur einen Wert. Wie ändert sich das Muster, wenn die Filter mehr oder weniger über den Weg verraten?",
  aufgabe: "Sag voraus, was bei $30^{\\circ}$ und bei $80^{\\circ}$ passiert. Vergleiche dann für jeden Winkel die Klicks an D1 bei $\\Delta = 0$ und bei $320\\,\\mathsf{nm}$. Prüfe zuletzt $80^{\\circ}$ und begründe.",
  ablauf: {
    vermuten: "Die Armfilter stehen unter $60^{\\circ}$. Du änderst den Winkel auf $30^{\\circ}$ und $80^{\\circ}$ und vergleichst die Klicks an D1.",
    tun: [
      { titel: "Winkel 30°", text: "Stelle den Winkel der Armfilter auf $30^{\\circ}$. Vergleiche die Klicks an D1 bei $\\Delta = 0$ und bei $320\\,\\mathsf{nm}$.", regler: ["theta", "d", "tor"], bild: "mz-det" },
      { titel: "Winkel 80°", text: "Stelle zum Schluss $80^{\\circ}$ ein und vergleiche wieder $0$ mit $320\\,\\mathsf{nm}$. Lass Arm 1 auf $320\\,\\mathsf{nm}$.", regler: ["theta", "d", "tor"], bild: "mz-det" },
    ],
  },
  setup: { start: { q: 1, modus: 0, geraet: 6, zg: 0, bs2: 1, d: 0, pf: true, theta: 60, tor: 10, just: 1 }, gesperrt: [...FEST, "bs2", "pf"], schema: false, werkzeuge: [] },
  anzeigen: ["mz-det"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie stark schwankt D1 bei anderen Winkeln zwischen den Armfiltern?",
      optionen: [
        "Bei 30° stärker als bei 60°, bei 80° nur noch wenig.",
        "Bei 30° und bei 80° genauso stark wie bei 60°.",
        "Bei 30° schwächer als bei 60°, bei 80° viel stärker.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "theta", wert: 80, tol: 0, beschreibung: "Stelle zum Schluss den Winkel auf 80°", offen: "Prüfe zuletzt auch den Winkel 80°." },
      { groesse: "d", mindest: 300, beschreibung: "Verlängere Arm 1 auf etwa 320 nm", zuWenig: "Verlängere Arm 1 auf etwa 320 nm und vergleiche mit 0 nm." },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du siehst?",
      optionen: [
        "Je größer der Winkel, desto kleiner ist der gemeinsame Anteil beider Schwingungen.",
        "Je größer der Winkel, desto mehr Photonen schlucken die Filter, und das allein zählt.",
        "Je größer der Winkel, desto stärker ändern die Filter die Wellenlänge in den Armen.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Die Sichtbarkeit setzt den Unterschied ins Verhältnis zur Summe. Weniger Klicks allein ändern sie nicht.",
        "Ein Filter ändert die Farbe des Lichts nicht.",
      ],
      erklaerung: "Je größer der Winkel, desto mehr verrät die Polarisation über den Weg. Nur der gemeinsame Anteil beider Schwingungen kann sich verstärken oder auslöschen.",
    },
  },
  tipps: DREI_TIPPS(
    "Vergleiche bei jedem Winkel den Unterschied zwischen beiden Zählerständen mit ihrer Summe.",
    "Berechne für jeden Winkel die Sichtbarkeit $V$ wie im Messauftrag.",
    "Beispiel: $900$ und $300$ Klicks ergeben $V = \\frac{600}{1200} = 0{,}50$.",
  ),
  fragen: { nachher: "Berechne $V$ bei $30^{\\circ}$ und $80^{\\circ}$ und vergleiche mit deinem Wert bei $60^{\\circ}$. Der Aufbau erreicht nur rund 90 % des idealen Werts. Welche Winkelfunktion passt dann zu deinen drei Werten?" },
  verstaendnis: {
    frage: "Bei welchem Winkel verraten die Filter nichts über den Weg?",
    optionen: ["Bei $0^{\\circ}$.", "Bei $45^{\\circ}$.", "Bei $90^{\\circ}$."],
    richtig: 0,
    erklaerung: "Überlege, wann beide Arme nach den Filtern genau gleich schwingen.",
  },
  kriterien: "Liefert die Beobachtung für $V = \\cos(\\theta)$. Fehlvorstellung „weniger Licht heißt schwächeres Muster“.",
  musterloesung: { zustand: { theta: 80, d: 320 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_SICHT: ErklaerLevel = {
  art: "erklaeren",
  id: "mz-e6-sicht",
  zusatz: true,
  titel: "Halbes Wissen, halbes Muster",
  lernziel: "Du erklärst, wie die Sichtbarkeit vom Winkel der Markierung abhängt (eA).",
  anknuepfung: "Mit wachsendem Winkel wird das Muster schwächer. Welches Gesetz steckt dahinter?",
  bloecke: [
    { typ: "text", text: "Bei einem Winkel $\\theta$ ist der Weg nur **teilweise** zu erkennen. Von der Schwingung aus Arm 2 zeigt der Anteil $\\cos(\\theta)$ in die Richtung von Arm 1. Nur dieser Anteil kann sich mit Arm 1 verstärken oder auslöschen, deshalb schwankt die Zählrate nur um diesen Bruchteil." },
    { typ: "bild", bild: "mz-sicht", unterschrift: "Verändere den Winkel und beobachte Hoch- und Tiefpunkt." },
    { typ: "formel", tex: "V = \\cos(\\theta)", text: "$\\theta$ ist der Winkel zwischen den Richtungen beider Armfilter, $V = \\frac{N_{max} - N_{min}}{N_{max} + N_{min}}$ die Sichtbarkeit." },
    { typ: "text", text: "$\\theta = 0^{\\circ}$: kein Wissen, volles Muster. $\\theta = 90^{\\circ}$: volles Wissen, kein Muster. Die **Unterscheidbarkeit** der Wege ist $D = \\sin(\\theta)$. Ein echter Aufbau ist nicht ganz justiert, sein $V$ liegt etwas unter $\\cos(\\theta)$." },
    { typ: "merke", text: "Unterscheiden sich die Wege nur teilweise, gibt es ein schwächeres Muster. Mit gleich hellen Armen und idealer Justierung gilt $V = \\cos(\\theta)$ und $V^{2} + D^{2} = 1$: Je mehr Weginformation $D$, desto weniger Sichtbarkeit $V$." },
  ],
  fragen: [{
    frage: "Du willst ein Muster mit $V = 0{,}87$. Unter welchem Winkel stehen die Armfilter ungefähr?",
    optionen: ["$30^{\\circ}$", "$60^{\\circ}$", "$87^{\\circ}$"],
    richtig: 0,
    erklaerung: "Stelle die Formel nach dem Winkel um: Welcher Winkel hat diesen Kosinuswert?",
  }],
};

export const MACHZEHNDER_LEVEL: KursLevel[] = [L_ZWEI, L_EINZELN, L_ZUFALL, L_MESSEN, L_SPERRE, L_MARKEN, L_RADIERER, L_SPAET, L_HALB, L_WINKEL];

export const KURS: KursDef = {
  beschreibung: "Mach-Zehnder-Interferometer mit einzelnen Photonen: zwei Wege, zwei Detektoren, Weginformation und Quantenradierer.",
  leitfrage: "Welchen Weg nimmt ein Photon?",
  antwort: "Solange der Aufbau keine Information über den Weg liefert, kann man dem Photon keinen Weg zuschreiben: Die Zeiger beider Wege werden addiert und legen die Wahrscheinlichkeit für einen Klick an D1 oder D2 fest. Dabei wirken auch räumlich getrennte Arme gemeinsam (Nichtlokalität). Macht der Aufbau den Weg unterscheidbar, addieren sich nur die Wahrscheinlichkeiten, und das Muster verschwindet. Jeder einzelne Klick bleibt zufällig.",
  kapitel: [
    {
      id: "mz-k1-zwei", titel: "Zwei Wege, zwei Ausgänge", niveau: "eA",
      lernziel: "Du erklärst mit Zeigern, wie sich Licht zwischen zwei Ausgängen verteilt.",
      frage: "Was macht Licht, wenn es zwei Wege und zwei Ausgänge hat?",
      fazit: "Je nach Weglänge verschiebt sich die Leistung zwischen D1 und D2. Offen ist, was mit einzelnen Photonen passiert.",
      level: [L_ZWEI, E_ZEIGER],
    },
    {
      id: "mz-k2-einzeln", titel: "Ein Photon nach dem anderen", niveau: "eA",
      lernziel: "Du deutest Klicks mit Wahrscheinlichkeiten und misst damit eine Wellenlänge.",
      frage: "Was passiert, wenn immer nur ein Photon unterwegs ist?",
      fazit: "Jeder Klick ist zufällig, die Wahrscheinlichkeit folgt den Zeigern beider Wege. Offen ist, was geschieht, wenn man den Weg erfahren kann.",
      level: [L_EINZELN, L_ZUFALL, E_WAHRSCHEINLICH, L_MESSEN],
    },
    {
      id: "mz-k3-weg", titel: "Kennt man den Weg?", niveau: "eA",
      lernziel: "Du erklärst, wie Weginformation die Interferenz aufhebt und ein Radierer sie zurückbringt.",
      frage: "Was ändert sich, wenn man den Weg erfahren kann?",
      fazit: "Unterscheidbare Wege zerstören das Muster, ein Radierer macht es in einer Teilmenge der Klicks wieder sichtbar. Ein einzelnes Photon hat ohne Weginformation keinen Weg.",
      level: [L_SPERRE, L_MARKEN, E_WEG, L_RADIERER, E_RADIERER],
    },
    {
      id: "mz-k4-spaet", titel: "Spät entscheiden, halb wissen", niveau: "eA",
      lernziel: "Du beurteilst die späte Entscheidung und bestimmst die Sichtbarkeit bei teilweiser Weginformation.",
      frage: "Muss sich ein Photon am ersten Strahlteiler festlegen, und was gilt bei halber Weginformation?",
      fazit: "Es zählt der Aufbau, den das Photon am Ausgang antrifft, ohne Wirkung in die Vergangenheit. Halbe Weginformation gibt ein schwächeres Muster.",
      level: [L_SPAET, E_SPAET, L_HALB, L_WINKEL, E_SICHT],
    },
  ],
};
