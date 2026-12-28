// Brettart „halteplan“: Karten aus einem gemischten Stapel aufdecken, rot nach rechts, schwarz nach unten. Im Feld steht der Punktestand, ein Stoppschild
// heißt: hier höre ich auf. Der Stand ist die Liste der Schilder (Feldnummern). Gerechnet wird genau, mit Brüchen.
import { knobelArt } from "./arten";
import { alsZahl, type Bruch, bruch, mal, NULL, plus, vergleiche } from "./bruch";
import { knapp } from "./knapp";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export interface HalteplanBrett { art: "halteplan"; rot: number; schwarz: number; /** Punkte je rote und je schwarze Karte */ punkte: [number, number]; /** eine Bombe im Stapel: Schluss mit 0 Punkten */ bombe?: true }
export interface HalteplanStand { art: "halteplan"; /** Felder r + s · (rot + 1), aufsteigend */ stopp: number[] }
declare module "./typen" {
  interface BrettArten { halteplan: HalteplanBrett }
  interface StandArten { halteplan: HalteplanStand }
}

export const feldZahlen = (b: HalteplanBrett, f: number): [r: number, s: number] => [f % (b.rot + 1), Math.floor(f / (b.rot + 1))];
export const punkteIn = (b: HalteplanBrett, f: number): number => { const [r, s] = feldZahlen(b, f); return r * b.punkte[0] + s * b.punkte[1]; };
export const letztesFeld = (b: HalteplanBrett): number => (b.rot + 1) * (b.schwarz + 1) - 1;
export const mitVorzeichen = (x: number): string => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : "0");

export interface Strom { /** so oft kommt man in jedes Feld */ da: Bruch[]; /** so oft kommt nach dem Feld die Bombe */ bombe: Bruch[]; mittel: Bruch }
/** Was wird aus dem Plan? Am letzten Feld ist immer Schluss. */
export function strom(b: HalteplanBrett, stopp: readonly number[]): Strom {
  const ende = letztesFeld(b), da: Bruch[] = Array.from({ length: ende + 1 }, (_, f) => (f ? NULL : [1, 1])), bombe: Bruch[] = da.map(() => NULL);
  let mittel = NULL;
  for (let f = 0; f <= ende; f++) {
    if (!da[f][0]) continue;
    if (f === ende || stopp.includes(f)) { mittel = plus(mittel, mal(da[f], [punkteIn(b, f), 1])); continue; }
    const [r, s] = feldZahlen(b, f), rot = b.rot - r, schwarz = b.schwarz - s, rest = rot + schwarz + (b.bombe ? 1 : 0);
    if (rot) da[f + 1] = plus(da[f + 1], mal(da[f], bruch(rot, rest)));
    if (schwarz) da[f + b.rot + 1] = plus(da[f + b.rot + 1], mal(da[f], bruch(schwarz, rest)));
    if (b.bombe) bombe[f] = mal(da[f], bruch(1, rest));
  }
  return { da, bombe, mittel };
}
/** bester Plan, vom letzten Feld zurückgerechnet: Wert je Feld und Wert, wenn man dort weitermacht */
export function besterPlan(b: HalteplanBrett): { stopp: number[]; weiter: Bruch[]; wert: Bruch[] } {
  const ende = letztesFeld(b), wert: Bruch[] = [], weiter: Bruch[] = [], stopp: number[] = [];
  for (let f = ende; f >= 0; f--) {
    const [r, s] = feldZahlen(b, f), rot = b.rot - r, schwarz = b.schwarz - s, rest = rot + schwarz + (b.bombe ? 1 : 0), hier = bruch(punkteIn(b, f));
    weiter[f] = f === ende ? hier : plus(rot ? mal(wert[f + 1], bruch(rot, rest)) : NULL, schwarz ? mal(wert[f + b.rot + 1], bruch(schwarz, rest)) : NULL);
    const halt = f !== ende && vergleiche(hier, weiter[f]) >= 0;
    wert[f] = halt ? hier : weiter[f];
    if (halt) stopp.unshift(f);
  }
  const { da } = strom(b, stopp);
  return { stopp: stopp.filter((f) => da[f][0]), weiter, wert };
}
export const feldName = (b: HalteplanBrett, f: number): string => { const [r, s] = feldZahlen(b, f); return `${r} rot und ${s} schwarz`; };

knobelArt("halteplan", {
  leer: () => ({ art: "halteplan", stopp: [] }),
  istStand: (w) => Array.isArray(w.stopp) && w.stopp.length <= 48 && w.stopp.every((f, i, alle) => Number.isInteger(f) && f >= 0 && f < 49 && (!i || f > (alle[i - 1] as number))),
  passt: (b, s) => s.stopp.every((f) => f < letztesFeld(b)),
  fehlt: () => null,
  brettText: (b) => `Gemischter Stapel: ${b.rot} rote Karten (je ${mitVorzeichen(b.punkte[0])}), ${b.schwarz} schwarze Karten (je ${mitVorzeichen(b.punkte[1])})${b.bombe ? ", eine Bombe" : ""}. Gitter mit ${b.rot + 1} mal ${b.schwarz + 1} Feldern: Rot führt nach rechts, Schwarz nach unten, im Feld steht der Punktestand.`,
  standText: (b, s) => (s.stopp.length ? `aufhören bei ${s.stopp.map((f) => feldName(b, f)).join("; ")}` : "nie aufhören"),
  nachbarn: (b, l) => Array.from({ length: letztesFeld(b) }, (_, f) => f).filter((f) => strom(b, l.stopp).da[f][0]).map((f) => ({ art: "halteplan" as const, stopp: l.stopp.includes(f) ? l.stopp.filter((x) => x !== f) : [...l.stopp, f].sort((x, y) => x - y) })),
  teile: (s) => s.stopp,
  maengel: (b) => (b.rot <= 5 && b.schwarz <= 5 && b.rot >= 1 && b.schwarz >= 1 ? [] : ["Halteplan: höchstens 5 rote und 5 schwarze Karten."]),
});

/** { r: "halteplan.mittel", ziel: 0.8 }: im Mittel mindestens so viele Punkte (ziel mit höchstens zwei Stellen nach dem Komma) */
knobelRegel("halteplan.mittel", (v, d) => {
  const ziel = d.ziel as number, ist = strom(v.brett as Brett as HalteplanBrett, (v.stand as HalteplanStand).stopp).mittel;
  return vergleiche(ist, bruch(Math.round(ziel * 100), 100)) >= 0 ? null : `Im Mittel hast du ${knapp(alsZahl(ist), ziel)} ${ist[0] === ist[1] ? "Punkt" : "Punkte"}, gesucht sind mindestens ${knapp(ziel)}.`;
});
