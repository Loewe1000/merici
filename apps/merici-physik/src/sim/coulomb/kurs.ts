// Kurs „Coulomb-Kraft“ (Jahrgang 12, eA). Leitfrage: Wie stark wirken Ladungen aufeinander, und was ändert der Abstand?
// Reine Daten, ohne Grafik. Kapitel 1 (gA): Kraft je Ladung und elektrisches Feld. Ab Kapitel 2 (eA): Coulomb’sches Gesetz aus Messungen,
// Grenzen des Versuchs und Messauftrag, feldfreier Punkt und Gravitation.
import type { KursDef, KursLevel, ErklaerLevel } from "../kern/kurs";

const VERSTECKT = ["warten", "ablesen", "blind", "lauf"];
const FEST = [...VERSTECKT, "t"];

const L_FELDKRAFT: KursLevel = {
  id: "coul-11-kraft-je-ladung",
  titel: "Messauftrag: Kraft je Ladung",
  sim: "coulomb",
  messauftrag: true,
  lernziel: "Du bestimmst aus Kraftmessungen, wie viel Kraft an einem Ort auf jede Ladungseinheit wirkt (gA).",
  anknuepfung: "Ladungen ziehen sich an oder stoßen sich ab, ohne sich zu berühren. Wie stark wirkt Kugel 2 an einem festen Ort?",
  aufgabe: "Kugel 2 ist mit $15\\,\\mathsf{kV}$ geladen. Wie viel Kraft wirkt $12\\,\\mathsf{cm}$ von ihr entfernt auf jede Ladungseinheit? Miss mit Kugel 1 mindestens vier Werte und trag jede abgelesene Kraft sofort ein. Antworte in $\\mathsf{\\frac{kN}{C}}$, dabei gilt $1\\,\\mathsf{\\frac{mN}{nC}} = 1000\\,\\mathsf{\\frac{kN}{C}}$.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Gefragt ist die Stelle $12\\,\\mathsf{cm}$ neben Kugel 2 ($15\\,\\mathsf{kV}$). Miss mindestens vier Werte nach deinem Plan und trag jede Kraft sofort ein.", regler: ["r", "U1", "U2"], bild: "co-sensor" }],
    auswerten: "Wie viel Kraft wirkt dort auf jede Ladungseinheit? Antworte in $\\mathsf{\\frac{kN}{C}}$, dabei gilt $1\\,\\mathsf{\\frac{mN}{nC}} = 1000\\,\\mathsf{\\frac{kN}{C}}$.",
  },
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["die Ladung der Kugel 1", "die Ladung der Kugel 2", "den Abstand der Kugeln"],
      richtig: 0,
      erklaerung: "Gefragt ist nach einer festen Stelle neben einer fest geladenen Kugel 2. Ändere das, worauf dort die Kraft wirkt.",
    },
    {
      frage: "Was hältst du fest?",
      optionen: ["Kugel 2 und den Abstand", "Kugel 1 und den Abstand", "Kugel 1 und Kugel 2"],
      richtig: 0,
      erklaerung: "Fest bleiben muss alles, was bestimmt, wie stark an der gefragten Stelle gewirkt wird: wer wirkt und von wie weit.",
    },
  ],
  setup: { start: { r: 0.12, U1: 5000, U2: 15000, ablesen: 1 }, gesperrt: [...FEST, "minus"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-Q1"], ergebnisVerbergen: true },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "ergebnis", groesse: "F/Q₁", wert: 20450, relTol: 0.04, einheit: "N/C", anzeige: { einheit: "kN/C", faktor: 0.001 }, auswertung: "F-Q1", mindest: 4,
  },
  tipps: [
    "Prüfe die Stelle: Die Mitten sind $12\\,\\mathsf{cm}$ auseinander, Kugel 2 hat $15\\,\\mathsf{kV}$. Was passiert mit der Kraft, wenn die Ladung der Kugel 1 doppelt so groß ist?",
    "Die Steigung der Geraden $F$ über $Q_{1}$ sagt, wie viel Kraft auf jede Ladungseinheit kommt. Du kannst auch $F$ durch $Q_{1}$ teilen.",
    "Es ist $1\\,\\mathsf{\\frac{mN}{nC}} = 1000\\,\\mathsf{\\frac{kN}{C}}$. Eine Steigung von $0{,}005\\,\\mathsf{\\frac{mN}{nC}}$ sind also $5\\,\\mathsf{\\frac{kN}{C}}$.",
  ],
  fragen: { nachher: "Der Kraftsensor zeigt nur auf $0{,}01\\,\\mathsf{mN}$ an. Bei welcher deiner Messungen stört das am meisten, und welche Ladungen würdest du deshalb wählen?" },
  verstaendnis: {
    frage: "Du lädst Kugel 2 stärker und wiederholst die Messreihe. Was ändert sich?",
    optionen: ["Die Gerade wird steiler.", "Die Gerade bleibt genau gleich.", "Die Gerade beginnt nicht mehr bei null."],
    richtig: 0,
    erklaerung: "Kugel 2 erzeugt die Wirkung. Ist sie stärker geladen, wirkt auf jede Ladung mehr Kraft. Ohne Ladung auf Kugel 1 gibt es weiterhin keine Kraft.",
  },
  kriterien: "$F \\sim Q_{1}$ am festen Ort, der Quotient ist die Feldstärke (Name im nächsten Schritt). Fehlvorstellung: Die Feldstärke hänge von der Probeladung ab.",
  musterloesung: { messreihe: [{ U1: 5000 }, { U1: 10000 }, { U1: 15000 }, { U1: 20000 }] },
};

const L_ABSTAND: KursLevel = {
  id: "coul-1-abstand",
  titel: "Halber Abstand, welche Kraft?",
  sim: "coulomb",
  lernziel: "Du misst, wie die Kraft zwischen zwei Ladungen vom Abstand abhängt, und erkennst $F \\sim \\frac{1}{r^{2}}$ (eA).",
  anknuepfung: "Nach außen wird das Feld schwächer. Wie schnell lässt die Kraft nach, wenn zwei geladene Kugeln weiter auseinander sind?",
  aufgabe: "Zwei Kugeln sind gleich geladen, der Sensor zeigt die Kraft bei $r = 20\\,\\mathsf{cm}$. Sag die Kraft bei $10\\,\\mathsf{cm}$ voraus. Miss dann mindestens vier Abstände von $10\\,\\mathsf{cm}$ bis $20\\,\\mathsf{cm}$, sieh dir im Reiter „Diagramm“ beide Auftragungen an und begründe.",
  ablauf: {
    vermuten: "Zwei Kugeln sind gleich geladen. Der Sensor zeigt die Kraft bei $r = 20\\,\\mathsf{cm}$.",
    tun: [
      { titel: "Messen", text: "Miss mindestens vier Abstände von $10\\,\\mathsf{cm}$ bis $20\\,\\mathsf{cm}$, beide Enden dabei. Tippe jeweils auf „Messwert übernehmen“.", regler: ["r"], bild: "co-sensor", bis: [{ messung: { spalte: "r", n: 4, von: 0.099, bis: 0.201, spanne: 0.099, konstant: ["Q1", "Q2"] }, beschreibung: "Miss vier Abstände, darunter 10 cm und 20 cm", offen: "Miss noch mehr Abstände, darunter 10 cm und 20 cm" }] },
      { titel: "Vergleichen", text: "Sieh dir im Reiter „Diagramm“ beide Auftragungen an und vergleiche sie.", regler: [], bild: "auswertung" },
    ],
  },
  setup: { start: { r: 0.2 }, gesperrt: [...FEST, "U1", "U2", "minus"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-r", "F-r2"], ergebnisVerbergen: true },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Der Abstand wird von $20\\,\\mathsf{cm}$ auf $10\\,\\mathsf{cm}$ halbiert. Die Kraft wird etwa …",
      optionen: ["doppelt so groß", "viermal so groß", "achtmal so groß"],
      richtig: 1,
    },
    versuch: [{ messung: { spalte: "r", n: 4, von: 0.099, bis: 0.201, spanne: 0.099, konstant: ["Q1", "Q2"] }, beschreibung: "Miss vier Abstände, darunter 10 cm und 20 cm", offen: "Miss noch mehr Abstände, darunter 10 cm und 20 cm" }],
    begruendung: {
      frage: "Welcher Zusammenhang passt zu deinen Messwerten?",
      optionen: [
        "$F$ ist proportional zu $\\frac{1}{r}$, denn $F$ gegen $\\frac{1}{r}$ ergäbe eine Gerade durch null.",
        "$F$ ist proportional zu $\\frac{1}{r^{2}}$, denn $F$ gegen $\\frac{1}{r^{2}}$ ergibt eine Gerade durch null.",
        "$F$ nimmt gleichmäßig mit $r$ ab, denn $F$ gegen $r$ ergibt eine fallende Gerade.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Dann müsste die Kraft bei halbem Abstand nur doppelt so groß sein. Vergleiche deine Werte bei $10\\,\\mathsf{cm}$ und $20\\,\\mathsf{cm}$.",
        null,
        "Sieh dir das Diagramm $F$ gegen $r$ an: Liegen die Punkte auf einer Geraden?",
      ],
      erklaerung: "Vergleiche die Kräfte bei $10\\,\\mathsf{cm}$ und $20\\,\\mathsf{cm}$ und sieh dir beide Diagramme an.",
    },
  },
  tipps: [
    "Stelle $20\\,\\mathsf{cm}$ ein und übernimm den Messwert, dann $10\\,\\mathsf{cm}$. Vergleiche die beiden Kräfte.",
    "Wähle im Reiter „Diagramm“ nacheinander $F$ gegen $r$ und $F$ gegen $\\frac{1}{r^{2}}$. In welchem Diagramm liegen die Punkte auf einer Ursprungsgeraden?",
    "Teile die Kraft bei $10\\,\\mathsf{cm}$ durch die Kraft bei $20\\,\\mathsf{cm}$. Ein Quotient von $2$ hieße $\\frac{1}{r}$, ein Quotient von $4$ hieße $\\frac{1}{r^{2}}$.",
  ],
  verstaendnis: {
    frage: "Bei $12\\,\\mathsf{cm}$ wirkt eine Kraft von $0{,}90\\,\\mathsf{mN}$. Wie groß ist sie bei $36\\,\\mathsf{cm}$?",
    optionen: ["$0{,}30\\,\\mathsf{mN}$", "$0{,}10\\,\\mathsf{mN}$", "$0{,}45\\,\\mathsf{mN}$"],
    richtig: 1,
    erklaerung: "Der Abstand wird dreimal so groß, die Kraft sinkt auf den Faktor $\\frac{1}{3^{2}}$. Durch $3$ oder $2$ zu teilen passt nicht zum Quadrat.",
  },
  kriterien: "Fehlvorstellung „halber Abstand, doppelte Kraft“. Aus den Messwerten: Faktor vier, Gerade über 1/r².",
  musterloesung: { messreihe: [{ r: 0.1 }, { r: 0.12 }, { r: 0.15 }, { r: 0.2 }], vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_LADUNG: KursLevel = {
  id: "coul-2-ladung",
  titel: "Messreihe: Kraft und Ladung",
  sim: "coulomb",
  zusatz: true,
  lernziel: "Du prüfst, wie die Kraft von der Ladung der zweiten Kugel abhängt (eA).",
  anknuepfung: "Für die Ladung der Kugel 1 weißt du: Die Kraft wächst proportional mit. Gilt das auch für Kugel 2?",
  aufgabe: "Die Ladespannung legt die Ladung $Q_{2}$ fest. Sag voraus, was beim Verdoppeln von $Q_{2}$ passiert. Miss dann die Kraft bei mindestens vier verschiedenen Ladungen $Q_{2}$ und begründe mit dem Diagramm.",
  ablauf: {
    vermuten: "Die Ladespannung legt die Ladung $Q_{2}$ der Kugel 2 fest. Kugel 1 und der Abstand bleiben gleich.",
    tun: [
      { titel: "Messen", text: "Miss die Kraft bei mindestens vier verschiedenen Spannungen für Kugel 2. Tippe jeweils auf „Messwert übernehmen“.", regler: ["U2"], bild: "co-sensor", bis: [{ messung: { spalte: "Q2", n: 4, von: 1e-09, bis: 6e-08, konstant: ["Q1", "r"] }, beschreibung: "Miss vier verschiedene Ladungen auf Kugel 2", offen: "Miss die Kraft bei noch mehr verschiedenen Ladungen auf Kugel 2" }] },
      { titel: "Vergleichen", text: "Sieh dir im Diagramm an, wie die Kraft $F$ von der Ladung $Q_{2}$ abhängt.", regler: [], bild: "auswertung" },
    ],
  },
  setup: { start: { r: 0.1, U2: 5000 }, gesperrt: [...FEST, "U1", "r", "minus"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-Q"], ergebnisVerbergen: true },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Ladung $Q_{2}$ wird verdoppelt. Die Kraft wird …",
      optionen: ["doppelt so groß", "viermal so groß", "um einen festen Betrag größer"],
      richtig: 0,
    },
    versuch: [{ messung: { spalte: "Q2", n: 4, von: 1e-9, bis: 6e-8, konstant: ["Q1", "r"] }, beschreibung: "Miss vier verschiedene Ladungen auf Kugel 2", offen: "Miss die Kraft bei noch mehr verschiedenen Ladungen auf Kugel 2" }],
    begruendung: {
      frage: "Was zeigt dein Diagramm $F$ gegen $Q_{2}$?",
      optionen: [
        "Eine Gerade durch null, also ist $F$ proportional zu $Q_{2}$.",
        "Eine nach oben gekrümmte Kurve, also ist $F$ proportional zu $Q_{2}^{2}$.",
        "Eine Gerade, die nicht durch null geht, also bleibt eine Grundkraft.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Vergleiche zwei Messwerte, bei denen $Q_{2}$ doppelt so groß ist. Vervierfacht sich die Kraft?",
        "Überlege, was der Sensor ohne Ladung auf Kugel 2 anzeigt.",
      ],
      erklaerung: "Sieh dir an, wo die Gerade die Kraftachse trifft und wie die Punkte zu ihr liegen.",
    },
  },
  tipps: [
    "Nur eine Größe ändert sich: die Ladung der Kugel 2.",
    "Stelle die Spannung für Kugel 2 neu ein, dann „Messwert übernehmen“. Wiederhole das.",
    "Zum Beispiel $5\\,\\mathsf{kV}$, $10\\,\\mathsf{kV}$, $15\\,\\mathsf{kV}$, $20\\,\\mathsf{kV}$. Wie ändert sich $F$, wenn $Q_{2}$ doppelt so groß wird?",
  ],
  verstaendnis: {
    frage: "Du verdoppelst $Q_{1}$ und $Q_{2}$. Was passiert mit der Kraft?",
    optionen: ["Sie wird doppelt so groß.", "Sie wird viermal so groß.", "Sie bleibt gleich groß."],
    richtig: 1,
    erklaerung: "Die Kraft ist proportional zu jeder der beiden Ladungen. Jede Verdopplung zählt für sich, also zweimal der Faktor zwei.",
  },
  kriterien: "$F \\sim Q_{2}$ bei festem $Q_{1}$ und $r$. Freiwillig, denn es folgt auch aus der Gleichwertigkeit der Kugeln.",
  musterloesung: { messreihe: [{ U2: 5000 }, { U2: 10000 }, { U2: 15000 }, { U2: 20000 }], vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_GESETZ: ErklaerLevel = {
  art: "erklaeren",
  id: "coul-3-gesetz",
  titel: "Das Coulomb’sche Gesetz",
  lernziel: "Du nennst das Coulomb’sche Gesetz und die Feldstärke einer Punktladung und rechnest mit Verhältnissen (eA).",
  anknuepfung: "Du hast gemessen: $F \\sim Q_{1}$ und $F \\sim \\frac{1}{r^{2}}$. Das passt in eine Formel.",
  bloecke: [
    { typ: "text", text: "Die Kugeln sind gleichwertig: Welche du Kugel 1 nennst, ist egal. Also gilt auch $F \\sim Q_{2}$. Aus $F \\sim Q_{1}$, $F \\sim Q_{2}$ und $F \\sim \\frac{1}{r^{2}}$ folgt $F \\sim \\frac{Q_{1} \\cdot Q_{2}}{r^{2}}$. Den festen Faktor davor schreibt man als $\\frac{1}{4 \\pi \\cdot \\varepsilon_{0}}$." },
    { typ: "formel", tex: "F = \\frac{1}{4 \\pi \\cdot \\varepsilon_{0}} \\cdot \\frac{Q_{1} \\cdot Q_{2}}{r^{2}}", text: "$\\varepsilon_{0}$ ist die **elektrische Feldkonstante**. Ihren Wert misst du später selbst." },
    { typ: "bild", bild: "coulomb-gesetz", unterschrift: "Verändere Ladungen und Abstand. Die Kräfte auf beide Ladungen sind immer gleich groß." },
    { typ: "text", text: "Im Nenner steht $4 \\pi \\cdot r^{2}$, die Oberfläche einer gedachten Kugel um $Q_{1}$ mit Radius $r$. Die Wirkung verteilt sich nach außen auf immer größere Kugelflächen, deshalb $\\frac{1}{r^{2}}$." },
    { typ: "formel", tex: "E = \\frac{F}{q} = \\frac{1}{4 \\pi \\cdot \\varepsilon_{0}} \\cdot \\frac{Q}{r^{2}}", text: "Teilst du die Kraft auf eine Probeladung $q$ durch $q$, erhältst du die Feldstärke der Punktladung $Q$." },
    { typ: "merke", text: "**Coulomb’sches Gesetz:** Zwei Punktladungen $Q_{1}$ und $Q_{2}$ im Abstand $r$ wirken mit $F = \\frac{1}{4 \\pi \\cdot \\varepsilon_{0}} \\cdot \\frac{Q_{1} \\cdot Q_{2}}{r^{2}}$ aufeinander. Gleichnamige Ladungen stoßen sich ab, ungleichnamige ziehen sich an. $\\varepsilon_{0}$ ist die elektrische Feldkonstante. Die Feldstärke einer Punktladung $Q$ ist $E = \\frac{Q}{4 \\pi \\cdot \\varepsilon_{0} \\cdot r^{2}}$." },
  ],
  fragen: [{
    frage: "Eine Kugel trägt $Q$, die andere $5 Q$. Wie verhalten sich die Kräfte auf die beiden Kugeln?",
    optionen: ["Beide sind gleich groß.", "Auf die Kugel mit $Q$ wirkt die fünffache Kraft.", "Auf die Kugel mit $5 Q$ wirkt die fünffache Kraft."],
    richtig: 0,
    erklaerung: "Kraft und Gegenkraft sind immer gleich groß. In der Formel steht das Produkt beider Ladungen, es gilt für beide Kugeln.",
  }, {
    frage: "Du verdreifachst $Q_{1}$ und verdreifachst auch den Abstand. Die Kraft ist dann …",
    optionen: ["so groß wie vorher", "ein Drittel so groß", "dreimal so groß"],
    richtig: 1,
    erklaerung: "Im Zähler steht ein Faktor drei, im Nenner drei zum Quadrat. Zusammen bleibt ein Faktor unter eins.",
  }],
};

const L_INFLUENZ: KursLevel = {
  id: "coul-4-influenz",
  titel: "Vorhersage: Ganz nah dran",
  sim: "coulomb",
  lernziel: "Du erkennst, dass das Gesetz für Punktladungen bei kleinem Abstand nicht mehr genau passt, und erklärst das mit Influenz (eA).",
  anknuepfung: "Das Gesetz spricht von Punktladungen. Deine Ladungen sitzen aber auf Kugeln mit $4\\,\\mathsf{cm}$ Durchmesser.",
  aufgabe: "Bei $10\\,\\mathsf{cm}$ hat der Sensor etwa $1\\,\\mathsf{mN}$ angezeigt. Die Regel aus deinen Messungen sagt für $5\\,\\mathsf{cm}$ die vierfache Kraft. Gilt das auch so nah? Sag vorher, stelle $5\\,\\mathsf{cm}$ ein und begründe.",
  ablauf: {
    vermuten: "Bei $10\\,\\mathsf{cm}$ zeigt der Sensor etwa $1\\,\\mathsf{mN}$. Die Regel aus deinen Messungen sagt für $5\\,\\mathsf{cm}$ die vierfache Kraft.",
    tun: [{ titel: "Annähern", text: "Stelle den Abstand auf $5\\,\\mathsf{cm}$. Vergleiche die Kraft mit dem Wert bei $10\\,\\mathsf{cm}$.", regler: ["r"], bild: "co-sensor" }],
  },
  setup: { start: { r: 0.1 }, gesperrt: [...FEST, "U1", "U2", "minus"], schema: false, werkzeuge: [] },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Kraft bei $5\\,\\mathsf{cm}$, verglichen mit dem Wert bei $10\\,\\mathsf{cm}$:",
      optionen: ["mehr als viermal so groß", "genau viermal so groß", "weniger als viermal so groß"],
      richtig: 2,
    },
    versuch: [{ groesse: "r", wert: 5, tol: 0.2, beschreibung: "Stelle den Abstand auf 5 cm" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Die Kugeln verlieren bei kleinem Abstand einen Teil ihrer Ladung an die Luft.",
        "Die Ladungen rücken auf den Kugeln auseinander, ihr Abstand ist größer als $r$.",
        "Der Kraftsensor kann so große Kräfte nicht mehr richtig anzeigen.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Sieh auf die Ladungen am Messverstärker: Haben sie sich geändert?",
        null,
        "Der Messbereich reicht weit über diese Kraft hinaus. Überlege, was die Ladungen der einen Kugel mit denen der anderen tun.",
      ],
      erklaerung: "Gleichnamige Ladungen stoßen sich ab, auch die auf verschiedenen Kugeln. Sie verschieben sich auf den Metallkugeln.",
    },
  },
  tipps: [
    "Lies die Kraft bei $10\\,\\mathsf{cm}$ und bei $5\\,\\mathsf{cm}$ ab und teile die Werte.",
    "Auf Metall können Ladungen wandern. Was macht die Ladung auf Kugel 1, wenn Kugel 2 ganz nah ist?",
    "Gleichnamige Ladungen weichen auf die abgewandten Seiten aus. Der Abstand zwischen den Ladungen ist dann ein anderer als der zwischen den Mitten.",
  ],
  verstaendnis: {
    frage: "Zwei ungleichnamig geladene Kugeln stehen ganz nah. Die Anziehung ist dann …",
    optionen: ["kleiner als nach dem Gesetz", "größer als nach dem Gesetz", "genau so wie nach dem Gesetz"],
    richtig: 1,
    erklaerung: "Ungleichnamige Ladungen rücken auf die zugewandten Seiten. Ihr Abstand ist dann kleiner als der zwischen den Mitten.",
  },
  kriterien: "Influenz: bei $r = 2{,}5\\,\\mathsf{R}$ gut 25 % Abweichung. Für Messungen den Abstand groß gegen den Radius wählen.",
  musterloesung: { zustand: { r: 0.05 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const E_GRENZEN: ErklaerLevel = {
  art: "erklaeren",
  id: "coul-5-grenzen",
  titel: "Wann gilt das Gesetz im Labor?",
  lernziel: "Du nennst Influenz und Ladungsverlust als Fehlerquellen und wählst den Aufbau passend (eA).",
  anknuepfung: "Nah an der zweiten Kugel stimmte das Gesetz nicht mehr. Im echten Labor stört noch etwas.",
  bloecke: [
    { typ: "bild", bild: "coulomb-influenz", unterschrift: "Auf Metallkugeln verschieben sich die Ladungen. Das heißt **Influenz**." },
    { typ: "text", text: "Das Gesetz gilt für **Punktladungen**: Die Körper sind klein gegen ihren Abstand. Bei Kugeln gleicher Größe wird es gut, wenn $r$ mindestens fünfmal so groß ist wie ihr Radius." },
    { typ: "text", text: "Außerdem fließt Ladung langsam ab, über die Luft und über die Isolierstäbe. Feuchte Luft beschleunigt das. Miss zügig und lade vor jeder Reihe neu auf." },
    { typ: "merke", text: "Das Coulomb’sche Gesetz gilt für Punktladungen. Bei Kugeln verschieben sich die Ladungen durch Influenz, das stört bei kleinem Abstand. Geladene Kugeln verlieren mit der Zeit Ladung. Für Messungen wählt man große Abstände und misst zügig. Faustregel für gleich große Kugeln: $r$ mindestens fünfmal so groß wie der Radius." },
  ],
  fragen: [{
    frage: "Die Kugeln haben den Radius $1{,}5\\,\\mathsf{cm}$. Welche Messreihe ist am ehesten mit dem Gesetz vereinbar?",
    optionen: ["Abstände von $3{,}5\\,\\mathsf{cm}$ bis $6\\,\\mathsf{cm}$", "Abstände von $10\\,\\mathsf{cm}$ bis $20\\,\\mathsf{cm}$", "Abstände von $4\\,\\mathsf{cm}$ bis $5\\,\\mathsf{cm}$"],
    richtig: 1,
    erklaerung: "Je größer der Abstand im Verhältnis zum Radius, desto weniger verschieben sich die Ladungen. Die beiden anderen Reihen liegen zu nah.",
  }, {
    frage: "Im echten Versuch misst du die Ladung, indem du die Kugel an den Eingang des Messverstärkers hältst. Wann machst du das?",
    optionen: ["Nach der Kraftmessung, denn dabei wird die Kugel entladen.", "Vor jeder Kraftmessung, denn dabei bleibt die Ladung auf der Kugel.", "Während der Kraftmessung, denn die Kugel muss dabei nicht berührt werden."],
    richtig: 0,
    erklaerung: "Die Ladung fließt in den Messverstärker ab. Danach wirkt keine Kraft mehr, und du musst neu laden.",
  }],
};

const L_VERLUST: KursLevel = {
  id: "coul-6-verlust",
  titel: "Vorhersage: Nach zehn Minuten",
  sim: "coulomb",
  zusatz: true,
  lernziel: "Du berechnest, wie sich Ladungsverlust auf die Kraft auswirkt (eA).",
  anknuepfung: "Ladung fließt langsam ab, und zwar von beiden Kugeln. Was heißt das für die Kraft?",
  aufgabe: "Du lädst beide Kugeln auf und wartest $10\\,\\mathsf{min}$. Jede Ladung sinkt dabei auf etwa $70\\,\\%$. Sag die Kraft voraus, probiere es mit dem Regler für die Wartezeit und begründe.",
  ablauf: {
    vermuten: "Du lädst beide Kugeln auf und wartest $10\\,\\mathsf{min}$. Jede Ladung sinkt dabei auf etwa $70\\,\\%$.",
    tun: [{ titel: "Warten", text: "Lies die Kraft ab. Stelle dann die Wartezeit auf $10\\,\\mathsf{min}$ und lies wieder ab.", regler: ["t"], bild: "co-sensor" }],
  },
  setup: { start: { r: 0.1, warten: 1 }, gesperrt: [...VERSTECKT, "U1", "U2", "minus", "r"], schema: false, werkzeuge: [] },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Nach zehn Minuten zeigt der Sensor etwa noch …",
      optionen: ["$70\\,\\%$ der Kraft", "die Hälfte der Kraft", "$30\\,\\%$ der Kraft"],
      richtig: 1,
    },
    versuch: [{ groesse: "t", wert: 10, tol: 0.5, beschreibung: "Warte 10 Minuten" }],
    begruendung: {
      frage: "Warum?",
      optionen: [
        "Die Kraft folgt nur einer der beiden Ladungen, also auch auf $70\\,\\%$.",
        "Die Kraft folgt dem Produkt beider Ladungen, also $0{,}7 \\cdot 0{,}7$.",
        "Die Verluste beider Ladungen addieren sich, also $30\\,\\%$ und noch $30\\,\\%$.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Beide Kugeln verlieren Ladung. Sieh in der Formel nach, wie beide eingehen.",
        null,
        "Anteile nimmt man hier nicht zusammen, sondern man multipliziert die Faktoren.",
      ],
      erklaerung: "In der Formel stehen beide Ladungen als Faktoren.",
    },
  },
  tipps: [
    "Lies zuerst die Kraft bei $0\\,\\mathsf{min}$ ab.",
    "Sieh in $F = \\frac{1}{4 \\pi \\cdot \\varepsilon_{0}} \\cdot \\frac{Q_{1} \\cdot Q_{2}}{r^{2}}$, wie beide Ladungen eingehen.",
    "Ersetze jede Ladung durch ihr $0{,}7$-Faches und fasse die Zahlen zusammen.",
  ],
  musterloesung: { zustand: { t: 10 }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_MESSEN: KursLevel = {
  id: "coul-7-messauftrag",
  titel: "Messauftrag: Die Feldkonstante",
  sim: "coulomb",
  messauftrag: true,
  lernziel: "Du bestimmst die elektrische Feldkonstante $\\varepsilon_{0}$ aus einer eigenen Messreihe (eA).",
  anknuepfung: "Du kennst die Grenzen des Versuchs. Eine Zahl fehlt noch: Wie groß ist $\\varepsilon_{0}$?",
  aufgabe: "Es gilt $F = \\frac{1}{4 \\pi \\cdot \\varepsilon_{0}} \\cdot \\frac{Q_{1} \\cdot Q_{2}}{r^{2}}$. Bestimme $\\varepsilon_{0}$. Du wählst Ladespannungen und Abstände. Lies die Kraft ab und trag jeden Wert sofort ein. Rechne aus der Steigung von mindestens fünf Abständen.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss mindestens fünf Werte nach deinem Messplan. Lies die Kraft ab und trag jeden Wert sofort ein.", regler: ["r", "U1", "U2"], bild: "co-sensor" }],
    auswerten: "Es gilt $F = \\frac{1}{4 \\pi \\cdot \\varepsilon_{0}} \\cdot \\frac{Q_{1} \\cdot Q_{2}}{r^{2}}$. Bestimme $\\varepsilon_{0}$ aus der Steigung und gib den Wert in $10^{-12}\\,\\mathsf{\\frac{As}{Vm}}$ an.",
  },
  messplan: [
    {
      frage: "Welche Messreihe führt über eine Ursprungsgerade zu $\\varepsilon_{0}$?",
      optionen: ["Den Abstand ändern, die Ladungen festhalten", "Abstand und Ladungen zugleich ändern", "Nur die Ladungen ändern, ohne $r$ zu notieren"],
      richtig: 0,
      erklaerung: "Bei einer Geraden ändert sich nur eine Größe, die anderen bleiben gleich und werden mitnotiert.",
    },
    {
      frage: "Welche Abstände wählst du bei Kugeln mit $2\\,\\mathsf{cm}$ Radius?",
      optionen: ["ab etwa $10\\,\\mathsf{cm}$ aufwärts", "zwischen $5\\,\\mathsf{cm}$ und $7\\,\\mathsf{cm}$", "beliebig, der Abstand spielt keine Rolle"],
      richtig: 0,
      erklaerung: "Nah beieinander verschieben sich die Ladungen. Dann passt das Gesetz für Punktladungen nicht mehr.",
    },
    {
      frage: "Was trägst du gegeneinander auf?",
      optionen: ["$F$ über $\\frac{1}{r^{2}}$", "$F$ über dem Abstand $r$ selbst", "$F$ über dem Quadrat $r^{2}$"],
      richtig: 0,
      erklaerung: "Nur dort erwartest du eine Gerade durch den Ursprung.",
    },
  ],
  setup: { start: { r: 0.2, U1: 10000, U2: 10000, ablesen: 1 }, gesperrt: [...FEST, "minus"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["F-r2"], ergebnisVerbergen: true },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "ergebnis", groesse: "ε₀", wert: 8.854e-12, relTol: 0.06, einheit: "As/(V·m)", anzeige: { einheit: "·10⁻¹² As/(V·m)", faktor: 1e12 }, auswertung: "F-r2", mindest: 5,
    fehlwerte: [
      { faktor: 1.22, relTol: 0.09, meldung: "Dein Wert ist zu groß. Waren Abstände dabei, bei denen die Kugeln sich sehr nah sind? Dort ist die Kraft kleiner als nach dem Gesetz." },
      { faktor: 12.566, meldung: "Dir fehlt der Faktor $4 \\pi$ im Nenner." },
    ],
  },
  tipps: [
    "Die Steigung der Geraden $F$ über $\\frac{1}{r^{2}}$ ist das Produkt aus dem Faktor vor dem Bruch und den beiden Ladungen.",
    "Stelle die Formel nach $\\varepsilon_{0}$ um: $\\varepsilon_{0} = \\frac{Q_{1} \\cdot Q_{2}}{4 \\pi \\cdot s}$ mit der Steigung $s$.",
    "Rechne alles in SI-Einheiten. Beispiel: $s = 0{,}004\\,\\mathsf{mN \\cdot m^{2}} = 4 \\cdot 10^{-6}\\,\\mathsf{N \\cdot m^{2}}$, $Q_{1} = Q_{2} = 20\\,\\mathsf{nC} = 2 \\cdot 10^{-8}\\,\\mathsf{C}$. Dann ist $\\varepsilon_{0} = 7{,}96 \\cdot 10^{-12}\\,\\frac{\\mathsf{As}}{\\mathsf{Vm}}$. Ins Feld schreibst du nur $7{,}96$.",
  ],
  fragen: { nachher: "Der Literaturwert ist $\\varepsilon_{0} = 8{,}85 \\cdot 10^{-12}\\,\\frac{\\mathsf{As}}{\\mathsf{Vm}}$. Um wie viel Prozent weicht dein Wert davon ab? Warum liegt er bei diesem Versuch eher darüber?" },
  verstaendnis: {
    frage: "Jemand misst nur bei Abständen unter $7\\,\\mathsf{cm}$ und gleich geladenen Kugeln. Sein $\\varepsilon_{0}$ ist …",
    optionen: ["zu groß", "zu klein", "genauso gut"],
    richtig: 0,
    erklaerung: "Die Kräfte sind dort kleiner als nach dem Gesetz, also auch die Steigung. Beim Umstellen nach $\\varepsilon_{0}$ steht die Steigung im Nenner.",
  },
  kriterien: "$\\varepsilon_{0} = 8{,}85 \\cdot 10^{-12}\\,\\frac{\\mathsf{As}}{\\mathsf{Vm}}$. Abstände ab 10 cm: Abweichung wenige Prozent. Größter Fehler: Influenz bei kleinem $r$, Ablesen kleiner Kräfte.",
  musterloesung: { messreihe: [0.1, 0.12, 0.14, 0.17, 0.2].map((r) => ({ r, U1: 20000, U2: 20000 })) },
};

const L_RECHNEN: KursLevel = {
  id: "coul-12-abstand-rechnen",
  titel: "Erst rechnen, dann einstellen",
  sim: "coulomb",
  zusatz: true,
  lernziel: "Du berechnest mit dem Coulomb’schen Gesetz einen Abstand in SI-Einheiten (eA).",
  anknuepfung: "Du kennst jetzt $\\varepsilon_{0}$. Damit sagst du Kräfte voraus, ohne zu messen.",
  aufgabe: "Beide Kugeln sind mit $20\\,\\mathsf{kV}$ geladen, der Kraftsensor ist abgedeckt. Die Kraft soll $0{,}80\\,\\mathsf{mN}$ betragen. Berechne den Abstand mit $\\varepsilon_{0} = 8{,}85 \\cdot 10^{-12}\\,\\frac{\\mathsf{As}}{\\mathsf{Vm}}$ und stelle ihn ein.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Beide Kugeln haben $20\\,\\mathsf{kV}$. Berechne mit $\\varepsilon_{0} = 8{,}85 \\cdot 10^{-12}\\,\\mathsf{\\frac{As}{Vm}}$ den Abstand für $F = 0{,}80\\,\\mathsf{mN}$ und stelle ihn ein.", regler: ["r"], bild: "co-sensor" }],
  },
  setup: { start: { r: 0.2, U1: 20000, U2: 20000, blind: 1 }, gesperrt: [...FEST, "U1", "U2", "minus"], schema: false, werkzeuge: [] },
  anzeigen: ["co-sensor"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "F", wert: 0.8, tol: 0.025, beschreibung: "Die Kraft soll 0,80 mN betragen", zuViel: "Bei diesem Abstand wäre die Kraft zu groß. Rechne nach: Muss der Abstand größer oder kleiner werden?", zuWenig: "Bei diesem Abstand wäre die Kraft zu klein. Rechne nach: Muss der Abstand größer oder kleiner werden?" }],
  },
  tipps: [
    "Lies die beiden Ladungen am Messverstärker ab. Gesucht ist $r$ im Coulomb’schen Gesetz.",
    "Es ist $r = \\sqrt{\\frac{Q_{1} \\cdot Q_{2}}{4 \\pi \\cdot \\varepsilon_{0} \\cdot F}}$.",
    "Rechne in SI-Einheiten: $1\\,\\mathsf{nC} = 10^{-9}\\,\\mathsf{C}$ und $1\\,\\mathsf{mN} = 10^{-3}\\,\\mathsf{N}$. Beispiel: $20\\,\\mathsf{nC}$ sind $2 \\cdot 10^{-8}\\,\\mathsf{C}$. Das Ergebnis in Metern rechnest du in Zentimeter um.",
  ],
  verstaendnis: {
    frage: "Du willst bei gleichen Ladungen nur ein Viertel der Kraft. Der Abstand muss dann …",
    optionen: ["doppelt so groß sein", "viermal so groß sein", "halb so groß sein"],
    richtig: 0,
    erklaerung: "Der Abstand steht im Quadrat im Nenner. Viermal so viel Abstand gäbe ein Sechzehntel, der halbe Abstand die vierfache Kraft.",
  },
  kriterien: "$r \\approx 14{,}9\\,\\mathsf{cm}$, eingestellt $15\\,\\mathsf{cm}$. Typische Fehler: Zehnerpotenzen bei nC und mN, Wurzel vergessen.",
  musterloesung: { zustand: { r: 0.15 } },
};

const E_FELD: ErklaerLevel = {
  art: "erklaeren",
  id: "coul-8-feld",
  titel: "Das elektrische Feld",
  lernziel: "Du beschreibst das elektrische Feld durch die Kraft auf eine Probeladung, skizzierst Feldlinienbilder und erklärst den faradayschen Käfig (gA).",
  anknuepfung: "Die Kraft je Ladung hängt nicht davon ab, wie stark du Kugel 1 lädst. Sie gehört also zum Ort.",
  bloecke: [
    { typ: "text", text: "Jede Ladung $Q$ erzeugt um sich ein **elektrisches Feld**. Eine **Probeladung** $q$ spürt darin die Kraft $F$. Wie stark das Feld an einem Ort ist, sagt die **Feldstärke** $E = \\frac{F}{q}$: Kraft pro Ladung.\nIn deiner Messung war Kugel 2 die Ladung $Q$ und Kugel 1 die Probeladung $q$. Deine Steigung von etwa $20\\,\\mathsf{\\frac{kN}{C}}$ war also die Feldstärke an diesem Ort. Eine Probeladung wählt man möglichst klein, damit sie die Ladungen, die das Feld erzeugen, nicht verschiebt.\nDeine Kugel 1 war dafür nicht besonders klein geladen. Bei $12\\,\\mathsf{cm}$ Abstand verschieben sich die Ladungen aber nur wenig, die Kraft ändert sich dadurch um wenige Prozent." },
    { typ: "bild", bild: "coulomb-probe", unterschrift: "Setze die Probeladung an verschiedene Orte und ändere $q$. Der gestrichelte Pfeil zeigt $\\frac{F}{q}$." },
    { typ: "text", text: "Die Feldstärke zeigt in die Richtung der Kraft auf eine **positive** Probeladung. **Feldlinien** zeichnen diese Richtung nach." },
    { typ: "bild", bild: "coulomb-feldlinien", unterschrift: "Die Linien beginnen bei Plus und enden bei Minus. Je dichter, desto stärker das Feld. Bei mehreren Ladungen addieren sich die Felder wie Pfeile." },
    { typ: "bild", bild: "coulomb-kaefig", unterschrift: "**Faradayscher Käfig:** Im Metall verschieben sich Ladungen. Ihr Feld hebt das äußere Feld im Inneren auf." },
    { typ: "merke", text: "Die elektrische Feldstärke $E = \\frac{F}{q}$ ist die Kraft je Ladung an einem Ort, Einheit $\\frac{\\mathsf{N}}{\\mathsf{C}}$. Sie zeigt in die Richtung der Kraft auf eine positive Probeladung. Felder mehrerer Ladungen addieren sich wie Pfeile (**Superposition**). Darum ist das Innere eines geschlossenen Metallkäfigs feldfrei (**faradayscher Käfig**)." },
  ],
  fragen: [{
    frage: "Du verdoppelst die Probeladung $q$. Was passiert am selben Ort?",
    optionen: ["$E$ wird doppelt so groß, $F$ bleibt gleich.", "$F$ wird doppelt so groß, $E$ bleibt gleich.", "$F$ und $E$ werden beide doppelt so groß."],
    richtig: 1,
    erklaerung: "Die Feldstärke gehört zur felderzeugenden Ladung und zum Ort. Die Probeladung bestimmt nur, welche Kraft dort wirkt.",
  }, {
    frage: "Zwischen zwei gleich großen, gleichnamigen Ladungen ist das Feld in der Mitte …",
    optionen: ["null", "besonders stark", "senkrecht zur Verbindungslinie"],
    richtig: 0,
    erklaerung: "Beide Felder sind dort gleich stark und zeigen entgegengesetzt.",
  }],
};

const L_NULL: KursLevel = {
  id: "coul-9-nullpunkt",
  titel: "Wo ist das Feld null?",
  sim: "coulomb",
  lernziel: "Du berechnest mit der Superposition, wo sich die Felder zweier Ladungen aufheben (eA).",
  anknuepfung: "Bei zwei gleichen Ladungen heben sich die Felder in der Mitte auf. Bei verschiedenen Ladungen liegt dieser Punkt woanders.",
  aufgabe: "Die Mitten haben $12\\,\\mathsf{cm}$ Abstand. Kugel 1 ist mit $5\\,\\mathsf{kV}$ geladen. Der feldfreie Punkt zwischen den Kugeln soll $4\\,\\mathsf{cm}$ von Kugel 1 entfernt liegen. Rechne zuerst, dann stelle Kugel 2 ein.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Kugel 1: $5\\,\\mathsf{kV}$, Abstand $12\\,\\mathsf{cm}$. Zwischen den Kugeln soll es $4\\,\\mathsf{cm}$ von Kugel 1 feldfrei sein. Rechne zuerst, dann stelle Kugel 2 ein.", regler: ["U2", "minus"], bild: "co-feld" }],
  },
  setup: { start: { r: 0.12, U1: 5000, U2: 5000, minus: true }, gesperrt: [...FEST, "U1", "r"], schema: false, werkzeuge: [] },
  anzeigen: ["co-feld"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "nullstelle", wert: 4, tol: 0.05, beschreibung: "Der feldfreie Punkt soll 4 cm von Kugel 1 entfernt sein", offen: "Zwischen den Kugeln hebt sich das Feld nirgends auf. Prüfe, ob Kugel 2 geladen ist und wohin die beiden Felder dort zeigen", zuViel: "Der feldfreie Punkt liegt noch zu weit von Kugel 1 entfernt. Muss $Q_{2}$ dafür größer oder kleiner werden?", zuWenig: "Der feldfreie Punkt liegt noch zu nah an Kugel 1. Muss $Q_{2}$ dafür größer oder kleiner werden?" }],
  },
  tipps: [
    "Heben sich zwei Felder auf, zeigen sie entgegengesetzt und sind gleich stark. Bei welchen Vorzeichen geht das zwischen den Kugeln?",
    "Am gesuchten Punkt gilt $\\frac{Q_{1}}{x^{2}} = \\frac{Q_{2}}{(r - x)^{2}}$ mit $x$ von Kugel 1 aus.",
    "Mit $x = 4\\,\\mathsf{cm}$ ist $r - x = 8\\,\\mathsf{cm}$. Wie oft so groß wie $Q_{1}$ muss $Q_{2}$ sein? Ladung und Spannung sind proportional.",
  ],
  verstaendnis: {
    frage: "Wie lägen die Verhältnisse bei ungleichnamigen Ladungen verschiedener Größe?",
    optionen: ["Ein feldfreier Punkt liegt außerhalb, neben der kleineren Ladung.", "Ein feldfreier Punkt liegt zwischen den Ladungen, nahe der kleineren.", "Es gibt nirgends einen Punkt, an dem das Feld verschwindet."],
    richtig: 0,
    erklaerung: "Zwischen ungleichnamigen Ladungen zeigen beide Felder in dieselbe Richtung. Außerhalb, neben der kleineren, sind sie entgegengesetzt und können gleich stark sein.",
  },
  kriterien: "$Q_{2} = 4 Q_{1}$, also $20\\,\\mathsf{kV}$ und gleiches Vorzeichen.",
  musterloesung: { zustand: { U2: 20000, minus: false } },
};

const E_GRAVITATION: ErklaerLevel = {
  art: "erklaeren",
  id: "coul-10-gravitation",
  zusatz: true,
  titel: "Coulomb-Kraft und Gravitation",
  lernziel: "Du vergleichst das Coulomb’sche Gesetz mit dem Gravitationsgesetz (eA).",
  anknuepfung: "Eine Kraft mit $\\frac{1}{r^{2}}$ und zwei Körpern kennst du vielleicht schon: die Gravitation.",
  bloecke: [
    { typ: "formel", tex: "F_{G} = G \\cdot \\frac{m_{1} \\cdot m_{2}}{r^{2}}", text: "Gravitationsgesetz mit $G = 6{,}67 \\cdot 10^{-11}\\,\\frac{\\mathsf{m}^{3}}{\\mathsf{kg} \\cdot \\mathsf{s}^{2}}$. Es sieht aus wie das Coulomb’sche Gesetz: Masse statt Ladung." },
    { typ: "bild", bild: "coulomb-gravitation" },
    { typ: "text", text: "Ladungen gibt es mit zwei Vorzeichen, sie ziehen an oder stoßen ab. Massen ziehen sich nur an. Darum heben sich elektrische Kräfte in neutralen Körpern fast ganz auf." },
    { typ: "merke", text: "Coulomb-Kraft und Gravitation nehmen beide mit $\\frac{1}{r^{2}}$ ab. Die elektrische Kraft kann anziehen und abstoßen, die Gravitation nur anziehen. Zwischen Elementarteilchen ist die elektrische Kraft um viele Größenordnungen stärker." },
  ],
  fragen: [{
    frage: "Die elektrische Kraft ist viel stärker. Warum merkst du im Alltag vor allem die Gravitation?",
    optionen: ["Weil große Körper fast genauso viel positive wie negative Ladung tragen.", "Weil die elektrische Kraft mit dem Abstand viel schneller abnimmt als $\\frac{1}{r^{2}}$.", "Weil die elektrische Kraft nur zwischen Metallkugeln wirkt."],
    richtig: 0,
    erklaerung: "Beide Gesetze haben $\\frac{1}{r^{2}}$. Die Erde ist nach außen nahezu neutral, ihre Massen addieren sich dagegen alle.",
  }],
};

export const COULOMB_LEVEL: KursLevel[] = [L_FELDKRAFT, L_ABSTAND, L_LADUNG, L_INFLUENZ, L_VERLUST, L_MESSEN, L_RECHNEN, L_NULL];

export const KURS: KursDef = {
  beschreibung: "Die Kraft zwischen zwei Ladungen und das Feld der Punktladung.",
  leitfrage: "Wie wirkt eine Ladung auf eine andere, ohne sie zu berühren?",
  antwort: "Jede Ladung hat um sich ein elektrisches Feld. Eine zweite Ladung $q$ spürt darin die Kraft $F = q \\cdot E$, die Feldstärke $E = \\frac{F}{q}$ gehört zum Ort. Sie zeigt in die Richtung der Kraft auf eine positive Ladung, und die Felder mehrerer Ladungen addieren sich wie Pfeile.",
  kapitel: [
    {
      id: "coul-k0-feld", titel: "Das Feld einer Ladung", niveau: "gA",
      lernziel: "Du beschreibst, wie eine Ladung über ihr Feld auf eine andere wirkt.",
      frage: "Wie wirkt eine Ladung auf eine andere, ohne sie zu berühren?",
      fazit: "Um jede Ladung liegt ein Feld, und $E = \\frac{F}{q}$ sagt, wie stark es an einem Ort ist. Offen ist, wie schnell es mit dem Abstand schwächer wird.",
      level: [L_FELDKRAFT, E_FELD],
    },
    {
      id: "coul-k1-gesetz", titel: "Die Kraft zwischen zwei Ladungen", niveau: "eA",
      lernziel: "Du findest aus Messungen, wie die Kraft von Abstand und Ladungen abhängt.",
      frage: "Wie genau hängt die Kraft von Abstand und Ladungen ab?",
      fazit: "Die Kraft ist proportional zu $\\frac{Q_{1} \\cdot Q_{2}}{r^{2}}$. Offen ist, wann das im Versuch wirklich stimmt und wie groß der Faktor davor ist.",
      level: [L_ABSTAND, L_LADUNG, E_GESETZ],
    },
    {
      id: "coul-k2-messen", titel: "Genau messen", niveau: "eA",
      lernziel: "Du erkennst die Grenzen des Versuchs, bestimmst die elektrische Feldkonstante und rechnest mit ihr.",
      frage: "Gilt das auch im Labor, und wie groß ist die Konstante?",
      fazit: "Trägst du $F$ über $\\frac{1}{r^{2}}$ auf, ist die Steigung $s = \\frac{Q_{1} \\cdot Q_{2}}{4 \\pi \\cdot \\varepsilon_{0}}$, daraus folgt $\\varepsilon_{0} \\approx 8{,}85 \\cdot 10^{-12}\\,\\frac{\\mathsf{As}}{\\mathsf{Vm}}$. Zwei Kugeln mit je $33\\,\\mathsf{nC}$ stoßen sich so in $10\\,\\mathsf{cm}$ Abstand mit rund $1\\,\\mathsf{mN}$ ab.",
      level: [L_INFLUENZ, E_GRENZEN, L_VERLUST, L_MESSEN, L_RECHNEN],
    },
    {
      id: "coul-k3-feld", titel: "Zwei Felder und die Gravitation", niveau: "eA",
      lernziel: "Du überlagerst die Felder zweier Ladungen und vergleichst mit der Gravitation.",
      frage: "Was folgt aus dem Gesetz für zwei Felder, und kennst du es von anderswo?",
      fazit: "Mit $E = \\frac{Q}{4 \\pi \\cdot \\varepsilon_{0} \\cdot r^{2}}$ findest du Orte, an denen sich zwei Felder aufheben. Die Gravitation folgt demselben Abstandsgesetz, zieht aber nur an.",
      level: [L_NULL, E_GRAVITATION],
    },
  ],
};
