// Kurs „Induktion“ (Plan, Abschnitt S10): vier Kapitel, elf Level.
//   1 Das Induktionsgesetz (gA): Vorhersage U_ind aus dem Φ-Diagramm, Vorhersage Windungszahl, Spannung auf einen Wert bringen (v, N oder B)
//   2 Messen und Generator (eA, gA): Ablesen üben (Oszilloskopbild), Kontrollreihe U gegen v (N und B konstant), Flussdichte des Magneten X, Generator auf eine Spitzenspannung bringen (f, N oder B)
//   3 Die Lenzsche Regel (gA): Vorhersage Thomson-Ring, Fehlersuche aufgeschnittener Ring (ohne Sperren)
//   4 Selbstinduktion (eA): Vorhersage Eisenkern, Zeitkonstante einstellen (R oder n) und L bestimmen
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten, der dritte zeigt den Rechenweg und nie den Zahlwert), Verständnisfrage und eine Musterlösung,
// die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { KursDef, KursLevel } from "../kern/kurs";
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
      level: [L_PHI, L_WINDUNGEN, L_GESCHWINDIGKEIT],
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
      level: [L_LENZ, L_RING_FEHLER],
    },
    {
      id: "ind-selbst",
      titel: "Selbstinduktion",
      lernziel: "Du erklärst, warum eine Spule das Einschalten verlangsamt, und bestimmst ihre Induktivität aus der Zeitkonstante $\\tau = \\frac{L}{R}$ (eA).",
      level: [L_SELBST_KERN, L_SELBST_TAU],
    },
  ],
};
