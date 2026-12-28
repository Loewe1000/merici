// Brettart „huete“: drei Leute, jeder sieht nur die Hüte der beiden anderen. Zu jeder Ansicht legt man fest, was gerufen wird: Rot, Blau oder nichts.
// Ein Fall ist gewonnen, wenn mindestens einer seine Farbe richtig ruft und keiner falsch.
import { knobelArt } from "./arten";
import { bruch } from "./bruch";
import { kleineZahlen } from "./deckung";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface HueteBrett {
  art: "huete";
  namen: [string, string, string];
  /** mögliche Fälle; ein Fall ist 1·(erster rot) + 2·(zweiter rot) + 4·(dritter rot) */
  faelle: number[];
  /** festgelegte Kacheln: [Kachel, 0 nichts, 1 Rot, 2 Blau]; Kachel = 4·Person + Ansicht, Ansicht = 1·(erster anderer rot) + 2·(zweiter anderer rot) */
  fest?: [number, number][];
  /** Wahrscheinlichkeit für Rot je Person als [Zähler, Nenner]; fehlt: alle Fälle gleich wahrscheinlich */
  rot?: [number, number][];
  /** gewonnene Fälle bzw. gewonnenes Gewicht mindestens */
  ziel: number;
}
/** je Kachel 0 = nichts, 1 = Rot, 2 = Blau */
export interface HueteStand { art: "huete"; rufe: number[] }
declare module "./typen" { interface BrettArten { huete: HueteBrett } interface StandArten { huete: HueteStand } }

const ANDERE = [[1, 2], [0, 2], [0, 1]];
/** die beiden, die Person p sieht */
export const andere = (p: number): number[] => ANDERE[p];
/** welche Kachel Person p in diesem Fall vor sich hat */
export const kachelIm = (fall: number, p: number): number => 4 * p + ANDERE[p].reduce((v, q, i) => v + (((fall >> q) & 1) << i), 0);
/** gibt es die Ansicht überhaupt? */
export const kachelDa = (b: Pick<HueteBrett, "faelle">, k: number): boolean => b.faelle.some((f) => kachelIm(f, k >> 2) === k);
/** 1 = richtig gerufen, −1 = falsch, 0 = nichts */
export const rufIm = (rufe: readonly number[], fall: number, p: number): number => { const r = rufe[kachelIm(fall, p)]; return r === 0 ? 0 : (r === 1) === (((fall >> p) & 1) === 1) ? 1 : -1; };
export const fallGewonnen = (rufe: readonly number[], fall: number): boolean => { const r = [0, 1, 2].map((p) => rufIm(rufe, fall, p)); return r.includes(1) && !r.includes(-1); };
/** Gewicht eines Falls: 1 oder Zähler der Wahrscheinlichkeit */
export const gewicht = (b: HueteBrett, fall: number): number => (b.rot ? b.rot.reduce((g, [z, n], p) => g * ((fall >> p) & 1 ? z : n - z), 1) : 1);
/** alle Fälle zusammen */
export const gesamt = (b: HueteBrett): number => (b.rot ? b.rot.reduce((g, [, n]) => g * n, 1) : b.faelle.length);
export const gewonnen = (b: HueteBrett, rufe: readonly number[]): number => b.faelle.reduce((s, f) => s + (fallGewonnen(rufe, f) ? gewicht(b, f) : 0), 0);
export const hutBruch = (b: HueteBrett, g: number): string => { const [z, n] = bruch(g, gesamt(b)); return n === 1 ? `${z}` : `${z}/${n}`; };
/** alle Pläne, die das Ziel erreichen */
export function hueteLoesungen(b: HueteBrett): number[][] {
  const kacheln = Array.from({ length: 12 }, (_, k) => k), fest = new Map(b.fest), darf = gesamt(b) - b.ziel, out: number[][] = [], rufe = kacheln.map(() => 0);
  const g = Array.from({ length: 8 }, (_, f) => (b.faelle.includes(f) ? gewicht(b, f) : 0)), offen = kacheln.map((k) => b.faelle.filter((f) => kachelIm(f, 2) === k)), da = kacheln.map((k) => b.faelle.filter((f) => kachelIm(f, k >> 2) === k));
  // falsch, richtig: Fälle als Bits; nach der letzten Kachel eines Falls steht fest, ob ihn jemand gewinnt
  const geh = (k: number, falsch: number, richtig: number, verloren: number) => {
    if (verloren > darf) return;
    if (k === 12) { out.push([...rufe]); return; }
    for (const r of !da[k].length ? [0] : fest.has(k) ? [fest.get(k)!] : [0, 1, 2]) {
      let f = falsch, t = richtig, v = verloren;
      if (r) for (const fall of da[k]) { const bit = 1 << fall; if ((r === 1) === (((fall >> (k >> 2)) & 1) === 1)) t |= bit; else if (!(f & bit)) { f |= bit; v += g[fall]; } }
      for (const fall of offen[k]) if (!((f | t) & (1 << fall))) v += g[fall];
      rufe[k] = r; geh(k + 1, f, t, v);
    }
    rufe[k] = 0;
  };
  geh(0, 0, 0, 0);
  return out;
}

const von = (v: Versuch): [HueteBrett, number[]] => [v.brett as Brett as HueteBrett, (v.stand as HueteStand).rufe];
const RUF = ["nichts", "Rot", "Blau"], leer = (b: HueteBrett) => { const f = new Map(b.fest); return Array.from({ length: 12 }, (_, k) => f.get(k) ?? 0); };
const ansicht = (b: HueteBrett, k: number) => ANDERE[k >> 2].map((q, i) => `${b.namen[q]} ${(k >> i) & 1 ? "rot" : "blau"}`).join(", ");
export const ansichtText = ansicht;
knobelArt("huete", {
  leer: (b) => ({ art: "huete", rufe: leer(b) }),
  istStand: (w) => kleineZahlen(w.rufe, 2, 12),
  passt: (b, s) => { const f = new Map(b.fest); return s.rufe.length === 12 && s.rufe.every((r, k) => (f.has(k) ? r === f.get(k) : !r || kachelDa(b, k))); },
  fehlt: (b, s) => (s.rufe.every((r, k) => r === leer(b)[k]) ? (s.rufe.some(Boolean) ? "Bis jetzt stehen nur die festen Rufe da." : "Bis jetzt ruft niemand etwas.") : null),
  brettText: (b) => `Drei Leute: ${b.namen.join(", ")}. Jeder sieht nur die Hüte der beiden anderen. Mögliche Fälle (Hüte in dieser Reihenfolge): ${b.faelle.map((f) => [0, 1, 2].map((p) => ((f >> p) & 1 ? "r" : "b")).join("")).join(", ")}.${b.rot ? ` Rot kommt vor mit ${b.rot.map(([z, n], p) => `${z}/${n} bei ${b.namen[p]}`).join(", ")}.` : ""}${b.fest?.length ? ` Fest: ${b.fest.map(([k, r]) => `${b.namen[k >> 2]} bei ${ansicht(b, k)}: ${RUF[r]}`).join("; ")}.` : ""} Gewonnen werden sollen mindestens ${b.rot ? hutBruch(b, b.ziel) : `${b.ziel} von ${gesamt(b)} Fällen`}.`,
  standText: (b, s) => s.rufe.flatMap((r, k) => (r ? [`${b.namen[k >> 2]} bei ${ansicht(b, k)}: ${RUF[r]}`] : [])).join("; ") || "niemand ruft etwas",
  nachbarn: (b, l) => l.rufe.flatMap((r, k) => (r && !b.fest?.some(([f]) => f === k) ? [0, 3 - r].map((n) => ({ ...l, rufe: l.rufe.map((x, i) => (i === k ? n : x)) })) : [])),
  teile: (s) => s.rufe.map((r, k) => `${k}:${r}`),
  maengel: (b) => (!b.faelle.length || b.faelle.some((f) => f < 0 || f > 7) || b.ziel > gesamt(b) ? ["Hüte: Die Fälle oder das Ziel passen nicht."] : []),
});
/** oft genug gewonnen; stellen = [[Fall]] des ersten verlorenen */
knobelRegel("huete.gewonnen", (v) => {
  const [b, rufe] = von(v), ist = gewonnen(b, rufe);
  if (ist >= b.ziel) return null;
  const verloren = b.faelle.find((f) => !fallGewonnen(rufe, f))!;
  return { text: b.rot ? `Gewonnen wird mit ${hutBruch(b, ist)}, gesucht sind mindestens ${hutBruch(b, b.ziel)}.` : `Gewonnen ${ist === 1 ? "wird in 1" : `wird in ${ist}`} von ${gesamt(b)} Fällen, gesucht sind\u00a0${b.ziel}.`, stellen: [[verloren]] };
});
