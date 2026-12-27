// Brettart „geist“: ein Geist, der an Steinen gestreckt wird. Rot verdoppelt seine Größe und den Abstand zum Stein, Blau halbiert beides.
// Lage = [x links, y unten, Größe]; neue Lage = Stein + k · (Lage − Stein). Mit frei legt man den blauen Stein selbst hin.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export type Lage = [x: number, y: number, g: number];
/** [0 = rot, 1 = blau; Nummer des Steins] */
export type Zauber = [farbe: 0 | 1, nr: number];
export interface GeistBrett { art: "geist"; xMax: number; yMax: number; rot: Zelle[]; blau: Zelle[]; frei?: true; start: Lage; ziel: Lage; zuege: number }
export interface GeistStand { art: "geist"; zuege: Zauber[]; /** selbst gelegter blauer Stein */ stein?: Zelle | null }
declare module "./typen" {
  interface BrettArten { geist: GeistBrett }
  interface StandArten { geist: GeistStand }
}

export const steinVon = (b: GeistBrett, s: Pick<GeistStand, "stein">, [farbe, nr]: Zauber): Zelle | null => (farbe === 0 ? b.rot[nr] : b.frei ? s.stein : b.blau[nr]) ?? null;
export const gestreckt = ([x, y, g]: Lage, [sx, sy]: readonly [number, number], k: number): Lage => [sx + k * (x - sx), sy + k * (y - sy), k * g];
/** Warum der Zug nicht geht; null = er geht */
export function geistEinwand(b: GeistBrett, [x, y, g]: Lage): string | null {
  if (g > 4) return "Noch größer kann der Geist nicht werden.";
  if (g < 1) return "Noch kleiner kann der Geist nicht werden.";
  return x < 0 || y < 0 || x + g > b.xMax || y + g > b.yMax ? "Der Geist würde über den Rand ragen." : null;
}
/** Start und die Lage nach jedem Zug; null = ein Zug ging nicht */
export function geistWeg(b: GeistBrett, s: GeistStand): Lage[] | null {
  const weg: Lage[] = [b.start];
  for (const zug of s.zuege) {
    const stein = steinVon(b, s, zug), neu = stein && gestreckt(weg.at(-1)!, stein, zug[0] ? 0.5 : 2);
    if (!neu || geistEinwand(b, neu)) return null;
    weg.push(neu);
  }
  return weg;
}
const ort = (p: readonly number[]) => `(${String(p[0]).replace(".", ",")} | ${String(p[1]).replace(".", ",")})`;
const lageText = (l: Lage) => `unten links ${ort(l)}, Größe ${l[2]}`;
const freiePunkte = (b: GeistBrett): Zelle[] => Array.from({ length: (b.xMax + 1) * (b.yMax + 1) }, (_, i): Zelle => [i % (b.xMax + 1), Math.floor(i / (b.xMax + 1))]).filter(([x, y]) => !b.rot.some((r) => r[0] === x && r[1] === y));
export const steinPasst = (b: GeistBrett, p: readonly number[]): boolean => Number.isInteger(p[0]) && Number.isInteger(p[1]) && p[0] >= 0 && p[1] >= 0 && p[0] <= b.xMax && p[1] <= b.yMax && !b.rot.some((r) => r[0] === p[0] && r[1] === p[1]);

knobelArt("geist", {
  leer: (b) => ({ art: "geist", zuege: [], ...(b.frei ? { stein: null } : {}) }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 8 && w.zuege.every((q) => Array.isArray(q) && q.length === 2 && (q[0] === 0 || q[0] === 1) && Number.isInteger(q[1]) && q[1] >= 0 && q[1] < 8) && (w.stein === undefined || w.stein === null || (Array.isArray(w.stein) && w.stein.length === 2 && w.stein.every((n) => Number.isInteger(n) && n >= 0 && n <= 30))),
  passt: (b, s) => s.zuege.length <= b.zuege && (!s.stein || (!!b.frei && steinPasst(b, s.stein))) && geistWeg(b, s) !== null,
  fehlt: (b, s) => (b.frei && !s.stein ? "Leg zuerst den blauen Stein auf das Feld." : s.zuege.length ? null : "Tippe zuerst einen Stein an."),
  brettText: (b) => `Gitter von (0 | 0) bis (${b.xMax} | ${b.yMax}). Geist: ${lageText(b.start)}. Umriss: ${lageText(b.ziel)}. Rote Steine (doppelt): ${b.rot.map(ort).join(", ")}. ${b.frei ? "Einen blauen Stein (halb) legt man selbst." : `Blaue Steine (halb): ${b.blau.map(ort).join(", ")}.`} Höchstens ${b.zuege} Züge.`,
  standText: (b, s) => [...(s.stein ? [`blauer Stein bei ${ort(s.stein)}`] : []), ...s.zuege.map((q) => `${q[0] ? "blau" : "rot"} ${b.frei && q[0] ? "" : ort(steinVon(b, s, q)!)}`.trim())].join(", ") || "leer",
  nachbarn: (b, l) => [...l.zuege.map((_, i) => ({ ...l, zuege: l.zuege.filter((__, j) => j !== i) })), ...(b.frei ? freiePunkte(b).slice(0, 40).map((stein) => ({ ...l, stein })) : [])].filter((s) => geistWeg(b, s) !== null),
  teile: (s) => [...(s.stein ? [`s${s.stein.join("|")}`, `s${s.stein[0]}`] : []), ...s.zuege.map((q, i) => `${i}: ${q.join("|")}`)],
});

knobelRegel("geist.amZiel", (v: Versuch) => {
  const b = v.brett as Brett as GeistBrett, s = v.stand as GeistStand, weg = geistWeg(b, s), [x, y, g] = weg?.at(-1) ?? b.start, platz = x === b.ziel[0] && y === b.ziel[1];
  if (platz && g === b.ziel[2]) return null;
  return g === b.ziel[2] ? "Die Größe stimmt, der Platz noch nicht." : platz ? "Der Platz links unten stimmt, die Größe noch nicht." : "Größe und Platz stimmen noch nicht.";
});
