// Drehrad: ein Glücksrad, dessen Rahmen mehrere Nachbarfelder zeigt. Die Felder bekommen Zeichen (K und Z oder Farben), jede mögliche Folge soll genau
// einmal im Rahmen erscheinen können. Feld 1 steht oben, gelesen wird im Uhrzeigersinn, über das Ende hinweg im Kreis.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface DrehradBrett {
  art: "drehrad";
  /** so viele Felder zeigt der Rahmen */
  fenster: number;
  /** „KZ“ oder „RGB“ */
  zeichen: string;
  /** je Feld ein festes Zeichen oder „.“ = frei: „Z....K..“ */
  fest: string;
  /** Wörter statt Buchstaben in Meldungen: ["Rot", "Gelb", "Blau"]; das Rad ist dann farbig */
  farben?: string[];
}
/** je Feld ein Zeichen oder „.“ = leer */
export interface DrehradStand { art: "drehrad"; felder: string }
declare module "./typen" { interface BrettArten { drehrad: DrehradBrett } interface StandArten { drehrad: DrehradStand } }

/** alle möglichen Folgen: KKK, KKZ … */
export const alleFolgen = ({ zeichen, fenster }: Pick<DrehradBrett, "zeichen" | "fenster">): string[] => Array.from({ length: fenster }).reduce<string[]>((liste) => liste.flatMap((f) => [...zeichen].map((z) => f + z)), [""]);
/** was der Rahmen an jeder Stelle zeigt; mit „.“, solange dort etwas fehlt */
export const folgenAm = ({ fenster }: Pick<DrehradBrett, "fenster">, felder: string): string[] => [...felder].map((_, i) => Array.from({ length: fenster }, (_, k) => felder[(i + k) % felder.length]).join(""));
/** Stellen (ab 0), an denen eine Folge vorkommt */
export const stellenVonFolge = (brett: DrehradBrett, felder: string, folge: string): number[] => folgenAm(brett, felder).flatMap((f, i) => (f === folge ? [i] : []));
/** „KKZ“ bzw. „Rot Blau“ */
export const folgenName = (brett: DrehradBrett, folge: string): string => (brett.farben ? [...folge].map((z) => brett.farben![brett.zeichen.indexOf(z)]).join(" ") : folge);
/** Antippen: leer, dann der Reihe nach alle Zeichen, wieder leer */
export function wechsleFeld(brett: DrehradBrett, stand: DrehradStand, i: number): DrehradStand {
  if (brett.fest[i] !== ".") return stand;
  const reihe = `.${brett.zeichen}`, neu = reihe[(reihe.indexOf(stand.felder[i]) + 1) % reihe.length];
  return { art: "drehrad", felder: stand.felder.slice(0, i) + neu + stand.felder.slice(i + 1) };
}

const lies = (v: Versuch) => ({ brett: v.brett as Brett as DrehradBrett, felder: (v.stand as DrehradStand).felder });
knobelArt("drehrad", {
  leer: (b) => ({ art: "drehrad", felder: b.fest }),
  istStand: (w) => typeof w.felder === "string" && /^[A-Z.]{1,24}$/.test(w.felder),
  passt: (b, s) => s.felder.length === b.fest.length && [...s.felder].every((z, i) => (b.fest[i] === "." ? z === "." || b.zeichen.includes(z) : z === b.fest[i])),
  fehlt: (_, s) => { const n = [...s.felder].filter((z) => z === ".").length; return n ? (n === 1 ? "Ein Feld ist noch leer." : "Einige Felder sind noch leer.") : null; },
  brettText: (b) => `Glücksrad mit ${b.fest.length} Feldern im Uhrzeigersinn, der Rahmen zeigt ${b.fenster} Nachbarfelder. Beschriften mit ${[...b.zeichen].map((z, i) => (b.farben ? `${z} (${b.farben[i]})` : z)).join(", ")}. Fest: ${[...b.fest].flatMap((z, i) => (z === "." ? [] : [`Feld ${i + 1} ${z}`])).join(", ")}.`,
  standText: (_, s) => s.felder.replaceAll(".", "_"),
  nachbarn: (b, l) => [...l.felder].flatMap((z, i) => (b.fest[i] === "." ? [...b.zeichen].filter((y) => y !== z).map((y) => ({ ...l, felder: l.felder.slice(0, i) + y + l.felder.slice(i + 1) })) : [])),
  teile: (s) => [...s.felder].flatMap((z, i) => (z === "." ? [] : [`${i}${z}`])),
  verraet: (b, l, tipp) => [...l.felder].every((_, i) => b.fest[i] !== "." || new RegExp(`Feld ${i + 1}\\b`).test(tipp)),
  maengel: (b) => (b.zeichen.length ** b.fenster === b.fest.length ? [] : ["Drehrad: so viele Felder wie mögliche Folgen"]),
});

/** jede Folge kommt genau einmal vor; stellen = [[Feld]…] der doppelten Folge */
knobelRegel("drehrad.folgen", (v) => {
  const { brett, felder } = lies(v), wo = alleFolgen(brett).map((f) => ({ f, stellen: stellenVonFolge(brett, felder, f) })), viel = wo.find((x) => x.stellen.length > 1), fehlen = wo.filter((x) => !x.stellen.length);
  if (!viel && !fehlen.length) return null;
  const n = fehlen.length;
  return { text: `${folgenName(brett, viel!.f)} kommt ${viel!.stellen.length}-mal vor. ${n === 1 ? `Dafür fehlt ${folgenName(brett, fehlen[0].f)}.` : `Dafür fehlen ${n} ${brett.farben ? "Paare" : "Folgen"}.`} Gesucht ist ${brett.farben ? "jedes Paar" : "jede"} genau einmal.`, stellen: viel!.stellen.map((s) => [s]) };
});
