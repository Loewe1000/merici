// Gedachte Kinder: So würde jemand die Anlage bauen, der … Nur für Tests und zum Aussuchen der Lagen.
import { KOFFER, alleAnlagen, rangliste, rechne, schwelle, tafel } from "./regeln.js";

const nach = (tag, wert) => Object.keys(tag.hunde).sort((x, y) => wert(tag.hunde[y]) - wert(tag.hunde[x])),
  einer = (h, b = "auf", s = "zu") => ({ "": h, b, s });

/** ohne Mathematik: immer dieselbe Lieblingsanlage */
export const LIEBLING = {
  /** der Hund, der den meisten Käse findet, und aufmachen, wo er bellt */
  spuernase: (tag) => einer(nach(tag, (q) => q[0] * 1000 - q[1])[0]),
  /** der Hund mit den wenigsten Fehlalarmen */
  genau: (tag) => einer(nach(tag, (q) => q[0] - q[1] * 1000)[0]),
  /** größter Unterschied zwischen beiden Quoten */
  abstand: (tag) => einer(nach(tag, (q) => q[0] - q[1])[0]),
  /** alles aufmachen */
  alles: (tag) => einer(Object.keys(tag.hunde)[0], "auf", "auf"),
  /** doppelt hält besser: zwei Hunde hintereinander, beide müssen bellen */
  doppelt(tag) {
    const [h, g] = nach(tag, (q) => q[0] - q[1]);
    return tag.zwei && g ? { "": h, b: g, s: "zu", bb: "auf", bs: "zu" } : einer(h);
  },
  /** hält „bellt bei 80 % der Käsekoffer“ für „80 % der verbellten Koffer sind Käse“ */
  verwechselt(tag) {
    const h = nach(tag, (q) => q[0] * 1000 - q[1])[0];
    return einer(h, tag.hunde[h][0] / 100 >= schwelle(tag) ? "auf" : "zu", 1 - tag.hunde[h][0] / 100 > schwelle(tag) ? "auf" : "zu");
  },
};

/** bestes Aufmachen oder Durchlassen für einen Ast mit k Käse und a anderen */
const wert = (tag, was, k, a) => (was === "auf" ? k * tag.lohn - (k + a) * tag.auf : -k * (tag.strafe ?? 0));
const lohntSich = (tag, k, a) => (wert(tag, "auf", k, a) > wert(tag, "zu", k, a) ? "auf" : "zu");
const einzeln = (tag, h) => {
  const t = tafel(tag.hunde[h], tag.kaese, KOFFER - tag.kaese);
  return einer(h, lohntSich(tag, t.bk, t.ba), lohntSich(tag, t.sk, t.sa));
};
/** rechnet richtig, ohne großen Plan: der beste einzelne Hund, danach für jeden Ast einzeln, ob ein zweiter Hund dort mehr bringt */
export function rechnet(tag) {
  let an = Object.keys(tag.hunde).map((h) => einzeln(tag, h)).sort((x, y) => rechne(tag, y).summe - rechne(tag, x).summe)[0];
  if (!tag.zwei) return an;
  for (const p of ["b", "s"]) {
    const gut = rechne(tag, an).summe,
      x = rangliste(tag).find((r) => r.anlage[""] === an[""] && r.anlage[p === "b" ? "s" : "b"] === an[p === "b" ? "s" : "b"]);
    if (x && x.wert > gut) an = x.anlage;
  }
  return an;
}
/** wie rechnet, aber jeder Wert ist um bis zu 15 % verrechnet */
export function rechnetUngenau(tag, z) {
  const schief = (x) => x * (0.85 + 0.3 * z.zahl()),
    t = { ...tag, hunde: Object.fromEntries(Object.entries(tag.hunde).map(([h, q]) => [h, q.map((x) => Math.min(100, schief(x)))])) };
  return rechnet(t);
}
export const plant = (tag) => rangliste(tag)[0].anlage;
export function raet(tag, z) {
  return z.wahl(alleAnlagen(tag));
}
