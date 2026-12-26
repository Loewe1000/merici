// Teile der Baustelle: Stockwerke, Krümel, Schacht, Erde, Hebebühne, Kulisse. Kennt keine Regeln.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

export const FH = 0.25; // Höhe eines Stockwerks
export const BREIT = 1.1;
export const FARBEN = [
  { wand: 0x2f8f97, wand2: 0x257680, band: 0xf2efe4, dach: 0x1c5f68, fahne: 0x17717a, matt: 0x7fb7b8 },
  { wand: 0xbf4e30, wand2: 0xa43f26, band: 0xf3dfc2, dach: 0x7d2c1c, fahne: 0xb3421f, matt: 0xd99a80 },
];
const FENSTER = 0xffd98a,
  FENSTER_AUS = 0x34435c;

/** Ein Stockwerk, Unterkante y = 0, Vorderseite bei z = 0, nach hinten 1 tief */
export function stockwerk(wer) {
  const b = new Bau(),
    f = FARBEN[wer],
    T = 1;
  b.kasten(BREIT, FH, T, f.wand, { p: [0, FH / 2, -T / 2 - 0.02] });
  b.kasten(BREIT + 0.05, 0.045, T + 0.02, f.band, { p: [0, 0.0225, -T / 2 - 0.01] });
  if (wer === 0) {
    // Glashaus: breite Fensterbänder
    for (let i = 0; i < 4; i++) b.kasten(0.22, 0.125, 0.03, i === 1 ? FENSTER_AUS : FENSTER, { p: [-0.375 + i * 0.25, 0.145, -0.015] });
    b.kasten(0.03, 0.125, 0.7, FENSTER, { p: [BREIT / 2, 0.145, -T / 2] });
  } else {
    // Backstein: schmale Fenster mit hellem Rahmen
    for (let i = 0; i < 3; i++) {
      b.kasten(0.2, 0.17, 0.02, f.band, { p: [-0.35 + i * 0.35, 0.145, -0.012] });
      b.kasten(0.145, 0.13, 0.03, i === 2 ? FENSTER_AUS : FENSTER, { p: [-0.35 + i * 0.35, 0.145, -0.008] });
    }
    for (const x of [-BREIT / 2 + 0.03, BREIT / 2 - 0.03]) b.kasten(0.08, FH, 0.04, f.wand2, { p: [x, FH / 2, -0.012] });
  }
  return b.netz();
}
/** Dachkante, Oberkante y = 0 */
export function dach(wer) {
  const b = new Bau(),
    f = FARBEN[wer];
  b.kasten(BREIT + 0.1, 0.06, 1.06, f.dach, { p: [0, -0.03, -0.5] });
  return b.netz();
}
export function fahne(wer) {
  const g = new THREE.Group(),
    b = new Bau();
  b.rolle(0.018, 0.022, 0.62, 0xeee6da, { p: [0, 0.31, 0], n: 10 }).kugel(0.035, 0xf4b92f, { p: [0, 0.63, 0], n: 12 });
  const tuch = new Bau().dreiecke([[[0, 0.6, 0], [0, 0.32, 0], [0.42, 0.46, 0.03]]], FARBEN[wer].fahne).netz({ beidseitig: true });
  g.add(b.netz(), tuch);
  g.userData.tuch = tuch;
  return g;
}
/** Steinchen, 1 hoch, steht auf y = 0 */
export function kruemel(wer) {
  const b = new Bau();
  b.brocken(0.5, wer ? 0xc9583a : 0x3f9aa1, { p: [0, 0.46, 0], s: [1.25, 1, 1.1], fein: 1, beule: 0.35 });
  const n = b.netz();
  n.geometry.computeBoundingBox();
  const q = n.geometry.boundingBox;
  n.geometry.translate(0, -q.min.y, 0);
  n.geometry.scale(1, 1 / (q.max.y - q.min.y), 1);
  return n;
}
/** Bauplatz auf dem Boden: Rahmen in der Farbe des Teams, zwei Leitkegel */
export function bauplatz(wer) {
  const b = new Bau(),
    f = FARBEN[wer];
  b.kasten(BREIT + 0.2, 0.024, 1.16, f.matt, { p: [0, 0.012, -0.66] }).kasten(BREIT + 0.04, 0.026, 1.0, 0xd8c3ab, { p: [0, 0.016, -0.66] });
  return b.netz({ schatten: false });
}

// ---------- Erde ----------
export const ERDE = { x: 17, tief: 9 };
const SCHICHTEN = ["#8a5a45", "#7a4b44", "#6b4048", "#5b374a", "#4c3049", "#3f2a44"];
export function erdTextur() {
  return leinwand(2048, 1088, (g, b, h) => {
    let s = 5;
    const z = () => (s = (s * 16807) % 2147483647) / 2147483647,
      welle = (i, x) => (h / 7.2) * i + Math.sin(x / 190 + i * 2.1) * 12 + Math.sin(x / 77 + i) * 5;
    g.fillStyle = SCHICHTEN[0];
    g.fillRect(0, 0, b, h);
    for (let i = 1; i < 6; i++) {
      g.fillStyle = SCHICHTEN[i];
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= b; x += 16) g.lineTo(x, welle(i, x) - h * 0.03);
      g.lineTo(b, h);
      g.fill();
    }
    for (let i = 0; i < 420; i++) {
      const x = z() * b,
        y = 20 + z() * h,
        r = 2 + z() * z() * 13;
      g.fillStyle = z() < 0.5 ? "#ffffff14" : "#1a0f1f26";
      g.beginPath();
      g.ellipse(x, y, r * 1.4, r, z() * 3, 0, 7);
      g.fill();
    }
    g.fillStyle = "#b98a68"; // Kante oben
    g.beginPath();
    g.moveTo(0, 0);
    for (let x = 0; x <= b; x += 12) g.lineTo(x, 9 + Math.sin(x / 31) * 3 + Math.sin(x / 13) * 2);
    g.lineTo(b, 0);
    g.fill();
  });
}
/** Stück der Erdwand von x0 bis x1, Bild richtet sich nach dem Ort */
export function erdStueck(x0, x1, material) {
  const g = new THREE.PlaneGeometry(x1 - x0, ERDE.tief);
  g.translate((x0 + x1) / 2, -ERDE.tief / 2, 0);
  const p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + ERDE.x) / (2 * ERDE.x), 1 + p.getY(i) / ERDE.tief);
  const n = new THREE.Mesh(g, material);
  n.receiveShadow = true;
  return n;
}
/** Innenraum eines Schachts hinter der Erdwand, volle Tiefe */
export function schachtRaum(breit) {
  const b = new Bau(),
    T = ERDE.tief,
    H = 0.9;
  b.kasten(breit, T, 0.04, 0x33202f, { p: [0, -T / 2, -H], oben: 0x4b2f3a });
  for (const s of [-1, 1]) b.kasten(0.06, T, H, 0x3d2735, { p: [s * (breit / 2 - 0.03), -T / 2, -H / 2], oben: 0x5a3a40 });
  for (let y = 0.05; y < T; y += 0.62) {
    b.kasten(breit - 0.1, 0.09, 0.1, 0xa87447, { p: [0, -y, -0.1] });
    for (const s of [-1, 1]) b.kasten(0.09, 0.62, 0.1, 0x8f5f3a, { p: [s * (breit / 2 - 0.1), -y - 0.31, -0.11] });
  }
  for (const s of [-1, 1]) b.kasten(0.035, T, 0.035, 0xe0b778, { p: [s * 0.13, -T / 2, -0.55] });
  for (let y = 0.08; y < T; y += 0.17) b.kasten(0.26, 0.028, 0.03, 0xe0b778, { p: [0, -y, -0.55] });
  return b.netz({ schatten: false });
}
/** Sohle mit Lampe, Oberkante y = 0 */
export function schachtSohle(breit) {
  const g = new THREE.Group(),
    b = new Bau();
  b.kasten(breit - 0.02, 0.1, 0.9, 0x2a1a28, { p: [0, -0.05, -0.47] });
  b.brocken(0.09, 0x7a4b44, { p: [-0.28, 0.03, -0.2] }).brocken(0.06, 0x8a5a45, { p: [0.3, 0.02, -0.16] });
  b.kasten(0.05, 0.16, 0.05, 0x5a4a40, { p: [0.17, 0.08, -0.22] });
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffdf8f }));
  lampe.position.set(0.17, 0.2, -0.22);
  g.add(b.netz({ schatten: false }), lampe);
  return g;
}

// ---------- Hebebühne ----------
/** Scherenhebebühne, Standfläche in Höhe h */
export function hebebuehne(h) {
  const b = new Bau(),
    GELB = 0xe9a92c,
    GRAU = 0x5c5566,
    W = 1.15,
    stufen = Math.max(1, Math.round(h / 0.62)),
    je = Math.max(0.12, h - 0.42) / stufen;
  b.kasten(W + 0.15, 0.16, 0.8, GRAU, { p: [0, 0.2, 0] });
  for (const x of [-0.45, 0.45]) for (const z of [-0.34, 0.34]) b.rolle(0.13, 0.13, 0.1, 0x2c2733, {
    p: [x, 0.13, z], r: [Math.PI / 2, 0, 0], n: 20 });
  for (let i = 0; i < stufen; i++) {
    const y = 0.28 + i * je;
    for (const z of [-0.26, 0.26]) {
      b.stange([-W / 2 + 0.06, y, z], [W / 2 - 0.06, y + je, z], 0.035, GELB);
      b.stange([W / 2 - 0.06, y, z + 0.05], [-W / 2 + 0.06, y + je, z + 0.05], 0.035, 0xc98a1d);
    }
  }
  b.kasten(W + 0.2, 0.12, 0.95, GELB, { p: [0, h - 0.06, 0] });
  for (const x of [-W / 2 - 0.05, W / 2 + 0.05]) for (const z of [-0.42, 0.42]) b.rolle(0.022, 0.022, 0.62, GRAU, { p: [x, h + 0.3, z], n: 8 });
  for (const y of [0.32, 0.6]) {
    b.kasten(W + 0.14, 0.035, 0.035, GRAU, { p: [0, h + y, -0.42] });
    for (const x of [-W / 2 - 0.05, W / 2 + 0.05]) b.kasten(0.035, 0.035, 0.84, GRAU, { p: [x, h + y, 0] });
  }
  return b.netz();
}

// ---------- Messlatte ----------
/** Latte neben den Türmen; marken: Höhen der Zehnerstufen */
export function messlatte(von, bis, marken) {
  const b = new Bau();
  b.kasten(0.13, bis - von, 0.08, 0xf7f1e6, { p: [0, (von + bis) / 2, 0] });
  for (const y of marken) b.kasten(0.26, 0.035, 0.1, 0x4b3b6b, { p: [0, y, 0] });
  return b.netz();
}

// ---------- Kulisse ----------
export function himmel() {
  return leinwand(32, 1024, (g, b, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    for (const [k, f] of [[0, "#5f6ea8"], [0.16, "#8486b6"], [0.32, "#bb97b6"], [0.46, "#eab09f"], [0.58, "#fbd3a2"],
      [1, "#fbd3a2"]]) v.addColorStop(k, f);
    g.fillStyle = v;
    g.fillRect(0, 0, b, h);
  });
}
const flach = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
/** Stadt als Schattenriss: zwei Reihen Häuser und Kräne */
export function stadt() {
  const g = new THREE.Group();
  let s = 77;
  const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [tief, farbe, licht, hoch, breit] of [[-46, 0xd6a3a9, null, 7.6, 2.6], [-36, 0xb387a3, 0xffe3ad, 4.6, 2.1]]) {
    const b = new Bau();
    for (let x = -60; x < 60; ) {
      const w = breit * (0.6 + z() * 0.8),
        h = hoch * (0.35 + z() * z() * 0.75),
        form = z();
      b.kasten(w, h + 6, 0.5, farbe, { p: [x + w / 2, h / 2 - 3, tief] });
      if (form < 0.3) b.kasten(w * 0.55, 0.7, 0.5, farbe, { p: [x + w * 0.45, h + 0.3, tief] });
      else if (form < 0.5) b.dreiecke([[[x, h, tief + 0.25], [x + w, h, tief + 0.25], [x + w / 2, h + w * 0.42, tief + 0.25]]], farbe);
      else if (form < 0.62) b.kasten(0.09, 1.5, 0.1, farbe, { p: [x + w * 0.7, h + 0.7, tief] });
      if (licht) for (let i = 0; i < 4; i++) if (z() < 0.5) b.kasten(0.2, 0.28, 0.1, licht, { p: [x + w * (0.25 + (i % 2) * 0.45),
        h * (0.35 + (i >> 1) * 0.3), tief + 0.3] });
      x += w + z() * 1.1;
    }
    for (const [x, h, a] of tief < -40 ? [[-9.5, 10.6, 1], [15.5, 9.2, -1]] : [[-26, 8.5, 1], [27, 9.5, -1]]) {
      b.kasten(0.26, h, 0.3, farbe, { p: [x, h / 2, tief] }).kasten(8, 0.22, 0.3, farbe, { p: [x + a * 2.1, h, tief] });
      b.kasten(0.2, 1.4, 0.3, farbe, { p: [x, h + 0.7, tief] }).stange([x, h + 1.35, tief], [x + a * 5.4, h + 0.1, tief], 0.045, farbe)
        .stange([x, h + 1.35, tief], [x - a * 1.6, h + 0.1, tief], 0.045, farbe);
      b.kasten(0.8, 0.7, 0.3, farbe, { p: [x - a * 1.4, h - 0.4, tief] }).stange([x + a * 4, h, tief], [x + a * 4, h - 2.4, tief], 0.035, farbe)
        .kasten(0.7, 0.35, 0.2, farbe, { p: [x + a * 4, h - 2.5, tief] });
    }
    const n = b.netz({ schatten: false, empfang: false });
    n.material = flach;
    g.add(n);
  }
  // Wolken
  const c = new Bau();
  for (const [x, y, k] of [[-15, 9.6, 1], [-3, 12.4, 0.8], [8.5, 10.6, 1.15], [21, 12.6, 0.9], [-27, 12, 1.1], [2, 18, 1.2], [-9, 23, 1.3],
    [7, 27, 1.1]])
    for (const [dx, dy, a, h] of [[0, 0, 2.6, 0.42], [-1.2, 0.3, 1.2, 0.5], [0.7, 0.42, 1.5, 0.62], [2, 0.12, 1, 0.34]])
      c.dazu(new THREE.CircleGeometry(1, 36), 0xf6d3c4, { p: [x + dx * k, y + dy * k, -48 + dx * 0.01], s: [a * k, h * k, 1] });
  const wolken = c.netz({ schatten: false, empfang: false });
  wolken.material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, fog: false });
  g.add(wolken);
  return g;
}
/** Bauzaun, Bauwagen, Haufen: hinter den Türmen */
export function hinterhof() {
  const b = new Bau();
  for (let x = -16; x < 17; x += 2.2) {
    b.kasten(2.12, 0.05, 0.04, 0xb7a9b3, { p: [x + 1.1, 1.02, -7] }).kasten(2.12, 0.05, 0.04, 0xb7a9b3, { p: [x + 1.1, 0.14, -7] });
    for (let i = 0; i <= 8; i++) b.kasten(0.02, 0.9, 0.02, 0xb7a9b3, { p: [x + 0.1 + i * 0.25, 0.58, -7] });
    b.kasten(0.35, 0.12, 0.5, 0x8d8290, { p: [x, 0.06, -7] });
  }
  // Bauwagen
  b.kasten(2.9, 1.25, 1.3, 0x5a7f9a, { p: [-11.4, 1.05, -5.4] }).kasten(3.1, 0.12, 1.5, 0xe9ddd0, { p: [-11.4, 1.73, -5.4] });
  b.kasten(0.6, 0.45, 0.05, 0xffd98a, { p: [-12, 1.2, -4.73] }).kasten(0.55, 1.0, 0.05, 0x3f5d74, { p: [-10.7, 0.95, -4.73] });
  for (const x of [-12.3, -10.5]) b.rolle(0.3, 0.3, 0.18, 0x3a323f, { p: [x, 0.3, -4.75], r: [Math.PI / 2, 0, 0], n: 22 });
  // Sandhaufen, Ziegel, Rohre
  b.dazu(new THREE.ConeGeometry(1.25, 0.85, 26, 3), 0xd9ad7c, { p: [8.9, 0.42, -4.6], rausch: 0.06 });
  b.dazu(new THREE.ConeGeometry(0.8, 0.5, 24, 3), 0xcf9f70, { p: [10, 0.25, -4.0], rausch: 0.06 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) b.rolle(0.2, 0.2, 1.5, 0x9aa3b0, {
    p: [11.3 + j * 0.42 + i * 0.21, 0.2 + i * 0.36, -5.6], r: [Math.PI / 2, 0, 0], n: 18 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.kasten(0.36, 0.13, 0.5, (i + j) % 2 ? 0xbd6a4b : 0xa9583c, {
    p: [-15.4 + i * 0.38, 0.07 + j * 0.14, -4.6] });
  return b.netz();
}
export { stoff };
