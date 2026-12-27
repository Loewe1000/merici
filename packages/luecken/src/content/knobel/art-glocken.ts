// Brettart „glocken“: drei oder vier Griffe auf senkrechten Schienen, durch sie läuft der Graph vom Grad (Griffe − 1). Er soll zwei Glocken treffen, die
// weiter außen hängen. Gerechnet wird mit genauen Brüchen: Ein Griff wirkt auf jede Glockenstelle immer gleich stark (wirkung).
import { knobelArt } from "./arten";
import { alsZahl, type Bruch, bruch, bruchText, gleich, mal, summeVon } from "./bruch";
import { hoehenDaneben, istHoehen, liste, passenHoehen, teileHoehen } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface GlockenBrett {
  art: "glocken"; /** Stellen der Griffe, 0 bis 9 */ griffe: number[]; /** Griffe rasten von 0 bis hier ein */ hoechstens: number; start: number[];
  /** [Stelle, Höhe], links und rechts von allen Griffen */
  glocken: [x: number, hoehe: number][];
}
export interface GlockenStand { art: "glocken"; hoehen: number[] }
declare module "./typen" {
  interface BrettArten { glocken: GlockenBrett }
  interface StandArten { glocken: GlockenStand }
}

export const griffName = (i: number): string => "ABCD"[i];
/** um so viel ändert sich die Höhe an der Stelle x, wenn Griff i um 1 höher steht */
export const wirkung = (griffe: readonly number[], x: number): Bruch[] => griffe.map((a, i) => griffe.reduce<Bruch>((p, b, j) => (i === j ? p : mal(p, bruch(x - b, a - b))), [1, 1]));
export const hoeheBei = (griffe: readonly number[], h: readonly number[], x: number): Bruch => summeVon(wirkung(griffe, x).map((w, i) => mal(w, bruch(h[i]))));
/** zum Zeichnen */
export const graphBei = (griffe: readonly number[], h: readonly number[], x: number): number => griffe.reduce((s, a, i) => s + h[i] * griffe.reduce((p, b, j) => (i === j ? p : (p * (x - b)) / (a - b)), 1), 0);
export const trefferVon = (b: GlockenBrett, h: readonly number[]): boolean[] => b.glocken.map(([x, y]) => gleich(hoeheBei(b.griffe, h, x), bruch(y)));

knobelArt("glocken", {
  leer: (b) => ({ art: "glocken", hoehen: [...b.start] }),
  istStand: (w) => istHoehen(w.hoehen) && (w.hoehen as number[]).length <= 4,
  passt: (b, s) => passenHoehen(s.hoehen, b.griffe.length, 0, b.hoechstens, []),
  fehlt: () => null,
  brettText: (b) => `${liste(b.griffe.map((x, i) => `Griff ${griffName(i)} bei x = ${x}`))}, Höhen 0 bis ${b.hoechstens}. Der Graph durch die Griffe hat den Grad ${b.griffe.length - 1}. ${b.glocken.map(([x, y]) => `Glocke bei x = ${x} auf Höhe ${y}.`).join(" ")}`,
  standText: (_, s) => s.hoehen.map((h, i) => `${griffName(i)} = ${h}`).join(", "),
  nachbarn: (b, l) => hoehenDaneben(l.hoehen, 0, b.hoechstens, []).map((hoehen) => ({ art: "glocken", hoehen })),
  teile: (s) => teileHoehen(s.hoehen),
  maengel: (b) => (b.glocken.length === 2 && b.glocken[0][0] < b.griffe[0] && b.glocken[1][0] > b.griffe.at(-1)! ? [] : ["Glocken: Eine Glocke hängt nicht außerhalb der Griffe."]),
});

knobelRegel("glocken.getroffen", (v: Versuch) => {
  const b = v.brett as Brett as GlockenBrett, h = (v.stand as GlockenStand).hoehen, i = trefferVon(b, h).indexOf(false);
  if (i < 0) return null;
  const [x, y] = b.glocken[i];
  return { text: `${i ? "Rechts" : "Links"} geht der Graph auf Höhe ${bruchText(hoeheBei(b.griffe, h, x))} vorbei, die Glocke hängt auf ${y}.`, stellen: [[i]] };
});

/** alle Stellungen, die beide Glocken treffen (der erste Griff ergibt sich aus der linken Glocke) */
export function glockenLoesungen(b: GlockenBrett): number[][] {
  const n = b.griffe.length, w = b.glocken.map(([x]) => wirkung(b.griffe, x).map(alsZahl)), out: number[][] = [], h: number[] = new Array(n).fill(0);
  const rec = (i: number, links: number, rechts: number) => {
    if (i === n) {
      const a = links / w[0][0], ganz = Math.round(a);
      if (Math.abs(a - ganz) > 1e-6 || ganz < 0 || ganz > b.hoechstens || Math.abs(rechts - ganz * w[1][0]) > 1e-6) return;
      h[0] = ganz; out.push([...h]); return;
    }
    for (let y = 0; y <= b.hoechstens; y++) { h[i] = y; rec(i + 1, links - y * w[0][i], rechts - y * w[1][i]); }
  };
  rec(1, b.glocken[0][1], b.glocken[1][1]);
  return out.sort((p, q) => { const i = p.findIndex((x, k) => x !== q[k]); return i < 0 ? 0 : p[i] - q[i]; });
}
/** größte Wirkung eines Griffs auf eine der beiden Glockenstellen: [Griff, Glocke, Wirkung] */
export function staerkste(b: GlockenBrett): [griff: number, glocke: number, wert: Bruch] {
  const alle = b.glocken.flatMap(([x], g) => wirkung(b.griffe, x).map((w, i): [number, number, Bruch] => [i, g, w]));
  return alle.reduce((a, c) => (Math.abs(alsZahl(c[2])) > Math.abs(alsZahl(a[2])) ? c : a));
}
