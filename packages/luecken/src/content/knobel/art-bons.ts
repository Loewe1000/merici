// Brettart „bons“: Kassenbons an eine Leine hängen. Vorn steht immer das Eis. Aus den hängenden Bons folgt sein Preis genau dann, wenn der Rang gleich
// bleibt, sobald die Zeile „ein Eis“ dazukommt. Bleibt er offen, nennt das Brett eine zweite Preisliste, die zu denselben Bons passt.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface BonsBrett {
  art: "bons";
  /** je Bon die Anzahlen: Eis, Waffel, Saft und (bei vier) Keks */
  bons: number[][];
  /** Preise in Cent, geheim: Sie stehen in keinem Text des Bretts */
  preise: number[];
  /** genau so viele Bons sollen hängen; fehlt = beliebig viele */
  genau?: number;
}
export interface BonsStand { art: "bons"; bons: number[] }
declare module "./typen" {
  interface BrettArten { bons: BonsBrett }
  interface StandArten { bons: BonsStand }
}
export const SACHEN: readonly (readonly [string, string, string])[] = [["Eis", "Eis", "ein Eis"], ["Waffel", "Waffeln", "eine Waffel"], ["Saft", "Säfte", "einen Saft"], ["Keks", "Kekse", "einen Keks"]];
export const bonName = (i: number): string => String.fromCharCode(65 + i);
export const euro = (cent: number): string => `${Math.floor(cent / 100)},${String(cent % 100).padStart(2, "0")}`;
export const bonSumme = (brett: BonsBrett, i: number): number => brett.bons[i].reduce((s, n, k) => s + n * brett.preise[k], 0);

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** Zeilen in Treppenform (ganze Zahlen, gekürzt), jede Leitspalte sonst überall 0 */
function treppe(zeilen: readonly (readonly number[])[]): { m: number[][]; leit: number[] } {
  let m = zeilen.map((z) => [...z]);
  const leit: number[] = [];
  for (let s = 0; s < (zeilen[0]?.length ?? 0); s++) {
    const r = leit.length, p = m.findIndex((z, i) => i >= r && z[s] !== 0);
    if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    m = m.map((z, i) => { if (i === r || !z[s]) return z; const neu = z.map((w, k) => w * m[r][s] - m[r][k] * z[s]), g = neu.reduce(ggt, 0) || 1; return neu.map((w) => w / g); });
    leit.push(s);
  }
  return { m: m.slice(0, leit.length), leit };
}
/** Folgt der Preis der Sache j aus diesen Bons? */
export const bestimmt = (zeilen: readonly (readonly number[])[], j: number): boolean => zeilen.length > 0 && treppe(zeilen).leit.length === treppe([...zeilen, zeilen[0].map((_, k) => (k === j ? 1 : 0))]).leit.length;
/** ganze Zahlen, die auf allen Bons zusammen 0 ergeben, mit einem Anteil Eis; null = gibt es nicht */
function nullzeile(zeilen: readonly (readonly number[])[], n: number): number[] | null {
  const { m, leit } = treppe(zeilen);
  for (let f = 0; f < n; f++) {
    if (leit.includes(f)) continue;
    const mal = leit.reduce((a, s, i) => { const l = Math.abs(m[i][s]); return (a * l) / ggt(a, l); }, 1), v = Array.from({ length: n }, () => 0);
    v[f] = mal;
    leit.forEach((s, i) => { v[s] = (-m[i][f] * mal) / m[i][s]; });
    const g = v.reduce(ggt, 0) || 1;
    if (v[0]) return v.map((w) => w / g);
  }
  return null;
}
/** andere Preise, zu denen dieselben Bons passen: alle ab 20 Cent, das Eis höchstens 60 Cent anders, möglichst glatte Beträge */
export function andereListe(brett: BonsBrett, hangen: readonly number[]): number[] | null {
  const v = nullzeile(hangen.map((i) => brett.bons[i]), brett.preise.length);
  if (!v) return null;
  for (const glatt of [10, 5, 1]) for (let t = 60; t > 0; t--) for (const um of [t, -t]) {
    const q = brett.preise.map((p, k) => p + um * v[k]);
    if (Math.min(...q) >= 20 && Math.max(...q) <= 900 && Math.abs(um * v[0]) <= 60 && q.every((p) => p % glatt === 0)) return q;
  }
  return null;
}
const hangt = (v: Versuch): { brett: BonsBrett; bons: number[] } | null => (v.brett.art === "bons" && v.stand.art === "bons" ? { brett: v.brett, bons: v.stand.bons } : null);
/** Was die Bons über die Preise sagen: je Sache ein Preis (sicher), „?“ (offen) oder zwei Listen, wenn das Eis offen ist */
export function preislisten(brett: BonsBrett, bons: readonly number[]): { sicher: (number | null)[] } | { eine: number[]; andere: number[] } {
  const zeilen = bons.map((i) => brett.bons[i]), andere = bons.length && !bestimmt(zeilen, 0) ? andereListe(brett, bons) : null;
  if (andere) return andere[0] < brett.preise[0] ? { eine: andere, andere: brett.preise } : { eine: brett.preise, andere };
  return { sicher: brett.preise.map((p, j) => (bestimmt(zeilen, j) ? p : null)) };
}
export const bonText = (anzahl: readonly number[]): string => { const l = anzahl.flatMap((n, k) => (n ? [`${n} ${SACHEN[k][n === 1 ? 0 : 1]}`] : [])); return l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} und ${l[l.length - 1]}`; };
const buchstaben = (bons: readonly number[]) => bons.map(bonName).join(", ");
const ZAHLWORT = ["", "Ein Bon soll", "Zwei Bons sollen", "Drei Bons sollen", "Vier Bons sollen"];

knobelArt("bons", {
  leer: () => ({ art: "bons", bons: [] }),
  istStand: (w) => Array.isArray(w.bons) && w.bons.length <= 12 && w.bons.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < 12) && new Set(w.bons).size === w.bons.length,
  passt: (brett, s) => s.bons.length <= (brett.genau ?? brett.bons.length) && s.bons.every((i, k) => i < brett.bons.length && (k === 0 || s.bons[k - 1] < i)),
  fehlt: (brett, s) => (brett.genau !== undefined && s.bons.length < brett.genau ? `${ZAHLWORT[brett.genau]} hängen.` : s.bons.length ? null : "Häng zuerst Bons auf."),
  brettText: (brett) => `Kassenbons: ${brett.bons.map((b, i) => `${bonName(i)} (${bonText(b)}, ${euro(bonSumme(brett, i))} €)`).join("; ")}.`,
  standText: (_, s) => (s.bons.length ? `Es hängen: ${buchstaben(s.bons)}` : "kein Bon hängt"),
  nachbarn: (brett, l) => {
    const rest = brett.bons.map((_, i) => i).filter((i) => !l.bons.includes(i)), ordne = (b: number[]) => ({ art: "bons" as const, bons: [...b].sort((x, y) => x - y) });
    return [...l.bons.flatMap((weg) => rest.map((neu) => ordne([...l.bons.filter((b) => b !== weg), neu]))), ...(brett.genau ? [] : rest.map((neu) => ordne([...l.bons, neu])))];
  },
  teile: (s) => s.bons,
  verraet: (_, l, tipp) => l.bons.every((i) => new RegExp(`Bon ${bonName(i)}\\b`).test(tipp)),
  maengel: (brett) => (brett.bons.some((b) => b.length !== brett.preise.length) || brett.preise.length > 4 ? ["Bons: Es gibt nicht zu jeder Sache einen Preis."] : []),
});
/** Zahl der hängenden Bons */
knobelMessung("bons.anzahl", (v) => hangt(v)?.bons.length ?? null);
/** Der Eispreis folgt aus den Bons */
knobelRegel("bons.eis", (v) => {
  const h = hangt(v);
  if (!h) return "Die Bons fehlen.";
  const p = preislisten(h.brett, h.bons);
  return "eine" in p ? `Mit diesen Bons könnte ein Eis ${euro(p.eine[0])} € kosten, aber auch ${euro(p.andere[0])} €.` : p.sicher[0] === null ? "Diese Bons verraten den Preis für ein Eis nicht." : null;
});
/** Sonst folgt kein Preis */
knobelRegel("bons.nurEis", (v) => {
  const h = hangt(v), p = h && preislisten(h.brett, h.bons), j = p && "sicher" in p ? p.sicher.findIndex((w, k) => k > 0 && w !== null) : -1;
  return p && "sicher" in p && j > 0 ? `Diese Bons verraten auch den Preis für ${SACHEN[j][2]}, das sind ${euro(p.sicher[j]!)} €.` : null;
});
