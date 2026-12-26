// Zollhalle am Kai: Schiffsrumpf links, Backsteinwand mit Fenstern, nasse Dielen, rechts geht es hinaus auf den Kai.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

const dielen = () =>
  leinwand(1024, 512, (g, b, h) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const y = (i * h) / n;
      let x = -((i * 337) % 500);
      while (x < b) {
        const l = 380 + ((i * 131 + x * 7) % 200),
          t = ((i * 53 + Math.round(x)) % 7) - 3;
        g.fillStyle = `hsl(${28 + t}, 24%, ${55 + t * 1.3}%)`;
        g.fillRect(x, y, l, h / n);
        g.strokeStyle = "#5e4a3a55";
        g.lineWidth = 1.5;
        for (let k = 1; k < 4; k++) {
          g.beginPath();
          g.moveTo(x, y + (k * h) / n / 4);
          g.bezierCurveTo(x + l / 3, y + (k * h) / n / 4 - 6, x + (2 * l) / 3, y + (k * h) / n / 4 + 6, x + l, y + (k * h) / n / 4);
          g.stroke();
        }
        g.fillStyle = "#4a392c";
        g.fillRect(x + l - 2, y, 3, h / n);
        x += l;
      }
      g.fillStyle = "#4a392c";
      g.fillRect(0, y, b, 3);
    }
  });
const ziegel = () =>
  leinwand(512, 256, (g, b, h) => {
    g.fillStyle = "#cfd8d3";
    g.fillRect(0, 0, b, h);
    for (let r = 0; r < 8; r++)
      for (let i = -1; i < 9; i++) {
        const t = ((r * 7 + i * 13) % 5) - 2;
        g.fillStyle = `hsl(${168 + t * 2}, 16%, ${79 + t}%)`;
        g.fillRect(i * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
      }
  });
const himmel = () =>
  leinwand(64, 512, (g, b, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "#8fc7dd");
    v.addColorStop(0.55, "#f6dfb8");
    v.addColorStop(1, "#f9c98d");
    g.fillStyle = v;
    g.fillRect(0, 0, b, h);
  });

/** m: Maße der Halle { links, rechts (hier endet das Dach), hinten, vorn, ende } */
export function baueKulisse(m) {
  const g = new THREE.Group(),
    b = new Bau(),
    F = 30,
    boden = new THREE.Mesh(new THREE.PlaneGeometry(m.rechts - m.links + F, F * 2),
      new THREE.MeshStandardMaterial({ map: dielen(), roughness: 0.42, metalness: 0.05 }));
  boden.material.map.wrapS = boden.material.map.wrapT = THREE.RepeatWrapping;
  boden.material.map.repeat.set((m.rechts - m.links + F) / 9, (F * 2) / 4.5);
  boden.rotation.x = -Math.PI / 2;
  boden.position.set((m.rechts + m.links - F) / 2, 0, m.hinten + F);
  boden.receiveShadow = true;
  g.add(boden);
  // Kai: heller Stein, dahinter Wasser
  const kai = new Bau();
  kai.kasten(44, 1.2, F * 2, 0xd9cfbb, { p: [m.rechts + 22, -0.62, m.hinten + F] });
  for (let i = 0; i < 9; i++) kai.kasten(0.07, 0.012, F * 2, 0xbdb29c, { p: [m.rechts + 2.2 + i * 2.6, -0.016, m.hinten + F] });
  // gelbe Linie, wo die Halle endet
  for (let i = 0; i < 26; i++) kai.kasten(0.26, 0.016, 0.62, i % 2 ? 0xe9b949 : 0x3b4146, { p: [m.rechts, 0.009, m.hinten + 0.4 + i * 0.64] });
  g.add(kai.netz({ schatten: false }));
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshStandardMaterial({ color: 0x3f8c9c, roughness: 0.25,
    metalness: 0.1 }));
  wasser.rotation.x = -Math.PI / 2;
  wasser.position.set(20, -0.9, m.hinten - 20);
  g.add(wasser);
  const luft = new THREE.Mesh(new THREE.PlaneGeometry(160, 46), new THREE.MeshBasicMaterial({ map: himmel(), fog: false }));
  luft.position.set(10, 14, m.hinten - 38);
  g.add(luft);
  // Rückwand mit Bogenfenstern
  const lang = m.rechts - m.links + 6,
    wand = new THREE.Shape(),
    H = 5.6,
    n = Math.max(2, Math.round(lang / 5));
  wand.moveTo(0, 0);
  wand.lineTo(lang, 0);
  wand.lineTo(lang, H);
  wand.lineTo(0, H);
  const fenster = Array.from({ length: n }, (_, i) => ((i + 0.5) * lang) / n);
  for (const x of fenster) {
    const loch = new THREE.Path();
    loch.moveTo(x - 1.25, 1.7);
    loch.lineTo(x - 1.25, 3.4);
    loch.absarc(x, 3.4, 1.25, Math.PI, 0, true);
    loch.lineTo(x + 1.25, 1.7);
    wand.holes.push(loch);
  }
  const wg = new THREE.ExtrudeGeometry(wand, { depth: 0.35, bevelEnabled: false }),
    zt = ziegel();
  zt.wrapS = zt.wrapT = THREE.RepeatWrapping;
  zt.repeat.set(0.28, 0.42);
  const mauer = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: zt, roughness: 0.9 }));
  mauer.position.set(m.links - 6, 0, m.hinten - 0.35);
  mauer.receiveShadow = true;
  g.add(mauer);
  b.kasten(lang, 0.95, 0.08, 0x2f5d73, { p: [m.links - 6 + lang / 2, 0.475, m.hinten + 0.04] });
  b.kasten(lang, 0.09, 0.14, 0x24495b, { p: [m.links - 6 + lang / 2, 0.99, m.hinten + 0.07] });
  for (const x0 of fenster) {
    const x = m.links - 6 + x0;
    b.kasten(2.75, 0.12, 0.42, 0xf3ead8, { p: [x, 1.66, m.hinten + 0.05] });
    b.kasten(0.09, 2.95, 0.1, 0xf3ead8, { p: [x, 3.15, m.hinten - 0.18] });
    for (const y of [2.55, 3.4]) b.kasten(2.5, 0.08, 0.1, 0xf3ead8, { p: [x, y, m.hinten - 0.18] });
    b.dazu(new THREE.TorusGeometry(1.3, 0.09, 6, 24, Math.PI), 0xf3ead8, { p: [x, 3.4, m.hinten + 0.02] });
    for (const s of [-1, 1]) b.kasten(0.17, 1.76, 0.12, 0xf3ead8, { p: [x + 1.3 * s, 2.54, m.hinten + 0.02] });
  }
  // Masten und ein Leuchtturm draußen
  for (const [x, z, h] of [[m.links + 3, -7, 7], [m.links + 5.4, -9, 8.4], [m.rechts - 2, -8, 7.4]]) {
    b.stange([x, -1, m.hinten + z], [x, h, m.hinten + z], 0.13, 0x7a5638, { r2: 0.07 });
    b.stange([x - 1.5, h * 0.62, m.hinten + z], [x + 1.5, h * 0.66, m.hinten + z], 0.07, 0x7a5638);
    b.dreiecke([[[x + 0.15, h * 0.94, m.hinten + z], [x + 0.15, h * 0.2, m.hinten + z], [x + 2.5, h * 0.24, m.hinten + z]]], 0xf6ead2);
    b.kugel(1.5, 0x9c4a3c, { p: [x + 0.2, -0.8, m.hinten + z], s: [1.6, 0.6, 0.7] });
  }
  // Ruderboote am Kai, zu sehen durch die Fenster
  fenster.forEach((x0, i) => {
    const x = m.links - 6 + x0 + ((i * 7) % 5) * 0.3 - 0.6,
      z = m.hinten - 2.7 - (i % 2) * 0.9,
      f = [0xc8553d, 0xf2c14e, 0xf6ead2, 0x4b6ea3][i % 4];
    b.rolle(1.75, 1.75, 0.02, 0xcfe6e4, { p: [x, -0.88, z], s: [1, 1, 0.42], n: 28 });
    b.rolle(1.5, 1.2, 0.5, f, { p: [x, -0.66, z], s: [1, 1, 0.36], n: 28 });
    b.rolle(1.36, 1.36, 0.03, 0x7a5638, { p: [x, -0.4, z], s: [1, 1, 0.32], n: 28 });
    for (const q of [-0.5, 0.4]) b.kasten(0.24, 0.05, 0.84, 0xd9b27c, { p: [x + q, -0.35, z] });
  });
  // Pfosten, wo die Halle endet
  b.kasten(0.5, 5.6, 0.7, 0x2f5d73, { p: [m.rechts + 0.1, 2.8, m.hinten + 0.1] });
  // Kisten und Fässer an der Wand
  const kiste = (x, z, s, f) => {
    b.kasten(s, s, s, f, { p: [x, s / 2, z] });
    for (const y of [0.08, 0.92]) b.kasten(s * 1.05, s * 0.13, s * 1.05, 0x7d5a38, { p: [x, s * y, z] });
  };
  kiste(m.links + 0.4, m.hinten + 0.9, 1.05, 0xb98a55);
  kiste(m.rechts + 3.4, m.hinten + 1.4, 1.15, 0xc79a62);
  kiste(m.rechts + 4.9, m.hinten + 1.1, 0.9, 0xb98a55);
  for (const [x, z] of [[m.rechts + 3.2, m.vorn + 1.6], [m.rechts + 7.4, m.vorn + 0.6]]) {
    b.rolle(0.24, 0.3, 0.6, 0x3b4146, { p: [x, 0.3, z], n: 16 });
    b.kugel(0.3, 0x3b4146, { p: [x, 0.66, z], s: [1, 0.55, 1] });
  }
  g.add(b.netz());
  // Schiffsrumpf: gewölbte Bordwand mit Luke, aus ihr kommt das Band
  const s = new Bau(),
    x = m.links;
  const spant = (z) => -0.32 * (z / 9) ** 2;
  for (let i = 0; i < 24; i++) {
    const z = -12 + i,
      l = spant(z + 0.5);
    if (Math.abs(z + 0.5) < 1) {
      s.kasten(1, 3.2, 1.03, 0x24395c, { p: [x + l - 0.5, 3.6, z + 0.5] });
      continue;
    }
    s.kasten(1, 1.15, 1.03, 0xa93f33, { p: [x + l - 0.44, 0.35, z + 0.5] });
    s.kasten(1, 0.12, 1.03, 0xf3ead8, { p: [x + l - 0.43, 0.98, z + 0.5] });
    s.kasten(1, 4.2, 1.03, 0x24395c, { p: [x + l - 0.5, 3.12, z + 0.5] });
  }
  for (const z of [-4.6, -2.7, 2.7, 4.6]) {
    s.ring(0.34, 0.07, 0xf2c14e, { p: [x + spant(z) + 0.02, 2.6, z], r: [0, Math.PI / 2, 0], n: 24 });
    s.rolle(0.32, 0.32, 0.04, 0x9fd6de, { p: [x + spant(z) + 0.01, 2.6, z], r: [0, 0, Math.PI / 2], n: 24 });
  }
  for (const z of [-1.1, 1.1]) s.kasten(0.3, 2.3, 0.2, 0xf2c14e, { p: [x + 0.03, 1.15, z] });
  s.kasten(0.3, 0.2, 2.4, 0xf2c14e, { p: [x + 0.03, 2.2, 0] });
  s.kasten(0.1, 2.2, 2.1, 0x141b28, { p: [x - 0.9, 1.1, 0] });
  // Gummilappen in der Luke
  for (let i = 0; i < 7; i++) s.kasten(0.05, 1.12, 0.27, i % 2 ? 0x3b4146 : 0x4a5258, { p: [x - 0.03, 1.55, -0.87 + i * 0.29] });
  g.add(s.netz());
  return g;
}
