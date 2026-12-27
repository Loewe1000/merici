// Form „abriss“ des Zahlenbretts: Von einer Potenz ist nur das Ende (oder Anfang und Ende) übrig. Eingestellt wird die Grundzahl; die Potenz steht erst
// nach „Prüfen“ da und bleibt auf dem Merkzettel. hoch = "selbst": die Zahl steht auch als Hochzahl da, dann sind nur die letzten zwei Ziffern bekannt.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface AbrissAngabe { hoch: 2 | 3 | "selbst"; /** lesbare Ziffern vorn */ anfang?: string; /** lesbare Ziffern hinten */ ende: string }
declare module "./typen" {
  interface ZahlenFormen { abriss: true }
  interface ZahlenBrett { abriss?: AbrissAngabe }
}

/** Hochzahl als kleine Ziffern: 12 → „¹²“ */
export const hochzahl = (n: number): string => [...String(n)].map((z) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(z)]).join("");
/** Dreiergruppen mit geschütztem Leerzeichen: „15 625 000“ */
export const gruppen = (ziffern: string): string => ziffern.replace(/\B(?=(\d{3})+$)/g, "\u00a0");
/** letzte Ziffern von n hoch e */
export function endeVon(n: number, e: number, stellen = 2): string { const m = 10 ** stellen; let x = 1; for (let i = 0; i < e; i++) x = (x * n) % m; return String(x).padStart(stellen, "0"); }
/** Potenz der eingestellten Zahl: alle Ziffern, bei „hoch sich selbst“ nur die letzten zwei */
export const ziffernDer = (a: AbrissAngabe, n: number): string => (a.hoch === "selbst" ? endeVon(n, n) : String(n ** a.hoch));
export const potenz = (a: AbrissAngabe, n: number): string => `${n}${hochzahl(a.hoch === "selbst" ? n : a.hoch)}`;
export const abrissPasst = (a: AbrissAngabe, n: number): boolean => { const z = ziffernDer(a, n); return z.endsWith(a.ende) && z.startsWith(a.anfang ?? ""); };
/** „25² = 625“ bzw. „25²⁵ = … 25“ */
export const potenzZeile = (a: AbrissAngabe, n: number): string => `${potenz(a, n)} = ${a.hoch === "selbst" ? `…\u00a0${ziffernDer(a, n)}` : gruppen(ziffernDer(a, n))}`;
/** Zahl der Ziffern von n hoch n */
export const stellenZahl = (n: number): number => Math.floor(n * Math.log10(n)) + 1;

export const grundzahl = (stand: Stand): number | null => (stand.art === "zahlen" ? feldZahl(stand.texte[0]) : null);
const angabe = (v: { brett: unknown }) => (v.brett as ZahlenBrett).abriss!;

knobelForm("zahlen", "abriss", {
  brettText: (brett) => { const a = brett.abriss!; return `Zettel mit einer Potenz: ${a.anfang ? `${a.anfang} … ${a.ende}, die Mitte fehlt` : `… ${a.ende}, der Anfang fehlt`}. Gesucht: eine Zahl von ${brett.felder[0].von} bis ${brett.felder[0].bis}, ${a.hoch === "selbst" ? "hoch sich selbst" : `hoch ${a.hoch}`}.`; },
  standText: (brett, s) => { const n = grundzahl(s); return n ? potenzZeile(brett.abriss!, n) : "noch keine Zahl"; },
  maengel: (brett) => (brett.abriss && brett.felder.length === 1 && brett.felder[0].von! >= 10 && brett.felder[0].bis! <= 999 && /^\d\d$/.test(brett.abriss.ende) ? [] : ["Abriss: ein Feld von 10 bis höchstens 999, zwei Ziffern am Ende"]),
});
knobelMessung("abriss.zeile", (v) => potenzZeile(angabe(v), grundzahl(v.stand)!));
knobelMessung("abriss.stellen", (v) => stellenZahl(grundzahl(v.stand)!));
/** Anfang und Ende der Potenz stimmen */
knobelRegel("abriss.passt", (v) => {
  const a = angabe(v), n = grundzahl(v.stand)!;
  if (abrissPasst(a, n)) return null;
  return a.hoch === "selbst" ? `${potenz(a, n)} endet auf ${ziffernDer(a, n)}. Das Ende soll ${a.ende} sein.` : `${potenzZeile(a, n)}. ${a.anfang ? `Der Anfang soll ${a.anfang} sein und das Ende ${a.ende}.` : `Das Ende soll ${a.ende} sein.`}`;
});
/** die eigene Zahl, für den Satz nach dem Lösen */
knobelMessung("abriss.zahl", (v) => grundzahl(v.stand)!);
