// Brettart „kreise“: Aus Punkten entstehen Kreise (Mitte antippen, dann einen Punkt auf dem Rand), aus Kreisen neue Punkte (Schnittpunkte im Feld).
// Ziel ist ein Kreuz, in dem sich zwei Kreise schneiden. Der Stand nennt je Kreis Mitte und Randpunkt, auf drei Stellen gerundet; gerechnet wird
// immer mit den genauen Punkten, die beim Nachbauen entstehen.
import { knobelArt } from "./arten";
import { abstand, type Ausschnitt, type Punkt } from "./ebene";
import { knobelMessung, knobelRegel } from "./regeln";

export type KreisZug = [mx: number, my: number, rx: number, ry: number];
export interface KreiseBrett {
  art: "kreise"; feld: Pick<Ausschnitt, "xMin" | "xMax" | "yMin" | "yMax">; punkte: [number, number][]; kreuz: [number, number]; hoechstens: number;
  /** Tipp 3 zeigt diese Stelle mit einem Ring bzw. diesen Kreis gestrichelt */
  tipp?: [number, number];
  tippKreis?: KreisZug;
}
export interface KreiseStand { art: "kreise"; kreise: KreisZug[] }
declare module "./typen" {
  interface BrettArten { kreise: KreiseBrett }
  interface StandArten { kreise: KreiseStand }
}

export interface Kreis { m: Punkt; rand: Punkt; r: number }
const GLEICH = 1e-5;
/** Schnittpunkte zweier Kreise (auch Berührung) */
export function kreisSchnitt(a: Kreis, b: Kreis): Punkt[] {
  const d = abstand(a.m, b.m);
  if (d < GLEICH || d > a.r + b.r + GLEICH || d < Math.abs(a.r - b.r) - GLEICH) return [];
  const u = (d * d + a.r * a.r - b.r * b.r) / (2 * d), h = Math.sqrt(Math.max(0, a.r * a.r - u * u)), ex = (b.m[0] - a.m[0]) / d, ey = (b.m[1] - a.m[1]) / d;
  const p: Punkt = [a.m[0] + u * ex, a.m[1] + u * ey];
  return h < GLEICH ? [p] : [[p[0] - h * ey, p[1] + h * ex], [p[0] + h * ey, p[1] - h * ex]];
}
/** Kreise nachbauen. punkte = alles, was man danach antippen kann; null = ein Kreis benutzt einen Punkt, den es nicht gibt */
export function kreisAufbau(brett: KreiseBrett, zuege: readonly KreisZug[]): { punkte: Punkt[]; kreise: Kreis[]; schnitte: Punkt[] } | null {
  const f = brett.feld, punkte: Punkt[] = brett.punkte.map((p) => [p[0], p[1]]), kreise: Kreis[] = [], schnitte: Punkt[] = [];
  const hole = (x: number, y: number) => { let beste: Punkt | null = null, weit = 3e-3; for (const p of punkte) { const d = abstand(p, [x, y]); if (d < weit) { weit = d; beste = p; } } return beste; };
  for (const [a, b, c, d] of zuege) {
    const m = hole(a, b), rand = hole(c, d);
    if (!m || !rand || m === rand) return null;
    const neu: Kreis = { m, rand, r: abstand(m, rand) };
    if (kreise.some((k) => abstand(k.m, m) < GLEICH && Math.abs(k.r - neu.r) < GLEICH)) return null;
    for (const k of kreise) for (const p of kreisSchnitt(k, neu)) {
      if (p[0] < f.xMin - 1e-9 || p[0] > f.xMax + 1e-9 || p[1] < f.yMin - 1e-9 || p[1] > f.yMax + 1e-9) continue;
      if (!schnitte.some((q) => abstand(p, q) < GLEICH)) schnitte.push(p);
      if (!punkte.some((q) => abstand(p, q) < GLEICH)) punkte.push(p);
    }
    kreise.push(neu);
  }
  return { punkte, kreise, schnitte };
}
const rund = (x: number) => Math.round(x * 1000) / 1000 || 0;
/** Zug für den Kreis um m durch rand */
export const kreisZug = (m: Punkt, rand: Punkt): KreisZug => [rund(m[0]), rund(m[1]), rund(rand[0]), rund(rand[1])];
/** So genau muss ein Schnittpunkt im Kreuz liegen (die Rätsel nennen es auf vier Stellen) */
export const KREUZ_GENAU = 1e-3;

const zahl = (x: number) => String(Math.round(x * 100) / 100 || 0).replace(".", ",").replace("-", "−");
const ort = (x: number, y: number) => `(${zahl(x)} | ${zahl(y)})`;
knobelArt("kreise", {
  leer: () => ({ art: "kreise", kreise: [] }),
  istStand: (w) => Array.isArray(w.kreise) && w.kreise.length <= 12 && w.kreise.every((k) => Array.isArray(k) && k.length === 4 && k.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 50)),
  passt: (brett, s) => s.kreise.length <= brett.hoechstens && kreisAufbau(brett, s.kreise) !== null,
  fehlt: (_, s) => (s.kreise.length ? null : "Zeichne zuerst einen Kreis."),
  brettText: (brett) => `Karte mit den Punkten ${brett.punkte.map(([x, y], i) => `${String.fromCharCode(65 + i)} ${ort(x, y)}`).join(", ")} und einem Kreuz bei ${ort(...brett.kreuz)}. Höchstens ${brett.hoechstens} Kreise, jeder um einen Punkt durch einen anderen; Schnittpunkte werden neue Punkte.`,
  standText: (_, s) => s.kreise.map(([a, b, c, d]) => `Kreis um ${ort(a, b)} durch ${ort(c, d)}`).join("; ") || "leer",
  nachbarn: (_, l) => [{ ...l, kreise: l.kreise.slice(0, -1) }],
  teile: (s) => s.kreise.map(String),
});

const aufbau = (v: { brett: unknown; stand: unknown }) => ({ brett: v.brett as KreiseBrett, ...kreisAufbau(v.brett as KreiseBrett, (v.stand as KreiseStand).kreise)! });
knobelMessung("kreise.anzahl", (v) => (v.stand as unknown as KreiseStand).kreise.length);
/** Zwei Kreise schneiden sich genau im Kreuz */
knobelRegel("kreise.treffer", (v) => {
  const { brett, kreise, schnitte } = aufbau(v), nah = Math.min(Infinity, ...schnitte.map((p) => abstand(p, brett.kreuz)));
  if (nah < KREUZ_GENAU) return null;
  if (nah < 0.3) return "Ganz nah, aber der Schnittpunkt liegt neben dem Kreuz.";
  return kreise.some((k) => Math.abs(abstand(k.m, brett.kreuz) - k.r) < KREUZ_GENAU) ? "Ein Kreis geht durch das Kreuz. Es sollen zwei sein." : "Noch kein Kreis geht durch das Kreuz. Dort sollen sich zwei schneiden.";
});
