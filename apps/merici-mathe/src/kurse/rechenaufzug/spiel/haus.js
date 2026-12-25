// Das aufgeschnittene Hotel: je Etage ein eigenes Netz (damit das Licht einzeln angeht), Schacht, Zahlenleiste, Dach, Balkone, Straße, Stadt.
// Etage e liegt bei y = e bis e + 1. Der Schacht ist bei x = −1,1 bis 1,1, rechts daneben die Zahlenleiste, davor (z = 0) ist das Haus offen.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const rund = (b, h, t, r = 0.04) => new RoundedBoxGeometry(b, h, t, 1, r);
export const SCHACHT = 1.1,
  LEISTE = 1.15,
  TIEFE = 1.5;
const HOLZ = 0x9a6a42,
  HELLHOLZ = 0xd0a06a,
  WEISS = 0xf6efe2,
  MESSING = 0xe0b04a,
  GRUEN = 0x5fa35c;

// Einrichtung: tu(b, x, w, z) mit x = Mitte des Zimmers, w = Breite, Boden bei 0, Decke bei 0,92
const pflanze = (b, x, z, h = 0.5) => {
  b.rolle(0.09, 0.07, 0.15, 0xc9704a, { p: [x, 0.075, z] });
  for (let i = 0; i < 5; i++)
    b.kugel(0.1, i % 2 ? GRUEN : 0x7fbf6a, {
      p: [x + 0.09 * Math.cos(i * 2.4), 0.2 + (h - 0.2) * (i / 5), z + 0.07 * Math.sin(i * 2.4)],
      s: [1, 1.3, 1],
      n: 8,
      m: 6,
    });
};
const lampe = (b, x, z, h = 0.56) => b.stange([x, 0, z], [x, h, z], 0.018, MESSING).rolle(0.07, 0.14, 0.16, 0xffe2a0, { p: [x, h, z], n: 14 });
const bild = (b, x, y, br, h, farbe) =>
  b.dazu(rund(br + 0.06, h + 0.06, 0.03, 0.01), MESSING, { p: [x, y, -1.43] }).dazu(rund(br, h, 0.04, 0.01), farbe, { p: [x, y, -1.42] });
const teppich = (b, x, w, farbe) => b.dazu(rund(w, 0.02, 0.8, 0.01), farbe, { p: [x, 0.012, -0.6] });
const ZIMMER = [
  {
    wand: 0xd98f7a,
    tu(b, x, w) {
      // Schlafzimmer
      b.dazu(rund(1.15, 0.18, 0.7), HOLZ, { p: [x - 0.2, 0.13, -0.95] })
        .dazu(rund(1.1, 0.14, 0.66, 0.06), 0x5f86c4, { p: [x - 0.16, 0.27, -0.94] })
        .dazu(rund(0.3, 0.12, 0.5, 0.05), WEISS, { p: [x - 0.58, 0.34, -0.94] })
        .dazu(rund(0.08, 0.5, 0.74), HOLZ, { p: [x - 0.8, 0.27, -0.95] });
      lampe(b, x + w * 0.36, -1);
      bild(b, x + 0.05, 0.66, 0.4, 0.22, 0xf3d9a0);
    },
  },
  {
    wand: 0x7fc0bd,
    kachel: true,
    tu(b, x, w) {
      // Bad
      b.dazu(rund(1.1, 0.32, 0.55, 0.12), WEISS, { p: [x - 0.15, 0.24, -0.9] }).dazu(rund(0.96, 0.06, 0.42, 0.03), 0x9fdcec, {
        p: [x - 0.15, 0.4, -0.9],
      });
      for (let i = 0; i < 6; i++) b.kugel(0.07 + 0.025 * (i % 3), 0xffffff, { p: [x - 0.5 + i * 0.13, 0.44, -0.85 + 0.06 * (i % 2)], n: 8, m: 6 });
      b.stange([x + 0.33, 0.3, -1.1], [x + 0.33, 0.6, -1.1], 0.02, MESSING).kugel(0.06, 0xf7c945, { p: [x + 0.06, 0.47, -0.78] });
      bild(b, x + w * 0.34, 0.6, 0.26, 0.32, 0xd7eef0);
    },
  },
  {
    wand: 0xe7c06b,
    tu(b, x, w) {
      // Küche
      b.dazu(rund(w * 0.78, 0.36, 0.45), 0xf3ead6, { p: [x, 0.2, -1.15] }).dazu(rund(w * 0.82, 0.05, 0.5), 0x7c5a44, { p: [x, 0.4, -1.13] });
      b.rolle(0.11, 0.11, 0.13, 0xc9504a, { p: [x - 0.35, 0.49, -1.1], n: 14 }).rolle(0.09, 0.09, 0.17, 0x4f8f8c, {
        p: [x - 0.08, 0.5, -1.1],
        n: 14,
      });
      for (let i = 0; i < 4; i++) b.dazu(rund(0.02, 0.18, 0.18, 0.005), 0xd8c9ad, { p: [x - 0.7 + i * 0.32, 0.2, -0.92] });
      b.dazu(rund(0.42, 0.78, 0.45, 0.06), 0x86b3a6, { p: [x + w * 0.36, 0.41, -1.05] }).dazu(rund(0.03, 0.2, 0.04, 0.01), WEISS, {
        p: [x + w * 0.36 - 0.14, 0.55, -0.81],
      });
    },
  },
  {
    wand: 0x6d5a86,
    tu(b, x, w) {
      // Bücherzimmer
      const n = Math.floor((w * 0.8) / 0.09),
        f = [0xc7556a, 0xe0b04a, 0x5f9fa0, 0xe9dcc0, 0x7f6bb0, 0xd9824a];
      for (const y of [0.05, 0.33, 0.61]) {
        b.dazu(rund(w * 0.84, 0.04, 0.26, 0.01), HOLZ, { p: [x, y, -1.34] });
        for (let i = 0; i < n; i++)
          if ((i * 7 + y * 100) % 11 > 1.2)
            b.kasten(0.07, 0.17 + (0.06 * ((i * 5) % 3)) / 2, 0.16, f[(i * 3 + Math.round(y * 9)) % 6], {
              p: [x - w * 0.4 + i * 0.09 + 0.05, y + 0.12, -1.3],
            });
      }
      b.dazu(rund(0.42, 0.26, 0.4, 0.09), 0x9c2f45, { p: [x + 0.1, 0.16, -0.7] }).dazu(rund(0.42, 0.42, 0.13, 0.06), 0x9c2f45, {
        p: [x + 0.1, 0.3, -0.88],
      });
    },
  },
  {
    wand: 0x9fc6de,
    tu(b, x) {
      // Musikzimmer
      b.dazu(rund(0.95, 0.5, 0.34), 0x3a2d3f, { p: [x - 0.2, 0.3, -1.15] }).dazu(rund(0.85, 0.05, 0.22, 0.01), 0xffffff, {
        p: [x - 0.2, 0.33, -0.9],
      });
      for (let i = 0; i < 7; i++) b.kasten(0.035, 0.03, 0.13, 0x221a28, { p: [x - 0.53 + i * 0.11, 0.365, -0.94] });
      b.rolle(0.15, 0.15, 0.06, 0xb0503c, { p: [x - 0.2, 0.22, -0.5], n: 16 }).stange([x - 0.2, 0, -0.5], [x - 0.2, 0.2, -0.5], 0.03, 0x3a2d3f);
      b.rolle(0.2, 0.2, 0.22, 0xe0b04a, { p: [x + 0.72, 0.2, -0.9], r: [0.2, 0, 0], n: 18 }).rolle(0.205, 0.205, 0.05, WEISS, {
        p: [x + 0.72, 0.31, -0.88],
        r: [0.2, 0, 0],
        n: 18,
      });
      bild(b, x + 0.6, 0.68, 0.28, 0.2, 0xe58a4a);
    },
  },
  {
    wand: 0x86b87a,
    tu(b, x, w) {
      // Wintergarten
      for (let i = 0; i < 5; i++) pflanze(b, x - w * 0.36 + i * w * 0.18, -1.15 + 0.35 * (i % 2), 0.45 + (0.2 * ((i * 2) % 3)) / 2);
      b.stange([x - w * 0.42, 0.86, -1.1], [x + w * 0.42, 0.86, -1.1], 0.015, HOLZ);
      for (let i = 0; i < 3; i++) b.kugel(0.13, 0x4f9a58, { p: [x - 0.7 + i * 0.7, 0.74, -1.1], s: [1.1, 0.8, 0.9], n: 9, m: 7 });
    },
  },
  {
    wand: 0x2f5f8a,
    tu(b, x, w) {
      // Aquarium
      b.dazu(rund(w * 0.82, 0.62, 0.3, 0.03), 0x4db3c9, { p: [x, 0.45, -1.3] })
        .dazu(rund(w * 0.86, 0.08, 0.36, 0.02), HOLZ, { p: [x, 0.1, -1.28] })
        .dazu(rund(w * 0.86, 0.06, 0.36, 0.02), HOLZ, { p: [x, 0.79, -1.28] });
      [
        [-0.3, 0.5, 0xf08a3c],
        [0.05, 0.62, 0xf6cf4b],
        [0.3, 0.42, 0xef6f7a],
        [-0.12, 0.33, 0xf6f1e0],
      ].forEach(([dx, y, f]) =>
        b
          .kugel(0.085, f, { p: [x + dx * w, y, -1.13], s: [1.4, 0.85, 0.4], n: 10, m: 8 })
          .rolle(0.001, 0.07, 0.1, f, { p: [x + dx * w - 0.14, y, -1.13], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.4] }),
      );
      for (const dx of [-0.38, 0.12, 0.36]) b.rolle(0.01, 0.04, 0.34, 0x3f8f5c, { p: [x + dx * w, 0.3, -1.14] });
    },
  },
  {
    wand: 0xf0b3a8,
    tu(b, x, w) {
      // Kinderzimmer
      [0, 1, 2, 3, 4, 5].forEach((i) =>
        b.dreiecke(
          [
            [
              [x - w * 0.38 + i * w * 0.14, 0.86, -1.38],
              [x - w * 0.38 + i * w * 0.14 + 0.18, 0.86, -1.38],
              [x - w * 0.38 + i * w * 0.14 + 0.09, 0.68, -1.38],
            ].reverse(),
          ],
          [0x5f86c4, 0xe0b04a, 0x6fb08a][i % 3],
        ),
      );
      b.kugel(0.17, 0xc7556a, { p: [x + 0.65, 0.17, -0.6], n: 18, m: 14 }).ring(0.168, 0.02, WEISS, { p: [x + 0.65, 0.17, -0.6], r: [0.4, 0.3, 0] });
      b.kasten(0.24, 0.24, 0.24, 0x5f86c4, { p: [x - 0.6, 0.12, -0.8], r: [0, 0.3, 0] })
        .kasten(0.24, 0.24, 0.24, 0xe0b04a, { p: [x - 0.34, 0.12, -0.95], r: [0, -0.2, 0] })
        .kasten(0.22, 0.22, 0.22, 0x6fb08a, { p: [x - 0.48, 0.35, -0.88], r: [0, 0.6, 0] });
      b.rolle(0.001, 0.3, 0.55, 0xf6e3b0, { p: [x + 0.12, 0.28, -1.05], n: 8 });
    },
  },
  {
    wand: 0xb9a7d8,
    tu(b, x, w) {
      // Malzimmer
      [
        [-0.32, 0xe58a4a],
        [-0.08, 0x5f9fa0],
        [0.17, 0xe0b04a],
      ].forEach(([dx, f], i) => bild(b, x + dx * w, 0.6, 0.38, 0.3 + 0.06 * (i % 2), f));
      b.stange([x + 0.75, 0, -0.75], [x + 0.62, 0.75, -0.95], 0.02, HOLZ)
        .stange([x + 0.45, 0, -0.75], [x + 0.58, 0.75, -0.95], 0.02, HOLZ)
        .dazu(rund(0.42, 0.36, 0.03, 0.01), WEISS, { p: [x + 0.6, 0.45, -0.8], r: [-0.18, 0, 0] })
        .kugel(0.08, 0xc7556a, { p: [x + 0.56, 0.47, -0.77], s: [1, 1, 0.3] });
      b.rolle(0.09, 0.08, 0.14, 0x5f86c4, { p: [x - 0.4, 0.07, -0.6], n: 12 });
    },
  },
  {
    wand: 0xc97a56,
    tu(b, x) {
      // Wohnzimmer
      b.dazu(rund(1.05, 0.24, 0.45, 0.08), 0x3f8f8c, { p: [x - 0.25, 0.19, -0.95] }).dazu(rund(1.05, 0.36, 0.16, 0.07), 0x3f8f8c, {
        p: [x - 0.25, 0.36, -1.15],
      });
      for (const s of [-1, 1]) b.dazu(rund(0.14, 0.32, 0.46, 0.06), 0x357b78, { p: [x - 0.25 + s * 0.53, 0.24, -0.95] });
      b.dazu(rund(0.24, 0.22, 0.1, 0.05), 0xf0c24b, { p: [x - 0.5, 0.38, -0.98], r: [-0.2, 0, 0.2] });
      lampe(b, x + 0.72, -1.05, 0.62);
      bild(b, x - 0.25, 0.72, 0.5, 0.18, 0x8fc0a8);
    },
  },
  {
    wand: 0xa9d2c4,
    tu(b, x, w) {
      // Waschküche
      for (let i = 0; i < 3; i++) {
        const q = x - 0.62 + i * 0.6;
        b.dazu(rund(0.48, 0.54, 0.45, 0.05), WEISS, { p: [q, 0.28, -1.12] })
          .rolle(0.16, 0.16, 0.05, 0x55708f, { p: [q, 0.25, -0.88], r: [Math.PI / 2, 0, 0], n: 20 })
          .ring(0.16, 0.025, 0xc9d2d8, { p: [q, 0.25, -0.86] });
      }
      b.stange([x - w * 0.44, 0.84, -0.8], [x + w * 0.44, 0.84, -0.8], 0.01, 0x7c5a44);
      [0xc7556a, 0xf0c24b, 0x5f86c4].forEach((f, i) => b.dazu(rund(0.2, 0.18, 0.03, 0.01), f, { p: [x - 0.5 + i * 0.5, 0.74, -0.8] }));
    },
  },
  {
    wand: 0x4f4468,
    tu(b, x, w) {
      // Kino
      b.dazu(rund(w * 0.62, 0.5, 0.05, 0.01), 0xfff2c8, { p: [x, 0.55, -1.42] })
        .kugel(0.11, 0xe58a4a, { p: [x + 0.25, 0.5, -1.38], s: [1, 1, 0.2] })
        .dreiecke(
          [
            [
              [x - 0.5, 0.36, -1.37],
              [x + 0.1, 0.36, -1.37],
              [x - 0.2, 0.68, -1.37],
            ],
          ],
          0x5f9fa0,
        );
      for (let i = 0; i < 4; i++) b.dazu(rund(0.32, 0.28, 0.14, 0.05), 0xb03f52, { p: [x - 0.66 + i * 0.44, 0.2, -0.65] });
    },
  },
  {
    wand: 0xe3a552,
    tu(b, x) {
      // Turnzimmer
      b.stange([x - 0.75, 0.42, -0.8], [x - 0.02, 0.42, -0.8], 0.03, 0xc9d2d8)
        .rolle(0.16, 0.16, 0.12, 0x3f3550, { p: [x - 0.72, 0.42, -0.8], r: [0, 0, Math.PI / 2], n: 16 })
        .rolle(0.16, 0.16, 0.12, 0x3f3550, { p: [x - 0.05, 0.42, -0.8], r: [0, 0, Math.PI / 2], n: 16 });
      for (const q of [-0.55, -0.22]) b.stange([x + q, 0, -0.8], [x + q, 0.42, -0.8], 0.025, 0x7c5a44);
      for (const q of [0.35, 0.75]) b.stange([x + q, 0, -1.3], [x + q, 0.92, -1.3], 0.025, HELLHOLZ);
      for (let i = 0; i < 6; i++) b.stange([x + 0.35, 0.12 + i * 0.14, -1.3], [x + 0.75, 0.12 + i * 0.14, -1.3], 0.018, HELLHOLZ);
      teppich(b, x + 0.5, 0.6, 0x5f86c4);
    },
  },
  {
    wand: 0x5b8f7a,
    tu(b, x, w) {
      // Speisezimmer
      b.rolle(0.42, 0.42, 0.04, WEISS, { p: [x, 0.4, -0.85], n: 26 })
        .stange([x, 0, -0.85], [x, 0.4, -0.85], 0.05, HOLZ)
        .rolle(0.11, 0.07, 0.06, 0xc7556a, { p: [x - 0.18, 0.45, -0.8], n: 14 })
        .kugel(0.08, 0xf0a03c, { p: [x + 0.15, 0.48, -0.8] });
      for (const s of [-1, 1])
        b.dazu(rund(0.28, 0.05, 0.3, 0.02), HOLZ, { p: [x + s * 0.68, 0.25, -0.85] })
          .dazu(rund(0.05, 0.4, 0.3, 0.02), HOLZ, { p: [x + s * 0.8, 0.43, -0.85] })
          .kasten(0.04, 0.25, 0.04, HOLZ, { p: [x + s * 0.68, 0.12, -0.75] });
      b.stange([x, 0.92, -0.85], [x, 0.78, -0.85], 0.012, MESSING).rolle(0.05, 0.17, 0.1, MESSING, { p: [x, 0.75, -0.85], n: 16 });
    },
  },
];
/** Ruhe und Licht: Faktoren auf die Eckfarben */
export const DUNKEL = [0.32, 0.35, 0.58],
  HELL = [1.75, 1.27, 0.6];

export function baueHaus(etagen) {
  const ding = new THREE.Group(),
    a = etagen <= 15 ? 2.5 : etagen <= 20 ? 3.1 : 3.6, // Zimmerbreite
    xl = -SCHACHT - a,
    xr = SCHACHT + LEISTE + a,
    w = wuerfel(etagen * 17 + 3),
    links = [...w.mische(ZIMMER), ...w.mische(ZIMMER)],
    rechts = [...w.mische(ZIMMER), ...w.mische(ZIMMER)],
    stufen = [];
  const mL = (xl - SCHACHT) / 2,
    mR = (SCHACHT + LEISTE + xr) / 2;
  for (let e = 0; e <= etagen; e++) {
    const b = new Bau();
    let L = links[e],
      Re = rechts[e];
    if (L === Re) Re = rechts[e + 1];
    for (const [z, x] of [
      [L, mL],
      [Re, mR],
    ]) {
      const wand = e ? z.wand : 0xb8745c;
      b.kasten(a, 0.92, 0.04, wand, { p: [x, 0.46, -TIEFE] });
      b.kasten(a, 0.08, 0.05, new THREE.Color(wand).multiplyScalar(0.6), { p: [x, 0.04, -TIEFE + 0.02] });
      if (z.kachel && e) for (let i = 1; i < 8; i++) b.kasten(0.015, 0.92, 0.045, 0xa9d9d6, { p: [x - a / 2 + (i * a) / 8, 0.46, -TIEFE + 0.003] });
      b.kasten(a, 0.02, TIEFE, HELLHOLZ, { p: [x, 0.005, -TIEFE / 2] });
      if (e) z.tu(b, x, a);
    }
    if (!e) {
      // Empfang: Tresen mit Glocke links, Drehkreuz und Pflanzen rechts
      b.dazu(rund(1.4, 0.42, 0.4, 0.05), HOLZ, { p: [mL - 0.1, 0.22, -0.8] })
        .dazu(rund(1.5, 0.06, 0.5, 0.02), HELLHOLZ, { p: [mL - 0.1, 0.45, -0.8] })
        .kugel(0.09, MESSING, { p: [mL + 0.3, 0.48, -0.7], s: [1, 0.8, 1] });
      for (let i = 0; i < 8; i++)
        b.dazu(rund(0.13, 0.15, 0.06, 0.02), 0x7a4a34, { p: [mL - 0.5 + (i % 4) * 0.24, 0.62 + Math.floor(i / 4) * 0.18, -1.42] }).kugel(
          0.025,
          MESSING,
          { p: [mL - 0.5 + (i % 4) * 0.24, 0.6 + Math.floor(i / 4) * 0.18, -1.36] },
        );
      pflanze(b, xr - 0.35, -0.5, 0.7);
      pflanze(b, xr - 1.6, -0.7, 0.55);
      b.dazu(rund(0.8, 0.86, 0.06, 0.02), 0x5a3a28, { p: [xr - 0.95, 0.44, -1.42] })
        .dazu(rund(0.34, 0.74, 0.08, 0.02), 0xffe2a0, { p: [xr - 1.13, 0.42, -1.4] })
        .dazu(rund(0.34, 0.74, 0.08, 0.02), 0xffe2a0, { p: [xr - 0.77, 0.42, -1.4] });
    }
    // Schacht dieser Etage: Rückwand und Schwelle
    b.kasten(2 * SCHACHT, 1, 0.04, 0x55507e, { p: [0, 0.5, -TIEFE] }).kasten(2 * SCHACHT, 0.035, 0.06, 0x8b86b5, { p: [0, 0, -TIEFE + 0.04] });
    const netz = b.netz({ schatten: false, empfang: false });
    netz.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    netz.material.color.setRGB(...DUNKEL);
    netz.position.y = e;
    ding.add(netz);
    stufen.push({ netz, licht: 0 });
  }
  // Mauern, Decken, Dach
  const H = etagen + 1,
    B = xr - xl,
    xm = (xl + xr) / 2,
    m = new Bau(),
    PUTZ = 0x59588f,
    SIMS = 0xe9d9b8;
  for (const x of [xl - 0.09, xr + 0.09]) m.dazu(rund(0.2, H + 0.1, TIEFE + 0.14, 0.03), PUTZ, { p: [x, H / 2, -TIEFE / 2 - 0.02] });
  m.kasten(B, H, 0.1, 0x3b3a66, { p: [xm, H / 2, -TIEFE - 0.08] });
  for (let e = 1; e <= etagen; e++)
    for (const [x, br] of [
      [mL, a],
      [mR, a],
    ])
      m.kasten(br, 0.09, TIEFE + 0.03, 0xb9accf, { p: [x, e - 0.045, -TIEFE / 2 + 0.015] });
  for (const x of [-SCHACHT - 0.03, SCHACHT + 0.03]) m.kasten(0.08, H, TIEFE, 0x8078ae, { p: [x, H / 2, -TIEFE / 2] });
  for (const x of [-0.93, 0.93]) m.stange([x, 0, -TIEFE + 0.12], [x, H, -TIEFE + 0.12], 0.035, 0xb7a9d0);
  m.dazu(rund(B + 0.7, 0.26, TIEFE + 0.6, 0.06), SIMS, { p: [xm, H + 0.12, -TIEFE / 2] }).dazu(rund(B + 0.36, 0.16, TIEFE + 0.3, 0.04), 0xcdb88e, {
    p: [xm, H + 0.32, -TIEFE / 2],
  });
  m.dazu(rund(B + 0.5, 0.3, TIEFE + 0.4, 0.05), 0x7a76a6, { p: [xm, -0.15, -TIEFE / 2] });
  // Aufzugshaus, Wassertank, Antenne
  m.dazu(rund(2.4, 0.8, 1.3, 0.08), PUTZ, { p: [0, H + 0.75, -0.8] }).dazu(rund(2.6, 0.12, 1.5, 0.04), SIMS, { p: [0, H + 1.18, -0.8] });
  const tx = xl + 1.05;
  m.rolle(0.52, 0.52, 0.8, 0xa8704a, { p: [tx, H + 1.22, -0.8], n: 20 }).rolle(0.02, 0.6, 0.4, 0x9c4a45, { p: [tx, H + 1.8, -0.8], n: 20 });
  for (const y of [1.0, 1.42]) m.ring(0.525, 0.025, 0x5a3a28, { p: [tx, H + y, -0.8], r: [Math.PI / 2, 0, 0], n: 28 });
  for (const s of [-1, 1]) m.stange([tx + s * 0.35, H + 0.38, -0.6], [tx + s * 0.3, H + 0.85, -0.7], 0.05, 0x5a3a28);
  m.dazu(rund(3.0, 0.08, 0.1, 0.02), 0x3b3a66, { p: [xr - 1.62, H + 0.55, -0.5] });
  for (const s of [-1, 0, 1]) m.stange([xr - 1.62 + s * 1.2, H + 0.35, -0.5], [xr - 1.62 + s * 1.2, H + 0.65, -0.5], 0.04, 0x3b3a66);
  ding.add(m.netz());
  const schrift = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.03),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: leinwand(768, 256, (g) => {
        g.font = '700 215px "Jost"';
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        g.lineWidth = 26;
        g.strokeStyle = "#8f2c40";
        g.strokeText("HOTEL", 384, 140);
        g.fillStyle = "#ffe0a0";
        g.fillText("HOTEL", 384, 140);
      }),
    }),
  );
  schrift.position.set(xr - 1.62, H + 1.1, -0.45);
  ding.add(schrift);

  // Zahlenleiste als Leinwand: 0 unten, etagen oben
  const PX = 88,
    BR = Math.round(LEISTE * PX),
    leiste = leinwand(BR, H * PX, () => {}),
    tafel = new THREE.Mesh(new THREE.PlaneGeometry(LEISTE, H), new THREE.MeshBasicMaterial({ map: leiste }));
  tafel.position.set(SCHACHT + LEISTE / 2, H / 2, 0.03);
  ding.add(tafel);
  let grob = 1,
    marken = new Set(),
    spur = new Set();
  function maleLeiste() {
    const g = leiste.image.getContext("2d");
    g.textAlign = "center";
    g.textBaseline = "middle";
    const zeichne = (e) => {
      const y = (etagen - e) * PX,
        marke = marken.has(e),
        an = spur.has(e);
      if (marke || an) {
        g.fillStyle = marke ? "#f2bd4a" : "#fff0c9";
        g.beginPath();
        g.roundRect(4, y + 5, BR - 8, PX - 9, 16);
        g.fill();
      }
      if (e % grob && !marke && !an) {
        g.fillStyle = "#8d88c0";
        g.fillRect(BR / 2 - 10, y + PX / 2 - 3, 20, 6);
        return;
      }
      g.fillStyle = marke || an ? "#1d2447" : e % 5 ? "#cfcbea" : "#ffffff";
      const gr = grob > 1 ? PX * 1.14 : PX * 0.82;
      g.font = `${e % 5 && !marke && !an ? 500 : 700} ${gr}px "Jost"`;
      g.fillText(String(e), BR / 2, y + PX * 0.54, BR - 6);
    };
    g.fillStyle = "#2a2a55";
    g.fillRect(0, 0, BR, H * PX);
    g.fillStyle = "#45447a";
    for (let e = 1; e <= etagen; e++) g.fillRect(0, (H - e) * PX - 2, BR, 4);
    for (let e = 0; e <= etagen; e++) if (!(marken.has(e) || spur.has(e))) zeichne(e);
    for (const e of new Set([...marken, ...spur])) if (e <= etagen) zeichne(e);
    leiste.needsUpdate = true;
  }
  maleLeiste();

  return {
    ding,
    xl,
    xr,
    H,
    stufen,
    breite: a,
    /** Etage beleuchten, k von 0 (Nacht) bis 1 */
    licht(e, k) {
      const s = stufen[e];
      if (!s) return;
      s.licht = k;
      s.netz.material.color.setRGB(...DUNKEL.map((d, i) => d + (HELL[i] - d) * k));
    },
    zahlen(neu) {
      grob = neu.grob ?? grob;
      marken = neu.marken ?? marken;
      spur = neu.spur ?? spur;
      maleLeiste();
    },
  };
}

export const BALKON = 2.1;
/** Balkon links (−1) oder rechts (1), Ursprung an der Hauswand auf Höhe der Etage */
export function baueBalkon(seite, spuk = false) {
  const b = new Bau(),
    m = (seite * BALKON) / 2,
    F = spuk ? 0x6f7f96 : 0xe9d9b8,
    S = spuk ? 0x55627a : 0xc9a65a;
  b.dazu(rund(BALKON, 0.13, 1.5, 0.05), F, { p: [m, -0.065, -0.35] });
  b.stange([seite * 0.06, -0.62, -0.35], [seite * BALKON * 0.62, -0.1, -0.35], 0.045, S);
  b.dazu(rund(0.07, 0.5, 1.4, 0.03), S, { p: [seite * (BALKON - 0.05), 0.24, -0.35] });
  b.dazu(rund(BALKON - 0.05, 0.06, 0.07, 0.03), S, { p: [m, 0.42, 0.36] });
  for (let i = 0; i <= 7; i++)
    b.stange([seite * (0.08 + (i * (BALKON - 0.16)) / 7), 0, 0.36], [seite * (0.08 + (i * (BALKON - 0.16)) / 7), 0.4, 0.36], 0.018, S);
  return b.netz();
}

/** Straße, Laterne, Büsche, dahinter die Stadt mit hellen Fenstern, Mond und Sterne */
export function baueStadt({ xl, xr, H }) {
  const ding = new THREE.Group(),
    b = new Bau(),
    w = wuerfel(77),
    xm = (xl + xr) / 2;
  b.kasten(160, 0.3, 9, 0x3f3f6d, { p: [xm, -0.42, 2.4] })
    .kasten(160, 0.16, 3.2, 0x7672a3, { p: [xm, -0.2, -0.2] })
    .kasten(160, 0.05, 0.16, 0xa9a2cc, { p: [xm, -0.12, 1.4] });
  for (let i = -20; i <= 20; i++) b.kasten(1.3, 0.02, 0.14, 0xd9cfae, { p: [xm + i * 3.1, -0.26, 4.6] });
  const strauch = (x, z, g) => {
    for (let i = 0; i < 4; i++)
      b.brocken(0.42 * g, i % 2 ? 0x3f7a62 : 0x4c8c68, { p: [x + (i - 1.5) * 0.42 * g, 0.18 * g + 0.1 * (i % 2), z], beule: 0.2, fein: 2 });
  };
  strauch(xl - 1.3, 0.2, 1);
  strauch(xl - 6.5, -0.4, 1.3);
  strauch(xr + 9, -0.6, 1.4);
  strauch(xr + 15, -0.2, 1.1);
  strauch(xl - 13, 0, 1.2);
  const laterne = (x) => {
    b.stange([x, -0.1, 0.9], [x, 3.0, 0.9], 0.07, 0x2c2b52, { r2: 0.1 })
      .stange([x, 3, 0.9], [x + 0.6, 3.25, 0.9], 0.05, 0x2c2b52)
      .rolle(0.1, 0.26, 0.18, 0x2c2b52, { p: [x + 0.7, 3.2, 0.9], n: 16 });
  };
  const birne = new THREE.MeshBasicMaterial({ color: 0xffe3a0 }),
    kugeln = [];
  for (const x of [xl - 3.1, xl - 11, xr + 8.2]) {
    laterne(x);
    kugeln.push([x + 0.7, 3.06, 0.9]);
  }
  for (const p of kugeln) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), birne);
    k.position.set(...p);
    ding.add(k);
  }
  ding.add(b.netz());
  // Häuserzeilen: hinten blasser und höher
  const zeile = (z, farbe, fenster, hoehe, n, breit) => {
    const c = new Bau(),
      f = new Bau();
    for (let i = 0; i < n; i++) {
      const x = xm + (i - n / 2) * breit * 1.04,
        h = hoehe * (0.45 + 0.55 * w.zahl()),
        br = breit * (0.8 + 0.2 * w.zahl());
      c.kasten(br, h, 2, farbe, { p: [x, h / 2 - 1, z] });
      if (w.zahl() < 0.5) c.kasten(br * 0.4, 1.4, 1.5, farbe, { p: [x + br * 0.15, h - 0.4, z] });
      for (let y = 1; y < h - 2; y += 1.7)
        for (let q = -br / 2 + 0.9; q < br / 2 - 0.5; q += 1.35) if (w.zahl() < 0.2) f.kasten(0.55, 0.75, 0.05, fenster, { p: [x + q, y, z + 1.05] });
    }
    const n1 = c.netz({ schatten: false, empfang: false }),
      n2 = f.netz({ schatten: false, empfang: false });
    n1.material = new THREE.MeshBasicMaterial({ vertexColors: true });
    n2.material = new THREE.MeshBasicMaterial({ vertexColors: true });
    ding.add(n1, n2);
  };
  zeile(-26, 0x2e3266, 0x6f6a8c, H * 1.05, 20, 7);
  zeile(-15, 0x272a58, 0x9a8468, H * 0.62, 22, 5.5);
  // Mond und Sterne
  const mond = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: leinwand(512, 512, (g) => {
        const v = g.createRadialGradient(256, 256, 130, 256, 256, 256);
        v.addColorStop(0, "rgba(255,240,200,.42)");
        v.addColorStop(1, "rgba(255,240,200,0)");
        g.fillStyle = v;
        g.fillRect(0, 0, 512, 512);
        g.fillStyle = "#fdf0cf";
        g.beginPath();
        g.arc(256, 256, 140, 0, 7);
        g.fill();
        g.fillStyle = "#ecd9ae";
        for (const [x, y, r] of [
          [215, 210, 30],
          [305, 250, 20],
          [240, 310, 24],
          [320, 320, 13],
          [290, 185, 12],
          [180, 280, 12],
        ]) {
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        }
      }),
    }),
  );
  mond.scale.setScalar(H * 0.24);
  mond.position.set(xl - H * 0.34, H * 0.88, -32);
  ding.add(mond);
  const sterne = [],
    p = new THREE.BufferGeometry();
  for (let i = 0; i < 260; i++) sterne.push(xm + (w.zahl() - 0.5) * 130, H * 0.25 + w.zahl() * H * 1.6, -36);
  p.setAttribute("position", new THREE.Float32BufferAttribute(sterne, 3));
  ding.add(new THREE.Points(p, new THREE.PointsMaterial({ color: 0xd9dcff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8 })));
  return ding;
}

export function baueKabine() {
  const ding = new THREE.Group(),
    b = new Bau(),
    M = 0xd9a441,
    R = 0x9c2f45;
  b.dazu(rund(2.06, 0.12, 1.4, 0.04), M, { p: [0, -0.02, -0.55] }).dazu(rund(1.96, 1.7, 0.06, 0.02), 0x7a4a34, { p: [0, 0.85, -1.2] });
  for (let i = -2; i <= 2; i++)
    b.dazu(rund(0.34, 0.62, 0.03, 0.015), 0x946044, { p: [i * 0.385, 1.2, -1.16] }).dazu(rund(0.34, 0.55, 0.03, 0.015), 0x8a573c, {
      p: [i * 0.385, 0.45, -1.16],
    });
  for (const x of [-0.98, 0.98]) for (const z of [-1.15, 0.1]) b.stange([x, 0, z], [x, 1.75, z], 0.05, M, { n: 12 });
  b.dazu(rund(2.12, 0.2, 1.5, 0.07), R, { p: [0, 1.82, -0.55] })
    .dazu(rund(2.16, 0.06, 1.54, 0.02), M, { p: [0, 1.73, -0.55] })
    .dazu(rund(1.3, 0.14, 0.9, 0.06), R, { p: [0, 1.96, -0.55] })
    .kugel(0.12, M, { p: [0, 2.08, -0.55] });
  ding.add(b.netz());
  // Scherengitter: zwei Hälften, die zur Seite gleiten
  const tueren = [-1, 1].map((s) => {
    const t = new THREE.Group(),
      g = new Bau();
    for (let i = 0; i < 4; i++) g.stange([s * i * 0.235, 0.06, 0], [s * i * 0.235, 1.66, 0], 0.017, 0xf0cf86);
    for (let i = 0; i < 3; i++)
      for (const y of [0.35, 0.85, 1.35])
        g.stange([s * i * 0.235, y - 0.22, 0], [s * (i + 1) * 0.235, y + 0.22, 0], 0.011, 0xe0b45c).stange(
          [s * i * 0.235, y + 0.22, 0],
          [s * (i + 1) * 0.235, y - 0.22, 0],
          0.011,
          0xe0b45c,
        );
    t.add(g.netz({ schatten: false }));
    t.children[0].position.x = -s * 0.93;
    t.position.set(s * 0.95, 0, 0.12);
    ding.add(t);
    return t;
  });
  const lampe = new THREE.PointLight(0xffd9a0, 2.2, 5, 1.6);
  lampe.position.set(0, 1.5, 0.5);
  ding.add(lampe);
  return {
    ding,
    lampe,
    tuer(k) {
      for (const t of tueren) t.scale.x = 1 - 0.82 * k;
    },
  };
}
