// Kurs „Freier Fall und Wurf“ (Jahrgang 11). Leitfrage: Fällt eine Kugel langsamer, wenn man sie wirft?
// Gedankengang: Fallen alle Körper gleich? Nach welcher Regel wächst die Fallstrecke? Was ändert der Wurf daran?
// Der Selbsttest prüft jedes Level gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { STUFEN } from "./physik";

const FEST = ["versuch", "ort", "ablesen", "video", "sperre"];
const HOEHEN = [0.4, 0.8, 1.2, 1.6, 2];
const reihe = (s: number[]) => s.map((x, i) => ({ s: x, los: 1, lauf: i + 1 }));
const BILDER = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((bild) => ({ bild }));
const wurfReihe = [0.3, 0.55, 0.8, 1.05, 1.2].map((h, i) => ({ h, los: 1, lauf: i + 1 }));
export const FALL_TREFFER = STUFEN[2]! * Math.sqrt((2 * 0.6) / 9.81);

export const FALL_LEVEL: KursLevel[] = [
  {
    id: "fall-1-masse",
    anknuepfung: "Ob eine geworfene Kugel langsamer fällt, kannst du erst beurteilen, wenn du weißt, wie eine Kugel überhaupt fällt. Fängt das bei der Masse an?",
    titel: "Schwer gegen leicht",
    sim: "fall",
    aufgabe: "Eine Holzkugel und eine zehnmal so schwere Stahlkugel sind gleich groß. Beide fallen aus $150\\,\\mathsf{cm}$. Sage vorher, wie sich die Fallzeiten unterscheiden. Lass dann nacheinander beide fallen und begründe.",
    ablauf: {
      vermuten: "Eine Holzkugel und eine zehnmal so schwere Stahlkugel sind gleich groß. Beide fallen aus $150\\,\\mathsf{cm}$.",
      tun: [
        { titel: "Fallen lassen", text: "Lass nacheinander die Holzkugel und die Stahlkugel fallen. Wähle sie bei „Körper“ und drücke „Loslassen“.", regler: ["koerper", "zl"], bild: "fa-zaehler" },
      ],
    },
    setup: { start: { versuch: 0, s: 1.5, koerper: 1 }, gesperrt: [...FEST, "s", "luft"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Die Stahlkugel ist zehnmal so schwer. Ihre Fallzeit ist …",
        optionen: ["etwa ein Zehntel so lang", "fast genauso lang", "etwa zehnmal so lang"],
        richtig: 1,
      },
      versuch: [
        { groesse: "holzFiel", ist: "ja", beschreibung: "Die Holzkugel ist gefallen", offen: "Lass auch die Holzkugel fallen" },
        { groesse: "stahlFiel", ist: "ja", beschreibung: "Die Stahlkugel ist gefallen", offen: "Lass auch die Stahlkugel fallen" },
      ],
      begruendung: {
        frage: "Wie erklärst du, was der Kurzzeitmesser zeigt?",
        optionen: [
          "Die Erde zieht die schwere Kugel stärker an. Sie ist aber auch schwerer in Bewegung zu setzen. Beides gleicht sich aus.",
          "Die Erde zieht beide Kugeln gleich stark an. Deshalb werden sie auch gleich schnell schneller.",
          "Auf dem kurzen Weg wirkt die Masse noch nicht. Erst bei großen Höhen fällt die schwere schneller.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Eine Waage zeigt für die Stahlkugel zehnmal so viel an. Die Erde zieht an ihr also stärker.",
          "Die Masse wirkt von Anfang an: als Gewichtskraft und als Trägheit. Denk an beides.",
        ],
        erklaerung: "Zehnfache Masse bedeutet zehnfache Gewichtskraft. Zugleich muss zehnmal so viel Masse beschleunigt werden. Die wenigen Tausendstel Unterschied kommen von der Luft.",
      },
    },
    tipps: [
      "Lass erst die Holzkugel fallen und merke dir die Zeit. Wähle dann die Stahlkugel und lass sie fallen.",
      "Vergleiche die beiden Anzeigen. Um wie viele Tausendstelsekunden unterscheiden sie sich?",
      "Was zeigt ein Kraftmesser bei beiden Kugeln? Und welche Kugel lässt sich auf dem Tisch leichter anschieben?",
    ],
    lernziel: "Du erkennst, dass die Fallzeit kaum von der Masse abhängt.",
    kriterien: "Fehlvorstellung: Schwere Körper fallen schneller (proportional zur Masse).",
    musterloesung: { zustand: { koerper: 0, los: 1, gesehen: 3 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "fall-2-luft",
    anknuepfung: "Holz und Stahl kommen fast gleich an. Ein Blatt Papier segelt aber gemütlich zu Boden. Gilt die Regel dann doch nicht?",
    titel: "Das Blatt Papier",
    sim: "fall",
    aufgabe: "Ziel: Das flache Blatt Papier soll aus $150\\,\\mathsf{cm}$ so schnell fallen wie die Stahlkugel. Probiere vorher aus, was beim geknüllten Blatt passiert. Am Ende hängt das flache Blatt im Auslöser und ist gefallen.",
    ablauf: {
      tun: [
        { titel: "Probieren", text: "Wähle bei „Körper“ das geknüllte Blatt und drücke „Loslassen“. Vergleiche mit der Stahlkugel, sie braucht etwa $0{,}55\\,\\mathsf{s}$.", regler: ["koerper", "zl"], bild: "fa-zaehler" },
        { titel: "Angleichen", text: "Sorge dafür, dass das flache Blatt so schnell fällt wie die Stahlkugel. Wähle am Ende das flache Blatt und drücke „Loslassen“.", regler: ["koerper", "luft", "zl"], bild: "fa-zaehler" },
      ],
    },
    setup: { start: { versuch: 0, s: 1.5, koerper: 3 }, gesperrt: [...FEST, "s"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    fragen: { vorher: "Die Stahlkugel braucht etwa $0{,}55\\,\\mathsf{s}$. Was bremst das Blatt, und wie könntest du das abstellen?" },
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "koerper", wert: 3, tol: 0.1, beschreibung: "Das flache Blatt hängt im Auslöser" },
        { groesse: "gefallen", ist: "ja", beschreibung: "Das Blatt ist gefallen", offen: "Lass das Blatt fallen" },
        { groesse: "fallzeit", wert: 0.553, tol: 0.008, beschreibung: "Es braucht so lange wie die Stahlkugel", zuViel: "Das Blatt braucht noch länger als die Stahlkugel. Etwas bremst es" },
      ],
    },
    tipps: [
      "Lass zuerst das flache Blatt fallen, dann das geknüllte. Was ist an beiden gleich, was ist anders?",
      "Die Masse ist gleich geblieben. Geändert hat sich die Fläche, gegen die die Luft drückt.",
      "Die Fallröhre lässt sich leer pumpen. Stelle „leer gepumpt“ ein, wähle das flache Blatt und lass es fallen.",
    ],
    lernziel: "Du erkennst, dass die Luft den Unterschied macht und nicht die Masse.",
    verstaendnis: {
      frage: "Warum fällt das geknüllte Blatt in Luft viel schneller als das flache?",
      optionen: [
        "Die Luft bremst es weniger, weil seine Fläche kleiner ist.",
        "Es ist schwerer geworden, weil das Papier dichter liegt.",
        "Die Erde zieht an einer Kugelform stärker als an einer Fläche.",
      ],
      richtig: 0,
      erklaerung: "Beim Knüllen bleiben Masse und Gewichtskraft gleich. Nur die Fläche, gegen die die Luft drückt, wird kleiner.",
    },
    musterloesung: { zustand: { luft: 0, los: 1 } },
  },
  {
    id: "fall-3-hoehe",
    anknuepfung: "Ohne störende Luft fallen alle Körper gleich. Dann reicht eine Stahlkugel für alle. Wie lange braucht sie aus größerer Höhe?",
    titel: "Viermal so hoch",
    sim: "fall",
    aufgabe: "Du lässt die Stahlkugel erst aus $40\\,\\mathsf{cm}$, dann aus $160\\,\\mathsf{cm}$ fallen. Sage vorher, wie sich die Fallzeit ändert. Probiere beide Höhen aus und begründe.",
    ablauf: {
      vermuten: "Du lässt die Stahlkugel erst aus $40\\,\\mathsf{cm}$, dann aus $160\\,\\mathsf{cm}$ fallen.",
      tun: [
        { titel: "Fallen lassen", text: "Lass die Kugel erst aus $40\\,\\mathsf{cm}$, dann aus $160\\,\\mathsf{cm}$ fallen. Stelle die Fallhöhe ein und drücke „Loslassen“.", regler: ["s", "zl"], bild: "fa-zaehler" },
      ],
    },
    setup: { start: { versuch: 0, s: 0.4, koerper: 0 }, gesperrt: [...FEST, "koerper", "luft"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Aus der vierfachen Höhe ist die Fallzeit …",
        optionen: ["viermal so lang", "doppelt so lang", "gleich lang"],
        richtig: 1,
      },
      versuch: [
        { groesse: "tiefFiel", ist: "ja", beschreibung: "Die Kugel ist aus $40\\,\\mathsf{cm}$ gefallen", offen: "Lass die Kugel auch aus $40\\,\\mathsf{cm}$ fallen" },
        { groesse: "hochFiel", ist: "ja", beschreibung: "Die Kugel ist aus $160\\,\\mathsf{cm}$ gefallen", offen: "Lass die Kugel auch aus $160\\,\\mathsf{cm}$ fallen" },
      ],
      begruendung: {
        frage: "Wie passt das zu dem, was die Kugel unterwegs tut?",
        optionen: [
          "Sie wird unterwegs immer schneller. Die unteren Teile der Strecke legt sie deshalb in viel kürzerer Zeit zurück.",
          "Sie fällt überall gleich schnell. Für die vierfache Strecke braucht sie deshalb viermal so lange.",
          "Sie wird unterwegs immer langsamer. Für die vierfache Strecke braucht sie deshalb weniger als viermal so lange.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Dann wäre die Zeit aus $160\\,\\mathsf{cm}$ viermal so groß wie aus $40\\,\\mathsf{cm}$. Vergleiche deine beiden Anzeigen.",
          "Eine fallende Kugel wird von der Erde dauernd weiter angezogen. Wird sie dabei wirklich langsamer?",
        ],
        erklaerung: "Die Zeit ist nur doppelt so lang, obwohl die Strecke viermal so lang ist. Die Kugel sammelt unterwegs immer mehr Tempo.",
      },
    },
    tipps: [
      "Lass aus $40\\,\\mathsf{cm}$ fallen, merke dir die Zeit und stelle dann die Höhe auf $160\\,\\mathsf{cm}$.",
      "Teile die zweite Zeit durch die erste.",
      "Du kannst die Zeitlupe einschalten und zusehen: Ist die Kugel oben so schnell wie unten?",
    ],
    lernziel: "Du erkennst, dass die Fallzeit nicht im gleichen Maß wie die Höhe wächst.",
    musterloesung: { zustand: { s: 1.6, los: 1, gesehen: 12 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "fall-4-messreihe",
    anknuepfung: "Vierfache Höhe, doppelte Zeit. Ist das Zufall oder eine Regel? Dafür brauchst du mehr als zwei Messwerte.",
    titel: "Eine Messreihe zur Fallstrecke",
    sim: "fall",
    aufgabe: "Sage zuerst vorher. Miss dann die Fallzeit bei fünf Höhen zwischen $20$ und $200\\,\\mathsf{cm}$, über den ganzen Bereich verteilt, und übernimm jeden Wert. Vergleiche im Diagramm $s$ gegen $t$ mit $s$ gegen $t^{2}$ und begründe.",
    ablauf: {
      vermuten: "Du misst gleich die Fallzeit der Stahlkugel bei fünf Höhen zwischen $20$ und $200\\,\\mathsf{cm}$.",
      tun: [
        { titel: "Messen", text: "Miss bei fünf Höhen, über $20$ bis $200\\,\\mathsf{cm}$ verteilt. Drücke je Höhe „Loslassen“, warte und drücke „Messwert übernehmen“.", regler: ["s", "zl"], bild: "fa-zaehler", bis: [
          { messung: { spalte: "s", von: 0.2, bis: 2, n: 5 }, beschreibung: "Fünf verschiedene Fallhöhen", offen: "Miss bei fünf verschiedenen Höhen und übernimm jeden Wert" },
          { messung: { spalte: "s", von: 0.2, bis: 2, n: 2, spanne: 1 }, beschreibung: "Höhen über mindestens 1 m verteilt", offen: "Deine Höhen liegen zu dicht beieinander: Zwischen der kleinsten und der größten soll mindestens $1\\,\\mathsf{m}$ liegen" },
        ] },
        { titel: "Vergleichen", text: "Vergleiche die Diagramme $s$ gegen $t$ und $s$ gegen $t^{2}$. Wo liegen die Punkte auf einer Geraden durch den Ursprung?", regler: [], bild: "auswertung" },
      ],
    },
    setup: { start: { versuch: 0, s: 0.4, koerper: 0 }, gesperrt: [...FEST, "koerper", "luft"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["s-t", "s-t2"], ergebnisVerbergen: true, steigungVerbergen: true, ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Du trägst die Fallstrecke $s$ über der Fallzeit $t$ auf. Wie liegen die Punkte?",
        optionen: ["auf einer Geraden durch den Ursprung", "auf einer Kurve, die immer steiler wird", "auf einer Kurve, die immer flacher wird"],
        richtig: 1,
      },
      versuch: [
        { messung: { spalte: "s", von: 0.2, bis: 2, n: 5 }, beschreibung: "Fünf verschiedene Fallhöhen", offen: "Miss bei fünf verschiedenen Höhen und übernimm jeden Wert" },
        { messung: { spalte: "s", von: 0.2, bis: 2, n: 2, spanne: 1 }, beschreibung: "Höhen über mindestens 1 m verteilt", offen: "Deine Höhen liegen zu dicht beieinander: Zwischen der kleinsten und der größten soll mindestens $1\\,\\mathsf{m}$ liegen" },
      ],
      begruendung: {
        frage: "Was zeigt deine Messreihe?",
        optionen: [
          "$s$ ist proportional zu $t$, denn bei $s$ gegen $t$ passt die Gerade durch den Ursprung.",
          "$s$ ist proportional zu $t^{2}$, denn bei $s$ gegen $t^{2}$ passt die Gerade durch den Ursprung.",
          "$s$ wächst immer langsamer, denn bei $s$ gegen $t$ biegen die Punkte nach unten ab.",
        ],
        richtig: 1,
        rueckmeldungen: [
          "Sieh dir bei $s$ gegen $t$ die Enden und die Mitte an: Liegen die Punkte wirklich auf der Geraden oder in einem Bogen daneben?",
          null,
          "Prüfe die Richtung des Bogens: Kommt in gleichen Zeitschritten immer weniger oder immer mehr Strecke dazu?",
        ],
      },
    },
    tipps: [
      "Verteile die Höhen über den ganzen Bereich, zum Beispiel unten, in der Mitte und oben.",
      "Für jede Höhe: einstellen, loslassen, warten, „Messwert übernehmen“.",
      "Im Reiter „Diagramm“ wählst du aus, was du aufträgst. Liegen die Punkte auf einer Geraden durch den Ursprung oder auf einer Kurve?",
    ],
    lernziel: "Du findest aus einer Messreihe, dass die Fallstrecke proportional zum Quadrat der Fallzeit ist.",
    fragen: { nachher: "Warum lässt sich mit fünf fast gleichen Höhen nicht entscheiden, welches Diagramm eine Gerade ergibt?" },
    verstaendnis: {
      frage: "Nach der Zeit $t$ ist die Kugel $20\\,\\mathsf{cm}$ gefallen. Wie weit ist sie nach der doppelten Zeit?",
      optionen: ["$40\\,\\mathsf{cm}$", "$80\\,\\mathsf{cm}$", "$160\\,\\mathsf{cm}$"],
      richtig: 1,
      erklaerung: "$s$ ist proportional zu $t^{2}$. Die doppelte Zeit gibt das Vierfache der Strecke, nicht das Doppelte und nicht das Achtfache.",
    },
    musterloesung: { messreihe: reihe(HOEHEN), vorhersage: { wahl: 1, begruendung: 1 } },
  },
  {
    id: "fall-5-g",
    anknuepfung: "Du kennst jetzt die Regel $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$. Wie groß ist $g$ wirklich? Die runde Zahl $10$ war nur ein Näherungswert.",
    titel: "Messauftrag: die Fallbeschleunigung",
    sim: "fall",
    messauftrag: true,
    aufgabe: "Bestimme die Fallbeschleunigung $g$ mit dem Fallapparat. Miss bei mindestens fünf Höhen. Die Höhe liest du an der Skala ab: Trag sie gleich ein, bevor du sie änderst. Gib dann $g$ an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei mindestens fünf Höhen. „Loslassen“, „Messwert übernehmen“, dann die Höhe an der Skala ablesen und in $\\mathsf{cm}$ eintragen, bevor du sie änderst.", regler: ["s", "zl"], bild: "fa-zaehler" },
      ],
      auswerten: "Bestimme aus der Geraden $s$ gegen $t^{2}$ die Fallbeschleunigung $g$. Gib sie in $\\mathsf{\\frac{m}{s^{2}}}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du von Messung zu Messung?",
        optionen: ["die Fallhöhe", "die Masse der Kugel", "Fallhöhe und Kugel zugleich"],
        richtig: 0,
        erklaerung: "Du untersuchst, wie die Zeit von der Höhe abhängt. Die Masse ändert die Zeit nicht, und zwei Änderungen zugleich lassen sich nicht trennen.",
      },
      {
        frage: "Welche Höhen wählst du für deine Messreihe?",
        optionen: ["fünfmal dieselbe Höhe", "weit über die Skala verteilt", "dicht beieinander um $40\\,\\mathsf{cm}$"],
        richtig: 1,
        erklaerung: "Eine Gerade lässt sich nur sicher anpassen, wenn die Punkte weit auseinander liegen. Eine einzige Höhe zeigt keinen Zusammenhang, und kurze Fallzeiten sind ungenau.",
      },
    ],
    setup: { start: { versuch: 0, s: 0.3, koerper: 0, ablesen: 1 }, gesperrt: [...FEST, "koerper", "luft"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["s-t2"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: {
      typ: "ergebnis", groesse: "g", wert: 9.81, relTol: 0.025, einheit: "m/s²", auswertung: "s-t2", mindest: 5,
      fehlwerte: [{ faktor: 0.5, meldung: "Das ist die Steigung der Geraden. Vergleiche mit $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$: Welcher Faktor steht vor $t^{2}$?" }],
    },
    tipps: [
      "Lies an der Skala die Unterkante der Kugel ab, auf den Millimeter. Verteile die Höhen weit.",
      "Die Auswertung zeigt die Steigung der Geraden. Vergleiche mit $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$.",
      "Die Steigung ist $\\frac{1}{2} \\cdot g$. Ist sie zum Beispiel $2{,}0\\,\\mathsf{\\frac{m}{s^{2}}}$, dann ist $g = 4{,}0\\,\\mathsf{\\frac{m}{s^{2}}}$.",
    ],
    lernziel: "Du bestimmst $g$ aus einer eigenen Messreihe.",
    verstaendnis: {
      frage: "Bei welcher Höhe stört ein Zeitfehler von $0{,}001\\,\\mathsf{s}$ am meisten?",
      optionen: [
        "Bei kleiner Höhe, weil die Fallzeit kurz ist.",
        "Bei großer Höhe, weil die Kugel dann schnell ist.",
        "Überall gleich, weil der Fehler immer gleich groß ist.",
      ],
      richtig: 0,
      erklaerung: "Der Fehler ist zwar immer gleich groß. Entscheidend ist aber sein Anteil an der ganzen Fallzeit, und der ist bei kurzen Zeiten am größten.",
    },
    kriterien: "Faktor 1/2 wird oft vergessen (Steigung als g angegeben). Toleranz 2,5 %.",
    musterloesung: { messreihe: reihe(HOEHEN) },
  },
  {
    id: "fall-6-planet",
    zusatz: true,
    anknuepfung: "Du hast $g$ für die Erde gemessen. Eine Station auf einem unbekannten Himmelskörper hat denselben Fallapparat.",
    titel: "Wo bist du gelandet?",
    sim: "fall",
    aufgabe: "Der Apparat steht auf dem Himmelskörper X, die Röhre ist leer gepumpt. Bestimme dort die Fallbeschleunigung aus mindestens drei Höhen.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss bei mindestens drei Höhen. „Loslassen“, „Messwert übernehmen“, dann die Höhe an der Skala ablesen und in $\\mathsf{cm}$ eintragen.", regler: ["s", "zl"], bild: "fa-zaehler" },
      ],
      auswerten: "Bestimme aus der Geraden die Fallbeschleunigung $g$ auf dem Himmelskörper X. Gib sie in $\\mathsf{\\frac{m}{s^{2}}}$ ein.",
    },
    setup: { start: { versuch: 0, s: 0.4, koerper: 0, luft: 0, ort: 1, ablesen: 1 }, gesperrt: [...FEST, "koerper", "luft"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["s-t2"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: {
      typ: "ergebnis", groesse: "g", wert: 3.71, relTol: 0.03, einheit: "m/s²", auswertung: "s-t2", mindest: 3,
      fehlwerte: [{ faktor: 0.5, meldung: "Das ist die Steigung. Die Fallbeschleunigung ist noch ein Faktor davon entfernt." }],
    },
    tipps: [
      "Gehe genauso vor wie auf der Erde.",
      "Die Steigung von $s$ gegen $t^{2}$ ist $\\frac{1}{2} \\cdot g$.",
      "Verdopple die Steigung deiner Geraden.",
    ],
    lernziel: "Du überträgst das Messverfahren auf einen anderen Ort.",
    verstaendnis: {
      frage: "Ein Körper wiegt auf der Erde $1\\,\\mathsf{kg}$. Was ändert sich auf dem Himmelskörper X?",
      optionen: ["seine Gewichtskraft", "seine Masse", "Masse und Gewichtskraft"],
      richtig: 0,
      erklaerung: "Die Masse gehört zum Körper und bleibt gleich. Die Gewichtskraft hängt davon ab, wie stark der Himmelskörper anzieht.",
    },
    musterloesung: { messreihe: reihe([0.4, 1, 1.8]) },
  },
  {
    id: "fall-7-gleichzeitig",
    anknuepfung: "Jetzt weißt du, wie eine losgelassene Kugel fällt. Nun die Leitfrage: Was passiert, wenn man sie dabei zur Seite schießt?",
    titel: "Geworfen gegen losgelassen",
    sim: "fall",
    aufgabe: "Das Gerät schießt eine Kugel waagerecht ab. Im selben Augenblick fällt aus gleicher Höhe eine zweite. Welche ist zuerst unten? Sage vorher, schieße dann und begründe.",
    ablauf: {
      vermuten: "Das Gerät schießt eine Kugel waagerecht ab. Im selben Augenblick fällt aus gleicher Höhe eine zweite.",
      tun: [
        { titel: "Schießen", text: "Drücke „Abschießen“ und beobachte, welche Kugel zuerst unten ist.", regler: ["stufe", "zl"], bild: "fa-zaehler" },
      ],
    },
    setup: { start: { versuch: 1, h: 0.8, stufe: 2, partner: 1 }, gesperrt: [...FEST, "partner", "h"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Welche Kugel ist zuerst unten?",
        optionen: ["die losgelassene Kugel", "beide gleichzeitig", "die geworfene Kugel"],
        richtig: 1,
      },
      versuch: [{ groesse: "gefallen", ist: "ja", beschreibung: "Du hast geschossen", offen: "Schieße die Kugel ab" }],
      begruendung: {
        frage: "Wie erklärst du das?",
        optionen: [
          "Nach unten werden beide gleich beschleunigt. Die Bewegung zur Seite ändert daran nichts.",
          "Die geworfene Kugel ist schneller, hat aber den längeren Weg. Beides gleicht sich immer aus.",
          "Der Schuss hält die Kugel etwas in der Luft. Das gleicht aus, dass sie schneller ist.",
        ],
        richtig: 0,
        rueckmeldungen: [
          null,
          "Probiere Stufe 3: Der Weg wird länger, die Kugel schneller. Gleicht sich das zufällig immer genau aus?",
          "Der Schuss stößt die Kugel nur zur Seite. Danach wirkt auf sie nur noch die Erde.",
        ],
        erklaerung: "Zu jeder Zeit sind beide Kugeln gleich tief, auf jeder Federstufe. Deshalb treffen sie gemeinsam auf, obwohl die Wege verschieden lang sind.",
      },
    },
    tipps: [
      "Schalte die Zeitlupe ein und schau, wie tief beide Kugeln zur gleichen Zeit sind.",
      "Probiere danach auch eine andere Federstufe.",
      "Auf beide wirkt nach dem Start nur die Gewichtskraft, nach unten. Wie fallen Körper dann, auch bei verschiedener Masse?",
    ],
    lernziel: "Du erkennst, dass die Bewegung zur Seite das Fallen nicht ändert.",
    kriterien: "Fehlvorstellung: Ein geworfener Körper bleibt länger in der Luft, je schneller er geworfen wird (waagerecht).",
    musterloesung: { zustand: { los: 1 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "fall-8-video-x",
    anknuepfung: "Nach unten verhält sich die geworfene Kugel wie eine losgelassene. Und nach rechts? Eine Videoaufnahme zeigt es Bild für Bild.",
    titel: "Videoanalyse: nach rechts",
    sim: "fall",
    aufgabe: "Eine Kamera hat den Wurf gefilmt. Alle $0{,}05\\,\\mathsf{s}$ entsteht ein Bild. Übernimm mindestens fünf Bilder, lies an der Lupe den Weg $x$ nach rechts ab und trag ihn ein. Bestimme dann die Geschwindigkeit $v_{0}$ nach rechts.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Nimm mindestens fünf Bilder. Wähle ein „Einzelbild“, drücke „Messwert übernehmen“, lies an der Lupe $x$ ab und trag den Wert in $\\mathsf{cm}$ ein.", regler: ["bild"], bild: "fa-bild" },
      ],
      auswerten: "Bestimme aus $x$ gegen $t$ die Geschwindigkeit $v_{0}$ nach rechts. Gib sie in $\\mathsf{\\frac{m}{s}}$ ein.",
    },
    setup: { start: { versuch: 1, h: 1, stufe: 1, video: 1, bild: 1 }, gesperrt: [...FEST, "h", "stufe", "partner"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["x-t"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["fa-bild"],
    ziel: { typ: "ergebnis", groesse: "v_0", wert: STUFEN[1]!, relTol: 0.03, einheit: "m/s", auswertung: "x-t", mindest: 5 },
    tipps: [
      "Stelle mit „Einzelbild“ ein Bild ein, übernimm es und trag den Wert gleich ein. Dann das nächste.",
      "In der Auswertung liegen die Punkte auf einer Geraden. Nimm ein spätes Bild: Geschwindigkeit ist Weg durch Zeit.",
      "Die Steigung von $x$ gegen $t$ ist die Geschwindigkeit. Ein Beispiel: $60\\,\\mathsf{cm}$ in $0{,}20\\,\\mathsf{s}$ sind $0{,}60\\,\\mathsf{m}$ in $0{,}20\\,\\mathsf{s}$, also $3{,}0\\,\\mathsf{\\frac{m}{s}}$.",
    ],
    lernziel: "Du erkennst, dass die Kugel nach rechts gleichförmig fliegt, und bestimmst ihre Geschwindigkeit.",
    verstaendnis: {
      frage: "Was fällt an den Abständen der Bilder nach rechts auf?",
      optionen: ["Sie sind immer gleich groß.", "Sie werden immer größer.", "Sie werden immer kleiner."],
      richtig: 0,
      erklaerung: "Nach rechts wirkt nach dem Abschuss keine Kraft. In gleichen Zeiten legt die Kugel nach rechts gleiche Strecken zurück.",
    },
    musterloesung: { messreihe: BILDER },
  },
  {
    id: "fall-9-video-y",
    anknuepfung: "Nach rechts bleibt die Kugel gleich schnell. Jetzt prüfst du am selben Film, ob sie nach unten wirklich wie im freien Fall fällt.",
    titel: "Videoanalyse: nach unten",
    sim: "fall",
    aufgabe: "Werte denselben Wurf nach unten aus: Übernimm mindestens fünf Bilder, lies an der Lupe die gefallene Strecke $y$ ab und trag sie ein. Bestimme aus $y$ gegen $t^{2}$ die Beschleunigung nach unten.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Nimm mindestens fünf Bilder. Wähle ein „Einzelbild“, drücke „Messwert übernehmen“, lies an der Lupe $y$ ab und trag den Wert in $\\mathsf{cm}$ ein.", regler: ["bild"], bild: "fa-bild" },
      ],
      auswerten: "Bestimme aus $y$ gegen $t^{2}$ die Beschleunigung nach unten. Gib sie in $\\mathsf{\\frac{m}{s^{2}}}$ ein.",
    },
    setup: { start: { versuch: 1, h: 1, stufe: 1, video: 2, bild: 1 }, gesperrt: [...FEST, "h", "stufe", "partner"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["y-t2"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["fa-bild"],
    ziel: {
      typ: "ergebnis", groesse: "g", wert: 9.81, relTol: 0.05, einheit: "m/s²", auswertung: "y-t2", mindest: 5,
      fehlwerte: [{ faktor: 0.5, meldung: "Das ist die Steigung der Geraden. Vergleiche mit der Formel für den freien Fall." }],
    },
    tipps: [
      "Nimm auch späte Bilder: Dort sind die Strecken groß und gut zu messen.",
      "Für den freien Fall gilt $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$. Hier heißt die Strecke nach unten $y$.",
      "Die Steigung der Geraden ist $\\frac{1}{2} \\cdot g$.",
    ],
    lernziel: "Du zeigst, dass die geworfene Kugel nach unten mit $g$ beschleunigt wird.",
    verstaendnis: {
      frage: "Du schießt mit doppelter Geschwindigkeit ab. Was ändert sich im Diagramm $y$ gegen $t^{2}$?",
      optionen: ["nichts, die Gerade bleibt gleich", "die Gerade wird doppelt so steil", "die Gerade wird halb so steil"],
      richtig: 0,
      erklaerung: "Die Geschwindigkeit nach rechts kommt im Fallen nicht vor. Nach unten fällt die Kugel immer gleich.",
    },
    musterloesung: { messreihe: BILDER },
  },
  {
    id: "fall-10-v0",
    anknuepfung: "Mit den beiden Bewegungen kannst du auch ohne Kamera messen. Die Feder auf Stufe 3 verrät nicht, wie schnell sie schießt.",
    titel: "Messauftrag: Wie schnell schießt das Gerät?",
    sim: "fall",
    messauftrag: true,
    aufgabe: "Bestimme die Abwurfgeschwindigkeit $v_{0}$ auf Stufe 3. Du hast Maßband und Kohlepapier. Miss bei mindestens vier Abwurfhöhen und trag jede Weite gleich ein. Die Flugzeit misst niemand: Rechne.",
    ablauf: {
      tun: [
        { titel: "Schießen", text: "Miss bei mindestens vier Abwurfhöhen. „Abschießen“, „Messwert übernehmen“, dann die Weite am Maßband ablesen und in $\\mathsf{cm}$ eintragen.", regler: ["h", "zl"], bild: "fa-zaehler" },
      ],
      auswerten: "Bestimme aus dem Diagramm die Abwurfgeschwindigkeit $v_{0}$ in $\\mathsf{\\frac{m}{s}}$. Die Flugzeit rechnest du, mit $g = 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$.",
    },
    messplan: [
      {
        frage: "Was veränderst du von Schuss zu Schuss?",
        optionen: ["die Abwurfhöhe", "die Federstufe", "Höhe und Stufe zugleich"],
        richtig: 0,
        erklaerung: "Du suchst die Geschwindigkeit einer Stufe. Wechselt die Stufe, misst du jedes Mal etwas anderes.",
      },
      {
        frage: "Was brauchst du neben der Wurfweite $w$, um $v_{0}$ zu bekommen?",
        optionen: ["die Fallzeit aus der Höhe $h$", "die Masse der Kugel in Gramm", "die Länge der gespannten Feder"],
        richtig: 0,
        erklaerung: "Nach rechts gilt: Weg gleich Geschwindigkeit mal Zeit. Masse und Federlänge kommen darin nicht vor.",
      },
    ],
    setup: { start: { versuch: 1, h: 0.8, stufe: 3 }, gesperrt: [...FEST, "stufe", "partner"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["w2-h"], ergebnisVerbergen: true, ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    ziel: { typ: "ergebnis", groesse: "v_0", wert: STUFEN[3]!, relTol: 0.03, einheit: "m/s", auswertung: "w2-h", mindest: 4 },
    tipps: [
      "Schieße bei einer Höhe, lies den Abdruck am Maßband ab und übernimm. Dann eine andere Höhe.",
      "Die Kugel fliegt so lange, wie sie fällt: $h = \\frac{1}{2} \\cdot g \\cdot t_{F}^{2}$. Nach rechts gilt $w = v_{0} \\cdot t_{F}$.",
      "Zusammen: $w^{2} = \\frac{2 \\cdot v_{0}^{2}}{g} \\cdot h$. Ist die Steigung von $w^{2}$ gegen $h$ zum Beispiel $0{,}80\\,\\mathsf{m}$, dann ist $v_{0}^{2} = \\frac{9{,}81 \\cdot 0{,}80}{2}\\,\\mathsf{\\frac{m^{2}}{s^{2}}}$.",
    ],
    lernziel: "Du bestimmst eine Abwurfgeschwindigkeit aus Wurfweite und Fallzeit.",
    fragen: { nachher: "Schieße zweimal bei derselben Höhe. Warum liegen die Abdrücke nicht genau aufeinander?" },
    verstaendnis: {
      frage: "Du misst die Höhe bis zur Tischplatte, die Kugel landet aber auf einem $5\\,\\mathsf{cm}$ hohen Buch. Was wird aus $v_{0}$?",
      optionen: [
        "Du erhältst einen zu kleinen Wert, weil die Fallzeit zu groß angesetzt ist.",
        "Du erhältst einen zu großen Wert, weil die Fallzeit zu klein angesetzt ist.",
        "Du erhältst den richtigen Wert, weil die Höhe nur die Zeit betrifft.",
      ],
      richtig: 0,
      erklaerung: "Die Kugel fliegt in Wirklichkeit kürzer als gedacht. Teilst du ihre Weite durch eine zu lange Zeit, wird die Geschwindigkeit zu klein.",
    },
    kriterien: "Streuung der Abdrücke als zufällige Unsicherheit. Häufige Fehler: Höhe in cm in die Formel einsetzen, die Steigung für die Geschwindigkeit halten.",
    musterloesung: { messreihe: wurfReihe },
  },
  {
    id: "fall-11-treffen",
    zusatz: true,
    anknuepfung: "Wer beide Bewegungen kennt, kann vorhersagen, wo die Kugel landet, ohne zu schießen.",
    titel: "Wo steht der Becher?",
    sim: "fall",
    aufgabe: "Stufe 2 schießt mit $v_{0} = 2{,}4\\,\\mathsf{\\frac{m}{s}}$. Das Gerät steht $60\\,\\mathsf{cm}$ über dem Tisch. Stelle den flachen Becher dorthin, wo die Kugel landen wird. Geschossen wird nicht.",
    ablauf: {
      tun: [
        { titel: "Rechnen", text: "Rechne, wo die Kugel landet, und stelle den Becher dorthin. $v_{0} = 2{,}4\\,\\mathsf{\\frac{m}{s}}$, Höhe über dem Tisch $60\\,\\mathsf{cm}$.", regler: ["becher"], bild: "fa-zaehler" },
      ],
    },
    setup: { start: { versuch: 1, h: 0.6, stufe: 2, sperre: 1 }, gesperrt: [...FEST, "h", "stufe", "partner", "zl"], werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["fa-zaehler"],
    fragen: { vorher: "Rechne zuerst. Stelle den Becher erst hin, wenn du eine Zahl hast." },
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "becher", wert: FALL_TREFFER, tol: 0.015, beschreibung: "Der Becher steht an der Auftreffstelle", zuViel: "Der Becher steht noch nicht an der Auftreffstelle. Rechne nach: zuerst $t_{F}$ aus $h$, dann $w$", zuWenig: "Der Becher steht noch nicht an der Auftreffstelle. Rechne nach: zuerst $t_{F}$ aus $h$, dann $w$" }],
    },
    tipps: [
      "Du brauchst zuerst die Flugzeit. Sie hängt nur von der Höhe ab.",
      "Aus $h = \\frac{1}{2} \\cdot g \\cdot t_{F}^{2}$ folgt die Flugzeit. Dann ist $w = v_{0} \\cdot t_{F}$.",
      "Setze $h = 0{,}60\\,\\mathsf{m}$ ein, nicht $60$: $t_{F} = \\sqrt{\\frac{2 \\cdot 0{,}60}{9{,}81}}\\,\\mathsf{s}$.",
    ],
    lernziel: "Du sagst die Wurfweite aus Höhe und Abwurfgeschwindigkeit voraus.",
    musterloesung: { zustand: { becher: 0.84 } },
  },
];

const ERKLAER: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "fall-e-frei",
    anknuepfung: "Holz, Stahl und sogar Papier kommen gleich an, sobald die Luft weg ist. Diese Bewegung hat einen Namen.",
    titel: "Der freie Fall",
    lernziel: "Du beschreibst, was man unter dem freien Fall versteht.",
    bloecke: [
      { typ: "text", text: "Ein Körper fällt frei, wenn nur die Erde an ihm zieht. Die Luft bremst dann nicht.\nIn einer leer gepumpten Röhre ist das so. Eine kleine Stahlkugel fällt auch in Luft beinahe frei." },
      { typ: "bild", bild: "fall-zwei", unterschrift: "In Luft bleibt die Styroporkugel zurück. Stelle die Luft aus und vergleiche." },
      { typ: "text", text: "Eine schwere Kugel wird stärker angezogen. Sie ist aber auch träger, also schwerer in Bewegung zu setzen.\nZehnfache Masse heißt zehnfache Gewichtskraft und zehnfache Trägheit. Beides wächst im selben Verhältnis und hebt sich deshalb auf." },
      { typ: "merke", text: "Freier Fall: Ohne Luftwiderstand fallen alle Körper am selben Ort gleich schnell, egal wie groß ihre Masse ist. Luft bremst leichte Körper mit großer Fläche besonders stark." },
    ],
    fragen: [
      {
        frage: "Auf dem Mond gibt es keine Luft. Dort lässt jemand einen Hammer und eine Feder gleichzeitig los. Was passiert?",
        optionen: ["Beide kommen gleichzeitig unten an.", "Der Hammer kommt deutlich früher an.", "Die Feder bleibt in der Schwebe."],
        richtig: 0,
        erklaerung: "Ohne Luft bremst nichts. Auch auf dem Mond zieht es beide nach unten, nur schwächer als auf der Erde.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "fall-e-gesetz",
    anknuepfung: "Deine Messreihe zeigt: $s$ wächst wie $t^{2}$. Woher kommt das Quadrat?",
    titel: "Das Fallgesetz",
    lernziel: "Du erklärst das Weg-Zeit-Gesetz des freien Falls mit der gleichmäßig wachsenden Geschwindigkeit.",
    bloecke: [
      { typ: "text", text: "Eine Kugel wird alle $0{,}1\\,\\mathsf{s}$ aufgenommen. Teilst du jeden Abstand durch $0{,}1\\,\\mathsf{s}$, erhältst du die Geschwindigkeit $v$ in diesem Abschnitt.\nDie Werte liegen auf einer Ursprungsgeraden: $v$ wächst in gleichen Zeiten um gleich viel. Der Zuwachs je Sekunde heißt Fallbeschleunigung $g$." },
      { typ: "bild", bild: "fall-strobo", unterschrift: "Links die Aufnahme, rechts die Geschwindigkeit über der Zeit. Alle Werte sind gerundet." },
      { typ: "text", text: "Die Gerade heißt $v = g \\cdot t$. Die Kugel startet bei null, deshalb war sie im Mittel halb so schnell wie am Ende.\nStrecke ist mittlere Geschwindigkeit mal Zeit. Das ist auch die Dreiecksfläche unter der Geraden, wie bei jeder gleichmäßig beschleunigten Bewegung, auch beim Wagen auf der Fahrbahn." },
      { typ: "formel", tex: "s = \\frac{1}{2} \\cdot g \\cdot t \\cdot t = \\frac{1}{2} \\cdot g \\cdot t^{2}", text: "$s$: Fallstrecke, $t$: Fallzeit, $g$: Fallbeschleunigung. Umgestellt: $t = \\sqrt{\\frac{2 \\cdot s}{g}}$ und $g = \\frac{2 \\cdot s}{t^{2}}$." },
      { typ: "merke", text: "Freier Fall aus der Ruhe: Geschwindigkeit $v = g \\cdot t$, Fallstrecke $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$. Die Fallbeschleunigung $g$ hängt vom Ort ab: am Pol etwas größer als am Äquator, auf dem Mond viel kleiner. Sie ist zugleich der Ortsfaktor: $F_{G} = m \\cdot g$." },
    ],
    fragen: [
      {
        frage: "Rechne mit $g \\approx 10\\,\\mathsf{\\frac{m}{s^{2}}}$. Wie weit ist eine frei fallende Kugel nach $0{,}60\\,\\mathsf{s}$ gefallen?",
        optionen: ["etwa $1{,}8\\,\\mathsf{m}$", "etwa $3{,}6\\,\\mathsf{m}$", "etwa $3{,}0\\,\\mathsf{m}$"],
        richtig: 0,
        erklaerung: "Rechne $\\frac{1}{2} \\cdot g \\cdot t^{2}$. Denk an den Faktor $\\frac{1}{2}$ und daran, die Zeit zu quadrieren.",
      },
      {
        frage: "Im $v(t)$-Diagramm eines fallenden Steins liegt eine Ursprungsgerade. Was liest du daraus ab?",
        optionen: ["Er wird in gleichen Zeiten um gleich viel schneller.", "Er fällt die ganze Zeit über gleich schnell.", "Er fällt in gleichen Zeiten immer gleich weit."],
        richtig: 0,
        erklaerung: "Im Diagramm steht die Geschwindigkeit, nicht die Strecke. Die Gerade steigt: Die Geschwindigkeit bleibt also nicht gleich.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "fall-e-wurf",
    anknuepfung: "Der Film zeigt: Nach rechts gleichmäßig, nach unten wie im freien Fall. Beides zusammen ist der waagerechte Wurf.",
    titel: "Zwei Bewegungen zugleich",
    lernziel: "Du beschreibst den waagerechten Wurf als Überlagerung zweier Bewegungen und erklärst die Bahnkurve.",
    bloecke: [
      { typ: "text", text: "Der waagerechte Wurf besteht aus zwei Bewegungen, die sich nicht stören. Man nennt das Überlagerung.\nNach rechts bleibt die Geschwindigkeit $v_{0}$. Nach unten läuft der freie Fall." },
      { typ: "bild", bild: "fall-wurf", unterschrift: "Grün: nach rechts gleiche Abstände. Orange: nach unten wachsende Abstände." },
      { typ: "formel", tex: "\\begin{gathered} x = v_{0} \\cdot t \\qquad y = \\frac{1}{2} \\cdot g \\cdot t^{2} \\\\ v_{x} = v_{0} \\qquad v_{y} = g \\cdot t \\end{gathered}", text: "$x$: Weg nach rechts, $y$: gefallene Strecke, $v_{x}$ und $v_{y}$: Geschwindigkeit nach rechts und nach unten. Alle gehören zur selben Zeit $t$." },
      { typ: "bild", bild: "fall-wurf-tv", unterschrift: "Die beiden Geschwindigkeiten über der Zeit" },
      { typ: "formel", tex: "t_{F} = \\sqrt{\\frac{2 \\cdot h}{g}} \\qquad w = v_{0} \\cdot t_{F}", text: "$t_{F}$: Flugzeit, $h$: Abwurfhöhe, $w$: Wurfweite. Beispiel: Aus $h = 0{,}45\\,\\mathsf{m}$ dauert der Flug etwa $0{,}30\\,\\mathsf{s}$, mit $v_{0} = 2{,}0\\,\\mathsf{\\frac{m}{s}}$ sind das etwa $0{,}61\\,\\mathsf{m}$." },
      { typ: "merke", text: "Waagerechter Wurf: nach rechts gleichförmig ($v_{x} = v_{0}$, $x = v_{0} \\cdot t$), nach unten freier Fall ($v_{y} = g \\cdot t$, $y = \\frac{1}{2} \\cdot g \\cdot t^{2}$). Die Bahn ist eine Parabel. Die Flugzeit $t_{F} = \\sqrt{\\frac{2 \\cdot h}{g}}$ hängt nur von der Höhe $h$ ab, die Wurfweite $w = v_{0} \\cdot t_{F}$ auch von der Abwurfgeschwindigkeit $v_{0}$." },
    ],
    fragen: [
      {
        frage: "Aus gleicher Höhe wird eine Kugel doppelt so schnell waagerecht abgeschossen. Was verdoppelt sich?",
        optionen: ["die Wurfweite", "die Flugzeit", "Wurfweite und Flugzeit"],
        richtig: 0,
        erklaerung: "Die Flugzeit folgt nur aus der Höhe. In derselben Zeit kommt die schnellere Kugel weiter nach rechts.",
      },
      {
        frage: "Du schießt doppelt so schnell waagerecht ab. Was ändert sich im Diagramm von $v_{y}$ über $t$?",
        optionen: ["Die Gerade wird doppelt so steil.", "Die Gerade beginnt weiter oben.", "Die Gerade bleibt dieselbe."],
        richtig: 2,
        erklaerung: "Die Abwurfgeschwindigkeit zeigt nur zur Seite. Nach unten startet die Kugel weiter aus der Ruhe und wird wie beim freien Fall schneller.",
      },
    ],
  },
];

const L = (id: string) => FALL_LEVEL.find((l) => l.id === id)!;
const E = (id: string) => ERKLAER.find((l) => l.id === id)!;

export const KURS: KursDef = {
  beschreibung: "Fallapparat und Abschussgerät: vom freien Fall zum waagerechten Wurf.",
  leitfrage: "Fällt eine Kugel langsamer, wenn man sie wirft?",
  antwort: "Nein. Eine waagerecht abgeschossene Kugel fällt nach unten genauso wie eine losgelassene, und beide sind aus gleicher Höhe gleichzeitig unten. Nach unten ist es der freie Fall mit $g \\approx 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$, zur Seite fliegt sie gleichmäßig weiter. Das gilt, solange die Luft kaum bremst.",
  kapitel: [
    {
      id: "fall-fallen", titel: "Wie fallen Körper?",
      lernziel: "Du erkennst, dass ohne Luftwiderstand alle Körper gleich fallen.",
      frage: "Fällt ein schwerer Körper schneller als ein leichter?",
      fazit: "Nein: Ohne Luftwiderstand fallen alle Körper gleich, denn die Luft macht den Unterschied. Offen ist, wie die Fallstrecke mit der Zeit wächst.",
      level: [L("fall-1-masse"), L("fall-2-luft"), E("fall-e-frei")],
    },
    {
      id: "fall-gesetz", titel: "Das Gesetz des Fallens",
      lernziel: "Du findest das Weg-Zeit-Gesetz und bestimmst die Fallbeschleunigung.",
      frage: "Nach welcher Regel wächst die Fallstrecke mit der Zeit?",
      fazit: "Die Strecke wächst mit dem Quadrat der Zeit: $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$. Auf der Erde ist $g \\approx 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$. Offen ist, was ein Wurf daran ändert.",
      level: [L("fall-3-hoehe"), L("fall-4-messreihe"), E("fall-e-gesetz"), L("fall-5-g"), L("fall-6-planet")],
    },
    {
      id: "fall-wurf", titel: "Der waagerechte Wurf",
      lernziel: "Du beschreibst den Wurf als zwei Bewegungen und misst damit eine Abwurfgeschwindigkeit.",
      frage: "Ändert der Wurf etwas am Fallen?",
      fazit: "Nach unten ist der Wurf ein freier Fall, nach rechts eine gleichförmige Bewegung. Damit kannst du Geschwindigkeiten messen und Treffer vorhersagen.",
      level: [L("fall-7-gleichzeitig"), L("fall-8-video-x"), L("fall-9-video-y"), E("fall-e-wurf"), L("fall-10-v0"), L("fall-11-treffen")],
    },
  ],
};
