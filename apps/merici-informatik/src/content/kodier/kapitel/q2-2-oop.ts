/**
 * Q2, Kapitel 2 Objektorientierte Programmierung (Unterkapitel q2-2-1 Klasse und Objekt, q2-2-2 Klassendiagramm,
 * q2-2-3 Parameter und Rückgabe, q2-2-4 Lokal und global, q2-2-5 Datentypen und Referenzen).
 *
 * Je Unterkapitel 6 bis 7 Übungen: Erarbeitung zuerst (Info-Kasten, leichte Frage), dann geführt vor frei. Sprache: Python.
 * Die Lösungen entstehen im Generator aus einer kleinen eigenen Rechnung; der Test (server/tests/kodier-q2-2.test.ts)
 * führt die Programme mit python3 aus und vergleicht. Kontexte: Konto, Spielfigur, Tamagotchi, Lampe, Buch, Aufzug.
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_KLASSE = "q2-2-1";
const ORT_DIAGRAMM = "q2-2-2";
const ORT_PARAM = "q2-2-3";
const ORT_LOKAL = "q2-2-4";
const ORT_REF = "q2-2-5";

// ---------------------------------------------------------------------------
// Bausteine

interface Wahl {
  anzeige: Anzeige;
  text: string;
  hinweis?: string;
  fehlercode?: string;
  richtig?: boolean;
}
function wahlOptionen(z: Zufall, liste: readonly Wahl[], mischen = true) {
  const m = mischen ? z.mischen(liste) : [...liste];
  const optionen = m.map((w, i) => ({
    id: `o${i}`,
    anzeige: w.anzeige,
    text: w.text,
    ...(w.hinweis ? { hinweis: w.hinweis } : {}),
    ...(w.fehlercode ? { fehlercode: w.fehlercode } : {}),
  }));
  const richtige = m.flatMap((w, i) => (w.richtig ? [`o${i}`] : []));
  return { optionen, richtige };
}
const textWahl = (text: string, extra: Omit<Wahl, "anzeige" | "text"> = {}): Wahl => ({ anzeige: { art: "text", text }, text, ...extra });
const codeWahl = (zeilen: readonly string[] | string, text: string, extra: Omit<Wahl, "anzeige" | "text"> = {}): Wahl => ({ anzeige: code(zeilen), text, ...extra });
const zelle = (wert: string | number): KZelle => ({ erwartet: [String(wert)] });

/** Python-Text; `zeilen` als Liste oder fertiger Text, `markiert` mit Zeilennummern ab 1 */
function code(zeilen: readonly string[] | string, markiert?: readonly number[]): Anzeige {
  const text = typeof zeilen === "string" ? zeilen : zeilen.join("\n");
  return { art: "code", sprache: "python", text, ...(markiert ? { markiert } : {}) };
}
const codeKarte = (text: string): Anzeige => ({ art: "code", sprache: "python", text, zeilennummern: false });
const wertText = (c: KZelle): string => (typeof c === "string" ? c : c.erwartet[0]);

// ---------------------------------------------------------------------------
// Kontexte: Klassen aus dem Alltag, je mit einem ganzzahligen Hauptattribut, einem zweiten Attribut und drei Methoden

type Meth = "plus" | "minus" | "reset";
interface Kontext {
  klasse: string;
  haupt: string;
  /** anderer Name für dasselbe Attribut (Ablenker) */
  haupt2: string;
  hauptText: string;
  zweit: { name: string; typ: "str" | "bool"; text: string; wert: string; typFalsch: readonly [string, string] };
  obj: readonly [string, string, string];
  plus: { name: string; param: string };
  minus: { name: string; param: string };
  reset: string;
  /** Wie die Beschreibung die drei Methoden nennt (nach „Man kann“) */
  faehig: { plus: string; minus: string; reset: string };
  /** Methode, die die Beschreibung nicht nennt */
  erfunden: string;
  start: readonly [number, number];
}

const KONTEXTE: readonly Kontext[] = [
  {
    klasse: "Konto",
    haupt: "stand",
    haupt2: "guthaben",
    hauptText: "den Kontostand in ganzen Euro",
    zweit: { name: "inhaber", typ: "str", text: "den Namen der Inhaberin", wert: '"Lea"', typFalsch: ["int", "bool"] },
    obj: ["giro", "spar", "bonus"],
    plus: { name: "einzahlen", param: "betrag" },
    minus: { name: "abheben", param: "betrag" },
    reset: "leeren",
    faehig: { plus: "Geld einzahlen", minus: "Geld abheben", reset: "das Konto leeren" },
    erfunden: "kontoauszug_drucken()",
    start: [20, 90],
  },
  {
    klasse: "Spielfigur",
    haupt: "leben",
    haupt2: "energie",
    hauptText: "die Lebenspunkte als ganze Zahl",
    zweit: { name: "name", typ: "str", text: "den Namen der Figur", wert: '"Ole"', typFalsch: ["int", "bool"] },
    obj: ["held", "zwerg", "magier"],
    plus: { name: "heilen", param: "punkte" },
    minus: { name: "treffer", param: "schaden" },
    reset: "besiegen",
    faehig: { plus: "die Figur heilen", minus: "einen Treffer einstecken", reset: "die Figur besiegen" },
    erfunden: "fliegen()",
    start: [10, 40],
  },
  {
    klasse: "Tamagotchi",
    haupt: "hunger",
    haupt2: "appetit",
    hauptText: "den Hunger als ganze Zahl",
    zweit: { name: "name", typ: "str", text: "den Namen", wert: '"Mila"', typFalsch: ["int", "bool"] },
    obj: ["tama", "pixel", "kugel"],
    plus: { name: "hungern", param: "stunden" },
    minus: { name: "fuettern", param: "portion" },
    reset: "saettigen",
    faehig: { plus: "es hungern lassen", minus: "es füttern", reset: "es sättigen" },
    erfunden: "singen()",
    start: [5, 30],
  },
  {
    klasse: "Lampe",
    haupt: "helligkeit",
    haupt2: "licht",
    hauptText: "die Helligkeit in Stufen",
    zweit: { name: "an", typ: "bool", text: "ob sie eingeschaltet ist", wert: "True", typFalsch: ["int", "str"] },
    obj: ["tisch", "decke", "bett"],
    plus: { name: "heller", param: "stufen" },
    minus: { name: "dunkler", param: "stufen" },
    reset: "ausschalten",
    faehig: { plus: "sie heller stellen", minus: "sie dunkler stellen", reset: "sie ausschalten" },
    erfunden: "blinken()",
    start: [4, 30],
  },
  {
    klasse: "Buch",
    haupt: "seite",
    haupt2: "lesezeichen",
    hauptText: "die aufgeschlagene Seite",
    zweit: { name: "ausgeliehen", typ: "bool", text: "ob es ausgeliehen ist", wert: "False", typFalsch: ["str", "int"] },
    obj: ["roman", "atlas", "comic"],
    plus: { name: "blaettern", param: "anzahl" },
    minus: { name: "zurueck", param: "anzahl" },
    reset: "zumachen",
    faehig: { plus: "vorwärts blättern", minus: "rückwärts blättern", reset: "es zumachen" },
    erfunden: "vorlesen()",
    start: [12, 80],
  },
  {
    klasse: "Aufzug",
    haupt: "etage",
    haupt2: "stockwerk",
    hauptText: "die aktuelle Etage",
    zweit: { name: "tuer_offen", typ: "bool", text: "ob die Tür offen ist", wert: "False", typFalsch: ["str", "int"] },
    obj: ["links", "rechts", "mitte"],
    plus: { name: "hoch", param: "etagen" },
    minus: { name: "runter", param: "etagen" },
    reset: "zum_erdgeschoss",
    faehig: { plus: "nach oben fahren", minus: "nach unten fahren", reset: "ihn ins Erdgeschoss schicken" },
    erfunden: "alarm_ausloesen()",
    start: [3, 12],
  },
];

/** Zeilen einer Klasse: Konstruktor mit einem oder zwei Attributen, dazu die gewählten Methoden */
function klassenZeilen(k: Kontext, o: { zweit?: boolean; methoden?: readonly Meth[] } = {}): string[] {
  const attrs = o.zweit ? [k.haupt, k.zweit.name] : [k.haupt];
  const z = [`class ${k.klasse}:`, `    def __init__(self, ${attrs.join(", ")}):`, ...attrs.map((a) => `        self.${a} = ${a}`)];
  for (const m of o.methoden ?? []) {
    z.push("");
    if (m === "plus") z.push(`    def ${k.plus.name}(self, ${k.plus.param}):`, `        self.${k.haupt} += ${k.plus.param}`);
    else if (m === "minus") z.push(`    def ${k.minus.name}(self, ${k.minus.param}):`, `        self.${k.haupt} -= ${k.minus.param}`);
    else z.push(`    def ${k.reset}(self):`, `        self.${k.haupt} = 0`);
  }
  return z;
}
const erzeuge = (k: Kontext, obj: string, start: number, zweit = false): string => `${obj} = ${k.klasse}(${start}${zweit ? `, ${k.zweit.wert}` : ""})`;
const methodeName = (k: Kontext, m: Meth): string => (m === "plus" ? k.plus.name : m === "minus" ? k.minus.name : k.reset);

interface Aufruf {
  m: Meth;
  wert: number;
}
const aufrufText = (k: Kontext, obj: string, a: Aufruf): string => `${obj}.${methodeName(k, a.m)}(${a.m === "reset" ? "" : a.wert})`;
function wende(s: number, a: Aufruf): number {
  return a.m === "plus" ? s + a.wert : a.m === "minus" ? s - a.wert : 0;
}
/** Zufällige Aufrufe, der Wert bleibt immer positiv; ein Zurücksetzen steht nie ganz am Ende und nie ganz am Anfang */
function zufallsAufrufe(z: Zufall, start: number, n: number, resetErlaubt: boolean): Aufruf[] {
  const r: Aufruf[] = [];
  let s = start;
  for (let i = 0; i < n; i++) {
    let m: Meth = resetErlaubt && i < n - 1 && i > 0 && z.int(0, 2) === 0 ? "reset" : z.pick(["plus", "minus"] as const);
    if (m === "minus" && s < 3) m = "plus";
    const a: Aufruf = m === "reset" ? { m, wert: 0 } : m === "plus" ? { m, wert: z.int(2, 9) } : { m, wert: z.int(1, Math.min(9, s - 1)) };
    r.push(a);
    s = wende(s, a);
  }
  return r;
}
const gebrauchte = (liste: readonly Aufruf[]): Meth[] => (["plus", "minus", "reset"] as const).filter((m) => liste.some((a) => a.m === m));

// ===========================================================================
// q2-2-1 Klasse und Objekt

// ---------------------------------------------------------------------------
// S: Welcher Begriff gehört zur markierten Zeile? (Erarbeitung)

export const Q2_KLASSE_BEGRIFFE_ID = "q2-klasse-begriffe";

type Begriff = "klasse" | "konstruktor" | "attribut" | "methode" | "objekt" | "aufruf";
const BEGRIFF_NAME: Record<Begriff, string> = {
  klasse: "Klasse",
  konstruktor: "Konstruktor",
  attribut: "Attribut",
  methode: "Methode",
  objekt: "Objekt erzeugen",
  aufruf: "Methode aufrufen",
};
const BEGRIFF_MERKMAL: Record<Begriff, string> = {
  klasse: "Eine Klasse beginnt mit dem Wort class und dem Klassennamen.",
  konstruktor: "Der Konstruktor heißt immer __init__ und legt die Startwerte fest.",
  attribut: "Ein Attribut steht mit self. davor und bekommt einen Wert zugewiesen.",
  methode: "Eine Methode beginnt mit def, steht in der Klasse und hat self als ersten Parameter.",
  objekt: "Ein Objekt entsteht, wenn der Klassenname mit Klammern aufgerufen und das Ergebnis einer Variablen zugewiesen wird.",
  aufruf: "Beim Aufruf einer Methode steht der Name des Objekts, ein Punkt und der Methodenname mit Klammern.",
};
const BEGRIFF_ERKLAERUNG: Record<Begriff, string> = {
  klasse: "Die Zeile mit class legt die Klasse fest: den Bauplan, nach dem Objekte entstehen.",
  konstruktor: "__init__ ist der Konstruktor. Er läuft einmal, wenn ein Objekt entsteht, und setzt die Startwerte.",
  attribut: "self.%A% ist ein Attribut: eine Eigenschaft, die jedes Objekt für sich speichert.",
  methode: "Eine Zeile mit def in der Klasse ist eine Methode: eine Fähigkeit, die jedes Objekt der Klasse hat.",
  objekt: "Hier entsteht ein Objekt der Klasse. Es bekommt seine eigenen Startwerte und wird unter dem Namen links gemerkt.",
  aufruf: "Hier wird eine Methode des Objekts aufgerufen. Das Objekt vor dem Punkt führt sie aus.",
};

export function q2KlasseBegriffe(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const obj = z.pick(k.obj);
  const start = z.int(k.start[0], k.start[1]);
  const kopfZeilen = klassenZeilen(k, { methoden: ["plus"] });
  const zeilen = [...kopfZeilen, "", erzeuge(k, obj, start), `${obj}.${k.plus.name}(${z.int(2, 9)})`];
  const nummer: Record<Begriff, number> = { klasse: 1, konstruktor: 2, attribut: 3, methode: 5, objekt: kopfZeilen.length + 2, aufruf: kopfZeilen.length + 3 };
  const alle = Object.keys(BEGRIFF_NAME) as Begriff[];
  const ziel = z.pick(alle);
  const andere = z.auswahl(alle.filter((b) => b !== ziel), 3);
  const { optionen, richtige } = wahlOptionen(z, [
    textWahl(BEGRIFF_NAME[ziel], { richtig: true }),
    ...andere.map((b) => textWahl(BEGRIFF_NAME[b], { hinweis: `Prüfe die markierte Zeile noch einmal. ${BEGRIFF_MERKMAL[b]}`, fehlercode: `oop-begriff-${b}` })),
  ]);
  return {
    id: Q2_KLASSE_BEGRIFFE_ID,
    seed,
    format: "S",
    ...kopf(ORT_KLASSE),
    titel: "Begriffe der Klasse erkennen",
    auftrag: "Welcher Begriff gehört zur markierten Zeile?",
    info: {
      titel: "Klasse und Objekt",
      absaetze: [
        "Eine Klasse ist ein Bauplan. Sie legt fest, welche Eigenschaften (Attribute) und welche Fähigkeiten (Methoden) ihre Objekte haben. Ein Objekt entsteht nach diesem Bauplan.",
        "Der Konstruktor __init__ läuft, wenn ein Objekt entsteht, und setzt die Startwerte der Attribute. self meint das Objekt selbst: self.helligkeit ist die Helligkeit genau dieses Objekts.",
      ],
      anzeige: code(["class Lampe:", "    def __init__(self, helligkeit):", "        self.helligkeit = helligkeit", "", "    def heller(self, stufen):", "        self.helligkeit += stufen", "", "tisch = Lampe(3)", "tisch.heller(2)"]),
    },
    tipps: [
      "Lies die markierte Zeile und frage dich: Steht sie in der Klasse oder außerhalb davon?",
      "Achte auf die Schlüsselwörter und auf self: class, def, __init__, self. und ein Punkt hinter einem Objektnamen haben je eine feste Bedeutung.",
      "Einer der Begriffe gehört zu einer Zeile mit def, und der Name __init__ ist etwas Besonderes. Zeilen außerhalb der Klasse erzeugen Objekte oder rufen Methoden auf.",
    ],
    erklaerung: BEGRIFF_ERKLAERUNG[ziel].replace("%A%", k.haupt),
    reiz: code(zeilen, [nummer[ziel]]),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// T: Was gibt das Programm aus?

export const Q2_KLASSE_AUSGABE_ID = "q2-klasse-ausgabe";

export function q2KlasseAusgabe(seed: number): AufgabeT {
  const z = zufall(seed);
  for (;;) {
    const k = z.pick(KONTEXTE);
    const obj = z.pick(k.obj);
    const start = z.int(k.start[0], k.start[1]);
    const ops = zufallsAufrufe(z, start, z.int(2, 3), true);
    const ende = ops.reduce(wende, start);
    if (ende === start) continue;
    const zeilen = [...klassenZeilen(k, { methoden: gebrauchte(ops) }), "", erzeuge(k, obj, start), ...ops.map((a) => aufrufText(k, obj, a)), `print(${obj}.${k.haupt})`];
    let s = start;
    const verlauf = ops.map((a) => {
      s = wende(s, a);
      return `Nach ${aufrufText(k, obj, a)} ist ${k.haupt} gleich ${s}.`;
    });
    return {
      id: Q2_KLASSE_AUSGABE_ID,
      seed,
      format: "T",
      ...kopf(ORT_KLASSE),
      titel: "Was gibt das Programm aus?",
      auftrag: "Was gibt das Programm aus? Tippe die Zahl.",
      tipps: [
        "Das Objekt entsteht in der ersten Zeile unter der Klasse. Der Konstruktor gibt dem Attribut den Startwert.",
        "Jeder Aufruf ruft eine Methode der Klasse auf. Sie ändert das Attribut des Objekts, das vor dem Punkt steht.",
        "Verfolge das Attribut Aufruf für Aufruf. Schreibe nach jedem Aufruf den neuen Wert auf. Der letzte Wert wird ausgegeben.",
      ],
      erklaerung: `Das Attribut ${k.haupt} beginnt bei ${start}. Danach:\n${verlauf.join("\n")}`,
      reiz: [code(zeilen)],
      eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
      erwartet: [String(ende)],
      hinweis: "Verfolge das Attribut Aufruf für Aufruf. Beachte, ob eine Methode addiert, subtrahiert oder auf 0 setzt.",
    };
  }
}

// ---------------------------------------------------------------------------
// K: Zustand zweier Objekte nach jedem Aufruf

export const Q2_OBJEKT_ZUSTAND_ID = "q2-objekt-zustand";

export function q2ObjektZustand(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const k = z.pick(KONTEXTE);
    const [o1, o2] = z.auswahl(k.obj, 2);
    const s1 = z.int(k.start[0], k.start[1]);
    const s2 = z.int(k.start[0], k.start[1]);
    if (s1 === s2) continue;
    const stand = [s1, s2];
    const schritte: { obj: number; a: Aufruf }[] = [];
    for (let i = 0; i < 4; i++) {
      const obj = i < 2 ? i : z.int(0, 1);
      const a = zufallsAufrufe(z, stand[obj], 1, false)[0];
      stand[obj] = wende(stand[obj], a);
      schritte.push({ obj, a });
    }
    const namen = [o1, o2];
    const klasseZ = klassenZeilen(k, { methoden: gebrauchte(schritte.map((s) => s.a)) });
    const ersteMain = klasseZ.length + 2;
    const zeilen = [...klasseZ, "", erzeuge(k, o1, s1), erzeuge(k, o2, s2), ...schritte.map((s) => aufrufText(k, namen[s.obj], s.a))];
    const werte = [s1, s2];
    const rows: KZelle[][] = [[`Zeile ${ersteMain + 1}`, String(s1), String(s2)]];
    schritte.forEach((s, i) => {
      werte[s.obj] = wende(werte[s.obj], s.a);
      rows.push([`Zeile ${ersteMain + 2 + i}`, zelle(werte[0]), zelle(werte[1])]);
    });
    return {
      id: Q2_OBJEKT_ZUSTAND_ID,
      seed,
      format: "K",
      ...kopf(ORT_KLASSE),
      titel: "Zustand der Objekte verfolgen",
      auftrag: `Trage ein, welchen Wert ${o1}.${k.haupt} und ${o2}.${k.haupt} nach jeder Zeile haben.`,
      tipps: [
        "Jedes Objekt hat sein eigenes Attribut. Die beiden Objekte wissen nichts voneinander.",
        "Ein Aufruf ändert nur das Objekt, das vor dem Punkt steht. Das andere Objekt behält seinen Wert aus der Zeile davor.",
        "Beginne mit der gegebenen Zeile. Schreibe in jeder Zeile beide Werte auf, auch den, der sich nicht geändert hat.",
      ],
      erklaerung: `Zeile für Zeile:\n${schritte.map((s, i) => `Nach ${aufrufText(k, namen[s.obj], s.a)} hat nur ${namen[s.obj]} einen neuen Wert, nämlich ${wertText(rows[i + 1][1 + s.obj])}.`).join("\n")}`,
      kopf: ["Nach", `${o1}.${k.haupt}`, `${o2}.${k.haupt}`],
      zeilen: rows,
      reiz: code(zeilen),
      hinweis: "Ein Aufruf ändert nur das Objekt vor dem Punkt. Das andere behält seinen Wert.",
    };
  }
}

// ---------------------------------------------------------------------------
// S (mehrere): Welche Aussagen über die Objekte stimmen?

export const Q2_OBJEKTE_UNABHAENGIG_ID = "q2-objekte-unabhaengig";

export function q2ObjekteUnabhaengig(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const k = z.pick(KONTEXTE);
    const [o1, o2] = z.auswahl(k.obj, 2);
    const s1 = z.int(k.start[0], k.start[1]);
    const s2 = z.int(k.start[0], k.start[1]);
    const stand = [s1, s2];
    const schritte: { obj: number; a: Aufruf }[] = [];
    for (let i = 0; i < 3; i++) {
      const obj = i < 2 ? i : z.int(0, 1);
      const a = zufallsAufrufe(z, stand[obj], 1, false)[0];
      stand[obj] = wende(stand[obj], a);
      schritte.push({ obj, a });
    }
    const [v1, v2] = stand;
    // Alle vier Werte verschieden, damit die falschen Aussagen sicher falsch sind
    if (new Set([s1, s2, v1, v2]).size < 4) continue;
    const namen = [o1, o2];
    const klasseZ = klassenZeilen(k, { methoden: gebrauchte(schritte.map((s) => s.a)) });
    const zeilen = [...klasseZ, "", erzeuge(k, o1, s1), erzeuge(k, o2, s2), ...schritte.map((s) => aufrufText(k, namen[s.obj], s.a))];
    const attr = (o: string) => `${o}.${k.haupt}`;
    const relationWahr = z.int(0, 1) === 0;
    const wahre = v1 > v2 ? "größer" : "kleiner";
    const falsche = v1 > v2 ? "kleiner" : "größer";
    const { optionen, richtige } = wahlOptionen(z, [
      textWahl(`${attr(o1)} ist ${v1}`, { richtig: true }),
      textWahl(`${attr(o2)} ist ${v2}`, { richtig: true }),
      textWahl(`${attr(o2)} ist ${v1}`, { hinweis: `Der Wert ${v1} gehört zu ${o1}, nicht zu ${o2}. Jedes Objekt hat sein eigenes Attribut.`, fehlercode: "oop-objekt-verwechselt" }),
      textWahl(`${attr(o1)} ist ${s1}`, { hinweis: `${o1} wurde verändert. Der Startwert ${s1} gilt nur bis zum ersten Aufruf.`, fehlercode: "oop-startwert-statt-ergebnis" }),
      relationWahr
        ? textWahl(`${attr(o1)} ist ${wahre} als ${attr(o2)}`, { richtig: true })
        : textWahl(`${attr(o1)} ist ${falsche} als ${attr(o2)}`, { hinweis: "Rechne beide Endwerte aus und vergleiche sie genau.", fehlercode: "oop-wert-falsch-gerechnet" }),
    ]);
    return {
      id: Q2_OBJEKTE_UNABHAENGIG_ID,
      seed,
      format: "S",
      ...kopf(ORT_KLASSE),
      titel: "Zwei Objekte, zwei Zustände",
      auftrag: "Das Programm ist durchgelaufen. Wähle alle Aussagen, die danach stimmen.",
      tipps: [
        "Verfolge die beiden Objekte getrennt. Ein Aufruf betrifft immer nur das Objekt vor dem Punkt.",
        "Schreibe für jedes Objekt auf, wie sein Attribut nach jedem Aufruf aussieht. Der Startwert gilt nur am Anfang.",
        "Rechne beide Endwerte aus und prüfe dann jede Aussage einzeln gegen diese Werte.",
      ],
      erklaerung: `Am Ende ist ${attr(o1)} gleich ${v1} und ${attr(o2)} gleich ${v2}. Jedes Objekt hat sein eigenes Attribut, die Startwerte waren ${s1} und ${s2}.`,
      reiz: code(zeilen),
      optionen,
      richtig: richtige[0],
      richtigMehrere: richtige,
    };
  }
}

// ---------------------------------------------------------------------------
// O: Eine Klasse zusammensetzen

export const Q2_KLASSE_ORDNEN_ID = "q2-klasse-ordnen";

export function q2KlasseOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const k0 = z.pick(KONTEXTE);
  const k: Kontext = z.int(0, 1) === 0 ? k0 : { ...k0, haupt: k0.haupt2 };
  const meths = z.pick(DIAGRAMM_METHODEN);
  const zeilen = klassenZeilen(k, { methoden: meths }).filter((t) => t !== "");
  const karten = zeilen.map((text, i) => ({ id: `k${i}`, text }));
  let gemischt = z.mischen(karten);
  while (gemischt.every((c, i) => c.text === zeilen[i])) gemischt = z.mischen(karten);
  return {
    id: Q2_KLASSE_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_KLASSE),
    titel: "Eine Klasse zusammensetzen",
    auftrag: `Setze die Klasse ${k.klasse} zusammen: erst der Konstruktor, dann ${meths.map((m) => methodeName(k, m)).join(", dann ")}.`,
    tipps: [
      "Eine Klasse beginnt mit der Zeile class. Darunter stehen eingerückt die Methoden.",
      "Der Konstruktor __init__ ist die erste Methode. Seine Zeile mit self. gehört direkt unter seinen Kopf.",
      "Jede Methode besteht aus dem Kopf mit def und darunter ihrem Rumpf. Der Rumpf steht immer direkt hinter seinem Kopf.",
    ],
    erklaerung: `Die Klasse ${k.klasse} entsteht von oben nach unten: erst class, dann der Konstruktor mit seinem Attribut, dann jede Methode mit ihrem Rumpf.`,
    karten: gemischt.map((c) => ({ id: c.id, anzeige: codeKarte(c.text) })),
    loesung: karten.map((c) => c.id),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Jeder Rumpf gehört direkt unter seinen Kopf. Der Konstruktor kommt vor den anderen Methoden.",
  };
}

// ---------------------------------------------------------------------------
// S: Welche Klasse setzt die Beschreibung richtig um?

export const Q2_KLASSE_WAEHLEN_ID = "q2-klasse-waehlen";

export function q2KlasseWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const k0 = z.pick(KONTEXTE);
  const k: Kontext = z.int(0, 1) === 0 ? k0 : { ...k0, haupt: k0.haupt2 };
  const m = z.pick(["plus", "minus"] as const);
  const meth = m === "plus" ? k.plus : k.minus;
  const op = m === "plus" ? "+=" : "-=";
  const verb = m === "plus" ? "erhöht" : "verringert";
  const verbInf = m === "plus" ? "erhöhen" : "verringern";
  const bau = (init: readonly string[], methodeKopf: string, rumpf: string): string[] => [`class ${k.klasse}:`, ...init, "", methodeKopf, rumpf];
  const initRichtig = [`    def __init__(self, ${k.haupt}):`, `        self.${k.haupt} = ${k.haupt}`];
  const richtigKopf = `    def ${meth.name}(self, ${meth.param}):`;
  const richtigRumpf = `        self.${k.haupt} ${op} ${meth.param}`;
  const fehler: readonly Wahl[] = [
    codeWahl(bau(initRichtig, `    def ${meth.name}(${meth.param}):`, richtigRumpf), "Klasse", {
      hinweis: "Bei jeder Methode steht self als erster Parameter. Ohne self weiß die Methode nicht, zu welchem Objekt sie gehört.",
      fehlercode: "oop-self-im-kopf-vergessen",
    }),
    codeWahl(bau([`    def __init__(self, ${k.haupt}):`, `        ${k.haupt} = ${k.haupt}`], richtigKopf, richtigRumpf), "Klasse", {
      hinweis: `Im Konstruktor muss self.${k.haupt} stehen. Ohne self. ist ${k.haupt} nur eine Variable im Konstruktor und kein Attribut des Objekts.`,
      fehlercode: "oop-self-vor-attribut-vergessen",
    }),
    codeWahl(bau(initRichtig, richtigKopf, `        self.${k.haupt} = ${meth.param}`), "Klasse", {
      hinweis: `Die Methode soll ${k.haupt} ${verb}, nicht auf den neuen Wert setzen. Der alte Wert geht sonst verloren.`,
      fehlercode: "oop-attribut-ueberschrieben",
    }),
    codeWahl(bau(initRichtig, richtigKopf, `        ${k.haupt} ${op} ${meth.param}`), "Klasse", {
      hinweis: `Im Rumpf der Methode muss self.${k.haupt} stehen. Ohne self. ist ${k.haupt} eine neue lokale Variable, die es noch nicht gibt.`,
      fehlercode: "oop-self-vor-attribut-vergessen",
    }),
    codeWahl(bau(initRichtig, richtigKopf.replace(/:$/, ""), richtigRumpf), "Klasse", {
      hinweis: "Hinter dem Kopf einer Methode steht ein Doppelpunkt. Ohne ihn kann Python die Klasse nicht lesen.",
      fehlercode: "oop-doppelpunkt-vergessen",
    }),
  ];
  const { optionen, richtige } = wahlOptionen(z, [codeWahl(bau(initRichtig, richtigKopf, richtigRumpf), "Klasse", { richtig: true }), ...z.auswahl(fehler, 3)]);
  return {
    id: Q2_KLASSE_WAEHLEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_KLASSE),
    titel: "Die richtige Klasse finden",
    auftrag: "Welche Klasse setzt die Beschreibung richtig um?",
    tipps: [
      "Prüfe jede Klasse einzeln. Es genügt, dass eine Zeile gegen eine Regel für Klassen verstößt.",
      "In einer Methode steht self als erster Parameter, und Attribute werden mit self. angesprochen. Jeder Methodenkopf endet mit einem Doppelpunkt.",
      `Die Methode ${meth.name} soll das Attribut ${k.haupt} ${verbInf}. Prüfe, ob der Rumpf den alten Wert verwendet.`,
    ],
    erklaerung: `Richtig sind self im Methodenkopf, self.${k.haupt} im Konstruktor und der Rumpf self.${k.haupt} ${op} ${meth.param}. So behält das Objekt seinen Wert, und ${meth.name} ${verb} ihn.`,
    reiz: { art: "text", text: `Die Klasse ${k.klasse} speichert ${k.hauptText} im Attribut ${k.haupt}. Die Methode ${meth.name}(${meth.param}) ${verb} ${k.haupt} um ${meth.param}.` },
    optionen: optionen.map((o, i) => ({ ...o, text: `Klasse ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ===========================================================================
// q2-2-2 Klassendiagramm

const attrHaupt = (k: Kontext): string => `${k.haupt}: int`;
const attrZweit = (k: Kontext): string => `${k.zweit.name}: ${k.zweit.typ}`;
const methEintrag = (k: Kontext, m: Meth): string => (m === "plus" ? `${k.plus.name}(${k.plus.param})` : m === "minus" ? `${k.minus.name}(${k.minus.param})` : `${k.reset}()`);

/** Klassendiagramm als Tabelle: oben der Name, in der Mitte die Attribute, nach einer Trennzeile die Methoden */
function diagramm(klasse: string, attribute: readonly string[], methoden: readonly string[], unterschrift?: string): Anzeige {
  return { art: "tabelle", kopf: [klasse], zeilen: [...attribute.map((a) => [a]), [""], ...methoden.map((m) => [m])], ...(unterschrift ? { unterschrift } : {}) };
}
/** Alle Reihenfolgen von zwei oder drei der drei Methoden */
const DIAGRAMM_METHODEN: readonly (readonly Meth[])[] = [
  ["plus", "minus"], ["minus", "plus"], ["plus", "reset"], ["reset", "plus"], ["minus", "reset"], ["reset", "minus"],
  ["plus", "minus", "reset"], ["plus", "reset", "minus"], ["minus", "plus", "reset"], ["minus", "reset", "plus"], ["reset", "plus", "minus"], ["reset", "minus", "plus"],
];

// ---------------------------------------------------------------------------
// S: In welchem Bereich steht der Eintrag? (Erarbeitung)

export const Q2_DIAGRAMM_LESEN_ID = "q2-diagramm-lesen";

type Bereich = "name" | "attribute" | "methoden";
const BEREICH_NAME: Record<Bereich, string> = { name: "Klassenname", attribute: "Attribute", methoden: "Methoden" };
const BEREICH_HINWEIS: Record<Bereich, string> = {
  name: "Der Name der Klasse steht allein im obersten Feld.",
  attribute: "Im mittleren Bereich stehen die Attribute: ein Name, ein Doppelpunkt und der Datentyp.",
  methoden: "Im unteren Bereich stehen die Methoden. Du erkennst sie an den Klammern.",
};

export function q2DiagrammLesen(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const meths = z.pick(DIAGRAMM_METHODEN);
  const attribute = [attrHaupt(k), attrZweit(k)];
  const methoden = meths.map((m) => methEintrag(k, m));
  const ziel = z.pick<Bereich>(["name", "attribute", "attribute", "methoden", "methoden"]);
  const eintragText = ziel === "name" ? k.klasse : ziel === "attribute" ? z.pick(attribute) : z.pick(methoden);
  const { optionen, richtige } = wahlOptionen(
    z,
    (Object.keys(BEREICH_NAME) as Bereich[]).map((b) => (b === ziel ? textWahl(BEREICH_NAME[b], { richtig: true }) : textWahl(BEREICH_NAME[b], { hinweis: BEREICH_HINWEIS[b], fehlercode: `oop-bereich-${b}` }))),
  );
  return {
    id: Q2_DIAGRAMM_LESEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Das Klassendiagramm lesen",
    auftrag: `In welchem Bereich des Klassendiagramms steht „${eintragText}“?`,
    info: {
      titel: "Das Klassendiagramm",
      absaetze: [
        "Ein Klassendiagramm zeigt eine Klasse in drei Bereichen: oben der Name der Klasse, in der Mitte die Attribute mit ihrem Datentyp, unten die Methoden.",
        "Bei den Methoden stehen in den Klammern die Parameter. self steht nicht im Diagramm, es gehört nur zum Python-Text.",
      ],
      anzeige: diagramm("Lampe", ["helligkeit: int", "an: bool"], ["heller(stufen)", "dunkler(stufen)"], "Beispiel: die Klasse Lampe"),
    },
    tipps: [
      "Schau dir an, wie das Diagramm aufgebaut ist: ein Feld oben und zwei Bereiche darunter.",
      "Attribute sind Eigenschaften und haben einen Datentyp. Methoden sind Fähigkeiten und haben Klammern.",
      "Steht hinter dem Eintrag ein Doppelpunkt mit Datentyp, ist es ein Attribut. Stehen Klammern dahinter, ist es eine Methode. Ein einzelner Name ohne beides ist der Klassenname.",
    ],
    erklaerung: `„${eintragText}“ steht im Bereich ${BEREICH_NAME[ziel]}. ${BEREICH_HINWEIS[ziel]}`,
    reiz: diagramm(k.klasse, attribute, methoden),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// Z: Python-Zeilen und Diagramm-Einträge

export const Q2_DIAGRAMM_ZUORDNEN_ID = "q2-diagramm-zuordnen";

export function q2DiagrammZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const k0 = z.pick(KONTEXTE);
  const k: Kontext = z.int(0, 1) === 0 ? k0 : { ...k0, haupt: k0.haupt2 };
  const alle: readonly (readonly [string, string])[] = [
    [`class ${k.klasse}:`, k.klasse],
    [`self.${k.haupt} = ${k.haupt}`, attrHaupt(k)],
    [`self.${k.zweit.name} = ${k.zweit.name}`, attrZweit(k)],
    [`def ${k.plus.name}(self, ${k.plus.param}):`, methEintrag(k, "plus")],
    [`def ${k.minus.name}(self, ${k.minus.param}):`, methEintrag(k, "minus")],
    [`def ${k.reset}(self):`, methEintrag(k, "reset")],
  ];
  const paare = z.auswahl(alle, 4);
  const links = z.mischen(paare.map(([l], i) => ({ id: `l${i}`, anzeige: codeKarte(l), ri: `r${i}` })));
  const rechts = z.mischen(paare.map(([, r], i) => ({ id: `r${i}`, anzeige: { art: "text", text: r } as Anzeige })));
  const loesung: Record<string, string> = {};
  for (const l of links) loesung[l.id] = l.ri;
  return {
    id: Q2_DIAGRAMM_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_DIAGRAMM),
    titel: "Python-Zeilen und Diagramm",
    auftrag: "Rechts stehen Einträge eines Klassendiagramms. Ordne jeder Python-Zeile den Eintrag zu, der dazu gehört.",
    tipps: [
      "Die Zeile mit class legt den Namen der Klasse fest. Dieser Name steht ganz oben im Diagramm.",
      "Zeilen mit self. und einem Namen im Konstruktor sind Attribute. Zeilen mit def sind Methoden.",
      "Im Diagramm fehlt self, und die Attribute tragen einen Datentyp. Der Name in der Zeile und der Name im Diagramm müssen gleich sein.",
    ],
    erklaerung: `${paare.map(([l, r]) => `${l} gehört zu ${r}`).join(". ")}. Im Diagramm steht kein self.`,
    links: links.map(({ id, anzeige }) => ({ id, anzeige })),
    rechts: rechts.map(({ id, anzeige }) => ({ id, anzeige })),
    loesung,
    hinweis: "Achte auf den Namen. Attribute haben einen Doppelpunkt mit Datentyp, Methoden haben Klammern.",
  };
}

// ---------------------------------------------------------------------------
// S: Zum Diagramm die Python-Klasse finden

export const Q2_DIAGRAMM_ZU_CODE_ID = "q2-diagramm-zu-code";

export function q2DiagrammZuCode(seed: number): AufgabeS {
  const z = zufall(seed);
  const k0 = z.pick(KONTEXTE);
  const k: Kontext = z.int(0, 1) === 0 ? k0 : { ...k0, haupt: k0.haupt2 };
  const meths = [...z.pick(DIAGRAMM_METHODEN)];
  const diag = diagramm(k.klasse, [attrHaupt(k), attrZweit(k)], meths.map((m) => methEintrag(k, m)));
  const umbenannt: Kontext = { ...k, haupt: k.haupt === k0.haupt ? k0.haupt2 : k0.haupt };
  const { optionen, richtige } = wahlOptionen(z, [
    codeWahl(klassenZeilen(k, { zweit: true, methoden: meths }), "Klasse", { richtig: true }),
    codeWahl(klassenZeilen(k, { zweit: false, methoden: meths }), "Klasse", {
      hinweis: `Im Diagramm stehen zwei Attribute. Zähle in dieser Klasse die Zeilen mit self. im Konstruktor.`,
      fehlercode: "oop-attribut-fehlt",
    }),
    codeWahl(klassenZeilen(k, { zweit: true, methoden: meths.slice(0, -1) }), "Klasse", {
      hinweis: `Im Diagramm stehen ${meths.length} Methoden. Zähle die Zeilen mit def (ohne __init__) in dieser Klasse.`,
      fehlercode: "oop-methode-fehlt",
    }),
    codeWahl(klassenZeilen(umbenannt, { zweit: true, methoden: meths }), "Klasse", {
      hinweis: "Die Namen im Diagramm und im Python-Text müssen genau gleich sein. Vergleiche jeden Attributnamen.",
      fehlercode: "oop-name-weicht-ab",
    }),
  ]);
  return {
    id: Q2_DIAGRAMM_ZU_CODE_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Zum Diagramm die Klasse finden",
    auftrag: "Welche Python-Klasse gehört zu diesem Klassendiagramm?",
    tipps: [
      "Gehe das Diagramm Bereich für Bereich durch: erst die Attribute, dann die Methoden.",
      "Jedes Attribut steht im Konstruktor mit self. Jede Methode hat einen Kopf mit def und self als ersten Parameter.",
      "Prüfe bei jeder Klasse: Stimmt die Zahl der Attribute? Stimmt die Zahl der Methoden? Stimmen alle Namen genau?",
    ],
    erklaerung: `Zum Diagramm gehört die Klasse mit den Attributen ${k.haupt} und ${k.zweit.name} und den Methoden ${meths.map((m) => methodeName(k, m)).join(", ")}. Jeder Eintrag im Diagramm ist genau einmal in der Klasse umgesetzt.`,
    reiz: diag,
    optionen: optionen.map((o, i) => ({ ...o, text: `Klasse ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// S: Zur Klasse das Klassendiagramm finden

export const Q2_CODE_ZU_DIAGRAMM_ID = "q2-code-zu-diagramm";

export function q2CodeZuDiagramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const meths = [...z.pick(DIAGRAMM_METHODEN)];
  const obj = z.pick(k.obj);
  const zeilen = [...klassenZeilen(k, { zweit: true, methoden: meths }), "", erzeuge(k, obj, z.int(k.start[0], k.start[1]), true)];
  const attribute = [attrHaupt(k), attrZweit(k)];
  const methoden = meths.map((m) => methEintrag(k, m));
  const vierte = z.int(0, 1) === 0;
  const falschTyp = z.pick(k.zweit.typFalsch);
  const { optionen, richtige } = wahlOptionen(z, [
    { anzeige: diagramm(k.klasse, attribute, methoden), text: "Diagramm", richtig: true },
    {
      anzeige: diagramm(k.klasse, [attribute[0]], methoden),
      text: "Diagramm",
      hinweis: "Der Konstruktor legt zwei Attribute fest. Zähle die Attribute im Diagramm.",
      fehlercode: "oop-attribut-fehlt",
    },
    {
      anzeige: diagramm(k.klasse, [attribute[0], `${k.zweit.name}: ${falschTyp}`], methoden),
      text: "Diagramm",
      hinweis: `In der letzten Zeile bekommt ${k.zweit.name} den Wert ${k.zweit.wert}. ${k.zweit.typ === "str" ? "Ein Text" : "Ein Wahrheitswert"} ist vom Typ ${k.zweit.typ}.`,
      fehlercode: "oop-datentyp-falsch",
    },
    vierte
      ? { anzeige: diagramm(k.klasse, attribute, methoden.slice(0, -1)), text: "Diagramm", hinweis: "Zähle die Methoden in der Klasse und im Diagramm. Der Konstruktor __init__ gehört nicht ins Diagramm.", fehlercode: "oop-methode-fehlt" }
      : { anzeige: diagramm(k.klasse, attribute, [...methoden, k.erfunden]), text: "Diagramm", hinweis: "Im Diagramm steht eine Methode, die in der Klasse gar nicht vorkommt.", fehlercode: "oop-eintrag-zu-viel" },
  ]);
  return {
    id: Q2_CODE_ZU_DIAGRAMM_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Zur Klasse das Diagramm finden",
    auftrag: "Welches Klassendiagramm gehört zu dieser Klasse?",
    tipps: [
      "Suche im Python-Text zuerst die Attribute: Sie stehen im Konstruktor mit self.",
      "Dann die Methoden: Das sind die Zeilen mit def, außer dem Konstruktor. Der Datentyp steht nicht im Python-Text der Klasse. Lies ihn an dem Wert ab, mit dem das Objekt in der letzten Zeile erzeugt wird.",
      "Prüfe bei jedem Diagramm die Zahl der Attribute, die Datentypen und die Zahl der Methoden. Ein Diagramm hat meist nur einen Unterschied zum richtigen.",
    ],
    erklaerung: `Die Klasse hat die Attribute ${k.haupt} (ganze Zahl) und ${k.zweit.name} (${k.zweit.typ}) und die Methoden ${meths.map((m) => methodeName(k, m)).join(", ")}. Das Diagramm nennt jede Methode ohne self und jedes Attribut mit Datentyp.`,
    reiz: code(zeilen),
    optionen: optionen.map((o, i) => ({ ...o, text: `Diagramm ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// S: Welches Diagramm braucht das Programm?

export const Q2_DIAGRAMM_PROGRAMM_ID = "q2-diagramm-programm";

export function q2DiagrammProgramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const obj = z.pick(k.obj);
  const meths = z.pick<readonly Meth[]>([["plus", "minus"], ["plus", "reset"], ["minus", "plus"], ["minus", "reset"]]);
  const aufrufe = meths.map((m): string => aufrufText(k, obj, m === "reset" ? { m, wert: 0 } : m === "plus" ? { m, wert: z.int(2, 9) } : { m, wert: z.int(1, 4) }));
  const programm = [erzeuge(k, obj, z.int(k.start[0] + 5, k.start[1]), true), ...aufrufe, `print(${obj}.${k.haupt})`];
  const alleMeth: Meth[] = ["plus", "minus", "reset"];
  const attribute = [attrHaupt(k), attrZweit(k)];
  const mitDabei = (liste: readonly Meth[]) => liste.map((m) => methEintrag(k, m));
  const fehlend = z.mischen([...meths]).slice(0, 2);
  const { optionen, richtige } = wahlOptionen(z, [
    { anzeige: diagramm(k.klasse, attribute, mitDabei(alleMeth)), text: "Diagramm", richtig: true },
    ...fehlend.map((m) => ({
      anzeige: diagramm(k.klasse, attribute, mitDabei(alleMeth.filter((x) => x !== m))),
      text: "Diagramm",
      hinweis: `Das Programm ruft ${methodeName(k, m)}() auf. Diese Methode muss die Klasse haben, also auch das Diagramm.`,
      fehlercode: "oop-benoetigte-methode-fehlt",
    })),
    {
      anzeige: diagramm(k.klasse, [`${k.haupt2}: int`, attribute[1]], mitDabei(alleMeth)),
      text: "Diagramm",
      hinweis: `Das Programm liest ${obj}.${k.haupt}. Das Attribut muss genau so heißen.`,
      fehlercode: "oop-name-weicht-ab",
    },
  ]);
  return {
    id: Q2_DIAGRAMM_PROGRAMM_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Welche Klasse braucht das Programm?",
    auftrag: "Das Programm benutzt ein Objekt. Welches Klassendiagramm muss seine Klasse haben?",
    tipps: [
      "Sammle auf, was das Programm von dem Objekt verwendet: Attribute und Methoden.",
      "Hinter dem Punkt steht entweder ein Attribut (ohne Klammern) oder eine Methode (mit Klammern). Die Klasse muss beides haben.",
      "Prüfe jedes Diagramm: Fehlt ihm etwas, das im Programm benutzt wird? Ein Diagramm darf mehr enthalten, aber nichts Benutztes weglassen.",
    ],
    erklaerung: `Das Programm braucht das Attribut ${k.haupt} und die Methoden ${meths.map((m) => methodeName(k, m)).join(" und ")}. Nur ein Diagramm mit allen dreien passt.`,
    reiz: code(programm),
    optionen: optionen.map((o, i) => ({ ...o, text: `Diagramm ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// S (mehrere): Eine Klasse entwerfen

export const Q2_DIAGRAMM_ENTWERFEN_ID = "q2-diagramm-entwerfen";

export function q2DiagrammEntwerfen(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const [m1, m2, m3] = z.mischen(["plus", "minus", "reset"] as const);
  const falschTyp = z.pick(k.zweit.typFalsch);
  const beschreibung = `Die Klasse ${k.klasse} kennt ${k.hauptText} und ${k.zweit.text}. Man kann ${k.faehig[m1]} und ${k.faehig[m2]}.`;
  const nichtGenannt = methEintrag(k, m3);
  const { optionen, richtige } = wahlOptionen(z, [
    textWahl(attrHaupt(k), { richtig: true }),
    textWahl(attrZweit(k), { richtig: true }),
    textWahl(methEintrag(k, m1), { richtig: true }),
    textWahl(methEintrag(k, m2), { richtig: true }),
    textWahl(`${k.zweit.name}: ${falschTyp}`, { hinweis: `Das Attribut ${k.zweit.name} speichert ${k.zweit.text}. Dafür ist der Datentyp ${k.zweit.typ} richtig.`, fehlercode: "oop-datentyp-falsch" }),
    textWahl(nichtGenannt, { hinweis: "Diese Methode steht nicht in der Beschreibung. Ins Diagramm kommt nur, was die Klasse laut Beschreibung kann.", fehlercode: "oop-eintrag-erfunden" }),
  ]);
  return {
    id: Q2_DIAGRAMM_ENTWERFEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_DIAGRAMM),
    titel: "Ein Klassendiagramm entwerfen",
    auftrag: `Du entwirfst die Klasse ${k.klasse}. Wähle alle Einträge, die ins Klassendiagramm gehören.`,
    tipps: [
      "Lies die Beschreibung: Was die Klasse kennt, sind Attribute. Was man mit ihr tun kann, sind Methoden.",
      "Jedes Attribut braucht einen passenden Datentyp: ganze Zahl, Text oder Wahrheitswert. Jede Methode steht mit Klammern.",
      "Streiche Einträge, die in der Beschreibung nicht vorkommen oder deren Datentyp nicht zu dem passt, was gespeichert wird.",
    ],
    erklaerung: `Aus der Beschreibung werden zwei Attribute (${k.haupt} als ganze Zahl, ${k.zweit.name} als ${k.zweit.typ}) und zwei Methoden (${methodeName(k, m1)} und ${methodeName(k, m2)}). Nichts anderes gehört ins Diagramm.`,
    reiz: { art: "text", text: beschreibung },
    optionen,
    richtig: richtige[0],
    richtigMehrere: richtige,
  };
}

// ===========================================================================
// q2-2-3 Parameter und Rückgabe

interface Rechner {
  klasse: string;
  attr: string;
  wert: readonly [number, number];
  obj: string;
  eins: { name: string; p: string; ausdruck: string; f: (x: number, p: number) => number };
  zwei: { name: string; p: string; q: string; ausdruck: string; f: (x: number, p: number, q: number) => number };
}

const RECHNER: readonly Rechner[] = [
  {
    klasse: "Ticket",
    attr: "preis",
    wert: [3, 9],
    obj: "ticket",
    eins: { name: "kosten", p: "anzahl", ausdruck: "self.preis * anzahl", f: (x, p) => x * p },
    zwei: { name: "gesamt", p: "anzahl", q: "gebuehr", ausdruck: "self.preis * anzahl + gebuehr", f: (x, p, q) => x * p + q },
  },
  {
    klasse: "Rechteck",
    attr: "breite",
    wert: [3, 9],
    obj: "feld",
    eins: { name: "flaeche", p: "hoehe", ausdruck: "self.breite * hoehe", f: (x, p) => x * p },
    zwei: { name: "volumen", p: "hoehe", q: "tiefe", ausdruck: "self.breite * hoehe * tiefe", f: (x, p, q) => x * p * q },
  },
  {
    klasse: "Konto",
    attr: "stand",
    wert: [40, 90],
    obj: "giro",
    eins: { name: "neuer_stand", p: "betrag", ausdruck: "self.stand + betrag", f: (x, p) => x + p },
    zwei: { name: "nach_gebuehren", p: "betrag", q: "anzahl", ausdruck: "self.stand - betrag * anzahl", f: (x, p, q) => x - p * q },
  },
  {
    klasse: "Bus",
    attr: "fahrgaeste",
    wert: [10, 40],
    obj: "linie",
    eins: { name: "mit_zustieg", p: "neue", ausdruck: "self.fahrgaeste + neue", f: (x, p) => x + p },
    zwei: { name: "unterwegs", p: "einsteiger", q: "aussteiger", ausdruck: "self.fahrgaeste + einsteiger - aussteiger", f: (x, p, q) => x + p - q },
  },
  {
    klasse: "Lampe",
    attr: "leistung",
    wert: [5, 15],
    obj: "lampe",
    eins: { name: "energie", p: "stunden", ausdruck: "self.leistung * stunden", f: (x, p) => x * p },
    zwei: { name: "kosten", p: "stunden", q: "preis", ausdruck: "self.leistung * stunden * preis", f: (x, p, q) => x * p * q },
  },
  {
    klasse: "Kiste",
    attr: "gewicht",
    wert: [2, 9],
    obj: "kiste",
    eins: { name: "gesamtgewicht", p: "anzahl", ausdruck: "self.gewicht * anzahl", f: (x, p) => x * p },
    zwei: { name: "mit_verpackung", p: "anzahl", q: "zuschlag", ausdruck: "self.gewicht * anzahl + zuschlag", f: (x, p, q) => x * p + q },
  },
];

const rechnerKopf = (r: Rechner): string[] => [`class ${r.klasse}:`, `    def __init__(self, ${r.attr}):`, `        self.${r.attr} = ${r.attr}`];
/** Klasse mit einer oder zwei Rechenmethoden; `rumpf` ersetzt die Zeile nach dem Methodenkopf */
function rechnerKlasse(r: Rechner, welche: readonly ("eins" | "zwei")[], rumpf?: (ausdruck: string) => string): string[] {
  const z = rechnerKopf(r);
  for (const w of welche) {
    const m = r[w];
    const params = w === "eins" ? (m as Rechner["eins"]).p : `${(m as Rechner["zwei"]).p}, ${(m as Rechner["zwei"]).q}`;
    z.push("", `    def ${m.name}(self, ${params}):`, rumpf ? rumpf(m.ausdruck) : `        return ${m.ausdruck}`);
  }
  return z;
}
const ohneSelf = (ausdruck: string): string => ausdruck.replace(/self\./g, "");
/** Argumente und Ergebnis eines Aufrufs; zwei Parameter nur mit `q` */
const aufrufMit = (r: Rechner, w: "eins" | "zwei", p: number, q?: number): { text: string; wert: (x: number) => number } =>
  w === "eins"
    ? { text: `${r.obj}.${r.eins.name}(${p})`, wert: (x) => r.eins.f(x, p) }
    : { text: `${r.obj}.${r.zwei.name}(${p}, ${q})`, wert: (x) => r.zwei.f(x, p, q ?? 0) };

// ---------------------------------------------------------------------------
// S: Parameter, Argument, Rückgabewert (Erarbeitung)

export const Q2_PARAM_BEGRIFFE_ID = "q2-param-begriffe";

type Stelle = "parameter" | "argument" | "rueckgabe" | "attribut";
const STELLE_NAME: Record<Stelle, string> = { parameter: "Parameter", argument: "Argument", rueckgabe: "Rückgabewert", attribut: "Attribut" };
const STELLE_MERKMAL: Record<Stelle, string> = {
  parameter: "Ein Parameter steht im Methodenkopf in den Klammern. Er ist ein Platzhalter für einen Wert.",
  argument: "Ein Argument ist der konkrete Wert, den du beim Aufruf in die Klammern schreibst.",
  rueckgabe: "Der Rückgabewert ist der Wert hinter return. Er geht an die Stelle, die die Methode aufgerufen hat.",
  attribut: "Ein Attribut steht mit self. davor und gehört zum Objekt.",
};

export function q2ParamBegriffe(seed: number): AufgabeS {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const x = z.int(r.wert[0], r.wert[1]);
  const arg = z.int(2, 6);
  const ziel = z.pick<Exclude<Stelle, "attribut">>(["parameter", "argument", "rueckgabe"]);
  const zeilen = [...rechnerKlasse(r, ["eins"]), "", `${r.obj} = ${r.klasse}(${x})`, `ergebnis = ${r.obj}.${r.eins.name}(${arg})`, "print(ergebnis)"];
  const nummer = { parameter: 5, argument: zeilen.length - 1, rueckgabe: 6 } as const;
  const frage = {
    parameter: `Wie heißt „${r.eins.p}“ in der markierten Zeile?`,
    argument: `Wie heißt „${arg}“ in der markierten Zeile?`,
    rueckgabe: "Wie heißt der Wert, den die markierte Zeile an die aufrufende Stelle zurückgibt?",
  } as const;
  const erkl = {
    parameter: `„${r.eins.p}“ steht im Methodenkopf und ist ein Parameter: ein Platzhalter, der beim Aufruf einen Wert bekommt.`,
    argument: `„${arg}“ steht beim Aufruf in den Klammern und ist ein Argument: der Wert, den der Parameter ${r.eins.p} bekommt.`,
    rueckgabe: "Der Wert hinter return ist der Rückgabewert. Er landet in der Variablen, die den Aufruf aufnimmt.",
  } as const;
  const { optionen, richtige } = wahlOptionen(
    z,
    (Object.keys(STELLE_NAME) as Stelle[]).map((s) => (s === ziel ? textWahl(STELLE_NAME[s], { richtig: true }) : textWahl(STELLE_NAME[s], { hinweis: STELLE_MERKMAL[s], fehlercode: `oop-stelle-${s}` }))),
  );
  return {
    id: Q2_PARAM_BEGRIFFE_ID,
    seed,
    format: "S",
    ...kopf(ORT_PARAM),
    titel: "Parameter und Rückgabewert erkennen",
    auftrag: frage[ziel],
    info: {
      titel: "Parameter, Argument und Rückgabewert",
      absaetze: [
        "Ein Parameter steht im Methodenkopf. Er ist ein Platzhalter. Beim Aufruf gibst du ein Argument an: den echten Wert, den der Parameter dann bekommt.",
        "Mit return gibt eine Methode einen Wert zurück. Den kannst du in einer Variablen speichern. print zeigt einen Wert nur an, er geht dabei nicht zurück.",
      ],
      anzeige: code(["class Lampe:", "    def __init__(self, leistung):", "        self.leistung = leistung", "", "    def energie(self, stunden):", "        return self.leistung * stunden", "", "lampe = Lampe(5)", "verbrauch = lampe.energie(3)"]),
    },
    tipps: [
      "Achte darauf, ob die markierte Zeile eine Methode festlegt (def), einen Wert zurückgibt (return) oder eine Methode aufruft.",
      "Beim Festlegen einer Methode steht in den Klammern ein Name, beim Aufruf steht dort ein konkreter Wert.",
      "Ein Platzhalter im Kopf heißt Parameter. Ein Wert in den Klammern beim Aufruf heißt Argument. Der Wert hinter return ist das, was zurückkommt.",
    ],
    erklaerung: erkl[ziel],
    reiz: code(zeilen, [nummer[ziel]]),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// T: Welchen Wert gibt die Methode zurück?

export const Q2_RETURN_WERT_ID = "q2-return-wert";

export function q2ReturnWert(seed: number): AufgabeT {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const w = z.pick(["eins", "zwei"] as const);
  const x = z.int(r.wert[0], r.wert[1]);
  const p = z.int(2, 6);
  const q = z.int(2, 6);
  const a = aufrufMit(r, w, p, q);
  const wert = a.wert(x);
  const mitAttribut = z.int(0, 1) === 0;
  const ende = mitAttribut ? `print(ergebnis + ${r.obj}.${r.attr})` : "print(ergebnis)";
  const antwort = mitAttribut ? wert + x : wert;
  const zeilen = [...rechnerKlasse(r, [w]), "", `${r.obj} = ${r.klasse}(${x})`, `ergebnis = ${a.text}`, ende];
  return {
    id: Q2_RETURN_WERT_ID,
    seed,
    format: "T",
    ...kopf(ORT_PARAM),
    titel: "Welchen Wert gibt die Methode zurück?",
    auftrag: "Was gibt das Programm aus? Tippe die Zahl.",
    tipps: [
      "Der Aufruf in der vorletzten Zeile gibt einen Wert zurück. Er landet in der Variablen ergebnis.",
      "Setze die Argumente für die Parameter ein und rechne den Ausdruck hinter return aus. Das Attribut hat den Wert aus dem Konstruktoraufruf.",
      mitAttribut ? "Die Methode ändert das Attribut nicht. In der letzten Zeile werden Rückgabewert und Attribut zusammengerechnet." : "Der Rückgabewert ist das Ergebnis der Rechnung hinter return. Genau diese Zahl steht in ergebnis und wird ausgegeben.",
    ],
    erklaerung: `${ohneSelf(w === "eins" ? r.eins.ausdruck : r.zwei.ausdruck)} mit ${r.attr} = ${x}${w === "eins" ? `, ${r.eins.p} = ${p}` : `, ${r.zwei.p} = ${p}, ${r.zwei.q} = ${q}`} ergibt ${wert}.${mitAttribut ? ` Das Attribut bleibt ${x}, ausgegeben wird\n${wert} + ${x} = ${antwort}` : ""}`,
    reiz: [code(zeilen)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(antwort)],
    hinweis: "Rechne den Ausdruck hinter return mit den Werten für die Parameter aus.",
  };
}

// ---------------------------------------------------------------------------
// S: return oder print?

export const Q2_RETURN_PRINT_ID = "q2-return-print";

export function q2ReturnPrint(seed: number): AufgabeS {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const x = z.int(r.wert[0], r.wert[1]);
  const p = z.int(2, 6);
  const wert = r.eins.f(x, p);
  const mitReturn = z.int(0, 1) === 0;
  const zeilen = [
    ...rechnerKlasse(r, ["eins"], (a) => (mitReturn ? `        return ${a}` : `        print(${a})`)),
    "",
    `${r.obj} = ${r.klasse}(${x})`,
    `ergebnis = ${r.obj}.${r.eins.name}(${p})`,
    "print(ergebnis)",
  ];
  const W = String(wert);
  const texte = { wert: W, none: "None", wertNone: `${W}, dann None`, wertWert: `${W}, dann ${W}` };
  const richtigText = mitReturn ? texte.wert : texte.wertNone;
  const hinweise: Record<string, { hinweis: string; fehlercode: string }> = mitReturn
    ? {
        [texte.none]: { hinweis: "Die Methode gibt mit return einen Wert zurück. Er steht dann in ergebnis, nicht None.", fehlercode: "oop-none-statt-wert" },
        [texte.wertNone]: { hinweis: "Die Methode selbst druckt nichts. Es gibt nur ein print, in der letzten Zeile.", fehlercode: "oop-zu-viele-ausgaben" },
        [texte.wertWert]: { hinweis: "Die Methode selbst druckt nichts. Es gibt nur ein print, in der letzten Zeile.", fehlercode: "oop-zu-viele-ausgaben" },
      }
    : {
        [texte.wert]: { hinweis: "Die Methode zeigt den Wert nur an, sie gibt ihn nicht zurück. Dann steht in ergebnis kein Wert.", fehlercode: "oop-print-statt-return" },
        [texte.none]: { hinweis: "Die Methode druckt den Wert schon beim Aufruf selbst. Danach druckt die letzte Zeile noch etwas.", fehlercode: "oop-ausgabe-in-methode-uebersehen" },
        [texte.wertWert]: { hinweis: "Ohne return liefert eine Methode keinen Wert. In ergebnis steht dann None.", fehlercode: "oop-print-statt-return" },
      };
  const { optionen, richtige } = wahlOptionen(
    z,
    Object.values(texte).map((t) => (t === richtigText ? textWahl(t, { richtig: true }) : textWahl(t, hinweise[t]))),
  );
  return {
    id: Q2_RETURN_PRINT_ID,
    seed,
    format: "S",
    ...kopf(ORT_PARAM),
    titel: "return oder print?",
    auftrag: "Was erscheint auf dem Bildschirm, wenn das Programm läuft?",
    tipps: [
      "Schau in die Methode: Steht dort return oder print?",
      "Mit return geht der Wert an die aufrufende Stelle zurück, es erscheint noch nichts. print zeigt den Wert sofort an, er geht dabei nicht zurück.",
      "Eine Methode ohne return liefert None. Zähle, wie oft print im Programm ausgeführt wird, und prüfe, was jedes Mal angezeigt wird.",
    ],
    erklaerung: mitReturn
      ? `return gibt ${W} zurück, es steht in ergebnis. Nur die letzte Zeile druckt: ${W}.`
      : `Die Methode druckt ${W} selbst, aber sie hat kein return. Darum steht in ergebnis None, und die letzte Zeile druckt es danach: ${W}, dann None.`,
    reiz: code(zeilen),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// K: Parameter und Rückgabewerte bei mehreren Aufrufen

export const Q2_PARAM_TABELLE_ID = "q2-param-tabelle";

export function q2ParamTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const x = z.int(r.wert[0], r.wert[1]);
  const [a, b] = z.auswahl([2, 3, 4, 5, 6], 2);
  const c = z.int(2, 6);
  const aufrufe: { arg: [string, string]; werte: [number, number] }[] = [
    { arg: ["a", "b"], werte: [a, b] },
    { arg: ["b", "a"], werte: [b, a] },
    z.int(0, 1) === 0 ? { arg: ["a", String(c)], werte: [a, c] } : { arg: [String(c), "b"], werte: [c, b] },
  ];
  const zeilen = [
    ...rechnerKlasse(r, ["zwei"]),
    "",
    `${r.obj} = ${r.klasse}(${x})`,
    `a = ${a}`,
    `b = ${b}`,
    ...aufrufe.map((u, i) => `r${i + 1} = ${r.obj}.${r.zwei.name}(${u.arg[0]}, ${u.arg[1]})`),
  ];
  const ersteAufrufZeile = zeilen.length - 2;
  return {
    id: Q2_PARAM_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_PARAM),
    titel: "Parameter und Rückgabe verfolgen",
    auftrag: `Trage ein, welche Werte ${r.zwei.p} und ${r.zwei.q} bei jedem Aufruf bekommen und was zurückgegeben wird.`,
    tipps: [
      "Die Argumente in den Klammern werden der Reihe nach den Parametern zugewiesen: das erste Argument dem ersten Parameter, das zweite dem zweiten.",
      "Ob die Variablen heißen wie die Parameter, spielt keine Rolle. Gerechnet wird mit dem Wert der Variablen an dieser Stelle.",
      "Setze die beiden Werte in den Ausdruck hinter return ein und rechne. Das Attribut hat den Wert aus dem Konstruktoraufruf.",
    ],
    erklaerung: `Die Argumente gehören der Reihe nach zu den Parametern. Die Aufrufe liefern:\n${aufrufe
      .map((u) => `Bei ${r.obj}.${r.zwei.name}(${u.arg[0]}, ${u.arg[1]}) ist ${r.zwei.p} gleich ${u.werte[0]} und ${r.zwei.q} gleich ${u.werte[1]}. Die Rückgabe ist ${r.zwei.f(x, u.werte[0], u.werte[1])}.`)
      .join("\n")}`,
    kopf: ["Aufruf", r.zwei.p, r.zwei.q, "Rückgabe"],
    zeilen: aufrufe.map((u, i) => [`Zeile ${ersteAufrufZeile + i}`, zelle(u.werte[0]), zelle(u.werte[1]), zelle(r.zwei.f(x, u.werte[0], u.werte[1]))]),
    reiz: code(zeilen),
    hinweis: "Das erste Argument gehört zum ersten Parameter, das zweite zum zweiten. Setze beide in die Rechnung hinter return ein.",
  };
}

// ---------------------------------------------------------------------------
// S: Was tut die Methode? (Beschreibung wählen)

export const Q2_METHODE_BESCHREIBEN_ID = "q2-methode-beschreiben";

type Wirkung = "rueck" | "ausgabe" | "speichern";

export function q2MethodeBeschreiben(seed: number): AufgabeS {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const ziel = z.pick<Wirkung>(["rueck", "ausgabe", "speichern"]);
  const rumpf: Record<Wirkung, string> = {
    rueck: `        return ${r.eins.ausdruck}`,
    ausgabe: `        print(${r.eins.ausdruck})`,
    speichern: `        self.${r.attr} = ${r.eins.ausdruck}`,
  };
  const aus = ohneSelf(r.eins.ausdruck);
  const beschr: Record<Wirkung | "beides", string> = {
    rueck: `Sie gibt den Wert von ${aus} zurück. Das Attribut ${r.attr} bleibt unverändert.`,
    ausgabe: `Sie zeigt den Wert von ${aus} auf dem Bildschirm an und gibt nichts zurück.`,
    speichern: `Sie speichert den Wert von ${aus} im Attribut ${r.attr} und gibt nichts zurück.`,
    beides: `Sie gibt den Wert von ${aus} zurück und speichert ihn zugleich im Attribut ${r.attr}.`,
  };
  const zeilenText: Record<Wirkung, string> = { rueck: "return", ausgabe: "print", speichern: `self.${r.attr} =` };
  const wahlen: (Wirkung | "beides")[] = ["rueck", "ausgabe", "speichern", "beides"];
  const { optionen, richtige } = wahlOptionen(
    z,
    wahlen.map((w) => {
      if (w === ziel) return textWahl(beschr[w], { richtig: true });
      const rp = (w === "rueck" || w === "ausgabe") && (ziel === "rueck" || ziel === "ausgabe");
      return textWahl(beschr[w], {
        hinweis: `Schau auf die Zeile im Rumpf: Dort steht ${zeilenText[ziel]}. return gibt einen Wert zurück, print zeigt ihn nur an, und self.${r.attr} = … ändert das Attribut.`,
        fehlercode: rp ? "oop-return-print-verwechselt" : "oop-attribut-aenderung-verwechselt",
      });
    }),
  );
  return {
    id: Q2_METHODE_BESCHREIBEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_PARAM),
    titel: "Was tut die Methode?",
    auftrag: `Was tut die Methode ${r.eins.name}? Wähle die Beschreibung, die zum Code passt.`,
    tipps: [
      "Lies nur den Rumpf der Methode. Er besteht hier aus einer Zeile.",
      "Drei Schlüsselwörter entscheiden: return gibt zurück, print zeigt an, eine Zuweisung an self. ändert das Attribut.",
      "Prüfe bei jeder Beschreibung beide Teile: was mit dem Ergebnis geschieht und ob das Attribut sich ändert.",
    ],
    erklaerung: `${beschr[ziel]} Das erkennst du an der Zeile im Rumpf: ${rumpf[ziel].trim()}`,
    reiz: code([...rechnerKopf(r), "", `    def ${r.eins.name}(self, ${r.eins.p}):`, rumpf[ziel], "", `${r.obj} = ${r.klasse}(${z.int(r.wert[0], r.wert[1])})`, `${r.obj}.${r.eins.name}(${z.int(2, 6)})`]),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// S: Welche Methode tut, was beschrieben ist?

export const Q2_METHODE_WAEHLEN_ID = "q2-methode-waehlen";

export function q2MethodeWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const w = z.pick(["eins", "zwei"] as const);
  const m = r[w];
  const params = w === "eins" ? (m as Rechner["eins"]).p : `${(m as Rechner["zwei"]).p}, ${(m as Rechner["zwei"]).q}`;
  const kopfZ = `    def ${m.name}(self, ${params}):`;
  const bau = (rumpf: string) => `${kopfZ}\n${rumpf}`;
  const fehler: readonly Wahl[] = [
    codeWahl(bau(`        print(${m.ausdruck})`), "Methode", { hinweis: "Diese Methode zeigt den Wert nur an. Sie soll ihn zurückgeben, damit der Aufrufer damit weiterrechnen kann.", fehlercode: "oop-print-statt-return" }),
    codeWahl(bau(`        self.${r.attr} = ${m.ausdruck}`), "Methode", { hinweis: `Diese Methode ändert das Attribut ${r.attr} und gibt nichts zurück. Verlangt ist: zurückgeben, ohne zu ändern.`, fehlercode: "oop-attribut-statt-return" }),
    codeWahl(bau(`        return self.${r.attr}`), "Methode", { hinweis: "Diese Methode gibt nur das Attribut zurück. Die Parameter kommen in der Rechnung gar nicht vor.", fehlercode: "oop-parameter-ignoriert" }),
    codeWahl(bau(`        ergebnis = ${m.ausdruck}`), "Methode", { hinweis: "Das Ergebnis landet in einer lokalen Variablen und geht verloren. Ohne return bekommt der Aufrufer nichts zurück.", fehlercode: "oop-return-vergessen" }),
    codeWahl(bau(`        return ${m.ausdruck.replace(/^self\.\w+/, (t) => t.replace("self.", ""))}`), "Methode", { hinweis: `Im Ausdruck muss das Attribut mit self. stehen. Ohne self. ist ${r.attr} eine unbekannte Variable.`, fehlercode: "oop-self-vor-attribut-vergessen" }),
  ];
  const { optionen, richtige } = wahlOptionen(z, [codeWahl(bau(`        return ${m.ausdruck}`), "Methode", { richtig: true }), ...z.auswahl(fehler, 3)]);
  return {
    id: Q2_METHODE_WAEHLEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_PARAM),
    titel: "Die richtige Methode finden",
    auftrag: `${m.name} soll den Wert von ${ohneSelf(m.ausdruck)} zurückgeben und ${r.attr} nicht ändern. Welche Methode macht das?`,
    tipps: [
      "Zwei Dinge sind verlangt: Der Wert soll zurückgegeben werden, und das Attribut darf sich nicht ändern.",
      "Vergleiche, was die Methoden mit dem berechneten Wert machen: Gibt er der Aufrufer zurück, wird er nur angezeigt, oder ändert er das Objekt?",
      "Prüfe außerdem, ob alle Parameter in der Rechnung vorkommen, die die Aufgabe nennt.",
    ],
    erklaerung: `Richtig ist return ${m.ausdruck}: Die Methode rechnet mit Attribut und Parametern und gibt das Ergebnis zurück. Das Attribut ${r.attr} bleibt dabei unverändert.`,
    reiz: code(rechnerKopf(r)),
    optionen: optionen.map((o, i) => ({ ...o, text: `Methode ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// O: Die Zeilen einer Methode ordnen

export const Q2_ZEILEN_ORDNEN_ID = "q2-zeilen-ordnen";

const LOKAL_NAMEN: readonly (readonly [string, string, string])[] = [
  ["netto", "zuschlag", "gesamt"],
  ["grund", "bonus", "summe"],
  ["basis", "anteil", "ergebnis"],
];

export function q2ZeilenOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const r = z.pick(RECHNER);
  const [a, b, c] = z.pick(LOKAL_NAMEN);
  const rechenzeile = z.pick([`${b} = ${a} // 2`, `${b} = ${a} + ${z.int(2, 9)}`, `${b} = ${a} * ${z.int(2, 4)}`]);
  const zeilen = [`def ${r.eins.name}(self, ${r.eins.p}):`, `    ${a} = ${r.eins.ausdruck}`, `    ${rechenzeile}`, `    ${c} = ${a} + ${b}`, `    return ${c}`];
  const karten = zeilen.map((text, i) => ({ id: `k${i}`, text }));
  let gemischt = z.mischen(karten);
  while (gemischt.every((k, i) => k.text === zeilen[i])) gemischt = z.mischen(karten);
  return {
    id: Q2_ZEILEN_ORDNEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_PARAM),
    titel: "Eine Methode ordnen",
    auftrag: `Bringe die Zeilen der Methode ${r.eins.name} in eine Reihenfolge, in der sie funktioniert.`,
    tipps: [
      "Der Methodenkopf mit def steht ganz oben. Die Rückgabe mit return steht ganz unten.",
      "Eine Variable muss einen Wert haben, bevor eine andere Zeile sie benutzt.",
      "Frage bei jeder Zeile: Welche Variablen braucht sie, und haben diese schon einen Wert?",
    ],
    erklaerung: `Von oben nach unten: erst der Kopf, dann ${a} (braucht nur das Attribut und den Parameter), dann ${b} (braucht ${a}), dann ${c} (braucht beide) und zuletzt return ${c}.`,
    karten: gemischt.map((k) => ({ id: k.id, anzeige: codeKarte(k.text) })),
    loesung: karten.map((k) => k.id),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Jede Variable muss einen Wert haben, bevor eine spätere Zeile sie benutzt.",
  };
}

// ===========================================================================
// q2-2-4 Lokal und global

const GLOBALE = ["punkte", "zaehler", "muenzen", "energie", "level", "versuche"] as const;
const FUNKTIONEN = ["aendern", "erhoehen", "bonus", "spielzug", "runde", "aufladen"] as const;

// ---------------------------------------------------------------------------
// S: Welche Art Variable? (Erarbeitung)

export const Q2_LOKAL_BEGRIFFE_ID = "q2-lokal-begriffe";

type VarArt = "global" | "lokal" | "attribut";
const VAR_NAME: Record<VarArt, string> = { global: "Globale Variable", lokal: "Lokale Variable", attribut: "Attribut eines Objekts" };
const VAR_MERKMAL: Record<VarArt, string> = {
  global: "Eine globale Variable steht ganz links, außerhalb von jeder Funktion und Klasse.",
  lokal: "Eine lokale Variable entsteht in einer Funktion oder Methode und gilt nur dort.",
  attribut: "Ein Attribut hat self. vor dem Namen und gehört zum Objekt.",
};

export function q2LokalBegriffe(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const g = z.pick(GLOBALE);
  const f = z.pick(FUNKTIONEN);
  const lokal = z.pick(["ergebnis", "gewinn", "summe", "neu"]);
  const klasse = klassenZeilen(k);
  const zeilen = [`${g} = ${z.int(2, 9)}`, "", ...klasse, "", `def ${f}(wurf):`, `    ${lokal} = wurf * ${g}`, `    return ${lokal}`];
  const nummer: Record<VarArt, number> = { global: 1, attribut: 2 + klasse.length, lokal: zeilen.length - 1 };
  const ziel = z.pick<VarArt>(["global", "lokal", "attribut"]);
  const erkl: Record<VarArt, string> = {
    global: `${g} steht außerhalb von jeder Funktion und Klasse. Darum ist es global und gilt im ganzen Programm.`,
    lokal: `${lokal} entsteht in der Funktion ${f}. Darum ist es lokal: Es gilt nur dort und ist nach dem Ende der Funktion weg.`,
    attribut: `self.${k.haupt} gehört zum Objekt der Klasse ${k.klasse}. Es ist ein Attribut und lebt, solange das Objekt lebt.`,
  };
  const { optionen, richtige } = wahlOptionen(
    z,
    (Object.keys(VAR_NAME) as VarArt[]).map((a) => (a === ziel ? textWahl(VAR_NAME[a], { richtig: true }) : textWahl(VAR_NAME[a], { hinweis: VAR_MERKMAL[a], fehlercode: `oop-art-${a}` }))),
  );
  return {
    id: Q2_LOKAL_BEGRIFFE_ID,
    seed,
    format: "S",
    ...kopf(ORT_LOKAL),
    titel: "Lokal, global oder Attribut?",
    auftrag: "Welche Art von Variable wird in der markierten Zeile angelegt?",
    info: {
      titel: "Wo eine Variable gilt",
      absaetze: [
        "Eine Variable außerhalb von jeder Funktion ist global: Sie gilt im ganzen Programm. Eine Variable in einer Funktion oder Methode ist lokal: Sie gilt nur dort und verschwindet, wenn die Funktion endet.",
        "Ein Attribut gehört einem Objekt. Es steht mit self. davor und lebt, solange das Objekt lebt.",
      ],
      anzeige: code(["punkte = 10", "", "def runde():", "    bonus = 5", "    return punkte + bonus"]),
    },
    tipps: [
      "Schau, wo die markierte Zeile steht: ganz links, in einer Funktion oder in einer Klasse?",
      "Steht vor dem Namen self., ist es etwas anderes als bei einer Variablen ohne self.",
      "Ganz links ohne Einrückung: global. Eingerückt in einer Funktion ohne self.: lokal. Mit self.: Attribut.",
    ],
    erklaerung: erkl[ziel],
    reiz: code(zeilen, [nummer[ziel]]),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// T: Was gibt das Programm aus? (lokal, global, lesen)

export const Q2_LOKAL_AUSGABE_ID = "q2-lokal-ausgabe";

export function q2LokalAusgabe(seed: number): AufgabeT {
  const z = zufall(seed);
  const g = z.pick(GLOBALE);
  const f = z.pick(FUNKTIONEN);
  const a = z.int(5, 20);
  const b = z.int(2, 9);
  const c = z.int(2, 9);
  const variante = z.pick(["lokal", "global", "lesen"] as const);
  let zeilen: string[];
  let antwort: number;
  let erkl: string;
  if (variante === "lokal") {
    zeilen = [`${g} = ${a}`, "", `def ${f}():`, `    ${g} = ${b}`, `    ${g} += ${c}`, "", `${f}()`, `print(${g})`];
    antwort = a;
    erkl = `In ${f}() legt die Zuweisung ${g} = ${b} eine neue lokale Variable an. Sie hat nur in der Funktion einen Wert. Die globale Variable ${g} bleibt ${a}.`;
  } else if (variante === "global") {
    const mal = z.int(1, 2);
    zeilen = [`${g} = ${a}`, "", `def ${f}():`, `    global ${g}`, `    ${g} += ${c}`, "", ...Array.from({ length: mal }, () => `${f}()`), `print(${g})`];
    antwort = a + mal * c;
    erkl = `Mit global ${g} arbeitet die Funktion mit der globalen Variablen. Jeder Aufruf erhöht sie um ${c}. Ausgegeben wird\n${a}${` + ${c}`.repeat(mal)} = ${antwort}`;
  } else {
    zeilen = [`${g} = ${a}`, "", `def ${f}():`, "    ergebnis = " + `${g} * 2`, "    return ergebnis", "", `neu = ${f}()`, `print(${g} + neu)`];
    antwort = a + a * 2;
    erkl = `Die Funktion darf die globale Variable ${g} lesen. Sie rechnet ${a} * 2 = ${a * 2} und gibt es zurück. ${g} selbst bleibt ${a}. Ausgegeben wird\n${a} + ${a * 2} = ${antwort}`;
  }
  return {
    id: Q2_LOKAL_AUSGABE_ID,
    seed,
    format: "T",
    ...kopf(ORT_LOKAL),
    titel: "Lokal oder global: Was wird ausgegeben?",
    auftrag: "Was gibt das Programm aus? Tippe die Zahl.",
    tipps: [
      `Prüfe, wo ${g} und die anderen Variablen entstehen: außerhalb der Funktion oder in ihr.`,
      "Eine Zuweisung in einer Funktion legt eine neue lokale Variable an. Nur mit global davor ändert sie die globale Variable.",
      "Frage dich bei der Variablen in der letzten Zeile: Welchen Wert hat die globale Variable, nachdem die Funktion gelaufen ist?",
    ],
    erklaerung: erkl,
    reiz: [code(zeilen)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(antwort)],
    hinweis: {
      lokal: "Unterscheide die globale und die lokale Variable mit gleichem Namen. Die lokale gilt nur in der Funktion.",
      global: `Mit global arbeitet die Funktion mit der globalen Variablen ${g}. Zähle, wie oft sie aufgerufen wird.`,
      lesen: `Die Funktion liest die globale Variable ${g} nur und gibt ein Ergebnis zurück. Setze beides in die Ausgabe ein.`,
    }[variante],
  };
}

// ---------------------------------------------------------------------------
// S: Was passiert beim Ausführen? (Sichtbarkeit)

export const Q2_LOKAL_SICHTBAR_ID = "q2-lokal-sichtbar";

export function q2LokalSichtbar(seed: number): AufgabeS {
  const z = zufall(seed);
  const g = z.pick(GLOBALE);
  const f = z.pick(FUNKTIONEN);
  const a = z.int(3, 9);
  const variante = z.pick(["lokal-aussen", "ohne-global", "global-lesen"] as const);
  let zeilen: string[];
  let richtig: string;
  let erkl: string;
  let optionen: { text: string; hinweis: string; fehlercode: string }[];
  if (variante === "lokal-aussen") {
    zeilen = [`def ${f}():`, `    ${g} = ${a}`, `    print(${g})`, "", `${f}()`, `print(${g})`];
    richtig = `${a}, dann Fehler NameError`;
    erkl = `In der Funktion ist ${g} lokal. Der erste print zeigt ${a}. Nach dem Ende der Funktion gibt es ${g} nicht mehr, der zweite print meldet einen NameError.`;
    optionen = [
      { text: `${a}, dann ${a}`, hinweis: `${g} ist lokal und nur in der Funktion bekannt. Außerhalb gibt es die Variable nicht.`, fehlercode: "oop-lokale-ausserhalb-sichtbar" },
      { text: "Fehler NameError", hinweis: "Der erste print steht noch in der Funktion. Dort kennt das Programm die Variable und zeigt ihren Wert, bevor der Fehler kommt.", fehlercode: "oop-ausgabe-vor-fehler-vergessen" },
      { text: `${a}, dann None`, hinweis: `Außerhalb der Funktion gibt es ${g} gar nicht. Darum erscheint nicht None, sondern eine Fehlermeldung.`, fehlercode: "oop-lokale-ausserhalb-sichtbar" },
    ];
  } else if (variante === "ohne-global") {
    zeilen = [`${g} = ${a}`, "", `def ${f}():`, `    ${g} += 1`, "", `${f}()`, `print(${g})`];
    richtig = "Fehler UnboundLocalError";
    erkl = `Die Zuweisung ${g} += 1 in der Funktion macht ${g} dort zu einer lokalen Variablen. Die hat noch keinen Wert, also bricht der Aufruf mit UnboundLocalError ab. Mit global ${g} würde es funktionieren.`;
    optionen = [
      { text: String(a + 1), hinweis: `Ohne global ändert eine Funktion die globale Variable nicht. Hier entsteht sogar ein Fehler, weil die lokale ${g} keinen Wert hat.`, fehlercode: "oop-global-vergessen" },
      { text: String(a), hinweis: "Das Programm läuft nicht bis zu print. Schon der Aufruf der Funktion bricht mit einem Fehler ab.", fehlercode: "oop-fehler-uebersehen" },
      { text: "Fehler NameError", hinweis: `${g} gibt es, aber in der Funktion wird sie durch die Zuweisung zur lokalen Variablen ohne Wert. Diese Fehlerart heißt anders.`, fehlercode: "oop-fehlerart-verwechselt" },
    ];
  } else {
    zeilen = [`${g} = ${a}`, "", `def ${f}():`, `    print(${g} * 2)`, "", `${f}()`, `print(${g})`];
    richtig = `${a * 2}, dann ${a}`;
    erkl = `Eine Funktion darf eine globale Variable lesen, auch ohne global. Der print in der Funktion zeigt ${a} * 2 = ${a * 2}. ${g} bleibt ${a}, das zeigt der zweite print.`;
    optionen = [
      { text: `Fehler NameError`, hinweis: "Lesen darf eine Funktion eine globale Variable immer. Nur zum Ändern braucht sie global.", fehlercode: "oop-global-lesen-verboten" },
      { text: `${a * 2}, dann ${a * 2}`, hinweis: "Die Funktion rechnet nur mit dem Wert, sie ändert die Variable nicht. Der zweite print zeigt den alten Wert.", fehlercode: "oop-global-geaendert" },
      { text: `${a}, dann ${a}`, hinweis: "Der print in der Funktion rechnet mit 2. Lies den Ausdruck genau.", fehlercode: "oop-wert-falsch-gerechnet" },
    ];
  }
  const { optionen: opt, richtige } = wahlOptionen(z, [textWahl(richtig, { richtig: true }), ...optionen.map((o) => textWahl(o.text, { hinweis: o.hinweis, fehlercode: o.fehlercode }))]);
  return {
    id: Q2_LOKAL_SICHTBAR_ID,
    seed,
    format: "S",
    ...kopf(ORT_LOKAL),
    titel: "Wo ist die Variable sichtbar?",
    auftrag: "Was passiert, wenn das Programm läuft? Gib die Ausgabe oder die Fehlermeldung an.",
    tipps: [
      "Prüfe für jede Variable: Wo entsteht sie, und wo wird sie benutzt?",
      "Eine lokale Variable gibt es nur in ihrer Funktion. Eine globale darf überall gelesen, aber nur mit global geändert werden.",
      "Gehe das Programm Zeile für Zeile durch. Eine Fehlermeldung beendet das Programm sofort, aber alles davor wurde schon ausgegeben.",
    ],
    erklaerung: erkl,
    reiz: code(zeilen),
    optionen: opt,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// S: Welche Funktion ändert die globale Variable?

export const Q2_GLOBAL_SCHLUESSEL_ID = "q2-global-schluessel";

export function q2GlobalSchluessel(seed: number): AufgabeS {
  const z = zufall(seed);
  const g = z.pick(GLOBALE);
  const f = z.pick(FUNKTIONEN);
  const p = z.pick(["wert", "plus", "schritt", "mehr"]);
  const s = z.int(5, 20);
  const n = z.int(2, 4);
  const kopfZ = `def ${f}(${p}):`;
  const bau = (...rumpf: string[]) => [kopfZ, ...rumpf.map((r) => `    ${r}`)];
  const { optionen, richtige } = wahlOptionen(z, [
    codeWahl(bau(`global ${g}`, `${g} += ${p}`), "Funktion", { richtig: true }),
    codeWahl(bau(`${g} += ${p}`), "Funktion", { hinweis: "Ohne global ist die Variable in der Funktion lokal. Hier wird sie benutzt, bevor sie einen Wert hat, das führt zu einem Fehler.", fehlercode: "oop-global-vergessen" }),
    codeWahl(bau(`neu = ${g} + ${p}`), "Funktion", { hinweis: `Das Ergebnis landet in einer lokalen Variablen neu. Die globale Variable ${g} wird nicht verändert.`, fehlercode: "oop-lokal-statt-global" }),
    codeWahl(bau(`global ${g}`, `${g} = ${p}`), "Funktion", { hinweis: `Hier steht global, aber die Zuweisung ersetzt ${g} durch ${p}. Der alte Wert wird nicht addiert.`, fehlercode: "oop-global-ueberschrieben" }),
  ]);
  return {
    id: Q2_GLOBAL_SCHLUESSEL_ID,
    seed,
    format: "S",
    ...kopf(ORT_LOKAL),
    titel: "Die globale Variable ändern",
    auftrag: `Nach dem Aufruf soll ${g} um ${n} größer sein. Welche Funktion schafft das?`,
    tipps: [
      "Spiele jede Funktion durch: Welchen Wert hat die globale Variable danach?",
      "Soll eine Funktion einer globalen Variablen einen neuen Wert zuweisen, muss sie das mit global ankündigen.",
      "Prüfe an jeder Funktion zwei Fragen: Arbeitet sie mit der globalen Variablen? Und rechnet sie mit dem alten Wert weiter, oder ersetzt sie ihn?",
    ],
    erklaerung: `Richtig ist global ${g} und ${g} += ${p}. Ohne global wäre ${g} lokal, mit = ${p} würde der alte Wert ersetzt statt erhöht.`,
    reiz: code([`${g} = ${s}`, `${f}(${n})`, `print(${g})`]),
    optionen: optionen.map((o, i) => ({ ...o, text: `Funktion ${"ABCD"[i]}` })),
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// K: Die Ausgaben der Reihe nach

export const Q2_LOKAL_AUSGABEN_ID = "q2-lokal-ausgaben";

export function q2LokalAusgaben(seed: number): AufgabeK {
  const z = zufall(seed);
  const g = z.pick(GLOBALE);
  const a = z.int(5, 20);
  const b = z.int(2, 9);
  const c = z.int(2, 9);
  const reihenfolge = z.pick([["probe", "print", "aendern", "print"], ["aendern", "probe", "print"], ["probe", "aendern", "print", "probe"]] as const);
  const zeilen = [`${g} = ${a}`, "", "def probe():", `    ${g} = ${b}`, `    print(${g})`, "", "def aendern():", `    global ${g}`, `    ${g} += ${c}`, `    print(${g})`, ""];
  const ausgaben: { zeile: number; wert: number }[] = [];
  let global = a;
  for (const schritt of reihenfolge) {
    if (schritt === "probe") {
      zeilen.push("probe()");
      ausgaben.push({ zeile: 5, wert: b });
    } else if (schritt === "aendern") {
      zeilen.push("aendern()");
      global += c;
      ausgaben.push({ zeile: 10, wert: global });
    } else {
      zeilen.push(`print(${g})`);
      ausgaben.push({ zeile: zeilen.length, wert: global });
    }
  }
  return {
    id: Q2_LOKAL_AUSGABEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_LOKAL),
    titel: "Die Ausgaben der Reihe nach",
    auftrag: "Das Programm gibt mehrere Zahlen aus. Trage sie in der Reihenfolge der Ausgabe ein.",
    tipps: [
      "Die Funktionen laufen erst, wenn sie aufgerufen werden. Beginne mit der ersten Zeile unter den Funktionen.",
      `Wenn probe() ${g} ausgibt, ist das die lokale Variable. Wenn aendern() ${g} ausgibt, ist es die globale.`,
      "Merke dir den aktuellen Wert der globalen Variablen. Nur aendern() verändert sie.",
    ],
    erklaerung: `Die globale Variable beginnt bei ${a}. probe() setzt nur eine lokale Variable auf ${b} und druckt sie. aendern() erhöht die globale Variable um ${c}. Ausgaben der Reihe nach: ${ausgaben.map((x) => x.wert).join(", ")}.`,
    kopf: ["Ausgabe", "Zeile mit print", "Wert"],
    zeilen: ausgaben.map((x, i) => [`${i + 1}.`, `Zeile ${x.zeile}`, zelle(x.wert)]),
    reiz: code(zeilen),
    hinweis: "Die lokale Variable in probe() ändert die globale nicht. Nur aendern() verändert die globale Variable.",
  };
}

// ---------------------------------------------------------------------------
// T: Parameter sind lokal

export const Q2_LOKAL_PARAMETER_ID = "q2-lokal-parameter";

export function q2LokalParameter(seed: number): AufgabeT {
  const z = zufall(seed);
  const v = z.pick(["zahl", "wert", "menge", "punkte"]);
  const a = z.int(3, 12);
  const op = z.pick([
    { name: "verdoppeln", text: `${v} * 2`, f: (x: number) => x * 2 },
    { name: "verdreifachen", text: `${v} * 3`, f: (x: number) => x * 3 },
    { name: "plus_zehn", text: `${v} + 10`, f: (x: number) => x + 10 },
  ]);
  const f = op.name;
  // bei + 10 ergäbe die Differenz immer 10, daher dort immer die Summe
  const mitPlus = z.int(0, 1) === 0 || op.name === "plus_zehn";
  const neu = op.f(a);
  const antwort = mitPlus ? a + neu : neu - a;
  const zeilen = [`def ${f}(${v}):`, `    ${v} = ${op.text}`, `    return ${v}`, "", `${v} = ${a}`, `ergebnis = ${f}(${v})`, mitPlus ? `print(${v} + ergebnis)` : `print(ergebnis - ${v})`];
  return {
    id: Q2_LOKAL_PARAMETER_ID,
    seed,
    format: "T",
    ...kopf(ORT_LOKAL),
    titel: "Parameter sind lokal",
    auftrag: "Was gibt das Programm aus? Tippe die Zahl.",
    tipps: [
      `${v} gibt es hier zweimal: als Parameter der Funktion und als Variable im Hauptprogramm.`,
      `Ein Parameter ist ein lokaler Name der Funktion. Beim Aufruf zeigt er auf dasselbe Zahlenobjekt wie die Variable im Hauptprogramm. Die Zuweisung ${v} = ${op.text} bindet nur den lokalen Namen an ein neues Objekt, das Hauptprogramm merkt davon nichts.`,
      `Bestimme zuerst den Rückgabewert der Funktion für den Wert ${a}. Die Variable ${v} im Hauptprogramm behält ihren Wert. Setze beides in die letzte Zeile ein.`,
    ],
    erklaerung: `Die Funktion bekommt das Objekt ${a}, bindet ihren lokalen Namen ${v} an ein neues Objekt ${neu} und gibt es zurück. Die Variable ${v} im Hauptprogramm zeigt weiter auf ${a}. Ausgegeben wird\n${mitPlus ? `${a} + ${neu}` : `${neu} - ${a}`} = ${antwort}`,
    reiz: [code(zeilen)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(antwort)],
    hinweis: "Die Zuweisung in der Funktion bindet nur den lokalen Namen neu. Die Variable im Hauptprogramm zeigt weiter auf ihre Zahl.",
  };
}

// ===========================================================================
// q2-2-5 Datentypen und Referenzen

type Typ = "int" | "float" | "str" | "bool";
const TYP_AUSDRUECKE: readonly { text: string; typ: Typ }[] = [
  { text: "42", typ: "int" },
  { text: "7 // 2", typ: "int" },
  { text: 'len("Hallo")', typ: "int" },
  { text: "3 + 4", typ: "int" },
  { text: "10 % 3", typ: "int" },
  { text: "2 ** 3", typ: "int" },
  { text: 'int("5")', typ: "int" },
  { text: "3.5", typ: "float" },
  { text: "7 / 2", typ: "float" },
  { text: "2 * 1.5", typ: "float" },
  { text: "4.0", typ: "float" },
  { text: "10 / 5", typ: "float" },
  { text: "float(3)", typ: "float" },
  { text: '"42"', typ: "str" },
  { text: '"Lea"', typ: "str" },
  { text: '"3" + "4"', typ: "str" },
  { text: "str(5)", typ: "str" },
  { text: '"ab" * 3', typ: "str" },
  { text: "'7'", typ: "str" },
  { text: "3 > 2", typ: "bool" },
  { text: "True", typ: "bool" },
  { text: "5 == 6", typ: "bool" },
  { text: '"a" in "Hallo"', typ: "bool" },
  { text: "10 % 2 == 0", typ: "bool" },
  { text: "not False", typ: "bool" },
];
const TYP_HINWEIS: Record<Typ, string> = {
  int: "Eine ganze Zahl ohne Komma ist ein int. Auch // und % mit ganzen Zahlen und len() ergeben einen int. ** ergibt nur bei einem Exponenten ab 0 einen int.",
  float: "Eine Zahl mit Komma ist ein float. Auch das Ergebnis einer Division mit / ist immer ein float.",
  str: "Alles in Anführungszeichen ist ein Text (str), auch wenn nur Ziffern darin stehen.",
  bool: "Ein Vergleich liefert True oder False. Ein Wahrheitswert ist ein bool.",
};
const TYP_ERKLAERUNG: Record<Typ, string> = {
  int: "Der Wert ist eine ganze Zahl, also ein int.",
  float: "Der Wert ist eine Zahl mit Komma, also ein float. Eine Division mit / liefert immer einen float.",
  str: "Das ist ein Text, also ein str. Anführungszeichen machen aus allem einen Text.",
  bool: "Das ist ein Wahrheitswert, also ein bool: True oder False.",
};

// ---------------------------------------------------------------------------
// S: Welchen Datentyp hat der Wert? (Erarbeitung)

export const Q2_TYP_ERARBEITUNG_ID = "q2-typ-erarbeitung";

export function q2TypErarbeitung(seed: number): AufgabeS {
  const z = zufall(seed);
  const e = z.pick(TYP_AUSDRUECKE);
  const v = z.pick(["x", "wert", "a", "ergebnis", "zahl", "daten"]);
  const { optionen, richtige } = wahlOptionen(
    z,
    (["int", "float", "str", "bool"] as const).map((t) => (t === e.typ ? textWahl(t, { richtig: true }) : textWahl(t, { hinweis: TYP_HINWEIS[e.typ], fehlercode: `oop-typ-als-${t}` }))),
  );
  return {
    id: Q2_TYP_ERARBEITUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_REF),
    titel: "Datentypen erkennen",
    auftrag: `Welchen Datentyp hat ${v} nach dieser Zeile?`,
    info: {
      titel: "Datentypen",
      absaetze: [
        "Jeder Wert hat einen Datentyp. Er bestimmt, was man damit tun kann: Zahlen kann man rechnen, Text kann man aneinanderhängen. Python merkt sich den Typ selbst.",
        "In Python zeigt jeder Name auf ein Objekt, auch bei Zahlen. int, float, str und bool sind unveränderlich: x = x + 1 bindet den Namen x an ein neues Objekt, das alte bleibt unverändert. Listen und eigene Objekte sind dagegen veränderlich, dazu kommst du gleich.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Datentyp", "Beispiele", "Wofür"],
        zeilen: [
          ["int", "42, -3", "ganze Zahlen"],
          ["float", "3.5, 0.25", "Zahlen mit Komma"],
          ["str", '"Lea", "42"', "Text"],
          ["bool", "True, False", "wahr oder falsch"],
        ],
      },
    },
    tipps: [
      "Achte auf die Form des Ausdrucks: Anführungszeichen, ein Komma, ein Vergleich oder eine Rechnung.",
      "Anführungszeichen ergeben immer einen Text. Ein Vergleich wie < oder == ergibt True oder False.",
      "Bei Rechnungen entscheiden die Zeichen: / ergibt immer einen float, // und % mit ganzen Zahlen einen int.",
    ],
    erklaerung: `${TYP_ERKLAERUNG[e.typ]} ${v} = ${e.text} ergibt den Typ ${e.typ}.`,
    reiz: code([`${v} = ${e.text}`]),
    optionen,
    richtig: richtige[0],
  };
}

// ---------------------------------------------------------------------------
// Z: Attribute und ihre Datentypen

export const Q2_TYP_ZUORDNEN_ID = "q2-typ-zuordnen";

interface TypAttribut {
  name: string;
  text: string;
}
/** Je Klasse drei Attribute für jeden der vier Datentypen; eine Aufgabe nimmt von jedem Typ eins */
const TYP_KONTEXTE: readonly { titel: string; typen: Record<Typ, readonly TypAttribut[]> }[] = [
  {
    titel: "Spielfigur",
    typen: {
      int: [{ name: "leben", text: "Anzahl der Leben" }, { name: "punkte", text: "erreichte Punkte" }, { name: "level", text: "aktuelles Level" }],
      str: [{ name: "name", text: "Name der Figur" }, { name: "beruf", text: "Beruf der Figur" }, { name: "waffe", text: "Name der Waffe" }],
      float: [{ name: "tempo", text: "Geschwindigkeit, z. B. 2,5" }, { name: "groesse", text: "Größe in Metern, z. B. 1,8" }, { name: "gewicht", text: "Gewicht in kg, z. B. 62,5" }],
      bool: [{ name: "lebendig", text: "ist die Figur noch im Spiel?" }, { name: "bewaffnet", text: "trägt die Figur eine Waffe?" }, { name: "unsichtbar", text: "ist die Figur unsichtbar?" }],
    },
  },
  {
    titel: "Buch",
    typen: {
      int: [{ name: "seiten", text: "Anzahl der Seiten" }, { name: "auflage", text: "Nummer der Auflage" }, { name: "jahr", text: "Erscheinungsjahr" }],
      str: [{ name: "titel", text: "Titel des Buchs" }, { name: "autor", text: "Name der Autorin" }, { name: "verlag", text: "Name des Verlags" }],
      float: [{ name: "preis", text: "Preis in Euro mit Cent" }, { name: "gewicht", text: "Gewicht in kg, z. B. 0,4" }, { name: "dicke", text: "Dicke in cm, z. B. 2,5" }],
      bool: [{ name: "ausgeliehen", text: "ist das Buch ausgeliehen?" }, { name: "neu", text: "ist das Buch neu?" }, { name: "vorgemerkt", text: "ist es vorgemerkt?" }],
    },
  },
  {
    titel: "Lampe",
    typen: {
      int: [{ name: "helligkeit", text: "Helligkeitsstufe von 0 bis 10" }, { name: "brenndauer", text: "Brenndauer in ganzen Stunden" }, { name: "sockel", text: "Nummer des Sockels" }],
      str: [{ name: "farbe", text: "Farbe als Wort" }, { name: "hersteller", text: "Name des Herstellers" }, { name: "modell", text: "Name des Modells" }],
      float: [{ name: "leistung", text: "Leistung in Watt, z. B. 7,5" }, { name: "spannung", text: "Spannung in Volt, z. B. 12,5" }, { name: "preis", text: "Preis in Euro mit Cent" }],
      bool: [{ name: "an", text: "ist die Lampe eingeschaltet?" }, { name: "dimmbar", text: "lässt sie sich dimmen?" }, { name: "defekt", text: "ist sie kaputt?" }],
    },
  },
  {
    titel: "Tamagotchi",
    typen: {
      int: [{ name: "alter", text: "Alter in ganzen Tagen" }, { name: "hunger", text: "Hunger als ganze Zahl" }, { name: "spiele", text: "Anzahl der Spiele" }],
      str: [{ name: "name", text: "Name des Tamagotchis" }, { name: "lieblingsessen", text: "Lieblingsessen als Wort" }, { name: "farbe", text: "Farbe als Wort" }],
      float: [{ name: "gewicht", text: "Gewicht in kg, z. B. 1,3" }, { name: "laune", text: "Laune von 0 bis 1, z. B. 0,7" }, { name: "groesse", text: "Größe in cm, z. B. 4,5" }],
      bool: [{ name: "schlaeft", text: "schläft es gerade?" }, { name: "krank", text: "ist es krank?" }, { name: "hungrig", text: "ist es hungrig?" }],
    },
  },
];

export function q2TypZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const k = z.pick(TYP_KONTEXTE);
  const gewaehlt = (["int", "float", "str", "bool"] as const).map((typ) => ({ typ, ...z.pick(k.typen[typ]) }));
  const links = z.mischen(gewaehlt).map((a, i) => ({ id: `l${i}`, anzeige: { art: "text", text: `${a.name}: ${a.text}` } as Anzeige, typ: a.typ }));
  const rechts = z.mischen(["int", "float", "str", "bool"] as const).map((t, i) => ({ id: `r${i}`, anzeige: codeKarte(t), typ: t }));
  const loesung: Record<string, string> = {};
  for (const l of links) loesung[l.id] = rechts.find((r) => r.typ === l.typ)!.id;
  return {
    id: Q2_TYP_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_REF),
    titel: "Den passenden Datentyp wählen",
    auftrag: `Die Klasse ${k.titel} hat vier Attribute. Ordne jedem Attribut den passenden Datentyp zu.`,
    tipps: [
      "Frage bei jedem Attribut: Was für ein Wert wird gespeichert? Eine Zahl, ein Text oder ein Ja oder Nein?",
      "Zahlen ohne Komma sind int, Zahlen mit Komma sind float. Namen und Wörter sind str. Eine Ja-Nein-Frage ist bool.",
      "Zähle Dinge in ganzen Einheiten (int). Messwerte mit Nachkommastellen sind float.",
    ],
    erklaerung: `${gewaehlt.map((a) => `${a.name}: ${a.typ}`).join(", ")}. Der Datentyp richtet sich danach, was das Attribut speichert: ganze Zahl, Kommazahl, Text oder Wahrheitswert.`,
    links: links.map(({ id, anzeige }) => ({ id, anzeige })),
    rechts: rechts.map(({ id, anzeige }) => ({ id, anzeige })),
    loesung,
    hinweis: "int steht für ganze Zahlen, float für Kommazahlen, str für Text und bool für wahr oder falsch.",
  };
}

// ---------------------------------------------------------------------------
// T: Referenz oder Kopie einer Liste

export const Q2_REF_LISTE_ID = "q2-ref-liste";

const LISTEN_NAMEN: readonly (readonly [string, string])[] = [
  ["a", "b"],
  ["x", "y"],
  ["liste1", "liste2"],
  ["werte", "zweite"],
];

export function q2RefListe(seed: number): AufgabeT {
  const z = zufall(seed);
  const [n1, n2] = z.pick(LISTEN_NAMEN);
  const werte = [z.int(1, 9), z.int(1, 9), z.int(1, 9)];
  const neu = z.int(10, 20);
  const variante = z.pick(["referenz", "kopie", "neu"] as const);
  const frage = z.pick(["laenge", "letzte", "summe"] as const);
  const zeilen = [`${n1} = [${werte.join(", ")}]`];
  if (variante === "referenz") zeilen.push(`${n2} = ${n1}`, `${n2}.append(${neu})`);
  else if (variante === "kopie") zeilen.push(`${n2} = ${n1}.copy()`, `${n2}.append(${neu})`);
  else zeilen.push(`${n2} = ${n1}`, `${n2} = ${n2} + [${neu}]`);
  const geteilt = variante === "referenz";
  const inhalt = geteilt ? [...werte, neu] : werte;
  zeilen.push(frage === "laenge" ? `print(len(${n1}))` : frage === "letzte" ? `print(${n1}[-1])` : `print(sum(${n1}))`);
  const antwort = frage === "laenge" ? inhalt.length : frage === "letzte" ? inhalt[inhalt.length - 1] : inhalt.reduce((s, x) => s + x, 0);
  const erkl = {
    referenz: `${n2} = ${n1} erzeugt keine neue Liste, sondern gibt ihr nur einen zweiten Namen: Beide Namen zeigen auf dasselbe Objekt. append über ${n2} verändert deshalb auch ${n1}.`,
    kopie: `${n1}.copy() erzeugt eine neue Liste. ${n2} zeigt auf diese Kopie, append ändert nur sie. ${n1} bleibt unverändert.`,
    neu: `${n2} + [${neu}] erzeugt eine neue Liste, und ${n2} zeigt danach auf sie. Die ursprüngliche Liste, auf die ${n1} zeigt, bleibt unverändert.`,
  }[variante];
  return {
    id: Q2_REF_LISTE_ID,
    seed,
    format: "T",
    ...kopf(ORT_REF),
    titel: "Eine Liste, zwei Namen",
    auftrag: "Was gibt das Programm aus? Tippe die Zahl.",
    tipps: [
      "Achte auf die zweite Zeile: Wird dort eine neue Liste erzeugt, oder bekommt die Liste nur einen zweiten Namen?",
      {
        referenz: `Eine Zuweisung wie ${n2} = ${n1} erzeugt keine Liste, sondern nur einen zweiten Namen. Eine Liste ist veränderlich: Ändert man sie über einen Namen, sieht man die Änderung auch über den anderen.`,
        kopie: `Frage dich, was ${n1}.copy() liefert: ein neues Objekt oder nur einen zweiten Namen für dieselbe Liste? Eine Liste ist veränderlich, eine Änderung sieht man über jeden Namen, der auf sie zeigt.`,
        neu: `Bei ${n2} = ${n2} + [${neu}] wird rechts zuerst eine Liste berechnet, danach bindet die Zuweisung den Namen ${n2} an das Ergebnis. Frage dich, auf welche Liste ${n1} zeigt.`,
      }[variante],
      {
        referenz: `Prüfe die dritte Zeile: append verändert die Liste, auf die der Name davor zeigt. Welche Namen zeigen auf diese Liste?`,
        kopie: `Prüfe die dritte Zeile: append verändert die Liste, auf die der Name davor zeigt. Welcher Name zeigt auf welche Liste?`,
        neu: `Prüfe die dritte Zeile: Der Ausdruck mit + verändert keine Liste, er berechnet eine neue. Was passiert mit der alten?`,
      }[variante],
    ],
    erklaerung: `${erkl}\n${n1} enthält am Ende ${inhalt.join(", ")}.`,
    reiz: [code(zeilen)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(antwort)],
    hinweis: "Prüfe, ob die zweite Variable auf dieselbe Liste zeigt oder auf eine neue, und welche Liste die Ausgabe liest.",
  };
}

// ---------------------------------------------------------------------------
// S: Zahl oder Objekt: Was gibt print aus?

export const Q2_REF_INT_OBJEKT_ID = "q2-ref-int-objekt";

export function q2RefIntObjekt(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const objekt = z.int(0, 1) === 0;
    const k = z.pick(KONTEXTE);
    const A = z.int(12, 40);
    const D = z.int(2, 9);
    if (A === 2 * D || A <= D) continue;
    const [n1, n2] = z.auswahl(objekt ? k.obj : (["x", "y", "a", "b", "p", "q"] as const), 2);
    let zeilen: string[];
    let richtig: number;
    let werte: { zahl: number; hinweis: string; fehlercode: string }[];
    let erkl: string;
    if (objekt) {
      zeilen = [...klassenZeilen(k, { methoden: ["minus"] }), "", erzeuge(k, n1, A), `${n2} = ${n1}`, `${n2}.${k.minus.name}(${D})`, `print(${n1}.${k.haupt})`];
      richtig = A - D;
      erkl = `${n2} = ${n1} erzeugt kein neues Objekt. Beide Namen zeigen auf dasselbe Objekt. ${n2}.${k.minus.name}(${D}) ändert es, also sieht auch ${n1} den neuen Wert:\n${A} - ${D} = ${richtig}`;
      werte = [
        { zahl: A, hinweis: `Mit ${n2} = ${n1} entsteht keine Kopie. Beide Namen zeigen auf dasselbe Objekt, die Änderung über ${n2} ist auch bei ${n1} sichtbar.`, fehlercode: "oop-objekt-kopie-gedacht" },
        { zahl: A + D, hinweis: `${k.minus.name} verringert den Wert. Lies die Methode in der Klasse noch einmal.`, fehlercode: "oop-wert-falsch-gerechnet" },
        { zahl: D, hinweis: "Das Objekt behält seinen Startwert, nur um den Betrag verringert. Es wird nicht auf den Betrag gesetzt.", fehlercode: "oop-wert-falsch-gerechnet" },
      ];
    } else {
      const plus = z.int(0, 1) === 0;
      zeilen = [`${n1} = ${A}`, `${n2} = ${n1}`, `${n2} = ${n2} ${plus ? "+" : "-"} ${D}`, `print(${n1})`];
      richtig = A;
      erkl = `Eine Zahl (int) ist unveränderlich. ${n2} = ${n2} ${plus ? "+" : "-"} ${D} bindet ${n2} an ein neues Zahlenobjekt, das alte bleibt unverändert. ${n1} zeigt weiter darauf und behält ${A}.`;
      werte = [
        { zahl: plus ? A + D : A - D, hinweis: `Zahlen sind unveränderlich. Die Zuweisung an ${n2} bindet ${n2} an ein neues Zahlenobjekt und lässt ${n1} unberührt.`, fehlercode: "oop-int-teilt-wert" },
        { zahl: plus ? A - D : A + D, hinweis: `Prüfe die Rechenrichtung, und denke daran: ${n1} wird gar nicht verändert.`, fehlercode: "oop-wert-falsch-gerechnet" },
        { zahl: D, hinweis: `${n1} bekommt in der ersten Zeile seinen Wert und wird danach nicht mehr zugewiesen.`, fehlercode: "oop-wert-falsch-gerechnet" },
      ];
    }
    if (new Set([richtig, ...werte.map((w) => w.zahl)]).size < 4) continue;
    const { optionen, richtige } = wahlOptionen(z, [textWahl(String(richtig), { richtig: true }), ...werte.map((w) => textWahl(String(w.zahl), { hinweis: w.hinweis, fehlercode: w.fehlercode }))]);
    return {
      id: Q2_REF_INT_OBJEKT_ID,
      seed,
      format: "S",
      ...kopf(ORT_REF),
      titel: "Zahl oder Objekt: Was gibt print aus?",
      auftrag: "Was gibt das Programm aus?",
      tipps: [
        "Achte darauf, was in der Zeile mit dem zweiten Namen passiert: Entsteht etwas Neues, oder bekommt das Vorhandene nur einen Namen dazu?",
        "In Python zeigt jeder Name auf ein Objekt. Zahlen (int) sind unveränderlich: Eine neue Zuweisung bindet den Namen an ein neues Objekt. Eigene Objekte sind veränderlich, und jeder Name, der auf sie zeigt, sieht die Änderung.",
        "Prüfe, ob die Änderung die Zahl neu zuweist oder das Objekt selbst verändert. Nur das Objekt ist von beiden Namen aus sichtbar.",
      ],
      erklaerung: erkl,
      reiz: code(zeilen),
      optionen,
      richtig: richtige[0],
    };
  }
}

// ---------------------------------------------------------------------------
// K: Referenzen und Objektzustand

export const Q2_REF_ZUSTAND_ID = "q2-ref-zustand";

export function q2RefZustand(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const k = z.pick(KONTEXTE);
    const namen = [...k.obj];
    const struktur = z.pick([0, 1, 2] as const);
    // gruppe[i]: zu welchem Objekt gehört der i-te Name
    const gruppe = struktur === 0 ? [0, 0, 1] : struktur === 1 ? [0, 1, 1] : [0, 1, 0];
    const start = [z.int(k.start[0], k.start[1]), z.int(k.start[0], k.start[1])];
    const erzeugen: string[] = [];
    const gesehen = new Set<number>();
    const erstes: Record<number, string> = {};
    gruppe.forEach((gr, i) => {
      if (gesehen.has(gr)) erzeugen.push(`${namen[i]} = ${erstes[gr]}`);
      else {
        gesehen.add(gr);
        erstes[gr] = namen[i];
        erzeugen.push(erzeuge(k, namen[i], start[gr]));
      }
    });
    const stand = [...start];
    const schritte: { name: number; a: Aufruf }[] = [];
    for (let i = 0; i < 3; i++) {
      const name = z.int(0, 2);
      const a = zufallsAufrufe(z, stand[gruppe[name]], 1, false)[0];
      stand[gruppe[name]] = wende(stand[gruppe[name]], a);
      schritte.push({ name, a });
    }
    // beide Objekte werden verändert
    if (new Set(schritte.map((s) => gruppe[s.name])).size < 2) continue;
    const klasseZ = klassenZeilen(k, { methoden: gebrauchte(schritte.map((s) => s.a)) });
    const zeilen = [...klasseZ, "", ...erzeugen, ...schritte.map((s) => aufrufText(k, namen[s.name], s.a))];
    const ersteZeile = klasseZ.length + 2;
    const werte = [...start];
    const zeileNr = (i: number) => ersteZeile + erzeugen.length + i;
    const rows: KZelle[][] = [[`Zeile ${ersteZeile + erzeugen.length - 1}`, ...gruppe.map((gr) => String(werte[gr]))]];
    schritte.forEach((s, i) => {
      werte[gruppe[s.name]] = wende(werte[gruppe[s.name]], s.a);
      rows.push([`Zeile ${zeileNr(i)}`, ...gruppe.map((gr) => zelle(werte[gr]))]);
    });
    const geteilt = namen.filter((_, i) => gruppe.filter((g) => g === gruppe[i]).length > 1);
    return {
      id: Q2_REF_ZUSTAND_ID,
      seed,
      format: "K",
      ...kopf(ORT_REF),
      titel: "Referenzen verfolgen",
      auftrag: `Trage ein, welchen Wert ${k.haupt} bei jedem der drei Objektnamen nach jeder Zeile hat.`,
      tipps: [
        "Prüfe zuerst, welche Namen ein neues Objekt bekommen und welche nur einen zweiten Namen für ein vorhandenes Objekt.",
        "Zwei Namen für dasselbe Objekt haben immer denselben Wert. Ändert sich das Objekt, ändert sich die Anzeige bei beiden Namen.",
        "Beginne mit der gegebenen Zeile. Frage bei jedem Aufruf: Welches Objekt steckt hinter dem Namen vor dem Punkt, und welche Namen zeigen noch darauf?",
      ],
      erklaerung: `${geteilt.join(" und ")} zeigen auf dasselbe Objekt, der dritte Name zeigt auf ein eigenes. Ein Aufruf über einen der beiden gemeinsamen Namen ändert den Wert bei beiden.`,
      kopf: ["Nach", ...namen.map((n) => `${n}.${k.haupt}`)],
      zeilen: rows,
      reiz: code(zeilen),
      hinweis: "Zwei Namen, die auf dasselbe Objekt zeigen, haben immer denselben Wert.",
    };
  }
}

// ---------------------------------------------------------------------------
// S (mehrere): is und ==

export const Q2_REF_VERGLEICH_ID = "q2-ref-vergleich";

export function q2RefVergleich(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const namen = [...z.mischen(k.obj)];
  const paar = z.pick([[0, 1], [0, 2], [1, 2]] as const);
  const [i, j] = paar;
  const rest = [0, 1, 2].find((x) => x !== i && x !== j)!;
  const wert = z.int(k.start[0], k.start[1]);
  const gleich = z.int(0, 1) === 0;
  const wertRest = gleich ? wert : wert + z.int(1, 5);
  const erzeugen: string[] = [];
  for (let n = 0; n < 3; n++) {
    if (n === j) erzeugen.push(`${namen[j]} = ${namen[i]}`);
    else erzeugen.push(erzeuge(k, namen[n], n === rest ? wertRest : wert));
  }
  const [p, q, s] = [namen[i], namen[j], namen[rest]];
  const { optionen, richtige } = wahlOptionen(z, [
    textWahl(`${p} is ${q}`, { richtig: true }),
    textWahl(`${p} == ${q}`, { richtig: true }),
    textWahl(`${p} is ${s}`, { hinweis: `is prüft, ob beide Namen auf dasselbe Objekt zeigen. ${s} hat ein eigenes Objekt.`, fehlercode: "oop-is-gleich-verwechselt" }),
    textWahl(`${p} == ${s}`, { hinweis: "Ohne eigene Vergleichsmethode prüft == bei Objekten nur, ob es dasselbe Objekt ist, nicht ob die Attribute gleich sind.", fehlercode: "oop-gleichheit-attribute-gedacht" }),
    gleich
      ? textWahl(`${p}.${k.haupt} == ${s}.${k.haupt}`, { richtig: true })
      : textWahl(`${p}.${k.haupt} == ${s}.${k.haupt}`, { hinweis: `Die Attribute haben verschiedene Werte: ${wert} und ${wertRest}.`, fehlercode: "oop-wert-falsch-gerechnet" }),
  ]);
  return {
    id: Q2_REF_VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(ORT_REF),
    titel: "Dasselbe Objekt oder nur gleich?",
    auftrag: "Welche der Ausdrücke ergeben nach dem Programm True? Wähle alle.",
    tipps: [
      "Prüfe zuerst, welche Namen auf dasselbe Objekt zeigen. Ein Name, der mit einer Klasse und Klammern entsteht, bekommt ein neues Objekt.",
      "is fragt: Ist es dasselbe Objekt? Bei einer Klasse ohne eigenen Vergleich fragt == dasselbe. Attribute vergleichst du, indem du sie einzeln hinschreibst.",
      "Gehe die Ausdrücke einzeln durch: Gehören beide Namen zum selben Objekt? Und bei den Attributen: Sind die Zahlen gleich?",
    ],
    erklaerung: `${p} und ${q} zeigen auf dasselbe Objekt, darum sind ${p} is ${q} und ${p} == ${q} wahr. ${s} ist ein eigenes Objekt: ${p} is ${s} und ${p} == ${s} sind falsch, auch wenn die Attribute ${gleich ? "gleich" : "verschieden"} sind. ${p}.${k.haupt} == ${s}.${k.haupt} vergleicht nur die Zahlen und ist ${gleich ? `wahr, weil beide ${wert} sind` : `falsch, weil ${wert} und ${wertRest} verschieden sind`}.`,
    reiz: code([...klassenZeilen(k), "", ...erzeugen]),
    optionen,
    richtig: richtige[0],
    richtigMehrere: richtige,
  };
}

// ---------------------------------------------------------------------------
// T: Zahl und Objekt als Parameter

export const Q2_REF_PARAMETER_ID = "q2-ref-parameter";

export function q2RefParameter(seed: number): AufgabeT {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const obj = z.pick(k.obj);
  const A = z.int(12, 40);
  const D = z.int(2, 9);
  const B = z.int(3, 12);
  const intOp = z.pick([
    { text: "zahl * 2", f: (x: number) => x * 2 },
    { text: "zahl + 10", f: (x: number) => x + 10 },
  ]);
  const zeilen = [
    ...klassenZeilen(k, { methoden: ["minus"] }),
    "",
    "def veraendere(objekt):",
    `    objekt.${k.minus.name}(${D})`,
    "",
    "def verdopple(zahl):",
    `    zahl = ${intOp.text}`,
    "",
    erzeuge(k, obj, A),
    `n = ${B}`,
    `veraendere(${obj})`,
    "verdopple(n)",
    `print(${obj}.${k.haupt} + n)`,
  ];
  const antwort = A - D + B;
  return {
    id: Q2_REF_PARAMETER_ID,
    seed,
    format: "T",
    ...kopf(ORT_REF),
    titel: "Objekt und Zahl als Parameter",
    auftrag: "Was gibt das Programm aus? Tippe die Zahl.",
    tipps: [
      "Beide Funktionen bekommen etwas übergeben: ein Objekt und eine Zahl. Prüfe für beide, ob sich die Variable im Hauptprogramm danach ändert.",
      "Beim Aufruf zeigt der Parameter auf dasselbe Objekt wie die Variable im Hauptprogramm, bei Objekt und Zahl gleichermaßen. Der Unterschied: Das Objekt der Klasse ist veränderlich, eine Zahl nicht.",
      `Die Methode ${k.minus.name} verändert das Objekt selbst, die Zuweisung an zahl bindet nur den lokalen Namen neu. Setze beide Endwerte in die letzte Zeile ein.`,
    ],
    erklaerung: `veraendere bekommt dasselbe Objekt, darum ändert ${k.minus.name}(${D}) ${obj}.${k.haupt} von ${A} auf ${A - D}. in verdopple zeigt zahl zunächst auf dasselbe Zahlenobjekt wie n, aber die Zuweisung bindet nur den lokalen Namen zahl an ein neues Objekt. n zeigt weiter auf ${B}. Ausgegeben wird\n${A - D} + ${B} = ${antwort}`,
    reiz: [code(zeilen)],
    eingabe: { label: "Ausgabe", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(antwort)],
    hinweis: "Das Objekt der Klasse ist veränderlich, die Methode ändert es selbst. Bei der Zahl bindet die Zuweisung nur den lokalen Namen neu, n bleibt gleich.",
  };
}

// ---------------------------------------------------------------------------

export const Q2_2_EINTRAEGE: readonly Katalogeintrag[] = [
  // q2-2-1 Klasse und Objekt
  eintrag(ORT_KLASSE, { id: Q2_KLASSE_BEGRIFFE_ID, format: "S", titel: "Begriffe der Klasse erkennen", generator: q2KlasseBegriffe }),
  eintrag(ORT_KLASSE, { id: Q2_KLASSE_AUSGABE_ID, format: "T", titel: "Was gibt das Programm aus?", generator: q2KlasseAusgabe }),
  eintrag(ORT_KLASSE, { id: Q2_OBJEKT_ZUSTAND_ID, format: "K", titel: "Zustand der Objekte verfolgen", generator: q2ObjektZustand }),
  eintrag(ORT_KLASSE, { id: Q2_OBJEKTE_UNABHAENGIG_ID, format: "S", titel: "Zwei Objekte, zwei Zustände", generator: q2ObjekteUnabhaengig }),
  eintrag(ORT_KLASSE, { id: Q2_KLASSE_ORDNEN_ID, format: "O", titel: "Eine Klasse zusammensetzen", generator: q2KlasseOrdnen }),
  eintrag(ORT_KLASSE, { id: Q2_KLASSE_WAEHLEN_ID, format: "S", titel: "Die richtige Klasse finden", generator: q2KlasseWaehlen }),
  // q2-2-2 Klassendiagramm
  eintrag(ORT_DIAGRAMM, { id: Q2_DIAGRAMM_LESEN_ID, format: "S", titel: "Das Klassendiagramm lesen", generator: q2DiagrammLesen }),
  eintrag(ORT_DIAGRAMM, { id: Q2_DIAGRAMM_ZUORDNEN_ID, format: "Z", titel: "Python-Zeilen und Diagramm", generator: q2DiagrammZuordnen }),
  eintrag(ORT_DIAGRAMM, { id: Q2_DIAGRAMM_ZU_CODE_ID, format: "S", titel: "Zum Diagramm die Klasse finden", generator: q2DiagrammZuCode }),
  eintrag(ORT_DIAGRAMM, { id: Q2_CODE_ZU_DIAGRAMM_ID, format: "S", titel: "Zur Klasse das Diagramm finden", generator: q2CodeZuDiagramm }),
  eintrag(ORT_DIAGRAMM, { id: Q2_DIAGRAMM_PROGRAMM_ID, format: "S", titel: "Welche Klasse braucht das Programm?", generator: q2DiagrammProgramm }),
  eintrag(ORT_DIAGRAMM, { id: Q2_DIAGRAMM_ENTWERFEN_ID, format: "S", titel: "Ein Klassendiagramm entwerfen", generator: q2DiagrammEntwerfen }),
  // q2-2-3 Parameter und Rückgabe
  eintrag(ORT_PARAM, { id: Q2_PARAM_BEGRIFFE_ID, format: "S", titel: "Parameter und Rückgabewert erkennen", generator: q2ParamBegriffe }),
  eintrag(ORT_PARAM, { id: Q2_RETURN_WERT_ID, format: "T", titel: "Welchen Wert gibt die Methode zurück?", generator: q2ReturnWert }),
  eintrag(ORT_PARAM, { id: Q2_RETURN_PRINT_ID, format: "S", titel: "return oder print?", generator: q2ReturnPrint }),
  eintrag(ORT_PARAM, { id: Q2_PARAM_TABELLE_ID, format: "K", titel: "Parameter und Rückgabe verfolgen", generator: q2ParamTabelle }),
  eintrag(ORT_PARAM, { id: Q2_METHODE_BESCHREIBEN_ID, format: "S", titel: "Was tut die Methode?", generator: q2MethodeBeschreiben }),
  eintrag(ORT_PARAM, { id: Q2_METHODE_WAEHLEN_ID, format: "S", titel: "Die richtige Methode finden", generator: q2MethodeWaehlen }),
  eintrag(ORT_PARAM, { id: Q2_ZEILEN_ORDNEN_ID, format: "O", titel: "Eine Methode ordnen", generator: q2ZeilenOrdnen }),
  // q2-2-4 Lokal und global
  eintrag(ORT_LOKAL, { id: Q2_LOKAL_BEGRIFFE_ID, format: "S", titel: "Lokal, global oder Attribut?", generator: q2LokalBegriffe }),
  eintrag(ORT_LOKAL, { id: Q2_LOKAL_AUSGABE_ID, format: "T", titel: "Lokal oder global: Was wird ausgegeben?", generator: q2LokalAusgabe }),
  eintrag(ORT_LOKAL, { id: Q2_LOKAL_SICHTBAR_ID, format: "S", titel: "Wo ist die Variable sichtbar?", generator: q2LokalSichtbar }),
  eintrag(ORT_LOKAL, { id: Q2_GLOBAL_SCHLUESSEL_ID, format: "S", titel: "Die globale Variable ändern", generator: q2GlobalSchluessel }),
  eintrag(ORT_LOKAL, { id: Q2_LOKAL_AUSGABEN_ID, format: "K", titel: "Die Ausgaben der Reihe nach", generator: q2LokalAusgaben }),
  eintrag(ORT_LOKAL, { id: Q2_LOKAL_PARAMETER_ID, format: "T", titel: "Parameter sind lokal", generator: q2LokalParameter }),
  // q2-2-5 Datentypen und Referenzen
  eintrag(ORT_REF, { id: Q2_TYP_ERARBEITUNG_ID, format: "S", titel: "Datentypen erkennen", generator: q2TypErarbeitung }),
  eintrag(ORT_REF, { id: Q2_TYP_ZUORDNEN_ID, format: "Z", titel: "Den passenden Datentyp wählen", generator: q2TypZuordnen }),
  eintrag(ORT_REF, { id: Q2_REF_LISTE_ID, format: "T", titel: "Eine Liste, zwei Namen", generator: q2RefListe }),
  eintrag(ORT_REF, { id: Q2_REF_INT_OBJEKT_ID, format: "S", titel: "Zahl oder Objekt: Was gibt print aus?", generator: q2RefIntObjekt }),
  eintrag(ORT_REF, { id: Q2_REF_ZUSTAND_ID, format: "K", titel: "Referenzen verfolgen", generator: q2RefZustand }),
  eintrag(ORT_REF, { id: Q2_REF_VERGLEICH_ID, format: "S", titel: "Dasselbe Objekt oder nur gleich?", generator: q2RefVergleich }),
  eintrag(ORT_REF, { id: Q2_REF_PARAMETER_ID, format: "T", titel: "Objekt und Zahl als Parameter", generator: q2RefParameter }),
];
