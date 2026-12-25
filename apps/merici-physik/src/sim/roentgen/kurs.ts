// Kurs „Röntgenstrahlung und Bragg-Reflexion“ (Jahrgang 13, erhöhtes Niveau). Leitfrage: Wie misst man Wellenlängen, die kleiner sind als ein Atom?
// Reine Daten, ohne Grafik. Kapitel: Kristall als Gitter, Bremsspektrum mit Grenzwellenlänge und h, charakteristische Linien mit unbekanntem Kristall.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";

const FEST = ["anode", "kristall", "U", "I", "tor", "protokoll"];
/** ein schon aufgenommenes Spektrum (Spannung, Anode, Kristall) */
const scan = (U: number, anode = 0, kristall = 0, tor = 3) => ({ sU: U, sI: 1e-3, sA: anode, sK: kristall, sT: tor, sB: 35 });

const L_SPEKTRUM: KursLevel = {
  id: "rx-1-spektrum",
  titel: "Vorhersage: der Kristall im Strahl",
  sim: "roentgen",
  lernziel: "Du beobachtest, dass ein Kristall Röntgenstrahlung nur bei bestimmten Winkeln stark zurückwirft (eA).",
  anknuepfung: "Für Wellen, die kleiner sind als ein Atom, gibt es kein Lineal und kein feines Gitter. Vielleicht hilft ein Kristall.",
  aufgabe: "Im Röntgengerät trifft ein Strahlenbündel auf einen Kristall. Das Zählrohr zählt, was zurückkommt. Kristall und Zählrohr drehen sich gemeinsam. Sag voraus, wie sich die Zählrate mit dem Winkel ändert. Nimm dann das Spektrum auf und begründe.",
  ablauf: {
    vermuten: "Im Röntgengerät trifft ein Strahlenbündel auf einen Kristall. Kristall und Zählrohr drehen sich gemeinsam. Das Zählrohr zählt, was zurückkommt.",
    tun: [
      { titel: "Aufnehmen", text: "Drücke „Spektrum aufnehmen“ und lass die Aufnahme mindestens bis $20^{\\circ}$ laufen.", regler: ["theta"], bild: "rx-spektrum" },
    ],
  },
  setup: { start: { theta: 2.5 }, gesperrt: [...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["rx-spektrum"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie ändert sich die Zählrate, während du Kristall und Zählrohr weiterdrehst?",
      optionen: ["Bei einigen Winkeln schnellt sie stark in die Höhe.", "Sie fällt ganz gleichmäßig, je weiter du drehst.", "Sie ist bei jedem Winkel ungefähr gleich groß."],
      richtig: 0,
    },
    versuch: [{ groesse: "scanBis", mindest: 20, beschreibung: "Nimm das Spektrum mindestens bis 20° auf", offen: "Nimm das Spektrum noch weiter auf, mindestens bis 20°." }],
    begruendung: {
      frage: "Du kennst Wellen am Gitter. Wie erklärst du die scharfen Spitzen?",
      optionen: [
        "Die zurückgeworfenen Wellen treffen nur bei passenden Winkeln im Takt ein.",
        "Die Atome im Kristall fangen bei diesen Winkeln weniger Strahlung ab.",
        "Die Röhre sendet bei diesen Winkeln stärker als bei allen anderen.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Gemessen werden scharfe, schmale Spitzen. Ein bloßes Abschirmen gäbe keine so scharfen Winkel.",
        "Die Röhre steht fest und weiß nichts von der Stellung des Kristalls: Nur Kristall und Zählrohr bewegen sich.",
      ],
    },
  },
  tipps: [
    "Schau dir die Kurve genau an: Ist sie überall gleich, oder gibt es Stellen, die herausragen?",
    "Denk an das Gitter: Helligkeit entsteht dort, wo Wellen aus vielen Öffnungen Berg auf Berg eintreffen.",
    "Der Kristall besteht aus vielen Schichten von Atomen. Jede wirft ein wenig zurück. Frage dich, wann alle Anteile im Takt sind.",
  ],
  musterloesung: { zustand: { sB: 35 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_BRAGG: ErklaerLevel = {
  art: "erklaeren",
  id: "rx-2-bragg",
  titel: "Netzebenen: ein Gitter aus Atomen",
  lernziel: "Du leitest die Bragg-Bedingung her (eA).",
  anknuepfung: "Du hast Spitzen gesehen. Nun klärst du, warum sie gerade bei diesen Winkeln liegen.",
  bloecke: [
    { typ: "text", text: "Ein Schulgitter hat Spalte im Abstand von Mikrometern. Die Wellen der Röntgenstrahlung sind über zehntausendmal kürzer. Am Gitter wäre die Ablenkung dafür viel zu klein." },
    { typ: "bild", bild: "roentgen-groessen", unterschrift: "Jeder Schritt auf der Achse ist das Zehnfache. 1 pm ist ein Billionstel Meter." },
    { typ: "text", text: "Im Kristall liegen Atome in parallelen Schichten, den **Netzebenen**, im Abstand $d$. Jede wirft einen kleinen Teil der Welle zurück. Den Winkel $\\theta$ misst man zur Ebene, nicht zum Lot wie in der Optik.\n\nDie untere Welle läuft weiter. Das Lot vom oberen Atom auf den unteren Strahl bildet ein rechtwinkliges Dreieck mit der Hypotenuse $d$. Am oberen Atom liegt darin wieder $\\theta$.\n\nDas Stück gegenüber ist $d \\cdot \\sin(\\theta)$ lang. Es kommt beim Hinweg und beim Rückweg vor: Der **Umweg** ist $2 \\cdot d \\cdot \\sin(\\theta)$." },
    { typ: "bild", bild: "roentgen-bragg" },
    { typ: "merke", text: "Bragg-Bedingung: Die Wellen von allen Netzebenen verstärken sich nur, wenn der Umweg ein ganzes Vielfaches der Wellenlänge $\\lambda$ ist: $2 \\cdot d \\cdot \\sin(\\theta) = n \\cdot \\lambda$ mit dem Netzebenenabstand $d$ und der Ordnung $n = 1, 2, 3$. Der Winkel $\\theta$ liegt zwischen Strahl und Netzebene, nicht zum Lot: Ein Strahl unter $80^\\circ$ zum Lot hat $\\theta = 10^\\circ$. Anders als ein Spiegel wirft der Kristall nur bei passenden Winkeln viel zurück." },
    { typ: "merke", text: "Drehkristallmethode, so nimmst du ein Röntgenspektrum auf: Der Kollimator formt ein schmales Bündel. Der Kristall dreht sich um $\\theta$, das Zählrohr mit $2\\theta$ mit, so steht es immer im zurückgeworfenen Strahl. Es zählt die Impulse je Winkel. Die Bragg-Bedingung rechnet jeden Winkel in eine Wellenlänge um." },
  ],
  fragen: [{
    frage: "Netzebenenabstand $d = 200\\,\\mathsf{pm}$, erste Spitze bei $\\theta = 10^\\circ$. Wie groß ist die Wellenlänge?",
    optionen: ["$69\\,\\mathsf{pm}$", "$35\\,\\mathsf{pm}$", "$394\\,\\mathsf{pm}$"],
    richtig: 0,
    erklaerung: "Setze $n = 1$ in die Bragg-Bedingung ein und vergiss die $2$ vor $d$ nicht. Achte auf den Sinus des Winkels, nicht den Winkel selbst. Prüfe auch, welchen Winkel du einsetzt: $\\theta$ liegt zwischen Strahl und Netzebene, nicht zum Lot.",
  }, {
    frage: "Im Lotdreieck ist $d$ die Hypotenuse, und am oberen Atom liegt $\\theta$. Warum ist das Stück des Umwegs $d \\cdot \\sin(\\theta)$ lang?",
    optionen: ["Es liegt dem Winkel $\\theta$ gegenüber.", "Es liegt am Winkel $\\theta$ an.", "Es ist die längste Seite im Dreieck."],
    richtig: 0,
    erklaerung: "Der Sinus ist Gegenkathete durch Hypotenuse. Die Ankathete gehört zum Kosinus, und die längste Seite ist die Hypotenuse $d$ selbst.",
  }],
};

const L_WELLENLAENGE: KursLevel = {
  id: "rx-3-wellenlaenge",
  titel: "Drehkristall: eine Wellenlänge messen",
  sim: "roentgen",
  lernziel: "Du bestimmst die Wellenlänge einer Linie aus ihren Winkeln in mehreren Ordnungen (eA).",
  anknuepfung: "Kennst du $d$, verrät dir der Winkel die Wellenlänge. Für Kochsalz ist $d$ bekannt.",
  aufgabe: "Im Gerät sitzt ein NaCl-Kristall mit $d = 282\\,\\mathsf{pm}$. Bestimme die Wellenlänge der **großen** Spitze. Nimm das Spektrum auf, setze die Marke mitten auf die große Spitze, wähle die Ordnung und übernimm den Messwert. Miss die Spitze in drei Ordnungen.",
  ablauf: {
    tun: [
      { titel: "Aufnehmen", text: "Drücke „Spektrum aufnehmen“ und lass die Aufnahme bis zum Ende laufen.", regler: ["theta", "tor"], bild: "rx-spektrum" },
      { titel: "Messen", text: "Setze die Marke mitten auf die große Spitze, wähle ihre Ordnung $n$ und drücke „Messwert übernehmen“. Miss sie so in drei Ordnungen.", regler: ["ordnung"], bild: "rx-spektrum" },
    ],
    auswerten: "Bestimme aus der Geraden die Wellenlänge $\\lambda$ der großen Spitze in pm. Für NaCl ist $d = 282\\,\\mathsf{pm}$.",
  },
  setup: { start: { kristall: 1, protokoll: 1, marke: 10 }, gesperrt: ["anode", "kristall", "U", "I", "protokoll"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["lambda"], ergebnisVerbergen: true },
  anzeigen: ["rx-spektrum"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: 71.07e-12, relTol: 0.02, einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 }, auswertung: "lambda", mindest: 3, fehlwerte: [
    { faktor: 2, meldung: "Dein Wert ist doppelt so groß. Multipliziere die Steigung nur einmal mit $2 \\cdot d$ und verdopple danach nicht noch einmal." },
    { wert: 63.09e-12, meldung: "Du hast die kleine Spitze gemessen. Gesucht ist die große, sie liegt rechts daneben." },
    { faktor: 0.5, meldung: "Hier fehlt ein Faktor $2$: Die Steigung ist $\\frac{\\lambda}{2 \\cdot d}$, nicht $\\frac{\\lambda}{d}$." },
  ] },
  fragen: { vorher: "Die große Spitze taucht mehrmals auf. Woran erkennst du die erste, zweite und dritte Ordnung?" },
  tipps: [
    "Die große Spitze ist die höchste. Sie kommt bei größeren Winkeln noch zweimal vor, jeweils kleiner. Vor jeder steht eine kleinere Spitze, die du nicht brauchst.",
    "Trage in der Auswertung $\\sin(\\theta)$ über $n$ auf. Aus $2 \\cdot d \\cdot \\sin(\\theta) = n \\cdot \\lambda$ folgt: Die Steigung ist $\\frac{\\lambda}{2 \\cdot d}$.",
    "Rechne $\\lambda = 2 \\cdot d \\cdot \\text{Steigung}$. Beispiel: Steigung $0{,}20$ und $d = 300\\,\\mathsf{pm}$ ergibt $\\lambda = 120\\,\\mathsf{pm}$.",
  ],
  verstaendnis: {
    frage: "Warum liegen die Spitzen der zweiten Ordnung bei größeren Winkeln?",
    optionen: ["Der Umweg muss jetzt zwei Wellenlängen lang sein.", "Die Strahlung hat dort die doppelte Wellenlänge.", "Die Netzebenen liegen dort doppelt so weit auseinander."],
    richtig: 0,
    erklaerung: "Die Ordnung $n$ zählt, wie viele Wellenlängen im Umweg stecken. Wellenlänge und Kristall bleiben dieselben.",
  },
  kriterien: "$\\lambda = 71\\,\\mathsf{pm}$ (Mo Kα). Häufige Fehlvorstellung: Ordnung als andere Wellenlänge oder als anderen Kristall deuten.",
  musterloesung: { messreihe: [[1, 7.25], [2, 14.6], [3, 22.2]].map(([ordnung, marke]) => ({ ordnung: ordnung!, marke: marke!, ...scan(35000, 0, 1) })) },
};

const L_SPANNUNG: KursLevel = {
  id: "rx-4-spannung",
  titel: "Vorhersage: mehr Spannung",
  sim: "roentgen",
  lernziel: "Du erkennst, dass die Röhrenspannung die kürzeste Wellenlänge festlegt, die Lage der Spitzen aber nicht (eA).",
  anknuepfung: "Neben den Spitzen gibt es einen breiten Untergrund, der bei kleinen Winkeln plötzlich beginnt. Was legt diesen Anfang fest?",
  aufgabe: "Das Spektrum bei $25\\,\\mathsf{kV}$ ist schon aufgenommen (LiF). Sag voraus, was sich bei $35\\,\\mathsf{kV}$ ändert. Stell dann die Spannung ein, nimm das Spektrum neu auf und vergleiche beide Kurven.",
  ablauf: {
    vermuten: "Das Spektrum bei $25\\,\\mathsf{kV}$ ist schon aufgenommen (LiF). Jetzt wird die Spannung auf $35\\,\\mathsf{kV}$ erhöht.",
    tun: [
      { titel: "Spannung", text: "Stelle die Röhrenspannung auf $35\\,\\mathsf{kV}$.", regler: ["U"], bild: "rx-spektrum", bis: [{ groesse: "U", wert: 35000, tol: 100, beschreibung: "Stelle die Spannung auf 35 kV" }] },
      { titel: "Aufnehmen", text: "Nimm das Spektrum neu auf, mindestens bis $20^{\\circ}$. Vergleiche beide Kurven.", regler: ["theta"], bild: "rx-spektrum" },
    ],
  },
  setup: { start: { U: 25000, ...scan(25000) }, gesperrt: ["anode", "kristall", "I", "tor", "protokoll"], schema: false, werkzeuge: [] },
  anzeigen: ["rx-spektrum"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du erhöhst die Spannung von $25\\,\\mathsf{kV}$ auf $35\\,\\mathsf{kV}$. Was passiert mit dem Anfang des Spektrums und mit den Spitzen?",
      optionen: [
        "Der Anfang rückt zu kleineren Winkeln, die Spitzen bleiben stehen.",
        "Der Anfang rückt zu kleineren Winkeln, die Spitzen rücken mit.",
        "Der Anfang bleibt stehen, die Spitzen rücken zu kleineren Winkeln.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "U", wert: 35000, tol: 100, beschreibung: "Stelle die Spannung auf 35 kV" },
      { groesse: "scanBis", mindest: 20, beschreibung: "Nimm das Spektrum mindestens bis 20° neu auf", offen: "Nimm jetzt das Spektrum mit der neuen Spannung auf, mindestens bis 20°." },
    ],
    begruendung: {
      frage: "Was sagt dir der Vergleich der beiden Kurven?",
      optionen: [
        "Die Spannung verschiebt die Grenze, die Winkel der Spitzen ändert sie nicht.",
        "Die Spannung ändert nur die Menge der Strahlung, nicht die Wellen.",
        "Die Spannung schiebt alle Wellenlängen um denselben Betrag.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Schau auf die linke Kante der beiden Kurven: Sie liegt nicht an derselben Stelle.",
        "Schau auf die Spitzen: Liegen sie in der neuen Kurve woanders?",
      ],
    },
  },
  tipps: [
    "Vergleiche zuerst den linken Rand: Bei welchem Winkel beginnt jede Kurve?",
    "Beschreibe getrennt, was mit dem Anfang passiert und was mit den Spitzen.",
    "Stell $35\\,\\mathsf{kV}$ ein, nimm neu auf und lege die Marke erst an den Anfang, dann auf eine Spitze beider Kurven.",
  ],
  verstaendnis: {
    frage: "Die Grenze liegt bei $35\\,\\mathsf{kV}$ bei kleineren Winkeln. Was bedeutet das für die Wellenlänge?",
    optionen: ["Die kürzeste Wellenlänge ist jetzt kleiner.", "Die kürzeste Wellenlänge ist jetzt größer.", "Die Wellenlänge ändert sich dabei nicht."],
    richtig: 0,
    erklaerung: "Nach Bragg gehört bei gleichem Kristall zu einem kleineren Winkel eine kleinere Wellenlänge. Die Spitzen werden bei mehr Spannung höher, bleiben aber am selben Winkel.",
  },
  musterloesung: { zustand: { U: 35000, sU: 35000, sB: 35 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_BREMSEN: ErklaerLevel = {
  art: "erklaeren",
  id: "rx-5-bremsen",
  titel: "Bremsstrahlung und ihre Grenze",
  lernziel: "Du erklärst das Bremsspektrum und seine Grenzwellenlänge als Energieübertragung von Elektronen auf Photonen (eA).",
  anknuepfung: "Die Spannung bestimmt, wo das Spektrum beginnt. Dazu schaust du in die Röhre.",
  bloecke: [
    { typ: "bild", bild: "roentgen-roehre", unterschrift: "Der Glühdraht setzt Elektronen frei, die Spannung $U$ beschleunigt sie." },
    { typ: "text", text: "Jedes Elektron gewinnt auf dem Weg zur Anode die Energie $e \\cdot U$. Dort wird es abgebremst und gibt Energie als **Photon** ab, mal wenig, mal viel. So entsteht ein breites Spektrum: die **Bremsstrahlung**." },
    { typ: "bild", bild: "roentgen-bremsen" },
    { typ: "formel", tex: "h \\cdot f_{max} = h \\cdot \\frac{c}{\\lambda_{g}} = e \\cdot U", text: "Mehr als seine ganze Energie kann ein Elektron nicht abgeben. $h$ ist das plancksche Wirkungsquantum, $f_{max}$ die höchste Frequenz, $\\lambda_{g}$ die kürzeste Wellenlänge." },
    { typ: "merke", text: "Die Grenzwellenlänge $\\lambda_{g} = \\frac{h \\cdot c}{e \\cdot U}$ entsteht, wenn ein Elektron seine ganze Energie in ein einziges Photon steckt ($h$ plancksches Wirkungsquantum, $c$ Lichtgeschwindigkeit, $e$ Elementarladung, $U$ Röhrenspannung). Das ist der Fotoeffekt rückwärts: Dort gibt ein Photon seine Energie an ein Elektron." },
  ],
  fragen: [{
    frage: "Du verdoppelst die Spannung. Was passiert mit der Grenzwellenlänge?",
    optionen: ["Sie halbiert sich.", "Sie verdoppelt sich.", "Sie bleibt gleich."],
    richtig: 0,
    erklaerung: "Die Grenzwellenlänge steht zur Spannung im Verhältnis $\\lambda_{g} \\sim \\frac{1}{U}$. Mehr Energie je Elektron erlaubt kürzere Wellen.",
  }, {
    frage: "Warum gibt es keine Strahlung mit noch kürzerer Wellenlänge?",
    optionen: ["Kein Elektron kann mehr als seine eigene Energie abgeben.", "Die Anode verschluckt alle kürzeren Wellen vor dem Austritt.", "Der Kristall wirft kürzere Wellen grundsätzlich nicht zurück."],
    richtig: 0,
    erklaerung: "Die Grenze hängt nur an der Energie der Elektronen. Anode und Kristall legen sie nicht fest.",
  }],
};

const L_H: KursLevel = {
  id: "rx-6-h",
  titel: "Messauftrag: h aus der Grenze",
  sim: "roentgen",
  messauftrag: true,
  lernziel: "Du bestimmst das plancksche Wirkungsquantum aus Grenzwellenlängen bei verschiedenen Spannungen (eA).",
  anknuepfung: "In der Grenzwellenlänge steckt $h$. Du kannst sie messen.",
  aufgabe: "Bestimme das plancksche Wirkungsquantum $h$ aus der Grenze des Spektrums bei mindestens vier Spannungen. Elementarladung $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$, Lichtgeschwindigkeit $c = 2{,}998 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$. $\\lambda_{g}$ rechnet die Auswertung mit $d$ deines Kristalls aus.",
  ablauf: {
    tun: [
      { titel: "Einrichten", text: "Wähle Anode, Kristall und Röhrenstrom für deine Messreihe.", regler: ["anode", "kristall", "I"], bild: "rx-spektrum" },
      { titel: "Messen", text: "Stelle eine Spannung ein, nimm das Spektrum auf, setze die Marke an die Grenze und drücke „Messwert übernehmen“. Miss vier Spannungen.", regler: ["U", "theta", "tor"], bild: "rx-spektrum" },
    ],
    auswerten: "Bestimme aus der Geraden $h$ in $10^{-34}\\,\\mathsf{Js}$. Es gilt $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$ und $c = 2{,}998 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$.",
  },
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Röhrenspannung", "den Röhrenstrom", "die Torzeit"],
      richtig: 0,
      erklaerung: "Du willst sehen, wie die Grenze von der Energie der Elektronen abhängt. Strom und Torzeit ändern nur, wie viele Impulse du zählst.",
    },
    {
      frage: "Welchen Winkel liest du im Spektrum ab?",
      optionen: ["den Winkel, ab dem die Zählrate steigt", "den Winkel der höchsten Spitze", "den Winkel mit der halben größten Zählrate"],
      richtig: 0,
      erklaerung: "Die Grenzwellenlänge ist die kürzeste, die vorkommt. Spitzen und Mittelwerte sagen darüber nichts.",
    },
    {
      frage: "Was trägst du auf, damit eine Gerade entsteht?",
      optionen: ["die Grenzwellenlänge über $\\frac{1}{U}$", "die Grenzwellenlänge über $U$", "die Zählrate über $U$"],
      richtig: 0,
      erklaerung: "Aus $\\lambda_{g} = \\frac{h \\cdot c}{e \\cdot U}$ siehst du, in welcher Form die Spannung vorkommt. Nur so ergibt sich eine Gerade durch den Ursprung.",
    },
  ],
  setup: { start: { U: 30000, protokoll: 3, marke: 8, fenster: 1 }, gesperrt: ["protokoll"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["h"], ergebnisVerbergen: true },
  anzeigen: ["rx-spektrum"],
  ziel: { typ: "ergebnis", groesse: "h", wert: 6.62607015e-34, relTol: 0.05, einheit: "J·s", anzeige: { einheit: "10⁻³⁴ Js", faktor: 1e34 }, auswertung: "h", mindest: 4 },
  fragen: { vorher: "Wie bekommst du aus der Steigung der Geraden die Konstante $h$?", nachher: "Würde eine längere Torzeit dein Ergebnis genauer machen? Warum?" },
  tipps: [
    "Nimm den Ausschnitt „Anfang“. Die Grenze ist die Stelle, an der die Kurve aus dem Untergrund aufsteigt. Verlängere den Anstieg in Gedanken bis zur Achse.",
    "Die Steigung deiner Geraden ist $\\frac{h \\cdot c}{e}$. Achte auf die Einheit $\\mathsf{pm \\cdot kV}$: Das sind $10^{-9}\\,\\mathsf{V \\cdot m}$.",
    "Rechne $h = \\frac{e}{c} \\cdot \\text{Steigung}$. Beispiel: Steigung $1000\\,\\mathsf{pm \\cdot kV} = 1{,}00 \\cdot 10^{-6}\\,\\mathsf{V \\cdot m}$ ergibt $h = 5{,}34 \\cdot 10^{-34}\\,\\mathsf{Js}$.",
  ],
  verstaendnis: {
    frage: "Was begrenzt die Genauigkeit deines $h$ am stärksten?",
    optionen: ["Die Grenze ist im verrauschten Anstieg nur ungefähr zu sehen.", "Die Elektronen tragen in der Röhre eine unbekannte Ladung.", "Die Lichtgeschwindigkeit ist nur auf eine Stelle genau bekannt."],
    richtig: 0,
    erklaerung: "$e$ und $c$ sind sehr genau bekannt. Unsicher ist, wo genau die Zählrate den Untergrund verlässt.",
  },
  kriterien: "$h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{Js}$. Die Auswertung liefert $\\frac{h \\cdot c}{e} \\approx 1240\\,\\mathsf{pm \\cdot kV}$. Fehlerquellen: Grenze ablesen, Untergrund, Zählstatistik.",
  musterloesung: { messreihe: [[20000, 8.85], [25000, 7.05], [30000, 5.9], [35000, 5.05]].map(([U, marke]) => ({ U: U!, marke: marke!, ...scan(U!) })) },
};

const L_ANODE: KursLevel = {
  id: "rx-7-anode",
  titel: "Vorhersage: eine andere Anode",
  sim: "roentgen",
  lernziel: "Du erkennst, dass die Lage der Spitzen vom Anodenmaterial abhängt, die Grenze aber nicht (eA).",
  anknuepfung: "Die Spitzen standen bei jeder Spannung an derselben Stelle. Woran hängen sie dann?",
  aufgabe: "Die Röhre hat bisher eine Molybdän-Anode (Spektrum ist aufgenommen, $35\\,\\mathsf{kV}$). Sag voraus, was bei einer Kupfer-Anode passiert. Wechsle dann die Anode, nimm neu auf und vergleiche.",
  ablauf: {
    vermuten: "Das Spektrum der Molybdän-Anode ist aufgenommen ($35\\,\\mathsf{kV}$). Jetzt kommt eine Kupfer-Anode in die Röhre, alles andere bleibt.",
    tun: [
      { titel: "Anode tauschen", text: "Wähle die Kupfer-Anode.", regler: ["anode"], bild: "rx-spektrum", bis: [{ groesse: "anode", wert: 1, tol: 0.1, beschreibung: "Wähle die Kupfer-Anode" }] },
      { titel: "Aufnehmen", text: "Nimm das Spektrum neu auf, mindestens bis $25^{\\circ}$. Vergleiche beide Kurven.", regler: ["theta"], bild: "rx-spektrum" },
    ],
  },
  setup: { start: { ...scan(35000) }, gesperrt: ["kristall", "U", "I", "tor", "protokoll"], schema: false, werkzeuge: [] },
  anzeigen: ["rx-spektrum"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du ersetzt Molybdän durch Kupfer, alles andere bleibt. Was passiert?",
      optionen: [
        "Die Spitzen liegen woanders, der Anfang bleibt, wo er war.",
        "Die Spitzen und der Anfang rücken zu neuen Winkeln.",
        "Nur die Höhen ändern sich, alle Winkel bleiben gleich.",
      ],
      richtig: 0,
    },
    versuch: [
      { groesse: "anode", wert: 1, tol: 0.1, beschreibung: "Wähle die Kupfer-Anode" },
      { groesse: "scanBis", mindest: 25, beschreibung: "Nimm das Spektrum mindestens bis 25° neu auf", offen: "Nimm jetzt das Spektrum der Kupfer-Anode auf, mindestens bis 25°." },
    ],
    begruendung: {
      frage: "Wie passt das zu dem, was du über die Grenze weißt?",
      optionen: [
        "Die Grenze hängt nur von der Spannung ab, die Spitzen vom Stoff.",
        "Der neue Stoff lenkt alle Strahlen im Kristall anders ab als vorher.",
        "Im Kupfer werden die Elektronen weniger stark beschleunigt.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Kristall und Zählrohr sind unverändert. An der Ablenkung durch den Kristall ändert die Anode nichts.",
        "Die Beschleunigung geschieht durch die Spannung, und die ist gleich geblieben.",
      ],
    },
  },
  tipps: [
    "Vergleiche den linken Anfang beider Kurven, dann die Spitzen.",
    "Die Spannung ist gleich geblieben. Was folgt daraus für die kürzeste Wellenlänge?",
    "Wechsle auf Kupfer und nimm neu auf. Die alte Kurve bleibt gestrichelt stehen.",
  ],
  verstaendnis: {
    frage: "Zwei Spektren beginnen beim selben Winkel, ihre Spitzen nicht. Was haben die Röhren gleich?",
    optionen: ["die Spannung", "das Anodenmaterial", "beides"],
    richtig: 0,
    erklaerung: "Der Anfang verrät die Energie der Elektronen, die Spitzen das Material der Anode.",
  },
  kriterien: "Greift die Fehlvorstellung auf, die Spitzen seien Teil der Bremsstrahlung und wanderten mit der Spannung oder hingen am Kristall.",
  musterloesung: { zustand: { anode: 1, sA: 1, sB: 35 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_LINIEN: ErklaerLevel = {
  art: "erklaeren",
  id: "rx-8-linien",
  titel: "Linien: Fingerabdruck der Atome",
  lernziel: "Du erklärst die charakteristischen Linien mit Energieniveaus im Atom (eA).",
  anknuepfung: "Die Spitzen verraten das Material. Die Erklärung steckt im Atom.",
  bloecke: [
    { typ: "text", text: "Ein schnelles Elektron kann ein Elektron aus der innersten Schale eines Atoms herausschlagen, der **K-Schale**. Ein Elektron aus einer höheren Schale fällt in das Loch und gibt die Energiedifferenz als Photon ab." },
    { typ: "bild", bild: "roentgen-niveaus" },
    { typ: "text", text: "Ein Sprung von L nach K gibt die Linie **Kα** (die große Spitze), von M nach K die Linie **Kβ** (die kleine). Jedes Element hat eigene Niveaus, darum heißen die Linien **charakteristisch**. Das ist wie bei den Linienspektren der Gase, nur mit viel größeren Energien." },
    { typ: "text", text: "Für den Sprung von L nach K passt eine Formel wie beim Wasserstoff, wenn man mit $Z - 1$ rechnet. Das zurückgebliebene K-Elektron schirmt etwa eine Kernladung ab. Die einzelnen Niveaus im Bild sind gemessen und folgen dieser Näherung nicht genau." },
    { typ: "formel", tex: "E_{K\\alpha} \\approx 13{,}6\\,\\mathsf{eV} \\cdot (Z - 1)^{2} \\cdot \\left(\\frac{1}{1^{2}} - \\frac{1}{2^{2}}\\right) = 10{,}2\\,\\mathsf{eV} \\cdot (Z - 1)^{2}", text: "Gesetz von Moseley mit der Kernladungszahl $Z$. Für Molybdän liefert es $17{,}1\\,\\mathsf{keV}$, das Niveaubild zeigt $17{,}4\\,\\mathsf{keV}$. Die Wellenlänge ist $\\lambda = \\frac{h \\cdot c}{E}$ mit $h \\cdot c = 1240\\,\\mathsf{eV \\cdot nm}$." },
    { typ: "merke", text: "Charakteristische Linien entstehen, wenn Elektronen in ein Loch der inneren Schale fallen. Ihre Energie ist die Differenz zweier Niveaus und hängt nur vom Element ab: $E_{K\\alpha} \\approx 10{,}2\\,\\mathsf{eV} \\cdot (Z - 1)^{2}$ mit der Kernladungszahl $Z$. Dabei ist $10{,}2 = 13{,}6 \\cdot \\frac{3}{4}$, und die $1$ steht für die Abschirmung durch das zweite K-Elektron. Ohne genug Spannung fehlen die Linien." },
  ],
  fragen: [{
    frage: "Warum hat die kleine Spitze (Kβ) die kürzere Wellenlänge?",
    optionen: ["Beim Sprung von M nach K wird mehr Energie frei.", "Beim Sprung von M nach K fliegt das Elektron schneller weg.", "Die M-Schale liegt näher am Kern als die L-Schale."],
    richtig: 0,
    erklaerung: "Größere Energiedifferenz heißt höhere Frequenz und kürzere Wellenlänge. Die M-Schale liegt weiter außen.",
  }, {
    frage: "Die K-Schale von Molybdän zu treffen kostet $20\\,\\mathsf{keV}$. Die Röhre läuft mit $15\\,\\mathsf{kV}$. Was siehst du?",
    optionen: ["keine Linien, nur Bremsstrahlung", "schwächere Linien an derselben Stelle", "Linien bei größeren Wellenlängen"],
    richtig: 0,
    erklaerung: "Ein Elektron bringt nur $15\\,\\mathsf{keV}$ mit. Ohne Loch in der K-Schale gibt es keinen Sprung dorthin.",
  }],
};

const L_MOSELEY: KursLevel = {
  id: "rx-9-moseley",
  titel: "Vorausberechnen: die Kupferlinie",
  sim: "roentgen",
  lernziel: "Du berechnest mit Moseley und Bragg, wo die Kα-Linie von Kupfer liegt, und prüfst es (eA).",
  anknuepfung: "Wenn die Niveaus die Linien festlegen, kannst du eine Spitze vorhersagen, bevor du sie siehst.",
  aufgabe: "Die Röhre hat eine Kupfer-Anode, im Gerät sitzt NaCl ($d = 282\\,\\mathsf{pm}$). Rechne für die Kα-Linie von Kupfer ($Z = 29$) in erster Ordnung den Winkel $\\theta$ aus. Lege dich fest, prüfe dann am Zählrohr und begründe. Es gilt:\n\n$E \\approx 10{,}2\\,\\mathsf{eV} \\cdot (Z - 1)^{2}$ und $h \\cdot c = 1240\\,\\mathsf{eV \\cdot nm}$",
  ablauf: {
    vermuten: "Kupfer-Anode ($Z = 29$), NaCl ($d = 282\\,\\mathsf{pm}$). Rechne den Winkel der K$\\alpha$-Linie, 1. Ordnung. $E \\approx 10{,}2\\,\\mathsf{eV} \\cdot (Z-1)^{2}$, $h \\cdot c = 1240\\,\\mathsf{eV \\cdot nm}$.",
    tun: [
      { titel: "Zählrohr", text: "Stelle den Winkel auf deinen berechneten Wert für die K$\\alpha$-Linie und prüfe in der Nähe am Zählrohr, ob du sie triffst.", regler: ["theta"], bild: "rx-zaehler" },
    ],
  },
  setup: { start: { theta: 2.5, anode: 1, kristall: 1, ohneScan: 1 }, gesperrt: ["anode", "kristall", "U", "I", "tor", "protokoll", "ohneScan"], schema: false, werkzeuge: [] },
  anzeigen: ["rx-zaehler"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Unter welchem Kristallwinkel erwartest du die Linie?",
      optionen: ["bei etwa $16{,}0^\\circ$", "bei etwa $14{,}8^\\circ$", "bei etwa $33{,}4^\\circ$"],
      richtig: 0,
    },
    versuch: [
      { groesse: "theta", wert: 15.9, tol: 0.35, beschreibung: "Das Zählrohr steht auf der Kα-Linie", offen: "Das Zählrohr steht noch nicht auf der gesuchten Linie. Eine Spitze allein genügt nicht: Es gibt auch eine kleinere Linie und höhere Ordnungen. Gesucht ist die große Linie in erster Ordnung, sie ist die höchste von allen." },
    ],
    begruendung: {
      frage: "Welcher Rechenweg führt zu der Stelle, die du am Zählrohr gefunden hast?",
      optionen: [
        "Energie mit $Z - 1$, daraus $\\lambda = \\frac{h \\cdot c}{E}$, dann $\\sin(\\theta) = \\frac{\\lambda}{2 \\cdot d}$.",
        "Energie mit $Z$, daraus $\\lambda = \\frac{h \\cdot c}{E}$, dann $\\sin(\\theta) = \\frac{\\lambda}{2 \\cdot d}$.",
        "Energie mit $Z - 1$, daraus $\\lambda = \\frac{h \\cdot c}{E}$, dann $\\sin(\\theta) = \\frac{\\lambda}{d}$.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Denk an das Elektron, das in der K-Schale zurückbleibt: Spürt das springende Elektron die ganze Kernladung?",
        "Schau auf den Umweg: Wie oft kommt das Stück $d \\cdot \\sin(\\theta)$ darin vor?",
      ],
    },
  },
  fragen: { vorher: "Welche Größen brauchst du nacheinander: Energie, Wellenlänge, Winkel?" },
  tipps: [
    "Der Weg führt in drei Schritten zum Ziel: zuerst die Energie der Linie, dann ihre Wellenlänge, dann den Winkel.",
    "Energie mit Moseley, Wellenlänge mit $\\lambda = \\frac{h \\cdot c}{E}$, Winkel mit der Bragg-Bedingung. Achte auf $1\\,\\mathsf{nm} = 1000\\,\\mathsf{pm}$.",
    "Für Kupfer ist $Z - 1 = 28$, also $E = 10{,}2\\,\\mathsf{eV} \\cdot 28^{2}$. Rechne weiter bis $\\sin(\\theta) = \\frac{\\lambda}{2 \\cdot d}$. Vergleiche am Zählrohr deine Spitze mit anderen: Die gesuchte ist die höchste.",
  ],
  verstaendnis: {
    frage: "Warum steht in der Formel $Z - 1$ statt $Z$?",
    optionen: ["Das zweite Elektron der K-Schale schirmt eine Ladung ab.", "Ein Proton im Kern zählt beim Sprung gar nicht mit.", "Die Formel rundet die Kernladung immer nach unten."],
    richtig: 0,
    erklaerung: "In der K-Schale sitzt nach dem Herausschlagen noch ein Elektron. Es schwächt die Anziehung des Kerns etwa um eine Ladung.",
  },
  kriterien: "$E = 8{,}0\\,\\mathsf{keV}$, $\\lambda = 155\\,\\mathsf{pm}$, $\\theta \\approx 16{,}0^\\circ$ an NaCl (tabelliert $154\\,\\mathsf{pm}$, $15{,}9^\\circ$). Typische Fehler: $Z$ statt $Z - 1$, Faktor $2$ in der Bragg-Bedingung vergessen.",
  musterloesung: { zustand: { anode: 1, theta: 15.9 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_ZAEHLEN: ErklaerLevel = {
  art: "erklaeren",
  id: "rx-10-zaehlen",
  titel: "Zählen ist Zufall",
  lernziel: "Du schätzt ab, wie stark Zählraten streuen (eA).",
  anknuepfung: "An der Grenze gehen wenige Impulse fast im Rauschen unter. Am selben Winkel zählst du jedes Mal etwas anderes: Wie stark streut das?",
  bloecke: [
    { typ: "text", text: "Photonen treffen zufällig ein, wie Regentropfen auf ein Fenster. Selbst bei gleicher Einstellung zählst du jedes Mal etwas anderes." },
    { typ: "bild", bild: "roentgen-zaehlen", unterschrift: "Bei längerer Torzeit zählst du mehr Impulse, und sie liegen dichter beisammen (in Prozent)." },
    { typ: "formel", tex: "\\Delta N \\approx \\sqrt{N}", text: "Die Streuung einer Zählung $N$ ist ungefähr die Wurzel aus $N$." },
    { typ: "merke", text: "Zählergebnisse streuen um etwa $\\sqrt{N}$. Relativ sind das $\\frac{1}{\\sqrt{N}}$: Mehr Impulse durch längere Torzeit oder mehr Strom machen Spitzen und Grenze besser erkennbar." },
  ],
  fragen: [{
    frage: "Du zählst $400$ Impulse. Wie groß ist die Streuung etwa?",
    optionen: ["$20$ Impulse", "$2$ Impulse", "$200$ Impulse"],
    richtig: 0,
    erklaerung: "Die Streuung ist die Wurzel aus der gezählten Zahl.",
  }, {
    frage: "Du willst die relative Streuung halbieren. Was tust du?",
    optionen: ["viermal so lange zählen", "doppelt so lange zählen", "halb so lange zählen"],
    richtig: 0,
    erklaerung: "Die relative Streuung sinkt mit der Wurzel aus der Zahl der Impulse.",
  }],
};

const L_KRISTALL: KursLevel = {
  id: "rx-11-kristall",
  titel: "Messauftrag: der unbekannte Kristall",
  sim: "roentgen",
  messauftrag: true,
  lernziel: "Du bestimmst den Netzebenenabstand eines unbekannten Kristalls aus bekannten Linien (eA).",
  anknuepfung: "Bisher war der Kristall bekannt. Jetzt drehst du die Frage um: Die Linien sind der Maßstab.",
  aufgabe: "Im Gerät sitzt „Kristall X“. Bestimme seinen Netzebenenabstand $d$. Wähle zu jeder Spitze, ob sie groß oder klein ist, und ihre Ordnung. Miss mindestens vier verschiedene Spitzen. Die bekannten Wellenlängen stehen in den Gerätedaten.",
  ablauf: {
    tun: [
      { titel: "Einrichten", text: "Wähle Anode, Spannung und Röhrenstrom für deine Messung.", regler: ["anode", "U", "I"], bild: "rx-spektrum" },
      { titel: "Aufnehmen", text: "Drücke „Spektrum aufnehmen“ und lass die Aufnahme bis zum Ende laufen.", regler: ["theta", "tor"], bild: "rx-spektrum" },
      { titel: "Messen", text: "Marke auf eine Spitze setzen, groß oder klein und Ordnung wählen, dann „Messwert übernehmen“. Miss vier verschiedene Spitzen.", regler: ["linie", "ordnung"], bild: "rx-spektrum" },
    ],
    auswerten: "Bestimme aus der Geraden den Netzebenenabstand $d$ von Kristall X in pm.",
  },
  messplan: [
    {
      frage: "Welche Wellenlängen nimmst du als Maßstab?",
      optionen: ["die Linien der Anode", "die Grenze bei der höchsten Spannung", "die breite Bremsstrahlung"],
      richtig: 0,
      erklaerung: "Du brauchst Wellenlängen, die du genau kennst. Grenze und Bremsstrahlung sind breit oder unscharf.",
    },
    {
      frage: "Was trägst du auf, damit eine Gerade entsteht?",
      optionen: ["$n \\cdot \\lambda$ über $\\sin(\\theta)$", "$\\theta$ über $n$", "die Zählrate über $\\theta$"],
      richtig: 0,
      erklaerung: "In der Bragg-Bedingung steht $\\sin(\\theta)$, nicht $\\theta$. Die Zählrate hat mit $d$ nichts zu tun.",
    },
    {
      frage: "Wie machst du dein $d$ genauer?",
      optionen: ["Spitzen auch in höheren Ordnungen messen", "nur die niedrigste Spitze mehrfach ablesen", "den Röhrenstrom ganz klein stellen"],
      richtig: 0,
      erklaerung: "Bei größeren Winkeln macht derselbe Ablesefehler weniger aus. Weniger Strom heißt nur mehr Rauschen.",
    },
  ],
  setup: { start: { kristall: 2, protokoll: 2, marke: 10 }, gesperrt: ["kristall", "protokoll"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["d"], ergebnisVerbergen: true },
  anzeigen: ["rx-spektrum"],
  ziel: { typ: "ergebnis", groesse: "d", wert: 314.6e-12, relTol: 0.015, einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 }, auswertung: "d", mindest: 4, fehlwerte: [
    { faktor: 2, meldung: "Die Steigung von $n \\cdot \\lambda$ über $\\sin(\\theta)$ ist $2 \\cdot d$. Du musst sie noch halbieren." },
  ] },
  fragen: { vorher: "Wie erkennst du, ob eine Spitze zur großen oder kleinen Linie und zu welcher Ordnung gehört?", nachher: "Vergleiche mit Tabellenwerten: LiF $201\\,\\mathsf{pm}$, NaCl $282\\,\\mathsf{pm}$, KCl $315\\,\\mathsf{pm}$, KBr $329\\,\\mathsf{pm}$." },
  tipps: [
    "Die Spitzen kommen paarweise: links die kleine, rechts die große. Das erste Paar ist die erste Ordnung, das nächste die zweite.",
    "Trage $n \\cdot \\lambda$ über $\\sin(\\theta)$ auf. Liegt ein Punkt weit von der Geraden, stimmt wohl Linie oder Ordnung nicht.",
    "Die Steigung ist $2 \\cdot d$. Beispiel: Steigung $420\\,\\mathsf{pm}$ ergibt $d = 210\\,\\mathsf{pm}$.",
  ],
  verstaendnis: {
    frage: "Ein Punkt liegt weit von der Geraden. Was ist die wahrscheinlichste Ursache?",
    optionen: ["Linie oder Ordnung sind falsch zugeordnet.", "Der Netzebenenabstand hat sich beim Messen geändert.", "Die Röhre hat plötzlich die Wellenlänge gewechselt."],
    richtig: 0,
    erklaerung: "Kristall und Anode bleiben gleich. Ein Sprung entsteht durch ein falsches $n$ oder $\\lambda$.",
  },
  kriterien: "KCl, $d = 314{,}6\\,\\mathsf{pm}$. Unsicherheit: Ablesen der Spitzenmitte, Zählstatistik, Zuordnung von $n$ und Linie.",
  musterloesung: { messreihe: [[1, 0, 6.5], [1, 1, 5.75], [2, 0, 13.05], [2, 1, 11.55]].map(([ordnung, linie, marke]) => ({ ordnung: ordnung!, linie: linie!, marke: marke!, ...scan(35000, 0, 2) })) },
};

export const ROENTGEN_LEVEL: KursLevel[] = [L_SPEKTRUM, L_WELLENLAENGE, L_SPANNUNG, L_H, L_ANODE, L_MOSELEY, L_KRISTALL];

export const KURS: KursDef = {
  beschreibung: "Schul-Röntgengerät mit Drehkristall und Zählrohr: Spektrum aufnehmen, plancksches Wirkungsquantum und Netzebenenabstand messen.",
  leitfrage: "Wie misst man Wellenlängen, die kleiner sind als ein Atom?",
  antwort: "Ein Kristall ist ein natürliches Gitter: Seine Netzebenen liegen nur wenige hundert Pikometer auseinander. Er verstärkt eine Welle nur bei $2 \\cdot d \\cdot \\sin(\\theta) = n \\cdot \\lambda$, so wird aus einem Winkel eine Wellenlänge. Mit bekanntem Kristall misst man die Wellenlängen der Röntgenstrahlung: die Linien der Anode und die Grenze, aus der $h$ folgt. Umgekehrt vermisst man mit bekannten Linien Kristalle.",
  kapitel: [
    {
      id: "rx-k1-kristall", titel: "Ein Kristall als Gitter", niveau: "eA",
      lernziel: "Du erklärst die Drehkristallmethode mit der Bragg-Bedingung.",
      frage: "Wie wird aus einem Winkel eine Wellenlänge?",
      fazit: "Ein Kristall verstärkt nur bei Winkeln nach Bragg. Offen ist, woher die Strahlung kommt und warum ihr Spektrum so aussieht.",
      level: [L_SPEKTRUM, E_BRAGG, L_WELLENLAENGE],
    },
    {
      id: "rx-k2-bremsen", titel: "Die kurzwellige Grenze", niveau: "eA",
      lernziel: "Du erklärst die Grenzwellenlänge und bestimmst daraus das plancksche Wirkungsquantum.",
      frage: "Wie kurz kann die Welle einer Röntgenröhre werden, und woran liegt das?",
      fazit: "Die Grenze kommt aus der Energie der Elektronen und liefert $h$. Offen ist, warum die Spitzen bei jeder Spannung gleich liegen.",
      level: [L_SPANNUNG, E_BREMSEN, E_ZAEHLEN, L_H],
    },
    {
      id: "rx-k3-linien", titel: "Linien aus dem Atom", niveau: "eA",
      lernziel: "Du erklärst charakteristische Linien mit Energieniveaus und bestimmst mit ihnen den Netzebenenabstand eines unbekannten Kristalls.",
      frage: "Warum stehen die Spitzen immer an derselben Stelle, und wozu taugt das?",
      fazit: "Die Spitzen sind Sprünge zwischen inneren Schalen und hängen nur am Element. Als bekannter Maßstab messen sie Abstände von Netzebenen: So hat man den Bau von Salzen und großen Molekülen wie der DNA entschlüsselt.",
      level: [L_ANODE, E_LINIEN, L_MOSELEY, L_KRISTALL],
    },
  ],
};
