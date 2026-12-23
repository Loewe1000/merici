/** Treibgut: der Ausbaubaum. Jeder Ausbau bringt genau eine neue Idee aus dem Programmieren und ein neues Stück Welt. */
import type { Gut, Lager, RoboterId } from "./welt.ts";

export type Ast = "fluss" | "werkstatt" | "kanal" | "schiff" | "komfort";
export interface Ausbau {
  id: string;
  name: string;
  ast: Ast;
  /** Lage im Baum: Spalte und Reihe */
  ort: [number, number];
  von: readonly string[];
  preis: Partial<Lager>;
  /** Meisterprüfung (nur Schiffe): so viel müssen die laufenden Programme in 100 Takten im Testbecken schaffen */
  pruefung?: Partial<Lager>;
  /** Ein Satz: Was ist neu? */
  kurz: string;
  /** Die Idee aus dem Programmieren */
  idee: string;
  /** Neue Bausteine: Befehle und Sensoren der Welt, Sprachbausteine */
  bausteine: readonly string[];
  roboter?: RoboterId;
  /** Kleines Beispiel in Python (die Blöcke werden daraus gebaut) und für welchen Roboter */
  beispiel?: string;
}

/** Was von Anfang an da ist */
export const START_BAUSTEINE = ["grasp", "holdStill"] as const;

/**
 * Bis zur Jolle eine einzige Reihe, je Ausbau ein neuer Baustein: erst Anweisungen, dann die drei Schleifen, dann Fragen und
 * Entscheidungen, dann Variablen und eigene Befehle. Gelernt wird in der Übungsbucht (auftraege.ts); wer alle Aufträge eines
 * Ausbaus geschafft hat, bekommt den nächsten. Erst nach der Jolle fließt der freie Fluss, und die Ausbauten kosten Material.
 */
export const BAUM: readonly Ausbau[] = [
  {
    id: "schienen", name: "Schienen", ast: "fluss", ort: [1, 1], von: [], preis: {},
    kurz: "Dein Greifer kann jetzt fahren: eine Bahn hoch oder eine Bahn runter. Jede Fahrt dauert einen Takt.",
    idee: "Den Weg vorher planen", bausteine: ["moveUp", "moveDown"],
    beispiel: "hoch()\ngreife()\nrunter()\n",
  },
  {
    id: "kescher", name: "Kescher", ast: "fluss", ort: [2, 1], von: ["schienen"], preis: {},
    kurz: "Im Fluss treiben jetzt auch Flaschen. Die Zange zerdrückt sie, der Kescher fängt sie heil. Holz verheddert sich dafür im Netz.",
    idee: "Für jedes Ding das richtige Werkzeug", bausteine: ["scoop"],
    beispiel: "fische()\n",
  },
  {
    id: "schleife", name: "Wiederholer", ast: "fluss", ort: [3, 1], von: ["kescher"], preis: {},
    kurz: "Der Steuerkasten hat nur wenige Steckplätze. Mit „wiederhole“ macht ein Block die Arbeit von vielen.",
    idee: "Schleife mit fester Anzahl", bausteine: ["repeat"],
    beispiel: "for _ in range(3):\n    warte(1)\n    greife()\n",
  },
  {
    id: "zaehler", name: "Zählschleife", ast: "fluss", ort: [4, 1], von: ["schleife"], preis: {},
    kurz: "Diese Schleife zählt mit. In jeder Runde steckt eine andere Zahl in i, und mit i kannst du weiterarbeiten.",
    idee: "Schleife, die mitzählt", bausteine: ["for"],
    beispiel: "for i in range(2, 5):\n    warte(i)\n    fische()\n",
  },
  {
    id: "auge", name: "Das Auge", ast: "fluss", ort: [5, 1], von: ["zaehler"], preis: {},
    kurz: "Ab jetzt treibt bei jedem Start etwas anderes vorbei. Zum Glück sieht dein Greifer nun, was gerade vor ihm liegt.",
    idee: "Schleife mit Bedingung", bausteine: ["while", "atCrane"],
    beispiel: "while ist_da(\"Flasche\"):\n    fische()\n",
  },
  {
    id: "weiche", name: "Entscheidung", ast: "fluss", ort: [6, 1], von: ["auge"], preis: {},
    kurz: "Dein Programm kann sich entscheiden: Wenn etwas stimmt, tut es das eine, sonst das andere.",
    idee: "Entscheiden mit wenn und sonst", bausteine: ["if"],
    beispiel: "if ist_da(\"Ente\"):\n    warte(2)\nelse:\n    fische()\n",
  },
  {
    id: "fernrohr", name: "Fernrohr", ast: "fluss", ort: [7, 1], von: ["weiche"], preis: {},
    kurz: "Dein Greifer sieht jetzt alle Bahnen, bis zu vier Takte voraus. So kann er losfahren, bevor es zu spät ist.",
    idee: "Vorausschauen", bausteine: ["drifts"],
    beispiel: "if kommt(\"Flasche\", 4, 2):\n    runter()\nelse:\n    warte(1)\n",
  },
  {
    id: "merker", name: "Zählbrett", ast: "fluss", ort: [8, 1], von: ["fernrohr"], preis: {},
    kurz: "Auf dem Zählbrett merkt sich dein Programm Zahlen. So ein Merkplatz mit Namen heißt Variable.",
    idee: "Variablen", bausteine: ["set", "change", "write", "math", "logic"],
    beispiel: "fahrten = 0\nhoch()\nfahrten += 1\nausgeben(fahrten)\n",
  },
  {
    id: "befehle", name: "Eigene Befehle", ast: "fluss", ort: [9, 1], von: ["merker"], preis: {},
    kurz: "Was du immer wieder brauchst, bekommt einen Namen und wird ein eigener Block. Du darfst ihm Werte mitgeben.",
    idee: "Eigene Befehle mit Parametern", bausteine: ["define", "call", "myLane"],
    beispiel: "def schaue_X_Takte_zu(n):\n    warte(n)\nschaue_X_Takte_zu(3)\ngreife()\nschaue_X_Takte_zu(2)\n",
  },
  {
    id: "jolle", name: "Die Jolle", ast: "schiff", ort: [10, 1], von: ["befehle"], preis: {},
    kurz: "Dein erstes Schiff schwimmt, und das Wehr ist offen. Jetzt fließt der freie Fluss ohne Ende. Was du dort fängst, bezahlt die nächsten Ausbauten.",
    idee: "Programme ohne Ende", bausteine: [],
    beispiel: "while True:\n    warte(1)\n",
  },
  {
    id: "zeitraffer", name: "Zeitraffer", ast: "komfort", ort: [11, 0], von: ["jolle"], preis: { holz: 10, flasche: 6 },
    kurz: "Ein neues Tempo: 64-mal so schnell. Gut für Programme, denen du schon vertraust.",
    idee: "Komfort", bausteine: [],
  },
  {
    id: "uhr", name: "Hafenuhr", ast: "werkstatt", ort: [11, 2], von: ["jolle"], preis: { holz: 12, flasche: 6 },
    kurz: "In der Bucht dreht ein Dampfer seine Runden, seine Bugwelle kommt nach der Uhr. Kein Auge sieht sie vorher, aber man kann sie ausrechnen.",
    idee: "Rest beim Teilen", bausteine: ["riverClock"],
    beispiel: "ausgeben(17 % 5)\nausgeben(uhr() % 5)\nwarte(1)\n",
  },
  {
    id: "haken", name: "Fasshaken", ast: "fluss", ort: [11, 1], von: ["jolle"], preis: { holz: 40, flasche: 20 },
    kurz: "Fässer treiben den Fluss hinab. Die Zange packt sie, wenn du rechtzeitig auf der richtigen Bahn wartest.",
    idee: "Vorhersagen und ein Ergebnis zurückgeben", bausteine: ["barrelTicks", "barrelLane", "barrelDirection", "return"],
    beispiel: "if fass_takte() >= 0:\n    ausgeben(fass_bahn())\nwarte(1)\n",
  },
  {
    id: "doppel", name: "Doppelzange", ast: "komfort", ort: [12, 0], von: ["haken"], preis: { holz: 25, flasche: 10, fass: 4 },
    kurz: "Jeder Griff bringt zwei Stück Holz.", idee: "Komfort", bausteine: [],
  },
  {
    id: "steg2", name: "Zweiter Steg", ast: "fluss", ort: [12, 1], von: ["haken"], preis: { holz: 30, flasche: 15, fass: 4 }, roboter: "steg2",
    kurz: "Flussauf steht ein zweiter Greifer. Er bekommt sein eigenes Programm und sieht alles vier Takte früher.",
    idee: "Arbeit aufteilen", bausteine: [],
  },
  {
    id: "werkbank", name: "Werkbank", ast: "werkstatt", ort: [12, 2], von: ["uhr"], preis: { holz: 25, flasche: 10 }, roboter: "werkbank",
    kurz: "Kisten mit Zahlenschloss treiben vorbei. Greif sie, dann knackt der Werkbank-Roboter das Schloss. Drin ist Messing.",
    idee: "Halbieren", bausteine: ["tryNumber", "chestCount", "chestMax", "wasOpen", "wasTooSmall", "return"],
    beispiel: "if kisten() > 0:\n    probiere(1)\nelse:\n    warte(1)\n",
  },
  {
    id: "zettel", name: "Flaschenpost", ast: "werkstatt", ort: [13, 2], von: ["werkbank"], preis: { messing: 9, flasche: 15 },
    kurz: "In manchen Flaschen stecken Baupläne in Kurzschrift: 3H2N heißt HHHNN. Lies sie dem Schiffbauer vor.",
    idee: "Texte Zeichen für Zeichen lesen", bausteine: ["answerNote", "noteCount", "noteText", "textPart", "number", "length"],
    beispiel: "if post() > 0:\n    ausgeben(zettel())\nwarte(1)\n",
  },
  {
    id: "tresor", name: "Große Schlösser", ast: "werkstatt", ort: [13, 4], von: ["werkbank"], preis: { messing: 9, holz: 20 },
    kurz: "Jede zweite Kiste hat ein Schloss bis 1023. Darin liegt fast dreimal so viel Messing.",
    idee: "Halbieren wächst langsam", bausteine: [],
  },
  {
    id: "saege", name: "Werkstatt", ast: "werkstatt", ort: [14, 2], von: ["zettel"], preis: { holz: 30, messing: 12, plan: 4 },
    kurz: "Die Werkbank baut Schiffsteile. Jedes Teil besteht aus kleineren Teilen, und die wieder aus kleineren.",
    idee: "Listen und Befehle, die sich selbst benutzen", bausteine: ["craft", "recipe", "stockOf", "orderName", "lists", "item", "append", "setItem"],
    beispiel: "ausgeben(bestellung())\nausgeben(rezept(bestellung()))\nwarte(1)\n",
  },
  {
    id: "floss", name: "Floß in den Kanälen", ast: "kanal", ort: [13, 3], von: ["werkbank"], preis: { holz: 30, messing: 9 }, roboter: "floss",
    kurz: "Hinter dem Ufer liegt ein Netz aus Kanälen. Irgendwo dort leuchtet Bernstein.",
    idee: "Wege suchen", bausteine: ["sailTo", "raftPlace", "raftGoal", "neighbours", "lists", "item", "append", "setItem", "length", "return"],
    beispiel: "ausgeben(nachbarn(ort()))\nfahre(1)\n",
  },
  {
    id: "seekarte", name: "Seekarte", ast: "kanal", ort: [14, 3], von: ["floss"], preis: { messing: 12, bernstein: 25 },
    kurz: "Das Kanalnetz wird doppelt so groß, dafür bringt jeder Fund zwei Stück Bernstein.",
    idee: "Gute Suche zahlt sich aus", bausteine: [],
  },
  {
    id: "kutter", name: "Der Kutter", ast: "schiff", ort: [15, 1], von: ["steg2", "saege"], preis: { holz: 60, flasche: 40, fass: 15, baugruppe: 8 }, pruefung: { holz: 18, messing: 4, baugruppe: 2 },
    kurz: "Ein Schiff mit Kajüte und Ruder. An Bord hängt eine Tafel: Dort schreiben sich deine Roboter Nachrichten. Der Schiffbauer bestellt jetzt auch ganz große Teile. Lass die Werkbank ruhen, wenn du Holz sparen willst.",
    idee: "Roboter tauschen Nachrichten aus", bausteine: ["notePut", "noteGet"],
    beispiel: "tafel_schreiben(0, uhr())\nwarte(1)\n",
  },
  {
    id: "dreimaster", name: "Der Dreimaster", ast: "schiff", ort: [16, 1], von: ["kutter", "doppel", "tresor", "seekarte"], preis: { holz: 100, flasche: 60, fass: 25, messing: 40, baugruppe: 16, bernstein: 100 }, pruefung: { holz: 30, flasche: 10, messing: 9, baugruppe: 3, bernstein: 30 },
    kurz: "Das große Schiff. Wer es vom Stapel lässt, hat den Fluss gemeistert.",
    idee: "Meisterstück", bausteine: [],
  },
];
/** Der Anfang des Baums: Damit geht es los, es gibt nichts zu bauen. */
export const ANFANG: Ausbau = {
  id: "start", name: "Die Zange", ast: "fluss", ort: [0, 1], von: [], preis: {},
  kurz: "Dein Greifer kann zupacken und warten. Mehr braucht es für den Anfang nicht.",
  idee: "Befehle der Reihe nach", bausteine: [...START_BAUSTEINE],
};
export const ausbau = (id: string): Ausbau | undefined => (id === "start" ? ANFANG : BAUM.find((a) => a.id === id));
/**
 * Verbindung im Baum als Ecken in Spalten und Reihen: waagerecht in der Reihe des Vorgängers, senkrecht in der Lücke vor der
 * Spalte des Ziels, dann hinein. So bleibt sie frei von Namen und fremden Ausbauten (der Test prüft das für jede Verbindung).
 */
export function verbindung(von: Ausbau, nach: Ausbau): [number, number][] {
  const [x1, y1] = von.ort, [x2, y2] = nach.ort;
  return y1 === y2 ? [[x1, y1], [x2, y2]] : [[x1, y1], [x2 - 0.5, y1], [x2 - 0.5, y2], [x2, y2]];
}
export const SCHIFFE = ["jolle", "kutter", "dreimaster"] as const;

export const GUT_NAME: Record<Gut, string> = { holz: "Holz", flasche: "Flaschen", fass: "Fässer", messing: "Messing", plan: "Baupläne", baugruppe: "Schiffsteile", bernstein: "Bernstein" };
export const ROBOTER_NAME: Record<RoboterId, string> = { steg: "Greifer", steg2: "Oberer Greifer", werkbank: "Werkbank", floss: "Floß" };
/** Ab welchem Ausbau es einen Roboter gibt (der Greifer ist immer da) */
export const ROBOTER_AB: Record<RoboterId, string | null> = { steg: null, steg2: "steg2", werkbank: "werkbank", floss: "floss" };

/** Welche Weltbefehle ein Roboter versteht */
const GREIFER = ["grasp", "scoop", "moveUp", "moveDown", "atCrane", "drifts", "myLane", "barrelTicks", "barrelLane", "barrelDirection"];
const WERKBANK = ["tryNumber", "chestCount", "chestMax", "wasOpen", "wasTooSmall", "answerNote", "noteCount", "noteText", "craft", "recipe", "stockOf", "orderName"];
const FLOSS = ["sailTo", "raftPlace", "raftGoal", "neighbours"];
const GEMEINSAM = ["holdStill", "riverClock", "notePut", "noteGet"];
export const BEFEHLE: Record<RoboterId, readonly string[]> = {
  steg: [...GREIFER, ...GEMEINSAM], steg2: [...GREIFER, ...GEMEINSAM], werkbank: [...WERKBANK, ...GEMEINSAM], floss: [...FLOSS, ...GEMEINSAM],
};
export const ALLE_WELTBEFEHLE = [...new Set([...GREIFER, ...WERKBANK, ...FLOSS, ...GEMEINSAM])];
/** Sprachbausteine, die kein Weltbefehl sind */
export const SPRACHE = ["repeat", "while", "if", "for", "set", "change", "define", "call", "return", "write", "math", "logic", "lists", "item", "length", "append", "setItem", "textPart", "number"];

/** Bausteine, die ein Roboter mit diesen Ausbauten hat */
export function bausteine(ab: Record<string, number>, roboter: RoboterId): string[] {
  const frei = new Set<string>(START_BAUSTEINE);
  for (const a of BAUM) if (ab[a.id] !== undefined) a.bausteine.forEach((b) => frei.add(b));
  return [...frei].filter((b) => !ALLE_WELTBEFEHLE.includes(b) || BEFEHLE[roboter].includes(b));
}
/** Welcher Ausbau schaltet einen Baustein frei? */
export const schaltetFrei = (baustein: string): Ausbau | undefined => BAUM.find((a) => a.bausteine.includes(baustein));

export type AusbauStand = "da" | "kaufbar" | "zu-teuer" | "auftrag" | "gesperrt";
/** `offen`: Gibt es bei diesem Ausbau noch Aufträge zu schaffen? (Text „start“ für den Anfang) */
export function ausbauStand(a: Ausbau, ab: Record<string, number>, lager: Lager, offen: (id: string) => boolean): AusbauStand {
  if (ab[a.id] !== undefined) return "da";
  if (!a.von.every((v) => ab[v] !== undefined)) return "gesperrt";
  if ((a.von.length ? a.von : ["start"]).some(offen)) return "auftrag";
  return (Object.keys(a.preis) as Gut[]).every((g) => lager[g] >= a.preis[g]!) ? "kaufbar" : "zu-teuer";
}
