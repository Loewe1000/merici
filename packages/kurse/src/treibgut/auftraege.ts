/**
 * Treibgut: die Aufträge in der Übungsbucht. Je Ausbau zwei bis fünf kleine Aufgaben, jede eine Spur schwerer als die davor.
 *
 * Regeln (der Test course-treibgut-auftraege.test.ts prüft sie):
 * - Eine Strecke ist kurz und endet. Längeres Warten bringt nichts, nur ein besseres Programm.
 * - Der neue Baustein ist nötig: Ohne ihn reichen die Steckplätze (`bloecke`) nicht, oder kein Programm der Welt schafft es,
 *   weil jede Strecke anders ist.
 * - Mehrere Strecken heißen: Bei jedem Start treibt etwas anderes, das Programm muss alle schaffen.
 * - Lösungen stehen in loesungen.ts und kommen nie zu den Kindern.
 */
import type { Value } from "../course/engine.ts";
import { wuerfel, type Lager, type RoboterId, type Strecke } from "./welt.ts";

export interface AuftragStrecke extends Strecke {
  /** Abweichendes Ziel dieser Strecke; ohne Angabe gilt das des Auftrags */
  ziel?: Partial<Lager>;
  /** Das soll das Programm am Ende ausgeben */
  sagt?: Value;
  /** Abweichende Zeit */
  takte?: number;
}
export interface Auftrag {
  id: string;
  /** Ausbau, zu dem er gehört („start“ = ganz am Anfang) */
  ausbau: string;
  roboter: RoboterId;
  titel: string;
  text: string;
  /** Beobachtung, Idee, fast die Lösung in Worten */
  tipps: readonly [string, string, string];
  takte: number;
  /** Steckplätze im Steuerkasten */
  bloecke?: number;
  /** Diese Bausteine stehen hier nicht zur Verfügung, weil sie die neue Idee umgehen würden. */
  ohne?: readonly string[];
  /** Takte, die im freien Fluss vor der Messung vergehen: Wer vorher aufhört, fängt nichts mehr. */
  anlauf?: number;
  /** Ohne Angabe: alles Holz und alle Flaschen der Strecke */
  ziel?: Partial<Lager>;
  /** Genau so viel, kein Stück mehr */
  genau?: true;
  strecken: readonly AuftragStrecke[];
  /** Auftrag im freien Fluss statt in der Bucht: so viel in 100 Takten (Mittel im Testbecken) */
  fluss?: Partial<Lager>;
  /** Beginnt mit dem Programm dieses Auftrags statt mit einem leeren */
  weiter?: string;
  /** Oder mit diesem fertigen Stück in Python */
  anfang?: string;
}

/** Mit einem Zähler ließe sich der ganze Fahrplan abfragen, statt einen eigenen Befehl zu bauen. */
const PLAN = ["for", "set", "change"] as const;
/** Eine Bahn aus Ankunftszeiten: bei({ H: [1, 4], F: [6] }) = „.H..H.F“ */
function bei(plan: Partial<Record<"H" | "F" | "E", readonly number[]>>): string {
  const z: string[] = [];
  for (const [zeichen, takte] of Object.entries(plan)) for (const t of takte!) z[t] = zeichen;
  return Array.from(z, (x) => x ?? ".").join("");
}
/** Ein Stück freier Fluss für die Prüfung der Jolle: gewürfelt, aber immer dasselbe */
export function wildesWasser(nr: number, takte: number): Record<number, string> {
  const anteil = [[0.02, 0.05], [0.12, 0.06], [0.13, 0.05], [0.12, 0.06], [0.02, 0.05]];
  return Object.fromEntries(anteil.map(([h, f], b) => [b, Array.from({ length: takte }, (_, a) => {
    const z = wuerfel(nr * 7919 + a * 5 + b * 977);
    return z < h ? "H" : z < h + f ? "F" : z > 0.965 ? "E" : ".";
  }).join("")]));
}
/** Kanäle auf einem Raster: je Zeile die Plätze eines Wegs, z. B. "0 1 2 6" */
const kanal = (breite: number, hoehe: number, wege: string, start: number, ziele: number[]): NonNullable<Strecke["kanaele"]> => ({
  breite, hoehe, start, ziele, wege: wege.split(",").flatMap((w) => { const p = w.trim().split(" ").map(Number); return p.slice(1).map((x, i) => [p[i], x] as const); }),
});

/** Breitensuche: Bei „Der kürzeste Weg“ liegt sie schon im Programm, das Kind benutzt sie. */
export const ENTFERNUNGEN = `def Entfernungen_ab_X(start):
    weit = []
    for i in range(0, 12):
        weit.append(99)
    weit[start] = 0
    liste = [start]
    vorn = 0
    while vorn < laenge_von(liste):
        platz = liste[vorn]
        vorn += 1
        n = nachbarn(platz)
        for i in range(0, laenge_von(n)):
            if weit[n[i]] == 99:
                weit[n[i]] = weit[platz] + 1
                liste.append(n[i])
    return weit
`;

type Roh = Omit<Auftrag, "ausbau" | "roboter" | "id">;
const gruppe = (ausbau: string, roboter: RoboterId, liste: Roh[]): Auftrag[] => liste.map((a, i) => ({ ...a, id: `${ausbau}-${i + 1}`, ausbau, roboter }));

export const AUFTRAEGE: readonly Auftrag[] = [
  // ---------------------------------------------------------------- Anweisungen kombinieren
  ...gruppe("start", "steg", [
    {
      titel: "Drei Stämme", text: "Drei Stämme treiben auf deinen Greifer zu. Fang alle drei. Jeder Befehl dauert einen Takt, und in jedem Takt treibt alles ein Feld weiter.",
      tipps: ["Ziehe einen Block unter „Start“ und drücke auf „Starten“. Was passiert?", "Ein Block „greife“ holt genau einen Stamm.", "Hänge drei Blöcke „greife“ untereinander."],
      takte: 4, strecken: [{ fluss: { 2: "HHH" } }],
    },
    {
      titel: "Mit Lücken", text: "Diesmal sind Lücken zwischen den Stämmen. Fang alle vier. Achtung: Ein Griff ins Leere kostet drei Takte.",
      tipps: ["Zähle auf der Flusskarte, von rechts nach links: Wo treibt ein Stamm, wo ist Wasser?", "Für jede Lücke brauchst du „warte“. Die Zahl sagt, wie viele Takte.", "Nach dem ersten Stamm kommt 1 Takt Wasser: Dort brauchst du „warte 1 Takt“. Vor dem letzten Stamm sind es 2 Takte."],
      takte: 8, strecken: [{ fluss: { 2: "H.HH..H" } }],
    },
  ]),
  ...gruppe("schienen", "steg", [
    {
      titel: "Eine Bahn tiefer", text: "Der erste Stamm kommt bei dir an, die anderen eine Bahn tiefer. Fang alle drei.",
      tipps: ["Fahren dauert einen Takt, genau wie Greifen.", "Fange zuerst den Stamm vor dir. Dann fahre los.", "Greife, fahre runter, und dann greife noch zweimal."],
      takte: 5, strecken: [{ fluss: { 2: "H", 3: "..HH" } }],
    },
    {
      titel: "Treppauf, treppab", text: "Die Stämme kommen wie auf einer Treppe. Fang alle vier.",
      tipps: ["Fahre mit dem Finger auf der Flusskarte von Stamm zu Stamm.", "Zwischen zwei Stämmen passt immer genau eine Fahrt.", "Es geht zweimal hoch und einmal wieder runter. Nach jeder Fahrt greifst du."],
      takte: 8, strecken: [{ fluss: { 2: "H", 1: "..H...H", 0: "....H" } }],
    },
    {
      titel: "Oben oder unten?", text: "Alles schaffst du nicht. Finde einen Weg, auf dem du vier Stämme erwischst.",
      tipps: ["Oben treiben zwei Stämme, unten vier. Wohin lohnt sich die Fahrt?", "Zähle für den unteren Weg die Takte: Wann bist du auf welcher Bahn?", "Fahre runter und greife zweimal. Fahre noch einmal runter und greife wieder zweimal."],
      takte: 8, ziel: { holz: 4 }, strecken: [{ fluss: { 0: "..HH", 3: ".HH", 4: "....HH" } }],
    },
  ]),
  ...gruppe("kescher", "steg", [
    {
      titel: "Vorsicht, Glas!", text: "Zwei Stämme und zwei Flaschen treiben vorbei. Nimm für jedes Stück das richtige Werkzeug.",
      tipps: ["Was ganz rechts auf der Flusskarte liegt, kommt zuerst. Lies sie also von rechts nach links.", "Stämme greifst du mit der Zange, Flaschen fischst du mit dem Kescher.", "Zange, Kescher, Kescher, Zange."],
      takte: 5, strecken: [{ fluss: { 2: "HFFH" } }],
    },
    {
      titel: "Kreuz und quer", text: "Hol zwei Stämme und zwei Flaschen. Die einzelne Flasche ganz unten lohnt sich nicht.",
      tipps: ["Plane zuerst den ganzen Weg auf der Flusskarte, dann erst die Blöcke.", "Nach der ersten Flasche geht es eine Bahn hoch. Dort holst du zwei Stücke.", "Zwischen den beiden Stücken oben wartest du einen Takt. Danach fährst du zwei Bahnen runter."],
      takte: 9, ziel: { holz: 2, flasche: 2 }, strecken: [{ fluss: { 2: "F", 1: "..H.F", 3: ".......H", 4: "...F" } }],
    },
  ]),
  // ---------------------------------------------------------------- Schleifen
  ...gruppe("schleife", "steg", [
    {
      titel: "Zwölf auf einen Streich", text: "Zwölf Stämme hintereinander, aber dein Steuerkasten hat nur drei Steckplätze.",
      tipps: ["Zwölfmal derselbe Befehl passt nicht in den Kasten. Welcher Block wiederholt etwas?", "In „wiederhole“ kommt nur das hinein, was immer wieder passieren soll.", "Wiederhole 12 mal: greife."],
      takte: 13, bloecke: 3, strecken: [{ fluss: { 2: "HHHHHHHHHHHH" } }],
    },
    {
      titel: "Immer das gleiche Muster", text: "Stamm, Lücke, Flasche: Dieses Muster kommt fünfmal. Baue es einmal und wiederhole es.",
      tipps: ["Schau nur auf die ersten drei Takte. Danach fängt es von vorn an.", "Schreibe erst das Programm für ein Muster. Dann packe es in die Schleife.", "Wiederhole 5 mal: greife, warte 1 Takt, fische."],
      takte: 16, bloecke: 5, strecken: [{ fluss: { 2: "H.FH.FH.FH.FH.F" } }],
    },
    {
      titel: "Erst Holz, dann Glas", text: "Zuerst sechs Stämme bei dir, danach fünf Flaschen eine Bahn tiefer. Eine Schleife reicht hier nicht.",
      tipps: ["Teile den Auftrag in zwei Teile. Was passiert dazwischen?", "Jeder Teil bekommt seine eigene Schleife. Die Fahrt steht dazwischen, nicht darin.", "Wiederhole 6 mal greifen. Fahre runter. Wiederhole 5 mal fischen."],
      takte: 13, bloecke: 5, strecken: [{ fluss: { 2: "HHHHHH", 3: ".......FFFFF" } }],
    },
    {
      titel: "Hin und her", text: "Unten Holz, oben Glas, immer abwechselnd. Der Greifer muss dauernd pendeln.",
      tipps: ["Wo steht der Greifer am Ende einer Runde? Die nächste Runde muss dort wieder anfangen können.", "In einer Runde fährst du einmal hoch und einmal runter.", "Wiederhole 5 mal: greife, fahre hoch, fische, fahre runter."],
      takte: 20, bloecke: 6, strecken: [{ fluss: { 2: bei({ H: [0, 4, 8, 12, 16] }), 1: bei({ F: [2, 6, 10, 14, 18] }) } }],
    },
    {
      titel: "Vier Flöße", text: "Vier Flöße aus je drei Stämmen, dazwischen immer ein Takt Pause. Und nur vier Steckplätze!",
      tipps: ["Baue zuerst das Programm für ein einziges Floß.", "Auch das Greifen im Floß wiederholt sich. In einer Schleife darf noch eine Schleife stecken.", "Außen: wiederhole 4 mal. Darin: wiederhole 3 mal greifen, und danach, noch in der äußeren Schleife, warte 1 Takt."],
      takte: 16, bloecke: 4, strecken: [{ fluss: { 2: "HHH.HHH.HHH.HHH" } }],
    },
  ]),
  ...gruppe("zaehler", "steg", [
    {
      titel: "Die Lücken wachsen", text: "Vor dem ersten Stamm ist 1 Takt Pause, dann 2, 3, 4 und 5. Die Zählschleife zählt mit: In der ersten Runde ist i gleich 1, dann 2, dann 3.",
      tipps: ["Mit „wiederhole“ ist jede Runde gleich. Hier ist jede Runde anders.", "Ziehe den Block i in das Zahlenfeld von „warte“. „bis vor 6“ heißt: Die letzte Zahl ist 5.", "Für i von 1 bis vor 6: warte i Takte, greife."],
      takte: 21, bloecke: 3, strecken: [{ fluss: { 2: bei({ H: [1, 4, 8, 13, 19] }) } }],
    },
    {
      titel: "In Zweierschritten", text: "Jetzt werden die Pausen kürzer: 8 Takte, dann 6, 4 und 2. Fang alle Flaschen.",
      tipps: ["Mit welcher Zahl muss i anfangen? Und welche kommt danach?", "Die Zählschleife kann auch rückwärts zählen, in Schritten von −2.", "Nach der 2 käme die 0, dort ist Schluss: Für i von 8 bis vor 0 in Schritten von −2. Darin: warte i Takte, fische."],
      takte: 25, bloecke: 3, strecken: [{ fluss: { 2: bei({ F: [8, 15, 20, 23] }) } }],
    },
    {
      titel: "Immer größere Flöße", text: "Erst ein Stamm, dann ein Floß aus zwei Stämmen, dann aus drei, dann aus vier. Dazwischen ist immer ein Takt Pause.",
      tipps: ["Wie oft greifst du in der ersten Runde, wie oft in der zweiten?", "Wie bei den vier Flößen steckt eine Schleife in der anderen. Wie oft die innere läuft, sagt diesmal i.", "Für i von 1 bis vor 5: wiederhole i mal greifen, danach warte 1 Takt."],
      takte: 14, bloecke: 4, strecken: [{ fluss: { 2: "H.HH.HHH.HHHH" } }],
    },
  ]),
  ...gruppe("auge", "steg", [
    {
      titel: "Ein Floß, aber wie lang?", text: "Fang das ganze Floß und danach die Flasche. Das Floß ist bei jedem Start anders lang.",
      tipps: ["Eine feste Zahl hilft nicht mehr. Woran merkt der Greifer, dass das Floß zu Ende ist?", "Die Schleife „solange“ läuft, solange eine Frage mit Ja beantwortet wird. Die passende Frage steht unter „Schauen“.", "Solange Holz am Greifer ist: greife. Darunter, hinter der Schleife: fische."],
      takte: 11, bloecke: 3, strecken: [{ fluss: { 2: "HHHF" } }, { fluss: { 2: "HHHHHHHHF" } }, { fluss: { 2: "HHHHHF" } }],
    },
    {
      titel: "Wann kommt er endlich?", text: "Ein einziger Stamm, aber bei jedem Start kommt er zu einer anderen Zeit. Dein Programm muss immer passen.",
      tipps: ["Diesmal soll die Schleife laufen, solange der Stamm noch nicht da ist.", "Im Block „solange“ ist links ein kleines Menü. Dort kannst du „nicht“ wählen.", "Solange nicht (ist Holz am Greifer?): warte 1 Takt. Darunter, hinter der Schleife: greife."],
      takte: 12, bloecke: 4, strecken: [{ fluss: { 2: bei({ H: [4] }) } }, { fluss: { 2: bei({ H: [9] }) } }, { fluss: { 2: bei({ H: [5] }) } }],
    },
    {
      titel: "Fünf Stämme, irgendwann", text: "Fünf Stämme mit ganz verschiedenen Lücken. Fang alle, bei jedem Start.",
      tipps: ["Für einen Stamm hast du das Programm schon.", "Mache das, was du für einen Stamm getan hast, fünfmal.", "Wiederhole 5 mal: erst warten, solange kein Holz da ist, dann greifen."],
      takte: 20, bloecke: 5, weiter: "auge-2", strecken: [{ fluss: { 2: bei({ H: [2, 3, 7, 12, 14] }) } }, { fluss: { 2: bei({ H: [0, 5, 6, 10, 17] }) } }, { fluss: { 2: bei({ H: [4, 9, 11, 12, 18] }) } }],
    },
  ]),
  // ---------------------------------------------------------------- Entscheiden
  ...gruppe("weiche", "steg", [
    {
      titel: "Holz oder Glas?", text: "Acht Stücke, nach jedem ein Takt Pause. Ob Stamm oder Flasche, weißt du vorher nicht. Jedes Stück braucht sein Werkzeug.",
      tipps: ["Bei jedem Stück gibt es nur zwei Möglichkeiten.", "Frage in jeder Runde: Ist es eine Flasche? Wenn ja, der Kescher, sonst die Zange.", "Wiederhole 8 mal: Wenn eine Flasche am Greifer ist, dann fische, sonst greife. Darunter, noch in der Schleife: warte 1 Takt."],
      takte: 16, bloecke: 5, strecken: ["H.F.F.H.F.H.H.F", "F.F.H.F.F.H.F.H", "H.H.H.F.H.H.F.H"].map((mitte) => ({ fluss: { 2: mitte } })),
    },
    {
      titel: "Nicht die Enten!", text: "Zwölf Stücke, jetzt ohne Pausen. Zwischen Holz und Glas schwimmen Enten. Greif sie nicht, sonst verlierst du drei Takte. Kommt eine Ente, warte einen Takt.",
      tipps: ["Jetzt gibt es drei Möglichkeiten. „wenn“ und „sonst“ sind aber nur zwei Wege.", "In das „sonst“ passt noch ein „wenn“ mit einer zweiten Frage.", "Zwölf Runden sind es. In jeder: Wenn Holz da ist, greife. Sonst: Wenn eine Flasche da ist: fische, sonst warte 1 Takt."],
      takte: 14, bloecke: 6, weiter: "weiche-1", strecken: [{ fluss: { 2: "HEFHEEFHFEHF" } }, { fluss: { 2: "EFHHEFEHFHEF" } }, { fluss: { 2: "FEEHFHEHFFEH" } }],
    },
    {
      titel: "Das erste Stück verrät es", text: "Vier Paare kommen nacheinander. Kommt in der Mitte eine Flasche, folgt zwei Takte später ein Stamm eine Bahn tiefer. Kommt in der Mitte ein Stamm, folgt der nächste eine Bahn höher.",
      tipps: ["Spiele eine Runde mit dem Finger durch: einmal mit Flasche, einmal mit Stamm.", "Unter „wenn“ und unter „sonst“ gehören mehrere Befehle. Am Ende steht der Greifer wieder in der Mitte.", "Wiederhole 4 mal: Bei einer Flasche: fische, runter, greife, hoch. Sonst: greife, hoch, greife, runter."],
      takte: 16, bloecke: 10, strecken: [wegweiser("FHHF"), wegweiser("HFHF"), wegweiser("FFHH")],
    },
  ]),
  ...gruppe("fernrohr", "steg", [
    {
      titel: "Rechtzeitig losfahren", text: "Jeder Stamm kommt auf Bahn 1 über dir oder auf Bahn 3 unter dir. Wer erst losfährt, wenn er da ist, kommt zu spät.",
      tipps: ["Bis zur Nachbarbahn brauchst du einen Takt. So weit musst du vorausschauen.", "Frage: Kommt Holz auf Bahn 1 in 1 Takt? Dann fahre hoch, sonst runter.", "In jeder Runde: hinfahren, greifen, zurückfahren. Eine Runde dauert drei Takte, fünf Runden gibt es."],
      takte: 16, bloecke: 8, strecken: [obenUnten("OUUOU"), obenUnten("UOUOO"), obenUnten("OOUUO")],
    },
    {
      titel: "Der Ausflug", text: "Auf deiner Bahn treibt ab und zu Holz. Auf Bahn 3 kommen Flaschen. Hol sie, aber verpasse dabei kein Holz.",
      tipps: ["Bleib in der Mitte. Nur wenn gleich eine Flasche kommt, lohnt sich der Ausflug.", "Zuerst die Frage nach der Flasche auf Bahn 3 in 1 Takt. Im „sonst“ kommt die Frage nach Holz am Greifer.", "Beim Ausflug: runter, fische, hoch. Sonst: Wenn Holz da ist, greife, sonst warte 1 Takt. Alles steckt in „wiederhole 40 mal“. Am Ziel ist von selbst Schluss."],
      takte: 22, bloecke: 8, strecken: [
        { fluss: { 2: bei({ H: [0, 3, 8, 12, 19] }), 3: bei({ F: [5, 10, 16] }) } },
        { fluss: { 2: bei({ H: [0, 3, 5, 11, 16] }), 3: bei({ F: [8, 13, 19] }) } },
        { fluss: { 2: bei({ H: [1, 6, 10, 11, 20] }), 3: bei({ F: [3, 14, 18] }) } },
      ],
    },
    {
      titel: "Was ist wichtiger?", text: "Jetzt kommen auch ganz oben Flaschen, auf Bahn 0. Hol alle Flaschen. Beim Holz reichen drei Stämme.",
      tipps: ["Manchmal liegt Holz vor dir, während oben eine Flasche kommt. Was fragst du zuerst?", "Bahn 0 ist zwei Bahnen entfernt. Du musst also zwei Takte vorausschauen.", "Frage als Erstes: Kommt eine Flasche auf Bahn 0 in 2 Takten? Dein ganzes Programm von vorhin rutscht in das „sonst“ dazu."],
      takte: 26, bloecke: 14, weiter: "fernrohr-2", strecken: [
        { ziel: { holz: 3, flasche: 4 }, fluss: { 2: bei({ H: [1, 3, 9, 14, 17, 20] }), 3: bei({ F: [12, 22] }), 0: bei({ F: [5, 17] }) } },
        { ziel: { holz: 3, flasche: 4 }, fluss: { 2: bei({ H: [0, 5, 7, 14, 15, 21] }), 3: bei({ F: [3, 13] }), 0: bei({ F: [9, 20] }) } },
        { ziel: { holz: 3, flasche: 4 }, fluss: { 2: bei({ H: [1, 3, 9, 13, 16, 22] }), 3: bei({ F: [5, 19] }), 0: bei({ F: [11, 24] }) } },
      ],
    },
  ]),
  // ---------------------------------------------------------------- Variablen
  ...gruppe("merker", "steg", [
    {
      titel: "Wie viele waren es?", text: "Fang alle Flaschen. Am Ende will der Schiffbauer wissen, wie viele es waren: Gib die Zahl aus.",
      tipps: ["Lege unter „Variablen“ eine neue Variable an und nenne sie anzahl. Ganz am Anfang setzt du sie auf 0.", "Nach jedem Fischen wird anzahl um 1 größer. Der Block „ändere anzahl um 1“ gehört direkt unter „fische“.", "Zwölf Runden: Ist eine Flasche da, dann fische und zähle, sonst warte 1 Takt. Ganz am Ende, unter der Schleife: gib anzahl aus."],
      takte: 20, bloecke: 8, ohne: ["for"], strecken: [{ fluss: { 2: "F..FF...F.F." }, sagt: 5 }, { fluss: { 2: ".F....F....F" }, sagt: 3 }, { fluss: { 2: "FF.F.FF.F..F" }, sagt: 7 }],
    },
    {
      titel: "Zu jedem Stamm eine Flasche", text: "Erst kommt ein Floß, jedes Mal anders lang. Danach fischst du auf Bahn 3 genau so viele Flaschen, wie es Stämme waren. Keine mehr!",
      tipps: ["Beim Greifen musst du mitzählen. Später brauchst du die Zahl wieder.", "Das Floß fängst du mit „solange“. In derselben Schleife zählt die Variable mit.", "Danach fahre runter und wiederhole das Fischen. In „wiederhole … mal“ kommt deine Variable."],
      takte: 16, bloecke: 7, ohne: ["for"], genau: true, strecken: [4, 6, 2].map((n) => ({ fluss: { 2: "H".repeat(n), 3: "F".repeat(16) }, ziel: { holz: n, flasche: n } })),
    },
    {
      titel: "Nur fünf Stücke", text: "Der Kahn trägt genau fünf Stücke, egal ob Holz oder Glas. Nimm die ersten fünf und lass den Rest vorbeitreiben.",
      tipps: ["Eine Variable zählt alle Stücke zusammen, Stämme und Flaschen.", "Wie oft die Schleife laufen muss, weißt du nicht. Aber du weißt, wann Schluss ist: solange die Variable noch kleiner als 5 ist.", "Solange stücke < 5: Wenn Holz da ist, greife und zähle. Sonst: Wenn eine Flasche da ist, fische und zähle, sonst warte 1 Takt."],
      takte: 16, bloecke: 9, ohne: ["for"], genau: true, strecken: [
        { fluss: { 2: "HF.H.FHHF" }, ziel: { holz: 3, flasche: 2 } }, { fluss: { 2: "..F.FF.H.F..HF" }, ziel: { holz: 1, flasche: 4 } }, { fluss: { 2: "HH.FH..H.FF" }, ziel: { holz: 4, flasche: 1 } },
      ],
    },
    {
      titel: "Genug ist genug", text: "In den Kahn passen genau vier Stämme und drei Flaschen. Was zu viel ist, lass vorbeitreiben.",
      tipps: ["Du brauchst zwei Variablen: eine für Holz, eine für Flaschen.", "Greife nur, wenn zwei Dinge zugleich stimmen: Holz ist da, und es sind noch weniger als vier.", "Wenn (Holz ist da) und (holz < 4): greife und zähle. Sonst: Wenn (Flasche ist da) und (flaschen < 3): fische und zähle, sonst warte 1 Takt."],
      takte: 18, bloecke: 14, ohne: ["for"], genau: true, ziel: { holz: 4, flasche: 3 }, strecken: [{ fluss: { 2: "HHFH.FFHFHH.FHFH" } }, { fluss: { 2: "FF.HFFHFH.HHHFHH" } }, { fluss: { 2: "HHHHFHH.HFHFFF.H" } }],
    },
  ]),
  // ---------------------------------------------------------------- Eigene Befehle
  ...gruppe("befehle", "steg", [
    {
      titel: "Ein eigener Handgriff", text: "Nebel! Auge und Fernrohr sehen nichts, nur die Flusskarte hilft. Viermal musst du nach ganz oben und zurück: Baue dafür einen eigenen Befehl.",
      tipps: ["Welche fünf Befehle kommen immer zusammen vor?", "Öffne „Eigene Befehle“ und lege einen neuen Befehl an, zum Beispiel „hole Flasche von oben“. Dort hinein kommen: hoch, hoch, fische, runter, runter.", "Dein Befehl, zweimal greifen, dein Befehl, 3 Takte warten, dein Befehl, einmal greifen, dein Befehl."],
      takte: 27, bloecke: 16, ohne: PLAN, strecken: [{ nebel: true, fluss: { 0: bei({ F: [2, 9, 17, 23] }), 2: bei({ H: [5, 6, 20] }) } }],
    },
    {
      titel: "Ein Befehl für jede Größe", text: "Fünf Flöße mit 3, 5, 2, 6 und 4 Stämmen, dazwischen immer ein Takt Pause. Im Nebel siehst du sie nicht kommen, aber ein Befehl kann für alle passen.",
      tipps: ["Alle Flöße fängst du auf dieselbe Weise. Nur eine Zahl ist jedes Mal anders.", "Mit „+ Eingabe“ bekommt dein Befehl ein Feld für eine Zahl, zum Beispiel „lade [n] Stämme“. Beim Aufrufen schreibst du die Zahl hinein.", "Im Befehl: wiederhole n mal greifen, danach warte 1 Takt. Darunter rufst du ihn fünfmal auf, jedes Mal mit einer anderen Zahl."],
      takte: 25, bloecke: 11, ohne: PLAN, strecken: [{ nebel: true, fluss: { 2: "HHH.HHHHH.HH.HHHHHH.HHHH" } }],
    },
    {
      titel: "Abgetrieben", text: "Ganz oben auf Bahn 0 schwimmt ein Floß. Du siehst aber nicht, auf welcher Bahn dein Greifer startet: Bei jedem Start ist es eine andere. Fahre genau so weit wie nötig, sonst ist das Floß schon vorbei.",
      tipps: ["Der Block „meine Bahn“ sagt dir, wo der Greifer steht. Oben ist 0, unten ist 4.", "Wie oft du hochfahren musst, weißt du nicht. Aber du weißt, wann du oben bist: wenn deine Bahn nicht mehr größer als 0 ist.", "Solange meine Bahn > 0: fahre hoch. Danach dreimal greifen."],
      takte: 9, ziel: { holz: 3 }, strecken: [3, 1, 4].map((bahn) => ({ nebel: true as const, bahn, fluss: { 0: `${".".repeat(bahn)}HHH` } })),
    },
    {
      titel: "Fahre zu Bahn …", text: "Neun Stämme auf fünf Bahnen, in wildem Wechsel. Baue einen Befehl, der von überall zu jeder Bahn findet.",
      tipps: ["Beim Abgetriebenen hast du „solange meine Bahn > 0“ benutzt. Statt der 0 steht jetzt die Bahn, zu der du willst.", "Es gibt zwei Fälle. Ist deine Bahn kleiner als das Ziel, musst du runter, ist sie größer, musst du hoch.", "Dein Befehl „fahre zu Bahn [b]“: solange meine Bahn < b, fahre runter. Solange meine Bahn > b, fahre hoch. Gegriffen wird nach jedem Aufruf."],
      takte: 32, bloecke: 25, ohne: PLAN, strecken: [{ nebel: true, fluss: { 0: bei({ H: [2, 8] }), 1: bei({ H: [17, 23] }), 2: bei({ H: [5, 30] }), 3: bei({ H: [20] }), 4: bei({ H: [13, 27] }) } }],
    },
    {
      titel: "Befehle im Befehl", text: "Jetzt liegen auf den Bahnen ganze Flöße. Baue einen zweiten Befehl mit zwei Eingaben: Wie viele Stämme, und von welcher Bahn?",
      tipps: ["„fahre zu Bahn“ hast du schon, und ein neuer Befehl darf ihn benutzen. Die alten Aufrufe darunter brauchst du nicht mehr, lösche sie.", "Eingaben dürfen mitten im Namen stehen: „hole [n] Stämme von Bahn [b]“.", "Darin: fahre zu Bahn b, dann wiederhole n mal greifen. Der erste Aufruf holt 3 Stämme von Bahn 0."],
      takte: 29, bloecke: 16, ohne: PLAN, weiter: "befehle-4", strecken: [{ nebel: true, fluss: { 0: bei({ H: [2, 3, 4, 25, 26, 27] }), 4: bei({ H: [9, 10] }), 1: bei({ H: [14, 15, 16, 17] }), 3: bei({ H: [20, 21] }) } }],
    },
    {
      titel: "Die Prüfung", text: "Der Nebel ist weg. Zeig, was du kannst: wildes Wasser, 40 Takte, jedes Mal anders. Mit sieben Stämmen und vier Flaschen ist deine Jolle fertig.",
      tipps: ["Bleib in der Mitte und schau in jeder Runde neu hin: Was liegt vor dir? Was kommt nebenan in einem Takt?", "Du musst nicht alles fangen. Fang an mit deiner Bahn und den beiden Nachbarbahnen.", "Dein Programm aus „Der Ausflug“ steht schon da. Frage zuerst nach deiner eigenen Bahn, dann nach Flaschen auf Bahn 1 und Bahn 3, danach nach Holz auf diesen Bahnen. Jeder Ausflug kann ein eigener Befehl sein."],
      takte: 40, ziel: { holz: 7, flasche: 4 }, weiter: "fernrohr-2", strecken: [4, 6, 12].map((nr) => ({ fluss: wildesWasser(nr, 40) })),
    },
  ]),
  // ---------------------------------------------------------------- Freier Fluss
  ...gruppe("jolle", "steg", [
    {
      titel: "Ohne Ende", text: "Der freie Fluss hört nie auf, also soll dein Programm auch nie aufhören. Schaffe in 100 Takten zwölf Stämme und sechs Flaschen.",
      tipps: ["Mit „wiederhole 40 mal“ ist nach 40 Runden Schluss, der Fluss fließt aber weiter.", "„solange“ läuft, solange die Bedingung stimmt. Welche Bedingung stimmt immer?", "Tausche die äußere Schleife gegen „solange wahr“. Den Block „wahr“ findest du unter „Bedingungen“."],
      takte: 100, strecken: [], anlauf: 300, fluss: { holz: 12, flasche: 6 }, weiter: "befehle-6",
    },
  ]),
  ...gruppe("haken", "steg", [
    {
      titel: "Fässer geradeaus", text: "Diese vier Fässer bleiben auf ihrer Bahn. Welche das ist, zeigt dir ein neuer Block. Sei vor dem Fass da!",
      tipps: ["„Takte bis zum Fass“ ist −1, solange kein Fass in Sicht ist.", "Dein Befehl „fahre zu Bahn“ ist schon da, lösche nur die alten Aufrufe. Das Ziel ist jetzt die Bahn des Fasses.", "Wiederhole 4 mal: Warte, solange kein Fass in Sicht ist. Fahre zur Bahn des Fasses. Warte, solange es noch nicht am Greifer ist. Greife."],
      takte: 44, ziel: { fass: 4 }, weiter: "befehle-4", strecken: [
        { faesser: [{ an: 9, start: 0, richtung: 0 }, { an: 19, start: 4, richtung: 0 }, { an: 28, start: 1, richtung: 0 }, { an: 40, start: 3, richtung: 0 }] },
        { faesser: [{ an: 8, start: 4, richtung: 0 }, { an: 20, start: 2, richtung: 0 }, { an: 29, start: 0, richtung: 0 }, { an: 38, start: 4, richtung: 0 }] },
      ],
    },
    {
      titel: "Kurz vor dem Ziel", text: "Jetzt treibt das Fass schräg: In jedem Takt wechselt es eine Bahn weiter. Es ist schon fast da. Gib aus, auf welcher Bahn es ankommt, noch bevor es da ist.",
      tipps: ["Die Richtung ist 1, wenn das Fass nach unten treibt, und −1, wenn es nach oben treibt.", "Ein Beispiel: Das Fass ist auf Bahn 1, die Richtung ist 1, es braucht noch 2 Takte. Dann kommt es auf Bahn 1 + 1 · 2 an, also auf Bahn 3.", "Gib aus: Bahn des Fasses + Richtung des Fasses · Takte bis zum Fass."],
      takte: 2, strecken: [{ faesser: [{ an: 2, start: 2, richtung: 1 }], sagt: 3 }, { faesser: [{ an: 2, start: 3, richtung: -1 }], sagt: 2 }, { faesser: [{ an: 3, start: 1, richtung: -1 }], sagt: 0 }],
    },
    {
      titel: "Wo kommt es an?", text: "Dieses Fass ist weiter weg und prallt unterwegs am Ufer ab. Fahren musst du noch nicht. Rechne aus und gib aus, auf welcher Bahn es am Greifer ankommt.",
      tipps: ["Spiele es auf Papier nach: Bahn 3, Richtung nach unten, noch 5 Takte. Wo kommt das Fass an?", "Rechne mit zwei Variablen. Am Anfang ist b die Bahn des Fasses und r seine Richtung. In jedem Takt wird b um r größer. Bei Bahn 0 wird r zu 1, bei Bahn 4 zu −1.", "Eine Zählschleife macht das so oft, wie noch Takte bis zum Fass sind. Danach gib b aus."],
      takte: 3, strecken: [{ faesser: [{ an: 7, start: 0, richtung: 1 }], sagt: 1 }, { faesser: [{ an: 7, start: 3, richtung: 1 }], sagt: 4 }, { faesser: [{ an: 6, start: 3, richtung: -1 }], sagt: 2 }],
    },
    {
      titel: "Fässer im Zickzack", text: "Vier Fässer im Zickzack. Rechne für jedes aus, wo es ankommt, und sei vorher dort.",
      tipps: ["Du kennst beide Teile. Das Programm für gerade Fässer steht schon da, die Rechnung aus „Wo kommt es an?“ baust du dazu.", "Baue aus der Rechnung einen eigenen Befehl „Treffpunkt“. Statt b auszugeben, gibt er b mit „gib zurück“ an dein Programm.", "Im Programm für gerade Fässer steht „fahre zu Bahn (Bahn des Fasses)“. Setze dort „Treffpunkt“ ein."],
      takte: 46, ziel: { fass: 4 }, weiter: "haken-1", strecken: [
        { faesser: [{ an: 9, start: 0, richtung: 1 }, { an: 20, start: 3, richtung: 1 }, { an: 31, start: 2, richtung: -1 }, { an: 42, start: 4, richtung: -1 }] },
        { faesser: [{ an: 9, start: 2, richtung: 1 }, { an: 20, start: 1, richtung: -1 }, { an: 31, start: 4, richtung: -1 }, { an: 42, start: 3, richtung: -1 }] },
      ],
    },
    {
      titel: "Fässer und Holz", text: "Zurück im freien Fluss: Schaffe in 100 Takten drei Fässer und nebenbei sechs Stämme.",
      tipps: ["Im freien Fluss soll dein Programm nie aufhören. Welche Schleife passt außen?", "Fässer sind selten. Dazwischen wartest du nur. Was könntest du in dieser Zeit tun?", "Ersetze jedes „warte“: Wenn Holz am Greifer ist, greife, sonst warte 1 Takt."],
      takte: 100, strecken: [], fluss: { fass: 3, holz: 6 }, weiter: "haken-4",
    },
  ]),
  ...gruppe("uhr", "steg", [
    {
      titel: "Die Bugwelle", text: "Ein Dampfer zieht seine Kreise. Immer wenn die Uhr eine Zahl aus der Fünferreihe zeigt, schlägt eine Welle an den Greifer. Dann lieber warten!",
      tipps: ["Bei 5, 10, 15, 20 kommt die Welle. Was haben diese Zahlen gemeinsam, wenn du durch 5 teilst?", "Der Rest beim Teilen durch 5 ist dann 0. „Rest“ findest du im Block unter „Rechnen“, im Menü neben + und −.", "Wiederhole 20 mal: Wenn (Uhr Rest 5) = 0, warte 1 Takt, sonst greife."],
      takte: 21, bloecke: 4, strecken: [0, 3, 46].map((uhr) => ({ uhr, welle: 5, fluss: { 2: "HHHHHHHHHHHHHHHHHHHH" }, })),
    },
    {
      titel: "Welle, Holz und Glas", text: "Jetzt kommt die Welle alle vier Takte, und es treiben Stämme und Flaschen vorbei. Fang alles, was nicht in der Welle liegt.",
      tipps: ["Zuerst die Frage nach der Welle. Alles andere kommt danach.", "Im „sonst“ steckt die Frage nach Holz oder Glas.", "Wenn (Uhr Rest 4) = 0: warte. Sonst: Wenn eine Flasche da ist, fische, sonst greife."],
      takte: 21, bloecke: 6, weiter: "uhr-1", strecken: [
        ...[1, 6, 47].map((uhr) => ({ uhr, welle: 4, fluss: { 2: "HFHFFHHHFHFFHFHHFHFF" } })),
      ],
    },
  ]),
  ...gruppe("steg2", "steg2", [
    {
      titel: "Zu zweit", text: "Teile die Arbeit auf. Beide Greifer zusammen sollen in 100 Takten 22 Stämme und 13 Flaschen fangen.",
      tipps: ["Was der obere Greifer fängt, kommt unten nicht mehr an. Zwei gleiche Programme stören sich also.", "Gib jedem Greifer seine eigenen Bahnen. Der untere bekommt dein Programm aus „Ohne Ende“ und arbeitet rund um die Mitte.", "Der obere Greifer fährt zuerst auf Bahn 1 und wechselt nur zwischen Bahn 1 und Bahn 0. Das Fernrohr sagt ihm, wann sich der Wechsel lohnt."],
      takte: 100, strecken: [], fluss: { holz: 22, flasche: 13 },
    },
  ]),
  ...gruppe("werkbank", "werkbank", [
    {
      titel: "Kleine Schlösser", text: "Drei Kisten, jedes Schloss hat eine Zahl von 1 bis 8. Probiere der Reihe nach, bis es klickt.",
      tipps: ["Eine Variable merkt sich, welche Zahl als Nächstes dran ist. Fang mit 1 an.", "Nach jedem Versuch fragst du: offen? Dann beginnt die nächste Kiste wieder bei 1.", "Solange Kisten da sind: probiere n. Wenn offen, setze n auf 1, sonst ändere n um 1."],
      takte: 26, bloecke: 7, ziel: { messing: 3 }, strecken: [{ schloesser: [{ max: 8, zahl: 5 }, { max: 8, zahl: 2 }, { max: 8, zahl: 8 }] }, { schloesser: [{ max: 8, zahl: 7 }, { max: 8, zahl: 6 }, { max: 8, zahl: 1 }] }],
    },
    {
      titel: "In großen Sprüngen", text: "Jetzt gehen die Zahlen bis 30, und nach zwölf falschen Zahlen klemmt das Schloss für immer. Das Schloss verrät dir aber, ob deine Zahl zu klein war.",
      tipps: ["Durchzählen dauert zu lange. Springe in Fünferschritten: 5, 10, 15 …", "Solange die Zahl zu klein war, springst du weiter. Bist du zu weit, gehst du in Einerschritten zurück.", "Probiere n = 5. Solange zu klein: ändere n um 5 und probiere. Danach, solange nicht offen: ändere n um −1 und probiere."],
      takte: 36, ziel: { messing: 3 }, strecken: [{ schloesser: [{ max: 30, zahl: 23 }, { max: 30, zahl: 8 }, { max: 30, zahl: 30 }] }, { schloesser: [{ max: 30, zahl: 14 }, { max: 30, zahl: 26 }, { max: 30, zahl: 3 }] }],
    },
    {
      titel: "Halbe Schritte", text: "Schlösser von 1 bis 15, aber wenig Zeit. Fang in der Mitte an und mache deine Schritte immer halb so groß.",
      tipps: ["Die Mitte ist 8. Ist sie zu klein, sind nur noch 9 bis 15 möglich, und davon ist 12 die Mitte: 4 mehr. Danach sind die Schritte 2 und 1.", "Zwei Variablen: n ist die nächste Zahl, schritt ist die Schrittweite. Am Anfang ist n gleich 8 und schritt gleich 4.", "Probiere n. Solange nicht offen: Wenn zu klein, setze n auf n + schritt, sonst auf n − schritt. Halbiere schritt und probiere wieder."],
      takte: 13, ziel: { messing: 3 }, strecken: [{ schloesser: [{ max: 15, zahl: 11 }, { max: 15, zahl: 2 }, { max: 15, zahl: 13 }] }, { schloesser: [{ max: 15, zahl: 7 }, { max: 15, zahl: 15 }, { max: 15, zahl: 6 }] }, { schloesser: [{ max: 15, zahl: 12 }, { max: 15, zahl: 10 }, { max: 15, zahl: 1 }] }, { schloesser: [{ max: 15, zahl: 14 }, { max: 15, zahl: 9 }, { max: 15, zahl: 11 }] }, { schloesser: [{ max: 15, zahl: 7 }, { max: 15, zahl: 2 }, { max: 15, zahl: 4 }] }],
    },
    {
      titel: "Bis 63", text: "Die Schlösser im freien Fluss gehen bis 63, und nach zwölf falschen Zahlen klemmen sie. Mit welcher Zahl fängst du jetzt an, und mit welchem Schritt?",
      tipps: ["Am Programm selbst ändert sich nichts. Nur die beiden Anfangswerte passen nicht mehr.", "Die Mitte von 1 bis 63 ist 32.", "Setze n auf 32 und schritt auf 16."],
      takte: 19, ziel: { messing: 3 }, weiter: "werkbank-3", strecken: [{ schloesser: [{ max: 63, zahl: 37 }, { max: 63, zahl: 58 }, { max: 63, zahl: 3 }] }, { schloesser: [{ max: 63, zahl: 63 }, { max: 63, zahl: 31 }, { max: 63, zahl: 44 }] }, { schloesser: [{ max: 63, zahl: 12 }, { max: 63, zahl: 17 }, { max: 63, zahl: 4 }] }],
    },
  ]),
  ...gruppe("tresor", "werkbank", [
    {
      titel: "Tausend Möglichkeiten", text: "Ein Schloss geht jetzt bis 1023, das nächste nur bis 63. Reichen zwölf Versuche auch für das große? Dein Programm soll beide knacken.",
      tipps: ["512, 256, 128, 64 … Zähle, wie oft du halbieren kannst, bis der Schritt bei 1 ist.", "Der Block „höchste Zahl am Schloss“ verrät dir vorher, welches Schloss dran ist.", "Die Mitte ist (höchste Zahl am Schloss + 1) ÷ 2. Der erste Schritt ist halb so groß wie n."],
      takte: 40, ziel: { messing: 4 }, weiter: "werkbank-4", strecken: [{ schloesser: [{ max: 1023, zahl: 713 }, { max: 63, zahl: 9 }, { max: 1023, zahl: 42 }, { max: 63, zahl: 50 }] }, { schloesser: [{ max: 63, zahl: 61 }, { max: 1023, zahl: 1023 }, { max: 1023, zahl: 388 }, { max: 63, zahl: 1 }] }],
    },
  ]),
  ...gruppe("zettel", "werkbank", [
    {
      titel: "Nur der Buchstabe", text: "Auf jedem Zettel stehen eine 1 und ein Buchstabe. 1H heißt einfach H. Lies alle drei Zettel vor, aber ohne die 1.",
      tipps: ["„Text auf dem Zettel“ gibt dir den ganzen Text, zum Beispiel 1H. Mit „in … von … bis vor …“ schneidest du ein Stück heraus.", "Gezählt wird ab 0: An Stelle 0 steht die 1, an Stelle 1 der Buchstabe.", "Der Buchstabe steckt also von 1 bis vor 2. Solange Zettel da sind: Lies dieses Stück vor."],
      takte: 8, bloecke: 4, ziel: { plan: 3 }, strecken: [{ post: ["1H", "1N", "1S"] }, { post: ["1B", "1R", "1H"] }],
    },
    {
      titel: "Eine Ziffer, ein Buchstabe", text: "Jetzt sagt die Ziffer, wie oft der Buchstabe kommt: 4H heißt HHHH. Lies alle drei Zettel richtig vor.",
      tipps: ["Eine Variable lang sammelt den ganzen Text. Am Anfang ist sie leer.", "Wenn du zwei Texte mit + verbindest, hängen sie aneinander. So wird lang immer länger.", "Setze lang auf einen leeren Text. Wiederhole so oft, wie die Ziffer sagt: setze lang auf lang + Buchstabe. „Zahl aus …“ macht aus der Ziffer eine Zahl."],
      takte: 8, bloecke: 10, ziel: { plan: 3 }, weiter: "zettel-1", strecken: [{ post: ["4H", "7N", "2S"] }, { post: ["1B", "9R", "5H"] }],
    },
    {
      titel: "Lange Zettel", text: "Jetzt stehen mehrere Paare auf einem Zettel: 3H2N heißt HHHNN.",
      tipps: ["Du kannst ein Paar schon übersetzen. Jetzt kommen mehrere hintereinander.", "Eine Zählschleife springt in Zweierschritten durch den Text: 0, 2, 4 …", "Die Ziffer steckt von i bis vor i + 1, der Buchstabe von i + 1 bis vor i + 2. Gezählt wird bis vor die Länge des Textes."],
      takte: 8, bloecke: 10, ziel: { plan: 3 }, weiter: "zettel-2", strecken: [{ post: ["3H2N", "1S9B4H", "5R"] }, { post: ["2N1H", "6S", "1B2R3H4N"] }],
    },
  ]),
  ...gruppe("saege", "werkbank", [
    {
      titel: "Eine Wand", text: "Der Schiffbauer bestellt eine Wand. Sie besteht aus zwei Brettern und einem Nagel. Baue zuerst die Zutaten, dann die Wand.",
      tipps: ["Die Werkbank baut nur, was sie aus dem Lager nehmen kann. Fertige Bretter liegen dort noch nicht.", "Ein Block „baue“ macht genau ein Teil.", "Baue Brett, baue Brett, baue Nagel, baue Wand."],
      takte: 5, ziel: { baugruppe: 1 }, strecken: [{ bestellungen: ["Wand"], lager: { holz: 6, messing: 2 } }],
    },
    {
      titel: "Nach Rezept", text: "Jedes Mal bestellt der Schiffbauer etwas anderes. Lies im Rezeptbuch nach, welche Zutaten du bauen musst.",
      tipps: ["Die Liste „zutaten“ liegt schon da. Das erste Stück darin hat die Nummer 0.", "Eine Zählschleife geht die Liste durch, von 0 bis vor die Länge der Liste.", "In jeder Runde: baue die Zutat an Stelle i. Nach der Schleife: baue das bestellte Teil."],
      takte: 6, bloecke: 7, anfang: "zutaten = rezept(bestellung())", ziel: { baugruppe: 1 }, strecken: ([["Wand", 4], ["Rad", 3], ["Mast", 6]] as const).map(([teil, holz]) => ({ bestellungen: [teil], lager: { holz, messing: 1 } })),
    },
    {
      titel: "Aus Holz oder aus Teilen", text: "Vier Bestellungen. Manche Zutaten sind schon Rohstoff: Holz und Messing kann man nicht bauen, sie liegen im Lager.",
      tipps: ["Woran erkennst du einen Rohstoff? Sein Rezept ist leer, die Liste hat die Länge 0.", "Baue eine Zutat nur, wenn die Länge ihrer Zutatenliste größer als 0 ist.", "Dein Programm von eben kommt in „wiederhole 4 mal“. Um „baue die Zutat“ herum kommt das „wenn“."],
      takte: 18, bloecke: 10, ziel: { baugruppe: 4 }, weiter: "saege-2", strecken: [{ bestellungen: ["Brett", "Wand", "Nagel", "Rahmen"], lager: { holz: 40, messing: 10 } }, { bestellungen: ["Mast", "Balken", "Rad", "Brett"], lager: { holz: 40, messing: 10 } }],
    },
    {
      titel: "Teile aus Teilen aus Teilen", text: "Ein Mastkorb braucht einen Mast, der Mast braucht Balken, der Balken braucht Holz. Schreibe einen Befehl, der jedes Teil bauen kann.",
      tipps: ["Um den Mastkorb zu bauen, brauchst du einen Mast. Wer baut den Mast? Derselbe Befehl!", "Dein Befehl „baue komplett [teil]“ geht die Zutaten durch. Jede Zutat baut er zuerst mit sich selbst.", "Ist die Zutatenliste leer, tut der Befehl nichts. Sonst baut er erst jede Zutat komplett und dann das Teil selbst. Dein Programm ruft ihn zweimal mit dem bestellten Teil auf."],
      takte: 34, bloecke: 12, ziel: { baugruppe: 2 }, weiter: "saege-3", strecken: [{ bestellungen: ["Mastkorb", "Kombüse"], lager: { holz: 80, messing: 20 } }, { bestellungen: ["Ladekran", "Ruderhaus"], lager: { holz: 80, messing: 20 } }],
    },
  ]),
  ...gruppe("floss", "floss", [
    {
      titel: "Immer geradeaus", text: "Sechs Plätze in einer Reihe, durchnummeriert von 0 bis 5. Mal liegt der Bernstein rechts, mal links.",
      tipps: ["Dein Platz und der Platz mit Bernstein sind zwei Zahlen. Vergleiche sie.", "Ist die Zahl des Ziels größer, fahre zu deinem Platz + 1, sonst zu deinem Platz − 1.", "Wiederhole das, solange dein Platz nicht der Platz mit dem Bernstein ist."],
      takte: 6, ziel: { bernstein: 1 }, strecken: [{ kanaele: kanal(6, 1, "0 1 2 3 4 5", 0, [5]) }, { kanaele: kanal(6, 1, "0 1 2 3 4 5", 4, [1]) }],
    },
    {
      titel: "Ein Weg mit Kurven", text: "Die Plätze bilden einen einzigen langen Weg, aber die Nummern sind durcheinander. Fahre immer weiter, nie zurück.",
      tipps: ["„Nachbarn von Platz …“ gibt dir eine Liste. Hier stehen höchstens zwei darin: einer vor dir, einer hinter dir.", "Merke dir in einer Variable vorher, von welchem Platz du kommst. Am Anfang ist sie −1.", "Nimm den ersten Nachbarn der Liste. Ist das der Platz, von dem du kommst, nimm den zweiten."],
      takte: 11, ziel: { bernstein: 1 }, strecken: [{ kanaele: kanal(4, 3, "0 1 5 4 8 9 10 6 2 3 7 11", 0, [11]) }, { kanaele: kanal(4, 3, "0 1 5 4 8 9 10 6 2 3 7 11", 11, [0]) }],
    },
    {
      titel: "Im Labyrinth", text: "Nicht jeder Platz ist mit jedem verbunden. Finde den Bernstein irgendwie. Für jede Suche hast du viel Zeit.",
      tipps: ["Die Liste besuche ist schon da: zwölf Nullen, für jeden Platz eine. Dort zählst du mit, wie oft du wo warst.", "Fahre immer zu dem Nachbarn, bei dem du am seltensten warst. So kommst du überall einmal hin.", "Setze wahl auf den ersten Nachbarn. Gehe dann alle Nachbarn durch: Ist dort besuche kleiner als bei wahl, wird er die neue wahl."],
      takte: 60, bloecke: 20, anfang: "besuche = []\nfor i in range(0, 12):\n    besuche.append(0)\n", ziel: { bernstein: 2 }, strecken: [{ kanaele: kanal(4, 3, "0 1 2 3 7,1 5 4 8 9,2 6 10 11", 0, [9, 7]) }, { kanaele: kanal(4, 3, "0 4 8 9 10,4 5 6 2 1,6 7 3,7 11", 10, [1, 11]) }],
    },
    {
      titel: "Der kürzeste Weg", text: "Jetzt ist die Zeit knapp: Nur auf dem jeweils kürzesten Weg schaffst du alle drei Funde.",
      tipps: ["Der Befehl „Entfernungen ab“ ist schon da. Er gibt dir eine Liste: Wie viele Fahrten ist jeder Platz vom Bernstein entfernt?", "Von deinen Nachbarn ist immer einer näher am Bernstein als du. Dorthin musst du.", "Wie im Labyrinth: Setze wahl auf den ersten Nachbarn und suche den mit der kleinsten Entfernung. Nach jedem Fund liegt der Bernstein woanders, also rechne in jeder Runde neu."],
      takte: 12, bloecke: 30, anfang: ENTFERNUNGEN, ziel: { bernstein: 3 }, strecken: [{ kanaele: kanal(4, 3, "0 1 2 3 7 11 10,0 4 8 9 10,5 6,1 5,6 10", 0, [10, 3, 8]) }, { takte: 11, kanaele: kanal(4, 3, "0 4 5 6 7 3,4 8 9 10 11 7,1 2 3,0 1", 11, [1, 8, 7]) }],
    },
  ]),
  ...gruppe("seekarte", "floss", [
    {
      titel: "Doppelt so viele Plätze", text: "Die Karte hat jetzt 24 Plätze statt 12. Schaffe 20 Bernstein in 100 Takten. Was musst du an deinem Programm ändern?",
      tipps: ["Steht die Zahl der Plätze irgendwo fest in deinem Programm? Es sind jetzt 24 statt 12.", "Eine Liste darf länger sein, als du brauchst.", "Ersetze jede feste 12 durch 24. Dann findet dein Programm auch hier den kürzesten Weg."],
      takte: 100, strecken: [], fluss: { bernstein: 20 }, weiter: "floss-4",
    },
  ]),
];

function wegweiser(folge: string): AuftragStrecke {
  const zeit = (z: string, dazu: number) => [...folge].flatMap((c, i) => (c === z ? [i * 4 + dazu] : []));
  return { fluss: { 2: bei({ F: zeit("F", 0), H: zeit("H", 0) }), 3: bei({ H: zeit("F", 2) }), 1: bei({ H: zeit("H", 2) }) } };
}
function obenUnten(folge: string): AuftragStrecke {
  const zeit = (z: string) => [...folge].flatMap((c, i) => (c === z ? [i * 3 + 1] : []));
  return { fluss: { 1: bei({ H: zeit("O") }), 3: bei({ H: zeit("U") }) } };
}

export const auftrag = (id: string | null | undefined): Auftrag | undefined => AUFTRAEGE.find((a) => a.id === id);
export const auftraegeVon = (ausbau: string): Auftrag[] => AUFTRAEGE.filter((a) => a.ausbau === ausbau);
/** Fehlt zu diesem Ausbau noch ein Auftrag? */
export const hatOffene = (geschafft: readonly string[]) => (ausbau: string): boolean => auftraegeVon(ausbau).some((a) => !geschafft.includes(a.id));

/** Ziel einer Strecke: eigenes, das des Auftrags oder alles Holz und alle Flaschen */
export function zielVon(a: Auftrag, s: AuftragStrecke): Partial<Lager> {
  if (s.ziel ?? a.ziel) return (s.ziel ?? a.ziel)!;
  // Was in der Bugwelle liegt, ist verloren.
  const alles = Object.values(s.fluss ?? {}).flatMap((bahn) => [...bahn].filter((_, t) => !s.welle || ((s.uhr ?? 0) + t) % s.welle !== 0));
  const zahl = (z: string) => alles.filter((x) => x === z).length;
  return { ...(zahl("H") ? { holz: zahl("H") } : {}), ...(zahl("F") ? { flasche: zahl("F") } : {}) };
}
