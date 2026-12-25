// Die Kulisse: Rasen mit Meterstreifen, Plattenweg, Hecken, Bäume, Laube, Teich. Alles für den Blick von oben.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { FELD } from "./regeln.js";

const B = FELD.b, H = FELD.h;
/** Rasen: ein Streifen je Meter, dazu Halme */
function rasen(b, h, hell, dunkel, streifen, dichte) {
  const px = 110;
  return leinwand(Math.round(b * px), Math.round(h * px), (g, W, T) => {
    g.fillStyle = hell;
    g.fillRect(0, 0, W, T);
    if (streifen) {
      g.fillStyle = dunkel;
      for (let i = 0; i < b; i += 2) g.fillRect(i * px, 0, px, T);
    }
    for (let i = 0; i < W * T * dichte; i++) {
      const x = wuerfel(W), y = wuerfel(T), l = wuerfel(13, 5);
      g.strokeStyle = wuerfel() < 0.5 ? "rgba(255,255,190,0.10)" : "rgba(20,70,20,0.11)";
      g.lineWidth = wuerfel(2.4, 1);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + wuerfel(5, -5), y - l);
      g.stroke();
    }
  });
}
function baum(b, x, z, r, farbe, hoch = 1.6) {
  b.rolle(0.12, 0.18, hoch, 0x7a5636, { p: [x, hoch / 2, z] });
  for (let i = 0; i < 15; i++) {
    const w = i * 2.4, q = r * 0.62 * Math.sqrt(i / 15);
    b.brocken(r * wuerfel(0.52, 0.4), farbe, { p: [x + Math.cos(w) * q, hoch + (r - q) * 0.7, z + Math.sin(w) * q], fein: 2, beule: 0.22,
      oben: new THREE.Color(farbe).lerp(new THREE.Color(0xf3f0a0), 0.32).getHex(), rausch: 0.16 });
  }
}

export function baueGarten() {
  const g = new THREE.Group();
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(B, H),
    new THREE.MeshStandardMaterial({ map: rasen(B, H, "#7fbf45", "#6fb23b", true, 0.0085), roughness: 0.95 }));
  boden.rotation.x = -Math.PI / 2;
  boden.position.y = 0.006;
  const wiese = rasen(8, 8, "#5f9a3a", "", false, 0.012);
  wiese.wrapS = wiese.wrapT = THREE.RepeatWrapping;
  wiese.repeat.set(7, 7);
  const rundum = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), new THREE.MeshStandardMaterial({ map: wiese, roughness: 1 }));
  rundum.rotation.x = -Math.PI / 2;
  rundum.position.y = -0.03;
  for (const m of [boden, rundum]) (m.receiveShadow = true), g.add(m);

  const b = new Bau(), x0 = B / 2 + 0.34, z0 = H / 2 + 0.34;
  // Plattenweg ringsum
  const platte = (x, z, br, t) => b.kasten(br - 0.05, 0.07, t - 0.05, [0xe6d9bd, 0xdccdad, 0xd6c6a6, 0xe9dfc8][Math.floor(wuerfel(4))],
    { p: [x, -0.028, z], r: [0, wuerfel(0.03, -0.03), 0], rausch: 0.05 });
  for (const s of [-1, 1]) {
    for (let x = -x0; x < x0 + 0.1; ) { const l = wuerfel(0.85, 0.55); platte(x + l / 2 - 0.3, s * z0, l, 0.56); x += l; }
    for (let z = -z0 + 0.6; z < z0 - 0.3; ) { const l = Math.min(wuerfel(0.85, 0.55), z0 - 0.28 - z); if (l < 0.2) break;
      platte(s * x0, z + l / 2 - 0.3, 0.56, l); z += l; }
  }
  // Hecken
  const hecke = (x1, z1, x2, z2, luecke = 0) => {
    const l = Math.hypot(x2 - x1, z2 - z1), n = Math.round(l / 0.34);
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = x1 + (x2 - x1) * k, z = z1 + (z2 - z1) * k;
      if (Math.abs(k - 0.5) * l < luecke) continue;
      b.brocken(wuerfel(0.42, 0.34), 0x3f7d3a, { p: [x + wuerfel(0.08, -0.08), 0.34, z + wuerfel(0.08, -0.08)], fein: 2, beule: 0.24,
        oben: 0x86b955, rausch: 0.14 });
    }
  };
  hecke(-B / 2 - 1.3, -H / 2 - 1.3, B / 2 + 1.3, -H / 2 - 1.3, 0.9);
  hecke(-B / 2 - 1.3, H / 2 + 1.3, B / 2 + 1.3, H / 2 + 1.3, 0.9);
  hecke(-B / 2 - 1.35, -H / 2 - 1.3, -B / 2 - 1.35, H / 2 + 1.3, 0.8);
  hecke(B / 2 + 1.35, -H / 2 - 1.3, B / 2 + 1.35, H / 2 + 1.3, 0.8);
  // Bäume am Rand
  for (const [x, z, r, f] of [[-7.7, -4.9, 1.5, 0x5b9a3e], [7.9, -4.3, 1.7, 0x4b8d45], [-8.2, 3.6, 1.6, 0x79a93c], [8.3, 4.9, 1.4, 0x5f9f3f],
    [-3.4, -7.6, 1.5, 0x4b8d45], [3.6, 7.7, 1.6, 0x6aa53c],
    [-11.4, -1, 1.8, 0x4b8d45], [11.8, 0.6, 1.8, 0x74a63e], [-5.4, 8.2, 1.4, 0x5b9a3e], [6, -8.4, 1.5, 0x79a93c], [-11.8, 6.2, 1.7, 0x5f9f3f],
      [12, -6.6, 1.8, 0x5b9a3e], [0.4, -10, 1.7, 0x5f9f3f], [-0.6, 10.4, 1.6, 0x4b8d45]]) baum(b, x, z, r, f);
  // Laube mit Ziegeldach
  const L = [7.9, 0.4];
  b.kasten(2.3, 1, 2.9, 0xe9d6ad, { p: [L[0], 0.5, L[1]] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 11; j++) {
      const q = 0.12 + i * 0.23;
      b.kasten(0.27, 0.045, 0.29, [0xc65f3f, 0xb95336, 0xd06d49][(i * 3 + j * 5) % 3],
        { p: [L[0] + s * q, 1.62 - q * 0.42, L[1] - 1.5 + j * 0.3], r: [0, 0, -s * 0.4], rausch: 0.06 });
    }
  }
  b.stange([L[0], 1.66, L[1] - 1.66], [L[0], 1.66, L[1] + 1.66], 0.07, 0x9f4229);
  // Teich mit Seerosen
  const T = [-7.7, 0];
  b.rolle(1.2, 1.2, 0.04, 0x4c9cb4, { p: [T[0], 0, T[1]], n: 40, s: [1, 1, 1.25] });
  for (let i = 0; i < 26; i++) { const w = (i / 26) * 6.283;
    b.brocken(wuerfel(0.24, 0.16), 0xc9c0ae, { p: [T[0] + Math.cos(w) * 1.25, 0.05, T[1] + Math.sin(w) * 1.55], fein: 1, s: [1, 0.6, 1] }); }
  for (const [x, z] of [[-0.4, 0.5], [0.45, -0.3], [-0.1, -0.8], [0.3, 0.9]]) {
    b.rolle(0.24, 0.24, 0.02, 0x5d9f45, { p: [T[0] + x, 0.04, T[1] + z], n: 18 });
    for (let i = 0; i < 6; i++) b.kugel(0.07, 0xf7b9cf,
      { p: [T[0] + x + Math.cos(i * 1.05) * 0.06, 0.08, T[1] + z + Math.sin(i * 1.05) * 0.06], s: [1, 0.6, 1], n: 8, m: 6 });
  }
  // Gemüsebeete oben und unten für den hohen Bildschirm
  for (const [bx, bz] of [[-0.2, -7.3], [-1.2, 7.3]]) {
    b.kasten(3.4, 0.16, 1.5, 0xa9773f, { p: [bx, 0.05, bz] });
    b.kasten(3.2, 0.18, 1.3, 0x6b472e, { p: [bx, 0.06, bz] });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const x = bx - 1.3 + i * 0.52, z = bz - 0.32 + j * 0.64;
      for (let k = 0; k < 7; k++) b.kugel(0.13, i % 2 ? 0x8fc255 : 0x7f9f8c,
        { p: [x + Math.cos(k * 0.9) * 0.12 * (k > 0), 0.19 + 0.04 * (k === 0), z + Math.sin(k * 0.9) * 0.12 * (k > 0)], s: [1, 0.5, 1], n: 8, m: 6 });
    }
  }
  // Tisch mit Sonnenschirm
  const S = [-5.9, -7.1];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832, c = ((i + 1) / 12) * 6.2832, p = (w) => [S[0] + Math.cos(w) * 1.15, 1.3, S[1] + Math.sin(w) * 1.15];
    b.dreiecke([[[S[0], 1.75, S[1]], p(c), p(a)]], i % 2 ? 0xfff3dc : 0xe58a5b);
  }
  g.add(b.netz());
  return g;
}

/** Ziegelmauern: [x1, y1, x2, y2] */
export function baueMauern(liste) {
  const b = new Bau();
  for (const [x1, y1, x2, y2] of liste) {
    const l = Math.hypot(x2 - x1, y2 - y1), quer = Math.abs(x2 - x1) > 0.01, mx = (x1 + x2) / 2, mz = -(y1 + y2) / 2;
    const setze = (br, h, t, f, laengs, hoch, tief = 0) => b.kasten(quer ? br : t, h, quer ? t : br, f,
      { p: [mx + (quer ? laengs : tief), hoch, mz + (quer ? tief : laengs)], rausch: 0.08 });
    setze(l, 0.62, 0.2, 0xd8c9ae, 0, 0.31);
    const n = Math.round(l / 0.25);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) setze(l / n - 0.025, 0.09, 0.125,
      [0xb9573b, 0xa84a32, 0xc4674a][(i * 2 + (s > 0 ? 1 : 0)) % 3], -l / 2 + (i + 0.5) * (l / n), 0.66, s * 0.067);
    for (const e of [-1, 1]) setze(0.3, 0.76, 0.34, 0xc9b896, (e * l) / 2, 0.38);
  }
  return b.netz();
}
