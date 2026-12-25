// Kurs „Polarisation“ an der Polarisationsbank: eine Untersuchung zur Frage, warum zwei durchsichtige Filter kein Licht durchlassen und ein dritter dazwischen wieder.
//   1 Licht hat eine Richtung: zwei Filter, ein Filter allein, Querwelle und Polarisation, unbekanntes Filter (Messauftrag), Laser (freiwillig)
//   2 Drei Filter und Alltag: das dritte Filter, Anteil von Filter zu Filter (Zeigerbild), Spiegelung an Glas, Sonnenbrille und Display
//   3 Wie viel kommt durch (eA): Messreihe, Komponente und Quadrat (Malus), ein Zehntel einstellen, mehrere Filter, Mittelfilter einstellen
//   4 Einzelne Photonen (eA): ein Photon am schrägen Filter, Wahrscheinlichkeit, Messreihe, Superposition oder Gemisch
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { einstellungsKennung, normalisiere, zaehlKennung } from "./physik";

/** Lampe fest, Mittelfilter draußen */
const OHNE_MITTE = ["lampe", "f2"];

const L_ZWEI: KursLevel = {
  id: "pol-1-zwei",
  titel: "Zwei durchsichtige Filter",
  sim: "polarisation",
  lernziel: "Du beobachtest, dass zwei durchsichtige Filter je nach Stellung zueinander viel oder fast kein Licht durchlassen (gA).",
  anknuepfung: "Ein Filter sieht aus wie getöntes Glas. Was passiert, wenn zwei hintereinander stehen und du eines drehst?",
  aufgabe: "Vor der Lampe stehen Filter 1 und Filter 2, beide bei $0^{\\circ}$. Das Luxmeter zeigt die Helligkeit. Was geschieht, wenn du Filter 2 um $90^{\\circ}$ drehst?",
  ablauf: {
    vermuten: "Vor der Lampe stehen Filter 1 und Filter 2, beide bei $0^{\\circ}$. Das Luxmeter zeigt die Helligkeit. Du drehst gleich Filter 2.",
    tun: [
      { titel: "Drehen", text: "Drehe Filter 2 auf $90^{\\circ}$ und beobachte das Luxmeter.", regler: ["a3"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 0, lampe: 0, f1: true, a1: 0, f2: false, f3: true, a3: 0 }, gesperrt: [...OHNE_MITTE, "f1", "f3", "a1"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Filter 2 wird um 90° gedreht. Die Anzeige …",
      optionen: ["bleibt ungefähr gleich groß", "fällt fast auf null", "sinkt etwa auf die Hälfte"],
      richtig: 1,
    },
    versuch: [{ groesse: "a3", wert: 90, tol: 3, beschreibung: "Stelle Filter 2 auf 90°" }],
    begruendung: {
      frage: "Was sagt das über die beiden Filter?",
      optionen: [
        "Zwei dunkle Folien hintereinander schlucken immer fast alles Licht, egal wie sie stehen.",
        "Beim Drehen wird Filter 2 selbst dunkler, wie eine Folie, die man stärker färbt.",
        "Filter 1 prägt dem Licht eine Richtung auf, zu der die Richtung von Filter 2 passen muss.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Bei 0° stehen beide Folien auch hintereinander, und es kommt viel Licht durch. Was ändert sich allein durch das Drehen?",
        "Nimm die Lage der beiden Filter zueinander in den Blick: Ein Filter wird durch Drehen nicht dunkler gefärbt. Was passt nicht mehr zusammen?",
        null,
      ],
      erklaerung: "Die beiden Folien sind gleich und bleiben gleich durchsichtig. Es kommt auf ihre Stellung zueinander an. Also hat das Licht nach Filter 1 eine Eigenschaft mit einer Richtung.",
    },
  },
  tipps: [
    "Drehe den Zeiger von Filter 2 mit dem Regler und beobachte das Luxmeter.",
    "Vergleiche die Stellung $0^{\\circ}$ mit $90^{\\circ}$. Die Folien selbst verändern sich nicht.",
    "Überlege: Welche Folie bestimmt, was bei der zweiten ankommt? Und woran misst sich die zweite?",
  ],
  verstaendnis: {
    frage: "Lampenlicht geht durch zwei Filter zum Luxmeter. Du drehst beide Filter zusammen um $40^{\\circ}$. Was zeigt das Luxmeter?",
    optionen: ["dasselbe wie vorher", "deutlich weniger", "deutlich mehr"],
    richtig: 0,
    erklaerung: "Es zählt nur der Winkel zwischen den Filtern. Der bleibt gleich.",
  },
  kriterien: "Erste Begegnung. Mögliche Fehlvorstellung: Jede Folie nimmt unabhängig von ihrer Stellung Licht weg.",
  musterloesung: { zustand: { a3: 90 }, vorhersage: { wahl: 1, begruendung: 2 } },
};

const L_EINS: KursLevel = {
  id: "pol-2-eins",
  titel: "Nur noch ein Filter",
  sim: "polarisation",
  lernziel: "Du erkennst, dass Lampenlicht keine bevorzugte Richtung hat: Ein einzelnes Filter darin ändert beim Drehen nichts (gA).",
  anknuepfung: "Zwei Filter hängen voneinander ab. Vielleicht kommt es auf Filter 2 allein gar nicht an?",
  aufgabe: "Filter 1 ist jetzt aus dem Strahl genommen, vor der Lampe steht nur Filter 2. Du drehst es von $0^{\\circ}$ bis $90^{\\circ}$. Was tut die Anzeige? Nach der Vorhersage kannst du Filter 2 zum Vergleich auch herausnehmen.",
  ablauf: {
    vermuten: "Filter 1 ist aus dem Strahl genommen, vor der Lampe steht nur Filter 2. Du drehst gleich daran.",
    tun: [
      { titel: "Drehen", text: "Drehe Filter 2 langsam von $0^{\\circ}$ bis $90^{\\circ}$ und beobachte das Luxmeter.", regler: ["a3"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 0, lampe: 0, f1: false, f2: false, f3: true, a3: 0 }, gesperrt: [...OHNE_MITTE, "f1"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Ein Filter allein, du drehst es um 90°. Die Anzeige …",
      optionen: ["fällt wieder fast auf null", "sinkt etwa auf die Hälfte", "bleibt ungefähr gleich groß"],
      richtig: 2,
    },
    versuch: [{ groesse: "a3", wert: 90, tol: 3, beschreibung: "Stelle Filter 2 auf 90°" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Das Lampenlicht enthält alle Richtungen gleich, eine Vorliebe entsteht erst durch ein Filter.",
        "Das Lampenlicht hat eine feste Richtung, die zufällig in beiden Stellungen passt.",
        "Ein einzelnes Filter wirkt nicht, erst zwei Filter zusammen verändern das Licht.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Eine feste Richtung würde bei irgendeiner Stellung nicht passen. Probiere weitere Winkel: Ändert sich die Anzeige irgendwo?",
        "Vergleiche die Anzeige mit und ohne Filter 2: Es nimmt auch allein Licht weg. Warum ist es trotzdem egal, wie du es drehst?",
      ],
      erklaerung: "Die Anzeige bleibt bei jeder Stellung gleich: Lampenlicht hat keine bevorzugte Richtung. Trotzdem lässt das Filter nur einen Teil durch, und danach hat das Licht eine Richtung.",
    },
  },
  tipps: [
    "Drehe Filter 2 langsam und beobachte die Anzeige bei mehreren Winkeln.",
    "Vergleiche mit dem ersten Versuch: Dort war das Licht schon durch ein Filter gegangen.",
    "Frage dich: Hat das Licht direkt aus der Lampe schon eine Richtung, auf die sich Filter 2 einstellen könnte?",
  ],
  verstaendnis: {
    frage: "Woran erkennst du mit nur einem Filter, dass Licht schon eine Richtung hat?",
    optionen: ["Beim Drehen ändert sich die Helligkeit.", "Die Helligkeit ist mit Filter kleiner als ohne.", "Das Licht hat dann eine andere Farbe."],
    richtig: 0,
    erklaerung: "Kleiner ist die Helligkeit mit jedem Filter. Nur eine Änderung beim Drehen zeigt, dass es eine Richtung gibt.",
  },
  kriterien: "Aufgegriffene Fehlvorstellung: Lampenlicht sei schon in eine Richtung polarisiert.",
  musterloesung: { zustand: { a3: 90 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const E_WELLE: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e1-welle",
  titel: "Licht schwingt quer",
  lernziel: "Du erklärst, was Polarisation ist, und begründest mit ihr, dass Licht eine Querwelle ist (gA).",
  anknuepfung: "Das Licht hinter Filter 1 hat eine Richtung quer zum Strahl. Welche Art von Welle kann so etwas haben?",
  bloecke: [
    { typ: "text", text: "Bei einer Längswelle wie dem Schall schwingt alles in Ausbreitungsrichtung. Quer dazu gibt es nichts, was man drehen könnte. Bei einer Querwelle wie auf einem Seil kann die Schwingung senkrecht, waagerecht oder schräg sein." },
    { typ: "bild", bild: "polarisation-welle", unterschrift: "Schwingungen quer und längs zur Ausbreitung." },
    { typ: "text", text: "Beim Licht schwingt das elektrische Feld quer zur Ausbreitung. Lampenlicht wechselt dabei ständig die Richtung, es ist unpolarisiert. Ein Filter lässt nur die Schwingung in seiner Durchlassrichtung durch, von einer schrägen den Anteil (die Komponente) in dieser Richtung. Das Licht dahinter ist linear polarisiert." },
    { typ: "text", text: "Die Folie ist kein Lattenzaun, durch dessen Lücken eine Welle schlüpft. Lange Moleküle in ihr verschlucken die eine Schwingungsrichtung und lassen die andere durch." },
    { typ: "merke", text: "Licht ist eine Querwelle. Die Schwingungsrichtung des elektrischen Felds heißt Polarisation. Lampenlicht ist unpolarisiert: Ein Filter allein ändert beim Drehen nichts. Ein Polarisator (erstes Filter) erzeugt linear polarisiertes Licht, ein Analysator (zweites Filter) prüft die Richtung. Dass sich Licht so auslöschen lässt, zeigt: Es schwingt quer." },
  ],
  fragen: [
    {
      frage: "Warum kann man Schall nicht mit Filtern polarisieren?",
      optionen: ["Er schwingt längs zur Ausbreitungsrichtung.", "Er ist viel zu langsam für die Filter.", "Er ist zu leise, um durch Filter zu dringen."],
      richtig: 0,
      erklaerung: "Die Geschwindigkeit und die Lautstärke spielen keine Rolle. Bei einer Längswelle gibt es quer zum Strahl keine Richtung, die ein Filter auswählen könnte.",
    },
    {
      frage: "Was gilt für Lampenlicht direkt aus der Glühlampe?",
      optionen: [
        "Es schwingt nur längs zur Ausbreitung.",
        "Es schwingt quer in rasch wechselnden Richtungen.",
        "Es schwingt quer, aber immer senkrecht.",
      ],
      richtig: 1,
      erklaerung: "Die Atome in der Glühwendel strahlen unabhängig voneinander, mit allen Richtungen quer zum Strahl. Deshalb änderte ein Filter allein nichts.",
    },
  ],
};

const L_REIHE: KursLevel = {
  id: "pol-3-reihe",
  titel: "Schräg gestellt: eine Messreihe",
  sim: "polarisation",
  lernziel: "Du misst, wie die Helligkeit vom Winkel zwischen zwei Filtern abhängt, und findest eine Auftragung, die eine Gerade gibt (eA).",
  anknuepfung: "Parallel kommt viel Licht durch, gekreuzt fast keines. Und dazwischen?",
  aufgabe: "Miss die Helligkeit für mindestens sieben Winkel von Filter 2 zwischen $0^{\\circ}$ und $90^{\\circ}$: übernehmen, am Luxmeter ablesen und sofort eintragen, bevor du weiterdrehst. Finde dann die Auftragung, bei der die Punkte auf einer Geraden liegen.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss sieben oder mehr Winkel von $0^{\\circ}$ bis $90^{\\circ}$: „Messwert übernehmen“, Lux ablesen, eintragen. Finde im „Diagramm“ die Auftragung, die eine Gerade gibt.", regler: ["a3"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 0, lampe: 0, f1: true, a1: 0, f2: false, f3: true, a3: 0, ablesen: 1 }, gesperrt: [...OHNE_MITTE, "f1", "f3", "a1"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["I-a", "I-cos", "I-cos2"], ergebnisVerbergen: true },
  anzeigen: ["pol-lux"],
  ziel: { typ: "kontrollreihe", spalte: "a", von: 0, bis: 90, n: 7, konstant: [], konstantEinstellung: ["a1"], beschreibung: "Sieben abgelesene Werte bei verschiedenen Winkeln zwischen 0° und 90°" },
  tipps: [
    "Stelle den Winkel ein, übernimm den Messwert und lies dann die Zahl am Luxmeter ab.",
    "Verteile die Winkel über den ganzen Bereich, zum Beispiel in Schritten von $15^{\\circ}$.",
    "Sieh dir im „Diagramm“ die drei Auftragungen an. Bei welcher liegen die Punkte ohne Bogen auf der Geraden?",
  ],
  fragen: { nachher: "Die Gerade geht nicht ganz durch den Ursprung. Was misst das Luxmeter, wenn die Filter gekreuzt sind?" },
  verstaendnis: {
    frage: "Du misst die Helligkeit $I$ hinter zwei Filtern bei vielen Winkeln $\\alpha$ zwischen ihnen. Bei welcher Auftragung liegen die Punkte auf einer Geraden?",
    optionen: ["$I$ gegen $(\\cos(\\alpha))^{2}$", "$I$ gegen $\\cos(\\alpha)$", "$I$ gegen $\\alpha$"],
    richtig: 0,
    erklaerung: "Gegen den Winkel und gegen den Kosinus liegen die Punkte auf einem Bogen. Erst gegen das Quadrat des Kosinus wird daraus eine Gerade.",
  },
  kriterien: "Messen am Gerät. Der Achsenabschnitt ist das Restlicht (etwa 2 lx), nicht Licht durch die gekreuzten Filter. Die quantitative Winkelabhängigkeit ist Stoff des erhöhten Niveaus.",
  musterloesung: { messreihe: [0, 15, 30, 45, 60, 75, 90].map((a3) => ({ a3 })) },
};

const E_KOMPONENTE: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e2-komponente",
  titel: "Ein Anteil und sein Quadrat",
  lernziel: "Du erklärst das Gesetz von Malus mit der Komponente der Feldstärke und dem Quadrat für die Helligkeit (eA).",
  anknuepfung: "Die Helligkeit folgt dem Quadrat des Kosinus. Warum gerade das Quadrat?",
  bloecke: [
    { typ: "text", text: "Das Licht hinter Filter 1 schwingt senkrecht, mit der größten Feldstärke $E_{0}$. Filter 2 steht um den Winkel $\\alpha$ gedreht. Es lässt nur den Anteil entlang seiner Richtung durch: die Komponente $E_{0} \\cdot \\cos(\\alpha)$." },
    { typ: "bild", bild: "polarisation-komponente", unterschrift: "Zeigerbild von der Lampe aus gesehen." },
    { typ: "text", text: "Die Helligkeit $I$ (Intensität) ist die Energie, die je Sekunde ankommt, und die Energie des elektrischen Felds wächst mit $E^{2}$, wie bei einer Feder mit dem Quadrat der Dehnung. Halbe Feldstärke bringt also nur ein Viertel der Helligkeit." },
    { typ: "formel", tex: "I = I_{0} \\cdot (\\cos(\\alpha))^{2}", text: "Gesetz von Malus. $I_{0}$ ist die Helligkeit des linear polarisierten Lichts vor dem Filter, in idealen Filtern." },
    { typ: "merke", text: "Ein Filter lässt von linear polarisiertem Licht die Komponente der Feldstärke in seiner Richtung durch: $E = E_{0} \\cdot \\cos(\\alpha)$. Für die Helligkeit gilt $I = I_{0} \\cdot (\\cos(\\alpha))^{2}$. Dabei ist $\\alpha$ der Winkel zwischen Schwingungsrichtung und Filter, $E_{0}$ die Feldstärke und $I_{0}$ die Helligkeit vor dem Filter. Von unpolarisiertem Licht kommt im Ideal die Hälfte durch." },
  ],
  fragen: [
    {
      frage: "Linear polarisiertes Licht trifft ein Filter unter $60^{\\circ}$ zu seiner Schwingungsrichtung. Wie viel Helligkeit kommt im Ideal durch?",
      optionen: ["ein Viertel", "die Hälfte", "ein Drittel"],
      richtig: 0,
      erklaerung: "Die Feldstärke wird auf $\\cos(60^{\\circ}) = 0{,}5$ verkleinert, die Helligkeit mit dem Quadrat davon. Der Winkel selbst geht nicht einfach anteilig ein.",
    },
    {
      frage: "Unpolarisiertes Licht trifft ein einzelnes ideales Filter. Welcher Anteil kommt durch?",
      optionen: ["die Hälfte, unabhängig von der Stellung", "alles, wenn das Filter senkrecht steht", "ein Viertel, egal wie es steht"],
      richtig: 0,
      erklaerung: "Alle Richtungen kommen gleich oft vor. Im Mittel ist $(\\cos(\\alpha))^{2}$ gleich $0{,}5$. Echte Folien schlucken noch etwas mehr.",
    },
  ],
};

const L_VIERTEL: KursLevel = {
  id: "pol-4-viertel",
  titel: "Nur ein Zehntel",
  sim: "polarisation",
  lernziel: "Du berechnest mit dem Gesetz von Malus den Winkel für eine gewünschte Helligkeit (eA).",
  anknuepfung: "Mit dem Gesetz kannst du die Frage umdrehen: Welcher Winkel liefert die Helligkeit, die du willst?",
  aufgabe: "Durch Filter 2 soll genau ein Zehntel der größten Helligkeit kommen, die es hinter beiden Filtern gibt. Rechne den Winkel aus und stelle ihn ein. Das Luxmeter ist abgeklemmt, „Nachmessen“ schließt es an.",
  ablauf: {
    tun: [
      { titel: "Einstellen", text: "Rechne den Winkel aus, bei dem ein Zehntel der größten Helligkeit durchkommt. Stelle Filter 2 darauf und tippe „Nachmessen“.", regler: ["a3"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 0, lampe: 0, f1: true, a1: 0, f2: false, f3: true, a3: 0, messer: false }, gesperrt: [...OHNE_MITTE, "f1", "f3", "a1"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "genugLicht", ist: true, beschreibung: "Nicht zu dunkel: mindestens ein Zehntel" },
      { groesse: "nichtZuHell", ist: true, beschreibung: "Nicht zu hell: höchstens ein Zehntel" },
      { groesse: "nachgemessen", ist: true, beschreibung: "Bei deiner Einstellung nachgemessen" },
    ],
  },
  tipps: [
    "Die größte Helligkeit kommt bei parallelen Filtern an. Die Helligkeit sinkt aber nicht gleichmäßig mit dem Winkel.",
    "Gesucht ist ein Winkel mit $(\\cos(\\alpha))^{2} = 0{,}1$.",
    "Ziehe die Wurzel: $\\cos(\\alpha) \\approx 0{,}32$. Den Winkel liefert die Umkehrfunktion des Kosinus auf dem Taschenrechner.",
  ],
  fragen: { nachher: "Vergleiche mit dem Wert bei $0^{\\circ}$. Warum ist das Verhältnis nicht exakt ein Zehntel? Denk an das Restlicht." },
  verstaendnis: {
    frage: "Licht geht durch zwei Filter. Bei welchem Winkel zwischen ihnen kommt noch die Hälfte der größten Helligkeit durch?",
    optionen: ["bei $45^{\\circ}$", "bei $60^{\\circ}$", "bei $30^{\\circ}$"],
    richtig: 0,
    erklaerung: "$(\\cos(45^{\\circ}))^{2} = 0{,}5$. Bei $60^{\\circ}$ ist es ein Viertel, bei $30^{\\circ}$ drei Viertel.",
  },
  kriterien: "Umkehraufgabe, Winkel etwa 72°. Häufiger Fehler: linear gerechnet (81° für ein Zehntel).",
  musterloesung: { zustand: { a3: 72, nach: einstellungsKennung(normalisiere({ lampe: 0, f1: true, f2: false, f3: true, a1: 0, a3: 72 })) } },
};

const L_X: KursLevel = {
  id: "pol-5-x",
  titel: "Wohin lässt Filter X durch?",
  sim: "polarisation",
  lernziel: "Du bestimmst mit einer eigenen Messreihe die unbekannte Durchlassrichtung eines Filters (gA).",
  anknuepfung: "Am dunkelsten ist es, wenn die Durchlassrichtungen quer stehen. Damit kannst du die Richtung eines unbekannten Filters finden.",
  aufgabe: "Statt Filter 2 steht ein unbekanntes Filter X im Strahl: Seine Skala passt nicht zur Durchlassrichtung. Filter 1 lässt senkrechtes Licht durch. Bei welcher Skalenstellung $\\alpha_{X}$ lässt X dieses Licht am besten durch? Miss mindestens sechs Werte. Gefragt ist die hellste Stellung, nicht die dunkelste.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss mindestens sechs Stellungen von Filter X. Je „Messwert übernehmen“, Helligkeit am Luxmeter ablesen und eintragen.", regler: ["a3"], bild: "pol-lux" },
    ],
    auswerten: "Bei welcher Skalenstellung $\\alpha_{X}$ lässt X das senkrechte Licht am besten durch (hellste Stellung)? Gib den Winkel in Grad ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Stellung von Filter X", "die Stellung von Filter 1", "die Lichtquelle"],
      richtig: 0,
      erklaerung: "Du suchst eine Eigenschaft von X. Filter 1 und die Lampe liefern das bekannte Licht und bleiben gleich.",
    },
    {
      frage: "Woran erkennst du $\\alpha_{X}$ in deinen Werten?",
      optionen: [
        "an der Stelle $90^{\\circ}$ neben der dunkelsten",
        "an der Stelle, an der es am dunkelsten ist",
        "an der Stelle $90^{\\circ}$ neben der halben Helligkeit",
      ],
      richtig: 0,
      erklaerung: "Am dunkelsten steht X quer zum Licht. Bei halber Helligkeit steht es schräg dazu, und $90^{\\circ}$ weiter wieder schräg. Gesucht ist die Stellung, bei der am meisten durchkommt, du darfst also auch direkt die hellste suchen.",
    },
  ],
  setup: { start: { versuch: 0, lampe: 0, f1: true, a1: 0, f2: false, f3: true, x: true, a3: 0, ablesen: 1 }, gesperrt: [...OHNE_MITTE, "f1", "f3", "a1"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["richtung"], ergebnisVerbergen: true },
  anzeigen: ["pol-lux"],
  ziel: { typ: "ergebnis", groesse: "α_X", wert: 35, relTol: 0.08, einheit: "°", auswertung: "richtung", mindest: 6, fehlwerte: [{ wert: 125, meldung: "Das ist die Stellung, bei der am wenigsten durchkommt. Gefragt ist die hellste Stellung." }] },
  tipps: [
    "Miss zuerst grob alle $30^{\\circ}$ und sieh, wo es hell und wo es dunkel ist. Miss dann um die dunkelste Stelle in Schritten von $5^{\\circ}$.",
    "Am dunkelsten ist es, wenn X quer zum Licht steht. Die gesuchte Richtung liegt $90^{\\circ}$ davon entfernt.",
    "Zwei Winkel mit gleicher Helligkeit links und rechts der Dunkelstelle: Ihre Mitte ist die Dunkelstelle. Rechne dann $90^{\\circ}$ dazu oder davon ab.",
  ],
  fragen: { nachher: "Nahe der hellsten und der dunkelsten Stellung ändert sich die Anzeige beim Drehen kaum. Wie findest du die Dunkelstelle trotzdem genau? Vergleiche mit deinem Vorgehen." },
  verstaendnis: {
    frage: "Du bestimmst die Richtung eines unbekannten Filters aus einer Messreihe. Die Lampe wird während der Messreihe etwas heller. Was bewirkt das?",
    optionen: ["Die Messpunkte passen nicht mehr gut zu einer Kurve.", "Die Richtung von Filter X verschiebt sich um 90°.", "Gar nichts, Helligkeit spielt keine Rolle."],
    richtig: 0,
    erklaerung: "Dann gehören die Punkte nicht zur selben Ausgangshelligkeit. Sie streuen um die Kurve, und die bestimmte Richtung wird ungenauer.",
  },
  kriterien: "Toleranz 8 % um 35°. Sinnvoll: Dunkelstelle suchen, dann 90° verrechnen.",
  musterloesung: { messreihe: [0, 30, 60, 90, 125, 150].map((a3) => ({ a3 })) },
};

const L_LASER: KursLevel = {
  id: "pol-z-laser",
  titel: "Ist Laserlicht polarisiert?",
  sim: "polarisation",
  zusatz: true,
  lernziel: "Du prüfst mit einem einzelnen Filter, ob eine Lichtquelle polarisiert ist (gA).",
  anknuepfung: "Beim Lampenlicht half ein Filter allein nichts. Wie ist es beim Laser?",
  aufgabe: "Statt der Lampe steht ein Laser auf der Bank. Prüfe mit Filter 2, ob sein Licht eine Richtung hat. Stelle das Filter so, dass es am dunkelsten ist.",
  ablauf: {
    tun: [
      { titel: "Dunkel stellen", text: "Statt der Lampe steht ein Laser auf der Bank. Drehe Filter 2, beobachte das Luxmeter und stelle es so, dass es am dunkelsten ist.", regler: ["a3"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 0, lampe: 1, f1: false, f2: false, f3: true, a3: 0 }, gesperrt: ["lampe", "f1", "f2", "f3"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "dunkel", ist: true, beschreibung: "Filter 2 soll quer zur Schwingung stehen (auf wenige Grad)" }] },
  tipps: [
    "Drehe das Filter und beobachte, ob sich die Helligkeit ändert.",
    "Sie ändert sich: Das Licht ist polarisiert. Suche die Stellung mit dem kleinsten Wert.",
    "Grenze die Dunkelstelle ein: Finde zwei Winkel mit gleichem Wert, die Mitte dazwischen ist die gesuchte Stellung.",
  ],
  verstaendnis: {
    frage: "Ein Filter steht im Laserstrahl, und du hast die dunkelste Stellung gefunden. In welcher Richtung schwingt das Laserlicht?",
    optionen: ["um $90^{\\circ}$ gedreht zur Filterrichtung", "genau in der Richtung des Filters", "längs, also in Richtung des Strahls"],
    richtig: 0,
    erklaerung: "Am dunkelsten ist es, wenn Schwingung und Durchlassrichtung senkrecht aufeinander stehen.",
  },
  musterloesung: { zustand: { a3: 150 } },
};

const L_DREI: KursLevel = {
  id: "pol-6-drei",
  titel: "Ein drittes Filter dazwischen",
  sim: "polarisation",
  lernziel: "Du erkennst, dass ein Filter zwischen gekreuzten Filtern wieder Licht durchkommen lässt (gA).",
  anknuepfung: "Gekreuzte Filter lassen nichts durch. Nun kommt ein drittes dazwischen. Ein Filter kann doch nur wegnehmen?",
  aufgabe: "Filter 1 steht bei $0^{\\circ}$, Filter 2 bei $90^{\\circ}$: Es ist fast dunkel. Du schiebst das Mittelfilter bei $45^{\\circ}$ dazwischen. Wie viel kommt dann an? Zum Vergleich: Hinter Filter 1 allein sind es etwa $322\\,\\mathsf{lx}$.",
  ablauf: {
    vermuten: "Filter 1 steht bei $0^{\\circ}$, Filter 2 bei $90^{\\circ}$, es ist fast dunkel. Du schiebst ein Mittelfilter bei $45^{\\circ}$ dazwischen. Filter 1 allein gäbe etwa $322\\,\\mathsf{lx}$.",
    tun: [
      { titel: "Einschieben", text: "Schiebe das Mittelfilter in den Strahl.", regler: ["f2"], bild: "pol-lux", bis: [{ groesse: "f2", ist: true, beschreibung: "Schiebe das Mittelfilter in den Strahl" }] },
      { titel: "Drehen", text: "Stelle das Mittelfilter auf $45^{\\circ}$ und lies das Luxmeter ab.", regler: ["a2"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 0, lampe: 0, f1: true, a1: 0, f2: false, a2: 0, f3: true, a3: 90 }, gesperrt: ["lampe", "f1", "f3", "a1", "a3"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Mit dem Mittelfilter bei 45° zeigt das Luxmeter, verglichen mit Filter 1 allein, …",
      optionen: ["fast genauso viel wie Filter 1 allein", "ungefähr halb so viel wie Filter 1 allein", "weniger als die Hälfte, aber nicht null"],
      richtig: 2,
    },
    versuch: [
      { groesse: "f2", ist: true, beschreibung: "Schiebe das Mittelfilter in den Strahl" },
      { groesse: "a2", wert: 45, tol: 3, beschreibung: "Stelle das Mittelfilter auf 45°" },
    ],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Das Mittelfilter hebt die Wirkung von Filter 1 auf, das Licht ist wieder unpolarisiert.",
        "Jedes Filter lässt eine Komponente durch und gibt dem Licht seine eigene Richtung.",
        "Ein Teil des Lichts läuft um Filter 2 herum, wenn davor eine Folie sitzt.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Dann wäre es egal, wie du das Mittelfilter drehst. Stelle es auf 0° und sieh, ob noch Licht durch Filter 2 kommt.",
        null,
        "Der Strahl läuft geradeaus durch alle Folien. Denk an die Richtung, mit der das Licht hinter dem Mittelfilter schwingt.",
      ],
      erklaerung: "Hinter dem Mittelfilter schwingt das Licht unter $45^{\\circ}$. Dieses Licht hat eine Komponente in Richtung von Filter 2, also kommt ein Teil durch. Der Lattenzaun-Gedanke, ein Filter nehme nur weg, reicht nicht: Es dreht auch die Richtung.",
    },
  },
  tipps: [
    "Schalte das Mittelfilter ein und stelle es auf $45^{\\circ}$. Sieh auf die Anzeige.",
    "Verfolge das Licht Filter für Filter: Welche Richtung hat es nach jedem?",
    "Nach Filter 1 senkrecht. Welche Komponente davon passt durch ein Filter bei $45^{\\circ}$, und in welcher Richtung schwingt das Licht dann?",
  ],
  verstaendnis: {
    frage: "Ein Mittelfilter steht zwischen Filtern bei $0^{\\circ}$ und $90^{\\circ}$. Du stellst es auf $0^{\\circ}$. Was zeigt das Luxmeter?",
    optionen: ["wieder fast nichts", "ungefähr so viel wie bei $45^{\\circ}$", "die volle Helligkeit von Filter 1"],
    richtig: 0,
    erklaerung: "Bei $0^{\\circ}$ ändert das Mittelfilter nichts an der Richtung. Filter 2 steht weiter quer dazu.",
  },
  kriterien: "Zentrale Fehlvorstellung: Filter wirken wie ein Lattenzaun und nehmen nur weg.",
  musterloesung: { zustand: { f2: true, a2: 45 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const E_ANTEIL: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e7-anteil",
  titel: "Anteil für Anteil",
  lernziel: "Du erklärst mit einem Zeigerbild, warum ein schräges Filter zwischen gekreuzten Filtern Licht durchlässt (gA).",
  anknuepfung: "Mit dem Mittelfilter kommt wieder Licht an. Verfolge an Pfeilen, was von der Schwingung nach jedem Filter übrig ist.",
  bloecke: [
    { typ: "text", text: "Zeichne die Schwingung als Pfeil. Trifft sie schräg auf ein Filter, fällst du vom Ende des Pfeils ein Lot auf die Durchlassrichtung. Das Stück bis zum Lot ist der Anteil, der durchkommt." },
    { typ: "bild", bild: "polarisation-anteil", unterschrift: "Von der Lampe aus gesehen. Grau: die Schwingung davor. Orange: der Anteil, der durchkommt." },
    { typ: "text", text: "Senkrecht schwingendes Licht hat in waagerechter Richtung keinen Anteil. Hinter dem Mittelfilter schwingt das Licht aber schräg, und davon gibt es einen waagerechten Anteil." },
    { typ: "merke", text: "Von schräg schwingendem Licht lässt ein Filter den Anteil in seiner Durchlassrichtung durch. Danach schwingt es in dieser Richtung, und davon passt wieder ein Anteil zum letzten Filter. Darum kommt mit einem schrägen Filter zwischen gekreuzten Filtern wieder Licht durch." },
  ],
  fragen: [
    {
      frage: "Filter 1 lässt senkrecht durch, Filter 2 waagerecht. Ein drittes, schräges Filter steht hinter Filter 2 statt zwischen beiden. Was kommt am Ende an?",
      optionen: ["fast kein Licht", "so viel wie mit dem Filter in der Mitte", "mehr als mit dem Filter in der Mitte"],
      richtig: 0,
      erklaerung: "Schon hinter Filter 2 ist fast nichts mehr übrig. Ein Filter dahinter kann davon nur einen Anteil durchlassen, die Reihenfolge zählt also.",
    },
  ],
};

const E_DREI: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e3-drei",
  titel: "Jedes Filter setzt neu an",
  lernziel: "Du berechnest die Helligkeit hinter mehreren Filtern schrittweise (eA).",
  anknuepfung: "Hinter jedem Filter hat das Licht dessen Richtung. Damit lässt sich Schritt für Schritt rechnen.",
  bloecke: [
    { typ: "text", text: "Rechne von Filter zu Filter. Nur der Winkel zwischen der Richtung des Lichts und dem nächsten Filter zählt. Die Vorgeschichte ist vergessen." },
    { typ: "bild", bild: "polarisation-kette", unterschrift: "Drei Filter: Ideale Filter, Licht hinter Filter 1 ist $100\\,\\%$." },
    { typ: "formel", tex: "I = I_{0} \\cdot (\\cos(45^{\\circ}))^{2} \\cdot (\\cos(45^{\\circ}))^{2} = \\frac{I_{0}}{4}", text: "Gekreuzte Filter mit Mittelfilter bei $45^{\\circ}$. $I_{0}$ ist die Helligkeit hinter dem ersten Filter, die Filter sind ideal." },
    { typ: "text", text: "Echte Folien schlucken zusätzlich etwa ein Fünftel. Deshalb hast du statt $80\\,\\mathsf{lx}$ nur etwa $53\\,\\mathsf{lx}$ gemessen. Davon sind $2\\,\\mathsf{lx}$ Restlicht. Von den $320\\,\\mathsf{lx}$ hinter Filter 1 kommen an:" },
    { typ: "text", text: "$320 \\cdot 0{,}8 \\cdot 0{,}5 \\cdot 0{,}8 \\cdot 0{,}5 \\approx 51$ (in Lux)" },
    { typ: "merke", text: "Hinter jedem Filter schwingt das Licht in dessen Richtung. Bei mehreren Filtern multiplizierst du für jedes Paar mit $(\\cos(\\alpha))^{2}$, wobei $\\alpha$ der Winkel zum vorherigen Licht ist. Darum lässt ein drittes Filter zwischen gekreuzten wieder Licht durch." },
  ],
  fragen: [
    {
      frage: "Filter bei $0^{\\circ}$, $30^{\\circ}$ und $60^{\\circ}$: Wie viel von $I_{0}$ (Licht hinter dem ersten) kommt am Ende an?",
      optionen: ["$(\\cos(30^{\\circ}))^{2} \\cdot (\\cos(30^{\\circ}))^{2}$", "$(\\cos(60^{\\circ}))^{2}$ allein", "$(\\cos(30^{\\circ}))^{2} + (\\cos(30^{\\circ}))^{2}$"],
      richtig: 0,
      erklaerung: "Jeder Schritt ist $30^{\\circ}$, die Faktoren werden multipliziert. Der direkte Winkel zwischen erstem und letztem Filter zählt nicht.",
    },
  ],
};

const L_MITTE: KursLevel = {
  id: "pol-7-mitte",
  titel: "Halb so hell wie am besten",
  sim: "polarisation",
  lernziel: "Du berechnest, wie die Helligkeit hinter drei Filtern vom Mittelfilter abhängt (eA).",
  anknuepfung: "Bei $45^{\\circ}$ kommt Licht durch die gekreuzten Filter. Geht noch mehr, oder geht genau die Hälfte?",
  aufgabe: "Filter 1 und 2 bleiben gekreuzt. Miss zuerst beim Mittelfilter auf $45^{\\circ}$ („Nachmessen“ schließt das Luxmeter an) und halbiere den Wert. Finde dann eine Stellung des Mittelfilters mit halb so viel Licht und miss dort nach. Probieren ist erlaubt, prüfe deinen Winkel mit dem Gesetz von Malus.",
  ablauf: {
    tun: [
      { titel: "Vergleichswert", text: "Das Mittelfilter steht auf $45^{\\circ}$. Tippe „Nachmessen“ und halbiere den angezeigten Wert.", regler: [], bild: "pol-lux" },
      { titel: "Halbieren", text: "Stelle das Mittelfilter so, dass halb so viel Licht ankommt wie bei $45^{\\circ}$, und tippe „Nachmessen“. Prüfe den Winkel mit dem Gesetz von Malus.", regler: ["a2"], bild: "pol-lux" },
    ],
  },
  setup: { start: { zeiger: true, versuch: 0, lampe: 0, f1: true, a1: 0, f2: true, a2: 45, f3: true, a3: 90, messer: false }, gesperrt: ["lampe", "f1", "f2", "f3", "a1", "a3"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "mitteGenugLicht", ist: true, beschreibung: "Nicht zu dunkel: mindestens halb so hell wie bei 45°" },
      { groesse: "mitteNichtZuHell", ist: true, beschreibung: "Nicht zu hell: höchstens halb so hell wie bei 45°" },
      { groesse: "nachgemessen", ist: true, beschreibung: "Bei deiner Einstellung nachgemessen" },
    ],
  },
  tipps: [
    "Rechne für das Mittelfilter unter $\\beta$ in zwei Schritten: erst von Filter 1 zum Mittelfilter, dann vom Mittelfilter zu Filter 2.",
    "Filter 2 steht bei $90^{\\circ}$, vom Mittelfilter aus fehlen also $90^{\\circ} - \\beta$. Es gilt $I = I_{0} \\cdot (\\cos(\\beta))^{2} \\cdot (\\cos(90^{\\circ} - \\beta))^{2}$.",
    "Bei $45^{\\circ}$ ist $\\frac{I}{I_{0}} = 0{,}25$, gesucht ist also $0{,}125$. Rechne $\\beta = 15^{\\circ}$ und $30^{\\circ}$ aus: Liegt $0{,}125$ dazwischen? Grenze dann weiter ein.",
  ],
  fragen: { nachher: "Gibt es eine zweite Stellung? Finde sie." },
  verstaendnis: {
    frage: "Zwischen zwei gekreuzten Filtern bei $0^{\\circ}$ und $90^{\\circ}$ steht ein Mittelfilter. Bei welcher Stellung kommt am meisten durch?",
    optionen: ["bei $45^{\\circ}$", "bei $90^{\\circ}$", "bei $0^{\\circ}$"],
    richtig: 0,
    erklaerung: "Bei $0^{\\circ}$ oder $90^{\\circ}$ steht es parallel zu einem Filter und quer zum anderen, dann kommt nichts durch. In der Mitte ist das Produkt am größten.",
  },
  kriterien: "Stellungen 22,5° und 67,5°.",
  musterloesung: { zustand: { a2: 22, nach: einstellungsKennung(normalisiere({ lampe: 0, f1: true, f2: true, f3: true, a1: 0, a2: 22, a3: 90 })) } },
};

const L_GLAS: KursLevel = {
  id: "pol-8-glas",
  titel: "Die Spiegelung an der Scheibe",
  sim: "polarisation",
  lernziel: "Du erkennst, dass spiegelndes Licht an Glas teilweise polarisiert ist und ein Filter die Spiegelung schwächen kann (gA).",
  anknuepfung: "Bisher hat erst ein Filter dem Licht eine Richtung gegeben. Ändert auch eine Spiegelung an Glas etwas am Licht?",
  aufgabe: "Lampenlicht fällt unter $56^{\\circ}$ auf eine waagerechte Glasplatte. Im gespiegelten Licht steht Filter 2 auf $90^{\\circ}$ (waagerecht). Du drehst es auf $0^{\\circ}$. Was passiert mit der Helligkeit?",
  ablauf: {
    vermuten: "Lampenlicht fällt unter $56^{\\circ}$ auf eine waagerechte Glasplatte. Im gespiegelten Licht steht Filter 2 auf $90^{\\circ}$ (waagerecht).",
    tun: [
      { titel: "Drehen", text: "Drehe Filter 2 auf $0^{\\circ}$ und beobachte das Luxmeter.", regler: ["a3"], bild: "pol-lux" },
    ],
  },
  setup: { start: { versuch: 1, theta: 56, f3: true, a3: 90 }, gesperrt: ["f3"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-lux"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Filter 2 steht danach bei 0°. Die Helligkeit …",
      optionen: ["bleibt, Spiegelung ist unpolarisiert", "sinkt ungefähr auf die Hälfte", "wird fast null"],
      richtig: 2,
    },
    versuch: [{ groesse: "a3", wert: 0, tol: 3, beschreibung: "Stelle Filter 2 auf 0°" }],
    begruendung: {
      frage: "Was weißt du jetzt über das gespiegelte Licht?",
      optionen: [
        "Es schwingt fast nur noch parallel zur Glasfläche, also waagerecht.",
        "Es schwingt senkrecht zur Glasfläche, weil es von ihr abprallt.",
        "Es hat die gleiche Mischung wie vorher, das Glas hat nur etwas davon geschluckt.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Bei welcher Filterstellung war es hell? Die Skala zeigt: Bei 90° liegt die Durchlassrichtung waagerecht.",
        "Dann würde das Filter in jeder Stellung gleich viel durchlassen. Vergleiche 0° und 90°.",
      ],
      erklaerung: "Glas spiegelt vor allem die Schwingung parallel zu seiner Oberfläche. Unter etwa $56^{\\circ}$ ist die spiegelnde Schwingung fast ganz waagerecht.",
    },
  },
  tipps: [
    "Drehe Filter 2 und beobachte das Luxmeter. Stelle am Ende $0^{\\circ}$ ein.",
    "Überlege, welche Schwingungsrichtung bei $90^{\\circ}$ durchgelassen wird.",
    "Verändere danach den Einfallswinkel: Bei welchem wird die Anzeige mit Filter auf $0^{\\circ}$ am kleinsten?",
  ],
  verstaendnis: {
    frage: "Du willst die Spiegelung auf einem Teich oder einer Tischplatte loswerden. Wie hältst du ein Polarisationsfilter?",
    optionen: ["so, dass es senkrechtes Licht durchlässt", "so, dass es waagerechtes Licht durchlässt", "das ist egal, jede Stellung hilft gleich"],
    richtig: 0,
    erklaerung: "Auf waagerechten Flächen schwingt die Spiegelung waagerecht, also muss das Filter senkrecht durchlassen. An einer senkrechten Scheibe wäre es umgekehrt.",
  },
  kriterien: "Brewster-Winkel wird nicht genannt (eA). Anwendung: Sonnenbrille.",
  musterloesung: { zustand: { a3: 0 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const E_ALLTAG: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e4-alltag",
  titel: "Sonnenbrille und Bildschirm",
  lernziel: "Du erklärst, wie eine Sonnenbrille Blendung schwächt und wie ein Flüssigkristallbildschirm Pixel schaltet (gA).",
  anknuepfung: "Die Spiegelung auf waagerechten Flächen schwingt waagerecht. Genau das nutzt man.",
  bloecke: [
    { typ: "text", text: "Eine polarisierende Sonnenbrille lässt nur senkrechte Schwingung durch. Das grelle Spiegeln auf Wasser, Straße oder Schnee schwingt waagerecht und wird stark geschwächt." },
    { typ: "text", text: "Ein Flüssigkristallbildschirm sitzt zwischen zwei gekreuzten Filtern. Ohne Spannung drehen die Kristalle die Schwingung um $90^{\\circ}$, das Licht kommt durch. Mit Spannung drehen sie nicht, das Pixel bleibt dunkel." },
    { typ: "bild", bild: "polarisation-pixel", unterschrift: "Ein Pixel mit gekreuzten Filtern und Flüssigkristall." },
    { typ: "merke", text: "An Glas oder Wasser gespiegeltes Licht ist teilweise polarisiert. Es schwingt vor allem parallel zur spiegelnden Fläche. Sonnenbrille: Ein senkrechtes Filter schwächt die waagerecht polarisierte Spiegelung. Flüssigkristallbildschirm: Zwischen gekreuzten Filtern dreht der Kristall die Schwingungsrichtung oder nicht. So wird jedes Pixel hell oder dunkel." },
  ],
  fragen: [
    {
      frage: "Du hältst den Kopf mit der Sonnenbrille um $90^{\\circ}$ schief. Was passiert mit der Spiegelung auf dem Wasser?",
      optionen: ["Sie ist plötzlich wieder hell.", "Sie ist genauso stark geschwächt.", "Sie verschwindet ganz und gar."],
      richtig: 0,
      erklaerung: "Die Durchlassrichtung liegt dann waagerecht, genau in Richtung der Spiegelung. Die Brille hilft nur in ihrer richtigen Lage.",
    },
    {
      frage: "Warum wird ein Pixel dunkel, wenn man Spannung anlegt?",
      optionen: [
        "Die Kristalle drehen dann nicht, das Licht trifft quer auf das zweite Filter.",
        "Die Spannung löscht die Hintergrundbeleuchtung an dieser Stelle.",
        "Die Kristalle werden schwarz und verschlucken das ganze Licht.",
      ],
      richtig: 0,
      erklaerung: "Die Kristalle erzeugen kein Licht und verschlucken keins. Sie ändern nur, ob die Schwingungsrichtung zum zweiten Filter passt.",
    },
  ],
};

// ---------------------------------------------------------------- eA: einzelne Photonen

const L_EINZELN: KursLevel = {
  id: "pol-9-einzeln",
  titel: "Ein Photon am schrägen Analysator",
  sim: "polarisation",
  lernziel: "Du erkennst, dass jedes einzelne Photon entweder in Detektor 1 oder in Detektor 2 registriert wird (eA).",
  anknuepfung: "Bisher war Licht eine Welle. Es kommt aber auch in kleinsten Portionen an, den Photonen: Ein Detektor klickt bei jedem. Was macht ein einzelnes?",
  aufgabe: "Jedes Photon ist durch Filter 1 bei $45^{\\circ}$ gegangen. Der Analysator steht bei $0^{\\circ}$: Durchgelassen geht es zu Detektor 1, sonst zu Detektor 2. Was zählen die Detektoren?",
  ablauf: {
    vermuten: "Jedes Photon ist durch Filter 1 bei $45^{\\circ}$ gegangen. Der Analysator steht bei $0^{\\circ}$. Durchgelassen geht es zu Detektor 1, sonst zu Detektor 2.",
    tun: [
      { titel: "Zählen", text: "Lass den Analysator auf $0^{\\circ}$ und wähle 100 Photonen. Tippe „Messung starten“ und lies beide Zähler ab.", regler: ["a3", "n"], bild: "pol-zaehler" },
    ],
  },
  setup: { start: { versuch: 2, quelle: 0, a1: 45, a3: 0, n: 100 }, gesperrt: ["quelle", "a1"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-zaehler"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was wird bei 100 Photonen registriert?",
      optionen: [
        "Beide Detektoren klicken bei jedem Photon mit halber Energie.",
        "Jedes Photon klickt in genau einem Detektor, etwa halb und halb.",
        "Alle Photonen landen in Detektor 1, nur mit halber Energie.",
      ],
      richtig: 1,
    },
    versuch: [
      { groesse: "gezaehlt", ist: true, beschreibung: "Starte die Messung" },
      { groesse: "a3", wert: 0, tol: 1, beschreibung: "Der Analysator soll bei 0° stehen" },
    ],
    begruendung: {
      frage: "Welche Deutung passt zu den Zählern?",
      optionen: [
        "Jedes Photon teilt sich am Würfel in zwei Hälften, die getrennt gezählt werden.",
        "Die Hälfte der Photonen war schon vorher senkrecht, die andere waagerecht, das liest der Würfel ab.",
        "Ein Photon wird nie halb gezählt. Welchen Ausgang es nimmt, ist nur mit Wahrscheinlichkeit festgelegt.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Zähle zusammen: Die beiden Zahlen ergeben genau die Zahl der gesendeten Photonen. Ein Teil von einem Photon wird nie gezählt.",
        "Alle Photonen kamen durch dasselbe Filter bei 45°. Würden manche schon senkrecht sein, wäre das ein anderes Licht. Das prüfst du später.",
        null,
      ],
      erklaerung: "Alle Photonen sind gleich präpariert, und doch geht das eine zu Detektor 1, das andere zu Detektor 2. Nur die Häufigkeit ist vorhersagbar.",
    },
  },
  tipps: [
    "Tippe auf „Messung starten“ und lies beide Zähler ab.",
    "Addiere die beiden Zähler. Vergleiche mit der Zahl der Photonen.",
    "Starte die Messung mehrmals: Die einzelnen Zahlen schwanken, ihre Summe nicht.",
  ],
  verstaendnis: {
    frage: "Einzelne Photonen kommen durch ein Filter bei $45^{\\circ}$. Der Analysator steht auch bei $45^{\\circ}$. Was zählen die Detektoren?",
    optionen: ["fast alle in Detektor 1", "weiterhin halb und halb", "fast alle in Detektor 2"],
    richtig: 0,
    erklaerung: "Zwischen Photon und Analysator ist der Winkel jetzt null: $(\\cos(0^{\\circ}))^{2} = 1$.",
  },
  kriterien: "Aufgegriffene Fehlvorstellungen: halbe Photonen, „jedes Photon hat schon vorher seine Richtung“.",
  musterloesung: {
    zustand: { a3: 0, lauf: 2, gez: zaehlKennung(normalisiere({ versuch: 2, quelle: 0, a1: 45, a3: 0, n: 100, lauf: 2 })) },
    vorhersage: { wahl: 1, begruendung: 2 },
  },
};

const E_WAHRSCHEINLICH: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e5-photon",
  titel: "Präparation und Wahrscheinlichkeit",
  lernziel: "Du beschreibst Präparation und Messung eines Polarisationszustands mit Wahrscheinlichkeiten (eA).",
  anknuepfung: "Die Zähler zeigen Häufigkeiten. Wie passen sie zum Gesetz von Malus?",
  bloecke: [
    { typ: "text", text: "Ein Filter vor der Quelle präpariert jedes Photon: Es hat danach den Zustand „linear polarisiert unter $\\varphi$“. Der Zustand beschreibt, was man für eine Messung vorhersagen kann." },
    { typ: "bild", bild: "polarisation-photon", unterschrift: "Wahrscheinlichkeit für Detektor 1 abhängig vom Winkel." },
    { typ: "formel", tex: "p_{1} = (\\cos(\\alpha - \\varphi))^{2}", text: "Wahrscheinlichkeit, dass ein Photon mit Richtung $\\varphi$ beim Analysator $\\alpha$ in Detektor 1 landet." },
    { typ: "text", text: "Viele Photonen ergeben die Häufigkeit $p_{1}$. Genau daraus entsteht wieder das Gesetz von Malus für die Helligkeit. Nach der Messung ist das Photon neu präpariert, nämlich in Analysatorrichtung." },
    { typ: "merke", text: "Ein Filter präpariert Photonen in einem Zustand. Bei der Messung mit dem Analysator ist nur die Wahrscheinlichkeit $p_{1} = (\\cos(\\alpha - \\varphi))^{2}$ festgelegt. Der Mittelwert über viele Photonen ergibt das Gesetz von Malus." },
  ],
  fragen: [
    {
      frage: "Ein Photon ist unter $30^{\\circ}$ präpariert, der Analysator steht bei $90^{\\circ}$. Wie groß ist $p_{1}$?",
      optionen: ["$0{,}25$", "$0{,}5$", "$0{,}75$"],
      richtig: 0,
      erklaerung: "Der Winkel zwischen Zustand und Analysator ist $60^{\\circ}$, und $(\\cos(60^{\\circ}))^{2} = 0{,}25$.",
    },
  ],
};

const L_P: KursLevel = {
  id: "pol-10-p",
  titel: "Häufigkeiten messen",
  sim: "polarisation",
  lernziel: "Du zeigst mit Einzelphotonen, dass die Häufigkeit in Detektor 1 dem Quadrat des Kosinus folgt (eA).",
  anknuepfung: "Die Formel sagt Häufigkeiten voraus. Prüfe sie, Photon für Photon.",
  aufgabe: "Filter 1 steht auf $0^{\\circ}$. Zähle jeweils $1000$ Photonen für mindestens fünf Analysatorwinkel zwischen $0^{\\circ}$ und $90^{\\circ}$ und übernimm jeden Wert. Die Tabelle rechnet den Anteil $h$ in Detektor 1 aus. Vergleiche diese gemessene Häufigkeit mit der Wahrscheinlichkeit $p_{1}$.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Stelle fünf oder mehr Winkel von $0^{\\circ}$ bis $90^{\\circ}$ ein. Je „Messung starten“, dann „Messwert übernehmen“. Vergleiche den Anteil $h$ mit $p_{1}$.", regler: ["a3"], bild: "pol-zaehler" },
    ],
  },
  setup: { start: { versuch: 2, quelle: 0, a1: 0, a3: 0, n: 1000 }, gesperrt: ["quelle", "a1", "n"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["p-cos2"], ergebnisVerbergen: true },
  anzeigen: ["pol-zaehler"],
  ziel: { typ: "kontrollreihe", spalte: "a", von: 0, bis: 90, n: 5, konstant: [], konstantEinstellung: ["a1"], beschreibung: "Fünf Zählungen bei verschiedenen Winkeln zwischen 0° und 90°" },
  tipps: [
    "Winkel einstellen, Messung starten, warten, dann „Messwert übernehmen“.",
    "Wähle zum Beispiel $0^{\\circ}$, $20^{\\circ}$, $45^{\\circ}$, $70^{\\circ}$ und $90^{\\circ}$.",
    "Im Diagramm steht der Anteil $h$ gegen $(\\cos(\\alpha))^{2}$. Liegen die Punkte auf der Geraden mit der Steigung nahe $1$?",
  ],
  fragen: { nachher: "Zähle bei $45^{\\circ}$ mehrmals mit $1000$ Photonen. Um wie viel schwankt $h$?" },
  verstaendnis: {
    frage: "Warum ergibt $(\\cos(45^{\\circ}))^{2} = 0{,}5$ nicht immer genau $500$ von $1000$ Photonen?",
    optionen: ["Jedes Photon entscheidet sich zufällig, die Zahlen schwanken.", "Die Detektoren zählen nur jedes zweite Photon.", "Manche Photonen teilen sich auf die Detektoren auf."],
    richtig: 0,
    erklaerung: "Wie beim Münzwurf streut das Ergebnis um den Erwartungswert. Die relative Streuung wird mit mehr Photonen kleiner.",
  },
  musterloesung: { messreihe: [0, 20, 45, 70, 90].map((a3) => ({ a3, lauf: 2, gez: zaehlKennung(normalisiere({ versuch: 2, quelle: 0, a1: 0, a3, n: 1000, lauf: 2 })) })) },
};

const L_SUPER: KursLevel = {
  id: "pol-11-super",
  titel: "Schräg oder gemischt?",
  sim: "polarisation",
  lernziel: "Du unterscheidest einen 45°-Zustand von einem Gemisch aus senkrechten und waagerechten Photonen (eA).",
  anknuepfung: "Am Analysator bei $0^{\\circ}$ gehen $45^{\\circ}$-Photonen halb und halb. Sind sie also halb senkrecht und halb waagerecht?",
  aufgabe: "Stelle den Analysator auf $45^{\\circ}$. Zähle zuerst Photonen, die Filter 1 bei $45^{\\circ}$ präpariert hat, dann das Gemisch, in dem jedes Photon schon vorher senkrecht oder waagerecht ist.",
  ablauf: {
    vermuten: "Filter 1 präpariert Photonen bei $45^{\\circ}$. Im Gemisch ist jedes Photon schon vorher senkrecht oder waagerecht. Beides zählst du am Analysator bei $45^{\\circ}$.",
    tun: [
      { titel: "Präpariert", text: "Stelle den Analysator auf $45^{\\circ}$, Photonen „durch Filter 1“. Tippe „Messung starten“.", regler: ["a3"], bild: "pol-zaehler", bis: [{ groesse: "sup45", ist: true, beschreibung: "Zähle die bei 45° präparierten Photonen am Analysator 45°" }] },
      { titel: "Gemisch", text: "Stelle die Photonen auf „Gemisch 0° und 90°“. Der Analysator bleibt auf $45^{\\circ}$. Tippe wieder „Messung starten“.", regler: ["quelle"], bild: "pol-zaehler" },
    ],
  },
  setup: { start: { versuch: 2, quelle: 0, a1: 45, a3: 0, n: 1000 }, gesperrt: ["a1", "n"], schema: false, werkzeuge: [] },
  anzeigen: ["pol-zaehler"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Analysator bei 45°: Was zählst du?",
      optionen: [
        "Präpariert und Gemisch zählen beide halb und halb.",
        "Präpariert: fast alle in Detektor 1, Gemisch: halb und halb.",
        "Präpariert und Gemisch: beide fast alle in Detektor 1.",
      ],
      richtig: 1,
    },
    versuch: [
      { groesse: "sup45", ist: true, beschreibung: "Zähle die bei 45° präparierten Photonen am Analysator 45°" },
      { groesse: "mix45", ist: true, beschreibung: "Zähle das Gemisch am Analysator 45°" },
    ],
    begruendung: {
      frage: "Was folgt daraus für den 45°-Zustand?",
      optionen: [
        "Er ist ein eigener Zustand, zusammengesetzt aus senkrecht und waagerecht, kein Gemisch.",
        "Er ist ein Gemisch aus senkrecht und waagerecht, nur mit mehr senkrechten Photonen.",
        "Er ist gar kein eigener Zustand, die beiden Zähler weichen nur zufällig voneinander ab.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Dann müsste das Gemisch beim Analysator 45° ähnlich zählen wie die präparierten Photonen. Vergleiche beide Messungen.",
        "Starte die Messungen mehrmals: Das Muster bleibt. Was hat das Gemisch, was die 45°-Photonen nicht haben?",
      ],
      erklaerung: "Ein Gemisch gibt bei jedem Winkel halb und halb. Die bei $45^{\\circ}$ präparierten Photonen geben bei $45^{\\circ}$ sicher Detektor 1. Sie sind nicht „halb senkrecht“, sondern in einem eigenen Zustand, der sich aus beiden zusammensetzt. Das nennt man Superposition.",
    },
  },
  tipps: [
    "Stelle den Analysator auf $45^{\\circ}$ und starte die Messung.",
    "Wechsle dann die Photonen auf „Gemisch“ und starte noch einmal.",
    "Vergleiche die Zähler. Ein Gemisch aus zwei Sorten kann man am Winkel $45^{\\circ}$ nicht von halb und halb unterscheiden. Und die präparierten?",
  ],
  verstaendnis: {
    frage: "Ein $45^{\\circ}$-Photon wird mit $0^{\\circ}$ gemessen und landet in Detektor 1. Welchen Zustand hat es danach?",
    optionen: ["linear polarisiert unter $0^{\\circ}$", "weiterhin unter $45^{\\circ}$", "unpolarisiert, ohne jeden Zustand"],
    richtig: 0,
    erklaerung: "Die Messung präpariert neu. Ein folgender Analysator bei $45^{\\circ}$ sieht wieder halb und halb.",
  },
  musterloesung: { zustand: { a3: 45, protokoll: 3 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_SUPER: ErklaerLevel = {
  art: "erklaeren",
  id: "pol-e6-super",
  titel: "Zustand und Superposition",
  lernziel: "Du erklärst, was Superposition bei der Polarisation bedeutet, und grenzt sie von einem Gemisch ab (eA).",
  anknuepfung: "Zwei Lichtsorten, die an einem Analysator gleich aussehen, verhalten sich an einem anderen verschieden.",
  bloecke: [
    { typ: "text", text: "Der Zustand $45^{\\circ}$ lässt sich aus senkrecht und waagerecht zusammensetzen, wie ein Zeiger aus zwei Komponenten. Das nennt man Superposition. Sie ist kein „teils so, teils so“." },
    { typ: "bild", bild: "polarisation-super", unterschrift: "Der schräge Zeiger ist die Summe aus zwei Komponenten." },
    { typ: "formel", tex: "|45^{\\circ}\\rangle = \\frac{1}{\\sqrt{2}} \\left( |0^{\\circ}\\rangle + |90^{\\circ}\\rangle \\right)", text: "Schreibweise für die Superposition. $|45^{\\circ}\\rangle$ liest du als „Zustand $45^{\\circ}$“, die Klammer ist nur ein Name für den Zustand, mit dem man rechnen kann. Die Faktoren $\\frac{1}{\\sqrt{2}}$ quadriert ergeben je $0{,}5$." },
    { typ: "text", text: "Beim Gemisch ist jedes Photon schon vorher senkrecht oder waagerecht. Am Analysator $45^{\\circ}$ geht dann jedes mit $0{,}5$ zu Detektor 1. Bei der Superposition ist es sicher Detektor 1." },
    { typ: "merke", text: "Ein Polarisationszustand kann Superposition anderer Zustände sein. Ein Gemisch ist dagegen eine Mischung vieler Photonen mit festen Zuständen. Erst eine Messung in einer anderen Richtung unterscheidet beide." },
  ],
  fragen: [
    {
      frage: "Woran unterscheidet man den $45^{\\circ}$-Zustand vom Gemisch?",
      optionen: ["an der Messung mit Analysator bei $45^{\\circ}$", "an der Messung mit Analysator bei $0^{\\circ}$", "gar nicht, beide sind gleich"],
      richtig: 0,
      erklaerung: "Bei $0^{\\circ}$ geben beide halb und halb. Bei $45^{\\circ}$ geht der Zustand sicher zu Detektor 1, das Gemisch weiter halb und halb.",
    },
  ],
};

export const KURS: KursDef = {
  beschreibung: "Lampe, Filter und Luxmeter: Licht als Querwelle, drei Filter und Spiegelungen, für erhöhtes Niveau das Gesetz von Malus und einzelne Photonen.",
  leitfrage: "Warum lassen zwei durchsichtige Filter zusammen kein Licht durch, und ein dritter dazwischen doch?",
  antwort: "Licht schwingt quer zur Ausbreitung, und jedes Filter lässt nur den Anteil in seiner Durchlassrichtung durch. Danach schwingt das Licht in dieser Richtung. Bei gekreuzten Filtern ($90^{\\circ}$) bleibt deshalb nichts übrig. Ein schräges Filter dazwischen lässt einen Teil durch und gibt ihm eine neue Richtung, von der wieder ein Anteil zum letzten Filter passt.",
  kapitel: [
    {
      id: "polarisation-richtung",
      titel: "Licht hat eine Richtung",
      lernziel: "Du erkennst, dass Licht eine Querwelle ist und Filter eine Schwingungsrichtung auswählen.",
      frage: "Was tut ein Filter mit dem Licht?",
      fazit: "Lampenlicht hat keine Richtung, ein Filter gibt ihm eine, das Licht schwingt quer. Offen ist, was ein drittes Filter zwischen gekreuzten bewirkt.",
      level: [L_ZWEI, L_EINS, E_WELLE, L_X, L_LASER],
    },
    {
      id: "polarisation-drei",
      titel: "Drei Filter und der Alltag",
      lernziel: "Du erklärst das dritte Filter und kennst Anwendungen der Polarisation.",
      frage: "Wie kann ein zusätzliches Filter wieder Licht durchlassen, und wo nutzt man das?",
      fazit: "Von schräg schwingendem Licht lässt ein Filter den Anteil in seiner Durchlassrichtung durch, danach schwingt es so, und davon passt wieder ein Anteil zum letzten Filter. Spiegelungen sind teilweise polarisiert, und Bildschirme drehen die Richtung gezielt.",
      level: [L_DREI, E_ANTEIL, L_GLAS, E_ALLTAG],
    },
    {
      id: "polarisation-malus",
      titel: "Wie viel kommt durch?",
      lernziel: "Du misst und berechnest die Helligkeit hinter zwei Filtern.",
      frage: "Wie viel Licht lässt ein schräg stehendes Filter durch?",
      fazit: "Es kommt die Komponente der Feldstärke durch, die Helligkeit folgt $(\\cos(\\alpha))^{2}$. Bei mehreren Filtern rechnest du Filter für Filter.",
      niveau: "eA",
      level: [L_REIHE, E_KOMPONENTE, L_VIERTEL, E_DREI, L_MITTE],
    },
    {
      id: "polarisation-photonen",
      titel: "Einzelne Photonen",
      lernziel: "Du beschreibst Polarisation mit Zustand, Wahrscheinlichkeit und Superposition.",
      frage: "Was macht ein einzelnes Photon an einem schrägen Filter?",
      fazit: "Ein Photon wird nie geteilt, sein Ausgang ist zufällig mit $p_{1} = (\\cos(\\alpha - \\varphi))^{2}$. Der Zustand $45^{\\circ}$ ist eine Superposition, kein Gemisch.",
      niveau: "eA",
      level: [L_EINZELN, E_WAHRSCHEINLICH, L_P, L_SUPER, E_SUPER],
    },
  ],
};

export const POL_LEVEL: KursLevel[] = [L_ZWEI, L_EINS, L_REIHE, L_VIERTEL, L_X, L_LASER, L_DREI, L_MITTE, L_GLAS, L_EINZELN, L_P, L_SUPER];
