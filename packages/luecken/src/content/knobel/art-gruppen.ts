// Brettart „gruppen“: Kinder mit Quizpunkten in zwei oder drei Gruppen, der Durchschnitt jeder Gruppe steht am Zahlenstrahl. Man schickt Kinder in
// andere Gruppen. Mit kette zählt die Reihenfolge: jeder einzelne Wechsel muss beide Durchschnitte heben, sonst wird er nicht angenommen.
import { knobelArt } from "./arten";
import { bruch, vergleiche, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, zeig } from "./regeln";
import type { Stand } from "./typen";

export interface GruppenBrett { art: "gruppen"; gruppen: 2 | 3; /** je Kind Punkte und Gruppe am Anfang */ kinder: [punkte: number, gruppe: number][]; /** jeder Wechsel muss für sich gelten, ein Kind darf mehrmals wechseln */ kette?: true }
export type Wechsel = [kind: number, nach: number];
export interface GruppenStand { art: "gruppen"; zuege: Wechsel[] }
declare module "./typen" {
  interface BrettArten { gruppen: GruppenBrett }
  interface StandArten { gruppen: GruppenStand }
}

export const GRUPPEN = ["Rot", "Blau", "Gelb"] as const;
/** Gruppe jedes Kindes nach so vielen Zügen (fehlt = nach allen) */
export function wohnt(brett: GruppenBrett, zuege: readonly Wechsel[], bis = zuege.length): number[] {
  const wo = brett.kinder.map(([, g]) => g);
  for (const [kind, nach] of zuege.slice(0, bis)) wo[kind] = nach;
  return wo;
}
/** genauer Durchschnitt einer Gruppe; null = niemand da */
export function schnitt(brett: GruppenBrett, wo: readonly number[], g: number): Bruch | null {
  const da = brett.kinder.filter((_, i) => wo[i] === g);
  return da.length ? bruch(da.reduce((s, [p]) => s + p, 0), da.length) : null;
}
const gerundet = ([z, n]: Bruch, stellen: number): number => Math.round((z / n) * 10 ** stellen) / 10 ** stellen;
export const schnittText = (b: Bruch): string => zeig(gerundet(b, 1));
/** beide Durchschnitte so genau, dass man einen Unterschied auch sieht */
export function schnittPaar(a: Bruch, b: Bruch): [string, string] {
  let stellen = 1;
  while (stellen < 3 && vergleiche(a, b) !== 0 && gerundet(a, stellen) === gerundet(b, stellen)) stellen++;
  return [zeig(gerundet(a, stellen)), zeig(gerundet(b, stellen))];
}

/** Kind in eine Gruppe schicken: neuer Stand, oder ein Satz, warum das nicht geht */
export function schicke(brett: GruppenBrett, s: GruppenStand, kind: number, nach: number): GruppenStand | string {
  const wo = wohnt(brett, s.zuege), alt = wo[kind];
  if (alt === undefined || nach < 0 || nach >= brett.gruppen || alt === nach) return s;
  if (wo.filter((g) => g === alt).length === 1) return `In ${GRUPPEN[alt]} muss ein Kind bleiben.`;
  if (!brett.kette) {
    const rest = s.zuege.filter(([k]) => k !== kind);
    return { art: "gruppen", zuege: nach === brett.kinder[kind][1] ? rest : [...rest, [kind, nach] as Wechsel].sort((a, b) => a[0] - b[0]) };
  }
  const neu = wo.map((g, i) => (i === kind ? nach : g));
  for (const g of [alt, nach]) {
    const vorher = schnitt(brett, wo, g)!, nachher = schnitt(brett, neu, g)!, um = vergleiche(nachher, vorher), [a, b] = schnittPaar(vorher, nachher);
    if (um <= 0) return um === 0 ? `${GRUPPEN[g]} würde bei ${a} bleiben.` : `${GRUPPEN[g]} würde von ${a} auf ${b} fallen.`;
  }
  return { art: "gruppen", zuege: [...s.zuege, [kind, nach]] };
}
const gueltig = (brett: GruppenBrett, s: GruppenStand): boolean => {
  let bisher: GruppenStand = { art: "gruppen", zuege: [] };
  for (const [kind, nach] of s.zuege) { const neu = schicke(brett, bisher, kind, nach); if (typeof neu === "string" || neu === bisher) return false; bisher = neu; }
  return JSON.stringify(bisher) === JSON.stringify(s);
};
const zugText = (brett: GruppenBrett, s: GruppenStand): string => {
  const wo = wohnt(brett, []);
  return s.zuege.map(([kind, nach]) => { const von = wo[kind]; wo[kind] = nach; return `${brett.kinder[kind][0]} von ${GRUPPEN[von]} nach ${GRUPPEN[nach]}`; }).join(", ");
};

knobelArt("gruppen", {
  leer: () => ({ art: "gruppen", zuege: [] }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 40 && w.zuege.every((z) => Array.isArray(z) && z.length === 2 && z.every((x) => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 30)),
  passt: (brett, s) => s.zuege.every(([kind, nach]) => kind < brett.kinder.length && nach < brett.gruppen) && gueltig(brett, s),
  fehlt: (_, s) => (s.zuege.length ? null : "Schick zuerst ein Kind in eine andere Gruppe."),
  brettText: (brett) => `Gruppen mit Quizpunkten: ${GRUPPEN.slice(0, brett.gruppen).map((name, g) => `${name} ${brett.kinder.filter(([, h]) => h === g).map(([p]) => p).join(", ")}`).join("; ")}.${brett.kette ? " Jeder Wechsel muss beide Durchschnitte heben." : ""}`,
  standText: (brett, s) => zugText(brett, s) || "niemand hat gewechselt",
  nachbarn: (brett, l) => [
    ...l.zuege.map((_, i) => ({ art: "gruppen" as const, zuege: l.zuege.filter((_, k) => k !== i) })),
    ...(brett.kette ? [] : l.zuege.flatMap((_, i) => brett.kinder.flatMap(([, h], kind): GruppenStand[] => (l.zuege.some(([k]) => k === kind) ? [] : [{ art: "gruppen", zuege: l.zuege.map((z, k): Wechsel => (k === i ? [kind, (h + 1) % brett.gruppen] : z)).sort((a, b) => a[0] - b[0]) }])))),
  ],
  teile: (s) => s.zuege.map(String),
  maengel: (brett) => (brett.kinder.every(([p, g]) => p >= 0 && p <= 20 && g < brett.gruppen) ? [] : ["Gruppen: Punkte von 0 bis 20"]),
});

const vonStand = (v: { brett: { art: string }; stand: Stand }) => (v.stand.art === "gruppen" ? { brett: v.brett as GruppenBrett, zuege: v.stand.zuege } : null);
knobelMessung("gruppen.wechsel", (v) => vonStand(v)?.zuege.length ?? null);
/** Daten: zahl, hoechstens: true */
knobelRegel("gruppen.wechsel", (v, d) => {
  const n = vonStand(v)?.zuege.length ?? 0;
  return (d.hoechstens ? n <= Number(d.zahl) : n === d.zahl) ? null : `Es ${n === 1 ? "hat 1 Kind" : `haben ${n} Kinder`} gewechselt, es sollen ${d.hoechstens ? "höchstens" : "genau"} ${d.zahl} sein.`;
});
/** Jeder Durchschnitt ist höher als am Anfang; gemeldet wird die erste Gruppe, die nicht steigt */
knobelRegel("gruppen.steigen", (v) => {
  const s = vonStand(v);
  if (!s) return null;
  const vorher = wohnt(s.brett, []), jetzt = wohnt(s.brett, s.zuege);
  for (let g = 0; g < s.brett.gruppen; g++) {
    const a = schnitt(s.brett, vorher, g)!, b = schnitt(s.brett, jetzt, g)!, [x, y] = schnittPaar(a, b);
    if (vergleiche(b, a) <= 0) return `${GRUPPEN[g]}: vorher ${x}, jetzt ${y}. Der Durchschnitt soll steigen.`;
  }
  return null;
});
