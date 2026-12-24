// Kurs „Fotoeffekt: Licht in Portionen“ (Jahrgang 13, S6). Leitfrage: Warum zählt beim Licht die Farbe mehr als die Helligkeit?
//   1 Leuchtdioden: Jede Farbe braucht ihre Spannung (gA)
//   2 Wie groß ist eine Portion? h mit LEDs selbst messen (gA), damit ist die Leitfrage für alle beantwortet
//   3 Licht schlägt Elektronen heraus: Hallwachs-Versuch (eA)
//   4 Wie viel Energie bekommt ein Elektron? Vakuum-Fotozelle, Gegenfeldmethode, Einstein-Gerade, Austrittsarbeit (eA)
// In den Messauftrag-Leveln wird die Spannung am Messgerät abgelesen (Zustand `ablesen`), Ablesefehler und Streuung sind an.
// Die Level-Ids „foto-2-grenzspannung“ und „foto-5-wirkungsquantum“ gab es vorher schon, ihre Bedeutung bleibt.
import type { ErklaerLevel, KursDef, KursKapitel, KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
import { K, START, einsatzspannung, grenzspannung, normalisiere } from "./physik";

const tex = (x: number, n: number): string => x.toFixed(n).replace(".", "{,}");
/** Gegenspannung, bei der der Strom auf der Anzeige null ist (auf 0,01 V aufgerundet) */
const ucNull = (filter: number, kathode: number): number => Math.ceil(grenzspannung(normalisiere({ ...START, versuch: 1, filter, kathode })) * 100 - 1e-9) / 100;
/** Spannung an der LED, bei der gerade etwa 0,1 mA fließen */
const uLed = (led: number): number => Math.round(einsatzspannung(normalisiere({ ...START, versuch: 2, led })) * 100) / 100;

const LED_GESPERRT = ["versuch", "ablesefehler", "ablesen"];

// ---------------------------------------------------------------------------------------------------------------- Kapitel 1

const L_FARBEN: KursLevel = {
  id: "foto-led-1-farben",
  titel: "Rot gegen Blau: Welche LED braucht mehr Spannung?",
  sim: "fotoeffekt",
  anknuepfung: "Eine Leuchtdiode wandelt elektrische Energie direkt in Licht um. An ihr kannst du prüfen, ob die Farbe des Lichts etwas mit Energie zu tun hat.",
  lernziel: "Du erkennst, dass eine LED erst ab einer bestimmten Spannung leuchtet und dass diese von ihrer Farbe abhängt.",
  aufgabe: "Drehe bei der roten LED die Spannung langsam hoch, bis sie gerade eben leuchtet (Strom etwa $0{,}10\\,\\mathsf{mA}$). Wähle dann die blaue LED und mach dasselbe.",
  ablauf: {
    vermuten: "Du hast eine rote und eine blaue Leuchtdiode. Jede soll gerade eben leuchten.",
    tun: [
      { titel: "Rote LED", text: "Drehe bei der roten LED die Spannung langsam hoch, bis sie gerade eben leuchtet (Strom etwa $0{,}10\\,\\mathsf{mA}$).", regler: ["Ul"], bild: "ft-messer" },
      { titel: "Blaue LED", text: "Wähle die blaue LED. Stelle die Spannung wieder so ein, dass sie gerade eben leuchtet (Strom etwa $0{,}10\\,\\mathsf{mA}$).", regler: ["led", "Ul"], bild: "ft-messer" },
    ],
  },
  setup: { start: { versuch: 2, led: 0, Ul: 0, ablesefehler: false, ablesen: 0 }, gesperrt: LED_GESPERRT, schema: false, werkzeuge: [] },
  anzeigen: ["ft-messer", "ft-aufbau"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Welche LED braucht mehr Spannung, damit sie gerade eben leuchtet?",
      optionen: ["die rote LED braucht mehr Spannung", "die blaue LED braucht mehr Spannung", "beide brauchen genau gleich viel"],
      richtig: 1,
    },
    begruendung: {
      frage: "Was hast du beobachtet?",
      optionen: [
        "Die blaue LED beginnt erst bei deutlich höherer Spannung zu leuchten.",
        "Beide beginnen bei derselben Spannung, nur die Farbe ist verschieden.",
        "Die blaue LED beginnt früher zu leuchten, weil sie dunkler aussieht.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Vergleiche die Zahlen am Spannungsmesser: Bei welcher Spannung beginnt jede der beiden LEDs?",
        "Wie hell ein Licht wirkt, sagt nichts darüber. Achte darauf, ab welcher Spannung Strom fließt.",
      ],
      erklaerung: "Die blaue LED braucht etwa $0{,}7\\,\\mathsf{V}$ mehr als die rote. Unterhalb ihrer Spannung bleibt jede LED dunkel. Warum das an der Farbe liegt, klärt der nächste Schritt.",
    },
    versuch: [
      { groesse: "led", wert: 3, tol: 0, beschreibung: "Du hast zur blauen LED gewechselt" },
      { groesse: "ledGerade", ist: true, beschreibung: "Die blaue LED leuchtet gerade eben (etwa 0,1 mA)" },
    ],
  },
  tipps: [
    "Schau beim Drehen auf den Strommesser: Er zeigt lange fast nichts an und steigt dann plötzlich.",
    "Gerade eben leuchtet die LED, wenn etwa $0{,}10\\,\\mathsf{mA}$ fließen. Mit den Tasten „+“ und „−“ stellst du in Schritten von $0{,}01\\,\\mathsf{V}$ nach.",
    "Bei Rot liegt diese Stelle unter $2\\,\\mathsf{V}$, bei Blau deutlich darüber. Such zwischen $2{,}4\\,\\mathsf{V}$ und $2{,}6\\,\\mathsf{V}$.",
  ],
  fragen: { vorher: "Kostet blaues Licht mehr Energie als rotes, oder ist das egal?", nachher: "Um wie viel Volt unterscheiden sich die beiden Spannungen, bei denen die LEDs zu leuchten beginnen?" },
  kriterien: "Fehlvorstellung „eine LED leuchtet bei jeder Spannung, nur schwächer“: Unterhalb der Einsatzspannung fließt praktisch kein Strom.",
  musterloesung: { zustand: { led: 3, Ul: uLed(3) }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_PORTION: ErklaerLevel = {
  art: "erklaeren",
  id: "foto-led-2-portion",
  titel: "Elektron rein, Licht raus",
  anknuepfung: "Die blaue LED braucht mehr Spannung als die rote. Spannung steht für Energie, die jedes Elektron bekommt.",
  lernziel: "Du formulierst die Vermutung: Jedes Elektron gibt seine Energie als eine Portion Licht ab, und diese Portion ist bei blauem Licht größer.",
  bloecke: [
    { typ: "text", text: "Fließt ein Elektron durch eine Spannung $U$, bekommt es die Energie $e \\cdot U$. Dabei ist $e$ die Ladung eines Elektrons, die Elementarladung." },
    { typ: "text", text: "In der LED gibt das Elektron diese Energie an einer Grenzschicht ab. Sie verlässt die LED als Licht. Die LED ist also ein Energiewandler." },
    { typ: "text", text: "Wir vermuten: Jedes Elektron macht daraus genau eine Portion Licht." },
    { typ: "bild", bild: "fotoeffekt-led", unterschrift: "Wähle eine Farbe: Frequenz und Wellenlänge des Lichts, das die LED aussendet." },
    { typ: "text", text: "Licht hat eine Frequenz $f = \\frac{c}{\\lambda}$, wobei $c$ die Lichtgeschwindigkeit und $\\lambda$ die Wellenlänge ist. Blaues Licht hat eine größere Frequenz als rotes." },
    { typ: "merke", text: "Vereinfacht gilt: Ein Elektron gibt seine Energie als eine Portion Licht ab, ein Photon. Ein Photon ist kein Kügelchen, sondern die kleinste Portion, in der Licht Energie abgibt. Ungefähr gilt $E_{\\mathrm{Photon}} = e \\cdot U_{\\mathrm{E}}$, wobei $U_{\\mathrm{E}}$ die Spannung ist, ab der die LED leuchtet." },
  ],
  fragen: [
    {
      frage: "Die blaue LED beginnt bei höherer Spannung zu leuchten als die rote. Was folgt, wenn die Vermutung stimmt?",
      optionen: ["Ein blaues Photon hat mehr Energie als ein rotes.", "Die blaue LED sendet mehr Photonen als die rote.", "Ein rotes Photon hat mehr Energie als ein blaues."],
      richtig: 0,
      erklaerung: "Die Spannung bestimmt die Energie je Elektron und damit die Energie je Photon. Die Zahl der Photonen hängt vom Strom ab, nicht von der Spannung an der Schwelle.",
    },
  ],
};

const L_HELLER: KursLevel = {
  id: "foto-led-3-heller",
  titel: "Mehr Spannung, mehr Licht?",
  sim: "fotoeffekt",
  anknuepfung: "Ein Photon je Elektron, so die Vermutung. Was passiert dann, wenn du viel mehr Elektronen durch die LED schickst?",
  lernziel: "Du unterscheidest die Zahl der Photonen (Helligkeit) von der Energie eines Photons (Farbe).",
  aufgabe: "Die rote LED leuchtet gerade eben. Erhöhe die Spannung, bis mindestens $5\\,\\mathsf{mA}$ fließen. Beobachte Helligkeit und Farbe.",
  ablauf: {
    vermuten: "Die rote LED leuchtet gerade eben.",
    tun: [
      { titel: "Hochdrehen", text: "Erhöhe die Spannung, bis mindestens $5\\,\\mathsf{mA}$ fließen. Beobachte Helligkeit und Farbe. Den Strom findest du im Reiter „Messgeräte“.", regler: ["Ul"] },
    ],
  },
  setup: { start: { versuch: 2, led: 0, Ul: uLed(0), ablesefehler: false, ablesen: 0 }, gesperrt: [...LED_GESPERRT, "led"], schema: false, werkzeuge: [] },
  anzeigen: ["ft-messer"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du erhöhst die Spannung weit über die Einsatzspannung. Was passiert mit dem Licht der roten LED?",
      optionen: ["Es wird heller und bleibt dabei rot.", "Es wird heller und dabei bläulicher.", "Es bleibt gleich hell und wird gelb."],
      richtig: 0,
    },
    begruendung: {
      frage: "Wie passt das zur Vermutung mit den Photonen?",
      optionen: [
        "Mehr Strom heißt mehr Elektronen und damit mehr Photonen. Jedes hat dieselbe Energie.",
        "Mehr Strom heißt schnellere Elektronen. Jedes Photon bekommt deshalb mehr Energie.",
        "Mehr Strom erwärmt die LED. Deshalb werden aus wenigen Photonen viele kleine.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Die Farbe blieb beim Hochdrehen gleich. Mehr Energie je Portion hätte sie verändert.",
        "Die Farbe blieb gleich, auch bei viel Strom. Aus einer Portion werden nicht viele kleine.",
      ],
      erklaerung: "Die Helligkeit zählt die Photonen je Sekunde. Die Farbe gehört zur Energie eines Photons. Diese wird von der LED selbst festgelegt und nicht durch mehr Strom.",
    },
    versuch: [{ groesse: "ledHell", ist: true, beschreibung: "Durch die LED fließen mindestens 5 mA" }],
  },
  tipps: [
    "Vergleiche, was sich beim Weiterdrehen ändert: die Helligkeit, die Farbe oder beides?",
    "Der Strom steigt schon bei kleinen Schritten stark an. Erhöhe um wenige Hundertstel Volt und lies den Strommesser.",
    "Stelle etwa $2{,}1\\,\\mathsf{V}$ ein. Dann fließen deutlich mehr als $5\\,\\mathsf{mA}$.",
  ],
  fragen: { vorher: "Was bedeutet „heller“, wenn Licht aus Portionen besteht?" },
  kriterien: "Fehlvorstellung „helleres Licht besteht aus energiereicheren Portionen“.",
  musterloesung: { zustand: { Ul: 2.1 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 2

const L_H_LED: KursLevel = {
  id: "foto-3-h-led",
  titel: "Selbst messen: die Konstante h mit Leuchtdioden",
  sim: "fotoeffekt",
  messauftrag: true,
  anknuepfung: "Blaues Licht hat die höhere Frequenz und die höhere Einsatzspannung. Ist die Energie eines Photons sogar proportional zur Frequenz?",
  lernziel: "Du misst die Einsatzspannungen verschiedener LEDs, trägst sie gegen die Frequenz auf und bestimmst aus der Steigung die Konstante h.",
  aufgabe: "Vermutung: Doppelte Frequenz heißt doppelte Energie, also $E = h \\cdot f$. Die Zahl $h$ kennst du noch nicht. Plane eine Messung mit den LEDs, miss mindestens vier und bestimme $h$ in $\\mathsf{J \\cdot s}$. Zehnerpotenzen tippst du mit „e“. Aus $4 \\cdot 10^{-7}$ wird 4e-7.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Stelle bei mindestens vier LEDs die Spannung so ein, dass sie gerade eben leuchten, immer beim selben Strom. Übernimm jeweils den Messwert und trag die Spannung ein.", regler: ["led", "Ul"], bild: "ft-messer" },
    ],
    auswerten: "Bestimme aus der Auswertung $h$ in $\\mathsf{J \\cdot s}$. Zehnerpotenzen tippst du mit „e“. Aus $4 \\cdot 10^{-7}$ wird 4e-7.",
  },
  setup: { start: { versuch: 2, led: 0, Ul: 0, ablesefehler: true, ablesen: 1 }, gesperrt: LED_GESPERRT, schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["UE-f-h"], ergebnisVerbergen: true },
  anzeigen: ["ft-messer"],
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Farbe der LED", "die Strombegrenzung der Quelle", "den Messbereich am Messgerät"],
      richtig: 0,
      erklaerung: "Du willst wissen, wie die Spannung von der Frequenz abhängt. Die Frequenz änderst du nur mit der LED.",
    },
    {
      frage: "Was hältst du bei allen Messungen gleich?",
      optionen: ["den Strom, bei dem du abliest", "die Spannung am Netzgerät", "die Farbe der LED"],
      richtig: 0,
      erklaerung: "„Gerade eben leuchtet“ braucht ein festes Maß, sonst vergleichst du ungleiche Zustände. Die Spannung ist ja das, was du misst, und die Farbe ist das, was du änderst.",
    },
    {
      frage: "Was trägst du gegeneinander auf?",
      optionen: ["Spannung gegen Frequenz", "Spannung gegen Wellenlänge", "Spannung gegen 1 durch Frequenz"],
      richtig: 0,
      erklaerung: "Geprüft wird, ob die Energie $e \\cdot U_{\\mathrm{E}}$ proportional zur Frequenz ist. Gegen die Wellenlänge oder gegen 1 durch die Frequenz aufgetragen ergäbe sich keine Gerade.",
    },
  ],
  ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.08, einheit: "J·s", auswertung: "UE-f-h", mindest: 4 },
  tipps: [
    "Stelle bei jeder LED die Spannung so ein, dass etwa $0{,}10\\,\\mathsf{mA}$ fließen. Dann übernimm die Messung und trage die Spannung vom Messgerät ein.",
    "Aus $e \\cdot U_{\\mathrm{E}} = h \\cdot f$ folgt $U_{\\mathrm{E}} = \\frac{h}{e} \\cdot f$. Die Steigung der Geraden ist also $\\frac{h}{e}$.",
    "Die Steigung steht in $\\mathsf{\\frac{V}{PHz}}$. Es gilt $h = \\text{Steigung} \\cdot 10^{-15} \\cdot e$ mit $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
  ],
  fragen: { vorher: "Wo ungefähr schneidet die Gerade die Spannungsachse, wenn die Vermutung genau stimmt?", nachher: "Lösche die Tabelle und lies alle LEDs bei etwa $1\\,\\mathsf{mA}$ ab. Was ändert sich an der Steigung, was am Achsenabschnitt?" },
  verstaendnis: {
    frage: "Warum ist die Einsatzspannung einer LED selbst nicht scharf festgelegt?",
    optionen: [
      "Ab wann eine LED „leuchtet“, ist eine Festlegung: Sie hängt vom gewählten Ablesestrom ab.",
      "Jede LED ist verschieden hell, und die Helligkeit ändert die Energie eines Photons.",
      "Der Ablesefehler von 0,02 V am Spannungsmesser ist viel größer als alles andere.",
    ],
    richtig: 0,
    erklaerung: "Auch ein perfektes Messgerät würde hier nicht helfen: Die Kennlinie knickt nicht scharf, sie steigt allmählich. Die Helligkeit einer LED ändert die Energie eines Photons nicht. Liest du bei allen LEDs beim selben Strom ab, verschiebt sich die Gerade, die Steigung bleibt fast gleich.",
  },
  kriterien: "Messauftrag: Die Spannung wird am Messgerät abgelesen, Ablesefehler und Streuung sind an. Mindestens vier LEDs, Ergebnis innerhalb von 8 % vom Literaturwert. Ein Achsenabschnitt von etwa $-0{,}1\\,\\mathsf{V}$ ist normal und verfälscht die Steigung nicht.",
  musterloesung: { messreihe: K.leds.map((_, i) => ({ versuch: 2, led: i, Ul: uLed(i) })) },
};

const E_PHOTON: ErklaerLevel = {
  art: "erklaeren",
  id: "foto-3-photon",
  titel: "Die Energie eines Photons",
  anknuepfung: "Deine Messpunkte liegen auf einer Geraden. Jetzt kannst du sagen, was eine Portion Licht wert ist.",
  lernziel: "Du erklärst das Photonenmodell und rechnest mit E = h · f.",
  bloecke: [
    { typ: "text", text: "Deine Gerade zeigt: Die Energie je Photon wächst proportional zur Frequenz. Dass sie knapp unter null beginnt, liegt an der Festlegung „gerade eben leuchten“. Auf die Steigung wirkt sich das kaum aus." },
    { typ: "formel", tex: "E = h \\cdot f", text: "$E$: Energie eines Photons, $f$: Frequenz des Lichts, $h$: plancksches Wirkungsquantum mit $h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$" },
    { typ: "bild", bild: "fotoeffekt-photon", unterschrift: "Ändere Farbe und Helligkeit: Was wird größer, die Portion oder die Zahl der Portionen?" },
    { typ: "text", text: "Solche Energien sind winzig. Deshalb rechnet man in Elektronenvolt: $1\\,\\mathsf{eV}$ ist die Energie, die ein Elektron bei $1\\,\\mathsf{V}$ bekommt, also $1{,}602 \\cdot 10^{-19}\\,\\mathsf{J}$." },
    { typ: "merke", text: "Licht gibt Energie nur in Portionen ab, den Photonen. Ein Photon hat die Energie $E = h \\cdot f$. Die Farbe bestimmt die Größe der Portion, die Helligkeit die Zahl der Portionen je Sekunde." },
    { typ: "merke", text: "Messung mit Leuchtdioden: Lies bei jeder LED die Einsatzspannung $U_{\\mathrm{E}}$ beim selben Strom ab und trage sie gegen die Frequenz $f$ auf. Die Steigung der Geraden ist $\\frac{h}{e}$." },
  ],
  fragen: [
    {
      frage: "Du verdoppelst die Frequenz des Lichts. Was passiert mit der Energie eines Photons?",
      optionen: ["Sie verdoppelt sich.", "Sie bleibt gleich groß.", "Sie vervierfacht sich."],
      richtig: 0,
      erklaerung: "$E = h \\cdot f$ ist eine Proportionalität: Doppelte Frequenz, doppelte Energie. Ein Quadrat kommt darin nicht vor.",
    },
    {
      frage: "Zwei rote Lampen, eine doppelt so hell wie die andere. Was ist bei der helleren anders?",
      optionen: ["Sie sendet je Sekunde mehr Photonen aus.", "Jedes ihrer Photonen hat mehr Energie.", "Ihre Photonen haben eine höhere Frequenz."],
      richtig: 0,
      erklaerung: "Dieselbe Farbe bedeutet dieselbe Frequenz und damit dieselbe Portion. Heller heißt nur: mehr Portionen in jeder Sekunde.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 3

const L_LAMPEN: KursLevel = {
  id: "foto-hw-1-lampen",
  titel: "Welche Lampe entlädt die Zinkplatte?",
  sim: "fotoeffekt",
  anknuepfung: "Eine LED gibt Photonen ab. Kann Licht umgekehrt auch Elektronen aus einem Metall herausholen?",
  lernziel: "Du beobachtest, dass nur ultraviolettes Licht die negativ geladene Zinkplatte entlädt, auch wenn anderes Licht heller ist.",
  aufgabe: "Die frisch geschmirgelte Zinkplatte ist negativ geladen. Prüfe zuerst die Glühlampe bei $100\\,\\%$ Helligkeit, dann die Quecksilberlampe bei $20\\,\\%$. Lass jede ein paar Sekunden leuchten und beobachte den Zeiger.",
  ablauf: {
    vermuten: "Die Zinkplatte ist negativ geladen. Du prüfst eine Glühlampe bei $100\\,\\%$ Helligkeit und eine Quecksilberlampe bei $20\\,\\%$.",
    tun: [
      { titel: "Glühlampe", text: "Wähle die Glühlampe bei $100\\,\\%$ Helligkeit. Lass sie ein paar Sekunden leuchten und beobachte den Zeiger.", regler: ["lampe", "I"] },
      { titel: "Hg-Lampe", text: "Wähle die Quecksilberlampe bei $20\\,\\%$ Helligkeit. Lass sie ein paar Sekunden leuchten und beobachte den Zeiger.", regler: ["lampe", "I"] },
    ],
  },
  setup: { start: { versuch: 0, negativ: true, glas: false, lampe: 0, I: 100 }, gesperrt: ["versuch", "glas"], schema: false, werkzeuge: [] },
  anzeigen: ["ft-aufbau"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Welche Lampe lässt die Ladung der Platte verschwinden?",
      optionen: ["nur die sehr helle Glühlampe", "nur die Quecksilberlampe", "beide Lampen gleich gut"],
      richtig: 1,
    },
    begruendung: {
      frage: "Woran liegt das wohl?",
      optionen: [
        "Nur das ultraviolette Licht reicht aus. Auf die Helligkeit kommt es nicht an.",
        "Die Quecksilberlampe ist heller und liefert deshalb in Summe mehr Energie.",
        "Die Glühlampe erwärmt die Platte und hält die Ladung dadurch darin fest.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Die Quecksilberlampe wirkte auch bei $20\\,\\%$ Helligkeit. Die Glühlampe bei $100\\,\\%$ tat das nicht.",
        "Die Glühlampe wärmt kräftig, die Quecksilberlampe bei $20\\,\\%$ kaum. Trotzdem sank der Zeiger nur bei der zweiten.",
      ],
      erklaerung: "Die Glühlampe kann noch so hell sein, der Zeiger bleibt stehen. Das ultraviolette Licht der Quecksilberlampe hat eine viel höhere Frequenz.",
    },
    versuch: [
      { groesse: "entlaedt", ist: true, beschreibung: "Die Platte verliert gerade Ladung" },
      { groesse: "schwach", ist: true, beschreibung: "Die Helligkeit steht auf höchstens 30 %" },
    ],
  },
  tipps: [
    "Beobachte den Zeiger bei jeder Lampe einige Sekunden lang.",
    "Beide Lampen senden verschiedene Arten von Licht aus. Die Quecksilberlampe sendet auch ultraviolettes Licht aus, die Glühlampe fast keines. Was zählt, die Helligkeit oder die Art des Lichts?",
    "Stelle die Quecksilberlampe auf $20\\,\\%$ und warte, bis der Zeiger sichtbar gesunken ist.",
  ],
  fragen: { vorher: "Eine helle Lampe bringt viel Energie. Reicht das immer, um Elektronen herauszuschlagen?", nachher: "Lade die Platte jetzt positiv und leuchte mit der Quecksilberlampe. Was macht der Zeiger?" },
  kriterien: "Fehlvorstellung „helles Licht reicht immer aus, man muss nur lange genug warten“.",
  musterloesung: { zustand: { lampe: 2, I: 20 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_SCHEIBE: KursLevel = {
  id: "foto-hw-2-fehler",
  zusatz: true,
  titel: "Fehlersuche: Der Zeiger bleibt stehen",
  sim: "fotoeffekt",
  anknuepfung: "Mit ultraviolettem Licht entlädt sich die Platte. Jemand hat den Versuch aufgebaut, aber der Zeiger rührt sich nicht.",
  lernziel: "Du findest durch gezieltes Verändern heraus, welche Ursache die Entladung verhindert.",
  aufgabe: "Die Quecksilberlampe leuchtet, die Platte ist negativ geladen. Trotzdem passiert nichts. Behebe den Fehler und nenne die Ursache. Ändere immer nur eine Sache.",
  ablauf: {
    tun: [
      { titel: "Fehler beheben", text: "Die Quecksilberlampe leuchtet, die Platte ist negativ geladen, trotzdem passiert nichts. Behebe den Fehler. Ändere immer nur eine Sache." },
    ],
  },
  setup: { start: { versuch: 0, negativ: true, glas: true, lampe: 2, I: 100 }, gesperrt: ["versuch"], schema: false, werkzeuge: [] },
  anzeigen: ["ft-aufbau"],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [{ groesse: "entlaedt", ist: true, beschreibung: "Die Platte verliert Ladung" }],
    ursache: {
      frage: "Was hat die Entladung verhindert?",
      optionen: ["Die Lampe war nicht hell genug eingestellt.", "Die Glasscheibe hielt das UV-Licht ab.", "Die Platte hatte die falsche Ladung."],
      richtig: 1,
      erklaerung: "Fensterglas lässt sichtbares Licht durch, aber kein kurzwelliges ultraviolettes Licht. Ohne die Scheibe entlädt sich die Platte sofort, auch bei schwacher Lampe.",
    },
  },
  tipps: [
    "Was liegt zwischen Lampe und Platte, was könnte Licht schlucken?",
    "Prüfe jede Einstellung einzeln: Helligkeit, Ladung, Scheibe. Stelle danach zurück, was nichts bewirkt.",
    "Entferne die Glasscheibe und beobachte den Zeiger.",
  ],
  fragen: { vorher: "Welche drei Dinge könnten hier schuld sein?" },
  kriterien: "Mehrere plausible Ursachen: Helligkeit, Ladungsvorzeichen, Glasscheibe. Nur das Entfernen der Scheibe führt zur Entladung.",
  musterloesung: { zustand: { glas: false }, ursache: 1 },
};

const E_AUSTRITT: ErklaerLevel = {
  art: "erklaeren",
  id: "foto-hw-3-austritt",
  titel: "Ein Photon, ein Elektron",
  anknuepfung: "Nur ultraviolettes Licht entlädt die Platte, helles sichtbares Licht nicht. Das passt zum Photonenmodell.",
  lernziel: "Du erklärst den Hallwachs-Versuch mit Photonen und Austrittsarbeit und benennst, woran das Wellenbild scheitert.",
  bloecke: [
    { typ: "text", text: "Licht, das auf ein Metall trifft, kann Elektronen herausschlagen. Das heißt Fotoeffekt. Jedes Elektron muss dafür eine Mindestenergie aufbringen, die Austrittsarbeit $W_{\\mathrm{A}}$." },
    { typ: "text", text: "Ein Elektron nimmt immer nur ein Photon auf. Reicht dessen Energie $h \\cdot f$ nicht, hilft auch eine zweite Portion nicht weiter. Die Energie verteilt sich als Wärme." },
    { typ: "bild", bild: "fotoeffekt-austritt", unterschrift: "Wähle Metall und Licht: Reicht die Energie eines Photons?" },
    { typ: "formel", tex: "h \\cdot f \\geq W_{\\mathrm{A}}", text: "Nur dann werden Elektronen ausgelöst. Die kleinste Frequenz heißt Grenzfrequenz $f_{0} = \\frac{W_{\\mathrm{A}}}{h}$." },
    { typ: "text", text: "Wäre Licht nur eine Welle, müsste auch schwaches sichtbares Licht nach einiger Zeit genug Energie ansammeln. Im Versuch passiert das nie." },
    { typ: "merke", text: "Ob Elektronen austreten, entscheidet allein die Energie eines Photons $h \\cdot f$ im Vergleich zur Austrittsarbeit $W_{\\mathrm{A}}$. Helleres Licht löst mehr Elektronen aus, aber nur wenn jedes Photon ausreicht." },
    { typ: "merke", text: "Hallwachs-Versuch: Eine negativ geladene Zinkplatte am Elektroskop entlädt sich unter ultraviolettem Licht, auch wenn es schwach ist. Helles sichtbares Licht reicht dafür nicht, Fensterglas hält das ultraviolette Licht ab, und eine positive Platte bleibt geladen." },
  ],
  fragen: [
    {
      frage: "Die Platte ist positiv geladen und wird mit UV-Licht bestrahlt. Warum entlädt sie sich nicht?",
      optionen: ["Die ausgelösten Elektronen werden von der Platte zurückgezogen.", "UV-Licht kann aus einer positiven Platte keine Elektronen lösen.", "Die Photonen werden von der positiven Ladung abgestoßen."],
      richtig: 0,
      erklaerung: "Elektronen werden auch hier ausgelöst, aber die positive Platte zieht die negativen Teilchen sofort wieder an. Licht ist ungeladen und wird nicht abgestoßen.",
    },
    {
      frage: "Sehr helles rotes Licht trifft lange auf Zink. Was passiert?",
      optionen: ["Es werden keine Elektronen ausgelöst.", "Nach einiger Zeit treten Elektronen aus.", "Es treten sofort viele Elektronen aus."],
      richtig: 0,
      erklaerung: "Ein rotes Photon hat weniger Energie als die Austrittsarbeit von Zink. Viele zu kleine Portionen ergeben für ein einzelnes Elektron keine große.",
    },
  ],
  kriterien: "Aufgegriffen: „Lange genug warten sammelt die Energie an“ und „positive Ladung stößt Licht ab“.",
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 4

const ZELLE_GESPERRT = ["versuch", "kathode", "ablesefehler", "ablesen"];

const L_GRENZ: KursLevel = {
  id: "foto-2-grenzspannung",
  titel: "Die Gegenspannung finden, bei der der Fotostrom null wird",
  sim: "fotoeffekt",
  anknuepfung: "Jetzt willst du wissen, wie viel Energie die herausgeschlagenen Elektronen mitbringen. In der Vakuum-Fotozelle bremst eine Gegenspannung sie auf dem Weg zur Anode.",
  lernziel: "Du bestimmst die Gegenspannung, die auch die schnellsten Elektronen gerade noch aufhält.",
  aufgabe: "Grünes Licht löst aus der Cäsium-Platte (Kathode) Elektronen. Erreichen sie die zweite Elektrode (Anode), misst du den Fotostrom. Erhöhe die Gegenspannung, bis der Strom gerade null wird, nicht weiter. Diese Spannung heißt Grenzspannung.",
  ablauf: {
    tun: [
      { titel: "Grenze suchen", text: "Erhöhe die Gegenspannung, bis der Fotostrom gerade null wird, nicht weiter.", regler: ["Uc"], bild: "ft-messer" },
    ],
  },
  setup: { start: { versuch: 1, filter: 3, kathode: 0, I: 100, Uc: 0, ablesefehler: false, ablesen: 1 }, gesperrt: [...ZELLE_GESPERRT, "filter", "I"], schema: false, werkzeuge: ["strommesser", "teilchen"] },
  anzeigen: ["ft-messer", "ft-teilchen"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "fotostromNull", ist: true, beschreibung: "Der Fotostrom ist null" },
      { groesse: "ucZuUg", wert: 1, tol: 0.06, beschreibung: "Der Strom ist gerade erst null geworden (zu weit? Dann dreh zurück)" },
    ],
  },
  tipps: [
    "Die Gegenspannung bremst die Elektronen. Je größer sie ist, desto weniger kommen an der Anode an.",
    "Schau auf den Strom: Er wird kleiner und erreicht bei einer bestimmten Spannung null. In der Teilchen-Ansicht kehren dann alle um.",
    "Probiere Spannungen zwischen $0{,}2\\,\\mathsf{V}$ und $0{,}5\\,\\mathsf{V}$ und stelle mit „+“ und „−“ in Schritten von $0{,}01\\,\\mathsf{V}$ nach.",
  ],
  fragen: { vorher: "Die Elektronen haben verschieden viel Energie. Welche kommen gegen die Gegenspannung am längsten durch?" },
  verstaendnis: {
    frage: "Was sagt die Gegenspannung aus, bei der der Strom gerade null wird?",
    optionen: ["Wie viel Energie die schnellsten Elektronen haben.", "Wie viele Elektronen je Sekunde austreten.", "Wie groß die Austrittsarbeit des Metalls ist."],
    richtig: 0,
    erklaerung: "Die schnellsten Elektronen schaffen gerade noch das Feld: $E_{\\mathrm{max}} = e \\cdot U_{\\mathrm{G}}$. Wie viele Elektronen austreten, zeigt die Stromstärke ohne Gegenspannung. Die Austrittsarbeit folgt erst aus mehreren Messungen.",
  },
  kriterien: `Gegenspannung als Maß für die größte Energie der Elektronen. Musterlösung $U_{\\mathrm{G}} \\approx ${tex(ucNull(3, 0), 2)}\\,\\mathsf{V}$ (die Grenzspannung ist $${tex(grenzspannung(normalisiere({ ...START, versuch: 1, filter: 3, kathode: 0 })), 3)}\\,\\mathsf{V}$).`,
  musterloesung: { zustand: { Uc: ucNull(3, 0) } },
};

const L_DIMMEN: KursLevel = {
  id: "foto-gf-helligkeit",
  titel: "Halbes Licht, halbe Spannung?",
  sim: "fotoeffekt",
  anknuepfung: "Du kennst jetzt die nötige Gegenspannung für die grüne Linie. Was ändert sich, wenn die Lampe schwächer leuchtet?",
  lernziel: "Du überprüfst, dass die größte Energie der Elektronen nicht von der Helligkeit abhängt.",
  aufgabe: "Stelle die Helligkeit auf höchstens $50\\,\\%$. Suche dann erneut die Gegenspannung, bei der der Strom gerade null wird, und vergleiche mit vorher.",
  ablauf: {
    vermuten: "Grünes Licht löst Elektronen aus der Kathode. Die Lampe leuchtet mit $100\\,\\%$ Helligkeit.",
    tun: [
      { titel: "Dimmen", text: "Stelle die Helligkeit auf höchstens $50\\,\\%$.", regler: ["I"], bild: "ft-messer" },
      { titel: "Grenze suchen", text: "Erhöhe die Gegenspannung, bis der Strom gerade null wird, nicht weiter. Vergleiche mit der Grenzspannung von vorher.", regler: ["Uc"], bild: "ft-messer" },
    ],
  },
  setup: { start: { versuch: 1, filter: 3, kathode: 0, I: 100, Uc: 0, ablesefehler: false, ablesen: 1 }, gesperrt: [...ZELLE_GESPERRT, "filter"], schema: false, werkzeuge: ["strommesser", "teilchen"] },
  anzeigen: ["ft-messer", "ft-teilchen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du halbierst die Helligkeit der Lampe. Wie groß ist dann die nötige Gegenspannung?",
      optionen: ["Sie bleibt etwa gleich groß.", "Sie wird etwa halb so groß.", "Sie wird etwa doppelt so groß."],
      richtig: 0,
    },
    begruendung: {
      frage: "Warum ist das so?",
      optionen: [
        "Jedes Elektron bekommt ein Photon gleicher Energie. Nur die Zahl sinkt.",
        "Jedes Elektron bekommt weniger Energie. Dafür sind es genauso viele.",
        "Die Lampe wird rötlicher. Dadurch hat jedes Photon weniger Energie.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Dann müsste der Strom schon bei kleinerer Gegenspannung null werden. Das war nicht so.",
        "Der Filter lässt weiter dieselbe Linie durch. Die Farbe ändert sich beim Dimmen nicht.",
      ],
      erklaerung: "Weniger Licht bedeutet weniger Photonen und deshalb weniger Strom. Die Energie eines Photons und damit die größte Energie der Elektronen bleibt gleich.",
    },
    versuch: [
      { groesse: "gedimmt", ist: true, beschreibung: "Die Helligkeit ist höchstens 50 %" },
      { groesse: "fotostromNull", ist: true, beschreibung: "Der Fotostrom ist null" },
      { groesse: "ucZuUg", wert: 1, tol: 0.06, beschreibung: "Der Strom ist gerade erst null geworden (zu weit? Dann dreh zurück)" },
    ],
  },
  tipps: [
    "Vergleiche Stromstärke und Gegenspannung getrennt: Was wird bei weniger Licht kleiner, was bleibt?",
    "Bei null Volt kannst du sehen, dass der Strom mit der Helligkeit sinkt. Bei der Gegenspannung achte nur darauf, wo er null wird.",
    "Stelle die Helligkeit auf $40\\,\\%$ und suche die Stelle wie vorher.",
  ],
  fragen: { vorher: "Weniger Licht: Haben die Elektronen dann weniger Schwung?" },
  kriterien: "Fehlvorstellung „mehr Licht, schnellere Elektronen“.",
  musterloesung: { zustand: { I: 50, Uc: ucNull(3, 0) }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const L_FARBE: KursLevel = {
  id: "foto-gf-farbe",
  titel: "Grün gegen Violett: Was macht die Farbe?",
  sim: "fotoeffekt",
  anknuepfung: "Die Helligkeit ändert die Grenzspannung nicht. Und die Farbe des Lichts?",
  lernziel: "Du beobachtest, dass die Grenzspannung bei Licht größerer Frequenz größer ist.",
  aufgabe: "Die Gegenspannung für grünes Licht kennst du. Wähle jetzt den Filter für violettes Licht ($404{,}7\\,\\mathsf{nm}$) und suche wieder die Grenzspannung.",
  ablauf: {
    vermuten: "Die Grenzspannung für grünes Licht kennst du schon.",
    tun: [
      { titel: "Filter", text: "Wähle den Filter für violettes Licht ($404{,}7\\,\\mathsf{nm}$).", regler: ["filter"], bild: "ft-messer" },
      { titel: "Grenze suchen", text: "Erhöhe die Gegenspannung, bis der Strom gerade null wird, nicht weiter. Vergleiche mit grünem Licht.", regler: ["Uc"], bild: "ft-messer" },
    ],
  },
  setup: { start: { versuch: 1, filter: 3, kathode: 0, I: 100, Uc: 0, ablesefehler: false, ablesen: 1 }, gesperrt: [...ZELLE_GESPERRT, "I"], schema: false, werkzeuge: ["strommesser", "teilchen"] },
  anzeigen: ["ft-messer", "ft-teilchen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du wechselst von grünem zu violettem Licht. Wie groß ist dann die Grenzspannung?",
      optionen: ["Sie bleibt etwa gleich groß.", "Sie wird deutlich größer.", "Sie wird deutlich kleiner."],
      richtig: 1,
    },
    begruendung: {
      frage: "Wie erklärst du deine Beobachtung?",
      optionen: [
        "Ein violettes Photon hat mehr Energie. Den Elektronen bleibt mehr Bewegungsenergie.",
        "Violettes Licht löst mehr Elektronen aus. Zusammen drücken sie stärker zur Anode.",
        "Die violette Linie ist schwächer. Deshalb braucht jedes Elektron mehr Gegenspannung.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Mehr Elektronen machen den Strom größer, aber keines schneller. Du hast das beim Dimmen gesehen.",
        "Eine schwächere Linie bedeutet nur weniger Photonen. Die Helligkeit hatte die Grenzspannung nicht verändert.",
      ],
      erklaerung: "Die Grenzspannung misst die Energie der schnellsten Elektronen. Violettes Licht hat die größere Frequenz und damit die größere Portion. Die Zahl der Elektronen und die Helligkeit ändern daran nichts.",
    },
    versuch: [
      { groesse: "filter", wert: 1, tol: 0, beschreibung: "Der Filter für violettes Licht (404,7 nm) ist eingesetzt" },
      { groesse: "fotostromNull", ist: true, beschreibung: "Der Fotostrom ist null" },
      { groesse: "ucZuUg", wert: 1, tol: 0.06, beschreibung: "Der Strom ist gerade erst null geworden (zu weit? Dann dreh zurück)" },
    ],
  },
  tipps: [
    "Vergleiche die neue Stelle mit der vom grünen Licht: Liegt sie höher oder tiefer?",
    "Grünes Licht brauchte weniger als $0{,}5\\,\\mathsf{V}$. Bei violettem Licht musst du viel weiter drehen.",
    "Suche zwischen $1{,}0\\,\\mathsf{V}$ und $1{,}3\\,\\mathsf{V}$ und stelle mit „+“ und „−“ in Schritten von $0{,}01\\,\\mathsf{V}$ nach.",
  ],
  fragen: { vorher: "Welches Licht hat die größere Frequenz, grünes oder violettes?" },
  kriterien: "Erst die Beobachtung, dann Einsteins Gleichung. Fehlvorstellung „die Farbe ändert nur die Zahl der Elektronen“.",
  musterloesung: { zustand: { filter: 1, Uc: ucNull(1, 0) }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_EINSTEIN: ErklaerLevel = {
  art: "erklaeren",
  id: "foto-gf-einstein",
  titel: "Einsteins Gleichung",
  anknuepfung: "Die Helligkeit ändert die Grenzspannung nicht, die Farbe dagegen deutlich. Woher kommt also die Energie der Elektronen?",
  lernziel: "Du stellst die Energiebilanz des Fotoeffekts auf und liest ihre Gerade.",
  bloecke: [
    { typ: "text", text: "Die Energie eines Elektrons kommt von einem einzigen Photon. Ein Teil davon, die Austrittsarbeit $W_{\\mathrm{A}}$, ist nötig, um das Metall zu verlassen. Den schnellsten Elektronen bleibt der ganze Rest als Bewegungsenergie: $E_{\\mathrm{max}} = e \\cdot U_{\\mathrm{G}}$." },
    { typ: "formel", tex: "e \\cdot U_{\\mathrm{G}} = h \\cdot f - W_{\\mathrm{A}}", text: "Gleichung von Einstein: $U_{\\mathrm{G}}$ Grenzspannung, $e$ Elementarladung, $f$ Frequenz, $W_{\\mathrm{A}}$ Austrittsarbeit" },
    { typ: "text", text: "Teile durch $e$, dann steht da $U_{\\mathrm{G}} = \\frac{h}{e} \\cdot f - \\frac{W_{\\mathrm{A}}}{e}$, eine Gerade in $f$. In echten Zellen verschiebt eine Spannung zwischen den beiden Metallen die Gerade, die Steigung bleibt." },
    { typ: "bild", bild: "fotoeffekt-gerade", unterschrift: "Wechsle das Metall: Was bleibt an der Geraden gleich, was verschiebt sich?" },
    { typ: "merke", text: "Die Grenzspannung $U_{\\mathrm{G}}$ ist die Gegenspannung, bei der der Fotostrom gerade null wird. Dann gilt für die schnellsten Elektronen $E_{\\mathrm{max}} = e \\cdot U_{\\mathrm{G}}$." },
    { typ: "merke", text: "Die Einstein-Gerade hat für jedes Metall dieselbe Steigung $\\frac{h}{e}$. Der Achsenabschnitt $-\\frac{W_{\\mathrm{A}}}{e}$ und die Grenzfrequenz $f_{0} = \\frac{W_{\\mathrm{A}}}{h}$ hängen vom Metall ab." },
  ],
  fragen: [
    {
      frage: "Du wechselst die Kathode zu einem Metall mit größerer Austrittsarbeit. Was passiert mit der Geraden?",
      optionen: ["Sie verschiebt sich nach unten.", "Sie wird dabei steiler.", "Sie verschiebt sich nach oben."],
      richtig: 0,
      erklaerung: "Die Steigung ist $\\frac{h}{e}$ und hängt nicht vom Metall ab. Eine größere Austrittsarbeit zieht bei jeder Frequenz gleich viel ab, also liegt die Gerade tiefer.",
    },
  ],
};

const L_GERADE: KursLevel = {
  id: "foto-5-wirkungsquantum",
  titel: "Selbst messen: die Einstein-Gerade",
  sim: "fotoeffekt",
  messauftrag: true,
  anknuepfung: "Einsteins Gleichung sagt eine Gerade voraus. Ob die Elektronen sich wirklich daran halten, kann nur die Messung zeigen.",
  lernziel: "Du misst die Grenzspannung für mehrere Linien und bestimmst aus der Steigung das plancksche Wirkungsquantum.",
  aufgabe: "Prüfe Einsteins Gerade an der Cäsium-Zelle und bestimme $h$ in $\\mathsf{J \\cdot s}$. Plane die Messung und miss für mindestens vier Linien die Grenzspannung, also die Gegenspannung, bei der der Strom gerade null wird. Zehnerpotenzen tippst du mit „e“.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Suche für mindestens vier Filter die Gegenspannung, bei der der Strom gerade null wird. Übernimm jeweils den Messwert und trag die abgelesene Spannung ein.", regler: ["filter", "Uc"], bild: "ft-messer" },
    ],
    auswerten: "Bestimme aus der Auswertung $h$ in $\\mathsf{J \\cdot s}$. Zehnerpotenzen tippst du mit „e“.",
  },
  setup: { start: { versuch: 1, filter: 0, kathode: 0, I: 100, Uc: 0, ablesefehler: true, ablesen: 1 }, gesperrt: [...ZELLE_GESPERRT, "I"], schema: false, werkzeuge: ["strommesser", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["UG-f-h"], ergebnisVerbergen: true },
  anzeigen: ["ft-messer"],
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["den Filter", "die Kathode", "die Helligkeit der Lampe"],
      richtig: 0,
      erklaerung: "Die Gerade beschreibt, wie die Spannung von der Frequenz abhängt. Die Frequenz änderst du mit dem Filter.",
    },
    {
      frage: "Wann liest du den Spannungsmesser ab?",
      optionen: ["wenn der Strom gerade null wird", "wenn der Strom am größten ist", "bei stets derselben Spannung"],
      richtig: 0,
      erklaerung: "Nur an der Stelle, an der der Strom gerade verschwindet, gleicht die Spannung die Energie der schnellsten Elektronen genau aus.",
    },
    {
      frage: "Was trägst du gegeneinander auf?",
      optionen: ["Grenzspannung gegen Frequenz", "Grenzspannung gegen Wellenlänge", "Strom gegen Gegenspannung"],
      richtig: 0,
      erklaerung: "Die Gleichung $U_{\\mathrm{G}} = \\frac{h}{e} \\cdot f - \\frac{W_{\\mathrm{A}}}{e}$ ist nur in $f$ eine Gerade.",
    },
  ],
  ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.06, einheit: "J·s", auswertung: "UG-f-h", mindest: 4 },
  tipps: [
    "Suche bei jedem Filter die Spannung, bei der der Strom gerade null wird. Übernimm die Messung und trage die abgelesene Spannung ein.",
    "Es gilt $U_{\\mathrm{G}} = \\frac{h}{e} \\cdot f - \\frac{W_{\\mathrm{A}}}{e}$. Die Steigung der Geraden ist $\\frac{h}{e}$.",
    "Die Steigung steht in $\\mathsf{\\frac{V}{PHz}}$. Es gilt $h = \\text{Steigung} \\cdot 10^{-15} \\cdot e$ mit $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$.",
  ],
  fragen: { vorher: "Du trägst die Grenzspannung gegen die Frequenz auf. Welche Form erwartest du?", nachher: "Wo schneidet deine Gerade die Frequenzachse, und was bedeutet diese Frequenz?" },
  verstaendnis: {
    frage: "Was erschwert die Messung am meisten?",
    optionen: [
      "Der Strom läuft sehr flach gegen null, die Stelle ist schwer zu treffen.",
      "Die Frequenzen der Linien der Lampe schwanken von Messung zu Messung.",
      "Die Helligkeit der Lampe verschiebt jede Grenzspannung verschieden stark.",
    ],
    richtig: 0,
    erklaerung: "Nahe der Grenzspannung ändert sich der winzige Strom kaum. Deshalb streuen die abgelesenen Werte. In echten Zellen kommt noch ein kleiner Untergrundstrom dazu. Viele Linien und eine Ausgleichsgerade mitteln das aus.",
  },
  kriterien: "Messauftrag: Ablesen am Spannungsmesser, Ablesefehler und Streuung sind an. Ergebnis innerhalb von 6 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
  musterloesung: { messreihe: K.linien.map((_, i) => ({ versuch: 1, filter: i, kathode: 0, Uc: ucNull(i, 0) })) },
};

const L_MATERIAL: KursLevel = {
  id: "foto-6-material-x",
  titel: "Wie groß ist die Austrittsarbeit von Material X?",
  sim: "fotoeffekt",
  anknuepfung: "Steigung und Konstante h gehören zum Licht. Der Achsenabschnitt verrät etwas über das Metall.",
  lernziel: "Du bestimmst die Austrittsarbeit eines unbekannten Kathodenmaterials aus dem Achsenabschnitt der Einstein-Geraden.",
  aufgabe: "Die Kathode besteht aus dem unbekannten Material X. Miss für mindestens vier Linien die Grenzspannung, also die Gegenspannung, bei der der Strom gerade null wird. Bestimme daraus die Austrittsarbeit $W_{\\mathrm{A}}$ in Elektronenvolt.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Suche für mindestens vier Filter die Gegenspannung, bei der der Strom gerade null wird. Übernimm jeweils den Messwert und trag die abgelesene Spannung ein.", regler: ["filter", "Uc"], bild: "ft-messer" },
    ],
    auswerten: "Bestimme aus der Auswertung die Austrittsarbeit $W_{\\mathrm{A}}$ von Material X in $\\mathsf{eV}$.",
  },
  setup: { start: { versuch: 1, filter: 0, kathode: 3, I: 100, Uc: 0, ablesefehler: true, ablesen: 1 }, gesperrt: [...ZELLE_GESPERRT, "I"], schema: false, werkzeuge: ["strommesser", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["UG-f-W"], ergebnisVerbergen: true },
  anzeigen: ["ft-messer"],
  ziel: { typ: "ergebnis", groesse: "W_A", wert: K.kathoden[3]!.W * K.e, relTol: 0.08, einheit: "J", anzeige: { einheit: "eV", faktor: 1 / K.e }, auswertung: "UG-f-W", mindest: 4 },
  tipps: [
    "Suche für mindestens vier Filter die Gegenspannung, bei der der Strom gerade null wird, und übernimm jede Messung.",
    "Der Achsenabschnitt der Geraden ist $-\\frac{W_{\\mathrm{A}}}{e}$. Er steht in Volt.",
    "Eine Austrittsarbeit von $1\\,\\mathsf{eV}$ entspricht einem Achsenabschnitt von $-1\\,\\mathsf{V}$. Übertrage das auf deinen Wert.",
  ],
  fragen: { vorher: "Ändert sich die Steigung, wenn du ein anderes Metall nimmst?" },
  verstaendnis: {
    frage: "Warum ist der Achsenabschnitt meist unsicherer als die Steigung?",
    optionen: [
      "Man verlängert die Gerade weit über die Messpunkte hinaus bis zu null Frequenz.",
      "Die Ablesefehler werden bei Linien mit kleinerer Frequenz immer größer.",
      "Der Achsenabschnitt hängt davon ab, wie hell die Lampe beim Messen ist.",
    ],
    richtig: 0,
    erklaerung: "Die Messwerte liegen weit rechts. Kleine Fehler der Steigung wirken sich bei null Frequenz stark aus, weil die Gerade dort nur verlängert ist.",
  },
  kriterien: "Ergebnis innerhalb von 8 % von $2{,}1\\,\\mathsf{eV}$.",
  musterloesung: { messreihe: K.linien.map((_, i) => ({ versuch: 1, filter: i, kathode: 3, Uc: ucNull(i, 3) })) },
};

const KAPITEL: KursKapitel[] = [
  {
    id: "foto-k1-led",
    titel: "Licht aus der Leuchtdiode",
    lernziel: "Du vermutest, dass Licht seine Energie in Portionen abgibt, deren Größe von der Farbe abhängt.",
    frage: "Warum braucht eine blaue LED mehr Spannung als eine rote?",
    fazit: "Jede LED leuchtet erst ab ihrer Einsatzspannung, und mehr Strom macht sie nur heller, nicht andersfarbig. Offen ist, wie die Energie je Portion genau mit der Frequenz zusammenhängt.",
    level: [L_FARBEN, E_PORTION, L_HELLER],
  },
  {
    id: "foto-k2-h",
    titel: "Wie groß ist eine Portion?",
    lernziel: "Du bestimmst h mit LEDs und rechnest mit E = h · f.",
    frage: "Wie groß ist die Energie eines Photons?",
    fazit: "Die Energie eines Photons ist $E = h \\cdot f$, und du hast $h$ selbst gemessen. Offen ist, ob Licht auch beim Aufnehmen so portioniert wirkt.",
    level: [L_H_LED, E_PHOTON],
  },
  {
    id: "foto-k3-hallwachs",
    titel: "Licht schlägt Elektronen heraus",
    niveau: "eA",
    lernziel: "Du deutest den Fotoeffekt mit Photonen und Austrittsarbeit.",
    frage: "Kann Licht Elektronen aus einem Metall holen, und welches Licht?",
    fazit: "Nur Licht mit genügend großer Frequenz löst Elektronen aus, weil jedes Elektron nur ein Photon nimmt. Offen ist, wie schnell die Elektronen dann sind.",
    level: [L_LAMPEN, L_SCHEIBE, E_AUSTRITT],
  },
  {
    id: "foto-k4-gegenfeld",
    titel: "Die Energie der Elektronen",
    niveau: "eA",
    lernziel: "Du bestimmst h und die Austrittsarbeit mit der Gegenfeldmethode.",
    frage: "Wie viel Energie bekommt ein Elektron aus dem Licht?",
    fazit: "Es gilt $e \\cdot U_{\\mathrm{G}} = h \\cdot f - W_{\\mathrm{A}}$: Die Steigung gehört zum Licht, der Achsenabschnitt zum Metall. Damit ist die Deutung des Fotoeffekts vollständig.",
    level: [L_GRENZ, L_DIMMEN, L_FARBE, E_EINSTEIN, L_GERADE, L_MATERIAL],
  },
];

export const KURS: KursDef = {
  beschreibung: "Du misst an Leuchtdioden und an der Fotozelle, wie Licht seine Energie in Portionen abgibt.",
  leitfrage: "Warum zählt beim Licht die Farbe mehr als die Helligkeit?",
  antwort: "Licht gibt Energie nur in Portionen ab, den Photonen. Ein Photon hat die Energie $E = h \\cdot f$, deshalb bestimmt die Farbe (die Frequenz), wie groß die Portion ist. Helleres Licht derselben Farbe bedeutet nur mehr Portionen in jeder Sekunde. Die Konstante $h \\approx 6{,}6 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$ liest du aus der Steigung einer Messgeraden.",
  kapitel: KAPITEL,
};

/** Alle Simulations-Level des Kurses (Verzeichnis der Simulationen und Selbsttest) */
export const FOTO_LEVEL: KursLevel[] = KAPITEL.flatMap((k) => k.level).filter((l): l is KursLevel => !("art" in l));
