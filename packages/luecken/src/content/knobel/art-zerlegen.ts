// Brettart „zerlegen“: eine Figur ohne einspringende Ecken wird mit geraden Schnitten von Randmarke zu Randmarke zerteilt. Marken: jede Ecke und jede
// Seite bei einem und bei zwei Dritteln. Marke 3 · i ist die Ecke i, 3 · i + 1 und 3 · i + 2 liegen auf der Seite von Ecke i zu Ecke i + 1.
import { knobelArt } from "./arten";
import type { Punkt } from "./ebene";
import { knobelMessung, knobelRegel } from "./regeln";

export type Randschnitt = [von: number, nach: number];
export interface ZerlegenBrett {
  art: "zerlegen"; name: string; ecken: [number, number][]; schnitte: number;
  /** Winkelsummen der bestellten Stücke, der Größe nach */
  bestellung: number[];
  /** Tipp 3 zeichnet diesen Schnitt gestrichelt */
  tipp?: Randschnitt;
}
export interface ZerlegenStand { art: "zerlegen"; schnitte: Randschnitt[] }
declare module "./typen" {
  interface BrettArten { zerlegen: ZerlegenBrett }
  interface StandArten { zerlegen: ZerlegenStand }
}

export const randmarken = (ecken: readonly Punkt[]): Punkt[] => ecken.flatMap((a, i) => { const b = ecken[(i + 1) % ecken.length]; return [0, 1, 2].map((k): Punkt => [a[0] + ((b[0] - a[0]) * k) / 3, a[1] + ((b[1] - a[1]) * k) / 3]); });
/** Seiten, auf denen die Marke liegt (Ecken auf zweien) */
const seiten = (n: number, m: number): number[] => (m % 3 ? [Math.floor(m / 3)] : [m / 3, (m / 3 + n - 1) % n]);
export const passtRandschnitt = (n: number, a: number, b: number): boolean => a !== b && a >= 0 && b >= 0 && a < 3 * n && b < 3 * n && !seiten(n, a).some((s) => seiten(n, b).includes(s));
const gleich = (a: Randschnitt, b: Randschnitt) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
export const mitSchnitt = (liste: readonly Randschnitt[], a: number, b: number): Randschnitt[] => [...liste, [Math.min(a, b), Math.max(a, b)]];

/** Stücke als Vielecke. Neue Ecken entstehen nur, wo ein Schnitt hineinläuft, darum zählt jede Ecke wirklich. */
export function zerlege(brett: Pick<ZerlegenBrett, "ecken">, schnitte: readonly Randschnitt[]): Punkt[][] {
  const marken = randmarken(brett.ecken);
  let stuecke: Punkt[][] = [brett.ecken.map((p): Punkt => [p[0], p[1]])];
  for (const [i, j] of schnitte) {
    const a = marken[i], b = marken[j], lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const seite = (p: Punkt) => { const d = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / lang; return Math.abs(d) < 1e-7 ? 0 : d; };
    stuecke = stuecke.flatMap((stueck) => {
      const d = stueck.map(seite);
      if (d.every((x) => x >= 0) || d.every((x) => x <= 0)) return [stueck];
      const haelfte = (vz: 1 | -1) => stueck.flatMap((p, k): Punkt[] => {
        const q = (k + 1) % stueck.length, t = d[k] / (d[k] - d[q]);
        return [...(d[k] * vz >= 0 ? [p] : []), ...(d[k] * d[q] < 0 ? [[p[0] + (stueck[q][0] - p[0]) * t, p[1] + (stueck[q][1] - p[1]) * t] as Punkt] : [])];
      });
      return [haelfte(1), haelfte(-1)];
    });
  }
  return stuecke;
}
export const winkelsumme = (ecken: number): number => (ecken - 2) * 180;
/** Je Stück die Nummer der Bestellung, die es erfüllt (null = nicht bestellt); jede Bestellung zählt einmal */
export function bestelltZu(brett: ZerlegenBrett, stuecke: readonly Punkt[][]): (number | null)[] {
  const weg = new Set<number>();
  return stuecke.map((s) => { const i = brett.bestellung.findIndex((b, k) => b === winkelsumme(s.length) && !weg.has(k)); if (i < 0) return null; weg.add(i); return i; });
}

/** zum Vorlesen und in der Textfassung; Seite a geht von Ecke A nach Ecke B */
export const markenName = (m: number): string => (m % 3 ? `Marke ${m % 3} auf der Seite ${String.fromCharCode(97 + Math.floor(m / 3))}` : `Ecke ${String.fromCharCode(65 + m / 3)}`);
const undListe = (liste: readonly string[]) => (liste.length < 2 ? liste.join("") : `${liste.slice(0, -1).join(", ")} und ${liste.at(-1)}`);
const summen = (liste: readonly number[]) => undListe([...liste].sort((a, b) => a - b).map((w) => `${w}°`));

knobelArt("zerlegen", {
  leer: () => ({ art: "zerlegen", schnitte: [] }),
  istStand: (w) => Array.isArray(w.schnitte) && w.schnitte.length <= 8 && w.schnitte.every((s) => Array.isArray(s) && s.length === 2 && s.every((n) => Number.isInteger(n) && n >= 0 && n < 60)),
  passt: (brett, s) => s.schnitte.length <= brett.schnitte && s.schnitte.every(([a, b], i) => passtRandschnitt(brett.ecken.length, a, b) && !s.schnitte.slice(0, i).some((q) => gleich(q, [a, b]))),
  fehlt: (brett, s) => (s.schnitte.length === brett.schnitte ? null : s.schnitte.length ? `Du hast ${s.schnitte.length === 1 ? "1 Schnitt" : `${s.schnitte.length} Schnitte`} gemacht. Es sollen ${brett.schnitte} sein.` : "Mach zuerst einen Schnitt."),
  brettText: (brett) => `${brett.name} mit den Ecken ${brett.ecken.map(([x, y], i) => `${String.fromCharCode(65 + i)}(${x} | ${y})`).join(", ")}, auf jeder Seite Marken bei einem und zwei Dritteln. ${brett.schnitte} gerade Schnitte von Marke zu Marke. Bestellt sind Stücke mit den Winkelsummen ${summen(brett.bestellung)}.`,
  standText: (brett, s) => `${s.schnitte.map(([a, b]) => `Schnitt von ${markenName(a)} nach ${markenName(b)}`).join("; ") || "leer"}${s.schnitte.length ? `; Winkelsummen ${summen(zerlege(brett, s.schnitte).map((q) => winkelsumme(q.length)))}` : ""}`,
  nachbarn: (brett, l) => l.schnitte.flatMap(([a, b], i) => [a + 1, a - 1].map((c) => ({ ...l, schnitte: l.schnitte.map((q, k): Randschnitt => (k === i ? [(c + 3 * brett.ecken.length) % (3 * brett.ecken.length), b] : q)) }))),
  teile: (s) => s.schnitte.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`),
});

/** Zahl der Stücke */
knobelMessung("zerlegen.stuecke", (v) => zerlege(v.brett as ZerlegenBrett, (v.stand as ZerlegenStand).schnitte).length);
/** Die Winkelsummen aller Stücke sind genau die Bestellung */
knobelRegel("zerlegen.bestellung", (v) => {
  const brett = v.brett as ZerlegenBrett, da = zerlege(brett, (v.stand as ZerlegenStand).schnitte).map((s) => winkelsumme(s.length)).sort((a, b) => a - b);
  if (da.length !== brett.bestellung.length) return `Es sind ${da.length} Stücke. Bestellt sind ${brett.bestellung.length}.`;
  return da.every((w, i) => w === brett.bestellung[i]) ? null : `Deine Stücke haben ${summen(da)}. Bestellt sind ${summen(brett.bestellung)}.`;
});
