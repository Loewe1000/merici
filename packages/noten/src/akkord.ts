/**
 * Dreiklänge (reines Modul ohne Oberfläche): Aufbau, Umkehrungen, Namen und Symbole, Hauptdreiklänge, Kadenz,
 * Fragemengen, Lage im Notensystem und feste Ablenker-Regeln.
 *
 * Ein Dreiklang ist ein Terzturm: Buchstaben jeder zweite (Terz = Grundton plus 2 diatonische Stufen, Quinte plus 4),
 * Vorzeichen aus den Halbtonabständen. Dur = 0, 4, 7 Halbtöne, Moll = 0, 3, 7.
 */
import {
  STAEMME,
  ausDiatonisch,
  diatonisch,
  grundname,
  midi,
  positionVon,
  type Schluessel,
  type Stamm,
  type Ton,
  type Vorzeichen,
} from "./tonhoehe.ts";
import { enharmonisch, gebraeuchlich, tonleiterVon, type Tonart } from "./tonleiter.ts";

export type Art = "dur" | "moll";
export type Grundton = { stamm: Stamm; vz: Vorzeichen };
export type DreiklangId = { grundton: Grundton; art: Art };
export type Stellung = 0 | 1 | 2;

/** Halbtöne von Grundton zu Terz und Quinte (mit dem Grundton selbst als 0) */
export const ART_ABSTAENDE: Record<Art, readonly [number, number, number]> = { dur: [0, 4, 7], moll: [0, 3, 7] };

const GEGENART: Record<Art, Art> = { dur: "moll", moll: "dur" };
export const gegenart = (a: Art): Art => GEGENART[a];

/** Dreiklang in Grundstellung (von unten: Grundton, Terz, Quinte); wirft bei Doppelvorzeichen */
export function dreiklang(grundton: Grundton, art: Art, oktave = 4): Ton[] {
  const start: Ton = { stamm: grundton.stamm, oktave, vz: grundton.vz };
  const basis = midi(start);
  return ART_ABSTAENDE[art].map((abstand, i) => {
    const ohne = ausDiatonisch(diatonisch(start) + 2 * i, 0);
    const vz = basis + abstand - midi(ohne);
    if (vz < -1 || vz > 1) throw new Error("Dreiklang braucht ein Doppelvorzeichen");
    return { ...ohne, vz: vz as Vorzeichen };
  });
}

/** Dreiklang oder undefined, wenn er ein Doppelvorzeichen bräuchte */
export function dreiklangOderNichts(grundton: Grundton, art: Art, oktave = 4): Ton[] | undefined {
  try {
    return dreiklang(grundton, art, oktave);
  } catch {
    return undefined;
  }
}

/** Umkehrung: die n tiefsten Töne wandern eine Oktave nach oben (Ergebnis aufsteigend sortiert) */
export function umkehrung(toene: readonly Ton[], n: Stellung): Ton[] {
  let t = toene.map((x) => ({ ...x }));
  for (let i = 0; i < n; i++) {
    const [tiefster, ...rest] = t;
    t = [...rest, { ...tiefster, oktave: tiefster.oktave + 1 }];
  }
  return t;
}

const istTerzturm = (t: readonly Ton[]) => t.every((x, i) => i === 0 || diatonisch(x) - diatonisch(t[i - 1]) === 2);

/** Stellung eines Dreiklangs (0 Grundstellung, 1 Sextakkord, 2 Quartsextakkord) oder null, wenn die Töne keinen Terzturm bilden */
export function stellungVon(toene: readonly Ton[]): Stellung | null {
  const t = [...toene].sort((a, b) => midi(a) - midi(b));
  if (t.length !== 3) return null;
  for (const n of [0, 1, 2] as const) {
    // n Töne von oben wieder nach unten
    const zurueck = [...t.slice(3 - n).map((x) => ({ ...x, oktave: x.oktave - 1 })), ...t.slice(0, 3 - n)];
    if (istTerzturm(zurueck)) return n;
  }
  return null;
}

/** Grundstellung (der Terzturm) zu beliebig geordneten Tönen einer Umkehrung; null, wenn es keinen gibt */
export function grundstellungVon(toene: readonly Ton[]): Ton[] | null {
  const n = stellungVon(toene);
  if (n === null) return null;
  const t = [...toene].sort((a, b) => midi(a) - midi(b));
  return [...t.slice(3 - n).map((x) => ({ ...x, oktave: x.oktave - 1 })), ...t.slice(0, 3 - n)];
}

/** Art eines Dreiklangs aus den Halbtonabständen der Grundstellung; „keine“ bei verminderten, übermäßigen und Nicht-Dreiklängen */
export function artVon(toene: readonly Ton[]): Art | "keine" {
  const g = grundstellungVon(toene);
  if (!g) return "keine";
  const ab = g.map((x) => midi(x) - midi(g[0]));
  if (ab[1] === 4 && ab[2] === 7) return "dur";
  if (ab[1] === 3 && ab[2] === 7) return "moll";
  return "keine";
}

const gross = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Name: „C-Dur“, „Es-Dur“, „B-Dur“ (h-Grundton mit b), „c-Moll“, „fis-Moll“ (Dur groß, Moll klein) */
export function akkordName(grundton: Grundton, art: Art): string {
  const g = grundname(grundton.stamm, grundton.vz);
  return art === "dur" ? `${gross(g)}-Dur` : `${g}-Moll`;
}

/** Akkordsymbol: „C“, „Am“, „Fis“, „Fism“, „B“ (b), „H“ (h), „Hm“, „Bm“ (b-Moll), „Es“, „As“ */
export function akkordSymbol(grundton: Grundton, art: Art): string {
  return gross(grundname(grundton.stamm, grundton.vz)) + (art === "moll" ? "m" : "");
}

/** Halbton-Nachbar in gebräuchlicher Schreibweise nach fester Tabelle (c, cis, d, es, e, f, fis, g, as, a, b, h) */
const TABELLE: readonly { stamm: Stamm; vz: Vorzeichen }[] = [
  { stamm: "c", vz: 0 },
  { stamm: "c", vz: 1 },
  { stamm: "d", vz: 0 },
  { stamm: "e", vz: -1 },
  { stamm: "e", vz: 0 },
  { stamm: "f", vz: 0 },
  { stamm: "f", vz: 1 },
  { stamm: "g", vz: 0 },
  { stamm: "a", vz: -1 },
  { stamm: "a", vz: 0 },
  { stamm: "h", vz: -1 },
  { stamm: "h", vz: 0 },
];

export function nachbarTon(ton: Ton, richtung: 1 | -1): Ton {
  const m = midi(ton) + richtung;
  const rest = ((m % 12) + 12) % 12;
  return { ...TABELLE[rest], oktave: Math.floor(m / 12) - 1 };
}

/** Ein Dreiklang mit allem, was Übungen von ihm brauchen */
export interface Akkord extends DreiklangId {
  toene: Ton[];
  name: string;
  symbol: string;
}

export function akkord(grundton: Grundton, art: Art, oktave = 4): Akkord {
  return { grundton, art, toene: dreiklang(grundton, art, oktave), name: akkordName(grundton, art), symbol: akkordSymbol(grundton, art) };
}

export type Funktion = "T" | "S" | "D";
export const STUFEN_FUNKTION: Record<Funktion, number> = { T: 1, S: 4, D: 5 };

/** Dur-Tonart oder Tonart mit Geschlecht: nur die Tonleiter zählt (Dur-Tonart) */
function stufenGrundton(t: Tonart, stufe: number): Grundton {
  const ton = tonleiterVon(t)[stufe - 1];
  return { stamm: ton.stamm, vz: ton.vz };
}

/** Hauptdreiklang einer Dur-Tonart (immer Dur): T, S oder D. Die Subdominante von Es-Dur (As-Dur) und die Dominante von A-Dur (E-Dur) stehen nur als Akkord. */
export const hauptdreiklang = (t: Tonart, f: Funktion, oktave = 4): Akkord => akkord(stufenGrundton(t, STUFEN_FUNKTION[f]), "dur", oktave);

/** Dreiklang auf einer Stufe 1 bis 6 (I, IV, V Dur; II, III, VI Moll) */
export function stufendreiklang(t: Tonart, stufe: number, oktave = 4): Akkord {
  if (stufe < 1 || stufe > 6) throw new Error(`Stufe ${stufe} hat hier keinen Dreiklang`);
  const art: Art = [1, 4, 5].includes(stufe) ? "dur" : "moll";
  return akkord(stufenGrundton(t, stufe), art, oktave);
}

/** Dur-Dreiklang auf der 2., 3. oder 6. Stufe (für „Welcher ist kein Hauptdreiklang?“); undefined, wenn sein Name nicht zu den 23 Dreiklängen gehört (Cis-Dur) */
export function fremdDur(t: Tonart, stufe: 2 | 3 | 6, oktave = 4): Akkord | undefined {
  const g = stufenGrundton(t, stufe);
  const a = dreiklangOderNichts(g, "dur", oktave);
  if (!a || !imPool(akkordName(g, "dur"), ALLE_NAMEN)) return undefined;
  return akkord(g, "dur", oktave);
}

/** Volle Kadenz T S D T */
export const kadenz = (t: Tonart, oktave = 4): Akkord[] => (["T", "S", "D", "T"] as const).map((f) => hauptdreiklang(t, f, oktave));

/* ---------------------------------------------------------------------------------------------------------------
 * Fragemengen und Ablenker-Pool
 * ------------------------------------------------------------------------------------------------------------- */

const id = (stamm: Stamm, vz: Vorzeichen, art: Art): DreiklangId => ({ grundton: { stamm, vz }, art });

/** Stufe 1 (6): C F G, a d e */
export const MENGE_1: readonly DreiklangId[] = [
  id("c", 0, "dur"), id("f", 0, "dur"), id("g", 0, "dur"),
  id("a", 0, "moll"), id("d", 0, "moll"), id("e", 0, "moll"),
];

/** Stufe 2 (14): die sieben Dur-Tonarten bis drei Vorzeichen und ihre Paralleltonarten */
export const MENGE_2: readonly DreiklangId[] = [
  id("c", 0, "dur"), id("f", 0, "dur"), id("g", 0, "dur"), id("d", 0, "dur"), id("a", 0, "dur"), id("h", -1, "dur"), id("e", -1, "dur"),
  id("a", 0, "moll"), id("d", 0, "moll"), id("e", 0, "moll"), id("h", 0, "moll"), id("g", 0, "moll"), id("c", 0, "moll"), id("f", 1, "moll"),
];

/** Stufe 3 (23): Dur C Des D Es E F Fis G As A B H, Moll c cis d e f fis g gis a b h */
export const MENGE_3: readonly DreiklangId[] = [
  id("c", 0, "dur"), id("d", -1, "dur"), id("d", 0, "dur"), id("e", -1, "dur"), id("e", 0, "dur"), id("f", 0, "dur"),
  id("f", 1, "dur"), id("g", 0, "dur"), id("a", -1, "dur"), id("a", 0, "dur"), id("h", -1, "dur"), id("h", 0, "dur"),
  id("c", 0, "moll"), id("c", 1, "moll"), id("d", 0, "moll"), id("e", 0, "moll"), id("f", 0, "moll"), id("f", 1, "moll"),
  id("g", 0, "moll"), id("g", 1, "moll"), id("a", 0, "moll"), id("h", -1, "moll"), id("h", 0, "moll"),
];

export type DreiklangStufe = 1 | 2 | 3;
export const MENGE: Record<DreiklangStufe, readonly DreiklangId[]> = { 1: MENGE_1, 2: MENGE_2, 3: MENGE_3 };

const nameVon = (d: DreiklangId) => akkordName(d.grundton, d.art);
const ALLE_NAMEN: readonly string[] = MENGE_3.map(nameVon);
const imPool = (name: string, pool: readonly string[]) => pool.includes(name);

/** Notenbild-Menge Stufe 3 (22): die 23 ohne Fis-Dur (drei Vorzeichen im Turm, drei Vorzeichenspalten) */
export const NOTENBILD_MENGE: readonly DreiklangId[] = MENGE_3.filter((d) => nameVon(d) !== "Fis-Dur");

/** Menge einer Stufe; mit Notenbild ohne Fis-Dur in Stufe 3 */
export const mengeFuer = (stufe: DreiklangStufe, notenbild = false): readonly DreiklangId[] => (stufe === 3 && notenbild ? NOTENBILD_MENGE : MENGE[stufe]);

/** Ablenker-Pool (Namen): Stufe 3 alle 23; Stufe 1 und 2 die 14 der Stufe 2 plus E-Dur, H-Dur, f-Moll und die Lösung selbst */
export function ablenkerPool(stufe: DreiklangStufe, loesung?: DreiklangId): string[] {
  if (stufe === 3) return [...ALLE_NAMEN];
  const pool = [...MENGE_2.map(nameVon), "E-Dur", "H-Dur", "f-Moll"];
  if (loesung && !pool.includes(nameVon(loesung))) pool.push(nameVon(loesung));
  return pool;
}

/* ---------------------------------------------------------------------------------------------------------------
 * Lage im Notensystem
 * ------------------------------------------------------------------------------------------------------------- */

/**
 * Dreiklang in einer Lage, in der der höchste Kopf höchstens auf der 2. Hilfslinie über dem System (Position 12) und der
 * tiefste höchstens auf der 2. Hilfslinie unter dem System (Position −4) liegt. Zuerst Standardlage (Violinschlüssel
 * Grundton c′ bis h′, Bassschlüssel c bis h); wird oben überschritten, eine Oktave tiefer; passt keine Lage, null.
 */
export function dreiklangLage(grundton: Grundton, art: Art, stellung: Stellung, schluessel: Schluessel): Ton[] | null {
  const standard = schluessel === "violin" ? 4 : 3;
  for (const oktave of [standard, standard - 1]) {
    const t = dreiklangOderNichts(grundton, art, oktave);
    if (!t) return null;
    const u = umkehrung(t, stellung);
    const pos = u.map((x) => positionVon(x, schluessel));
    if (Math.max(...pos) <= 12 && Math.min(...pos) >= -4) return u;
  }
  return null;
}

/* ---------------------------------------------------------------------------------------------------------------
 * Ablenker
 * ------------------------------------------------------------------------------------------------------------- */

export interface Ablenker {
  /** Lösungsform des Ablenkers: Name (z. B. „E-Dur“) bzw. Symbol („Em“) bzw. Tonliste („fis, a, des“) bzw. Tonname */
  text: string;
  code: string;
  hinweis: string;
}

export interface NamenAblenker extends Ablenker {
  grundton: Grundton;
  art: Art;
}

const tasten = (g: Grundton, art: Art): string => {
  const t = dreiklangOderNichts(g, art);
  return t ? t.map((x) => ((midi(x) % 12) + 12) % 12).sort((a, b) => a - b).join(",") : "";
};

const buchstabeDarueber = (s: Stamm, n: number): Stamm => STAEMME[(STAEMME.indexOf(s) + n + 7) % 7];
const istBH = (g: Grundton) => g.stamm === "h" && g.vz <= 0;

export type NamenFassung = "noten" | "tonliste" | "tasten";

const NAMEN_HINWEIS: Record<NamenFassung, { art: string; artVz: string; mitte: string; vz: string; buchstabe: string }> = {
  noten: {
    art: "Prüfe die Terz über dem untersten Ton: Wie viele Halbtöne liegen zwischen unterster und mittlerer Note?",
    artVz: "Prüfe, ob vor der mittleren Note ein Vorzeichen steht, und beziehe es in deine Zählung ein.",
    mitte: "Prüfe, welche Note im Turm unten steht.",
    vz: "Prüfe, ob vor dem Grundton ein Vorzeichen steht oder fehlt.",
    buchstabe: "Prüfe den Buchstaben des Grundtons noch einmal.",
  },
  tonliste: {
    art: "Prüfe, wie viele Halbtöne zwischen dem ersten und dem zweiten Ton der Liste liegen.",
    artVz: "Prüfe, ob der zweite Ton ein Vorzeichen hat, und beziehe es in deine Zählung ein.",
    mitte: "Prüfe, welcher Ton der Liste im Terzturm unten steht.",
    vz: "Prüfe, ob vor dem ersten Ton ein Vorzeichen steht oder fehlt.",
    buchstabe: "Prüfe den Buchstaben des ersten Tons noch einmal.",
  },
  tasten: {
    art: "Zähle die Halbtöne vom tiefsten markierten Ton zum mittleren. Alle Tasten zählen mit, auch die schwarzen.",
    artVz: "Zähle die Halbtöne vom tiefsten markierten Ton zum mittleren. Alle Tasten zählen mit, auch die schwarzen.",
    mitte: "Prüfe, welche markierte Taste ganz unten liegt, und ob du von dort aus gezählt hast.",
    vz: "Prüfe, welche Farbe die unterste markierte Taste hat und ob dein Name dazu passt.",
    buchstabe: "Prüfe den Namen der untersten markierten Taste noch einmal.",
  },
};

export interface NamenOptionen {
  stufe: DreiklangStufe;
  /** Darstellung der Aufgabe (bestimmt die Hinweistexte), Standard „noten“ */
  fassung?: NamenFassung;
  /** Stellung des gezeigten Dreiklangs; bei Umkehrung gelten die Anpassungen für Stufe 3 (tiefster Ton als Grundton) */
  stellung?: Stellung;
  /** Anzahl der Ablenker, Standard 3 */
  anzahl?: number;
}

/**
 * NAMEN-ABLENKER (Regel 8): die ersten möglichen Kandidaten in fester Rangfolge, jeweils nur im Pool und nie mit denselben
 * Tasten wie die Lösung oder ein schon gewählter Ablenker. Deterministisch.
 */
export function namenAblenker(loesung: DreiklangId, o: NamenOptionen): NamenAblenker[] {
  const h = NAMEN_HINWEIS[o.fassung ?? "noten"];
  const stellung = o.stellung ?? 0;
  const pool = ablenkerPool(o.stufe, loesung);
  const anzahl = o.anzahl ?? 3;
  const { grundton: g, art } = loesung;
  const geordnet = dreiklang(g, art);
  const terz = geordnet[1];
  const quinte = geordnet[2];
  const gewaehlt: NamenAblenker[] = [];
  const belegt = new Set<string>([tasten(g, art)]);

  const versuche = (grundton: Grundton, a: Art, code: string, hinweis: string) => {
    if (gewaehlt.length >= anzahl) return;
    const name = akkordName(grundton, a);
    if (!imPool(name, pool) || !dreiklangOderNichts(grundton, a)) return;
    const t = tasten(grundton, a);
    if (belegt.has(t)) return;
    belegt.add(t);
    gewaehlt.push({ text: name, grundton, art: a, code, hinweis });
  };

  const umgekehrt = stellung > 0;
  const artHinweis = umgekehrt ? "Ordne die Töne zuerst zum Terzturm und zähle dann ab dem Grundton." : h.art;
  const artVzHinweis = umgekehrt ? "Ordne die Töne zuerst zum Terzturm und zähle dann ab dem Grundton." : h.artVz;
  // (1) Gegenart auf demselben Grundton
  versuche(g, gegenart(art), terz.vz !== 0 ? "vorzeichen-uebersehen" : "dur-moll-vertauscht", terz.vz !== 0 ? artVzHinweis : artHinweis);
  // (2) b und h vertauscht
  if (g.stamm === "h") {
    versuche({ stamm: "h", vz: g.vz === 0 ? -1 : 0 }, art, "b-h-verwechselt", "Prüfe, welcher Ton im Deutschen b heißt und welcher h.");
  }
  // (3) mittlere Note als Grundton, bei Umkehrungen der tiefste Ton
  if (umgekehrt) {
    const tiefster = stellung === 1 ? terz : quinte;
    versuche({ stamm: tiefster.stamm, vz: tiefster.vz }, art, "tiefster-ton-als-grundton", "Prüfe, ob der tiefste Ton im Notenbild auch der Grundton des Terzturms ist.");
  } else {
    versuche({ stamm: terz.stamm, vz: terz.vz }, art, "grundton-falsch", h.mitte);
  }
  // (4) gleicher Buchstabe, Vorzeichen anders; B und H haben keinen Kandidaten
  if (!istBH(g)) {
    const varianten: Vorzeichen[] = g.vz === 0 ? [1, -1] : [0, (-g.vz) as Vorzeichen];
    const hinweis4 = umgekehrt ? "Ordne die Töne zuerst zum Terzturm und prüfe, ob vor dem Grundton ein Vorzeichen steht oder fehlt." : h.vz;
    for (const vz of varianten) {
      const vorher = gewaehlt.length;
      versuche({ stamm: g.stamm, vz }, art, "grundton-vorzeichen-falsch", hinweis4);
      if (gewaehlt.length > vorher) break;
    }
  }
  // (5) Rückfall: Buchstabe darüber, dann darunter
  for (const n of [1, -1]) {
    versuche({ stamm: buchstabeDarueber(g.stamm, n), vz: 0 }, art, "grundton-buchstabe-daneben", h.buchstabe);
  }
  return gewaehlt;
}

export interface SymbolAblenker extends Ablenker {
  grundton: Grundton;
  art: Art;
}

/**
 * SYMBOL-ABLENKER (Regel 9): Gegenart (m zuviel oder vergessen), b und h vertauscht, mittlere Note als Grundton, Vorzeichen im
 * Symbol vergessen, Buchstabe daneben. Pool wie bei den Namen (der Name des Kandidaten muss im Pool liegen).
 */
export function symbolAblenker(loesung: DreiklangId, o: { stufe: DreiklangStufe; tonliste?: boolean; anzahl?: number }): SymbolAblenker[] {
  const pool = ablenkerPool(o.stufe, loesung);
  const anzahl = o.anzahl ?? 3;
  const { grundton: g, art } = loesung;
  const geordnet = dreiklang(g, art);
  const terz = geordnet[1];
  const gewaehlt: SymbolAblenker[] = [];
  const belegt = new Set<string>([akkordSymbol(g, art)]);

  const versuche = (grundton: Grundton, a: Art, code: string, hinweis: string) => {
    if (gewaehlt.length >= anzahl) return;
    const name = akkordName(grundton, a);
    if (!imPool(name, pool) || !dreiklangOderNichts(grundton, a)) return;
    const sym = akkordSymbol(grundton, a);
    if (belegt.has(sym)) return;
    belegt.add(sym);
    gewaehlt.push({ text: sym, grundton, art: a, code, hinweis });
  };

  versuche(g, gegenart(art), art === "dur" ? "m-zuviel" : "m-vergessen", "Prüfe die Terz über dem Grundton: Wie groß ist sie, und was sagt das Symbol dazu?");
  if (g.stamm === "h") versuche({ stamm: "h", vz: g.vz === 0 ? -1 : 0 }, art, "b-h-verwechselt", "Prüfe, welcher Ton im Deutschen b heißt und welcher h.");
  versuche(
    { stamm: terz.stamm, vz: terz.vz },
    art,
    "grundton-falsch",
    o.tonliste ? "Prüfe, welcher Ton der Liste unten im Terzturm steht." : "Prüfe, welche Note im Turm unten steht.",
  );
  if (g.vz !== 0) {
    versuche({ stamm: g.stamm, vz: 0 }, art, "vorzeichen-im-symbol-vergessen", "Prüfe, ob vor dem Grundton ein Vorzeichen steht, und ob es im Symbol vorkommt.");
  }
  for (const n of [1, -1]) {
    versuche({ stamm: buchstabeDarueber(g.stamm, n), vz: 0 }, art, "grundton-buchstabe-daneben", "Prüfe den Buchstaben des Grundtons noch einmal.");
  }
  return gewaehlt;
}

const tonText = (t: Pick<Ton, "stamm" | "vz">) => grundname(t.stamm, t.vz);

export interface TonlistenAblenker extends Ablenker {
  toene: Ton[];
}

/**
 * TONLISTEN-ABLENKER (Regel 10): aufsteigende Tonlisten ohne Oktave. Ein Kandidat entfällt bei Gleichheit mit der Lösung oder
 * einem gewählten Ablenker und bei ces, fes, his, eis oder Doppelvorzeichen. Rangfolge: Gegenart, b und h vertauscht,
 * richtige Taste mit anderer Schreibweise, Quinte einen Halbton daneben (erst höher), Terz mit falschem Buchstaben,
 * Vorzeichen weggelassen.
 */
export function tonlistenAblenker(loesung: DreiklangId, o: { anzahl?: number } = {}): TonlistenAblenker[] {
  const anzahl = o.anzahl ?? 3;
  const { grundton: g, art } = loesung;
  const l = dreiklang(g, art);
  const text = (t: readonly Ton[]) => t.map(tonText).join(", ");
  const gewaehlt: TonlistenAblenker[] = [];
  const belegt = new Set<string>([text(l)]);

  const versuche = (toene: readonly Ton[] | undefined, code: string, hinweis: string) => {
    if (gewaehlt.length >= anzahl || !toene) return;
    if (toene.some((x) => !gebraeuchlich(x))) return;
    const s = text(toene);
    if (belegt.has(s)) return;
    belegt.add(s);
    gewaehlt.push({ text: s, toene: [...toene], code, hinweis });
  };

  versuche(dreiklangOderNichts(g, gegenart(art)), "dur-moll-vertauscht", "Prüfe, wie viele Halbtöne zwischen Grundton und Terz liegen.");
  if (g.stamm === "h") versuche(dreiklangOderNichts({ stamm: "h", vz: g.vz === 0 ? -1 : 0 }, art), "b-h-verwechselt", "Prüfe, welcher Ton im Deutschen b heißt und welcher h.");
  // (3) erste Terz oder Quinte mit Vorzeichen anders geschrieben
  const idx = [1, 2].find((i) => l[i].vz !== 0);
  if (idx !== undefined) {
    const anders = enharmonisch(l[idx]);
    if (anders) versuche(l.map((x, i) => (i === idx ? anders : x)), "schreibweise-falsch", "Prüfe die Buchstaben deiner Tonliste noch einmal, nicht nur die Tasten.");
  }
  // (4) Quinte einen Halbton daneben, erst höher
  for (const r of [1, -1] as const) {
    versuche([l[0], l[1], nachbarTon(l[2], r)], "quinte-halbton-falsch", "Prüfe den Abstand vom Grundton zur Quinte in Halbtönen und achte auf Vorzeichen.");
  }
  // (5) Terz mit falschem Buchstaben
  for (const n of [1, -1]) {
    versuche([l[0], { ...l[1], stamm: buchstabeDarueber(l[1].stamm, n), vz: 0 }, l[2]], "buchstabe-daneben", "Prüfe die Buchstaben der drei Töne noch einmal.");
  }
  // (6) alle Vorzeichen weggelassen
  if (l.some((x) => x.vz !== 0)) versuche(l.map((x) => ({ ...x, vz: 0 as Vorzeichen })), "vorzeichen-vergessen", "Prüfe, ob der Dreiklang Töne mit Vorzeichen enthält.");
  return gewaehlt;
}

export interface EinzeltonAblenker extends Ablenker {
  ton: Ton;
}

/**
 * EINZELTON-ABLENKER (Regel 11): Terz oder Quinte gefragt, drei Ablenker, die ersten möglichen. Terz: Gegenart, andere
 * Schreibweise, Buchstabe einen darüber, einen darunter, zwei darüber. Quinte: Halbton höher, Halbton tiefer, andere
 * Schreibweise, Buchstabe darüber, darunter.
 */
export function einzeltonAblenker(loesung: DreiklangId, frage: "terz" | "quinte", o: { anzahl?: number } = {}): EinzeltonAblenker[] {
  const anzahl = o.anzahl ?? 3;
  const { grundton: g, art } = loesung;
  const l = dreiklang(g, art);
  const ziel = frage === "terz" ? l[1] : l[2];
  const gewaehlt: EinzeltonAblenker[] = [];
  const belegt = new Set<string>([tonText(ziel)]);

  const versuche = (ton: Ton | undefined, code: string, hinweis: string) => {
    if (gewaehlt.length >= anzahl || !ton) return;
    if (!gebraeuchlich(ton)) return;
    const s = tonText(ton);
    if (belegt.has(s)) return;
    belegt.add(s);
    gewaehlt.push({ text: s, ton, code, hinweis });
  };
  const buchstabe = (n: number): Ton => ({ ...ziel, ...ausDiatonisch(diatonisch(ziel) + n, 0) });

  if (frage === "terz") {
    const gegen = dreiklangOderNichts(g, gegenart(art));
    versuche(gegen?.[1], "dur-moll-vertauscht", "Prüfe, wie viele Halbtöne zwischen Grundton und Terz liegen.");
    versuche(enharmonisch(ziel), "schreibweise-falsch", "Prüfe den Buchstaben des Tons noch einmal, nicht nur die Taste.");
    for (const n of [1, -1, 2]) versuche(buchstabe(n), "buchstabe-daneben", "Prüfe, auf welchem Buchstaben die Terz stehen muss.");
  } else {
    const hinw = "Prüfe den Abstand vom Grundton zur Quinte in Halbtönen und achte auf Vorzeichen.";
    versuche(nachbarTon(ziel, 1), "quinte-halbton-falsch", hinw);
    versuche(nachbarTon(ziel, -1), "quinte-halbton-falsch", hinw);
    versuche(enharmonisch(ziel), "schreibweise-falsch", "Prüfe den Buchstaben des Tons noch einmal, nicht nur die Taste.");
    for (const n of [1, -1]) versuche(buchstabe(n), "buchstabe-daneben", "Prüfe, auf welchem Buchstaben die Quinte stehen muss.");
  }
  return gewaehlt;
}
