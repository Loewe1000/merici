// Brettart „glasscheibe“: Gitter mit 27 Punkten (Koordinaten 0, 1, 2), darauf sitzen Vögel. Drei Punkte halten eine Glasscheibe, die in alle Richtungen
// weiterreicht. Alle Vögel sollen gleich weit von ihr entfernt sein. Mit alle sind sämtliche solche Scheiben gesucht; gefundene liegen im Stand bereit.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import { ebeneDurch, gleich3, istOrt, skalar, type Ebene3, type V, type V3 } from "./raum";

export type Halter = [V3, V3, V3];
export interface GlasscheibeBrett { art: "glasscheibe"; /** A, B, C … */ voegel: V3[]; /** alle Scheiben sind gesucht, so viele gibt es (steht nirgends) */ alle?: number }
export interface GlasscheibeStand { art: "glasscheibe"; /** höchstens drei, der älteste zuerst */ punkte: V3[]; /** schon gefundene Scheiben, je drei Punkte */ gefunden?: Halter[] }
declare module "./typen" {
  interface BrettArten { glasscheibe: GlasscheibeBrett }
  interface StandArten { glasscheibe: GlasscheibeStand }
}

export const GITTER: readonly V3[] = Array.from({ length: 27 }, (_, i): V3 => [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)]);
export const VOGEL = "ABCDEF";
/** Abstand mal |n|, mit Vorzeichen für die Seite */
export const seite = ({ n, d }: Ebene3, p: V): number => skalar(n, p) - d;
export const abstand = (e: Ebene3, p: V): number => Math.abs(seite(e, p)) / Math.hypot(...e.n);
export const gleichWeit = (e: Ebene3, voegel: readonly V3[]): boolean => { const w = voegel.map((p) => Math.abs(seite(e, p))); return w[0] > 0 && w.every((x) => x === w[0]); };
/** gleich für dieselbe Ebene, egal welche drei Punkte sie halten */
export const ebenenName = ({ n, d }: Ebene3): string => { const v = n.find((x) => x !== 0)! < 0 ? -1 : 1; return [...n, d].map((x) => x * v || 0).join(); };
export const weit = (x: number): string => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(2).replace(".", ","));
export interface Lage { e: Ebene3; /** die ersten drei Punkte, die sie festlegen */ halter: Halter; /** so viele Dreiergruppen legen sie fest */ wahlen: number }
let vorrat: Lage[] | null = null;
/** alle Ebenen, die drei Gitterpunkte festlegen */
export function ebenen(): readonly Lage[] {
  if (vorrat) return vorrat;
  const da = new Map<string, Lage>();
  for (let i = 0; i < 27; i++) for (let j = i + 1; j < 27; j++) for (let k = j + 1; k < 27; k++) {
    const halter: Halter = [GITTER[i], GITTER[j], GITTER[k]], e = ebeneDurch(...halter);
    if (!e) continue;
    const name = ebenenName(e), alt = da.get(name);
    if (alt) alt.wahlen++; else da.set(name, { e, halter, wahlen: 1 });
  }
  return (vorrat = [...da.values()]);
}

const ort = (p: V) => `(${p.join(" | ")})`;
const istPunkt = (p: unknown): boolean => istOrt(p, 0, 2), einmal = (l: readonly V3[]) => l.every((p, i) => !l.slice(0, i).some((q) => gleich3(p, q)));
const namen = (s: GlasscheibeStand) => (s.gefunden ?? []).map((h) => ebenenName(ebeneDurch(...h)!));
knobelArt("glasscheibe", {
  leer: () => ({ art: "glasscheibe", punkte: [] }),
  istStand: (w) => Array.isArray(w.punkte) && w.punkte.length <= 3 && w.punkte.every(istPunkt) && (w.gefunden === undefined || (Array.isArray(w.gefunden) && w.gefunden.length <= 12 && w.gefunden.every((h) => Array.isArray(h) && h.length === 3 && h.every(istPunkt)))),
  // in der Ablage liegen nur richtige Scheiben, keine zweimal
  passt: (b, s) => einmal(s.punkte) && (!s.gefunden?.length || (!!b.alle && s.gefunden.every((h) => { const e = ebeneDurch(...h); return !!e && gleichWeit(e, b.voegel); }) && new Set(namen(s)).size === s.gefunden.length)),
  fehlt: (_, s) => {
    const n = 3 - s.punkte.length, noch = s.gefunden?.length ? "nächste " : "";
    if (n) return n === 3 && noch ? "Setz drei Punkte für die nächste Scheibe." : `Für ${noch ? "die nächste" : "eine"} Scheibe ${n === 1 ? "fehlt noch 1 Punkt" : `fehlen noch ${n} Punkte`}.`;
    const e = ebeneDurch(...(s.punkte as Halter));
    return !e ? "Deine Punkte liegen auf einer Geraden. So ist noch keine Scheibe festgelegt." : namen(s).includes(ebenenName(e)) ? "Diese Scheibe hast du schon." : null;
  },
  brettText: (b) => `Gitter mit 27 Punkten, Koordinaten 0 bis 2. Vögel: ${b.voegel.map((p, i) => `${VOGEL[i]} ${ort(p)}`).join(", ")}. Drei Gitterpunkte halten eine Scheibe, die in alle Richtungen weiterreicht.`,
  standText: (_, s) => `${s.punkte.map(ort).join(", ") || "kein Punkt gesetzt"}${s.gefunden?.length ? `, dazu ${s.gefunden.length} gefunden` : ""}`,
  nachbarn: (_, l) => l.punkte.flatMap((p, i) => GITTER.filter((q) => p.reduce((s, x, k) => s + Math.abs(x - q[k]), 0) === 1 && !l.punkte.some((r) => gleich3(r, q))).map((q) => ({ ...l, punkte: l.punkte.map((r, k) => (k === i ? q : r)) }))),
  teile: (s) => s.punkte.map((p) => p.join("")),
  maengel: (b) => (b.voegel.length >= 4 && b.voegel.length <= 6 && einmal(b.voegel) ? [] : ["Glasscheibe: vier bis sechs Vögel auf verschiedenen Punkten"]),
});
/** Alle Vögel sind gleich weit von der Scheibe entfernt */
knobelRegel("glasscheibe.gleich", (v) => {
  const { voegel } = v.brett as unknown as GlasscheibeBrett, e = ebeneDurch(...((v.stand as unknown as GlasscheibeStand).punkte as Halter))!;
  if (gleichWeit(e, voegel)) return null;
  const w = voegel.map((p) => abstand(e, p)), nah = w.indexOf(Math.min(...w)), fern = w.indexOf(Math.max(...w)), drin = w.flatMap((x, i) => (x < 1e-9 ? [VOGEL[i]] : []));
  if (drin.length === voegel.length) return "Alle Vögel sitzen in der Scheibe.";
  const wer = drin.length > 1 ? `${drin.slice(0, -1).join(", ")} und ${drin.at(-1)} sitzen in der Scheibe` : drin.length ? `Vogel ${drin[0]} sitzt in der Scheibe` : `Vogel ${VOGEL[nah]} ist ${weit(w[nah])} entfernt`;
  return `${wer}, ${drin.length > 1 ? "" : "Vogel "}${VOGEL[fern]} ${drin.length ? "nicht" : weit(w[fern])}. Alle sollen gleich weit weg sein.`;
});
/** Alle Scheiben sind gefunden (steht hinter glasscheibe.gleich, mit weiter: true) */
knobelRegel("glasscheibe.alle", (v) => {
  const b = v.brett as unknown as GlasscheibeBrett, n = ((v.stand as unknown as GlasscheibeStand).gefunden?.length ?? 0) + 1;
  return n >= (b.alle ?? 1) ? null : n === 1 ? "Diese Scheibe stimmt. Es gibt noch mehr." : `Diese Scheibe stimmt auch. Du hast jetzt ${n}, und es gibt noch mehr.`;
});
