// Die Halle: gelbe Tapete mit Blättern, Bogenfenster, Sockel aus Holz, Fliesenboden, Schiene für den Behälter. Lebt nur am Rand.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { ABSTAND } from "./mass.js";

function malTapete(c, b, h) {
  c.fillStyle = "#dfae4e";
  c.fillRect(0, 0, b, h);
  const blatt = (x, y, w, g, farbe) => {
    c.save();
    c.translate(x, y);
    c.rotate(w);
    c.fillStyle = farbe;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(g * 0.34, -g * 0.5, 0, -g);
    c.quadraticCurveTo(-g * 0.34, -g * 0.5, 0, 0);
    c.fill();
    c.restore();
  };
  for (const [x0, y0] of [
    [0, 0],
    [b / 2, h / 2],
    [b, 0],
    [0, h],
    [b, h],
  ]) {
    // Fächer aus Blättern, versetzt wiederholt
    for (let i = -3; i <= 3; i++) blatt(x0, y0 + h * 0.2, i * 0.42, h * (0.4 - Math.abs(i) * 0.035), i % 2 ? "#d29f3f" : "#e8bd66");
    c.fillStyle = "#c8943a";
    c.beginPath();
    c.arc(x0, y0 + h * 0.2, h * 0.025, 0, 7);
    c.fill();
  }
}
function malFliesen(c, b) {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = (i + j) % 2 ? "#efe2c6" : "#3c7a80";
      c.fillRect((i * b) / 4, (j * b) / 4, b / 4, b / 4);
    }
}
function malHimmel(c, b, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#8fc6cf");
  g.addColorStop(0.7, "#d9ecdf");
  g.addColorStop(1, "#f4ead0");
  c.fillStyle = g;
  c.fillRect(0, 0, b, h);
  for (const [f, y, n] of [
    ["#a9cdb4", 0.72, 9],
    ["#7fb08f", 0.82, 11],
  ]) {
    c.fillStyle = f;
    for (let i = 0; i <= n; i++) {
      c.beginPath();
      c.arc((i / n) * b, h * (y + 0.12), b * wuerfel(0.13, 0.08), 0, 7);
      c.fill();
    }
  }
}
const wiederholt = (t, x, y) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
};

export function baueHalle(w, zahl) {
  const g = new THREE.Group(),
    breit = ABSTAND * (zahl + 3),
    mitte = (ABSTAND * (zahl - 1)) / 2;
  const flaeche = (b, h, t, rau = 0.95) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({ map: t, roughness: rau }));
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  flaeche(breit, 26, wiederholt(leinwand(512, 512, malTapete), breit / 2.6, 10)).position.set(mitte, 11, -3.4);
  const boden = flaeche(breit, 18, wiederholt(leinwand(256, 256, malFliesen), breit / 4.4, 18 / 4.4), 0.55);
  boden.rotation.x = -Math.PI / 2;
  boden.position.set(mitte, -1.1, 4);
  const b = new Bau(),
    DUNKEL = 0x235058,
    HOLZ = 0x2f6871,
    GOLD = 0xd0a045,
    C = 0xf3e6c9;
  // Wandsockel mit Füllungen
  b.kasten(breit, 3.1, 0.2, HOLZ, { p: [mitte, 0.75, -3.3] });
  b.kasten(breit, 0.16, 0.4, C, { p: [mitte, 2.36, -3.22] });
  b.kasten(breit, 0.3, 0.32, DUNKEL, { p: [mitte, -0.6, -3.18] });
  for (let x = mitte - breit / 2 + 1; x < mitte + breit / 2; x += 1.86) b.kasten(1.5, 1.9, 0.06, DUNKEL, { p: [x, 0.95, -3.18] });
  // Bank, auf der die Vögel stehen
  b.kasten(breit, 0.12, 1.9, C, { p: [mitte, -0.06, 0.3] });
  b.kasten(breit, 1, 1.7, HOLZ, { p: [mitte, -0.62, 0.3] });
  b.kasten(breit, 0.07, 0.06, GOLD, { p: [mitte, 0.03, 1.24] });
  g.add(b.netz());
  // Fenster zwischen den Brettern
  const himmel = leinwand(256, 512, malHimmel);
  for (let i = -1; i <= zahl; i++) {
    const x = (i + 0.5) * ABSTAND,
      f = new Bau(),
      form = new THREE.Shape();
    form.moveTo(-1.05, 3.1);
    form.lineTo(1.05, 3.1);
    form.lineTo(1.05, 7);
    form.absarc(0, 7, 1.05, 0, Math.PI, false);
    form.lineTo(-1.05, 3.1);
    const geo = new THREE.ShapeGeometry(form, 24),
      uv = geo.attributes.uv,
      p = geo.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / 2.1 + 0.5, (p.getY(k) - 3.1) / 4.95);
    const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: himmel }));
    s.position.set(x, 0, -3.34);
    g.add(s);
    for (const a of [-1.12, 1.12]) f.kasten(0.17, 3.9, 0.24, C, { p: [a, 5.05, -3.28] });
    f.kasten(2.7, 0.18, 0.5, C, { p: [0, 3.04, -3.16] });
    f.dazu(new THREE.TorusGeometry(1.12, 0.09, 10, 34, Math.PI), C, { p: [0, 7, -3.28] });
    f.kasten(0.07, 4.9, 0.1, C, { p: [0, 5.5, -3.28] });
    for (const y of [4.4, 5.7, 7]) f.kasten(2.1, 0.07, 0.1, C, { p: [0, y, -3.28] });
    // Topfpflanze auf der Bank
    f.rolle(0.42, 0.3, 0.62, 0xb8553a, { p: [0, 0.31, 0.1], n: 24 });
    f.ring(0.42, 0.06, 0xc9674a, { p: [0, 0.6, 0.1], r: [Math.PI / 2, 0, 0], n: 28 });
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * 6.283 + i,
        n = 0.35 + (k % 3) * 0.24,
        l = 1.25 + (k % 4) * 0.22;
      f.dazu(new THREE.SphereGeometry(0.2, 12, 10), k % 2 ? 0x3f7d5c : 0x55946c, {
        p: [Math.cos(a) * n * 0.9, 0.62 + l * 0.52, 0.1 + Math.sin(a) * n * 0.7],
        s: [0.62, l * 2.1, 0.22],
        r: [Math.sin(a) * n * 0.7, 0, -Math.cos(a) * n * 0.7],
      });
    }
    const n = f.netz();
    n.position.x = x;
    g.add(n);
  }
  w.szene.add(g);
  // Schiene unter der Decke, Höhe hängt vom Netz ab
  const s = new Bau();
  s.kasten(breit, 0.1, 0.16, 0x4a4038, { p: [mitte, -0.05, 0.36] });
  s.kasten(breit, 0.2, 0.05, 0x6a5a48, { p: [mitte, -0.18, 0.36] });
  for (let i = -1; i <= zahl; i++) s.stange([(i + 0.5) * ABSTAND, 0, 0.36], [(i + 0.5) * ABSTAND, 9, 0.36], 0.06, 0x6a5a48);
  const schiene = s.netz();
  w.szene.add(schiene);
  return { g, schiene };
}
