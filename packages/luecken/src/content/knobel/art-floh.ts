// Brettart „floh“: Sprünge fester Weite von Gitterpunkt zu Gitterpunkt, bis zum Haus oder im Kreis über alle Blumen zurück.
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { gitterOrt, laengenQuadrat, laengeText } from "./laengen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface FlohBrett {
  art: "floh"; xMax: number; yMax: number; start: Zelle; /** gleich start = Rundweg */ ziel: Zelle;
  /** Quadrat der Sprungweite */ quadrat: number; spruenge: number; pfuetzen: Zelle[]; blumen: Zelle[];
}
export interface FlohStand { art: "floh"; /** Landepunkte der Reihe nach, ohne den Start */ punkte: Zelle[]; /** angemerkte Punkte, zählen nie */ merk: Zelle[] }
declare module "./typen" {
  interface BrettArten { floh: FlohBrett }
  interface StandArten { floh: FlohStand }
}

export const FLOH_MERKPUNKTE = 40;
const dabei = (liste: readonly Punkt[], p: Punkt) => liste.some((q) => gleicherPunkt(p, q));
export const istRundweg = (b: FlohBrett): boolean => gleicherPunkt(b.start, b.ziel);
/** Erster Sprung (Nummer ab 0), der nicht gilt; null = alle gelten */
export function flohPatzer(b: FlohBrett, punkte: readonly Zelle[]): { i: number; art: "weite" | "pfuetze" | "zweimal"; text: string } | null {
  const weg = [b.start, ...punkte];
  for (let i = 0; i < punkte.length; i++) {
    const q = laengenQuadrat(weg[i], weg[i + 1]), hier = punkte[i], heim = i === b.spruenge - 1 && istRundweg(b) && gleicherPunkt(hier, b.start);
    if (q !== b.quadrat) return { i, art: "weite", text: `Der ${i + 1}. Sprung ist ${laengeText(q)} lang. Gesucht ist ${laengeText(b.quadrat)}.` };
    if (dabei(b.pfuetzen, hier)) return { i, art: "pfuetze", text: `Der ${i + 1}. Sprung endet in einer Pfütze.` };
    if (!heim && dabei(weg.slice(0, i + 1), hier)) return { i, art: "zweimal", text: `Der ${i + 1}. Sprung endet auf ${gitterOrt(hier)}. Dort war der Floh schon.` };
  }
  return null;
}
const blumenDa = (b: FlohBrett, punkte: readonly Zelle[]) => b.blumen.filter((p) => dabei(punkte, p)).length;

const punktliste = (w: unknown, viele: number): boolean => Array.isArray(w) && w.length <= viele && w.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 30));
const drin = (b: FlohBrett, [x, y]: Punkt) => x <= b.xMax && y <= b.yMax;
knobelArt("floh", {
  leer: () => ({ art: "floh", punkte: [], merk: [] }),
  istStand: (w) => punktliste(w.punkte, 12) && punktliste(w.merk, FLOH_MERKPUNKTE),
  passt: (b, s) => s.punkte.length <= b.spruenge && [...s.punkte, ...s.merk].every((p) => drin(b, p)),
  fehlt: (b, s) => (s.punkte.length === 0 ? "Tippe an, wo der Floh zuerst landet." : s.punkte.length < b.spruenge ? `Du hast ${s.punkte.length} ${s.punkte.length === 1 ? "Sprung" : "Sprünge"}. Gesucht sind ${b.spruenge}.` : null),
  brettText: (b) => `Gitter von (0|0) bis (${b.xMax}|${b.yMax}). Der Floh startet bei ${gitterOrt(b.start)}, das Haus steht ${istRundweg(b) ? "auch dort" : `bei ${gitterOrt(b.ziel)}`}.${b.blumen.length ? ` Blumen: ${b.blumen.map(gitterOrt).join(", ")}.` : ""}${b.pfuetzen.length ? ` Pfützen: ${b.pfuetzen.map(gitterOrt).join(", ")}.` : ""}`,
  standText: (_, s) => s.punkte.map(gitterOrt).join(" → ") || "leer",
  nachbarn: (b, l) => l.punkte.flatMap((p, i) => [[1, 0], [-1, 0], [0, 1]].flatMap(([dx, dy]) => { const q: Zelle = [p[0] + dx, p[1] + dy]; return q[0] >= 0 && drin(b, q) ? [{ ...l, punkte: l.punkte.map((r, k): Zelle => (k === i ? q : r)) }] : []; })),
  teile: (s) => s.punkte.map((p, i) => `${i} ${p}`),
  verraet: (_, l, tipp) => l.punkte.every((p) => tipp.includes(gitterOrt(p))),
});
const lies = (v: Versuch) => ({ b: v.brett as Brett as FlohBrett, punkte: (v.stand as FlohStand).punkte });
knobelMessung("floh.spruenge", (v) => lies(v).punkte.length);
knobelMessung("floh.blumen", (v) => { const { b, punkte } = lies(v); return blumenDa(b, punkte); });
knobelRegel("floh.weg", (v) => {
  const { b, punkte } = lies(v), patzer = flohPatzer(b, punkte);
  if (patzer) return patzer.text;
  if (!gleicherPunkt(punkte.at(-1), b.ziel)) return "Der letzte Sprung endet nicht am Haus.";
  const fehlen = b.blumen.length - blumenDa(b, punkte);
  return fehlen ? `${["Eine Blume fehlt", "Zwei Blumen fehlen", "Alle drei Blumen fehlen"][fehlen - 1]} noch.` : null;
});
