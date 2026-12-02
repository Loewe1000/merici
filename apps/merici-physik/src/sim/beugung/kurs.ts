// Kurs „Elektronen als Welle“ (Plan, Abschnitt S2): neun Level in vier Kapiteln. Ringe einstellen und vorhersagen, Magnet zeigt die Ladung,
// λ aus U_A, Durchmesser messen, h aus D gegen 1/√U_A, Folien vergleichen (Kontrollreihe), Netzebenenabstand einer unbekannten Folie und (eA) die relativistische Korrektur.
// Die Level sind Daten; der Selbsttest prüft jedes gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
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
    aufgabe: "Stelle die Beschleunigungsspannung $U_{A}$ so ein, dass der innere Ring einen Durchmesser von $30\\,\\mathsf{mm}$ hat. Prüfe es mit dem Messschieber. Unter den weiteren Einstellungen kannst du statt Graphit auch die Folie X einsetzen.",
    setup: { start: { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, zahlen: false }, gesperrt: ["Bm", "rel"], schema: false, werkzeuge: ["schirm", "messschieber"] },
    anzeigen: [],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "ringD1", wert: 0.03, tol: 0.0015, beschreibung: "Der innere Ring hat 30 mm Durchmesser (auf 1,5 mm genau)" },
      ],
    },
    tipps: [
      "Eine kleinere Spannung macht die Elektronen langsamer. Was passiert dann mit der Wellenlänge und mit den Ringen?",
      "Bei $5\\,\\mathsf{kV}$ ist der innere Ring kleiner als $30\\,\\mathsf{mm}$. Die Ringe werden größer, wenn die Spannung kleiner wird. Die Folie X gibt bei gleicher Spannung andere Ringe als Graphit.",
      "Es gilt $D \\sim \\frac{1}{\\sqrt{U_{A}}}$. Bei $5\\,\\mathsf{kV}$ ist der innere Ring bei Graphit etwa $22\\,\\mathsf{mm}$ groß. Um welchen Faktor muss $\\sqrt{U_{A}}$ kleiner werden, damit $D$ auf $30\\,\\mathsf{mm}$ wächst? Prüfe das Ergebnis mit dem Messschieber.",
    ],
    lernziel: "Du erzeugst die Beugungsringe und erkennst, dass ihr Durchmesser mit kleinerer Spannung wächst und dass jede Folie ihre eigene passende Spannung braucht.",
    fragen: { vorher: "Was passiert mit dem Durchmesser der Ringe, wenn du die Spannung kleiner machst?", nachher: "Wie ändert sich die nötige Spannung, wenn du die Folie X statt Graphit einsetzt? Erkläre es mit dem Netzebenenabstand." },
    verstaendnis: {
      frage: "Warum sind auf dem Schirm Ringe und keine einzelnen Punkte zu sehen?",
      optionen: [
        "Die Elektronen stoßen sich im Strahl gegenseitig ab und fächern sich deshalb zu einem Ring auf.",
        "Die Elektronen stoßen an den Atomen der Folie und werden dabei in alle Richtungen gestreut.",
        "Rundum um den Strahl liegen Kristallite, deren Netzebenen genau unter dem Bragg-Winkel stehen.",
      ],
      richtig: 2,
      erklaerung: "Die Elektronenwellen verstärken sich nur unter dem Bragg-Winkel $\\theta$, aber in jeder Richtung um den Strahl gibt es Kristallite, die ihn gerade passend haben. Alle abgelenkten Strahlen zusammen bilden einen Kegel und auf dem Schirm einen Ring. Würden die Elektronen in alle Richtungen gestreut, gäbe es eine helle Scheibe statt eines Rings.",
    },
    kriterien: "Zusammenhang $D \\sim \\lambda \\sim \\frac{1}{\\sqrt{U_{A}}}$ erfahren. Musterlösung $U_{A} = 2{,}7\\,\\mathsf{kV}$ bei Graphit. Die Folie ist frei: Mit der Folie X (größerer Netzebenenabstand) reicht $U_{A} = 2{,}3\\,\\mathsf{kV}$.",
    musterloesung: { zustand: { U: 2700 } },
  },
  {
    id: "beugung-2-vorhersage",
    titel: "Vorhersage: Die Spannung wird verdoppelt",
    sim: "elektronenbeugung",
    aufgabe: "Die Elektronen werden mit $U_{A} = 5\\,\\mathsf{kV}$ beschleunigt. Du verdoppelst die Spannung auf $10\\,\\mathsf{kV}$. Entscheide zuerst, was mit den Ringen passiert. Probiere es dann aus und begründe.",
    setup: { start: { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false }, gesperrt: ["Bm", "rel"], schema: false, werkzeuge: ["schirm"] },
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
        erklaerung: "Die de-Broglie-Wellenlänge $\\lambda = \\frac{h}{p}$ wird mit dem Impuls $p$ kleiner. Ein kleineres $\\lambda$ gibt nach der Bragg-Bedingung $2 \\cdot d \\cdot \\sin(\\theta) = \\lambda$ einen kleineren Winkel und damit einen kleineren Ring.",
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
    aufgabe: "Mit dem Magneten an der Röhre kannst du das Ringmuster verschieben. Verschiebe das ganze Muster um etwa $15\\,\\mathsf{mm}$ nach links. Die Spannung darfst du dabei auch ändern.",
    setup: { start: { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, zahlen: false }, gesperrt: ["rel"], schema: false, werkzeuge: ["schirm"] },
    anzeigen: [],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "verschiebung", wert: -0.015, tol: 0.0015, beschreibung: "Das Muster ist 15 mm nach links verschoben (auf 1,5 mm genau)" }],
    },
    tipps: [
      "Der Regler „Magnet an der Röhre“ hat zwei Richtungen. Probiere beide aus.",
      "Ein negativer Wert verschiebt das Muster nach links. Die Ringe selbst bleiben gleich groß. Auch die Spannung beeinflusst, wie weit der Magnet das Muster schiebt: Was passiert bei schnelleren und bei langsameren Elektronen?",
      "Je größer der Betrag der Feldstärke, desto weiter wandert das Muster. Taste dich in Schritten von $0{,}1\\,\\mathsf{mT}$ heran und beobachte, wie weit das Muster wandert.",
    ],
    lernziel: "Du erkennst, dass ein Magnetfeld das Ringmuster verschiebt, und erreichst die Verschiebung auf mehr als einem Weg. Das zeigt, dass die Elektronen elektrisch geladen sind.",
    fragen: { vorher: "Was passiert mit dem Elektronenstrahl, wenn ein Magnet in seine Nähe kommt?", nachher: "Warum hängt die Richtung der Verschiebung davon ab, wie du das Magnetfeld polst? Welche Rolle spielt die Spannung?" },
    verstaendnis: {
      frage: "Was folgerst du daraus, dass der Magnet das Ringmuster verschiebt?",
      optionen: [
        "Die Teilchen sind ungeladen, denn ein Magnet zieht jedes Teilchen mit Masse zur Seite",
        "Die Teilchen sind geladen, denn auf bewegte Ladungen wirkt im Magnetfeld die Lorentzkraft",
        "Die Folie wird durch den Magneten magnetisch und lenkt die Elektronen ab",
      ],
      richtig: 1,
      erklaerung: "Auf bewegte Ladungen wirkt im Magnetfeld die Lorentzkraft. Ungeladene Teilchen würden nicht abgelenkt. Der Versuch zeigt: Es sind geladene Teilchen, die trotzdem Beugungsringe wie eine Welle erzeugen.",
    },
    kriterien: "Ring bleibt gleich groß, das Muster wandert. Die Richtung hängt vom Vorzeichen der Ladung und des Felds ab. Die Spannung ist frei: Bei kleinerer Spannung genügt ein schwächeres Feld für dieselbe Verschiebung (Musterlösung $B = -1{,}0\\,\\mathsf{mT}$ bei $5\\,\\mathsf{kV}$; anderer Weg: $B = -0{,}6\\,\\mathsf{mT}$ bei $2\\,\\mathsf{kV}$).",
    musterloesung: { zustand: { Bm: -0.001 } },
  },
  {
    id: "beugung-4-lambda",
    titel: "Die Spannung für 20 pm berechnen",
    sim: "elektronenbeugung",
    aufgabe: "Die Elektronen sollen die Wellenlänge $\\lambda = 20\\,\\mathsf{pm}$ haben. Berechne die nötige Beschleunigungsspannung $U_{A}$ aus $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ und stelle sie ein. Die Röhrendaten nennen die Konstanten.",
    setup: { start: { U: 8000, Bm: 0, D1: 0.02, D2: 0.035, rel: false, zahlen: false }, gesperrt: ["Bm", "rel"], schema: false, werkzeuge: ["schirm", "geraetedaten"] },
    anzeigen: [],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "lambda", wert: 20e-12, tol: 0.25e-12, beschreibung: "Die Wellenlänge der Elektronen ist 20 pm (auf 0,25 pm genau)" }],
    },
    tipps: [
      "Stelle die Gleichung nach der Spannung um. Die Spannung steht unter der Wurzel im Nenner.",
      "Quadriere beide Seiten. Dann steht $\\lambda^{2} = \\frac{h^{2}}{2 \\cdot m \\cdot e \\cdot U_{A}}$ und du kannst nach $U_{A}$ auflösen.",
      "Es gilt $U_{A} = \\frac{h^{2}}{2 \\cdot m \\cdot e \\cdot \\lambda^{2}}$. Setze $\\lambda = 20 \\cdot 10^{-12}\\,\\mathsf{m}$ ein.",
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
    titel: "Ringdurchmesser bei verschiedenen Spannungen messen",
    sim: "elektronenbeugung",
    aufgabe: "Miss den Durchmesser des inneren Rings bei mindestens fünf verschiedenen Spannungen zwischen $2\\,\\mathsf{kV}$ und $10\\,\\mathsf{kV}$. Stelle bei jeder Spannung die Backen an den inneren Ring und übernimm die Einstellung in die Tabelle. Lies dann $D_{1}$ am Nonius ab und trage ihn in mm ein.",
    setup: { start: { U: 3000, Bm: 0, D1: 0.0267, rel: false, zahlen: false, ablesen: 1 }, gesperrt: ["Bm", "rel", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "messschieber"] },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "messreihe", spalte: "U", von: 2000, bis: 10000, n: 5, beschreibung: "Mindestens fünf verschiedene Spannungen zwischen 2 kV und 10 kV" },
    tipps: [
      "Verändere die Spannung, stelle die Backen auf den inneren Ring und drücke „Messwert übernehmen“. Die Tabelle nimmt nur Einstellungen, bei denen die Backen am Ring stehen. Dann liest du $D_{1}$ in der Lupe ab und trägst ihn ein.",
      "Die Ringe sind unscharf. Stelle die Backen auf die Mitte des hellen inneren Rings. Die Backen am Schirm werden grün, wenn der Messschieber am Ring steht.",
      "Verteile die Spannungen über den ganzen Bereich, zum Beispiel $2\\,\\mathsf{kV}$, $3\\,\\mathsf{kV}$, $4{,}5\\,\\mathsf{kV}$, $6\\,\\mathsf{kV}$ und $8\\,\\mathsf{kV}$.",
    ],
    lernziel: "Du nimmst eine Messreihe auf, die den ganzen Spannungsbereich abdeckt, und liest den Durchmesser des inneren Rings am Nonius des Messschiebers ab.",
    fragen: { vorher: "Warum ist es sinnvoll, die Spannungen über den ganzen Bereich zu verteilen?" },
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
    kriterien: "Messreihe; die Auswertung folgt im nächsten Level. Die Durchmesser liest das Kind am Nonius ab (mit Hilfslinie, Toleranz $0{,}25\\,\\mathsf{mm}$) und trägt sie ein.",
    musterloesung: { messreihe: [2000, 3000, 4500, 6000, 8000].map((U) => messpunkt(U)) },
  },
  {
    id: "beugung-6-h",
    titel: "h aus der Steigung bestimmen",
    sim: "elektronenbeugung",
    aufgabe: "Miss bei mindestens fünf Spannungen den inneren Ring: Übernimm jede Einstellung in die Tabelle, lies $D_{1}$ am Nonius ab und trage ihn ein. Trage $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ auf und berechne aus der Steigung das plancksche Wirkungsquantum. Die Netzebenen des inneren Rings haben den Abstand $d_{1} = 213\\,\\mathsf{pm}$.",
    setup: { start: { U: 3000, Bm: 0, D1: 0.0267, rel: false, zahlen: false, ablesen: 1 }, gesperrt: ["Bm", "rel", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["D1-U"], ergebnisVerbergen: true },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.05, einheit: "J·s", auswertung: "D1-U" },
    tipps: [
      "Nimm mehrere Messungen mit verschiedenen Spannungen auf. Stelle die Backen jedes Mal an den inneren Ring, übernimm die Einstellung in die Tabelle und lies $D_{1}$ am Nonius ab. Die Ringe sind unscharf: Eine Ablesung auf $0{,}1\\,\\mathsf{mm}$ genau ist mehr als die Messung hergibt, kleine Abweichungen gleicht die Gerade aus.",
      "Die Auswertung trägt $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ auf. Das ergibt eine Ursprungsgerade.",
      "Aus der Steigung $a = \\frac{2 \\cdot L \\cdot h}{d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}$ folgt $h = \\frac{a \\cdot d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}{2 \\cdot L}$.",
    ],
    lernziel: "Du linearisierst die Messreihe, indem du $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ aufträgst, und bestimmst $h$ aus der Steigung.",
    fragen: { vorher: "Wie ändert sich $D_{1}$, wenn du die Spannung vervierfachst?" },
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
    aufgabe: "In der Röhre sitzt nicht Graphit, sondern die Folie X. Ihr Netzebenenabstand $d_{1}$ im inneren Ring ist unbekannt. Das plancksche Wirkungsquantum $h$ kennst du. Miss bei mindestens fünf Spannungen den inneren Ring: Übernimm jede Einstellung in die Tabelle, lies $D_{1}$ am Nonius ab (ohne Hilfslinie) und trage ihn ein. Trage $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ auf und bestimme $d_{1}$ aus der Steigung.",
    setup: { start: { U: 3000, Bm: 0, D1: 0.0319, rel: false, folie: 1, zahlen: false, ablesen: 2 }, gesperrt: ["Bm", "rel", "folie", ...ABLESEN_GESPERRT], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["D1-U"], ergebnisVerbergen: true },
    anzeigen: ["sp-nonius"],
    ziel: { typ: "ergebnis", groesse: "d_{1}", wert: FOLIE_X_D1, relTol: 0.05, einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 }, auswertung: "D1-U" },
    tipps: [
      "Gehe vor wie beim Bestimmen von $h$: Spannung ändern, Backen an den inneren Ring stellen, Einstellung übernehmen und $D_{1}$ am Nonius ablesen. Die Auswertung unter der Tabelle zeigt dir die Steigung.",
      "Die Steigung der Ursprungsgeraden ist $a = \\frac{2 \\cdot L \\cdot h}{d_{1} \\cdot \\sqrt{2 \\cdot m \\cdot e}}$. Jetzt ist $h$ bekannt und $d_{1}$ gesucht.",
      "Löse nach $d_{1}$ auf. Es gilt $d_{1} = \\frac{2 \\cdot L \\cdot h}{a \\cdot \\sqrt{2 \\cdot m \\cdot e}}$ mit $L = 13{,}5\\,\\mathsf{cm}$.",
    ],
    lernziel: "Du bestimmst den Netzebenenabstand eines unbekannten Kristalls aus der Steigung von $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$ (erhöhtes Anforderungsniveau).",
    fragen: { vorher: "Welche Größe in der Steigung war beim Bestimmen von $h$ bekannt und welche ist jetzt unbekannt?", nachher: "Welche Größe hat sich gegenüber Graphit geändert, welche nicht? Woran siehst du das an den Ringen?" },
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
    aufgabe: "Bei $10\\,\\mathsf{kV}$ sind die Elektronen schon recht schnell. Das Modell kann die relativistische Korrektur zuschalten. Entscheide zuerst, um wie viel sich die Wellenlänge $\\lambda$ dadurch ändert. Schalte die Korrektur dann ein, lies die Wellenlänge ab und begründe.",
    setup: { start: { U: 10000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false }, gesperrt: ["U", "Bm", "folie"], schema: false, werkzeuge: ["schirm", "messschieber", "geraetedaten"] },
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
        erklaerung: "Mit Korrektur gilt $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A} \\cdot (1 + \\frac{e \\cdot U_{A}}{2 \\cdot m \\cdot c^{2}})}}$. Der Faktor in der Klammer ist bei $10\\,\\mathsf{kV}$ nur etwa $1{,}01$. Die Wellenlänge ändert sich um etwa $0{,}5\\,\\%$. Erst bei viel höheren Spannungen zählt die Korrektur.",
      },
    },
    tipps: [
      "Schalte unter den weiteren Einstellungen die relativistische Korrektur ein und vergleiche die Wellenlänge in den Zahlen zur Beugung.",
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
    aufgabe: "In der Röhre kannst du zwischen Graphit und der Folie X wechseln (unter den weiteren Einstellungen). Untersuche, wie sich der innere Ring ändert, wenn du die Folie wechselst. Entscheide selbst, was du dabei gleich lässt. Miss für beide Folien den inneren Ring: Stelle die Backen an den Ring, übernimm die Einstellung in die Tabelle, lies $D_{1}$ am Nonius ab und trage ihn ein. Vergleiche dann die beiden Werte. Die Tabelle merkt sich, welche Folie eingesetzt war.",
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
    aufgabe: "Der Messschieber hat einen Nonius. Stelle drei verschiedene Spannungen ein, schiebe jedes Mal die Backen an die Mitte des inneren Rings und übernimm die Einstellung in die Tabelle. Lies dann $D_{1}$ in der Lupe ab: die ganzen Millimeter an der Hauptskala links vom Nullstrich des Nonius, die Zehntel am Nonius-Strich, der mit einem Hauptstrich in einer Linie liegt. Trage den Wert in mm ein.",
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
    bloecke: [
      { typ: "text", text: "Du hast gesehen, dass die Ringe bei höherer Spannung kleiner werden. Warum? Dafür hilft eine Idee aus der Wellenlehre. Licht zeigt Beugung und Interferenz, zum Beispiel am Doppelspalt. Das ist typisch für Wellen. Louis de Broglie vermutete 1924, dass auch Teilchen wie Elektronen eine Wellenlänge haben. Die Elektronenbeugungsröhre prüft, ob das stimmt." },
      { typ: "bild", bild: "beugung-roehre", unterschrift: "Schema der Röhre, nicht maßstäblich. Die Heizspannung $U_{H}$ bringt die Glühkathode zum Glühen, sie sendet Elektronen aus, die Anodenspannung $U_{A}$ beschleunigt sie, die dünne Graphitfolie beugt sie, auf dem Schirm entstehen Ringe: durchgezogen der innere, gestrichelt der äußere, in der Mitte der ungebeugte Strahl." },
      { typ: "text", text: "Die Elektronen starten fast in Ruhe. Auf dem Weg zur Anode nehmen sie die Energie $e \\cdot U_{A}$ auf, die zur kinetischen Energie $\\frac{1}{2} \\cdot m \\cdot v^{2}$ wird. Daraus folgt der Impuls $p = m \\cdot v = \\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}$. Bei diesen Spannungen reicht die klassische Rechnung. Nach de Broglie gehört zu diesem Impuls die Wellenlänge:" },
      { typ: "formel", tex: "\\lambda = \\frac{h}{p} = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}", text: "$h$ ist das plancksche Wirkungsquantum, $p$ der Impuls der Elektronen, $m$ ihre Masse und $e$ die Elementarladung." },
      { typ: "bild", bild: "beugung-wellenlaenge", unterschrift: "Verstelle die Spannung und beobachte die Wellenlänge. Die gezeichnete Welle zeigt nur die Wellenlänge. Das Elektron fliegt nicht auf dieser Kurve. Unten zum Vergleich der Abstand zweier Netzebenen im Graphit, im gleichen Maßstab." },
      { typ: "merke", text: "Je größer die Spannung $U_{A}$, desto größer der Impuls und desto kleiner die Wellenlänge. Bei $5\\,\\mathsf{kV}$ ist $\\lambda$ etwa $17\\,\\mathsf{pm}$. Das ist kleiner als die Abstände zwischen den Atomebenen in einem Kristall, aber nicht viel kleiner: gerade so, dass Beugung am Kristall möglich ist." },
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
    id: "beugung-e-bragg",
    titel: "Warum entstehen Ringe?",
    lernziel: "Du erklärst mit der Bragg-Bedingung, warum die Elektronen an der Folie nur unter bestimmten Winkeln abgelenkt werden und warum auf dem Schirm Ringe entstehen.",
    bloecke: [
      { typ: "text", text: "Du hast gesehen, dass die Ringe kleiner werden, wenn die Wellenlänge kleiner wird. Warum entstehen überhaupt Ringe und keine einzelnen Punkte?\nDie Folie besteht aus Graphit. In einem Kristall liegen die Atome in Ebenen, den Netzebenen, im festen Abstand $d$. Die Elektronenwelle wird an jeder Netzebene ein Stück weit zurückgeworfen, ähnlich wie an einem Spiegel.\nDie Teilwellen von den verschiedenen Netzebenen laufen unterschiedlich weit. Die Welle von der zweiten Ebene hat einen Umweg. Der Umweg besteht aus zwei gleich langen Stücken $d \\cdot \\sin(\\theta)$, hin zur zweiten Ebene und zurück, zusammen also $2 \\cdot d \\cdot \\sin(\\theta)$. Ist dieser Umweg ein ganzes Vielfaches der Wellenlänge, also $\\lambda$, $2\\lambda$, $3\\lambda$ und so weiter, schwingen alle Teilwellen im Gleichtakt und verstärken sich. Bei anderen Winkeln schwächen sie sich ab, und bei sehr vielen Netzebenen bleibt davon fast nichts übrig." },
      { typ: "bild", bild: "beugung-kristall", unterschrift: "Stell den Winkel $\\theta$ ein und beobachte den Gangunterschied. Die farbig hervorgehobenen Stücke sind die zwei Wegstücke $d \\cdot \\sin(\\theta)$, die die Welle von der zweiten Ebene zusätzlich läuft. Rechts siehst du beide Wellen und ihre Summe. Winkel und Wellenlänge sind stark vergrößert, deshalb erreichst du schon bei $22°$ die erste und bei etwa $48°$ die zweite Verstärkung. Mit sehr vielen Netzebenen bleibt nur dort eine Reflexion, wo der Gangunterschied ein ganzes Vielfaches von $\\lambda$ ist." },
      { typ: "formel", tex: "2 \\cdot d \\cdot \\sin(\\theta) = n \\cdot \\lambda", text: "Bragg-Bedingung. $\\theta$ ist der Winkel zwischen Strahl und Netzebene, $n = 1, 2, 3, \\dots$ gibt an, wie viele Wellenlängen der Umweg lang ist. Der Strahl wird dabei um $2\\theta$ abgelenkt." },
      { typ: "text", text: "Im Bild ist $\\lambda$ stark vergrößert, deshalb siehst du dort große Winkel. In Wirklichkeit ist $\\lambda$ viel kleiner als $d$, deshalb ist $\\theta$ nur wenige Grad groß. Für die Ringe in der Röhre gilt $n = 1$." },
      { typ: "text", text: "Die Folie ist polykristallin: Sie besteht aus sehr vielen winzigen Kristalliten, die in alle Richtungen zeigen. Zu jeder Richtung gibt es Kristallite, die den Winkel $\\theta$ gerade passend haben. Alle abgelenkten Strahlen liegen auf einem Kegel um den ursprünglichen Strahl." },
      { typ: "bild", bild: "beugung-kegel", unterschrift: "Der Kegel trifft den Schirm in einem Kreis, größeres $\\theta$ gibt einen größeren Ring. Abstand $L$ und Ring sind im Bild im gleichen Maßstab, nur die Folie ist größer gezeichnet." },
      { typ: "merke", text: "Graphit hat zwei Netzebenenabstände, $d_{1} = 213\\,\\mathsf{pm}$ und $d_{2} = 123\\,\\mathsf{pm}$. Deshalb siehst du zwei Ringe. Zum größeren Abstand gehört der kleinere Winkel und damit der innere Ring.\nBeugungsringe entstehen nur durch Interferenz von Wellen. Die Elektronen verhalten sich an der Folie wie Wellen, am Schirm treffen sie aber einzeln auf." },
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
    titel: "Vom Ring zur Wellenlänge",
    lernziel: "Du rechnest vom Ringdurchmesser auf den Winkel und die Wellenlänge und weißt, warum der Durchmesser proportional zu $\\frac{1}{\\sqrt{U_{A}}}$ ist.",
    bloecke: [
      { typ: "text", text: "Auf dem Schirm misst du den Durchmesser $D$ eines Rings. Zwischen Folie und Schirm liegt die Strecke $L$. Der abgelenkte Strahl schließt mit dem ursprünglichen Strahl den Winkel $2\\theta$ ein. Er trifft den Schirm im Abstand $L \\cdot \\tan(2\\theta)$ von der Mitte, das ist der Radius des Rings." },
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
    kriterien: "Geometrie des Rings ($D = 2 \\cdot L \\cdot \\tan(2\\theta)$), Kleinwinkelnäherung und $D \\sim \\frac{1}{\\sqrt{U_{A}}}$ als Vorbereitung auf die Messreihe. Das Widget zeigt $\\lambda$, $\\theta$ und $D$ zu jeder Spannung, die Rechnung im Level „Die Spannung für 20 pm berechnen“ ist damit auch durch Probieren zu finden.",
  },
  {
    art: "erklaeren",
    id: "beugung-e-nonius",
    titel: "So liest du den Nonius ab",
    lernziel: "Du liest die Öffnung eines Messschiebers mit Nonius auf $0{,}1\\,\\mathsf{mm}$ genau ab.",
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
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs „Elektronen als Welle“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Elektronen beugen sich wie Wellen: Du stellst die Ringe ein, zeigst mit dem Magneten, dass es geladene Teilchen sind, misst die Ringe und bestimmst das plancksche Wirkungsquantum h und einen unbekannten Netzebenenabstand.",
  kapitel: [
    {
      id: "beugung-ringe",
      titel: "Ringe sehen und vorhersagen",
      lernziel: "Du erzeugst die Beugungsringe, sagst ihre Änderung bei höherer Spannung voraus, erklärst sie mit der Wellenlänge der Elektronen und der Bragg-Bedingung und zeigst mit dem Magneten, dass es geladene Teilchen sind.",
      level: [nach("beugung-1-ring"), nach("beugung-2-vorhersage"), erkl("beugung-e-welle"), erkl("beugung-e-bragg"), nach("beugung-3-magnet")],
    },
    {
      id: "beugung-messen",
      titel: "Wellenlänge und Messreihe",
      lernziel: "Du berechnest die Wellenlänge der Elektronen aus der Spannung, übst das Ablesen am Nonius, misst die Ringe und bestimmst $h$ aus der Geraden $D_{1}$ gegen $\\frac{1}{\\sqrt{U_{A}}}$.",
      level: [erkl("beugung-e-ring"), nach("beugung-4-lambda"), erkl("beugung-e-nonius"), nach("beugung-10-nonius-ablesen"), nach("beugung-5-messreihe"), nach("beugung-6-h")],
    },
    {
      id: "beugung-folien",
      titel: "Folien vergleichen",
      lernziel: "Du vergleichst zwei Folien bei gleicher Spannung und hältst dabei alles andere konstant.",
      level: [nach("beugung-9-folien-vergleich")],
    },
    {
      id: "beugung-erweitert",
      titel: "Netzebenen und Korrektur (erhöhtes Anforderungsniveau)",
      lernziel: "Du bestimmst den Netzebenenabstand einer unbekannten Folie und schätzt die relativistische Korrektur ab (erhöhtes Anforderungsniveau).",
      level: [nach("beugung-7-folie-x"), nach("beugung-8-relativistisch")],
    },
  ],
};
