// Pflanzen, Tiere und Häuser in echten Größen (Meter). Je Umgebung wird gestreut, was neben dem Wichtel gerade zu sehen ist:
// Neben einem Zwerg ragt Gras wie ein Wald auf, neben einem Riesen sind Bäume wie Gras.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const GRUEN = [0x6fa84a, 0x5b9743, 0x86b955];
/** Formen der Höhe 1 */
const FORM = {
  gras(b) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28,
        x = Math.cos(a) * 0.12,
        z = Math.sin(a) * 0.12,
        h = 0.65 + (i % 3) * 0.17,
        n = 0.16 + (i % 2) * 0.12;
      const s = [-Math.sin(a) * 0.055, 0, Math.cos(a) * 0.055];
      const m = [x * (1 + n), h * 0.6, z * (1 + n)],
        o = [x * (1 + n * 5), h, z * (1 + n * 5)];
      const v = (p, k) => [p[0] + s[0] * k, p[1], p[2] + s[2] * k],
        u = [x, 0, z];
      for (const dreh of [1, -1])
        b.dreiecke(
          [
            [v(u, dreh), v(u, -dreh), v(m, -dreh * 0.8)],
            [v(u, dreh), v(m, -dreh * 0.8), v(m, dreh * 0.8)],
            [v(m, dreh * 0.8), v(m, -dreh * 0.8), o],
          ],
          GRUEN[i % 3],
          { oben: 0xa6cc68 },
        );
    }
  },
  klee(b) {
    b.stange([0, 0, 0], [0.04, 0.82, 0], 0.025, 0x5b9743);
    for (let i = 0; i < 3; i++)
      b.kugel(0.26, 0x5fa24c, { p: [0.04 + Math.cos(i * 2.09) * 0.25, 0.86, Math.sin(i * 2.09) * 0.25], s: [1, 0.28, 1], n: 14 });
  },
  gaensebluemchen(b) {
    b.stange([0, 0, 0], [0.03, 0.88, 0.02], 0.02, 0x5b9743);
    for (let i = 0; i < 11; i++)
      b.kugel(0.1, 0xfffaf2, {
        p: [0.03 + Math.cos(i * 0.571) * 0.17, 0.9, 0.05 + Math.sin(i * 0.571) * 0.17],
        s: [1.15, 0.28, 0.6],
        r: [0, -i * 0.571, 0],
        n: 8,
        m: 6,
      });
    b.kugel(0.1, 0xf4c13d, { p: [0.03, 0.92, 0.05], s: [1, 0.6, 1], n: 12 });
    b.kugel(0.12, 0x6fa84a, { p: [0.12, 0.1, 0], s: [1.4, 0.3, 0.7], n: 10 });
  },
  tulpe(b, farbe = 0xf08a5d) {
    b.stange([0, 0, 0], [0, 0.75, 0], 0.022, 0x5b9743);
    b.kugel(0.14, farbe, { p: [0, 0.82, 0], s: [0.85, 1.25, 0.85], n: 14 });
    for (let i = 0; i < 4; i++) b.rolle(0.005, 0.07, 0.17, farbe, { p: [Math.cos(i * 1.57) * 0.07, 0.94, Math.sin(i * 1.57) * 0.07], n: 8 });
    for (const s of [-1, 1]) b.kugel(0.24, 0x6fa84a, { p: [s * 0.1, 0.26, 0], s: [0.22, 1.1, 0.5], r: [0, 0, -s * 0.35], n: 10 });
  },
  glockenblume(b) {
    b.stange([0, 0, 0], [0.05, 0.95, 0], 0.018, 0x5b9743);
    for (let i = 0; i < 5; i++)
      b.rolle(0.035, 0.085, 0.15, 0x8f7fd0, { p: [0.04 + (i % 2 ? 0.1 : -0.1), 0.9 - i * 0.13, 0.05], r: [0, 0, i % 2 ? 0.7 : -0.7], n: 10 });
  },
  pilz(b) {
    b.rolle(0.13, 0.17, 0.62, 0xfaf0dc, { p: [0, 0.31, 0], n: 16 });
    b.dazu(new THREE.SphereGeometry(0.46, 24, 12, 0, 6.29, 0, 1.6), 0xc98b4a, { p: [0, 0.54, 0], oben: 0xe0a863 });
    b.rolle(0.45, 0.4, 0.04, 0xf3dfba, { p: [0, 0.53, 0], n: 24 });
    for (const [a, h] of [
      [0.4, 0.5],
      [1.5, 0.85],
      [2.6, 0.45],
      [3.6, 0.8],
      [5, 0.55],
    ])
      b.kugel(0.065, 0xfff3da, {
        p: [Math.cos(a) * Math.cos(h) * 0.45, 0.54 + Math.sin(h) * 0.45, Math.sin(a) * Math.cos(h) * 0.45],
        s: [1, 0.7, 1],
        n: 10,
      });
  },
  kaefer(b) {
    b.kugel(0.55, 0xd2452f, { p: [0, 0.4, 0], s: [1.15, 0.95, 0.9], n: 20 });
    b.kugel(0.3, 0x2a2228, { p: [0.62, 0.36, 0], n: 14 });
    for (const [x, z] of [
      [-0.25, 0.3],
      [0.2, 0.34],
      [-0.05, -0.3],
      [-0.4, 0],
      [0.1, 0.05],
    ])
      b.kugel(0.11, 0x2a2228, { p: [x, 0.4 + Math.sqrt(Math.max(0, 0.27 - x * x * 0.7 - z * z)), z], s: [1, 0.5, 1], n: 10 });
    for (const s of [-1, 1]) b.kugel(0.07, 0xffffff, { p: [0.84, 0.48, s * 0.12], n: 8 });
  },
  stein(b) {
    b.brocken(0.62, 0xb9b0a2, { p: [0, 0.38, 0], s: [1.25, 0.9, 1], beule: 0.22 });
  },
  busch(b) {
    b.kugel(0.5, 0x4f8f45, { p: [0, 0.45, 0], oben: 0x86b955, s: [1.1, 0.95, 1], n: 18 });
    b.kugel(0.36, 0x578f43, { p: [0.45, 0.33, 0.1], oben: 0x86b955, n: 16 });
    b.kugel(0.34, 0x4f8f45, { p: [-0.46, 0.32, 0.06], oben: 0x7fb350, n: 16 });
    for (const [x, y, z] of [
      [0.15, 0.6, 0.45],
      [-0.2, 0.75, 0.32],
      [0.55, 0.42, 0.4],
      [-0.45, 0.4, 0.38],
      [0, 0.35, 0.5],
    ])
      b.kugel(0.05, 0xf6a5b0, { p: [x, y, z], n: 8, m: 6 });
  },
  baum(b) {
    b.rolle(0.045, 0.075, 0.5, 0x8a6244, { p: [0, 0.25, 0], n: 10 });
    b.kugel(0.27, 0x55934a, { p: [0, 0.66, 0], oben: 0x9cc75c, s: [1.05, 1.05, 1], n: 18 });
    b.kugel(0.18, 0x55934a, { p: [0.2, 0.55, 0.06], oben: 0x86b955, n: 14 });
    b.kugel(0.17, 0x4f8f45, { p: [-0.2, 0.56, 0.05], oben: 0x86b955, n: 14 });
    b.kugel(0.18, 0x6aa550, { p: [0.03, 0.82, 0.03], oben: 0xaed06c, n: 14 });
  },
  tanne(b) {
    b.rolle(0.035, 0.05, 0.2, 0x7a5539, { p: [0, 0.1, 0] });
    for (let i = 0; i < 4; i++) b.rolle(0.01 + (3 - i) * 0.02, 0.24 - i * 0.05, 0.3, 0x2f7a5c, { p: [0, 0.28 + i * 0.19, 0], oben: 0x5da577, n: 14 });
  },
  haus(b) {
    b.kasten(0.95, 0.55, 0.7, 0xfbeed6, { p: [0, 0.27, 0] });
    b.dreiecke(
      [
        [
          [-0.55, 0.52, 0.42],
          [0.55, 0.52, 0.42],
          [0.55, 1, 0],
        ],
        [
          [-0.55, 0.52, 0.42],
          [0.55, 1, 0],
          [-0.55, 1, 0],
        ],
        [
          [0.55, 0.52, -0.42],
          [-0.55, 0.52, -0.42],
          [-0.55, 1, 0],
        ],
        [
          [0.55, 0.52, -0.42],
          [-0.55, 1, 0],
          [0.55, 1, 0],
        ],
      ],
      0xb8604a,
    );
    b.dreiecke(
      [
        [
          [0.475, 0.55, 0.35],
          [0.475, 0.55, -0.35],
          [0.475, 0.96, 0],
        ],
        [
          [-0.475, 0.55, -0.35],
          [-0.475, 0.55, 0.35],
          [-0.475, 0.96, 0],
        ],
      ],
      0xfbeed6,
    );
    b.kasten(0.17, 0.32, 0.03, 0x7a5539, { p: [0, 0.16, 0.355] });
    for (const x of [-0.29, 0.29]) b.kasten(0.17, 0.17, 0.03, 0x7fb3c4, { p: [x, 0.31, 0.355] });
    b.kasten(0.1, 0.25, 0.1, 0x9c7a63, { p: [0.28, 0.92, -0.12] });
  },
  kirche(b) {
    b.kasten(0.24, 0.6, 0.24, 0xf6e7cc, { p: [-0.2, 0.3, 0] });
    b.rolle(0.005, 0.19, 0.4, 0x4c7f8e, { p: [-0.2, 0.8, 0], n: 4, r: [0, 0.785, 0] });
    b.kasten(0.5, 0.3, 0.24, 0xf6e7cc, { p: [0.15, 0.15, 0] });
    b.dreiecke(
      [
        [
          [-0.1, 0.3, 0.14],
          [0.42, 0.3, 0.14],
          [0.42, 0.46, 0],
        ],
        [
          [-0.1, 0.3, 0.14],
          [0.42, 0.46, 0],
          [-0.1, 0.46, 0],
        ],
        [
          [0.42, 0.3, 0.12],
          [0.42, 0.3, -0.12],
          [0.42, 0.46, 0],
        ],
      ],
      0xb8604a,
    );
    b.kasten(0.07, 0.12, 0.02, 0x6b5a4a, { p: [-0.2, 0.42, 0.125] });
    for (const x of [0.02, 0.16, 0.3]) b.kasten(0.05, 0.14, 0.02, 0x7fb3c4, { p: [x, 0.16, 0.125] });
  },
  huegel(b) {
    b.dazu(new THREE.SphereGeometry(1, 26, 12, 0, 6.29, 0, 1.57), 0x6fa353, { s: [1.7, 1, 1.3], oben: 0xa9cc72 });
    for (const [x, z] of [
      [0.3, 0.9],
      [-0.5, 0.75],
      [0.8, 0.55],
      [-0.1, 0.95],
      [-0.9, 0.5],
    ]) {
      const y = Math.sqrt(Math.max(0, 1 - (x / 1.7) ** 2 - (z / 1.3) ** 2));
      b.rolle(0.003, 0.05, 0.14, 0x3f8560, { p: [x, y + 0.05, z], n: 8 });
    }
  },
  berg(b) {
    const fels = (c, x, y) => c.set(y > 0.62 ? 0xfdfcf8 : y > 0.35 ? 0xa9a6b0 : 0x8f9a86);
    for (const [r, h, x, z] of [
      [0.75, 1, 0, 0],
      [0.55, 0.68, 0.62, 0.1],
      [0.5, 0.58, -0.6, 0.14],
    ]) {
      const g = new THREE.ConeGeometry(r, h, 9, 5),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / h + 0.5,
          k = 1 + Math.sin(p.getX(i) * 23 + p.getZ(i) * 17 + i) * 0.1 * (1 - y);
        p.setXYZ(i, p.getX(i) * k, y * h, p.getZ(i) * k);
      }
      b.dazu(g, fels, { p: [x, 0, z], flach: true });
    }
  },
  wolke(b) {
    for (const [x, y, r] of [
      [0, 0.5, 0.5],
      [0.6, 0.38, 0.38],
      [-0.6, 0.36, 0.36],
      [1, 0.26, 0.24],
      [-0.95, 0.24, 0.22],
    ])
      b.kugel(r, 0xfffaf4, { p: [x, y, 0], s: [1.15, 0.85, 0.8], n: 16 });
  },
};
/** wirkliche Höhe in Metern und Häufigkeit. hoch: schwebt in dieser Höhe */
const ARTEN = {
  kaefer: { m: 0.012, viel: 0.35 },
  klee: { m: 0.05, viel: 1 },
  gras: { m: 0.12, viel: 1.7 },
  gaensebluemchen: { m: 0.13, viel: 0.8 },
  pilz: { m: 0.16, viel: 0.45 },
  glockenblume: { m: 0.4, viel: 0.5 },
  tulpe: { m: 0.45, viel: 0.5 },
  stein: { m: 0.35, viel: 0.5 },
  busch: { m: 1.4, viel: 0.8 },
  baum: { m: 9, viel: 1.1 },
  tanne: { m: 13, viel: 0.9 },
  haus: { m: 7, viel: 0.35 },
  kirche: { m: 32, viel: 0.22 },
  huegel: { m: 90, viel: 0.8 },
  berg: { m: 900, viel: 0.9 },
};
/** halbe Tiefe je Höhe: so weit hinter dem Weg muss es stehen */
const TIEFE = { huegel: 1.8, berg: 1.1, busch: 0.72, stein: 0.85, haus: 0.66, pilz: 0.52 },
  HOECHSTENS = { berg: 9, busch: 6, stein: 2.6, pilz: 7 }; // größer wäre es nur noch eine Wand
const MASSIV = new Set(["huegel", "berg"]), // darin steht nichts, sonst schaut nur eine Turmspitze heraus
  drin = (q, x, z) => ((x - q.x) / (1.7 * q.s)) ** 2 + ((z - q.z) / (1.3 * q.s)) ** 2 < 1;
const speicher = new Map();
function form(art) {
  if (!speicher.has(art)) {
    const b = new Bau();
    FORM[art](b);
    const netz = b.netz();
    speicher.set(art, netz.geometry);
  }
  return speicher.get(art);
}
/** Formen vergessen (Spielende), die Bühne hat ihren Speicher schon freigegeben */
export const vergissFormen = () => speicher.clear();

const lage = new THREE.Object3D(),
  ton = new THREE.Color();
export function netzAus(art, orte) {
  const n = new THREE.InstancedMesh(form(art), stoff, orte.length),
    r = wuerfel(orte.length * 7 + art.length);
  orte.forEach(([x, y, z, s, d = r.zahl() * 6.28], i) => {
    lage.position.set(x, y, z);
    lage.rotation.set(0, art === "haus" || art === "kirche" || art === "berg" ? (r.zahl() - 0.5) * 0.9 : d, 0);
    lage.scale.setScalar(s);
    lage.updateMatrix();
    n.setMatrixAt(i, lage.matrix);
    const hell = 0.9 + r.zahl() * 0.18;
    n.setColorAt(i, ton.setRGB(hell, hell, hell * 0.98));
  });
  n.frustumCulled = false;
  return n;
}
/**
 * Umgebung für einen Wichtel der Größe h ab Ort x (Meter). Gibt eine Gruppe in Metern zurück.
 * da: was in dieser Welt schon steht, wird ergänzt. Hügel und Häuser weichen einander aus
 * frei: [[von, bis] …] Bereiche entlang des Wegs, in denen vorne und nah hinten nichts stehen soll (in Metern)
 */
export function streue(h, x, saat, frei = [], laenge = 9, da = { massive: [], bauten: [] }) {
  const g = new THREE.Group(),
    r = wuerfel(saat);
  for (const [art, { m, viel }] of Object.entries(ARTEN).reverse()) {
    const d = m / h; // so groß neben dem Wichtel
    if (d < 0.035 || d > (HOECHSTENS[art] ?? 13)) continue;
    const massiv = MASSIV.has(art),
      n = Math.round(viel * (d < 0.12 ? 85 : d < 0.35 ? 55 : d < 1 ? 26 : d < 3 ? 12 : 5)),
      orte = [];
    for (let i = 0; i < n; i++) {
      const s = d * (0.72 + r.zahl() * 0.56),
        vorn = d < 0.3 && r.zahl() < 0.3,
        z = vorn ? 0.62 + r.zahl() * 1.9 : -(0.62 + s * (TIEFE[art] ?? 0.38) + r.zahl() ** 1.4 * (4 + s * 1.6)),
        ex = -5 + r.zahl() * (laenge + 5) - z * 0.1;
      if (z > -2.6 && s > 0.12 && frei.some(([a, b]) => x + ex * h > a && x + ex * h < b)) continue;
      const px = x + ex * h,
        pz = z * h;
      if (da.massive.some((q) => drin(q, px, pz))) continue;
      if (massiv && da.bauten.some((q) => drin({ x: px, z: pz, s: s * h }, q.x, q.z))) continue;
      orte.push([px, 0, pz, s * h]);
    }
    if (!orte.length) continue;
    const liste = massiv ? da.massive : art === "haus" || art === "kirche" ? da.bauten : null;
    liste?.push(...orte.map(([ox, , oz, s]) => ({ x: ox, z: oz, s })));
    const netz = netzAus(art, orte);
    netz.castShadow = d > 0.25;
    netz.receiveShadow = d > 0.6;
    g.add(netz);
  }
  if (h > 45) {
    const orte = Array.from({ length: 7 }, (_, i) => [
      x + (-4 + i * 2.1 + r.zahl()) * h,
      (0.95 + r.zahl() * 1.5) * h,
      -(1.2 + r.zahl() * 3) * h,
      (0.22 + r.zahl() * 0.25) * h,
      0,
    ]);
    const netz = netzAus("wolke", orte);
    g.add(netz);
  }
  return g;
}
