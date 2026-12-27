// Brettart „strasse“: Pfosten der Reihe nach antippen, eine Straße führt um jeden herum. An jedem Pfosten lenkt das Auto nach links oder nach rechts, wechselt
// das Lenkrad die Seite, liegt dazwischen ein Wendepunkt. Mit fahrt ist A der Start und B das Ziel, mit runde schließt sich die Straße.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface StrasseBrett { art: "strasse"; /** Orte im Feld 8 × 6, auch halbe Werte; Namen A, B, C … der Reihe nach */ pfosten: Zelle[]; runde?: true }
export interface StrasseStand { art: "strasse"; /** Nummern der Reihe nach; das Ziel B hängt sich von selbst an */ folge: number[] }
declare module "./typen" {
  interface BrettArten { strasse: StrasseBrett }
  interface StandArten { strasse: StrasseStand }
}

export const name = (nr: number): string => "ABCDEFGHIJ"[nr];
/** Abstand der Straßenmitte vom Pfosten */
export const BOGEN = 0.42;
type Ort = readonly number[];
const kreuz = (a: Ort, b: Ort, c: Ort) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
const schneiden = (a: Ort, b: Ort, c: Ort, d: Ort) => kreuz(a, b, c) * kreuz(a, b, d) < 0 && kreuz(c, d, a) * kreuz(c, d, b) < 0;

export const vollzaehlig = (b: StrasseBrett, s: StrasseStand): boolean => s.folge.length === b.pfosten.length - (b.runde ? 0 : 1);
/** Pfosten der Reihe nach, sobald alle dran waren mit dem Ziel */
export const strassenWeg = (b: StrasseBrett, s: StrasseStand): number[] => (!b.runde && vollzaehlig(b, s) ? [...s.folge, 1] : s.folge);
const zu = (b: StrasseBrett, s: StrasseStand) => !!b.runde && vollzaehlig(b, s);
/** je Pfosten des Wegs: 1 = links, −1 = rechts, 0 = Ende der Straße */
export function lenkung(b: StrasseBrett, s: StrasseStand): number[] {
  const w = strassenWeg(b, s), n = w.length, rund = zu(b, s);
  return w.map((p, i) => (rund || (i > 0 && i < n - 1) ? Math.sign(kreuz(b.pfosten[w[(i + n - 1) % n]], b.pfosten[p], b.pfosten[w[(i + 1) % n]])) : 0));
}
/** Stücke, vor denen das Lenkrad die Seite wechselt: Stück i liegt zwischen Pfosten i und i + 1 des Wegs */
export function wechselStuecke(b: StrasseBrett, s: StrasseStand): number[] {
  const e = lenkung(b, s), n = e.length;
  return e.flatMap((x, i) => { const y = i + 1 < n ? e[i + 1] : zu(b, s) ? e[0] : 0; return x && y && x !== y ? [i] : []; });
}
/** erstes Stück, das ein früheres kreuzt: [früheres, dieses]; null = keine Kreuzung */
export function kreuzung(b: StrasseBrett, s: StrasseStand): [number, number] | null {
  const w = strassenWeg(b, s), n = w.length, m = zu(b, s) ? n : n - 1, ort = (i: number) => b.pfosten[w[i % n]];
  for (let j = 2; j < m; j++) for (let i = 0; i < j - 1; i++) if (!(i === 0 && j === n - 1) && schneiden(ort(i), ort(i + 1), ort(j), ort(j + 1))) return [i, j];
  return null;
}
const namen = (w: readonly number[]) => w.map(name).join(" ");
const komma = (n: number) => String(n).replace(".", ",");

knobelArt("strasse", {
  leer: (b) => ({ art: "strasse", folge: b.runde ? [] : [0] }),
  istStand: (w) => Array.isArray(w.folge) && w.folge.length <= 10 && w.folge.every((n) => Number.isInteger(n) && n >= 0 && n < 10),
  passt: (b, s) => s.folge.length <= b.pfosten.length && new Set(s.folge).size === s.folge.length && s.folge.every((n) => n < b.pfosten.length && (b.runde || n !== 1)) && (!!b.runde || s.folge[0] === 0),
  fehlt: (b, s) => { const n = b.pfosten.length - strassenWeg(b, s).length - (b.runde || vollzaehlig(b, s) ? 0 : 1); return vollzaehlig(b, s) ? null : n === 1 ? "Es fehlt noch 1 Pfosten." : `Es fehlen noch ${n} Pfosten.`; },
  brettText: (b) => `Pfosten in einem Feld 8 mal 6: ${b.pfosten.map((p, i) => `${name(i)}(${p.map(komma).join(" | ")})`).join(", ")}. ${b.runde ? "Die Straße ist eine geschlossene Runde." : "Start ist A, Ziel ist B."}`,
  standText: (b, s) => namen(strassenWeg(b, s)) || "leer",
  nachbarn: (b, l) => l.folge.flatMap((_, i) => l.folge.flatMap((__, j) => (j > i && (b.runde || i > 0) ? [{ ...l, folge: l.folge.map((p, k) => (k === i ? l.folge[j] : k === j ? l.folge[i] : p)) }] : []))),
  // Nachbarschaften, bei einer Runde ohne Richtung
  teile: (s) => s.folge.slice(1).map((p, i) => [s.folge[i], p].sort().join("-")),
});

/** Die Straße kreuzt sich nicht; stellen = die beiden Stücke */
knobelRegel("strasse.kreuzung", (v: Versuch) => {
  const b = v.brett as Brett as StrasseBrett, s = v.stand as StrasseStand, k = kreuzung(b, s), w = strassenWeg(b, s);
  return k && { text: `Zwischen ${name(w[k[1]])} und ${name(w[(k[1] + 1) % w.length])} kreuzt sich die Straße selbst.`, stellen: k.map((i) => [i]) };
});
/** Das Auto lenkt überall nach links */
knobelRegel("strasse.links", (v: Versuch) => {
  const b = v.brett as Brett as StrasseBrett, s = v.stand as StrasseStand, i = lenkung(b, s).indexOf(-1);
  return i < 0 ? null : `Bei ${name(strassenWeg(b, s)[i])} muss das Auto nach rechts lenken. Es kann nur nach links.`;
});
/** Das Lenkrad wechselt genau soll-mal die Seite (Runde: ringsum) */
knobelRegel("strasse.wechsel", (v: Versuch, { soll }) => {
  const b = v.brett as Brett as StrasseBrett, n = wechselStuecke(b, v.stand as StrasseStand).length;
  if (n === soll) return null;
  if (b.runde) return n ? `Das Lenkrad wechselt in einer Runde ${n}-mal die Seite, gesucht ist zweimal.` : "Das Auto lenkt immer zur selben Seite. Gesucht sind zwei Wechsel.";
  return n ? `Das Lenkrad wechselt ${n}-mal die Seite, gesucht ist genau einmal.` : "Das Auto lenkt immer zur selben Seite. Gesucht ist genau ein Wechsel.";
});

// ---- Verlauf der Straße: gerade Stücke, die einen Kreis um jeden Pfosten berühren, dazwischen Bögen ----
export interface Stueck { /** 0 = gerade, 1 = Linksbogen, −1 = Rechtsbogen */ e: number; von: [number, number]; bis: [number, number]; lang: number; mitte?: Ort; w0: number; w1: number }
export function verlauf(b: StrasseBrett, s: StrasseStand): Stueck[] {
  const w = strassenWeg(b, s), e = lenkung(b, s), n = w.length, rund = zu(b, s), m = rund ? n : n - 1;
  const gerade = Array.from({ length: Math.max(0, m) }, (_, i): Stueck => {
    const j = (i + 1) % n, p = b.pfosten[w[i]], q = b.pfosten[w[j]], rp = e[i] * BOGEN, rq = e[j] * BOGEN, d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const r = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.asin((rq - rp) / d), nx = -Math.sin(r), ny = Math.cos(r), von: [number, number] = [p[0] - rp * nx, p[1] - rp * ny], bis: [number, number] = [q[0] - rq * nx, q[1] - rq * ny];
    return { e: 0, von, bis, lang: Math.hypot(bis[0] - von[0], bis[1] - von[1]), w0: r, w1: r };
  });
  return gerade.flatMap((g, i) => {
    const j = (i + 1) % n, nach = gerade[rund ? (i + 1) % m : i + 1];
    if (!e[j] || !nach) return [g];
    const um = (((e[j] * (nach.w0 - g.w0)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return [g, { e: e[j], von: g.bis, bis: nach.von, lang: um * BOGEN, mitte: b.pfosten[w[j]], w0: g.w0, w1: g.w0 + e[j] * um }];
  });
}
/** Ort und Richtung nach der Strecke l */
export function amWeg(stuecke: readonly Stueck[], l: number): { x: number; y: number; w: number; e: number } {
  for (const [i, s] of stuecke.entries()) {
    if (l > s.lang && i < stuecke.length - 1) { l -= s.lang; continue; }
    const u = s.lang ? Math.max(0, Math.min(1, l / s.lang)) : 1, w = s.w0 + (s.w1 - s.w0) * u;
    if (!s.mitte) return { x: s.von[0] + (s.bis[0] - s.von[0]) * u, y: s.von[1] + (s.bis[1] - s.von[1]) * u, w, e: 0 };
    return { x: s.mitte[0] + s.e * BOGEN * Math.sin(w), y: s.mitte[1] - s.e * BOGEN * Math.cos(w), w, e: s.e };
  }
  return { x: 0, y: 0, w: 0, e: 0 };
}
