// Form „gluecksraeder“ des Zahlenbretts: zwei Glücksräder mit gleich großen Feldern beschriften, darunter das Säulenbild ihrer Summen. Felder: erst alle vom
// linken, dann alle vom rechten Rad. Drehen, Umordnen und (ohne feste Zahlen) Tauschen der Räder ändert nichts an den Säulen.
import { knobelForm } from "./arten";
import { feldZahl, imBereich } from "./brett";
import { knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface GluecksraederAngabe {
  /** Zahl der Felder links */
  links: number;
  /** gesuchte Säulen: [Summe, Anzahl], der Summe nach */
  saeulen: [number, number][];
  /** Ziel nur als gestrichelte Linie auf dieser Höhe (alle Summen gleich oft) */
  linie?: number;
  /** Räder, von denen die Säulen stammen; ihre Zahlen sind verboten */
  vorlage?: [number[], number[]];
}
declare module "./typen" {
  interface ZahlenFormen { gluecksraeder: true }
  interface ZahlenBrett { gluecksraeder?: GluecksraederAngabe }
}

/** Zahlen beider Räder; halb getippte und leere Felder = null */
export function raederVon(brett: ZahlenBrett, stand: Stand): [(number | null)[], (number | null)[]] {
  const w = stand.art === "zahlen" ? stand.texte.map((t, i) => { const z = feldZahl(t); return imBereich(brett.felder[i], z) ? z : null; }) : [], n = brett.gluecksraeder!.links;
  return [w.slice(0, n), w.slice(n)];
}
/** wie oft kommt jede Summe vor? */
export function summenZaehlen(links: readonly (number | null)[], rechts: readonly (number | null)[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const a of links) for (const b of rechts) if (a !== null && b !== null) m.set(a + b, (m.get(a + b) ?? 0) + 1);
  return m;
}

const radText = (r: readonly (number | null | undefined)[]) => r.map((x) => x ?? "_").join(" ");
knobelForm("zahlen", "gluecksraeder", {
  brettText: (brett) => {
    const g = brett.gluecksraeder!, fest = brett.felder.map((f) => (f.fest ? Number(f.fest) : null));
    return `Zwei Glücksräder beschriften (_ = Feld): links ${radText(fest.slice(0, g.links))}, rechts ${radText(fest.slice(g.links))}. ${g.vorlage ? `Vorlage: ${g.vorlage[0].join(" ")} und ${g.vorlage[1].join(" ")}. ` : ""}Gesuchte Säulen (Summe mal Anzahl): ${g.saeulen.map(([s, n]) => `${s} × ${n}`).join(", ")}.`;
  },
  standText: (brett, s) => { const n = brett.gluecksraeder!.links, r = (t: string[]) => t.map((x) => x || "_").join(" "); return `links ${r(s.texte.slice(0, n))}, rechts ${r(s.texte.slice(n))}`; },
  maengel: (brett) => { const g = brett.gluecksraeder; return g && g.saeulen.reduce((a, [, n]) => a + n, 0) === g.links * (brett.felder.length - g.links) ? [] : ["Glücksräder: alle Säulen zusammen sind so viele Fälle wie Paare aus zwei Feldern"]; },
});

const lies = (v: Versuch) => ({ brett: v.brett as ZahlenBrett, raeder: raederVon(v.brett as ZahlenBrett, v.stand) });
const form = (r: readonly (number | null)[]) => [...r].sort((a, b) => (a ?? 0) - (b ?? 0)).join();
/** andere Zahlen als auf den Rädern der Vorlage */
knobelRegel("gluecksraeder.anders", (v) => {
  const { brett, raeder } = lies(v), alt = brett.gluecksraeder!.vorlage?.map(form).sort().join("|");
  return alt === raeder.map(form).sort().join("|") ? "Das sind dieselben Zahlen wie oben. Gesucht sind andere." : null;
});
/** Die Säulen stimmen; stellen = [[Summe]] */
knobelRegel("gluecksraeder.saeulen", (v) => {
  const { brett, raeder } = lies(v), { saeulen, linie } = brett.gluecksraeder!, ist = summenZaehlen(...raeder), soll = new Map(saeulen), von = saeulen[0][0], bis = saeulen.at(-1)![0], faelle = raeder[0].length * raeder[1].length;
  const alle = [...new Set([...soll.keys(), ...ist.keys()])].sort((a, b) => a - b), melde = (s: number, text: string) => ({ text, stellen: [[s]] });
  const fremd = alle.find((s) => !soll.has(s)), falsch = alle.find((s) => (ist.get(s) ?? 0) !== (soll.get(s) ?? 0));
  if (fremd !== undefined && linie) return melde(fremd, `Die Summe ${fremd} kommt vor. Gesucht sind nur Summen von ${von} bis ${bis}.`);
  if (fremd !== undefined) return melde(fremd, `Die Summe ${fremd} kommt bei dir vor. In den grauen Säulen fehlt sie.`);
  if (falsch === undefined) return null;
  const n = ist.get(falsch) ?? 0;
  return melde(falsch, linie ? `Die Summe ${falsch} kommt ${n ? `in ${n} von ${faelle} Fällen` : "nicht"} vor, gesucht ${linie === 1 ? "ist 1 Fall" : `sind ${linie} Fälle`}.` : `Die Summe ${falsch} kommt ${n ? `${n}-mal` : "nicht"} vor, gesucht ist ${soll.get(falsch)}-mal.`);
});
