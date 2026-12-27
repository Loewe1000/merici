// Form „saege“ des Zahlenbretts: eine Stange in Stücke sägen, alle Stücke zusammen sind so lang wie die Stange (vorrat). Nach „Prüfen“ wird jede Auswahl
// von drei Stücken zum Dreieck geklappt.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelRegel, type Versuch } from "./regeln";
import type { Stand } from "./typen";

declare module "./typen" { interface ZahlenFormen { saege: true } }

export interface Dreier { /** der Größe nach */ seiten: [number, number, number]; /** Nummern der Stücke */ stuecke: [number, number, number]; geht: boolean }
export const laengenVon = (stand: Stand): number[] => (stand.art === "zahlen" ? stand.texte.map((t) => feldZahl(t) ?? 0) : []);
/** alle Auswahlen von drei Stücken; zwei zusammen müssen länger sein als das dritte */
export function dreier(laengen: readonly number[]): Dreier[] {
  const aus: Dreier[] = [], n = laengen.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const stuecke = [i, j, k].sort((a, b) => laengen[a] - laengen[b]) as Dreier["stuecke"], seiten = stuecke.map((s) => laengen[s]) as Dreier["seiten"];
    aus.push({ seiten, stuecke, geht: seiten[0] + seiten[1] > seiten[2] });
  }
  return aus.sort((a, b) => a.seiten[2] - b.seiten[2] || a.seiten[1] - b.seiten[1] || a.seiten[0] - b.seiten[0]);
}

knobelForm("zahlen", "saege", {
  fehlt: (brett, s) => { const rest = brett.vorrat!.summe - laengenVon(s).reduce((a, b) => a + b, 0); return rest > 0 ? `Es ${rest === 1 ? "ist" : "sind"} noch ${rest} cm übrig.` : null; },
  passt: (brett, s) => laengenVon(s).reduce((a, b) => a + b, 0) <= brett.vorrat!.summe,
  brettText: (brett) => `Stange, ${brett.vorrat!.summe} cm lang. ${brett.felder.length} Stücke, ganze Zentimeter${brett.felder.some((f) => f.fest) ? `, eins ist schon ${brett.felder.find((f) => f.fest)!.fest} cm lang` : ""}.`,
  standText: (_, s) => `Stücke ${s.texte.join(", ")}`,
  maengel: (brett) => (brett.vorrat && brett.felder.every((f, i) => f.stell === "stufen" && f.von === 1 && (f.fest !== undefined || brett.start?.[i] === "1")) ? [] : ["Säge: vorrat = Länge der Stange, Felder mit Stufen ab 1"]),
});

const lies = (v: Versuch) => laengenVon(v.stand);
knobelRegel("saege.verschieden", (v) => {
  const l = lies(v), doppelt = l.find((x, i) => l.indexOf(x) !== i), n = l.filter((x) => x === doppelt).length;
  return doppelt === undefined ? null : `${["", "", "Zwei", "Drei", "Vier", "Fünf"][n]} Stücke sind ${doppelt} cm lang. Alle sollen verschieden sein.`;
});
/** genau zahl Auswahlen ergeben ein Dreieck */
knobelRegel("saege.dreiecke", (v, d) => {
  const da = dreier(lies(v)).filter((x) => x.geht), soll = Number(d.zahl);
  if (da.length === soll) return null;
  if (soll === 0) return da.length === 1 ? `Aus ${da[0].seiten[0]}, ${da[0].seiten[1]} und ${da[0].seiten[2]} wird ein Dreieck. Es soll keins geben.` : `Es werden ${da.length} Dreiecke, zum Beispiel aus ${da[0].seiten[0]}, ${da[0].seiten[1]} und ${da[0].seiten[2]}. Es soll keins geben.`;
  return `${da.length === 0 ? "Es wird kein Dreieck" : da.length === 1 ? "Es wird ein Dreieck" : `Es werden ${da.length} Dreiecke`}. Gesucht sind ${soll}.`;
});
