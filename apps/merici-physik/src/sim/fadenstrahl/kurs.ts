// Kurs „Elektronen im Magnetfeld“ am Fadenstrahlrohr: eine Untersuchung zur Frage, wie man die Masse eines Elektrons bestimmt.
//   1 Strahl und Kreisbahn (gA): Strahl, Kreisbahn, Fehlersuche Kolben gedreht, Lorentzkraft
//   2 Was die Größe des Kreises bestimmt (gA): Vorhersage Strom, Untersuchung, Vorhersage Spannung, Kreisbahn, Energiesatz, Marke (zweite Marke freiwillig)
//   3 Radien messen, Teilchen trennen (gA): Fehlersuche Heizung (freiwillig), Ablesen, eigene Messreihe (Messauftrag), andere Teilchen
//   4 Die Masse selbst bestimmen (eA): Auswertungsweg, Herleitung der Formel für e/m, e/m aus der Steigung (Messauftrag), Masse aus zweiter Messreihe, schräger Start, Zusammenfassung mit Genauigkeit
// Messen heißt hier ablesen: In den Leveln mit Zustand `ablesen` (1 mit Hilfslinie, 2 ohne) liest das Kind den Durchmesser an der Skala, rechnet r = d : 2 und trägt r ein.
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten), meist eine Verständnisfrage und eine Musterlösung, die der Selbsttest gegen das Ziel prüft.
// Statuszeile und Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K } from "./physik";

/** spezifische Ladung des Elektrons in C/kg (Literaturwert, Ziel von Level „faden-6-em“) */
export const FADEN_E_MIT_M = K.e / K.m;

/** feste Sperrliste der Fehlerquellen-Schalter (Erdfeld, Restgas, Ablesefehler), damit der Kurs eindeutig bleibt */
const FEHLERQUELLEN = ["erdfeld", "restgas", "ablesefehler"];

const L_MARKE_U: KursLevel = {
  id: "faden-3-marke",
  titel: "Strahl auf die 8-cm-Marke legen",
  sim: "fadenstrahlrohr",
  lernziel: "Du erkennst, dass sich der Kreis über die Spannung und über den Spulenstrom auf eine Marke legen lässt, und erklärst, was bei beiden Wegen mit den Elektronen geschieht (gA).",
  anknuepfung: "Du weißt jetzt, was den Radius bestimmt. Damit kannst du einen Kreis gezielt herstellen.",
  aufgabe: "Lege den Strahl auf einen Kreis mit dem Durchmesser $8\\,\\mathsf{cm}$: Er berührt dann oben die 8-cm-Marke. Dafür darfst du die Spannung $U_B$ oder den Spulenstrom $I$ verändern.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Lege den Strahl auf einen Kreis mit $8\\,\\mathsf{cm}$ Durchmesser, er berührt dann oben die 8-cm-Marke. Du darfst $U_B$ oder $I$ verändern.", regler: ["U", "I"] }],
  },
  setup: { start: { heizung: true, U: 150, I: 1, umgepolt: false, winkel: 90 }, gesperrt: ["heizung", "umgepolt", "winkel", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl soll auf einem Kreis laufen" },
      { groesse: "d", wert: 0.08, tol: 0.002, beschreibung: "Der Durchmesser soll 8 cm sein (auf 2 mm genau)" },
    ],
  },
  tipps: [
    "Der Kreis ist größer als die 8-cm-Marke. Welche Regler verändern die Größe des Kreises? Probiere beide aus und beobachte, in welche Richtung sich der Kreis verändert.",
    "Eine kleinere Spannung macht die Elektronen langsamer, ein größerer Strom lenkt sie stärker ab. Beides verkleinert den Kreis. Wähle einen der beiden Wege.",
    "Verändere den Regler in kleinen Schritten und beobachte die Marken. Wie klein muss der Kreis sein, damit er oben die 8-cm-Marke berührt?",
  ],
  fragen: { vorher: "Was passiert mit dem Radius, wenn du die Spannung verkleinerst?", nachher: "Du kannst die Marke über $U_B$ oder über $I$ erreichen. Was macht jeder der beiden Regler mit den Elektronen?" },
  verstaendnis: {
    frage: "Der Strahl lässt sich auf zwei Wegen auf die Marke legen: mit kleinerem $U_B$ oder mit größerem $I$. Was ist an den Elektronen jeweils anders?",
    optionen: [
      "Bei kleinerem $U_B$ sind sie langsamer, bei größerem $I$ gleich schnell, aber stärker abgelenkt.",
      "In beiden Fällen sind sie langsamer, denn ein kleinerer Kreis bedeutet weniger Geschwindigkeit.",
      "In beiden Fällen sind sie gleich schnell, nur das Feld ist jeweils anders.",
      "Bei größerem $I$ sind sie schneller, weil mehr Strom die Elektronen antreibt.",
    ],
    richtig: 0,
    erklaerung: "Die Spannung gibt den Elektronen ihre Geschwindigkeit. Mit kleinerem $U_B$ sind sie langsamer, und dasselbe Feld lenkt sie stärker ab. Der Spulenstrom ändert nur das Feld und damit die Kraft, nicht die Geschwindigkeit. Beide Wege verkleinern den Radius $r = \\frac{m \\cdot v}{e \\cdot B}$.",
  },
  kriterien: "Zwei Wege sind möglich (kleineres $U_B$ oder größerer Strom $I$), beide Regler sind frei, der Aufbau ist gesperrt. Musterlösung bei $I = 1\\,\\mathsf{A}$: $U_B = 85\\,\\mathsf{V}$ ergibt $d \\approx 8\\,\\mathsf{cm}$, denn bei gleichem $B$ gilt $r \\sim \\sqrt{U_B}$.",
  musterloesung: { zustand: { U: 85 } },
};

const L_EM: KursLevel = {
  id: "faden-6-em",
  titel: "e/m aus der Steigung bestimmen",
  sim: "fadenstrahlrohr",
  lernziel: "Du bestimmst die spezifische Ladung des Elektrons mit einer eigenen Messreihe: Du planst, liest Radien an der Skala ab und wertest $r^{2}$ gegen $U_B$ aus (eA).",
  anknuepfung: "Du weißt, wie aus Spannung, Feld und Radius die spezifische Ladung $\\frac{e}{m}$ folgt. Jetzt bestimmst du sie selbst.",
  aufgabe: "Wie groß ist die spezifische Ladung $\\frac{e}{m}$ des Elektrons? Miss mindestens fünfmal, werte die Messreihe aus und gib $\\frac{e}{m}$ an. Rechne vorher in Grundeinheiten um.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss mindestens fünfmal. Tippe auf „Messwert übernehmen“, lies den Durchmesser $d$ an der Skala ab und trage $r = \\frac{d}{2}$ in cm ein.", regler: ["heizung", "U", "I"], bild: "fs-lupe" }],
    auswerten: "Werte deine Messreihe aus und gib $\\frac{e}{m}$ in $\\mathsf{\\frac{C}{kg}}$ an. Rechne vorher in Grundeinheiten um.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Wie sieht eine brauchbare Messreihe aus?",
      optionen: ["Ich ändere $U_B$ oder $I$ und halte die andere Größe fest.", "Ich ändere $U_B$ und $I$ bei jeder Messung gemeinsam.", "Ich messe fünfmal genau dieselbe Einstellung."],
      richtig: 0,
      erklaerung: "Änderst du $U_B$ und $I$ gemeinsam, vermischen sich zwei Wirkungen. Fünfmal dieselbe Einstellung zeigt nur, wie genau du abliest, aber keinen Zusammenhang.",
    },
    {
      frage: "Was trägst du auf, damit die Punkte auf einer Ursprungsgeraden liegen?",
      optionen: ["$r$ gegen $U_B$ oder $r$ gegen $B$", "$r^{2}$ gegen $U_B$ oder $\\frac{1}{r}$ gegen $B$", "$r$ gegen $U_B^{2}$ oder $r$ gegen $B^{2}$"],
      richtig: 1,
      erklaerung: "Aus Energiesatz und Kreisbahn folgt $r \\sim \\frac{\\sqrt{U_B}}{B}$. Gerade wird es, wenn du $r^{2}$ gegen $U_B$ oder $\\frac{1}{r}$ gegen $B$ aufträgst. Die anderen Auftragungen ergeben gekrümmte Kurven.",
    },
  ],
  setup: { start: { heizung: true, U: 100, I: 1.3, umgepolt: false, winkel: 90, ablesen: 2 }, gesperrt: ["umgepolt", "winkel", "erdfeld", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["r2-U", "1r-B"], ergebnisVerbergen: true },
  anzeigen: ["fs-lupe"],
  ziel: { typ: "ergebnis", groesse: "e/m", wert: FADEN_E_MIT_M, relTol: 0.06, einheit: "C/kg", auswertung: "r2-U", mindest: 5 },
  tipps: [
    "Nimm mehrere Messungen auf, mit verschiedenen Spannungen oder mit verschiedenen Spulenströmen. Lies jedes Mal den Durchmesser an der Skala ab (die Lupe hilft), halbiere ihn und trage den Radius ein. Unter etwa 3 cm Radius wird die Ablesung ungenau.",
    "Das Magnetfeld $B$ steht in der Tabelle, berechnet aus dem Spulenstrom. Die Formel für Helmholtzspulen steht unter „Mehr“ bei „Spulendaten anzeigen“.",
    "Bei $r^{2}$ gegen $U_B$ mit der Steigung $a$ gilt $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$, bei $\\frac{1}{r}$ gegen $B$ mit der Steigung $s$ gilt $\\frac{e}{m} = 2 \\cdot U_B \\cdot s^{2}$. Rechne zuerst um: $1\\,\\mathsf{cm^{2}} = 0{,}0001\\,\\mathsf{m^{2}}$ und $1\\,\\mathsf{mT} = 0{,}001\\,\\mathsf{T}$.",
  ],
  fragen: { nachher: "Notiere dir deinen Wert für $\\frac{e}{m}$, du vergleichst ihn gleich. Welche abgelesene oder eingestellte Größe macht bei deinem Ergebnis die größte Unsicherheit? Bedenke, dass $r$ quadratisch eingeht." },
  verstaendnis: {
    frage: "Warum liegen die Punkte von $r^{2}$ gegen $U_B$ auf einer Ursprungsgeraden?",
    optionen: [
      "Weil der Radius selbst proportional zu $U_B$ ist, denn $r \\sim v$ und $v \\sim U_B$.",
      "Bei festem $B$ gilt $r^{2} \\sim U_B$, denn $r \\sim v$ und $v^{2} \\sim U_B$.",
      "Weil das Magnetfeld bei größerer Spannung stärker wird und den Kreis vergrößert.",
    ],
    richtig: 1,
    erklaerung: "Aus $e \\cdot U_B = \\frac{1}{2} m v^{2}$ folgt $v^{2} \\sim U_B$. Wegen $r = \\frac{m \\cdot v}{e \\cdot B}$ ist $r^{2} \\sim v^{2}$. Der Radius allein ist nicht proportional zu $U_B$, sondern zu $\\sqrt{U_B}$, und das Magnetfeld hängt nur vom Spulenstrom ab, nicht von der Spannung.",
  },
  kriterien: "Ergebnis innerhalb von 6 % vom Literaturwert $1{,}76 \\cdot 10^{11}\\,\\mathsf{\\frac{C}{kg}}$ (der Selbsttest rechnet den schlechtesten Fall: alle Ablesungen um die Toleranz von $0{,}75\\,\\mathsf{mm}$ daneben). Der Spulenstrom ist frei, die Auswertung meldet, wenn er sich zwischen den Messungen geändert hat. Bei Radien unter etwa 3 cm wird die Ablesung ungenau, die Musterlösung bleibt darüber.",
  musterloesung: { messreihe: [{ U: 100 }, { U: 140 }, { U: 180 }, { U: 220 }, { U: 260 }, { U: 300 }], reihen: { "1r-B": [1, 1.2, 1.4, 1.6, 1.8, 2].map((I) => ({ U: 200, I })) } },
};

const L_SICHTBAR: KursLevel = {
  id: "faden-1-sichtbar",
  titel: "Den Strahl sichtbar machen",
  sim: "fadenstrahlrohr",
  lernziel: "Du erkennst, dass ein Strahl nur entsteht, wenn Elektronen austreten und schnell genug sind, um das Restgas zum Leuchten zu bringen (gA).",
  anknuepfung: "Ein Elektron passt auf keine Waage. Was es trotzdem verrät, zeigt sich, wenn du es in Bewegung bringst und ablenkst: Dafür brauchst du zuerst einen Strahl.",
  aufgabe: "Vor dir steht das Fadenstrahlrohr: ein Glaskolben mit wenig Wasserstoffgas, darin eine Elektronenkanone. Noch ist nichts zu sehen. Stelle den Versuch so ein, dass ein Strahl leuchtet.",
  ablauf: {
    tun: [{ titel: "Einschalten", text: "Stelle den Versuch so ein, dass im Kolben ein Strahl leuchtet.", regler: ["heizung", "U"] }],
  },
  setup: { start: { heizung: false, U: 0, I: 0, umgepolt: false, winkel: 90 }, gesperrt: ["I", "umgepolt", "winkel", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "sichtbar", ist: true, beschreibung: "Im Kolben soll ein Strahl leuchten" }] },
  tipps: [
    "Ein Strahl entsteht in zwei Schritten: Zuerst müssen Elektronen aus der Glühkathode austreten, dann müssen sie schnell werden.",
    "Welche Regler gehören zu diesen beiden Schritten? Einer macht die Kathode glühend, ein anderer beschleunigt die Elektronen zur Anode.",
    "Schalte die Heizung ein und erhöhe dann die Beschleunigungsspannung $U_B$ langsam. Beobachte, ab wann der Strahl leuchtet.",
  ],
  fragen: { vorher: "Welche zwei Dinge braucht ein Elektronenstrahl, bevor er entstehen kann?" },
  verstaendnis: {
    frage: "Warum leuchtet der Strahl im Kolben?",
    optionen: [
      "Die Glühkathode strahlt Licht aus, das den ganzen Kolben füllt.",
      "Schnelle Elektronen stoßen auf Gasatome und regen sie zum Leuchten an.",
      "Die Elektronen selbst leuchten, weil sie so heiß wie die Kathode sind.",
      "Das Restgas leuchtet von allein, sobald die Heizung eingeschaltet ist.",
    ],
    richtig: 1,
    erklaerung: "Im Kolben ist wenig Wasserstoffgas. Stoßen schnelle Elektronen auf Gasatome, geben diese die aufgenommene Energie als Licht ab. Die Elektronen selbst sind unsichtbar, man sieht nur das Leuchten entlang ihrer Bahn. Die Kathode glüht nur schwach, und ohne schnelle Elektronen bleibt das Gas dunkel.",
  },
  kriterien: "Zwei Bedingungen: Die Glühkathode muss heizen (sonst keine Elektronen) und $U_B$ muss groß genug sein, damit die Stoßanregung das Gas zum Leuchten bringt (hier ab etwa $30\\,\\mathsf{V}$).",
  musterloesung: { zustand: { heizung: true, U: 150 } },
};

const L_KREIS: KursLevel = {
  id: "faden-2-kreis",
  titel: "Eine Kreisbahn erzeugen",
  sim: "fadenstrahlrohr",
  lernziel: "Du findest heraus, dass die Richtung der Ablenkung von der Stromrichtung in den Spulen abhängt und ein genügend starkes Feld den Strahl auf einen geschlossenen Kreis zwingt (gA).",
  anknuepfung: "Der Strahl lief geradeaus. Jetzt sind Spulen eingeschaltet, aber noch nicht passend: Du musst den Strahl gezielt ablenken.",
  aufgabe: "Zwei Spulen erzeugen ein Magnetfeld, doch der Strahl schließt sich noch nicht zu einem Kreis. Bringe ihn mit dem Spulenstrom $I$ und dem Polwender (er kehrt die Stromrichtung um) auf einen Kreis, der den Kolben nicht verlässt.",
  ablauf: {
    tun: [{ titel: "Kreis", text: "Bringe den Strahl mit dem Spulenstrom $I$ und dem Polwender auf einen Kreis, der den Kolben nicht verlässt.", regler: ["I", "umgepolt"] }],
  },
  setup: { start: { heizung: true, U: 120, I: 0.3, umgepolt: true, winkel: 90 }, gesperrt: ["U", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl soll auf einem Kreis laufen" },
      { groesse: "geschlossen", ist: true, beschreibung: "Der Kreis soll sich schließen, ohne das Glas zu treffen" },
    ],
  },
  tipps: [
    "Ein Magnetfeld lenkt die Elektronen ab, und wohin sie abbiegen, hängt von der Richtung des Feldes ab. Beobachte zuerst, in welche Richtung der Strahl jetzt abbiegt.",
    "Mit dem Polwender kehrst du den Strom in den Spulen und damit das Magnetfeld um. Der Strahl muss in den Kolben hinein abbiegen und nicht zur Glaswand hin.",
    "Stimmt die Richtung, ist der Kreis aber zu groß und trifft das Glas, dann hilft ein stärkeres Magnetfeld. Wie änderst du es?",
  ],
  fragen: { vorher: "In welche Richtung biegt der Strahl ab, wenn du den Polwender umlegst?" },
  verstaendnis: {
    frage: "Du legst den Polwender um und der Strahl biegt in die andere Richtung ab. Warum?",
    optionen: [
      "Die Elektronen werden langsamer und fliegen deshalb in eine andere Richtung.",
      "Mit dem Strom kehrt sich das Feld um, und damit die Kraft auf die Elektronen.",
      "Die Spannung an der Kanone kehrt sich um, deshalb starten die Elektronen andersherum.",
    ],
    richtig: 1,
    erklaerung: "Die Kraft auf die Elektronen hängt von der Richtung des Magnetfeldes ab. Kehrt sich das Feld um, kehrt sich auch die Kraft um. Die Geschwindigkeit der Elektronen und die Spannung an der Kanone ändern sich dabei nicht, denn der Polwender liegt nur im Stromkreis der Spulen.",
  },
  kriterien: "Richtung (Polwender) und Stärke (Strom) müssen beide stimmen. Die Kraft steht senkrecht zur Geschwindigkeit und zum Feld, deshalb entsteht ein Kreis. Bei $U_B = 120\\,\\mathsf{V}$ schließt sich der Kreis ab etwa $0{,}8\\,\\mathsf{A}$.",
  musterloesung: { zustand: { I: 1, umgepolt: false } },
};

const L_VORHERSAGE_I: KursLevel = {
  id: "faden-3-vorhersage-strom",
  titel: "Vorhersage: Doppelter Spulenstrom",
  sim: "fadenstrahlrohr",
  lernziel: "Du sagst vorher, wie sich der Kreis bei stärkerem Magnetfeld verändert, und begründest es mit der Kraft auf die Elektronen (gA).",
  anknuepfung: "Du kannst den Strahl auf einen Kreis zwingen. Aber wie ändert sich dieser Kreis, wenn das Feld stärker wird?",
  aufgabe: "Der Strahl läuft bei $U_B = 100\\,\\mathsf{V}$ und $I = 0{,}8\\,\\mathsf{A}$ auf einem Kreis. Du verdoppelst den Spulenstrom. Entscheide zuerst, was mit dem Kreis passiert. Probiere es dann in der Simulation aus und begründe.",
  ablauf: {
    vermuten: "Der Strahl läuft bei $U_B = 100\\,\\mathsf{V}$ und $I = 0{,}8\\,\\mathsf{A}$ auf einem Kreis. Gleich verdoppelst du den Spulenstrom.",
    tun: [{ titel: "Prüfen", text: "Verdopple den Spulenstrom von $0{,}8\\,\\mathsf{A}$ auf $1{,}6\\,\\mathsf{A}$. Vergleiche den Kreis mit vorher.", regler: ["I"] }],
  },
  setup: { start: { heizung: true, U: 100, I: 0.8, umgepolt: false, winkel: 90 }, gesperrt: ["U", "umgepolt", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Der Kreis hat jetzt einen Radius von etwa $5{,}4\\,\\mathsf{cm}$. Wie groß ist der Radius, wenn du den Spulenstrom verdoppelst?",
      optionen: ["größer: etwa $10{,}8\\,\\mathsf{cm}$", "gleich: etwa $5{,}4\\,\\mathsf{cm}$", "kleiner: etwa $2{,}7\\,\\mathsf{cm}$", "kleiner: etwa $1{,}4\\,\\mathsf{cm}$"],
      richtig: 2,
    },
    versuch: [{ groesse: "I", wert: 1.6, tol: 0.02, beschreibung: "Stelle den Spulenstrom auf 1,6 A" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Elektronen werden schneller, deshalb brauchen sie einen größeren Kreis.",
        "Das Magnetfeld bremst die Elektronen, deshalb bleiben sie auf einem kleineren Kreis.",
        "Das stärkere Feld lenkt die gleich schnellen Elektronen stärker ab, der Kreis wird enger.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Vergleiche die Kreise vorher und nachher: In welche Richtung hat sich die Größe geändert? Überlege auch, ob ein Magnetfeld am Tempo überhaupt etwas ändert.",
        "Würden die Elektronen gebremst, müsste die Bahn auf ihrem Weg immer enger werden. Der Kreis schließt sich aber sauber. In welche Richtung zeigt die Kraft?",
        null,
      ],
      erklaerung: "Das Magnetfeld ändert nur die Richtung der Geschwindigkeit, nicht ihren Betrag. Bei doppeltem Strom ist das Feld doppelt so stark und damit auch die Lorentzkraft. Dieselben schnellen Elektronen laufen nun auf einem halb so großen Kreis.",
    },
  },
  tipps: [
    "Stelle den Strom höher und vergleiche den Kreis mit dem Bild vorher.",
    "Das Magnetfeld ist proportional zum Strom. Überlege, was ein stärkeres Feld mit der Kraft auf die Elektronen macht und ob sich dabei auch ihre Geschwindigkeit ändert.",
    "Die Lorentzkraft $F_{L} = e \\cdot v \\cdot B$ zwingt den Strahl auf die Kreisbahn. Was ändert sich an dieser Kraft, wenn $B$ doppelt so groß ist, $v$ aber gleich bleibt?",
  ],
  verstaendnis: {
    frage: "Du willst den Radius auf ein Viertel verkleinern, ohne $U_B$ zu ändern. Was machst du mit dem Spulenstrom?",
    optionen: ["Ich verdopple ihn.", "Ich vervierfache ihn.", "Ich halbiere ihn."],
    richtig: 1,
    erklaerung: "Der Radius ist umgekehrt proportional zu $B$ und damit zu $I$. Für ein Viertel des Radius braucht man das Vierfache des Stroms.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Physik: $r = \\frac{m \\cdot v}{e \\cdot B}$, also $r \\sim \\frac{1}{I}$ bei festem $U_B$.",
  musterloesung: { zustand: { I: 1.6 }, vorhersage: { wahl: 2, begruendung: 2 } },
};

const L_FEHLER_KOLBEN: KursLevel = {
  id: "faden-4-fehler-kolben",
  titel: "Fehlersuche: Der Strahl läuft geradeaus",
  sim: "fadenstrahlrohr",
  lernziel: "Du erkennst, dass auf Elektronen, die sich längs der Feldlinien bewegen, keine Kraft wirkt, und dass die Kraft am größten ist, wenn die Geschwindigkeit senkrecht zum Feld steht (gA).",
  anknuepfung: "Du hast den Strahl zum Kreis gebogen. Bei diesem Aufbau ist davon nichts zu sehen, obwohl er leuchtet.",
  aufgabe: "Der Strahl leuchtet, läuft aber geradeaus durch den Kolben, statt sich zu krümmen. Etwas am Aufbau stimmt nicht. Finde den Fehler, behebe ihn und nenne ihn.",
  ablauf: {
    tun: [{ titel: "Fehler finden", text: "Der Strahl läuft geradeaus, statt sich zu krümmen. Finde den Fehler und behebe ihn, bis der Strahl auf einem geschlossenen Kreis läuft." }],
  },
  // Alle Aufbauregler sind frei: Das Kind probiert, was den Strahl nicht verändert. Der Eindeutigkeitstest im Selbsttest sichert, dass nur der Winkel zum Kreis führt.
  setup: { start: { heizung: true, U: 120, I: 1.2, umgepolt: false, winkel: 0 }, gesperrt: [...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl soll auf einem Kreis laufen" },
      { groesse: "geschlossen", ist: true, beschreibung: "Der Kreis soll sich schließen, ohne das Glas zu treffen" },
    ],
    ursache: {
      frage: "Was war falsch eingestellt?",
      optionen: [
        "Der Polwender stand falsch, deshalb wurde der Strahl nicht abgelenkt.",
        "Die Spannung war zu klein, deshalb konnten die Elektronen das Feld nicht spüren.",
        "Der Kolben war so gedreht, dass die Elektronen längs der Feldlinien flogen.",
        "Der Spulenstrom war zu klein, deshalb war die Kraft zu schwach.",
      ],
      richtig: 2,
      erklaerung: "Fliegen die Elektronen parallel zum Magnetfeld ($\\alpha = 0^{\\circ}$), wirkt keine Kraft des Magnetfelds, egal wie groß $U_B$ und $I$ sind. Ein falscher Polwender würde den Strahl in die andere Richtung ablenken, nicht gar nicht. Ein kleiner Strom würde den Kreis größer machen, eine kleine Spannung ihn kleiner. In beiden Fällen wäre der Strahl gekrümmt und nicht gerade.",
    },
  },
  tipps: [
    "Der Strahl ist zu sehen, aber er krümmt sich nicht. Probiere die Regler nacheinander aus und beobachte nach jedem Schritt, ob sich der Strahl verändert.",
    "Reagiert der Strahl weder auf $U_B$ noch auf $I$ noch auf den Polwender, dann liegt es an der Lage des Kolbens zum Feld. Wie fliegen die Elektronen zu den Feldlinien?",
    "Der Regler für den Winkel $\\alpha$ zeigt, wie der Kolben gedreht ist. Welcher Winkel gehört zu einem Kreis?",
  ],
  fragen: { vorher: "Welche Regler verändern den Strahl, welche nicht? Probiere sie nacheinander aus und merke dir, was sich ändert." },
  verstaendnis: {
    frage: "Bei welchem Winkel $\\alpha$ zwischen Geschwindigkeit und Magnetfeld ist die Kraft auf die Elektronen am größten?",
    optionen: ["Bei $0^{\\circ}$", "Bei $45^{\\circ}$", "Bei $90^{\\circ}$"],
    richtig: 2,
    erklaerung: "Die Kraft ist proportional zu $\\sin(\\alpha)$. Sie ist bei $0^{\\circ}$ null und bei $90^{\\circ}$ am größten.",
  },
  kriterien: "Fehler: Kolben um seine Achse gedreht, $\\alpha = 0^{\\circ}$ statt $90^{\\circ}$. Alle Aufbauregler sind frei (nur die Fehlerquellen sind gesperrt), der Eindeutigkeitstest sichert, dass kein anderer Regler allein zum Kreis führt.",
  musterloesung: { zustand: { winkel: 90 }, ursache: 2 },
};

const L_MARKE_I: KursLevel = {
  id: "faden-5-marke-strom",
  titel: "Strahl mit dem Spulenstrom auf die 6-cm-Marke legen",
  sim: "fadenstrahlrohr",
  zusatz: true,
  lernziel: "Du erkennst, dass der Kreis mit wachsendem Spulenstrom kleiner wird, und erreichst dieselbe Marke auf einem zweiten Weg (gA).",
  anknuepfung: "Eine Marke hast du durch Probieren getroffen. Jetzt rechnest du vorher aus, wohin du drehen musst.",
  aufgabe: "Die Spannung bleibt fest. Bei $I = 1{,}00\\,\\mathsf{A}$ hat der Kreis einen Durchmesser von etwa $9{,}5\\,\\mathsf{cm}$. Rechne zuerst aus, bei welchem Strom er $6\\,\\mathsf{cm}$ hat, und stelle ihn dann ein.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Bei $1{,}00\\,\\mathsf{A}$ ist der Kreis etwa $9{,}5\\,\\mathsf{cm}$ breit. Rechne aus, bei welchem Strom der Durchmesser $6\\,\\mathsf{cm}$ ist, und stelle ihn ein.", regler: ["I"] }],
  },
  setup: { start: { heizung: true, U: 120, I: 1, umgepolt: false, winkel: 90 }, gesperrt: ["U", "umgepolt", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl soll auf einem Kreis laufen" },
      { groesse: "d", wert: 0.06, tol: 0.002, beschreibung: "Der Durchmesser soll 6 cm sein (auf 2 mm genau)" },
    ],
  },
  tipps: [
    "Bei fester Spannung bestimmt nur der Spulenstrom die Größe des Kreises. Wie hängen Radius und Strom zusammen?",
    "Es gilt $r \\sim \\frac{1}{I}$, also auch $d \\sim \\frac{1}{I}$. Das Produkt $d \\cdot I$ bleibt deshalb gleich.",
    "Setze $9{,}5\\,\\mathsf{cm} \\cdot 1{,}00\\,\\mathsf{A} = 6\\,\\mathsf{cm} \\cdot I$ an und löse nach $I$ auf.",
  ],
  fragen: { vorher: "Muss der Strom größer oder kleiner werden, damit der Kreis kleiner wird?", nachher: "Du hast die Marke jetzt über den Strom erreicht, vorher über die Spannung. Welchen Weg kannst du genauer einstellen, und woran liegt das?" },
  kriterien: "Zweiter Weg zum Radius: $r \\sim \\frac{1}{I}$ bei festem $U_B$. Musterlösung bei $U_B = 120\\,\\mathsf{V}$ ist $I = 1{,}58\\,\\mathsf{A}$. Eine Verständnisfrage gibt es nicht mehr: Den Vergleich der beiden Wege stellt die Verständnisfrage von „Strahl auf die 8-cm-Marke legen“.",
  musterloesung: { zustand: { I: 1.58 } },
};

const L_VORHERSAGE_U: KursLevel = {
  id: "faden-7-vorhersage-spannung",
  titel: "Vorhersage: Doppelte Beschleunigungsspannung",
  sim: "fadenstrahlrohr",
  lernziel: "Du sagst vorher, wie der Radius von $U_B$ abhängt, und begründest es mit dem Energieerhalt $e \\cdot U_B = \\frac{1}{2} m v^{2}$ (gA).",
  anknuepfung: "Mehr Spannung macht den Kreis größer. Aber um wie viel?",
  aufgabe: "Bei $U_B = 100\\,\\mathsf{V}$ und $I = 1{,}5\\,\\mathsf{A}$ läuft der Strahl auf einem Kreis. Die Zahlen an den Marken im Kolben geben den Durchmesser an, der Radius ist die Hälfte. Du verdoppelst die Spannung. Entscheide zuerst, wie sich der Radius verändert. Probiere es dann in der Simulation aus und begründe.",
  ablauf: {
    vermuten: "Bei $U_B = 100\\,\\mathsf{V}$ und $I = 1{,}5\\,\\mathsf{A}$ läuft der Strahl auf einem Kreis. Die Marken zeigen den Durchmesser. Gleich verdoppelst du $U_B$.",
    tun: [{ titel: "Prüfen", text: "Stelle $U_B = 200\\,\\mathsf{V}$ ein. Lies an den Marken ab, wie groß der Kreis jetzt ist.", regler: ["U"] }],
  },
  setup: { start: { heizung: true, U: 100, I: 1.5, umgepolt: false, winkel: 90 }, gesperrt: ["I", "umgepolt", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Der Kreis hat bei $U_B = 100\\,\\mathsf{V}$ einen Radius von etwa $2{,}9\\,\\mathsf{cm}$. Wie groß ist der Radius bei $U_B = 200\\,\\mathsf{V}$?",
      optionen: ["etwa $5{,}8\\,\\mathsf{cm}$", "etwa $4{,}1\\,\\mathsf{cm}$", "etwa $2{,}9\\,\\mathsf{cm}$", "etwa $1{,}4\\,\\mathsf{cm}$"],
      richtig: 1,
    },
    versuch: [{ groesse: "U", wert: 200, tol: 3, beschreibung: "Stelle die Beschleunigungsspannung auf 200 V" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Aus $e \\cdot U_B = m \\cdot v$ folgt: Bei doppeltem $U_B$ wird $v$ doppelt so groß, und $r$ ist proportional zu $v$.",
        "Aus $e \\cdot U_B = \\frac{1}{2} m v^{2}$ folgt: Bei doppeltem $U_B$ wächst $v$ nur um $\\sqrt{2}$, und $r$ ist proportional zu $v$.",
        "Aus $B \\sim U_B$ folgt: Bei doppeltem $U_B$ wird auch das Feld stärker, und $r = \\frac{m \\cdot v}{e \\cdot B}$ wird kleiner.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "$e \\cdot U_B$ ist eine Energie, $m \\cdot v$ aber nicht. Welche Energie hat ein bewegtes Teilchen?",
        null,
        "Das Feld kommt nur von den Spulen, und der Spulenstrom ist hier fest. Vergleiche außerdem, ob der Kreis größer oder kleiner geworden ist.",
      ],
      erklaerung: "Aus $e \\cdot U_B = \\frac{1}{2} m v^{2}$ folgt $v = \\sqrt{\\frac{2 \\cdot e \\cdot U_B}{m}}$. Wegen $r = \\frac{m \\cdot v}{e \\cdot B}$ gilt $r \\sim \\sqrt{U_B}$, und $\\sqrt{2} \\approx 1{,}4$. Der Kreis wächst also nicht auf das Doppelte, und der Spulenstrom und damit das Magnetfeld bleiben gleich.",
    },
  },
  tipps: [
    "Probiere es aus und vergleiche den Kreis vor und nach der Änderung an den Marken.",
    "Die Spannung beschleunigt die Elektronen und gibt ihnen kinetische Energie. Wie hängt diese Energie von der Geschwindigkeit ab?",
    "Aus $e \\cdot U_B = \\frac{1}{2} m v^{2}$ folgt, wie $v$ von $U_B$ abhängt. Der Radius ist proportional zu $v$.",
  ],
  verstaendnis: {
    frage: "Du willst den Radius verdoppeln und änderst nur $U_B$. Welche Spannung brauchst du?",
    optionen: ["Die doppelte Spannung", "Die vierfache Spannung", "Die achtfache Spannung"],
    richtig: 1,
    erklaerung: "Der Radius ist proportional zu $\\sqrt{U_B}$. Für den doppelten Radius muss $\\sqrt{U_B}$ doppelt so groß sein, also $U_B$ viermal so groß.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: $r$ sei proportional zu $U_B$. Richtig ist $r \\sim \\sqrt{U_B}$. Alle vier Antworten der Vorhersage haben dasselbe Zahlenformat, richtig ist $2{,}9\\,\\mathsf{cm} \\cdot \\sqrt{2} \\approx 4{,}1\\,\\mathsf{cm}$.",
  musterloesung: { zustand: { U: 200 }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_FEHLER_HEIZUNG: KursLevel = {
  id: "faden-8-fehler-heizung",
  titel: "Fehlersuche: Der Messaufbau zeigt nichts",
  sim: "fadenstrahlrohr",
  zusatz: true,
  lernziel: "Du prüfst einen Aufbau systematisch und erkennst, dass ohne glühende Kathode keine Elektronen austreten (gA).",
  anknuepfung: "Du willst den Radius messen. Am echten Gerät läuft aber nicht jeder Aufbau auf Anhieb.",
  aufgabe: "Du willst messen, aber im Kolben ist kein Strahl zu sehen. Prüfe den ganzen Aufbau: Es kann mehr als ein Fehler sein. Am Ende soll ein Kreis stehen, den du an der Skala messen kannst.",
  ablauf: {
    tun: [{ titel: "Fehler finden", text: "Kein Strahl zu sehen. Prüfe den ganzen Aufbau, es kann mehr als ein Fehler sein. Am Ende soll ein Kreis stehen, den du an der Skala messen kannst." }],
  },
  // Alle Aufbauregler sind frei; der Eindeutigkeitstest im Selbsttest sichert, dass nur die Heizung zum Strahl führt.
  setup: { start: { heizung: false, U: 150, I: 1.5, umgepolt: true, winkel: 90 }, gesperrt: [...FEHLERQUELLEN], schema: false, werkzeuge: ["tabelle"] },
  anzeigen: [],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [
      { groesse: "sichtbar", ist: true, beschreibung: "Im Kolben soll ein Strahl leuchten" },
      { groesse: "d", mindest: 0.01, beschreibung: "Der Kreis soll sich nach oben schließen, sodass du ihn messen kannst" },
    ],
    ursache: {
      frage: "Was war falsch eingestellt?",
      optionen: [
        "Die Spannung war zu klein, und der Polwender lenkte den Strahl nach unten.",
        "Die Kathode war nicht beheizt, und der Polwender lenkte den Strahl nach unten.",
        "Die Kathode war nicht beheizt, und der Spulenstrom war viel zu klein.",
        "Die Spannung war zu klein, und der Spulenstrom war viel zu groß.",
      ],
      richtig: 1,
      erklaerung: "Ohne Heizung treten keine Elektronen aus. Der Polwender stand so, dass die Kraft nach unten zeigte, weg von der Skala. Die Spannung von $150\\,\\mathsf{V}$ reicht aus, denn das Gas leuchtet schon ab etwa $30\\,\\mathsf{V}$, und mit $1{,}5\\,\\mathsf{A}$ hat der Kreis eine gut messbare Größe.",
    },
  },
  tipps: [
    "Im Kolben ist nichts zu sehen. Was braucht ein Strahl, damit er überhaupt entsteht? Schau dir die Regler der Reihe nach an und beobachte, ob sich im Bild etwas verändert.",
    "Die Kathode in der Kanone glüht, wenn sie heizt. Wie sieht sie jetzt aus? Ändert sich etwas, wenn du $U_B$, $I$ oder den Polwender verstellst?",
    "Sieh zuerst nach, ob die Kathode glüht. Ist der Strahl dann da, prüfe, in welche Richtung er abbiegt.",
  ],
  verstaendnis: {
    frage: "Warum muss die Kathode glühen?",
    optionen: [
      "Damit Elektronen aus dem Metall austreten können.",
      "Damit das Restgas im Kolben leuchtet.",
      "Damit die Elektronen zur Anode beschleunigt werden.",
    ],
    richtig: 0,
    erklaerung: "Im heißen Metall haben manche Elektronen so viel Energie, dass sie die Kathode verlassen können (Glühemission). Erst die Spannung zieht sie dann zur Anode und beschleunigt sie, und erst die schnellen Elektronen bringen das Restgas zum Leuchten.",
  },
  kriterien: "Zwei Fehler: Heizung aus und Polwender umgelegt. Alle Aufbauregler sind frei (nur die Fehlerquellen sind gesperrt). Der Eindeutigkeitstest sichert, dass kein Regler allein zum messbaren Kreis führt. Typische Fehlentscheidung: zu kleines $U_B$, dagegen spricht, dass $150\\,\\mathsf{V}$ ausreicht (Strahl leuchtet ab etwa $30\\,\\mathsf{V}$).",
  musterloesung: { zustand: { heizung: true, umgepolt: false }, ursache: 1 },
};

const L_WOVON: KursLevel = {
  id: "faden-12-wovon-haengt-r-ab",
  titel: "Wovon hängt der Radius ab?",
  sim: "fadenstrahlrohr",
  lernziel: "Du planst eine Untersuchung: Du änderst eine Größe, hältst die anderen fest und findest so heraus, wovon der Radius der Kreisbahn abhängt (gA).",
  anknuepfung: "Der Spulenstrom ändert die Größe des Kreises. Ist er der einzige Regler, der das kann?",
  aufgabe: "Welche Regler ändern die Größe des Kreises? Plane zuerst. Erhöhe dann nur $U_B$ auf mindestens $220\\,\\mathsf{V}$ und übernimm Messwerte. Lass $U_B$ oben und erhöhe danach nur $I$ auf mindestens $2\\,\\mathsf{A}$. Erkläre am Ende, was du gesehen hast.",
  ablauf: {
    vermuten: "Du untersuchst, welche Regler die Größe des Kreises ändern. Jetzt ist $U_B = 150\\,\\mathsf{V}$ und $I = 1{,}5\\,\\mathsf{A}$.",
    tun: [
      { titel: "Spannung", text: "Tippe auf „Messwert übernehmen“. Erhöhe dann nur $U_B$ auf mindestens $220\\,\\mathsf{V}$ und übernimm wieder einen Messwert.", regler: ["U", "heizung"], bis: [{ messung: { spalte: "U", n: 2, spanne: 50, konstant: ["I"] }, beschreibung: "Miss bei zwei Spannungen mit gleichem Spulenstrom (mindestens 50 V Unterschied)" }] },
      { titel: "Strom", text: "Lass $U_B$ so. Erhöhe nur $I$ auf mindestens $2\\,\\mathsf{A}$ und übernimm wieder einen Messwert.", regler: ["I", "umgepolt"] },
    ],
  },
  setup: { start: { heizung: true, U: 150, I: 1.5, umgepolt: false, winkel: 90 }, gesperrt: ["winkel", ...FEHLERQUELLEN], schema: false, werkzeuge: ["tabelle", "spulendaten"] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du willst herausfinden, ob die Beschleunigungsspannung $U_B$ den Radius verändert. Wie gehst du vor?",
      optionen: [
        "Ich ändere $U_B$ und $I$ zugleich, dann sehe ich die Wirkung schneller.",
        "Ich ändere $U_B$ und lasse $I$ gleich. Dann vergleiche ich die Kreise.",
        "Ich ändere nur $I$, denn nur das Magnetfeld bestimmt den Kreis.",
        "Ich schaue den Kreis bei einer Spannung genau an. Mehr braucht es nicht.",
      ],
      richtig: 1,
      erklaerung: "Um die Wirkung einer Größe zu erkennen, änderst du nur sie und hältst alles andere fest. Änderst du $U_B$ und $I$ zugleich, weißt du nicht, welche der beiden Größen den Kreis verändert hat. Mit einem einzelnen Wert lässt sich keine Abhängigkeit erkennen.",
    },
    versuch: [
        { messung: { spalte: "U", n: 2, spanne: 50, konstant: ["I"] }, beschreibung: "Miss bei zwei Spannungen mit gleichem Spulenstrom (mindestens 50 V Unterschied)" },
        { messung: { spalte: "I", n: 2, spanne: 0.4, konstant: ["U"] }, beschreibung: "Miss bei zwei Spulenströmen mit gleicher Spannung (mindestens 0,4 A Unterschied)" },
        { groesse: "geschlossen", ist: true, beschreibung: "Am Ende soll der Strahl auf einem geschlossenen Kreis laufen" },
      ],
    begruendung: {
      frage: "Was hast du herausgefunden? Wovon hängt der Radius ab?",
      optionen: [
        "Nur von $U_B$. Der Spulenstrom ändert den Kreis nicht, er lenkt nur ab.",
        "Nur von $I$. Die Spannung macht den Strahl nur heller.",
        "Von beiden: Größeres $U_B$ vergrößert den Kreis, größeres $I$ verkleinert ihn.",
        "Von beiden gleich: Mehr Spannung und mehr Strom vergrößern den Kreis.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Vergleiche zwei Kreise mit gleicher Spannung und verschiedenem Strom. Sind sie wirklich gleich groß?",
        "Vergleiche zwei Kreise mit gleichem Strom und verschiedener Spannung. Ändert sich wirklich nur die Helligkeit?",
        null,
        "Prüfe jede Größe einzeln: Was macht der Kreis, wenn du nur den Strom erhöhst?",
      ],
      erklaerung: "$U_B$ beschleunigt die Elektronen: Schnellere Elektronen laufen auf einem größeren Kreis. $I$ bestimmt das Magnetfeld: Ein stärkeres Feld lenkt stärker ab und macht den Kreis kleiner.",
    },
  },
  tipps: [
    "Welche Regler kannst du verändern? Überlege, welche Größe du als Erstes untersuchst und was dabei gleich bleiben muss.",
    "Ändere zuerst nur $U_B$ und beobachte den Kreis an der Skala. Lass $U_B$ dann oben stehen und ändere nur $I$. Wie verändert sich der Kreis jeweils?",
    "Die Tabelle hält deine Einstellungen und die Radien fest. Vergleiche Zeilen, in denen sich nur eine Größe unterscheidet.",
  ],
  fragen: { vorher: "Welche Größen könnten den Radius des Kreises verändern? Nenne dir selbst zwei Vermutungen." },
  kriterien: "Planungslevel (Stufe F4): Die Aufbauregler $U_B$, $I$, Polwender und Heizung sind frei, gesperrt sind nur Winkel und Fehlerquellen. Zuerst wählt das Kind den Plan (nur eine Größe ändern, die andere festhalten), dann untersucht es frei und begründet. Gewertet wird die Begründung. Geprüft wird die Messtabelle: je zwei Messwerte, bei denen sich nur eine Größe unterscheidet. Musterlösung: $r \\sim \\frac{\\sqrt{U_B}}{I}$, beide Größen wirken, in verschiedene Richtungen.",
  musterloesung: { zustand: { U: 220, I: 2 }, messreihe: [{ U: 150, I: 1.5 }, { U: 220, I: 1.5 }, { U: 220, I: 2 }], vorhersage: { wahl: 1, begruendung: 2 } },
};

const L_MESSREIHE: KursLevel = {
  id: "faden-9-messreihe",
  titel: "Messreihe: Radius bei verschiedenen Spannungen",
  sim: "fadenstrahlrohr",
  lernziel: "Du nimmst eine Messreihe auf, liest die Radien an der Skala ab und änderst dabei nur $U_B$, alles andere lässt du gleich (gA).",
  anknuepfung: "Die Theorie behauptet eine bestimmte Regel, nach der $r$ mit $U_B$ wächst. Hält sie deinen eigenen Messwerten stand?",
  aufgabe: "Wie hängt der Radius $r$ von der Spannung $U_B$ ab, und wie genau? Nimm eine Messreihe mit mindestens fünf abgelesenen Radien auf. Prüfe dann im Reiter „Diagramm“, ob $r^{2}$ gegen $U_B$ eine Ursprungsgerade ergibt.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss fünfmal oder öfter nach deinem Plan. „Messwert übernehmen“, $d$ an der Skala ablesen, $r = \\frac{d}{2}$ in cm eintragen. Sieh ins Diagramm.", regler: ["U", "I"], bild: "fs-lupe" }],
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["nur die Spannung $U_B$", "nur den Spulenstrom $I$", "Spannung und Strom zugleich"],
      richtig: 0,
      erklaerung: "Du untersuchst die Abhängigkeit von $U_B$, also muss sich $U_B$ ändern. Änderst du nur $I$, erfährst du nichts über $U_B$. Änderst du beides, weißt du nicht, was gewirkt hat.",
    },
    {
      frage: "Was hältst du bei allen Messungen gleich?",
      optionen: ["den abgelesenen Durchmesser", "den Spulenstrom und damit das Feld", "die Beschleunigungsspannung"],
      richtig: 1,
      erklaerung: "Der Durchmesser ist das, was du misst, er soll sich ändern dürfen. Die Spannung ist die Größe, die du untersuchst. Fest bleibt das Feld, also der Spulenstrom.",
    },
  ],
  setup: { start: { heizung: true, U: 100, I: 1.5, umgepolt: false, winkel: 90, ablesen: 2 }, gesperrt: ["heizung", "umgepolt", "winkel", ...FEHLERQUELLEN, "ablesen"], schema: false, werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["r2-U"], ergebnisVerbergen: true },
  anzeigen: ["fs-lupe"],
  // gezählt wird der abgelesene Radius (die Spalte U steht schon in der Zeile, bevor das Kind abliest): bei konstantem Spulenstrom ändert U_B den Radius
  ziel: { typ: "kontrollreihe", spalte: "r", von: 0.025, bis: 0.075, n: 5, konstant: ["I"], beschreibung: "Mindestens fünf abgelesene Radien bei verschiedenen Spannungen und gleichem Spulenstrom" },
  tipps: [
    "Übernimm jede Einstellung in die Tabelle, lies den Durchmesser $d$ an der Skala ab (die Lupe hilft) und trage $r = \\frac{d}{2}$ in cm ein.",
    "Ändere von Messung zu Messung nur $U_B$. Wenn sich auch der Spulenstrom ändert, weißt du nicht, welche Größe den Radius verändert hat.",
    "Verteile die Spannungen über den ganzen Bereich. Kleine Spannungen geben kleine Kreise von weniger als etwa 3 cm Radius, die sich schlecht ablesen lassen.",
  ],
  fragen: { nachher: "Wie weit liegen deine Punkte von der Geraden weg? Welcher Ablesewert ist relativ am unsichersten, der des kleinsten oder des größten Kreises?" },
  verstaendnis: {
    frage: "Du erhöhst bei jeder Messung $U_B$ und gleichzeitig den Spulenstrom $I$. Der Radius bleibt dabei immer etwa gleich. Dein Nachbar sagt: „$U_B$ hat keinen Einfluss auf den Radius.“ Was stimmt?",
    optionen: [
      "Der Schluss stimmt: Bleibt der Radius gleich, spielt $U_B$ keine Rolle.",
      "Der Schluss ist nicht erlaubt: Die Wirkung von $I$ kann die Wirkung von $U_B$ gerade ausgleichen.",
      "Der Schluss stimmt nicht: Du hast zu wenige Messungen, um etwas zu sagen.",
    ],
    richtig: 1,
    erklaerung: "Der Radius hängt von $U_B$ und von $I$ ab, $r \\sim \\frac{\\sqrt{U_B}}{I}$. Änderst du beide zugleich, kann sich ihre Wirkung aufheben. Deshalb ändert man in einer Messreihe nur eine Größe und hält die anderen fest.",
  },
  kriterien: "Kontrollreihe: mindestens fünf abgelesene Radien (3 bis 7,5 cm) bei gleichem Spulenstrom, Spannung beliebig. Der Spulenstrom ist frei; wechselt er zwischen den Zeilen, zählt nur die größte Gruppe mit gleichem Strom und die Meldung nennt die gewechselte Größe. Die Auswertung zeigt die Steigung, aber keine spezifische Ladung: Diese wird erst im Teil für das erhöhte Niveau bestimmt.",
  musterloesung: { messreihe: [{ U: 100 }, { U: 150 }, { U: 200 }, { U: 250 }, { U: 300 }] },
};

const L_MASSE: KursLevel = {
  id: "faden-10-masse",
  titel: "Die Masse des Elektrons bestimmen",
  sim: "fadenstrahlrohr",
  lernziel: "Du verbindest die spezifische Ladung mit der Elementarladung und berechnest die Masse des Elektrons (eA).",
  anknuepfung: "Du hast $\\frac{e}{m}$ gemessen, aber noch nicht die Masse allein. Was fehlt?",
  aufgabe: "Wie groß ist die Masse $m$ des Elektrons? Die Elementarladung $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$ kennt man aus einem anderen Versuch. Prüfe dabei deinen Wert für $\\frac{e}{m}$: Miss mindestens fünf Radien bei einem anderen Spulenstrom als vorher und gib dann $m$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Nimm einen anderen Spulenstrom als vorher. Miss mindestens fünf Radien. „Messwert übernehmen“, $d$ ablesen, $r = \\frac{d}{2}$ in cm eintragen.", regler: ["heizung", "U", "I"], bild: "fs-lupe" }],
    auswerten: "Gib die Masse $m$ in $\\mathsf{kg}$ an. Du brauchst deinen Wert für $\\frac{e}{m}$ und $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
  },
  fragen: { nachher: "Welches $\\frac{e}{m}$ folgt aus dieser zweiten Messreihe? Vergleiche es mit deinem notierten Wert. Um wie viel Prozent weichen beide ab, und passt das zu deiner Ablesegenauigkeit?" },
  setup: { start: { heizung: true, U: 100, I: 1.1, umgepolt: false, winkel: 90, ablesen: 2 }, gesperrt: ["umgepolt", "winkel", "erdfeld", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["masse"], ergebnisVerbergen: true },
  anzeigen: ["fs-lupe"],
  ziel: { typ: "ergebnis", groesse: "m", wert: K.m, relTol: 0.06, einheit: "kg", auswertung: "masse", mindest: 5 },
  verstaendnis: {
    frage: "Du hast jeden Radius um 2 % zu groß abgelesen. Wie wirkt sich das auf deine Masse aus?",
    optionen: ["$m$ wird etwa 4 % zu groß.", "$m$ wird etwa 2 % zu groß.", "$m$ wird etwa 4 % zu klein."],
    richtig: 0,
    erklaerung: "Es gilt $m = \\frac{e \\cdot r^{2} \\cdot B^{2}}{2 \\cdot U_B}$, also $m \\sim r^{2}$. Ein um 2 % zu großer Radius gibt $1{,}02^{2} \\approx 1{,}04$, also etwa 4 %. Deshalb lohnt sich sorgfältiges Ablesen besonders.",
  },
  tipps: [
    "Miss wie vorher: Der Spulenstrom bleibt fest, nur $U_B$ ändert sich. Das Rohr liefert aus den Radien nur das Verhältnis $\\frac{e}{m}$. Welche der beiden Größen ist schon bekannt?",
    "Die Steigung von $r^{2}$ gegen $U_B$ liefert $\\frac{e}{m}$. Es gilt $\\frac{e}{m} = e : m$. Stelle diese Gleichung nach $m$ um.",
    "$m = \\frac{e}{e/m}$ mit $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$. Setze im Nenner deinen Wert ein, er liegt in der Größenordnung $10^{11}\\,\\mathsf{\\frac{C}{kg}}$. Achte auf die Vorzeichen der Zehnerpotenzen.",
  ],
  kriterien: "Ergebnis innerhalb von 6 % von $m = 9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$ (derselbe relative Fehler wie bei $\\frac{e}{m}$). Rechnung: $m = \\frac{e}{e/m}$. Verlangt sind mindestens fünf eigene Messwerte: Die zweite Messreihe bei anderem Spulenstrom prüft, ob dasselbe $\\frac{e}{m}$ herauskommt. Die Fragen danach vergleichen die beiden Werte für $\\frac{e}{m}$ und greifen die Fehlerfortpflanzung auf.",
  musterloesung: { messreihe: [{ U: 80 }, { U: 120 }, { U: 160 }, { U: 200 }, { U: 240 }] },
};

const L_SCHRAUBE: KursLevel = {
  id: "faden-11-schraube",
  titel: "Vorhersage: Schräg zum Feld starten",
  sim: "fadenstrahlrohr",
  lernziel: "Du zerlegst die Geschwindigkeit in einen Anteil senkrecht und einen parallel zum Feld und erklärst damit die Bahn bei schrägem Start (eA).",
  anknuepfung: "Bisher flogen die Elektronen senkrecht zum Feld, und bei $0^{\\circ}$ liefen sie geradeaus. Was geschieht dazwischen?",
  aufgabe: "Du drehst den Kolben, sodass die Elektronen schräg zum Magnetfeld starten. Entscheide zuerst, welche Bahn du erwartest. Stelle dann $\\alpha$ auf etwa $60^{\\circ}$, sieh im Seitenblick nach und begründe.",
  ablauf: {
    vermuten: "Gleich drehst du den Kolben, sodass die Elektronen schräg zum Magnetfeld starten.",
    tun: [
      { titel: "Drehen", text: "Drehe den Kolben auf etwa $\\alpha = 60^{\\circ}$.", regler: ["winkel"] },
      { titel: "Seitenblick", text: "Sieh dir die Bahn von der Seite an.", regler: ["winkel"], ansicht: "seite" },
    ],
  },
  setup: { start: { heizung: true, U: 100, I: 2.5, umgepolt: false, winkel: 90 }, gesperrt: ["U", "I", "umgepolt", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Welche Bahn laufen die Elektronen, wenn sie schräg zum Magnetfeld starten?",
      optionen: [
        "Einen Kreis, der entlang der Feldlinien weiterwandert",
        "Einen Kreis mit demselben Radius wie bei $90^{\\circ}$",
        "Eine Gerade, denn das Feld wirkt nur senkrecht",
        "Eine Spirale, die nach innen läuft",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "winkel", wert: 60, tol: 15, beschreibung: "Stelle den Winkel zwischen 45° und 75°" },
      { groesse: "typ", ist: "schraube", beschreibung: "Der Strahl soll nicht mehr auf einem Kreis laufen" },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Das Magnetfeld zieht die Elektronen entlang der Feldlinien weiter, weil die Feldlinien dort verlaufen.",
        "Senkrecht zum Feld wirkt die Lorentzkraft und biegt die Bahn zum Kreis, parallel zum Feld wirkt keine Kraft.",
        "Das Magnetfeld bremst die Elektronen, deshalb laufen sie auf einer Bahn nach innen.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Die Kraft des Magnetfeldes steht immer senkrecht auf den Feldlinien. Kann sie die Elektronen dann an ihnen entlang ziehen?",
        null,
        "Vergleiche die Windungen im Seitenblick: Wird der Radius kleiner? Überlege auch, ob eine Kraft quer zur Bewegung bremsen kann.",
      ],
      erklaerung: "Der Anteil $v \\cdot \\sin(\\alpha)$ senkrecht zu $B$ gibt einen Kreis mit dem Radius $r = \\frac{m \\cdot v \\cdot \\sin(\\alpha)}{e \\cdot B}$. Der Anteil $v \\cdot \\cos(\\alpha)$ parallel zu $B$ bleibt unverändert. Beides zusammen ergibt die Schraubenlinie.",
    },
  },
  tipps: [
    "Zerlege die Anfangsgeschwindigkeit in zwei Teile: einen längs der Feldlinien und einen senkrecht dazu.",
    "Wähle unter „Mehr“ die Ansicht „Seitenblick“: Dann liegen die Feldlinien waagerecht und du siehst, wie die Bahn vorankommt. Auf den Teil längs der Feldlinien wirkt keine Lorentzkraft. Auf den Teil senkrecht dazu wirkt sie wie beim Kreis.",
    "Beide Bewegungen laufen gleichzeitig ab. Was entsteht, wenn sich etwas auf einem Kreis dreht und zugleich gleichmäßig vorankommt?",
  ],
  fragen: { nachher: "Wie verändert sich die Bahn, wenn du $\\alpha$ weiter verkleinerst und gegen $0^{\\circ}$ gehst?" },
  verstaendnis: {
    frage: "Du verkleinerst $\\alpha$ von $60^{\\circ}$ auf $30^{\\circ}$, $U_B$ und $I$ bleiben gleich. Was passiert mit dem Radius der Schraube?",
    optionen: ["Der Radius wird größer.", "Der Radius wird kleiner.", "Der Radius bleibt gleich."],
    richtig: 1,
    erklaerung: "Der Radius ist proportional zu $\\sin(\\alpha)$. Bei kleinerem Winkel bleibt ein kleinerer Teil der Geschwindigkeit senkrecht zum Feld, der Kreis wird enger und die Bahn gestreckter.",
  },
  kriterien: "Zusatz für eA. Bei $\\alpha = 0^{\\circ}$ entsteht eine Gerade, bei $\\alpha = 90^{\\circ}$ ein Kreis, dazwischen eine Schraube. Radius $r \\sim \\sin(\\alpha)$, Vorschub je Umlauf $2\\pi \\cdot r \\cdot \\frac{1}{\\tan(\\alpha)}$. Der Titel nennt die Bahn nicht, damit die richtige Antwort nicht an einem Stichwort hängt.",
  musterloesung: { zustand: { winkel: 60 }, vorhersage: { wahl: 0, begruendung: 1 } },
};

const L_ABLESEN: KursLevel = {
  id: "faden-13-ablesen-ueben",
  titel: "Ablesen üben: Radius an der Skala",
  sim: "fadenstrahlrohr",
  lernziel: "Du liest den Durchmesser des Kreises an einer Skala mit Millimeterteilung ab und rechnest daraus den Radius (gA).",
  anknuepfung: "Um die Regeln für den Radius zu prüfen, musst du ihn genau messen. Die Marken im Kolben reichen dafür nicht: Du brauchst eine Skala.",
  aufgabe: "Hinter dem Strahl steht eine Skala in cm, ein kleiner Strich ist 1 mm. Übernimm drei verschiedene Spannungen in die Tabelle, lies jeweils den Durchmesser $d$ ab und trage den Radius $r = \\frac{d}{2}$ in cm ein.",
  ablauf: {
    tun: [{ titel: "Ablesen", text: "Tippe auf „Messwert übernehmen“, lies $d$ an der Skala ab und trage $r = \\frac{d}{2}$ in cm ein. Mache das bei drei verschiedenen Spannungen.", regler: ["U"], bild: "fs-lupe" }],
  },
  setup: { start: { heizung: true, U: 100, I: 1.5, umgepolt: false, winkel: 90, ablesen: 1 }, gesperrt: ["I", "umgepolt", "winkel", "heizung", ...FEHLERQUELLEN, "ablesen"], schema: false, werkzeuge: ["tabelle"] },
  anzeigen: ["fs-lupe"],
  ziel: { typ: "messreihe", spalte: "r", von: 0.02, bis: 0.07, n: 3, beschreibung: "Drei abgelesene Radien bei verschiedenen Spannungen" },
  tipps: [
    "Der Strahl berührt die Skala oben am Kreis. Dort liest du den Durchmesser $d$ ab, vom Nullpunkt an der Kanone gerechnet.",
    "Die Lupe zeigt dir die Stelle vergrößert. Lies die Mitte des Strahls an den Strichen ab. Die Zahlen sind in cm, jeder kleine Strich ist 1 mm.",
    "Der Radius ist halb so groß wie der Durchmesser. Trage $r$ in cm ein, zum Beispiel 4,5.",
  ],
  fragen: { vorher: "Warum liest du an der Skala den Durchmesser ab und rechnest dann um, statt den Radius direkt zu messen?" },
  verstaendnis: {
    frage: "Du liest an der Skala einen Durchmesser von $7{,}0\\,\\mathsf{cm}$ ab. Welchen Wert trägst du für den Radius ein?",
    optionen: ["$3{,}5\\,\\mathsf{cm}$", "$7{,}0\\,\\mathsf{cm}$", "$14{,}0\\,\\mathsf{cm}$"],
    richtig: 0,
    erklaerung: "Die Skala zeigt den Durchmesser $d$ des Kreises. Der Radius ist die Hälfte: $r = \\frac{d}{2}$. Trägst du $d$ selbst ein, meldet die Tabelle, dass du wahrscheinlich den Durchmesser eingetragen hast.",
  },
  kriterien: "Einstieg in das Messen: Der Radius kommt nicht mehr automatisch in die Tabelle, das Kind liest ab. Die Lupe zeigt eine Hilfslinie vom Strahl zur Skala, die Toleranz für $r$ ist $1\\,\\mathsf{mm}$ (später ohne Hilfslinie $0{,}75\\,\\mathsf{mm}$). Die Tabelle erkennt Durchmesser statt Radius, falsche Einheit und Richtung der Abweichung. Der Spulenstrom ist fest, nur $U_B$ ändert sich.",
  musterloesung: { messreihe: [{ U: 100 }, { U: 150 }, { U: 200 }] },
};

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu), neue Level stehen am Ende */
export const FADEN_LEVEL: KursLevel[] = [
  L_MARKE_U, L_EM, L_SICHTBAR, L_KREIS, L_VORHERSAGE_I, L_FEHLER_KOLBEN, L_MARKE_I, L_VORHERSAGE_U, L_FEHLER_HEIZUNG, L_MESSREIHE, L_MASSE, L_SCHRAUBE, L_WOVON, L_ABLESEN,
];

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: fadenstrahl/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "fadenstrahl-e-lorentz",
    titel: "Die Kraft auf bewegte Elektronen",
    lernziel: "Du erklärst, dass die Lorentzkraft senkrecht auf der Geschwindigkeit und senkrecht auf dem Magnetfeld steht, bestimmst ihre Richtung mit der Drei-Finger-Regel und weißt, dass sie die Elektronen nur ablenkt.",
    anknuepfung: "Bei $0^{\\circ}$ lief der Strahl geradeaus, bei $90^{\\circ}$ im Kreis. Welche Kraft steckt dahinter, und wovon hängt sie ab?",
    bloecke: [
      { typ: "text", text: "Die Kraft auf bewegte Ladungen im Magnetfeld heißt Lorentzkraft. Sie steht immer senkrecht auf der Geschwindigkeit $\\vec{v}$ und senkrecht auf dem Magnetfeld $\\vec{B}$.\nDie Richtung liefert die Drei-Finger-Regel: Daumen in Bewegungsrichtung einer positiven Ladung, Zeigefinger in Feldrichtung. Der Mittelfinger der rechten Hand zeigt dann die Kraft.\nElektronen sind negativ, ihre Kraft zeigt genau andersherum. Für Elektronen nimmst du die linke Hand, Daumen in Flugrichtung. Dasselbe liefert die rechte Hand mit dem Daumen entgegen der Flugrichtung." },
      { typ: "bild", bild: "fadenstrahl-kraftrichtung", unterschrift: "Gleiche Geschwindigkeit, gleiches Feld: Bei der positiven Ladung zeigt die Kraft nach rechts, beim Elektron nach links. Das Magnetfeld zeigt aus der Zeichenebene heraus, dargestellt durch Kreise mit Punkt." },
      { typ: "formel", tex: "F_{L} = e \\cdot v \\cdot B \\cdot \\sin(\\alpha)", text: "Betrag der Lorentzkraft auf ein Elektron. $e$ ist die Elementarladung, $v$ der Betrag der Geschwindigkeit, $B$ die magnetische Flussdichte und $\\alpha$ der Winkel zwischen $\\vec{v}$ und $\\vec{B}$. Nur der Anteil von $\\vec{v}$ senkrecht zum Feld erzeugt eine Kraft. Beim Leiter im Magnetfeld heißt derselbe Winkel oft $\\theta$." },
      { typ: "bild", bild: "fadenstrahl-bahnpunkt", unterschrift: "Wähle verschiedene Orte auf der Bahn, das Elektron läuft gegen den Uhrzeigersinn. Überall zeigt die Kraft zum Mittelpunkt." },
      { typ: "merke", text: "Der Strahl: Die geheizte Kathode setzt Elektronen frei, die Spannung $U_{B}$ beschleunigt sie, und die schnellen Elektronen regen das Restgas zum Leuchten an.\nDrei-Finger-Regel für Elektronen: linke Hand, Daumen in Flugrichtung, Zeigefinger in Richtung von $\\vec{B}$, der Mittelfinger zeigt die Kraft.\nDie Lorentzkraft steht senkrecht auf $\\vec{v}$ und senkrecht auf $\\vec{B}$. Sie lenkt die Elektronen nur ab und ändert den Betrag von $v$ nicht.\nBei $\\alpha = 90^{\\circ}$ ist die Kraft am größten. Fliegt ein Elektron längs der Feldlinien ($\\alpha = 0^{\\circ}$), ist $F_{L} = 0$, und es fliegt geradeaus weiter." },
    ],
    fragen: [
      {
        frage: "Ein Proton fliegt mit derselben Geschwindigkeit durch dasselbe Magnetfeld wie vorher das Elektron. Wie ist die Kraft auf das Proton?",
        optionen: [
          "Sie zeigt entgegengesetzt wie beim Elektron, denn das Proton ist positiv.",
          "Sie zeigt genauso wie beim Elektron, denn Geschwindigkeit und Feld sind gleich.",
          "Sie ist null, denn das Proton ist viel schwerer als das Elektron.",
        ],
        richtig: 0,
        erklaerung: "Die Kraft hängt vom Vorzeichen der Ladung ab. Das Proton hat die entgegengesetzte Ladung, deshalb kehrt sich die Kraft um. Der Betrag ist gleich, denn das Proton hat dieselbe Ladungsgröße $e$. Die Masse spielt für die Kraft keine Rolle, sie bestimmt nur, wie stark das Teilchen dadurch beschleunigt wird.",
      },
      {
        frage: "Die Lorentzkraft wirkt ständig auf das Elektron, trotzdem bleibt sein Tempo gleich. Warum?",
        optionen: [
          "Sie steht immer senkrecht zur Bewegung und kann deshalb nur die Richtung ändern.",
          "Sie ist so schwach, dass sie das Tempo nicht merklich ändert.",
          "Sie wirkt nur am Anfang der Bahn und hört dann auf.",
        ],
        richtig: 0,
        erklaerung: "Eine Kraft senkrecht zur Bewegung beschleunigt nicht in Flugrichtung und bremst auch nicht. Sie dreht nur die Geschwindigkeit. Dabei kann sie sehr stark sein, wie der enge Kreis zeigt, und sie wirkt auf der ganzen Bahn.",
      },
    ],
    kriterien: "Lorentzkraft qualitativ und als Betrag: Richtung mit der Drei-Finger-Regel (rechte Hand für positive Ladung, linke Hand für Elektronen), $F_{L} = e \\cdot v \\cdot B \\cdot \\sin(\\alpha)$, Kraft senkrecht zu $\\vec{v}$ ändert nur die Richtung. Das Bild zeigt das Feld aus der Zeichenebene heraus. Typische Fehlvorstellungen: Die Kraft zeige in Richtung der Feldlinien oder das Magnetfeld mache die Elektronen schneller. Erklärt, was die Fehlersuche mit $\\alpha = 0^{\\circ}$ gezeigt hat.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-kreisbahn",
    titel: "Warum läuft der Strahl auf einem Kreis?",
    lernziel: "Du erklärst, dass die Lorentzkraft als Zentripetalkraft den Strahl auf eine Kreisbahn zwingt, und leitest den Radius $r = \\frac{m \\cdot v}{e \\cdot B}$ her.",
    anknuepfung: "Mehr Spulenstrom macht den Kreis enger, mehr Spannung macht ihn weiter. Warum läuft der Strahl überhaupt auf einem Kreis?",
    bloecke: [
      { typ: "text", text: "Beim Fliegen senkrecht zum Feld zeigt die Lorentzkraft immer zum selben Mittelpunkt und ist überall gleich groß.\nZentripetalkraft heißt die Kraft zur Mitte, die jeder Körper auf einem Kreis braucht. Die Lorentzkraft liefert sie, also setzt du beide gleich:" },
      { typ: "formel", tex: "e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}", text: "Links die Lorentzkraft, rechts die Zentripetalkraft für einen Kreis mit dem Radius $r$. $m$ ist die Masse des Elektrons." },
      { typ: "formel", tex: "r = \\frac{m \\cdot v}{e \\cdot B}", text: "Radius der Kreisbahn in zwei Schritten: Teile erst durch $v$, das ergibt $e \\cdot B = \\frac{m \\cdot v}{r}$. Stelle dann nach $r$ um. Schnellere Elektronen (größeres $v$) laufen auf einem größeren Kreis, ein stärkeres Feld (größeres $B$) macht den Kreis kleiner." },
      { typ: "bild", bild: "fadenstrahl-kreisbahn", unterschrift: "Verstelle $U_{B}$ und $I$. Ein größerer Strom macht das Feld $B$ stärker und den Kreis kleiner. Eine größere Spannung macht die Elektronen schneller und den Kreis größer. Die Bahn ist verkleinert, aber maßstäblich gezeichnet." },
      { typ: "merke", text: "Bei festem $v$ gilt $r \\sim \\frac{1}{B}$: Doppeltes $B$ gibt den halben Radius. Weil $B$ proportional zum Spulenstrom $I$ ist, gilt auch $r \\sim \\frac{1}{I}$.\nBei festem $B$ gilt $r \\sim v$." },
    ],
    fragen: [
      {
        frage: "Warum bleibt der Strahl auf einem Kreis und läuft nicht in einer Spirale nach außen?",
        optionen: [
          "Die Kraft ändert nur die Richtung von $v$, nicht den Betrag, und zeigt immer zum Mittelpunkt.",
          "Das Magnetfeld macht die Elektronen laufend schneller, sie fliegen deshalb weiter nach außen.",
          "Die Anode zieht die Elektronen nach jedem Umlauf wieder auf die Bahn zurück.",
        ],
        richtig: 0,
        erklaerung: "Eine Spirale nach außen würde bedeuten, dass die Elektronen schneller werden. Die Lorentzkraft leistet aber keine Arbeit und ändert den Betrag von $v$ nicht. Weil sie immer zum Mittelpunkt zeigt und gleich groß bleibt, ergibt sich ein Kreis mit festem Radius. Die Anode wirkt nur am Anfang, bei der Beschleunigung.",
      },
      {
        frage: "Zwei Strahlen laufen im selben Feld, der eine mit der Geschwindigkeit $v$, der andere mit $2v$. Wie verhalten sich ihre Radien?",
        optionen: [
          "Der schnellere Strahl läuft auf dem doppelten Radius.",
          "Beide laufen auf demselben Radius, denn das Feld ist gleich.",
          "Der schnellere Strahl läuft auf dem halben Radius, denn er wird stärker abgelenkt.",
        ],
        richtig: 0,
        erklaerung: "Aus $r = \\frac{m \\cdot v}{e \\cdot B}$ folgt $r \\sim v$. Der doppelt so schnelle Strahl braucht für dieselbe Richtungsänderung die doppelte Strecke, und die Kraft wächst nur mit $v$, die nötige Zentripetalkraft aber mit $v^{2}$. Deshalb wird der Kreis größer, nicht kleiner.",
      },
    ],
    kriterien: "Lorentzkraft als Zentripetalkraft: $e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}$ und $r = \\frac{m \\cdot v}{e \\cdot B}$ mit $r \\sim \\frac{1}{B}$ und $r \\sim v$. Das Widget zeigt den Radius für verschiedene $U_{B}$ und $I$ maßstäblich. Knüpft an die Vorhersage zum Spulenstrom an, die Fragen sind neu.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-spannung",
    titel: "Von der Spannung zur Geschwindigkeit",
    lernziel: "Du berechnest die Geschwindigkeit der Elektronen aus der Beschleunigungsspannung und erklärst damit, warum $r \\sim \\sqrt{U_{B}}$ und $r^{2} \\sim U_{B}$ gilt.",
    anknuepfung: "Der Radius wächst mit dem Tempo $v$. Bei doppelter Spannung wurde er aber nicht doppelt so groß: Wie schnell sind die Elektronen also?",
    bloecke: [
      { typ: "text", text: "Die Elektronen treten fast ohne Geschwindigkeit aus der Glühkathode aus. Die Spannung $U_{B}$ zwischen Kathode und Anode beschleunigt sie.\nJedes Elektron nimmt dabei die Energie $e \\cdot U_{B}$ auf, und daraus wird Bewegungsenergie:" },
      { typ: "formel", tex: "e \\cdot U_{B} = \\frac{1}{2} \\cdot m \\cdot v^{2}", text: "Energiesatz für ein Elektron der Masse $m$ und der Ladung $e$. Aufgelöst: $v = \\sqrt{\\frac{2 \\cdot e \\cdot U_{B}}{m}}$. Bei $100\\,\\mathsf{V}$ sind das etwa $5{,}9 \\cdot 10^{6}\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$, rund 2 % der Lichtgeschwindigkeit." },
      { typ: "formel", tex: "r = \\frac{1}{B} \\cdot \\sqrt{\\frac{2 \\cdot m \\cdot U_{B}}{e}}", text: "Bei festem $B$ (festem Spulenstrom) gilt $r \\sim \\sqrt{U_{B}}$. Quadrieren gibt $r^{2} = \\frac{2 \\cdot m}{e \\cdot B^{2}} \\cdot U_{B}$. Trägst du $r^{2}$ gegen $U_{B}$ auf, liegen die Punkte auf einer Ursprungsgeraden." },
      { typ: "bild", bild: "fadenstrahl-spannung", unterschrift: "Verstelle $U_{B}$. Links wächst $r$ immer langsamer, rechts liegen die Werte von $r^{2}$ auf einer Ursprungsgeraden. Der Spulenstrom ist fest bei $1{,}5\\,\\mathsf{A}$." },
      { typ: "merke", text: "Es gilt $r \\sim \\sqrt{U_{B}}$ und $r^{2} \\sim U_{B}$. Verdoppelst du $U_{B}$, wächst $r$ nur um den Faktor $\\sqrt{2} \\approx 1{,}4$.\nDas Verhältnis $\\frac{r^{2}}{U_{B}}$ ist bei festem Strom konstant: Es ist die Steigung der Geraden." },
    ],
    fragen: [
      {
        frage: "Du verdoppelst $U_{B}$. Um welchen Faktor wächst die Geschwindigkeit $v$ der Elektronen?",
        optionen: [
          "Um den Faktor $\\sqrt{2}$, also etwa 1,4",
          "Um den Faktor 2, denn die Spannung ist doppelt so groß",
          "Um den Faktor 4, denn in der Formel steht ein Quadrat",
        ],
        richtig: 0,
        erklaerung: "Aus $e \\cdot U_{B} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ folgt $v \\sim \\sqrt{U_{B}}$. Doppelte Spannung gibt die doppelte Energie, aber nur $\\sqrt{2}$-fache Geschwindigkeit, denn die Energie hängt von $v^{2}$ ab.",
      },
      {
        frage: "Du trägst $r$ gegen $U_{B}$ auf, bei festem Spulenstrom. Welche Kurve entsteht?",
        optionen: [
          "Eine Wurzelkurve, die immer flacher ansteigt",
          "Eine Gerade durch den Ursprung",
          "Eine Parabel, die immer steiler ansteigt",
        ],
        richtig: 0,
        erklaerung: "Wegen $r \\sim \\sqrt{U_{B}}$ steigt $r$ erst schnell und dann immer langsamer. Eine Gerade durch den Ursprung bekommst du erst, wenn du $r^{2}$ statt $r$ aufträgst. Eine Parabel, die immer steiler wird, würde $r \\sim U_{B}^{2}$ bedeuten, und das gilt hier nicht.",
      },
    ],
    kriterien: "Energiesatz $e \\cdot U_{B} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ (klassisch, $v$ etwa 2 % von $c$ bei $100\\,\\mathsf{V}$), daraus $r \\sim \\sqrt{U_{B}}$ und $r^{2} \\sim U_{B}$ als Vorbereitung auf die Messreihe. Knüpft an die Vorhersage zur doppelten Spannung an, die Fragen sind neu.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-auswertung",
    titel: "Von den Messwerten zu e/m",
    lernziel: "Du bestimmst das Feld der Helmholtzspulen aus dem Spulenstrom, liest den Radius an der Skala ab und berechnest daraus die spezifische Ladung $\\frac{e}{m}$.",
    anknuepfung: "Du hast Radien bei mehreren Spannungen gemessen. Für die Masse fehlt noch die Größe des Magnetfelds $B$.",
    bloecke: [
      { typ: "text", text: "Zwei gleiche Spulen im Abstand ihres Radius $R$ heißen Helmholtzspulen. Zwischen ihnen ist das Feld fast homogen, deshalb hat $B$ auf der ganzen Kreisbahn denselben Wert." },
      { typ: "bild", bild: "fadenstrahl-spulen", unterschrift: "Helmholtzspulen von der Seite gesehen, schematisch. Die Feldlinien im Kolben sind parallel und gleich dicht." },
      { typ: "formel", tex: "B = \\left(\\frac{4}{5}\\right)^{\\frac{3}{2}} \\cdot \\frac{\\mu_{0} \\cdot N \\cdot I}{R}", text: "Feld zwischen den Spulen mit $\\mu_{0} = 1{,}26 \\cdot 10^{-6}\\,\\mathsf{\\frac{V \\cdot s}{A \\cdot m}}$, $N = 130$ Windungen je Spule, Radius $R = 0{,}15\\,\\mathsf{m}$ und Spulenstrom $I$. Bei $I = 1\\,\\mathsf{A}$ ist $B$ etwa $0{,}78\\,\\mathsf{mT}$." },
      { typ: "formel", tex: "\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}}", text: "$U_{B}$ ist die Beschleunigungsspannung, $r$ der Radius und $B$ das Feld. Sie entsteht, wenn du $v$ aus der Kreisbahn in den Energiesatz einsetzt. Mit der Steigung $a$ der Geraden von $r^{2}$ gegen $U_{B}$ wird daraus $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$. Die Gerade nutzt alle Messpunkte." },
      { typ: "bild", bild: "fadenstrahl-em", unterschrift: "Wähle eine Einstellung. Je größer der Kreis, desto weniger macht ein Ablesefehler von 1 mm beim Ergebnis aus." },
      { typ: "text", text: "Am echten Rohr liegt die Skala hinter dem Strahl. Schaust du schräg darauf, liest du falsch ab: Das heißt Parallaxe. Ein Spiegel hinter der Skala hilft, wenn du den Strahl mit seinem Spiegelbild zur Deckung bringst." },
      { typ: "merke", text: "So wird aus einem Kreis eine Masse. Rechne mit Metern und Tesla.\n1. Berechne $B$ aus dem Spulenstrom.\n2. Lies den Durchmesser $d$ ab und rechne $r = \\frac{d}{2}$.\n3. Trage $r^{2}$ gegen $U_{B}$ auf und bestimme die Steigung $a$.\n4. Berechne $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$.\n5. Teile die bekannte Elementarladung $e = 1{,}60 \\cdot 10^{-19}\\,\\mathsf{C}$ durch $\\frac{e}{m}$. Das Ergebnis ist die Masse $m$." },
    ],
    fragen: [
      {
        frage: "Warum benutzt der Versuch zwei Spulen im Abstand $R$ und nicht nur eine?",
        optionen: [
          "Zwischen den Spulen ist das Feld fast homogen, der ganze Kreis hat dasselbe $B$.",
          "Zwei Spulen erzeugen ein Feld, das zum Rand des Kolbens hin stärker wird.",
          "Mit zwei Spulen fließt mehr Strom, deshalb wird die Kraft größer.",
        ],
        richtig: 0,
        erklaerung: "Für $r = \\frac{m \\cdot v}{e \\cdot B}$ muss $B$ auf der ganzen Bahn gleich sein, sonst wäre die Bahn kein Kreis. Im Helmholtz-Abstand $R$ gleichen sich die Felder der beiden Spulen zwischen ihnen aus. Der Strom ist in beiden Spulen derselbe, er verdoppelt sich nicht.",
      },
      {
        frage: "Warum wählst du für die Messung lieber nicht zu kleine Kreise, etwa mit mehr als $3\\,\\mathsf{cm}$ Radius?",
        optionen: [
          "Ein Ablesefehler von etwa $1\\,\\mathsf{mm}$ macht bei großem Radius relativ weniger aus.",
          "Bei kleinen Kreisen ist das Magnetfeld nicht mehr homogen.",
          "Kleine Kreise gehören zu langsamen Elektronen, für die $e \\cdot U_{B} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ nicht gilt.",
        ],
        richtig: 0,
        erklaerung: "Ein Fehler von $1\\,\\mathsf{mm}$ sind bei $r = 3\\,\\mathsf{cm}$ etwa 3 %, bei $r = 6\\,\\mathsf{cm}$ nur etwa 1,5 %. Das Feld ist im ganzen Kolben nahezu gleich, auch bei kleinen Kreisen. Der Energiesatz gilt für jede Spannung.",
      },
    ],
    kriterien: "Helmholtzfeld $B = \\left(\\frac{4}{5}\\right)^{\\frac{3}{2}} \\cdot \\frac{\\mu_{0} \\cdot N \\cdot I}{R}$, Radius an der Skala ablesen ($r = \\frac{d}{2}$) und $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$ aus der Steigung von $r^{2}$ gegen $U_{B}$. Bereitet das Level „e/m aus der Steigung bestimmen“ vor; die Rechnung dort bleibt dem Kind überlassen. Das Widget zeigt nur den prozentualen Einfluss eines Ablesefehlers von 1 mm, ohne einen Wert für $\\frac{e}{m}$ zu verraten.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-herleitung",
    titel: "Woher kommt die Formel für e/m?",
    lernziel: "Du leitest $\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}}$ aus der Kreisbahn und dem Energiesatz her und begründest jeden Schritt (eA).",
    anknuepfung: "Die Formel für $\\frac{e}{m}$ steht jetzt da. Woher sie kommt, leitest du selbst her.",
    bloecke: [
      { typ: "text", text: "Du kennst zwei Beziehungen für dasselbe Elektron: die Kreisbahn und den Energiesatz. In beiden steckt die Geschwindigkeit $v$.\nDas Tempo kannst du nicht messen. Deshalb bringst du $v$ aus den Gleichungen heraus." },
      { typ: "formel", tex: "e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r} \\quad\\Rightarrow\\quad v = \\frac{e \\cdot B \\cdot r}{m}", text: "Schritt 1: Die Lorentzkraft liefert die Zentripetalkraft. Teile durch $v$ und löse nach $v$ auf." },
      { typ: "formel", tex: "e \\cdot U_{B} = \\frac{1}{2} \\cdot m \\cdot \\left(\\frac{e \\cdot B \\cdot r}{m}\\right)^{2} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}", text: "Schritt 2: Setze $v$ in den Energiesatz ein. Das darfst du, weil die Spannung dem Elektron genau das Tempo gibt, mit dem es auf dem Kreis läuft. Ein $m$ kürzt sich." },
      { typ: "formel", tex: "\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}}", text: "Schritt 3: Teile beide Seiten durch $e$, dann bleibt rechts $\\frac{e}{m}$ einmal stehen. Löse danach auf." },
      { typ: "merke", text: "Setzt du $v$ aus der Kreisbahn in den Energiesatz ein, erhältst du $\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}}$. Spannung $U_{B}$, Radius $r$ und Feld $B$ kannst du messen oder berechnen, das Tempo $v$ brauchst du nicht." },
    ],
    fragen: [
      {
        frage: "Warum darfst du $v$ aus der Kreisbahn in den Energiesatz einsetzen?",
        optionen: [
          "Beide Gleichungen beschreiben dasselbe Elektron mit demselben Tempo $v$.",
          "Die Lorentzkraft beschleunigt das Elektron auf dasselbe Tempo wie die Spannung.",
          "Zentripetalkraft und Bewegungsenergie sind dieselbe Größe in anderen Einheiten.",
        ],
        richtig: 0,
        erklaerung: "Die Lorentzkraft steht senkrecht zur Bewegung und ändert das Tempo nicht, sie beschleunigt also auf kein Tempo. Eine Kraft ist auch keine Energie. Entscheidend ist, woher und wohin das Elektron fliegt: Die Spannung gibt ihm das Tempo, und genau damit läuft es auf dem Kreis.",
      },
      {
        frage: "Nach Schritt 2 steht da $e \\cdot U_{B} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}$. Welche Umformung führt zu $\\frac{e}{m}$?",
        optionen: [
          "Durch $e$ teilen, mit 2 multiplizieren, durch $B^{2} \\cdot r^{2}$ teilen",
          "Durch $e^{2}$ teilen, durch 2 teilen, mit $B^{2} \\cdot r^{2}$ multiplizieren",
          "Mit $e$ multiplizieren, mit 2 multiplizieren, durch $B^{2} \\cdot r^{2}$ teilen",
        ],
        richtig: 0,
        erklaerung: "Rechts soll nur $\\frac{e}{m}$ übrig bleiben. Von $e^{2}$ muss also ein $e$ weg, und die 2 im Nenner wird durch Multiplizieren aufgehoben. $B^{2} \\cdot r^{2}$ steht rechts als Faktor und wird deshalb durch Teilen auf die andere Seite gebracht.",
      },
    ],
    kriterien: "Herleitung von $\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}}$ in drei Schritten (eA): Kreisbahn nach $v$ auflösen, in den Energiesatz einsetzen, nach $\\frac{e}{m}$ auflösen. Typische Fehlvorstellung: Das Magnetfeld mache die Elektronen auf der Bahn schneller.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-teilchen",
    titel: "Andere Teilchen, andere Kreise",
    lernziel: "Du überträgst die Überlegungen zum Elektron auf andere geladene Teilchen und erklärst, wie man Teilchen nach ihrer Masse trennen kann (gA).",
    anknuepfung: "Im Radius steckt neben der Spannung auch die Masse. Was heißt das für andere geladene Teilchen?",
    bloecke: [
      { typ: "text", text: "Für jedes geladene Teilchen gilt dasselbe: Die Spannung beschleunigt es, das Magnetfeld zwingt es auf einen Kreis. Nur seine Ladung $q$ und seine Masse $m$ sind andere." },
      { typ: "formel", tex: "r = \\frac{1}{B} \\cdot \\sqrt{\\frac{2 \\cdot m \\cdot U_{B}}{q}}", text: "Radius für ein Teilchen der Masse $m$ und der Ladung $q$, das mit der Spannung $U_{B}$ beschleunigt wurde und senkrecht in das Feld $B$ fliegt." },
      { typ: "text", text: "Bei gleicher Spannung und gleichem Feld läuft ein schwereres Teilchen mit gleicher Ladung auf einem größeren Kreis. So trennt ein Massenspektrometer Teilchen nach ihrer Masse." },
      { typ: "merke", text: "Bei gleichem $U_{B}$ und gleichem $B$ gilt $r \\sim \\sqrt{\\frac{m}{q}}$: Der Radius verrät das Verhältnis von Masse und Ladung." },
    ],
    fragen: [
      {
        frage: "Ein Proton hat die gleich große Ladung wie ein Elektron und die 1836-fache Masse. Es wird mit derselben Spannung beschleunigt und fliegt in dasselbe Feld. Wie groß ist sein Radius im Vergleich?",
        optionen: ["etwa 43-mal so groß", "etwa 1836-mal so groß", "genau gleich groß"],
        richtig: 0,
        erklaerung: "Der Radius wächst mit $\\sqrt{m}$, und $\\sqrt{1836} \\approx 43$. Die 1836-fache Größe gäbe es nur, wenn beide gleich schnell wären, aber das schwere Proton ist bei derselben Spannung viel langsamer. Gleich groß wäre der Kreis nur bei gleicher Masse. Außerdem biegt das positive Proton zur anderen Seite ab.",
      },
      {
        frage: "Ein Alphateilchen hat die vierfache Masse und die doppelte Ladung eines Protons. Spannung und Feld sind gleich. Wie groß ist sein Radius im Vergleich zum Proton?",
        optionen: ["etwa 1,4-mal so groß", "doppelt so groß", "genau gleich groß"],
        richtig: 0,
        erklaerung: "Es kommt auf $\\frac{m}{q}$ an: $\\frac{4}{2} = 2$, und $\\sqrt{2} \\approx 1{,}4$. Doppelt so groß wäre der Kreis, wenn nur die Masse zählte. Gleich groß wäre er, wenn sich Masse und Ladung im gleichen Verhältnis änderten.",
      },
    ],
    kriterien: "Übertragung auf andere geladene Teilchen: $r \\sim \\sqrt{\\frac{m}{q}}$ bei gleichem $U_{B}$ und $B$. Typische Fehlvorstellung: Der Radius sei proportional zur Masse, weil nicht bedacht wird, dass schwere Teilchen bei gleicher Spannung langsamer sind.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-genau",
    titel: "Schraubenbahn, Masse und Genauigkeit",
    lernziel: "Du fasst die Schraubenbahn und die Bestimmung der Masse zusammen und schätzt ab, wie sich Messfehler auf das Ergebnis auswirken (eA).",
    anknuepfung: "Die Bahn wird zur Schraube, weil nur der Anteil quer zum Feld abgelenkt wird. Zum Schluss: Wie genau ist deine Masse aus den Messungen?",
    bloecke: [
      { typ: "text", text: "Startet ein Elektron schräg zum Feld, zerlegst du $v$ in zwei Anteile. Der Anteil senkrecht zum Feld ergibt den Kreis, der Anteil längs des Feldes bleibt unverändert." },
      { typ: "formel", tex: "r = \\frac{m \\cdot v \\cdot \\sin(\\alpha)}{e \\cdot B}", text: "Radius der Schraubenbahn. $\\alpha$ ist der Winkel zwischen der Geschwindigkeit $v$ und dem Feld $B$. Längs des Feldes kommt das Elektron mit $v \\cdot \\cos(\\alpha)$ voran." },
      { typ: "formel", tex: "m = \\frac{e \\cdot r^{2} \\cdot B^{2}}{2 \\cdot U_{B}}", text: "Masse des Elektrons beim senkrechten Start mit der Elementarladung $e = 1{,}60 \\cdot 10^{-19}\\,\\mathsf{C}$, dem Radius $r$, dem Feld $B$ und der Spannung $U_{B}$." },
      { typ: "text", text: "Vergleiche jetzt mit den Literaturwerten: $\\frac{e}{m} = 1{,}76 \\cdot 10^{11}\\,\\frac{\\mathsf{C}}{\\mathsf{kg}}$ und $m = 9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$. Um wie viel Prozent weichen deine Ergebnisse ab?" },
      { typ: "bild", bild: "fadenstrahl-radius", unterschrift: "Der Radius geht quadratisch in die Masse ein. Deshalb lohnt sich genaues Ablesen besonders." },
      { typ: "merke", text: "Schräg zum Feld entsteht eine Schraubenbahn mit $r \\sim \\sin(\\alpha)$.\nBei der Masse zählen $r$ und $B$ quadratisch: $1\\,\\%$ Fehler in $r$ oder $B$ gibt etwa $2\\,\\%$ Fehler in $m$. Ein Fehler in $U_{B}$ geht nur einfach ein." },
    ],
    fragen: [
      {
        frage: "Dein Spannungsmesser zeigt $2\\,\\%$ zu wenig an, alles andere stimmt. Wie wirkt sich das auf deine Masse aus?",
        optionen: ["$m$ wird etwa $2\\,\\%$ zu groß.", "$m$ wird etwa $4\\,\\%$ zu groß.", "$m$ wird etwa $2\\,\\%$ zu klein."],
        richtig: 0,
        erklaerung: "$U_{B}$ steht im Nenner und geht nur einfach ein. Setzt du eine zu kleine Spannung ein, kommt eine um etwa $2\\,\\%$ zu große Masse heraus. $4\\,\\%$ wären es bei einer quadratisch eingehenden Größe wie $r$ oder $B$.",
      },
    ],
    kriterien: "Zusammenfassung für eA: Schraubenbahn mit $r \\sim \\sin(\\alpha)$, $m = \\frac{e \\cdot r^{2} \\cdot B^{2}}{2 \\cdot U_{B}}$ und Fehlerfortpflanzung. Parallaxe und Strahlbreite begrenzen das Ablesen.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs „Elektronen im Magnetfeld“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Du erzeugst einen Elektronenstrahl, lenkst ihn im Magnetfeld auf eine Kreisbahn und bestimmst aus dem Kreis die Masse des Elektrons.",
  leitfrage: "Was verrät eine Kreisbahn über ein Elektron, das man auf keine Waage legen kann?",
  antwort: "Aus Spannung, Feld und Radius verrät der Kreis, in welchem Verhältnis Masse und Ladung des Elektrons stehen. Die Lorentzkraft zwingt es auf den Radius $r = \\frac{m \\cdot v}{e \\cdot B}$. Bei gleichem $U_{B}$ und $B$ läuft ein Teilchen mit größerem $\\frac{m}{q}$ auf einem größeren Kreis, so trennt man Teilchen. Mit der bekannten Ladung folgt aus dem Verhältnis auch die Masse des Elektrons: Sie ist winzig, rund $10^{-30}\\,\\mathsf{kg}$.",
  kapitel: [
    {
      id: "faden-kreisbahn",
      titel: "Strahl und Kreisbahn",
      lernziel: "Du erzeugst einen Elektronenstrahl, lenkst ihn mit einem Magnetfeld auf eine Kreisbahn und erklärst die Lorentzkraft (gA).",
      frage: "Wie bringt man Elektronen auf eine Kreisbahn?",
      fazit: "Schnelle Elektronen, die senkrecht zu einem Magnetfeld fliegen, zwingt die Lorentzkraft auf einen Kreis. Offen ist noch, wovon die Größe des Kreises abhängt.",
      level: [L_SICHTBAR, L_KREIS, L_FEHLER_KOLBEN, erkl("fadenstrahl-e-lorentz")],
    },
    {
      id: "faden-radius",
      titel: "Was die Größe des Kreises bestimmt",
      lernziel: "Du findest heraus, wie der Radius von $I$ und $U_B$ abhängt, erklärst das mit Kräften und Energie und stellst Kreise gezielt ein (gA).",
      frage: "Wovon hängt es ab, wie groß der Kreis ist?",
      fazit: "Der Radius ist $r = \\frac{m \\cdot v}{e \\cdot B}$, und das Tempo $v$ folgt aus $U_B$: Im Radius steckt also auch die Masse $m$. Wie genau der Kreis diesen Regeln folgt, zeigt nur eine Messung an der Skala.",
      level: [L_VORHERSAGE_I, L_WOVON, L_VORHERSAGE_U, erkl("fadenstrahl-e-kreisbahn"), erkl("fadenstrahl-e-spannung"), L_MARKE_U, L_MARKE_I],
    },
    {
      id: "faden-messen",
      titel: "Radien messen, Teilchen trennen",
      lernziel: "Du liest Radien an der Skala ab, nimmst eine Messreihe auf und überträgst das Ergebnis auf andere Teilchen (gA).",
      frage: "Wie genau hängt der Radius von der Spannung ab, und was verrät er über ein Teilchen?",
      fazit: "Deine Messreihe zeigt $r^{2} \\sim U_{B}$, also $r \\sim \\sqrt{U_{B}}$. Bei gleicher Spannung und gleichem Feld läuft ein schwereres Teilchen mit gleicher Ladung auf einem größeren Kreis: So trennt man Teilchen nach ihrer Masse.",
      level: [L_FEHLER_HEIZUNG, L_ABLESEN, L_MESSREIHE, erkl("fadenstrahl-e-teilchen")],
    },
    {
      id: "faden-masse",
      titel: "Die Masse selbst bestimmen",
      lernziel: "Du deutest die Bahn bei schrägem Start, leitest die Formel für $\\frac{e}{m}$ her, bestimmst mit einer eigenen Messreihe die spezifische Ladung und die Masse des Elektrons und schätzt die Genauigkeit ab (eA).",
      niveau: "eA",
      frage: "Wie groß ist die Masse eines Elektrons, und was passiert bei schrägem Start?",
      fazit: "Eine Ausgleichsgerade über mehrere Radien liefert die Masse auf wenige Prozent. Schräg gestartete Elektronen laufen auf einer Schraubenbahn und folgen denselben Regeln.",
      level: [erkl("fadenstrahl-e-auswertung"), erkl("fadenstrahl-e-herleitung"), L_EM, L_MASSE, L_SCHRAUBE, erkl("fadenstrahl-e-genau")],
    },
  ],
};
