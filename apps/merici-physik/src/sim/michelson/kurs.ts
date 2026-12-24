// Kurs „Michelson-Interferometer“ (Jahrgang 12). Leitfrage: Wie misst man eine Strecke, die kleiner ist als ein Tausendstel Millimeter?
// Reine Daten, ohne Grafik. Kapitel 1 bis 3 für alle, Kapitel 4 (eA): Lichtwellenlänge, Brechzahl von Luft und Ausblick Gravitationswellen.
import type { KursDef, KursLevel, ErklaerLevel } from "../kern/kurs";

const FEST = ["versuch", "laser", "ablesen", "lauf"];

const L_VERSCHIEBEN: KursLevel = {
  id: "mi-1-verschieben",
  titel: "Vorhersage: ein Spiegel wandert",
  sim: "michelson",
  lernziel: "Du beobachtest, dass die Mitte abwechselnd hell und dunkel wird, wenn ein Spiegel verschoben wird (gA).",
  anknuepfung: "Ein Tausendstel Millimeter siehst du mit keinem Lineal. Vielleicht kann Licht so kleine Schritte sichtbar machen.",
  aufgabe: "Ein Laserstrahl wird geteilt, läuft zu zwei Spiegeln und trifft sich auf dem Schirm wieder. Dort siehst du Ringe. Sag voraus, was in der Mitte passiert, wenn Spiegel 2 langsam wandert. Lass dann den Motor die Schraube drehen und begründe.",
  ablauf: {
    vermuten: "Ein Laserstrahl wird geteilt, läuft zu zwei Spiegeln und trifft sich auf dem Schirm wieder. Dort siehst du Ringe. Spiegel 2 wandert gleich langsam.",
    tun: [
      { titel: "Drehen", text: "Tippe „Schraube langsam drehen“ und lass sie mindestens $10\\,\\mathsf{µm}$ laufen. Beobachte die Mitte des Schirms.", regler: ["x"], bild: "mi-schirm" },
    ],
  },
  setup: { start: { versuch: 0, laser: 1, x: 0 }, gesperrt: [...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["mi-schirm"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert in der Mitte, während Spiegel 2 wandert?",
      optionen: [
        "Sie wird abwechselnd hell und dunkel.",
        "Sie bleibt hell, das Bild rutscht zur Seite.",
        "Sie wird gleichmäßig immer dunkler.",
      ],
      richtig: 0,
    },
    versuch: [{ groesse: "x", mindest: 10, beschreibung: "Drehe die Schraube um mindestens 10 µm" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der verschobene Spiegel lenkt den Strahl ab, sodass er die Mitte verfehlt.",
        "Je nach Weglänge treffen die Teile gleich oder entgegengesetzt schwingend ein.",
        "Auf dem längeren Weg verliert das Licht Kraft und gewinnt sie wieder zurück.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Dann würde das ganze Ringbild wandern. Sieh nach, ob die Mitte der Ringe an ihrem Platz bleibt.",
        null,
        "Licht wird auf ein paar Mikrometern mehr Weg nicht schwächer, und es könnte sich auch nicht erholen.",
      ],
      erklaerung: "Die Ringe bleiben um dieselbe Mitte, nur ihre Helligkeit wechselt. Verschoben wird allein die Länge eines Wegs.",
    },
  },
  tipps: [
    "Schau nur auf die Mitte des Schirms zwischen den vier weißen Strichen.",
    "Zwei Teile des Lichts kommen auf verschiedenen Wegen an. Der Spiegel ändert die Länge eines dieser Wege.",
    "Lass den Motor laufen und beobachte mindestens drei Wechsel. Überlege, was zwei Wellen tun, wenn Berg auf Tal trifft.",
  ],
  verstaendnis: {
    frage: "Du deckst Spiegel 1 ab und drehst an der Schraube. Was siehst du auf dem Schirm?",
    optionen: ["Weiter den Wechsel von hell und dunkel, nur schwächer.", "Gleichbleibendes Licht ohne jeden Wechsel der Helligkeit.", "Nur noch Dunkelheit, denn ohne Spiegel 1 fehlt das Licht."],
    richtig: 1,
    erklaerung: "Zum Wechsel braucht es zwei Wellen, die sich überlagern. Eine allein kann sich nicht selbst auslöschen.",
  },
  kriterien: "Fehlvorstellung „Licht und Licht gibt immer mehr Helligkeit“ sowie „der Spiegel lenkt den Strahl ab“.",
  musterloesung: { zustand: { x: 12 }, vorhersage: { wahl: 0, begruendung: 1 } },
};

const E_WEGE: ErklaerLevel = {
  art: "erklaeren",
  id: "mi-2-wege",
  titel: "Zwei Wege und ihr Unterschied",
  lernziel: "Du beschreibst den Aufbau des Michelson-Interferometers und erklärst, warum sich der Wegunterschied um das Doppelte des Spiegelwegs ändert (gA).",
  anknuepfung: "Hell und dunkel wechseln, wenn ein Weg länger wird. Um wie viel länger wird er eigentlich?",
  bloecke: [
    { typ: "text", text: "Der **Strahlteiler** lässt die Hälfte des Lichts durch und spiegelt die andere Hälfte. So entstehen zwei Wege, die **Arme** heißen. Nach der Rückkehr laufen beide Teile gemeinsam zum Schirm." },
    { typ: "bild", bild: "michelson-strahlengang", unterschrift: "Verschiebe Spiegel 2 und vergleiche die beiden Wege." },
    { typ: "text", text: "Jeder Teil läuft **hin und zurück**. Rückt ein Spiegel um $x$ nach außen, ist der Hinweg länger und der Rückweg auch." },
    { typ: "formel", tex: "\\Delta s = 2 \\cdot x", text: "$\\Delta s$ ist der Wegunterschied der beiden Teile, auch Gangunterschied genannt. Sind beide Wege am Start gleich lang, ist er nach dem Verschieben so groß. $x$ ist der Weg des Spiegels." },
    { typ: "text", text: "Beide Teile kommen aus **einer** Quelle und schwingen deshalb in festem Takt. Man sagt: Sie sind **kohärent**. Nur dann bleibt das Muster aus hell und dunkel stehen." },
    { typ: "merke", text: "Beim Michelson-Interferometer teilt ein Strahlteiler das Licht in zwei Arme mit je einem Spiegel. Verschiebt man einen Spiegel um die Strecke $x$, ändert sich der Wegunterschied $\\Delta s$ der beiden Teile um $2 \\cdot x$. Ein bleibendes Muster gibt es nur mit kohärentem Licht, also Teilen mit festem Takt." },
  ],
  fragen: [{
    frage: "Ein Spiegel rückt um $0{,}1\\,\\mathsf{mm}$ nach außen. Um wie viel ändert sich der Wegunterschied?",
    optionen: ["um $0{,}2\\,\\mathsf{mm}$", "um $0{,}1\\,\\mathsf{mm}$", "um $0{,}05\\,\\mathsf{mm}$"],
    richtig: 0,
    erklaerung: "Zähle den Hinweg zum Spiegel und den Rückweg einzeln.",
  }, {
    frage: "Warum stammen beide Teile aus demselben Laser?",
    optionen: ["Nur dann schwingen sie dauerhaft in festem Takt.", "Nur dann sind beide Teile genau gleich hell.", "Nur dann kommen beide gleichzeitig am Schirm an."],
    richtig: 0,
    erklaerung: "Zwei getrennte Laser ändern ihren Takt gegeneinander ständig. Dann wechselt hell und dunkel so schnell, dass du es nicht siehst.",
  }],
};

const E_ZEIGER: ErklaerLevel = {
  art: "erklaeren",
  id: "mi-3-zeiger",
  titel: "Wann ist es hell? Zeiger addieren",
  lernziel: "Du erklärst mit Zeigern, bei welchem Wegunterschied die Mitte hell oder dunkel ist (gA).",
  anknuepfung: "Den Wegunterschied kennst du. Aber welcher Unterschied macht hell, welcher dunkel?",
  bloecke: [
    { typ: "text", text: "Jede Welle stellst du am Schirm durch einen **Zeiger** dar, der sich dreht. Ein Wegunterschied $\\Delta s$ dreht den zweiten Zeiger gegen den ersten um den Winkel $\\Delta\\varphi = 2\\pi \\cdot \\frac{\\Delta s}{\\lambda}$. Bei $\\Delta s = \\lambda$ ist das eine volle Umdrehung." },
    { typ: "bild", bild: "michelson-zeiger", unterschrift: "Je länger der Summenpfeil, desto heller. Zeigen beide Pfeile gleich, ist es hell. Zeigen sie entgegengesetzt, heben sie sich auf: dunkel." },
    { typ: "formel", tex: "\\text{hell: } \\Delta s = k \\cdot \\lambda \\qquad \\text{dunkel: } \\Delta s = \\left(k + \\tfrac{1}{2}\\right) \\cdot \\lambda", text: "$k$ ist eine ganze Zahl. Eine helle Stelle heißt **Maximum**." },
    { typ: "text", text: "Warum **Ringe**? Die Linse weitet das Licht auf, ein Teil läuft schräg. Schräges Licht hat einen anderen Wegunterschied als das in der Mitte." },
    { typ: "bild", bild: "michelson-ringe", unterschrift: "Gleiche Neigung heißt gleiche Helligkeit, deshalb entstehen Ringe. Verschiebst du den Spiegel, quellen sie aus der Mitte oder verschwinden darin." },
    { typ: "merke", text: "Die Helligkeit wächst mit dem Quadrat der Länge des Summenzeigers: halbe Länge, ein Viertel der Helligkeit. Die Mitte ist hell, wenn der Wegunterschied $\\Delta s$ ein ganzes Vielfaches der Wellenlänge $\\lambda$ ist. Wegen $\\Delta s = 2 \\cdot x$ liegt zwischen zwei Maxima ein Spiegelweg von $x = \\frac{\\lambda}{2}$. Nach $N$ neuen Maxima ist der Spiegel um $x = N \\cdot \\frac{\\lambda}{2}$ gewandert." },
  ],
  fragen: [{
    frage: "Die Mitte ist hell. Du verschiebst den Spiegel um $\\frac{\\lambda}{4}$. Wie ist sie dann?",
    optionen: ["dunkel", "wieder hell", "halb so hell"],
    richtig: 0,
    erklaerung: "Verdopple erst den Spiegelweg und vergleiche dann mit der Wellenlänge.",
  }, {
    frage: "Bei $\\lambda = 600\\,\\mathsf{nm}$ laufen $10$ neue Maxima durch die Mitte. Wie weit ist der Spiegel gewandert?",
    optionen: ["$3\\,\\mathsf{µm}$", "$6\\,\\mathsf{µm}$", "$12\\,\\mathsf{µm}$"],
    richtig: 0,
    erklaerung: "Von Maximum zu Maximum wandert der Spiegel nur eine halbe Wellenlänge, weil das Licht hin und zurück läuft.",
  }],
};

const L_MIKROWELLE: KursLevel = {
  id: "mi-4-mikrowelle",
  titel: "Mit Mikrowellen: Maxima abschreiten",
  sim: "michelson",
  lernziel: "Du bestimmst die Wellenlänge von Mikrowellen aus den Stellen mehrerer Maxima (gA).",
  anknuepfung: "Zwischen zwei Maxima liegt eine halbe Wellenlänge Spiegelweg. Bei Mikrowellen sind das Zentimeter, die kannst du sehen.",
  aufgabe: "Jetzt läuft eine Mikrowelle. Ein Maximum ist dort, wo der Empfänger am meisten anzeigt. Bestimme die Wellenlänge: Schiebe Platte 2 von Maximum zu Maximum, zähle mit und lies ihre Stelle am Maßband ab. Werte mindestens vier Maxima aus.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Schiebe Platte 2 von Maximum zu Maximum (Empfänger zeigt am meisten). Je „Zählen: +1“, „Messwert übernehmen“, Stelle ablesen. Mindestens vier.", regler: ["s"], bild: "mi-empf" },
    ],
    auswerten: "Bestimme aus deinen Werten im Diagramm die Wellenlänge der Mikrowelle. Gib sie in $\\mathsf{cm}$ ein.",
  },
  setup: { start: { versuch: 1, s: 0, ablesen: 1 }, gesperrt: ["versuch", "laser", "ablesen", "lauf"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["s-N"], ergebnisVerbergen: true },
  anzeigen: ["mi-empf"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: 0.032, relTol: 0.05, einheit: "m", anzeige: { einheit: "cm", faktor: 100 }, auswertung: "s-N", mindest: 4, fehlwerte: [
    { faktor: 0.5, meldung: "Das ist der Weg der Platte von einem Maximum zum nächsten. Überlege, wie sich die Strecke zum Spiegel und zurück auf den Wegunterschied auswirkt." },
  ] },
  tipps: [
    "Ein Maximum ist die Stelle, an der der Strom am Empfänger am größten ist. Gehe ein Stück darüber hinaus und zurück.",
    "Zähle jedes Maximum mit dem Handzähler, übernimm den Messwert und lies die Stelle ab. Die Steigung ist der Plattenweg je Maximum.",
    "Die Wellenlänge ist das Doppelte der Steigung. Beispiel: Steigung $11\\,\\mathsf{mm}$ ergibt $\\lambda = 22\\,\\mathsf{mm} = 2{,}2\\,\\mathsf{cm}$.",
  ],
  verstaendnis: {
    frage: "Warum liest du viele Maxima ab, statt nur den Abstand von zwei Nachbarn?",
    optionen: ["Der Ablesefehler verteilt sich dann auf viele Abstände.", "Die Wellenlänge wird dann mit jedem Maximum größer.", "Nur so sind die Maxima hell genug zum Ablesen."],
    richtig: 0,
    erklaerung: "Ein Maximum lässt sich nur auf etwa einen Millimeter genau finden. Über viele Abstände wiegt das weniger.",
  },
  kriterien: "Plattenweg je Maximum ist $\\frac{\\lambda}{2}$, nicht $\\lambda$. $\\lambda = 3{,}2\\,\\mathsf{cm}$.",
  musterloesung: { messreihe: [0, 1, 2, 3, 4, 5].map((k) => ({ s: 7.5 + 16 * k, strich: k + 1 })) },
};

const E_SCHRAUBE: ErklaerLevel = {
  art: "erklaeren",
  id: "mi-5-schraube",
  titel: "Winzige Schritte: Schraube und Hebel",
  lernziel: "Du rechnest den Trommelweg der Mikrometerschraube in den Spiegelweg um (gA).",
  anknuepfung: "Bei Licht ist eine halbe Wellenlänge nur etwa $0{,}3\\,\\mathsf{µm}$. So fein schiebt keine Hand einen Spiegel.",
  bloecke: [
    { typ: "text", text: "Die **Mikrometerschraube** rückt bei einer Umdrehung um $0{,}5\\,\\mathsf{mm}$ vor. Ihre Trommel hat 50 Teilstriche, jeder steht für $0{,}01\\,\\mathsf{mm} = 10\\,\\mathsf{µm}$." },
    { typ: "bild", bild: "michelson-schraube", unterschrift: "Ein Hebel verkleinert die Bewegung: Übersetzung 1 : 10." },
    { typ: "formel", tex: "x = \\frac{w}{10}", text: "$w$ ist der Weg der Schraube, $x$ der Weg des Spiegels." },
    { typ: "text", text: "Ein Motor dreht die Schraube gleichmäßig. Du zählst die Maxima mit dem **Handzähler**. Abgelesen wird Hülse plus Trommel: $5{,}0\\,\\mathsf{mm}$ und $1{,}8$ Teilstriche sind $5{,}018\\,\\mathsf{mm}$, also $18\\,\\mathsf{µm}$ seit dem Start bei $5{,}000\\,\\mathsf{mm}$." },
    { typ: "merke", text: "Ein Hebel mit der Übersetzung 1 : 10 verkleinert den Weg $w$ der Mikrometerschraube auf den Spiegelweg $x = \\frac{w}{10}$." },
  ],
  fragen: [{
    frage: "Die Schraube rückt um $0{,}040\\,\\mathsf{mm}$ vor. Wie weit wandert der Spiegel?",
    optionen: ["$4\\,\\mathsf{µm}$", "$40\\,\\mathsf{µm}$", "$400\\,\\mathsf{µm}$"],
    richtig: 0,
    erklaerung: "Rechne die Millimeter in Mikrometer um und beachte, in welche Richtung der Hebel wirkt.",
  }],
};

const L_ZEHN: KursLevel = {
  id: "mi-6-zehn",
  titel: "Genau zehn Maxima",
  sim: "michelson",
  lernziel: "Du berechnest, wie weit die Schraube gedreht werden muss, damit zehn Maxima durchlaufen (gA).",
  anknuepfung: "Jetzt kannst du rechnen, was der Versuch zeigen muss, bevor du drehst.",
  aufgabe: "Der rote Laser hat $\\lambda = 633\\,\\mathsf{nm}$. Die Mitte ist am Start hell. Stelle die Schraube so, dass genau zehn neue Maxima durchgelaufen sind und die Mitte wieder hell ist. Rechne zuerst, dann dreh.",
  ablauf: {
    tun: [
      { titel: "Drehen", text: "Die Mitte ist hell, $\\lambda = 633\\,\\mathsf{nm}$. Rechne zuerst. Stelle die Schraube so, dass genau zehn neue Maxima durchlaufen und die Mitte wieder hell ist.", regler: ["x"], bild: "mi-schirm" },
    ],
  },
  setup: { start: { versuch: 0, laser: 1, x: 0 }, gesperrt: [...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["mi-schirm"],
  ziel: { typ: "zustand", bedingungen: [
    { groesse: "maxima", mindest: 9.87, beschreibung: "Mindestens zehn neue Maxima laufen durch die Mitte", zuWenig: "Dreh weiter vorwärts: Das zehnte neue Maximum ist noch nicht in der Mitte angekommen." },
    { groesse: "maximaNegativ", mindest: -10.13, beschreibung: "Nicht mehr als zehn neue Maxima laufen durch die Mitte", zuWenig: "Du bist zu weit: Dreh die Schraube zurück, bis die Mitte beim zehnten neuen Maximum wieder hell ist." },
  ] },
  fragen: { vorher: "Wie weit muss der Spiegel für zehn Maxima wandern? Und wie weit dann die Schraube?" },
  tipps: [
    "Überlege zuerst, was ein einziges neues Maximum für den Spiegel bedeutet.",
    "Spiegelweg: $x = N \\cdot \\frac{\\lambda}{2}$. Die Schraube läuft zehnmal so weit.",
    "Setze $N = 10$ und $\\lambda = 0{,}633\\,\\mathsf{µm}$ ein, nimm das Ergebnis mal $10$. Stelle den Wert ein und prüfe, ob die Mitte hell ist.",
  ],
  verstaendnis: {
    frage: "Du nimmst einen grünen Laser mit kleinerer Wellenlänge. Wie ändert sich der Weg für zehn Maxima?",
    optionen: ["Er wird kürzer.", "Er bleibt gleich.", "Er wird länger."],
    richtig: 0,
    erklaerung: "Jedes Maximum braucht eine halbe Wellenlänge Spiegelweg. Also hängt der Gesamtweg von der Wellenlänge ab.",
  },
  kriterien: "$x = 3{,}16\\,\\mathsf{µm}$, Schraube $31{,}6\\,\\mathsf{µm}$. Häufige Fehler: Faktor 2 (Hin- und Rückweg) und Hebel falsch herum.",
  musterloesung: { zustand: { x: 31.6 } },
};

const L_MESSEN: KursLevel = {
  id: "mi-7-messauftrag",
  titel: "Messauftrag: die Wellenlänge von Laser X",
  sim: "michelson",
  messauftrag: true,
  lernziel: "Du bestimmst die Wellenlänge eines Lasers durch Zählen der Maxima an der Mikrometerschraube (eA).",
  anknuepfung: "Bei Mikrowellen hast du $\\lambda$ am Maßband bestimmt. Bei Licht geht das mit gezählten Maxima und der Schraube.",
  aufgabe: "Im Aufbau steckt ein grüner **Laser X**. Bestimme seine Wellenlänge aus mindestens vier Messwerten: Zähle die Maxima und lies die Schraube ab. Denke an den Hebel 1 : 10.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "„Schraube langsam drehen“, mit „Zählen: +1“ zählen. Bei heller Mitte anhalten, „Messwert übernehmen“, Schraube in $\\mathsf{mm}$ ablesen. Mindestens vier.", regler: ["x"], bild: "mi-schirm" },
    ],
    auswerten: "Bestimme die Wellenlänge von Laser X in $\\mathsf{nm}$. Der Hebel an der Schraube hat die Übersetzung 1 : 10.",
  },
  messplan: [
    {
      frage: "Wann hältst du den Motor an und liest ab?",
      optionen: ["Immer dann, wenn die Mitte gerade hell ist.", "Immer nach gleich vielen Sekunden Laufzeit.", "Immer wenn die Trommel auf einem Strich steht."],
      richtig: 0,
      erklaerung: "Du zählst ganze Maxima. Hältst du irgendwo dazwischen an, fehlt oder zählt ein Bruchteil, den du nicht kennst.",
    },
    {
      frage: "Zählst du lieber wenige oder viele Maxima?",
      optionen: ["Viele, dann wiegt ein Zählfehler weniger.", "Wenige, dann verzählst du dich nie.", "Genau eines, das reicht für die Rechnung."],
      richtig: 0,
      erklaerung: "Die Schraube lässt sich nur auf etwa $2\\,\\mathsf{µm}$ ablesen. Ein einzelnes Maximum ist kaum länger.",
    },
    {
      frage: "Was trägst du gegeneinander auf?",
      optionen: ["Die Schraubenstellung über der Zahl der Maxima.", "Die Zahl der Maxima über der Zeit des Zählens.", "Die Schraubenstellung über der Helligkeit."],
      richtig: 0,
      erklaerung: "Du brauchst den Weg je Maximum. Die Zeit hängt nur vom Motor ab, die Helligkeit wiederholt sich.",
    },
  ],
  setup: { start: { versuch: 0, laser: 2, x: 0, ablesen: 1 }, gesperrt: [...FEST], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["x-N"], ergebnisVerbergen: true },
  anzeigen: ["mi-schirm"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: 532e-9, relTol: 0.05, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "x-N", mindest: 4, fehlwerte: [
    { faktor: 10, meldung: "Du hast mit dem Weg der Schraube gerechnet. Der Spiegel wandert wegen des Hebels 1 : 10 nur ein Zehntel so weit." },
    { faktor: 0.5, meldung: "Das ist der Weg des Spiegels je Maximum. Das Licht läuft hin und zurück: Was folgt daraus für die Wellenlänge?" },
    { faktor: 5, meldung: "Hier fehlen zwei Schritte: der Hebel 1 : 10 und der Hin- und Rückweg des Lichts." },
  ] },
  tipps: [
    "Am Start ist die Mitte hell: Beginne dort mit einer Zeile. Zähle jedes Mal, wenn sie wieder hell wird, und halte nach etwa zehn Maxima bei heller Mitte an.",
    "Die Steigung ist der Weg der Schraube je Maximum. Für den Spiegel teilst du sie durch $10$, und $\\lambda$ ist das Doppelte davon.",
    "Beispiel: Steigung $0{,}0030\\,\\mathsf{mm}$ je Maximum. Spiegelweg $0{,}30\\,\\mathsf{µm}$, also $\\lambda = 0{,}60\\,\\mathsf{µm} = 600\\,\\mathsf{nm}$.",
  ],
  fragen: { vorher: "Wie hängt der Weg der Schraube mit dem Weg des Spiegels zusammen, und dieser mit $\\lambda$?", nachher: "Du verzählst dich um ein Maximum. Wie viel Prozent sind das bei $10$ und bei $40$ Maxima?" },
  verstaendnis: {
    frage: "Welche Änderung am Vorgehen macht dein Ergebnis am ehesten genauer?",
    optionen: ["Über doppelt so viele Maxima messen.", "Den Motor doppelt so schnell laufen lassen.", "Den Schirm doppelt so weit wegstellen."],
    richtig: 0,
    erklaerung: "Ein verzähltes Maximum sind bei 10 Maxima 10 %, bei 40 nur 2,5 %. Zähl- und Ablesefehler bleiben etwa gleich groß, der gemessene Weg aber wird länger.",
  },
  kriterien: "Nur eA. Grüner Laser: $\\lambda = 532\\,\\mathsf{nm}$. Unsicherheit vor allem durch Verzählen, Ablesen der Schraube und Erschütterungen.",
  musterloesung: { messreihe: [0, 10, 20, 30, 40].map((N) => ({ x: Math.round(N * 2.66 * 5) / 5, strich: N })) },
};

const L_STAB: KursLevel = {
  id: "mi-12-stab",
  titel: "Messauftrag: Wie viel länger wird der Stab?",
  sim: "michelson",
  messauftrag: true,
  lernziel: "Du misst mit selbst gezählten Maxima eine unbekannte Längenänderung (gA).",
  anknuepfung: "Du hast aus der Zahl der Maxima den Spiegelweg berechnet. Jetzt misst du so eine Länge, die niemand kennt: Die Wellenlänge ist der Maßstab.",
  aufgabe: "Spiegel 2 sitzt am Ende eines Metallstabs. Um wie viel wird der Stab bis zur Endtemperatur länger? Sie liegt $3{,}00\\,\\mathsf{K}$ über dem Start. Zähle die Maxima des roten Lasers mit $\\lambda = 633\\,\\mathsf{nm}$, miss bei mindestens vier Temperaturen, werte aus und gib die Längenänderung an.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "„Heizung an“, Maxima mit „Zählen: +1“ zählen. Bei heller Mitte „Heizung aus“, „Messwert übernehmen“, Erwärmung ablesen. Mindestens vier Temperaturen.", regler: [], bild: "mi-schirm" },
    ],
    auswerten: "Um wie viele $\\mathsf{µm}$ wird der Stab bis $3{,}00\\,\\mathsf{K}$ über dem Start länger? Der rote Laser hat $\\lambda = 633\\,\\mathsf{nm}$.",
  },
  messplan: [
    {
      frage: "Wann schaltest du die Heizung aus und liest ab?",
      optionen: ["Immer dann, wenn die Mitte gerade hell ist.", "Immer nach gleich vielen Sekunden Heizen.", "Immer wenn das Thermometer glatt zeigt."],
      richtig: 0,
      erklaerung: "Du zählst ganze Maxima. Hältst du irgendwo dazwischen an, gehört zu deinem Zählerstand ein Bruchteil, den du nicht kennst.",
    },
    {
      frage: "Was trägst du gegeneinander auf?",
      optionen: ["Die Zahl der Maxima über der Erwärmung.", "Die Erwärmung über der Dauer des Heizens.", "Die Zahl der Maxima über der Helligkeit."],
      richtig: 0,
      erklaerung: "Du willst wissen, wie viele Maxima zu welcher Erwärmung gehören. Die Dauer hängt nur von der Heizung ab, die Helligkeit wiederholt sich.",
    },
    {
      frage: "Was darf sich während der Messung nicht bewegen?",
      optionen: ["Spiegel 1, Strahlteiler und der Tisch.", "Spiegel 2 am Ende des warmen Stabs.", "Die Ringe auf dem Schirm in der Mitte."],
      richtig: 0,
      erklaerung: "Nur die Länge des Stabs soll den Wegunterschied ändern. Sonst zählst du Maxima mit, die nichts mit dem Stab zu tun haben.",
    },
  ],
  setup: { start: { versuch: 3, laser: 1, w: 0, ablesen: 1 }, gesperrt: ["versuch", "laser", "ablesen", "lauf"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["w-N"], ergebnisVerbergen: true },
  anzeigen: ["mi-schirm"],
  ziel: { typ: "ergebnis", groesse: "x", wert: 4.2714e-6, relTol: 0.03, einheit: "m", anzeige: { einheit: "µm", faktor: 1e6 }, auswertung: "w-N", mindest: 4, fehlwerte: [
    { faktor: 13 / 13.5, relTol: 0.005, meldung: "Bei der Endtemperatur ist die Mitte nicht hell: Nach dem letzten ganzen Maximum wird der Stab noch ein Stück länger." },
    { faktor: 2, meldung: "Du hast je Maximum eine ganze Wellenlänge gerechnet. Das Licht läuft zum Spiegel hin und zurück: Was folgt daraus?" },
  ] },
  tipps: [
    "Am Start ist die Mitte hell und die Erwärmung null: Das ist dein erster Messwert. Zähle jedes Mal, wenn die Mitte wieder hell wird, und halte nur bei heller Mitte zum Ablesen an.",
    "Jedes Maximum steht für eine halbe Wellenlänge Spiegelweg. Der Spiegel wandert so weit, wie der Stab länger wird, hier ohne Hebel.",
    "Steigung mal gesamte Erwärmung ($3{,}00\\,\\mathsf{K}$) ergibt die Maxima $N$ bis zum Schluss, dann $x = N \\cdot \\frac{\\lambda}{2}$ mit $\\lambda = 0{,}633\\,\\mathsf{µm}$. Beispiel: $3{,}0$ Maxima je Kelvin und $2{,}0\\,\\mathsf{K}$ ergeben $N = 6$, also $1{,}90\\,\\mathsf{µm}$.",
  ],
  fragen: { vorher: "Was sagt dir ein einziges neues Maximum über den Stab?", nachher: "Du verzählst dich bis zum Schluss um ein Maximum. Um wie viel ändert sich deine Länge?" },
  verstaendnis: {
    frage: "Bei der Endtemperatur ist die Mitte des Schirms dunkel. Wo bleibt das Licht, das dort fehlt?",
    optionen: ["Es läuft über den Strahlteiler zurück zum Laser.", "Es wird im Strahlteiler vollständig zu Wärme.", "Es löscht sich aus und ist damit verschwunden."],
    richtig: 0,
    erklaerung: "Energie verschwindet nicht. Die Überlagerung verteilt sie nur um: Was am Schirm fehlt, läuft in helle Ringe oder zurück Richtung Laser.",
  },
  kriterien: "Bis zur Endtemperatur ($3{,}00\\,\\mathsf{K}$) $N = 13{,}5$, also $4{,}5$ Maxima je Kelvin und $x = 4{,}27\\,\\mathsf{µm}$; ein halbes Maximum sind $0{,}16\\,\\mathsf{µm}$. Greift die Fehlvorstellung auf, bei Auslöschung verschwinde Energie.",
  musterloesung: { messreihe: [0, 3, 6, 9, 12].map((N) => ({ w: Math.round((N / 13.5) * 1000) / 10, strich: N })) },
};

const E_KLEIN: ErklaerLevel = {
  art: "erklaeren",
  id: "mi-8-klein",
  titel: "Wie klein kann man messen?",
  lernziel: "Du erklärst, wie man mit dem Interferometer kleine Längenänderungen nachweist, und schätzt die Genauigkeit ein (gA).",
  anknuepfung: "Du hast eine Längenänderung von wenigen Mikrometern gemessen. Wie klein darf sie sein, damit man sie noch merkt?",
  bloecke: [
    { typ: "text", text: "Klebt ein Spiegel an einem Metallstab, verrät jedes neue Maximum: Der Stab ist um $\\frac{\\lambda}{2}$ länger geworden. So misst man, wie sich ein Stab beim Erwärmen ausdehnt." },
    { typ: "bild", bild: "michelson-groessen", unterschrift: "Jeder Schritt auf der Achse ist das Zehnfache." },
    { typ: "text", text: "Mit dem Auge erkennst du gerade noch den Wechsel von hell zu dunkel, also rund $0{,}15\\,\\mathsf{µm}$ Spiegelweg. Ein **Lichtsensor** merkt schon hundertmal kleinere Änderungen der Helligkeit." },
    { typ: "formel", tex: "x = N \\cdot \\frac{\\lambda}{2}", text: "$x$: Längenänderung, gleich dem Weg des Spiegels, $N$: gezählte Maxima, $\\lambda$: Wellenlänge des Lichts." },
    { typ: "merke", text: "Mit dem Interferometer weist man Längenänderungen nach, die kleiner als ein Tausendstel Millimeter sind: Nach $N$ Maxima gilt $x = N \\cdot \\frac{\\lambda}{2}$. Der Maßstab ist die Wellenlänge $\\lambda$. Störend sind Erschütterungen und Luftzug, denn sie ändern die Wege ebenfalls." },
  ],
  fragen: [{
    frage: "Ein Stab schiebt den Spiegel. Dabei laufen mit $\\lambda = 633\\,\\mathsf{nm}$ genau $24$ Maxima durch. Wie viel länger ist er geworden?",
    optionen: ["$7{,}6\\,\\mathsf{µm}$", "$15\\,\\mathsf{µm}$", "$3{,}8\\,\\mathsf{µm}$"],
    richtig: 0,
    erklaerung: "Jedes Maximum steht für eine halbe Wellenlänge Spiegelweg.",
  }, {
    frage: "Jemand geht am Tisch vorbei, und die Ringe zittern. Was sagt dir das?",
    optionen: ["Schon winzige Erschütterungen ändern die Wege.", "Der Laser ändert dabei seine Wellenlänge.", "Die Luft im Raum schluckt dabei das Licht."],
    richtig: 0,
    erklaerung: "Das Gerät reagiert auf jede Änderung der Wege, ob sie von dir gewollt ist oder nicht.",
  }],
};

const E_BRECHZAHL: ErklaerLevel = {
  art: "erklaeren",
  id: "mi-9-brechzahl",
  titel: "Luft bremst das Licht ein wenig",
  lernziel: "Du erklärst, warum beim Abpumpen einer Küvette Maxima durchlaufen, und gibst $N = \\frac{2 \\cdot L \\cdot (n - 1)}{\\lambda}$ an (eA).",
  anknuepfung: "Bisher wurde ein Weg länger. Die Ringe wandern aber auch, wenn sich nur der Stoff im Weg ändert.",
  bloecke: [
    { typ: "text", text: "In Luft ist Licht etwas langsamer als im luftleeren Raum, und die Wellenlänge ist etwas kürzer. Die **Brechzahl** $n$ sagt, wie stark: Die Wellenlänge in Luft ist $\\frac{\\lambda}{n}$." },
    { typ: "bild", bild: "michelson-kuevette", unterschrift: "Stark übertrieben: Luft unterscheidet sich vom Vakuum nur um einen winzigen Bruchteil." },
    { typ: "text", text: "In der Küvette mit der Länge $L$ läuft das Licht hin und zurück. Es zählt der **optische Weg** $n \\cdot L$: Beim Leerpumpen ändert er sich um $L \\cdot (n - 1)$ je Durchgang." },
    { typ: "formel", tex: "\\Delta s = 2 \\cdot L \\cdot (n - 1) = N \\cdot \\lambda", text: "$N$ Maxima laufen durch, während die Küvette von normalem Luftdruck bis leer gepumpt wird." },
    { typ: "merke", text: "Ändert sich nur die Brechzahl $n$ in einer Küvette der Länge $L$ in einem Arm, laufen beim Leerpumpen $N = \\frac{2 \\cdot L \\cdot (n - 1)}{\\lambda}$ Maxima durch. Dabei ist $\\lambda$ die Wellenlänge im Vakuum. Bei Gasen ist $n - 1$ proportional zum Druck." },
  ],
  fragen: [{
    frage: "Ein unbekanntes Gas: $L = 10\\,\\mathsf{cm}$, $\\lambda = 600\\,\\mathsf{nm}$, beim Leerpumpen laufen $150$ Maxima durch. Wie groß ist $n - 1$?",
    optionen: ["$4{,}5 \\cdot 10^{-4}$", "$9{,}0 \\cdot 10^{-4}$", "$4{,}5 \\cdot 10^{-3}$"],
    richtig: 0,
    erklaerung: "Stelle nach $n - 1$ um, rechne in Meter und vergiss nicht, dass das Licht die Küvette zweimal durchläuft.",
  }],
};

const L_LUFT: KursLevel = {
  id: "mi-10-luft",
  titel: "Die Brechzahl der Luft",
  sim: "michelson",
  lernziel: "Du bestimmst aus Maxima und Druck die Brechzahl von Luft (eA).",
  anknuepfung: "Die Brechzahl von Luft ist kaum größer als 1. Ob das Interferometer den Unterschied merkt?",
  aufgabe: "In Arm 1 steht eine $5{,}0\\,\\mathsf{cm}$ lange Küvette, der Laser hat $633\\,\\mathsf{nm}$. Pumpe die Luft ab, zähle die Maxima und miss bei mindestens vier Drücken. Wie groß ist $n - 1$ bei $1013\\,\\mathsf{hPa}$?",
  ablauf: {
    tun: [
      { titel: "Abpumpen", text: "Tippe „Langsam abpumpen“ und zähle mit „Zählen: +1“. Miss bei mindestens vier Drücken: „Messwert übernehmen“, $\\Delta p$ ablesen.", regler: ["p"], bild: "mi-schirm" },
    ],
    auswerten: "Bestimme $n - 1$ der Luft bei $1013\\,\\mathsf{hPa}$. Die Küvette ist $5{,}0\\,\\mathsf{cm}$ lang, der Laser hat $633\\,\\mathsf{nm}$.",
  },
  setup: { start: { versuch: 2, laser: 1, p: 1013 }, gesperrt: [...FEST], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["N-p"], ergebnisVerbergen: true },
  anzeigen: ["mi-schirm"],
  ziel: { typ: "ergebnis", groesse: "n − 1", wert: 2.72e-4, relTol: 0.06, einheit: "", auswertung: "N-p", mindest: 4 },
  tipps: [
    "Beginne mit einer Zeile bei $\\Delta p = 0$ und null Maxima. Pumpe dann in Schritten ab und zähle weiter.",
    "Die Steigung ist die Zahl der Maxima je Hektopascal. Rechne hoch auf $1013\\,\\mathsf{hPa}$, das gibt die Zahl $N$ für die leere Küvette.",
    "Dann gilt $n - 1 = \\frac{N \\cdot \\lambda}{2 \\cdot L}$. Beispiel: $N = 100$ mit $L = 0{,}20\\,\\mathsf{m}$ und $\\lambda = 600\\,\\mathsf{nm}$ ergibt $1{,}5 \\cdot 10^{-4}$.",
  ],
  verstaendnis: {
    frage: "Du nimmst eine doppelt so lange Küvette. Was ändert sich?",
    optionen: ["Doppelt so viele Maxima, dieselbe Brechzahl.", "Gleich viele Maxima, die halbe Brechzahl.", "Doppelt so viele Maxima, die doppelte Brechzahl."],
    richtig: 0,
    erklaerung: "Die Brechzahl ist eine Eigenschaft der Luft. Die Küvette bestimmt nur, wie viel davon im Lichtweg steht.",
  },
  kriterien: "$n - 1 \\approx 2{,}7 \\cdot 10^{-4}$; rund 43 Maxima bis zum Vakuum.",
  musterloesung: { messreihe: [0, 10, 20, 30].map((N) => ({ p: Math.round(1013 - (N * 1013) / 42.98), strich: N })) },
};

const E_GRAVITATION: ErklaerLevel = {
  art: "erklaeren",
  id: "mi-11-gravitationswellen",
  titel: "Ausblick: Gravitationswellen",
  lernziel: "Du beschreibst, wie ein Interferometer mit langen Armen Gravitationswellen nachweist (eA).",
  anknuepfung: "Ein Tisch-Interferometer merkt Nanometer. Manche Signale aus dem Weltall sind noch unvorstellbar viel kleiner.",
  bloecke: [
    { typ: "text", text: "Stoßen zwei Schwarze Löcher zusammen, läuft eine **Gravitationswelle** durch den Raum. Sie streckt den einen Arm ein wenig und staucht den anderen, dann umgekehrt." },
    { typ: "bild", bild: "michelson-welle" },
    { typ: "text", text: "Die Längenänderung ist etwa $10^{-21}$ der Armlänge. Lange Arme, mehrfaches Hin und Her und starke Laser machen sie messbar. Die Spiegel hängen wie Pendel, gegen Erschütterungen geschützt." },
    { typ: "merke", text: "Gravitationswellendetektoren sind Michelson-Interferometer mit kilometerlangen Armen. Eine Gravitationswelle ändert die beiden Armlängen verschieden, dadurch ändert sich der Wegunterschied und die Helligkeit am Lichtsensor." },
  ],
  fragen: [{
    frage: "Arme von $4\\,\\mathsf{km}$ ändern sich um den Anteil $10^{-21}$. Wie groß ist die Längenänderung?",
    optionen: ["$4 \\cdot 10^{-18}\\,\\mathsf{m}$", "$4 \\cdot 10^{-21}\\,\\mathsf{m}$", "$4 \\cdot 10^{-24}\\,\\mathsf{m}$"],
    richtig: 0,
    erklaerung: "Multipliziere den Anteil mit der Armlänge in Metern.",
  }, {
    frage: "Warum baut man die Arme so lang?",
    optionen: ["Bei gleichem Anteil ändert sich ein langer Arm um mehr.", "Lange Arme machen die Gravitationswelle selbst stärker.", "Lange Arme verkürzen die Wellenlänge des Laserlichts."],
    richtig: 0,
    erklaerung: "Die Welle streckt jede Strecke um denselben Bruchteil. Weder die Welle noch das Licht ändern sich durch die Bauweise.",
  }],
};

export const MICHELSON_LEVEL: KursLevel[] = [L_VERSCHIEBEN, L_MIKROWELLE, L_ZEHN, L_STAB, L_MESSEN, L_LUFT];

export const KURS: KursDef = {
  beschreibung: "Michelson-Interferometer mit Laser, Mikrowellen und Gasküvette: Maxima zählen und winzige Strecken messen.",
  leitfrage: "Wie misst man eine Strecke, die kleiner ist als ein Tausendstel Millimeter?",
  antwort: "Man teilt Licht, schickt die Teile über zwei Wege und führt sie wieder zusammen. Verschiebt man einen Spiegel um $x$, ändert sich der Wegunterschied um $2 \\cdot x$, und jedes neue Maximum steht für $x = \\frac{\\lambda}{2}$. Durch Zählen der Maxima misst man so Strecken mit der Wellenlänge als Maßstab. Kennt man umgekehrt die Strecke, bekommt man die Wellenlänge.",
  kapitel: [
    {
      id: "mi-k1-wege", titel: "Licht auf zwei Wegen",
      lernziel: "Du erklärst, wie im Interferometer helle und dunkle Stellen entstehen.",
      frage: "Was passiert, wenn sich Licht nach zwei verschiedenen Wegen wieder trifft?",
      fazit: "Hell ist es, wenn sich die Wege um ganze Wellenlängen unterscheiden. Offen ist, wie man daraus ein Messgerät macht.",
      level: [L_VERSCHIEBEN, E_WEGE, E_ZEIGER],
    },
    {
      id: "mi-k2-zaehlen", titel: "Maxima zählen",
      lernziel: "Du verknüpfst gezählte Maxima, Spiegelweg und Wellenlänge.",
      frage: "Wie zählt man Maxima, und wie stellt man so winzige Spiegelwege ein?",
      fazit: "An Mikrowellen lässt sich $\\frac{\\lambda}{2}$ je Maximum direkt nachmessen. Bei Licht helfen Schraube und Hebel.",
      level: [L_MIKROWELLE, E_SCHRAUBE, L_ZEHN],
    },
    {
      id: "mi-k3-messen", titel: "Messen mit Wellenlängen",
      lernziel: "Du misst eine kleine Längenänderung und erklärst, was die Genauigkeit begrenzt.",
      frage: "Wie misst man mit diesem Gerät, und wie klein darf die Strecke sein?",
      fazit: "Aus Wellenlänge und Zahl der Maxima folgt eine Längenänderung. So werden Bruchteile eines Mikrometers messbar.",
      level: [L_STAB, E_KLEIN],
    },
    {
      id: "mi-k4-luft", titel: "Licht und Luft vermessen", niveau: "eA",
      lernziel: "Du misst eine Lichtwellenlänge und die Brechzahl von Luft und kennst den Aufbau eines Gravitationswellendetektors.",
      frage: "Wie lang ist eine Lichtwelle, und was zeigt das Interferometer, wenn sich nur der Stoff im Lichtweg ändert?",
      fazit: "Aus Schraubenweg und Zahl der Maxima folgt die Wellenlänge. Auch ohne verschobenen Spiegel wandern die Ringe, wenn sich der optische Weg ändert, etwa durch Luft in einer Küvette. Eine Gravitationswelle ändert dagegen die Armlängen selbst.",
      level: [L_MESSEN, E_BRECHZAHL, L_LUFT, E_GRAVITATION],
    },
  ],
};
