// Brettart „zettel“: Zwei Rechtecke auf einem Tisch mit Kästchen, an den Ecken ziehen und als Ganzes verschieben. Gezählt werden die Kästchen je
// Zettel, das gemeinsame Stück und die bedeckte Fläche. Prozente nennt erst die Meldung nach „Prüfen“.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";

/** linke Spalte, untere Zeile, Breite, Höhe */
export type Zettel = [x: number, y: number, b: number, h: number];
export interface ZettelBrett { art: "zettel"; spalten: number; zeilen: number; start: [Zettel, Zettel] }
export interface ZettelStand { art: "zettel"; zettel: [Zettel, Zettel] }
declare module "./typen" {
  interface BrettArten { zettel: ZettelBrett }
  interface StandArten { zettel: ZettelStand }
}
export const ueberlappung = ([a, b]: readonly Zettel[]): Zettel | null => {
  const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1]), r = Math.min(a[0] + a[2], b[0] + b[2]), o = Math.min(a[1] + a[3], b[1] + b[3]);
  return r > x && o > y ? [x, y, r - x, o - y] : null;
};
export interface Zaehlung { a: number; b: number; gemeinsam: number; bedeckt: number }
export function zaehle(z: readonly Zettel[]): Zaehlung { const s = ueberlappung(z), a = z[0][2] * z[0][3], b = z[1][2] * z[1][3], g = s ? s[2] * s[3] : 0; return { a, b, gemeinsam: g, bedeckt: a + b - g }; }

const gross = ([x, y, b, h]: Zettel) => `${b} mal ${h} bei (${x}|${y})`;
knobelArt("zettel", {
  leer: (b) => ({ art: "zettel", zettel: b.start.map((z) => [...z]) as [Zettel, Zettel] }),
  istStand: (w) => Array.isArray(w.zettel) && w.zettel.length === 2 && w.zettel.every((z) => Array.isArray(z) && z.length === 4 && z.every((x) => Number.isInteger(x) && x >= 0 && x <= 30)),
  passt: (b, s) => s.zettel.every(([x, y, u, h]) => u >= 1 && h >= 1 && x + u <= b.spalten && y + h <= b.zeilen),
  fehlt: (b, s) => (JSON.stringify(b.start) === JSON.stringify(s.zettel) ? "Ziehe zuerst einen Zettel." : null),
  brettText: (b) => `Tisch mit ${b.spalten} mal ${b.zeilen} Kästchen, darauf zwei Zettel A und B. Ihre Größe und Lage sind einstellbar.`,
  standText: (_, s) => { const z = zaehle(s.zettel); return `A ${gross(s.zettel[0])}, B ${gross(s.zettel[1])}; A ${z.a}, B ${z.b}, gemeinsam ${z.gemeinsam}, bedeckt ${z.bedeckt}`; },
  nachbarn: (b, l) => l.zettel.flatMap((_, i) => [0, 1, 2, 3].flatMap((k) => [1, -1].map((um) => ({ ...l, zettel: l.zettel.map((q, j) => (j === i ? q.map((x, m) => (m === k ? x + um : x)) : q)) as [Zettel, Zettel] })))).filter((s) => s.zettel.every(([x, y, u, h]) => x >= 0 && y >= 0 && u >= 1 && h >= 1 && x + u <= b.spalten && y + h <= b.zeilen)),
  teile: (s) => s.zettel.map((z, i) => `${i}:${z.join()}`),
  maengel: (b) => (zaehle(b.start).gemeinsam ? ["zettel: am Anfang liegen die Zettel schon übereinander"] : []),
});
const lies = (v: { stand: unknown }) => zaehle((v.stand as ZettelStand).zettel);
/** was: a, b, gemeinsam, bedeckt */
knobelMessung("zettel.zahl", (v, d) => lies(v)[d.was as keyof Zaehlung]);
const rund = (teil: number, ganz: number) => `${formatNumber(Math.round((100 * teil) / ganz))} %`, glatt = (teil: number, ganz: number) => (100 * teil) % ganz === 0;
const etwa = (teil: number, ganz: number) => (glatt(teil, ganz) ? "" : "etwa ") + rund(teil, ganz);
/** gemeinsames Stück = a % von A und b % von B; bedeckt = so viele Kästchen; sagt = wie die Bedeckung gemeldet wird */
knobelRegel("zettel.prozente", (v, d) => {
  const z = lies(v), brett = v.brett as ZettelBrett, tisch = brett.spalten * brett.zeilen, a = d.a as number, b = d.b as number, soll = d.bedeckt as number;
  if (!z.gemeinsam) return "Die Zettel haben kein gemeinsames Stück.";
  if (100 * z.gemeinsam !== a * z.a || 100 * z.gemeinsam !== b * z.b) return `Das Stück ist ${glatt(z.gemeinsam, z.a) && glatt(z.gemeinsam, z.b) ? "" : "etwa "}${rund(z.gemeinsam, z.a)} von A und ${rund(z.gemeinsam, z.b)} von B, gesucht ${a} % und ${b} %.`;
  if (z.bedeckt === soll) return null;
  return `Die Prozente stimmen. ${d.sagt === "tisch" ? `${tisch - z.bedeckt === 1 ? "Ein Kästchen vom Tisch ist" : `${tisch - z.bedeckt} Kästchen vom Tisch sind`} noch frei.`
    : d.sagt === "prozent" ? `Bedeckt sind ${etwa(z.bedeckt, tisch)} des Tisches, gesucht sind ${formatNumber((100 * soll) / tisch)} %.` : `Bedeckt sind ${z.bedeckt} Kästchen, gesucht sind ${soll}.`}`;
});
