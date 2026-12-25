// Kurs „Elektronen im Potenzialtopf“ (Jahrgang 13, S19). Leitfrage: Warum haben Elektronen im Atom nur bestimmte Energien?
//   1 Welche Wellen passen in einen engen Raum? (gA)
//   2 Welche Energie gehört zu welcher Welle? (gA)
//   3 Wie verrät Licht die Energien? Farbstoffe, mit Messauftrag am Fotometer (gA)
//   4 Wo ist das Elektron? Nachweise, Orbitale bis n = 2, Grenzen des Modells (gA)
//   5 Herleitung, Unbestimmtheit, Würfel, Pauliprinzip (eA)
// Die Level-Ids „topf-2-orange“ und „topf-6-h“ gab es vorher schon, ihre Bedeutung bleibt.
import type { ErklaerLevel, KursDef, KursKapitel, KursLevel } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
import { FARBSTOFFE, LITERATUR_CYANIN, bindungGemessen, photonLambda } from "./physik";

/** Breite des Topfes (m), bei der der Übergang 2 → 1 die Wellenlänge lam (m) hat, auf 0,01 nm gerundet */
const breiteFuer = (lam: number): number => {
  let lo = 0.2e-9, hi = 2e-9;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (photonLambda(2, 1, mid)! < lam) lo = mid; else hi = mid; }
  return Number((Math.round(lo / 1e-11) * 1e-11).toPrecision(8));
};

/** Startwerte eines Levels am Topf: nur das, was das Level braucht */
const topfStart = (u: Record<string, number>) => ({ versuch: 0, L: 0.8e-9, n: 1, von: 2, nach: 1, zeig: 0, dichte: 0, nachweis: 0, treffer: 0, unbest: 0, ...u });

// ---------------------------------------------------------------------------------------------------------------- Kapitel 1

const E_WELLEN: ErklaerLevel = {
  art: "erklaeren",
  id: "topf-e-wellen",
  titel: "Scharfe Linien und eine schwingende Saite",
  anknuepfung: "Ein Atom sendet nicht alle Farben aus. Warum nur einzelne?",
  lernziel: "Du erkennst, dass eine eingespannte Welle nur bestimmte Wellenlängen haben kann, und überträgst das auf ein eingesperrtes Elektron.",
  bloecke: [
    { typ: "text", text: "Leuchtet Gas aus Wasserstoffatomen, siehst du im Spektrum nur wenige scharfe Linien. Jede Farbe steht für eine Energie. Die Atome geben also nur bestimmte Energiebeträge ab." },
    { typ: "bild", bild: "topf-linien", unterschrift: "Vergleiche das Licht einer Glühlampe mit dem eines Wasserstoffgases." },
    { typ: "text", text: "Auch eine Gitarrensaite kann nicht beliebig schwingen, denn an beiden Enden ist sie festgehalten. Dort muss die Welle null sein." },
    { typ: "bild", bild: "topf-saite", unterschrift: "Ändere die Wellenlänge. Wann ist die Welle auch am rechten Ende null?" },
    { typ: "text", text: "Ein Elektron ist auch eine Welle. Ihre Wellenlänge heißt de-Broglie-Wellenlänge und ist mit dem Impuls $p = m \\cdot v$ verbunden. Die Welle selbst heißt Wellenfunktion $\\psi$." },
    { typ: "formel", tex: "\\lambda_{\\mathrm{e}} = \\frac{h}{p}", text: "$h$: plancksches Wirkungsquantum, $p$: Impuls des Elektrons" },
    { typ: "merke", text: "In einem Topf der Breite $L$ mit unendlich hohen Wänden passen nur ganze halbe Wellenlängen: $L = n \\cdot \\frac{\\lambda_{\\mathrm{e}}}{2}$ mit $n = 1, 2, 3, \\ldots$ Eine halbe Wellenlänge sieht aus wie ein Bogen. Die Zahl $n$ heißt Quantenzahl und zählt die Bögen. Solche Wellen heißen stehende Wellen." },
  ],
  fragen: [
    {
      frage: "Warum kann in einem Topf nicht jede Wellenlänge vorkommen?",
      optionen: ["Die Welle muss an beiden Wänden null sein.", "Die Welle braucht eine Mindesthöhe.", "Die Welle darf sich nicht bewegen."],
      richtig: 0,
      erklaerung: "Entscheidend sind die Wände: Sie legen fest, wo die Welle null sein muss. Die Höhe der Welle und ihre Bewegung wählen keine Wellenlänge aus.",
    },
  ],
};

const L_KNOTEN: KursLevel = {
  id: "topf-1-knoten",
  titel: "Welche Welle passt?",
  sim: "potenzialtopf",
  zusatz: true,
  anknuepfung: "Nur ganze halbe Wellenlängen passen. Jetzt findest du selbst, welcher Zustand zu einer Wellenlänge gehört.",
  lernziel: "Du ordnest der Quantenzahl n die Wellenlänge des Elektrons und die Zahl der Knoten zu.",
  aufgabe: "Der Topf ist $0{,}80\\,\\mathsf{nm}$ breit. Stelle den Zustand ein, bei dem die Elektronenwelle die Wellenlänge $0{,}40\\,\\mathsf{nm}$ hat.",
  ablauf: {
    tun: [
      { titel: "Zustand wählen", text: "Der Topf ist $0{,}80\\,\\mathsf{nm}$ breit. Wähle den Zustand, bei dem die Elektronenwelle $0{,}40\\,\\mathsf{nm}$ lang ist.", regler: ["n"], bild: "pt-topf" },
    ],
  },
  setup: { start: topfStart({}), gesperrt: ["versuch", "L"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-topf"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "lambdaENm", mindest: 0.395, beschreibung: "Die Elektronenwelle ist mindestens 0,40 nm lang (ist sie kürzer, nimm weniger Bögen)" },
      { groesse: "minusLambdaENm", mindest: -0.405, beschreibung: "Die Elektronenwelle ist höchstens 0,40 nm lang (ist sie länger, nimm mehr Bögen)" },
    ],
  },
  tipps: [
    "Schau dir die Welle an: Wie viele Bögen (halbe Wellenlängen) liegen zwischen den Wänden?",
    "Es gilt $L = n \\cdot \\frac{\\lambda_{\\mathrm{e}}}{2}$. Löse nach $n$ auf.",
    "$n = \\frac{2 \\cdot L}{\\lambda_{\\mathrm{e}}}$. Setze $L = 0{,}80\\,\\mathsf{nm}$ und $\\lambda_{\\mathrm{e}} = 0{,}40\\,\\mathsf{nm}$ ein.",
  ],
  fragen: { vorher: "Wie lang ist ein Bogen bei dieser Wellenlänge? Wie oft passt er in den Topf?" },
  verstaendnis: {
    frage: "Wie viele Knoten (Nullstellen) hat die Welle im Zustand n zwischen den Wänden?",
    optionen: ["n − 1 Knoten", "n Knoten", "n + 1 Knoten"],
    richtig: 0,
    erklaerung: "Die Wände selbst zählen nicht mit. Im Zustand $n = 1$ gibt es keinen Knoten im Inneren.",
  },
  kriterien: "Fehlvorstellung „die Welle ist die Bahn, auf der das Elektron läuft“: Sie ist eine Rechengröße für den Nachweisort, keine Flugbahn.",
  musterloesung: { zustand: { n: 4 } },
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 2

const L_ENERGIE_N: KursLevel = {
  id: "topf-3-energie-n",
  titel: "Zwei Bögen statt einem",
  sim: "potenzialtopf",
  anknuepfung: "Jede Welle im Topf hat ihre Wellenlänge. Wie viel Energie hat das Elektron dann in jedem Zustand?",
  lernziel: "Du erkennst, dass die Energie mit dem Quadrat der Quantenzahl wächst.",
  aufgabe: "Für die Bewegungsenergie gilt $E = \\frac{m \\cdot v^{2}}{2} = \\frac{p^{2}}{2 \\cdot m}$. Im Zustand $n = 1$ ist $E_{1} = 0{,}59\\,\\mathsf{eV}$. Die Einheit Elektronvolt ist eine kleine Energie: $1\\,\\mathsf{eV} = 1{,}6 \\cdot 10^{-19}\\,\\mathsf{J}$. Sage $E_{2}$ voraus und prüfe mit $n = 2$.",
  ablauf: {
    vermuten: "Im Zustand $n = 1$ hat das Elektron die Energie $E_{1} = 0{,}59\\,\\mathsf{eV}$. Für die Bewegungsenergie gilt $E = \\frac{p^{2}}{2 \\cdot m}$.",
    tun: [
      { titel: "Zustand 2", text: "Wähle den Zustand $n = 2$ und lies die Energie $E_{2}$ ab.", regler: ["n"], bild: "pt-topf" },
    ],
  },
  setup: { start: topfStart({ zeig: 1 }), gesperrt: ["versuch", "L"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-topf"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie groß ist die Energie im Zustand n = 2 (zwei Bögen)?",
      optionen: ["ungefähr 0,59 eV", "ungefähr 1,2 eV", "ungefähr 2,4 eV"],
      richtig: 2,
    },
    begruendung: {
      frage: "Warum wird es so viel?",
      optionen: [
        "Doppelter Impuls, und der zählt im Quadrat.",
        "Zwei Bögen und zwei Wände: zweimal doppelt.",
        "Ausschlag oben und unten: zweimal doppelt.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Die Wände kommen in der Gleichung für die Bewegungsenergie nicht vor. Überlege, was die Wellenlänge über die Bewegung sagt.", "Die Höhe des Ausschlags ändert die Energie nicht. Überlege, was die Wellenlänge über die Bewegung sagt."],
      erklaerung: "Am Bild: $E_{2} = 2{,}35\\,\\mathsf{eV}$, das ist viermal $E_{1}$. Halbe Wellenlänge heißt doppelter Impuls $p = \\frac{h}{\\lambda}$, und in $E = \\frac{p^{2}}{2 \\cdot m}$ steht der Impuls im Quadrat: $2^{2} = 4$. Wände und Ausschlag liefern keine Faktoren.",
    },
    versuch: [{ groesse: "n", wert: 2, tol: 0, beschreibung: "Du hast den Zustand n = 2 eingestellt" }],
  },
  tipps: [
    "Wie ändert sich die Wellenlänge, wenn doppelt so viele Bögen in denselben Topf passen?",
    "Aus $p = \\frac{h}{\\lambda_{\\mathrm{e}}}$ und $E = \\frac{p^{2}}{2 \\cdot m}$: Was macht eine halbe Wellenlänge mit $p$, und was mit $p^{2}$?",
    "Halbe Wellenlänge: $p$ verdoppelt sich, $p^{2}$ vervierfacht sich. Rechne also $4 \\cdot 0{,}59\\,\\mathsf{eV}$.",
  ],
  fragen: { nachher: "Schätze auch $E_{3}$ und vergleiche mit den Energieniveaus im Bild." },
  kriterien: "Fehlvorstellung „die Energie ist proportional zu n“.",
  musterloesung: { zustand: { n: 2 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const L_ENERGIE_L: KursLevel = {
  id: "topf-4-energie-l",
  titel: "Ein engerer Topf",
  sim: "potenzialtopf",
  anknuepfung: "Die Energie wächst mit der Zahl der Bögen. Und was passiert, wenn der Topf schmaler wird?",
  lernziel: "Du erkennst, dass die Energie umgekehrt proportional zum Quadrat der Breite ist.",
  aufgabe: "Das Elektron bleibt im Zustand $n = 1$. Halbiere die Breite des Topfes von $0{,}80\\,\\mathsf{nm}$ auf $0{,}40\\,\\mathsf{nm}$. Sage vorher, was mit $E_{1}$ passiert.",
  ablauf: {
    vermuten: "Das Elektron bleibt im Zustand $n = 1$. Der Topf ist $0{,}80\\,\\mathsf{nm}$ breit und wird auf $0{,}40\\,\\mathsf{nm}$ halbiert.",
    tun: [
      { titel: "Topf verengen", text: "Stelle die Breite auf $0{,}40\\,\\mathsf{nm}$ und lies die Energie $E_{1}$ ab.", regler: ["L"], bild: "pt-topf" },
    ],
  },
  setup: { start: topfStart({ zeig: 1 }), gesperrt: ["versuch", "n"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-topf"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Breite wird halbiert. Was passiert mit der Energie E₁?",
      optionen: ["Sie halbiert sich.", "Sie verdoppelt sich.", "Sie vervierfacht sich."],
      richtig: 2,
    },
    begruendung: {
      frage: "Warum wird es so viel?",
      optionen: [
        "Doppelter Impuls, und der zählt im Quadrat.",
        "Zwei Wände drücken jetzt je doppelt so stark.",
        "Doppelte Wellenhöhe, die zählt im Quadrat.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Die Wände legen nur fest, wo die Welle null ist. Eine Kraft auf das Elektron im Inneren gibt es nicht.", "Die Höhe der Welle kommt in der Energie nicht vor. Schau, was sich an der Länge der Welle ändert."],
      erklaerung: "Am Bild: $E_{1}$ steigt von $0{,}59$ auf $2{,}35\\,\\mathsf{eV}$, also auf das Vierfache. Ein kleiner Raum erzwingt eine kurze Welle und damit einen großen Impuls, der quadratisch eingeht. Höhe der Welle und Wände kommen in der Energie nicht vor.",
    },
    versuch: [{ groesse: "L", wert: 0.4, tol: 0.005, beschreibung: "Der Topf ist 0,40 nm breit" }],
  },
  tipps: [
    "Die Welle muss in den neuen Topf passen. Was macht das mit der Wellenlänge?",
    "Die Wellenlänge ist $\\lambda_{\\mathrm{e}} = \\frac{2 \\cdot L}{n}$, der Impuls $p = \\frac{h}{\\lambda_{\\mathrm{e}}}$.",
    "Halbe Breite: halbe Wellenlänge, doppelter Impuls, $p^{2}$ viermal so groß.",
  ],
  fragen: { nachher: "Was passiert mit den Abständen der Niveaus, wenn der Topf breiter wird?" },
  musterloesung: { zustand: { L: 0.4e-9 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const E_ENERGIE: ErklaerLevel = {
  art: "erklaeren",
  id: "topf-e-energie",
  titel: "Die Gleichung für die Energie",
  anknuepfung: "Zwei Beobachtungen: Mehr Bögen und ein engerer Topf bedeuten mehr Energie. Eine Gleichung fasst beides zusammen.",
  lernziel: "Du nennst die Gleichung für die Gesamtenergie und berechnest damit die Wellenlänge eines Photons.",
  bloecke: [
    { typ: "formel", tex: "E_{n} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}", text: "Kurz begründet: Ein engerer Topf oder mehr Bögen machen die Welle kürzer. Halb so lange Welle heißt doppelter Impuls $p$. Die Bewegungsenergie $E = \\frac{p^{2}}{2 \\cdot m}$ enthält ihn im Quadrat, darum stehen $n^{2}$ oben und $L^{2}$ unten. $m$: Masse des Elektrons, $L$: Breite des Topfes, $n$: Quantenzahl" },
    { typ: "bild", bild: "topf-energie", unterschrift: "Schiebe an der Breite und beobachte die Abstände der Niveaus." },
    { typ: "formel", tex: "h \\cdot \\frac{c}{\\lambda} = E_{\\mathrm{oben}} - E_{\\mathrm{unten}}", text: "Springt das Elektron tiefer, sendet es ein Photon mit genau diesem Unterschied aus. Ein passendes Photon hebt es wieder nach oben. $\\lambda$: Wellenlänge des Photons, $c$: Lichtgeschwindigkeit" },
    { typ: "merke", text: "Das Elektron im Topf kann nur die Energien $E_{n} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}$ haben. Der Zustand $n$ hat $n - 1$ Knoten zwischen den Wänden. Licht entsteht oder verschwindet nur in Portionen mit $\\Delta E = h \\cdot \\frac{c}{\\lambda}$, deshalb sieht man Linien." },
    { typ: "text", text: "Rechenbeispiel: In einem Topf mit $L = 1{,}0\\,\\mathsf{nm} = 1{,}0 \\cdot 10^{-9}\\,\\mathsf{m}$ springt das Elektron von $n = 3$ nach $n = 2$. Es gilt $h = 6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$, $m = 9{,}11 \\cdot 10^{-31}\\,\\mathsf{kg}$, $c = 3{,}00 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$ und $1\\,\\mathsf{eV} = 1{,}60 \\cdot 10^{-19}\\,\\mathsf{J}$." },
    { typ: "formel", tex: "\\begin{aligned} E_{1} &= \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} = 0{,}38\\,\\mathsf{eV} \\\\ \\Delta E &= (3^{2} - 2^{2}) \\cdot E_{1} = 1{,}9\\,\\mathsf{eV} = 3{,}0 \\cdot 10^{-19}\\,\\mathsf{J} \\\\ \\lambda &= \\frac{h \\cdot c}{\\Delta E} = 660\\,\\mathsf{nm} \\end{aligned}", text: "Für $L = 1{,}0\\,\\mathsf{nm}$: erst die kleinste Energie, dann der Unterschied der Niveaus, zuletzt die Wellenlänge" },
  ],
  fragen: [
    {
      frage: "Ein Elektron springt von n = 3 auf n = 2. Welche Energie hat das Photon?",
      optionen: ["die Differenz E₃ − E₂", "die Energie E₃ allein", "die Summe E₃ + E₂"],
      richtig: 0,
      erklaerung: "Das Elektron behält die Energie des unteren Niveaus. Nur der Unterschied wird als Licht abgegeben.",
    },
    {
      frage: "Rechne selbst: Der Topf ist 1,2 nm breit, das Elektron springt von n = 4 nach n = 3. Welche Wellenlänge hat das Photon?",
      optionen: ["etwa 680 nm", "etwa 4750 nm", "etwa 300 nm"],
      richtig: 0,
      erklaerung: "Berechne beide Energien einzeln und bilde dann den Unterschied. Jede Quantenzahl wird für sich quadriert, und die Energie des unteren Niveaus behält das Elektron.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 3

const L_ORANGE: KursLevel = {
  id: "topf-2-orange",
  titel: "Orangefarbenes Licht aus dem Topf",
  sim: "potenzialtopf",
  anknuepfung: "Jeder Sprung sendet ein Photon mit dem Unterschied der Energien aus. Kannst du die Farbe selbst bestimmen?",
  aufgabe: "Ein Elektron im Potenzialtopf springt vom Niveau 2 auf das Niveau 1 und sendet dabei ein Photon aus. Stelle die Breite des Topfes so ein, dass das Licht orange ist, also eine Wellenlänge von etwa $600\\,\\mathsf{nm}$ hat.",
  ablauf: {
    tun: [
      { titel: "Breite stellen", text: "Stelle die Breite so ein, dass das Photon beim Sprung von 2 nach 1 orange ist, also etwa $600\\,\\mathsf{nm}$ hat.", regler: ["L"], bild: "pt-topf" },
    ],
  },
  setup: { start: topfStart({ n: 2, zeig: 2 }), gesperrt: ["versuch", "von", "nach"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-topf"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "lambdaNm", mindest: 585, beschreibung: "Das Licht hat mindestens 585 nm (ist die Wellenlänge kleiner, mach den Topf breiter)" },
      { groesse: "minusLambdaNm", mindest: -615, beschreibung: "Das Licht hat höchstens 615 nm (ist die Wellenlänge größer, mach den Topf schmaler)" },
      { groesse: "emission", ist: true, beschreibung: "Das Elektron sendet ein Photon aus" },
    ],
  },
  tipps: [
    "Ein schmalerer Topf hat weiter auseinanderliegende Niveaus. Dann ist der Abstand zwischen Niveau 2 und 1 größer und das Photon hat mehr Energie.",
    "Mehr Energie bedeutet eine kleinere Wellenlänge. Bei $L = 1{,}0\\,\\mathsf{nm}$ liegt das Licht im Infrarot (etwa $1100\\,\\mathsf{nm}$), bei $L = 0{,}80\\,\\mathsf{nm}$ ist es rot (etwa $700\\,\\mathsf{nm}$): Du musst den Topf schmaler machen.",
    "Die Energie des Photons ist $E_{2} - E_{1} = \\frac{3 \\cdot h^{2}}{8 \\cdot m \\cdot L^{2}}$. Suche zwischen $0{,}6\\,\\mathsf{nm}$ und $0{,}9\\,\\mathsf{nm}$. Die Breite lässt sich zwischen $0{,}2\\,\\mathsf{nm}$ und $2{,}0\\,\\mathsf{nm}$ einstellen.",
  ],
  messplan: [{
    frage: "Rechne zuerst: Bei L = 0,80 nm hat das Licht etwa 700 nm. Welche Breite passt zu 600 nm?",
    optionen: ["etwa 0,74 nm", "etwa 0,69 nm", "etwa 0,86 nm"],
    richtig: 0,
    erklaerung: "Die Energien wachsen mit dem Kehrwert von L², die Wellenlänge des Photons also mit L². Sie ändert sich deshalb nicht im selben Verhältnis wie die Breite. Und kürzeres Licht braucht einen schmaleren Topf.",
  }],
  kriterien: "$E \\sim \\frac{1}{L^{2}}$ erfahren. Musterlösung $L \\approx 0{,}74\\,\\mathsf{nm}$.",
  musterloesung: { zustand: { L: breiteFuer(600e-9) } },
};

const E_FARBSTOFF: ErklaerLevel = {
  art: "erklaeren",
  id: "topf-e-farbstoff",
  titel: "Ein Farbstoffmolekül als Topf",
  anknuepfung: "Die Breite bestimmt die Farbe. Gibt es Moleküle, die wie ein solcher Topf sind?",
  lernziel: "Du beschreibst ein Farbstoffmolekül als Potenzialtopf und erklärst die Farbe der Lösung.",
  bloecke: [
    { typ: "text", text: "Manche Farbstoffe, die Cyanine, haben eine Kette aus Atomen zwischen zwei Stickstoffatomen, in der sich Einfach- und Doppelbindungen abwechseln. Einige Elektronen, die π-Elektronen, können sich über die ganze Kette bewegen." },
    { typ: "text", text: "Das Modell tut so, als wäre die Kette ein Topf. Jedes Niveau fasst höchstens zwei Elektronen, die Elektronen füllen die Niveaus von unten. Licht hebt ein Elektron vom höchsten besetzten Niveau $Z$ auf das nächste. Wie stark die Lösung schluckt, heißt Extinktion: 0 bedeutet gar nicht." },
    { typ: "bild", bild: "topf-farbstoff", unterschrift: "Jede Doppelbindung liefert zwei π-Elektronen, das freie Elektronenpaar eines Stickstoffatoms (zwei Punkte) zwei weitere: In der kürzesten Kette sind es $2 \\cdot 2 + 2 = 6$. Mach die Kette länger. Wie ändern sich Sprung, Wellenlänge und Farbe?" },
    { typ: "formel", tex: "\\Delta E = E_{Z+1} - E_{Z} = (2 \\cdot Z + 1) \\cdot \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\quad\\text{und}\\quad L = b \\cdot d", text: "Bei $2 \\cdot Z$ π-Elektronen sind $Z$ Niveaus voll. Es ist $(Z+1)^{2} - Z^{2} = 2 \\cdot Z + 1$. Die Kette ist $b = 2 \\cdot Z$ Bindungen der Länge $d$ lang (bis eine Bindung über jedes N-Atom hinaus)." },
    { typ: "formel", tex: "\\lambda = \\frac{h \\cdot c}{\\Delta E} = \\frac{8 \\cdot m \\cdot c \\cdot d^{2}}{h} \\cdot \\frac{b^{2}}{b + 1}", text: "Wellenlänge des geschluckten Lichts" },
    { typ: "merke", text: "Ein Farbstoff schluckt Licht, dessen Photonenenergie dem Sprung eines Elektrons vom höchsten besetzten Niveau auf das nächste entspricht. Je länger die Kette, desto größer ist die Wellenlänge. Die Lösung zeigt die Ergänzungsfarbe des geschluckten Lichts." },
  ],
  fragen: [
    {
      frage: "Die Kette wird länger. Was passiert mit dem geschluckten Licht?",
      optionen: ["Seine Wellenlänge wird größer.", "Seine Wellenlänge wird kleiner.", "Seine Wellenlänge bleibt gleich."],
      richtig: 0,
      erklaerung: "Ein breiterer Topf hat dichter liegende Niveaus. Der Sprung kostet weniger Energie, und weniger Energie heißt größere Wellenlänge.",
    },
    {
      frage: "Eine Kette hat 6 π-Elektronen. Zwischen welchen Niveaus springt ein Elektron, wenn die Lösung Licht schluckt?",
      optionen: ["von n = 3 auf n = 4", "von n = 1 auf n = 2", "von n = 6 auf n = 7"],
      richtig: 0,
      erklaerung: "Jedes Niveau fasst zwei Elektronen, gefüllt wird von unten. Der Sprung mit der kleinsten Energie beginnt beim höchsten besetzten Niveau.",
    },
  ],
};

const L_BINDUNG: KursLevel = {
  id: "topf-9-bindung",
  titel: "Selbst messen: Wie lang ist eine Bindung?",
  sim: "potenzialtopf",
  messauftrag: true,
  anknuepfung: "Ein Molekül ist viel zu klein zum Messen mit dem Lineal. Sein Licht verrät aber etwas über seine Länge.",
  lernziel: "Du bestimmst aus gemessenen Absorptionswellenlängen die Länge einer Bindung im Molekül.",
  aufgabe: "Vier Farbstoffe haben Ketten, die $b = 6$, $8$, $10$ und $12$ Bindungen lang sind. Suche am Fotometer für jeden die Wellenlänge mit der größten Extinktion, also die, bei der die Lösung am meisten Licht schluckt. Bestimme aus den vier Werten die Länge $d$ einer Bindung.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Suche für jeden der vier Farbstoffe die Wellenlänge mit der größten Extinktion. Drücke jedes Mal „Messwert übernehmen“.", regler: ["farbstoff", "lamP"], bild: "pt-foto" },
    ],
    auswerten: "Bestimme aus der Geraden die Länge $d$ einer Bindung in nm. Konstanten stehen unter „Mehr“ bei den Gerätedaten.",
  },
  setup: { start: { versuch: 2, farbstoff: 3, lamP: 500 }, gesperrt: ["versuch"], schema: false, werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["lam-b"], ergebnisVerbergen: true },
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["den Farbstoff und damit die Kette", "die Menge des Farbstoffs in der Lösung", "die Helligkeit der Lampe im Fotometer"],
      richtig: 0,
      erklaerung: "Du willst wissen, wie die Länge der Kette wirkt. Menge und Helligkeit ändern, wie viel Licht geschluckt wird, nicht bei welcher Wellenlänge.",
    },
    {
      frage: "Was liest du für jeden Farbstoff ab?",
      optionen: ["die Wellenlänge mit der größten Extinktion", "die Extinktion bei immer derselben Wellenlänge", "die Wellenlänge, bei der die Extinktion null ist"],
      richtig: 0,
      erklaerung: "Gesucht ist die Wellenlänge, deren Photonen zum Sprung passen. Dort schluckt die Lösung am meisten.",
    },
    {
      frage: "Was trägst du auf, damit im Topfmodell eine Ursprungsgerade entsteht?",
      optionen: ["die Wellenlänge gegen $\\frac{b^{2}}{b + 1}$", "die Extinktion gegen $\\frac{b^{2}}{b + 1}$", "die Wellenlänge gegen die Extinktion"],
      richtig: 0,
      erklaerung: "Die Extinktion ist nur das Werkzeug, um die richtige Stelle zu finden. Gefragt ist, wie die Wellenlänge von der Länge abhängt. Die Modellgleichung zeigt, wie sie mit $b$ wächst.",
    },
  ],
  anzeigen: ["pt-foto"],
  ziel: { typ: "ergebnis", groesse: "d", wert: bindungGemessen(), relTol: 0.04, einheit: "m", anzeige: { einheit: "nm", faktor: 1e9 }, auswertung: "lam-b", mindest: 4 },
  tipps: [
    "Dreh die Wellenlänge erst in großen Schritten durch. Wo die Extinktion steigt, gehst du in kleinen Schritten weiter. Die Bande ist breit: Vergleiche beide Flanken.",
    "Die Auswertung zeigt die Steigung der Ursprungsgeraden in $\\mathsf{nm}$. Im Topfmodell ist sie $\\frac{8 \\cdot m \\cdot c \\cdot d^{2}}{h}$.",
    "Löse nach $d$ auf: $d = \\sqrt{\\frac{\\text{Steigung} \\cdot h}{8 \\cdot m \\cdot c}}$. Die Steigung muss in Metern stehen, zum Beispiel $40\\,\\mathsf{nm} = 4 \\cdot 10^{-8}\\,\\mathsf{m}$.",
  ],
  fragen: { nachher: "Röntgenmessungen ergeben etwa $d = 0{,}139\\,\\mathsf{nm}$. Damit sagt das Modell größere Wellenlängen voraus, als du gemessen hast. Um wie viel Prozent liegt dein $d$ daneben, und woran kann das liegen?" },
  verstaendnis: {
    frage: "Die Bande ist breit und die Anzeige schwankt leicht. Wie findest du das Maximum genauer?",
    optionen: ["Links und rechts Stellen mit gleicher Extinktion suchen und die Mitte nehmen.", "Die Lösung stärker verdünnen, damit die ganze Kurve flacher wird.", "Nur eine Stelle ablesen und sie mit sehr vielen Nachkommastellen angeben."],
    richtig: 0,
    erklaerung: "An den steilen Flanken ändert sich die Extinktion stark, dort liest du die Wellenlänge scharf ab. Eine flachere Kurve macht das Maximum noch unschärfer, und mehr Stellen machen eine Messung nicht genauer.",
  },
  kriterien: "Die Steigung ergibt $d \\approx 0{,}131\\,\\mathsf{nm}$ (Vergleichswert $0{,}139\\,\\mathsf{nm}$, etwa 6 % mehr): Das Modell liefert die richtige Größenordnung und den Trend, keinen genauen Wert. Endgruppen und der Aufbau der Kette fehlen im Modell.",
  musterloesung: { messreihe: FARBSTOFFE.map((z) => ({ versuch: 2, farbstoff: z, lamP: LITERATUR_CYANIN[z]! })) },
};

const L_H: KursLevel = {
  id: "topf-6-h",
  titel: "h aus den Übergängen im Topf bestimmen",
  sim: "potenzialtopf",
  zusatz: true,
  anknuepfung: "Aus der Wellenlänge kam eine Länge. Umgekehrt steckt in den Übergängen auch $h$. Die Werte hier rechnet das Modell, du übst die Auswertung.",
  aufgabe: "Miss die Wellenlänge des Photons beim Übergang von Niveau 2 nach Niveau 1 bei mindestens fünf verschiedenen Breiten des Topfes und übernimm die Werte in die Tabelle. Die Auswertung trägt $\\lambda$ gegen $\\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}$ auf. Bestimme daraus das plancksche Wirkungsquantum $h$ mit der Elektronenmasse $m = 9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Stelle mindestens fünf verschiedene Breiten ein. Drücke jedes Mal „Messwert übernehmen“ für den Sprung von 2 nach 1.", regler: ["L"], bild: "pt-topf" },
    ],
    auswerten: "Bestimme aus der Geraden $h$ in $\\mathsf{J \\cdot s}$. Die Elektronenmasse ist $m = 9{,}109 \\cdot 10^{-31}\\,\\mathsf{kg}$.",
  },
  setup: { start: topfStart({ L: 0.5e-9, n: 2, zeig: 2 }), gesperrt: ["versuch", "von", "nach"], schema: false, werkzeuge: ["niveaus", "uebergang", "tabelle", "auswertung", "geraetedaten"], auswertungen: ["lam-L2"], ergebnisVerbergen: true },
  anzeigen: ["pt-topf"],
  ziel: { typ: "ergebnis", groesse: "h", wert: H_PLANCK, relTol: 0.03, einheit: "J·s", auswertung: "lam-L2", mindest: 5 },
  tipps: [
    "Stelle die Breite $L$ jedes Mal anders ein, zum Beispiel $0{,}4$, $0{,}6$, $0{,}8$, $1{,}0$ und $1{,}2\\,\\mathsf{nm}$, und übernimm den Messwert.",
    "Aus $\\lambda = \\frac{8 \\cdot m \\cdot c}{h} \\cdot \\frac{L^{2}}{n_{\\mathrm{i}}^{2} - n_{\\mathrm{f}}^{2}}$ folgt: Die Steigung der Ursprungsgeraden ist $\\frac{8 \\cdot m \\cdot c}{h}$.",
    "Die Auswertung gibt die Steigung in $\\mathsf{\\frac{1}{nm}}$ an. Rechne in $\\mathsf{\\frac{1}{m}}$ um und löse nach $h$ auf: $h = \\frac{8 \\cdot m \\cdot c}{\\text{Steigung}}$.",
  ],
  fragen: { vorher: "Wie hängt die Wellenlänge des Photons von der Breite des Topfes ab: linear, quadratisch oder umgekehrt?" },
  kriterien: "Ergebnis innerhalb von 3 % vom Literaturwert $6{,}63 \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$.",
  musterloesung: { messreihe: [0.4, 0.6, 0.8, 1.0, 1.2].map((l) => ({ versuch: 0, L: l * 1e-9, von: 2, nach: 1 })) },
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 4

const L_NACHWEIS: KursLevel = {
  id: "topf-7-nachweis",
  titel: "Wo findest du das Elektron?",
  sim: "potenzialtopf",
  anknuepfung: "Die Welle hat Energien. Aber wo im Topf ist das Elektron dabei eigentlich?",
  lernziel: "Du deutest das Quadrat der Welle als Nachweiswahrscheinlichkeit.",
  aufgabe: "Das Elektron ist im Zustand $n = 2$. Ein Detektor weist es an einem Ort nach, danach wird derselbe Zustand neu hergestellt. Sage vorher, wo die Nachweise liegen. Sammle dann mindestens 200.",
  ablauf: {
    vermuten: "Das Elektron ist im Zustand $n = 2$. Ein Detektor weist es an einem Ort nach. Danach wird derselbe Zustand neu hergestellt.",
    tun: [
      { titel: "Nachweisen", text: "Drücke „+20“ oder „+200“, bis du mindestens 200 Elektronen nachgewiesen hast.", regler: [], bild: "pt-nachweis" },
    ],
  },
  setup: { start: topfStart({ n: 2, zeig: 0, nachweis: 1 }), gesperrt: ["versuch", "L", "n"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-nachweis"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wo landen bei vielen Nachweisen die meisten Punkte?",
      optionen: ["in der Mitte des Topfes", "bei einem und drei Vierteln der Breite", "überall ungefähr gleich oft"],
      richtig: 1,
    },
    begruendung: {
      frage: "Wie passt das zur Welle?",
      optionen: [
        "Nachweise sind dort häufig, wo die Welle weit ausschlägt, nach oben wie nach unten.",
        "Das Elektron pendelt hin und her und wird deshalb in der Mitte am häufigsten gesehen.",
        "Die Welle ist im Mittel null, deshalb ist jeder Ort im Topf gleich wahrscheinlich.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Ein hin und her laufendes Teilchen käme auch durch die Mitte. Vergleiche das mit deinem Histogramm.", "Im Mittel null zu sein heißt nicht, überall gleich zu sein. Vergleiche Orte mit großem und ohne Ausschlag."],
      erklaerung: "Am Histogramm: Die meisten Nachweise liegen bei einem und drei Vierteln, in der Mitte fast keine. Die Häufigkeit folgt dem Quadrat der Welle. Ein Knoten ist eine Stelle ohne Nachweise, auch wenn er in der Mitte liegt.",
    },
    versuch: [{ groesse: "treffer", mindest: 200, beschreibung: "Du hast mindestens 200 Nachweise gesammelt" }],
  },
  tipps: [
    "Schau dir an, wo die Welle weit ausschlägt und wo sie null ist.",
    "Die Nachweiswahrscheinlichkeit richtet sich nach dem Quadrat der Welle. Ein Ausschlag nach unten zählt dabei genauso wie einer nach oben.",
    "Die Welle des Zustands 2 schlägt bei $\\frac{L}{4}$ und $\\frac{3 \\cdot L}{4}$ am weitesten aus und ist in der Mitte null.",
  ],
  fragen: { nachher: "Kannst du nach dem ersten Nachweis sagen, wo der zweite erscheinen wird?" },
  verstaendnis: {
    frage: "Was lässt sich für einen einzelnen Nachweis vorhersagen?",
    optionen: ["nur die Wahrscheinlichkeit, mit der er wo auftritt", "genau der Ort, wenn man die Welle kennt", "gar nichts, auch keine Wahrscheinlichkeit"],
    richtig: 0,
    erklaerung: "Die Welle, die Wellenfunktion $\\psi$, legt Wahrscheinlichkeiten fest, nicht den Ort: $|\\psi|^{2}$ gibt an, wie oft man wo nachweist. Erst viele Nachweise zeigen das Muster.",
  },
  kriterien: "Fehlvorstellung „das Elektron läuft zwischen den Wänden hin und her“: Dann läge in der Mitte keine Lücke.",
  musterloesung: { zustand: { treffer: 300 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_ORBITAL: KursLevel = {
  id: "topf-8-orbitale",
  titel: "Wolken um den Kern: 1s, 2s, 2p",
  sim: "potenzialtopf",
  anknuepfung: "Im Topf gibt es Stellen ohne Nachweise. Im Atom sind die Elektronenwellen dreidimensional. Was passiert dort?",
  lernziel: "Du beschreibst die Orbitale des Wasserstoffatoms bis n = 2 als Bereiche hoher Nachweiswahrscheinlichkeit.",
  aufgabe: "Im Wasserstoffatom gibt es zu $n = 2$ die Zustände 2s und 2p. Sage vorher, wie die 2s-Wolke aussieht. Stelle dann 2s ein, sammle mindestens 1000 Nachweise und sieh dir auch den Schnitt durch den Kern an.",
  ablauf: {
    vermuten: "Im Wasserstoffatom sind die Elektronenwellen dreidimensional. Zu $n = 2$ gibt es die Zustände 2s und 2p.",
    tun: [
      { titel: "Nachweisen", text: "Wähle den Zustand „2s“. Drücke „+1000“, bis du mindestens 1000 Nachweise hast.", regler: ["orbital"], bild: "pt-orbital" },
      { titel: "Schnitt ansehen", text: "Stelle „Schnitt durch den Kern“ ein. Sieh dir auch den Reiter „Abstand vom Kern“ an.", regler: ["schnitt"], bild: "pt-orbital" },
    ],
  },
  setup: { start: { versuch: 3, orbital: 0, schnitt: 0, treffer: 0 }, gesperrt: ["versuch"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-orbital", "pt-radial"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Der Topf hat im Zustand n = 2 eine Stelle ohne Nachweise. Was erwartest du beim 2s-Zustand?",
      optionen: ["Eine Kugelfläche, auf der nie ein Elektron erscheint.", "Eine größere Wolke, die überall gleich dicht besetzt ist.", "Eine Kreisbahn mit doppelt so großem Radius wie 1s."],
      richtig: 0,
    },
    begruendung: {
      frage: "Was zeigt dein Bild?",
      optionen: [
        "Die Nachweise bilden zwei Schalen mit einer fast leeren Kugelfläche dazwischen.",
        "Die Nachweise sind nur weiter verteilt als bei 1s, sonst gleich geformt.",
        "Die Nachweise liegen alle auf einer Linie um den Kern, wie auf einer Bahn.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Sieh dir den Schnitt durch den Kern an: Ist die Wolke innen so gleichmäßig wie bei 1s?", "Die Punkte füllen einen räumlichen Bereich. Drehe die Wolke und prüfe, ob sie auf einer Linie liegen."],
      erklaerung: "Im Schnitt: zwei Schalen, dazwischen eine fast leere Kugelfläche, im Diagramm eine Lücke bei 2 Bohr-Radien. Das Elektron kreist nicht: Du siehst Nachweise, verteilt in einem räumlichen Bereich.",
    },
    versuch: [
      { groesse: "orbital", wert: 1, tol: 0, beschreibung: "Du hast den Zustand 2s eingestellt" },
      { groesse: "treffer", mindest: 1000, beschreibung: "Du hast mindestens 1000 Nachweise gesammelt" },
    ],
  },
  tipps: [
    "Nimm die Ansicht „Schnitt durch den Kern“. Dann siehst du in das Innere der Wolke.",
    "Schau auch auf das Diagramm „Nachweise je Abstand vom Kern“. Gibt es einen Abstand, an dem fast nichts gemessen wird?",
    "Vergleiche 1s, 2s und 2p: Wie weit reichen sie, und wo sind sie leer?",
  ],
  fragen: { nachher: "Worin unterscheidet sich die 2p-Wolke von der 2s-Wolke?" },
  verstaendnis: {
    frage: "Was ist ein Orbital?",
    optionen: ["ein Bereich, in dem man das Elektron oft nachweist", "die Bahn, auf der das Elektron um den Kern kreist", "die Grenze, die das Elektron nie überschreiten kann"],
    richtig: 0,
    erklaerung: "Ein Elektron hat keine Bahn. Auch außerhalb des gezeichneten Bereichs ist ein Nachweis möglich, nur selten.",
  },
  kriterien: "Fehlvorstellung „Elektronen kreisen wie Planeten“. Die 2p-Wolke hat eine Knotenebene, 2s eine Knotenkugel.",
  musterloesung: { zustand: { orbital: 1, treffer: 1400 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_ATOM: ErklaerLevel = {
  art: "erklaeren",
  id: "topf-e-atom",
  titel: "Vom Topf zum Atom",
  anknuepfung: "Die Wolken gehören zu festen Energien. Wie gut passt das Topfmodell zum Atom?",
  lernziel: "Du erklärst die Quantisierung im Atom und nennst Grenzen des Topfmodells.",
  bloecke: [
    { typ: "text", text: "Im Atom hält der Kern das Elektron durch seine Anziehung fest. Auch hier ist die Welle eingesperrt, und nur bestimmte Wellen passen. Deshalb gibt es nur bestimmte Energien." },
    { typ: "bild", bild: "topf-atom", unterschrift: "Vergleiche die Niveaus. Die Wand im Atom ist anders geformt: Je höher die Energie, desto breiter der Raum. Deshalb rücken die Niveaus dort nach oben zusammen, im Topf auseinander. Außerdem hat das Atom drei Raumrichtungen." },
    { typ: "formel", tex: "\\begin{aligned} E_{n} &= -\\frac{13{,}6\\,\\mathsf{eV}}{n^{2}} \\\\ \\Delta E &= 13{,}6\\,\\mathsf{eV} \\cdot \\left(\\frac{1}{2^{2}} - \\frac{1}{3^{2}}\\right) = 1{,}89\\,\\mathsf{eV} \\\\ \\lambda &= \\frac{h \\cdot c}{\\Delta E} \\approx 656\\,\\mathsf{nm} \\end{aligned}", text: "Energie im Wasserstoffatom, null bedeutet gerade frei. Der Sprung von $n = 3$ nach $n = 2$ ergibt die rote Linie vom Anfang." },
    { typ: "formel", tex: "E_{1} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\approx 9\\,\\mathsf{eV}", text: "Die Größenordnung kannst du schätzen: Nimm einen Topf so breit wie ein Atom, $L = 0{,}2\\,\\mathsf{nm}$. Zum Vergleich: Ein Elektron aus dem Wasserstoffatom zu lösen, kostet $13{,}6\\,\\mathsf{eV}$." },
    { typ: "merke", text: "Ein eingesperrtes Elektron hat nur bestimmte Energien, weil nur bestimmte stehende Wellen möglich sind. Das Topfmodell erklärt das Prinzip und die Größenordnung, nicht die genauen Werte eines Atoms." },
    { typ: "merke", text: "Die Welle heißt Wellenfunktion $\\psi$, und $|\\psi|^{2}$ gibt an, wie wahrscheinlich ein Nachweis an einem Ort ist. Ein Orbital ist ein Bereich, in dem man das Elektron oft nachweist. 2s hat eine Kugelfläche ohne Nachweise, 2p eine Ebene. 2p gibt es dreimal, jeweils mit der Knotenebene quer zu einer anderen der drei Raumrichtungen." },
  ],
  fragen: [
    {
      frage: "Warum sagt der Potenzialtopf die Wellenlängen der Wasserstofflinien nicht richtig voraus?",
      optionen: ["Die Anziehung des Kerns bildet keine senkrechten, unendlich hohen Wände.", "Die Elektronen im Atom sind keine Wellen mehr, sondern kleine Kugeln.", "Im Wasserstoff gibt es nur ein Elektron, der Topf braucht aber viele."],
      richtig: 0,
      erklaerung: "Die Welle bleibt der Gedanke. Nur die Form des Raums, in dem sie eingesperrt ist, ist beim Atom eine andere.",
    },
    {
      frage: "Rechne selbst: Im Wasserstoffatom springt das Elektron von n = 4 nach n = 2. Welche Wellenlänge hat das Photon?",
      optionen: ["etwa 490 nm", "etwa 1460 nm", "etwa 360 nm"],
      richtig: 0,
      erklaerung: "Berechne die Energien beider Niveaus und bilde den Unterschied. Die Energie eines einzelnen Niveaus trägt das Photon nicht.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kapitel 5 (eA)

const L_UNBESTIMMT: KursLevel = {
  id: "topf-10-unbestimmt",
  titel: "Enger Raum, streuender Impuls",
  sim: "potenzialtopf",
  anknuepfung: "Die niedrigste Energie im Topf ist nie null. Das Elektron kann also nicht einfach ruhen. Warum?",
  lernziel: "Du erläuterst die Unbestimmtheit von Ort und Impuls am Potenzialtopf.",
  aufgabe: "Das Elektron ist im Zustand $n = 1$. $\\Delta x$ und $\\Delta p$ geben an, wie weit Ort und Impuls bei vielen Messungen streuen. Halbiere die Breite auf $0{,}40\\,\\mathsf{nm}$. Sage vorher, was mit $\\Delta p$ passiert.",
  ablauf: {
    vermuten: "Elektron im Zustand $n = 1$. $\\Delta x$ und $\\Delta p$ geben an, wie weit Ort und Impuls streuen. Die Breite wird von $0{,}80\\,\\mathsf{nm}$ auf $0{,}40\\,\\mathsf{nm}$ halbiert.",
    tun: [
      { titel: "Topf verengen", text: "Stelle die Breite auf $0{,}40\\,\\mathsf{nm}$ und vergleiche, wie sich $\\Delta x$ und $\\Delta p$ ändern.", regler: ["L"], bild: "pt-unbest" },
    ],
  },
  setup: { start: topfStart({ zeig: 1, unbest: 1 }), gesperrt: ["versuch", "n"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-unbest"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Der Topf wird halb so breit. Was passiert mit der Unbestimmtheit Δp des Impulses?",
      optionen: ["Sie wird halb so groß.", "Sie bleibt gleich groß.", "Sie wird doppelt so groß."],
      richtig: 2,
    },
    begruendung: {
      frage: "Warum ändert sich Δp so?",
      optionen: [
        "Halb so lange Welle: doppelter Impuls, nach links wie nach rechts.",
        "Doppelt so viele Stöße an den Wänden: Jeder stört den Impuls.",
        "Engerer Topf, gröberes Messen: Das Gerät stört doppelt so stark.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Das Modell kennt keine einzelnen Stöße, die stören. Überlege, was zur Welle selbst gehört.", "Hier stört kein Gerät: Die Streuung steckt schon in der Welle. Überlege, was der engere Topf mit ihr macht."],
      erklaerung: "Am Bild: $\\Delta x$ halbiert sich, $\\Delta p$ verdoppelt sich, das Produkt bleibt gleich. Die Welle ist halb so lang, der Betrag des Impulses $p = \\frac{h}{\\lambda_{\\mathrm{e}}}$ also doppelt so groß. Seine Richtung ist offen, nach links oder rechts: Deshalb streuen die Messwerte doppelt so weit. Stöße oder Geräte braucht es dafür nicht.",
    },
    versuch: [{ groesse: "L", wert: 0.4, tol: 0.005, beschreibung: "Der Topf ist 0,40 nm breit" }],
  },
  tipps: [
    "Vergleiche die beiden Balken vor und nach dem Verändern der Breite.",
    "Im Zustand 1 ist $\\Delta p = \\frac{h}{2 \\cdot L}$. Was passiert, wenn $L$ halb so groß wird?",
    "Vergleiche das Produkt $\\Delta x \\cdot \\Delta p$ unter dem Bild für beide Breiten. Was fällt dir auf?",
  ],
  fragen: { nachher: "Warum kann das Elektron im Topf nicht die Energie null haben?" },
  verstaendnis: {
    frage: "Warum ist die Energie null im Topf nicht möglich?",
    optionen: ["Der Impuls wäre dann genau null und der Ort völlig unbestimmt.", "Die Wände würden das Elektron dann gar nicht mehr festhalten.", "Ein Elektron mit null Energie würde sofort zu einem Photon."],
    richtig: 0,
    erklaerung: "Mit Energie null wäre auch $\\Delta p$ null. Dann müsste $\\Delta x$ unendlich groß sein, aber der Ort liegt im Topf.",
  },
  kriterien: "Fehlvorstellung „die Unbestimmtheit ist ein Messfehler“.",
  musterloesung: { zustand: { L: 0.4e-9 }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const E_HERLEITUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "topf-e-herleitung",
  titel: "Die Energie herleiten",
  anknuepfung: "Du kennst die Gleichung und die Unbestimmtheit. Jetzt leitest du die Gleichung Schritt für Schritt her.",
  lernziel: "Du leitest die Gleichung für die Gesamtenergie im Potenzialtopf her und nennst die Heisenbergsche Unbestimmtheitsrelation.",
  bloecke: [
    { typ: "bild", bild: "topf-herleitung", unterschrift: "Geh die Schritte einzeln durch und sag vor jedem, was als Nächstes kommt." },
    { typ: "formel", tex: "E_{n} = \\frac{p_{n}^{2}}{2 \\cdot m} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}", text: "Die Herleitung in einer Zeile. Im Topf ist die Lageenergie null." },
    { typ: "text", text: "Die Gleichung gilt nur für unendlich hohe Wände. Bei endlich hohen Wänden dringt die Welle etwas ein, und die Niveaus liegen tiefer." },
    { typ: "formel", tex: "\\Delta x \\cdot \\Delta p \\geq \\frac{h}{4 \\cdot \\pi}", text: "Heisenbergsche Unbestimmtheitsrelation für Ort und Impuls" },
    { typ: "merke", text: "Aus $L = n \\cdot \\frac{\\lambda_{\\mathrm{e}}}{2}$ und $p = \\frac{h}{\\lambda_{\\mathrm{e}}}$ folgt $E_{n} = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot n^{2}$. Ort und Impuls lassen sich nicht beide beliebig scharf festlegen: $\\Delta x \\cdot \\Delta p \\geq \\frac{h}{4 \\cdot \\pi}$. Darum ist die kleinste Energie im Topf größer als null." },
  ],
  fragen: [
    {
      frage: "Welcher Gedanke legt in der Herleitung fest, dass nur bestimmte Energien vorkommen?",
      optionen: ["Nur ganze halbe Wellenlängen passen in den Topf.", "Die Bewegungsenergie ist der Impuls zum Quadrat durch 2m.", "Die Wellenlänge ist Wirkungsquantum durch Impuls."],
      richtig: 0,
      erklaerung: "Die anderen beiden Beziehungen gelten auch für freie Elektronen mit beliebigen Energien. Erst die Wände sortieren aus.",
    },
  ],
};

const L_WUERFEL: KursLevel = {
  id: "topf-11-wuerfel",
  titel: "Der Würfel: gleiche Energie, verschiedene Wellen",
  sim: "potenzialtopf",
  anknuepfung: "Ein Atom hat drei Richtungen. Was ändert sich, wenn der Topf ein Würfel ist?",
  lernziel: "Du findest Zustände gleicher Energie im dreidimensionalen Topf und vergleichst sie mit den p-Orbitalen.",
  aufgabe: "Im Würfel gehört zu jeder Richtung eine Quantenzahl. Der Zustand (211) ist eingestellt. Sage vorher, wie viele Zustände diese Energie haben. Stelle dann (112) ein und sammle mindestens 200 Nachweise.",
  ablauf: {
    vermuten: "Im Würfel gehört zu jeder Richtung eine Quantenzahl. Der Zustand (211) ist eingestellt.",
    tun: [
      { titel: "Zustand (112)", text: "Stelle den Zustand (112) ein, also $n_{x} = 1$, $n_{y} = 1$ und $n_{z} = 2$.", regler: ["nx", "ny", "nz"], bild: "pt-wuerfel" },
      { titel: "Nachweisen", text: "Drücke „+200“, um mindestens 200 Elektronen nachzuweisen.", regler: [], bild: "pt-wuerfel" },
    ],
  },
  setup: { start: { versuch: 4, L: 0.8e-9, nx: 2, ny: 1, nz: 1, treffer: 0 }, gesperrt: ["versuch", "L"], schema: false, werkzeuge: [] },
  anzeigen: ["pt-wuerfel", "pt-stufen"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie viele Zustände haben dieselbe Energie wie (211)?",
      optionen: ["nur dieser eine Zustand", "drei Zustände", "sechs Zustände"],
      richtig: 1,
    },
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Die 2 kann in x, y oder z stehen: Die Summe der Quadrate bleibt dieselbe.",
        "Jede Richtung kann nach vorn und hinten laufen: Das ergibt zweimal drei.",
        "Die Energie hängt von allen Zahlen ab, deshalb hat jeder Zustand eine andere.",
      ],
      richtig: 0,
      rueckmeldungen: [null, "Eine stehende Welle hat keine Laufrichtung. Zähle, welche Zahlentripel dieselbe Energie ergeben.", "In die Energie gehen die drei Zahlen nur als Summe der Quadrate ein. Prüfe, ob verschiedene Tripel dieselbe Summe haben."],
      erklaerung: "Es sind drei: (211), (121) und (112). Die Energie wird aus den Quadraten der drei Quantenzahlen zusammengerechnet. Eine stehende Welle hat keine Laufrichtung.",
    },
    versuch: [
      { groesse: "wuerfelZustand", ist: "112", beschreibung: "Du hast den Zustand (112) eingestellt" },
      { groesse: "treffer", mindest: 200, beschreibung: "Du hast mindestens 200 Nachweise gesammelt" },
    ],
  },
  tipps: [
    "Im Bild der Energien stehen neben jedem Niveau die Zustände.",
    "Die Energie ist proportional zu $n_{x}^{2} + n_{y}^{2} + n_{z}^{2}$. Welche anderen Zahlentripel haben die Summe 6?",
    "Dreh die Wolke: Wie sieht der Zustand (112) im Vergleich zu (211) aus?",
  ],
  fragen: { nachher: "Welche Gemeinsamkeiten siehst du mit dem 2p-Orbital des Wasserstoffatoms?" },
  verstaendnis: {
    frage: "Was haben die drei Zustände (211), (121), (112) mit den drei 2p-Orbitalen gemeinsam?",
    optionen: ["gleiche Energie und je eine Knotenebene in verschiedener Richtung", "gleiche Energie und je eine kugelförmige Knotenfläche in der Mitte", "verschiedene Energien, aber immer dieselbe Knotenebene"],
    richtig: 0,
    erklaerung: "Die Form der Wolke dreht sich mit der Richtung, die Energie nicht. Kugelförmige Knotenflächen gehören zu s-Zuständen.",
  },
  musterloesung: { zustand: { nx: 1, ny: 1, nz: 2, treffer: 300 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_PAULI: ErklaerLevel = {
  art: "erklaeren",
  id: "topf-e-pauli",
  titel: "Pauliprinzip: Wie viele Elektronen passen hinein?",
  anknuepfung: "Im Würfel gibt es mehrere Wellen mit gleicher Energie. Wie viele Elektronen können sie aufnehmen?",
  lernziel: "Du nennst das Pauliprinzip und bestimmst die größte Zahl der Elektronen in den zwei niedrigsten Energien des Würfels.",
  bloecke: [
    { typ: "text", text: "Elektronen haben eine zusätzliche Eigenschaft, den Spin. Er kann zwei Werte annehmen, oft als Pfeil nach oben und nach unten gezeichnet." },
    { typ: "merke", text: "Pauliprinzip: In jedem Zustand mit festen Quantenzahlen haben höchstens zwei Elektronen Platz, und diese unterscheiden sich im Spin." },
    { typ: "bild", bild: "topf-pauli", unterschrift: "Gib Elektronen dazu und schau, wohin sie gehen." },
    { typ: "text", text: "Die niedrigste Energie im Würfel hat einen Zustand, die nächste drei. Zum Vergleich: Im Wasserstoffatom gehören zu $n = 1$ ein Zustand (1s) und zu $n = 2$ vier Zustände (2s und dreimal 2p)." },
    { typ: "merke", text: "Die zwei niedrigsten Energien im Würfel fassen zusammen höchstens $2 + 6 = 8$ Elektronen. Im Atom bestimmt dieses Auffüllen den Aufbau der Elektronenhülle." },
  ],
  fragen: [
    {
      frage: "Wie viele Elektronen passen höchstens in die zweite Energie des Würfels mit (211), (121) und (112)?",
      optionen: ["sechs Elektronen", "drei Elektronen", "zwei Elektronen"],
      richtig: 0,
      erklaerung: "Drei Zustände fassen je zwei Elektronen. Zwei Elektronen je Energie wäre nur richtig, wenn zur Energie ein einziger Zustand gehörte.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------- Kurs

export const TOPF_LEVEL: KursLevel[] = [L_ORANGE, L_H, L_KNOTEN, L_ENERGIE_N, L_ENERGIE_L, L_BINDUNG, L_NACHWEIS, L_ORBITAL, L_UNBESTIMMT, L_WUERFEL];

const kapitel: KursKapitel[] = [
  {
    id: "topf-welle",
    titel: "Wellen in einem engen Raum",
    lernziel: "Du erklärst, warum in einem Topf nur bestimmte Elektronenwellen möglich sind.",
    frage: "Welche Wellen passen in einen engen Raum?",
    fazit: "Nur Wellen mit ganzen halben Wellenlängen passen in den Topf. Offen ist, welche Energie zu jeder Welle gehört.",
    level: [E_WELLEN, L_KNOTEN],
  },
  {
    id: "topf-energie",
    titel: "Energien und Niveaus",
    lernziel: "Du berechnest die Energien im Potenzialtopf und ihre Abhängigkeit von n und L.",
    frage: "Welche Energie gehört zu welcher Welle?",
    fazit: "Die Energie wächst mit $n^{2}$. Sie ist umgekehrt proportional zum Quadrat der Breite: halbe Breite, vierfache Energie. Ob man diese Energien sehen kann, ist noch offen.",
    level: [L_ENERGIE_N, L_ENERGIE_L, E_ENERGIE],
  },
  {
    id: "topf-licht",
    titel: "Energien im Licht",
    lernziel: "Du ordnest Übergängen die Wellenlänge des Lichts zu und misst an einem Farbstoffmolekül.",
    frage: "Wie verrät Licht die Energien?",
    fazit: "Licht kommt in genau den Portionen, die zwischen zwei Niveaus liegen. Offen ist, wo das Elektron dabei ist und wie gut der Topf zum Atom passt.",
    level: [L_ORANGE, E_FARBSTOFF, L_BINDUNG, L_H],
  },
  {
    id: "topf-atom",
    titel: "Nachweise und Orbitale",
    lernziel: "Du deutest Nachweise als Wahrscheinlichkeiten und beschreibst die Orbitale bis n = 2.",
    frage: "Wo ist das Elektron, und passt der Topf zum Atom?",
    fazit: "Die Welle sagt, wie wahrscheinlich ein Nachweis ist, und das Prinzip der eingesperrten Welle gilt auch im Atom. Der Topf ist dafür nur ein vereinfachtes Modell.",
    level: [L_NACHWEIS, L_ORBITAL, E_ATOM],
  },
  {
    id: "topf-ea",
    titel: "Unbestimmtheit, Würfel und Pauliprinzip",
    lernziel: "Du leitest die Energie her, erläuterst die Unbestimmtheit und füllst Niveaus mit Elektronen.",
    frage: "Was ändert sich, wenn man genauer hinschaut und drei Richtungen nimmt?",
    fazit: "Die eingesperrte Welle erklärt auch die niedrigste Energie, gleiche Energien im Würfel und das Auffüllen mit Elektronen.",
    niveau: "eA",
    level: [L_UNBESTIMMT, E_HERLEITUNG, L_WUERFEL, E_PAULI],
  },
];

export const KURS: KursDef = {
  beschreibung: "Stehende Elektronenwellen, Energieniveaus, Farbstoffe und die Orbitale des Wasserstoffatoms.",
  leitfrage: "Warum haben Elektronen im Atom nur bestimmte Energien?",
  antwort: "Ein Elektron ist in einem Atom eingesperrt und verhält sich wie eine stehende Welle: Nur Wellen, die hineinpassen, sind möglich. Zu jeder dieser Wellen gehört eine bestimmte Energie, deshalb gibt es nur diese Energien. Wechselt das Elektron zwischen ihnen, entsteht oder verschwindet ein Photon mit genau dem Unterschied, und das sehen wir als Linien und Farben.",
  kapitel,
};
