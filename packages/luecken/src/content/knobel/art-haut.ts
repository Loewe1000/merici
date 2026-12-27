// Brettart „haut“: Punkte an einem Würfel (Ecken, Kantenmitten, Seitenmitten), über die sich eine Haut spannt (konvexe Hülle). Punkte [x, y, z] je 0, 1
// oder 2: nach rechts, nach hinten, nach oben. Das Volumen wird ganzzahlig in 48steln des Würfels gerechnet.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export type Punkt3 = [x: number, y: number, z: number];
export interface HautBrett { art: "haut"; /** so viele Punkte zusammen */ punkte: number; fest: Punkt3[]; /** die acht Würfelecken sind gesperrt */ ohneEcken?: true; /** gesuchter Anteil in 48steln */ soll: number; /** Platz, den Tipp 3 markiert */ tipp?: Punkt3 }
/** gesetzte Punkte (ohne die festen) in der Reihenfolge des Setzens */
export interface HautStand { art: "haut"; punkte: Punkt3[] }
declare module "./typen" {
  interface BrettArten { haut: HautBrett }
  interface StandArten { haut: HautStand }
}

export const gleich3 = (a: readonly number[], b: readonly number[]): boolean => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const ecke = (p: readonly number[]): boolean => p.every((n) => n !== 1);
export const PLAETZE: readonly Punkt3[] = Array.from({ length: 27 }, (_, i): Punkt3 => [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)]).filter((p) => p.some((n) => n !== 1));
export const erlaubt = (b: HautBrett, p: readonly number[]): boolean => p.some((n) => n !== 1) && !(b.ohneEcken && ecke(p)) && !b.fest.some((f) => gleich3(f, p));

const minus = (a: Punkt3, b: Punkt3): Punkt3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a: Punkt3, b: Punkt3): Punkt3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (a: Punkt3, b: Punkt3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export interface Flaeche { /** Nummern der Ecken der Reihe nach, von außen gegen den Uhrzeigersinn */ ecken: number[]; /** nach außen */ normale: Punkt3 }

/** Haut über den Punkten: ebene Flächen ohne überflüssige Punkte. Leer = alle Punkte in einer Ebene */
export function huelle(p: readonly Punkt3[]): Flaeche[] {
  const out: Flaeche[] = [], da = new Set<string>();
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    let n = kreuz(minus(p[j], p[i]), minus(p[k], p[i]));
    if (n.every((x) => x === 0)) continue;
    const seite = p.map((q) => mal(n, minus(q, p[i])));
    if (seite.some((s) => s > 0) && seite.some((s) => s < 0)) continue;
    if (seite.every((s) => s === 0)) return [];
    if (seite.some((s) => s > 0)) n = [-n[0], -n[1], -n[2]];
    const eben = seite.flatMap((s, m) => (s === 0 ? [m] : [])), name = eben.join();
    if (da.has(name)) continue;
    da.add(name);
    out.push({ ecken: rand(p, eben, n), normale: n });
  }
  return out;
}
/** Umriss von Punkten in einer Ebene, ohne Punkte auf den Seiten: von einer Ecke immer zur äußersten nächsten */
function rand(p: readonly Punkt3[], eben: readonly number[], n: Punkt3): number[] {
  const start = eben.reduce((a, b) => (p[b][0] - p[a][0] || p[b][1] - p[a][1] || p[b][2] - p[a][2]) < 0 ? b : a), out: number[] = [];
  let hier = start;
  do {
    out.push(hier);
    let ziel = eben.find((m) => m !== hier)!;
    for (const m of eben) {
      if (m === hier || m === ziel) continue;
      const a = minus(p[ziel], p[hier]), b = minus(p[m], p[hier]), dreh = mal(n, kreuz(a, b));
      if (dreh < 0 || (dreh === 0 && mal(b, b) > mal(a, a))) ziel = m;
    }
    hier = ziel;
  } while (hier !== start && out.length <= eben.length);
  return out;
}
/** Umriss einer ganz flachen Haut (drei oder mehr Punkte in einer Ebene); null = alle auf einer Geraden */
export function flach(p: readonly Punkt3[]): number[] | null {
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) { const n = kreuz(minus(p[j], p[i]), minus(p[k], p[i])); if (n.some((x) => x !== 0)) return rand(p, p.map((_, m) => m), n); }
  return null;
}
/** Dreieckspyramiden mit gemeinsamer Spitze (Nummern), aus denen der Körper besteht */
export function pyramiden(p: readonly Punkt3[], f: readonly Flaeche[]): [number, number, number, number][] {
  if (!f.length) return [];
  const zaehl = p.map((_, i) => f.filter((x) => x.ecken.includes(i)).length), spitze = zaehl.indexOf(Math.max(...zaehl));
  return f.filter((x) => !x.ecken.includes(spitze)).flatMap((x) => x.ecken.slice(2).map((c, i): [number, number, number, number] => [spitze, x.ecken[0], x.ecken[i + 1], c]));
}
/** Volumen in 48steln des Würfels (Kante 2, sechsfaches Volumen) */
export const volumen = (p: readonly Punkt3[], f = huelle(p)): number => pyramiden(p, f).reduce((s, [o, a, b, c]) => s + Math.abs(mal(minus(p[a], p[o]), kreuz(minus(p[b], p[o]), minus(p[c], p[o])))), 0);
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
/** „5/24“ */
export const anteil = (teile: number): string => { const g = ggt(teile, 48); return 48 / g === 1 ? String(teile / g) : `${teile / g}/${48 / g}`; };
export const allePunkte = (b: HautBrett, s: HautStand): Punkt3[] => [...b.fest, ...s.punkte];
const ort = (p: Punkt3) => `(${p.join(" | ")})`, ZAHL = ["", "", "", "drei", "vier", "fünf", "sechs"];

knobelArt("haut", {
  leer: () => ({ art: "haut", punkte: [] }),
  istStand: (w) => Array.isArray(w.punkte) && w.punkte.length <= 8 && w.punkte.every((p) => Array.isArray(p) && p.length === 3 && p.every((n) => n === 0 || n === 1 || n === 2)),
  passt: (b, s) => s.punkte.length <= b.punkte - b.fest.length && s.punkte.every((p, i) => erlaubt(b, p) && !s.punkte.slice(0, i).some((q) => gleich3(p, q))),
  fehlt: (b, s) => { const n = b.punkte - b.fest.length - s.punkte.length; return n ? `Es ${n === 1 ? "fehlt noch 1 Punkt" : `fehlen noch ${n} Punkte`}.` : null; },
  brettText: (b) => `Würfel mit Punkten auf Ecken, Kantenmitten und Seitenmitten; jeder Punkt hat drei Zahlen 0, 1, 2 (nach rechts, nach hinten, nach oben). Fest: ${b.fest.map(ort).join(", ")}.${b.ohneEcken ? " Die acht Würfelecken sind gesperrt." : ""} Zusammen sollen es ${b.punkte} Punkte sein, die Haut darüber soll ${anteil(b.soll)} des Würfels einschließen.`,
  standText: (b, s) => (s.punkte.length ? `${s.punkte.map(ort).join(", ")}${s.punkte.length === b.punkte - b.fest.length ? `, Haut ${anteil(volumen(allePunkte(b, s)))}` : ""}` : "kein Punkt gesetzt"),
  nachbarn: (b, l) => l.punkte.flatMap((p, i) => PLAETZE.filter((q) => erlaubt(b, q) && !l.punkte.some((r) => gleich3(r, q)) && p.reduce((s, n, k) => s + Math.abs(n - q[k]), 0) === 1).map((q) => ({ ...l, punkte: l.punkte.map((r, k) => (k === i ? q : r)) }))),
  teile: (s) => s.punkte.map((p) => p.join("")),
  maengel: (b) => (b.punkte >= 4 && b.punkte <= 6 && b.fest.length < b.punkte && b.fest.every((p) => p.some((n) => n !== 1)) ? [] : ["Haut: 4 bis 6 Punkte, davon weniger fest"]),
});

const lies = (v: Versuch) => { const b = v.brett as unknown as HautBrett, p = allePunkte(b, v.stand as unknown as HautStand), f = huelle(p); return { b, p, f }; };
/** Die Haut ist nicht flach, und jeder Punkt ist eine ihrer Ecken */
knobelRegel("haut.ecken", (v) => {
  const { p, f } = lies(v);
  if (!f.length) return `Alle ${ZAHL[p.length]} Punkte liegen in einer Ebene, die Haut ist ganz flach.`;
  return p.every((_, i) => f.some((x) => x.ecken.includes(i))) ? null : "Ein Punkt liegt nicht an einer Ecke der Haut.";
});
knobelRegel("haut.anteil", (v) => { const { b, p, f } = lies(v), ist = volumen(p, f); return ist === b.soll ? null : `Deine Haut schließt ${anteil(ist)} des Würfels ein. Gesucht ${b.soll % 48 && ggt(b.soll, 48) === b.soll ? "ist" : "sind"} ${anteil(b.soll)}.`; });
