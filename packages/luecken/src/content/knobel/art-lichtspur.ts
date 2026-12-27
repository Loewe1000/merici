// Brettart „lichtspur“: Laser A steht bei (0 | 0), Laser B bei (L | 0). Ihre Steigungen sind Terme mit a, aus Karten gelegt. a läuft durch alle Zahlen, beide
// Strahlen drehen sich, und ihr Schnittpunkt soll durch alle Edelsteine laufen. Geprüft wird je Edelstein: Gibt es ein a, bei dem beide Strahlen durch ihn gehen?
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { istPlaetze, leerePlaetze, plaetzeFrei, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";

export interface LichtspurBrett {
  art: "lichtspur";
  /** Stelle von Laser B auf der x-Achse */
  l: number;
  steine: (readonly [x: number, y: number])[];
  /** „a“, „−2a“, „a/2“, „4/a“, „a − 2“, „2 − a“, „−1/2“ */
  karten: string[];
  /** so werden die zwei Karten von Laser B verknüpft; fehlt = auch B bekommt nur eine */
  b?: "+" | "·";
}
/** Platz 0 = Steigung A, danach Steigung B */
export interface LichtspurStand { art: "lichtspur"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { lichtspur: LichtspurBrett }
  interface StandArten { lichtspur: LichtspurStand }
}

/** Term als { Hochzahl von a: Faktor } */
export type Term = Readonly<Record<number, number>>;
const gelesen = new Map<string, Term>();
export function termVon(karte: string): Term {
  const da = gelesen.get(karte);
  if (da) return da;
  const t = karte.replace(/−/g, "-").replace(/ /g, ""), wert = (s: string) => { const [z, n] = s.split("/").map(Number); return z / (n || 1); };
  let term: Term;
  if (/^a[+-]\d$/.test(t)) term = { 1: 1, 0: Number(t.slice(1)) };
  else if (/^\d-a$/.test(t)) term = { 1: -1, 0: Number(t[0]) };
  else if (t.endsWith("/a")) term = { [-1]: Number(t.slice(0, -2)) };
  else if (t.includes("a")) term = { 1: wert(t.replace(/^(-?)a/, "$11a").replace("a", "")) };
  else term = { 0: wert(t) };
  gelesen.set(karte, term);
  return term;
}
const putzen = (t: Record<number, number>): Term => Object.fromEntries(Object.entries(t).filter(([, c]) => Math.abs(c) > 1e-12));
export function verknuepft(p: Term, q: Term, wie: "+" | "·"): Term {
  const r: Record<number, number> = wie === "+" ? { ...p } : {};
  for (const [f, d] of Object.entries(q)) if (wie === "+") r[+f] = (r[+f] ?? 0) + d; else for (const [e, c] of Object.entries(p)) r[+e + +f] = (r[+e + +f] ?? 0) + c * d;
  return putzen(r);
}
export const wertBei = (t: Term, a: number): number => Object.entries(t).reduce((s, [e, c]) => s + c * a ** +e, 0);
export const istFest = (t: Term): boolean => Object.keys(t).every((e) => e === "0");
/** Steigungen von A und B; null = noch nicht alle Karten da */
export function steigungen(b: LichtspurBrett, plaetze: readonly (number | null)[]): [Term | null, Term | null] {
  const [m, n, o] = plaetze.map((k) => (k === null ? null : termVon(b.karten[k])));
  return [m, !b.b ? n : n && o ? verknuepft(n, o, b.b) : null];
}
/** alle a mit t(a) = v; „alle“ = immer */
function loesen(t: Term, v: number): number[] | "alle" {
  const rest = putzen({ ...t, 0: (t[0] ?? 0) - v }), hoch = Object.keys(rest).map(Number).sort((x, y) => x - y);
  if (!hoch.length) return "alle";
  if (hoch.length === 1) return hoch[0] > 0 ? [0] : [];
  const f = (e: number) => rest[e] ?? 0;
  if (hoch.every((e) => Math.abs(e) <= 1)) {
    if (!f(1)) return [-f(-1) / f(0)];
    if (!f(-1)) return [-f(0) / f(1)];
    const d = f(0) ** 2 - 4 * f(1) * f(-1);
    return d < -1e-12 ? [] : [1, -1].map((s) => (-f(0) + s * Math.sqrt(Math.max(0, d))) / (2 * f(1)));
  }
  // a² oder 1/a² und eine Zahl
  const e = hoch.find((x) => x !== 0)!, q = (-f(0) / f(e)) ** (1 / Math.abs(e)), w = e > 0 ? q : 1 / q;
  return Number.isFinite(w) ? [w, -w] : [];
}
const undefiniertBei0 = (b: LichtspurBrett, plaetze: readonly (number | null)[]) => plaetze.some((k) => k !== null && termVon(b.karten[k])[-1] !== undefined);
/** zu jedem Edelstein ein a, bei dem beide Strahlen durch ihn gehen, sonst null */
export function treffer(b: LichtspurBrett, plaetze: readonly (number | null)[]): (number | null)[] {
  const [m, n] = steigungen(b, plaetze);
  if (!m || !n) return b.steine.map(() => null);
  const ohne0 = undefiniertBei0(b, plaetze), gleich = (p: number, q: number) => Math.abs(p - q) < 1e-9;
  return b.steine.map(([x, y]) => {
    const va = y / x, vb = y / (x - b.l), auf = loesen(m, va), hier = auf === "alle" ? loesen(n, vb) : auf;
    const a = hier === "alle" ? 1 : hier.find((w) => !(ohne0 && gleich(w, 0)) && gleich(wertBei(n, w), vb));
    return a ?? null;
  });
}
/** Schnittpunkt der Strahlen mit den Steigungen m und n; null = parallel */
export const schnitt = (l: number, m: number, n: number): [number, number] | null => (Math.abs(n - m) < 1e-9 ? null : [(n * l) / (n - m), (m * n * l) / (n - m)]);

export const karteTex = (karte: string): string => karte.replace(/−/g, "-").replace(/^(-?)(\w+)\/(\w+)$/, "$1\\frac{$2}{$3}");
export const steinTex = ([x, y]: readonly [number, number]): string => `(${[x, y].map((z) => formatNumber(z).replace("−", "-").replace(",", "{,}")).join(" \\mid ")})`;

knobelArt("lichtspur", {
  leer: (b) => ({ art: "lichtspur", plaetze: leerePlaetze(b.b ? 3 : 2) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, b.b ? 3 : 2, b.karten.length),
  fehlt: (_, s) => plaetzeFrei(s),
  brettText: (b) => `Laser A bei (0 | 0), Laser B bei (${b.l} | 0). Edelsteine ${b.steine.map((s) => `(${s.map(formatNumber).join(" | ")})`).join(", ")}. Karten ${b.karten.join("; ")}. Steigung B: ${b.b ? `zwei Karten mit ${b.b}` : "eine Karte"}.`,
  standText: (b, s) => { const [m, n, o] = s.plaetze.map((k) => (k === null ? "_" : b.karten[k])); return `Steigung A: ${m}; Steigung B: ${b.b ? `${n} ${b.b} ${o}` : n}`; },
  nachbarn: (b, l) => plaetzeNachbarn(l, b.karten.length),
  teile: plaetzeTeile,
  maengel: (b) => (new Set(b.karten).size === b.karten.length ? [] : ["Lichtspur: Eine Karte kommt doppelt vor."]),
});
knobelRegel("lichtspur.alle", (v: Versuch) => {
  const b = v.brett as LichtspurBrett, { plaetze } = v.stand as LichtspurStand, [m, n] = steigungen(b, plaetze);
  if (!m || !n) return "Es sind noch Plätze frei.";
  if (!Object.keys(verknuepft(m, Object.fromEntries(Object.entries(n).map(([e, c]) => [e, -c])), "+")).length) return "Beide Strahlen sind immer parallel. Es gibt keinen Schnittpunkt.";
  if (istFest(m) && istFest(n)) return "Beide Steigungen hängen nicht von $a$ ab. Der Schnittpunkt bewegt sich nicht.";
  const da = treffer(b, plaetze), k = da.filter((a) => a !== null).length;
  if (k === b.steine.length) return null;
  return !k ? "Der Schnittpunkt trifft keinen Edelstein." : `${k} von ${b.steine.length} Edelsteinen ${k === 1 ? "wird" : "werden"} getroffen. Es fehlt zum Beispiel $${steinTex(b.steine[da.indexOf(null)])}$.`;
});
