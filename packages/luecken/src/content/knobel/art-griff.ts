// Brettart „griff“: glatte Kugel um den Ursprung, an markierten Stellen darf je ein Finger sitzen. Die Kugel rutscht in jede Richtung v, die mit keinem Finger einen
// spitzen Winkel bildet (v · p ≤ 0 für alle Finger p).
import { knobelArt } from "./arten";
import { gekuerzt, istOrt, kreuz, mal3, ortText, skalar, type V, type V3 } from "./raum";
import { knobelRegel } from "./regeln";

export interface GriffBrett { art: "griff"; stellen: V3[]; finger: number; /** noetig: ohne irgendeinen Finger rutscht sie; sicher: auch ohne irgendeinen hält sie */ dazu?: "noetig" | "sicher" }
/** Nummern der Stellen mit Finger, aufsteigend */
export interface GriffStand { art: "griff"; finger: number[] }
declare module "./typen" {
  interface BrettArten { griff: GriffBrett }
  interface StandArten { griff: GriffStand }
}
/** Namen der Stellen: ohne I und J */
export const STELLENNAMEN = [..."ABCDEFGHKLMN"];
export const RADIUS = 3;
const betrag = (v: V) => Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]);
const KLEINE: V3[] = [3, 2, 1, 0, -1, -2, -3].flatMap((a) => [3, 2, 1, 0, -1, -2, -3].flatMap((b) => [3, 2, 1, 0, -1, -2, -3].map((c): V3 => [a, b, c]))).filter((v) => betrag(v) > 0 && gekuerzt(v).every((x, k) => x === v[k])).sort((a, b) => betrag(a) - betrag(b));
/** freie Richtung mit den kleinsten Zahlen; null = die Finger halten. Genau: gibt es eine freie Richtung, dann auch unter den Vektorprodukten zweier Finger. */
export function freieRichtung(finger: readonly V[]): V3 | null {
  const frei = (v: V) => finger.every((p) => skalar(v, p) <= 0);
  return KLEINE.find(frei) ?? finger.flatMap((p, i) => finger.slice(i + 1).flatMap((q) => { const n = gekuerzt(kreuz(p, q)); return betrag(n) ? [n, mal3(n, -1)] : []; })).find(frei) ?? null;
}
const ohne = (l: readonly number[], i: number) => l.filter((x) => x !== i);
/** Was passiert? frei = sie rutscht in diese Richtung; sonst finger = der Finger, an dem es liegt (null = alles gut) */
export function griffTest(b: GriffBrett, finger: readonly number[]): { frei: V3 } | { frei: null; finger: number | null } {
  const orte = (l: readonly number[]) => l.map((i) => b.stellen[i]), frei = freieRichtung(orte(finger));
  return frei ? { frei } : { frei: null, finger: b.dazu ? finger.find((i) => !!freieRichtung(orte(ohne(finger, i))) !== (b.dazu === "noetig")) ?? null : null };
}
/** alle Lösungen: je möglicher Richtung die Finger, die dagegenhalten, als Bitmaske; loslassen darf man, wo überall noch einer übrig bleibt */
export function griffLoesungen(b: GriffBrett): number[][] {
  const { stellen } = b, out: number[][] = [], n = stellen.length;
  const gegen = [...new Set(stellen.flatMap((p, i) => stellen.slice(i + 1).flatMap((q) => { const v = kreuz(p, q); return betrag(v) ? [1, -1].map((s) => stellen.reduce((m, r, k) => (s * skalar(v, r) > 0 ? m | (1 << k) : m), 0)) : []; })))];
  const weiter = (l: number[], maske: number, ab: number) => {
    if (l.length < b.finger) { for (let i = ab; i < n; i++) weiter([...l, i], maske | (1 << i), i + 1); return; }
    let allein = 0;
    for (const g of gegen) { const m = g & maske; if (!m) return; if (!(m & (m - 1))) allein |= m; }
    if (!b.dazu || (b.dazu === "noetig" ? allein === maske : !allein)) out.push(l);
  };
  weiter([], 0, 0);
  return out;
}
const namen = (l: readonly number[]) => l.map((i) => STELLENNAMEN[i]).join(", ");

knobelArt("griff", {
  leer: () => ({ art: "griff", finger: [] }),
  istStand: (w) => Array.isArray(w.finger) && w.finger.length <= 12 && w.finger.every((x, i, l) => Number.isInteger(x) && x >= 0 && x < 12 && (!i || l[i - 1] < x)),
  passt: (b, s) => s.finger.length <= b.stellen.length && s.finger.every((i) => i < b.stellen.length),
  fehlt: (b, s) => { const n = s.finger.length; return n === b.finger ? null : n ? `Du hast ${n} Finger gesetzt. Gesucht sind ${b.finger}.` : "Setze zuerst Finger an die Kugel."; },
  brettText: (b) => `Drehbare Kugel mit Radius ${RADIUS} um den Ursprung. Stellen für Finger: ${b.stellen.map((p, i) => STELLENNAMEN[i] + ortText(p)).join(", ")}.`,
  standText: (_b, s) => (s.finger.length ? `Finger bei ${namen(s.finger)}` : "noch kein Finger"),
  // ein Finger sitzt woanders
  nachbarn: (b, l) => l.finger.flatMap((i) => b.stellen.flatMap((_, j) => (l.finger.includes(j) ? [] : [{ ...l, finger: [...ohne(l.finger, i), j].sort((x, y) => x - y) }]))),
  teile: (s) => s.finger,
  maengel: (b) => (b.stellen.length <= 12 && b.stellen.every((p) => istOrt(p, -RADIUS, RADIUS) && skalar(p, p) === RADIUS ** 2) ? [] : ["Griff: höchstens 12 Stellen auf der Kugel mit Radius 3"]),
});

knobelRegel("griff.haelt", (v) => {
  const b = v.brett as unknown as GriffBrett, t = griffTest(b, (v.stand as unknown as GriffStand).finger);
  if (t.frei) return `Die Kugel rutscht weg, zum Beispiel in Richtung ${ortText(t.frei)}.`;
  if (t.finger === null) return null;
  const f = STELLENNAMEN[t.finger];
  return b.dazu === "noetig" ? `Die Kugel sitzt fest. Aber auf Finger ${f} kann man verzichten.` : `Die Kugel sitzt fest. Lässt Finger ${f} los, rutscht sie aber weg.`;
});
