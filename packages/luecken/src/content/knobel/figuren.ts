// Reine Geometrie zu den Brettern: Kästchenfiguren (Umfang, Zusammenhang, Rechtecke, Spiegelung), Vielecke im Gitter, Würfelgebäude.
import type { Zelle } from "./typen";

const NACHBARN: readonly Zelle[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const menge = (zellen: readonly Zelle[]) => new Set(zellen.map(([x, y]) => `${x},${y}`));

/** Umfang in Kästchenlängen (Löcher zählen mit) */
export function umfang(zellen: readonly Zelle[]): number {
  const hat = menge(zellen);
  let n = 0;
  for (const [x, y] of zellen) for (const [dx, dy] of NACHBARN) if (!hat.has(`${x + dx},${y + dy}`)) n++;
  return n;
}

/** Zahl der zusammenhängenden Teile (Nachbarn über eine Seite) */
export function teile(zellen: readonly Zelle[]): number {
  const offen = menge(zellen);
  let n = 0;
  while (offen.size) {
    n++;
    const start = offen.values().next().value as string;
    offen.delete(start);
    const stapel = [start];
    while (stapel.length) {
      const [x, y] = stapel.pop()!.split(",").map(Number);
      for (const [dx, dy] of NACHBARN) { const k = `${x + dx},${y + dy}`; if (offen.delete(k)) stapel.push(k); }
    }
  }
  return n;
}

/** Zahl aller Rechtecke (auch Quadrate), die ganz in der Figur liegen */
export function rechtecke(zellen: readonly Zelle[]): number {
  const hat = menge(zellen);
  let n = 0;
  for (const [x, y] of zellen) {
    let breit = Infinity;
    for (let h = 0; hat.has(`${x},${y + h}`); h++) {
      let b = 0;
      while (b < breit && hat.has(`${x + b},${y + h}`)) b++;
      breit = Math.min(breit, b);
      n += breit;
    }
  }
  return n;
}

/** Randlinien als Strecken zwischen Gitterpunkten (für die kräftige Umrisslinie) */
export function randstrecken(zellen: readonly Zelle[]): [Zelle, Zelle][] {
  const hat = menge(zellen);
  const out: [Zelle, Zelle][] = [];
  for (const [x, y] of zellen) {
    if (!hat.has(`${x},${y - 1}`)) out.push([[x, y], [x + 1, y]]);
    if (!hat.has(`${x},${y + 1}`)) out.push([[x, y + 1], [x + 1, y + 1]]);
    if (!hat.has(`${x - 1},${y}`)) out.push([[x, y], [x, y + 1]]);
    if (!hat.has(`${x + 1},${y}`)) out.push([[x + 1, y], [x + 1, y + 1]]);
  }
  return out;
}

/** Punkte außen herum geordnet (nach dem Winkel um die Mitte), damit sich die Seiten eines Vierecks nicht kreuzen */
export function rundherum(punkte: readonly Zelle[]): Zelle[] {
  if (punkte.length < 3) return [...punkte];
  const mx = punkte.reduce((s, p) => s + p[0], 0) / punkte.length, my = punkte.reduce((s, p) => s + p[1], 0) / punkte.length;
  return [...punkte].sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx) || Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
}

/** Oberfläche eines Würfelgebäudes in Kästchen: oben und unten je ein Kästchen pro Turm, seitlich die Stufen zwischen den Türmen */
export function oberflaeche(hoehen: readonly number[], spalten: number): number {
  const zeilen = hoehen.length / spalten;
  const h = (x: number, y: number) => (x < 0 || y < 0 || x >= spalten || y >= zeilen ? 0 : hoehen[y * spalten + x] ?? 0);
  let n = 0;
  for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) {
    if (h(x, y) > 0) n += 2;
    for (const [dx, dy] of NACHBARN) n += Math.max(0, h(x, y) - h(x + dx, y + dy));
  }
  return n;
}

/** alle Rechtecke in der Figur als [Spalte, Zeile, Breite, Höhe], kleine zuerst (gleiche Zählung wie rechtecke) */
export function alleRechtecke(zellen: readonly Zelle[]): [number, number, number, number][] {
  const hat = menge(zellen), out: [number, number, number, number][] = [];
  for (const [x, y] of zellen) {
    let breit = Infinity;
    for (let h = 1; hat.has(`${x},${y + h - 1}`); h++) {
      let b = 0;
      while (b < breit && hat.has(`${x + b},${y + h - 1}`)) b++;
      breit = Math.min(breit, b);
      for (let w = 1; w <= breit; w++) out.push([x, y, w, h]);
    }
  }
  return out.sort((a, b) => a[2] * a[3] - b[2] * b[3] || a[1] - b[1] || a[0] - b[0] || a[3] - b[3]);
}
