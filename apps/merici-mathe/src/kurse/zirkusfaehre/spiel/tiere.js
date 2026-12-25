// Die Fahrgäste: Köpfe mit Mimik, dazu die beiden Kapitäninnen.
// Alle Modelle schauen nach +z, y = 0 ist der Kistenrand (bei Kapitäninnen der Boden).
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";

const DUNKEL = 0x2a2230,
  WEISS = 0xfffdf6,
  ROT = 0xc9402f,
  GOLD = 0xe5ae3c;
const glanz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22 });
const V = (p) => new THREE.Vector3(...p);

/** Schlauch durch Punkte, vorn dicker als hinten: Rüssel, Hälse, Schwänze */
export function schlauch(punkte, r0, r1, n = 26, m = 14) {
  const k = new THREE.CatmullRomCurve3(punkte.map(V)),
    g = new THREE.TubeGeometry(k, n, 1, m),
    p = g.attributes.position,
    q = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    k.getPointAt(i / n, c);
    const r = r0 + (r1 - r0) * (i / n);
    for (let j = 0; j <= m; j++) {
      const a = i * (m + 1) + j;
      q.fromBufferAttribute(p, a).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(a, q.x, q.y, q.z);
    }
  }
  return g;
}
const netz = (tu, m = stoff, schatten = true) => {
  const b = new Bau();
  tu(b);
  const n = b.netz({ schatten });
  n.material = m;
  return n;
};
const streifen = (a, b, f) => (c, x, y, z) => c.set(Math.sin((y + Math.abs(x) * 0.35) * f + z * 2) > 0.25 ? b : a);

/**
 * Gesicht mit Stimmungen. augen: { x, y, z, r, haut, lid (0 = halb zu, -1 = offen), schraeg (nach außen gedreht) },
 * brauen: Farbe oder null, maul: { y, z, b (Breite), neig } oder null
 */
function gesicht(kopf, { augen, brauen = DUNKEL, maul }) {
  const { x, y, z, haut, lid = -0.95, schraeg = 0 } = augen,
    r = augen.r * 1.14;
  const weiss = netz((b) => [-1, 1].forEach((s) => b.kugel(r, WEISS, { p: [s * x, y, z], n: 20, m: 16 })), glanz, false),
    pupille = netz(
      (b) => {
        for (const s of [-1, 1]) {
          const w = s * schraeg;
          b.kugel(r * 0.66, DUNKEL, { p: [s * x + Math.sin(w) * r * 0.45, y, z + Math.cos(w) * r * 0.45], n: 18, m: 14 });
          b.kugel(r * 0.2, WEISS, { p: [s * x + Math.sin(w) * r * 0.9 + r * 0.24, y + r * 0.3, z + Math.cos(w) * r * 0.9], n: 10, m: 8 });
        }
      },
      glanz,
      false,
    );
  kopf.add(weiss, pupille);
  const lider = [-1, 1].map((s) => {
    const l = netz((b) => b.dazu(new THREE.SphereGeometry(r * 1.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), haut), stoff, false);
    l.position.set(s * x, y, z);
    l.rotation.order = "ZXY";
    kopf.add(l);
    return l;
  });
  const braue =
    brauen === null
      ? []
      : [-1, 1].map((s) => {
          const l = netz((b) => b.dazu(new THREE.CapsuleGeometry(r * 0.17, r * 1.25, 4, 8), brauen, { r: [0, 0, Math.PI / 2] }), stoff, false);
          l.position.set(s * x * 1.02, y + r * 1.35, z + r * 0.62);
          kopf.add(l);
          return l;
        });
  const M = {};
  if (maul) {
    const b = maul.b,
      g = new THREE.Group();
    g.position.set(0, maul.y, maul.z);
    g.rotation.x = maul.neig ?? 0;
    kopf.add(g);
    const bogen = (dreh, y0) =>
      netz((q) => q.ring(b, b * 0.13, DUNKEL, { bogen: Math.PI * 0.8, r: [0, 0, dreh], p: [0, y0, 0], s: [1, 0.62, 1] }), stoff, false);
    M.ruhig = bogen(Math.PI * 1.1, b * 0.35);
    M.empoert = bogen(Math.PI * 0.1, -b * 0.35);
    M.bang = netz(
      (q) => q.kugel(b * 0.62, 0x5a1f2b, { s: [0.85, 1.05, 0.4] }).kugel(b * 0.34, 0xe58790, { p: [0, -b * 0.34, b * 0.12], s: [1, 0.6, 0.5] }),
      stoff,
      false,
    );
    M.froh = netz(
      (q) =>
        q
          .dazu(new THREE.SphereGeometry(b * 1.05, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x5a1f2b, { s: [1, 0.95, 0.35] })
          .kugel(b * 0.5, 0xe58790, { p: [0, -b * 0.55, b * 0.12], s: [1, 0.5, 0.45] })
          .kasten(b * 1.9, b * 0.16, b * 0.3, WEISS, { p: [0, -b * 0.08, b * 0.14] }),
      stoff,
      false,
    );
    g.add(...Object.values(M));
  }
  let ist = "ruhig",
    zwinkert = 1 + Math.random() * 4,
    z0 = 0,
    blickX = 0,
    blickY = 0;
  const S = {
    ruhig: { lid, neig: 0, hoch: 0, braue: 0 },
    bang: { lid: -1.35, neig: 0, hoch: 0.4, braue: -0.42 },
    empoert: { lid: Math.max(lid, -0.22), neig: 0.36, hoch: -0.3, braue: 0.5 },
    froh: { lid: -1, neig: 0, hoch: 0.35, braue: -0.12 },
  };
  const jetzt = { ...S.ruhig };
  const g = {
    laune(l) {
      ist = l;
      for (const [k, m] of Object.entries(M)) m.visible = k === l;
    },
    schau(x1, y1) {
      blickX = x1;
      blickY = y1;
    },
    tick(dt) {
      const k = 1 - Math.exp(-dt * 12);
      for (const n in jetzt) jetzt[n] += (S[ist][n] - jetzt[n]) * k;
      zwinkert -= dt;
      if (zwinkert < 0) {
        zwinkert = 2 + Math.random() * 4;
        z0 = 1;
      }
      z0 = Math.max(0, z0 - dt * 6);
      const zu = Math.sin(z0 * Math.PI);
      lider.forEach((l, i) => l.rotation.set(jetzt.lid + (1.35 - jetzt.lid) * zu, 0, (i ? 1 : -1) * jetzt.neig));
      braue.forEach((l, i) => {
        l.rotation.z = (i ? 1 : -1) * jetzt.braue;
        l.position.y = y + r * (1.35 + jetzt.hoch);
      });
      pupille.position.x += (blickX * r * 0.3 - pupille.position.x) * k;
      pupille.position.y += (blickY * r * 0.3 - pupille.position.y) * k;
    },
  };
  g.laune("ruhig");
  return g;
}

/** beweglicher Teil mit Gelenk */
const gelenk = (kopf, ort, tu, m) => {
  const g = new THREE.Group();
  g.position.set(...ort);
  g.add(netz(tu, m));
  kopf.add(g);
  return g;
};
const pfoten = (b, farbe, x = 0.4, r = 0.13) => [-1, 1].forEach((s) => b.kugel(r, farbe, { p: [s * x, 0.02, 0.5], s: [1.15, 0.8, 1] }));

// Jeder Bauplan bekommt den Kopf (Gruppe) und gibt das Gesicht und einen Takt für Ohren, Rüssel und Ähnliches zurück
const PLAN = {
  elefant(k) {
    const H = 0x8d9db5,
      D = 0x7788a3,
      ROSA = 0xe3a9ad;
    k.add(
      netz((b) => {
        b.kugel(0.5, H, { p: [0, 0.42, 0], s: [1, 1, 0.92], n: 26, m: 20 }).kugel(0.3, H, { p: [0, 0.3, 0.3], s: [1.05, 0.95, 0.9] });
        for (const s of [-1, 1])
          b.dazu(
            schlauch(
              [
                [s * 0.24, 0.24, 0.38],
                [s * 0.3, 0.12, 0.6],
                [s * 0.31, 0.2, 0.76],
              ],
              0.07,
              0.015,
              10,
              8,
            ),
            WEISS,
          );
        b.rolle(0.3, 0.36, 0.1, ROT, { p: [0, 0.9, 0.04], n: 22 })
          .rolle(0.37, 0.37, 0.04, GOLD, { p: [0, 0.85, 0.04], n: 22 })
          .kugel(0.08, GOLD, { p: [0, 0.99, 0.04] });
        pfoten(b, D, 0.42, 0.15);
      }),
    );
    const ohren = [-1, 1].map((s) =>
      gelenk(k, [s * 0.4, 0.55, -0.05], (b) =>
        b
          .kugel(0.42, H, { p: [s * 0.32, 0, 0], s: [0.95, 1.08, 0.2], n: 22 })
          .kugel(0.31, ROSA, { p: [s * 0.32, -0.02, 0.05], s: [0.95, 1.08, 0.2], n: 20 }),
      ),
    );
    const ruessel = gelenk(k, [0, 0.3, 0.5], (b) => {
      b.dazu(
        schlauch(
          [
            [0, 0, -0.12],
            [0.02, -0.1, 0.14],
            [0.16, -0.19, 0.3],
            [0.38, -0.13, 0.36],
            [0.55, 0.07, 0.34],
            [0.6, 0.32, 0.3],
          ],
          0.18,
          0.085,
          30,
          16,
        ),
        H,
      );
      b.kugel(0.06, ROSA, { p: [0.6, 0.345, 0.3], s: [1, 0.5, 1] });
    });
    const g = gesicht(k, { augen: { x: 0.21, y: 0.56, z: 0.37, r: 0.105, haut: D }, maul: { y: 0.1, z: 0.52, b: 0.1 } });
    return {
      g,
      takt: (t, l) => {
        const f = l === "bang" ? 9 : 1.6;
        ohren.forEach((o, i) => (o.rotation.y = (i ? -1 : 1) * (0.25 + 0.2 * Math.sin(t * f))));
        ruessel.rotation.z = 0.1 * Math.sin(t * 1.3) + (l === "froh" ? 0.25 * Math.sin(t * 9) : 0);
      },
    };
  },
  nilpferd(k) {
    const H = 0xa88bab,
      D = 0x8d7192,
      B = 0xc6a5bd;
    k.add(
      netz((b) => {
        b.kugel(0.44, H, { p: [0, 0.5, -0.08], s: [1, 0.95, 0.9], n: 24, m: 18 });
        b.kugel(0.44, B, { p: [0, 0.27, 0.3], s: [1.22, 0.72, 0.92], n: 26, m: 18 });
        for (const s of [-1, 1]) {
          b.kugel(0.075, D, { p: [s * 0.2, 0.52, 0.56], s: [1, 0.8, 0.7] }).kugel(0.17, H, { p: [s * 0.24, 0.76, 0.12] });
          b.kugel(0.12, H, { p: [s * 0.4, 0.84, -0.14], s: [1, 1.15, 0.6] }).kugel(0.07, 0xe7b4c0, { p: [s * 0.4, 0.84, -0.08], s: [1, 1.15, 0.5] });
          b.kasten(0.09, 0.12, 0.06, WEISS, { p: [s * 0.24, 0.02, 0.63] });
        }
        // Schleife
        b.kugel(0.08, 0x2f8f8a, { p: [0.05, 0.98, -0.04] });
        for (const s of [-1, 1])
          b.dazu(new THREE.ConeGeometry(0.13, 0.24, 14), 0x3aa7a0, { p: [0.05 + s * 0.16, 0.99, -0.04], r: [0, 0, s * 1.57], s: [1, 1, 0.6] });
        pfoten(b, D, 0.46, 0.14);
      }),
    );
    const g = gesicht(k, { augen: { x: 0.24, y: 0.8, z: 0.21, r: 0.11, haut: D }, maul: { y: 0.2, z: 0.71, b: 0.15, neig: 0.1 } });
    return { g, takt: () => {} };
  },
  giraffe(k) {
    const H = 0xf2c768,
      F = 0xb8713a,
      B = 0xfae3ae;
    k.add(
      netz((b) => {
        b.dazu(
          schlauch(
            [
              [0, -0.2, -0.15],
              [0.02, 0.4, -0.12],
              [0, 0.95, 0],
              [0, 1.22, 0.05],
            ],
            0.25,
            0.17,
            24,
            18,
          ),
          H,
        );
        for (const [a, y, r] of [
          [0.5, 0.12, 0.13],
          [-0.7, 0.25, 0.12],
          [0.1, 0.42, 0.11],
          [0.95, 0.5, 0.11],
          [-0.55, 0.62, 0.1],
          [0.45, 0.78, 0.09],
          [-0.2, 0.92, 0.08],
          [1, 0.92, 0.08],
          [-1.1, 0.42, 0.11],
        ]) {
          const h = 0.235 - 0.075 * (y / 1.2) - 0.0,
            m = -0.13 + y * 0.11;
          b.kugel(r, F, { p: [Math.sin(a) * h, y, m + Math.cos(a) * h], r: [0, a, 0], s: [1, 1.15, 0.22] });
        }
        b.kugel(0.27, H, { p: [0, 1.36, 0.06], s: [1, 0.95, 1], n: 22 }).kugel(0.2, B, { p: [0, 1.25, 0.31], s: [1.08, 0.85, 1.1], n: 20 });
        for (const s of [-1, 1]) {
          b.kugel(0.028, F, { p: [s * 0.08, 1.31, 0.52] })
            .stange([s * 0.11, 1.55, 0], [s * 0.14, 1.78, -0.02], 0.035, H)
            .kugel(0.065, F, { p: [s * 0.14, 1.8, -0.02] });
          b.kugel(0.13, H, { p: [s * 0.35, 1.47, -0.04], r: [0, 0, s * 0.35], s: [1.25, 0.6, 0.45] }).kugel(0.08, 0xe9a48c, {
            p: [s * 0.36, 1.47, 0.0],
            r: [0, 0, s * 0.35],
            s: [1.25, 0.6, 0.45],
          });
        }
        // Halstuch
        b.ring(0.25, 0.055, 0x2f8f8a, { p: [0, 0.1, -0.12], r: [Math.PI / 2, 0, 0], n: 24 });
        b.dreiecke(
          [
            [
              [-0.14, 0.12, 0.13],
              [0.14, 0.12, 0.13],
              [0, -0.1, 0.19],
            ],
          ],
          0x3aa7a0,
        );
        pfoten(b, F, 0.42, 0.11);
      }),
    );
    const g = gesicht(k, { augen: { x: 0.15, y: 1.43, z: 0.245, r: 0.085, haut: 0xe0b254 }, maul: { y: 1.19, z: 0.505, b: 0.075, neig: 0.25 } });
    return { g, takt: () => {} };
  },
  kamel(k) {
    const H = 0xd2a06a,
      D = 0xa9784a,
      B = 0xe8c596;
    k.add(
      netz((b) => {
        b.dazu(
          schlauch(
            [
              [0, -0.2, -0.3],
              [0, 0.12, -0.02],
              [0, 0.4, 0.02],
              [0, 0.72, -0.06],
            ],
            0.28,
            0.21,
            22,
            16,
          ),
          H,
        );
        b.kugel(0.31, H, { p: [0, 0.82, 0.02], s: [1, 0.92, 1.05], n: 22 }).kugel(0.24, B, { p: [0, 0.68, 0.32], s: [1.12, 0.86, 1.05], n: 22 });
        b.kugel(0.17, B, { p: [0, 0.58, 0.42], s: [1.2, 0.6, 0.9] });
        for (const s of [-1, 1]) {
          b.kugel(0.035, D, { p: [s * 0.1, 0.79, 0.53], s: [1.4, 0.7, 0.6] });
          b.kugel(0.1, H, { p: [s * 0.32, 0.97, -0.06], r: [0, 0, -s * 0.5], s: [0.7, 1.15, 0.5] });
        }
        for (let i = 0; i < 6; i++) b.brocken(0.1, D, { p: [Math.sin(i * 2) * 0.12, 0.1 - i * 0.015, 0.18 + (i % 2) * 0.05], beule: 0.4 });
        // Fes mit Quaste
        b.rolle(0.14, 0.19, 0.26, ROT, { p: [0.03, 1.2, 0], r: [0, 0, -0.14], n: 20 })
          .stange([0.05, 1.33, 0], [0.24, 1.28, 0.08], 0.014, GOLD)
          .stange([0.24, 1.28, 0.08], [0.25, 1.14, 0.09], 0.028, GOLD);
        pfoten(b, D, 0.42, 0.12);
      }),
    );
    // Von Natur aus hochnäsig: Lider halb zu
    const g = gesicht(k, { augen: { x: 0.165, y: 0.92, z: 0.22, r: 0.1, haut: D, lid: -0.2 }, maul: { y: 0.6, z: 0.565, b: 0.1, neig: 0.15 } });
    return { g, takt: (t, l) => (k.rotation.z = l === "ruhig" ? 0.03 * Math.sin(t * 0.9) : 0) };
  },
  zebra(k) {
    const W = 0xfaf6ee,
      S = 0x33303a;
    k.add(
      netz((b) => {
        b.dazu(
          schlauch(
            [
              [0, -0.2, -0.2],
              [0, 0.3, -0.12],
              [0, 0.62, 0],
            ],
            0.29,
            0.23,
            34,
            24,
          ),
          streifen(W, S, 24),
        );
        b.kugel(0.3, streifen(W, S, 26), { p: [0, 0.76, 0.02], s: [1, 1, 1], n: 34, m: 30 });
        b.kugel(0.23, W, { p: [0, 0.62, 0.27], s: [1, 0.95, 1.1], n: 22 }).kugel(0.2, 0x57505c, { p: [0, 0.54, 0.43], s: [1.05, 0.85, 0.8], n: 22 });
        for (const s of [-1, 1]) {
          b.kugel(0.03, S, { p: [s * 0.08, 0.6, 0.585] });
          b.kugel(0.11, W, { p: [s * 0.23, 1.08, -0.04], r: [0, 0, -s * 0.3], s: [0.75, 1.5, 0.5] }).kugel(0.07, 0xe9a9a4, {
            p: [s * 0.23, 1.07, 0.01],
            r: [0, 0, -s * 0.3],
            s: [0.75, 1.5, 0.5],
          });
        }
        for (let i = 0; i < 8; i++) b.kugel(0.1, S, { p: [0, 1.1 - i * 0.11, -0.12 - Math.sin(i * 0.42) * 0.2], s: [0.55, 1, 1.1] });
        // Federbusch
        b.kugel(0.07, GOLD, { p: [0, 1.06, 0.12] });
      }),
    );
    const feder = gelenk(k, [0, 1.1, 0.12], (b) => {
      for (const s of [-1, 0, 1])
        b.kugel(0.12, [0xe0574a, ROT, 0xe0574a][s + 1], { p: [s * 0.1, 0.17 - Math.abs(s) * 0.03, 0], r: [0, 0, -s * 0.45], s: [0.55, 1.5, 0.5] });
    });
    k.add(netz((b) => pfoten(b, S, 0.42, 0.11)));
    const g = gesicht(k, { augen: { x: 0.165, y: 0.84, z: 0.225, r: 0.095, haut: 0xe6dfd2 }, maul: { y: 0.5, z: 0.6, b: 0.085, neig: 0.1 } });
    return { g, takt: (t, l) => (feder.rotation.z = 0.12 * Math.sin(t * (l === "ruhig" ? 1.4 : 8))) };
  },
  loewe(k) {
    const H = 0xefb457,
      M = 0xb8622a,
      M2 = 0xd07a32,
      B = 0xfbe2b4;
    k.add(
      netz((b) => {
        for (let i = 0; i < 15; i++) {
          const a = (i / 15) * Math.PI * 2;
          b.kugel(0.19, i % 2 ? M : M2, { p: [Math.sin(a) * 0.46, 0.5 + Math.cos(a) * 0.44, -0.06 - (i % 2) * 0.06], s: [1, 1, 0.75] });
        }
        b.kugel(0.45, M, { p: [0, 0.48, -0.14], s: [1.05, 1.02, 0.7] });
        b.kugel(0.38, H, { p: [0, 0.5, 0.1], s: [1, 0.96, 0.85], n: 24, m: 18 });
        for (const s of [-1, 1]) {
          b.kugel(0.15, B, { p: [s * 0.1, 0.35, 0.4], s: [1, 0.82, 0.8] });
          b.kugel(0.12, H, { p: [s * 0.32, 0.86, 0.04], s: [1, 1, 0.5] }).kugel(0.075, 0xe79a7c, { p: [s * 0.32, 0.86, 0.09], s: [1, 1, 0.4] });
          for (const y of [0.35, 0.4]) b.kugel(0.012, M, { p: [s * 0.13, y, 0.525] }).kugel(0.012, M, { p: [s * 0.18, y - 0.01, 0.5] });
        }
        b.kugel(0.065, 0x5c3127, { p: [0, 0.45, 0.51], s: [1.25, 0.8, 0.7] });
        pfoten(b, H, 0.4, 0.15);
      }),
    );
    const g = gesicht(k, {
      augen: { x: 0.155, y: 0.6, z: 0.355, r: 0.095, haut: 0xdc9f43 },
      brauen: M,
      maul: { y: 0.25, z: 0.47, b: 0.09, neig: 0.15 },
    });
    return { g, takt: () => {} };
  },
  affe(k) {
    const H = 0x9a6240,
      B = 0xf0cda4;
    k.add(
      netz((b) => {
        b.kugel(0.38, H, { p: [0, 0.42, 0], n: 24, m: 18 });
        for (const s of [-1, 1]) {
          b.kugel(0.16, H, { p: [s * 0.4, 0.46, -0.02], s: [1, 1, 0.55] }).kugel(0.1, B, { p: [s * 0.41, 0.46, 0.05], s: [1, 1, 0.45] });
          b.kugel(0.175, B, { p: [s * 0.125, 0.5, 0.235], s: [1, 1.05, 0.8] });
        }
        b.kugel(0.24, B, { p: [0, 0.3, 0.25], s: [1.2, 0.8, 0.85], n: 22 });
        for (const s of [-1, 1]) b.kugel(0.018, 0x7c4a32, { p: [s * 0.035, 0.375, 0.45] });
        // Pagenkappe
        b.rolle(0.18, 0.2, 0.18, 0x2f8f8a, { p: [0.05, 0.84, 0.02], r: [0, 0, -0.16], n: 22 }).rolle(0.205, 0.205, 0.04, GOLD, {
          p: [0.036, 0.765, 0.02],
          r: [0, 0, -0.16],
          n: 22,
        });
        for (const s of [-1, 1])
          b.dazu(
            schlauch(
              [
                [s * 0.25, -0.1, 0.2],
                [s * 0.38, 0.02, 0.36],
                [s * 0.4, 0.05, 0.5],
              ],
              0.08,
              0.075,
              10,
              10,
            ),
            H,
          );
        pfoten(b, B, 0.4, 0.115);
      }),
    );
    const g = gesicht(k, {
      augen: { x: 0.125, y: 0.53, z: 0.335, r: 0.09, haut: 0xe0b88c },
      brauen: 0x6e4027,
      maul: { y: 0.26, z: 0.45, b: 0.115, neig: 0.15 },
    });
    return { g, takt: (t, l) => (k.rotation.z = (l === "froh" ? 0.18 : 0.05) * Math.sin(t * (l === "froh" ? 9 : 1.8))) };
  },
  // ---- kleines Boot
  katze(k) {
    const H = 0xe39a54,
      S = 0xb96a2e,
      B = 0xfff0da;
    k.add(
      netz((b) => {
        b.kugel(0.42, H, { p: [0, 0.42, 0], s: [1.08, 0.95, 0.9], n: 26, m: 20 });
        for (const s of [-1, 1]) {
          b.dazu(new THREE.ConeGeometry(0.17, 0.32, 18), H, { p: [s * 0.27, 0.84, 0], r: [0, 0, -s * 0.22], s: [1, 1, 0.55] }).dazu(
            new THREE.ConeGeometry(0.1, 0.22, 16),
            0xf0a9a0,
            { p: [s * 0.27, 0.82, 0.06], r: [0, 0, -s * 0.22], s: [1, 1, 0.4] },
          );
          b.kugel(0.13, B, { p: [s * 0.09, 0.29, 0.34], s: [1, 0.8, 0.8] });
          for (const d of [-0.06, 0, 0.06]) b.stange([s * 0.18, 0.3 + d * 0.4, 0.4], [s * 0.56, 0.32 + d * 1.6, 0.34], 0.008, 0xfff7ea);
          b.kugel(0.11, S, { p: [s * 0.4, 0.5, 0.12], s: [0.35, 0.3, 1.1] }).kugel(0.11, S, { p: [s * 0.42, 0.38, 0.1], s: [0.35, 0.3, 1.1] });
        }
        for (const x of [-0.11, 0, 0.11]) b.kugel(0.09, S, { p: [x, 0.77 - Math.abs(x) * 0.2, 0.19], r: [-0.7, 0, 0], s: [0.36, 1.1, 0.3] });
        b.kugel(0.045, 0xd9717a, { p: [0, 0.37, 0.44], s: [1.3, 0.8, 0.7] });
        b.ring(0.34, 0.045, ROT, { p: [0, 0.06, 0], r: [Math.PI / 2, 0, 0], n: 26 }).kugel(0.08, GOLD, { p: [0, 0.03, 0.36] });
        pfoten(b, B, 0.4, 0.12);
      }),
    );
    const g = gesicht(k, {
      augen: { x: 0.17, y: 0.5, z: 0.31, r: 0.1, haut: 0xcf8542 },
      brauen: S,
      maul: { y: 0.23, z: 0.44, b: 0.075, neig: 0.15 },
    });
    return { g, takt: () => {} };
  },
  hase(k) {
    const H = 0xe9ddcb,
      D = 0xcdb99e,
      R = 0xf0aeb0;
    k.add(
      netz((b) => {
        b.kugel(0.36, H, { p: [0, 0.4, 0], s: [1, 1, 0.92], n: 24, m: 18 });
        for (const s of [-1, 1]) b.kugel(0.13, WEISS, { p: [s * 0.095, 0.28, 0.29], s: [1, 0.85, 0.8] });
        b.kugel(0.045, 0xd9717a, { p: [0, 0.36, 0.39], s: [1.2, 0.8, 0.7] });
        for (const s of [-1, 1]) b.kasten(0.055, 0.1, 0.03, WEISS, { p: [s * 0.03, 0.15, 0.385] });
        b.kugel(0.07, 0x2f8f8a, { p: [0, 0.02, 0.32] });
        for (const s of [-1, 1])
          b.dazu(new THREE.ConeGeometry(0.11, 0.2, 14), 0x3aa7a0, { p: [s * 0.14, 0.02, 0.32], r: [0, 0, s * 1.57], s: [1, 1, 0.6] });
        pfoten(b, H, 0.42, 0.12);
      }),
    );
    const ohr = [-1, 1].map((s) =>
      gelenk(k, [s * 0.14, 0.68, -0.03], (b) => {
        if (s < 0)
          b.kugel(0.13, H, { p: [0, 0.36, 0], s: [0.85, 3, 0.5], n: 18 }).kugel(0.08, R, { p: [0, 0.36, 0.045], s: [0.85, 3.4, 0.4], n: 16 });
        else
          b.dazu(
            schlauch(
              [
                [0, 0, 0],
                [0.04, 0.3, 0],
                [0.16, 0.52, 0.05],
                [0.34, 0.46, 0.14],
                [0.42, 0.28, 0.18],
              ],
              0.1,
              0.075,
              22,
              14,
            ),
            H,
          ).kugel(0.09, H, { p: [0.42, 0.28, 0.18] });
      }),
    );
    const g = gesicht(k, {
      augen: { x: 0.15, y: 0.5, z: 0.275, r: 0.095, haut: D },
      brauen: 0x9a8264,
      maul: { y: 0.21, z: 0.385, b: 0.06, neig: 0.15 },
    });
    return {
      g,
      takt: (t, l) =>
        ohr.forEach((o, i) => (o.rotation.z = (i ? -1 : 1) * 0.12 + (l === "ruhig" ? 0.05 * Math.sin(t * 1.5 + i) : 0.16 * Math.sin(t * 11 + i)))),
    };
  },
  ente(k) {
    const H = 0xfff6dc,
      S = 0xf0962e,
      G = 0x2f7d6c;
    k.add(
      netz((b) => {
        b.dazu(
          schlauch(
            [
              [0, -0.2, -0.1],
              [0, 0.15, -0.06],
              [0, 0.42, 0],
            ],
            0.26,
            0.17,
            18,
            16,
          ),
          H,
        );
        b.kugel(0.32, H, { p: [0, 0.62, 0.02], n: 24, m: 18 });
        b.kugel(0.2, S, { p: [0, 0.55, 0.38], s: [1.05, 0.36, 1.1], n: 20 });
        for (const s of [-1, 1]) b.kugel(0.016, 0x9a5312, { p: [s * 0.05, 0.62, 0.45] });
        b.ring(0.225, 0.04, G, { p: [0, 0.16, -0.06], r: [Math.PI / 2, 0, 0], n: 22 });
        // Matrosenmütze
        b.rolle(0.21, 0.19, 0.12, WEISS, { p: [-0.04, 0.95, 0], r: [0, 0, 0.14], n: 22 }).rolle(0.2, 0.2, 0.05, 0x2c4668, {
          p: [-0.03, 0.89, 0],
          r: [0, 0, 0.14],
          n: 22,
        });
        for (const s of [-1, 1]) b.kugel(0.17, H, { p: [s * 0.44, 0.03, 0.36], r: [0, s * 0.3, 0], s: [0.8, 0.5, 1.2] });
      }),
    );
    const unten = gelenk(k, [0, 0.52, 0.28], (b) => b.kugel(0.17, 0xd97e1c, { p: [0, -0.02, 0.1], s: [1, 0.26, 1.05], n: 18 }));
    const g = gesicht(k, { augen: { x: 0.145, y: 0.7, z: 0.235, r: 0.09, haut: 0xe9dcb8 }, brauen: 0x8a7446, maul: null });
    return { g, takt: (t, l) => (unten.rotation.x = l === "ruhig" ? 0 : l === "bang" ? 0.45 : 0.2 + 0.22 * Math.sin(t * 13)) };
  },
  igel(k) {
    const S = 0x6d5140,
      S2 = 0x8d6b50,
      H = 0xf0d3ab;
    k.add(
      netz((b) => {
        b.kugel(0.42, S, { p: [0, 0.38, -0.1], s: [1.1, 1, 0.9], n: 20 });
        for (let i = 0; i < 90; i++) {
          const y = 1 - (i / 90) * 1.25,
            r = Math.sqrt(Math.max(0, 1 - y * y)),
            a = i * 2.4,
            d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
          if (d.z > 0.5 && d.y < 0.72) continue;
          const p = [d.x * 0.5, 0.38 + d.y * 0.46, -0.1 + d.z * 0.42],
            e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
          b.dazu(new THREE.ConeGeometry(0.05, 0.2, 6), i % 3 ? S2 : 0xd9b98c, { p, r: [e.x, e.y, e.z] });
        }
        b.kugel(0.32, H, { p: [0, 0.34, 0.12], s: [1.05, 0.95, 0.85], n: 22 });
        b.dazu(
          schlauch(
            [
              [0, 0.28, 0.3],
              [0, 0.29, 0.46],
              [0, 0.33, 0.58],
            ],
            0.13,
            0.055,
            14,
            14,
          ),
          H,
        ).kugel(0.07, DUNKEL, { p: [0, 0.34, 0.6] });
        for (const s of [-1, 1]) b.kugel(0.09, 0xd9b184, { p: [s * 0.3, 0.6, 0.12], s: [1, 1, 0.5] });
        pfoten(b, H, 0.38, 0.1);
      }),
    );
    const g = gesicht(k, {
      augen: { x: 0.145, y: 0.44, z: 0.345, r: 0.085, haut: 0xdcb98c },
      brauen: S,
      maul: { y: 0.17, z: 0.4, b: 0.07, neig: 0.25 },
    });
    return { g, takt: () => {} };
  },
  papagei(k) {
    const H = 0xd2493a,
      G = 0xf0bd3f,
      B = 0x2f6fae;
    k.add(
      netz((b) => {
        b.kugel(0.33, H, { p: [0, 0.42, 0], s: [1, 1.12, 0.95], n: 24, m: 18 }).kugel(0.3, H, { p: [0, 0.05, -0.05], s: [1.1, 0.9, 0.9] });
        for (const s of [-1, 1]) {
          b.kugel(0.165, 0xfff3e2, { p: [s * 0.13, 0.5, 0.2], s: [1, 1.05, 0.7] });
          b.kugel(0.2, B, { p: [s * 0.42, 0.06, 0.25], r: [0, 0, s * 0.35], s: [0.6, 1.1, 1.1] }).kugel(0.15, G, {
            p: [s * 0.44, -0.02, 0.36],
            r: [0, 0, s * 0.35],
            s: [0.6, 1, 1.1],
          });
        }
        b.dazu(
          schlauch(
            [
              [0, 0.44, 0.24],
              [0, 0.46, 0.42],
              [0, 0.36, 0.52],
              [0, 0.24, 0.5],
            ],
            0.13,
            0.03,
            18,
            14,
          ),
          0x3b3440,
        );
      }),
    );
    const unten = gelenk(k, [0, 0.33, 0.27], (b) => b.kugel(0.09, 0x57505c, { p: [0, -0.03, 0.08], s: [1, 0.6, 1.1] }));
    const schopf = gelenk(k, [0, 0.76, -0.04], (b) => {
      [-1, 0, 1].forEach((s) => b.kugel(0.1, [G, H, B][s + 1], { p: [s * 0.09, 0.16, -0.03], r: [-0.3, 0, -s * 0.5], s: [0.5, 2, 0.5] }));
    });
    const g = gesicht(k, { augen: { x: 0.14, y: 0.53, z: 0.27, r: 0.085, haut: 0xeedcc4 }, brauen: 0x7c261d, maul: null });
    return {
      g,
      takt: (t, l) => {
        schopf.rotation.x = l === "ruhig" ? -0.25 : 0.1 + 0.1 * Math.sin(t * 12);
        unten.rotation.x = l === "ruhig" ? 0 : 0.35 + 0.25 * Math.sin(t * 14);
      },
    };
  },
  maus(k) {
    const H = 0xa9a4ad,
      D = 0x8d8792,
      R = 0xf0b4b6;
    k.add(
      netz((b) => {
        b.kugel(0.29, H, { p: [0, 0.33, 0], n: 24, m: 18 }).kugel(0.17, H, { p: [0, 0.25, 0.22], s: [1, 0.85, 1.1] });
        for (const s of [-1, 1]) {
          b.kugel(0.21, H, { p: [s * 0.29, 0.64, -0.06], s: [1, 1, 0.32], n: 22 }).kugel(0.155, R, {
            p: [s * 0.29, 0.64, -0.01],
            s: [1, 1, 0.28],
            n: 20,
          });
          for (const d of [-0.05, 0.05]) b.stange([s * 0.08, 0.25, 0.38], [s * 0.36, 0.26 + d * 1.5, 0.36], 0.006, 0xf6f1ea);
        }
        b.kugel(0.055, 0xd9717a, { p: [0, 0.29, 0.41] });
        for (const s of [-1, 1]) b.kasten(0.04, 0.07, 0.02, WEISS, { p: [s * 0.022, 0.115, 0.36] });
        b.dazu(
          schlauch(
            [
              [-0.2, 0, -0.3],
              [-0.5, 0.1, -0.2],
              [-0.62, 0.4, -0.1],
              [-0.5, 0.62, -0.05],
            ],
            0.04,
            0.014,
            20,
            8,
          ),
          R,
        );
        pfoten(b, R, 0.34, 0.08);
      }),
    );
    const g = gesicht(k, { augen: { x: 0.12, y: 0.41, z: 0.235, r: 0.085, haut: D }, maul: { y: 0.15, z: 0.345, b: 0.055, neig: 0.2 } });
    return { g, takt: (t) => (k.rotation.z = 0.04 * Math.sin(t * 2.6)) };
  },
};

/** Kopf eines Tiers: { gruppe, laune(name), schau(x, y), tick(dt, t) } */
export function baueTier(art) {
  const gruppe = new THREE.Group(),
    { g, takt } = PLAN[art](gruppe);
  let ist = "ruhig";
  const versatz = Math.random() * 9;
  return {
    gruppe,
    laune(l) {
      ist = l;
      g.laune(l);
    },
    schau: g.schau,
    tick(dt, t) {
      g.tick(dt);
      takt(t + versatz, ist);
      gruppe.scale.y = 1 + 0.014 * Math.sin((t + versatz) * 2.1);
      gruppe.position.x = ist === "bang" ? 0.018 * Math.sin((t + versatz) * 38) : 0;
      gruppe.position.y = ist === "froh" ? 0.1 * Math.abs(Math.sin((t + versatz) * 7)) : 0;
    },
  };
}

/** Kapitänin (Mensch) oder Fröschin für das kleine Boot: { gruppe, laune, arm(k), tick }. Der rechte Arm zieht an der Glocke. */
export function baueKapitaenin(frosch) {
  const gruppe = new THREE.Group(),
    kopf = new THREE.Group(),
    NAVY = 0x2c4668,
    HAUT = frosch ? 0x7db955 : 0xf0c29a;
  gruppe.add(
    netz((b) => {
      b.dazu(new THREE.CapsuleGeometry(0.34, 0.5, 6, 20), NAVY, { p: [0, 0.72, 0], s: [1, 1, 0.8] });
      b.rolle(0.35, 0.43, 0.42, NAVY, { p: [0, 0.4, 0], s: [1, 1, 0.82], n: 24 });
      for (const s of [-1, 1]) {
        for (const y of [0.5, 0.7, 0.9]) b.kugel(0.038, GOLD, { p: [s * 0.1, y, 0.285 + (0.9 - y) * 0.1] });
        b.kugel(0.13, 0x2a2230, { p: [s * 0.17, 0.07, 0.09], s: [1, 0.75, 1.4] });
      }
      b.rolle(0.36, 0.36, 0.07, 0x7a4a2c, { p: [0, 0.6, 0], s: [1, 1, 0.83], n: 24 });
      b.kugel(0.24, WEISS, { p: [0, 1.12, 0.02], s: [1, 0.5, 0.9] }).kugel(0.09, ROT, { p: [0, 1.08, 0.23], s: [1.2, 0.8, 0.6] });
    }),
  );
  kopf.position.set(0, 1.45, 0.02);
  kopf.rotation.x = -0.12;
  gruppe.add(kopf);
  const H = 0xc75b2a;
  kopf.add(
    netz((b) => {
      if (frosch) {
        b.kugel(0.38, HAUT, { s: [1.12, 0.86, 0.95], n: 26, m: 20 }).kugel(0.3, 0xd9e8a6, { p: [0, -0.12, 0.12], s: [1.1, 0.6, 0.86] });
        for (const s of [-1, 1])
          b.kugel(0.16, HAUT, { p: [s * 0.21, 0.3, 0.12] }).kugel(0.06, 0xe9a08c, { p: [s * 0.3, -0.04, 0.27], s: [1, 0.7, 0.4] });
      } else {
        b.kugel(0.36, HAUT, { n: 26, m: 20 }).kugel(0.062, 0xe39f7c, { p: [0, -0.02, 0.36] });
        b.kugel(0.385, H, { p: [0, 0.06, -0.07], s: [1.03, 1, 0.95], n: 22 });
        for (const s of [-1, 1]) {
          b.kugel(0.07, 0xeb9c83, { p: [s * 0.21, -0.09, 0.27], s: [1, 0.75, 0.4] });
          b.kugel(0.13, H, { p: [s * 0.16, 0.27, 0.2], r: [0, 0, -s * 0.35], s: [1.35, 0.75, 0.75] });
          for (let i = 0; i < 4; i++) b.kugel(0.095 - i * 0.008, H, { p: [s * (0.36 + i * 0.045), -0.1 - i * 0.12, 0.06], s: [1, 0.85, 1] });
          b.kugel(0.055, ROT, { p: [s * 0.52, -0.55, 0.06] }).kugel(0.065, H, { p: [s * 0.55, -0.64, 0.06], s: [0.8, 1.2, 0.8] });
        }
      }
    }),
  );
  const muetze = new THREE.Group();
  muetze.position.set(0, frosch ? 0.38 : 0.3, frosch ? -0.06 : -0.07);
  muetze.rotation.set(-0.3, 0, -0.1);
  muetze.add(
    netz((b) => {
      b.rolle(0.5, 0.37, 0.2, WEISS, { p: [0, 0.2, 0], n: 28 }).kugel(0.5, WEISS, { p: [0, 0.29, 0], s: [1, 0.24, 1], n: 28 });
      b.rolle(0.375, 0.37, 0.12, NAVY, { p: [0, 0.06, 0], n: 28 });
      b.rolle(0.385, 0.385, 0.03, GOLD, { p: [0, 0.12, 0], n: 28 });
      b.kugel(0.32, 0x1c2c42, { p: [0, 0.0, 0.25], r: [0.25, 0, 0], s: [0.95, 0.12, 0.6], n: 22 });
      b.kugel(0.085, GOLD, { p: [0, 0.23, 0.43], s: [1, 1, 0.45] }).kugel(0.045, ROT, { p: [0, 0.23, 0.465], s: [1, 1, 0.45] });
    }),
  );
  if (frosch) muetze.scale.setScalar(0.78);
  kopf.add(muetze);
  const g = frosch
    ? gesicht(kopf, { augen: { x: 0.21, y: 0.32, z: 0.2, r: 0.12, haut: 0x669e42 }, brauen: null, maul: { y: -0.09, z: 0.375, b: 0.17, neig: 0.1 } })
    : gesicht(kopf, {
        augen: { x: 0.14, y: 0.05, z: 0.285, r: 0.085, haut: 0xe3b088 },
        brauen: 0x8c3d1a,
        maul: { y: -0.17, z: 0.315, b: 0.09, neig: 0.2 },
      });
  const arme = [-1, 1].map((s) => {
    const a = gelenk(gruppe, [s * 0.33, 1.0, 0.02], (b) =>
      b
        .dazu(new THREE.CapsuleGeometry(0.1, 0.4, 4, 12), NAVY, { p: [0, -0.25, 0] })
        .rolle(0.115, 0.115, 0.05, GOLD, { p: [0, -0.46, 0], n: 16 })
        .kugel(0.11, HAUT, { p: [0, -0.56, 0] }),
    );
    a.rotation.z = s * 0.35;
    return a;
  });
  let ist = "ruhig",
    arm = 0;
  return {
    gruppe,
      laune(l) {
      ist = l;
      g.laune(l);
    },
    schau: g.schau,
    /** 0 = hängt, 1 = am Glockenseil */
    arm: (k) => (arm = k),
    tick(dt, t) {
      g.tick(dt);
      const wild = ist === "bang" ? 1 : ist === "froh" ? 0.8 : 0;
      arme[0].rotation.z = -0.35 - wild * (1.9 + 0.35 * Math.sin(t * 13));
      arme[1].rotation.z = 0.35 + Math.max(arm * 2.35, wild * (1.9 + 0.35 * Math.cos(t * 13)));
      kopf.rotation.z = 0.04 * Math.sin(t * 1.1) + wild * 0.08 * Math.sin(t * 10);
      kopf.position.y = 1.45 + 0.012 * Math.sin(t * 2);
    },
  };
}
