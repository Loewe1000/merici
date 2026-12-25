// Zwei Kurse auf derselben Fahrbahn (Jahrgang 11): „Bewegungen“ (gleichförmig, beschleunigt, Diagramme, Bremsweg, Ankunft; KURS)
// und „Kraft und Energie“ (Grundgleichung, unbekannte Masse, Energie messen; KURS_KRAFT).
// Der Selbsttest prüft jedes Level gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { G, M0, KLOTZ } from "./physik";

const VERSTECKT = ["versuch", "zwei", "kippen", "klotz", "halt", "sensor", "energie", "diagramm", "blatt", "v0weg"];
/** Zeit bis 1,20 m beim Vorhersage-Level (Zugstück 20 g, Zusatzmasse 80 g) */
export const ANKUNFT_T = Math.sqrt((2 * 1.2 * (M0 + 0.08 + 0.02)) / (0.02 * G));
const A20 = (0.02 * G) / 0.25;
const A30 = (0.03 * G) / 0.25;
const A_PROBE = (0.04 * G) / 0.26;

export const FAHRBAHN_LEVEL: KursLevel[] = [
  {
    id: "fahrbahn-1-gleiten",
    titel: "Vorhersage: doppelter Weg",
    sim: "fahrbahn",
    anknuepfung: "Ein Wagen soll vorhersagbar ankommen. Fang am einfachsten Fall an: Nichts zieht, und fast nichts bremst.",
    aufgabe: "Der Gleiter wird angestoßen. Lichtschranke 1 steht bei $40\\,\\mathsf{cm}$. Lichtschranke 2 soll bei $80\\,\\mathsf{cm}$ stehen. Sage vorher, wann er dort ankommt. Stelle sie dann mit dem Regler „Schranke“ auf und prüfe.",
    ablauf: {
      vermuten: "Der Gleiter wird angestoßen. Lichtschranke 1 steht bei $40\\,\\mathsf{cm}$, Lichtschranke 2 soll bei $80\\,\\mathsf{cm}$ stehen.",
      tun: [
        { titel: "Prüfen", text: "Stelle die Schranke 2 auf $80\\,\\mathsf{cm}$. Lass den Gleiter fahren und lies beide Zeiten ab.", regler: ["s2"], bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 0, zwei: 1, s1: 0.4, s2: 0.5, v0: 0.4, diagramm: 1 }, gesperrt: [...VERSTECKT, "s1", "v0"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["fb-zeit", "fb-diagramm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Die zweite Zeit (bis $80\\,\\mathsf{cm}$) ist im Vergleich zur ersten (bis $40\\,\\mathsf{cm}$) …",
        optionen: ["etwa doppelt so groß", "mehr als doppelt so groß", "weniger als doppelt so groß"],
        richtig: 0,
      },
      versuch: [{ groesse: "s2", wert: 0.8, tol: 0.001, beschreibung: "Schranke 2 steht bei $80\\,\\mathsf{cm}$" }],
      begruendung: {
        frage: "Wie erklärst du, was das Zeitmessgerät zeigt?",
        optionen: [
          "Nichts zieht und fast nichts bremst, also bleibt der Gleiter gleich schnell.",
          "Der Anstoß wirkt unterwegs weiter und macht den Gleiter immer schneller.",
          "Ohne Zug wird der Gleiter unterwegs langsamer, weil die Kraft ausgeht.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Der Anstoß dauert nur kurz. Vergleiche die beiden Zeiten: Wächst der Gleiter wirklich?", "Sieh im Diagramm nach: Wird die Linie unterwegs flacher?"],
        erklaerung: "Doppelter Weg, doppelte Zeit, und die Linie ist gerade: Ohne Zug und Bremse ändert sich das Tempo nicht.",
      },
    },
    tipps: [
      "Lass den Versuch laufen und lies beide Zeiten ab.",
      "Vergleiche: Wie oft passt die erste Zeit in die zweite?",
      "Schiebe die Schranke 2 auf $80\\,\\mathsf{cm}$, lass den Gleiter fahren und teile die zweite Zeit durch die erste.",
    ],
    lernziel: "Du erkennst: Ohne Antrieb und ohne Reibung bleibt die Geschwindigkeit gleich.",
    kriterien: "Fehlvorstellung: Ein Körper braucht eine Kraft, um sich weiterzubewegen. Hier wird gezeigt, dass er ohne Kraft weitergleitet.",
    musterloesung: { zustand: { s2: 0.8 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "fahrbahn-2-geschwindigkeit",
    zusatz: true,
    titel: "Wie schnell ist er?",
    sim: "fahrbahn",
    anknuepfung: "Der Gleiter bleibt gleich schnell. Wie schnell ist er bei einem anderen Anstoß?",
    aufgabe: "Miss die Zeit bis zur Schranke an mindestens vier Orten. Übernimm jeden Wert, lies die Steigung der Geraden ab und gib die Geschwindigkeit $v$ an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Stelle die Schranke an mindestens vier Orte. Lass jedes Mal fahren und drücke „Messwert übernehmen“.", regler: ["s2"], bild: "fb-zeit" },
      ],
      auswerten: "Lies die Steigung der Geraden ab und gib die Geschwindigkeit $v$ in $\\mathsf{\\frac{m}{s}}$ ein.",
    },
    setup: { start: { versuch: 0, s2: 0.3, v0: 0.35, v0weg: 1, blatt: 0 }, gesperrt: [...VERSTECKT, "v0"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["s-t"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit"],
    ziel: { typ: "ergebnis", groesse: "v", wert: 0.35, relTol: 0.03, einheit: "m/s", auswertung: "s-t", mindest: 4 },
    tipps: [
      "Verschiebe die Schranke, lass den Gleiter fahren und übernimm den Wert.",
      "Bei gleichförmiger Bewegung gilt $s = v \\cdot t$. In $s$ gegen $t$ ist $v$ die Steigung.",
      "Lies die Steigung unter dem Diagramm ab. Sie steht in $\\mathsf{\\frac{m}{s}}$, genau die Einheit von $v$.",
    ],
    lernziel: "Du bestimmst die Geschwindigkeit als Steigung im Weg-Zeit-Diagramm.",
    musterloesung: { messreihe: [0.3, 0.5, 0.7, 0.9].map((s2) => ({ s2 })) },
  },
  {
    id: "fahrbahn-3-schief",
    zusatz: true,
    titel: "Fehlersuche: er wird schneller",
    sim: "fahrbahn",
    anknuepfung: "Ohne Antrieb soll der Gleiter gleich schnell bleiben. Hier tut er das nicht.",
    aufgabe: "Nichts zieht, trotzdem braucht der Gleiter für den zweiten Abschnitt weniger Zeit als erwartet. Finde die Ursache und behebe sie.",
    ablauf: {
      tun: [
        { titel: "Fehler beheben", text: "Nichts zieht, trotzdem braucht der Gleiter für den zweiten Abschnitt weniger Zeit als erwartet. Finde die Ursache und behebe sie.", bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 0, zwei: 1, kippen: 1, s1: 0.4, s2: 0.8, v0: 0.3, neigung: 0.6 }, gesperrt: [...VERSTECKT, "s1", "s2"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "fehlersuche",
      bedingungen: [{ groesse: "neigung", wert: 0, tol: 0.001, beschreibung: "Der Gleiter wird nicht mehr schneller" }],
      ursache: {
        frage: "Was war los?",
        optionen: ["Die Bahn war in Fahrtrichtung geneigt.", "Der Anstoß war zu schwach eingestellt.", "Das Luftpolster hat zu stark gebremst."],
        richtig: 0,
        erklaerung: "Ein schwacher Anstoß macht den Gleiter nur langsamer, nicht schneller. Bremsen macht ihn langsamer. Nur ein Gefälle beschleunigt ohne Antrieb.",
      },
    },
    tipps: [
      "Vergleiche die Zeiten: Schranke 2 ist doppelt so weit wie Schranke 1.",
      "Was kann einen Gleiter beschleunigen, wenn kein Faden zieht?",
      "Stelle die Neigung auf $0{,}0°$ und vergleiche die beiden Zeiten erneut.",
    ],
    lernziel: "Du erkennst: Auf einer waagerechten Bahn ohne Antrieb bleibt die Geschwindigkeit gleich.",
    musterloesung: { zustand: { neigung: 0 }, ursache: 0 },
  },
  {
    id: "fahrbahn-5-zug",
    titel: "Vorhersage: vierfacher Weg",
    sim: "fahrbahn",
    anknuepfung: "Jetzt zieht ständig etwas: Ein Faden läuft über eine Rolle zu einem hängenden Massestück.",
    aufgabe: "Der Gleiter startet aus der Ruhe. Schranke 1 steht bei $20\\,\\mathsf{cm}$, Schranke 2 soll bei $80\\,\\mathsf{cm}$ stehen. Sage vorher, wie groß die zweite Zeit ist, und prüfe.",
    ablauf: {
      vermuten: "Der Gleiter startet aus der Ruhe, ein Faden mit Massestück zieht. Schranke 1 steht bei $20\\,\\mathsf{cm}$, Schranke 2 soll bei $80\\,\\mathsf{cm}$ stehen.",
      tun: [
        { titel: "Prüfen", text: "Stelle die Schranke 2 auf $80\\,\\mathsf{cm}$. Lass den Gleiter fahren und lies beide Zeiten ab.", regler: ["s2"], bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 1, zwei: 1, s1: 0.2, s2: 0.4, mz: 0.02, zu: 0.03, diagramm: 1 }, gesperrt: [...VERSTECKT, "s1", "mz", "zu"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["fb-zeit", "fb-diagramm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Der Weg ist viermal so lang. Die Zeit ist dann etwa …",
        optionen: ["viermal so groß", "doppelt so groß", "dreimal so groß"],
        richtig: 1,
      },
      versuch: [{ groesse: "s2", wert: 0.8, tol: 0.001, beschreibung: "Schranke 2 steht bei $80\\,\\mathsf{cm}$" }],
      begruendung: {
        frage: "Wie erklärst du die Zeiten?",
        optionen: [
          "Der Gleiter wird immer schneller. Die hinteren Wegstücke legt er darum in kürzerer Zeit zurück.",
          "Der Gleiter bleibt gleich schnell. Für den vierfachen Weg braucht er dreimal so lange, weil er anläuft.",
          "Die Kraft des Fadens wächst unterwegs. Deshalb braucht er für den ganzen Weg viermal so lange.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Vergleiche die Linie im Diagramm mit der vom ersten Versuch. Ist sie gerade?", "Am Faden hängt die ganze Zeit dasselbe Massestück. Und lies die Zeiten noch einmal ab."],
        erklaerung: "Vierfacher Weg, doppelte Zeit, und die Linie ist gekrümmt: Der Gleiter wird unterwegs schneller.",
      },
    },
    tipps: [
      "Lass den Versuch laufen und vergleiche beide Zeiten.",
      "Die Linie im Weg-Zeit-Diagramm ist gekrümmt. Was bedeutet das für die Geschwindigkeit?",
      "Stelle die Schranke 2 auf $80\\,\\mathsf{cm}$ und teile ihre Zeit durch die Zeit von Schranke 1.",
    ],
    lernziel: "Du erkennst, dass bei ständigem Zug die Zeit nicht im selben Maß wie der Weg wächst.",
    kriterien: "Fehlvorstellung: Bei Beschleunigung gelte s proportional zu t. Hier widerlegt der Versuch das.",
    musterloesung: { zustand: { s2: 0.8 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "fahrbahn-7-tempo",
    titel: "Messreihe: Geschwindigkeit und Zeit",
    sim: "fahrbahn",
    anknuepfung: "Vierfacher Weg, doppelte Zeit: Der Gleiter wird immer schneller. Aber wie wächst seine Geschwindigkeit?",
    aufgabe: "Aus der Verdunkelungszeit berechnet die Tabelle $v = \\frac{b}{\\Delta t}$ mit $b = 2\\,\\mathsf{cm}$. Miss an vier Orten. Die Steigung in $v$ gegen $t$ heißt **Beschleunigung** $a$: So viel wächst $v$ in jeder Sekunde. Bestimme $a$.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Stelle die Schranke an vier Orte. Lass jedes Mal fahren und drücke „Messwert übernehmen“. Die Tabelle berechnet $v$.", regler: ["s2"], bild: "fb-zeit" },
      ],
      auswerten: "Bestimme aus der Geraden $v$ gegen $t$ die Beschleunigung $a$. Gib sie in $\\mathsf{\\frac{m}{s^2}}$ ein.",
    },
    setup: { start: { versuch: 1, s2: 0.2, mz: 0.03, zu: 0.02, blatt: 2 }, gesperrt: [...VERSTECKT, "mz", "zu"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["v-t"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit"],
    ziel: { typ: "ergebnis", groesse: "a", wert: A30, relTol: 0.05, einheit: "m/s²", auswertung: "v-t", mindest: 4 },
    tipps: [
      "Verschiebe die Schranke: Wie ändern sich $t$ und $v$?",
      "Verschiebe die Schranke an vier Orte, lass jedes Mal fahren und übernimm den Wert.",
      "Die Steigung der Geraden im Diagramm $v$ gegen $t$ ist die Beschleunigung.",
    ],
    lernziel: "Du bestimmst a als Steigung im Geschwindigkeit-Zeit-Diagramm.",
    musterloesung: { messreihe: [0.2, 0.4, 0.6, 0.8].map((s2) => ({ s2 })) },
  },
  {
    id: "fahrbahn-6-weg-zeit",
    titel: "Messauftrag: die Beschleunigung",
    sim: "fahrbahn",
    messauftrag: true,
    anknuepfung: "Aus der Fläche folgt $s = \\frac{1}{2} a t^{2}$. Prüfe jetzt am Versuch, ob der Weg wirklich so mit der Zeit wächst.",
    aufgabe: "Wie groß ist die Beschleunigung $a$ bei diesem Aufbau? Prüfe mit eigenen Messungen, ob $s = \\frac{1}{2} a t^{2}$ passt, und bestimme daraus $a$. Die Zeit liest du selbst am Gerät ab.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Stelle die Schranke an mindestens vier Orte. Lass fahren, drücke „Messwert übernehmen“ und trag die am Gerät abgelesene Zeit ein.", regler: ["s2"], bild: "fb-zeit" },
      ],
      auswerten: "Prüfe, ob $s = \\frac{1}{2} a t^{2}$ passt, und bestimme aus der Geraden $a$. Gib $a$ in $\\mathsf{\\frac{m}{s^2}}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du bei deinen Messungen?",
        optionen: ["den Ort der Schranke, die Massen bleiben", "die Masse am Faden, der Ort bleibt", "Ort und Masse am Faden zugleich"],
        richtig: 0,
        erklaerung: "Gesucht ist, wie der Weg mit der Zeit wächst. Ändert sich eine Masse, ändert sich die Beschleunigung, und die Messungen passen nicht zusammen.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit eine Gerade entstehen kann?",
        optionen: ["$s$ gegen $t$", "$s$ gegen $t^{2}$", "$s^{2}$ gegen $t$"],
        richtig: 1,
        erklaerung: "Eine Gerade entsteht nur, wenn die beiden aufgetragenen Größen proportional sind. Sieh in $s = \\frac{1}{2} a t^{2}$ nach, welche das sind.",
      },
    ],
    setup: { start: { versuch: 1, s2: 0.2, mz: 0.02, zu: 0.03, blatt: 4 }, gesperrt: [...VERSTECKT, "mz", "zu"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["s-t2"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit"],
    ziel: { typ: "ergebnis", groesse: "a", wert: A20, relTol: 0.03, einheit: "m/s²", auswertung: "s-t2", mindest: 4, fehlwerte: [{ faktor: 0.5, meldung: "Das ist die Steigung. Sie ist nur die Hälfte von $a$, denn $s = \\frac{1}{2} a t^{2}$." }] },
    tipps: [
      "Verschiebe die Schranke, lass fahren, lies die Zeit ab und übernimm den Wert. Verteile die Orte über die ganze Bahn.",
      "Aus $s = \\frac{1}{2} a t^{2}$ folgt: Im Diagramm $s$ gegen $t^{2}$ liegt eine Ursprungsgerade mit der Steigung $k$.",
      "Die Steigung $k$ ist $\\frac{a}{2}$. Verdopple sie.",
    ],
    lernziel: "Du weist gleichmäßig beschleunigte Bewegung nach und bestimmst a aus s gegen t².",
    fragen: { nachher: "Ein Zeitfehler von wenigen Tausendstelsekunden kommt immer vor. Welche deiner Messungen macht er unsicherer, die mit dem kurzen oder die mit dem langen Weg? Begründe." },
    verstaendnis: {
      frage: "Ein Gleiter startet aus der Ruhe und wird gleichmäßig schneller. Nach $1\\,\\mathsf{s}$ hat er $0{,}30\\,\\mathsf{m}$ geschafft. Wie weit ist er nach $3\\,\\mathsf{s}$?",
      optionen: ["$0{,}90\\,\\mathsf{m}$", "$2{,}70\\,\\mathsf{m}$", "$1{,}80\\,\\mathsf{m}$"],
      richtig: 1,
      erklaerung: "Dreifache Zeit heißt neunfacher Weg, weil $s$ mit $t^{2}$ wächst. Die anderen Werte rechnen mit dem Faktor drei oder sechs.",
    },
    musterloesung: { messreihe: [0.2, 0.4, 0.6, 0.8].map((s2) => ({ s2 })) },
  },
  {
    id: "fahrbahn-18-bremsweg",
    titel: "Vorhersage: der Bremsweg",
    sim: "fahrbahn",
    anknuepfung: "Bisher wurde der Gleiter schneller. Im Verkehr zählt oft das Gegenteil: Wie weit kommt etwas noch, wenn es gleichmäßig langsamer wird?",
    aufgabe: "Jetzt geht es bergauf: Der Hang bremst gleichmäßig. Mit dem Anstoß $0{,}30\\,\\mathsf{\\frac{m}{s}}$ kehrt der Gleiter nach etwa $26\\,\\mathsf{cm}$ um. Sage vorher, wo er bei $0{,}60\\,\\mathsf{\\frac{m}{s}}$ umkehrt. Stelle den Anstoß ein und prüfe im Diagramm.",
    ablauf: {
      vermuten: "Der Hang bremst gleichmäßig. Mit dem Anstoß $0{,}30\\,\\mathsf{\\frac{m}{s}}$ kehrt der Gleiter nach etwa $26\\,\\mathsf{cm}$ um. Gleich sind es $0{,}60\\,\\mathsf{\\frac{m}{s}}$.",
      tun: [
        { titel: "Prüfen", text: "Stelle den Anstoß auf $0{,}60\\,\\mathsf{\\frac{m}{s}}$. Lass fahren und suche im Diagramm, wo der Gleiter umkehrt.", regler: ["v0"], bild: "fb-diagramm" },
      ],
    },
    setup: { start: { versuch: 0, kippen: 1, neigung: -1, v0: 0.3, s2: 0.2, diagramm: 1 }, gesperrt: [...VERSTECKT, "neigung", "s2"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["fb-zeit", "fb-diagramm"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Bei doppelt so starkem Anstoß liegt der Umkehrpunkt bei etwa …",
        optionen: ["$52\\,\\mathsf{cm}$", "$105\\,\\mathsf{cm}$", "$78\\,\\mathsf{cm}$"],
        richtig: 1,
      },
      versuch: [{ groesse: "v0", wert: 0.6, tol: 0.001, beschreibung: "Der Anstoß steht auf $0{,}60\\,\\mathsf{\\frac{m}{s}}$" }],
      begruendung: {
        frage: "Wie erklärst du den Umkehrpunkt?",
        optionen: [
          "Er braucht doppelt so lange bis zum Stillstand und ist dabei im Mittel doppelt so schnell.",
          "Doppeltes Tempo hält nur doppelt so lange vor, deshalb wird auch nur der Weg doppelt so lang.",
          "Der Hang bremst einen schnellen Gleiter schwächer, deshalb kommt er unerwartet weit hinauf.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Der Weg hängt nicht nur von der Zeit ab. Wie schnell ist der Gleiter während dieser Zeit?", "Die Neigung bleibt gleich. Vergleiche, wie lange beide Anstöße bis zur Umkehr brauchen."],
        erklaerung: "Doppeltes Tempo, doppelte Bremszeit und doppeltes mittleres Tempo: Der Bremsweg wird viermal so lang.",
      },
    },
    tipps: [
      "Lass den Versuch laufen und suche im Diagramm den höchsten Punkt.",
      "Weg ist mittlere Geschwindigkeit mal Zeit. Was ändert sich beides beim stärkeren Anstoß?",
      "Stelle den Anstoß auf $0{,}60\\,\\mathsf{\\frac{m}{s}}$, lass fahren und teile den neuen Umkehrort durch $26\\,\\mathsf{cm}$.",
    ],
    lernziel: "Du erkennst: Bei doppelter Geschwindigkeit wird der Bremsweg viermal so lang.",
    kriterien: "Fehlvorstellung: Der Bremsweg wachse im gleichen Maß wie die Geschwindigkeit.",
    musterloesung: { zustand: { v0: 0.6 }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "fahrbahn-9-kraft",
    titel: "Kontrollexperiment: Kraft und Beschleunigung",
    sim: "fahrbahn",
    anknuepfung: "Ein Faden mit Massestück macht den Gleiter gleichmäßig schneller. Seine Beschleunigung $a$ folgt aus Ort und Zeit. Wovon hängt $a$ ab? Ändere zuerst nur die Kraft.",
    aufgabe: "Die antreibende Kraft ist die Gewichtskraft des Zugstücks, $F = m_{Z} \\cdot g$. Sage vorher, wie $a$ von ihr abhängt. Miss dann vier Zugstücke. Die Gesamtmasse (Gleiter, Zusatz, Zugstück) soll gleich bleiben: Lege vom Gleiter weg, was du anhängst.",
    ablauf: {
      vermuten: "Am Gleiter zieht das Zugstück mit $F = m_{Z} \\cdot g$. Gleich änderst du das Zugstück, die Gesamtmasse (Gleiter, Zusatz, Zugstück) bleibt gleich.",
      tun: [
        { titel: "Messen", text: "Miss vier Zugstücke. Die Gesamtmasse bleibt gleich, lege vom Zusatz weg, was du anhängst. Lass jedes Mal fahren und übernimm den Wert.", regler: ["mz", "zu"], bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 1, s2: 0.8, mz: 0.01, zu: 0.04, blatt: 3, sensor: 1 }, gesperrt: [...VERSTECKT, "s2"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["a-F"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit", "fb-kraft"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Das Zugstück wird doppelt so schwer, die Gesamtmasse bleibt gleich. Die Beschleunigung ist dann …",
        optionen: ["etwa doppelt so groß", "etwa viermal so groß", "nur wenig größer"],
        richtig: 0,
      },
      versuch: [{ messung: { spalte: "F", n: 4, konstant: ["mges"] }, beschreibung: "Vier antreibende Kräfte bei gleicher Gesamtmasse stehen in der Tabelle" }],
      begruendung: {
        frage: "Was zeigt das Diagramm $a$ gegen $F$?",
        optionen: [
          "Eine Ursprungsgerade: Jedes Newton mehr bringt gleich viel.",
          "Eine Gerade mit Achsenabschnitt: Ein Teil der Kraft verpufft.",
          "Eine immer flachere Kurve: Mehr Kraft bringt immer weniger.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Verlängere die Gerade nach links. Wo trifft sie die senkrechte Achse?", "Vergleiche, wie viel $a$ vom ersten zum zweiten Punkt wächst und wie viel vom dritten zum vierten."],
        erklaerung: "Die Punkte liegen auf einer Geraden durch den Nullpunkt. Verdoppelt sich $F$, verdoppelt sich $a$.",
      },
    },
    tipps: [
      "Gesamtmasse am Start: $200\\,\\mathsf{g}$ Gleiter, $40\\,\\mathsf{g}$ Zusatz und $10\\,\\mathsf{g}$ am Faden.",
      "Hängst du $10\\,\\mathsf{g}$ mehr an, nimm $10\\,\\mathsf{g}$ vom Gleiter.",
      "Nimm zum Beispiel $15\\,\\mathsf{g}$ am Faden und $35\\,\\mathsf{g}$ Zusatz, dann so weiter.",
    ],
    lernziel: "Du erkennst: Bei gleicher Masse ist die Beschleunigung proportional zur antreibenden Kraft.",
    fragen: { nachher: "Teile bei zwei Zeilen $F$ durch $a$. Was fällt dir auf, und zu welcher Spalte passt die Zahl? Zeigt der Kraftsensor am Gleiter so viel wie $F$?" },
    verstaendnis: {
      frage: "Warum hast du beim Verändern der antreibenden Kraft die Zusatzmasse angepasst?",
      optionen: [
        "Weil sich sonst Kraft und bewegte Masse zugleich ändern.",
        "Weil der Gleiter sonst vom Luftpolster rutscht.",
        "Weil die Lichtschranke bei schwerem Gleiter falsch misst.",
      ],
      richtig: 0,
      erklaerung: "Ändern sich zwei Größen zugleich, kann man nicht sagen, welche die Wirkung hat. Das Luftpolster und die Schranke spielen dabei keine Rolle.",
    },
    musterloesung: { messreihe: [[0.01, 0.04], [0.02, 0.03], [0.03, 0.02], [0.04, 0.01]].map(([mz, zu]) => ({ mz: mz!, zu: zu! })), vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "fahrbahn-15-masse",
    titel: "Vorhersage: doppelte Masse",
    sim: "fahrbahn",
    anknuepfung: "Bei gleicher Masse ist $a$ proportional zur antreibenden Kraft. Und was passiert, wenn bei gleicher Kraft mehr Masse bewegt wird?",
    aufgabe: "Am Faden bleiben $20\\,\\mathsf{g}$, die bewegte Gesamtmasse ist jetzt $250\\,\\mathsf{g}$. Sage vorher, was bei $500\\,\\mathsf{g}$ passiert. Miss dann $a$ bei vier Gesamtmassen, darunter $500\\,\\mathsf{g}$. Schranke bei $80\\,\\mathsf{cm}$.",
    ablauf: {
      vermuten: "Am Faden bleiben $20\\,\\mathsf{g}$, die bewegte Gesamtmasse ist jetzt $250\\,\\mathsf{g}$. Gleich sind es $500\\,\\mathsf{g}$.",
      tun: [
        { titel: "Messen", text: "Miss vier Gesamtmassen, darunter $500\\,\\mathsf{g}$. Gleiter ($200\\,\\mathsf{g}$), Zusatz und $20\\,\\mathsf{g}$ am Faden zählen mit. Lass fahren, übernimm jeden Wert.", regler: ["zu"], bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 1, s2: 0.8, mz: 0.02, zu: 0.03, blatt: 3 }, gesperrt: [...VERSTECKT, "s2", "mz"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["a-m"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Bei doppelter bewegter Masse und gleicher antreibender Kraft ist $a$ …",
        optionen: ["etwa halb so groß", "etwa ein Viertel so groß", "nur ein wenig kleiner"],
        richtig: 0,
      },
      versuch: [
        { messung: { spalte: "mges", n: 4, konstantEinstellung: ["mz"] }, beschreibung: "Vier verschiedene Gesamtmassen stehen in der Tabelle" },
        { messung: { spalte: "mges", n: 1, von: 0.499, bis: 0.501 }, beschreibung: "Eine Messung mit $500\\,\\mathsf{g}$ Gesamtmasse" },
      ],
      begruendung: {
        frage: "Was zeigt das Diagramm $a$ gegen $\\frac{1}{m}$?",
        optionen: [
          "Eine Ursprungsgerade: Bei gleicher Kraft ist $a$ proportional zum Kehrwert der Masse.",
          "Jedes zusätzliche Gramm nimmt der Beschleunigung immer gleich viel weg.",
          "Ein schwerer Wagen verringert die Gewichtskraft am Faden und wird darum langsamer.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Vergleiche, wie stark $a$ von $250$ auf $300\\,\\mathsf{g}$ sinkt und wie stark von $450$ auf $500\\,\\mathsf{g}$.", "Am Faden hängt jedes Mal dasselbe Zugstück. Was zieht, ändert sich nicht."],
        erklaerung: "Doppelte Masse, halbe Beschleunigung. Das Produkt aus $m$ und $a$ bleibt bei gleicher antreibender Kraft gleich.",
      },
    },
    tipps: [
      "Ändere nur die Zusatzmasse auf dem Gleiter. Lass dann fahren und übernimm den Wert.",
      "Die Gesamtmasse ist Gleiter, Zusatz und Zugstück zusammen.",
      "Für $500\\,\\mathsf{g}$ Gesamtmasse brauchst du $280\\,\\mathsf{g}$ Zusatz, denn $200 + 280 + 20 = 500$.",
    ],
    lernziel: "Du erkennst: Bei gleicher antreibender Kraft ist die Beschleunigung proportional zum Kehrwert der Masse.",
    kriterien: "Fehlvorstellung: Die Masse habe wenig Einfluss, oder a sinke in gleichen Schritten mit m.",
    musterloesung: { messreihe: [0.03, 0.08, 0.18, 0.28].map((zu) => ({ zu })), zustand: { zu: 0.28 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "fahrbahn-11-klotz",
    titel: "Messauftrag: die unbekannte Masse",
    sim: "fahrbahn",
    messauftrag: true,
    anknuepfung: "Kraft und Beschleunigung verraten die Masse. So kann man etwas wiegen, ohne eine Waage zu benutzen.",
    aufgabe: "Auf dem Gleiter liegt ein Klotz unbekannter Masse. Der leere Gleiter wiegt $200\\,\\mathsf{g}$. Bestimme die Klotzmasse aus der Bewegung. Lies die Zeiten am Gerät ab und gib die Masse in Gramm an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss viermal oder öfter. Entscheide, was du änderst. Lass fahren, drücke „Messwert übernehmen“ und trag die am Gerät abgelesene Zeit ein.", regler: ["s2", "mz"], bild: "fb-zeit" },
      ],
      auswerten: "Bestimme aus dem Diagramm die Klotzmasse. Der leere Gleiter wiegt $200\\,\\mathsf{g}$. Gib die Masse in $\\mathsf{g}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du bei deinen Messungen?",
        optionen: ["den Ort der Lichtschranke", "die Masse am Faden und den Klotz", "die Breite der Fahne"],
        richtig: 0,
        erklaerung: "Die Fahne ist fest, und am Klotz willst du nichts ändern. Ändert sich etwas, was die Beschleunigung bestimmt, passen die Messungen nicht zusammen.",
      },
      {
        frage: "Was trägst du gegeneinander auf, damit eine Gerade entsteht?",
        optionen: ["$s$ gegen $t$", "$s$ gegen $t^{2}$", "$s^{2}$ gegen $t$"],
        richtig: 1,
        erklaerung: "Der Gleiter wird gleichmäßig schneller: $s = \\frac{1}{2} a t^{2}$. Der Weg ist proportional zum Quadrat der Zeit.",
      },
    ],
    setup: { start: { versuch: 1, s2: 0.6, mz: 0.02, zu: 0, klotz: 1, blatt: 4 }, gesperrt: [...VERSTECKT, "zu"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["klotz"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "ergebnis", groesse: "m_K", wert: KLOTZ, relTol: 0.08, einheit: "kg", anzeige: { einheit: "g", faktor: 1000 }, auswertung: "klotz", mindest: 4,
      fehlwerte: [
        { wert: M0 + KLOTZ + 0.02, meldung: "Das ist alles, was bewegt wird. Was davon gehört nicht zum Klotz?", relTol: 0.035 },
        { wert: M0 + KLOTZ, meldung: "Hier steckt noch mehr als der Klotz drin. Denk an den Gleiter selbst.", relTol: 0.012 },
        { wert: KLOTZ + 0.02, meldung: "Hier steckt noch mehr als der Klotz drin. Denk an das Zugstück, es wird mit beschleunigt.", relTol: 0.04 },
      ],
    },
    tipps: [
      "Lass die Masse am Faden gleich und miss an mindestens vier Orten. Du liest die Zeit selbst ab.",
      "Aus der Steigung im Diagramm $s$ gegen $t^{2}$ folgt $a$. Die antreibende Kraft ist $F = m_{Z} \\cdot g$, die bewegte Masse $m = \\frac{F}{a}$.",
      "Die bewegte Masse enthält Gleiter, Klotz und Zugstück. Ziehe also $200\\,\\mathsf{g}$ und die Masse am Faden ab.",
    ],
    lernziel: "Du bestimmst eine Masse aus Kraft und Beschleunigung.",
    fragen: { vorher: "Was macht die Zeit genauer: ein kurzer oder ein langer Weg bis zur Schranke?", nachher: "Zur Frage von vorhin: Der lange Weg ist besser. Ein Zeitfehler von wenigen Tausendstelsekunden fällt bei einer langen Zeit weniger ins Gewicht. Hast du das genutzt?" },
    verstaendnis: {
      frage: "Du misst $a$ um $2\\,\\%$ zu klein. Bewegt werden $375\\,\\mathsf{g}$, der Klotz wiegt $155\\,\\mathsf{g}$. Wie stark ist die Klotzmasse verfälscht?",
      optionen: ["um etwa $5\\,\\%$", "um etwa $2\\,\\%$", "um etwa $1\\,\\%$"],
      richtig: 0,
      erklaerung: "Die bewegte Masse wird um $2\\,\\%$ falsch, also um etwa $7{,}5\\,\\mathsf{g}$. Dieser ganze Fehler bleibt nach dem Abziehen beim Klotz und ist an $155\\,\\mathsf{g}$ ein größerer Anteil.",
    },
    kriterien: "Modellieren: bewegte Masse = Gleiter + Klotz + Zugstück. Häufiger Fehler: Zugstück oder Gleiter nicht abgezogen.",
    musterloesung: { messreihe: [0.3, 0.5, 0.7, 0.9].map((s2) => ({ s2 })) },
  },
  {
    id: "fahrbahn-12-energie",
    titel: "Vorhersage: wohin geht die Energie?",
    sim: "fahrbahn",
    anknuepfung: "Kraft und Masse bestimmen die Bewegung. Lässt sie sich auch über die Energie verstehen? Das Zugstück sinkt und verliert Lageenergie.",
    aufgabe: "Das Zugstück wiegt $50\\,\\mathsf{g}$, der Gleiter $200\\,\\mathsf{g}$. Das Zugstück sinkt um $60\\,\\mathsf{cm}$. Sage vorher, wie viel Bewegungsenergie der Gleiter bekommt, stelle die Schranke auf $60\\,\\mathsf{cm}$ und prüfe.",
    ablauf: {
      vermuten: "Das Zugstück wiegt $50\\,\\mathsf{g}$, der Gleiter $200\\,\\mathsf{g}$. Das Zugstück sinkt um $60\\,\\mathsf{cm}$.",
      tun: [
        { titel: "Prüfen", text: "Stelle die Schranke auf $60\\,\\mathsf{cm}$. Lass den Gleiter fahren und vergleiche die Energiebalken.", regler: ["s2"], bild: "fb-energie" },
      ],
    },
    setup: { start: { versuch: 1, s2: 0.2, mz: 0.05, zu: 0, energie: 1 }, gesperrt: [...VERSTECKT, "mz", "zu"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["fb-zeit", "fb-energie"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Der Gleiter bekommt an Bewegungsenergie …",
        optionen: ["weniger als das Zugstück an Lageenergie abgibt", "genau so viel, wie das Zugstück abgibt", "mehr, weil er viel schwerer ist"],
        richtig: 0,
      },
      versuch: [{ groesse: "s2", wert: 0.6, tol: 0.001, beschreibung: "Die Schranke steht bei $60\\,\\mathsf{cm}$" }],
      begruendung: {
        frage: "Wie erklärst du die Balken?",
        optionen: [
          "Auch das Zugstück wird schneller. Ein Teil der Lageenergie steckt in seiner Bewegung.",
          "Der Faden schluckt Energie, sodass unterwegs immer etwas verloren geht.",
          "Schwere Gleiter können weniger Energie speichern als leichte.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Zähle die Balken zusammen. Fehlt am Ende wirklich Energie?", "Die Masse steht in der Formel im Zähler. Vergleiche die Balken von Gleiter und Zugstück."],
        erklaerung: "Gleiter und Zugstück haben zusammen so viel Bewegungsenergie, wie an Lageenergie abgegeben wurde, bis auf wenige Millijoule.",
      },
    },
    tipps: [
      "Stelle die Schranke auf $60\\,\\mathsf{cm}$ und lass den Versuch laufen.",
      "Vergleiche die Summe beider Bewegungsenergien mit der abgegebenen Lageenergie.",
      "Addiere die beiden unteren Balken und vergleiche mit dem oberen.",
    ],
    lernziel: "Du verfolgst, wie Lageenergie in Bewegungsenergie aller bewegten Teile übergeht.",
    fragen: { nachher: "Rechne selbst nach: Nimm die Verdunkelungszeit, bestimme $v = \\frac{b}{\\Delta t}$ und daraus die Bewegungsenergie beider Teile. Vergleiche sie mit der Lageenergie für $60\\,\\mathsf{cm}$ und für $61\\,\\mathsf{cm}$. Welcher Wert passt besser, und warum?" },
    musterloesung: { zustand: { s2: 0.6 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "fahrbahn-20-energie-messen",
    titel: "Messauftrag: Energie bei jeder Höhe",
    sim: "fahrbahn",
    messauftrag: true,
    anknuepfung: "Bisher hast du die Energie nur an einer Stelle verglichen. Ein Gesetz muss für jede Fallhöhe stimmen.",
    aufgabe: "Am Faden hängen $40\\,\\mathsf{g}$, der Gleiter wiegt mit Zusatz $220\\,\\mathsf{g}$. Miss $v$ nach mindestens vier Fallhöhen $h$ (die Schranke steht bei $s = h$). Trage $v^{2}$ gegen $h$ auf und gib die Steigung der Geraden an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Die Schranke steht bei $s = h$. Miss bei mindestens vier Fallhöhen $h$. Lass jedes Mal fahren und drücke „Messwert übernehmen“.", regler: ["s2"], bild: "fb-zeit" },
      ],
      auswerten: "Trage $v^{2}$ gegen $h$ auf und gib die Steigung der Geraden in $\\mathsf{\\frac{m}{s^2}}$ ein.",
    },
    messplan: [
      {
        frage: "Was veränderst du, und was hältst du fest?",
        optionen: ["den Ort der Schranke, die Massen bleiben", "die Masse am Faden, der Ort bleibt", "Ort und Masse am Faden zugleich"],
        richtig: 0,
        erklaerung: "Geprüft wird die Abhängigkeit von der Fallhöhe. Ändern sich dabei die Massen, liegen die Punkte nicht mehr auf derselben Geraden.",
      },
      {
        frage: "Welches Diagramm ergibt eine Gerade, wenn die Energie erhalten bleibt?",
        optionen: ["$v$ gegen $h$", "$v^{2}$ gegen $h$", "$v$ gegen $h^{2}$"],
        richtig: 1,
        erklaerung: "In $m_{Z} \\cdot g \\cdot h = \\frac{1}{2} \\cdot (m_{G} + m_{Z}) \\cdot v^{2}$ wächst $h$ im selben Maß wie das Quadrat der Geschwindigkeit.",
      },
    ],
    setup: { start: { versuch: 1, s2: 0.2, mz: 0.04, zu: 0.02, blatt: 2 }, gesperrt: [...VERSTECKT, "mz", "zu"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["v2-h"], ergebnisVerbergen: true },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "ergebnis", groesse: "k", wert: 2 * A_PROBE, relTol: 0.05, einheit: "m/s²", auswertung: "v2-h", mindest: 4,
      fehlwerte: [{ faktor: 0.5, meldung: "Gesucht ist die Steigung von $v^{2}$ gegen $h$. Lies sie direkt unter dem Diagramm ab." }],
    },
    tipps: [
      "Verteile die Schranke über die Bahn, zum Beispiel nah am Start und weit hinten. Lass jedes Mal fahren und übernimm den Wert.",
      "Liegen die Punkte auf einer Geraden durch den Ursprung, ist $v^{2}$ proportional zu $h$.",
      "Die Steigung steht unter dem Diagramm. Übernimm sie mit zwei Nachkommastellen.",
    ],
    lernziel: "Du planst eine Messreihe und prüfst damit den Energieerhaltungssatz.",
    fragen: { nachher: "Der Energiesatz sagt die Steigung $\\frac{2 \\cdot m_{Z} \\cdot g}{m_{G} + m_{Z}}$ voraus. Rechne sie aus und vergleiche mit deiner Geraden: Wie groß ist die Abweichung in Prozent?" },
    verstaendnis: {
      frage: "Welche Steigung sagt der Energiesatz für $m_{Z} = 40\\,\\mathsf{g}$ und $m_{G} = 220\\,\\mathsf{g}$ voraus?",
      optionen: ["etwa $1{,}51\\,\\mathsf{\\frac{m}{s^2}}$", "etwa $3{,}02\\,\\mathsf{\\frac{m}{s^2}}$", "etwa $19{,}6\\,\\mathsf{\\frac{m}{s^2}}$"],
      richtig: 1,
      erklaerung: "Löst du den Energiesatz nach $v^{2}$ auf, steht eine $2$ im Zähler und die ganze bewegte Masse im Nenner.",
    },
    kriterien: "Experiment zum Energieerhaltungssatz planen, durchführen, auswerten. Häufiger Fehler: Gleitermasse in der Vorhersage vergessen.",
    musterloesung: { messreihe: [0.2, 0.5, 0.8, 1.1].map((s2) => ({ s2 })) },
  },
  {
    id: "fahrbahn-17-energie-probe",
    zusatz: true,
    titel: "Probe: Tempo aus der Energie",
    sim: "fahrbahn",
    anknuepfung: "Mit der Energie bekommst du $v$ ohne jede Zeit. Ob das stimmt, muss der Versuch zeigen.",
    aufgabe: "Zugstück $40\\,\\mathsf{g}$, Gleiter mit Zusatz $220\\,\\mathsf{g}$, Start aus der Ruhe. Berechne aus der Energie, wie schnell beide nach $50\\,\\mathsf{cm}$ sind, und wähle. Stelle dann die Schranke auf $50\\,\\mathsf{cm}$, lass fahren und übernimm den Wert.",
    ablauf: {
      vermuten: "Zugstück $40\\,\\mathsf{g}$, Gleiter mit Zusatz $220\\,\\mathsf{g}$, Start aus der Ruhe. Berechne aus der Energie das Tempo nach $50\\,\\mathsf{cm}$ und wähle.",
      tun: [
        { titel: "Prüfen", text: "Stelle die Schranke auf $50\\,\\mathsf{cm}$. Lass den Gleiter fahren und drücke „Messwert übernehmen“.", regler: ["s2"], bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 1, s2: 0.2, mz: 0.04, zu: 0.02, blatt: 2 }, gesperrt: [...VERSTECKT, "mz", "zu"], werkzeuge: ["tabelle", "geraetedaten"] },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Nach $50\\,\\mathsf{cm}$ ist der Gleiter so schnell:",
        optionen: ["etwa $1{,}23\\,\\mathsf{\\frac{m}{s}}$", "etwa $1{,}34\\,\\mathsf{\\frac{m}{s}}$", "etwa $3{,}13\\,\\mathsf{\\frac{m}{s}}$"],
        richtig: 0,
      },
      versuch: [
        { groesse: "s2", wert: 0.5, tol: 0.001, beschreibung: "Die Schranke steht bei $50\\,\\mathsf{cm}$" },
        { messung: { spalte: "s", n: 1, von: 0.499, bis: 0.501 }, beschreibung: "Die Messung bei $50\\,\\mathsf{cm}$ steht in der Tabelle" },
      ],
      begruendung: {
        frage: "Vergleiche $v$ in der Tabelle mit deiner Rechnung. Was folgt daraus?",
        optionen: [
          "Die Energie liefert das Tempo, denn fast nichts geht durch Reibung verloren.",
          "Die Energie taugt nur zum Schätzen, denn ohne Zeit gibt es kein genaues Tempo.",
          "Die Energie passt hier nicht, denn der Faden behält einen großen Teil für sich.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Berechne die Abweichung in Prozent. Ist sie wirklich groß?", "Rechne mit $m_{Z}$ links und beiden Massen rechts und vergleiche dann mit der Tabelle."],
        erklaerung: "Rechnung und Messung liegen nur etwa $2\\,\\%$ auseinander. Die Tabelle gilt für die Mitte der Fahne, $1\\,\\mathsf{cm}$ hinter der Schranke.",
      },
    },
    tipps: [
      "Was gibt Lageenergie ab, und was wird dabei schneller?",
      "Setze $m_{Z} \\cdot g \\cdot h = \\frac{1}{2} \\cdot (m_{G} + m_{Z}) \\cdot v^{2}$ an und löse nach $v$ auf.",
      "Links steht $0{,}04\\,\\mathsf{kg} \\cdot 9{,}81\\,\\mathsf{\\frac{m}{s^2}} \\cdot 0{,}5\\,\\mathsf{m}$, rechts die halbe bewegte Masse von $0{,}26\\,\\mathsf{kg}$ mal $v^{2}$.",
    ],
    lernziel: "Du berechnest eine Geschwindigkeit aus der Energie und prüfst sie am Versuch.",
    kriterien: "Fehlvorstellungen: Nur der Gleiter wird bewegt (Zugstück vergessen), oder das Zugstück falle frei.",
    musterloesung: { messreihe: [{ s2: 0.5 }], zustand: { s2: 0.5 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
  {
    id: "fahrbahn-14-ankunft",
    titel: "Ankunft vorhersagen",
    sim: "fahrbahn",
    anknuepfung: "Die Formeln sagen, wie weit ein Fahrzeug noch kommt. Jetzt zurück zur ersten Frage: Wann ist der Wagen da?",
    aufgabe: "Am Faden hängen $20\\,\\mathsf{g}$, auf dem Gleiter liegen $80\\,\\mathsf{g}$. Er startet aus der Ruhe. Eine Messung ergab: Bis $50\\,\\mathsf{cm}$ braucht er $1{,}235\\,\\mathsf{s}$. Nach welcher Zeit $t$ erreicht er die Marke $1{,}20\\,\\mathsf{m}$? Rechne und gib $t$ in Sekunden an.",
    ablauf: {
      tun: [
        { titel: "Rechnen", text: "$20\\,\\mathsf{g}$ am Faden, $80\\,\\mathsf{g}$ Zusatz, Start aus der Ruhe. Bis $50\\,\\mathsf{cm}$ braucht er $1{,}235\\,\\mathsf{s}$. Berechne $t$ bis $1{,}20\\,\\mathsf{m}$ in $\\mathsf{s}$.", bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 1, s2: 1.2, mz: 0.02, zu: 0.08, halt: 1 }, gesperrt: [...VERSTECKT, "s2", "mz", "zu"], werkzeuge: ["geraetedaten"], auswertungen: ["ankunft"] },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "ergebnis", groesse: "t", wert: ANKUNFT_T, relTol: 0.015, einheit: "s", auswertung: "ankunft",
      fehlwerte: [
        { faktor: Math.SQRT1_2, meldung: "Aus $s = \\frac{1}{2} a t^{2}$ folgt $t^{2} = \\frac{2 s}{a}$. Prüfe, wo bei dir die $2$ bleibt.", relTol: 0.015 },
        { faktor: Math.SQRT2, meldung: "Prüfe deine Beschleunigung: Aus $s = \\frac{1}{2} a t^{2}$ folgt $a = \\frac{2 s}{t^{2}}$.", relTol: 0.015 },
        { faktor: Math.sqrt(2.4), meldung: "Du hast Weg und Zeit im selben Maß vergrößert. Der Gleiter wird aber immer schneller.", relTol: 0.015 },
        { faktor: ANKUNFT_T, meldung: "Du hast $t^{2}$ ausgerechnet. Zieh noch die Wurzel.", relTol: 0.015 },
      ],
    },
    tipps: [
      "Der Gleiter wird auf der ganzen Bahn gleich stark beschleunigt. Was verrät dir die Messung bei $50\\,\\mathsf{cm}$?",
      "Bestimme zuerst $a$ aus $s = \\frac{1}{2} a t^{2}$, dann mit demselben $a$ die Zeit für den langen Weg.",
      "$a = \\frac{2 \\cdot 0{,}50\\,\\mathsf{m}}{(1{,}235\\,\\mathsf{s})^{2}}$, danach $t = \\sqrt{\\frac{2 \\cdot 1{,}20\\,\\mathsf{m}}{a}}$.",
    ],
    lernziel: "Du sagst eine Ankunftszeit mit s = ½·a·t² voraus.",
    verstaendnis: {
      frage: "Eine Rechnung nimmt an, dass gar nichts bremst. Im echten Labor kommt ein Wagen dann meist etwas später an. Woran liegt das vor allem?",
      optionen: [
        "Reibung an Bahn und Rolle bremst ein wenig.",
        "Die Erde zieht auf der Bahn weniger stark.",
        "Die Uhr läuft bei langen Wegen schneller.",
      ],
      richtig: 0,
      erklaerung: "Die Rechnung nimmt an, dass nichts bremst. Der Ortsfaktor bleibt auf der Bahn gleich, und die Uhr misst richtig.",
    },
    musterloesung: { messreihe: [0.4, 0.6, 0.8].map((s2) => ({ s2 })) },
  },
  {
    id: "fahrbahn-16-probe",
    titel: "Probe: Kommt er pünktlich?",
    sim: "fahrbahn",
    anknuepfung: "Du hast eine Ankunftszeit berechnet. Jetzt zeigt der Versuch, wie gut sie war.",
    aufgabe: "Schreib zuerst deine berechnete Zeit auf (falls weg: aus $1{,}235\\,\\mathsf{s}$ bis $50\\,\\mathsf{cm}$ neu rechnen). Gleicher Aufbau: $20\\,\\mathsf{g}$ am Faden, $80\\,\\mathsf{g}$ Zusatz. Sage vorher, wann der Gleiter ankommt. Stelle die Schranke auf $120\\,\\mathsf{cm}$, lass fahren und übernimm den Wert.",
    ablauf: {
      vermuten: "Gleicher Aufbau, $20\\,\\mathsf{g}$ am Faden, $80\\,\\mathsf{g}$ Zusatz. Schreib deine berechnete Zeit bis $1{,}20\\,\\mathsf{m}$ auf (aus $1{,}235\\,\\mathsf{s}$ bis $50\\,\\mathsf{cm}$).",
      tun: [
        { titel: "Prüfen", text: "Stelle die Schranke auf $120\\,\\mathsf{cm}$. Lass den Gleiter fahren und drücke „Messwert übernehmen“.", regler: ["s2"], bild: "fb-zeit" },
      ],
    },
    setup: { start: { versuch: 1, s2: 0.4, mz: 0.02, zu: 0.08, blatt: 0 }, gesperrt: [...VERSTECKT, "mz", "zu"], werkzeuge: ["tabelle", "geraetedaten"] },
    anzeigen: ["fb-zeit"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Wann kommt der Gleiter im Vergleich zu deiner Rechnung an?",
        optionen: ["praktisch zur berechneten Zeit", "deutlich später, er muss erst anlaufen", "deutlich früher, er wird immer schneller"],
        richtig: 0,
      },
      versuch: [
        { groesse: "s2", wert: 1.2, tol: 0.001, beschreibung: "Die Schranke steht bei $120\\,\\mathsf{cm}$" },
        { messung: { spalte: "s", n: 1, von: 1.199, bis: 1.201 }, beschreibung: "Die Zeit bis $120\\,\\mathsf{cm}$ steht in der Tabelle" },
      ],
      begruendung: {
        frage: "Woher kommt der kleine Rest zwischen Rechnung und Anzeige?",
        optionen: [
          "Vom Runden und von der Streuung der Messung. Das Luftpolster bremst fast nicht.",
          "Von der Masse des Zugstücks, die in der Rechnung keine Rolle spielen darf.",
          "Von der Uhr, die erst startet, wenn der Gleiter schon ein Stück gefahren ist.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Die Massen stecken schon in der gemessenen Zeit bis $50\\,\\mathsf{cm}$. Vergleiche: Wie groß ist der Rest überhaupt?", "Sieh in die Gerätedaten: Wann startet das Zeitmessgerät?"],
        erklaerung: "Die Rechnung trifft die Messung auf wenige Hundertstelsekunden. Gemessene Zeiten streuen immer ein wenig.",
      },
    },
    tipps: [
      "Stelle die Schranke auf $120\\,\\mathsf{cm}$ und lass den Gleiter fahren.",
      "Ist er durch die Schranke, übernimm den Messwert in die Tabelle.",
      "Vergleiche die Anzeige mit deiner berechneten Zeit: Ziehe die kleinere Zahl von der größeren ab.",
    ],
    lernziel: "Du prüfst eine berechnete Vorhersage am Versuch und bewertest die Abweichung.",
    fragen: { nachher: "Schreib berechnete und gemessene Zeit nebeneinander. Wie groß ist die Abweichung in Prozent?" },
    musterloesung: { messreihe: [{ s2: 1.2 }], zustand: { s2: 1.2 }, vorhersage: { wahl: 0, begruendung: 0 } },
  },
];

const E4: ErklaerLevel = {
  art: "erklaeren",
  id: "fahrbahn-4-gleichfoermig",
  titel: "Gleichförmige Bewegung",
  anknuepfung: "Ohne Antrieb und Reibung braucht der Gleiter für jeden gleich langen Abschnitt gleich lange.",
  lernziel: "Du beschreibst gleichförmige Bewegung mit Formel und Diagrammen.",
  bloecke: [
    { typ: "text", text: "Bleibt die Geschwindigkeit gleich, heißt die Bewegung **gleichförmig**. In gleichen Zeiten legt der Gleiter gleiche Wege zurück." },
    { typ: "bild", bild: "fahrbahn-gleichfoermig", unterschrift: "Weg und Geschwindigkeit gegen die Zeit" },
    { typ: "formel", tex: "s = v \\cdot t \\qquad v = \\frac{b}{\\Delta t}", text: "$s$ Weg, $v$ Geschwindigkeit, $t$ Zeit, $b$ Breite der Fahne, $\\Delta t$ Verdunkelungszeit an der Lichtschranke." },
    { typ: "text", text: "Die Geschwindigkeit ist die Steigung im Weg-Zeit-Diagramm. Die Lichtschranke misst die kurze **Verdunkelungszeit**, in der die Fahne durchfährt, und liefert so $v$ an dieser Stelle." },
    { typ: "merke", text: "**Trägheitsgesetz:** Heben sich alle Kräfte auf einen Körper auf, bleibt er in Ruhe oder bewegt sich geradlinig mit gleicher Geschwindigkeit. Dann ändert sich die Geschwindigkeit nicht, und das Weg-Zeit-Diagramm ist eine Gerade." },
  ],
  fragen: [
    {
      frage: "Die Fahne ist $2\\,\\mathsf{cm}$ breit, die Verdunkelung dauert $40\\,\\mathsf{ms}$. Wie schnell ist der Gleiter?",
      optionen: ["$0{,}5\\,\\mathsf{\\frac{m}{s}}$", "$2\\,\\mathsf{\\frac{m}{s}}$", "$0{,}05\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 0,
      erklaerung: "Rechne beide Angaben in Meter und Sekunden um und teile den Weg durch die Zeit.",
    },
  ],
};

const E8: ErklaerLevel = {
  art: "erklaeren",
  id: "fahrbahn-8-beschleunigt",
  titel: "Gleichmäßig beschleunigt",
  anknuepfung: "Du hast gemessen: Die Geschwindigkeit wächst gleichmäßig. Wie weit kommt der Gleiter dabei?",
  lernziel: "Du verbindest die drei Diagramme und die Formeln der beschleunigten Bewegung.",
  bloecke: [
    { typ: "text", text: "**Beschleunigung** $a$ heißt: Wie viel $v$ in jeder Sekunde zunimmt. Ist $a$ konstant, wächst $v$ gleichmäßig. Die Gerade im $t$-$v$-Diagramm steigt, die im $t$-$a$-Diagramm bleibt waagerecht." },
    { typ: "bild", bild: "fahrbahn-beschleunigt", unterschrift: "Die Fläche unter v(t) ist der Weg" },
    { typ: "text", text: "Der Weg ist die Fläche unter der Geraden im $t$-$v$-Diagramm. Das ist ein Dreieck mit der Grundseite $t$ und der Höhe $a \\cdot t$." },
    { typ: "formel", tex: "v = a \\cdot t \\qquad s = \\frac{1}{2} \\cdot a \\cdot t^{2}", text: "Gilt für den Start aus der Ruhe: $v$ Geschwindigkeit, $s$ Weg, $t$ Zeit seit dem Start." },
    { typ: "merke", text: "Bei gleichmäßig beschleunigter Bewegung aus der Ruhe gilt $v = a \\cdot t$ und $s = \\frac{1}{2} a t^{2}$. Doppelte Zeit bedeutet doppelte Geschwindigkeit und vierfachen Weg." },
  ],
  fragen: [
    {
      frage: "Ein Gleiter startet aus der Ruhe mit $a = 0{,}5\\,\\mathsf{\\frac{m}{s^2}}$. Wie weit ist er nach $4\\,\\mathsf{s}$?",
      optionen: ["$2\\,\\mathsf{m}$", "$4\\,\\mathsf{m}$", "$8\\,\\mathsf{m}$"],
      richtig: 1,
      erklaerung: "Setze in $s = \\frac{1}{2} a t^{2}$ ein und vergiss weder die $\\frac{1}{2}$ noch das Quadrat.",
    },
  ],
};

const E19: ErklaerLevel = {
  art: "erklaeren",
  id: "fahrbahn-19-bremsen",
  titel: "Bremsen und Anhalten",
  anknuepfung: "Der doppelt so schnelle Gleiter kam viermal so weit. Dieselbe Regel gilt für ein bremsendes Fahrrad oder Auto.",
  lernziel: "Du berechnest Bremsweg und Anhalteweg und beurteilst damit Sicherheitsabstände.",
  bloecke: [
    { typ: "text", text: "Beim Bremsen nimmt die Geschwindigkeit in jeder Sekunde um $a$ ab. Nach der Bremszeit $t_{B} = \\frac{v_{0}}{a}$ steht das Fahrzeug.\nIm Mittel ist es dabei halb so schnell wie am Anfang. Der Weg ist mittlere Geschwindigkeit mal Zeit." },
    { typ: "formel", tex: "v = v_{0} - a \\cdot t \\qquad s_{B} = \\frac{v_{0}}{2} \\cdot t_{B} = \\frac{v_{0}^{2}}{2 \\cdot a}", text: "$v_{0}$ Geschwindigkeit zu Beginn, $a$ Verzögerung (Betrag der Beschleunigung beim Bremsen), $s_{B}$ Bremsweg." },
    { typ: "text", text: "Bevor du bremst, vergeht die Reaktionszeit $t_{R}$, oft etwa $1\\,\\mathsf{s}$. So lange rollst du ungebremst weiter." },
    { typ: "bild", bild: "fahrbahn-anhalten", unterschrift: "Reaktionsweg und Bremsweg zusammen sind der Anhalteweg" },
    { typ: "formel", tex: "s_{A} = v_{0} \\cdot t_{R} + \\frac{v_{0}^{2}}{2 \\cdot a}", text: "Anhalteweg $s_{A}$: Reaktionsweg plus Bremsweg. Zum Umrechnen: $36\\,\\mathsf{\\frac{km}{h}} = 10\\,\\mathsf{\\frac{m}{s}}$." },
    { typ: "merke", text: "Beim gleichmäßigen Bremsen gilt $v = v_{0} - a \\cdot t$ und für den Bremsweg $s_{B} = \\frac{v_{0}^{2}}{2 a}$. Doppelte Geschwindigkeit bedeutet vierfachen Bremsweg. Der Anhalteweg enthält zusätzlich den Reaktionsweg $v_{0} \\cdot t_{R}$. Auf nasser Straße ist $a$ kleiner und der Weg länger." },
  ],
  fragen: [
    {
      frage: "Ein Auto fährt $14\\,\\mathsf{\\frac{m}{s}}$ (etwa $50\\,\\mathsf{\\frac{km}{h}}$), Reaktionszeit $1\\,\\mathsf{s}$, Verzögerung $7\\,\\mathsf{\\frac{m}{s^2}}$. Wie lang ist der Anhalteweg?",
      optionen: ["$14\\,\\mathsf{m}$", "$28\\,\\mathsf{m}$", "$42\\,\\mathsf{m}$"],
      richtig: 1,
      erklaerung: "Rechne Reaktionsweg und Bremsweg getrennt und addiere. Im Bremsweg steht eine $2$ im Nenner.",
    },
    {
      frage: "Warum reicht bei doppelter Geschwindigkeit der doppelte Abstand nicht zum Anhalten?",
      optionen: ["Der Bremsweg wird viermal so lang.", "Die Reaktionszeit wird doppelt so lang.", "Die Verzögerung wird halb so groß."],
      richtig: 0,
      erklaerung: "Reaktionszeit und Bremsen bleiben dieselben. Sieh nach, wie die Geschwindigkeit in den beiden Anteilen des Anhaltewegs vorkommt.",
    },
  ],
  kriterien: "Risiken im Straßenverkehr beurteilen: Abstand und Geschwindigkeit. Fehlvorstellung: doppeltes Tempo, doppelter Anhalteweg.",
};

const E10: ErklaerLevel = {
  art: "erklaeren",
  id: "fahrbahn-10-grundgleichung",
  titel: "Die Grundgleichung der Mechanik",
  anknuepfung: "$a$ ist proportional zur antreibenden Kraft und zu $\\frac{1}{m}$. Und der Sensor zeigte am Gleiter weniger als die Gewichtskraft des Zugstücks.",
  lernziel: "Du nutzt F = m·a mit der ganzen bewegten Masse.",
  bloecke: [
    { typ: "text", text: "Teilst du $F$ durch $a$, kommt immer die bewegte Masse heraus. Das ist die **Grundgleichung der Mechanik**." },
    { typ: "formel", tex: "F = m \\cdot a \\qquad a = \\frac{m_{Z} \\cdot g}{m_{G} + m_{Z}}", text: "$F$ ist die resultierende Kraft, $m$ die ganze bewegte Masse, $m_{Z}$ die des Zugstücks, $m_{G}$ die des Gleiters. Es gilt $1\\,\\mathsf{N} = 1\\,\\mathsf{kg \\cdot \\frac{m}{s^2}}$." },
    { typ: "text", text: "Beim Zugfaden zieht die Gewichtskraft $m_{Z} \\cdot g$ des Zugstücks. Der Ortsfaktor $g = \\frac{F_{G}}{m}$ sagt, wie stark die Erde an jedem Kilogramm zieht. Beschleunigt werden aber Gleiter und Zugstück. Deshalb zieht der Faden am Gleiter mit weniger als $m_{Z} \\cdot g$." },
    { typ: "bild", bild: "fahrbahn-kraefte", unterschrift: "Kräfte am Zugaufbau" },
    { typ: "text", text: "Zieht der Faden am Gleiter, zieht der Gleiter genauso stark am Faden zurück. Diese beiden Kräfte greifen an verschiedenen Körpern an und heben sich darum nicht auf." },
    { typ: "merke", text: "Bei gleicher Masse ist $a$ proportional zu $F$, bei gleicher Kraft proportional zu $\\frac{1}{m}$. Daraus folgt $F = m \\cdot a$. Die drei Gesetze von Newton. Erstens: Heben sich alle Kräfte auf, bleibt ein Körper in Ruhe oder geradlinig gleich schnell. Zweitens gilt $F = m \\cdot a$ mit der resultierenden Kraft $F$. Drittens: Übt A auf B eine Kraft aus, übt B auf A eine gleich große, entgegengesetzte aus." },
  ],
  fragen: [
    {
      frage: "Gleiter $200\\,\\mathsf{g}$, Zugstück $50\\,\\mathsf{g}$. Wie stark zieht der Faden am Gleiter, während beide schneller werden?",
      optionen: ["weniger als $m_{Z} \\cdot g$", "genau $m_{Z} \\cdot g$", "mehr als $m_{Z} \\cdot g$"],
      richtig: 0,
      erklaerung: "Überlege, was das Zugstück tut: Es wird nach unten schneller. Welche der beiden Kräfte an ihm ist dann größer?",
    },
    {
      frage: "Ein Buch liegt ruhig auf dem Tisch. Welche Kraft ist die Gegenkraft zur Gewichtskraft des Buches nach dem dritten Gesetz?",
      optionen: ["die Kraft, mit der der Tisch das Buch nach oben drückt", "die Kraft, mit der das Buch die Erde nach oben zieht", "die Kraft, mit der das Buch auf den Tisch drückt"],
      richtig: 1,
      erklaerung: "Gegenkräfte wirken zwischen denselben zwei Körpern, hier Erde und Buch. Kräfte, die sich am Buch nur ausgleichen, sind kein solches Paar.",
    },
  ],
};

const E13: ErklaerLevel = {
  art: "erklaeren",
  id: "fahrbahn-13-energie",
  titel: "Energie bleibt erhalten",
  anknuepfung: "Die Balken zeigen: Was an Lageenergie fehlt, taucht in der Bewegung wieder auf.",
  lernziel: "Du nutzt den Energieerhaltungssatz als zweiten Weg.",
  bloecke: [
    { typ: "text", text: "Sinkt das Zugstück um die Höhe $h$, gibt es Lageenergie ab. Gleiter und Zugstück werden dabei schneller." },
    { typ: "bild", bild: "fahrbahn-energie", unterschrift: "Lage wird Bewegung" },
    { typ: "formel", tex: "m_{Z} \\cdot g \\cdot h = \\frac{1}{2} \\cdot (m_{G} + m_{Z}) \\cdot v^{2}", text: "Gilt für den Start aus der Ruhe: $m_{Z}$ Masse des Zugstücks, $m_{G}$ Masse des Gleiters, $g$ Ortsfaktor, $h$ Fallhöhe, $v$ Geschwindigkeit beider." },
    { typ: "text", text: "Die linke Seite ist die abgegebene Lageenergie $E_{pot} = m g h$, die rechte die kinetische Energie $E = \\frac{1}{2} m v^{2}$ beider Teile. Reibung würde einen Teil in Wärme verwandeln." },
    { typ: "text", text: "Am Versuch stimmten beide Seiten bis auf wenige Millijoule überein. Verglichen wurde in der Mitte der Fahne, $1\\,\\mathsf{cm}$ hinter der Schranke, denn dorthin gehört die Verdunkelungszeit. Dort ist das Zugstück schon $61\\,\\mathsf{cm}$ gesunken und hat rund $299\\,\\mathsf{mJ}$ abgegeben." },
    { typ: "merke", text: "Ohne Reibung bleibt die Summe aus Lage- und Bewegungsenergie gleich. Die Bewegungsenergie ist $E_{kin} = \\frac{1}{2} m v^{2}$, und alle bewegten Teile zählen mit." },
  ],
  fragen: [
    {
      frage: "Ein Gleiter wird doppelt so schnell. Seine Bewegungsenergie ist dann …",
      optionen: ["doppelt so groß", "viermal so groß", "gleich groß"],
      richtig: 1,
      erklaerung: "In der Formel steht die Geschwindigkeit im Quadrat.",
    },
    {
      frage: "Gleiter $200\\,\\mathsf{g}$, Zugstück $50\\,\\mathsf{g}$, aus der Ruhe $0{,}20\\,\\mathsf{m}$ gesunken. Wie schnell sind beide?",
      optionen: ["$0{,}89\\,\\mathsf{\\frac{m}{s}}$", "$1{,}98\\,\\mathsf{\\frac{m}{s}}$", "$0{,}99\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 0,
      erklaerung: "Lageenergie gibt nur das Zugstück ab. Bewegungsenergie bekommt aber alles, was sich bewegt. Setze links und rechts die passenden Massen ein.",
    },
  ],
};

const L = (id: string) => FAHRBAHN_LEVEL.find((l) => l.id === id)!;

export const KURS: KursDef = {
  beschreibung: "Luftkissenbahn mit Lichtschranken: gleichförmige und beschleunigte Bewegung messen, bremsen und eine Ankunftszeit vorhersagen.",
  leitfrage: "Wie genau kann man vorhersagen, wann ein Wagen ankommt?",
  antwort: "Ohne Antrieb und Reibung bleibt ein Wagen gleich schnell, es gilt $s = v \\cdot t$. Wird ständig gezogen, wird er gleichmäßig schneller: $v = a \\cdot t$ und $s = \\frac{1}{2} a t^{2}$. Beim Bremsen ist der Bremsweg $\\frac{v_{0}^{2}}{2 a}$. Ist $a$ aus einer Messung bekannt, lässt sich die Ankunftszeit auf wenige Hundertstelsekunden vorhersagen, solange die Reibung klein bleibt.",
  kapitel: [
    {
      id: "fahrbahn-gleiten",
      titel: "Gleiten ohne Antrieb",
      lernziel: "Du beschreibst gleichförmige Bewegung mit Zeit, Weg und Diagrammen.",
      frage: "Wie bewegt sich ein Wagen, an dem nichts zieht und nichts bremst?",
      fazit: "Er bleibt gleich schnell, $s = v \\cdot t$. Offen ist noch, was passiert, wenn ständig etwas zieht.",
      level: [L("fahrbahn-1-gleiten"), L("fahrbahn-2-geschwindigkeit"), L("fahrbahn-3-schief"), E4],
    },
    {
      id: "fahrbahn-beschleunigen",
      titel: "Gleichmäßig schneller",
      lernziel: "Du weist s = ½·a·t² aus Messreihen nach und liest die Diagramme.",
      frage: "Wie verändert sich die Bewegung, wenn ständig ein Faden zieht?",
      fazit: "Zug macht gleichmäßig schneller: $v = a \\cdot t$ und $s = \\frac{1}{2} a t^{2}$. Offen ist, was beim Bremsen geschieht und ob man eine Ankunft vorhersagen kann.",
      level: [L("fahrbahn-5-zug"), L("fahrbahn-7-tempo"), E8, L("fahrbahn-6-weg-zeit")],
    },
    {
      id: "fahrbahn-vorhersagen",
      titel: "Bremsen und Ankunft",
      lernziel: "Du berechnest Bremswege und sagst eine Ankunftszeit voraus.",
      frage: "Kann man mit den Formeln vorhersagen, wo ein Wagen hält und wann er ankommt?",
      fazit: "Ja: Der Bremsweg wächst mit dem Quadrat des Tempos, und aus einer gemessenen Beschleunigung folgt die Ankunftszeit. Offen bleibt, wovon die Beschleunigung abhängt.",
      level: [L("fahrbahn-18-bremsweg"), E19, L("fahrbahn-14-ankunft"), L("fahrbahn-16-probe")],
    },
  ],
};

export const KURS_KRAFT: KursDef = {
  beschreibung: "Luftkissenbahn mit Zugfaden: Kraft, Masse und Beschleunigung untersuchen, eine Masse ohne Waage bestimmen, Energie messen.",
  leitfrage: "Wovon hängt ab, wie schnell ein gezogener Wagen wird?",
  antwort: "Die Beschleunigung hängt von der antreibenden Kraft und von der ganzen bewegten Masse ab: $a = \\frac{F}{m}$, also $F = m \\cdot a$. Umgekehrt lässt sich aus Kraft und Beschleunigung eine Masse bestimmen. Das Tempo liefert auch der Energiesatz ganz ohne Zeit: Abgegebene Lageenergie wird Bewegungsenergie aller bewegten Teile.",
  kapitel: [
    {
      id: "fahrbahn-kraft",
      titel: "Kraft und Masse",
      lernziel: "Du nutzt F = m·a mit der bewegten Gesamtmasse.",
      frage: "Wovon hängt ab, wie stark der Wagen beschleunigt?",
      fazit: "Von der antreibenden Kraft und der bewegten Masse: $a = \\frac{F}{m}$. Offen ist, ob man die Geschwindigkeit auch ohne die Zeit berechnen kann.",
      level: [L("fahrbahn-9-kraft"), L("fahrbahn-15-masse"), E10, L("fahrbahn-11-klotz")],
    },
    {
      id: "fahrbahnkraft-energie",
      titel: "Energie",
      lernziel: "Du nutzt die Energieerhaltung und prüfst sie mit einer Messreihe.",
      frage: "Lässt sich das Tempo auch über die Energie berechnen, ganz ohne Zeit?",
      fazit: "Ja: Die abgegebene Lageenergie steckt in der Bewegung von Gleiter und Zugstück. Im Alltag geht zusätzlich Energie durch Reibung in Wärme über.",
      level: [L("fahrbahn-12-energie"), E13, L("fahrbahn-20-energie-messen"), L("fahrbahn-17-energie-probe")],
    },
  ],
};
