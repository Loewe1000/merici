// Kurs „Plattenkondensator“: eine Untersuchung zur Frage, wie viel Ladung auf zwei Metallplatten passt.
//   1 Ladung und Aufbau (gA): Ladung ablesen (freiwillig), Einheiten (freiwillig), Q gegen U, Kapazität, Abstand, Fläche, Messauftrag elektrische Feldkonstante
//   2 Das Feld (gA): Kraft auf eine Probeladung (Messreihe), Feldstärke, Ausschlag einstellen (freiwillig)
//   3 Abgeklemmt: Spannung und Energie (gA): Quelle getrennt, Energie des Feldes
//   4 Dielektrikum (eA): Glas an der Quelle und getrennt (freiwillig), Messauftrag Dielektrizitätszahl
//   5 Potenzial (eA): Spannung als Potenzialdifferenz
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten, der dritte zeigt den Rechenweg und nie den Zahlwert), Verständnisfrage und eine Musterlösung,
// die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { EPS0 } from "../kern/schaltung";
import { K, kraftProbe, normalisiere } from "./physik";

/** ε_r von „Material X“ (Soll des Ergebnislevels) */
export const MATERIAL_X = K.eps[2];

/** Grundaufbau: Luft, 5 mm, 250 cm², 200 V, Quelle angeschlossen, ohne Probeladung */
const BASIS = { d: 5e-3, A: 2.5e-2, eps: 1, einschub: 1, Uq: 200, getrennt: false, probe: false };
/** Grundaufbau mit auf 100 V geladenen und dann getrennten Platten */
const GETRENNT = { ...BASIS, Uq: 100, getrennt: true };

const L_GETRENNT: KursLevel = {
  id: "kond-2-getrennt",
  titel: "Plattenabstand bei getrennter Quelle",
  sim: "kondensator",
  anknuepfung: "Bisher hing die Quelle immer an den Platten. Was passiert, wenn du sie abklemmst und dann an den Platten ziehst?",
  lernziel: "Du erkennst, dass bei getrennter Quelle die Ladung gleich bleibt und die Spannung mit dem Plattenabstand wächst (gA).",
  aufgabe: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und dann von der Quelle getrennt. Bringe die Spannung auf $200\\,\\mathsf{V}$. Rechne zuerst aus, welchen Abstand du brauchst, und stelle ihn dann ein. Beobachte am Versuch die Ladungen und Feldlinien.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und getrennt. Rechne aus, bei welchem Abstand $200\\,\\mathsf{V}$ anliegen, und stelle ihn ein.", regler: ["d"], bild: "buehne" }],
  },
  setup: { start: { ...GETRENNT, d: 4e-3, energie: false }, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt"], schema: true, ansicht: "messblick", werkzeuge: ["schema"] },
  anzeigen: ["kd-zahlen"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "getrennt", ist: true, beschreibung: "Die Quelle ist getrennt" },
      { groesse: "U", wert: 200, tol: 5, beschreibung: "Zwischen den Platten liegen 200 V (auf 5 V genau)" },
    ],
  },
  tipps: [
    "Die Quelle ist getrennt, also kann keine Ladung zu den Platten oder von ihnen weg. Was bleibt dann gleich?",
    "Die Ladung $Q$ bleibt gleich. Die Kapazität $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ sinkt, wenn $d$ größer wird. Was folgt aus $U = \\frac{Q}{C}$?",
    "Schreibe $U = \\frac{Q}{C}$ für beide Zustände auf. $C$ ist proportional zu $\\frac{1}{d}$. Um welchen Faktor muss sich $C$ ändern, damit aus $100\\,\\mathsf{V}$ die doppelte Spannung wird? Rechne vom Startwert $d = 4\\,\\mathsf{mm}$ aus.",
  ],
  fragen: {
    vorher: "Was bleibt beim Ziehen gleich: die Ladung, die Spannung oder beides? Begründe.",
    nachher: "Zieh noch einmal und beobachte die Feldlinien: Rücken sie weiter auseinander? Was sagt dir das über das Feld?",
  },
  verstaendnis: {
    frage: "Warum steigt die Spannung, wenn du die Platten bei getrennter Quelle auseinanderziehst?",
    optionen: [
      "Die Kapazität steigt, deshalb steigt auch die Spannung.",
      "$Q$ bleibt gleich, $C$ sinkt, und $U = \\frac{Q}{C}$ steigt.",
      "Beim Auseinanderziehen leistest du Arbeit, die als zusätzliche Ladung auf den Platten landet.",
    ],
    richtig: 1,
    erklaerung: "Ohne Quelle kann keine Ladung zu den Platten oder weg. Mit kleinerem $C$ und gleichem $Q$ muss $U = \\frac{Q}{C}$ größer werden.",
  },
  kriterien: "Q bleibt erhalten, $U \\sim d$. Musterlösung $d = 8\\,\\mathsf{mm}$.",
  musterloesung: { zustand: { d: 8e-3 } },
};

const L_EPSR: KursLevel = {
  id: "kond-4-epsr",
  titel: "Die Dielektrizitätszahl von Material X bestimmen",
  sim: "kondensator",
  messauftrag: true,
  anknuepfung: "Ein Dielektrikum vergrößert die Kapazität um den Faktor $\\varepsilon_{r}$. Damit kannst du einen unbekannten Stoff untersuchen.",
  lernziel: "Du bestimmst die Dielektrizitätszahl eines unbekannten Materials aus der Steigung der Geraden $C$ gegen $\\frac{1}{d}$ (eA).",
  aufgabe: "Zwischen den Platten liegt ein Stapel dünner Folien aus dem unbekannten Material X. Mit dem Abstand änderst du auch die Zahl der Folien. Bestimme die Dielektrizitätszahl $\\varepsilon_{r}$ mit dem Messverstärker für die Ladung. Nimm mindestens fünf Messwerte nach deinem Messplan.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Zwischen den Platten liegt Material X. Miss mindestens fünf Werte nach deinem Messplan. Lies $Q$ am Messverstärker ab und trag es in nC ein.", regler: ["Uq", "d", "A"], bild: "kd-geraet" }],
    auswerten: "Bestimme aus der Geraden $C$ gegen $\\frac{1}{d}$ die Dielektrizitätszahl $\\varepsilon_{r}$ von Material X. Sie hat keine Einheit.",
  },
  setup: { start: { ...BASIS, eps: MATERIAL_X, ablesen: 2 }, gesperrt: ["eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["C-1/d"] },
  anzeigen: ["kd-geraet"],
  ziel: { typ: "ergebnis", groesse: "ε_r", wert: MATERIAL_X, relTol: 0.05, einheit: "", auswertung: "C-1/d", mindest: 5 },
  messplan: [
    { frage: "Was veränderst du von Messung zu Messung?", optionen: ["den Plattenabstand $d$", "Abstand und Fläche zugleich", "nichts, ich wiederhole nur"], richtig: 0, erklaerung: "Du brauchst eine Größe, die du gezielt änderst. Ändern sich zwei zugleich oder gar keine, erkennst du keinen Zusammenhang." },
    { frage: "Was hältst du dabei fest?", optionen: ["die Fläche $A$ und die Spannung $U$", "die Ladung $Q$ und den Abstand $d$", "nur die Ladung $Q$ auf den Platten"], richtig: 0, erklaerung: "Die Ladung ist das, was du misst, sie darf sich ändern. Festhalten musst du alles, was sonst noch auf die Ladung wirkt." },
  ],
  tipps: [
    "Du willst $C$ gegen $\\frac{1}{d}$ auftragen. Welche anderen Größen in $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ dürfen sich dann zwischen den Messungen nicht ändern? Lies $Q$ jedes Mal am Zeiger ab: Zähle die kleinen Teilstriche zwischen zwei Zahlen, um den Wert eines Teils zu bestimmen.",
    "Nach $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ ist $C$ proportional zu $\\frac{1}{d}$, solange $A$ und $\\varepsilon_{r}$ gleich bleiben. Die Steigung der Ursprungsgeraden ist $\\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot A$.",
    "Löse nach $\\varepsilon_{r}$ auf: $\\varepsilon_{r} = \\frac{\\text{Steigung}}{\\varepsilon_{0} \\cdot A}$ mit der Plattenfläche $A$ aus deiner Tabelle.",
  ],
  fragen: {
    vorher: "Wie ändert sich die Ladung auf den Platten, wenn du ein Dielektrikum einschiebst und die Quelle angeschlossen bleibt?",
    nachher: "Vergleiche dein Ergebnis mit Kunststoff ($2{,}3$) und Glas ($6{,}0$). Welchem Stoff ähnelt das Material X eher?",
  },
  verstaendnis: {
    frage: "Die Messpunkte von $C$ gegen $\\frac{1}{d}$ liegen auf einer Ursprungsgeraden. Was bedeutet das?",
    optionen: [
      "$C$ ist proportional zu $\\frac{1}{d}$: Halber Abstand gibt doppelte Kapazität.",
      "Weil die Gerade durch den Ursprung geht, ist $C$ proportional zu $d$.",
      "Die Gerade zeigt, dass $C$ mit dem Abstand linear abnimmt.",
    ],
    richtig: 0,
    erklaerung: "Aus $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ folgt: Verdoppelst du $\\frac{1}{d}$, verdoppelt sich $C$. Die Steigung enthält $\\varepsilon_{r}$.",
  },
  kriterien: "Ergebnis innerhalb von 5 % von $\\varepsilon_{r} = 3{,}4$. $Q$ wird am Messverstärker abgelesen (halber Skalenteil Toleranz, Selbsttest: auch im ungünstigsten Fall innerhalb 5 %). Plattenfläche und Spannung sind frei; ändern sie sich zwischen den Zeilen, meldet die Auswertung (Wächter) den Grund und rechnet nicht.",
  musterloesung: { messreihe: [2e-3, 3e-3, 4e-3, 6e-3, 8e-3, 12e-3].map((d) => ({ d })) },
};

/** Messauftrag (gA): elektrische Feldkonstante aus C gegen 1/d in Luft. Die Auswertung zeigt nur die Steigung, ε0 rechnet das Kind selbst. */
const L_FELDKONSTANTE: KursLevel = {
  id: "kond-12-feldkonstante",
  titel: "Die elektrische Feldkonstante bestimmen",
  sim: "kondensator",
  anknuepfung: "$C$ wächst mit der Fläche $A$ und sinkt mit dem Abstand $d$. Aber mit welcher Zahl rechnet man aus $A$ und $d$ die Kapazität aus?",
  messauftrag: true,
  lernziel: "Du planst eine Messreihe zur Kapazität und bestimmst aus der Steigung von $C$ gegen $\\frac{1}{d}$ die elektrische Feldkonstante (gA).",
  aufgabe: "Du hast gesehen: $C$ wächst mit $A$ und sinkt mit $d$. Zusammen gilt $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$. $\\varepsilon_{0}$ heißt elektrische Feldkonstante. Bestimme sie aus deinen Messwerten in $\\mathsf{\\frac{pF}{m}}$. Nimm mindestens fünf Messwerte nach deinem Messplan.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss mindestens fünf Werte nach deinem Messplan. Lies $Q$ am Messverstärker ab und trag es in nC ein.", regler: ["Uq", "d", "A"], bild: "kd-geraet" }],
    auswerten: "Es gilt $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$. Bestimme $\\varepsilon_{0}$ aus der Steigung von $C$ gegen $\\frac{1}{d}$ und gib den Wert in $\\mathsf{\\frac{pF}{m}}$ an.",
  },
  setup: { start: { ...BASIS, ablesen: 2 }, gesperrt: ["eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["C-1/d-luft"], ergebnisVerbergen: true },
  anzeigen: ["kd-geraet"],
  ziel: { typ: "ergebnis", groesse: "ε_0", wert: EPS0, relTol: 0.05, einheit: "F/m", anzeige: { einheit: "pF/m", faktor: 1e12 }, auswertung: "C-1/d-luft", mindest: 5 },
  messplan: [
    { frage: "Was veränderst du von Messung zu Messung?", optionen: ["den Plattenabstand $d$", "Abstand und Fläche zugleich", "nichts, ich wiederhole nur"], richtig: 0, erklaerung: "Du brauchst eine Größe, die du gezielt änderst. Ändern sich zwei zugleich oder gar keine, erkennst du keinen Zusammenhang." },
    { frage: "Was hältst du dabei fest?", optionen: ["die Fläche $A$ und die Spannung $U$", "die Ladung $Q$ und den Abstand $d$", "nur die Ladung $Q$ auf den Platten"], richtig: 0, erklaerung: "Die Ladung ist das, was du misst, sie darf sich ändern. Festhalten musst du alles, was sonst noch auf die Ladung wirkt." },
    { frage: "Was trägst du auf, damit eine Ursprungsgerade entstehen kann?", optionen: ["$C$ über $\\frac{1}{d}$", "$C$ über $d$", "$C$ über $d^{2}$"], richtig: 0, erklaerung: "Die Kapazität wird mit wachsendem Abstand kleiner. Über $d$ oder $d^{2}$ entsteht deshalb eine fallende Kurve, keine Ursprungsgerade." },
  ],
  tipps: [
    "Aus jeder Zeile folgt eine Kapazität $C = \\frac{Q}{U}$. Wähle deine Abstände weit auseinander, und halte Fläche und Spannung fest.",
    "Die Ursprungsgerade $C$ über $\\frac{1}{d}$ hat die Steigung $\\varepsilon_{0} \\cdot A$.",
    "Die Steigung steht in $\\mathsf{pF \\cdot m}$. Die Fläche gehört in $\\mathsf{m}^{2}$, zum Beispiel $400\\,\\mathsf{cm}^{2} = 0{,}040\\,\\mathsf{m}^{2}$. Teile die Steigung durch $A$, dann hast du $\\varepsilon_{0}$ in $\\mathsf{\\frac{pF}{m}}$.",
  ],
  fragen: { nachher: "Wiederhole gedanklich die Messung mit doppelter Fläche. Was ändert sich an der Steigung, was an deinem Ergebnis? Auch Kabel haben eine Kapazität: Wie sähe man sie in deinem Diagramm?" },
  verstaendnis: {
    frage: "Was begrenzt in diesem Versuch die Genauigkeit deines Werts am stärksten?",
    optionen: ["das Ablesen des Zeigers, vor allem bei kleinem Ausschlag", "die Zahl der Nachkommastellen, die der Taschenrechner anzeigt", "die Reihenfolge, in der du die Abstände nacheinander einstellst"],
    richtig: 0,
    erklaerung: "Der Zeiger lässt sich nur auf etwa einen halben Teilstrich ablesen. Mehr Stellen im Rechner und eine andere Reihenfolge machen die Messung nicht genauer. An echten Platten stört außerdem das Feld am Rand.",
  },
  kriterien: "Messauftrag: Ergebnis innerhalb von 5 % von $\\varepsilon_{0} = 8{,}85\\,\\mathsf{\\frac{pF}{m}}$. Die Auswertung zeigt nur die Steigung. Typischer Fehler: Fläche in $\\mathsf{cm}^{2}$ eingesetzt. Zum Nachfragen: Zuleitungen haben eine eigene Kapazität, sie erschiene als Achsenabschnitt.",
  musterloesung: { messreihe: [2e-3, 3e-3, 4e-3, 6e-3, 8e-3, 12e-3].map((d) => ({ d })) },
};

const L_VORHERSAGE_ABSTAND: KursLevel = {
  id: "kond-1-vorhersage-abstand",
  titel: "Vorhersage: Halber Plattenabstand",
  sim: "kondensator",
  anknuepfung: "Die Spannung ändert die Kapazität nicht. Dann muss es am Aufbau der Platten liegen.",
  lernziel: "Du sagst voraus, wie die Kapazität vom Plattenabstand abhängt, und prüfst es am Versuch (gA).",
  aufgabe: "Die Platten stehen $5{,}0\\,\\mathsf{mm}$ auseinander, die Quelle bleibt angeschlossen. Du halbierst den Abstand. Entscheide zuerst, was mit der Kapazität $C$ geschieht. Probiere es dann aus und begründe.",
  ablauf: {
    vermuten: "Die Platten stehen $5{,}0\\,\\mathsf{mm}$ auseinander, die Quelle bleibt angeschlossen. Du halbierst gleich den Abstand.",
    tun: [{ titel: "Zusammenschieben", text: "Stelle den Plattenabstand auf $2{,}5\\,\\mathsf{mm}$. Beobachte, was sich ändert.", regler: ["d"], bild: "buehne" }],
  },
  setup: { start: { ...BASIS }, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  anzeigen: ["kd-zahlen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $C$, wenn du den Plattenabstand halbierst?",
      optionen: ["$C$ wird halb so groß.", "$C$ bleibt gleich.", "$C$ wird doppelt so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "C", wert: 8.854e-11, tol: 1e-12, beschreibung: "Du hast den Plattenabstand auf 2,5 mm gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "$C$ verdoppelt sich, weil die Quelle bei halbem Abstand mehr Spannung an die Platten liefert.",
        "$C$ verdoppelt sich, weil auf dem kürzeren Weg weniger Ladung zwischen den Platten verloren geht.",
        "$C$ verdoppelt sich, weil sich die näheren Ladungen stärker anziehen und so mehr auf die Platten passt.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Die Quelle hält ihre Spannung fest, auch bei halbem Abstand. Vergleiche die Spannung im Zahlenkasten vorher und nachher.",
        "Durch die Luft zwischen den Platten wandert keine Ladung. Deshalb geht auch auf einem längeren Weg nichts verloren.",
        null,
      ],
      erklaerung: "Die Quelle hält die Spannung fest. Bei halbem Abstand fließt doppelt so viel Ladung auf die Platten, also ist $C = \\frac{Q}{U}$ doppelt so groß.",
    },
  },
  tipps: [
    "Stelle den Abstand kleiner und achte auf die Zahl für die Kapazität. Wird sie größer oder kleiner?",
    "Die Spannung bleibt gleich. Sieh nach, was mit der Ladung $Q$ passiert. Was wirkt zwischen den ungleichen Ladungen, wenn sie näher rücken?",
    "Die Spannung bleibt fest. Vergleiche die Ladung bei $5{,}0\\,\\mathsf{mm}$ und bei $2{,}5\\,\\mathsf{mm}$: Teile den neuen Wert durch den alten.",
  ],
  verstaendnis: {
    frage: "Du willst die Kapazität verdoppeln, ohne den Abstand zu ändern. Was kannst du tun?",
    optionen: ["Die Plattenfläche verdoppeln.", "Die Plattenfläche halbieren.", "Die Spannung der Quelle verdoppeln."],
    richtig: 0,
    erklaerung: "$C$ ist proportional zur Fläche $A$. Die Spannung der Quelle ändert $Q$, aber nicht $C$.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: $C$ hänge von der Spannung ab.",
  musterloesung: { zustand: { d: 2.5e-3 }, vorhersage: { wahl: 2, begruendung: 2 } },
};

const L_VORHERSAGE_DIELEKTRIKUM: KursLevel = {
  id: "kond-3-vorhersage-dielektrikum",
  titel: "Vorhersage: Glas zwischen den Platten",
  sim: "kondensator",
  anknuepfung: "Bisher war Luft zwischen den Platten. Was ändert ein Stoff, der keinen Strom leitet?",
  lernziel: "Du sagst voraus, wie ein Dielektrikum bei angeschlossener Quelle die Kapazität und die Ladung verändert (eA).",
  aufgabe: "Die Quelle bleibt angeschlossen und hält $200\\,\\mathsf{V}$. Du schiebst eine Glasplatte ($\\varepsilon_{r} = 6{,}0$) ganz zwischen die Platten. Entscheide zuerst, was mit der Ladung $Q$ auf den Platten geschieht. Probiere es dann aus und begründe.",
  ablauf: {
    vermuten: "Die Quelle bleibt angeschlossen und hält $200\\,\\mathsf{V}$. Du schiebst gleich eine Glasplatte ($\\varepsilon_{r} = 6{,}0$) ganz zwischen die Platten.",
    tun: [{ titel: "Glas einschieben", text: "Wähle als Dielektrikum Glas und schiebe es ganz ein ($100\\,\\%$). Beobachte die Ladung $Q$.", regler: ["eps", "einschub"], bild: "buehne" }],
  },
  setup: { start: { ...BASIS }, gesperrt: ["Uq", "A", "d", "getrennt", "probe"], schema: false, werkzeuge: [] },
  anzeigen: ["kd-zahlen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $Q$, wenn du das Glas ganz einschiebst?",
      optionen: ["$Q$ sinkt auf ein Sechstel.", "$Q$ bleibt gleich.", "$Q$ wird sechsmal so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "C", wert: 2.656e-10, tol: 2e-12, beschreibung: "Das Glas steckt ganz zwischen den Platten" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Glas ist ein Isolator. Deshalb kann keine Ladung mehr zu den Platten fließen, $Q$ bleibt gleich.",
        "Die Spannung ist fest, $C$ wird sechsmal so groß, also fließt mehr Ladung: $Q = C \\cdot U$.",
        "Das Glas verstärkt die Spannung im Feld der Platten, deshalb steigt auch die Ladung $Q$.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Die Ladung fließt nicht durch das Glas, sondern über die Leitungen, und die Quelle ist noch angeschlossen. Sieh nach, was mit $Q$ passiert ist.",
        null,
        "Die Spannung gibt allein die Quelle vor. Vergleiche die Spannung im Zahlenkasten vorher und nachher.",
      ],
      erklaerung: "Das Dielektrikum vergrößert $C$ um den Faktor $\\varepsilon_{r}$. Bei fester Spannung wächst $Q = C \\cdot U$ im selben Verhältnis.",
    },
  },
  tipps: [
    "Wähle bei „Dielektrikum zwischen den Platten“ das Glas und schiebe es ganz ein. Beobachte die Ladung auf den Platten.",
    "Die Quelle ist angeschlossen und hält die Spannung fest. Nur die Kapazität ändert sich. Was folgt daraus für die Ladung?",
    "Aus $Q = C \\cdot U$ mit gleichem $U$ folgt $\\frac{Q_{\\mathrm{neu}}}{Q_{\\mathrm{alt}}} = \\frac{C_{\\mathrm{neu}}}{C_{\\mathrm{alt}}}$. Mit Dielektrikum gilt $C_{\\mathrm{neu}} = \\varepsilon_{r} \\cdot C_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Bei angeschlossener Quelle ($200\\,\\mathsf{V}$) steigt $Q$ durch das Glas auf das Sechsfache. Woher kommt die zusätzliche Ladung auf den Platten?",
    optionen: [
      "$C$ ist größer, bei gleicher Spannung passt mehr Ladung auf die Platten.",
      "Das Glas gibt Ladung ab, die zu den Platten wandert.",
      "Das Feld im Glas ist stärker, deshalb zieht es mehr Ladung an.",
    ],
    richtig: 0,
    erklaerung: "Die Spannung blieb bei $200\\,\\mathsf{V}$, der Abstand blieb gleich, also auch das Feld $E = \\frac{U}{d}$. Das Dielektrikum hat $C$ vergrößert, deshalb ist $Q = C \\cdot U$ größer. Die Ladung kommt aus der Quelle, nicht aus dem Glas.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Bei getrennter Quelle ist es umgekehrt (nächstes Level).",
  musterloesung: { zustand: { eps: 6, einschub: 1 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_FLAECHE: KursLevel = {
  id: "kond-5-flaeche",
  titel: "Die Kapazität auf 63 pF einstellen",
  sim: "kondensator",
  anknuepfung: "Der Abstand wirkt auf die Kapazität. Außer ihm kannst du auch die Fläche der Platten ändern.",
  lernziel: "Du erkennst, dass $C$ proportional zur Plattenfläche $A$ ist, und stellst die Kapazität damit gezielt ein (gA).",
  aufgabe: "Die Platten haben $250\\,\\mathsf{cm}^{2}$, der Abstand bleibt $5{,}0\\,\\mathsf{mm}$. Stelle zuerst $500\\,\\mathsf{cm}^{2}$ ein und vergleiche $C$ mit dem Startwert. Bringe dann $C$ auf etwa $63\\,\\mathsf{pF}$. Rechne die nötige Fläche vorher aus.",
  ablauf: {
    tun: [
      { titel: "Vergleichen", text: "Merke dir $C$ bei $250\\,\\mathsf{cm}^{2}$. Stelle dann $500\\,\\mathsf{cm}^{2}$ ein und vergleiche.", regler: ["A"], bild: "buehne" },
      { titel: "Einstellen", text: "Rechne aus, welche Fläche $C = 63\\,\\mathsf{pF}$ ergibt, und stelle sie ein.", regler: ["A"], bild: "buehne" },
    ],
  },
  setup: { start: { ...BASIS }, gesperrt: ["Uq", "d", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  anzeigen: ["kd-zahlen"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "C", wert: 6.3e-11, tol: 1e-12, beschreibung: "Die Kapazität beträgt 63 pF (auf 1 pF genau)" }],
  },
  tipps: [
    "Vergleiche die Kapazität bei $250\\,\\mathsf{cm}^{2}$ und bei $500\\,\\mathsf{cm}^{2}$. Um welchen Faktor ändern sich $A$ und $C$?",
    "$C$ ist proportional zur Fläche $A$. Doppelte Fläche gibt doppelte Kapazität. Also gilt $\\frac{A_{\\mathrm{neu}}}{A_{\\mathrm{alt}}} = \\frac{C_{\\mathrm{neu}}}{C_{\\mathrm{alt}}}$.",
    "Teile $63\\,\\mathsf{pF}$ durch die Kapazität am Start ($250\\,\\mathsf{cm}^{2}$). Mit diesem Faktor nimmst du die Startfläche mal.",
  ],
  fragen: {
    vorher: "Was passiert mit der Kapazität, wenn du die Fläche verdoppelst?",
    nachher: "Wie könntest du dieselbe Kapazität mit $250\\,\\mathsf{cm}^{2}$ erreichen? Probiere deine Idee im Kopf durch.",
  },
  verstaendnis: {
    frage: "Du verdreifachst die Plattenfläche und verdoppelst gleichzeitig den Plattenabstand. Wie ändert sich $C$?",
    optionen: ["$C$ wird $1{,}5$-mal so groß.", "$C$ wird $5$-mal so groß.", "$C$ wird $6$-mal so groß.", "$C$ bleibt gleich."],
    richtig: 0,
    erklaerung: "In $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ steht $A$ im Zähler und $d$ im Nenner. Der Faktor 3 von $A$ und der Faktor 2 von $d$ geben zusammen $\\frac{3}{2} = 1{,}5$. Die Faktoren werden nicht addiert, und der Abstand wirkt umgekehrt.",
  },
  kriterien: "$C \\sim A$ bei festem Abstand. Musterlösung $A = 360\\,\\mathsf{cm}^{2}$.",
  musterloesung: { zustand: { A: 0.036 } },
};

const L_VORHERSAGE_GETRENNT: KursLevel = {
  id: "kond-6-vorhersage-getrennt",
  titel: "Vorhersage: Glas bei getrennter Quelle",
  sim: "kondensator",
  zusatz: true,
  anknuepfung: "Bei angeschlossener Quelle floss durch das Glas mehr Ladung auf die Platten. Und wenn keine nachfließen kann?",
  lernziel: "Du sagst voraus, wie ein Dielektrikum die Spannung bei getrennter Quelle verändert, und begründest es mit gleichbleibender Ladung (eA).",
  aufgabe: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und dann von der Quelle getrennt. Du schiebst eine Glasplatte ($\\varepsilon_{r} = 6{,}0$) ganz zwischen die Platten. Entscheide zuerst, was mit der Spannung $U$ zwischen den Platten geschieht. Probiere es dann aus und begründe.",
  ablauf: {
    vermuten: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und von der Quelle getrennt. Du schiebst gleich eine Glasplatte ($\\varepsilon_{r} = 6{,}0$) ganz dazwischen.",
    tun: [{ titel: "Glas einschieben", text: "Wähle als Dielektrikum Glas und schiebe es ganz ein ($100\\,\\%$). Beobachte die Spannung $U$.", regler: ["eps", "einschub"], bild: "buehne" }],
  },
  setup: { start: { ...GETRENNT }, gesperrt: ["Uq", "A", "d", "getrennt", "probe"], schema: false, werkzeuge: [] },
  anzeigen: ["kd-zahlen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $U$, wenn du das Glas ganz einschiebst?",
      optionen: ["$U$ steigt.", "$U$ bleibt gleich.", "$U$ sinkt."],
      richtig: 2,
    },
    versuch: [{ groesse: "U", wert: 16.7, tol: 1, beschreibung: "Das Glas steckt ganz zwischen den Platten" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Das Glas nimmt einen Teil der Ladung von den Platten auf, deshalb sinkt die Spannung zwischen ihnen.",
        "Die Ladung bleibt gleich und $C$ wird sechsmal so groß, also sinkt $U = \\frac{Q}{C}$ auf ein Sechstel.",
        "Das Glas ist ein Isolator, deshalb kann sich zwischen den Platten keine Spannung aufbauen. Sie fällt auf null.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Glas leitet nicht, es kann keine Ladung von den Platten wegtragen. Vergleiche die Ladung im Zahlenkasten vorher und nachher.",
        null,
        "Sieh in den Zahlenkasten: Nach dem Einschieben ist die Spannung nicht null. Auch über einem Isolator kann eine Spannung liegen.",
      ],
      erklaerung: "Ohne Quelle bleibt $Q$ gleich. Mit sechsmal so großem $C$ wird $U = \\frac{Q}{C}$ nur noch ein Sechstel so groß, hier etwa $16{,}7\\,\\mathsf{V}$.",
    },
  },
  tipps: [
    "Die Quelle ist getrennt. Was kann sich bei den Ladungen auf den Platten ändern, was nicht?",
    "Die Ladung $Q$ bleibt gleich. Das Glas vergrößert die Kapazität $C$. Die Spannung folgt aus beidem.",
    "Aus $U = \\frac{Q}{C}$ mit gleichem $Q$ folgt $U_{\\mathrm{neu}} = U_{\\mathrm{alt}} \\cdot \\frac{C_{\\mathrm{alt}}}{C_{\\mathrm{neu}}}$. Setze $C_{\\mathrm{neu}} = \\varepsilon_{r} \\cdot C_{\\mathrm{alt}}$ ein.",
  ],
  verstaendnis: {
    frage: "Du schiebst bei getrennter Quelle Glas zwischen die Platten. Welche Größe bleibt dabei unverändert?",
    optionen: ["Die Ladung $Q$ auf den Platten.", "Die Spannung $U$ zwischen den Platten.", "Die Energie $W$ im Feld."],
    richtig: 0,
    erklaerung: "Ohne Quelle kann keine Ladung zu den Platten oder weg, also bleibt $Q$. Das Glas vergrößert $C$, deshalb sinkt $U = \\frac{Q}{C}$, und mit $W = \\frac{Q^{2}}{2 \\cdot C}$ sinkt auch die Energie. Bei angeschlossener Quelle ist es umgekehrt: Dort bleibt $U$, und $Q$ ändert sich.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Gegenstück zum Level „Glas zwischen den Platten“ bei angeschlossener Quelle.",
  musterloesung: { zustand: { eps: 6, einschub: 1 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_PROBELADUNG: KursLevel = {
  id: "kond-7-probeladung",
  titel: "Die Probeladung um 12° auslenken",
  sim: "kondensator",
  zusatz: true,
  anknuepfung: "Du weißt jetzt: Die Feldstärke ist Spannung durch Abstand. Damit kannst du einen Ausschlag gezielt herstellen.",
  lernziel: "Du stellst den Ausschlag der Probeladung über die Feldstärke $E = \\frac{U}{d}$ gezielt ein (gA).",
  aufgabe: "Die Probeladung ($q = 5\\,\\mathsf{nC}$, $m = 0{,}20\\,\\mathsf{g}$) hängt zwischen den Platten. Stelle Spannung und Plattenabstand so ein, dass der Faden um $12^{\\circ}$ ausschlägt. Rechne die Spannung vorher aus und prüfe den Winkel am Gradbogen.",
  ablauf: {
    tun: [{ titel: "Auslenken", text: "Der Faden soll um $12^{\\circ}$ ausschlagen ($q = 5\\,\\mathsf{nC}$, $m = 0{,}20\\,\\mathsf{g}$). Rechne die Spannung aus, stelle Spannung und Abstand ein und prüfe.", regler: ["Uq", "d"], bild: "kd-gradbogen" }],
  },
  setup: { start: { ...BASIS, d: 6e-2, Uq: 2000, probe: true, ablesen: 3 }, gesperrt: ["A", "eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: [] },
  anzeigen: ["kd-gradbogen"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "alpha", wert: 12, tol: 0.5, beschreibung: "Der Faden schlägt um 12° aus (auf 0,5° genau)" }],
  },
  tipps: [
    "Ein stärkeres Feld zieht die Probeladung stärker zur Seite. Wovon hängt die Feldstärke zwischen den Platten ab?",
    "Aus dem Kräftedreieck folgt $\\tan(\\alpha) = \\frac{F}{m \\cdot g}$, mit $F = q \\cdot E$ und $E = \\frac{U}{d}$.",
    "Rechne zuerst $E = \\frac{m \\cdot g \\cdot \\tan(12^{\\circ})}{q}$ mit $m$ in kg und $q$ in C. Dann ist $U = E \\cdot d$ mit $d$ in m.",
  ],
  fragen: { vorher: "Was passiert mit dem Ausschlag, wenn du die Spannung verdoppelst?" },
  verstaendnis: {
    frage: "Du verdoppelst die Spannung und den Plattenabstand gleichzeitig. Was passiert mit dem Ausschlag der Probeladung?",
    optionen: ["Er wird größer.", "Er bleibt gleich.", "Er wird kleiner."],
    richtig: 1,
    erklaerung: "Die Feldstärke $E = \\frac{U}{d}$ bleibt gleich, denn $U$ und $d$ wachsen im selben Verhältnis. Die Kraft $F = q \\cdot E$ ändert sich nicht.",
  },
  kriterien: "$E = \\frac{U}{d}$ und $\\tan(\\alpha) = \\frac{q \\cdot E}{m \\cdot g}$. Für 12° braucht man $E \\approx 83\\,\\mathsf{\\frac{kV}{m}}$, Musterlösung $5{,}0\\,\\mathsf{kV}$ bei $6{,}0\\,\\mathsf{cm}$. Der Winkel steht nicht als Zahl da. Mehrere Lösungen sind möglich.",
  musterloesung: { zustand: { Uq: 5000 } },
};

/** Kraft auf die Probeladung bei 6,0 kV und 6,0 cm (Soll des Levels am Gradbogen): F = q · E */
export const F_PROBE = kraftProbe(normalisiere({ ...BASIS, Uq: 6000, d: 6e-2, probe: true }));

const L_KRAFT: KursLevel = {
  id: "kond-11-kraft-probeladung",
  titel: "Die Kraft auf die Probeladung messen",
  sim: "kondensator",
  anknuepfung: "Auf den Platten sitzt Ladung. Was spürt eine andere kleine Ladung, die zwischen den Platten hängt?",
  lernziel: "Du bestimmst aus Ausschlagwinkeln die Kraft auf eine Probeladung mit $F = m \\cdot g \\cdot \\tan(\\alpha)$ und erkennst, wie sie mit der Spannung wächst (gA).",
  aufgabe: "Die Platten stehen jetzt $6{,}0\\,\\mathsf{cm}$ auseinander. Lies den Ausschlag $\\alpha$ bei fünf Spannungen von $2$ bis $6\\,\\mathsf{kV}$ am Gradbogen ab (Reiter „Lupe zum Gradbogen“). Wie groß ist die Kraft $F$ auf die $0{,}20\\,\\mathsf{g}$ schwere Kugel bei $6\\,\\mathsf{kV}$ in mN?",
  ablauf: {
    tun: [{ titel: "Ablesen", text: "Lies den Ausschlag $\\alpha$ bei fünf Spannungen von $2$ bis $6\\,\\mathsf{kV}$ am Gradbogen ab und trag ihn in die Tabelle ein.", regler: ["Uq"], bild: "kd-gradbogen" }],
    auswerten: "Wie groß ist die Kraft $F$ bei $6\\,\\mathsf{kV}$? Es gilt $F = m \\cdot g \\cdot \\tan(\\alpha)$, $m = 0{,}20\\,\\mathsf{g}$, $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Antworte in mN.",
  },
  setup: { start: { ...BASIS, Uq: 2000, d: 6e-2, probe: true, ablesen: 3 }, gesperrt: ["d", "A", "eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-alpha"], ergebnisVerbergen: true },
  anzeigen: ["kd-gradbogen"],
  ziel: { typ: "ergebnis", groesse: "F", wert: F_PROBE, relTol: 0.08, einheit: "N", anzeige: { einheit: "mN", faktor: 1000 }, auswertung: "F-alpha", mindest: 5 },
  tipps: [
    "Ohne Feld hängt der Faden senkrecht. Der Gradbogen zeigt dir, um wie viel Grad er ausschlägt. Wo liegt die Null, und wo kreuzt der Faden die Skala?",
    "Trage fünf Winkel in die Tabelle ein. Zwischen Seitwärtskraft und Gewicht gilt $\\tan(\\alpha) = \\frac{F}{m \\cdot g}$. Die Auswertung trägt $\\tan(\\alpha)$ gegen $U$ auf.",
    "Rechne $\\tan(\\alpha)$ für $6\\,\\mathsf{kV}$ aus der Geraden: Steigung mal $6$. Dann ist $F = m \\cdot g \\cdot \\tan(\\alpha)$ mit $m = 0{,}00020\\,\\mathsf{kg}$ und $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Für mN nimmst du das Ergebnis in N mal $1000$.",
  ],
  fragen: {
    vorher: "Was erwartest du, wenn du die Spannung verdoppelst: den doppelten Winkel, die doppelte Kraft oder beides?",
    nachher: "Deine Punkte liegen auf einer Ursprungsgeraden. Was sagt das über die Kraft und die Spannung?",
  },
  verstaendnis: {
    frage: "Die Kraft auf die Probeladung wird halb so groß, weil du die Spannung halbierst. Was gilt für den Ausschlagwinkel $\\alpha$ am Gradbogen?",
    optionen: [
      "Der Winkel $\\alpha$ wird genau halb so groß, denn Kraft und Winkel sind proportional.",
      "$\\tan(\\alpha)$ wird halb so groß, der Winkel selbst wird etwas mehr als halb so groß.",
      "Der Winkel $\\alpha$ bleibt gleich, denn das Gewicht der Kugel ändert sich nicht.",
    ],
    richtig: 1,
    erklaerung: "Es gilt $F = m \\cdot g \\cdot \\tan(\\alpha)$. Die Kraft ist proportional zu $\\tan(\\alpha)$, nicht zum Winkel. Halbiert sich $F$, halbiert sich $\\tan(\\alpha)$: Aus $\\tan(\\alpha) = 1$ wird $0{,}5$, also wird aus $45^{\\circ}$ ungefähr $26{,}6^{\\circ}$. Bei kleinen Winkeln ist der Unterschied winzig.",
  },
  kriterien: "Messreihe am Gradbogen: Das Kind liest mindestens fünf Winkel ab (Teilung $1^{\\circ}$, Toleranz $0{,}5^{\\circ}$), die Auswertung trägt $\\tan(\\alpha)$ gegen $U$ auf, die Kraft bei $6\\,\\mathsf{kV}$ rechnet es selbst ($F = m \\cdot g \\cdot \\tan(\\alpha) \\approx 0{,}50\\,\\mathsf{mN}$, Toleranz 8 %). Typische Fehler: Taschenrechner auf Bogenmaß, Masse in g statt kg, Ergebnis in N statt mN.",
  musterloesung: { messreihe: [2000, 3000, 4000, 5000, 6000].map((Uq) => ({ Uq })) },
};

const L_ENERGIE: KursLevel = {
  id: "kond-8-energie",
  titel: "Vorhersage: Energie beim Auseinanderziehen",
  sim: "kondensator",
  anknuepfung: "Beim Auseinanderziehen steigt die Spannung, obwohl keine Ladung dazukommt. Die Platten ziehen sich aber an.",
  lernziel: "Du erklärst, dass die Energie im Feld bei getrennter Quelle wächst, wenn du die Platten auseinanderziehst (gA).",
  aufgabe: "Im Feld zwischen den Platten steckt Energie $W$. Die Platten sind mit $100\\,\\mathsf{V}$ geladen und von der Quelle getrennt. Du ziehst sie von $4{,}0\\,\\mathsf{mm}$ auf $8{,}0\\,\\mathsf{mm}$ auseinander. Sage voraus, was mit $W$ geschieht, probiere es aus und begründe.",
  ablauf: {
    vermuten: "Die Platten sind mit $100\\,\\mathsf{V}$ geladen und von der Quelle getrennt. Du ziehst sie gleich von $4{,}0\\,\\mathsf{mm}$ auf $8{,}0\\,\\mathsf{mm}$ auseinander.",
    tun: [{ titel: "Auseinander", text: "Stelle den Abstand auf $8{,}0\\,\\mathsf{mm}$. Beobachte die Energie $W$ im Feld.", regler: ["d"], bild: "buehne" }],
  },
  setup: { start: { ...GETRENNT, d: 4e-3 }, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  anzeigen: ["kd-zahlen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit der Energie $W$, wenn du den Abstand verdoppelst?",
      optionen: ["$W$ sinkt auf die Hälfte.", "$W$ bleibt gleich.", "$W$ wird doppelt so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "W", wert: 5.534e-7, tol: 2e-8, beschreibung: "Du hast den Plattenabstand auf 8,0 mm gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "$W$ verdoppelt sich, weil beim Auseinanderziehen zusätzliche Ladung auf die Platten kommt.",
        "$W$ verdoppelt sich, weil du gegen die Anziehung der Platten ziehst und so Arbeit hineinsteckst.",
        "$W$ verdoppelt sich, weil die Luft zwischen den Platten dabei Energie an das Feld abgibt.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Die Quelle ist getrennt, woher sollte neue Ladung kommen? Vergleiche die Ladung im Zahlenkasten vorher und nachher.",
        null,
        "Die Luft zwischen den Platten bleibt, wie sie ist, sie liefert keine Energie. Überlege, wer beim Auseinanderziehen etwas tut.",
      ],
      erklaerung: "$Q$ bleibt gleich und $U$ verdoppelt sich. Die zusätzliche Energie stammt aus deiner Arbeit beim Ziehen. Auch die Luft gibt keine Energie ab.",
    },
  },
  tipps: [
    "Die Platten ziehen sich an. Musst du beim Auseinanderziehen Kraft aufwenden oder bekommst du Energie zurück?",
    "Bei getrennter Quelle bleibt die Ladung $Q$ gleich. Beobachte, wie sich die Spannung $U$ verändert.",
    "Die Platten ziehen sich an. Du ziehst sie $4{,}0\\,\\mathsf{mm}$ weit gegen diese Kraft. Was passiert mit der Arbeit, die du dabei leistest?",
  ],
  verstaendnis: {
    frage: "Du lässt die Platten bei getrennter Quelle wieder zusammenrücken. Was geschieht mit der Energie im Feld?",
    optionen: [
      "Sie sinkt wieder, denn die Platten ziehen sich an und leisten Arbeit.",
      "Sie bleibt gleich, denn die Ladung hat sich nicht geändert.",
      "Sie steigt weiter, denn das Feld wird zwischen näheren Platten stärker.",
    ],
    richtig: 0,
    erklaerung: "Rücken die Platten zusammen, sinkt $U$ bei gleichem $Q$. Die Anziehungskraft verrichtet dabei Arbeit, und diese Energie fehlt danach im Feld.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. $W = 277\\,\\mathsf{nJ}$ bei $4\\,\\mathsf{mm}$ und $553\\,\\mathsf{nJ}$ bei $8\\,\\mathsf{mm}$. Typische Fehlvorstellung: Energieerhaltung heiße, dass $W$ gleich bleibe.",
  musterloesung: { zustand: { d: 8e-3 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_WOVON: KursLevel = {
  id: "kond-9-wovon-haengt-c-ab",
  titel: "Gehört die Spannung zur Kapazität?",
  sim: "kondensator",
  anknuepfung: "Wie viel Ladung passt auf die Platten? Zuerst liegt ein Verdacht nahe: Es hängt an der Spannung der Quelle.",
  lernziel: "Du erkennst, dass die Ladung proportional zur Spannung ist und die Kapazität $C = \\frac{Q}{U}$ nicht von der Spannung abhängt (gA).",
  aufgabe: "Ändert sich die Kapazität $C = \\frac{Q}{U}$ mit der Spannung? Miss die Ladung $Q$ bei mindestens fünf Spannungen von $50$ bis $450\\,\\mathsf{V}$. Abstand und Fläche bleiben gleich. $Q$ steht in nC (Nanocoulomb, ein Milliardstel Coulomb), und $1\\,\\mathsf{\\frac{nC}{V}} = 1000\\,\\mathsf{pF}$ (Picofarad). Rechne für zwei Zeilen $C$ in pF aus.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss $Q$ bei mindestens fünf Spannungen von $50$ bis $450\\,\\mathsf{V}$, Abstand und Fläche bleiben gleich. Rechne für zwei Zeilen $C$ in pF aus ($1\\,\\mathsf{\\frac{nC}{V}} = 1000\\,\\mathsf{pF}$).", regler: ["Uq", "d", "A"], bild: "kd-geraet" }],
  },
  setup: { start: { ...BASIS, ablesen: 2 }, gesperrt: ["eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["Q-U"] },
  anzeigen: ["kd-geraet"],
  ziel: {
    typ: "kontrollreihe",
    spalte: "U",
    von: 50,
    bis: 450,
    n: 5,
    beschreibung: "Miss mindestens fünf Spannungen von 50 V bis 450 V bei gleichem Plattenabstand und gleicher Plattenfläche",
    konstant: ["d", "A"],
  },
  tipps: [
    "Wenn sich in einer Reihe zwei Größen gleichzeitig ändern, weißt du nicht, welche die Wirkung hat. Welche beiden Größen musst du also festhalten, während du die Spannung veränderst?",
    "Ein Teilstrich am Zeiger: Teile den Unterschied zweier Zahlen durch die Anzahl der Teile dazwischen. In der Tabelle stehen $U$ und das abgelesene $Q$. Die Kapazität ist $C = \\frac{Q}{U}$. Wie verhält sich $Q$, wenn du $U$ verdoppelst, und was folgt dann für $C$? Für die Umrechnung gilt $1\\,\\mathsf{\\frac{nC}{V}} = 1000\\,\\mathsf{pF}$, zum Beispiel $0{,}012\\,\\mathsf{\\frac{nC}{V}} = 12\\,\\mathsf{pF}$.",
    "Teile in jeder Zeile $Q$ durch $U$ und vergleiche die Ergebnisse. Oder lass dir die Steigung der Geraden „$Q$ gegen $U$“ von der Auswertung zeigen: Sie ist die Kapazität.",
  ],
  fragen: {
    vorher: "Du verdoppelst die Spannung. Was vermutest du: Bleibt $Q$ durch $U$ gleich, wird es größer oder kleiner?",
    nachher: "Welche Werte hast du für $C$ bekommen? Es gilt $1\\,\\mathsf{\\frac{nC}{V}} = 1000\\,\\mathsf{pF}$. Wie könntest du zeigen, dass $d$ und $A$ die Kapazität ändern?",
  },
  verstaendnis: {
    frage: "In deiner Reihe ist die Ladung bei doppelter Spannung doppelt so groß. Was folgt daraus für die Kapazität?",
    optionen: [
      "Sie bleibt gleich, denn $C = \\frac{Q}{U}$ ändert sich nicht.",
      "Sie verdoppelt sich, denn mehr Ladung bedeutet mehr Kapazität.",
      "Sie halbiert sich, denn die Spannung steht im Nenner.",
    ],
    richtig: 0,
    erklaerung: "$Q$ und $U$ wachsen im gleichen Verhältnis, also bleibt der Quotient $C = \\frac{Q}{U}$ gleich. Die Kapazität gehört zum Aufbau der Platten. Die Spannung bestimmt nur, wie viel Ladung bei dieser Kapazität auf den Platten sitzt.",
  },
  kriterien: "Variablenkontrolle: nur $U$ ändern, $d$ und $A$ konstant. Typische Fehlvorstellung: $C$ hänge von der Spannung ab. Musterlösung: fünf Spannungen von $50\\,\\mathsf{V}$ bis $400\\,\\mathsf{V}$. $Q$ wird am Messverstärker abgelesen: Das Kind bestimmt den Wert eines kleinen Teils selbst, die Toleranz ist ein halbes Teil. Die freiwillige Ableseübung davor gibt mehr Spielraum.",
  musterloesung: { messreihe: [50, 100, 200, 300, 400].map((Uq) => ({ Uq })) },
};

const L_ABLESEN: KursLevel = {
  id: "kond-10-ablesen-ueben",
  titel: "Ladung messen am Messverstärker",
  sim: "kondensator",
  zusatz: true,
  anknuepfung: "Um zu wissen, wie viel Ladung auf die Platten passt, musst du Ladung messen können. Dafür gibt es den Messverstärker.",
  lernziel: "Du liest die Ladung auf den Platten an einem Zeigerinstrument ab: Du bestimmst den Wert eines kleinen Teilstrichs und trägst die Ladung in nC ein (gA).",
  aufgabe: "Der Messverstärker zeigt die Ladung $Q$ auf den Platten mit einem Zeiger an. Lies $Q$ bei drei verschiedenen Spannungen ab und trage die Werte in nC in die Tabelle ein. Zähle zuerst, wie viel ein kleiner Teilstrich wert ist.",
  ablauf: {
    tun: [{ titel: "Ablesen", text: "Zähle, wie viel ein Teilstrich wert ist. Tippe bei drei Spannungen auf „Messwert übernehmen“ und trag $Q$ in nC ein.", regler: ["Uq"], bild: "kd-geraet" }],
  },
  setup: { start: { ...BASIS, ablesen: 1 }, gesperrt: ["d", "A", "eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle"] },
  anzeigen: ["kd-geraet"],
  ziel: { typ: "messreihe", spalte: "U", von: 50, bis: 450, n: 3, beschreibung: "Drei abgelesene Ladungen bei verschiedenen Spannungen" },
  tipps: [
    "Der Zeiger zeigt die Ladung $Q$. Die Zahlen an der Skala sind in nC. Suche den Strich mit Zahl, der links vom Zeiger liegt.",
    "Zähle die kleinen Teilstriche zwischen zwei Zahlen. Teile den Unterschied der beiden Zahlen durch diese Anzahl: So viel nC ist ein Teil. Zähle dann von der Zahl bis zum Zeiger.",
    "Liegt der Zeiger zwischen zwei Strichen, schätze die Mitte. Schau senkrecht auf den Zeiger. Trage den Wert in nC ein, zum Beispiel 12,4.",
  ],
  fragen: { vorher: "Was erwartest du für den Ausschlag des Zeigers, wenn du die Spannung der Quelle verdoppelst?" },
  verstaendnis: {
    frage: "Zwischen den Zahlen 0 und 2 auf der Skala liegen 10 kleine Teile. Wie viel nC ist ein kleiner Teil?",
    optionen: ["$0{,}2\\,\\mathsf{nC}$", "$2\\,\\mathsf{nC}$", "$0{,}1\\,\\mathsf{nC}$"],
    richtig: 0,
    erklaerung: "Zwischen 0 und 2 liegen $2\\,\\mathsf{nC}$. Du teilst sie durch die 10 Teile: Ein Teil ist $\\frac{2\\,\\mathsf{nC}}{10} = 0{,}2\\,\\mathsf{nC}$.",
  },
  kriterien: "Einstieg in das Messen: Die Ladung steht nicht mehr in der Tabelle und nicht im Kasten, das Kind liest den Zeiger ab. Das Panel nennt den Wert eines kleinen Teils (Stufe 1), die Toleranz sind zwei Skalenteile (später ohne Hilfe ein halbes). Die Tabelle nennt die Art des Fehlers (Faktor, Einheit, zu groß oder zu klein), nie den Wert. Plattenabstand und Fläche sind fest, nur $U$ ändert sich.",
  musterloesung: { messreihe: [100, 200, 300].map((Uq) => ({ Uq })) },
};

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu), neue Level stehen am Ende */
export const KOND_LEVEL: KursLevel[] = [
  L_GETRENNT, L_EPSR, L_VORHERSAGE_ABSTAND, L_VORHERSAGE_DIELEKTRIKUM, L_FLAECHE, L_VORHERSAGE_GETRENNT, L_PROBELADUNG, L_ENERGIE, L_WOVON, L_ABLESEN, L_KRAFT, L_FELDKONSTANTE,
];

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: kondensator/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "kondensator-e-kapazitaet",
    titel: "Ladung, Spannung und Kapazität",
    lernziel: "Du erklärst, was die Kapazität eines Plattenkondensators ist und wie sie von Plattenabstand, Plattenfläche und Dielektrikum abhängt.",
    anknuepfung: "Deine Messpunkte liegen auf einer Ursprungsgeraden: doppelte Spannung, doppelte Ladung.",
    bloecke: [
      { typ: "text", text: "Ein Plattenkondensator besteht aus zwei Metallplatten mit Luft dazwischen. Die Quelle schiebt Elektronen von der einen Platte zur anderen. Eine Platte trägt danach die Ladung $+Q$, die andere $-Q$." },
      { typ: "bild", bild: "kondensator-aufbau", unterschrift: "Aufbau von der Seite, nicht maßstäblich. Die Linien heißen Feldlinien. Jede zeigt, welche Plus- und welche Minusladung sich anziehen. Rechts siehst du die Platte von oben: Ihre Fläche heißt $A$." },
      { typ: "text", text: "Die Steigung deiner Geraden ist für diese Platten eine feste Zahl. Sie heißt Kapazität $C$. Je größer $C$ ist, desto mehr Ladung passt bei gleicher Spannung auf die Platten." },
      { typ: "formel", tex: "C = \\frac{Q}{U} \\quad\\Longleftrightarrow\\quad Q = C \\cdot U", text: "$Q$ ist der Betrag der Ladung auf einer Platte, $U$ die Spannung zwischen den Platten. Die Einheit von $C$ ist Farad, $1\\,\\mathsf{F} = 1\\,\\frac{\\mathsf{C}}{\\mathsf{V}}$." },
      { typ: "text", text: "$C$ sagt, wie viel Ladung je Volt auf die Platten kommt. Eine Höchstmenge ist das nicht. Eine Grenze setzt erst ein Funke durch die Luft, bei $5\\,\\mathsf{mm}$ Abstand ab etwa $15\\,000\\,\\mathsf{V}$." },
      { typ: "merke", text: "Die Ladung auf einem Kondensator ist proportional zur Spannung: $Q = C \\cdot U$.\nDie Kapazität $C$ hängt nicht von der Spannung ab. Die Spannung bestimmt nur, wie viel Ladung tatsächlich auf den Platten sitzt.\nEinheiten: Die Ladung misst man in Coulomb ($\\mathsf{C}$). Stromstärke ist Ladung je Zeit, $I = \\frac{\\Delta Q}{\\Delta t}$, daher $1\\,\\mathsf{C} = 1\\,\\mathsf{A \\cdot s}$. $1\\,\\mathsf{nC}$ ist ein Milliardstel Coulomb.\nDie Spannung ist die je Ladung übertragene Energie, $U = \\frac{W}{q}$." },
    ],
    fragen: [
      {
        frage: "Die obere Platte eines geladenen Kondensators trägt die Ladung $+Q$. Welche Ladung trägt die untere Platte?",
        optionen: [
          "$-Q$: genauso viel Ladung mit umgekehrtem Vorzeichen",
          "$0$: Die untere Platte bleibt ungeladen.",
          "$+Q$: Beide Platten tragen gleich viel Ladung.",
        ],
        richtig: 0,
        erklaerung: "Die Quelle schiebt Elektronen von der einen Platte zur anderen. Was die obere Platte verliert, gewinnt die untere. Darum trägt sie $-Q$. Die Feldlinien laufen von den positiven zu den negativen Ladungen.",
      },
      {
        frage: "Ein Kondensator trägt bei $200\\,\\mathsf{V}$ die Ladung $Q$. Du schließt ihn an $400\\,\\mathsf{V}$ an, der Aufbau bleibt gleich. Was gilt danach?",
        optionen: [
          "Die Ladung verdoppelt sich, die Kapazität bleibt gleich.",
          "Die Ladung bleibt gleich, die Kapazität verdoppelt sich.",
          "Ladung und Kapazität verdoppeln sich beide.",
        ],
        richtig: 0,
        erklaerung: "Die Kapazität gehört zum Aufbau, und der blieb gleich. Mit $Q = C \\cdot U$ verdoppelt die doppelte Spannung nur die Ladung.",
      },
    ],
    kriterien: "Fasst die Messreihe zusammen: $Q = C \\cdot U$ und $C = \\frac{Q}{U}$, Aufbau mit $+Q$ und $-Q$. Wovon $C$ abhängt, bleibt offen. Typische Fehlvorstellung (zweite Frage): $C$ hänge von der Spannung ab.",
  },
  {
    art: "erklaeren",
    id: "kondensator-e-geometrie",
    titel: "Wovon die Kapazität abhängt",
    lernziel: "Du berechnest die Kapazität eines Plattenkondensators aus Fläche und Abstand.",
    anknuepfung: "Du hast die Konstante gemessen. Jetzt fügst du alles zusammen.",
    bloecke: [
      { typ: "text", text: "Zwei Dinge am Aufbau bestimmen die Kapazität. Große Platten bieten der Ladung viel Platz. Ein kleiner Abstand lässt die ungleichnamigen Ladungen einander stark anziehen, so halten sie sich gegenseitig auf den Platten." },
      { typ: "formel", tex: "C = \\varepsilon_{0} \\cdot \\frac{A}{d}", text: "$A$ ist die Fläche einer Platte, $d$ der Plattenabstand. Die elektrische Feldkonstante ist $\\varepsilon_{0} = 8{,}85 \\cdot 10^{-12}\\,\\frac{\\mathsf{A \\cdot s}}{\\mathsf{V \\cdot m}}$, das sind $8{,}85\\,\\mathsf{\\frac{pF}{m}}$." },
      { typ: "bild", bild: "kondensator-abstand", unterschrift: "Stelle den Plattenabstand ein. Die Quelle bleibt angeschlossen und hält $200\\,\\mathsf{V}$. Zu jeder Ladung gehört eine Feldlinie. Die Plattenfläche ist $250\\,\\mathsf{cm}^{2}$." },
      { typ: "text", text: "Setze die Fläche immer in $\\mathsf{m}^{2}$ und den Abstand in $\\mathsf{m}$ ein. Dabei gilt $1\\,\\mathsf{cm}^{2} = 0{,}0001\\,\\mathsf{m}^{2}$." },
      { typ: "merke", text: "Die Kapazität eines Plattenkondensators ist $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$.\nDoppelte Fläche oder halber Plattenabstand geben doppelte Kapazität." },
    ],
    fragen: [
      {
        frage: "Welcher Kondensator nimmt bei gleicher Spannung am meisten Ladung auf?",
        optionen: ["große Platten in kleinem Abstand", "große Platten in großem Abstand", "kleine Platten in kleinem Abstand"],
        richtig: 0,
        erklaerung: "Die Kapazität wächst mit der Fläche und sinkt mit dem Abstand. Ein großer Abstand oder kleine Platten verringern sie.",
      },
      {
        frage: "Zwei Platten mit $A = 500\\,\\mathsf{cm}^{2}$ stehen $5{,}0\\,\\mathsf{mm}$ auseinander. Wie groß ist die Kapazität?",
        optionen: ["$89\\,\\mathsf{pF}$", "$0{,}89\\,\\mathsf{pF}$", "$890\\,\\mathsf{nF}$"],
        richtig: 0,
        erklaerung: "Rechne zuerst um: $A = 0{,}050\\,\\mathsf{m}^{2}$ und $d = 0{,}0050\\,\\mathsf{m}$. Die anderen Werte entstehen, wenn Zentimeter oder Millimeter falsch oder gar nicht umgerechnet werden.",
      },
    ],
    kriterien: "Zusammenfassung nach den Versuchen zu Abstand, Fläche und Feldkonstante. Typischer Fehler: Fläche in $\\mathsf{cm}^{2}$ eingesetzt.",
  },
  {
    art: "erklaeren",
    id: "kondensator-e-quelle",
    titel: "Angeschlossen oder getrennt?",
    lernziel: "Du erklärst, warum bei angeschlossener Quelle die Spannung und bei getrennter Quelle die Ladung festgehalten ist, und sagst voraus, was sich beim Verändern des Abstands ändert.",
    anknuepfung: "Du hast die abgeklemmten Platten auseinandergezogen, und die Spannung ist gestiegen. Warum?",
    bloecke: [
      { typ: "text", text: "Es kommt darauf an, ob die Platten noch mit der Quelle verbunden sind. Angeschlossen hält die Quelle die Spannung fest. Ändert sich $C$, fließt Ladung zu den Platten oder von ihnen weg." },
      { typ: "text", text: "Getrennt kann die Ladung nirgends hin, $Q$ bleibt gleich. Ändert sich $C$, muss sich deshalb die Spannung ändern." },
      { typ: "bild", bild: "kondensator-quelle", unterschrift: "Stelle den Abstand ein und wechsle zwischen angeschlossen und getrennt. Zu jeder Ladung gehört eine Feldlinie. Getrennt tragen die Platten immer die Ladung, die sie bei $5{,}0\\,\\mathsf{mm}$ und $200\\,\\mathsf{V}$ hatten. Beachte, was jeweils gleich bleibt." },
      { typ: "formel", tex: "U = \\frac{Q}{C} = \\frac{Q \\cdot d}{\\varepsilon_{0} \\cdot A}", text: "Bei getrennter Quelle sind $Q$, $\\varepsilon_{0}$ und $A$ fest. Dann ist $U$ proportional zu $d$." },
      { typ: "text", text: "Die Feldstärke $E = \\frac{U}{d}$ bleibt dabei gleich, denn $U$ und $d$ wachsen im selben Verhältnis. Im Bild erkennst du das an der gleichen Zahl von Feldlinien." },
      { typ: "merke", text: "Angeschlossen: $U$ ist fest, $Q$ ändert sich wie $C$.\nGetrennt: $Q$ ist fest, $U = \\frac{Q}{C}$ ändert sich. Beim Verschieben der Platten bleibt $E = \\frac{U}{d}$ dann gleich.\nFrage dich zuerst immer: Ist die Quelle noch dran?" },
    ],
    fragen: [
      {
        frage: "Die Quelle ist getrennt. Du schiebst die Platten näher zusammen. Was geschieht?",
        optionen: [
          "Die Spannung sinkt, die Ladung bleibt gleich.",
          "Die Spannung bleibt gleich, die Ladung steigt.",
          "Die Spannung sinkt und die Ladung sinkt auch.",
        ],
        richtig: 0,
        erklaerung: "Ohne Quelle kann keine Ladung zu den Platten oder weg. $Q$ bleibt, $C$ steigt bei kleinerem Abstand, also sinkt $U = \\frac{Q}{C}$. Bei angeschlossener Quelle wäre es umgekehrt.",
      },
      {
        frage: "Die Quelle bleibt angeschlossen und hält $200\\,\\mathsf{V}$. Du verdoppelst den Plattenabstand. Was geschieht mit der Ladung $Q$?",
        optionen: [
          "Sie halbiert sich: $C$ wird halb so groß, $U$ bleibt.",
          "Sie bleibt gleich: Die Quelle liefert immer gleich viel Ladung.",
          "Sie verdoppelt sich: Zwischen den Platten ist mehr Platz für Ladung.",
        ],
        richtig: 0,
        erklaerung: "Die Quelle hält $U$ fest. Mit doppeltem Abstand sinkt $C$ auf die Hälfte, und $Q = C \\cdot U$ sinkt ebenfalls: Die Hälfte der Ladung fließt zur Quelle zurück. Mehr Platz zwischen den Platten bedeutet nicht mehr Ladung.",
      },
    ],
    kriterien: "Zentrale Unterscheidung: angeschlossen ($U$ fest) oder getrennt ($Q$ fest). Das Widget zeigt auch, dass $E$ bei getrennter Quelle nicht vom Abstand abhängt.",
  },
  {
    art: "erklaeren",
    id: "kondensator-e-energie",
    titel: "Die Energie im Feld",
    lernziel: "Du erklärst, woher die Energie im Kondensator kommt, und berechnest sie mit $W = \\frac{1}{2} \\cdot Q \\cdot U$.",
    anknuepfung: "Beim Auseinanderziehen hat sich die Energie im Feld verdoppelt. Wie berechnet man sie?",
    bloecke: [
      { typ: "text", text: "Beim Laden wird Ladung Stück für Stück von einer Platte zur anderen gebracht. Das erste Stück findet noch keine Spannung vor. Jedes weitere muss gegen eine etwas höhere Spannung transportiert werden." },
      { typ: "bild", bild: "kondensator-energie", unterschrift: "Stelle die Spannung ein, auf die geladen wird. Die Energie entspricht der Dreiecksfläche unter der Geraden im $U$-$Q$-Diagramm." },
      { typ: "formel", tex: "W = \\frac{1}{2} \\cdot Q \\cdot U = \\frac{1}{2} \\cdot C \\cdot U^{2}", text: "Im Mittel wird die Ladung gegen die halbe Endspannung transportiert, daher der Faktor $\\frac{1}{2}$. Die zweite Form folgt mit $Q = C \\cdot U$." },
      { typ: "text", text: "Ziehst du abgeklemmte Platten auseinander, leistest du Arbeit gegen ihre Anziehung. Genau diese Arbeit kommt zur Energie im Feld dazu." },
      { typ: "text", text: "Ein Kondensator kann seine Energie sehr schnell abgeben. Ein Blitzgerät lädt ihn in einigen Sekunden aus der Batterie und entlädt ihn in Bruchteilen einer Sekunde über die Blitzlampe. Ein Defibrillator arbeitet ebenso." },
      { typ: "merke", text: "Im Feld eines geladenen Kondensators steckt die Energie $W = \\frac{1}{2} \\cdot Q \\cdot U = \\frac{1}{2} \\cdot C \\cdot U^{2}$.\nKondensatoren speichern Energie und geben sie sehr schnell ab, zum Beispiel im Blitzgerät." },
    ],
    fragen: [
      {
        frage: "Du lädst denselben Kondensator auf die doppelte Spannung. Wie ändert sich die Energie?",
        optionen: ["Sie wird viermal so groß.", "Sie wird doppelt so groß.", "Sie bleibt gleich groß."],
        richtig: 0,
        erklaerung: "Mit der Spannung verdoppelt sich auch die Ladung. In $W = \\frac{1}{2} \\cdot Q \\cdot U$ wachsen also beide Faktoren.",
      },
      {
        frage: "Warum steht in der Formel für die Energie der Faktor $\\frac{1}{2}$?",
        optionen: ["Die Spannung steigt beim Laden erst von null auf $U$.", "Nur die Hälfte der Ladung sitzt auf der oberen Platte.", "Die Quelle liefert nur die Hälfte ihrer Spannung."],
        richtig: 0,
        erklaerung: "Jede Platte trägt den vollen Betrag $Q$, und die Quelle liefert ihre ganze Spannung. Überlege, gegen welche Spannung das erste Stück Ladung transportiert wird.",
      },
    ],
    kriterien: "Energie des Feldes als Fläche im $U$-$Q$-Diagramm. Typische Fehlvorstellung: $W = Q \\cdot U$.",
  },
  {
    art: "erklaeren",
    id: "kondensator-e-dielektrikum",
    titel: "Was ein Dielektrikum macht",
    lernziel: "Du erklärst mit der gebundenen Ladung, warum ein Dielektrikum das Feld schwächt und die Kapazität um den Faktor $\\varepsilon_{r}$ vergrößert.",
    anknuepfung: "Mit Glas passt bei gleicher Spannung sechsmal so viel Ladung auf die Platten. Was geschieht im Glas?",
    bloecke: [
      { typ: "text", text: "Glas ist ein Isolator, es hat keine frei beweglichen Ladungen. Im Feld verschieben sich die Ladungen in seinen Molekülen aber ein wenig. Jedes Molekül wird zu einem kleinen Dipol." },
      { typ: "text", text: "Im Innern gleichen sich benachbarte Dipole aus. An den Oberflächen bleibt eine dünne Schicht übrig, die gebundene Ladung. Sie ist an der Plus-Platte negativ und an der Minus-Platte positiv." },
      { typ: "bild", bild: "kondensator-dielektrikum", unterschrift: "Wähle den Stoff. Die Quelle ist getrennt, die freie Ladung auf den Platten bleibt gleich. Die gebundene Ladung gleicht einen Teil davon im Feld aus: Weniger Feldlinien laufen durch den Stoff." },
      { typ: "formel", tex: "E = \\frac{E_{0}}{\\varepsilon_{r}}", text: "$E_{0}$ ist die Feldstärke ohne Stoff bei derselben Ladung auf den Platten. $\\varepsilon_{r}$ heißt Dielektrizitätszahl des Stoffes." },
      { typ: "text", text: "Ist die Quelle angeschlossen, hält sie $U$ und damit $E$ fest. Dann fließt so viel Ladung nach, bis das Feld wieder so stark ist wie vorher. Ist sie getrennt, sinkt $U = E \\cdot d$." },
      { typ: "merke", text: "Ein Dielektrikum vergrößert die Kapazität: $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$.\nAngeschlossen: $U$ bleibt, $Q$ wächst auf das $\\varepsilon_{r}$-fache.\nGetrennt: $Q$ bleibt, $U$ sinkt auf den $\\varepsilon_{r}$-ten Teil." },
    ],
    fragen: [
      {
        frage: "Was bewirkt die gebundene Ladung an den Oberflächen des Glases?",
        optionen: [
          "Ihr Feld wirkt dem Feld der freien Ladung entgegen und schwächt es im Glas.",
          "Ihr Feld wirkt in dieselbe Richtung und verstärkt das Feld im Glas.",
          "Sie fließt über die Platten ab und entlädt den Kondensator.",
        ],
        richtig: 0,
        erklaerung: "An der Plus-Platte sitzt negative gebundene Ladung, an der Minus-Platte positive. Ihr Feld zeigt gegen das Feld der freien Ladung. Gebundene Ladung kann nicht abfließen, sie ist an die Moleküle gebunden.",
      },
      {
        frage: "Ein Kondensator mit Luft hängt an $100\\,\\mathsf{V}$ und trägt die Ladung $Q_{0}$. Du schiebst bei angeschlossener Quelle Kunststoff mit $\\varepsilon_{r} = 2{,}3$ ein. Was gilt danach?",
        optionen: [
          "$U = 100\\,\\mathsf{V}$ und $Q = 2{,}3 \\cdot Q_{0}$",
          "$U = 43{,}5\\,\\mathsf{V}$ und $Q = Q_{0}$",
          "$U = 230\\,\\mathsf{V}$ und $Q = Q_{0}$",
        ],
        richtig: 0,
        erklaerung: "Die angeschlossene Quelle hält $U$ bei $100\\,\\mathsf{V}$. Die Kapazität wächst auf das $2{,}3$-fache, also auch $Q = C \\cdot U$. Die Werte der anderen beiden Antworten gehören zu getrennter Quelle ($43{,}5\\,\\mathsf{V}$) oder zu einem Feld, das mit dem Stoff stärker wird ($230\\,\\mathsf{V}$). Beides trifft hier nicht zu.",
      },
    ],
    kriterien: "Erklärt die Ergebnisse beider Glas-Level (angeschlossen: $Q$ wächst, getrennt: $U$ sinkt) mit der gebundenen Ladung. Das Widget zeigt die getrennte Quelle mit $5{,}0\\,\\mathsf{mm}$, $250\\,\\mathsf{cm}^{2}$ und $100\\,\\mathsf{V}$ ohne Stoff, für Glas $16{,}7\\,\\mathsf{V}$ wie im Level. Die Zahl der Linien im Bild ist gerundet. Teilweise eingeschobene Dielektrika kommen hier nicht vor.",
  },
  {
    art: "erklaeren",
    id: "kondensator-e-feld",
    titel: "Das Feld zwischen den Platten",
    lernziel: "Du erklärst, warum das Feld zwischen den Platten homogen ist, berechnest $E = \\frac{U}{d}$ und leitest daraus die Kraft auf eine Probeladung und ihren Ausschlag ab.",
    anknuepfung: "Du hast die Kraft auf die Probeladung gemessen. Sie sagt etwas über den Raum zwischen den Platten.",
    bloecke: [
      { typ: "formel", tex: "F = m \\cdot g \\cdot \\tan(\\alpha)", text: "So hast du die Kraft $F$ gemessen. $\\alpha$ ist der Ausschlag des Fadens aus der Senkrechten, $m$ die Masse der Kugel und $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$." },
      { typ: "text", text: "Zwischen den Platten ist ein elektrisches Feld. Deine Gerade zeigt: Die Kraft wächst wie die Spannung. Eine Kugel mit doppelter Ladung erfährt an derselben Stelle die doppelte Kraft." },
      { typ: "formel", tex: "E = \\frac{F}{q}", text: "Der Quotient gehört also zum Ort. $E$ heißt elektrische Feldstärke, $q$ ist die Probeladung. Deine Kugel trug die Ladung $q = 5\\,\\mathsf{nC}$." },
      { typ: "formel", tex: "\\frac{F}{q} = \\frac{0{,}50\\,\\mathsf{mN}}{5\\,\\mathsf{nC}} = 100\\,\\mathsf{\\frac{kV}{m}} = \\frac{6\\,\\mathsf{kV}}{0{,}060\\,\\mathsf{m}} = \\frac{U}{d}", text: "Die Werte deiner Messung bei $6\\,\\mathsf{kV}$ und $6{,}0\\,\\mathsf{cm}$: Beides ist gleich." },
      { typ: "bild", bild: "kondensator-feldlinien", unterschrift: "Feldlinien von Plus nach Minus. In der Mitte sind sie parallel und gleich dicht: Das Feld ist dort homogen. Am Rand wölben sie sich nach außen (Randfeld)." },
      { typ: "formel", tex: "E = \\frac{U}{d}", text: "$U$ ist die Spannung zwischen den Platten, $d$ ihr Abstand. Die Gleichung gilt im homogenen Feld: Dort ist $E$ überall gleich groß und gleich gerichtet." },
      { typ: "bild", bild: "kondensator-feld", unterschrift: "Stelle die Spannung ein. Der Abstand bleibt $6{,}0\\,\\mathsf{cm}$, die Probeladung hat $q = 5\\,\\mathsf{nC}$ und $m = 0{,}20\\,\\mathsf{g}$. Die Zahl der Feldlinien ist proportional zu $E$." },
      { typ: "merke", text: "Die Feldstärke ist die Kraft je Ladung: $E = \\frac{F}{q}$, Einheit $\\mathsf{\\frac{N}{C}} = \\mathsf{\\frac{V}{m}}$.\nIm homogenen Feld des Plattenkondensators gilt $E = \\frac{U}{d}$." },
    ],
    fragen: [
      {
        frage: "Zwischen den Platten liegen $300\\,\\mathsf{V}$, der Abstand beträgt $5{,}0\\,\\mathsf{mm}$. Wie groß ist die Feldstärke in der Mitte?",
        optionen: [
          "$60\\,\\mathsf{\\frac{kV}{m}}$",
          "$60\\,\\mathsf{\\frac{V}{m}}$",
          "$1{,}5\\,\\mathsf{\\frac{kV}{m}}$",
        ],
        richtig: 0,
        erklaerung: "$E = \\frac{U}{d} = \\frac{300\\,\\mathsf{V}}{0{,}0050\\,\\mathsf{m}} = 60\\,000\\,\\mathsf{\\frac{V}{m}} = 60\\,\\mathsf{\\frac{kV}{m}}$. Wer die Millimeter nicht in Meter umrechnet, bekommt $60\\,\\mathsf{\\frac{V}{m}}$. Das Produkt $U \\cdot d$ (ergäbe $1{,}5$) ist keine Feldstärke.",
      },
      {
        frage: "Du schiebst die Probeladung im homogenen Teil des Feldes näher an die Minus-Platte. Wie ändert sich die Kraft auf sie?",
        optionen: [
          "Sie bleibt gleich, denn das Feld ist überall gleich stark.",
          "Sie wird größer, denn die Ladung kommt der Minus-Platte näher.",
          "Sie wird kleiner, denn die Ladung entfernt sich von der Plus-Platte.",
        ],
        richtig: 0,
        erklaerung: "Im homogenen Feld ist $E$ an jedem Ort gleich, also auch $F = q \\cdot E$. Die Kraft ändert sich erst im Randfeld, wo die Feldlinien auseinanderlaufen.",
      },
    ],
    kriterien: "Definition der Feldstärke aus der Kraftmessung und $E = \\frac{U}{d}$, homogenes Feld und Randfeld. Typische Fehlvorstellung (zweite Frage): Die Kraft wachse in Plattennähe.",
  },
  {
    art: "erklaeren",
    id: "kondensator-e-spannung",
    titel: "Ladung und Spannung",
    zusatz: true,
    lernziel: "Du gibst die Einheit der Ladung an und beschreibst die Spannung als die je Ladung übertragene Energie (gA).",
    anknuepfung: "Die Ladung auf den Platten gibt man in Nanocoulomb an. Was ist ein Coulomb, und was sagt die Spannung der Quelle?",
    bloecke: [
      { typ: "text", text: "Die Ladung misst man in Coulomb ($\\mathsf{C}$). Ein Strom ist Ladung, die je Zeit fließt." },
      { typ: "formel", tex: "I = \\frac{\\Delta Q}{\\Delta t}", text: "$I$ ist die Stromstärke, $\\Delta Q$ die Ladung, die in der Zeit $\\Delta t$ fließt. Daraus folgt $1\\,\\mathsf{C} = 1\\,\\mathsf{A \\cdot s}$. Ein Nanocoulomb ($\\mathsf{nC}$) ist ein Milliardstel davon." },
      { typ: "text", text: "Die Quelle schiebt Ladung von einer Platte zur anderen. Dabei überträgt sie Energie auf die Ladung." },
      { typ: "formel", tex: "U = \\frac{W}{q}", text: "Die Spannung $U$ sagt, wie viel Energie $W$ je Ladung $q$ übertragen wird. Es gilt $1\\,\\mathsf{V} = 1\\,\\frac{\\mathsf{J}}{\\mathsf{C}}$." },
      { typ: "merke", text: "Die Einheit der Ladung ist das Coulomb: $1\\,\\mathsf{C} = 1\\,\\mathsf{A \\cdot s}$. Die Stromstärke ist $I = \\frac{\\Delta Q}{\\Delta t}$.\nDie Spannung ist die je Ladung übertragene Energie: $U = \\frac{W}{q}$." },
    ],
    fragen: [
      {
        frage: "Ein Strom von $2\\,\\mathsf{mA}$ fließt $5\\,\\mathsf{s}$ lang. Wie viel Ladung ist geflossen?",
        optionen: ["$10\\,\\mathsf{mC}$", "$0{,}4\\,\\mathsf{mC}$", "$10\\,\\mathsf{C}$"],
        richtig: 0,
        erklaerung: "Stelle $I = \\frac{\\Delta Q}{\\Delta t}$ nach der Ladung um und achte auf die Vorsilbe Milli.",
      },
      {
        frage: "Eine Quelle mit $9\\,\\mathsf{V}$ verschiebt die Ladung $2\\,\\mathsf{C}$. Wie viel Energie überträgt sie?",
        optionen: ["$18\\,\\mathsf{J}$", "$4{,}5\\,\\mathsf{J}$", "$11\\,\\mathsf{J}$"],
        richtig: 0,
        erklaerung: "$9\\,\\mathsf{V}$ heißt $9\\,\\mathsf{J}$ für jedes einzelne Coulomb. Zwei Coulomb bekommen zusammen mehr als eines.",
      },
    ],
  },
  {
    art: "erklaeren",
    id: "kondensator-e-potenzial",
    titel: "Potenzial zwischen den Platten",
    lernziel: "Du beschreibst die Spannung als Potenzialdifferenz und gibst das Potenzial im homogenen Feld an (eA).",
    anknuepfung: "Eine Spannung liegt immer zwischen zwei Punkten. Kann man auch jedem einzelnen Punkt im Feld eine Zahl geben?",
    bloecke: [
      { typ: "text", text: "Wähle einen Bezugspunkt, zum Beispiel die Minus-Platte. Das Potenzial $\\varphi$ eines Punktes sagt, wie viel Energie je Ladung nötig ist, um eine positive Ladung vom Bezugspunkt dorthin zu bringen." },
      { typ: "formel", tex: "U = \\varphi_{2} - \\varphi_{1}", text: "Die Spannung zwischen zwei Punkten ist die Differenz ihrer Potenziale. $\\varphi$ hat wie $U$ die Einheit $\\mathsf{V}$." },
      { typ: "text", text: "Im homogenen Feld wächst $\\varphi$ gleichmäßig von der Minus-Platte zur Plus-Platte. Punkte mit gleichem Potenzial liegen auf Ebenen parallel zu den Platten, quer zu den Feldlinien." },
      { typ: "bild", bild: "kondensator-potenzial", unterschrift: "Von der Seite, die Minus-Platte ist unten. Die gestrichelten Linien verbinden Punkte mit gleichem Potenzial, von Linie zu Linie sind es $50\\,\\mathsf{V}$. $P$ und $R$ liegen auf derselben Linie." },
      { typ: "merke", text: "Die Spannung ist eine Potenzialdifferenz: $U = \\varphi_{2} - \\varphi_{1}$.\nAuf einer Fläche gleichen Potenzials liegt zwischen zwei Punkten keine Spannung. Sie steht senkrecht auf den Feldlinien." },
    ],
    fragen: [
      {
        frage: "Die Minus-Platte hat $0\\,\\mathsf{V}$, die Plus-Platte $200\\,\\mathsf{V}$. Welches Potenzial hat ein Punkt genau in der Mitte?",
        optionen: ["$100\\,\\mathsf{V}$", "$200\\,\\mathsf{V}$", "$0\\,\\mathsf{V}$"],
        richtig: 0,
        erklaerung: "Das Potenzial wächst im homogenen Feld gleichmäßig. Die Werte $0\\,\\mathsf{V}$ und $200\\,\\mathsf{V}$ gehören zu den Platten selbst.",
      },
      {
        frage: "Zwei Punkte zwischen den Platten sind gleich weit von der Minus-Platte entfernt, aber weit voneinander. Welche Spannung liegt zwischen ihnen?",
        optionen: ["keine, also $0\\,\\mathsf{V}$", "die volle Plattenspannung", "umso mehr, je weiter sie auseinander liegen"],
        richtig: 0,
        erklaerung: "Die Spannung ist der Unterschied der Potenziale. Das Potenzial hängt hier nur vom Abstand zur Minus-Platte ab.",
      },
    ],
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** Der Kurs „Plattenkondensator“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Du misst, wie viel Ladung auf zwei Metallplatten passt, untersuchst das Feld dazwischen und bestimmst die elektrische Feldkonstante.",
  leitfrage: "Wie viel Ladung passt auf zwei Metallplatten, und wovon hängt das ab?",
  antwort: "Auf die Platten passt die Ladung $Q = C \\cdot U$: je höher die Spannung, desto mehr. Mit Luft dazwischen ist die Kapazität $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$, sie hängt nur vom Aufbau ab, nicht von der Spannung: Große Platten in kleinem Abstand nehmen viel Ladung auf. Zwischen ihnen herrscht das Feld $E = \\frac{U}{d}$, in dem die Energie $W = \\frac{1}{2} \\cdot Q \\cdot U$ steckt. Eine feste Höchstmenge gibt es nicht, erst ein Funke durch die Luft setzt die Grenze.",
  kapitel: [
    {
      id: "kond-kapazitaet",
      titel: "Ladung und Aufbau",
      lernziel: "Du erklärst, wie Spannung, Plattenfläche und Plattenabstand die Ladung auf einem Plattenkondensator bestimmen (gA).",
      frage: "Wie viel Ladung sitzt auf den Platten, und was am Aufbau entscheidet darüber?",
      fazit: "Die Ladung ist $Q = C \\cdot U$, und die Kapazität ist $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$. Offen ist noch, was zwischen den Platten vor sich geht.",
      level: [L_ABLESEN, erkl("kondensator-e-spannung"), L_WOVON, erkl("kondensator-e-kapazitaet"), L_VORHERSAGE_ABSTAND, L_FLAECHE, L_FELDKONSTANTE, erkl("kondensator-e-geometrie")],
    },
    {
      id: "kond-feld",
      titel: "Das Feld zwischen den Platten",
      lernziel: "Du bestimmst die Feldstärke aus einer Kraftmessung und nutzt $E = \\frac{U}{d}$ (gA).",
      frage: "Was ist in dem Raum zwischen den geladenen Platten?",
      fazit: "Dort ist ein homogenes elektrisches Feld: $E = \\frac{F}{q} = \\frac{U}{d}$. Bisher hing dabei immer die Quelle an den Platten.",
      level: [L_KRAFT, erkl("kondensator-e-feld"), L_PROBELADUNG],
    },
    {
      id: "kond-quelle",
      titel: "Abgeklemmt: Spannung und Energie",
      lernziel: "Du unterscheidest angeschlossene und getrennte Quelle und erklärst die Energie im Feld mit $W = \\frac{1}{2} \\cdot Q \\cdot U$ (gA).",
      frage: "Was passiert, wenn du die geladenen Platten von der Quelle trennst und bewegst?",
      fazit: "Die Ladung bleibt, die Spannung ändert sich, und deine Arbeit steckt als Energie im Feld. Für alles galt bisher: Zwischen den Platten ist Luft.",
      level: [L_GETRENNT, erkl("kondensator-e-quelle"), L_ENERGIE, erkl("kondensator-e-energie")],
    },
    {
      id: "kond-dielektrikum",
      titel: "Ein Stoff zwischen den Platten",
      lernziel: "Du erklärst, wie ein Dielektrikum die Kapazität vergrößert, und bestimmst die Dielektrizitätszahl eines Materials (eA).",
      frage: "Passt mehr Ladung auf die Platten, wenn ein Isolator dazwischen steckt?",
      fazit: "Ja: Die gebundene Ladung im Stoff schwächt das Feld, und die Kapazität wächst um den Faktor $\\varepsilon_{r}$.",
      niveau: "eA",
      level: [L_VORHERSAGE_DIELEKTRIKUM, L_VORHERSAGE_GETRENNT, erkl("kondensator-e-dielektrikum"), L_EPSR],
    },
    {
      id: "kond-potenzial",
      titel: "Potenzial",
      lernziel: "Du beschreibst die Spannung zwischen zwei Punkten im Feld als Potenzialdifferenz (eA).",
      frage: "Welche Zahl kann man jeder einzelnen Stelle im Feld geben, und was hat sie mit der Spannung zu tun?",
      fazit: "Jeder Punkt hat ein Potenzial $\\varphi$, und die Spannung zwischen zwei Punkten ist $U = \\varphi_{2} - \\varphi_{1}$.",
      niveau: "eA",
      level: [erkl("kondensator-e-potenzial")],
    },
  ],
};
