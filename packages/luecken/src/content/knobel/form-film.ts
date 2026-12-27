// Form „film“ des Zahlenbretts: ein Foto je Jahr. Felder: Alter auf Foto 1, zuerst das Kind. Es blitzt, wenn das Alter der anderen Person ein Vielfaches
// vom Alter des Kindes ist. Vor „Prüfen“ steht nur das Alter des Kindes unter den Fotos.
import { knobelForm } from "./arten";
import { feldZahl, imBereich } from "./brett";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface FilmAngabe { fotos: number; /** je Person nach dem Kind (Feld 1, 2): Nummern der umrandeten Fotos, ab 1 */ ringe: number[][]; /** so viele Jahre liegen von einem Feld zum nächsten */ abstand: [number, number] }
declare module "./typen" {
  interface ZahlenFormen { film: true }
  interface ZahlenBrett { film?: FilmAngabe }
}

const alterVon = (stand: Stand): (number | null)[] => (stand.art === "zahlen" ? stand.texte.map(feldZahl) : []);
/** je Person und Foto: das Wievielfache ist sie so alt? 0 = kein Blitz. null = es fehlt noch ein Alter */
export function blitze(brett: ZahlenBrett, stand: Stand): number[][] | null {
  const [kind, ...andere] = alterVon(stand);
  if (!kind || andere.some((a) => a === null)) return null;
  return andere.map((a) => Array.from({ length: brett.film!.fotos }, (_, i) => ((a! + i) % (kind + i) === 0 ? (a! + i) / (kind + i) : 0)));
}
export const blitzFotos = (reihe: readonly number[]): number[] => reihe.flatMap((m, i) => (m ? [i + 1] : []));
const ARTIKEL: Record<string, [string, string]> = { Mutter: ["Die Mutter", "die Mutter"], Opa: ["Der Opa", "der Opa"], Kind: ["Das Kind", "das Kind"] };

knobelForm("zahlen", "film", {
  fehlt: (brett, s) => {
    const alter = alterVon(s);
    if (alter.some((a) => a === null)) return "Stelle für jeden ein Alter ein.";
    if (alter.some((a, i) => !imBereich(brett.felder[i], a))) return undefined;
    const [von, bis] = brett.film!.abstand, k = alter.findIndex((a, i) => i > 0 && (a! - alter[i - 1]! < von || a! - alter[i - 1]! > bis));
    if (k < 0) return null;
    const d = alter[k]! - alter[k - 1]!, ich = ARTIKEL[brett.felder[k].name][0], sie = ARTIKEL[brett.felder[k - 1].name][1];
    return `${ich} ist ${d === 0 ? "genauso alt wie" : `${Math.abs(d)} ${Math.abs(d) === 1 ? "Jahr" : "Jahre"} ${d > 0 ? "älter" : "jünger"} als`} ${sie}. Es sollen ${von} bis ${bis} sein.`;
  },
  brettText: (brett) => {
    const { fotos, ringe } = brett.film!, kind = brett.felder[0].fest;
    return `${fotos} Fotos, jedes Jahr eins. Umrandet sind ${ringe.map((r, i) => `${ringe.length > 1 ? `für ${brett.felder[i + 1].name} ` : ""}die Fotos ${r.join(", ")}`).join(" und ")}. Alter auf Foto 1 einstellen: ${brett.felder.map((f) => f.name).join(", ")}${kind ? ` (das Kind ist ${kind})` : ""}.`;
  },
  maengel: (brett) => (brett.film && brett.film.ringe.length === brett.felder.length - 1 && brett.film.ringe.flat().every((f) => f >= 1 && f <= brett.film!.fotos) ? [] : ["Film: je Person nach dem Kind eine Liste umrandeter Fotos"]),
});

const lies = (v: Versuch) => ({ brett: v.brett as ZahlenBrett, reihen: (blitze(v.brett as ZahlenBrett, v.stand) ?? []).map(blitzFotos) });
const reihe = (z: readonly number[]): string => (z.length < 2 ? z.join("") : `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`);
const auf = (z: readonly number[]): string => (!z.length ? "auf keinem Foto" : z.length === 1 ? `auf Foto ${z[0]}` : `auf Foto ${reihe(z)}`);
/** „Kind 5, Mutter 35: Blitze auf 1, 2, 6“, mit zwei Reihen „8, 32, 72: oben 1, 5, unten 1, 9“ */
knobelMessung("film.zeile", (v) => {
  const { brett, reihen } = lies(v), w = v.stand.art === "zahlen" ? v.stand.texte : [];
  if (!reihen.length) return null;
  const kurz = (r: number[]) => (r.length ? r.join(", ") : "keine");
  return reihen.length > 1 ? `${w.join(", ")}: oben ${kurz(reihen[0])}, unten ${kurz(reihen[1])}` : `${brett.felder.map((f, i) => `${f.name} ${w[i]}`).join(", ")}: ${reihen[0].length ? `Blitze auf ${kurz(reihen[0])}` : "kein Blitz"}`;
});
/** Es blitzt genau auf den umrandeten Fotos, die obere Reihe zuerst */
knobelRegel("film.blitze", (v) => {
  const { brett, reihen } = lies(v), { ringe } = brett.film!, k = ringe.findIndex((r, i) => r.join() !== reihen[i]?.join());
  if (k < 0) return null;
  const viele = ringe.length > 1;
  return `${viele ? `${k ? "Unten" : "Oben"} blitzt es` : "Es blitzt"} ${auf(reihen[k] ?? [])}. Blitzen soll es ${viele ? "dort " : ""}genau ${auf(ringe[k])}.`;
});
