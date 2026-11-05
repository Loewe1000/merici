// Kurs „Elektronen im Magnetfeld“ am Fadenstrahlrohr (Plan, Abschnitt S1, Kurs „e/m bestimmen“): drei Kapitel, vierzehn Level.
//   1 Strahl und Kreisbahn (gA): Strahl sichtbar machen, Kreisbahn erzeugen, Vorhersage Spulenstrom, Fehlersuche Kolben gedreht (alle Aufbauregler frei)
//   2 Den Radius einstellen (gA, Übergang zu eA): Marke über U_B oder I (beide frei), Marke über I, Vorhersage U_B verdoppeln, Ablesen üben (Skala, Lupe)
//   3 Messen und auswerten (eA): Fehlersuche Heizung aus (alles frei), Wovon hängt r ab (Plan), Messreihe als Kontrollreihe, e/m aus der Steigung, Masse des Elektrons, Schräg zum Feld starten
// Messen heißt hier ablesen: In den Leveln mit Zustand `ablesen` (1 mit Hilfslinie, 2 ohne) liest das Kind den Durchmesser an der Skala, rechnet r = d : 2 und trägt r ein.
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten), meist eine Verständnisfrage und eine Musterlösung, die der Selbsttest gegen das Ziel prüft.
// Statuszeile und Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { KursDef, KursLevel } from "../kern/kurs";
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

/** Der Kurs „Elektronen im Magnetfeld“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Wie bewegen sich Elektronen im Magnetfeld? Du erzeugst einen Strahl, lenkst ihn auf eine Kreisbahn, sagst Änderungen voraus, suchst Fehler, liest Radien an einer Skala ab und bestimmst zuletzt die spezifische Ladung und die Masse des Elektrons.",
  kapitel: [
    {
      id: "faden-kreisbahn",
      titel: "Strahl und Kreisbahn",
      lernziel: "Du erzeugst einen Elektronenstrahl, lenkst ihn mit einem Magnetfeld auf eine Kreisbahn und erklärst, wovon die Ablenkung abhängt (gA).",
      level: [L_SICHTBAR, L_KREIS, L_VORHERSAGE_I, L_FEHLER_KOLBEN],
    },
    {
      id: "faden-radius",
      titel: "Den Radius gezielt einstellen",
      lernziel: "Du legst den Kreis auf eine Marke, auf zwei Wegen über $U_B$ oder $I$, sagst vorher, wie der Radius von $U_B$ abhängt, und liest den Radius an einer Skala ab (gA, Übergang zu eA).",
      level: [L_MARKE_U, L_MARKE_I, L_VORHERSAGE_U, L_ABLESEN],
    },
    {
      id: "faden-messen",
      titel: "Messen, auswerten und deuten",
      lernziel: "Du planst eine Untersuchung, misst Radien bei mehreren Spannungen, bestimmst daraus die spezifische Ladung und die Masse des Elektrons und deutest die Bahn bei schrägem Start (eA).",
      level: [L_FEHLER_HEIZUNG, L_WOVON, L_MESSREIHE, L_EM, L_MASSE, L_SCHRAUBE],
    },
  ],
};
