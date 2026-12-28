// Brettart „kontrollflug“: parallele Rohre in einem Raum, eine Drohne fliegt von A nach B und berührt unterwegs einige davon. Gesucht ist der kürzeste
// Flug. Orte [x₁, x₂, x₃]: x₁ läuft längs der Rohre von 0 bis laenge, x₂ und x₃ liegen quer dazu.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import { FARBNAMEN } from "./art-schnur";
import type { V3 } from "./raum";

export type Rohr = [x2: number, x3: number];
export interface KontrollflugBrett { art: "kontrollflug"; laenge: number; A: V3; B: V3; rohre: Rohr[]; /** so viele Rohre berührt die Drohne */ beruehren: number }
/** Rohre in der Reihenfolge des Flugs, je mit der Marke ihres Treffpunkts */
export interface KontrollflugStand { art: "kontrollflug"; folge: [rohr: number, marke: number][] }
declare module "./typen" {
  interface BrettArten { kontrollflug: KontrollflugBrett }
  interface StandArten { kontrollflug: KontrollflugStand }
}

export const treffpunkte = (b: Pick<KontrollflugBrett, "A" | "B" | "rohre">, folge: KontrollflugStand["folge"]): V3[] => [b.A, ...folge.map(([r, x]): V3 => [x, ...b.rohre[r]]), b.B];
export const weglaenge = (l: readonly (readonly number[])[]): number => l.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((x, k) => x - l[i][k])), 0);
/** Abstände quer zu den Rohren, der Reihe nach von A bis B */
export const querwege = (b: Pick<KontrollflugBrett, "A" | "B" | "rohre">, rohre: readonly number[]): number[] => { const l = [b.A.slice(1), ...rohre.map((r) => b.rohre[r]), b.B.slice(1)]; return l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1])); };
/** alle Reihenfolgen mit so vielen Rohren, die quer kürzeste zuerst */
export function reihenfolgen(b: Pick<KontrollflugBrett, "A" | "B" | "rohre" | "beruehren">): { rohre: number[]; quer: number }[] {
  const out: { rohre: number[]; quer: number }[] = [], geh = (l: number[]) => { if (l.length === b.beruehren) out.push({ rohre: l, quer: querwege(b, l).reduce((x, y) => x + y, 0) }); else b.rohre.forEach((_, r) => { if (!l.includes(r)) geh([...l, r]); }); };
  geh([]);
  return out.sort((x, y) => x.quer - y.quer);
}
/** Länge des kürzesten Flugs: Klappt man die Flächen zwischen den Rohren flach, ist er eine Strecke */
export const kuerzester = (b: KontrollflugBrett): number => Math.hypot(b.B[0] - b.A[0], reihenfolgen(b)[0].quer);

const ganz = (n: unknown, bis: number): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= bis, ZAHL = ["kein", "ein", "zwei", "drei", "vier"];
knobelArt("kontrollflug", {
  leer: () => ({ art: "kontrollflug", folge: [] }),
  istStand: (w) => Array.isArray(w.folge) && w.folge.length <= 4 && w.folge.every((f) => Array.isArray(f) && f.length === 2 && ganz(f[0], 3) && ganz(f[1], 60)),
  passt: (b, s) => s.folge.length <= b.beruehren && s.folge.every(([r, x], i) => r < b.rohre.length && x <= b.laenge && !s.folge.slice(0, i).some((f) => f[0] === r)),
  fehlt: (b, s) => {
    const n = s.folge.length;
    if (n === b.beruehren) return null;
    if (!n) return "Die Drohne berührt noch kein Rohr.";
    const ohne = b.rohre.flatMap((_, i) => (s.folge.some((f) => f[0] === i) ? [] : [i]));
    return b.beruehren === b.rohre.length && ohne.length === 1 ? `Das ${FARBNAMEN[ohne[0]]}e Rohr hat noch keinen Treffpunkt.` : `Die Drohne berührt erst ${n} ${n === 1 ? "Rohr" : "Rohre"}. Es sollen ${b.beruehren} sein.`;
  },
  brettText: (b) => `Raum mit ${b.rohre.length} parallelen Rohren der Länge ${b.laenge}. A liegt bei (${b.A.join(" | ")}), B bei (${b.B.join(" | ")}), die erste Koordinate läuft längs der Rohre. Quer dazu liegen ${b.rohre.map((r, i) => `${FARBNAMEN[i]} bei (${r.join(" | ")})`).join(", ")}. Die Drohne soll ${ZAHL[b.beruehren]} ${b.beruehren === 1 ? "Rohr" : "Rohre"} berühren.`,
  standText: (_, s) => s.folge.map(([r, x]) => `${FARBNAMEN[r]} bei Marke ${x}`).join(", dann ") || "gerade von A nach B",
  nachbarn: (b, l) => l.folge.flatMap(([r, x], i) => [x - 1, x + 1].filter((n) => n >= 0 && n <= b.laenge).map((n) => ({ ...l, folge: l.folge.map((f, k): [number, number] => (k === i ? [r, n] : f)) }))),
  teile: (s) => s.folge.map(([r, x]) => `${r}:${x}`),
  maengel: (b) => (b.rohre.length >= b.beruehren && b.rohre.length <= 4 && new Set([b.A[0], b.B[0]]).size === 2 && [b.A[0], b.B[0]].every((x) => x === 0 || x === b.laenge) ? [] : ["Kontrollflug: A und B an den Enden der Rohre, höchstens vier Rohre"]),
});
/** kürzester Flug mit diesen Rohren in dieser Reihenfolge, Treffpunkte auf den Marken */
export function kuerzesterMit(b: KontrollflugBrett, rohre: readonly number[]): number {
  const q = querwege(b, rohre), marken = Array.from({ length: b.laenge + 1 }, (_, x) => x);
  let bis = marken.map((x) => Math.hypot(x - b.A[0], q[0]));
  for (const w of q.slice(1, -1)) bis = marken.map((x) => Math.min(...marken.map((y) => bis[y] + Math.hypot(x - y, w))));
  return Math.min(...marken.map((x) => bis[x] + Math.hypot(b.B[0] - x, q.at(-1)!)));
}
/** So kurz wie möglich. Die Meldung nennt keine Länge, sonst könnte man sich herantasten. Sie sagt nur, ob es an den Rohren oder an den Treffpunkten liegt. */
knobelRegel("kontrollflug.kurz", (v) => {
  const b = v.brett as unknown as KontrollflugBrett, { folge } = v.stand as unknown as KontrollflugStand, l = weglaenge(treffpunkte(b, folge)), alle = b.beruehren === b.rohre.length;
  if (l <= kuerzester(b) + 1e-6) return null;
  return l <= kuerzesterMit(b, folge.map((f) => f[0])) + 1e-6
    ? `Kürzer geht es nur ${b.beruehren === 1 ? "an einem anderen Rohr" : alle ? "in einer anderen Reihenfolge" : "mit anderen Rohren oder in anderer Reihenfolge"}.`
    : `Schon ${b.beruehren === 1 ? "an diesem Rohr" : alle ? "in dieser Reihenfolge" : "mit diesen Rohren in dieser Reihenfolge"} geht es noch kürzer.`;
});
