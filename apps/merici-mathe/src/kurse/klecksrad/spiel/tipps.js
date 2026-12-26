// Tipps aus dem jetzigen Stand: Stufe 2 nennt Steine, die zusammenpassen, Stufe 3 einen Teil der Rechnung. Rein, ohne DOM.
import * as R from "./regeln.js";

/** Was der nächste gute Lauf färbt, je Klecks: { e, gruppen: [[{ stein, runde }]] } oder null (nicht mehr zu schaffen) */
export function plan(lage, stand) {
  const folge = R.loese(lage, stand);
  if (!folge?.length) return null;
  // der Lauf, der am meisten färbt, zuerst
  const wert = (e) => R.rolle(lage, stand, e).neu.length,
    e = folge.reduce((a, b) => (wert(b) > wert(a) ? b : a)),
    q = R.rolle(lage, stand, e),
    gruppen = e.winkel.map((_, k) => q.drucke.filter((p) => p.klecks === k).flatMap((p) => p.neu.map((stein) => ({ stein, runde: p.runde }))));
  return { e, gruppen: gruppen.filter((g) => g.length), rest: folge.length };
}
