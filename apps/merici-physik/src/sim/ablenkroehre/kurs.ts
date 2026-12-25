// Kurs „Elektronen im elektrischen Feld“ an der Ablenkröhre: eine Untersuchung zur Frage, wie man einen Elektronenstrahl nur mit Spannung steuert.
//   1 Strahl erzeugen und biegen (gA): Strahl sichtbar machen, nach unten lenken, Energiebilanz beim Beschleunigen
//   2 Die Form der Bahn (gA): Vorhersage zur Ablenkung bei doppelter Strecke, Vergleich mit dem waagerechten Wurf, Parabel nachmessen
//   3 Die beiden Spannungen (gA): Vorhersage doppelte Beschleunigungsspannung, Zielpunkt treffen, Zusammenhang, Beschleunigungsspannung bestimmen (Messauftrag)
//   4 Bahngleichung und Schirm (eA): Herleitung, Vorhersage hinter den Platten, gerade Strecke, Plattenabstand bestimmen (Messauftrag)
// Messen heißt ablesen: Mit Zustand `ablesen` liest das Kind y am Raster ab (Lupe), 1 mit Hilfslinie, 2 ohne.
// Statuszeile und Ziel-Beschreibungen ohne $…$.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";

const SIM = "ablenkroehre";
const SCHIRM = ["abl-schirm"];
const MESSEN = ["abl-schirm", "abl-lupe"];

// ---------------------------------------------------------------- Kapitel 1
const L_STRAHL: KursLevel = {
  id: "ablenk-1-strahl",
  titel: "Den Strahl sichtbar machen",
  sim: SIM,
  lernziel: "Du erkennst, dass eine Glühkathode Elektronen freisetzt und erst eine große Beschleunigungsspannung sie schnell genug für eine sichtbare Spur macht (gA).",
  anknuepfung: "Du willst einen Strahl aus Elektronen nur mit Spannung steuern. Dafür brauchst du zuerst einen Strahl.",
  aufgabe: "Vor dir steht die Ablenkröhre mit Elektronenkanone, zwei Platten und Leuchtschirm. Noch ist nichts zu sehen. Stelle den Versuch so ein, dass auf dem Schirm eine Spur leuchtet.",
  ablauf: {
    tun: [{ titel: "Einschalten", text: "Stelle den Versuch so ein, dass auf dem Schirm eine Spur leuchtet.", regler: ["heizung", "UB"] }],
  },
  setup: { start: { heizung: false, UB: 0, UA: 0 }, gesperrt: ["UA"], werkzeuge: [] },
  anzeigen: SCHIRM,
  ziel: { typ: "zustand", bedingungen: [{ groesse: "sichtbar", ist: true, beschreibung: "Auf dem Schirm soll eine Spur leuchten" }] },
  tipps: [
    "Ein Strahl entsteht in zwei Schritten: Zuerst müssen Elektronen aus dem Metall heraus, dann müssen sie schnell werden.",
    "Die Heizung macht die Kathode glühend, die Beschleunigungsspannung zieht die Elektronen zur Anode und macht sie schnell.",
    "Schalte die Heizung ein und erhöhe dann $U_B$ langsam. Ab einer bestimmten Spannung leuchtet der Schirm.",
  ],
  fragen: { vorher: "Welche zwei Dinge braucht ein Elektron, damit es als Strahl ankommt?" },
  verstaendnis: {
    frage: "Wozu braucht die Elektronenkanone die Heizung?",
    optionen: [
      "Die Heizung beschleunigt die Elektronen auf ihr hohes Tempo.",
      "Die Heizung gibt den Elektronen genug Energie, um das Metall zu verlassen.",
      "Die Heizung erzeugt das Licht, das auf dem Schirm zu sehen ist.",
    ],
    richtig: 1,
    erklaerung: "Die Glühkathode setzt Elektronen frei (glühelektrischer Effekt). Schnell werden sie erst durch die Spannung zwischen Kathode und Anode. Der Schirm leuchtet, weil schnelle Elektronen auf ihm auftreffen.",
  },
  kriterien: "Heizung an und U_B ab etwa 1 kV. Fehlvorstellung aufgreifen: Die Heizung beschleunigt nicht.",
  musterloesung: { zustand: { heizung: true, UB: 2500 } },
};

const L_UNTEN: KursLevel = {
  id: "ablenk-1-biegen",
  titel: "Den Strahl nach unten biegen",
  sim: SIM,
  lernziel: "Du findest heraus, dass eine Spannung an den Platten den Strahl ablenkt und ihr Vorzeichen die Richtung bestimmt (gA).",
  anknuepfung: "Der Strahl läuft geradeaus. Zwischen den beiden Platten kannst du jetzt eine Spannung anlegen.",
  aufgabe: "Lenke den Strahl mit der Ablenkspannung $U_y$ nach unten: Am rechten Rand ($x = 10\\,\\mathsf{cm}$) soll die Spur zwischen $1\\,\\mathsf{cm}$ und $2\\,\\mathsf{cm}$ unter der Mitte liegen.",
  ablauf: {
    tun: [{ titel: "Lenken", text: "Lenke den Strahl mit $U_y$ nach unten. Bei $x = 10\\,\\mathsf{cm}$ soll die Spur zwischen $1\\,\\mathsf{cm}$ und $2\\,\\mathsf{cm}$ unter der Mitte liegen.", regler: ["UA"], bild: "abl-schirm" }],
  },
  setup: { start: { heizung: true, UB: 2500, UA: 0 }, gesperrt: ["heizung", "UB"], werkzeuge: [] },
  anzeigen: SCHIRM,
  ziel: { typ: "zustand", bedingungen: [
    { groesse: "nachUnten", ist: true, beschreibung: "Die Spur soll nach unten gehen" },
    { groesse: "tief10", mindest: 1, beschreibung: "Rechts mindestens $1\\,\\mathsf{cm}$ unter der Mitte" },
    { groesse: "tiefRest", mindest: 0, beschreibung: "Rechts höchstens $2\\,\\mathsf{cm}$ unter der Mitte" },
  ] },
  tipps: [
    "Verändere $U_y$ in kleinen Schritten in beide Richtungen und beobachte, wohin die Spur wandert.",
    "Das Vorzeichen von $U_y$ sagt, welche Platte positiv ist. Elektronen sind negativ geladen und werden zur positiven Platte gezogen.",
    "Die obere Platte muss negativ sein, damit der Strahl nach unten geht. Stelle $U_y$ auf einen kleinen negativen Wert.",
  ],
  fragen: { vorher: "Welche Platte muss positiv sein, damit die Elektronen nach unten gezogen werden?" },
  verstaendnis: {
    frage: "Zu welcher Platte werden die Elektronen gezogen?",
    optionen: ["Zur negativen Platte, denn dort sitzt die Spannung.", "Zur positiven Platte, denn Elektronen sind negativ geladen.", "Zu keiner, sie werden nur gebremst."],
    richtig: 1,
    erklaerung: "Ungleichnamige Ladungen ziehen sich an. Elektronen sind negativ, also wirkt die Kraft zur positiven Platte.",
  },
  kriterien: "U_y etwa −0,6 bis −1,0 kV. Fehlvorstellung: Das Elektron werde zur negativen Platte gezogen.",
  musterloesung: { zustand: { UA: -800 } },
};

const E_ENERGIE: ErklaerLevel = {
  art: "erklaeren",
  id: "ablenk-1-energie",
  titel: "Wie schnell sind die Elektronen?",
  lernziel: "Du berechnest die Geschwindigkeit der Elektronen aus der Beschleunigungsspannung mit der Energiebilanz (gA).",
  anknuepfung: "Du hast den Strahl gesteuert. Um zu verstehen, warum er sich so biegt, brauchst du sein Tempo.",
  bloecke: [
    { typ: "text", text: "Zwischen Kathode und Anode liegt die Spannung $U_B$. Ein Elektron mit der Ladung $e$ wird durch sie beschleunigt. Die Spannung ist die je Ladung übertragene Energie, $U = \\frac{W}{q}$. Das Elektron bekommt also die Energie $W = e \\cdot U_B$." },
    { typ: "bild", bild: "ablenkroehre-energie", unterschrift: "Die Spannung in der Kanone bestimmt das Tempo der Elektronen." },
    { typ: "text", text: "Am Anfang ist das Elektron fast in Ruhe, die ganze Energie wird zu Bewegungsenergie. $v$ bleibt hier deutlich unter der Lichtgeschwindigkeit, deshalb genügt die klassische Rechnung. An vielen Geräten heißt $U_B$ Anodenspannung $U_A$." },
    { typ: "formel", tex: "e \\cdot U_B = \\frac{1}{2} \\cdot m \\cdot v^{2} \\quad\\Rightarrow\\quad v = \\sqrt{\\frac{2 \\cdot e \\cdot U_B}{m}}", text: "$e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$, $m = 9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$" },
    { typ: "merke", text: "Die Beschleunigungsspannung $U_B$ bestimmt die Geschwindigkeit der Elektronen: $v \\sim \\sqrt{U_B}$. Aus $e \\cdot U_B = \\frac{1}{2} m v^{2}$ folgt $v = \\sqrt{\\frac{2 e U_B}{m}}$." },
  ],
  fragen: [{
    frage: "Die Beschleunigungsspannung wird vervierfacht. Was passiert mit der Geschwindigkeit?",
    optionen: ["Sie wird viermal so groß.", "Sie wird doppelt so groß.", "Sie wird sechzehnmal so groß."],
    richtig: 1,
    erklaerung: "Die Energie wächst mit $U_B$ linear, die Bewegungsenergie aber mit $v^{2}$. Schau dir an, wie $v$ in der Formel unter der Wurzel steht.",
  }, {
    frage: "Ein anderes Gerät beschleunigt mit $U_B = 8\\,\\mathsf{kV}$. Berechne die Geschwindigkeit der Elektronen.",
    optionen: ["$v \\approx 3{,}8 \\cdot 10^{7}\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$", "$v \\approx 5{,}3 \\cdot 10^{7}\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$", "$v \\approx 2{,}8 \\cdot 10^{15}\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$"],
    richtig: 1,
    erklaerung: "Setze $U_B$ in Volt ein und prüfe zwei Stellen: die $2$ im Zähler und die Wurzel.",
  }],
  kriterien: "Energiebilanz beim Beschleunigen; Fehlvorstellung v proportional U_B.",
};

// ---------------------------------------------------------------- Kapitel 2
const L_VOR_X: KursLevel = {
  id: "ablenk-2-vorhersage-weg",
  titel: "Vorhersage: Doppelt so weit",
  sim: SIM,
  lernziel: "Du erkennst, dass die Ablenkung nicht mit dem Weg proportional wächst, sondern mit seinem Quadrat (gA).",
  anknuepfung: "Du kennst das Tempo der Elektronen. Aber wie sieht ihre Bahn zwischen den Platten genau aus?",
  aufgabe: "Legst du $U_y = 1{,}1\\,\\mathsf{kV}$ an, liegt die Spur bei $x = 5\\,\\mathsf{cm}$ um etwa $0{,}5\\,\\mathsf{cm}$ über der Mitte. Entscheide, wie weit sie bei $x = 10\\,\\mathsf{cm}$ abgelenkt ist. Stelle dann $U_y$ ein, prüfe und begründe.",
  ablauf: {
    vermuten: "Bei $U_y = 1{,}1\\,\\mathsf{kV}$ liegt die Spur bei $x = 5\\,\\mathsf{cm}$ um etwa $0{,}5\\,\\mathsf{cm}$ über der Mitte.",
    tun: [{ titel: "Prüfen", text: "Stelle $U_y = 1{,}1\\,\\mathsf{kV}$ ein. Lies am Schirm ab, wie weit die Spur bei $x = 10\\,\\mathsf{cm}$ über der Mitte liegt.", regler: ["UA"], bild: "abl-schirm" }],
  },
  setup: { start: { heizung: true, UB: 2500, UA: 0 }, gesperrt: ["heizung", "UB"], werkzeuge: [] },
  anzeigen: SCHIRM,
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie groß ist $y$ bei $x = 10\\,\\mathsf{cm}$, wenn bei $x = 5\\,\\mathsf{cm}$ gilt $y = 0{,}5\\,\\mathsf{cm}$?",
      optionen: ["etwa $0{,}7\\,\\mathsf{cm}$", "etwa $1{,}0\\,\\mathsf{cm}$", "etwa $2{,}0\\,\\mathsf{cm}$", "etwa $4{,}0\\,\\mathsf{cm}$"],
      richtig: 2,
    },
    versuch: [{ groesse: "UA", wert: 1.1, tol: 0.01, beschreibung: "Stelle die Ablenkspannung auf 1,1 kV" }],
    begruendung: {
      frage: "Wie erklärst du, was du siehst?",
      optionen: [
        "Die Kraft wird unterwegs größer, deshalb biegt der Strahl immer stärker.",
        "Die Geschwindigkeit nach oben wächst, deshalb kommt in gleicher Zeit immer mehr Höhe dazu.",
        "Die Elektronen werden langsamer, deshalb bleiben sie länger zwischen den Platten.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Zwischen parallelen Platten ist das Feld überall gleich stark. Ändert sich die Kraft unterwegs?",
        null,
        "Die Kraft zeigt nach oben, nicht gegen die Flugrichtung. Was passiert dann mit dem Tempo nach rechts?",
      ],
      erklaerung: "Zwischen den Platten wirkt überall dieselbe Kraft nach oben. Das Tempo nach oben wächst gleichmäßig, das Tempo nach rechts bleibt. Darum ist die Höhe beim doppelten Weg viermal so groß.",
    },
  },
  tipps: [
    "Schau dir an, wie steil die Spur links und wie steil sie rechts ist.",
    "Längs der Platten fliegt das Elektron gleich schnell, quer dazu wird es immer schneller. Vergleiche das mit dem freien Fall: doppelte Zeit, wie viel mehr Weg?",
    "Lies nach dem Einstellen $y$ bei $5\\,\\mathsf{cm}$ und bei $10\\,\\mathsf{cm}$ ab und bilde das Verhältnis.",
  ],
  verstaendnis: {
    frage: "Bei $x = 4\\,\\mathsf{cm}$ ist $y = 0{,}3\\,\\mathsf{cm}$. Wie groß ist $y$ bei $x = 8\\,\\mathsf{cm}$, wenn beide Stellen zwischen den Platten liegen?",
    optionen: ["$0{,}6\\,\\mathsf{cm}$", "$1{,}2\\,\\mathsf{cm}$", "$2{,}4\\,\\mathsf{cm}$"],
    richtig: 1,
    erklaerung: "Doppelter Weg bedeutet doppelte Zeit, und die Höhe wächst mit dem Quadrat der Zeit.",
  },
  kriterien: "Häufige Fehlvorstellung: Ablenkung proportional zum Weg (1,0 cm). Gewertet wird die Begründung.",
  musterloesung: { zustand: { UA: 1100 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const E_WURF: ErklaerLevel = {
  art: "erklaeren",
  id: "ablenk-2-wurf",
  titel: "Wie beim waagerechten Wurf",
  lernziel: "Du erklärst die Parabelbahn, indem du die Bewegung längs und quer zu den Platten getrennt betrachtest (gA).",
  anknuepfung: "Die Spur ist links flach und rechts steil. Diese Form kennst du schon.",
  bloecke: [
    { typ: "text", text: "Ein waagerecht geworfener Ball fliegt nach rechts mit gleichem Tempo und fällt dabei immer schneller. Beide Bewegungen laufen unabhängig voneinander." },
    { typ: "bild", bild: "ablenkroehre-wurf", unterschrift: "Ball im Schwerefeld und Elektron zwischen den Platten, jeweils nach gleichen Zeitschritten." },
    { typ: "text", text: "Beim Elektron ist es genauso, nur zeigt die Kraft zur positiven Platte. Das Feld zwischen den Platten ist überall gleich: $E = \\frac{U_y}{d}$. Deshalb ist auch die Beschleunigung quer zur Flugrichtung konstant." },
    { typ: "text", text: "Die Kraft ist $F = e \\cdot E$, die Beschleunigung $a = \\frac{F}{m}$. Die Gewichtskraft des Elektrons ist mehr als $10^{14}$-mal kleiner als diese Kraft, deshalb lassen wir sie weg." },
    { typ: "formel", tex: "x = v \\cdot t \\qquad y = \\frac{1}{2} \\cdot a \\cdot t^{2} \\qquad a = \\frac{e \\cdot U_y}{m \\cdot d}", text: "$v$ Tempo längs der Platten, $t$ Zeit, $a$ Beschleunigung quer, $U_y$ Ablenkspannung, $d$ Abstand der Platten" },
    { typ: "merke", text: "Zwischen den Platten läuft das Elektron auf einer Parabel: längs der Platten gleichförmig mit $v$, quer dazu gleichmäßig beschleunigt. Darum gilt $y \\sim x^{2}$." },
  ],
  fragen: [{
    frage: "Was entspricht beim Elektron der Erdbeschleunigung $g$ des geworfenen Balls?",
    optionen: ["die Geschwindigkeit $v$ längs der Platten", "die Beschleunigung $a = \\frac{e \\cdot U_y}{m \\cdot d}$", "die Beschleunigungsspannung $U_B$"],
    richtig: 1,
    erklaerung: "Gesucht ist die Größe, die quer zur Flugrichtung wirkt und dort das Tempo gleichmäßig ändert. $v$ und $U_B$ betreffen die Bewegung längs der Platten.",
  }],
  kriterien: "Analogie Wurf ausdrücklich: Unabhängigkeit der Bewegungen.",
};

const L_PARABEL: KursLevel = {
  id: "ablenk-2-parabel",
  titel: "Die Parabel nachmessen",
  sim: SIM,
  lernziel: "Du prüfst mit eigenen Ablesungen, ob die Ablenkung proportional zum Quadrat des Weges ist (gA).",
  anknuepfung: "Du erwartest eine Parabel. Jetzt prüfst du das mit Messwerten.",
  aufgabe: "Lies an mindestens vier Messstellen $x$ die Auslenkung $y$ ab (Regler „Messstelle“, dann „Messwert übernehmen“). Prüfe dann im Diagramm, ob die Punkte bei $y$ gegen $x^{2}$ auf einer Ursprungsgeraden liegen.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Wähle $x$, tippe auf „Messwert übernehmen“ und trage $y$ aus der Lupe ein. Miss mindestens vier Stellen. Prüfe im Diagramm $y$ gegen $x^{2}$.", regler: ["xm"], bild: "abl-lupe" }],
  },
  setup: { start: { heizung: true, UB: 3000, UA: 1500, ablesen: 1, xm: 4 }, gesperrt: ["heizung", "UB", "UA", "platten", "ablesen"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["y-x2"], ergebnisVerbergen: true },
  anzeigen: MESSEN,
  ziel: { typ: "messreihe", spalte: "x", von: 0.02, bis: 0.1, n: 4, beschreibung: "Miss y an vier verschiedenen Messstellen von 2 bis 10 cm" },
  tipps: [
    "Wähle Messstellen, die weit auseinander liegen. Bei kleinem $x$ ist $y$ sehr klein und schwer abzulesen.",
    "Die Lupe zeigt das Raster an deiner Messstelle. Ein kleiner Teilstrich ist $1\\,\\mathsf{mm} = 0{,}1\\,\\mathsf{cm}$.",
    "Nimm zum Beispiel $x = 4$, $6$, $8$ und $10\\,\\mathsf{cm}$, lies jedes Mal ab und trage den Wert ein.",
  ],
  fragen: { nachher: "Lies an deiner Geraden $y$ bei $x^{2} = 49\\,\\mathsf{cm^{2}}$ ab. Damit sagst du die Spur bei $x = 7\\,\\mathsf{cm}$ voraus. Stelle diese Messstelle ein und vergleiche mit der Lupe: Wie gut passt deine Vorhersage?" },
  verstaendnis: {
    frage: "Warum trägst du $y$ gegen $x^{2}$ auf und nicht gegen $x$?",
    optionen: [
      "Weil man so kleinere Zahlen erhält und die Werte am Raster viel genauer ablesen kann.",
      "Weil bei $y \\sim x^{2}$ nur diese Auftragung eine Gerade ergibt, die man leicht prüft.",
      "Weil die Messstelle $x$ erst nach dem Quadrieren dieselbe Einheit wie die Höhe $y$ hat.",
    ],
    richtig: 1,
    erklaerung: "Eine Gerade erkennt man sofort, eine Kurve schwer. Liegen die Punkte von $y$ gegen $x^{2}$ auf einer Ursprungsgeraden, stimmt $y \\sim x^{2}$.",
  },
  kriterien: "Linearisierung; Ablesen am Raster auf 1 mm.",
  musterloesung: { messreihe: [{ xm: 4 }, { xm: 6 }, { xm: 8 }, { xm: 10 }] },
};

// ---------------------------------------------------------------- Kapitel 3
const L_VOR_UB: KursLevel = {
  id: "ablenk-3-vorhersage-ub",
  titel: "Vorhersage: Schnellere Elektronen",
  sim: SIM,
  lernziel: "Du erkennst, dass schnellere Elektronen weniger abgelenkt werden, weil sie kürzer im Feld sind (gA).",
  anknuepfung: "Die Form der Bahn kennst du. Jetzt drehst du an der Beschleunigungsspannung: Was macht sie mit der Ablenkung?",
  aufgabe: "Die Spur liegt bei $x = 10\\,\\mathsf{cm}$ um etwa $2{,}3\\,\\mathsf{cm}$ über der Mitte. Du verdoppelst $U_B$ auf $4\\,\\mathsf{kV}$, $U_y$ bleibt. Entscheide zuerst, probiere dann aus und begründe.",
  ablauf: {
    vermuten: "Die Spur liegt bei $x = 10\\,\\mathsf{cm}$ um etwa $2{,}3\\,\\mathsf{cm}$ über der Mitte. Gleich verdoppelst du $U_B$ auf $4\\,\\mathsf{kV}$, $U_y$ bleibt.",
    tun: [{ titel: "Prüfen", text: "Stelle $U_B = 4\\,\\mathsf{kV}$ ein. Lies am Schirm $y$ bei $x = 10\\,\\mathsf{cm}$ ab.", regler: ["UB"], bild: "abl-schirm" }],
  },
  setup: { start: { heizung: true, UB: 2000, UA: 1000, refA: 1000, refB: 2000 }, gesperrt: ["heizung", "UA"], werkzeuge: [] },
  anzeigen: SCHIRM,
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie groß ist $y$ bei $x = 10\\,\\mathsf{cm}$ mit $U_B = 4\\,\\mathsf{kV}$?",
      optionen: ["etwa $4{,}6\\,\\mathsf{cm}$", "etwa $2{,}3\\,\\mathsf{cm}$", "etwa $1{,}2\\,\\mathsf{cm}$", "etwa $0{,}6\\,\\mathsf{cm}$"],
      richtig: 2,
    },
    versuch: [{ groesse: "UB", wert: 4, tol: 0.01, beschreibung: "Stelle die Beschleunigungsspannung auf 4 kV" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "$v$ ist doppelt so groß, also ist die Zeit $t$ im Feld halb so groß. Weil $y$ mit $t$ wächst, halbiert sich $y$.",
        "$v^{2}$ ist doppelt so groß, also ist $t^{2}$ im Feld halb so groß. Weil $y$ mit $t^{2}$ wächst, halbiert sich $y$.",
        "$U_B$ zieht den Strahl doppelt so stark zur Mitte zurück. Weil die Kraft dagegen wirkt, halbiert sich $y$.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Prüfe mit der Energiebilanz: Wird $v$ wirklich doppelt so groß, wenn sich $U_B$ verdoppelt? Und geht die Zeit nur einfach ein?",
        null,
        "$U_B$ liegt in der Kanone und nicht an den Platten. Wirkt es zwischen den Platten noch auf die Elektronen?",
      ],
      erklaerung: "Mit doppelter $U_B$ ist $v^{2}$ doppelt so groß. Die Zeit im Feld wird $t = \\frac{x}{v}$ und $t^{2}$ halbiert sich. Die Ablenkung $y = \\frac{1}{2} a t^{2}$ wird halb so groß.",
    },
  },
  tipps: [
    "Vergleiche die Spur mit der gestrichelten vom Anfang.",
    "Schnellere Elektronen verbringen weniger Zeit zwischen den Platten. Die Höhe hängt von $t^{2}$ ab, und $v^{2}$ ist proportional zu $U_B$.",
    "Es gilt $y = \\frac{1}{2} a t^{2}$ mit $t = \\frac{x}{v}$. Die Beschleunigung $a$ ändert sich nicht. Wie ändert sich $t^{2}$?",
  ],
  verstaendnis: {
    frage: "Du willst dieselbe Ablenkung wie vorher behalten, obwohl du $U_B$ verdoppelt hast. Was machst du?",
    optionen: ["$U_y$ auch verdoppeln", "$U_y$ halbieren", "$U_y$ vervierfachen"],
    richtig: 0,
    erklaerung: "Die Ablenkung sinkt durch die größere Geschwindigkeit auf die Hälfte. Die Ablenkspannung wirkt direkt auf die Beschleunigung, sie muss den Verlust ausgleichen.",
  },
  kriterien: "Fehlvorstellung v ~ U_B bzw. U_B wirkt an den Platten.",
  musterloesung: { zustand: { UB: 4000 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_ZIEL: KursLevel = {
  id: "ablenk-3-treffen",
  titel: "Den Zielpunkt treffen",
  sim: SIM,
  lernziel: "Du nutzt, dass die Ablenkung an jeder Stelle proportional zur Ablenkspannung ist, und steuerst den Strahl gezielt (gA).",
  anknuepfung: "Schnellere Elektronen werden weniger abgelenkt. Und die Ablenkspannung: Wie genau steuerst du damit?",
  aufgabe: "Das rote Kreuz liegt bei $x = 8\\,\\mathsf{cm}$ und $y = 1{,}5\\,\\mathsf{cm}$. Gestrichelt siehst du die Spur bei $U_y = 1{,}0\\,\\mathsf{kV}$. Lies sie ab, berechne die nötige Spannung und triff dann das Kreuz.",
  ablauf: {
    tun: [{ titel: "Treffen", text: "Das Kreuz liegt bei $x = 8\\,\\mathsf{cm}$, $y = 1{,}5\\,\\mathsf{cm}$. Gestrichelt ist die Spur bei $U_y = 1{,}0\\,\\mathsf{kV}$. Lies sie ab, rechne und triff das Kreuz.", regler: ["UA"], bild: "abl-schirm" }],
  },
  messplan: [{
    frage: "Welche Ablenkspannung bringt die Spur durch das Kreuz?",
    optionen: ["etwa $1{,}2\\,\\mathsf{kV}$", "etwa $1{,}5\\,\\mathsf{kV}$", "etwa $2{,}3\\,\\mathsf{kV}$"],
    richtig: 1,
    erklaerung: "Lies ab, wie hoch die gestrichelte Spur bei $x = 8\\,\\mathsf{cm}$ liegt. An dieser Stelle ist $y$ proportional zu $U_y$, ohne Quadrat und ohne Wurzel.",
  }],
  setup: { start: { heizung: true, UB: 3000, UA: 0, zielX: 8, zielY: 1.5, refA: 1000, refB: 3000 }, gesperrt: ["heizung", "UB"], werkzeuge: [] },
  anzeigen: SCHIRM,
  ziel: { typ: "zustand", bedingungen: [
    { groesse: "zielHoch", mindest: -0.07, beschreibung: "Die Spur soll bis zum Kreuz hinauf reichen" },
    { groesse: "zielTief", mindest: -0.07, beschreibung: "Die Spur soll nicht über dem Kreuz laufen" },
  ] },
  tipps: [
    "Suche die gestrichelte Spur an der Stelle $x = 8\\,\\mathsf{cm}$. Wie hoch liegt sie dort?",
    "An einer festen Stelle ist $y$ proportional zu $U_y$. Damit kannst du hochrechnen.",
    "Beispiel: Liegt die Spur bei $1{,}0\\,\\mathsf{kV}$ auf $0{,}8\\,\\mathsf{cm}$ und du brauchst $2{,}0\\,\\mathsf{cm}$, dann nimmst du das $2{,}0 : 0{,}8 = 2{,}5$fache der Spannung.",
  ],
  verstaendnis: {
    frage: "Warum ist $y$ an einer festen Stelle proportional zu $U_y$?",
    optionen: [
      "Weil $U_y$ die Elektronen längs der Platten schneller macht und sie dadurch höher kommen.",
      "Weil Feld und Kraft proportional zu $U_y$ sind, die Zeit zum Durchfliegen aber gleich bleibt.",
      "Weil die Platten sich mit größerer Spannung anziehen und das Feld zwischen ihnen wächst.",
    ],
    richtig: 1,
    erklaerung: "$E = \\frac{U_y}{d}$, $F = e \\cdot E$ und $a = \\frac{F}{m}$ sind proportional zu $U_y$. $U_y$ ändert das Tempo längs der Platten nicht.",
  },
  kriterien: "U_y = 1,5 kV. Proportionalität an fester Stelle.",
  musterloesung: { zustand: { UA: 1500 } },
};

const E_FORMEL: ErklaerLevel = {
  art: "erklaeren",
  id: "ablenk-3-formel",
  titel: "Alles in einer Formel",
  lernziel: "Du fasst die Zusammenhänge zu einer Formel für die Ablenkung zusammen und rechnest damit (gA).",
  anknuepfung: "Du hast drei Zusammenhänge gefunden: mit $x$, mit $U_B$ und mit $U_y$.",
  bloecke: [
    { typ: "text", text: "An festen Stellen wächst $y$ proportional zu $U_y$. Mit dem Weg wächst $y$ quadratisch, und größere $U_B$ verkleinern $y$ im umgekehrten Verhältnis." },
    { typ: "bild", bild: "ablenkroehre-bahn", unterschrift: "Verstelle die Spannungen und beobachte, wie sich die Parabel ändert." },
    { typ: "text", text: "Setze $t = \\frac{x}{v}$ in $y = \\frac{1}{2} \\cdot a \\cdot t^{2}$ ein. Dazu kommen $a = \\frac{e \\cdot U_y}{m \\cdot d}$ und aus der Energiebilanz $v^{2} = \\frac{2 \\cdot e \\cdot U_B}{m}$. Dann kürzen sich $e$ und $m$." },
    { typ: "formel", tex: "y = \\frac{1}{2} \\cdot a \\cdot t^{2} = \\frac{1}{2} \\cdot \\frac{e \\cdot U_y}{m \\cdot d} \\cdot \\frac{x^{2} \\cdot m}{2 \\cdot e \\cdot U_B}", text: "Eingesetzt sind die Beschleunigung $a$ quer zu den Platten und die Zeit $t$, mit dem Tempo aus der Energiebilanz. Ladung $e$ und Masse $m$ kürzen sich." },
    { typ: "formel", tex: "y = \\frac{U_y \\cdot x^{2}}{4 \\cdot d \\cdot U_B}", text: "Ablenkung zwischen den Platten an der Stelle $x$, mit dem Plattenabstand $d$. Auf erhöhtem Niveau leitest du das selbst her." },
    { typ: "merke", text: "Zwischen den Platten gilt für die Ablenkung $y$ an der Stelle $x$: $y = \\frac{U_y \\cdot x^{2}}{4 \\cdot d \\cdot U_B}$. Dabei ist $U_y$ die Ablenkspannung, $U_B$ die Beschleunigungsspannung und $d$ der Plattenabstand. Die Ablenkung wächst mit $U_y$ und sinkt, wenn $U_B$ oder $d$ größer wird. Werden die Teilchen mit derselben Spannung $U_B$ aus der Ruhe beschleunigt, ist die Ablenkung für jede Masse und jeden Ladungsbetrag gleich." },
  ],
  fragen: [
    {
      frage: "Es sei $U_y = 3\\,\\mathsf{kV}$, $U_B = 4\\,\\mathsf{kV}$, $d = 5{,}4\\,\\mathsf{cm}$, $x = 8\\,\\mathsf{cm}$. Wie groß ist $y$?",
      optionen: ["$y \\approx 1{,}1\\,\\mathsf{cm}$", "$y \\approx 2{,}2\\,\\mathsf{cm}$", "$y \\approx 4{,}4\\,\\mathsf{cm}$"],
      richtig: 1,
      erklaerung: "Setze ein und rechne alle Längen in derselben Einheit: $x^{2} = 64\\,\\mathsf{cm^{2}}$, $4 d = 21{,}6\\,\\mathsf{cm}$, dazu das Verhältnis der Spannungen.",
    },
    {
      frage: "Statt Elektronen fliegen Teilchen mit derselben Ladung, aber größerer Masse, beschleunigt mit demselben $U_B$. Wie sieht die Spur aus?",
      optionen: ["flacher, weil schwere Teilchen weniger beschleunigt werden", "genau gleich, weil Masse und Ladung herausfallen", "steiler, weil schwere Teilchen länger im Feld bleiben"],
      richtig: 1,
      erklaerung: "Schwere Teilchen sind langsamer und länger im Feld, werden aber auch weniger beschleunigt. Schau nach, welche Größen in der Formel stehen.",
    },
  ],
  kriterien: "Aufgreifen: Schwerere Teilchen, gleiche Bahn. Gültig nur zwischen den Platten.",
};

const L_UB_MESSEN: KursLevel = {
  id: "ablenk-3-beschleunigung",
  titel: "Die unbekannte Beschleunigungsspannung",
  sim: SIM,
  lernziel: "Du planst eine Messreihe, liest die Ablenkung ab und bestimmst daraus eine unbekannte Beschleunigungsspannung (gA).",
  anknuepfung: "Die Formel verbindet Ablenkung und Spannungen. Du kannst sie nutzen, um eine Größe zu messen, die dir niemand sagt.",
  aufgabe: "Am Netzgerät ist die Anzeige für $U_B$ ausgefallen. Wie groß ist die Beschleunigungsspannung? Bestimme sie aus mindestens fünf eigenen Messungen und gib $U_B$ in $\\mathsf{kV}$ an. Den Plattenabstand $d$ findest du unter „Mehr“ bei „Gerätedaten anzeigen“.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss mindestens fünfmal nach deinem Messplan. Tippe jedes Mal auf „Messwert übernehmen“ und trage $y$ aus der Lupe ein.", regler: ["UA", "xm"], bild: "abl-lupe" }],
    auswerten: "Bestimme aus deiner Messung $U_B$ in $\\mathsf{kV}$. Den Plattenabstand $d$ findest du unter „Mehr“ bei „Gerätedaten anzeigen“.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Wie sieht eine brauchbare Messreihe aus?",
      optionen: ["Ich ändere $U_y$ oder die Messstelle $x$ und halte die andere Größe fest.", "Ich ändere $U_y$ und $x$ bei jeder Messung gemeinsam.", "Ich messe fünfmal die größte Ablenkung und mittle."],
      richtig: 0,
      erklaerung: "Änderst du beides, vermischen sich zwei Wirkungen. Fünfmal dieselbe Einstellung zeigt nur, wie genau du abliest, nicht den Zusammenhang.",
    },
    {
      frage: "Was trägst du auf, damit die Punkte auf einer Ursprungsgeraden liegen?",
      optionen: ["$y$ gegen $U_y$ oder gegen $x^{2}$", "$y$ gegen $x$ oder gegen $U_y^{2}$", "$y^{2}$ gegen $U_y$ oder gegen $x$"],
      richtig: 0,
      erklaerung: "Schau in die Formel: $y$ ist proportional zu $U_y$ und zu $x^{2}$. Die anderen Auftragungen ergeben Kurven.",
    },
  ],
  setup: { start: { heizung: true, UB: 3400, UA: 500, unbekannt: 1, ablesen: 2, xm: 10 }, gesperrt: ["heizung", "UB", "unbekannt", "platten", "ablesen"], werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["ub-UA", "ub-x2"], ergebnisVerbergen: true },
  anzeigen: MESSEN,
  ziel: { typ: "ergebnis", groesse: "U_B", wert: 3400, relTol: 0.08, einheit: "V", anzeige: { einheit: "kV", faktor: 0.001 }, auswertung: "ub-UA", mindest: 5 },
  tipps: [
    "Halte eine Größe fest, zum Beispiel $x = 10\\,\\mathsf{cm}$, und nimm mehrere Werte von $U_y$. Die Spur soll dabei gut ablesbar sein, aber keine Platte treffen.",
    "Die Steigung $s$ der Geraden $y$ gegen $U_y$ ist $s = \\frac{x^{2}}{4 \\cdot d \\cdot U_B}$. Stelle nach $U_B$ um. Bei $y$ gegen $x^{2}$ ist $s = \\frac{U_y}{4 \\cdot d \\cdot U_B}$.",
    "Rechne in $\\mathsf{m}$ und $\\mathsf{V}$, etwa $x = 0{,}1\\,\\mathsf{m}$ und $d = 0{,}054\\,\\mathsf{m}$ in $U_B = \\frac{x^{2}}{4 \\cdot d \\cdot s}$. Beispiele für die Einheit: $2\\,\\mathsf{\\frac{cm}{kV}} = 2 \\cdot 10^{-5}\\,\\mathsf{\\frac{m}{V}}$ und $0{,}03\\,\\mathsf{\\frac{1}{cm}} = 3\\,\\mathsf{\\frac{1}{m}}$.",
  ],
  fragen: { nachher: "Welcher Messpunkt liegt am weitesten neben der Geraden, und woran kann das liegen? Um wie viel Prozent ändern $\\pm 1\\,\\mathsf{mm}$ deinen größten Wert $y$?" },
  verstaendnis: {
    frage: "Wie verkleinerst du den Einfluss des Ablesefehlers von etwa $1\\,\\mathsf{mm}$ am besten?",
    optionen: [
      "Ich messe nur bei kleinen Ablenkungen, weil der Strahl dort sicher keine der Platten trifft.",
      "Ich messe bei großen Ablenkungen und bestimme $U_B$ aus der Geraden durch viele Punkte.",
      "Ich messe nur die größte Ablenkung einmal sehr sorgfältig und setze sie in die Formel ein.",
    ],
    richtig: 1,
    erklaerung: "Ein Millimeter ist bei $y = 2\\,\\mathsf{cm}$ viel weniger als bei $y = 0{,}3\\,\\mathsf{cm}$. Die Gerade durch viele Punkte mittelt zufällige Fehler aus.",
  },
  kriterien: "U_B = 3,4 kV auf 8 % genau, mindestens 5 eigene Messwerte; U_y-Reihe bei x = 10 cm oder x²-Reihe bei fester U_y.",
  musterloesung: { messreihe: [{ UA: 600 }, { UA: 900 }, { UA: 1200 }, { UA: 1500 }, { UA: 1800 }], reihen: { "ub-x2": [4, 6, 7, 8, 10].map((xm) => ({ UA: 1800, xm })) } },
};

// ---------------------------------------------------------------- Kapitel 4 (eA)
const E_HERLEITUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "ablenk-4-bahngleichung",
  titel: "Die Bahngleichung herleiten",
  lernziel: "Du leitest die Bahngleichung aus den beiden Teilbewegungen her und erhältst die Richtung am Plattenende (eA).",
  anknuepfung: "Die Formel kennst du. Leite sie jetzt selbst her und finde heraus, wohin die Bahn am Plattenende zeigt.",
  bloecke: [
    { typ: "text", text: "Du kennst die beiden Teilbewegungen und die Energiebilanz. Am Plattenende setzt sich die Geschwindigkeit aus $v$ längs und $v_y$ quer zusammen." },
    { typ: "bild", bild: "ablenkroehre-schritte", unterschrift: "$l$ ist die Plattenlänge, $\\alpha$ der Winkel am Plattenende." },
    { typ: "bild", bild: "ablenkroehre-herleitung", unterschrift: "Wähle Schritt für Schritt den richtigen Term. Nach jeder richtigen Wahl geht es weiter." },
    { typ: "merke", text: "So leitest du eine Bahngleichung her: Aus der Bewegung längs der Platten folgt die Zeit. Mit ihr berechnest du die Bewegung quer dazu. Die Energiebilanz ersetzt am Ende das unbekannte Tempo." },
  ],
  fragen: [{
    frage: "Wie groß ist $\\tan(\\alpha)$ im Vergleich zum Verhältnis $\\frac{y}{x}$ am Plattenende?",
    optionen: ["genau gleich groß", "doppelt so groß", "halb so groß"],
    richtig: 1,
    erklaerung: "Vergleiche die beiden Formeln für $x = l$: $\\frac{y}{l} = \\frac{U_y l}{4 d U_B}$.",
  }],
  kriterien: "Herleitung mit t = x/v und Energiebilanz; Winkel am Ende.",
};

const L_VOR_GERADE: KursLevel = {
  id: "ablenk-4-vorhersage-ende",
  titel: "Vorhersage: Hinter den Platten",
  sim: SIM,
  lernziel: "Du erkennst, dass das Elektron hinter den Platten gerade weiterfliegt, weil dort keine Kraft mehr wirkt (eA).",
  anknuepfung: "Du kennst die Richtung am Plattenende. Jetzt werden die Platten kürzer: Was passiert danach?",
  aufgabe: "Diese Platten enden bei $x = 5\\,\\mathsf{cm}$, der Schirm reicht bis $10\\,\\mathsf{cm}$. Entscheide zuerst, wie die Spur dahinter verläuft. Stelle dann $U_y = 1{,}5\\,\\mathsf{kV}$ ein und begründe.",
  ablauf: {
    vermuten: "Diese Platten enden bei $x = 5\\,\\mathsf{cm}$, der Schirm reicht bis $10\\,\\mathsf{cm}$. Gleich legst du $U_y = 1{,}5\\,\\mathsf{kV}$ an.",
    tun: [{ titel: "Prüfen", text: "Stelle $U_y = 1{,}5\\,\\mathsf{kV}$ ein. Sieh dir an, wie die Spur hinter den Platten verläuft.", regler: ["UA"], bild: "abl-schirm" }],
  },
  setup: { start: { heizung: true, UB: 3000, UA: 0, platten: 1 }, gesperrt: ["heizung", "UB", "platten"], werkzeuge: [] },
  anzeigen: SCHIRM,
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie verläuft die Spur hinter den Platten?",
      optionen: [
        "Sie folgt derselben Parabel bis zum rechten Rand.",
        "Sie läuft gerade weiter in der Richtung, die sie am Plattenende hat.",
        "Sie läuft vom Plattenende an waagerecht weiter.",
        "Sie kehrt langsam zur Mittellinie zurück.",
      ],
      richtig: 1,
    },
    versuch: [{ groesse: "UA", wert: 1.5, tol: 0.01, beschreibung: "Stelle die Ablenkspannung auf 1,5 kV" }],
    begruendung: {
      frage: "Warum ist das so?",
      optionen: [
        "Hinter den Platten wirkt keine Kraft, deshalb bleiben Richtung und Tempo gleich.",
        "Hinter den Platten wirkt die Kraft schwächer, deshalb biegt die Spur weniger.",
        "Die Elektronen haben ihre Energie verbraucht und fliegen deshalb geradlinig.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Würde dort noch eine Kraft wirken, wäre die Spur weiter gekrümmt. Schau sie dir genau an.",
        "Die Elektronen verlieren im Vakuum keine Energie. Was sagt das Trägheitsgesetz über einen Körper ohne Kraft?",
      ],
      erklaerung: "Außerhalb der Platten ist kein Feld, also keine Kraft. Nach dem Trägheitsgesetz bleibt die Geschwindigkeit nach Betrag und Richtung gleich: Die Spur ist eine Gerade, tangential an die Parabel.",
    },
  },
  tipps: [
    "Wo liegen die Platten, und wo wirkt ein elektrisches Feld?",
    "Trägheitsgesetz: Ohne Kraft bewegt sich ein Körper geradlinig mit gleichem Tempo.",
    "Die Gerade beginnt am Plattenende und hat dort die Richtung der Parabel.",
  ],
  verstaendnis: {
    frage: "Verlängerst du die Gerade hinter den Platten rückwärts, wo schneidet sie die Mittellinie?",
    optionen: ["Am Anfang der Platten, bei $x = 0$.", "In der Mitte der Platten, bei $x = \\frac{l}{2}$.", "Am Ende der Platten, bei $x = l$."],
    richtig: 1,
    erklaerung: "Am Plattenende ist die Höhe $y = \\frac{U_y l^{2}}{4 d U_B}$, die Steigung $\\frac{U_y l}{2 d U_B}$. Teile die Höhe durch die Steigung, um den Weg zurück bis zur Mittellinie zu finden.",
  },
  kriterien: "Tangente, Trägheitsgesetz; Fehlvorstellung: Parabel geht weiter.",
  musterloesung: { zustand: { UA: 1500 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_SCHIRM: ErklaerLevel = {
  art: "erklaeren",
  id: "ablenk-4-schirmbild",
  titel: "Wo der Strahl den Schirm trifft",
  lernziel: "Du berechnest die Ablenkung hinter den Platten und kennst die Idee der Braunschen Röhre (eA).",
  anknuepfung: "Hinter den Platten läuft der Strahl gerade. Damit kannst du seine Lage überall ausrechnen.",
  bloecke: [
    { typ: "text", text: "Die Gerade scheint aus der Mitte der Platten zu kommen. Von dort bis zur Stelle $x$ sind es $x - \\frac{l}{2}$." },
    { typ: "bild", bild: "ablenkroehre-schirm", unterschrift: "Verlängert man die Gerade zurück, trifft sie die Mittellinie in der Mitte der Platten." },
    { typ: "formel", tex: "y = \\tan(\\alpha) \\cdot \\left(x - \\frac{l}{2}\\right) = \\frac{U_y \\cdot l}{2 \\cdot d \\cdot U_B} \\cdot \\left(x - \\frac{l}{2}\\right)", text: "für $x > l$" },
    { typ: "text", text: "Bei festem $x$ ist $y$ proportional zu $U_y$. So arbeitet die Braunsche Röhre im Oszilloskop: Der Leuchtpunkt zeigt eine Spannung als Höhe an." },
    { typ: "merke", text: "Hinter den Platten ($x > l$, mit Plattenlänge $l$ und Plattenabstand $d$) gilt $y = \\frac{U_y l}{2 d U_B}\\left(x - \\frac{l}{2}\\right)$. An einer festen Stelle ist die Ablenkung proportional zur Ablenkspannung. Am Plattenende ($x = l$) zeigt die Bahn unter dem Winkel $\\alpha$ mit $\\tan(\\alpha) = \\frac{U_y l}{2 d U_B}$." },
  ],
  fragen: [{
    frage: "Bei einer anderen Röhre ist $l = 4\\,\\mathsf{cm}$, $d = 5\\,\\mathsf{cm}$, $U_y = 1\\,\\mathsf{kV}$, $U_B = 2\\,\\mathsf{kV}$. Wie groß ist $y$ bei $x = 12\\,\\mathsf{cm}$?",
    optionen: ["$y = 2{,}0\\,\\mathsf{cm}$", "$y = 2{,}4\\,\\mathsf{cm}$", "$y = 3{,}6\\,\\mathsf{cm}$"],
    richtig: 0,
    erklaerung: "Berechne erst $\\tan(\\alpha)$ aus den Spannungen und Maßen. Der Weg von der Plattenmitte aus ist kürzer als $x$.",
  }],
  kriterien: "Gerade aus der Plattenmitte; Braunsche Röhre als Anwendung.",
};

const L_D_MESSEN: KursLevel = {
  id: "ablenk-4-abstand",
  titel: "Den Plattenabstand bestimmen",
  sim: SIM,
  lernziel: "Du bestimmst den Plattenabstand einer Röhre aus Messungen auf der geraden Strecke hinter den Platten (eA).",
  anknuepfung: "Du kannst die Lage des Strahls hinter den Platten berechnen. Daraus lässt sich sogar eine Länge bestimmen, die du nicht sehen kannst.",
  aufgabe: "Diese Röhre hat verdeckte Platten der Länge $l = 5\\,\\mathsf{cm}$. Wie groß ist ihr Abstand $d$? Bestimme ihn aus mindestens fünf eigenen Messungen und gib $d$ in $\\mathsf{cm}$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss mindestens fünfmal nach deinem Messplan. Tippe jedes Mal auf „Messwert übernehmen“ und trage $y$ aus der Lupe ein.", regler: ["UB", "UA", "xm"], bild: "abl-lupe" }],
    auswerten: "Bestimme aus deiner Messung den Plattenabstand $d$ in $\\mathsf{cm}$. Die Platten sind $l = 5\\,\\mathsf{cm}$ lang.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Wo liest du $y$ ab, damit du die Gerade hinter den Platten nutzt?",
      optionen: ["bei $x$ größer als die Plattenlänge", "bei $x$ kleiner als die Plattenlänge", "nur bei $x = 0$"],
      richtig: 0,
      erklaerung: "Im Feld gilt die Parabelformel. Die Geradenformel gilt erst hinter dem Plattenende. Bei $x = 0$ ist die Spur nicht abgelenkt.",
    },
    {
      frage: "Was veränderst du, was hältst du fest?",
      optionen: ["Ich ändere $U_y$ und halte $U_B$ und $x$ fest.", "Ich ändere $U_y$ und $U_B$ gemeinsam.", "Ich ändere $U_B$ und $x$ bei jeder Messung."],
      richtig: 0,
      erklaerung: "Für eine Ursprungsgerade darf sich nur eine Größe ändern, sonst gehört jeder Punkt zu einer anderen Steigung.",
    },
  ],
  setup: { start: { heizung: true, UB: 3000, UA: 500, platten: 1, unbekannt: 2, ablesen: 2, xm: 10 }, gesperrt: ["heizung", "platten", "unbekannt", "ablesen"], werkzeuge: ["tabelle", "spulendaten", "auswertung"], auswertungen: ["d-UA"], ergebnisVerbergen: true },
  anzeigen: MESSEN,
  ziel: { typ: "ergebnis", groesse: "d", wert: 0.045, relTol: 0.08, einheit: "m", anzeige: { einheit: "cm", faktor: 100 }, auswertung: "d-UA", mindest: 5 },
  tipps: [
    "Wähle eine Stelle weit hinter den Platten, dort ist $y$ groß und gut abzulesen.",
    "Die Steigung $s$ von $y$ gegen $U_y$ ist $s = \\frac{l \\cdot (x - \\frac{l}{2})}{2 \\cdot d \\cdot U_B}$.",
    "Löse nach $d$ auf und rechne in $\\mathsf{m}$: Bei $x = 10\\,\\mathsf{cm}$ ist $x - \\frac{l}{2} = 0{,}075\\,\\mathsf{m}$. Ein Beispiel für die Einheit: $1\\,\\mathsf{\\frac{cm}{kV}} = 10^{-5}\\,\\mathsf{\\frac{m}{V}}$.",
  ],
  fragen: { nachher: "Angenommen, die Plattenlänge $l$ ist nur auf $2\\,\\mathsf{mm}$ genau bekannt. Um wie viel Prozent ändert sich dann dein $d$?" },
  verstaendnis: {
    frage: "Bei einer echten Röhre reicht das Feld etwas über die Plattenenden hinaus, die Simulation lässt das weg. Was würde es beim echten Messen bewirken?",
    optionen: [
      "Nichts, denn das schwache Feld außerhalb der Platten spielt keine Rolle.",
      "Das berechnete $d$ wird zu klein, weil die Platten länger wirken als $l$.",
      "Das berechnete $d$ wird zu groß, weil das Feld am Rand schwächer ist.",
    ],
    richtig: 1,
    erklaerung: "Wirken die Platten länger, ist die echte Ablenkung bei gleichem $d$ größer. Rechnet man mit der kürzeren Länge $l$, muss man die große Ablenkung mit einem kleineren $d$ erklären.",
  },
  kriterien: "d = 4,5 cm auf 8 % genau; y gegen U_y bei festem x > l und festem U_B.",
  musterloesung: { messreihe: [{ UA: 600 }, { UA: 900 }, { UA: 1200 }, { UA: 1500 }, { UA: 1800 }] },
};

export const ABLENK_LEVEL: KursLevel[] = [L_STRAHL, L_UNTEN, L_VOR_X, L_PARABEL, L_VOR_UB, L_ZIEL, L_UB_MESSEN, L_VOR_GERADE, L_D_MESSEN];

export const KURS: KursDef = {
  beschreibung: "Elektronen beschleunigen und mit Plattenspannung ablenken: Parabelbahn, Energiebilanz und Messungen an der Ablenkröhre.",
  leitfrage: "Wie steuert man einen Elektronenstrahl nur mit Spannung?",
  antwort: "Die Beschleunigungsspannung $U_B$ gibt den Elektronen ihr Tempo: $v = \\sqrt{\\frac{2 e U_B}{m}}$. Eine Spannung $U_y$ an zwei Platten lenkt sie zur positiven Platte ab, zwischen den Platten auf einer Parabel wie beim waagerechten Wurf. Mehr $U_y$ lenkt stärker ab, mehr $U_B$ weniger, und das Vorzeichen von $U_y$ bestimmt die Richtung.",
  kapitel: [
    {
      id: "ablenk-kap-strahl",
      titel: "Einen Strahl erzeugen und biegen",
      lernziel: "Du erzeugst einen Elektronenstrahl, lenkst ihn mit einer Spannung ab und berechnest das Tempo der Elektronen.",
      frage: "Wie entsteht ein Elektronenstrahl, und womit kannst du ihn biegen?",
      fazit: "Die Heizung setzt Elektronen frei, $U_B$ beschleunigt sie, und $U_y$ lenkt den Strahl zur positiven Platte. Offen ist, welche Form die Bahn hat.",
      level: [L_STRAHL, L_UNTEN, E_ENERGIE],
    },
    {
      id: "ablenk-kap-form",
      titel: "Die Form der Bahn",
      lernziel: "Du beschreibst die Bahn zwischen den Platten als Parabel und erklärst sie wie den waagerechten Wurf.",
      frage: "Welche Form hat die Bahn zwischen den Platten, und warum?",
      fazit: "Die Bahn ist eine Parabel: längs gleichförmig, quer gleichmäßig beschleunigt. Offen ist, wie stark die beiden Spannungen wirken.",
      level: [L_VOR_X, E_WURF, L_PARABEL],
    },
    {
      id: "ablenk-kap-spannungen",
      titel: "Die beiden Spannungen",
      lernziel: "Du sagst die Ablenkung aus $U_y$ und $U_B$ vorher und bestimmst eine unbekannte Spannung.",
      frage: "Wie wirken die Ablenkspannung und die Beschleunigungsspannung auf die Ablenkung?",
      fazit: "Zwischen den Platten gilt $y = \\frac{U_y x^{2}}{4 d U_B}$. Damit lässt sich der Strahl gezielt steuern und $U_B$ messen.",
      level: [L_VOR_UB, L_ZIEL, E_FORMEL, L_UB_MESSEN],
    },
    {
      id: "ablenk-kap-schirm",
      titel: "Bahngleichung und Schirm",
      lernziel: "Du leitest die Bahngleichung her und berechnest die Ablenkung hinter den Platten.",
      frage: "Wo trifft der Strahl den Schirm, wenn er das Feld verlassen hat?",
      fazit: "Hinter den Platten läuft der Strahl auf der Tangente weiter, die aus der Plattenmitte zu kommen scheint. So lässt sich eine Spannung als Höhe ablesen.",
      niveau: "eA",
      level: [E_HERLEITUNG, L_VOR_GERADE, E_SCHIRM, L_D_MESSEN],
    },
  ],
};
