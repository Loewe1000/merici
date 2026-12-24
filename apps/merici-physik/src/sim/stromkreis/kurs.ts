// Zwei Probe-Level des Stromkreis-Labors (Entwurf). Der Kurs steht nicht in kurse.ts: Kinder sehen ihn nicht. Zum Ausprobieren nur im
// Entwicklungsmodus: #/dev/sim/stromkreis (frei) und #/dev/sim/stromkreis/level/<Level-id>.
import type { KursLevel } from "../kern/kurs";
import { DRAHT, HOEHE, LAMPE, LEER, REAL, WIDERSTAND } from "./physik";

export const STROMKREIS_LEVEL: KursLevel[] = [
  {
    id: "strom-zweite-lampe",
    titel: "Eine zweite Lampe",
    sim: "stromkreis",
    lernziel: "Du erkennst, dass die Batterie den Druckunterschied hält und nicht den Strom.",
    aufgabe: "Auf Platz 2 leuchtet eine Lampe. Gleich setzt du auf Platz 4 eine zweite, gleiche Lampe ein. Lege zuerst fest, was du erwartest. Baue dann um und sieh dir den Kreis auch als Elektronengas an.",
    ablauf: {
      vermuten: "Auf Platz 2 leuchtet eine Lampe. Gleich setzt du auf Platz 4 eine zweite, gleiche Lampe ein.",
      tun: [{ titel: "Umbauen", text: "Setze auf Platz 4 eine Lampe ein und achte auf Platz 2. Sieh dir den Kreis auch im Reiter „Elektronengas“ an.", regler: ["schalter", "platz4"], bild: "buehne" }],
    },
    setup: {
      start: { schalter: true, platz1: DRAHT, platz2: LAMPE, platz3: DRAHT, platz4: LEER, modell: REAL, modelle: 3, werte: false },
      gesperrt: ["platz1", "platz2", "platz3", "werte", "oben"],
      ohneErklaerung: true,
    },
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Was macht die Lampe auf Platz 2, wenn die zweite Lampe dazukommt?",
        optionen: ["Sie leuchtet schwächer als vorher.", "Sie leuchtet genauso hell wie vorher.", "Sie leuchtet heller als vorher."],
        richtig: 1,
      },
      versuch: [
        { groesse: "zweiVolleLampen", ist: true, beschreibung: "Beide Lampen leuchten", offen: "Setze auf Platz 4 eine Lampe ein und schließe den Schalter" },
      ],
      begruendung: {
        frage: "Warum ist das so?",
        optionen: [
          "Die Batterie liefert immer gleich viel Strom, und die Lampen teilen ihn sich.",
          "An beiden Lampen ist der Druckunterschied so groß wie an der Batterie, und durch die Batterie fließt mehr Strom.",
          "Die erste Lampe nimmt sich ihren Strom zuerst, und die zweite bekommt den Rest.",
        ],
        richtig: 1,
        rueckmeldungen: [
          "Dann müssten beide Lampen schwächer leuchten als vorher die eine. Vergleiche im Elektronengas, wie viele Elektronen durch die Batterie laufen.",
          null,
          "Dann wäre die zweite Lampe dunkler. Vergleiche die beiden Lampen.",
        ],
        erklaerung: "Die Batterie hält den Druckunterschied zwischen ihren Polen. Jede Lampe liegt mit beiden Enden an den Polen, also strömt durch jede gleich viel. Durch die Batterie fließt jetzt doppelt so viel wie vorher.",
      },
    },
    tipps: [
      "Tippe unten auf „Lampe“ und dann auf Platz 4. Achte dabei auf die Lampe auf Platz 2.",
      "Schalte auf „Elektronengas“ um. Vergleiche die Farbe vor und hinter jeder Lampe.",
      "Nimm die zweite Lampe heraus und setze sie wieder ein. Achte darauf, wie schnell die Elektronen in der Leitung an der Batterie laufen.",
    ],
    verstaendnis: {
      frage: "Du nimmst die Lampe auf Platz 2 heraus. Was passiert mit der Lampe auf Platz 4?",
      optionen: ["Sie geht aus.", "Sie leuchtet doppelt so hell.", "Sie leuchtet unverändert weiter."],
      richtig: 2,
      erklaerung: "Der Druckunterschied an Platz 4 bleibt gleich, denn die Batterie hält ihn. Durch die Batterie fließt dann nur noch halb so viel Strom.",
    },
    kriterien: "Greift die Vorstellung auf, die Batterie liefere immer denselben Strom. Gewertet wird die Begründung, eine falsche Vorhersage ist erlaubt.",
    musterloesung: { zustand: { platz4: LAMPE }, vorhersage: { wahl: 1, begruendung: 1 } },
  },
  {
    id: "strom-hoehe-teilen",
    titel: "Die Höhe aufteilen",
    sim: "stromkreis",
    lernziel: "Du planst eine Reihenschaltung, in der sich die Spannung passend aufteilt.",
    anknuepfung: "Zwei Wege nebeneinander haben beide die volle Spannung. Aber was ist, wenn alles auf einem einzigen Weg liegt?",
    aufgabe: "Die Batterie hat 6 V. Eine kleine Lampe verträgt hier nur 2 V. Baue einen Kreis, in dem an einer Lampe genau 2 V liegen. Im Reiter „Höhe“ ist jede Linie 1 V. Es gibt mehrere Lösungen.",
    ablauf: {
      tun: [
        { titel: "Bauen", text: "Die Batterie hat $6\\,\\mathsf{V}$. Baue einen Kreis, in dem an einer Lampe genau $2\\,\\mathsf{V}$ liegen. Es gibt mehrere Lösungen.", regler: ["platz1", "platz3", "platz4"], bild: "buehne" },
        { titel: "Prüfen", text: "Schließe den Schalter. Zähle im Reiter „Höhe“ die Linien an der Lampe, jede Linie ist $1\\,\\mathsf{V}$. Ändere den Kreis, bis es passt.", regler: ["schalter", "platz2"], bild: "buehne" },
      ],
    },
    setup: {
      start: { schalter: true, platz1: DRAHT, platz2: LAMPE, platz3: LEER, platz4: LEER, modell: HOEHE, modelle: 7, werte: false },
      gesperrt: ["werte", "oben"],
      ohneErklaerung: true,
    },
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "schalterZu", ist: true, beschreibung: "Der Schalter ist geschlossen" },
        { groesse: "lampeMit2V", ist: true, beschreibung: "An einer Lampe liegen genau 2 V", offen: "Noch hat keine Lampe genau 2 V. Zähle die Linien, um die es an der Lampe hinuntergeht" },
      ],
    },
    fragen: { vorher: "Wie viel Volt müssen dann an den anderen Bauteilen auf demselben Weg liegen?" },
    tipps: [
      "Vom höchsten bis zum tiefsten Punkt sind es immer 6 V. Auf einem Weg teilen sich die Bauteile diese Höhe.",
      "Die Lampe soll 2 V bekommen, also bleiben 4 V für den Rest des Weges. Welches Bauteil braucht mehr Höhe als eine Lampe?",
      "Ein Widerstand hat hier 40 Ω, eine Lampe 20 Ω. Setze beide so ein, dass die Elektronen erst durch das eine und dann durch das andere müssen.",
    ],
    verstaendnis: {
      frage: "Du vertauschst Lampe und Widerstand in deinem Kreis. Was passiert mit der Lampe?",
      optionen: ["Sie leuchtet heller, weil sie jetzt zuerst kommt.", "Sie leuchtet gleich hell.", "Sie leuchtet schwächer, weil der Widerstand schon Strom verbraucht hat."],
      richtig: 1,
      erklaerung: "Der Strom ist überall auf dem Weg gleich groß, und an der Lampe liegen weiter 2 V. Die Reihenfolge ändert nichts.",
    },
    kriterien: "Mehrere Lösungen: Lampe und Widerstand in Reihe auf verschiedenen Plätzen oder drei Lampen in Reihe. Die Zahlenwerte sind aus, abgelesen wird an den Höhenlinien.",
    musterloesung: { zustand: { platz1: WIDERSTAND } },
  },
];
