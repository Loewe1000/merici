// Kulisse: Dorfstraße auf einer Mauer mit aufgemaltem Maßband, Häuser, Bäume, Hügel, Wolken. Alles hinter z = −2,7 ist blasser.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { LANG } from "./regeln.js";

const PI = Math.PI;
export const HINTEN = -2.7, // Straße von hier …
  VORN = 1, // … bis zur Mauerkante
  TIEF = -0.62; // Wiese vor der Mauer

function strasse(w) {
  // eine Kachel ist 1 m lang: Fugen liegen genau auf den Metern
  const t = leinwand(256, 1024, (g, b, h) => {
    const z = (wo) => ((wo - HINTEN) / (VORN - HINTEN)) * h;
    g.fillStyle = "#e2cda6";
    g.fillRect(0, 0, b, h);
    let s = 7;
    const zu = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < h; y += 46)
      for (let i = 0; i < 4; i++) {
        g.fillStyle = `hsl(${36 + zu() * 6} ${38 + zu() * 12}% ${73 + zu() * 7}%)`;
        g.beginPath();
        g.roundRect(i * 64 + 2, y + 2, 60, 42, 7);
        g.fill();
      }
    // Spur des Rads: glatte helle Platten
    g.fillStyle = "#f3e6c9";
    g.fillRect(0, z(-0.62), b, z(0.62) - z(-0.62));
    g.fillStyle = "#d3ba8d";
    for (const x of [z(-0.62), z(0.62)]) g.fillRect(0, x - 3, b, 6);
    g.fillRect(0, 0, 3, h);
    g.fillRect(b - 3, 0, 3, h);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(110, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(110, VORN - HINTEN), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }));
  m.rotation.x = -PI / 2;
  m.position.set(5, 0, (VORN + HINTEN) / 2);
  m.receiveShadow = true;
  w.szene.add(m);
}
function massband(w) {
  const mauer = new Bau().kasten(110, 0.62, 0.3, 0xc9b28a, { p: [5, TIEF / 2 - 0.002, VORN - 0.155] }).netz({ schatten: false });
  w.szene.add(mauer);
  // zwei Stücke, damit die Schrift scharf bleibt. Fürs Handy ein zweites Band: nur jede zweite Zahl, dafür groß
  const je = 8.4,
    stuecke = [];
  for (const teil of [0, 1, 2, 3]) stueck(teil > 1, teil % 2);
  function stueck(gross, teil) {
    const H = gross ? 0.58 : 0.5,
      schrift = gross ? 0.5 : 0.33;
    const von = teil ? je - 0.4 : -0.4,
      px = 240;
    const t = leinwand(je * px, H * px, (g, b, h) => {
      g.fillStyle = "#fffaf0";
      g.fillRect(0, 0, b, h);
      g.fillStyle = "#3b3230";
      g.textAlign = "center";
      g.font = `${schrift * px}px "Mathe", sans-serif`;
      for (let i = 0; i <= LANG * 2; i++) {
        const x = (i / 2 - von) * px,
          ganz = i % 2 === 0;
        if (x < -90 || x > b + 90) continue;
        g.fillRect(x - (ganz ? 4 : 2.5), 0, ganz ? 8 : 5, (ganz ? 0.13 : 0.075) * px);
        if (ganz && (!gross || i % 4 === 0)) g.fillText(String(i / 2), x, h * (gross ? 0.96 : 0.9));
      }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(je, H), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    m.position.set(von + je / 2, TIEF / 2 + (gross ? 0.01 : 0.04), VORN + 0.012);
    m.visible = !gross;
    stuecke.push([m, gross]);
    w.szene.add(m);
  }
  return (gross) => stuecke.forEach(([m, g]) => (m.visible = g === !!gross));
}

function haus(b, x, z, breit, hoch, wand, laden, art) {
  const t = 3,
    dach = 0xc9683f,
    vorn = z + t / 2;
  b.kasten(breit, hoch, t, wand, { p: [x, hoch / 2, z], oben: new THREE.Color(wand).lerp(new THREE.Color(0xffffff), 0.35) });
  b.kasten(breit + 0.06, 0.35, t + 0.06, 0xb9a182, { p: [x, 0.17, z] });
  // Satteldach mit Ziegelreihen, Traufe nach vorn
  const s = Math.hypot(t / 2 + 0.3, 1.05),
    w = Math.atan2(1.05, t / 2 + 0.3);
  for (const v of [-1, 1]) b.kasten(breit + 0.5, 0.1, s, dach, { p: [x, hoch + 0.5, z + (v * (t / 2 + 0.3)) / 2], r: [v * w, 0, 0] });
  for (let i = 0; i < breit * 3.4 + 1; i++) {
    const px = x - breit / 2 - 0.2 + i * 0.295;
    if (px > x + breit / 2 + 0.24) break;
    b.rolle(0.075, 0.075, s, i % 3 ? 0xd37a4b : 0xbd5e38, { p: [px, hoch + 0.56, z + (t / 2 + 0.3) / 2], r: [PI / 2 + w, 0, 0], n: 7 });
  }
  b.rolle(0.09, 0.09, breit + 0.5, 0xb65a36, { p: [x, hoch + 1.05, z], r: [0, 0, PI / 2], n: 8 });
  const fenster = (fx, fy, fb, fh) => {
    b.kasten(fb + 0.16, fh + 0.16, 0.08, 0xf7efe0, { p: [fx, fy, vorn + 0.02] });
    b.kasten(fb, fh, 0.06, 0x5b7887, { p: [fx, fy, vorn + 0.05], oben: 0x9dbfc9 });
    b.kasten(0.04, fh, 0.03, 0xf7efe0, { p: [fx, fy, vorn + 0.09] });
    b.kasten(fb, 0.04, 0.03, 0xf7efe0, { p: [fx, fy, vorn + 0.09] });
    for (const v of [-1, 1]) b.kasten(fb * 0.5, fh + 0.1, 0.06, laden, { p: [fx + v * (fb * 0.78 + 0.08), fy, vorn + 0.04] });
    b.kasten(fb + 0.3, 0.07, 0.18, 0xe6d6ba, { p: [fx, fy - fh / 2 - 0.1, vorn + 0.09] });
  };
  const n = breit > 3.6 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const fx = x + ((i + 0.5) / n - 0.5) * breit * 0.94;
    if (hoch > 3.4) fenster(fx, hoch - 0.95, 0.5, 0.75);
    if (i === art % n) {
      b.kasten(0.95, 1.75, 0.08, 0xf7efe0, { p: [fx, 0.87, vorn + 0.02] });
      b.kasten(0.76, 1.6, 0.08, laden, { p: [fx, 0.8, vorn + 0.05] });
      b.kugel(0.04, 0xe8c46a, { p: [fx + 0.27, 0.8, vorn + 0.11], n: 8, m: 6 });
      b.kasten(1.05, 0.12, 0.35, 0xb9a182, { p: [fx, 0.06, vorn + 0.18] });
    } else {
      fenster(fx, 1.35, 0.55, 0.8);
      b.kasten(0.75, 0.16, 0.2, 0xa9623f, { p: [fx, 0.8, vorn + 0.18] });
      for (let k = 0; k < 5; k++) b.kugel(0.08, [0xb99ad0, 0xf2f0ea, 0x7f9a5c][k % 3], { p: [fx - 0.28 + k * 0.14, 0.93, vorn + 0.2], n: 8, m: 6 });
    }
  }
}
function zypresse(b, x, z, h) {
  b.rolle(0.07, 0.09, 0.5, 0x7b5a3f, { p: [x, 0.25, z], n: 7 });
  b.kugel(1, 0x5f7f54, { p: [x, h / 2 + 0.3, z], s: [0.36, h / 2, 0.36], oben: 0x86a56d, n: 16, m: 18 });
}
function olive(b, x, z, g) {
  b.rolle(0.09 * g, 0.14 * g, 1.1 * g, 0x8a6b4e, { p: [x, 0.55 * g, z], r: [0, 0, 0.08], n: 8 });
  for (const [dx, dy, dz, r] of [[0, 1.6, 0, 0.7], [-0.5, 1.35, 0.1, 0.5], [0.5, 1.4, -0.1, 0.52], [0.1, 1.45, 0.4, 0.48]])
    b.brocken(r * g, 0x8ba37a, { p: [x + dx * g, dy * g, z + dz * g], oben: 0xb3c49b, fein: 2, beule: 0.2 });
}
function topf(b, x, z, art) {
  b.rolle(0.2, 0.14, 0.32, 0xc0673f, { p: [x, 0.16, z], n: 14 });
  b.rolle(0.22, 0.22, 0.07, 0xb05a35, { p: [x, 0.33, z], n: 14 });
  if (art) for (let i = 0; i < 16; i++) b.stange([x, 0.34, z], [x + wuerfel(0.26, -0.26), 0.85 + wuerfel(0.16), z + wuerfel(0.2, -0.2)], 0.028,
    i % 3 ? 0xa48cc4 : 0x8ea078, { r2: 0.045, n: 5 });
  else b.kugel(0.28, 0x7c9a62, { p: [x, 0.58, z], oben: 0xa3ba82, n: 14, m: 10 });
}

/** gibt band(gross) zurück: Maßband mit großen Zahlen fürs Handy */
export function baueDorf(w) {
  strasse(w);
  const band = massband(w);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), new THREE.MeshStandardMaterial({ color: 0xa9bd7c, roughness: 1 }));
  boden.rotation.x = -PI / 2;
  boden.position.set(5, TIEF, 31);
  boden.receiveShadow = true;
  const garten = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), new THREE.MeshStandardMaterial({ color: 0xc3cf9d, roughness: 1 }));
  garten.rotation.x = -PI / 2;
  garten.position.set(5, -0.03, HINTEN - 30);
  garten.receiveShadow = true;
  w.szene.add(boden, garten);
  const b = new Bau();
  b.kasten(110, 0.12, 0.22, 0xd9c49d, { p: [5, 0.04, HINTEN - 0.1] }); // Bordstein
  const Z = -5.6,
    W = [0xf4e2c4, 0xeecbb0, 0xf6eedd, 0xe9d2a4, 0xf1d9c6],
    L = [0x6d93a0, 0x8aa07c, 0xa7785a, 0x7c8fae];
  [
    [-17.2, 4.4, 4.2], [-12.4, 3.8, 3.1], [-7.7, 4.2, 4.4], [-2.4, 3.6, 3], [2.4, 4.6, 4.3], [9.4, 3.6, 3.1], [13.6, 4.3, 4.5], [20, 4.2, 3.2],
      [24.9, 4.6, 4.4], [30.2, 4, 3.1],
  ].forEach(([x, br, ho], i) => haus(b, x, Z - (i % 3) * 0.5, br, ho, W[i % 5], L[i % 4], i));
  for (const [x, z, h] of [[-9.95, -5, 4.6], [5.5, -5.4, 5.2], [6.4, -6.4, 4.2], [16.6, -5.2, 4.8], [17.5, -6.6, 5.6], [-15, -7, 5], [22.4, -7.4,
    5.4]]) zypresse(b, x, z, h);
  for (const [x, z, g] of [[-5, -8.6, 1.5], [6.9, -8.6, 1.6], [11.5, -9.6, 1.7], [27.6, -6.5, 1.3]]) olive(b, x, z, g);
  for (const [x, a] of [[-4.8, 1], [0.1, 0], [4.85, 1], [7.4, 0], [11.4, 1], [15.95, 0], [18, 1], [-9.8, 0]]) topf(b, x, HINTEN - 0.75, a);
  // Heuballen hinter dem Ende der Straße
  for (const [x, z] of [[18.6, -1.7], [19.9, -1.5]]) {
    b.rolle(0.62, 0.62, 1, 0xe3bd62, { p: [x, 0.62, z], r: [PI / 2, 0, 0], n: 26 });
    for (const q of [0.2, 0.36, 0.5]) b.ring(q, 0.018, 0xb98f3c, { p: [x, 0.62, z + 0.5], n: 26, m: 6 });
  }
  // Lavendelfelder, Wein und Bäume dahinter
  for (let i = 0; i < 15; i++) b.kasten(17, 0.5, 0.55, i % 2 ? 0xb9a5d3 : 0xc7b5dc, { p: [-9 + i * 0.12, 0.2, -12.5 - i * 1.25] });
  for (let i = 0; i < 14; i++) b.kasten(13, 0.75, 0.5, i % 2 ? 0x9db57d : 0xa9c08a, { p: [12.5 - i * 0.1, 0.3, -12.8 - i * 1.4] });
  for (let i = 0; i < 12; i++) b.kasten(17, 0.5, 0.55, i % 2 ? 0xb9a5d3 : 0xc7b5dc, { p: [31, 0.2, -13 - i * 1.35] });
  for (const [x, z, g] of [[2.9, -14, 1.2], [3.6, -19, 1.3], [2.6, -25, 1.4], [21, -15, 1.2], [20.6, -21, 1.3], [-19, -17, 1.4]]) olive(b, x, z, g);
  for (const [x, z, h] of [[4.4, -16.5, 4], [4.9, -22, 4.4], [19.8, -18, 4.2], [21.6, -25, 4.5], [-18.6, -13, 4]]) zypresse(b, x, z, h);
  const m = b.netz();
  w.szene.add(m);
  const fern = new Bau();
  for (const [x, z, r, f] of [[-18, -34, 15, 0xa9c08f], [2, -40, 18, 0xb7caa0], [24, -34, 16, 0xa4bd90], [42, -42, 20, 0xb7caa0], [-38, -40, 19,
    0xb7caa0]])
    fern.kugel(r, f, { p: [x, -r * 0.62, z], s: [1.5, 0.82, 1], n: 40, m: 22 });
  w.szene.add(fern.netz({ schatten: false, empfang: false }));
  return band;
}

/** Wolken: hängen am Himmel, ziehen zum Regnen über die Straße */
export function baueWolken(w) {
  const wolken = [-6, 1.5, 8.5, 15.5, 23].map((x, i) => {
    const g = new THREE.Group(),
      b = new Bau();
    for (const [dx, dy, r] of [[-1.15, -0.05, 0.5], [-0.45, 0.2, 0.72], [0.45, 0.28, 0.82], [1.2, 0, 0.55], [0, -0.12, 0.7]]) b.kugel(r, 0xffffff,
      { p: [dx, dy, 0], s: [1.15, 0.8, 0.8], n: 22, m: 16 });
    const m = b.netz({ schatten: false, empfang: false });
    m.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x9fb4c0, emissiveIntensity: 0.35 });
    g.add(m);
    g.userData = { heim: [x, 9.6 + (i % 2) * 1.1, -16 - (i % 3) * 1.5], stoff: m.material };
    g.position.set(...g.userData.heim);
    g.scale.setScalar(1.25);
    w.szene.add(g);
    return g;
  });
  const N = 220,
    tropfen = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5),
      new THREE.MeshBasicMaterial({ color: 0x6ea7bd, transparent: true, opacity: 0.75 }),
      N,
    ),
    los = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random()]),
    d = new THREE.Object3D(),
    HELL = new THREE.Color(0xffffff),
    GRAU = new THREE.Color(0x9fb0ba);
  tropfen.frustumCulled = false;
  tropfen.visible = false;
  w.szene.add(tropfen);
  w.jeBild((_, zeit) => {
    for (const [i, g] of wolken.entries()) if (!g.userData.zieht) g.position.x = g.userData.heim[0] + Math.sin(zeit * 0.12 + i * 2) * 0.5;
  });
  return {
    /** Schauer über x von … bis: ziehen heran, regnen, ziehen ab. beimRegen läuft, sobald es tropft */
    async regne(von, bis, beimRegen) {
      const n = wolken.length;
      wolken.forEach((g) => (g.userData.zieht = true));
      const ziel = wolken.map((_, i) => [von + ((i + 0.5) / n) * (bis - von), 5.4 + (i % 2) * 0.35, -0.6]);
      const zieh = (hin) => (k) =>
        wolken.forEach((g, i) => {
          const q = hin ? k : 1 - k;
          g.position.set(...g.userData.heim.map((h, j) => h + (ziel[i][j] - h) * q));
          g.userData.stoff.color.lerpColors(HELL, GRAU, q);
        });
      await w.lauf(0.65, zieh(true));
      tropfen.visible = true;
      beimRegen();
      await w.lauf(
        0.85,
        (k) => {
          los.forEach(([a, b, c], i) => {
            const y = 5 - ((b + k * 2.6) % 1) * 5.4;
            d.position.set(von + a * (bis - von), Math.max(0.2, y), -2.2 + c * 2.8);
            d.scale.setScalar(y < 0.2 || k > 0.75 + b * 0.25 ? 0.0001 : 1);
            d.updateMatrix();
            tropfen.setMatrixAt(i, d.matrix);
          });
          tropfen.instanceMatrix.needsUpdate = true;
        },
        (k) => k,
      );
      tropfen.visible = false;
      await w.lauf(0.8, zieh(false));
      wolken.forEach((g) => (g.userData.zieht = false));
    },
    weg() {
      tropfen.visible = false;
      wolken.forEach((g) => {
        g.userData.zieht = false;
        g.position.set(...g.userData.heim);
        g.userData.stoff.color.copy(HELL);
      });
    },
  };
}
