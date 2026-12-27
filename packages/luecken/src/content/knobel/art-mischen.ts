// Brettart „mischen“: ganze Krüge mit Sirup und Wasser in eine Schüssel oder in zwei Schüsseln kippen.
import { knobelArt } from "./arten";
import { draussen, faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface MischBrett {
  art: "mischen";
  /** Gläser Sirup und Gläser Wasser je Krug */
  kruege: [number, number][];
  /** eine Schüssel (Krüge dürfen stehen bleiben) oder zwei (alle Krüge werden verteilt) */
  schuesseln: 1 | 2;
  /** gesuchte Mischung: steht als Vergleichsglas daneben */
  rezept?: [number, number];
}
export interface MischStand { art: "mischen"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { mischen: MischBrett }
  interface StandArten { mischen: MischStand }
}

/** Gläser Sirup und Wasser in einer Schüssel */
export const mischung = (brett: MischBrett, krugNummern: readonly number[]): [number, number] => krugNummern.reduce<[number, number]>(([s, w], k) => [s + brett.kruege[k][0], w + brett.kruege[k][1]], [0, 0]);
const inhalt = ([s, w]: readonly [number, number]) => `${s} Sirup, ${w} Wasser`;

knobelArt("mischen", {
  leer: (brett) => ({ art: "mischen", faecher: Array.from({ length: brett.schuesseln }, () => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (brett, s) => faecherPassen(s, brett.schuesseln, brett.kruege.length),
  fehlt: (brett, s) => {
    const voll = draussen(s, brett.kruege.length).length;
    if (brett.schuesseln === 1) return s.faecher[0].length ? null : "Kippe zuerst einen Krug aus.";
    return voll ? (voll === 1 ? "Ein Krug ist noch voll." : `${voll} Krüge sind noch voll.`) : s.faecher.some((f) => !f.length) ? "Eine Schüssel ist noch leer." : null;
  },
  brettText: (brett) => `${brett.kruege.length} Krüge: ${brett.kruege.map(inhalt).join("; ")}. ${brett.schuesseln === 1 ? "Eine Schüssel." : "Zwei Schüsseln."} Krüge werden ganz ausgekippt.`,
  standText: (brett, s) => s.faecher.map((f, i) => `${brett.schuesseln === 2 ? `Schüssel ${i ? "rechts" : "links"}` : "Schüssel"}: ${f.map((k) => brett.kruege[k].join("|")).join(" + ") || "leer"}${f.length ? ` = ${inhalt(mischung(brett, f))}` : ""}`).join(" / "),
  nachbarn: (brett, l) => faecherNachbarn(l, brett.kruege.length),
  teile: faecherTeile,
});

const mengen = (v: Versuch): [number, number][] => { const { brett, stand } = v; return brett.art === "mischen" && stand.art === "mischen" ? stand.faecher.map((f) => mischung(brett, f)) : []; };
const glaeser = (n: number, was: string) => (n === 0 ? `kein ${was}` : n === 1 ? `1 Glas ${was}` : `${n} Gläser ${was}`);
/** Gläser in einer Schüssel. Daten: schuessel (ab 0), was: „sirup“ oder „wasser“ */
knobelMessung("mischen.menge", (v, d) => mengen(v)[Number(d.schuessel ?? 0)]?.[d.was === "wasser" ? 1 : 0] ?? null);
/** Die Schüssel hat genau die Mischung sirup : wasser */
knobelRegel("mischen.rezept", (v, d) => {
  const [s, w] = mengen(v)[0] ?? [0, 0], a = Number(d.sirup), b = Number(d.wasser);
  if (s * b === w * a && s + w > 0) return null;
  return `In der Schüssel sind ${glaeser(s, "Sirup")} und ${glaeser(w, "Wasser")}. ${a === b ? "Es soll gleich viel sein." : `Gesucht ist die Mischung ${a} : ${b}.`}`;
});
/** Beide Schüsseln haben dieselbe Mischung */
knobelRegel("mischen.gleich", (v) => {
  const [l, r] = mengen(v);
  return l && r && l[0] * r[1] === l[1] * r[0] ? null : `Links ist die Mischung ${l?.[0]} : ${l?.[1]}, rechts ${r?.[0]} : ${r?.[1]}. Das schmeckt nicht gleich.`;
});
