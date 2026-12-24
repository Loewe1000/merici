// Kurs „Linienspektren“ am Gitterspektrometer: eine Untersuchung zur Frage, wie man erkennt, woraus ein Stern besteht.
//   1 Licht in Farben zerlegen (gA): Glühlampe und Gasröhre, Fernrohr und Nonius, Gitter, eigene Wellenlängenmessung (Messauftrag)
//   2 Energiestufen im Atom (gA): Photon und Niveaus, Natrium aus dem Termschema, Rydberg-Konstante (Messauftrag), Balmerformel
//   3 Leuchtstoffe (gA): Leuchtstoffröhre, Fluoreszenz, weiße LED
//   4 Fingerabdrücke und dunkle Linien (gA): unbekanntes Gas (Messauftrag), Natriumflamme, Resonanzabsorption, Sternlicht
//   5 Wasserstoffähnliche Ionen (eA): Kernladungszahl, He⁺ (Messauftrag)
// Jedes Level hat Lernziel, drei Tipps und eine Musterlösung, die der Selbsttest gegen das Ziel prüft.
// SPEKTRO_LEVEL beginnt mit dem Level „rote Linie“ (der Selbsttest greift darauf zu); die Reihenfolge im Kurs steht in KURS.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { START, linienWinkel, normalisiere, sichtLinien } from "./physik";

/** Rydberg-Konstante von Wasserstoff in 1/m */
export const SPEKTRO_R = 1.0967758e7;

/** Fernrohrstellung (grob, fein) auf 0,01° für den Winkel a */
const stellung = (a: number): { winkel: number; fein: number } => {
  const winkel = Math.round(a * 2) / 2;
  return { winkel, fein: Number((Math.round((a - winkel) * 100) / 100).toFixed(2)) };
};
/** Stellung auf die Wellenlänge nm in der Ordnung k */
const auf = (gitter: number, nm: number, k = 1) => stellung(linienWinkel({ gitter }, nm, k)!);

const h = normalisiere({ ...START, lampe: 0, gitter: 600 });
export const BALMER_WINKEL = sichtLinien(h, 1).map((l) => l.winkel);

/** Regler, die in keinem Level eine Rolle für das Kind spielen */
const FEST = ["ablesefehler", "ablesen", "lambdaZeigen"];
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- Kapitel 1

const L_SPEKTREN: KursLevel = {
  id: "spektro-1-spektren",
  titel: "Vorhersage: Glühlampe und Gasröhre",
  sim: "spektrometer",
  lernziel: "Du unterscheidest ein kontinuierliches Spektrum von einem Linienspektrum (gA).",
  anknuepfung: "Von einem Stern kommt nur Licht zu uns. Was kann in Licht stecken? Zerlege es zuerst in seine Farben.",
  aufgabe: "Du siehst die Glühlampe durch ein Gitter: ein durchgehendes Farbband. Jetzt kommt eine Röhre mit Wasserstoffgas an die Reihe. Entscheide zuerst, was du erwartest. Wähle dann die Lampe „Wasserstoff“ und begründe.",
  ablauf: {
    vermuten: "Die Glühlampe zeigt durch das Gitter ein durchgehendes Farbband. Jetzt kommt eine Röhre mit Wasserstoffgas an die Reihe.",
    tun: [
      { titel: "Lampe wechseln", text: "Wähle die Lampe „Wasserstoff“ und sieh dir ihr Spektrum an.", regler: ["lampe"], bild: "sp-uebersicht" },
    ],
  },
  setup: { start: { lampe: 5, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false, lambdaZeigen: false }, gesperrt: ["gitter", "winkel", "fein", "dampf", ...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["sp-uebersicht"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was zeigt die Wasserstoffröhre im Spektrum?",
      optionen: ["ein durchgehendes Band aus allen Farben, nur etwas rötlicher", "einzelne schmale Linien mit dunklen Lücken dazwischen", "eine einzige Linie in der Farbe, in der die Röhre leuchtet"],
      richtig: 1,
    },
    versuch: [{ groesse: "lampe", ist: "Wasserstoff", beschreibung: "Wähle die Wasserstoffröhre" }],
    begruendung: {
      frage: "Was bedeutet das, was du gesehen hast?",
      optionen: [
        "Das Gas sendet nur ganz bestimmte Wellenlängen aus.",
        "Das Gitter verschluckt bei Gaslicht die meisten Farben.",
        "Die Röhre ist schwächer, deshalb fehlen manche Farben.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Das Gitter ist bei beiden Lampen dasselbe. Warum sollte es bei Gaslicht mehr verschlucken als vorher?", "Eine schwächere Lampe wäre überall dunkler. Lücken entstehen dadurch nicht."],
      erklaerung: "Das Gitter ist bei beiden Lampen dasselbe, es verschluckt also nichts. Eine schwächere Lampe wäre überall schwächer, aber ohne Lücken. Dass nur einzelne Linien da sind, liegt am Gas selbst.",
    },
  },
  tipps: [
    "Vergleiche das Farbband der Glühlampe mit dem Bild der Röhre: Wo ist es hell, wo dunkel?",
    "Ein Gas besteht aus einzelnen Atomen. Ein glühender Draht aus dicht gepackten Atomen verhält sich anders.",
    "Wähle die Lampe „Wasserstoff“ und zähle die farbigen Linien.",
  ],
  verstaendnis: {
    frage: "Zwei Röhren sehen mit bloßem Auge beide rötlich aus. Wie findest du sicher heraus, ob dasselbe Gas darin ist?",
    optionen: ["Ich vergleiche die Lage ihrer Linien im Spektrum.", "Ich vergleiche, wie hell die beiden Röhren leuchten.", "Ich vergleiche die Farbe mit bloßem Auge noch einmal."],
    richtig: 0,
    erklaerung: "Das Auge mischt alle Linien zu einer Farbe. Helligkeit hängt vom Strom ab. Erst die Lage der einzelnen Linien ist typisch für das Gas.",
  },
  kriterien: "Kontinuierliches Spektrum gegen Linienspektrum. Fehlvorstellung: Gaslicht sei nur eine Farbe oder das Gitter lösche Farben aus.",
  musterloesung: { zustand: { lampe: 0 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_ROT: KursLevel = {
  id: "spektro-3-rote-linie",
  titel: "Das Fernrohr auf die rote Wasserstofflinie stellen",
  sim: "spektrometer",
  lernziel: "Du stellst eine Linie mit grobem Trieb und Feintrieb ans Fadenkreuz (gA).",
  anknuepfung: "Jede Linie sitzt bei einem bestimmten Winkel. Wie bekommst du ihn genau?",
  aufgabe: "Die Wasserstoffröhre leuchtet, das Gitter hat 600 Linien je mm, das Fernrohr dreht sich darum. Von der Mitte (0°) nach außen kommt jede Farbe mehrmals: Beim ersten Mal heißt das 1. Ordnung. Stelle die rote Linie der 1. Ordnung aufs Fadenkreuz, erst grob, dann mit dem Feintrieb.",
  ablauf: {
    tun: [
      { titel: "Grob stellen", text: "Drehe das Fernrohr von $0^{\\circ}$ nach außen, bis die erste rote Linie (1. Ordnung) zu sehen ist.", regler: ["winkel"], bild: "sp-fernrohr" },
      { titel: "Fein stellen", text: "Stelle die rote Linie mit dem Feintrieb genau aufs Fadenkreuz.", regler: ["fein"], bild: "sp-fernrohr" },
    ],
  },
  setup: { start: { lampe: 0, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["sp-fernrohr"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "linieImFadenkreuz", ist: true, beschreibung: "Das Fadenkreuz soll auf einer Linie liegen" },
      { groesse: "lambdaImFadenkreuz", wert: 656.5, tol: 2, beschreibung: "Es soll die rote Linie sein, sie liegt weiter außen als Violett und Türkis" },
      { groesse: "ordnungImFadenkreuz", wert: 1, tol: 0, beschreibung: "Es soll die 1. Ordnung sein" },
    ],
  },
  tipps: [
    "Von der geraden Richtung (0°) aus siehst du zuerst die violette, dann die türkise und zuletzt die rote Linie. Drehe weiter, bis du Rot findest.",
    "Rotes Licht wird am Gitter am stärksten abgelenkt, die rote Linie liegt also am weitesten außen in der 1. Ordnung.",
    "Drehe mit der groben Einstellung nach außen, bis Rot im Gesichtsfeld erscheint. Verschiebe die Linie dann mit dem Feintrieb ans Fadenkreuz.",
  ],
  fragen: { vorher: "Welche Farbe liegt im Spektrum eines Gitters am nächsten zur Mitte: Rot oder Blau?" },
  kriterien: "Umgang mit grober Einstellung und Feintrieb. Musterlösung $\\alpha \\approx 23{,}2^{\\circ}$.",
  musterloesung: { zustand: stellung(BALMER_WINKEL[BALMER_WINKEL.length - 1]!) },
};

const L_HG: KursLevel = {
  id: "spektro-2-wellenlaenge",
  titel: "Die Wellenlänge der grünen Linie messen",
  sim: "spektrometer",
  lernziel: "Du misst eine Wellenlänge mit mehreren Ordnungen und wertest $\\sin(\\alpha)$ gegen $k$ aus (gA).",
  anknuepfung: "Aus dem Winkel folgt die Wellenlänge. Miss jetzt selbst so genau wie möglich.",
  aufgabe: "Die Quecksilberlampe leuchtet, das Gitter hat 300 Linien je mm. Wie groß ist die Wellenlänge der hellsten grünen Linie? Plane deine Messreihe so, dass du eine Gerade auswerten kannst, und gib $\\lambda$ in nm an. Weiter außen findest du die Linie ein zweites und drittes Mal.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Stelle die hellste grüne Linie in mehreren Ordnungen aufs Fadenkreuz. Lies jedes Mal am Nonius ab und drücke „Messwert übernehmen“.", regler: ["winkel", "fein"], bild: "sp-fernrohr" },
    ],
    auswerten: "Bestimme aus der Geraden $\\sin(\\alpha)$ gegen $k$ die Wellenlänge $\\lambda$ der grünen Linie in nm. Das Gitter hat 300 Linien je mm.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Ordnung $k$ bei derselben Linie", "die Linie, alle in der 1. Ordnung", "nichts, ich messe dieselbe Stelle mehrmals"],
      richtig: 0,
      erklaerung: "Andere Linien haben andere Wellenlängen und sagen nichts über diese. Dieselbe Stelle mehrmals gibt nur einen Punkt, noch keine Gerade.",
    },
    {
      frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
      optionen: ["$\\sin(\\alpha)$ gegen $k$", "$\\alpha$ gegen $k$", "$k$ gegen $\\alpha^{2}$"],
      richtig: 0,
      erklaerung: "Aus $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$ folgt $\\sin(\\alpha) = \\frac{\\lambda}{g} \\cdot k$. Der Winkel selbst ist nicht proportional zu $k$.",
    },
  ],
  setup: { start: { lampe: 3, gitter: 300, winkel: 0, fein: 0, dampf: false, ablesefehler: true, ablesen: 1, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["sin-k"], ergebnisVerbergen: true },
  anzeigen: ["sp-fernrohr", "sp-nonius"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: 546.1e-9, relTol: 0.015, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "sin-k", mindest: 3 },
  tipps: [
    "Die grüne Linie ist die hellste im Feld. In der 1. Ordnung liegt sie bei etwa 9°, in höheren Ordnungen weiter außen. Achte auf die Ordnung $k$ über der Linie.",
    "Die Gerade $\\sin(\\alpha)$ gegen $k$ hat die Steigung $\\frac{\\lambda}{g}$, also $\\lambda = \\text{Steigung} \\cdot g$.",
    "Bei 300 Linien je mm ist $g = 3{,}333\\,\\mathsf{\\mu m} = 3333\\,\\mathsf{nm}$. Bei einer Steigung von $0{,}15$ wäre $\\lambda = 500\\,\\mathsf{nm}$.",
  ],
  fragen: { nachher: "Warum misst du lieber in hohen Ordnungen als nur in der ersten?" },
  verstaendnis: {
    frage: "Du liest jeden Winkel mit etwa $0{,}05^{\\circ}$ Unsicherheit ab. Welche Ordnung liefert den genauesten Wert für $\\lambda$?",
    optionen: ["eine hohe Ordnung, weil der Winkel groß ist", "die 1. Ordnung, weil die Linie dort am hellsten ist", "alle gleich, weil der Ablesefehler immer gleich ist"],
    richtig: 0,
    erklaerung: "Der Ablesefehler ist immer etwa gleich groß, der Winkel aber wächst mit $k$. Relativ zählt er bei großem Winkel weniger. Helligkeit macht die Messung nicht genauer, solange du die Linie siehst.",
  },
  kriterien: "Ergebnis innerhalb von 1,5 % um $546\\,\\mathsf{nm}$, aus mindestens drei Ordnungen. Der Nonius wird abgelesen. Größte Fehlerquelle: Ablesen und Einstellen der Linie, relativ am kleinsten in hohen Ordnungen.",
  musterloesung: { messreihe: [1, 2, 3, 4].map((k) => auf(300, 546.1, k)) },
};

// ---------------------------------------------------------------- Kapitel 2

const L_NA: KursLevel = {
  id: "spektro-4-niveaus",
  titel: "Eine Linie aus dem Termschema vorhersagen",
  sim: "spektrometer",
  lernziel: "Du berechnest aus einem Energieniveauschema die Wellenlänge und findest die Linie im Spektrum (gA).",
  anknuepfung: "Ein Sprung liefert ein Photon mit genau einer Energie. Dann kannst du Linien voraussagen.",
  aufgabe: "Die Natriumlampe leuchtet, das Gitter hat 600 Linien je mm. Lies im Termschema die Energien von 4d und 3p ab. Die Kürzel wie 3p sind nur Namen der Niveaus. Berechne die Wellenlänge des Sprungs 4d nach 3p und stelle das Fernrohr in der 1. Ordnung auf diese Linie.",
  ablauf: {
    tun: [
      { titel: "Rechnen", text: "Lies im Termschema die Energien von 4d und 3p ab. Berechne die Wellenlänge des Sprungs 4d nach 3p.", regler: [], bild: "sp-term" },
      { titel: "Grob stellen", text: "Berechne den Winkel in der 1. Ordnung (600 Linien je mm). Drehe das Fernrohr grob dorthin.", regler: ["winkel"], bild: "sp-fernrohr" },
      { titel: "Fein stellen", text: "Stelle die Linie mit dem Feintrieb genau aufs Fadenkreuz.", regler: ["fein"], bild: "sp-fernrohr" },
    ],
  },
  setup: { start: { lampe: 2, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: ["geraetedaten"] },
  anzeigen: ["sp-term", "sp-fernrohr"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "lambdaImFadenkreuz", wert: 568.8, tol: 1, beschreibung: "Das Fadenkreuz soll auf der Linie zum Sprung 4d nach 3p liegen, nicht auf der hellen Linie 3p nach 3s" },
      { groesse: "ordnungImFadenkreuz", wert: 1, tol: 0, beschreibung: "Es soll die 1. Ordnung sein" },
    ],
  },
  tipps: [
    "Die Energie des Photons ist die Differenz der beiden Niveaus, nicht eine einzelne Niveauenergie.",
    "Aus der Energie folgt die Wellenlänge: $\\lambda = \\frac{h \\cdot c}{\\Delta E} \\approx \\frac{1240\\,\\mathsf{eV} \\cdot \\mathsf{nm}}{\\Delta E}$. Den Winkel liefert $\\sin(\\alpha) = \\frac{\\lambda}{g}$.",
    "Zum Beispiel ergäbe $\\Delta E = 2{,}5\\,\\mathsf{eV}$ die Wellenlänge $496\\,\\mathsf{nm}$. Rechne genauso mit den Werten von 4d und 3p, $g = 1667\\,\\mathsf{nm}$.",
  ],
  fragen: { vorher: "Liegt die gesuchte Linie bei kürzeren oder längeren Wellenlängen als die helle gelbe Linie (3p nach 3s)? Vergleiche die Energien." },
  verstaendnis: {
    frage: "Warum liegt die Linie 4d nach 3p im Winkel näher an der Mitte als die Linie 3p nach 3s?",
    optionen: ["Der Sprung ist größer, also ist die Wellenlänge kürzer.", "Der Sprung ist kleiner, also ist die Wellenlänge kürzer.", "Das Niveau 4d liegt höher, also ist die Linie heller."],
    richtig: 0,
    erklaerung: "$\\Delta E$ ist beim Sprung 4d nach 3p etwas größer ($2{,}18\\,\\mathsf{eV}$ gegen $2{,}10\\,\\mathsf{eV}$). Größere Energie heißt kürzere Wellenlänge und kleinerer Ablenkwinkel. Wie hoch ein Niveau liegt, sagt nichts über die Helligkeit.",
  },
  kriterien: "$\\Delta E = 4{,}28 - 2{,}10 = 2{,}18\\,\\mathsf{eV}$, $\\lambda \\approx 569\\,\\mathsf{nm}$, $\\alpha \\approx 20{,}0^{\\circ}$. Fehlvorstellung: Die Energie des oberen Niveaus selbst sei die Photonenenergie.",
  musterloesung: { zustand: auf(600, 568.8) },
};

const L_BALMER: KursLevel = {
  id: "spektro-6-balmer",
  titel: "Die Rydberg-Konstante aus der Balmer-Serie bestimmen",
  sim: "spektrometer",
  lernziel: "Du bestimmst aus der Balmer-Serie die Rydberg-Konstante (gA).",
  anknuepfung: "Beim Natrium hast du eine Linie vorhergesagt. Wasserstoff ist das einfachste Atom: Steckt hinter seinen Linien eine Regel?",
  aufgabe: "Die Niveaus des Wasserstoffs sind nummeriert: $n = 1, 2, 3, \\ldots$ Seine vier sichtbaren Linien sind Sprünge von $n = 6, 5, 4, 3$ nach 2, die Balmer-Serie. Vermutung: Mit einer festen Zahl $R$, der Rydberg-Konstante, gilt $\\frac{1}{\\lambda} = R \\cdot \\left(\\frac{1}{4} - \\frac{1}{n^{2}}\\right)$. Prüfe das und bestimme $R$ in $\\mathsf{\\frac{1}{m}}$.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Stelle jede der vier sichtbaren Linien (1. Ordnung) aufs Fadenkreuz. Lies am Nonius ab und drücke „Messwert übernehmen“.", regler: ["winkel", "fein"], bild: "sp-fernrohr" },
    ],
    auswerten: "Bestimme aus der Geraden die Rydberg-Konstante $R$ in $\\mathsf{\\frac{1}{m}}$. Vermutet ist $\\frac{1}{\\lambda} = R \\cdot \\left(\\frac{1}{4} - \\frac{1}{n^{2}}\\right)$.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Linie, also das Startniveau $n$", "die Ordnung derselben roten Linie", "das Gitter bei derselben Linie"],
      richtig: 0,
      erklaerung: "Die Rydberg-Konstante steckt im Zusammenhang zwischen $\\lambda$ und $n$. Dazu brauchst du verschiedene Sprünge, also verschiedene Linien.",
    },
    {
      frage: "Was bleibt bei allen Messungen gleich?",
      optionen: ["das Gitter und die Ordnung", "die Winkel der Linien", "die Wellenlängen"],
      richtig: 0,
      erklaerung: "Jede Linie hat ihren eigenen Winkel und ihre eigene Wellenlänge, die darfst du nicht festhalten. Gitter und Ordnung bleiben, damit nur $n$ sich ändert.",
    },
  ],
  setup: { start: { lampe: 0, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: true, ablesen: 1, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["balmer"], ergebnisVerbergen: true },
  anzeigen: ["sp-fernrohr", "sp-nonius"],
  ziel: { typ: "ergebnis", groesse: "R", wert: SPEKTRO_R, relTol: 0.03, einheit: "1/m", auswertung: "balmer", mindest: 4 },
  tipps: [
    "Die vier Linien sind violett, blau, türkis und rot. Sie gehören zu den Sprüngen von $n = 6, 5, 4, 3$ nach 2. Die Nummer $n$ trägt die Tabelle selbst ein.",
    "Lies die Vermutung als Gerade: $\\frac{1}{\\lambda}$ nach oben, $\\frac{1}{n^{2}}$ nach rechts. Welcher Faktor steht vor $\\frac{1}{n^{2}}$?",
    "Die Steigung steht in $\\mathsf{\\frac{1}{\\mu m}}$. Umrechnen: $1\\,\\mathsf{\\frac{1}{\\mu m}} = 10^{6}\\,\\mathsf{\\frac{1}{m}}$. Ein Betrag von $5{,}0$ wäre also $5{,}0 \\cdot 10^{6}\\,\\mathsf{\\frac{1}{m}}$.",
  ],
  fragen: { nachher: "Welche der vier Linien bestimmt die Steigung am stärksten? Welche war am schwersten zu messen?" },
  verstaendnis: {
    frage: "Warum rücken die Linien zu immer größeren $n$ immer dichter zusammen?",
    optionen: ["Die Energieniveaus liegen oben immer dichter beieinander.", "Das Gitter trennt kurze Wellenlängen gar nicht mehr.", "Die Elektronen springen bei großem $n$ nicht mehr."],
    richtig: 0,
    erklaerung: "$E_n$ ändert sich für große $n$ kaum noch, deshalb ändern sich auch die Energiedifferenzen zum Niveau 2 kaum. Das Gitter trennt auch kurze Wellenlängen, und die Sprünge finden weiter statt.",
  },
  kriterien: "Ergebnis innerhalb von 3 % von $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$, vier Linien am Nonius abgelesen. Größte Fehlerquelle: Die violette Linie ist schwach und liegt bei kleinem Winkel.",
  musterloesung: { messreihe: BALMER_WINKEL.map((a) => ({ ...stellung(a), lampe: 0, gitter: 600 })) },
};

// ---------------------------------------------------------------- Kapitel 3

const L_LEUCHT: KursLevel = {
  id: "spektro-7-leuchtstoff",
  titel: "Vorhersage: Die Leuchtstoffröhre",
  sim: "spektrometer",
  lernziel: "Du erkennst, dass eine Leuchtstoffröhre Gaslinien und breite Leuchtstoffbanden zeigt (gA).",
  anknuepfung: "Gase zeigen Linien. In einer Leuchtstoffröhre ist Quecksilbergas, aber sie leuchtet weiß. Wie passt das zusammen?",
  aufgabe: "In der Leuchtstoffröhre leuchtet Quecksilbergas. Die Glaswand ist innen mit einem weißen Pulver beschichtet. Entscheide zuerst, was du im Spektrum siehst. Wähle dann die Lampe „Leuchtstoffröhre“ und begründe.",
  ablauf: {
    vermuten: "In der Leuchtstoffröhre leuchtet Quecksilbergas. Die Glaswand ist innen mit einem weißen Pulver beschichtet.",
    tun: [
      { titel: "Lampe wechseln", text: "Wähle die Lampe „Leuchtstoffröhre“ und sieh dir ihr Spektrum an.", regler: ["lampe"], bild: "sp-uebersicht" },
    ],
  },
  setup: { start: { lampe: 3, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false, lambdaZeigen: false }, gesperrt: ["gitter", "winkel", "fein", "dampf", ...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["sp-uebersicht"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du siehst jetzt die reine Quecksilberlampe. Was zeigt die Leuchtstoffröhre?",
      optionen: ["dieselben Linien wie die Quecksilberlampe und sonst nichts", "Quecksilberlinien und zusätzlich breite helle Farbbereiche", "ein gleichmäßiges Band aus allen Farben ohne einzelne Linien"],
      richtig: 1,
    },
    versuch: [{ groesse: "lampe", ist: "Leuchtstoffröhre", beschreibung: "Wähle die Leuchtstoffröhre" }],
    begruendung: {
      frage: "Woher kommen die neuen Farbbereiche?",
      optionen: [
        "Das Pulver an der Wand sendet selbst Licht aus, wenn UV-Licht es trifft.",
        "Das Pulver färbt das Licht wie ein Farbfilter und lässt nur Teile durch.",
        "Das Glas der Röhre zerlegt das Licht des Gases in neue Farben.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Ein Filter kann nur Licht wegnehmen. Hier siehst du aber Farben, die bei der Quecksilberlampe fehlen.", "Die Quecksilberlampe hat auch ein Glasgefäß und zeigt trotzdem keine breiten Bereiche. Das Zerlegen übernimmt erst das Gitter."],
      erklaerung: "Ein Filter kann nur wegnehmen, aber keine neue Farbe erzeugen. Die breiten Bereiche entstehen neu. Glas zerlegt das Licht in dieser Form nicht, dafür sorgt erst das Gitter.",
    },
  },
  tipps: [
    "Schau zuerst, welche Linien die Quecksilberlampe zeigt, und suche sie dann in der Leuchtstoffröhre.",
    "Die Beschichtung kann Farben nicht nur herausfiltern, sie kann auch selbst leuchten.",
    "Quecksilbergas sendet außer sichtbarem Licht viel unsichtbares UV-Licht aus. Überlege, was damit an der Wand passiert.",
  ],
  verstaendnis: {
    frage: "Was passiert mit dem UV-Licht des Quecksilbers in der Röhre?",
    optionen: ["Der Leuchtstoff nimmt es auf und sendet sichtbares Licht aus.", "Es geht unverändert durch das Glas nach draußen.", "Das Gitter wandelt es in sichtbares Licht um."],
    richtig: 0,
    erklaerung: "Der Leuchtstoff wandelt unsichtbares UV in sichtbares Licht. Das Glas lässt das meiste UV gar nicht hinaus, und das Gitter ändert keine Wellenlängen.",
  },
  kriterien: "Fehlvorstellung: Der Leuchtstoff sei ein Farbfilter. Er erzeugt neues Licht.",
  musterloesung: { zustand: { lampe: 6 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_LED: KursLevel = {
  id: "spektro-8-led",
  titel: "Die blaue Spitze der weißen LED",
  sim: "spektrometer",
  lernziel: "Du erkennst bei einer weißen LED den blauen Anteil des Chips und das breite Licht des Leuchtstoffs (gA).",
  anknuepfung: "Fluoreszenz macht aus Licht kurzer Wellenlänge Licht längerer Wellenlänge. Eine weiße LED nutzt das auch.",
  aufgabe: "Die weiße LED hat einen Chip, der bei $\\lambda = 450\\,\\mathsf{nm}$ leuchtet. Darüber liegt ein gelber Leuchtstoff. Berechne, bei welchem Winkel das Chip-Licht in der 1. Ordnung ankommt (600 Linien je mm), und stelle das Fadenkreuz dorthin.",
  ablauf: {
    tun: [
      { titel: "Rechnen", text: "Berechne, bei welchem Winkel Licht mit $\\lambda = 450\\,\\mathsf{nm}$ in der 1. Ordnung ankommt (600 Linien je mm). Drehe grob dorthin.", regler: ["winkel"], bild: "sp-fernrohr" },
      { titel: "Fein stellen", text: "Stelle das Fadenkreuz mit dem Feintrieb genau auf deinen berechneten Winkel.", regler: ["fein"], bild: "sp-fernrohr" },
    ],
  },
  setup: { start: { lampe: 7, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["sp-fernrohr", "sp-uebersicht"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "wellenlaengeFeld", wert: 450, tol: 4, beschreibung: "Das Fadenkreuz soll bei 450 nm stehen" },
      { groesse: "hellFeld", mindest: 0.7, beschreibung: "Dort soll es hell sein" },
    ],
  },
  tipps: [
    "Das Chip-Licht ist blau. Im Fernrohr siehst du es als breiten hellen Bereich, nicht als scharfe Linie.",
    "Es gilt $\\sin(\\alpha) = \\frac{\\lambda}{g}$ mit $g = 1667\\,\\mathsf{nm}$.",
    "Zum Beispiel läge Licht mit $500\\,\\mathsf{nm}$ bei $\\sin(\\alpha) = 0{,}30$, also bei $\\alpha \\approx 17{,}5^{\\circ}$. Rechne genauso mit $450\\,\\mathsf{nm}$.",
  ],
  verstaendnis: {
    frage: "Warum kann ein gelber Leuchtstoff aus blauem Licht gelbes machen, aber nicht aus gelbem Licht blaues?",
    optionen: ["Ein gelbes Photon hat zu wenig Energie für ein blaues.", "Gelbes Licht ist zu schwach, um im Stoff zu wirken.", "Blaues Licht ist schneller als gelbes Licht im Stoff."],
    richtig: 0,
    erklaerung: "Beim Fluoreszieren geht ein Teil der Energie als Wärme verloren, das neue Photon hat also weniger Energie. Blau hat mehr Energie als Gelb. Helligkeit ändert die Energie eines einzelnen Photons nicht.",
  },
  fragen: { nachher: "Die Glühlampe hat ein lückenloses Farbband. Bei welchen Farben liefert die LED im Vergleich dazu nur wenig Licht?" },
  kriterien: "$\\alpha = \\arcsin(0{,}27) \\approx 15{,}7^{\\circ}$. Weiße LED: blauer Chip plus gelber Leuchtstoff, die Mischung wirkt weiß.",
  musterloesung: { zustand: auf(600, 450) },
};

// ---------------------------------------------------------------- Kapitel 4

const L_GASX: KursLevel = {
  id: "spektro-9-gas-x",
  titel: "Welches Gas ist in Röhre X?",
  sim: "spektrometer",
  // Messverfahren wie bei der grünen Linie, Elemente erkennen folgt beim Sternlicht
  zusatz: true,
  lernziel: "Du bestimmst ein unbekanntes Gas an der Lage seiner Linien (gA).",
  anknuepfung: "Jedes Gas hat eigene Linien. Jetzt steht eine Röhre ohne Aufschrift vor dir.",
  aufgabe: "In Röhre X leuchtet ein unbekanntes Gas (300 Linien je mm). Bestimme die Wellenlänge der hellsten gelben Linie in nm aus mehreren Ordnungen. Sieh dir dann mindestens zwei weitere Farben an und finde in den Gerätedaten, welches Gas passt.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss die hellste gelbe Linie in mehreren Ordnungen am Nonius. Sieh dir noch zwei weitere Farben an, ohne sie zu übernehmen.", regler: ["winkel", "fein"], bild: "sp-fernrohr" },
    ],
    auswerten: "Bestimme aus der Geraden die Wellenlänge $\\lambda$ der gelben Linie in nm (300 Linien je mm). Vergleichslinien stehen unter „Mehr“ bei den Gerätedaten.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was brauchst du, um Gase mit gelben Linien sicher zu unterscheiden?",
      optionen: ["die Wellenlängen mehrerer Linien", "die Helligkeit der gelben Linie", "die Farbe der Röhre mit bloßem Auge"],
      richtig: 0,
      erklaerung: "Die Helligkeit hängt von Strom und Lampe ab, und das Auge mischt alle Linien. Natrium, Helium, Quecksilber und Neon leuchten alle auch gelb, erst die Lage mehrerer Linien trennt sie.",
    },
  ],
  setup: { start: { lampe: 8, gitter: 300, winkel: 0, fein: 0, dampf: false, ablesefehler: true, ablesen: 1, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["sin-k"], ergebnisVerbergen: true },
  anzeigen: ["sp-fernrohr", "sp-nonius", "sp-uebersicht"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: 587.6e-9, relTol: 0.01, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "sin-k", mindest: 3 },
  tipps: [
    "Die gelbe Linie ist die hellste in Röhre X. In der 1. Ordnung liegt sie bei etwa 10°.",
    "Aus der Steigung der Geraden $\\sin(\\alpha)$ gegen $k$ folgt $\\lambda = \\text{Steigung} \\cdot g$ mit $g = 3333\\,\\mathsf{nm}$.",
    "Gelb allein genügt nicht. Miss auch eine rote und eine grüne Linie in der 1. Ordnung, rechne $\\lambda = g \\cdot \\sin(\\alpha)$ und suche beide in der Liste.",
  ],
  verstaendnis: {
    frage: "Welches Gas ist in Röhre X? Entscheide mit deiner Messung und den anderen Linien.",
    optionen: ["Helium", "Natrium", "Neon", "Quecksilber"],
    richtig: 0,
    erklaerung: "Helium hat unter anderem Linien bei $447$, $502$, $588$ und $668\\,\\mathsf{nm}$. Natrium hätte nur Gelb als starke Linie, Neon sehr viele orange und rote Linien, Quecksilber Violett, Blau, Grün und Gelb.",
  },
  kriterien: "Gelbe Linie $587{,}6\\,\\mathsf{nm}$ (Helium) aus mindestens drei Ordnungen. Die Entscheidung braucht mehrere Linien, denn Gelb allein liegt dicht an Natrium ($589\\,\\mathsf{nm}$).",
  musterloesung: { messreihe: [1, 2, 3, 4].map((k) => auf(300, 587.6, k)) },
};

const L_FLAMME: KursLevel = {
  id: "spektro-5-natrium",
  titel: "Vorhersage: Natrium vor der Glühlampe",
  sim: "spektrometer",
  lernziel: "Du beobachtest die Resonanzabsorption: Natriumdampf schluckt genau seine eigene Linie aus weißem Licht (gA).",
  anknuepfung: "Natrium sendet gelbes Licht aus. Was macht Natrium mit Licht, das hindurchgeht?",
  aufgabe: "Weißes Licht der Glühlampe läuft zum Gitter. Du kannst eine Flamme mit Natriumdampf in den Strahl bringen. Entscheide zuerst, was im Spektrum geschieht. Schalte dann den Natriumdampf ein, führe das Fadenkreuz auf die Stelle und begründe.",
  ablauf: {
    vermuten: "Weißes Licht der Glühlampe läuft zum Gitter. Du kannst eine Flamme mit Natriumdampf in den Strahl bringen.",
    tun: [
      { titel: "Dampf an", text: "Bringe den Natriumdampf in den Strahl und schau, was sich im Spektrum ändert.", regler: ["dampf"], bild: "sp-uebersicht" },
      { titel: "Grob stellen", text: "Drehe das Fernrohr zu der auffälligen Stelle.", regler: ["winkel"], bild: "sp-fernrohr" },
      { titel: "Fein stellen", text: "Stelle das Fadenkreuz mit dem Feintrieb genau auf die Stelle.", regler: ["fein"], bild: "sp-fernrohr" },
    ],
  },
  setup: { start: { lampe: 5, gitter: 600, winkel: 20, fein: 0, dampf: false, ablesefehler: false, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", ...FEST], schema: false, werkzeuge: [] },
  anzeigen: ["sp-fernrohr", "sp-uebersicht"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert im Spektrum, wenn der Natriumdampf im Strahl steht?",
      optionen: ["Bei Gelb wird es heller, weil die Flamme zusätzlich leuchtet.", "Bei Gelb entsteht eine dunkle schmale Stelle im Farbband.", "Das ganze Farbband wird gleichmäßig etwas dunkler."],
      richtig: 1,
    },
    versuch: [{ groesse: "dunkelImFadenkreuz", ist: true, beschreibung: "Schalte den Dampf ein und stelle das Fadenkreuz auf die auffällige Stelle" }],
    begruendung: {
      frage: "Wie erklärst du die Stelle?",
      optionen: [
        "Die Atome nehmen genau die passende Energie auf und senden sie in alle Richtungen wieder aus.",
        "Die Flamme verschluckt alles Licht, das nicht gelb ist, und lässt nur Gelb durch.",
        "Die Atome verwandeln das gelbe Licht in unsichtbares Licht und lassen es hindurch.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Die übrigen Farben kommen ungehindert durch die Flamme. Nur an einer schmalen Stelle fehlt Licht.", "Ins Unsichtbare wandert hier nichts. Überlege, warum es genau die Wellenlänge trifft, die Natrium selbst aussendet."],
      erklaerung: "Die Flamme lässt das übrige Farbband ungehindert durch. Gefehlt wird nur an einer Stelle, und zwar dort, wo Natrium selbst leuchtet. Die aufgenommene Energie wird wieder abgegeben, aber nicht nur in Richtung des Gitters.",
    },
  },
  tipps: [
    "Vergleiche die Stelle vor und nach dem Einschalten im Überblick über das Spektrum.",
    "Natriumatome können nur Photonen aufnehmen, deren Energie genau zu einem Sprung passt.",
    "Schalte den Dampf ein und suche die Veränderung zuerst im Überblick. Drehe das Fernrohr dann, bis diese Stelle am Fadenkreuz liegt, zuletzt mit dem Feintrieb.",
  ],
  verstaendnis: {
    frage: "Die Flamme leuchtet selbst gelb. Warum ist die Linie im Spektrum trotzdem dunkel?",
    optionen: [
      "Nur ein kleiner Teil ihres Lichts fliegt zum Spalt, der Rest geht in alle Richtungen.",
      "Die Flamme leuchtet in einer anderen Farbe, als sie verschluckt.",
      "Das Gitter lenkt das Licht der Flamme nicht ab.",
    ],
    richtig: 0,
    erklaerung: "Die Atome geben die Energie in alle Richtungen ab. Im Weg zum Spalt fehlt deshalb viel mehr Licht, als die Flamme dorthin zurücksendet. Verschluckt und ausgesendet wird dieselbe Wellenlänge, und das Gitter lenkt jedes Licht ab.",
  },
  kriterien: "Resonanzabsorption: Die Linie liegt bei $589\\,\\mathsf{nm}$. Fehlvorstellung: Weil die Flamme gelb leuchtet, müsse die Stelle heller sein.",
  musterloesung: { zustand: { dampf: true, ...auf(600, 589.3) }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_STERN: KursLevel = {
  id: "spektro-10-stern",
  titel: "Was steckt in der Sternhülle?",
  sim: "spektrometer",
  lernziel: "Du misst dunkle Linien im Sternlicht und erkennst an ihnen Elemente (gA).",
  anknuepfung: "Dunkle Linien entstehen, wenn Atome auf dem Weg Licht schlucken. Sternlicht hat solche Linien.",
  aufgabe: "Du leitest Sternlicht in das Spektrometer. Miss alle dunklen Linien der 1. Ordnung am Nonius. Berechne aus jedem Winkel mit $g = 1667\\,\\mathsf{nm}$ die Wellenlänge und trag sie in die Tabelle ein. Welche Elemente stecken dahinter?",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss alle dunklen Linien der 1. Ordnung am Nonius. Berechne jeweils $\\lambda$ mit $g = 1667\\,\\mathsf{nm}$ und trag es in die Tabelle ein.", regler: ["winkel", "fein"], bild: "sp-fernrohr" },
    ],
  },
  setup: { start: { lampe: 9, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: true, ablesen: 1, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: ["tabelle", "geraetedaten"] },
  anzeigen: ["sp-fernrohr", "sp-nonius", "sp-uebersicht"],
  ziel: { typ: "messreihe", spalte: "alpha", von: 13 * RAD, bis: 24.5 * RAD, n: 5, beschreibung: "Miss alle dunklen Linien der 1. Ordnung" },
  tipps: [
    "Zähle im Überblick über das Spektrum, wie viele dunkle Linien es sind. Drehe das Fernrohr dorthin und bringe jede ans Fadenkreuz.",
    "Aus dem Winkel folgt $\\lambda = g \\cdot \\sin(\\alpha)$ für die 1. Ordnung. Vergleiche mit den Vergleichslinien in den Gerätedaten.",
    "Zum Beispiel gehört $\\alpha = 17{,}0^{\\circ}$ zu $\\lambda = 487\\,\\mathsf{nm}$, nahe an einer Wasserstofflinie.",
  ],
  verstaendnis: {
    frage: "Welche Elemente erkennst du in diesem Sternlicht?",
    optionen: ["Wasserstoff und Natrium", "Helium und Quecksilber", "nur Wasserstoff"],
    richtig: 0,
    erklaerung: "Die dunklen Linien bei $410$, $434$, $486$ und $656\\,\\mathsf{nm}$ gehören zur Balmer-Serie, die bei $589\\,\\mathsf{nm}$ zu Natrium. Helium hätte Linien bei $447$ und $668\\,\\mathsf{nm}$, Quecksilber bei $546\\,\\mathsf{nm}$.",
  },
  kriterien: "Fünf Winkel am Nonius abgelesen (etwa $14{,}3^{\\circ}$, $15{,}1^{\\circ}$, $17{,}0^{\\circ}$, $20{,}7^{\\circ}$, $23{,}2^{\\circ}$). Die Linien: Balmer-Serie und Natrium. Die Wellenlängen rechnet das Kind selbst. Unsicherheit: Einstellen auf die Mitte und Ablesen.",
  musterloesung: { messreihe: [410.3, 434.2, 486.3, 589.3, 656.5].map((nm) => auf(600, nm)) },
};

// ---------------------------------------------------------------- Kapitel 5 (eA)

const L_HEPLUS: KursLevel = {
  id: "spektro-11-heplus",
  titel: "Die Kernladungszahl aus He⁺-Linien bestimmen",
  sim: "spektrometer",
  lernziel: "Du bestimmst aus den Linien eines wasserstoffähnlichen Ions das Quadrat der Kernladungszahl (eA).",
  anknuepfung: "Die Formel sagt für He⁺ mit zwei Protonen viermal so große Energien voraus. Eine Vorhersage muss man prüfen.",
  aufgabe: "Die Entladung enthält He⁺-Ionen: ein Elektron um einen Kern. Miss die Linien mit $n = 6$ bis 9 der Sprünge nach $n = 4$ (1. Ordnung, 600 Linien je mm). Bestimme $Z^{2}$ mit $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss in der 1. Ordnung die Linien der Sprünge von $n = 6, 7, 8, 9$ nach $n = 4$. Lies am Nonius ab und drücke „Messwert übernehmen“.", regler: ["winkel", "fein"], bild: "sp-fernrohr" },
    ],
    auswerten: "Bestimme aus der Geraden $Z^{2}$ (ohne Einheit). Es gilt $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Welche Linien gehören in eine Auswertung?",
      optionen: ["nur Sprünge mit demselben Zielniveau $n = 4$", "alle Linien, egal wohin sie springen", "nur die hellste Linie in mehreren Ordnungen"],
      richtig: 0,
      erklaerung: "Nur Sprünge mit demselben Zielniveau liegen auf einer gemeinsamen Geraden. Eine einzige Linie legt den Zusammenhang mit $n$ nicht fest.",
    },
  ],
  setup: { start: { lampe: 10, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: true, ablesen: 1, lambdaZeigen: false }, gesperrt: ["lampe", "gitter", "dampf", ...FEST], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["z2"], ergebnisVerbergen: true },
  anzeigen: ["sp-fernrohr", "sp-nonius"],
  ziel: { typ: "ergebnis", groesse: "Z^{2}", wert: 4, relTol: 0.05, einheit: "", auswertung: "z2", mindest: 4 },
  tipps: [
    "Die Linien liegen zwischen $15^{\\circ}$ und $24^{\\circ}$. Die Tabelle trägt $n$ selbst ein. Die blaue Linie mit $469\\,\\mathsf{nm}$ gehört zu $n = 4$ nach 3 und zählt nicht.",
    "Die Gerade $\\frac{1}{\\lambda}$ gegen $\\frac{1}{n^{2}}$ hat die Steigung $-R \\cdot Z^{2}$.",
    "Teile den Betrag der Steigung in $\\mathsf{\\frac{1}{\\mu m}}$ durch $10{,}97$. Bei einer Steigung von $-22$ wäre $Z^{2} \\approx 2{,}0$.",
  ],
  verstaendnis: {
    frage: "Die He⁺-Linie bei $656\\,\\mathsf{nm}$ liegt fast an derselben Stelle wie die rote Wasserstofflinie. Warum?",
    optionen: [
      "Bei He⁺ ist der Sprung 6 nach 4 genauso groß wie bei H der Sprung 3 nach 2.",
      "He⁺ und Wasserstoff haben genau dieselben Energieniveaus.",
      "Die rote Linie stammt in Wahrheit nur von He⁺-Ionen im Gas.",
    ],
    richtig: 0,
    erklaerung: "Alle Energien von He⁺ sind viermal so groß, und $n = 6$ und $4$ ergeben bei $Z = 2$ dieselbe Differenz wie $n = 3$ und $2$ bei $Z = 1$. Die übrigen Niveaus passen nicht alle: He⁺ hat zusätzliche Linien.",
  },
  kriterien: "Ergebnis $Z^{2} \\approx 4$. He⁺ ist wasserstoffähnlich: $E_n = -13{,}6\\,\\mathsf{eV} \\cdot \\frac{Z^{2}}{n^{2}}$.",
  musterloesung: { messreihe: [6, 7, 8, 9].map((n) => auf(600, 1e9 / (1.0972227e7 * 4 * (1 / 16 - 1 / (n * n))))) },
};

export const SPEKTRO_LEVEL: KursLevel[] = [L_ROT, L_BALMER, L_SPEKTREN, L_HG, L_NA, L_LEUCHT, L_LED, L_GASX, L_FLAMME, L_STERN, L_HEPLUS];


// ---------------------------------------------------------------- Erklär-Level

const E_GITTER: ErklaerLevel = {
  art: "erklaeren",
  id: "spektro-e-gitter",
  titel: "Gitter und Nonius",
  lernziel: "Du erklärst, warum ein Gitter Licht nach Wellenlängen auffächert, und liest den Winkel am Nonius ab (gA).",
  anknuepfung: "Die rote Linie liegt weit außen, die violette nah an der Mitte. Wie hängen Winkel und Wellenlänge zusammen?",
  bloecke: [
    { typ: "text", text: "Ein Strichgitter hat sehr viele feine Spalte im gleichen Abstand $g$, der Gitterkonstanten. Licht verschiedener Spalte überlagert sich.\nNur in wenigen Richtungen passen die Wellen zusammen: dort, wo der Wegunterschied benachbarter Spalte ein Vielfaches der Wellenlänge ist.\nGeradeaus ist der Wegunterschied für jede Farbe null. Dort kommt alles gemeinsam an: die 0. Ordnung." },
    { typ: "formel", tex: "g \\cdot \\sin(\\alpha) = k \\cdot \\lambda", text: "$g$ Gitterkonstante, $\\alpha$ Ablenkwinkel, $k$ Ordnung ($1, 2, 3, \\ldots$), $\\lambda$ Wellenlänge. Bei 600 Linien je mm ist $g = \\frac{1\\,\\mathsf{mm}}{600} \\approx 1667\\,\\mathsf{nm}$." },
    { typ: "bild", bild: "spektro-gitter", unterschrift: "Oben: der Wegunterschied zweier Spalte. Unten: Längere Wellen und höhere Ordnungen liegen weiter außen." },
    { typ: "text", text: "Den Winkel liest du am Teilkreis ab. Ein Nonius, ein kleines verschiebbares Lineal, unterteilt jeden halben Grad in zehn Teile.\nIm Praktikum misst man eine Linie links und rechts und halbiert den Unterschied. So fällt ein falscher Nullpunkt heraus. Hier ist der Nullpunkt genau, eine Seite genügt." },
    { typ: "bild", bild: "spektro-nonius", unterschrift: "Erst die Hauptskala vor der Nonius-Null, dann der Strich des Nonius, der mit einem Hauptstrich fluchtet." },
    { typ: "merke", text: "Ein glühender fester Körper liefert ein kontinuierliches Spektrum. Ein leuchtendes Gas liefert einzelne Linien, die für das Element typisch sind." },
    { typ: "merke", text: "Am Gitter gilt $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$ mit der Gitterkonstanten $g$, der Ordnung $k$ und der Wellenlänge $\\lambda$.\nWinkel am Nonius: letzter Hauptstrich vor der Nonius-Null plus Nummer des passenden Nonius-Strichs mal $0{,}05^{\\circ}$." },
  ],
  fragen: [
    {
      frage: "Du tauschst das Gitter mit 300 Linien je mm gegen eines mit 600 Linien je mm. Was passiert mit den Linien der 1. Ordnung?",
      optionen: ["Sie liegen weiter außen, weil $g$ kleiner wird.", "Sie liegen näher an der Mitte, weil es mehr Spalte gibt.", "Sie bleiben, wo sie sind, weil $\\lambda$ sich nicht ändert."],
      richtig: 0,
      erklaerung: "Mehr Linien je mm heißt kleinere Gitterkonstante $g$. Bei gleichem $\\lambda$ muss $\\sin(\\alpha) = \\frac{\\lambda}{g}$ größer werden. Die Zahl der Spalte allein macht die Linien nur schärfer.",
    },
  ],
  kriterien: "Gittergleichung und Ordnung; Ablesen mit Nonius. Fehlvorstellung: Mehr Linien lägen näher an der Mitte.",
};

const E_ENERGIE: ErklaerLevel = {
  art: "erklaeren",
  id: "spektro-e-energie",
  titel: "Energiestufen im Atom",
  lernziel: "Du erklärst Linien damit, dass ein Atom nur bestimmte Energien haben kann (gA).",
  anknuepfung: "Jedes Gas sendet nur bestimmte Wellenlängen. Warum nicht alle?",
  bloecke: [
    { typ: "text", text: "Licht besteht aus Portionen, den Photonen. Ein Photon trägt die Energie $E = h \\cdot f = \\frac{h \\cdot c}{\\lambda}$.\nAtomare Energien gibt man in Elektronenvolt an: $1\\,\\mathsf{eV} = 1{,}6 \\cdot 10^{-19}\\,\\mathsf{J}$.\nAtome können nur bestimmte Energien haben, die Energieniveaus. Dazwischen gibt es keine Werte." },
    { typ: "bild", bild: "spektro-niveaus", unterschrift: "Ein erdachtes Atom mit drei Niveaus. Jeder Sprung nach unten gibt ein Photon mit einer eigenen Wellenlänge." },
    { typ: "formel", tex: "E_{\\mathrm{o}} - E_{\\mathrm{u}} = h \\cdot f = \\frac{h \\cdot c}{\\lambda}", text: "Ein Sprung vom oberen Niveau $E_{\\mathrm{o}}$ zum unteren Niveau $E_{\\mathrm{u}}$ sendet ein Photon aus. Kurz zum Rechnen: $\\lambda \\approx \\frac{1240\\,\\mathsf{eV} \\cdot \\mathsf{nm}}{\\Delta E}$." },
    { typ: "text", text: "In der Gasröhre stoßen Elektronen die Atome an und heben sie auf höhere Niveaus. Beim Zurückfallen leuchtet das Gas." },
    { typ: "merke", text: "Die Atomhülle hat einzelne, getrennte Energieniveaus, also nur bestimmte Energien.\nEin Sprung nach unten sendet ein Photon mit $\\Delta E = \\frac{h \\cdot c}{\\lambda}$. Weil jedes Element andere Niveaus hat, hat jedes andere Linien." },
  ],
  fragen: [
    {
      frage: "Ein Atom hat die Niveaus $0\\,\\mathsf{eV}$, $2\\,\\mathsf{eV}$ und $5\\,\\mathsf{eV}$. Welche Photonenenergien kann es aussenden?",
      optionen: ["$2\\,\\mathsf{eV}$, $3\\,\\mathsf{eV}$ und $5\\,\\mathsf{eV}$", "nur $2\\,\\mathsf{eV}$ und $5\\,\\mathsf{eV}$", "jede Energie zwischen $0$ und $5\\,\\mathsf{eV}$"],
      richtig: 0,
      erklaerung: "Es zählen die Differenzen aller Niveaupaare, auch zwischen den oberen Niveaus. Die Werte der Niveaus selbst sind nicht alles, und dazwischenliegende Energien gibt es nicht.",
    },
  ],
  kriterien: "Zusammenhang zwischen Spektrallinien und Energieniveauschema. Fehlvorstellung: Ein Photon trägt die Energie eines Niveaus statt einer Differenz.",
};

const E_BALMER: ErklaerLevel = {
  art: "erklaeren",
  id: "spektro-e-balmer",
  titel: "Wasserstoff und die Balmerformel",
  lernziel: "Du berechnest die Niveaus des Wasserstoffs und die Wellenlängen der Balmer-Serie (gA).",
  anknuepfung: "Deine Messpunkte lagen auf einer Geraden. Woher kommt die Regel mit $n^{2}$?",
  bloecke: [
    { typ: "text", text: "Die Niveaus des Wasserstoffs folgen einer einfachen Formel. Die Sprünge, die auf $n = 2$ enden, ergeben sichtbares Licht. Sie heißen Balmer-Serie." },
    { typ: "formel", tex: "E_n = -\\frac{13{,}6\\,\\mathsf{eV}}{n^{2}}", text: "Energie des Niveaus $n$. Das Minuszeichen heißt: Das Elektron ist gebunden. Bei $0\\,\\mathsf{eV}$ ist es frei. Manche Schemata zählen vom Grundzustand aus. Die Differenzen sind dieselben." },
    { typ: "formel", tex: "\\frac{1}{\\lambda} = R \\cdot \\left(\\frac{1}{2^{2}} - \\frac{1}{n^{2}}\\right)", text: "Balmerformel für $n = 3, 4, 5, \\ldots$ Der genaue Wert der Rydberg-Konstanten ist $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$. Vergleiche ihn mit deiner Messung." },
    { typ: "bild", bild: "spektro-balmer", unterschrift: "Verstelle $n$. Größere Sprünge geben kürzere Wellen." },
    { typ: "merke", text: "Wasserstoff: $E_n = -\\frac{13{,}6\\,\\mathsf{eV}}{n^{2}}$, sichtbare Linien sind die Balmer-Serie mit $\\frac{1}{\\lambda} = R \\cdot \\left(\\frac{1}{4} - \\frac{1}{n^{2}}\\right)$ und $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$." },
  ],
  fragen: [
    {
      frage: "Welcher Sprung im Wasserstoff sendet das Photon mit der größten Energie aus?",
      optionen: ["der Sprung von $n = 6$ nach $n = 2$", "der Sprung von $n = 3$ nach $n = 2$", "der Sprung von $n = 6$ nach $n = 5$"],
      richtig: 0,
      erklaerung: "Die Energie ist die Differenz der Niveaus. Von $6$ nach $2$ ist sie größer als von $3$ nach $2$. Zwischen $6$ und $5$ liegen die Niveaus schon sehr dicht, der Sprung ist winzig.",
    },
  ],
  kriterien: "Balmerformel für Niveaus und Wellenlängen. Fehlvorstellung: Die Niveaus lägen gleich weit auseinander.",
};

const E_FLUOR: ErklaerLevel = {
  art: "erklaeren",
  id: "spektro-e-fluoreszenz",
  titel: "Fluoreszenz",
  lernziel: "Du beschreibst Fluoreszenz am einfachen Niveauschema und erklärst Leuchtstoffröhre und weiße LED (gA).",
  anknuepfung: "Das Pulver leuchtet in neuen Farben, angeregt vom unsichtbaren UV-Licht des Quecksilbers. Wie geht das?",
  bloecke: [
    { typ: "text", text: "Fluoreszenz heißt: Ein Stoff nimmt ein Photon auf und sendet sofort ein Photon mit kleinerer Energie aus.\nDazwischen gibt er einen Teil der Energie als Wärme ab." },
    { typ: "bild", bild: "spektro-fluoreszenz", unterschrift: "Klicke die vier Schritte durch. Das neue Photon hat weniger Energie als das aufgenommene." },
    { typ: "text", text: "Leuchtstoffröhre: Quecksilberdampf sendet UV-Licht aus, die Beschichtung wandelt es in sichtbares Licht. Mehrere Stoffe zusammen ergeben Weiß." },
    { typ: "text", text: "Weiße LED: Ein Chip leuchtet blau. Ein gelber Leuchtstoff schluckt einen Teil davon und sendet ein breites gelbes Licht aus. Blau und Gelb zusammen sehen weiß aus." },
    { typ: "merke", text: "Fluoreszenz: Ein Photon wird aufgenommen, ein Teil der Energie wird Wärme, ein energieärmeres Photon mit längerer Wellenlänge wird ausgesendet.\nSo arbeiten Leuchtstoffröhre (UV zu sichtbar) und weiße LED (Blau zu Gelb)." },
  ],
  fragen: [
    {
      frage: "Du beleuchtest einen Leuchtstoff mit rotem Licht und hoffst auf blaues Leuchten. Was passiert?",
      optionen: ["Er leuchtet nicht blau, denn das rote Photon hat zu wenig Energie.", "Er leuchtet blau, wenn das rote Licht nur hell genug ist.", "Er leuchtet blau, wenn du lange genug wartest."],
      richtig: 0,
      erklaerung: "Ein Photon wird einzeln aufgenommen. Mehr Photonen oder Warten ändern seine Energie nicht, und ein blaues Photon braucht mehr Energie als ein rotes liefert.",
    },
  ],
  kriterien: "Fluoreszenz am Niveauschema, Leuchtstoffröhre und weiße LED. Fehlvorstellung: Mehr Helligkeit ersetze Photonenenergie.",
};

const E_RESONANZ: ErklaerLevel = {
  art: "erklaeren",
  id: "spektro-e-resonanz",
  titel: "Dunkle Linien und das Sternlicht",
  lernziel: "Du erklärst die Resonanzabsorption und die dunklen Linien im Sternlicht (gA).",
  anknuepfung: "Der Natriumdampf schluckte genau die Linie, die er selbst aussendet. Warum gerade diese?",
  bloecke: [
    { typ: "text", text: "Ein Atom im Grundzustand, seinem niedrigsten Niveau, nimmt ein Photon nur auf, wenn dessen Energie genau zu einem Sprung nach oben passt. Das heißt Resonanzabsorption." },
    { typ: "bild", bild: "spektro-resonanz", unterschrift: "Natrium: Nur bei $2{,}10\\,\\mathsf{eV}$ passt das Photon zum Sprung von 3s nach 3p." },
    { typ: "text", text: "Das angeregte Atom fällt kurz danach zurück und sendet dabei ein Photon in irgendeine Richtung. Nach vorn fehlt deshalb Licht." },
    { typ: "text", text: "Ein Stern: Sein heißes Inneres strahlt ein durchgehendes Spektrum. Die kühlere Gashülle darüber schluckt daraus die Wellenlängen ihrer Atome. So entstehen dunkle Linien." },
    { typ: "text", text: "Die dunklen Wasserstofflinien im Sichtbaren starten bei $n = 2$. Die Sternhülle ist kühler als das Innere, aber immer noch mehrere tausend Grad heiß. Deshalb heben Stöße genügend viele Wasserstoffatome auf dieses Niveau.\nBei Zimmertemperatur sind fast alle Atome im Grundzustand. Von dort schluckt Wasserstoff nur Ultraviolett." },
    { typ: "merke", text: "Absorbiert wird nur ein Photon, dessen Energie genau einem Sprung von einem besetzten Niveau nach oben entspricht.\nDunkle Linien im Sternlicht zeigen, welche Elemente in der Sternhülle sind: Sie liegen dort, wo diese Elemente im Labor helle Linien haben." },
  ],
  fragen: [
    {
      frage: "Ein Photon mit $1{,}9\\,\\mathsf{eV}$ trifft ein Natriumatom im Grundzustand (nächstes Niveau bei $2{,}1\\,\\mathsf{eV}$). Was geschieht?",
      optionen: ["Es fliegt hindurch, denn die Energie passt zu keinem Sprung.", "Das Atom nimmt $1{,}9\\,\\mathsf{eV}$ und wartet auf den Rest.", "Das Atom nimmt es auf, weil $1{,}9$ kleiner als $2{,}1$ ist."],
      richtig: 0,
      erklaerung: "Zwischen den Niveaus gibt es keinen Zustand, in dem das Atom bleiben könnte. Es kann keine Teile eines Photons sammeln, und eine kleinere Energie reicht eben nicht.",
    },
    {
      frage: "Warum zeigt kaltes Wasserstoffgas vor der Glühlampe im Sichtbaren keine dunklen Linien?",
      optionen: ["Kaum ein Atom ist im Niveau 2, von dem diese Sprünge starten.", "Kaltes Gas kann überhaupt keine Photonen aufnehmen.", "Die Glühlampe sendet diese Wellenlängen gar nicht aus."],
      richtig: 0,
      erklaerung: "Die Glühlampe sendet alle sichtbaren Wellenlängen aus, und auch kaltes Gas schluckt passende Photonen, nämlich im Ultraviolett. Entscheidend ist, von welchem Niveau ein Sprung beginnt.",
    },
  ],
  kriterien: "Resonanzabsorption und Fraunhofer-Linien. Fehlvorstellung: Jede Energie, die reicht, werde teilweise aufgenommen.",
};

const E_IONEN: ErklaerLevel = {
  art: "erklaeren",
  id: "spektro-e-ionen",
  titel: "Wasserstoffähnliche Ionen",
  lernziel: "Du überträgst die Balmerformel auf Ionen mit nur einem Elektron (eA).",
  anknuepfung: "Die Formel passt beim Wasserstoff. Was ändert sich, wenn der Kern mehr Protonen hat?",
  bloecke: [
    { typ: "text", text: "He⁺ und Li²⁺ haben nur ein Elektron, wie Wasserstoff. Sie heißen wasserstoffähnlich.\nIhr Kern zieht das Elektron stärker an, denn er hat die Kernladungszahl $Z$ (Zahl der Protonen)." },
    { typ: "formel", tex: "E_n = -13{,}6\\,\\mathsf{eV} \\cdot \\frac{Z^{2}}{n^{2}}", text: "Energie des Niveaus $n$. Für Wasserstoff ist $Z = 1$, für He⁺ ist $Z = 2$." },
    { typ: "formel", tex: "\\frac{1}{\\lambda} = R \\cdot Z^{2} \\cdot \\left(\\frac{1}{m^{2}} - \\frac{1}{n^{2}}\\right)", text: "Sprung von $n$ nach $m$, mit $m < n$." },
    { typ: "bild", bild: "spektro-ionen", unterschrift: "Verstelle $Z$: Alle Energien werden um den Faktor $Z^{2}$ größer (Abstände nicht maßstäblich)." },
    { typ: "merke", text: "Für Ionen mit einem Elektron gilt $E_n = -13{,}6\\,\\mathsf{eV} \\cdot \\frac{Z^{2}}{n^{2}}$. Alle Energien sind um den Faktor $Z^{2}$ größer als beim Wasserstoff, alle Wellenlängen um $\\frac{1}{Z^{2}}$ kleiner." },
  ],
  fragen: [
    {
      frage: "Wie groß ist die Wellenlänge eines Sprungs bei He⁺ im Vergleich zum gleichen Sprung bei Wasserstoff?",
      optionen: ["etwa ein Viertel so groß", "etwa halb so groß", "etwa viermal so groß"],
      richtig: 0,
      erklaerung: "Die Energien wachsen mit $Z^{2} = 4$. Die Wellenlänge ist umgekehrt proportional zur Energie, wird also ein Viertel. Halb so groß wäre sie nur bei einem Faktor $Z$.",
    },
  ],
  kriterien: "Wasserstoffähnliche Atome: $Z^{2}$-Abhängigkeit (eA).",
};

export const KURS: KursDef = {
  beschreibung: "Du zerlegst Licht mit einem Gitter, misst Spektrallinien und liest an ihnen ab, was in einem Gas steckt.",
  leitfrage: "Woran erkennt man, woraus ein Stern besteht?",
  antwort: "Jedes Element hat eigene Energieniveaus, deshalb sendet und schluckt es nur Photonen mit ganz bestimmten Wellenlängen. Aus dem heißen Inneren eines Sterns kommt ein durchgehendes Spektrum, in der kühleren Gashülle fehlen danach genau diese Wellenlängen. Legst du die dunklen Linien neben die Linien aus dem Labor, weißt du, welche Elemente dort sind.",
  kapitel: [
    {
      id: "spektro-farben",
      titel: "Licht in Farben zerlegen",
      lernziel: "Du unterscheidest Spektren und misst Wellenlängen mit dem Gitterspektrometer (gA).",
      frage: "Wie unterscheidet sich das Licht verschiedener Lampen, und wie misst du es?",
      fazit: "Ein Gas sendet nur bestimmte Wellenlängen, die du über $g \\cdot \\sin(\\alpha) = k \\cdot \\lambda$ messen kannst. Genau wird die Messung mit mehreren Ordnungen, $\\sin(\\alpha)$ gegen $k$ hat die Steigung $\\frac{\\lambda}{g}$. Offen ist, warum nur diese Wellenlängen.",
      level: [L_SPEKTREN, L_ROT, E_GITTER, L_HG],
    },
    {
      id: "spektro-stufen",
      titel: "Energiestufen im Atom",
      lernziel: "Du erklärst Linien mit Energieniveaus und rechnest mit der Balmerformel (gA).",
      frage: "Warum sendet ein Atom nur bestimmte Wellenlängen aus?",
      fazit: "Atome haben nur bestimmte Energien, jeder Sprung gibt ein Photon mit genau passender Wellenlänge. Beim Wasserstoff gilt die Balmerformel mit $R = 1{,}097 \\cdot 10^{7}\\,\\mathsf{\\frac{1}{m}}$. Offen ist, warum manche Lampen trotzdem breite Farbbereiche zeigen.",
      level: [E_ENERGIE, L_NA, L_BALMER, E_BALMER],
    },
    {
      id: "spektro-leuchtstoff",
      titel: "Leuchtstoffe",
      lernziel: "Du beschreibst Fluoreszenz an Leuchtstoffröhre und weißer LED (gA).",
      frage: "Wie wird aus unsichtbarem oder blauem Licht weißes Licht?",
      fazit: "Ein Leuchtstoff macht aus einem Photon mit viel Energie eines mit weniger Energie und gibt Wärme ab. Offen bleibt, wie Atome Licht schlucken.",
      level: [L_LEUCHT, E_FLUOR, L_LED],
    },
    {
      id: "spektro-stern",
      titel: "Fingerabdrücke und Sternlicht",
      lernziel: "Du bestimmst Gase an ihren Linien und liest dunkle Linien im Sternlicht (gA).",
      frage: "Wie erkennt man ein Element, ohne es anzufassen?",
      fazit: "Jedes Element hat seinen eigenen Fingerabdruck aus Linien, hell beim Aussenden und dunkel beim Schlucken. Damit verrät auch ein ferner Stern, woraus seine Hülle besteht.",
      level: [L_GASX, L_FLAMME, E_RESONANZ, L_STERN],
    },
    {
      id: "spektro-ionen",
      titel: "Wasserstoffähnliche Ionen",
      lernziel: "Du überträgst die Balmerformel auf Ionen mit einem Elektron (eA).",
      niveau: "eA",
      frage: "Gilt die Formel auch für andere Teilchen mit nur einem Elektron?",
      fazit: "Ionen mit einem Elektron folgen derselben Formel mit dem Faktor $Z^{2}$. So lässt sich auch He⁺ in heißen Sternen erkennen.",
      level: [E_IONEN, L_HEPLUS],
    },
  ],
};
