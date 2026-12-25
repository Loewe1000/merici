// Kurs „Franck-Hertz-Versuch“: eine Untersuchung zur Frage, wie viel Energie ein Atom annimmt.
//   1 Was passiert in der Röhre? (gA): Aufbau, Gegenspannung, Strom gegen Spannung, Leuchten in Neon
//   2 Warum bricht der Strom ein? (gA): Stöße und Energiestufen, Fehlersuche Gegenspannung, Deutung der Schichten, Leuchtschicht an eine Stelle bringen
//   3 Wie groß ist die Portion? (eA): Schichten und Kennlinie, zweites Maximum bei Quecksilber, Messauftrag unbekanntes Gas
//   4 Elektron oder Photon? (eA): Wellenlänge des Quecksilberlichts, Vergleich mit Photonen, Neonlicht
// Jedes Level hat Lernziel, drei Tipps und eine Musterlösung, die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";
import { GASE, START, maxima, normalisiere } from "./physik";

const hg = (extra: Record<string, number | boolean> = {}) => normalisiere({ ...START, gas: 1, T: 180, U2h: 1.5, ...extra });
const gerundet = (v: number) => Number(v.toFixed(1));

/** Spannungen der ersten fünf Maxima bei Quecksilber (180 °C, U₂ = 1,5 V), auf 0,1 V gerundet */
export const FH_MAXIMA_HG = maxima(hg()).slice(0, 5).map(gerundet);
/** Spannungen der Maxima beim unbekannten Gas (U₂ = 3 V) */
export const FH_MAXIMA_X = maxima(normalisiere({ ...START, gas: 2, U2x: 3 })).slice(0, 5).map(gerundet);
/** Wellenlänge des Lichts beim Rückfall in den Grundzustand von Quecksilber: λ = h·c / E_a */
export const FH_LAMBDA_HG = (H_PLANCK * C_LICHT) / (GASE[1]!.Ea * E_LADUNG);

/** Neon im Grundaufbau, ohne Ablesen: Elektronen-Ansicht und Gegenspannung je Level */
const NE = { gas: 0, U1: 0, U2: 6, ablesefehler: false, ablesen: 0, kurve: 0 };
const NE_FEST = ["gas", "ablesefehler", "ablesen", "innen", "kurve"];

const E_AUFBAU: ErklaerLevel = {
  art: "erklaeren",
  id: "fh-e-aufbau",
  titel: "Die Röhre: Elektronen im Gas",
  anknuepfung: "Wie viel Energie ein Atom annimmt, sieht man ihm nicht an. Man schießt mit Elektronen auf Atome und schaut, was übrig bleibt.",
  lernziel: "Du kennst die Teile der Franck-Hertz-Röhre und die Aufgabe der beiden Spannungen (gA).",
  bloecke: [
    { typ: "text", text: "Die Röhre ist mit einem Gas gefüllt. Die Kathode wird mit einer Heizspannung zum Glühen gebracht und gibt Elektronen ab." },
    { typ: "bild", bild: "franckhertz-aufbau" },
    { typ: "text", text: "Die Beschleunigungsspannung $U_{1}$ zieht die Elektronen zum Gitter. Ein Elektron gewinnt dabei Energie, höchstens $e \\cdot U_{1}$. Am echten Gerät gehen davon an der Kathode rund $3\\,\\mathsf{eV}$ verloren. Viele fliegen durch die Maschen hindurch." },
    { typ: "text", text: "Hinter dem Gitter wartet die Gegenspannung $U_{2}$. Sie bremst die Elektronen. Nur wer noch genug Energie hat, erreicht den Auffänger. Sein Strom $I_{A}$ wird gemessen." },
    { typ: "merke", text: "Die Beschleunigungsspannung $U_{1}$ gibt den Elektronen Energie, die Gegenspannung $U_{2}$ hält langsame Elektronen vom Auffänger fern. Der Auffängerstrom $I_{A}$ zählt also, wie viele Elektronen noch genug Energie haben." },
  ],
  fragen: [
    {
      frage: "Ein Elektron hat am Gitter nur wenig Energie, weniger als $e \\cdot U_{2}$. Was geschieht?",
      optionen: ["Es erreicht den Auffänger nicht.", "Es erreicht den Auffänger schneller.", "Es gibt seine Energie an die Kathode zurück."],
      richtig: 0,
      erklaerung: "Die Gegenspannung bremst auf dem Weg hinter dem Gitter. Schneller wird ein Elektron dort nicht, und zur Kathode fliegt seine Energie auch nicht zurück.",
    },
    {
      frage: "Wie muss $U_{2}$ gepolt sein, damit sie die Elektronen hinter dem Gitter bremst?",
      optionen: ["Der Pluspol liegt am Auffänger.", "Der Minuspol liegt am Auffänger.", "Der Minuspol liegt an der Heizung."],
      richtig: 1,
      erklaerung: "Elektronen sind negativ geladen. Überlege, welcher Pol sie abstößt und wo er liegen muss, damit sie hinter dem Gitter langsamer werden.",
    },
  ],
  kriterien: "Vorwissen: Energie eines Elektrons nach Durchlaufen einer Spannung.",
};

const L_GEGEN: KursLevel = {
  id: "fh-1-gegenspannung",
  titel: "Vorhersage: die Gegenspannung",
  sim: "franck-hertz",
  anknuepfung: "Du kennst die Teile. Prüfe zuerst, was die Gegenspannung mit dem Strom macht.",
  lernziel: "Du sagst voraus, wie die Gegenspannung den Auffängerstrom ändert, und prüfst es (gA).",
  aufgabe: "Die Röhre ist mit Neon gefüllt, $U_{1} = 6\\,\\mathsf{V}$. Du drehst die Gegenspannung $U_{2}$ von $0$ auf mindestens $7\\,\\mathsf{V}$. Sage zuerst voraus, was mit dem Auffängerstrom $I_{A}$ geschieht. Probiere es dann aus.",
  ablauf: {
    vermuten: "Die Röhre ist mit Neon gefüllt, $U_{1} = 6\\,\\mathsf{V}$. Du drehst die Gegenspannung $U_{2}$ von $0$ auf mindestens $7\\,\\mathsf{V}$.",
    tun: [
      { titel: "Bremsen", text: "Drehe $U_{2}$ langsam von $0$ auf mindestens $7\\,\\mathsf{V}$ und beobachte den Auffängerstrom $I_{A}$.", regler: ["U2"], bild: "fh-kennlinie" },
    ],
  },
  setup: { start: { ...NE, U1: 6, U2: 0, innen: 0, kurve: 1 }, gesperrt: [...NE_FEST, "U1"], schema: false, werkzeuge: ["kennlinie"] },
  anzeigen: ["fh-kennlinie"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Was geschieht mit dem Auffängerstrom, wenn $U_{2}$ größer wird?", optionen: ["Er wird größer.", "Er wird kleiner.", "Er bleibt gleich."], richtig: 1 },
    versuch: [{ groesse: "U2", mindest: 7, beschreibung: "Die Gegenspannung ist mindestens 7 V" }],
    begruendung: {
      frage: "Warum?",
      optionen: [
        "Die Gegenspannung bremst: Elektronen mit wenig Energie kommen nicht mehr an.",
        "Die Gegenspannung beschleunigt: Alle Elektronen kommen nun früher am Auffänger an.",
        "Die Gegenspannung hält die Elektronen in der Kathode fest, sodass weniger starten.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Überlege, wohin ein negativ geladenes Elektron zwischen Gitter und Auffänger gezogen wird. Kommt dann mehr oder weniger Strom an?",
        "$U_{2}$ liegt zwischen Gitter und Auffänger. An der Kathode, wo die Elektronen starten, ändert sich durch sie nichts.",
      ],
      erklaerung: "Die Gegenspannung liegt hinter dem Gitter, nicht an der Kathode. Überlege, in welche Richtung sie ein Elektron dort zieht.",
    },
  },
  tipps: [
    "Zwischen Gitter und Auffänger liegt $U_{2}$. In welche Richtung zieht diese Spannung die Elektronen?",
    "Ein Elektron erreicht den Auffänger nur, wenn seine Energie am Gitter größer als $e \\cdot U_{2}$ ist. Die Elektronen haben hier am Gitter nur rund $3\\,\\mathsf{eV}$.",
    "Drehe $U_{2}$ langsam von $0$ auf $8\\,\\mathsf{V}$ und beobachte, wie das Diagramm den Strom über $U_{2}$ mitschreibt.",
  ],
  fragen: { nachher: "Wozu braucht man die Gegenspannung, wenn man herausfinden will, ob Elektronen Energie verloren haben?" },
  kriterien: "Vorbereitung auf die Deutung des Stromeinbruchs.",
  musterloesung: { vorhersage: { wahl: 1, begruendung: 0 }, zustand: { U2: 8 } },
};

const L_STROM: KursLevel = {
  id: "fh-1-strom",
  titel: "Vorhersage: mehr Spannung, mehr Strom?",
  sim: "franck-hertz",
  anknuepfung: "Mit der Gegenspannung prüfst du, wie viel Energie die Elektronen noch haben. Jetzt beschleunigst du stärker.",
  lernziel: "Du entdeckst, dass der Auffängerstrom trotz wachsender Spannung einbricht (gA).",
  aufgabe: "Neon, $U_{2} = 6\\,\\mathsf{V}$. Du erhöhst $U_{1}$ langsam von $10$ auf mindestens $30\\,\\mathsf{V}$. Sage zuerst voraus, wie sich der Auffängerstrom verhält. Fahre dann die Kennlinie ab, am besten mit „Kennlinie aufnehmen“.",
  ablauf: {
    vermuten: "Neon, $U_{2} = 6\\,\\mathsf{V}$. Du erhöhst $U_{1}$ langsam von $10$ auf mindestens $30\\,\\mathsf{V}$.",
    tun: [
      { titel: "Aufnehmen", text: "Fahre die Kennlinie bis mindestens $U_{1} = 30\\,\\mathsf{V}$ ab, am besten mit „Kennlinie aufnehmen“.", regler: ["U1"], bild: "fh-kennlinie" },
    ],
  },
  setup: { start: { ...NE, U1: 10, innen: 0 }, gesperrt: [...NE_FEST, "U2"], schema: false, werkzeuge: ["kennlinie"] },
  anzeigen: ["fh-kennlinie"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie verhält sich der Strom, wenn $U_{1}$ wächst?",
      optionen: ["Er steigt immer weiter an.", "Er steigt, bricht plötzlich ein und steigt wieder.", "Er steigt bis zu einem Wert und bleibt dann gleich."],
      richtig: 1,
    },
    versuch: [{ groesse: "U1", mindest: 30, beschreibung: "Die Beschleunigungsspannung ist mindestens 30 V" }],
    begruendung: {
      frage: "Woran erkennst du das in der Kennlinie?",
      optionen: [
        "Nach dem ersten Anstieg fällt die Kurve kurz hinter $20\\,\\mathsf{V}$ steil ab und steigt danach erneut.",
        "Die Kurve ist eine Gerade: Doppelte Spannung liefert den doppelten Strom.",
        "Die Kurve wird immer flacher und bleibt ab etwa $20\\,\\mathsf{V}$ auf genau gleicher Höhe.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Vergleiche den Strom bei $20$ und bei $24\\,\\mathsf{V}$. Bei einer Geraden durch den Ursprung könnte er dort nicht kleiner werden.",
        "Schau rechts von $20\\,\\mathsf{V}$ genau hin: Die Höhe der Kurve ändert sich dort noch deutlich.",
      ],
      erklaerung: "Schau dir die Kurve ab etwa 20 V noch einmal an. Sie bleibt dort weder gerade noch flach.",
    },
  },
  tipps: [
    "Beobachte nicht nur den Punkt, sondern die ganze Kurve, die gezeichnet wird.",
    "Achte auf den Bereich zwischen $18$ und $30\\,\\mathsf{V}$.",
    "Drücke „Kennlinie aufnehmen“ und warte, bis die Spannung über $30\\,\\mathsf{V}$ steht.",
  ],
  fragen: { vorher: "Wie verhält sich der Strom bei einem gewöhnlichen Widerstand, wenn die Spannung wächst?" },
  kriterien: "Typische Fehlvorstellung: Mehr Spannung bedeute immer mehr Strom.",
  musterloesung: { vorhersage: { wahl: 1, begruendung: 0 }, zustand: { U1: 40 } },
};

const L_LEUCHTEN: KursLevel = {
  id: "fh-1-leuchten",
  titel: "Wo leuchtet das Neon?",
  sim: "franck-hertz",
  anknuepfung: "Der Strom bricht kurz hinter 20 V ein. Schau jetzt nicht auf die Kurve, sondern in die Röhre.",
  lernziel: "Du beobachtest, dass in Neon eine leuchtende Schicht entsteht und bei größerer Spannung zur Kathode wandert (gA).",
  aufgabe: "Sage zuerst voraus, wo das Neon zu leuchten beginnt. Drehe dann selbst am Regler von $15$ auf mindestens $30\\,\\mathsf{V}$ und verfolge die erste Schicht.",
  ablauf: {
    vermuten: "In der Röhre ist Neon. Du erhöhst $U_{1}$ von $15$ auf mindestens $30\\,\\mathsf{V}$.",
    tun: [
      { titel: "Verfolgen", text: "Drehe $U_{1}$ von $15$ auf mindestens $30\\,\\mathsf{V}$ und verfolge die erste leuchtende Schicht in der Röhre.", regler: ["U1"] },
    ],
  },
  setup: { start: { ...NE, U1: 15, innen: 0, kurve: 2 }, gesperrt: [...NE_FEST, "U2"], schema: false, werkzeuge: ["kennlinie"] },
  anzeigen: ["fh-kennlinie"],
  ziel: {
    typ: "vorhersage",
    vorhersage: { frage: "Wo leuchtet es zuerst?", optionen: ["kurz vor dem Gitter", "kurz hinter der Kathode", "überall im Rohr gleich"], richtig: 0 },
    versuch: [{ groesse: "U1", mindest: 30, beschreibung: "Die Beschleunigungsspannung ist mindestens 30 V" }],
    begruendung: {
      frage: "Was tut die Schicht, wenn $U_{1}$ weiter wächst?",
      optionen: ["Sie wandert zur Kathode.", "Sie wandert zum Auffänger.", "Sie bleibt liegen und wird nur heller."],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Vergleiche bei $25$ und $35\\,\\mathsf{V}$, wie weit die Schicht vom Gitter entfernt ist. Rückt sie wirklich zum Auffänger?",
        "Halte bei $25$ und bei $35\\,\\mathsf{V}$ an und vergleiche nicht nur die Helligkeit, sondern auch den Ort.",
      ],
      erklaerung: "Halte die Spannung nacheinander bei 25 V, 30 V und 35 V an und vergleiche den Ort der orangen Schicht.",
    },
  },
  tipps: [
    "Die Elektronen starten langsam und werden auf dem Weg zum Gitter schneller.",
    "Wo auf dem Weg haben sie die meiste Energie?",
    "Stelle $U_{1}$ auf $24\\,\\mathsf{V}$ und suche die orange Schicht, drehe dann auf $34\\,\\mathsf{V}$.",
  ],
  fragen: { nachher: "Was könnte in der Schicht mit den Elektronen und den Neonatomen geschehen? Notiere deine Vermutung." },
  kriterien: "Beobachtung vor der Erklärung. Die Leuchtschicht liegt dort, wo die Elektronen die Anregungsenergie erreichen.",
  musterloesung: { vorhersage: { wahl: 0, begruendung: 0 }, zustand: { U1: 35 } },
};

const E_STOSS: ErklaerLevel = {
  art: "erklaeren",
  id: "fh-e-stoss",
  titel: "Der Stoß: ganz oder gar nicht",
  anknuepfung: "Kurz vor dem Gitter leuchtet es, und gleichzeitig bricht der Strom ein. Beides hat dieselbe Ursache.",
  lernziel: "Du deutest elastische und unelastische Stöße mit der Anregungsenergie (gA).",
  bloecke: [
    { typ: "text", text: "Ein Elektron stößt auf seinem Weg viele Atome. Solange es wenig Energie hat, prallt es ab und behält sie fast ganz. Das ist ein elastischer Stoß." },
    { typ: "text", text: "Hat es mindestens die **Anregungsenergie** $E_{\\mathrm{a}}$, kann es das Atom anregen. Dabei gibt es genau die Portion $E_{\\mathrm{a}}$ ab, nicht mehr und nicht weniger. Das ist ein unelastischer Stoß." },
    { typ: "bild", bild: "franckhertz-stoss" },
    { typ: "text", text: "Warum genau diese Portion? Die Atomhülle kann nur bestimmte Energiestufen annehmen. Im **Grundzustand** liegt das Atom auf der untersten Stufe, angeregt auf einer höheren." },
    { typ: "bild", bild: "franckhertz-niveaus" },
    { typ: "text", text: "Bei Neon ist $E_{\\mathrm{a}} \\approx 19\\,\\mathsf{eV}$. Der Strom bricht erst hinter $20\\,\\mathsf{V}$ ein, weil an der Kathode rund $3\\,\\mathsf{V}$ verloren gehen." },
    { typ: "text", text: "Das angeregte Atom gibt die Energie bald als Licht ab, oft in mehreren Schritten. Bei Neon siehst du nur einen kleinen davon (orange), der Rest ist UV." },
    { typ: "merke", text: "Ein Atom nimmt von einem Elektron nur eine bestimmte Portion Energie an: die Anregungsenergie $E_{\\mathrm{a}}$. Mit weniger Energie prallt das Elektron elastisch ab. Mit mehr Energie gibt es $E_{\\mathrm{a}}$ ab und behält den Rest. $E_{\\mathrm{a}}$ ist der Abstand vom Grundzustand zu einer höheren Energiestufe der Atomhülle." },
  ],
  fragen: [
    {
      frage: "Ein Elektron hat $1{,}4 \\cdot E_{\\mathrm{a}}$ und regt ein Atom an. Wie viel Energie behält es?",
      optionen: ["$0{,}4 \\cdot E_{\\mathrm{a}}$", "gar keine Energie", "die ganzen $1{,}4 \\cdot E_{\\mathrm{a}}$"],
      richtig: 0,
      erklaerung: "Das Atom nimmt nur die Portion an. Mehr als sie kann es nicht schlucken, und weniger als sie gibt das Elektron bei einer Anregung nicht ab.",
    },
  ],
  kriterien: "Fehlvorstellung: Das Elektron verliere beim Stoß immer alle Energie oder das Atom nehme beliebig viel auf.",
};

const L_FEHLER: KursLevel = {
  id: "fh-2-fehler",
  titel: "Fehlersuche: Wo bleiben die Einbrüche?",
  sim: "franck-hertz",
  anknuepfung: "Nach einem Stoß bleibt dem Elektron wenig Energie. Ob das auffällt, hängt vom Aufbau ab.",
  lernziel: "Du erklärst, warum ohne Gegenspannung kein Stromeinbruch zu sehen ist (gA).",
  aufgabe: "Jemand hat den Versuch mit Neon aufgebaut, doch die Kennlinie zeigt nur einen stetigen Anstieg, keinen Einbruch. Nimm die Kennlinie auf, finde die Ursache und behebe sie.",
  ablauf: {
    tun: [
      { titel: "Fehler beheben", text: "Die Kennlinie zeigt nur einen Anstieg, keinen Einbruch. Nimm sie auf, finde die Ursache und behebe sie.", bild: "fh-kennlinie" },
    ],
  },
  setup: { start: { ...NE, U2: 0, innen: 1 }, gesperrt: NE_FEST, schema: false, werkzeuge: ["kennlinie"] },
  anzeigen: ["fh-kennlinie"],
  ziel: {
    typ: "fehlersuche",
    bedingungen: [{ groesse: "U2", mindest: 3, beschreibung: "Die Kennlinie kann wieder Einbrüche zeigen" }],
    ursache: {
      frage: "Woran lag es?",
      optionen: ["Die Gegenspannung war null.", "Die Beschleunigungsspannung war zu klein.", "In der Röhre waren zu wenige Neonatome."],
      richtig: 0,
      erklaerung: "Die Spannung lässt sich bis 80 V hochdrehen, und an der Füllung hast du nichts geändert. Schau dir an, welche Spannung bei null stand.",
    },
  },
  tipps: [
    "Auch mit Stößen verlieren Elektronen Energie. Wer kann trotzdem den Auffänger erreichen?",
    "Elektronen mit wenig Restenergie müssen zurückgehalten werden. Welches Bauteil kann das?",
    "Drehe die Gegenspannung $U_{2}$ auf mindestens $3\\,\\mathsf{V}$ und nimm die Kennlinie neu auf.",
  ],
  verstaendnis: {
    frage: "Warum bricht der Strom bei der richtigen Einstellung ein?",
    optionen: [
      "Nach der Anregung haben die Elektronen zu wenig Energie für die Gegenspannung.",
      "Die angeregten Atome halten die Elektronen auf ihrer Bahn fest und lassen keine durch.",
      "Beim Leuchten entsteht ein elektrisches Feld, das die Elektronen zur Kathode zurückdrängt.",
    ],
    richtig: 0,
    erklaerung: "Die Elektronen werden nicht festgehalten. Sie verlieren beim Stoß Energie und schaffen dann den Weg gegen die Gegenspannung nicht mehr.",
  },
  kriterien: "Zusammenhang Stoß, Restenergie, Gegenspannung.",
  musterloesung: { zustand: { U2: 6 }, ursache: 0 },
};

const L_MITTE: KursLevel = {
  id: "fh-2-mitte",
  titel: "Die Leuchtschicht in die Mitte holen",
  sim: "franck-hertz",
  anknuepfung: "Du weißt jetzt, wo eine Schicht entsteht: dort, wo die Portion beisammen ist. Kannst du sie an eine Stelle deiner Wahl holen?",
  lernziel: "Du berechnest aus der Deutung, bei welcher Spannung die Leuchtschicht in der Rohrmitte liegt (gA).",
  aufgabe: "Hole die erste orange Schicht etwa in die Mitte zwischen Kathode und Gitter. Überlege zuerst: Welche Spannung brauchst du dafür? Stelle sie dann ein.",
  ablauf: {
    tun: [
      { titel: "Schicht holen", text: "Überlege zuerst, welche Spannung du brauchst. Stelle $U_{1}$ so ein, dass die erste orange Schicht etwa in der Mitte zwischen Kathode und Gitter liegt.", regler: ["U1"], bild: "fh-elektronen" },
    ],
  },
  setup: { start: { ...NE, U1: 25, innen: 1 }, gesperrt: [...NE_FEST, "U2"], schema: false, werkzeuge: ["kennlinie"] },
  anzeigen: ["fh-elektronen"],
  ziel: { typ: "zustand", bedingungen: [
    { groesse: "vorGitter", mindest: 0.45, beschreibung: "Die erste Schicht liegt nicht zu nah am Gitter (sonst Spannung erhöhen)" },
    { groesse: "vorKathode", mindest: 0.45, beschreibung: "Die erste Schicht liegt nicht zu nah an der Kathode (sonst Spannung senken)" },
  ] },
  tipps: [
    "Die Spannung verteilt sich gleichmäßig über die Strecke: Auf halbem Weg hat ein Elektron die Hälfte der Energie.",
    "Die Schicht liegt dort, wo die Elektronen die Portion $E_{\\mathrm{a}}$ erreicht haben. In der Mitte soll diese Energie schon erreicht sein, am Gitter also doppelt so viel.",
    "Bis zur Mitte muss ein Elektron rund $19\\,\\mathsf{eV}$ gewonnen haben, bis zum Gitter doppelt so viel. Rund $3\\,\\mathsf{V}$ gehen außerdem an der Kathode verloren: Zähle sie einmal dazu.",
  ],
  fragen: { vorher: "Wohin wandert die Schicht, wenn du die Spannung erhöhst? Begründe mit der Energie der Elektronen." },
  kriterien: "Musterlösung $U_{1} \\approx 39\\,\\mathsf{V}$ (rund $2 \\cdot 19\\,\\mathsf{V} + 3\\,\\mathsf{V}$). Typischer Fehler: die Spannung am ersten Einbruch einfach verdoppeln.",
  musterloesung: { zustand: { U1: 39.3 } },
};

const E_SCHICHTEN: ErklaerLevel = {
  art: "erklaeren",
  id: "fh-e-schichten",
  titel: "Mehrere Schichten, mehrere Einbrüche",
  anknuepfung: "Nach einem Stoß ist das Elektron langsam. Doch bis zum Gitter wird es weiter beschleunigt.",
  lernziel: "Du erklärst, warum bei großer Spannung mehrere Leuchtschichten entstehen (gA).",
  bloecke: [
    { typ: "text", text: "Nach dem ersten Stoß beschleunigt das Feld das Elektron wieder. Reicht die Spannung, sammelt es die Portion $E_{\\mathrm{a}}$ ein zweites Mal und regt ein zweites Atom an." },
    { typ: "bild", bild: "franckhertz-schichten" },
    { typ: "text", text: "Jede Schicht steht für einen Stoß mehr. Die Schichten liegen in gleichen Abständen, weil die Energie gleichmäßig mit dem Weg wächst." },
    { typ: "text", text: "Liegt gerade eine Schicht am Gitter, haben die Elektronen dort kaum noch Energie. Sie schaffen den Weg gegen die Gegenspannung nicht, der Strom bricht ein." },
    { typ: "merke", text: "Bei Neon leuchtet das Gas dort, wo Elektronen die Anregungsenergie erreicht haben. Ein zweiter, dritter Stoß erzeugt weitere Schichten. Bei jeder neuen Schicht am Gitter bricht der Auffängerstrom ein: Die Elektronen haben dort gerade ihre Energie abgegeben und schaffen den Weg gegen die Gegenspannung nicht mehr." },
  ],
  fragen: [
    {
      frage: "Neon, $U_{1} = 45\\,\\mathsf{V}$, für eine Anregung braucht ein Elektron rund $19\\,\\mathsf{eV}$. Wo etwa leuchtet es? Verluste an der Kathode lässt du weg.",
      optionen: ["kurz hinter der Kathode und genau in der Mitte", "nach knapp der Hälfte und kurz vor dem Gitter", "in der Mitte und direkt hinter dem Auffänger"],
      richtig: 1,
      erklaerung: "Die Energie wächst gleichmäßig mit dem Weg. Rechne aus, bei welchem Anteil der 45 V die erste und die zweite Portion beisammen sind.",
    },
  ],
  kriterien: "Zusammenfassung des grundlegenden Niveaus.",
};

const E_KENNLINIE: ErklaerLevel = {
  art: "erklaeren",
  id: "fh-e-kennlinie",
  titel: "Kennlinie und Leuchten: ein Bild",
  anknuepfung: "Schicht und Einbruch gehören zusammen. In welchem Abstand folgen die Einbrüche aufeinander?",
  lernziel: "Du verbindest Leuchtschichten und Kennlinie und deutest den Abstand der Maxima (eA).",
  bloecke: [
    { typ: "text", text: "Schiebe den Regler: Immer wenn am Gitter eine neue Schicht erscheint, fällt die Kurve von einem Maximum ab." },
    { typ: "bild", bild: "franckhertz-kennlinie" },
    { typ: "text", text: "Zwei Maxima liegen genau um die Spannung auseinander, die für eine weitere Portion nötig ist. Aus dem Abstand $\\Delta U$ folgt die Anregungsenergie." },
    { typ: "formel", tex: "E_{\\mathrm{a}} = e \\cdot \\Delta U", text: "$\\Delta U$: Abstand benachbarter Maxima in V. Die Energie in $\\mathsf{eV}$ hat denselben Zahlenwert." },
    { typ: "text", text: "Die Minima sind nicht null, weil nicht alle Elektronen gleich weit vor dem Gitter stoßen: Einige haben dahinter noch genug Energie. Die Maxima steigen, weil bei größerer Spannung mehr Elektronen die Kathode verlassen." },
    { typ: "text", text: "Die Stelle des ersten Maximums allein taugt nicht. Elektronen starten schon mit etwas Energie, und an der Kathode wirkt eine Kontaktspannung von einigen Volt. Beides verschiebt die ganze Kurve, der Abstand bleibt." },
    { typ: "merke", text: "Die Maxima der Franck-Hertz-Kennlinie liegen im gleichen Abstand $\\Delta U$. Er liefert die Anregungsenergie $E_{\\mathrm{a}} = e \\cdot \\Delta U$. Eine Verschiebung der ganzen Kurve fällt beim Abstand heraus." },
  ],
  fragen: [
    {
      frage: "Die Kontaktspannung verschiebt alle Maxima um $1\\,\\mathsf{V}$ nach rechts. Was geschieht mit $\\Delta U$?",
      optionen: ["$\\Delta U$ bleibt gleich.", "$\\Delta U$ wird $1\\,\\mathsf{V}$ größer.", "$\\Delta U$ wird $1\\,\\mathsf{V}$ kleiner."],
      richtig: 0,
      erklaerung: "Ein Abstand ist eine Differenz zweier Werte. Eine Verschiebung beider Werte um denselben Betrag ändert sie nicht.",
    },
    {
      frage: "Warum fällt der Strom in den Minima nicht auf null?",
      optionen: ["Manche Elektronen kommen ohne passenden Stoß durch.", "Die Gegenspannung wird in den Minima abgeschaltet.", "Die angeregten Atome senden selbst Elektronen aus."],
      richtig: 0,
      erklaerung: "An den Spannungen ändert sich in den Minima nichts, und angeregte Atome geben Licht ab. Überlege, ob wirklich jedes Elektron gleich viel Energie abgibt.",
    },
  ],
  kriterien: "eA: Zusammenhang zwischen Leuchterscheinungen und Kennlinie.",
};

/** Bestehendes Level (Id und Bedeutung bleiben): zweites Maximum bei Quecksilber */
const L_MAXIMUM: KursLevel = {
  id: "fh-2-maximum",
  titel: "Auf das zweite Maximum stellen",
  sim: "franck-hertz",
  anknuepfung: "Der Abstand der Maxima gehört zum Gas. Jetzt kommt Quecksilber in die Röhre: Bei Zimmertemperatur ist es flüssig.",
  lernziel: "Du findest ein Maximum der Kennlinie bei Quecksilber (eA).",
  aufgabe: "Ein Ofen verdampft das Quecksilber. Nimm die Kennlinie bei $140\\,°\\mathsf{C}$ auf, dann bei $190\\,°\\mathsf{C}$. Die erste Kurve bleibt blass stehen: Vergleiche. Stelle danach bei mindestens $170\\,°\\mathsf{C}$ die Spannung $U_{1}$ auf das zweite Maximum.",
  ablauf: {
    tun: [
      { titel: "Kurve 1", text: "Stelle den Ofen auf $140\\,°\\mathsf{C}$ und drücke „Kennlinie aufnehmen“.", regler: ["T", "U1h"], bild: "fh-kennlinie" },
      { titel: "Kurve 2", text: "Stelle den Ofen auf $190\\,°\\mathsf{C}$ und nimm die Kennlinie neu auf. Vergleiche mit der blassen ersten Kurve.", regler: ["T", "U1h"], bild: "fh-kennlinie" },
      { titel: "Maximum", text: "Lass den Ofen bei mindestens $170\\,°\\mathsf{C}$. Stelle $U_{1}$ auf das zweite Maximum der Kennlinie.", regler: ["U1h", "T"], bild: "fh-kennlinie" },
    ],
  },
  setup: { start: { gas: 1, U1h: 0, U2h: 1.5, T: 140, ablesefehler: false, innen: 1, kurve: 3 }, gesperrt: ["gas", "U2h", "ablesefehler", "innen", "kurve"], schema: false, werkzeuge: ["kennlinie"] },
  anzeigen: ["fh-kennlinie"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "T", mindest: 170, beschreibung: "Der Ofen hat mindestens 170 °C" },
      { groesse: "abZweitem", mindest: 0, beschreibung: "Du bist nicht vor dem zweiten Maximum (sonst Spannung erhöhen)" },
      { groesse: "bisZweitem", mindest: 0, beschreibung: "Du bist nicht hinter dem zweiten Maximum (sonst Spannung senken)" },
    ],
  },
  tipps: [
    "Stelle den Ofen auf $180\\,°\\mathsf{C}$. Der Strom steigt, fällt wieder und steigt dann erneut. Jede Spitze der Kurve ist ein Maximum. Zähle sie von links.",
    "Das zweite Maximum kommt nach dem ersten Tal. Nimm zuerst die Kurve auf, dann siehst du, wo es liegt.",
    "Nimm die Kennlinie auf, lies an der Achse ungefähr die Spannung der zweiten Spitze ab und stelle $U_{1}$ mit den Tasten „+“ und „−“ fein nach.",
  ],
  fragen: { vorher: "Was passiert mit dem Auffängerstrom, wenn die Elektronen genug Energie für den ersten Stoß mit einem Atom haben?", nachher: "Warum fällt der Strom nach einem Maximum wieder ab?" },
  verstaendnis: {
    frage: "Warum sind die Einbrüche beim heißen Ofen viel deutlicher?",
    optionen: [
      "Im Rohr ist mehr Dampf: Fast jedes Elektron trifft rechtzeitig ein Atom.",
      "Die heißen Atome brauchen zur Anregung deutlich weniger Energie als kalte.",
      "Die Wärme des Ofens beschleunigt die Elektronen zusätzlich zur Spannung.",
    ],
    richtig: 0,
    erklaerung: "Die Maxima bleiben fast an derselben Stelle. Weder die Anregungsenergie noch die Energie der Elektronen ändert sich also merklich.",
  },
  kriterien: `Zusammenhang zwischen Maxima, Dampfdichte und Energieabgabe in Portionen. Musterlösung $U_{1} \\approx ${String(FH_MAXIMA_HG[1]).replace(".", "{,}")}\\,\\mathsf{V}$ bei $180\\,°\\mathsf{C}$.`,
  musterloesung: { zustand: { U1h: FH_MAXIMA_HG[1]!, T: 180 } },
};

const L_GASX: KursLevel = {
  id: "fh-3-gasx",
  titel: "Welches Gas ist in der Röhre?",
  sim: "franck-hertz",
  messauftrag: true,
  anknuepfung: "Aus dem Abstand der Maxima folgt die Anregungsenergie. Damit kannst du ein unbekanntes Gas untersuchen.",
  lernziel: "Du planst eine Messung und bestimmst die Anregungsenergie eines unbekannten Gases (eA).",
  aufgabe: "Die Röhre enthält ein unbekanntes Edelgas. Bestimme seine Anregungsenergie $E_{\\mathrm{a}}$ in $\\mathsf{eV}$. Fahre $U_{1}$ langsam hoch, die Kurve zeichnet sich mit. Miss an mindestens vier Spitzen: Nummer zählen, Voltmeter ablesen.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Fahre $U_{1}$ langsam hoch. Miss an mindestens vier Spitzen. Übernimm jeweils und trag Nummer und Spannung ein. $U_{1}$ liest du im Reiter „Messgeräte“ ab.", regler: ["U1x", "U2x"], bild: "fh-kennlinie" },
    ],
    auswerten: "Bestimme aus der Auswertung die Anregungsenergie $E_{\\mathrm{a}}$ des Gases in $\\mathsf{eV}$.",
  },
  setup: { start: { gas: 2, U1x: 0, U2x: 3, ablesen: 1, ablesefehler: false, innen: 0 }, gesperrt: ["gas", "ablesefehler", "ablesen", "innen", "kurve"], schema: false, werkzeuge: ["kennlinie", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["Ea"], ergebnisVerbergen: true },
  anzeigen: ["fh-geraete", "fh-kennlinie"],
  messplan: [
    { frage: "Was veränderst du von Messung zu Messung?", optionen: ["die Beschleunigungsspannung $U_{1}$", "die Gegenspannung $U_{2}$", "beide Spannungen zugleich"], richtig: 0, erklaerung: "Die Kennlinie zeigt den Strom über $U_{1}$. Änderst du dabei auch $U_{2}$, gehören die Werte nicht mehr zu einer Kurve." },
    { frage: "Was hältst du dabei fest?", optionen: ["die Gegenspannung und die Füllung", "den Auffängerstrom im Maximum", "die Zahl der Leuchtschichten"], richtig: 0, erklaerung: "Festhalten kannst du nur, was du selbst einstellst. Strom und Schichten folgen aus deiner Spannung." },
    { frage: "Was trägst du gegeneinander auf?", optionen: ["$U_{1}$ am Maximum über der Nummer $n$", "den Strom im Maximum über der Nummer $n$", "den Strom im Maximum über der Gegenspannung"], richtig: 0, erklaerung: "Gesucht ist der Abstand der Maxima auf der Spannungsachse. Die Höhe der Maxima sagt darüber nichts." },
  ],
  ziel: { typ: "ergebnis", groesse: "E_a", wert: GASE[2]!.Ea * E_LADUNG, relTol: 0.05, einheit: "J", anzeige: { einheit: "eV", faktor: 1 / E_LADUNG }, auswertung: "Ea", mindest: 4 },
  tipps: [
    "Eine Spitze ist eine Stelle, vor und hinter der der Strom kleiner ist. Es gibt mehrere, nicht nur die höchste ganz rechts.",
    "Die Steigung der Geraden $U_{1}$ über $n$ ist der Abstand $\\Delta U$ der Maxima. Liegt ein Punkt neben der Geraden, prüfe Nummer und Spitze, lösche die Zeile und miss neu.",
    "Die Anregungsenergie ist $E_{\\mathrm{a}} = e \\cdot \\Delta U$. In $\\mathsf{eV}$ ist das der Zahlenwert von $\\Delta U$ in V, bei $\\Delta U = 7{,}5\\,\\mathsf{V}$ also $7{,}5\\,\\mathsf{eV}$.",
  ],
  fragen: { nachher: "Vergleiche die Lage des ersten Maximums mit deinem $\\Delta U$. Vergleiche dein Ergebnis außerdem mit diesen Werten: Krypton $10{,}0\\,\\mathsf{eV}$, Argon $11{,}6\\,\\mathsf{eV}$, Xenon $8{,}4\\,\\mathsf{eV}$. Welches Gas war es vermutlich?" },
  verstaendnis: {
    frage: "Was begrenzt die Genauigkeit deines Werts am stärksten?",
    optionen: ["das Treffen der Spitzen und das Ablesen am Zeiger", "die Zahl der Stellen im Taschenrechner", "die Reihenfolge der einzelnen Messungen"],
    richtig: 0,
    erklaerung: "Die Spitze triffst du nur ungefähr, und am Voltmeter liest du nur auf etwa einen halben Teilstrich ab. Mehr Rechnerstellen und eine andere Reihenfolge ändern daran nichts.",
  },
  kriterien: "Messauftrag: $E_{\\mathrm{a}} = 11{,}6\\,\\mathsf{eV}$ (wie Argon) auf 5 %. Typische Fehler: Stelle des ersten Maximums statt Abstand verwendet; Gegenspannung während der Reihe verändert.",
  musterloesung: { messreihe: FH_MAXIMA_X.slice(0, 4).map((u) => ({ U1x: u, U2x: 3 })) },
};

/** Bestehendes Level (Id und Bedeutung bleiben): Wellenlänge des Quecksilberlichts */
const L_WELLENLAENGE: KursLevel = {
  id: "fh-6-wellenlaenge",
  titel: "Die Wellenlänge des Quecksilberlichts bestimmen",
  sim: "franck-hertz",
  anknuepfung: "Angeregte Atome geben die Portion als Licht ab, als Photon mit der Energie $E = \\frac{h \\cdot c}{\\lambda}$. Welche Wellenlänge hat es bei Quecksilber?",
  lernziel: "Du bestimmst die Wellenlänge des Quecksilberlichts aus dem Abstand der Maxima (eA).",
  aufgabe: "Quecksilber bei $180\\,°\\mathsf{C}$: Miss mindestens vier Maxima und berechne die Wellenlänge $\\lambda$ beim Rückfall in den Grundzustand. $h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{Js}$, $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$, $1\\,\\mathsf{eV} = 1{,}60 \\cdot 10^{-19}\\,\\mathsf{J}$.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Stelle $U_{1}$ auf mindestens vier Maxima und übernimm jedes Mal den Messwert. „Kennlinie aufnehmen“ zeigt dir, wo sie liegen.", regler: ["U1h"], bild: "fh-kennlinie" },
    ],
    auswerten: "Berechne $\\lambda$ beim Rückfall in den Grundzustand in $\\mathsf{nm}$. $h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{Js}$, $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$, $1\\,\\mathsf{eV} = 1{,}60 \\cdot 10^{-19}\\,\\mathsf{J}$.",
  },
  setup: { start: { gas: 1, U1h: 0, U2h: 1.5, T: 180, ablesefehler: false, innen: 1, kurve: 3 }, gesperrt: ["gas", "U2h", "T", "ablesefehler", "innen", "kurve"], schema: false, werkzeuge: ["kennlinie", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["lambda"], ergebnisVerbergen: true },
  anzeigen: ["fh-kennlinie"],
  ziel: { typ: "ergebnis", groesse: "λ", wert: FH_LAMBDA_HG, relTol: 0.05, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "lambda", mindest: 4 },
  tipps: [
    "Lass die Kennlinie aufnehmen oder fahre $U_{1}$ selbst durch. Stelle $U_{1}$ auf die Spitzen und übernimm jedes Mal den Messwert.",
    "Trägst du $U_{1}$ gegen die Nummer $n$ des Maximums auf, liegen die Punkte auf einer Geraden. Die Steigung ist der Abstand $\\Delta U$ der Maxima.",
    "Rechne $E_{\\mathrm{a}} = e \\cdot \\Delta U$ in J um, bei $2{,}0\\,\\mathsf{eV}$ wären es $3{,}2 \\cdot 10^{-19}\\,\\mathsf{J}$. Dann ist $\\lambda = \\frac{h \\cdot c}{E_{\\mathrm{a}}}$, und $1\\,\\mathsf{nm} = 10^{-9}\\,\\mathsf{m}$.",
  ],
  fragen: { vorher: "Du erwartest, dass die Maxima gleich weit auseinander liegen. Warum?" },
  verstaendnis: {
    frage: "Dein Licht ist für das Auge unsichtbar. Wie könntest du es trotzdem nachweisen?",
    optionen: ["mit einem Leuchtschirm hinter einem Fenster aus Quarzglas", "mit dem bloßen Auge in einem völlig abgedunkelten Raum", "mit einer starken Lupe direkt vor dem Glas der Röhre"],
    richtig: 0,
    erklaerung: "Das Auge sieht UV auch im Dunkeln und mit Lupe nicht. Du brauchst etwas, das UV in sichtbares Licht umwandelt, und ein Fenster, das UV durchlässt.",
  },
  kriterien: "Ergebnis innerhalb von 5 % von $\\lambda = 253\\,\\mathsf{nm}$ (Ultraviolett). Anregungsenergie $E_{\\mathrm{a}} = 4{,}9\\,\\mathsf{eV}$.",
  musterloesung: { messreihe: FH_MAXIMA_HG.map((u) => ({ U1h: u })) },
};

const E_PHOTON: ErklaerLevel = {
  art: "erklaeren",
  id: "fh-e-photon",
  titel: "Anregen mit Licht statt mit Elektronen",
  anknuepfung: "Quecksilber sendet Licht mit etwa 254 nm aus. Kann man die Atome auch mit Licht anregen?",
  lernziel: "Du nennst Unterschiede zwischen der Anregung durch Elektronen und durch Photonen (eA).",
  bloecke: [
    { typ: "text", text: "Ein Photon ist eine Lichtportion. Seine Energie hängt von der Wellenlänge ab, und es kann sie nur als Ganzes abgeben." },
    { typ: "formel", tex: "E = \\frac{h \\cdot c}{\\lambda}, \\qquad \\lambda = \\frac{h \\cdot c}{E_{\\mathrm{a}}}", text: "$h$: plancksches Wirkungsquantum, $c$: Lichtgeschwindigkeit, $\\lambda$: Wellenlänge. Beispiel: Zu $E_{\\mathrm{a}} = 3{,}0\\,\\mathsf{eV} = 4{,}8 \\cdot 10^{-19}\\,\\mathsf{J}$ gehört $\\lambda \\approx 414\\,\\mathsf{nm}$." },
    { typ: "bild", bild: "franckhertz-photon" },
    { typ: "text", text: "Ein Photon regt nur an, wenn seine Energie genau zur Stufe des Atoms passt. Dann wird es vollständig aufgenommen. Sonst geht es durch das Gas hindurch." },
    { typ: "text", text: "Ein Elektron braucht nur mindestens $E_{\\mathrm{a}}$. Es gibt die Portion ab und behält den Rest als Bewegungsenergie." },
    { typ: "merke", text: "Ein Photon regt ein Atom nur an, wenn seine Energie genau passt, und verschwindet dabei. Ein Elektron braucht nur mindestens die Anregungsenergie: Es gibt genau diese Portion ab und fliegt mit dem Rest weiter." },
  ],
  fragen: [
    {
      frage: "Quecksilber wird mit Photonen von $6\\,\\mathsf{eV}$ bestrahlt. Die Anregungsstufe liegt bei $4{,}9\\,\\mathsf{eV}$. Was passiert?",
      optionen: ["Die Atome nehmen diese Photonen nicht auf.", "Die Atome nehmen 4,9 eV und lassen den Rest übrig.", "Die Atome nehmen die ganzen 6 eV auf."],
      richtig: 0,
      erklaerung: "Ein Photon lässt sich nicht aufteilen. Ein Rest bleibt nur bei einem Elektron übrig.",
    },
    {
      frage: "Und ein Elektron mit $6\\,\\mathsf{eV}$?",
      optionen: ["Es regt an und behält rund 1,1 eV.", "Es geht unbeeinflusst durch das Gas.", "Es überträgt die ganzen 6 eV auf das Atom."],
      richtig: 0,
      erklaerung: "Elektronen dürfen mehr Energie mitbringen als die Portion. Sie geben aber nicht mehr als die Portion ab.",
    },
  ],
  kriterien: "eA: Unterschiede Anregung mit Photonen und Elektronen. Resonanzabsorption.",
};

const E_NEONLICHT: ErklaerLevel = {
  art: "erklaeren",
  id: "fh-e-neonlicht",
  titel: "Warum leuchtet Neon orange?",
  anknuepfung: "Neon braucht etwa 18,7 eV. Ein Photon mit dieser Energie wäre aber ultraviolett, und du siehst Orange.",
  lernziel: "Du erklärst, warum das Neonlicht nicht die Anregungsenergie trägt (eA).",
  bloecke: [
    { typ: "text", text: "Ein angeregtes Atom muss nicht in einem Schritt zurückfallen. Neon geht über eine Zwischenstufe." },
    { typ: "bild", bild: "franckhertz-neonlicht" },
    { typ: "text", text: "Der erste Schritt ist klein, etwa $2\\,\\mathsf{eV}$. Das ergibt oranges Licht mit rund $620\\,\\mathsf{nm}$. Der zweite, große Schritt liefert UV, das du nicht siehst." },
    { typ: "merke", text: "Die Farbe des Gases gehört zu einem Übergang zwischen zwei angeregten Stufen. Sie ist nicht die Anregungsenergie aus der Kennlinie." },
  ],
  fragen: [
    {
      frage: "Aus dem orangen Licht von Neon rechnet jemand $E_{\\mathrm{a}} = \\frac{h \\cdot c}{\\lambda} \\approx 2\\,\\mathsf{eV}$ aus. Was stimmt nicht?",
      optionen: [
        "Das Licht stammt von einem Übergang zwischen angeregten Stufen.",
        "Die Formel gilt nur für Elektronen, nicht für Photonen.",
        "Neon sendet gar kein Licht aus, man sieht das Glas glühen.",
      ],
      richtig: 0,
      erklaerung: "Die Formel gilt für jedes Photon. Sie liefert hier aber den Abstand der zwei Stufen, zwischen denen das Atom springt, nicht den vom Grundzustand.",
    },
  ],
  kriterien: "Fehlvorstellung: Die Farbe eines Gases zeige direkt die Anregungsenergie aus dem Grundzustand.",
};

export const KURS: KursDef = {
  beschreibung: "Du untersuchst mit Elektronen, wie viel Energie ein Atom annimmt, und bestimmst die Anregungsenergie eines unbekannten Gases.",
  leitfrage: "Wie viel Energie nimmt ein Atom an?",
  antwort: "Nicht beliebig viel: Die Atomhülle hat nur bestimmte Energiestufen, deshalb nimmt ein Atom Energie nur in festen Portionen an. Ein Elektron mit weniger Energie prallt ab und behält sie. Mit mindestens der Anregungsenergie gibt es genau die Portion ab und behält den Rest. Bei Neon sind das knapp $19\\,\\mathsf{eV}$, zu sehen am Stromeinbruch und an der orangen Leuchtschicht.",
  kapitel: [
    {
      id: "fh-k-aufbau", titel: "Was passiert in der Röhre?", lernziel: "Du kennst den Aufbau und beobachtest Strom und Leuchten in Neon.",
      frage: "Was geschieht mit Strom und Gas, wenn man die Elektronen stärker beschleunigt?",
      fazit: "Der Strom bricht trotz wachsender Spannung ein, und kurz vor dem Gitter leuchtet eine Schicht. Warum beides zugleich?",
      level: [E_AUFBAU, L_GEGEN, L_STROM, L_LEUCHTEN],
    },
    {
      id: "fh-k-stoss", titel: "Warum bricht der Strom ein?", lernziel: "Du deutest Einbrüche und Schichten mit Stößen zwischen Elektronen und Atomen.",
      frage: "Was geben die Elektronen an die Atome ab?",
      fazit: "Die Elektronen geben an die Atome nur eine bestimmte Portion ab, bei Neon knapp $19\\,\\mathsf{eV}$. Wie genau lässt sich diese Portion messen?",
      level: [E_STOSS, L_FEHLER, E_SCHICHTEN, L_MITTE],
    },
    {
      id: "fh-k-portion", titel: "Wie groß ist die Portion?", lernziel: "Du bestimmst die Anregungsenergie aus dem Abstand der Maxima.",
      frage: "Wie liest du die Anregungsenergie aus der Kennlinie ab?",
      fazit: "Der Abstand der Maxima liefert die Anregungsenergie $E_{\\mathrm{a}} = e \\cdot \\Delta U$, auch wenn die ganze Kurve verschoben ist. Was wird aus der Portion?",
      niveau: "eA",
      level: [E_KENNLINIE, L_MAXIMUM, L_GASX],
    },
    {
      id: "fh-k-licht", titel: "Elektron oder Photon?", lernziel: "Du vergleichst die Anregung durch Elektronen und durch Photonen.",
      frage: "Was wird aus der Energie, und geht es auch mit Licht?",
      fazit: "Atome geben die Portion als Licht zurück. Licht regt nur bei genau passender Energie an, Elektronen ab der Anregungsenergie.",
      niveau: "eA",
      level: [L_WELLENLAENGE, E_PHOTON, E_NEONLICHT],
    },
  ],
};

/** Alle Versuchs-Level der Simulation (auch für die Simulationsseite); das zweite Maximum steht vorn */
export const FH_LEVEL: KursLevel[] = [L_MAXIMUM, L_WELLENLAENGE, L_GEGEN, L_STROM, L_LEUCHTEN, L_FEHLER, L_MITTE, L_GASX];
