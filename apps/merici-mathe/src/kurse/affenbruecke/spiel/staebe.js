// Stäbe, Seile, Gelenke. Ein Stab liegt vom Gelenk (Ursprung) aus längs +x, Ringe sitzen jeden Meter.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

export const FARBE = { a: 0xd9541e, b: 0x1769b5 }; // Ende a und Ende b einer Kante
const QUER = [0, 0, -Math.PI / 2],
  TON = {
    stab: { hell: 0xf0bc4e, tief: 0xe0a233, ring: 0x94601d },
    winkel: { hell: 0xb3c65a, tief: 0x92ab42, ring: 0x5c7424 },
    fest: { hell: 0xc98d5b, tief: 0xb0713f, ring: 0x6d4020 },
  };

function rohr(l, ton) {
  const b = new Bau(),
    t = TON[ton];
  for (let x = 0; x < l - 1e-6; x++) {
    const q = Math.min(1, l - x);
    b.rolle(0.105, 0.105, q, x % 2 ? t.tief : t.hell, { p: [x + q / 2, 0, 0], r: QUER, n: 14 });
    if (x) b.rolle(0.125, 0.125, 0.07, t.ring, { p: [x, 0, 0], r: QUER, n: 14 });
  }
  return b.netz();
}
function teleskop() {
  const g = new THREE.Group(),
    glieder = [0.125, 0.1, 0.078, 0.058].map((r, i) => {
      const n = new Bau().rolle(r, r, 1, [0xb9c4c9, 0xd3dadd, 0xe6ebec, 0xc4ced2][i], { p: [0.5, 0, 0], r: QUER, n: 16 }).netz();
      const kragen = new Bau().rolle(r + 0.022, r + 0.022, 0.12, 0xc9983a, { r: QUER, n: 16 }).netz();
      g.add(n, kragen);
      return { n, kragen };
    });
  g.userData.laenge = (l) => {
    const teil = Math.min(2.4, l * 0.62);
    glieder.forEach(({ n, kragen }, i) => {
      const x = ((l - teil) * i) / 3;
      n.position.x = x;
      n.scale.x = teil;
      kragen.position.x = x + teil - 0.06;
    });
  };
  return g;
}
/** Netz für ein Stück; g.userData.laenge(l) gibt es bei Teleskop und Seil */
export function stab(s) {
  if (s.art === "tele") {
    const g = teleskop();
    g.userData.laenge(s.l ?? 2);
    return g;
  }
  if (s.art === "seil") {
    const b = new Bau();
    for (let i = 0; i < 60; i++)
      b.kugel(0.062, i % 2 ? 0x5f8d43 : 0x81ab55, { p: [(i + 0.5) / 60, Math.sin(i * 1.4) * 0.012, 0], s: [0.24, 1, 1], n: 8, m: 6 });
    const n = b.netz();
    n.userData.laenge = (l) => (n.scale.x = Math.max(0.001, l));
    n.userData.laenge(s.l ?? 1);
    return n;
  }
  return rohr(s.l, s.fest ? "fest" : s.art);
}
/** Farbige Manschette am Gelenk und an der Spitze, solange ein Stab gehalten wird */
export function manschetten(l, farbe) {
  const b = new Bau();
  b.rolle(0.15, 0.15, 0.3, farbe, { p: [0.34, 0, 0], r: QUER, n: 18 });
  b.rolle(0.14, 0.14, 0.2, farbe, { p: [l - 0.1, 0, 0], r: QUER, n: 18 });
  return b.netz();
}
export function gelenk(fels) {
  const g = new THREE.Group(),
    b = new Bau();
  b.rolle(0.215, 0.215, 0.36, 0xc58f2c, { r: [Math.PI / 2, 0, 0], n: 26 });
  b.rolle(0.165, 0.165, 0.42, 0xe9bd55, { r: [Math.PI / 2, 0, 0], n: 26 });
  b.kasten(0.2, 0.045, 0.02, 0x7a531a, { p: [0, 0, 0.21], r: [0, 0, 0.6] });
  if (fels) {
    b.kasten(0.8, 0.8, 0.14, 0x5e6668, { p: [0, 0, -0.27] });
    for (const x of [-0.29, 0.29])
      for (const y of [-0.29, 0.29]) b.rolle(0.06, 0.06, 0.06, 0xb9c1c2, { p: [x, y, -0.18], r: [Math.PI / 2, 0, 0], n: 8 });
    b.rolle(0.13, 0.13, 0.3, 0x4b5355, { p: [0, 0, -0.2], r: [Math.PI / 2, 0, 0], n: 12 });
  }
  g.add(b.netz());
  return g;
}
const flach = (farbe, deck) =>
  new THREE.MeshBasicMaterial({
    color: farbe,
    transparent: true,
    opacity: deck,
    toneMapped: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
/** Bogen um den Ursprung von Winkel w0 über dw (Bogenmaß). zeige(t) deckt ihn von w0 aus auf */
export function bogen(r, w0, dw, farbe, { dick = 0.035, deck = 0.95, strich = false } = {}) {
  const n = Math.max(12, Math.ceil((Math.abs(dw) * r) / 0.12)),
    pos = [];
  for (let i = 0; i < n; i++) {
    if (strich && i % 3 === 2) continue;
    const [a, c] = [w0 + (dw * i) / n, w0 + (dw * (i + 1)) / n],
      P = (w, q) => [Math.cos(w) * q, Math.sin(w) * q, 0],
      [p, q, s, t] = [P(a, r - dick), P(a, r + dick), P(c, r + dick), P(c, r - dick)];
    pos.push(...p, ...q, ...s, ...p, ...s, ...t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, flach(farbe, deck));
  m.renderOrder = 6;
  m.userData.zeige = (t) => g.setDrawRange(0, Math.round((t * pos.length) / 18) * 6);
  return m;
}
/** gerade Hilfslinie längs +x */
export function linie(l, farbe, { dick = 0.035, deck = 0.95, strich = false } = {}) {
  const g = new THREE.Group(),
    n = strich ? Math.round(l / 0.36) : 1,
    stoff = flach(farbe, deck);
  for (let i = 0; i < n; i++) {
    const b = l / n,
      m = new THREE.Mesh(new THREE.PlaneGeometry(strich ? b * 0.62 : b, dick * 2), stoff);
    m.position.x = b * (i + 0.5);
    m.renderOrder = 6;
    g.add(m);
  }
  return g;
}
/** Winkelfeld zwischen Kante und Stab */
export function winkelfeld(w0, dw, farbe) {
  const g = new THREE.Group(),
    f = new THREE.Mesh(new THREE.CircleGeometry(0.95, 30, Math.min(w0, w0 + dw), Math.abs(dw)), flach(0xfff6da, 0.62));
  f.renderOrder = 5;
  g.add(f, bogen(0.95, w0, dw, farbe, { dick: 0.03 }));
  return g;
}
/** Wuchsseite der gewählten Kante: heller Streifen mit Pfeil. Längs +x, wächst nach +y */
export function wuchs(l, deck = 1) {
  const g = new THREE.Group(),
    n = 1.5,
    geo = new THREE.PlaneGeometry(l, n, 1, 1);
  geo.translate(l / 2, n / 2, 0);
  geo.setAttribute(
    "color",
    new THREE.Float32BufferAttribute([...[1, 1].flatMap(() => [1, 0.97, 0.8, 0]), ...[1, 1].flatMap(() => [1, 0.97, 0.8, 0.85])], 4),
  );
  const s = flach(0xffffff, deck);
  s.vertexColors = true;
  const m = new THREE.Mesh(geo, s);
  m.renderOrder = 3;
  const p = new THREE.Shape(
      [
        [-0.13, 0.45],
        [0.13, 0.45],
        [0.13, 0.95],
        [0.36, 0.95],
        [0, 1.4],
        [-0.36, 0.95],
        [-0.13, 0.95],
      ].map((q) => new THREE.Vector2(...q)),
    ),
    pfeil = new THREE.Mesh(new THREE.ShapeGeometry(p), flach(0x2c6b3f, 0.9 * deck));
  pfeil.position.x = l / 2;
  pfeil.renderOrder = 4;
  g.add(m, pfeil);
  g.userData.pfeil = pfeil;
  return g;
}
export const ringscheibe = (r, farbe) => {
  const g = new THREE.Group(),
    m = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 32), flach(farbe, 1));
  m.renderOrder = 8;
  g.add(m);
  return g;
};
