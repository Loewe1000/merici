// Brettart „rohesei“: Ein Ei liegt in einem Tal des Graphen von f, vier Knöpfe ändern a und b. Es soll in ein anderes Tal, ohne je zu rollen.
// Zwischen den Wendestellen steigt oder fällt f′ gleichmäßig. Das Ei sitzt auf einem steigenden Stück von f′ und bleibt liegen, solange f′ dort eine Nullstelle
// hat. So lässt sich genau sagen, wann es rollt, auch mitten in einem Zug.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { zahl } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** A, a = a größer, kleiner; B, b = b größer, kleiner */
export type EiKnopf = "a" | "A" | "b" | "B";
/** x⁴ + kubik · x³ + a · x² + b · x bzw. x⁶ − sechs · x⁴ + a · x² + b · x */
export interface EiTerm { kubik: number; sechs?: number }
export interface RoheseiBrett extends EiTerm {
  art: "rohesei"; start: [a: number, b: number]; /** Nummer des Tals von links */ tal: number; ziel: number;
  /** ein Zug ändert a bzw. b um */ schritt: [number, number]; aBereich: [number, number]; bBereich: [number, number]; /** höchstens so viele Züge */ zuege?: number;
}
export interface RoheseiStand { art: "rohesei"; zuege: string }
declare module "./typen" {
  interface BrettArten { rohesei: RoheseiBrett }
  interface StandArten { rohesei: RoheseiStand }
}
/** tal = −1: Es gibt nur ein Tal. */
export interface EiLage { a: number; b: number; tal: number }
export const KNOPF: Record<EiKnopf, [number, number]> = { a: [-1, 0], A: [1, 0], b: [0, -1], B: [0, 1] };
export const EI_KNOEPFE: readonly EiKnopf[] = ["a", "A", "b", "B"];
const MAX = 80;

export const fWert = (f: EiTerm, a: number, b: number, x: number): number => (f.sechs ? x ** 6 - f.sechs * x ** 4 : x ** 4 + f.kubik * x ** 3) + a * x * x + b * x;
export const fSteigung = (f: EiTerm, a: number, b: number, x: number): number => (f.sechs ? 6 * x ** 5 - 4 * f.sechs * x ** 3 : 4 * x ** 3 + 3 * f.kubik * x * x) + 2 * a * x + b;
/** Wendestellen von links; leer = f′ steigt überall, also nur ein Tal */
export function wendestellen(f: EiTerm, a: number): number[] {
  if (f.sechs) { const p = 12 * f.sechs, q = p * p - 240 * a; if (q <= 0) return []; const w = Math.sqrt(q), v = Math.sqrt((p + w) / 60), u = Math.sqrt(Math.max(0, p - w) / 60); return [-v, -u, u, v]; }
  const q = 36 * f.kubik * f.kubik - 96 * a;
  return q <= 0 ? [] : [(-6 * f.kubik - Math.sqrt(q)) / 24, (-6 * f.kubik + Math.sqrt(q)) / 24];
}
/** bei diesem a fallen Wendestellen zusammen, und zwar an den Stellen zwischen den Tälern */
const grenze = (f: EiTerm): { a: number; stellen: number[] } => (f.sechs ? { a: 0.6 * f.sechs ** 2, stellen: [-Math.sqrt(f.sechs / 5), Math.sqrt(f.sechs / 5)] } : { a: (3 * f.kubik * f.kubik) / 8, stellen: [-f.kubik / 4] });
/** steigende Stücke von f′: Tal i liegt zwischen diesen Stellen */
function stueck(w: readonly number[], tal: number): [number, number] { return tal < 0 || !w.length ? [-9, 9] : [tal === 0 ? -9 : w[2 * tal - 1], 2 * tal < w.length ? w[2 * tal] : 9]; }
const NULLNAH = 1e-9;
/** hat f im Tal i noch einen Tiefpunkt? */
export const hatTal = (f: EiTerm, a: number, b: number, tal: number): boolean => { const [l, r] = stueck(wendestellen(f, a), tal); return fSteigung(f, a, b, l) < -NULLNAH && fSteigung(f, a, b, r) > NULLNAH; };
/** Tiefpunkt im Tal; gibt es keinen, das Ende des Stücks, an dem das Ei losrollt */
export function tiefpunkt(f: EiTerm, a: number, b: number, tal: number): number {
  let [l, r] = stueck(wendestellen(f, a), tal);
  if (fSteigung(f, a, b, l) >= 0) return l;
  if (fSteigung(f, a, b, r) <= 0) return r;
  for (let i = 0; i < 44; i++) { const m = (l + r) / 2; if (fSteigung(f, a, b, m) < 0) l = m; else r = m; }
  return (l + r) / 2;
}
export const taeler = (f: EiTerm, a: number, b: number): number[] => { const n = wendestellen(f, a).length; return n ? Array.from({ length: n / 2 + 1 }, (_, i) => i).filter((i) => hatTal(f, a, b, i)) : [-1]; };

export interface EiZug { neu: EiLage; /** "rollt" = der Tiefpunkt verschwindet, "kante" = das Ei liegt auf einem Hochpunkt */ bruch: null | "rollt" | "kante" }
/** ein Zug: Das Ei folgt seinem Tiefpunkt. null = außerhalb des Bereichs */
export function eiZug(f: RoheseiBrett, von: EiLage, k: EiKnopf): EiZug | null {
  const a = von.a + KNOPF[k][0] * f.schritt[0], b = von.b + KNOPF[k][1] * f.schritt[1];
  if (a < f.aBereich[0] || a > f.aBereich[1] || b < f.bBereich[0] || b > f.bBereich[1]) return null;
  const g = grenze(f), geteilt = a < g.a;
  let { tal } = von;
  if (tal >= 0 && !geteilt) {
    // die Täler verschmelzen: Das Ei darf bis dahin nicht gerollt sein
    const s = g.stellen.map((x) => fSteigung(f, g.a, b, x));
    if ((tal > 0 && s[tal - 1] > NULLNAH) || (tal < s.length && s[tal] < -NULLNAH)) return { neu: { a, b, tal }, bruch: "rollt" };
    tal = -1;
  } else if (tal < 0 && geteilt) {
    // aus einem Tal werden mehrere: Es zählt, zwischen welchen Trennstellen das Ei liegt
    const s = g.stellen.map((x) => { const da = fSteigung(f, g.a, b, x); return Math.abs(da) > NULLNAH ? da : 2 * x * (a - g.a); });
    if (s.some((x) => Math.abs(x) <= NULLNAH)) return { neu: { a, b, tal: 0 }, bruch: "kante" };
    tal = s.filter((x) => x < 0).length;
  }
  return { neu: { a, b, tal }, bruch: tal < 0 || hatTal(f, a, b, tal) ? null : "rollt" };
}
export interface EiWeg { /** Start und die Lage nach jedem Zug */ lagen: EiLage[]; bruch: null | "rollt" | "kante" }
/** null = ein Zug ging gar nicht (über den Rand oder nach dem Bruch) */
export function eiWeg(f: RoheseiBrett, zuege: string): EiWeg | null {
  const lagen: EiLage[] = [{ a: f.start[0], b: f.start[1], tal: f.tal }];
  let bruch: EiWeg["bruch"] = null;
  for (const k of zuege) { const z: EiZug | null = bruch ? null : eiZug(f, lagen.at(-1)!, k as EiKnopf); if (!z) return null; lagen.push(z.neu); bruch = z.bruch; }
  return { lagen, bruch };
}
/** „linken“, „mittleren“, „rechten“ */
export const talName = (f: EiTerm, tal: number): string => (f.sechs ? ["linken", "mittleren", "rechten"] : ["linken", "rechten"])[tal];
/** „x⁴ − 2x³ + a · x² + b · x“ mit Zahlen für a und b, wenn angegeben */
export function eiTermText(f: EiTerm, a?: number, b?: number): string {
  const glied = (n: number, x: string) => (n === 0 ? "" : ` ${n < 0 ? "−" : "+"} ${Math.abs(n) === 1 ? "" : formatNumber(Math.abs(n))}${x}`), vorn = f.sechs ? `x⁶ − ${f.sechs}x⁴` : `x⁴${glied(f.kubik, "x³")}`;
  return vorn + (a === undefined || b === undefined ? " + a · x² + b · x" : glied(a, "x²") + glied(b, "x"));
}
const gleich = (name: string, x: number) => `$${name} = ${zahl(x).replace("−", "-")}$`;
const ab = (l: { a: number; b: number }) => `${gleich("a", l.a)} und ${gleich("b", l.b)}`;
export const bruchSatz = (l: EiLage, bruch: "rollt" | "kante"): string => (bruch === "kante" ? `Bei ${ab(l)} liegt das Ei auf einem Hochpunkt. Es rollt und zerbricht.` : `Bei ${ab(l)} verschwindet der Tiefpunkt unter dem Ei. Es rollt und zerbricht.`);

knobelArt("rohesei", {
  leer: () => ({ art: "rohesei", zuege: "" }),
  istStand: (w) => typeof w.zuege === "string" && w.zuege.length <= MAX && /^[aAbB]*$/.test(w.zuege),
  passt: (b, s) => s.zuege.length <= (b.zuege ?? MAX) && eiWeg(b, s.zuege) !== null,
  // ein zerbrochenes Ei steht schon im Bild: zurücknehmen, kein Fehlversuch
  fehlt: (b, s) => { const w = eiWeg(b, s.zuege); return w?.bruch ? "Das Ei ist zerbrochen. Nimm den letzten Zug zurück." : null; },
  brettText: (b) => `Graph von f(x) = ${eiTermText(b)} mit a = ${zahl(b.start[0])} und b = ${zahl(b.start[1])}. Das Ei liegt im ${talName(b, b.tal)} Tal, es soll ins ${talName(b, b.ziel).slice(0, -1)}. Ein Zug ändert a um ${b.schritt[0]} oder b um ${b.schritt[1]}, a von ${zahl(b.aBereich[0])} bis ${zahl(b.aBereich[1])}, b von ${zahl(b.bBereich[0])} bis ${zahl(b.bBereich[1])}.${b.zuege ? ` Höchstens ${b.zuege} Züge.` : ""}`,
  standText: (_, s) => zugText(s.zuege) || "leer",
  // früher aufhören
  nachbarn: (_, l) => Array.from({ length: Math.min(6, l.zuege.length - 1) }, (_, i) => ({ art: "rohesei" as const, zuege: l.zuege.slice(0, l.zuege.length - 1 - i) })),
  teile: (s) => [...s.zuege].map((k, i) => `${s.zuege.slice(0, i)}${k}`),
  maengel: (b) => (taeler(b, ...b.start).includes(b.tal) && taeler(b, ...b.start).includes(b.ziel) && b.tal !== b.ziel ? [] : ["Rohes Ei: Am Anfang fehlt ein Tal."]),
});
/** „4-mal a größer, 2-mal b kleiner“ */
export const zugGruppen = (zuege: string): string[] => (zuege.match(/(.)\1*/g) ?? []).map((g) => `${g.length}-mal ${g[0].toLowerCase()} ${g[0] < "a" ? "größer" : "kleiner"}`);
export const zugText = (zuege: string): string => zugGruppen(zuege).join(", ");

/** Das Ei liegt im richtigen Tal, a und b stehen wieder wie am Anfang */
knobelRegel("rohesei.amZiel", (v: Versuch) => {
  const b = v.brett as Brett as RoheseiBrett, s = v.stand as RoheseiStand, w = eiWeg(b, s.zuege), l = w?.lagen.at(-1);
  if (!w || !l) return "Dieser Weg geht nicht.";
  if (w.bruch) return bruchSatz(l, w.bruch);
  const daheim = l.a === b.start[0] && l.b === b.start[1];
  if (daheim && l.tal === b.ziel) return null;
  if (b.zuege && s.zuege.length >= b.zuege) return `Die ${b.zuege} Züge sind verbraucht. Nimm Züge zurück oder fang neu an.`;
  if (l.tal === b.ziel) return `Das Ei liegt richtig. Am Ende sollen es wieder ${ab({ a: b.start[0], b: b.start[1] })} sein.`;
  if (l.tal < 0) return `Der Graph hat jetzt nur ein Tal. Am Ende sollen es wieder ${ab({ a: b.start[0], b: b.start[1] })} sein.`;
  return `Das Ei liegt ${l.tal === b.tal ? "noch " : ""}im ${talName(b, l.tal)} Tal. Es soll ins ${talName(b, b.ziel).slice(0, -1)}.`;
});

/** kürzester Weg, unter gleich langen der mit den wenigsten Wechseln; null = es gibt keinen */
export function eiLoesung(b: RoheseiBrett): string | null {
  type Punkt = { l: EiLage; w: string; wechsel: number };
  const nr = (l: EiLage) => `${l.a},${l.b},${l.tal}`, war = new Set([nr({ a: b.start[0], b: b.start[1], tal: b.tal })]);
  let front: Punkt[] = [{ l: { a: b.start[0], b: b.start[1], tal: b.tal }, w: "", wechsel: 0 }];
  while (front.length) {
    const neu = new Map<string, Punkt>();
    for (const p of front) for (const k of EI_KNOEPFE) {
      const z = eiZug(b, p.l, k);
      if (!z || z.bruch || war.has(nr(z.neu))) continue;
      const wechsel = p.wechsel + (p.w && p.w.at(-1) !== k ? 1 : 0), schluessel = `${nr(z.neu)}${k}`, da = neu.get(schluessel);
      if (!da || wechsel < da.wechsel) neu.set(schluessel, { l: z.neu, w: p.w + k, wechsel });
    }
    front = [...neu.values()];
    const fertig = front.filter((p) => p.l.a === b.start[0] && p.l.b === b.start[1] && p.l.tal === b.ziel).sort((p, q) => p.wechsel - q.wechsel);
    if (fertig.length) return fertig[0].w;
    front.forEach((p) => war.add(nr(p.l)));
  }
  return null;
}
