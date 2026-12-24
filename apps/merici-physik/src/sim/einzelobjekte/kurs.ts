// Kurs „Doppelspalt mit einzelnen Quantenobjekten“ (Jahrgang 13, S15). Leitfrage: Was macht ein einzelnes Photon am Doppelspalt?
//   1 Licht in Portionen: Graufilter, einzelne Treffer, stochastische Deutung (gA)
//   2 Was das Muster vorhersagt: Zeiger, Welcher-Weg-Information, Komplementarität (gA)
//   3 Teilchen mit Masse: Elektronen, de Broglie, Masse eines Moleküls aus dem Trefferbild messen (gA)
//   4 Genauer hingeschaut: Koinzidenzmethode und Unbestimmtheit (eA)
// Die Level-Ids „einzel-3-detektor“ und „einzel-6-h“ gab es vorher schon, ihre Bedeutung bleibt.
import type { ErklaerLevel, KursDef, KursKapitel, KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
import { K } from "./physik";

// ---------------------------------------------------------------------------------------------------------------- Kapitel 1

const L_DIMMEN: KursLevel = {
  id: "einzel-1-dimmen",
  titel: "Was passiert bei ganz schwachem Licht?",
  sim: "einzelobjekte",
  anknuepfung: "Am Doppelspalt macht Licht helle und dunkle Streifen. Was bleibt davon, wenn du das Licht fast ganz wegnimmst?",
  lernziel: "Du beobachtest, dass stark gedämpftes Licht in einzelnen Treffern ankommt, die erst zusammen ein Streifenbild ergeben.",
  aufgabe: "Grüner Laser, Doppelspalt, Kamera: Ohne Graufilter siehst du Streifen. Entscheide zuerst, wie das Bild bei sehr schwachem Licht aussieht. Stelle dann den Graufilter auf höchstens 100 Treffer je Sekunde und lass das Bild wachsen.",
  ablauf: {
    vermuten: "Grüner Laser, Doppelspalt, Kamera. Ohne Graufilter siehst du Streifen.",
    tun: [
      { titel: "Dimmen", text: "Stelle „Treffer je Sekunde“ auf höchstens 100. Lass das Bild auf mindestens 1000 Treffer wachsen, zum Beispiel mit „+1000“.", regler: ["rate"], bild: "eo-bild" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 0, farbe: 1, rate: K.hell, detektor: false, guete: 1, s: 0.3, lauf: 1 }, gesperrt: ["s", "versuch", "quelle", "farbe", "guete", "spalt", "detektor", "lauf"], schema: false, werkzeuge: [] },
  anzeigen: ["eo-bild"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du schwächst das Licht sehr stark. Wie sieht das Kamerabild kurz danach aus?",
      optionen: ["die gleichen Streifen, nur gleichmäßig viel blasser", "einzelne helle Punkte, scheinbar wild verteilt", "zwei helle Flecken genau hinter den beiden Spalten"],
      richtig: 1,
    },
    begruendung: {
      frage: "Was hast du beobachtet, als immer mehr Treffer kamen?",
      optionen: [
        "Einzelne Punkte erscheinen nacheinander, und erst viele zusammen bilden Streifen.",
        "Die Punkte bilden zwei helle Bänder, die genau den beiden Spalten gegenüberliegen.",
        "Jeder Punkt ist ein kleines Streifenmuster, und viele davon werden übereinandergelegt.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Schau aufs Histogramm: Es wachsen mehr als zwei Häufungen, auch in der Mitte zwischen den Spalten.",
        "Schau auf die ersten Treffer: Jeder ist ein winziger Punkt, in dem keine Streifen stecken.",
      ],
      erklaerung: "Jeder Nachweis in der Kamera ist ein einzelner kleiner Punkt, nie ein Streifen. Und die Punkte sammeln sich nicht nur hinter den Spalten: Es entstehen mehrere Streifen.",
    },
    versuch: [
      { groesse: "einzeln", ist: true, beschreibung: "Der Graufilter ist eingesetzt" },
      { groesse: "treffer", mindest: 1000, beschreibung: "Es sind mindestens 1000 Treffer auf dem Bild" },
    ],
  },
  tipps: [
    "Schau nach dem Wechsel des Graufilters zuerst auf die allerersten Treffer und warte dann ab.",
    "Mit den Tasten „+100“ und „+1000“ kommen viele Treffer auf einmal. Vergleiche die Bilder bei 10, 100 und 1000 Treffern.",
    "Stelle „Treffer je Sekunde“ auf 20, starte und warte etwas. Dann ergänze mit „+1000“.",
  ],
  fragen: { vorher: "Wenn Licht eine Welle ist: Was müsste mit den Streifen passieren, wenn die Welle sehr schwach wird?" },
  kriterien: "Fehlvorstellung „schwaches Licht gibt ein gleichmäßig blasses Muster“: Es kommt in einzelnen Nachweisen an.",
  musterloesung: { zustand: { rate: 20 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_ZUFALL: KursLevel = {
  id: "einzel-2-zufall",
  titel: "Zweimal derselbe Versuch",
  sim: "einzelobjekte",
  anknuepfung: "Die Treffer scheinen zufällig zu landen, und trotzdem entstehen Streifen. Ist der Zufall echt?",
  lernziel: "Du erkennst, dass der Ort eines einzelnen Treffers nicht vorhersagbar ist, die Verteilung vieler Treffer aber schon.",
  aufgabe: "Entscheide zuerst, was sich bei einem zweiten Durchlauf wiederholt. Merke dir dann, wo die ersten Treffer landen, und ergänze mit „+1000“. Drücke danach „Neuer Durchlauf“: Alles andere bleibt gleich.",
  ablauf: {
    vermuten: "Gleich läuft derselbe Versuch zweimal. Die Photonen kommen einzeln an.",
    tun: [
      { titel: "Durchlauf 1", text: "Merke dir, wo die ersten Treffer landen. Ergänze dann mit „+1000“.", regler: ["rate"], bild: "eo-bild" },
      { titel: "Durchlauf 2", text: "Drücke „Neuer Durchlauf“, alles andere bleibt gleich. Sammle wieder mindestens 500 Treffer und vergleiche.", regler: ["rate"], bild: "eo-bild" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 0, farbe: 1, rate: 5, detektor: false, guete: 1, s: 0.3, lauf: 1 }, gesperrt: ["s", "versuch", "quelle", "farbe", "guete", "spalt", "detektor"], schema: false, werkzeuge: [] },
  anzeigen: ["eo-bild"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Du wiederholst den Versuch mit genau demselben Aufbau. Was bleibt gleich?",
      optionen: ["die Orte der einzelnen Treffer, Punkt für Punkt", "die Lage der Streifen, aber nicht die einzelnen Orte", "weder die Orte noch die Lage der Streifen"],
      richtig: 1,
    },
    begruendung: {
      frage: "Wie deutest du den Vergleich der beiden Durchläufe?",
      optionen: [
        "Ein einzelner Treffer ist zufällig, aber die Wahrscheinlichkeit für jeden Ort ist durch den Aufbau festgelegt.",
        "Jedes Photon hat eine feste Bahn, wir kennen nur seinen Startpunkt nicht genau genug.",
        "Die Photonen sprechen sich untereinander ab, deshalb entstehen am Ende Streifen.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Der Aufbau war beide Male genau gleich, die Treffer lagen trotzdem woanders. Nichts am Gerät sagt eine Bahn voraus.",
        "Die Photonen kommen nacheinander. Mit einem, das längst angekommen ist, kann sich keines absprechen.",
      ],
      erklaerung: "Die Photonen kommen einzeln, eins nach dem anderen: Absprechen können sie sich nicht. Und im Versuch findet man keine feste Bahn, die den Ort vorhersagt. Fest ist nur, wie wahrscheinlich jeder Ort ist.",
    },
    versuch: [
      { groesse: "lauf", mindest: 2, beschreibung: "Du hast einen zweiten Durchlauf gestartet" },
      { groesse: "treffer", mindest: 500, beschreibung: "Im zweiten Durchlauf sind mindestens 500 Treffer da" },
    ],
  },
  tipps: [
    "Stelle auf 1 Treffer je Sekunde und vergleiche nach „Neuer Durchlauf“, wo die ersten zehn Treffer liegen.",
    "Vergleiche danach die Säulen im Histogramm: Liegen die hohen Säulen an denselben Stellen?",
    "Drücke beim Kamerabild auf „Neuer Durchlauf“ und dann auf „+1000“.",
  ],
  fragen: { vorher: "Würde eine Münze bei zweimal 1000 Würfen dieselbe Reihenfolge liefern? Und dieselbe Häufigkeit?" },
  verstaendnis: {
    frage: "Ein Photon ist gerade losgeschickt worden. Was kann man über seinen Treffer sagen?",
    optionen: [
      "Nur wie wahrscheinlich die Orte sind, nicht welcher es wird.",
      "Dass es in der Mitte des nächsten hellen Streifens landet.",
      "Dass es dort landet, wo zuvor die wenigsten Treffer lagen.",
    ],
    richtig: 0,
    erklaerung: "Das Muster beschreibt die Wahrscheinlichkeit. Auch in einem hellen Streifen ist nicht festgelegt, wo der nächste Treffer liegt, und ein einzelnes Photon gleicht frühere Treffer nicht aus.",
  },
  kriterien: "Stochastische Deutung. Fehlvorstellung „die Streifen entstehen durch Wechselwirkung der Photonen untereinander“.",
  musterloesung: { zustand: { lauf: 2 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_PHOTON: ErklaerLevel = {
  art: "erklaeren",
  id: "einzel-e-treffer",
  titel: "Ein Photon nach dem anderen",
  anknuepfung: "Jeder Treffer ist ein einzelner Punkt, und die Punkte bilden Streifen. Können sich die Photonen dabei beeinflussen?",
  lernziel: "Du erklärst, dass bei stark gedämpftem Licht höchstens ein Photon unterwegs ist und die Streifen trotzdem entstehen.",
  bloecke: [
    { typ: "text", text: "Licht gibt Energie nur in Portionen ab, den Photonen. Die Kamera meldet jedes als einzelnen Treffer." },
    { typ: "text", text: "Ein Laser schickt ohne Filter unvorstellbar viele Photonen los. In deinem Versuch hat der Graufilter nur 100 je Sekunde durchgelassen. Wie viele waren dann gleichzeitig unterwegs?" },
    { typ: "bild", bild: "einzelobjekte-abstand", unterschrift: "Laser mit 1 mW, grünes Licht: Stelle die Rate deines Versuchs ein." },
    { typ: "merke", text: "Bei sehr schwachem Licht ist fast immer höchstens ein Photon im Aufbau. Trotzdem entsteht mit vielen Treffern dasselbe Streifenbild wie bei hellem Licht. Jedes Photon trägt also für sich zum Muster bei." },
    { typ: "merke", text: "Stochastische Deutung: Wo ein einzelnes Quantenobjekt nachgewiesen wird, ist zufällig. Vorhersagen lässt sich nur, wie wahrscheinlich jeder Ort ist." },
  ],
  fragen: [
    {
      frage: "Nur in einem von tausend Augenblicken ist überhaupt ein Photon unterwegs, und es entstehen trotzdem Streifen. Was folgt daraus?",
      optionen: ["Die Streifen entstehen nicht durch Stöße zwischen Photonen.", "Die Photonen sind in Wahrheit viel langsamer als Licht.", "Die Kamera erzeugt die Streifen selbst beim Zählen."],
      richtig: 0,
      erklaerung: "Zwei Photonen treffen sich im Aufbau fast nie. Die Kamera zählt nur, sie legt die Orte nicht fest. Also muss das Muster schon in jedem einzelnen Photon angelegt sein.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 2

const L_ZEIGER: KursLevel = {
  id: "einzel-4-zeiger",
  titel: "Wo kommt nie ein Photon an?",
  sim: "einzelobjekte",
  anknuepfung: "Vorhersagen lässt sich nur die Wahrscheinlichkeit. Wie rechnet man sie aus zwei Spalten aus?",
  lernziel: "Du bestimmst mit Zeigern, an welchem Ort die Nachweiswahrscheinlichkeit null ist.",
  aufgabe: "Zeiger sind Pfeile: Blau und Grün gehören zu je einem Spalt, Rot ist ihre Summe. Je länger Rot, desto mehr Photonen kommen dort an. Schiebe den Beobachtungspunkt von der Mitte nach rechts auf die erste Stelle, an der praktisch nie ein Photon ankommt.",
  ablauf: {
    tun: [
      { titel: "Verschieben", text: "Schiebe den Beobachtungspunkt von der Mitte nach rechts bis zur ersten Stelle, an der praktisch nie ein Photon ankommt. Rot ist die Summe der Zeiger.", regler: ["s", "rate"], bild: "eo-zeiger" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 0, farbe: 1, rate: 100, detektor: false, guete: 1, s: 0, lauf: 1 }, gesperrt: ["versuch", "quelle", "farbe", "guete", "spalt", "detektor", "lauf"], schema: false, werkzeuge: [] },
  anzeigen: ["eo-bild", "eo-zeiger"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "zeigerQuadrat", wert: 0, tol: 0.02, beschreibung: "Die Länge² des resultierenden Zeigers ist praktisch null" },
      { groesse: "streifen", wert: 0.5, tol: 0.08, beschreibung: "Es ist die erste dunkle Stelle rechts neben der Mitte (bist du weiter außen, geh zurück Richtung Mitte)" },
    ],
  },
  tipps: [
    "Schau auf die beiden Pfeile, während du den Punkt verschiebst: Wann heben sie sich auf?",
    "Die Länge des roten Summenzeigers ist null, wenn die beiden Teilzeiger genau gegeneinander zeigen.",
    "Beginne in der Mitte und gehe mit „Punkt →“ in kleinen Schritten nach rechts. Beobachte, wie sich Grün gegen Blau dreht, und halte an, wenn die Drehung eine halbe Umdrehung erreicht.",
  ],
  fragen: { vorher: "Wie müssen zwei gleich lange Zeiger stehen, damit ihre Summe verschwindet?" },
  kriterien: "Zeigerdarstellung: Wahrscheinlichkeit ist das Quadrat der resultierenden Zeigerlänge. Lösung: $1{,}06\\,\\mathsf{mm}$ (am Gerät nächster Schritt $1{,}08\\,\\mathsf{mm}$). Die Zeigerrechnung gehört zum erhöhten Niveau, hier arbeiten aber bewusst alle damit: Die Antwort des Kurses nutzt die Zeiger. Auf grundlegendem Niveau genügt die stochastische Deutung.",
  musterloesung: { zustand: { s: 0.09 } },
};

const E_ZEIGER: ErklaerLevel = {
  art: "erklaeren",
  id: "einzel-e-zeiger",
  titel: "Zeiger rechnen, Wahrscheinlichkeit ablesen",
  anknuepfung: "An der dunklen Stelle zeigen die beiden Zeiger gegeneinander. Jetzt kannst du für jeden Ort die Wahrscheinlichkeit angeben.",
  lernziel: "Du berechnest die Nachweiswahrscheinlichkeit aus dem Quadrat der resultierenden Zeigerlänge.",
  bloecke: [
    { typ: "text", text: "Ein Zeiger ist ein Pfeil, der sich dreht, während die Welle weiterläuft. Für jeden Spalt gibt es einen. Addiert wird Spitze an Ende." },
    { typ: "bild", bild: "einzelobjekte-zeiger", unterschrift: "Drehe den zweiten Zeiger: Wie ändert sich die Länge² der Summe?" },
    { typ: "merke", text: "Die Nachweiswahrscheinlichkeit eines Quantenobjekts an einem Ort ist proportional zum Quadrat der Länge des resultierenden Zeigers. Gleichgerichtete Zeiger geben ein Maximum, entgegengesetzte ein Minimum." },
    { typ: "text", text: "Warum sind die Zeiger verschieden gerichtet? Der Weg vom einen Spalt ist um den Gangunterschied $\\Delta s$ länger. Für kleine Winkel gilt $\\Delta s \\approx \\frac{g \\cdot s}{a}$, mit dem Spaltabstand $g$, dem Ort $s$ neben der Mitte und dem Schirmabstand $a$. Pro Wellenlänge $\\lambda$ mehr dreht sich der Zeiger einmal ganz." },
    { typ: "formel", tex: "d = \\frac{\\lambda \\cdot a}{g}", text: "$d$: Abstand benachbarter Maxima. Er folgt aus $\\Delta s = \\lambda$." },
    { typ: "merke", text: "Ist der Gangunterschied $\\Delta s$ ein ganzes Vielfaches der Wellenlänge $\\lambda$, liegt ein Maximum. Bei einer halben Wellenlänge mehr liegt ein Minimum." },
  ],
  fragen: [
    {
      frage: "An einem Ort ist die Länge² des resultierenden Zeigers nur ein Viertel so groß wie im Maximum. Was heißt das für 1000 Treffer, die ins Maximum fallen würden?",
      optionen: ["Hier kommen im gleichen Zeitraum etwa 250 an.", "Hier kommen im gleichen Zeitraum etwa 500 an.", "Hier kommen im gleichen Zeitraum etwa 63 an."],
      richtig: 0,
      erklaerung: "Die Wahrscheinlichkeit folgt dem Quadrat, nicht der Länge und nicht der vierten Potenz. Ein Viertel der Länge² heißt ein Viertel der Treffer.",
    },
    {
      frage: "Grünes Licht ($\\lambda = 532\\,\\mathsf{nm}$), $g = 250\\,\\mathsf{\\mu m}$, $a = 1\\,\\mathsf{m}$: Wo liegt die erste dunkle Stelle neben der Mitte?",
      optionen: ["etwa $1{,}06\\,\\mathsf{mm}$ neben der Mitte", "etwa $2{,}13\\,\\mathsf{mm}$ neben der Mitte", "etwa $0{,}53\\,\\mathsf{mm}$ neben der Mitte"],
      richtig: 0,
      erklaerung: "Dunkel wird es zuerst, wenn der Gangunterschied eine halbe Wellenlänge ist. Eine ganze Wellenlänge gibt schon wieder ein Maximum, ein Viertel dreht die Zeiger nur um 90 Grad.",
    },
  ],
};

const L_DETEKTOR: KursLevel = {
  id: "einzel-3-detektor",
  titel: "Das Interferenzmuster mit dem Detektor zerstören",
  sim: "einzelobjekte",
  anknuepfung: "Die Rechnung braucht beide Spalte zugleich. Aber durch welchen Spalt ist das Photon denn nun geflogen?",
  lernziel: "Du erkennst, dass Information über den Weg die Interferenz zerstört.",
  aufgabe: "Lass 1000 Treffer entstehen. Schalte dann den Welcher-Weg-Detektor ein. Seine Güte sagt, wie sicher er den Spalt erkennt: Beobachte bei 50 % die Streifen. Stell dann die Güte so ein, dass sie ganz verschwinden, und sammle wieder 1000 Treffer.",
  ablauf: {
    tun: [
      { titel: "Sammeln", text: "Lass 1000 Treffer entstehen, zum Beispiel mit „+1000“.", regler: ["rate"], bild: "eo-bild" },
      { titel: "Detektor an", text: "Schalte den Welcher-Weg-Detektor ein. Beobachte bei einer Güte von $50\\,\\%$ die Streifen.", regler: ["detektor", "guete"], bild: "eo-bild" },
      { titel: "Güte", text: "Stelle die Güte so ein, dass die Streifen ganz verschwinden. Sammle dann wieder 1000 Treffer.", regler: ["guete", "rate"], bild: "eo-bild" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 0, farbe: 1, rate: 100, detektor: false, guete: 0.5, s: 0.3, lauf: 1 }, gesperrt: ["versuch", "quelle", "farbe", "spalt", "lauf"], schema: false, werkzeuge: [] },
  anzeigen: ["eo-bild", "eo-zeiger"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "detektor", ist: true, beschreibung: "Der Welcher-Weg-Detektor ist an" },
      { groesse: "kontrast", wert: 0, tol: 0.05, beschreibung: "Die Streifen sind ganz verschwunden" },
      { groesse: "treffer", mindest: 1000, beschreibung: "Mit dem Detektor sind mindestens 1000 Treffer auf dem Schirm" },
    ],
  },
  tipps: [
    "Starte mit 100 Treffern je Sekunde und warte, bis sich das Muster aufgebaut hat.",
    "Der Welcher-Weg-Detektor verrät, durch welchen Spalt ein Photon geflogen ist. Schalte ihn ein und lass das Muster neu entstehen, bis mindestens 1000 Treffer da sind.",
    "Bei 50 % sind noch schwache Streifen da. Schiebe die Güte bis zum Anschlag und drücke „+1000“.",
  ],
  fragen: { vorher: "Verändert der Detektor die Photonen, oder reicht schon die Möglichkeit, den Weg zu erfahren?", nachher: "Warum addieren sich mit Detektor die Wahrscheinlichkeiten und nicht die Zeiger?" },
  kriterien: "Komplementarität: Weginformation zerstört die Interferenz. Fehlvorstellung „der Detektor stößt das Photon weg“: Entscheidend ist, dass der Weg bekannt sein könnte.",
  musterloesung: { zustand: { detektor: true, guete: 1 } },
};

const E_KOMPLEMENT: ErklaerLevel = {
  art: "erklaeren",
  id: "einzel-e-komplementaer",
  titel: "Weg oder Streifen: beides geht nicht",
  anknuepfung: "Mit Detektor ist nur ein breiter Fleck da. Die Streifen sind weg, sobald der Weg bekannt sein kann.",
  lernziel: "Du erläuterst Komplementarität am Doppelspalt.",
  bloecke: [
    { typ: "text", text: "Ohne Weginformation addierst du erst die Zeiger beider Spalte und quadrierst dann. So entstehen Streifen." },
    { typ: "text", text: "Ist der Weg bekannt, quadrierst du jeden Zeiger einzeln und addierst danach. Die Streifen fallen weg." },
    { typ: "bild", bild: "einzelobjekte-wege", unterschrift: "Schalte zwischen beiden Fällen um." },
    { typ: "text", text: "Muss der Detektor das Photon anstoßen? Nein. Setzt man vor die Spalte zwei Polarisationsfilter mit gekreuzter Richtung, trägt jedes Photon eine Marke seines Weges. Die Filter lenken es nicht ab." },
    { typ: "text", text: "Niemand liest die Marke ab, und trotzdem sind die Streifen weg. Mit gleich gerichteten Filtern sind sie wieder da." },
    { typ: "text", text: "Ein Quantenobjekt ist weder Kügelchen noch Welle. Es wird einzeln nachgewiesen und verhält sich bei der Verteilung wie eine Welle." },
    { typ: "merke", text: "Komplementarität: Weginformation und Interferenzmuster schließen sich aus. Je sicherer man den Spalt kennt, desto schwächer sind die Streifen. Dabei genügt, dass die Information im Prinzip vorhanden ist." },
  ],
  fragen: [
    {
      frage: "Ein Detektor nennt den Weg nur in jedem zweiten Fall richtig sicher. Was erwartest du?",
      optionen: ["Streifen, aber schwächer als ohne Detektor", "Genau die gleichen Streifen wie ohne Detektor", "Gar keine Streifen mehr, nur noch ein Fleck"],
      richtig: 0,
      erklaerung: "Komplementarität ist kein Alles-oder-nichts: Teilweise Weginformation lässt die Streifen teilweise übrig.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 3

const L_ELEKTRON: KursLevel = {
  id: "einzel-5-elektronen",
  titel: "Und mit Elektronen?",
  sim: "einzelobjekte",
  anknuepfung: "Bisher waren es Photonen ohne Ruhemasse. Elektronen sind Teilchen mit Masse.",
  lernziel: "Du beobachtest, dass auch einzelne Elektronen ein Streifenmuster aufbauen.",
  aufgabe: "Entscheide zuerst, wie das Bild mit einzelnen Elektronen aussieht. Wechsle dann zur Elektronenquelle, sammle bei 50 V 1000 Treffer und merke dir den Abstand der Streifen. Stelle danach 100 V ein und sammle wieder 1000 Treffer.",
  ablauf: {
    vermuten: "Die Lichtquelle wird gleich durch eine Elektronenquelle ersetzt. Die Elektronen kommen einzeln am Doppelspalt an.",
    tun: [
      { titel: "Elektronen", text: "Wähle die Quelle „Elektronen“ und sammle bei $50\\,\\mathsf{V}$ 1000 Treffer. Merke dir den Abstand der Streifen.", regler: ["quelle", "farbe", "rate"], bild: "eo-bild", bis: [{ groesse: "quelle", ist: "elektron", beschreibung: "Die Quelle liefert Elektronen" }, { groesse: "treffer", mindest: 1000, beschreibung: "Bei 50 V sind mindestens 1000 Elektronen angekommen" }] },
      { titel: "Spannung", text: "Stelle $100\\,\\mathsf{V}$ ein und sammle wieder 1000 Treffer. Vergleiche den Abstand der Streifen.", regler: ["U"], bild: "eo-bild" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 0, farbe: 1, rate: 100, detektor: false, guete: 1, U: 50, s: 0.3, lauf: 1 }, gesperrt: ["s", "versuch", "detektor", "guete", "spalt", "lauf"], schema: false, werkzeuge: [] },
  anzeigen: ["eo-bild"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Einzelne Elektronen laufen auf einen feinen Doppelspalt. Was sammelt sich nach vielen Treffern?",
      optionen: ["zwei Streifen, die genau hinter den beiden Spalten liegen", "viele helle und dunkle Streifen wie bei den Photonen", "ein gleichmäßig gefüllter Schirm ohne jede Struktur"],
      richtig: 1,
    },
    begruendung: {
      frage: "Was lässt sich aus dem Bild schließen?",
      optionen: [
        "Auch Elektronen haben Welleneigenschaften, obwohl jedes einzeln als Punkt nachgewiesen wird.",
        "Die Elektronen stoßen sich gegenseitig ab, das verteilt sie auf mehrere Streifen.",
        "Die Spaltränder lenken Elektronen nur in wenige feste Richtungen ab.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Die Elektronen kommen einzeln an. Eines, das schon gelandet ist, stößt kein späteres mehr ab.",
        "Vergleiche deine Bilder bei 50 V und 100 V: Die Spaltränder waren dieselben, das Muster nicht.",
      ],
      erklaerung: "Die Elektronen kommen wie die Photonen einzeln, sie können sich also nicht abstoßen. Und Ränder allein erklären nicht, dass der Abstand von der Spannung abhängt. Das Muster entsteht wie bei Wellen.",
    },
    versuch: [
      { groesse: "quelle", ist: "elektron", beschreibung: "Die Quelle liefert Elektronen" },
      { groesse: "beschleunigung", mindest: 100, beschreibung: "Erst bei 50 V 1000 Treffer sammeln und den Abstand merken, dann die Spannung auf 100 V stellen" },
      { groesse: "treffer", mindest: 1000, beschreibung: "Bei 100 V sind mindestens 1000 Elektronen angekommen" },
    ],
  },
  tipps: [
    "Vergleiche Schritt für Schritt: erst die ersten zehn Treffer, dann viele.",
    "Stelle die Quelle auf „Elektronen“ und drücke „+1000“. Dann 100 V einstellen und noch einmal „+1000“.",
    "Achte im Histogramm auf die Zahl der Säulenberge und darauf, ob zwischen ihnen Lücken liegen.",
  ],
  fragen: { vorher: "Wie verteilt man Sandkörner, die durch zwei Schlitze fallen?" },
  verstaendnis: {
    frage: "Du hast die Spannung von 50 V auf 100 V erhöht. Was ist mit den Streifen passiert, und was heißt das?",
    optionen: [
      "Sie sind enger geworden: Schnellere Elektronen haben eine kürzere Wellenlänge.",
      "Sie sind weiter geworden: Schnellere Elektronen haben eine längere Wellenlänge.",
      "Sie sind gleich geblieben: Den Abstand legt allein der Doppelspalt fest.",
    ],
    richtig: 0,
    erklaerung: "Bei 100 V liegen die Maxima dichter. Der Abstand wächst mit der Wellenlänge, also ist sie bei schnelleren Elektronen kürzer. Der Doppelspalt blieb derselbe.",
  },
  musterloesung: { zustand: { quelle: 1, U: 100 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_BROGLIE: ErklaerLevel = {
  art: "erklaeren",
  id: "einzel-e-debroglie",
  titel: "Welle und Impuls: de Broglie",
  anknuepfung: "Elektronen bauen Streifen auf, und bei höherer Spannung liegen die Streifen enger. Welche Wellenlänge gehört zu einem Elektron?",
  lernziel: "Du berechnest die de-Broglie-Wellenlänge von Teilchen mit Masse.",
  bloecke: [
    { typ: "text", text: "Louis de Broglie schlug vor: Jedem Teilchen mit dem Impuls $p = m \\cdot v$ gehört eine Wellenlänge." },
    { typ: "formel", tex: "\\lambda = \\frac{h}{p} = \\frac{h}{m \\cdot v}", text: "$h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$, $m$ Masse, $v$ Geschwindigkeit. Je größer der Impuls, desto kleiner die Wellenlänge." },
    { typ: "bild", bild: "einzelobjekte-debroglie", unterschrift: "Vergleiche die Wellenlängen." },
    { typ: "text", text: "Solche Versuche gibt es wirklich: mit kalten Neutronen am Doppelspalt und sogar mit Molekülen aus 60 Kohlenstoffatomen, den Fullerenen." },
    { typ: "merke", text: "Auch Teilchen mit Ruhemasse (Elektronen, Neutronen, Moleküle) zeigen Interferenz. Ihre Wellenlänge ist $\\lambda = \\frac{h}{m \\cdot v}$, also antiproportional zur Geschwindigkeit. Jedes wird dabei einzeln als Treffer nachgewiesen." },
    { typ: "formel", tex: "\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}", text: "Elektronen, die aus der Ruhe mit der Spannung $U$ beschleunigt werden. $m$: Masse des Elektrons, $e$: Elementarladung." },
    { typ: "formel", tex: "d = \\frac{\\lambda \\cdot a}{g}", text: "$d$: Abstand benachbarter Maxima, $a$: Schirmabstand, $g$: Spaltabstand. Gilt für kleine Winkel." },
  ],
  fragen: [
    {
      frage: "Zwei Neutronen: Das zweite ist doppelt so schnell. Was gilt für ihre Wellenlängen?",
      optionen: ["Die des zweiten ist halb so groß.", "Die des zweiten ist doppelt so groß.", "Beide sind gleich groß."],
      richtig: 0,
      erklaerung: "$\\lambda = \\frac{h}{m \\cdot v}$: Der Impuls im Nenner verdoppelt sich, die Wellenlänge halbiert sich.",
    },
  ],
};

const messreiheX = [100, 130, 170, 200, 250].map((v) => ({ quelle: 4, v }));

const L_MASSE: KursLevel = {
  id: "einzel-7-masse",
  titel: "Selbst messen: Wie schwer ist Molekül X?",
  sim: "einzelobjekte",
  messauftrag: true,
  anknuepfung: "Die Wellenlänge hängt von Masse und Geschwindigkeit ab. Dann kann das Trefferbild ein Molekül wiegen.",
  lernziel: "Du bestimmst aus Streifenabstand und Geschwindigkeit die Masse eines Moleküls und gibst die Unsicherheit an.",
  aufgabe: "Aus einem Ofen kommt eine unbekannte Molekülsorte X. Ein Filter lässt nur eine Geschwindigkeit durch. Bestimme die Masse eines Moleküls in $\\mathsf{u}$ (atomare Masseneinheit, $1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$). Miss mindestens vier Einstellungen und lies den Abstand selbst am Histogramm ab.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss bei mindestens vier Geschwindigkeiten. Sammle viele Treffer, übernimm den Messwert und trag den am Histogramm abgelesenen Streifenabstand ein.", regler: ["v", "rate"], bild: "eo-bild" },
    ],
    auswerten: "Bestimme aus der Auswertung die Masse eines Moleküls in $\\mathsf{u}$ ($1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$).",
  },
  setup: { start: { versuch: 0, quelle: 4, v: 150, rate: 100, detektor: false, guete: 1, s: 0, lauf: 1, ablesen: 1 }, gesperrt: ["s", "versuch", "quelle", "detektor", "guete", "spalt", "ablesen", "lauf"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["d-v"], ergebnisVerbergen: true },
  anzeigen: ["eo-bild"],
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Geschwindigkeit der Moleküle", "die Zahl der Treffer je Sekunde", "die Nummer des Durchlaufs"],
      richtig: 0,
      erklaerung: "Du willst wissen, wie der Streifenabstand von der Geschwindigkeit abhängt. Zählrate und Zufallsnummer ändern den Abstand nicht.",
    },
    {
      frage: "Was hältst du bei allen Messungen fest?",
      optionen: ["die Molekülsorte und die Anlage aus Spalt und Schirm", "die Geschwindigkeit, auf die der Filter eingestellt ist", "den Abstand der Streifen, den du am Histogramm siehst"],
      richtig: 0,
      erklaerung: "Die Geschwindigkeit ist die Größe, die du veränderst, und der Streifenabstand ist das, was sich daraufhin ergibt. Beides kann nicht festgehalten werden.",
    },
    {
      frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
      optionen: ["den Abstand d gegen 1 durch v", "den Abstand d gegen v", "den Abstand d gegen v zum Quadrat"],
      richtig: 0,
      erklaerung: "Sieh nach, wie $\\lambda$ von $v$ abhängt und wie $d$ von $\\lambda$. Nur bei einem proportionalen Zusammenhang entsteht eine Ursprungsgerade.",
    },
  ],
  ziel: { typ: "ergebnis", groesse: "m", wert: K.molekuel.masseX, relTol: 0.07, einheit: "kg", anzeige: { einheit: "u", faktor: 1 / 1.66053906660e-27 }, auswertung: "d-v", mindest: 4 },
  tipps: [
    "Sammle je Geschwindigkeit mehrere Tausend Treffer. Lies den Abstand von zwei weit auseinander liegenden Maxima ab und teile durch die Zahl der Streifen dazwischen.",
    "Mit $d = \\frac{\\lambda \\cdot a}{g}$ und $\\lambda = \\frac{h}{m \\cdot v}$ gilt $d = \\frac{h \\cdot a}{m \\cdot g} \\cdot \\frac{1}{v}$. Die Steigung ist $\\frac{h \\cdot a}{m \\cdot g}$.",
    "Die Steigung steht in $\\mathsf{\\frac{\\mu m \\cdot m}{s}}$. Multipliziere mit $10^{-6}$ für SI-Einheiten, rechne $m = \\frac{h \\cdot a}{g \\cdot \\text{Steigung}}$ und teile durch $1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$. Zum Vergleich: $3{,}3 \\cdot 10^{-26}\\,\\mathsf{kg}$ sind etwa $20\\,\\mathsf{u}$.",
  ],
  fragen: { vorher: "Wird der Streifenabstand bei schnelleren Molekülen größer oder kleiner?", nachher: "Rechne für zwei deiner Messungen $d \\cdot v$ aus. Was zeigen dieses Produkt und die Gerade durch den Ursprung darüber, wie $d$ von $v$ abhängt?" },
  verstaendnis: {
    frage: "Du willst die statistische Unsicherheit der Masse halbieren. Was hilft am ehesten?",
    optionen: [
      "Etwa viermal so viele Treffer je Messung sammeln.",
      "Etwa doppelt so viele Treffer je Messung sammeln.",
      "Dieselben Treffer noch einmal genauer anschauen.",
    ],
    richtig: 0,
    erklaerung: "Die Streuung sinkt nur mit der Wurzel aus der Zahl der Treffer: Für halbe Unsicherheit braucht man viermal so viele. Das Molekül war übrigens C70, ein Fulleren mit $840\\,\\mathsf{u}$.",
  },
  kriterien: "Messauftrag: Der Abstand wird am Histogramm abgelesen, die Unsicherheit Δd kommt aus Teilstichproben. Ergebnis $840\\,\\mathsf{u}$ auf 7 %.",
  musterloesung: { messreihe: messreiheX },
};

const L_H: KursLevel = {
  id: "einzel-6-h",
  titel: "h aus dem Streifenabstand bei Elektronen bestimmen",
  sim: "einzelobjekte",
  zusatz: true,
  anknuepfung: "Der Streifenabstand verrät die Wellenlänge. Mit Elektronen verrät er auch die Konstante h.",
  aufgabe: "Einzelne Elektronen laufen auf einen Doppelspalt mit $g = 0{,}8\\,\\mathsf{\\mu m}$. Der Schirm ist $a = 40\\,\\mathsf{cm}$ entfernt. Lass das Muster entstehen und miss den Abstand benachbarter Maxima bei mindestens fünf Beschleunigungsspannungen. Bestimme aus der Auswertung das plancksche Wirkungsquantum.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss bei mindestens fünf Spannungen. Lass jeweils das Muster entstehen, zum Beispiel mit „+10 000“, und übernimm den Messwert.", regler: ["U", "rate"], bild: "eo-bild" },
    ],
    auswerten: "Bestimme aus der Auswertung $h$ in $\\mathsf{J \\cdot s}$. Es sind $g = 0{,}8\\,\\mathsf{\\mu m}$ und $a = 40\\,\\mathsf{cm}$.",
  },
  setup: { start: { versuch: 0, quelle: 1, U: 50, rate: 100, detektor: false, guete: 1, s: 0.3, lauf: 1 }, gesperrt: ["s", "versuch", "quelle", "detektor", "guete", "spalt", "lauf"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["d-U"] },
  anzeigen: ["eo-bild"],
  ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.03, einheit: "J·s", auswertung: "d-U", mindest: 5 },
  tipps: [
    "Lass bei jeder Spannung mehrere Tausend Treffer entstehen, dann sind die Maxima gut zu sehen. Die Tasten „+1000“ und „+10 000“ gehen schneller.",
    "Der Abstand benachbarter Maxima ist $d = \\frac{\\lambda \\cdot a}{g}$. Mit $\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U}}$ ist $d$ proportional zu $\\frac{1}{\\sqrt{U}}$.",
    "Die Steigung enthält $\\mathsf{\\mu m}$: Multipliziere sie mit $10^{-6}$, dann steht sie in Metern. Danach ist $h = \\frac{\\text{Steigung} \\cdot g \\cdot \\sqrt{2 \\cdot m \\cdot e}}{a}$ mit $g = 8 \\cdot 10^{-7}\\,\\mathsf{m}$ und $a = 0{,}4\\,\\mathsf{m}$.",
  ],
  fragen: { vorher: "Was passiert mit dem Abstand der Maxima, wenn du die Beschleunigungsspannung vervierfachst?" },
  kriterien: "Ergebnis innerhalb von 3 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
  musterloesung: { messreihe: [25, 40, 55, 75, 100].map((U) => ({ quelle: 1, U })) },
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 4 (eA)

const L_KOINZ: KursLevel = {
  id: "einzel-8-koinzidenz",
  titel: "Ein Photon oder zwei halbe?",
  sim: "einzelobjekte",
  anknuepfung: "Bisher hast du „einzelne Photonen“ nur aus der Schwäche des Lichts geschlossen. Gibt es einen Beweis, dass ein Photon sich nicht teilt?",
  lernziel: "Du erklärst, wie man mit der Koinzidenzmethode einzelne Photonen nachweist.",
  aufgabe: "Hinter einem Strahlteiler (halb durchlässiger Spiegel) zählen Detektor A und B. Entscheide vorher, was bei einzelnen Photonen passiert. Miss dann mit dem Laser und mit den Photonenpaaren je 100 s lang und vergleiche die gleichzeitigen Treffer.",
  ablauf: {
    vermuten: "Hinter einem Strahlteiler (halb durchlässiger Spiegel) zählen die Detektoren A und B.",
    tun: [
      { titel: "Laser", text: "Wähle den gedämpften Laser und $100\\,\\mathsf{s}$ Messzeit. Drücke „Messung starten“ und merke dir die gleichzeitigen Treffer.", regler: ["kq", "tor", "tau"] },
      { titel: "Paare", text: "Wähle „Photonenpaare“ und miss wieder $100\\,\\mathsf{s}$ lang. Vergleiche die gleichzeitigen Treffer.", regler: ["kq", "tor"] },
    ],
  },
  setup: { start: { versuch: 1, kq: 0, tor: 10, tau: 10, lauf: 1 }, gesperrt: ["versuch", "quelle"], schema: false, werkzeuge: ["geraetedaten"] },
  anzeigen: ["eo-zaehler"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Jeweils genau ein Photon trifft auf den Strahlteiler. Wie oft melden A und B gleichzeitig, verglichen mit dem Zufall bei unabhängigem Ansprechen?",
      optionen: ["viel seltener als zufällig erwartet", "ungefähr so oft wie zufällig erwartet", "viel häufiger als zufällig erwartet"],
      richtig: 0,
    },
    begruendung: {
      frage: "Was zeigen deine Zählungen bei den Photonenpaaren?",
      optionen: [
        "Ein Photon wird nur an einem der beiden Detektoren nachgewiesen. Es teilt sich nicht.",
        "Das Photon teilt sich in zwei Hälften, die beide Detektoren gleichzeitig auslösen.",
        "Die Detektoren sind zu langsam und verpassen die meisten gleichzeitigen Treffer.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Dann müssten A und B sehr oft zugleich melden. Vergleiche diese Zahl mit dem, was der Zufall erwarten lässt.",
        "Beim Laser zählen dieselben Detektoren viele gleichzeitige Treffer. Sie sind also schnell genug.",
      ],
      erklaerung: "Würde sich das Photon teilen, meldeten A und B oft gemeinsam. Dass das fast nie passiert, liegt nicht an den Detektoren: Beim Laser zählen dieselben Geräte so viele wie zufällig erwartet.",
    },
    versuch: [
      { groesse: "koinzidenzQuelle", ist: "paar", beschreibung: "Die Quelle erzeugt Photonenpaare" },
      { groesse: "messzeit", mindest: 100, beschreibung: "Die Messzeit beträgt 100 Sekunden" },
    ],
  },
  tipps: [
    "Vergleiche die Zahl „A und B gleichzeitig“ mit dem Wert, den der Zufall allein erwarten ließe. Die Zahl und die Formel stehen bei den Zählern.",
    "Beim Laser rechne $\\frac{N_{A} \\cdot N_{B} \\cdot \\tau}{T}$, bei den Paaren $\\frac{N_{A} \\cdot N_{B}}{N_{T}}$. Dabei ist $\\tau$ das Zeitfenster und $T$ die Messzeit.",
    "Bei den Paaren sind von A und B nur die Meldungen gezählt, die mit dem Auslöser T zusammenfallen. Teile die zwei Zahlen wie in der Formel.",
  ],
  fragen: { vorher: "Wenn eine Wasserwelle auf eine halb durchlässige Wand läuft: Wo kommt etwas an?" },
  verstaendnis: {
    frage: "Warum beweist stark gedämpftes Laserlicht allein noch nicht, dass es einzelne Photonen sind?",
    optionen: [
      "A und B sprechen dabei so oft gemeinsam an, wie unabhängiger Zufall erwarten lässt.",
      "A und B sprechen dabei nie an, weil das Licht für die Detektoren zu schwach ist.",
      "Gedämpftes Laserlicht hat eine andere Wellenlänge als das helle Laserlicht.",
    ],
    richtig: 0,
    erklaerung: "Im Laserlicht kommen manchmal zwei Photonen kurz hintereinander. Erst eine Quelle mit Auslösedetektor liefert nachweislich Einzelphotonen, und dort verschwinden die gemeinsamen Meldungen fast ganz.",
  },
  kriterien: "Koinzidenzmethode: Antikorrelation bei heralded Einzelphotonen. Fehlvorstellung „am Strahlteiler wird das Photon halbiert“.",
  musterloesung: { zustand: { kq: 1, tor: 100 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_KOINZ: ErklaerLevel = {
  art: "erklaeren",
  id: "einzel-e-koinzidenz",
  titel: "Die Koinzidenzmethode",
  anknuepfung: "Bei Photonenpaaren melden A und B fast nie gleichzeitig. Daran erkennt man ein einzelnes Photon.",
  lernziel: "Du erläuterst die Koinzidenzmethode zum Nachweis einzelner Photonen.",
  bloecke: [
    { typ: "text", text: "Ein Koinzidenzzähler zählt, wenn zwei Detektoren innerhalb eines kurzen Zeitfensters $\\tau$ ansprechen." },
    { typ: "text", text: "Die Quelle erzeugt Photonen paarweise. Das eine meldet sich bei T und kündigt das andere an. Nur in diesen Momenten wird an A und B geschaut." },
    { typ: "bild", bild: "einzelobjekte-koinzidenz", unterschrift: "Schicke Photonen nacheinander auf den Strahlteiler." },
    { typ: "formel", tex: "N_{\\mathsf{zuf}} = \\frac{N_{A} \\cdot N_{B} \\cdot \\tau}{T}", text: "Laser: So viele gemeinsame Meldungen erwartet man zufällig. $N_{A}$, $N_{B}$: Meldungen der Detektoren, $\\tau$: Zeitfenster, $T$: Messzeit." },
    { typ: "formel", tex: "N_{\\mathsf{zuf}} = \\frac{N_{A} \\cdot N_{B}}{N_{T}}", text: "Photonenpaare: $N_{A}$, $N_{B}$ zählen nur gemeinsam mit dem Auslösedetektor, $N_{T}$ ist die Zahl seiner Meldungen." },
    { typ: "merke", text: "Koinzidenzmethode: Ein Photon eines Paares meldet sich am Auslösedetektor und kündigt das andere an. Sprechen hinter einem Strahlteiler zwei Detektoren viel seltener gleichzeitig an als zufällig erwartet, kommen die Photonen einzeln und werden nicht geteilt." },
  ],
  fragen: [
    {
      frage: "Die Zahl der gemeinsamen Meldungen ist nur 2 % von $N_{\\mathsf{zuf}}$. Was bedeutet das?",
      optionen: ["Die Quelle liefert fast immer einzelne Photonen.", "Die Quelle liefert vor allem Photonenpaare.", "Der Strahlteiler lässt fast kein Licht durch."],
      richtig: 0,
      erklaerung: "Viel weniger gemeinsame Meldungen als zufällig erwartet heißt: Ein Photon landet entweder bei A oder bei B, selten sind zwei da.",
    },
  ],
};

const L_UNBEST: KursLevel = {
  id: "einzel-9-unschaerfe",
  titel: "Schmaler Spalt, breites Bild",
  sim: "einzelobjekte",
  anknuepfung: "Jetzt ist nur noch ein Spalt offen. Du legst damit fest, wo das Photon quer zur Flugrichtung war.",
  lernziel: "Du misst, dass ein schmalerer Spalt ein breiteres Beugungsbild gibt, und deutest das mit der Unbestimmtheit.",
  aufgabe: "Ein Spalt der Breite $b$ lässt Photonen durch. Miss die Breite $B$ des mittleren Maximums (von Minimum zu Minimum) bei mindestens vier Spaltbreiten und lies sie selbst ab. Sage dann aus deiner Ausgleichsgeraden voraus: Wie breit wäre es bei $b = 40\\,\\mathsf{\\mu m}$? So schmal lässt sich der Spalt nicht stellen.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Miss bei mindestens vier Spaltbreiten. Sammle Treffer, übernimm den Messwert und trag die abgelesene Breite $B$ des mittleren Maximums (Minimum zu Minimum) ein.", regler: ["bE", "rate"], bild: "eo-bild" },
    ],
    auswerten: "Sage aus deiner Ausgleichsgeraden voraus, wie breit das mittlere Maximum bei $b = 40\\,\\mathsf{\\mu m}$ wäre. Gib $B$ in $\\mathsf{mm}$ ein.",
  },
  setup: { start: { versuch: 0, quelle: 0, farbe: 1, spalt: 1, bE: 100e-6, rate: 100, detektor: false, guete: 1, s: 0, lauf: 1, ablesen: 1 }, gesperrt: ["s", "versuch", "quelle", "farbe", "spalt", "detektor", "guete", "ablesen", "lauf"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["B-b"], ergebnisVerbergen: true },
  anzeigen: ["eo-bild"],
  ziel: { typ: "ergebnis", groesse: "B", wert: 2 * K.photon.a * Math.tan(Math.asin(532e-9 / 40e-6)), relTol: 0.08, einheit: "m", anzeige: { einheit: "mm", faktor: 1e3 }, auswertung: "B-b", mindest: 4 },
  tipps: [
    "Die beiden ersten Minima liegen links und rechts neben dem mittleren Maximum, dort gibt es fast keine Treffer. Miss den Abstand zwischen ihnen.",
    "Trage $B$ gegen $\\frac{1}{b}$ auf. Liegt eine Ursprungsgerade vor, ist $B \\cdot b$ für alle Spalte gleich: Das ist die Steigung.",
    "Die Steigung steht in $\\mathsf{mm \\cdot m}$. Teile sie durch $b = 40\\,\\mathsf{\\mu m} = 4 \\cdot 10^{-5}\\,\\mathsf{m}$, dann hast du $B$ in $\\mathsf{mm}$.",
  ],
  fragen: { vorher: "Wird das Bild breiter oder schmaler, wenn du den Spalt verengst?", nachher: "Berechne aus deiner Steigung $B \\cdot b$ das Produkt $\\Delta x \\cdot \\Delta p = \\frac{h \\cdot B \\cdot b}{2 \\cdot \\lambda \\cdot a}$ mit $\\lambda = 532\\,\\mathsf{nm}$ und $a = 1\\,\\mathsf{m}$. Vergleiche es mit $h$." },
  verstaendnis: {
    frage: "Was folgt, wenn du den Spalt immer schmaler machst?",
    optionen: [
      "Der Ort wird genauer festgelegt, der Querimpuls streut dafür stärker.",
      "Ort und Querimpuls werden gleichzeitig genauer festgelegt.",
      "Der Ort wird ungenauer, der Querimpuls bleibt gleich.",
    ],
    richtig: 0,
    erklaerung: "Das Produkt der beiden Streuungen bleibt in der Größenordnung von $h$. Gleichzeitig beliebig klein können sie nicht werden.",
  },
  kriterien: "Vorhersage aus der eigenen Geraden: $B = 26{,}6\\,\\mathsf{mm}$ auf 8 %. Unbestimmtheit an einem Beispiel: $\\Delta x \\cdot \\Delta p \\approx h$. Fehlvorstellung „das liegt an ungenauen Messgeräten“.",
  musterloesung: { messreihe: [60e-6, 80e-6, 120e-6, 160e-6, 200e-6].map((bE) => ({ quelle: 0, spalt: 1, bE })) },
};

const E_UNBEST: ErklaerLevel = {
  art: "erklaeren",
  id: "einzel-e-unschaerfe",
  titel: "Unbestimmtheit von Ort und Impuls",
  anknuepfung: "Je schmaler der Spalt, desto breiter das Bild, und $B \\cdot b$ bleibt gleich. Was sagt das über Ort und Impuls?",
  lernziel: "Du veranschaulichst die Unbestimmtheit am Einzelspalt.",
  bloecke: [
    { typ: "text", text: "Ein Spalt der Breite $b$ legt den Ort quer zur Flugrichtung nur bis auf $\\Delta x = b$ fest." },
    { typ: "bild", bild: "einzelobjekte-unschaerfe", unterschrift: "Verstelle den Spalt und beobachte das mittlere Maximum." },
    { typ: "text", text: "Hinter dem Spalt fliegen die Photonen in verschiedene Richtungen. Ihr Impuls quer zur Flugrichtung streut um etwa $\\Delta p$." },
    { typ: "formel", tex: "\\Delta p \\approx p \\cdot \\sin(\\alpha_{1}) = \\frac{h}{\\lambda} \\cdot \\frac{\\lambda}{b} = \\frac{h}{b}", text: "$\\alpha_{1}$: Winkel zur ersten dunklen Stelle mit $\\sin(\\alpha_{1}) = \\frac{\\lambda}{b}$, $p = \\frac{h}{\\lambda}$: Impuls der Photonen." },
    { typ: "formel", tex: "\\Delta x \\cdot \\Delta p \\gtrsim \\frac{h}{4 \\cdot \\pi}", text: "So wird die Grenze üblicherweise geschrieben. Beim Spalt findest du ein Produkt etwa bei $h$, also sogar darüber." },
    { typ: "merke", text: "Unbestimmtheit: Die Streuungen von Ort und Querimpuls können nicht beide beliebig klein sein. Das ist eine Eigenschaft der Quantenobjekte, kein Fehler der Messgeräte." },
  ],
  fragen: [
    {
      frage: "Warum lässt sich die Unbestimmtheit nicht durch bessere Messgeräte beseitigen?",
      optionen: ["Sie gehört zum Zustand des Quantenobjekts selbst.", "Die Geräte sind noch nicht genau genug gebaut.", "Die Photonen stoßen am Spaltrand zufällig an."],
      richtig: 0,
      erklaerung: "Die Verteilung der Treffer ist schon durch den Aufbau festgelegt, auch mit perfekter Kamera. Sie folgt aus der Wellenbeschreibung, nicht aus Stößen oder Messfehlern.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel

const KAPITEL: KursKapitel[] = [
  {
    id: "einzel-treffer",
    titel: "Licht in Portionen",
    lernziel: "Du beobachtest und deutest das Trefferbild bei sehr schwachem Licht.",
    frage: "Was passiert am Doppelspalt, wenn das Licht immer schwächer wird?",
    fazit: "Licht kommt in einzelnen Treffern an, und jeder Ort ist zufällig. Offen ist, wer dann die Streifen festlegt.",
    level: [L_DIMMEN, L_ZUFALL, E_PHOTON],
  },
  {
    id: "einzel-zeiger",
    titel: "Was das Muster vorhersagt",
    lernziel: "Du berechnest die Nachweiswahrscheinlichkeit mit Zeigern und erklärst die Komplementarität.",
    frage: "Wenn jeder Treffer zufällig ist: Wer legt dann die Streifen fest?",
    fazit: "Die Zeiger beider Spalte legen die Wahrscheinlichkeit fest. Kennt man den Weg, sind die Streifen weg. Offen ist, ob das nur für Licht gilt.",
    level: [L_ZEIGER, E_ZEIGER, L_DETEKTOR, E_KOMPLEMENT],
  },
  {
    id: "einzel-masse",
    titel: "Teilchen mit Masse",
    lernziel: "Du überträgst die Deutung auf Elektronen und Moleküle und wiegst ein Molekül.",
    frage: "Gilt das auch für Teilchen mit Ruhemasse?",
    fazit: "Ja, mit der Wellenlänge $\\lambda = \\frac{h}{m \\cdot v}$. Selbst Moleküle aus Dutzenden Atomen zeigen Streifen.",
    level: [L_ELEKTRON, E_BROGLIE, L_MASSE, L_H],
  },
  {
    id: "einzel-genau",
    titel: "Genauer hingeschaut",
    lernziel: "Du weist einzelne Photonen nach und erklärst die Unbestimmtheit.",
    frage: "Woher weißt du, dass es einzelne Photonen sind, und wie genau lassen sich Ort und Impuls festlegen?",
    fazit: "Die Koinzidenzmethode zeigt, dass Photonen sich nicht teilen, und Ort und Querimpuls lassen sich nicht zugleich beliebig scharf festlegen. Was einzelne Photonen in einem Interferometer mit zwei getrennten Wegen tun, untersuchst du im Mach-Zehnder-Kurs.",
    niveau: "eA",
    level: [L_KOINZ, E_KOINZ, L_UNBEST, E_UNBEST],
  },
];

export const KURS: KursDef = {
  beschreibung: "Du schickst Photonen, Elektronen und Moleküle einzeln durch den Doppelspalt und deutest, was die Treffer verraten.",
  leitfrage: "Was macht ein einzelnes Photon am Doppelspalt?",
  antwort: "Es wird an genau einem zufälligen Ort nachgewiesen. Wie wahrscheinlich jeder Ort ist, legen die Zeiger beider Spalte fest, deshalb bauen viele Treffer Streifen auf. Ist bekannt, durch welchen Spalt es kam, verschwinden die Streifen. Dasselbe gilt für Elektronen und Moleküle mit $\\lambda = \\frac{h}{m \\cdot v}$.",
  kapitel: KAPITEL,
};

/** Alle Simulations-Level des Kurses (Verzeichnis der Simulationen und Selbsttest) */
export const EINZEL_LEVEL: KursLevel[] = KAPITEL.flatMap((k) => k.level).filter((l): l is KursLevel => !("art" in l));
