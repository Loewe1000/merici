// Das Holzrad: breiter Reifen, Speichen hinten, vorn offen, innen läuft der Hamster. Alle 30° eine Speiche.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const PI = Math.PI,
  DICK = 0.075,
  BREIT = 0.86;
export const INNEN = DICK + 0.02; // so hoch über der Straße läuft der Hamster

function form(r) {
  const b = new Bau(),
    h = BREIT / 2,
    n = Math.round(48 + r * 30),
    profil = (punkte, farbe) => b.dazu(new THREE.LatheGeometry(punkte.map((p) => new THREE.Vector2(...p)), n), farbe, { r: [PI / 2, 0, 0] });
  profil([[r - DICK, -h], [r - 0.015, -h], [r, -h + 0.03], [r, h - 0.03], [r - 0.015, h], [r - DICK, h]], 0x8a5a36);
  profil([[r - DICK, h], [r - DICK, -h]], 0xe0b67c); // Lauffläche innen
  for (const z of [-h + 0.02, h - 0.02]) b.ring(r - DICK / 2 - 0.004, 0.044, 0xb87a45, { p: [0, 0, z], n, m: 8 });
  // Leisten zum Laufen
  const leisten = Math.max(12, Math.round((2 * PI * r) / 0.26));
  for (let i = 0; i < leisten; i++) {
    const w = (i / leisten) * 2 * PI;
    b.kasten(0.035, 0.022, BREIT - 0.1, 0xb98650, { p: [Math.sin(w) * (r - DICK - 0.008), -Math.cos(w) * (r - DICK - 0.008), 0], r: [0, 0, w] });
  }
  // Speichen und Nabe hinten
  const d = 0.022 + r * 0.012;
  for (let i = 0; i < 12; i++) {
    const w = (i * PI) / 6;
    b.stange([0, 0, -h + 0.06], [Math.sin(w) * (r - DICK), -Math.cos(w) * (r - DICK), -h + 0.06], d, 0xd29a5c, { n: 8 });
  }
  b.rolle(0.07 + r * 0.04, 0.07 + r * 0.04, 0.12, 0x7a4d2d, { p: [0, 0, -h + 0.08], r: [PI / 2, 0, 0], n: 20 });
  b.kugel(0.03 + r * 0.012, 0xe8c46a, { p: [0, 0, -h + 0.15], n: 12, m: 8 });
  return b.netz();
}

export function baueRad() {
  const g = new THREE.Group(),
    dreh = new THREE.Group(),
    formen = new Map();
  g.add(dreh);
  // Kleckse: dicke Tropfen auf dem Reifen
  const nass = [0, 1].map(() => new THREE.MeshStandardMaterial({ roughness: 0.18 })),
    klecks = nass.map((stoff) => {
      const k = new THREE.Group();
      for (const [x, z, a, b, c] of [[0, 0, 0.2, 0.085, 0.36], [0.05, 0.2, 0.13, 0.075, 0.2], [-0.04, -0.2, 0.14, 0.075, 0.18], [0, 0.4, 0.09, 0.05,
        0.07], [0.02, 0.43, 0.06, 0.1, 0.05]]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), stoff);
        m.position.set(x, 0, z);
        m.scale.set(a, b, c);
        m.castShadow = true;
        k.add(m);
      }
      dreh.add(k);
      return k;
    });
  let r = 0,
    nass1 = 1, // Farbe auf den Klecksen: 1 = frisch
    winkel = [];
  const rad = {
    g,
    x: 0,
    get r() {
      return r;
    },
    /** Radius: bekannte Größen liegen schon bereit */
    groesse(neu) {
      if (neu === r) return;
      r = neu;
      const k = r.toFixed(1);
      if (!formen.has(k)) {
        formen.set(k, form(r));
        dreh.add(formen.get(k));
      }
      for (const [n, m] of formen) m.visible = n === k;
      rad.setze(winkel);
      rad.stelle(rad.x);
    },
    setze(ws, farbe) {
      winkel = ws;
      klecks.forEach((k, i) => {
        k.visible = i < ws.length;
        if (farbe != null) nass[i].color.set(farbe);
        if (!k.visible) return;
        const w = (ws[i] / 180) * PI;
        k.position.set(Math.sin(w) * r, -Math.cos(w) * r, 0);
        k.rotation.z = w;
      });
    },
    /** 1 = frische Farbe, 0 = eingetrocknet */
    get nass() {
      return nass1;
    },
    frisch(k) {
      nass1 = k;
      klecks.forEach((m) => m.scale.set(1, 0.18 + 0.82 * k, 1));
    },
    /** rollt ohne zu rutschen: Drehung genau x : r, im Uhrzeigersinn */
    stelle(x) {
      rad.x = x;
      g.position.set(x, r, 0);
      dreh.rotation.z = -x / r;
      // Der Klecks wird am Boden plattgedrückt
      winkel.forEach((w, i) => {
        const p = (w / 180) * PI - x / r,
          nah = Math.cos(p) > 0 ? Math.max(0, 1 - (Math.abs(Math.sin(p)) * r) / 0.3) : 0;
        klecks[i].children.forEach((m) => (m.position.y = nah * 0.075));
      });
    },
  };
  return rad;
}
