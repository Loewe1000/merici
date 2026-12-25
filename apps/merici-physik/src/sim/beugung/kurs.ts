// Kurs „Elektronen als Welle“, Leitfrage „Teilchen oder Wellen?“: Ringe sehen, Ladung (Magnet), optische Analogie, de-Broglie-Wellenlänge, Messreihe, Quantenobjekt;
// eA: Bragg, Folienvergleich, h und Netzebenenabstand messen, relativistische Korrektur.
// Die Level sind Daten; der Selbsttest prüft jedes gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { H_PLANCK, M_ELEKTRON } from "../kern/welle";
import { K, START, ebenen, normalisiere, ringDurchmesser, wellenlaenge } from "./physik";

/** Netzebenenabstand des inneren Rings der Folie X im Level „Die Folie X untersuchen“ (m) */
export const FOLIE_X_D1 = K.dX;

/** Messpunkt der Musterlösung: Spannung und beide Ringdurchmesser für die gewählte Folie */
const messpunkt = (U: number, folie: Partial<typeof START> = {}) => {
  const z = normalisiere({ ...START, ...folie, U });
  const [d1, d2] = ebenen(z);
  return { U, D1: Number(ringDurchmesser(z, d1).toFixed(4)), D2: Number(ringDurchmesser(z, d2).toFixed(4)) };
};
/** Messpunkt mit gewählter Folie (0 Graphit, 1 Folie X); der Zustand der Zeile enthält die Folie, die Kontrollreihe liest sie nicht, die Auswertung schon */
const messpunktFolie = (U: number, folie: 0 | 1) => ({ ...messpunkt(U, { folie }), folie });

const SPANNUNGEN = [2000, 3000, 4500, 6000, 8000, 10000];

/** Level, in denen das Kind die Durchmesser am Nonius abliest, sperren die Steuergröße „ablesen“ (sonst ließe sich auf „wird eingetragen“ umstellen) und den Schalter für den Ablesefehler */
const ABLESEN_GESPERRT = ["ablesen", "ablesefehler"];

const ALLE_LEVEL: KursLevel[] = [
  {
    id: "beugung-1-ring",
    titel: "Den inneren Ring auf 30 mm bringen",
    sim: "elektronenbeugung",
    anknuepfung: "Elektronen kennst du als Teilchen mit Ladung und Masse. Was zeigt der Schirm, wenn du sie durch eine hauchdünne Graphitfolie schießt?",
    aufgabe: "In der Röhre fliegen Elektronen durch eine Graphitfolie auf einen Leuchtschirm. Mit $U_{A}$ werden sie beschleunigt. Die Folie besteht aus vielen winzigen Kristallen, die kreuz und quer liegen. Stelle $U_{A}$ so ein, dass der innere Ring $30\\,\\mathsf{mm}$ Durchmesser hat. Den Ring änderst du nur mit $U_{A}$, der Messschieber misst ihn.",
    ablauf: {
      tun: [
        { titel: "Ring einstellen", text: "Ändere $U_{A}$, bis der innere Ring $30\\,\\mathsf{mm}$ Durchmesser hat. Prüfe das mit dem Messschieber.", regler: ["U", "D1"] },
      ],
    },
    setup: { start: { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, zahlen: false, backen: 1 }, gesperrt: ["Bm", "rel", "folie"], schema: false, werkzeuge: ["schirm", "messschieber"] },
    anzeigen: [],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "ringD1", mindest: 0.0285, beschreibung: "Der innere Ring ist mindestens 28,5 mm groß (sonst ist er noch zu klein für das Ziel 30 mm)" },
        { groesse: "ringD1Neg", mindest: -0.0315, beschreibung: "Der innere Ring ist höchstens 31,5 mm groß (sonst ist er schon zu groß für das Ziel 30 mm)" },
      ],
    },
    tipps: [
      "Verändere die Spannung in eine Richtung und beobachte, ob die Ringe größer oder kleiner werden.",
      "Bei $5\\,\\mathsf{kV}$ ist der innere Ring kleiner als $30\\,\\mathsf{mm}$. Du brauchst also die Richtung, in der die Ringe wachsen.",
      "Senke $U_{A}$ schrittweise, zum Beispiel auf $4\\,\\mathsf{kV}$, dann auf $3\\,\\mathsf{kV}$. Stelle die Backen auf $30\\,\\mathsf{mm}$ und vergleiche mit dem Ring.",
    ],
    lernziel: "Du erzeugst die Beugungsringe und erkennst, dass ihr Durchmesser bei kleinerer Spannung wächst.",
    fragen: { vorher: "Wie sähe der Schirm aus, wenn die Elektronen wie winzige Kugeln an den Atomen der Folie abprallen würden?", nachher: "Vergleiche mit dem, was du siehst. Was passt nicht zur Vorstellung von abprallenden Kugeln?" },
    verstaendnis: {
      frage: "Warum sind auf dem Schirm Ringe und keine einzelnen Punkte zu sehen?",
      optionen: [
        "Die Elektronen stoßen sich im Strahl gegenseitig ab und fächern sich deshalb zu einem Ring auf.",
        "Die Elektronen stoßen an den Atomen der Folie und werden dabei in alle Richtungen gestreut.",
        "Rundum um den Strahl liegen winzige Kristalle, die genau passend stehen und unter einem festen Winkel ablenken.",
      ],
      richtig: 2,
      erklaerung: "Würden die Elektronen einfach an den Atomen abprallen, gäbe es eine helle Scheibe statt scharf abgegrenzter Ringe. Ein gegenseitiges Abstoßen würde den Fleck nur verbreitern. Die Folie besteht aus vielen winzigen Kristallen in allen Lagen: Die passend stehenden lenken unter demselben Winkel ab, rundum um den Strahl. Dass dahinter die Interferenz von Wellen steckt, untersuchst du bald.",
    },
    kriterien: "Phänomen und erste Abhängigkeit: kleinere Spannung, größere Ringe. Musterlösung $U_{A} = 2{,}7\\,\\mathsf{kV}$. Aufgegriffene Fehlvorstellung: Ringe entstehen nicht durch Abprallen oder Abstoßen.",
    musterloesung: { zustand: { U: 2700 } },
  },
  {
    id: "beugung-2-vorhersage",
    titel: "Vorhersage: Die Spannung wird verdoppelt",
    sim: "elektronenbeugung",
    anknuepfung: "Du kennst jetzt de Broglies Gleichung. Sagt sie richtig voraus, was eine doppelt so große Spannung bewirkt?",
    zusatz: true,
    aufgabe: "Die Elektronen werden mit $U_{A} = 5\\,\\mathsf{kV}$ beschleunigt. Du verdoppelst die Spannung auf $10\\,\\mathsf{kV}$. Entscheide zuerst, was mit den Ringen passiert. Probiere es dann aus und begründe.",
    ablauf: {
      vermuten: "Die Elektronen werden mit $U_{A} = 5\\,\\mathsf{kV}$ beschleunigt. Du verdoppelst die Spannung auf $10\\,\\mathsf{kV}$.",
      tun: [
        { titel: "Verdoppeln", text: "Stelle $U_{A}$ auf $10\\,\\mathsf{kV}$ und vergleiche die Ringe mit vorher. Der Messschieber hilft dir.", regler: ["U", "D1"] },
      ],
    },
    setup: { start: { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, zahlen: false, backen: 1 }, gesperrt: ["Bm", "rel"], schema: false, werkzeuge: ["schirm"] },
    anzeigen: [],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert mit dem Durchmesser der Ringe bei höherer Spannung?",
        optionen: ["Die Ringe werden größer", "Die Ringe bleiben gleich groß", "Die Ringe werden kleiner"],
        richtig: 2,
      },
      versuch: [{ groesse: "lambda", wert: wellenlaenge({ U: 10000, rel: false }), tol: 1e-14, beschreibung: "Du hast die Spannung auf 10 kV gestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du gesehen hast?",
        optionen: [
          "Schnellere Elektronen fliegen geradliniger durch die Folie und werden deshalb weniger abgelenkt. Die Wellenlänge spielt dafür keine Rolle.",
          "Schnellere Elektronen haben einen größeren Impuls und damit eine kleinere Wellenlänge, also einen kleineren Beugungswinkel.",
          "Bei höherer Spannung treffen mehr Elektronen auf den Schirm. Dadurch wird der Ring dünner und kleiner.",
        ],
        richtig: 1,
        rueckmeldungen: [
          "Auch schnelle Elektronen werden an den Atomreihen gebeugt. Wie stark, hängt bei einer Welle davon ab, wie lang sie ist.",
          null,
          "Mehr Elektronen machen den Ring heller, sie ändern aber seinen Durchmesser nicht. Was ändert die Spannung an jedem einzelnen Elektron?",
        ],
        erklaerung: "Die de-Broglie-Wellenlänge $\\lambda = \\frac{h}{p}$ wird mit dem Impuls $p$ kleiner. Ein kleineres $\\lambda$ gibt, wie beim Licht, kleinere Ringe.",
      },
    },
    tipps: [
      "Vergleiche die Ringe bei $5\\,\\mathsf{kV}$ und bei $10\\,\\mathsf{kV}$. Der Messschieber hilft dir beim Vergleichen.",
      "Eine höhere Spannung gibt den Elektronen mehr Geschwindigkeit und mehr Impuls. Was folgt daraus für die Wellenlänge?",
      "Es gilt $\\lambda = \\frac{h}{p}$. Ein größerer Impuls bedeutet eine kleinere Wellenlänge, und diese gibt einen kleineren Beugungswinkel.",
    ],
    lernziel: "Du sagst vorher, wie die Spannung den Ring verändert, und begründest es mit der Wellenlänge der Elektronen.",
    fragen: { vorher: "Was ändert sich an den Elektronen, wenn die Spannung größer wird?" },
    verstaendnis: {
      frage: "Du vervierfachst die Spannung. Was passiert mit dem Ringdurchmesser?",
      optionen: ["Er wird halb so groß", "Er wird ein Viertel so groß", "Er wird doppelt so groß"],
      richtig: 0,
      erklaerung: "Es gilt $D \\sim \\frac{1}{\\sqrt{U_{A}}}$. Die Wurzel aus 4 ist 2, deshalb halbiert sich der Durchmesser.",
    },
    kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung.",
    musterloesung: { zustand: { U: 10000 }, vorhersage: { wahl: 2, begruendung: 1 } },
  },
  {
    id: "beugung-3-magnet",
    titel: "Der Magnet verschiebt die Ringe",
    sim: "elektronenbeugung",
    anknuepfung: "Auf dem Schirm sind Ringe statt eines einzigen Flecks. Fliegen da überhaupt noch geladene Teilchen?",
    aufgabe: "Neben der Röhre liegt ein Magnet. Verschiebe damit das ganze Ringmuster um etwa $15\\,\\mathsf{mm}$ nach links. Der Maßstab auf dem Schirm hilft dir.",
    ablauf: {
      tun: [
        { titel: "Verschieben", text: "Verschiebe mit dem Magneten das ganze Ringmuster um etwa $15\\,\\mathsf{mm}$ nach links. Der Maßstab auf dem Schirm hilft dir.", regler: ["Bm", "U"] },
      ],
    },
    setup: { start: { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, zahlen: false, backen: 0, magnetDa: true }, gesperrt: ["rel"], schema: false, werkzeuge: ["schirm"] },
    anzeigen: [],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "verschiebungNeg", mindest: 0.0135, beschreibung: "Das Muster ist mindestens 13,5 mm nach links verschoben (sonst zu wenig oder in die falsche Richtung)" },
        { groesse: "verschiebung", mindest: -0.0165, beschreibung: "Das Muster ist höchstens 16,5 mm nach links verschoben (sonst zu weit)" },
      ],
    },
    tipps: [
      "Der Regler „Magnet an der Röhre“ hat zwei Richtungen. Probiere beide aus.",
      "Ein negativer Wert verschiebt das Muster nach links. Die Ringe selbst bleiben gleich groß. Auch die Spannung beeinflusst, wie weit der Magnet das Muster schiebt: Was passiert bei schnelleren und bei langsameren Elektronen?",
      "Je größer der Betrag der Feldstärke, desto weiter wandert das Muster. Taste dich in Schritten von $0{,}1\\,\\mathsf{mT}$ heran und beobachte, wie weit das Muster wandert.",
    ],
    lernziel: "Du erkennst, dass ein Magnetfeld das Ringmuster verschiebt, und erreichst die Verschiebung auf mehr als einem Weg. Das zeigt, dass die Elektronen elektrisch geladen sind.",
    fragen: { nachher: "Warum hängt die Richtung der Verschiebung davon ab, wie du das Magnetfeld polst? Welche Rolle spielt die Spannung?" },
    verstaendnis: {
      frage: "Was folgerst du daraus, dass der Magnet das Ringmuster verschiebt?",
      optionen: [
        "Die Teilchen sind ungeladen, denn ein Magnet zieht jedes Teilchen mit Masse zur Seite",
        "Die Teilchen sind geladen, denn auf bewegte Ladungen wirkt im Magnetfeld die Lorentzkraft",
        "Die Folie wird durch den Magneten magnetisch und lenkt die Elektronen ab",
      ],
      richtig: 1,
      erklaerung: "Auf bewegte Ladungen wirkt im Magnetfeld die Lorentzkraft. Ungeladene Teilchen würden nicht abgelenkt. Der Versuch zeigt: Hinter der Folie fliegen geladene Teilchen. Ein Magnet ohne Folie würde sie genauso ablenken.",
    },
    kriterien: "Ring bleibt gleich groß, das Muster wandert. Die Richtung hängt vom Vorzeichen der Ladung und des Felds ab. Die Spannung ist frei: Bei kleinerer Spannung genügt ein schwächeres Feld für dieselbe Verschiebung (Musterlösung $B = -1{,}0\\,\\mathsf{mT}$ bei $5\\,\\mathsf{kV}$; anderer Weg: $B = -0{,}6\\,\\mathsf{mT}$ bei $2\\,\\mathsf{kV}$).",
    musterloesung: { zustand: { Bm: -0.001 } },
  },
  {
    id: "beugung-4-lambda",
    titel: "Die Spannung für 20 pm berechnen",
    sim: "elektronenbeugung",
    anknuepfung: "Du weißt: Zu jeder Spannung gehört eine Wellenlänge. Jetzt drehst du die Rechnung um.",
    aufgabe: "Die Elektronen sollen die Wellenlänge $\\lambda = 20\\,\\mathsf{pm}$ haben ($1\\,\\mathsf{pm} = 10^{-12}\\,\\mathsf{m}$). Berechne die nötige Beschleunigungsspannung $U_{A}$ aus $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ und stelle sie ein. Die Röhrendaten nennen die Konstanten.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Berechne $U_{A}$ für $\\lambda = 20\\,\\mathsf{pm}$ aus $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ und stelle sie ein. Die Konstanten stehen im Menü „Mehr“ bei den Röhrendaten.", regler: ["U"] },
      ],
    },
    setup: { start: { U: 8000, Bm: 0, D1: 0.02, D2: 0.035, rel: false, zahlen: false, backen: 0 }, gesperrt: ["Bm", "rel"], schema: false, werkzeuge: ["schirm", "geraetedaten"] },
    anzeigen: [],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "lambda", mindest: 19.75e-12, beschreibung: "Die Wellenlänge ist mindestens 19,75 pm (sonst sind die Elektronen zu schnell)" },
        { groesse: "lambdaNeg", mindest: -20.25e-12, beschreibung: "Die Wellenlänge ist höchstens 20,25 pm (sonst sind die Elektronen zu langsam)" },
      ],
    },
    tipps: [
      "Stelle die Gleichung nach der Spannung um. Die Spannung steht unter der Wurzel im Nenner.",
      "Quadriere beide Seiten. Dann steht $\\lambda^{2} = \\frac{h^{2}}{2 \\cdot m \\cdot e \\cdot U_{A}}$ und du kannst nach $U_{A}$ auflösen.",
      "Setze ein: $U_{A} = \\frac{(6{,}63 \\cdot 10^{-34})^{2}}{2 \\cdot 9{,}11 \\cdot 10^{-31} \\cdot 1{,}60 \\cdot 10^{-19} \\cdot (20 \\cdot 10^{-12})^{2}}\\,\\mathsf{V}$. Das Ergebnis steht in Volt, der Regler in Kilovolt: Aus $4200\\,\\mathsf{V}$ werden $4{,}2\\,\\mathsf{kV}$.",
    ],
    lernziel: "Du berechnest die Spannung zu einer gewünschten Wellenlänge mit der de-Broglie-Beziehung und prüfst sie an der Röhre.",
    fragen: { vorher: "Wird die Spannung für $20\\,\\mathsf{pm}$ größer oder kleiner als $5\\,\\mathsf{kV}$ sein? Bei $5\\,\\mathsf{kV}$ ist $\\lambda$ etwa $17\\,\\mathsf{pm}$." },
    verstaendnis: {
      frage: "Statt der Elektronen werden Protonen durch dieselbe Spannung $U_{A}$ beschleunigt. Wie ist ihre Wellenlänge im Vergleich zu der der Elektronen?",
      optionen: [
        "Gleich, denn allein die Spannung $U_{A}$ legt die Wellenlänge fest, die Masse zählt nicht.",
        "Größer, denn das schwerere Teilchen ist träger und hat deshalb die größere Wellenlänge.",
        "Kleiner, denn die Protonen haben bei gleicher Energie $e \\cdot U_{A}$ einen größeren Impuls.",
      ],
      richtig: 2,
      erklaerung: "Aus $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ folgt $\\lambda \\sim \\frac{1}{\\sqrt{m}}$. Das Proton ist etwa $1836$-mal schwerer, seine Wellenlänge etwa $43$-mal kleiner. Die Spannung legt nur die Energie fest, nicht die Wellenlänge, und ein schwereres Teilchen mit derselben Energie hat den größeren Impuls.",
    },
    kriterien: "Musterlösung $U_{A} = 3{,}8\\,\\mathsf{kV}$ (Rechnung ergibt $3{,}76\\,\\mathsf{kV}$, der Regler springt in $100\\,\\mathsf{V}$-Schritten).",
    musterloesung: { zustand: { U: 3800 } },
  },
  {
    id: "beugung-5-messreihe",
    titel: "Ringe messen: Wie hängt λ von v ab?",
    sim: "elektronenbeugung",
    messauftrag: true,
    messplan: [
      {
        frage: "Was veränderst du von Messung zu Messung?",
        optionen: ["nur die Spannung $U_{A}$", "nur die eingesetzte Folie", "Spannung und Folie gemeinsam"],
        richtig: 0,
        erklaerung: "Mit $U_{A}$ änderst du die Geschwindigkeit der Elektronen. Wechselt zugleich die Folie, ändert sich auch $d$, und du weißt nicht, was den Ring verändert hat.",
      },
      {
        frage: "Du willst prüfen, ob $\\lambda$ antiproportional zu $v$ ist. Welches Diagramm muss dann eine Ursprungsgerade zeigen?",
        optionen: ["$\\lambda$ gegen $v$", "$\\lambda$ gegen $\\frac{1}{v}$", "$\\lambda$ gegen $U_{A}$"],
        richtig: 1,
        erklaerung: "Antiproportional heißt: $\\lambda$ ist proportional zum Kehrwert. Gegen $v$ oder $U_{A}$ fallen die Punkte auf einer Kurve oder gar nicht regelmäßig.",
      },
    ],
    anknuepfung: "Jetzt kannst du aus jedem Ring $\\lambda$ bestimmen. Ist $\\lambda$ wirklich antiproportional zur Geschwindigkeit $v$, wie de Broglie sagt?",
    aufgabe: "Ist $\\lambda$ antiproportional zu $v$? Miss den inneren Ring bei mindestens fünf Spannungen: Backen anlegen, übernehmen, $D_{1}$ am Nonius ablesen. Die Auswertung trägt $\\lambda$ aus dem Ring gegen $\\frac{1}{v}$ auf. Gib aus der Geraden den Wert von $\\lambda \\cdot v$ an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei mindestens fünf Spannungen. Schiebe die Backen auf den inneren Ring, übernimm den Messwert, lies $D_{1}$ am Nonius ab und trag ihn in $\\mathsf{mm}$ ein.", regler: ["U"], bild: "sp-nonius" },
      ],
      auswerten: "Bestimme aus der Geraden den Wert von $\\lambda \\cdot v$ und gib ihn in $\\mathsf{\\frac{m^{2}}{s}}$ ein.",
    },
    setup: { start: { U: 3000, Bm: 0, D1: 0.0267, rel: false, zahlen: false, ablesen: 1 }, gesperrt: ["Bm", "rel", "folie", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "messschieber", "auswertung", "geraetedaten"], auswertungen: ["lambda-v"], ergebnisVerbergen: true },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "ergebnis", groesse: "\\lambda \\cdot v", wert: H_PLANCK / M_ELEKTRON, relTol: 0.05, einheit: "m²/s", auswertung: "lambda-v", mindest: 5 },
    tipps: [
      "Verändere die Spannung, stelle die Backen auf den inneren Ring und drücke „Messwert übernehmen“. Die Tabelle nimmt nur Einstellungen, bei denen die Backen am Ring stehen. Dann liest du $D_{1}$ in der Lupe ab und trägst ihn ein.",
      "Die Ringe sind unscharf. Stelle die Backen auf die Mitte des hellen inneren Rings. Die Backen am Schirm werden grün, wenn der Messschieber am Ring steht.",
      "$\\lambda \\cdot v$ ist die Steigung in $\\frac{\\mathsf{pm \\cdot m}}{\\mathsf{ns}}$. Umrechnen: Eine Steigung von $2{,}5$ entspricht $2{,}5 \\cdot 10^{-3}\\,\\frac{\\mathsf{m}^{2}}{\\mathsf{s}}$. Verteile die Spannungen von $2$ bis $10\\,\\mathsf{kV}$.",
    ],
    lernziel: "Du bestimmst aus eigenen Messungen $\\lambda$ und prüfst, ob die Wellenlänge antiproportional zur Geschwindigkeit ist.",
    fragen: { vorher: "Warum ist es sinnvoll, die Spannungen über den ganzen Bereich zu verteilen?", nachher: "Teile $h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$ durch die Elektronenmasse $9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$ und vergleiche mit deinem $\\lambda \\cdot v$. Was bestätigt das?" },
    verstaendnis: {
      frage: "Du misst fünf Spannungen zwischen $9\\,\\mathsf{kV}$ und $10\\,\\mathsf{kV}$. Warum ist das für die Auswertung ungünstig?",
      optionen: [
        "Die Durchmesser unterscheiden sich kaum, der Ablesefehler verdeckt den Trend.",
        "Man braucht auch einen Wert bei $0\\,\\mathsf{kV}$, sonst fehlt der Anfang der Geraden.",
        "Bei hohen Spannungen werden die Ringe so hell, dass man den Rand nicht mehr sieht.",
      ],
      richtig: 0,
      erklaerung: "Von $9\\,\\mathsf{kV}$ bis $10\\,\\mathsf{kV}$ ändert sich $D$ nur um etwa 5 %. Das liegt in der Größenordnung des Ablesefehlers, der Trend geht darin unter. Erst ein großer Bereich zeigt ihn deutlich. Ein Messwert bei $0\\,\\mathsf{kV}$ ist unmöglich, denn ohne Spannung gibt es keinen Strahl. Er ist auch nicht nötig, denn die Gerade ergibt sich aus den Messpunkten. Die Helligkeit der Ringe ändert nichts an der Genauigkeit.",
    },
    kriterien: "Messauftrag für alle: Die Punkte $\\lambda$ gegen $\\frac{1}{v}$ liegen auf einer Ursprungsgeraden mit der Steigung $\\lambda \\cdot v = \\frac{h}{m} \\approx 7{,}3 \\cdot 10^{-4}\\,\\frac{\\mathsf{m}^{2}}{\\mathsf{s}}$, auf 5 %. Die Durchmesser liest das Kind am Nonius ab (mit Hilfslinie, Toleranz $0{,}25\\,\\mathsf{mm}$) und trägt sie ein.",
    musterloesung: { messreihe: [2000, 3000, 4500, 6000, 8000].map((U) => messpunkt(U)) },
  },
  {
    id: "beugung-6-h",
    titel: "h aus der Steigung bestimmen",
    sim: "elektronenbeugung",
    messauftrag: true,
    messplan: [
      {
        frage: "Was veränderst du von Messung zu Messung?",
        optionen: ["nur die Spannung $U_{A}$", "nur die eingesetzte Folie", "Spannung und Folie gemeinsam"],
        richtig: 0,
        erklaerung: "$h$ steckt in $\\lambda(U_{A})$. Die Folie legt $d_{1}$ fest, und $d_{1}$ muss während der Reihe gleich bleiben, sonst vermischen sich zwei Wirkungen.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
        optionen: ["$D_{1}$ gegen $U_{A}$", "$D_{1}$ gegen $\\sqrt{U_{A}}$", "$D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$"],
        richtig: 2,
        erklaerung: "Bei höherer Spannung wird der Ring kleiner, und zwar nicht gleichmäßig. $D_{1}$ gegen $U_{A}$ oder $\\sqrt{U_{A}}$ gibt keine Ursprungsgerade.",
      },
    ],
    anknuepfung: "Aus dem Ringdurchmesser folgt $\\lambda$, aus der Spannung der Impuls. Dann muss sich die Naturkonstante $h$ messen lassen.",
    aufgabe: "Wie groß ist das plancksche Wirkungsquantum $h$? Der innere Ring gehört zu $d_{1} = 213\\,\\mathsf{pm}$, die Röhre hat $L = 13{,}5\\,\\mathsf{cm}$. Miss mindestens fünfmal am Nonius, werte die Messreihe aus und gib $h$ an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei mindestens fünf Spannungen. Schiebe die Backen auf den inneren Ring, übernimm den Messwert, lies $D_{1}$ am Nonius ab und trag ihn in $\\mathsf{mm}$ ein.", regler: ["U"], bild: "sp-nonius" },
      ],
      auswerten: "Bestimme aus der Auswertung $h$ in $\\mathsf{J \\cdot s}$. Es sind $d_{1} = 213\\,\\mathsf{pm}$ und $L = 13{,}5\\,\\mathsf{cm}$.",
    },
    setup: { start: { U: 3000, Bm: 0, D1: 0.0267, rel: false, zahlen: false, ablesen: 1, ohneH: true }, gesperrt: ["Bm", "rel", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["D1-U"], ergebnisVerbergen: true },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.05, einheit: "J·s", auswertung: "D1-U", mindest: 5 },
    tipps: [
      "Nimm mehrere Messungen mit verschiedenen Spannungen auf. Stelle die Backen jedes Mal an den inneren Ring, übernimm die Einstellung in die Tabelle und lies $D_{1}$ am Nonius ab. Die Ringe sind unscharf: Eine Ablesung auf $0{,}1\\,\\mathsf{mm}$ genau ist mehr als die Messung hergibt, kleine Abweichungen gleicht die Gerade aus.",
      "Die Auswertung trägt $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ auf. Das ergibt eine Ursprungsgerade.",
      "Aus der Steigung $a = \\frac{2 \\cdot L \\cdot h}{d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}$ folgt $h = \\frac{a \\cdot d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}{2 \\cdot L}$.",
    ],
    lernziel: "Du linearisierst die Messreihe, indem du $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ aufträgst, und bestimmst $h$ aus der Steigung.",
    fragen: { vorher: "Wie ändert sich $D_{1}$, wenn du die Spannung vervierfachst?", nachher: "Welche Ringe tragen den größten relativen Fehler bei $0{,}2\\,\\mathsf{mm}$ Ablesefehler? Und wie ändert sich $h$, wenn $L$ in Wahrheit $2\\,\\mathsf{mm}$ größer ist?" },
    verstaendnis: {
      frage: "Warum trägst du $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ auf und nicht gegen $U_{A}$?",
      optionen: [
        "Weil $D_{1}$ proportional zu $\\sqrt{U_{A}}$ ist und die Punkte dann auf einer Ursprungsgeraden liegen",
        "Weil $D_{1}$ proportional zu $\\frac{1}{\\sqrt{U_{A}}}$ ist und die Punkte dann auf einer Ursprungsgeraden liegen",
        "Weil die Wurzel die Messfehler verkleinert und die Punkte damit genauer macht",
      ],
      richtig: 1,
      erklaerung: "Gegen $U_{A}$ bilden die Punkte eine Kurve. Gegen $\\frac{1}{\\sqrt{U_{A}}}$ entsteht eine Gerade, deren Steigung $\\frac{2 \\cdot L \\cdot h}{d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}$ du ablesen kannst.",
    },
    kriterien: "Ergebnis innerhalb von 5 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$. Die Durchmesser liest das Kind am Nonius ab (mit Hilfslinie, Toleranz $0{,}25\\,\\mathsf{mm}$). Der Selbsttest prüft, dass auch bei Ablesungen alle um die Toleranz daneben das Ergebnis innerhalb der Toleranz bleibt.",
    musterloesung: { messreihe: SPANNUNGEN.map((U) => messpunkt(U)) },
  },
  {
    id: "beugung-7-folie-x",
    titel: "Netzebenenabstand der Folie X",
    sim: "elektronenbeugung",
    messauftrag: true,
    messplan: [
      {
        frage: "Was hältst du bei allen Messungen gleich?",
        optionen: ["die eingesetzte Folie", "die Spannung", "den Ringdurchmesser"],
        richtig: 0,
        erklaerung: "Du brauchst viele Spannungen, um eine Gerade zu bekommen, und der Durchmesser ist dein Messwert. Gleich bleiben muss die Folie, denn sie legt $d_{1}$ fest.",
      },
      {
        frage: "Welche Größe aus der Steigung ist unbekannt?",
        optionen: ["die Konstante $h$", "der Abstand $d_{1}$", "der Schirmabstand $L$"],
        richtig: 1,
        erklaerung: "$h$ ist als Naturkonstante bekannt und $L$ steht in den Röhrendaten. Nur der Kristall ist neu.",
      },
    ],
    anknuepfung: "Mit bekanntem $d$ hast du $h$ gemessen. Jetzt ist es umgekehrt: Was verraten die Ringe über einen unbekannten Kristall?",
    aufgabe: "In der Röhre sitzt eine unbekannte Folie X. Wie groß ist der Netzebenenabstand $d_{1}$ ihres inneren Rings? $h$ kennst du. Miss mindestens fünfmal am Nonius (ohne Hilfslinie), werte aus und gib $d_{1}$ an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei mindestens fünf Spannungen. Schiebe die Backen auf den inneren Ring, übernimm den Messwert, lies $D_{1}$ am Nonius ab und trag ihn in $\\mathsf{mm}$ ein.", regler: ["U"], bild: "sp-nonius" },
      ],
      auswerten: "Bestimme aus der Auswertung den Netzebenenabstand $d_{1}$ der Folie X in $\\mathsf{pm}$. Du kennst $h$, und es ist $L = 13{,}5\\,\\mathsf{cm}$.",
    },
    setup: { start: { U: 3000, Bm: 0, D1: 0.0319, rel: false, folie: 1, zahlen: false, ablesen: 2 }, gesperrt: ["Bm", "rel", "folie", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["D1-U"], ergebnisVerbergen: true },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "ergebnis", groesse: "d_{1}", wert: FOLIE_X_D1, relTol: 0.05, einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 }, auswertung: "D1-U", mindest: 5 },
    tipps: [
      "Gehe vor wie beim Bestimmen von $h$: Spannung ändern, Backen an den inneren Ring stellen, Einstellung übernehmen und $D_{1}$ am Nonius ablesen. Die Auswertung im Reiter „Diagramm“ zeigt dir die Steigung.",
      "Die Steigung der Ursprungsgeraden ist $a = \\frac{2 \\cdot L \\cdot h}{d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}$. Jetzt ist $h$ bekannt und $d_{1}$ gesucht.",
      "Löse nach $d_{1}$ auf. Es gilt $d_{1} = \\frac{2 \\cdot L \\cdot h}{a \\cdot \\sqrt{2 \\cdot m \\cdot e}}$ mit $L = 13{,}5\\,\\mathsf{cm}$.",
    ],
    lernziel: "Du bestimmst den Netzebenenabstand eines unbekannten Kristalls aus der Steigung von $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ (erhöhtes Anforderungsniveau).",
    fragen: { vorher: "Welche Größe in der Steigung war beim Bestimmen von $h$ bekannt und welche ist jetzt unbekannt?", nachher: "Wo liegt der größte Fehler deines Verfahrens: beim Ablesen der kleinen Ringe, beim Abstand $L$ oder beim gewölbten Glas? In welche Richtung würde ein zu klein angenommenes $L$ dein $d_{1}$ verschieben?" },
    verstaendnis: {
      frage: "Die Folie X hat einen größeren Netzebenenabstand als Graphit. Was erwartest du bei gleicher Spannung für den Ringdurchmesser?",
      optionen: ["Einen kleineren Ring, denn $D \\sim \\frac{1}{d}$", "Einen größeren Ring, denn $D \\sim d$", "Den gleichen Ring, denn die Spannung ist dieselbe"],
      richtig: 0,
      erklaerung: "Aus der Bragg-Bedingung folgt $D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}$. Ein größeres $d$ gibt einen kleineren Winkel und einen kleineren Ring.",
    },
    kriterien: "Ergebnis innerhalb von 5 % von $d_{1} = 232\\,\\mathsf{pm}$. Das Level nutzt die Einstellung „Folie X“ der Simulation (Netzebenenabstand fest, dem Kind unbekannt). Den Durchmesser $D_{1}$ liest das Kind am Nonius ohne Hilfslinie ab (Toleranz $0{,}15\\,\\mathsf{mm}$).",
    musterloesung: { messreihe: SPANNUNGEN.map((U) => messpunkt(U, { folie: 1 })) },
  },
  {
    id: "beugung-8-relativistisch",
    titel: "Die relativistische Korrektur",
    sim: "elektronenbeugung",
    anknuepfung: "Du hast mit der klassischen Formel für $p$ gerechnet. War das bei diesen Geschwindigkeiten erlaubt?",
    zusatz: true,
    aufgabe: "Bei $10\\,\\mathsf{kV}$ sind die Elektronen schon recht schnell. Das Modell kann die relativistische Korrektur zuschalten. Entscheide zuerst, um wie viel sich die Wellenlänge $\\lambda$ dadurch ändert. Schalte die Korrektur dann ein, lies die Wellenlänge ab und begründe.",
    ablauf: {
      vermuten: "Bei $U_{A} = 10\\,\\mathsf{kV}$ sind die Elektronen schon recht schnell. Das Modell kann die relativistische Korrektur zuschalten.",
      tun: [
        { titel: "Korrektur an", text: "Schalte „Relativistisch“ ein und lies die Wellenlänge $\\lambda$ bei den Zahlen zur Beugung ab.", regler: ["rel"], bild: "sp-zahlen" },
      ],
    },
    setup: { start: { U: 10000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, backen: 1 }, gesperrt: ["U", "Bm", "folie"], schema: false, werkzeuge: ["schirm", "messschieber", "geraetedaten"] },
    anzeigen: ["sp-zahlen"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Um wie viel ändert sich die Wellenlänge bei $10\\,\\mathsf{kV}$, wenn du die Korrektur einschaltest?",
        optionen: ["Um weniger als 1 %", "Um etwa 10 %", "Um etwa die Hälfte"],
        richtig: 0,
      },
      versuch: [{ groesse: "lambda", wert: wellenlaenge({ U: 10000, rel: true }), tol: 1e-14, beschreibung: "Du hast die relativistische Korrektur bei 10 kV eingeschaltet" }],
      begruendung: {
        frage: "Wie erklärst du das Ergebnis?",
        optionen: [
          "Die Energie von $10\\,\\mathsf{keV}$ ist nur etwa 2 % der Ruheenergie von $511\\,\\mathsf{keV}$, die Elektronen sind deutlich langsamer als das Licht.",
          "Bei $10\\,\\mathsf{kV}$ fliegen die Elektronen fast mit Lichtgeschwindigkeit, aber die Wellenlänge hängt kaum von der Masse ab.",
          "Die Elektronen fliegen bei $10\\,\\mathsf{kV}$ mit etwa einem Fünftel der Lichtgeschwindigkeit, deshalb ändert sich die Wellenlänge um etwa ein Fünftel.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Vergleiche die Energie $e \\cdot U_{A}$ mit der Ruheenergie von $511\\,\\mathsf{keV}$. So nah an die Lichtgeschwindigkeit kommen die Elektronen damit nicht.",
          "Der Anteil an der Lichtgeschwindigkeit geht nicht eins zu eins in die Wellenlänge ein. Entscheidend ist, wie groß die Energie $e \\cdot U_{A}$ neben der Ruheenergie ist.",
        ],
        erklaerung: "Mit Korrektur gilt $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A} \\cdot (1 + \\frac{e \\cdot U_{A}}{2 \\cdot m \\cdot c^{2}})}}$. Der Faktor in der Klammer ist bei $10\\,\\mathsf{kV}$ nur etwa $1{,}01$. Die Wellenlänge ändert sich um etwa $0{,}5\\,\\%$. Erst bei viel höheren Spannungen zählt die Korrektur.",
      },
    },
    tipps: [
      "Schalte die relativistische Korrektur ein und vergleiche die Wellenlänge in den Zahlen zur Beugung.",
      "Vergleiche die kinetische Energie $e \\cdot U_{A}$ mit der Ruheenergie $m \\cdot c^{2}$ des Elektrons von etwa $511\\,\\mathsf{keV}$.",
      "Der Korrekturfaktor ist $1 + \\frac{e \\cdot U_{A}}{2 \\cdot m \\cdot c^{2}}$. Setze $U_{A} = 10\\,\\mathsf{kV}$ ein und vergleiche $e \\cdot U_{A}$ mit $2 \\cdot m \\cdot c^{2}$.",
    ],
    lernziel: "Du schätzt ab, wie groß die relativistische Korrektur bei der Elektronenbeugung ist, und siehst, dass sie bei Röhrenspannungen klein bleibt (erhöhtes Anforderungsniveau).",
    fragen: { vorher: "Wie groß ist die kinetische Energie eines Elektrons nach $10\\,\\mathsf{kV}$ im Vergleich zu seiner Ruheenergie von $511\\,\\mathsf{keV}$?", nachher: "Bei welcher Spannung würdest du die Korrektur nicht mehr weglassen?" },
    verstaendnis: {
      frage: "Die Korrektur beträgt bei deiner Spannung weniger als 1 %. Wann darfst du sie bei der Auswertung der Röhre weglassen?",
      optionen: ["Wenn sie kleiner ist als die Messunsicherheit der Auswertung", "Nie, die Korrektur muss bei jeder Spannung berücksichtigt werden", "Nur bei Spannungen unter $1\\,\\mathsf{kV}$, denn dort ist sie null"],
      richtig: 0,
      erklaerung: "Der Messschieber lässt sich nur auf etwa $0{,}1\\,\\mathsf{mm}$ ablesen, das sind bei einem Ring von $20\\,\\mathsf{mm}$ rund $0{,}5\\,\\%$. Dazu kommt, dass der Ring unscharf ist. Die Messunsicherheit ist also mindestens so groß wie die Korrektur von etwa $0{,}5\\,\\%$, und die Korrektur geht darin unter.",
    },
    kriterien: "Korrekturfaktor $1 + \\frac{e \\cdot U_{A}}{2 \\cdot m \\cdot c^{2}} \\approx 1{,}0098$ bei 10 kV; $\\lambda$ ändert sich um etwa $-0{,}5\\,\\%$.",
    musterloesung: { zustand: { rel: true }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "beugung-9-folien-vergleich",
    titel: "Zwei Folien vergleichen",
    sim: "elektronenbeugung",
    anknuepfung: "Laut Bragg hängt der Winkel auch von $d$ ab. Zeigt die Röhre das, wenn nur die Folie wechselt?",
    aufgabe: "Wie ändert sich der innere Ring, wenn du statt Graphit die Folie X einsetzt? Am echten Gerät wäre das eine zweite Röhre. Entscheide, was gleich bleiben muss. Miss $D_{1}$ für beide Folien: Backen anlegen, übernehmen, am Nonius ablesen.",
    ablauf: {
      tun: [
        { titel: "Vergleichen", text: "Miss $D_{1}$ mit Graphit und mit der Folie X: Backen anlegen, übernehmen, am Nonius ablesen. Entscheide selbst, was gleich bleiben muss.", regler: ["folie", "U"], bild: "sp-nonius" },
      ],
    },
    setup: { start: { U: 5000, Bm: 0, D1: 0.0233, rel: false, folie: 0, zahlen: false, ablesen: 1 }, gesperrt: ["Bm", "rel", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "messschieber"] },
    anzeigen: ["sp-nonius"],
    ziel: {
      typ: "kontrollreihe",
      spalte: "D1",
      von: 0.005,
      bis: 0.06,
      n: 2,
      beschreibung: "Zwei Messungen des inneren Rings bei derselben Spannung, eine mit jeder Folie",
      konstant: ["U"],
    },
    tipps: [
      "Wenn du die Folie und die Spannung gleichzeitig änderst, weißt du nicht, welche von beiden den Ring verändert hat. Was darf sich zwischen zwei Messungen nur ändern?",
      "Stelle eine Spannung ein, miss mit dem Messschieber den inneren Ring, übernimm die Einstellung und lies $D_{1}$ am Nonius ab. Wechsle dann nur die Folie und miss noch einmal.",
      "Zum Beispiel $U_{A} = 5\\,\\mathsf{kV}$: einmal mit Graphit, einmal mit der Folie X. In der Tabelle stehen dann zwei Zeilen mit derselben Spannung und verschiedenem $D_{1}$.",
    ],
    lernziel: "Du hältst die Spannung konstant und änderst nur die Folie. So erkennst du, dass der Netzebenenabstand den Ring verändert (Variablenkontrolle bei einer Größe mit festen Stufen).",
    fragen: { vorher: "Was kann den Durchmesser des inneren Rings alles verändern? Welche Größe willst du bei beiden Messungen gleich lassen?", nachher: "Welche Größe hast du bei beiden Folien gleich gelassen und warum? Was hättest du nicht mehr sagen können, wenn du auch die Spannung geändert hättest?" },
    verstaendnis: {
      frage: "Bei gleicher Spannung hat die Folie X einen kleineren inneren Ring als Graphit. Was schließt du daraus?",
      optionen: [
        "Die Elektronen haben in der Folie X eine kleinere Wellenlänge, deshalb ist der Ring kleiner.",
        "Der Netzebenenabstand der Folie X ist größer, denn bei gleicher Wellenlänge gilt $D \\sim \\frac{1}{d}$.",
        "Der Netzebenenabstand der Folie X ist kleiner, denn ein kleiner Ring heißt ein enger Kristall.",
      ],
      richtig: 1,
      erklaerung: "Die Spannung war gleich, also hatten die Elektronen dieselbe Wellenlänge. Dann kann nur die Folie den Ring verändert haben. Aus $D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}$ folgt: Ein kleinerer Ring gehört zu einem größeren Netzebenenabstand $d$. Die Wellenlänge ändert sich nicht durch die Folie, sondern nur durch die Spannung.",
    },
    kriterien: "Kontrollreihe: Die größte Gruppe von Zeilen mit gleicher Spannung muss zwei verschiedene $D_{1}$ enthalten, also beide Folien. Wechselt die Spannung zwischen den Folien, meldet die Prüfung, dass $U_{A}$ verändert wurde. Musterlösung: Graphit und Folie X bei $5\\,\\mathsf{kV}$.",
    musterloesung: { messreihe: [messpunktFolie(5000, 0), messpunktFolie(5000, 1)] },
  },
  {
    id: "beugung-10-nonius-ablesen",
    titel: "Nonius ablesen üben",
    sim: "elektronenbeugung",
    anknuepfung: "Bevor du misst, kannst du das Ablesen am echten Gerät üben.",
    zusatz: true,
    aufgabe: "Miss den inneren Ring bei drei Spannungen: Backen an den Ring schieben, Einstellung übernehmen, $D_{1}$ in der Lupe ablesen und in mm eintragen.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei drei Spannungen. Schiebe die Backen auf den inneren Ring, übernimm den Messwert, lies $D_{1}$ am Nonius ab und trag ihn in $\\mathsf{mm}$ ein.", regler: ["U"], bild: "sp-nonius" },
      ],
    },
    setup: { start: { U: 5000, Bm: 0, D1: 0.0233, D2: 0.0383, rel: false, zahlen: false, ablesen: 1 }, gesperrt: ["Bm", "rel", "folie", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "messschieber"] },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "messreihe", spalte: "D1", von: 0.005, bis: 0.06, n: 3, beschreibung: "Drei abgelesene Durchmesser des inneren Rings bei verschiedenen Spannungen" },
    tipps: [
      "Schau zuerst auf den Nullstrich des Nonius. Der Hauptstrich links davon gibt die ganzen Millimeter. Die Zahlen an der Hauptskala sind in cm: Die 2 steht für $20\\,\\mathsf{mm}$, jeder kleine Strich ist 1 mm.",
      "Suche den Nonius-Strich, der mit einem Hauptstrich in einer Linie liegt. Seine Nummer sind die Zehntel Millimeter. Die gestrichelte Hilfslinie zeigt dir diesen Strich.",
      "Beispiel: Der Nullstrich steht zwischen den Hauptstrichen 22 und 23, der Nonius-Strich 4 liegt in einer Linie mit einem Hauptstrich. Dann ist die Öffnung $22{,}4\\,\\mathsf{mm}$. Trage sie in mm ein.",
    ],
    lernziel: "Du liest die Öffnung eines Messschiebers mit Nonius auf $0{,}1\\,\\mathsf{mm}$ genau ab: ganze Millimeter an der Hauptskala, Zehntel am fluchtenden Nonius-Strich.",
    fragen: { vorher: "Warum ist ein Nonius genauer als die Hauptskala allein, obwohl die Striche der Hauptskala nur 1 mm auseinander liegen?" },
    verstaendnis: {
      frage: "Der Nullstrich des Nonius steht zwischen den Hauptstrichen 31 und 32. Der Nonius-Strich 7 liegt mit einem Hauptstrich in einer Linie. Welche Öffnung liest du ab?",
      optionen: ["$31{,}7\\,\\mathsf{mm}$", "$32{,}7\\,\\mathsf{mm}$", "$31{,}07\\,\\mathsf{mm}$"],
      richtig: 0,
      erklaerung: "Die ganzen Millimeter liest du links vom Nullstrich: 31. Der Nonius-Strich 7 gibt sieben Zehntel Millimeter dazu. Das macht $31{,}7\\,\\mathsf{mm}$. Der Hauptstrich 32 liegt rechts vom Nullstrich und zählt nicht mit.",
    },
    kriterien: "Einstieg in das realistische Messen: Der innere Durchmesser $D_{1}$ kommt nicht mehr automatisch in die Tabelle, das Kind liest ihn am Nonius ab ($D_{2}$ bestimmt die App selbst und zeigt es nicht an). Die Lupe zeigt eine Hilfslinie am fluchtenden Nonius-Strich, die Toleranz ist $0{,}25\\,\\mathsf{mm}$ (später ohne Hilfslinie $0{,}15\\,\\mathsf{mm}$). Die Tabelle nennt die Art des Fehlers, nie den Sollwert.",
    musterloesung: { messreihe: [3000, 5000, 8000].map((U) => messpunkt(U)) },
  },
];

/** Liste für das Register: die beiden Messlevel des Selbsttests (Ring, h) stehen vorn, die Reihenfolge im Kurs legt KURS fest */
const VORN = ["beugung-1-ring", "beugung-6-h"];
export const BEUGUNG_LEVEL: KursLevel[] = [...VORN.map((id) => ALLE_LEVEL.find((l) => l.id === id)!), ...ALLE_LEVEL.filter((l) => !VORN.includes(l.id))];

const nach = (id: string) => BEUGUNG_LEVEL.find((l) => l.id === id)!;

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: beugung/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "beugung-e-welle",
    titel: "Elektronen als Welle",
    lernziel: "Du erklärst, wie die Röhre schnelle Elektronen erzeugt und wovon ihre Wellenlänge abhängt.",
    anknuepfung: "Ringe wie bei Licht durch gedrehte Gitter: Verhalten sich Elektronen wie eine Welle? Dann müssten sie eine Wellenlänge haben.",
    bloecke: [
      { typ: "text", text: "Bei Licht zeigt die Ringgröße die Wellenlänge: größere Wellenlänge, größere Ringe. Deine Elektronenringe wachsen bei kleinerer Spannung, also bei langsameren Elektronen.\n\nLouis de Broglie vermutete 1924: Zu jedem Teilchen mit Impuls $p = m \\cdot v$ gehört eine Wellenlänge." },
      { typ: "formel", tex: "\\lambda = \\frac{h}{p} = \\frac{h}{m \\cdot v}", text: "$p$ ist der Impuls, $m$ die Masse, $h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$ das plancksche Wirkungsquantum. Bei fester Masse ist $\\lambda$ antiproportional zur Geschwindigkeit $v$." },
      { typ: "bild", bild: "beugung-roehre", unterschrift: "Schema der Röhre, nicht maßstäblich. Die Glühkathode sendet Elektronen aus, $U_{A}$ beschleunigt sie, die Graphitfolie beugt sie, auf dem Schirm entstehen Ringe." },
      { typ: "text", text: "Auf dem Weg zur Anode nimmt jedes Elektron die Energie $e \\cdot U_{A}$ auf. Sie wird zu $\\frac{1}{2} \\cdot m \\cdot v^{2}$, also wächst $v$ wie $\\sqrt{U_{A}}$. Daraus folgt:" },
      { typ: "formel", tex: "\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}", text: "$U_{A}$ ist die Beschleunigungsspannung, $m$ die Masse des Elektrons, $e$ die Elementarladung." },
      { typ: "bild", bild: "beugung-wellenlaenge", unterschrift: "Verstelle die Spannung. Die parallelen Atomreihen im Kristall heißen Netzebenen. Die Welle zeigt nur die Wellenlänge, das Elektron fliegt nicht auf dieser Kurve." },
      { typ: "merke", text: "De Broglie: $\\lambda = \\frac{h}{m \\cdot v}$. Je schneller das Elektron, desto kleiner die Wellenlänge. Bei $5\\,\\mathsf{kV}$ ist $\\lambda$ etwa $17\\,\\mathsf{pm}$, rund ein Zehntel der Atomabstände im Kristall. Deshalb wird nur um wenige Grad gebeugt." },
    ],
    fragen: [
      {
        frage: "Wovon hängt die Wellenlänge der Elektronen in der Röhre ab?",
        optionen: [
          "Vom Impuls der Elektronen, also von der Beschleunigungsspannung $U_{A}$",
          "Von der Zahl der Elektronen, die pro Sekunde auf die Folie treffen",
          "Vom Netzebenenabstand der Graphitfolie",
        ],
        richtig: 0,
        erklaerung: "Nach $\\lambda = \\frac{h}{p}$ zählt nur der Impuls, und den legt $U_{A}$ fest. Wie viele Elektronen ankommen, ändert die Helligkeit, nicht die Wellenlänge. Der Netzebenenabstand bestimmt erst später, unter welchem Winkel die Ringe entstehen.",
      },
      {
        frage: "Auch ein fliegender Ball hat eine Wellenlänge. Warum merkst du im Alltag nichts davon?",
        optionen: [
          "Der Impuls des Balls ist so groß, dass $\\lambda = \\frac{h}{p}$ unvorstellbar klein ist.",
          "Nur geladene Teilchen haben eine Wellenlänge, der Ball ist neutral.",
          "Der Ball ist zu langsam, bei kleiner Geschwindigkeit verschwindet die Welle.",
        ],
        richtig: 0,
        erklaerung: "Für einen Ball von $0{,}4\\,\\mathsf{kg}$ mit $10\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$ ist $p = 4\\,\\frac{\\mathsf{kg \\cdot m}}{\\mathsf{s}}$ und $\\lambda$ etwa $1{,}7 \\cdot 10^{-34}\\,\\mathsf{m}$. Das kann niemand messen. Bei kleinerer Geschwindigkeit wird die Wellenlänge sogar größer, und jedes Teilchen hat eine, auch ungeladene.",
      },
    ],
    kriterien: "Einstieg: de-Broglie-Wellenlänge aus der Beschleunigungsspannung (Energiesatz, Impuls). Beide Fragen prüfen das Verständnis von $\\lambda = \\frac{h}{p}$; die Rechnung mit Zahlen folgt im Level „Die Spannung für 20 pm berechnen“.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-ringlambda",
    titel: "Vom Ring zur Wellenlänge",
    lernziel: "Du bestimmst aus dem Durchmesser eines Rings die Wellenlänge der Elektronen.",
    anknuepfung: "Beim Licht gibt eine größere Wellenlänge größere Ringe. Wie viel Wellenlänge steckt in einem Ring auf dem Schirm?",
    bloecke: [
      { typ: "bild", bild: "beugung-winkel", unterschrift: "Nicht maßstäblich, der Winkel ist stark vergrößert. $\\alpha$ ist der Winkel, um den die Folie den Strahl ablenkt." },
      { typ: "text", text: "Die Atomreihen der Folie wirken auf die Elektronenwelle wie ein Gitter mit dem Abstand $d$. Wie beim optischen Gitter gehört zum ersten hellen Ring:" },
      { typ: "formel", tex: "\\sin(\\alpha) \\approx \\frac{\\lambda}{d}", text: "Auf dem Schirm liegt der Ring um den halben Durchmesser $D$ neben der Mitte. Zwischen Folie und Schirm liegt die Strecke $L = 13{,}5\\,\\mathsf{cm}$. Deshalb gilt:" },
      { typ: "formel", tex: "\\tan(\\alpha) = \\frac{D / 2}{L}", text: "Weil $\\lambda$ viel kleiner als $d$ ist, ist $\\alpha$ klein. Bei kleinen Winkeln sind Sinus und Tangens fast gleich. Setze also beide Ausdrücke gleich:" },
      { typ: "formel", tex: "D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}", text: "Nach der Wellenlänge aufgelöst:" },
      { typ: "formel", tex: "\\lambda \\approx \\frac{D \\cdot d}{2 \\cdot L}", text: "Zum Beispiel $D = 25\\,\\mathsf{mm}$ und $d = 213\\,\\mathsf{pm}$ (innerer Ring von Graphit): $\\lambda \\approx 19{,}7\\,\\mathsf{pm}$." },
      { typ: "merke", text: "Für die kleinen Winkel der Röhre gilt $\\lambda \\approx \\frac{D \\cdot d}{2 \\cdot L}$ ($D$ Ringdurchmesser, $d$ Abstand der Atomreihen, $L$ Abstand Folie bis Schirm). Weil $\\lambda$ wie $\\frac{1}{\\sqrt{U_{A}}}$ kleiner wird, gilt auch $D \\sim \\frac{1}{\\sqrt{U_{A}}}$." },
    ],
    fragen: [
      {
        frage: "Bei gleicher Röhre ist ein Ring doppelt so groß wie vorher. Was weißt du über die Wellenlänge der Elektronen?",
        optionen: ["Sie ist halb so groß wie vorher.", "Sie ist doppelt so groß wie vorher.", "Sie ist viermal so groß wie vorher."],
        richtig: 1,
        erklaerung: "$D$ ist proportional zu $\\lambda$: Der Faktor beim Durchmesser ist derselbe wie bei der Wellenlänge. Halb so groß wäre es, wenn der Ring mit wachsendem $\\lambda$ schrumpfte. Ein Quadrat kommt in der Beziehung nicht vor.",
      },
      {
        frage: "Ein Ring hat $D = 30\\,\\mathsf{mm}$, dazu gehören $d = 213\\,\\mathsf{pm}$ und $L = 13{,}5\\,\\mathsf{cm}$. Wie groß ist $\\lambda$?",
        optionen: ["$23{,}7\\,\\mathsf{pm}$", "$47{,}3\\,\\mathsf{pm}$", "$23{,}7\\,\\mathsf{nm}$"],
        richtig: 0,
        erklaerung: "Im Nenner steht $2 \\cdot L$, ohne die $2$ kommt das Doppelte heraus. Außerdem müssen alle Längen in derselben Einheit stehen: $30\\,\\mathsf{mm} = 0{,}030\\,\\mathsf{m}$. Setzt du $30$ statt $0{,}030$ ein, ist das Ergebnis um den Faktor $1000$ zu groß.",
      },
    ],
    kriterien: "Auswertung der Ringe für alle: $D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}$ aus der Gitterbeugung ($\\sin(\\alpha) \\approx \\frac{\\lambda}{d}$) und der Geometrie ($\\tan(\\alpha) = \\frac{D / 2}{L}$) bei kleinen Winkeln, ohne Bragg-Winkel. Die genaue Rechnung folgt im Kapitel für erhöhtes Niveau.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-bragg",
    titel: "Warum entstehen Ringe?",
    lernziel: "Du erklärst mit der Bragg-Bedingung, warum die Elektronen an der Folie nur unter bestimmten Winkeln abgelenkt werden und warum auf dem Schirm Ringe entstehen.",
    anknuepfung: "Offen ist noch, warum die Ringe genau dort liegen. Dafür brauchst du den Aufbau des Kristalls.",
    bloecke: [
      { typ: "text", text: "Die Atome eines Kristalls liegen in Ebenen, den Netzebenen, im festen Abstand $d$. An jeder Ebene wird ein kleiner Teil der Welle zurückgeworfen, ähnlich wie an einem Spiegel.\n\nDie an der zweiten Ebene zurückgeworfene Welle hat einen längeren Weg als die von der ersten. Der Umweg besteht aus zwei Stücken der Länge $d \\cdot \\sin(\\theta)$.\n\nIst dieser Umweg ein ganzes Vielfaches von $\\lambda$, verstärken sich alle Teilwellen." },
      { typ: "bild", bild: "beugung-kristall", unterschrift: "Stelle $\\theta$ ein. Die hervorgehobenen Stücke sind der Umweg. Winkel und Wellenlänge sind stark vergrößert." },
      { typ: "formel", tex: "2 \\cdot d \\cdot \\sin(\\theta) = n \\cdot \\lambda", text: "Bragg-Bedingung: $\\theta$ ist der Winkel zwischen Strahl und Netzebene, $n = 1, 2, \\dots$ zählt die Wellenlängen im Umweg. Der Strahl wird um $2\\theta$ abgelenkt." },
      { typ: "text", text: "In der Röhre ist $\\lambda$ viel kleiner als $d$, deshalb ist $\\theta$ nur wenige Grad groß, und es gilt $n = 1$. Die vielen winzigen Kristalle liegen in allen Richtungen: Die passenden lenken rundum unter demselben Winkel ab, es entsteht ein Kegel." },
      { typ: "bild", bild: "beugung-kegel", unterschrift: "Der Kegel trifft den Schirm in einem Kreis. Größeres $\\theta$ gibt einen größeren Ring." },
      { typ: "merke", text: "Bragg-Bedingung: $2 \\cdot d \\cdot \\sin(\\theta) = n \\cdot \\lambda$. Graphit hat zwei Netzebenenabstände, $d_{1} = 213\\,\\mathsf{pm}$ und $d_{2} = 123\\,\\mathsf{pm}$, deshalb zwei Ringe. Zum größeren Abstand gehört der innere Ring." },
    ],
    fragen: [
      {
        frage: "Warum siehst du einen schmalen Ring und keine gleichmäßig helle Scheibe?",
        optionen: [
          "Die Elektronen werden von der Folie gleichmäßig in alle Richtungen gestreut.",
          "Nur unter dem Bragg-Winkel verstärken sich die Wellen, und das gilt rundum um den Strahl.",
          "Der Leuchtschirm leuchtet nur an seinem Rand, die Mitte reagiert nicht auf Elektronen.",
        ],
        richtig: 1,
        erklaerung: "Die Teilwellen verstärken sich nur, wenn der Umweg ein ganzes Vielfaches der Wellenlänge beträgt, also unter dem Bragg-Winkel $\\theta$ (für die Ringe in der Röhre mit $n = 1$ genau eine Wellenlänge). In jeder Richtung um den Strahl gibt es Kristallite, die das erfüllen, darum entsteht ein Kegel und auf dem Schirm ein Ring. Bei gleichmäßiger Streuung in alle Richtungen gäbe es eine helle Scheibe. Der Schirm leuchtet überall, wo Elektronen auftreffen.",
      },
      {
        frage: "Zu welchem Netzebenenabstand gehört der innere der beiden Ringe?",
        optionen: [
          "Zum kleineren Abstand $d_{2}$, denn je kleiner der Abstand, desto kleiner der Winkel $\\theta$.",
          "Zum größeren Abstand $d_{1}$, denn dort ist der Winkel $\\theta$ kleiner.",
          "Zum größeren Abstand $d_{1}$, denn ein größerer Abstand lenkt die Elektronen stärker ab.",
        ],
        richtig: 1,
        erklaerung: "Für $n = 1$ folgt aus der Bragg-Bedingung $\\sin(\\theta) = \\frac{\\lambda}{2 \\cdot d}$. Ein größeres $d$ gibt einen kleineren Winkel und damit einen kleineren Ring. Ein kleinerer Abstand wie $d_{2}$ gibt dagegen den größeren Winkel und den äußeren Ring.",
      },
    ],
    kriterien: "Bragg-Bedingung als Modell (Reflexion an Netzebenen, Gangunterschied $2 \\cdot d \\cdot \\sin(\\theta)$) und Entstehung des Rings aus der Kegelfläche. Die Erklärung knüpft an die beobachteten Ringe der Level davor an. Die Fragen sind neu, die Ringe-statt-Punkte-Frage stellt weiterhin das Level „Den inneren Ring auf 30 mm bringen“.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-ring",
    titel: "Ringgröße genau berechnen",
    lernziel: "Du rechnest vom Ringdurchmesser auf den Winkel und die Wellenlänge und weißt, warum der Durchmesser proportional zu $\\frac{1}{\\sqrt{U_{A}}}$ ist.",
    anknuepfung: "Du kennst den Winkel aus Bragg. Auf dem Schirm misst du aber einen Durchmesser.",
    bloecke: [
      { typ: "text", text: "Auf dem Schirm misst du den Durchmesser $D$ eines Rings. Zwischen Folie und Schirm liegt die Strecke $L$. Der abgelenkte Strahl schließt mit dem ursprünglichen Strahl den Winkel $2\\theta$ ein, das ist der Ablenkwinkel $\\alpha$ von früher. Er trifft den Schirm im Abstand $L \\cdot \\tan(2\\theta)$ von der Mitte, das ist der Radius des Rings." },
      { typ: "formel", tex: "D = 2 \\cdot L \\cdot \\tan(2\\theta)", text: "$L = 13{,}5\\,\\mathsf{cm}$ ist der Abstand zwischen Folie und Schirm." },
      { typ: "text", text: "Die Winkel sind in dieser Röhre klein, nur wenige Grad. Dann gilt für den Winkel im Bogenmaß $\\sin(\\theta) \\approx \\theta$ und $\\tan(2\\theta) \\approx 2\\theta$. Mit $\\theta \\approx \\frac{\\lambda}{2 \\cdot d}$ aus der Bragg-Bedingung ergibt sich eine einfache Näherung:" },
      { typ: "formel", tex: "D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}", text: "Ein größerer Netzebenenabstand $d$ gibt einen kleineren Ring, eine größere Wellenlänge $\\lambda$ einen größeren Ring. Mit $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ folgt $D \\sim \\frac{1}{\\sqrt{U_{A}}}$." },
      { typ: "bild", bild: "beugung-zahlen", unterschrift: "Wähle Spannung und Ring und vergleiche die genaue Rechnung mit der Näherung." },
      { typ: "merke", text: "Es gilt $D \\sim \\frac{1}{\\sqrt{U_{A}}}$. Trägst du $D$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ auf, liegen die Punkte in guter Näherung auf einer Ursprungsgeraden." },
    ],
    fragen: [
      {
        frage: "Welche Näherung steckt in der Formel $D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}$?",
        optionen: [
          "Der Winkel ist so klein, dass $\\sin(\\theta) \\approx \\theta$ und $\\tan(2\\theta) \\approx 2\\theta$ gilt.",
          "Die Elektronen fliegen nahezu mit Lichtgeschwindigkeit, ihre Masse darf man deshalb vernachlässigen.",
          "Die Folie ist so dünn, dass jede Netzebene nur ein einziges Atom enthält.",
        ],
        richtig: 0,
        erklaerung: "Für Winkel von nur wenigen Grad sind Sinus und Tangens im Bogenmaß fast gleich dem Winkel. Bei den Spannungen der Röhre weicht die Näherung um weniger als 2 % ab. Die Geschwindigkeit der Elektronen geht über die Wellenlänge ein und hat mit dieser Näherung nichts zu tun.",
      },
      {
        frage: "Jemand rechnet $D = 2 \\cdot L \\cdot \\tan(\\theta)$ mit dem Bragg-Winkel $\\theta$. Was ist falsch?",
        optionen: [
          "Der Strahl wird um $2\\theta$ abgelenkt, nicht um $\\theta$. Es muss $\\tan(2\\theta)$ heißen.",
          "Für den Durchmesser braucht man den Sinus statt des Tangens.",
          "Der Winkel $\\theta$ muss im Bogenmaß eingesetzt werden, sonst stimmt die Formel.",
        ],
        richtig: 0,
        erklaerung: "$\\theta$ ist der Winkel zwischen Strahl und Netzebene. Die Reflexion dreht den Strahl um das Doppelte, also um $2\\theta$. Mit dem Tangens und dem Abstand $L$ wird daraus der Radius des Rings, mal 2 der Durchmesser. Zahlenbeispiel bei $5\\,\\mathsf{kV}$: Mit $\\tan(2{,}33^{\\circ})$ statt $\\tan(4{,}67^{\\circ})$ kämen etwa $11\\,\\mathsf{mm}$ statt $22\\,\\mathsf{mm}$ heraus, der Ring wäre nur halb so groß.",
      },
    ],
    kriterien: "Geometrie des Rings ($D = 2 \\cdot L \\cdot \\tan(2\\theta)$), Kleinwinkelnäherung und $D \\sim \\frac{1}{\\sqrt{U_{A}}}$ als Vorbereitung auf die Messaufträge. Das Widget zeigt $\\lambda$, $\\theta$ und $D$ zu jeder Spannung, die Rechnung im Level „Die Spannung für 20 pm berechnen“ ist damit auch durch Probieren zu finden.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-nonius",
    titel: "So liest du den Nonius ab",
    lernziel: "Du liest die Öffnung eines Messschiebers mit Nonius auf $0{,}1\\,\\mathsf{mm}$ genau ab.",
    anknuepfung: "Der Ringdurchmesser ist klein. Um Zehntelmillimeter zu erkennen, hat der Messschieber eine zweite Skala.",
    bloecke: [
      { typ: "text", text: "Mit der Hauptskala allein liest du ganze Millimeter. Der Nonius ist eine bewegliche Hilfsskala. Seine zehn Teile sind zusammen genau $9\\,\\mathsf{mm}$ lang, jeder Teil also $0{,}9\\,\\mathsf{mm}$. Die Zahlen an der Hauptskala sind Zentimeter, jeder kleine Strich ist $1\\,\\mathsf{mm}$, die 2 steht für $20\\,\\mathsf{mm}$. Dadurch liegt bei jeder Öffnung ein anderer Nonius-Strich mit einem Hauptstrich in einer Linie, und dieser Strich verrät die Zehntel." },
      { typ: "bild", bild: "beugung-nonius", unterschrift: "Verstelle die Öffnung, lies ab und prüfe dich mit „Wert zeigen“. Die Hilfslinie markiert den Strich, der mit einem Hauptstrich in einer Linie liegt." },
      { typ: "text", text: "Beispiel. Der Nullstrich steht zwischen den Hauptstrichen 18 und 19 (das sind $18\\,\\mathsf{mm}$ und $19\\,\\mathsf{mm}$), und der Nonius-Strich 4 liegt mit einem Hauptstrich in einer Linie. Du liest 18 ganze Millimeter und 4 Zehntel ab, also $18{,}4\\,\\mathsf{mm}$." },
      { typ: "merke", text: "So gehst du vor.\n1. Lies links vom Nullstrich des Nonius die ganzen Millimeter an der Hauptskala ab.\n2. Suche den Nonius-Strich, der mit einem Hauptstrich in einer Linie liegt. Seine Nummer sind die Zehntel Millimeter.\n3. Schreibe beide Teile zusammen auf." },
    ],
    fragen: [
      {
        frage: "Der Nullstrich des Nonius steht zwischen den Hauptstrichen 24 und 25. Der Nonius-Strich 3 liegt mit einem Hauptstrich in einer Linie. Welche Öffnung liest du ab?",
        optionen: ["$25{,}3\\,\\mathsf{mm}$", "$24{,}3\\,\\mathsf{mm}$", "$24{,}03\\,\\mathsf{mm}$"],
        richtig: 1,
        erklaerung: "Die ganzen Millimeter liest du links vom Nullstrich: 24. Der Nonius-Strich 3 gibt drei Zehntel Millimeter dazu. Das macht $24{,}3\\,\\mathsf{mm}$. Der Hauptstrich 25 liegt rechts vom Nullstrich und zählt nicht mit. Drei Zehntel sind $0{,}3\\,\\mathsf{mm}$, nicht $0{,}03\\,\\mathsf{mm}$.",
      },
    ],
    kriterien: "Ablesen am Nonius (10 Teile auf $9\\,\\mathsf{mm}$) mit einem Widget zum Üben ohne Röhre. Das Level „Nonius ablesen üben“ stellt seine eigene Frage zum Ablesen.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-optik",
    titel: "Ringe kennst du vom Licht",
    lernziel: "Du deutest die Ringe mit einem Versuch aus der Optik als Interferenz von Wellen.",
    anknuepfung: "Die Elektronen sind geladene Teilchen. Aber fliegende Kugeln machen keine Ringe. Wo sonst siehst du so ein Muster?",
    bloecke: [
      { typ: "text", text: "Schickst du Laserlicht durch ein Kreuzgitter, also durch sehr viele feine Spalte in zwei Richtungen, siehst du einzelne helle Punkte. Sie entstehen durch Interferenz: Nur in bestimmten Richtungen treffen Wellenberge auf Wellenberge." },
      { typ: "bild", bild: "beugung-optik", unterschrift: "Modell. Jedes zusätzliche Gitter liegt verdreht. Wähle die Lichtfarbe und die Zahl der Gitter." },
      { typ: "text", text: "Liegen viele kleine Gitter in allen Drehlagen nebeneinander, verschmieren die Punkte zu Ringen. In der Graphitfolie liegen winzige Kristalle ebenfalls in allen Lagen, ihre Atomreihen wirken als Gitter.\n\nRinge sind also ein Zeichen für Interferenz, und Interferenz gibt es nur bei Wellen." },
      { typ: "merke", text: "Licht durch viele gedrehte Gitter gibt Ringe. Größere Wellenlänge gibt größere Ringe. Elektronen an der Graphitfolie geben ebenfalls Ringe: Sie zeigen Interferenz, eine Eigenschaft von Wellen." },
    ],
    fragen: [
      {
        frage: "Warum entstehen beim Licht aus Punkten Ringe, wenn viele verdrehte Gitter zusammenkommen?",
        optionen: [
          "Das Licht wird im Gitter im Kreis herumgelenkt, bis es den Schirm trifft.",
          "Jedes Gitter dreht seine Punkte mit, und zusammen füllen sie Kreise um die Mitte.",
          "Die Gitter streuen das Licht zufällig, so dass es sich gleichmäßig verteilt.",
        ],
        richtig: 1,
        erklaerung: "Die Richtung der Punkte hängt an der Lage des Gitters. Dreht man das Gitter, wandert jeder Punkt auf einem Kreis, sein Abstand zur Mitte bleibt. Weder wird Licht im Kreis geführt, noch ist es zufällig verteilt: Dann gäbe es keine scharfen Ringe.",
      },
      {
        frage: "Was zeigen die Ringe in der Elektronenröhre über die Elektronen?",
        optionen: [
          "Sie sind in Wirklichkeit Licht, denn nur Licht kann Ringe erzeugen.",
          "Sie stoßen wie kleine Kugeln an den Atomen ab und prallen in Kreisen weg.",
          "Sie zeigen an der Folie Interferenz, also eine Eigenschaft von Wellen.",
        ],
        richtig: 2,
        erklaerung: "Elektronen sind kein Licht: Sie haben Ladung und Masse, ein Magnet lenkt sie ab. Abprallende Kugeln ergäben eine breite Scheibe, keine scharfen Ringe.",
      },
    ],
    kriterien: "Optische Analogie (Kreuzgitter, gedreht) zur Deutung der Ringe als Interferenz. Aufgegriffene Fehlvorstellung: Elektronen prallen wie Kugeln an Atomen ab.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-quanten",
    titel: "Teilchen oder Welle?",
    lernziel: "Du erklärst, warum Elektronen weder nur Teilchen noch nur Wellen sind.",
    anknuepfung: "Der Magnet sagt: Teilchen. Die Ringe sagen: Welle. Was passiert, wenn die Elektronen einzeln kommen?",
    bloecke: [
      { typ: "text", text: "Stell dir den Strahl so schwach vor, dass immer nur ein Elektron unterwegs ist. Jedes trifft an genau einer Stelle auf den Schirm und hinterlässt einen Punkt." },
      { typ: "bild", bild: "beugung-einzeln", unterschrift: "Modell der Röhre bei sehr schwachem Strahl. Schicke immer mehr Elektronen los." },
      { typ: "text", text: "Wo ein einzelnes Elektron landet, kann niemand vorhersagen. Erst viele zusammen zeigen die Ringe. Die Welle gibt an, wie wahrscheinlich ein Elektron an jeder Stelle ankommt.\n\nDie Elektronen stoßen sich dafür nicht gegenseitig: Auch einzeln entsteht dasselbe Muster." },
      { typ: "merke", text: "Elektronen sind Quantenobjekte: Sie kommen einzeln an wie Teilchen, ihre Verteilung folgt aber einer Welle mit $\\lambda = \\frac{h}{m \\cdot v}$." },
    ],
    fragen: [
      {
        frage: "Ein Elektron trifft bei sehr schwachem Strahl auf den Schirm. Was siehst du?",
        optionen: [
          "Einen sehr schwachen, vollständigen Ring, weil sich das Elektron als Welle verteilt.",
          "Einen einzelnen Punkt, dessen Ort sich nicht vorhersagen lässt.",
          "Einen Punkt genau dort, wohin die Bahn des Elektrons ohne Folie zeigt.",
        ],
        richtig: 1,
        erklaerung: "Ein Elektron wird nie zu einem blassen Ring verteilt nachgewiesen. Es hinterlässt eine Stelle. Es folgt auch keiner festen Bahn, die man aus dem Start berechnen könnte: Nur die Wahrscheinlichkeit ist festgelegt.",
      },
      {
        frage: "Jemand sagt: „Die Ringe entstehen, weil sich die vielen Elektronen gegenseitig beeinflussen.“ Was spricht dagegen?",
        optionen: [
          "Das Muster entsteht auch dann, wenn immer nur ein Elektron unterwegs ist.",
          "Elektronen sind ungeladen und können sich deshalb nicht beeinflussen.",
          "Die Elektronen sind so schnell, dass sie erst am Schirm aufeinandertreffen.",
        ],
        richtig: 0,
        erklaerung: "Elektronen sind geladen, wie der Magnet zeigt. Sie treffen auch nicht am Schirm zusammen. Entscheidend ist der Fall mit nur einem Elektron zur Zeit: Ohne Partner kann keine gegenseitige Wirkung die Ringe erzeugen.",
      },
    ],
    kriterien: "Synthese zur Leitfrage: Teilchen- und Welleneigenschaften, statistische Deutung. Aufgegriffene Fehlvorstellung: Interferenz durch Wechselwirkung vieler Elektronen; Elektron fliegt auf einer Wellenbahn.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs „Elektronen als Welle“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Du untersuchst mit der Elektronenbeugungsröhre, ob Elektronen Teilchen oder Wellen sind.",
  leitfrage: "Sind Elektronen Teilchen oder Wellen?",
  antwort: "Elektronen sind Teilchen mit Masse und Ladung: Ein Magnet lenkt sie ab, und jedes kommt an einer einzelnen Stelle an. Hinter der Folie bilden sie aber Ringe wie eine Welle durch Interferenz, mit der de-Broglie-Wellenlänge $\\lambda = \\frac{h}{m \\cdot v}$. Sie sind also weder nur Teilchen noch nur Welle, sondern Quantenobjekte, deren Auftreffen die Welle nur mit Wahrscheinlichkeit festlegt.",
  kapitel: [
    {
      id: "beugung-ringe",
      titel: "Ringe auf dem Schirm",
      lernziel: "Du erzeugst die Beugungsringe, zeigst, dass geladene Teilchen fliegen, und vergleichst die Ringe mit der Beugung von Licht.",
      frage: "Was passiert, wenn Elektronen durch eine dünne Graphitfolie fliegen?",
      fazit: "Es entstehen Ringe, wie bei Licht an gedrehten Gittern, obwohl die Elektronen geladene Teilchen sind. Offen ist, welche Wellenlänge zu einem Elektron gehört.",
      level: [nach("beugung-1-ring"), nach("beugung-3-magnet"), erkl("beugung-e-optik")],
    },
    {
      id: "beugung-messen",
      titel: "Die Wellenlänge der Elektronen",
      lernziel: "Du berechnest die de-Broglie-Wellenlänge, prüfst mit eigenen Messungen den Zusammenhang mit der Geschwindigkeit und deutest das Ergebnis.",
      frage: "Welche Wellenlänge hat ein Elektron, und wovon hängt sie ab?",
      fazit: "Die Wellenlänge ist $\\lambda = \\frac{h}{m \\cdot v}$: Schnellere Elektronen haben kürzere Wellen, und deine Messung passt dazu. Elektronen kommen einzeln an, ihre Verteilung folgt der Welle.",
      level: [erkl("beugung-e-welle"), nach("beugung-2-vorhersage"), nach("beugung-4-lambda"), erkl("beugung-e-ringlambda"), erkl("beugung-e-nonius"), nach("beugung-10-nonius-ablesen"), nach("beugung-5-messreihe"), erkl("beugung-e-quanten")],
    },
    {
      id: "beugung-folien",
      titel: "Netzebenen und Bragg-Bedingung",
      lernziel: "Du erklärst mit der Bragg-Bedingung, wo die Ringe liegen, und prüfst den Einfluss des Netzebenenabstands.",
      frage: "Warum liegen die Ringe gerade dort, wo sie liegen?",
      fazit: "Verstärkung gibt es nur, wenn der Umweg zwischen Netzebenen ein ganzes Vielfaches der Wellenlänge ist. Offen ist, wie genau man damit $h$ oder unbekannte Abstände bestimmt.",
      niveau: "eA",
      level: [erkl("beugung-e-bragg"), nach("beugung-9-folien-vergleich")],
    },
    {
      id: "beugung-erweitert",
      titel: "Messen: h und unbekannte Folie",
      lernziel: "Du bestimmst $h$ und den Netzebenenabstand einer unbekannten Folie aus Messreihen und schätzt die relativistische Korrektur ab.",
      frage: "Was lässt sich mit den Ringen messen?",
      fazit: "Aus der Geraden $D$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ folgen $h$ oder, mit bekanntem $h$, der Netzebenenabstand eines unbekannten Kristalls.",
      niveau: "eA",
      level: [erkl("beugung-e-ring"), nach("beugung-6-h"), nach("beugung-7-folie-x"), nach("beugung-8-relativistisch")],
    },
  ],
};
