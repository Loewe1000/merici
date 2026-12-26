// Dschungelschlucht im Morgennebel: Himmel, ferner Wald, Felsen, Fluss, Pflanzen
import * as THREE from "three";
import { Bau, stoffBeidseitig, wuerfel as z01 } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

export const NEBEL = 0xdcebd8;
const GRAS = 0x6fa544,
  GRAS_HELL = 0x93c25a,
  FELS = [0x8d7466, 0xa18877, 0x7d665b, 0x98806f, 0xb09a88, 0x866e62];

export const himmel = () =>
  leinwand(16, 512, (g, b, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "#a9d6d3");
    v.addColorStop(0.35, "#d8ead2");
    v.addColorStop(0.62, "#f6efcd");
    v.addColorStop(1, "#dcebd8");
    g.fillStyle = v;
    g.fillRect(0, 0, b, h);
  });

/** Waldrand als bemalte Ebene: Kronen, Stämme, Palmen, nach unten in den Nebel */
function waldebene(breite, hoehe, z, y, farbe, grob, saat, luecke) {
  let s = saat;
  const w = (a = 1, b = 0) => ((s = (s * 16807) % 2147483647), b + (a - b) * (s / 2147483647));
  const t = leinwand(2048, 1024, (g, B, H) => {
    g.fillStyle = farbe;
    const kante = (x) => {
      const m = Math.abs(x / B - 0.5) * 2; // in der Mitte niedriger: Lichtung hinter dem Spielfeld
      return H * (0.62 - 0.36 * Math.min(1, Math.max(0, (m - luecke) / (1 - luecke))) ** 0.8);
    };
    for (let x = -40; x < B + 40; x += 34 / grob + w(20)) {
      const y0 = kante(x) + w(46, -46) / grob,
        r = (w(66, 36) / grob) * 1.2;
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const [a, c, q] = [x + w(r, -r), y0 + w(r * 0.7, -r * 0.3), r * w(1, 0.55)];
        g.moveTo(a + q, c);
        g.arc(a, c, q, 0, 7);
      }
      g.fill();
      g.fillRect(x - r, y0, r * 2, H);
    }
    for (let i = 0; i < 9 / grob + 3; i++) {
      const x = w(B),
        y0 = kante(x) - w(150, 60) / grob,
        q = 100 / grob;
      if (Math.abs(x / B - 0.5) * 2 < luecke) continue;
      g.lineWidth = 11 / grob;
      g.strokeStyle = farbe;
      g.beginPath();
      g.moveTo(x + 26 / grob, H * 0.8);
      g.quadraticCurveTo(x - 20 / grob, (y0 + H * 0.8) / 2, x, y0);
      g.stroke();
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k / 8) * Math.PI,
          [ex, ey] = [x + Math.cos(a) * q * 1.15, y0 + Math.sin(a) * q * 0.45 + q * 0.42];
        g.beginPath();
        g.moveTo(x, y0);
        g.quadraticCurveTo(x + Math.cos(a) * q * 0.7, y0 + Math.sin(a) * q * 0.75 - q * 0.16, ex, ey);
        g.quadraticCurveTo(x + Math.cos(a) * q * 0.5, y0 + Math.sin(a) * q * 0.45, x, y0);
        g.fill();
      }
    }
    const v = g.createLinearGradient(0, H * 0.35, 0, H * 0.98);
    v.addColorStop(0, "rgba(0,0,0,1)");
    v.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = v;
    g.fillRect(0, 0, B, H);
  });
  const n = new THREE.Mesh(
    new THREE.PlaneGeometry(breite, hoehe),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, fog: false, depthWrite: false }),
  );
  n.position.set(0, y, z);
  n.renderOrder = -10 + z / 100;
  return n;
}
export function wald() {
  const g = new THREE.Group();
  g.add(
    waldebene(120, 52, -46, 6, "#bcd9c2", 1.5, 11, 0.05),
    waldebene(100, 46, -34, 4, "#9dc7a6", 1.15, 47, 0.2),
    waldebene(84, 40, -23, 2, "#7bb088", 0.9, 1234, 0.36),
  );
  return g;
}

/** Fluss: zwei Ebenen, die Wellenstriche ziehen langsam */
export function fluss() {
  const t = leinwand(1024, 512, (g, b, h) => {
    g.fillStyle = "#3f9c94";
    g.fillRect(0, 0, b, h);
    for (let i = 0; i < 170; i++) {
      const [x, y, l] = [z01(b), z01(h), z01(120, 30)];
      g.strokeStyle = i % 3 ? "rgba(178,228,210,0.42)" : "rgba(28,104,106,0.45)";
      g.lineWidth = z01(5, 2);
      g.lineCap = "round";
      g.beginPath();
      for (const d of [0, b, -b]) {
        g.moveTo(x + d, y);
        g.quadraticCurveTo(x + d + l / 2, y + z01(8, -8), x + d + l, y);
      }
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 3);
  const n = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ map: t, roughness: 0.28, metalness: 0 }));
  n.rotation.x = -Math.PI / 2;
  n.position.z = -14;
  n.receiveShadow = true;
  return { netz: n, jeBild: (dt) => (t.offset.x -= dt * 0.012) };
}

function palme(b, x, y, z, h, neig = 0.2) {
  let [px, py] = [x, y];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const nx = x + neig * ((i + 1) / n) ** 2 * h,
      ny = y + (h * (i + 1)) / n;
    b.stange([px, py, z], [nx, ny, z], 0.17 - i * 0.012, i % 2 ? 0x9b7a55 : 0x8a6a48, { r2: 0.14 - i * 0.012, n: 9 });
    [px, py] = [nx, ny];
  }
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + 0.3,
      l = h * 0.52 + 0.7,
      d = [Math.cos(a), Math.sin(a) * 0.75],
      q = [-d[1], d[0]],
      P = (t, s) => [px + d[0] * l * t + q[0] * s, py + 0.62 * l * (t - 1.45 * t * t) - Math.abs(s) * 0.5, z + d[1] * l * t + q[1] * s],
      liste = [];
    for (let i = 0; i < 6; i++) {
      const [t0, t1] = [i / 6, (i + 1) / 6],
        br = (t) => 0.34 * Math.sin(Math.PI * Math.min(0.98, t * 0.93 + 0.07)) ** 0.6;
      for (const s of [-1, 1]) {
        liste.push([P(t0, 0), P(t1, 0), P(t1, s * br(t1))], [P(t0, 0), P(t1, s * br(t1)), P(t0, s * br(t0))]);
      }
    }
    b.dreiecke(liste, k % 2 ? 0x4f9a4b : 0x68ae52, { rausch: 0.12 });
  }
  for (let k = 0; k < 3; k++) b.kugel(0.16, 0x7d5330, { p: [px + Math.cos(k * 2.1) * 0.2, py - 0.18, z + Math.sin(k * 2.1) * 0.2], n: 12 });
}
const busch = (b, x, y, z, r) => {
  for (let i = 0; i < 4; i++)
    b.brocken(r * z01(0.85, 0.55), [0x5d9b45, 0x74b04e, 0x4e8b45, 0x86bb55][i], {
      p: [x + z01(r, -r) * 0.8, y + r * z01(0.6, 0.25), z + z01(r, -r) * 0.4],
      fein: 2,
      beule: 0.22,
      rausch: 0.06,
    });
};
function staude(b, x, y, z, r, farbe) {
  for (let k = 0; k < 7; k++) {
    const a = -0.2 + (k / 6) * (Math.PI + 0.4),
      d = [Math.cos(a), Math.sin(a)],
      t = [x + d[0] * r, y + d[1] * r * 0.9, z + (k % 2) * 0.2],
      m = [x + d[0] * r * 0.55, y + d[1] * r * 0.75 + 0.06, z + 0.12],
      s = [-d[1] * r * 0.15, d[0] * r * 0.15];
    b.dreiecke(
      [
        [[x, y, z], [m[0] + s[0], m[1] + s[1], m[2]], t],
        [[x, y, z], t, [m[0] - s[0], m[1] - s[1], m[2]]],
      ],
      farbe,
      { rausch: 0.1 },
    );
  }
}
function ranke(b, x, oben, l, z) {
  let [px, py] = [x, oben];
  const farbe = z01() > 0.5 ? 0x5b9446 : 0x497f3f;
  for (let i = 0; i < l / 0.45; i++) {
    const nx = x + Math.sin(i * 0.8 + x) * 0.12,
      ny = py - 0.45;
    b.stange([px, py, z], [nx, ny, z], 0.03, farbe, { n: 5 });
    const s = i % 2 ? 1 : -1;
    b.dreiecke(
      [
        [
          [nx, ny, z + 0.02],
          [nx + s * 0.2, ny + 0.09, z + 0.09],
          [nx + s * 0.32, ny - 0.1, z + 0.05],
        ],
        [
          [nx, ny, z + 0.02],
          [nx + s * 0.32, ny - 0.1, z + 0.05],
          [nx + s * 0.12, ny - 0.13, z + 0.07],
        ],
      ],
      i % 3 ? 0x74ad4f : 0x8fc060,
    );
    [px, py] = [nx, ny];
  }
}

/** Felswand: Kante genau bei x0, seite −1 geht nach links, +1 nach rechts. Vorderseite bei etwa z = −0.4 */
export function felswand(x0, seite, oben, unten) {
  const b = new Bau(),
    U = [0, 0.8, 1.7, 2.7, 3.8, 5, 6.4, 8, 10, 12.5, 16, 20, 25],
    n = Math.ceil((oben - unten) / 0.85),
    Y = Array.from({ length: n + 1 }, (_, i) => unten + ((oben - unten) * i) / n),
    vor = U.map((_, i) => Y.map((_, j) => -0.38 - (i ? z01(0.42) : 0) - (j % 3 === 1 ? 0.1 : 0))),
    P = (i, j) => [x0 + seite * (U[i] + (i ? z01(0.12, -0.12) : 0)), Y[j] + (j && j < n && i ? z01(0.13, -0.13) : 0), vor[i][j]],
    netz = U.map((_, i) => Y.map((_, j) => P(i, j))),
    schicht = (c, x, y) => {
      const k = y * 0.62 + Math.sin(x * 0.45) * 0.35 + 40,
        i = Math.floor(k);
      c.set(FELS[(((i * 7) % 6) + 6) % 6]).lerp(new THREE.Color(0x5b7a58), Math.max(0, 0.42 - (y - unten) * 0.16));
    },
    liste = [],
    dreh = (a, c, d) => (seite > 0 ? [a, c, d] : [a, d, c]);
  for (let i = 0; i < U.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, c, d, e] = [netz[i][j], netz[i + 1][j], netz[i + 1][j + 1], netz[i][j + 1]];
      if ((i + j) % 2) liste.push(dreh(a, c, d), dreh(a, d, e));
      else liste.push(dreh(a, c, e), dreh(c, d, e));
    }
  // Wand zur Schlucht hin
  const Z = [0, -0.9, -2, -3.4, -5.2, -7.5],
    wand = Z.map((q, i) => Y.map((y, j) => (i ? [x0 + seite * z01(0.4, 0.05), y, q - 0.38] : netz[0][j])));
  for (let i = 0; i < Z.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, c, d, e] = [wand[i][j], wand[i + 1][j], wand[i + 1][j + 1], wand[i][j + 1]];
      liste.push(dreh(a, d, c), dreh(a, e, d));
    }
  // jedes Dreieck in einer Farbe
  const c = new THREE.Color();
  for (const d of liste) {
    const m = [0, 1, 2].map((k) => (d[0][k] + d[1][k] + d[2][k]) / 3);
    schicht(c, m[0], m[1]);
    b.dreiecke([d], c.getHex(), { rausch: 0.1 });
  }
  // Decke aus Gras mit rundem Rand
  const L = 25;
  b.kasten(L, 0.3, 8, GRAS, { p: [x0 + (seite * L) / 2, oben - 0.17, -4.45], oben: GRAS_HELL });
  for (let x = 0.12; x < L; x += 0.5) {
    const h = z01(0.42, 0.2);
    b.kugel(0.32, z01() > 0.4 ? GRAS : GRAS_HELL, { p: [x0 + seite * (x + 0.12), oben - h * 0.42, -0.42], s: [1, h * 1.7, 0.42], n: 12, m: 8 });
  }
  const g = new THREE.Group();
  g.add(b.netz({ beidseitig: false }));
  // Pflanzen
  const f = new Bau();
  for (let i = 0; i < 9; i++) busch(f, x0 + seite * (3.4 + i * 2.3 + z01(0.8)), oben - 0.05, -3.4 - z01(3), z01(1.15, 0.7));
  for (const [x, z, h, q] of [
    [4.4, -3, 4.6, 0.16],
    [8.2, -2.2, 5.6, -0.12],
    [12, -4, 4.8, 0.1],
    [16.5, -3, 6, 0.14],
  ])
    palme(f, x0 + seite * x, oben - 0.1, z, h, q * seite);
  for (let i = 0; i < 7; i++)
    staude(f, x0 + seite * (2.5 + i * 2.6 + z01(0.6)), oben - 0.05, -1.1 - z01(0.6), z01(0.85, 0.5), i % 2 ? 0x5fa14c : 0x7bb653);
  for (let i = 0; i < 9; i++) ranke(f, x0 + seite * (1.9 + i * 2.2 + z01(0.8)), oben - 0.1, z01(4.2, 1.4), -0.27);
  for (let i = 0; i < 9; i++)
    f.kugel(z01(0.34, 0.16), i % 2 ? 0x7f9c58 : 0x6b8d50, {
      p: [x0 + seite * z01(16, 1), z01(oben - 1, unten + 2), -0.6],
      s: [1.8, 0.8, 0.5],
      n: 12,
      m: 8,
    });
  for (let i = 0; i < 8; i++) f.brocken(z01(0.75, 0.3), FELS[i % 6], { p: [x0 + seite * (0.4 + i * 1.7), unten + 2.05, z01(0.4, -0.2)], fein: 1 });
  const p = new THREE.Mesh(f.netz().geometry, stoffBeidseitig);
  p.castShadow = p.receiveShadow = true;
  g.add(p);
  return g;
}
