// Kurs „Kraft auf Ströme“ (Jahrgang 12): Leiterschaukel und Stromwaage. Leitfrage: Wie misst man, wie stark ein Magnet ist?
// Reine Daten, ohne Grafik. Kapitel 1 bis 3 für alle, Kapitel 4 (eA) führt zur Lorentzkraft auf einzelne Elektronen.
import type { KursDef, KursLevel, ErklaerLevel } from "../kern/kurs";

const FEST_SCHAUKEL = ["versuch", "magnet", "ablesen", "lupe", "lauf"];
const FEST_WAAGE = ["versuch", "magnet", "stromUm", "magnetUm", "ablesen", "lupe", "lauf"];

const L_ANZIEHEN: KursLevel = {
  id: "strom-1-anziehen",
  titel: "Zieht der Magnet den Draht an?",
  sim: "stromwaage",
  lernziel: "Du erkennst, dass die Kraft auf einen stromdurchflossenen Leiter quer zum Strom und quer zum Magnetfeld wirkt und nicht zu einem Pol hin (gA).",
  anknuepfung: "Magnetstärke lässt sich nicht sehen. Vielleicht verrät sie ein Draht, den du in den Magneten hängst.",
  aufgabe: "Ein Kupferstab hängt zwischen den Polen eines Hufeisenmagneten. Ohne Strom passiert nichts. Sag zuerst voraus, was mit Strom geschieht. Stelle dann mindestens $3\\,\\mathsf{A}$ ein und begründe.",
  ablauf: {
    vermuten: "Ein Kupferstab hängt zwischen den Polen eines Hufeisenmagneten. Ohne Strom passiert nichts.",
    tun: [{ titel: "Strom an", text: "Stelle mindestens $3\\,\\mathsf{A}$ ein und beobachte den Stab.", regler: ["I"] }],
  },
  setup: { start: { versuch: 0, I: 0 }, gesperrt: [...FEST_SCHAUKEL, "stromUm", "magnetUm"], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was tut der Stab, wenn Strom durch ihn fließt?",
      optionen: [
        "Er wird zu einem Pol gezogen, nach oben oder unten.",
        "Er schwingt quer, in den Magneten oder aus ihm heraus.",
        "Er bleibt ruhig, denn Kupfer ist nicht magnetisch.",
      ],
      richtig: 1,
    },
    versuch: [{ groesse: "I", mindest: 2.9, beschreibung: "Stelle mindestens 3 A ein" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Strom macht den Stab zum Magneten, und der Nordpol zieht ihn zu sich.",
        "Auf den Strom im Feld wirkt eine Kraft quer zum Strom und zum Feld.",
        "Der Stab lädt sich auf, und der Magnet stößt diese Ladung von sich ab.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Dann müsste sich der Stab auf einen Pol zubewegen. Wo liegen die Pole, und wohin schwingt er?",
        null,
        "Durch den Stab fließt Strom, aber er ist als Ganzes nicht geladen: Es fließen gleich viele Elektronen hinein wie heraus.",
      ],
      erklaerung: "Der Stab bewegt sich nicht zu den Polen oben oder unten, sondern seitlich. Ohne Strom wirkt keine Kraft, denn Kupfer ist nicht magnetisch.",
    },
  },
  tipps: [
    "Schau, wo Nordpol und Südpol liegen und wohin sich der Stab bewegt.",
    "Die Pole liegen über und unter dem Stab. Bewegt er sich auf sie zu?",
    "Ohne Strom hängt der Stab still. Erst der Strom im Feld bewirkt eine Kraft, und sie zeigt zur Seite.",
  ],
  verstaendnis: {
    frage: "Du schaltest den Strom ab, der Magnet bleibt stehen. Was passiert mit dem Stab?",
    optionen: ["Er bleibt ausgelenkt, weil der Magnet ihn festhält.", "Er schwingt zurück in die Ruhelage, weil die Kraft verschwindet.", "Er wird zum Nordpol gezogen, weil nur der Strom ihn davon abhielt."],
    richtig: 1,
    erklaerung: "Die Kraft gibt es nur, solange Strom im Magnetfeld fließt. Ohne Strom wirken nur noch Gewichtskraft und Aufhängung.",
  },
  kriterien: "Fehlvorstellung „Der Magnet zieht den Draht an“. Die Kraft steht senkrecht auf Stromrichtung und Feld.",
  musterloesung: { zustand: { I: 3 }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const E_FINGER: ErklaerLevel = {
  art: "erklaeren",
  id: "strom-2-finger",
  titel: "Drei Richtungen: die Drei-Finger-Regel",
  lernziel: "Du bestimmst mit der Drei-Finger-Regel die Richtung der Kraft auf einen Leiter im Magnetfeld (gA).",
  anknuepfung: "Der Stab weicht quer aus. In welche Richtung genau, lässt sich vorhersagen.",
  bloecke: [
    { typ: "text", text: "Ein Magnet hat ein **Magnetfeld**. Seine Feldlinien laufen außen vom Nordpol zum Südpol. Das Formelzeichen für das Feld ist $B$." },
    { typ: "bild", bild: "stromwaage-feld", unterschrift: "Zwischen den Polen ist das Feld fast überall gleich gerichtet." },
    { typ: "text", text: "Mit der **rechten Hand** findest du die Kraft: Der Daumen zeigt die Stromrichtung (vom Pluspol zum Minuspol), der Zeigefinger das Feld. Der Mittelfinger zeigt dann die Kraft." },
    { typ: "bild", bild: "stromwaage-finger" },
    { typ: "merke", text: "Die Kraft auf einen Leiter steht senkrecht auf der Stromrichtung und senkrecht auf dem Magnetfeld. Rechte Hand: Daumen Strom, Zeigefinger Feld, Mittelfinger Kraft." },
  ],
  fragen: [{
    frage: "Der Strom fließt nach rechts, das Feld zeigt von dir weg. Wohin zeigt die Kraft?",
    optionen: ["nach oben", "nach unten", "zu dir hin"],
    richtig: 0,
    erklaerung: "Halte Daumen nach rechts und Zeigefinger von dir weg, dann zeigt der Mittelfinger in eine der beiden übrigen Richtungen. Die Kraft kann nie parallel zum Feld stehen.",
  }, {
    frage: "Du blickst von vorn auf die Schaukel. Der Rücken des Magneten ist links, die Öffnung rechts. Der Strom kommt auf dich zu, das Feld zeigt nach oben. Wohin schwingt der Stab?",
    optionen: ["nach links, in den Magneten hinein", "nach rechts, aus dem Magneten heraus", "nach oben, zum oberen Pol hin"],
    richtig: 0,
    erklaerung: "Halte den Daumen zu dir und den Zeigefinger nach oben, dann lies den Mittelfinger ab. Die Kraft steht immer quer zum Feld.",
  }],
};

const L_UMPOLEN: KursLevel = {
  id: "strom-3-umpolen",
  titel: "Vorhersage: Strom und Magnet umpolen",
  sim: "stromwaage",
  lernziel: "Du sagst die Richtung der Kraft vorher, wenn Strom und Feld umgekehrt werden (gA).",
  anknuepfung: "Mit der Regel kennst du die Richtung für einen Aufbau. Was ändert sich beim Umpolen?",
  aufgabe: "Der Stab ist aus dem Magneten herausgeschwungen. Du polst nun beides um: den Strom und den Magneten. Sag vorher, was der Stab dann tut. Probiere es aus und begründe.",
  ablauf: {
    vermuten: "Durch den Stab fließt Strom, und er ist aus dem Magneten herausgeschwungen.",
    tun: [{ titel: "Umpolen", text: "Pole beides um, den Strom und den Magneten. Beobachte den Stab.", regler: ["stromUm", "magnetUm"] }],
  },
  setup: { start: { versuch: 0, I: 3 }, gesperrt: [...FEST_SCHAUKEL, "I"], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Strom umgepolt und Magnet gewendet: Wie ist der Stab ausgelenkt?",
      optionen: ["wieder aus dem Magneten heraus", "diesmal in den Magneten hinein", "gar nicht mehr, er hängt gerade"],
      richtig: 0,
    },
    versuch: [
      { groesse: "stromUm", ist: true, beschreibung: "Pole den Strom um" },
      { groesse: "magnetUm", ist: true, beschreibung: "Wende den Magneten" },
    ],
    begruendung: {
      frage: "Wie erklärst du das Ergebnis?",
      optionen: [
        "Jedes Umpolen dreht die Kraft um, zweimal Umdrehen ergibt die alte Richtung.",
        "Nur das Feld bestimmt die Richtung, der Strom bestimmt nur die Größe.",
        "Strom und Feld wirken gegeneinander, deshalb wird die Kraft zu null.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Pole nur den Strom um und sieh nach, ob sich die Richtung der Auslenkung ändert.",
        "Sieh dir den Stab an, wenn beides umgepolt ist: Hängt er gerade?",
      ],
      erklaerung: "Probiere die Schalter einzeln aus: Jeder dreht die Richtung der Kraft um.",
    },
  },
  tipps: [
    "Lege zuerst nur einen Schalter um und beobachte den Stab. Dann den zweiten.",
    "Die Drei-Finger-Regel sagt: Drehst du einen der Finger um, dreht sich auch der Mittelfinger.",
    "Stromrichtung umkehren dreht die Kraft um. Feld umkehren dreht sie ebenfalls um. Was macht beides zusammen?",
  ],
  verstaendnis: {
    frage: "Die Schaukel soll in den Magneten hineinschwingen. Ausgangslage: Sie schwingt heraus. Was genügt?",
    optionen: ["Nur eines: Strom umpolen oder Magnet wenden.", "Beides: Strom umpolen und Magnet wenden.", "Keines: Dafür muss der Strom größer werden."],
    richtig: 0,
    erklaerung: "Ein einziges Umkehren dreht die Kraft um. Ein größerer Strom ändert nur die Größe.",
  },
  kriterien: "Zweimaliges Umkehren hebt sich in der Richtung auf.",
  musterloesung: { zustand: { stromUm: true, magnetUm: true }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const L_STROM: KursLevel = {
  id: "strom-4-strom",
  titel: "Messreihe: Kraft und Stromstärke",
  sim: "stromwaage",
  lernziel: "Du untersuchst, wie die Kraft von der Stromstärke abhängt, und hältst die anderen Größen fest (gA).",
  anknuepfung: "Die Richtung kennst du. Aber wie groß ist die Kraft? Dafür brauchst du ein Messgerät.",
  aufgabe: "Die **Stromwaage**: Ein Leiterrahmen hängt am Kraftsensor, seine untere Seite liegt quer im Magnetfeld. Miss die Kraft bei mindestens vier Stromstärken, ohne sonst etwas zu ändern. Sieh dir die Punkte im Diagramm an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss die Kraft bei mindestens vier Stromstärken mit „Messwert übernehmen“. Ändere sonst nichts. Sieh dir dann die Punkte im Diagramm an.", regler: ["I"], bild: "sw-sensor" }],
  },
  setup: { start: { versuch: 1, I: 1, l: 0.04, winkel: 90 }, gesperrt: [...FEST_WAAGE, "l", "winkel"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-I"], ergebnisVerbergen: true },
  anzeigen: ["sw-sensor"],
  ziel: { typ: "kontrollreihe", spalte: "I", von: 0.45, bis: 5.05, n: 4, konstant: ["l", "winkel"], beschreibung: "Vier verschiedene Stromstärken messen" },
  tipps: [
    "Verändere nur eine Größe, alle anderen sind schon fest.",
    "Stelle eine Stromstärke ein, dann „Messwert übernehmen“. Wiederhole das bei anderen Stromstärken.",
    "Zum Beispiel $1\\,\\mathsf{A}$, $2\\,\\mathsf{A}$, $3\\,\\mathsf{A}$, $4\\,\\mathsf{A}$. Liegen die Punkte auf einer Geraden durch den Ursprung?",
  ],
  verstaendnis: {
    frage: "Was folgt aus einer Ursprungsgeraden im $F$-$I$-Diagramm?",
    optionen: ["$F$ ist proportional zu $I$.", "$F$ ist proportional zu $I^{2}$.", "$F$ ist unabhängig von $I$."],
    richtig: 0,
    erklaerung: "Eine Gerade durch den Ursprung bedeutet: doppelte Stromstärke, doppelte Kraft.",
  },
  kriterien: "Proportionalität $F \\sim I$, nur eine Größe variiert.",
  musterloesung: { messreihe: [{ I: 1 }, { I: 2 }, { I: 3 }, { I: 4 }] },
};

const L_LAENGE: KursLevel = {
  id: "strom-5-laenge",
  titel: "Messreihe: Kraft und Leiterlänge",
  sim: "stromwaage",
  lernziel: "Du untersuchst, wie die Kraft von der Länge des Leiters im Feld abhängt (gA).",
  anknuepfung: "Doppelter Strom, doppelte Kraft. Kommt es auch darauf an, wie viel Draht im Feld liegt?",
  aufgabe: "Vier Leiterrahmen stehen bereit, verschieden breit. Halte den Strom fest und miss die Kraft mit allen vier Rahmen.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Halte den Strom fest. Miss die Kraft mit allen vier Rahmen und tippe jedes Mal auf „Messwert übernehmen“.", regler: ["l", "I"], bild: "sw-sensor" }],
  },
  setup: { start: { versuch: 1, I: 3, l: 0.02, winkel: 90 }, gesperrt: [...FEST_WAAGE, "winkel"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-l"], ergebnisVerbergen: true },
  anzeigen: ["sw-sensor"],
  ziel: { typ: "kontrollreihe", spalte: "l", von: 0.015, bis: 0.085, n: 4, konstant: ["I", "winkel"], beschreibung: "Alle vier Rahmenbreiten bei gleichem Strom messen" },
  tipps: [
    "Die Stromstärke soll bei allen Messungen gleich bleiben.",
    "Wähle nacheinander $2$, $4$, $6$ und $8\\,\\mathsf{cm}$ und übernimm jedes Mal den Messwert.",
    "Vergleiche die Kraft bei $2\\,\\mathsf{cm}$ und $8\\,\\mathsf{cm}$ Breite: Wievielmal so groß ist sie?",
  ],
  verstaendnis: {
    frage: "Du verdoppelst den Strom und halbierst die Rahmenbreite. Was macht die Kraft?",
    optionen: ["Sie bleibt gleich groß.", "Sie wird doppelt so groß.", "Sie wird viermal so groß."],
    richtig: 0,
    erklaerung: "$F$ ist proportional zu $I$ und zu $l$, also zum Produkt $I \\cdot l$. Dieses bleibt hier gleich.",
  },
  kriterien: "$F \\sim l$. Die seitlichen Teile des Rahmens tragen nicht bei, ihre Kräfte heben sich auf.",
  musterloesung: { messreihe: [{ l: 0.02 }, { l: 0.04 }, { l: 0.06 }, { l: 0.08 }] },
};

const E_FLUSSDICHTE: ErklaerLevel = {
  art: "erklaeren",
  id: "strom-6-flussdichte",
  titel: "Ein Maß für den Magneten: die Flussdichte",
  lernziel: "Du erklärst die magnetische Flussdichte als $B = \\frac{F}{I \\cdot l}$ und gibst ihre Einheit an (gA).",
  anknuepfung: "Die Kraft ist proportional zu $I$ und zu $l$. Also steckt in $\\frac{F}{I \\cdot l}$ etwas, das nur vom Magneten abhängt.",
  bloecke: [
    { typ: "text", text: "Aus $F \\sim I$ und $F \\sim l$ folgt $F \\sim I \\cdot l$. Ist der Quotient $\\frac{F}{I \\cdot l}$ beim selben Magneten immer gleich? Rechne zwei Zeilen selbst nach." },
    { typ: "bild", bild: "stromwaage-zwei-magnete", unterschrift: "Messwerte mit Magnet A aus deinen Messreihen und mit einem schwächeren Magneten C. Kleine Abweichungen kommen vom Sensor." },
    { typ: "merke", text: "Die **magnetische Flussdichte** $B = \\frac{F}{I \\cdot l}$ beschreibt, wie stark das Magnetfeld ist (Leiter quer zum Feld). Einheit: $1\\,\\mathsf{T} = 1\\,\\frac{\\mathsf{N}}{\\mathsf{A} \\cdot \\mathsf{m}}$ (Tesla). Dabei ist $F$ die Kraft, $I$ die Stromstärke und $l$ die Länge des Leiterstücks im Feld. Es gilt $1\\,\\frac{\\mathsf{mN}}{\\mathsf{A} \\cdot \\mathsf{m}} = 1\\,\\mathsf{mT}$." },
    { typ: "text", text: "Beim elektrischen Feld gilt $E = \\frac{F}{q}$: Kraft je Probeladung. Beim Magnetfeld tastest du mit einem Leiterstück quer zum Feld. Beide Quotienten hängen nicht von der Probe ab, sie beschreiben nur das Feld." },
    { typ: "text", text: "Vergiss die Umrechnung nicht: $5\\,\\mathsf{cm}$ sind $0{,}05\\,\\mathsf{m}$, $12\\,\\mathsf{mN}$ sind $0{,}012\\,\\mathsf{N}$, $1\\,\\mathsf{T}$ sind $1000\\,\\mathsf{mT}$." },
  ],
  fragen: [{
    frage: "Bei $I = 3\\,\\mathsf{A}$ und $l = 5\\,\\mathsf{cm}$ wirken $9\\,\\mathsf{mN}$. Wie groß ist $B$?",
    optionen: ["$60\\,\\mathsf{mT}$", "$0{,}6\\,\\mathsf{mT}$", "$1{,}35\\,\\mathsf{mT}$"],
    richtig: 0,
    erklaerung: "Rechne in Newton und Meter um und teile die Kraft durch das Produkt aus Strom und Länge. Wer malnimmt oder Zentimeter lässt, kommt nicht auf den Wert.",
  }, {
    frage: "Was spielt in $B = \\frac{F}{I \\cdot l}$ die Rolle der Probeladung $q$ aus $E = \\frac{F}{q}$?",
    optionen: ["das Produkt $I \\cdot l$ des Probeleiters", "die Kraft $F$ auf den Leiter", "die Flussdichte $B$ des Magneten"],
    richtig: 0,
    erklaerung: "Die Probe ist das, womit man das Feld abtastet. Die Kraft ist ihre Wirkung, $B$ ist die gesuchte Feldgröße.",
  }],
};

const L_WINKEL: KursLevel = {
  id: "strom-7-winkel",
  titel: "Vorhersage: Leiter schräg zum Feld",
  sim: "stromwaage",
  lernziel: "Du erkennst, dass nur der Anteil des Feldes quer zum Leiter wirkt (gA).",
  anknuepfung: "Bisher stand der Leiter quer zum Feld. Jetzt drehst du den Magneten.",
  aufgabe: "Der Sensor zeigt die Kraft bei $\\theta = 90^{\\circ}$. Du drehst den Magneten, sodass der Winkel zwischen Leiter und Feld nur noch $30^{\\circ}$ ist. Sag die Kraft voraus, probiere es und begründe.",
  ablauf: {
    vermuten: "Der Sensor zeigt die Kraft bei $\\theta = 90^{\\circ}$ zwischen Leiter und Feld. Gleich drehst du den Magneten auf $30^{\\circ}$.",
    tun: [{ titel: "Drehen", text: "Drehe den Magneten auf $\\theta = 30^{\\circ}$ und lies die Kraft am Sensor ab.", regler: ["winkel"], bild: "sw-sensor" }],
  },
  setup: { start: { versuch: 1, I: 4, l: 0.08, winkel: 90 }, gesperrt: [...FEST_WAAGE, "I", "l"], schema: false, werkzeuge: [] },
  anzeigen: ["sw-sensor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie groß ist die Kraft bei $30^{\\circ}$, verglichen mit $90^{\\circ}$?",
      optionen: ["etwa halb so groß", "etwa ein Drittel so groß", "etwa $0{,}9$-mal so groß", "genauso groß wie vorher"],
      richtig: 0,
    },
    versuch: [{ groesse: "winkel", wert: 30, tol: 1, beschreibung: "Stelle den Winkel auf 30°" }],
    begruendung: {
      frage: "Warum?",
      optionen: [
        "Nur der Teil des Feldes quer zum Leiter wirkt, bei $30^{\\circ}$ ist das die Hälfte.",
        "Die Kraft sinkt gleichmäßig mit dem Winkel, $30^{\\circ}$ ist ein Drittel von $90^{\\circ}$.",
        "Nur der Teil des Feldes längs zum Leiter wirkt, bei $30^{\\circ}$ ist das fast alles.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Vergleiche deinen Sensorwert bei $30^{\\circ}$ mit dem Wert bei $90^{\\circ}$: Ist er wirklich ein Drittel?",
        "Drehe auf $0^{\\circ}$: Dann liegt das Feld ganz längs zum Leiter. Was zeigt der Sensor?",
      ],
      erklaerung: "Stelle nacheinander $0^{\\circ}$, $30^{\\circ}$ und $90^{\\circ}$ ein und vergleiche die Kräfte.",
    },
  },
  tipps: [
    "Lies den Sensor bei $90^{\\circ}$ ab, bevor du drehst.",
    "Welcher Teil des Feldes steht noch quer zum Draht? Zeichne ein rechtwinkliges Dreieck mit dem Feldpfeil als längster Seite.",
    "Vergleiche den neuen Wert mit dem alten: Teile die Kraft bei $30^{\\circ}$ durch die Kraft bei $90^{\\circ}$.",
  ],
  verstaendnis: {
    frage: "Bei welchem Winkel ist die Kraft null?",
    optionen: ["bei $0^{\\circ}$", "bei $45^{\\circ}$", "bei $90^{\\circ}$"],
    richtig: 0,
    erklaerung: "Liegt der Leiter längs zum Feld, gibt es keinen Anteil quer zu ihm.",
  },
  kriterien: "Typischer Fehler: linearer Zusammenhang mit dem Winkel. Richtig ist $F \\sim \\sin(\\theta)$.",
  musterloesung: { zustand: { winkel: 30 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_SINUS: ErklaerLevel = {
  art: "erklaeren",
  id: "strom-8-sinus",
  titel: "Die Formel mit dem Winkel",
  lernziel: "Du nutzt $F = I \\cdot l \\cdot B \\cdot \\sin(\\theta)$ (gA).",
  anknuepfung: "Bei schrägem Leiter zählt nur ein Teil des Feldes. Welcher, zeigt die Zerlegung.",
  bloecke: [
    { typ: "bild", bild: "stromwaage-zerlegung", unterschrift: "Ziehe am Winkel: Der rote Anteil steht quer zum Leiter." },
    { typ: "text", text: "Man zerlegt $B$ in zwei Anteile. Der Anteil längs zum Leiter wirkt nicht. Der Anteil quer zum Leiter ist $B \\cdot \\sin(\\theta)$ und gibt die Kraft." },
    { typ: "formel", tex: "F = I \\cdot l \\cdot B \\cdot \\sin(\\theta)", text: "$\\theta$ ist der Winkel zwischen Leiter und Magnetfeld." },
    { typ: "merke", text: "Die Kraft auf einen Leiter im Magnetfeld ist $F = I \\cdot l \\cdot B \\cdot \\sin(\\theta)$. Dabei ist $I$ die Stromstärke, $l$ die Länge des Leiterstücks im Feld, $B$ die Flussdichte und $\\theta$ der Winkel zwischen Leiter und Feld. Die Kraft ist am größten bei $90^{\\circ}$ und null bei $0^{\\circ}$." },
  ],
  fragen: [{
    frage: "Bei $90^{\\circ}$ wirken $20\\,\\mathsf{mN}$. Wie groß ist die Kraft bei $30^{\\circ}$?",
    optionen: ["$10\\,\\mathsf{mN}$", "$17\\,\\mathsf{mN}$", "$6{,}7\\,\\mathsf{mN}$"],
    richtig: 0,
    erklaerung: "Multipliziere mit dem Sinus des Winkels. Der Kosinus oder ein Anteil am Winkel passen nicht.",
  }, {
    frage: "$I = 2\\,\\mathsf{A}$, $l = 4\\,\\mathsf{cm}$, $B = 80\\,\\mathsf{mT}$, $\\theta = 60^{\\circ}$. Wie groß ist die Kraft?",
    optionen: ["$5{,}5\\,\\mathsf{mN}$", "$3{,}2\\,\\mathsf{mN}$", "$4{,}3\\,\\mathsf{mN}$"],
    richtig: 0,
    erklaerung: "Rechne in Meter und Tesla um und nimm den Sinus des Winkels. Der Kosinus gibt den Anteil längs zum Leiter, und die Kraft wächst nicht gleichmäßig mit dem Winkel.",
  }],
};

const L_MESSEN: KursLevel = {
  id: "strom-9-messauftrag",
  titel: "Messauftrag: Wie stark ist Magnet X?",
  sim: "stromwaage",
  messauftrag: true,
  lernziel: "Du bestimmst die Flussdichte eines unbekannten Magneten aus einer Messreihe (gA).",
  anknuepfung: "Jetzt hast du alles, was man braucht. Die Frage vom Anfang: Wie stark ist dieser Magnet?",
  aufgabe: "Unter dem Rahmen steht jetzt **Magnet X**. Bestimme seine Flussdichte $B$. Du entscheidest, was du veränderst. Lies die Kraft selbst am Sensor ab und trag jeden Wert sofort ein, bevor du weiterstellst. Werte mindestens vier Messwerte aus.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Tippe auf „Messwert übernehmen“, lies die Kraft am Sensor ab und trag sie ein, bevor du weiterstellst. Nimm mindestens vier Messwerte.", regler: ["I", "l", "winkel"], bild: "sw-sensor" }],
    auswerten: "Bestimme aus deiner Messung die Flussdichte $B$ von Magnet X. Gib sie in $\\mathsf{mT}$ ein.",
  },
  messplan: [
    {
      frage: "Du willst $B$ aus einer Messreihe bestimmen. Welcher Plan taugt?",
      optionen: ["Eine Größe ($I$ oder $l$) verändern, alles andere festhalten", "$I$ und $l$ zugleich verändern und $F$ gegen $I$ auftragen", "Nur den Winkel verändern und $F$ gegen $\\theta$ als Gerade auftragen"],
      richtig: 0,
      erklaerung: "Eine Ursprungsgerade entsteht nur, wenn sich genau eine Größe ändert, zu der $F$ proportional ist.",
    },
    {
      frage: "Welchen Winkel zwischen Leiter und Feld stellst du ein?",
      optionen: ["$90^{\\circ}$", "$45^{\\circ}$", "$0^{\\circ}$"],
      richtig: 0,
      erklaerung: "Bei kleinem Winkel ist die Kraft klein oder null. Je größer die Kraft, desto weniger stört die Auflösung des Sensors.",
    },
    {
      frage: "Wie kommst du von der Steigung deiner Geraden zu $B$?",
      optionen: ["Ich teile sie durch die festgehaltene Größe.", "Ich nehme sie mit der festgehaltenen Größe mal.", "Gar nicht, die Steigung ist schon $B$."],
      richtig: 0,
      erklaerung: "Die Steigung ist die Kraft je Ampere oder je Meter. Sieh in $F = I \\cdot l \\cdot B$ nach, was dann noch neben $B$ steht.",
    },
  ],
  setup: { start: { versuch: 1, magnet: 2, I: 1, l: 0.04, winkel: 90, ablesen: 1 }, gesperrt: [...FEST_WAAGE], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-I", "F-l"], ergebnisVerbergen: true },
  anzeigen: ["sw-sensor"],
  ziel: { typ: "ergebnis", groesse: "B", wert: 0.053, relTol: 0.04, einheit: "T", anzeige: { einheit: "mT", faktor: 1000 }, auswertung: "F-I", mindest: 4 },
  tipps: [
    "Überlege, aus welcher Formel man $B$ gewinnt und welche Größen du dazu messen musst.",
    "Trage $F$ gegen $I$ auf, dann ist die Steigung $\\frac{F}{I} = B \\cdot l$. Über $l$ aufgetragen ist sie $\\frac{F}{l} = B \\cdot I$.",
    "Teile die Steigung durch $l$ in Metern. Beispiel: Steigung $3{,}0\\,\\frac{\\mathsf{mN}}{\\mathsf{A}}$ und $l = 0{,}06\\,\\mathsf{m}$ ergeben $B = 50\\,\\mathsf{mT}$. Bei $F$ gegen $l$ teilst du durch $I$; $1\\,\\frac{\\mathsf{mN}}{\\mathsf{cm}}$ sind $0{,}1\\,\\frac{\\mathsf{N}}{\\mathsf{m}}$.",
  ],
  fragen: { nachher: "Der Sensor zeigt auf $0{,}1\\,\\mathsf{mN}$ an. Wie viel Prozent sind das bei deinem kleinsten und bei deinem größten Messwert?" },
  verstaendnis: {
    frage: "Der Sensor zeigt auf $0{,}1\\,\\mathsf{mN}$. Welche Messung hat die kleinste relative Unsicherheit?",
    optionen: ["kleiner Strom, schmaler Rahmen", "großer Strom, breiter Rahmen", "großer Strom, schmaler Rahmen"],
    richtig: 1,
    erklaerung: "Je größer die Kraft, desto kleiner ist der Fehler von $0{,}1\\,\\mathsf{mN}$ im Verhältnis zum Messwert.",
  },
  kriterien: "Unbekannter Magnet: $B = 53\\,\\mathsf{mT}$. Zwei Wege: Gerade $F$ über $I$ oder über $l$, Steigung durch $l$ bzw. $I$ teilen.",
  musterloesung: {
    messreihe: [1, 2, 3, 4, 5].map((I) => ({ I, l: 0.08 })),
    reihen: { "F-l": [0.02, 0.04, 0.06, 0.08].map((l) => ({ I: 4, l })) },
  },
};

const E_HALL: ErklaerLevel = {
  art: "erklaeren",
  id: "strom-10-vergleich",
  titel: "Wie misst man einen Magneten?",
  lernziel: "Du beschreibst, wie man mit der Stromwaage oder der Hall-Sonde eine Flussdichte bestimmt, und schätzt die Unsicherheit ein (gA).",
  anknuepfung: "Du hast einen Wert für Magnet X. Stimmt er? Dazu vergleicht man mit einem zweiten Verfahren.",
  bloecke: [
    { typ: "text", text: "Mit der **Stromwaage** misst du $F$, $I$ und $l$ und rechnest $B = \\frac{F}{I \\cdot l}$. Die Steigung einer Messreihe mittelt Ablesefehler heraus." },
    { typ: "bild", bild: "stromwaage-hall", unterschrift: "Das Teslameter misst Magnet X. Vergleiche mit deinem Wert: Wie viel Prozent liegen dazwischen?" },
    { typ: "text", text: "Ein **Teslameter** mit Hall-Sonde zeigt $B$ direkt an. Die Sonde muss quer zu den Feldlinien stehen, sonst zeigt sie zu wenig." },
    { typ: "merke", text: "Die Flussdichte eines Magneten bestimmt man mit der Stromwaage aus $B = \\frac{F}{I \\cdot l}$ (Leiter quer zum Feld). Eine Ursprungsgerade aus mehreren Messungen ist genauer als ein einzelner Wert." },
  ],
  fragen: [{
    frage: "Die Stromwaage zeigt bei vier Messungen leicht verschiedene $\\frac{F}{I \\cdot l}$. Was ist sinnvoll?",
    optionen: ["Nur den größten Wert nehmen.", "Aus der Steigung aller Punkte rechnen.", "Den ersten Wert nehmen, er ist der ehrlichste."],
    richtig: 1,
    erklaerung: "Zufällige Fehler gleichen sich über viele Messungen aus. Ein einzelner Wert, auch der erste oder größte, kann zufällig danebenliegen.",
  }, {
    frage: "An Magnet X zeigt das Teslameter $53\\,\\mathsf{mT}$, auf $1\\,\\mathsf{mT}$ unsicher. Eine Stromwaage ergibt $54\\,\\mathsf{mT}$, auf $2\\,\\mathsf{mT}$ unsicher. Passt das zusammen?",
    optionen: ["Ja, der Unterschied ist kleiner als die Unsicherheiten.", "Nein, zwei Verfahren müssen genau denselben Wert liefern.", "Nein, denn die Waage muss dann falsch aufgebaut sein."],
    richtig: 0,
    erklaerung: "Jede Messung ist unsicher. Zwei Ergebnisse vertragen sich, wenn sich ihre Bereiche überschneiden.",
  }],
};

const L_FEHLER: KursLevel = {
  id: "strom-11-fehlersuche",
  titel: "Fehlersuche: Die Waage zeigt nichts",
  sim: "stromwaage",
  zusatz: true,
  lernziel: "Du findest, warum trotz Strom keine Kraft wirkt (gA).",
  anknuepfung: "Am echten Versuch zeigt der Sensor manchmal null. Woran liegt das?",
  aufgabe: "Es fließen $4\\,\\mathsf{A}$, doch der Sensor zeigt fast nichts. Finde den Fehler, behebe ihn und nenne ihn. Am Ende sollen mindestens $20\\,\\mathsf{mN}$ angezeigt werden.",
  ablauf: {
    tun: [{ titel: "Fehler finden", text: "Es fließen $4\\,\\mathsf{A}$, doch der Sensor zeigt fast nichts. Finde den Fehler und behebe ihn. Am Ende sollen mindestens $20\\,\\mathsf{mN}$ angezeigt werden.", bild: "sw-sensor" }],
  },
  setup: { start: { versuch: 1, I: 4, l: 0.08, winkel: 0 }, gesperrt: [...FEST_WAAGE], schema: false, werkzeuge: [] },
  anzeigen: ["sw-sensor"],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [{ groesse: "F", mindest: 0.02, beschreibung: "Der Sensor soll mindestens 20 mN anzeigen" }],
    ursache: {
      frage: "Was war falsch?",
      optionen: [
        "Der Magnet war so gedreht, dass das Feld längs zum Leiter lief.",
        "Der Strom war zu klein, um eine messbare Kraft zu erzeugen.",
        "Der Rahmen war zu schmal, um eine messbare Kraft zu erzeugen.",
      ],
      richtig: 0,
      erklaerung: "Bei $\\theta = 0^{\\circ}$ wirkt keine Kraft, egal wie groß Strom und Rahmenbreite sind. $4\\,\\mathsf{A}$ und $8\\,\\mathsf{cm}$ reichen weit aus.",
    },
  },
  tipps: [
    "Ändere die Regler nacheinander und beobachte den Sensor.",
    "Strom und Rahmenbreite ändern nichts. Was bleibt?",
    "Sieh dir beim Kraftsensor den Blick von oben an: Wie liegt das Feld zum Leiter?",
  ],
  musterloesung: { zustand: { winkel: 90 }, ursache: 0 },
};

const E_LORENTZ: ErklaerLevel = {
  art: "erklaeren",
  id: "strom-12-lorentz",
  titel: "Von der Kraft auf den Draht zur Lorentzkraft",
  lernziel: "Du leitest aus $F = I \\cdot l \\cdot B$ die Lorentzkraft $F_{L} = e \\cdot v \\cdot B$ her (eA).",
  anknuepfung: "Im Draht bewegen sich nur Elektronen. Also wirkt die Kraft auf sie.",
  bloecke: [
    { typ: "bild", bild: "stromwaage-elektronen" },
    { typ: "text", text: "Im Leiterstück sitzen $N$ Elektronen mit der Ladung $e$ und der mittleren Geschwindigkeit $v$. In der Zeit $t = \\frac{l}{v}$ verlassen alle $N$ das Stück. Also ist $I = \\frac{N \\cdot e}{t} = \\frac{N \\cdot e \\cdot v}{l}$." },
    { typ: "text", text: "Damit ist $I \\cdot l = N \\cdot e \\cdot v$. Eingesetzt in $F = I \\cdot l \\cdot B$ folgt $F = N \\cdot e \\cdot v \\cdot B$. Die Kraft verteilt sich auf $N$ Elektronen." },
    { typ: "formel", tex: "F_{L} = e \\cdot v \\cdot B", text: "Lorentzkraft auf ein Elektron, das sich quer zum Feld bewegt." },
    { typ: "merke", text: "Auf eine Ladung $q$, die sich mit $v$ quer zum Magnetfeld $B$ bewegt, wirkt die Lorentzkraft $F_{L} = q \\cdot v \\cdot B$. Die Kraft auf den Draht ist die Summe dieser Kräfte. Richtung mit der rechten Hand: Der Daumen zeigt in Bewegungsrichtung positiver Ladung.\nFür Elektronen nimmst du die linke Hand, Daumen in Flugrichtung. Dasselbe liefert die rechte Hand mit dem Daumen entgegen der Flugrichtung." },
  ],
  fragen: [
    {
      frage: "Die Elektronen wandern mit $v = 0{,}4\\,\\mathsf{mm/s}$ bei $B = 0{,}1\\,\\mathsf{T}$. Wie groß ist die Kraft auf eines ($e = 1{,}6 \\cdot 10^{-19}\\,\\mathsf{C}$)?",
      optionen: ["$6{,}4 \\cdot 10^{-24}\\,\\mathsf{N}$", "$6{,}4 \\cdot 10^{-21}\\,\\mathsf{N}$", "$4 \\cdot 10^{-5}\\,\\mathsf{N}$"],
      richtig: 0,
      erklaerung: "Rechne zuerst $v$ in Meter je Sekunde um. Die Ladung $e$ darfst du nicht weglassen.",
    },
    {
      frage: "Ein Elektron fliegt nach rechts, das Magnetfeld zeigt von dir weg. Wohin zeigt die Lorentzkraft?",
      optionen: ["nach unten", "nach oben", "nach links"],
      richtig: 0,
      erklaerung: "Das Elektron ist negativ: Der Daumen zeigt entgegen seiner Bewegung. Die Kraft steht immer quer zu Bewegung und Feld.",
    },
  ],
};

const L_DICK: KursLevel = {
  id: "strom-13-dicker-draht",
  titel: "Vorhersage: Dickerer Draht",
  sim: "stromwaage",
  lernziel: "Du erklärst, warum die Kraft bei gleichem Strom nicht vom Querschnitt abhängt (eA).",
  anknuepfung: "Jedes Elektron spürt $e \\cdot v \\cdot B$. Ein dickerer Draht hat mehr Elektronen.",
  aufgabe: "Bei $I = 4\\,\\mathsf{A}$ hat der Draht $1\\,\\mathsf{mm}^{2}$ Querschnitt. Du nimmst einen mit $2\\,\\mathsf{mm}^{2}$, der Strom bleibt gleich. Sag die Kraft voraus, probiere es und begründe.",
  ablauf: {
    vermuten: "Bei $I = 4\\,\\mathsf{A}$ hat der Draht $1\\,\\mathsf{mm}^{2}$ Querschnitt. Du nimmst einen mit $2\\,\\mathsf{mm}^{2}$, der Strom bleibt gleich.",
    tun: [{ titel: "Tauschen", text: "Lies die Kraft ab. Nimm dann den Draht mit $2\\,\\mathsf{mm}^{2}$ und lies wieder ab.", regler: ["querschnitt"], bild: "sw-sensor" }],
  },
  setup: { start: { versuch: 1, I: 4, l: 0.08, winkel: 90, lupe: 1 }, gesperrt: [...FEST_WAAGE, "I", "l", "winkel"], schema: false, werkzeuge: [] },
  anzeigen: ["sw-sensor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was geschieht mit der Kraft beim doppelten Querschnitt?",
      optionen: ["Sie wird doppelt so groß.", "Sie bleibt genauso groß.", "Sie wird halb so groß."],
      richtig: 1,
    },
    versuch: [{ groesse: "querschnitt", wert: 2, tol: 0.1, beschreibung: "Nimm den Draht mit 2 mm²" }],
    begruendung: {
      frage: "Warum?",
      optionen: [
        "Doppelt so viele Elektronen, doch jedes wandert nur halb so schnell.",
        "Doppelt so viele Elektronen, die alle so schnell wandern wie vorher.",
        "Gleich viele Elektronen, die aber nur halb so schnell wandern wie vorher.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Schau auf die Geschwindigkeit in der Lupe: Ist sie gleich geblieben, obwohl der Strom gleich ist?",
        "Schau auf die Zahl der Elektronen in der Lupe: Ist sie gleich geblieben?",
      ],
      erklaerung: "Vergleiche in der Lupe Anzahl und Geschwindigkeit der Elektronen vorher und nachher.",
    },
  },
  tipps: [
    "Die Lupe zeigt Anzahl und Geschwindigkeit der Elektronen. Merke dir beides vor dem Wechsel.",
    "Die Gesamtkraft ist Anzahl mal Kraft auf ein Elektron.",
    "$N \\cdot e \\cdot v \\cdot B$: Was passiert mit $N$, was mit $v$?",
  ],
  verstaendnis: {
    frage: "Die Elektronen kriechen mit weniger als einem Millimeter je Sekunde. Warum schlägt der Sensor trotzdem sofort aus?",
    optionen: ["Weil alle Elektronen im Leiter gleichzeitig losziehen.", "Weil das erste Elektron sehr schnell zum Ende läuft.", "Weil die Kraft erst beim Einschalten sehr groß ist."],
    richtig: 0,
    erklaerung: "Das elektrische Feld breitet sich sehr schnell im Draht aus. Alle Elektronen setzen sich fast gleichzeitig in Bewegung, jedes langsam.",
  },
  kriterien: "$F = I \\cdot l \\cdot B$ hängt nicht vom Querschnitt ab: $N$ wächst, $v$ sinkt im gleichen Maß.",
  musterloesung: { zustand: { querschnitt: 2 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

export const STROM_LEVEL: KursLevel[] = [L_ANZIEHEN, L_UMPOLEN, L_STROM, L_LAENGE, L_WINKEL, L_MESSEN, L_FEHLER, L_DICK];

export const KURS: KursDef = {
  beschreibung: "Kraft auf stromdurchflossene Leiter: Leiterschaukel und Stromwaage.",
  leitfrage: "Wie misst man, wie stark ein Magnet ist?",
  antwort: "Man legt einen Leiter quer ins Magnetfeld und misst die Kraft auf ihn. Die Kraft ist proportional zur Stromstärke und zur Länge des Leiters. Der Quotient $B = \\frac{F}{I \\cdot l}$ heißt magnetische Flussdichte und beschreibt die Stärke des Feldes, in Tesla.",
  kapitel: [
    {
      id: "strom-k1-richtung", titel: "Der Draht im Magnetfeld",
      lernziel: "Du sagst vorher, in welche Richtung die Kraft auf einen Leiter im Magnetfeld wirkt.",
      frage: "Was macht ein Magnet mit einem Draht, durch den Strom fließt?",
      fazit: "Auf den Leiter wirkt eine Kraft quer zu Strom und Feld, der Magnet zieht ihn nicht einfach an. Offen ist, wie groß die Kraft ist.",
      level: [L_ANZIEHEN, E_FINGER, L_UMPOLEN],
    },
    {
      id: "strom-k2-groesse", titel: "Wie groß ist die Kraft?",
      lernziel: "Du untersuchst, wovon die Kraft abhängt, und führst die Flussdichte ein.",
      frage: "Wovon hängt die Größe der Kraft ab?",
      fazit: "Die Kraft ist $F = I \\cdot l \\cdot B \\cdot \\sin(\\theta)$. Offen ist noch, wie stark ein unbekannter Magnet ist.",
      level: [L_STROM, L_LAENGE, E_FLUSSDICHTE, L_WINKEL, E_SINUS],
    },
    {
      id: "strom-k3-messen", titel: "Den Magneten vermessen",
      lernziel: "Du bestimmst die Flussdichte eines unbekannten Magneten mit der Stromwaage.",
      frage: "Wie stark ist Magnet X?",
      fazit: "Aus der Steigung einer Messreihe folgt die Flussdichte. Damit ist die Leitfrage beantwortet.",
      level: [L_MESSEN, E_HALL, L_FEHLER],
    },
    {
      id: "strom-k4-lorentz", titel: "Auf wen wirkt die Kraft?", niveau: "eA",
      lernziel: "Du führst die Kraft auf den Draht auf die Lorentzkraft auf einzelne Elektronen zurück.",
      frage: "Der Draht ist als Ganzes ungeladen. Wer spürt die Kraft?",
      fazit: "Jedes bewegte Elektron spürt die Lorentzkraft $F_{L} = e \\cdot v \\cdot B$. Zusammen ergibt das die Kraft auf den Draht.",
      level: [E_LORENTZ, L_DICK],
    },
  ],
};
