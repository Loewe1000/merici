// Förderbänder: Wege als Punktlisten, daraus Band, Schienen und Beine.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

export const HOCH = 0.5, // Oberkante des Bands
  BREIT = 1.3;

/** Weg aus Stücken, Ecken gerundet: { punkt(s) → [x, z, dx, dz], lang, beiX(x) → s } */
export function weg(ecken, rund = 0.9) {
  const p = [ecken[0]];
  for (let i = 1; i < ecken.length - 1; i++) {
    const [a, b, c] = [ecken[i - 1], ecken[i], ecken[i + 1]],
      la = Math.hypot(b[0] - a[0], b[1] - a[1]),
      lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
      r = Math.min(rund, la * 0.48, lc * 0.48),
      von = [b[0] + ((a[0] - b[0]) * r) / la, b[1] + ((a[1] - b[1]) * r) / la],
      bis = [b[0] + ((c[0] - b[0]) * r) / lc, b[1] + ((c[1] - b[1]) * r) / lc];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8,
        u = 1 - t;
      p.push([u * u * von[0] + 2 * u * t * b[0] + t * t * bis[0], u * u * von[1] + 2 * u * t * b[1] + t * t * bis[1]]);
    }
  }
  p.push(ecken.at(-1));
  return linie(p);
}
/** Weg genau durch diese Punkte, für Teilstücke */
export function linie(p) {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const lang = s.at(-1);
  return {
    p,
    s,
    lang,
    punkt(x) {
      let i = 1;
      while (i < p.length - 1 && s[i] < x) i++;
      const d = s[i] - s[i - 1] || 1,
        t = (x - s[i - 1]) / d,
        dx = (p[i][0] - p[i - 1][0]) / d,
        dz = (p[i][1] - p[i - 1][1]) / d;
      return [p[i - 1][0] + dx * d * t, p[i - 1][1] + dz * d * t, dx, dz];
    },
    beiX(x) {
      for (let i = 1; i < p.length; i++) if (p[i][0] >= x) return s[i - 1] + ((x - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1)) * (s[i] - s[i - 1]);
      return lang;
    },
  };
}

/** Querschnitt [quer, hoch] am Weg entlangziehen */
function zieh(w, a, b, uv = 0) {
  const pos = [],
    tex = [],
    ix = [];
  w.p.forEach((q, i) => {
    const v = w.p[Math.max(0, i - 1)],
      n = w.p[Math.min(w.p.length - 1, i + 1)],
      l = Math.hypot(n[0] - v[0], n[1] - v[1]) || 1,
      nx = -(n[1] - v[1]) / l,
      nz = (n[0] - v[0]) / l;
    for (const [quer, hoch] of [a, b]) pos.push(q[0] + nx * quer, hoch, q[1] + nz * quer);
    tex.push(w.s[i] * uv, 0, w.s[i] * uv, 1);
    if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

let gummi = null;
/** Gummi mit Pfeilen in Laufrichtung, gehört allen Bändern */
export function bandStoff() {
  if (gummi) return gummi;
  const t = leinwand(128, 128, (g) => {
    g.fillStyle = "#3b4146";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#444b51";
    for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 7, 128);
    g.strokeStyle = "#5d666d";
    g.lineWidth = 9;
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(44, 26);
    g.lineTo(78, 64);
    g.lineTo(44, 102);
    g.stroke();
  });
  t.wrapS = THREE.RepeatWrapping;
  gummi = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
  return gummi;
}
export function bandWeg() {
  gummi?.map.dispose();
  gummi?.dispose();
  gummi = null;
}

/** Band am Weg entlang als Gruppe */
export function baueBand(w) {
  const g = new THREE.Group(),
    oben = new THREE.Mesh(zieh(w, [-BREIT / 2, HOCH], [BREIT / 2, HOCH], 1 / 1.3), bandStoff()),
    b = new Bau(),
    q = BREIT / 2;
  oben.receiveShadow = true;
  g.add(oben);
  // Schienen links und rechts: Innenseite, Deckel, Außenseite
  for (const s of [-1, 1]) {
    const I = [q * s, HOCH - 0.02], O = [q * s, HOCH + 0.1], P = [(q + 0.1) * s, HOCH + 0.1], U = [(q + 0.1) * s, HOCH - 0.24],
      paare = s > 0 ? [[I, O], [O, P], [P, U]] : [[O, I], [P, O], [U, P]];
    for (const [x, y] of paare) b.dazu(zieh(w, x, y), 0x9fb0b4);
  }
  for (let s = 0.7; s < w.lang; s += 1.9) {
    const [x, z, dx, dz] = w.punkt(s);
    for (const r of [-1, 1]) b.kasten(0.1, HOCH - 0.2, 0.1, 0x6d7c82, { p: [x - dz * r * (q + 0.04), (HOCH - 0.2) / 2, z + dx * r * (q + 0.04)] });
  }
  g.add(b.netz({ beidseitig: true }));
  return g;
}
/** Drehscheibe an einer Gabelung mit Weichenpfeil: { g, zeige(richtung) } */
export function baueWeiche() {
  const g = new THREE.Group(),
    b = new Bau(),
    z = new Bau(),
    zeiger = new THREE.Group();
  b.rolle(1.02, 1.02, 0.1, 0x9fb0b4, { p: [0, HOCH - 0.02, 0], n: 36 });
  b.rolle(0.9, 0.9, 0.1, 0x4a5258, { p: [0, HOCH - 0.005, 0], n: 36 });
  b.rolle(0.28, 0.4, HOCH - 0.1, 0x6d7c82, { p: [0, (HOCH - 0.1) / 2, 0], n: 18 });
  z.dazu(new THREE.ConeGeometry(0.3, 0.46, 3), 0xf2c14e, { p: [0.36, 0, 0], r: [-Math.PI / 2, 0, -Math.PI / 2], s: [1, 1, 0.12] });
  z.kasten(0.5, 0.03, 0.16, 0xf2c14e, { p: [-0.08, 0, 0] });
  zeiger.add(z.netz({ schatten: false }));
  zeiger.position.y = HOCH + 0.07;
  g.add(b.netz(), zeiger);
  return { g, zeiger };
}
