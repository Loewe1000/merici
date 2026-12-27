// Brettart „kasten“: Im Kasten steckt eine geheime ganzrationale Funktion. Genau einmal darf man einen Wert abfragen, dann alle Koeffizienten einstellen.
// Ist die Frage vertan, legt „Neue Funktion“ die nächste in den Kasten und gibt wieder eine Frage. nr zählt immer weiter, die Funktionen wiederholen sich.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface KastenBrett { art: "kasten"; /** Koeffizienten je Funktion, höchste Hochzahl zuerst */ funktionen: number[][]; /** Grenzen der Koeffizienten */ von: number; bis: number; /** erlaubte Fragen */ xVon: number; xBis: number }
export interface KastenStand { art: "kasten"; /** wievielte Funktion, ab 0 */ nr: number; /** gestellte Frage, null = noch keine */ frage: number | null; /** Zahl im Fragefeld, solange noch keine gestellt ist */ x: string; /** je Koeffizient "", "-", "5" oder "-5" */ felder: string[] }
declare module "./typen" {
  interface BrettArten { kasten: KastenBrett }
  interface StandArten { kasten: KastenStand }
}

export const geheim = (b: KastenBrett, nr: number): number[] => b.funktionen[nr % b.funktionen.length];
export const wertBei = (k: readonly number[], x: number): number => k.reduce((a, c) => a * x + c, 0);
export const zahlIn = (t: string): number | null => (/^-?\d+$/.test(t) ? Number(t) || 0 : null);
const HOCH = ["", "x", "x²", "x³", "x⁴", "x⁵"];
/** Zeichen hinter dem i-ten von n Koeffizienten: „x³“ */
export const potenz = (i: number, n: number): string => HOCH[n - 1 - i];
/** „6x³ − 3x² + 5“ */
export function funktionsterm(k: readonly number[]): string {
  let out = "";
  k.forEach((c, i) => { if (!c) return; const p = potenz(i, k.length), betrag = Math.abs(c) === 1 && p ? "" : formatNumber(Math.abs(c)); out += `${out ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : ""}${betrag}${p}`; });
  return out || "0";
}
export const leereFelder = (b: KastenBrett): string[] => b.funktionen[0].map(() => "");
export const naechsteFunktion = (b: KastenBrett, s: KastenStand): KastenStand => ({ art: "kasten", nr: s.nr + 1, frage: null, x: "", felder: leereFelder(b) });
export const erlaubt = (b: KastenBrett, x: number | null): x is number => x !== null && x >= b.xVon && x <= b.xBis;

const brett = (v: Versuch) => v.brett as Brett as KastenBrett, stand = (v: Versuch) => v.stand as KastenStand, minus = (x: number) => formatNumber(x), eigene = (s: KastenStand) => s.felder.map((t) => zahlIn(t) ?? 0);
knobelArt("kasten", {
  leer: (b) => ({ art: "kasten", nr: 0, frage: null, x: "", felder: leereFelder(b) }),
  istStand: (w) => Number.isInteger(w.nr) && (w.nr as number) >= 0 && (w.nr as number) < 1000 && (w.frage === null || (Number.isInteger(w.frage) && Math.abs(w.frage as number) <= 1000)) && typeof w.x === "string" && /^-?\d{0,4}$/.test(w.x) && Array.isArray(w.felder) && w.felder.length <= 6 && w.felder.every((t) => typeof t === "string" && /^-?\d?$/.test(t)),
  passt: (b, s) => s.felder.length === b.funktionen[0].length && (s.frage === null || erlaubt(b, s.frage)) && s.felder.every((t) => { const z = zahlIn(t); return z === null || (z >= b.von && z <= b.bis); }),
  fehlt: (_, s) => { const n = s.felder.filter((t) => zahlIn(t) === null).length; return s.frage === null ? "Du hast deine Frage noch nicht gestellt." : n ? `Es ${n === 1 ? "ist noch ein Feld" : `sind noch ${n} Felder`} leer.` : null; },
  brettText: (b) => `Im Kasten steckt eine ganzrationale Funktion vom Grad ${b.funktionen[0].length - 1} mit ganzen Koeffizienten von ${minus(b.von)} bis ${minus(b.bis)}. Eine einzige Frage nach f(x), x ganz von ${minus(b.xVon)} bis ${minus(b.xBis)}.`,
  standText: (b, s) => `${s.nr ? `Funktion ${s.nr + 1}, ` : ""}${s.frage === null ? "noch nichts gefragt" : `f(${minus(s.frage)}) = ${minus(wertBei(geheim(b, s.nr), s.frage))}`}; eingestellt ${s.felder.map((t) => t.replace("-", "−") || "?").join(", ")}`,
  nachbarn: (b, l) => l.felder.flatMap((t, i) => [-1, 1].map((um) => Number(t) + um).filter((z) => z >= b.von && z <= b.bis).map((z): KastenStand => ({ ...l, felder: l.felder.map((u, j) => (j === i ? String(z) : u)) }))),
  // Tipps gehören zur Funktion, die gerade im Kasten steckt
  teile: (s) => [`nr${s.nr % 6}`],
  maengel: (b) => (b.funktionen.some((k) => k.length !== b.funktionen[0].length || k.some((c) => c < b.von || c > b.bis)) ? ["Kasten: Ein Koeffizient liegt außerhalb der Grenzen."] : []),
});
/** Text für den Schlusssatz: Wert der geheimen Funktion bei x (Daten: x) und dieselbe Zahl als Summe aus Stellen */
knobelMessung("kasten.wert", (v, d) => wertBei(geheim(brett(v), stand(v).nr), Number(d.x)));
knobelMessung("kasten.stellen", (v, d) => { const k = geheim(brett(v), stand(v).nr); return k.map((c, i) => { const h = k.length - 1 - i; return h > 1 ? `${c} · ${d.x}${HOCH[h].slice(1)}` : h ? `${c} · ${d.x}` : String(c); }).join(" + "); });
knobelMessung("kasten.ziffern", (v) => geheim(brett(v), stand(v).nr).join("").replace(/^0+(?=\d)/, ""));
knobelRegel("kasten.funktion", (v) => {
  const s = stand(v), g = geheim(brett(v), s.nr), k = eigene(s), x = s.frage!, [mein, sein] = [wertBei(k, x), wertBei(g, x)];
  if (mein !== sein) return `Deine Funktion hat bei x = ${minus(x)} den Wert ${minus(mein)}. Der Kasten sagt ${minus(sein)}.`;
  return k.every((c, i) => c === g[i]) ? null : "Deine Funktion passt auch zu dieser Antwort. Im Kasten steckt aber eine andere.";
});
