// Brettart „saeulen“: runde Säulen (Radius 1) um eine oder zwei Lampen stellen, sodass kein Lichtstrahl nach draußen kommt.
// Eine Säule im Abstand d verdeckt nach beiden Seiten sin⁻¹(1 : d).
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface SaeulenBrett { art: "saeulen"; xMax: number; yMax: number; lampen: Zelle[]; /** hier darf keine Säule stehen */ gesperrt: Zelle[]; /** höchstens so viele */ hoechstens: number }
export interface SaeulenStand { art: "saeulen"; saeulen: Zelle[] }
declare module "./typen" {
  interface BrettArten { saeulen: SaeulenBrett }
  interface StandArten { saeulen: SaeulenStand }
}
const q = (a: Punkt, b: Punkt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
/** Warum kann hier keine Säule stehen? null = es geht */
export function einwand(b: SaeulenBrett, andere: readonly Punkt[], p: Punkt): string | null {
  if (b.gesperrt.some((g) => gleicherPunkt(g, p))) return "Dieser Punkt ist gesperrt.";
  if (b.lampen.some((l) => q(l, p) < 2)) return "Hier würde die Säule in der Lampe stehen.";
  return andere.some((s) => q(s, p) < 4) ? "Hier würden sich zwei Säulen überschneiden." : null;
}
/** Anfang (Bogenmaß) und Breite einer Lücke */
export interface Luecke { ab: number; breit: number }
const VOLL = 2 * Math.PI, SPALT = (0.01 * Math.PI) / 180;
/** Richtungen, in denen von dieser Lampe Licht hinauskommt; Säulen, die sich berühren, lassen keins durch */
export function lueckenVon(lampe: Punkt, saeulen: readonly Punkt[]): Luecke[] {
  if (!saeulen.length) return [{ ab: 0, breit: VOLL }];
  const boegen = saeulen.map((s) => { const m = Math.atan2(s[1] - lampe[1], s[0] - lampe[0]), w = Math.asin(Math.min(1, 1 / Math.sqrt(q(s, lampe)))); return { von: (m - w + 2 * VOLL) % VOLL, breit: 2 * w }; }).sort((a, b) => a.von - b.von);
  const out: Luecke[] = [];
  // wie weit reichen die Schatten von hinten über 0 hinaus (oder nicht ganz bis dorthin)?
  let bis = Math.max(...boegen.map((b) => b.von + b.breit)) - VOLL;
  for (const b of boegen) { if (b.von - bis > SPALT) out.push({ ab: (bis + VOLL) % VOLL, breit: b.von - bis }); bis = Math.max(bis, b.von + b.breit); }
  return out;
}
export const grad = (bogen: number): string => { const g = (bogen * 180) / Math.PI; return formatNumber(Math.round(g * 10) / 10 || Math.round(g * 100) / 100); };
/** „linken“, „rechten“, „oberen“, „unteren“; bei einer Lampe leer */
export const lampenName = (b: SaeulenBrett, i: number): string => { if (b.lampen.length < 2) return ""; const [x, y] = b.lampen[i], [u, v] = b.lampen[1 - i]; return x !== u ? (x < u ? "linken" : "rechten") : y > v ? "oberen" : "unteren"; };

const von = (v: Versuch) => ({ b: v.brett as Brett as SaeulenBrett, s: (v.stand as SaeulenStand).saeulen }), ort = (p: readonly number[]) => `(${p[0]}|${p[1]})`;
knobelArt("saeulen", {
  leer: () => ({ art: "saeulen", saeulen: [] }),
  istStand: (w) => Array.isArray(w.saeulen) && w.saeulen.length <= 20 && w.saeulen.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => s.saeulen.length <= b.hoechstens && s.saeulen.every((p, i) => p[0] <= b.xMax && p[1] <= b.yMax && einwand(b, s.saeulen.slice(0, i), p) === null),
  fehlt: (_, s) => (s.saeulen.length ? null : "Stelle zuerst eine Säule auf."),
  brettText: (b) => `Feld von (0|0) bis (${b.xMax}|${b.yMax}). ${b.lampen.length === 1 ? "Lampe" : "Lampen"} bei ${b.lampen.map(ort).join(" und ")}. Gesperrte Punkte: ${b.gesperrt.map(ort).join(", ")}. Höchstens ${b.hoechstens} Säulen mit Radius 1.`,
  standText: (_, s) => s.saeulen.map(ort).join(", ") || "leer",
  nachbarn: (_, l) => l.saeulen.map((_, i) => ({ art: "saeulen" as const, saeulen: l.saeulen.filter((_, k) => k !== i) })).filter((s) => s.saeulen.length),
  teile: (s) => s.saeulen.map(String),
  verraet: (_, l, tipp) => l.saeulen.every((p) => tipp.includes(ort(p))),
  maengel: (b) => (b.lampen.length > 2 ? ["mehr als zwei Lampen"] : []),
});
knobelMessung("saeulen.anzahl", (v) => { const { b, s } = von(v); return `${s.length} von ${b.hoechstens}`; });
/** Von keiner Lampe kommt Licht nach draußen */
knobelRegel("saeulen.dicht", (v) => {
  const { b, s } = von(v);
  for (let i = 0; i < b.lampen.length; i++) {
    const l = lueckenVon(b.lampen[i], s), wo = lampenName(b, i);
    if (!l.length) continue;
    const gross = grad(Math.max(...l.map((x) => x.breit)));
    return `${wo ? `Von der ${wo} Lampe entweicht Licht` : "Licht entweicht"} durch ${l.length === 1 ? "eine Lücke. Sie" : `${l.length} Lücken. Die größte`} ist ${gross}° breit.`;
  }
  return null;
});
