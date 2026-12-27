// Brettart „huepfer“: ein Flummi hüpft über eine Zahlengerade. Man setzt seine Landestellen, ein Sprung von a nach b ist der Bogen y = (x − a) · (b − x).
// Mauern verlangen eine Mindesthöhe, Lampen lassen nur eine Höchsthöhe zu, Berühren ist erlaubt.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface HuepferBrett {
  art: "huepfer"; laenge: number; spruenge: number;
  /** [Stelle, nötige Höhe] */ mauern: [number, number][];
  /** [Stelle, erlaubte Höhe] */ lampen: [number, number][];
  /** alle Sprünge verschieden lang; die Längen stehen dann im Bild */ verschieden?: true;
}
/** Landestellen zwischen Start und Ziel, der Größe nach */
export interface HuepferStand { art: "huepfer"; stellen: number[] }
declare module "./typen" {
  interface BrettArten { huepfer: HuepferBrett }
  interface StandArten { huepfer: HuepferStand }
}

/** Sprünge [von, bis] von links nach rechts */
export const spruengeVon = (brett: HuepferBrett, stellen: readonly number[]): [number, number][] => [...stellen, brett.laenge].map((b, i) => [i ? stellen[i - 1] : 0, b]);
/** Höhe über der Stelle x, 0 bei einer Landung genau dort */
export const flughoehe = (spruenge: readonly (readonly [number, number])[], x: number): number => { const s = spruenge.find(([a, b]) => a <= x && x <= b); return s ? (x - s[0]) * (s[1] - x) : 0; };
export interface Zusammenstoss { was: "mauer" | "lampe"; x: number; hoehe: number; soll: number }
/** erstes Hindernis von links, an dem der Flug hängen bleibt */
export function ersterStoss(brett: HuepferBrett, stellen: readonly number[]): Zusammenstoss | null {
  const s = spruengeVon(brett, stellen);
  return [...brett.mauern.map(([x, soll]) => ({ was: "mauer" as const, x, soll, hoehe: flughoehe(s, x) })), ...brett.lampen.map(([x, soll]) => ({ was: "lampe" as const, x, soll, hoehe: flughoehe(s, x) }))]
    .filter((h) => (h.was === "mauer" ? h.hoehe < h.soll : h.hoehe > h.soll)).sort((a, b) => a.x - b.x)[0] ?? null;
}
/** die ersten zwei gleich langen Sprünge (Nummern ab 0) */
export function gleichLang(brett: HuepferBrett, stellen: readonly number[]): [number, number] | null {
  const l = spruengeVon(brett, stellen).map(([a, b]) => b - a);
  for (let j = 1; j < l.length; j++) { const i = l.indexOf(l[j]); if (i < j) return [i, j]; }
  return null;
}

knobelArt("huepfer", {
  leer: () => ({ art: "huepfer", stellen: [] }),
  istStand: (w) => Array.isArray(w.stellen) && w.stellen.length <= 10 && w.stellen.every((n, i, l) => Number.isInteger(n) && n > 0 && n <= 60 && (i === 0 || n > l[i - 1])),
  passt: (brett, s) => s.stellen.length < brett.spruenge && s.stellen.every((n) => n < brett.laenge),
  fehlt: (brett, s) => (s.stellen.length < brett.spruenge - 1 ? `${s.stellen.length ? `Es sind ${s.stellen.length + 1} Sprünge` : "Es ist 1 Sprung"}, es sollen ${brett.spruenge} sein.` : null),
  brettText: (b) => `Zahlengerade von 0 bis ${b.laenge}, ${b.spruenge} Sprünge${b.verschieden ? ", alle verschieden lang" : ""}. Mauern: ${b.mauern.map(([x, h]) => `bei ${x} mindestens ${h} hoch`).join("; ") || "keine"}. Lampen: ${b.lampen.map(([x, h]) => `bei ${x} höchstens ${h} hoch`).join("; ") || "keine"}.`,
  standText: (_, s) => (s.stellen.length ? `Landungen bei ${s.stellen.join(", ")}` : "leer"),
  nachbarn: (b, l) => l.stellen.flatMap((n, i) => [n - 1, n + 1].filter((m) => m > (i ? l.stellen[i - 1] : 0) && m < (l.stellen[i + 1] ?? b.laenge)).map((m) => ({ ...l, stellen: l.stellen.map((q, j) => (j === i ? m : q)) }))),
  teile: (s) => s.stellen,
  maengel: (b) => ([...b.mauern, ...b.lampen].every(([x]) => x > 0 && x < b.laenge) ? [] : ["Hüpfer: Ein Hindernis steht außerhalb der Strecke."]),
});

/** Kein Hindernis im Weg; mit brett.verschieden dazu alle Sprünge verschieden lang */
knobelRegel("huepfer.flug", (v: Versuch) => {
  const brett = v.brett as Brett as HuepferBrett, { stellen } = v.stand as HuepferStand, gleich = brett.verschieden ? gleichLang(brett, stellen) : null, s = ersterStoss(brett, stellen);
  if (gleich) { const [a, b] = spruengeVon(brett, stellen)[gleich[0]]; return `Die Sprünge ${gleich[0] + 1} und ${gleich[1] + 1} sind beide ${b - a} lang. Alle sollen verschieden sein.`; }
  if (!s) return null;
  return s.was === "mauer" ? `An der Mauer bei x = ${s.x} ist der Flummi ${s.hoehe} hoch, nötig sind ${s.soll}.` : `An der Lampe bei x = ${s.x} ist der Flummi ${s.hoehe} hoch, erlaubt sind höchstens ${s.soll}.`;
});
