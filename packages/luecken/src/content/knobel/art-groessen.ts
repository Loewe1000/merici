// Brettart „groessen“: Dinge vom Atom bis zur Sonne in Sätze setzen („So viele Erbsen füllen eine Regentonne“). Jedes Ding zählt als Würfel, dessen
// Breite eine Zehnerpotenz in Metern ist. In der Reihe zählt der Unterschied der Hochzahlen einfach, auf der Grundfläche doppelt, im Raum dreifach.
import { knobelArt } from "./arten";
import { hochText } from "./art-potenzturm";
import { istPlaetze, leerePlaetze, plaetzeFrei, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export type SatzArt = "reihe" | "boden" | "raum";
export interface GroessenBrett {
  art: "groessen";
  /** Hochzahlen der Breite: −3 = Sandkorn, 9 = Sonne (DINGE) */
  dinge: number[];
  saetze: SatzArt[];
  /** Größe mit gewohnten Einheiten statt als Zehnerpotenz */
  einheiten?: true;
}
export interface GroessenStand { art: "groessen"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { groessen: GroessenBrett }
  interface StandArten { groessen: GroessenStand }
}

export interface Ding { name: string; mehrzahl: string; /** nominativ mit Artikel */ wer: string; wesfall: string; wenfall: string; breite: string }
const ding = (name: string, mehrzahl: string, form: "der" | "die" | "das", breite: string, wes?: string, wen = name): Ding => ({
  name, mehrzahl, breite, wer: `${form === "die" ? "eine" : "ein"} ${name}`, wesfall: `${form === "die" ? "einer" : "eines"} ${wes ?? name}`, wenfall: `${form === "der" ? "einen" : form === "die" ? "eine" : "ein"} ${wen}`,
});
const einzig = (name: string, mehrzahl: string, wer: string, wesfall: string, wenfall: string, breite: string): Ding => ({ name, mehrzahl, wer, wesfall, wenfall, breite });
export const DINGE: Readonly<Record<number, Ding>> = {
  [-10]: ding("Atom", "Atome", "das", "0,1 nm", "Atoms"), [-7]: ding("Virus", "Viren", "das", "100 nm"), [-6]: ding("Bakterie", "Bakterien", "die", "1 µm"), [-5]: ding("Blutzelle", "Blutzellen", "die", "10 µm"),
  [-4]: ding("Staubkorn", "Staubkörner", "das", "0,1 mm", "Staubkorns"), [-3]: ding("Sandkorn", "Sandkörner", "das", "1 mm", "Sandkorns"), [-2]: ding("Erbse", "Erbsen", "die", "1 cm"), [-1]: ding("Apfel", "Äpfel", "der", "10 cm", "Apfels"),
  0: ding("Regentonne", "Regentonnen", "die", "1 m"), 1: ding("Haus", "Häuser", "das", "10 m", "Hauses"), 2: ding("Kühlturm", "Kühltürme", "der", "100 m", "Kühlturms"), 3: ding("Berg", "Berge", "der", "1 km", "Bergs"),
  4: ding("Asteroid", "Asteroiden", "der", "10 km", "Asteroiden", "Asteroiden"), 5: ding("Kleinplanet", "Kleinplaneten", "der", "100 km", "Kleinplaneten", "Kleinplaneten"), 6: ding("Zwergplanet", "Zwergplaneten", "der", "1000 km", "Zwergplaneten", "Zwergplaneten"),
  7: einzig("Erde", "Erden", "die Erde", "der Erde", "die Erde", "10 000 km"), 8: einzig("Jupiter", "Jupiter", "der Jupiter", "des Jupiters", "den Jupiter", "100 000 km"), 9: einzig("Sonne", "Sonnen", "die Sonne", "der Sonne", "die Sonne", "1 Mio. km"),
};
export const FAKTOR: Readonly<Record<SatzArt, 1 | 2 | 3>> = { reihe: 1, boden: 2, raum: 3 };
/** Text zwischen den beiden Lücken */
export const MITTE: Readonly<Record<SatzArt, string>> = { reihe: "nebeneinander sind so breit wie", boden: "bedecken die Grundfläche", raum: "füllen" };
/** Ding in der hinteren Lücke im richtigen Fall */
export const hinten = (satz: SatzArt, d: Ding): string => (satz === "reihe" ? d.wer : satz === "boden" ? d.wesfall : d.wenfall);
/** Hochzahl der fehlenden Zahl je Satz; null = Satz noch nicht fertig */
export const anzahlen = (b: GroessenBrett, s: GroessenStand): (number | null)[] => b.saetze.map((art, i) => { const [vorn, dahinter] = [s.plaetze[2 * i], s.plaetze[2 * i + 1]]; return vorn === null || dahinter === null ? null : FAKTOR[art] * (b.dinge[dahinter] - b.dinge[vorn]); });
export const zehn = (n: number): string => `10${hochText(n)}`;
const gross = (t: string): string => t[0].toUpperCase() + t.slice(1), und = (l: string[]): string => `${l.slice(0, -1).join(", ")} und ${l.at(-1)}`;

knobelArt("groessen", {
  leer: (b) => ({ art: "groessen", plaetze: leerePlaetze(2 * b.saetze.length) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, 2 * b.saetze.length, b.dinge.length),
  fehlt: (_, s) => plaetzeFrei(s),
  brettText: (b) => `Dinge: ${b.dinge.map((n) => `${DINGE[n].name} (${b.einheiten ? DINGE[n].breite : `${zehn(n)} m`})`).join(", ")}. Sätze: ${b.saetze.map((a) => `So viele _ ${MITTE[a]} _`).join("; ")}`,
  standText: (b, s) => b.saetze.map((a, i) => { const [x, y] = [s.plaetze[2 * i], s.plaetze[2 * i + 1]].map((k) => (k === null ? null : DINGE[b.dinge[k]])); return `${x?.mehrzahl ?? "_"} ${MITTE[a]} ${y ? hinten(a, y) : "_"}`; }).join("; "),
  nachbarn: (b, l) => plaetzeNachbarn(l, b.dinge.length),
  teile: plaetzeTeile,
  maengel: (b) => (b.dinge.every((n) => DINGE[n]) && new Set(b.dinge).size === b.dinge.length ? [] : ["Größen: Ein Ding fehlt in der Liste oder kommt doppelt vor."]),
});

/** gemeinsame Hochzahl aller Sätze; null = verschieden */
knobelMessung("groessen.zahl", (v) => { const n = anzahlen(v.brett as GroessenBrett, v.stand as GroessenStand); return n.every((x) => x !== null && x === n[0]) ? n[0] : null; });
/** Vorn steht das kleinere Ding, und in allen Sätzen fehlt dieselbe Zahl; stellen = [Satz] */
knobelRegel("groessen.gleich", (v: Versuch) => {
  const b = v.brett as GroessenBrett, s = v.stand as GroessenStand, n = anzahlen(b, s) as number[], falsch = n.findIndex((x) => x < 0);
  if (falsch >= 0) { const [vorn, dahinter] = [0, 1].map((i) => DINGE[b.dinge[s.plaetze[2 * falsch + i]!]]); return { text: `${gross(dahinter.wer)} ist kleiner als ${vorn.wer} und gehört nach vorn.`, stellen: [[falsch]] }; }
  return n.every((x) => x === n[0]) ? null : `Es fehlen ${und(n.map(zehn))}. Gesucht ist überall dieselbe Zahl.`;
});
/** Die gemeinsame Zahl ist die größte, die geht (sonst „mehr“). Daten: ziel */
knobelRegel("groessen.groesste", (v, d) => { const n = v.messe({ m: "groessen.zahl" }) as number; return n >= (d.ziel as number) ? null : `Überall fehlt ${zehn(n)}. Es geht noch größer.`; });
