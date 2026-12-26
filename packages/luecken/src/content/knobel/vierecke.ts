// Vierecke im Gitter: genauester Name, Fläche, Suche in einer Punktmenge. Alles mit ganzen Zahlen, nichts wird gerundet verglichen.
import { rundherum } from "./figuren";
import type { Viereck, Zelle } from "./typen";

const minus = (a: Zelle, b: Zelle): Zelle => [a[0] - b[0], a[1] - b[1]];
const kreuz = (a: Zelle, b: Zelle) => a[0] * b[1] - a[1] * b[0];
const skalar = (a: Zelle, b: Zelle) => a[0] * b[0] + a[1] * b[1];

/** Name mit Artikel und als Mehrzahl, für Sätze: „ein Quadrat“, „eine Raute“ */
export const VIERECKE: Readonly<Record<Viereck, { name: string; ein: string; einen: string }>> = {
  quadrat: { name: "Quadrat", ein: "ein Quadrat", einen: "ein Quadrat" },
  rechteck: { name: "Rechteck", ein: "ein Rechteck", einen: "ein Rechteck" },
  raute: { name: "Raute", ein: "eine Raute", einen: "eine Raute" },
  parallelogramm: { name: "Parallelogramm", ein: "ein Parallelogramm", einen: "ein Parallelogramm" },
  trapez: { name: "Trapez", ein: "ein Trapez", einen: "ein Trapez" },
  drachen: { name: "Drachen", ein: "ein Drachen", einen: "einen Drachen" },
};

/** Seiten eines Vierecks rundherum; null = Delle oder drei Ecken auf einer Linie */
function seiten(vier: readonly Zelle[]): Zelle[] | null {
  if (vier.length !== 4) return null;
  const e = rundherum(vier), s = e.map((p, i) => minus(e[(i + 1) % 4], p));
  const drehung = s.map((v, i) => Math.sign(kreuz(v, s[(i + 1) % 4])));
  return drehung[0] !== 0 && drehung.every((d) => d === drehung[0]) ? s : null;
}

/** genauester Name eines Vierecks (Reihenfolge der Punkte egal); null = keines der sechs besonderen */
export function viereckName(vier: readonly Zelle[]): Viereck | null {
  const s = seiten(vier);
  if (!s) return null;
  const lang = s.map((v) => skalar(v, v)), p02 = kreuz(s[0], s[2]) === 0, p13 = kreuz(s[1], s[3]) === 0;
  if (p02 && p13) {
    const gleich = lang[0] === lang[1], rechts = skalar(s[0], s[1]) === 0;
    return gleich ? (rechts ? "quadrat" : "raute") : rechts ? "rechteck" : "parallelogramm";
  }
  if (p02 || p13) return "trapez";
  return (lang[0] === lang[1] && lang[2] === lang[3]) || (lang[1] === lang[2] && lang[3] === lang[0]) ? "drachen" : null;
}

/** Liegt eine Seite auf einer Gitterlinie (waagerecht oder senkrecht)? */
export const hatGeradeSeite = (punkte: readonly Zelle[]): boolean => {
  const e = rundherum(punkte);
  return e.some((p, i) => { const q = e[(i + 1) % e.length]; return p[0] === q[0] || p[1] === q[1]; });
};

export interface GefundenesViereck { name: Viereck; ecken: Zelle[] }

/** alle besonderen Vierecke, deren Ecken in der Punktmenge liegen; mit nur werden andere Namen übergangen */
export function vierecke(punkte: readonly Zelle[], nur?: readonly Viereck[]): GefundenesViereck[] {
  const out: GefundenesViereck[] = [], n = punkte.length;
  for (let a = 0; a < n - 3; a++) for (let b = a + 1; b < n - 2; b++) for (let c = b + 1; c < n - 1; c++) for (let d = c + 1; d < n; d++) {
    const vier = [punkte[a], punkte[b], punkte[c], punkte[d]], name = viereckName(vier);
    if (name && (!nur || nur.includes(name))) out.push({ name, ecken: rundherum(vier) });
  }
  return out;
}

/** Fläche des Vielecks außen herum in Kästchen (halbe möglich) */
export function flaeche(punkte: readonly Zelle[]): number {
  const e = rundherum(punkte);
  return Math.abs(e.reduce((s, p, i) => s + kreuz(p, e[(i + 1) % e.length]), 0)) / 2;
}
