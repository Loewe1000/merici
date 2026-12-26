// Löser hinter den Tipps: ein guter Zug aus dem jetzigen Stand. Reine Funktion, sieht nur, was auch das Kind sieht (das nächste Teil nur mit voraus).
import { antworten, kopie, lege, loese, sieger, zuege } from "./regeln.js";

/**
 * p: Partie, das Kind ist dran. verlauf: bisherige Züge [{ vor, zug }], nur für den Fehler im Rätsel nötig.
 * verraten: Ecken (kennung), die ein Tipp schon gezeigt hat, im Duell in dieser Partie, im Rätsel in allen Versuchen zusammen.
 * Mehr als HOECHSTENS gibt es nicht (satt), die Ecke findet das Kind dann selbst. Im Rätsel bleibt das Teil.
 * Im Duell bleibt, wonach man rechnen kann: paar (zwei Teile, an einem ist die Ecke), soll (so viel muss frei bleiben) oder warnung ({ w, teil }: so viel darf nicht frei bleiben).
 * art: „raetsel“ (anzahl: Teile für diese Blüte) | „aus“ (nr, w: der Zug, nach dem es nicht mehr aufging)
 *      „zu“ (macht eine Blüte voll) | „baut“ (Rest passt zum nächsten Teil) | „sicher“ (Rudi kann danach nichts voll machen) | „heikel“
 */
export function tippFuer(p, verlauf = [], verraten = []) {
  const t = p.lage.allein ? imRaetsel(p, verlauf) : imDuell(p);
  if (!t || t.art === "aus") return t;
  // im Duell gilt eine Ecke nur für diesen Zug, denn die Plätze werden neu belegt
  const kennung = [p.lage.allein ? "" : p.zug, t.platz, t.ecke].join(),
    satt = verraten.length >= HOECHSTENS && !verraten.includes(kennung);
  return { ...t, kennung, satt: t.letztes || satt, ...(satt && !p.lage.allein && rechenhilfe(p, t)) };
}
/** Was der Tipp im Duell statt der Ecke nennt. Ohne diese Grenze gewann, wer jedem Tipp folgt, ohne etwas zu rechnen */
function rechenhilfe(p, t) {
  if (t.art === "zu") {
    const n = p.auslage.length,
      auch = Array.from({ length: n - 1 }, (_, i) => (t.platz + 1 + i) % n).find((i) => p.auslage[i]);
    return { paar: auch === undefined ? null : [t.platz, auch].sort() };
  }
  if (t.art === "baut") return { soll: t.frei - t.w };
  if (t.art !== "sicher") return {};
  const dort = zuege(p).filter((m) => m.b === t.b && bewerte(p, m).gefahr),
    schlecht = dort.find((m) => m.art === "liegt");
  if (!schlecht) return { frei30: !!dort.length };
  const { w, teil } = antworten(p, schlecht).find((a) => a.w === schlecht.frei);
  return { warnung: { w, teil } };
}
export const HOECHSTENS = 2;
function imRaetsel(p, verlauf) {
  const weg = loese(p, p.lage.allein - p.gebraucht);
  if (!weg) return bruch(p, verlauf);
  const je = p.blueten.map((_, b) => weg.filter((z) => z.b === b).sort((x, y) => y.w - x.w)),
    b = je.map((_, i) => i).filter((i) => je[i].length)
      .sort((i, k) => je[i].length - je[k].length || p.blueten[i].frei - p.blueten[k].frei)[0],
    z = je[b][0];
  return {
    art: "raetsel",
    anzahl: je[b].length,
    letztes: weg.length === 1,
    ...zug(p, z),
  };
}
/** Der erste Zug, nach dem es nicht mehr aufgeht */
export function bruch(p, verlauf) {
  let nr = 0;
  while (nr < verlauf.length - 1 && loese(verlauf[nr + 1].vor, p.lage.allein - nr - 1)) nr++;
  return { art: "aus", nr: nr + 1, w: verlauf[nr]?.zug.w };
}
function imDuell(p) {
  const alle = zuege(p);
  if (!alle.length) return null;
  const zu = alle.filter((m) => m.art === "zu"),
    beste = (zu.length ? zu : alle).map((m) => ({ m, ...bewerte(p, m) })).reduce((a, b) => (b.wert > a.wert ? b : a)),
    { m, gefahr } = beste,
    baut = !!p.naechstes && m.art === "liegt" && p.naechstes.w.includes(m.frei);
  return { art: m.art === "zu" ? "zu" : gefahr ? "heikel" : baut ? "baut" : "sicher", ...zug(p, m) };
}
/** Unter gleich großen Ecken lieber eine mit Zahl */
function zug(p, { platz, ecke, b, w }) {
  const teil = p.auslage[platz];
  return { b, frei: p.blueten[b].frei, platz, ecke: teil.zeigt.find((e) => teil.w[e] === w) ?? ecke, w, teil };
}
/** Kann Rudi danach etwas voll machen, und wie oft könnte das Kind im Zug darauf? */
function bewerte(p, m) {
  const q = kopie(p);
  lege(q, "ich", m.platz, m.ecke, m.b);
  if (sieger(q)) return { wert: 1000, gefahr: 0 };
  const seine = zuege(q),
    gefahr = seine.filter((x) => x.art === "zu").length;
  if (gefahr) return { wert: (q.punkte.rudi ? -200 : -100) - gefahr / 10, gefahr };
  if (q.naechstes) q.auslage[m.platz] = q.naechstes;
  const liegt = seine.filter((x) => x.art === "liegt");
  let chance = 0;
  for (const x of liegt) chance += kannSchliessen(q, x);
  return { wert: chance / (liegt.length || 1) - (m.art === "welkt" ? 0.2 : 0), gefahr };
}
/** Fände das Kind nach Rudis Zug x eine Ecke, die genau passt? */
function kannSchliessen(q, x) {
  const frei = q.blueten.flatMap((b, k) => (b.wem ? [] : [k === x.b ? x.frei : b.frei]));
  return q.auslage.some((t, i) => t && i !== x.platz && t.w.some((w) => frei.includes(w))) ? 1 : 0;
}
