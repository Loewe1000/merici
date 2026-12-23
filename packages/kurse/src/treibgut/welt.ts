/**
 * Treibgut: die Welt als reine Rechnung (kein DOM, kein 3D). Alles ist JSON, damit Spiel, Testbecken, Server und die
 * Kurs-Engine denselben Stand benutzen.
 *
 * Der Fluss fließt von links (Spalte 0) nach rechts, je Takt eine Spalte. Was auf welcher Bahn wann am Steg ankommt, ist
 * fest ausgerechnet (`treibt`, `fass`, `kiste`): Dasselbe Programm bringt zur selben Uhrzeit immer dasselbe.
 *
 * Zwei Orte: die Übungsbucht (`strecke`, ein fester Abschnitt je Auftrag, siehe auftraege.ts) und der freie Fluss nach dem
 * ersten Schiff.
 */
import type { Value } from "../course/engine.ts";

export const BAHNEN = 5;
export const SPALTEN = 12;
/** Spalte, in der ein Greifer arbeitet: der erste Steg flussab, der zweite vier Spalten weiter oben */
export const STEG_SPALTE = { steg: 9, steg2: 5 } as const;
export const TAFEL_PLAETZE = 10;
export const FERNROHR_WEIT = 4;
export const VERSUCHE_JE_KISTE = 12;
const FASS_TAKT = 16;
const KISTE_TAKT = 14;
const MAX_KISTEN = 6;
const MAX_POST = 8;
/** So lange dauert eine Panne (Scherben fegen, Netz entwirren) */
/** Jeder Fehlgriff kostet drei Takte, auch der ins Leere: Blindes Greifen lohnt sich nicht. */
const PANNE = 3;

export type Ding = "Holz" | "Flasche" | "Ente" | "Fass" | "Kiste";
export const DINGE: readonly Ding[] = ["Holz", "Flasche", "Ente", "Fass", "Kiste"];
export type Gut = "holz" | "flasche" | "fass" | "messing" | "plan" | "baugruppe" | "bernstein";
export const GUETER: readonly Gut[] = ["holz", "flasche", "fass", "messing", "plan", "baugruppe", "bernstein"];
export type Lager = Record<Gut, number>;
export type RoboterId = "steg" | "steg2" | "werkbank" | "floss";
/** Reihenfolge innerhalb eines Takts: Der obere Steg greift zuerst. */
export const ROBOTER: readonly RoboterId[] = ["steg2", "steg", "werkbank", "floss"];

export interface Pannen { kaputt: number; netz: number; ente: number; welle: number; leer: number; klemmt: number; falsch: number; fehlt: number; wand: number }
export const keinePannen = (): Pannen => ({ kaputt: 0, netz: 0, ente: 0, welle: 0, leer: 0, klemmt: 0, falsch: 0, fehlt: 0, wand: 0 });
export const leeresLager = (): Lager => ({ holz: 0, flasche: 0, fass: 0, messing: 0, plan: 0, baugruppe: 0, bernstein: 0 });

/**
 * Die Übungsbucht: ein fester, kurzer Abschnitt statt des endlosen Flusses. Alles, was sonst ausgewürfelt wird, steht hier.
 * `fluss` hat je Bahn eine Zeile; das Zeichen an Stelle a kommt im Takt a (ab Start) beim Greifer an: H Holz, F Flasche, E Ente.
 */
export interface Strecke {
  fluss?: Readonly<Record<number, string>>;
  faesser?: readonly { an: number; start: number; richtung: 1 | -1 | 0 }[];
  /** Startbahn (sonst 2) und Anfangsstand der Uhr */
  bahn?: number;
  uhr?: number;
  /** Alle so viele Takte (nach der Uhr) schlägt die Bugwelle des Dampfers an den Greifer. */
  welle?: number;
  /** Nebel: Auge und Fernrohr sehen nichts. Es zählt nur der Plan auf der Flusskarte. */
  nebel?: true;
  lager?: Partial<Lager>;
  schloesser?: readonly { max: number; zahl: number }[];
  post?: readonly string[];
  bestellungen?: readonly string[];
  kanaele?: { breite: number; hoehe: number; wege: readonly (readonly [number, number])[]; start: number; ziele: readonly number[] };
}
export const ZEICHEN_DING: Record<string, Ding> = { H: "Holz", F: "Flasche", E: "Ente" };

export interface Werft {
  /** Gesetzt = Übungsbucht */
  strecke?: Strecke;
  uhr: number;
  /** Ausbau → Takt, ab dem er wirkt */
  ab: Record<string, number>;
  lager: Lager;
  /** Teile auf der Werkbank (Brett, Rad …) */
  teile: Record<string, number>;
  bahn: { steg: number; steg2: number };
  /** Schon gefangen: „b,a“ (Bahn, Ankunft) oder „f<Ankunft>“ für Fässer */
  weg: string[];
  /** Wartende Kisten (Nummern); an der ersten wird probiert */
  kisten: number[];
  kisteNr: number;
  versuche: number;
  letzter: "" | "offen" | "klein" | "gross";
  post: number[];
  postNr: number;
  flaschenNr: number;
  auftragNr: number;
  floss: { ort: number; karte: number; fund: number };
  tafel: Value[];
  pannen: Pannen;
}

export function neueWerft(ab: Record<string, number> = {}, uhr = 0): Werft {
  return {
    uhr, ab: { ...ab }, lager: leeresLager(), teile: {}, bahn: { steg: 2, steg2: 2 }, weg: [], kisten: [], kisteNr: 0, versuche: 0,
    letzter: "", post: [], postNr: 0, flaschenNr: 0, auftragNr: 0, floss: { ort: 0, karte: 0, fund: 0 },
    tafel: Array.from({ length: TAFEL_PLAETZE }, () => 0), pannen: keinePannen(),
  };
}

/** Die Übungsbucht mit einer Strecke, bereit zum Start */
export function neueBucht(strecke: Strecke, ab: Record<string, number>): Werft {
  const w = neueWerft(ab, strecke.uhr ?? 0);
  w.strecke = strecke;
  w.bahn = { steg: strecke.bahn ?? 2, steg2: strecke.bahn ?? 2 };
  Object.assign(w.lager, strecke.lager);
  w.kisten = (strecke.schloesser ?? []).map((_, i) => i);
  w.post = (strecke.post ?? []).map((_, i) => i);
  w.floss.ort = strecke.kanaele?.start ?? 0;
  return w;
}

export const hat = (w: Pick<Werft, "ab">, id: string): boolean => w.ab[id] !== undefined;
const seit = (w: Pick<Werft, "ab">, id: string, takt: number) => w.ab[id] !== undefined && takt >= w.ab[id];

const mod = (a: number, b: number) => ((a % b) + b) % b;
/** Fester „Zufall“ zwischen 0 und 1 zu einer Nummer */
export function wuerfel(k: number): number {
  let x = Math.imul(k + 11, 0x9e3779b1);
  x ^= x >>> 15;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}
const ganz = (k: number, n: number) => Math.floor(wuerfel(k) * n);

// ------------------------------------------------------------------ Fluss

export interface FassBahn { an: number; start: number; richtung: 1 | -1 | 0 }
/** Fass Nummer k: Ankunft am unteren Steg, Startbahn, Richtung */
export function fass(k: number): FassBahn {
  return { an: k * FASS_TAKT + 12 + ganz(k * 3, 4), start: ganz(k * 3 + 1, BAHNEN), richtung: wuerfel(k * 3 + 2) < 0.5 ? -1 : 1 };
}
/** Fässer wechseln je Spalte eine Bahn und prallen an den Ufern ab. In der Bucht treiben manche geradeaus (Richtung 0). */
export function fassOrt(f: FassBahn, spalte: number): { bahn: number; richtung: 1 | -1 | 0 } {
  let b = f.start;
  let r = f.richtung;
  if (!r) return { bahn: b, richtung: 0 };
  if (b === 0) r = 1;
  if (b === BAHNEN - 1) r = -1;
  for (let i = 0; i < spalte; i++) {
    b += r;
    if (b === 0) r = 1;
    if (b === BAHNEN - 1) r = -1;
  }
  return { bahn: b, richtung: r };
}
export function fassMitAnkunft(w: Pick<Werft, "ab" | "strecke">, a: number): FassBahn | null {
  if (w.strecke) {
    const an = a - (w.strecke.uhr ?? 0);
    const f = w.strecke.faesser?.find((x) => x.an === an);
    return f ? { ...f, an: a } : null;
  }
  if (!seit(w, "haken", a)) return null;
  const k = Math.floor((a - 12) / FASS_TAKT);
  const f = fass(k);
  return f.an === a ? f : null;
}
function kisteAuf(w: Pick<Werft, "ab">, b: number, a: number): boolean {
  if (!seit(w, "werkbank", a)) return false;
  const k = Math.floor(a / KISTE_TAKT);
  return a === k * KISTE_TAKT + 5 + ganz(k * 7 + 2, 7) && b === ganz(k * 7 + 5, BAHNEN);
}
/** Anteile je Bahn im freien Fluss: wenig genug, dass sich jede Fahrt überlegen lässt. Holz treibt eher in der Mitte, Flaschen am Ufer. */
const ANTEIL: readonly { holz: number; flasche: number; ente: number }[] = [
  { holz: 0.03, flasche: 0.06, ente: 0.02 }, { holz: 0.08, flasche: 0.04, ente: 0.02 }, { holz: 0.12, flasche: 0.04, ente: 0.02 }, { holz: 0.08, flasche: 0.04, ente: 0.02 }, { holz: 0.03, flasche: 0.06, ente: 0.02 },
];
/** Treibgut ohne Fässer: Bahn b, Ankunft a am unteren Steg */
function treibt(w: Pick<Werft, "ab" | "strecke">, b: number, a: number): Ding | "" {
  if (w.strecke) return ZEICHEN_DING[w.strecke.fluss?.[b]?.[a - (w.strecke.uhr ?? 0)] ?? ""] ?? "";
  if (kisteAuf(w, b, a)) return "Kiste";
  const z = wuerfel(a * 5 + b * 977 + 2);
  const p = ANTEIL[b];
  return z < p.holz ? "Holz" : z < p.holz + p.flasche ? "Flasche" : z > 1 - p.ente ? "Ente" : "";
}

/** Was auf Bahn b in einer Spalte treibt, wenn es bei Takt a am unteren Steg ankäme. */
export function treibgutBei(w: Pick<Werft, "ab" | "weg" | "strecke">, b: number, a: number, spalte: number): { ding: Ding; key: string } | null {
  const f = fassMitAnkunft(w, a);
  if (f && fassOrt(f, spalte).bahn === b) {
    const key = `f${a}`;
    if (!w.weg.includes(key)) return { ding: "Fass", key };
  }
  const key = `${b},${a}`;
  if (w.weg.includes(key)) return null;
  const ding = treibt(w, b, a);
  return ding ? { ding, key } : null;
}

export interface Stueck { key: string; ding: Ding; bahn: number; spalte: number; ankunft: number }
/** Alles, was gerade auf dem Wasser ist (für die Anzeige), von `vor` Spalten vor dem Bild bis zum rechten Rand. */
export function aufDemWasser(w: Pick<Werft, "ab" | "weg" | "uhr" | "strecke">, vor = 3, nach = 3): Stueck[] {
  const list: Stueck[] = [];
  for (let spalte = -vor; spalte < SPALTEN + nach; spalte++) {
    const a = w.uhr + STEG_SPALTE.steg - spalte;
    for (let b = 0; b < BAHNEN; b++) {
      const s = treibgutBei(w, b, a, Math.max(0, spalte));
      if (s) list.push({ ...s, bahn: b, spalte, ankunft: a });
    }
  }
  return list;
}

// ------------------------------------------------------------------ Kisten mit Zahlenschloss

export const kisteMax = (w: Pick<Werft, "ab" | "strecke">, nr: number): number => w.strecke?.schloesser?.[nr]?.max ?? (hat(w, "tresor") && nr % 2 === 1 ? 1023 : 63);
export const kisteZahl = (w: Pick<Werft, "ab" | "strecke">, nr: number): number => w.strecke?.schloesser?.[nr]?.zahl ?? 1 + ganz(nr * 13 + 4001, kisteMax(w, nr));
export const kisteLohn = (w: Pick<Werft, "ab" | "strecke">, nr: number): number => (w.strecke ? 1 : kisteMax(w, nr) > 63 ? 8 : 3);

// ------------------------------------------------------------------ Flaschenpost in Kurzschrift: „3H2N“ heißt HHHNN

const ZEICHEN = "HNSBR";
export function zettelText(nr: number): string {
  const teile = 2 + ganz(nr * 17 + 7001, 4);
  let text = "";
  let vorher = -1;
  for (let i = 0; i < teile; i++) {
    let z = ganz(nr * 17 + 7100 + i * 31, ZEICHEN.length);
    if (z === vorher) z = (z + 1) % ZEICHEN.length;
    vorher = z;
    text += `${1 + ganz(nr * 17 + 7300 + i * 37, 9)}${ZEICHEN[z]}`;
  }
  return text;
}
/** Der Zettel Nummer nr in dieser Werft */
export const zettelVon = (w: Pick<Werft, "strecke">, nr: number): string => w.strecke?.post?.[nr] ?? zettelText(nr);
export const zettelLang = (kurz: string): string => kurz.replace(/(\d)([A-Z])/g, (_, n: string, z: string) => z.repeat(Number(n)));

// ------------------------------------------------------------------ Werkstatt: Teile bestehen aus Teilen

/** Das Rezeptbuch. Was hier nicht steht (Holz, Messing), ist ein Rohstoff. */
export const REZEPTE: Record<string, readonly string[]> = {
  Brett: ["Holz", "Holz"],
  Balken: ["Holz", "Holz", "Holz"],
  Nagel: ["Messing"],
  Wand: ["Brett", "Brett", "Nagel"],
  Rahmen: ["Balken", "Brett"],
  Rad: ["Balken", "Nagel"],
  Luke: ["Rahmen", "Brett"],
  Winde: ["Rad", "Balken"],
  Mast: ["Balken", "Balken", "Nagel"],
  Kombüse: ["Wand", "Wand", "Luke"],
  Ankerwinde: ["Winde", "Rahmen"],
  Mastkorb: ["Mast", "Rahmen"],
  Ruderhaus: ["Wand", "Luke", "Rad"],
  Ladekran: ["Winde", "Mast"],
  Kapitänskajüte: ["Kombüse", "Ruderhaus"],
  Lotsenturm: ["Mastkorb", "Ladekran"],
};
const AUFTRAEGE = ["Mastkorb", "Kombüse", "Ankerwinde", "Ruderhaus", "Ladekran"];
const GROSSE = ["Kapitänskajüte", "Lotsenturm"];
export function auftragTeil(w: Pick<Werft, "ab" | "strecke">, nr: number): string {
  const fest = w.strecke?.bestellungen;
  if (fest?.length) return fest[Math.min(nr, fest.length - 1)];
  if (hat(w, "kutter") && nr % 3 === 2) return GROSSE[ganz(nr * 23 + 9001, GROSSE.length)];
  return AUFTRAEGE[(nr + ganz(Math.floor(nr / 5) * 29 + 9101, AUFTRAEGE.length)) % AUFTRAEGE.length];
}
export const auftragLohn = (teil: string): number => (GROSSE.includes(teil) ? 3 : 1);
export const vorratVon = (w: Pick<Werft, "lager" | "teile">, teil: string): number =>
  teil === "Holz" ? w.lager.holz : teil === "Messing" ? w.lager.messing : (w.teile[teil] ?? 0);

// ------------------------------------------------------------------ Kanäle: ein Netz aus Plätzen

export interface Netz { breite: number; hoehe: number; nachbarn: number[][] }
const netze = new Map<string, Netz>();
/** Karte Nummer nr: ein zusammenhängendes Netz auf einem Raster mit einigen Umwegen. */
export function kanalNetz(gross: boolean, nr: number): Netz {
  const id = `${gross ? "g" : "k"}${nr}`;
  const fertig = netze.get(id);
  if (fertig) return fertig;
  const breite = gross ? 6 : 4;
  const hoehe = gross ? 4 : 3;
  const n = breite * hoehe;
  const kanten: { a: number; b: number; z: number }[] = [];
  for (let i = 0; i < n; i++) {
    if (i % breite < breite - 1) kanten.push({ a: i, b: i + 1, z: wuerfel(nr * 1009 + i * 2 + 50001) });
    if (i + breite < n) kanten.push({ a: i, b: i + breite, z: wuerfel(nr * 1009 + i * 2 + 50002) });
  }
  kanten.sort((x, y) => x.z - y.z);
  const gruppe = Array.from({ length: n }, (_, i) => i);
  const wurzel = (i: number): number => (gruppe[i] === i ? i : (gruppe[i] = wurzel(gruppe[i])));
  const nachbarn: number[][] = Array.from({ length: n }, () => []);
  const verbinde = (a: number, b: number) => { nachbarn[a].push(b); nachbarn[b].push(a); };
  let extra = gross ? 4 : 2;
  const rest: typeof kanten = [];
  for (const k of kanten) {
    if (wurzel(k.a) !== wurzel(k.b)) { gruppe[wurzel(k.a)] = wurzel(k.b); verbinde(k.a, k.b); }
    else rest.push(k);
  }
  for (const k of rest) if (extra-- > 0) verbinde(k.a, k.b);
  for (const list of nachbarn) list.sort((x, y) => x - y);
  const netz = { breite, hoehe, nachbarn };
  if (netze.size > 60) netze.clear();
  netze.set(id, netz);
  return netz;
}
/** So viele Funde, bis das Wasser steigt und die Karte wechselt */
const FUNDE_JE_KARTE = 4;
const festeNetze = new WeakMap<object, Netz>();
function festesNetz(k: NonNullable<Strecke["kanaele"]>): Netz {
  let n = festeNetze.get(k);
  if (!n) {
    const nachbarn: number[][] = Array.from({ length: k.breite * k.hoehe }, () => []);
    for (const [a, b] of k.wege) { nachbarn[a].push(b); nachbarn[b].push(a); }
    nachbarn.forEach((l) => l.sort((x, y) => x - y));
    festeNetze.set(k, (n = { breite: k.breite, hoehe: k.hoehe, nachbarn }));
  }
  return n;
}
export const netzVon = (w: Pick<Werft, "ab" | "floss" | "strecke">): Netz => w.strecke?.kanaele ? festesNetz(w.strecke.kanaele) : kanalNetz(hat(w, "seekarte"), w.floss.karte);
export function flossZiel(w: Pick<Werft, "ab" | "floss" | "strecke">): number {
  const fest = w.strecke?.kanaele?.ziele;
  if (fest) return fest[Math.min(w.floss.fund, fest.length - 1)];
  const n = netzVon(w).nachbarn.length;
  const f = w.floss;
  let z = ganz(f.karte * 601 + f.fund * 37 + 70001, n);
  if (z === f.ort) z = (z + 1 + ganz(f.fund + 70501, n - 1)) % n;
  return z;
}

// ------------------------------------------------------------------ Befehle

/** Ein Befehl kann an der Welt scheitern, ohne das Programm zu beenden (Panne) – oder unsinnig sein (Fehler). */
export class WeltFehler extends Error {
  readonly code = "treibgut";
}

export interface Tat {
  roboter: RoboterId;
  name: string;
  /** Takt, in dem es passiert, und wie viele Takte der Roboter danach beschäftigt ist */
  takt: number;
  dauer: number;
  ok: boolean;
  /** Kurzer Satz, wenn etwas schiefging oder Besonderes geschah */
  text?: string;
  ding?: Ding;
  key?: string;
  /** Zuwachs im Lager */
  plus?: Partial<Lager>;
  von?: number;
  nach?: number;
  zahl?: number;
  teil?: string;
}

const zahlArg = (v: Value | undefined, was: string): number => {
  if (typeof v !== "number" || !Number.isInteger(v)) throw new WeltFehler(`${was} muss eine ganze Zahl sein.`);
  return v;
};
const textArg = (v: Value | undefined, was: string): string => {
  if (typeof v !== "string") throw new WeltFehler(`${was} muss ein Text sein.`);
  return v;
};
const dingArg = (v: Value | undefined): Ding => {
  const roh = textArg(v, "Das Treibgut").toLowerCase();
  const ding = DINGE.find((d) => d.toLowerCase() === roh);
  if (!ding) throw new WeltFehler(`„${String(v)}“ gibt es im Fluss nicht. Es gibt „${DINGE.slice(0, -1).join("“, „")}“ und „${DINGE.at(-1)}“.`);
  return ding;
};
const tafelPlatz = (v: Value | undefined): number => {
  const p = zahlArg(v, "Der Tafelplatz");
  if (p < 0 || p >= TAFEL_PLAETZE) throw new WeltFehler(`Die Tafel hat die Plätze 0 bis ${TAFEL_PLAETZE - 1}.`);
  return p;
};
const teilName = (v: Value | undefined): string => {
  const t = textArg(v, "Das Teil");
  if (t === "Holz" || t === "Messing" || REZEPTE[t]) return t;
  throw new WeltFehler(`Ein Teil namens „${t}“ kennt die Werkbank nicht.`);
};

/** Ankunftszahl (am unteren Steg) dessen, was gerade vor einem Greifer treibt */
const ankunftVor = (w: Werft, r: "steg" | "steg2") => w.uhr + STEG_SPALTE.steg - STEG_SPALTE[r];

/** Befehle ohne Zeit: die Tafel und „warte 0 Takte“. Liefert true, wenn der Befehl erledigt ist. */
export function sofort(w: Werft, name: string, args: Value[]): boolean {
  if (name === "holdStill") return zahlArg(args[0], "Die Zahl der Takte beim Warten") <= 0;
  if (name !== "notePut") return false;
  const platz = tafelPlatz(args[0]);
  if (Array.isArray(args[1])) throw new WeltFehler("Auf einen Tafelplatz passt eine Zahl oder ein Text, keine Liste.");
  w.tafel[platz] = args[1];
  return true;
}

function merkeWeg(w: Werft, key: string) {
  w.weg.push(key);
  if (w.weg.length > 60) {
    const alt = w.uhr - 8;
    w.weg = w.weg.filter((k) => Number(k.startsWith("f") ? k.slice(1) : k.split(",")[1]) >= alt);
  }
}

/** Führt einen Befehl aus (verändert `w`, dreht die Uhr nicht). */
export function fuehreAus(w: Werft, roboter: RoboterId, name: string, args: Value[]): Tat {
  const tat: Tat = { roboter, name, takt: w.uhr, dauer: 1, ok: true };
  const panne = (art: keyof Pannen, text: string, dauer = 1) => {
    w.pannen[art]++;
    return Object.assign(tat, { ok: false, text, dauer });
  };
  const plus = (gut: Gut, n: number) => {
    w.lager[gut] += n;
    tat.plus = { ...tat.plus, [gut]: (tat.plus?.[gut] ?? 0) + n };
  };
  if (name === "holdStill") return Object.assign(tat, { dauer: Math.min(200, zahlArg(args[0], "Die Zahl der Takte beim Warten")) });

  if (roboter === "steg" || roboter === "steg2") {
    const bahn = w.bahn[roboter];
    tat.von = tat.nach = bahn;
    if (name === "moveUp" || name === "moveDown") {
      const nach = bahn + (name === "moveUp" ? -1 : 1);
      if (nach < 0 || nach >= BAHNEN) return panne("wand", name === "moveUp" ? "Weiter nach oben geht es nicht." : "Weiter nach unten geht es nicht.");
      w.bahn[roboter] = nach;
      tat.nach = nach;
      return tat;
    }
    if (w.strecke?.welle && mod(w.uhr, w.strecke.welle) === 0) return panne("welle", "Platsch! Die Bugwelle hat den Greifer erwischt. Er muss erst wieder zur Ruhe kommen.", PANNE);
    const da = treibgutBei(w, bahn, ankunftVor(w, roboter), STEG_SPALTE[roboter]);
    if (da) { tat.ding = da.ding; tat.key = da.key; }
    if (da?.ding === "Ente") {
      merkeWeg(w, da.key);
      return panne("ente", "Quak! Die Ente hat sich erschreckt und fliegt davon. Der Greifer muss sich erst beruhigen.", PANNE);
    }
    if (name === "grasp") {
      if (!da) return panne("leer", "Ins Leere gegriffen. Der Greifer muss sich erst wieder ausrichten.", PANNE);
      merkeWeg(w, da.key);
      if (da.ding === "Flasche") return panne("kaputt", "Klirr! Die Flasche ist zerbrochen. Erst einmal Scherben fegen.", PANNE);
      if (da.ding === "Holz") plus("holz", hat(w, "doppel") ? 2 : 1);
      if (da.ding === "Fass") plus("fass", 1);
      if (da.ding === "Kiste") {
        if (w.kisten.length >= MAX_KISTEN) return panne("klemmt", "An der Werkbank stehen schon sechs Kisten. Diese fällt zurück ins Wasser.");
        w.kisten.push(w.kisteNr++);
      }
      return tat;
    }
    if (name === "scoop") {
      if (!da) return panne("leer", "Das Netz ist leer. Der Kescher muss erst wieder in Stellung.", PANNE);
      if (da.ding !== "Flasche") return panne("netz", "Das ist keine Flasche. Das Netz hat sich verheddert und muss erst entwirrt werden.", PANNE);
      merkeWeg(w, da.key);
      plus("flasche", 1);
      if (hat(w, "zettel") && w.flaschenNr++ % 2 === 0 && w.post.length < MAX_POST) w.post.push(w.postNr++);
      return tat;
    }
  }

  if (roboter === "werkbank") {
    if (name === "tryNumber") {
      const n = zahlArg(args[0], "Die Zahl am Schloss");
      tat.zahl = n;
      if (!w.kisten.length) return panne("leer", "Auf der Werkbank steht keine Kiste.");
      const nr = w.kisten[0];
      const max = kisteMax(w, nr);
      if (n < 1 || n > max) throw new WeltFehler(`An diesem Schloss gibt es nur die Zahlen 1 bis ${max}. Du hast ${n} probiert.`);
      const ziel = kisteZahl(w, nr);
      w.versuche++;
      if (n === ziel) {
        w.letzter = "offen";
        w.kisten.shift();
        w.versuche = 0;
        plus("messing", kisteLohn(w, nr));
        tat.text = `Klick! ${n} war richtig.`;
        return tat;
      }
      w.letzter = n < ziel ? "klein" : "gross";
      if (w.versuche >= VERSUCHE_JE_KISTE) {
        w.kisten.shift();
        w.versuche = 0;
        return panne("klemmt", `Nach ${VERSUCHE_JE_KISTE} falschen Zahlen klemmt das Schloss für immer. Die Kiste ist verloren.`);
      }
      return tat;
    }
    if (name === "answerNote") {
      const text = textArg(args[0], "Was du vorliest,");
      if (!w.post.length) return panne("leer", "Es wartet kein Zettel.");
      const kurz = zettelVon(w, w.post.shift()!);
      if (text !== zettelLang(kurz)) return panne("falsch", `Auf dem Zettel stand ${kurz}. Das heißt ausgeschrieben ${zettelLang(kurz)}. Der Zettel ist weg.`, PANNE);
      plus("plan", 1);
      return tat;
    }
    if (name === "craft") {
      const teil = teilName(args[0]);
      tat.teil = teil;
      const rezept = REZEPTE[teil];
      if (!rezept) throw new WeltFehler(`${teil} ist ein Rohstoff. Den kann die Werkbank nicht bauen.`);
      const brauche: Record<string, number> = {};
      for (const r of rezept) brauche[r] = (brauche[r] ?? 0) + 1;
      const fehlt = Object.keys(brauche).filter((r) => vorratVon(w, r) < brauche[r]);
      if (fehlt.length) return panne("fehlt", `Für ${teil} fehlt: ${fehlt.join(", ")}.`);
      for (const r of rezept) {
        if (r === "Holz") w.lager.holz--;
        else if (r === "Messing") w.lager.messing--;
        else w.teile[r]--;
      }
      if (teil === auftragTeil(w, w.auftragNr)) {
        w.auftragNr++;
        plus("baugruppe", auftragLohn(teil));
        tat.text = `${teil} fertig und eingebaut.`;
      } else w.teile[teil] = (w.teile[teil] ?? 0) + 1;
      return tat;
    }
  }

  if (roboter === "floss" && name === "sailTo") {
    const nach = zahlArg(args[0], "Der Platz");
    const netz = netzVon(w);
    const ort = w.floss.ort;
    tat.von = ort;
    tat.nach = ort;
    if (nach < 0 || nach >= netz.nachbarn.length) throw new WeltFehler(`Einen Platz ${nach} gibt es nicht. Die Plätze gehen von 0 bis ${netz.nachbarn.length - 1}.`);
    if (!netz.nachbarn[ort].includes(nach)) return panne("wand", `Von Platz ${ort} führt kein Kanal direkt zu Platz ${nach}.`);
    const ziel = flossZiel(w);
    w.floss.ort = nach;
    tat.nach = nach;
    if (nach === ziel) {
      plus("bernstein", !w.strecke && hat(w, "seekarte") ? 2 : 1);
      w.floss.fund++;
      if (!w.strecke && w.floss.fund >= FUNDE_JE_KARTE) {
        w.floss.fund = 0;
        w.floss.karte++;
        tat.text = "Das Wasser steigt: Die Kanäle verlaufen jetzt anders.";
      }
    }
    return tat;
  }
  throw new WeltFehler("Diesen Befehl kennt dieser Roboter nicht.");
}

/** Antwort eines Sensors; verändert nichts und kostet keine Zeit. */
export function frage(w: Werft, roboter: RoboterId, name: string, args: Value[]): Value {
  switch (name) {
    case "riverClock": return w.uhr;
    case "noteGet": return w.tafel[tafelPlatz(args[0])];
    case "chestCount": return w.kisten.length;
    case "chestMax": return w.kisten.length ? kisteMax(w, w.kisten[0]) : 0;
    case "wasOpen": return w.letzter === "offen";
    case "wasTooSmall": return w.letzter === "klein";
    case "noteCount": return w.post.length;
    case "noteText": return w.post.length ? zettelVon(w, w.post[0]) : "";
    case "orderName": return auftragTeil(w, w.auftragNr);
    case "recipe": return [...(REZEPTE[teilName(args[0])] ?? [])];
    case "stockOf": return vorratVon(w, teilName(args[0]));
    case "raftPlace": return w.floss.ort;
    case "raftGoal": return flossZiel(w);
    case "neighbours": {
      const netz = netzVon(w);
      const p = zahlArg(args[0], "Der Platz");
      if (p < 0 || p >= netz.nachbarn.length) throw new WeltFehler(`Einen Platz ${p} gibt es nicht. Die Plätze gehen von 0 bis ${netz.nachbarn.length - 1}.`);
      return [...netz.nachbarn[p]];
    }
  }
  if (roboter === "steg" || roboter === "steg2") {
    if (name === "myLane") return w.bahn[roboter];
    if (name === "atCrane") return treibgutBei(w, w.bahn[roboter], ankunftVor(w, roboter), STEG_SPALTE[roboter])?.ding === dingArg(args[0]) && !w.strecke?.nebel;
    if (name === "drifts") {
      const ding = dingArg(args[0]);
      const b = zahlArg(args[1], "Die Bahn");
      const t = zahlArg(args[2], "Die Zahl der Takte");
      if (b < 0 || b >= BAHNEN) throw new WeltFehler(`Eine Bahn ${b} gibt es nicht. Die Bahnen gehen von 0 (oben) bis ${BAHNEN - 1} (unten).`);
      if (t < 0 || t > FERNROHR_WEIT) throw new WeltFehler(`Das Fernrohr reicht von 0 bis ${FERNROHR_WEIT} Takte voraus.`);
      // Fässer springen zwischen den Bahnen: Wo eines ankommt, muss man ausrechnen, das Fernrohr verrät es nicht.
      if (ding === "Fass" && t > 0) return false;
      return treibgutBei(w, b, ankunftVor(w, roboter) + t, STEG_SPALTE[roboter])?.ding === ding && !w.strecke?.nebel;
    }
    if (name === "barrelTicks" || name === "barrelLane" || name === "barrelDirection") {
      const f = naechstesFass(w, roboter);
      return name === "barrelTicks" ? (f ? STEG_SPALTE[roboter] - f.spalte : -1) : name === "barrelLane" ? (f?.bahn ?? -1) : (f?.richtung ?? 0);
    }
  }
  throw new WeltFehler("Diesen Sensor hat dieser Roboter nicht.");
}

/** Das nächste Fass im Bild, das noch nicht an diesem Steg vorbei ist */
export function naechstesFass(w: Werft, r: "steg" | "steg2"): { spalte: number; bahn: number; richtung: 1 | -1 | 0 } | null {
  for (let spalte = STEG_SPALTE[r]; spalte >= 0; spalte--) {
    const a = w.uhr + STEG_SPALTE.steg - spalte;
    const f = fassMitAnkunft(w, a);
    if (f && !w.weg.includes(`f${a}`)) return { spalte, ...fassOrt(f, spalte) };
  }
  return null;
}
