// Form „herde“ des Zahlenbretts: eine Herde Kamele, dazu geliehene, wird auf drei oder vier Kinder verteilt. Erstes Feld = Größe der Herde (evtl. fest),
// danach je Kind der Nenner eines Bruchs 1/☐. Verteilt wird erst nach „Prüfen“.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface HerdeAngabe { geliehen: number; /** Grenzen für die Herde, wenn man sie wählt */ von?: number; bis?: number; /** kein Kind darf die Hälfte bekommen */ ohneHaelfte?: true }
declare module "./typen" {
  interface ZahlenFormen { herde: true }
  interface ZahlenBrett { herde?: HerdeAngabe }
}

/** Herde (ohne geliehene), Nenner und wie viele Kamele jedes Kind bekäme (null = geht nicht auf oder leer) */
export function verteilung(brett: ZahlenBrett, stand: Stand) {
  const w = stand.art === "zahlen" ? stand.texte.map(feldZahl) : [], [herde, ...nenner] = w, alle = herde === null ? null : herde + brett.herde!.geliehen;
  const teile = nenner.map((k) => (alle !== null && k && alle % k === 0 ? alle / k : null));
  return { herde, nenner, alle, teile, summe: teile.reduce<number>((a, b) => a + (b ?? 0), 0) };
}
const kamele = (n: number) => `${n} ${n === 1 ? "Kamel" : "Kamele"}`;

knobelForm("zahlen", "herde", {
  brettText: (brett) => { const h = brett.herde!, f = brett.felder; return `Kamele: ${f[0].fest ? `Herde ${f[0].fest}` : `Herde wählbar, ${h.von} bis ${h.bis}`}, dazu ${h.geliehen} geliehen. ${f.length - 1} Kinder bekommen je einen Teil 1/☐ von allen${f.slice(1).some((x) => x.fest) ? `, fest ist ${f.slice(1).flatMap((x, i) => (x.fest ? [`Kind ${i + 1}: 1/${x.fest}`] : [])).join(", ")}` : ""}.`; },
  standText: (_, s) => `Herde ${s.texte[0] || "?"}, Teile ${s.texte.slice(1).map((t) => `1/${t || "?"}`).join(", ")}`,
  maengel: (brett) => (brett.herde && brett.felder.length >= 4 && brett.felder.slice(1).every((f) => f.von === 2) ? [] : ["Herde: erstes Feld die Herde, danach mindestens drei Nenner ab 2"]),
});

/** Verschiedene Teile, alle gehen auf, übrig bleiben genau die geliehenen. stellen = [[Feld], …] */
knobelRegel("herde.teile", (v) => {
  const brett = v.brett as ZahlenBrett, { geliehen, von, bis, ohneHaelfte } = brett.herde!, { herde, nenner, alle, teile, summe } = verteilung(brett, v.stand), T = alle!;
  if (von !== undefined && (herde! < von || herde! > bis!)) return { text: `Zur Herde ${herde === 1 ? "gehört" : "gehören"} ${kamele(herde!)}, gesucht sind ${von} bis ${bis}.`, stellen: [[0]] };
  const halb = ohneHaelfte ? nenner.indexOf(2) : -1;
  if (halb >= 0) return { text: "Ein Kind bekommt die Hälfte. Gesucht sind Teile, die kleiner sind.", stellen: [[halb + 1]] };
  const krumm = teile.indexOf(null);
  if (krumm >= 0) return { text: `${kamele(T)} lassen sich nicht in ${nenner[krumm]} gleiche Teile teilen.`, stellen: [[krumm + 1]] };
  const zwei = nenner.findIndex((k, i) => nenner.indexOf(k) < i);
  if (zwei >= 0) return { text: "Zwei Kinder bekommen denselben Teil. Gesucht sind verschiedene Teile.", stellen: [[nenner.indexOf(nenner[zwei]) + 1], [zwei + 1]] };
  if (summe > T) return `Zusammen wären das ${kamele(summe)}, da sind aber nur ${T}.`;
  const rest = T - summe;
  return rest === geliehen ? null : `Es ${rest === 0 ? "bleibt kein Kamel" : rest === 1 ? "bleibt 1 Kamel" : `bleiben ${rest} Kamele`} übrig, gesucht ${geliehen === 1 ? "ist genau 1" : `sind genau ${geliehen}`}.`;
});
