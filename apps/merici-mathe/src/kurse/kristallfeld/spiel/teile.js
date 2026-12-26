// Bauteile der Szene: alles aus einfachen Körpern, keine Dateien.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { baer, helm } from "./figur.js";

// b und m haben im ganzen Spiel dieselbe Farbe: Formel, Schild an der y-Achse, Station und Rohre, Steigungsdreieck. Die Kulisse bleibt gedeckt.
export const FARBE = { b: 0x62c9ff, m: 0xffb14d, laser: 0xff4f7b, gold: 0xffd25a, mine: 0xff3b4e, creme: 0xf8eddd, feld: 0x1d1a4b };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.75, ...o });
const M = {
  creme: std(0xd9c8bc),
  rot: std(0xb0626c),
  blau: std(0x6a6f97),
  dunkel: std(0x3a3357, { roughness: 0.5, metalness: 0.3 }),
  metall: std(0x9a99b2, { roughness: 0.4, metalness: 0.5 }),
  fell: std(0x9a6238),
  schnauze: std(0xdcbd98),
  schwarz: std(0x1c1626, { roughness: 0.3 }),
  gelb: std(0xc9a886),
  weiss: std(0xffffff, { roughness: 0.3 }),
  holz: std(0xa07662),
  dunkelholz: std(0x6f4c48),
  licht: new THREE.MeshBasicMaterial({ color: 0xffe2b0 }),
  // im Feld: klar und kräftig
  b: std(FARBE.b, { roughness: 0.55 }),
  m: std(FARBE.m, { roughness: 0.5 }),
  hell: std(0xfff0dc),
  bombe: std(0xf0587f, { roughness: 0.35, emissive: 0x7a1838, emissiveIntensity: 0.45 }),
};
const STEINE = [0x9b7a86, 0xa8836e, 0x85728f, 0xb08d72].map((c) => std(c, { roughness: 0.95 }));
export function netz(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const n = new THREE.Mesh(geo, mat);
  n.position.set(x, y, z);
  n.rotation.set(rx, ry, rz);
  n.castShadow = n.receiveShadow = true;
  return n;
}
const gruppe = (...k) => {
  const g = new THREE.Group();
  g.add(...k);
  return g;
};
const kasten = (b, h, t, r = 0.05) => new RoundedBoxGeometry(b, h, t, 2, r);
const rohr = (r1, r2, h, n = 10) => new THREE.CylinderGeometry(r1, r2, h, n);

// ---- Felsen: Ikosaeder, dessen Ecken je nach Ort verschoben werden ----
export function felsGeo(seed, feinheit = 1, wild = 0.35) {
  const g = new THREE.IcosahedronGeometry(1, feinheit),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const s = Math.sin(Math.round(x * 97) * 12.99 + Math.round(y * 97) * 78.23 + Math.round(z * 97) * 37.7 + seed * 5.1) * 43758.5;
    const k = 1 - wild / 2 + wild * (s - Math.floor(s));
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
const FELSEN = [1, 2, 3, 4, 5].map((s) => felsGeo(s));
export const fels = (i, r = 1) => {
  const n = netz(FELSEN[i % 5], STEINE[i % 4]);
  n.scale.setScalar(r);
  return n;
};

// ---- Kristalle ----
function saeule(r, h, x, y, z, rx, rz, dreh) {
  const g = new THREE.LatheGeometry(
    [
      [0.001, -h / 2],
      [r * 0.72, -h / 2],
      [r, h * 0.16],
      [r * 0.5, h * 0.4],
      [0.001, h / 2],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
    6,
  ).toNonIndexed();
  g.rotateY(dreh);
  g.translate(0, h / 2, 0);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  g.computeVertexNormals();
  return g;
}
const KRISTALLE = [0, 1, 2].map((v) =>
  mergeGeometries([
    saeule(0.2, 0.92, 0, -0.44, 0.02, 0, 0.05 - v * 0.05, v),
    saeule(0.12, 0.56, 0.1, -0.42, 0.1, 0.25, -0.5, 1 + v),
    saeule(0.13, 0.62, -0.1, -0.42, 0.06, 0.15, 0.48 + v * 0.06, 2 + v),
    saeule(0.09, 0.4, 0.02, -0.4, 0.2, 0.75, 0.1, v),
  ]),
);
// grün in drei Tönen, damit kein Kristall aussieht wie b
const KFARBEN = [
  [0x1fdcae, 0x08a884],
  [0x43e58c, 0x14ad5c],
  [0x9fe56a, 0x5fae28],
];
const KMAT = KFARBEN.map(
  ([c, e]) =>
    new THREE.MeshStandardMaterial({
      color: c,
      emissive: e,
      emissiveIntensity: 0.75,
      roughness: 0.1,
      metalness: 0.35,
      flatShading: true,
      envMapIntensity: 1.5,
    }),
);
/** Kristalle der Kulisse sind blassviolett, damit sie niemand für Ziele hält */
const ZIER = new THREE.MeshStandardMaterial({
  color: 0xa583c4,
  emissive: 0x5a3a86,
  emissiveIntensity: 0.5,
  roughness: 0.12,
  metalness: 0.3,
  flatShading: true,
  envMapIntensity: 1.4,
});
export const kristallfarbe = (i) => KFARBEN[i % 3][0];

let glanzTex = null;
export function glanzTextur() {
  if (glanzTex) return glanzTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.13)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return (glanzTex = new THREE.CanvasTexture(c));
}
export function schein(farbe, groesse, deckung = 0.5) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glanzTextur(),
      color: farbe,
      transparent: true,
      opacity: deckung,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  s.scale.setScalar(groesse);
  return s;
}

// ---- Edelstein: von vorn ein Achteck, dessen vier lange Spitzen genau auf den Gitterlinien liegen, die Tafel in der Mitte ----
export const STEIN = 0.31; // Halbmesser in Kästchen
const EDEL = (() => {
  const R = STEIN,
    pos = [],
    col = [],
    licht = new THREE.Vector3(-0.5, 0.68, 0.53).normalize(),
    u = new THREE.Vector3(),
    w = new THREE.Vector3();
  const a = Array.from({ length: 8 }, (_, k) => {
    const r = k % 2 ? R * 0.86 : R,
      p = (k * Math.PI) / 4;
    return new THREE.Vector3(Math.cos(p) * r, Math.sin(p) * r, 0);
  });
  const t = Array.from({ length: 8 }, (_, k) => {
    const p = ((k + 0.5) * Math.PI) / 4;
    return new THREE.Vector3(Math.cos(p) * R * 0.52, Math.sin(p) * R * 0.52, 0.13);
  });
  const flaeche = (p, q, r, ton) => {
    u.subVectors(q, p);
    w.subVectors(r, p);
    u.cross(w).normalize();
    const h = ton ?? 0.38 + 1.05 * Math.max(0, u.dot(licht));
    for (const v of [p, q, r]) {
      pos.push(v.x, v.y, v.z);
      col.push(h, h, h);
    }
  };
  const vorn = new THREE.Vector3(0, 0, 0.13),
    hinten = new THREE.Vector3(0, 0, -0.14);
  for (let k = 0; k < 8; k++) {
    const n = (k + 1) % 8;
    flaeche(a[k], a[n], t[k]);
    flaeche(t[k], a[n], t[n]);
    flaeche(vorn, t[k], t[n], 0.8);
    flaeche(a[n], a[k], hinten);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
const EMAT = KFARBEN.map(
  ([c, e]) =>
    new THREE.MeshStandardMaterial({
      color: c,
      emissive: e,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.1,
      flatShading: true,
      vertexColors: true,
      envMapIntensity: 0.9,
    }),
);
const FASSUNG = new THREE.MeshBasicMaterial({ color: 0x0a0624, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
const SCHEIBE = new THREE.CircleGeometry(1, 24),
  ACHTECK = new THREE.CircleGeometry(1, 8);
/** Die Punktmarke: Hier liegt der Gitterpunkt. Immer obenauf, auch über dem Laser. */
const KERN = (() => {
    const teil = (g, r, gr, b, a) => {
      const n = g.toNonIndexed(),
        c = [];
      for (let i = 0; i < n.attributes.position.count; i++) c.push(r, gr, b, a);
      n.setAttribute("color", new THREE.Float32BufferAttribute(c, 4));
      return n;
    };
    return mergeGeometries([
      teil(new THREE.CircleGeometry(0.105, 24), 0.004, 0.02, 0.07, 0.55),
      teil(new THREE.CircleGeometry(0.072, 24), 1, 1, 1, 1),
    ]);
  })(),
  KERNMAT = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
function kern(g) {
  const n = new THREE.Mesh(KERN, KERNMAT);
  n.renderOrder = 9;
  g.add(n);
}
/** Ein Ding im Feld: Edelstein, Bombe oder Minenstein. Die Mitte sitzt genau auf dem Gitterpunkt, alles bleibt klar unter einer Kästchenbreite. */
export function ding(art, i) {
  const g = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(kopf);
  const fassung = new THREE.Mesh(art === "kristall" ? ACHTECK : SCHEIBE, FASSUNG);
  fassung.scale.setScalar(art === "kristall" ? STEIN + 0.035 : 0.3);
  fassung.position.z = -0.02;
  fassung.renderOrder = 0.5;
  if (art === "kristall") {
    kopf.add(netz(EDEL, EMAT[i % 3]));
    g.userData.schein = schein(KFARBEN[i % 3][0], 1.15, 0.2);
  } else if (art === "bombe") {
    kopf.add(netz(new THREE.IcosahedronGeometry(0.29, 2), M.bombe));
    fassung.scale.setScalar(0.33);
    kopf.add(
      netz(rohr(0.075, 0.09, 0.09, 8), M.hell, 0.13, 0.25, 0, 0, 0, -0.48),
      netz(rohr(0.02, 0.02, 0.12, 5), M.schnauze, 0.2, 0.34, 0, 0, 0, -0.7),
    );
    const f = schein(0xffb347, 0.4, 1);
    f.position.set(0.25, 0.38, 0.1);
    kopf.add(f);
    g.userData.funke = f;
    const s = schein(0xf6e7d2, 1.1, 0.14);
    s.position.z = -0.1;
    g.add(s);
  } else {
    const stern = netz(new THREE.IcosahedronGeometry(0.24, 1), MINE);
    kopf.add(stern);
    const zacken = [];
    for (let k = 0; k < 8; k++) {
      const p = (k * Math.PI) / 4,
        d = new THREE.ConeGeometry(0.1, 0.24, 5);
      d.rotateZ(p - Math.PI / 2);
      d.translate(Math.cos(p) * 0.29, Math.sin(p) * 0.29, 0);
      zacken.push(d);
    }
    kopf.add(netz(mergeGeometries(zacken), ZACKEN));
    const s = schein(0xff2a50, 1.1, 0.22);
    s.position.z = -0.1;
    g.add(s);
  }
  if (art !== "kristall") verschmelze(kopf).scale.setScalar(0.88);
  if (g.userData.schein) {
    g.userData.schein.position.z = -0.1;
    g.add(g.userData.schein);
  }
  g.add(fassung);
  kern(g);
  Object.assign(g.userData, { kopf, art });
  return g;
}
const MINE = std(0xb9aebf, { roughness: 0.8, emissive: 0x57505f, emissiveIntensity: 0.6 }),
  ZACKEN = new THREE.MeshStandardMaterial({ color: 0xf0323c, emissive: 0xd01828, emissiveIntensity: 0.8, roughness: 0.7, flatShading: true });

/** Laserstation auf der Schiene. Der Kranz (turm) dreht sich mit der Steigung, zwei Rohre für beide Richtungen. */
export function station() {
  const g = new THREE.Group();
  g.add(
    netz(kasten(0.86, 0.34, 0.5, 0.1), M.b, 0, -0.2, 0.1),
    netz(kasten(0.9, 0.08, 0.54, 0.03), M.hell, 0, -0.2, 0.1),
    netz(kasten(0.62, 0.3, 0.3, 0.08), M.dunkel, 0, -0.42, 0.05),
  );
  for (const x of [-0.26, 0.26]) for (const y of [-0.42, 0.3]) g.add(netz(rohr(0.09, 0.09, 0.12, 12), M.dunkel, x, y, -0.18, Math.PI / 2));
  const pilot = baer({ anzug: 0xe9ddcf, sitzt: true });
  pilot.position.set(0, -0.16, 0.02);
  pilot.scale.setScalar(0.5);
  g.add(pilot);
  const kuppel = helm(0.3);
  kuppel.position.set(0, 0.38, 0.05);
  g.add(kuppel, netz(new THREE.TorusGeometry(0.29, 0.035, 8, 28), M.hell, 0, 0.13, 0.04, Math.PI / 2));
  const turm = new THREE.Group();
  turm.position.z = 0.42;
  g.add(turm);
  turm.add(netz(rohr(0.2, 0.22, 0.2, 12), M.m, 0, 0, 0, Math.PI / 2), netz(rohr(0.13, 0.13, 0.25, 24), M.hell, 0, 0, 0, Math.PI / 2));
  for (const s of [-1, 1])
    turm.add(
      netz(rohr(0.075, 0.1, 0.4, 8), M.m, s * 0.32, 0, 0, 0, 0, (-s * Math.PI) / 2),
      netz(rohr(0.115, 0.095, 0.12, 8), M.hell, s * 0.52, 0, 0, 0, 0, (-s * Math.PI) / 2),
    );
  const glut = schein(FARBE.laser, 1.6, 0);
  glut.position.z = 0.3;
  turm.add(glut);
  verschmelze(turm);
  g.userData = { turm, pilot, glut };
  return verschmelze(g, [turm, pilot]);
}
/** Schiene = y-Achse */
export function schiene(h) {
  const g = new THREE.Group();
  for (const x of [-0.1, 0.1]) g.add(netz(kasten(0.06, 2 * h, 0.07, 0.02), M.dunkel, x, 0, -0.32));
  for (const s of [-1, 1]) g.add(netz(kasten(0.44, 0.16, 0.3, 0.05), M.metall, 0, s * (h + 0.06), -0.3));
  return g;
}

// ---- Kulisse ----
export function planet(farben, r) {
  const g = new THREE.IcosahedronGeometry(r, 5),
    p = g.attributes.position,
    f = new Float32Array(p.count * 3),
    c = farben.map((x) => new THREE.Color(x)),
    v = new THREE.Vector3();
  const hoehe = (v) => Math.sin(v.x * 2.1 + 1.3 * Math.sin(v.y * 3.1)) * Math.cos(v.z * 2.6 + v.y) + 0.5 * Math.sin(v.y * 6 + v.x * 4);
  for (let i = 0; i < p.count; i += 3) {
    let h = 0;
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(p, i + k).normalize();
      const e = hoehe(v);
      h += e / 3;
      v.multiplyScalar(r * (1 + Math.max(0, e) * 0.035));
      p.setXYZ(i + k, v.x, v.y, v.z);
    }
    const w = c[h < -0.35 ? 0 : h < 0.1 ? 1 : h < 0.65 ? 2 : 3];
    for (let k = 0; k < 3; k++) w.toArray(f, (i + k) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(f, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
}
export function ring(r1, r2, farben) {
  const g = new THREE.Group();
  farben.forEach((f, i) => {
    const a = r1 + ((r2 - r1) * i) / farben.length,
      b = r1 + ((r2 - r1) * (i + 0.8)) / farben.length;
    const n = new THREE.Mesh(
      new THREE.RingGeometry(a, b, 64),
      new THREE.MeshStandardMaterial({ color: f, side: THREE.DoubleSide, transparent: true, opacity: 0.8, roughness: 0.9 }),
    );
    g.add(n);
  });
  return g;
}
export function rakete() {
  const r = gruppe(
    netz(
      new THREE.LatheGeometry(
        [
          [0.001, 1],
          [0.16, 0.75],
          [0.27, 0.35],
          [0.3, -0.1],
          [0.2, -0.6],
          [0.001, -0.6],
        ].map(([a, b]) => new THREE.Vector2(a, b)),
        12,
      ),
      M.creme,
    ),
    netz(rohr(0.17, 0.02, 0.28, 12), M.rot, 0, 0.88, 0),
    netz(rohr(0.14, 0.2, 0.18, 10), M.dunkel, 0, -0.68, 0),
    netz(rohr(0.12, 0.12, 0.08, 14), M.blau, 0, 0.3, 0.26, Math.PI / 2),
    netz(new THREE.TorusGeometry(0.12, 0.03, 6, 14), M.gelb, 0, 0.3, 0.3),
  );
  for (let i = 0; i < 3; i++) {
    const f = netz(kasten(0.06, 0.45, 0.34, 0.03), M.rot);
    const a = (i * Math.PI * 2) / 3;
    f.position.set(Math.sin(a) * 0.32, -0.5, Math.cos(a) * 0.32);
    f.rotation.y = a;
    r.add(f);
  }
  return r;
}
/** Bergbau-Basis links unten: Fels, Kuppel, Antenne, Lampen, Kisten, Bär mit Helm. */
export function basis() {
  const g = new THREE.Group(),
    f = fels(1, 1);
  f.scale.set(2.6, 1.25, 1.6);
  f.position.y = -1.1;
  g.add(f);
  const f2 = fels(2, 0.7);
  f2.position.set(1.8, -0.9, 0.7);
  g.add(f2);
  g.add(
    netz(rohr(0.62, 0.7, 0.3, 12), M.creme, -0.7, 0.12, 0),
    netz(new THREE.SphereGeometry(0.56, 14, 8, 0, 7, 0, Math.PI / 2), M.blau, -0.7, 0.26, 0),
    netz(kasten(0.3, 0.42, 0.16, 0.05), M.rot, -0.7, 0.16, 0.62),
    netz(new THREE.SphereGeometry(0.1, 8, 6), M.licht, -0.7, 0.86, 0),
  );
  for (const a of [-0.9, 0.9])
    g.add(netz(rohr(0.1, 0.1, 0.05, 10), M.licht, -0.7 + Math.sin(a) * 0.5, 0.42, Math.cos(a) * 0.42, Math.PI / 2 - 0.4, 0, 0));
  g.add(
    netz(rohr(0.03, 0.05, 1.5, 6), M.metall, -1.55, 0.6, -0.2),
    netz(new THREE.SphereGeometry(0.34, 12, 6, 0, 7, 0, 1.1), M.creme, -1.55, 1.42, -0.2, 2.4, 0, 0.5),
  );
  for (const [x, y, z] of [
    [0.35, 0.18, 0.35],
    [0.62, 0.12, 0.05],
    [0.48, 0.46, 0.2],
  ])
    g.add(netz(kasten(0.3, 0.3, 0.3, 0.04), y > 0.4 ? M.gelb : M.schnauze, x, y, z, 0, x * 3));
  const b = baer(),
    h = helm(0.56);
  b.position.set(1.15, 0.02, 0.6);
  h.position.y = 1.1;
  b.add(h);
  g.add(b);
  g.userData.baer = b;
  for (let i = 0; i < 3; i++) {
    const k = netz(KRISTALLE[i], ZIER);
    k.position.set(-0.1 + i * 0.28, 0.12 - i * 0.05, 0.95);
    k.scale.setScalar(0.5);
    g.add(k);
  }
  return g;
}
/** Landeplatz rechts unten mit Rakete */
export function landeplatz() {
  const g = new THREE.Group(),
    f = fels(3, 1);
  f.scale.set(2.4, 1.2, 1.6);
  f.position.y = -1.15;
  g.add(f);
  g.add(netz(rohr(0.95, 1.05, 0.16, 16), M.metall, 0, 0.02, 0), netz(new THREE.TorusGeometry(0.78, 0.04, 6, 28), M.gelb, 0, 0.11, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) g.add(netz(new THREE.SphereGeometry(0.06, 6, 5), M.licht, Math.sin(i * 1.05) * 0.92, 0.14, Math.cos(i * 1.05) * 0.92));
  const r = rakete();
  r.position.y = 1;
  r.scale.setScalar(1.05);
  g.add(r);
  const f2 = fels(4, 0.55);
  f2.position.set(-1.6, -0.6, 0.6);
  g.add(f2);
  return g;
}
export function satellit() {
  const g = gruppe(netz(kasten(0.4, 0.4, 0.5, 0.06), M.creme), netz(new THREE.SphereGeometry(0.2, 10, 5, 0, 7, 0, 1.2), M.rot, 0, 0.35, 0, Math.PI));
  for (const s of [-1, 1]) {
    g.add(netz(rohr(0.03, 0.03, 0.3, 5), M.metall, s * 0.32, 0, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 2; i++) g.add(netz(kasten(0.42, 0.42, 0.04, 0.02), M.blau, s * (0.68 + i * 0.46), 0, 0));
  }
  return g;
}
/** Fasst alle festen Körper einer Gruppe je Material zusammen: viel weniger Zeichenaufrufe. Was sich bewegt, steht in "lose". */
export function verschmelze(g, lose = []) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(),
    nach = new Map(),
    weg = [];
  const los = (n) => {
    for (let p = n; p && p !== g; p = p.parent) if (lose.includes(p)) return true;
    return false;
  };
  g.traverse((n) => {
    if (!n.isMesh || n.isInstancedMesh || n.material.transparent || los(n)) return;
    weg.push(n);
    let q = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone();
    q.applyMatrix4(inv.clone().multiply(n.matrixWorld));
    for (const a of Object.keys(q.attributes)) if (a !== "position" && a !== "normal") q.deleteAttribute(a);
    const k = n.material;
    if (!nach.has(k)) nach.set(k, []);
    nach.get(k).push(q);
  });
  weg.forEach((n) => n.removeFromParent());
  for (const [mat, l] of nach) g.add(netz(mergeGeometries(l), mat));
  return g;
}
const stab = (a, b, d, mat) => {
  // Balken von a nach b
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),
    n = netz(new THREE.BoxGeometry(d, v.length(), d), mat);
  n.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  return n;
};
/** Gerüst, das die Tafel hält: zwei Gittermasten, oben ein Träger mit Lampen, unten ein Holzsteg. */
export function geruest(b, h, tief) {
  const g = new THREE.Group(),
    v = -0.2,
    z = -0.85;
  for (const s of [-1, 1]) {
    const x = s * b,
      m = M.blau;
    for (const t of [v, z]) g.add(stab([x, -tief, t], [x, h + 0.35, t], 0.17, m));
    for (let y = -tief, i = 0; y < h; y += 0.85, i++)
      g.add(stab([x, y, i % 2 ? v : z], [x, y + 0.85, i % 2 ? z : v], 0.07, M.metall), stab([x, y, v], [x, y, z], 0.08, M.metall));
    g.add(
      netz(kasten(0.55, 0.5, 1, 0.08), M.dunkel, x, h + 0.2, -0.5),
      netz(new THREE.SphereGeometry(0.11, 10, 8), M.licht, x, h + 0.5, -0.3),
      netz(kasten(0.9, 0.35, 1.5, 0.08), M.metall, x, -tief, -0.5),
    );
    for (const y of [-3.6, 0, 3.6])
      g.add(netz(kasten(0.3, 0.42, 0.24, 0.05), M.metall, x, y, v + 0.08), netz(new THREE.SphereGeometry(0.07, 8, 6), M.licht, x, y, v + 0.22));
  }
  for (const t of [v, z]) g.add(stab([-b, h + 0.3, t], [b, h + 0.3, t], 0.15, M.blau));
  for (let x = -b, i = 0; x < b - 0.1; x += b / 10, i++) g.add(stab([x, h + 0.3, i % 2 ? v : z], [x + b / 10, h + 0.3, i % 2 ? z : v], 0.07, M.holz));
  for (let i = 0; i <= 12; i++) {
    const x = -b + 0.5 + (i * (2 * b - 1)) / 12;
    if (Math.abs(x) > 0.4)
      g.add(netz(rohr(0.025, 0.025, 0.12, 5), M.dunkel, x, h + 0.2, -0.1), netz(new THREE.SphereGeometry(0.075, 8, 6), M.licht, x, h + 0.1, -0.1));
  }
  for (let i = 0; i < 27; i++)
    g.add(netz(kasten((2 * b) / 27 - 0.05, 0.16, 0.95, 0.03), i % 4 === 1 ? M.dunkelholz : M.holz, -b + ((i + 0.5) * 2 * b) / 27, -h - 0.2, -0.45));
  for (const x of [-b * 0.55, b * 0.55])
    g.add(
      stab([x, -h - 0.3, -0.6], [x, -tief, -0.6], 0.14, M.dunkelholz),
      stab([x - 0.9, -h - 0.3, -0.6], [x, -h - 1.1, -0.6], 0.08, M.holz),
      stab([x + 0.9, -h - 0.3, -0.6], [x, -h - 1.1, -0.6], 0.08, M.holz),
    );
  return verschmelze(g);
}
/** Mondboden mit Felsen, leuchtenden Kristallen, Gleis und Lampen. Oberfläche bei y = 0, vorn eine Abbruchkante. */
export function boden() {
  const g = new THREE.Group(),
    NX = 74,
    NZ = 16,
    pos = [],
    idx = [],
    rnd = (
      (a) => () =>
        (a = (a * 16807) % 2147483647) / 2147483647
    )(4711);
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const t = j / NZ,
        x = -23 + (46 * i) / NX,
        vorn = t > 0.75 ? (t - 0.75) / 0.25 : 0,
        z = -9 + Math.min(1, t / 0.75) * 11.5 + vorn * 0.7,
        rau = Math.sin(x * 1.3 + z) * 0.12 + Math.sin(x * 0.45 - z * 0.9) * 0.2 + (rnd() - 0.5) * 0.26;
      const gleis = Math.abs(z - 0.7) < 1 ? 0.15 : 1,
        berg = Math.max(0, Math.abs(x) - 7.5) * 0.3 * Math.max(0, (-z - 2) / 7);
      pos.push(x + (rnd() - 0.5) * 0.3, rau * gleis + berg - vorn * 7 - (j === 0 ? 3 : 0), z + (rnd() - 0.5) * 0.25);
    }
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i,
        b = a + 1,
        c = a + NX + 1,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  const f = [],
    toene = [0x80607c, 0x94697a, 0xa87c7c, 0x6c5580, 0x8a6478].map((c) => new THREE.Color(c)),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const hoch = p.getY(i),
      c = toene[hoch < -1.2 ? 3 : (rnd() * 5) | 0].clone();
    if (hoch < -1.2) c.multiplyScalar(0.55 + rnd() * 0.2);
    for (let k = 0; k < 3; k++) f.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(f, 3));
  const land = netz(geo, std(0xffffff, { vertexColors: true, roughness: 0.95 }));
  land.castShadow = false;
  g.add(land);
  const rest = new THREE.Group();
  g.add(rest);
  for (let i = 0; i < 74; i++) {
    const x = (rnd() - 0.5) * 42,
      z = i < 30 ? -8 + rnd() * 3 : -5 + rnd() * 7,
      r = i < 30 ? 0.6 + rnd() * 1.5 : 0.1 + rnd() * 0.42;
    if (Math.abs(z - 0.7) < 0.75 + r) continue;
    const n = fels(i, r);
    n.position.set(x, r * 0.2 + (i < 30 ? Math.max(0, Math.abs(x) - 7) * 0.2 : 0), z);
    n.rotation.set(rnd() * 3, rnd() * 6, 0);
    n.scale.y *= 0.8;
    rest.add(n);
  }
  for (let i = 0; i < 16; i++) {
    const x = (rnd() - 0.5) * 38,
      z = i % 2 ? -4.5 + rnd() * 3.4 : 1.7 + rnd() * 0.5,
      k = netz(KRISTALLE[i % 3], ZIER);
    k.position.set(x, 0.25, z);
    k.scale.setScalar(0.7 + rnd() * 0.9);
    k.rotation.set((rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4);
    rest.add(k);
  }
  for (const z of [0.42, 0.98]) rest.add(netz(new THREE.BoxGeometry(46, 0.07, 0.07), M.metall, 0, 0.26, z));
  for (let x = -22; x < 22; x += 0.62)
    rest.add(netz(kasten(0.24, 0.09, 1, 0.02), rnd() < 0.3 ? M.dunkelholz : M.holz, x, 0.18, 0.7, 0, (rnd() - 0.5) * 0.1));
  for (let x = -19; x < 20; x += 3.8) {
    rest.add(
      stab([x, 0, -0.75], [x, 1.15, -0.75], 0.07, M.dunkel),
      stab([x, 1.1, -0.75], [x + 0.32, 1.1, -0.75], 0.05, M.dunkel),
      netz(new THREE.SphereGeometry(0.11, 8, 6), M.licht, x + 0.32, 0.98, -0.75),
    );
    const s = schein(0xffb45a, 1.3, 0.5);
    s.position.set(x + 0.32, 0.98, -0.65);
    s.renderOrder = -4;
    g.add(s);
  }
  for (const [x, z, n] of [
    [-7.6, 1.6, 3],
    [7.4, -1.6, 4],
    [3.1, -2, 3],
    [-3.4, -2.2, 2],
    [11.5, 0, 3],
  ])
    for (let i = 0; i < n; i++)
      rest.add(
        netz(
          kasten(0.46, 0.46, 0.46, 0.05),
          [M.holz, M.gelb, M.schnauze, M.rot][(i + n) % 4],
          x + (i % 3) * 0.5,
          0.3 + (i === 3 ? 0.46 : 0),
          z + (i % 2) * 0.15,
          0,
          i * 0.7,
        ),
      );
  verschmelze(rest);
  return g;
}
/** Lorenzug: hier landen die eingesammelten Kristalle. */
export function loren() {
  const g = new THREE.Group();
  g.userData.wagen = [];
  for (let w = 0; w < 3; w++) {
    const c = new THREE.Group();
    c.position.x = w * 1.5;
    const k = rohr(0.62, 0.44, 0.52, 4);
    k.rotateY(Math.PI / 4);
    k.scale(1.1, 1, 0.72);
    c.add(
      netz(k, [M.rot, M.gelb, M.blau][w], 0, 0.55, 0),
      netz(kasten(1.1, 0.1, 0.72, 0.03), M.dunkel, 0, 0.27, 0),
      netz(kasten(1.04, 0.07, 0.7, 0.03), M.creme, 0, 0.82, 0),
    );
    for (const x of [-0.32, 0.32]) for (const z of [-0.3, 0.3]) c.add(netz(rohr(0.14, 0.14, 0.08, 12), M.metall, x, 0.14, z, Math.PI / 2));
    if (w) c.add(netz(kasten(0.45, 0.07, 0.07, 0.02), M.dunkel, -0.75, 0.27, 0));
    verschmelze(c);
    g.add(c);
    g.userData.wagen.push(c);
  }
  g.userData.ladung = KMAT.map((m, i) => {
    const n = new THREE.InstancedMesh(KRISTALLE[i], m, 24);
    n.count = 0;
    n.frustumCulled = false;
    n.castShadow = true;
    g.add(n);
    return n;
  });
  return g;
}
/** Förderturm mit drehendem Seilrad */
export function foerderturm(h) {
  const g = new THREE.Group();
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    g.add(stab([x * 1.15, 0, z * 0.9], [x * 0.5, h, z * 0.4], 0.17, M.rot));
  for (let i = 0; i < 6; i++) {
    const t = i / 6,
      u = (i + 1) / 6,
      a = 1.15 - 0.65 * t,
      b = 1.15 - 0.65 * u;
    g.add(
      stab([-a, h * t, 0.75 - t * 0.4], [b, h * u, 0.75 - u * 0.4], 0.08, M.creme),
      stab([a, h * t, 0.75 - t * 0.4], [-b, h * u, 0.75 - u * 0.4], 0.08, M.creme),
      stab([-b, h * u, 0.78 - u * 0.4], [b, h * u, 0.78 - u * 0.4], 0.11, M.gelb),
    );
  }
  g.add(
    netz(kasten(1.7, 0.2, 1.2, 0.05), M.holz, 0, h, 0),
    netz(new THREE.ConeGeometry(1.35, 0.7, 4), M.blau, 0, h + 2.2, 0, 0, Math.PI / 4),
    netz(new THREE.SphereGeometry(0.14, 8, 6), M.licht, 0, h + 2.65, 0),
  );
  for (const x of [-0.7, 0.7]) g.add(stab([x, h, 0], [x, h + 1.9, 0], 0.12, M.metall));
  const rad = new THREE.Group();
  rad.position.set(0, h + 0.95, 0.35);
  rad.add(netz(new THREE.TorusGeometry(0.72, 0.09, 6, 22), M.gelb));
  for (let i = 0; i < 6; i++) rad.add(netz(new THREE.BoxGeometry(0.07, 1.4, 0.07), M.dunkel, 0, 0, 0, 0, 0, (i * Math.PI) / 6));
  g.add(rad);
  verschmelze(rad);
  verschmelze(g, [rad]);
  g.userData.rad = rad;
  return g;
}
export { STEINE, FELSEN, KRISTALLE };
