// Kurs „Radioaktivität messen“: Woran erkennt man eine Strahlung, die man nicht sehen kann?
//   1 Nachweisen und unterscheiden (gA): Nullrate, Zählrohr, Absorption, Magnetfeld, unbekanntes Präparat
//   2 Zerfall (gA): Abklingen, Zerfallsgesetz, Messauftrag Halbwertszeit, Nuklidkarte
//   3 Energie (gA): Halbleiterdetektor und γ-Spektrum, Spektrum einer Zerfallsreihe (freiwillig: Kalibrieren)
//   4 Abschirmen und Rechnen (eA): Bragg-Kurve, e-Funktion und Grenzen, Messauftrag Halbwertsdicke, Mutter-Tochter (freiwillig: Abstandsgesetz)
//   5 Energien im Kern (eA): Nukleonen im Potenzialtopf
// Jedes Level hat Lernziel, drei Tipps und eine Musterlösung, die der Selbsttest gegen das Ziel prüft.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K, NUKLIDE, START, UNBEKANNT_E, normalisiere } from "./physik";
import { E_LADUNG } from "../kern/welle";

const SIM = "radioaktivitaet";
/** Grundzustand eines Levels: Regler und Ansichten, die es nicht braucht, fehlen */
const auf = (extra: Record<string, number | boolean>) => normalisiere({ ...START, labor: 0, netto: 0, ...extra });
const FEST = ["labor", "netto"];

// ---------------------------------------------------------------- Kapitel 1

const L_NULL: KursLevel = {
  id: "ra-1-nullrate",
  titel: "Vorhersage: ohne Präparat",
  sim: SIM,
  anknuepfung: "Strahlung kannst du nicht sehen, hören oder riechen. Dafür gibt es ein Zählrohr: Es liefert bei jedem Treffer einen elektrischen Impuls.",
  lernziel: "Du stellst fest, dass ein Zählrohr auch ohne Präparat zählt und dass die Zahl schwankt (gA).",
  aufgabe: "Auf dem Tisch steht nur das Zählrohr, kein Präparat liegt in der Nähe. Sage zuerst voraus, was das Zählgerät nach $10\\,\\mathsf{s}$ anzeigt. Zähle dann viermal („Neu zählen“, „Messwert übernehmen“).",
  ablauf: {
    vermuten: "Auf dem Tisch steht nur das Zählrohr, kein Präparat liegt in der Nähe. Das Zählgerät zählt $10\\,\\mathsf{s}$ lang.",
    tun: [
      { titel: "Zählen", text: "Drücke „Neu zählen“, warte auf „fertig“ und drücke „Messwert übernehmen“. Mache das viermal.", regler: [], bild: "ra-zg" },
    ],
  },
  setup: { start: auf({ praep: 0 }), gesperrt: [...FEST, "praep", "d", "s", "tor"], werkzeuge: ["tabelle"] },
  anzeigen: ["ra-zg"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Was zeigt das Zählgerät ohne Präparat?", optionen: ["genau null Impulse", "immer dieselbe kleine Zahl", "wenige Impulse, jedes Mal etwas anders"], richtig: 2 },
    versuch: [{ messung: { spalte: "n", n: 4 }, beschreibung: "Du hast viermal gezählt", offen: "Zähle viermal neu und übernimm jeden Wert in die Tabelle." }],
    begruendung: {
      frage: "Wie erklärst du die Zahlen in deiner Tabelle?",
      optionen: [
        "Das Zählgerät ist ungenau und zeigt falsche Zahlen, weil es schon alt ist.",
        "Von überall kommt etwas Strahlung, und die Treffer fallen zufällig.",
        "Das Zählrohr erzeugt die Impulse selbst, in einem festen Takt.",
      ],
      richtig: 1,
      rueckmeldungen: ["Das Zählgerät zählt nur, was das Rohr liefert. Schwanken die Zahlen auch ohne Präparat, liegt die Ursache außerhalb des Geräts.", null, "Bei einem festen Takt wäre jede Zählung gleich. Schau in deine Tabelle."],
      erklaerung: "Deine vier Zahlen sind klein, aber nicht gleich. Die Treffer stammen aus der Umgebung und kommen zufällig.",
    },
  },
  tipps: ["Schau auf die Anzeige, bis „fertig“ dasteht.", "Drücke „Neu zählen“, warte und übernimm den Wert.", "Du brauchst vier Zeilen mit verschiedenen Nummern."],
  fragen: { nachher: "Woher könnte Strahlung kommen, obwohl kein Präparat auf dem Tisch liegt?" },
  verstaendnis: {
    frage: "Was tut man mit diesen Impulsen bei späteren Messungen mit Präparat?",
    optionen: ["Man zieht sie von jeder Messung ab.", "Man addiert sie zu jeder Messung.", "Man wartet so lange, bis sie aufhören."],
    richtig: 0,
    erklaerung: "Die Impulse ohne Präparat heißen Nulleffekt, ihre Zahl je Sekunde heißt **Nullrate**. Sie steckt in jeder Messung. Will man nur das Präparat, zieht man sie ab.",
  },
  kriterien: "Fehlvorstellung: Strahlung komme nur von Präparaten und Kernkraftwerken.",
  musterloesung: { vorhersage: { wahl: 2, begruendung: 1 }, messreihe: [1, 2, 3, 4].map((lauf) => ({ lauf })) },
};

const E_ZAEHLROHR: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-zaehlrohr",
  titel: "Das Geiger-Müller-Zählrohr",
  anknuepfung: "Die Impulse kommen auch ohne Präparat. Aber was passiert im Rohr, wenn es „klickt“?",
  lernziel: "Du erklärst, wie ein Geiger-Müller-Zählrohr Strahlung nachweist (gA).",
  bloecke: [
    { typ: "text", text: "Das Zählrohr ist ein Metallrohr mit einem dünnen Draht in der Mitte. Es ist mit Gas gefüllt. Zwischen Draht und Wand liegt eine hohe Spannung von einigen hundert Volt." },
    { typ: "bild", bild: "radioaktivitaet-zaehlrohr" },
    { typ: "text", text: "Fliegt ein Teilchen hindurch, schlägt es Elektronen aus Gasatomen. Man sagt: Es **ionisiert** das Gas. Die Elektronen rasen zum Draht und setzen dabei eine Lawine weiterer Elektronen frei. So entsteht ein messbarer Stromstoß: ein **Impuls**." },
    { typ: "text", text: "Danach ist das Rohr kurz blind, etwa $0{,}1\\,\\mathsf{ms}$ lang. Diese **Totzeit** stört nur bei sehr vielen Impulsen." },
    { typ: "merke", text: "Ein Geiger-Müller-Zählrohr weist Strahlung nach, weil sie das Füllgas ionisiert. Gezählt werden Impulse in einer Torzeit. Die Zählrate ist die Zahl der Impulse durch die Zeit. Auch ohne Präparat gibt es eine Nullrate, die man abzieht." },
  ],
  fragen: [
    {
      frage: "Ein Zählrohr meldet $300$ Impulse in $60\\,\\mathsf{s}$. Ohne Präparat waren es $24$ Impulse in $60\\,\\mathsf{s}$. Wie groß ist die Zählrate des Präparats?",
      optionen: ["$4{,}6$ je Sekunde", "$5{,}4$ je Sekunde", "$276$ je Sekunde"],
      richtig: 0,
      erklaerung: "Zuerst die Nullrate abziehen, dann durch die Zeit teilen. Addieren macht den Wert zu groß, und ohne Teilen ist es eine Anzahl, keine Rate.",
    },
    {
      frage: "Warum kann ein Zählrohr sichtbares Licht nicht so nachweisen wie Kernstrahlung?",
      optionen: ["Licht ist langsamer als die Strahlung.", "Ein Lichtteilchen reicht nicht, um Gas zu ionisieren.", "Licht wird vom Draht angezogen."],
      richtig: 1,
      erklaerung: "Ein Impuls braucht Ionisation. Überlege, ob die Energie eines Lichtteilchens dafür genügt. Die Geschwindigkeit spielt dafür keine Rolle.",
    },
  ],
  kriterien: "Funktionsprinzip des Geiger-Müller-Zählrohrs.",
};

const L_PAPIER: KursLevel = {
  id: "ra-2-papier",
  titel: "Vorhersage: ein Blatt Papier",
  sim: SIM,
  anknuepfung: "Mit dem Zählrohr kannst du Strahlung zählen. Jetzt liegt ein Präparat auf der Schiene. Was hält seine Strahlung auf?",
  lernziel: "Du findest heraus, dass schon Papier eine Strahlungsart vollständig aufhalten kann (gA).",
  aufgabe: "Das Präparat A steht $2\\,\\mathsf{cm}$ vor dem Zählrohr. Sage voraus, was mit der Zählrate passiert, wenn du ein Blatt Papier dazwischen stellst. Probiere es dann aus.",
  ablauf: {
    vermuten: "Das Präparat A steht $2\\,\\mathsf{cm}$ vor dem Zählrohr. Gleich kommt ein Blatt Papier dazwischen.",
    tun: [
      { titel: "Papier davor", text: "Wähle beim Absorber „Papier“ und warte, bis das Zählgerät „fertig“ anzeigt.", regler: ["s"], bild: "ra-zg" },
    ],
  },
  setup: { start: auf({ praep: 1, d: 0.02 }), gesperrt: [...FEST, "praep", "d", "tor"] },
  anzeigen: ["ra-zg"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Was geschieht mit der Zählrate, wenn Papier vor A steht?", optionen: ["Sie fällt fast auf die Nullrate.", "Sie sinkt nur wenig.", "Sie bleibt genau gleich."], richtig: 0 },
    versuch: [{ groesse: "s", wert: 1, tol: 0, beschreibung: "Das Papier steht vor dem Präparat", offen: "Wähle beim Absorber „Papier“ und lass das Zählgerät fertig zählen." }],
    begruendung: {
      frage: "Was bedeutet deine Beobachtung?",
      optionen: [
        "Die Strahlung von A ist sehr durchdringend und geht durch Papier.",
        "Die Strahlung von A wird schon von wenig Stoff aufgehalten.",
        "Das Papier macht die Strahlung von A schwächer, weil es sie spiegelt.",
      ],
      richtig: 1,
      rueckmeldungen: ["Vergleiche die Anzeige mit und ohne Papier. Geht die Strahlung wirklich hindurch?", null, "Eine Spiegelung würde die Strahlung umlenken. Überlege, wo ihre Energie beim Durchgang durch das Papier bleibt."],
      erklaerung: "Ohne Papier waren es viele Tausend Impulse, mit Papier nur noch wenige wie ohne Präparat. Ein Blatt reicht also, um diese Strahlung aufzuhalten.",
    },
  },
  tipps: ["Lies zuerst die Zahl ohne Papier ab.", "Wähle dann „Papier“ und warte bis „fertig“.", "Vergleiche beide Zahlen: Wie viele Impulse sind übrig?"],
  fragen: { nachher: "Ein Blatt Papier hält hier fast alles auf. Warum wird Präparat A trotzdem in einem Bleibehälter aufbewahrt?" },
  kriterien: "Typische Fehlvorstellung: Jede Kernstrahlung sei gleich durchdringend.",
  musterloesung: { zustand: { s: 1 }, vorhersage: { wahl: 0, begruendung: 1 } },
};

const L_MAGNET: KursLevel = {
  id: "ra-3-magnet",
  titel: "Vorhersage: Strahlung im Magnetfeld",
  sim: SIM,
  anknuepfung: "Manche Strahlung bleibt im Papier stecken. Ob sie aus geladenen Teilchen besteht, zeigt ein Magnet.",
  lernziel: "Du weist nach, dass die Strahlung von B aus negativ geladenen Teilchen besteht (gA).",
  aufgabe: "Präparat B schickt ein Bündel durch ein Magnetfeld. Sage voraus, wohin es wandert. Schalte dann das Feld „nach unten“ ein und zähle bei mindestens vier Winkeln, links und rechts von $0^{\\circ}$ (positiv heißt rechts). Stelle das Zählrohr zum Schluss auf die größte Zählrate.",
  ablauf: {
    vermuten: "Präparat B schickt ein Bündel durch ein Magnetfeld. Linke Hand bei negativen Teilchen: Daumen in Flugrichtung, Zeigefinger ins Feld, Mittelfinger zeigt die Kraft.",
    tun: [
      { titel: "Feld an", text: "Schalte das Magnetfeld auf „nach unten“.", regler: ["feld"], bild: "ra-zg", bis: [{ groesse: "feld", wert: 1, tol: 0, beschreibung: "Das Feld ist eingeschaltet und zeigt nach unten" }] },
      { titel: "Messen", text: "Zähle bei vier weit verteilten Winkeln, links und rechts von $0^{\\circ}$ (plus ist rechts). Drücke jedes Mal „Messwert übernehmen“.", regler: ["theta"], bild: "ra-zg", bis: [{ messung: { spalte: "th", n: 4, spanne: 40, gueltigBei: { feld: 1 } }, beschreibung: "Du hast bei vier Winkeln gezählt", offen: "Zähle mit dem Feld „nach unten“ bei mindestens vier Winkeln, die weit auseinanderliegen, und übernimm jeden Wert." }, { messung: { spalte: "th", n: 1, bis: -2, gueltigBei: { feld: 1 } }, beschreibung: "Du hast auch links von 0° gezählt", offen: "Zähle auch mindestens einmal links von $0^{\\circ}$, also bei einem negativen Winkel." }] },
      { titel: "Maximum", text: "Stelle das Zählrohr dorthin, wo die Zählrate am größten ist.", regler: ["theta"], bild: "ra-zg" },
    ],
  },
  setup: { start: auf({ versuch: 1, praep: 2, tor: 10 }), gesperrt: [...FEST, "praep", "tor"], werkzeuge: ["tabelle"] },
  anzeigen: ["ra-zg"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Angenommen, das Bündel besteht aus negativ geladenen Teilchen. Das Feld zeigt nach unten. Wohin wandert es, in Flugrichtung gesehen?", optionen: ["nach links", "nach rechts", "gar nicht"], richtig: 1 },
    versuch: [
      { groesse: "feld", wert: 1, tol: 0, beschreibung: "Das Feld ist eingeschaltet und zeigt nach unten", offen: "Schalte das Magnetfeld auf „nach unten“." },
      { messung: { spalte: "th", n: 4, spanne: 40, gueltigBei: { feld: 1 } }, beschreibung: "Du hast bei vier Winkeln gezählt", offen: "Zähle mit dem Feld „nach unten“ bei mindestens vier Winkeln, die weit auseinanderliegen, und übernimm jeden Wert." },
      { messung: { spalte: "th", n: 1, bis: -2, gueltigBei: { feld: 1 } }, beschreibung: "Du hast auch links von 0° gezählt", offen: "Zähle auch mindestens einmal links von $0^{\\circ}$, also bei einem negativen Winkel." },
      { groesse: "theta", wert: K.betaWinkel, tol: 6, beschreibung: "Das Zählrohr steht am Maximum der Zählrate", offen: "Schwenke das Zählrohr zum Schluss dorthin, wo die Zählrate am größten ist.", zuViel: "Du bist zu weit rechts. Dreh zurück.", zuWenig: "Hier ist die Zählrate noch nicht am größten. Vergleiche deine Werte links und rechts von $0^{\\circ}$." },
    ],
    begruendung: {
      frage: "Passt deine Beobachtung zur Annahme? Was folgt für die Strahlung von B?",
      optionen: [
        "Sie besteht aus Licht, denn Licht wird von Magneten abgelenkt.",
        "Sie besteht aus positiv geladenen Teilchen, die nach rechts ausweichen.",
        "Sie besteht aus negativ geladenen Teilchen, die die Lorentzkraft ablenkt.",
      ],
      richtig: 2,
      rueckmeldungen: ["Ein Magnetfeld lenkt nur bewegte Ladungen ab. Licht trägt keine Ladung.", "Wende die Drei-Finger-Regel an: Bei dieser Feldrichtung würden positive Teilchen zur anderen Seite ausweichen.", null],
      erklaerung: "Das Bündel ist nach rechts gewandert. Nach der Drei-Finger-Regel gehört diese Richtung zum Minuszeichen, die Annahme passt also.",
    },
  },
  tipps: ["Nur bewegte Ladungen werden abgelenkt.", "Nimm die Drei-Finger-Regel der linken Hand: Halte den Daumen nach vorn (Flugrichtung) und den Zeigefinger nach unten (Feld). Wohin zeigt der Mittelfinger?", "Zähle zum Beispiel bei $-30^{\\circ}$, $0^{\\circ}$, $20^{\\circ}$ und $40^{\\circ}$, warte jeweils auf „fertig“ und suche dann in der Nähe des größten Werts weiter."],
  fragen: { vorher: "Auf bewegte Ladungen wirkt im Magnetfeld eine Kraft quer zur Flugrichtung, die Lorentzkraft. Bei negativen Teilchen findest du sie mit der linken Hand: Daumen in Flugrichtung, Zeigefinger in Feldrichtung, der abgespreizte Mittelfinger zeigt die Kraft.", nachher: "Warum sieht man bei schweren Teilchen mit derselben Ladung kaum eine Ablenkung?" },
  kriterien: "Drei-Finger-Regel und Ladungsvorzeichen.",
  musterloesung: { zustand: { feld: 1, theta: 28 }, vorhersage: { wahl: 1, begruendung: 2 }, messreihe: [-30, 0, 20, 28].map((theta) => ({ theta, feld: 1 })) },
};

const E_ARTEN: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-arten",
  titel: "Drei Strahlungsarten",
  anknuepfung: "A bleibt im Papier, B wird im Magnetfeld wie ein Elektron abgelenkt. Es gibt also verschiedene Arten.",
  lernziel: "Du unterscheidest α-, β- und γ-Strahlung an Ladung, Durchdringung und Ablenkung (gA).",
  bloecke: [
    { typ: "text", text: "**α-Strahlung** sind Heliumkerne (zwei Protonen, zwei Neutronen), also positiv. **β-Strahlung** sind schnelle Elektronen aus dem Kern. **γ-Strahlung** ist energiereiche elektromagnetische Strahlung ohne Ladung." },
    { typ: "bild", bild: "radioaktivitaet-durchdringung" },
    { typ: "text", text: "α-Teilchen ionisieren sehr stark und geben ihre Energie auf wenigen Zentimetern Luft ab. Manche α-Strahler, auch A, senden nebenbei schwache γ-Strahlung aus. Im Versuch ist sie weggelassen, im Umgang zählt sie mit." },
    { typ: "merke", text: "Strahlenschutz: kurze Zeit am Präparat, großer Abstand (mit der Zange greifen), passende Abschirmung." },
    { typ: "merke", text: "α: Heliumkerne (zweifach positiv), stark ionisierend, von Papier oder wenigen cm Luft gestoppt, im Magnetfeld nur wenig abgelenkt. β: Elektronen (negativ), von einigen mm Aluminium gestoppt, deutlich abgelenkt. γ: elektromagnetische Strahlung ohne Ladung, nur durch dickes Blei stark geschwächt, nicht abgelenkt." },
  ],
  fragen: [
    {
      frage: "Eine Strahlung geht durch Papier und $5\\,\\mathsf{mm}$ Aluminium, wird im Magnetfeld aber nicht abgelenkt. Was ist sie?",
      optionen: ["α-Strahlung", "β-Strahlung", "γ-Strahlung"],
      richtig: 2,
      erklaerung: "α bleibt schon im Papier, β in wenigen Millimetern Aluminium und wird außerdem abgelenkt. Was übrig bleibt, trägt keine Ladung.",
    },
  ],
  kriterien: "Eigenschaften der drei Strahlungsarten, Strahlenschutz.",
};

const L_X: KursLevel = {
  id: "ra-4-unbekannt",
  titel: "Was strahlt Präparat X?",
  sim: SIM,
  anknuepfung: "Was Aluminium und Blei bewirken, hast du noch nicht selbst gesehen. Prüfe es und bestimme damit ein unbekanntes Präparat.",
  lernziel: "Du bestimmst mit Absorbern die Strahlungsarten eines unbekannten Präparats (gA).",
  aufgabe: "Präparat X liegt $2\\,\\mathsf{cm}$ vor dem Zählrohr. Vermute zuerst, was es aussendet. Zähle dann ohne Absorber und mit Papier, Aluminium und Blei. Abstand und Torzeit lässt du gleich.",
  ablauf: {
    vermuten: "Präparat X liegt $2\\,\\mathsf{cm}$ vor dem Zählrohr. Du kannst gleich Papier, Aluminium und Blei dazwischenstellen.",
    tun: [
      { titel: "Absorber testen", text: "Zähle ohne Absorber und mit Papier, Aluminium und Blei. Übernimm jeden Wert, wenn „fertig“ dasteht. Abstand und Torzeit bleiben gleich.", regler: ["s"], bild: "ra-zg" },
    ],
  },
  setup: { start: auf({ praep: 4, d: 0.02, x: 0.005 }), gesperrt: [...FEST, "praep", "d", "tor"], werkzeuge: ["tabelle"] },
  anzeigen: ["ra-zg"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Was sendet X vermutlich aus?", optionen: ["nur α-Strahlung", "nur β-Strahlung", "β- und γ-Strahlung"], richtig: 2 },
    versuch: [{ messung: { spalte: "s", n: 4, konstantEinstellung: ["d", "tor"] }, beschreibung: "Du hast ohne Absorber und mit jedem Stoff gezählt", offen: "Miss einmal ohne Absorber und je einmal mit Papier, Aluminium und Blei." }],
    begruendung: {
      frage: "Welche Aussage passt zu deiner Tabelle?",
      optionen: [
        "Aluminium nimmt viel weg, aber es bleibt ein Rest: Es sind β- und γ-Strahlung.",
        "Papier nimmt viel weg: Es ist vor allem α-Strahlung, der Rest ist Nulleffekt.",
        "Aluminium nimmt alles bis auf die Nullrate weg: Es ist nur β-Strahlung.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Vergleiche die Zahl ohne Absorber mit der Zahl hinter Papier. Ist der Unterschied wirklich groß?", "Vergleiche die Zahl hinter Aluminium mit den wenigen Impulsen ohne Präparat. Sie ist viel größer."],
      erklaerung: "Papier ändert wenig, also ist kaum α dabei. Aluminium stoppt den β-Anteil. Was dann noch weit über dem Nulleffekt ankommt, ist γ.",
    },
  },
  tipps: ["Ein Präparat kann mehr als eine Art aussenden.", "Was Papier durchlässt, ist nicht α. Was Aluminium stoppt, ist β. Auf α kann man nur ganz nah am Rohr prüfen.", "Stelle beim Absorber nacheinander die vier Möglichkeiten ein, lass jedes Mal zählen und übernimm den Wert."],
  fragen: { nachher: "Woran hast du erkannt, dass neben den Elektronen noch etwas anderes ankommt?" },
  kriterien: "Fehlvorstellung: Ein Präparat sende nur eine einzige Art aus.",
  musterloesung: { vorhersage: { wahl: 2, begruendung: 0 }, messreihe: [0, 1, 2, 3].map((s) => ({ s, x: 0.005 })) },
};

// ---------------------------------------------------------------- Kapitel 2

const L_ZERFALL: KursLevel = {
  id: "ra-5-zerfall",
  titel: "Vorhersage: die Rate wird weniger",
  sim: SIM,
  anknuepfung: "Die Art der Strahlung kennst du jetzt. Aber bei manchen Präparaten ändert sich die Zählrate, obwohl du nichts anfasst.",
  lernziel: "Du siehst, dass die Zählrate eines Präparats in gleichen Zeiten um den gleichen Anteil sinkt (gA).",
  aufgabe: "Der Protactinium-Generator wird geschüttelt, die Uhr startet. Etwa nach $70\\,\\mathsf{s}$ ist die Zählrate auf die Hälfte gesunken. Sage voraus, wie groß sie nach $140\\,\\mathsf{s}$ ist. Miss dann fünf Werte bis mindestens $150\\,\\mathsf{s}$.",
  ablauf: {
    vermuten: "Der Protactinium-Generator wird geschüttelt, die Uhr startet. Etwa nach $70\\,\\mathsf{s}$ ist die Zählrate auf die Hälfte gesunken.",
    tun: [
      { titel: "Messen", text: "Übernimm fünf Zählfenster, weit verteilt. Das erste früh, das letzte nach $150\\,\\mathsf{s}$ oder später.", regler: ["tempo"], bild: "ra-zf" },
    ],
  },
  setup: { start: auf({ versuch: 2 }), gesperrt: [...FEST, "nuk"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["n-t-roh"], ergebnisVerbergen: true },
  anzeigen: ["ra-zf"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Nach $70\\,\\mathsf{s}$ ist die Zählrate halb so groß. Wie groß ist sie nach $140\\,\\mathsf{s}$?", optionen: ["null, denn zwei Hälften sind weg", "ein Viertel der Anfangsrate", "immer noch die Hälfte"], richtig: 1 },
    versuch: [{ messung: { spalte: "t", n: 5, spanne: 140 }, beschreibung: "Du hast fünf Werte über mindestens 150 s", offen: "Übernimm fünf Zählfenster, die weit auseinanderliegen: das erste früh, das letzte nach 150 s." }],
    begruendung: {
      frage: "Was zeigt deine Tabelle?",
      optionen: [
        "Die Rate sinkt in gleichen Zeiten um die gleiche Anzahl von Impulsen.",
        "Die Rate sinkt in gleichen Zeiten um den gleichen Anteil.",
        "Die Rate bleibt lange gleich und bricht dann plötzlich ab.",
      ],
      richtig: 1,
      rueckmeldungen: ["Vergleiche den Verlust im ersten Zeitabschnitt mit dem im letzten. Ist er gleich groß?", null, "Schau auf die Werte nach $50$ bis $90\\,\\mathsf{s}$: Sie sinken schon deutlich."],
      erklaerung: "Von einem Wert zum nächsten bleibt jeweils etwa derselbe Bruchteil übrig. Der Verlust in Impulsen wird dabei immer kleiner.",
    },
  },
  tipps: ["Übernimm früh ein Zählfenster, sonst fehlt der Anfang.", "Vergleiche die Impulse bei etwa $15\\,\\mathsf{s}$, $85\\,\\mathsf{s}$ und $155\\,\\mathsf{s}$.", "Übernimm etwa alle $35\\,\\mathsf{s}$ ein Fenster. Die Uhr läuft $5$-mal schneller als in echt."],
  fragen: { nachher: "Warum passen die Zahlen nicht exakt auf ein Viertel?" },
  kriterien: "Fehlvorstellung: Nach zwei Halbwertszeiten sei alles zerfallen.",
  musterloesung: { vorhersage: { wahl: 1, begruendung: 1 }, messreihe: [15, 55, 95, 135, 175].map((t) => ({ t })) },
};

const E_GESETZ: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-gesetz",
  titel: "Zerfall und Halbwertszeit",
  anknuepfung: "In je $70\\,\\mathsf{s}$ verschwand etwa die Hälfte. Dahinter steckt der Zufall.",
  lernziel: "Du erklärst das Zerfallsgesetz mit dem Zufall beim einzelnen Kern (gA).",
  bloecke: [
    { typ: "text", text: "Ein einzelner Atomkern zerfällt zu einem zufälligen Zeitpunkt. Niemand kann sagen, wann. Für jede gleiche Zeitspanne hat er aber dieselbe Wahrscheinlichkeit, und er „altert“ nicht." },
    { typ: "bild", bild: "radioaktivitaet-wuerfel" },
    { typ: "text", text: "Bei sehr vielen Kernen wird daraus eine Regel: Nach der **Halbwertszeit** $T$ ist etwa die Hälfte noch nicht zerfallen. Nach $2T$ ein Viertel, nach $3T$ ein Achtel. Die Zählrate ist zur Zahl der unzerfallenen Kerne proportional." },
    { typ: "formel", tex: "N(t) = N_{0} \\cdot \\left(\\frac{1}{2}\\right)^{\\frac{t}{T}}", text: "$N_{0}$: Anzahl zu Beginn, $T$: Halbwertszeit. Genauso sinkt die Zählrate (ohne Nulleffekt)." },
    { typ: "text", text: "Die **Aktivität** $A$ ist die Zahl der Zerfälle je Sekunde, ihre Einheit ist das Becquerel ($\\mathsf{Bq}$). Die Zählrate erfasst nur den Teil davon, der das Rohr trifft und nachgewiesen wird. Beide sinken mit derselben Halbwertszeit." },
    { typ: "merke", text: "Der radioaktive Zerfall ist ein Zufallsvorgang. In jeder Halbwertszeit $T$ zerfällt die Hälfte der noch vorhandenen Kerne: $N(t) = N_{0} \\cdot \\left(\\frac{1}{2}\\right)^{\\frac{t}{T}}$. Die Aktivität (Zerfälle je Sekunde, in Becquerel) und die Zählrate ohne Nulleffekt folgen demselben Gesetz." },
  ],
  fragen: [
    {
      frage: "Eine Zählrate von $800$ je Sekunde hat $T = 10\\,\\mathsf{min}$. Wie groß ist sie nach $30\\,\\mathsf{min}$?",
      optionen: ["$100$ je Sekunde", "$200$ je Sekunde", "$0$ je Sekunde"],
      richtig: 0,
      erklaerung: "Drei Halbwertszeiten: dreimal halbieren. Nach zwei Halbierungen ist man noch nicht am Ende, und null wird die Rate so nicht.",
    },
    {
      frage: "Ein Kern hat schon $5$ Halbwertszeiten überlebt. Wie hoch ist sein Risiko, in der nächsten zu zerfallen?",
      optionen: ["Sehr hoch, er ist überfällig.", "Wie bei jedem anderen Kern: die Hälfte.", "Er zerfällt jetzt sicher."],
      richtig: 1,
      erklaerung: "Kerne haben kein Gedächtnis. Vergangene Zeit ändert die Wahrscheinlichkeit für die nächste Spanne nicht.",
    },
  ],
  kriterien: "Stochastischer Charakter, Zerfallsgesetz. Fehlvorstellung: alte Kerne seien reif zum Zerfallen.",
};

const L_HALBWERT: KursLevel = {
  id: "ra-6-halbwertszeit",
  titel: "Messauftrag: Halbwertszeit von Y",
  sim: SIM,
  anknuepfung: "Du kennst das Gesetz. Jetzt bestimmst du die Halbwertszeit eines unbekannten Präparats so genau wie im Praktikum.",
  lernziel: "Du bestimmst eine Halbwertszeit aus einer Messreihe mit abgezogener Nullrate (gA).",
  aufgabe: "Bestimme die Halbwertszeit von Präparat Y so genau wie möglich. Du hast Zählrohr, Stoppuhr und eine Zählung ohne Präparat. Y zerfällt erst vor deinen Augen, wenn du „Abfüllen und Uhr starten“ drückst. Bereite vorher alles vor.",
  ablauf: {
    tun: [
      { titel: "Nullrate", text: "Drücke „100 s ohne Präparat zählen“. Stelle die Nullrate je Sekunde ein.", regler: ["abzug"], bild: "ra-zf" },
      { titel: "Messen", text: "Drücke „Abfüllen und Uhr starten“. Übernimm mindestens sechs Zählfenster, über die Zeit verteilt.", regler: ["tempo"], bild: "ra-zf" },
    ],
    auswerten: "Bestimme aus der Kurve $N_{n}$ gegen $t$ die Halbwertszeit $T$ von Präparat Y in Sekunden.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du, was misst du?",
      optionen: ["Ich verändere den Abstand und messe die Rate.", "Die Zeit läuft, ich messe die Impulse je Fenster.", "Ich wechsle das Präparat und messe die Zeit."],
      richtig: 1,
      erklaerung: "Die Zeit ist hier die veränderliche Größe. Alles andere, etwa der Abstand zum Rohr, muss gleich bleiben.",
    },
    {
      frage: "Was musst du von den Impulsen abziehen?",
      optionen: ["die Impulse des ersten Fensters", "die halbe Zählrate", "die Nullrate mal die Torzeit"],
      richtig: 2,
      erklaerung: "Ohne Abzug sinkt die Rate scheinbar langsamer, weil ein konstanter Anteil dabei ist.",
    },
  ],
  setup: { start: auf({ versuch: 2, nuk: 1, tempo: 5, netto: 1, warten: 1 }), gesperrt: [...FEST, "nuk"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["n-t", "lnN-t"], ergebnisVerbergen: true },
  anzeigen: ["ra-zf"],
  ziel: {
    typ: "ergebnis", groesse: "T", wert: NUKLIDE[1].T, relTol: 0.15, einheit: "s", auswertung: "n-t", mindest: 6,
    fehlwerte: [{ wert: NUKLIDE[1].T / Math.LN2, meldung: "Das ist der Kehrwert der Steigung. Für die Halbwertszeit fehlt noch der Faktor $\\ln(2)$." }],
  },
  tipps: [
    "Miss zuerst die Nullrate: Impulse ohne Präparat durch $100\\,\\mathsf{s}$. Stelle sie bei „Nullrate“ ein und fülle erst dann ab. Sechs Fenster über mindestens $300\\,\\mathsf{s}$ genügen.",
    "Trage $N_{n}$ gegen $t$ auf. In jeder Halbwertszeit fällt die Kurve auf die Hälfte.",
    "Lies an der Kurve ab, zum Beispiel: von $600$ auf $300$ Impulse zwischen $20\\,\\mathsf{s}$ und $89\\,\\mathsf{s}$, also $T = 69\\,\\mathsf{s}$. Lies an deiner Kurve zweimal ab und mittle.",
  ],
  fragen: { vorher: "Wie viele Fenster brauchst du mindestens, und wie verteilst du sie auf die Zeit?", nachher: "Welcher deiner Messpunkte ist im Verhältnis am unsichersten, und warum?" },
  verstaendnis: {
    frage: "Welches Nuklid passt am besten zu deiner Halbwertszeit?",
    optionen: ["Protactinium-234m: $1{,}2\\,\\mathsf{min}$", "Barium-137m: $2{,}6\\,\\mathsf{min}$", "Radon-220: $56\\,\\mathsf{s}$"],
    richtig: 1,
    erklaerung: "Rechne deine Zeit in Minuten um. Eine Messung mit $10\\,\\%$ Unsicherheit trennt diese drei Werte klar.",
  },
  kriterien: "Halbwertszeit zeichnerisch aus der Abklingkurve mit Nullratenabzug, erhöhtes Niveau auch über ln(N). Unsicherheit: späte Fenster mit wenigen Impulsen streuen relativ am stärksten.",
  musterloesung: { messreihe: [15, 75, 135, 195, 255, 315].map((t) => ({ t, abzug: 0.4 })) },
};

const E_NUKLID: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-nuklid",
  titel: "Die Nuklidkarte lesen",
  anknuepfung: "Y gehört zu Barium. Was beim Zerfall aus dem Kern wird, steht in der Nuklidkarte.",
  lernziel: "Du liest aus der Nuklidkarte Halbwertszeit und Zerfallsart ab und stellst Zerfallsreihen auf (gA).",
  bloecke: [
    { typ: "text", text: "In der Karte steht jeder Kern als Kästchen: nach oben die Zahl der Protonen $Z$ (Ordnungszahl), nach rechts die Zahl der Neutronen $N$. Die Massenzahl ist $A = Z + N$. Die Farbe zeigt, wie er zerfällt." },
    { typ: "bild", bild: "radioaktivitaet-nuklidkarte" },
    { typ: "text", text: "Beim **α-Zerfall** sinken $Z$ und $N$ um je $2$. Beim **β⁻-Zerfall** wird ein Neutron zum Proton: $Z$ steigt um $1$, $N$ sinkt um $1$. Beim **γ-Übergang** bleiben beide gleich, der Kern gibt nur Energie ab." },
    { typ: "text", text: "Ist der Tochterkern selbst instabil, folgt der nächste Zerfall. So entsteht eine **Zerfallsreihe**." },
    { typ: "merke", text: "α-Zerfall: Massenzahl $A$ um $4$ kleiner, Ordnungszahl $Z$ um $2$ kleiner. β⁻-Zerfall: $A$ bleibt, $Z$ um $1$ größer. γ: $A$ und $Z$ bleiben. Eine Zerfallsreihe ist die Kette dieser Schritte bis zum stabilen Kern." },
  ],
  fragen: [
    {
      frage: "Uran-238 (Z = 92) sendet ein α-Teilchen aus. Welcher Kern entsteht?",
      optionen: ["Thorium-234 (Z = 90)", "Plutonium-242 (Z = 94)", "Neptunium-238 (Z = 93)"],
      richtig: 0,
      erklaerung: "Das α-Teilchen nimmt zwei Protonen und zwei Neutronen mit: $A$ und $Z$ werden kleiner, nicht größer und nicht nur eine davon.",
    },
    {
      frage: "Cäsium-137 (Z = 55) zerfällt durch β⁻. Was entsteht?",
      optionen: ["Xenon-137 (Z = 54)", "Barium-137 (Z = 56)", "Iod-133 (Z = 53)"],
      richtig: 1,
      erklaerung: "Beim β⁻-Zerfall wird aus einem Neutron ein Proton. Überlege, was das mit $Z$ und mit $A$ macht.",
    },
  ],
  kriterien: "Zerfallsreihen anhand der Nuklidkarte aufstellen.",
};

// ---------------------------------------------------------------- Kapitel 3

const L_ALPHA: KursLevel = {
  id: "ra-7-alpha",
  zusatz: true,
  titel: "Energie messen: Kalibrieren",
  sim: SIM,
  anknuepfung: "Der Detektor liefert zu jedem Treffer einen Kanal. Aber welche Energie gehört dazu?",
  lernziel: "Du kalibrierst einen Halbleiterdetektor und bestimmst die Energie einer unbekannten α-Linie (gA).",
  aufgabe: "Ein Halbleiterdetektor misst, wie stark jeder Treffer ist, und sortiert ihn in Kanäle. Jeder Berg ist eine Energie. Für drei Berge kennst du die Energie in MeV, einer kleinen Energieeinheit für Teilchen (Datenblatt). Bestimme damit die Energie der Linie von X.",
  ablauf: {
    tun: [
      { titel: "Bekannte Linien", text: "Stelle die Markierung auf die Spitze jeder der drei Linien und drücke jedes Mal „Messwert übernehmen“.", regler: ["kanal"], bild: "ra-sp" },
      { titel: "Präparat X", text: "Wähle das Präparat „X (unbekannt)“. Stelle die Markierung auf die Spitze seiner Linie und übernimm sie.", regler: ["quelle", "kanal"], bild: "ra-sp" },
    ],
    auswerten: "Bestimme aus der Eichgeraden die Energie der Linie von X in MeV.",
  },
  messplan: [{
    frage: "Das Dreinuklid-Präparat zeigt drei Linien. Welche gehört zu Pu-239?",
    optionen: ["die beim kleinsten Kanal", "die beim mittleren Kanal", "die beim größten Kanal"],
    richtig: 0,
    erklaerung: "Mehr Energie ergibt einen höheren Impuls und damit einen höheren Kanal. Vergleiche die drei Energien im Datenblatt.",
  }],
  setup: { start: auf({ versuch: 3, kanal: 500 }), gesperrt: [...FEST], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["eich"], ergebnisVerbergen: true },
  anzeigen: ["ra-sp"],
  ziel: { typ: "ergebnis", groesse: "E_{X}", wert: UNBEKANNT_E * 1e6 * E_LADUNG, relTol: 0.025, einheit: "J", anzeige: { einheit: "MeV", faktor: 1 / (1e6 * E_LADUNG) }, auswertung: "eich", mindest: 3 },
  tipps: [
    "Stelle die Markierung auf die Spitze jeder Linie und übernimm sie (kalibrieren heißt: Kanälen Energien zuordnen). Für X wechselst du beim Regler „Präparat“.",
    "Die drei bekannten Punkte liegen auf einer Geraden $E = m \\cdot K$. Du brauchst nur ihre Steigung $m$.",
    "Ist zum Beispiel $m = 0{,}0100\\,\\mathsf{MeV}$ je Kanal und X liegt bei Kanal $650$, dann ist $E = 6{,}50\\,\\mathsf{MeV}$. Setze deine eigenen Werte ein.",
  ],
  fragen: { vorher: "Warum reicht der Kanal allein noch nicht als Energie?" },
  verstaendnis: {
    frage: "Was sagt die schmale Linie von X über die α-Teilchen?",
    optionen: ["Sie haben alle fast dieselbe Energie.", "Sie haben alle möglichen Energien.", "Sie werden im Detektor gleich schnell."],
    richtig: 0,
    erklaerung: "Eine Linie ist eine Häufung bei einem Wert. Ein breites Band sähe anders aus.",
  },
  kriterien: "Kalibrierung eines Energiemessgeräts, Ablesen von Linien.",
  musterloesung: { messreihe: [{ kanal: 543 }, { kanal: 577 }, { kanal: 611 }, { quelle: 1, kanal: 809 }] },
};

const L_REIHE: KursLevel = {
  id: "ra-7b-reihe",
  titel: "Vorhersage: das Spektrum von Radium",
  sim: SIM,
  anknuepfung: "Ein altes Radiumpräparat enthält auch die Folgekerne seiner Zerfallsreihe. Was zeigt dann sein α-Spektrum?",
  lernziel: "Du deutest ein α-Spektrum mit der zugehörigen Zerfallsreihe (gA).",
  aufgabe: "Im Detektor liegt ein Radium-226-Präparat, viele Jahre alt. Sage voraus, wie sein Spektrum aussieht. Übernimm dann jede Linie in die Tabelle, berechne ihre Energie (Datenblatt) und setze die Zerfallsreihe zusammen.",
  ablauf: {
    vermuten: "Im Detektor liegt ein Radium-226-Präparat, viele Jahre alt. Gleich siehst du sein α-Spektrum.",
    tun: [
      { titel: "Linien messen", text: "Stelle die Markierung auf die Spitze jeder Linie und übernimm sie. Berechne jede Energie mit dem Datenblatt (Menü „Mehr“).", regler: ["kanal"], bild: "ra-sp", bis: [{ messung: { spalte: "K", n: 4 }, beschreibung: "Du hast alle Linien übernommen", offen: "Übernimm jede Linie des Spektrums in die Tabelle." }] },
      { titel: "Zerfallsreihe", text: "Setze im Reiter „Zerfallsreihe“ die Reihe bis zum Ende zusammen.", regler: [], bild: "ra-reihe" },
    ],
  },
  setup: { start: auf({ versuch: 3, quelle: 2, kanal: 500 }), gesperrt: [...FEST, "quelle"], werkzeuge: ["tabelle", "geraetedaten"] },
  anzeigen: ["ra-sp", "ra-reihe"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Wie viele α-Linien zeigt das Präparat?", optionen: ["genau eine Linie, nur vom Radium", "mehrere Linien, auch von Folgekernen", "ein breites Band ohne einzelne Linien"], richtig: 1 },
    versuch: [
      { messung: { spalte: "K", n: 4 }, beschreibung: "Du hast alle Linien übernommen", offen: "Übernimm jede Linie des Spektrums in die Tabelle." },
      { groesse: "kette", wert: 6, tol: 0, beschreibung: "Du hast die Zerfallsreihe bis Pb-210 zusammengesetzt", offen: "Setze die Zerfallsreihe unter dem Spektrum bis zum Ende zusammen." },
    ],
    begruendung: {
      frage: "Wie erklärst du die Linien?",
      optionen: [
        "Radium sendet α-Teilchen mit vier verschiedenen Energien aus, je nach Alter.",
        "Die α-Teilchen verlieren im Detektor in vier festen Stufen ihre Energie.",
        "Mehrere Kerne der Zerfallsreihe strahlen α, jeder mit seiner Energie.",
      ],
      richtig: 2,
      rueckmeldungen: ["Vergleiche deine Energien mit dem Datenblatt: Gehören sie alle zu demselben Nuklid?", "Der Detektor misst die ganze Energie eines Teilchens. Schau, welche Nuklide im Datenblatt zu deinen Werten passen.", null],
      erklaerung: "Im Präparat liegen Radium und seine Folgekerne nebeneinander. Jeder α-Strahler der Reihe liefert seine eigene Linie, seine Energie verrät ihn.",
    },
  },
  tipps: ["Stelle die Markierung auf die Spitze jeder Linie und übernimm sie.", "Rechne jeden Kanal in eine Energie um und suche das Nuklid mit dieser Energie im Datenblatt.", "Kanal $700$ hätte zum Beispiel $700 \\cdot 0{,}00950\\,\\mathsf{MeV} = 6{,}65\\,\\mathsf{MeV}$. Beim α-Zerfall sinkt $Z$ um $2$, beim β⁻-Zerfall steigt $Z$ um $1$."],
  fragen: { nachher: "In deiner Reihe stehen zwei β⁻-Zerfälle. Wo sind sie im α-Spektrum geblieben?" },
  verstaendnis: {
    frage: "Zu welchem Kern deiner Reihe gehört die Linie mit der größten Energie?",
    optionen: ["zu Ra-226, dem Anfang der Reihe", "zu Po-214, spät in der Reihe", "zu Pb-214, einem β⁻-Strahler"],
    richtig: 1,
    erklaerung: "Die Energie einer Linie verrät das Nuklid, nicht seinen Platz in der Reihe. Und ein β⁻-Strahler liefert keine α-Linie.",
  },
  kriterien: "α-Spektrum über die Zerfallsreihe deuten. Fehlvorstellung: Alle Linien stammten vom Kern, nach dem das Präparat heißt.",
  musterloesung: { zustand: { kette: 6 }, vorhersage: { wahl: 1, begruendung: 2 }, messreihe: [504, 578, 632, 809].map((kanal) => ({ kanal })) },
};

const E_DETEKTOR: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-detektor",
  titel: "Detektor und γ-Spektrum",
  anknuepfung: "Jetzt fehlt noch die Energie jedes einzelnen Teilchens. Das Zählrohr zählt nur, dafür braucht man ein anderes Gerät.",
  lernziel: "Du erklärst den Halbleiterdetektor und deutest ein γ-Spektrum mit den Energiestufen des Tochterkerns (gA).",
  bloecke: [
    { typ: "text", text: "Ein **Halbleiterdetektor** ist eine Diode in Sperrrichtung. In der **Sperrschicht** gibt es keine freien Ladungen. Ein Teilchen erzeugt dort Elektron-Loch-Paare, etwa eines je $3{,}6\\,\\mathsf{eV}$, bei $5{,}5\\,\\mathsf{MeV}$ also rund $1{,}5$ Millionen." },
    { typ: "bild", bild: "radioaktivitaet-halbleiter", unterschrift: "Die Spannung saugt die Ladungen ab. Der Stromstoß ist umso größer, je mehr Energie das Teilchen abgibt. Ein Rechner sortiert die Stromstöße nach ihrer Größe in nummerierte **Kanäle**." },
    { typ: "text", text: "Nach einem Zerfall ist der Tochterkern oft noch angeregt. Er springt auf tiefere Stufen und sendet γ-Strahlung aus. Die Energie einer γ-Linie ist der Abstand zweier Stufen, so hat jedes Nuklid sein Muster." },
    { typ: "bild", bild: "radioaktivitaet-detektor" },
    { typ: "merke", text: "Ein Halbleiterdetektor misst die Energie jedes Teilchens. Kalibrieren: bekannte Energien gegen Kanäle auftragen, mit $E = m \\cdot K$ unbekannte Linien umrechnen. Scharfe Linien zeigen, dass Kerne nur bestimmte Energiestufen haben. γ entsteht beim Sprung eines angeregten Tochterkerns." },
  ],
  fragen: [
    {
      frage: "Ein γ-Spektrum zeigt zwei Linien bei $1{,}17$ und $1{,}33\\,\\mathsf{MeV}$. Was folgt daraus?",
      optionen: ["Der Tochterkern gibt nacheinander zwei Portionen ab.", "Es strahlen zwei verschiedene Arten, α und β.", "Der Detektor hat die Energie halbiert."],
      richtig: 0,
      erklaerung: "γ-Linien sind Stufenabstände im Kern. Zwei Linien passen zu zwei Sprüngen nacheinander, nicht zu verschiedenen Strahlungsarten.",
    },
    {
      frage: "Cäsium-137 zerfällt durch β⁻, danach erscheint eine γ-Linie bei $0{,}662\\,\\mathsf{MeV}$. Welcher Kern sendet das γ-Teilchen aus?",
      optionen: ["der Cäsium-137-Kern vor seinem Zerfall", "der angeregte Barium-137-Kern danach", "ein Kern im Material des Detektors"],
      richtig: 1,
      erklaerung: "Erst zerfällt Cäsium, dann gibt der entstandene Kern seine überschüssige Energie ab. Der Detektor misst nur, er sendet nichts aus.",
    },
  ],
  kriterien: "Funktionsprinzip Halbleiterdetektor, γ-Spektrum über Zerfallsschema.",
};

// ---------------------------------------------------------------- Kapitel 4 (eA)

const E_BRAGG: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-bragg",
  titel: "Wo α-Teilchen ihre Energie lassen",
  anknuepfung: "α-Strahlung endet schon nach wenigen Zentimetern Luft. Verteilt sie ihre Energie auf diesem Weg gleichmäßig?",
  lernziel: "Du deutest die Bragg-Kurve und erklärst ihren Nutzen in der Strahlentherapie (eA).",
  bloecke: [
    { typ: "text", text: "Ein schweres geladenes Teilchen wird unterwegs immer langsamer. Langsam bleibt es länger bei jedem Atom und ionisiert dort mehr." },
    { typ: "bild", bild: "radioaktivitaet-bragg" },
    { typ: "text", text: "Kurz vor dem Ende ist die Ionisation deshalb am stärksten. Diesen Verlauf nennt man **Bragg-Kurve**. In der Strahlentherapie nutzt man ihn bei Protonen: Ihre Energie bestimmt, in welcher Tiefe das Maximum liegt." },
    { typ: "merke", text: "Bragg-Kurve: Schwere geladene Teilchen geben kurz vor dem Ende ihrer Bahn am meisten Energie je Wegstück ab. So lässt sich ein Tumor in der Tiefe treffen, und das Gewebe dahinter bleibt geschont." },
  ],
  fragen: [{
    frage: "Ein Tumor liegt tiefer als das Maximum der Bragg-Kurve. Was muss man an den Protonen ändern?",
    optionen: ["ihnen mehr Bewegungsenergie geben", "mehr Protonen mit gleicher Energie schicken", "ihnen weniger Bewegungsenergie geben"],
    richtig: 0,
    erklaerung: "Die Zahl der Protonen ändert nur die Höhe der Kurve, nicht die Tiefe. Langsamere Protonen bleiben früher stecken.",
  }],
  kriterien: "Bragg-Kurve und Strahlentherapie.",
};

const E_ABSCHIRMEN: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-abschirmen",
  zusatz: true,
  titel: "Abstandsgesetz und Halbwertsdicke",
  anknuepfung: "Doppelter Abstand, ein Viertel der Rate. Gegen γ-Strahlung hilft außerdem Stoff im Weg.",
  lernziel: "Du rechnest mit dem Abstandsgesetz und erklärst die Halbwertsdicke (eA).",
  bloecke: [
    { typ: "formel", tex: "R(r) \\sim \\frac{1}{r^{2}}", text: "$R$: Zählrate ohne Nulleffekt, $r$: Abstand von einem kleinen γ-Präparat. Gilt, solange der Stoff dazwischen kaum etwas aufnimmt." },
    { typ: "text", text: "Blei dagegen nimmt γ-Strahlung weg. Jede Schicht gleicher Dicke lässt denselben Anteil durch, so wie beim Zerfall in gleichen Zeiten derselbe Anteil bleibt." },
    { typ: "formel", tex: "N(x) = N_{0} \\cdot \\left(\\frac{1}{2}\\right)^{\\frac{x}{d_{1/2}}}", text: "$x$: Dicke des Stoffs, $N_{0}$: Impulse ohne Stoff, $d_{1/2}$: **Halbwertsdicke**, also die Dicke, die die Hälfte durchlässt." },
    { typ: "text", text: "$N$ gegen $x$ ergibt eine gebogene Kurve. Eine Gerade lässt sich besser prüfen. Dafür nimmst du auf beiden Seiten der Gleichung den natürlichen Logarithmus. Aus dem Produkt wird eine Summe, und der Exponent wird zum Faktor." },
    { typ: "formel", tex: "\\ln(N) = \\ln(N_{0}) - \\frac{\\ln(2)}{d_{1/2}} \\cdot x", text: "Das Minus kommt von $\\ln(\\frac{1}{2}) = -\\ln(2)$. $\\ln(N)$ gegen $x$ ist also eine Gerade mit der Steigung $-\\frac{\\ln(2)}{d_{1/2}}$." },
    { typ: "merke", text: "Abstandsgesetz: Die Zählrate $R$ eines kleinen γ-Präparats ist zu $\\frac{1}{r^{2}}$ proportional ($r$: Abstand). Die Halbwertsdicke $d_{1/2}$ eines Stoffs ist die Dicke, nach der nur noch die Hälfte der γ-Strahlung durchkommt. Trägt man $\\ln(N)$ gegen die Dicke $x$ auf, entsteht eine Gerade mit der Steigung $-\\frac{\\ln(2)}{d_{1/2}}$." },
  ],
  fragen: [
    {
      frage: "In $10\\,\\mathsf{cm}$ Abstand zählst du netto $180$ Impulse. Wie viele sind es in $30\\,\\mathsf{cm}$ bei gleicher Zählzeit?",
      optionen: ["$20$", "$60$", "$90$"],
      richtig: 0,
      erklaerung: "Der Abstand wird dreimal so groß. Er wirkt quadratisch, nicht einfach, und mit „halb so viel“ hat das nichts zu tun.",
    },
    {
      frage: "Ein Stoff hat $d_{1/2} = 2\\,\\mathsf{cm}$. Wie dick muss er sein, damit nur ein Viertel durchkommt?",
      optionen: ["$4\\,\\mathsf{cm}$", "$8\\,\\mathsf{cm}$", "$3\\,\\mathsf{cm}$"],
      richtig: 0,
      erklaerung: "Ein Viertel ist zweimal die Hälfte. Jede Halbierung braucht eine ganze Halbwertsdicke.",
    },
  ],
  kriterien: "Abstandsgesetz und Halbwertsdicke als Begriffe.",
};

const E_TOCHTER: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-tochter",
  titel: "Mutter und Tochter",
  anknuepfung: "Zurück zum Zerfall: Mit kleinen Zeitschritten kannst du auch rechnen, wenn ein Zerfall den nächsten speist.",
  lernziel: "Du modellierst einen Mutter-Tochter-Zerfall mit dem Differenzenverfahren (eA).",
  bloecke: [
    { typ: "text", text: "Ist der Tochterkern selbst radioaktiv, passiert in jedem Zeitschritt zweierlei. Die Mutter erzeugt neue Tochterkerne, und ein Teil der Töchter zerfällt weiter." },
    { typ: "formel", tex: "\\begin{aligned} \\Delta N_{M} &= -\\lambda_{M} \\cdot N_{M} \\cdot \\Delta t \\\\ \\Delta N_{T} &= +\\lambda_{M} \\cdot N_{M} \\cdot \\Delta t - \\lambda_{T} \\cdot N_{T} \\cdot \\Delta t \\end{aligned}", text: "$N_{M}$, $N_{T}$: Zahl der Mutter- und Tochterkerne, $\\lambda$: Zerfallskonstanten. Nach jedem Schritt rechnest du mit den neuen Zahlen weiter." },
    { typ: "bild", bild: "radioaktivitaet-tochter", unterschrift: "Rechne zwei Zeilen selbst. Dann passt du das Modell an Messpunkte an." },
    { typ: "merke", text: "Mutter-Tochter-Zerfall: Die Tochter wächst, solange mehr Kerne entstehen als zerfallen, und nimmt danach ab. Berechnet wird das Schritt für Schritt aus den Änderungen $\\Delta N$." },
  ],
  fragen: [{
    frage: "Start: $1000$ Mutterkerne, keine Tochter. Je Schritt ist $\\lambda_{M} \\cdot \\Delta t = 0{,}1$ und $\\lambda_{T} \\cdot \\Delta t = 0{,}2$. Wie viele Tochterkerne gibt es nach zwei Schritten?",
    optionen: ["$170$", "$190$", "$200$"],
    richtig: 0,
    erklaerung: "Im zweiten Schritt leben nur noch $900$ Mutterkerne, und von den ersten Töchtern zerfällt schon ein Fünftel.",
  }, {
    frage: "Ein Kondensator entlädt sich. Je Zeitschritt fließt der Anteil $0{,}1$ der noch vorhandenen Ladung ab. Zu Beginn sind es $100\\,\\mathsf{\\mu C}$. Wie viel ist nach zwei Schritten übrig?",
    optionen: ["$81\\,\\mathsf{\\mu C}$", "$80\\,\\mathsf{\\mu C}$", "$90\\,\\mathsf{\\mu C}$"],
    richtig: 0,
    erklaerung: "Jeder Schritt rechnet mit der Ladung, die dann noch da ist. Der zweite Schritt nimmt deshalb weniger weg als der erste.",
  }],
  kriterien: "Differenzenverfahren beim Mutter-Tochter-Zerfall und Übertragung auf die Entladung eines Kondensators.",
};

const E_KERN: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-kern",
  titel: "Nukleonen im Potenzialtopf",
  anknuepfung: "γ-Linien zeigen: Auch ein Kern hat nur bestimmte Energien. Wie groß sind sie, und warum?",
  lernziel: "Du schätzt mit dem Potenzialtopf die Größenordnung der Energien im Atomkern ab (eA).",
  bloecke: [
    { typ: "text", text: "Protonen und Neutronen heißen zusammen **Nukleonen**. Die Kernkraft hält sie auf engem Raum fest. Wie beim Elektron in der Hülle passen dann nur bestimmte Wellen hinein." },
    { typ: "formel", tex: "E_{n} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}", text: "Eindimensionaler Potenzialtopf. $m$: Masse des Teilchens, $L$: Breite des Topfes, $h$: plancksches Wirkungsquantum, $n$: Quantenzahl" },
    { typ: "bild", bild: "radioaktivitaet-kerntopf" },
    { typ: "text", text: "Das Modell ist grob: Die Kernkraft bildet keine unendlich hohen Wände, und ein Kern hat drei Raumrichtungen. Es liefert nur die Größenordnung. Gemessene γ-Linien liegen meist zwischen etwa $0{,}1$ und einigen $\\mathsf{MeV}$." },
    { typ: "merke", text: "Nukleonen im Kern haben nur bestimmte Energien. Der eindimensionale Potenzialtopf mit $E_{n} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}$ ($m$: Masse des Nukleons, $L$: etwa der Kerndurchmesser) zeigt: Kernenergien liegen im $\\mathsf{MeV}$-Bereich, Energien der Atomhülle im $\\mathsf{eV}$-Bereich. Deshalb liegen auch die γ-Linien bei $\\mathsf{MeV}$." },
  ],
  fragen: [
    {
      frage: "Ein Proton in einem Kern hat im Topfmodell $E_{1} \\approx 2\\,\\mathsf{MeV}$. Es springt von $n = 2$ nach $n = 1$. Welche Energie hat das γ-Teilchen?",
      optionen: ["etwa $6\\,\\mathsf{MeV}$", "etwa $2\\,\\mathsf{MeV}$", "etwa $8\\,\\mathsf{MeV}$"],
      richtig: 0,
      erklaerung: "Das Teilchen trägt den Unterschied der beiden Niveaus. $E_{2}$ ist viermal so groß wie $E_{1}$.",
    },
    {
      frage: "Ein Kern ist doppelt so breit. Was geschieht im Modell mit den Energien seiner Nukleonen?",
      optionen: ["Sie werden ein Viertel so groß.", "Sie werden halb so groß.", "Sie werden viermal so groß."],
      richtig: 0,
      erklaerung: "Die Breite steht im Nenner und wird quadriert. Mehr Platz bedeutet eine längere Welle und weniger Energie.",
    },
  ],
  kriterien: "Größenordnung der Energie bei Kernprozessen mit dem Potenzialtopfmodell.",
};

const L_ABSTAND: KursLevel = {
  id: "ra-8-abstand",
  zusatz: true,
  titel: "Vorhersage: doppelter Abstand",
  sim: SIM,
  anknuepfung: "α endet schon nach kurzer Strecke, γ fliegt weit. Wie viel bringt Abstand, wenn die Strahlung in alle Richtungen fliegt?",
  lernziel: "Du prüfst, dass die Zählrate mit dem Quadrat des Abstands abnimmt (eA).",
  aufgabe: "Präparat C (γ) strahlt in alle Richtungen. Sage voraus, was mit der Rate passiert, wenn du den Abstand verdoppelst. Miss dann bei mindestens drei Abständen zwischen $5$ und $20\\,\\mathsf{cm}$ mit $60\\,\\mathsf{s}$ Torzeit.",
  ablauf: {
    vermuten: "Präparat C (γ) strahlt in alle Richtungen. Gleich änderst du den Abstand zum Zählrohr.",
    tun: [
      { titel: "Messen", text: "Miss bei drei Abständen zwischen $5$ und $20\\,\\mathsf{cm}$, weit verteilt, mit $60\\,\\mathsf{s}$ Torzeit. Übernimm jeden Wert, wenn „fertig“ dasteht.", regler: ["d"], bild: "ra-zg" },
    ],
  },
  setup: { start: auf({ praep: 3, tor: 60, netto: 1, abzug: 0.4 }), gesperrt: [...FEST, "praep", "s", "tor", "abzug"], werkzeuge: ["tabelle"] },
  anzeigen: ["ra-zg"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Du verdoppelst den Abstand. Was passiert mit der Zählrate (ohne Nulleffekt)?", optionen: ["Sie halbiert sich.", "Sie wird ein Viertel.", "Sie wird ein Achtel."], richtig: 1 },
    versuch: [{ messung: { spalte: "d", n: 3, spanne: 0.1, konstantEinstellung: ["tor", "s"] }, beschreibung: "Du hast bei drei Abständen über mindestens 10 cm gemessen", offen: "Miss bei drei verschiedenen Abständen, zum Beispiel 5, 10 und 20 cm." }],
    begruendung: {
      frage: "Warum?",
      optionen: [
        "Die Teilchen werden auf dem doppelten Weg doppelt so oft abgebremst.",
        "Dieselbe Strahlung verteilt sich auf eine viermal so große Kugelfläche.",
        "Die Teilchen verlieren unterwegs ihre Energie und zerfallen.",
      ],
      richtig: 1,
      rueckmeldungen: ["γ-Strahlung wird von Luft kaum gebremst. Überlege, wie sich das Bündel mit dem Abstand aufweitet.", null, "γ-Strahlung zerfällt nicht auf dem Weg. Überlege, auf welcher Fläche sie ankommt."],
      erklaerung: "Bei doppeltem Abstand blieb ohne Nulleffekt etwa ein Viertel. Dieselbe Strahlung verteilt sich auf eine Kugelfläche, die mit $r^{2}$ wächst. Beim doppelten Abstand ist sie also viermal so groß.",
    },
  },
  tipps: ["Vergleiche $N_{n}$ bei $5$ und $10\\,\\mathsf{cm}$.", "Die Oberfläche einer Kugel wächst mit $r^{2}$.", "Stelle $5\\,\\mathsf{cm}$, $10\\,\\mathsf{cm}$ und $20\\,\\mathsf{cm}$ ein, warte auf „fertig“ und übernimm."],
  fragen: { nachher: "Was bedeutet das für die Zange: Wie viel bringt $20\\,\\mathsf{cm}$ statt $2\\,\\mathsf{cm}$ Abstand?" },
  kriterien: "Abstandsgesetz, Strahlenschutz.",
  musterloesung: { vorhersage: { wahl: 1, begruendung: 1 }, messreihe: [0.05, 0.1, 0.2].map((d) => ({ d })) },
};

const L_DICKE: KursLevel = {
  id: "ra-9-halbwertsdicke",
  titel: "Messauftrag: Halbwertsdicke von Blei",
  sim: SIM,
  anknuepfung: "Dieselbe Funktion soll auch Blei im Weg von γ-Strahlung beschreiben. Wie dick muss die Wand sein, damit nur die Hälfte durchkommt?",
  lernziel: "Du bestimmst die Halbwertsdicke von Blei aus einem exponentiellen Verlauf (eA).",
  aufgabe: "Die Halbwertsdicke ist die Dicke, die nur die Hälfte durchlässt. Bestimme sie für Blei und die γ-Strahlung von C so genau wie möglich. Du hast Zählrohr, Bleiplatten und eine Zählung ohne Präparat. Das Präparat steht fest vor dem Rohr.",
  ablauf: {
    tun: [
      { titel: "Nullrate", text: "Drücke „100 s ohne Präparat zählen“. Stelle die Nullrate je Sekunde ein.", regler: ["abzug"], bild: "ra-zg" },
      { titel: "Messen", text: "Stelle die Torzeit ein. Miss bei mindestens fünf Bleidicken und drücke jedes Mal „Messwert übernehmen“.", regler: ["tor", "x"], bild: "ra-zg" },
    ],
    auswerten: "Bestimme aus der Geraden die Halbwertsdicke $d_{1/2}$ von Blei in mm.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du, was hältst du fest?",
      optionen: ["Ich verändere die Bleidicke, Abstand und Torzeit bleiben gleich.", "Ich verändere Abstand und Dicke gemeinsam.", "Ich verändere die Torzeit, die Dicke bleibt gleich."],
      richtig: 0,
      erklaerung: "Nur eine Größe darf sich ändern, sonst weißt du nicht, was die Rate verändert hat.",
    },
    {
      frage: "Was trägst du auf, damit eine Gerade entsteht?",
      optionen: ["$N_{n}$ gegen $x$", "$\\ln(N_{n})$ gegen $x$", "$x$ gegen die Torzeit"],
      richtig: 1,
      erklaerung: "Bei exponentiellem Abfall ist der Logarithmus der Rate eine lineare Funktion der Dicke.",
    },
  ],
  setup: { start: auf({ praep: 3, s: 3, x: 0.002, d: 0.12, tor: 60, netto: 1 }), gesperrt: [...FEST, "praep", "s", "d"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["lnN-x"], ergebnisVerbergen: true },
  anzeigen: ["ra-zg"],
  ziel: {
    typ: "ergebnis", groesse: "d_{1/2}", wert: K.dhBlei, relTol: 0.12, einheit: "m", anzeige: { einheit: "mm", faktor: 1000 }, auswertung: "lnN-x", mindest: 5,
    fehlwerte: [{ wert: K.dhBlei / Math.LN2, meldung: "Das ist der Kehrwert des Schwächungskoeffizienten. Für die Halbwertsdicke fehlt noch der Faktor $\\ln(2)$." }],
  },
  tipps: [
    "Zähle zuerst $100\\,\\mathsf{s}$ ohne Präparat und stelle die Nullrate je Sekunde ein. Miss dann bei mindestens fünf Plattendicken mit gleicher Torzeit.",
    "Trage $\\ln(N_{n})$ gegen $x$ auf. Die Steigung ist $-\\frac{\\ln(2)}{d_{1/2}}$.",
    "Bei zum Beispiel $-0{,}20\\,\\frac{1}{\\mathsf{mm}}$ ist $d_{1/2} = \\frac{\\ln(2)}{0{,}20}\\,\\mathsf{mm} = 3{,}5\\,\\mathsf{mm}$. Setze deine eigene Steigung ein.",
  ],
  fragen: { nachher: "Welcher deiner Messpunkte ist am unsichersten, und was würdest du tun, um ihn genauer zu messen?" },
  verstaendnis: {
    frage: "Die Halbwertsdicke ist $d_{1/2}$. Welcher Anteil kommt durch eine Wand der Dicke $3 d_{1/2}$?",
    optionen: ["ein Achtel", "ein Sechstel", "gar nichts"],
    richtig: 0,
    erklaerung: "Jede Halbwertsdicke halbiert. Dreimal halbieren ergibt nicht ein Sechstel, und nie ganz null.",
  },
  kriterien: "Absorptionsgesetz als zweiter exponentieller Vorgang.",
  musterloesung: { messreihe: [0.002, 0.006, 0.01, 0.014, 0.018].map((x) => ({ x, abzug: 0.4 })) },
};

const E_EXP: ErklaerLevel = {
  art: "erklaeren",
  id: "ra-e-exp",
  titel: "Die e-Funktion und ihre Grenzen",
  anknuepfung: "Beim Zerfall blieb in gleichen Zeiten derselbe Anteil übrig. Das lässt sich als eine einzige Funktion schreiben.",
  lernziel: "Du beschreibst Zerfall mit der e-Funktion, modellierst ihn schrittweise und kennst seine Grenzen (eA).",
  bloecke: [
    { typ: "text", text: "Jeder Kern zerfällt je Zeit mit derselben Wahrscheinlichkeit $\\lambda$. Darum gilt $\\Delta N = -\\lambda \\cdot N \\cdot \\Delta t$. Beim **Differenzenverfahren** rechnet man das Schritt für Schritt, mit immer kleinerem $\\Delta t$ nähert sich das der e-Funktion." },
    { typ: "bild", bild: "radioaktivitaet-exp" },
    { typ: "formel", tex: "N(t) = N_{0} \\cdot \\mathrm{e}^{-\\lambda \\cdot t} \\quad \\text{mit} \\quad \\lambda = \\frac{\\ln(2)}{T}", text: "Ebenso für γ-Strahlung hinter einem Stoff der Dicke $x$: $N(x) = N_{0} \\cdot \\mathrm{e}^{-\\mu \\cdot x}$ mit $\\mu = \\frac{\\ln(2)}{d_{1/2}}$. Dabei ist $d_{1/2}$ die Dicke, die die Hälfte durchlässt." },
    { typ: "text", text: "Ob Messwerte exponentiell fallen, prüfst du mit dem Logarithmus: $\\ln(N) = \\ln(N_{0}) - \\mu \\cdot x$ ist eine Gerade. Dasselbe Muster findest du beim Entladen eines Kondensators." },
    { typ: "text", text: "Die Formel gilt nur für sehr viele Kerne. Eine Zählung schwankt typisch um $\\sqrt{N}$, also bei $400$ Impulsen um etwa $20$ ($5\\,\\%$)." },
    { typ: "merke", text: "Der Zerfall und die Schwächung von γ-Strahlung in einem Stoff sind exponentiell: $N = N_{0} \\cdot \\mathrm{e}^{-\\lambda t}$. Die Zählunsicherheit ist etwa $\\sqrt{N}$, die relative also $\\frac{1}{\\sqrt{N}}$. Wer länger zählt, misst genauer." },
  ],
  fragen: [
    {
      frage: "Du willst die relative Unsicherheit einer Zählung halbieren. Wie viel länger musst du zählen?",
      optionen: ["doppelt so lange", "viermal so lange", "halb so lange"],
      richtig: 1,
      erklaerung: "Die relative Unsicherheit ist $\\frac{1}{\\sqrt{N}}$. Überlege, um welchen Faktor $N$ wachsen muss.",
    },
    {
      frage: "Am Ende eines Zerfalls sind nur noch wenige Kerne übrig. Was gilt für die Formel?",
      optionen: ["Sie sagt genau voraus, wann der nächste Kern zerfallen wird.", "Sie beschreibt nur den Mittelwert, die Werte streuen stark.", "Sie gilt dann überhaupt nicht mehr, auch nicht im Mittel."],
      richtig: 1,
      erklaerung: "Die Formel ist eine Aussage über Mittelwerte. Bei kleinen Zahlen ist die Streuung im Verhältnis groß.",
    },
  ],
  kriterien: "e-Funktion, Differenzenverfahren, Grenzen durch Zufall, Wurzel-N.",
};

export const RA_LEVEL: KursLevel[] = [L_NULL, L_PAPIER, L_MAGNET, L_X, L_ZERFALL, L_HALBWERT, L_ALPHA, L_REIHE, L_ABSTAND, L_DICKE];

export const KURS: KursDef = {
  beschreibung: "Strahlung mit Zählrohr und Detektor nachweisen, unterscheiden und messen.",
  leitfrage: "Woran erkennt man eine Strahlung, die man nicht sehen kann?",
  antwort: "Man erkennt sie an ihren Wirkungen: Sie ionisiert Gas und wird mit dem Zählrohr gezählt. Welche Art es ist, zeigen Absorber und Magnetfeld, welches Nuklid, zeigen Halbwertszeit und Energie. Alle Zahlen schwanken zufällig, deshalb zählt man lange und zieht die Nullrate ab.",
  kapitel: [
    {
      id: "ra-k-nachweis", titel: "Nachweisen und unterscheiden", lernziel: "Du weist Strahlung nach und unterscheidest α, β und γ.",
      frage: "Wie bemerkt man Strahlung, und welche Arten gibt es?",
      fazit: "Das Zählrohr zählt Ionisationen, Absorber und Magnet trennen α, β und γ. Offen ist, warum manche Präparate immer weniger strahlen.",
      level: [L_NULL, E_ZAEHLROHR, L_PAPIER, L_MAGNET, E_ARTEN, L_X],
    },
    {
      id: "ra-k-zerfall", titel: "Zerfall", lernziel: "Du misst und beschreibst den Zerfall eines Präparats.",
      frage: "Wie schnell verschwindet die Strahlung eines Präparats?",
      fazit: "In jeder Halbwertszeit zerfällt die Hälfte der Kerne, das Nuklid liest man aus der Nuklidkarte. Offen ist, wie viel Energie ein einzelnes Teilchen trägt.",
      level: [L_ZERFALL, E_GESETZ, L_HALBWERT, E_NUKLID],
    },
    {
      id: "ra-k-energie", titel: "Energie", lernziel: "Du misst die Energie von Kernstrahlung und deutest Spektren.",
      frage: "Wie viel Energie trägt die Strahlung?",
      fazit: "Ein Halbleiterdetektor misst die Energie. Scharfe Linien sind der Fingerabdruck eines Nuklids, ein α-Spektrum verrät so die α-Strahler einer Zerfallsreihe.",
      level: [E_DETEKTOR, L_ALPHA, L_REIHE],
    },
    {
      id: "ra-k-schutz", titel: "Abschirmen und Rechnen", lernziel: "Du beschreibst Abstand, Abschirmung und Zerfall mit Funktionen.",
      frage: "Wie lässt sich berechnen, was von der Strahlung übrig bleibt?",
      fazit: "Der Zerfall und die Schwächung von γ-Strahlung durch Blei folgen der e-Funktion. Die Formeln gelten im Mittel, der einzelne Zerfall bleibt Zufall.",
      niveau: "eA",
      level: [E_BRAGG, E_EXP, L_DICKE, E_TOCHTER, L_ABSTAND, E_ABSCHIRMEN],
    },
    {
      id: "ra-k-kern", titel: "Energien im Kern", lernziel: "Du schätzt die Energien im Atomkern mit dem Potenzialtopf ab.",
      frage: "Warum liegen die Energien im Kern so viel höher als in der Atomhülle?",
      fazit: "Nukleonen sind auf viel engerem Raum eingesperrt als Elektronen, deshalb liegen ihre Energien im MeV-Bereich. Genaue Werte liefert dieses einfache Modell nicht.",
      niveau: "eA",
      level: [E_KERN],
    },
  ],
};
