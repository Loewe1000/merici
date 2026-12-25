// Kurs „Hall-Effekt“ (erhöhtes Niveau): eine Untersuchung zur Frage, wie ein Sensor ein Magnetfeld misst.
//   1 Eine Spannung quer zum Strom: beobachten, Feld umpolen, Erklärung (Ladungstrennung, Kräftegleichgewicht, U_H = B·v·b)
//   2 Wovon die Spannung abhängt: Messreihe U_H gegen B, Strom verdoppeln, Ladungsträgerdichte, Kupfer gegen Germanium
//   3 Welche Ladungen fließen: p-Germanium (Vorzeichen), Löcher, Dichte einer unbekannten Probe (Messauftrag)
//   4 Vom Plättchen zum Messgerät: Fehlspannung abgleichen, Sensor und Zusammenfassung, Sonde kalibrieren (Messauftrag)
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K, MATERIALIEN } from "./physik";

const L_SEHEN: KursLevel = {
  id: "hall-1-sehen",
  titel: "Eine Spannung quer zum Strom",
  sim: "halleffekt",
  lernziel: "Du findest heraus, dass eine Spannung quer zum Strom nur entsteht, wenn Strom fließt und ein Magnetfeld wirkt.",
  anknuepfung: "Handys und Autos messen Magnetfelder mit einem winzigen Plättchen. Du holst es unter die Lupe und suchst, was es überhaupt anzeigt.",
  aufgabe: "Zwischen den Polschuhen eines Elektromagneten steckt ein Plättchen aus Germanium. Oben und unten sitzt je ein Querkontakt, ein Anschluss am Rand. Bringe den Spannungsmesser auf mehr als $20\\,\\mathsf{mV}$ (Vorzeichen egal). Im Menü „Mehr“ zeigt dir die Ansicht „Plättchen“ es aus der Nähe.",
  ablauf: {
    tun: [{ titel: "Probieren", text: "Bringe den Spannungsmesser auf mehr als $20\\,\\mathsf{mV}$, das Vorzeichen ist egal. Probiere die Regler aus.", regler: ["is", "im"], bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0, im: 0 }, gesperrt: ["material", "umgepolt"], werkzeuge: [] },
  anzeigen: ["ha-anzeige"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "uAbs", mindest: 0.02, beschreibung: "Die Querspannung soll größer als 20 mV sein" }] },
  tipps: [
    "Schau auf den Spannungsmesser, während du einzeln an den Reglern drehst. Welcher Regler allein bewirkt etwas?",
    "Es braucht zwei Dinge zugleich: einen Strom durch das Plättchen und ein Magnetfeld.",
    "Stelle den Spulenstrom auf etwa $2\\,\\mathsf{A}$ und erhöhe dann den Strom durch das Plättchen, bis die Anzeige über $20\\,\\mathsf{mV}$ liegt.",
  ],
  fragen: { vorher: "Die Querkontakte liegen sich genau gegenüber. Welche Spannung erwartest du ohne Magnetfeld?" },
  verstaendnis: {
    frage: "Wann zeigt der Spannungsmesser zwischen den Querkontakten etwas an?",
    optionen: [
      "Sobald Strom fließt, auch ohne Magnetfeld, denn der Strom erzeugt Spannung.",
      "Sobald ein Magnetfeld da ist, auch ohne Strom, denn das Feld schiebt Ladungen.",
      "Nur wenn Strom fließt und zugleich ein Magnetfeld durch das Plättchen geht.",
    ],
    richtig: 2,
    erklaerung: "Ohne Strom bewegen sich die Ladungen nicht gerichtet, das Magnetfeld kann sie nicht zur Seite drängen. Ohne Feld laufen die Ladungen geradeaus, und zwischen oben und unten gibt es keinen Unterschied.",
  },
  kriterien: "Fehlvorstellung: Ein Magnetfeld allein erzeugt eine Spannung. Die Kraft $F = q \\cdot v \\cdot B$ braucht bewegte Ladungen.",
  musterloesung: { zustand: { is: 0.03, im: 2 } },
};

const L_UMPOLEN: KursLevel = {
  id: "hall-2-umpolen",
  titel: "Vorhersage: Feld umpolen",
  sim: "halleffekt",
  lernziel: "Du sagst vorher, wie sich die Querspannung beim Umpolen des Feldes ändert, und begründest es mit der Kraftrichtung.",
  anknuepfung: "Strom und Feld zusammen erzeugen eine Spannung. Was verrät ihr Vorzeichen?",
  aufgabe: "Bei $30\\,\\mathsf{mA}$ und $2\\,\\mathsf{A}$ Spulenstrom zeigt der Spannungsmesser eine negative Spannung. Du kehrst mit dem Polwender die Richtung des Feldes um. Lege dich erst fest, probiere es dann aus und begründe.",
  ablauf: {
    vermuten: "Strom durch das Plättchen $30\\,\\mathsf{mA}$, Spulenstrom $2\\,\\mathsf{A}$, die Spannung ist negativ. Du kehrst mit dem Polwender die Richtung des Feldes um.",
    tun: [{ titel: "Umpolen", text: "Lege den Polwender um und lies den Spannungsmesser ab.", regler: ["umgepolt"], bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0.03, im: 2 }, gesperrt: ["material", "is", "im"], werkzeuge: [] },
  anzeigen: ["ha-anzeige"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Anzeige ist etwa $-30\\,\\mathsf{mV}$. Was zeigt sie nach dem Umpolen?",
      optionen: ["etwa $-30\\,\\mathsf{mV}$, wie vorher", "etwa $+30\\,\\mathsf{mV}$, Vorzeichen getauscht", "etwa $0\\,\\mathsf{mV}$, Spannung weg", "etwa $-60\\,\\mathsf{mV}$, doppelt so groß"],
      richtig: 1,
    },
    versuch: [{ groesse: "umgepolt", ist: true, beschreibung: "Lege den Polwender um" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Das Feld verschiebt die Ladungen nicht mehr, weil es sie nun abbremst.",
        "Mit dem Feld kehrt sich die seitliche Kraft auf die bewegten Ladungen um.",
        "Mit dem Feld kehrt sich die Richtung des Stroms im Plättchen um.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Ein Magnetfeld bremst bewegte Ladungen nicht, es lenkt sie nur ab. Schau auf den Betrag der Anzeige.",
        null,
        "Den Strom regelt das Netzgerät. Am Strommesser siehst du, dass er gleich bleibt.",
      ],
      erklaerung: "Die Kraft auf eine bewegte Ladung hängt von der Richtung des Feldes ab. Kehrt sich das Feld um, werden die Ladungen zur anderen Seite gedrängt.",
    },
  },
  tipps: [
    "Lege den Polwender um und vergleiche Zahl und Vorzeichen mit vorher.",
    "Die seitliche Kraft heißt Lorentzkraft. Ihre Richtung dreht sich, wenn sich das Feld umdreht.",
    "Der Betrag bleibt gleich, weil Stärke des Feldes und Strom gleich bleiben. Nur die Seite wechselt.",
  ],
  verstaendnis: {
    frage: "Du kehrst zusätzlich auch den Strom im Plättchen um (Feld schon umgepolt). Was zeigt das Gerät?",
    optionen: ["Wieder etwa $-30\\,\\mathsf{mV}$, denn beide Umkehrungen heben sich auf.", "Weiter etwa $+30\\,\\mathsf{mV}$, denn nur das Feld zählt.", "Etwa $0\\,\\mathsf{mV}$, denn die Wirkungen löschen sich aus."],
    richtig: 0,
    erklaerung: "Die Kraft hängt von der Richtung der Bewegung und der Richtung des Feldes ab. Kehrt man beide um, zeigt die Kraft wieder wie am Anfang.",
  },
  kriterien: "Physik: Die Richtung der Lorentzkraft $\\vec F = q \\cdot \\vec v \\times \\vec B$ kehrt sich mit $\\vec B$ um. Betrag von $U_H$ bleibt gleich.",
  musterloesung: { zustand: { umgepolt: true }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const E_TRENNUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "hall-e1-trennung",
  titel: "Ladungen werden zur Seite gedrängt",
  lernziel: "Du erklärst die Hallspannung mit Ladungstrennung und leitest $|U_H| = B \\cdot v \\cdot b$ her.",
  anknuepfung: "Das Vorzeichen folgt dem Feld. Jetzt schaust du in das Plättchen hinein.",
  bloecke: [
    { typ: "text", text: "Der Strom sind bewegte Ladungen, hier Elektronen. Ihre mittlere Geschwindigkeit $v$ heißt Driftgeschwindigkeit. Das Feld drängt sie mit der Lorentzkraft $F_L = e \\cdot v \\cdot B$ zur Seite." },
    { typ: "bild", bild: "halleffekt-kraefte", unterschrift: "Feld in die Zeichenebene hinein, Strom nach rechts." },
    { typ: "text", text: "Die gesammelte Ladung erzeugt ein elektrisches Feld $E$ quer zum Strom. Seine Kraft $F_{el} = e \\cdot E$ wirkt gegen die Lorentzkraft. Die Ladung wächst, bis beide Kräfte gleich groß sind." },
    { typ: "formel", tex: "e \\cdot E = e \\cdot v \\cdot B \\quad \\Rightarrow \\quad E = v \\cdot B", text: "Gleichgewicht der Kräfte mit dem elektrischen Querfeld $E$ und der Driftgeschwindigkeit $v$. Die Ladung $e$ kürzt sich heraus." },
    { typ: "formel", tex: "|U_H| = E \\cdot b = B \\cdot v \\cdot b", text: "Betrag der Spannung zwischen den Querkontakten (Abstand $b$). Wie im Plattenkondensator ist sie Feldstärke mal Abstand." },
    { typ: "merke", text: "Die Hall-Spannung $U_H$ entsteht durch Ladungstrennung quer zum Strom. Im Gleichgewicht gilt $e \\cdot E = e \\cdot v \\cdot B$ mit dem elektrischen Querfeld $E$, der Driftgeschwindigkeit $v$ der Ladungsträger, der Flussdichte $B$ und der Elementarladung $e$. Daraus folgt für den Betrag $|U_H| = B \\cdot v \\cdot b$ mit der Breite $b$ zwischen den Querkontakten." },
  ],
  fragen: [
    {
      frage: "Warum wächst die angesammelte Ladung nicht immer weiter?",
      optionen: ["Weil das elektrische Feld der Ladungen die Lorentzkraft ausgleicht.", "Weil das Magnetfeld nach kurzer Zeit keine Kraft mehr ausübt.", "Weil dem Plättchen irgendwann die Elektronen ausgehen."],
      richtig: 0,
      erklaerung: "Die Lorentzkraft wirkt ständig auf bewegte Elektronen. Erst die Gegenkraft aus der angesammelten Ladung bringt das Gleichgewicht. Elektronen gehen dem Plättchen nicht aus.",
    },
    {
      frage: "Eine Folie ist $2\\,\\mathsf{cm}$ breit. Die Elektronen driften mit $3\\,\\mathsf{\\frac{mm}{s}}$ im Feld $0{,}5\\,\\mathsf{T}$. Wie groß ist der Betrag der Hallspannung?",
      optionen: ["$30\\,\\mathsf{µV}$", "$3\\,\\mathsf{mV}$", "$0{,}3\\,\\mathsf{µV}$"],
      richtig: 0,
      erklaerung: "Rechne in Grundeinheiten: $b = 0{,}02\\,\\mathsf{m}$ und $v = 0{,}003\\,\\mathsf{\\frac{m}{s}}$. Dann $U_H = 0{,}5 \\cdot 0{,}003 \\cdot 0{,}02\\,\\mathsf{V}$.",
    },
  ],
  kriterien: "Herleitung über das Kräftegleichgewicht. Fehlvorstellung: Die Elektronen wandern dauerhaft an den Rand. Im Gleichgewicht fliegen neue Elektronen geradeaus durch.",
};

const L_UB: KursLevel = {
  id: "hall-3-feld",
  titel: "Messreihe: Spannung und Feld",
  sim: "halleffekt",
  lernziel: "Du zeigst mit einer Messreihe, dass die Hallspannung bei festem Strom zur Flussdichte proportional ist.",
  anknuepfung: "$|U_H| = B \\cdot v \\cdot b$ sagt: Mehr Feld, mehr Spannung. Stimmt das wirklich?",
  aufgabe: "Nimm eine Messreihe von $|U_H|$ bei verschiedenen Flussdichten $B$ auf, mindestens fünf Werte. Die Flussdichte ist die Stärke des Magnetfelds: Du stellst sie über den Spulenstrom ein, das Teslameter zeigt sie an. Der Strom durch das Plättchen bleibt gleich.",
  ablauf: {
    tun: [{ titel: "Messreihe", text: "Miss $|U_H|$ bei mindestens fünf Flussdichten $B$ mit „Messwert übernehmen“. Ändere $B$ über den Spulenstrom. Der Strom durch das Plättchen bleibt gleich.", regler: ["im", "is"], bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0.03, im: 0.5, zeig: 1 }, gesperrt: ["material", "umgepolt"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["U-B"], ergebnisVerbergen: true },
  anzeigen: ["ha-anzeige", "ha-platte"],
  ziel: { typ: "kontrollreihe", spalte: "B", von: 0.02, bis: 0.31, n: 5, konstant: ["I"], beschreibung: "Fünf verschiedene Flussdichten bei gleichem Strom" },
  tipps: [
    "Nur eine Größe darf sich ändern, die andere bleibt fest.",
    "Ändere nur den Spulenstrom $I_M$. Er legt die Flussdichte fest. Lies $B$ am Teslameter ab.",
    "Stelle zum Beispiel $I_M$ auf $0{,}5$, dann $1$, $1{,}5$, $2$ und $2{,}5\\,\\mathsf{A}$ und drücke jedes Mal „Messwert übernehmen“.",
  ],
  fragen: { nachher: "Wo schneidet die Gerade die $U_H$-Achse, und warum gerade dort?" },
  verstaendnis: {
    frage: "Bei $B = 100\\,\\mathsf{mT}$ misst du $-15\\,\\mathsf{mV}$. Was erwartest du bei $B = 250\\,\\mathsf{mT}$?",
    optionen: ["Etwa $-37{,}5\\,\\mathsf{mV}$", "Etwa $-21\\,\\mathsf{mV}$", "Etwa $-94\\,\\mathsf{mV}$"],
    richtig: 0,
    erklaerung: "$|U_H|$ ist proportional zu $B$: $250$ ist das $2{,}5$-Fache von $100$, also auch das $2{,}5$-Fache der Spannung. Nicht die Differenz und nicht das Quadrat.",
  },
  kriterien: "Proportionalität $U_H \\sim B$. Der Strom ist frei, die Auswertung meldet, wenn er sich geändert hat.",
  musterloesung: { messreihe: [0.5, 1, 1.5, 2, 2.5].map((im) => ({ im })) },
};

const L_STROM: KursLevel = {
  id: "hall-4-strom",
  titel: "Vorhersage: Doppelter Strom",
  sim: "halleffekt",
  lernziel: "Du erkennst, dass mit dem Strom die Driftgeschwindigkeit und damit die Hallspannung wächst.",
  anknuepfung: "Die Spannung wächst mit dem Feld. In $|U_H| = B \\cdot v \\cdot b$ steht aber auch $v$, und das stellst du nicht direkt ein.",
  aufgabe: "Der Strom durch das Plättchen ist $20\\,\\mathsf{mA}$, die Anzeige etwa $-20\\,\\mathsf{mV}$. Du verdoppelst den Strom. Lege dich fest, probiere es aus und begründe.",
  ablauf: {
    vermuten: "Der Strom durch das Plättchen ist $20\\,\\mathsf{mA}$, die Anzeige etwa $-20\\,\\mathsf{mV}$. Du verdoppelst den Strom.",
    tun: [{ titel: "Verdoppeln", text: "Stelle den Strom durch das Plättchen auf $40\\,\\mathsf{mA}$ und lies den Spannungsmesser ab.", regler: ["is"], bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0.02, im: 2, zeig: 1 }, gesperrt: ["material", "umgepolt", "im"], werkzeuge: [] },
  anzeigen: ["ha-anzeige", "ha-platte"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was zeigt das Gerät bei $40\\,\\mathsf{mA}$?",
      optionen: ["etwa $-20\\,\\mathsf{mV}$", "etwa $-10\\,\\mathsf{mV}$", "etwa $-40\\,\\mathsf{mV}$", "etwa $-80\\,\\mathsf{mV}$"],
      richtig: 2,
    },
    versuch: [{ groesse: "I", wert: 0.04, tol: 0.0005, beschreibung: "Stelle den Strom auf 40 mA" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Mehr Strom bedeutet doppelt so schnelle Elektronen, also doppelte Lorentzkraft.",
        "Mehr Strom bedeutet doppelt so viele Elektronen je Kubikmeter, also doppelte Kraft.",
        "Mehr Strom verstärkt das Magnetfeld im Plättchen auf das Doppelte.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Die Zahl der freien Elektronen je Kubikmeter ist eine Eigenschaft des Materials. Der Strom ändert sie nicht.",
        "Das Feld kommt vom Elektromagneten. Sein Spulenstrom ist gleich geblieben, und das Teslameter zeigt denselben Wert.",
      ],
      erklaerung: "Das Material gibt vor, wie viele Ladungsträger vorhanden sind. Soll doppelt so viel Ladung je Sekunde durchkommen, müssen sie doppelt so schnell driften.",
    },
  },
  tipps: [
    "Vergleiche die Anzeigen bei $20\\,\\mathsf{mA}$ und $40\\,\\mathsf{mA}$.",
    "Die Zahl der freien Elektronen im Plättchen ändert sich nicht. Was muss sich dann ändern, damit mehr Ladung je Sekunde fließt?",
    "Bei gleichem Material gilt $v \\sim I$, und $|U_H| = B \\cdot v \\cdot b$.",
  ],
  verstaendnis: {
    frage: "Du halbierst den Spulenstrom und verdreifachst den Strom im Plättchen. Wie ändert sich $|U_H|$?",
    optionen: ["Sie wird $1{,}5$-mal so groß.", "Sie wird $6$-mal so groß.", "Sie bleibt gleich."],
    richtig: 0,
    erklaerung: "$|U_H| \\sim B \\cdot I$. Halbes Feld und dreifacher Strom ergeben $\\frac{1}{2} \\cdot 3 = 1{,}5$.",
  },
  kriterien: "$v = \\frac{I}{n \\cdot e \\cdot A}$, also $U_H \\sim I$. Die nächste Seite leitet das her.",
  musterloesung: { zustand: { is: 0.04 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const E_DICHTE: ErklaerLevel = {
  art: "erklaeren",
  id: "hall-e2-dichte",
  titel: "Vom Strom zur Ladungsträgerdichte",
  lernziel: "Du leitest $|U_H| = \\frac{B \\cdot I}{n \\cdot e \\cdot d}$ her und deutest die Hall-Konstante.",
  anknuepfung: "Du hast gesehen, dass $|U_H|$ mit dem Strom wächst. Jetzt ersetzt du die Driftgeschwindigkeit durch messbare Größen.",
  bloecke: [
    { typ: "bild", bild: "halleffekt-quader", unterschrift: "Breite $b$ zwischen den Querkontakten, Dicke $d$ in Feldrichtung. Die hell markierten Träger gehen in der Zeit $\\Delta t$ durch denselben Querschnitt." },
    { typ: "text", text: "1. In der Zeit $\\Delta t$ kommt jeder Träger $v \\cdot \\Delta t$ weit. So lang ist der markierte Quader.\n2. Sein Volumen ist $b \\cdot d \\cdot v \\cdot \\Delta t$.\n3. Die Ladungsträgerdichte $n$ zählt die freien Träger je Kubikmeter. Im Quader stecken also $n$ mal Volumen Träger, jeder mit der Ladung $e$.\n4. Strom ist Ladung durch Zeit. Deshalb kürzt sich $\\Delta t$." },
    { typ: "formel", tex: "I = n \\cdot e \\cdot b \\cdot d \\cdot v \\quad \\Rightarrow \\quad v = \\frac{I}{n \\cdot e \\cdot b \\cdot d}", text: "Strom $I$, nach der Driftgeschwindigkeit $v$ umgestellt." },
    { typ: "formel", tex: "|U_H| = B \\cdot v \\cdot b = \\frac{B \\cdot I}{n \\cdot e \\cdot d}", text: "Eingesetzt: Die Breite $b$ kürzt sich. Wichtig ist nur noch die Dicke $d$ in Feldrichtung." },
    { typ: "bild", bild: "halleffekt-traeger", unterschrift: "Gleicher Strom und gleiches Feld, zwei Halbleiter." },
    { typ: "merke", text: "Es gilt $U_H = R_H \\cdot \\frac{B \\cdot I}{d}$ mit der Flussdichte $B$, dem Strom $I$ und der Dicke $d$ in Feldrichtung. Für Elektronen ist die Hall-Konstante $R_H = -\\frac{1}{n \\cdot e}$. Dabei ist $n$ die Ladungsträgerdichte (freie Ladungsträger je Kubikmeter) und $e$ die Elementarladung." },
  ],
  fragen: [
    {
      frage: "Ein Plättchen mit $d = 1\\,\\mathsf{mm}$ und $n = 2 \\cdot 10^{21}\\,\\mathsf{\\frac{1}{m^{3}}}$ führt $20\\,\\mathsf{mA}$ im Feld $0{,}5\\,\\mathsf{T}$. Wie groß ist der Betrag von $U_H$ etwa?",
      optionen: ["$31\\,\\mathsf{mV}$", "$3{,}1\\,\\mathsf{mV}$", "$62\\,\\mathsf{mV}$"],
      richtig: 0,
      erklaerung: "Alles in Grundeinheiten: $I = 0{,}02\\,\\mathsf{A}$, $d = 0{,}001\\,\\mathsf{m}$. Dann ist\n$|U_H| = \\frac{0{,}5 \\cdot 0{,}02}{2 \\cdot 10^{21} \\cdot 1{,}6 \\cdot 10^{-19} \\cdot 0{,}001}\\,\\mathsf{V}$.",
    },
    {
      frage: "Ein Plättchen liegt flach auf dem Tisch: $8\\,\\mathsf{mm}$ lang, $5\\,\\mathsf{mm}$ breit, $0{,}2\\,\\mathsf{mm}$ hoch. Der Strom fließt längs, das Feld zeigt senkrecht nach oben. Welche Länge ist $d$?",
      optionen: ["die Höhe, $0{,}2\\,\\mathsf{mm}$", "die Breite, $5\\,\\mathsf{mm}$", "die Länge, $8\\,\\mathsf{mm}$"],
      richtig: 0,
      erklaerung: "Längs des Stroms und zwischen den Querkontakten liegen die beiden anderen Kanten. Gesucht ist die Ausdehnung in Richtung des Feldes.",
    },
  ],
  kriterien: "Die Breite kürzt sich heraus: Nur $d$ in Feldrichtung geht ein. Verwechslung von $b$ und $d$ ist der häufigste Fehler.",
};

const L_KUPFER: KursLevel = {
  id: "hall-5-kupfer",
  zusatz: true,
  titel: "Vorhersage: Kupfer statt Germanium",
  sim: "halleffekt",
  lernziel: "Du erklärst, warum Sensoren aus Halbleitern bestehen und nicht aus Metall.",
  anknuepfung: "Nach $|U_H| = \\frac{B \\cdot I}{n \\cdot e \\cdot d}$ zählt auch das Material. Was passiert mit einem Metall?",
  aufgabe: "Germanium ($n = 1{,}25 \\cdot 10^{21}\\,\\mathsf{\\frac{1}{m^{3}}}$, $30\\,\\mathsf{mA}$) zeigt bei $0{,}2\\,\\mathsf{T}$ etwa $-30\\,\\mathsf{mV}$. Jetzt steckst du eine Kupferfolie ein, die $10\\,\\mathsf{A}$ führt. Lege dich fest, wähle Kupfer und begründe.",
  ablauf: {
    vermuten: "Germanium ($n = 1{,}25 \\cdot 10^{21}\\,\\mathsf{\\frac{1}{m^{3}}}$, $30\\,\\mathsf{mA}$) zeigt bei $0{,}2\\,\\mathsf{T}$ etwa $-30\\,\\mathsf{mV}$. Jetzt kommt eine Kupferfolie mit $10\\,\\mathsf{A}$.",
    tun: [{ titel: "Tauschen", text: "Wähle beim Plättchen die Kupferfolie und lies den Spannungsmesser ab.", regler: ["material"], bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0.03, ic: 10, im: 2, zeig: 1 }, gesperrt: ["umgepolt", "is", "ic", "im"], werkzeuge: [] },
  anzeigen: ["ha-anzeige"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Folie führt 300-mal so viel Strom. Was zeigt das Gerät?",
      optionen: ["viel mehr, etwa $-9\\,\\mathsf{V}$", "genauso viel, etwa $-30\\,\\mathsf{mV}$", "viel weniger, etwa $-6\\,\\mathsf{µV}$", "gar nichts, genau $0\\,\\mathsf{V}$"],
      richtig: 2,
    },
    versuch: [{ groesse: "material", wert: 2, tol: 0, beschreibung: "Wähle die Kupferfolie" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Kupfer hat so viele freie Elektronen, dass sie sehr langsam driften.",
        "Kupfer leitet so gut, dass das Magnetfeld nicht in die Folie eindringt.",
        "Kupfer hat so wenige freie Elektronen, dass kaum Ladung getrennt wird.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Das Feld geht durch Kupfer hindurch. Die Spannung ist klein, aber nicht null.",
        "Kupfer ist ein sehr guter Leiter, es hat im Gegenteil besonders viele freie Elektronen.",
      ],
      erklaerung: "Die Hallspannung hängt an der Geschwindigkeit der Ladungsträger. Im Metall teilen sich sehr viele Elektronen den Strom, jedes bewegt sich nur wenige Millimeter je Sekunde.",
    },
  },
  tipps: [
    "Vergleiche die Ladungsträgerdichten: Kupfer hat $n = 8{,}5 \\cdot 10^{28}\\,\\mathsf{\\frac{1}{m^{3}}}$.",
    "Im Nenner steht $n$. Kupfer hat etwa $70$ Millionen Mal so viele freie Elektronen wie das Germanium.",
    "Setze für Kupfer ein: $d = 25\\,\\mathsf{µm}$, $I = 10\\,\\mathsf{A}$, $B = 0{,}2\\,\\mathsf{T}$.",
  ],
  verstaendnis: {
    frage: "Welches Plättchen eignet sich am besten, um ein schwaches Feld zu messen?",
    optionen: ["Ein dünnes Halbleiterplättchen mit wenigen Ladungsträgern.", "Ein dickes Kupferblech, weil es einen großen Strom verträgt.", "Ein dickes Halbleiterplättchen, weil es mehr Ladungsträger enthält."],
    richtig: 0,
    erklaerung: "Für eine große Spannung müssen $n$ und $d$ klein sein. Ein dickes Blech oder viele Ladungsträger machen die Spannung kleiner.",
  },
  kriterien: "Halbleiter wegen kleiner Ladungsträgerdichte: große Driftgeschwindigkeit, große Hallspannung, kein Messverstärker nötig.",
  musterloesung: { zustand: { material: 2 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const L_P: KursLevel = {
  id: "hall-6-p",
  titel: "Vorhersage: p-dotiertes Germanium",
  sim: "halleffekt",
  lernziel: "Du bestimmst aus dem Vorzeichen der Hallspannung die Art der Ladungsträger.",
  anknuepfung: "Bisher trugen Elektronen den Strom. Es gibt aber Halbleiter, in denen das anders ist.",
  aufgabe: "p-dotiertes Germanium enthält Fremdatome, denen Elektronen fehlen. Diese Lücken (Löcher) wandern wie positive Ladungen und tragen den Strom. Strom und Feld bleiben wie jetzt, die Anzeige ist etwa $-30\\,\\mathsf{mV}$. Lege dich fest, stecke dann das p-Plättchen ein und begründe.",
  ablauf: {
    vermuten: "In p-Germanium tragen Löcher den Strom. Sie wandern wie positive Ladungen. Strom und Feld bleiben, die Anzeige ist jetzt etwa $-30\\,\\mathsf{mV}$.",
    tun: [{ titel: "Tauschen", text: "Wähle beim Plättchen Germanium (p) und lies den Spannungsmesser ab.", regler: ["material"], bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0.03, im: 2, zeig: 1 }, gesperrt: ["umgepolt", "is", "im"], werkzeuge: [] },
  anzeigen: ["ha-anzeige"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was zeigt das Gerät mit dem p-Plättchen?",
      optionen: ["etwa $-30\\,\\mathsf{mV}$, wie vorher", "etwa $+30\\,\\mathsf{mV}$, Vorzeichen getauscht", "etwa $0\\,\\mathsf{mV}$, nichts zu sehen", "etwa $-15\\,\\mathsf{mV}$, halb so groß"],
      richtig: 1,
    },
    versuch: [{ groesse: "material", wert: 1, tol: 0, beschreibung: "Wähle Germanium (p)" }],
    begruendung: {
      frage: "Warum zeigt das Gerät das?",
      optionen: [
        "Positive Träger werden in Gegenrichtung zu Elektronen abgelenkt und sammeln sich unten.",
        "Die Löcher fließen mit dem Strom und werden ebenfalls nach oben gedrängt, dort sammelt sich Plus.",
        "Die Löcher bewegen sich nicht, deshalb wirkt auf sie keine seitliche Kraft.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Bedenke, dass Löcher in die andere Richtung driften als Elektronen. Zwei Umkehrungen, Ladung und Geschwindigkeit, ergeben dieselbe Kraftrichtung.",
        null,
        "Löcher tragen den Strom, also bewegen sie sich. Sonst wäre die Anzeige auch ohne Strom gleich.",
      ],
      erklaerung: "Löcher sind positiv und driften mit der Stromrichtung. Sowohl Ladung als auch Geschwindigkeit sind umgekehrt wie bei Elektronen, die Kraft zeigt also wieder zur selben Seite.",
    },
  },
  tipps: [
    "Löcher sind positiv. In welche Richtung driften sie, wenn der Strom nach rechts fließt?",
    "Die Lorentzkraft hängt von Ladung und Geschwindigkeit ab. Beide sind bei Löchern umgekehrt wie bei Elektronen.",
    "Beide Träger werden zur selben Seite gedrängt, aber sie bringen verschiedene Ladungen mit.",
  ],
  verstaendnis: {
    frage: "Bei unbekanntem Material misst du unter gleichen Bedingungen wie beim n-Germanium eine positive Spannung. Was folgt?",
    optionen: ["Die Ladungsträger sind positiv.", "Das Feld ist verkehrt herum angeschlossen.", "Das Material hat besonders wenige Ladungsträger."],
    richtig: 0,
    erklaerung: "Gleiches Feld und gleicher Strom: Nur die Ladungsart kann das Vorzeichen ändern. Die Dichte ändert den Betrag, nicht das Vorzeichen.",
  },
  kriterien: "Historisch wichtig: Der Hall-Effekt zeigt das Vorzeichen der Ladungsträger, eine Strommessung allein nicht.",
  musterloesung: { zustand: { material: 1 }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const E_LOECHER: ErklaerLevel = {
  art: "erklaeren",
  id: "hall-e3-vorzeichen",
  titel: "Das Vorzeichen verrät die Ladungsart",
  lernziel: "Du erklärst, warum das Vorzeichen der Hallspannung von der Ladungsart abhängt.",
  anknuepfung: "Gleicher Strom, gleiches Feld, andere Anzeige. Ein Strommesser hätte den Unterschied nicht bemerkt.",
  bloecke: [
    { typ: "text", text: "Ein Strom nach rechts kann zweierlei sein: Elektronen driften nach links oder positive Träger nach rechts. Für den Strommesser ist beides gleich." },
    { typ: "bild", bild: "halleffekt-vorzeichen", unterschrift: "In beiden Fällen drängt die Lorentzkraft die Träger nach oben." },
    { typ: "text", text: "Bei Löchern sind Ladung und Geschwindigkeit umgekehrt, die Kraft zeigt trotzdem nach oben. Oben sammelt sich dann Plus statt Minus." },
    { typ: "merke", text: "Das Vorzeichen der Hallspannung zeigt, ob positive oder negative Ladungsträger den Strom tragen. In $U_H = R_H \\cdot \\frac{B \\cdot I}{d}$ ist $R_H = -\\frac{1}{n \\cdot e}$ für Elektronen und $R_H = +\\frac{1}{n \\cdot e}$ für Löcher. Der Betrag liefert die Ladungsträgerdichte $n = \\frac{B \\cdot I}{e \\cdot d \\cdot |U_H|}$ mit Flussdichte $B$, Strom $I$, Elementarladung $e$ und Dicke $d$ in Feldrichtung." },
  ],
  fragen: [
    {
      frage: "Strom und Feld sind gleich, zwei Plättchen zeigen $+40\\,\\mathsf{mV}$ und $-10\\,\\mathsf{mV}$, gleiche Maße. Was gilt?",
      optionen: [
        "Das erste hat positive Träger und viermal so kleine Dichte.",
        "Das erste hat negative Träger und viermal so große Dichte.",
        "Das erste hat positive Träger und viermal so große Dichte.",
      ],
      richtig: 0,
      erklaerung: "Das Vorzeichen nennt die Art, der Betrag die Dichte: $|U_H| \\sim \\frac{1}{n}$. Größere Spannung heißt weniger Träger.",
    },
  ],
  kriterien: "Fehlvorstellung: Strom ist immer Elektronenbewegung. In p-Halbleitern wirkt der Strom wie die Bewegung positiver Ladungen.",
};

const PX = MATERIALIEN[3]!;
const L_PROBE: KursLevel = {
  id: "hall-7-probe",
  titel: "Selbst messen: die Probe X",
  sim: "halleffekt",
  lernziel: "Du bestimmst die Ladungsträgerdichte eines unbekannten Materials aus einer eigenen Messreihe.",
  anknuepfung: "Aus dem Betrag von $U_H$ folgt die Dichte. Jetzt wendest du das auf ein Material an, das niemand benannt hat.",
  aufgabe: "Im Magneten steckt die Probe X, Dicke $d = 0{,}50\\,\\mathsf{mm}$. Wie groß ist ihre Ladungsträgerdichte $n$? Miss mindestens fünfmal, werte aus und gib $n$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Stelle ein, wie du es geplant hast, und drücke „Messwert übernehmen“. Sammle mindestens fünf Messwerte mit der Probe X.", regler: ["is", "im"], bild: "ha-anzeige" }],
    auswerten: "Bestimme aus der Steigung die Ladungsträgerdichte $n$ und gib sie in $10^{21}\\,\\mathsf{\\frac{1}{m^{3}}}$ ein. Die Probe ist $d = 0{,}50\\,\\mathsf{mm}$ dick.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Wie bekommst du eine brauchbare Messreihe?",
      optionen: [
        "Ich ändere eine Größe, $I$ oder $B$, und halte die andere fest.",
        "Ich ändere $I$ und $B$ bei jeder Messung zugleich.",
        "Ich messe fünfmal bei genau derselben Einstellung.",
      ],
      richtig: 0,
      erklaerung: "Änderst du beide Größen, mischen sich ihre Wirkungen. Fünfmal dieselbe Einstellung zeigt nur die Schwankung, aber keinen Zusammenhang.",
    },
    {
      frage: "Wo steckt $n$ in deiner Geraden?",
      optionen: ["In der Steigung von $U_H$ gegen $I$ oder gegen $B$.", "Im Achsenabschnitt der Geraden bei null.", "Im größten Wert von $U_H$ in der Tabelle."],
      richtig: 0,
      erklaerung: "Die Steigung enthält alle Messwerte zugleich. Der Achsenabschnitt sollte nahe null sein, und ein einzelner Wert lässt sich nicht kontrollieren.",
    },
  ],
  setup: { start: { material: 3, is: 0.02, im: 1, zeig: 1, ablesen: 1 }, gesperrt: ["umgepolt"], werkzeuge: ["tabelle", "auswertung", "spulendaten"], auswertungen: ["n-I", "n-B"], ergebnisVerbergen: true },
  anzeigen: ["ha-anzeige"],
  ziel: { typ: "ergebnis", groesse: "n", wert: PX.n, relTol: 0.07, einheit: "1/m³", anzeige: { einheit: "10²¹/m³", faktor: 1e-21 }, auswertung: "n-I", mindest: 5 },
  tipps: [
    "Halte $B$ fest und ändere den Strom, oder halte den Strom fest und ändere $B$. Trag jeden Wert sofort ein, bevor du weiterdrehst. Die Maße stehen im Menü „Mehr“ unter „Maße der Plättchen anzeigen“.",
    "Bei $U_H$ gegen $I$ mit dem Betrag $s$ der Steigung gilt $n = \\frac{B}{s \\cdot e \\cdot d}$. Bei $U_H$ gegen $B$ gilt $n = \\frac{I}{s \\cdot e \\cdot d}$.",
    "Rechne in Grundeinheiten: $\\mathsf{mV}$ in $\\mathsf{V}$, $\\mathsf{mA}$ in $\\mathsf{A}$, $\\mathsf{mm}$ in $\\mathsf{m}$. Beispiel: $1\\,\\mathsf{\\frac{mV}{mA}} = 1\\,\\mathsf{\\frac{V}{A}}$, aber $1\\,\\mathsf{\\frac{mV}{mT}} = 1\\,\\mathsf{\\frac{V}{T}}$.",
  ],
  fragen: { nachher: "Welche Größe in deiner Rechnung hast du nicht selbst gemessen, und wie stark würde ein Fehler darin das Ergebnis ändern?" },
  verstaendnis: {
    frage: "Die Probe ist in Wirklichkeit nur halb so dick wie angegeben. Was passiert mit deinem $n$?",
    optionen: ["Es ist um den Faktor $2$ zu klein.", "Es ist um den Faktor $2$ zu groß.", "Es bleibt gleich."],
    richtig: 0,
    erklaerung: "$n = \\frac{B \\cdot I}{e \\cdot d \\cdot |U_H|}$. Mit dem doppelt so großen $d$ rechnest du ein halb so großes $n$ aus.",
  },
  kriterien: "Ergebnis auf 7 % genau. Die Dicke ist die empfindlichste Größe: Sie steht linear in der Formel und ist am schwersten zu messen.",
  musterloesung: { messreihe: [0.01, 0.02, 0.03, 0.04, 0.05].map((is) => ({ is })), reihen: { "n-B": [0.5, 1, 1.5, 2, 2.5].map((im) => ({ im })) } },
};

const L_ABGLEICH: KursLevel = {
  id: "hall-8-abgleich",
  titel: "Fehlersuche: Spannung ohne Feld",
  sim: "halleffekt",
  lernziel: "Du erkennst die Fehlspannung durch versetzte Querkontakte und gleichst sie ab.",
  anknuepfung: "Für ein Messgerät soll das Plättchen ohne Feld $0$ zeigen. Probier es an diesem Aufbau.",
  aufgabe: "Der Elektromagnet ist aus, trotzdem zeigt der Spannungsmesser eine Spannung. Oben sitzen jetzt zwei Kontakte mit einem Potentiometer dazwischen. Finde die Ursache, bringe die Anzeige bei $B = 0$ und mindestens $25\\,\\mathsf{mA}$ auf null und nenne die Ursache.",
  ablauf: {
    tun: [{ titel: "Fehler finden", text: "Der Magnet ist aus, trotzdem gibt es eine Spannung. Bringe sie auf null, bei $B = 0$ und mindestens $25\\,\\mathsf{mA}$ durch das Plättchen.", bild: "ha-anzeige" }],
  },
  setup: { start: { material: 0, is: 0.03, im: 0, fehl: 1, zeig: 1 }, gesperrt: ["material", "umgepolt", "quelle"], werkzeuge: [] },
  anzeigen: ["ha-anzeige"],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [
      { groesse: "u", wert: 0, tol: 0.00015, beschreibung: "Die Querspannung soll null sein" },
      { groesse: "bAbs", wert: 0, tol: 0.001, beschreibung: "Der Magnet bleibt aus" },
      { groesse: "I", mindest: 0.025, beschreibung: "Durch das Plättchen fließen mindestens 25 mA" },
    ],
    ursache: {
      frage: "Woher kam die Spannung?",
      optionen: [
        "Das Magnetfeld der Erde trennt Ladungen im Plättchen.",
        "Vom letzten Versuch sitzen noch Ladungen am Rand.",
        "Oberer Abgriff und unterer Kontakt liegen nicht genau gegenüber.",
        "Der Spulenstrom läuft noch in die Messleitungen.",
      ],
      richtig: 2,
      erklaerung: "Die Spannung wächst mit dem Strom und verschwindet, wenn er null ist. Das Erdfeld ist viel zu schwach, und Ladungen ohne Strom würden sich ausgleichen. Die Spulen sind aus.",
    },
  },
  tipps: [
    "Probiere aus, wovon die Spannung abhängt. Was passiert, wenn du den Strom änderst?",
    "Ohne Feld kann keine Hallspannung entstehen. Liegt der obere Abgriff etwas links vom unteren Kontakt, misst du auch einen Teil der Spannung entlang des Plättchens.",
    "Drehe das Abgleich-Potentiometer in kleinen Schritten und verfolge die Anzeige.",
  ],
  fragen: { vorher: "Wovon hängt diese Spannung ab: vom Strom, vom Feld oder von beidem?" },
  verstaendnis: {
    frage: "Du hast abgeglichen und erhöhst dann den Strom von $30$ auf $40\\,\\mathsf{mA}$. Was zeigt das Gerät ohne Feld?",
    optionen: ["Weiter null, denn die Fehlspannung wächst und der Ausgleich ebenfalls.", "Wieder eine Spannung, denn der Abgleich gilt nur für $30\\,\\mathsf{mA}$.", "Eine negative Spannung, denn der Abgleich ist nun zu stark."],
    richtig: 0,
    erklaerung: "Das Potentiometer verschiebt den Abgriff elektrisch, es gleicht also einen Widerstand aus und keine feste Spannung. Fehlspannung und Ausgleich entstehen aus demselben Strom und wachsen gemeinsam. Darum passt ein Abgleich für jeden Strom.",
  },
  kriterien: "Fehlspannung $U_0 = I \\cdot \\Delta R$. Fehlvorstellung: Jede Spannung am Querkontakt ist eine Hallspannung.",
  musterloesung: { zustand: { abgleich: K.rFehl / K.rAbgleich }, ursache: 2 },
};

const E_SENSOR: ErklaerLevel = {
  art: "erklaeren",
  id: "hall-e4-sensor",
  titel: "Vom Plättchen zum Sensor",
  lernziel: "Du erklärst, wie aus dem Hall-Effekt ein Messgerät für Magnetfelder wird.",
  anknuepfung: "Ein Plättchen mit versetzten Kontakten hast du abgeglichen. Was macht daraus ein Messgerät?",
  bloecke: [
    { typ: "text", text: "Kein Plättchen ist perfekt. Liegen die Querkontakte nicht genau gegenüber, misst man auch einen Teil der Spannung entlang des Stroms. Zum Ausgleich sitzen oben zwei Kontakte mit einem Potentiometer dazwischen, sein Schleifer führt zum Spannungsmesser.\nMit dem Schleifer verschiebst du den Abgriff, bis zwischen ihm und dem unteren Kontakt ohne Magnetfeld keine Spannung liegt: Dann liegen beide auf derselben Linie gleichen Potenzials. Die Linien bleiben bei jedem Strom an derselben Stelle." },
    { typ: "bild", bild: "halleffekt-fehler", unterschrift: "Ohne Magnetfeld. Verschiebe den Schleifer, bis das Gerät null zeigt." },
    { typ: "text", text: "Ein Sensor braucht einen festen Strom. Dann gilt $|U_H| \\sim B$, und eine Messung mit bekanntem Feld liefert den Umrechnungsfaktor. Dieses Vorgehen heißt Kalibrieren.\nEin Metall hat rund $70$ Millionen Mal so viele freie Elektronen wie das Germanium im Versuch, seine Hallspannung ist deshalb winzig. Darum bestehen Sensoren aus Halbleitern." },
    { typ: "bild", bild: "halleffekt-winkel", unterschrift: "Nur der Feldanteil senkrecht zum Plättchen drängt die Ladungen zur Seite. Dein Teslameter ist eine solche Hall-Sonde, ab Werk kalibriert: In einer Spule hält man sie so, dass das Feld senkrecht durch ihr Plättchen geht." },
    { typ: "formel", tex: "U = k \\cdot B \\cdot \\cos(\\alpha) + U_0", text: "$k$ ist die Empfindlichkeit der Sonde, $U_0$ die Fehlspannung, $\\alpha$ der Winkel zwischen Feld und Senkrechter auf dem Plättchen. Bei $\\alpha = 0^{\\circ}$ folgt\n$B = \\frac{U - U_0}{k}$." },
    { typ: "merke", text: "Ein Hall-Sensor führt einen festen Strom durch ein dünnes Halbleiterplättchen. Versetzte Querkontakte erzeugen ohne Feld eine Fehlspannung, die mit dem Strom wächst. Es zählt nur der Feldanteil $B \\cdot \\cos(\\alpha)$ senkrecht zum Plättchen ($\\alpha$ ist der Winkel zwischen Feld und Senkrechter). Nach Nullabgleich und Kalibrieren gibt die Querspannung die Flussdichte $B$ an." },
  ],
  fragen: [
    {
      frage: "Eine Sonde liefert $2\\,\\mathsf{mV}$ Fehlspannung und $0{,}2\\,\\mathsf{\\frac{mV}{mT}}$. Du liest $42\\,\\mathsf{mV}$ ab. Wie groß ist $B$?",
      optionen: ["$200\\,\\mathsf{mT}$", "$210\\,\\mathsf{mT}$", "$220\\,\\mathsf{mT}$"],
      richtig: 0,
      erklaerung: "Erst die Fehlspannung abziehen: $42 - 2 = 40\\,\\mathsf{mV}$, dann durch die Empfindlichkeit teilen.",
    },
    {
      frage: "Die Sonde steht schräg: Das Feld bildet $60^{\\circ}$ mit der Senkrechten auf dem Plättchen. Was zeigt sie?",
      optionen: ["Nur die Komponente $B \\cdot \\cos(60^{\\circ})$.", "Den vollen Betrag $B$.", "Die Komponente $B \\cdot \\sin(60^{\\circ})$."],
      richtig: 0,
      erklaerung: "Nur die Feldkomponente senkrecht zum Plättchen drängt die Träger zur Seite. Sie ist $B \\cdot \\cos(\\alpha)$ mit dem Winkel zur Senkrechten.",
    },
  ],
  kriterien: "Nullabgleich, Kalibrieren, Winkelabhängigkeit (nur Komponente senkrecht zum Plättchen).",
};

const L_EICHEN: KursLevel = {
  id: "hall-9-kalibrieren",
  titel: "Selbst messen: die Sonde kalibrieren",
  sim: "halleffekt",
  lernziel: "Du kalibrierst eine Hall-Sonde und bestimmst damit die Flussdichte eines unbekannten Magneten.",
  anknuepfung: "Jetzt hast du alle Teile. Aus dem Plättchen wird ein Messgerät.",
  aufgabe: "Wie groß ist die Flussdichte $B_x$ des unbekannten Magneten? Gleiche zuerst bei $0\\,\\mathsf{mT}$ auf null ab und nimm dann eine Eichreihe auf. Schalte danach unter „Magnet am Plättchen“ um, lies $U$ ab und berechne $B_x$. Beide Felder zeigen in dieselbe Richtung.",
  ablauf: {
    tun: [
      { titel: "Abgleichen", text: "Der Elektromagnet ist aus ($B = 0\\,\\mathsf{mT}$). Stelle den Abgleich so ein, dass der Spannungsmesser null zeigt.", regler: ["abgleich", "is"], bild: "ha-anzeige" },
      { titel: "Eichreihe", text: "Übernimm mindestens fünf Messwerte bei verschiedenen Spulenströmen. Strom durch das Plättchen und Abgleich bleiben gleich.", regler: ["im"], bild: "ha-anzeige", bis: [{ messung: { spalte: "B", n: 5 }, beschreibung: "Fünf Messwerte der Eichreihe" }] },
      { titel: "Magnet X", text: "Schalte bei „Magnet am Plättchen“ auf den unbekannten Magneten. Lies die Spannung $U$ ab und merke sie dir.", regler: ["quelle"], bild: "ha-anzeige" },
    ],
    auswerten: "Bestimme mit deiner Eichgeraden, welche Flussdichte $B_x$ zur Spannung beim unbekannten Magneten gehört. Gib $B_x$ in $\\mathsf{mT}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was bleibt bei der ganzen Messung gleich?",
      optionen: ["Der Strom durch das Plättchen und der Nullabgleich.", "Der Spulenstrom und damit die Flussdichte.", "Die Spannung an den Querkontakten."],
      richtig: 0,
      erklaerung: "Die Eichgerade gilt nur, wenn sich am Sensor nichts ändert. Der Spulenstrom ist genau das, was du veränderst, die Spannung ist das Ergebnis.",
    },
    {
      frage: "Wie kommst du vom Spannungswert zu $B_x$?",
      optionen: [
        "Ich lese $B_x$ aus der Eichgeraden zu meiner Spannung ab.",
        "Ich nehme den Mittelwert der Flussdichten aus der Eichreihe.",
        "Ich vergleiche die Spannung mit dem größten Wert der Reihe.",
      ],
      richtig: 0,
      erklaerung: "Die Eichgerade verbindet jede Flussdichte mit genau einer Spannung. Mittelwert oder Maximum der Reihe sagen nichts über den unbekannten Magneten.",
    },
  ],
  setup: { start: { material: 0, is: 0.03, im: 0, fehl: 1, zeig: 1, ablesen: 1 }, gesperrt: ["material", "umgepolt"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["eich"], ergebnisVerbergen: true },
  anzeigen: ["ha-anzeige"],
  ziel: { typ: "ergebnis", groesse: "B_x", wert: K.bUnbekannt, relTol: 0.06, einheit: "T", anzeige: { einheit: "mT", faktor: 1000 }, auswertung: "eich", mindest: 5 },
  tipps: [
    "Zuerst die Eichreihe mit dem Elektromagneten, dann erst der unbekannte Magnet. Ändere dazwischen weder Strom noch Abgleich.",
    "Die Gerade ist $U = k \\cdot B + U_0$. Ohne Nullabgleich ist $U_0$ nicht null, lies es am Achsenabschnitt ab.",
    "Rechne $B_x = \\frac{U_x - U_0}{k}$. Achte auf die Vorzeichen: Bei diesem Plättchen ist $k$ negativ.",
  ],
  fragen: { nachher: "Welche Fehler deines Verfahrens würde auch eine perfekte Gerade nicht anzeigen?" },
  verstaendnis: {
    frage: "Beim unbekannten Magneten steht die Sonde um $20^{\\circ}$ gekippt. Was passiert mit $B_x$?",
    optionen: ["Er wird etwas zu klein berechnet.", "Er wird etwas zu groß berechnet.", "Er bleibt gleich."],
    richtig: 0,
    erklaerung: "Die Sonde spürt nur $B \\cdot \\cos(20^{\\circ})$. Die Spannung ist kleiner als bei senkrechtem Einbau, also rechnest du ein zu kleines $B_x$ aus.",
  },
  kriterien: "Ergebnis auf 6 % genau. Linearer Fit mit Achsenabschnitt: Abgleich ist nicht zwingend. Größte Unsicherheit am echten Gerät: Ausrichtung der Sonde.",
  musterloesung: { messreihe: [0, 0.5, 1, 1.5, 2, 2.5].map((im) => ({ im })) },
};

export const KURS: KursDef = {
  beschreibung: "Wie ein dünnes Plättchen Magnetfelder misst: Hall-Spannung, Ladungsträger und Sensor.",
  leitfrage: "Wie misst ein Sensor ein Magnetfeld?",
  antwort: "Durch ein dünnes Halbleiterplättchen fließt ein fester Strom. Das Magnetfeld drängt die bewegten Ladungen zur Seite, bis ein elektrisches Feld dagegenhält, und zwischen den Rändern entsteht die Hallspannung mit dem Betrag $|U_H| = \\frac{B \\cdot I}{n \\cdot e \\cdot d}$. Sie ist zur Flussdichte proportional, also liefert sie nach Nullabgleich und Kalibrieren direkt $B$.",
  kapitel: [
    { id: "hall-spannung", titel: "Eine Spannung quer zum Strom", niveau: "eA", lernziel: "Du erklärst, wie im stromdurchflossenen Plättchen eine Querspannung entsteht.", frage: "Was passiert in einem stromdurchflossenen Plättchen im Magnetfeld?", fazit: "Die bewegten Ladungen werden zur Seite gedrängt, bis die Gegenkraft ihrer Ladung ausgleicht. Für den Betrag gilt\n$|U_H| = B \\cdot v \\cdot b$.\nOffen ist, wie man die Geschwindigkeit bestimmt.", level: [L_SEHEN, L_UMPOLEN, E_TRENNUNG] },
    { id: "hall-abhaengig", titel: "Wovon die Spannung abhängt", niveau: "eA", lernziel: "Du zeigst, wie $U_H$ von Feld, Strom und Material abhängt.", frage: "Wovon hängt die Größe der Spannung ab?", fazit: "$|U_H|$ wächst mit $B$ und $I$. Wenige freie Ladungsträger, wie in Halbleitern, geben eine große Spannung. Offen ist, was das Vorzeichen bedeutet.", level: [L_UB, L_STROM, E_DICHTE, L_KUPFER] },
    { id: "hall-traeger", titel: "Welche Ladungen fließen", niveau: "eA", lernziel: "Du bestimmst Art und Dichte der Ladungsträger aus der Hallspannung.", frage: "Was verrät die Spannung über die Ladungsträger?", fazit: "Das Vorzeichen nennt die Ladungsart, der Betrag die Dichte. Offen ist, was ein Plättchen zum Messgerät macht.", level: [L_P, E_LOECHER, L_PROBE] },
    { id: "hall-sensor", titel: "Vom Plättchen zum Messgerät", niveau: "eA", lernziel: "Du gleichst eine Sonde ab, kalibrierst sie und misst damit.", frage: "Wie wird aus dem Plättchen ein Messgerät?", fazit: "Ein fester Strom, ein Nullabgleich und eine Eichung mit bekanntem Feld machen aus dem Plättchen eine Sonde für $B$.", level: [L_ABGLEICH, E_SENSOR, L_EICHEN] },
  ],
};

export const HALL_LEVEL: KursLevel[] = [L_SEHEN, L_UMPOLEN, L_UB, L_STROM, L_KUPFER, L_P, L_PROBE, L_ABGLEICH, L_EICHEN];
