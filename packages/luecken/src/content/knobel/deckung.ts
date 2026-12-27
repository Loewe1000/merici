// Kästchenfiguren drehen, wenden und aufeinanderlegen (Teppich, Schatzkarte). Nur ganze Zahlen, keine Oberfläche.
import type { Zelle } from "./typen";

/** Lage einer Figur: k = 0 bis 3 Vierteldrehungen im Uhrzeigersinn, ab 4 vorher umgeklappt (links und rechts vertauscht); danach um dx, dy verschoben */
export type Lage8 = [k: number, dx: number, dy: number];

const drehe = (k: number, [x, y]: Zelle): Zelle => {
  let p: Zelle = k >= 4 ? [-x, y] : [x, y];
  for (let i = 0; i < k % 4; i++) p = [-p[1], p[0]];
  return p;
};
/** wo ein Kästchen in dieser Lage liegt */
export const verlege = ([k, dx, dy]: Lage8, z: Zelle): Zelle => { const [x, y] = drehe(k, z); return [x + dx, y + dy]; };
export const zellenName = ([x, y]: Zelle): string => `${x},${y}`;
export const grenzen = (zellen: readonly Zelle[]) => ({ x0: Math.min(...zellen.map((z) => z[0])), x1: Math.max(...zellen.map((z) => z[0])), y0: Math.min(...zellen.map((z) => z[1])), y1: Math.max(...zellen.map((z) => z[1])) });

/** zusammenhängende Stücke (über Seiten) */
export function stueckeVon(zellen: readonly Zelle[]): Zelle[][] {
  const offen = new Map(zellen.map((z) => [zellenName(z), z])), out: Zelle[][] = [];
  for (const start of zellen) {
    if (!offen.delete(zellenName(start))) continue;
    const stueck: Zelle[] = [start];
    for (const [x, y] of stueck) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = zellenName([x + u, y + v]), da = offen.get(n);
      if (da) { offen.delete(n); stueck.push(da); }
    }
    out.push(stueck);
  }
  return out;
}

interface Platziert { lage: Lage8; preis: number; tief: number; hoch: number }
/** alle Lagen im Rechteck breit × hoch, einfache zuerst (schieben vor drehen vor wenden); belegte Kästchen als zwei Zahlen zu je 30 Bit */
function lagenIm(zellen: readonly Zelle[], breit: number, hoch: number): Platziert[] {
  const out: Platziert[] = [];
  for (const k of [0, 1, 3, 2, 4, 5, 7, 6]) {
    const gedreht = zellen.map((z) => drehe(k, z)), g = grenzen(gedreht);
    for (let dy = -g.y0; dy + g.y1 < hoch; dy++) for (let dx = -g.x0; dx + g.x1 < breit; dx++) {
      let tief = 0, oben = 0;
      for (const [x, y] of gedreht) { const i = (y + dy) * breit + x + dx; if (i < 30) tief |= 1 << i; else oben |= 1 << (i - 30); }
      out.push({ lage: [k, dx, dy], preis: k === 0 ? 0 : k === 2 ? 2 : k < 4 ? 1 : 3, tief, hoch: oben });
    }
  }
  return out;
}
const bits = (n: number): number => { let z = 0; for (let m = n; m; m &= m - 1) z++; return z; };

/** Beste Lage zweier Figuren in einem Rechteck: möglichst wenige Kästchen doppelt. null = eine passt gar nicht hinein */
export function besteLage(a: readonly Zelle[], b: readonly Zelle[], breit: number, hoch: number): { a: Lage8; b: Lage8; doppelt: number } | null {
  let beste: { a: Lage8; b: Lage8; doppelt: number } | null = null, wert = Infinity;
  const fuerB = lagenIm(b, breit, hoch);
  for (const p of lagenIm(a, breit, hoch)) for (const q of fuerB) {
    const doppelt = bits(p.tief & q.tief) + bits(p.hoch & q.hoch), preis = doppelt * 10 + p.preis + q.preis;
    if (preis < wert) { wert = preis; beste = { a: p.lage, b: q.lage, doppelt }; }
  }
  return beste;
}

/** Lage, in der b möglichst viel von a bedeckt (für „passen sie aufeinander?“) */
export function aufeinander(a: readonly Zelle[], b: readonly Zelle[]): { lage: Lage8; gemeinsam: number } {
  const da = new Set(a.map(zellenName)), ga = grenzen(a);
  let beste: { lage: Lage8; gemeinsam: number } = { lage: [0, 0, 0], gemeinsam: -1 };
  for (const k of [0, 1, 3, 2, 4, 5, 7, 6]) {
    const gedreht = b.map((z) => drehe(k, z)), g = grenzen(gedreht);
    for (let dy = ga.y0 - g.y1; dy <= ga.y1 - g.y0; dy++) for (let dx = ga.x0 - g.x1; dx <= ga.x1 - g.x0; dx++) {
      const gemeinsam = gedreht.reduce((n, [x, y]) => n + (da.has(`${x + dx},${y + dy}`) ? 1 : 0), 0);
      if (gemeinsam > beste.gemeinsam) beste = { lage: [k, dx, dy], gemeinsam };
    }
  }
  return beste;
}
export const deckungsgleich = (a: readonly Zelle[], b: readonly Zelle[]): boolean => a.length === b.length && aufeinander(a, b).gemeinsam === a.length;

/** Liste aus 0 und 1 bzw. kleinen Zahlen, streng geprüft (Stände von außen) */
export const kleineZahlen = (wert: unknown, bis: number, laenge = 64): boolean => Array.isArray(wert) && wert.length <= laenge && wert.every((f) => Number.isInteger(f) && (f as number) >= 0 && (f as number) <= bis);
/** Zeilen eines Feldes als Text: „AAB / A.B“ */
export const feldText = (feld: readonly number[], spalten: number, zeichen: (wert: number, i: number) => string): string => feld.map((w, i) => (i && i % spalten === 0 ? " / " : "") + zeichen(w, i)).join("");
