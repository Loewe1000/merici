// Schattenlabor, reine Geometrie (ohne three.js, läuft im Selbsttest). Licht breitet sich geradlinig aus: Ein Punkt liegt im Schatten, wenn die
// gerade Strecke von der Lampe zu ihm durch einen Gegenstand geht. Koordinaten: Schirm in der Ebene z = 0, Tisch in der Ebene y = 0,
// die Lampe steht vor dem Schirm (z > 0), x nach rechts. Eine Einheit entspricht etwa 10 cm.

export interface P3 { x: number; y: number; z: number }
export interface Quader { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }

/** Vergrößerung des Schattens eines Gegenstands im Abstand z vom Schirm bei einer Lampe im Abstand lz */
export const vergroesserung = (z: number, lz: number) => lz / (lz - z);
/** Abstand vom Schirm, bei dem der Schatten m-mal so groß wie der Gegenstand ist */
export const abstandFuer = (m: number, lz: number) => lz * (1 - 1 / m);

/** Wohin die Lampe l den Punkt p auf den Schirm wirft */
export function schattenPunkt(p: P3, l: P3): { x: number; y: number } {
  const m = vergroesserung(p.z, l.z);
  return { x: l.x + (p.x - l.x) * m, y: l.y + (p.y - l.y) * m };
}
/** Umkehrung: Punkt im Abstand z vom Schirm, dessen Schatten bei (x, y) liegt */
export function vorDemSchirm(x: number, y: number, z: number, l: P3): P3 {
  const s = 1 / vergroesserung(z, l.z);
  return { x: l.x + (x - l.x) * s, y: l.y + (y - l.y) * s, z };
}

/** Geht die Strecke von a nach b durch den Quader? */
export function trifftQuader(a: P3, b: P3, q: Quader): boolean {
  let von = 0, bis = 1;
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, q.x0, q.x1], [a.y, b.y - a.y, q.y0, q.y1], [a.z, b.z - a.z, q.z0, q.z1]] as const) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    const t0 = (lo - p) / d, t1 = (hi - p) / d;
    von = Math.max(von, Math.min(t0, t1));
    bis = Math.min(bis, Math.max(t0, t1));
  }
  return von <= bis;
}

export interface Ball extends P3 { r: number }
/** Kommt die Strecke von a nach b der Mitte der Kugel näher als ihr Radius? */
export function trifftBall(a: P3, b: P3, k: Ball): boolean {
  const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, n = d.x * d.x + d.y * d.y + d.z * d.z;
  const t = n < 1e-12 ? 0 : Math.min(1, Math.max(0, ((k.x - a.x) * d.x + (k.y - a.y) * d.y + (k.z - a.z) * d.z) / n));
  return Math.hypot(a.x + t * d.x - k.x, a.y + t * d.y - k.y, a.z + t * d.z - k.z) <= k.r;
}

export const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Winkel in Grad auf −180 bis 180 */
export const winkelDiff = (g: number) => ((((g + 180) % 360) + 360) % 360) - 180;

/** Schatten einer Reihe von Punkten auf dem Schirm: linker und rechter Rand */
export function raender(punkte: readonly P3[], l: P3): [number, number] {
  const xs = punkte.map((p) => schattenPunkt(p, l).x);
  return [Math.min(...xs), Math.max(...xs)];
}
/** senkrechte Kanten eines Quaders in der Höhe y */
export const kanten = (q: Quader, y = 1): P3[] => [q.x0, q.x1].flatMap((x) => [q.z0, q.z1].map((z) => ({ x, y, z })));

/** Anteil der Punkte, die das Licht der Lampe trifft (0 = ganz im Schatten, 1 = ganz im Licht) */
export const lichtanteil = (punkte: readonly P3[], l: P3, ...qs: (Quader | Ball)[]): number => punkte.filter((p) => !qs.some((q) => ("r" in q ? trifftBall(l, p, q) : trifftQuader(l, p, q)))).length / punkte.length;

const raster = (x: number, y0: number, y1: number, z: number, breite: number): P3[] =>
  [-0.5, -0.25, 0, 0.25, 0.5].flatMap((a) => [0, 0.25, 0.5, 0.75, 1].map((b) => ({ x: x + a * breite, y: y0 + b * (y1 - y0), z })));

// ---- Haus vor dem Schirm, Lampe fährt davor hin und her
export const HAUS: Quader = { x0: -0.95, x1: 0.95, y0: 0, y1: 1.6, z0: 3, z1: 4 };
export const FLEDERMAUS = { x: 2.25, y: 0.95, breite: 1.25, hoehe: 1.1, z: 0.25 };
export const LAMPE_Z = 8.5;
export const lampeHaus = (x: number, z = LAMPE_Z): P3 => ({ x, y: 1, z });
export const fledermausPunkte = raster(FLEDERMAUS.x, FLEDERMAUS.y - FLEDERMAUS.hoehe / 2, FLEDERMAUS.y + FLEDERMAUS.hoehe / 2, FLEDERMAUS.z, FLEDERMAUS.breite);

// ---- Figuren auf dem Boden hinter einer Mauer (Blick von oben)
export const MAUER: Quader = { x0: -0.95, x1: 0.95, y0: 0, y1: 1.25, z0: 3, z1: 4 };
/** so stehen die Figuren aus figuren.ts auf der Bühne: vergrößert und nach hinten geneigt (rad) */
export const FIGUR = { abstand: 0.72, groesse: 1.15, neigung: 0.35 };
/** Umriss der Figuren aus Kugeln: x, y, Radius */
const FIGUREN = {
  vampir: [[0, 0.1, 0.24], [0, 0.26, 0.18], [0, 0.42, 0.15], [0, 0.55, 0.19], [0, 0.69, 0.24]],
  eule: [[0, 0.2, 0.22], [0, 0.36, 0.29], [0, 0.52, 0.29], [0, 0.66, 0.25], [-0.17, 0.83, 0.08], [0.17, 0.83, 0.08]],
  blume: [[0, 0.1, 0.17], [0, 0.21, 0.21], [0, 0.34, 0.04], [0, 0.42, 0.11], [0, 0.71, 0.29]],
  tier: [[-0.14, 0.36, 0.23], [0.1, 0.36, 0.23], [0.26, 0.58, 0.18], [0.2, 0.78, 0.08], [-0.45, 0.3, 0.14], [-0.16, 0.1, 0.05], [0.16, 0.1, 0.05]],
} as const;
export type FigurArt = keyof typeof FIGUREN;
/** eine Figur als Hindernis: Auch sie wirft Schatten auf andere */
export const figurKoerper = (art: FigurArt, x: number, z: number): Ball[] => FIGUREN[art].map(([kx, y, r]) => ({ x: x + FIGUR.groesse * kx, y: FIGUR.groesse * Math.cos(FIGUR.neigung) * y, z: z - FIGUR.groesse * Math.sin(FIGUR.neigung) * y, r: FIGUR.groesse * r }));
export const figurPunkte = (art: FigurArt, x: number, z: number): P3[] => figurKoerper(art, x, z).flatMap((k) => [{ ...k, x: k.x - 0.8 * k.r }, { ...k, x: k.x + 0.8 * k.r }, { ...k, y: k.y + 0.8 * k.r }]).map((p) => ({ x: p.x, y: p.y, z: p.z }));
/** Aus der Mauer und aus anderen Figuren herausschieben */
export function platzSuchen(x: number, z: number, q: Quader | null, andere: readonly { x: number; z: number }[]): { x: number; z: number } {
  const r = FIGUR.abstand / 2;
  for (let i = 0; i < 6; i++) {
    for (const a of andere) {
      const d = Math.hypot(x - a.x, z - a.z);
      if (d < FIGUR.abstand) { const f = d < 1e-6 ? 1 : FIGUR.abstand / d; x = a.x + (d < 1e-6 ? FIGUR.abstand : (x - a.x) * f); z = a.z + (z - a.z) * f; }
    }
    if (q && x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) {
      const wege = [[x - (q.x0 - r), -1, 0], [q.x1 + r - x, 1, 0], [z - (q.z0 - r), 0, -1], [q.z1 + r - z, 0, 1]] as const;
      const [d, dx, dz] = [...wege].sort((a, b) => a[0] - b[0])[0]!;
      x += dx * d; z += dz * d;
    }
  }
  return { x, z };
}

// ---- Zwei gleich große Kugeln, jede hat ihren Abstand zum Schirm
export const LAMPE_MITTE: P3 = { x: 0, y: 1.9, z: 9 };
export const KUGEL_R = 0.42;
/** Schneemann auf dem Schirm: Mitte und Radius der beiden Schattenkreise */
export const SCHNEEMANN = { bauch: { y: 1.3, r: 1.3 }, kopf: { y: 3.25, r: 0.8 } };
export type Kugel = keyof typeof SCHNEEMANN;
export const kugelZiel = (k: Kugel) => abstandFuer(SCHNEEMANN[k].r / KUGEL_R, LAMPE_MITTE.z);
/** Höhe der Kugel über dem Tisch, damit ihr Schatten am Ziel die richtige Höhe hat */
export const kugelHoehe = (k: Kugel) => vorDemSchirm(0, SCHNEEMANN[k].y, kugelZiel(k), LAMPE_MITTE).y;
/** Radius des Schattens, wenn die Kugel den Abstand z vom Schirm hat */
export const kugelSchatten = (z: number) => KUGEL_R * vergroesserung(z, LAMPE_MITTE.z);

// ---- Maus fest, die Lampe kommt näher; Ballon und Lampe fest, der Schirm fährt
export const MAUS_Z = 3;
export const lampeMaus = (z: number): P3 => ({ x: 0, y: 0.45, z });
export const BALLON_Z = 5.6;
/** Vergrößerung auf einem Schirm in der Ebene z = s */
export const vergroesserungSchirm = (z: number, lz: number, s: number) => (lz - s) / (lz - z);

// ---- Drehteller, Achse im Abstand TELLER_Z vom Schirm
export const TELLER_Z = 4.6;
/** weit entfernte Lampe: Ihr Licht ist fast parallel, deshalb hat der Schatten einer Dose gerade Seiten */
export const LAMPE_FERN: P3 = { x: 0, y: 1.9, z: 160 };

// ---- Lichterkette: 1, 2, 4 bis 32 Lampen, immer auf dieselbe Breite verteilt
export const KETTE = { breite: 3.2, y: 1.9, z: 8.5, stufen: 5 };
/** Stellung des Reglers (0 bis 5) in Lampen */
export const kettenZahl = (regler: number) => 2 ** Math.round(grenze(regler, 0, KETTE.stufen));
/** Orte der n Lampen; m ist die Mitte der Kette */
export const kettenLampen = (n: number, m: { x: number; z: number }): P3[] => Array.from({ length: n }, (_, i) => ({ x: m.x + (n === 1 ? 0 : (i / (n - 1) - 0.5) * KETTE.breite), y: KETTE.y, z: m.z }));
/** Breite des Übergangs von hell zu dunkel auf der Leinwand, hinter einer Kante im Abstand z */
export const uebergang = (z: number, lz = KETTE.z) => (KETTE.breite * z) / (lz - z);

// ---- Himmel: Die Sonne steht weit weg in Richtung −x, die Erde im Nullpunkt. Winkel in Grad, 0 = Richtung zur Sonne
export const BAHN_R = 3.4, ERDE_R = 1, MOND_R = 0.32;
/** Ort des Mondes; die Bahn ist gekippt (stark übertrieben), beim Vollmond steht er deshalb über dem Erdschatten */
export function mondOrt(winkel: number, neigung: number): P3 {
  const a = (winkel * Math.PI) / 180;
  return { x: -BAHN_R * Math.cos(a), y: -neigung * Math.cos(a), z: BAHN_R * Math.sin(a) };
}
/** beleuchteter Teil des Mondes, von der Erde aus gesehen: 0 = Neumond, 1 = Vollmond */
export const mondLicht = (winkel: number) => (1 - Math.cos((winkel * Math.PI) / 180)) / 2;
