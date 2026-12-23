/**
 * Treibgut: der Ausbaubaum. Jeder Ausbau bringt genau eine neue Idee aus dem Programmieren und ein neues Stück Welt.
 * Die Texte stehen hier zusammen, damit Baum, Karte „Neu“ und Tipps dasselbe sagen.
 */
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
  /** Sprachbausteine, die im Text erlaubt sind, im Blockvorrat aber noch nicht stehen */
  still?: readonly string[];
  roboter?: RoboterId;
  /** Der nächste kleine Auftrag */
  auftrag: string;
  tipps: readonly string[];
  /** Kleines Beispiel in Python (die Blöcke werden daraus gebaut) und für welchen Roboter */
  beispiel?: string;
}

/** Was von Anfang an da ist */
export const START_BAUSTEINE = ["grasp", "holdStill"] as const;

export const BAUM: readonly Ausbau[] = [
  {
    id: "schleife", name: "Dauerlauf", ast: "fluss", ort: [0, 1], von: [], preis: { holz: 6 },
    kurz: "Dein Greifer kann Befehle wiederholen und hört erst auf, wenn du es sagst.",
    idee: "Schleifen", bausteine: ["repeat", "while"], still: ["for"],
    auftrag: "Lass den Greifer ohne Ende Holz fangen. Mit nur zwei Blöcken.",
    tipps: ["Was soll sich immer wieder wiederholen? Nur dieser Befehl gehört in die Schleife.", "Nimm „solange wahr“. Diese Bedingung bleibt immer wahr, also läuft die Schleife weiter.", "solange wahr: mit der Zange greifen."],
    beispiel: "for _ in range(3):\n    greife()\n",
  },
  {
    id: "kescher", name: "Kescher und Uhr", ast: "fluss", ort: [1, 1], von: ["schleife"], preis: { holz: 20 },
    kurz: "Im Fluss treiben jetzt Flaschen. Die Zange zerdrückt sie, der Kescher fängt sie heil.",
    idee: "Bedingung und Rest beim Teilen", bausteine: ["scoop", "riverClock", "if", "math", "logic"],
    auftrag: "Beobachte die Flaschen: Unter jeder steht der Takt, in dem sie ankommt. Fange Holz und Flaschen mit einem Programm.",
    tipps: ["Schreib dir die Takte von drei Flaschen auf. Wie groß ist der Abstand?", "Der Abstand ist immer gleich. Der Rest beim Teilen durch diesen Abstand ist dann bei jeder Flasche derselbe.", "Wenn der Rest der Uhr zur Flasche passt, nimm den Kescher, sonst die Zange. Und das ohne Ende."],
    beispiel: "if uhr() % 4 == 1:\n    kescher()\nelse:\n    greife()\n",
  },
  {
    id: "schienen", name: "Schienen", ast: "fluss", ort: [2, 1], von: ["kescher"], preis: { holz: 30, flasche: 5 },
    kurz: "Der Greifer fährt jetzt über alle fünf Bahnen. Jede hat ihren eigenen Fahrplan.",
    idee: "Eigene Befehle und Variablen", bausteine: ["moveUp", "moveDown", "myLane", "define", "call", "set", "change", "for"],
    auftrag: "Baue einen eigenen Befehl, der den Greifer zu einer bestimmten Bahn bringt. Den wirst du immer wieder brauchen.",
    tipps: ["Jede Fahrt um eine Bahn kostet einen Takt, in dem du nichts fängst. Welche Bahn lohnt sich?", "Dein Befehl braucht einen Wert: die Zielbahn. Solange die Bahn kleiner ist als das Ziel, fahre nach unten.", "Und solange die Bahn größer ist als das Ziel, fahre nach oben. Danach steht der Greifer richtig."],
    beispiel: "def ganz_nach_oben():\n    while bahn() > 0:\n        hoch()\nganz_nach_oben()\n",
  },
  {
    id: "zeitraffer", name: "Zeitraffer", ast: "komfort", ort: [2, 2], von: ["kescher"], preis: { holz: 40, flasche: 5 },
    kurz: "Ein neues Tempo: 64-mal so schnell. Gut für Programme, denen du schon vertraust.",
    idee: "Komfort", bausteine: [], auftrag: "Lass ein gutes Programm im Zeitraffer laufen.", tipps: [],
  },
  {
    id: "fernrohr", name: "Fernrohr", ast: "fluss", ort: [3, 0], von: ["schienen"], preis: { holz: 30, flasche: 12 },
    kurz: "Der Greifer sieht bis zu vier Takte voraus. Neben der Mitte treiben jetzt auch Flaschen, die sich an keinen Fahrplan halten.",
    idee: "Messen statt raten", bausteine: ["drifts"],
    auftrag: "Ersetze deinen Fahrplan durch das Fernrohr. Lohnt sich ein Ausflug auf eine andere Bahn?",
    tipps: ["„in 0 Takten“ heißt: genau jetzt vor dem Greifer.", "Eine Bahn weiter bist du in einem Takt. Schau also auf der Nachbarbahn einen Takt voraus.", "Allgemein: Wie viele Bahnen entfernt, so viele Takte voraus. Eine Zählschleife über alle Bahnen prüft das für jede."],
    beispiel: "if kommt(\"Flasche\", bahn(), 0):\n    kescher()\nelse:\n    greife()\n",
  },
  {
    id: "haken", name: "Fasshaken", ast: "fluss", ort: [3, 2], von: ["schienen"], preis: { holz: 40, flasche: 8 },
    kurz: "Fässer treiben im Zickzack den Fluss hinab. Die Zange packt sie, wenn du richtig stehst.",
    idee: "Vorhersagen und Ergebnisse zurückgeben", bausteine: ["barrelColumn", "barrelLane", "barrelDirection", "return"],
    auftrag: "Hinterherfahren bringt nichts. Rechne aus, auf welcher Bahn das Fass am Steg ankommt, und warte dort.",
    tipps: ["Ein Fass wechselt je Takt eine Bahn und prallt an den Ufern ab. Spiele den Weg auf Papier nach.", "Der untere Steg liegt in Spalte 9. So oft wie noch Spalten fehlen, wechselt das Fass die Bahn.", "Eine Funktion mit drei Variablen: Bahn, Richtung und eine Zählschleife. Bei Bahn 0 wird die Richtung 1, bei Bahn 4 wird sie −1. Am Ende gibt sie die Bahn zurück."],
    beispiel: "if fass_spalte() >= 0:\n    ausgeben(fass_bahn())\nwarte()\n",
  },
  {
    id: "doppel", name: "Doppelzange", ast: "fluss", ort: [4, 0], von: ["fernrohr"], preis: { holz: 40, flasche: 15 },
    kurz: "Jeder Griff bringt zwei Stück Holz.", idee: "Komfort", bausteine: [], auftrag: "Rechne nach: Lohnt sich Holz jetzt mehr als vorher?", tipps: [],
  },
  {
    id: "jolle", name: "Die Jolle", ast: "schiff", ort: [4, 1], von: ["fernrohr", "haken"], preis: { holz: 100, flasche: 25, fass: 8 }, pruefung: { holz: 20, flasche: 12, fass: 4 },
    kurz: "Dein erstes Schiff läuft vom Stapel. Danach kommt die Flut: Der Fluss hält sich an keinen Fahrplan mehr.",
    idee: "Alles in einem Programm", bausteine: [],
    auftrag: "Nach der Flut hilft die Uhr nicht mehr. Baue deinen Greifer so um, dass er nur noch hinschaut.",
    tipps: ["Für die Prüfung muss dein Programm von allem etwas fangen. Entscheide in jeder Runde neu, was gerade wichtig ist.", "Fässer sind selten. Ist eines unterwegs, fahre rechtzeitig los. Bis dahin ist Zeit für Holz und Flaschen.", "Rechtzeitig heißt: Die Zahl der fehlenden Spalten ist höchstens so groß wie die Zahl der Bahnen bis zum Treffpunkt."],
  },
  {
    id: "steg2", name: "Zweiter Steg", ast: "fluss", ort: [5, 0], von: ["jolle"], preis: { holz: 90, flasche: 20, fass: 6 }, roboter: "steg2",
    kurz: "Flussauf steht ein zweiter Greifer. Er bekommt sein eigenes Programm und sieht alles vier Takte früher.",
    idee: "Arbeit aufteilen", bausteine: ["notePut", "noteGet"],
    auftrag: "Teile die Arbeit auf. Was der obere Greifer fängt, kommt unten nicht mehr an.",
    tipps: ["Zwei gleiche Programme nehmen sich gegenseitig das Holz weg. Gib jedem eine eigene Aufgabe.", "Auf der Tafel können die Roboter sich Zahlen hinterlassen, zum Beispiel: Auf welcher Bahn bin ich gerade?", "Der obere Greifer steht in Spalte 5. Ein Programm für Fässer muss also mit 5 rechnen statt mit 9."],
    beispiel: "tafel_schreiben(0, bahn())\nwarte()\n",
  },
  {
    id: "werkbank", name: "Werkbank", ast: "werkstatt", ort: [5, 1], von: ["jolle"], preis: { holz: 80, flasche: 15 }, roboter: "werkbank",
    kurz: "Kisten mit Zahlenschloss treiben vorbei. Greif sie, dann knackt der Werkbank-Roboter das Schloss. Drin ist Messing.",
    idee: "Halbieren", bausteine: ["tryNumber", "chestCount", "chestMax", "wasOpen", "wasTooSmall", "set", "change", "define", "call", "return"],
    auftrag: "Nach 12 falschen Zahlen klemmt ein Schloss für immer. Finde jede Zahl zwischen 1 und 100 rechtzeitig.",
    tipps: ["Denk an Zahlenraten mit „zu klein“ und „zu groß“. Mit welcher Zahl fängst du an?", "Probiere immer die Mitte. Danach bleibt nur noch die Hälfte der Zahlen übrig.", "Zwei Variablen: von und bis. War die Mitte zu klein, wird von = Mitte + 1, sonst bis = Mitte − 1. Für die Mitte brauchst du eine ganze Zahl."],
    beispiel: "if kisten() > 0:\n    probiere(1)\nelse:\n    warte()\n",
  },
  {
    id: "zettel", name: "Flaschenpost", ast: "werkstatt", ort: [6, 1], von: ["werkbank"], preis: { messing: 12, flasche: 25 },
    kurz: "In manchen Flaschen stecken Baupläne in Kurzschrift: 3H2N heißt HHHNN. Lies sie dem Schiffbauer vor.",
    idee: "Texte Zeichen für Zeichen lesen", bausteine: ["answerNote", "noteCount", "noteText", "textPart", "number", "length", "for"],
    auftrag: "Schreibe eine Funktion, die aus der Kurzschrift den ganzen Text macht.",
    tipps: ["Die Kurzschrift besteht aus Paaren: erst eine Ziffer, dann ein Buchstabe.", "Gehe in Zweierschritten durch den Text. „in … von i bis vor i + 1“ holt ein einzelnes Zeichen.", "Fang mit einem leeren Text an. Hänge den Buchstaben so oft an, wie die Ziffer sagt. „Zahl aus …“ macht aus der Ziffer eine Zahl."],
    beispiel: "if post() > 0:\n    ausgeben(zettel())\nwarte()\n",
  },
  {
    id: "tresor", name: "Große Schlösser", ast: "werkstatt", ort: [6, 3], von: ["werkbank"], preis: { messing: 12, fass: 10 },
    kurz: "Jede zweite Kiste hat ein Schloss bis 1000. Darin liegt dreimal so viel Messing.",
    idee: "Halbieren wächst langsam", bausteine: [],
    auftrag: "Reichen 12 Versuche auch für 1000 Zahlen? Mach dein Programm unabhängig von der höchsten Zahl.",
    tipps: ["Der Sensor „höchste Zahl am Schloss“ sagt dir, wo du mit dem Halbieren anfängst.", "1000, 500, 250, 125 … Zähle, wie oft du halbieren kannst, bis nur eine Zahl übrig ist."],
  },
  {
    id: "saege", name: "Werkstatt", ast: "werkstatt", ort: [7, 1], von: ["zettel"], preis: { holz: 60, messing: 15, plan: 5 },
    kurz: "Die Werkbank baut Schiffsteile. Jedes Teil besteht aus kleineren Teilen, und die wieder aus kleineren.",
    idee: "Rekursion", bausteine: ["craft", "recipe", "stockOf", "orderName", "lists", "item", "append", "setItem"],
    auftrag: "Baue das bestellte Teil. Schreibe dafür einen einzigen Befehl, der jedes Teil bauen kann.",
    tipps: ["Um eine Wand zu bauen, brauchst du Bretter. Und wer baut die Bretter? Derselbe Befehl.", "Dein Befehl baue_teil(teil) geht die Zutaten durch. Jede Zutat, die selbst Zutaten hat, baut er zuerst mit sich selbst.", "Rohstoffe erkennst du daran, dass ihre Zutatenliste leer ist. Dort hört die Funktion auf, sich aufzurufen."],
    beispiel: "ausgeben(bestellung())\nausgeben(rezept(bestellung()))\nwarte()\n",
  },
  {
    id: "floss", name: "Floß in den Kanälen", ast: "kanal", ort: [6, 2], von: ["werkbank"], preis: { holz: 80, messing: 10 }, roboter: "floss",
    kurz: "Hinter dem Ufer liegt ein Netz aus Kanälen. Irgendwo dort leuchtet Bernstein.",
    idee: "Wege suchen", bausteine: ["sailTo", "raftPlace", "raftGoal", "neighbours", "lists", "item", "append", "setItem", "length", "set", "change", "for", "define", "call", "return"],
    auftrag: "Bring dein Floß zum Bernstein. Erst irgendwie, dann auf dem kürzesten Weg.",
    tipps: ["Für den Anfang reicht: Merke dir, wo du schon warst, und fahre zu einem Nachbarn, bei dem du am seltensten warst.", "Für den kürzesten Weg: Fange in Gedanken beim Bernstein an. Seine Nachbarn sind 1 entfernt, deren Nachbarn 2 …", "Eine Liste mit der Entfernung jedes Platzes und eine Warteliste der Plätze, die du noch ansehen musst. Danach fährst du immer zu dem Nachbarn mit der kleineren Entfernung."],
    beispiel: "n = nachbarn(ort())\nfahre(n[0])\n",
  },
  {
    id: "seekarte", name: "Seekarte", ast: "kanal", ort: [7, 3], von: ["floss"], preis: { messing: 15, bernstein: 25 },
    kurz: "Das Kanalnetz wird doppelt so groß, dafür bringt jeder Fund zwei Stück Bernstein.",
    idee: "Gute Suche zahlt sich aus", bausteine: [],
    auftrag: "Funktioniert dein Programm auch auf der großen Karte, ohne dass du etwas änderst?",
    tipps: ["Steht irgendwo die Zahl der Plätze fest im Programm? Es sind jetzt 24 statt 12."],
  },
  {
    id: "kutter", name: "Der Kutter", ast: "schiff", ort: [8, 1], von: ["saege", "steg2"], preis: { holz: 400, flasche: 80, fass: 20, baugruppe: 12 }, pruefung: { holz: 60, messing: 4, baugruppe: 3 },
    kurz: "Ein Schiff mit Kajüte und Ruder. Danach bestellt der Schiffbauer auch ganz große Teile.",
    idee: "Mehrere Roboter arbeiten zusammen", bausteine: [],
    auftrag: "In der Prüfung laufen alle Roboter gleichzeitig. Sie teilen sich ein Lager.",
    tipps: ["Die Werkbank hat jetzt drei Aufgaben: Kisten, Zettel, Teile. Was ist gerade am wichtigsten?", "Verbraucht die Werkstatt mehr Holz, als die Stege fangen? Dann ist die Werkbank nicht das Problem."],
  },
  {
    id: "dreimaster", name: "Der Dreimaster", ast: "schiff", ort: [9, 1], von: ["kutter", "floss"], preis: { holz: 900, flasche: 150, fass: 40, messing: 60, baugruppe: 30, bernstein: 150 }, pruefung: { holz: 80, flasche: 20, messing: 6, baugruppe: 4, bernstein: 20 },
    kurz: "Das große Schiff. Wer es vom Stapel lässt, hat den Fluss gemeistert.",
    idee: "Meisterstück", bausteine: [],
    auftrag: "Alle vier Roboter laufen gleichzeitig und jeder kann seine Aufgabe.",
    tipps: ["Miss im Testbecken, welcher Wert noch fehlt, und verbessere nur diesen einen Roboter."],
  },
];
export const ausbau = (id: string): Ausbau | undefined => BAUM.find((a) => a.id === id);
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
const GREIFER = ["grasp", "scoop", "moveUp", "moveDown", "myLane", "drifts", "barrelColumn", "barrelLane", "barrelDirection"];
const WERKBANK = ["tryNumber", "chestCount", "chestMax", "wasOpen", "wasTooSmall", "answerNote", "noteCount", "noteText", "craft", "recipe", "stockOf", "orderName"];
const FLOSS = ["sailTo", "raftPlace", "raftGoal", "neighbours"];
const GEMEINSAM = ["holdStill", "riverClock", "notePut", "noteGet"];
export const BEFEHLE: Record<RoboterId, readonly string[]> = {
  steg: [...GREIFER, ...GEMEINSAM], steg2: [...GREIFER, ...GEMEINSAM], werkbank: [...WERKBANK, ...GEMEINSAM], floss: [...FLOSS, ...GEMEINSAM],
};
export const ALLE_WELTBEFEHLE = [...new Set([...GREIFER, ...WERKBANK, ...FLOSS, ...GEMEINSAM])];
/** Sprachbausteine, die kein Weltbefehl sind */
export const SPRACHE = ["repeat", "while", "if", "for", "set", "change", "define", "call", "return", "write", "math", "logic", "lists", "item", "length", "append", "setItem", "textPart", "number"];

/** Bausteine, die ein Roboter mit diesen Ausbauten hat; `sichtbar` = Blockvorrat (ohne stille Bausteine) */
export function bausteine(ab: Record<string, number>, roboter: RoboterId, sichtbar = false): string[] {
  const frei = new Set<string>(START_BAUSTEINE);
  for (const a of BAUM) {
    if (ab[a.id] === undefined) continue;
    a.bausteine.forEach((b) => frei.add(b));
    if (!sichtbar) a.still?.forEach((b) => frei.add(b));
    if (a.id === "schleife") frei.add("write");
  }
  return [...frei].filter((b) => !ALLE_WELTBEFEHLE.includes(b) || BEFEHLE[roboter].includes(b));
}
/** Welcher Ausbau schaltet einen Baustein frei? */
export const schaltetFrei = (baustein: string): Ausbau | undefined => BAUM.find((a) => a.bausteine.includes(baustein));

export type AusbauStand = "da" | "kaufbar" | "zu-teuer" | "gesperrt";
export function ausbauStand(a: Ausbau, ab: Record<string, number>, lager: Lager): AusbauStand {
  if (ab[a.id] !== undefined) return "da";
  if (!a.von.every((v) => ab[v] !== undefined)) return "gesperrt";
  return (Object.keys(a.preis) as Gut[]).every((g) => lager[g] >= a.preis[g]!) ? "kaufbar" : "zu-teuer";
}
