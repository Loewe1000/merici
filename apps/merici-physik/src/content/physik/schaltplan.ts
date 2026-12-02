// Schaltplan (Format „schaltplan“): Schaltungsmodell, Prüfung der Lücke (gap: "schaltplan"), Lösung, Aufgabenbau für die Variante „Werte“.
// Geprüft wird über den Netzgraphen, nie über die Lage im Raster: Klemmen, die durch Leitungen verbunden sind, bilden ein Netz.
// Reihe und Parallel folgen aus den Netzen; das Verhalten (welche Lampen leuchten) rechnet der Gleichstrom-Löser (netz.ts).
// Rückmeldungen nennen den Grund: Teile fehlen, Klemme offen, Kurzschluss, Messgerät falsch, nicht in Reihe/parallel, Lampe bleibt aus (Stromkreis offen,
// Lampe herausgedreht, überbrückt, Diode in Sperrrichtung).
import type { GapInput, GapVerdict, GroesseGap, SchaltArt, SchaltAufbau, SchaltDraht, SchaltGap, SchaltMarke, SchaltPlatz, SchaltSzenario, SchaltTeil } from "../types";
import { loeseNetz, type NetzElement } from "./netz";
import { klemmenZahl } from "./schaltgeo";
import { symbolLatex } from "./umstellen";
import { deZahl } from "./skalaGeo";

type SchaltInput = Extract<GapInput, { kind: "schaltplan" }>;
type Dreh = 0 | 90 | 180 | 270;

// ---------------------------------------------------------------------------
// Modell

export interface ModellTeil extends SchaltTeil { x: number; y: number; dreh: Dreh; gesetzt: boolean }
export interface Modell { teile: ModellTeil[]; drahte: SchaltDraht[]; nFest: number }

export const WERT_STANDARD = { quelle: 4.5, lampe: 12, widerstand: 100, motor: 8 } as const;
const R_SCHLUSS = 1e-3; // geschlossener Schalter, Strommesser
const R_VOLT = 1e8; // Spannungsmesser
const U_DIODE = 0.7, U_LED = 1.8, R_LED = 5;
const HELL_AN = 0.03; // ab diesem Anteil der Nennleistung leuchtet eine Lampe (schwach)
export const LED_MAX = 0.05; // A: mehr hält eine LED nicht aus

/** Gesamtnetz aus festem Aufbau und den vom Kind gesetzten Teilen der Leiste */
export function gesamtnetz(gap: Pick<SchaltGap, "aufbau" | "leiste">, input?: Pick<SchaltInput, "teile" | "drahte">): Modell {
  const fest = gap.aufbau.fest ?? [];
  const teile: ModellTeil[] = fest.map((t) => ({ ...t, dreh: t.dreh ?? 0, gesetzt: true }));
  (gap.leiste ?? []).forEach((t, j) => {
    const p = input?.teile[j];
    teile.push({ ...t, x: p?.x ?? 0, y: p?.y ?? 0, dreh: p?.dreh ?? 0, gesetzt: !!p });
  });
  const drahte = [...(gap.aufbau.drahte ?? []), ...(input?.drahte ?? [])].filter((d) => {
    const a = teile[d[0]], b = teile[d[2]];
    return a?.gesetzt && b?.gesetzt && d[1] < klemmenZahl(a.art) && d[3] < klemmenZahl(b.art) && !(d[0] === d[2] && d[1] === d[3]);
  });
  return { teile, drahte, nFest: fest.length };
}

/** Modell eines reinen Anzeige-Aufbaus (Lesen, Werte) */
export const aufbauModell = (aufbau: SchaltAufbau): Modell => gesamtnetz({ aufbau });

export const istAusgabe = (art: SchaltArt) => art === "lampe" || art === "led" || art === "motor";
const istSchalter = (art: SchaltArt) => art === "schalter" || art === "wechsler";

/** Zustand der Schalter und Lampen */
export interface Zustand { zu: boolean[]; weg: boolean[] }
/** Anfangszustand aus den Angaben der Teile (Schalter zu, Wechsler stellung, Lampe weg) */
export function anfangsZustand(m: Modell): Zustand {
  return { zu: m.teile.map((t) => (t.art === "wechsler" ? t.stellung === 1 : !!t.zu)), weg: m.teile.map((t) => !!t.weg) };
}
/** Zustand eines Szenarios: genannte Schalter wie angegeben, nicht genannte offen bzw. Wechsler oben */
export function szenarioZustand(m: Modell, sz: SchaltSzenario): Zustand {
  const byName = (name: string) => m.teile.findIndex((t) => t.name === name);
  const zu = m.teile.map(() => false), weg = m.teile.map(() => false);
  for (const [name, v] of Object.entries(sz.schalter ?? {})) { const i = byName(name); if (i >= 0) zu[i] = v === 1; }
  for (const name of sz.weg ?? []) { const i = byName(name); if (i >= 0) weg[i] = true; }
  return { zu, weg };
}

// ---------------------------------------------------------------------------
// Netze (Union-Find über die Klemmen)

function netze(m: Modell, nullStrecken?: Zustand) {
  const off: number[] = [];
  let n = 0;
  for (const t of m.teile) { off.push(n); n += klemmenZahl(t.art); }
  const par = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => { while (par[i] !== i) { par[i] = par[par[i]!]!; i = par[i]!; } return i; };
  const union = (a: number, b: number) => { par[find(a)] = find(b); };
  for (const d of m.drahte) union(off[d[0]]! + d[1], off[d[2]]! + d[3]);
  if (nullStrecken) {
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      if ((t.art === "schalter" && nullStrecken.zu[i]) || t.art === "strommesser") union(off[i]!, off[i]! + 1);
      if (t.art === "wechsler") union(off[i]!, off[i]! + (nullStrecken.zu[i] ? 2 : 1));
    });
  }
  return { off, find, term: (i: number, k: number) => find(off[i]! + k) };
}

// ---------------------------------------------------------------------------
// Rechnen

export interface Ergebnis {
  /** Quelle liegt über Teile ohne Widerstand an sich selbst */
  kurz: boolean;
  /** Strom durch das Teil von Klemme 0 nach Klemme 1 in A (Quelle: aus dem Pluspol heraus) */
  strom: number[];
  /** Spannung Klemme 0 gegen Klemme 1 in V */
  spannung: number[];
  /** Lampe/Motor Anteil der Nennleistung; LED: 1 wenn sie leuchtet */
  hell: number[];
  /** Ausgabegerät in Betrieb (Lampe leuchtet, LED leuchtet, Motor läuft) */
  an: boolean[];
  /** LED mit zu viel Strom */
  ueber: boolean[];
}

const nullErgebnis = (m: Modell, kurz: boolean): Ergebnis => ({
  kurz, strom: m.teile.map(() => 0), spannung: m.teile.map(() => 0), hell: m.teile.map(() => 0), an: m.teile.map(() => false), ueber: m.teile.map(() => false),
});

export const quellenSpannung = (m: Modell): number => m.teile.find((t) => t.art === "quelle" && t.gesetzt)?.wert ?? WERT_STANDARD.quelle;
const widerstandVon = (t: SchaltTeil): number => t.wert ?? (t.art === "lampe" ? WERT_STANDARD.lampe : t.art === "motor" ? WERT_STANDARD.motor : WERT_STANDARD.widerstand);

export function berechne(m: Modell, z: Zustand): Ergebnis {
  const quellen = m.teile.map((t, i) => (t.gesetzt && t.art === "quelle" ? i : -1)).filter((i) => i >= 0);
  if (!quellen.length) return nullErgebnis(m, false);
  // Kurzschluss: Pluspol und Minuspol hängen über Leitungen und Teile ohne Widerstand zusammen
  const ohne = netze(m, z);
  if (quellen.some((q) => ohne.term(q, 0) === ohne.term(q, 1))) return nullErgebnis(m, true);
  const net = netze(m);
  const masse = net.term(quellen[0]!, 1);
  const knoten = new Map<number, number>([[masse, 0]]);
  const nr = (wurzel: number) => { if (!knoten.has(wurzel)) knoten.set(wurzel, knoten.size); return knoten.get(wurzel)!; };
  const elem: NetzElement[] = [], von: number[] = [];
  const add = (i: number, e: NetzElement) => { elem.push(e); von.push(i); };
  m.teile.forEach((t, i) => {
    if (!t.gesetzt) return;
    const a = nr(net.term(i, 0));
    const b = t.art === "knoten" ? a : nr(net.term(i, 1));
    switch (t.art) {
      case "quelle": add(i, { art: "U", a, b, u: t.wert ?? WERT_STANDARD.quelle }); break;
      case "lampe": case "motor": case "widerstand": if (!z.weg[i]) add(i, { art: "R", a, b, r: widerstandVon(t) }); break;
      case "schalter": if (z.zu[i]) add(i, { art: "R", a, b, r: R_SCHLUSS }); break;
      case "wechsler": add(i, { art: "R", a, b: nr(net.term(i, z.zu[i] ? 2 : 1)), r: R_SCHLUSS }); break;
      case "strommesser": add(i, { art: "R", a, b, r: R_SCHLUSS }); break;
      case "spannungsmesser": add(i, { art: "R", a, b, r: R_VOLT }); break;
      case "diode": add(i, { art: "D", a, b, uf: U_DIODE }); break;
      case "led": add(i, { art: "D", a, b, uf: U_LED, r: R_LED }); break;
      case "knoten": break;
    }
  });
  // Knoten, an denen nur Teile ohne Element hängen, brauchen keine Zeile; nr() hat alle Nummern bereits vergeben
  const l = loeseNetz(knoten.size, elem);
  const e = nullErgebnis(m, false);
  const pot = (i: number, k: number) => l.v[knoten.get(net.term(i, k)) ?? 0] ?? 0;
  const un = quellenSpannung(m);
  m.teile.forEach((t, i) => {
    if (!t.gesetzt) return;
    const idx = von.indexOf(i);
    let I = idx >= 0 ? l.i[idx]! : 0;
    if (t.art === "quelle") I = -I;
    e.strom[i] = I;
    e.spannung[i] = t.art === "wechsler" ? pot(i, 0) - pot(i, z.zu[i] ? 2 : 1) : t.art === "knoten" ? 0 : pot(i, 0) - pot(i, 1);
    if (t.art === "lampe" || t.art === "motor") {
      const R = widerstandVon(t), nenn = t.nenn ?? un;
      e.hell[i] = z.weg[i] ? 0 : (I * I * R) / ((nenn * nenn) / R);
      e.an[i] = e.hell[i]! >= HELL_AN;
    } else if (t.art === "led") {
      e.an[i] = idx >= 0 && !!l.an[idx] && I >= 1e-3;
      e.hell[i] = e.an[i] ? 1 : 0;
      e.ueber[i] = I > LED_MAX;
    }
  });
  return e;
}

/** Namen der Ausgabegeräte, die in Betrieb sind */
export const leuchtende = (m: Modell, e: Ergebnis): string[] => m.teile.flatMap((t, i) => (t.gesetzt && istAusgabe(t.art) && e.an[i] ? [t.name ?? `#${i}`] : []));

// ---------------------------------------------------------------------------
// Reihe und Parallel (nur Topologie)

/** zwei Klemmen-Anschlüsse am selben Netz zählen nur, wenn das Teil kein Leitungsknoten ist */
function anNetz(m: Modell, nz: ReturnType<typeof netze>, wurzel: number): [number, number][] {
  const r: [number, number][] = [];
  m.teile.forEach((t, i) => {
    if (!t.gesetzt || t.art === "knoten") return;
    for (let k = 0; k < klemmenZahl(t.art); k++) if (nz.term(i, k) === wurzel) r.push([i, k]);
  });
  return r;
}

/** a und b liegen parallel: dieselben zwei Netze an den Klemmen */
export function liegenParallel(m: Modell, a: number, b: number): boolean {
  const ta = m.teile[a], tb = m.teile[b];
  if (!ta?.gesetzt || !tb?.gesetzt || a === b || klemmenZahl(ta.art) !== 2 || klemmenZahl(tb.art) !== 2) return false;
  const nz = netze(m);
  const a0 = nz.term(a, 0), a1 = nz.term(a, 1), b0 = nz.term(b, 0), b1 = nz.term(b, 1);
  return a0 !== a1 && ((a0 === b0 && a1 === b1) || (a0 === b1 && a1 === b0));
}

/** a und b liegen in Reihe: Der Strom durch a muss durch b fließen (Kette von Teilen, an deren gemeinsamen Netzen nichts weiter hängt) */
export function liegenInReihe(m: Modell, a: number, b: number): boolean {
  const ta = m.teile[a], tb = m.teile[b];
  if (!ta?.gesetzt || !tb?.gesetzt || a === b || klemmenZahl(ta.art) !== 2 || klemmenZahl(tb.art) !== 2) return false;
  const nz = netze(m);
  const besucht = new Set<number>([a]);
  const geh = (teil: number, klemme: number): boolean => {
    // ein idealer Spannungsmesser am Knoten zweigt keinen Strom ab: A in Reihe mit R bleibt in Reihe, auch wenn V parallel zu R liegt
    const partner = anNetz(m, nz, nz.term(teil, klemme)).filter(([i, k]) => !(i === teil && k === klemme) && (i === b || m.teile[i]!.art !== "spannungsmesser"));
    if (partner.length !== 1) return false;
    const [p, kp] = partner[0]!;
    if (p === b) return true;
    if (besucht.has(p) || klemmenZahl(m.teile[p]!.art) !== 2) return false;
    besucht.add(p);
    return geh(p, 1 - kp);
  };
  return geh(a, 0) || geh(a, 1);
}

const relation = (m: Modell, a: number, b: number): "reihe" | "parallel" | "sonst" => (liegenParallel(m, a, b) ? "parallel" : liegenInReihe(m, a, b) ? "reihe" : "sonst");

// ---------------------------------------------------------------------------
// Texte

const ARTNAME: Record<SchaltArt, string> = {
  quelle: "die Batterie", lampe: "die Lampe", schalter: "der Schalter", wechsler: "der Wechselschalter", widerstand: "der Widerstand", motor: "der Motor",
  diode: "die Diode", led: "die LED", strommesser: "der Strommesser", spannungsmesser: "der Spannungsmesser", knoten: "der Leitungsknoten",
};
const ARTNAME_AKK: Record<SchaltArt, string> = { ...ARTNAME, schalter: "den Schalter", wechsler: "den Wechselschalter", widerstand: "den Widerstand", motor: "den Motor", strommesser: "den Strommesser", spannungsmesser: "den Spannungsmesser", knoten: "den Leitungsknoten" };
/** Art ohne Artikel (Anzeige in der Leiste, Bildschirmleser) */
export const ARTWORT: Record<SchaltArt, string> = {
  quelle: "Batterie", lampe: "Lampe", schalter: "Schalter", wechsler: "Wechselschalter", widerstand: "Widerstand", motor: "Motor",
  diode: "Diode", led: "LED", strommesser: "Strommesser", spannungsmesser: "Spannungsmesser", knoten: "Leitungsknoten",
};
/** Name als gesetzte Formel: "L_1" gibt $L_{1}$ */
export const nameMath = (name: string) => `$${symbolLatex(name)}$`;
/** „die Lampe $L_1$“ bzw. nur „die Lampe“ */
const mitName = (t: SchaltTeil, akk = false) => `${(akk ? ARTNAME_AKK : ARTNAME)[t.art]}${t.name ? ` ${nameMath(t.name)}` : ""}`;
const kurzName = (t: SchaltTeil) => (t.name ? nameMath(t.name) : ARTNAME[t.art]);
/** Denkanstoß statt Ursache: nennt nie, wo der Stromkreis unterbrochen oder geschlossen ist (die Ursache zeigt erst der Lösungsweg) */
const KURZ_FRAGE = "Wo müsste er stattdessen hindurch?";
const kurzWeg = (text?: string) => `${text ? `Wenn ${text}, hat der` : "Der"} Strom ${text ? "" : "hat "}einen Weg ganz ohne Gerät zurück zur Batterie.`;
const verb = (art: SchaltArt) => (art === "motor" ? "läuft" : "leuchtet");
/** Grundform nach „soll“: „soll leuchten“, „soll laufen“ */
const verbInf = (art: SchaltArt) => (art === "motor" ? "laufen" : "leuchten");
const verbNicht = (art: SchaltArt) => (art === "motor" ? "läuft nicht" : "bleibt dunkel");

const gross = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const liste = (teile: string[]) => (teile.length <= 1 ? teile.join("") : `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}`);

/** „S_1 geschlossen, S_2 offen“ aus dem Zustand der Schalter und Lampen */
export function zustandText(m: Modell, z: Zustand): string {
  const t: string[] = [];
  m.teile.forEach((p, i) => {
    if (!p.gesetzt) return;
    if (p.art === "schalter") t.push(`${kurzName(p)} ${z.zu[i] ? "geschlossen" : "offen"}`);
    else if (p.art === "wechsler") t.push(`${kurzName(p)} ${z.zu[i] ? "unten" : "oben"}`);
    else if ((p.art === "lampe" || p.art === "motor") && z.weg[i]) t.push(`${kurzName(p)} ${p.art === "motor" ? "ausgebaut" : "herausgedreht"}`);
  });
  return t.length ? liste(t) : "";
}

/** Beschreibung eines Szenarios für die Rückmeldung: der Zustand aller Schalter des Modells */
function szenarioText(m: Modell, sz: SchaltSzenario): string {
  return sz.text ?? zustandText(m, szenarioZustand(m, sz));
}

// ---------------------------------------------------------------------------
// Warum bleibt eine Lampe dunkel?

/** Grund, warum das Ausgabegerät i im Zustand z nicht in Betrieb ist (ein Satz, auch für Lampen, die man „reparieren“ kann) */
export const warumAus = (m: Modell, z: Zustand, i: number): string => gross(warumAusRoh(m, z, i));
function warumAusRoh(m: Modell, z: Zustand, i: number): string {
  const t = m.teile[i]!;
  if (z.weg[i]) return `${mitName(t)} ist ${t.art === "motor" ? "ausgebaut" : "herausgedreht"}.`;
  const e = berechne(m, z);
  if (e.kurz) return "Die Batterie ist kurzgeschlossen, es fließt kein Strom durch die Verbraucher.";
  if ((t.art === "led" || t.art === "diode") && e.spannung[i]! < -0.1) {
    return `${mitName(t)} liegt in Sperrrichtung. Strom fließt nur von der Anode (Pluspol) zur Kathode, die Diode muss andersherum eingebaut werden.`;
  }
  // überbrückt: beide Klemmen hängen über Leitungen und Teile ohne Widerstand zusammen
  const nz = netze(m, z);
  if (t.art !== "quelle" && nz.term(i, 0) === nz.term(i, 1)) {
    return `${mitName(t)} wird überbrückt: Der Strom nimmt den Weg ohne Widerstand an ihr vorbei.`;
  }
  // eine einzige Änderung, die den Stromkreis schließt
  for (let j = 0; j < m.teile.length; j++) {
    const p = m.teile[j]!;
    if (!p.gesetzt || j === i) continue;
    let z2: Zustand | null = null;
    if (p.art === "schalter" && !z.zu[j]) z2 = { zu: z.zu.map((v, k) => (k === j ? true : v)), weg: z.weg };
    else if (p.art === "wechsler") z2 = { zu: z.zu.map((v, k) => (k === j ? !v : v)), weg: z.weg };
    else if ((p.art === "lampe" || p.art === "motor") && z.weg[j]) z2 = { zu: z.zu, weg: z.weg.map((v, k) => (k === j ? false : v)) };
    if (!z2) continue;
    if (berechne(m, z2).an[i]) {
      if (p.art === "schalter") return `Der Stromkreis ist am Schalter ${kurzName(p)} unterbrochen.`;
      if (p.art === "wechsler") return `Der Wechselschalter ${kurzName(p)} steht so, dass der Stromkreis unterbrochen ist.`;
      return `${mitName(p)} ist ${p.art === "motor" ? "ausgebaut" : "herausgedreht"} und unterbricht den Stromkreis.`;
    }
  }
  return "Der Stromkreis ist nicht geschlossen: Der Strom kann nicht von Plus durch das Gerät zurück nach Minus fließen.";
}

/** Grund, warum das Gerät i im Zustand z in Betrieb ist */
export function warumAn(m: Modell, z: Zustand, i: number): string {
  return gross(warumAnRoh(m, z, i));
}
function warumAnRoh(m: Modell, z: Zustand, i: number): string {
  const t = m.teile[i]!;
  const e = berechne(m, z);
  const reihe = m.teile.some((p, j) => j !== i && p.gesetzt && p.art === t.art && e.an[j] && e.hell[j]! > 0 && liegenInReihe(m, i, j));
  return `Der Stromkreis ist über ${mitName(t, true)} geschlossen, der Strom fließt durch.${reihe && t.art === "lampe" ? " Zwei Lampen in Reihe leuchten schwächer als eine allein." : ""}`;
}

// ---------------------------------------------------------------------------
// Prüfung

/** Zustände, in denen ein Kurzschluss geprüft wird: alles geschlossen (Wechsler beide Stellungen) und die Szenarien */
function kurzZustaende(m: Modell, szen: readonly SchaltSzenario[]): { z: Zustand; text: string }[] {
  const alle: { z: Zustand; text: string }[] = [];
  const zu = m.teile.map((t) => t.art === "schalter");
  const ws = m.teile.map((t, i) => (t.art === "wechsler" ? i : -1)).filter((i) => i >= 0);
  for (let mask = 0; mask < (1 << ws.length); mask++) {
    const z = { zu: zu.map((v, i) => { const w = ws.indexOf(i); return w >= 0 ? !!(mask & (1 << w)) : v; }), weg: m.teile.map(() => false) };
    alle.push({ z, text: zustandText(m, z) });
  }
  for (const sz of szen) { const z = szenarioZustand(m, sz); alle.push({ z, text: szenarioText(m, sz) }); }
  return alle;
}

function pruefeMessgeraete(m: Modell): GapVerdict | null {
  for (let i = 0; i < m.teile.length; i++) {
    const t = m.teile[i]!;
    if (!t.gesetzt || (t.art !== "strommesser" && t.art !== "spannungsmesser")) continue;
    const andere = m.teile.map((p, j) => ({ p, j })).filter(({ p, j }) => j !== i && p.gesetzt && (p.art === "lampe" || p.art === "widerstand" || p.art === "motor" || p.art === "led" || p.art === "diode" || p.art === "quelle"));
    if (t.art === "strommesser") {
      const par = andere.find(({ j, p }) => p.art !== "quelle" && liegenParallel(m, i, j));
      if (par) return { status: "error", message: `${mitName(t)} liegt parallel zu ${mitName(par.p, true)}. Ein Strommesser wird in Reihe geschaltet, der Strom soll durch ihn hindurch fließen. Parallel ist er eine Abkürzung ohne Widerstand (Kurzschluss für das Gerät).`, code: "schalt.strommesser-parallel", tag: "Strommesser parallel" };
    } else {
      const reihe = andere.find(({ j, p }) => p.art !== "quelle" && liegenInReihe(m, i, j));
      if (reihe && !andere.some(({ j }) => liegenParallel(m, i, j))) return { status: "error", message: `${mitName(t)} liegt in Reihe mit ${mitName(reihe.p, true)}. Ein Spannungsmesser wird parallel geschaltet: Seine zwei Anschlüsse kommen an die zwei Seiten des Geräts, dessen Spannung du messen willst.`, code: "schalt.spannungsmesser-reihe", tag: "Spannungsmesser in Reihe" };
    }
  }
  return null;
}

/** Wechselschaltung: Jedes Umlegen eines der zwei Wechselschalter muss die Lampe umschalten */
function pruefeWechsel(m: Modell, s: Extract<NonNullable<SchaltGap["struktur"]>[number], { art: "wechsel" }>): GapVerdict | null {
  const a = m.teile.findIndex((t) => t.name === s.a), b = m.teile.findIndex((t) => t.name === s.b), l = m.teile.findIndex((t) => t.name === s.lampe);
  if (a < 0 || b < 0 || l < 0) return null;
  const an = (sa: boolean, sb: boolean) => berechne(m, { zu: m.teile.map((_, i) => (i === a ? sa : i === b ? sb : false)), weg: m.teile.map(() => false) }).an[l]!;
  for (const [sa, sb] of [[false, false], [false, true], [true, false], [true, true]] as const) {
    const jetzt = an(sa, sb);
    for (const [wa, wb, wer] of [[!sa, sb, s.a], [sa, !sb, s.b]] as const) {
      if (an(wa, wb) === jetzt) {
        return {
          status: "error",
          message: `Bei einer Wechselschaltung schaltet jeder der zwei Schalter die Lampe um: Wenn du nur ${nameMath(wer)} umlegst, geht ${kurzName(m.teile[l]!)} an oder aus. Bei dir bleibt sie in diesem Fall gleich${jetzt ? " hell" : " dunkel"}. Prüfe, wie die zwei Wechselschalter verbunden sind: Die zwei Klemmen an der Seite des einen Schalters gehen zu den zwei Klemmen des anderen, die Mitte des ersten zur Batterie, die Mitte des zweiten zur Lampe.`,
          code: "schalt.wechsel", tag: "keine Wechselschaltung",
        };
      }
    }
  }
  return null;
}

function pruefeStruktur(m: Modell, gap: SchaltGap): GapVerdict | null {
  for (const s of gap.struktur ?? []) {
    if (s.art === "wechsel") { const v = pruefeWechsel(m, s); if (v) return v; continue; }
    const a = m.teile.findIndex((t) => t.name === s.a), b = m.teile.findIndex((t) => t.name === s.b);
    if (a < 0 || b < 0) continue;
    const ist = relation(m, a, b);
    if (ist === s.art) continue;
    const ta = m.teile[a]!, tb = m.teile[b]!;
    const strom = ta.art === "strommesser" ? ta : tb.art === "strommesser" ? tb : null;
    const spann = ta.art === "spannungsmesser" ? ta : tb.art === "spannungsmesser" ? tb : null;
    const was = s.art === "reihe" ? "in Reihe" : "parallel";
    // parallel verlangt, aber ein Schalter sitzt im Zweig eines der Geräte: Mit geschlossenen Schaltern lägen sie parallel.
    // Dann ist nicht die Lage der Geräte falsch, sondern die des Schalters.
    if (s.art === "parallel" && ta.art !== "schalter" && tb.art !== "schalter" && m.teile.some((t) => t.gesetzt && t.art === "schalter")) {
      const nz = netze(m, { zu: m.teile.map((t) => t.art === "schalter"), weg: m.teile.map(() => false) });
      const a0 = nz.term(a, 0), a1 = nz.term(a, 1), b0 = nz.term(b, 0), b1 = nz.term(b, 1);
      if (a0 !== a1 && ((a0 === b0 && a1 === b1) || (a0 === b1 && a1 === b0))) {
        return { status: "error", message: `${kurzName(ta)} und ${kurzName(tb)} hängen schon nebeneinander, aber ein Schalter sitzt im Weg nur eines Geräts. Liegt der Schalter im gemeinsamen Teil, bevor sich der Strom aufteilt?`, code: "schalt.parallel", tag: "Schalter im Zweig" };
      }
    }
    const istText = ist === "reihe" ? "in Reihe" : ist === "parallel" ? "parallel" : "weder in Reihe noch parallel";
    if (strom && s.art === "reihe") {
      const ziel = strom === ta ? tb : ta;
      return { status: "error", message: `${mitName(strom)} soll den Strom durch ${mitName(ziel, true)} messen. Dazu muss er mit ${kurzName(ziel)} in Reihe liegen, bei dir liegt er ${istText}.`, code: "schalt.strommesser", tag: "Strommesser falsch" };
    }
    if (spann && s.art === "parallel") {
      const ziel = spann === ta ? tb : ta;
      return { status: "error", message: `${mitName(spann)} soll die Spannung an ${mitName(ziel, true)} messen. Dazu muss er parallel zu ${kurzName(ziel)} liegen, bei dir liegt er ${istText}.`, code: "schalt.spannungsmesser", tag: "Spannungsmesser falsch" };
    }
    return {
      status: "error",
      message: `${kurzName(ta)} und ${kurzName(tb)} sollen ${was} liegen. Bei dir liegen sie ${istText}.${s.art === "reihe" ? " In einer Reihenschaltung fließt der Strom nacheinander durch beide Geräte." : " In einer Parallelschaltung hat jedes Gerät seinen eigenen Weg zur Batterie."}`,
      code: s.art === "reihe" ? "schalt.reihe" : "schalt.parallel", tag: s.art === "reihe" ? "nicht in Reihe" : "nicht parallel",
    };
  }
  return null;
}

function pruefeSzenarien(m: Modell, gap: SchaltGap): GapVerdict | null {
  for (const sz of gap.szenarien ?? []) {
    const z = szenarioZustand(m, sz);
    const e = berechne(m, z);
    const an = new Set(leuchtende(m, e));
    const wann = szenarioText(m, sz);
    const wenn = wann ? `Wenn ${wann}, ` : "In deiner Schaltung ";
    for (const name of sz.leuchtet) {
      const i = m.teile.findIndex((t) => t.name === name);
      if (i < 0) continue;
      const t = m.teile[i]!;
      if (!t.gesetzt) continue;
      if (an.has(name)) {
        if (t.art === "led" && e.ueber[i]) return { status: "error", message: `${wenn}bekommt ${mitName(t)} zu viel Strom (${deZahl(Number((e.strom[i]! * 1000).toFixed(0)))} mA) und würde kaputtgehen. Schalte einen Widerstand in Reihe zur LED.`, code: "schalt.led-zuviel", tag: "LED ohne Vorwiderstand" };
        continue;
      }
      return { status: "error", message: `${wenn}soll ${mitName(t)} ${verbInf(t.art)}, aber sie ${verbNicht(t.art)}. Verfolge den Weg des Stroms durch ${kurzName(t)}: Ist er geschlossen?`, code: "schalt.verhalten", tag: "Verhalten" };
    }
    for (const name of an) {
      if (sz.leuchtet.includes(name)) continue;
      const i = m.teile.findIndex((t) => t.name === name);
      const t = m.teile[i]!;
      return { status: "error", message: `${wenn}soll ${mitName(t)} nicht ${verbInf(t.art)}, aber sie ${verb(t.art)}. Verfolge den Weg des Stroms durch ${kurzName(t)}: Welches Bauteil entscheidet, ob er ihn bekommt?`, code: "schalt.verhalten-zuviel", tag: "Verhalten" };
    }
  }
  return null;
}

function pruefeBauen(gap: SchaltGap, input: SchaltInput): GapVerdict {
  const leiste = gap.leiste ?? [];
  const m = gesamtnetz(gap, input);
  if (!input.teile.some(Boolean) && input.drahte.length === 0) return { status: "empty" };
  const fehlt = leiste.map((t, j) => ({ t, j })).filter(({ t, j }) => !input.teile[j] && !t.optional && t.art !== "knoten");
  if (fehlt.length) {
    return { status: "remark", message: `Es fehlen noch Bauteile: ${liste(fehlt.map(({ t }) => (t.name ? `${ARTWORT[t.art]} ${nameMath(t.name)}` : ARTWORT[t.art])))}. Tippe in der Leiste auf ein Bauteil und dann auf einen Punkt im Raster.`, code: "schalt.fehlt", tag: "Bauteil fehlt" };
  }
  // Klemmen ohne Leitung
  for (let i = 0; i < m.teile.length; i++) {
    const t = m.teile[i]!;
    if (!t.gesetzt || t.art === "knoten") continue;
    for (let k = 0; k < klemmenZahl(t.art); k++) {
      const draht = m.drahte.some((d) => (d[0] === i && d[1] === k) || (d[2] === i && d[3] === k));
      if (!draht) return { status: "remark", message: `${mitName(t)} ist an einer Klemme noch nicht verbunden. Tippe auf die Klemme und dann auf die Klemme, zu der die Leitung führen soll.`, code: "schalt.offen", tag: "Klemme offen" };
    }
  }
  if (!m.teile.some((t) => t.gesetzt && t.art === "quelle")) return { status: "remark", message: "Ohne Batterie fließt kein Strom. Setze die Batterie in die Schaltung.", code: "schalt.ohne-quelle", tag: "Batterie fehlt" };
  // Kurzschluss
  for (const { z, text } of kurzZustaende(m, gap.szenarien ?? [])) {
    if (berechne(m, z).kurz) {
      return { status: "error", message: `${kurzWeg(text)} ${KURZ_FRAGE}`, code: "schalt.kurzschluss", tag: "Kurzschluss" };
    }
  }
  return pruefeMessgeraete(m) ?? pruefeStruktur(m, gap) ?? pruefeSzenarien(m, gap) ?? { status: "ok" };
}

/** Lampen (Ausgabegeräte), die im Anfangszustand des festen Aufbaus leuchten, als Indizes */
function leuchtIndizes(m: Modell, z: Zustand): number[] {
  const e = berechne(m, z);
  return m.teile.flatMap((t, i) => (t.gesetzt && istAusgabe(t.art) && e.an[i] ? [i] : []));
}

function pruefeLesen(gap: SchaltGap, input: SchaltInput): GapVerdict {
  if (!input.wahl.length) return { status: "empty" };
  const m = gesamtnetz(gap);
  const z = anfangsZustand(m);
  const e = berechne(m, z);
  const soll = leuchtIndizes(m, z);
  const ist = input.wahl.filter((i) => i >= 0);
  if (soll.length === ist.length && soll.every((i) => ist.includes(i))) return { status: "ok" };
  if (e.kurz) return { status: "error", message: `${kurzWeg()} ${KURZ_FRAGE}`, code: "schalt.kurzschluss", tag: "Kurzschluss" };
  const nurLampen = m.teile.every((t) => !t.gesetzt || (t.art !== "motor" && t.art !== "led"));
  const jedes = nurLampen ? "jeder Lampe, die" : "jedem Gerät, das";
  const zuViel = ist.find((i) => !soll.includes(i) && m.teile[i]);
  if (zuViel !== undefined) {
    return { status: "error", message: `Fahre den Weg des Stroms mit dem Finger nach. Kommt er bei ${jedes} du angetippt hast, zur Batterie zurück?`, code: "schalt.lesen-zuviel", tag: "Lampe leuchtet nicht" };
  }
  return { status: "error", message: `Fahre den Weg des Stroms mit dem Finger nach. Gibt es bei ${jedes} du nicht angetippt hast, wirklich eine Lücke?`, code: "schalt.lesen-zuwenig", tag: "Lampe leuchtet doch" };
}

export function stelleZustand(m: Modell, umgelegt: readonly number[]): Zustand {
  const z = anfangsZustand(m);
  for (const i of new Set(umgelegt)) {
    const t = m.teile[i];
    if (!t?.gesetzt) continue;
    if (istSchalter(t.art)) z.zu[i] = !z.zu[i];
    else if (t.art === "lampe") z.weg[i] = !z.weg[i];
  }
  return z;
}

/** darf das Kind dieses Teil beim Stellen umlegen? (nur: "lampen" = nur Lampen herausdrehen, "schalter" = nur Schalter umlegen) */
export const darfUmlegen = (gap: Pick<SchaltGap, "nur">, art: SchaltArt): boolean =>
  art === "lampe" ? gap.nur !== "schalter" : istSchalter(art) ? gap.nur !== "lampen" : false;

function pruefeStellen(gap: SchaltGap, input: SchaltInput): GapVerdict {
  if (!input.umgelegt.length) return { status: "empty" };
  const m = gesamtnetz(gap);
  if (input.umgelegt.some((i) => m.teile[i] && !darfUmlegen(gap, m.teile[i]!.art))) return { status: "remark", message: `Hier ${gap.nur === "lampen" ? "darfst du nur Lampen herausdrehen, keine Schalter umlegen" : "darfst du nur Schalter umlegen, keine Lampen herausdrehen"}.`, code: "schalt.nicht-erlaubt", tag: "nicht erlaubt" };
  const z = stelleZustand(m, input.umgelegt);
  const e = berechne(m, z);
  const soll = gap.soll ?? [];
  if (e.kurz) return { status: "error", message: `${kurzWeg()} ${KURZ_FRAGE}`, code: "schalt.kurzschluss", tag: "Kurzschluss" };
  const an = leuchtende(m, e);
  if (an.length === soll.length && an.every((n) => soll.includes(n))) return { status: "ok" };
  const zuwenig = soll.find((n) => !an.includes(n));
  if (zuwenig) {
    const i = m.teile.findIndex((t) => t.name === zuwenig);
    const t = m.teile[i]!;
    return { status: "error", message: `${mitName(t)} soll ${verbInf(t.art)}, aber sie ${verbNicht(t.art)}. Verfolge den Weg des Stroms von Plus durch ${kurzName(t)} nach Minus: Wo kommt er nicht weiter?`, code: "schalt.stellen-zuwenig", tag: "Lampe bleibt aus" };
  }
  const zuviel = an.find((n) => !soll.includes(n))!;
  const t = m.teile.find((p) => p.name === zuviel)!;
  return { status: "error", message: `${mitName(t)} ${verb(t.art)} noch, soll aber ${verbNicht(t.art) === "läuft nicht" ? "nicht laufen" : "dunkel bleiben"}. Auf welchem Weg fließt der Strom noch durch sie?`, code: "schalt.stellen-zuviel", tag: "Lampe leuchtet noch" };
}

export function checkSchaltGap(gap: SchaltGap, input: SchaltInput): GapVerdict {
  const v = gap.modus === "lesen" ? pruefeLesen(gap, input) : gap.modus === "stellen" ? pruefeStellen(gap, input) : pruefeBauen(gap, input);
  return "message" in v && v.message ? { ...v, message: gross(v.message) } : v;
}

// ---------------------------------------------------------------------------
// Leere Eingabe und Lösung

export function schaltLeer(gap: SchaltGap): SchaltInput {
  return { kind: "schaltplan", teile: (gap.leiste ?? []).map(() => null), drahte: [], wahl: [], umgelegt: [] };
}

/** kleinste Menge umzulegender Schalter und Lampen, bei der genau die Geräte in soll leuchten (Suche über alle Teilmengen); null = unlösbar */
export function stellenLoesung(gap: SchaltGap): number[] | null {
  const m = gesamtnetz(gap);
  const kand = m.teile.map((t, i) => (t.gesetzt && darfUmlegen(gap, t.art) ? i : -1)).filter((i) => i >= 0);
  if (kand.length > 14) return null;
  const soll = gap.soll ?? [];
  let beste: number[] | null = null;
  for (let mask = 0; mask < (1 << kand.length); mask++) {
    const sel = kand.filter((_, b) => mask & (1 << b));
    if (beste && sel.length >= beste.length) continue;
    const e = berechne(m, stelleZustand(m, sel));
    if (e.kurz) continue;
    const an = leuchtende(m, e);
    if (an.length === soll.length && an.every((n) => soll.includes(n))) beste = sel;
  }
  return beste;
}

export function schaltSolution(gap: SchaltGap): SchaltInput {
  const leer = schaltLeer(gap);
  if (gap.modus === "lesen") {
    const m = gesamtnetz(gap);
    const l = leuchtIndizes(m, anfangsZustand(m));
    return { ...leer, wahl: l.length ? l : [-1] };
  }
  if (gap.modus === "stellen") return { ...leer, umgelegt: stellenLoesung(gap) ?? [] };
  const l = gap.loesung;
  return { ...leer, teile: l ? l.teile.map((p) => (p ? { x: p.x, y: p.y, dreh: p.dreh ?? 0 } : null)) : leer.teile, drahte: l ? l.drahte.map((d) => [...d] as SchaltDraht) : [] };
}

// ---------------------------------------------------------------------------
// Variante „Werte“: gegebene und gesuchte Stromstärken und Spannungen

export type MessArt = "I" | "U";
/** Strom und Spannung jedes benannten Teils im Anfangszustand des Aufbaus */
export function aufbauMesswerte(aufbau: SchaltAufbau): Record<string, { I: number; U: number }> {
  const m = aufbauModell(aufbau);
  const e = berechne(m, anfangsZustand(m));
  const r: Record<string, { I: number; U: number }> = {};
  m.teile.forEach((t, i) => { if (t.name) r[t.name] = { I: Math.abs(e.strom[i]!), U: Math.abs(e.spannung[i]!) }; });
  return r;
}

const GROESSE_EINHEIT: Record<MessArt, string> = { I: "A", U: "V" };
const sigRund = (v: number) => Number(v.toPrecision(6));
/** Zahl für Anzeige und Rückmeldung, Komma statt Punkt */
const zahlText = (v: number) => deZahl(Number(v.toPrecision(4)));
/** Größenzeichen eines Teils: Strom/Spannung "I_1" aus L_1, "U_q" aus der Quelle */
export function messSymbol(art: MessArt, name: string): string {
  const { base, sub } = (() => { const u = name.indexOf("_"); return u >= 0 ? { base: name.slice(0, u), sub: name.slice(u + 1) } : { base: name, sub: "" }; })();
  return `${art}_${sub || (base === "B" ? "q" : base)}`;
}

export interface WerteAufgabe {
  aufbau: SchaltAufbau;
  /** je gesuchter Größe ein Größen-Feld mit Rückmeldung zur verletzten Regel */
  gaps: GroesseGap[];
}

/**
 * Aufbau für „Werte“: gegeben (Name, Art) werden mit Wert an die Teile geschrieben, gesucht mit „?“. Die Größen-Felder haben die Lösung aus dem Löser und
 * typische falsche Werte mit der verletzten Regel: Knotenregel (Ströme), Maschenregel (Spannungen), ohmsches Gesetz. markenAn = Teile, an denen die Marken stehen (Standard: das Teil selbst)
 */
export function werteAufgabe(aufbau: SchaltAufbau, gegeben: [string, MessArt][], gesucht: [string, MessArt][]): WerteAufgabe {
  const m = aufbauModell(aufbau);
  const w = aufbauMesswerte(aufbau);
  const marken: SchaltMarke[] = [];
  const idx = (name: string) => m.teile.findIndex((t) => t.name === name);
  const punkt = (art: MessArt, name: string, wert: string) => marken.push({ teil: idx(name), symbol: messSymbol(art, name), wert });
  for (const [n, a] of gegeben) punkt(a, n, `${zahlText(w[n]![a])} ${GROESSE_EINHEIT[a]}`);
  for (const [n, a] of gesucht) punkt(a, n, "?");
  const bekannt = (a: MessArt) => gegeben.filter(([, b]) => b === a).map(([n]) => ({ n, v: w[n]![a] }));
  const gaps: GroesseGap[] = gesucht.map(([n, a]) => {
    const richtig = w[n]![a];
    const fehler: NonNullable<GroesseGap["fehler"]> = [];
    const seen = new Set<number>([sigRund(richtig)]);
    const nimm = (value: number, message: string, tag: string) => {
      const v = sigRund(value);
      if (!(v > 0) || seen.has(v) || [...seen].some((s) => Math.abs(s - v) <= 0.012 * Math.abs(s))) return;
      seen.add(v);
      fehler.push({ value: v, message, tag });
    };
    const bk = bekannt(a);
    if (a === "I") {
      for (const b of bk) nimm(b.v, `Das ist der Strom ${nameMath(messSymbol("I", b.n))}. An einer Verzweigung teilt sich der Strom auf (Knotenregel): Was in einen Knoten hineinfließt, fließt auch wieder heraus, die Teilströme ergeben zusammen den Gesamtstrom.`, "Knotenregel");
      if (bk.length > 1) nimm(bk.reduce((s, b) => s + b.v, 0), "Du hast alle Ströme addiert. Nach der Knotenregel addierst du nur Ströme, die an einem Knoten zusammenkommen oder sich dort aufteilen.", "Knotenregel");
      if (bk.length > 1) nimm(Math.abs(bk[0]!.v - bk[1]!.v), "Du hast die Ströme voneinander abgezogen. Prüfe mit der Knotenregel, welche Ströme in den Knoten hineinfließen und welche herausfließen.", "Knotenregel");
    } else {
      for (const b of bk) nimm(b.v, `Das ist die Spannung ${nameMath(messSymbol("U", b.n))}. In einer Masche ist die Summe der Teilspannungen so groß wie die Spannung der Batterie (Maschenregel). In einer Reihenschaltung teilt sich die Spannung auf, bei parallelen Geräten liegt an jedem dieselbe Spannung.`, "Maschenregel");
      if (bk.length > 1) nimm(bk.reduce((s, b) => s + b.v, 0), "Du hast alle Spannungen addiert. Nach der Maschenregel zählen nur die Spannungen, die in derselben Masche liegen.", "Maschenregel");
      if (bk.length > 1) nimm(Math.abs(bk[0]!.v - bk[1]!.v), "Du hast die Spannungen voneinander abgezogen. Prüfe mit der Maschenregel, welche Spannungen zusammen die Spannung der Batterie ergeben.", "Maschenregel");
    }
    // ohmsches Gesetz: Widerstand gegeben, Strom oder Spannung vergessen oder verwechselt
    const t = m.teile[idx(n)]!;
    if ((t.art === "lampe" || t.art === "widerstand" || t.art === "motor") && t.wert) {
      const R = t.wert;
      if (a === "I") nimm(w[n]!.U * R, "Du hast die Spannung mit dem Widerstand multipliziert. Nach dem ohmschen Gesetz ist $I = \\frac{U}{R}$.", "ohmsches Gesetz");
      if (a === "U") nimm(w[n]!.I / R, "Du hast den Strom durch den Widerstand geteilt. Nach dem ohmschen Gesetz ist $U = R \\cdot I$.", "ohmsches Gesetz");
    }
    return { gap: "groesse", answer: sigRund(richtig), unit: GROESSE_EINHEIT[a], unitMode: "any", relTolerance: 0.01, label: `${nameMath(messSymbol(a, n))} =`, fehler };
  });
  return { aufbau: { ...aufbau, marken: [...(aufbau.marken ?? []), ...marken] }, gaps };
}

// ---------------------------------------------------------------------------
// Text für Vorlesen, Dump und MCP

const ARTBESCHR = (t: SchaltTeil) => {
  const w = t.wert !== undefined ? ` (${zahlText(t.wert)} ${t.art === "quelle" ? "V" : "Ω"})` : "";
  const z = t.art === "schalter" ? (t.zu ? ", geschlossen" : ", offen") : t.art === "wechsler" ? `, Stellung ${t.stellung === 1 ? "unten" : "oben"}` : t.weg ? (t.art === "motor" ? ", ausgebaut" : ", herausgedreht") : "";
  return `${ARTWORT[t.art]}${t.name ? ` ${t.name.replace("_", "")}` : ""}${w}${z}`;
};

/** Textform des Aufbaus: Bauteile und Leitungen */
export function aufbauText(aufbau: SchaltAufbau, leiste?: readonly SchaltTeil[]): string {
  const alle: SchaltTeil[] = [...(aufbau.fest ?? []), ...(leiste ?? [])];
  const kn = (i: number, k: number) => `${alle[i]?.name?.replace("_", "") ?? ARTWORT[alle[i]?.art ?? "knoten"]}.${k + 1}`;
  const teile = (aufbau.fest ?? []).map(ARTBESCHR);
  const dr = (aufbau.drahte ?? []).map((d) => `${kn(d[0], d[1])} verbunden mit ${kn(d[2], d[3])}`);
  const marken = (aufbau.marken ?? []).map((mk) => `${mk.symbol.replace("_", "")} = ${mk.wert}`);
  return [teile.length ? `Bauteile: ${teile.join(", ")}` : "", dr.length ? `Leitungen: ${dr.join("; ")}` : "", marken.length ? `Messwerte: ${marken.join(", ")}` : ""].filter(Boolean).join(". ");
}

export const platzNachText = (p: SchaltPlatz) => `(${p.x}|${p.y})`;
