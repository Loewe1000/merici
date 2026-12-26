// Der Bär im Raumanzug: runde Formen, glatte Flächen. Steht mit den Stiefeln auf y = 0 und ist etwa 1,5 hoch.
import * as THREE from "three";
import { verschmelze } from "./teile.js";

const glatt = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...o });
const FELL = glatt(0x8a5230),
  INNEN = glatt(0xc98f6a),
  HELL = glatt(0xe9c9a0),
  NASE = glatt(0x2a1a1c, { roughness: 0.3 }),
  AUGE = glatt(0x1a1216, { roughness: 0.15 }),
  GLANZ = new THREE.MeshBasicMaterial({ color: 0xffffff }),
  STIEFEL = glatt(0x4a3f63),
  KRAGEN = glatt(0xd8cfd6, { roughness: 0.4, metalness: 0.35 }),
  RUCKSACK = glatt(0x7a7298);
const kugel = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const n = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
  n.position.set(x, y, z);
  n.scale.set(sx, sy, sz);
  n.castShadow = true;
  return n;
};
const kapsel = (r, l, mat, x, y, z, rz = 0) => {
  const n = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 16), mat);
  n.position.set(x, y, z);
  n.rotation.z = rz;
  n.castShadow = true;
  return n;
};
const gruppe = (...k) => new THREE.Group().add(...k);

/** anzug: Farbe. sitzt: ohne Beine und Rucksack (Pilot in der Kanone) */
export function baer({ anzug = 0xb8566a, sitzt = false } = {}) {
  const stoff = glatt(anzug),
    kopf = gruppe(
      kugel(0.4, FELL, 0, 0, 0, 1.06, 0.96, 0.96),
      kugel(0.21, HELL, 0, -0.12, 0.29, 1.15, 0.82, 0.8),
      kugel(0.075, NASE, 0, -0.03, 0.455, 1.3, 0.85, 0.8),
      ...[-1, 1].flatMap((s) => [
        kugel(0.14, FELL, s * 0.31, 0.31, -0.02, 1, 1, 0.7),
        kugel(0.085, INNEN, s * 0.31, 0.31, 0.065, 1, 1, 0.5),
        kugel(0.062, AUGE, s * 0.155, 0.08, 0.35, 0.95, 1.2, 0.7),
        kugel(0.02, GLANZ, s * 0.155 + 0.022, 0.115, 0.39),
      ]),
    );
  // Mund: ein kleiner Bogen unter der Nase
  const mund = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 16, Math.PI), NASE);
  mund.position.set(0, -0.15, 0.452);
  mund.rotation.set(0.35, 0, Math.PI);
  kopf.add(mund);
  verschmelze(kopf, [mund]);
  const lider = [-1, 1].map((s) => {
    const l = kugel(0.075, FELL, s * 0.155, 0.08, 0.345, 1, 1.15, 0.85);
    l.visible = false;
    kopf.add(l);
    return l;
  });
  kopf.position.y = 1.08;
  const rumpf = gruppe(
    kugel(0.31, stoff, 0, 0.52, 0, 1, 1.05, 0.88),
    kugel(0.12, KRAGEN, 0, 0.56, 0.24, 1, 0.8, 0.4),
    ...(sitzt ? [] : [kugel(0.24, RUCKSACK, 0, 0.6, -0.27, 1, 1.15, 0.7)]),
  );
  const kragen = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 10, 28), KRAGEN);
  kragen.position.y = 0.79;
  kragen.rotation.x = Math.PI / 2;
  rumpf.add(kragen);
  if (!sitzt)
    for (const s of [-1, 1]) rumpf.add(kapsel(0.11, 0.1, stoff, s * 0.14, 0.22, 0), kugel(0.13, STIEFEL, s * 0.15, 0.08, 0.05, 0.95, 0.65, 1.25));
  verschmelze(rumpf);
  const arme = [-1, 1].map((s) => {
    const a = gruppe(kapsel(0.09, 0.2, stoff, 0, -0.13, 0), kugel(0.1, FELL, 0, -0.32, 0.01));
    a.position.set(s * 0.27, 0.68, 0.02);
    verschmelze(a);
    return a;
  });
  const g = gruppe(rumpf, kopf, ...arme);
  /** freude: −1 (traurig) bis 1 (jubelt) */
  g.userData.bewege = (zeit, freude, blick = 0) => {
    const f = Math.max(0, freude),
      t = Math.max(0, -freude);
    g.userData.hoch = Math.abs(Math.sin(zeit * 9)) * 0.22 * f;
    rumpf.scale.set(1, 1 + Math.sin(zeit * 2) * 0.012, 1);
    kopf.rotation.set(t * 0.42 - f * 0.12, blick + Math.sin(zeit * 0.7) * 0.16 * (1 - t), Math.sin(zeit * 9) * 0.08 * f);
    kopf.position.y = 1.08 + Math.sin(zeit * 2) * 0.008 - t * 0.05;
    arme.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.32 + f * (2.1 + Math.sin(zeit * 13) * 0.3) - t * 0.22)));
    mund.rotation.z = t > 0.3 ? 0 : Math.PI;
    mund.position.y = t > 0.3 ? -0.22 : -0.15;
    const zu = zeit % 4.3 < 0.13;
    lider.forEach((l) => (l.visible = zu));
  };
  return g;
}
export function helm(r) {
  // Glas, das nur am Rand und an einem Lichtfleck zu sehen ist, das Gesicht bleibt klar
  const n = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 24),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 n; varying vec3 v;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = -normalize(p.xyz);
          gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 n; varying vec3 v;
        void main() { float rand = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.2);
          float licht = smoothstep(0.955, 0.985, dot(normalize(n), normalize(vec3(-0.5, 0.62, 0.6))));
          gl_FragColor = vec4(0.82, 0.92, 1.0, 0.05 + 0.6 * rand + 0.5 * licht); }`,
    }),
  );
  n.renderOrder = -4;
  return n;
}
