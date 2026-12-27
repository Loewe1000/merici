// Torwand: eine Serie von Schüssen, Treffer oder daneben. Die Tafel zeigt nach jedem Schuss den Anteil der Treffer, gekürzt.
import { knobelArt } from "./arten";
import { bruch, bruchText } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface TorwandBrett { art: "torwand"; schuesse: number; /** Quoten „2/5“, die alle einmal auf der Tafel stehen sollen */ schilder: string[]; /** diese Quote darf nie auf der Tafel stehen */ verboten?: string }
/** je Schuss 1 = Treffer, 0 = daneben */
export interface TorwandStand { art: "torwand"; treffer: number[] }
declare module "./typen" { interface BrettArten { torwand: TorwandBrett } interface StandArten { torwand: TorwandStand } }

/** Tafel nach jedem Schuss: „0“, „1/3“, „1“ */
export function quoten(treffer: readonly number[]): string[] {
  let n = 0;
  return treffer.map((t, i) => bruchText(bruch((n += t), i + 1)));
}
/** Nummer des Schusses (ab 0), an dem jedes Schild zum ersten Mal passt; −1 = nie */
export const schildOrte = (brett: TorwandBrett, treffer: readonly number[]): number[] => { const tafel = quoten(treffer); return brett.schilder.map((s) => tafel.indexOf(s)); };

const lies = (v: Versuch) => ({ brett: v.brett as Brett as TorwandBrett, treffer: (v.stand as TorwandStand).treffer });

knobelArt("torwand", {
  leer: (b) => ({ art: "torwand", treffer: Array.from({ length: b.schuesse }, () => 0) }),
  istStand: (w) => Array.isArray(w.treffer) && w.treffer.length <= 30 && w.treffer.every((t) => t === 0 || t === 1),
  passt: (b, s) => s.treffer.length === b.schuesse,
  fehlt: (_, s) => (s.treffer.some(Boolean) ? null : "Tippe zuerst auf einen Schuss, dann trifft er."),
  brettText: (b) => `Torwand mit ${b.schuesse} Schüssen. Schilder: ${b.schilder.join(", ")}.${b.verboten ? ` Verboten: ${b.verboten}.` : ""}`,
  standText: (_, s) => { const da = s.treffer.flatMap((t, i) => (t ? [i + 1] : [])); return da.length ? `Treffer bei Schuss ${da.join(", ")}` : "kein Treffer"; },
  nachbarn: (_, l) => l.treffer.map((t, i) => ({ ...l, treffer: l.treffer.map((q, j) => (j === i ? 1 - t : q)) })),
  teile: (s) => s.treffer.map((t, i) => `${i}:${t}`),
  // nur wenn der Tipp sagt, welche Schüsse treffen; „kann nur nach 5 oder 10 Schüssen erscheinen“ nennt bloß die Nenner
  verraet: (_, l, tipp) => { if (!/triff|bei Schuss/i.test(tipp)) return false; const da: string[] = tipp.match(/\d+/g) ?? []; const soll = l.treffer.flatMap((t, i) => (t ? [String(i + 1)] : [])); return soll.length > 1 && soll.every((n) => da.includes(n)); },
});

/** jedes Schild stand einmal auf der Tafel */
knobelRegel("torwand.schilder", (v) => {
  const { brett, treffer } = lies(v), orte = schildOrte(brett, treffer), fehlt = brett.schilder.filter((_, i) => orte[i] < 0);
  if (!fehlt.length) return null;
  return fehlt.length === 1 ? `Das Schild ${fehlt[0]} stand nie auf der Tafel.` : `Die Schilder ${fehlt.slice(0, -1).join(", ")} und ${fehlt.at(-1)} standen nie auf der Tafel.`;
});
/** die verbotene Quote stand nie auf der Tafel; stellen = [[Nummer des Schusses ab 0]] */
knobelRegel("torwand.verboten", (v) => {
  const { brett, treffer } = lies(v), wo = brett.verboten ? quoten(treffer).indexOf(brett.verboten) : -1;
  return wo < 0 ? null : { text: `Nach Schuss ${wo + 1} steht ${brett.verboten} auf der Tafel. Das ist verboten.`, stellen: [[wo]] };
});
