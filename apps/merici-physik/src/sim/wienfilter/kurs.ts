// Kurs „Wien-Filter und Massenspektrometer“: eine Untersuchung zur Frage, wie man Atome nach ihrer Masse sortiert.
//   1 Zwei Kräfte auf einen Strahl (gA): elektrisches Feld, Vorhersage zum Magnetfeld, Erklär-Seite zu beiden Kräften
//   2 Geradeaus durch beide Felder (gA): Strahl gerade stellen, Vorhersage schnellere Elektronen, Bedingung v = E/B, Filter mit Blende
//   3 Wie schnell sind die Elektronen? (gA): Messauftrag mit verdeckter Beschleunigungsspannung, Vorhersage am Spektrometer mit Neon, Erklär-Seite zur Masse
//   4 Das Massenspektrometer (eA): Vorhersage doppeltes Feld, Halbkreis, Isotope trennen, unbekannte Probe (Messauftrag), Spektren deuten
// Vereinfachung im Modell: Beide Felder wirken nur zwischen den Platten und dort überall gleich stark (keine Randfelder).
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K, U_ATOM, spulenB, tempo } from "./physik";

/** verdeckte Geschwindigkeit im Messauftrag (m/s) */
export const WIEN_V = tempo(K.geheimUB);
/** Masse des häufigsten Ions der unbekannten Probe (kg) */
export const WIEN_M = 23.985 * U_ATOM;

/** Kondensatorspannung, bei der Elektronen der Geschwindigkeit v bei Spulenstrom I geradeaus fliegen (auf 10 V gerastet) */
const geradeU = (v: number, I: number) => Math.round((v * spulenB(I) * K.d) / 10) * 10;

const ROEHRE_FEST = ["versuch", "geheim", "quelle", "blende"];
const SPEKTRO_FEST = ["versuch", "probe"];

const L_EFELD: KursLevel = {
  id: "wien-1-efeld",
  titel: "Ablenken mit dem Kondensator",
  sim: "wienfilter",
  lernziel: "Du erkennst, dass das Feld eines Kondensators einen Elektronenstrahl auf eine gekrümmte Bahn zur positiven Platte lenkt (gA).",
  anknuepfung: "Atome sind viel zu klein für eine Waage. Aber geladene Teilchen lassen sich mit Feldern lenken. Probiere das zuerst mit Elektronen.",
  aufgabe: "Die Elektronenkanone schießt Elektronen waagerecht zwischen zwei Platten. Unten liegt die positive Platte. Stelle die Spannung $U_K$ so ein, dass der Fleck am Schirmende $2\\,\\mathsf{cm}$ unter der Null liegt (auf der Skala $-20\\,\\mathsf{mm}$).",
  ablauf: {
    tun: [{ titel: "Ablenken", text: "Stelle $U_K$ so ein, dass der Fleck am Schirmende $2\\,\\mathsf{cm}$ unter der Null liegt, auf der Skala bei $-20\\,\\mathsf{mm}$.", regler: ["UK"], bild: "wf-schirm" }],
  },
  setup: { start: { versuch: 0, UB: 2000, UK: 0, I: 0 }, gesperrt: [...ROEHRE_FEST, "UB", "I"], werkzeuge: [] },
  anzeigen: ["wf-schirm"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "yMm", wert: -20, tol: 2, beschreibung: "Der Fleck soll 2 cm unter der Null liegen, also bei −20 mm (auf 2 mm genau)" }] },
  tipps: [
    "Schau auf den Weg der Elektronen über den Leuchtschirm, während du die Spannung langsam erhöhst.",
    "Je größer $U_K$, desto stärker das Feld zwischen den Platten und desto größer die Kraft auf jedes Elektron.",
    "Erhöhe $U_K$ in kleinen Schritten, etwa von $200\\,\\mathsf{V}$ aus, und lies den ganzen Schirm ab. Bei $2\\,\\mathsf{cm}$ unter der Null steht die Marke $-20\\,\\mathsf{mm}$.",
  ],
  verstaendnis: {
    frage: "Zwischen den Platten ist die Bahn gekrümmt. Warum?",
    optionen: [
      "Die Kraft zeigt quer zur Bewegung nach unten und bleibt gleich, wie beim waagerechten Wurf.",
      "Die Kraft zeigt immer quer zur Bahn und dreht sich mit ihr, wie bei einer Kreisbewegung.",
      "Die Elektronen werden langsamer und fallen deshalb immer steiler nach unten.",
    ],
    richtig: 0,
    erklaerung: "Die elektrische Kraft hat überall dieselbe Richtung und denselben Betrag. In waagerechter Richtung bleibt die Geschwindigkeit gleich, in senkrechter Richtung wächst sie gleichmäßig. So entsteht eine Parabel. Die Kraft dreht sich nicht mit, und die Elektronen werden nicht langsamer.",
  },
  kriterien: "Phänomen ohne Rechnung: Ablenkung zur positiven Platte, Parabel. Fehlvorstellung: Kreisbahn auch im elektrischen Feld. Musterlösung: $U_K \\approx 270\\,\\mathsf{V}$.",
  musterloesung: { zustand: { UK: 270 } },
};

const L_BFELD: KursLevel = {
  id: "wien-2-bfeld",
  titel: "Vorhersage: die Spulen einschalten",
  sim: "wienfilter",
  lernziel: "Du sagst die Richtung der Ablenkung im Magnetfeld vorher und begründest sie mit der Lorentzkraft (gA).",
  anknuepfung: "Der Kondensator zieht die Elektronen nach unten. Vor und hinter der Röhre stehen aber noch zwei Spulen.",
  aufgabe: "Die Platten sind spannungsfrei. Die Spulen erzeugen ein Magnetfeld, das aus dem Bild auf dich zu zeigt. Wohin wandert der Fleck? Lege dich fest, stelle dann den Spulenstrom auf $0{,}07\\,\\mathsf{A}$ und begründe.",
  ablauf: {
    vermuten: "Die Platten sind spannungsfrei. Die Spulen erzeugen ein Magnetfeld, das aus dem Bild auf dich zu zeigt.",
    tun: [{ titel: "Spulen an", text: "Stelle den Spulenstrom auf $0{,}07\\,\\mathsf{A}$ und beobachte den Fleck.", regler: ["I"], bild: "wf-schirm" }],
  },
  setup: { start: { versuch: 0, UB: 2000, UK: 0, I: 0 }, gesperrt: [...ROEHRE_FEST, "UB", "UK"], schema: true, werkzeuge: [] },
  anzeigen: ["wf-schirm"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du schaltest den Spulenstrom ein. Was passiert mit dem Fleck?",
      optionen: ["Er wandert nach oben.", "Er wandert nach unten.", "Er bleibt, wo er ist."],
      richtig: 0,
    },
    versuch: [{ groesse: "I", wert: 0.07, tol: 0.005, beschreibung: "Stelle den Spulenstrom auf 0,07 A" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Lorentzkraft steht quer zu Bewegung und Feld, hier zeigt sie für Elektronen nach oben.",
        "Das Magnetfeld zieht die Elektronen wie ein Magnet in seine eigene Richtung.",
        "Das Magnetfeld wirkt nur auf ruhende Ladungen und drückt sie zur oberen Platte.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Das Feld zeigt auf dich zu. Ist der Fleck auf dich zu gewandert oder in eine andere Richtung?", "Ruhende Ladungen spüren im Magnetfeld keine Kraft. Was tun die Elektronen in der Röhre?"],
      erklaerung: "Auf bewegte Ladungen wirkt im Magnetfeld die Lorentzkraft. Sie steht senkrecht zur Geschwindigkeit und senkrecht zum Feld. Für Elektronen findest du die Richtung mit der linken Hand.",
    },
  },
  tipps: [
    "Zwei Richtungen sind wichtig: die Bewegung der Elektronen und das Feld. Zeige beide mit den Fingern.",
    "Die Elektronen sind negativ: Nimm die linke Hand. Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung, Mittelfinger zeigt die Kraft.",
    "Daumen nach rechts, Zeigefinger auf dich zu. Wohin zeigt der Mittelfinger der linken Hand?",
  ],
  musterloesung: { zustand: { I: 0.07 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_KRAEFTE: ErklaerLevel = {
  art: "erklaeren",
  id: "wien-3-kraefte",
  titel: "Zwei verschiedene Kräfte",
  lernziel: "Du unterscheidest die elektrische Kraft von der Lorentzkraft (gA).",
  anknuepfung: "Beide Felder lenken die Elektronen ab, hier in entgegengesetzte Richtungen. Aber die Kräfte verhalten sich verschieden.",
  bloecke: [
    { typ: "text", text: "Im Kondensator herrscht ein elektrisches Feld der Stärke $E$. Es übt auf jedes Elektron mit der Ladung $e$ eine Kraft aus. Diese hängt nicht davon ab, wie schnell das Elektron ist." },
    { typ: "formel", tex: "F_{el} = e \\cdot E \\quad \\text{mit} \\quad E = \\frac{U_K}{d}", text: "$U_K$ ist die Spannung zwischen den Platten, $d$ ihr Abstand." },
    { typ: "text", text: "Im Magnetfeld der Flussdichte $B$ wirkt die Lorentzkraft. Sie ist umso größer, je schneller das Elektron ist. Sie steht senkrecht zur Bewegung und zum Feld.\nFür Elektronen nimmst du die linke Hand, Daumen in Flugrichtung. Dasselbe liefert die rechte Hand mit dem Daumen entgegen der Flugrichtung. Der Zeigefinger zeigt in Feldrichtung, der Mittelfinger zeigt die Kraft." },
    { typ: "formel", tex: "F_L = e \\cdot v \\cdot B", text: "Gilt, wenn die Geschwindigkeit $v$ senkrecht zum Magnetfeld steht." },
    { typ: "bild", bild: "wienfilter-einzeln", unterschrift: "Ändere die Geschwindigkeit und vergleiche die beiden Kräfte." },
    { typ: "merke", text: "Die elektrische Kraft $F_{el} = e \\cdot E$ hängt nicht von der Geschwindigkeit ab ($e$: Elementarladung, $E$: elektrische Feldstärke). Die Lorentzkraft $F_L = e \\cdot v \\cdot B$ wächst mit der Geschwindigkeit $v$ und steht senkrecht zu $v$ und zur magnetischen Flussdichte $B$. Ihre Richtung zeigt bei Elektronen der Mittelfinger der linken Hand (Daumen: Bewegung, Zeigefinger: Magnetfeld)." },
  ],
  fragen: [{
    frage: "Elektronen fliegen doppelt so schnell. Was geschieht mit den beiden Kräften, wenn die Felder gleich bleiben?",
    optionen: ["Beide Kräfte werden doppelt so groß.", "Nur die Lorentzkraft wird doppelt so groß.", "Nur die elektrische Kraft wird doppelt so groß."],
    richtig: 1,
    erklaerung: "In $F_{el} = e \\cdot E$ kommt keine Geschwindigkeit vor, in $F_L = e \\cdot v \\cdot B$ schon.",
  }, {
    frage: "Elektronen fliegen nach rechts. Das Magnetfeld zeigt von dir weg in das Bild hinein. Wohin zeigt die Lorentzkraft?",
    optionen: ["nach oben", "nach unten", "zu dir hin"],
    richtig: 1,
    erklaerung: "Die Elektronen sind negativ, also nimmst du die linke Hand: Daumen nach rechts, Zeigefinger in das Bild hinein. Die Kraft steht senkrecht zu beiden, ihre Richtung zeigt der Mittelfinger.",
  }],
};

const L_GERADE: KursLevel = {
  id: "wien-4-gerade",
  titel: "Geradeaus trotz zweier Felder",
  sim: "wienfilter",
  lernziel: "Du gleichst die elektrische Kraft und die Lorentzkraft so ab, dass ein Elektronenstrahl unabgelenkt bleibt (gA).",
  anknuepfung: "Die eine Kraft zieht nach oben, die andere nach unten. Kann man sie gegeneinander ausspielen?",
  aufgabe: "Der Spulenstrom ist fest, der Strahl biegt nach oben und trifft die Platte. Stelle die Spannung $U_K$ so ein, dass der Strahl geradeaus läuft und der Fleck auf der Null liegt.",
  ablauf: {
    tun: [{ titel: "Abgleichen", text: "Stelle $U_K$ so ein, dass der Strahl geradeaus läuft und der Fleck auf der Null liegt. Der Spulenstrom ist fest.", regler: ["UK"], bild: "wf-schirm" }],
  },
  setup: { start: { versuch: 0, UB: 2000, UK: 0, I: 0.4 }, gesperrt: [...ROEHRE_FEST, "UB", "I"], schema: false, werkzeuge: ["spulendaten"] },
  anzeigen: ["wf-schirm"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "yMm", wert: 0, tol: 1, beschreibung: "Der Fleck soll auf der Null liegen (auf 1 mm genau)" }] },
  tipps: [
    "Beobachte, in welche Richtung der Strahl abbiegt, wenn du $U_K$ langsam erhöhst.",
    "Geradeaus läuft er, wenn beide Kräfte auf ein Elektron gleich groß sind.",
    "Erhöhe $U_K$, bis am Schirmende ein Fleck erscheint. Stelle dann in $10\\,\\mathsf{V}$-Schritten nach und schau in die Lupe um die Null.",
  ],
  fragen: { nachher: "Notiere $U_K$ und $I$ und berechne $E$ und $B$ (Gerätedaten). Sind die beiden Zahlen gleich? Müssen sie das sein?" },
  verstaendnis: {
    frage: "Du verdoppelst $U_K$ und den Spulenstrom zugleich. Was macht der gerade Strahl?",
    optionen: ["Er bleibt gerade, weil beide Kräfte im gleichen Maß wachsen.", "Er biegt nach unten, weil die Spannung stärker wirkt als der Strom.", "Er biegt nach oben, weil das Magnetfeld schneller wächst als die Spannung."],
    richtig: 0,
    erklaerung: "Verdoppelst du $U_K$, verdoppelt sich $E$. Verdoppelst du $I$, verdoppelt sich $B$. Die Geschwindigkeit bleibt gleich, also wachsen beide Kräfte um denselben Faktor.",
  },
  kriterien: "Ziel: $U_K \\approx 2240\\,\\mathsf{V}$. Aufgreifen: Zum Geradeausflug müssen nicht die Feldstärken gleich sein (sie haben verschiedene Einheiten), sondern die Kräfte.",
  musterloesung: { zustand: { UK: 2240 } },
};

const E_BEDINGUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "wien-5-bedingung",
  titel: "Die Bedingung für den geraden Weg",
  lernziel: "Du leitest die Bedingung $v = \\frac{E}{B}$ aus dem Kräftegleichgewicht her (gA).",
  anknuepfung: "Nur bei einem Tempo läuft der Strahl gerade, schnellere Elektronen biegen ab. Welches Tempo ist es? Vergleiche mit deiner eigenen Gleichung.",
  bloecke: [
    { typ: "text", text: "Läuft das Elektron geradeaus, heben sich die beiden Kräfte auf. Sie sind gleich groß und entgegengesetzt gerichtet." },
    { typ: "formel", tex: "e \\cdot v \\cdot B = e \\cdot E", text: "Die Ladung $e$ steht auf beiden Seiten und fällt heraus." },
    { typ: "formel", tex: "v = \\frac{E}{B} \\quad \\text{mit} \\quad E = \\frac{U_K}{d}", text: "$E$: elektrische Feldstärke, $B$: magnetische Flussdichte, $U_K$: Spannung zwischen den Platten, $d$: Plattenabstand. Die Einheit passt:\n$1\\,\\mathsf{\\frac{V}{m}} : 1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{m}{s}}$" },
    { typ: "text", text: "Ein Beispiel mit anderen Zahlen:\n$d = 4\\,\\mathsf{cm} = 0{,}04\\,\\mathsf{m}$ und $B = 2\\,\\mathsf{mT} = 0{,}002\\,\\mathsf{T}$\n$E = 800\\,\\mathsf{V} : 0{,}04\\,\\mathsf{m} = 20\\,000\\,\\mathsf{\\frac{V}{m}}$\n$v = E : B = 1 \\cdot 10^{7}\\,\\mathsf{\\frac{m}{s}}$" },
    { typ: "bild", bild: "wienfilter-gleichgewicht", unterschrift: "Hier bleiben die Felder gleich. Ändere nur die Geschwindigkeit." },
    { typ: "merke", text: "In gekreuzten Feldern fliegt nur geradeaus, wer genau die Geschwindigkeit $v = \\frac{E}{B}$ hat ($E$: elektrische Feldstärke, $B$: magnetische Flussdichte). Ladung und Masse kommen darin nicht vor. Schnellere und langsamere Teilchen werden abgelenkt." },
  ],
  fragen: [{
    frage: "Zwischen Platten mit $d = 5\\,\\mathsf{cm}$ liegen $1000\\,\\mathsf{V}$, das Magnetfeld ist $1\\,\\mathsf{mT}$ stark. Welche Geschwindigkeit bleibt unabgelenkt?",
    optionen: ["$2 \\cdot 10^{7}\\,\\mathsf{\\frac{m}{s}}$", "$1 \\cdot 10^{6}\\,\\mathsf{\\frac{m}{s}}$", "$2 \\cdot 10^{5}\\,\\mathsf{\\frac{m}{s}}$"],
    richtig: 0,
    erklaerung: "Rechne zuerst in Grundeinheiten um:\n$d = 0{,}05\\,\\mathsf{m}$ und $B = 0{,}001\\,\\mathsf{T}$\nTeile dann $E = \\frac{U_K}{d}$ durch $B$.",
  }],
};

const L_SCHNELLER: KursLevel = {
  id: "wien-6-schneller",
  titel: "Vorhersage: schnellere Elektronen",
  sim: "wienfilter",
  lernziel: "Du sagst vorher, wohin zu schnelle Elektronen im Filter abgelenkt werden (gA).",
  anknuepfung: "Der Strahl läuft jetzt gerade. Dabei hatten die Elektronen immer dasselbe Tempo.",
  aufgabe: "Die Felder bleiben, wie sie sind. Du erhöhst die Beschleunigungsspannung $U_B$ auf $2800\\,\\mathsf{V}$, die Elektronen werden also schneller. Wohin wandert der Fleck? Lege dich fest, probiere es aus und begründe.",
  ablauf: {
    vermuten: "Der Strahl läuft gerade. Die Felder bleiben, wie sie sind. Du erhöhst die Beschleunigungsspannung auf $2800\\,\\mathsf{V}$, die Elektronen werden schneller.",
    tun: [{ titel: "Schneller", text: "Stelle die Beschleunigungsspannung $U_B$ auf $2800\\,\\mathsf{V}$ und beobachte den Fleck.", regler: ["UB"], bild: "wf-schirm" }],
  },
  setup: { start: { versuch: 0, UB: 2000, UK: 2240, I: 0.4 }, gesperrt: [...ROEHRE_FEST, "UK", "I"], werkzeuge: [] },
  anzeigen: ["wf-schirm"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Elektronen sind schneller als vorher. Was passiert mit dem Fleck?",
      optionen: ["Er wandert nach oben.", "Er wandert nach unten.", "Er bleibt auf der Null."],
      richtig: 0,
    },
    versuch: [{ groesse: "UB", wert: 2800, tol: 25, beschreibung: "Stelle die Beschleunigungsspannung auf 2800 V" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Lorentzkraft wächst mit dem Tempo, die elektrische Kraft bleibt gleich.",
        "Die elektrische Kraft wächst mit dem Tempo, die Lorentzkraft bleibt gleich.",
        "Beide Kräfte wachsen mit dem Tempo, die Lorentzkraft aber nur halb so stark.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Welche der beiden Formeln enthält die Geschwindigkeit $v$?", "Sieh dir beide Kraftformeln an: In einer kommt $v$ gar nicht vor."],
      erklaerung: "Die Lorentzkraft $F_L = e \\cdot v \\cdot B$ ist mit dem Tempo gewachsen, die elektrische Kraft ist gleich geblieben. Deshalb gewinnt die Lorentzkraft, und der Strahl biegt nach oben.",
    },
  },
  tipps: [
    "Welche der beiden Kräfte ändert sich, wenn die Elektronen schneller sind?",
    "Die Lorentzkraft ist $F_L = e \\cdot v \\cdot B$. Sie zeigt hier nach oben.",
    "Vergleiche die beiden Kräfte: $F_{el}$ bleibt, $F_L$ wird größer. Welche Richtung gewinnt?",
  ],
  fragen: { nachher: "Vorher lief der Strahl gerade, die Kräfte waren also gleich groß. Schreibe diese Gleichung mit beiden Kraftformeln hin. Nach welcher Größe kannst du auflösen, und was fällt dabei weg?" },
  musterloesung: { zustand: { UB: 2800 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const L_FILTER: KursLevel = {
  id: "wien-7-filter",
  titel: "Aus drei Sorten eine aussortieren",
  sim: "wienfilter",
  lernziel: "Du stellst einen Geschwindigkeitsfilter auf eine vorgegebene Geschwindigkeit ein (gA).",
  anknuepfung: "Nur ein Tempo fliegt gerade, alle anderen biegen ab. Mit einer Blende kann man die abgelenkten abfangen.",
  aufgabe: "Die Quelle schießt nun drei Elektronensorten ab: $2{,}0$, $2{,}5$ und $3{,}0 \\cdot 10^{7}\\,\\mathsf{\\frac{m}{s}}$. Hinter den Feldern sitzt eine Blende. Nur die schnellsten sollen durchkommen. Rechne zuerst $U_K$ aus (Werte in den Gerätedaten), dann stelle ein.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Stelle dein berechnetes $U_K$ ein. Nur die schnellsten Elektronen ($3{,}0 \\cdot 10^{7}\\,\\mathsf{\\frac{m}{s}}$) sollen durch die Blende kommen.", regler: ["UK"], bild: "wf-schirm" }],
  },
  setup: { start: { versuch: 0, quelle: 1, blende: true, UK: 1000, I: 0.4 }, gesperrt: ["versuch", "geheim", "quelle", "blende", "I"], werkzeuge: ["spulendaten"] },
  messplan: [{
    frage: "Rechne mit $I = 0{,}40\\,\\mathsf{A}$: Welche Spannung $U_K$ lässt die schnellsten Elektronen geradeaus fliegen?",
    optionen: ["etwa $2540\\,\\mathsf{V}$", "etwa $1690\\,\\mathsf{V}$", "etwa $2120\\,\\mathsf{V}$", "etwa $254\\,\\mathsf{V}$"],
    richtig: 0,
    erklaerung: "Prüfe zwei Dinge. Hast du die Geschwindigkeit der schnellsten Sorte eingesetzt? Und stehen alle Größen in Grundeinheiten, also $B$ in $\\mathsf{T}$ und $d$ in $\\mathsf{m}$?",
  }],
  anzeigen: ["wf-schirm"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "durch", wert: 3, tol: 0.01, beschreibung: "Nur die schnellsten Elektronen sollen durch die Blende kommen" }] },
  tipps: [
    "Durch die Blende kommt, wer geradeaus fliegt. Für welche Geschwindigkeit soll das gelten?",
    "Geradeaus fliegt, wer $v = \\frac{E}{B}$ erfüllt. Also $E = v \\cdot B$ und $U_K = E \\cdot d$. Das Feld steht in den Gerätedaten.",
    "$B = 4{,}23\\,\\mathsf{\\frac{mT}{A}} \\cdot 0{,}40\\,\\mathsf{A}$, dann $E = v \\cdot B$ mit $v = 3{,}0 \\cdot 10^{7}\\,\\mathsf{\\frac{m}{s}}$. Multipliziere mit $d = 0{,}05\\,\\mathsf{m}$.",
  ],
  fragen: { vorher: "Muss $U_K$ für schnellere Elektronen größer oder kleiner sein?" },
  verstaendnis: {
    frage: "Die Blende wird breiter. Was ändert sich?",
    optionen: ["Es kommen auch Teilchen durch, deren Geschwindigkeit etwas abweicht.", "Die durchgelassene Geschwindigkeit wird größer als vorher.", "Es kommen nur noch Teilchen mit genau $v = \\frac{E}{B}$ durch."],
    richtig: 0,
    erklaerung: "Ein breiter Spalt lässt auch leicht abgelenkte Teilchen durch. Der Filter wird unschärfer. Die Geschwindigkeit, die gerade fliegt, ändert sich nicht.",
  },
  kriterien: "Ziel: $U_K = v \\cdot B \\cdot d \\approx 2540\\,\\mathsf{V}$. Die Spannung wird vor dem Drehen berechnet und abgefragt (Ablenker: Tempo der falschen Sorte, Zehnerfehler).",
  musterloesung: { zustand: { UK: geradeU(3e7, 0.4) } },
};

const L_MESSEN: KursLevel = {
  id: "wien-8-messen",
  titel: "Wie schnell sind die Elektronen?",
  sim: "wienfilter",
  lernziel: "Du bestimmst die Geschwindigkeit von Elektronen mit gekreuzten Feldern aus einer eigenen Messreihe (gA).",
  anknuepfung: "Der Filter lässt genau eine Geschwindigkeit geradeaus. Damit kann man die Geschwindigkeit auch messen.",
  aufgabe: "Die Spannungsquelle der Elektronenkanone ist nicht beschriftet. Wie schnell sind die Elektronen? Miss mindestens fünfmal und werte aus. Gib die Geschwindigkeit $v$ in $\\mathsf{\\frac{m}{s}}$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Stelle Spannung und Strom so ein, wie du es geplant hast. Drücke „Messwert übernehmen“. Sammle mindestens fünf Messwerte.", regler: ["UK", "I"], bild: "wf-schirm" }],
    auswerten: "Bestimme aus der Geraden die Geschwindigkeit $v$ und gib sie in $\\mathsf{\\frac{m}{s}}$ ein. Den Plattenabstand findest du in den Gerätedaten.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Wann trägst du eine Messung in die Tabelle ein?",
      optionen: ["Wenn der Fleck genau auf der Null liegt.", "Wenn der Fleck möglichst weit oben liegt.", "Wenn die Spannung einen runden Wert hat."],
      richtig: 0,
      erklaerung: "Nur beim geraden Strahl sind die Kräfte gleich groß. Sonst gilt $v = \\frac{E}{B}$ nicht.",
    },
    {
      frage: "Wie bekommst du fünf verschiedene Messpunkte?",
      optionen: ["Ich stelle jedes Mal einen anderen Strom ein und gleiche mit der Spannung ab.", "Ich ändere die Beschleunigungsspannung der Kanone bei jeder Messung.", "Ich stelle jedes Mal dieselben Werte ein und lese neu ab."],
      richtig: 0,
      erklaerung: "Die Geschwindigkeit, die du messen willst, muss gleich bleiben. Dieselbe Einstellung fünfmal ergibt nur einen Punkt.",
    },
  ],
  setup: { start: { versuch: 0, geheim: 1, UK: 0, I: 0.3 }, gesperrt: ["versuch", "geheim", "quelle", "UB"], werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["u-b"], ergebnisVerbergen: true },
  anzeigen: ["wf-schirm"],
  ziel: { typ: "ergebnis", groesse: "v", wert: WIEN_V, relTol: 0.04, einheit: "m/s", auswertung: "u-b", mindest: 5 },
  tipps: [
    "Stelle einen Strom ein und drehe an $U_K$, bis der Fleck auf der Null liegt. Dann „Messwert übernehmen“.",
    "Bei geradem Strahl gilt $U_K = v \\cdot d \\cdot B$. Trage $U_K$ gegen $B$ auf: Die Punkte liegen auf einer Ursprungsgeraden.",
    "Ist die Steigung $s$ in $\\mathsf{\\frac{V}{mT}}$ angegeben, rechne um: $1\\,\\mathsf{\\frac{V}{mT}} = 1000\\,\\mathsf{\\frac{V}{T}}$. Dann ist $v = \\frac{s}{d}$ mit $d = 0{,}05\\,\\mathsf{m}$.",
  ],
  fragen: { nachher: "Verstelle $U_K$ um eine Stufe: Wie weit wandert der Fleck? Am echten Rohr wirkt $B$ außerdem noch hinter den Platten. Wird $v = \\frac{E}{B}$ dann zu groß oder zu klein bestimmt?" },
  verstaendnis: {
    frage: "Was begrenzt die Genauigkeit dieses Verfahrens am stärksten?",
    optionen: ["Wie genau du siehst, ob der Fleck auf der Null liegt.", "Dass die Elektronen eine Ladung haben und daher abgelenkt werden.", "Dass die Masse der Elektronen nur ungefähr bekannt ist."],
    richtig: 0,
    erklaerung: "Die Spannung und den Strom kannst du sehr genau einstellen. Die Lage des Flecks musst du mit dem Auge abschätzen. Ladung und Masse kommen in $v = \\frac{E}{B}$ gar nicht vor.",
  },
  kriterien: "Ergebnis: $v \\approx 2{,}88 \\cdot 10^{7}\\,\\mathsf{\\frac{m}{s}}$ (verdeckt $U_B = 2350\\,\\mathsf{V}$). Toleranz 4 %. Möglich sind Ströme von etwa $0{,}2$ bis $0{,}7\\,\\mathsf{A}$. Zur Nachfrage: Wirkt $B$ länger als $E$, braucht der Fleck auf der Null eine größere Spannung, $v$ wird zu groß. Die Bahn ist dann zwischen den Platten leicht nach unten und dahinter nach oben gekrümmt.",
  musterloesung: { messreihe: [0.2, 0.3, 0.4, 0.5, 0.6].map((I) => ({ I, UK: geradeU(WIEN_V, I) })) },
};

const L_NEON: KursLevel = {
  id: "wien-15-neon",
  titel: "Ein Blick ins Massenspektrometer",
  sim: "wienfilter",
  lernziel: "Du erkennst am Massenspektrometer, dass schwerere Ionen weiter vom Spalt entfernt auftreffen (gA).",
  anknuepfung: "Du kannst Teilchen nach ihrem Tempo auswählen. Ein Gerät, das so beginnt, sortiert Atome.",
  aufgabe: "Die Ionenquelle nimmt Neonatomen ein Elektron weg. So entstehen positiv geladene Ionen. Sie fliegen durch den Filter und im Bogen zum Detektor. Viele Treffer geben eine Spitze (Peak). Die meisten haben die Masse $20\\,\\mathsf{u}$ (u: Masseneinheit für Atome), etwa jedes elfte $22\\,\\mathsf{u}$. Lege dich fest, stelle dann $U_K$ auf $900\\,\\mathsf{V}$.",
  ablauf: {
    vermuten: "Neon-Ionen fliegen durch den Filter und im Bogen zum Detektor. Die meisten haben $20\\,\\mathsf{u}$, etwa jedes elfte $22\\,\\mathsf{u}$. Viele Treffer geben eine Spitze.",
    tun: [{ titel: "Filter", text: "Stelle die Spannung am Filter $U_K$ auf $900\\,\\mathsf{V}$. Schau dir die Spitzen am Detektor an.", regler: ["U2"], bild: "wf-detektor" }],
  },
  setup: { start: { versuch: 1, probe: 0, U2: 100, Bm: 500 }, gesperrt: [...SPEKTRO_FEST, "Bm"], werkzeuge: [] },
  anzeigen: ["wf-detektor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wo liegt der kleine Peak der schwereren Ionen?",
      optionen: ["weiter vom Spalt entfernt als der große Peak", "näher am Spalt als der große Peak", "an derselben Stelle wie der große Peak"],
      richtig: 0,
    },
    versuch: [{ groesse: "U2", wert: 900, tol: 5, beschreibung: "Stelle die Spannung am Filter auf 900 V" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Alle Ionen verlassen den Filter gleich schnell, und die schwereren lassen sich schwerer umlenken.",
        "Die schwereren Ionen verlassen den Filter schneller und fliegen deshalb einen weiteren Bogen.",
        "Die schwereren Ionen tragen weniger Ladung, deshalb wirkt auf sie eine kleinere Kraft.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Der Filter wählt nach $v = \\frac{E}{B}$ aus. Kommt darin die Masse vor?", "Beide Sorten sind Ionen mit derselben Ladung. Worin unterscheiden sie sich dann?"],
      erklaerung: "Hinter dem Filter sind alle Ionen gleich schnell und gleich geladen. Die schwereren lassen sich schwerer umlenken, fliegen einen größeren Bogen und landen weiter vom Spalt.",
    },
  },
  tipps: [
    "Vergleiche die Lage der beiden Spitzen in der Lupe: die hohe und die kleine.",
    "Die häufige Sorte macht die hohe Spitze, die seltene die kleine. Was lässt der Filter durch?",
    "Stelle $U_K$ auf $900\\,\\mathsf{V}$. Lies dann in der Lupe ab, welche Spitze bei der größeren Zahl liegt.",
  ],
  verstaendnis: {
    frage: "Der Filter passte bisher zu Elektronen. Nun fliegt ein positives Ion mit genau $v = \\frac{E}{B}$ hinein. Was passiert?",
    optionen: [
      "Es fliegt gerade, weil sich beide Kräfte umkehren und weiter aufheben.",
      "Es biegt zur negativen Platte ab, weil es anders herum geladen ist.",
      "Es biegt doppelt so stark ab, weil sich beide Kräfte nun addieren.",
    ],
    richtig: 0,
    erklaerung: "Bei positiver Ladung kehrt sich die elektrische Kraft um, die Lorentzkraft aber auch. Beide bleiben gleich groß und entgegengesetzt.",
  },
  kriterien: "Phänomen vor der Erklärung: Schwerere Ionen landen weiter außen. Fehlvorstellungen: Der Filter wirke nur für Elektronen; schwerere Ionen kämen schneller oder langsamer aus dem Filter.",
  musterloesung: { zustand: { U2: 900 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_SORTIEREN: ErklaerLevel = {
  art: "erklaeren",
  id: "wien-9-sortieren",
  titel: "Vom Filter zur Masse",
  lernziel: "Du erklärst, warum man mit Filter und Magnetfeld Teilchen nach ihrer Masse trennen kann (gA).",
  anknuepfung: "Die schwereren Ionen landen weiter vom Spalt entfernt. Wie hängt ihr Bogen genau mit der Masse zusammen?",
  bloecke: [
    { typ: "text", text: "Die Ionenquelle macht aus Atomen positive Ionen. Der Filter lässt nur die mit $v = \\frac{E}{B}$ durch. Danach sind alle gleich schnell, ob leicht oder schwer." },
    { typ: "text", text: "In der Kammer wirkt nur das Magnetfeld. Die Lorentzkraft steht immer quer zur Bewegung. Sie ist die Zentripetalkraft, die das Ion auf einen Kreis zwingt." },
    { typ: "formel", tex: "e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r} \\;\\Rightarrow\\; r = \\frac{m \\cdot v}{e \\cdot B}", text: "$r$: Radius des Kreises, $m$: Masse und $e$: Ladung des Ions, $v$: Geschwindigkeit, $B$: magnetische Flussdichte." },
    { typ: "bild", bild: "wienfilter-sortieren", unterschrift: "Verändere die Masse des Ions." },
    { typ: "text", text: "Ein schweres Ion lässt sich schwerer aus seiner Richtung bringen. Deshalb ist sein Kreis größer, und es trifft weiter entfernt vom Spalt auf." },
    { typ: "merke", text: "Ein Massenspektrometer wählt zuerst mit $v = \\frac{E}{B}$ eine Geschwindigkeit aus. Danach lenkt ein Magnetfeld $B$ die Ionen auf Kreise mit dem Radius $r = \\frac{m \\cdot v}{e \\cdot B}$ ($m$: Masse, $e$: Ladung). Schwerere Ionen mit gleicher Ladung landen weiter vom Spalt entfernt." },
  ],
  fragen: [
    {
      frage: "Zwei Ionen mit gleicher Ladung, eines schwer, eines leicht, fliegen mit $v = \\frac{E}{B}$ in den Filter. Was passiert?",
      optionen: ["Beide fliegen geradeaus hindurch.", "Nur das leichte fliegt geradeaus hindurch.", "Nur das schwere fliegt geradeaus hindurch."],
      richtig: 0,
      erklaerung: "Die Masse kommt in der Bedingung $v = \\frac{E}{B}$ nicht vor.",
    },
    {
      frage: "Danach folgt das Magnetfeld. Wo treffen die beiden auf?",
      optionen: ["Beide am selben Ort.", "Das schwere weiter vom Spalt entfernt.", "Das leichte weiter vom Spalt entfernt."],
      richtig: 1,
      erklaerung: "Bei gleicher Geschwindigkeit und Ladung bekommt das schwere Ion den größeren Kreis.",
    },
  ],
};

const L_DOPPELT: KursLevel = {
  id: "wien-10-doppelt",
  titel: "Vorhersage: doppeltes Magnetfeld",
  sim: "wienfilter",
  lernziel: "Du sagst vorher, wie sich der Auftreffort ändert, wenn das Magnetfeld in Filter und Kammer verdoppelt wird (eA).",
  anknuepfung: "Im Gerät wirkt dasselbe Magnetfeld im Filter und in der Kammer. Das hat eine Folge.",
  aufgabe: "Neon-Ionen treffen bei $B = 250\\,\\mathsf{mT}$ als Peaks auf den Detektor, der höchste bei etwa $13\\,\\mathsf{cm}$. Du verdoppelst $B$, die Spannung am Filter bleibt gleich. Wohin wandert dieser Peak?",
  ablauf: {
    vermuten: "Neon-Ionen: Bei $B = 250\\,\\mathsf{mT}$ liegt der höchste Peak bei etwa $13\\,\\mathsf{cm}$. Du verdoppelst $B$, die Spannung am Filter bleibt gleich.",
    tun: [{ titel: "Feld doppelt", text: "Stelle das Magnetfeld $B$ auf $500\\,\\mathsf{mT}$ und beobachte den höchsten Peak.", regler: ["Bm"], bild: "wf-detektor" }],
  },
  setup: { start: { versuch: 1, probe: 0, U2: 200, Bm: 250 }, gesperrt: [...SPEKTRO_FEST, "U2"], werkzeuge: [] },
  anzeigen: ["wf-detektor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wo liegt der höchste Peak bei $B = 500\\,\\mathsf{mT}$?",
      optionen: ["bei etwa $6{,}6\\,\\mathsf{cm}$", "bei etwa $3{,}3\\,\\mathsf{cm}$", "bei etwa $13\\,\\mathsf{cm}$", "bei etwa $27\\,\\mathsf{cm}$"],
      richtig: 1,
    },
    versuch: [{ groesse: "Bm", wert: 500, tol: 2, beschreibung: "Stelle das Magnetfeld auf 500 mT" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Filter lässt nur halb so schnelle Ionen durch, und das stärkere Feld krümmt sie doppelt so stark.",
        "Der Filter lässt gleich schnelle Ionen durch, und das stärkere Feld krümmt sie doppelt so stark.",
        "Der Filter lässt doppelt so schnelle Ionen durch, und das stärkere Feld krümmt sie gleich stark.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Welche Geschwindigkeit lässt der Filter jetzt durch? Schau auf $v = \\frac{E}{B}$.", "Wie ändert sich $v = \\frac{E}{B}$, wenn $B$ größer wird?"],
      erklaerung: "Das Magnetfeld wirkt zweimal: im Filter auf die durchgelassene Geschwindigkeit und in der Kammer auf den Radius.",
    },
  },
  tipps: [
    "Das Magnetfeld kommt an zwei Stellen vor. An welchen?",
    "Im Filter gilt $v = \\frac{E}{B}$. In der Kammer gilt $r = \\frac{m \\cdot v}{e \\cdot B}$.",
    "Setze $v$ in $r$ ein und zähle, wie oft $B$ im Nenner steht.",
  ],
  musterloesung: { zustand: { Bm: 500 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_HALBKREIS: ErklaerLevel = {
  art: "erklaeren",
  id: "wien-11-halbkreis",
  titel: "Der Halbkreis in Zahlen",
  lernziel: "Du leitest den Zusammenhang zwischen Auftreffort und Masse her (eA).",
  anknuepfung: "Doppeltes Feld, Viertel des Abstands: Dahinter steckt eine Formel, die zum Wiegen taugt.",
  bloecke: [
    { typ: "text", text: "In der Kammer läuft das Ion auf einem Kreis mit dem Radius $r = \\frac{m \\cdot v}{e \\cdot B}$. Nach einem Halbkreis trifft es den Detektor im Abstand $x = 2r$ vom Spalt." },
    { typ: "text", text: "Die Geschwindigkeit legt der Filter fest:\n$v = \\frac{E}{B} = \\frac{U_K}{d \\cdot B}$\nSetze dieses $v$ in $x = 2r$ ein." },
    { typ: "formel", tex: "x = 2 \\cdot \\frac{m \\cdot v}{e \\cdot B} = \\frac{2 \\cdot m \\cdot U_K}{e \\cdot d \\cdot B^{2}}", text: "$x$: Abstand des Auftrefforts vom Spalt, $m$: Masse und $e$: Ladung des Ions, $U_K$ und $d$: Spannung und Plattenabstand des Filters, $B$: Magnetfeld in Filter und Kammer." },
    { typ: "bild", bild: "wienfilter-halbkreis", unterschrift: "Verändere Masse und Magnetfeld." },
    { typ: "merke", text: "Im Massenspektrometer mit gleichem Magnetfeld in Filter und Kammer gilt $x = \\frac{2 \\cdot m \\cdot U_K}{e \\cdot d \\cdot B^{2}}$ ($x$: Abstand vom Spalt, $m$: Masse, $e$: Ladung, $U_K$ und $d$: Spannung und Plattenabstand des Filters, $B$: Magnetfeld). Bei festen Feldern ist $x$ proportional zur Masse." },
  ],
  fragen: [{
    frage: "Ein Ion mit $20\\,\\mathsf{u}$ trifft bei $x = 18\\,\\mathsf{cm}$ auf. Wo trifft bei gleichen Feldern ein gleich geladenes Ion mit $30\\,\\mathsf{u}$ auf?",
    optionen: ["bei $12\\,\\mathsf{cm}$", "bei $27\\,\\mathsf{cm}$", "bei $28\\,\\mathsf{cm}$"],
    richtig: 1,
    erklaerung: "$x$ ist proportional zur Masse: Multipliziere mit $\\frac{30}{20}$, addiere nicht die Differenz.",
  }],
};

const L_TRENNEN: KursLevel = {
  id: "wien-12-trennen",
  titel: "Isotope trennen",
  sim: "wienfilter",
  lernziel: "Du stellst ein Massenspektrometer so ein, dass Isotope deutlich getrennt auftreffen (eA).",
  anknuepfung: "Neon besteht aus Isotopen: Atomen desselben Elements mit verschiedener Masse. Ihre Peaks liegen hier noch dicht beieinander.",
  aufgabe: "Die Peaks von Neon mit $20\\,\\mathsf{u}$ und $22\\,\\mathsf{u}$ sollen mindestens $3\\,\\mathsf{cm}$ Abstand haben. Beide müssen auf dem Detektor bleiben, er endet bei $40\\,\\mathsf{cm}$.",
  ablauf: {
    tun: [{ titel: "Trennen", text: "Bringe die Peaks von $20\\,\\mathsf{u}$ und $22\\,\\mathsf{u}$ mindestens $3\\,\\mathsf{cm}$ auseinander. Beide müssen auf dem Detektor bleiben (bis $40\\,\\mathsf{cm}$).", regler: ["U2", "Bm"], bild: "wf-detektor" }],
  },
  setup: { start: { versuch: 1, probe: 0, U2: 400, Bm: 300 }, gesperrt: SPEKTRO_FEST, werkzeuge: [] },
  anzeigen: ["wf-detektor"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "abstand", mindest: 3, beschreibung: "Die äußeren Neon-Peaks sollen mindestens 3 cm auseinander liegen, beide auf dem Detektor" }] },
  tipps: [
    "Der Abstand der beiden Peaks wächst im gleichen Verhältnis wie die Auftrefforte selbst.",
    "Aus $x = \\frac{2 \\cdot m \\cdot U_K}{e \\cdot d \\cdot B^{2}}$ folgt: Größeres $U_K$ oder kleineres $B$ zieht die Peaks auseinander.",
    "Jetzt liegen sie etwa $1{,}8\\,\\mathsf{cm}$ auseinander. Um welchen Faktor muss der Abstand wachsen? Um denselben Faktor wächst $U_K$.",
  ],
  verstaendnis: {
    frage: "Warum reicht es nicht, $U_K$ immer weiter zu erhöhen?",
    optionen: ["Die Peaks wandern dann über das Ende des Detektors hinaus.", "Die Ionen verlieren dann im Filter ihre elektrische Ladung.", "Die Massen der Isotope werden bei großer Spannung gleich."],
    richtig: 0,
    erklaerung: "Mit $U_K$ wächst nicht nur der Abstand zwischen den Peaks, sondern auch der Abstand jedes Peaks vom Spalt. Die Kammer ist aber nur so groß, wie sie ist.",
  },
  fragen: { nachher: "Stelle $U_K = 200\\,\\mathsf{V}$ ein. Wie ändert sich der Abstand der Peaks, wenn du $B$ von $400$ auf $200\\,\\mathsf{mT}$ halbierst? Rechne erst, dann prüfe." },
  kriterien: "Zur Nachfrage: Der Abstand vervierfacht sich, weil $x$ mit $\\frac{1}{B^{2}}$ wächst. Mehrere Wege: größeres $U_K$ oder kleineres $B$. Musterlösung $U_K = 680\\,\\mathsf{V}$ bei $300\\,\\mathsf{mT}$.",
  musterloesung: { zustand: { U2: 680 } },
};

const L_PROBE: KursLevel = {
  id: "wien-13-probe",
  titel: "Die unbekannte Probe",
  sim: "wienfilter",
  lernziel: "Du bestimmst die Masse der häufigsten Ionen einer unbekannten Probe aus einer eigenen Messreihe (eA).",
  anknuepfung: "Du kannst Isotope trennen. Jetzt bringt jemand eine Probe ohne Etikett.",
  aufgabe: "Welche Masse haben die häufigsten Ionen der unbekannten Probe? Lies die Lage des höchsten Peaks bei mindestens fünf Einstellungen ab und werte aus. Gib die Masse in $\\mathsf{u}$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Übernimm mindestens fünf Messwerte bei verschiedenen Einstellungen. Lies jeweils in der Lupe ab, wo der höchste Peak liegt, und trage $x$ ein.", regler: ["U2", "Bm"], bild: "wf-detektor" }],
    auswerten: "Bestimme aus der Steigung der Geraden die Masse der häufigsten Ionen und gib sie in $\\mathsf{u}$ ein. Die Konstanten stehen in den Gerätedaten.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du, was hältst du fest?",
      optionen: ["Ich ändere $U_K$ und halte $B$ fest.", "Ich ändere $U_K$ und $B$ gemeinsam.", "Ich ändere gar nichts und messe fünfmal."],
      richtig: 0,
      erklaerung: "Ändern sich zwei Größen gleichzeitig, weißt du nicht, welche den Peak verschoben hat. Ohne Änderung bekommst du nur einen Punkt.",
    },
    {
      frage: "Was trägst du auf, damit eine Ursprungsgerade entsteht?",
      optionen: ["$x$ gegen $U_K$", "$x$ gegen $\\frac{1}{U_K}$", "$x$ gegen $U_K^{2}$"],
      richtig: 0,
      erklaerung: "Aus $x = \\frac{2 \\cdot m \\cdot U_K}{e \\cdot d \\cdot B^{2}}$ siehst du: $x$ ist proportional zu $U_K$ selbst.",
    },
  ],
  setup: { start: { versuch: 1, probe: 1, U2: 300, Bm: 300 }, gesperrt: SPEKTRO_FEST, werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["x-u"], ergebnisVerbergen: true },
  anzeigen: ["wf-detektor"],
  ziel: { typ: "ergebnis", groesse: "m", wert: WIEN_M, relTol: 0.015, einheit: "kg", anzeige: { einheit: "u", faktor: 1 / U_ATOM }, auswertung: "x-u", mindest: 5 },
  tipps: [
    "Übernimm eine Messung, lies dann in der Lupe den Wert $x$ an der Spitze des höchsten Peaks ab. Ändere danach nur $U_K$.",
    "Aus der Steigung $a$ der Geraden folgt $m = \\frac{a \\cdot e \\cdot d \\cdot B^{2}}{2}$.",
    "Rechne in Grundeinheiten: $1\\,\\mathsf{\\frac{cm}{V}} = 0{,}01\\,\\mathsf{\\frac{m}{V}}$ und $B$ in $\\mathsf{T}$. Teile die Masse in $\\mathsf{kg}$ am Ende durch $1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$.",
  ],
  fragen: { nachher: "Stelle wieder eine kleine Spannung wie $300\\,\\mathsf{V}$ ein. Vergleiche deinen Wert mit der Liste in den Gerätedaten. Um welches Element handelt es sich, und passen die kleineren Peaks dazu?" },
  verstaendnis: {
    frage: "Du hast das Magnetfeld um $1\\,\\%$ falsch abgelesen. Wie stark weicht deine Masse ab?",
    optionen: ["um etwa $2\\,\\%$, weil $B$ quadratisch eingeht", "um etwa $1\\,\\%$, weil $B$ nur einmal vorkommt", "gar nicht, weil sich der Fehler im Filter aufhebt"],
    richtig: 0,
    erklaerung: "In $m = \\frac{a \\cdot e \\cdot d \\cdot B^{2}}{2}$ steht $B^{2}$. Ein relativer Fehler in $B$ wirkt doppelt.",
  },
  kriterien: "Probe Magnesium, häufigstes Isotop $24\\,\\mathsf{u}$. Toleranz 1,5 %. Nebenpeaks bei 25 und 26 bestätigen das Element. Fehlvorstellung: Die Höhe eines Peaks sage etwas über die Masse.",
  musterloesung: { messreihe: [300, 400, 500, 600, 700].map((U2) => ({ U2 })) },
};

const E_SPEKTREN: ErklaerLevel = {
  art: "erklaeren",
  id: "wien-14-spektren",
  titel: "Ein Massenspektrum lesen",
  lernziel: "Du deutest ein Massenspektrum: Lage der Peaks als Masse, Höhe als Anteil (eA).",
  anknuepfung: "In deiner Probe gab es drei Peaks. Was sagen sie zusammen aus?",
  bloecke: [
    { typ: "text", text: "Jeder Peak gehört zu einer Ionensorte. Seine Lage $x$ verrät die Masse, bei gleicher Ladung. Seine Höhe verrät, wie viele Ionen dieser Sorte ankommen." },
    { typ: "bild", bild: "wienfilter-spektrum", unterschrift: "Massenspektrum von Chlor." },
    { typ: "text", text: "Chlor zeigt zwei Peaks, bei $35\\,\\mathsf{u}$ und bei $37\\,\\mathsf{u}$. Der erste ist etwa dreimal so hoch wie der zweite, also kommt Chlor-35 etwa dreimal so oft vor." },
    { typ: "formel", tex: "\\overline{m} \\approx 0{,}75 \\cdot 35\\,\\mathsf{u} + 0{,}25 \\cdot 37\\,\\mathsf{u} = 35{,}5\\,\\mathsf{u}", text: "Die mittlere Masse, wie sie im Periodensystem steht." },
    { typ: "merke", text: "Im Massenspektrum gibt die Lage eines Peaks die Masse an und die Höhe den Anteil. Die Atommasse im Periodensystem ist der mit den Anteilen gewichtete Mittelwert der Isotope." },
  ],
  fragen: [{
    frage: "Eine Probe hat zwei gleich hohe Peaks bei $79\\,\\mathsf{u}$ und $81\\,\\mathsf{u}$. Welche mittlere Masse hat das Element?",
    optionen: ["$80\\,\\mathsf{u}$", "$160\\,\\mathsf{u}$", "$79\\,\\mathsf{u}$"],
    richtig: 0,
    erklaerung: "Beide Anteile sind je $0{,}5$. Addiere nicht die Massen, sondern bilde den gewichteten Mittelwert.",
  }, {
    frage: "Der Peak bei $10\\,\\mathsf{u}$ ist nur ein Viertel so hoch wie der bei $11\\,\\mathsf{u}$. Welche mittlere Masse hat das Element?",
    optionen: ["$10{,}5\\,\\mathsf{u}$", "$10{,}8\\,\\mathsf{u}$", "$10{,}2\\,\\mathsf{u}$"],
    richtig: 1,
    erklaerung: "Die Höhen verhalten sich wie $1 : 4$. Von fünf Ionen gehört also eines zur ersten und vier zur zweiten Sorte. Gewichte die Massen mit diesen Anteilen.",
  }],
};

export const WIEN_LEVEL: KursLevel[] = [L_EFELD, L_BFELD, L_GERADE, L_SCHNELLER, L_FILTER, L_MESSEN, L_NEON, L_DOPPELT, L_TRENNEN, L_PROBE];

export const KURS: KursDef = {
  beschreibung: "Mit elektrischen und magnetischen Feldern Teilchen nach Geschwindigkeit und Masse sortieren.",
  leitfrage: "Wie sortiert man Atome nach ihrer Masse?",
  antwort: "Man macht aus den Atomen Ionen und schickt sie durch gekreuzte Felder: Nur wer die Geschwindigkeit $v = \\frac{E}{B}$ hat, fliegt geradeaus, egal wie schwer er ist. Danach lenkt ein Magnetfeld die gleich schnellen Ionen auf Kreise. Schwerere Ionen beschreiben bei gleicher Ladung größere Kreise und landen an anderen Stellen.",
  kapitel: [
    {
      id: "wien-kraefte",
      titel: "Zwei Kräfte auf einen Strahl",
      lernziel: "Du beschreibst, wie ein elektrisches und ein magnetisches Feld einen Elektronenstrahl ablenken.",
      frage: "Wie lenken die beiden Felder geladene Teilchen ab?",
      fazit: "Das elektrische Feld zieht Elektronen zur positiven Platte, das Magnetfeld drückt sie quer zur Bewegung. Noch offen ist, ob man beide gegeneinander einsetzen kann.",
      level: [L_EFELD, L_BFELD, E_KRAEFTE],
    },
    {
      id: "wien-gerade",
      titel: "Geradeaus durch beide Felder",
      lernziel: "Du erklärst den Geschwindigkeitsfilter mit $v = \\frac{E}{B}$.",
      frage: "Wann fliegt ein Teilchen durch beide Felder geradeaus?",
      fazit: "Geradeaus fliegt nur, wer $v = \\frac{E}{B}$ hat. Damit lässt sich eine Geschwindigkeit auswählen.",
      level: [L_GERADE, L_SCHNELLER, E_BEDINGUNG, L_FILTER],
    },
    {
      id: "wien-messen",
      titel: "Vom Filter zur Masse",
      lernziel: "Du misst Geschwindigkeiten und erklärst das Prinzip des Massenspektrometers.",
      frage: "Wie misst man eine Geschwindigkeit, und wie hilft das beim Wiegen?",
      fazit: "Gekreuzte Felder messen Geschwindigkeiten. Gleich schnelle, gleich geladene Ionen trennt ein Magnetfeld danach nach ihrer Masse.",
      level: [L_MESSEN, L_NEON, E_SORTIEREN],
    },
    {
      id: "wien-spektrometer",
      titel: "Das Massenspektrometer",
      lernziel: "Du bestimmst Massen und Anteile von Isotopen.",
      frage: "Wie liest man aus dem Auftreffort die Masse eines Atoms und seine Isotope ab?",
      fazit: "Aus dem Auftreffort folgt die Masse, aus der Höhe eines Peaks der Anteil. So erkennt man Elemente und ihre Isotope.",
      niveau: "eA",
      level: [L_DOPPELT, E_HALBKREIS, L_TRENNEN, L_PROBE, E_SPEKTREN],
    },
  ],
};
