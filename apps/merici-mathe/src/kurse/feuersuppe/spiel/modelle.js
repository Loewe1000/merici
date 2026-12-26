// Geschirr: Kupfertöpfe, Schüsseln, Kelle, Kochmütze, Suppen. Maße in Welteinheiten, Standfläche bei y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

export const SUPPE = {
  milch: { farbe: 0xfff3df, hell: 0xffffff, dunkel: 0xe9d8ba },
  mild: { farbe: 0xf2ab35, hell: 0xffd173, dunkel: 0xc97f1c },
  rot: { farbe: 0xd8472b, hell: 0xf58455, dunkel: 0x9f2a18 },
  feuer: { farbe: 0x8d1322, hell: 0xff6a24, dunkel: 0x5d0b1a },
  gast: { farbe: 0xa8a294, hell: 0xcac4b5, dunkel: 0x827c70 }, // was der Gast mitbringt
};
const dreh = (punkte, n = 48) => new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const kupfer = () => new THREE.MeshStandardMaterial({ color: 0xc9744a, roughness: 0.38, metalness: 0.5 });

/** Oberfläche einer Suppe: Leinwand mit Schlieren in den Farben der Kellen. Verrät die Schärfe nicht */
export function baueSpiegel(radius) {
  const c = document.createElement("canvas"), N = 256;
  c.width = c.height = N;
  const x = c.getContext("2d"), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 40),
    new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.7, envMapIntensity: 0.4 }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  let voll = false;
  const hex = (f) => "#" + f.toString(16).padStart(6, "0"),
    fleck = (px, py, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  return {
    m,
    leer() { voll = false; },
    /** gießt eine Kelle dieser Sorte hinein */
    dazu(sorte, k = 0) {
      const s = SUPPE[sorte];
      if (!voll) {
        x.fillStyle = hex(s.farbe);
        x.fillRect(0, 0, N, N);
        voll = true;
      }
      const a = k * 2.4 + 0.6, mx = N / 2 + Math.cos(a) * N * 0.17, my = N / 2 + Math.sin(a) * N * 0.17;
      x.save();
      x.translate(mx, my);
      x.rotate(a);
      for (let i = 0; i < 26; i++) { // Schliere als Spirale aus Flecken
        const w = i * 0.42, r = 7 + i * 2.5;
        fleck(Math.cos(w) * r, Math.sin(w) * r * 0.8, 19 - i * 0.4, hex(s.farbe));
      }
      for (let i = 0; i < 20; i++) fleck(Math.cos(i * 0.45) * (8 + i * 2.7), Math.sin(i * 0.45) * (6 + i * 2.1), 3.4 - i * 0.1, hex(s.hell));
      x.restore();
      t.needsUpdate = true;
    },
  };
}

export const TOPF = { r: 0.92, h: 1.12 };
/** Kupfertopf mit Suppe. fuelle(anteil 0 bis 1) */
export function baueTopf(sorte, stoff) {
  const g = new THREE.Group(), { r, h } = TOPF, s = SUPPE[sorte];
  const wand = new THREE.Mesh(dreh([[0, 0], [r * 0.8, 0], [r * 0.93, 0.06], [r, 0.2], [r, h - 0.05], [r + 0.07, h - 0.02], [r + 0.07, h + 0.04],
    [r - 0.04, h + 0.05],
    [r - 0.07, h - 0.03], [r - 0.07, 0.1], [0, 0.08]], 64), stoff);
  wand.castShadow = wand.receiveShadow = true;
  g.add(wand);
  for (const q of [-1, 1]) {
    const griff = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 10, 24, Math.PI), stoff);
    griff.position.set(q * (r + 0.01), h * 0.72, 0);
    griff.rotation.set(Math.PI / 2, 0, -q * Math.PI / 2);
    griff.castShadow = true;
    g.add(griff);
  }
  const sp = baueSpiegel(r - 0.07);
  for (let i = 0; i < 4; i++) sp.dazu(sorte, i);
  g.add(sp.m);
  const blasen = [], bs = new THREE.MeshStandardMaterial({ color: s.hell, roughness: 0.3 });
  if (sorte !== "milch") for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 8, 0, 7, 0, 1.6), bs);
    b.userData = { t: i * 0.37, neu: true };
    blasen.push(b);
    g.add(b);
  }
  const flammen = [];
  if (sorte === "feuer") {
    const form = dreh([[0, 0], [0.085, 0.05], [0.1, 0.13], [0.065, 0.27], [0, 0.46]], 12);
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(form, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb52e : 0xff7a1c, transparent: true, opacity: 0.92,
        toneMapped: false }));
      const a = i * 1.257 + 0.5;
      f.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      flammen.push(f);
      g.add(f);
    }
  }
  let ist = 1, soll = 1;
  return {
    g,
    oben: () => 0.16 + (h - 0.3) * ist,
    fuelle(a, sofort) { soll = a; if (sofort) ist = a; },
    bild(dt, t) {
      ist += (soll - ist) * Math.min(1, dt * 7);
      const y = 0.16 + (h - 0.3) * ist, da = ist > 0.015;
      sp.m.position.y = y;
      sp.m.visible = da;
      sp.m.rotation.z = Math.sin(t * 0.25) * 0.2;
      for (const b of blasen) {
        const u = b.userData;
        u.t += dt * 0.7;
        if (u.t > 1 || u.neu) {
          const a = Math.random() * 7, q = Math.random() * 0.6;
          b.position.set(Math.cos(a) * q, 0, Math.sin(a) * q);
          u.t %= 1;
          u.neu = false;
        }
        b.visible = da;
        b.position.y = y - 0.01;
        b.scale.setScalar(u.t < 0.85 ? u.t * 1.1 + 0.01 : 0.01);
      }
      flammen.forEach((f, i) => {
        f.visible = da;
        f.position.y = y - 0.02;
        f.scale.set(1, 0.75 + Math.sin(t * 9 + i * 2.1) * 0.28 + Math.sin(t * 15 + i) * 0.12, 1);
        f.rotation.z = Math.sin(t * 7 + i) * 0.12;
      });
    },
  };
}

/** Schüssel, je nach Fassungsvermögen verschieden groß */
export function baueSchuessel(ml, farbe) {
  const g = new THREE.Group(), r = 0.36 + 0.5 * Math.sqrt(ml / 500), h = 0.3 + r * 0.42;
  const f = new THREE.Color(farbe), rand = new THREE.Color(0xfff5e2), innen = new THREE.Color(0xe9d5ae);
  const geo = dreh([[0, 0], [r * 0.5, 0], [r * 0.52, 0.07], [r * 0.78, h * 0.35], [r * 0.95, h * 0.72], [r, h], [r + 0.02, h + 0.04],
    [r - 0.04, h + 0.05], [r * 0.9, h * 0.72],
    [r * 0.72, h * 0.38], [r * 0.4, 0.12], [0, 0.1]], 64);
  const n = geo.attributes.position, col = new Float32Array(n.count * 3), c = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const p = i % 12; // zwölf Punkte je Schnitt, ab dem achten innen: So sieht man, wenn sie leer ist
    c.copy(p > 7 ? innen : n.getY(i) > h * 0.7 ? rand : f).toArray(col, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }));
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  const sp = baueSpiegel(1);
  g.add(sp.m);
  let ist = 0, soll = 0, zahl = 0;
  return {
    g, r, h,
    oben: () => 0.12 + (h - 0.16) * ist,
    /** Füllstand 0 bis 1 */
    stand(a) { soll = a; if (!a) (sp.leer(), (zahl = 0)); },
    dazu: (sorte) => sp.dazu(sorte, zahl++),
    /** alle Schlieren neu, nach dem Zurückschütten */
    neu(sorten) { sp.leer(); zahl = 0; for (const s of sorten) sp.dazu(s, zahl++); },
    bild(dt, t) {
      ist += (soll - ist) * Math.min(1, dt * 9);
      const y = 0.12 + (h - 0.16) * ist, k = (y / h);
      sp.m.visible = ist > 0.02;
      sp.m.position.y = y;
      sp.m.scale.setScalar(r * (k < 0.38 ? 0.4 + (k / 0.38) * 0.32 : k < 0.72 ? 0.72 + ((k - 0.38) / 0.34) * 0.18 : 0.9 + (k - 0.72) * 0.2) - 0.01);
      sp.m.rotation.z = t * 0.12;
    },
  };
}

/** Kelle: Schöpfer unten, Stiel nach oben hinten. groesse 1 = 100 ml */
const kellenform = dreh([[0, 0], [0.12, 0.012], [0.21, 0.07], [0.26, 0.17], [0.275, 0.27], [0.255, 0.27], [0.24, 0.18], [0.19, 0.09], [0.1, 0.04],
  [0, 0.03]], 32);
const kellenstoff = new THREE.MeshStandardMaterial({ color: 0xb9bdc0, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide });
export function baueKelle(sorte, groesse) {
  const g = new THREE.Group(), k = new THREE.Group(), a = new THREE.Mesh(kellenform, kellenstoff),
    st = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 1.5, 6, 10), kellenstoff),
    griff = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.42, 6, 12), new THREE.MeshStandardMaterial({ color: 0x8a5230, roughness: 0.7 })),
    inhalt = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28), new THREE.MeshStandardMaterial({ color: SUPPE[sorte].farbe, roughness: 0.3 }));
  st.position.set(0, 1.0, -0.3);
  st.rotation.x = -0.1;
  griff.position.set(0, 1.95, -0.4);
  griff.rotation.x = -0.1;
  inhalt.rotation.x = -Math.PI / 2;
  inhalt.position.y = 0.23;
  k.add(a, st, griff, inhalt);
  for (const m of [a, st, griff]) m.castShadow = true;
  k.scale.setScalar(groesse < 1 ? 0.95 : 1.25);
  g.add(k);
  return { g, voll: (ja) => (inhalt.visible = ja) };
}

/** Kochmütze auf einem Ständer. brenne() macht sie jedes Mal kürzer und schwärzer */
export function baueMuetze() {
  const g = new THREE.Group(), b = new Bau(), stoff = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), haube = new THREE.Group();
  b.rolle(0.34, 0.38, 0.08, 0x8a5230, { p: [0, 0.04, 0], n: 28 });
  b.rolle(0.055, 0.055, 0.7, 0x8a5230, { p: [0, 0.4, 0] });
  b.kugel(0.27, 0xc08a58, { p: [0, 0.78, 0], s: [1, 0.8, 1] });
  g.add(b.netz(), haube);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.34, 36), stoff);
  band.position.y = 0.17;
  haube.add(band);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, p = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), stoff);
    p.position.set(Math.cos(a) * 0.29, 0.52, Math.sin(a) * 0.29);
    p.scale.y = 1.05;
    haube.add(p);
  }
  const mitte = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16), stoff);
  mitte.position.y = 0.6;
  haube.add(mitte);
  haube.position.y = 0.76;
  haube.traverse((m) => (m.castShadow = true));
  const K = [[1, 1, 1], [0.34, 0.86, 1], [0.16, 0.62, 0.95], [0.08, 0.4, 0.9]];
  let stufe = 0, ist = [...K[0]];
  return {
    g,
    neu() { stufe = 0; },
    brenne() { stufe = Math.min(3, stufe + 1); },
    get stufe() { return stufe; },
    bild(dt) {
      ist = ist.map((x, i) => x + (K[stufe][i] - x) * Math.min(1, dt * 5));
      stoff.color.setRGB(ist[0], ist[0] * (stufe ? 0.95 : 1), ist[0] * (stufe ? 0.9 : 1));
      haube.scale.set(ist[2], ist[1], ist[2]);
      haube.rotation.z = (1 - ist[1]) * 0.35;
    },
  };
}
