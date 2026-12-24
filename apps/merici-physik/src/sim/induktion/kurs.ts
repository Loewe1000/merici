// Kurs „Induktion“ (Plan, Abschnitt S10). Leitfrage: Wie entsteht eine Spannung ganz ohne Batterie?
//   1 Wann entsteht Spannung? (gA): Beobachten am Zeiger, Fläche ändert sich, Feld ändert sich (Feldspule), Windungszahl, Induktionsgesetz für lineare Änderungen, Diagramm auswerten
//   2 Messen und Anwenden (gA): Ablesen üben, Gesetz prüfen (Kontrollreihe, freiwillig), Flussdichte selbst messen, Spannung einstellen (freiwillig), Technik
//   3 Wechselspannung und Richtung (eA): Generator, differenzielle Form, Lenzsche Regel am Thomson-Ring, Fehlersuche (freiwillig)
//   4 Selbstinduktion (eA): Eisenkern, Zeitkonstante, Ausschalten, Energie der Spule und Induktivität (Zeitkonstante einstellen: freiwillig)
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten, der dritte zeigt den Rechenweg und nie den Zahlwert), Verständnisfrage und eine Musterlösung,
// die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K, normalisiere, spannungFeldspule } from "./physik";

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
  anknuepfung: "Ein gleichmäßig wachsender Fluss gibt eine gleichbleibende Spannung. Was liefert eine Spule, die sich im Feld dreht?",
  lernziel: "Du erkennst, dass ein Generator eine Wechselspannung liefert, deren Spitzenwert mit der Drehfrequenz wächst (eA).",
  aufgabe: "Eine Spule mit 200 Windungen dreht sich im Feld von $500\\,\\mathsf{mT}$. Bringe den Höchstwert der Spannung auf $3{,}0\\,\\mathsf{V}$. Überlege zuerst, welche Einstellungen ihn vergrößern. Lies ihn im Diagramm ab.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Bringe den Höchstwert der Spannung auf $3{,}0\\,\\mathsf{V}$. Lies ihn im Bild „Induktionsspannung“ ab.", regler: ["f", "B", "Ng"], bild: "in-u" }],
  },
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
  anknuepfung: "Du kannst eine Spannung am Oszilloskop ablesen. Jetzt nutzt du das Gesetz: Damit lässt sich die Stärke eines unbekannten Magneten messen.",
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["nur die Geschwindigkeit der Schleife", "die Geschwindigkeit und die Windungszahl", "nur die Windungszahl der Schleife"],
      richtig: 0,
      erklaerung: "Für eine Gerade, aus deren Steigung du die Flussdichte bekommst, ändert sich genau eine Größe, und zwar die auf der $x$-Achse. Sonst weißt du nicht, woher eine Änderung kommt.",
    },
    {
      frage: "Was hältst du dabei fest?",
      optionen: ["die Geschwindigkeit und die Zeit je Kästchen", "die Windungszahl und den Magneten", "die Höhe der Kurve und die Windungszahl"],
      richtig: 1,
      erklaerung: "Fest bleiben muss alles, was die Spannung sonst noch beeinflusst. Die Geschwindigkeit veränderst du gerade, und die Höhe der Kurve ist das, was du misst.",
    },
    {
      frage: "Was trägst du gegeneinander auf?",
      optionen: ["die Spannung gegen die Geschwindigkeit", "die Spannung gegen die Zeit je Kästchen", "die Geschwindigkeit gegen die Windungszahl"],
      richtig: 0,
      erklaerung: "Gesucht ist ein Zusammenhang zwischen deiner gemessenen Größe und der Größe, die du verstellst. Zeit je Kästchen und Windungszahl verstellst du dabei nicht.",
    },
  ],
  lernziel: "Du bestimmst die Flussdichte eines unbekannten Magneten aus der Steigung der Geraden $\\left|U_{\\mathrm{ind}}\\right|$ gegen $v$.",
  aufgabe: "Wie groß ist die Flussdichte $B$ des Magneten X? Dir stehen eine Leiterschleife (Breite $b = 4{,}0\\,\\mathsf{cm}$) und ein Oszilloskop zur Verfügung. Plane selbst. Du brauchst mindestens fünf Messwerte.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Übernimm mindestens fünf Messwerte, wie du es geplant hast. Lies jeweils die Höhe des flachen Stücks ab und trage den Betrag in $\\mathsf{mV}$ ein.", regler: ["v", "N"], bild: "in-u" }],
    auswerten: "Bestimme aus der Steigung der Geraden die Flussdichte $B$ des Magneten X in $\\mathsf{T}$. Die Schleife ist $b = 4{,}0\\,\\mathsf{cm}$ breit.",
  },
  setup: { start: { versuch: 0, magnet: 1, N: 4, v: 0.05, ablesen: 2 }, gesperrt: ["versuch", "magnet", "ablesen"], schema: false, werkzeuge: ["diagramme", "tabelle", "auswertung"], ergebnisVerbergen: true },
  anzeigen: ["in-u"],
  ziel: { typ: "ergebnis", groesse: "B", wert: MAGNET_X, relTol: 0.06, einheit: "T", auswertung: "U-v", mindest: 5 },
  tipps: [
    "Das flache Stück der Kurve beim Eintauchen zeigt die Spannung. Zähle seine Höhe in Kästchen, die kleinen Striche sind Fünftel. Multipliziere mit der Angabe „mV je Kästchen“. Ändere danach die Geschwindigkeit, und nur diese.",
    "Beim Eintauchen gilt $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$. Bei gleichem $N$ und $B$ liegen die Messwerte auf einer Ursprungsgeraden.",
    "Die Steigung ist $N \\cdot B \\cdot b$, also $B = \\frac{\\text{Steigung}}{N \\cdot b}$. Rechne die Steigung zuerst um: $0{,}30\\,\\mathsf{mV \\cdot \\frac{s}{cm}}$ sind zum Beispiel $0{,}030\\,\\mathsf{V \\cdot \\frac{s}{m}}$. Setze $b$ in Metern ein.",
  ],
  fragen: {
    vorher: "Wie ändert sich die Induktionsspannung, wenn du die Schleife doppelt so schnell ins Feld ziehst?",
    nachher: "Ein Ablesefehler von einem halben kleinen Teil: Schadet er mehr bei einem niedrigen oder bei einem hohen flachen Stück, und wie kannst du ihn verkleinern?",
  },
  verstaendnis: {
    frage: "Du verdoppelst die Windungszahl der Schleife. Was geschieht mit der Steigung der Geraden $\\left|U_{\\mathrm{ind}}\\right|$ gegen $v$?",
    optionen: ["Sie wird doppelt so groß.", "Sie bleibt gleich.", "Sie wird halb so groß."],
    richtig: 0,
    erklaerung: "Die Steigung ist $N \\cdot B \\cdot b$. Sie wächst mit der Windungszahl $N$. Die Flussdichte $B$ des Magneten ändert sich dadurch nicht.",
  },
  kriterien: "Ergebnis innerhalb von 6 % von $B = 0{,}37\\,\\mathsf{T}$. $\\left|U_{\\mathrm{ind}}\\right|$ wird im Oszilloskopbild abgelesen (ein halber kleiner Teil Toleranz, Selbsttest: auch im ungünstigsten Fall innerhalb der Toleranz). Die Windungszahl ist frei; wechselt sie zwischen den Zeilen, meldet die Auswertung (Wächter) den Grund und rechnet nicht.",
  musterloesung: { messreihe: [0.02, 0.04, 0.06, 0.08, 0.1, 0.12].map((v) => ({ v })) },
};

const L_PHI: KursLevel = {
  id: "ind-phi-vorhersage",
  titel: "Vorhersage: Spannung aus dem Fluss-Diagramm",
  sim: "induktion",
  anknuepfung: "Der Zeiger schlug nur aus, während die Schleife hinein- oder herausfuhr. Wie sieht das im Verlauf über die Zeit aus?",
  lernziel: "Du sagst aus dem Verlauf des Flusses voraus, wann eine Spannung entsteht und welches Vorzeichen sie hat.",
  aufgabe: "Eine Schleife wird gleichmäßig durch ein Magnetfeld gezogen. Der magnetische Fluss $\\Phi$ sagt, wie viel Feld durch die Schleife tritt. Er steigt, bleibt gleich und sinkt. Sage voraus, wie die Induktionsspannung $U_{\\mathrm{ind}}$ verläuft, die Spannung in der Schleife. Prüfe dann im Versuch.",
  ablauf: {
    vermuten: "Eine Schleife wird gleichmäßig durch ein Magnetfeld gezogen. Der Fluss $\\Phi$ sagt, wie viel Feld durch sie tritt. Er steigt, bleibt gleich und sinkt.",
    tun: [{ titel: "Ablaufen", text: "Lass die Schleife durch das Feld fahren. Vergleiche den Fluss $\\Phi$ mit der Spannung $U_{\\mathrm{ind}}$.", bild: "in-u" }],
  },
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
        "Die Spannung wächst mit dem Fluss: Wo die Kurve von $\\Phi$ hoch liegt, ist sie groß, sonst klein.",
        "Die Spannung folgt der Steigung: Wo die Kurve von $\\Phi$ steigt oder fällt, ist sie da, sonst null.",
        "Die Spannung kommt vom Feld selbst: Wo die Schleife im Feld liegt, ist sie da, sonst null.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Im mittleren Abschnitt ist der Fluss am größten, die Spannung aber null. Die Höhe der Kurve von $\\Phi$ sagt also nichts über die Spannung.",
        null,
        "Im mittleren Abschnitt liegt die Schleife im Feld, und trotzdem ist die Spannung null. Das Feld allein genügt nicht.",
      ],
      erklaerung: "Nicht der Fluss selbst, sondern seine Änderung erzeugt die Spannung. Im mittleren Abschnitt ist der Fluss groß, aber konstant, deshalb ist dort $U_{\\mathrm{ind}} = 0$.",
    },
  },
  tipps: [
    "Schau im Diagramm auf die Steigung der Kurve für den Fluss. Wo ist sie steil, wo waagrecht?",
    "Eine Spannung wird nur induziert, wenn sich der Fluss ändert. Solange er konstant ist, ist sie null, auch wenn der Fluss groß ist.",
    "Teile die Zeit in drei Abschnitte: steigt, bleibt gleich, sinkt. Lies für jeden Abschnitt im unteren Diagramm ab, ob die Spannung positiv, null oder negativ ist.",
  ],
  verstaendnis: {
    frage: "Die Schleife fährt wieder aus dem Feld. Warum hat die Spannung jetzt das umgekehrte Vorzeichen?",
    optionen: [
      "Der Fluss nimmt jetzt ab, die Kurve von $\\Phi$ fällt, statt zu steigen.",
      "Außerhalb des Magneten zeigt das Feld in die Gegenrichtung, deshalb kehrt sich die Spannung um.",
      "Die Schleife verlässt das Feld, deshalb ändert sich die Richtung der Geschwindigkeit.",
    ],
    richtig: 0,
    erklaerung: "Beim Hineinfahren wächst der Fluss, beim Herausfahren sinkt er. Die Steigung der Kurve von $\\Phi$ wechselt ihr Vorzeichen, also auch $U_{\\mathrm{ind}}$.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: Spannung sei proportional zum Fluss statt zu seiner Änderung (Format diagramm-umwandeln).",
  musterloesung: { vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_WINDUNGEN: KursLevel = {
  id: "ind-windungen",
  titel: "Vorhersage: Doppelte Windungszahl",
  sim: "induktion",
  anknuepfung: "Auch ohne Bewegung entstand in der Feldspule eine Spannung. Zurück zur Schleife: Lässt sich ihre Spannung durch mehr Draht vergrößern?",
  lernziel: "Du sagst voraus, wie die Induktionsspannung von der Windungszahl abhängt (gA).",
  aufgabe: "Die Schleife mit 4 Windungen fährt ins Feld. Du tauschst sie gegen eine gleich große mit 8 Windungen. Sage voraus, was mit der Spannung geschieht. Probiere es aus und begründe.",
  ablauf: {
    vermuten: "Die Schleife mit 4 Windungen fährt ins Feld. Du tauschst sie gegen eine gleich große mit 8 Windungen.",
    tun: [{ titel: "Tauschen", text: "Wähle bei den Windungen der Schleife die 8 und beobachte die Spannung.", regler: ["N"], bild: "in-u" }],
  },
  setup: { start: { ...SCHLEIFE, fest: 1 }, gesperrt: ["versuch", "magnet", "B", "v"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["in-phi", "in-u"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit der Spannung, wenn die Schleife 8 statt 4 Windungen hat?",
      optionen: ["Sie wird halb so groß.", "Sie bleibt gleich.", "Sie wird doppelt so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "plateau", wert: 0.008, tol: 2e-4, beschreibung: "Wähle die Schleife mit 8 Windungen" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Mit mehr Windungen wird das Magnetfeld im Inneren der Schleife stärker, deshalb wächst der Fluss und damit die Spannung.",
        "Die Spannung hängt nur vom Magnetfeld und von der Geschwindigkeit ab, nicht von der Schleife.",
        "Jede Windung liefert dieselbe Spannung, und die Spannungen addieren sich: $U_{\\mathrm{ind}} \\sim N$.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Das Feld kommt vom Magneten. Mehr Draht in der Schleife macht es nicht stärker, und durch jede Windung tritt gleich viel Fluss.",
        "Im Diagramm hat sich die Spannung geändert, obwohl Feld und Geschwindigkeit gleich geblieben sind.",
        null,
      ],
      erklaerung: "Jede Windung wird vom gleichen Fluss durchsetzt und liefert dieselbe Spannung. Das Magnetfeld wird durch mehr Windungen der Schleife nicht stärker.",
    },
  },
  tipps: [
    "Wähle bei „Windungen der Schleife“ die 8 und vergleiche den Höchstwert der Spannung im Diagramm mit vorher.",
    "Jede Windung ist eine kleine Schleife, die mit den anderen in Reihe liegt. Was geschieht mit den Spannungen, wenn man Spannungsquellen hintereinander schaltet?",
    "Liefert eine Windung zum Beispiel $2\\,\\mathsf{mV}$, wie viel liefern dann 4 und wie viel 8 Windungen in Reihe?",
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
  anknuepfung: "Du hast das Gesetz geprüft und damit gemessen. Jetzt nutzt du es, um eine Wunschspannung einzustellen.",
  zusatz: true,
  lernziel: "Du stellst eine gewünschte Induktionsspannung über Geschwindigkeit, Windungszahl oder Flussdichte ein.",
  aufgabe: "Die Schleife mit 4 Windungen fährt in ein Feld von $500\\,\\mathsf{mT}$. Bringe die Spannung auf $12\\,\\mathsf{mV}$. Rechne zuerst, um welchen Faktor sie wachsen muss. Du darfst $v$, $N$ und $B$ verändern.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Bringe die Spannung auf $12\\,\\mathsf{mV}$. Rechne zuerst, um welchen Faktor sie wachsen muss. Du darfst $v$, $N$ und $B$ verändern.", regler: ["v", "N", "B"], bild: "in-u" }],
  },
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
  anknuepfung: "Die Spannung hat mal das eine, mal das andere Vorzeichen. Wohin treibt sie den Strom, und was bewirkt dieser Strom?",
  lernziel: "Du erklärst mit der Lenzschen Regel, warum der geschlossene Ring beim Einschalten der Spule wegspringt (eA).",
  aufgabe: "Ein geschlossener Metallring liegt auf dem Eisenkern einer Spule. Sage voraus, was beim Einschalten mit dem Ring geschieht. Probiere es aus und begründe.",
  ablauf: {
    vermuten: "Ein geschlossener Metallring liegt auf dem Eisenkern einer Spule. Gleich wird die Spule eingeschaltet.",
    tun: [{ titel: "Einschalten", text: "Schalte die Spule ein und beobachte den Ring.", regler: ["an"], bild: "buehne" }],
  },
  setup: { start: { ...RING }, gesperrt: ["versuch", "ring", "U0"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit dem Ring, wenn du die Spule einschaltest?",
      optionen: ["Er bleibt liegen.", "Er springt vom Kern weg.", "Er wird fest auf den Kern gezogen."],
      richtig: 1,
    },
    versuch: [{ groesse: "ringSpringt", ist: true, beschreibung: "Schalte die Spule ein" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Eisenkern wird zum Magneten und stößt den Ring ab, denn gleichnamige Pole stoßen sich ab.",
        "Der Strom aus der Spule fließt auch durch den Ring, sein Magnetfeld stößt den Ring ab.",
        "Der wachsende Fluss im Ring wird durch den induzierten Strom bekämpft. Dessen Gegenfeld stößt den Ring ab.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Ein Eisenkern allein stößt kein unmagnetisches Metall ab. Ohne eigenen Strom hat der Ring keine Pole.",
        "Der Ring hat keinen Anschluss an die Spule. Aus ihrem Draht kann kein Strom in den Ring fließen.",
        null,
      ],
      erklaerung: "Der Ring ist nicht an die Spule angeschlossen, und ein Eisenkern allein stößt kein unmagnetisches Metall ab. Entscheidend ist der wachsende Fluss: Er treibt im Ring einen Strom, der sich ihm widersetzt.",
    },
  },
  tipps: [
    "Frage dich zuerst: Ändert sich beim Einschalten der Fluss durch den Ring? Und kann im Ring ein Strom fließen?",
    "Beim Einschalten wächst der Fluss durch den Ring. Er induziert eine Spannung, und im geschlossenen Ring fließt ein Strom mit eigenem Magnetfeld.",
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
  anknuepfung: "Du kennst jetzt die Lenzsche Regel. Was braucht es, damit der Ring wirklich springt?",
  zusatz: true,
  lernziel: "Du erkennst, dass die Kraft auf den Ring einen geschlossenen Stromkreis braucht (eA).",
  aufgabe: "Du schaltest die Spule ein, aber der Ring auf dem Eisenkern springt nicht weg. Eine Einstellung ist falsch. Finde sie, korrigiere sie, schalte erneut ein und nenne den Fehler.",
  ablauf: {
    tun: [{ titel: "Fehler finden", text: "Der Ring springt nicht. Eine Einstellung ist falsch. Korrigiere sie und schalte die Spule erneut ein, sodass der Ring springt.", bild: "buehne" }],
  },
  setup: { start: { ...RING, ring: 1, an: true, U0: 2 }, gesperrt: ["versuch"], schema: false, werkzeuge: ["diagramme"] },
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
    "Ändere eine Einstellung, schalte die Spule wieder ein und beobachte den Ring. Bei welcher Änderung passiert etwas, bei welcher nicht?",
    "Vergleiche den Ring mit dem Ring im Vorhersage-Level, der gesprungen ist. Was ist im Bild anders?",
    "Der Strom im Ring ist $I = \\frac{U_{\\mathrm{ind}}}{R}$. Für welchen Zustand des Rings ist der Widerstand unendlich groß, sodass $I = 0$ gilt?",
  ],
  verstaendnis: {
    frage: "Du ersetzt den Metallring durch einen geschlossenen Ring aus Kunststoff. Was passiert beim Einschalten?",
    optionen: ["Er springt höher, denn Kunststoff ist leichter.", "Er bleibt liegen, im Kunststoff fließt kein Strom.", "Er springt gleich hoch, denn die Spannung wird ebenso induziert."],
    richtig: 1,
    erklaerung: "Kunststoff leitet nicht. Es wird eine Spannung induziert, aber es fließt kein Strom, der ein Gegenfeld aufbauen könnte.",
  },
  kriterien: "Fehler: Ring aufgeschnitten. Alle Regler außer dem Versuch sind frei (Ring, Spule, Spannung). Beim Umbauen geht die Spule von selbst aus, der Ring springt erst beim erneuten Einschalten, also nur bei einer Flussänderung. Die niedrig eingestellte Spannung ist eine falsche Fährte; der Eindeutigkeitstest stellt sicher, dass nur der Ring das Ziel erreicht. Der Zusammenhang ist die Voraussetzung für die Lenzsche Regel im Ring.",
  musterloesung: { zustand: { ring: 0, an: true }, ursache: 1 },
};

const L_SELBST_KERN: KursLevel = {
  id: "ind-selbst-kern",
  titel: "Vorhersage: Einschalten mit Eisenkern",
  sim: "induktion",
  anknuepfung: "Der wachsende Strom einer Spule ändert auch den Fluss durch die Spule selbst. Was bedeutet das beim Einschalten?",
  lernziel: "Du erkennst, dass eine größere Induktivität den Anstieg des Stroms verlangsamt (eA).",
  aufgabe: "Beim Einschalten steigt der Strom dieser Spule erst nach und nach. Ein Eisenkern macht ihre Induktivität $L$, eine Eigenschaft der Spule, achtmal so groß. Sage voraus, was sich am Verlauf des Stroms ändert. Prüfe und begründe.",
  ablauf: {
    vermuten: "Beim Einschalten steigt der Strom der Spule erst nach und nach. Ein Eisenkern macht ihre Induktivität $L$, eine Eigenschaft der Spule, achtmal so groß.",
    tun: [{ titel: "Kern rein", text: "Schiebe den Eisenkern in die Spule und vergleiche den Verlauf des Stroms.", regler: ["kern"], bild: "sl-i" }],
  },
  setup: { start: { ...SELBST, kern: false, fest: 1, ohneTau: 1 }, gesperrt: ["versuch", "n", "Rv", "U0", "an"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["sl-i"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie verändert der Kern den Anstieg des Stroms?",
      optionen: ["Er steigt schneller auf denselben Endwert.", "Er erreicht einen achtmal größeren Endwert.", "Er steigt langsamer auf denselben Endwert."],
      richtig: 2,
    },
    versuch: [{ groesse: "tau", wert: 0.02413, tol: 5e-4, beschreibung: "Schiebe den Eisenkern in die Spule" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Eisenkern erhöht den Widerstand der Spule, deshalb fließt weniger Strom und der Anstieg verläuft flacher.",
        "Die Spule wehrt sich stärker gegen den Anstieg, er dauert länger, der Endwert bleibt gleich.",
        "Der Kern ändert nur das Magnetfeld in der Spule, am Strom und an der Zeit ändert sich nichts.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Am Ende fließt genauso viel Strom wie ohne Kern. Der Widerstand ist also nicht größer geworden.",
        null,
        "Vergleiche die beiden Stromkurven: Mit Kern wird derselbe Strom erst viel später erreicht. Am Zeitverlauf ändert sich also etwas.",
      ],
      erklaerung: "Die Spule widersetzt sich der Stromänderung umso stärker, je größer $L$ ist. Der Strom erreicht denselben Endwert, braucht aber achtmal so lange.",
    },
  },
  tipps: [
    "Schau dir die Kurve des Stroms vor und nach dem Einschieben des Kerns an. Wann erreicht der Strom welchen Wert?",
    "Beim Einschalten wächst der Strom, und die Spule induziert eine Gegenspannung, die diesem Wachstum entgegenwirkt. Wovon hängt ab, wie stark sie ist?",
    "Vergleiche die Zeit, nach der der Strom die Hälfte des Endwerts erreicht, einmal ohne und einmal mit Kern.",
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
  titel: "Die Zeitkonstante einstellen",
  sim: "induktion",
  anknuepfung: "Mit Kern dauert alles länger. Lässt sich die Dauer auch über den Widerstand steuern?",
  zusatz: true,
  lernziel: "Du stellst die Zeitkonstante $\\tau = \\frac{L}{R}$ über den Widerstand oder über die Spule ein und liest sie am Verlauf des Stroms ab (eA).",
  aufgabe: "Die Spule mit 2000 Windungen und Eisenkern wird eingeschaltet. Bringe die Zeitkonstante $\\tau$ auf $6\\,\\mathsf{ms}$. Nach der Zeit $\\tau$ sind 63 % des Endwerts erreicht, so liest du sie am Stromdiagramm ab. Rechne zuerst, um welchen Faktor sie kleiner werden muss.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Bringe die Zeitkonstante $\\tau$ auf $6\\,\\mathsf{ms}$. Nach der Zeit $\\tau$ sind 63 % des Endwerts erreicht. Rechne zuerst, um welchen Faktor sie kleiner wird.", regler: ["Rv", "n", "kern"], bild: "sl-i" }],
  },
  setup: { start: { ...SELBST, ohneTau: 1 }, gesperrt: ["versuch", "U0", "an"], schema: false, werkzeuge: ["diagramme"] },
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
    frage: "In einem anderen Versuch liest du bei $R = 20\\,\\mathsf{\\Omega}$ eine Zeitkonstante von $12\\,\\mathsf{ms}$ ab. Wie groß ist die Induktivität $L$ der Spule?",
    optionen: ["Etwa $0{,}24\\,\\mathsf{H}$.", "Etwa $0{,}6\\,\\mathsf{mH}$.", "Etwa $2{,}4\\,\\mathsf{H}$."],
    richtig: 0,
    erklaerung: "Aus $\\tau = \\frac{L}{R}$ folgt $L = \\tau \\cdot R$. Mit $12\\,\\mathsf{ms}$ und $20\\,\\mathsf{\\Omega}$ ist das etwa $0{,}24\\,\\mathsf{H}$.",
  },
  kriterien: "Start $R = 10\\,\\mathsf{\\Omega}$ mit $\\tau = 24\\,\\mathsf{ms}$, also $L = 0{,}24\\,\\mathsf{H}$. Zwei Wege zu $6\\,\\mathsf{ms}$: $R = 40\\,\\mathsf{\\Omega}$ (Musterlösung) oder 1000 Windungen bei $R = 10\\,\\mathsf{\\Omega}$ ($L$ viertelt sich, denn $L \\sim n^{2}$).",
  musterloesung: { zustand: { Rv: 40 } },
};

const L_KONTROLLE: KursLevel = {
  id: "ind-5-kontrollreihe-v",
  zusatz: true,
  titel: "Messreihe: Spannung gegen Geschwindigkeit",
  sim: "induktion",
  anknuepfung: "Nach dem Gesetz gehört zur doppelten Geschwindigkeit die doppelte Spannung. Stimmt das auch, wenn du selbst nachmisst?",
  lernziel: "Du prüfst das Induktionsgesetz mit einer Messreihe, bei der sich nur die Geschwindigkeit ändert.",
  aufgabe: "Prüfe: Ist die Spannung proportional zur Geschwindigkeit? Miss bei mindestens fünf Geschwindigkeiten von $2$ bis $14\\,\\mathsf{\\frac{cm}{s}}$. Lies jede Höhe im Oszilloskopbild ab und halte alles andere gleich.",
  ablauf: {
    tun: [{ titel: "Messreihe", text: "Miss bei mindestens fünf Geschwindigkeiten von $2$ bis $14\\,\\mathsf{\\frac{cm}{s}}$. Halte alles andere gleich. Lies die Höhe des flachen Stücks ab und trage sie in $\\mathsf{mV}$ ein.", regler: ["v", "N", "B"], bild: "in-u" }],
  },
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
    vorher: "Was erwartest du für die Spannung in mV, wenn die Schleife doppelt so schnell fährt? Achtung: Das Gerät stellt „mV je Kästchen“ selbst um.",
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
  anknuepfung: "Jetzt prüfst du das Gesetz mit eigenen Messwerten. Im Labor zeigt ein Oszilloskop die Spannung nur als Kurve.",
  lernziel: "Du liest eine Spannung im Oszilloskopbild mit Raster ab: Kästchen zählen und mit „mV je Kästchen“ umrechnen.",
  aufgabe: "Stelle drei verschiedene Geschwindigkeiten ein und übernimm jede in die Tabelle. Lies die Höhe des flachen Stücks beim Eintauchen ab. Kleine Striche sind Fünftel eines Kästchens. Trage den Betrag in $\\mathsf{mV}$ ein.",
  ablauf: {
    tun: [{ titel: "Ablesen", text: "Übernimm drei verschiedene Geschwindigkeiten. Trage je die Höhe des flachen Stücks als Betrag in $\\mathsf{mV}$ ein. Kleine Striche sind Fünftel eines Kästchens.", regler: ["v"], bild: "in-u" }],
  },
  setup: { start: { ...SCHLEIFE, ablesen: 1 }, gesperrt: ["versuch", "magnet", "B", "N", "ablesen"], schema: false, werkzeuge: ["diagramme", "tabelle"] },
  anzeigen: ["in-u"],
  ziel: { typ: "messreihe", spalte: "v", von: 0.01, bis: 0.2, n: 3, beschreibung: "Drei abgelesene Spannungen bei verschiedenen Geschwindigkeiten" },
  tipps: [
    "Das flache Stück der Kurve beim Eintauchen zeigt die Spannung. Die gelbe Hilfslinie führt von der Kurve zum linken Rand, wo die kleinen Striche stehen.",
    "Zähle die Kästchen von der Mittellinie bis zur Hilfslinie und ergänze die kleinen Fünftel. Multipliziere die Zahl der Kästchen mit der Angabe „mV je Kästchen“ unter dem Bild.",
    "Die Kurve liegt unter der Mittellinie, die Spannung ist beim Eintauchen negativ. Du trägst den Betrag ein, also ohne Vorzeichen, zum Beispiel 3,2.",
  ],
  fragen: { vorher: "Was erwartest du für die Spannung in mV, wenn die Schleife doppelt so schnell fährt? Achtung: Das Gerät stellt „mV je Kästchen“ selbst um." },
  verstaendnis: {
    frage: "Das flache Stück liegt 3 Kästchen unter der Mittellinie. Unter dem Bild steht „$2\\,\\mathsf{mV}$ je Kästchen“. Welchen Betrag trägst du ein?",
    optionen: ["$6\\,\\mathsf{mV}$", "$1{,}5\\,\\mathsf{mV}$", "$3\\,\\mathsf{mV}$"],
    richtig: 0,
    erklaerung: "Jedes Kästchen sind $2\\,\\mathsf{mV}$. Bei 3 Kästchen ist der Betrag $3 \\cdot 2\\,\\mathsf{mV} = 6\\,\\mathsf{mV}$. Das Vorzeichen lässt du weg, denn die Tabelle will den Betrag.",
  },
  kriterien: "Einstieg in das Messen: Die Spannung steht nicht mehr in der Tabelle und nicht im Kasten, das Kind liest das Oszilloskopbild ab. Eine Hilfslinie führt vom flachen Stück zum Rand mit den kleinen Strichen, die Toleranz ist ein kleiner Teil (später ohne Hilfslinie ein halber). Das Gerät wählt „mV je Kästchen“ selbst. Windungszahl und Flussdichte sind fest, nur $v$ ändert sich.",
  musterloesung: { messreihe: [0.04, 0.08, 0.12].map((v) => ({ v })) },
};

const L_FELDSPULE: KursLevel = {
  id: "ind-feldspule-vorhersage",
  titel: "Vorhersage: Spannung ohne Bewegung",
  sim: "induktion",
  anknuepfung: "Der Fluss änderte sich bisher, weil sich die Fläche im Feld änderte. Geht es auch, wenn sich gar nichts bewegt?",
  lernziel: "Du erkennst, dass auch ein sich änderndes Feld eine Spannung induziert, umso größer, je schneller es sich ändert.",
  aufgabe: "Eine kleine Spule ruht in einer großen Feldspule. Deren Strom steigt $2\\,\\mathsf{s}$ lang gleichmäßig und bleibt dann gleich. Sage voraus, wann die kleine Spule eine Spannung zeigt. Lass ihn danach doppelt so schnell steigen ($2\\,\\mathsf{\\frac{A}{s}}$).",
  ablauf: {
    vermuten: "Eine kleine Spule ruht in einer großen Feldspule. Deren Strom steigt $2\\,\\mathsf{s}$ lang gleichmäßig und bleibt dann gleich.",
    tun: [{ titel: "Schneller", text: "Stelle den Stromanstieg auf $2\\,\\mathsf{\\frac{A}{s}}$ und beobachte die Spannung der kleinen Spule.", regler: ["Idot"], bild: "in-u" }],
  },
  setup: { start: { versuch: 1, Idot: 1, Ni: 500, fest: 1 }, gesperrt: ["versuch", "Ni"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["in-phi", "in-u"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wann zeigt die kleine Spule eine Spannung?",
      optionen: ["Nur solange der Strom steigt.", "Solange überhaupt Strom fließt.", "Nie, weil sich nichts bewegt."],
      richtig: 0,
    },
    versuch: [{ groesse: "feldspule", wert: spannungFeldspule(normalisiere({ versuch: 1, Idot: 2, Ni: 500 })), tol: 1e-4, beschreibung: "Stelle den Stromanstieg auf 2 A je Sekunde" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Nur ein sich änderndes Feld ändert den Fluss. Ändert er sich schneller, ist die Spannung größer.",
        "Ein starkes Feld erzeugt Spannung. Je größer der Strom gerade ist, desto größer die Spannung.",
        "Der Strom der großen Spule geht über das Feld in die kleine über. Wächst er, kommt mehr an.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Am Ende ist der Strom am größten, die Spannung aber null. Die Höhe des Stroms bestimmt sie also nicht.",
        "Die beiden Spulen sind nicht leitend verbunden. Es kann kein Strom von der großen in die kleine gelangen.",
      ],
      erklaerung: "Am Ende fließt viel Strom und das Feld ist stark, trotzdem ist die Spannung null. Die Spulen sind nicht leitend verbunden. Nur die Änderung des Flusses zählt.",
    },
  },
  tipps: [
    "Vergleiche im Diagramm, wann der Fluss steigt und wann er gleich bleibt. Was zeigt die Spannung jeweils?",
    "Das Feld der großen Spule wächst mit ihrem Strom. Damit ändert sich der Fluss durch die kleine Spule, ohne dass sie sich bewegt.",
    "Stelle den Stromanstieg auf $2\\,\\mathsf{\\frac{A}{s}}$ und vergleiche den Höchstwert der Spannung mit dem bei $1\\,\\mathsf{\\frac{A}{s}}$.",
  ],
  verstaendnis: {
    frage: "Der Strom in der Feldspule sinkt gleichmäßig auf null. Was zeigt die kleine Spule währenddessen?",
    optionen: ["Eine Spannung mit umgekehrtem Vorzeichen.", "Keine Spannung, denn das Feld wird schwächer.", "Dieselbe Spannung wie beim Ansteigen."],
    richtig: 0,
    erklaerung: "Auch eine Abnahme ist eine Änderung. Der Fluss sinkt, seine Steigung ist negativ, und die Spannung wechselt das Vorzeichen.",
  },
  kriterien: "Lineare Änderung von $B$. Typische Fehlvorstellungen: Spannung nur durch Bewegung; Spannung proportional zum Strom statt zu seiner Änderung.",
  musterloesung: { zustand: { Idot: 2 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const L_SELBST_AUS: KursLevel = {
  id: "ind-selbst-aus",
  titel: "Vorhersage: Die Spule abklemmen",
  sim: "induktion",
  anknuepfung: "Beim Einschalten bremst die Spule den Strom. Und wenn du die Quelle wegnimmst?",
  lernziel: "Du erkennst, dass die Spule beim Ausschalten den Strom noch weitertreibt und damit Energie abgibt (eA).",
  aufgabe: "Der Strom fließt durch Spule und Widerstand. Beim Ausschalten wird die Quelle durch eine Brücke ersetzt. Sage voraus, was der Strom dann tut. Schalte aus und begründe.",
  ablauf: {
    vermuten: "Der Strom fließt durch Spule und Widerstand. Beim Ausschalten wird die Quelle durch eine Brücke ersetzt.",
    tun: [{ titel: "Ausschalten", text: "Schalte die Spule aus und beobachte den Strom.", regler: ["an"], bild: "sl-i" }],
  },
  setup: { start: { ...SELBST, ohneTau: 1 }, gesperrt: ["versuch", "n", "kern", "Rv", "U0"], schema: false, werkzeuge: ["diagramme"] },
  anzeigen: ["sl-i"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was tut der Strom, nachdem die Quelle durch die Brücke ersetzt ist?",
      optionen: ["Er ist sofort null.", "Er klingt nach und nach ab.", "Er bleibt für immer gleich."],
      richtig: 1,
    },
    versuch: [{ groesse: "an", ist: false, beschreibung: "Schalte die Spule aus" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Quelle hat Ladung in den Leitungen gespeichert und gibt sie nach und nach wieder ab.",
        "Der sinkende Strom induziert in der Spule eine Spannung, die ihn in gleicher Richtung weitertreibt.",
        "Der Widerstand lässt die Elektronen nur langsam durch, deshalb kommen manche erst später an.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Die Quelle ist nach dem Ausschalten nicht mehr im Stromkreis, und die Leitungen speichern fast keine Ladung.",
        null,
        "Ein Widerstand hält keine Ladung zurück und gibt sie später ab. Er bremst den Strom, antreiben kann er ihn nicht.",
      ],
      erklaerung: "Die Quelle ist nicht mehr im Stromkreis, und ein Widerstand speichert nichts. Nur das Magnetfeld der Spule bleibt. Während es abnimmt, ändert sich der Fluss.",
    },
  },
  tipps: [
    "Betrachte nach dem Ausschalten den Verlauf der Kurve: Springt sie oder fällt sie allmählich?",
    "Beim Ausschalten sinkt der Strom, also auch der Fluss in der Spule. Nach Lenz wirkt die Induktion dieser Abnahme entgegen.",
    "Schalte die Spule über den Schalter „Spule“ aus und vergleiche den Anfangswert der neuen Kurve mit dem Endwert beim Einschalten.",
  ],
  verstaendnis: {
    frage: "Woher kommt die Energie, die der Widerstand nach dem Ausschalten noch in Wärme umsetzt?",
    optionen: ["Aus dem Magnetfeld der Spule.", "Aus der abgeklemmten Quelle.", "Aus dem kalten Widerstand selbst."],
    richtig: 0,
    erklaerung: "Die Quelle ist getrennt. Die Energie war im Magnetfeld der Spule gespeichert und wird beim Abbau des Feldes abgegeben.",
  },
  kriterien: "Ausschalten durch Selbstinduktion, Vorbereitung der Energie im Magnetfeld. Typische Fehlvorstellung: ohne Quelle sofort kein Strom.",
  musterloesung: { zustand: { an: false }, vorhersage: { wahl: 1, begruendung: 1 } },
};

/** Erklär-Level: ruhige Lese-Seiten zwischen den Simulations-Leveln (erst ausprobieren oder vorhersagen, dann erklären, dann messen). Ids der Widgets: erklaer.ids.ts */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "induktion-e-beobachten",
    titel: "Beobachten: Wann schlägt der Zeiger aus?",
    anknuepfung: "Keine Batterie, nur ein Magnet, eine Drahtschleife und ein Messgerät. Schiebe die Schleife und schau auf den Zeiger.",
    lernziel: "Du beschreibst, wann in einer bewegten Schleife eine Spannung entsteht und wie das Tempo sie verändert.",
    bloecke: [
      { typ: "text", text: "Die Schleife ist an ein empfindliches Spannungsmessgerät angeschlossen. Steht sein Zeiger in der Mitte, ist die Spannung null." },
      { typ: "bild", bild: "induktion-beobachten", unterschrift: "Verschiebe die Schleife mit dem Regler oder den Knöpfen: hinein, anhalten, hinaus, einmal langsam und einmal schnell. Probiere auch, sie ganz im Feld hin und her zu schieben." },
    ],
    fragen: [
      {
        frage: "Wann schlägt der Zeiger aus?",
        optionen: [
          "Immer wenn die Schleife im Feld liegt, auch wenn sie dort ruht.",
          "Nur beim Hinein- und Herausschieben, wenn der Feldrand sie teilt.",
          "Immer wenn sich die Schleife bewegt, auch mitten im Feld.",
        ],
        richtig: 1,
        erklaerung: "Schiebe die Schleife ganz ins Feld und bewege sie dort: Der Zeiger bleibt in der Mitte. Weder das Feld allein noch die Bewegung allein genügt.",
      },
      {
        frage: "Du schiebst die Schleife schneller ins Feld. Was tut der Zeiger?",
        optionen: [
          "Er schlägt weiter aus, aber nur für kürzere Zeit.",
          "Er schlägt gleich weit aus, aber für kürzere Zeit.",
          "Er schlägt weniger weit aus, weil weniger Zeit bleibt.",
        ],
        richtig: 0,
        erklaerung: "Schiebe einmal mit „langsam“ und einmal mit „schnell“ und vergleiche, wie weit der Zeiger kommt.",
      },
    ],
    kriterien: "Qualitativer Einstieg ohne Fluss und Formel: Ausschlag nur, während sich der Teil der Schleife im Feld ändert, Richtung je nach Hinein oder Heraus, größer bei höherem Tempo. Typische Fehlvorstellungen: Das Feld allein oder jede Bewegung erzeuge eine Spannung.",
  },
  {
    art: "erklaeren",
    id: "induktion-e-diagramm",
    titel: "Die Spannung aus einem Diagramm berechnen",
    anknuepfung: "Du kennst das Gesetz. Jetzt wendest du es auf ein Feld an, das verschieden schnell zu- und abnimmt.",
    lernziel: "Du berechnest aus einem abschnittsweise linearen Diagramm von $B(t)$ die Induktionsspannung in jedem Abschnitt.",
    bloecke: [
      { typ: "text", text: "Eine Spule mit $N = 500$ Windungen und der Fläche $A = 20\\,\\mathsf{cm^{2}}$ liegt senkrecht in einem Feld. Das Diagramm zeigt, wie sich die Flussdichte ändert." },
      { typ: "bild", bild: "induktion-diagramm", unterschrift: "Flussdichte $B$ gegen die Zeit $t$." },
      { typ: "text", text: "Zerlege die Zeit in Abschnitte, in denen die Kurve gerade ist. Lies für jeden $\\Delta B$ und $\\Delta t$ ab, mit Vorzeichen." },
      { typ: "formel", tex: "U_{\\mathrm{ind}} = -N \\cdot A \\cdot \\frac{\\Delta B}{\\Delta t}", text: "$N$ Windungen, $A$ Fläche in $\\mathsf{m^{2}}$, $\\Delta B$ Änderung der Flussdichte in der Zeit $\\Delta t$. Zum Umrechnen: $1\\,\\mathsf{cm^{2}} = 0{,}0001\\,\\mathsf{m^{2}}$." },
      { typ: "merke", text: "Diagramm auswerten:\n1. Gerade Abschnitte trennen.\n2. Je Abschnitt die Änderung durch die Zeit teilen.\n3. Mit $-N$ und der Fläche $A$ malnehmen. Waagrecht heißt: keine Spannung." },
    ],
    fragen: [
      {
        frage: "Wie groß ist die Induktionsspannung im ersten Abschnitt, von $0$ bis $2\\,\\mathsf{s}$?",
        optionen: ["$-0{,}40\\,\\mathsf{mV}$", "$-0{,}20\\,\\mathsf{V}$", "$-100\\,\\mathsf{V}$"],
        richtig: 1,
        erklaerung: "Rechne $-N \\cdot A \\cdot \\frac{\\Delta B}{\\Delta t}$ mit allen drei Teilen. Ohne $N$ fehlt der Faktor 500, ohne die Fläche $A$ kommt keine Spannung in Volt heraus.",
      },
      {
        frage: "Welcher Verlauf der Spannung gehört zu den drei Abschnitten?",
        optionen: [
          "Negativ, dann null, dann positiv und doppelt so groß.",
          "Positiv, dann doppelt so groß und positiv, dann null.",
          "Negativ, dann null, dann positiv und gleich groß.",
        ],
        richtig: 0,
        erklaerung: "Die Spannung folgt der Steigung, nicht dem Wert von $B$. Im letzten Abschnitt fällt $B$ um $0{,}40\\,\\mathsf{T}$ in nur $1\\,\\mathsf{s}$, also doppelt so schnell, wie es vorher gestiegen ist.",
      },
    ],
    kriterien: "Auswertung abschnittsweise linearer $B(t)$-Diagramme mit Zahlen und Vorzeichen. Werte: $-0{,}20\\,\\mathsf{V}$, $0$, $+0{,}40\\,\\mathsf{V}$. Typische Fehlvorstellung: Die Spannung folge dem Wert von $B$ statt seiner Änderung.",
  },
  {
    art: "erklaeren",
    id: "induktion-e-fluss",
    titel: "Der magnetische Fluss",
    anknuepfung: "Die Spannung folgte dem Fluss, genauer seiner Änderung. Was genau ist dieser Fluss?",
    lernziel: "Du erklärst, was der magnetische Fluss $\\Phi$ angibt, und berechnest ihn aus $B$, der Fläche und dem Winkel.",
    bloecke: [
      { typ: "text", text: "Der magnetische Fluss sagt, wie viel Magnetfeld durch eine Fläche tritt. Denk an Feldlinien: Je mehr davon durch die Schleife gehen, desto größer ist der Fluss." },
      { typ: "formel", tex: "\\Phi = B \\cdot A", text: "Gilt, wenn die Fläche senkrecht zum Feld steht. $B$ ist die magnetische Flussdichte (Stärke des Feldes), $A$ die Fläche im Feld. Einheit: $1\\,\\mathsf{Wb} = 1\\,\\mathsf{T \\cdot m^{2}}$." },
      { typ: "text", text: "Steht die Fläche schief, zählt nur ihr Schatten senkrecht zum Feld. Drehe die Schleife und beobachte ihn." },
      { typ: "bild", bild: "induktion-fluss", unterschrift: "$n$ ist die Flächennormale, eine Senkrechte auf der Fläche. $\\alpha$ ist der Winkel zwischen $B$ und $n$." },
      { typ: "formel", tex: "\\Phi = B \\cdot A \\cdot \\cos(\\alpha)", text: "$\\alpha$ ist der Winkel zwischen $B$ und der Flächennormale, einer Senkrechten auf der Fläche. Bei $\\alpha = 0^{\\circ}$ ist der Fluss am größten, bei $90^{\\circ}$ null, darüber negativ." },
      { typ: "merke", text: "Der Fluss $\\Phi = B \\cdot A \\cdot \\cos(\\alpha)$ kann sich auf drei Arten ändern:\n1. Die Flussdichte $B$ ändert sich.\n2. Die Fläche $A$ im Feld ändert sich.\n3. Der Winkel $\\alpha$ zwischen $B$ und der Senkrechten auf der Fläche $A$ ändert sich, die Spule dreht sich." },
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
    anknuepfung: "Größere Änderungsrate, mehr Windungen: beides vergrößert die Spannung. Jetzt fasst du das in eine Formel.",
    lernziel: "Du berechnest die Induktionsspannung mit $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$.",
    bloecke: [
      { typ: "text", text: "Nicht der Fluss selbst erzeugt die Spannung, sondern seine Änderung. Beobachte das an der Schleife, die durch ein Feld fährt." },
      { typ: "bild", bild: "induktion-schleife", unterschrift: "Stell die Zeit und die Windungszahl ein. Die farbige Fläche ist der Teil der Schleife im Feld." },
      { typ: "formel", tex: "U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}", text: "$N$ Windungen, $\\Delta \\Phi$ Änderung des Flusses in der Zeit $\\Delta t$. Das Minuszeichen: Wächst der Fluss, ist die Spannung negativ gezählt, sinkt er, positiv. Gilt so für gleichmäßige (lineare) Änderungen." },
      { typ: "text", text: "Für die Schleife folgt daraus eine nützliche Formel. In der Zeit $\\Delta t$ kommt die Fläche $\\Delta A = b \\cdot v \\cdot \\Delta t$ ins Feld ($b$ Breite, $v$ Geschwindigkeit). Der Fluss wächst um $\\Delta \\Phi = B \\cdot \\Delta A$." },
      { typ: "formel", tex: "\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v", text: "$N$ Windungen, $B$ Flussdichte, $b$ Breite der Schleife, $v$ Geschwindigkeit. $\\Delta t$ kürzt sich heraus. Ob das stimmt, misst du gleich selbst nach." },
      { typ: "merke", text: "Eine Induktionsspannung entsteht nur, solange sich der magnetische Fluss $\\Phi$ durch die Spule ändert. Für lineare Änderungen gilt $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$ mit der Windungszahl $N$." },
    ],
    fragen: [
      {
        frage: "Eine Spule mit $N = 100$ Windungen wird von einem Fluss durchsetzt, der in $0{,}2\\,\\mathsf{s}$ gleichmäßig von null auf $4\\,\\mathsf{mWb}$ wächst. Wie groß ist der Betrag der Induktionsspannung?",
        optionen: ["$0{,}020\\,\\mathsf{V}$", "$2{,}0\\,\\mathsf{V}$", "$0{,}080\\,\\mathsf{V}$"],
        richtig: 1,
        erklaerung: "Die Änderungsrate ist $\\frac{4\\,\\mathsf{mWb}}{0{,}2\\,\\mathsf{s}} = 20\\,\\mathsf{\\frac{mWb}{s}}$. Mit $N = 100$ ergibt sich $100 \\cdot 20\\,\\mathsf{\\frac{mWb}{s}} = 2\\,\\mathsf{V}$. Ohne den Faktor $N$ kämen $0{,}02\\,\\mathsf{V}$ heraus. Wer mit $\\Delta t$ malnimmt statt teilt, erhält $0{,}08\\,\\mathsf{V}$.",
      },
      {
        frage: "Der Fluss steigt in $1\\,\\mathsf{s}$ von null auf $2\\,\\mathsf{mWb}$, bleibt $2\\,\\mathsf{s}$ gleich und fällt dann in $0{,}5\\,\\mathsf{s}$ auf null. Wann ist der Betrag der Spannung am größten?",
        optionen: [
          "Beim Anstieg, denn dort ändert sich der Fluss als Erstes.",
          "In der Mitte, denn dort ist der Fluss am längsten groß.",
          "Beim Abfall, denn dort ändert sich der Fluss am schnellsten.",
        ],
        richtig: 2,
        erklaerung: "Es zählt, wie viel sich der Fluss je Sekunde ändert, also die Steilheit im Diagramm. Beim Anstieg sind es $2\\,\\mathsf{\\frac{mWb}{s}}$, beim Abfall $4\\,\\mathsf{\\frac{mWb}{s}}$. In der Mitte ändert sich nichts.",
      },
    ],
    kriterien: "Induktionsgesetz für lineare Änderungen, Vorzeichen aus der Steigung. Herleitung von $\\left|U_{\\mathrm{ind}}\\right| = N \\cdot B \\cdot b \\cdot v$, die im Messkapitel geprüft wird. Typische Fehlvorstellung: Die Spannung sei dort am größten, wo der Fluss am größten ist (zweite Frage).",
  },
  {
    art: "erklaeren",
    id: "induktion-e-anwendung",
    titel: "Auswerten und anwenden",
    anknuepfung: "Du kannst jetzt voraussagen und nachmessen, wann eine Spannung entsteht. Wo steckt das im Alltag?",
    lernziel: "Du erklärst, wie du aus einer Messreihe eine Flussdichte bestimmst, und beschreibst eine Anwendung der Induktion.",
    bloecke: [
      { typ: "merke", text: "Messung auswerten:\n1. Ändere nur eine Größe, die Geschwindigkeit $v$. Windungszahl $N$ und Feld $B$ bleiben gleich.\n2. Trage den Betrag der Spannung gegen $v$ auf. Es entsteht eine Ursprungsgerade mit der Steigung $N \\cdot B \\cdot b$ ($b$ Breite der Schleife).\n3. Rechne in $\\mathsf{V}$, $\\mathsf{m}$ und $\\mathsf{s}$ um: $B = \\frac{\\text{Steigung}}{N \\cdot b}$." },
      { typ: "text", text: "Ein Handy auf der Ladestation hat keine Verbindung zum Netz. In der Station liegt eine Spule, im Handy eine zweite." },
      { typ: "bild", bild: "induktion-anwendung", unterschrift: "Wähle, welcher Strom durch die Spule der Ladestation fließt, und verstelle die Zeit." },
      { typ: "text", text: "Die Station schickt Wechselstrom durch ihre Spule, also Strom, dessen Stärke und Richtung sich ständig ändern. Damit ändert sich auch ihr Magnetfeld." },
      { typ: "text", text: "Dieses Feld durchsetzt die Spule im Handy. Ihr Fluss ändert sich, also wird dort eine Spannung induziert, die den Akku lädt (nach dem Gleichrichten)." },
      { typ: "merke", text: "Induktion überträgt Energie ohne Kabel und wandelt Bewegung in elektrische Energie um. Beispiele sind kabellose Ladestationen, Induktionsherde, Fahrraddynamos und Generatoren in Kraftwerken. Immer ändert sich ein magnetischer Fluss." },
    ],
    fragen: [
      {
        frage: "Du schließt die Ladestation an eine Batterie an, sodass ein gleichbleibender Strom fließt. Was passiert im Handy?",
        optionen: ["Es wird keine Spannung induziert.", "Es wird gleichmäßig schwach geladen.", "Es wird stärker geladen als sonst."],
        richtig: 0,
        erklaerung: "Ein gleichbleibender Strom erzeugt ein gleichbleibendes Feld. Der Fluss ändert sich nicht, auch wenn das Feld stark ist. Nur beim Ein- und Ausschalten gäbe es einen kurzen Stoß.",
      },
      {
        frage: "Am Oszilloskop liest du immer gleich genau ab. Einmal ist das flache Stück 1,5 Kästchen hoch, einmal 3,5. Wo ist der relative Fehler kleiner?",
        optionen: [
          "Bei 1,5 Kästchen, denn dort gibt es weniger zu zählen.",
          "Bei beiden gleich, denn die kleinen Striche sind dieselben.",
          "Bei 3,5 Kästchen, denn der Fehler ist dort ein kleinerer Anteil.",
        ],
        richtig: 2,
        erklaerung: "Der Ablesefehler ist in beiden Fällen etwa gleich viele kleine Striche. Verglichen mit der ganzen Höhe fällt er bei einem hohen Stück weniger ins Gewicht.",
      },
    ],
    kriterien: "Technische Anwendung. Typische Fehlvorstellung: Ein starkes Feld allein genüge. Der Induktionsherd nutzt dieselbe Idee, die Ströme fließen dort im Topfboden.",
  },
  {
    art: "erklaeren",
    id: "induktion-e-sinus",
    titel: "Wechselspannung: die Steigung zählt überall",
    anknuepfung: "Die drehende Spule liefert eine Spannung, die ständig wächst und fällt. Wie passt das zum Induktionsgesetz?",
    lernziel: "Du wendest das Induktionsgesetz in differenzieller Form auf sinusförmige Änderungen an.",
    bloecke: [
      { typ: "text", text: "Bei der drehenden Spule ändert sich der Fluss ungleichmäßig. Dann gilt die Steigung in jedem einzelnen Moment, die Ableitung." },
      { typ: "formel", tex: "U_{\\mathrm{ind}}(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}", text: "$\\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$ ist die Steigung der Tangente an die Kurve von $\\Phi$." },
      { typ: "bild", bild: "induktion-sinus", unterschrift: "Verschiebe den Zeitpunkt. Vergleiche die Tangente an $\\Phi$ mit dem Wert der Spannung." },
      { typ: "text", text: "Dreht sich die Spule mit der Frequenz $f$, ist $\\Phi(t) = B \\cdot A \\cdot \\cos(\\omega t)$ mit $\\omega = 2\\pi f$. Beim Ableiten wird aus dem Kosinus minus Sinus, und die innere Ableitung bringt den Faktor $\\omega$." },
      { typ: "formel", tex: "U_{\\mathrm{ind}}(t) = N \\cdot B \\cdot A \\cdot \\omega \\cdot \\sin(\\omega t)", text: "$N$ Windungen, $B$ Flussdichte, $A$ Spulenfläche, $\\omega = 2\\pi f$ Kreisfrequenz. Der Spitzenwert ist $\\hat{U} = N \\cdot \\hat{\\Phi} \\cdot \\omega$ mit dem größten Fluss $\\hat{\\Phi} = B \\cdot A$." },
      { typ: "merke", text: "Ein Generator liefert eine sinusförmige Wechselspannung. Es gilt $U_{\\mathrm{ind}}(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$. Die Spannung ist null, wenn der Fluss $\\Phi$ am größten ist, und am größten, wenn $\\Phi$ null ist. Ihr Spitzenwert $\\hat{U}$ wächst mit $N$, $B$, der Spulenfläche $A$ und der Frequenz $f$." },
    ],
    fragen: [
      {
        frage: "Der Fluss durch eine Spule wächst wie $\\Phi(t) = c \\cdot t^{2}$. Wie verläuft die Induktionsspannung?",
        optionen: ["Ihr Betrag wächst gleichmäßig mit der Zeit.", "Ihr Betrag bleibt über die Zeit konstant.", "Ihr Betrag wächst wie die Zeit zum Quadrat."],
        richtig: 0,
        erklaerung: "Die Spannung folgt der Ableitung. Die Ableitung von $c \\cdot t^{2}$ ist $2 c \\cdot t$, sie wächst gleichmäßig. Konstant wäre sie nur bei linearem $\\Phi$.",
      },
      {
        frage: "Ein sinusförmiges Fluss-Diagramm hat den Höchstwert $4{,}0\\,\\mathsf{mWb}$ und die Periodendauer $T = 0{,}50\\,\\mathsf{s}$. Die Spule hat $100$ Windungen. Wie groß ist der Spitzenwert $\\hat{U}$?",
        optionen: ["Etwa $0{,}80\\,\\mathsf{V}$.", "Etwa $5{,}0\\,\\mathsf{V}$.", "Etwa $0{,}40\\,\\mathsf{V}$."],
        richtig: 1,
        erklaerung: "Es gilt $\\hat{U} = N \\cdot \\hat{\\Phi} \\cdot \\frac{2\\pi}{T}$. Wer nur durch $T$ teilt, vergisst den Faktor $2\\pi$. Wer nur $N \\cdot \\hat{\\Phi}$ rechnet, erhält gar keine Spannung, denn die Zeit fehlt.",
      },
    ],
    kriterien: "Differenzielle Form, Verlauf der Spannung bei sinusförmigem Fluss, technische Erzeugung von Wechselspannung. Typische Fehlvorstellung: Spannung und Fluss seien gleichzeitig am größten.",
  },
  {
    art: "erklaeren",
    id: "induktion-e-lenz",
    titel: "Die Richtung des Induktionsstroms",
    anknuepfung: "Der Ring ist weggesprungen, vom Spulenfeld fort. Wie findest du die Stromrichtung in jedem Fall?",
    lernziel: "Du bestimmst mit der Lenzschen Regel die Richtung des Induktionsstroms.",
    bloecke: [
      { typ: "text", text: "Die Lenzsche Regel sagt: Der Induktionsstrom fließt so, dass sein Magnetfeld der Änderung des Flusses entgegenwirkt." },
      { typ: "bild", bild: "induktion-lenz", unterschrift: "Wähle die Feldrichtung und ändere die Stärke. Der Strom ist orange, sein Gegenfeld steht in der Mitte der Schleife." },
      { typ: "text", text: "Die Stromrichtung folgt aus dem Gegenfeld mit der Rechte-Hand-Regel: Zeigt der Daumen in Richtung des Gegenfeldes, zeigen die Finger in Stromrichtung." },
      { typ: "bild", bild: "induktion-ring", unterschrift: "Beim Einschalten: Gegensinnige Ströme stoßen sich ab, der Ring springt weg." },
      { typ: "merke", text: "Lenzsche Regel: Der Induktionsstrom wirkt seiner Ursache entgegen.\n1. Wächst der Fluss, zeigt das Gegenfeld entgegen dem äußeren Feld.\n2. Sinkt der Fluss, zeigt es in dieselbe Richtung.\n3. Ist der Fluss konstant, fließt kein Induktionsstrom.\nStromrichtung: Zeigt der rechte Daumen in Richtung des Gegenfeldes, zeigen die Finger in Stromrichtung.\nDie Regel folgt aus der Energieerhaltung: Sonst würde sich die Änderung selbst verstärken." },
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
          "Er springt noch einmal weg, denn der Ringstrom fließt wieder genauso wie beim Einschalten.",
          "Er wird zur Spule hingezogen, denn der Ringstrom fließt jetzt in derselben Richtung wie der Spulenstrom.",
          "Gar nichts, denn mit dem Ausschalten sind Feld, Ringstrom und Kraft sofort verschwunden.",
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
    anknuepfung: "Mit Eisenkern stieg der Strom langsamer. Wer bremst ihn da?",
    lernziel: "Du erklärst, warum der Strom in einer Spule nur langsam steigt, und berechnest $\\tau = \\frac{L}{R}$.",
    bloecke: [
      { typ: "text", text: "Der Strom einer Spule erzeugt ein Magnetfeld, das ihre eigenen Windungen durchsetzt. Wächst der Strom, wächst dieser Fluss, und die Spule induziert in sich selbst eine Gegenspannung." },
      { typ: "formel", tex: "U_{\\mathrm{ind}} = -L \\cdot \\frac{\\mathrm{d}I}{\\mathrm{d}t}", text: "$L$ ist die Induktivität der Spule, Einheit Henry: $1\\,\\mathsf{H} = 1\\,\\mathsf{\\frac{V \\cdot s}{A}}$. Mehr Windungen und ein Eisenkern vergrößern $L$." },
      { typ: "text", text: "Am Anfang gleicht die Gegenspannung die Quellenspannung $U_{0}$ aus, der Strom ist null. Dann steigt er, immer langsamer, bis zu seinem Endwert." },
      { typ: "bild", bild: "induktion-einschalten", unterschrift: "Oben der Strom, unten die Induktionsspannung. Die gestrichelte Anfangssteigung erreicht den Endwert nach der Zeit $\\tau$." },
      { typ: "formel", tex: "\\tau = \\frac{L}{R} \\qquad I(t) = \\frac{U_{0}}{R} \\cdot \\left(1 - e^{-\\frac{t}{\\tau}}\\right)", text: "$L$ Induktivität, $R$ Widerstand, $U_{0}$ Spannung der Quelle, $t$ Zeit seit dem Einschalten. Nach der Zeit $\\tau$ sind 63 % des Endwerts erreicht." },
      { typ: "merke", text: "Selbstinduktion: Eine Spule mit der Induktivität $L$ widersetzt sich jeder Änderung ihres Stroms. Die Zeitkonstante ist $\\tau = \\frac{L}{R}$. Der Endwert $\\frac{U_{0}}{R}$ hängt nur vom Widerstand $R$ ab." },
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
    kriterien: "Selbstinduktion als Anwendung der Lenzschen Regel auf die eigene Spule, $U_{\\mathrm{ind}} = -L \\cdot \\frac{\\Delta I}{\\Delta t}$ und $\\tau = \\frac{L}{R}$. Das Widget nutzt die Spule aus dem Versuch (2000 Windungen, $6\\,\\mathsf{V}$, Eisenkern mit Faktor 8 als Modellannahme). Typische Fehlvorstellung: Die Spule habe einen großen Widerstand oder die Quelle liefere langsam. Die Rechnung mit der Zeitkonstante geht im Level „Die Zeitkonstante einstellen“ weiter.",
  },
  {
    art: "erklaeren",
    id: "induktion-e-energie",
    titel: "Die Spule als Energiespeicher",
    anknuepfung: "Ohne Quelle floss noch Strom, der Widerstand wurde warm. Wie viel Energie steckte in der Spule?",
    lernziel: "Du berechnest die Energie im Magnetfeld einer Spule und verstehst damit die Induktivität.",
    bloecke: [
      { typ: "text", text: "Nach dem Ausschalten setzt der Widerstand die Leistung $P = R \\cdot I^{2}$ um, solange noch Strom fließt. Die Energie ist die Fläche unter der Kurve von $P$." },
      { typ: "bild", bild: "induktion-energie", unterschrift: "Verstelle $L$ und den Anfangsstrom $I_{0}$. Die farbige Fläche ist die abgegebene Energie." },
      { typ: "text", text: "Die Rechnung dieser Fläche ergibt $R \\cdot I_{0}^{2} \\cdot \\frac{\\tau}{2}$. Mit $\\tau = \\frac{L}{R}$ fällt der Widerstand heraus." },
      { typ: "formel", tex: "W = \\frac{1}{2} \\cdot L \\cdot I^{2}", text: "Energie des Magnetfeldes einer Spule. Vergleiche den Kondensator: $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$." },
      { typ: "text", text: "Damit lässt sich die Induktivität auch als Speichereigenschaft lesen: $L = \\frac{2W}{I^{2}}$. Sie sagt, wie viel Energie die Spule bei einem bestimmten Strom speichert." },
      { typ: "merke", text: "Beim Ausschalten treibt die Spule den Strom weiter. Über eine Brücke klingt er mit $\\tau = \\frac{L}{R}$ ab. Öffnest du den Schalter ohne Brücke, muss der Strom in winziger Zeit auf null fallen: Dann ist $\\frac{\\Delta I}{\\Delta t}$ riesig, und es entsteht eine sehr hohe Spannung." },
      { typ: "merke", text: "Die Spule speichert Energie im Magnetfeld, $W = \\frac{1}{2} L \\cdot I^{2}$ ($L$ Induktivität, $I$ Strom). Der Kondensator speichert sie im elektrischen Feld, $W = \\frac{1}{2} C \\cdot U^{2}$ ($C$ Kapazität, $U$ Spannung)." },
    ],
    fragen: [
      {
        frage: "Du verdoppelst den Strom durch dieselbe Spule. Wie ändert sich die gespeicherte Energie?",
        optionen: ["Sie wird viermal so groß.", "Sie wird doppelt so groß.", "Sie bleibt gleich groß."],
        richtig: 0,
        erklaerung: "Der Strom steht im Quadrat: $W = \\frac{1}{2} L \\cdot I^{2}$. Doppelter Strom heißt vierfache Energie. Die Spule selbst ändert sich nicht.",
      },
      {
        frage: "Parallel zu einer Spule an $6\\,\\mathsf{V}$ liegt eine Glimmlampe, die erst ab etwa $80\\,\\mathsf{V}$ leuchtet. Wann blitzt sie auf?",
        optionen: [
          "Beim Öffnen des Schalters, weil der Strom dann sehr schnell abfällt.",
          "Beim Schließen des Schalters, weil die Quelle dann neu dazukommt.",
          "Gar nicht, weil die Quelle nur ein Bruchteil der nötigen Spannung hat.",
        ],
        richtig: 0,
        erklaerung: "Die Spannung der Spule richtet sich nach $\\frac{\\Delta I}{\\Delta t}$, nicht nach der Quelle. Beim Schließen steigt der Strom nur langsam, die Spannung bleibt bei höchstens $6\\,\\mathsf{V}$.",
      },
    ],
    kriterien: "Energie im Magnetfeld, Induktivität aus der Energiebetrachtung, Analogie zum Kondensator. Die Fläche unter $P(t)$ wird nur benutzt, nicht integriert.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu), neue Level stehen am Ende */
export const INDUKTION_LEVEL: KursLevel[] = [
  L_GENERATOR, L_FLUSSDICHTE, L_PHI, L_WINDUNGEN, L_GESCHWINDIGKEIT, L_LENZ, L_RING_FEHLER, L_SELBST_KERN, L_SELBST_TAU, L_KONTROLLE, L_ABLESEN, L_FELDSPULE, L_SELBST_AUS,
];

/** Der Kurs „Induktion“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Wie entsteht eine Spannung durch ein Magnetfeld? Du sagst sie voraus, misst sie am Oszilloskop, bestimmst die Stärke eines Magneten und erkundest Generator, Thomson-Ring und Selbstinduktion.",
  leitfrage: "Wie entsteht eine Spannung ganz ohne Batterie?",
  antwort: "Eine Spannung entsteht, sobald sich der magnetische Fluss durch eine Spule ändert. Das geschieht, wenn sich das Feld, die Fläche im Feld oder die Stellung der Spule ändert. Je schneller die Änderung und je mehr Windungen, desto größer ist sie: $U_{\\mathrm{ind}} = -N \\cdot \\frac{\\Delta \\Phi}{\\Delta t}$.",
  kapitel: [
    {
      id: "ind-gesetz",
      titel: "Wann entsteht Spannung?",
      lernziel: "Du erklärst, wann eine Induktionsspannung entsteht und wovon ihr Betrag und ihr Vorzeichen abhängen.",
      frage: "Wann entsteht in einer Spule eine Spannung, und wovon hängt ab, wie groß sie ist?",
      fazit: "Eine Spannung entsteht nur, während sich der Fluss ändert. Sie wächst mit der Änderungsrate und der Windungszahl.",
      level: [erkl("induktion-e-beobachten"), L_PHI, erkl("induktion-e-fluss"), L_FELDSPULE, L_WINDUNGEN, erkl("induktion-e-gesetz"), erkl("induktion-e-diagramm")],
    },
    {
      id: "ind-messen",
      titel: "Nachmessen und anwenden",
      lernziel: "Du prüfst das Induktionsgesetz mit eigenen Messungen, bestimmst eine Flussdichte und beschreibst eine Anwendung.",
      frage: "Stimmt das Gesetz, wenn du selbst nachmisst, und wozu taugt es?",
      fazit: "Deine Messwerte passen zum Gesetz, und aus ihnen folgt die Stärke eines unbekannten Magneten. Die Technik nutzt es für Strom aus Bewegung und Laden ohne Kabel.",
      level: [L_ABLESEN, L_KONTROLLE, L_FLUSSDICHTE, L_GESCHWINDIGKEIT, erkl("induktion-e-anwendung")],
    },
    {
      id: "ind-lenz",
      titel: "Wechselspannung und Richtung",
      lernziel: "Du erklärst die Wechselspannung eines Generators und bestimmst die Richtung des Induktionsstroms.",
      frage: "Welche Spannung liefert eine drehende Spule, und wohin fließt der Strom?",
      fazit: "Die drehende Spule liefert eine sinusförmige Spannung, und der Strom wirkt stets seiner Ursache entgegen. Offen ist, was eine Spule mit sich selbst macht.",
      niveau: "eA",
      level: [L_GENERATOR, erkl("induktion-e-sinus"), L_LENZ, erkl("induktion-e-lenz"), L_RING_FEHLER],
    },
    {
      id: "ind-selbst",
      titel: "Selbstinduktion",
      lernziel: "Du erklärst Ein- und Ausschalten einer Spule, ihre Induktivität und die gespeicherte Energie.",
      frage: "Was geschieht, wenn eine Spule den Fluss durch sich selbst ändert?",
      fazit: "Die Spule bremst jede Änderung ihres Stroms, mit der Zeitkonstante $\\tau = \\frac{L}{R}$, und speichert Energie in ihrem Magnetfeld.",
      niveau: "eA",
      level: [L_SELBST_KERN, erkl("induktion-e-selbst"), L_SELBST_TAU, L_SELBST_AUS, erkl("induktion-e-energie")],
    },
  ],
};
