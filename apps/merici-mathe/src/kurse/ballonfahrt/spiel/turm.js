// Turm, Fenster, Turmuhr und Landschaft im Abendlicht. 1 Einheit = 1 m, Höhe 0 = Landebottich.
import * as THREE from "three";
import { Bau, viereck, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

export const BODEN = -0.78,
  WAND = -0.5, // Vorderseite des Turms
  FENSTER = -1.3; // Mitte der Fenster
const LINKS = -3.7,
  RECHTS = -0.78,
  OBEN = 9.3;

function mauer() {
  const B = 512,
    H = 1024,
    hell = ["#d9a878", "#cf9a6a", "#dcae80", "#c89163", "#d3a273", "#e0b78c"];
  let s = 7;
  const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const t = leinwand(B, H, (g) => {
    g.fillStyle = "#b98a62";
    g.fillRect(0, 0, B, H);
    const reihen = 16,
      h = H / reihen;
    for (let i = 0; i < reihen; i++)
      for (let k = -1; k < 6; k++) {
        const b = B / 5,
          x = k * b + (i % 2 ? b / 2 : 0);
        g.fillStyle = hell[Math.floor(z() * hell.length)];
        g.beginPath();
        g.roundRect(x + 3, i * h + 3, b - 6, h - 6, 7);
        g.fill();
        g.fillStyle = "#ffffff18";
        g.fillRect(x + 8, i * h + 5, b - 16, 6);
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  // 16 Reihen = 4 m, damit Fugen auf ganzen Metern liegen
  t.repeat.set((RECHTS - LINKS) / 2.6, (OBEN - BODEN) / 4);
  t.offset.set(0, -(0 - BODEN) / 4);
  return t;
}

/** Zahlen am Turm: gemeinsame Höhenachse von Welt und Graph */
function massband() {
  const oben = 8.45,
    unten = -0.45,
    t = leinwand(124, 1424, (g, B, H) => {
      const m = H / (oben - unten);
      g.fillStyle = "#f3dfb6";
      g.beginPath();
      g.roundRect(3, 3, B - 6, H - 6, 14);
      g.fill();
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let h = 0; h <= 8; h++) {
        const y = (oben - h) * m;
        g.fillStyle = "#3a2e22";
        g.font = '700 74px "Jost"';
        g.fillText(h, 48, y + 5);
        g.fillRect(86, y - 4, 38, 8);
        if (h < 8) g.fillRect(104, y - m / 2 - 2, 20, 4);
      }
    }),
    n = new THREE.Mesh(new THREE.PlaneGeometry(0.775, oben - unten), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95 }));
  n.position.set(-2.24, (oben + unten) / 2, WAND + 0.015);
  n.receiveShadow = true;
  return n;
}

export function baueTurm() {
  const g = new THREE.Group(),
    b = RECHTS - LINKS,
    h = OBEN - BODEN,
    wand = new THREE.Mesh(new THREE.BoxGeometry(b, h, 2.6), new THREE.MeshStandardMaterial({ map: mauer(), roughness: 0.92 }));
  wand.position.set((LINKS + RECHTS) / 2, BODEN + h / 2, WAND - 1.3);
  wand.castShadow = wand.receiveShadow = true;
  g.add(wand, massband());
  const k = new Bau();
  // Ecksteine
  for (let i = 0; i * 0.5 < h - 0.2; i++)
    for (const [x, s] of [[LINKS, 1], [RECHTS, -1]]) {
      const l = i % 2 ? 0.34 : 0.22;
      k.kasten(l, 0.46, 0.12, i % 3 ? 0xead2a8 : 0xe2c595,
        { p: [x + (s * l) / 2 - s * 0.04, BODEN + 0.25 + i * 0.5, s > 0 ? WAND : WAND - 0.052], rausch: 0.05 });
    }
  k.kasten(b + 0.4, 0.3, 3, 0xd8bb8c, { p: [(LINKS + RECHTS) / 2, BODEN + 0.13, WAND - 1.3] });
  k.kasten(b + 0.5, 0.24, 3.1, 0xead2a8, { p: [(LINKS + RECHTS) / 2, OBEN, WAND - 1.3] });
  for (let i = 0; i < 7; i++) k.kasten(0.2, 0.22, 0.3, 0xd8bb8c, { p: [LINKS + 0.22 + i * 0.42, OBEN - 0.22, WAND + 0.08] });
  // schiefes Dach
  k.rolle(0.05, 2.35, 3.2, 0xa8483a,
    { p: [(LINKS + RECHTS) / 2 - 0.25, OBEN + 1.65, WAND - 1.3], r: [0, Math.PI / 4, 0.12], n: 4, flach: true, oben: 0xc25a44 });
  // Balken mit Rolle für das Seil
  k.kasten(2.1, 0.2, 0.2, 0x7a4a26, { p: [-0.55, OBEN - 0.05, -0.02] }).stange([-0.85, OBEN - 0.95, -0.02], [0.02, OBEN - 0.12, -0.02], 0.06,
    0x7a4a26);
  k.rolle(0.15, 0.15, 0.1, 0xd9a441, { p: [0, OBEN - 0.2, 0.05], r: [Math.PI / 2, 0, 0], n: 20 });
  // Tür
  k.kasten(0.86, 1.3, 0.08, 0xead2a8, { p: [-3.12, BODEN + 0.75, WAND + 0.02] }).kasten(0.66, 1.16, 0.1, 0x2f6f73,
    { p: [-3.12, BODEN + 0.7, WAND + 0.04] });
  for (const x of [-0.16, 0.05, 0.22]) k.kasten(0.02, 1.1, 0.02, 0x23565a, { p: [-3.14 + x, BODEN + 0.7, WAND + 0.1] });
  k.kugel(0.045, 0xe9b84a, { p: [-2.9, BODEN + 0.68, WAND + 0.13] });
  g.add(k.netz());
  // Efeu
  const e = new Bau();
  for (let i = 0; i < 230; i++) {
    const v = wuerfel(),
      y = BODEN + 1.6 + v * 4.6,
      x = LINKS + 0.02 + wuerfel() * (0.75 - v * 0.5) * (0.6 + 0.4 * Math.sin(y * 2.3));
    e.kugel(0.085 + wuerfel() * 0.05, [0x5d8a45, 0x6f9c4e, 0x4c7a40][i % 3],
      { p: [x, y, WAND + 0.05 + wuerfel() * 0.06], s: [1.1, 0.85, 0.4], r: [0, 0, wuerfel() * 3], n: 7, m: 5 });
  }
  g.add(e.netz());
  return g;
}

/** Turmuhr: 12 Sekunden sind eine Runde */
export function baueUhr() {
  const g = new THREE.Group(),
    b = new Bau();
  b.rolle(0.47, 0.47, 0.1, 0x7a4a26, { r: [Math.PI / 2, 0, 0], n: 40 }).ring(0.45, 0.045, 0xd9a441, { p: [0, 0, 0.05], n: 48 });
  g.add(b.netz());
  const blatt = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshStandardMaterial({ roughness: 0.9, map: leinwand(256, 256, (c) => {
    c.fillStyle = "#fdf3dc";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#3a2e22";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '700 40px "Jost"';
    for (let i = 1; i <= 12; i++) {
      const a = (i * Math.PI) / 6;
      if (i % 3 === 0) c.fillText(i, 128 + Math.sin(a) * 94, 131 - Math.cos(a) * 94);
      else (c.beginPath(), c.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, 6, 0, 7), c.fill());
    }
  }) }));
  blatt.position.z = 0.055;
  const zeiger = new THREE.Group(),
    z = new Bau();
  z.kasten(0.045, 0.32, 0.02, 0xb8432f, { p: [0, 0.13, 0] }).rolle(0.05, 0.05, 0.03, 0xb8432f, { r: [Math.PI / 2, 0, 0], n: 16 });
  zeiger.add(z.netz());
  zeiger.position.z = 0.08;
  g.add(blatt, zeiger);
  g.position.set(-3.15, 7.15, WAND + 0.05);
  return { ding: g, stelle: (t) => (zeiger.rotation.z = (-t * Math.PI) / 6) };
}

/** Holzschild unter der Uhr mit dem eigenen Rekord. zeige(n): geschafft auf Fahrt n, null = kein Schild */
export function baueSchild() {
  const g = new THREE.Group(),
    b = new Bau(),
    stoff = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9 }),
    tafel = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.6), stoff);
  b.kasten(1.08, 0.66, 0.06, 0x7a4a26).kasten(1.0, 0.58, 0.07, 0xf0dcb4);
  for (const s of [-1, 1]) b.kugel(0.028, 0xd9a441, { p: [s * 0.46, 0.25, 0.04] });
  tafel.position.z = 0.04;
  g.add(b.netz(), tafel);
  g.position.set(-3.15, 6.18, WAND + 0.12);
  g.visible = false;
  return { ding: g, zeige(n) {
    g.visible = !!n;
    if (!n) return;
    stoff.map?.dispose();
    stoff.map = leinwand(340, 200, (c, B) => {
      c.fillStyle = "#3a2e22";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = '500 60px "Jost"';
      c.fillText("Rekord", B / 2, 58);
      c.font = '700 76px "Jost"';
      c.fillText("Fahrt " + n, B / 2, 134);
    });
    stoff.needsUpdate = true;
  } };
}

const glut = () =>
  leinwand(64, 64, (g) => {
    const v = g.createRadialGradient(32, 40, 4, 32, 34, 46);
    v.addColorStop(0, "#f7b45c");
    v.addColorStop(1, "#8a3f2a");
    g.fillStyle = v;
    g.fillRect(0, 0, 64, 64);
  });
/** Fenster in Höhe h. auf(k): 0 zu, 1 offen. gast: Halter für den Nachbarn */
export function baueFenster(h, laden = 0x2f7f86) {
  const g = new THREE.Group(),
    R = 0.36,
    b = new Bau();
  g.position.set(FENSTER, h, WAND);
  const innen = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), new THREE.MeshBasicMaterial({ map: glut(), toneMapped: false }));
  innen.position.z = 0.012;
  g.add(innen);
  for (const s of [-1, 1]) b.kasten(0.075, 2 * R + 0.1, 0.12, 0xf3e0b8, { p: [s * (R + 0.02), 0, 0.03] });
  b.kasten(2 * R + 0.15, 0.08, 0.12, 0xf3e0b8, { p: [0, R + 0.03, 0.03] });
  b.kasten(2 * R + 0.24, 0.085, 0.42, 0xf3e0b8, { p: [0, -R - 0.035, 0.12] });
  g.add(b.netz());
  const fluegel = [-1, 1].map((s) => {
    const f = new THREE.Group(),
      l = new Bau();
    f.position.set(s * R, 0, 0.09);
    l.kasten(R - 0.01, 2 * R - 0.02, 0.035, laden, { p: [(-s * R) / 2, 0, 0] });
    for (let i = 0; i < 6; i++) l.kasten(R - 0.1, 0.05, 0.03, new THREE.Color(laden).multiplyScalar(1.25).getHex(),
      { p: [(-s * R) / 2, -0.27 + i * 0.108, 0.02], r: [0.5, 0, 0] });
    f.add(l.netz());
    g.add(f);
    return f;
  });
  const gast = new THREE.Group();
  g.add(gast);
  return {
    ding: g,
    gast,
    auf(k) {
      fluegel[0].rotation.y = -k * 1.85;
      fluegel[1].rotation.y = k * 1.7;
      gast.visible = k > 0.35;
      gast.position.set(-0.05, 0.02 - (1 - k) * 0.3, 0.14);
    },
  };
}

/** Bottich, in dem der Ballon steht: Rand knapp unter Höhe 0 */
export function baueBottich(x = 0, r = 0.44) {
  const b = new Bau(),
    h = 0.42;
  b.rolle(r, r * 0.9, h, 0x9a6538, { p: [x, BODEN + h / 2, 0.1], n: 28, offen: true, oben: 0xb07a48 });
  b.rolle(r * 0.88, r * 0.88, 0.02, 0x5c3a20, { p: [x, BODEN + 0.1, 0.1], n: 24 });
  for (const y of [0.09, 0.3]) b.ring(r * (0.92 + y * 0.2) + 0.004, 0.024, 0x5a5f6e, { p: [x, BODEN + y, 0.1], r: [Math.PI / 2, 0, 0], n: 32 });
  b.ring(r, 0.036, 0xc28d58, { p: [x, BODEN + h, 0.1], r: [Math.PI / 2, 0, 0], n: 32 });
  return b.netz({ beidseitig: true });
}

function baum(b, x, z, h, farbe) {
  const y = BODEN;
  b.rolle(0.09 * h, 0.13 * h, 0.9 * h, 0x7a5233, { p: [x, y + 0.45 * h, z], n: 8 });
  for (const [dx, dy, r] of [[0, 1.35, 0.62], [-0.42, 1.05, 0.44], [0.42, 1.1, 0.46], [0.08, 1.85, 0.44]])
    b.brocken(r * h, farbe, { p: [x + dx * h, y + dy * h, z + dx * 0.2], fein: 3, beule: 0.05, rausch: 0.05, flach: false });
}
export function baueLand() {
  const g = new THREE.Group(),
    wiese = new Bau();
  const boden = (x, z) => 0.35 * Math.sin(x * 0.13 + 1) * Math.min(1, Math.max(0, -z - 4) / 12) + Math.max(0, -z - 6) * 0.03;
  const netz = new THREE.PlaneGeometry(150, 112, 90, 70).rotateX(-Math.PI / 2),
    p = netz.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), BODEN + boden(p.getX(i), p.getZ(i) - 26), p.getZ(i) - 26);
  netz.computeVertexNormals();
  const hell = new THREE.Color(0xb7b85a), dunkel = new THREE.Color(0x8aa450);
  wiese.dazu(netz, (c, x, y, z) => c.copy(dunkel).lerp(hell, 0.5 + 0.5 * Math.sin(x * 0.35 + z * 0.5) * Math.cos(z * 0.4)));
  g.add(wiese.netz({ schatten: false }));
  const huegel = new Bau();
  for (const [x, z, r, s, f] of [[-26, -52, 22, 0.3, 0x8c9a62], [8, -60, 28, 0.27, 0x96a06a], [44, -54, 24, 0.27, 0x8c9a62],
    [-52, -62, 24, 0.4, 0x7f8f6a]])
    huegel.kugel(r, f, { p: [x, BODEN - 1, z], s: [1, s, 0.6], n: 40, m: 20 });
  g.add(huegel.netz({ schatten: false, empfang: false }));
  const b = new Bau();
  for (const [x, z, h, f] of [[-6.6, -4, 1.35, 0x6f9a4c], [-8.6, -9, 1.7, 0x86a552], [-5.2, -13, 1.5, 0x5f8d4d], [-13, -16, 2.1, 0x7ba04e],
    [4.6, -9, 1.5, 0x6f9a4c], [8, -14, 2, 0x86a552], [-10.5, -24, 2.2, 0x5f8d4d], [11, -20, 2.2, 0x7ba04e]]) baum(b, x, z, h, f);
  // Dorf in der Ferne
  for (const [x, z, s, f, d] of [[-9.6, -19, 1, 0xfbeed3, 0xb9573f], [-12.4, -22, 1.15, 0xf0d6b0, 0x9c4a3b], [-6.8, -24, 1.1, 0xfbeed3, 0xc46a4a],
    [5.4, -27, 1.1, 0xf0d6b0, 0xb9573f]]) {
    b.kasten(2 * s, 1.5 * s, 1.7 * s, f, { p: [x, BODEN + 1.1 * s, z] });
    const y = BODEN + 1.85 * s, X = 1.2 * s, Z = 1.05 * s, T = y + 1.1 * s;
    b.dreiecke([...viereck([x - X, y, z + Z], [x + X, y, z + Z], [x + X, T, z], [x - X, T, z]),
      ...viereck([x + X, y, z - Z], [x - X, y, z - Z], [x - X, T, z], [x + X, T, z]),
      [[x + X, y, z + Z], [x + X, y, z - Z], [x + X, T, z]], [[x - X, y, z - Z], [x - X, y, z + Z], [x - X, T, z]]], d);
    for (const q of [-0.45, 0.45]) b.kasten(0.36 * s, 0.42 * s, 0.06, 0xffc861, { p: [x + q * s, BODEN + 1.15 * s, z + 0.87 * s] });
  }
  // Gräser und Blumen vorn
  for (let i = 0; i < 150; i++) {
    const x = -9 + wuerfel() * 13, z = -3.5 + wuerfel() * 6;
    if (x > LINKS - 0.2 && x < 0.6 && z < 0.7) continue;
    if (i % 4) for (const s of [-1, 0, 1]) b.stange([x + s * 0.04, BODEN, z], [x + s * 0.1, BODEN + 0.14 + wuerfel() * 0.1, z], 0.016, 0x7c9c44,
      { r2: 0.002, n: 4 });
    else b.stange([x, BODEN, z], [x, BODEN + 0.2, z], 0.01, 0x6f8f40, { n: 4 }).kugel(0.05, [0xfff3d8, 0xf0a63a, 0xd8636a][i % 3],
      { p: [x, BODEN + 0.22, z], n: 8, m: 6 });
  }
  g.add(b.netz());
  return g;
}
export const himmel = () =>
  leinwand(32, 512, (g) => {
    const v = g.createLinearGradient(0, 0, 0, 512);
    [[0, "#4f8fa8"], [0.3, "#86b9b8"], [0.5, "#d9d3a8"], [0.66, "#f6c98a"], [0.8, "#f2ad78"],
      [1, "#e59a74"]].forEach(([o, c]) => v.addColorStop(o, c));
    g.fillStyle = v;
    g.fillRect(0, 0, 32, 512);
  });
/** weiche Wolken */
export function baueWolken() {
  const t = leinwand(256, 96, (g) => {
      for (const [x, y, r] of [[60, 60, 30], [100, 44, 38], [145, 50, 36], [190, 62, 26], [125, 66, 34]]) {
        const v = g.createRadialGradient(x, y, 0, x, y, r);
        v.addColorStop(0, "#fff4e0d0");
        v.addColorStop(1, "#fff4e000");
        g.fillStyle = v;
        g.fillRect(0, 0, 256, 96);
      }
    }),
    g = new THREE.Group();
  for (const [x, y, z, s] of [[-13, 11, -30, 8], [-5, 8.4, -34, 6.5], [6, 12, -36, 8], [16, 9, -32, 7]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.375),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}
