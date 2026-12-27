// Brettart „wellen“: eine Pizza, deren waagerechter Durchmesser in gleiche Felder geteilt ist. Ein Schnitt läuft vom linken zum rechten Rand über die
// gewählten Marken, dazwischen in Halbkreisen, der erste nach oben, dann abwechselnd. Zählt man einen Halbkreis über d Feldern als d², so hat die ganze
// Pizza 2n² Teile, alles ist ganzzahlig.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export interface WellenBrett { art: "wellen"; /** Felder auf dem Durchmesser */ n: number; oliven: number[]; schnitte: 1 | 2; /** ein Schnitt: Anteil darüber [Zähler, Nenner]; zwei Schnitte: immer Drittel */ oben?: [number, number] }
/** je Marke 0 (links) bis n (rechts): 0 frei, 1 erster (oberer) Schnitt, 2 unterer Schnitt */
export interface WellenStand { art: "wellen"; marken: number[] }
declare module "./typen" {
  interface BrettArten { wellen: WellenBrett }
  interface StandArten { wellen: WellenStand }
}

export const markenVon = (s: WellenStand, schnitt = 1): number[] => s.marken.flatMap((m, i) => (m === schnitt ? [i] : []));
export interface Bogen { von: number; bis: number; hoch: boolean }
export const boegen = (n: number, marken: readonly number[]): Bogen[] => [0, ...marken, n].slice(1).map((bis, i) => ({ von: i ? marken[i - 1] : 0, bis, hoch: i % 2 === 0 }));
/** Teile (von 2n²) über dem Schnitt */
export const darueber = (n: number, marken: readonly number[]): number => boegen(n, marken).reduce((s, b) => s + (b.hoch ? -1 : 1) * (b.bis - b.von) ** 2, n * n);
/** Höhe des Schnitts an der Stelle x, in Feldern, nach oben positiv */
export function hoehe(n: number, marken: readonly number[], x: number): number { const b = boegen(n, marken).find((k) => x <= k.bis)!; return (b.hoch ? 1 : -1) * Math.sqrt(Math.max(0, (x - b.von) * (b.bis - x))); }
/** Liegt der erste Schnitt überall über dem zweiten? "ja", "nein" (kreuzt oder berührt) oder "vertauscht" */
export function lage(n: number, a: readonly number[], b: readonly number[]): "ja" | "nein" | "vertauscht" {
  let ueber = false, unter = false;
  for (let i = 1; i < n * 48; i++) { const x = i / 48, d = hoehe(n, a, x) - hoehe(n, b, x); if (d > 1e-9) ueber = true; else if (d < -1e-9) unter = true; else return "nein"; }
  return ueber && unter ? "nein" : ueber ? "ja" : "vertauscht";
}
/** „40,6 %“ */
export const prozent = (teile: number, n: number): string => `${((teile * 100) / (2 * n * n)).toFixed(1).replace(".", ",")}\u00a0%`;
/** Teile der Stücke von oben nach unten */
export function stuecke(b: WellenBrett, s: WellenStand): number[] { const n = b.n, a = darueber(n, markenVon(s)); if (b.schnitte === 1) return [a, 2 * n * n - a]; const c = darueber(n, markenVon(s, 2)); return [a, c - a, 2 * n * n - c]; }
const WORT: Record<string, string> = { "1/3": "ein Drittel", "2/3": "zwei Drittel", "3/5": "drei Fünftel", "2/5": "zwei Fünftel", "3/8": "drei Achtel", "5/8": "fünf Achtel", "5/12": "fünf Zwölftel", "7/12": "sieben Zwölftel", "1/4": "ein Viertel", "3/4": "drei Viertel" };
export const anteilWort = ([z, n]: readonly [number, number]): string => WORT[`${z}/${n}`] ?? `${z}/${n}`;

knobelArt("wellen", {
  leer: (b) => ({ art: "wellen", marken: Array(b.n + 1).fill(0) as number[] }),
  istStand: (w) => Array.isArray(w.marken) && w.marken.length >= 3 && w.marken.length <= 17 && w.marken.every((m) => m === 0 || m === 1 || m === 2),
  passt: (b, s) => s.marken.length === b.n + 1 && !s.marken[0] && !s.marken[b.n] && s.marken.every((m, i) => m <= b.schnitte && (!m || !b.oliven.includes(i))),
  fehlt: (b, s) => (!s.marken.some(Boolean) ? "Tippe mindestens eine Marke an." : b.schnitte === 2 && !(s.marken.includes(1) && s.marken.includes(2)) ? "Es fehlt noch ein Schnitt." : null),
  brettText: (b) => `Pizza, der Durchmesser hat ${b.n} Felder, Marken 0 bis ${b.n}. Oliven auf ${b.oliven.join(", ")}. ${b.schnitte === 2 ? "Zwei Wellenschnitte" : "Ein Wellenschnitt"} vom linken zum rechten Rand über gewählte Marken, dazwischen Halbkreise, der erste nach oben, dann abwechselnd. ${b.schnitte === 2 ? "Drei gleich große Stücke." : `Über dem Schnitt soll ${anteilText(b)} der Pizza liegen.`}`,
  standText: (b, s) => (b.schnitte === 2 ? `oben ${markenVon(s).join(", ") || "leer"}; unten ${markenVon(s, 2).join(", ") || "leer"}` : markenVon(s).length ? `Marken ${markenVon(s).join(", ")}` : "kein Schnitt"),
  nachbarn: (b, l) => l.marken.flatMap((m, i) => (i === 0 || i === b.n || b.oliven.includes(i) ? [] : [{ ...l, marken: l.marken.map((x, k) => (k === i ? (m + 1) % (b.schnitte + 1) : x)) }])).filter((s) => s.marken.some(Boolean)),
  teile: (s) => s.marken.flatMap((m, i) => (m ? [`${m}:${i}`] : [])),
  verraet: (b, l, tipp) => { const da = (tipp.match(/\d+/g) ?? []).map(Number), alle = [...markenVon(l), ...markenVon(l, 2)]; return alle.length > b.schnitte && alle.every((m) => da.includes(m)); },
  maengel: (b) => (b.n >= 6 && b.n <= 16 && b.oliven.every((o) => o > 0 && o < b.n) && (b.schnitte === 2) === !b.oben ? [] : ["Wellen: 6 bis 16 Felder, Oliven auf inneren Marken, bei einem Schnitt ein Anteil"]),
});
function anteilText(b: WellenBrett): string { return b.oben![0] * 2 === b.oben![1] ? "genau die Hälfte" : anteilWort(b.oben!); }

const lies = (v: Versuch) => ({ b: v.brett as unknown as WellenBrett, s: v.stand as unknown as WellenStand });
/** Zwei Schnitte treffen sich nur am Rand */
knobelRegel("wellen.getrennt", (v) => { const { b, s } = lies(v), l = lage(b.n, markenVon(s), markenVon(s, 2)); return l === "ja" ? null : l === "nein" ? "Die Schnitte kreuzen sich." : "Der obere Schnitt liegt unter dem unteren."; });
/** Der Anteil über dem Schnitt bzw. drei gleiche Stücke */
knobelRegel("wellen.anteil", (v) => {
  const { b, s } = lies(v), st = stuecke(b, s), n = b.n;
  if (b.schnitte === 2) return st.every((x) => 3 * x === 2 * n * n) ? null : `Oben ${prozent(st[0], n)}, Mitte ${prozent(st[1], n)}, unten ${prozent(st[2], n)}. Alle sollen gleich groß sein.`;
  const [z, m] = b.oben!;
  if (st[0] * m === 2 * n * n * z) return null;
  if (z * 2 === m) return `Oben liegen ${prozent(st[0], n)} der Pizza. Beide Stücke sollen gleich groß sein.`;
  const soll = (100 * z) / m, rund = Number.isInteger(soll * 10);
  return `Über dem Schnitt liegen ${prozent(st[0], n)}. Gesucht ${z === 1 ? "ist" : "sind"} ${anteilWort(b.oben!)}, das sind ${rund ? "" : "etwa "}${String(Math.round(soll * 10) / 10).replace(".", ",")}\u00a0%.`;
});
