// Koffer, Käse, Socken und Duftwolken eines Laufs: alles vorab gebaut, je Art ein Netz mit vielen Kopien.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { BREIT, HOCH } from "./baender.js";

export const STUECK = 100; // so viele Koffer rollen im Bild, jeder steht für 10
const FARBEN = [0x3f8f8a, 0x4b6ea3, 0xb5483a, 0x8a5a3a, 0x6b8f4e, 0x8e6fa8, 0xd0b48a, 0xcf7f8a, 0x5c6670],
  STOFFE = [0xe4572e, 0x2e86ab, 0x7bb661, 0xf4f1e8, 0xc85c8e, 0x5b4b8a, 0x3aa6a0],
  L = 0.6, B = 0.46, H = 0.3;

function kofferNetz() {
  const b = new Bau();
  b.kasten(L, H * 0.62, B, 0xffffff, { p: [0, H * 0.31, 0] });
  b.kasten(L - 0.05, 0.012, B - 0.05, 0x3a2f2b, { p: [0, H * 0.625, 0] });
  for (const x of [-1, 1]) {
    b.kasten(0.07, H * 0.64, 0.07, 0x9a8468, { p: [(L / 2 - 0.025) * x, H * 0.31, B / 2 - 0.02] });
    b.kasten(0.07, H * 0.64, 0.07, 0x9a8468, { p: [(L / 2 - 0.025) * x, H * 0.31, -B / 2 + 0.02] });
    b.kasten(0.05, 0.07, 0.03, 0xf0d28a, { p: [0.16 * x, H * 0.58, B / 2 + 0.01] });
  }
  b.ring(0.075, 0.018, 0x4a3a30, { p: [0, H * 0.42, B / 2 + 0.01], r: [0.5, 0, 0], bogen: Math.PI * 2, n: 12, m: 5 });
  return b;
}
function deckelNetz() {
  const b = new Bau();
  b.kasten(L, H * 0.38, B, 0xffffff, { p: [0, H * 0.19, B / 2] });
  b.kasten(L + 0.012, H * 0.4, 0.07, 0x9a8468, { p: [0, H * 0.19, B / 2] });
  for (const x of [-1, 1]) for (const z of [0.03, B - 0.03]) b.kasten(0.075, H * 0.4, 0.075, 0x9a8468, { p: [(L / 2 - 0.025) * x, H * 0.19, z] });
  return b;
}
function kaeseNetz() {
  const s = new THREE.Shape();
  s.moveTo(-0.24, -0.15);
  s.lineTo(0.26, 0);
  s.lineTo(-0.24, 0.15);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.17, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }),
    b = new Bau();
  b.dazu(g, 0xffc83d, { r: [-Math.PI / 2, 0, 0] });
  b.kasten(0.02, 0.175, 0.3, 0xe39a2b, { p: [-0.255, 0.085, 0] });
  for (const [x, y, z, r] of [[-0.12, 0.185, 0.03, 0.045], [0.04, 0.185, -0.02, 0.03], [-0.02, 0.1, 0.085, 0.032],
    [-0.15, 0.07, 0.125, 0.03]]) b.kugel(r, 0xd98a1f, { p: [x, y, z], s: [1, z > 0.05 ? 1 : 0.35, z > 0.05 ? 0.35 : 1], n: 10, m: 7 });
  return b;
}
function socke() {
  const b = new Bau();
  b.stange([0, 0, -0.17], [0, 0, 0.05], 0.062, 0xffffff, { n: 9 });
  b.kugel(0.064, 0xffffff, { p: [0, 0, 0.055], n: 10, m: 8 });
  b.stange([0, 0, 0.055], [0.15, 0, 0.09], 0.058, 0xffffff, { n: 9 });
  b.kugel(0.058, 0x6b5a50, { p: [0.155, 0, 0.09], n: 10, m: 8 });
  b.rolle(0.068, 0.068, 0.05, 0x6b5a50, { p: [0, 0, -0.16], r: [Math.PI / 2, 0, 0], n: 10 });
  return b;
}
function hose() {
  const b = new Bau();
  b.kasten(0.32, 0.07, 0.13, 0xffffff, { p: [0, 0, -0.08] });
  for (const s of [-1, 1]) b.kasten(0.145, 0.07, 0.17, 0xffffff, { p: [0.088 * s, 0, 0.06], r: [0, 0.12 * s, 0] });
  b.kasten(0.33, 0.075, 0.035, 0xf4f1e8, { p: [0, 0, -0.14] });
  return b;
}

export function baueLadung(szene) {
  const g = new THREE.Group(),
    viele = (bau, n, stoffe = stoff, schatten = true) => {
      const einzeln = bau.netz(),
        i = new THREE.InstancedMesh(einzeln.geometry, stoffe, n);
      i.castShadow = schatten;
      i.receiveShadow = true;
      i.frustumCulled = false;
      i.count = n;
      g.add(i);
      return i;
    },
    gelb = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0xffa800, emissiveIntensity: 0.34 }),
    duft = new THREE.MeshStandardMaterial({ color: 0xc3cf5a, transparent: true, opacity: 0.62, roughness: 1, depthWrite: false }),
    koffer = viele(kofferNetz(), STUECK),
    deckel = viele(deckelNetz(), STUECK),
    kaese = viele(kaeseNetz(), STUECK, gelb),
    socken = viele(socke(), STUECK),
    hosen = viele(hose(), STUECK),
    wolken = viele(new Bau().kugel(0.2, 0xffffff, { n: 12, m: 9 }), STUECK * 3, duft, false),
    farbe = new THREE.Color(),
    d = new THREE.Object3D(),
    WEG = new THREE.Matrix4().makeScale(0, 0, 0),
    alles = [koffer, deckel, kaese, socken, hosen, wolken];
  wolken.receiveShadow = false;
  for (let i = 0; i < STUECK; i++) {
    koffer.setColorAt(i, farbe.set(FARBEN[(i * 7) % FARBEN.length]));
    deckel.setColorAt(i, farbe);
    socken.setColorAt(i, farbe.set(STOFFE[(i * 5) % STOFFE.length]));
    hosen.setColorAt(i, farbe.set(STOFFE[(i * 3 + 2) % STOFFE.length]));
  }
  szene.add(g);
  const setz = (netz, i, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
      d.position.set(x, y, z);
      d.rotation.set(rx, ry, rz);
      d.scale.setScalar(s);
      d.updateMatrix();
      netz.setMatrixAt(i, d.matrix);
    },
    neu = () => alles.forEach((n) => (n.instanceMatrix.needsUpdate = true));
  function leere() {
    for (const n of alles) {
      for (let i = 0; i < n.count; i++) n.setMatrixAt(i, WEG);
      n.visible = false; // spart Zeichenarbeit, solange nichts rollt
    }
    neu();
  }
  leere();
  let flug = [];
  return {
    g,
    leere: () => ((flug = []), leere()),
    /** Koffer i liegt bei s auf dem Weg, Spur −1 oder 1, Deckel offen (0 bis 1) */
    lege(i, weg, s, spur, offen) {
      koffer.visible = deckel.visible = true;
      const [x, z, dx, dz] = weg.punkt(s),
        q = spur * BREIT * 0.235,
        px = x - dz * q,
        pz = z + dx * q,
        ry = -Math.atan2(dz, dx) + (((i * 37) % 11) - 5) * 0.02;
      setz(koffer, i, px, HOCH + 0.005, pz, 0, ry, 0);
      // Deckel hängt an der hinteren Kante
      const hx = -Math.sin(ry) * (B / 2), hz = -Math.cos(ry) * (B / 2);
      d.rotation.order = "YXZ";
      setz(deckel, i, px + hx, HOCH + 0.005 + H * 0.63, pz + hz, -offen * 1.95, ry, 0);
      d.rotation.order = "XYZ";
      return [px, pz];
    },
    weg(i) {
      koffer.setMatrixAt(i, WEG);
      deckel.setMatrixAt(i, WEG);
    },
    /** Käse oder Kleidung springt aus Koffer i im Bogen zum Ziel und bleibt dort liegen */
    wirf(i, istKaese, von, ziel, hoch) {
      const netz = istKaese ? kaese : i % 3 ? socken : hosen;
      netz.visible = true;
      flug.push({ i, netz, von, ziel, hoch, t: 0, istKaese });
    },
    duft(i, x, y, z, t, staerke) {
      if (staerke > 0) wolken.visible = true;
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        if (staerke <= 0) wolken.setMatrixAt(j, WEG);
        else setz(wolken, j, x - 0.16 - k * 0.27, y + 0.3 + Math.sin(t * 5 + k * 1.3 + i) * 0.09 + k * 0.05, z + Math.cos(t * 3 + k) * 0.05, 0, 0,
          0, staerke * (1.05 - k * 0.24));
      }
    },
    tick(dt) {
      for (const f of flug) {
        if (f.t >= 1) continue;
        f.t = Math.min(1, f.t + dt / 0.62);
        const k = f.t,
          m = (a) => f.von[a] + (f.ziel[a] - f.von[a]) * k,
          dreh = (1 - k) * 7;
        setz(f.netz, f.i, m(0), m(1) + f.hoch * 4 * k * (1 - k), m(2), f.ziel[4] ?? 0 + dreh, f.ziel[3] + dreh * 0.7, f.istKaese ? 0 : dreh,
          f.istKaese ? 1 : 1.15);
      }
    },
    neu,
    beende() {
      for (const n of alles) (n.geometry.dispose(), n.dispose());
      gelb.dispose();
      duft.dispose();
      g.removeFromParent();
    },
  };
}
