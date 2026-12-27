// Brettart „gaertner“: ein Plan, an welchem Tag welcher Teich auf 1 m² Seerosen zurückgeschnitten wird. Jede Nacht wächst jeder Teich mit seinem Faktor.
import { knobelArt } from "./arten";
import { knobelRegel, zeig, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface TeichAngabe { /** m² */ groesse: number; /** Wachstum je Nacht */ faktor: number; /** Seerosen am Anfang in m² */ start: number }
export interface GaertnerBrett { art: "gaertner"; teiche: TeichAngabe[]; tage: number; /** Tag, an dem niemand schneidet (ab 1) */ frei?: number }
/** plan = je Tag die Nummer des Teichs ab 0; −1 = noch keiner (auch am freien Tag) */
export interface GaertnerStand { art: "gaertner"; plan: number[] }
declare module "./typen" {
  interface BrettArten { gaertner: GaertnerBrett }
  interface StandArten { gaertner: GaertnerStand }
}
export const TEICHNAMEN = ["A", "B", "C", "D"] as const;
export const wuchsText = (f: number): string => ({ 1.5: "wächst um die Hälfte", 2: "verdoppelt sich", 2.5: "wächst aufs 2,5-Fache", 3: "verdreifacht sich", 4: "vervierfacht sich" })[f] ?? `wächst aufs ${zeig(f)}-Fache`;

/** Bestände: davor[t] am Morgen von Tag t + 1, danach[t] nach dem Schnitt, nacht[t] nach der Nacht. Endet mit der Nacht, in der ein Teich zuwächst (voll = seine Nummer). */
export function verlauf(brett: GaertnerBrett, plan: readonly number[]): { tage: { davor: number[]; danach: number[]; nacht: number[] }[]; voll: number | null } {
  let da = brett.teiche.map((t) => t.start);
  const tage: { davor: number[]; danach: number[]; nacht: number[] }[] = [];
  for (let t = 0; t < brett.tage; t++) {
    const danach = da.map((m, i) => (plan[t] === i ? 1 : m)), nacht = danach.map((m, i) => m * brett.teiche[i].faktor);
    tage.push({ davor: da, danach, nacht });
    const voll = nacht.findIndex((m, i) => m >= brett.teiche[i].groesse);
    if (voll >= 0) return { tage, voll };
    da = nacht;
  }
  return { tage, voll: null };
}
/** Bestand für die Anzeige: ganze Zahlen ab 10, sonst eine Stelle; nie auf die Größe des Teichs gerundet, wenn er noch Platz hat */
export const bestand = (m: number, groesse: number): string => { const r = m >= 10 ? Math.round(m) : Math.round(m * 10) / 10; return zeig(m < groesse && r >= groesse ? Math.floor(m * 10) / 10 : r); };

const b = (v: Versuch) => v.brett as Brett as GaertnerBrett, plan = (v: Versuch) => (v.stand as GaertnerStand).plan;
const istFrei = (w: GaertnerBrett, t: number) => t + 1 === w.frei;
knobelArt("gaertner", {
  leer: (w) => ({ art: "gaertner", plan: Array(w.tage).fill(-1) }),
  istStand: (w) => Array.isArray(w.plan) && w.plan.length <= 14 && w.plan.every((t) => Number.isInteger(t) && (t as number) >= -1 && (t as number) < 4),
  passt: (w, s) => s.plan.length === w.tage && s.plan.every((t, i) => t < w.teiche.length && (!istFrei(w, i) || t === -1)),
  fehlt: (w, s) => { const t = s.plan.findIndex((p, i) => p < 0 && !istFrei(w, i)); return t < 0 ? null : s.plan.some((p) => p >= 0) ? `Für Tag ${t + 1} steht noch kein Teich im Plan.` : "Plane zuerst, welcher Teich wann dran ist."; },
  brettText: (w) => `${w.teiche.map((t, i) => `Teich ${TEICHNAMEN[i]}: ${t.groesse} m² groß, ${wuchsText(t.faktor)} jede Nacht, am Anfang ${t.start} m² Seerosen`).join(". ")}. Plan für ${w.tage} Tage.${w.frei ? ` An Tag ${w.frei} hat der Gärtner frei.` : ""}`,
  standText: (w, s) => s.plan.map((p, i) => (istFrei(w, i) ? "frei" : p < 0 ? "-" : TEICHNAMEN[p])).join(" "),
  nachbarn: (w, l) => l.plan.flatMap((p, i): GaertnerStand[] => (p < 0 ? [] : [{ art: "gaertner", plan: l.plan.map((q, j) => (j === i ? (p + 1) % w.teiche.length : q)) }])),
  teile: (s) => s.plan.map((p, i) => `${i}.${p}`),
  maengel: (w) => (w.teiche.some((t) => t.start >= t.groesse) ? ["Ein Teich ist schon am Anfang zu"] : []),
});
knobelRegel("gaertner.offen", (v) => {
  const { tage, voll } = verlauf(b(v), plan(v));
  return voll === null ? null : `In Nacht ${tage.length} wächst Teich ${TEICHNAMEN[voll]} zu. Dort ist nur Platz für ${b(v).teiche[voll].groesse} m² Seerosen.`;
});
