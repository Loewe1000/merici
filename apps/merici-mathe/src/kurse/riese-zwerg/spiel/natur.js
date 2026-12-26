// Pflanzen, Tiere und Häuser in echten Größen (Meter), dazu der Weg. Gepflanzt wird, was neben dem Wichtel zu sehen ist:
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
  baum: { m: 9, viel: 0.8 },
  tanne: { m: 13, viel: 0.6 },
  haus: { m: 7, viel: 0.35 },
  kirche: { m: 32, viel: 0.22 },
  huegel: { m: 90, viel: 0.8 },
  berg: { m: 900, viel: 0.9 },
};
/** halbe Tiefe je Höhe: so weit hinter dem Weg muss es stehen */
const TIEFE = { huegel: 1.8, berg: 1.1, busch: 0.72, stein: 0.85, haus: 1.2, kirche: 0.9, baum: 0.55, pilz: 0.52 },
  HOECHSTENS = { berg: 14, huegel: 14, stein: 2.6, pilz: 7 }, // größer wäre es nur noch eine Wand
  MASSIV = new Set(["huegel", "berg"]), // darin steht nichts, sonst schaut nur eine Turmspitze heraus
  BAUTEN = new Set(["haus", "kirche"]),
  RAUM = 720; // so viele Pflanzen einer Art höchstens
const drin = (q, x, z) => ((x - q.x) / (1.7 * q.s)) ** 2 + ((z - q.z) / (1.3 * q.s)) ** 2 < 1;

/** Alles, was wächst und gebaut ist: je Art ein Netz mit festem Speicher. Vor einem Gang wird ergänzt, währenddessen nichts angelegt */
export function baueNatur() {
  const gruppe = new THREE.Group(),
    lage = new THREE.Object3D(),
    ton = new THREE.Color(),
    netze = {};
  let da = []; // { art, x, z, s, d (Drehung), hell }
  for (const art of [...Object.keys(ARTEN), "wolke"]) {
    const b = new Bau();
    FORM[art](b);
    const vorlage = b.netz(),
      n = (netze[art] = new THREE.InstancedMesh(vorlage.geometry, stoff, art === "wolke" ? 60 : RAUM));
    n.setColorAt(0, ton.set(0xffffff));
    n.count = 0;
    n.frustumCulled = false;
    gruppe.add(n);
  }
  function schreibe() {
    const zahl = {};
    for (const q of da) {
      const n = netze[q.art],
        i = zahl[q.art] ?? 0;
      if (i >= n.instanceMatrix.count) continue;
      zahl[q.art] = i + 1;
      lage.position.set(q.x, q.y ?? 0, q.z);
      lage.rotation.set(0, q.d, 0);
      lage.scale.setScalar(q.s);
      lage.updateMatrix();
      n.setMatrixAt(i, lage.matrix);
      n.setColorAt(i, ton.setRGB(q.hell, q.hell, q.hell * 0.98));
    }
    for (const [art, n] of Object.entries(netze)) {
      n.count = zahl[art] ?? 0;
      n.instanceMatrix.needsUpdate = n.instanceColor.needsUpdate = true;
    }
  }
  return {
    gruppe,
    leere() {
      da = [];
      schreibe();
    },
    /**
     * Bereiche bepflanzen. bereiche: [{ h: Wichtelgröße, von, bis (Meter am Weg) }]
     * frei(x, z, s): Dort darf nichts stehen. zuSehen(x, z, s): Dort würde es jetzt auftauchen oder verschwinden, es bleibt, wie es ist
     */
    pflanze(bereiche, saat, frei, zuSehen = () => false) {
      const r = wuerfel(saat);
      da = da.filter((q) => !frei(q.x, q.z, q.s) || zuSehen(q.x, q.z, q.s));
      const massive = da.filter((q) => MASSIV.has(q.art)),
        bauten = da.filter((q) => BAUTEN.has(q.art));
      for (const { h, von, bis } of bereiche)
        for (const [art, { m, viel }] of Object.entries(ARTEN).reverse()) {
          const d = m / h; // so groß neben dem Wichtel
          if (d < 0.035 || d > (HOECHSTENS[art] ?? 30)) continue;
          const lang = (bis - von) / h,
            n = Math.min(160, Math.round(viel * (d < 0.12 ? 6 : d < 0.35 ? 4 : d < 1 ? 1.9 : d < 3 ? 0.9 : 0.45) * lang));
          for (let i = 0; i < n; i++) {
            const s = d * (0.72 + r.zahl() * 0.56),
              vorn = d < 0.3 && r.zahl() < 0.3,
              z = (vorn ? 0.62 + r.zahl() * 1.9 : -(0.62 + s * (TIEFE[art] ?? 0.38) + r.zahl() ** 1.4 * (5 + s * 1.9))) * h,
              x = von + r.zahl() * (bis - von) - z * 0.1,
              q = { art, x, z, s: s * h, d: BAUTEN.has(art) || art === "berg" ? (r.zahl() - 0.5) * 0.9 : r.zahl() * 6.28, hell: 0.9 + r.zahl() * 0.18 };
            if (frei(x, z, q.s) || zuSehen(x, z, q.s) || massive.some((k) => drin(k, x, z))) continue;
            if (MASSIV.has(art)) {
              if (bauten.some((k) => drin(q, k.x, k.z))) continue;
              massive.push(q);
            } else if (BAUTEN.has(art)) bauten.push(q);
            da.push(q);
          }
        }
      for (const { h, von, bis } of bereiche)
        if (h > 45)
          for (let x = von; x < bis; x += 2.4 * h)
            da.push({ art: "wolke", x: x + r.zahl() * h, y: (0.95 + r.zahl() * 1.5) * h, z: -(1.2 + r.zahl() * 3) * h, s: (0.22 + r.zahl() * 0.25) * h, d: 0, hell: 1 });
      schreibe();
    },
    /** Winziges und Riesiges nicht zeichnen. S: Meter je Bühneneinheit */
    jeBild(S) {
      for (const [art, n] of Object.entries(netze)) {
        const d = (ARTEN[art]?.m ?? S) / S;
        n.visible = n.count > 0 && d > 0.012 && d < 60;
        n.castShadow = d > 0.12 && d < 12 && art !== "wolke";
        n.receiveShadow = d > 0.4;
      }
    },
    /** vorab alles einmal zeichnen lassen, damit im Lauf kein Programm fehlt */
    netze,
  };
}

/** Der Weg: ein Band, dessen Breite sich mit den Größen ändert. Fester Speicher, neu gelegt wird er nur vor einem Gang */
export function baueWeg(farbe) {
  const N = 420,
    pos = new Float32Array((N + 1) * 6),
    idx = [];
  for (let i = 0; i < N; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const g = new THREE.BufferGeometry(),
    ort = new THREE.BufferAttribute(pos, 3),
    hoch = new Float32Array((N + 1) * 6);
  for (let i = 1; i < hoch.length; i += 3) hoch[i] = 1;
  g.setAttribute("position", ort);
  g.setAttribute("normal", new THREE.BufferAttribute(hoch, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
  m.receiveShadow = true;
  m.frustumCulled = false;
  return {
    ding: m,
    /** punkte: [[x, halbe Breite] …] nach x geordnet, dazwischen weich */
    lege(punkte) {
      // Schritte so verteilt, dass schmale Stellen fein genug sind
      const laengen = punkte.slice(1).map(([x, b], i) => Math.sqrt((x - punkte[i][0]) / Math.min(b, punkte[i][1])) + 2),
        summe = laengen.reduce((a, b) => a + b, 0);
      let k = 0,
        bis = 0;
      const enden = laengen.map((l) => (bis += (l / summe) * N));
      for (let i = 0; i <= N; i++) {
        while (k < enden.length - 1 && i > enden[k]) k++;
        const von = k ? enden[k - 1] : 0,
          q = Math.min(1, Math.max(0, (i - von) / (enden[k] - von))),
          [x0, b0] = punkte[k],
          [x1, b1] = punkte[k + 1],
          x = x0 + (x1 - x0) * q,
          b = b0 * (b1 / b0) ** (q * q * (3 - 2 * q)) * (1 + 0.03 * Math.sin(i * 1.7) + 0.02 * Math.sin(i * 0.6));
        pos.set([x, 0, b, x, 0, -b], i * 6);
      }
      ort.needsUpdate = true;
    },
  };
}
