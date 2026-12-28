// Brettart „windsprung“: Steine in einer Reihe, links der Frosch (Platz 0), rechts das Ufer (Platz laenge). An jedem Stein trägt der Wind den Sprung mit einer
// festen Wahrscheinlichkeit nach rechts, sonst nach links; eingestellt wird je Stein die Sprungweite. Chance und mittlere Sprungzahl kommen genau aus dem
// Gleichungssystem der erreichten Steine.
import { knobelArt } from "./arten";
import { alsZahl, type Bruch, bruch, bruchLesen, durch, EINS, mal, minus, NULL, plus, vergleiche } from "./bruch";
import { knapp } from "./knapp";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export interface WindsprungBrett { art: "windsprung"; laenge: number; start: number; /** hier ist Wasser statt Stein */ fehlend?: number[]; /** je Platz 0 bis laenge die Wahrscheinlichkeit nach rechts („2/3“), "" an Rand und Wasser */ rechts: string[]; /** mittlere Zahl der Sprünge mit anzeigen */ dauer?: true }
export interface WindsprungStand { art: "windsprung"; /** je Platz die Sprungweite, 0 an Rand und Wasser */ weiten: number[] }
declare module "./typen" {
  interface BrettArten { windsprung: WindsprungBrett }
  interface StandArten { windsprung: WindsprungStand }
}

export const steine = (b: WindsprungBrett): number[] => Array.from({ length: b.laenge - 1 }, (_, i) => i + 1).filter((i) => !b.fehlend?.includes(i));
/** Sprungweiten, bei denen beide Landeplätze Stein, Frosch oder Ufer sind */
export const weitenAn = (b: WindsprungBrett, i: number): number[] => Array.from({ length: Math.min(i, b.laenge - i) }, (_, k) => k + 1).filter((d) => !b.fehlend?.includes(i - d) && !b.fehlend?.includes(i + d));

export interface Aussicht { /** nur erreichte Steine: Chance aufs Ufer und mittlere Zahl der Sprünge von dort */ chance: Map<number, Bruch>; dauer: Map<number, Bruch> }
export function aussicht(b: WindsprungBrett, weiten: readonly number[]): Aussicht {
  const da: number[] = [], offen = [b.start];
  while (offen.length) { const i = offen.pop()!; if (i <= 0 || i >= b.laenge || da.includes(i)) continue; da.push(i); offen.push(i - weiten[i], i + weiten[i]); }
  // je Zeile: Unbekannte der erreichten Steine | Chance | Dauer
  const n = da.length, m = da.map((i, k): Bruch[] => {
    const zeile: Bruch[] = Array.from({ length: n + 2 }, (_, j) => (j === k || j === n + 1 ? EINS : NULL)), p = bruchLesen(b.rechts[i]) ?? NULL;
    for (const [ziel, w] of [[i + weiten[i], p], [i - weiten[i], minus(EINS, p)]] as [number, Bruch][]) { if (ziel === b.laenge) zeile[n] = plus(zeile[n], w); else if (ziel > 0) { const j = da.indexOf(ziel); zeile[j] = minus(zeile[j], w); } }
    return zeile;
  });
  for (let c = 0; c < n; c++) {
    const p = m.findIndex((z, r) => r >= c && z[c][0] !== 0);
    [m[c], m[p]] = [m[p], m[c]];
    const t = m[c][c];
    m[c] = m[c].map((x) => durch(x, t)!);
    m.forEach((z, r) => { const f = z[c]; if (r !== c && f[0]) m[r] = z.map((x, j) => minus(x, mal(f, m[c][j]))); });
  }
  return { chance: new Map(da.map((i, k) => [i, m[k][n]])), dauer: new Map(da.map((i, k) => [i, m[k][n + 1]])) };
}

knobelArt("windsprung", {
  leer: (b) => ({ art: "windsprung", weiten: b.rechts.map((_, i) => (i > 0 && i < b.laenge && !b.fehlend?.includes(i) ? weitenAn(b, i)[0] : 0)) }),
  istStand: (w) => Array.isArray(w.weiten) && w.weiten.length >= 3 && w.weiten.length <= 12 && w.weiten.every((x) => Number.isInteger(x) && x >= 0 && x <= 6),
  passt: (b, s) => s.weiten.length === b.laenge + 1 && s.weiten.every((w, i) => (i > 0 && i < b.laenge && !b.fehlend?.includes(i) ? weitenAn(b, i).includes(w) : w === 0)),
  fehlt: () => null,
  brettText: (b) => `Steinreihe: Platz 0 Frosch, Platz ${b.laenge} Ufer, Start auf Stein ${b.start}. ${steine(b).map((i) => `Stein ${i}: nach rechts mit ${b.rechts[i]}, Weite ${weitenAn(b, i).join(" oder ")}`).join("; ")}.${b.fehlend?.length ? ` Wasser statt Stein bei ${b.fehlend.join(", ")}.` : ""}`,
  standText: (b, s) => `Weiten ${steine(b).map((i) => `${i}: ${s.weiten[i]}`).join(", ")}`,
  nachbarn: (b, l) => [...aussicht(b, l.weiten).chance.keys()].flatMap((i) => weitenAn(b, i).filter((w) => w !== l.weiten[i]).map((w) => ({ art: "windsprung" as const, weiten: l.weiten.map((x, j) => (j === i ? w : x)) }))),
  teile: (s) => s.weiten.map((w, i) => `${i}: ${w}`),
  maengel: (b) => [...(b.laenge >= 4 && b.laenge <= 9 && b.rechts.length === b.laenge + 1 ? [] : ["Windsprung: 3 bis 8 Steine, zu jedem Platz eine Angabe."]), ...(steine(b).every((i) => weitenAn(b, i).length && bruchLesen(b.rechts[i])) ? [] : ["Windsprung: Von einem Stein geht kein Sprung, oder der Wind fehlt."])],
});

/** { r: "windsprung.chance", ziel: 21 }: mit mindestens so viel Prozent ans Ufer (ganze Zahl) */
knobelRegel("windsprung.chance", (v, d) => {
  const b = v.brett as Brett as WindsprungBrett, ziel = d.ziel as number, ist = aussicht(b, (v.stand as WindsprungStand).weiten).chance.get(b.start)!;
  return vergleiche(ist, bruch(ziel, 100)) >= 0 ? null : `Die Grille kommt mit ${knapp(100 * alsZahl(ist), ziel, 1)}\u00a0% ans Ufer, gesucht sind mindestens ${ziel}\u00a0%.`;
});
/** { r: "windsprung.dauer", hoechstens: 3.5 }: im Mittel höchstens so viele Sprünge (Vielfache von 0,5) */
knobelRegel("windsprung.dauer", (v, d) => {
  const b = v.brett as Brett as WindsprungBrett, ziel = d.hoechstens as number, ist = aussicht(b, (v.stand as WindsprungStand).weiten).dauer.get(b.start)!;
  return vergleiche(ist, bruch(Math.round(ziel * 10), 10)) <= 0 ? null : `Im Mittel braucht sie ${knapp(alsZahl(ist), ziel, 1)} Sprünge, höchstens ${knapp(ziel)} sollen es sein.`;
});
