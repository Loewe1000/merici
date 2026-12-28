// Brettart „schatten“: über einem Boden aus Feldern hängen Ballons in Höhe 1 bis hoch. Zwei Sonnen werfen von jedem einen Schatten auf ein Feld.
// Gesucht sind Ballons, deren Schatten morgens und abends genau zwei gezeigte Zeichen ergeben.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Zelle } from "./typen";

export interface SchattenBrett {
  art: "schatten"; spalten: number; zeilen: number; hoch: number;
  /** Lichtrichtung (a | b | −1) je Sonne: ein Ballon in Höhe h wirft den Schatten auf (x + h·a | y + h·b) */
  sonnen: [Zelle, Zelle];
  /** gesuchte Schattenfelder je Sonne */
  zeichen: [Zelle[], Zelle[]];
  /** so viele Ballons; ohne Angabe: so wenige wie möglich, wenigste gibt die Zahl für die Regel */
  ballons?: number; wenigste?: number;
}
/** hoehen zeilenweise von unten, 0 = kein Ballon */
export interface SchattenStand { art: "schatten"; hoehen: number[] }
declare module "./typen" {
  interface BrettArten { schatten: SchattenBrett }
  interface StandArten { schatten: SchattenStand }
}

export type Ballon = [x: number, y: number, hoehe: number];
export const ballonsVon = (b: SchattenBrett, s: SchattenStand): Ballon[] => s.hoehen.flatMap((h, i): Ballon[] => (h ? [[i % b.spalten, Math.floor(i / b.spalten), h]] : []));
export const hoehenAus = (spalten: number, zeilen: number, ballons: readonly Ballon[]): number[] => { const h = Array<number>(spalten * zeilen).fill(0); for (const [x, y, z] of ballons) h[y * spalten + x] = z; return h; };
export const schattenVon = ([x, y, h]: Ballon, [a, c]: Zelle): Zelle => [x + h * a, y + h * c];
const gleich = (p: Zelle, q: Zelle) => p[0] === q[0] && p[1] === q[1];
const ohneDoppelte = (l: Zelle[]): Zelle[] => l.filter((p, i) => l.findIndex((q) => gleich(p, q)) === i);
/** Vergleich mit dem Zeichen einer Sonne; ein Schatten neben dem Boden zählt als zu viel */
export function vergleich(b: SchattenBrett, s: SchattenStand, sonne: number): { da: Zelle[]; fehlt: Zelle[]; zuviel: Zelle[] } {
  const da = ohneDoppelte(ballonsVon(b, s).map((p) => schattenVon(p, b.sonnen[sonne]))), soll = b.zeichen[sonne];
  return { da, fehlt: soll.filter((p) => !da.some((q) => gleich(p, q))), zuviel: da.filter((p) => !soll.some((q) => gleich(p, q))) };
}
const ort = (p: Zelle) => `(${p.map((n) => (n < 0 ? `−${-n}` : n)).join("\u00a0|\u2060\u00a0")})`;
export const TAGESZEIT = ["Morgens", "Abends"] as const;

knobelArt("schatten", {
  leer: (b) => ({ art: "schatten", hoehen: Array<number>(b.spalten * b.zeilen).fill(0) }),
  istStand: (w) => Array.isArray(w.hoehen) && w.hoehen.length <= 100 && w.hoehen.every((h) => Number.isInteger(h) && h >= 0 && h <= 9),
  passt: (b, s) => s.hoehen.length === b.spalten * b.zeilen && s.hoehen.every((h) => h <= b.hoch),
  fehlt: (_, s) => (s.hoehen.some((h) => h > 0) ? null : "Es hängt noch kein Ballon."),
  brettText: (b) => `Boden mit den Feldern von (0 | 0) bis (${b.spalten - 1} | ${b.zeilen - 1}), Ballons in Höhe 1 bis ${b.hoch}. ${TAGESZEIT.map((t, i) => `${t} läuft das Licht in Richtung (${[...b.sonnen[i], -1].map((n) => (n < 0 ? `−${-n}` : n)).join(" | ")}), gesuchte Schatten: ${b.zeichen[i].map(ort).join(", ")}`).join(". ")}.`,
  standText: (b, s) => ballonsVon(b, s).map(([x, y, h]) => `${ort([x, y])} Höhe ${h}`).join(", ") || "kein Ballon",
  nachbarn: (b, l) => l.hoehen.flatMap((h, i) => (h ? [...(h > 1 ? [h - 1] : []), ...(h < b.hoch ? [h + 1] : []), 0].map((neu) => ({ ...l, hoehen: l.hoehen.map((q, k) => (k === i ? neu : q)) })) : [])),
  teile: (s) => s.hoehen.flatMap((h, i) => (h ? [`${i}:${h}`] : [])),
  maengel: (b) => (b.zeichen.every((z) => z.length > 0 && z.every(([x, y]) => x >= 0 && y >= 0 && x < b.spalten && y < b.zeilen)) && (b.ballons === undefined) !== (b.wenigste === undefined) ? [] : ["Schatten: Zeichen liegen auf dem Boden, dazu genau eines von ballons und wenigste"]),
});

const lies = (v: Versuch) => ({ b: v.brett as unknown as SchattenBrett, s: v.stand as unknown as SchattenStand });
/** Beide Zeichen genau getroffen */
knobelRegel("schatten.zeichen", (v) => {
  const { b, s } = lies(v);
  const l = TAGESZEIT.map((_, i) => vergleich(b, s, i)), stimmt = l.map((u) => !u.fehlt.length && !u.zuviel.length);
  if (stimmt[0] && stimmt[1]) return null;
  // zwei kurze Zeilen; wo genau, zeigt das Bild
  return l.map(({ fehlt, zuviel }, i) => (stimmt[i] ? `${TAGESZEIT[i]} stimmt das Zeichen.` : `${TAGESZEIT[i]} ${[...(fehlt.length ? [`${fehlt.length === 1 ? "fehlt" : "fehlen"} ${fehlt.length} Schatten`] : []), ...(zuviel.length ? [(fehlt.length ? `${zuviel.length} ${zuviel.length === 1 ? "ist" : "sind"} zu viel` : `${zuviel.length === 1 ? "ist" : "sind"} ${zuviel.length} Schatten zu viel`)] : [])].join(", ")}.`)).join("\n");
});
/** Genaue Zahl der Ballons (brett.ballons) */
knobelRegel("schatten.zahl", (v) => { const { b, s } = lies(v), n = ballonsVon(b, s).length; return n === b.ballons ? null : `Beide Zeichen stimmen. Es ${n === 1 ? "hängt ein Ballon" : `hängen ${n} Ballons`}, gesucht sind ${b.ballons}.`; });
/** So wenige wie möglich (brett.wenigste); in der Aufgabe mit weiter: true */
knobelRegel("schatten.wenig", (v) => { const { b, s } = lies(v); return ballonsVon(b, s).length <= (b.wenigste ?? 0) ? null : "Beide Zeichen stimmen. Es geht noch mit weniger Ballons."; });
