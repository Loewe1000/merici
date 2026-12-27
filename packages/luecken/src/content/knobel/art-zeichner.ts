// Brettart „zeichner“: Zwei oder drei Zeiger hängen aneinander, außen sitzt ein Stift. Die Karte sagt, wie oft sich ein Zeiger dreht, bis das Bild fertig ist.
// Gleiche Blätter bzw. Flügel = größter gemeinsamer Teiler aller Unterschiede durch den größten gemeinsamen Teiler aller Karten.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export interface ZeichnerBrett {
  art: "zeichner";
  zeiger: 2 | 3;
  karten: number[];
  /** gesuchte Zahl je Maschine */
  ziel: number[];
}
/** Karten auf den Zeigern, Maschine für Maschine */
export interface ZeichnerStand { art: "zeichner"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { zeichner: ZeichnerBrett }
  interface StandArten { zeichner: ZeichnerStand }
}

export const ZEIGER_LAENGE = [5, 3, 2];
export const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** so oft passt das Bild bei einer ganzen Drehung auf sich */
export const fluegel = (drehungen: readonly number[]): number => drehungen.slice(1).reduce((g, d) => ggt(g, d - drehungen[0]), 0) / drehungen.reduce(ggt, 0);
/** Drehzahlen einer Maschine; null = noch nicht alle Karten */
export const drehzahlen = (b: ZeichnerBrett, s: ZeichnerStand, maschine: number): number[] | null => { const p = s.plaetze.slice(maschine * b.zeiger, (maschine + 1) * b.zeiger); return p.every((k) => k !== null) ? p.map((k) => b.karten[k!]) : null; };
/** Ort des Stifts, t = 0 bis 1 */
export const stift = (dreh: readonly number[], t: number): [number, number] => dreh.reduce(([x, y], d, i) => [x + ZEIGER_LAENGE[i] * Math.cos(2 * Math.PI * d * t), y + ZEIGER_LAENGE[i] * Math.sin(2 * Math.PI * d * t)], [0, 0]);
export const mitMinus = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const ZAHL = ["", "Eine Karte fehlt", "Zwei Karten fehlen", "Drei Karten fehlen", "Vier Karten fehlen", "Fünf Karten fehlen"];

knobelArt("zeichner", {
  leer: (b) => ({ art: "zeichner", plaetze: Array.from({ length: b.zeiger * b.ziel.length }, () => null) }),
  istStand: (w) => Array.isArray(w.plaetze) && w.plaetze.length <= 6 && w.plaetze.every((k) => k === null || (typeof k === "number" && Number.isInteger(k) && k >= 0 && k < 12)),
  passt: (b, s) => { const da = s.plaetze.filter((k) => k !== null); return s.plaetze.length === b.zeiger * b.ziel.length && new Set(da).size === da.length && da.every((k) => k! < b.karten.length); },
  fehlt: (_, s) => { const n = s.plaetze.filter((k) => k === null).length; return n === 0 ? null : n === s.plaetze.length ? "Lege zuerst Karten auf die Zeiger." : `${ZAHL[n]} noch.`; },
  brettText: (b) => `${b.ziel.length > 1 ? "Zwei Zeichenmaschinen" : "Zeichenmaschine"} mit ${b.zeiger} Zeigern aneinander (Längen ${ZEIGER_LAENGE.slice(0, b.zeiger).join(", ")}), außen ein Stift. Gesucht: ${b.ziel.join(" und ")} gleiche ${b.zeiger === 2 ? "Blätter" : "Flügel"}. Karten mit Drehzahlen: ${b.karten.map(mitMinus).join(", ")}.`,
  standText: (b, s) => b.ziel.map((_, m) => s.plaetze.slice(m * b.zeiger, (m + 1) * b.zeiger).map((k) => (k === null ? "leer" : mitMinus(b.karten[k]))).join(", ")).join(" und "),
  nachbarn: (b, l) => l.plaetze.flatMap((_, i) => b.karten.flatMap((__, n): ZeichnerStand[] => (l.plaetze.includes(n) ? [] : [{ art: "zeichner", plaetze: l.plaetze.map((q, j) => (j === i ? n : q)) }]))),
  teile: (s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`${s.plaetze.length > 3 && i > 2 ? 1 : 0}:${k}`])),
  verraet: (b, l, tipp) => l.plaetze.every((k) => new RegExp(`(^|[^\\d−])${mitMinus(b.karten[k!])}(?!\\d)`).test(tipp)),
});

knobelRegel("zeichner.fluegel", (v: Versuch) => {
  if (v.brett.art !== "zeichner" || v.stand.art !== "zeichner") return "Die Maschine fehlt.";
  const b = v.brett, wort = b.zeiger === 2 ? "Blätter" : "Flügel";
  for (let m = 0; m < b.ziel.length; m++) {
    const n = fluegel(drehzahlen(b, v.stand, m)!), wer = b.ziel.length > 1 ? `Das ${["erste", "zweite"][m]} Bild` : b.zeiger === 2 ? "Deine Blume" : "Dein Bild";
    if (n !== b.ziel[m]) return `${n === 1 && b.zeiger === 2 ? "Deine Figur" : wer} hat ${n === 1 ? "keine gleichen" : `${n} gleiche`} ${wort}. Gesucht sind ${b.ziel[m]}.`;
  }
  return null;
});
