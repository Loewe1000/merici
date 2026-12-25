// Blumen, Katzen, Sprenger, Hähne. Gebaut für den Blick von oben: Gesichter sehen in die Kamera.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";

const V = THREE.Vector3, C = THREE.Color;
const misch = (a, b, k) => a + (b - a) * k;

// ---------- Blumen ----------
const ARTEN = [
  { ringe: [[13, 1, 0.3, 0]], farbe: 0xfffaf0, fuss: 0xf6e3a6, mitte: 0xf2b21b, rand: 0xd98c12, kern: 0.13 }, // Margerite
  { ringe: [[14, 1, 0.3, 0], [14, 0.78, 0.26, 0.5]], farbe: 0xffb400, fuss: 0xee9312, mitte: 0x6b3d1d, rand: 0x8d5526, kern: 0.19 }, // Sonnenblume
  { ringe: [[8, 1, 0.62, 0]], farbe: 0xf06fa6, fuss: 0xb8306f, mitte: 0xf6c53a, rand: 0xd99a22, kern: 0.1 }, // Cosmea
  // Dahlie
  { ringe: [[11, 1, 0.42, 0], [9, 0.76, 0.42, 0.4], [7, 0.5, 0.42, 0.2]], farbe: 0xff6f4a, fuss: 0xcf3b2a, mitte: 0xffcf7a, rand: 0xf0a24a,
    kern: 0.07 },
  { ringe: [[6, 1, 0.66, 0], [6, 0.8, 0.6, 0.5]], farbe: 0xffe36b, fuss: 0xf0a81e, mitte: 0xf09a2a, rand: 0xd97b1b, kern: 0.11 }, // Narzisse
];
/** Blütenblatt von 0 bis 1 in x, leicht gewölbt, y nach oben */
function blatt(breit) {
  const n = 10, q = 4, punkte = [];
  const p = (i, j) => {
    const t = i / n, w = breit * 0.5 * (t < 0.66 ? misch(0.34, 1, Math.sin((t / 0.66) * 1.571))
      : Math.sqrt(Math.max(0, 1 - ((t - 0.66) / 0.34) ** 2))), s = (j / q) * 2 - 1;
    return [t, 0.12 * Math.sin(t * Math.PI) - 0.1 * t * t + 0.05 * breit * (1 - s * s), s * w];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < q;
    j++) punkte.push([p(i, j), p(i, j + 1), p(i + 1, j + 1)], [p(i, j), p(i + 1, j + 1), p(i + 1, j)]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(punkte.flat(2), 3));
  g.computeVertexNormals();
  return g;
}
const WELK = new C(0x9a7a4a), GRUEN = new C(0x4d8f35), GELB = new C(0x9c9a4c);
const blattstoff = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });

/** { gruppe, zeige(k): 0 welk bis 1 offen, wippe(t) } */
export function baueBlume(nr) {
  const art = ARTEN[nr % ARTEN.length], gruppe = new THREE.Group(), kopf = new THREE.Group(), R = 0.46;
  const beet = new Bau();
  beet.rolle(0.32, 0.35, 0.05, 0x6f4a30, { n: 28, p: [0, 0.025, 0], oben: 0x7d5638 });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.1 + 0.18 * ((i * 0.37) % 1);
    beet.brocken(0.03, 0x5a3a26, { p: [Math.cos(a) * r, 0.055, Math.sin(a) * r], fein: 0 });
  }
  gruppe.add(beet.netz());
  const stiel = new Bau().stange([0, 0, 0], [0, 0.34, 0], 0.028, 0x4c8033).netz();
  gruppe.add(stiel);
  // Laub: fünf Blätter am Boden
  const laub = new THREE.InstancedMesh(blatt(0.42), blattstoff(), 6);
  faerbe(laub.geometry, () => [1, 1, 1]);
  laub.castShadow = laub.receiveShadow = true;
  gruppe.add(laub, kopf);
  const ringe = art.ringe.map(([n, lang, breit, dreh], ri) => {
    const geo = blatt(breit), fuss = new C(art.fuss), farbe = new C(art.farbe);
    faerbe(geo, (x) => { const c = fuss.clone().lerp(farbe, Math.min(1, x * 1.7)); return [c.r, c.g, c.b]; });
    const netz = new THREE.InstancedMesh(geo, blattstoff(), n);
    netz.castShadow = netz.receiveShadow = true;
    netz.userData = { n, lang, dreh, ri };
    kopf.add(netz);
    return netz;
  });
  const kern = new Bau();
  kern.kugel(art.kern, art.mitte, { s: [1, 0.55, 1], n: 20, m: 10 });
  for (let i = 0; i < 26; i++) {
    const r = art.kern * 0.97 * Math.sqrt((i + 0.5) / 26), a = i * 2.39996;
    kern.kugel(art.kern * 0.13, art.rand, { n: 5, m: 4,
      p: [Math.cos(a) * r, art.kern * 0.55 * Math.sqrt(Math.max(0, 1 - (r / art.kern) ** 2)), Math.sin(a) * r] });
  }
  const mitte = kern.netz();
  mitte.position.y = 0.03;
  kopf.add(mitte);
  const o = new THREE.Object3D(), c = new C(), zu = 2.1 + nr * 1.3; // Seite, zu der sie hängt
  o.rotation.order = "YXZ";
  const blume = {
    gruppe, k: 0,
    zeige(k) {
      blume.k = k;
      for (const netz of ringe) {
        const { n, lang, dreh, ri } = netz.userData;
        for (let i = 0; i < n; i++) {
          const zufall = ((i * 7 + nr * 3) % 5) / 5 - 0.4;
          o.position.set(0, ri * 0.03, 0);
          o.rotation.set(0, ((i + dreh) / n) * Math.PI * 2 + zufall * 0.08, misch(-1.12 + zufall * 0.35, 0.1 + ri * 0.24, k));
          const s = R * lang * misch(0.74, 1, k);
          o.scale.set(s, s, s * misch(0.62, 1, k));
          o.updateMatrix();
          netz.setMatrixAt(i, o.matrix);
          netz.setColorAt(i, c.set(0xffffff).lerp(WELK, 0.62 * (1 - k)).multiplyScalar(misch(0.92, 1, k) * (1 + zufall * 0.06)));
        }
        netz.instanceMatrix.needsUpdate = netz.instanceColor.needsUpdate = true;
        netz.computeBoundingSphere();
      }
      for (let i = 0; i < 6; i++) {
        o.position.set(0, 0.07, 0);
        o.rotation.set(0, i * 1.047 + nr, misch(-0.05, 0.22, k));
        o.scale.set(0.4 * misch(0.8, 1, k), 0.4, 0.4 * misch(0.6, 1, k));
        o.updateMatrix();
        laub.setMatrixAt(i, o.matrix);
        laub.setColorAt(i, c.copy(GELB).lerp(GRUEN, k).multiplyScalar(i % 2 ? 0.88 : 1));
      }
      laub.instanceMatrix.needsUpdate = laub.instanceColor.needsUpdate = true;
      const n = 1 - k;
      kopf.position.set(Math.cos(zu) * 0.13 * n, misch(0.27, 0.36, k), Math.sin(zu) * 0.13 * n);
      kopf.rotation.set(Math.sin(zu) * 0.95 * n + 0.1 * k, 0, -Math.cos(zu) * 0.95 * n);
      kopf.scale.setScalar(misch(0.86, 1, k));
      stiel.rotation.set(Math.sin(zu) * 0.4 * n, 0, -Math.cos(zu) * 0.4 * n);
    },
    wippe: (t) => (kopf.rotation.y = Math.sin(t * 1.1 + nr) * 0.06),
  };
  blume.zeige(0);
  return blume;
}
function faerbe(g, tu) {
  const p = g.attributes.position, f = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) f.set(tu(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(f, 3));
}

// ---------- Katzen ----------
const FELLE = [
  { name: "rote", fell: 0xe8924a, streif: 0xbf6424, hell: 0xfff1dc, ohr: 0xf3a9a0, auge: 0xb9d65a, decke: [0x3f7f86, 0xf4ead2], muster: "tiger" },
  { name: "graue", fell: 0x98a1ad, streif: 0x69727f, hell: 0xeef1f3, ohr: 0xe5a3a6, auge: 0xf2c94c, decke: [0xb6564a, 0xf7e6cf], muster: "tiger" },
  { name: "schwarze", fell: 0x3a3742, streif: 0x2c2a33, hell: 0xf6f3ee, ohr: 0xb77b86, auge: 0xf5d04a, decke: [0xe0a63a, 0xfdf3da],
    muster: "socken" },
  { name: "helle", fell: 0xf3e6cd, streif: 0x7a5842, hell: 0xfffaf0, ohr: 0xd9998c, auge: 0x7cc0e0, decke: [0x6d5a94, 0xefe6f4], muster: "siam" },
];
export const katzenname = (i) => FELLE[i % FELLE.length].name;

/** Schlauch um eine Kurve mit wechselnder Dicke */
function schlauch(ort, dick, n = 40, m = 14) {
  const P = [], N = [], I = [], a = new V(), b = new V(), t = new V(), q = new V(), s = new V();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    a.set(...ort(Math.max(0, u - 0.01)));
    b.set(...ort(Math.min(1, u + 0.01)));
    t.subVectors(b, a).normalize();
    q.set(0, 1, 0).cross(t).normalize();
    s.crossVectors(t, q);
    const c = ort(u), r = dick(u);
    for (let j = 0; j <= m; j++) {
      const w = (j / m) * Math.PI * 2, x = Math.cos(w), y = Math.sin(w);
      const nx = q.x * x + s.x * y, ny = q.y * x + s.y * y, nz = q.z * x + s.z * y;
      P.push(c[0] + nx * r, c[1] + ny * r, c[2] + nz * r);
      N.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const k = i * (m + 1) + j;
    I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}

/** Kopf, Gesicht nach +z, Mitte im Ursprung. laune: schlaf | boese | beleidigt */
function kopf(f, laune) {
  const b = new Bau(), r = 0.2, tiger = f.muster === "tiger", siam = f.muster === "siam";
  const fell = new C(f.fell), streif = new C(f.streif), hell = new C(f.hell);
  b.kugel(r, (c, x, y, z) => {
    c.copy(fell);
    if (tiger && y > 0.03 && z > -0.02 && Math.abs(Math.abs(x) - 0.055) < 0.017) c.copy(streif);
    if (tiger && y > 0.05 && z > -0.02 && Math.abs(x) < 0.013) c.copy(streif);
    if (tiger && y < 0.02 && y > -0.07 && Math.abs(x) > 0.14 && Math.abs(((y + 0.07) % 0.045) - 0.02) < 0.011) c.copy(streif);
    if (siam && z > 0.02) c.lerp(streif, Math.max(0, 1 - Math.hypot(x * 0.95, (y + 0.035) * 1.05) / 0.125) ** 0.5);
    if (!siam && z > 0.08 && y < -0.02 && Math.abs(x) < 0.08 - (y + 0.02) * 0.1) c.copy(hell);
  }, { s: [1.12, 0.94, 0.86], n: 48, m: 36 });
  // Schnauze und Nase
  for (const s of [-1, 1]) b.kugel(0.052, siam ? f.streif : f.hell, { p: [s * 0.036, -0.062, 0.15], s: [1, 0.78, 0.7] });
  b.kugel(0.021, siam ? 0x4b2f26 : 0xe07f86, { p: [0, -0.026, 0.185], s: [1.25, 0.8, 0.7] });
  // Ohren
  const flach = laune === "schlaf" ? 0 : laune === "boese" ? 0.85 : 0.55;
  for (const s of [-1, 1]) {
    const ohr = { p: [s * (0.125 + flach * 0.05), 0.175 - flach * 0.07, 0.01], r: [0, 0, -s * (0.35 + flach)] };
    b.rolle(0.004, 0.085, 0.17, siam ? f.streif : f.fell, { ...ohr, s: [1, 1, 0.5], n: 14 });
    b.rolle(0.004, 0.055, 0.12, f.ohr, { ...ohr, p: [ohr.p[0], ohr.p[1] - 0.012, 0.036], s: [1, 1, 0.3], n: 12 });
  }
  const dunkel = siam || f.muster === "socken" ? 0x15131a : 0x3a2620, linie = f.muster === "socken" ? 0xf0d9a8 : dunkel;
  const auge = 0.082;
  for (const s of [-1, 1]) {
    if (laune === "schlaf") {
      b.ring(0.035, 0.0085, linie, { p: [s * auge, 0.012, 0.166], r: [0.1, s * 0.42, Math.PI], bogen: Math.PI, n: 14, m: 6 });
    } else {
      const halb = laune === "beleidigt";
      b.kugel(0.052, 0xffffff, { p: [s * auge, 0.03, 0.135], s: [1.02, 1, 0.75] });
      b.kugel(0.044, f.auge, { p: [s * auge, 0.028, 0.147], s: [1, 1, 0.72] });
      b.kugel(0.03, 0x17141a, { p: [s * (auge - 0.004), halb ? 0.02 : 0.028, 0.164], s: [halb ? 0.8 : 0.42, 1, 0.6] });
      b.kugel(0.0105, 0xffffff, { p: [s * auge + 0.012, 0.044, 0.186] });
      // Lid: schräg nach innen unten
      b.kugel(0.06, siam ? f.streif : f.fell, { p: [s * auge, halb ? 0.062 : 0.085, 0.137], r: [0, 0, s * 0.42],
        s: [1.08, halb ? 0.66 : 0.5, 0.92] });
      b.stange([s * 0.03, halb ? 0.048 : 0.056, 0.19], [s * 0.14, halb ? 0.074 : 0.1, 0.156], 0.0095, linie, { r2: 0.006 });
    }
    // Schnurrhaare
    for (const k of [-1, 0, 1]) b.stange([s * 0.07, -0.055 + k * 0.012, 0.17],
      [s * 0.235, -0.05 + k * 0.045 - (laune === "schlaf" ? 0 : 0.02), 0.14], 0.0032, 0xfffdf8, { n: 4 });
  }
  if (laune === "boese") {
    b.kugel(0.05, 0x5c1d24, { p: [0, -0.108, 0.148], s: [1.05, 0.92, 0.55] });
    b.kugel(0.028, 0xe98a8f, { p: [0, -0.13, 0.166], s: [1.1, 0.6, 0.5] });
    for (const s of [-1, 1]) b.rolle(0.011, 0.001, 0.034, 0xffffff, { p: [s * 0.026, -0.088, 0.178], n: 8 });
  } else if (laune === "beleidigt") b.ring(0.036, 0.0075, siam ? 0x15131a : 0x3a2620,
    { p: [0, -0.128, 0.162], r: [-0.3, 0, 0.35], bogen: Math.PI - 0.7, n: 12, m: 6 });
  else for (const s of [-1, 1]) b.ring(0.02, 0.006, siam ? 0x15131a : 0x3a2620,
    { p: [s * 0.02, -0.058, 0.187], r: [0.3, 0, Math.PI], bogen: Math.PI, n: 10, m: 5 });
  return b;
}
const an = (b, ziel, { p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => { // Teile eines Baus versetzt übernehmen
  const m = new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V(s, s, s));
  for (const g of b.teile) ziel.teile.push(g.applyMatrix4(m));
};

/** { gruppe, atme(t), zeige("schlaf" | "boese" | "beleidigt"), figur } */
export function baueKatze(nr) {
  const f = FELLE[nr % FELLE.length], gruppe = new THREE.Group(), figur = new THREE.Group(), tiger = f.muster === "tiger", siam = f.muster === "siam";
  // Decke, 0,45 m Halbmesser
  const d = new Bau();
  for (let i = 0; i < 5; i++) d.rolle(0.45 - i * 0.085, 0.45 - i * 0.085, 0.03 + i * 0.004, f.decke[i % 2], { n: 40, p: [0, 0.016 + i * 0.002, 0] });
  d.ring(0.43, 0.022, f.decke[1], { p: [0, 0.035, 0], r: [Math.PI / 2, 0, 0], n: 40 });
  gruppe.add(d.netz(), figur);

  // schlafend: eingerollt, von oben
  const fell = new C(f.fell), streif = new C(f.streif), hell = new C(f.hell), s = new Bau();
  const bogen = (u) => { const w = misch(0.25, 4.75, u); return [Math.cos(w) * 0.185, 0.15 + 0.03 * Math.sin(u * Math.PI), Math.sin(w) * 0.17]; };
  s.dazu(schlauch(bogen, (u) => 0.145 * Math.sin(Math.PI * Math.min(0.97, 0.12 + u * 0.8)) ** 0.42 * (0.88 + 0.26 * u), 60, 20), (c, x, y, z) => {
    const w = Math.atan2(z, x), aussen = Math.hypot(x, z);
    c.copy(fell);
    if (tiger && Math.abs(((w * 5.5) % Math.PI + Math.PI) % Math.PI - 1.57) < 0.5 && aussen > 0.13 + 0.05 * Math.sin(w * 9)) c.copy(streif);
    if (aussen < 0.1 && tiger) c.lerp(hell, 0.6);
  });
  // Hüfte
  s.kugel(0.155, f.fell, { p: [0.05, 0.16, -0.16], s: [1.15, 0.95, 0.95], n: 24, m: 18 });
  // Schwanz legt sich außen herum
  const schwanz = (u) => { const w = misch(4.85, 7.55, u), r = misch(0.32, 0.36, u); return [Math.cos(w) * r, 0.09, Math.sin(w) * r]; };
  s.dazu(schlauch(schwanz, (u) => 0.06 * (u > 0.93 ? Math.sqrt(1 - ((u - 0.93) / 0.075) ** 2) : 1), 40, 12), (c, x, y, z) => {
    const w = Math.atan2(z, x);
    c.copy(siam ? streif : fell);
    if (tiger && Math.abs(((w * 7) % Math.PI + Math.PI) % Math.PI - 1.57) < 0.55) c.copy(streif);
    if (f.muster === "socken" && w > 1) c.copy(hell);
  });
  for (const [x, z] of [[-0.02, 0.27], [-0.12, 0.23]]) s.kugel(0.052, siam ? f.streif : f.hell, { p: [x, 0.1, z], s: [1.25, 0.8, 1] });
  an(kopf(f, "schlaf"), s, { p: [0.13, 0.27, 0.13], r: [-1.0, 0, 0.28], s: 0.98 });
  const schlaf = s.netz();

  // wach: sitzt und sieht nach oben in die Kamera
  const wach = (laune) => {
    const b = new Bau(), arg = laune === "boese";
    b.dazu(new THREE.SphereGeometry(0.2, 32, 24), (c, x, y, z) => {
      c.copy(fell);
      if (tiger && z < 0.13 && Math.abs(((y * 32) % Math.PI + Math.PI) % Math.PI - 1.57) < 0.55 && Math.abs(x) > 0.08) c.copy(streif);
      if (z > 0.05 && Math.abs(x) < 0.095) c.copy(hell);
    }, { p: [0, 0.2, 0], s: [0.98, 1.12, 0.85] });
    for (const q of [-1, 1]) {
      b.kugel(0.1, f.fell, { p: [q * 0.15, 0.085, 0.02], s: [0.95, 0.85, 1.05] });
      b.kugel(0.052, siam ? f.streif : f.muster === "socken" ? f.hell : f.fell, { p: [q * 0.155, 0.03, 0.12], s: [1, 0.7, 1.35] });
      const hoch = arg ? 0.16 : 0;
      b.stange([q * 0.1, 0.28, 0.1], [q * (0.075 + hoch), 0.06 + hoch * 1.5, 0.17], 0.042, siam ? f.streif : f.fell);
      b.kugel(0.05, siam ? f.streif : f.hell, { p: [q * (0.075 + hoch), 0.045 + hoch * 1.5, 0.18], s: [1, 0.85, 1.1] });
    }
    // Schwanz gesträubt wie eine Flaschenbürste
    const bahn = (u) => [0.15 + 0.2 * Math.sin(u * 2.1), 0.08 + u * 0.4, -0.1 - 0.02 * u];
    b.dazu(schlauch(bahn, (u) => (arg ? 0.075 : 0.05) * (0.7 + 0.5 * Math.sin(u * 3)) * (u > 0.94 ? 0.4 : 1), 24, 10), siam ? f.streif : f.fell);
    if (arg) for (let i = 0; i < 46; i++) {
      const u = 0.1 + (i / 46) * 0.88, p = bahn(u), w = i * 2.4;
      b.rolle(0.001, 0.02, 0.09, tiger && i % 9 > 5 ? f.streif : siam ? f.streif : f.fell,
        { n: 5, p: [p[0] + Math.cos(w) * 0.075, p[1] + Math.sin(w) * 0.03, p[2] + Math.sin(w) * 0.06],
        r: [Math.sin(w) * 1.3, 0, -Math.cos(w) * 1.3] });
    }
    // nasse Strähnen
    for (let i = 0; i < 7; i++) {
      const w = -0.5 + i * 0.17 + (i > 3 ? 0.02 : 0);
      b.rolle(0.001, 0.022, 0.085, i % 2 ? f.streif : f.fell,
        { n: 6, p: [Math.sin(w) * 0.2, 0.46 + Math.cos(w) * 0.185, 0.03], r: [0.35, 0, -w * (arg ? 1 : 3.2)], flach: true });
    }
    an(kopf(f, laune), b, { p: [0, 0.46, 0.05], s: 1.06 });
    const n = b.netz(), g = new THREE.Group();
    n.rotation.x = -1.05; // lehnt sich zurück, damit das Gesicht von oben zu sehen ist
    n.position.set(0, 0.1, 0.3);
    g.add(n);
    return g;
  };
  const posen = { schlaf, boese: wach("boese"), beleidigt: wach("beleidigt") };
  for (const p of Object.values(posen)) figur.add(p);
  const katze = {
    gruppe, figur, pose: "schlaf", name: f.name,
    zeige(was) {
      katze.pose = was;
      for (const [n, p] of Object.entries(posen)) p.visible = n === was;
    },
    atme(t) {
      if (katze.pose === "schlaf") schlaf.scale.set(1 + 0.012 * Math.sin(t * 1.7 + nr), 1 + 0.05 * Math.sin(t * 1.7 + nr),
        1 + 0.012 * Math.sin(t * 1.7 + nr));
      else if (katze.pose === "beleidigt") posen.beleidigt.rotation.y = Math.sin(t * 1.3 + nr) * 0.07;
      else posen.boese.rotation.y = Math.sin(t * 38) * 0.05;
    },
  };
  katze.zeige("schlaf");
  return katze;
}

// ---------- Sprenger und Hahn ----------
/** Drehkopf zeigt nach +x. { gruppe, kopf } */
export function baueSprenger(farbe) {
  const gruppe = new THREE.Group(), b = new Bau(), k = new Bau();
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    b.stange([0, 0.1, 0], [Math.cos(a) * 0.26, 0.03, Math.sin(a) * 0.26], 0.035, 0x4a4f55);
    b.kugel(0.05, 0x33373c, { p: [Math.cos(a) * 0.26, 0.04, Math.sin(a) * 0.26], s: [1, 0.7, 1] });
  }
  b.rolle(0.15, 0.18, 0.12, farbe, { n: 28, p: [0, 0.1, 0] });
  b.rolle(0.06, 0.07, 0.14, 0xc9973c, { n: 18, p: [0, 0.2, 0] });
  k.rolle(0.095, 0.1, 0.07, 0xe0b24e, { n: 24 });
  k.stange([-0.16, 0, 0], [0.24, 0.05, 0], 0.036, 0xd9a640, { n: 12 });
  k.rolle(0.05, 0.036, 0.1, 0xb87d24, { n: 14, p: [0.27, 0.055, 0], r: [0, 0, -1.45] });
  k.kugel(0.05, 0x8f6420, { p: [-0.17, 0, 0], s: [1, 0.8, 1] });
  k.rolle(0.035, 0.035, 0.05, farbe, { n: 14, p: [0, 0.05, 0] });
  const kopfnetz = k.netz();
  kopfnetz.position.y = 0.3;
  gruppe.add(b.netz(), kopfnetz);
  return { gruppe, kopf: kopfnetz };
}
/** Wasserhahn im Rasen: Steinplatte mit blauem Handrad */
export function baueHahn() {
  const b = new Bau();
  b.rolle(0.34, 0.36, 0.05, 0xd9d2c3, { n: 32, p: [0, 0.025, 0] });
  b.ring(0.3, 0.012, 0xb4ab98, { p: [0, 0.052, 0], r: [Math.PI / 2, 0, 0], n: 32 });
  const platte = b.netz(), g = new THREE.Group(), rad = new Bau();
  rad.ring(0.17, 0.034, 0x2f86c9, { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0], n: 32, m: 10 });
  for (let i = 0; i < 2; i++) rad.stange([Math.cos(i * 1.571 + 0.78) * 0.17, 0.16, Math.sin(i * 1.571 + 0.78) * 0.17],
    [-Math.cos(i * 1.571 + 0.78) * 0.17, 0.16, -Math.sin(i * 1.571 + 0.78) * 0.17], 0.026, 0x2f86c9);
  rad.kugel(0.055, 0xf4f0e4, { p: [0, 0.17, 0], s: [1, 0.7, 1] });
  rad.rolle(0.045, 0.05, 0.12, 0x9aa3a8, { p: [0, 0.09, 0], n: 14 });
  const r = rad.netz();
  g.add(platte, r);
  return { gruppe: g, rad: r };
}

/** Schmetterling: zwei Flügel, flieg(t) schlägt */
export function baueFalter(farbe) {
  const g = new THREE.Group(), fl = [-1, 1].map((s) => {
    const b = new Bau();
    b.kugel(0.13, farbe, { p: [0.03, 0, s * 0.12], s: [0.85, 0.06, 1], n: 14, m: 8 });
    b.kugel(0.09, farbe, { p: [-0.1, 0, s * 0.09], s: [0.9, 0.06, 1], n: 14, m: 8 });
    b.kugel(0.04, 0xfffbe8, { p: [0.05, 0.009, s * 0.15], s: [1, 0.1, 1], n: 10, m: 6 });
    return b.netz();
  });
  g.add(...fl, new Bau().kugel(0.03, 0x3a2f2a, { s: [3.2, 1, 1] }).netz());
  return { gruppe: g, flieg: (t) => fl.forEach((n, i) => (n.rotation.x = (i ? -1 : 1) * (0.15 + 0.95 * Math.abs(Math.sin(t * 9))))) };
}
export { wuerfel };
