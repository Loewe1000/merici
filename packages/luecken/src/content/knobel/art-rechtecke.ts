// Brettart „rechtecke“: eine Kästchenwand, auf der man Rechtecke aufzieht (Fotos an einer Wand). Gesperrte Kästchen sind Fenster.
// Rechteck = [x, y, Breite, Höhe] in Kästchen, x nach rechts, y nach oben, Ecke links unten.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";

export type Rechteck = [x: number, y: number, b: number, h: number];
export interface RechteckeBrett {
  art: "rechtecke"; spalten: number; zeilen: number; fenster?: Rechteck[];
  /** wie ein Rechteck heißt, Standard „Foto“ */
  name?: { eins: string; viele: string };
}
export interface RechteckeStand { art: "rechtecke"; rechtecke: Rechteck[] }
declare module "./typen" {
  interface BrettArten { rechtecke: RechteckeBrett }
  interface StandArten { rechtecke: RechteckeStand }
}

export const ueberlappt = ([x, y, b, h]: Rechteck, [u, v, c, i]: Rechteck): boolean => x < u + c && u < x + b && y < v + i && v < y + h;
/** Passt dieses Rechteck an die Wand, ohne etwas zu verdecken? ohne = Nummer, die dabei nicht zählt (beim Verschieben) */
export const passtHin = (brett: RechteckeBrett, liste: readonly Rechteck[], r: Rechteck, ohne = -1): boolean =>
  r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= brett.spalten && r[1] + r[3] <= brett.zeilen && ![...(brett.fenster ?? []), ...liste.filter((_, i) => i !== ohne)].some((q) => ueberlappt(q, r));
/** Rechteck, das zwei Kästchen als gegenüberliegende Ecken hat */
export const ueberEck = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]): Rechteck => [Math.min(a, c), Math.min(b, d), Math.abs(a - c) + 1, Math.abs(b - d) + 1];
const inhalt = (liste: readonly Rechteck[]) => liste.reduce((s, [, , b, h]) => s + b * h, 0);
export const freieKaestchen = (brett: RechteckeBrett, s: RechteckeStand): number => brett.spalten * brett.zeilen - inhalt(brett.fenster ?? []) - inhalt(s.rechtecke);
export const groesse = ([, , b, h]: Rechteck): string => `${b} × ${h}`;
/** [lange, kurze Seite] gekürzt: 6 × 4 → [3, 2] */
export const format = ([, , b, h]: Rechteck): [number, number] => { let u = b, v = h; while (v) [u, v] = [v, u % v]; return [Math.max(b, h) / u, Math.min(b, h) / u]; };

const ganz = (n: unknown, bis = 60): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= bis;
const text = (liste: readonly Rechteck[]) => liste.map((r) => `${groesse(r)} ab Spalte ${r[0] + 1}, Zeile ${r[1] + 1}`).join("; ");

knobelArt("rechtecke", {
  leer: () => ({ art: "rechtecke", rechtecke: [] }),
  istStand: (w) => Array.isArray(w.rechtecke) && w.rechtecke.length <= 100 && w.rechtecke.every((r) => Array.isArray(r) && r.length === 4 && r.every((n) => ganz(n)) && r[2] > 0 && r[3] > 0),
  passt: (brett, s) => s.rechtecke.every((r, i) => passtHin(brett, s.rechtecke.slice(0, i), r)),
  fehlt: (brett, s) => { const frei = freieKaestchen(brett, s); return frei === 0 ? null : frei === 1 ? "Es ist noch 1 Kästchen frei." : `Es sind noch ${frei} Kästchen frei.`; },
  brettText: (brett) => `Wand mit ${brett.spalten} mal ${brett.zeilen} Kästchen (Zeile 1 unten).${brett.fenster?.length ? ` Fenster: ${text(brett.fenster)}.` : ""}`,
  standText: (_, s) => text(s.rechtecke) || "leer",
  // ein Rechteck in zwei teilen: die Wand bleibt voll
  nachbarn: (_, l) => l.rechtecke.flatMap(([x, y, b, h], i) => (b * h < 2 ? [] : [{ art: "rechtecke" as const, rechtecke: [...l.rechtecke.filter((_, j) => j !== i), ...(b >= h ? [[x, y, 1, h], [x + 1, y, b - 1, h]] : [[x, y, b, 1], [x, y + 1, b, h - 1]]) as Rechteck[]] }])),
  teile: (s) => s.rechtecke.map(String),
});

const liste = (v: { stand: unknown }): Rechteck[] => (v.stand as RechteckeStand).rechtecke;
const eins = (v: { brett: unknown }): string => (v.brett as RechteckeBrett).name?.eins ?? "Foto";
/** Zahl der Rechtecke */
knobelMessung("rechtecke.anzahl", (v) => liste(v).length);
/** jedes im Format lang : kurz; satz mit {ist} = „3 × 2“ */
knobelRegel("rechtecke.format", (v, d) => {
  const falsch = liste(v).find((r) => { const [a, b] = format(r); return a !== d.lang || b !== d.kurz; });
  return falsch ? { text: String(d.satz).replace("{ist}", groesse(falsch)), stellen: [falsch] } : null;
});
knobelRegel("rechtecke.keinQuadrat", (v) => { const q = liste(v).find(([, , b, h]) => b === h); return q ? { text: `Das ${eins(v)} ${groesse(q)} ist ein Quadrat.`, stellen: [q] } : null; });
knobelRegel("rechtecke.gleichesFormat", (v) => {
  const [a, ...rest] = liste(v), anders = a && rest.find((r) => String(format(r)) !== String(format(a)));
  return anders ? { text: `${groesse(a)} und ${groesse(anders)} haben nicht dasselbe Format.`, stellen: [a, anders] } : null;
});
knobelRegel("rechtecke.verschiedeneGroessen", (v) => (new Set(liste(v).map(([, , b, h]) => b * h)).size > 1 ? null : `Alle ${(v.brett as unknown as RechteckeBrett).name?.viele ?? "Fotos"} sind gleich groß. Es sollen verschiedene Größen sein.`));
