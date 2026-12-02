// Kurs „Induktion“ (Plan, Abschnitt S10): vier Kapitel, elf Level und vier Erklär-Level (Fluss, Induktionsgesetz, Lenzsche Regel, Selbstinduktion).
//   1 Das Induktionsgesetz (gA): Vorhersage U_ind aus dem Φ-Diagramm, Vorhersage Windungszahl, Spannung auf einen Wert bringen (v, N oder B)
//   2 Messen und Generator (eA, gA): Ablesen üben (Oszilloskopbild), Kontrollreihe U gegen v (N und B konstant), Flussdichte des Magneten X, Generator auf eine Spitzenspannung bringen (f, N oder B)
//   3 Die Lenzsche Regel (gA): Vorhersage Thomson-Ring, Fehlersuche aufgeschnittener Ring (ohne Sperren)
//   4 Selbstinduktion (eA): Vorhersage Eisenkern, Zeitkonstante einstellen (R oder n) und L bestimmen
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten, der dritte zeigt den Rechenweg und nie den Zahlwert), Verständnisfrage und eine Musterlösung,
// die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K } from "./physik";

/** Flussdichte des unbekannten Magneten X (Soll des Ergebnislevels) */
export const MAGNET_X = K.bX;

/** Leiterschleife im Feld: 4 Windungen, 5 cm/s, einstellbares Feld mit 500 mT */
const SCHLEIFE = { versuch: 0, magnet: 0, B: 0.5, N: 4, v: 0.05 };
/** Thomson-Ring: geschlossener Ring, 6 V, Spule aus */
const RING = { versuch: 3, ring: 0, an: false, U0: 6 };
/** Selbstinduktion: 2000 Windungen, 10 Ω, 6 V, Spule eingeschaltet */
const SELBST = { versuch: 4, n: 2000, kern: true, Rv: 10, U0: 6, an: true };

const L_GENERATOR: KursLevel = {
  id: "ind-4-generator",
  titel: "Den Generator auf 3,0 V bringen",
  sim: "induktion",
  lernziel: "Du erkennst, dass die Spitzenspannung eines Generators proportional zur Drehfrequenz ist (gA).",
  aufgabe: "Die Spule mit 200 Windungen dreht sich im Magnetfeld von $500\\,\\mathsf{mT}$. Bringe die Induktionsspannung bis auf $3{,}0\\,\\mathsf{V}$. Dafür kannst du die Drehfrequenz, die Windungszahl der Spule und die Flussdichte verändern. Lies den Höchstwert im Diagramm ab.",
  setup: { start: { versuch: 2, magnet: 0, B: 0.5, Ng: 200, f: 1 }, gesperrt: ["versuch", "magnet"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["in-u"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "spitze", wert: 3, tol: 0.1, beschreibung: "Die Spitzenspannung ist 3,0 V (auf 0,1 V genau)" }],
  },
  tipps: [
    "Je schneller sich die Spule dreht, desto schneller ändert sich der Fluss. Welche anderen Einstellungen beeinflussen noch die Spannung? Es gibt mehr als einen Weg.",
    "Die Spitzenspannung ist proportional zu $N$, zu $B$ und zu $f$. Lies den Höchstwert beim Start im Diagramm ab. Um welchen Faktor muss er wachsen?",
    "Teile die gewünschte Spannung durch den Wert beim Start. Das Ergebnis ist der Faktor, den du auf $f$, $N$ oder $B$ verteilst, auch auf mehrere zugleich.",
  ],
  fragen: {
    vorher: "Was passiert mit der Spitzenspannung, wenn du die Drehfrequenz verdoppelst?",
    nachher: "Welche andere Einstellung liefert dieselbe Spannung? Worin unterscheiden sich die Wege im Diagramm?",
  },
  verstaendnis: {
    frage: "Du verdoppelst die Drehfrequenz. Was geschieht mit der Spitzenspannung und mit der Periodendauer?",
    optionen: [
      "Die Spitzenspannung verdoppelt sich, die Periodendauer halbiert sich.",
      "Die Spitzenspannung bleibt gleich, die Periodendauer halbiert sich.",
      "Die Spitzenspannung halbiert sich, die Periodendauer verdoppelt sich.",
    ],
    richtig: 0,
    erklaerung: "Es gilt $\\hat{U} = N \\cdot B \\cdot A \\cdot 2\\pi \\cdot f$, die Spitzenspannung wächst also mit $f$. Die Periodendauer $T = \\frac{1}{f}$ wird dabei halb so groß.",
  },
  kriterien: "$\\hat{U} = N \\cdot B \\cdot A \\cdot 2\\pi \\cdot f$ erfahren. Mehrere Wege: $f = 2{,}0\\,\\mathsf{Hz}$ (Musterlösung), $N = 400$ bei $1{,}0\\,\\mathsf{Hz}$ oder $B = 1{,}0\\,\\mathsf{T}$ bei $1{,}0\\,\\mathsf{Hz}$.",
  musterloesung: { zustand: { f: 2 } },
};

const L_FLUSSDICHTE: KursLevel = {
  id: "ind-3-flussdichte",
  titel: "Die Flussdichte des Magneten X bestimmen",
  sim: "induktion",
  lernziel: "Du bestimmst die Flussdichte eines unbekannten Magneten aus der Steigung der Geraden $\\left|U_{\\mathrm{ind}}\\right|$ gegen $v$ (eA).",
  aufgabe: "Eine Schleife der Breite $b = 4{,}0\\,\\mathsf{cm}$ fährt in das Feld des Magneten X. Zu Beginn hat sie 4 Windungen, du kannst auch eine andere Windungszahl wählen. Miss den Betrag der Induktionsspannung bei mindestens fünf Geschwindigkeiten: Übernimm jede Einstellung in die Tabelle, lies die Höhe des flachen Stücks im Oszilloskopbild ab, rechne sie mit der Angabe „mV je Kästchen“ um und trage den Betrag in mV ein. Trage $\\left|U_{\\mathrm{ind}}\\right|$ gegen $v$ auf und bestimme die Flussdichte $B$. Überlege vorher, was du bei allen Messungen festhalten musst.",
  setup: { start: { versuch: 0, magnet: 1, N: 4, v: 0.05, ablesen: 2 }, gesperrt: ["versuch", "magnet", "ablesen"], schema: false, werkzeuge: ["diagramme", "tabelle", "auswertung"], ergebnisVerbergen: true },
  anzeigen: ["in-u"],
  ziel: { typ: "ergebnis", groesse: "B", wert: MAGNET_X, relTol: 0.06, einheit: "T", auswertung: "U-v" },
  tipps: [
    "Das flache Stück der Kurve beim Eintauchen zeigt die Spannung. Zähle seine Höhe in Kästchen, die kleinen Striche sind Fünftel. Multipliziere mit der Angabe „mV je Kästchen“. Ändere danach die Geschwindigkeit, und nur diese.",
    "Beim Eintauchen gilt $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$. Bei gleichem $N$ und $B$ liegen die Messwerte auf einer Ursprungsgeraden.",
    "Die Steigung ist $N \\cdot B \\cdot b$. Löse nach $B$ auf: $B = \\frac{\\text{Steigung}}{N \\cdot b}$.",
  ],
  fragen: {
    vorher: "Wie ändert sich die Induktionsspannung, wenn du die Schleife doppelt so schnell ins Feld ziehst?",
    nachher: "Wie würde sich die Steigung der Geraden ändern, wenn du eine Schleife mit 8 Windungen nimmst?",
  },
  verstaendnis: {
    frage: "Du verdoppelst die Windungszahl der Schleife. Was geschieht mit der Steigung der Geraden $\\left|U_{\\mathrm{ind}}\\right|$ gegen $v$?",
    optionen: ["Sie wird doppelt so groß.", "Sie bleibt gleich.", "Sie wird halb so groß."],
    richtig: 0,
    erklaerung: "Die Steigung ist $N \\cdot B \\cdot b$. Sie wächst mit der Windungszahl $N$. Die Flussdichte $B$ des Magneten ändert sich dadurch nicht.",
  },
  kriterien: "Ergebnis innerhalb von 6 % von $B = 0{,}37\\,\\mathsf{T}$ (vorher 5 %: mit ehrlichem Ablesen im Raster reichen 5 % bei sehr kleinen Spannungen nicht ganz). $\\left|U_{\\mathrm{ind}}\\right|$ wird im Oszilloskopbild abgelesen (ein halber kleiner Teil Toleranz, Selbsttest: auch im ungünstigsten Fall innerhalb der Toleranz). Die Windungszahl ist frei; wechselt sie zwischen den Zeilen, meldet die Auswertung (Wächter) den Grund und rechnet nicht.",
  musterloesung: { messreihe: [0.02, 0.04, 0.06, 0.08, 0.1, 0.12].map((v) => ({ v })) },
};

const L_PHI: KursLevel = {
  id: "ind-phi-vorhersage",
  titel: "Vorhersage: Spannung aus dem Fluss-Diagramm",
  sim: "induktion",
  lernziel: "Du sagst aus dem Fluss-Diagramm den Verlauf der Induktionsspannung voraus: Sie folgt der Steigung von $\\Phi$ (gA).",
  aufgabe: "Eine Leiterschleife wird mit gleichbleibender Geschwindigkeit durch ein Magnetfeld gezogen: erst hinein, dann auf der anderen Seite wieder hinaus. Der Fluss $\\Phi$ steigt zuerst gleichmäßig, bleibt dann konstant und sinkt am Ende gleichmäßig. Entscheide zuerst, wie die Induktionsspannung $U_{\\mathrm{ind}}$ verläuft. Schau dir dann Fluss und Spannung im Versuch an und begründe.",
  setup: { start: { ...SCHLEIFE }, gesperrt: ["versuch", "magnet", "B", "N", "v"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["in-phi", "in-u"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie verläuft $U_{\\mathrm{ind}}$ über die Zeit?",
      optionen: [
        "Sie sieht aus wie der Fluss: erst Anstieg, dann konstant, dann Abfall.",
        "Erst konstant, dann null, dann konstant mit umgekehrtem Vorzeichen.",
        "Sie ist konstant und groß, solange die Schleife im Feld liegt, und sonst null.",
      ],
      richtig: 1,
    },
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Spannung ist proportional zum Fluss: Wo $\\Phi$ groß ist, ist auch $U_{\\mathrm{ind}}$ groß.",
        "$U_{\\mathrm{ind}}$ folgt der Steigung von $\\Phi$: Ein ansteigendes oder fallendes Stück im Diagramm gibt eine konstante Spannung, ein waagrechtes Stück gibt null.",
        "Die Spannung entsteht durch das Magnetfeld selbst, solange die Schleife im Feld liegt, auch ohne Änderung des Flusses.",
      ],
      richtig: 1,
      erklaerung: "Nicht der Fluss selbst, sondern seine Änderung erzeugt die Spannung. Im mittleren Abschnitt ist der Fluss groß, aber konstant, deshalb ist dort $U_{\\mathrm{ind}} = 0$.",
    },
  },
  tipps: [
    "Schau im Diagramm auf die Steigung der Kurve für den Fluss. Wo ist sie steil, wo waagrecht?",
    "Eine Spannung wird nur induziert, wenn sich der Fluss ändert. Solange er konstant ist, ist sie null, auch wenn der Fluss groß ist.",
    "Das Induktionsgesetz $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ macht aus der Steigung von $\\Phi$ die Spannung. Lies die Steigung in jedem Abschnitt ab und setze sie ein.",
  ],
  verstaendnis: {
    frage: "Die Schleife fährt wieder aus dem Feld. Warum hat die Spannung jetzt das umgekehrte Vorzeichen?",
    optionen: [
      "Der Fluss nimmt jetzt ab, also ist $\\frac{\\Delta \\Phi}{\\Delta t}$ negativ.",
      "Außerhalb des Magneten zeigt das Feld in die Gegenrichtung, deshalb kehrt sich die Spannung um.",
      "Die Schleife verlässt das Feld, deshalb ändert sich die Richtung der Geschwindigkeit.",
    ],
    richtig: 0,
    erklaerung: "Beim Hineinfahren wächst der Fluss, beim Herausfahren sinkt er. Die Steigung von $\\Phi$ wechselt ihr Vorzeichen, also auch $U_{\\mathrm{ind}}$.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: Spannung sei proportional zum Fluss statt zu seiner Änderung (Format diagramm-umwandeln).",
  musterloesung: { vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_WINDUNGEN: KursLevel = {
  id: "ind-windungen",
  titel: "Vorhersage: Doppelte Windungszahl",
  sim: "induktion",
  lernziel: "Du sagst voraus, wie die Induktionsspannung von der Windungszahl abhängt (gA).",
  aufgabe: "Die Schleife hat 4 Windungen und fährt mit $5\\,\\mathsf{\\frac{cm}{s}}$ ins Feld. Du ersetzt sie durch eine gleich große Schleife mit 8 Windungen. Entscheide zuerst, was mit der Spannung im Feld geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...SCHLEIFE }, gesperrt: ["versuch", "magnet", "B", "v"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["in-u"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit der Spannung, wenn die Schleife 8 statt 4 Windungen hat?",
      optionen: ["Sie wird halb so groß.", "Sie bleibt gleich.", "Sie wird doppelt so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "plateau", wert: 0.008, tol: 2e-4, beschreibung: "Du hast die Schleife mit 8 Windungen gewählt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Mit mehr Windungen wird das Magnetfeld im Inneren der Schleife stärker, deshalb wächst der Fluss und damit die Spannung.",
        "Die Spannung hängt nur vom Magnetfeld und von der Geschwindigkeit ab, nicht von der Schleife.",
        "Jede Windung liefert dieselbe Spannung, und die Spannungen addieren sich: $U_{\\mathrm{ind}} \\sim N$.",
      ],
      richtig: 2,
      erklaerung: "Im Induktionsgesetz $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ steht $N$ als Faktor. Jede Windung wird vom gleichen Fluss durchsetzt.",
    },
  },
  tipps: [
    "Wähle bei „Windungen der Schleife“ die 8 und vergleiche den Höchstwert der Spannung im Diagramm mit vorher.",
    "Jede Windung ist eine kleine Schleife, die mit den anderen in Reihe liegt. Was geschieht mit den Spannungen, wenn man Spannungsquellen hintereinander schaltet?",
    "Im Induktionsgesetz $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ steht $N$ als Faktor. Setze $N = 8$ statt $N = 4$ ein und vergleiche.",
  ],
  verstaendnis: {
    frage: "Wie schnell musst du eine Schleife mit 2 Windungen ziehen, damit sie dieselbe Spannung liefert wie die mit 4 Windungen bei $5\\,\\mathsf{\\frac{cm}{s}}$?",
    optionen: ["Gleich schnell.", "Doppelt so schnell.", "Halb so schnell."],
    richtig: 1,
    erklaerung: "Mit halb so vielen Windungen fehlt der Faktor 2 in $N$. Den holst du mit der doppelten Geschwindigkeit wieder herein, denn $U_{\\mathrm{ind}} \\sim N \\cdot v$.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung.",
  musterloesung: { zustand: { N: 8 }, vorhersage: { wahl: 2, begruendung: 2 } },
};

const L_GESCHWINDIGKEIT: KursLevel = {
  id: "ind-geschwindigkeit",
  titel: "Die Spannung über die Geschwindigkeit einstellen",
  sim: "induktion",
  lernziel: "Du erkennst, dass die Induktionsspannung proportional zur Geschwindigkeit ist, mit der sich die Fläche im Feld ändert (gA).",
  aufgabe: "Die Schleife mit 4 Windungen fährt in ein Feld von $500\\,\\mathsf{mT}$. Bringe die Spannung im Feld auf $12\\,\\mathsf{mV}$. Dafür kannst du die Geschwindigkeit, die Windungszahl und die Flussdichte verändern. Lies die Spannung im Diagramm ab.",
  setup: { start: { ...SCHLEIFE }, gesperrt: ["versuch", "magnet"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["in-u"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "plateau", wert: 0.012, tol: 2e-4, beschreibung: "Die Spannung im Feld beträgt 12 mV (auf 0,2 mV genau)" }],
  },
  tipps: [
    "Im Induktionsgesetz stehen mehrere Größen, die du verändern kannst. Welche vergrößern die Spannung? Es gibt mehr als einen Weg.",
    "Die Spannung im Feld ist proportional zu $v$, zu $N$ und zu $B$. Lies zuerst die Spannung beim Startwert im Diagramm ab und vergleiche sie mit dem Ziel. Um welchen Faktor muss sie wachsen?",
    "Der Faktor $\\frac{U_{\\mathrm{neu}}}{U_{\\mathrm{alt}}}$ gehört auf die Größe, die du änderst. Für $v$ gilt $v_{\\mathrm{neu}} = v_{\\mathrm{alt}} \\cdot \\frac{U_{\\mathrm{neu}}}{U_{\\mathrm{alt}}}$, für $N$ und $B$ genauso. Du kannst den Faktor auch auf zwei Größen verteilen.",
  ],
  fragen: {
    vorher: "Was passiert mit der Spannung, wenn die Schleife dreimal so schnell ins Feld fährt?",
    nachher: "Welche Kombination von $v$, $N$ und $B$ verdoppelt die Spannung? Nenne zwei verschiedene.",
  },
  verstaendnis: {
    frage: "Du ziehst die Schleife doppelt so schnell durch das Feld. Was geschieht mit der Spannung und mit der Dauer des Vorgangs?",
    optionen: [
      "Die Spannung ist doppelt so groß, und der Vorgang dauert halb so lang.",
      "Die Spannung ist doppelt so groß, und der Vorgang dauert gleich lang.",
      "Die Spannung bleibt gleich, und der Vorgang dauert halb so lang.",
    ],
    richtig: 0,
    erklaerung: "Der Fluss ändert sich insgesamt um denselben Betrag, aber in halber Zeit. Deshalb ändert er sich doppelt so schnell, und $U_{\\mathrm{ind}}$ ist doppelt so groß.",
  },
  kriterien: "$U_{\\mathrm{ind}} = N \\cdot B \\cdot b \\cdot v$ erfahren. Mehrere Wege: $v = 15\\,\\mathsf{\\frac{cm}{s}}$ (Musterlösung), $N = 8$ mit $B = 750\\,\\mathsf{mT}$ oder andere Kombinationen.",
  musterloesung: { zustand: { v: 0.15 } },
};

const L_LENZ: KursLevel = {
  id: "ind-lenz-vorhersage",
  titel: "Vorhersage: Der Thomson-Ring",
  sim: "induktion",
  lernziel: "Du wendest die Lenzsche Regel an und erklärst, warum der geschlossene Ring beim Einschalten der Spule wegspringt (gA).",
  aufgabe: "Ein geschlossener Metallring liegt auf dem Eisenkern einer Spule. Du schaltest die Spule ein. Entscheide zuerst, was mit dem Ring geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...RING }, gesperrt: ["versuch", "ring", "U0"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit dem Ring, wenn du die Spule einschaltest?",
      optionen: ["Er bleibt liegen.", "Er springt vom Kern weg.", "Er wird fest auf den Kern gezogen."],
      richtig: 1,
    },
    versuch: [{ groesse: "ringSpringt", ist: true, beschreibung: "Du hast die Spule eingeschaltet" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Eisenkern wird zum Magneten und stößt den Ring ab, denn gleichnamige Pole stoßen sich ab.",
        "Der Strom aus der Spule fließt auch durch den Ring, sein Magnetfeld stößt den Ring ab.",
        "Der wachsende Fluss im Ring wird durch den induzierten Strom bekämpft. Dessen Gegenfeld stößt den Ring ab.",
      ],
      richtig: 2,
      erklaerung: "Das ist die Lenzsche Regel: Die Induktionsspannung wirkt ihrer Ursache, der Flussänderung, entgegen. Das Gegenfeld des Ringstroms stößt den Ring vom Spulenfeld ab.",
    },
  },
  tipps: [
    "Beobachte den Ring beim Einschalten und lies die Schritte, die unter der Szene stehen.",
    "Beim Einschalten wächst der Fluss durch den Ring. Nach der Lenzschen Regel wirkt der induzierte Strom dieser Änderung entgegen.",
    "Das Minuszeichen in $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ steht für die Gegenwirkung. Der Ringstrom erzeugt ein Feld, das dem Spulenfeld entgegenzeigt. Überlege, ob sich entgegengesetzte Felder anziehen oder abstoßen.",
  ],
  verstaendnis: {
    frage: "Was sagt die Lenzsche Regel über die Induktionsspannung?",
    optionen: [
      "Sie wirkt ihrer Ursache, der Flussänderung, entgegen.",
      "Sie wirkt in die gleiche Richtung wie die Flussänderung.",
      "Sie hängt nur von der Stärke des Flusses ab, nicht von seiner Änderung.",
    ],
    richtig: 0,
    erklaerung: "Der induzierte Strom will die Änderung des Flusses bremsen. Das Minuszeichen im Induktionsgesetz drückt dies aus.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: Der Strom der Spule fließe durch den Ring. Die Sprunghöhe im Modell hängt von der Spannung der Quelle ab.",
  musterloesung: { zustand: { an: true }, vorhersage: { wahl: 1, begruendung: 2 } },
};

const L_RING_FEHLER: KursLevel = {
  id: "ind-lenz-fehlersuche",
  titel: "Fehlersuche: Der Ring springt nicht",
  sim: "induktion",
  lernziel: "Du erkennst, dass die Gegenwirkung nach Lenz einen geschlossenen Ring braucht, und findest den Fehler durch Beobachten und Ausprobieren (gA).",
  aufgabe: "Du schaltest die Spule ein, aber der Ring auf dem Eisenkern springt nicht weg. Eine Einstellung ist falsch. Finde sie, korrigiere sie und nenne den Fehler.",
  setup: { start: { ...RING, ring: 1, an: true }, gesperrt: ["versuch"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: [],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [{ groesse: "ringSpringt", ist: true, beschreibung: "Der Ring springt vom Kern weg" }],
    ursache: {
      frage: "Was war falsch eingestellt?",
      optionen: [
        "Die Spannung der Quelle war zu klein, deshalb war das Magnetfeld zu schwach.",
        "Der Ring war aufgeschnitten, deshalb konnte kein Strom im Ring fließen.",
        "Die Spule wurde zu langsam eingeschaltet, deshalb änderte sich der Fluss kaum.",
        "Der Ring war zu schwer, deshalb konnte ihn das Magnetfeld nicht wegschleudern.",
      ],
      richtig: 1,
      erklaerung: "Im aufgeschnittenen Ring wird zwar eine Spannung induziert, aber ohne geschlossenen Stromkreis fließt kein Strom. Ohne Strom gibt es kein Gegenfeld und keine Kraft.",
    },
  },
  tipps: [
    "Probiere die Einstellungen nacheinander aus und beobachte nach jeder Änderung den Ring. Bei welcher Einstellung passiert etwas, bei welcher nicht?",
    "Vergleiche den Ring mit dem Ring im Vorhersage-Level, der gesprungen ist. Was ist im Bild anders?",
    "Der Strom im Ring ist $I = \\frac{U_{\\mathrm{ind}}}{R}$. Für welchen Zustand des Rings ist der Widerstand unendlich groß, sodass $I = 0$ gilt?",
  ],
  verstaendnis: {
    frage: "Du ersetzt den Metallring durch einen geschlossenen Ring aus Kunststoff. Was passiert beim Einschalten?",
    optionen: ["Er springt höher, denn Kunststoff ist leichter.", "Er bleibt liegen, im Kunststoff fließt kein Strom.", "Er springt gleich hoch, denn die Spannung wird ebenso induziert."],
    richtig: 1,
    erklaerung: "Kunststoff leitet nicht. Es wird eine Spannung induziert, aber es fließt kein Strom, der ein Gegenfeld aufbauen könnte.",
  },
  kriterien: "Fehler: Ring aufgeschnitten. Alle Regler außer dem Versuch sind frei (Ring, Spule, Spannung); der Eindeutigkeitstest stellt sicher, dass nur der Ring das Ziel erreicht. Der Zusammenhang ist die Voraussetzung für die Lenzsche Regel im Ring.",
  musterloesung: { zustand: { ring: 0 }, ursache: 1 },
};

const L_SELBST_KERN: KursLevel = {
  id: "ind-selbst-kern",
  titel: "Vorhersage: Einschalten mit Eisenkern",
  sim: "induktion",
  lernziel: "Du erkennst, dass die Induktivität das Einschalten verlangsamt: Die Zeitkonstante $\\tau = \\frac{L}{R}$ wächst mit $L$ (eA).",
  aufgabe: "Du schaltest eine Spule mit 2000 Windungen und $10\\,\\mathsf{\\Omega}$ Gesamtwiderstand ein. Der Strom steigt nicht sofort auf seinen Endwert, denn die Spule induziert eine Gegenspannung. Jetzt schiebst du den Eisenkern in die Spule. Er macht die Induktivität $L$ achtmal so groß. Entscheide zuerst, wie sich der Anstieg des Stroms verändert. Probiere es dann aus und begründe.",
  setup: { start: { ...SELBST, kern: false }, gesperrt: ["versuch", "n", "Rv", "U0", "an"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["sl-i"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie verändert der Kern den Anstieg des Stroms?",
      optionen: ["Der Strom steigt schneller auf den Endwert.", "Der Strom steigt gleich schnell.", "Der Strom steigt langsamer auf den Endwert."],
      richtig: 2,
    },
    versuch: [{ groesse: "tau", wert: 0.02413, tol: 5e-4, beschreibung: "Der Eisenkern steckt in der Spule" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Eisenkern erhöht den Widerstand der Spule, deshalb fließt weniger Strom und der Anstieg verläuft flacher.",
        "Mehr $L$ gibt mehr Gegenspannung beim Einschalten, $\\tau = \\frac{L}{R}$ wächst, der Endwert bleibt.",
        "Der Kern ändert nur das Magnetfeld in der Spule, am Strom und an der Zeit ändert sich nichts.",
      ],
      richtig: 1,
      erklaerung: "Die Spule widersetzt sich der Stromänderung umso stärker, je größer $L$ ist. Der Strom erreicht denselben Endwert, braucht aber achtmal so lange.",
    },
  },
  tipps: [
    "Schau dir die Kurve des Stroms vor und nach dem Einschieben des Kerns an. Wann erreicht der Strom welchen Wert?",
    "Beim Einschalten wächst der Strom, und die Spule induziert eine Gegenspannung, die diesem Wachstum entgegenwirkt. Wovon hängt ab, wie stark sie ist?",
    "Die Zeitkonstante ist $\\tau = \\frac{L}{R}$. Setze für $L$ das Achtfache ein, $R$ bleibt gleich, und vergleiche $\\tau_{\\mathrm{neu}}$ mit $\\tau_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Wie verändert der Eisenkern den Endwert des Stroms nach langer Zeit?",
    optionen: ["Gar nicht, nur die Zeit bis dorthin ändert sich.", "Der Endwert wird achtmal so groß, weil $L$ achtmal so groß ist.", "Der Endwert wird achtmal so klein, weil die Gegenspannung wächst."],
    richtig: 0,
    erklaerung: "Nach langer Zeit ändert sich der Strom nicht mehr, die Gegenspannung ist null. Dann gilt nur noch $I = \\frac{U_{0}}{R}$, unabhängig von $L$.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Zeitkonstante ohne Kern etwa $3{,}0\\,\\mathsf{ms}$, mit Kern etwa $24\\,\\mathsf{ms}$. Der Faktor 8 des Kerns ist eine Modellannahme.",
  musterloesung: { zustand: { kern: true }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_SELBST_TAU: KursLevel = {
  id: "ind-selbst-tau",
  titel: "Die Zeitkonstante einstellen und L bestimmen",
  sim: "induktion",
  lernziel: "Du stellst die Zeitkonstante $\\tau = \\frac{L}{R}$ über den Widerstand oder über die Spule ein und bestimmst daraus die Induktivität $L$ der Spule (eA).",
  aufgabe: "Die Spule hat 2000 Windungen und den Eisenkern. Du schaltest sie ein. Bringe die Zeitkonstante auf etwa $6\\,\\mathsf{ms}$. Dafür kannst du den Widerstand im Kreis, die Windungszahl und den Eisenkern verändern. Die Zeitkonstante steht unter dem Diagramm.",
  setup: { start: { ...SELBST }, gesperrt: ["versuch", "U0", "an"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["sl-i", "sl-u"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "tau", wert: 0.006, tol: 3e-4, beschreibung: "Die Zeitkonstante beträgt 6 ms (auf 0,3 ms genau)" }],
  },
  tipps: [
    "Die Zeitkonstante ist $\\tau = \\frac{L}{R}$. Welche Regler verändern $L$, welcher verändert $R$? Es gibt mehr als einen Weg.",
    "Du willst $\\tau$ verkleinern. Das geht über ein größeres $R$ im Nenner oder über ein kleineres $L$. Um welchen Faktor muss $\\tau$ kleiner werden als beim Start?",
    "Bei gleichem $L$ gilt $R_{\\mathrm{neu}} = R_{\\mathrm{alt}} \\cdot \\frac{\\tau_{\\mathrm{alt}}}{\\tau_{\\mathrm{neu}}}$. Bei gleichem $R$ gilt $L_{\\mathrm{neu}} = L_{\\mathrm{alt}} \\cdot \\frac{\\tau_{\\mathrm{neu}}}{\\tau_{\\mathrm{alt}}}$, und $L$ ist proportional zu $n^{2}$. Der Regler für $R$ stellt Vielfache von $5\\,\\mathsf{\\Omega}$ ein.",
  ],
  fragen: {
    vorher: "Was geschieht mit der Zeitkonstante, wenn du den Widerstand verdoppelst?",
    nachher: "Welchen zweiten Weg gibt es, und was ändert er an der Induktivität $L$ und am Endwert des Stroms?",
  },
  verstaendnis: {
    frage: "Bei $R = 20\\,\\mathsf{\\Omega}$ zeigt das Diagramm eine Zeitkonstante von $12\\,\\mathsf{ms}$. Wie groß ist die Induktivität $L$ der Spule?",
    optionen: ["Etwa $0{,}24\\,\\mathsf{H}$.", "Etwa $0{,}6\\,\\mathsf{mH}$.", "Etwa $2{,}4\\,\\mathsf{H}$."],
    richtig: 0,
    erklaerung: "Aus $\\tau = \\frac{L}{R}$ folgt $L = \\tau \\cdot R$. Mit $12\\,\\mathsf{ms}$ und $20\\,\\mathsf{\\Omega}$ ist das etwa $0{,}24\\,\\mathsf{H}$.",
  },
  kriterien: "Start $R = 10\\,\\mathsf{\\Omega}$ mit $\\tau = 24\\,\\mathsf{ms}$, also $L = 0{,}24\\,\\mathsf{H}$. Zwei Wege zu $6\\,\\mathsf{ms}$: $R = 40\\,\\mathsf{\\Omega}$ (Musterlösung) oder 1000 Windungen bei $R = 10\\,\\mathsf{\\Omega}$ ($L$ viertelt sich, denn $L \\sim n^{2}$).",
  musterloesung: { zustand: { Rv: 40 } },
};

const L_KONTROLLE: KursLevel = {
  id: "ind-5-kontrollreihe-v",
  titel: "Messreihe: Spannung gegen Geschwindigkeit",
  sim: "induktion",
  lernziel: "Du hältst bei einer Messreihe die übrigen Größen fest und erkennst, dass die Induktionsspannung proportional zur Geschwindigkeit ist (eA).",
  aufgabe: "Eine Schleife fährt in ein Feld, das du einstellen kannst. Du kannst Geschwindigkeit, Windungszahl und Flussdichte verändern. Wie hängt der Betrag der Induktionsspannung von der Geschwindigkeit ab? Miss ihn bei mindestens fünf Geschwindigkeiten zwischen $2\\,\\mathsf{\\frac{cm}{s}}$ und $14\\,\\mathsf{\\frac{cm}{s}}$: Übernimm jede Einstellung in die Tabelle, lies die Höhe des flachen Stücks im Oszilloskopbild ab und trage den Betrag in mV ein. Alles andere muss bei allen Messungen gleich bleiben.",
  setup: { start: { ...SCHLEIFE, ablesen: 2 }, gesperrt: ["versuch", "magnet", "ablesen"], schema: false, werkzeuge: ["diagramme", "tabelle", "auswertung"], auswertungen: ["U-v"] },
  anzeigen: ["in-u"],
  ziel: {
    typ: "kontrollreihe",
    spalte: "v",
    von: 0.02,
    bis: 0.14,
    n: 5,
    beschreibung: "Miss mindestens fünf Geschwindigkeiten von 2 cm/s bis 14 cm/s bei gleicher Windungszahl und gleicher Flussdichte",
    konstant: ["N"],
    konstantEinstellung: ["B"],
  },
  tipps: [
    "Du willst wissen, wie die Spannung von der Geschwindigkeit abhängt. Welche anderen Größen kannst du verändern, und was passiert mit deiner Aussage, wenn du sie zwischen den Messungen auch änderst?",
    "Halte Windungszahl und Flussdichte fest und ändere nur die Geschwindigkeit. Lies das flache Stück der Kurve beim Eintauchen ab: Kästchen mal „mV je Kästchen“.",
    "Beim Eintauchen gilt $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$. Bei festem $N$ und $B$ ist das eine Ursprungsgerade in $v$. Die Auswertung zeigt dir ihre Steigung.",
  ],
  fragen: {
    vorher: "Was erwartest du für die Spannung, wenn die Schleife doppelt so schnell fährt, und woran erkennst du es in der Tabelle?",
    nachher: "Was wäre passiert, wenn du bei einer Messung zusätzlich die Windungszahl geändert hättest?",
  },
  verstaendnis: {
    frage: "Du fährst mit der doppelten Geschwindigkeit ins Feld und änderst nichts sonst. Wie ändert sich der Betrag von $U_{\\mathrm{ind}}$?",
    optionen: [
      "Er wird doppelt so groß, denn der Fluss ändert sich doppelt so schnell.",
      "Er bleibt gleich, denn der Fluss ändert sich insgesamt um denselben Betrag.",
      "Er wird halb so groß, denn der Vorgang dauert nur halb so lang.",
    ],
    richtig: 0,
    erklaerung: "Der Fluss ändert sich insgesamt um denselben Betrag, aber in halber Zeit. Die Änderungsrate $\\frac{\\Delta \\Phi}{\\Delta t}$ ist doppelt so groß, also auch $\\left|U_{\\mathrm{ind}}\\right|$.",
  },
  kriterien: "Variablenkontrolle: nur $v$ ändern, $N$ und $B$ konstant (Tabelle und Einstellung der Zeile werden geprüft). Musterlösung: fünf Geschwindigkeiten von $2\\,\\mathsf{\\frac{cm}{s}}$ bis $10\\,\\mathsf{\\frac{cm}{s}}$. Die Spannung wird im Oszilloskopbild abgelesen (halber kleiner Teil Toleranz).",
  musterloesung: { messreihe: [0.02, 0.04, 0.06, 0.08, 0.1].map((v) => ({ v })) },
};

const L_ABLESEN: KursLevel = {
  id: "ind-6-ablesen-ueben",
  titel: "Ablesen üben: Spannung im Oszilloskopbild",
  sim: "induktion",
  lernziel: "Du liest eine Spannung im Oszilloskopbild mit Raster ab: Du zählst die Höhe in Kästchen und rechnest mit „mV je Kästchen“ um (gA).",
  aufgabe: "Die Spannung der Leiterschleife zeigt ein Oszilloskop. Eine Zahl steht nirgends, nur die Kurve im Raster. Stelle nacheinander drei verschiedene Geschwindigkeiten ein. Übernimm jede Einstellung in die Tabelle und lies die Höhe des flachen Stücks beim Eintauchen ab. Die kleinen Striche teilen ein Kästchen in fünf Teile. Rechne die Höhe mit der Angabe „mV je Kästchen“ über dem Bild um und trage den Betrag in mV ein.",
  setup: { start: { ...SCHLEIFE, ablesen: 1 }, gesperrt: ["versuch", "magnet", "B", "N", "ablesen"], schema: false, werkzeuge: ["diagramme", "tabelle"] },
  anzeigen: ["in-u"],
  ziel: { typ: "messreihe", spalte: "v", von: 0.01, bis: 0.2, n: 3, beschreibung: "Drei abgelesene Spannungen bei verschiedenen Geschwindigkeiten" },
  tipps: [
    "Das flache Stück der Kurve beim Eintauchen zeigt die Spannung. Die gelbe Hilfslinie führt von der Kurve zum linken Rand, wo die kleinen Striche stehen.",
    "Zähle die Kästchen von der Mittellinie bis zur Hilfslinie und ergänze die kleinen Fünftel. Multipliziere die Zahl der Kästchen mit der Angabe „mV je Kästchen“ über dem Bild.",
    "Die Kurve liegt unter der Mittellinie, die Spannung ist beim Eintauchen negativ. Du trägst den Betrag ein, also ohne Vorzeichen, zum Beispiel 3,2.",
  ],
  fragen: { vorher: "Was erwartest du für die Höhe des flachen Stücks, wenn die Schleife doppelt so schnell ins Feld fährt?" },
  verstaendnis: {
    frage: "Das flache Stück liegt 3 Kästchen unter der Mittellinie. Unter dem Bild steht „$2\\,\\mathsf{mV}$ je Kästchen“. Welchen Betrag trägst du ein?",
    optionen: ["$6\\,\\mathsf{mV}$", "$1{,}5\\,\\mathsf{mV}$", "$3\\,\\mathsf{mV}$"],
    richtig: 0,
    erklaerung: "Jedes Kästchen sind $2\\,\\mathsf{mV}$. Bei 3 Kästchen ist der Betrag $3 \\cdot 2\\,\\mathsf{mV} = 6\\,\\mathsf{mV}$. Das Vorzeichen lässt du weg, denn die Tabelle will den Betrag.",
  },
  kriterien: "Einstieg in das Messen: Die Spannung steht nicht mehr in der Tabelle und nicht im Kasten, das Kind liest das Oszilloskopbild ab. Eine Hilfslinie führt vom flachen Stück zum Rand mit den kleinen Strichen, die Toleranz sind zwei kleine Teile (später ohne Hilfslinie ein halber). Das Gerät wählt „mV je Kästchen“ selbst. Windungszahl und Flussdichte sind fest, nur $v$ ändert sich.",
  musterloesung: { messreihe: [0.04, 0.08, 0.12].map((v) => ({ v })) },
};

/** Erklär-Level: ruhige Lese-Seiten zwischen den Simulations-Leveln (erst ausprobieren oder vorhersagen, dann erklären, dann messen). Ids der Widgets: erklaer.ids.ts */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "induktion-e-fluss",
    titel: "Der magnetische Fluss",
    lernziel: "Du erklärst, was der magnetische Fluss $\\Phi$ angibt, und berechnest ihn aus $B$, der Fläche und dem Winkel.",
    bloecke: [
      { typ: "text", text: "Im Level „Vorhersage: Spannung aus dem Fluss-Diagramm“ hast du das Diagramm des Flusses $\\Phi$ gesehen. Aber was ist dieser Fluss eigentlich?\nDer magnetische Fluss sagt, wie viel Magnetfeld durch eine Fläche hindurchtritt. Denk an Feldlinien: Je mehr Feldlinien durch die Schleife gehen, desto größer ist der Fluss. Steht die Fläche senkrecht zum Feld, gilt:" },
      { typ: "formel", tex: "\\Phi = B \\cdot A", text: "$\\Phi$ ist der magnetische Fluss, $B$ die magnetische Flussdichte (die Stärke des Feldes) und $A$ die Fläche der Schleife. Die Einheit ist das Weber: $1\\,\\mathsf{Wb} = 1\\,\\mathsf{T \\cdot m^{2}}$." },
      { typ: "text", text: "Oft steht die Fläche aber schief zum Feld. Dann zählt nur der Teil der Fläche, der senkrecht zu den Feldlinien steht. Er ist der Schatten der Fläche auf einem Schirm senkrecht zum Feld. Drehe die Schleife und beobachte ihn:" },
      { typ: "bild", bild: "induktion-fluss", unterschrift: "Stell den Winkel $\\alpha$ ein. $n$ ist die Flächennormale, eine Senkrechte auf der Fläche. Die Schleife ist von der Seite gezeichnet, ihr Schatten ist die wirksame Fläche. Rechts siehst du $\\Phi$ gegen $\\alpha$: eine Kosinuskurve. Die Zahlen gehören zur Generatorspule aus dem Versuch, $B = 0{,}5\\,\\mathsf{T}$ und $A = 24\\,\\mathsf{cm^{2}}$." },
      { typ: "formel", tex: "\\Phi = B \\cdot A \\cdot \\cos(\\alpha)", text: "$\\alpha$ ist der Winkel zwischen dem Feld $B$ und der Flächennormale $n$. Bei $\\alpha = 0^{\\circ}$ ist der Fluss am größten, bei $\\alpha = 90^{\\circ}$ ist er null. Bei $\\alpha > 90^{\\circ}$ ist er negativ: Das Feld tritt von der anderen Seite durch die Fläche." },
      { typ: "merke", text: "Der Fluss $\\Phi = B \\cdot A \\cdot \\cos(\\alpha)$ kann sich auf drei Arten ändern:\n1. $B$ ändert sich, zum Beispiel wächst der Strom in einer Feldspule.\n2. $A$ ändert sich, zum Beispiel fährt eine Schleife ins Feld und die Fläche im Feld wächst.\n3. $\\alpha$ ändert sich, zum Beispiel dreht sich eine Spule im Feld wie im Generator.\nDie Spannung entsteht erst bei einer Änderung des Flusses. Wie genau, zeigt das Level „Das Induktionsgesetz“." },
    ],
    fragen: [
      {
        frage: "Die Normale einer Schleife steht senkrecht zum Feld, also $\\alpha = 90^{\\circ}$. Wie groß ist der Fluss?",
        optionen: [
          "Am größten, denn bei $90^{\\circ}$ steht die Schleife senkrecht zum Feld.",
          "Null, denn keine Feldlinie tritt durch die Fläche: $\\cos(90^{\\circ}) = 0$.",
          "$\\Phi = B \\cdot A$, denn die Fläche bleibt beim Drehen gleich groß.",
        ],
        richtig: 1,
        erklaerung: "Der Winkel $\\alpha$ liegt zwischen Feld und Flächennormale, nicht zwischen Feld und Fläche. Bei $\\alpha = 90^{\\circ}$ liegt die Fläche parallel zu den Feldlinien, ihr Schatten senkrecht zum Feld ist null. Die Fläche selbst bleibt gleich groß, aber für den Fluss zählt nur der Teil senkrecht zum Feld.",
      },
      {
        frage: "Eine Schleife liegt ganz in einem gleichmäßigen Feld und wird nur verschoben, ohne sich zu drehen. Was geschieht mit dem Fluss?",
        optionen: [
          "Er ändert sich, denn eine bewegte Schleife erfährt immer eine Flussänderung.",
          "Er wird kleiner, denn bei der Bewegung gehen Feldlinien verloren.",
          "Er bleibt gleich, denn $B$, $A$ und $\\alpha$ ändern sich nicht.",
        ],
        richtig: 2,
        erklaerung: "Der Fluss ändert sich nur, wenn sich $B$, $A$ oder $\\alpha$ ändern. Bewegung allein genügt nicht. Im gleichmäßigen Feld ändert das Verschieben keine der drei Größen. Erst am Rand des Feldes ändert sich die Fläche im Feld, dann ändert sich auch der Fluss.",
      },
    ],
    kriterien: "Fluss als Maß für die Feldlinien durch eine Fläche, $\\Phi = B \\cdot A \\cdot \\cos(\\alpha)$ mit $\\alpha$ zwischen $B$ und der Flächennormale. Das Widget nutzt die Zahlen der Generatorspule ($B = 0{,}5\\,\\mathsf{T}$, $A = 24\\,\\mathsf{cm^{2}}$). Typische Fehlvorstellung: $\\alpha$ sei der Winkel zwischen Feld und Fläche. Die drei Arten der Flussänderung ($B$, $A$, $\\alpha$) bereiten das Induktionsgesetz, die Feldspule und den Generator vor.",
  },
  {
    art: "erklaeren",
    id: "induktion-e-gesetz",
    titel: "Das Induktionsgesetz",
    lernziel: "Du erklärst, warum die Induktionsspannung der Steigung des Flusses folgt, und berechnest sie mit $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$.",
    bloecke: [
      { typ: "text", text: "Im Level „Vorhersage: Doppelte Windungszahl“ hast du gesehen, dass die Spannung mit der Windungszahl wächst. Jetzt kommt der Rest des Gesetzes. Im Fluss-Diagramm hast du gesehen: Nicht der Fluss selbst erzeugt die Spannung, sondern seine Änderung. Ein steiles Stück im Diagramm gibt eine große Spannung, ein waagrechtes Stück gibt null.\nBeobachte das an der Schleife, die durch ein Feld fährt:" },
      { typ: "bild", bild: "induktion-schleife", unterschrift: "Stell die Zeit ein und wähle die Windungszahl. Die Zahlen sind die des Versuchs: $B = 0{,}5\\,\\mathsf{T}$, die Schleife ist $6\\,\\mathsf{cm}$ lang und $4\\,\\mathsf{cm}$ breit, $v = 5\\,\\mathsf{\\frac{cm}{s}}$. Die farbige Fläche ist der Teil der Schleife im Feld. Warum die Spannung erst negativ und dann positiv ist, erklärt das Level „Die Richtung des Induktionsstroms“." },
      { typ: "formel", tex: "U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}", text: "$N$ ist die Windungszahl: Jede Windung liefert dieselbe Spannung, und die Spannungen addieren sich. $\\frac{\\Delta \\Phi}{\\Delta t}$ ist die Änderungsrate des Flusses durch eine Windung, also die Steigung im Fluss-Diagramm. Das Minuszeichen steht für die Gegenwirkung. Die Einheit passt: $1\\,\\mathsf{V} = 1\\,\\mathsf{\\frac{Wb}{s}}$." },
      { typ: "text", text: "Jetzt rechnest du die Schleife durch. Beim Eintauchen schiebt die Schleife ihre Breite $b$ mit der Geschwindigkeit $v$ ins Feld. In der Zeit $\\Delta t$ kommt die Fläche $\\Delta A = b \\cdot v \\cdot \\Delta t$ dazu. Das Feld $B$ bleibt gleich, also wächst der Fluss um $\\Delta \\Phi = B \\cdot b \\cdot v \\cdot \\Delta t$. Setzt du das ein, fällt $\\Delta t$ heraus:" },
      { typ: "formel", tex: "\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v", text: "$b$ ist die Breite der Schleife quer zur Bewegung, $v$ ihre Geschwindigkeit. Für eine einzelne Seite, einen bewegten Leiter der Länge $l$ im Feld, gilt $U = B \\cdot l \\cdot v$. Mit dieser Formel bestimmst du im Level „Die Flussdichte des Magneten X bestimmen“ die Flussdichte aus der Steigung der Geraden." },
      { typ: "merke", text: "Die Spannung entsteht nur, solange sich der Fluss ändert. Sie ist umso größer, je schneller er sich ändert und je mehr Windungen die Spule hat.\nDreht sich eine Spule mit der Frequenz $f$ im Feld, wie im Generator, ist $\\Phi(t) = B \\cdot A \\cdot \\cos(2\\pi \\cdot f \\cdot t)$. Die Steigung davon ist die Spannung: $U_{\\mathrm{ind}}(t) = N \\cdot B \\cdot A \\cdot 2\\pi \\cdot f \\cdot \\sin(2\\pi \\cdot f \\cdot t)$. Die Spitzenspannung ist $\\hat{U} = N \\cdot B \\cdot A \\cdot 2\\pi \\cdot f$." },
    ],
    fragen: [
      {
        frage: "Eine Spule mit $N = 100$ Windungen wird von einem Fluss durchsetzt, der in $0{,}2\\,\\mathsf{s}$ gleichmäßig von null auf $4\\,\\mathsf{mWb}$ wächst. Wie groß ist der Betrag der Induktionsspannung?",
        optionen: ["$0{,}020\\,\\mathsf{V}$", "$2{,}0\\,\\mathsf{V}$", "$0{,}080\\,\\mathsf{V}$"],
        richtig: 1,
        erklaerung: "Die Änderungsrate ist $\\frac{4\\,\\mathsf{mWb}}{0{,}2\\,\\mathsf{s}} = 20\\,\\mathsf{\\frac{mWb}{s}}$. Mit $N = 100$ ergibt sich $100 \\cdot 20\\,\\mathsf{\\frac{mWb}{s}} = 2\\,\\mathsf{V}$. Ohne den Faktor $N$ kämen $0{,}02\\,\\mathsf{V}$ heraus. Wer mit $\\Delta t$ malnimmt statt teilt, erhält $0{,}08\\,\\mathsf{V}$.",
      },
      {
        frage: "Eine Spule dreht sich gleichmäßig im Magnetfeld, wie im Generator. Wann ist die Induktionsspannung am größten?",
        optionen: [
          "Wenn die Fläche der Spule senkrecht zu den Feldlinien steht, denn dann ist der Fluss am größten.",
          "Immer gleich, denn die Drehung ist gleichmäßig.",
          "Wenn die Fläche parallel zu den Feldlinien steht, denn dort ändert sich der Fluss am schnellsten, obwohl er null ist.",
        ],
        richtig: 2,
        erklaerung: "Die Spannung folgt der Steigung von $\\Phi$, nicht dem Fluss selbst. Die Kosinuskurve ist bei $\\Phi = 0$ am steilsten, dort ist $U_{\\mathrm{ind}}$ am größten. Beim größten Fluss verläuft die Kurve waagrecht, dort ist die Spannung null. Gleichmäßige Drehung ergibt eine sinusförmige, keine konstante Spannung.",
      },
    ],
    kriterien: "Induktionsgesetz aus der Steigung des Flusses. Herleitung von $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$ für die Schleife (dieselbe Formel wie in den Leveln „Die Spannung über die Geschwindigkeit einstellen“ und „Die Flussdichte des Magneten X bestimmen“), Spitzenspannung des Generators für die drehende Spule. Das Vorzeichen wird hier nur gezeigt, die Begründung folgt in „Die Richtung des Induktionsstroms“. Typische Fehlvorstellung: Die Spannung sei dort am größten, wo der Fluss am größten ist (zweite Frage).",
  },
  {
    art: "erklaeren",
    id: "induktion-e-lenz",
    titel: "Die Richtung des Induktionsstroms",
    lernziel: "Du bestimmst mit der Lenzschen Regel die Richtung des Induktionsstroms und erklärst damit, warum der Thomson-Ring wegspringt.",
    bloecke: [
      { typ: "text", text: "Im Level „Vorhersage: Der Thomson-Ring“ ist der Ring beim Einschalten weggesprungen. Warum nach oben? Und wie findest du in anderen Fällen heraus, in welche Richtung der Induktionsstrom fließt?\nDas sagt die Lenzsche Regel: Der Induktionsstrom fließt so, dass sein Magnetfeld der Änderung des Flusses entgegenwirkt. Das Minuszeichen im Induktionsgesetz steht für diese Gegenwirkung. Wächst der Fluss, soll das Gegenfeld ihn verkleinern. Sinkt der Fluss, soll das Gegenfeld ihn stützen." },
      { typ: "bild", bild: "induktion-lenz", unterschrift: "Wähle die Richtung des Feldes und ändere seine Stärke. Der Strom ist orange, sein Gegenfeld $B_{\\mathrm{ind}}$ steht in der Mitte der Schleife. Bei konstantem Feld fließt kein Strom. Die Pfeile am Strom werden dicker, je schneller sich das Feld ändert." },
      { typ: "text", text: "Die Stromrichtung folgt aus dem Gegenfeld mit der Rechte-Hand-Regel: Zeigt der Daumen in die Richtung des Gegenfeldes in der Schleife, zeigen die Finger in die Stromrichtung. Zeigt das Gegenfeld auf dich zu, fließt der Strom gegen den Uhrzeigersinn. Zeigt es von dir weg, fließt er im Uhrzeigersinn." },
      { typ: "text", text: "Beim Thomson-Ring wächst der Fluss im Ring, wenn du die Spule einschaltest. Das Gegenfeld des Ringstroms zeigt deshalb entgegengesetzt zum Feld der Spule. Dazu muss der Ringstrom gegen den Spulenstrom fließen." },
      { typ: "bild", bild: "induktion-ring", unterschrift: "Schnitt durch die Anordnung, nicht maßstäblich. Gegensinnige Ströme stoßen sich ab. Hätte der Ring einen Schnitt, würde zwar eine Spannung induziert, aber es flösse kein Strom und es gäbe keine Kraft. Das untersuchst du im Level „Fehlersuche: Der Ring springt nicht“." },
      { typ: "merke", text: "So findest du die Stromrichtung.\n1. Bestimme die Richtung des Feldes $B$ in der Schleife.\n2. Prüfe, ob der Fluss wächst oder sinkt. Ist er konstant, fließt kein Strom.\n3. Wächst der Fluss, zeigt das Gegenfeld entgegen $B$. Sinkt er, zeigt es in dieselbe Richtung wie $B$.\n4. Rechte-Hand-Regel: Der Daumen zeigt in Richtung des Gegenfeldes, die Finger zeigen die Stromrichtung." },
    ],
    fragen: [
      {
        frage: "Ein Magnetfeld zeigt in die Zeichenebene hinein und wird schwächer. In welche Richtung zeigt das Gegenfeld des Induktionsstroms in der Schleife?",
        optionen: [
          "Aus der Zeichenebene heraus, denn das Gegenfeld zeigt immer entgegengesetzt zum äußeren Feld.",
          "In die Zeichenebene hinein, denn der Strom will den sinkenden Fluss aufrechterhalten.",
          "Es gibt kein Gegenfeld, denn das Feld ist nur schwächer, nicht null.",
        ],
        richtig: 1,
        erklaerung: "Die Induktion wirkt der Änderung entgegen. Sinkt der Fluss, soll das Gegenfeld ihn stützen und zeigt deshalb in dieselbe Richtung wie $B$. Nur bei wachsendem Fluss zeigt es entgegen. Der Strom fließt dann im Uhrzeigersinn. Auch ein schwächer werdendes Feld ändert den Fluss, also wird induziert.",
      },
      {
        frage: "Beim Thomson-Ring schaltest du die Spule wieder aus, und der Fluss im Ring sinkt. Was geschieht mit dem Ring?",
        optionen: [
          "Er springt wieder weg, denn der Ringstrom fließt wie vorher.",
          "Er wird zur Spule hingezogen, denn der Ringstrom fließt jetzt in derselben Richtung wie der Spulenstrom.",
          "Nichts, denn ohne Spulenstrom gibt es kein Feld und keine Kraft.",
        ],
        richtig: 1,
        erklaerung: "Sinkt der Fluss, stützt das Gegenfeld ihn, und der Ringstrom hat die Richtung des Spulenstroms. Gleichsinnige Ströme ziehen sich an. Das Feld verschwindet nicht schlagartig. Solange es abnimmt, ändert sich der Fluss und im Ring fließt ein Strom.",
      },
    ],
    kriterien: "Lenzsche Regel als Regel für die Richtung (wächst der Fluss, zeigt das Gegenfeld entgegen, sinkt er, in dieselbe Richtung) und Rechte-Hand-Regel. Das Widget deckt beide Feldrichtungen und das konstante Feld ab. Der Thomson-Ring ist die Anwendung, das Level „Fehlersuche: Der Ring springt nicht“ folgt danach. Typische Fehlvorstellung: Das Gegenfeld zeige immer entgegengesetzt zum äußeren Feld (erste Frage).",
  },
  {
    art: "erklaeren",
    id: "induktion-e-selbst",
    titel: "Selbstinduktion und Zeitkonstante",
    lernziel: "Du erklärst, warum der Strom in einer Spule beim Einschalten nur langsam steigt, und berechnest die Zeitkonstante $\\tau = \\frac{L}{R}$.",
    bloecke: [
      { typ: "text", text: "Im Level „Vorhersage: Einschalten mit Eisenkern“ ist der Strom mit Kern langsamer gestiegen. Das liegt an der Selbstinduktion.\nEin Strom in einer Spule erzeugt ein Magnetfeld, und dieses Feld durchsetzt die Windungen der Spule selbst. Der Fluss ist also proportional zum Strom. Wächst der Strom beim Einschalten, wächst der Fluss, und in der Spule selbst wird eine Spannung induziert. Nach Lenz wirkt sie dem Anwachsen des Stroms entgegen: Sie ist eine Gegenspannung." },
      { typ: "formel", tex: "U_{\\mathrm{ind}} = -L \\cdot \\frac{\\Delta I}{\\Delta t}", text: "$L$ ist die Induktivität der Spule, $\\frac{\\Delta I}{\\Delta t}$ die Änderungsrate des Stroms. Die Einheit ist das Henry: $1\\,\\mathsf{H} = 1\\,\\mathsf{\\frac{V \\cdot s}{A}}$. Mehr Windungen und ein Eisenkern machen $L$ größer." },
      { typ: "text", text: "Beim Einschalten teilt sich die Spannung $U_{0}$ der Quelle auf den Widerstand $R$ und die Spule auf. Am Anfang ist der Strom null, also liegt die ganze Spannung an der Spule: Die Gegenspannung gleicht die Quelle aus. Dann steigt der Strom, die Gegenspannung wird kleiner, und der Strom nähert sich seinem Endwert." },
      { typ: "bild", bild: "induktion-einschalten", unterschrift: "Wähle Eisenkern und Widerstand. Oben siehst du den Strom, unten die Induktionsspannung der Spule. Die gestrichelte Gerade ist die Anfangssteigung. Sie erreicht den Endwert nach der Zeit $\\tau$. Die Spule hat 2000 Windungen und liegt an $6\\,\\mathsf{V}$." },
      { typ: "formel", tex: "\\tau = \\frac{L}{R} \\qquad I(t) = \\frac{U_{0}}{R} \\cdot \\left(1 - e^{-\\frac{t}{\\tau}}\\right)", text: "$\\tau$ ist die Zeitkonstante. Nach der Zeit $\\tau$ hat der Strom 63 % seines Endwerts $\\frac{U_{0}}{R}$ erreicht, nach etwa $5\\,\\tau$ praktisch den ganzen. Der Endwert hängt nicht von $L$ ab." },
      { typ: "merke", text: "Eine große Induktivität $L$ macht das Einschalten langsam, ein großer Widerstand $R$ macht es schneller.\nDer Endwert $\\frac{U_{0}}{R}$ hängt nur von $R$ ab. Die Spule verzögert den Anstieg des Stroms, den Endwert verkleinert sie nicht." },
    ],
    fragen: [
      {
        frage: "Warum steigt der Strom in einer Spule beim Einschalten nicht sofort auf seinen Endwert?",
        optionen: [
          "Die Spule hat anfangs einen sehr großen Widerstand, der nach und nach abnimmt.",
          "Die Spannungsquelle liefert ihre Spannung erst nach und nach.",
          "Der wachsende Strom induziert in der Spule eine Gegenspannung, die dem Anstieg entgegenwirkt.",
        ],
        richtig: 2,
        erklaerung: "Der Strom erzeugt einen wachsenden Fluss durch die eigenen Windungen. Die induzierte Spannung wirkt nach Lenz dem Anstieg entgegen. Am Anfang gleicht sie die Quellspannung aus, deshalb ist der Strom noch null. Der Widerstand der Spule ändert sich dabei nicht, und die Quelle liefert sofort die volle Spannung.",
      },
      {
        frage: "Eine Spule mit $L = 0{,}30\\,\\mathsf{H}$ liegt mit $R = 15\\,\\mathsf{\\Omega}$ an $U_{0} = 6\\,\\mathsf{V}$. Wie groß sind die Zeitkonstante und der Endwert des Stroms?",
        optionen: [
          "$\\tau = 50\\,\\mathsf{ms}$ und $I_{\\infty} = 0{,}40\\,\\mathsf{A}$",
          "$\\tau = 20\\,\\mathsf{ms}$ und $I_{\\infty} = 20\\,\\mathsf{A}$",
          "$\\tau = 20\\,\\mathsf{ms}$ und $I_{\\infty} = 0{,}40\\,\\mathsf{A}$",
        ],
        richtig: 2,
        erklaerung: "Es gilt $\\tau = \\frac{L}{R} = \\frac{0{,}30\\,\\mathsf{H}}{15\\,\\mathsf{\\Omega}} = 20\\,\\mathsf{ms}$ und $I_{\\infty} = \\frac{U_{0}}{R} = \\frac{6\\,\\mathsf{V}}{15\\,\\mathsf{\\Omega}} = 0{,}40\\,\\mathsf{A}$. Wer $\\frac{R}{L}$ rechnet, erhält $50\\,\\mathsf{ms}$. Wer $U_{0}$ durch $L$ teilt, erhält $20\\,\\mathsf{A}$. Der Endwert hängt nur vom Widerstand ab, nicht von der Induktivität.",
      },
    ],
    kriterien: "Selbstinduktion als Anwendung der Lenzschen Regel auf die eigene Spule, $U_{\\mathrm{ind}} = -L \\cdot \\frac{\\Delta I}{\\Delta t}$ und $\\tau = \\frac{L}{R}$. Das Widget nutzt die Spule aus dem Versuch (2000 Windungen, $6\\,\\mathsf{V}$, Eisenkern mit Faktor 8 als Modellannahme). Typische Fehlvorstellung: Die Spule habe einen großen Widerstand oder die Quelle liefere langsam. Die Rechnung mit der Zeitkonstante geht im Level „Die Zeitkonstante einstellen und L bestimmen“ weiter.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu), neue Level stehen am Ende */
export const INDUKTION_LEVEL: KursLevel[] = [
  L_GENERATOR, L_FLUSSDICHTE, L_PHI, L_WINDUNGEN, L_GESCHWINDIGKEIT, L_LENZ, L_RING_FEHLER, L_SELBST_KERN, L_SELBST_TAU, L_KONTROLLE, L_ABLESEN,
];

/** Der Kurs „Induktion“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Wie entsteht eine Spannung durch ein Magnetfeld? Du liest sie aus dem Fluss-Diagramm und am Oszilloskop ab, sagst Änderungen voraus, bestimmst die Flussdichte eines Magneten, baust einen Generator, erklärst den Thomson-Ring und untersuchst die Selbstinduktion einer Spule.",
  kapitel: [
    {
      id: "ind-gesetz",
      titel: "Das Induktionsgesetz",
      lernziel: "Du erklärst, wovon die Induktionsspannung abhängt: von der Flussänderung, der Windungszahl und der Geschwindigkeit. Es gilt $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ (gA).",
      level: [L_PHI, erkl("induktion-e-fluss"), L_WINDUNGEN, erkl("induktion-e-gesetz"), L_GESCHWINDIGKEIT],
    },
    {
      id: "ind-messen",
      titel: "Messen und Generator",
      lernziel: "Du liest die Spannung im Oszilloskopbild ab, hältst bei Messreihen die übrigen Größen fest, bestimmst die Flussdichte eines unbekannten Magneten aus Messwerten und erklärst die sinusförmige Spannung eines Generators (eA).",
      level: [L_ABLESEN, L_KONTROLLE, L_FLUSSDICHTE, L_GENERATOR],
    },
    {
      id: "ind-lenz",
      titel: "Die Lenzsche Regel",
      lernziel: "Du erklärst am Thomson-Ring, dass die Induktion ihrer Ursache entgegenwirkt und einen geschlossenen Stromkreis braucht (gA).",
      level: [L_LENZ, erkl("induktion-e-lenz"), L_RING_FEHLER],
    },
    {
      id: "ind-selbst",
      titel: "Selbstinduktion",
      lernziel: "Du erklärst, warum eine Spule das Einschalten verlangsamt, und bestimmst ihre Induktivität aus der Zeitkonstante $\\tau = \\frac{L}{R}$ (eA).",
      level: [L_SELBST_KERN, erkl("induktion-e-selbst"), L_SELBST_TAU],
    },
  ],
};
