// Höhenmodell und Wege (x = Osten, z = Süden)
// ------------------------------------------------------------------ Gelände
// Die Ankunft bei (0, 50) liegt eben, damit man über den Burggraben hinweg auf das Torhaus sieht. Nach Westen steigt der Klippenpfad bis auf gut 3 m, südlich davon bricht die Küste ab.
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const FLAT = [[-49, -55, 39, 33], [36, -13, 105, 13], [-117, 17, -53, 67], [-107, 60, -85, 78]]; // Burg, Gruft, Höhle, Strand: eben
const distRect = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));
const inner = (r, x, z) => Math.min(x - r[0], r[2] - x, z - r[1], r[3] - z);
const segDist = (x, z, ax, az, bx, bz) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)); };

// Burggraben vor der Südmauer: Mittellinie, Wasserspiegel und Tiefe. Unter der Brücke (|x| < 3) liegen die Ufer genau gerade.
export const MOAT = { x0: -14, x1: 27, z: 20.3, water: -1.35, half: 4.95 };
export const moatDist = (x, z) => segDist(x, z, MOAT.x0, MOAT.z, MOAT.x1, MOAT.z) + (0.38 * Math.sin(x * 0.9 + 1) + 0.22 * Math.sin(x * 2.3 + z * 0.7)) * smooth(3.5, 7, Math.abs(x));
const moat = (x, z) => (z < 12.6 || z > 30 || x < -24 || x > 37 ? 0 : 2.9 * smooth(6.6, 3.2, moatDist(x, z)));

// Klippe: Kante (z) der Küste westlich der Ankunft, mit einer Kanzel bei x = -28
export const cliffEdge = x => 49.5 + 0.55 * Math.sin(x * 0.31) + 0.35 * Math.sin(x * 0.83 + 1) + 2.0 * Math.exp(-(((x + 28) / 3.2) ** 2));
const ridge = x => 3.2 * smooth(-3, -23, x) * smooth(-52.8, -35.5, x);

export function terrainHeight(x, z) {
  const d = Math.min(...FLAT.map(r => distRect(r, x, z)));
  if (d > 0) {
    const m = smooth(2.5, 20, d), c = smooth(50, 61, z);
    const hills = 2.6 * Math.sin(x * 0.043 + 0.7) * Math.cos(z * 0.051 - 0.4) + 1.4 * Math.sin(x * 0.097 + z * 0.071 + 2.0) + 0.5 * Math.sin(x * 0.21 - z * 0.17);
    let h = m * (Math.max(hills + 1.2, -0.9) * (1 - c) - 2.6 * c);
    if (z > 30 && x < 18 && x > -54) { // Ankunft
      const k = 1 - smooth(6, 16, Math.abs(x)), top = -0.10 * smooth(33, 46, z) * (1 - c) - 2.6 * c; h = mix(h, top, k);
      const w = smooth(-5, -13, x); // Klippenpfad
      if (w > 0) { const land = ridge(x) * smooth(32.6, 42.5, z) + 0.10 * Math.sin(x * 1.1 + z * 0.8) * smooth(34, 37, z) * smooth(2, 4, pathDist(x, z)), e = cliffEdge(x), fall = smooth(e, e + 3.0 + 0.5 * Math.sin(x * 1.7), z); h = mix(h, mix(land, -3.6, fall), w); }
    }
    return h;
  }
  const bump = Math.sin(x * 0.8 + 1) * Math.sin(z * 0.7) + 0.5 * Math.sin(x * 1.9 + z * 1.3);
  const B = [-45, 15, -27, 29], G = [13, -9, 28, 9];
  let e = inner(B, x, z);
  if (e > 0) return 0.3 * bump * smooth(0.6, 3, e) * smooth(2.2, 4.5, Math.hypot(x + 36, z - 23)) * smooth(0.3, 2.5, distRect([-33.5, 14, -28.5, 22.5], x, z));
  e = inner(G, x, z);
  if (e > 0) return 0.3 * bump * smooth(0.6, 3, e) * smooth(1.8, 3.8, Math.abs(z));
  return -moat(x, z);
}
export const PATHS = [[[0, 12], [0, 28], [0.9, 34], [-0.8, 40], [0.5, 45], [0, 50], [-0.4, 53]], [[-0.4, 40.5], [-7, 42], [-16, 45], [-27, 46.6], [-37, 45.9], [-46, 42.6], [-56, 40]], [[-27, 46.6], [-28, 49.6]]]; // geschwungene Wege, Abzweig zur Kanzel
export const pathDist = (x, z) => { let d = 1e9; for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1])); return d; };
