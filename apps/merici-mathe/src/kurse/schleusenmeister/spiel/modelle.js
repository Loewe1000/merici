// Bauteile des Bergkanals: Becken im Schnitt, Tore mit Kurbel, Torhaus, Wasser, Hang und Berge.
// Maße in Weltlängen, D = eine Längeneinheit für 1 dm.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand, matt } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

export const HOCH = 19; // Beckenwand in dm
const STEIN = 0xb9b0a2,
  STEIN_TIEF = 0x8f877c,
  HOLZ = 0xb5713c,
  HOLZ_TIEF = 0x7d4826,
  EISEN = 0x3d4650;
export const FARBEN = { gruen: 0x3fa763, schaum: 0xf4fcfb, wasser: 0x2f9db3, tief: 0x145a78 };

/** Maße der Bühne: hochkant schmalere und höhere Becken */
export function masse(hochkant) {
  const m = hochkant ? { B: 2.2, D: 0.5 } : { B: 3, D: 0.36 };
  return { ...m, T: 0.34, Z: 2.4, H: HOCH * m.D };
}

let mauerbild = null;
/** Mauerwerk: vier Steinlagen, jede Lage ist 1 dm hoch */
function mauer() {
  mauerbild ??= leinwand(512, 512, (g, b, h) => {
    const w = wuerfel(4);
    g.fillStyle = "#8d8478";
    g.fillRect(0, 0, b, h);
    for (let l = 0; l < 4; l++) {
      const teile = 4,
        versatz = l % 2 ? b / teile / 2 : 0;
      for (let i = -1; i < teile; i++) {
        const hell = 178 + w.ganz(-9, 9),
          x = i * (b / teile) + versatz;
        g.fillStyle = `rgb(${hell + 6},${hell - 2},${hell - 18})`;
        g.beginPath();
        g.roundRect(x + 4, l * (h / 4) + 4, b / teile - 8, h / 4 - 8, 9);
        g.fill();
      }
    }
  });
  mauerbild.wrapS = mauerbild.wrapT = THREE.RepeatWrapping;
  return mauerbild;
}
function mauerflaeche(b, h, D) {
  const geo = new THREE.PlaneGeometry(b, h),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * b) / (D * 8), (uv.getY(i) * h) / (D * 4));
  const netz = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: mauer(), roughness: 0.95 }));
  netz.receiveShadow = true;
  return netz;
}

/** Wasser eines Beckens: Vorderseite, Oberfläche und helle Kante. setze(x => Höhe) */
export function wasser(x0, b, Z) {
  const N = 30,
    g = new THREE.Group(),
    band = (tief, stoff, ordnung) => {
      const geo = new THREE.PlaneGeometry(1, 1, N, 1),
        netz = new THREE.Mesh(geo, stoff);
      netz.frustumCulled = false;
      netz.renderOrder = ordnung;
      netz.receiveShadow = tief;
      g.add(netz);
      return geo.attributes.position;
    };
  const vorn = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      roughness: 0.25,
      depthWrite: false,
    }),
    oben = new THREE.MeshStandardMaterial({
      color: 0x7fd0d6,
      transparent: true,
      opacity: 0.86,
      roughness: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    kante = new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0.9, depthWrite: false });
  const o = band(true, oben, 3),
    v = band(false, vorn, 4),
    k = band(false, kante, 5);
  const hell = new THREE.Color(0x49b6c4),
    dunkel = new THREE.Color(FARBEN.tief),
    farbe = new Float32Array((N + 1) * 6);
  for (let i = 0; i <= N; i++) (hell.toArray(farbe, i * 3), dunkel.toArray(farbe, (N + 1 + i) * 3));
  g.children[1].geometry.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  return {
    gruppe: g,
    setze(hoehe) {
      for (let i = 0; i <= N; i++) {
        const x = x0 + (b * i) / N,
          y = Math.max(0.02, hoehe(i / N)),
          j = N + 1 + i;
        v.setXYZ(i, x, y, Z / 2);
        v.setXYZ(j, x, 0, Z / 2);
        o.setXYZ(i, x, y, -Z / 2);
        o.setXYZ(j, x, y, Z / 2);
        k.setXYZ(i, x, y + 0.025, Z / 2 + 0.01);
        k.setXYZ(j, x, y - 0.035, Z / 2 + 0.01);
      }
      v.needsUpdate = o.needsUpdate = k.needsUpdate = true;
    },
  };
}

/** Holztor zwischen zwei Becken mit Kurbelrad. { gruppe, heb(0..1) } */
function tor(m) {
  const gruppe = new THREE.Group(),
    tafel = new THREE.Group(),
    b = new Bau(),
    hoehe = m.H + 0.12,
    lagen = 9;
  for (let i = 0; i < lagen; i++)
    b.kasten(m.T * 0.82, hoehe / lagen - 0.03, m.Z + 0.06, i % 2 ? 0xc07c44 : HOLZ, { p: [0, (hoehe * (i + 0.5)) / lagen, 0] });
  for (const y of [0.12, 0.5, 0.88]) b.kasten(m.T, 0.12, m.Z + 0.1, EISEN, { p: [0, y * hoehe, 0] });
  tafel.add(b.netz());
  const r = new Bau();
  r.kasten(m.T + 0.24, 0.3, m.Z + 0.3, HOLZ_TIEF, { p: [0, m.H + 0.3, 0] });
  r.kasten(m.T + 0.34, 0.1, m.Z + 0.42, 0x94582f, { p: [0, m.H + 0.47, 0] });
  const rad = new Bau();
  rad.ring(0.46, 0.06, 0xd9a13b, { n: 32 });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    rad.stange([0, 0, 0], [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0], 0.035, 0xb77f26);
    rad.kugel(0.075, HOLZ_TIEF, { p: [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0], n: 12 });
  }
  const radnetz = rad.netz();
  radnetz.position.set(0, m.H + 0.62, m.Z / 2 + 0.24);
  gruppe.add(tafel, r.netz(), radnetz);
  return {
    gruppe,
    heb(k) {
      tafel.position.y = k * m.D * 2.6;
      radnetz.rotation.z = -k * 5;
    },
  };
}

/** Torhaus hinter dem Boot: zwei Flügel, Laternen, Durchfahrt. { gruppe, oeffne(0..1), lampe(an), wasserstand(y) } */
function torhaus(m, breit) {
  const gruppe = new THREE.Group(),
    b = new Bau(),
    oben = m.H + 0.95,
    z = -m.Z / 2,
    b2 = breit / 2;
  for (const s of [-1, 1]) {
    b.kasten(0.26, oben, 0.5, 0xcfc5b4, { p: [s * (b2 + 0.13), oben / 2, z - 0.14] });
    b.kasten(0.36, 0.14, 0.6, STEIN_TIEF, { p: [s * (b2 + 0.13), oben - 0.36, z - 0.12] });
    b.kasten(0.06, oben, 3.4, 0x5d6166, { p: [s * (b2 + 0.03), oben / 2, z - 2] });
  }
  b.kasten(breit + 0.52, 0.34, 0.56, 0xcfc5b4, { p: [0, oben, z - 0.14] });
  // Satteldach
  const d = b2 + 0.52,
    y = oben + 0.17,
    v = z + 0.32,
    h = z - 1.5,
    f = y + 0.95;
  b.dreiecke(
    [
      [
        [-d, y, v],
        [d, y, v],
        [0, f, v],
      ],
    ],
    0xe6d3b0,
  );
  b.dreiecke(
    [
      [
        [-d - 0.12, y - 0.1, v + 0.12],
        [0, f + 0.06, v + 0.12],
        [0, f + 0.06, h],
      ],
      [
        [-d - 0.12, y - 0.1, v + 0.12],
        [0, f + 0.06, h],
        [-d - 0.12, y - 0.1, h],
      ],
      [
        [0, f + 0.06, v + 0.12],
        [d + 0.12, y - 0.1, v + 0.12],
        [d + 0.12, y - 0.1, h],
      ],
      [
        [0, f + 0.06, v + 0.12],
        [d + 0.12, y - 0.1, h],
        [0, f + 0.06, h],
      ],
    ],
    0xa9483a,
  );
  for (const s of [-1, 1]) b.stange([s * (d + 0.12), y - 0.1, v + 0.13], [0, f + 0.06, v + 0.13], 0.06, 0x7f3129);
  b.kasten(breit, 0.1, 3.4, 0x4b5055, { p: [0, 0, z - 2] });
  gruppe.add(b.netz({ beidseitig: true }));
  const licht = new THREE.Mesh(new THREE.PlaneGeometry(breit, oben), new THREE.MeshBasicMaterial({ color: 0xffeecb, toneMapped: false, fog: false }));
  licht.position.set(0, oben / 2, z - 3.6);
  const drin = new THREE.Mesh(new THREE.PlaneGeometry(breit, 1), matt(0x3aa3b4, 0.2));
  drin.position.z = z - 0.12;
  gruppe.add(licht, drin);
  const fluegel = [-1, 1].map((s) => {
    const g = new THREE.Group(),
      t = new Bau(),
      n = 3,
      hoehe = oben - 0.16;
    for (let i = 0; i < n; i++) t.kasten(b2 / n - 0.025, hoehe, 0.1, i % 2 ? 0x8d5a38 : 0x99643f, { p: [-s * (b2 / n) * (i + 0.5), hoehe / 2, 0] });
    t.kasten(b2 * 0.97, hoehe - 0.02, 0.05, 0x6d432a, { p: [(-s * b2) / 2, hoehe / 2, -0.03] });
    for (const k of [0.15, 0.5, 0.85]) t.kasten(b2 * 0.94, 0.13, 0.13, EISEN, { p: [(-s * b2) / 2, k * hoehe, 0.01] });
    t.ring(0.09, 0.022, 0xd9a13b, { p: [-s * (b2 - 0.17), hoehe * 0.58, 0.09] });
    g.add(t.netz());
    g.position.set(s * b2, 0, z - 0.06);
    gruppe.add(g);
    return { g, s };
  });
  const glas = matt(0xd9453a, 0.35, { emissive: 0xd9453a, emissiveIntensity: 0.7 });
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), glas);
    l.position.set(s * (b2 + 0.13), oben - 0.12, z + 0.2);
    gruppe.add(l);
  }
  return {
    gruppe,
    oeffne(k) {
      for (const { g, s } of fluegel) g.rotation.y = -s * k * 1.62;
    },
    lampe(an) {
      glas.color.set(an ? 0x4cc274 : 0xd9453a);
      glas.emissive.copy(glas.color);
    },
    wasserstand(y) {
      drin.scale.y = Math.max(0.01, y);
      drin.position.y = y / 2;
    },
  };
}

/** Messlatte am Becken des Boots: grün, wo das Tor aufgeht */
function messlatte(m, ziel) {
  const bild = leinwand(64, 64 * HOCH, (g, b, h) => {
    const y = (dm) => h - (dm * h) / HOCH;
    g.fillStyle = "#fbf6ea";
    g.fillRect(0, 0, b, h);
    g.fillStyle = "#46b06b";
    if (ziel.art === "min") g.fillRect(0, 0, b, y(ziel.h));
    if (ziel.art === "max") g.fillRect(0, y(ziel.h), b, h);
    if (ziel.art === "genau") g.fillRect(0, y(ziel.h) - 13, b, 26);
    g.fillStyle = "#3b3a40";
    for (let i = 1; i < HOCH; i++) g.fillRect(0, y(i) - 3, i % 5 ? b * 0.42 : b * 0.8, 6);
  });
  const netz = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, m.H, 0.05),
    [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new THREE.MeshBasicMaterial({ map: bild }) : matt(0xd8d0c0))),
  );
  netz.renderOrder = 6;
  return netz;
}
/** grüner Bereich vor dem Becken: Linie auf der Marke, davon weg ausgeblendet */
function bereich(m, breit, ziel) {
  const g = new THREE.Group(),
    y = ziel.h * m.D,
    flaeche = (h, unten, nachOben) => {
      const bild = leinwand(4, 128, (c, b, hh) => {
        const f = c.createLinearGradient(0, nachOben ? hh : 0, 0, nachOben ? 0 : hh);
        f.addColorStop(0, "rgba(80,214,128,0.62)");
        f.addColorStop(1, "rgba(80,214,128,0)");
        c.fillStyle = f;
        c.fillRect(0, 0, b, hh);
      });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(breit, h), new THREE.MeshBasicMaterial({ map: bild, transparent: true, depthWrite: false }));
      n.position.y = unten + h / 2;
      n.renderOrder = 1;
      g.add(n);
    };
  if (ziel.art === "min") flaeche(m.D * 3, y, true);
  if (ziel.art === "max") flaeche(Math.min(y, m.D * 3), y - Math.min(y, m.D * 3), false);
  for (const n of g.children) n.position.z = -m.Z + 0.06; // hinter dem Boot, nur die Marke liegt vorn
  const l = new THREE.Mesh(
    new THREE.PlaneGeometry(breit, 0.075),
    new THREE.MeshBasicMaterial({ color: 0x35c06a, toneMapped: false, transparent: true, depthWrite: false }),
  );
  l.position.y = y;
  l.renderOrder = 8;
  g.add(l);
  return g;
}

/** Ganzer Kanal im Schnitt. k: Kanal aus regeln.js (nur Maße und Ziel), m: masse(). x = 0 ist die Mitte. */
export function kanalbau(k, m, saat) {
  const gruppe = new THREE.Group(),
    breit = k.h.map((_, i) => (k.breit?.[i] ?? 1) * m.B),
    lang = breit.reduce((a, b) => a + b, 0) + m.T * (k.h.length - 1),
    becken = [],
    tore = [];
  let x = -lang / 2;
  const loch = m.B * 0.56,
    b = new Bau();
  breit.forEach((bb, i) => {
    const mitte = x + bb / 2,
      wand = (links, rechts) => {
        const w = mauerflaeche(rechts - links, m.H, m.D);
        w.position.set((links + rechts) / 2, m.H / 2, -m.Z / 2);
        gruppe.add(w);
      };
    if (i === k.boot) (wand(x, mitte - loch / 2 - 0.2), wand(mitte + loch / 2 + 0.2, x + bb));
    else wand(x, x + bb);
    if (bb > m.B && i !== k.boot)
      for (let j = 0; j < 12; j++) b.kasten(0.07, (m.H / 12) * 0.55, 0.05, 0x5f584f, { p: [mitte, (m.H * (j + 0.5)) / 12, -m.Z / 2 + 0.03] });
    const w = wasser(x - (i ? m.T / 2 : 0) + (i ? m.T * 0.5 : 0), bb, m.Z);
    gruppe.add(w.gruppe);
    becken.push({ x0: x, x1: x + bb, mitte, b: bb, wasser: w });
    x += bb;
    if (i < breit.length - 1) {
      const t = tor(m);
      t.gruppe.position.x = x + m.T / 2;
      gruppe.add(t.gruppe);
      tore.push({ ...t, x: x + m.T / 2 });
      x += m.T;
    }
  });
  // Sohle, Wandkrone, Stirnseiten
  b.kasten(lang + 1.2, 0.5, m.Z + 0.5, STEIN_TIEF, { p: [0, -0.25, 0.05] });
  b.kasten(lang + 1.3, 0.12, m.Z + 0.6, 0xc9c0b0, { p: [0, -0.03, 0.05] });
  for (const s of [-1, 1]) {
    b.kasten(0.5, m.H + 0.3, m.Z + 0.3, STEIN, { p: [s * (lang / 2 + 0.25), m.H / 2 + 0.05, 0.03] });
    b.kasten(0.64, 0.2, m.Z + 0.46, 0xd3cabb, { p: [s * (lang / 2 + 0.25), m.H + 0.28, 0.03] });
  }
  const bm = becken[k.boot];
  for (const [a, c] of [
    [-lang / 2, bm.mitte - loch / 2 - 0.26],
    [bm.mitte + loch / 2 + 0.26, lang / 2],
  ])
    if (c > a) b.kasten(c - a, 0.24, 0.6, 0xd3cabb, { p: [(a + c) / 2, m.H + 0.1, -m.Z / 2 - 0.28] });
  gruppe.add(b.netz(), hang(lang, m, saat, bm.mitte, loch));
  const haus = torhaus(m, loch);
  haus.gruppe.position.x = bm.mitte;
  const latte = messlatte(m, k.ziel);
  latte.position.set(bm.x0 + 0.14, m.H / 2, m.Z / 2 + 0.03);
  const zone = bereich(m, bm.b, k.ziel);
  zone.position.set(bm.mitte, 0, m.Z / 2 + 0.02);
  gruppe.add(haus.gruppe, latte, zone);
  return { gruppe, becken, tore, haus, zone, lang, loch };
}

function tanne(b, x, y, z, g, w) {
  b.rolle(0.09 * g, 0.12 * g, 0.7 * g, 0x7a5236, { p: [x, y + 0.3 * g, z], n: 8 });
  const f = w.wahl([0x3f7d58, 0x4a8a5c, 0x35704f]);
  for (let i = 0; i < 3; i++)
    b.dazu(new THREE.ConeGeometry((0.78 - i * 0.19) * g, 1.05 * g, 11), f, { p: [x, y + (0.95 + i * 0.6) * g, z], oben: 0x7fb574 });
}
/** Erdreich links und rechts im Schnitt, Wiese dahinter, Tannen und Häuschen */
function hang(lang, m, saat, durch, loch) {
  const b = new Bau(),
    w = wuerfel(saat),
    X = lang / 2 + 0.5,
    weit = 26,
    y = m.H + 0.02,
    gruen = 0x86b85e;
  for (const s of [-1, 1]) {
    const mx = s * (X + weit / 2);
    b.kasten(weit, 1.5, m.Z + 0.2, 0xa9774c, { p: [mx, y - 0.85, 0] });
    b.kasten(weit, y - 1.4, m.Z + 0.24, 0x8f6240, { p: [mx, (y - 1.4) / 2 - 0.1, 0] });
    b.kasten(weit, 0.34, m.Z + 0.5, gruen, { p: [mx, y - 0.1, 0.02] });
    for (let i = 0; i < 22; i++)
      b.kugel(0.24, gruen, {
        p: [s * (X + 0.4 + i * 0.62), y - 0.24 - w.zahl() * 0.08, m.Z / 2 + 0.16],
        s: [1.45, 0.8 + w.zahl() * 0.5, 0.5],
        n: 12,
        m: 8,
      });
    for (let i = 0; i < 16; i++)
      b.brocken(0.16 + w.zahl() * 0.2, w.wahl([0xb9a288, 0xa58d74, 0xc6b196]), {
        p: [s * (X + 0.7 + w.zahl() * 9), 0.2 + w.zahl() * (y - 1.6), m.Z / 2 + 0.04],
        s: [1.3, 0.85, 0.5],
      });
    for (let i = 0; i < 4; i++) tanne(b, s * (X + 1.3 + i * 1.9 + w.zahl() * 0.8), y, -0.5 - w.zahl() * 0.5, 0.72 + w.zahl() * 0.5, w);
  }
  b.kasten(2 * (X + weit), 12, m.Z + 0.24, 0x7b5337, { p: [0, -6.5, 0] });
  b.kasten(2 * (X + weit), 0.4, 17, gruen, { p: [0, m.H - 0.32, -m.Z / 2 - 12.4] });
  // gleich hinter der Mauer bleibt die Durchfahrt frei
  for (const [a, c] of [
    [-X - weit, durch - loch / 2 - 0.05],
    [durch + loch / 2 + 0.05, X + weit],
  ])
    b.kasten(c - a, 0.4, 3.6, gruen, { p: [(a + c) / 2, m.H - 0.32, -m.Z / 2 - 2.2] });
  for (let i = 0; i < 26; i++) {
    const x = (w.zahl() * 2 - 1) * (X + 9);
    tanne(b, x, m.H - 0.14, -8.5 - w.zahl() * 10, 0.8 + w.zahl() * 0.6, w);
  }
  for (let i = 0; i < 12; i++)
    b.kugel(0.35, 0x74a855, { p: [(w.zahl() * 2 - 1) * (X + 6), m.H - 0.05, -5.6 - w.zahl() * 2], s: [1.4, 0.8, 1], n: 12, m: 8 });
  return b.netz();
}

/** Berge in zwei Ketten, bleiben beim Weiterfahren fast stehen */
export function berge() {
  const g = new THREE.Group(),
    w = wuerfel(8);
  for (const [z, n, h, f, spitze] of [
    [-74, 9, 21, 0x7f97b8, 0xfffaf2],
    [-46, 10, 9, 0x6f9b86, 0x93b98b],
  ]) {
    const b = new Bau();
    for (let i = 0; i < n; i++) {
      const hoehe = h * (0.7 + w.zahl() * 0.6),
        geo = new THREE.ConeGeometry(hoehe * 0.95, hoehe, 7, 6),
        p = geo.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const y = p.getY(j) / hoehe + 0.5,
          a = Math.sin(p.getX(j) * 1.7 + p.getZ(j) * 2.3 + i) * 0.09 * (1 - y);
        p.setXYZ(j, p.getX(j) * (1 + a), p.getY(j) + a * hoehe * 0.4, p.getZ(j) * (1 + a));
      }
      const grenze = hoehe * (0.2 + w.zahl() * 0.06),
        grund = new THREE.Color(f),
        schnee = new THREE.Color(spitze);
      b.dazu(geo, (c, x, y) => c.copy(y > grenze ? schnee : grund), {
        p: [(i - (n - 1) / 2) * h * 0.95 + w.zahl() * 5, hoehe / 2 - 9, z - w.zahl() * 6],
        r: [0, w.zahl() * 6, 0],
        flach: true,
        rausch: 0.05,
      });
    }
    g.add(b.netz({ schatten: false, empfang: false }));
  }
  return g;
}
export const himmel = () =>
  leinwand(16, 512, (g, b, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, "#6fb0d2");
    f.addColorStop(0.42, "#bcdcdc");
    f.addColorStop(0.7, "#fbe3c0");
    f.addColorStop(1, "#f7d3a6");
    g.fillStyle = f;
    g.fillRect(0, 0, b, h);
  });
export function wolke() {
  const b = new Bau();
  for (const [x, y, r] of [
    [-1.1, 0, 0.6],
    [-0.3, 0.3, 0.85],
    [0.6, 0.16, 0.72],
    [1.3, -0.03, 0.5],
  ])
    b.kugel(r, 0xffffff, { p: [x, y, 0], s: [1.15, 0.72, 0.6], n: 18 });
  return b.netz({ schatten: false, empfang: false });
}
