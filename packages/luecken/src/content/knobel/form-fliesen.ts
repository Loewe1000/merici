// Form „fliesen“ des Zahlenbretts: aus einem Vorrat großer Quadrate, Streifen und kleiner Quadrate ein, zwei oder drei Rechtecke legen. Je Rechteck vier
// Felder: lange und kurze Kanten der ersten, dann der zweiten Seite. (p lange, q kurze) mal (r lange, s kurze) braucht p·r, p·s + q·r und q·s Fliesen.
import { knobelForm } from "./arten";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

/** lange, kurze Kanten der ersten Seite, lange, kurze der zweiten */
export type Rechteck = readonly [p: number, q: number, r: number, s: number];
export interface FliesenAngabe { /** große Quadrate, Streifen, kleine Quadrate */ vorrat: [number, number, number]; /** dieses Rechteck liegt schon da und zählt nicht */ gegeben?: Rechteck }
declare module "./typen" {
  interface ZahlenFormen { fliesen: true }
  interface ZahlenBrett { fliesen?: FliesenAngabe }
}

export const FLIESEN = [["großes Quadrat", "große Quadrate"], ["Streifen", "Streifen"], ["kleines Quadrat", "kleine Quadrate"]] as const;
export const fliesenVon = ([p, q, r, s]: Rechteck): [number, number, number] => [p * r, p * s + q * r, q * s];
export const rechteckeVon = (stand: Stand): Rechteck[] => { const w = stand.art === "zahlen" ? stand.texte.map(Number) : []; return Array.from({ length: w.length / 4 }, (_, i) => w.slice(4 * i, 4 * i + 4) as unknown as Rechteck); };
/** beide Seiten haben mindestens eine Kante */
export const liegt = ([p, q, r, s]: Rechteck): boolean => p + q > 0 && r + s > 0;
export const gleichesRechteck = (a: Rechteck, b: Rechteck): boolean => a.every((n, i) => n === b[i]) || a.every((n, i) => n === b[(i + 2) % 4]);
/** erste Sorte, die nicht reicht (zu viele gebraucht), sonst die erste, die übrig bleibt */
function rest(vorrat: readonly number[], x: Rechteck): string | null {
  const braucht = fliesenVon(x), knapp = braucht.findIndex((n, i) => n > vorrat[i]), viel = braucht.findIndex((n, i) => n < vorrat[i]);
  if (knapp >= 0) return `Du brauchst ${braucht[knapp]} ${FLIESEN[knapp][braucht[knapp] === 1 ? 0 : 1]}, es gibt aber nur ${vorrat[knapp]}.`;
  if (viel < 0) return null;
  const n = vorrat[viel] - braucht[viel];
  return `Es ${n === 1 ? "bleibt" : "bleiben"} ${n} ${FLIESEN[viel][n === 1 ? 0 : 1]} übrig. Es soll nichts übrig bleiben.`;
}
/** erster Fehler unter den gelegten Rechtecken */
function fehler(brett: ZahlenBrett, stand: Stand): { text: string; stellen: number[][] } | null {
  const { vorrat, gegeben } = brett.fliesen!, alle = rechteckeVon(stand), viele = alle.length > 1;
  for (const [i, x] of alle.entries()) {
    const text = liegt(x) ? rest(vorrat, x) : null;
    if (text) return { text: viele ? `Rechteck ${i + 1}: ${text}` : text, stellen: [[i]] };
  }
  if (gegeben && gleichesRechteck(alle[0], gegeben)) return { text: "Das ist dasselbe Rechteck. Gesucht ist ein anderes.", stellen: [[0]] };
  for (let j = 1; j < alle.length; j++) for (let i = 0; i < j; i++) if (liegt(alle[i]) && liegt(alle[j]) && gleichesRechteck(alle[i], alle[j])) {
    const gedreht = !alle[i].every((n, k) => n === alle[j][k]);
    return { text: alle.length === 2 ? `Beide Rechtecke sind gleich${gedreht ? ", nur gedreht" : ""}. Gesucht sind zwei verschiedene.` : `Rechteck ${i + 1} und ${j + 1} sind gleich${gedreht ? ", nur gedreht" : ""}. Gesucht sind drei verschiedene.`, stellen: [[j]] };
  }
  return null;
}
const zeig = ([p, q, r, s]: Rechteck): string => `${p} lange und ${q} kurze mal ${r} lange und ${s} kurze Kanten`;

knobelForm("zahlen", "fliesen", {
  // stimmt ein gelegtes Rechteck nicht, darf es geprüft werden, auch wenn das nächste noch fehlt
  fehlt: (brett, s) => { const alle = rechteckeVon(s), leer = alle.findIndex((x) => !liegt(x)); return leer < 0 || (alle.some(liegt) && fehler(brett, s)) ? null : alle.length === 1 ? "Stelle zuerst beide Seiten ein." : `Rechteck ${leer + 1} fehlt noch.`; },
  brettText: (brett) => { const { vorrat, gegeben } = brett.fliesen!, n = brett.felder.length / 4; return `Fliesen: ${vorrat.map((z, i) => `${z} ${FLIESEN[i][1]}`).join(", ")}. ${gegeben ? `Es liegt schon: ${zeig(gegeben)}. Gesucht ist ein anderes Rechteck` : `Gesucht sind ${n === 2 ? "zwei" : "drei"} verschiedene Rechtecke`} aus allen Fliesen, je Seite lange und kurze Kanten einstellen.`; },
  standText: (_, s) => rechteckeVon(s).map((x, i, alle) => `${alle.length > 1 ? `Rechteck ${i + 1}: ` : ""}${zeig(x)}`).join("; "),
  maengel: (brett, loesung) => (brett.fliesen && brett.felder.length % 4 === 0 && brett.felder.every((f) => f.stell === "stufen") && rechteckeVon(loesung).every((x) => fliesenVon(x).every((n, i) => n === brett.fliesen!.vorrat[i])) ? [] : ["Fliesen: je Rechteck vier Felder mit Stufen, die Lösung verbraucht den ganzen Vorrat"]),
});

/** Jedes Rechteck braucht genau den Vorrat, und keins kommt zweimal vor (auch nicht gedreht); stellen = [[Rechteck]] */
knobelRegel("fliesen.alle", (v) => fehler(v.brett as ZahlenBrett, v.stand));
