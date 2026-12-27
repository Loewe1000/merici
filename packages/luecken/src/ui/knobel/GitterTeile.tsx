// Bausteine für Bretter auf dem Gitter mit genauen Längen: Schild mit „5“ oder „√13“ (Wurzel mit Dach), Platzsuche für solche Schilder,
// Achsenzahlen und Saum. Farben und Schrift: gitterteile.css, Wurzelklasse knb-gitterbrett.
import type { Punkt } from "../../content/knobel";
import "./gitterteile.css";

/** Vergrößerung von Punkten, Schildern und Figuren auf großen Schirmen, in Kästchen je Bildpunkt */
export const massstab = (px: number, ab = 46): number => Math.max(1, px / ab) / px;
export const zwischen = (a: Punkt, b: Punkt, s: number): Punkt => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];

const breiteVon = (s: string) => [...s].reduce((b, z) => b + (/[,.]/.test(z) ? 0.3 : /\s/.test(z) ? 0.2 : z === "%" ? 0.85 : 0.6), 0);
/** Breite eines Schilds in Bildpunkten (Schriftgröße g) */
export const schildBreite = (text: string, g = 15): number => breiteVon(text.replace("√", "")) * g + (text.startsWith("√") ? 0.72 * g : 0) + 8;

/** Breite und Höhe eines Schilds in Kästchen, für schildOrte */
export const schildMasse = (text: string, k: number, g = 15, nummer = false): [number, number] => [(schildBreite(text, g) + (nummer ? 1.08 * g : 0)) * k, 1.44 * g * k];

/**
 * Zahl, Länge oder Prozentwert auf hellem Grund; bei = Mitte in Kästchen (y nach oben), k = Maßstab, g = Schriftgröße in Bildpunkten.
 * nr = laufende Nummer in einem farbigen Feld davor; ohne text steht nur die Nummer da.
 */
export function Schild({ text = "", nr, bei, k, g = 15, klasse = "" }: { text?: string; nr?: number; bei: Punkt; k: number; g?: number; klasse?: string }) {
  const wurzel = text.startsWith("√"), zahl = text.replace("√", ""), w = breiteVon(zahl) * g, haken = wurzel ? 0.72 * g : 0, feld = text ? schildBreite(text, g) : 0, vorn = nr === undefined ? 0 : 1.08 * g, breite = feld + vorn, links = breite / 2 - feld / 2 - (w + haken) / 2, h = 1.44 * g, r = 0.36 * g;
  return (
    <g className={`gb-schild ${klasse}`} transform={`translate(${bei[0]} ${-bei[1]}) scale(${k})`} aria-hidden="true">
      <rect x={-breite / 2} y={-h / 2} width={breite} height={h} rx={r} />
      {nr !== undefined && <><path className="nummernfeld" d={text ? `M${-breite / 2 + vorn} ${-h / 2}V${h / 2}H${-breite / 2 + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${-h / 2 + r}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${-breite / 2} 0a${breite / 2} ${h / 2} 0 1 0 ${breite} 0a${breite / 2} ${h / 2} 0 1 0 ${-breite} 0Z`} /><text className="nummer" x={-breite / 2 + vorn / 2} y={0.04 * g} fontSize={0.86 * g}>{nr}</text></>}
      {wurzel && <path className="wurzel" d={`M${links} ${0.08 * g}l${0.14 * g} ${-0.08 * g}l${0.2 * g} ${0.48 * g}l${0.3 * g} ${-1.04 * g}H${links + haken + w}`} strokeWidth={0.085 * g} />}
      {text && <text x={links + haken + w / 2} y={0.04 * g} fontSize={g}>{zahl}</text>}
    </g>
  );
}

/** Strecke für schildOrte zu einem Bogen mit Scheitel h: am Scheitel parallel zur Sehne und so kurz, dass sie dicht am Bogen bleibt */
export const amBogen = (a: Punkt, h: Punkt, b: Punkt): readonly [Punkt, Punkt] => {
  const v: Punkt = [h[0] - (a[0] + b[0]) / 2, h[1] - (a[1] + b[1]) / 2], s = Math.hypot(...v) < 0.02 ? 0 : 0.15, p = zwischen(a, b, s), q = zwischen(a, b, 1 - s);
  return [[p[0] + v[0], p[1] + v[1]], [q[0] + v[0], q[1] + v[1]]];
};
/** Rechteck um einen Punkt, das frei bleiben soll (Kästchen) */
export interface Hindernis { bei: Punkt; b: number; h: number }
/**
 * Plätze für Schilder an Strecken: auf der Strecke oder dicht daneben, ohne Hindernisse, andere Schilder und möglichst auch andere Strecken zu verdecken.
 * masse = Breite und Höhe je Schild; kurz = Strecken, die kürzer sind, bekommen ihr Schild daneben. Alles in Kästchen.
 */
export function schildOrte(strecken: readonly (readonly [Punkt, Punkt])[], masse: readonly (readonly [number, number])[], hindernisse: readonly Hindernis[], rand: { xMin: number; xMax: number; yMin: number; yMax: number }, kurz = 0): Punkt[] {
  const deckt = (p: Punkt, [b, h]: readonly [number, number], q: Punkt, c: number, g: number) => (Math.max(0, Math.min(p[0] + b / 2, q[0] + c / 2) - Math.max(p[0] - b / 2, q[0] - c / 2)) * Math.max(0, Math.min(p[1] + h / 2, q[1] + g / 2) - Math.max(p[1] - h / 2, q[1] - g / 2))) / (b * h);
  /** Anteil der Strecke cd, gemessen an der Höhe des Schilds, der unter ihm liegt */
  const drunter = (p: Punkt, [b, h]: readonly [number, number], c: Punkt, d: Punkt) => {
    let von = 0, bis = 1;
    for (const [i, halb] of [[0, b / 2], [1, h / 2]]) { const u = d[i] - c[i], lo = p[i] - halb - c[i], hi = p[i] + halb - c[i]; if (Math.abs(u) < 1e-9) { if (lo > 0 || hi < 0) return 0; } else { von = Math.max(von, Math.min(lo / u, hi / u)); bis = Math.min(bis, Math.max(lo / u, hi / u)); } }
    return bis > von ? Math.min(1, ((bis - von) * Math.hypot(d[0] - c[0], d[1] - c[1])) / h) : 0;
  };
  const orte: (Punkt | null)[] = strecken.map(() => null);
  for (let runde = 0; runde < 3; runde++) strecken.forEach(([a, b], i) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, m = masse[i], quer = 0.55 * (Math.abs(nx) * m[0] + Math.abs(ny) * m[1]);
    let beste = Infinity;
    for (let s = 0.2; s < 0.81; s += 0.05) for (const q of [0, 1, -1]) {
      const p: Punkt = [a[0] + s * (b[0] - a[0]) + q * nx * quer, a[1] + s * (b[1] - a[1]) + q * ny * quer];
      if (p[0] - m[0] / 2 < rand.xMin || p[0] + m[0] / 2 > rand.xMax || p[1] - m[1] / 2 < rand.yMin || p[1] + m[1] / 2 > rand.yMax) continue;
      let wert = Math.abs(s - 0.5) * 0.8 + (q ? 1 : l < kurz ? 3 : 0);
      for (const o of hindernisse) wert += 9 * deckt(p, m, o.bei, o.b, o.h);
      orte.forEach((o, j) => { if (o && j !== i) wert += 12 * deckt(p, m, o, masse[j][0] * 1.08, masse[j][1] * 1.15); });
      strecken.forEach(([c, d], j) => { if (j !== i) wert += 0.7 * drunter(p, m, c, d); });
      if (wert < beste - 1e-9) { beste = wert; orte[i] = p; }
    }
  });
  return orte.map((o, i) => o ?? zwischen(strecken[i][0], strecken[i][1], 0.5));
}
