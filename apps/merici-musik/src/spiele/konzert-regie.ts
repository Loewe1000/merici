// „Konzert-Regie“ (Jahrgang 5, Kapitel 3 „Dynamik, Tempo und Ausdruck“): Ordnen und Einstellen, ganz ohne Uhr und ohne Ton.
// Stufe 1: Lautstärkezeichen auf einer Leiter ordnen. Stufe 2: Tempobegriffe ordnen und Veränderungen (crescendo, decrescendo,
// accelerando, ritardando) zuordnen. Stufe 3: Szenen mit Lautstärke, Tempo und Veränderung passend einstellen.
// Rein rechnerisch (ohne React, ohne Speicher): Regeln, Aufgaben aus einem Startwert, Rückmeldungen, Fehlerzählung und eine
// Simulation für die Rundenlängen. Oberfläche: ui/KonzertRegie.tsx. Test: konzert-regie.test.ts.
// Rückmeldungen nennen den Vergleich oder die Richtung, nie die Lösung der Aufgabe; erst nach dem zweiten Fehler an derselben
// Karte (oder derselben Szene) rastet die Lösung ein und wird erklärt.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { fehlerEintragen, LEERES_FEHLERBUCH, type Fehlerbuch } from "./fehlerbuch";

export const SPIEL_ID = "konzert-regie";
export const BLOCK_ID = "spiel-konzert-regie";

export const KONZERT_REGIE: SpielAnmeldung = {
  block: BLOCK_ID,
  solo: {
    id: SPIEL_ID,
    titel: "Konzert-Regie",
    kurz: "Du bist die Regie im Konzert. Bringe Lautstärken und Tempi in die richtige Reihenfolge und stelle jede Szene passend ein.",
    stufen: {
      1: "Ordne die Lautstärken von leise bis laut auf der Leiter.",
      2: "Ordne Tempobegriffe und sortiere, was lauter, leiser, schneller oder langsamer wird.",
      3: "Stelle Lautstärke und Tempo für jede Szene richtig ein.",
    },
    ziel: "Hole das ganze Orchester auf die Bühne. In Stufe 1 darfst du bis zu 7 Fehler machen, in Stufe 2 und 3 bis zu 5.",
    anleitung: "Tippe eine Karte und dann ihren Platz. In Stufe 3 stellst du die Regler ein und tippst „Einstellen“. Tastatur: Pfeile wählen die Karte, Zahlen den Platz. In den Szenen wählt Tab den Regler, Pfeile oder Zahlen stellen ihn ein.",
  },
};

export type Stufe = 1 | 2 | 3;
export const STUFEN: readonly Stufe[] = [1, 2, 3];

/** Wie viele Fehler eine Stufe erlaubt: Beim Fehler Nummer `schluss` ist die Runde zu Ende (geschafft: höchstens schluss − 1) */
export const SCHLUSS: Record<Stufe, number> = { 1: 8, 2: 6, 3: 6 };
/** Aufgaben je Stufe (Orchestermitglieder): Leitern und Fächer mit je vier Karten, in Stufe 3 neun Szenen */
export const AUFGABEN: Record<Stufe, number> = { 1: 7, 2: 7, 3: 9 };

// ---------- Begriffe ----------

export type Achse = "laut" | "tempo";

export interface Begriff {
  id: string;
  /** Platz in der Reihe, 0 = leiseste bzw. langsamste */
  rang: number;
  /** italienischer Name, ausgeschrieben */
  name: string;
  /** deutsche Erklärung */
  erklaerung: string;
}

export const LAUTSTAERKE: readonly Begriff[] = [
  { id: "pp", rang: 0, name: "pianissimo", erklaerung: "sehr leise" },
  { id: "p", rang: 1, name: "piano", erklaerung: "leise" },
  { id: "mp", rang: 2, name: "mezzopiano", erklaerung: "mittelleise" },
  { id: "mf", rang: 3, name: "mezzoforte", erklaerung: "mittellaut" },
  { id: "f", rang: 4, name: "forte", erklaerung: "laut" },
  { id: "ff", rang: 5, name: "fortissimo", erklaerung: "sehr laut" },
];

/** Die Erklärungen gleichen den Texten des Kapitels jg5-3 (kapitel/jg5-3-ausdruck.ts); die Reihe ist mit der Lehrkraft zu bestätigen. */
export const TEMPO: readonly Begriff[] = [
  { id: "largo", rang: 0, name: "largo", erklaerung: "sehr langsam und breit" },
  { id: "adagio", rang: 1, name: "adagio", erklaerung: "langsam und getragen" },
  { id: "andante", rang: 2, name: "andante", erklaerung: "ruhig gehend" },
  { id: "moderato", rang: 3, name: "moderato", erklaerung: "mäßig" },
  { id: "allegro", rang: 4, name: "allegro", erklaerung: "schnell und lebhaft" },
  { id: "presto", rang: 5, name: "presto", erklaerung: "sehr schnell" },
];

export interface Veraenderung {
  id: "crescendo" | "decrescendo" | "accelerando" | "ritardando";
  achse: Achse;
  /** Bedeutung als Wort („wird lauter“) */
  bedeutung: string;
  /** Zeichen in der Notenschrift (nur bei Lautstärke) */
  zeichen?: "<" | ">";
  gegenteil: Veraenderung["id"];
  /** Merkhilfe, die die Lösung nur andeutet (erster Fehler) */
  merk: string;
  /** voller Erklärsatz (zweiter Fehler und Fehlerbuch) */
  satz: string;
}

export const VERAENDERUNGEN: readonly Veraenderung[] = [
  { id: "crescendo", achse: "laut", bedeutung: "wird lauter", zeichen: "<", gegenteil: "decrescendo",
    merk: "„crescendo“ kommt von „wachsen“.",
    satz: "„crescendo“ heißt: Es wird lauter. Das Zeichen „<“ öffnet sich wie ein Trichter, der Klang wird größer." },
  { id: "decrescendo", achse: "laut", bedeutung: "wird leiser", zeichen: ">", gegenteil: "crescendo",
    merk: "„decrescendo“ kommt von „abnehmen“.",
    satz: "„decrescendo“ heißt: Es wird leiser. Das Zeichen „>“ schließt sich wie ein Trichter, der Klang wird kleiner." },
  { id: "accelerando", achse: "tempo", bedeutung: "wird schneller", gegenteil: "ritardando",
    merk: "„accelerando“ kommt von „beschleunigen“.",
    satz: "„accelerando“ heißt: Es wird schneller, wie ein Auto, das beschleunigt." },
  { id: "ritardando", achse: "tempo", bedeutung: "wird langsamer", gegenteil: "accelerando",
    merk: "„ritardando“ kommt von „verzögern“.",
    satz: "„ritardando“ heißt: Es wird langsamer, die Musik wird gebremst." },
];

const veraenderung = (id: string): Veraenderung => VERAENDERUNGEN.find((v) => v.id === id)!;
const begriffe = (achse: Achse): readonly Begriff[] => (achse === "laut" ? LAUTSTAERKE : TEMPO);
const komparativ = (achse: Achse): [string, string] => (achse === "laut" ? ["leiser", "lauter"] : ["langsamer", "schneller"]);
/** Italienische Begriffe stehen in Anführungszeichen und klein (auch am Satzanfang) */
const q = (text: string): string => `„${text}“`;

// ---------- Szenen (Stufe 3) ----------

/** Wörter für die Lautstärke (so steht es im Kapitel); jedes Wort meint genau ein Zeichen (Rang) */
export const LAUT_STICHWORTE: Readonly<Record<string, number>> = {
  "sehr leise": 0, leise: 1, mittelleise: 2, mittellaut: 3, laut: 4, "sehr laut": 5,
};
/** Wörter für das Tempo (Wörter des Kapitels): jedes Wort meint genau einen Begriff (Rang) */
export const TEMPO_STICHWORTE: Readonly<Record<string, number>> = {
  "sehr langsam": 0, langsam: 1, ruhig: 2, mäßig: 3, schnell: 4, "sehr schnell": 5,
};
const wortZu = (liste: Readonly<Record<string, number>>, rang: number): string => Object.keys(liste).find((k) => liste[k] === rang)!;

export type SzenenSymbol = "moon" | "footprints" | "cloud-lightning" | "cloud-sun" | "rabbit" | "car" | "train-front" | "party-popper" | "paw-print" | "music";

/** Fenster der richtigen Werte: von Rang bis Rang (höchstens drei benachbarte) */
export type Fenster = readonly [number, number];

export interface Szene {
  id: string;
  titel: string;
  /** Beschreibung der Szene ohne den Titel zu wiederholen */
  text: string;
  symbol: SzenenSymbol;
  /** Richtige Lautstärken. Nennt der Text das Wort ausdrücklich (`lautWort`), gilt genau dieser eine Wert, sonst höchstens drei benachbarte, die alle fachlich passen. */
  laut: Fenster;
  tempo: Fenster;
  /** Wort, das der Text für die Lautstärke ausdrücklich nennt */
  lautWort?: keyof typeof LAUT_STICHWORTE;
  /** Wort, das der Text für das Tempo ausdrücklich nennt */
  tempoWort?: keyof typeof TEMPO_STICHWORTE;
  veraend: Veraenderung["id"] | "keine";
}

/** Lautstärke und Tempo laufen nicht gleich: Hase (leise, schnell), Gewitter am Ende (laut, langsam), Zug beim Anfahren (mittellaut, sehr langsam).
 *  Elf Szenen, jede Runde zieht neun davon: Wer wiederholt, bekommt nicht immer dieselben. */
export const SZENEN: readonly Szene[] = [
  { id: "schlaflied", titel: "Ein Schlaflied für ein Baby", symbol: "moon", laut: [0, 1], tempo: [0, 2], veraend: "keine",
    text: "Die Mutter singt ihr Baby in den Schlaf. Es soll bald die Augen zumachen." },
  { id: "marsch", titel: "Ein Marsch der Blaskapelle", symbol: "footprints", laut: [4, 5], tempo: [2, 3], veraend: "keine",
    text: "Eine Blaskapelle zieht durch die Stadt. Alle gehen im Gleichschritt, und man soll sie schon von Weitem hören." },
  { id: "gewitter-naht", titel: "Ein Gewitter zieht heran", symbol: "cloud-lightning", laut: [0, 2], tempo: [0, 2], veraend: "crescendo",
    text: "Am Horizont grollt es, ganz in der Ferne und gemächlich. Der Donner kommt Stück für Stück näher und schwillt an." },
  { id: "gewitter-zieht-ab", titel: "Das Gewitter zieht ab", symbol: "cloud-sun", laut: [4, 5], tempo: [0, 2], veraend: "decrescendo",
    text: "Der Donner kracht noch gewaltig, rollt aber gemächlich davon und entfernt sich nach und nach." },
  { id: "hase", titel: "Ein Hase huscht über die Wiese", symbol: "rabbit", laut: [0, 1], tempo: [4, 5], veraend: "keine",
    text: "Der Hase flitzt über die Wiese. Er will auf keinen Fall gehört werden." },
  { id: "rennwagen", titel: "Ein Rennwagen rast", symbol: "car", laut: [5, 5], tempo: [5, 5], lautWort: "sehr laut", tempoWort: "sehr schnell", veraend: "keine",
    text: "Der Wagen jagt um die Kurve. Die Musik ist sehr schnell und sehr laut." },
  { id: "zug-faehrt-an", titel: "Ein Zug fährt an", symbol: "train-front", laut: [3, 3], tempo: [0, 0], lautWort: "mittellaut", tempoWort: "sehr langsam", veraend: "accelerando",
    text: "Die Lok pfeift mittellaut. Der Zug rollt zuerst sehr langsam an und wird immer schneller." },
  { id: "zug-bremst", titel: "Der Zug bremst", symbol: "train-front", laut: [3, 3], tempo: [4, 4], lautWort: "mittellaut", tempoWort: "schnell", veraend: "ritardando",
    text: "Der Zug rollt auf den Bahnhof zu. Er fährt zuerst schnell und mittellaut und wird immer langsamer." },
  { id: "tanzfest", titel: "Ein Tanzfest beginnt", symbol: "party-popper", laut: [4, 4], tempo: [3, 3], lautWort: "laut", tempoWort: "mäßig", veraend: "accelerando",
    text: "Im Saal ist alles bereit. Die Musik ist laut, der Tanz fängt mäßig an und wird immer schneller." },
  { id: "elefanten", titel: "Elefanten im Zirkus", symbol: "paw-print", laut: [3, 4], tempo: [0, 2], veraend: "keine",
    text: "Die Elefanten stampfen schwer und gemächlich durch die Manege. Man spürt jeden Schritt, aber niemand schreit." },
  { id: "spieluhr", titel: "Die Spieluhr läuft ab", symbol: "music", laut: [0, 1], tempo: [1, 3], veraend: "ritardando",
    text: "Die Spieluhr spielt ihre zarte Melodie. Die Feder wird schwächer, die Melodie wird immer langsamer, bis sie stehen bleibt." },
];

/** Szenen, die sich in einer Achse klar widersprechen: dort darf kein Wert für beide richtig sein (Test) */
export const GEGENSAETZE: readonly { a: string; b: string; achse: Achse }[] = [
  { a: "schlaflied", b: "marsch", achse: "laut" },
  { a: "gewitter-naht", b: "gewitter-zieht-ab", achse: "laut" },
  { a: "hase", b: "zug-faehrt-an", achse: "tempo" },
  { a: "zug-faehrt-an", b: "zug-bremst", achse: "tempo" },
  { a: "hase", b: "elefanten", achse: "tempo" },
  { a: "spieluhr", b: "elefanten", achse: "laut" },
];

export const lautBereich = (s: Szene): Fenster => s.laut;
export const tempoBereich = (s: Szene): Fenster => s.tempo;
const imBereich = (b: Fenster, wert: number | null): boolean => wert !== null && wert >= b[0] && wert <= b[1];
/** Fenster für die Lösung mit den Zeichen und Wörtern: „mf“ (mittellaut) */
const bereichText = (achse: Achse, b: Fenster): string => {
  const liste = achse === "laut" ? LAUT_STICHWORTE : TEMPO_STICHWORTE;
  const eins = (r: number) => `${q(begriffe(achse)[r].id)} (${wortZu(liste, r)})`;
  return b[0] === b[1] ? eins(b[0]) : b[1] - b[0] === 1 ? `${eins(b[0])} oder ${eins(b[1])}` : `${eins(b[0])} bis ${eins(b[1])}`;
};

/** Erklärsatz einer Szene (zweiter Fehler und Fehlerbuch) */
export function szenenSatz(s: Szene): string {
  return `${s.titel}: ${szenenLoesung(s)}`;
}

/** Was zur Szene passt (ohne Titel), für die Hilfe nach dem zweiten Fehler */
export function szenenLoesung(s: Szene): string {
  const wechsel = s.veraend === "keine" ? "Danach bleibt alles gleich." : `Danach gilt ${q(s.veraend)}: ${veraenderung(s.veraend).bedeutung}.`;
  return `Lautstärke ${bereichText("laut", s.laut)}, Tempo ${bereichText("tempo", s.tempo)}. ${wechsel}`;
}

// ---------- Aufgaben ----------

export interface Karte {
  id: string;
  /** was auf der Karte steht */
  text: string;
  art: "wort" | "bedeutung" | "zeichen";
  /** Leiter: Rang in der Reihe; Fächer: Id der Veränderung */
  rang?: number;
  begriff?: Veraenderung["id"];
}

export interface Platz {
  id: string;
  /** Beschriftung (Fächer); die Sprossen der Leiter tragen nur ihre Nummer */
  text?: string;
  art?: "wort" | "bedeutung";
  begriff?: Veraenderung["id"];
}

export interface ZuordnenAufgabe {
  art: "leiter" | "faecher";
  /** Leiter: laut oder tempo; Fächer: Veränderungen */
  achse?: Achse;
  auftrag: string;
  /** Vorrat in Anzeigereihenfolge */
  karten: Karte[];
  /** Plätze in Anzeigereihenfolge (Leiter: erster Platz = leiseste bzw. langsamste Stelle) */
  plaetze: Platz[];
  /** Karten-Id → Platz-Id: genau ein Platz je Karte */
  loesung: Record<string, string>;
}

export interface SzenenAufgabe {
  art: "szene";
  auftrag: string;
  szene: Szene;
}

export type Aufgabe = ZuordnenAufgabe | SzenenAufgabe;

/** Zufall mit Startwert (die Aufgaben einer Runde hängen nur vom Startwert ab) */
export function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mischen<T>(liste: readonly T[], rnd: () => number): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mischen, aber nie in der Ordnung der Vorlage und nie in der umgekehrten (sonst wäre der Vorrat schon sortiert) */
function mischenOhneReihe<T>(liste: readonly T[], rnd: () => number): T[] {
  for (let i = 0; i < 50; i++) {
    const m = mischen(liste, rnd);
    const gleich = m.every((x, k) => x === liste[k]);
    const umgekehrt = m.every((x, k) => x === liste[liste.length - 1 - k]);
    if (!gleich && !umgekehrt) return m;
  }
  return [...liste.slice(1), liste[0]];
}

/** `anzahl` verschiedene Vierer-Auswahlen aus sechs Rängen; jeder Rang kommt mindestens `mindestens`-mal vor */
export function waehleVierer(anzahl: number, mindestens: number, rnd: () => number): number[][] {
  const alle: number[][] = [];
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) for (let d = c + 1; d < 6; d++) alle.push([a, b, c, d]);
  let beste: number[][] = [];
  for (let versuch = 0; versuch < 400; versuch++) {
    const auswahl = mischen(alle, rnd).slice(0, anzahl);
    const zaehler = Array.from({ length: 6 }, (_, r) => auswahl.filter((v) => v.includes(r)).length);
    if (zaehler.every((z) => z >= mindestens)) return auswahl;
    beste = auswahl;
  }
  return beste;
}

function leiter(achse: Achse, raenge: readonly number[], rnd: () => number): ZuordnenAufgabe {
  const liste = begriffe(achse);
  const sortiert = [...raenge].sort((x, y) => x - y);
  const karten: Karte[] = sortiert.map((r) => ({ id: `${achse}-${liste[r].id}`, text: liste[r].id, art: "wort", rang: r }));
  const plaetze: Platz[] = sortiert.map((_, i) => ({ id: `${achse}-platz${i}` }));
  const loesung: Record<string, string> = {};
  karten.forEach((k, i) => { loesung[k.id] = plaetze[i].id; });
  return {
    art: "leiter",
    achse,
    auftrag: achse === "laut" ? "Ordne die Lautstärken. Unten ist es leise, oben laut." : "Ordne die Tempi. Links ist es langsam, rechts schnell.",
    karten: mischenOhneReihe(karten, rnd),
    plaetze,
    loesung,
  };
}

/** Fächer: vier Veränderungen, je nach Art andere Karten und Plätze */
function faecher(art: "wort-bedeutung" | "bedeutung-wort" | "zeichen-wort", rnd: () => number): ZuordnenAufgabe {
  const alle = VERAENDERUNGEN;
  const mk = (v: Veraenderung): { karte: Karte; platz: Platz } => {
    if (art === "wort-bedeutung") return { karte: { id: `k-${v.id}`, text: v.id, art: "wort", begriff: v.id }, platz: { id: `p-${v.id}`, text: v.bedeutung, art: "bedeutung", begriff: v.id } };
    if (art === "bedeutung-wort") return { karte: { id: `k-${v.id}`, text: v.bedeutung, art: "bedeutung", begriff: v.id }, platz: { id: `p-${v.id}`, text: v.id, art: "wort", begriff: v.id } };
    // Zeichen für die beiden Lautstärke-Veränderungen, die Bedeutung bei den beiden Tempo-Veränderungen
    const zeichen = v.zeichen !== undefined;
    return {
      karte: zeichen ? { id: `k-${v.id}`, text: v.zeichen!, art: "zeichen", begriff: v.id } : { id: `k-${v.id}`, text: v.bedeutung, art: "bedeutung", begriff: v.id },
      platz: { id: `p-${v.id}`, text: v.id, art: "wort", begriff: v.id },
    };
  };
  const paare = alle.map(mk);
  const karten = paare.map((p) => p.karte);
  const plaetze = paare.map((p) => p.platz);
  const loesung: Record<string, string> = {};
  paare.forEach((p) => { loesung[p.karte.id] = p.platz.id; });
  const auftrag = art === "wort-bedeutung" ? "Was bedeutet das Wort? Ordne jeder Karte ihre Bedeutung zu."
    : art === "bedeutung-wort" ? "Welches Wort passt zur Bedeutung? Ordne jeder Karte ihr Wort zu."
    : "Welches Wort passt zum Zeichen oder zur Bedeutung? Ordne jeder Karte ihr Wort zu.";
  const kartenGemischt = mischenOhneReihe(karten, rnd);
  // Plätze nie in der Reihenfolge der Karten (sonst ginge „der Reihe nach“ immer auf)
  let plaetzeGemischt = mischenOhneReihe(plaetze, rnd);
  for (let i = 0; i < 50 && kartenGemischt.every((k, n) => loesung[k.id] === plaetzeGemischt[n].id); i++) plaetzeGemischt = mischenOhneReihe(plaetze, rnd);
  return { art: "faecher", auftrag, karten: kartenGemischt, plaetze: plaetzeGemischt, loesung };
}

/** Die Aufgaben einer Runde: nur vom Startwert abhängig */
export function erzeugeAufgaben(stufe: Stufe, seed: number): Aufgabe[] {
  const rnd = zufall(seed * 2654435761 + stufe * 97);
  if (stufe === 1) return waehleVierer(AUFGABEN[1], 3, rnd).map((v) => leiter("laut", v, rnd));
  if (stufe === 2) {
    const tempi = waehleVierer(4, 2, rnd).map((v) => leiter("tempo", v, rnd));
    const mix = [faecher("wort-bedeutung", rnd), faecher("bedeutung-wort", rnd), faecher("zeichen-wort", rnd)];
    return mischen<Aufgabe>([...tempi, ...mix], rnd);
  }
  return mischen(SZENEN, rnd).slice(0, AUFGABEN[3]).map((szene): SzenenAufgabe => ({
    art: "szene",
    auftrag: "Stelle die Regler so ein, wie die Szene beginnt. Was verändert sich danach?",
    szene,
  }));
}

// ---------- Runde ----------

export interface Einstellung {
  laut: number | null;
  tempo: number | null;
  veraend: Veraenderung["id"] | "keine" | null;
}

export const LEERE_EINSTELLUNG: Einstellung = { laut: null, tempo: null, veraend: null };

export interface Runde {
  stufe: Stufe;
  seed: number;
  aufgaben: Aufgabe[];
  /** aktuelle Aufgabe */
  index: number;
  /** Platz-Id → Karten-Id (aktuelle Zuordnen-Aufgabe) */
  belegung: Record<string, string>;
  /** Fehler je Karte in der aktuellen Aufgabe */
  kartenFehler: Record<string, number>;
  /** Fehler in der aktuellen Szene */
  szeneFehler: number;
  /** Einstellung des letzten Fehlers in der aktuellen Szene (gleiche Einstellung noch einmal bestätigen zählt nicht) */
  szeneLetzte: Einstellung | null;
  fehler: number;
  fehlerbuch: Fehlerbuch;
  /** gelöste Aufgaben = Orchestermitglieder auf der Bühne */
  geloest: number;
  /** die aktuelle Aufgabe ist gelöst und wartet auf `weiter` (bei der letzten endet die Runde mit „geschafft“) */
  phase: "arbeit" | "fertig";
  /** zuletzt von der Hilfe gezeigte Lösung der Szene (damit die Regler sie zeigen können) */
  gezeigt: Einstellung | null;
  status: "laeuft" | "geschafft" | "verloren";
}

export function neueRunde(stufe: Stufe, seed: number): Runde {
  return {
    stufe, seed, aufgaben: erzeugeAufgaben(stufe, seed), index: 0, belegung: {}, kartenFehler: {}, szeneFehler: 0, szeneLetzte: null,
    fehler: 0, fehlerbuch: LEERES_FEHLERBUCH, geloest: 0, phase: "arbeit", gezeigt: null, status: "laeuft",
  };
}

export const aktuelle = (r: Runde): Aufgabe => r.aufgaben[Math.min(r.index, r.aufgaben.length - 1)];
export const erlaubteFehler = (stufe: Stufe): number => SCHLUSS[stufe] - 1;

export type ErgebnisArt = "richtig" | "falsch" | "hilfe" | "besetzt" | "unvollstaendig" | "ignoriert";

export interface Ergebnis {
  runde: Runde;
  art: ErgebnisArt;
  /** Rückmeldung für das Kind (Zeilen mit \n getrennt); leer bei „ignoriert“ */
  meldung: string;
}

const ignoriert = (runde: Runde): Ergebnis => ({ runde, art: "ignoriert", meldung: "" });

/** Beschreibung einer Karte im Satz: Wort in Anführungszeichen, Zeichen und Bedeutung entsprechend */
function nenne(k: Karte): string {
  return k.art === "zeichen" ? `Das Zeichen ${q(k.text)}` : q(k.text);
}

/** Erklärsatz einer Karte der Leiter (zweiter Fehler und Fehlerbuch) */
export function leiterSatz(achse: Achse, rang: number): string {
  const liste = begriffe(achse);
  const b = liste[rang];
  const [weniger, mehr] = komparativ(achse);
  const unten = liste[rang - 1];
  const oben = liste[rang + 1];
  const name = achse === "laut" ? `${q(b.id)} (${b.name})` : q(b.id);
  const lage = !unten ? `Es ist ${achse === "laut" ? "die leiseste Stufe" : "das langsamste Tempo"}, ${weniger} als ${q(oben.id)}.`
    : !oben ? `Es ist ${achse === "laut" ? "die lauteste Stufe" : "das schnellste Tempo"}, ${mehr} als ${q(unten.id)}.`
    : `Es ist ${mehr} als ${q(unten.id)} und ${weniger} als ${q(oben.id)}.`;
  return `${name} heißt ${b.erklaerung}. ${lage}`;
}

/** Erklärsatz zu einer Karte (je nach Aufgabe) */
function kartenSatz(a: ZuordnenAufgabe, k: Karte): string {
  if (a.art === "leiter") return leiterSatz(a.achse!, k.rang!);
  return veraenderung(k.begriff!).satz;
}

const kartenSchluessel = (a: ZuordnenAufgabe, k: Karte): string => (a.art === "leiter" ? `${a.achse}:${begriffe(a.achse!)[k.rang!].id}` : `veraend:${k.begriff}`);

/** Erste Rückmeldung nach einem Fehler: der Vergleich (Leiter) bzw. der Hinweis auf Achse und Richtung (Fächer) */
function ersterHinweis(a: ZuordnenAufgabe, karte: Karte, platzId: string, belegung: Record<string, string>): string {
  if (a.art === "leiter") {
    const achse = a.achse!;
    const sortiert = a.karten.slice().sort((x, y) => x.rang! - y.rang!);
    const richtig = sortiert.findIndex((k) => k.id === karte.id);
    const gewaehlt = a.plaetze.findIndex((p) => p.id === platzId);
    const [weniger, mehr] = komparativ(achse);
    const liegt = new Set(Object.values(belegung));
    // Vergleich nur mit einer Karte zwischen gewähltem und richtigem Platz, die schon auf der Leiter liegt.
    // Sonst nur die Richtung für die eigene Karte: Eine Karte aus dem Vorrat zu nennen, verriete deren Platz.
    const unten = achse === "laut" ? "weiter unten" : "weiter links";
    const oben = achse === "laut" ? "weiter oben" : "weiter rechts";
    const satz = (bezuege: Karte[], vergleich: string, lage: string): string => {
      const gelegt = bezuege.find((k) => liegt.has(k.id));
      if (gelegt) return `${q(karte.text)} ist sogar ${vergleich} als ${q(gelegt.text)}. Probiere einen anderen Platz.`;
      return `${q(karte.text)} ist ${vergleich}, als du denkst. Such einen Platz ${lage}.`;
    };
    if (gewaehlt < richtig) return satz(sortiert.slice(gewaehlt, richtig), mehr, oben);
    return satz(sortiert.slice(richtig + 1, gewaehlt + 1).reverse(), weniger, unten);
  }
  // Fächer: Eine Meldung für falsche Achse und falsche Richtung. Je Achse gibt es nur zwei Plätze, jede Bestätigung
  // der Achse ließe also nur noch einen Platz übrig. Die Frage nennt den Denkschritt, nicht die Lösung.
  const platz = a.plaetze.find((p) => p.id === platzId)!;
  return `${nenne(karte)} passt nicht zu ${q(platz.text!)}. Überlege bei beiden, was sich verändert und ob es mehr oder weniger wird.`;
}

/** Nächste Aufgabe oder Schluss: wird nach jeder gelösten Aufgabe aufgerufen */
function abschliessen(r: Runde): Runde {
  const geloest = r.geloest + 1;
  return { ...r, geloest, phase: "fertig", status: geloest >= r.aufgaben.length ? "geschafft" : "laeuft" };
}

/** Karte auf einen Platz legen (Leiter und Fächer). Richtig: rastet ein. Falsch: Karte bleibt im Vorrat, ein Fehler. */
export function lege(r: Runde, kartenId: string, platzId: string): Ergebnis {
  const a = r.aufgaben[r.index];
  if (r.status !== "laeuft" || r.phase !== "arbeit" || !a || a.art === "szene") return ignoriert(r);
  const karte = a.karten.find((k) => k.id === kartenId);
  const platz = a.plaetze.find((p) => p.id === platzId);
  if (!karte || !platz) return ignoriert(r);
  const gelegt = new Set(Object.values(r.belegung));
  if (gelegt.has(karte.id)) return ignoriert(r);
  if (r.belegung[platz.id]) return { runde: r, art: "besetzt", meldung: "Dort liegt schon eine Karte. Wähle einen freien Platz." };

  const eingerastet = (belegung: Record<string, string>, basis: Runde): Runde => {
    const neu = { ...basis, belegung };
    return Object.keys(belegung).length === a.karten.length ? abschliessen(neu) : neu;
  };

  if (a.loesung[karte.id] === platz.id) {
    return { runde: eingerastet({ ...r.belegung, [platz.id]: karte.id }, r), art: "richtig", meldung: "Richtig, die Karte rastet ein." };
  }

  const fehlerNr = (r.kartenFehler[karte.id] ?? 0) + 1;
  const fehler = r.fehler + 1;
  const buch = fehlerEintragen(r.fehlerbuch, kartenSchluessel(a, karte), kartenSatz(a, karte));
  const verloren = fehler >= SCHLUSS[r.stufe];
  const basis: Runde = { ...r, fehler, fehlerbuch: buch, kartenFehler: { ...r.kartenFehler, [karte.id]: fehlerNr }, status: verloren ? "verloren" : r.status };
  if (fehlerNr < 2) {
    return { runde: basis, art: "falsch", meldung: ersterHinweis(a, karte, platz.id, r.belegung) };
  }
  // zweiter Fehler an derselben Karte: Sie rastet an der richtigen Stelle ein, der Fehler zählt, der Satz erklärt
  const richtigerPlatz = a.loesung[karte.id];
  const nachHilfe = verloren ? { ...basis, belegung: { ...r.belegung, [richtigerPlatz]: karte.id } } : eingerastet({ ...r.belegung, [richtigerPlatz]: karte.id }, basis);
  return { runde: nachHilfe, art: "hilfe", meldung: `Die Karte rastet an der richtigen Stelle ein. ${kartenSatz(a, karte)}` };
}

/** Szene bestätigen (Stufe 3) */
export function bestaetige(r: Runde, e: Einstellung): Ergebnis {
  const a = r.aufgaben[r.index];
  if (r.status !== "laeuft" || r.phase !== "arbeit" || !a || a.art !== "szene") return ignoriert(r);
  if (e.laut === null || e.tempo === null || e.veraend === null) {
    return { runde: r, art: "unvollstaendig", meldung: "Stelle erst Lautstärke, Tempo und Veränderung ein." };
  }
  if (r.szeneLetzte && r.szeneLetzte.laut === e.laut && r.szeneLetzte.tempo === e.tempo && r.szeneLetzte.veraend === e.veraend) {
    return { runde: r, art: "unvollstaendig", meldung: "Ändere zuerst einen Regler, dann tippe noch einmal auf „Einstellen“." };
  }
  const s = a.szene;
  const lautOk = imBereich(s.laut, e.laut);
  const tempoOk = imBereich(s.tempo, e.tempo);
  const veraendOk = e.veraend === s.veraend;
  if (lautOk && tempoOk && veraendOk) {
    return { runde: abschliessen({ ...r, gezeigt: null }), art: "richtig", meldung: "Die Szene passt, das Orchester spielt." };
  }
  const fehlerNr = r.szeneFehler + 1;
  const fehler = r.fehler + 1;
  const buch = fehlerEintragen(r.fehlerbuch, `szene:${s.id}`, szenenSatz(s));
  const verloren = fehler >= SCHLUSS[r.stufe];
  const basis: Runde = { ...r, fehler, fehlerbuch: buch, szeneFehler: fehlerNr, szeneLetzte: e, status: verloren ? "verloren" : r.status };
  if (fehlerNr < 2) {
    return { runde: basis, art: "falsch", meldung: szenenHinweis(s, e, lautOk, tempoOk, veraendOk) };
  }
  const gezeigt: Einstellung = { laut: s.laut[0], tempo: s.tempo[0], veraend: s.veraend };
  const nachHilfe = verloren ? { ...basis, gezeigt } : { ...abschliessen(basis), gezeigt };
  return { runde: nachHilfe, art: "hilfe", meldung: `So passt es: ${szenenLoesung(s)}` };
}

/** Rückmeldung zu einer falschen Szene: nur der erste falsche Regler (Lautstärke, Tempo, Veränderung) mit der Richtung,
 *  dazu, wie viele weitere noch nicht passen. Höchstens zwei Sätze, nie die Lösung. */
function szenenHinweis(s: Szene, e: Einstellung, lautOk: boolean, tempoOk: boolean, veraendOk: boolean): string {
  const weitere = (n: number): string => (n === 0 ? "" : n === 1 ? " Ein weiterer Regler passt auch noch nicht." : " Zwei weitere Regler passen auch noch nicht.");
  if (!lautOk) {
    const l = LAUTSTAERKE[e.laut!];
    return `Lautstärke: ${q(l.id)} (${l.erklaerung}) ist für diese Szene zu ${e.laut! < s.laut[0] ? "leise" : "laut"}.${weitere(Number(!tempoOk) + Number(!veraendOk))}`;
  }
  if (!tempoOk) {
    const t = TEMPO[e.tempo!];
    return `Tempo: ${q(t.id)} (${t.erklaerung}) ist für diese Szene zu ${e.tempo! < s.tempo[0] ? "langsam" : "schnell"}.${weitere(Number(!veraendOk))}`;
  }
  // nur noch die Veränderung ist falsch
  if (s.veraend === "keine") {
    const gewaehlt = veraenderung(e.veraend!);
    return `Veränderung: ${q(gewaehlt.id)} heißt: Es ${gewaehlt.bedeutung}. Lies noch einmal, ob die Szene davon etwas sagt.`;
  }
  if (e.veraend === "keine") return "Veränderung: In dieser Szene ändert sich etwas. Lies noch einmal, was sich verändert.";
  const gewaehlt = veraenderung(e.veraend!);
  if (gewaehlt.achse !== veraenderung(s.veraend).achse) {
    return `Veränderung: ${q(gewaehlt.id)} verändert ${gewaehlt.achse === "laut" ? "die Lautstärke" : "das Tempo"}. Lies noch einmal, was sich in der Szene verändert.`;
  }
  return `Veränderung: ${gewaehlt.merk} Passt das zur Szene?`;
}

/** Zur nächsten Aufgabe (nach einer gelösten); nach der letzten bleibt die Runde „geschafft“ */
export function weiter(r: Runde): Runde {
  if (r.status !== "laeuft" || r.phase !== "fertig") return r;
  return { ...r, index: r.index + 1, belegung: {}, kartenFehler: {}, szeneFehler: 0, szeneLetzte: null, phase: "arbeit", gezeigt: null };
}

// ---------- Simulation (Rundenlänge und Raten) ----------

/** A: 2 s je Antwort, B: 4 s, C: 6 s, D: 4 s mit 20 Prozent Fehlern, E: rät, L: langsames Kind (12 s), P: Ausprobierer */
export type Spielertyp = "A" | "B" | "C" | "D" | "E" | "L" | "P";
const ANTWORTZEIT: Record<Spielertyp, number> = { A: 2, B: 4, C: 6, D: 4, E: 4, L: 12, P: 4 };
/** Je Element (Antwort, Regler) kommt 1 s für Animation und Nachrücken dazu */
export const ZUSATZZEIT = 1;

export interface Simulation { geschafft: boolean; fehler: number; sekunden: number; schritte: number }

export function simuliere(typ: Spielertyp, stufe: Stufe, seed: number): Simulation {
  const rnd = zufall(seed ^ 0x9e3779b9);
  const antwort = ANTWORTZEIT[typ] + ZUSATZZEIT;
  let r = neueRunde(stufe, seed);
  let sekunden = 0;
  let schritte = 0;
  const probiert = new Map<string, Set<string>>();
  while (r.status === "laeuft" && schritte < 2000) {
    const a = aktuelle(r);
    if (r.phase === "fertig") { r = weiter(r); continue; }
    if (a.art === "szene") {
      const s = a.szene;
      const lo = s.laut, to = s.tempo;
      const richtig: Einstellung = { laut: lo[0] + Math.floor(rnd() * (lo[1] - lo[0] + 1)), tempo: to[0] + Math.floor(rnd() * (to[1] - to[0] + 1)), veraend: s.veraend };
      const zufaellig = (): Einstellung => ({ laut: Math.floor(rnd() * 6), tempo: Math.floor(rnd() * 6), veraend: (["keine", ...VERAENDERUNGEN.map((v) => v.id)] as const)[Math.floor(rnd() * 5)] });
      let e = richtig;
      if (typ === "E" || typ === "P") e = zufaellig();
      if (typ === "D") {
        const falsch = zufaellig();
        e = { laut: rnd() < 0.2 ? falsch.laut : richtig.laut, tempo: rnd() < 0.2 ? falsch.tempo : richtig.tempo, veraend: rnd() < 0.2 ? falsch.veraend : richtig.veraend };
      }
      r = bestaetige(r, e).runde;
      sekunden += antwort * 3;
      schritte += 3;
      continue;
    }
    const frei = a.plaetze.filter((p) => !r.belegung[p.id]);
    const vorrat = a.karten.filter((k) => !Object.values(r.belegung).includes(k.id));
    let karte = vorrat[0];
    let platz = frei.find((p) => p.id === a.loesung[karte.id])!;
    if (typ === "E") {
      karte = vorrat[Math.floor(rnd() * vorrat.length)];
      platz = frei[Math.floor(rnd() * frei.length)];
    } else if (typ === "P") {
      const versucht = probiert.get(karte.id) ?? new Set<string>();
      probiert.set(karte.id, versucht);
      platz = frei.find((p) => !versucht.has(p.id)) ?? frei[0];
      versucht.add(platz.id);
    } else if (typ === "D" && rnd() < 0.2 && frei.length > 1) {
      const andere = frei.filter((p) => p.id !== platz.id);
      platz = andere[Math.floor(rnd() * andere.length)];
    }
    r = lege(r, karte.id, platz.id).runde;
    sekunden += antwort;
    schritte += 1;
  }
  return { geschafft: r.status === "geschafft", fehler: r.fehler, sekunden, schritte };
}

// ---------- Hörprobe (Zusatz, das Spiel geht ohne Ton) ----------

/** Pegel je Lautstärkezeichen (pp bis ff), bezogen auf klang.ts (spieleTon, Höchstpegel dort begrenzt) */
export const PEGEL: readonly number[] = [0.1, 0.2, 0.34, 0.5, 0.72, 0.95];
/** Schläge je Minute je Tempobegriff (largo bis presto) */
export const SCHLAEGE: readonly number[] = [48, 66, 84, 108, 132, 176];

export interface Hoerton { midi: number; /** Sekunden ab Start */ nach: number; dauer: number; pegel: number }

/** Eine kurze Tonfolge (c′ e′ g′ e′, zweimal) in der gewählten Lautstärke und im gewählten Tempo, mit der gewählten Veränderung */
export function hoerprobe(e: Einstellung): Hoerton[] {
  if (e.laut === null || e.tempo === null) return [];
  const folge = [60, 64, 67, 64, 60, 64, 67, 72];
  const aendern = e.veraend === null ? "keine" : e.veraend;
  const zwischen = (liste: readonly number[], pos: number): number => {
    const p = Math.max(0, Math.min(liste.length - 1, pos));
    const i = Math.floor(p);
    return liste[i] + (liste[Math.min(liste.length - 1, i + 1)] - liste[i]) * (p - i);
  };
  const toene: Hoerton[] = [];
  let zeit = 0;
  folge.forEach((midi, i) => {
    const t = i / (folge.length - 1);
    const lautPos = e.laut! + (aendern === "crescendo" ? 2 * t : aendern === "decrescendo" ? -2 * t : 0);
    const tempoPos = e.tempo! + (aendern === "accelerando" ? 2 * t : aendern === "ritardando" ? -2 * t : 0);
    const schlag = 60 / zwischen(SCHLAEGE, tempoPos);
    toene.push({ midi, nach: zeit, dauer: schlag * 0.9, pegel: zwischen(PEGEL, lautPos) });
    zeit += schlag;
  });
  return toene;
}
