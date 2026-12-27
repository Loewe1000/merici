// Brettart „weide“: Kästchen einer Wiese färben, der Zaun stellt sich von selbst an den Rand der Weide. An der Mauer oben und am Wasser steht keiner.
// Ein oder zwei Weiden (Schafe, Ziegen); ein Zaun zwischen ihnen zählt einmal.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface WeideBrett {
  art: "weide"; spalten: number; zeilen: number; /** Kästchen mit Wasser (Nummern, Zeile für Zeile von oben) */ wasser: number[];
  /** Spalten, über denen eine Mauer steht (ab 0) */ mauer: number[]; /** so viele Stück Zaun gibt es */ zaun: number; /** 2 = Schafe und Ziegen */ herden: 1 | 2;
}
/** je Kästchen 0 = Wiese, 1 = Schafe, 2 = Ziegen */
export interface WeideStand { art: "weide"; farben: number[] }
declare module "./typen" {
  interface BrettArten { weide: WeideBrett }
  interface StandArten { weide: WeideStand }
}
export const TIERE = ["", "Schafe", "Ziegen"] as const;

type Feld = Pick<WeideBrett, "spalten" | "zeilen" | "wasser" | "mauer">;
/** Stück Zaun: von Ecke zu Ecke, innen = Kästchen der Weide, nach = Richtung nach außen */
export interface Stueck { von: [number, number]; bis: [number, number]; innen: number; nach: [number, number] }
/** alle nötigen Stücke Zaun, der Reihe nach rund um die Weide */
export function zaunVon({ spalten, zeilen, wasser, mauer }: Feld, farben: readonly number[]): Stueck[] {
  const nass = new Set(wasser), oben = new Set(mauer), offen: Stueck[] = [];
  farben.forEach((f, i) => {
    if (!f) return;
    const x = i % spalten, y = Math.floor(i / spalten);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as [number, number][]) {
      const nx = x + dx, ny = y + dy, draussen = nx < 0 || ny < 0 || nx >= spalten || ny >= zeilen, j = ny * spalten + nx;
      if (draussen ? ny < 0 && oben.has(x) : nass.has(j) || farben[j] === f || (farben[j] && j < i)) continue;
      offen.push({ von: [x + (dx > 0 || dy > 0 ? 1 : 0), y + (dy > 0 || dx < 0 ? 1 : 0)], bis: [x + (dx > 0 || dy < 0 ? 1 : 0), y + (dy > 0 || dx > 0 ? 1 : 0)], innen: i, nach: [dx, dy] });
    }
  });
  const reihe: Stueck[] = [];
  while (offen.length) {
    const ende = reihe.at(-1)?.bis, k = ende ? offen.findIndex((s) => s.von[0] === ende[0] && s.von[1] === ende[1]) : -1;
    // ohne Anschluss dort weiter, wo ein Zug beginnt
    const anfang = offen.findIndex((s) => !offen.some((q) => q.bis[0] === s.von[0] && q.bis[1] === s.von[1]));
    reihe.push(...offen.splice(k >= 0 ? k : Math.max(0, anfang), 1));
  }
  return reihe;
}
/** Zahl der Stücke, aus denen die Weide einer Farbe besteht */
export function stueckeVon(spalten: number, farben: readonly number[], farbe: number): number {
  const rest = new Set(farben.flatMap((f, i) => (f === farbe ? [i] : [])));
  let n = 0;
  while (rest.size) {
    n++;
    const start = rest.values().next().value!, stapel = [start];
    rest.delete(start);
    while (stapel.length) { const i = stapel.pop()!; for (const j of [i - spalten, i + spalten, i % spalten ? i - 1 : -1, i % spalten < spalten - 1 ? i + 1 : -1]) if (rest.delete(j)) stapel.push(j); }
  }
  return n;
}
export const anzahl = (farben: readonly number[], farbe: number): number => farben.filter((f) => f === farbe).length;

const b = (v: Versuch) => v.brett as Brett as WeideBrett, farben = (v: Versuch) => (v.stand as WeideStand).farben;
knobelArt("weide", {
  leer: (w) => ({ art: "weide", farben: Array(w.spalten * w.zeilen).fill(0) }),
  istStand: (w) => Array.isArray(w.farben) && w.farben.length <= 100 && w.farben.every((f) => f === 0 || f === 1 || f === 2),
  passt: (w, s) => s.farben.length === w.spalten * w.zeilen && s.farben.every((f) => f <= w.herden) && w.wasser.every((i) => !s.farben[i]),
  fehlt: (w, s) => (w.herden === 1 ? (s.farben.some(Boolean) ? null : "Färbe zuerst eine Weide.") : !anzahl(s.farben, 1) ? "Die Schafe haben noch keine Weide." : anzahl(s.farben, 2) ? null : "Die Ziegen haben noch keine Weide."),
  brettText: (w) => `Wiese mit ${w.spalten} Spalten und ${w.zeilen} Zeilen. Mauer oben über ${w.mauer.length === w.spalten ? "der ganzen Breite" : `Spalte ${w.mauer.map((x) => x + 1).join(", ")}`}. Wasser: ${w.wasser.map((i) => `Zeile ${Math.floor(i / w.spalten) + 1} Spalte ${(i % w.spalten) + 1}`).join(", ") || "keins"}. Zaun: ${w.zaun} Stück.`,
  standText: (w, s) => Array.from({ length: w.zeilen }, (_, y) => s.farben.slice(y * w.spalten, (y + 1) * w.spalten).map((f, x) => (w.wasser.includes(y * w.spalten + x) ? "~" : f || ".")).join("")).join(" / "),
  nachbarn: (w, l) => l.farben.flatMap((f, i): WeideStand[] => (w.wasser.includes(i) ? [] : [{ art: "weide", farben: l.farben.map((g, j) => (j === i ? (f ? 0 : 1) : g)) }])).filter((s) => s.farben.some(Boolean)).slice(0, 12),
  teile: (s) => s.farben.flatMap((f, i) => (f ? [`${f}.${i}`] : [])),
  maengel: (w) => (w.wasser.some((i) => i < 0 || i >= w.spalten * w.zeilen) ? ["Wasser außerhalb der Wiese"] : []),
});
/** Kästchen einer Weide: { m: "weide.groesse", tier: 1 }; ohne tier die gemeinsame Größe (null, solange die Weiden verschieden sind) */
knobelMessung("weide.groesse", (v, d) => { const n = anzahl(farben(v), Number(d.tier ?? 1)); return d.tier === undefined && b(v).herden === 2 && n !== anzahl(farben(v), 2) ? null : n; });
/** „11 von 13“ */
knobelMessung("weide.zaun", (v) => zaunVon(b(v), farben(v)).length);
knobelRegel("weide.einstueck", (v) => {
  for (let f = 1; f <= b(v).herden; f++) { const n = stueckeVon(b(v).spalten, farben(v), f); if (n > 1) return b(v).herden === 1 ? `Deine Weide besteht aus ${n} Stücken, es soll ein Stück sein.` : `Die Weide der ${TIERE[f]} besteht aus ${n} Stücken, es soll ein Stück sein.`; }
  return null;
});
knobelRegel("weide.zaun", (v) => { const n = zaunVon(b(v), farben(v)).length; return n <= b(v).zaun ? null : `Du brauchst ${n} Stück Zaun, du hast nur ${b(v).zaun}.`; });
knobelRegel("weide.gleich", (v) => { const [s, z] = [1, 2].map((f) => anzahl(farben(v), f)); return s === z ? null : `Die Schafe haben ${s} Kästchen, die Ziegen ${z}. Beide sollen gleich viele haben.`; });
