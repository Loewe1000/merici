// Kurs „Elektronen im Magnetfeld“ am Fadenstrahlrohr (Plan, Abschnitt S1, Kurs „e/m bestimmen“): drei Kapitel, vierzehn Level.
//   1 Strahl und Kreisbahn (gA): Strahl sichtbar machen, Kreisbahn erzeugen, Vorhersage Spulenstrom, Fehlersuche Kolben gedreht (alle Aufbauregler frei)
//   2 Den Radius einstellen (gA, Übergang zu eA): Marke über U_B oder I (beide frei), Marke über I, Vorhersage U_B verdoppeln, Ablesen üben (Skala, Lupe)
//   3 Messen und auswerten (eA): Fehlersuche Heizung aus (alles frei), Wovon hängt r ab (Plan), Messreihe als Kontrollreihe, e/m aus der Steigung, Masse des Elektrons, Schräg zum Feld starten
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
  aufgabe: "Lege den Strahl auf einen Kreis, der oben die 8-cm-Marke der Skala berührt. Dazu kannst du die Beschleunigungsspannung $U_B$ und den Spulenstrom $I$ verändern.",
  setup: { start: { heizung: true, U: 150, I: 1, umgepolt: false, winkel: 90 }, gesperrt: ["heizung", "umgepolt", "winkel", ...FEHLERQUELLEN], schema: false, werkzeuge: ["tabelle"] },
  anzeigen: ["fs-lupe"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl läuft auf einem Kreis" },
      { groesse: "d", wert: 0.08, tol: 0.002, beschreibung: "Der Durchmesser ist 8 cm (auf 2 mm genau)" },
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
  lernziel: "Du bestimmst die spezifische Ladung des Elektrons: Du liest Radien an der Skala ab und wertest $r^{2}$ gegen $U_B$ aus (eA).",
  aufgabe: "Bestimme die spezifische Ladung des Elektrons. Miss dazu den Radius der Kreisbahn bei mindestens fünf Spannungen. Übernimm jede Einstellung in die Tabelle, lies den Durchmesser $d$ an der Skala ab, rechne $r = \\frac{d}{2}$ und trage $r$ in cm ein. Wähle den Spulenstrom selbst und halte ihn bei allen Messungen gleich. Trage dann $r^{2}$ gegen $U_B$ auf und berechne aus der Steigung die spezifische Ladung.",
  setup: { start: { heizung: true, U: 100, I: 1.3, umgepolt: false, winkel: 90, ablesen: 2 }, gesperrt: ["umgepolt", "winkel", "erdfeld", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "spulendaten", "auswertung"], ergebnisVerbergen: true },
  anzeigen: ["fs-lupe"],
  ziel: { typ: "ergebnis", groesse: "e/m", wert: FADEN_E_MIT_M, relTol: 0.06, einheit: "C/kg", auswertung: "r2-U" },
  tipps: [
    "Nimm mehrere Messungen mit verschiedenen Spannungen auf. Lies jedes Mal den Durchmesser an der Skala ab (die Lupe hilft), halbiere ihn und trage den Radius ein. Unter etwa 3 cm Radius wird die Ablesung ungenau.",
    "Mit dem Spulenstrom ist das Magnetfeld bei allen Messungen gleich. Du findest es in der Tabelle, berechnet aus dem Strom. Die Formel für Helmholtzspulen steht unter „Spulendaten anzeigen“.",
    "Aus $r^{2} = \\frac{2}{\\frac{e}{m} \\cdot B^{2}} \\cdot U_B$ folgt $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$, wobei $a$ die Steigung der Geraden ist.",
  ],
  fragen: { vorher: "Wie ändert sich $r^{2}$, wenn du die Spannung verdoppelst?" },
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
  musterloesung: { messreihe: [{ U: 100 }, { U: 140 }, { U: 180 }, { U: 220 }, { U: 260 }, { U: 300 }] },
};

const L_SICHTBAR: KursLevel = {
  id: "faden-1-sichtbar",
  titel: "Den Strahl sichtbar machen",
  sim: "fadenstrahlrohr",
  lernziel: "Du erkennst, dass ein Strahl nur entsteht, wenn Elektronen austreten und schnell genug sind, um das Restgas zum Leuchten zu bringen (gA).",
  aufgabe: "Das Fadenstrahlrohr ist aufgebaut, aber im Kolben ist nichts zu sehen. Stelle den Versuch so ein, dass ein Strahl leuchtet. Der Spulenstrom ist fest.",
  setup: { start: { heizung: false, U: 0, I: 1, umgepolt: false, winkel: 90 }, gesperrt: ["I", "umgepolt", "winkel", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "sichtbar", ist: true, beschreibung: "Im Kolben leuchtet ein Strahl" }] },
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
  aufgabe: "Die Spulen erzeugen ein Magnetfeld, das den Strahl ablenkt. Im Moment biegt er nicht so ab, dass sich ein Kreis im Kolben schließt. Bringe den Strahl auf einen Kreis, der den Kolben nicht verlässt. Du darfst den Spulenstrom $I$ und den Polwender verstellen.",
  setup: { start: { heizung: true, U: 120, I: 0.3, umgepolt: true, winkel: 90 }, gesperrt: ["U", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl läuft auf einem Kreis" },
      { groesse: "geschlossen", ist: true, beschreibung: "Der Kreis schließt sich, ohne das Glas zu treffen" },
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
  aufgabe: "Der Strahl läuft bei $U_B = 100\\,\\mathsf{V}$ und $I = 0{,}8\\,\\mathsf{A}$ auf einem Kreis. Du verdoppelst den Spulenstrom. Entscheide zuerst, was mit dem Kreis passiert. Probiere es dann in der Simulation aus und begründe.",
  setup: { start: { heizung: true, U: 100, I: 0.8, umgepolt: false, winkel: 90 }, gesperrt: ["U", "umgepolt", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit dem Kreis, wenn du den Spulenstrom verdoppelst?",
      optionen: ["Der Kreis wird größer", "Der Kreis bleibt gleich groß", "Der Kreis wird kleiner"],
      richtig: 2,
    },
    versuch: [{ groesse: "I", wert: 1.6, tol: 0.02, beschreibung: "Du hast den Spulenstrom auf 1,6 A gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Elektronen werden schneller, deshalb brauchen sie einen größeren Kreis.",
        "Das Magnetfeld bremst die Elektronen, deshalb bleiben sie auf einem kleineren Kreis.",
        "Das stärkere Feld lenkt die gleich schnellen Elektronen stärker ab, der Kreis wird enger.",
      ],
      richtig: 2,
      erklaerung: "Das Magnetfeld ändert nur die Richtung der Geschwindigkeit, nicht ihren Betrag. Bei doppeltem $B$ ist die Lorentzkraft doppelt so groß, und der Radius $r = \\frac{m \\cdot v}{e \\cdot B}$ halbiert sich.",
    },
  },
  tipps: [
    "Stelle den Strom höher und vergleiche den Kreis mit dem Bild vorher.",
    "Das Magnetfeld ist proportional zum Strom. Überlege, was ein stärkeres Feld mit der Kraft auf die Elektronen macht und ob sich dabei auch ihre Geschwindigkeit ändert.",
    "Die Lorentzkraft $F = e \\cdot v \\cdot B$ zwingt den Strahl auf die Kreisbahn. Was ändert sich an dieser Kraft, wenn $B$ doppelt so groß ist, $v$ aber gleich bleibt?",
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
  aufgabe: "Der Strahl leuchtet, läuft aber geradeaus durch den Kolben, statt sich zu krümmen. Etwas am Aufbau stimmt nicht. Finde den Fehler, behebe ihn und nenne ihn.",
  // Alle Aufbauregler sind frei: Das Kind probiert, was den Strahl nicht verändert. Der Eindeutigkeitstest im Selbsttest sichert, dass nur der Winkel zum Kreis führt.
  setup: { start: { heizung: true, U: 120, I: 1.2, umgepolt: false, winkel: 0 }, gesperrt: [...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl läuft auf einem Kreis" },
      { groesse: "geschlossen", ist: true, beschreibung: "Der Kreis schließt sich, ohne das Glas zu treffen" },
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
      erklaerung: "Fliegen die Elektronen parallel zum Magnetfeld ($\\alpha = 0^{\\circ}$), wirkt keine Lorentzkraft, egal wie groß $U_B$ und $I$ sind. Ein falscher Polwender würde den Strahl in die andere Richtung ablenken, nicht gar nicht. Ein kleiner Strom würde den Kreis größer machen, eine kleine Spannung ihn kleiner. In beiden Fällen wäre der Strahl gekrümmt und nicht gerade.",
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
  lernziel: "Du erkennst, dass der Kreis mit wachsendem Spulenstrom kleiner wird, und erreichst dieselbe Marke auf einem zweiten Weg (gA).",
  aufgabe: "Diesmal bleibt die Spannung fest. Lege den Strahl mit dem Spulenstrom $I$ auf einen Kreis, der oben die 6-cm-Marke berührt.",
  setup: { start: { heizung: true, U: 120, I: 1, umgepolt: false, winkel: 90 }, gesperrt: ["U", "umgepolt", "winkel", "heizung", "erdfeld"], schema: false, werkzeuge: ["tabelle"] },
  anzeigen: ["fs-lupe"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "typ", ist: "kreis", beschreibung: "Der Strahl läuft auf einem Kreis" },
      { groesse: "d", wert: 0.06, tol: 0.002, beschreibung: "Der Durchmesser ist 6 cm (auf 2 mm genau)" },
    ],
  },
  tipps: [
    "Ein stärkeres Magnetfeld lenkt die Elektronen stärker ab. Was bedeutet das für den Kreis?",
    "Der Kreis ist jetzt größer als die Marke. Du musst ihn verkleinern, also das Feld verändern. Welcher Regler macht das?",
    "Verändere den Strom in kleinen Schritten und beobachte den Kreis an den Marken. Lege den Kreis so, dass er oben die 6-cm-Marke berührt.",
  ],
  fragen: { vorher: "Muss der Strom größer oder kleiner werden, damit der Kreis kleiner wird?", nachher: "Du hast die Marke jetzt über den Strom erreicht, vorher über die Spannung. Welchen Weg kannst du genauer einstellen, und woran liegt das?" },
  kriterien: "Zweiter Weg zum Radius: $r \\sim \\frac{1}{I}$ bei festem $U_B$. Musterlösung bei $U_B = 120\\,\\mathsf{V}$ ist $I = 1{,}58\\,\\mathsf{A}$. Eine Verständnisfrage gibt es nicht mehr: Den Vergleich der beiden Wege stellt die Verständnisfrage von „Strahl auf die 8-cm-Marke legen“.",
  musterloesung: { zustand: { I: 1.58 } },
};

const L_VORHERSAGE_U: KursLevel = {
  id: "faden-7-vorhersage-spannung",
  titel: "Vorhersage: Doppelte Beschleunigungsspannung",
  sim: "fadenstrahlrohr",
  lernziel: "Du sagst vorher, wie der Radius von $U_B$ abhängt, und begründest es mit dem Energieerhalt $e \\cdot U_B = \\frac{1}{2} m v^{2}$ (eA).",
  aufgabe: "Bei $U_B = 100\\,\\mathsf{V}$ und $I = 1{,}5\\,\\mathsf{A}$ läuft der Strahl auf einem Kreis. Du verdoppelst die Beschleunigungsspannung. Entscheide zuerst, wie sich der Radius verändert. Probiere es dann in der Simulation aus und begründe.",
  setup: { start: { heizung: true, U: 100, I: 1.5, umgepolt: false, winkel: 90 }, gesperrt: ["I", "umgepolt", "winkel", "heizung", ...FEHLERQUELLEN], schema: false, werkzeuge: [] },
  anzeigen: [],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Der Kreis hat bei $U_B = 100\\,\\mathsf{V}$ einen Radius von etwa $2{,}9\\,\\mathsf{cm}$. Wie groß ist der Radius bei $U_B = 200\\,\\mathsf{V}$?",
      optionen: ["etwa $5{,}8\\,\\mathsf{cm}$", "etwa $4{,}1\\,\\mathsf{cm}$", "etwa $2{,}9\\,\\mathsf{cm}$", "etwa $1{,}4\\,\\mathsf{cm}$"],
      richtig: 1,
    },
    versuch: [{ groesse: "U", wert: 200, tol: 3, beschreibung: "Du hast die Beschleunigungsspannung auf 200 V gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Elektronen haben nach der Verdopplung die doppelte Geschwindigkeit, deshalb ist der Radius doppelt so groß.",
        "Aus $e \\cdot U_B = \\frac{1}{2} m v^{2}$ folgt: Bei doppeltem $U_B$ wächst $v$ nur um $\\sqrt{2}$, und $r$ ist proportional zu $v$.",
        "Mit der Spannung wächst auch das Magnetfeld der Spulen, deshalb wird der Kreis kleiner.",
      ],
      richtig: 1,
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
  lernziel: "Du prüfst einen Aufbau systematisch und erkennst, dass ohne glühende Kathode keine Elektronen austreten (gA).",
  aufgabe: "Du willst messen. Im Kolben ist kein Strahl zu sehen, und die Messtabelle nimmt keinen Wert an. Finde den Fehler, behebe ihn und nenne ihn.",
  // Alle Aufbauregler sind frei; der Eindeutigkeitstest im Selbsttest sichert, dass nur die Heizung zum Strahl führt.
  setup: { start: { heizung: false, U: 150, I: 1.5, umgepolt: false, winkel: 90 }, gesperrt: [...FEHLERQUELLEN], schema: false, werkzeuge: ["tabelle"] },
  anzeigen: [],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [
      { groesse: "sichtbar", ist: true, beschreibung: "Im Kolben leuchtet ein Strahl" },
      { groesse: "geschlossen", ist: true, beschreibung: "Der Strahl läuft auf einem geschlossenen Kreis" },
    ],
    ursache: {
      frage: "Was war falsch eingestellt?",
      optionen: [
        "Die Spannung war zu klein, deshalb leuchtete das Gas nicht.",
        "Die Kathode wurde nicht beheizt, deshalb traten keine Elektronen aus.",
        "Der Spulenstrom war zu klein, deshalb zeigte sich kein Strahl.",
        "Der Polwender stand falsch, deshalb wurde der Strahl nicht erzeugt.",
      ],
      richtig: 1,
      erklaerung: "Ohne Heizung treten keine Elektronen aus der Kathode aus. Dann kann auch eine hohe Spannung nichts beschleunigen. Die Spulen und der Polwender lenken einen vorhandenen Strahl nur ab, sie erzeugen ihn nicht, und schon ab etwa $30\\,\\mathsf{V}$ leuchtet das Gas.",
    },
  },
  tipps: [
    "Im Kolben ist nichts zu sehen. Was braucht ein Strahl, damit er überhaupt entsteht? Schau dir die Regler der Reihe nach an und beobachte, ob sich im Bild etwas verändert.",
    "Die Kathode in der Kanone glüht, wenn sie heizt. Wie sieht sie jetzt aus? Ändert sich etwas, wenn du $U_B$, $I$ oder den Polwender verstellst?",
    "Elektronen treten nur aus einer glühenden Kathode aus. Sieh nach, ob dafür alles eingeschaltet ist.",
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
  kriterien: "Fehler: Heizung aus. Alle Aufbauregler sind frei (nur die Fehlerquellen sind gesperrt). Der Eindeutigkeitstest sichert, dass kein anderer Regler allein zum Strahl führt. Typische Fehlentscheidung: zu kleines $U_B$, dagegen spricht, dass $150\\,\\mathsf{V}$ ausreicht (Strahl leuchtet ab etwa $30\\,\\mathsf{V}$).",
  musterloesung: { zustand: { heizung: true }, ursache: 1 },
};

const L_WOVON: KursLevel = {
  id: "faden-12-wovon-haengt-r-ab",
  titel: "Wovon hängt der Radius ab?",
  sim: "fadenstrahlrohr",
  lernziel: "Du planst eine Untersuchung: Du änderst eine Größe, hältst die anderen fest und findest so heraus, wovon der Radius der Kreisbahn abhängt (eA).",
  aufgabe: "Der Strahl läuft auf einem Kreis. Du willst herausfinden, wovon der Radius dieses Kreises abhängt. Plane zuerst, wie du vorgehst. Untersuche dann mit den Reglern, was den Radius verändert. Die Tabelle merkt sich deine Messungen. Erkläre am Ende, was du herausgefunden hast.",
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
    versuch: [{ groesse: "geschlossen", ist: true, beschreibung: "Am Ende läuft der Strahl auf einem geschlossenen Kreis" }],
    begruendung: {
      frage: "Was hast du herausgefunden? Wovon hängt der Radius ab?",
      optionen: [
        "Nur von $U_B$. Der Spulenstrom ändert den Kreis nicht, er lenkt nur ab.",
        "Nur von $I$. Die Spannung macht den Strahl nur heller.",
        "Von beiden: Größeres $U_B$ vergrößert den Kreis, größeres $I$ verkleinert ihn.",
        "Von beiden gleich: Mehr Spannung und mehr Strom vergrößern den Kreis.",
      ],
      richtig: 2,
      erklaerung: "$U_B$ bestimmt die Geschwindigkeit $v$ der Elektronen, $I$ bestimmt das Feld $B$. Beides steckt in $r = \\frac{m \\cdot v}{e \\cdot B}$: Bei festem $I$ wächst $r$ mit $\\sqrt{U_B}$, bei festem $U_B$ sinkt $r$ mit wachsendem $I$.",
    },
  },
  tipps: [
    "Welche Regler kannst du verändern? Überlege, welche Größe du als Erstes untersuchst und was dabei gleich bleiben muss.",
    "Ändere nur $U_B$ und beobachte den Kreis an der Skala. Stelle $U_B$ dann zurück und ändere nur $I$. Wie verändert sich der Kreis jeweils?",
    "Die Tabelle hält deine Einstellungen und die Radien fest. Vergleiche Zeilen, in denen sich nur eine Größe unterscheidet.",
  ],
  fragen: { vorher: "Welche Größen könnten den Radius des Kreises verändern? Schreibe deine Vermutungen auf." },
  kriterien: "Planungslevel (Stufe F4): Die Aufbauregler $U_B$, $I$, Polwender und Heizung sind frei, gesperrt sind nur Winkel und Fehlerquellen. Zuerst wählt das Kind den Plan (nur eine Größe ändern, die andere festhalten), dann untersucht es frei und begründet. Gewertet wird die Begründung. Musterlösung: $r \\sim \\frac{\\sqrt{U_B}}{I}$, beide Größen wirken, in verschiedene Richtungen.",
  musterloesung: { zustand: { U: 200, I: 1.5 }, vorhersage: { wahl: 1, begruendung: 2 } },
};

const L_MESSREIHE: KursLevel = {
  id: "faden-9-messreihe",
  titel: "Messreihe: Radius bei verschiedenen Spannungen",
  sim: "fadenstrahlrohr",
  lernziel: "Du nimmst eine Messreihe auf, liest die Radien an der Skala ab und änderst dabei nur $U_B$, alles andere lässt du gleich (eA).",
  aufgabe: "Untersuche, wie der Radius $r$ der Kreisbahn von der Beschleunigungsspannung $U_B$ abhängt. Miss dazu mindestens fünfmal den Radius bei verschiedenen Spannungen. Übernimm jede Einstellung in die Tabelle, lies den Durchmesser $d$ an der Skala ab, rechne $r = \\frac{d}{2}$ und trage $r$ in cm ein. Alles, was du nicht untersuchst, soll bei allen Messungen gleich bleiben.",
  setup: { start: { heizung: true, U: 100, I: 1.5, umgepolt: false, winkel: 90, ablesen: 2 }, gesperrt: ["heizung", "umgepolt", "winkel", ...FEHLERQUELLEN, "ablesen"], schema: false, werkzeuge: ["tabelle", "spulendaten"] },
  anzeigen: ["fs-lupe"],
  // gezählt wird der abgelesene Radius (die Spalte U steht schon in der Zeile, bevor das Kind abliest): bei konstantem Spulenstrom ändert U_B den Radius
  ziel: { typ: "kontrollreihe", spalte: "r", von: 0.025, bis: 0.075, n: 5, konstant: ["I"], beschreibung: "Mindestens fünf abgelesene Radien bei verschiedenen Spannungen und gleichem Spulenstrom" },
  tipps: [
    "Übernimm jede Einstellung in die Tabelle, lies den Durchmesser $d$ an der Skala ab (die Lupe hilft) und trage $r = \\frac{d}{2}$ in cm ein.",
    "Ändere von Messung zu Messung nur $U_B$. Wenn sich auch der Spulenstrom ändert, weißt du nicht, welche Größe den Radius verändert hat.",
    "Verteile die Spannungen über den ganzen Bereich. Kleine Spannungen geben kleine Kreise von weniger als etwa 3 cm Radius, die sich schlecht ablesen lassen.",
  ],
  fragen: { vorher: "Warum ist es klug, bei einer Messreihe immer nur eine Größe zu verändern?" },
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
  kriterien: "Kontrollreihe: mindestens fünf abgelesene Radien (3 bis 7,5 cm) bei gleichem Spulenstrom, Spannung beliebig. Der Spulenstrom ist frei; wechselt er zwischen den Zeilen, zählt nur die größte Gruppe mit gleichem Strom und die Meldung nennt die gewechselte Größe. Die Auswertung folgt im nächsten Level.",
  musterloesung: { messreihe: [{ U: 100 }, { U: 150 }, { U: 200 }, { U: 250 }, { U: 300 }] },
};

const L_MASSE: KursLevel = {
  id: "faden-10-masse",
  titel: "Die Masse des Elektrons bestimmen",
  sim: "fadenstrahlrohr",
  lernziel: "Du verbindest die spezifische Ladung mit der Elementarladung und berechnest die Masse des Elektrons (eA).",
  aufgabe: "Das Fadenstrahlrohr liefert nur das Verhältnis $\\frac{e}{m}$. Die Elementarladung $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$ ist aus einem anderen Versuch bekannt. Miss den Radius der Kreisbahn bei mindestens fünf Spannungen. Lies dazu jedes Mal den Durchmesser an der Skala ab, rechne $r = \\frac{d}{2}$ und trage $r$ in cm ein. Wähle den Spulenstrom selbst und halte ihn gleich. Werte $r^{2}$ gegen $U_B$ aus und bestimme daraus die Masse $m$ des Elektrons.",
  setup: { start: { heizung: true, U: 100, I: 1.3, umgepolt: false, winkel: 90, ablesen: 2 }, gesperrt: ["umgepolt", "winkel", "erdfeld", "ablesefehler", "ablesen"], schema: false, werkzeuge: ["tabelle", "spulendaten", "auswertung"], ergebnisVerbergen: true },
  anzeigen: ["fs-lupe"],
  ziel: { typ: "ergebnis", groesse: "m", wert: K.m, relTol: 0.06, einheit: "kg", auswertung: "masse" },
  tipps: [
    "Das Fadenstrahlrohr kann nur $\\frac{e}{m}$ liefern, nicht $e$ und $m$ einzeln. Überlege, was du zusätzlich brauchst.",
    "Bestimme zuerst $\\frac{e}{m}$ aus der Steigung von $r^{2}$ gegen $U_B$ wie im Level davor. Das Magnetfeld $B$ rechnest du aus dem Strom (Spulendaten).",
    "Löse $\\frac{e}{m}$ nach $m$ auf und setze $e$ ein. Rechne sorgfältig mit Zehnerpotenzen, denn die Masse eines Elektrons ist winzig.",
  ],
  fragen: { vorher: "Warum reicht ein Versuch allein nicht, um die Masse des Elektrons zu bestimmen?" },
  kriterien: "Ergebnis innerhalb von 6 % von $m = 9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$ (derselbe relative Fehler wie bei $\\frac{e}{m}$). Rechnung: $m = \\frac{e}{e/m}$ mit $\\frac{e}{m}$ aus der Steigung $a$ als $\\frac{2}{a \\cdot B^{2}}$. Die Verständnisfrage entfällt, denn die Aufgabe nennt den Gedanken schon.",
  musterloesung: { messreihe: [{ U: 100 }, { U: 140 }, { U: 180 }, { U: 220 }, { U: 260 }, { U: 300 }] },
};

const L_SCHRAUBE: KursLevel = {
  id: "faden-11-schraube",
  titel: "Vorhersage: Schräg zum Feld starten",
  sim: "fadenstrahlrohr",
  lernziel: "Du zerlegst die Geschwindigkeit in einen Anteil senkrecht und einen parallel zum Feld und erklärst damit die Bahn bei schrägem Start (eA).",
  aufgabe: "Du drehst den Kolben so, dass die Elektronen schräg zum Magnetfeld starten. Der Winkel $\\alpha$ zwischen Geschwindigkeit und Feld ist dann kleiner als $90^{\\circ}$. Entscheide zuerst, welche Bahn du erwartest. Stelle dann $\\alpha$ auf etwa $60^{\\circ}$ und schau dir die Bahn an. Im Seitenblick siehst du sie von der Seite. Begründe dann.",
  setup: { start: { heizung: true, U: 100, I: 2.5, umgepolt: false, winkel: 90 }, gesperrt: ["U", "I", "umgepolt", "heizung", ...FEHLERQUELLEN], schema: true, werkzeuge: [] },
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
      { groesse: "winkel", wert: 60, tol: 15, beschreibung: "Du hast den Winkel zwischen 45° und 75° gestellt" },
      { groesse: "typ", ist: "schraube", beschreibung: "Der Strahl läuft nicht mehr auf einem Kreis in der Bildebene" },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Das Magnetfeld zieht die Elektronen entlang der Feldlinien weiter, weil die Feldlinien dort verlaufen.",
        "Senkrecht zum Feld wirkt die Lorentzkraft und biegt die Bahn zum Kreis, parallel zum Feld wirkt keine Kraft.",
        "Das Magnetfeld bremst die Elektronen, deshalb laufen sie auf einer Bahn nach innen.",
      ],
      richtig: 1,
      erklaerung: "Der Anteil $v \\cdot \\sin(\\alpha)$ senkrecht zu $B$ gibt einen Kreis mit dem Radius $r = \\frac{m \\cdot v \\cdot \\sin(\\alpha)}{e \\cdot B}$. Der Anteil $v \\cdot \\cos(\\alpha)$ parallel zu $B$ bleibt unverändert. Beides zusammen ergibt die Schraubenlinie.",
    },
  },
  tipps: [
    "Zerlege die Anfangsgeschwindigkeit in zwei Teile: einen längs der Feldlinien und einen senkrecht dazu.",
    "Wähle die Ansicht „Seitenblick“: Dann liegen die Feldlinien waagerecht und du siehst, wie die Bahn vorankommt. Auf den Teil längs der Feldlinien wirkt keine Lorentzkraft. Auf den Teil senkrecht dazu wirkt sie wie beim Kreis.",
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
  aufgabe: "Hinter dem Strahl steht eine Skala. Sie beginnt an der Kanone bei 0, die Zahlen sind in cm, ein kleiner Strich ist 1 mm. Stelle nacheinander drei verschiedene Spannungen ein. Übernimm jede Einstellung in die Tabelle und lies den Durchmesser $d$ des Kreises ab. Rechne dann $r = \\frac{d}{2}$ und trage $r$ in cm ein.",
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
    bloecke: [
      { typ: "text", text: "Du hast gesehen, dass der Strahl abbiegt, sobald die Spulen ein Magnetfeld erzeugen, und dass der Polwender die Richtung umkehrt. Die Kraft, die das bewirkt, heißt Lorentzkraft. Sie wirkt auf jede bewegte Ladung im Magnetfeld, solange sie nicht genau längs der Feldlinien fliegt. Auf eine ruhende Ladung wirkt sie nicht.\nDie Lorentzkraft steht immer senkrecht auf der Geschwindigkeit $\\vec{v}$ und senkrecht auf dem Magnetfeld $\\vec{B}$. Ihre Richtung findest du mit der Drei-Finger-Regel: Der Daumen zeigt in die Bewegungsrichtung der positiven Ladung, der Zeigefinger in die Richtung des Feldes, der Mittelfinger in die Richtung der Kraft. Für positive Ladungen nimmst du die rechte Hand.\nElektronen sind negativ, ihre Kraft zeigt entgegengesetzt. Darum nimmst du für Elektronen die linke Hand, mit dem Daumen in Flugrichtung der Elektronen. Oder du nimmst die rechte Hand und hältst den Daumen gegen die Flugrichtung, also in die technische Stromrichtung." },
      { typ: "bild", bild: "fadenstrahl-kraftrichtung", unterschrift: "Gleiche Geschwindigkeit, gleiches Feld: Bei der positiven Ladung zeigt die Kraft nach rechts, beim Elektron nach links. Das Magnetfeld zeigt aus der Zeichenebene heraus, dargestellt durch Kreise mit Punkt." },
      { typ: "formel", tex: "F = e \\cdot v \\cdot B \\cdot \\sin(\\alpha)", text: "Betrag der Lorentzkraft auf ein Elektron. $e$ ist die Elementarladung, $v$ der Betrag der Geschwindigkeit, $B$ die magnetische Flussdichte und $\\alpha$ der Winkel zwischen $\\vec{v}$ und $\\vec{B}$. Nur der Anteil von $\\vec{v}$ senkrecht zum Feld erzeugt eine Kraft." },
      { typ: "bild", bild: "fadenstrahl-bahnpunkt", unterschrift: "Wähle verschiedene Orte auf der Bahn, das Elektron läuft gegen den Uhrzeigersinn. An jedem Ort steht die Kraft senkrecht auf der Geschwindigkeit und zeigt zum Mittelpunkt. Deshalb dreht sich nur die Richtung von $\\vec{v}$, ihr Betrag bleibt gleich." },
      { typ: "merke", text: "Die Lorentzkraft steht senkrecht auf $\\vec{v}$ und senkrecht auf $\\vec{B}$. Sie lenkt die Elektronen nur ab und ändert den Betrag von $v$ nicht.\nBei $\\alpha = 90^{\\circ}$ ist die Kraft am größten. Fliegt ein Elektron längs der Feldlinien ($\\alpha = 0^{\\circ}$), ist $F = 0$, und es fliegt geradeaus weiter." },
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
    kriterien: "Lorentzkraft qualitativ und als Betrag: Richtung mit der Drei-Finger-Regel (rechte Hand für positive Ladung, linke Hand für Elektronen), $F = e \\cdot v \\cdot B \\cdot \\sin(\\alpha)$, Kraft senkrecht zu $\\vec{v}$ ändert nur die Richtung. Das Bild zeigt das Feld aus der Zeichenebene heraus. Bereitet die Vorhersage zum Spulenstrom und die Fehlersuche mit $\\alpha = 0^{\\circ}$ vor.",
  },
  {
    art: "erklaeren",
    id: "fadenstrahl-e-kreisbahn",
    titel: "Warum läuft der Strahl auf einem Kreis?",
    lernziel: "Du erklärst, dass die Lorentzkraft als Zentripetalkraft den Strahl auf eine Kreisbahn zwingt, und leitest den Radius $r = \\frac{m \\cdot v}{e \\cdot B}$ her.",
    bloecke: [
      { typ: "text", text: "Bei der Vorhersage hast du gesehen: Doppelter Spulenstrom, halber Radius. Jetzt klären wir, warum.\nDie Lorentzkraft steht senkrecht auf der Geschwindigkeit und senkrecht auf dem Feld. Sie liegt also in der Bahnebene, zeigt immer zum Mittelpunkt und hat überall denselben Betrag. Genau das braucht eine Kreisbewegung: eine Zentripetalkraft. Hier liefert die Lorentzkraft sie. Die Elektronen fliegen senkrecht zu den Feldlinien ($\\alpha = 90^{\\circ}$), also setzt du die beiden Kräfte gleich:" },
      { typ: "formel", tex: "e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}", text: "Links die Lorentzkraft, rechts die Zentripetalkraft für einen Kreis mit dem Radius $r$. $m$ ist die Masse des Elektrons." },
      { typ: "formel", tex: "r = \\frac{m \\cdot v}{e \\cdot B}", text: "Radius der Kreisbahn: Du teilst die Gleichung durch $v$ und löst nach $r$ auf. Schnellere Elektronen (größeres $v$) laufen auf einem größeren Kreis, ein stärkeres Feld (größeres $B$) macht den Kreis kleiner." },
      { typ: "bild", bild: "fadenstrahl-kreisbahn", unterschrift: "Verstelle $U_{B}$ und $I$. Ein größerer Strom macht das Feld $B$ stärker und den Kreis kleiner. Eine größere Spannung macht die Elektronen schneller und den Kreis größer. Welche Geschwindigkeit zu welcher Spannung gehört, erklärt das Level „Von der Spannung zur Geschwindigkeit“. Die Bahn ist verkleinert, aber maßstäblich gezeichnet." },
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
    bloecke: [
      { typ: "text", text: "Bei der Vorhersage hast du gesehen: Bei doppelter Spannung wird der Kreis nicht doppelt so groß. Warum?\nDie Elektronen treten fast ohne Geschwindigkeit aus der Glühkathode aus. Die Spannung $U_{B}$ zwischen Kathode und Anode beschleunigt sie, und jedes Elektron nimmt dabei die Energie $e \\cdot U_{B}$ auf. Sie wird zu kinetischer Energie:" },
      { typ: "formel", tex: "e \\cdot U_{B} = \\frac{1}{2} \\cdot m \\cdot v^{2}", text: "Energiesatz für ein Elektron, das ohne Anfangsgeschwindigkeit startet. Löst du ihn nach $v$ auf, bekommst du die Geschwindigkeit." },
      { typ: "formel", tex: "v = \\sqrt{\\frac{2 \\cdot e \\cdot U_{B}}{m}}", text: "$e$ ist die Elementarladung, $m$ die Masse des Elektrons. Bei $U_{B} = 100\\,\\mathsf{V}$ ergibt das etwa $5{,}9 \\cdot 10^{6}\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$, rund 2 % der Lichtgeschwindigkeit. Die klassische Rechnung reicht." },
      { typ: "text", text: "Setzt du $v$ in $r = \\frac{m \\cdot v}{e \\cdot B}$ ein, erhältst du den Radius in Abhängigkeit von der Spannung und vom Feld:" },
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
    bloecke: [
      { typ: "text", text: "In der Messreihe hast du Radien bei verschiedenen Spannungen gemessen. Für $\\frac{e}{m}$ fehlt noch das Magnetfeld $B$.\nDas Feld erzeugen zwei gleiche Spulen im Abstand ihres Radius $R$, sogenannte Helmholtzspulen. Zwischen ihnen ist das Feld fast homogen, also überall gleich stark und parallel. Der Kolben liegt in diesem Bereich. Deshalb hat $B$ auf der ganzen Kreisbahn denselben Wert." },
      { typ: "bild", bild: "fadenstrahl-spulen", unterschrift: "Helmholtzspulen von der Seite gesehen, schematisch. Die Feldlinien im Kolben sind parallel und gleich dicht." },
      { typ: "formel", tex: "B = \\left(\\frac{4}{5}\\right)^{\\frac{3}{2}} \\cdot \\frac{\\mu_{0} \\cdot n \\cdot I}{R}", text: "Feld in der Mitte zwischen den Spulen. $\\mu_{0}$ ist die magnetische Feldkonstante, $n = 130$ die Windungszahl jeder Spule, $R = 15\\,\\mathsf{cm}$ ihr Radius und $I$ der Spulenstrom. Es gilt $B \\sim I$. Bei $I = 1\\,\\mathsf{A}$ ist $B$ etwa $0{,}78\\,\\mathsf{mT}$." },
      { typ: "bild", bild: "fadenstrahl-radius", unterschrift: "So liest du den Radius ab. Die Skala steht hinter dem Strahl, die Null liegt an der Kanone. Du liest den Durchmesser $d$ ab, wo der Strahl die Skala oben berührt, und rechnest $r = \\frac{d}{2}$." },
      { typ: "formel", tex: "\\frac{e}{m} = \\frac{2 \\cdot U_{B}}{r^{2} \\cdot B^{2}}", text: "Das folgt aus $r^{2} = \\frac{2 \\cdot m}{e \\cdot B^{2}} \\cdot U_{B}$. Aus der Steigung $a$ der Geraden von $r^{2}$ gegen $U_{B}$ wird $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$. Die Gerade nutzt alle Messpunkte und ist genauer als ein einzelner Punkt." },
      { typ: "bild", bild: "fadenstrahl-em", unterschrift: "Wähle einen Messpunkt. Der Radius ist auf 1 mm gerundet, wie bei einer Ablesung an der Skala, und daraus berechnest du $\\frac{e}{m}$. Bei jeder Einstellung kommt etwa derselbe Wert heraus, nur die Ablesung streut. Je größer der Kreis, desto kleiner die Streuung." },
      { typ: "merke", text: "So wertest du aus.\n1. Berechne $B$ aus dem Spulenstrom.\n2. Lies $d$ an der Skala ab und rechne $r = \\frac{d}{2}$.\n3. Trage $r^{2}$ gegen $U_{B}$ auf. Die Punkte liegen auf einer Ursprungsgeraden mit der Steigung $a$.\n4. Berechne $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$. Der Literaturwert ist $1{,}76 \\cdot 10^{11}\\,\\frac{\\mathsf{C}}{\\mathsf{kg}}$." },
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
    kriterien: "Helmholtzfeld $B = \\left(\\frac{4}{5}\\right)^{\\frac{3}{2}} \\cdot \\frac{\\mu_{0} \\cdot n \\cdot I}{R}$, Radius an der Skala ablesen ($r = \\frac{d}{2}$) und $\\frac{e}{m} = \\frac{2}{a \\cdot B^{2}}$ aus der Steigung von $r^{2}$ gegen $U_{B}$. Bereitet das Level „e/m aus der Steigung bestimmen“ vor; die Rechnung dort bleibt dem Kind überlassen. Das Widget rechnet nur einen Einzelpunkt und zeigt den Einfluss der Ablesegenauigkeit.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs „Elektronen im Magnetfeld“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Wie bewegen sich Elektronen im Magnetfeld? Du erzeugst einen Strahl, lenkst ihn auf eine Kreisbahn, sagst Änderungen voraus, suchst Fehler, liest Radien an einer Skala ab und bestimmst zuletzt die spezifische Ladung und die Masse des Elektrons.",
  kapitel: [
    {
      id: "faden-kreisbahn",
      titel: "Strahl und Kreisbahn",
      lernziel: "Du erzeugst einen Elektronenstrahl, lenkst ihn mit einem Magnetfeld auf eine Kreisbahn und erklärst, wovon die Ablenkung abhängt (gA).",
      level: [L_SICHTBAR, L_KREIS, erkl("fadenstrahl-e-lorentz"), L_VORHERSAGE_I, erkl("fadenstrahl-e-kreisbahn"), L_FEHLER_KOLBEN],
    },
    {
      id: "faden-radius",
      titel: "Den Radius gezielt einstellen",
      lernziel: "Du legst den Kreis auf eine Marke, auf zwei Wegen über $U_B$ oder $I$, sagst vorher, wie der Radius von $U_B$ abhängt, und liest den Radius an einer Skala ab (gA, Übergang zu eA).",
      level: [L_MARKE_U, L_MARKE_I, L_VORHERSAGE_U, erkl("fadenstrahl-e-spannung"), L_ABLESEN],
    },
    {
      id: "faden-messen",
      titel: "Messen, auswerten und deuten",
      lernziel: "Du planst eine Untersuchung, misst Radien bei mehreren Spannungen, bestimmst daraus die spezifische Ladung und die Masse des Elektrons und deutest die Bahn bei schrägem Start (eA).",
      level: [L_FEHLER_HEIZUNG, L_WOVON, L_MESSREIHE, erkl("fadenstrahl-e-auswertung"), L_EM, L_MASSE, L_SCHRAUBE],
    },
  ],
};
