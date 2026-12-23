// Kurvenflug: Weg des Fluges (Laserstrahl, Delfin, Surfer, Rakete) in Koordinaten, ohne React. Der Flug endet an der ersten
// Wand, die er trifft. Zeiten laufen von 0 (Abschuss) bis 1 (Ende des längsten Astes), überall gleich schnell.
import { wert, type KRunde, type Werte } from "./kurvenflug";

export interface FlugPunkt { x: number; y: number; t: number }
export interface Flug {
  /** sichtbare Stücke bis zum Einschlag, in Flugrichtung */
  stuecke: FlugPunkt[][];
  /** Teil der Kurve hinter einer Wand: dort kommt der Flug nicht an */
  rest: { x: number; y: number }[][];
  einschlaege: { x: number; y: number; t: number; wand: number }[];
}

/** Länge auf dem Bildschirm: Bildpunkte je Einheit in x- und y-Richtung */
export function flugWeg(r: KRunde, w: Werte, sx: number, sy: number): Flug {
  const f = r.fenster;
  // der Laser strahlt von der y-Achse in beide Richtungen, alles andere fliegt von links nach rechts
  const aeste: [number, number][] = r.spiel === "laser" ? [[0, f.x1], [0, f.x0]] : [[f.x0, f.x1]];
  const roh = aeste.map(([von, bis]) => {
    const stuecke: (FlugPunkt & { l: number })[][] = [];
    const rest: { x: number; y: number }[][] = [];
    let einschlag: { x: number; y: number; l: number; wand: number } | null = null;
    let offen = false, offenRest = false, l = 0;
    let vorX = von;
    const n = r.spiel === "laser" ? 240 : 480;
    for (let i = 0; i <= n; i++) {
      let x = von + ((bis - von) * i) / n;
      let y = wert(r, w, x);
      if (!einschlag && i > 0) {
        // Wand zwischen dem letzten und diesem Punkt? Die nächste in Flugrichtung zählt
        const treffer = r.waende
          .map((wd, j) => ({ wd, j, v: wert(r, w, wd.x) }))
          .filter(({ wd, v }) => (wd.x - vorX) * (wd.x - x) <= 0 && wd.x !== vorX && Number.isFinite(v) && v >= wd.von && v <= wd.bis)
          .sort((a, b) => Math.abs(a.wd.x - vorX) - Math.abs(b.wd.x - vorX))[0];
        if (treffer) {
          x = treffer.wd.x; y = treffer.v;
          const yk = Math.min(f.y1, Math.max(f.y0, y));
          const s = stuecke[stuecke.length - 1];
          if (offen && s && Math.abs(yk - y) < 0.2) {
            const q = s[s.length - 1];
            l += Math.hypot((x - q.x) * sx, (y - q.y) * sy);
            s.push({ x, y, t: 0, l });
          }
          einschlag = { x, y: yk, l, wand: treffer.j };
          offen = false;
        }
      }
      vorX = x;
      if (!Number.isFinite(y) || y < f.y0 - 0.2 || y > f.y1 + 0.2) { offen = false; offenRest = false; continue; }
      if (einschlag) {
        if (!offenRest) rest.push([]);
        offenRest = true;
        rest[rest.length - 1].push({ x, y });
        continue;
      }
      if (!offen) stuecke.push([]);
      offen = true;
      const s = stuecke[stuecke.length - 1];
      const q = s[s.length - 1];
      if (q) l += Math.hypot((x - q.x) * sx, (y - q.y) * sy);
      s.push({ x, y, t: 0, l });
    }
    return { stuecke, rest, einschlag: einschlag as { x: number; y: number; l: number; wand: number } | null, l };
  });
  const lang = Math.max(1, ...roh.map((a) => a.l));
  return {
    stuecke: roh.flatMap((a) => a.stuecke.filter((s) => s.length > 1).map((s) => s.map((p) => ({ x: p.x, y: p.y, t: p.l / lang })))),
    rest: roh.flatMap((a) => a.rest),
    einschlaege: roh.flatMap((a) => (a.einschlag ? [{ x: a.einschlag.x, y: a.einschlag.y, t: a.einschlag.l / lang, wand: a.einschlag.wand }] : [])),
  };
}

/** Wann kommt der Flug am Ziel vorbei? null = gar nicht (Wand davor, außerhalb des Bildes) */
export function ankunft(flug: Flug, x: number, y: number, tol: number): number | null {
  let beste: number | null = null, abstand = Infinity;
  for (const s of flug.stuecke) {
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1], b = s[i];
      if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
      const k = (x - a.x) / (b.x - a.x);
      const d = Math.abs(a.y + k * (b.y - a.y) - y);
      if (d < abstand) { abstand = d; beste = a.t + k * (b.t - a.t); }
    }
  }
  return abstand <= tol + 0.1 ? beste : null;
}

/** Punkte für eine Runde: beim ersten Versuch 30 (dazu die Krone), beim zweiten 20, danach 10 */
export const rundenPunkte = (versuche: number) => (versuche <= 1 ? 30 : versuche === 2 ? 20 : 10);

/** Periode 2π/b als Vielfaches von π, für b in Halbschritten („4π/3“) */
export function periodeText(b: number): string {
  const g = (p: number, q: number): number => (q === 0 ? p : g(q, p % q));
  let z = 4, n = Math.round(Math.abs(b) * 2);
  if (!n) return "";
  const t = g(z, n);
  z /= t; n /= t;
  return (z === 1 ? "π" : `${z}π`) + (n === 1 ? "" : `/${n}`);
}
