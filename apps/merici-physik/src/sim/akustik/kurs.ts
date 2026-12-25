// Kurs „Schall messen“: Schwingungsbilder am Oszilloskop (Amplitude, Periodendauer, Frequenz, Ton, Klang, Geräusch, Knall),
// Schallgeschwindigkeit mit zwei Mikrofonen, Stoff und Temperatur. Der Selbsttest prüft jedes Level gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { kennung, normalisiere, schallgeschwindigkeit, GABELN } from "./physik";

const FEST_BILD = ["versuch", "ablesen", "ziel", "spektrum", "pegel"];
const FEST_LAUF = ["versuch", "ablesen", "ziel", "spektrum", "pegel"];
/** Zustand der Laufzeit-Messung mit geschlagener Klappe */
const geschlagen = (s: number, medium = 0, temp = 20, lauf = 2) => ({ s, medium, temp, lauf, gemessen: kennung(normalisiere({ versuch: 1, s, medium, temp })) });

export const AKUSTIK_LEVEL: KursLevel[] = [
  {
    id: "akustik-1-sichtbar",
    anknuepfung: "Einen Ton hörst du, aber du siehst ihn nicht. Ein Mikrofon macht aus ihm eine Spannung, und die kann ein Oszilloskop zeichnen.",
    titel: "Einen Ton sichtbar machen",
    sim: "akustik",
    aufgabe: "Die Stimmgabel klingt, aber auf dem Schirm ist kaum etwas zu erkennen. Stell das Oszilloskop so ein, dass du etwa zwei bis vier Schwingungen siehst. Die Kurve soll nach oben zwei bis vier Kästchen hoch sein.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Stelle das Oszilloskop so ein, dass du zwei bis vier Schwingungen siehst. Die Kurve soll nach oben zwei bis vier Kästchen hoch sein.", regler: ["anschlag", "tb", "vd"], bild: "ak-schirm" },
      ],
    },
    setup: { start: { versuch: 0, quelle: 0, gabel: 0, anschlag: 0, tb: 10, vd: 1 }, gesperrt: [...FEST_BILD, "quelle", "gabel"], werkzeuge: ["geraetedaten"], ohneErklaerung: true },
    anzeigen: ["ak-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "perioden", wert: 3, tol: 1.6, beschreibung: "Zwei bis vier Schwingungen sind zu sehen", zuViel: "Die Schwingungen stehen noch zu dicht. Stell weniger Zeit je Kästchen ein", zuWenig: "Du siehst noch nicht einmal zwei ganze Schwingungen. Stell mehr Zeit je Kästchen ein" },
        { groesse: "hoehe", wert: 3, tol: 1.01, beschreibung: "Die Kurve ist zwei bis vier Kästchen hoch", zuViel: "Die Kurve ist zu hoch oder oben abgeschnitten. Stell mehr Volt je Kästchen ein", zuWenig: "Die Kurve ist noch zu flach. Stell weniger Volt je Kästchen ein" },
      ],
    },
    tipps: [
      "Zwei Einstellungen ändern nur das Bild, nicht den Ton: die Zeit je Kästchen und die Spannung je Kästchen.",
      "Die Zeit je Kästchen zieht die Kurve nach rechts auseinander. Die Spannung je Kästchen macht sie höher oder flacher.",
      "Probiere bei der Zeit $0{,}5\\,\\mathsf{ms}$ oder $1\\,\\mathsf{ms}$. Verkleinere dann die Volt je Kästchen Schritt für Schritt, bis die Höhe passt.",
    ],
    lernziel: "Du stellst ein Oszilloskop so ein, dass du ein Schwingungsbild erkennen kannst.",
    verstaendnis: {
      frage: "Du stellst mehr Volt je Kästchen ein und die Kurve wird flacher. Was ist mit dem Ton passiert?",
      optionen: ["Er ist leiser geworden.", "Er ist gleich geblieben.", "Er ist tiefer geworden."],
      richtig: 1,
      erklaerung: "Du hast nur den Maßstab des Schirms geändert. Die Stimmgabel und das Mikrofon arbeiten wie vorher.",
    },
    musterloesung: { zustand: { tb: 1, vd: 0.1 } },
  },
  {
    id: "akustik-2-laut-hoch",
    anknuepfung: "Du siehst eine Wellenlinie. Was an ihr ändert sich, wenn ein Ton anders klingt?",
    titel: "Leiser und höher",
    sim: "akustik",
    aufgabe: "Ein Lautsprecher spielt den Ton des Tongenerators. Stell Frequenz und Ausgang so ein, dass deine Kurve genau auf der gestrichelten Vorlage liegt. Schalte den Ton ein und höre den Unterschied.",
    ablauf: {
      tun: [
        { titel: "Anpassen", text: "Stelle Frequenz und Ausgang so ein, dass deine Kurve genau auf der gestrichelten Vorlage liegt. Schalte den Ton ein und höre den Unterschied.", regler: ["f", "u"], bild: "ak-schirm" },
      ],
    },
    fragen: { vorher: "Die Vorlage ist flacher und hat mehr Schwingungen. Wird der Ton lauter oder leiser, höher oder tiefer?" },
    setup: { start: { versuch: 0, quelle: 1, f: 250, u: 80, tb: 1, vd: 0.2, ziel: 1 }, gesperrt: [...FEST_BILD, "quelle", "tb", "vd"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "f", wert: 500, tol: 4, beschreibung: "Die Schwingungen liegen so dicht wie bei der Vorlage", zuViel: "Deine Kurve hat zu viele Schwingungen", zuWenig: "Deine Kurve hat noch zu wenige Schwingungen" },
        { groesse: "u", wert: 40, tol: 2, beschreibung: "Die Kurve ist so hoch wie die Vorlage", zuViel: "Deine Kurve ist höher als die Vorlage", zuWenig: "Deine Kurve ist flacher als die Vorlage" },
      ],
    },
    tipps: [
      "Vergleiche zuerst nur die Höhe, dann nur die Zahl der Schwingungen.",
      "Zähle auf dem Schirm, wie viele Schwingungen die Vorlage auf $10$ Kästchen hat und wie viele deine Kurve hat.",
      "Verändere die Frequenz im selben Verhältnis, in dem sich die Zahl der Schwingungen unterscheidet. Vergleiche dann die Höhen in Kästchen und stell den Ausgang im selben Verhältnis ein.",
    ],
    lernziel: "Du erkennst: Die Höhe der Kurve gehört zur Lautstärke, die Zahl der Schwingungen zur Tonhöhe.",
    verstaendnis: {
      frage: "Zwei Töne sehen gleich hoch aus. Der eine hat auf dem Schirm mehr Schwingungen. Wie klingt er?",
      optionen: ["lauter", "tiefer", "höher"],
      richtig: 2,
      erklaerung: "Mehr Schwingungen in derselben Zeit bedeuten eine höhere Tonhöhe. Die Lautstärke erkennt man an der Höhe der Kurve.",
    },
    kriterien: "Fehlvorstellung: Ein höherer Ton sei auch ein lauterer. Höhe der Kurve (Amplitude) und Dichte (Frequenz) getrennt ansprechen.",
    musterloesung: { zustand: { f: 500, u: 40 } },
  },
  {
    id: "akustik-3-gabel",
    anknuepfung: String.raw`Die Zeit für eine ganze Schwingung heißt Periodendauer $T$, die Frequenz ist $f = \frac{1}{T}$. Damit kannst du eine Gabel ohne Aufdruck bestimmen.`,
    titel: "Messauftrag: die unbekannte Stimmgabel",
    sim: "akustik",
    messauftrag: true,
    aufgabe: "Gabel X trägt keine Zahl. Bestimme ihre Frequenz $f$. Zieh zuerst das Bild weit auseinander. Miss dreimal: Wähle die Zahl $n$ der Schwingungen, übernimm den Wert und lies ihre Breite $k$ in Kästchen ab. In der Tabelle ist $Z$ die Zeit je Kästchen.",
    ablauf: {
      tun: [
        { titel: "Bild groß", text: "Zieh das Bild weit auseinander. Stelle Anschlag, Zeit und Volt je Kästchen so ein, dass du gut ablesen kannst.", regler: ["anschlag", "tb", "vd"], bild: "ak-schirm" },
        { titel: "Messen", text: "Miss dreimal mit verschiedener Zahl $n$. Drücke „Messwert übernehmen“, zähle, wie viele Kästchen $n$ Schwingungen breit sind, und trag $k$ ein.", regler: ["n"], bild: "ak-schirm" },
      ],
      auswerten: "Bestimme aus der Geraden die Periodendauer $T$ und daraus $f = \\frac{1}{T}$. Gib $f$ in $\\mathsf{Hz}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du von Messung zu Messung?",
        optionen: ["die Zahl der Schwingungen", "die Stimmgabel selbst", "die Stärke des Anschlags"],
        richtig: 0,
        erklaerung: "Du willst eine einzige Gabel bestimmen. Eine andere Gabel wäre ein anderer Ton, und der Anschlag ändert nur die Höhe der Kurve.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit die Steigung die Periodendauer ist?",
        optionen: ["die Zeit über der Zahl der Schwingungen", "die Zahl der Schwingungen über der Frequenz", "die Höhe der Kurve über der Zeit"],
        richtig: 0,
        erklaerung: "Jede Schwingung dauert gleich lang. Gesucht ist die Zeit je Schwingung. Die Höhe sagt darüber nichts.",
      },
    ],
    setup: { start: { versuch: 0, quelle: 0, gabel: 1, anschlag: 1, tb: 5, vd: 1, ablesen: 1, n: 1 }, gesperrt: [...FEST_BILD, "quelle", "gabel"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["t-n"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["ak-schirm"],
    ziel: { typ: "ergebnis", groesse: "f", wert: GABELN[1], relTol: 0.04, einheit: "Hz", auswertung: "t-n", mindest: 3, fehlwerte: [...[1000 / GABELN[1], 1 / GABELN[1]].map((wert) => ({ wert, relTol: 0.06, meldung: "Das ist die Zeit für eine Schwingung. Gesucht ist, wie viele Schwingungen in eine Sekunde passen: $1$ geteilt durch $T$ in Sekunden." })), { faktor: 0.5, meldung: "Dein Wert ist etwa halb so groß. Hast du zwei Schwingungen als eine gezählt?" }, { faktor: 2, meldung: "Dein Wert ist etwa doppelt so groß. Eine Schwingung hat einen Berg und ein Tal." }] },
    tipps: [
      "Stell das Bild zuerst groß ein: Die Kurve soll einige Kästchen hoch sein, und die Schwingungen sollen weit auseinander liegen.",
      "Die Steigung der Geraden ist die Periodendauer $T$, hier in Millisekunden. Rechne sie in Sekunden um, dann gilt $f = \\frac{1}{T}$.",
      "Zum Beispiel: Ist die Steigung $2{,}5\\,\\mathsf{ms} = 0{,}0025\\,\\mathsf{s}$, dann ist $f = \\frac{1}{0{,}0025\\,\\mathsf{s}} = 400\\,\\mathsf{Hz}$.",
    ],
    lernziel: "Du bestimmst die Frequenz eines Tons aus seinem Schwingungsbild.",
    verstaendnis: {
      frage: "Warum liest man über drei Schwingungen ab statt über eine?",
      optionen: ["Weil der Ablesefehler sich auf drei verteilt.", "Weil die erste Schwingung länger dauert.", "Weil die Gabel dann lauter schwingt."],
      richtig: 0,
      erklaerung: "Du liest immer etwa gleich ungenau ab. Teilst du durch drei, bleibt davon nur ein Drittel. Die Schwingungen dauern alle gleich lang.",
    },
    kriterien: "Ablesen über mehrere Perioden; Umrechnung ms in s; f = 1/T.",
    musterloesung: { messreihe: [1, 2, 3].map((n) => ({ tb: 1, vd: 0.2, n })) },
  },
  {
    id: "akustik-4-klang",
    anknuepfung: "Bisher zählte die Frequenz. Eine Flöte und eine Geige spielen aber denselben Ton a′, und trotzdem hörst du sofort, welches Instrument es ist.",
    titel: "Vorhersage: Flöte und Geige",
    sim: "akustik",
    aufgabe: "Auf dem Schirm siehst du die Blockflöte mit dem Ton a′. Sage vorher, wie das Bild der Geige mit demselben Ton aussieht. Wähle dann die Geige, höre hin und begründe.",
    ablauf: {
      vermuten: "Auf dem Schirm siehst du die Blockflöte mit dem Ton a′. Gleich spielt die Geige denselben Ton.",
      tun: [
        { titel: "Geige", text: "Wähle bei „Quelle“ die Geige, höre hin und vergleiche ihr Bild mit dem der Flöte.", regler: ["quelle"], bild: "ak-schirm" },
      ],
    },
    fragen: { nachher: "Bei welchen Frequenzen stehen in der „Frequenzanalyse“ die Balken? Vergleiche mit $440\\,\\mathsf{Hz}$. Sieh dir auch „Rascheln“ und „Klatschen“ an: Wiederholt sich dort etwas?" },
    setup: { start: { versuch: 0, quelle: 2, tb: 1, vd: 0.2, spektrum: 1 }, gesperrt: [...FEST_BILD, "tb", "vd"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was sieht man bei der Geige mit demselben Ton?",
        optionen: ["Gleiche Form, aber andere Periodendauer", "Gleiche Periodendauer, aber andere Form", "Gleiche Periodendauer und gleiche Form"],
        richtig: 1,
      },
      versuch: [{ groesse: "quelle", wert: 3, tol: 0.1, beschreibung: "Die Geige ist gewählt" }],
      begruendung: {
        frage: "Wie passt das zu dem, was du hörst?",
        optionen: [
          "Die Tonhöhe ist gleich, also wiederholt sich die Kurve gleich oft. Schnellere Schwingungen darin ändern ihre Form.",
          "Die Geige spielt höher. Deshalb hat ihre Kurve mehr Zacken und eine kürzere Periodendauer.",
          "Die Geige ist lauter. Deshalb bekommt ihre Kurve mehr Zacken, sonst ist alles gleich.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Vergleiche, nach wie viel Zeit sich das ganze Muster wiederholt, nicht wie viele Zacken es hat.",
          "Lauter heißt höhere Kurve, nicht mehr Zacken. Sieh dir in der Frequenzanalyse die Balken an.",
        ],
        erklaerung: "Die Tonhöhe hängt davon ab, wie oft sich das ganze Muster wiederholt. Die Zacken darin kommen von weiteren, schnelleren Schwingungen.",
      },
    },
    tipps: [
      "Merke dir bei der Flöte, wo die großen Berge liegen.",
      "Wähle die Geige. Vergleiche den Abstand von einem großen Muster zum nächsten.",
      "Die Kurve besteht aus mehreren einfachen Schwingungen. In der „Frequenzanalyse“ ist jeder Balken eine davon. Vergleiche, wo der erste Balken liegt.",
    ],
    lernziel: "Du erkennst, dass gleiche Töne verschiedener Instrumente gleiche Periodendauer und verschiedene Kurvenformen haben.",
    musterloesung: { zustand: { quelle: 3 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "akustik-5-laufzeit",
    anknuepfung: "Schall braucht Zeit, um von der Quelle zum Mikrofon zu kommen. Zwei Mikrofone können diese Zeit messen.",
    titel: "Vorhersage: dreifacher Abstand",
    sim: "akustik",
    aufgabe: "Die Klappe knallt. Beim ersten Mikrofon startet der Kurzzeitmesser, beim zweiten stoppt er. Du hast $0{,}60\\,\\mathsf{m}$ Abstand. Sage vorher, was bei $1{,}80\\,\\mathsf{m}$ passiert. Miss dann beide Abstände.",
    ablauf: {
      vermuten: "Die Klappe knallt. Beim ersten Mikrofon startet der Kurzzeitmesser, beim zweiten stoppt er. Die Mikrofone stehen $0{,}60\\,\\mathsf{m}$ auseinander.",
      tun: [
        { titel: "Messen", text: "Schlage bei $0{,}60\\,\\mathsf{m}$ die Klappe. Stelle dann den Abstand auf $1{,}80\\,\\mathsf{m}$ und schlage sie noch einmal.", regler: ["s"], bild: "ak-zaehler" },
      ],
    },
    setup: { start: { versuch: 1, s: 0.6 }, gesperrt: [...FEST_LAUF, "medium", "temp"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Wie ändert sich die Laufzeit bei dreifachem Abstand?",
        optionen: ["Sie bleibt ungefähr gleich", "Sie wird etwa neunmal so groß", "Sie wird etwa dreimal so groß"],
        richtig: 2,
      },
      versuch: [
        { groesse: "s", wert: 1.8, tol: 0.01, beschreibung: "Die Mikrofone stehen $1{,}80\\,\\mathsf{m}$ auseinander" },
        { groesse: "geschlagen", ist: true, beschreibung: "Die Klappe ist bei diesem Abstand geschlagen" },
      ],
      begruendung: {
        frage: "Wie erklärst du deine Messung?",
        optionen: [
          "Der Knall läuft mit gleichem Tempo weiter. Für den dreifachen Weg braucht er die dreifache Zeit.",
          "Der Knall wird unterwegs immer langsamer. Für weite Wege braucht er darum viel länger.",
          "Der Knall ist beim zweiten Mikrofon leiser. Der Kurzzeitmesser braucht darum länger zum Stoppen.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Würde er langsamer, käme mehr als die dreifache Zeit heraus. Teile die große Laufzeit durch die kleine.",
          "Die Lautstärke kann die Zeit höchstens ein wenig verschieben. Teile die große Laufzeit durch die kleine.",
        ],
        erklaerung: "Teile die Laufzeit bei $1{,}80\\,\\mathsf{m}$ durch die bei $0{,}60\\,\\mathsf{m}$. Vergleiche das Ergebnis mit dem Verhältnis der Wege.",
      },
    },
    tipps: [
      "Schlag zuerst bei $0{,}60\\,\\mathsf{m}$ die Klappe und merke dir die Laufzeit.",
      "Stell den Abstand auf $1{,}80\\,\\mathsf{m}$ und schlag die Klappe noch einmal.",
      "Rechne: große Laufzeit geteilt durch kleine Laufzeit.",
    ],
    lernziel: "Du erkennst, dass die Laufzeit des Schalls proportional zum Weg ist.",
    musterloesung: { zustand: geschlagen(1.8), vorhersage: { wahl: 2, begruendung: 0 } },
  },
  {
    id: "akustik-6-c",
    anknuepfung: "Dreifacher Weg, dreifache Zeit: Der Schall hat ein festes Tempo. Wie groß ist es?",
    titel: "Messauftrag: die Schallgeschwindigkeit",
    sim: "akustik",
    messauftrag: true,
    aufgabe: "Bestimme die Schallgeschwindigkeit $c$ in Luft. Miss bei mindestens vier verschiedenen Abständen und trage auf, was du brauchst. Gib $c$ in Meter je Sekunde an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei mindestens vier verschiedenen Abständen. Schlage jedes Mal die Klappe und drücke „Messwert übernehmen“.", regler: ["s", "temp"], bild: "ak-zaehler" },
      ],
      auswerten: "Bestimme aus der Geraden die Schallgeschwindigkeit $c$ in Luft. Gib sie in $\\mathsf{\\frac{m}{s}}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du von Messung zu Messung?",
        optionen: ["den Abstand der Mikrofone", "die Temperatur der Luft", "den Stoff zwischen den Mikrofonen"],
        richtig: 0,
        erklaerung: "Du willst wissen, wie schnell der Schall in dieser Luft ist. Temperatur und Stoff sollen gleich bleiben.",
      },
      {
        frage: "Was trägst du auf, damit die Steigung die Geschwindigkeit ist?",
        optionen: ["den Abstand über der Laufzeit", "die Laufzeit über dem Abstand", "die Laufzeit über der Nummer"],
        richtig: 0,
        erklaerung: "Geschwindigkeit ist Weg je Zeit. Die Steigung ist „oben durch unten“, also muss der Weg nach oben.",
      },
    ],
    setup: { start: { versuch: 1, s: 0.5 }, gesperrt: [...FEST_LAUF, "medium"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["s-t"], ergebnisVerbergen: true, steigungVerbergen: true, ohneErklaerung: true },
    anzeigen: ["ak-zaehler"],
    ziel: { typ: "ergebnis", groesse: "c", wert: Number(schallgeschwindigkeit(0, 20).toFixed(1)), relTol: 0.04, einheit: "m/s", auswertung: "s-t", mindest: 4 },
    tipps: [
      "Verteile die Abstände weit, zum Beispiel vom kleinen Ende bis zu $2\\,\\mathsf{m}$. Schlag bei jedem Abstand die Klappe.",
      "Die Auswertung trägt den Weg in Millimetern über der Zeit in Millisekunden auf. Millimeter je Millisekunde ist dasselbe wie Meter je Sekunde. Lies an der Geraden ab, wie weit der Schall je Millisekunde kommt: Die Steigung ist $c$.",
      "Zum Beispiel: Kommen für $3\\,\\mathsf{m}$ Weg $2\\,\\mathsf{ms}$ heraus, ist $c = \\frac{3\\,\\mathsf{m}}{0{,}002\\,\\mathsf{s}} = 1500\\,\\mathsf{\\frac{m}{s}}$.",
    ],
    lernziel: "Du bestimmst die Schallgeschwindigkeit in Luft aus einer Messreihe.",
    verstaendnis: {
      frage: "Das zweite Mikrofon löst immer ein klein wenig zu spät aus. Was passiert mit der Steigung der Geraden?",
      optionen: ["Sie bleibt gleich, weil alle Zeiten gleich verschoben sind.", "Sie wird kleiner, weil alle Zeiten um dasselbe wachsen.", "Sie wird größer, weil kurze Zeiten stärker betroffen sind."],
      richtig: 0,
      erklaerung: "Ein fester Fehler verschiebt alle Punkte gleich weit. Die Gerade rutscht zur Seite, ihre Neigung bleibt. Bei einer einzelnen Messung $\\frac{s}{\\Delta t}$ würde der Fehler dagegen voll eingehen.",
    },
    kriterien: "Messunsicherheit: fester Zeitversatz am zweiten Mikrofon; Steigung statt Einzelquotient.",
    musterloesung: { messreihe: [0.5, 1, 1.5, 2].map((s, i) => geschlagen(s, 0, 20, i + 2)) },
  },
  {
    id: "akustik-7-wasser",
    anknuepfung: "In Luft kennst du das Tempo jetzt. Schall läuft aber auch durch Wasser, zum Beispiel beim Tauchen.",
    titel: "Vorhersage: Schall im Wasser",
    sim: "akustik",
    aufgabe: "Die Mikrofone stehen $1{,}50\\,\\mathsf{m}$ auseinander. Sage vorher, wie sich die Laufzeit mit Wasser statt Luft ändert. Miss in Luft mit der Klappe, dann in Wasser: Dort sind es Unterwassermikrofone, und ein Hammer schlägt auf einen eingetauchten Metallstab.",
    ablauf: {
      vermuten: "Die Mikrofone stehen $1{,}50\\,\\mathsf{m}$ auseinander. Du misst die Laufzeit erst in Luft, dann in Wasser.",
      tun: [
        { titel: "Messen", text: "Schlage in Luft die Klappe. Wähle dann beim Stoff „Wasser“ und schlage den Stab an.", regler: ["medium"], bild: "ak-zaehler" },
      ],
    },
    setup: { start: { versuch: 1, s: 1.5 }, gesperrt: [...FEST_LAUF, "s", "temp"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Wie ist die Laufzeit im Wasser?",
        optionen: ["deutlich länger als in Luft", "deutlich kürzer als in Luft", "etwa so lang wie in Luft"],
        richtig: 1,
      },
      versuch: [
        { groesse: "medium", wert: 1, tol: 0.1, beschreibung: "Zwischen den Mikrofonen ist Wasser" },
        { groesse: "geschlagen", ist: true, beschreibung: "Der Stab im Wasser ist angeschlagen" },
      ],
      begruendung: {
        frage: "Wie kann man das verstehen?",
        optionen: [
          "Wasser lässt sich kaum zusammendrücken. Ein Stoß wird darum sehr schnell weitergegeben.",
          "Wasser ist schwerer als Luft und bremst jeden Stoß. Darum kommt der Knall erst viel später an.",
          "Der Knall ist in beiden Stoffen gleich laut. Darum braucht er in beiden auch gleich lang.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Vergleiche deine beiden Messwerte: Kommt der Knall im Wasser wirklich später an?",
          "Die Lautstärke legt das Tempo nicht fest. Vergleiche deine beiden Messwerte.",
        ],
        erklaerung: "Schall ist ein Stoß, den ein Teilchen an das nächste weitergibt. Mehr Masse allein würde ihn bremsen. Wasser lässt sich aber viel schwerer zusammendrücken als Luft, und das überwiegt.",
      },
    },
    tipps: [
      "Schlag zuerst in Luft die Klappe und merke dir die Zeit.",
      "Wähle beim Stoff „Wasser“ und schlag den Stab an.",
      "Vergleiche die beiden Zeiten: Wie oft passt die kleinere in die größere?",
    ],
    lernziel: "Du weißt, dass die Schallgeschwindigkeit vom Stoff abhängt und in Wasser viel größer ist als in Luft.",
    verstaendnis: {
      frage: "Im Wasser braucht der Knall für $1{,}50\\,\\mathsf{m}$ etwa $1{,}02\\,\\mathsf{ms}$. Wie groß ist $c$ dort?",
      optionen: ["etwa $1{,}47\\,\\mathsf{\\frac{m}{s}}$", "etwa $680\\,\\mathsf{\\frac{m}{s}}$", "etwa $1470\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 2,
      erklaerung: "Teile den Weg durch die Laufzeit, nicht umgekehrt. Rechne vorher Millisekunden in Sekunden um: $1\\,\\mathsf{ms} = 0{,}001\\,\\mathsf{s}$.",
    },
    musterloesung: { zustand: geschlagen(1.5, 1), vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "akustik-8-temperatur",
    zusatz: true,
    anknuepfung: "Der Stoff zählt. Draußen ist die Luft mal eiskalt, mal heiß. Ändert das etwas am Tempo?",
    titel: "Kalte und warme Luft",
    sim: "akustik",
    aufgabe: "Die Mikrofone stehen $2{,}00\\,\\mathsf{m}$ auseinander, die Luft hat $0\\,°\\mathsf{C}$. Sage vorher, was bei $40\\,°\\mathsf{C}$ passiert, und miss beide Zeiten.",
    ablauf: {
      vermuten: "Die Mikrofone stehen $2{,}00\\,\\mathsf{m}$ auseinander. Die Luft hat $0\\,°\\mathsf{C}$, gleich sind es $40\\,°\\mathsf{C}$.",
      tun: [
        { titel: "Messen", text: "Schlage bei $0\\,°\\mathsf{C}$ die Klappe. Stelle dann $40\\,°\\mathsf{C}$ ein und schlage sie noch einmal.", regler: ["temp"], bild: "ak-zaehler" },
      ],
    },
    setup: { start: { versuch: 1, s: 2, temp: 0 }, gesperrt: [...FEST_LAUF, "s", "medium"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Wie ist die Laufzeit in warmer Luft?",
        optionen: ["etwas kürzer", "etwas länger", "genau gleich"],
        richtig: 0,
      },
      versuch: [
        { groesse: "temp", wert: 40, tol: 0.5, beschreibung: "Die Luft hat $40\\,°\\mathsf{C}$" },
        { groesse: "geschlagen", ist: true, beschreibung: "Die Klappe ist in der warmen Luft geschlagen" },
      ],
      begruendung: {
        frage: "Wie erklärst du das?",
        optionen: [
          "In warmer Luft sind die Teilchen schneller. Sie geben den Stoß rascher weiter.",
          "Warme Luft ist dicker und bremst den Stoß. Deshalb kommt er später an.",
          "Die Temperatur ändert nur die Lautstärke. Die Zeit bleibt deshalb gleich.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Vergleiche deine beiden Zeiten. Kommt der Knall in warmer Luft später?", "Vergleiche die beiden Zeiten. Sind sie wirklich gleich?"],
        erklaerung: "Die Temperatur beschreibt, wie schnell sich die Teilchen bewegen.",
      },
    },
    tipps: ["Schlag erst bei $0\\,°\\mathsf{C}$ die Klappe.", "Stell $40\\,°\\mathsf{C}$ ein und schlag noch einmal.", "Vergleiche die beiden Zeiten vollständig, angefangen bei der Stelle vor dem Komma: Welche ist kleiner?"],
    lernziel: "Du weißt, dass Schall in warmer Luft etwas schneller ist.",
    musterloesung: { zustand: geschlagen(2, 0, 40), vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "akustik-9-pegel",
    anknuepfung: "Laut heißt am Schirm: hohe Kurve. Der Schallpegelmesser macht daraus eine Zahl in Dezibel.",
    titel: "Vorhersage: doppelt so hoch",
    sim: "akustik",
    aufgabe: "Der Lautsprecher spielt mit dem Ausgang $40\\,\\%$, der Schallpegelmesser zeigt den Wert dazu. Sage vorher, was er bei $80\\,\\%$ zeigt, also bei doppelt so hoher Kurve. Stell dann um und prüfe.",
    ablauf: {
      vermuten: "Der Lautsprecher spielt mit dem Ausgang $40\\,\\%$. Gleich sind es $80\\,\\%$, also eine doppelt so hohe Kurve.",
      tun: [
        { titel: "Prüfen", text: "Merke dir den Schallpegel bei $40\\,\\%$. Stelle den Ausgang auf $80\\,\\%$ und lies den neuen Wert ab.", regler: ["u"], bild: "ak-schirm" },
      ],
    },
    setup: { start: { versuch: 0, quelle: 1, f: 440, u: 40, tb: 0.5, vd: 0.2, pegel: 1 }, gesperrt: [...FEST_BILD, "quelle", "f", "tb", "vd"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-schirm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was zeigt der Schallpegelmesser bei doppelter Amplitude?",
        optionen: ["etwa $148\\,\\mathsf{dB}$, doppelt so viel", "etwa $80\\,\\mathsf{dB}$, also $6\\,\\mathsf{dB}$ mehr", "etwa $75\\,\\mathsf{dB}$, also $1\\,\\mathsf{dB}$ mehr"],
        richtig: 1,
      },
      versuch: [{ groesse: "u", wert: 80, tol: 0.5, beschreibung: "Der Ausgang steht auf $80\\,\\%$" }],
      begruendung: {
        frage: "Wie zählt die Dezibel-Skala?",
        optionen: [
          "Sie zählt in Stufen: Jede Verdopplung der Höhe legt gleich viele Dezibel dazu.",
          "Sie wächst wie die Höhe: Doppelte Höhe der Kurve gibt doppelt so viele Dezibel.",
          "Sie folgt der Tonhöhe: Ohne neue Frequenz ändert sich die Zahl fast nicht.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Vergleiche deine zwei Werte: Ist der zweite wirklich doppelt so groß?", "Die Frequenz blieb gleich. Sieh nach, ob sich die Zahl trotzdem geändert hat."],
        erklaerung: "Jede Verdopplung der Amplitude bringt etwa $6\\,\\mathsf{dB}$ dazu. Zwei gleich laute Quellen zusammen ergeben etwa $3\\,\\mathsf{dB}$ mehr, nicht doppelt so viele Dezibel.",
      },
    },
    tipps: [
      "Lies zuerst den Wert bei $40\\,\\%$ ab und merke ihn dir.",
      "Dezibel werden nicht malgenommen wie die Höhe der Kurve. Achte darauf, was dazukommt.",
      "Stell $80\\,\\%$ ein und ziehe den alten Wert vom neuen ab.",
    ],
    lernziel: "Du weißt, dass doppelte Amplitude nicht doppelt so viele Dezibel bedeutet, und schätzt Lärm ein.",
    verstaendnis: {
      frage: "Als Grenze gelten $85\\,\\mathsf{dB}$ für $8$ Stunden. Je $3\\,\\mathsf{dB}$ mehr halbiert sich die Zeit. Wie lange ist ein Konzert mit $100\\,\\mathsf{dB}$ ohne Gehörschutz vertretbar?",
      optionen: ["etwa $15$ Minuten", "etwa $7$ Stunden", "etwa $90$ Minuten"],
      richtig: 0,
      erklaerung: "Zähle, wie oft $3\\,\\mathsf{dB}$ zwischen $85$ und $100\\,\\mathsf{dB}$ passen. So oft halbierst du die $8$ Stunden.",
    },
    kriterien: "Fehlvorstellung: Doppelter Schall heiße doppelt so viele Dezibel (60 dB und 60 dB seien 120 dB). Beurteilung mit Pegel und Dauer.",
    musterloesung: { zustand: { u: 80 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "akustik-10-intervall",
    anknuepfung: "Jetzt kannst du Frequenzen bestimmen. Manche zwei Töne klingen zusammen besonders gut. Was zeigen ihre Kurven?",
    titel: "Zwei Töne, die zusammenpassen",
    sim: "akustik",
    aufgabe: "Gestrichelt siehst du den Grundton mit $440\\,\\mathsf{Hz}$. Dein Ton ist noch derselbe. Erhöhe seine Frequenz, bis auf zwei Schwingungen des Grundtons genau drei von deinen kommen. Schalte beide Töne ein und höre sie zusammen.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Erhöhe die Frequenz, bis auf zwei Schwingungen des Grundtons ($440\\,\\mathsf{Hz}$) genau drei von deinen kommen. Höre beide Töne zusammen.", regler: ["f"], bild: "ak-schirm" },
      ],
    },
    fragen: { vorher: "Muss dein Ton dafür doppelt so hoch sein wie der Grundton, oder reicht weniger?" },
    setup: { start: { versuch: 0, quelle: 1, f: 440, u: 40, tb: 0.5, vd: 0.2, ziel: 2 }, gesperrt: [...FEST_BILD, "quelle", "u", "tb", "vd"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ak-schirm"],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "f", wert: 660, tol: 4, beschreibung: "Auf zwei Schwingungen des Grundtons kommen drei von deinen", zuViel: "Dein Ton ist zu hoch: Nach zwei Schwingungen des Grundtons hast du schon mehr als drei", zuWenig: "Dein Ton ist noch zu tief: Nach zwei Schwingungen des Grundtons hast du noch keine drei" }],
    },
    tipps: [
      "Achte auf die Stelle, an der der Grundton seine zweite Schwingung beendet. Dort soll auch deine Kurve die Mitte nach oben kreuzen.",
      "Beide Töne haben dieselbe Zeit. Die Frequenzen verhalten sich wie die Zahlen der Schwingungen.",
      "Zum Beispiel: Zu einem Grundton von $200\\,\\mathsf{Hz}$ gehören so $300\\,\\mathsf{Hz}$. Rechne ebenso mit deinem Grundton.",
    ],
    lernziel: "Du erkennst, dass Töne eines Intervalls ein einfaches Frequenzverhältnis haben.",
    verstaendnis: {
      frage: "Zum Grundton $440\\,\\mathsf{Hz}$ passt der Ton mit $660\\,\\mathsf{Hz}$. Welcher Ton passt genauso zu einem Grundton von $300\\,\\mathsf{Hz}$?",
      optionen: ["$520\\,\\mathsf{Hz}$", "$450\\,\\mathsf{Hz}$", "$600\\,\\mathsf{Hz}$"],
      richtig: 1,
      erklaerung: "Entscheidend ist nicht der Abstand in Hertz, sondern das Verhältnis: drei Schwingungen auf zwei.",
    },
    kriterien: "Fehlvorstellung: Ein Intervall sei ein fester Abstand in Hertz. Es ist ein festes Frequenzverhältnis.",
    musterloesung: { zustand: { f: 660 } },
  },
];

const ERKLAER: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "akustik-e-groessen",
    anknuepfung: "Höhe und Abstand der Berge ändern sich mit dem Ton. Beide haben einen Namen.",
    titel: "Amplitude, Periodendauer, Frequenz",
    lernziel: "Du liest Amplitude und Periodendauer ab und rechnest die Frequenz aus.",
    bloecke: [
      { typ: "text", text: "Die größte Höhe der Kurve über der Mitte heißt Amplitude. Je größer sie ist, desto lauter ist der Ton.\nDie Zeit für eine ganze Schwingung heißt Periodendauer $T$. Du findest sie als Kästchen mal Zeit je Kästchen." },
      { typ: "bild", bild: "akustik-groessen", unterschrift: "Verstelle den Ton und verfolge die orange Strecke: Sie zeigt eine Periodendauer." },
      { typ: "formel", tex: "f = \\frac{1}{T}", text: "Die Frequenz $f$ zählt die Schwingungen je Sekunde, in Hertz. Beispiel: $T = 5\\,\\mathsf{ms} = 0{,}005\\,\\mathsf{s}$ gibt $f = 200\\,\\mathsf{Hz}$. Hohe Frequenz heißt hoher Ton." },
      { typ: "bild", bild: "akustik-pegel", unterschrift: "Der Schallpegel misst die Lautstärke in Dezibel (dB). Zehn dB mehr klingen etwa doppelt so laut." },
      { typ: "merke", text: "Die Amplitude ist die größte Höhe der Kurve über der Mitte: Je größer, desto lauter. Die Periodendauer $T$ ist die Zeit für eine ganze Schwingung, am Schirm Breite in Kästchen mal Zeit je Kästchen. Die Frequenz ist $f = \\frac{1}{T}$ mit $T$ in Sekunden: Je größer, desto höher der Ton." },
      { typ: "merke", text: "Die Lautstärke misst man als Schallpegel in Dezibel (dB). Längeres Hören kann das Gehör schädigen. Bei $85\\,\\mathsf{dB}$ gelten $8$ Stunden als Grenze, je $3\\,\\mathsf{dB}$ mehr halbiert sich diese Zeit." },
    ],
    fragen: [
      {
        frage: "Eine Schwingung ist $4$ Kästchen breit, $1$ Kästchen sind $0{,}5\\,\\mathsf{ms}$. Wie groß ist $f$?",
        optionen: ["$2000\\,\\mathsf{Hz}$", "$500\\,\\mathsf{Hz}$", "$250\\,\\mathsf{Hz}$"],
        richtig: 1,
        erklaerung: "Rechne zuerst die Periodendauer aus: Kästchen mal Zeit je Kästchen, dann in Sekunden. Erst dann den Kehrwert bilden.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "akustik-e-klang",
    anknuepfung: "Flöte und Geige haben gleich viele Muster je Sekunde, aber andere Formen. Rascheln und Klatschen zeigen gar kein Muster.",
    titel: "Ton, Klang, Geräusch, Knall",
    lernziel: "Du unterscheidest Ton, Klang, Geräusch und Knall und erklärst die Klangfarbe mit Obertönen.",
    bloecke: [
      { typ: "bild", bild: "akustik-klang", unterschrift: "Wähle eine Art und vergleiche das Schwingungsbild mit den Balken der Frequenzanalyse." },
      { typ: "text", text: "Ein Ton ist eine reine Sinuskurve. Ein Klang hat dazu Obertöne: schnellere Schwingungen, die die Form ändern. Sie machen die Klangfarbe aus.\nEin Geräusch wiederholt sich nicht, ein Knall ist sehr kurz und heftig." },
      { typ: "formel", tex: "f_{n} = (n + 1) \\cdot f_{0}", text: "$f_{0}$ ist der Grundton, $f_{n}$ der $n$-te Oberton. Die Balken der Geige stehen bei $440$, $880$, $1320\\,\\mathsf{Hz}$ und so weiter: lauter Vielfache des Grundtons." },
      { typ: "text", text: "Zwei Töne, die zusammenpassen, haben ein einfaches Frequenzverhältnis: Bei der Oktave ist die Frequenz doppelt so groß ($2 : 1$), bei der Quinte anderthalbmal so groß ($3 : 2$)." },
      { typ: "merke", text: "Ton: Sinuskurve. Klang: Muster wiederholt sich, Grundton und Obertöne mit $f_{n} = (n + 1) \\cdot f_{0}$. Geräusch: kein Muster. Knall: kurzer, starker Ausschlag. Eine Oktave hat das Frequenzverhältnis $2 : 1$, eine Quinte $3 : 2$." },
      { typ: "merke", text: "Zur Lautstärke: Doppelte Amplitude sind etwa $6\\,\\mathsf{dB}$ mehr Schallpegel." },
    ],
    fragen: [
      {
        frage: "Ein Klang hat den Grundton $200\\,\\mathsf{Hz}$. Wo liegt der zweite Oberton?",
        optionen: ["$400\\,\\mathsf{Hz}$", "$600\\,\\mathsf{Hz}$", "$202\\,\\mathsf{Hz}$"],
        richtig: 1,
        erklaerung: "Setze $n = 2$ in $f_{n} = (n + 1) \\cdot f_{0}$ ein. Der erste Oberton ist schon das Doppelte.",
      },
      {
        frage: "Eine Saite klingt mit $110\\,\\mathsf{Hz}$. Welcher Ton liegt eine Oktave höher?",
        optionen: ["$165\\,\\mathsf{Hz}$", "$118\\,\\mathsf{Hz}$", "$220\\,\\mathsf{Hz}$"],
        richtig: 2,
        erklaerung: "Eine Oktave ist ein Verhältnis, kein Abstand in Hertz und auch nicht anderthalbmal so viel.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "akustik-e-schall",
    anknuepfung: "Du hast gemessen: Der Schall braucht Zeit, und im Wasser viel weniger als in Luft.",
    titel: "Wie Schall sich ausbreitet",
    lernziel: "Du erklärst die Ausbreitung des Schalls und die Messung seiner Geschwindigkeit.",
    bloecke: [
      { typ: "text", text: "Eine Stimmgabel schiebt die Luftteilchen vor sich an. Diese stoßen die nächsten an. So wandern dichte und dünne Stellen weiter, die Teilchen selbst bleiben fast am Platz. Ohne Stoff gibt es keinen Schall." },
      { typ: "bild", bild: "akustik-teilchen", unterschrift: "Schiebe die Zeit und verfolge das orange Teilchen." },
      { typ: "text", text: "Wie schnell ein Stoß weiterläuft, hängt von zwei Dingen ab. Lässt sich der Stoff schwer zusammendrücken, läuft er schneller. Muss viel Masse bewegt werden, läuft er langsamer.\nWasser ist viel schwerer als Luft, lässt sich aber noch viel schwerer zusammendrücken." },
      { typ: "formel", tex: "c = \\frac{s}{\\Delta t}", text: "Verfahren mit zwei Mikrofonen: Weg $s$ messen, Laufzeit $\\Delta t$ stoppen. Mehrere Wege und die Steigung im $s$-$\\Delta t$-Diagramm machen das Ergebnis genauer." },
      { typ: "bild", bild: "akustik-medien", unterschrift: "In Luft hängt das Tempo von der Temperatur ab, in anderen Stoffen ist es viel größer." },
      { typ: "merke", text: "Schall ist eine Folge von Stößen in einem Stoff. Seine Geschwindigkeit ist $c = \\frac{s}{\\Delta t}$. In Luft sind es bei $20\\,°\\mathsf{C}$ etwa $343\\,\\mathsf{\\frac{m}{s}}$, in Wasser etwa $1480\\,\\mathsf{\\frac{m}{s}}$, in Aluminium etwa $5100\\,\\mathsf{\\frac{m}{s}}$. Warme Luft leitet den Schall etwas schneller." },
    ],
    fragen: [
      {
        frage: "Du siehst einen Blitz und hörst den Donner $3\\,\\mathsf{s}$ später. Wie weit ist das Gewitter etwa weg?",
        optionen: ["etwa $1\\,\\mathsf{km}$", "etwa $100\\,\\mathsf{m}$", "etwa $3\\,\\mathsf{km}$"],
        richtig: 0,
        erklaerung: "Das Licht ist fast sofort da. Rechne den Weg des Schalls mit $s = c \\cdot \\Delta t$ und dem Wert für Luft.",
      },
      {
        frage: "Was zeigt die Kurve am Oszilloskop bei einem Ton in Luft?",
        optionen: ["wie sich der Druck am Mikrofon mit der Zeit ändert", "den Weg, auf dem die Luftteilchen zum Mikrofon fliegen", "wie die Luftteilchen im Raum gerade hintereinander liegen"],
        richtig: 0,
        erklaerung: "Die waagrechte Achse am Schirm ist die Zeit, kein Ort. Und die Teilchen fliegen nicht bis zum Mikrofon, sie pendeln um ihren Platz.",
      },
    ],
  },
];

const nach = (id: string): KursLevel => AKUSTIK_LEVEL.find((l) => l.id === id)!;
const erkl = (id: string): ErklaerLevel => ERKLAER.find((l) => l.id === id)!;

export const KURS: KursDef = {
  beschreibung: "Du machst Töne mit Mikrofon und Oszilloskop sichtbar und misst, wie schnell der Schall ist.",
  leitfrage: "Was steckt in einem Ton, und wie kommt er zu dir?",
  antwort: "Ein Mikrofon wandelt den Schall in eine Spannung um, und ein Oszilloskop zeichnet sie als Kurve. An ihr liest man die Lautstärke (Amplitude), die Tonhöhe (Frequenz $f = \\frac{1}{T}$) und die Klangfarbe (Form) ab. Mit zwei Mikrofonen misst man die Laufzeit: In Luft ist der Schall etwa $343\\,\\mathsf{\\frac{m}{s}}$ schnell, in Wasser viel schneller.",
  kapitel: [
    {
      id: "akustik-sichtbar",
      titel: "Schall sichtbar machen",
      lernziel: "Du stellst ein Oszilloskop ein und erkennst Lautstärke und Tonhöhe im Schwingungsbild.",
      frage: "Wie macht man einen Ton sichtbar?",
      fazit: "Am Oszilloskop zeigt die Höhe die Lautstärke und die Dichte die Tonhöhe, mit $f = \\frac{1}{T}$; doppelte Amplitude sind etwa $6\\,\\mathsf{dB}$ mehr. Offen ist, wie man eine unbekannte Frequenz genau bestimmt.",
      level: [nach("akustik-1-sichtbar"), nach("akustik-2-laut-hoch"), erkl("akustik-e-groessen"), nach("akustik-9-pegel")],
    },
    {
      id: "akustik-bilder",
      titel: "Tonhöhe und Klang",
      lernziel: "Du bestimmst eine Frequenz aus dem Schwingungsbild und unterscheidest Ton, Klang, Geräusch und Knall.",
      frage: "Woran unterscheiden sich Töne und Instrumente?",
      fazit: "Töne unterscheiden sich in der Frequenz, Instrumente in der Form der Kurve. Offen ist noch, wie schnell der Schall vom Instrument zu dir kommt.",
      level: [nach("akustik-3-gabel"), nach("akustik-10-intervall"), nach("akustik-4-klang"), erkl("akustik-e-klang")],
    },
    {
      id: "akustik-tempo",
      titel: "Wie schnell ist der Schall?",
      lernziel: "Du misst die Schallgeschwindigkeit und vergleichst verschiedene Stoffe.",
      frage: "Wie schnell ist der Schall unterwegs, und hängt das vom Stoff ab?",
      fazit: "Schall braucht in Luft etwa $3\\,\\mathsf{ms}$ für einen Meter. In Wasser ist er viel schneller, weil es sich viel schwerer zusammendrücken lässt.",
      level: [nach("akustik-5-laufzeit"), nach("akustik-6-c"), nach("akustik-7-wasser"), nach("akustik-8-temperatur"), erkl("akustik-e-schall")],
    },
  ],
};
