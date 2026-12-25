// Kurs „Schwingungen und Resonanz“: Federpendel am Stativ mit Bewegungssensor und Stoppuhr, Fadenpendel und Federpendel mit Erreger.
// Reihenfolge: Schwingung beschreiben, Periodendauer untersuchen (Amplitude, Masse, Federkonstante), Resonanz; erhöhtes Niveau: Kraftgesetz,
// Dämpfung und Resonanzkurve. Der Selbsttest prüft jedes Level gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { normalisiere, periode } from "./physik";

/** gestoppte Zeit für n Schwingungen bei fehlerfreiem Stoppen (s) */
const stoppzeit = (feder: number, m: number, n = 10) => Number((n * periode(normalisiere({ versuch: 0, feder, m }))).toFixed(2));
export const PENDEL_T_STOPPUHR = periode(normalisiere({ versuch: 0, feder: 1, m: 0.3 }));
const LAENGEN = [0.2, 0.4, 0.6, 0.8, 1];
const fadenzeit = (l: number) => Number((10 * periode(normalisiere({ versuch: 1, l }))).toFixed(2));
/** Zeitpunkte kurz nach den ersten fünf Gipfeln (Pendel B, 200 g) */
const GIPFEL_ZEITEN = [0.3, 0.9, 1.6, 2.2, 2.8].map((t) => ({ t }));
const MASSEN = [0.1, 0.2, 0.3, 0.4, 0.5];

const FEST_SENSOR = ["versuch", "feder", "m", "daempfer", "sensor", "kraft", "energie", "verdeckt", "gipfel"];
const FEST_UHR = ["versuch", "daempfer", "sensor", "kraft", "energie", "verdeckt", "gipfel"];

export const PENDEL_LEVEL: KursLevel[] = [
  {
    id: "pendel-1-ablesen",
    anknuepfung: "Eine Brücke kann schwingen. Bevor du herausfindest, warum, brauchst du ein kleines Modell davon: ein Massestück an einer Feder.",
    titel: "Eine Schwingung beschreiben",
    sim: "pendel",
    aufgabe: "Unter dem Massestück misst ein Sensor die Auslenkung $y$ aus der Ruhelage. Stelle den Anstoß so ein, dass zwischen dem obersten und dem untersten Punkt genau $10\\,\\mathsf{cm}$ liegen. Lies im Diagramm ab.",
    ablauf: {
      tun: [{ titel: "Einstellen", text: "Stelle den Anstoß so ein, dass zwischen oberstem und unterstem Punkt der Kurve genau $10\\,\\mathsf{cm}$ liegen.", regler: ["A"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 0, feder: 2, m: 0.2, A: 0.02, sensor: 1, verdeckt: 1 }, gesperrt: FEST_SENSOR, schema: false, werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: { typ: "zustand", bedingungen: [{ groesse: "A", wert: 0.05, tol: 0.0024, beschreibung: "Zwischen oberstem und unterstem Punkt liegen 10 cm" }] },
    tipps: [
      "Schau auf die höchsten und die tiefsten Punkte der Kurve. Wie weit liegen sie von der Nulllinie entfernt?",
      "Die Kurve geht gleich weit nach oben wie nach unten. Der Abstand vom höchsten zum tiefsten Punkt ist also doppelt so groß wie der Ausschlag nach oben.",
      "$10\\,\\mathsf{cm}$ von ganz unten bis ganz oben heißen: Die Kurve muss oben bei der Hälfte davon umkehren. Stelle den Anstoß so ein und prüfe die Höhe im Diagramm.",
    ],
    lernziel: "Du unterscheidest die Amplitude vom Abstand zwischen oberstem und unterstem Punkt und liest sie im Diagramm ab.",
    verstaendnis: {
      frage: "Die Amplitude $\\hat{y}$ ist die größte Auslenkung aus der Ruhelage. Wie weit ist der oberste vom untersten Punkt entfernt?",
      optionen: ["Genau $\\hat{y}$", "Genau $2 \\cdot \\hat{y}$", "Genau $4 \\cdot \\hat{y}$"],
      richtig: 1,
      erklaerung: "Die Auslenkung reicht von $+\\hat{y}$ bis $-\\hat{y}$. Dazwischen liegt zweimal die Amplitude. Viermal die Amplitude ist der ganze Weg in einer Schwingung, hin und zurück.",
    },
    musterloesung: { zustand: { A: 0.05 } },
  },
  {
    id: "pendel-3-amplitude",
    anknuepfung: "Du kannst die Schwingung beschreiben. Eine Schwingung dauert eine bestimmte Zeit, die Periodendauer $T$. Was ändert sie?",
    titel: "Vorhersage: doppelter Anstoß",
    sim: "pendel",
    aufgabe: "Das Massestück schwingt mit $2\\,\\mathsf{cm}$ Amplitude. Du stößt es doppelt so stark an. Sage vorher, was mit der Periodendauer passiert. Probiere es dann aus und begründe.",
    ablauf: {
      vermuten: "Das Massestück schwingt mit $2\\,\\mathsf{cm}$ Amplitude. Gleich stößt du es doppelt so stark an.",
      tun: [{ titel: "Anstoßen", text: "Stelle den Anstoß auf $4\\,\\mathsf{cm}$. Vergleiche die neue Kurve mit der gestrichelten alten.", regler: ["A"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 0, feder: 2, m: 0.2, A: 0.02, sensor: 1 }, gesperrt: FEST_SENSOR, schema: false, werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert mit $T$, wenn die Amplitude doppelt so groß ist?",
        optionen: ["$T$ wird etwa doppelt so groß", "$T$ bleibt etwa gleich", "$T$ wird etwa halb so groß"],
        richtig: 1,
      },
      versuch: [{ groesse: "A", wert: 0.04, tol: 0.0026, beschreibung: "Die Amplitude ist auf $4\\,\\mathsf{cm}$ gestellt" }],
      begruendung: {
        frage: "Wie erklärst du, was du im Diagramm siehst?",
        optionen: [
          "Der Weg ist doppelt so lang, aber die Feder zieht auch doppelt so stark. Das Stück ist schneller unterwegs.",
          "Der Weg ist doppelt so lang, und das Stück bleibt gleich schnell. Deshalb braucht es doppelt so lange.",
          "Ein größerer Anstoß macht die Feder härter. Deshalb schwingt das Stück in kürzerer Zeit hin und her.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Vergleiche die Steilheit beider Kurven beim Durchgang durch null. Ist das Stück wirklich gleich schnell?",
          "Die Feder bleibt dieselbe, ihre Härte ändert sich nicht. Vergleiche die Abstände der Gipfel in beiden Kurven.",
        ],
        erklaerung: "Weiter auszulenken heißt auch stärker zurückzuziehen. Vergleiche die Gipfel der gestrichelten und der neuen Kurve.",
      },
    },
    tipps: [
      "Schiebe den Anstoß auf $4\\,\\mathsf{cm}$. Die gestrichelte Kurve zeigt die alte Schwingung.",
      "Vergleiche, zu welchen Zeiten beide Kurven ihre höchsten Punkte haben.",
      "Halte mit „Pause“ an und lies die Zeit zwischen zwei Gipfeln ab, einmal für die alte und einmal für die neue Kurve.",
    ],
    lernziel: "Du weißt, dass die Periodendauer des Federpendels nicht von der Amplitude abhängt.",
    musterloesung: { zustand: { A: 0.04 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "pendel-4-stoppuhr",
    anknuepfung: "Ein Diagramm liefert nicht jeder Versuch. Oft misst man im Labor von Hand mit der Stoppuhr. Wie genau kann das sein?",
    titel: "Periodendauer mit der Stoppuhr",
    sim: "pendel",
    aufgabe: "Bestimme $T$. Drücke „Start“, wenn das Stück nach oben an der roten Marke „Mitte“ vorbeigeht, zähle mit und drücke „Stopp“. Übernimm den Wert. Miss mit $5$, $10$ und $20$ Schwingungen.",
    ablauf: {
      tun: [{ titel: "Stoppen", text: "Stoppe $5$, $10$ und $20$ Schwingungen. Drücke „Start“ und „Stopp“, wenn das Stück nach oben an der Marke „Mitte“ vorbeigeht. Übernimm jeden Wert.", regler: ["perioden"] }],
      auswerten: "Bestimme aus deinen Messungen die Periodendauer $T$. Gib sie in $\\mathsf{s}$ ein.",
    },
    setup: { start: { versuch: 0, feder: 1, m: 0.3, A: 0.04, sensor: 0, perioden: 1 }, gesperrt: [...FEST_UHR, "feder", "m", "A"], ansicht: "nah", schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["t-n"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["pd-uhr"],
    ziel: { typ: "ergebnis", groesse: "T", wert: PENDEL_T_STOPPUHR, relTol: 0.03, einheit: "s", auswertung: "t-n", mindest: 3 },
    tipps: [
      "Wähle vor jeder Messung aus, wie viele Schwingungen du stoppst. Eine Schwingung ist einmal hin und zurück, also von der Mitte nach oben, nach unten und wieder zur Mitte nach oben.",
      "Beim Start zählst du „null“, bei jedem weiteren Durchgang nach oben eins mehr. Die Zeit für eine Schwingung ist $T = \\frac{t}{N}$.",
      "Hast du für $10$ Schwingungen zum Beispiel $8{,}4\\,\\mathsf{s}$ gestoppt, ist $T = 0{,}84\\,\\mathsf{s}$. Liegt ein Wert weit daneben, hast du dich wahrscheinlich verzählt.",
    ],
    lernziel: "Du misst die Periodendauer mit vielen Schwingungen, damit die Reaktionszeit wenig ausmacht.",
    fragen: { vorher: "Du drückst beim Stoppen etwa $0{,}2\\,\\mathsf{s}$ zu früh oder zu spät. Ist das bei $1$ oder bei $20$ Schwingungen schlimmer?" },
    verstaendnis: {
      frage: "Warum stoppt man $10$ Schwingungen und teilt durch $10$, statt eine zu stoppen?",
      optionen: [
        "Weil die ersten Schwingungen noch langsamer sind als die späteren.",
        "Weil der Fehler beim Drücken sich auf zehn Schwingungen verteilt.",
        "Weil man sich beim Drücken dann nicht mehr verspäten kann.",
      ],
      richtig: 1,
      erklaerung: "Der Fehler beim Drücken von Start und Stopp ist immer etwa gleich groß, egal wie lange du misst. Teilst du durch $10$, bleibt nur ein Zehntel davon. Verspäten kannst du dich trotzdem, und die Schwingungen dauern alle gleich lang.",
    },
    kriterien: "Reaktionsfehler verteilt sich über viele Perioden. Häufiger Fehler: halbe Schwingungen zählen (Durchgang nach unten mitgezählt).",
    musterloesung: { messreihe: [5, 10, 20].map((n) => ({ perioden: n, stopp: stoppzeit(1, 0.3, n) })) },
  },
  {
    id: "pendel-5-masse",
    anknuepfung: "Die Amplitude ändert $T$ nicht. Jetzt hängst du ein schwereres Stück an dieselbe Feder.",
    titel: "Vorhersage: vierfache Masse",
    sim: "pendel",
    aufgabe: "An der Feder hängen $100\\,\\mathsf{g}$. Du hängst stattdessen $400\\,\\mathsf{g}$ an, die Amplitude bleibt. Sage vorher, was mit $T$ passiert. Probiere es aus und begründe.",
    ablauf: {
      vermuten: "An der Feder hängen $100\\,\\mathsf{g}$. Gleich hängst du stattdessen $400\\,\\mathsf{g}$ an, die Amplitude bleibt.",
      tun: [{ titel: "Umhängen", text: "Stelle die Masse auf $400\\,\\mathsf{g}$. Vergleiche die neue Kurve mit der gestrichelten alten.", regler: ["m"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 0, feder: 2, m: 0.1, A: 0.03, sensor: 1 }, gesperrt: ["versuch", "feder", "A", "daempfer", "sensor", "kraft", "energie", "verdeckt"], schema: false, werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert mit $T$ bei vierfacher Masse?",
        optionen: ["$T$ wird viermal so groß", "$T$ wird doppelt so groß", "$T$ bleibt ungefähr gleich"],
        richtig: 1,
      },
      versuch: [{ groesse: "m", wert: 0.4, tol: 0.01, beschreibung: "Es hängen $400\\,\\mathsf{g}$ an der Feder" }],
      begruendung: {
        frage: "Wie erklärst du, was du siehst?",
        optionen: [
          "Mehr Masse ist träger. Bei gleicher Federkraft wird sie langsamer beschleunigt und braucht länger.",
          "Mehr Masse wird stärker von der Erde angezogen. Deshalb fällt sie nach unten schneller und $T$ wird kleiner.",
          "Mehr Masse dehnt die Feder weiter. Deshalb ist der Weg bei jeder Schwingung viermal so lang.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Die Erde zieht gleichmäßig nach unten. Das verschiebt nur die Ruhelage. Vergleiche die neuen Gipfel mit den alten.",
          "Die Amplitude bleibt gleich, der Weg je Schwingung auch. Die Ruhelage liegt nur tiefer.",
        ],
        erklaerung: "Die Feder zieht bei gleicher Auslenkung gleich stark, die Masse ist aber viermal so groß. Vergleiche die Abstände der Gipfel.",
      },
    },
    tipps: [
      "Stelle die Masse auf $400\\,\\mathsf{g}$. Die gestrichelte Kurve ist die alte.",
      "Halte mit „Pause“ an. Vergleiche den Abstand zweier Gipfel in beiden Kurven.",
      "Zähle, wie viele Schwingungen der alten Kurve in eine Schwingung der neuen passen.",
    ],
    lernziel: "Du erkennst, dass $T$ mit der Masse wächst, aber nicht proportional.",
    musterloesung: { zustand: { m: 0.4 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "pendel-6-federn",
    anknuepfung: "Die Masse zählt. Die Feder auch? Prüfe das in einem Kontrollexperiment: nur eine Sache ändern.",
    titel: "Kontrollexperiment: drei Federn",
    sim: "pendel",
    aufgabe: "Miss $T$ für die Federn A, B und C. Alles andere bleibt gleich, besonders die Masse. Stoppe je $10$ Schwingungen und übernimm den Wert. X und Y brauchst du hier nicht.",
    ablauf: {
      tun: [
        { titel: "Festlegen", text: "Stelle Masse und Anstoß so ein, wie sie bei allen Messungen bleiben sollen.", regler: ["m", "A"] },
        { titel: "Messen", text: "Miss für die Federn A, B und C: Stoppe je $10$ Schwingungen und tippe „Messwert übernehmen“. X und Y brauchst du nicht.", regler: ["feder", "perioden"] },
      ],
    },
    setup: { start: { versuch: 0, feder: 1, m: 0.3, A: 0.04, sensor: 0, perioden: 10 }, gesperrt: FEST_UHR, ansicht: "nah", schema: false, werkzeuge: ["tabelle", "geraetedaten"], auswertungen: [], ohneErklaerung: true },
    anzeigen: ["pd-uhr"],
    ziel: { typ: "kontrollreihe", spalte: "D", von: 5, bis: 50, n: 3, konstant: ["m"], beschreibung: "Drei Federn mit derselben Masse" },
    tipps: [
      "Du änderst nur die Feder. Der Regler für die Masse bleibt, wie er ist.",
      "Wähle Feder A, stoppe $10$ Schwingungen, übernimm den Wert. Dann B und C genauso.",
      "Feder C ist sehr hart und schwingt schnell. Zähle ruhig im Takt mit und starte bei „null“.",
    ],
    lernziel: "Du untersuchst den Einfluss der Federkonstante in einem Kontrollexperiment.",
    fragen: { nachher: "Die Feder C ist viermal so hart wie A. Teile $T$ von A durch $T$ von C. Was fällt auf?" },
    verstaendnis: {
      frage: "Warum darf beim Vergleich der Federn die Masse nicht wechseln?",
      optionen: [
        "Weil sonst nicht klar ist, ob Masse oder Feder $T$ verändert hat.",
        "Weil eine andere Masse die Federkonstante der Feder ändert.",
        "Weil die Stoppuhr bei schweren Stücken falsch geht.",
      ],
      richtig: 0,
      erklaerung: "Ändern sich zwei Größen zugleich, weißt du nicht, welche die Wirkung hat. Die Federkonstante gehört zur Feder und bleibt. Die Stoppuhr zeigt dieselbe Zeit, egal was schwingt.",
    },
    musterloesung: { messreihe: [1, 2, 3].map((feder) => ({ feder, stopp: stoppzeit(feder, 0.3) })) },
  },
  {
    id: "pendel-7-federkonstante",
    anknuepfung: "Du hast $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$. Jetzt drehst du den Spieß um: Die Schwingung verrät, wie hart eine Feder ist.",
    titel: "Messauftrag: die unbekannte Feder",
    sim: "pendel",
    messauftrag: true,
    aufgabe: "Feder X trägt keinen Aufdruck. Bestimme ihre Federkonstante $D$ aus mindestens fünf Messungen mit verschiedenen Massen. Stoppuhr, Massestücke und Tabelle stehen bereit.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Miss bei mindestens fünf verschiedenen Massen. Stoppe jeweils mehrere Schwingungen mit „Start“ und „Stopp“ und tippe „Messwert übernehmen“.", regler: ["m", "A", "perioden"] }],
      auswerten: "Bestimme die Federkonstante $D$ aus der Steigung der Geraden. Es gilt $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$. Gib $D$ in $\\mathsf{N/m}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du bei deinen Messungen?",
        optionen: ["die Masse am Haken", "die Feder am Stativ", "Feder und Masse zugleich"],
        richtig: 0,
        erklaerung: "Du suchst die Eigenschaft einer einzigen Feder. Wechselt die Feder, misst du etwas anderes. Und zwei Änderungen zugleich lassen sich nicht trennen.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
        optionen: ["$T$ gegen die Masse $m$", "$T^{2}$ gegen die Masse $m$", "$T$ gegen $m^{2}$, die Masse zum Quadrat"],
        richtig: 1,
        erklaerung: "$T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$ wächst mit der Wurzel aus $m$, nicht mit $m$ und schon gar nicht mit $m^{2}$. Quadriere beide Seiten.",
      },
    ],
    setup: { start: { versuch: 0, feder: 4, m: 0.1, A: 0.04, sensor: 0, perioden: 10 }, gesperrt: [...FEST_UHR, "feder"], ansicht: "nah", schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["t2-m", "t-wm"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["pd-uhr"],
    ziel: { typ: "ergebnis", groesse: "D", wert: 16, relTol: 0.08, einheit: "N/m", auswertung: "t2-m", mindest: 5 },
    tipps: [
      "Verteile die Massen: von $100\\,\\mathsf{g}$ bis $500\\,\\mathsf{g}$. Stoppe jedes Mal mindestens $10$ Schwingungen.",
      "In der Auswertung steht die Steigung der Geraden. Aus $T^{2} = \\frac{4\\pi^{2}}{D} \\cdot m$ folgt, dass die Steigung $\\frac{4\\pi^{2}}{D}$ ist.",
      "Löse nach $D$ auf: $D = \\frac{4\\pi^{2}}{\\text{Steigung}}$. Die Masse steht in der Tabelle in Gramm, die Auswertung rechnet in Kilogramm.",
    ],
    lernziel: "Du bestimmst eine unbekannte Federkonstante aus einer Messreihe $T^{2}$ gegen $m$.",
    fragen: { nachher: "Schau auf deine Punkte: Liegen sie alle auf der Geraden? Welcher Messwert streut am meisten und woran könnte das liegen?" },
    verstaendnis: {
      frage: "Was ist hier die größte Fehlerquelle bei der Zeitmessung?",
      optionen: [
        "Deine Reaktion beim Starten und Stoppen der Stoppuhr.",
        "Die Anzeige, die nur Hundertstelsekunden zeigen kann.",
        "Die Feder, die bei jeder Schwingung weicher wird.",
      ],
      richtig: 0,
      erklaerung: "Deine Reaktion streut um etwa ein bis zwei Zehntelsekunden, die Anzeige nur um eine Hundertstel. Die Feder behält ihre Härte.",
    },
    kriterien: "Messwerte mit der eigenen Reaktion gestoppt. Toleranz 8 % um D = 16 N/m. Die Federmasse bleibt in der Simulation unberücksichtigt, im Labor liefert sie einen Achsenabschnitt.",
    musterloesung: { messreihe: MASSEN.map((m) => ({ m, stopp: stoppzeit(4, m) })) },
  },
  {
    id: "pendel-8-fadenpendel",
    zusatz: true,
    anknuepfung: "Eine Schaukel hat keine Feder, sie schwingt trotzdem. Hängt auch beim Fadenpendel alles an der Masse?",
    titel: "Fadenpendel: schwerere Kugel",
    sim: "pendel",
    aufgabe: "Eine Kugel an einem $60\\,\\mathsf{cm}$ langen Faden wiegt $100\\,\\mathsf{g}$. Du ersetzt sie durch eine mit $400\\,\\mathsf{g}$. Sage vorher, was mit $T$ passiert, prüfe und begründe.",
    ablauf: {
      vermuten: "Eine Kugel mit $100\\,\\mathsf{g}$ hängt an einem $60\\,\\mathsf{cm}$ langen Faden. Gleich ersetzt du sie durch eine mit $400\\,\\mathsf{g}$.",
      tun: [{ titel: "Tauschen", text: "Stelle die Masse der Kugel auf $400\\,\\mathsf{g}$. Vergleiche die neue Kurve mit der gestrichelten alten.", regler: ["m"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 1, l: 0.6, m: 0.1, A: 0.04, sensor: 1 }, gesperrt: ["versuch", "l", "A", "sensor", "kraft", "energie", "verdeckt"], schema: false, werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: {
      typ: "vorhersage",
      vorhersage: { frage: "Was passiert mit $T$?", optionen: ["$T$ wird größer", "$T$ bleibt gleich", "$T$ wird kleiner"], richtig: 1 },
      versuch: [{ groesse: "m", wert: 0.4, tol: 0.01, beschreibung: "Die Kugel wiegt $400\\,\\mathsf{g}$" }],
      begruendung: {
        frage: "Wie erklärst du das?",
        optionen: [
          "Die schwere Kugel wird stärker zurückgezogen, ist aber im gleichen Maß träger. Beides hebt sich auf.",
          "Die schwere Kugel ist viel träger, die Rückstellkraft bleibt gleich. Sie braucht deshalb länger.",
          "Die schwere Kugel hat mehr Schwung. Sie kommt deshalb schneller wieder zurück als die leichte.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Beim Fadenpendel zieht die Gewichtskraft zurück. Die wächst mit der Masse. Vergleiche die Kurven.",
          "Schwung heißt nicht schnellere Umkehr. Vergleiche die Abstände der Gipfel in beiden Kurven.",
        ],
        erklaerung: "Beim Fadenpendel zieht die Gewichtskraft zurück, und sie wächst mit der Masse genauso wie die Trägheit.",
      },
    },
    tipps: [
      "Stelle die Masse auf $400\\,\\mathsf{g}$ und vergleiche mit der gestrichelten Kurve.",
      "Welche Kraft zieht die Kugel zurück zur Mitte, und wie hängt sie von der Masse ab?",
      "Es ist wie beim freien Fall: Schwere und leichte Körper fallen gleich schnell.",
    ],
    lernziel: "Du erkennst, dass beim Fadenpendel $T$ nicht von der Masse abhängt.",
    musterloesung: { zustand: { m: 0.4 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "pendel-9-resonanz",
    anknuepfung: "Jedes Pendel hat also seine eigene Periodendauer. Was passiert, wenn jemand immer wieder leicht daran schubst?",
    titel: "Einen Takt finden, der das Pendel aufschaukelt",
    sim: "pendel",
    aufgabe: "Ein Motor bewegt den Aufhänger nur um $4\\,\\mathsf{mm}$ auf und ab. Finde eine Erregerfrequenz, bei der die Amplitude mindestens $5{,}6\\,\\mathsf{cm}$ wird. Warte nach jedem Verstellen etwa $10\\,\\mathsf{s}$.",
    ablauf: {
      tun: [{ titel: "Takt suchen", text: "Verstelle die Erregerfrequenz und warte jedes Mal etwa $10\\,\\mathsf{s}$. Die Amplitude soll mindestens $5{,}6\\,\\mathsf{cm}$ werden.", regler: ["fE"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 2, feder: 2, m: 0.2, fE: 1, daempfer: 1, sensor: 1 }, gesperrt: ["versuch", "feder", "m", "daempfer", "sensor", "kraft", "energie", "verdeckt"], schema: false, werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "eingeschwungen", ist: "ja", beschreibung: "Die Schwingung hat sich aufgebaut", offen: "Lass erst eine neue Frequenz wirken: Verstelle sie, lass die Zeit laufen und warte, bis die Ausschläge gleich bleiben" },
        { groesse: "takt", wert: 0, tol: 0.5, beschreibung: "Der Takt passt zum Pendel", zuWenig: "Der Takt ist zu langsam. Drehe die Frequenz höher", zuViel: "Der Takt ist zu schnell. Drehe die Frequenz tiefer" },
        { groesse: "amplitude", mindest: 0.056, beschreibung: "Die Amplitude ist mindestens 5,6 cm" },
      ],
    },
    tipps: [
      "Verstelle die Frequenz in kleinen Schritten und warte jedes Mal ein paar Sekunden.",
      "Wird die Amplitude größer, gehe in dieselbe Richtung weiter, wird sie kleiner, zurück.",
      "Rechne: Die Feder B hat $D = 20\\,\\mathsf{N/m}$, es hängen $200\\,\\mathsf{g}$ daran. Wie viele Schwingungen macht dieses Pendel von allein in einer Sekunde?",
    ],
    lernziel: "Du findest die Frequenz, bei der eine kleine Anregung eine große Schwingung erzeugt.",
    fragen: { vorher: "Der Motor wackelt nur um $4\\,\\mathsf{mm}$. Bei welcher Frequenz, glaubst du, wird der Ausschlag am größten?" },
    verstaendnis: {
      frage: "Die Amplitude war am größten bei etwa $1{,}6\\,\\mathsf{Hz}$. Was ist an dieser Frequenz besonders?",
      optionen: [
        "Das ist die Frequenz, mit der das Pendel auch von allein schwingen würde.",
        "Das ist die höchste Frequenz, die der Motor überhaupt erzeugen kann.",
        "Das ist die Frequenz, bei der die Feder ihre Härte ganz verliert.",
      ],
      richtig: 0,
      erklaerung: "Ohne Motor schwingt das Pendel mit $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}} \\approx 0{,}63\\,\\mathsf{s}$, also etwa $1{,}6\\,\\mathsf{Hz}$. Der Motor schafft auch höhere Frequenzen, und die Feder bleibt gleich hart.",
    },
    kriterien: "Qualitativer Einstieg: Eine kleine Anregung im passenden Takt erzeugt große Ausschläge. Die Bedingung für Resonanz bei der erzwungenen Schwingung ist nur für eA prüfungsrelevant.",
    musterloesung: { zustand: { fE: 1.59, eingeschwungen: 1.59 } },
  },
  {
    id: "pendel-10-kraft",
    anknuepfung: "Warum schwingt das Stück so regelmäßig? Miss, welche Kraft es zur Mitte zurückzieht.",
    titel: "Rückstellkraft messen",
    sim: "pendel",
    aufgabe: "An Feder Y hängen $300\\,\\mathsf{g}$. Der Kraftsensor am Arm wurde in der Ruhelage auf null gestellt. Er zeigt so die Summe aus Federkraft und Gewichtskraft, die Rückstellkraft $F$. Nimm sechs Wertepaare bei verschiedenen Auslenkungen auf und bestimme $D$.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Lass das Pendel schwingen. Tippe bei sechs verschiedenen Auslenkungen auf „Messwert übernehmen“.", bild: "pd-ty" }],
      auswerten: "Bestimme die Federkonstante $D$ aus der Steigung der Geraden im Diagramm. Gib $D$ in $\\mathsf{N/m}$ ein.",
    },
    setup: { start: { versuch: 0, feder: 5, m: 0.3, A: 0.05, sensor: 1, kraft: 1 }, gesperrt: [...FEST_SENSOR, "A"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["F-y"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: { typ: "ergebnis", groesse: "D", wert: 25, relTol: 0.05, einheit: "N/m", auswertung: "F-y", mindest: 6 },
    tipps: [
      "Du kannst während der Schwingung auf „Messwert übernehmen“ tippen. Warte zwischendurch, damit die Auslenkungen verschieden sind.",
      "Die Punkte $(y | F)$ liegen auf einer Geraden. Lies ab, ob sie steigt oder fällt.",
      "Die Gerade hat die Gleichung $F = -D \\cdot y$. Also ist $D$ der Betrag der Steigung. Die Auswertung rechnet $y$ in Metern: $2\\,\\mathsf{cm}$ sind dort $0{,}02\\,\\mathsf{m}$.",
    ],
    lernziel: "Du prüfst das lineare Kraftgesetz $F = -D \\cdot y$.",
    verstaendnis: {
      frage: "Das Stück ist $3\\,\\mathsf{cm}$ unter der Ruhelage. Wohin zeigt die Rückstellkraft?",
      optionen: ["nach oben, zur Ruhelage", "nach unten, von ihr weg", "in Richtung der Bewegung"],
      richtig: 0,
      erklaerung: "Die Rückstellkraft zeigt immer zur Ruhelage, egal in welche Richtung sich das Stück gerade bewegt.",
    },
    musterloesung: { messreihe: [0.05, 0.1, 0.17, 0.24, 0.31, 0.38, 0.45].map((t) => ({ t })) },
  },
  {
    id: "pendel-11-daempfung",
    anknuepfung: "Beim Messen von $g$ schwang die Kugel fast ungebremst, ihre Energie wechselte nur die Form. Und wenn Wasser im Weg ist?",
    titel: "Vorhersage: Pendel im Wasser",
    sim: "pendel",
    aufgabe: "Das Massestück schwingt jetzt nicht in Luft, sondern in Wasser. Sage vorher, was mit Amplitude und Periodendauer passiert. Stelle dann um, beobachte die Energiebalken und begründe.",
    ablauf: {
      vermuten: "Das Massestück schwingt an der Feder in Luft. Gleich schwingt es in Wasser.",
      tun: [{ titel: "Ins Wasser", text: "Stelle die Dämpfung auf „Wasserbad“. Beobachte die Kurve und die Energiebalken.", regler: ["daempfer"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 0, feder: 2, m: 0.2, A: 0.05, daempfer: 0, sensor: 1, energie: 1 }, gesperrt: ["versuch", "feder", "m", "A", "sensor", "kraft", "energie", "verdeckt"], schema: false, werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was passiert im Wasser?",
        optionen: [
          "Die Amplitude wird kleiner, $T$ bleibt fast gleich",
          "Die Amplitude bleibt, $T$ wird viel größer",
          "Die Amplitude wird kleiner, $T$ wird viel kleiner",
        ],
        richtig: 0,
      },
      versuch: [{ groesse: "daempfer", wert: 2, tol: 0.1, beschreibung: "Das Massestück schwingt im Wasserbad" }],
      begruendung: {
        frage: "Wohin geht die Energie der Schwingung?",
        optionen: [
          "Die Reibung wandelt sie nach und nach in Wärme um. Deshalb werden die Ausschläge kleiner.",
          "Die Feder speichert sie und gibt sie nicht zurück. Deshalb werden die Ausschläge kleiner.",
          "Sie verschwindet beim Umkehren in den Umkehrpunkten. Deshalb werden die Ausschläge kleiner.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Die Feder gibt gespeicherte Energie beim Zurückziehen wieder ab. Schau, welcher Balken auch bei Luft leer und voll wird.",
          "Energie verschwindet nicht. Im Umkehrpunkt steckt sie in Lage und Spannung.",
        ],
        erklaerung: "Die Summe der Energien sinkt, weil Reibung Energie an das Wasser abgibt.",
      },
    },
    tipps: [
      "Stelle die Dämpfung auf „Wasserbad“ und starte. Die gestrichelte Kurve zeigt die Schwingung in Luft.",
      "Vergleiche die Abstände der Gipfel und die Höhe der Gipfel.",
      "Achte auf den Balken „Summe“: Nimmt er zu, ab oder bleibt er gleich?",
    ],
    lernziel: "Du erklärst die Dämpfung mit der Energieumwandlung durch Reibung.",
    musterloesung: { zustand: { daempfer: 2 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "pendel-12-kurve",
    anknuepfung: "Du hast eine Frequenz gefunden, die das Pendel aufschaukelt. Wie scharf ist sie? Nimm die ganze Kurve auf.",
    titel: "Die Resonanzkurve aufnehmen",
    sim: "pendel",
    aufgabe: "Nimm die Resonanzkurve auf: Amplitude bei $1{,}2$ und $2{,}0\\,\\mathsf{Hz}$ und bei mindestens vier Frequenzen dazwischen, dicht am größten Ausschlag. Warte jeweils, übernimm und lies ab. Die Auswertung zeichnet deine Punkte.",
    ablauf: {
      tun: [{ titel: "Kurve messen", text: "Miss bei $1{,}2$, $2{,}0\\,\\mathsf{Hz}$ und mindestens vier Frequenzen dazwischen, dicht am größten Ausschlag. Warte jeweils, übernimm und lies die Amplitude ab.", regler: ["fE"], bild: "pd-ty" }],
    },
    setup: { start: { versuch: 2, feder: 2, m: 0.2, fE: 1.2, daempfer: 1, sensor: 1 }, gesperrt: ["versuch", "feder", "m", "daempfer", "sensor", "kraft", "energie", "verdeckt"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["y-f"], ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: { typ: "messreihe", spalte: "fE", von: 1.45, bis: 1.75, n: 4, beschreibung: "Vier Frequenzen nahe der Spitze, zwischen 1,45 Hz und 1,75 Hz" },
    tipps: [
      "Beginne außen mit $1{,}2\\,\\mathsf{Hz}$ und $2{,}0\\,\\mathsf{Hz}$. Dann fülle die Mitte.",
      "Lies die Amplitude erst ab, wenn die Gipfel gleich hoch bleiben. Das dauert etwa $10\\,\\mathsf{s}$.",
      "Um den größten Wert herum lohnen sich kleine Schritte, zum Beispiel $1{,}5$, $1{,}55$, $1{,}6$ und $1{,}65\\,\\mathsf{Hz}$.",
    ],
    lernziel: "Du nimmst eine Resonanzkurve auf und erkennst ihre Spitze.",
    fragen: { nachher: "Bei welcher Frequenz liegt die Spitze deiner Punkte? Vergleiche mit der Eigenfrequenz, die aus $D$ und $m$ folgt." },
    verstaendnis: {
      frage: "Eine Erregerfrequenz liegt weit über der Eigenfrequenz. Was zeigt das Pendel?",
      optionen: ["Es schwingt nur sehr wenig.", "Es schwingt wie in Resonanz.", "Es schwingt immer schneller."],
      richtig: 0,
      erklaerung: "Weit weg von der Eigenfrequenz passt der Takt nicht: Mal schiebt der Motor mit, mal dagegen. Es bleibt eine kleine Schwingung im Takt des Motors.",
    },
    musterloesung: { messreihe: [1.2, 1.45, 1.55, 1.6, 1.65, 1.75, 2].map((fE) => ({ fE })) },
  },
  {
    id: "pendel-13-ablesen-t",
    anknuepfung: "Jetzt kennst du $T$ und $f$. Hol sie selbst aus dem Diagramm des Sensors.",
    titel: "Frequenz am Diagramm ablesen",
    sim: "pendel",
    aufgabe: "Lass das Pendel schwingen. Halte nach einem Gipfel an, übernimm und lies seine Zeit ab. Nimm so mindestens drei Gipfel auf. Die Steigung in der Auswertung ist $T$. Bestimme daraus die Frequenz $f$.",
    ablauf: {
      tun: [{ titel: "Gipfel messen", text: "Tippe kurz nach einem Gipfel auf „Pause“, dann auf „Messwert übernehmen“ und lies seine Zeit ab. Nimm mindestens drei Gipfel auf.", bild: "pd-ty" }],
      auswerten: "Die Steigung in der Auswertung ist $T$. Bestimme daraus die Frequenz $f$ und gib sie in $\\mathsf{Hz}$ ein.",
    },
    setup: { start: { versuch: 0, feder: 1, m: 0.3, A: 0.04, sensor: 1, gipfel: 1 }, gesperrt: [...FEST_SENSOR, "A"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["t-k"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: { typ: "ergebnis", groesse: "f", wert: 1 / periode(normalisiere({ versuch: 0, feder: 1, m: 0.3 })), relTol: 0.05, einheit: "Hz", auswertung: "t-k", mindest: 3 },
    tipps: [
      "Halte mit „Pause“ kurz nach einem höchsten Punkt an. Mit den Schrittknöpfen kommst du genau hin.",
      "Die Steigung ist die Zeit von einem Gipfel zum nächsten, also die Periodendauer $T$. Die Frequenz ist ihr Kehrwert.",
      "Ist die Steigung zum Beispiel $0{,}80\\,\\mathsf{s}$, rechnest du $f = \\frac{1}{0{,}80\\,\\mathsf{s}} = 1{,}25\\,\\mathsf{Hz}$.",
    ],
    lernziel: "Du liest Periodendauer und Frequenz an einem registrierenden Messgerät ab.",
    musterloesung: { messreihe: [0.4, 1.5, 2.6, 3.7].map((t) => ({ t })) },
  },
  {
    id: "pendel-14-fadenlaenge",
    anknuepfung: "Beim Fadenpendel zieht ein Teil der Gewichtskraft zurück. Daraus folgt $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$. Prüfe das und miss $g$.",
    titel: "Messauftrag: Fadenlänge und g",
    sim: "pendel",
    messauftrag: true,
    aufgabe: "Bestimme den Ortsfaktor $g$ mit einem Fadenpendel. Miss bei mindestens fünf verschiedenen Längen je $10$ Schwingungen. Die Kugel ist nur wenig ausgelenkt.",
    ablauf: {
      tun: [{ titel: "Messen", text: "Miss bei mindestens fünf verschiedenen Fadenlängen. Stoppe je $10$ Schwingungen mit „Start“ und „Stopp“ und tippe „Messwert übernehmen“.", regler: ["l", "perioden"] }],
      auswerten: "Bestimme den Ortsfaktor $g$ aus der Steigung der Geraden. Es gilt $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$. Gib $g$ in $\\mathsf{m/s^2}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du bei deinen Messungen?",
        optionen: ["die Länge des Fadens", "die Masse der Kugel", "Länge und Anstoß zugleich"],
        richtig: 0,
        erklaerung: "Du untersuchst, wie $T$ von $l$ abhängt. Die Masse steht nicht in der Formel, und zwei Änderungen zugleich lassen sich nicht trennen.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
        optionen: ["$T$ gegen die Länge $l$", "$T^{2}$ gegen die Länge $l$", "$T$ gegen $l^{2}$, die Länge zum Quadrat"],
        richtig: 1,
        erklaerung: "$T$ wächst mit der Wurzel aus $l$, nicht mit $l$ und schon gar nicht mit $l^{2}$. Quadriere beide Seiten der Formel.",
      },
    ],
    setup: { start: { versuch: 1, l: 0.2, m: 0.2, A: 0.03, sensor: 0, perioden: 10 }, gesperrt: ["versuch", "m", "A", "sensor", "kraft", "energie", "verdeckt", "gipfel"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["t2-l"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["pd-uhr"],
    ziel: { typ: "ergebnis", groesse: "g", wert: 9.81, relTol: 0.06, einheit: "m/s²", auswertung: "t2-l", mindest: 5 },
    tipps: [
      "Verteile die Längen weit, von $20\\,\\mathsf{cm}$ bis $100\\,\\mathsf{cm}$. Stoppe jedes Mal $10$ Schwingungen.",
      "Die Steigung der Geraden ist $\\frac{4\\pi^{2}}{g}$. Die Auswertung rechnet $l$ in Metern: $20\\,\\mathsf{cm}$ sind $0{,}20\\,\\mathsf{m}$.",
      "Löse nach $g$ auf: $g = \\frac{4\\pi^{2}}{\\text{Steigung}}$.",
    ],
    lernziel: "Du bestätigst $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$ und bestimmst $g$ aus einer Messreihe $T^{2}$ gegen $l$.",
    verstaendnis: {
      frage: "Warum lenkt man das Fadenpendel nur wenig aus?",
      optionen: [
        "Nur dann wächst die Rückstellkraft fast genau wie die Auslenkung.",
        "Nur dann wirkt die Gewichtskraft überhaupt auf die Kugel.",
        "Nur dann bleibt die Masse der Kugel beim Schwingen gleich.",
      ],
      richtig: 0,
      erklaerung: "Die Formel setzt ein lineares Kraftgesetz voraus. Das gilt nur für kleine Winkel. Gewichtskraft und Masse ändern sich beim Schwingen nie.",
    },
    kriterien: "Kleinwinkelnäherung. Häufige Fehlvorstellung: T hängt von der Masse ab. Toleranz 6 % um g = 9,81.",
    musterloesung: { messreihe: LAENGEN.map((l) => ({ l, stopp: fadenzeit(l) })) },
  },
  {
    id: "pendel-15-abklingen",
    zusatz: true,
    anknuepfung: "Die Ausschläge werden kleiner. Nach welcher Regel?",
    titel: "Abklingende Amplitude messen",
    sim: "pendel",
    aufgabe: "Eine Pappscheibe bremst das Pendel. Halte nach jedem Gipfel an, übernimm und lies seine Höhe ab, fünfmal nacheinander. Teile dann jede Höhe durch die vorige. Bestimme $\\delta$ aus der Auswertung.",
    ablauf: {
      tun: [{ titel: "Gipfel messen", text: "Tippe nach einem Gipfel auf „Pause“, dann auf „Messwert übernehmen“ und lies seine Höhe ab. So bei fünf Gipfeln nacheinander.", bild: "pd-ty" }],
      auswerten: "Teile jede Höhe durch die vorige. Bestimme dann $\\delta$ aus der Auswertung und gib es in $\\mathsf{\\frac{1}{s}}$ ein.",
    },
    setup: { start: { versuch: 0, feder: 2, m: 0.2, A: 0.05, daempfer: 1, sensor: 1, gipfel: 2 }, gesperrt: [...FEST_SENSOR, "A"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["y-t"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["pd-ty"],
    ziel: { typ: "ergebnis", groesse: "δ", wert: 0.3, relTol: 0.12, einheit: "1/s", auswertung: "y-t", mindest: 5 },
    tipps: [
      "Halte mit „Pause“ kurz nach einem höchsten Punkt an. Nimm immer den nächsten Gipfel.",
      "Die Auswertung trägt $\\ln(\\hat{y})$ gegen $t$ auf. Bei exponentiellem Abklingen ist das eine fallende Gerade, ihre Steigung ist $-\\delta$.",
      "Steht in der Auswertung zum Beispiel $-0{,}50$, ist $\\delta = 0{,}50\\,\\frac{1}{\\mathsf{s}}$.",
    ],
    lernziel: "Du prüfst an Messwerten, dass die Amplitude exponentiell abnimmt.",
    fragen: { nachher: "Vergleiche die Quotienten aufeinanderfolgender Höhen. Was fällt auf?" },
    musterloesung: { messreihe: GIPFEL_ZEITEN },
  },
];

const ERKLAER: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "pendel-e-groessen",
    anknuepfung: "Du hast im Diagramm eine Kurve gesehen, die nach oben und unten immer gleich weit ausschlägt. Sie hat einen Namen und eine Formel.",
    titel: "Größen der Schwingung und der Zeiger",
    lernziel: "Du benennst Amplitude, Periodendauer und Frequenz und beschreibst die Schwingung mit Sinus und Zeiger.",
    bloecke: [
      { typ: "text", text: "Die Auslenkung $y$ ist der Abstand aus der Ruhelage, nach oben positiv. Die größte Auslenkung heißt Amplitude $\\hat{y}$.\nDie Periodendauer $T$ ist die Zeit für eine ganze Schwingung. Die Frequenz $f = \\frac{1}{T}$ zählt die Schwingungen je Sekunde, in Hertz." },
      { typ: "bild", bild: "pendel-zeiger", unterschrift: "Ein Zeiger der Länge $\\hat{y}$ dreht sich gleichmäßig. Seine Höhe ist genau die Auslenkung. In der Zeit $T$ dreht er sich einmal ganz." },
      { typ: "formel", tex: "y(t) = \\hat{y} \\cdot \\sin(\\frac{2\\pi}{T} \\cdot t)", text: "Gilt, wenn die Uhr beim Durchgang durch die Ruhelage nach oben startet. Der Winkel des Zeigers ist $\\varphi = \\frac{2\\pi}{T} \\cdot t$ im Bogenmaß: Eine Umdrehung zählt $2\\pi$ statt $360°$. Stell den Taschenrechner dafür auf RAD." },
      { typ: "merke", text: "Eine harmonische Schwingung hat eine Amplitude $\\hat{y}$, eine Periodendauer $T$ und die Frequenz $f = \\frac{1}{T}$. Ihr $t$-$y$-Diagramm ist eine Sinuskurve: $y(t) = \\hat{y} \\cdot \\sin(\\frac{2\\pi}{T} \\cdot t)$. Im Zeigermodell ist $y$ die Höhe eines Zeigers der Länge $\\hat{y}$, der in der Zeit $T$ einmal umläuft." },
    ],
    fragen: [
      {
        frage: "Ein Pendel hat $T = 0{,}80\\,\\mathsf{s}$. Wie groß ist die Frequenz?",
        optionen: ["$1{,}25\\,\\mathsf{Hz}$", "$0{,}80\\,\\mathsf{Hz}$", "$5{,}0\\,\\mathsf{Hz}$"],
        richtig: 0,
        erklaerung: "Die Frequenz ist der Kehrwert der Periodendauer: $f = \\frac{1}{T}$. Rechne den Kehrwert von $0{,}80$.",
      },
      {
        frage: "Die Uhr startet, wenn das Stück nach oben durch die Ruhelage geht. Wann zeigt der Zeiger zum ersten Mal senkrecht nach oben?",
        optionen: ["$t = \\frac{T}{4}$", "$t = \\frac{T}{2}$", "$t = T$"],
        richtig: 0,
        erklaerung: "In der Zeit $T$ macht der Zeiger eine ganze Umdrehung. Senkrecht nach oben ist erst ein Viertel davon.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "pendel-e-formel",
    anknuepfung: "Vierfache Masse gab doppelte Periodendauer. Eine vierfach härtere Feder gab halbe. Beides passt zu einer Wurzel.",
    titel: "Was legt die Periodendauer fest?",
    lernziel: "Du berechnest $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$ und erklärst die Abhängigkeiten.",
    bloecke: [
      { typ: "text", text: "Die Federkonstante $D$ sagt, wie hart eine Feder ist: Sie zieht mit der Kraft $F = D \\cdot s$, wenn man sie um $s$ dehnt.\nEine harte Feder beschleunigt stärker, die Schwingung geht schneller. Eine große Masse ist träger, sie geht langsamer." },
      { typ: "formel", tex: "T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}", text: "$m$ in $\\mathsf{kg}$, $D$ in $\\mathsf{N/m}$, $T$ in $\\mathsf{s}$. Beispiel: $m = 0{,}25\\,\\mathsf{kg}$, $D = 30\\,\\mathsf{N/m}$ gibt $T \\approx 0{,}57\\,\\mathsf{s}$." },
      { typ: "bild", bild: "pendel-kurven", unterschrift: "$T$ gegen $m$: eine Kurve, keine Gerade. Wähle die Feder." },
      { typ: "text", text: "Die Amplitude steht nicht in der Formel. Weiter auslenken heißt stärker zurückziehen, beides wächst im gleichen Maß." },
      { typ: "merke", text: "Eine Feder mit der Federkonstante $D$ zieht mit $F = D \\cdot s$, wenn sie um $s$ gedehnt ist. Für das Federpendel gilt $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$. $T$ wächst mit der Wurzel aus der Masse $m$, sinkt mit der Wurzel aus $D$ und hängt nicht von der Amplitude ab. Die Zeit stoppt man über viele Schwingungen, damit die Reaktionszeit wenig ausmacht." },
    ],
    fragen: [
      {
        frage: "Du vervierfachst die Federkonstante $D$. Was geschieht mit $T$?",
        optionen: ["$T$ wird halb so groß", "$T$ wird ein Viertel so groß", "$T$ wird doppelt so groß"],
        richtig: 0,
        erklaerung: "$D$ steht unter der Wurzel im Nenner. Eine härtere Feder schwingt schneller, aber nur mit der Wurzel.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "pendel-e-resonanz",
    anknuepfung: "Ein winziges Wackeln im richtigen Takt hat eine große Schwingung erzeugt. Damit ist die Brückenfrage fast beantwortet.",
    titel: "Resonanz: der richtige Takt",
    lernziel: "Du erklärst, warum eine kleine Kraft im richtigen Takt eine große Schwingung erzeugt.",
    bloecke: [
      { typ: "text", text: "Lässt man ein Pendel los, schwingt es mit seiner Eigenfrequenz $f_{0} = \\frac{1}{T}$. Drängt ihm jemand von außen einen Takt auf, spricht man von erzwungener Schwingung." },
      { typ: "formel", tex: "f_{0} = \\frac{1}{2\\pi} \\cdot \\sqrt{\\frac{D}{m}}", text: "Eigenfrequenz eines Federpendels: die Frequenz, mit der es nach dem Loslassen von allein schwingt." },
      { typ: "bild", bild: "pendel-takt", unterschrift: "Wähle den Takt der Schubser im Vergleich zur Eigenfrequenz und vergleiche die Ausschläge." },
      { typ: "text", text: "Passt der Takt, schiebt jeder Schubs in Bewegungsrichtung. Jedes Mal kommt Energie dazu, und die Amplitude wächst. Sie hört erst auf zu wachsen, wenn die Reibung je Schwingung ebenso viel wegnimmt." },
      { typ: "text", text: "Brücken haben ebenfalls Eigenfrequenzen. Gehen viele Menschen im Gleichschritt, passt der Takt. Dämpfer in der Brücke nehmen Energie weg und verhindern große Ausschläge." },
      { typ: "merke", text: "Stimmt die Erregerfrequenz mit der Eigenfrequenz überein, herrscht Resonanz: Die Amplitude wird groß, obwohl die Kraft klein ist. Bei jeder Schwingung fließt Energie hinein, bis die Reibung gleich viel wegnimmt. Wenig Dämpfung bedeutet große Amplitude." },
    ],
    fragen: [
      {
        frage: "Eine Brücke hat eine Eigenfrequenz von $2\\,\\mathsf{Hz}$. Was ist am gefährlichsten?",
        optionen: ["Schritte mit $2$ Schritten je Sekunde", "Ein schwerer Lkw, der langsam parkt", "Schritte mit $20$ Schritten je Sekunde"],
        richtig: 0,
        erklaerung: "Gefährlich ist ein Takt, der zur Eigenfrequenz passt. Ein ruhender Lkw regt nichts an, und ein viel zu schneller Takt schiebt mal mit und mal dagegen.",
      },
    ],
    kriterien: "Für gA genügt die qualitative Erklärung mit dem Takt. Die Resonanzbedingung bei der erzwungenen Schwingung ist nur für eA prüfungsrelevant. Häufige Fehlvorstellung: Nur eine große Kraft erzeugt große Ausschläge.",
  },
  {
    art: "erklaeren",
    id: "pendel-e-kraft",
    anknuepfung: "Die Rückstellkraft wächst geradlinig mit der Auslenkung. Daraus folgt die Sinuskurve.",
    titel: "Lineares Kraftgesetz und Energie",
    lernziel: "Du leitest aus $F = -D \\cdot y$ die Kreisfrequenz her und beschreibst die Energieumwandlung.",
    bloecke: [
      { typ: "text", text: "Die Rückstellkraft ist $F = -D \\cdot y$. Das Minus sagt: Sie zeigt zur Ruhelage. Mit $F = m \\cdot a$ folgt $a = -\\frac{D}{m} \\cdot y$.\nPasst dazu eine Sinuskurve? Leite $y = \\hat{y} \\cdot \\sin(\\omega t)$ zweimal nach der Zeit ab: $v = \\hat{y} \\omega \\cdot \\cos(\\omega t)$ und $a = -\\hat{y} \\omega^{2} \\cdot \\sin(\\omega t) = -\\omega^{2} \\cdot y$." },
      { typ: "formel", tex: "\\omega = \\sqrt{\\frac{D}{m}} \\quad \\text{und} \\quad T = \\frac{2\\pi}{\\omega}", text: "Der Vergleich der beiden Ausdrücke für $a$ gibt $\\omega^{2} = \\frac{D}{m}$. Dabei ist $\\omega = 2\\pi \\cdot f$ die Kreisfrequenz." },
      { typ: "bild", bild: "pendel-yva", unterschrift: "Auslenkung, Geschwindigkeit und Beschleunigung. Verschiebe die Zeit." },
      { typ: "formel", tex: "E = \\frac{1}{2} D y^{2} + \\frac{1}{2} m v^{2} = \\frac{1}{2} D \\hat{y}^{2}", text: "$\\frac{1}{2} D y^{2}$ ist hier Lageenergie und zusätzliche Spannenergie zusammen, gerechnet ab der Ruhelage. Die Feder ist dort ja schon gedehnt." },
      { typ: "formel", tex: "T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}", text: "Fadenpendel der Länge $l$: Für kleine Ausschläge zieht $F = -\\frac{m g}{l} \\cdot y$ zurück, also $D = \\frac{m g}{l}$. Die Masse kürzt sich." },
      { typ: "merke", text: "Ist die Rückstellkraft proportional zur Auslenkung, $F = -D \\cdot y$, schwingt der Körper harmonisch mit $\\omega = \\sqrt{\\frac{D}{m}}$. Die Geschwindigkeit ist in der Ruhelage am größten, die Beschleunigung in den Umkehrpunkten. Die Energie wandelt sich zwischen Bewegungsenergie und $\\frac{1}{2} D y^{2}$ um. Beim Fadenpendel gilt bei kleinen Ausschlägen $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$." },
    ],
    fragen: [
      {
        frage: "Wo ist die Geschwindigkeit eines Federpendels am größten?",
        optionen: ["beim Durchgang durch die Ruhelage", "im oberen Umkehrpunkt", "im unteren Umkehrpunkt"],
        richtig: 0,
        erklaerung: "In den Umkehrpunkten steht das Stück kurz still. Dort steckt keine Bewegungsenergie mehr im Pendel.",
      },
      {
        frage: "Du verdoppelst die Amplitude. Wie ändert sich die Schwingungsenergie?",
        optionen: ["Sie wird viermal so groß", "Sie wird doppelt so groß", "Sie bleibt gleich"],
        richtig: 0,
        erklaerung: "Die Energie ist $\\frac{1}{2} D \\hat{y}^{2}$. Die Amplitude steht im Quadrat.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "pendel-e-kurve",
    anknuepfung: "Deine Messpunkte bilden eine Spitze bei der Eigenfrequenz. Wie hoch und breit sie ist, hängt an der Reibung.",
    titel: "Dämpfung und Resonanzkurve",
    lernziel: "Du beschreibst abklingende Schwingungen und deutest die Resonanzkurve.",
    bloecke: [
      { typ: "text", text: "Lässt man ein gedämpftes Pendel los, werden die Gipfel niedriger. Oft ist der Quotient aufeinanderfolgender Gipfelhöhen immer gleich: Die Amplitude nimmt exponentiell ab." },
      { typ: "bild", bild: "pendel-huelle", unterschrift: "Auslenkung und Geschwindigkeit mit der Pappscheibe. Gestrichelt: die Einhüllende $\\hat{y}(t) = \\hat{y}_{0} \\cdot e^{-\\delta t}$." },
      { typ: "text", text: "Die Resonanzkurve zeigt die Amplitude gegen die Erregerfrequenz. Viel Dämpfung macht ihre Spitze niedrig und breit, wenig Dämpfung hoch und schmal. Später lernst du beim Schwingkreis dieselbe Kurve kennen." },
      { typ: "bild", bild: "pendel-resonanzkurve", unterschrift: "Wähle die Dämpfung. Die senkrechte Linie zeigt die Eigenfrequenz." },
      { typ: "merke", text: "Gedämpft klingt die Amplitude oft exponentiell ab: $\\hat{y}(t) = \\hat{y}_{0} \\cdot e^{-\\delta t}$ mit der Abklingkonstante $\\delta$. Die Resonanzkurve $\\hat{y}(f_{E})$ hat ihre Spitze nahe der Eigenfrequenz. Je kleiner die Dämpfung, desto höher und schmaler ist sie." },
    ],
    fragen: [
      {
        frage: "Du tauschst die Pappscheibe gegen ein Wasserbad. Was geschieht mit der Resonanzkurve?",
        optionen: ["Die Spitze wird niedriger und breiter", "Die Spitze wird höher und schmaler", "Die Spitze wandert weit zu hohen Frequenzen"],
        richtig: 0,
        erklaerung: "Mehr Reibung nimmt mehr Energie je Schwingung weg. Die Eigenfrequenz ändert sich dabei kaum.",
      },
      {
        frage: "Drei Gipfel sind $4{,}0\\,\\mathsf{cm}$, $3{,}0\\,\\mathsf{cm}$ und dann wie hoch, wenn die Amplitude exponentiell abnimmt?",
        optionen: ["$2{,}25\\,\\mathsf{cm}$", "$2{,}00\\,\\mathsf{cm}$", "$1{,}50\\,\\mathsf{cm}$"],
        richtig: 0,
        erklaerung: "Exponentiell heißt: gleicher Faktor, nicht gleicher Unterschied. Bilde den Quotienten der ersten beiden Höhen.",
      },
    ],
  },
];

const nach = (id: string): KursLevel => PENDEL_LEVEL.find((l) => l.id === id)!;
const erkl = (id: string): ErklaerLevel => ERKLAER.find((l) => l.id === id)!;

export const KURS: KursDef = {
  beschreibung: "Du untersuchst Federpendel und Fadenpendel, misst eine unbekannte Federkonstante und lernst die Resonanz kennen.",
  leitfrage: "Warum kann eine kleine Kraft eine Brücke zum Schwingen bringen?",
  antwort: "Alles, was schwingen kann, hat eine eigene Periodendauer, die durch seinen Bau festliegt, beim Federpendel durch Masse und Federkonstante. Stößt eine Kraft immer im passenden Takt an, führt jeder Stoß Energie zu, und die Ausschläge wachsen, bis die Reibung ebenso viel wegnimmt. Bei wenig Dämpfung reichen dafür schon kleine, regelmäßige Kräfte, etwa Schritte im Gleichschritt.",
  kapitel: [
    {
      id: "pendel-beschreiben",
      titel: "Eine Schwingung beschreiben",
      lernziel: "Du beschreibst eine Schwingung mit Amplitude, Periodendauer, Frequenz und Sinuskurve.",
      frage: "Wie beschreibt man eine Schwingung so, dass man zwei vergleichen kann?",
      fazit: "Amplitude, Periodendauer und Frequenz beschreiben eine Schwingung, ihr Diagramm ist eine Sinuskurve. Offen ist, wovon die Periodendauer abhängt.",
      level: [nach("pendel-1-ablesen"), erkl("pendel-e-groessen"), nach("pendel-13-ablesen-t")],
    },
    {
      id: "pendel-periode",
      titel: "Was bestimmt die Periodendauer?",
      lernziel: "Du untersuchst, wovon die Periodendauer abhängt, und bestimmst eine unbekannte Federkonstante.",
      frage: "Wovon hängt ab, wie lange eine Schwingung dauert?",
      fazit: "Die Periodendauer hängt von Masse und Feder ab, nicht von der Amplitude: $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$, also ist $T^{2}$ proportional zu $m$. Offen ist, was passiert, wenn man das Pendel von außen antreibt.",
      level: [nach("pendel-3-amplitude"), nach("pendel-4-stoppuhr"), nach("pendel-5-masse"), nach("pendel-6-federn"), erkl("pendel-e-formel"), nach("pendel-7-federkonstante"), nach("pendel-8-fadenpendel")],
    },
    {
      id: "pendel-resonanz",
      titel: "Aufschaukeln",
      lernziel: "Du erklärst die Resonanz mit dem Takt der Anregung.",
      frage: "Was passiert, wenn man ein Pendel immer wieder im Takt anschubst?",
      fazit: "Passt der Takt zur Eigenfrequenz, wird die Schwingung groß. Genauer untersuchen lässt sich, wie die Kraft wirkt und wie Reibung die Spitze formt.",
      level: [nach("pendel-9-resonanz"), erkl("pendel-e-resonanz")],
    },
    {
      id: "pendel-kraft",
      titel: "Kraft, Energie, Dämpfung und Resonanzkurve",
      niveau: "eA",
      lernziel: "Du begründest die Sinusform mit dem linearen Kraftgesetz und untersuchst Energie, Dämpfung und Resonanzkurve.",
      frage: "Warum schwingt das Pendel sinusförmig, und wie groß wird die Resonanz?",
      fazit: "Aus $F = -D \\cdot y$ folgt die Sinusschwingung. Die Dämpfung bestimmt, wie hoch und breit die Resonanzkurve ist.",
      level: [nach("pendel-10-kraft"), erkl("pendel-e-kraft"), nach("pendel-14-fadenlaenge"), nach("pendel-11-daempfung"), nach("pendel-15-abklingen"), nach("pendel-12-kurve"), erkl("pendel-e-kurve")],
    },
  ],
};
